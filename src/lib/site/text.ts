import { normalizeLocale, type SupportedLocale } from "@/lib/localized-content";
import messages from "./messages.json";

const dictionary: Record<string, string[]> = messages;
export function siteText(lang: SupportedLocale) {
  const index = ["en", "ko", "zh"].indexOf(lang);
  return (source: string) => index < 0 ? source : dictionary[source]?.[index] ?? source;
}

// App-shell dialogs and toasts mount outside the route language provider.
export function browserSiteText() {
  return siteText(typeof navigator === "undefined" ? "en" : normalizeLocale(navigator.language) ?? "en");
}
