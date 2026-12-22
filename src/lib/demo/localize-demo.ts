import type { EditorCard } from "@/components/editor/types";
import type { SupportedLocale } from "@/lib/localized-content";
import demoCopy from "@/lib/site/demo-copy.json";

const dictionary: Record<string, string[]> = demoCopy;
const SKIP_KEYS = new Set([
  "ssid",
  "password",
  "image",
  "src",
  "href",
  "link",
  "email",
  "phone",
  "id",
  "type",
  "icon",
  "videoUrl",
  "mapEmbedUrl",
  "lineUrl",
  "csvUrl",
  "imageSrc",
  "heroSrc",
  "leftSrc",
  "rightSrc",
  "pageSlug",
  "code",
  "updatedAt",
  "accentColor",
  "ctaUrl",
  "ctaBgColor",
  "ctaTextColor",
]);

export const LEGACY_DEMO_STORAGE_KEY = "editor2:demo-state:v2";

export function demoStorageKey(lang: SupportedLocale): string {
  return `editor2:demo-state:v3:${lang}`;
}

export function localizeDemoText(source: string, lang: SupportedLocale): string {
  if (lang === "ja" || !source) return source;
  const index = lang === "en" ? 0 : lang === "ko" ? 1 : lang === "zh-TW" ? 3 : 2;
  return dictionary[source]?.[index] ?? source;
}

export function localizeDemoValue<T>(value: T, lang: SupportedLocale, key?: string): T {
  if (lang === "ja") return value;
  if (typeof value === "string") {
    if (key && SKIP_KEYS.has(key)) return value;
    return localizeDemoText(value, lang) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => localizeDemoValue(item, lang)) as T;
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if ("ja" in record || "en" in record || "zh" in record || "zh-TW" in record || "ko" in record || "source" in record) {
      return value;
    }
    const next: Record<string, unknown> = {};
    for (const [childKey, childValue] of Object.entries(record)) {
      next[childKey] = localizeDemoValue(childValue, lang, childKey);
    }
    return next as T;
  }
  return value;
}

export function localizeDemoCards(cards: EditorCard[], lang: SupportedLocale): EditorCard[] {
  if (lang === "ja") return cards;
  return cards.map((card) => ({
    ...card,
    content: localizeDemoValue(card.content, lang),
  }));
}

export function readDemoStorage(lang: SupportedLocale): string | null {
  if (typeof window === "undefined") return null;
  const current = window.localStorage.getItem(demoStorageKey(lang));
  if (current) return current;
  if (lang === "ja") return window.localStorage.getItem(LEGACY_DEMO_STORAGE_KEY);
  return null;
}
