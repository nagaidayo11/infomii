"use client";

import { useSiteText } from "@/components/SiteLanguage";

import type { ReactNode } from "react";

type AppSettingsShellProps = {
  children: ReactNode;
};

export function AppSettingsShell({ children }: AppSettingsShellProps) {
  const tr = useSiteText();
  return (
    <div className="app-settings-page app-shell-page-enter mx-auto w-full max-w-lg pb-8">
      <header className="app-screen-header">
        <h1 className="text-[1.75rem] font-bold text-[var(--app-text)]">{tr("設定")}</h1>
        <p className="app-screen-header-desc mt-1 text-[0.9375rem] leading-relaxed text-[var(--app-text-muted)]">
          {tr("アカウントとアプリの使い方をまとめて管理できます。")}
        </p>
      </header>

      <div className="app-settings-groups">{children}</div>
    </div>
  );
}
