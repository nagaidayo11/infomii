"use client";

import { readEditorText } from "@/lib/localized-content";
import { useSiteLanguage, useSiteText } from "@/components/SiteLanguage";

import { useId, useState, type ReactNode } from "react";
import { moveListItem } from "@/lib/editor/move-list-item";

const removeButtonClass =
  "rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 min-h-[34px]";

/** Track which multi-item section is open (one at a time). */
export function useCollapsibleItemIndex(_itemCount: number) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  function expandLast(nextCount: number) {
    setExpandedIndex(nextCount > 0 ? nextCount - 1 : null);
  }

  function afterRemove(removedIndex: number, nextCount: number) {
    setExpandedIndex((cur) => {
      if (nextCount <= 0) return null;
      if (cur == null) return cur;
      if (cur === removedIndex) return null;
      if (cur > removedIndex) return cur - 1;
      return cur;
    });
  }

  function moveKeepingExpanded<T>(
    items: T[],
    index: number,
    dir: -1 | 1,
    setItems: (next: T[]) => void,
  ) {
    const next = moveListItem(items, index, dir);
    if (!next) return;
    setItems(next);
    setExpandedIndex(index + dir);
  }

  function reorderKeepingExpanded<T>(
    items: T[],
    from: number,
    to: number,
    setItems: (next: T[]) => void,
  ) {
    if (from === to || to < 0 || to >= items.length) return;
    const next = items.slice();
    const [row] = next.splice(from, 1);
    if (row === undefined) return;
    next.splice(to, 0, row);
    setItems(next);
    setExpandedIndex(null);
  }

  return {
    expandedIndex,
    setExpandedIndex,
    expandLast,
    afterRemove,
    moveKeepingExpanded,
    reorderKeepingExpanded,
  };
}

type CollapsibleItemSectionProps = {
  label: string;
  expanded: boolean;
  onToggle: () => void;
  index: number;
  count: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  /** Drop the row at a new index. Dragging the handle calls this once. */
  onReorder?: (toIndex: number) => void;
  onRemove: () => void;
  removeLabel?: string;
  children: ReactNode;
};

/**
 * Multi-item editor section: collapsed shows reorder / delete / label only.
 */
export function CollapsibleItemSection({
  label,
  expanded,
  onToggle,
  index,
  count,
  onMoveUp,
  onMoveDown,
  onReorder,
  onRemove,
  removeLabel = "削除",
  children,
}: CollapsibleItemSectionProps) {
  const tr = useSiteText();
  const displayLabel = readEditorText(label, useSiteLanguage()).trim();
  const panelId = useId();
  return (
    <div data-settings-item="" className="rounded-xl border border-slate-200 bg-slate-50/50">
      <div className="flex items-center gap-1.5 px-2 py-2">
        <button
          type="button"
          className="grid h-9 w-7 shrink-0 cursor-grab place-items-center rounded-md text-slate-400 hover:bg-white hover:text-slate-600 active:cursor-grabbing"
          aria-label={tr("並べ替え")}
          onKeyDown={(event) => {
            if (event.key === "ArrowUp") {
              event.preventDefault();
              onMoveUp();
            } else if (event.key === "ArrowDown") {
              event.preventDefault();
              onMoveDown();
            }
          }}
          onPointerDown={(event) => {
            if (event.button !== 0 || !onReorder) return;
            const handle = event.currentTarget;
            const row = handle.closest("[data-settings-item]");
            const list = row?.parentElement;
            if (!(row instanceof HTMLElement) || !list) return;
            event.preventDefault();
            handle.setPointerCapture(event.pointerId);
            const rows = Array.from(list.querySelectorAll<HTMLElement>(":scope > [data-settings-item]"));
            const origin = rows.indexOf(row);
            if (origin < 0) return;
            const rects = rows.map((item) => item.getBoundingClientRect());
            const startY = event.clientY;
            let target = origin;

            const shiftRows = (nextTarget: number) => {
              const height = rects[origin]?.height ?? 0;
              rows.forEach((item, itemIndex) => {
                if (itemIndex === origin) return;
                let shift = 0;
                if (origin < nextTarget && itemIndex > origin && itemIndex <= nextTarget) shift = -height;
                if (origin > nextTarget && itemIndex < origin && itemIndex >= nextTarget) shift = height;
                item.style.transform = shift ? `translateY(${shift}px)` : "";
              });
            };

            const move = (ev: PointerEvent) => {
              const dy = ev.clientY - startY;
              row.style.transform = `translateY(${dy}px)`;
              row.style.zIndex = "5";
              row.style.position = "relative";
              const center = (rects[origin]?.top ?? 0) + (rects[origin]?.height ?? 0) / 2 + dy;
              let next = origin;
              rects.forEach((rect, itemIndex) => {
                const mid = rect.top + rect.height / 2;
                if (itemIndex < origin && center < mid) next = Math.min(next, itemIndex);
                if (itemIndex > origin && center > mid) next = Math.max(next, itemIndex);
              });
              target = next;
              shiftRows(next);
            };
            const end = (ev: PointerEvent) => {
              if (handle.hasPointerCapture(ev.pointerId)) handle.releasePointerCapture(ev.pointerId);
              rows.forEach((item) => {
                item.style.transform = "";
                item.style.zIndex = "";
                item.style.position = "";
              });
              window.removeEventListener("pointermove", move);
              window.removeEventListener("pointerup", end);
              window.removeEventListener("pointercancel", end);
              if (target !== origin) onReorder(target);
            };
            window.addEventListener("pointermove", move);
            window.addEventListener("pointerup", end);
            window.addEventListener("pointercancel", end);
          }}
        >
          <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor" aria-hidden>
            <circle cx="3.5" cy="2.5" r="1.2" />
            <circle cx="8.5" cy="2.5" r="1.2" />
            <circle cx="3.5" cy="7" r="1.2" />
            <circle cx="8.5" cy="7" r="1.2" />
            <circle cx="3.5" cy="11.5" r="1.2" />
            <circle cx="8.5" cy="11.5" r="1.2" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls={panelId}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1 py-1.5 text-left transition hover:bg-white/80"
        >
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">
            {displayLabel ? tr(displayLabel) : tr("項目")}
          </span>
          <svg
            className={
              "h-4 w-4 shrink-0 text-slate-400 motion-safe:transition-transform " + (expanded ? "rotate-90" : "")
            }
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={2}
            aria-hidden
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
      <div
        id={panelId}
        className="editor-item-disclosure"
        data-expanded={expanded}
        inert={!expanded}
      >
        <div className="min-h-0 overflow-clip">
          <div className="space-y-2 border-t border-slate-200 px-4 py-3">
            {children}
            <div className="flex justify-end pt-1">
              <button type="button" onClick={onRemove} className={removeButtonClass}>
                {tr(removeLabel)}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
