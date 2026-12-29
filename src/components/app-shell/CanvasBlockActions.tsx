"use client";

import { useState } from "react";
import { useSiteLanguage, useSiteText } from "@/components/SiteLanguage";
import { CARD_TYPE_LABELS, type EditorCard } from "@/components/editor/types";
import { useEditor2Store } from "@/components/editor/store";
import { editorDisplayContent } from "@/lib/editor/localize-card-defaults";
import { getLocalizedContent } from "@/lib/localized-content";

const listFields: Partial<Record<EditorCard["type"], string>> = {
  info: "rows",
  faq: "items",
  schedule: "items",
  menu: "items",
  checklist: "items",
  steps: "items",
  dayTimeline: "items",
  photoSplit: "items",
  tabs_info: "tabs",
  nearby: "items",
  image_tiles: "items",
  pageLinks: "items",
  menu_categories: "categories",
};

function itemLabel(value: unknown, locale: ReturnType<typeof useSiteLanguage>) {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  const item = value as Record<string, unknown>;
  for (const field of ["title", "q", "label", "name", "text", "day", "description"]) {
    const entry = item[field];
    if (typeof entry !== "string" && (!entry || typeof entry !== "object" || Array.isArray(entry))) continue;
    const text = getLocalizedContent(editorDisplayContent(entry, locale), locale);
    if (text.trim()) return text;
  }
  return "";
}

const actionClass = "app-pressable grid size-11 shrink-0 place-items-center rounded-xl border border-emerald-100 bg-white text-lg text-emerald-900 disabled:opacity-35";

function MoveButtons({ canUp, canDown, onMove }: {
  canUp: boolean;
  canDown: boolean;
  onMove: (direction: -1 | 1) => void;
}) {
  const tr = useSiteText();
  return (
    <div className="flex shrink-0 gap-1">
      <button type="button" className={actionClass} aria-label={tr("上へ移動")} disabled={!canUp} onClick={() => onMove(-1)}>↑</button>
      <button type="button" className={actionClass} aria-label={tr("下へ移動")} disabled={!canDown} onClick={() => onMove(1)}>↓</button>
    </div>
  );
}

export function CanvasBlockActions({ card, canUp, canDown, onMove }: {
  card: EditorCard;
  canUp: boolean;
  canDown: boolean;
  onMove: (direction: -1 | 1) => void;
}) {
  const tr = useSiteText();
  const locale = useSiteLanguage();
  const moveItem = useEditor2Store((state) => state.moveCardItem);
  const [expanded, setExpanded] = useState(false);
  const field = listFields[card.type];
  const entries = field && !(card.type === "schedule" && card.content.dynamicEnabled)
    ? card.content[field]
    : null;
  const items = Array.isArray(entries) && entries.length > 1 ? entries : null;

  return (
    <div style={{ position: "absolute", insetInline: 8, bottom: 8, zIndex: 220 }} className="rounded-2xl border border-emerald-100 bg-[#f5fcf9] p-1.5 shadow-lg" onClick={(event) => event.stopPropagation()}>
      <div className="flex items-center justify-between gap-1">
        <span className="min-w-0 flex-1 truncate px-1 text-xs font-semibold text-emerald-950">
          {tr(CARD_TYPE_LABELS[card.type])}
        </span>
        {items ? (
          <button type="button" aria-expanded={expanded} onClick={() => setExpanded((open) => !open)}
            className="app-pressable min-h-11 shrink-0 rounded-xl border border-emerald-100 bg-white px-2 text-xs font-semibold text-emerald-950">
            {tr("項目を並べ替え")}
          </button>
        ) : null}
        <MoveButtons canUp={canUp} canDown={canDown} onMove={onMove} />
      </div>
      {expanded && items && field ? (
        <ol className="mt-1 max-h-[min(36dvh,16rem)] overflow-y-auto overscroll-contain rounded-xl bg-white px-2">
          {items.map((item, index) => (
            <li key={index} className="flex items-center gap-2 border-b border-emerald-50 py-1 last:border-0">
              <span className="min-w-0 flex-1 truncate text-sm text-emerald-950">
                {itemLabel(item, locale) || `${tr("項目")} ${index + 1}`}
              </span>
              <MoveButtons canUp={index > 0} canDown={index < items.length - 1} onMove={(direction) => moveItem(card.id, field, index, index + direction)} />
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
