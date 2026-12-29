"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { AppShellLink } from "./AppShellLink";

type AppHomeStatsStripProps = {
  pageCount: number;
  publishedCount: number;
  totalViews7d: number | null;
};

export function AppHomeStatsStrip({ pageCount, publishedCount, totalViews7d }: AppHomeStatsStripProps) {
  const tr = useSiteText();
  return (
    <AppShellLink
      href="/dashboard/analytics"
      className="app-home-stats-strip app-pressable ui-pop-tap flex items-center justify-between gap-3 no-underline"
      aria-label={tr("ページの反応を見る")}
    >
      <p className="min-w-0 flex-1 truncate text-sm text-[var(--app-text-muted)]">
        <span className="font-semibold text-[var(--app-text)]">{tr("公開")} {publishedCount}</span>
        <span aria-hidden> · </span>
        {tr("作成")} {pageCount}
        {totalViews7d !== null ? (
          <><span aria-hidden> · </span>{tr("7日")} {totalViews7d.toLocaleString()} {tr("閲覧")}</>
        ) : null}
      </p>
      <span className="shrink-0 text-xs font-semibold text-[var(--app-accent)]">{tr("反応を見る")}</span>
    </AppShellLink>
  );
}
