import type { SupportedLocale } from "@/lib/localized-content";

let editorContentLocale: SupportedLocale = "ja";

/** Keep editor field reads and writes on the language currently shown in the editor. */
export function setEditorContentLocale(lang: SupportedLocale) {
  editorContentLocale = lang;
}

export function getEditorContentLocale(): SupportedLocale {
  return editorContentLocale;
}
