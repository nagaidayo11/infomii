"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { useEffect, useRef, useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { CARD_ICONS } from "./CardLibrary";
import { flattenLibraryItems, type LibraryAudience } from "@/lib/editor/card-library-config";
import { canUseCardType, getMinimumPlanForCardType, isGatedCardType, type CardType, type EditorPlanTier } from "./types";

const RECENT_STORAGE_KEY = "infomii-slash-recent";
const RECENT_MAX = 5;

function PlanGateBadge({ plan }: { plan: Exclude<EditorPlanTier, "free"> }) {
  const isBusiness = plan === "business";
  return (
    <span
      className={
        "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide " +
        (isBusiness
          ? "border-violet-300 bg-violet-100 text-violet-700"
          : "border-sky-300 bg-sky-100 text-sky-700")
      }
    >
      {isBusiness ? "Business" : "Pro"}
    </span>
  );
}

function getRecentTypes(): CardType[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY) || "[]";
    return JSON.parse(raw) as CardType[];
  } catch {
    return [];
  }
}

function persistRecent(type: CardType) {
  try {
    const prev = getRecentTypes();
    const next = [type, ...prev.filter((t) => t !== type)].slice(0, RECENT_MAX);
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

type FlatItem = { type: CardType; label: string; category: string };

type SlashCommandMenuProps = {
  open: boolean;
  onClose: () => void;
  onSelect: (type: CardType) => void;
  anchorRef?: React.RefObject<HTMLElement | null>;
  canUseProBlocks?: boolean;
  canUseBusinessBlocks?: boolean;
  onLockedAddCard?: (type: CardType) => void;
  libraryAudience?: LibraryAudience;
};

export function SlashCommandMenu({
  open,
  onClose,
  onSelect,
  anchorRef,
  canUseProBlocks = false,
  canUseBusinessBlocks = false,
  onLockedAddCard,
  libraryAudience = "hotel",
}: SlashCommandMenuProps) {
  const tr = useSiteText();
  const [search, setSearch] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const planTier: EditorPlanTier = canUseBusinessBlocks ? "business" : canUseProBlocks ? "pro" : "free";

  const canAdd = (type: CardType) => canUseCardType(type, planTier);

  const allItems = useMemo(() => flattenLibraryItems(libraryAudience), [libraryAudience]);

  const recentTypes = getRecentTypes();
  const recentItems = recentTypes
    .map((t) => allItems.find((i) => i.type === t))
    .filter((x): x is FlatItem => !!x);

  const allAvailableItems = allItems;

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allAvailableItems;
    return allAvailableItems.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.type.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q)
    );
  }, [search, allAvailableItems]);

  const displayItems = search.trim() ? filteredItems : recentItems.length > 0 ? recentItems : allAvailableItems;
  const showRecentLabel = !search.trim() && recentItems.length > 0;

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (displayItems.length > 0) setHighlightIndex((i) => (i + 1) % displayItems.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (displayItems.length > 0) setHighlightIndex((i) => (i - 1 + displayItems.length) % displayItems.length);
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const item = displayItems[Math.min(highlightIndex, Math.max(0, displayItems.length - 1))];
        if (item) {
          persistRecent(item.type);
          if (canAdd(item.type)) onSelect(item.type);
          else onLockedAddCard?.(item.type);
          onClose();
        }
        return;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose, onSelect, highlightIndex, displayItems, canAdd, onLockedAddCard]);

  useEffect(() => {
    const el = listRef.current;
    if (!el || !open) return;
    const currentIndex = Math.min(highlightIndex, Math.max(0, displayItems.length - 1));
    const row = el.querySelector(`[data-index="${currentIndex}"]`) as HTMLElement | undefined;
    row?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [highlightIndex, open, displayItems.length]);

  const handleSelect = (item: FlatItem) => {
    persistRecent(item.type);
    if (canAdd(item.type)) onSelect(item.type);
    else onLockedAddCard?.(item.type);
    onClose();
  };

  if (!open || typeof document === "undefined") return null;

  const menu = (
    <div
      role="dialog"
      aria-label={tr("カードを挿入")}
      className="z-50 w-[340px] rounded-xl border border-slate-200 bg-white shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
      style={getMenuStyle(anchorRef)}
    >
      <div className="border-b border-slate-100 px-3 py-2">
        <input
          ref={inputRef}
          autoFocus
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tr("検索… (例: wifi, 朝食)")}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none placeholder:text-slate-400 focus:border-blue-300 focus:ring-1 focus:ring-blue-200"
          aria-label={tr("カードを検索")}
        />
      </div>
      <div
        ref={listRef}
        className="max-h-[min(50vh,360px)] overflow-y-auto p-2"
      >
        {showRecentLabel && (
          <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {tr("最近使った")}
          </p>
        )}
        {displayItems.length === 0 ? (
          <p className="px-3 py-4 text-center text-sm text-slate-500">{tr("該当なし")}</p>
        ) : (
          displayItems.map((item, i) => {
            const gated = isGatedCardType(item.type);
            const planGate = getMinimumPlanForCardType(item.type);
            const locked = gated && !canAdd(item.type);
            return (
            <button
              key={item.type}
              type="button"
              data-index={i}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                i === highlightIndex ? "bg-blue-50 text-slate-900" : "text-slate-700 hover:bg-slate-50"
              }`}
              onMouseEnter={() => setHighlightIndex(i)}
              onClick={() => handleSelect(item)}
              title={
                locked
                  ? `${planGate === "business" ? "Business" : "Pro"}プラン限定ブロックです`
                  : undefined
              }
            >
              <span
                className={
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-slate-600 shadow-sm " +
                  (locked
                    ? planGate === "business"
                      ? "border-violet-300 bg-violet-100 text-violet-700"
                      : "border-sky-300 bg-sky-100 text-sky-700"
                    : "border-slate-200 bg-white")
                }
              >
                {CARD_ICONS[item.type] ?? CARD_ICONS.text}
              </span>
              <div className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  <span>{item.label}</span>
                  {gated && planGate !== "free" ? (
                    <PlanGateBadge plan={planGate} />
                  ) : null}
                </span>
                {!showRecentLabel && (
                  <span className="block truncate text-[11px] text-slate-500">{item.category}</span>
                )}
              </div>
            </button>
            );
          })
        )}
      </div>
    </div>
  );

  const overlay = (
    <div
      className="fixed inset-0 z-40 bg-transparent"
      aria-hidden
      onClick={onClose}
    />
  );

  return createPortal(
    <>
      {overlay}
      {menu}
    </>,
    document.body
  );
}

function getMenuStyle(anchorRef?: React.RefObject<HTMLElement | null>): React.CSSProperties {
  if (anchorRef?.current) {
    const rect = anchorRef.current.getBoundingClientRect();
    return {
      position: "fixed",
      left: rect.left + rect.width / 2,
      top: Math.min(rect.top + rect.height + 8, window.innerHeight - 420),
      transform: "translateX(-50%)",
    };
  }
  return {
    position: "fixed",
    left: "50%",
    top: 120,
    transform: "translateX(-50%)",
  };
}
