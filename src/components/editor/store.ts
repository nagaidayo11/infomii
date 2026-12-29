"use client";

import { create } from "zustand";
import { nanoid } from "nanoid";
import { moveCardInStack } from "@/lib/freeform-stack";
import type { PageStyleForSave } from "@/lib/storage";
import type { CardStyle, EditorCard, CardType } from "./types";
import type { SupportedLocale } from "@/lib/localized-content";
import { localizeCardDefaults, preserveEditorTranslations } from "@/lib/editor/localize-card-defaults";
import { getEditorContentLocale } from "./editor-content-locale";
import { CARD_TYPE_LABELS, createEmptyCard } from "./types";

/** All registered card types may be inserted / loaded. */
const ALLOWED_CARD_TYPES: CardType[] = Object.keys(CARD_TYPE_LABELS) as CardType[];

export type GeneratedCardInput = {
  type: string;
  content: Record<string, unknown>;
  order: number;
};

/** Page metadata for the current editor page (id, title, slug, publicUrl). Centralized so canvas, library, settings and top bar use the same source. */
export type EditorPageMeta = {
  pageId: string | null;
  title: string;
  slug: string;
  publicUrl: string | null;
};

const textBlocks = new Set<CardType>([
  "heading_body", "info", "text", "sectionTitle", "quote", "faq", "schedule", "dayTimeline",
  "checklist", "notice", "welcome", "highlight", "wifi", "breakfast", "checkout", "nearby",
  "restaurant", "taxi", "emergency", "laundry", "spa", "parking", "menu", "iconAccordion",
]);
export const canColor = (type: CardType) => textBlocks.has(type);

export type Editor2State = {
  applyCardPalette: (palette: { titleColor: string; textColor: string; backgroundColor: string }) => void;
  /** All cards for the current page, in display order. */
  cards: EditorCard[];
  /** Undo history (past states). */
  historyPast: EditorCard[][];
  /** Redo stack (future states after undo). */
  historyFuture: EditorCard[][];
  /** Currently selected card id, or null. */
  selectedCardId: string | null;
  /** Set by addCard, cleared after insertion animation (for UI micro-interaction). */
  lastAddedCardId: string | null;
  /** Card IDs to highlight (e.g. after template apply). Cleared after ~3s. */
  highlightedCardIds: Set<string>;
  /** True while a save is in flight. */
  isSaving: boolean;
  /** Timestamp of last successful save (ms), or null if never saved. */
  lastSavedAt: number | null;
  /** Error message when save failed. */
  saveError: string | null;
  /** Current page metadata (id, title, slug, publicUrl). */
  pageMeta: EditorPageMeta;
  /** Show grid on canvas. */
  showGrid: boolean;
  /** Page theme: light | dark. */
  pageTheme: "light" | "dark";
  /** Preview page background mode. */
  pageBackgroundMode: "solid" | "gradient";
  /** Solid background color (hex/css). */
  pageBackgroundColor: string;
  /** Gradient start color. */
  pageGradientFrom: string;
  /** Gradient end color. */
  pageGradientTo: string;
  /** Gradient angle (deg). */
  pageGradientAngle: number;
  /** Guest header title font. Empty keeps the system face. */
  headerTitleFontFamily: string;
  /** Guest header title size key. Empty keeps the 15px default. */
  headerTitleFontSize: string;
  setCards: (cards: EditorCard[]) => void;
  setShowGrid: (show: boolean) => void;
  setPageTheme: (theme: "light" | "dark") => void;
  setPageBackground: (patch: {
    mode?: "solid" | "gradient";
    color?: string;
    from?: string;
    to?: string;
    angle?: number;
  }) => void;
  setHeaderTitleStyle: (patch: { fontFamily?: string; fontSize?: string }) => void;
  setAutosaveStatus: (payload: { isSaving?: boolean; lastSavedAt?: number | null; saveError?: string | null }) => void;
  setPageMeta: (meta: Partial<EditorPageMeta>) => void;
  /** Highlight cards (e.g. from template). Auto-clears after 3s. */
  highlightFromTemplate: (cardIds: string[]) => void;
  /** Load cards from API (e.g. AI generate). Adds id, normalizes order. */
  loadGeneratedCards: (cards: GeneratedCardInput[]) => void;
  addCard: (type: CardType, index?: number, audience?: "hotel" | "personal", lang?: SupportedLocale) => void;
  /** Insert a card with explicit content (label-row presets → `info`). */
  addCardWithContent: (
    type: CardType,
    content: Record<string, unknown>,
    index?: number,
  ) => void;
  updateCard: (id: string, patch: { content?: Record<string, unknown>; style?: Record<string, unknown> }) => void;
  reorderCards: (cards: EditorCard[]) => void;
  moveCard: (id: string, direction: "up" | "down") => void;
  moveCardItem: (id: string, field: string, from: number, to: number) => void;
  selectCard: (id: string | null) => void;
  removeCard: (id: string) => void;
  duplicateCard: (id: string) => void;
  pasteCard: (source: EditorCard, afterId?: string | null) => void;
  clearCards: () => void;
  /** Replace text in all card contents on current page. */
  replaceTextAll: (find: string, replaceTo: string) => { cardsUpdated: number; occurrences: number };
  /** Apply same font family to all blocks on current page. */
  applyFontFamilyAll: (fontFamily?: string) => { cardsUpdated: number };
  undo: () => void;
  redo: () => void;
};

/** Matches .card-insert CSS animation (280ms) + small buffer so class is cleared after animation. */
const INSERT_ANIMATION_MS = 320;

const HISTORY_MAX = 50;

const initialPageMeta: EditorPageMeta = {
  pageId: null,
  title: "",
  slug: "",
  publicUrl: null,
};

function pushHistory(past: EditorCard[][], cards: EditorCard[]): EditorCard[][] {
  const next = [...past, cards.map((c) => ({ ...c }))];
  return next.slice(-HISTORY_MAX);
}

function replaceInUnknown(
  value: unknown,
  find: string,
  replaceTo: string
): { value: unknown; occurrences: number } {
  if (!find) return { value, occurrences: 0 };
  if (typeof value === "string") {
    const occurrences = value.split(find).length - 1;
    return {
      value: occurrences > 0 ? value.split(find).join(replaceTo) : value,
      occurrences,
    };
  }
  if (Array.isArray(value)) {
    let total = 0;
    const next = value.map((item) => {
      const r = replaceInUnknown(item, find, replaceTo);
      total += r.occurrences;
      return r.value;
    });
    return { value: next, occurrences: total };
  }
  if (value && typeof value === "object") {
    let total = 0;
    const next: Record<string, unknown> = {};
    Object.entries(value as Record<string, unknown>).forEach(([k, v]) => {
      const r = replaceInUnknown(v, find, replaceTo);
      total += r.occurrences;
      next[k] = r.value;
    });
    return { value: next, occurrences: total };
  }
  return { value, occurrences: 0 };
}

function isDeleteProtected(card: EditorCard): boolean {
  const s = (card.style ?? {}) as Record<string, unknown>;
  return s.deleteProtected === true;
}

function cloneRecord(value: Record<string, unknown> | undefined): Record<string, unknown> {
  if (!value) return {};
  try {
    return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
  } catch {
    return { ...value };
  }
}

export const useEditor2Store = create<Editor2State>((set, get) => ({
  cards: [],
  historyPast: [],
  historyFuture: [],
  selectedCardId: null,
  lastAddedCardId: null,
  highlightedCardIds: new Set<string>(),
  isSaving: false,
  lastSavedAt: null,
  saveError: null,
  pageMeta: initialPageMeta,
  showGrid: true,
  pageTheme: "light",
  pageBackgroundMode: "solid",
  pageBackgroundColor: "#ffffff",
  pageGradientFrom: "#f8fafc",
  pageGradientTo: "#e2e8f0",
  pageGradientAngle: 180,
  headerTitleFontFamily: "",
  headerTitleFontSize: "",

  setCards: (cards) => set({ cards }),

  setShowGrid: (show) => set({ showGrid: show }),
  setPageTheme: (theme) => set({ pageTheme: theme }),
  setPageBackground: (patch) =>
    set(() => ({
      ...(patch.mode !== undefined ? { pageBackgroundMode: patch.mode } : {}),
      ...(patch.color !== undefined ? { pageBackgroundColor: patch.color } : {}),
      ...(patch.from !== undefined ? { pageGradientFrom: patch.from } : {}),
      ...(patch.to !== undefined ? { pageGradientTo: patch.to } : {}),
      ...(patch.angle !== undefined ? { pageGradientAngle: patch.angle } : {}),
    })),

  setHeaderTitleStyle: (patch) =>
    set(() => ({
      ...(patch.fontFamily !== undefined ? { headerTitleFontFamily: patch.fontFamily } : {}),
      ...(patch.fontSize !== undefined ? { headerTitleFontSize: patch.fontSize } : {}),
    })),

  setAutosaveStatus: (payload) =>
    set(() => ({
      ...(payload.isSaving !== undefined && { isSaving: payload.isSaving }),
      ...(payload.lastSavedAt !== undefined && { lastSavedAt: payload.lastSavedAt }),
      ...(payload.saveError !== undefined && { saveError: payload.saveError }),
    })),

  setPageMeta: (meta) =>
    set((s) => ({
      pageMeta: { ...s.pageMeta, ...meta },
    })),

  highlightFromTemplate: (cardIds) => {
    set({ highlightedCardIds: new Set(cardIds) });
    setTimeout(() => set({ highlightedCardIds: new Set<string>() }), 3000);
  },

  loadGeneratedCards: (inputs) => {
    const cards: EditorCard[] = inputs
      .filter((c) => ALLOWED_CARD_TYPES.includes(c.type as CardType))
      .sort((a, b) => a.order - b.order)
      .map((c, i) => ({
        id: nanoid(10),
        type: c.type as CardType,
        content: c.content ?? {},
        order: i,
      }));
    set({ cards, selectedCardId: cards[0]?.id ?? null });
  },

  addCard: (type, index?: number, audience: "hotel" | "personal" = "hotel", lang: SupportedLocale = "ja") => {
    if (!ALLOWED_CARD_TYPES.includes(type)) return;
    const { cards, historyPast } = get();
    const insertAt = index != null ? Math.min(Math.max(0, index), cards.length) : cards.length;
    const id = nanoid(10);
    const card = createEmptyCard(type, id, insertAt, audience, lang);
    const next = [...cards];
    next.splice(insertAt, 0, card);
    const withOrder = next.map((c, i) => ({ ...c, order: i }));
    set({
      cards: withOrder,
      selectedCardId: id,
      lastAddedCardId: id,
      historyPast: pushHistory(historyPast, cards),
      historyFuture: [],
    });
    setTimeout(() => set({ lastAddedCardId: null }), INSERT_ANIMATION_MS);
  },

  addCardWithContent: (type, content, index?: number) => {
    if (!ALLOWED_CARD_TYPES.includes(type)) return;
    const { cards, historyPast } = get();
    const insertAt = index != null ? Math.min(Math.max(0, index), cards.length) : cards.length;
    const id = nanoid(10);
    const card: EditorCard = {
      id,
      type,
      content: localizeCardDefaults({ ...content }, getEditorContentLocale()),
      style: type === "space" ? { padding: 0 } : { innerBorderRadius: 8 },
      order: insertAt,
    };
    const next = [...cards];
    next.splice(insertAt, 0, card);
    const withOrder = next.map((c, i) => ({ ...c, order: i }));
    set({
      cards: withOrder,
      selectedCardId: id,
      lastAddedCardId: id,
      historyPast: pushHistory(historyPast, cards),
      historyFuture: [],
    });
    setTimeout(() => set({ lastAddedCardId: null }), INSERT_ANIMATION_MS);
  },

  updateCard: (id, patch) =>
    set((s) => ({
      cards: s.cards.map((c) =>
        c.id === id
          ? {
              ...c,
              ...(patch.content !== undefined ? {
                content: {
                  ...c.content,
                  ...(preserveEditorTranslations(c.content, patch.content, getEditorContentLocale()) as Record<string, unknown>),
                },
              } : {}),
              ...(patch.style !== undefined ? { style: patch.style as CardStyle } : {}),
            }
          : c
      ),
    })),

  reorderCards: (cards) => {
    const { historyPast } = get();
    const withOrder = cards.map((c, i) => ({ ...c, order: i }));
    set({ cards: withOrder, historyPast: pushHistory(historyPast, get().cards), historyFuture: [] });
  },

  moveCard: (id, direction) => {
    const { cards, historyPast } = get();
    const next = moveCardInStack(cards, id, direction);
    if (!next) return;
    set({ cards: next, historyPast: pushHistory(historyPast, cards), historyFuture: [] });
  },

  moveCardItem: (id, field, from, to) => set((state) => {
    const card = state.cards.find((entry) => entry.id === id);
    const items = card?.content[field];
    if (!card || !Array.isArray(items) || from === to ||
        from < 0 || to < 0 || from >= items.length || to >= items.length) return state;
    const next = [...items];
    [next[from], next[to]] = [next[to], next[from]];
    const content = { ...card.content, [field]: next };
    if (field === "tabs" && typeof content.defaultIndex === "number") {
      if (content.defaultIndex === from) content.defaultIndex = to;
      else if (content.defaultIndex === to) content.defaultIndex = from;
    }
    return {
      cards: state.cards.map((entry) => entry.id === id ? { ...entry, content } : entry),
      historyPast: pushHistory(state.historyPast, state.cards),
      historyFuture: [],
    };
  }),

  selectCard: (id) => set({ selectedCardId: id }),

  removeCard: (id) =>
    set((s) => {
      const target = s.cards.find((c) => c.id === id);
      if (!target || isDeleteProtected(target)) return s;
      const next = s.cards
        .filter((c) => c.id !== id)
        .map((c, i) => ({ ...c, order: i }));
      return {
        cards: next,
        selectedCardId: s.selectedCardId === id ? null : s.selectedCardId,
        historyPast: pushHistory(s.historyPast, s.cards),
        historyFuture: [],
      };
    }),

  duplicateCard: (id) => {
    const { cards, historyPast } = get();
    const idx = cards.findIndex((c) => c.id === id);
    if (idx < 0) return;
    const src = cards[idx];
    const newId = nanoid(10);
    const copy: EditorCard = {
      ...src,
      id: newId,
      order: idx + 1,
      content: { ...src.content },
    };
    const next = [...cards];
    next.splice(idx + 1, 0, copy);
    const withOrder = next.map((c, i) => ({ ...c, order: i }));
    set({ cards: withOrder, selectedCardId: newId, historyPast: pushHistory(historyPast, cards), historyFuture: [] });
    setTimeout(() => set({ lastAddedCardId: newId }), 0);
    setTimeout(() => set({ lastAddedCardId: null }), INSERT_ANIMATION_MS);
  },

  pasteCard: (source, afterId = null) => {
    const { cards, historyPast } = get();
    const insertBase =
      afterId == null ? cards.length - 1 : cards.findIndex((c) => c.id === afterId);
    const insertAt = Math.max(0, Math.min(cards.length, insertBase + 1));
    const newId = nanoid(10);
    const copy: EditorCard = {
      ...source,
      id: newId,
      order: insertAt,
      content: cloneRecord(source.content),
      style: source.style ? cloneRecord(source.style as Record<string, unknown>) : undefined,
    };
    const next = [...cards];
    next.splice(insertAt, 0, copy);
    const withOrder = next.map((c, i) => ({ ...c, order: i }));
    set({ cards: withOrder, selectedCardId: newId, historyPast: pushHistory(historyPast, cards), historyFuture: [] });
    setTimeout(() => set({ lastAddedCardId: newId }), 0);
    setTimeout(() => set({ lastAddedCardId: null }), INSERT_ANIMATION_MS);
  },

  clearCards: () =>
    set((s) => {
      if (s.cards.length === 0) return s;
      const keep = s.cards.filter((c) => isDeleteProtected(c));
      if (keep.length === s.cards.length) return s;
      return {
        cards: keep.map((c, i) => ({ ...c, order: i })),
        selectedCardId: null,
        historyPast: pushHistory(s.historyPast, s.cards),
        historyFuture: [],
      };
    }),

  replaceTextAll: (find, replaceTo) => {
    const needle = find.trim();
    if (!needle) return { cardsUpdated: 0, occurrences: 0 };
    const { cards, historyPast } = get();
    let cardsUpdated = 0;
    let occurrences = 0;
    const next = cards.map((c) => {
      const r = replaceInUnknown(c.content, needle, replaceTo);
      occurrences += r.occurrences;
      if (r.occurrences > 0) {
        cardsUpdated += 1;
        return { ...c, content: r.value as Record<string, unknown> };
      }
      return c;
    });
    if (occurrences > 0) {
      set({
        cards: next,
        historyPast: pushHistory(historyPast, cards),
        historyFuture: [],
      });
    }
    return { cardsUpdated, occurrences };
  },

  applyCardPalette: (palette) => {
    const { cards, historyPast } = get();
    const next = cards.map(card => canColor(card.type)
      ? { ...card, style: { ...card.style, ...palette } }
      : card);
    if (next.some((card, i) => card !== cards[i])) {
      set({ cards: next, historyPast: pushHistory(historyPast, cards), historyFuture: [] });
    }
  },

  applyFontFamilyAll: (fontFamily) => {
    const { cards, historyPast } = get();
    if (cards.length === 0) return { cardsUpdated: 0 };
    const next = cards.map((c) => {
      const prevStyle = (c.style ?? {}) as Record<string, unknown>;
      const style = { ...prevStyle };
      if (!fontFamily) {
        delete style.fontFamily;
      } else {
        style.fontFamily = fontFamily;
      }
      return { ...c, style };
    });
    set({
      cards: next,
      historyPast: pushHistory(historyPast, cards),
      historyFuture: [],
    });
    return { cardsUpdated: cards.length };
  },

  undo: () => {
    const { historyPast, cards, historyFuture } = get();
    if (historyPast.length === 0) return;
    const prev = historyPast[historyPast.length - 1];
    set({
      cards: prev.map((c, i) => ({ ...c, order: i })),
      historyPast: historyPast.slice(0, -1),
      historyFuture: [cards, ...historyFuture],
    });
  },

  redo: () => {
    const { historyPast, cards, historyFuture } = get();
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    set({
      cards: next.map((c, i) => ({ ...c, order: i })),
      historyPast: pushHistory(historyPast, cards),
      historyFuture: historyFuture.slice(1),
    });
  },
}));

export function pageStyleFromEditorState(state: {
  pageBackgroundMode: "solid" | "gradient";
  pageBackgroundColor: string;
  pageGradientFrom: string;
  pageGradientTo: string;
  pageGradientAngle: number;
  headerTitleFontFamily: string;
  headerTitleFontSize: string;
}): PageStyleForSave {
  const fontFamily = state.headerTitleFontFamily.trim();
  const fontSize = state.headerTitleFontSize.trim();
  return {
    background: {
      mode: state.pageBackgroundMode,
      color: state.pageBackgroundColor,
      from: state.pageGradientFrom,
      to: state.pageGradientTo,
      angle: state.pageGradientAngle,
    },
    ...(fontFamily || fontSize
      ? { headerTitle: { ...(fontFamily ? { fontFamily } : {}), ...(fontSize ? { fontSize } : {}) } }
      : {}),
  };
}
