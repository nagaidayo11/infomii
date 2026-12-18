"use client";

import { useCallback, useEffect, useRef } from "react";
import { pageStyleFromEditorState, useEditor2Store } from "./store";
import { savePageCards } from "@/lib/storage";

const DEBOUNCE_MS = 800;

/** カード＋ページ背景変更検知用。 */
function cardsSignature(
  cards: { id: string; order: number; content?: unknown; style?: unknown }[],
  pageChrome: {
    mode: "solid" | "gradient";
    color: string;
    from: string;
    to: string;
    angle: number;
    headerTitleFontFamily: string;
    headerTitleFontSize: string;
  }
): string {
  const normalize = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(normalize);
    if (value && typeof value === "object") {
      return Object.keys(value as Record<string, unknown>)
        .sort()
        .reduce<Record<string, unknown>>((acc, key) => {
          acc[key] = normalize((value as Record<string, unknown>)[key]);
          return acc;
        }, {});
    }
    return value;
  };
  return [
    cards.map((c) => `${c.id}:${c.order}:${JSON.stringify(normalize(c.content))}:${JSON.stringify(normalize(c.style ?? {}))}`).join("|"),
    JSON.stringify(normalize(pageChrome)),
  ].join("::");
}

function mergeSavedCards(
  updatedIds: Awaited<ReturnType<typeof savePageCards>>["updatedIds"],
  liveOpsContentById: Awaited<ReturnType<typeof savePageCards>>["liveOpsContentById"],
) {
  if (Object.keys(updatedIds).length === 0 && Object.keys(liveOpsContentById).length === 0) return;

  useEditor2Store.setState(({ cards, selectedCardId }) => ({
    cards: cards.map((card) => {
      const nextId = updatedIds[card.id] ?? card.id;
      const opsPatch = liveOpsContentById[card.id] ?? liveOpsContentById[nextId];
      if (!opsPatch && nextId === card.id) return card;
      return {
        ...card,
        id: nextId,
        content: opsPatch ? { ...card.content, ...opsPatch } : card.content,
      };
    }),
    // Keep the inspector on the same block when saving replaces its temporary ID.
    selectedCardId: selectedCardId === null ? null : updatedIds[selectedCardId] ?? selectedCardId,
  }));
}

async function saveAndMerge(
  pageId: string,
  isMounted: { current: boolean }
) {
  const store = useEditor2Store.getState();
  const cards = store.cards;
  const pageStyle = pageStyleFromEditorState(store);
  store.setAutosaveStatus({ isSaving: true });
  try {
    const { updatedIds, liveOpsContentById } = await savePageCards(pageId, cards, { pageStyle });
    if (!isMounted.current) return;
    mergeSavedCards(updatedIds, liveOpsContentById);
    if (isMounted.current) {
      useEditor2Store.getState().setAutosaveStatus({ isSaving: false, lastSavedAt: Date.now(), saveError: null });
    }
  } catch (err) {
    if (isMounted.current) {
      const msg = err instanceof Error ? err.message : "保存に失敗しました";
      useEditor2Store.getState().setAutosaveStatus({ isSaving: false, saveError: msg });
    }
  }
}

async function flushSave(pageId: string) {
  const store = useEditor2Store.getState();
  const cards = store.cards;
  const pageStyle = pageStyleFromEditorState(store);
  store.setAutosaveStatus({ isSaving: true, saveError: null });
  try {
    const { updatedIds, liveOpsContentById } = await savePageCards(pageId, cards, { pageStyle });
    mergeSavedCards(updatedIds, liveOpsContentById);
    useEditor2Store.getState().setAutosaveStatus({ isSaving: false, lastSavedAt: Date.now(), saveError: null });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "保存に失敗しました";
    useEditor2Store.getState().setAutosaveStatus({ isSaving: false, saveError: msg });
  }
}

/**
 * Auto-save: persists cards to Supabase only when cards array actually changed.
 * Returns retry() to manually retry after a save error.
 */
export function useAutoSaveCards(pageId: string | null) {
  const retry = useCallback(() => {
    if (pageId) void flushSave(pageId);
  }, [pageId]);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);
  const pageIdRef = useRef(pageId);
  const lastSignatureRef = useRef<string>("");

  /** デバウンス待ちを捨て、直ちにサーバーへ保存（プレビュー・公開・QR 前などに使用） */
  const flushAutosaveNow = useCallback(async () => {
    if (!pageId) return;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    await saveAndMerge(pageId, isMountedRef);
    const s = useEditor2Store.getState();
    lastSignatureRef.current = cardsSignature(s.cards, {
      mode: s.pageBackgroundMode,
      color: s.pageBackgroundColor,
      from: s.pageGradientFrom,
      to: s.pageGradientTo,
      angle: s.pageGradientAngle,
      headerTitleFontFamily: s.headerTitleFontFamily,
      headerTitleFontSize: s.headerTitleFontSize,
    });
  }, [pageId]);

  useEffect(() => {
    pageIdRef.current = pageId;
  }, [pageId]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!pageId) return;

    const s = useEditor2Store.getState();
    lastSignatureRef.current = cardsSignature(s.cards, {
      mode: s.pageBackgroundMode,
      color: s.pageBackgroundColor,
      from: s.pageGradientFrom,
      to: s.pageGradientTo,
      angle: s.pageGradientAngle,
      headerTitleFontFamily: s.headerTitleFontFamily,
      headerTitleFontSize: s.headerTitleFontSize,
    });

    const unsubscribe = useEditor2Store.subscribe(() => {
      const state = useEditor2Store.getState();
      const sig = cardsSignature(state.cards, {
        mode: state.pageBackgroundMode,
        color: state.pageBackgroundColor,
        from: state.pageGradientFrom,
        to: state.pageGradientTo,
        angle: state.pageGradientAngle,
        headerTitleFontFamily: state.headerTitleFontFamily,
        headerTitleFontSize: state.headerTitleFontSize,
      });
      if (sig === lastSignatureRef.current) return;
      lastSignatureRef.current = sig;

      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(async () => {
        timeoutRef.current = null;
        try {
          await saveAndMerge(pageId, isMountedRef);
          if (isMountedRef.current) {
            const s = useEditor2Store.getState();
            lastSignatureRef.current = cardsSignature(s.cards, {
              mode: s.pageBackgroundMode,
              color: s.pageBackgroundColor,
              from: s.pageGradientFrom,
              to: s.pageGradientTo,
              angle: s.pageGradientAngle,
              headerTitleFontFamily: s.headerTitleFontFamily,
              headerTitleFontSize: s.headerTitleFontSize,
            });
          }
        } catch {
          // Silent fail
        }
      }, DEBOUNCE_MS);
    });

    return () => {
      unsubscribe();
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
        const id = pageIdRef.current;
        const pendingCards = useEditor2Store.getState().cards;
        if (id && pendingCards.length > 0) void flushSave(id);
      }
    };
  }, [pageId]);

  return { retry, flushAutosaveNow };
}
