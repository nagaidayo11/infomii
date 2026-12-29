"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useSiteText } from "@/components/SiteLanguage";
import { useClientShell } from "@/components/app-shell/useClientShell";
import { APP_BILLING_PATH } from "@/lib/app-billing-nav";
import { PLAN_FEATURE_BULLETS, type PlanLimitTier } from "@/lib/plan-limits";
import { PLAN_PRICE_DISPLAY } from "@/lib/plan-pricing";

type PlanLimitModalProps = {
  open: boolean;
  onClose: () => void;
  currentPlan?: PlanLimitTier;
};

const planNames = { free: "Free", pro: "Pro", business: "Business" };

export function PlanLimitModal({ open, onClose, currentPlan }: PlanLimitModalProps) {
  const tr = useSiteText();
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const { isAppShell } = useClientShell();
  const [selectedPlan, setSelectedPlan] = useState<PlanLimitTier | null>(null);
  const [interval, setInterval] = useState<"monthly" | "yearly">("monthly");

  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const plans: PlanLimitTier[] =
    currentPlan === "business" ? ["business"]
      : currentPlan === "pro" ? ["pro", "business"]
        : currentPlan === "free" ? ["free", "pro", "business"] : ["pro", "business"];

  const selected = selectedPlan && plans.includes(selectedPlan)
    ? selectedPlan
    : plans.find((plan) => plan !== currentPlan && plan !== "free") ?? plans[0];
  const appHref = `${APP_BILLING_PATH}?client=app&interval=${interval}#billing-plan-${selected}`;

  return createPortal(
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      style={isAppShell
        ? { position: "fixed", inset: 0, margin: 0, width: "100%", height: "100dvh", maxWidth: "none", maxHeight: "none" }
        : { position: "fixed", inset: "50% auto auto 50%", transform: "translate(-50%, -50%)", margin: 0, width: "min(calc(100% - 20px), 64rem)" }}
      className={isAppShell
        ? "overflow-hidden bg-[#f1f8f4] p-0 text-slate-900 backdrop:bg-slate-950/55"
        : "max-h-[92dvh] overflow-y-auto overscroll-contain rounded-3xl border border-emerald-100 bg-[#f8fcfa] p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/55"}
    >
      {isAppShell ? (
        <div className="mx-auto flex h-full min-h-0 max-w-xl flex-col pt-[env(safe-area-inset-top)]">
          <header className="px-5 pb-4 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold tracking-tight text-emerald-900">Infomii</span>
              <button type="button" onClick={onClose} aria-label={tr("閉じる")} className="grid size-11 place-items-center rounded-full border border-emerald-100 bg-white text-xl">
                <span aria-hidden>×</span>
              </button>
            </div>
            <h2 id={titleId} className="mt-3 text-xl font-bold tracking-tight">{tr("ページ数の上限に達しました")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {tr("今のプランで作れるページがいっぱいです。すでにあるページは引き続き編集できます。")}
            </p>
          </header>

          <div className="mx-5 grid shrink-0 grid-flow-col auto-cols-fr gap-1 rounded-2xl border border-emerald-100 bg-white p-1" role="group" aria-label={tr("プランを比較")}>
            {plans.map((plan) => (
              <button key={plan} type="button" aria-pressed={selected === plan} onClick={() => setSelectedPlan(plan)}
                style={selected === plan ? { backgroundColor: "#065f46", color: "#fff" } : undefined}
                className={`min-h-11 rounded-xl px-2 text-sm font-bold ${selected === plan ? "bg-emerald-800 !text-white" : "text-slate-600"}`}>
                {planNames[plan]}
              </button>
            ))}
          </div>

          <section key={selected} aria-label={planNames[selected]} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
            <div className="rounded-2xl border border-emerald-100 bg-white p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold">{planNames[selected]}</h3>
                {selected === currentPlan && <span className="text-xs font-semibold text-emerald-800">{tr("現在のプラン")}</span>}
              </div>
              <ul className="divide-y divide-emerald-50 text-sm leading-relaxed text-slate-700">
                {PLAN_FEATURE_BULLETS[selected].map((feature) => (
                  <li key={feature} className="flex items-baseline gap-3 py-2.5">
                    <span aria-hidden className="font-bold text-emerald-700">✓</span><span>{tr(feature)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {selected !== currentPlan && selected !== "free" && (
            <footer className="shrink-0 space-y-2 border-t border-emerald-100 bg-white px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
              <div className="grid grid-cols-2 gap-2" role="group" aria-label={tr("お支払い周期")}>
                {(["monthly", "yearly"] as const).map((option) => (
                  <button type="button" key={option} aria-pressed={interval === option} onClick={() => setInterval(option)}
                    className={`min-h-11 rounded-xl border px-2 text-sm font-semibold ${interval === option ? "border-emerald-800 bg-emerald-50 text-emerald-900" : "border-slate-200 text-slate-600"}`}>
                    {tr(option === "monthly" ? "月払い" : "年払い")}
                  </button>
                ))}
              </div>
              <Link href={appHref} onClick={onClose} style={{ backgroundColor: "#065f46", color: "#fff" }} className="flex min-h-12 items-center justify-center rounded-xl bg-emerald-800 px-4 text-center text-sm font-bold !text-white no-underline">
                {selected === "pro" ? tr("Proプランを見る") : tr("Businessプランを見る")}
              </Link>
              <p className="text-center text-xs text-slate-600">{tr("App Storeで価格を確認")}</p>
            </footer>
          )}
        </div>
      ) : (
      <div className="p-4 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-xl font-bold tracking-tight sm:text-3xl">{tr("ページ数の上限に達しました")}</h2>
            <p className="mt-2 max-w-prose text-sm leading-relaxed text-slate-600">
              {tr("今のプランで作れるページがいっぱいです。すでにあるページは引き続き編集できます。")}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label={tr("閉じる")}
            className="grid size-11 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-xl text-slate-600 hover:bg-slate-100">
            <span aria-hidden>×</span>
          </button>
        </div>

        {currentPlan !== "business" && (
          <div className="mt-4 inline-flex rounded-xl bg-emerald-50 p-1" role="group" aria-label={tr("お支払い周期")}>
            {(["monthly", "yearly"] as const).map((option) => (
              <button type="button" key={option} aria-pressed={interval === option} onClick={() => setInterval(option)}
                className={`min-h-11 rounded-lg px-4 text-sm font-semibold ${interval === option ? "bg-white text-emerald-900 shadow-sm" : "text-slate-600"}`}>
                {tr(option === "monthly" ? "月払い" : "年払い")}
              </button>
            ))}
          </div>
        )}

        <div className={`mt-5 grid gap-3 ${plans.length === 3 ? "sm:grid-cols-3" : plans.length === 2 ? "sm:grid-cols-2" : ""}`}>
          {plans.map((plan) => {
            const current = currentPlan === plan;
            const emphasize = !current && (plan === "pro" || currentPlan === "pro");
            const price = plan === "free" ? "¥0" : interval === "yearly" ? PLAN_PRICE_DISPLAY[plan].annual : PLAN_PRICE_DISPLAY[plan].monthly;
            const href = `${APP_BILLING_PATH}?interval=${interval}#billing-plan-${plan}`;
            return (
              <section key={plan} className={`flex min-w-0 flex-col rounded-2xl border p-4 sm:p-5 ${emphasize ? "border-emerald-400 bg-emerald-50/60" : "border-slate-200 bg-white"}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold">{planNames[plan]}</h3>
                  {current && <span className="text-xs font-semibold text-slate-600">{tr("現在のプラン")}</span>}
                </div>
                <p className="mt-2 text-3xl font-bold tabular-nums">
                    {price}
                    {plan !== "free" && <span className="ml-1 text-sm font-medium text-slate-600">{tr(interval === "yearly" ? "/年" : "/月")}</span>}
                </p>
                <ul className="mb-4 mt-4 flex-1 space-y-2 text-sm leading-relaxed text-slate-700">
                  {PLAN_FEATURE_BULLETS[plan].map((feature) => (
                    <li key={feature} className="flex gap-2"><span aria-hidden className="text-emerald-700">✓</span><span>{tr(feature)}</span></li>
                  ))}
                </ul>
                {!current && plan !== "free" && (
                  <Link href={href} onClick={onClose}
                    className={`flex min-h-11 items-center justify-center rounded-xl border px-3 py-2 text-center text-sm font-semibold no-underline ${emphasize ? "border-emerald-800 bg-emerald-800 !text-white hover:bg-emerald-900" : "border-emerald-200 bg-white !text-emerald-900 hover:bg-emerald-50"}`}>
                    {plan === "pro" ? tr("Proプランを見る") : tr("Businessプランを見る")}
                  </Link>
                )}
              </section>
            );
          })}
        </div>
      </div>
      )}
    </dialog>,
    document.body,
  );
}
