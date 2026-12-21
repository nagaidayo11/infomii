"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getDashboardBootstrapData } from "@/lib/storage";
import { resolvePlanTierFromSubscription } from "@/lib/plan-limits";

const PLAN_LABELS = { free: "Free", pro: "Pro", business: "Business" } as const;

/** Sidebar footer — current plan + publish quota (best-effort fetch). */
export function SidebarPlanHint() {
  const tr = useSiteText();
  const [label, setLabel] = useState<string | null>(null);
  const [usage, setUsage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getDashboardBootstrapData()
      .then((data) => {
        if (cancelled || !data?.subscription) return;
        const tier = resolvePlanTierFromSubscription(data.subscription.plan);
        setLabel(`${PLAN_LABELS[tier]} ${tr("プラン")}`);
        if (tier === "business") {
          setUsage(`${tr("公開中")} ${data.publishedPageCount} / ${tr("無制限")}`);
        } else {
          setUsage(`${tr("公開中")} ${data.publishedPageCount} / ${data.subscription.maxPublishedPages}`);
        }
      })
      .catch(() => {
        /* ignore */
      });
    return () => {
      cancelled = true;
    };
  }, [tr]);

  if (!label) return null;

  return (
    <Link
      href="/settings/billing"
      className="mb-2 block rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-emerald-200 hover:shadow-sm"
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-700">{tr("プラン")}</p>
      <p className="mt-0.5 text-xs font-semibold text-slate-800">{label}</p>
      {usage ? <p className="mt-0.5 text-[11px] text-slate-500">{usage}</p> : null}
    </Link>
  );
}
