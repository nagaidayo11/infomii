import type { LocalizedString, SupportedLocale } from "@/lib/localized-content";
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

type DefaultCopy = { en: string; zh: string; ko: string };

const dictionary = copy as Record<string, DefaultCopy>;

function isLocalizedObject(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return "ja" in record || "en" in record || "zh" in record || "ko" in record || "source" in record;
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
