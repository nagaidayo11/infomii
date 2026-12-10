"use client";

import { useId, useState, type ReactNode } from "react";
import { moveListItem } from "@/lib/editor/move-list-item";

const reorderButtonClass =
  "rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 min-h-[34px] min-w-[34px]";
const removeButtonClass =
  "rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 min-h-[34px]";

/** Track which multi-item section is open (one at a time). */
export function useCollapsibleItemIndex(itemCount: number) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(itemCount > 0 ? 0 : null);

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

  return { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded };
}

type CollapsibleItemSectionProps = {
  label: string;
  expanded: boolean;
  onToggle: () => void;
  index: number;
  count: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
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
  onRemove,
  removeLabel = "削除",
  children,
}: CollapsibleItemSectionProps) {
  const panelId = useId();
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/50">
      <div className="flex items-center gap-1.5 px-3 py-2">
        <button
          type="button"
          onClick={onMoveUp}
          disabled={index === 0}
          className={`${reorderButtonClass} disabled:opacity-40`}
          aria-label="上へ"
        >
          ↑
        </button>
        <button
          type="button"
          onClick={onMoveDown}
          disabled={index === count - 1}
          className={`${reorderButtonClass} disabled:opacity-40`}
          aria-label="下へ"
        >
          ↓
        </button>
        <button type="button" onClick={onRemove} className={removeButtonClass}>
          {removeLabel}
        </button>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls={panelId}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-left transition hover:bg-white/80"
        >
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">
            {label.trim() || "項目"}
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
          <div className="space-y-2 border-t border-slate-200 px-4 py-3">{children}</div>
        </div>
      </div>
    </div>
  );
}
