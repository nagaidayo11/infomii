"use client";

import { useEffect, useMemo, useState } from "react";
import {
  createStripeCheckoutSession,
  createStripePortalSession,
  getCurrentHotelSubscription,
  getCurrentUserHotelRole,
  trackUpgradeClick,
} from "@/lib/storage";
import { purchaseAppleSubscription } from "@/lib/apple-iap-client";
import { shouldUseAppleIapBilling } from "@/lib/app-store-compliance";
import { buildBillingLoginHref, isLoginRequiredMessage } from "@/lib/billing-auth";
import { isNativeIapAvailable } from "@/lib/native-iap";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";
import { Button } from "@/components/ui";
import { lpText } from "@/lib/lp/lp-text";
import type { SupportedLocale } from "@/lib/localized-content";

type Plan = "pro" | "business";

type CheckoutButtonProps = {
  lang?: SupportedLocale;
  plan: Plan;
  interval?: "monthly" | "yearly";
  variant?: "primary" | "secondary";
  className?: string;
  adaptiveBusinessCta?: boolean;
  showUpgradeHint?: boolean;
  children: React.ReactNode;
};

/**
 * LP料金セクション用の申し込みボタン。
 * ログイン済みなら現在プランに応じてCheckout/Portalへ、未ログインならログインへ遷移。
 */
export function CheckoutButton({
  lang = "ja",
  plan,
  interval = "monthly",
  variant = "primary",
  className = "",
  adaptiveBusinessCta = false,
  showUpgradeHint = false,
  children,
}: CheckoutButtonProps) {
  const tr = lpText(lang);
  const [loading, setLoading] = useState(false);
  const [subscription, setSubscription] = useState<Awaited<ReturnType<typeof getCurrentHotelSubscription>>>(null);
  const [canManageBilling, setCanManageBilling] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void Promise.all([getCurrentHotelSubscription(), getCurrentUserHotelRole()])
      .then(([sub, role]) => {
        if (mounted) setSubscription(sub);
        if (!mounted) return;
        if (role === "admin" || role === "editor" || role === "viewer") {
          setCanManageBilling(false);
        } else {
          setCanManageBilling(true);
        }
      })
      .catch(() => {
        if (mounted) {
          setSubscription(null);
          setCanManageBilling(true);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const isPaidPlan = subscription?.plan === "pro" || subscription?.plan === "business";
  const isActive = subscription?.status === "active" || subscription?.status === "trialing";
  const shouldOpenPortal = isPaidPlan && isActive;
  const buttonLabel = useMemo(() => {
    if (!adaptiveBusinessCta || plan !== "business") {
      return children;
    }
    if (!shouldOpenPortal) return tr("Businessプランを申し込む");
    if (subscription?.plan === "business") return tr("請求情報を管理");
    return tr("Businessプランへアップグレード");
  }, [adaptiveBusinessCta, plan, shouldOpenPortal, subscription?.plan, children, lang]);

  const handleClick = async () => {
    if (loading) return;
    if (!canManageBilling) {
      setMessage(tr("課金操作はオーナーのみ可能です。オーナーに依頼してください。"));
      return;
    }
    setMessage(null);

    const supabase = getBrowserSupabaseClient();
    if (supabase) {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError && isLoginRequiredMessage(String(sessionError.message ?? ""))) {
        window.location.href = buildBillingLoginHref();
        return;
      }
      if (!session?.access_token) {
        window.location.href = buildBillingLoginHref();
        return;
      }
    }

    setLoading(true);
    try {
      await trackUpgradeClick(plan === "business" ? "lp-pricing-business" : "lp-pricing-pro");

      if (shouldUseAppleIapBilling() && isNativeIapAvailable()) {
        if (shouldOpenPortal && subscription?.billingProvider === "apple") {
          window.location.href = "/settings/billing";
          return;
        }
        if (!shouldOpenPortal) {
          await purchaseAppleSubscription(plan, interval === "yearly" ? "yearly" : "monthly");
          window.location.href = "/settings/billing?billing=success";
          return;
        }
      }

      const url = shouldOpenPortal
        ? await createStripePortalSession()
        : await createStripeCheckoutSession({
          plan,
          interval,
          successPath: "/dashboard?billing=success",
          cancelPath: "/lp/business#pricing-plans",
        });
      window.location.href = url;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (isLoginRequiredMessage(msg)) {
        window.location.href = buildBillingLoginHref();
        return;
      }
      if (msg.includes("すでに有料プランです")) {
        try {
          const portalUrl = await createStripePortalSession();
          window.location.href = portalUrl;
          return;
        } catch (portalError) {
          const portalMsg = portalError instanceof Error ? portalError.message : String(portalError);
          if (isLoginRequiredMessage(portalMsg)) {
            window.location.href = buildBillingLoginHref();
            return;
          }
          setLoading(false);
          setMessage(portalMsg || tr("決済ページの起動に失敗しました"));
          return;
        }
      }
      if (msg.includes("Stripe顧客情報")) {
        setLoading(false);
        setMessage(tr("契約情報の同期中です。しばらくしてからもう一度お試しください。"));
        return;
      }
      setLoading(false);
      setMessage(msg || tr("申し込みの開始に失敗しました"));
    }
  };

  return (
    <div className="space-y-1.5">
      <Button
        type="button"
        variant={variant}
        className={`ui-pop-tap ${className}`.trim()}
        onClick={handleClick}
        disabled={loading || !canManageBilling}
      >
        {loading ? tr("処理中…") : buttonLabel}
      </Button>
      {!canManageBilling ? (
        <p className="text-center text-xs text-slate-500">{tr("課金操作はオーナーのみ可能です。オーナーに依頼してください。")}</p>
      ) : null}
      {showUpgradeHint && plan === "business" && subscription?.plan === "pro" && isActive ? (
        <p className="text-center text-xs text-slate-500">{tr("現在の契約から決済ページでBusinessプランへ変更できます。")}</p>
      ) : null}
      {message ? <p className="text-center text-xs text-rose-600">{message}</p> : null}
    </div>
  );
}
