import type { SupportedLocale } from "@/lib/localized-content";
import copy from "./lp-copy.json";

const dictionary: Record<string, string[]> = copy;

export function lpText(lang: SupportedLocale) {
  const index = ["en", "ko", "zh", "zh-TW"].indexOf(lang);
  return (source: string) => (index < 0 ? source : dictionary[source]?.[index] ?? source);
}

export function localizeLp<T>(value: T, lang: SupportedLocale): T {
  if (lang === "ja") return value;
  const tr = lpText(lang);
  const walk = (item: unknown): unknown => {
    if (typeof item === "string") return tr(item);
    if (Array.isArray(item)) return item.map(walk);
    if (item && typeof item === "object") {
      return Object.fromEntries(Object.entries(item).map(([key, nested]) => [key, walk(nested)]));
    }
    return item;
  };
  return walk(value) as T;
}
