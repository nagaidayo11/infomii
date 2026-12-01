import Stripe from "stripe";
import { NextRequest, NextResponse } from "next/server";
import {
  getStripeServerClient,
  getStripeWebhookSecret,
  getStripeProPriceId,
  getStripeBusinessPriceId,
  getStripeProAnnualPriceId,
  getStripeBusinessAnnualPriceId,
} from "@/lib/server/stripe-server";
import { getSupabaseAdminServerClient } from "@/lib/server/supabase-server";
import { ensureHotelSubscriptionRpc } from "@/lib/server/private-supabase-rpc";
import { sendOpsAlert } from "@/lib/server/ops-alert";
import { resolveMaxPublishedPagesByPlan } from "@/lib/plan-limits";

export const runtime = "nodejs";

function mapStripeStatus(status: Stripe.Subscription.Status): "trialing" | "active" | "past_due" | "canceled" {
  if (status === "trialing") {
    return "trialing";
  }
  if (status === "active") {
    return "active";
  }
  if (status === "past_due" || status === "unpaid") {
    return "past_due";
  }
  return "canceled";
}

type PlanType = "free" | "pro" | "business";

function mapPlanByPriceId(priceId: string | null): PlanType {
  if (!priceId) return "pro";
  try {
    if (priceId === getStripeBusinessPriceId()) return "business";
    const bizAnnual = getStripeBusinessAnnualPriceId();
    if (bizAnnual && priceId === bizAnnual) return "business";
    if (priceId === getStripeProPriceId()) return "pro";
    const proAnnual = getStripeProAnnualPriceId();
    if (proAnnual && priceId === proAnnual) return "pro";
  } catch {
    /* env not set, fallback to pro */
  }
  return "pro";
}

function toIsoOrNull(unixSeconds: number | null | undefined): string | null {
  if (!unixSeconds || Number.isNaN(unixSeconds)) {
    return null;
  }
  return new Date(unixSeconds * 1000).toISOString();
}

function resolvePeriodEndFromSubscription(subscription: Stripe.Subscription): number | null {
  const subscriptionAny = subscription as Stripe.Subscription & {
    current_period_end?: number;
    current_period_end_at?: number;
    current_period?: { end?: number };
    items?: {
      data?: Array<{
        current_period_end?: number;
        current_period?: { end?: number };
      }>;
    };
  };
  const firstItem = subscriptionAny.items?.data?.[0];
  return (
    subscriptionAny.current_period_end ??
    subscriptionAny.current_period_end_at ??
    subscriptionAny.current_period?.end ??
    firstItem?.current_period_end ??
    firstItem?.current_period?.end ??
    null
  );
}

async function resolveCurrentPeriodEndIso(
  stripe: Stripe,
  subscription: Stripe.Subscription,
): Promise<string | null> {
  const direct = resolvePeriodEndFromSubscription(subscription);
  if (direct) {
    return toIsoOrNull(direct);
  }

  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer?.id ?? null;
  if (!customerId) {
    return null;
  }

  try {
    const upcomingInvoice = await stripe.invoices.createPreview({
      customer: customerId,
      subscription: subscription.id,
    });
    const upcomingAny = upcomingInvoice as Stripe.Invoice & {
      period_end?: number;
      lines?: { data?: Array<{ period?: { end?: number } }> };
    };
    const invoicePeriodEnd =
      upcomingAny.period_end ?? upcomingAny.lines?.data?.[0]?.period?.end ?? null;
    return toIsoOrNull(invoicePeriodEnd);
  } catch {
    // Fallback to latest invoice history when upcoming preview is unavailable.
  }

  try {
    const invoices = await stripe.invoices.list({
      customer: customerId,
      subscription: subscription.id,
      limit: 10,
    });
    const nowUnix = Math.floor(Date.now() / 1000);
    const candidateEnds = invoices.data
      .flatMap((inv) => inv.lines.data.map((line) => line.period?.end ?? null))
      .filter((value): value is number => typeof value === "number" && Number.isFinite(value))
      .sort((a, b) => b - a);

    const future = candidateEnds.find((value) => value >= nowUnix) ?? null;
    if (future) {
      return toIsoOrNull(future);
    }

    return toIsoOrNull(candidateEnds[0] ?? null);
  } catch {
    return null;
  }
}

async function findHotelIdBySubscriptionId(subscriptionId: string): Promise<string | null> {
  const admin = getSupabaseAdminServerClient();
  const { data } = await admin
    .from("subscriptions")
    .select("hotel_id")
    .eq("stripe_subscription_id", subscriptionId)
    .maybeSingle();

  return data?.hotel_id ?? null;
}

async function upsertStripeSubscription(params: {
  hotelId: string;
  plan: "free" | "pro" | "business";
  status: "trialing" | "active" | "past_due" | "canceled";
  maxPublishedPages: number;
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  stripePriceId?: string | null;
  cancelAtPeriodEnd?: boolean;
  cancelAt?: string | null;
  currentPeriodEnd?: string | null;
}) {
  await ensureHotelSubscriptionRpc(params.hotelId);

  const admin = getSupabaseAdminServerClient();
  const { resolvePlanKeepingDevBusinessOverride } = await import(
    "@/lib/server/dev-business-override-entitlement"
  );
  const resolved = await resolvePlanKeepingDevBusinessOverride({
    admin,
    hotelId: params.hotelId,
    mappedPlan: params.plan,
    mappedStatus: params.status,
  });

  const { error } = await admin
    .from("subscriptions")
    .update({
      plan: resolved.plan,
      status: resolved.status,
      max_published_pages: resolved.maxPublishedPages,
      // Keep billing_provider=stripe only when Stripe still maps to a paid plan.
      // DEV Business allowlist elevation after cancel must not look like a live Stripe sub.
      billing_provider: resolved.plan === "free" ? null : params.plan === "free" ? null : "stripe",
      stripe_customer_id: params.stripeCustomerId ?? null,
      stripe_subscription_id: params.stripeSubscriptionId ?? null,
      stripe_price_id: params.stripePriceId ?? null,
      cancel_at_period_end: params.cancelAtPeriodEnd ?? false,
      cancel_at: params.cancelAt ?? null,
      current_period_end: params.currentPeriodEnd ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("hotel_id", params.hotelId);

  if (error) {
    throw new Error(error.message);
  }
}

async function appendBillingLog(params: {
  hotelId: string;
  action: string;
  message: string;
  metadata?: Record<string, unknown>;
}) {
  const admin = getSupabaseAdminServerClient();
  await admin.from("audit_logs").insert({
    hotel_id: params.hotelId,
    actor_user_id: null,
    action: params.action,
    target_type: "subscription",
    message: params.message,
    metadata: params.metadata ?? {},
  });
}

export async function POST(request: NextRequest) {
  let eventType = "unknown";
  let eventId = "unknown";
  try {
    const signature = request.headers.get("stripe-signature");
    if (!signature) {
      await sendOpsAlert("Billing Alert", "Stripe webhook rejected: missing stripe-signature header");
      return NextResponse.json({ message: "署名がありません" }, { status: 400 });
    }

    const stripe = getStripeServerClient();
    const webhookSecret = getStripeWebhookSecret();
    const body = await request.text();

    const event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    eventType = event.type;
    eventId = event.id;

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode === "subscription") {
        const hotelId = session.metadata?.hotel_id;
        if (hotelId) {
          const subscriptionId = typeof session.subscription === "string" ? session.subscription : null;
          let currentPeriodEndIso: string | null = null;
          let mappedStatus: "trialing" | "active" | "past_due" | "canceled" = "active";
          let mappedPlan: PlanType = "pro";
          let stripePriceId: string | null = null;
          let cancelAtPeriodEnd = false;
          let cancelAtIso: string | null = null;

          if (subscriptionId) {
            const stripeSubscription = await stripe.subscriptions.retrieve(subscriptionId);
            mappedStatus = mapStripeStatus(stripeSubscription.status);
            stripePriceId = stripeSubscription.items.data[0]?.price?.id ?? null;
            mappedPlan =
              mappedStatus === "canceled" ? "free" : mapPlanByPriceId(stripePriceId);
            cancelAtPeriodEnd = Boolean(stripeSubscription.cancel_at_period_end);
            cancelAtIso = toIsoOrNull(stripeSubscription.cancel_at ?? null);
            currentPeriodEndIso = await resolveCurrentPeriodEndIso(stripe, stripeSubscription);
          }

          await upsertStripeSubscription({
            hotelId,
            plan: mappedPlan,
            status: mappedStatus,
            maxPublishedPages: resolveMaxPublishedPagesByPlan(mappedPlan),
            stripeCustomerId: typeof session.customer === "string" ? session.customer : null,
            stripeSubscriptionId: subscriptionId,
            stripePriceId,
            cancelAtPeriodEnd,
            cancelAt: cancelAtIso,
            currentPeriodEnd: currentPeriodEndIso,
          });
          await appendBillingLog({
            hotelId,
            action: "billing.checkout_completed",
            message: "Checkout完了イベントを処理しました（契約情報を同期）",
            metadata: { eventId, eventType, stripeSubscriptionId: subscriptionId },
          });
        }
      }
    }

    if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      const subscription = event.data.object as Stripe.Subscription;

      let hotelId: string | null = subscription.metadata?.hotel_id ?? null;
      if (!hotelId) {
        hotelId = await findHotelIdBySubscriptionId(subscription.id);
      }

      if (hotelId) {
        const mappedStatus = mapStripeStatus(subscription.status);
        const firstItem = subscription.items.data[0];
        const stripePriceId = firstItem?.price?.id ?? null;
        const mappedPlan =
          mappedStatus === "canceled" ? "free" : mapPlanByPriceId(stripePriceId);
        const cancelAtPeriodEnd = Boolean(subscription.cancel_at_period_end);
        const cancelAtIso = toIsoOrNull(subscription.cancel_at ?? null);
        const currentPeriodEndIso = await resolveCurrentPeriodEndIso(stripe, subscription);

        await upsertStripeSubscription({
          hotelId,
          plan: mappedPlan,
          status: mappedStatus,
          maxPublishedPages: resolveMaxPublishedPagesByPlan(mappedPlan),
          stripeCustomerId:
            typeof subscription.customer === "string" ? subscription.customer : null,
          stripeSubscriptionId: subscription.id,
          stripePriceId: firstItem?.price?.id ?? null,
          cancelAtPeriodEnd,
          cancelAt: cancelAtIso,
          currentPeriodEnd: currentPeriodEndIso,
        });
        await appendBillingLog({
          hotelId,
          action: "billing.subscription_synced",
          message: `サブスクリプション同期を実行しました（status=${mappedStatus}, plan=${mappedPlan}）`,
          metadata: { eventId, eventType, stripeSubscriptionId: subscription.id },
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook処理に失敗しました";
    await sendOpsAlert(
      "Billing Alert",
      `Stripe webhook failed\nEvent: ${eventType}\nEvent ID: ${eventId}\nError: ${message}`,
    );
    return NextResponse.json(
      { message },
      { status: 400 },
    );
  }
}
