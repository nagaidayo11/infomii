"use client";

import { useLocale } from "@/components/locale-context";

type GuestHeaderBackButtonProps = {
  /** When set, navigates to the parent guest page. Omitted in the editor preview. */
  href?: string | null;
};

function backLabel(locale: string): string {
  if (locale === "ko") return "뒤로";
  if (locale === "zh-TW") return "返回";
  if (locale === "zh") return "返回";
  if (locale === "en") return "Back";
  return "戻る";
}

function BackChevron() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 6l-6 6 6 6" />
    </svg>
  );
}

const buttonClass =
  "ui-pop-tap inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm";

/** Compact back control for the left side of a child guest-page header. */
export function GuestHeaderBackButton({ href }: GuestHeaderBackButtonProps) {
  const label = backLabel(useLocale());
  if (href) {
    return (
      <a href={href} aria-label={label} className={buttonClass}>
        <BackChevron />
      </a>
    );
  }
  return (
    <button type="button" aria-label={label} className={buttonClass}>
      <BackChevron />
    </button>
  );
}
