import Stripe from "stripe";
import { PLAN_MONTHLY_YEN, PLAN_ANNUAL_YEN } from "@/lib/plan-pricing";

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

let cached: Stripe | null = null;

export function getStripeServerClient(): Stripe {
  if (!STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY が未設定です");
  }

  if (!cached) {
    cached = new Stripe(STRIPE_SECRET_KEY);
  }

  return cached;
}

export function getStripeWebhookSecret(): string {
  const value = process.env.STRIPE_WEBHOOK_SECRET;
  if (!value) {
    throw new Error("STRIPE_WEBHOOK_SECRET が未設定です");
  }
  return value;
}

export function getStripeProPriceId(): string {
  const value = process.env.STRIPE_PRO_PRICE_ID;
  if (!value) {
    throw new Error("STRIPE_PRO_PRICE_ID が未設定です");
  }
  return value;
}

export function getStripeBusinessPriceId(): string {
  const value = process.env.STRIPE_BUSINESS_PRICE_ID;
  if (!value) {
    throw new Error("STRIPE_BUSINESS_PRICE_ID が未設定です");
  }
  return value;
}

export function getStripeProAnnualPriceId(): string | null {
  return process.env.STRIPE_PRO_ANNUAL_PRICE_ID ?? null;
}

export function getStripeBusinessAnnualPriceId(): string | null {
  return process.env.STRIPE_BUSINESS_ANNUAL_PRICE_ID ?? null;
}

export function getStripePriceIdByPlan(plan: "pro" | "business", interval?: "monthly" | "yearly"): string {
  if (interval === "yearly") {
    if (plan === "business") {
      const id = getStripeBusinessAnnualPriceId();
      if (id) return id;
    } else {
      const id = getStripeProAnnualPriceId();
      if (id) return id;
    }
  }
  return plan === "business" ? getStripeBusinessPriceId() : getStripeProPriceId();
}

export function hasAnnualOption(plan: "pro" | "business"): boolean {
  return plan === "pro"
    ? !!getStripeProAnnualPriceId()
    : !!getStripeBusinessAnnualPriceId();
}

export function getAppBaseUrl(fallbackOrigin?: string | null): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL;
  }
  if (fallbackOrigin) {
    return fallbackOrigin;
  }
  return "http://localhost:3000";
}

/** Preserve entitlements for subscriptions using pre-revision Price IDs. */
export function mapStripePlanByPriceId(id: string | null): "pro" | "business" {
  const businessIds = [
    process.env.STRIPE_BUSINESS_PRICE_ID, process.env.STRIPE_BUSINESS_ANNUAL_PRICE_ID,
    process.env.STRIPE_LEGACY_BUSINESS_PRICE_ID, process.env.STRIPE_LEGACY_BUSINESS_ANNUAL_PRICE_ID,
  ];
  return id && businessIds.includes(id) ? "business" : "pro";
}

/** Never create a Checkout session if configured Stripe pricing differs from the advertised amount. */
export async function getVerifiedStripePriceId(plan: "pro" | "business", interval: "monthly" | "yearly"): Promise<string> {
  const id = getStripePriceIdByPlan(plan, interval);
  const price = await getStripeServerClient().prices.retrieve(id);
  const annual = interval === "yearly";
  const expected = (annual ? PLAN_ANNUAL_YEN : PLAN_MONTHLY_YEN)[plan];
  if (!price.active || price.currency !== "jpy" || price.unit_amount !== expected ||
      price.recurring?.interval !== (annual ? "year" : "month") || price.recurring.interval_count !== 1) {
    throw new Error("決済料金の更新準備中です。時間をおいて再度お試しください。");
  }
  return id;
}
