import { normalizeLocale, type SupportedLocale } from "@/lib/localized-content";
import { SITE_LANGUAGE_COOKIE } from "@/lib/lp/language-cookie";
import messages from "./messages.json";

const dictionary: Record<string, string[]> = messages;
export function siteText(lang: SupportedLocale) {
  const index = ["en", "ko", "zh", "zh-TW"].indexOf(lang);
  return (source: string) => index < 0 ? source : dictionary[source]?.[index] ?? source;
}

// App-shell dialogs and toasts mount outside the route language provider.
export function browserSiteText() {
  if (typeof document === "undefined") return siteText("en");
  const stored = document.cookie.split("; ").find(item => item.startsWith(SITE_LANGUAGE_COOKIE + "="));
  return siteText(normalizeLocale(stored?.split("=")[1] ?? "") ??
    normalizeLocale(document.documentElement.lang) ?? normalizeLocale(navigator.language) ?? "en");
}
