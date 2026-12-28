"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Editor2 } from "@/components/editor";
import type { CardType } from "@/components/editor/types";
import { useEditor2Store } from "@/components/editor/store";
import {
  getInformation,
  getPage,
  getPageCards,
  getPageStyleFromRows,
  listPagesForHotel,
  rowToCard,
} from "@/lib/storage";
import { migrateCardsForEditor } from "@/lib/migrate-cards";
import { canResumeEditorPage } from "@/lib/editor-resume";
import {
  applyLiveOpsByKeyToCards,
  isLiveOpsCardType,
  resolvePageLiveOps,
  syncLiveOpsIntoEditorStore,
  type LiveOpsKey,
  type LiveOpsStatus,
  liveOpsKeyForCardType,
} from "@/lib/editor/live-ops";
import { InfomiiLoader } from "@/components/brand/InfomiiLoader";

type EditorPageClientProps = {
  pageId: string | null;
  fromTemplate: boolean;
};

export function EditorPageClient({ pageId, fromTemplate }: EditorPageClientProps) {
  const tr = useSiteText();
  const router = useRouter();
  const [pageFound, setPageFound] = useState<boolean | null>(null);
  const [loaded, setLoaded] = useState(false);
  const loadedPageIdRef = useRef<string | null>(null);
  const setCards = useEditor2Store((s) => s.setCards);
  const selectCard = useEditor2Store((s) => s.selectCard);
  const setAutosaveStatus = useEditor2Store((s) => s.setAutosaveStatus);
  const setPageBackground = useEditor2Store((s) => s.setPageBackground);
  const setHeaderTitleStyle = useEditor2Store((s) => s.setHeaderTitleStyle);
  const highlightFromTemplate = useEditor2Store((s) => s.highlightFromTemplate);

  useEffect(() => {
    if (!pageId) return;
    let cancelled = false;
    const resume = () => queueMicrotask(() => {
      if (cancelled) return;
      setPageFound(true);
      setLoaded(true);
    });
    if (loadedPageIdRef.current === pageId && !fromTemplate) {
      // A cancelled resume used to leave this set while the screen stayed blank.
      resume();
      return () => { cancelled = true; };
    }
    if (canResumeEditorPage(pageId)) {
      loadedPageIdRef.current = pageId;
      resume();
      // SPA return from Quick Ops (or any other route): store is warm but may be stale.
      void syncLiveOpsIntoEditorStore(pageId);
      return () => { cancelled = true; };
    }
    queueMicrotask(() => { if (!cancelled) setLoaded(false); });
    void Promise.all([getPage(pageId), getPageCards(pageId)]).then(async ([page, rows]) => {
      if (cancelled) return;
      if (!page) {
        const legacy = await getInformation(pageId).catch(() => null);
        if (legacy) {
          const pages = await listPagesForHotel().catch(() => []);
          const resolved =
            pages.find((p) => p.slug === legacy.slug) ??
            pages.find((p) => p.title.trim() && p.title.trim() === legacy.title.trim());
          if (resolved) {
            router.replace(`/editor/${resolved.id}`);
            return;
          }
        }
      }
      setPageFound(!!page);
      const pageStyle = getPageStyleFromRows(rows);
      setHeaderTitleStyle({
        fontFamily: pageStyle?.headerTitle?.fontFamily ?? "",
        fontSize: pageStyle?.headerTitle?.fontSize ?? "",
      });
      if (pageStyle?.background) {
        setPageBackground({
          mode: pageStyle.background.mode,
          color: pageStyle.background.color,
          from: pageStyle.background.from,
          to: pageStyle.background.to,
          angle: pageStyle.background.angle,
        });
      } else {
        setPageBackground({
          mode: "solid",
          color: "#ffffff",
          from: "#f8fafc",
          to: "#e2e8f0",
          angle: 180,
        });
      }
      const cardsFromDb = rows.map((r) => {
        const card = rowToCard(r);
        return { ...card, type: card.type as CardType };
      });
      let cards = migrateCardsForEditor(cardsFromDb);
      if (cards.some((c) => isLiveOpsCardType(c.type))) {
        const keys = new Set<LiveOpsKey>();
        for (const c of cards) {
          const key = liveOpsKeyForCardType(c.type);
          if (key) keys.add(key);
        }
        const opsByKey: Partial<Record<LiveOpsKey, LiveOpsStatus>> = {};
        await Promise.all(
          [...keys].map(async (key) => {
            const ops = await resolvePageLiveOps(pageId, key, {
              cardRows: cards
                .filter((c) => liveOpsKeyForCardType(c.type) === key)
                .map((c) => ({ content: c.content })),
            }).catch(() => null);
            if (ops) opsByKey[key] = ops;
          }),
        );
        if (cancelled) return;
        cards = applyLiveOpsByKeyToCards(cards, opsByKey).cards;
      }

      if (cancelled) return;

      if (cards.length > 0) {
        setCards(cards);
        selectCard(cards[0]?.id ?? null);
        setAutosaveStatus({ isSaving: false, lastSavedAt: Date.now() });
        if (fromTemplate) {
          highlightFromTemplate(cards.map((c) => c.id));
          router.replace(`/editor/${pageId}`, { scroll: false });
        }
        loadedPageIdRef.current = pageId;
        setLoaded(true);
        return;
      }

      if (page) {
        // Empty pages should stay empty. Do not auto-seed starter blocks (e.g. hero).
        setCards([]);
        selectCard(null);
        setAutosaveStatus({ isSaving: false, lastSavedAt: Date.now(), saveError: null });
      }
      loadedPageIdRef.current = pageId;
      setLoaded(true);
    }).catch(() => {
      if (cancelled) return;
      loadedPageIdRef.current = pageId;
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [pageId, fromTemplate, router, setCards, selectCard, setAutosaveStatus, setPageBackground, setHeaderTitleStyle, highlightFromTemplate]);

  useEffect(() => {
    if (!pageId || loaded) return;
    const timer = window.setTimeout(() => {
      try {
        const key = `infomii-editor-blank-reload:${pageId}`;
        const last = Number(window.sessionStorage.getItem(key) ?? "0");
        if (Number.isFinite(last) && Date.now() - last < 60_000) return;
        window.sessionStorage.setItem(key, String(Date.now()));
      } catch {
        return;
      }
      window.location.reload();
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [pageId, loaded]);

  if (!pageId) {
    return (
      <div className="flex h-full items-center justify-center text-slate-500">
        {tr("ページが見つかりません")}
      </div>
    );
  }

  if (!loaded) {
    return (
      <div className="flex h-full min-h-[50dvh] items-center justify-center">
        <InfomiiLoader label={tr("読み込み中")} />
      </div>
    );
  }

  if (pageFound === false) {
    return (
      <div className="flex h-full items-center justify-center text-slate-500">
        {tr("ページが見つかりません")}
      </div>
    );
  }

  return <Editor2 pageId={pageId} />;
}
