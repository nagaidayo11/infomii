"use client";

import { useState } from "react";
import { useSiteText } from "@/components/SiteLanguage";
import { SiteLanguageSwitcher } from "@/components/SiteLanguageSwitcher";

import { AccountAuthLinkSection } from "@/components/settings/AccountAuthLinkSection";
import { BusinessAuditLogExport } from "@/components/settings/BusinessAuditLogExport";
import { BusinessPlanSection } from "@/components/settings/BusinessPlanSection";
import { HotelNameSection } from "@/components/settings/HotelNameSection";
import { ProfileDisplayNameSection } from "@/components/settings/ProfileDisplayNameSection";
import { useClientShell } from "../useClientShell";
import { AppSettingsAccountDeleteSection } from "../AppSettingsAccountDeleteSection";
import { AppSettingsGroup } from "../AppSettingsGroup";
import { AppSettingsLegalSection } from "../AppSettingsLegalSection";
import { AppSettingsPushSection } from "../AppSettingsPushSection";
import { AppSettingsRestorePurchasesSection } from "../AppSettingsRestorePurchasesSection";
import { AppSettingsSignOutSection } from "../AppSettingsSignOutSection";
import { AppShellLink } from "../AppShellLink";
import { AppSettingsShell } from "./AppSettingsShell";
import { PageHelp } from "@/components/help/PageHelp";
import { AppFeatureIconLanguage } from "../icons/AppFeatureIcons";
import { AppBottomSheet } from "../primitives/AppBottomSheet";
import {
  AppSettingsIconAccount,
  AppSettingsIconDelete,
  AppSettingsIconLegal,
  AppSettingsIconNotifications,
  AppSettingsIconProfile,
  AppSettingsIconRestore,
  AppSettingsIconSubscribe,
  AppSettingsIconSupport,
} from "../icons/AppSettingsIcons";
import { PAGE_HELP } from "@/lib/page-help-content";

const menuCard = "app-pressable flex h-full min-h-24 w-full min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] px-2 py-3 text-center text-sm font-semibold text-[var(--app-text)] no-underline focus-visible:outline-2 focus-visible:outline-offset-2";

export function AppSettingsPage() {
  const tr = useSiteText();
  const { isAppShell } = useClientShell();
  const [activeItem, setActiveItem] = useState<string | null>(null);

  const settingsSections = (
    <>
      <HotelNameSection />
      <ProfileDisplayNameSection />
      {!isAppShell ? <BusinessPlanSection /> : null}
      <AccountAuthLinkSection />
      <BusinessAuditLogExport />
    </>
  );

  if (isAppShell) {
    const menu = [
      { key: "profile", title: tr("アカウント表示"), icon: AppSettingsIconProfile, content: <><HotelNameSection /><ProfileDisplayNameSection /></> },
      { key: "account", title: tr("アカウント"), icon: AppSettingsIconAccount, content: <AccountAuthLinkSection /> },
      { key: "billing", title: tr("プラン"), icon: AppSettingsIconSubscribe, href: "/settings/billing" },
      { key: "notifications", title: tr("プッシュ通知"), icon: AppSettingsIconNotifications, content: <AppSettingsPushSection /> },
      { key: "language", title: tr("言語"), icon: AppFeatureIconLanguage, content: <SiteLanguageSwitcher /> },
      { key: "contact", title: tr("ご意見・ご相談"), icon: AppSettingsIconSupport, href: "/contact" },
      { key: "legal", title: tr("サポート"), icon: AppSettingsIconLegal, content: <AppSettingsLegalSection /> },
      { key: "store", title: "App Store", icon: AppSettingsIconRestore, content: <AppSettingsRestorePurchasesSection /> },
      {
        key: "delete",
        title: tr("危険な操作"),
        icon: AppSettingsIconDelete,
        footer: tr("削除するとワークスペースのデータにアクセスできなくなります。有料プランは先に解約してください。"),
        content: <AppSettingsAccountDeleteSection />,
      },
    ];
    const selected = menu.find((item) => item.key === activeItem);

    return (
      <AppSettingsShell>
        <ul className="grid grid-cols-2 gap-3 min-[360px]:grid-cols-3">
          {menu.map(({ key, title, icon: Icon, href }) => {
            const label = <><Icon size={30} /><span className="break-words">{title}</span></>;
            return (
              <li key={key} className="min-w-0">
                {href ? (
                  <AppShellLink href={href} className={menuCard}>{label}</AppShellLink>
                ) : (
                  <button type="button" aria-haspopup="dialog" className={menuCard} onClick={() => setActiveItem(key)}>
                    {label}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <AppSettingsSignOutSection />

        <AppBottomSheet open={Boolean(selected)} onClose={() => setActiveItem(null)} title={selected?.title} size="full"
          headerTrailing={
            <button type="button" className="app-pressable min-h-11 px-3 text-sm font-semibold" onClick={() => setActiveItem(null)}>
              {tr("閉じる")}
            </button>
          }
        >
          {selected?.content ? (
            <div className="app-settings-page p-4">
              <AppSettingsGroup footer={selected.footer}>{selected.content}</AppSettingsGroup>
            </div>
          ) : null}
        </AppBottomSheet>
      </AppSettingsShell>
    );
  }

  return (
    <div className="app-main-container space-y-6 pb-10">
      <header className="app-page-header flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="app-page-title">{tr("設定")}</h1>
          <p className="app-page-subtitle">{tr("プランの案内と、Business向けの設定項目です。")}</p>
        </div>
        <PageHelp
          className="shrink-0 self-start sm:self-auto"
          title={PAGE_HELP.settings.title}
          description={PAGE_HELP.settings.description}
          items={[...PAGE_HELP.settings.items]}
        />
      </header>
      {settingsSections}
      <AppSettingsLegalSection />
      <AppSettingsAccountDeleteSection />
    </div>
  );
}
