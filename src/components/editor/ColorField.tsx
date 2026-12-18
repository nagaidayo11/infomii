"use client";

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

export function ColorField({
  label,
  value,
  onChange,
  placeholder = "#0f172a",
  emptyLabel = "なし",
  fallback,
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
}) {
  const cards = useEditor2Store((s) => s.cards);
  const pickerChanged = useRef(false);
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<string[]>(() => readSavedColors());
  const fallbackHex = normalizeHexColor(fallback);
  const shown = value.trim() ? value : fallback || "";
  const pickerValue =
    normalizeHexColor(shown) ?? normalizeHexColor(placeholder) ?? fallbackHex ?? "#0f172a";
  const quick = [...saved];
  for (const color of collectPageColors(cards)) {
    if (quick.length >= 8) break;
    if (!quick.includes(color)) quick.push(color);
  }

  useEffect(() => subscribeSavedColors(setSaved), []);

  const apply = (next: string | undefined) => onChange(next);

  const keep = (next: string | undefined) => {
    apply(next);
    if (normalizeHexColor(next)) rememberColor(next);
    setOpen(false);
  };

  return (
    <div className="w-full">
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 text-xs text-slate-600">{label}</span>
        <input
          type="color"
          value={pickerValue}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            pickerChanged.current = true;
            apply(e.target.value);
          }}
          onBlur={(e) => {
            if (pickerChanged.current) {
              pickerChanged.current = false;
              if (normalizeHexColor(e.target.value)) rememberColor(e.target.value);
            }
            setOpen(false);
          }}
          className="h-7 w-7 shrink-0 cursor-pointer rounded-full border border-slate-200 bg-white p-0.5"
          aria-label={label}
        />
        <input
          type="text"
          value={shown}
          onFocus={() => setOpen(true)}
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
            setOpen(false);
          }}
          placeholder={fallback || emptyLabel}
          className="w-[6.75rem] rounded-md border border-slate-200 px-2 py-1 font-mono text-xs text-slate-700"
        />
        {value ? (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => apply(undefined)}
            className="shrink-0 text-[11px] text-slate-400 hover:text-slate-700"
          >
            戻す
          </button>
        ) : null}
      </div>
      {open && quick.length > 0 ? (
        <div className="mt-1.5 flex flex-wrap gap-1.5 pl-0">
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
        </div>
      ) : null}
    </div>
  );
}
