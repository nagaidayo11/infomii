"use client";

import { useSiteText } from "@/components/SiteLanguage";
import type { CSSProperties, ReactNode } from "react";

export type StyleChoiceOption = {
  value: string;
  /** Visible text when no icon */
  label?: string;
  ariaLabel: string;
  title?: string;
  icon?: ReactNode;
  /** Optional inline style for the label (e.g. font-weight samples) */
  labelStyle?: CSSProperties;
};

type StyleChoiceBarProps = {
  options: readonly StyleChoiceOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  className?: string;
};

/**
 * Always-visible choice chips for fine style controls (align / line-height).
 * Prefer over `<select>` when options are few and should be glanceable.
 */
export function StyleChoiceBar({
  options,
  value,
  onChange,
  ariaLabel,
  className = "",
}: StyleChoiceBarProps) {
  const tr = useSiteText();
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel && tr(ariaLabel)}
      className={"flex flex-wrap gap-1 " + className}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value || "__default"}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={tr(opt.ariaLabel)}
            title={tr(opt.title ?? opt.ariaLabel)}
            onClick={() => onChange(opt.value)}
            className={
              "inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-md border px-2 text-xs transition " +
              (active
                ? "border-slate-800 bg-slate-800 font-medium text-white"
                : "border-slate-200 bg-white font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50")
            }
          >
            {opt.icon ? (
              <span className="inline-flex items-center justify-center" aria-hidden>
                {opt.icon}
              </span>
            ) : (
              <span style={opt.labelStyle}>{opt.label && tr(opt.label)}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

type StyleStepSliderProps = {
  options: readonly StyleChoiceOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  className?: string;
  /** Show every step label under the track (best for ≤4 steps). */
  showAllLabels?: boolean;
};

/**
 * Discrete horizontal slider for ordered style steps (font size / weight).
 * When `value` is missing, the thumb rests on the option with empty value (標準).
 * The active label sits above the thumb so it doesn't look offset from the stop.
 */
export function StyleStepSlider({
  options,
  value,
  onChange,
  ariaLabel,
  className = "",
  showAllLabels = false,
}: StyleStepSliderProps) {
  const tr = useSiteText();
  // Prefer explicit 標準 stop; fall back to empty-value stop, then first.
  const standardIdx = options.findIndex((o) => o.label === "標準");
  const emptyIdx = options.findIndex((o) => o.value === "");
  const defaultIdx = standardIdx >= 0 ? standardIdx : emptyIdx >= 0 ? emptyIdx : 0;
  const foundIdx = options.findIndex((o) => o.value === value);
  const idx = foundIdx >= 0 ? foundIdx : defaultIdx;
  const current = options[idx];
  const max = Math.max(0, options.length - 1);
  const thumbPct = max === 0 ? 0 : (idx / max) * 100;
  // Keep the active label horizontal at both ends (avoid vertical stacking when clipped).
  const labelTransform =
    thumbPct <= 0 ? "translateX(0)" : thumbPct >= 100 ? "translateX(-100%)" : "translateX(-50%)";

  return (
    <div className={"w-full " + className}>
      <div className="relative mb-1 h-4 overflow-visible">
        <span
          className="pointer-events-none absolute top-0 whitespace-nowrap text-[11px] font-semibold text-slate-700"
          style={{
            left: `${thumbPct}%`,
            transform: labelTransform,
          }}
        >
          {tr(current?.label ?? current?.title ?? "")}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={max}
        step={1}
        value={idx}
        aria-label={ariaLabel && tr(ariaLabel)}
        aria-valuetext={tr(current?.ariaLabel ?? current?.label ?? "")}
        onChange={(e) => {
          const next = options[Number(e.target.value)];
          if (next) onChange(next.value);
        }}
        className="style-step-slider w-full cursor-pointer"
      />
      {!showAllLabels ? (
        <div className="mt-0.5 flex justify-between px-0.5 text-[10px] text-slate-400">
          <span>{options[0]?.label && tr(options[0]?.label)}</span>
          <span>{options[max]?.label && tr(options[max]?.label)}</span>
        </div>
      ) : (
        <div className="mt-1 flex justify-between gap-1 px-0.5">
          {options.map((opt, i) => (
            <button
              key={opt.value || "__default"}
              type="button"
              onClick={() => onChange(opt.value)}
              className={
                "min-w-0 flex-1 whitespace-nowrap text-center text-[10px] transition " +
                (i === idx ? "font-semibold text-slate-800" : "text-slate-400 hover:text-slate-600")
              }
              aria-label={tr(opt.ariaLabel)}
            >
              {opt.label && tr(opt.label)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AlignLines({
  align,
  className = "h-4 w-4",
}: {
  align: "left" | "center";
  className?: string;
}) {
  const widths = [10, 7, 10, 6];
  const xFor = (w: number) => (align === "left" ? 3 : (16 - w) / 2);
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" aria-hidden>
      {widths.map((w, i) => (
        <rect
          key={i}
          x={xFor(w)}
          y={3 + i * 2.75}
          width={w}
          height="1.25"
          rx="0.5"
          fill="currentColor"
        />
      ))}
    </svg>
  );
}

/** Left / center only — no default/auto chip. */
export const TEXT_ALIGN_CHOICES: StyleChoiceOption[] = [
  {
    value: "left",
    ariaLabel: "左寄せ",
    title: "左寄せ",
    icon: <AlignLines align="left" />,
  },
  {
    value: "center",
    ariaLabel: "中央寄せ",
    title: "中央寄せ",
    icon: <AlignLines align="center" />,
  },
];

/** Map stored align onto editor choices (unset / legacy `right` → left). */
export function normalizeTextAlignChoice(value: unknown): string {
  if (value === "center") return "center";
  return "left";
}

/**
 * Title size — strictly ascending px.
 * 標準 is the 16px stop (not an out-of-order “unset” slot).
 * Unset/legacy values display at 標準; left = smaller, right = larger.
 */
export const FONT_SIZE_CHOICES: StyleChoiceOption[] = [
  { value: "xs", label: "12", ariaLabel: "12px", title: "12px" },
  { value: "sm", label: "14", ariaLabel: "14px", title: "14px" },
  { value: "base", label: "標準", ariaLabel: "フォントサイズ：標準（16px）", title: "標準 16px" },
  { value: "lg", label: "18", ariaLabel: "18px", title: "18px" },
  { value: "xl", label: "20", ariaLabel: "20px", title: "20px" },
  { value: "2xl", label: "24", ariaLabel: "24px", title: "24px" },
];

/**
 * Body / subtext size — strictly ascending px.
 * 標準 is the 14px stop. Left = smaller, right = larger.
 */
export const FONT_SIZE_BODY_CHOICES: StyleChoiceOption[] = [
  { value: "xs", label: "12", ariaLabel: "12px", title: "12px" },
  { value: "sm", label: "標準", ariaLabel: "フォントサイズ：標準（14px）", title: "標準 14px" },
  { value: "base", label: "16", ariaLabel: "16px", title: "16px" },
  { value: "lg", label: "18", ariaLabel: "18px", title: "18px" },
  { value: "xl", label: "20", ariaLabel: "20px", title: "20px" },
  { value: "2xl", label: "24", ariaLabel: "24px", title: "24px" },
];

/** @deprecated Use FONT_SIZE_CHOICES */
export const FONT_SIZE_DEFAULT_CHOICES = FONT_SIZE_CHOICES;
/** @deprecated Use FONT_SIZE_CHOICES */
export const FONT_SIZE_AUTO_CHOICES = FONT_SIZE_CHOICES;

/**
 * Title weight — always ascending: 細字(400) → 標準(700) → 太字(900).
 * 太字 also gets a light embolden stroke so it stays visible on 2-face JP fonts.
 */
export const FONT_WEIGHT_TITLE_CHOICES: StyleChoiceOption[] = [
  {
    value: "normal",
    label: "細字",
    ariaLabel: "ウェイト：細字",
    title: "細字",
    labelStyle: { fontWeight: 400 },
  },
  {
    value: "medium",
    label: "標準",
    ariaLabel: "ウェイト：標準",
    title: "標準",
    labelStyle: { fontWeight: 700 },
  },
  {
    value: "bold",
    label: "太字",
    ariaLabel: "ウェイト：太字",
    title: "太字",
    labelStyle: { fontWeight: 900 },
  },
];

/**
 * Subtext weight — 細字 uses optical thin (opacity), not weight 300
 * (JP UI fonts usually only ship Regular/Bold).
 */
export const FONT_WEIGHT_BODY_CHOICES: StyleChoiceOption[] = [
  {
    value: "light",
    label: "細字",
    ariaLabel: "ウェイト：細字",
    title: "細字",
    labelStyle: { fontWeight: 400, opacity: 0.55 },
  },
  {
    value: "normal",
    label: "標準",
    ariaLabel: "ウェイト：標準",
    title: "標準",
    labelStyle: { fontWeight: 400 },
  },
  {
    value: "medium",
    label: "太字",
    ariaLabel: "ウェイト：太字",
    title: "太字",
    labelStyle: { fontWeight: 700 },
  },
];

/** @deprecated Use FONT_WEIGHT_TITLE_CHOICES */
export const FONT_WEIGHT_CHOICES = FONT_WEIGHT_TITLE_CHOICES;
/** @deprecated Use FONT_WEIGHT_TITLE_CHOICES */
export const FONT_WEIGHT_DEFAULT_CHOICES = FONT_WEIGHT_TITLE_CHOICES;
/** @deprecated Use FONT_WEIGHT_BODY_CHOICES */
export const FONT_WEIGHT_AUTO_CHOICES = FONT_WEIGHT_BODY_CHOICES;

/**
 * Map stored title size onto ascending slider steps.
 * Unset / unknown → 標準 (16px).
 */
export function normalizeFontSizeChoice(value: unknown): string {
  if (
    value === "xs" ||
    value === "sm" ||
    value === "base" ||
    value === "lg" ||
    value === "xl" ||
    value === "2xl"
  ) {
    return value;
  }
  return "base";
}

/**
 * Map stored body / subtext size onto ascending slider steps.
 * Unset / unknown → 標準 (14px).
 */
export function normalizeBodyFontSizeChoice(value: unknown): string {
  if (
    value === "xs" ||
    value === "sm" ||
    value === "base" ||
    value === "lg" ||
    value === "xl" ||
    value === "2xl"
  ) {
    return value;
  }
  return "sm";
}

/** Map stored title weight onto title slider steps (default 標準). */
export function normalizeFontWeightChoice(value: unknown): string {
  if (value === "normal" || value === "medium" || value === "bold") return value;
  if (value === "light") return "normal";
  if (value === "semibold") return "bold";
  return "medium";
}

/** Map stored body / subtext weight onto body slider steps (default 標準). */
export function normalizeBodyFontWeightChoice(value: unknown): string {
  if (value === "light" || value === "normal" || value === "medium") return value;
  if (value === "bold" || value === "semibold") return "medium";
  return "normal";
}

export const LINE_HEIGHT_CHOICES: StyleChoiceOption[] = [
  { value: "1.3", label: "狭", ariaLabel: "行間：狭め", title: "狭め" },
  { value: "", label: "標準", ariaLabel: "行間：標準", title: "標準" },
  { value: "1.7", label: "広", ariaLabel: "行間：広め", title: "広め" },
  { value: "2", label: "最広", ariaLabel: "行間：広い", title: "広い" },
];

/** Coerce stored line-height (number or string) for StyleChoiceBar matching. */
export function normalizeLineHeightChoice(value: unknown): string {
  if (value == null || value === "" || value === 1.5 || value === "1.5") return "";
  return String(value);
}