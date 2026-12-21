"use client";

import { useSiteText } from "@/components/SiteLanguage";

import type { ReactNode } from "react";
import { openAppleSubscriptionManagement } from "@/lib/app-billing-nav";
import { billingIntervalLabel, type BillingInterval } from "@/lib/billing-interval";
import type { AppleIapInterval } from "@/lib/apple-iap-products";
import { PLAN_ANNUAL_SAVINGS_LABEL, PLAN_PRICE_DISPLAY } from "@/lib/plan-pricing";
import { AppPlanLegalFootnote } from "./AppPlanLegalFootnote";
import { AppPlanTiers } from "./AppPlanTiers";
import { AppPlanSectionHead } from "../primitives/AppPlanSectionHead";
import {
  AppSettingsIconBillingCycle,
  AppSettingsIconCompare,
  AppSettingsIconSubscribe,
} from "../icons/AppSettingsIcons";

type PlanId = "free" | "pro" | "business";

type AppPlanBillingPanelProps = {
  plan: PlanId;
  isPaid: boolean;
  isAppleBilling: boolean;
  isStripeBilling: boolean;
  billingInterval: AppleIapInterval;
  activeBillingInterval: BillingInterval | null;
  billingIntervalToggle: ReactNode;
  busyAction: "pro" | "business" | "portal" | null;
  canManageBilling: boolean;
  onSubscribePro: () => void;
  onSubscribeBusiness: () => void;
  onUpgradeBusiness: () => void;
  onSwitchToAnnual: () => void;
  onManageExternalBilling: () => void;
  nextRenewalLabel?: string | null;
  message: string | null;
};

function ActionButton({
  variant,
  onClick,
  disabled,
  children,
}: {
  variant: "primary" | "secondary" | "ghost";
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  const className =
    variant === "primary"
      ? "app-plan-cta-primary app-pressable ui-pop-tap"
      : variant === "secondary"
        ? "app-plan-cta-secondary app-pressable ui-pop-tap"
        : "app-plan-restore-btn app-pressable ui-pop-tap";
  return (
    <button type="button" className={className} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function AppPlanBillingPanel({
  plan,
  isPaid,
  isAppleBilling,
  isStripeBilling,
  billingIntervalToggle,
  billingInterval,
  activeBillingInterval,
  busyAction,
  canManageBilling,
  onSubscribePro,
  onSubscribeBusiness,
  onUpgradeBusiness,
  onSwitchToAnnual,
  onManageExternalBilling,
  nextRenewalLabel,
  message,
}: AppPlanBillingPanelProps) {
  const tr = useSiteText();
  const busy = busyAction !== null || !canManageBilling;
  const isOnMonthly = isPaid && activeBillingInterval !== "yearly";
  const annualPriceLabel =
    plan === "pro"
      ? PLAN_PRICE_DISPLAY.pro.annual
      : plan === "business"
        ? PLAN_PRICE_DISPLAY.business.annual
        : null;
  const showAppleBillingActions = isAppleBilling && !isStripeBilling;
  const showExternalBillingActions = isStripeBilling && isPaid;
  const manageBilling = showAppleBillingActions
    ? () => openAppleSubscriptionManagement()
    : onManageExternalBilling;
  const manageBillingLabel = showAppleBillingActions
    ? "App Store で解約・プラン変更"
    : "プランの変更・解約";

  return (
    <div className="app-plan-billing-panel">
      <div className="app-plan-section-block">
        <AppPlanSectionHead
          icon={<AppSettingsIconBillingCycle size={22} />}
          step={plan === "free" ? 1 : undefined}
          title={
            plan === "free"
              ? tr("お支払い周期を選ぶ")
              : isPaid
                ? tr("ご契約中のお支払い周期")
                : tr("プラン内容を確認")
          }
        />
        {plan === "free" ? billingIntervalToggle : null}
        {plan === "pro" ? (
          <>
            {activeBillingInterval ? (
              <p className="app-plan-interval-current">
                {tr("現在:")} {tr(billingIntervalLabel(activeBillingInterval))}
                {activeBillingInterval === "yearly" ? ` (${tr(PLAN_ANNUAL_SAVINGS_LABEL)})` : null}
              </p>
            ) : null}
            {!showExternalBillingActions ? (
              <>
                <p className="app-plan-interval-note">{tr("Business へのアップグレード時の周期")}</p>
                {billingIntervalToggle}
              </>
            ) : null}
          </>
        ) : null}
        {plan === "business" && activeBillingInterval ? (
          <p className="app-plan-interval-current">
            {tr("現在:")} {tr(billingIntervalLabel(activeBillingInterval))}
            {activeBillingInterval === "yearly" ? ` (${tr(PLAN_ANNUAL_SAVINGS_LABEL)})` : null}
          </p>
        ) : null}
        {isPaid && nextRenewalLabel ? (
          <p className="app-plan-interval-current">{tr("次回更新:")} {nextRenewalLabel}</p>
        ) : null}
      </div>

      <div className="app-plan-section-block">
        <AppPlanSectionHead
          icon={<AppSettingsIconCompare size={22} />}
          step={plan === "free" ? 2 : plan === "pro" ? 2 : undefined}
          title={plan === "free" ? tr("プランを比較") : plan === "pro" ? tr("アップグレード先") : tr("プラン詳細")}
        />
        <AppPlanTiers
          currentPlan={plan}
          busyAction={busyAction}
          billingInterval={billingInterval}
          interactive={false}
          onSelectPro={undefined}
          onSelectBusiness={undefined}
          showFreeTier={false}
        />
      </div>

      <div className="app-plan-section-block">
        <AppPlanSectionHead
          icon={<AppSettingsIconSubscribe size={22} />}
          step={plan === "free" ? 3 : undefined}
          title={plan === "free" ? tr("お申し込み") : isPaid ? tr("プランの変更・解約") : tr("お申し込み")}
        />
        <div className="app-plan-action-stack">
          {plan === "free" ? (
            <>
              <ActionButton variant="primary" disabled={busy} onClick={onSubscribePro}>
                {busyAction === "pro" ? tr("処理中…") : tr("Pro を申し込む（App Store）")}
              </ActionButton>
              <ActionButton variant="secondary" disabled={busy} onClick={onSubscribeBusiness}>
                {busyAction === "business" ? tr("処理中…") : tr("Business を申し込む（App Store）")}
              </ActionButton>
            </>
          ) : null}

          {plan === "pro" ? (
            <>
              {isOnMonthly ? (
                <ActionButton variant="secondary" disabled={busy} onClick={onSwitchToAnnual}>
                  {busyAction === plan
                    ? tr("処理中…")
                    : `${tr("年払いに切り替える")} (${annualPriceLabel ?? ""} · ${tr(PLAN_ANNUAL_SAVINGS_LABEL)})`}
                </ActionButton>
              ) : null}
              <ActionButton variant="primary" disabled={busy} onClick={onUpgradeBusiness}>
                {busyAction === "business" ? tr("処理中…") : tr("Business にアップグレード")}
              </ActionButton>
              {(showAppleBillingActions || showExternalBillingActions) && (
                <ActionButton variant="secondary" disabled={busy} onClick={manageBilling}>
                  {tr(manageBillingLabel)}
                </ActionButton>
              )}
            </>
          ) : null}

          {plan === "business" ? (
            <>
              {isOnMonthly ? (
                <ActionButton variant="primary" disabled={busy} onClick={onSwitchToAnnual}>
                  {busyAction === plan || busyAction === "portal"
                    ? tr("処理中…")
                    : `${tr("年払いに切り替える")} (${annualPriceLabel ?? ""} · ${tr(PLAN_ANNUAL_SAVINGS_LABEL)})`}
                </ActionButton>
              ) : null}
              {(showAppleBillingActions || showExternalBillingActions) && (
                <ActionButton variant="secondary" disabled={busy} onClick={manageBilling}>
                  {tr(manageBillingLabel)}
                </ActionButton>
              )}
            </>
          ) : null}
        </div>
      </div>

      {showAppleBillingActions ? (
        <details className="app-plan-sandbox-guide">
          <summary>{tr("テスト購入（TestFlight）で解約を確認するには")}</summary>
          <div className="app-plan-sandbox-guide-body">
            <p>
              {tr("サンドボックスのテスト購入は、通常の「設定 → サブスクリプション」に")}
              <strong> {tr("Infomii が表示されない")}</strong>{tr("ことがあります。次のいずれかで確認できます。")}
            </p>
            <ol>
              <li>
                {tr("上の")}<strong>{tr("「App Store で解約・プラン変更」")}</strong>{tr("をタップ（Apple の管理画面が開きます）")}
              </li>
              <li>
                {tr("設定 →")} <strong>App Store</strong> {tr("→ 一番下の")}<strong>{tr("サンドボックスアカウント")}</strong>
                {tr("→ サブスクリプションを管理")}
              </li>
              <li>
                {tr("設定 → 開発者 →")} <strong>Sandbox Apple Account</strong>{tr("（表示される場合）")}
              </li>
            </ol>
            <p className="app-plan-sandbox-guide-note">
              {tr("テスト環境では更新周期が短く（数分〜）なります。実際の課金は発生しません。")}
            </p>
          </div>
        </details>
      ) : null}

      {message ? <p className="app-plan-message">{tr(message)}</p> : null}

      <AppPlanLegalFootnote />
    </div>
  );
}
