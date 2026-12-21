"use client";

import { useSiteText } from "@/components/SiteLanguage";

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
import { PAGE_HELP } from "@/lib/page-help-content";

export function AppSettingsPage() {
  const tr = useSiteText();
  const { isAppShell } = useClientShell();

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
    return (
      <AppSettingsShell>
        <AppSettingsGroup
          title={tr("アカウント表示")}
          footer={tr("作業スペース名は管理する場所の名前、表示名は共有や編集メンバーに見える名前です。")}
        >
          <HotelNameSection />
          <ProfileDisplayNameSection />
        </AppSettingsGroup>

        <AppSettingsGroup
          title={tr("アカウント")}
          footer={tr("Google を連携すると、次回から Google でもログインできます。")}
        >
          <AccountAuthLinkSection />
        </AppSettingsGroup>

        <AppSettingsGroup title={tr("一般")}>
          <AppSettingsPushSection />
        </AppSettingsGroup>

        <AppSettingsGroup
          title={tr("プラン")}
          footer={tr("プラン確認やアップグレードはここから開けます。")}
        >
          <AppShellLink
            href="/settings/billing"
            className="app-settings-card app-settings-plan-link app-pressable no-underline"
          >
            <span className="app-settings-plan-link-copy">
              <span>{tr("プランを確認")}</span>
              <small>{tr("必要になった時だけ見られます")}</small>
            </span>
            <span className="app-settings-plan-link-chevron" aria-hidden>›</span>
          </AppShellLink>
        </AppSettingsGroup>

        <AppSettingsGroup
          title="App Store"
          footer={tr("同じ Infomii アカウントでログインしていれば、プランは通常自動で反映されます。反映されない場合のみご利用ください。")}
        >
          <AppSettingsRestorePurchasesSection />
        </AppSettingsGroup>

        <AppSettingsGroup title={tr("サポート")}>
          <AppSettingsLegalSection />
        </AppSettingsGroup>

        <AppSettingsGroup>
          <AppSettingsSignOutSection />
        </AppSettingsGroup>

        <AppSettingsGroup
          title={tr("危険な操作")}
          footer={tr("削除するとワークスペースのデータにアクセスできなくなります。有料プランは先に解約してください。")}
        >
          <AppSettingsAccountDeleteSection />
        </AppSettingsGroup>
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
