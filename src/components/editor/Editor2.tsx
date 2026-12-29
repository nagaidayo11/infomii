"use client";

import { editorDisplayContent } from "@/lib/editor/localize-card-defaults";

import { useSiteLanguage, useSiteText } from "@/components/SiteLanguage";
import { setEditorContentLocale } from "@/components/editor/editor-content-locale";

import { InfomiiLoader } from "@/components/brand/InfomiiLoader";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { EDITOR_FONT_OPTIONS } from "@/lib/editor-font-options";
import { resolveGuestNavLinkLimit } from "@/lib/plan-limits";
import { useHotelPlanAccess } from "@/lib/hooks/use-hotel-plan-tier";
import { LocaleProvider } from "@/components/locale-context";
import { EditorAppTopBar } from "@/components/app-shell/EditorAppTopBar";
import { CraftTools } from "../app-shell/CraftTools";
import { AppBottomSheet } from "@/components/app-shell/primitives/AppBottomSheet";
import { useClientShell } from "@/components/app-shell/useClientShell";
import { useAppToast } from "@/components/app-shell/AppToastProvider";
import { useAppDialog, type AppConfirmOptions } from "@/components/app-shell/AppDialogProvider";
import { appTapHaptic } from "@/lib/native-app-bridge";
import {
  buildLiveOpsHref,
  LIVE_OPS_DEFINITIONS,
  LIVE_OPS_KEYS,
  liveOpsKeyForCardType,
  syncLiveOpsIntoEditorStore,
} from "@/lib/editor/live-ops";
import { EditorLayout } from "./EditorLayout";
import { EditorTopBar } from "./EditorTopBar";
import { CardLibrary } from "./CardLibrary";
import { FreeformCanvas } from "./FreeformCanvas";
import { CardSettings } from "./SettingsPanel";
import { PublishModal } from "./PublishModal";
import { PageQualityChecksPanel } from "./PageQualityChecksPanel";
import { SlashCommandMenu } from "./SlashCommandMenu";
import { NewPageOnboarding } from "./NewPageOnboarding";
import { pageStyleFromEditorState, useEditor2Store } from "./store";
import { useAutoSaveCards } from "./useAutoSaveCards";
import {
  canUseCardType,
  getMinimumPlanForCardType,
  CARD_TYPE_LABELS,
  createEmptyCard,
  STARTER_CARD_TYPES,
  type EditorCard,
  type EditorPlanTier,
  type CardType,
} from "./types";
import { type SupportedLocale } from "@/lib/localized-content";
import {
  demoStorageKey,
  localizeDemoCards,
  readDemoStorage,
} from "@/lib/demo/localize-demo";
import {
  infoContentFromFacilityPreset,
  isFacilityInfoType,
  type LabelRowLibraryPreset,
} from "@/lib/editor/facility-info-presets";
import { migrateCardsForEditor } from "@/lib/migrate-cards";
import {
  getInformationBySlug,
  getPage,
  buildPublicUrlV,
  savePageCards,
  setInformationStatusBySlug,
  requestPublishApprovalBySlug,
  getPendingPublishApprovalBySlug,
  approvePublishApprovalBySlug,
  updatePageTitle,
  getCurrentUserHotelRole,
  trackUpgradeClick,
  getPageGuestShellEditorState,
  getCurrentHotelTranslationUsage,
  trackCurrentHotelTranslationRun,
  listPagesForHotel,
  updateCurrentHotelGuestShell,
  updatePageGuestShell,
} from "@/lib/storage";
import {
  getStarterCardTypes,
  persistLibraryAudience,
  resolveAppLibraryAudience,
  type LibraryAudience,
} from "@/lib/editor/card-library-config";
import {
  closeGuestPreviewTab,
  navigateGuestPageUrl,
  navigatePreviewWindow,
  openGuestPageInNewTab,
  openGuestPreviewPlaceholderTab,
} from "@/lib/app-href";
import { canResumeEditorPage } from "@/lib/editor-resume";
import { createDefaultGuestShellConfig, type GuestShellConfig } from "@/lib/guest-shell";
import type { GuestShellOwner } from "@/lib/page-guest-shell";
import { GuestShellPagePanel } from "@/components/settings/GuestShellPagePanel";
import {
  batchTranslateEditorCards,
  collectMissingTranslationTargets,
} from "@/lib/editor/batch-translate-cards";
import {
  runPageQualityChecks,
  type PageQualityFinding,
} from "@/lib/editor/page-quality-checks";

/**
 * Canvas-based card editor — Notion-like experience.
 * State is centralized in useEditor2Store (cards, selectedCardId, isSaving, pageMeta).
 * Canvas, library and settings all use the same store.
 */
type Editor2Props = {
  pageId?: string | null;
  mode?: "full" | "demo";
  demoPreviewUrl?: string;
  startUnselected?: boolean;
};

const DEMO_FRONTDESK_PRESET_TYPES: CardType[] = ["hero", "welcome", "wifi", "faq", "emergency"];
const TRANSLATION_OVERLAY_LABELS = "JA / EN / 中文 / 한국어";

function buildEditorContentSignature(payload: {
  cards: { id: string; type: string; order: number; content: unknown; style?: unknown }[];
  background: { mode: "solid" | "gradient"; color: string; from: string; to: string; angle: number };
  headerTitle: { fontFamily: string; fontSize: string };
}): string {
  return JSON.stringify({
    cards: payload.cards.map((card) => ({
      type: card.type,
      order: card.order,
      content: card.content,
      style: card.style ?? null,
    })),
    background: payload.background,
    headerTitle: payload.headerTitle,
  });
}

function buildEditorContentSignatureFromStore(
  state: ReturnType<typeof useEditor2Store.getState> = useEditor2Store.getState(),
): string {
  return buildEditorContentSignature({
    cards: state.cards,
    background: {
      mode: state.pageBackgroundMode,
      color: state.pageBackgroundColor,
      from: state.pageGradientFrom,
      to: state.pageGradientTo,
      angle: state.pageGradientAngle,
    },
    headerTitle: {
      fontFamily: state.headerTitleFontFamily,
      fontSize: state.headerTitleFontSize,
    },
  });
}

export function Editor2({
  pageId,
  mode = "full",
  demoPreviewUrl = "/p/demo-hub-menu",
  startUnselected = false,
}: Editor2Props) {
  const tr = useSiteText();
  const siteLang = useSiteLanguage();
  setEditorContentLocale(siteLang);
  const isDemoMode = mode === "demo";
  const { isAppShell } = useClientShell();
  const { showToast } = useAppToast();
  const { confirm: appConfirm } = useAppDialog();
  const [closeLibraryNonce, setCloseLibraryNonce] = useState(0);
  const useAppEditorChrome = isAppShell && !isDemoMode;

  const notifyUser = useCallback(
    (message: string, tone: "success" | "error" | "info" = "info") => {
      if (useAppEditorChrome) showToast(message, tone);
      else if (typeof window !== "undefined") window.alert(tr(message));
    },
    [useAppEditorChrome, showToast, tr],
  );

  const confirmUser = useCallback(
    async (options: AppConfirmOptions | string) => {
      if (typeof options === "string") {
        if (useAppEditorChrome) return appConfirm({ title: tr("確認"), message: options });
        return typeof window !== "undefined" ? window.confirm(tr(options)) : false;
      }
      if (useAppEditorChrome) return appConfirm(options);
      const msg = [options.title, options.message].filter((part): part is string => Boolean(part)).map(tr).join("\n\n");
      return typeof window !== "undefined" ? window.confirm(msg) : false;
    },
    [useAppEditorChrome, appConfirm, tr],
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);
  const [publishState, setPublishState] = useState<{
    publicUrl: string;
    pageTitle: string;
    slug: string;
  } | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [bulkFontOpen, setBulkFontOpen] = useState(false);
  const [bulkFontFamily, setBulkFontFamily] = useState<string>("");
  const [bulkFontAnchor, setBulkFontAnchor] = useState<{ top: number; left: number } | null>(null);
  const editorLocale: SupportedLocale = siteLang;
  const [localeTranslating, setLocaleTranslating] = useState(false);
  const { planTier: effectivePlanTier, storedPlanTier } = useHotelPlanAccess(isDemoMode);
  const planTier = effectivePlanTier as EditorPlanTier;
  const guestNavPlanTier = storedPlanTier as EditorPlanTier;
  const isBusinessPlan = planTier === "business";
  const canUseProBlocks = planTier === "pro" || planTier === "business";
  const canUseBusinessBlocks = planTier === "business";
  const [demoLockMessage, setDemoLockMessage] = useState<string | null>(null);
  const [publishStatus, setPublishStatus] = useState<"draft" | "published">("draft");
  const [publishToggleLoading, setPublishToggleLoading] = useState(false);
  const [publishFlowBusy, setPublishFlowBusy] = useState(false);
  const [togglePublishBusy, setTogglePublishBusy] = useState(false);
  const [scrollPriorityMode, setScrollPriorityMode] = useState(true);
  const [qrModalPreparing, setQrModalPreparing] = useState(false);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewGuestShell, setPreviewGuestShell] = useState(() => createDefaultGuestShellConfig());
  const [previewIsChildPage, setPreviewIsChildPage] = useState(false);
  const previewGuestShellRef = useRef(previewGuestShell);
  previewGuestShellRef.current = previewGuestShell;
  const shellOwnerRef = useRef<GuestShellOwner>(null);
  const panelPublishedShellRef = useRef(false);
  const [openSettingsNonce, setOpenSettingsNonce] = useState(0);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [initialEditorLoading, setInitialEditorLoading] = useState(false);
  const [hotelRole, setHotelRole] = useState<"owner" | "admin" | "editor" | "viewer" | null>(null);
  const [hasPendingApproval, setHasPendingApproval] = useState(false);
  const [publishedBaselineSignature, setPublishedBaselineSignature] = useState<string | null>(null);
  const [planUpsellState, setPlanUpsellState] = useState<{
    open: boolean;
    lockedType: CardType | null;
    requiredPlan: "pro" | "business";
  }>({ open: false, lockedType: null, requiredPlan: "business" });
  const [qualityGate, setQualityGate] = useState<{
    findings: PageQualityFinding[];
    mode: "publish" | "preview";
    resume: "publish_click_strict" | "toggle_publish_on" | "preview";
  } | null>(null);
  const [libraryAudience, setLibraryAudience] = useState<LibraryAudience>(
    () => (useAppEditorChrome ? "personal" : "hotel"),
  );
  const libraryAudiencePageRef = useRef<string | null>(null);
  const bulkFontPanelRef = useRef<HTMLDivElement | null>(null);
  const bulkFontSnapshotRef = useRef<EditorCard[] | null>(null);
  const copiedCardRef = useRef<EditorCard | null>(null);
  const knownPageSlugsRef = useRef<Set<string> | null>(null);
  const qualityGateSkipRef = useRef(false);
  const initialEditorLoadShownRef = useRef(false);
  const openPlanUpsell = useCallback((type: CardType) => {
    void trackUpgradeClick("editor");
    const requiredPlan = getMinimumPlanForCardType(type);
    setPlanUpsellState({
      open: true,
      lockedType: type,
      requiredPlan: requiredPlan === "business" ? "business" : "pro",
    });
  }, []);

  const cards = useEditor2Store((s) => s.cards);

  const handleLibraryAudienceChange = useCallback((audience: LibraryAudience) => {
    if (!useAppEditorChrome) return;
    setLibraryAudience(audience);
    persistLibraryAudience(audience);
  }, [useAppEditorChrome]);

  const selectedCardId = useEditor2Store((s) => s.selectedCardId);
  const lastAddedCardId = useEditor2Store((s) => s.lastAddedCardId);
  const pageBackgroundMode = useEditor2Store((s) => s.pageBackgroundMode);
  const headerTitleFontFamily = useEditor2Store((s) => s.headerTitleFontFamily);
  const headerTitleFontSize = useEditor2Store((s) => s.headerTitleFontSize);
  const pageBackgroundColor = useEditor2Store((s) => s.pageBackgroundColor);
  const pageGradientFrom = useEditor2Store((s) => s.pageGradientFrom);
  const pageGradientTo = useEditor2Store((s) => s.pageGradientTo);
  const pageGradientAngle = useEditor2Store((s) => s.pageGradientAngle);
  const isSaving = useEditor2Store((s) => s.isSaving);
  const lastSavedAt = useEditor2Store((s) => s.lastSavedAt);
  const saveError = useEditor2Store((s) => s.saveError);
  const pageMeta = useEditor2Store((s) => s.pageMeta);
  const addCardRaw = useEditor2Store((s) => s.addCard);
  useEffect(() => {
    if (!useAppEditorChrome) {
      libraryAudiencePageRef.current = null;
      setLibraryAudience("hotel");
      return;
    }
    const scope = pageId ?? (isDemoMode ? "__demo__" : "__none__");
    if (libraryAudiencePageRef.current === scope) return;
    if (pageId != null && pageMeta.pageId !== pageId) return;

    libraryAudiencePageRef.current = scope;
    setLibraryAudience(resolveAppLibraryAudience(cards));
  }, [useAppEditorChrome, pageId, isDemoMode, pageMeta.pageId, cards]);

  const addCardWithContent = useEditor2Store((s) => s.addCardWithContent);
  const notifyBlockPlaced = useCallback(
    (type: CardType) => {
      if (!useAppEditorChrome) return;
      const label = CARD_TYPE_LABELS[type] ?? type;
      showToast(tr("「{label}」を追加しました").replace("{label}", tr(label)), "success");
      setCloseLibraryNonce((n) => n + 1);
      setOpenSettingsNonce((n) => n + 1);
    },
    [useAppEditorChrome, showToast, setCloseLibraryNonce, setOpenSettingsNonce],
  );

  const addCard = useCallback(
    (type: CardType, index?: number) => {
      addCardRaw(type, index, libraryAudience, siteLang);
      notifyBlockPlaced(type);
    },
    [addCardRaw, libraryAudience, notifyBlockPlaced, siteLang],
  );
  const updateCard = useEditor2Store((s) => s.updateCard);
  const reorderCards = useEditor2Store((s) => s.reorderCards);
  const moveCard = useEditor2Store((s) => s.moveCard);
  const selectCard = useEditor2Store((s) => s.selectCard);
  const openPageSettings = useCallback(() => {
    selectCard(null);
    setOpenSettingsNonce((value) => value + 1);
  }, [selectCard]);
  const removeCard = useEditor2Store((s) => s.removeCard);
  const duplicateCard = useEditor2Store((s) => s.duplicateCard);
  const pasteCard = useEditor2Store((s) => s.pasteCard);
  const undo = useEditor2Store((s) => s.undo);
  const redo = useEditor2Store((s) => s.redo);
  const clearCards = useEditor2Store((s) => s.clearCards);
  const applyFontFamilyAll = useEditor2Store((s) => s.applyFontFamilyAll);
  const canUndo = useEditor2Store((s) => s.historyPast.length > 0);
  const canRedo = useEditor2Store((s) => s.historyFuture.length > 0);
  const setPageMeta = useEditor2Store((s) => s.setPageMeta);
  const setPageBackground = useEditor2Store((s) => s.setPageBackground);
  const setAutosaveStatus = useEditor2Store((s) => s.setAutosaveStatus);
  const setCards = useEditor2Store((s) => s.setCards);

  // Laundry is not its own block. Open pages convert it to an 項目リスト.
  useEffect(() => {
    if (!cards.some((card) => card.type === "laundry")) return;
    setCards(migrateCardsForEditor(cards));
  }, [cards, setCards]);

  const cloneCardsSnapshot = useCallback(
    (source: EditorCard[]) =>
      source.map((card) => ({
        ...card,
        content: (() => {
          try {
            return JSON.parse(JSON.stringify(card.content ?? {})) as Record<string, unknown>;
          } catch {
            return { ...(card.content ?? {}) };
          }
        })(),
        style: (() => {
          if (!card.style) return undefined;
          try {
            return JSON.parse(JSON.stringify(card.style)) as Record<string, unknown>;
          } catch {
            return { ...(card.style as Record<string, unknown>) };
          }
        })(),
      })),
    []
  );

  const previewBulkFontFamily = useCallback(
    (fontFamily: string) => {
      const base = bulkFontSnapshotRef.current;
      if (!base) return;
      const next = cloneCardsSnapshot(base).map((card) => {
        const prevStyle = (card.style ?? {}) as Record<string, unknown>;
        const style = { ...prevStyle };
        if (!fontFamily) delete style.fontFamily;
        else style.fontFamily = fontFamily;
        return { ...card, style };
      });
      setCards(next);
    },
    [cloneCardsSnapshot, setCards]
  );

  const cancelBulkFontModal = useCallback(() => {
    if (bulkFontSnapshotRef.current) {
      setCards(cloneCardsSnapshot(bulkFontSnapshotRef.current));
    }
    bulkFontSnapshotRef.current = null;
    setBulkFontOpen(false);
    setBulkFontAnchor(null);
  }, [cloneCardsSnapshot, setCards]);

  const applyBulkFontModal = useCallback(() => {
    const snapshot = bulkFontSnapshotRef.current;
    if (!snapshot) {
      setBulkFontOpen(false);
      return;
    }
    setCards(cloneCardsSnapshot(snapshot));
    applyFontFamilyAll(bulkFontFamily || undefined);
    bulkFontSnapshotRef.current = null;
    setBulkFontOpen(false);
    setBulkFontAnchor(null);
  }, [applyFontFamilyAll, bulkFontFamily, cloneCardsSnapshot, setCards]);

  useEffect(() => {
    if (!bulkFontOpen || useAppEditorChrome) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-bulk-font-anchor='true']")) return;
      if (bulkFontPanelRef.current?.contains(target as Node)) return;
      cancelBulkFontModal();
    };
    const onEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancelBulkFontModal();
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onEsc);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onEsc);
    };
  }, [bulkFontOpen, cancelBulkFontModal, useAppEditorChrome]);

  useEffect(() => {
    if (!isDemoMode) return;
    if (typeof window !== "undefined") {
      try {
        const raw = readDemoStorage(siteLang);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            cards?: typeof cards;
            background?: {
              mode?: "solid" | "gradient";
              color?: string;
              from?: string;
              to?: string;
              angle?: number;
            };
          };
          if (Array.isArray(parsed.cards) && parsed.cards.length > 0) {
            setCards(localizeDemoCards(parsed.cards, siteLang));
            selectCard(startUnselected ? null : (parsed.cards[0]?.id ?? null));
            if (parsed.background) {
              setPageBackground({
                mode: parsed.background.mode,
                color: parsed.background.color,
                from: parsed.background.from,
                to: parsed.background.to,
                angle: parsed.background.angle,
              });
            }
            setPageMeta({
              pageId: null,
              title: "デモ編集画面",
              slug: "demo-preview",
              publicUrl: demoPreviewUrl,
            });
            return;
          }
        }
      } catch {
        // ignore malformed localStorage and fall back to starter cards
      }
    }
    const starterTypes = isDemoMode
      ? DEMO_FRONTDESK_PRESET_TYPES
      : useAppEditorChrome
        ? getStarterCardTypes("personal")
        : STARTER_CARD_TYPES;
    const starterCards = localizeDemoCards(
      starterTypes.map((type, i) =>
        createEmptyCard(
          type,
          `demo-${i}-${Math.random().toString(36).slice(2, 8)}`,
          i,
          useAppEditorChrome ? "personal" : "hotel",
          siteLang,
        )
      ),
      siteLang,
    );
    setCards(starterCards);
    selectCard(startUnselected ? null : (starterCards[0]?.id ?? null));
    setPageMeta({
      pageId: null,
      title: "デモ編集画面",
      slug: "demo-preview",
      publicUrl: demoPreviewUrl,
    });
  }, [isDemoMode, demoPreviewUrl, setCards, selectCard, setPageMeta, setPageBackground, startUnselected, useAppEditorChrome, siteLang]);

  useLayoutEffect(() => {
    if (!isDemoMode || siteLang === "ja") return;
    const localized = localizeDemoCards(cards, siteLang);
    if (JSON.stringify(localized) !== JSON.stringify(cards)) setCards(localized);
  }, [isDemoMode, siteLang, cards, setCards]);

  useEffect(() => {
    if (!isDemoMode || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        demoStorageKey(siteLang),
        JSON.stringify({
          cards,
          background: {
            mode: pageBackgroundMode,
            color: pageBackgroundColor,
            from: pageGradientFrom,
            to: pageGradientTo,
            angle: pageGradientAngle,
          },
        })
      );
      setAutosaveStatus({ isSaving: false, lastSavedAt: Date.now(), saveError: null });
    } catch {
      // ignore localStorage quota errors in demo mode
    }
  }, [
    isDemoMode,
    cards,
    pageBackgroundMode,
    pageBackgroundColor,
    pageGradientFrom,
    pageGradientTo,
    pageGradientAngle,
    setAutosaveStatus,
    siteLang,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 1023px)");
    const apply = () => setIsMobileViewport(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (isDemoMode) {
      setInitialEditorLoading(false);
      return;
    }
    if (!pageId) {
      setInitialEditorLoading(false);
      setPageMeta({ pageId: null, title: "", slug: "", publicUrl: null });
      return;
    }
    const resume = canResumeEditorPage(pageId);
    const hasHydratedCards = useEditor2Store.getState().cards.length > 0;
    if (!resume && !initialEditorLoadShownRef.current && !hasHydratedCards) {
      initialEditorLoadShownRef.current = true;
      setInitialEditorLoading(true);
    }
    let cancelled = false;
    void (async () => {
      try {
        const page = await getPage(pageId);
        if (cancelled) return;
        if (!page) {
          setPageMeta({ pageId: null, title: "", slug: "", publicUrl: null });
          setPublishStatus("draft");
          return;
        }
        setPageMeta({
          pageId,
          title: page.title ?? "",
          slug: page.slug,
          publicUrl: buildPublicUrlV(page.slug),
        });
        try {
          const info = await getInformationBySlug(page.slug);
          if (!cancelled) {
            setPublishStatus(info?.status === "published" ? "published" : "draft");
          }
        } catch {
          if (!cancelled) {
            setPublishStatus("draft");
          }
        }
      } finally {
        if (!cancelled) {
          setInitialEditorLoading(false);
        }
      }
    })();
    getCurrentUserHotelRole().then(setHotelRole).catch(() => setHotelRole(null));
    return () => {
      cancelled = true;
    };
  }, [isDemoMode, pageId, setPageMeta]);

  useEffect(() => {
    if (isDemoMode || !pageId) {
      panelPublishedShellRef.current = false;
      shellOwnerRef.current = null;
      setPreviewIsChildPage(false);
      setPreviewGuestShell(createDefaultGuestShellConfig());
      return;
    }
    panelPublishedShellRef.current = false;
    let cancelled = false;
    getPageGuestShellEditorState(pageId)
      .then((state) => {
        if (cancelled || !state || panelPublishedShellRef.current) return;
        shellOwnerRef.current = state.shellOwner;
        setPreviewIsChildPage(!state.isRootPage);
        setPreviewGuestShell(state.effective);
      })
      .catch(() => {
        if (!cancelled && !panelPublishedShellRef.current) {
          setPreviewGuestShell(createDefaultGuestShellConfig());
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isDemoMode, pageId]);

  const handlePreviewGuestShell = useCallback((config: GuestShellConfig) => {
    panelPublishedShellRef.current = true;
    setPreviewGuestShell(config);
  }, []);

  const handleShellMeta = useCallback((meta: { isChildPage: boolean; shellOwner: GuestShellOwner }) => {
    shellOwnerRef.current = meta.shellOwner;
    setPreviewIsChildPage(meta.isChildPage);
  }, []);

  useEffect(() => {
    if (isDemoMode) {
      knownPageSlugsRef.current = null;
      return;
    }
    let cancelled = false;
    listPagesForHotel()
      .then((pages) => {
        if (cancelled) return;
        knownPageSlugsRef.current = new Set(
          pages.map((p) => p.slug).filter((slug): slug is string => Boolean(slug?.trim())),
        );
      })
      .catch(() => {
        if (!cancelled) knownPageSlugsRef.current = null;
      });
    return () => {
      cancelled = true;
    };
  }, [isDemoMode, pageId]);

  useEffect(() => {
    if (isDemoMode || !pageMeta.slug) return;
    getPendingPublishApprovalBySlug(pageMeta.slug)
      .then((row) => setHasPendingApproval(Boolean(row)))
      .catch(() => setHasPendingApproval(false));
  }, [isDemoMode, pageMeta.slug, publishStatus]);

  useEffect(() => {
    if (!pageId || typeof window === "undefined" || isDemoMode) return;
    const key = `editor-page-background:${pageId}`;
    window.localStorage.setItem(
      key,
      JSON.stringify({
        mode: pageBackgroundMode,
        color: pageBackgroundColor,
        from: pageGradientFrom,
        to: pageGradientTo,
        angle: pageGradientAngle,
      })
    );
  }, [isDemoMode, pageId, pageBackgroundMode, pageBackgroundColor, pageGradientFrom, pageGradientTo, pageGradientAngle]);

  const { retry, flushAutosaveNow } = useAutoSaveCards(pageId ?? null);

  // Another tab / Quick Ops may update live ops while this editor stays mounted.
  useEffect(() => {
    if (isDemoMode || !pageId) return;
    const pull = () => {
      void syncLiveOpsIntoEditorStore(pageId);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") pull();
    };
    window.addEventListener("focus", pull);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", pull);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isDemoMode, pageId]);

  const selectedCard = useMemo(
    () => {
      const card = cards.find((c) => c.id === selectedCardId);
      return card ? { ...card, content: editorDisplayContent(card.content, siteLang) } : null;
    },
    [cards, selectedCardId, siteLang]
  );
  const sortedCardsForReorder = useMemo(
    () => [...cards].sort((a, b) => a.order - b.order),
    [cards]
  );
  const selectedCardOrderIndex = selectedCardId
    ? sortedCardsForReorder.findIndex((c) => c.id === selectedCardId)
    : -1;
  const canMoveSelectedCardUp = selectedCardOrderIndex > 0;
  const canMoveSelectedCardDown =
    selectedCardOrderIndex >= 0 && selectedCardOrderIndex < sortedCardsForReorder.length - 1;
  const scrollSelectedCardIntoView = useCallback(() => {
    if (!selectedCardId) return;
    window.requestAnimationFrame(() => {
      document
        .querySelector(`[data-card-id="${selectedCardId}"]`)
        ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }, [selectedCardId]);
  const currentContentSignature = useMemo(
    () =>
      buildEditorContentSignature({
        cards,
        background: {
          mode: pageBackgroundMode,
          color: pageBackgroundColor,
          from: pageGradientFrom,
          to: pageGradientTo,
          angle: pageGradientAngle,
        },
        headerTitle: {
          fontFamily: headerTitleFontFamily,
          fontSize: headerTitleFontSize,
        },
      }),
    [cards, pageBackgroundMode, pageBackgroundColor, pageGradientFrom, pageGradientTo, pageGradientAngle, headerTitleFontFamily, headerTitleFontSize]
  );
  const hasUnpublishedChanges =
    publishStatus === "published" &&
    publishedBaselineSignature != null &&
    currentContentSignature !== publishedBaselineSignature;

  useEffect(() => {
    if (publishStatus !== "published") {
      setPublishedBaselineSignature(null);
      return;
    }
    if (publishedBaselineSignature == null) {
      setPublishedBaselineSignature(currentContentSignature);
    }
  }, [publishStatus, publishedBaselineSignature, currentContentSignature]);

  const handleSlashKey = useCallback((e: KeyboardEvent) => {
    if (e.key !== "/") return;
    const root = rootRef.current;
    const target = e.target as Node | null;
    if (!root || !target || !root.contains(target)) return;
    const el = target as HTMLElement;
    if (
      el.tagName === "INPUT" ||
      el.tagName === "TEXTAREA" ||
      el.isContentEditable
    ) {
      return;
    }
    e.preventDefault();
    setSlashMenuOpen(true);
  }, []);

  useEffect(() => {
    document.addEventListener("keydown", handleSlashKey);
    return () => document.removeEventListener("keydown", handleSlashKey);
  }, [handleSlashKey]);

  const handleGlobalKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (slashMenuOpen) return;
      const root = rootRef.current;
      const target = e.target as HTMLElement | null;
      if (!root || !target || !root.contains(target)) return;
      const isInput = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
      if (isInput) {
        const field = target as HTMLInputElement | HTMLTextAreaElement;
        const hasTextSelection =
          typeof field.selectionStart === "number" &&
          typeof field.selectionEnd === "number" &&
          field.selectionStart !== field.selectionEnd;

        if (e.key === "Backspace" || e.key === "Delete") {
          // Partial/full selection in a field: always edit text only, never delete the block.
          if (hasTextSelection) return;

          const isEmpty = field.value?.trim() === "" || target.textContent?.trim() === "";
          if (isEmpty) {
            const cardEl = target.closest("[data-card-id]");
            const cardId = cardEl?.getAttribute("data-card-id");
            const card = cardId ? cards.find((c) => c.id === cardId) : undefined;
            // Notion-style: empty dedicated text block + Backspace removes the block only.
            if (cardId && selectedCardId === cardId && card?.type === "text") {
              e.preventDefault();
              removeCard(cardId);
              target.blur();
            }
          }
          return;
        }

        const isEmpty = field.value?.trim() === "" || target.textContent?.trim() === "";
        if (isEmpty) {
          if (e.key === "Enter" && !e.shiftKey) {
            const cardEl = target.closest("[data-card-id]");
            const cardId = cardEl?.getAttribute("data-card-id");
            if (cardId) {
              e.preventDefault();
              const idx = cards.findIndex((c) => c.id === cardId);
              if (idx >= 0) {
                addCard("text", idx + 1);
                target.blur();
              }
            }
            return;
          }
        }
      }
      const isMac = typeof navigator !== "undefined" && /Mac|iPod|iPhone|iPad/.test(navigator.platform);
      const mod = isMac ? e.metaKey : e.ctrlKey;
      const isTypingTarget =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (mod && e.key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && e.key.toLowerCase() === "c") {
        if (isTypingTarget || !selectedCardId) return;
        const selected = cards.find((c) => c.id === selectedCardId);
        if (!selected) return;
        e.preventDefault();
        copiedCardRef.current = selected;
        return;
      }
      if (mod && e.key.toLowerCase() === "v") {
        if (isTypingTarget) return;
        const copied = copiedCardRef.current;
        if (!copied) return;
        e.preventDefault();
        pasteCard(copied, selectedCardId ?? null);
        return;
      }
      if (mod && e.key === "d") {
        e.preventDefault();
        if (selectedCardId) duplicateCard(selectedCardId);
        return;
      }
      if ((e.key === "Backspace" || e.key === "Delete") && selectedCardId) {
        const active = document.activeElement as HTMLElement | null;
        const inlineEditing =
          active &&
          root.contains(active) &&
          (active.tagName === "INPUT" ||
            active.tagName === "TEXTAREA" ||
            active.isContentEditable);
        if (inlineEditing) return;

        const el = target as HTMLElement;
        if (el.tagName !== "INPUT" && el.tagName !== "TEXTAREA" && !el.isContentEditable) {
          e.preventDefault();
          removeCard(selectedCardId);
        }
      }
    },
    [undo, redo, duplicateCard, pasteCard, removeCard, addCard, selectedCardId, slashMenuOpen, cards]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleGlobalKeyDown);
    return () => document.removeEventListener("keydown", handleGlobalKeyDown);
  }, [handleGlobalKeyDown]);

  const handleSlashSelect = useCallback(
    (type: CardType) => {
      if (!canUseCardType(type, planTier)) {
        if (isDemoMode) {
          const tierLabel = getMinimumPlanForCardType(type) === "business" ? "Business" : "Pro";
          setDemoLockMessage(tr("このブロックは{plan}プラン限定です。").replace("{plan}", tierLabel));
        } else {
          openPlanUpsell(type);
        }
        return;
      }
      addCard(type);
      setSlashMenuOpen(false);
    },
    [addCard, planTier, isDemoMode, openPlanUpsell]
  );

  const ensureTranslationsBeforeGuestAction = useCallback(
    async (opts?: { translationSource?: "pre_publish" | "preview" }): Promise<string | null> => {
      if (!isBusinessPlan) return null;
      const flow = opts?.translationSource === "preview" ? "preview" : "publish";
      const latestCards = useEditor2Store.getState().cards;
      const shellForTranslation = previewGuestShellRef.current;
      const targets = collectMissingTranslationTargets(latestCards, shellForTranslation);
      if (targets.length === 0) return null;

      const usage = await getCurrentHotelTranslationUsage().catch(() => null);
      if (usage && usage.usedRuns >= usage.includedRuns) {
        if (flow === "publish") return null;
        return tr("未翻訳項目があります。今月の翻訳実行枠（{count}回）に達しているためプレビューできません。").replace("{count}", String(usage.includedRuns));
      }

      setLocaleTranslating(true);
      try {
        let shell = shellForTranslation;
        let cardsForPass = latestCards;
        let lastFailure: string | null = null;
        for (let attempt = 0; attempt < 2; attempt += 1) {
          const pending = collectMissingTranslationTargets(cardsForPass, shell);
          if (pending.length === 0) return null;
          try {
            const { cards: nextCards, guestShell: nextShell, translatedCount } = await batchTranslateEditorCards(
              cardsForPass,
              shell,
            );
            if (translatedCount > 0) {
              if (nextShell && nextShell.tabs.some((tab, i) => tab !== shell.tabs[i])) {
                const owner = shellOwnerRef.current;
                if (owner?.kind === "page") {
                  await updatePageGuestShell(owner.pageId, nextShell);
                } else if (owner?.kind === "hotel") {
                  await updateCurrentHotelGuestShell(nextShell);
                }
                shell = nextShell;
                setPreviewGuestShell(nextShell);
              }
              cardsForPass = nextCards;
              setCards(nextCards);
              await trackCurrentHotelTranslationRun({
                translatedItems: translatedCount,
                source: flow === "preview" ? "preview" : "pre_publish",
              });
              if (pageId) {
                const state = useEditor2Store.getState();
                await savePageCards(pageId, state.cards, {
                  pageStyle: pageStyleFromEditorState(state),
                });
              }
            }
            const remaining = collectMissingTranslationTargets(
              useEditor2Store.getState().cards,
              shell,
            );
            if (remaining.length === 0) return null;
            lastFailure =
              flow === "preview"
                ? tr("一部の文章を翻訳できませんでした。プレビューは訳が揃ってから開きます。")
                : null;
          } catch {
            lastFailure =
              flow === "preview"
                ? tr("自動翻訳に失敗しました。時間をおいて再試行するか、そのままプレビューを続けられます。")
                : null;
          }
        }
        return flow === "publish" ? null : lastFailure;
      } finally {
        setLocaleTranslating(false);
      }
    },
    [isBusinessPlan, pageId, setCards],
  );

  const collectQualityFindings = useCallback((): PageQualityFinding[] => {
    return runPageQualityChecks({
      cards: useEditor2Store.getState().cards,
      guestShell: previewGuestShell,
      knownPageSlugs: knownPageSlugsRef.current ?? undefined,
      pageTitle: pageMeta.title,
    });
  }, [previewGuestShell, pageMeta.title]);

  const openQualityGateIfNeeded = useCallback(
    (mode: "publish" | "preview", resume: "publish_click_strict" | "toggle_publish_on" | "preview") => {
      if (qualityGateSkipRef.current) {
        qualityGateSkipRef.current = false;
        return false;
      }
      const findings = collectQualityFindings();
      if (findings.length === 0) return false;
      setQualityGate({ findings, mode, resume });
      return true;
    },
    [collectQualityFindings],
  );

  const focusFirstQualityFinding = useCallback(
    (findings: PageQualityFinding[]) => {
      const cardId = findings.find((f) => f.cardId)?.cardId;
      setQualityGate(null);
      if (!cardId) return;
      selectCard(cardId);
      requestAnimationFrame(() => {
        const el = document.querySelector(`[data-card-id="${cardId}"]`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    },
    [selectCard],
  );

  const publishNow = useCallback(async (opts?: { silent?: boolean }) => {
    if (isDemoMode) {
      setDemoLockMessage(tr("デモモードではプレビュー・公開・QR発行はできません。無料登録で続きから編集できます。"));
      return;
    }
    if (!pageId) return;
    const translationError = await ensureTranslationsBeforeGuestAction({ translationSource: "pre_publish" });
    if (translationError) {
      notifyUser(translationError, "error");
      return;
    }
    setPublishing(true);
    try {
      // Read store after translation so save + baseline match what the guest page gets.
      const state = useEditor2Store.getState();
      await savePageCards(pageId, state.cards, {
        pageStyle: pageStyleFromEditorState(state),
      });
      const page = await getPage(pageId);
      if (!page?.slug) {
        setPublishing(false);
        return;
      }
      await setInformationStatusBySlug(page.slug, "published");
      setPublishStatus("published");
      setPublishedBaselineSignature(buildEditorContentSignatureFromStore());
      const publicUrl = buildPublicUrlV(page.slug);
      if (!opts?.silent) {
        setPublishState({
          publicUrl,
          pageTitle: page.title ?? "",
          slug: page.slug,
        });
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : tr("公開処理に失敗しました。"));
    } finally {
      setPublishing(false);
    }
  }, [isDemoMode, pageId, ensureTranslationsBeforeGuestAction]);

  const handlePublishClick = useCallback(async () => {
    if (isDemoMode) {
      setDemoLockMessage(tr("デモモードではプレビュー・公開・QR発行はできません。無料登録で続きから編集できます。"));
      return;
    }
    await publishNow();
  }, [isDemoMode, publishNow]);

  const handleAddPreset = useCallback(
    (preset: { types: CardType[]; infoContent?: Record<string, unknown> }) => {
      let placed = 0;
      for (const type of preset.types) {
        if (!canUseCardType(type, planTier)) {
          if (isDemoMode) {
            const tierLabel = getMinimumPlanForCardType(type) === "business" ? "Business" : "Pro";
            setDemoLockMessage(tr("このセットには{plan}プラン限定ブロックが含まれています。").replace("{plan}", tierLabel));
          } else {
            openPlanUpsell(type);
          }
          continue;
        }
        if (isFacilityInfoType(type)) {
          const content = infoContentFromFacilityPreset(type);
          if (content) {
            addCardWithContent("info", content);
            placed += 1;
            continue;
          }
        }
        if (type === "info" && preset.infoContent) {
          addCardWithContent("info", preset.infoContent);
          placed += 1;
          continue;
        }
        addCardRaw(type, undefined, libraryAudience, siteLang);
        placed += 1;
      }
      if (useAppEditorChrome && placed > 0) {
        showToast(tr("{count}件のブロックを追加しました").replace("{count}", String(placed)), "success");
        setCloseLibraryNonce((n) => n + 1);
        setOpenSettingsNonce((n) => n + 1);
      }
    },
    [
      addCardRaw,
      addCardWithContent,
      libraryAudience,
      planTier,
      isDemoMode,
      openPlanUpsell,
      useAppEditorChrome,
      siteLang,
      showToast,
      setCloseLibraryNonce,
      setOpenSettingsNonce,
    ]
  );

  const handleAddLabelRowPreset = useCallback(
    (preset: LabelRowLibraryPreset) => {
      const content = infoContentFromFacilityPreset(preset.seedFrom);
      if (!content) return;
      addCardWithContent("info", content);
      if (useAppEditorChrome) {
        showToast(tr("「{label}」を追加しました").replace("{label}", tr(preset.label)), "success");
        setCloseLibraryNonce((n) => n + 1);
        setOpenSettingsNonce((n) => n + 1);
      }
    },
    [addCardWithContent, useAppEditorChrome, showToast, setCloseLibraryNonce, setOpenSettingsNonce]
  );

  const handleClearAll = useCallback(async () => {
    if (cards.length === 0) return;
    const ok = await confirmUser(tr("このページのブロックをすべて削除します。よろしいですか？"));
    if (!ok) return;
    clearCards();
    if (!pageId) return;
    const state = useEditor2Store.getState();
    try {
      await savePageCards(pageId, [], {
        allowEmpty: true,
        pageStyle: pageStyleFromEditorState(state),
      });
      setAutosaveStatus({ isSaving: false, lastSavedAt: Date.now(), saveError: null });
    } catch (err) {
      const msg = err instanceof Error ? err.message : tr("保存に失敗しました");
      setAutosaveStatus({ isSaving: false, saveError: msg });
    }
  }, [cards.length, clearCards, pageId, setAutosaveStatus]);

  const handleRenamePageTitle = useCallback(
    async (nextTitle: string) => {
      if (isDemoMode || !pageId) return;
      await updatePageTitle(pageId, nextTitle);
      setPageMeta({
        ...pageMeta,
        title: nextTitle,
      });
    },
    [isDemoMode, pageId, pageMeta, setPageMeta]
  );

  const handleTogglePublished = useCallback(async () => {
    if (isDemoMode) {
      setDemoLockMessage(tr("デモモードでは公開状態の変更は利用できません。無料登録で解放されます。"));
      return;
    }
    if (!pageMeta.slug || publishToggleLoading) return;
    const nextStatus = publishStatus === "published" ? "draft" : "published";
    setPublishToggleLoading(true);
    try {
      await setInformationStatusBySlug(pageMeta.slug, nextStatus);
      setPublishStatus(nextStatus);
      if (useAppEditorChrome) {
        showToast(nextStatus === "published" ? tr("公開しました") : tr("非公開にしました"), "success");
        appTapHaptic("success");
      }
      if (nextStatus === "published") {
        setPublishedBaselineSignature(currentContentSignature);
      } else {
        setPublishedBaselineSignature(null);
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : tr("公開状態の変更に失敗しました。"));
    } finally {
      setPublishToggleLoading(false);
    }
  }, [isDemoMode, pageMeta.slug, publishStatus, publishToggleLoading, currentContentSignature, useAppEditorChrome, showToast]);

  const guardPublishedBeforeGuestView = useCallback((): boolean => {
    if (publishStatus !== "published" || !hasUnpublishedChanges) return true;

    if (hotelRole === "editor") {
      notifyUser(
        tr("未反映の編集があります。プレビュー・QRを表示するには、先にツールバーの「公開申請」を送信するか、承認後に公開ページへ反映してください。"),
        "error",
      );
      return false;
    }

    notifyUser(
      tr("未反映の変更があります。プレビュー・QRを表示するには、先にツールバーの「公開更新」で公開ページへ反映してください。"),
      "error",
    );
    return false;
  }, [publishStatus, hasUnpublishedChanges, hotelRole]);

  /** 公開済みページのみ: 保存してQR/URLモーダルを開く（初回公開は「公開」ボタンを使用） */
  const handleQrClick = useCallback(async () => {
    if (isDemoMode) {
      setDemoLockMessage(tr("デモモードではプレビュー・公開・QR発行はできません。無料登録で続きから編集できます。"));
      return;
    }
    if (!pageId || !pageMeta.slug) return;
    if (publishStatus !== "published") {
      notifyUser(
        tr("QRコードを表示するには、先にページを公開してください。\n「公開」ボタンから公開すると、URLとQRを確認できます。"),
        "error",
      );
      return;
    }
    await flushAutosaveNow();
    const saveErr = useEditor2Store.getState().saveError;
    if (saveErr) {
      notifyUser(
        tr("最新の編集がサーバーに保存できていません。\n{error}\n\nツールバーの「再試行」で保存してから、もう一度 QR / URL を押してください。").replace("{error}", saveErr),
        "error",
      );
      return;
    }
    if (!guardPublishedBeforeGuestView()) return;
    setQrModalPreparing(true);
    try {
      const state = useEditor2Store.getState();
      await savePageCards(pageId, state.cards, {
        pageStyle: pageStyleFromEditorState(state),
      });
      const publicUrl = buildPublicUrlV(pageMeta.slug);
      setPublishState({
        publicUrl,
        pageTitle: pageMeta.title ?? "",
        slug: pageMeta.slug,
      });
    } catch (e) {
      notifyUser(e instanceof Error ? e.message : tr("保存に失敗しました。"), "error");
    } finally {
      setQrModalPreparing(false);
    }
  }, [isDemoMode, pageId, pageMeta.slug, pageMeta.title, publishStatus, flushAutosaveNow, guardPublishedBeforeGuestView]);

  const guardDemoAction = useCallback(
    (message: string): boolean => {
      if (!isDemoMode) return false;
      setDemoLockMessage(message);
      return true;
    },
    [isDemoMode]
  );

  const handlePreviewClick = useCallback(async () => {
    if (guardDemoAction(tr("デモモードではプレビュー・公開・QR発行はできません。無料登録で続きから編集できます。"))) {
      return;
    }
    if (!pageId || !pageMeta.slug) {
      notifyUser(tr("プレビューするページが見つかりません。一度保存してから再度お試しください。"), "error");
      return;
    }

    if (openQualityGateIfNeeded("preview", "preview")) {
      return;
    }

    // Always use /v/ for preview so drafts load with ?preview=1 ( /qr rewrite can mask issues ).
    const previewBasePath = `/v/${encodeURIComponent(pageMeta.slug)}`;
    const previewRev = Date.now();
    const previewUrl = `${window.location.origin}${previewBasePath}?preview=1&rev=${previewRev}`;

    const useSameTabPreview = useAppEditorChrome;
    let previewWindow: Window | null = null;

    if (!useSameTabPreview) {
      // Must open the tab synchronously on tap — await before window.open breaks mobile Safari.
      // Keep the placeholder until translation is saved, so the guest page is not the untranslated draft.
      previewWindow = openGuestPreviewPlaceholderTab(siteLang);
      if (!previewWindow) {
        notifyUser(
          tr("プレビューを別タブで開けませんでした。ブラウザのポップアップブロックを解除してから、もう一度お試しください。"),
          "error",
        );
        return;
      }
    }

    setPreviewBusy(true);
    try {
      await flushAutosaveNow();
      const saveErr = useEditor2Store.getState().saveError;
      if (saveErr) {
        closeGuestPreviewTab(previewWindow);
        notifyUser(
          tr("最新の編集がサーバーに保存できていません。\n{error}\n\nツールバーの「再試行」で保存してから、もう一度プレビューを押してください。").replace("{error}", saveErr),
          "error",
        );
        return;
      }

      const translationError = await ensureTranslationsBeforeGuestAction({ translationSource: "preview" });
      if (translationError) {
        const continuePreview = await confirmUser(`${translationError}\n\n${tr("このままプレビューを開きますか？")}`);
        if (!continuePreview) {
          closeGuestPreviewTab(previewWindow);
          return;
        }
      }

      // Preview uses /v/:slug?preview=1, so it can show the latest saved draft
      // without requiring the public page to be updated first.
      const state = useEditor2Store.getState();
      try {
        await savePageCards(pageId, state.cards, {
          pageStyle: pageStyleFromEditorState(state),
        });
      } catch {
        // Even if save fails, allow user to inspect current public page.
      }
      try {
        const after = useEditor2Store.getState();
        await savePageCards(pageId, after.cards, {
          pageStyle: pageStyleFromEditorState(after),
        });
      } catch {
        // Preview tab still opens; user may see slightly stale server content until save succeeds.
      }

      if (useSameTabPreview) {
        navigateGuestPageUrl(`${previewBasePath}?rev=${previewRev}`, { preview: true, returnEditorPageId: pageId });
      } else if (previewWindow) {
        if (!navigatePreviewWindow(previewWindow, previewUrl)) {
          openGuestPageInNewTab(`${previewBasePath}?rev=${previewRev}`, { preview: true, appClient: false });
        }
      }
    } finally {
      setPreviewBusy(false);
    }
  }, [
    guardDemoAction,
    siteLang,
    pageMeta.slug,
    pageId,
    flushAutosaveNow,
    useAppEditorChrome,
    ensureTranslationsBeforeGuestAction,
    openQualityGateIfNeeded,
  ]);

  const handlePublishClickStrict = useCallback(async () => {
    if (guardDemoAction(tr("デモモードではプレビュー・公開・QR発行はできません。無料登録で続きから編集できます。"))) {
      return;
    }
    if (openQualityGateIfNeeded("publish", "publish_click_strict")) {
      return;
    }
    if (pageId) {
      await flushAutosaveNow();
      const err = useEditor2Store.getState().saveError;
      if (err) {
        notifyUser(
          tr("最新の編集がサーバーに保存できていません。\n{error}\n\nツールバーの保存エラー横「再試行」で保存してから、もう一度お試しください。").replace("{error}", err),
          "error",
        );
        return;
      }
    }
    setPublishFlowBusy(true);
    try {
      if (hotelRole === "editor") {
        if (!pageMeta.slug) {
          notifyUser(tr("公開申請対象ページが見つかりません。"), "error");
          return;
        }
        await requestPublishApprovalBySlug(pageMeta.slug);
        setHasPendingApproval(true);
        notifyUser(tr("公開申請を送信しました。オーナー/管理者の承認後に公開されます。"), "success");
        return;
      }
      if ((hotelRole === "owner" || hotelRole === "admin") && hasPendingApproval && pageMeta.slug) {
        await publishNow({ silent: true });
        await approvePublishApprovalBySlug(pageMeta.slug);
        setHasPendingApproval(false);
        setPublishStatus("published");
        setPublishedBaselineSignature(buildEditorContentSignatureFromStore());
        notifyUser(tr("公開申請を承認し、公開しました。"), "success");
        return;
      }
      await handlePublishClick();
    } finally {
      setPublishFlowBusy(false);
    }
  }, [
    guardDemoAction,
    handlePublishClick,
    hotelRole,
    pageMeta.slug,
    hasPendingApproval,
    flushAutosaveNow,
    pageId,
    publishNow,
    openQualityGateIfNeeded,
  ]);

  const handleTogglePublishedStrict = useCallback(async () => {
    if (isDemoMode) {
      setDemoLockMessage(tr("デモモードでは公開状態の変更は利用できません。無料登録で解放されます。"));
      return;
    }
    setTogglePublishBusy(true);
    try {
      if (publishStatus === "published") {
        await handleTogglePublished();
        return;
      }
      if (openQualityGateIfNeeded("publish", "toggle_publish_on")) {
        return;
      }
      // First publish (draft → ON): save + publish content + open QR modal in one step.
      await flushAutosaveNow();
      const saveErr = useEditor2Store.getState().saveError;
      if (saveErr) {
        notifyUser(
          tr("最新の編集がサーバーに保存できていません。\n{error}\n\nツールバーの「再試行」で保存してから、もう一度ゲスト公開をオンにしてください。").replace("{error}", saveErr),
          "error",
        );
        return;
      }
      setPublishFlowBusy(true);
      try {
        await publishNow({ silent: false });
      } finally {
        setPublishFlowBusy(false);
      }
    } finally {
      setTogglePublishBusy(false);
    }
  }, [
    isDemoMode,
    publishStatus,
    handleTogglePublished,
    flushAutosaveNow,
    publishNow,
    openQualityGateIfNeeded,
  ]);

  const handleQualityGateContinue = useCallback(() => {
    if (!qualityGate) return;
    const { resume } = qualityGate;
    setQualityGate(null);
    qualityGateSkipRef.current = true;
    if (resume === "preview") {
      void handlePreviewClick();
      return;
    }
    if (resume === "toggle_publish_on") {
      void handleTogglePublishedStrict();
      return;
    }
    void handlePublishClickStrict();
  }, [qualityGate, handlePreviewClick, handleTogglePublishedStrict, handlePublishClickStrict]);

  const publishActionLabel =
    hotelRole === "editor"
      ? hasPendingApproval
        ? "再申請"
        : "公開申請"
      : publishStatus === "published" && !hasPendingApproval
        ? "公開更新"
      : hasPendingApproval
        ? "承認して公開"
        : "公開";
  const onBulkFontFromAnchor = useCallback(
    (anchorEl: HTMLElement) => {
      if (isDemoMode) {
        setDemoLockMessage(tr("デモモードでは詳細設定は利用できません。無料登録で解放されます。"));
        return;
      }
      bulkFontSnapshotRef.current = cloneCardsSnapshot(cards);
      const first = cards[0]?.style as Record<string, unknown> | undefined;
      const current = typeof first?.fontFamily === "string" ? first.fontFamily : "";
      setBulkFontFamily(current);
      if (useAppEditorChrome) {
        setBulkFontAnchor(null);
        setBulkFontOpen(true);
        return;
      }
      const rect = anchorEl.getBoundingClientRect();
      const panelWidth = 420;
      const maxLeft = Math.max(10, window.innerWidth - panelWidth - 10);
      const left = Math.max(10, Math.min(rect.left, maxLeft));
      const top = Math.min(rect.bottom + 8, window.innerHeight - 80);
      setBulkFontAnchor({ top, left });
      setBulkFontOpen(true);
    },
    [cards, cloneCardsSnapshot, isDemoMode, useAppEditorChrome],
  );

  const publishNotice =
    isDemoMode || initialEditorLoading
      ? null
      : publishStatus !== "published"
        ? ("draft_off" as const)
        : hasUnpublishedChanges
          ? ("unpublished_changes" as const)
          : null;
  const shouldShowInitialLoadingOverlay = initialEditorLoading && !useAppEditorChrome;

  const liveOpsQuickLinks =
    !isDemoMode && pageId
      ? LIVE_OPS_KEYS.filter((key) =>
          cards.some((c) => liveOpsKeyForCardType(c.type) === key),
        ).map((key) => {
          const def = LIVE_OPS_DEFINITIONS[key];
          return {
            href: buildLiveOpsHref(key, pageId),
            label: def.defaultTitle,
            title: def.quickOpsTitle,
          };
        })
      : [];

  const topBar =
    pageId || isDemoMode ? (
      useAppEditorChrome ? (
        <EditorAppTopBar
          backHref="/dashboard"
          pageTitle={pageMeta.title}
          saving={isSaving}
          lastSavedAt={lastSavedAt}
          saveError={saveError}
          onRetry={retry}
          publicUrl={pageMeta.publicUrl}
          publishing={publishing}
          qrPreparing={qrModalPreparing}
          previewPreparing={previewBusy || localeTranslating}
          canUndo={canUndo}
          canRedo={canRedo}
          canClearAll={cards.length > 0}
          onUndo={undo}
          onRedo={redo}
          onClearAll={handleClearAll}
          onBulkFont={onBulkFontFromAnchor}
          onPreview={handlePreviewClick}
          onPublish={handlePublishClickStrict}
          publishActionLabel={tr(publishActionLabel)}
          onQr={handleQrClick}
          onTogglePublished={hotelRole === "editor" ? undefined : handleTogglePublishedStrict}
          publishToggleLoading={publishToggleLoading}
          publishToggleChecked={publishStatus === "published"}
          onRenamePageTitle={handleRenamePageTitle}
          onOpenPageSettings={openPageSettings}
          publishNotice={publishNotice}
          liveOpsQuickLinks={liveOpsQuickLinks}
        />
      ) : (
        <EditorTopBar
          backHref={isDemoMode ? "/lp/business" : "/dashboard"}
          demoMode={isDemoMode}
          pageTitle={isDemoMode ? tr("デモ編集画面") : pageMeta.title}
          saving={isSaving}
          lastSavedAt={lastSavedAt}
          saveError={saveError}
          onRetry={retry}
          status={publishStatus}
          publicUrl={isDemoMode ? demoPreviewUrl : pageMeta.publicUrl}
          publishing={publishing}
          qrPreparing={qrModalPreparing}
          canUndo={canUndo}
          canRedo={canRedo}
          canClearAll={cards.length > 0}
          onUndo={undo}
          onRedo={redo}
          onClearAll={handleClearAll}
          onBulkFont={onBulkFontFromAnchor}
          onPreview={handlePreviewClick}
          previewPreparing={previewBusy || localeTranslating}
          onPublish={handlePublishClickStrict}
          publishActionLabel={tr(publishActionLabel)}
          onQr={handleQrClick}
          onTogglePublished={isDemoMode || hotelRole === "editor" ? undefined : handleTogglePublishedStrict}
          publishToggleLoading={publishToggleLoading}
          publishToggleChecked={publishStatus === "published"}
          onRenamePageTitle={isDemoMode ? undefined : handleRenamePageTitle}
          scrollPriorityMode={scrollPriorityMode}
          onToggleScrollPriority={() => setScrollPriorityMode((prev) => !prev)}
          publishNotice={publishNotice}
          liveOpsQuickLinks={liveOpsQuickLinks}
        />
      )
    ) : null;
  const showEditorBusyOverlay =
    previewBusy || publishFlowBusy || publishing || togglePublishBusy || qrModalPreparing;
  const showBusinessTranslationOverlay = isBusinessPlan && localeTranslating;
  let editorBusyTitle = tr("公開中...");
  let editorBusySubtitle = tr("保存と公開設定を実行しています");
  if (previewBusy && showBusinessTranslationOverlay) {
    editorBusyTitle = tr("{langs} 一括翻訳中...").replace("{langs}", TRANSLATION_OVERLAY_LABELS);
    editorBusySubtitle = tr("プレビュー用に翻訳確認中です");
  } else if (previewBusy) {
    editorBusyTitle = tr("プレビュー準備中...");
    editorBusySubtitle = tr("保存してプレビューを開きます");
  } else if (togglePublishBusy) {
    if (showBusinessTranslationOverlay) {
      editorBusyTitle = tr("{langs} 一括翻訳中...").replace("{langs}", TRANSLATION_OVERLAY_LABELS);
      editorBusySubtitle = tr("公開前に多言語データを整えています");
    } else {
      editorBusyTitle = tr("公開準備中...");
      editorBusySubtitle =
        publishStatus === "published"
          ? tr("公開OFFへ切り替えています")
          : tr("公開ONへ切り替えています");
    }
  } else if (qrModalPreparing) {
    editorBusyTitle = tr("QRを表示しています");
    editorBusySubtitle = tr("最新の編集内容を保存しています");
  } else if (publishFlowBusy && showBusinessTranslationOverlay) {
    editorBusyTitle =
      publishStatus === "published" ? tr("公開中の内容を更新しています") : tr("{langs} 一括翻訳中...").replace("{langs}", TRANSLATION_OVERLAY_LABELS);
    editorBusySubtitle =
      publishStatus === "published"
        ? tr("多言語を再生成しています（{langs}）").replace("{langs}", TRANSLATION_OVERLAY_LABELS)
        : tr("公開前に多言語データを取得・反映しています");
  } else if (publishFlowBusy) {
    editorBusyTitle = publishStatus === "published" ? tr("公開中の内容を更新しています") : tr("公開準備中...");
    editorBusySubtitle =
      publishStatus === "published"
        ? tr("保存と公開内容の反映を実行しています")
        : tr("保存と公開処理を実行しています");
  }

  return (
    <LocaleProvider value={editorLocale}>
      <div ref={rootRef} className="editor-interactions h-[100dvh] w-full overflow-hidden">
        <EditorLayout
          editingBlock={Boolean(selectedCard)}
          topBar={topBar}
          footerVariant={useAppEditorChrome ? "app" : "default"}
          closeLibraryNonce={useAppEditorChrome ? closeLibraryNonce : undefined}
          openSettingsNonce={useAppEditorChrome ? openSettingsNonce : undefined}
          mobileActions={useAppEditorChrome ? (
            <CraftTools preview={handlePreviewClick} disabled={!pageMeta.publicUrl || previewBusy || localeTranslating} />
          ) : null}
          library={
            <CardLibrary
              onAddCard={(type) => {
                if (!canUseCardType(type, planTier)) {
                  if (isDemoMode) {
                    const tierLabel = getMinimumPlanForCardType(type) === "business" ? "Business" : "Pro";
                    setDemoLockMessage(tr("このブロックは{plan}プラン限定です。").replace("{plan}", tierLabel));
                  } else {
                    openPlanUpsell(type);
                  }
                  return;
                }
                addCard(type);
              }}
              onAddPreset={handleAddPreset}
              onAddLabelRowPreset={handleAddLabelRowPreset}
              canUseProBlocks={canUseProBlocks}
              canUseBusinessBlocks={canUseBusinessBlocks}
              onLockedAddCard={(type) => {
                if (isDemoMode) {
                  const tierLabel = getMinimumPlanForCardType(type) === "business" ? "Business" : "Pro";
                  setDemoLockMessage(tr("このブロックは{plan}プラン限定です。").replace("{plan}", tierLabel));
                } else {
                  openPlanUpsell(type);
                }
              }}
              libraryAudience={libraryAudience}
              onLibraryAudienceChange={handleLibraryAudienceChange}
              showAudienceSwitch={useAppEditorChrome}
            />
          }
          canvas={
            <div ref={canvasRef} className="relative flex h-full flex-col overflow-hidden">
              <div className={`flex h-full flex-col overflow-hidden transition ${shouldShowInitialLoadingOverlay ? "pointer-events-none select-none blur-[2px]" : ""}`}>
              <div className="min-h-0 flex-1 overflow-hidden">
                {!isDemoMode && !shouldShowInitialLoadingOverlay && pageId && cards.length === 0 ? (
                  <NewPageOnboarding pageId={pageId} pageTitle={pageMeta.title} />
                ) : (
                <FreeformCanvas
                  cards={cards}
                  selectedCardId={selectedCardId}
                  onSelectCard={selectCard}
                  onUpdateCard={updateCard}
                  onReorderCards={reorderCards}
                  onRemoveCard={removeCard}
                  onUndo={undo}
                  scrollPriorityMode={isMobileViewport && scrollPriorityMode}
                  pageBackground={{
                    mode: pageBackgroundMode,
                    color: pageBackgroundColor,
                    from: pageGradientFrom,
                    to: pageGradientTo,
                    angle: pageGradientAngle,
                  }}
                  guestShell={previewGuestShell}
                  showChildBack={previewIsChildPage}
                  pageSlug={pageMeta.slug}
                  pageTitle={isDemoMode ? tr("デモ編集画面") : pageMeta.title}
                  previewLocale={siteLang}
                  headerTitleFontFamily={headerTitleFontFamily}
                  headerTitleFontSize={headerTitleFontSize}
                  isBusinessPlan={isBusinessPlan}
                  guestNavMaxVisible={resolveGuestNavLinkLimit(guestNavPlanTier)}
                  unframed={useAppEditorChrome}
                  lastAddedCardId={lastAddedCardId}
                />
                )}
              </div>
              </div>
              {!isDemoMode && shouldShowInitialLoadingOverlay && (
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-white/35 backdrop-blur-sm">
                  <InfomiiLoader />
                </div>
              )}
            </div>
          }
          settings={
            pageId && !isDemoMode ? (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <div
                  className={
                    selectedCard
                      ? "hidden"
                      : "flex min-h-0 flex-1 flex-col overflow-hidden"
                  }
                >
                  <GuestShellPagePanel
                    pageId={pageId}
                    isBusinessPlan={isBusinessPlan}
                    planTier={guestNavPlanTier}
                    onConfigChange={handlePreviewGuestShell}
                    onShellMeta={handleShellMeta}
                  />
                </div>
                {selectedCard ? (
                  <CardSettings
                    card={selectedCard}
                    onUpdate={updateCard}
                    onDuplicateCard={duplicateCard}
                    onRemoveCard={removeCard}
                    onMoveCardUp={
                      selectedCardId && sortedCardsForReorder.length > 1
                        ? () => {
                            moveCard(selectedCardId, "up");
                            scrollSelectedCardIntoView();
                          }
                        : undefined
                    }
                    onMoveCardDown={
                      selectedCardId && sortedCardsForReorder.length > 1
                        ? () => {
                            moveCard(selectedCardId, "down");
                            scrollSelectedCardIntoView();
                          }
                        : undefined
                    }
                    canMoveCardUp={canMoveSelectedCardUp}
                    canMoveCardDown={canMoveSelectedCardDown}
                    lastAddedCardId={lastAddedCardId}
                    demoMode={isDemoMode}
                    onLockedAction={(message) => setDemoLockMessage(message)}
                    isBusinessEnabled={canUseBusinessBlocks}
                    isBusinessPlan={isBusinessPlan}
                    canUseProBlocks={canUseProBlocks}
                    libraryAudience={libraryAudience}
                  />
                ) : null}
              </div>
            ) : (
              <CardSettings
                card={selectedCard}
                onUpdate={updateCard}
                onDuplicateCard={duplicateCard}
                onRemoveCard={removeCard}
                onMoveCardUp={
                  selectedCardId && sortedCardsForReorder.length > 1
                    ? () => {
                        moveCard(selectedCardId, "up");
                        scrollSelectedCardIntoView();
                      }
                    : undefined
                }
                onMoveCardDown={
                  selectedCardId && sortedCardsForReorder.length > 1
                    ? () => {
                        moveCard(selectedCardId, "down");
                        scrollSelectedCardIntoView();
                      }
                    : undefined
                }
                canMoveCardUp={canMoveSelectedCardUp}
                canMoveCardDown={canMoveSelectedCardDown}
                lastAddedCardId={lastAddedCardId}
                demoMode={isDemoMode}
                onLockedAction={(message) => setDemoLockMessage(message)}
                isBusinessEnabled={canUseBusinessBlocks}
                isBusinessPlan={isBusinessPlan}
                canUseProBlocks={canUseProBlocks}
                libraryAudience={libraryAudience}
              />
            )
          }
        />
        <SlashCommandMenu
          open={slashMenuOpen}
          onClose={() => setSlashMenuOpen(false)}
          onSelect={handleSlashSelect}
          anchorRef={canvasRef}
          canUseProBlocks={canUseProBlocks}
          canUseBusinessBlocks={canUseBusinessBlocks}
          libraryAudience={libraryAudience}
          onLockedAddCard={(type) => {
            if (isDemoMode) {
              const tierLabel = getMinimumPlanForCardType(type) === "business" ? "Business" : "Pro";
              setDemoLockMessage(tr("このブロックは{plan}プラン限定です。").replace("{plan}", tierLabel));
            } else {
              openPlanUpsell(type);
            }
          }}
        />
        {planUpsellState.open && (
          <div className="ui-overlay-fade fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
            <div className="ui-pop-in w-full max-w-lg rounded-lg border border-[#e6e8eb] bg-white p-5 shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {planUpsellState.requiredPlan === "business"
                      ? tr("この機能はBusinessプラン限定です")
                      : tr("この機能はProプラン以上で利用できます")}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {planUpsellState.requiredPlan === "business"
                      ? tr("Businessプランにアップグレードすると、今選んだ機能をすぐ使えます。")
                      : tr("Proプランにアップグレードすると、訴求ブロックやページ上限の拡張が利用できます。")}
                  </p>
                </div>
                <span
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-slate-100 text-slate-700"
                  aria-hidden
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M4 18h16l-1.4-8.3a1 1 0 0 0-1.66-.58L13.7 12.1a1 1 0 0 1-1.4 0L7.06 9.12a1 1 0 0 0-1.66.58L4 18zm3.2-11.5a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4zm9.6 0a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4zM12 8.1A1.9 1.9 0 1 0 12 4.3a1.9 1.9 0 0 0 0 3.8z" />
                  </svg>
                </span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-slate-600">
                  <p className="font-semibold text-slate-700">Free</p>
                  <p className="mt-1 text-[11px]">{tr("1ページ運用")}</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-slate-600">
                  <p className="font-semibold text-slate-700">Pro</p>
                  <p className="mt-1 text-[11px]">{tr("ページ・分析の拡張")}</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-slate-700">
                  <p className="font-semibold">Business</p>
                  <p className="mt-1 text-[11px]">{tr("無制限 + 多言語/運用")}</p>
                </div>
              </div>
              {planUpsellState.lockedType ? (
                <p className="mt-3 text-xs text-slate-500">
                  {tr("選択ブロック:")} {tr(CARD_TYPE_LABELS[planUpsellState.lockedType] ?? planUpsellState.lockedType)}
                </p>
              ) : null}
              <div className="mt-5 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPlanUpsellState({ open: false, lockedType: null, requiredPlan: "business" })}
                  className="min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  {tr("閉じる")}
                </button>
                <a
                  href={isAppShell ? "/settings/billing" : "/lp/business#pricing-plans"}
                  onClick={() => {
                    void trackUpgradeClick("editor");
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium !text-white no-underline hover:bg-slate-800"
                >
                  {isAppShell
                    ? tr("プランを見る")
                    : planUpsellState.requiredPlan === "business"
                      ? tr("Businessプランを見る")
                      : tr("Proプランを見る")}
                </a>
              </div>
            </div>
          </div>
        )}
        {publishState && (
          <PublishModal
            publicUrl={publishState.publicUrl}
            pageTitle={publishState.pageTitle}
            slug={publishState.slug}
            onClose={() => setPublishState(null)}
            showBusinessUpsell={planTier !== "business"}
          />
        )}
        {qualityGate && (
          <PageQualityChecksPanel
            findings={qualityGate.findings}
            mode={qualityGate.mode}
            onClose={() => setQualityGate(null)}
            onFix={() => focusFirstQualityFinding(qualityGate.findings)}
            onContinue={handleQualityGateContinue}
          />
        )}
        {showEditorBusyOverlay && (
          <div className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center bg-white/30 backdrop-blur-sm">
            <div className="rounded-lg border border-[#e6e8eb] bg-white/95 px-6 py-5 text-center shadow-md">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-300 border-t-slate-700" />
              <p className="mt-3 text-base font-semibold tracking-wide text-slate-800">{editorBusyTitle}</p>
              <p className="mt-1 text-xs font-medium text-slate-600">{editorBusySubtitle}</p>
            </div>
          </div>
        )}
        {demoLockMessage && (
          <div className="ui-overlay-fade fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
            <div className="ui-pop-in w-full max-w-md rounded-lg border border-[#e6e8eb] bg-white p-5 shadow-md">
              <h3 className="text-lg font-semibold text-slate-900">{tr("デモモード制限")}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{demoLockMessage}</p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDemoLockMessage(null)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {tr("閉じる")}
                </button>
                <a
                  href="/login?ref=demo-editor&next=%2Fdashboard%3Ftab%3Dcreate"
                  className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold !text-white no-underline hover:bg-slate-800"
                >
                  {tr("無料登録して続ける")}
                </a>
              </div>
            </div>
          </div>
        )}
        {useAppEditorChrome ? (
          <AppBottomSheet
            open={bulkFontOpen}
            onClose={cancelBulkFontModal}
            title={tr("フォント一括変更")}
            panelClassName="app-bottom-sheet-panel--bulk-font"
          >
            <p className="editor-bulk-font-hint px-3 text-sm text-[var(--app-text-muted)]">
              {tr("候補を選ぶと即時プレビューされます。確定は「一括適用」です。")}
            </p>
            <div className="editor-bulk-font-options" role="listbox" aria-label={tr("フォント候補")}>
              {EDITOR_FONT_OPTIONS.map((opt) => (
                <button
                  key={opt.label + opt.value}
                  type="button"
                  role="option"
                  aria-selected={bulkFontFamily === opt.value}
                  onClick={() => {
                    setBulkFontFamily(opt.value);
                    previewBulkFontFamily(opt.value);
                  }}
                  className={
                    "editor-bulk-font-option " +
                    (bulkFontFamily === opt.value ? "editor-bulk-font-option--active" : "")
                  }
                  style={opt.value ? { fontFamily: opt.value } : undefined}
                >
                  {tr(opt.label)}
                </button>
              ))}
            </div>
            <div className="editor-bulk-font-actions">
              <button type="button" className="app-sheet-action" onClick={cancelBulkFontModal}>
                {tr("閉じる")}
              </button>
              <button
                type="button"
                className="app-sheet-action app-sheet-action--primary"
                onClick={applyBulkFontModal}
              >
                {tr("一括適用")}
              </button>
            </div>
          </AppBottomSheet>
        ) : null}
        {!useAppEditorChrome && bulkFontOpen && bulkFontAnchor ? (
          <div
            ref={bulkFontPanelRef}
            className="ui-pop-in fixed z-[90] w-[min(420px,calc(100vw-20px))] rounded-lg border border-[#e6e8eb] bg-white p-5 shadow-md"
            style={{ top: bulkFontAnchor.top, left: bulkFontAnchor.left }}
          >
            <h3 className="text-lg font-semibold text-slate-900">{tr("フォント一括変更")}</h3>
            <p className="mt-1 text-sm text-slate-500">{tr("選ぶとプレビューに反映されます。")}</p>
            <div className="mt-3 max-h-[min(45vh,320px)] space-y-1 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch]">
              {EDITOR_FONT_OPTIONS.map((opt) => (
                <button
                  key={opt.label + opt.value}
                  type="button"
                  aria-pressed={bulkFontFamily === opt.value}
                  onClick={() => {
                    setBulkFontFamily(opt.value);
                    previewBulkFontFamily(opt.value);
                  }}
                  className={
                    "flex w-full flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-lg px-3 py-2.5 text-left transition " +
                    (bulkFontFamily === opt.value
                      ? "bg-slate-100 text-slate-900"
                      : "text-slate-700 hover:bg-slate-100")
                  }
                >
                  <span className="text-xs font-medium">
                    {tr(opt.label).replace(tr("（読みやすい標準）"), "").replace("（Shippori Mincho）", "")}
                    {bulkFontFamily === opt.value && (
                      <span className="ml-1.5 text-emerald-700" aria-hidden="true">✓</span>
                    )}
                  </span>
                  <span className="text-base" style={opt.value ? { fontFamily: opt.value } : undefined}>
                    {tr("館内のご案内 Aa")}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={cancelBulkFontModal}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {tr("閉じる")}
              </button>
              <button
                type="button"
                onClick={applyBulkFontModal}
                className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold !text-white hover:bg-slate-800"
              >
                {tr("一括適用")}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </LocaleProvider>
  );
}
