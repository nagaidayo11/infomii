/**
 * Batch-translate card content from each field's editor language into the other locales.
 * Used on publish / preview for Business plan (not on every keystroke).
 */

import {
  contentSourceLocale,
  getLocalizedContent,
  SUPPORTED_LOCALES,
  type LocalizedString,
  type SupportedLocale,
} from "@/lib/localized-content";
import type { EditorCard } from "@/components/editor/types";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";
import {
  guestShellLabelNeedsTranslation,
  guestShellLabelSource,
  withGuestShellLabelTranslation,
  type GuestShellConfig,
} from "@/lib/guest-shell";

const NON_TRANSLATABLE_KEYS = new Set([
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
  "ssid",
  "password",
  "level",
  "updatedAt",
  "updatedBy",
  "source",
]);

type TranslationTarget = { text: string; source: SupportedLocale };
type LocaleBundle = Record<SupportedLocale, string>;

function targetKey(target: TranslationTarget): string {
  return `${target.source}\n${target.text}`;
}

function sourceTextOf(value: unknown): TranslationTarget | null {
  if (typeof value === "string") {
    const text = value.trim();
    if (!text || /^https?:\/\//i.test(text) || /^#[0-9a-f]{3,8}$/i.test(text) || text.length < 2) return null;
    return { text, source: "ja" };
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const localized = value as Record<string, unknown>;
  if (!("ja" in localized || "en" in localized || "zh" in localized || "zh-TW" in localized || "ko" in localized || "source" in localized)) {
    return null;
  }
  const source = contentSourceLocale(localized);
  const text = getLocalizedContent(localized as LocalizedString, source).trim()
    || (typeof localized[source] === "string" ? String(localized[source]).trim() : "");
  if (!text || text.length < 2 || /^https?:\/\//i.test(text) || /^#[0-9a-f]{3,8}$/i.test(text)) return null;
  return { text, source };
}

function missingLocales(value: unknown, source: SupportedLocale, onlyMissingLocales: boolean): boolean {
  if (!onlyMissingLocales) return true;
  if (typeof value === "string") return source === "ja";
  if (!value || typeof value !== "object" || Array.isArray(value)) return true;
  const localized = value as Record<string, unknown>;
  return SUPPORTED_LOCALES.some((locale) => {
    if (locale === source) return false;
    const val = localized[locale];
    return typeof val !== "string" || val.trim().length === 0;
  });
}

function collectTargets(
  value: unknown,
  key: string | undefined,
  out: Map<string, TranslationTarget>,
  onlyMissingLocales: boolean,
): void {
  if (key && NON_TRANSLATABLE_KEYS.has(key)) return;
  const direct = sourceTextOf(value);
  if (direct) {
    if (missingLocales(value, direct.source, onlyMissingLocales)) out.set(targetKey(direct), direct);
    return;
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [childKey, childValue] of Object.entries(value as Record<string, unknown>)) {
      collectTargets(childValue, childKey, out, onlyMissingLocales);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectTargets(item, key, out, onlyMissingLocales);
  }
}

async function translateBatch(
  targets: TranslationTarget[],
  cache: Map<string, LocaleBundle>,
): Promise<void> {
  if (targets.length === 0) return;
  const CHUNK = 80;
  for (let start = 0; start < targets.length; start += CHUNK) {
    const slice = targets.slice(start, start + CHUNK);
    const supabase = getBrowserSupabaseClient();
    const token = (await supabase?.auth.getSession())?.data.session?.access_token;
    const res = await fetch("/api/ai/translate-content", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ items: slice }),
    });
    if (!res.ok) throw new Error("batch translate failed");
    const data = (await res.json()) as {
      items?: Array<{ i: number; ja?: string; en?: string; zh?: string; "zh-TW"?: string; ko?: string }>;
    };
    for (const item of Array.isArray(data.items) ? data.items : []) {
      const source = slice[item.i];
      if (!source) continue;
      const bundle = {
        ja: typeof item.ja === "string" ? item.ja : "",
        en: typeof item.en === "string" ? item.en : "",
        "zh-TW": item["zh-TW"] ?? "",
        zh: typeof item.zh === "string" ? item.zh : "",
        ko: typeof item.ko === "string" ? item.ko : "",
      };
      bundle[source.source] = source.text;
      if (SUPPORTED_LOCALES.every((locale) => bundle[locale].trim())) {
        cache.set(targetKey(source), bundle);
      }
    }
  }
}

function applyTranslations(
  value: unknown,
  key: string | undefined,
  cache: Map<string, LocaleBundle>,
): { value: unknown; count: number } {
  if (key && NON_TRANSLATABLE_KEYS.has(key)) return { value, count: 0 };
  const direct = sourceTextOf(value);
  if (direct) {
    const translated = cache.get(targetKey(direct));
    if (!translated) return { value, count: 0 };
    if (!missingLocales(value, direct.source, true)) return { value, count: 0 };
    const next: Record<string, unknown> = typeof value === "string"
      ? { [direct.source]: value }
      : { ...(value as Record<string, unknown>) };
    for (const locale of SUPPORTED_LOCALES) {
      const existing = next[locale];
      if (typeof existing !== "string" || !existing.trim()) next[locale] = translated[locale];
    }
    next.source = direct.source;
    return { value: next, count: 1 };
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const next: Record<string, unknown> = {};
    let total = 0;
    for (const [childKey, childValue] of Object.entries(value as Record<string, unknown>)) {
      const result = applyTranslations(childValue, childKey, cache);
      next[childKey] = result.value;
      total += result.count;
    }
    return { value: next, count: total };
  }
  if (Array.isArray(value)) {
    const next: unknown[] = [];
    let total = 0;
    for (const item of value) {
      const result = applyTranslations(item, key, cache);
      next.push(result.value);
      total += result.count;
    }
    return { value: next, count: total };
  }
  return { value, count: 0 };
}

function collectGuestShellTargets(guestShell: GuestShellConfig | null | undefined, out: Map<string, TranslationTarget>): void {
  if (!guestShell) return;
  for (const tab of guestShell.tabs) {
    if (!guestShellLabelNeedsTranslation(tab.label, tab.labelTranslatedFrom)) continue;
    const source = guestShellLabelSource(tab.label);
    if (!source.text || source.text.length < 2 || /^https?:\/\//i.test(source.text)) continue;
    out.set(targetKey(source), source);
  }
}

function applyGuestShellTranslations(
  guestShell: GuestShellConfig,
  cache: Map<string, LocaleBundle>,
): { guestShell: GuestShellConfig; count: number } {
  let count = 0;
  const tabs = guestShell.tabs.map((tab) => {
    if (!guestShellLabelNeedsTranslation(tab.label, tab.labelTranslatedFrom)) return tab;
    const source = guestShellLabelSource(tab.label);
    const translated = cache.get(targetKey(source));
    if (!translated) return tab;
    count += 1;
    return withGuestShellLabelTranslation(tab, translated);
  });
  return { guestShell: { ...guestShell, tabs }, count };
}

/** Collect source strings that still need the other locales. */
export function collectMissingTranslationTargets(
  cards: EditorCard[],
  guestShell?: GuestShellConfig | null,
): string[] {
  const set = new Map<string, TranslationTarget>();
  for (const card of cards) {
    collectTargets(card.content, undefined, set, true);
  }
  collectGuestShellTargets(guestShell, set);
  return Array.from(set.values()).map((target) => target.text);
}

export async function batchTranslateEditorCards(
  cards: EditorCard[],
  guestShell?: GuestShellConfig | null,
): Promise<{ cards: EditorCard[]; guestShell: GuestShellConfig | null; translatedCount: number }> {
  const set = new Map<string, TranslationTarget>();
  for (const card of cards) collectTargets(card.content, undefined, set, true);
  collectGuestShellTargets(guestShell, set);
  const targets = Array.from(set.values());
  if (targets.length === 0) {
    return { cards, guestShell: guestShell ?? null, translatedCount: 0 };
  }

  const cache = new Map<string, LocaleBundle>();
  await translateBatch(targets, cache);

  let translatedCount = 0;
  const nextCards = cards.map((card) => {
    const result = applyTranslations(card.content, undefined, cache);
    translatedCount += result.count;
    return { ...card, content: result.value as Record<string, unknown> };
  });

  let nextShell = guestShell ?? null;
  if (nextShell) {
    const applied = applyGuestShellTranslations(nextShell, cache);
    nextShell = applied.guestShell;
    translatedCount += applied.count;
  }

  return { cards: nextCards, guestShell: nextShell, translatedCount };
}
