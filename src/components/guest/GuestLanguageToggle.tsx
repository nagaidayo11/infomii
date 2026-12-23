"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { SupportedLocale } from "@/lib/localized-content";

type GuestLanguageToggleProps = {
  locale: SupportedLocale;
  /** Optional toast when the menu opens or a language is chosen */
  onHint?: () => void;
  /**
   * Kept for callers in phone mocks. Dropdown is anchored under the toggle
   * inside the header stack (no full-screen sheet), so clipping is avoided
   * without a portal.
   */
  contained?: boolean;
  className?: string;
} & (
  | { editorHint: true; onLocaleChange?: never }
  | { editorHint?: false; onLocaleChange: (locale: SupportedLocale) => void }
);

const LOCALES: Array<{ code: SupportedLocale; label: string }> = [
  { code: "ja", label: "日本語" },
  { code: "en", label: "English" },
  { code: "zh", label: "简体中文" },
  { code: "zh-TW", label: "繁體中文" },
  { code: "ko", label: "한국어" },
];

const MENU_ANIM_MS = 160;

function GlobeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.7} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 21a9 9 0 100-18 9 9 0 000 18zm0 0c2.5 0 4.5-4 4.5-9S14.5 3 12 3 7.5 7 7.5 12s2 9 4.5 9zm-7.5-9h15"
      />
    </svg>
  );
}

function menuCopy(locale: SupportedLocale) {
  if (locale === "ko") return { list: "Language", close: "닫기" };
  if (locale === "zh-TW") return { list: "Language", close: "關閉" };
  if (locale === "zh") return { list: "Language", close: "关闭" };
  if (locale === "en") return { list: "Language", close: "Close" };
  return { list: "Language", close: "閉じる" };
}

function editorHintCopy(locale: SupportedLocale) {
  if (locale === "ko") {
    return "편집 중에는 선택한 언어로 표시합니다. 미리보기, 공개, 공개 업데이트 때 다른 언어로 자동 번역됩니다. 번역 결과는 미리보기 또는 공개 페이지의 Language에서 확인할 수 있습니다.";
  }
  if (locale === "zh-TW") {
    return "編輯時按所選語言顯示。預覽、發佈和更新已發佈頁面時會自動翻譯。翻譯結果可在預覽或公開頁面的 Language 中確認。";
  }
  if (locale === "zh") {
    return "编辑时按所选语言显示。预览、发布和更新已发布页面时会自动翻译。翻译结果可在预览或公开页面的 Language 中确认。";
  }
  if (locale === "en") {
    return "While editing, content is shown in the language you chose. Preview, publish, and published updates translate it automatically. Check the result with Language on the preview or published page.";
  }
  return "編集中は選んだ言語で表示します。プレビュー・公開・公開更新時にほかの言語へ自動翻訳されます。翻訳結果はプレビューまたは公開ページの Language で確認できます。";
}

/** Editor-only note. Sits in the gray space to the right of the phone, outside the clipped screen. */
function EditorLanguageHint({
  open,
  anchorRef,
  locale,
}: {
  open: boolean;
  anchorRef: RefObject<HTMLDivElement | null>;
  locale: SupportedLocale;
}) {
  const [box, setBox] = useState<{ top: number; left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const button = anchor.getBoundingClientRect();
      const screen = anchor.closest("[data-phone-screen]");
      const canvas = anchor.closest("[data-editor-column='canvas']");
      const phoneBox = screen?.parentElement?.getBoundingClientRect();
      const canvasBox = canvas?.getBoundingClientRect();
      const gap = 14;
      const left = (phoneBox?.right ?? button.right) + gap;
      const gutterRight = (canvasBox?.right ?? window.innerWidth) - 12;
      let width = Math.min(280, gutterRight - left);
      let finalLeft = left;
      if (width < 168) {
        width = Math.min(280, Math.max(168, window.innerWidth - 24));
        finalLeft = Math.max(12, Math.min(button.left, window.innerWidth - width - 12));
      }
      const height = 140;
      let top = Math.max(12, button.top - 4);
      if (top + height > window.innerHeight - 12) top = Math.max(12, window.innerHeight - height - 12);
      setBox({ top, left: finalLeft, width });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, anchorRef]);

  if (!open || !box || typeof document === "undefined") return null;
  return createPortal(
    <div
      data-editor-language-hint
      role="status"
      className="fixed z-[80] rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left text-[13px] font-medium leading-relaxed text-slate-700 shadow-[0_12px_32px_rgba(15,23,42,0.16)]"
      style={{ top: box.top, left: box.left, width: box.width }}
    >
      {editorHintCopy(locale)}
    </div>,
    document.body,
  );
}

/**
 * Header Language control: compact button + dropdown list anchored under the toggle.
 */
export function GuestLanguageToggle({
  locale,
  onLocaleChange,
  editorHint,
  onHint,
  contained: _contained = false,
  className = "",
}: GuestLanguageToggleProps) {
  const [mounted, setMounted] = useState(false);
  const [entered, setEntered] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const copy = menuCopy(locale);

  function openMenu() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setMounted(true);
    onHint?.();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setEntered(true));
    });
  }

  function closeMenu() {
    setEntered(false);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setMounted(false);
      closeTimerRef.current = null;
    }, MENU_ANIM_MS);
  }

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };
    const onPointerDown = (event: PointerEvent) => {
      const root = rootRef.current;
      if (!root) return;
      const target = event.target;
      if (target instanceof Element && target.closest("[data-editor-language-hint]")) return;
      if (target instanceof Node && !root.contains(target)) {
        closeMenu();
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [mounted]);

  return (
    <div ref={rootRef} className={"relative " + className}>
      <button
        type="button"
        onClick={() => (mounted ? closeMenu() : openMenu())}
        className="ui-pop-tap inline-flex items-center gap-1.5 rounded-md px-1 py-1 text-[12px] font-medium text-slate-600 transition hover:text-slate-900"
        aria-label={copy.list}
        aria-expanded={entered}
        aria-haspopup={editorHint ? undefined : "listbox"}
        aria-controls={mounted ? listId : undefined}
      >
        <GlobeIcon className="h-4 w-4" />
        <span>{copy.list}</span>
      </button>

      {editorHint ? <EditorLanguageHint open={mounted} anchorRef={rootRef} locale={locale} /> : null}

      {mounted && !editorHint ? (
        <div
          id={listId}
          role="listbox"
          aria-label={copy.list}
          className={
            "absolute right-0 top-[calc(100%+4px)] z-[100] min-w-[8.5rem] overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-[0_8px_24px_rgba(15,23,42,0.14)] " +
            "origin-top transition-[opacity,transform] duration-150 ease-out will-change-transform " +
            (entered ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0")
          }
        >
          {LOCALES.map((item) => {
            const active = locale === item.code;
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onLocaleChange(item.code);
                  onHint?.();
                  closeMenu();
                }}
                className={
                  "ui-pop-tap flex w-full items-center px-3 py-1.5 text-left text-[13px] font-medium transition " +
                  (active
                    ? "bg-[#2D7078] !text-white"
                    : "text-slate-800 hover:bg-slate-50")
                }
                style={active ? { color: "#ffffff" } : undefined}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
