"use client";

import { useSiteText } from "@/components/SiteLanguage";

export default function PrintButton() {
  const tr = useSiteText();
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="mt-8 rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 print:hidden"
    >
      {tr("印刷する")}
    </button>
  );
}
