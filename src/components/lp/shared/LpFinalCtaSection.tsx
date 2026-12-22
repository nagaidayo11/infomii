"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Button, Container } from "@/components/ui";
import { ScrollReveal } from "@/components/motion";
import { LP_HOTEL_CTA_LG_CLASS } from "@/lib/lp/hotel-accent";
import { lpText } from "@/lib/lp/lp-text";
import type { SupportedLocale } from "@/lib/localized-content";

type LpFinalCtaSectionProps = {
  lang?: SupportedLocale;
  ctaHref: string;
  loginHref: string;
  demoEditorHref: string;
  title: React.ReactNode;
  description: ReactNode;
  trustPoints: readonly string[];
  revealIntensity?: "subtle" | "default" | "strong";
};

export function LpFinalCtaSection({
  lang = "ja",
  ctaHref,
  loginHref,
  demoEditorHref,
  title,
  description,
  trustPoints,
  revealIntensity = "subtle",
}: LpFinalCtaSectionProps) {
  const tr = lpText(lang);
  return (
    <section
      id="final-cta"
      className="relative isolate overflow-hidden border-t border-emerald-900/10 bg-[linear-gradient(145deg,#064e3b_0%,#0f172a_55%,#065f46_100%)] py-16 sm:py-20"
    >
      <div
        className="lp-glow-pulse pointer-events-none absolute -left-20 top-0 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl"
        aria-hidden
      />
      <div
        className="lp-glow-pulse pointer-events-none absolute -right-16 bottom-0 h-72 w-72 rounded-full bg-ds-accent/15 blur-3xl"
        style={{ animationDelay: "0.8s" }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-ds-accent/40 to-transparent"
        aria-hidden
      />
      <ScrollReveal intensity={revealIntensity}>
        <Container size="sm" className="relative text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-200/90">{tr("はじめ方")}</p>
          <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.5rem]">{title}</h2>
          <p data-after-typing="" className="mt-4 text-lg leading-relaxed text-emerald-50/85">{description}</p>
          <ul data-after-typing="" className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-emerald-50">
            {trustPoints.map((point) => (
              <li key={point} className="flex items-center gap-1.5">
                <span aria-hidden className="text-emerald-300">✓</span>
                {point}
              </li>
            ))}
          </ul>
          <div data-after-typing="" className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Button
              href={ctaHref}
              size="lg"
              className={`${LP_HOTEL_CTA_LG_CLASS} lp-cta-attention`}
            >
              {tr("無料ではじめる")}
            </Button>
            <Button
              href={demoEditorHref}
              variant="secondary"
              size="lg"
              className="min-h-[52px] border-white/25 bg-white/10 !text-base !text-white hover:bg-white/20"
            >
              {tr("登録なしで触る（30秒デモ）")}
            </Button>
          </div>
          <p data-after-typing="" className="mt-4 text-sm text-emerald-100/70">
            {tr("すでにアカウントをお持ちの方は")}{" "}
            <Link href={loginHref} className="font-medium text-emerald-200 underline hover:no-underline">
              {tr("ログイン")}
            </Link>
            {tr("。")}
            {lang === "zh-TW" ? null : lang === "zh" ? null : " "}
            {tr("導入や使い方の相談は")}{" "}
            <Link href="/contact?topic=consult" className="font-medium text-emerald-200 underline hover:no-underline">
              {tr("気軽にどうぞ")}
            </Link>
          </p>
        </Container>
      </ScrollReveal>
    </section>
  );
}
