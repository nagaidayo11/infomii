import { contentSourceLocale, getLocalizedContent, type LocalizedString, type SupportedLocale } from "@/lib/localized-content";
import copy from "@/lib/editor/card-default-copy.json";

const SKIP_KEYS = new Set([
  "ssid",
  "password",
  "href",
  "link",
  "linkUrl",
  "src",
  "image",
  "videoUrl",
  "mapEmbedUrl",
  "pageSlug",
  "icon",
  "variant",
  "style",
  "color",
  "accent",
  "accentColor",
  "textColor",
  "titleColor",
  "titleGradientTo",
  "gradientTo",
  "backgroundColor",
  "iconSize",
  "styleVariant",
  "tileShadowStrength",
  "circleIconShadowStrength",
  "columns",
  "linkType",
  "widthMode",
  "imageWidthMode",
  "imageSrc",
  "height",
  "cornerStyle",
  "overlayAlign",
  "transitionType",
  "framing",
  "objectFit",
  "objectPosition",
  "level",
  "updatedAt",
  "updatedBy",
  "source",
  "timezone",
  "heroSrc",
  "leftSrc",
  "rightSrc",
  "ctaUrl",
  "ctaBgColor",
  "ctaTextColor",
  "code",
  "email",
  "phone",
  "id",
  "type",
]);

type DefaultCopy = { en: string; zh: string; "zh-TW": string; ko: string };

const dictionary = copy as Record<string, DefaultCopy>;

function isLocalizedObject(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return "ja" in record || "en" in record || "zh" in record || "zh-TW" in record || "ko" in record || "source" in record;
}

function localizeString(value: string, lang: SupportedLocale): unknown {
  if (lang === "ja" || !value) return value;
  const row = dictionary[value];
  if (!row) return value;
  const translated = row[lang];
  if (!translated) return value;
  return { ja: value, [lang]: translated, source: lang };
}

/** Convert Japanese default block copy into the editor language. */
export function localizeCardDefaults<T>(value: T, lang: SupportedLocale, key?: string): T {
  if (lang === "ja") return value;
  if (key && SKIP_KEYS.has(key)) return value;
  if (typeof value === "string") return localizeString(value, lang) as T;
  if (Array.isArray(value)) {
    return value.map((item) => localizeCardDefaults(item, lang)) as T;
  }
  if (value && typeof value === "object") {
    if (isLocalizedObject(value)) return value;
    const next: Record<string, unknown> = {};
    for (const [childKey, childValue] of Object.entries(value as Record<string, unknown>)) {
      next[childKey] = localizeCardDefaults(childValue, lang, childKey);
    }
    return next as T;
  }
  return value;
}

export function editorDefaultLabel(lang: SupportedLocale, japanese: string): LocalizedString {
  return localizeString(japanese, lang) as LocalizedString;
}

// Older cards contain either plain Japanese or just Japanese and the creation language.
// Only use a dictionary entry if the source still matches the original default.
function displayDefault(value: string, lang: SupportedLocale): string {
  return lang === "ja" ? value : dictionary[value]?.[lang] ?? value;
}

export function editorDisplayContent<T>(value: T, lang: SupportedLocale, key?: string): T {
  if (key && SKIP_KEYS.has(key)) return value;
  if (typeof value === "string") return displayDefault(value, lang) as T;
  if (Array.isArray(value)) return value.map(item => editorDisplayContent(item, lang)) as T;
  if (!value || typeof value !== "object") return value;
  const fields = value as Record<string, unknown>;
  if ("ja" in fields || "en" in fields || "ko" in fields || "zh" in fields || "zh-TW" in fields) {
    if (typeof fields[lang] === "string") return value;
    const source = contentSourceLocale(fields);
    const original = fields[source];
    const ja = fields.ja;
    if (typeof ja === "string" && dictionary[ja] && (source === "ja" || dictionary[ja]?.[source] === original)) {
      return { ...fields, [lang]: displayDefault(ja, lang) } as T;
    }
    return typeof original === "string" && original.trim() ? { ...fields, [lang]: original } as T : value;
  }
  return Object.fromEntries(Object.entries(fields).map(([name, child]) =>
    [name, editorDisplayContent(child, lang, name)]
  )) as T;
}

// Inline editors often send the entire rendered card back, including resolved strings.
// Keep the original multilingual data for fields the user did not change.
export function preserveEditorTranslations(
  previous: unknown,
  next: unknown,
  lang: SupportedLocale,
  key?: string,
): unknown {
  if (previous === next || previous == null || (key && SKIP_KEYS.has(key))) return next;
  if (typeof previous === "string") {
    return next === displayDefault(previous, lang) ? previous : next;
  }
  if (Array.isArray(previous)) {
    if (!Array.isArray(next) || previous.length !== next.length) return next;
    return next.map((item, index) => preserveEditorTranslations(previous[index], item, lang));
  }
  if (typeof previous !== "object") return next;
  const fields = previous as Record<string, unknown>;
  if ("ja" in fields || "en" in fields || "ko" in fields || "zh" in fields || "zh-TW" in fields) {
    const display = editorDisplayContent(fields, lang);
    if (typeof next === "string") {
      return next === getLocalizedContent(display, lang) ? previous : next;
    }
    return JSON.stringify(next) === JSON.stringify(display) ? previous : next;
  }
  if (!next || typeof next !== "object" || Array.isArray(next)) return next;
  return Object.fromEntries(Object.entries(next).map(([name, child]) =>
    [name, preserveEditorTranslations(fields[name], child, lang, name)]
  ));
}
