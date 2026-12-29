"use client";

import { useSiteText } from "@/components/SiteLanguage";

import type { KeyboardEvent } from "react";
import type { AppleIapInterval } from "@/lib/apple-iap-products";
import { PLAN_FEATURE_BULLETS } from "@/lib/plan-limits";
import { formatYen, PLAN_ANNUAL_SAVINGS_LABEL, PLAN_ANNUAL_YEN, PLAN_PRICE_DISPLAY } from "@/lib/plan-pricing";
import { AppSettingsPlanTierIcon, type AppPlanTierId } from "../icons/AppSettingsIcons";

type PlanId = "free" | "pro" | "business";

type AppPlanTiersProps = {
  currentPlan: PlanId;
  busyAction: "pro" | "business" | "portal" | null;
  billingInterval?: AppleIapInterval;
  /** When false, tiers are comparison-only (actions live in separate buttons). */
  interactive?: boolean;
  onSelectPro?: () => void;
  onSelectBusiness?: () => void;
  showFreeTier?: boolean;
};

const PLAN_FEATURES: Record<PlanId, string[]> = PLAN_FEATURE_BULLETS;

function tierActionLabel(plan: PlanId, current: PlanId, busy: boolean): string | null {
  if (plan === current) return null;
  if (busy) return "処理中…";
  if (current === "free") return "申し込む";
  if (current === "pro" && plan === "business") return "アップグレード";
  return null;
}

function tierSelectProps(onSelect?: () => void) {
  if (!onSelect) return {};
  return {
    role: "button" as const,
    tabIndex: 0,
    onClick: onSelect,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSelect();
      }
    },
  };
}

function PlanRow({
  plan,
  currentPlan,
  busyAction,
  onSelect,
  showPopular,
  billingInterval = "monthly",
  interactive = true,
}: {
  plan: PlanId;
  currentPlan: PlanId;
  busyAction: AppPlanTiersProps["busyAction"];
  billingInterval?: AppleIapInterval;
  onSelect?: () => void;
  showPopular?: boolean;
  interactive?: boolean;
}) {
  const tr = useSiteText();
  const isCurrent = plan === currentPlan;
  const selectable = interactive && Boolean(onSelect);
  const action = interactive ? tierActionLabel(plan, currentPlan, busyAction === plan) : null;
  const price =
    plan === "free"
      ? "¥0"
      : billingInterval === "yearly"
        ? plan === "pro"
          ? `${PLAN_PRICE_DISPLAY.pro.annual}${tr("/年")}`
          : `${PLAN_PRICE_DISPLAY.business.annual}${tr("/年")}`
        : plan === "pro"
          ? `${PLAN_PRICE_DISPLAY.pro.monthly}${tr("/月")}`
          : `${PLAN_PRICE_DISPLAY.business.monthly}${tr("/月")}`;
  const annual =
    plan === "pro"
      ? PLAN_PRICE_DISPLAY.pro.annual
      : plan === "business"
        ? PLAN_PRICE_DISPLAY.business.annual
        : null;

  return (
    <div
      id={`billing-plan-${plan}`}
      {...(selectable ? tierSelectProps(onSelect) : {})}
      className={
        "app-plan-row" +
        (isCurrent ? " app-plan-row--current" : "") +
        (selectable ? " app-plan-row--selectable ui-pop-tap" : "")
      }
    >
      <span className="app-plan-row-icon" aria-hidden>
        <AppSettingsPlanTierIcon tier={plan as AppPlanTierId} size={32} />
      </span>
      <div className="app-plan-row-main">
        <div className="app-plan-row-head">
          <p className="app-plan-row-name">
            {plan === "free" ? "Free" : plan === "pro" ? "Pro" : "Business"}
          </p>
          {isCurrent ? <span className="app-plan-row-badge">{tr("現在")}</span> : null}
          {showPopular && !isCurrent ? <span className="app-plan-row-popular">{tr("人気")}</span> : null}
        </div>
        <p className="app-plan-row-price">{price}</p>
        {annual && billingInterval === "monthly" ? (
          <p className="app-plan-row-annual">
            {tr("年払い")} {annual} ({tr(PLAN_ANNUAL_SAVINGS_LABEL)})
          </p>
        ) : null}
        {annual && billingInterval === "yearly" ? (
          <p className="app-plan-row-annual">
            {tr("実質")}{" "}
            {plan === "pro"
              ? `${formatYen(Math.round(PLAN_ANNUAL_YEN.pro / 12))}${tr("/月")}`
              : `${formatYen(Math.round(PLAN_ANNUAL_YEN.business / 12))}${tr("/月")}`}
          </p>
        ) : null}
        <ul className="app-plan-row-features">
          {PLAN_FEATURES[plan].map((feature) => (
            <li key={feature}>{tr(feature)}</li>
          ))}
        </ul>
      </div>
      {action ? (
        <span className="app-plan-row-action" aria-hidden>
          {tr(action)}
        </span>
      ) : null}
    </div>
  );
}

export function AppPlanTiers({
  currentPlan,
  busyAction,
  billingInterval = "monthly",
  interactive = true,
  onSelectPro,
  onSelectBusiness,
  showFreeTier = false,
}: AppPlanTiersProps) {
  const tiers: PlanId[] = showFreeTier
    ? ["free", "pro", "business"]
    : currentPlan === "free"
      ? ["pro", "business"]
      : currentPlan === "pro"
        ? ["pro", "business"]
        : ["business"];

  if (tiers.length === 0) return null;

  return (
    <div className="app-plan-tier-list">
      {tiers.map((tier) => (
        <PlanRow
          key={tier}
          plan={tier}
          currentPlan={currentPlan}
          busyAction={busyAction}
          billingInterval={billingInterval}
          interactive={interactive}
          onSelect={
            !interactive
              ? undefined
              : tier === "pro"
                ? busyAction === "pro"
                  ? undefined
                  : onSelectPro
                : tier === "business"
                  ? busyAction === "business"
                    ? undefined
                    : onSelectBusiness
                  : undefined
          }
          showPopular={tier === "business"}
        />
      ))}
    </div>
  );
}
