import type { SupportedLocale } from "@/lib/localized-content";

const FONT_FAMILY: Record<SupportedLocale, string> = {
  ja: "Noto Sans JP",
  en: "Noto Sans",
  ko: "Noto Sans KR",
  zh: "Noto Sans SC",
  "zh-TW": "Noto Sans TC",
};

const cache = new Map<string, ArrayBuffer>();

async function fetchFont(family: string) {
  const cached = cache.get(family);
  if (cached) return cached;
  const css = await fetch(
    `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@700&display=swap`,
    { headers: { "User-Agent": "Mozilla/5.0" } },
  ).then((res) => res.text());
  const url = css.match(/src: url\(([^)]+)\)/)?.[1];
  if (!url) throw new Error(`OG font URL missing for ${family}`);
  const data = await fetch(url).then((res) => res.arrayBuffer());
  cache.set(family, data);
  return data;
}

export async function ogFonts(lang: SupportedLocale) {
  const family = FONT_FAMILY[lang] ?? FONT_FAMILY.en;
  try {
    const data = await fetchFont(family);
    return {
      family,
      fonts: [{ name: family, data, weight: 700 as const, style: "normal" as const }],
    };
  } catch {
    return { family: "sans-serif", fonts: undefined };
  }
}
