import copy from "@/lib/editor/card-default-copy.json";
import messages from "@/lib/site/messages.json";
import type { SupportedLocale } from "@/lib/localized-content";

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

const defaultCopy = copy as Record<string, { en?: string; ko?: string; zh?: string; "zh-TW"?: string }>;
const uiCopy = messages as Record<string, string[]>;
const localeIndex: Record<Exclude<SupportedLocale, "ja">, number> = { en: 0, ko: 1, zh: 2, "zh-TW": 3 };

const IMAGE_SUFFIX: Record<Exclude<SupportedLocale, "ja">, string> = {
  en: " image",
  ko: " 이미지",
  zh: "图片",
  "zh-TW": "圖片",
};

function translatePreviewString(value: string, lang: SupportedLocale): string {
  if (lang === "ja" || !value) return value;
  const fromDefaults = defaultCopy[value]?.[lang];
  if (fromDefaults) return fromDefaults;
  const fromUi = uiCopy[value]?.[localeIndex[lang]];
  if (fromUi) return fromUi;
  if (lang !== "ja" && value.endsWith("のイメージ")) {
    const prefix = value.slice(0, -"のイメージ".length);
    const translatedPrefix = translatePreviewString(prefix, lang);
    if (translatedPrefix !== prefix) return `${translatedPrefix}${IMAGE_SUFFIX[lang]}`;
  }
  return value;
}

/** Show marketplace template copy in the operator language without changing stored cards. */
export function localizeTemplatePreviewContent<T>(value: T, lang: SupportedLocale, key?: string): T {
  if (lang === "ja") return value;
  if (key && SKIP_KEYS.has(key)) return value;
  if (typeof value === "string") return translatePreviewString(value, lang) as T;
  if (Array.isArray(value)) return value.map((item) => localizeTemplatePreviewContent(item, lang)) as T;
  if (!value || typeof value !== "object") return value;
  const fields = value as Record<string, unknown>;
  if ("ja" in fields || "en" in fields || "ko" in fields || "zh" in fields || "zh-TW" in fields) {
    const current = fields[lang];
    if (typeof current === "string" && current.trim()) return value;
    const source = typeof fields.ja === "string" ? fields.ja : "";
    return { ...fields, [lang]: translatePreviewString(source, lang) } as T;
  }
  return Object.fromEntries(
    Object.entries(fields).map(([name, child]) => [name, localizeTemplatePreviewContent(child, lang, name)]),
  ) as T;
}
