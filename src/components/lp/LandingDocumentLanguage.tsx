"use client";

import { useEffect } from "react";
import type { SupportedLocale } from "@/lib/localized-content";

export function LandingDocumentLanguage({ lang }: { lang: SupportedLocale }) {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = lang === "zh" ? "zh-Hans" : lang;
    return () => { root.lang = previous; };
  }, [lang]);
  return null;
}
