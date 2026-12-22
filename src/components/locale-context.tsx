"use client";
import { useHydrated } from "@/lib/use-hydrated";

import { siteText } from "@/lib/site/text";
import { createContext, useContext, type ReactNode } from "react";
import { normalizeLocale, type SupportedLocale } from "@/lib/localized-content";

type LocaleContextValue = string;

const LocaleContext = createContext<LocaleContextValue>("ja");

type LocaleProviderProps = {
  value: string;
  children: ReactNode;
};

/** 固定ロケール（例: エディタでは "ja"） */
export function LocaleProvider({ value, children }: LocaleProviderProps) {
  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): string {
  return useContext(LocaleContext);
}

const cardTranslations = { ja: siteText("ja"), en: siteText("en"), ko: siteText("ko"), zh: siteText("zh"), "zh-TW": siteText("zh-TW") };
export function useCardText() {
  return cardTranslations[normalizeLocale(useLocale()) ?? "en"];
}

type VisitorLocaleProviderProps = {
  children: ReactNode;
  /** Initial locale from server (e.g. Accept-Language). Avoids flash before hydration. */
  initialLocale?: SupportedLocale;
};

/**
 * Detect visitor language and provide locale. Fallback to English.
 * Use on public/guest pages that render cards. Pass initialLocale from
 * getVisitorLocaleFromHeader(acceptLanguage) for SSR to avoid flash.
 */
export function VisitorLocaleProvider({ children, initialLocale = "en" }: VisitorLocaleProviderProps) {
  const hydrated = useHydrated();
  const locale = hydrated ? normalizeLocale(navigator.language) ?? "en" : initialLocale;
  return (
    <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
  );
}
