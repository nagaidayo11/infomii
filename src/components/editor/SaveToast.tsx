"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { useEffect, useState } from "react";

/**
 * 保存成功時に2秒間表示するトースト
 */
export function SaveToast({ lastSavedAt }: { lastSavedAt: number | null }) {
  const tr = useSiteText();
  const [expired, setExpired] = useState<number | null>(null);

  useEffect(() => {
    if (lastSavedAt == null) return;
    const t = setTimeout(() => setExpired(lastSavedAt), 2000);
    return () => clearTimeout(t);
  }, [lastSavedAt]);

  if (lastSavedAt == null || lastSavedAt === expired) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white shadow-lg"
    >
      {tr("保存しました")}
    </div>
  );
}
