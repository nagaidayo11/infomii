"use client";

import { createContext, useContext } from "react";
import type { SupportedLocale } from "@/lib/localized-content";

export const Language = createContext<SupportedLocale>("ja");
export function useSiteLanguage() {
  return useContext(Language);
}
