/**
 * カードの多言語対応。
 * フィールドは文字列のままか、言語キー付きオブジェクトで保存できる。
 *
 * Card content structure (canonical):
 * { ja: "...", en: "...", zh: "...", ko: "..." }
 *
 * Visitor language is detected automatically; fallback is always English (en).
 */

export const SUPPORTED_LOCALES = ["ja", "en", "zh", "ko", "zh-TW"] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

/** Canonical multilingual content: one key per supported language. */
export type LocalizedContent = {
  ja?: string;
  en?: string;
  zh?: string;
  "zh-TW"?: string;
  ko?: string;
  /** Language the editor last wrote. Missing means Japanese, for older pages. */
  source?: SupportedLocale;
};

export type LocalizedString = string | LocalizedContent;

export function contentSourceLocale(value: unknown): SupportedLocale {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const source = (value as LocalizedContent).source;
    if (source && SUPPORTED_LOCALES.includes(source)) return source;
  }
  return "ja";
}

/** Text the editor should show and later translate from. */
export function readEditorText(value: unknown, locale: SupportedLocale): string {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || Array.isArray(value)) return "";
  const localized = value as LocalizedContent;
  const direct = localized[locale];
  if (typeof direct === "string") return direct;
  const source = contentSourceLocale(localized);
  const sourceText = localized[source];
  if (typeof sourceText === "string" && sourceText.trim()) return sourceText;
  return getLocalizedContent(localized, locale);
}

/**
 * Write the editor language as the source text.
 * Changing that text drops the other languages so the next translation pass refills them.
 */
export function writeEditorSource(previous: unknown, text: string, locale: SupportedLocale): LocalizedString {
  if (locale === "ja") {
    if (!previous || typeof previous !== "object" || Array.isArray(previous)) {
      return previous === text ? (previous as string) : text;
    }
    const prev = previous as LocalizedContent;
    if (contentSourceLocale(prev) === "ja" && (prev.ja ?? "") === text) return prev;
    return { ja: text, source: "ja" };
  }
  if (previous && typeof previous === "object" && !Array.isArray(previous)) {
    const prev = previous as LocalizedContent;
    if (contentSourceLocale(prev) === locale && (prev[locale] ?? "") === text) return prev;
  }
  return { [locale]: text, source: locale };
}

/** @deprecated Use writeEditorSource with the editor language. */
export function writeEditorJapanese(previous: unknown, ja: string): LocalizedString {
  return writeEditorSource(previous, ja, "ja");
}

/** Fallback order when a value is missing: always prefer English, then ja, zh, ko. */
const FALLBACK_ORDER: SupportedLocale[] = ["en", "ja", "zh", "ko", "zh-TW"];

/**
 * 言語コードを正規化（例: "en-US" → "en"）。
 * 対応外の場合は null を返す。
 */
export function normalizeLocale(lang: string): SupportedLocale | null {
  const tag = lang.trim().replaceAll("_", "-").toLowerCase();
  if (/^zh-(?:hant|tw|hk|mo)(?:-|$)/.test(tag)) return "zh-TW";
  const code = tag.split("-")[0];
  if (SUPPORTED_LOCALES.includes(code as SupportedLocale)) {
    return code as SupportedLocale;
  }
  return null;
}

/**
 * Detect visitor locale from Accept-Language header (server-side).
 * Returns supported locale or "en" as fallback.
 */
export function getVisitorLocaleFromHeader(header: string | null): SupportedLocale {
  const first = header?.split(",").map(entry => {
    const [tag, quality] = entry.trim().split(/\s*;\s*q=/i);
    return { tag, weight: Number(quality ?? 1) };
  }).filter(({ weight }) => weight > 0 && weight <= 1)
    .sort((a, b) => b.weight - a.weight)[0];
  return normalizeLocale(first?.tag ?? "") ?? "en";
}

function readLocaleRaw(value: LocalizedContent, locale: SupportedLocale): string | undefined {
  if (!Object.prototype.hasOwnProperty.call(value, locale)) return undefined;
  const v = value[locale];
  if (v == null) return undefined;
  if (typeof v === "string") return v;
  if (typeof v === "number") return String(v);
  return undefined;
}

/**
 * Get display string for a locale.
 * If the requested locale key exists (even empty), use it — do not fill with another language.
 * Fallback order only when that key is missing: en → ja → zh → ko.
 * - String: return as-is (backward compatible).
 */
export function getLocalizedContent(
  value: LocalizedString | undefined | null,
  locale: string
): string {
  if (value == null) return "";
  if (typeof value === "string") return value;

  const preferred = normalizeLocale(locale);
  if (preferred) {
    const raw = readLocaleRaw(value, preferred);
    if (raw !== undefined) return raw;
  }

  const keys = preferred
    ? FALLBACK_ORDER.filter((k) => k !== preferred)
    : [...FALLBACK_ORDER];

  for (const key of keys) {
    const v = value[key];
    if (v == null) continue;
    if (typeof v === "string" && v.trim() !== "") return v;
    if (typeof v === "number" && String(v).trim() !== "") return String(v);
    /* 誤ってオブジェクトが入った場合は String() せずスキップ（[object Object] を防ぐ） */
  }
  return "";
}

export function hasDisplayText(value: unknown): boolean {
  return typeof value === "string" && value.trim() !== "";
}

/** Hex stored as a plain string or a translated { ja, en, zh, ko } object. */
export function readStoredColor(value: unknown, fallback = ""): string {
  const plain = localizedFieldToPlain(value, "ja").trim();
  const match = plain.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/);
  if (!match) return fallback;
  const body = match[1];
  if (body.length === 3) {
    return `#${body[0]}${body[0]}${body[1]}${body[1]}${body[2]}${body[2]}`.toLowerCase();
  }
  return `#${body.slice(0, 6)}`.toLowerCase();
}

/** 編集・移行用: 文字列 / 多言語オブジェクトからプレーン文字列を取り出す（オブジェクトの String() は使わない） */
export function localizedFieldToPlain(value: unknown, locale = "ja"): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (typeof value === "object" && !Array.isArray(value)) {
    return getLocalizedContent(value as LocalizedString, locale);
  }
  return "";
}

const OBJECT_JOIN_GARBAGE = /\[object Object\]/;

/** 移行ミスで body が壊れたときの検出 */
export function isObjectJoinGarbageText(value: unknown): boolean {
  const plain = localizedFieldToPlain(value, "ja");
  return plain.length > 0 && OBJECT_JOIN_GARBAGE.test(plain);
}
