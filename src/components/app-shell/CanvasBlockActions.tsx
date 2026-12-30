"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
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

function SortableItem({ index, label, time }: { index: number; label: string; time: string }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: index });
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 1 : undefined }}
      className="relative border-b border-emerald-50 bg-white last:border-0">
      <div className="flex min-h-11 items-center gap-2 px-1 text-sm text-emerald-950">
        {time ? <span className="shrink-0 font-semibold tabular-nums text-emerald-700">{time}</span> : null}
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <button type="button" {...attributes} {...listeners} aria-label={label}
          className="grid size-11 shrink-0 touch-none cursor-grab place-items-center rounded-lg text-lg text-emerald-700 active:cursor-grabbing">
          <span aria-hidden>⠿</span>
        </button>
      </div>
    </li>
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
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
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
        {expanded && items ? null : <MoveButtons canUp={canUp} canDown={canDown} onMove={onMove} />}
      </div>
      {expanded && items && field ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => {
          if (over && active.id !== over.id) moveItem(card.id, field, Number(active.id), Number(over.id));
        }}>
          <SortableContext items={items.map((_, index) => index)} strategy={verticalListSortingStrategy}>
            <ol className="mt-1 max-h-[min(36dvh,16rem)] overflow-y-auto overscroll-contain rounded-xl bg-white px-2">
              {items.map((item, index) => (
                <SortableItem key={index} index={index}
                  label={itemLabel(item, locale) || `${tr("項目")} ${index + 1}`}
                  time={card.type === "dayTimeline" && typeof item?.time === "string" ? item.time : ""} />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      ) : null}
    </div>
  );
}
