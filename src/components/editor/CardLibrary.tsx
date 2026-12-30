"use client";

import { LocaleProvider } from "@/components/locale-context";
import { localizeDemoCards } from "@/lib/demo/localize-demo";
import { useSiteLanguage, useSiteText } from "@/components/SiteLanguage";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CardRenderer } from "@/components/cards/CardRenderer";
import { LineIcon } from "@/components/cards/LineIcon";
import {
  getLibrarySections,
  getQuickPresets,
  getPresetMinimumPlan,
  type LibraryAudience,
  type LibraryItem,
  type QuickPreset,
} from "@/lib/editor/card-library-config";
import {
  LABEL_ROW_LIBRARY_PRESETS,
  infoContentFromFacilityPreset,
  isFacilityInfoType,
  type LabelRowLibraryPreset,
} from "@/lib/editor/facility-info-presets";
import {
  BUSINESS_ONLY_CARD_TYPES,
  CARD_TYPE_LABELS,
  createEmptyCard,
  getMinimumPlanForCardType,
  type CardType,
  type EditorCard,
  type EditorPlanTier,
} from "./types";
import { useEditorHoverPreviewEnabled } from "./useEditorHoverPreview";
import { ClientShellContext } from "@/components/app-shell/ClientShellProvider";
import { useClientShell } from "@/components/app-shell/useClientShell";
import { AppBlockIcon } from "@/components/app-shell/icons/AppBlockIcons";
import { AppSegmentedControl } from "@/components/app-shell/primitives/AppSegmentedControl";

export { LIBRARY_SECTIONS_HOTEL as LIBRARY_SECTIONS } from "@/lib/editor/card-library-config";

type CardLibraryProps = {
  onAddCard: (type: CardType) => void;
  onAddPreset?: (preset: QuickPreset) => void;
  /** Insert unified label-row (`info`) seeded from a facility preset. */
  onAddLabelRowPreset?: (preset: LabelRowLibraryPreset) => void;
  canUseProBlocks?: boolean;
  canUseBusinessBlocks?: boolean;
  onLockedAddCard?: (type: CardType) => void;
  libraryAudience: LibraryAudience;
  onLibraryAudienceChange: (audience: LibraryAudience) => void;
  /** Web hotel product hides personal library; App keeps the switch. Default true. */
  showAudienceSwitch?: boolean;
};

function PlanGateBadge({ plan }: { plan: "pro" | "business" }) {
  const isBusiness = plan === "business";
  return (
    <span
      className={
        "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border " +
        (isBusiness
          ? "border-violet-300 bg-violet-100 text-violet-700"
          : "border-sky-300 bg-sky-100 text-sky-700")
      }
      aria-label={isBusiness ? "Business" : "Pro"}
      title={isBusiness ? "Business" : "Pro"}
    >
      <svg className="h-2.5 w-2.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M4 18h16l-1.4-8.3a1 1 0 0 0-1.66-.58L13.7 12.1a1 1 0 0 1-1.4 0L7.06 9.12a1 1 0 0 0-1.66.58L4 18zm3.2-11.5a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4zm9.6 0a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4zM12 8.1A1.9 1.9 0 1 0 12 4.3a1.9 1.9 0 0 0 0 3.8z" />
      </svg>
    </span>
  );
}

function BusinessBadge() {
  return (
    <span
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-violet-300 bg-violet-100 text-violet-700"
      aria-label="Business"
      title="Business"
    >
      <svg className="h-2.5 w-2.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M4 18h16l-1.4-8.3a1 1 0 0 0-1.66-.58L13.7 12.1a1 1 0 0 1-1.4 0L7.06 9.12a1 1 0 0 0-1.66.58L4 18zm3.2-11.5a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4zm9.6 0a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4zM12 8.1A1.9 1.9 0 1 0 12 4.3a1.9 1.9 0 0 0 0 3.8z" />
      </svg>
    </span>
  );
}

type TooltipPosition = {
  left: number;
  top: number;
  side: "right" | "left";
};

const TOOLTIP_VIEWPORT_MARGIN = 10;
/** Layout width for desktop hover tooltip (readable “phone-ish” preview). */
const LIVE_PREVIEW_NATURAL_WIDTH = 300;
/** Slightly shrink live block chrome on desktop hover preview only. */
const LIVE_PREVIEW_DETAIL_SCALE = 0.935;

/** 外枠はそのまま、内側のブロック表示を枠いっぱいに広げる（モバイル / アプリ） */
function useLibraryPreviewExpandInner(): boolean {
  const { isAppShell } = useClientShell();
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const sync = () => setMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return isAppShell || mobile;
}
/**
 * Fallback width for horizontal placement before the tooltip first measures — approx. preview column + paddings/chrome.
 */
const TOOLTIP_PLACEHOLDER_WIDTH = LIVE_PREVIEW_NATURAL_WIDTH + 88;
const TOOLTIP_GAP = 8;
/** Motion rhythm aligned with onboarding UI timings. */
const HOVER_CLOSE_DELAY_MS = 100;
const MOBILE_LONG_PRESS_PREVIEW_MS = 420;
const MOBILE_LONG_PRESS_MOVE_TOLERANCE = 14;
const MOBILE_BLOCK_PREVIEW_OVERLAY_CLASS =
  "ui-soft-dim fixed inset-0 z-[10000] bg-slate-900/22 backdrop-blur-[10px] lg:hidden";
const MOBILE_BLOCK_PREVIEW_CARD_CLASS =
  "ui-soft-float mx-auto mt-[12vh] w-[calc(100%-2.5rem)] max-w-sm rounded-2xl border border-white/80 bg-white/95 p-3.5 shadow-[0_28px_64px_-22px_rgba(15,23,42,0.28)]";
/** Hover preview fade out duration (matches CSS transition). */
const TOOLTIP_FADE_MS = 220;

type PreviewMode = "live" | "image" | "text";
type PreviewSpec = {
  mode: PreviewMode;
  title: string;
  previewData?: { card: EditorCard };
  imageSrc?: string;
  imageAlt?: string;
  showImage?: boolean;
};

const PREVIEW_SPEC_BY_TYPE: Record<CardType, PreviewSpec> = (Object.keys(CARD_TYPE_LABELS) as CardType[]).reduce(
  (acc, type) => {
    const previewCard = createEmptyCard(type, `preview-${type}`, 0);
    acc[type] = {
      mode: "live",
      title: CARD_TYPE_LABELS[type],
      previewData: { card: previewCard },
      showImage: false,
    };
    return acc;
  },
  {} as Record<CardType, PreviewSpec>
);

function LiveCardPreview({ card: source, expandInner = false }: { card: EditorCard; expandInner?: boolean }) {
  const clientShell = useClientShell();
  const lang = useSiteLanguage();
  const card = useMemo(() => localizeDemoCards([source], lang)[0], [source, lang]);
  const scaledRef = useRef<HTMLDivElement | null>(null);
  /**
   * Avoid a tall placeholder height (previously 480px): it inflated the tooltip on first layout,
   * then `ResizeObserver` recomputed a smaller height and `top` jumped downward.
   * Until the first measure, only fix width so natural height matches content immediately.
   */
  const [clipBox, setClipBox] = useState<{ w: number; h: number } | null>(null);
  // Content changes (same type/id family) must remount the clip measure — stale h clips taller presets.
  const contentKey = useMemo(() => {
    try {
      return `${card.type}:${card.id}:${JSON.stringify(card.content ?? null)}`;
    } catch {
      return `${card.type}:${card.id}`;
    }
  }, [card.type, card.id, card.content]);

  useLayoutEffect(() => {
    if (expandInner) return;
    const scaled = scaledRef.current;
    if (!scaled) return;


    const fit = () => {
      const r = scaled.getBoundingClientRect();
      const w = r.width;
      const h = r.height;
      if (w <= 1 || h <= 1) return;
      // ceil avoids sub-pixel clipping of the scaled card border/shadow
      setClipBox({ w: Math.ceil(w), h: Math.ceil(h) });
    };

    const ro = new ResizeObserver(fit);
    ro.observe(scaled);
    // Nested images / fonts can settle after the first layout pass.
    const raf = window.requestAnimationFrame(fit);
    window.addEventListener("resize", fit);
    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [contentKey, expandInner]);

  if (expandInner) {
    return (
      <div data-library-live-preview className="library-preview-root w-full">
        <div className="library-preview-frame box-border w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 shadow-sm">
          <div className="library-preview-inner w-full min-w-0 overflow-hidden">
            <ClientShellContext.Provider value={{ ...clientShell, isNativeUi: false }}>
              <LocaleProvider value={lang}>
                <CardRenderer card={card} />
              </LocaleProvider>
            </ClientShellContext.Provider>
          </div>
        </div>
      </div>
    );
  }

  const clipWidth = clipBox?.w ?? LIVE_PREVIEW_NATURAL_WIDTH * LIVE_PREVIEW_DETAIL_SCALE;
  const clipStyle =
    clipBox != null ? { width: clipBox.w, height: clipBox.h } : { width: clipWidth };

  return (
    <div
      data-library-live-preview
      className="box-border flex w-fit max-w-full justify-center bg-transparent p-0"
    >
      <div className="max-w-full overflow-hidden" style={clipStyle}>
        <div
          ref={scaledRef}
          style={{
            width: LIVE_PREVIEW_NATURAL_WIDTH,
            transform: `scale(${LIVE_PREVIEW_DETAIL_SCALE})`,
            transformOrigin: "top left",
          }}
        >
          <div className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 shadow-sm">
            <ClientShellContext.Provider value={{ ...clientShell, isNativeUi: false }}>
              <LocaleProvider value={lang}>
                <CardRenderer card={card} />
              </LocaleProvider>
            </ClientShellContext.Provider>
          </div>
        </div>
      </div>
    </div>
  );
}

function renderPreviewVisual(spec: PreviewSpec, expandInner: boolean, tr: (key: string) => string) {
  const previewCard = spec.previewData?.card;
  if (!previewCard) {
    return (
      <div className="flex aspect-[16/9] w-full items-center justify-center rounded-lg border border-dashed border-slate-200 bg-white text-slate-500">
        <span className="text-xs">{tr("プレビューを読み込めません")}</span>
      </div>
    );
  }
  return (
    <div className={expandInner ? "w-full" : "w-fit max-w-full"}>
      <LiveCardPreview card={previewCard} expandInner={expandInner} />
    </div>
  );
}

function LibraryTooltipPortal({
  open,
  tooltipId,
  item,
  spec,
  anchorRef,
  expandInner,
}: {
  open: boolean;
  tooltipId: string;
  item: LibraryItem;
  spec: PreviewSpec;
  anchorRef: React.RefObject<HTMLElement | null>;
  expandInner: boolean;
}) {
  const tr = useSiteText();
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const wasPlacedRef = useRef(false);
  const planGate = getMinimumPlanForCardType(item.type);
  const isGatedType = planGate !== "free";
  const [mounted, setMounted] = useState(false);
  const [entered, setEntered] = useState(false);
  const [position, setPosition] = useState<TooltipPosition>({ left: -99999, top: -99999, side: "right" });
  /** After first clamp pass, avoids a one-frame flicker at the origin. */
  const [placed, setPlaced] = useState(false);

  useEffect(() => {
    if (open) {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      const frame = requestAnimationFrame(() => setMounted(true));
      return () => cancelAnimationFrame(frame);
    }
    const delay = wasPlacedRef.current ? TOOLTIP_FADE_MS : 0;
    exitTimerRef.current = window.setTimeout(() => {
      setMounted(false);
      setPlaced(false);
      setEntered(false);
      wasPlacedRef.current = false;
      exitTimerRef.current = null;
    }, delay);
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, [open]);

  useEffect(() => {
    if (!mounted || !placed || !open) {
      return;
    }
    let rafIn = 0;
    rafIn = window.requestAnimationFrame(() => setEntered(true));
    return () => {
      window.cancelAnimationFrame(rafIn);
    };
  }, [mounted, placed, open]);

  useLayoutEffect(() => {
    if (!mounted) {
      return;
    }

    let raf = 0;

    const updatePosition = () => {
      const anchorEl = anchorRef.current;
      if (!anchorEl) return;
      cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(() => {
        const rect = anchorEl.getBoundingClientRect();
        const tipEl = tooltipRef.current;
        const tipRect = tipEl?.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        let tw = tipRect && tipRect.width > 48 ? tipRect.width : TOOLTIP_PLACEHOLDER_WIDTH;
        const th = tipRect && tipRect.height > 48 ? tipRect.height : 250;

        tw = Math.min(tw, vw - TOOLTIP_VIEWPORT_MARGIN * 2);

        const preferRight = rect.right + TOOLTIP_GAP + tw <= vw - TOOLTIP_VIEWPORT_MARGIN;
        const side: "right" | "left" = preferRight ? "right" : "left";

        let left =
          side === "right" ? rect.right + TOOLTIP_GAP : rect.left - tw - TOOLTIP_GAP;
        left = Math.max(TOOLTIP_VIEWPORT_MARGIN, Math.min(left, vw - tw - TOOLTIP_VIEWPORT_MARGIN));

        const maxTop = vh - th - TOOLTIP_VIEWPORT_MARGIN;
        const top = Math.max(
          TOOLTIP_VIEWPORT_MARGIN,
          Number.isFinite(maxTop) ? Math.min(rect.top, maxTop) : rect.top
        );

        setPosition({ left, top, side });
        wasPlacedRef.current = true;
        setPlaced(true);
      });
    };

    updatePosition();

    let roTip: ResizeObserver | null = null;
    const attachRo = () => {
      roTip?.disconnect();
      const el = tooltipRef.current;
      if (!el) return false;
      roTip = new ResizeObserver(updatePosition);
      roTip.observe(el);
      return true;
    };
    let attachRaf = 0;
    if (!attachRo()) {
      attachRaf = requestAnimationFrame(() => {
        attachRo();
      });
    }

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(attachRaf);
      roTip?.disconnect();
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [mounted, item.type]);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={tooltipRef}
      id={tooltipId}
      role="tooltip"
      className={
        "pointer-events-none fixed z-[9999] box-border w-max max-w-[min(calc(100vw-20px),588px)] min-w-[min(232px,calc(100vw-28px))] rounded-xl border border-slate-200 bg-white p-2.5 text-[11px] leading-snug text-slate-700 shadow-[0_10px_28px_rgba(15,23,42,0.2)] transition-opacity duration-200 ease-out will-change-[opacity] motion-reduce:transition-none " +
        (entered && open ? "opacity-100" : "opacity-0")
      }
      style={{
        left: position.left,
        top: position.top,
      }}
    >
      <div className="pointer-events-auto max-h-[calc(100vh-40px)] min-h-0 overflow-y-auto overflow-x-hidden">
        <div className={expandInner ? "w-full overflow-hidden" : "flex justify-center overflow-hidden"}>
          {renderPreviewVisual(spec, expandInner, tr)}
        </div>
        <p className="mt-1.5 text-xs font-semibold text-slate-900">{tr(spec.title)}</p>
        <p className={"mt-1 text-[11px] leading-[1.45] " + (isGatedType ? (planGate === "business" ? "text-violet-600" : "text-sky-600") : "text-slate-500")}>
          {tr(item.description)}
        </p>
      </div>
    </div>,
    document.body
  );
}

function DescriptionWithTooltip({
  item,
  parentOpen,
  anchorRef,
  libraryAudience,
  mobilePreviewOpen,
  onMobilePreviewOpenChange,
  onCloseMobilePreview,
}: {
  item: LibraryItem;
  parentOpen: boolean;
  anchorRef: React.RefObject<HTMLElement | null>;
  libraryAudience: LibraryAudience;
  mobilePreviewOpen: boolean;
  onMobilePreviewOpenChange: (open: boolean) => void;
  onCloseMobilePreview: () => void;
}) {
  const tr = useSiteText();
  const planGate = getMinimumPlanForCardType(item.type);
  const isGatedType = planGate !== "free";
  const previewCard = useMemo(
    () => createEmptyCard(item.type, `preview-${item.type}-${libraryAudience}`, 0, libraryAudience),
    [item.type, libraryAudience],
  );
  const spec: PreviewSpec = {
    mode: "live",
    title: item.label,
    previewData: { card: previewCard },
    showImage: false,
  };
  const tooltipId = useId();
  const showTooltip = parentOpen || mobilePreviewOpen;
  const previewExpandInner = useLibraryPreviewExpandInner();

  useEffect(() => {
    if (!mobilePreviewOpen) return;
    const onEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseMobilePreview();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [mobilePreviewOpen, onCloseMobilePreview]);

  const toggleMobileTooltip = (e: React.MouseEvent<HTMLSpanElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onMobilePreviewOpenChange(!mobilePreviewOpen);
  };

  return (
    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center">
      <button
        type="button"
        data-mobile-tooltip-trigger="true"
        aria-label={tr("説明文を表示")}
        className="inline-flex h-8 w-8 touch-manipulation items-center justify-center rounded-full border border-slate-300 bg-white text-xs font-semibold leading-none text-slate-500 lg:hidden"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={toggleMobileTooltip}
        aria-expanded={showTooltip}
        aria-controls={tooltipId}
      >
        i
      </button>
      <LibraryTooltipPortal
        open={parentOpen}
        tooltipId={tooltipId}
        item={item}
        spec={spec}
        anchorRef={anchorRef}
        expandInner={previewExpandInner}
      />
      {mobilePreviewOpen ? (
        createPortal(
          <div
            data-mobile-block-preview-overlay="true"
            className={MOBILE_BLOCK_PREVIEW_OVERLAY_CLASS}
            role="dialog"
            aria-modal="true"
            aria-label={`${tr(item.label)}${tr("のプレビュー")}`}
            onPointerDownCapture={(e) => {
              if (e.target !== e.currentTarget) return;
              e.preventDefault();
              e.stopPropagation();
            }}
            onClickCapture={(e) => {
              if (e.target !== e.currentTarget) return;
              e.preventDefault();
              e.stopPropagation();
              onCloseMobilePreview();
            }}
          >
            <div
              data-mobile-tooltip-panel="true"
              className={"pointer-events-auto " + MOBILE_BLOCK_PREVIEW_CARD_CLASS}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full overflow-hidden">{renderPreviewVisual(spec, previewExpandInner, tr)}</div>
              <div>
                <p className="mt-1.5 text-xs font-semibold text-slate-900">{tr(spec.title)}</p>
                <p
                  className={
                    "mt-1 text-[11px] leading-[1.45] " +
                    (isGatedType ? (planGate === "business" ? "text-violet-600" : "text-sky-600") : "text-slate-500")
                  }
                >
                  {tr(item.description)}
                </p>
              </div>
            </div>
          </div>,
          document.body
        )
      ) : null}
    </span>
  );
}

export const CARD_ICONS: Record<CardType, React.ReactNode> = {
  hero: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  hero_slider: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="3" y="5" width="18" height="14" rx="2" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h8M8 15h6M6.5 12l-1.5 1.5L6.5 15m11-3 1.5 1.5-1.5 1.5" />
    </svg>
  ),
  heading_body: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h16M4 12h16M4 17h10" />
    </svg>
  ),
  info: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  highlight: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
    </svg>
  ),
  action: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
    </svg>
  ),
  welcome: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
    </svg>
  ),
  wifi: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
    </svg>
  ),
  breakfast: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  checkout: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  notice: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  nearby: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  map: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  button: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
    </svg>
  ),
  image: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  video: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  ),
  gallery: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="3" y="3" width="7" height="7" rx="1" strokeWidth={2} />
      <rect x="14" y="3" width="7" height="7" rx="1" strokeWidth={2} />
      <rect x="3" y="14" width="7" height="7" rx="1" strokeWidth={2} />
      <rect x="14" y="14" width="7" height="7" rx="1" strokeWidth={2} />
    </svg>
  ),
  faq: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  emergency: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  ),
  laundry: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
    </svg>
  ),
  taxi: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
    </svg>
  ),
  restaurant: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  ),
  spa: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
    </svg>
  ),
  text: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
    </svg>
  ),
  icon: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4m0 4h.01" />
    </svg>
  ),
  schedule: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  menu: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  ),
  divider: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 12h16" />
    </svg>
  ),
  space: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 16h14M8 12h8" />
    </svg>
  ),
  parking: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
    </svg>
  ),
  pageLinks: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
    </svg>
  ),
  iconAccordion: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="3" y="4" width="7" height="7" rx="1.5" strokeWidth={2} />
      <rect x="14" y="4" width="7" height="7" rx="1.5" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15h14M8 19h8" />
    </svg>
  ),
  icon_shortcuts: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="3" y="6" width="6" height="6" rx="1.5" strokeWidth={2} />
      <rect x="11" y="6" width="6" height="6" rx="1.5" strokeWidth={2} />
      <rect x="19" y="6" width="2" height="6" rx="1" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 16h12" />
    </svg>
  ),
  image_tiles: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="3" y="5" width="8" height="8" rx="1.5" strokeWidth={2} />
      <rect x="13" y="5" width="8" height="8" rx="1.5" strokeWidth={2} />
      <rect x="3" y="15" width="8" height="4" rx="1" strokeWidth={2} />
      <rect x="13" y="15" width="8" height="4" rx="1" strokeWidth={2} />
    </svg>
  ),
  storyBand: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="3" y="5" width="18" height="14" rx="2" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 15h10M7 12h6" />
    </svg>
  ),
  photoSplit: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="3" y="5" width="8" height="14" rx="1.5" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 8h7M14 12h7M14 16h5" />
    </svg>
  ),
  editorialCover: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="4" y="3" width="16" height="18" rx="2" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16h10M7 13h7" />
    </svg>
  ),
  dayTimeline: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="7" cy="6" r="1.5" strokeWidth={2} />
      <circle cx="7" cy="12" r="1.5" strokeWidth={2} />
      <circle cx="7" cy="18" r="1.5" strokeWidth={2} />
      <path strokeLinecap="round" strokeWidth={2} d="M7 7.5v3M7 13.5v3M11 6h8M11 12h8M11 18h6" />
    </svg>
  ),
  scrollCards: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="3" y="6" width="10" height="12" rx="1.5" strokeWidth={2} />
      <rect x="15" y="6" width="6" height="12" rx="1.5" strokeWidth={2} />
    </svg>
  ),
  sectionTitle: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeWidth={2} d="M4 8h16M4 12h10M4 16h7" />
    </svg>
  ),
  photoCompare: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="3" y="5" width="8" height="14" rx="1.5" strokeWidth={2} />
      <rect x="13" y="5" width="8" height="14" rx="1.5" strokeWidth={2} />
    </svg>
  ),
  quote: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 8H6v4h3v4H5v-4c0-2.2 1.8-4 4-4zM19 8h-3v4h3v4h-4v-4c0-2.2 1.8-4 4-4z" />
    </svg>
  ),
  checklist: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h11M4 12h11M4 17h11m3-10 1.5 1.5L22 6m-4 6 1.5 1.5L22 11m-4 6 1.5 1.5L22 16" />
    </svg>
  ),
  steps: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="6" cy="6" r="2" strokeWidth={2} />
      <circle cx="18" cy="12" r="2" strokeWidth={2} />
      <circle cx="6" cy="18" r="2" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7.2 16 10.8M16 13.2 8 16.8" />
    </svg>
  ),
  compare: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="3" y="5" width="8" height="14" rx="1.5" strokeWidth={2} />
      <rect x="13" y="5" width="8" height="14" rx="1.5" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 9h.01M17 9h.01" />
    </svg>
  ),
  kpi: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 18h16" />
      <rect x="6" y="11" width="3" height="5" rx=".6" strokeWidth={2} />
      <rect x="11" y="8" width="3" height="8" rx=".6" strokeWidth={2} />
      <rect x="16" y="5" width="3" height="11" rx=".6" strokeWidth={2} />
    </svg>
  ),
  campaign_timer: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="12" cy="13" r="7" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v4l2 2M9 3h6" />
    </svg>
  ),
  tabs_info: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="3" y="5" width="18" height="14" rx="2" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 9h3m4 0h3M7 13h10" />
    </svg>
  ),
  faq_search: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="7" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m20 20-3.5-3.5" />
    </svg>
  ),
  notice_ticker: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 11h14m0 0-3-3m3 3-3 3M3 6h18M3 18h18" />
    </svg>
  ),
  coupon: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 1 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 1 0 0-4V9z" />
    </svg>
  ),
  accordion_info: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  ),
  open_status: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="8" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 2" />
    </svg>
  ),
  breakfast_crowd: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="8" cy="14" r="2.5" strokeWidth={2} />
      <circle cx="16" cy="14" r="2.5" strokeWidth={2} />
      <circle cx="12" cy="9" r="2.5" strokeWidth={2} />
    </svg>
  ),
  dinner_crowd: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 10h16M6 10v8M18 10v8M9 6v4M15 6v4" />
    </svg>
  ),
  spa_crowd: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16c2-3 4-4.5 8-4.5S18 13 20 16" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10c.8-1.2 1.8-2 4-2s3.2.8 4 2" />
    </svg>
  ),
  social_links: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h8M12 8v8" />
      <circle cx="6" cy="12" r="2" strokeWidth={2} />
      <circle cx="18" cy="12" r="2" strokeWidth={2} />
    </svg>
  ),
  contact_hub: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h18v14H3z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7l9 6 9-6" />
    </svg>
  ),
  progress_steps: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="5" cy="12" r="2" strokeWidth={2} />
      <circle cx="12" cy="12" r="2" strokeWidth={2} />
      <circle cx="19" cy="12" r="2" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12h3m4 0h3" />
    </svg>
  ),
  emergency_banner: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 4h.01M4 19h16L12 4z" />
    </svg>
  ),
  scheduled_banner: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <rect x="4" y="5" width="16" height="14" rx="2" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 3v4m8-4v4m-8 6h8" />
    </svg>
  ),
  menu_categories: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h6v4H4V6zm10 0h6v4h-6V6zM4 14h6v4H4v-4zm10 0h6v4h-6v-4z" />
    </svg>
  ),
  daily_special: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  drink_menu: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3h6v3l-1 9H10L9 6V3zM7 21h10" />
    </svg>
  ),
  combo_set_menu: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    </svg>
  ),
  menu_grid: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5h16v14H4z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 10h16M10 5v14M16 5v14" />
    </svg>
  ),
  menu_time_band: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="8" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 2" />
    </svg>
  ),
  // Legacy / existing pages only — hidden from new insertion in library.
  // Keep icon mapping so Record<CardType, ReactNode> stays exhaustive.
  salon_service_menu: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h16" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 12h16" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 17h10" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 16l3 3" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13l-3 3" />
    </svg>
  ),
  menu_sheet_sync: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h16M4 12h10M4 17h14" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 12l3 3m0 0l3-3m-3 3V4" />
    </svg>
  ),
};

function LibraryItemButton({
  sectionId,
  item,
  planGate,
  isGatedType,
  disabled,
  onAdd,
  onActivate,
  onOpenPicker,
  onScheduleClosePicker,
  libraryAudience,
  pickerOpen = false,
  appVariant = false,
}: {
  sectionId: string;
  item: LibraryItem;
  planGate: ReturnType<typeof getMinimumPlanForCardType>;
  isGatedType: boolean;
  disabled: boolean;
  onAdd: (type: CardType) => void;
  /** Return true to handle activation (e.g. toggle a popover) instead of adding. */
  onActivate?: (anchor: HTMLElement) => boolean;
  /** Open picker on hover (no generic hover preview). */
  onOpenPicker?: (anchor: HTMLElement) => void;
  onScheduleClosePicker?: () => void;
  libraryAudience: LibraryAudience;
  pickerOpen?: boolean;
  appVariant?: boolean;
}) {
  const tr = useSiteText();
  const rowRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const longPressPreviewTimerRef = useRef<number | null>(null);
  const longPressPreviewStartRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const longPressPreviewTriggeredRef = useRef(false);
  const blockAddClickRef = useRef(false);
  const [hoverOpen, setHoverOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [pressPreviewOpen, setPressPreviewOpen] = useState(false);
  const hoverPreviewEnabled = useEditorHoverPreviewEnabled() && !appVariant;
  const usesPurposePicker = Boolean(onOpenPicker);
  const previewCard = useMemo(
    () => createEmptyCard(item.type, `press-preview-${item.type}-${libraryAudience}`, 0, libraryAudience),
    [item.type, libraryAudience],
  );
  const pressPreviewSpec: PreviewSpec = useMemo(
    () => ({
      mode: "live",
      title: item.label,
      previewData: { card: previewCard },
      showImage: false,
    }),
    [item.label, previewCard],
  );
  const previewExpandInner = useLibraryPreviewExpandInner();

  const closeMobilePreview = useCallback(() => {
    blockAddClickRef.current = true;
    setMobilePreviewOpen(false);
    window.setTimeout(() => {
      blockAddClickRef.current = false;
    }, 450);
  }, []);

  const clearLongPressPreview = useCallback((blockNextClick = false) => {
    if (longPressPreviewTimerRef.current) {
      window.clearTimeout(longPressPreviewTimerRef.current);
      longPressPreviewTimerRef.current = null;
    }
    longPressPreviewStartRef.current = null;
    setPressPreviewOpen(false);
    if (blockNextClick || longPressPreviewTriggeredRef.current) {
      blockAddClickRef.current = true;
      window.setTimeout(() => {
        blockAddClickRef.current = false;
      }, 450);
    }
    longPressPreviewTriggeredRef.current = false;
  }, []);

  const clearTimers = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (longPressPreviewTimerRef.current) {
      window.clearTimeout(longPressPreviewTimerRef.current);
      longPressPreviewTimerRef.current = null;
    }
  };

  useEffect(
    () => () => {
      clearTimers();
    },
    [],
  );

  const handlePointerEnter = () => {
    if (usesPurposePicker) {
      clearTimers();
      if (rowRef.current && !disabled) {
        onOpenPicker?.(rowRef.current);
      }
      return;
    }
    if (!hoverPreviewEnabled || pickerOpen) return;
    clearTimers();
    setHoverOpen(true);
  };

  const handlePointerLeave = () => {
    if (usesPurposePicker) {
      clearTimers();
      onScheduleClosePicker?.();
      return;
    }
    if (!hoverPreviewEnabled) return;
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => setHoverOpen(false), HOVER_CLOSE_DELAY_MS);
  };

  const handleAddClick = () => {
    if (blockAddClickRef.current || mobilePreviewOpen) {
      if (mobilePreviewOpen) closeMobilePreview();
      return;
    }
    clearTimers();
    setHoverOpen(false);
    setFocusOpen(false);
    if (onActivate && rowRef.current && onActivate(rowRef.current)) return;
    onAdd(item.type);
  };

  const handleRowPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mobilePreviewOpen) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (!appVariant || disabled || usesPurposePicker || e.pointerType === "mouse") return;
    longPressPreviewTriggeredRef.current = false;
    longPressPreviewStartRef.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* Synthetic or already-released pointers can throw; the timer still runs. */
    }
    longPressPreviewTimerRef.current = window.setTimeout(() => {
      longPressPreviewTimerRef.current = null;
      longPressPreviewTriggeredRef.current = true;
      window.getSelection()?.removeAllRanges();
      setPressPreviewOpen(true);
    }, MOBILE_LONG_PRESS_PREVIEW_MS);
  };

  const handleRowPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = longPressPreviewStartRef.current;
    if (!start || start.pointerId !== e.pointerId || longPressPreviewTriggeredRef.current) return;
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (moved > MOBILE_LONG_PRESS_MOVE_TOLERANCE) clearLongPressPreview(false);
  };

  const handleRowPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!longPressPreviewStartRef.current && !pressPreviewOpen) return;
    const triggered = longPressPreviewTriggeredRef.current || pressPreviewOpen;
    if (triggered) {
      e.preventDefault();
      e.stopPropagation();
    }
    clearLongPressPreview(triggered);
  };

  const handleRowKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    if ((e.target as HTMLElement).closest("[data-mobile-tooltip-trigger]")) return;
    e.preventDefault();
    handleAddClick();
  };

  return (
    <>
    <div
      ref={rowRef}
      key={`${sectionId}-${item.type}`}
      role="button"
      tabIndex={disabled ? -1 : 0}
      onClick={() => {
        if (disabled) return;
        handleAddClick();
      }}
      onKeyDown={handleRowKeyDown}
      onPointerDown={handleRowPointerDown}
      onPointerMove={handleRowPointerMove}
      onPointerUp={handleRowPointerUp}
      onPointerCancel={handleRowPointerUp}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onFocus={() => {
        if (usesPurposePicker) {
          if (rowRef.current && !disabled) onOpenPicker?.(rowRef.current);
          return;
        }
        if (hoverPreviewEnabled && !pickerOpen) setFocusOpen(true);
      }}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        setFocusOpen(false);
        if (usesPurposePicker) onScheduleClosePicker?.();
      }}
      className={
        (appVariant
          ? "app-library-sticker-row ui-focus-ring ui-pop-tap group/item relative z-10 flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-all active:scale-[0.98] "
          : "ui-focus-ring ui-pop-tap group/item relative z-10 flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-all active:bg-slate-100 lg:hover:z-50 lg:focus:z-50 lg:focus-within:z-50 ") +
        (!disabled
          ? appVariant
            ? "bg-white shadow-sm ring-1 ring-slate-200/80 active:bg-teal-50/40"
            : "lg:hover:bg-slate-50 lg:hover:shadow-sm"
          : "cursor-not-allowed opacity-55") +
        (pickerOpen ? " bg-slate-50 ring-1 ring-slate-200" : "")
      }
      aria-label={onActivate ? `${tr(item.label)}${tr("の用途を選ぶ")}` : `${tr(item.label)}${tr("を追加")}`}
      aria-expanded={onActivate ? pickerOpen : undefined}
      aria-haspopup={onActivate ? "menu" : undefined}
      aria-disabled={disabled || undefined}
      title={disabled ? tr("{plan}プランで利用できます").replace("{plan}", planGate === "business" ? "Business" : "Pro") : undefined}
    >
      <span
        className={
          (appVariant
            ? "app-library-sticker-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl "
            : "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:stroke-[1.8] [&_svg_*]:stroke-linecap-round [&_svg_*]:stroke-linejoin-round ") +
          (disabled
            ? appVariant
              ? "bg-violet-50 ring-1 ring-violet-200"
              : "border border-violet-300 bg-violet-100 text-violet-700"
            : appVariant
              ? "bg-teal-50/80 ring-1 ring-teal-100"
              : "bg-slate-100")
        }
      >
        {appVariant ? <AppBlockIcon type={item.type} size={30} /> : CARD_ICONS[item.type] ?? CARD_ICONS.text}
      </span>
      <div className={`relative min-w-0 flex-1 ${usesPurposePicker && !appVariant ? "" : appVariant ? "pr-7" : "pr-9"}`}>
        <span
          className={
            (appVariant ? "flex min-h-9 items-center gap-1 py-1 text-[13px] font-medium leading-snug " : "flex h-9 items-center gap-1 truncate text-[13px] font-medium leading-none ") +
            (isGatedType ? (planGate === "business" ? "text-violet-700" : "text-sky-700") : "text-slate-800")
          }
        >
          <span className={appVariant ? "min-w-0 break-words" : "truncate"}>{tr(item.label)}</span>
          {isGatedType ? <PlanGateBadge plan={planGate === "business" ? "business" : "pro"} /> : null}
        </span>
        {!usesPurposePicker && !appVariant ? (
          <span className="absolute inset-y-0 right-0 flex items-center">
            <DescriptionWithTooltip
              item={item}
              parentOpen={hoverPreviewEnabled && !pickerOpen && (hoverOpen || focusOpen)}
              anchorRef={rowRef}
              libraryAudience={libraryAudience}
              mobilePreviewOpen={mobilePreviewOpen}
              onMobilePreviewOpenChange={setMobilePreviewOpen}
              onCloseMobilePreview={closeMobilePreview}
            />
          </span>
        ) : null}
        {appVariant && !usesPurposePicker ? (
          <span className="absolute inset-y-0 right-0 flex items-center text-teal-600" aria-hidden>
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.2}>
              <path strokeLinecap="round" d="M12 5v14M5 12h14" />
            </svg>
          </span>
        ) : null}
      </div>
    </div>
    {pressPreviewOpen
      ? createPortal(
          <div
            data-mobile-block-preview-overlay="true"
            className={"pointer-events-none " + MOBILE_BLOCK_PREVIEW_OVERLAY_CLASS}
            role="dialog"
            aria-modal="true"
            aria-label={`${tr(item.label)}${tr("のプレビュー")}`}
          >
            <div
              data-mobile-tooltip-panel="true"
              className={MOBILE_BLOCK_PREVIEW_CARD_CLASS}
            >
              <div className="w-full overflow-hidden">
                {renderPreviewVisual(pressPreviewSpec, previewExpandInner, tr)}
              </div>
              <p className="mt-1.5 text-xs font-semibold text-slate-900">{tr(pressPreviewSpec.title)}</p>
              <p
                className={
                  "mt-1 text-[11px] leading-[1.45] " +
                  (isGatedType ? (planGate === "business" ? "text-violet-600" : "text-sky-600") : "text-slate-500")
                }
              >
                {tr(item.description)}
              </p>
            </div>
          </div>,
          document.body,
        )
      : null}
    </>
  );
}

/**
 * Right-side popover: pick a label-row genre (titles only).
 * Hovering a genre shows a live card preview beside the menu.
 */
const LABEL_ROW_MENU_WIDTH = 176;
const LABEL_ROW_PREVIEW_MAX_WIDTH = 340;

function LabelRowPresetPopover({
  open,
  anchor,
  onClose,
  onKeepOpen,
  onScheduleClose,
  onPickPreset,
  onPickBlank,
}: {
  open: boolean;
  anchor: HTMLElement | null;
  onClose: () => void;
  onKeepOpen?: () => void;
  onScheduleClose?: () => void;
  onPickPreset: (preset: LabelRowLibraryPreset) => void;
  onPickBlank: () => void;
}) {
  const tr = useSiteText();
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [position, setPosition] = useState<{
    left: number;
    top: number;
    side: "right" | "left";
    previewAlign: "top" | "bottom";
    previewMaxHeight: number;
  }>({
    left: 0,
    top: 0,
    side: "right",
    previewAlign: "top",
    previewMaxHeight: 520,
  });
  const [placed, setPlaced] = useState(false);
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const expandInner = useLibraryPreviewExpandInner();

  const clearHoverTimers = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleHover = (key: string | null) => {
    clearHoverTimers();
    if (key == null) {
      closeTimerRef.current = window.setTimeout(() => setHoverKey(null), HOVER_CLOSE_DELAY_MS);
      return;
    }
    setHoverKey(key);
  };

  useEffect(() => {
    if (!open) {
      clearHoverTimers();
      const frame = requestAnimationFrame(() => { setHoverKey(null); setPlaced(false); });
      return () => cancelAnimationFrame(frame);
    }
    return () => clearHoverTimers();
  }, [open]);

  const previewCard = useMemo(() => {
    if (!hoverKey) return null;
    if (hoverKey === "blank") {
      return createEmptyCard("info", "preview-label-blank", 0);
    }
    const preset = LABEL_ROW_LIBRARY_PRESETS.find((p) => p.id === hoverKey);
    if (!preset) return null;
    const base = createEmptyCard("info", `preview-${preset.id}`, 0);
    const content = infoContentFromFacilityPreset(preset.seedFrom);
    return content ? { ...base, content } : base;
  }, [hoverKey]);

  useLayoutEffect(() => {
    if (!open || !anchor) {
      return;
    }
    let raf = 0;
    let attachRaf = 0;
    let ro: ResizeObserver | null = null;

    const update = () => {
      cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(() => {
        const rect = anchor.getBoundingClientRect();
        const menuEl = menuRef.current;
        const menuW = LABEL_ROW_MENU_WIDTH;
        const menuH = menuEl?.offsetHeight || 280;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        // Reserve preview width so the menu side never flips when a hover preview appears.
        const reservedW = menuW + TOOLTIP_GAP + LABEL_ROW_PREVIEW_MAX_WIDTH;
        const preferRight =
          rect.right + TOOLTIP_GAP + reservedW <= vw - TOOLTIP_VIEWPORT_MARGIN;
        const side: "right" | "left" = preferRight ? "right" : "left";
        let left =
          side === "right"
            ? rect.right + TOOLTIP_GAP
            : rect.left - menuW - TOOLTIP_GAP;
        left = Math.max(
          TOOLTIP_VIEWPORT_MARGIN,
          Math.min(left, vw - menuW - TOOLTIP_VIEWPORT_MARGIN),
        );
        const top = Math.max(
          TOOLTIP_VIEWPORT_MARGIN,
          Math.min(rect.top, vh - menuH - TOOLTIP_VIEWPORT_MARGIN),
        );
        const spaceBelow = Math.max(120, vh - top - TOOLTIP_VIEWPORT_MARGIN);
        const spaceAbove = Math.max(120, top + menuH - TOOLTIP_VIEWPORT_MARGIN);
        const previewAlign: "top" | "bottom" =
          spaceBelow < 280 && spaceAbove > spaceBelow ? "bottom" : "top";
        const previewMaxHeight = Math.min(
          520,
          Math.floor(previewAlign === "top" ? spaceBelow : spaceAbove),
        );
        setPosition({ left, top, side, previewAlign, previewMaxHeight });
        setPlaced(true);
      });
    };

    const attachRo = () => {
      ro?.disconnect();
      const el = menuRef.current;
      if (!el || typeof ResizeObserver === "undefined") return false;
      // Observe the menu only — preview size must not reflow the menu anchor.
      ro = new ResizeObserver(update);
      ro.observe(el);
      return true;
    };

    update();
    if (!attachRo()) {
      attachRaf = window.requestAnimationFrame(() => {
        attachRo();
        update();
      });
    }
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(attachRaf);
      ro?.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, anchor]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (anchor?.contains(target)) return;
      onClose();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, [open, anchor, onClose]);

  if (!open || !anchor || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={popoverRef}
      className={
        "fixed z-[9999] transition-opacity duration-150 " +
        (placed ? "opacity-100" : "opacity-0")
      }
      style={{ left: position.left, top: position.top }}
      onPointerEnter={() => {
        onKeepOpen?.();
      }}
      onPointerLeave={() => {
        scheduleHover(null);
        onScheduleClose?.();
      }}
    >
      <div
        ref={menuRef}
        role="menu"
        aria-label={tr("項目リストの用途")}
        className="relative w-[176px] rounded-xl border border-slate-200 bg-white py-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.18)]"
      >
        {LABEL_ROW_LIBRARY_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            role="menuitem"
            onClick={() => onPickPreset(preset)}
            onPointerEnter={() => scheduleHover(preset.id)}
            className={
              "ui-pop-tap flex w-full px-3 py-2 text-left text-[13px] font-medium transition " +
              (hoverKey === preset.id
                ? "bg-slate-100 text-slate-900"
                : "text-slate-800 hover:bg-slate-50")
            }
          >
            {tr(preset.label)}
          </button>
        ))}
        <div className="my-1 border-t border-slate-100" />
        <button
          type="button"
          role="menuitem"
          onClick={onPickBlank}
          onPointerEnter={() => scheduleHover("blank")}
          className={
            "ui-pop-tap flex w-full px-3 py-2 text-left text-[13px] font-medium transition " +
            (hoverKey === "blank" ? "bg-slate-100 text-slate-800" : "text-slate-600 hover:bg-slate-50")
          }
        >
          {tr("空の項目リスト")}
        </button>
        {previewCard ? (
          <div
            className={
              "absolute w-[min(calc(100vw-24px),340px)] overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-2.5 shadow-[0_10px_28px_rgba(15,23,42,0.18)] " +
              (position.previewAlign === "bottom" ? "bottom-0" : "top-0") +
              " " +
              (position.side === "right" ? "left-full ml-2" : "right-full mr-2")
            }
            style={{ maxHeight: position.previewMaxHeight }}
            onPointerEnter={clearHoverTimers}
          >
            <LiveCardPreview
              key={previewCard.id}
              card={previewCard}
              expandInner={expandInner}
            />
            <p className="mt-1.5 text-xs font-semibold text-slate-900">
              {hoverKey === "blank"
                ? tr("空の項目リスト")
                : tr(LABEL_ROW_LIBRARY_PRESETS.find((p) => p.id === hoverKey)?.label ?? "プレビュー")}
            </p>
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Recommended set row — icon + title + purpose, hover shows stacked live previews.
 */
function QuickPresetRow({
  preset,
  appVariant,
  locked,
  planGate,
  libraryAudience,
  onAdd,
}: {
  preset: QuickPreset;
  appVariant: boolean;
  locked: boolean;
  planGate: EditorPlanTier;
  libraryAudience: LibraryAudience;
  onAdd: () => void;
}) {
  const rowRef = useRef<HTMLButtonElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const pressRef = useRef<{ x: number; y: number; timer: number; shown: boolean } | null>(null);
  const suppressClickUntil = useRef(0);
  const [pressOpen, setPressOpen] = useState(false);
  const pressScrollRef = useRef<HTMLDivElement>(null);
  usePresetAutoScroll(pressScrollRef, pressOpen);
  const tr = useSiteText();
  const [hoverOpen, setHoverOpen] = useState(false);
  const hoverPreviewEnabled = useEditorHoverPreviewEnabled(appVariant);
  const expandInner = useLibraryPreviewExpandInner();
  const previewTooltipId = useId();

  const previewCards = useMemo(() => {
    return preset.types.map((type, index) => {
      if (isFacilityInfoType(type)) {
        const base = createEmptyCard("info", `preset-${preset.id}-${type}-${index}`, index, libraryAudience);
        const content = infoContentFromFacilityPreset(type);
        return content ? { ...base, content } : base;
      }
      if (type === "info" && preset.infoContent) {
        const base = createEmptyCard("info", `preset-${preset.id}-info-${index}`, index, libraryAudience);
        return { ...base, content: preset.infoContent };
      }
      return createEmptyCard(type, `preset-${preset.id}-${type}-${index}`, index, libraryAudience);
    });
  }, [preset, libraryAudience]);

  const clearTimers = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => () => {
    clearTimers();
    if (pressRef.current) window.clearTimeout(pressRef.current.timer);
  }, []);

  const finishPress = () => {
    const press = pressRef.current;
    if (!press) return;
    window.clearTimeout(press.timer);
    pressRef.current = null;
    if (press.shown) {
      suppressClickUntil.current = Date.now() + 400;
      setPressOpen(false);
    }
  };

  const keepPreviewOpen = () => {
    if (!hoverPreviewEnabled || locked) return;
    clearTimers();
    setHoverOpen(true);
  };

  const scheduleClosePreview = () => {
    if (!hoverPreviewEnabled) return;
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => setHoverOpen(false), HOVER_CLOSE_DELAY_MS + 80);
  };

  const handlePointerEnter = (event: React.PointerEvent) => {
    if (event.pointerType === "touch" || !hoverPreviewEnabled || locked) return;
    clearTimers();
    setHoverOpen(true);
  };

  const handlePointerLeave = () => {
    scheduleClosePreview();
  };

  return (
    <>
      <button
        ref={rowRef}
        type="button"
        onClick={(event) => {
          if (event.detail > 0 && Date.now() < suppressClickUntil.current) return;
          onAdd();
        }}
        onPointerDown={(event) => {
          if (!appVariant || locked || event.pointerType === "mouse" || !event.isPrimary) return;
          suppressClickUntil.current = 0;
          const press = { x: event.clientX, y: event.clientY, timer: 0, shown: false };
          press.timer = window.setTimeout(() => {
            press.shown = true;
            setPressOpen(true);
          }, MOBILE_LONG_PRESS_PREVIEW_MS);
          pressRef.current = press;
        }}
        onPointerMove={(event) => {
          const press = pressRef.current;
          if (press && !press.shown && Math.hypot(event.clientX - press.x, event.clientY - press.y) > MOBILE_LONG_PRESS_MOVE_TOLERANCE) {
            finishPress();
          }
        }}
        onPointerUp={finishPress}
        onPointerCancel={finishPress}
        onContextMenu={(event) => {
          if (pressRef.current) event.preventDefault();
        }}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onFocus={(event) => {
          if (event.currentTarget.matches(":focus-visible")) keepPreviewOpen();
        }}
        onBlur={(event) => {
          const next = event.relatedTarget;
          if (next instanceof Node && document.getElementById(previewTooltipId)?.contains(next)) return;
          scheduleClosePreview();
        }}
        className={
          "ui-pop-tap flex h-full flex-col items-start gap-1 rounded-lg border px-2 py-2 text-left transition " +
          (!locked
            ? "border-slate-200 bg-white hover:border-slate-300"
            : planGate === "business"
              ? "border-violet-300 bg-violet-50/70"
              : "border-sky-300 bg-sky-50/70")
        }
        aria-label={`${tr(preset.label)}${tr("を追加")}`}
        title={
          locked ? tr("{plan}プランで利用できます").replace("{plan}", planGate === "business" ? "Business" : "Pro") : undefined
        }
      >
        <span className="flex w-full min-w-0 items-center gap-1.5">
          <span
            className={
              "flex h-6 w-6 shrink-0 items-center justify-center rounded-md " +
              (locked
                ? planGate === "business"
                  ? "bg-violet-100 text-violet-700"
                  : "bg-sky-100 text-sky-700"
                : "bg-slate-100 text-slate-700")
            }
            aria-hidden
          >
            <LineIcon name={preset.icon} className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-slate-800">{tr(preset.label)}</span>
          {planGate !== "free" ? <PlanGateBadge plan={planGate === "business" ? "business" : "pro"} /> : null}
        </span>
        <span className="line-clamp-2 text-[10px] leading-snug text-slate-500">{tr(preset.purpose)}</span>
      </button>
      {pressOpen ? createPortal(
        <div
          className={"pointer-events-none " + MOBILE_BLOCK_PREVIEW_OVERLAY_CLASS.replace(" lg:hidden", "")}
          role="tooltip"
          aria-label={tr(preset.label)}
        >
          <div className={MOBILE_BLOCK_PREVIEW_CARD_CLASS}>
            <p className="mb-2 text-sm font-semibold text-slate-900">{tr(preset.label)}</p>
            <div ref={pressScrollRef} className="max-h-[60dvh] space-y-2 overflow-hidden">
              {previewCards.map((card) => <LiveCardPreview key={card.id} card={card} expandInner={expandInner} />)}
            </div>
          </div>
        </div>,
        document.body,
      ) : null}
      <QuickPresetPreviewPortal
        autoScroll={appVariant}
        open={hoverPreviewEnabled && hoverOpen && !locked}
        anchorRef={rowRef}
        tooltipId={previewTooltipId}
        title={tr(preset.label)}
        cards={previewCards}
        expandInner={expandInner}
        onPointerEnter={keepPreviewOpen}
        onPointerLeave={scheduleClosePreview}
      />
    </>
  );
}

function usePresetAutoScroll(scrollRef: React.RefObject<HTMLDivElement | null>, enabled: boolean) {
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!enabled || !scroller) return;
    scroller.scrollTop = 0;
    let frame = 0;
    let start: number | undefined;
    const advance = (now: number) => {
      start ??= now;
      scroller.scrollTop = Math.max(0, now - start - 750) * 0.035;
      if (scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1) {
        frame = requestAnimationFrame(advance);
      }
    };
    frame = requestAnimationFrame(advance);
    const stop = () => cancelAnimationFrame(frame);
    scroller.addEventListener("wheel", stop, { passive: true });
    return () => {
      stop();
      scroller.removeEventListener("wheel", stop);
    };
  }, [enabled, scrollRef]);
}

function QuickPresetPreviewPortal({
  open,
  autoScroll,
  anchorRef,
  tooltipId,
  title,
  cards,
  expandInner,
  onPointerEnter,
  onPointerLeave,
}: {
  open: boolean;
  autoScroll: boolean;
  anchorRef: React.RefObject<HTMLElement | null>;
  tooltipId: string;
  title: string;
  cards: EditorCard[];
  expandInner: boolean;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
}) {
  const tr = useSiteText();
  const scrollRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [entered, setEntered] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const exitTimerRef = useRef<number | null>(null);
  const wasPlacedRef = useRef(false);

  useEffect(() => {
    if (open) {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      const frame = requestAnimationFrame(() => setMounted(true));
      return () => cancelAnimationFrame(frame);
    }
    const delay = wasPlacedRef.current ? TOOLTIP_FADE_MS : 0;
    exitTimerRef.current = window.setTimeout(() => {
      setMounted(false);
      setPlaced(false);
      setEntered(false);
      wasPlacedRef.current = false;
      exitTimerRef.current = null;
    }, delay);
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, [open]);

  useEffect(() => {
    if (!mounted || !placed || !open) {
      return;
    }
    let rafIn = 0;
    rafIn = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(rafIn);
  }, [mounted, placed, open]);

  useLayoutEffect(() => {
    if (!mounted) {
      return;
    }
    let raf = 0;
    let attachRaf = 0;
    let roTip: ResizeObserver | null = null;

    const updatePosition = () => {
      const anchorEl = anchorRef.current;
      if (!anchorEl) return;
      cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(() => {
        const rect = anchorEl.getBoundingClientRect();
        const tipEl = tooltipRef.current;
        const tipRect = tipEl?.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        let tw = tipRect && tipRect.width > 48 ? tipRect.width : TOOLTIP_PLACEHOLDER_WIDTH;
        const th = tipRect && tipRect.height > 48 ? tipRect.height : 280;
        tw = Math.min(tw, vw - TOOLTIP_VIEWPORT_MARGIN * 2);
        const preferRight = rect.right + TOOLTIP_GAP + tw <= vw - TOOLTIP_VIEWPORT_MARGIN;
        let left = preferRight ? rect.right + TOOLTIP_GAP : rect.left - tw - TOOLTIP_GAP;
        left = Math.max(TOOLTIP_VIEWPORT_MARGIN, Math.min(left, vw - tw - TOOLTIP_VIEWPORT_MARGIN));
        const maxTop = vh - th - TOOLTIP_VIEWPORT_MARGIN;
        const top = Math.max(
          TOOLTIP_VIEWPORT_MARGIN,
          Number.isFinite(maxTop) ? Math.min(rect.top, maxTop) : rect.top,
        );
        setPosition({ left, top });
        wasPlacedRef.current = true;
        setPlaced(true);
      });
    };

    updatePosition();
    const attachRo = () => {
      roTip?.disconnect();
      const el = tooltipRef.current;
      if (!el) return false;
      roTip = new ResizeObserver(updatePosition);
      roTip.observe(el);
      return true;
    };
    if (!attachRo()) {
      attachRaf = window.requestAnimationFrame(() => {
        attachRo();
        updatePosition();
      });
    }
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(attachRaf);
      roTip?.disconnect();
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [mounted, anchorRef, cards.length]);

  usePresetAutoScroll(scrollRef, autoScroll && open && placed);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={tooltipRef}
      id={tooltipId}
      role="tooltip"
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      className={
        "pointer-events-auto fixed z-[9999] box-border w-max max-w-[min(calc(100vw-20px),360px)] min-w-[min(240px,calc(100vw-28px))] rounded-xl border border-slate-200 bg-white p-2.5 text-[11px] leading-snug text-slate-700 shadow-[0_10px_28px_rgba(15,23,42,0.2)] transition-opacity duration-200 ease-out will-change-[opacity] motion-reduce:transition-none " +
        (entered && open ? "opacity-100" : "opacity-0")
      }
      style={{ left: position.left, top: position.top }}
    >
      <div ref={scrollRef} className="max-h-[min(70vh,560px)] space-y-2 overflow-y-auto overflow-x-hidden overscroll-contain">
        {cards.map((card) => (
          <div key={card.id} className={expandInner ? "w-full overflow-hidden" : "flex justify-center overflow-hidden"}>
            <LiveCardPreview card={card} expandInner={expandInner} />
          </div>
        ))}
      </div>
      <p className="mt-1.5 text-xs font-semibold text-slate-900">{title}</p>
      <p className="mt-0.5 text-[11px] text-slate-500">{tr("{count}ブロックのセット").replace("{count}", String(cards.length))}</p>
    </div>,
    document.body,
  );
}

function LibraryCategorySketch({
  sectionId,
  selected,
}: {
  sectionId: string;
  selected: boolean;
}) {
  const ink = selected ? "#ffffff" : "#334155";
  const paper = selected ? "rgba(255,255,255,0.14)" : "#f8fafc";
  const line = selected ? "rgba(255,255,255,0.72)" : "#cbd5e1";
  const faint = selected ? "rgba(255,255,255,0.42)" : "#94a3b8";
  const hole = selected ? "#0f172a" : "#ffffff";
  let glyph: ReactNode;
  switch (sectionId) {
    case "main":
    case "start":
      glyph = (
        <>
          <rect x="6" y="6" width="22" height="14" rx="1.6" fill={ink} opacity="0.9" />
          <rect x="6" y="23" width="14" height="2" rx="1" fill={ink} />
          <rect x="6" y="27.5" width="18" height="1.3" rx="0.6" fill={faint} />
        </>
      );
      break;
    case "layouts":
      glyph = (
        <>
          <rect x="6" y="7" width="22" height="8" rx="1.6" fill={ink} opacity="0.9" />
          <rect x="8" y="9.4" width="12" height="1.4" rx="0.7" fill={hole} />
          <rect x="6" y="18.5" width="20" height="1.3" rx="0.6" fill={faint} />
          <rect x="6" y="22" width="16" height="1.3" rx="0.6" fill={faint} />
          <rect x="6" y="25.5" width="18" height="1.3" rx="0.6" fill={faint} />
        </>
      );
      break;
    case "guide":
      glyph = (
        <>
          <path
            d="M17 7.2c-3.1 0-5.4 2.3-5.4 5.2 0 3.8 5.4 8.8 5.4 8.8s5.4-5 5.4-8.8c0-2.9-2.3-5.2-5.4-5.2z"
            fill={ink}
          />
          <circle cx="17" cy="12.2" r="1.6" fill={hole} />
          <rect x="7" y="25" width="20" height="1.3" rx="0.6" fill={faint} />
          <rect x="7" y="28.5" width="14" height="1.3" rx="0.6" fill={faint} />
        </>
      );
      break;
    case "live":
      glyph = (
        <>
          <rect x="7" y="24" width="5.5" height="10" rx="1" fill={ink} opacity="0.35" />
          <rect x="14.2" y="16" width="5.5" height="18" rx="1" fill={ink} opacity="0.65" />
          <rect x="21.4" y="9" width="5.5" height="25" rx="1" fill={ink} />
        </>
      );
      break;
    case "menu":
      glyph = (
        <>
          {[8, 17, 26].map((y) => (
            <g key={y}>
              <rect x="6.5" y={y} width="6" height="6" rx="1" fill={ink} opacity={y === 8 ? 0.95 : 0.45} />
              <rect x="14.5" y={y + 1.2} width="12" height="1.4" rx="0.7" fill={ink} />
              <rect x="14.5" y={y + 3.6} width="8" height="1.1" rx="0.5" fill={faint} />
            </g>
          ))}
        </>
      );
      break;
    case "operation":
    case "links":
      glyph = (
        <>
          <rect x="6" y="8" width="22" height="6.5" rx="3.2" fill={ink} />
          <rect x="6" y="17.5" width="22" height="6.5" rx="3.2" fill={ink} opacity="0.4" />
          <rect x="6" y="27" width="22" height="6.5" rx="3.2" fill={ink} opacity="0.22" />
        </>
      );
      break;
    case "comparison":
      glyph = (
        <>
          <rect x="6" y="7" width="10" height="26" rx="1.5" fill={ink} opacity="0.18" />
          <rect x="18" y="7" width="10" height="26" rx="1.5" fill={ink} opacity="0.85" />
          <rect x="7.5" y="11" width="7" height="1.3" rx="0.6" fill={ink} />
          <rect x="7.5" y="15" width="6" height="1.2" rx="0.6" fill={faint} />
          <rect x="19.5" y="11" width="7" height="1.3" rx="0.6" fill={hole} />
          <rect x="19.5" y="15" width="6" height="1.2" rx="0.6" fill={hole} opacity="0.7" />
        </>
      );
      break;
    case "media":
    case "photo":
      glyph = (
        <>
          <rect x="6" y="6" width="10" height="13" rx="1.3" fill={ink} opacity="0.88" />
          <rect x="18" y="6" width="10" height="13" rx="1.3" fill={ink} opacity="0.4" />
          <rect x="6" y="21" width="10" height="13" rx="1.3" fill={ink} opacity="0.4" />
          <rect x="18" y="21" width="10" height="13" rx="1.3" fill={ink} opacity="0.18" />
          <path d="M21.5 25.5l4.2 2.4-4.2 2.4z" fill={ink} />
        </>
      );
      break;
    case "plan":
      glyph = (
        <>
          <path d="M10 11.5v6.5M10 21.5v6.5" stroke={ink} strokeWidth="1.2" />
          {[10, 20, 30].map((y, index) => (
            <g key={y}>
              <circle cx="10" cy={y} r="1.7" fill={ink} />
              <rect
                x="15"
                y={y - 1}
                width={13 - index * 2}
                height="1.6"
                rx="0.8"
                fill={ink}
                opacity={index === 0 ? 1 : 0.55}
              />
            </g>
          ))}
        </>
      );
      break;
    case "notice":
      glyph = (
        <>
          <rect x="6" y="7" width="22" height="10" rx="2" fill={ink} />
          <circle cx="10.5" cy="12" r="1.3" fill={hole} />
          <rect x="13.5" y="11.2" width="11" height="1.5" rx="0.7" fill={hole} />
          <rect x="6" y="21" width="20" height="1.3" rx="0.6" fill={faint} />
          <rect x="6" y="24.5" width="16" height="1.3" rx="0.6" fill={faint} />
          <rect x="6" y="28" width="18" height="1.3" rx="0.6" fill={faint} />
        </>
      );
      break;
    default:
      glyph = (
        <>
          <rect x="6" y="8" width="14" height="2" rx="1" fill={ink} />
          <rect x="6" y="13" width="22" height="1.3" rx="0.6" fill={faint} />
          <rect x="6" y="16.5" width="19" height="1.3" rx="0.6" fill={faint} />
          <rect x="6" y="20" width="21" height="1.3" rx="0.6" fill={faint} />
          <rect x="6" y="26" width="22" height="1.3" rx="0.6" fill={faint} />
          <rect x="6" y="29.5" width="15" height="1.3" rx="0.6" fill={faint} />
        </>
      );
      break;
  }
  return (
    <svg width="32" height="40" viewBox="0 0 34 44" aria-hidden className="shrink-0">
      <rect x="1" y="1" width="32" height="42" rx="6" fill={paper} stroke={line} />
      {glyph}
    </svg>
  );
}

/**
 * Left panel: Card Library — layouts and sections.
 * Hotel label-row presets open in a right-side popover from 「項目リスト」.
 */
export function CardLibrary({
  onAddCard,
  onAddPreset,
  onAddLabelRowPreset,
  canUseProBlocks = false,
  canUseBusinessBlocks = false,
  onLockedAddCard,
  libraryAudience,
  onLibraryAudienceChange,
  showAudienceSwitch = true,
}: CardLibraryProps) {
  const tr = useSiteText();
  const { isAppShell } = useClientShell();
  const appVariant = isAppShell;
  const librarySections = getLibrarySections(libraryAudience);
  const quickPresets = getQuickPresets(libraryAudience);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [sectionId, setSectionId] = useState<string | null>(null);
  const libraryScrollRef = useRef<HTMLDivElement>(null);
  const sectionBlockRef = useRef<HTMLElement | null>(null);
  const scrollSectionOnSelectRef = useRef(false);
  const [labelRowAnchor, setLabelRowAnchor] = useState<HTMLElement | null>(null);
  const labelRowPickerOpen = Boolean(labelRowAnchor);
  const labelRowCloseTimerRef = useRef<number | null>(null);
  const canAdd = (type: CardType) => {
    const minimum = getMinimumPlanForCardType(type);
    if (minimum === "free") return true;
    if (minimum === "pro") return canUseProBlocks;
    return canUseBusinessBlocks;
  };
  const canAddPreset = (types: CardType[]) => types.every((type) => canAdd(type));
  const clearLabelRowCloseTimer = useCallback(() => {
    if (labelRowCloseTimerRef.current) {
      window.clearTimeout(labelRowCloseTimerRef.current);
      labelRowCloseTimerRef.current = null;
    }
  }, []);
  const closeLabelRowPicker = useCallback(() => {
    clearLabelRowCloseTimer();
    setLabelRowAnchor(null);
  }, [clearLabelRowCloseTimer]);
  const keepLabelRowPickerOpen = useCallback(() => {
    clearLabelRowCloseTimer();
  }, [clearLabelRowCloseTimer]);
  const scheduleCloseLabelRowPicker = useCallback(() => {
    clearLabelRowCloseTimer();
    labelRowCloseTimerRef.current = window.setTimeout(() => {
      setLabelRowAnchor(null);
      labelRowCloseTimerRef.current = null;
    }, HOVER_CLOSE_DELAY_MS + 40);
  }, [clearLabelRowCloseTimer]);
  const openLabelRowPicker = useCallback(
    (anchor: HTMLElement) => {
      if (!(libraryAudience === "hotel" && onAddLabelRowPreset)) return;
      const minimum = getMinimumPlanForCardType("info");
      const allowed =
        minimum === "free" ||
        (minimum === "pro" && canUseProBlocks) ||
        (minimum === "business" && canUseBusinessBlocks);
      if (!allowed) {
        onLockedAddCard?.("info");
        return;
      }
      clearLabelRowCloseTimer();
      setLabelRowAnchor(anchor);
    },
    [
      libraryAudience,
      onAddLabelRowPreset,
      canUseProBlocks,
      canUseBusinessBlocks,
      onLockedAddCard,
      clearLabelRowCloseTimer,
    ],
  );
  const handleAdd = (type: CardType) => {
    if (!canAdd(type)) {
      onLockedAddCard?.(type);
      return;
    }
    onAddCard(type);
  };
  const handleAddPreset = (preset: QuickPreset) => {
    if (!canAddPreset(preset.types)) {
      const locked = preset.types.find((type) => !canAdd(type));
      if (locked) onLockedAddCard?.(locked);
      return;
    }
    onAddPreset?.(preset);
  };
  const handleAddLabelRowPreset = (preset: LabelRowLibraryPreset) => {
    if (!canAdd("info")) {
      onLockedAddCard?.("info");
      return;
    }
    onAddLabelRowPreset?.(preset);
    closeLabelRowPicker();
  };
  const handleAddBlankLabelRow = () => {
    if (!canAdd("info")) {
      onLockedAddCard?.("info");
      return;
    }
    onAddCard("info");
    closeLabelRowPicker();
  };
  const handleInfoActivate = useCallback(
    (anchor: HTMLElement) => {
      if (!(libraryAudience === "hotel" && onAddLabelRowPreset)) return false;
      const minimum = getMinimumPlanForCardType("info");
      const allowed =
        minimum === "free" ||
        (minimum === "pro" && canUseProBlocks) ||
        (minimum === "business" && canUseBusinessBlocks);
      if (!allowed) {
        onLockedAddCard?.("info");
        return true;
      }
      clearLabelRowCloseTimer();
      setLabelRowAnchor((prev) => (prev === anchor ? null : anchor));
      return true;
    },
    [
      libraryAudience,
      onAddLabelRowPreset,
      canUseProBlocks,
      canUseBusinessBlocks,
      onLockedAddCard,
      clearLabelRowCloseTimer,
    ],
  );

  useEffect(() => {
    if (libraryAudience === "hotel") return;
    const frame = requestAnimationFrame(closeLabelRowPicker);
    return () => cancelAnimationFrame(frame);
  }, [libraryAudience, closeLabelRowPicker]);

  useEffect(
    () => () => {
      clearLabelRowCloseTimer();
    },
    [clearLabelRowCloseTimer],
  );

  const activeSectionId = librarySections.some((section) => section.id === sectionId)
    ? sectionId
    : (librarySections[0]?.id ?? "");
  const activeSection = librarySections.find((item) => item.id === activeSectionId) ?? librarySections[0];
  const visibleSections = activeSection ? [activeSection] : [];

  useEffect(() => {
    libraryScrollRef.current?.scrollTo({ top: 0 });
  }, [libraryAudience]);

  useLayoutEffect(() => {
    if (!scrollSectionOnSelectRef.current) return;
    scrollSectionOnSelectRef.current = false;
    const scroller = libraryScrollRef.current;
    const sectionEl = sectionBlockRef.current;
    if (!scroller || !sectionEl) return;
    const padding = 8;
    const sectionTop =
      sectionEl.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    const sectionHeight = sectionEl.offsetHeight;
    const viewHeight = scroller.clientHeight;
    const viewTop = scroller.scrollTop;
    const viewBottom = viewTop + viewHeight;
    const sectionBottom = sectionTop + sectionHeight;
    let nextTop: number | null = null;
    if (sectionHeight + padding * 2 <= viewHeight) {
      if (sectionTop < viewTop + padding) nextTop = Math.max(0, sectionTop - padding);
      else if (sectionBottom > viewBottom - padding) nextTop = Math.max(0, sectionBottom - viewHeight + padding);
    } else {
      nextTop = Math.max(0, sectionTop - padding);
    }
    if (nextTop != null) scroller.scrollTo({ top: nextTop, behavior: "smooth" });
  }, [activeSectionId]);

  return (
    <div className={"flex h-full flex-col overflow-visible " + (appVariant ? "app-card-library" : "")}>
      <div className={"shrink-0 border-b border-slate-200/80 px-3 py-3 " + (appVariant ? "app-card-library-header" : "")}>
        {!appVariant ? (
          <h2 className="text-sm font-semibold text-slate-700">{tr("ブロックライブラリ")}</h2>
        ) : (
          <h2 className="app-card-library-title">{tr("素材を追加")}</h2>
        )}
        <p className={"text-xs text-slate-500 " + (appVariant ? "font-medium text-teal-800/80" : "mt-1")}>
          {appVariant ? tr("長押しでブロック内容を確認できます") : tr("クリックでキャンバスに追加")}
        </p>
        {showAudienceSwitch ? (
          appVariant ? (
            <div className="mt-2.5">
              <AppSegmentedControl
                variant="filled"
                ariaLabel={tr("ブロックの用途")}
                options={[
                  { id: "personal", label: "個人・友達" },
                  { id: "hotel", label: "宿泊施設" },
                ]}
                value={libraryAudience}
                onChange={(id) => onLibraryAudienceChange(id as LibraryAudience)}
              />
            </div>
          ) : (
          <div
            className="mt-2.5 inline-flex w-full rounded-lg border border-slate-200 bg-slate-50/80 p-0.5"
            role="tablist"
            aria-label={tr("ブロックライブラリの用途")}
          >
            {(
              [
                { id: "hotel" as const, label: "宿泊施設" },
                { id: "personal" as const, label: "個人・友達向け" },
              ] as const
            ).map((tab) => {
              const selected = libraryAudience === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onLibraryAudienceChange(tab.id)}
                  className={
                    "ui-pop-tap min-h-[36px] flex-1 rounded-md px-2 py-1.5 text-center text-[11px] font-semibold transition " +
                    (selected
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/80"
                      : "text-slate-500 lg:hover:text-slate-700")
                  }
                >
                  {tr(tab.label)}
                </button>
              );
            })}
          </div>
          )
        ) : null}
      </div>
      <div ref={libraryScrollRef} className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <div className="space-y-3">
          {onAddPreset ? (
            <section aria-label={tr("おすすめセット")}>
              <button
                type="button"
                onClick={() => setPresetsOpen((open) => !open)}
                aria-expanded={presetsOpen}
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left transition hover:border-slate-300"
              >
                <span className="min-w-0">
                  <span className={"block font-semibold text-slate-800 " + (appVariant ? "text-[10px]" : "text-xs")}>
                    {appVariant ? tr("よく使うセット") : tr("おすすめセット")}
                  </span>
                  <span className="mt-0.5 block text-[10px] leading-snug text-slate-500">{tr("用途からまとめて追加")}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-slate-500">
                  {presetsOpen ? tr("閉じる") : `${quickPresets.length}${tr("件")}`}
                  <svg
                    className={
                      "h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] " +
                      (presetsOpen ? "rotate-180" : "")
                    }
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden
                  >
                    <path
                      fillRule="evenodd"
                      d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
              </button>
              <div
                className={
                  "grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none " +
                  (presetsOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")
                }
              >
                <div className="min-h-0 overflow-hidden" inert={presetsOpen ? undefined : true}>
                  <div className="grid grid-cols-2 gap-1.5 pt-1.5">
                    {quickPresets.map((preset) => {
                      const presetPlan = getPresetMinimumPlan(preset.types);
                      const presetLocked = !canAddPreset(preset.types);
                      return (
                        <QuickPresetRow
                          key={preset.id}
                          preset={preset}
                          appVariant={appVariant}
                          locked={presetLocked}
                          planGate={presetPlan}
                          libraryAudience={libraryAudience}
                          onAdd={() => handleAddPreset(preset)}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          ) : null}
          <div className="space-y-1.5">
            <h3 className={"px-0.5 font-semibold text-slate-800 " + (appVariant ? "text-[10px]" : "text-xs")}>
              {tr("分類から追加")}
            </h3>
            <div className="grid grid-cols-2 gap-1.5" role="tablist" aria-label={tr("ブロックの分類")}>
              {librarySections.map((section) => {
                const selected = section.id === activeSectionId;
                return (
                  <button
                    key={section.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => {
                      scrollSectionOnSelectRef.current = true;
                      setSectionId(section.id);
                    }}
                    className={
                      "ui-pop-tap flex h-full flex-col items-center gap-1 rounded-lg border px-1.5 py-2 text-center transition " +
                      (selected
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300")
                    }
                  >
                    <LibraryCategorySketch sectionId={section.id} selected={selected} />
                    <span className="text-[11px] font-medium leading-tight">{tr(section.title)}</span>
                  </button>
                );
              })}
            </div>
          </div>
          {visibleSections.map((section) => (
            <section
              key={section.id}
              ref={sectionBlockRef}
              aria-label={tr(section.title)}
              className="relative isolate space-y-1"
            >
              <h3 className={"mb-1.5 font-semibold text-slate-800 " + (appVariant ? "text-[10px]" : "text-xs")}>
                {tr(section.title)}
              </h3>
              <div className="relative space-y-1">
                {section.items.map((item) => {
                  const planGate = getMinimumPlanForCardType(item.type);
                  const isGatedType = planGate !== "free";
                  const isInfoPicker =
                    item.type === "info" &&
                    libraryAudience === "hotel" &&
                    Boolean(onAddLabelRowPreset);
                  return (
                    <LibraryItemButton
                      key={`${section.id}-${item.type}`}
                      sectionId={section.id}
                      item={item}
                      planGate={planGate}
                      isGatedType={isGatedType}
                      disabled={!canAdd(item.type)}
                      onAdd={handleAdd}
                      onActivate={isInfoPicker ? handleInfoActivate : undefined}
                      onOpenPicker={isInfoPicker ? openLabelRowPicker : undefined}
                      onScheduleClosePicker={isInfoPicker ? scheduleCloseLabelRowPicker : undefined}
                      pickerOpen={isInfoPicker && labelRowPickerOpen}
                      libraryAudience={libraryAudience}
                      appVariant={appVariant}
                    />
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
      <LabelRowPresetPopover
        open={labelRowPickerOpen}
        anchor={labelRowAnchor}
        onClose={closeLabelRowPicker}
        onKeepOpen={keepLabelRowPickerOpen}
        onScheduleClose={scheduleCloseLabelRowPicker}
        onPickPreset={handleAddLabelRowPreset}
        onPickBlank={handleAddBlankLabelRow}
      />
    </div>
  );
}
