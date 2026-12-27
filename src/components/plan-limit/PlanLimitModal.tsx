"use client";

import { useSiteText } from "@/components/SiteLanguage";

import Link from "next/link";
import { APP_BILLING_PATH } from "@/lib/app-billing-nav";
import { useClientShell } from "@/components/app-shell/useClientShell";
import { PLAN_PAGE_LIMITS } from "@/lib/plan-limits";

type PlanLimitModalProps = {
  open: boolean;
  onClose: () => void;
  message?: string;
  /** 現在のプラン。Pro の場合は Business のみ案内。 */
  currentPlan?: "free" | "pro" | "business";
};

const pricingHref = "/lp/business#pricing-plans";

/**
 * ページ数上限到達時に表示するモーダル。Pro/Business プランへのアップグレードを促す。
 */
export function PlanLimitModal({ open, onClose, message, currentPlan = "free" }: PlanLimitModalProps) {
  const tr = useSiteText();
  const { isAppShell } = useClientShell();
  if (!open) return null;

  const isPro = currentPlan === "pro";
  const upgradeHref = isAppShell ? APP_BILLING_PATH : pricingHref;
  const defaultMessage = isPro
    ? `Proプランでは${PLAN_PAGE_LIMITS.pro}ページまでです。Businessプランにアップグレードすると無制限で作成できます。`
    : `無料プランでは${PLAN_PAGE_LIMITS.free}ページまで作成できます。Proプランで${PLAN_PAGE_LIMITS.pro}ページ、Businessプランで無制限まで拡張できます。`;

  return (
    <div
      className="ui-overlay-fade fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-limit-title"
    >
      <div
        className="ui-pop-in w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="plan-limit-title" className="text-lg font-semibold text-slate-900">
          {tr("ページ数の上限に達しました")}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {tr(message ?? defaultMessage)}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {!isPro && (
            <Link
              href={upgradeHref}
              className="app-button-native inline-flex rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold !text-white shadow-sm transition hover:bg-slate-800"
            >
              {isAppShell ? tr("Proプランを申し込む") : tr("Proプラン（¥580/月）")}
            </Link>
          )}
          <Link
            href={upgradeHref}
            className={
              isPro
                ? "app-button-native inline-flex rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold !text-white shadow-sm transition hover:bg-slate-800"
                : "app-button-native inline-flex rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-100"
            }
          >
            {isAppShell ? tr("Businessプランを申し込む") : tr("Businessプラン（¥1,980/月）")}
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="app-button-native rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            {tr("閉じる")}
          </button>
        </div>
      </div>
    </div>
  );
}
