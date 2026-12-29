"use client";

import { CreateWork } from "./CreateWork";
import { Fragment } from "react";
import { useSiteText, useSiteLanguage } from "@/components/SiteLanguage";

import { LayoutGroup, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { TabDrawing } from "./icons/TabDrawing";
import { APP_TAB_CONFIGS } from "./app-tab-config";
import { AppShellLink } from "./AppShellLink";

const navLabels = {
  ja: { home: "ホーム", templates: "テンプレート", works: "作品一覧", settings: "マイページ" },
  en: { home: "Home", templates: "Templates", works: "My pages", settings: "Profile" },
  ko: { home: "홈", templates: "템플릿", works: "내 작품", settings: "내 정보" },
  zh: { home: "首页", templates: "模板", works: "我的作品", settings: "我的" },
  "zh-TW": { home: "首頁", templates: "範本", works: "我的作品", settings: "我的" },
};

export function AppTabBar() {
  const tr = useSiteText();
  const language = useSiteLanguage();
  const pathname = usePathname() ?? "";

  return (
    <nav
      className="app-tab-bar-nav fixed inset-x-0 bottom-0 z-50 border-t border-[var(--app-border)] bg-[var(--app-surface)]/95 backdrop-blur-md"
      aria-label={tr("アプリメニュー")}
    >
      <LayoutGroup id="app-tab-bar">
        <div className="relative mx-auto flex max-w-lg items-stretch justify-around px-1 pt-1">
          {APP_TAB_CONFIGS.map((tab) => {
            const active = tab.match(pathname);
            return (
              <Fragment key={tab.id}>
                {tab.id === "works" && <CreateWork />}
                <AppShellLink
                  href={tab.href}
                  prefetch
                  className={
                    "ui-pop-tap relative flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-semibold transition-colors " +
                    (active
                      ? "text-[var(--app-accent)]"
                      : "text-[var(--app-text-muted)] active:bg-[var(--app-surface-muted)]")
                  }
                  aria-current={active ? "page" : undefined}
                >
                  {active ? (
                    <motion.span
                      layoutId="app-tab-indicator"
                      className="absolute inset-x-2 top-0 h-0.5 rounded-full bg-[var(--app-accent)]"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      aria-hidden
                    />
                  ) : null}
                  <span className={active ? "opacity-100" : "opacity-72"}>
                    <TabDrawing tab={tab.id} />
                  </span>
                  <span>{navLabels[language][tab.id]}</span>
                </AppShellLink>
              </Fragment>
            );
          })}
        </div>
      </LayoutGroup>
    </nav>
  );
}

export { APP_TAB_BAR_OFFSET, APP_FAB_BOTTOM_OFFSET, APP_SCROLL_WITH_FAB_PADDING } from "./app-tab-metrics";
