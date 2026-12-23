"use client";

import { readEditorText } from "@/lib/localized-content";
import { useSiteLanguage, useSiteText } from "@/components/SiteLanguage";

import { type ReactNode } from "react";
import { NativeItemSectionToolbar } from "@/components/editor/NativeItemSectionToolbar";

type NativeCollapsibleItemSectionProps = {
  label: string;
  expanded: boolean;
  onToggle: () => void;
  index: number;
  count: number;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  children: ReactNode;
};

/**
 * Native multi-item editor section: collapsed shows ↑↓ / delete / label.
 * Expanded body holds the full fields (label input stays inside children).
 */
export function NativeCollapsibleItemSection({
  label,
  expanded,
  onToggle,
  index,
  count,
  onMove,
  onRemove,
  children,
}: NativeCollapsibleItemSectionProps) {
  const tr = useSiteText();
  const displayLabel = readEditorText(label, useSiteLanguage()).trim();
  return (
    <div className="border-b border-[var(--app-border)] last:border-b-0">
      <div className="flex items-center gap-2 px-3 py-2">
        <NativeItemSectionToolbar
          index={index}
          count={count}
          onMove={onMove}
          onRemove={onRemove}
        />
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-[var(--app-radius-md)] px-2 py-1.5 text-left transition hover:bg-[var(--app-surface-muted)]"
        >
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--app-text)]">
            {displayLabel ? tr(displayLabel) : tr("項目")}
          </span>
          <svg
            className={
              "h-4 w-4 shrink-0 text-[var(--app-text-muted)] opacity-60 transition-transform " +
              (expanded ? "rotate-90" : "")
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
      {expanded ? (
        <div className="space-y-3 border-t border-[var(--app-border)] bg-[var(--app-surface-muted)] px-4 py-3">
          {children}
        </div>
      ) : null}
    </div>
  );
}
