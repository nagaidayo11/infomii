"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { InfomiiWordmark } from "@/components/brand/InfomiiWordmark";
import { Button, Container } from "@/components/ui";
import {
  LP_HEADER_BAR_CLASS,
  LP_HEADER_BRAND_CLASS,
  LP_HEADER_CTA_CLASS,
  LP_HEADER_CTA_DESKTOP_CLASS,
  LP_HEADER_NAV_LINK_CLASS,
} from "@/lib/lp/hotel-accent";

type LpSaasHeaderProps = {
  loginHref: string;
  ctaHref: string;
};

export function LpSaasHeader({ loginHref, ctaHref }: LpSaasHeaderProps) {
  const homeHref = "/lp/business";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const firstMenuLinkRef = useRef<HTMLAnchorElement | null>(null);
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstMenuLinkRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileMenuOpen]);

  return (
    <header className={LP_HEADER_BAR_CLASS}>
      <Container className="flex h-14 items-center gap-2 sm:gap-3">
        <Link href={homeHref} className={LP_HEADER_BRAND_CLASS}>
          <InfomiiWordmark />
        </Link>

        <div className="min-w-0 flex-1 md:flex-none" />

        <nav className="ml-auto hidden shrink-0 flex-wrap items-center justify-end gap-0.5 sm:gap-1 md:flex">
          <a href="#operations" className={LP_HEADER_NAV_LINK_CLASS}>
            現場のメリット
          </a>
          <a href="#live-demo" className={LP_HEADER_NAV_LINK_CLASS}>
            デモ
          </a>
          <a href="#pricing" className={LP_HEADER_NAV_LINK_CLASS}>
            料金
          </a>
          <Link href="/blog" className={LP_HEADER_NAV_LINK_CLASS}>
            ブログ
          </Link>
          <Link href="/contact" className={LP_HEADER_NAV_LINK_CLASS}>
            ご相談
          </Link>
          <Button href={loginHref} variant="ghost" size="md" className="min-h-[44px] rounded-lg px-2 sm:px-4">
            ログイン
          </Button>
          <Button
            href={ctaHref}
            size="md"
            className={LP_HEADER_CTA_DESKTOP_CLASS}
          >
            無料ではじめる
          </Button>
        </nav>

        <button
          type="button"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 md:hidden"
          aria-label="メニューを開く"
          aria-expanded={mobileMenuOpen}
          aria-controls="lp-mobile-menu"
          onClick={() => setMobileMenuOpen(true)}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </Container>

      <>
        <button
          type="button"
          aria-label="メニューを閉じる"
          aria-hidden={!mobileMenuOpen}
          className={`fixed inset-0 z-50 bg-slate-900/40 transition-opacity duration-200 md:hidden ${
            mobileMenuOpen ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
          onClick={() => setMobileMenuOpen(false)}
        />
        <div
          id="lp-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="LPメニュー"
          aria-hidden={!mobileMenuOpen}
          className={`fixed inset-x-0 top-14 z-[60] border-b border-slate-200 bg-white px-4 pb-5 pt-3 shadow-xl transition-[opacity,transform] duration-200 md:hidden ${
            mobileMenuOpen ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-2 opacity-0"
          }`}
        >
          <div className="flex flex-col gap-2">
            <a
              ref={firstMenuLinkRef}
              href="#operations"
              className={LP_HEADER_NAV_LINK_CLASS}
              onClick={() => setMobileMenuOpen(false)}
            >
              現場のメリット
            </a>
            <a
              href="#live-demo"
              className={LP_HEADER_NAV_LINK_CLASS}
              onClick={() => setMobileMenuOpen(false)}
            >
              デモ
            </a>
            <a href="#pricing" className={LP_HEADER_NAV_LINK_CLASS} onClick={() => setMobileMenuOpen(false)}>
              料金
            </a>
            <Link href="/blog" className={LP_HEADER_NAV_LINK_CLASS} onClick={() => setMobileMenuOpen(false)}>
              ブログ
            </Link>
            <Link href="/contact" className={LP_HEADER_NAV_LINK_CLASS} onClick={() => setMobileMenuOpen(false)}>
              ご相談
            </Link>
            <Link href={loginHref} className={LP_HEADER_NAV_LINK_CLASS} onClick={() => setMobileMenuOpen(false)}>
              ログイン
            </Link>
            <Button
              href={ctaHref}
              size="md"
              className={`${LP_HEADER_CTA_CLASS} justify-center`}
            >
              無料ではじめる
            </Button>
          </div>
        </div>
      </>
    </header>
  );
}
