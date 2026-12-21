"use client";

import { OpeningBackdrop } from "@/components/lp/OpeningBackdrop";
import { useEffect } from "react";
import { useSiteText } from "@/components/SiteLanguage";
import { useAuth } from "@/components/auth-provider";

/**
 * Fallback if middleware does not run (or presence cookie is not warm yet).
 * Prefer the HTTP redirect in `src/middleware.ts` for SEO.
 */
export default function RootPage() {
  const tr = useSiteText();
  const { user, loading, enabled } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!enabled || !user) {
      window.location.replace("/lp/business");
      return;
    }
    window.location.replace("/dashboard");
  }, [enabled, loading, user]);

  return <OpeningBackdrop label={tr("読み込み中")} />;
}
