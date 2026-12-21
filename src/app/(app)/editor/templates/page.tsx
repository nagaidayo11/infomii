"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Legacy /editor/templates: redirect to card-editor template gallery.
 * Block-based editor UI has been removed; templates are at /templates.
 */
export default function EditorTemplatesRedirect() {
  const tr = useSiteText();
  const router = useRouter();

  useEffect(() => {
    router.replace("/templates");
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center text-slate-500">
      {tr("リダイレクト中…")}
    </div>
  );
}
