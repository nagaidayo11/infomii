/**
 * カードの多言語対応。
 * フィールドは文字列のままか、言語キー付きオブジェクトで保存できる。
 *
 * Card content structure (canonical):
 * { ja: "...", en: "...", zh: "...", ko: "..." }
 *
 * Visitor language is detected automatically; fallback is always English (en).
 */

export const SUPPORTED_LOCALES = ["ja", "en", "zh", "ko"] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

/** Canonical multilingual content: one key per supported language. */
export type LocalizedContent = {
  ja?: string;
  en?: string;
  zh?: string;
  ko?: string;
};

export type LocalizedString = string | LocalizedContent;

/** Changed source text must be picked up by the next preview/publish translation pass. */
export function writeEditorJapanese(previous: unknown, ja: string): LocalizedString {
  if (!previous || typeof previous !== "object" || Array.isArray(previous)) return ja;
  if (!SUPPORTED_LOCALES.some(locale => locale in previous)) return ja;
  return (previous as LocalizedContent).ja === ja ? previous as LocalizedContent : { ja };
}

/** Fallback order when a value is missing: always prefer English, then ja, zh, ko. */
const FALLBACK_ORDER: SupportedLocale[] = ["en", "ja", "zh", "ko"];

/**
 * 言語コードを正規化（例: "en-US" → "en"）。
 * 対応外の場合は null を返す。
 */
export function normalizeLocale(lang: string): SupportedLocale | null {
  const code = lang.split("-")[0].toLowerCase();
  if (SUPPORTED_LOCALES.includes(code as SupportedLocale)) {
    return code as SupportedLocale;
  }
  return null;
}

/**
 * Detect visitor locale from Accept-Language header (server-side).
 * Returns supported locale or "en" as fallback.
 */
export function getVisitorLocaleFromHeader(acceptLanguage: string | null): SupportedLocale {
  if (!acceptLanguage || typeof acceptLanguage !== "string") return "en";
  const parts = acceptLanguage.split(",").map((p) => p.split(";")[0].trim());
  for (const part of parts) {
    const normalized = normalizeLocale(part);
    if (normalized) return normalized;
  }
  return "en";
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
