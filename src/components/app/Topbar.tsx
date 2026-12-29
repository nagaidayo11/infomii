"use client";

import { useSiteLanguage, useSiteText } from "@/components/SiteLanguage";
import { SiteLanguageSwitcher } from "@/components/SiteLanguageSwitcher";

import { usePathname } from "next/navigation";
import { useRef, useState, useEffect, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { APP_NAV_ITEMS } from "./app-nav-items";
import { InfomiiLoader } from "@/components/brand/InfomiiLoader";
import { useProfileDisplayName } from "@/lib/use-profile-display-name";
import { getAvatarInitials } from "@/lib/user-label";

type TopbarProps = {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  /** Opens slide-in navigation (mobile only). */
  onOpenMobileNav?: () => void;
};

const SECTION_TITLES: Record<string, string> = {
  "/dashboard/summary": "ダッシュボード",
};

function getSectionTitle(pathname: string | null): string {
  if (!pathname) return "";
  if (pathname.startsWith("/editor")) return "編集";

  const extra = SECTION_TITLES[pathname];
  if (extra) return extra;

  const exactNav = APP_NAV_ITEMS.find((item) => item.href === pathname);
  if (exactNav) return exactNav.label;

  const prefixNav = [...APP_NAV_ITEMS]
    .filter((item) => item.href !== "/dashboard" && pathname.startsWith(item.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
  if (prefixNav) return prefixNav.label;

  return pathname.startsWith("/dashboard") ? "ダッシュボード" : "";
}

export function Topbar({ title: _title, subtitle: _subtitle, actions, onOpenMobileNav }: TopbarProps) {
  const tr = useSiteText();
  const lang = useSiteLanguage();
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { displayName, loaded: profileLoaded } = useProfileDisplayName();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const updateMenuPosition = () => {
    const el = triggerRef.current;
    if (!el || typeof window === "undefined") return;
    const rect = el.getBoundingClientRect();
    setMenuPos({
      top: rect.bottom + 8,
      right: window.innerWidth - rect.right,
    });
  };

  useLayoutEffect(() => {
    if (!menuOpen) return;
    updateMenuPosition();
    window.addEventListener("scroll", updateMenuPosition, true);
    window.addEventListener("resize", updateMenuPosition);
    return () => {
      window.removeEventListener("scroll", updateMenuPosition, true);
      window.removeEventListener("resize", updateMenuPosition);
    };
  }, [menuOpen]);

  useEffect(() => {
    function handlePointerDown(e: MouseEvent) {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t)) return;
      if (panelRef.current?.contains(t)) return;
      setMenuOpen(false);
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handlePointerDown, true);
      return () => document.removeEventListener("mousedown", handlePointerDown, true);
    }
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const sectionTitle = getSectionTitle(pathname);
  const email = user?.email;
  const initials = getAvatarInitials(displayName, email);

  const userMenu =
    menuOpen && typeof document !== "undefined" ? (
      createPortal(
        <div
          ref={panelRef}
          className="ui-pop-in fixed z-[200] min-w-[200px] max-w-[min(100vw-1rem,20rem)] rounded-lg border border-[#e6e8eb] bg-white py-1 shadow-[0_8px_24px_rgba(15,23,42,0.08)]"
          role="menu"
          style={{
            top: menuPos.top,
            right: menuPos.right,
          }}
        >
          <div className="border-b border-slate-100 px-3 py-2">
            <p className="truncate text-xs font-medium text-slate-500">{tr("ログイン中")}</p>
            {!profileLoaded ? <div className="w-20"><InfomiiLoader /></div> : displayName ? (
              <>
                <p className="truncate text-sm font-semibold text-slate-900">{displayName}</p>
                {email ? <p className="truncate text-xs text-slate-500">{email}</p> : null}
              </>
            ) : (
              <p className="truncate text-sm text-slate-800">{email || "—"}</p>
            )}
          </div>
          <Link
            href="/settings"
            className="block px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
            role="menuitem"
            onClick={() => setMenuOpen(false)}
          >
            {tr("設定")}
          </Link>
          <button
            type="button"
            className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              void signOut();
            }}
          >
            {tr("ログアウト")}
          </button>
        </div>,
        document.body
      )
    ) : null;

  return (
    <header
      className="flex min-h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 bg-white/90 px-3 backdrop-blur-md sm:gap-4 sm:px-5"
      style={{ paddingTop: "max(0px, env(safe-area-inset-top))" }}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4">
        {onOpenMobileNav && (
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="app-button-native flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#e6e8eb] bg-white text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 lg:hidden"
            aria-label={tr("メニューを開く")}
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}
        <div className="min-w-0 flex-1">
          <div className="hidden min-w-0 items-center gap-2 sm:flex">
            {sectionTitle ? (
              <h1 className="truncate text-[13px] font-semibold tracking-tight text-slate-800">{tr(sectionTitle)}</h1>
            ) : null}
          </div>
          <div className="min-w-0 sm:hidden">
            {sectionTitle ? (
              <h1 className="truncate text-sm font-medium leading-tight text-slate-900">{tr(sectionTitle)}</h1>
            ) : null}
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {actions}
        <SiteLanguageSwitcher />
        <button
          ref={triggerRef}
          type="button"
          onClick={() => {
            setMenuOpen((o) => {
              const next = !o;
              if (next && triggerRef.current && typeof window !== "undefined") {
                const rect = triggerRef.current.getBoundingClientRect();
                setMenuPos({
                  top: rect.bottom + 8,
                  right: window.innerWidth - rect.right,
                });
              }
              return next;
            });
          }}
          className="app-button-native flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200/80 transition hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-300"
          aria-expanded={menuOpen}
          aria-haspopup="true"
          aria-label={displayName ? (lang === "ja" ? `${displayName}${tr("のメニュー")}` : `${displayName} ${tr("のメニュー")}`) : tr("ユーザーメニュー")}
        >
          {profileLoaded ? initials : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="12" cy="8" r="3" /><path d="M5 20a7 7 0 0 1 14 0" />
            </svg>
          )}
        </button>
      </div>
      {userMenu}
    </header>
  );
}
