"use client";

import { useSiteLanguage } from "@/components/SiteLanguage";

import type { ReactNode } from "react";

type AppSettingsShellProps = {
  children: ReactNode;
};

export function AppSettingsShell({ children }: AppSettingsShellProps) {
  const lang = useSiteLanguage();
  const title = { ja: "マイページ", en: "Profile", ko: "내 정보", zh: "我的", "zh-TW": "我的" }[lang];
  return (
    <div className="app-settings-page app-shell-page-enter mx-auto w-full max-w-lg pb-8">
      <header className="app-screen-header">
        <h1 className="text-[1.75rem] font-bold text-[var(--app-text)]">{title}</h1>
      </header>

      <div className="app-settings-groups">{children}</div>
    </div>
  );
}
