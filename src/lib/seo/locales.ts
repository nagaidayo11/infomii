import { SUPPORTED_LOCALES, type SupportedLocale } from "../localized-content";

export const ogLocale = { ja: "ja_JP", en: "en_US", ko: "ko_KR", "zh-TW": "zh_TW", zh: "zh_CN" };
export const htmlLocale = (lang: SupportedLocale) => lang === "zh" ? "zh-Hans" : lang;
export const isLocalizedPath = (path: string) =>
  /^\/(?:lp\/(?:business|spa|resort)|blog(?:\/(?:category\/)?[a-z0-9-]+)?)\/?$/.test(path);

// The original URL remains the browser-negotiated entry point.
export function languagePath(path: string, lang: SupportedLocale) {
  const [base, hash] = path.split("#", 2);
  return base + (base.includes("?") ? "&" : "?") + "lang=" + lang + (hash ? "#" + hash : "");
}

export function alternatesFor(url: string, lang: SupportedLocale) {
  const languages: Record<string, string> = { "x-default": url };
  for (const locale of SUPPORTED_LOCALES) languages[htmlLocale(locale)] = languagePath(url, locale);
  return { canonical: languages[htmlLocale(lang)], languages };
}
