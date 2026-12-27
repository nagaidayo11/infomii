import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getDevBusinessOverrideAllowEmails,
  isEmailOnDevBusinessOverrideAllowlist,
} from "@/lib/dev-business-override";
import { resolveMaxPublishedPagesByPlan, type PlanLimitTier } from "@/lib/plan-limits";

/**
 * True when this hotel's owner is on the DEV Business override allowlist.
 * Used so Stripe cancel webhooks do not wipe public Business entitlements.
 */
export async function hotelOwnerHasDevBusinessOverride(
  admin: SupabaseClient,
  hotelId: string,
): Promise<boolean> {
  if (getDevBusinessOverrideAllowEmails().length === 0) return false;

  const { data: hotel, error } = await admin
    .from("hotels")
    .select("owner_user_id")
    .eq("id", hotelId)
    .maybeSingle();
  if (error || !hotel?.owner_user_id) return false;

  try {
    const { data, error: userError } = await admin.auth.admin.getUserById(
      hotel.owner_user_id as string,
    );
    if (userError || !data?.user) return false;
    return Boolean(data.user.email_confirmed_at) && isEmailOnDevBusinessOverrideAllowlist(data.user.email);
  } catch {
    return false;
  }
}

type SubscriptionStatus = "trialing" | "active" | "past_due" | "canceled";

/**
 * When Stripe maps a canceled sub to Free, keep Business/active for allowlisted
 * DEV override hotel owners so public guest pages stay entitled.
 */
export async function resolvePlanKeepingDevBusinessOverride(params: {
  admin: SupabaseClient;
  hotelId: string;
  mappedPlan: PlanLimitTier;
  mappedStatus: SubscriptionStatus;
}): Promise<{
  plan: PlanLimitTier;
  status: SubscriptionStatus;
  maxPublishedPages: number;
  elevatedByDevOverride: boolean;
}> {
  if (params.mappedPlan !== "free") {
    return {
      plan: params.mappedPlan,
      status: params.mappedStatus,
      maxPublishedPages: resolveMaxPublishedPagesByPlan(params.mappedPlan),
      elevatedByDevOverride: false,
    };
  }

  if (await hotelOwnerHasDevBusinessOverride(params.admin, params.hotelId)) {
    return {
      plan: "business",
      status: "active",
      maxPublishedPages: resolveMaxPublishedPagesByPlan("business"),
      elevatedByDevOverride: true,
    };
  }

  return {
    plan: params.mappedPlan,
    status: params.mappedStatus,
    maxPublishedPages: resolveMaxPublishedPagesByPlan(params.mappedPlan),
    elevatedByDevOverride: false,
  };
}
