"use client";

import { useLayoutEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useSiteLanguage } from "@/components/site-language-context";
import { isLocalizedPath } from "@/lib/seo/locales";
import { SITE_LANGUAGE_COOKIE } from "@/lib/lp/language-cookie";
import type { SupportedLocale } from "@/lib/localized-content";

const OPTIONS: Array<{ code: SupportedLocale; label: string }> = [
  { code: "ja", label: "日本語" },
  { code: "en", label: "English" },
  { code: "ko", label: "한국어" },
  { code: "zh", label: "简体中文" },
  { code: "zh-TW", label: "繁體中文" },
];

const CHOOSE_LABEL: Record<SupportedLocale, string> = {
  ja: "言語を選ぶ",
  en: "Choose language",
  ko: "언어 선택",
  "zh-TW": "選擇語言", zh: "选择语言",
};

const MENU_EASE = [0.22, 1, 0.36, 1] as const;

function applyLanguage(next: SupportedLocale) {
  document.cookie = `${SITE_LANGUAGE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  const url = new URL(window.location.href);
  if (isLocalizedPath(url.pathname)) {
    url.searchParams.set("lang", next);
    window.location.assign(url);
  } else {
    window.location.reload();
  }
}

function GlobeIcon({ className, onDark }: { className?: string; onDark?: boolean }) {
  return (
    <svg className={className} fill="none" stroke={onDark ? "#fff" : "currentColor"} viewBox="0 0 24 24" strokeWidth={1.7} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 21a9 9 0 100-18 9 9 0 000 18zm0 0c2.5 0 4.5-4 4.5-9S14.5 3 12 3 7.5 7 7.5 12s2 9 4.5 9zm-7.5-9h15"
      />
    </svg>
  );
}

export function SiteLanguageSwitcher({
  lang,
  className = "",
  onDark = false,
}: {
  lang?: SupportedLocale;
  className?: string;
  onDark?: boolean;
}) {
  const contextLang = useSiteLanguage();
  const current = lang ?? contextLang;
  const menuId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const chooseLabel = CHOOSE_LABEL[current];
  const reduceMotion = useReducedMotion();
  const duration = reduceMotion ? 0 : 0.22;

  function closeMenu() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    const panel = menu.current;
    const button = trigger.current;
    if (!open || !panel || !button) return;

    // The portal escapes animated headers and scroll containers. Follow the
    // trigger even when only an inner pane scrolls.
    function position() {
      if (!panel || !button) return;
      const rect = button.getBoundingClientRect();
      const width = document.documentElement.clientWidth;
      const height = window.innerHeight;
      const gap = 8;
      const below = height - rect.bottom - gap * 2;
      const above = rect.top - gap * 2;
      const flip = below < panel.scrollHeight && above > below;
      panel.style.maxHeight = Math.max(0, flip ? above : below) + "px";
      panel.style.top = (flip ? rect.top - gap - panel.offsetHeight : rect.bottom + gap) + "px";
      panel.style.left = Math.max(gap, Math.min(rect.right - panel.offsetWidth, width - panel.offsetWidth - gap)) + "px";
      panel.style.transformOrigin = flip ? "bottom right" : "top right";
    }

    position();
    panel.querySelector<HTMLButtonElement>('[aria-current="true"]')?.focus({ preventScroll: true });
    const observer = new ResizeObserver(position);
    observer.observe(button);
    observer.observe(panel);
    const dismiss = (event: Event) => {
      const target = event.target as Node;
      if (!button.contains(target) && !panel.contains(target)) setOpen(false);
    };
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);

  function choose(next: SupportedLocale) {
    if (next === current) {
      closeMenu();
      return;
    }
    applyLanguage(next);
  }

  return (
    <div
      className={`relative shrink-0 ${className}`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          closeMenu();
        }
      }}
    >
      <button
        type="button"
        ref={trigger}
        className={`language-trigger inline-flex h-10 w-10 items-center justify-center rounded-lg transition ${
          open ? "bg-slate-100 text-slate-900" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        }`}
        style={onDark ? { color: "#fff", backgroundColor: open ? "#ffffff35" : "#ffffff1c" } : undefined}
        aria-label={chooseLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        <GlobeIcon className="h-5 w-5" onDark={onDark} />
      </button>
      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {open ? (
            <motion.div
              ref={menu}
              id={menuId}
              onKeyDown={(event) => {
                const items = Array.from(event.currentTarget.querySelectorAll("button"));
                const index = items.indexOf(document.activeElement as HTMLButtonElement);
                const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 };
                if (event.key === "Tab") {
                  closeMenu();
                } else if (event.key in offsets) {
                  event.preventDefault();
                  items[(index + offsets[event.key] + items.length) % items.length]?.focus();
                }
              }}
              role="menu"
              style={onDark ? { color: "#fff", backgroundColor: open ? "#ffffff35" : "#ffffff1c" } : undefined}
        aria-label={chooseLabel}
              className="language-options fixed z-[300] grid w-[13.5rem] max-w-[calc(100vw-1rem)] overflow-y-auto overscroll-contain grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration, ease: MENU_EASE }}
            >
              {OPTIONS.map((option) => {
                const active = option.code === current;
                return (
                  <button
                    key={option.code}
                    type="button"
                    role="menuitem"
                    lang={option.code}
                    tabIndex={-1}
                    className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                      active ? "bg-emerald-50 text-emerald-900" : "text-slate-700 hover:bg-slate-50"
                    }`}
                    aria-current={active ? "true" : undefined}
                    onClick={() => choose(option.code)}
                  >
                    {option.label}
                  </button>
                );
              })}
            </motion.div>
          ) : null}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}
