"use client";

import { useEffect, useState } from "react";
import { resolvePlanTierFromSubscription, type PlanLimitTier } from "@/lib/plan-limits";
import { getCurrentHotelSubscription } from "@/lib/storage";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";

export type HotelPlanAccess = {
  /** Effective plan for editor feature gates (may include DEV Business override). */
  planTier: PlanLimitTier;
  /**
   * Stored subscriptions.plan only — matches public guest pages.
   * Use this for guest-nav caps so the editor preview cannot outrun production.
   */
  storedPlanTier: PlanLimitTier;
  isBusiness: boolean;
  /** First subscription fetch finished (success or failure). */
  resolved: boolean;
};

/**
 * Loads the current hotel plan tier for client UI gating.
 * Retries on auth/session changes so early mounts do not stick on "free".
 */
export function useHotelPlanAccess(disabled = false): HotelPlanAccess {
  const [planTier, setPlanTier] = useState<PlanLimitTier>("free");
  const [storedPlanTier, setStoredPlanTier] = useState<PlanLimitTier>("free");
  const [resolved, setResolved] = useState(disabled);

  useEffect(() => {
    if (disabled) return;

    let cancelled = false;

    const load = async () => {
      try {
        // Effective first so DEV Business override can persist onto DB before
        // we read the stored plan used for guest-nav caps / public fidelity.
        const effective = await getCurrentHotelSubscription();
        const stored = await getCurrentHotelSubscription({ applyDevOverride: false });
        if (!cancelled) {
          setPlanTier(resolvePlanTierFromSubscription(effective?.plan));
          setStoredPlanTier(resolvePlanTierFromSubscription(stored?.plan));
          setResolved(true);
        }
      } catch {
        if (!cancelled) {
          setResolved(true);
        }
      }
    };

    void load();

    const supabase = getBrowserSupabaseClient();
    const { data: authListener } = supabase?.auth.onAuthStateChange(() => {
      void load();
    }) ?? { data: { subscription: null } };

    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      authListener.subscription?.unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [disabled]);

  if (disabled) return { planTier: "free", storedPlanTier: "free", isBusiness: false, resolved: true };
  return {
    planTier,
    storedPlanTier,
    isBusiness: planTier === "business",
    resolved,
  };
}

/** @deprecated alias — prefer useHotelPlanAccess when gating UI before first fetch. */
export function useHotelPlanTier(disabled = false): PlanLimitTier {
  return useHotelPlanAccess(disabled).planTier;
}
