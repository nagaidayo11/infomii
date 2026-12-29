"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { useEffect, useRef, useState } from "react";
import { useEditor2Store } from "@/components/editor/store";
import {
  normalizeHexColor,
  readSavedColors,
  rememberColor,
  subscribeSavedColors,
} from "@/lib/editor/saved-colors";

function collectPageColors(cards: Array<{ style?: unknown; content?: unknown }>): string[] {
  const colors: string[] = [];
  const push = (raw: unknown) => {
    if (typeof raw !== "string") return;
    const hex = normalizeHexColor(raw);
    if (hex && !colors.includes(hex)) colors.push(hex);
  };
  for (const card of cards) {
    const style = card.style as Record<string, unknown> | undefined;
    const content = card.content as Record<string, unknown> | undefined;
    push(style?.textColor);
    push(style?.titleColor);
    push(style?.titleGradientTo);
    push(content?.color);
    push(content?.gradientTo);
    push(content?.accentColor);
  }
  return colors;
}

export const DEFAULT_BODY_COLOR = "#475569";
export const DEFAULT_TITLE_COLOR = "#1e293b";
export const DEFAULT_BOX_COLOR = "#f8fafc";
const PINNED_COLORS = [DEFAULT_TITLE_COLOR, DEFAULT_BODY_COLOR, DEFAULT_BOX_COLOR];

export function ColorField({
  label,
  value,
  onChange,
  placeholder = "#0f172a",
  emptyLabel = "なし",
  fallback,
  compact = false,
}: {
  label: string;
  value: string;
  onChange: (next: string | undefined) => void;
  placeholder?: string;
  /** Text shown in the hex field when no custom color is set. */
  emptyLabel?: string;
  /** Always-visible default hex. The field shows this code until a custom color is stored. */
  fallback?: string;
  hint?: string;
  compact?: boolean;
}) {
  const tr = useSiteText();
  const cards = useEditor2Store((s) => s.cards);
  const field = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const pickerChanged = useRef(false);
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<string[]>(() => readSavedColors());
  const fallbackHex = normalizeHexColor(fallback);
  const shown = value.trim() ? value : fallback || "";
  const pickerValue =
    normalizeHexColor(shown) ?? normalizeHexColor(placeholder) ?? fallbackHex ?? "#0f172a";
  const quick = [...new Set([...PINNED_COLORS, ...saved])];
  for (const color of collectPageColors(cards)) {
    if (quick.length >= PINNED_COLORS.length + 8) break;
    if (!quick.includes(color)) quick.push(color);
  }

  useEffect(() => subscribeSavedColors(setSaved), []);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (!field.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);

  const apply = (next: string | undefined) => onChange(next);

  const keep = (next: string | undefined) => {
    apply(next);
    if (normalizeHexColor(next)) rememberColor(next);
    setOpen(false);
  };

  return (
    <div
      ref={field}
      className="relative w-full"
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 text-xs text-slate-600">{label}</span>
        <button
          ref={trigger}
          type="button"
          aria-label={tr("{label}のパレット").replace("{label}", label)}
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className={compact ? "app-circle border border-slate-200 p-0.5" : "h-7 w-7 shrink-0 rounded-full border border-slate-200 p-0.5"}
          style={compact ? { width: 36, height: 36, minWidth: 36, minHeight: 36, maxWidth: 36, maxHeight: 36 } : undefined}
        >
          <span className="block size-full rounded-full" style={{ backgroundColor: pickerValue }} />
        </button>
        <input
          ref={picker}
          tabIndex={-1}
          type="color"
          value={pickerValue}
          onChange={(e) => {
            pickerChanged.current = true;
            apply(e.target.value);
          }}
          onBlur={(e) => {
            if (pickerChanged.current) {
              pickerChanged.current = false;
              if (normalizeHexColor(e.target.value)) rememberColor(e.target.value);
            }
          }}
          className="pointer-events-none absolute bottom-0 left-0 h-px w-px opacity-0"
          aria-label={tr(label)}
        />
        <input
          type="text"
          aria-label={tr("{label}のカラーコード").replace("{label}", label)}
          value={shown}
          onChange={(e) => {
            const next = e.target.value.trim();
            const normalized = normalizeHexColor(next);
            if (!next || (fallbackHex && normalized === fallbackHex)) apply(undefined);
            else apply(e.target.value);
          }}
          onBlur={(e) => {
            const next = e.target.value.trim();
            const normalized = normalizeHexColor(next);
            if (!next || (fallbackHex && normalized === fallbackHex)) {
              if (value) apply(undefined);
            } else if (normalized) {
              rememberColor(next);
            }
          }}
          placeholder={fallback || tr(emptyLabel)}
          className="w-[6.75rem] rounded-md border border-slate-200 px-2 py-1 font-mono text-xs text-slate-700"
          style={compact ? { width: "5.5rem", minHeight: 36 } : undefined}
        />
        {value ? (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => apply(undefined)}
            className="shrink-0 text-[11px] text-slate-400 hover:text-slate-700"
          >
            {tr("戻す")}
          </button>
        ) : null}
      </div>
      {open ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {quick.map((color) => (
            <button
              key={color}
              type="button"
              title={color}
              aria-label={color}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => keep(color)}
              className="h-5 w-5 rounded-full border border-slate-200"
              style={{ background: color }}
            />
          ))}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              picker.current?.focus({ preventScroll: true });
              picker.current?.click();
            }}
            className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
          >
            {tr("その他の色")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
