"use client";

import type { ReactNode } from "react";
import { Language, useSiteLanguage } from "./site-language-context";
export { useSiteLanguage };
import type { SupportedLocale } from "@/lib/localized-content";
import { siteText } from "@/lib/site/text";
import { LandingDocumentLanguage } from "./lp/LandingDocumentLanguage";

const translations = { ja: siteText("ja"), en: siteText("en"), ko: siteText("ko"), zh: siteText("zh"), "zh-TW": siteText("zh-TW") };
export function useSiteText() {
  return translations[useSiteLanguage()];
}

export function SiteLanguage({ lang, children }: { lang: SupportedLocale; children: ReactNode }) {
  return <Language.Provider value={lang}>
    <LandingDocumentLanguage lang={lang} />
    {children}
  </Language.Provider>;
}
