"use client";

import { useEffect, useState, type ReactNode } from "react";
import { PublicFooterBackButton } from "@/components/public-footer-back-button";
import { guestParentSlugFromReferer } from "@/lib/guest-page-link";
import { useLocale } from "@/components/locale-context";

type GuestPageBackButtonProps = {
  /** Server-resolved back control (preferred). */
  serverBack?: ReactNode;
  currentSlug: string;
};

/**
 * Ensures a back control appears after parent → child navigation even when
 * `?from=` / Referer were missing on the SSR pass (client soft-nav / privacy).
 */
export function GuestPageBackButton({ serverBack, currentSlug }: GuestPageBackButtonProps) {
  const [clientBack, setClientBack] = useState<ReactNode>(null);
  const locale = useLocale();
  const backLabel = locale === "ko" ? "← 뒤로" : locale === "zh" ? "← 返回" : locale === "en" ? "← Back" : "← 戻る";

  useEffect(() => {
    if (serverBack) return;
    const parent = guestParentSlugFromReferer(
      typeof document !== "undefined" ? document.referrer : null,
      currentSlug,
    );
    if (!parent) return;
    setClientBack(
      <PublicFooterBackButton
        fallbackHref={`/v/${encodeURIComponent(parent)}`}
        label={backLabel}
      />,
    );
  }, [serverBack, currentSlug]);

  const node = serverBack ?? clientBack;
  if (!node) return null;
  return <>{node}</>;
}
