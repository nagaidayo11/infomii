"use client";

import { useEffect, useState } from "react";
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
import { AppBottomSheet } from "../primitives/AppBottomSheet";
import { MyPageIcon, type MyPageIconName } from "../icons/MyPageIcon";
import { PAGE_HELP } from "@/lib/page-help-content";

import { AppPageLoading } from "../AppPageLoading";
import { useProfileDisplayName } from "@/lib/use-profile-display-name";
import { getCurrentHotelName } from "@/lib/storage";

function AccountDisplaySettings() {
  const tr = useSiteText();
  const { loaded, displayName } = useProfileDisplayName();
  const [hotelName, setHotelName] = useState<string | undefined>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(() => {
      active = false;
      setFailed(true);
    }, 8000);
    void getCurrentHotelName().then((name) => {
      if (active) setHotelName(name ?? "");
    }).catch(() => {
      if (active) setFailed(true);
    }).finally(() => window.clearTimeout(timeout));
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [attempt]);

  if (failed) return (
    <div className="space-y-2 p-4">
      <p role="alert">{tr("読み込みに失敗しました")}</p>
      <button type="button" className="min-h-11 font-semibold" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}>
        {tr("再読み込み")}
      </button>
    </div>
  );
  if (!loaded || hotelName === undefined) return <AppPageLoading />;
  return (
    <>
      <HotelNameSection initialValue={hotelName} />
      <ProfileDisplayNameSection initialValue={displayName ?? ""} />
    </>
  );
}

const menuCard = "craft-settings-tile app-pressable flex h-full min-h-24 w-full min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] px-2 py-3 text-center text-sm font-semibold text-[var(--app-text)] no-underline focus-visible:outline-2 focus-visible:outline-offset-2";

export function AppSettingsPage() {
  const tr = useSiteText();
  const { isAppShell } = useClientShell();
  const [activeItem, setActiveItem] = useState<string | null>(null);

  const settingsSections = (
    <>
      <AccountDisplaySettings />
      {!isAppShell ? <BusinessPlanSection /> : null}
      <AccountAuthLinkSection />
      <BusinessAuditLogExport />
    </>
  );

  if (isAppShell) {
    const menu: { key: MyPageIconName; title: string; href?: string; content?: React.ReactNode; footer?: string }[] = [
      { key: "profile", title: tr("アカウント表示"), content: <AccountDisplaySettings /> },
      { key: "account", title: tr("アカウント"), content: <AccountAuthLinkSection /> },
      { key: "billing", title: tr("プラン"), href: "/settings/billing" },
      { key: "notifications", title: tr("プッシュ通知"), content: <AppSettingsPushSection /> },
      { key: "language", title: tr("言語"), content: <SiteLanguageSwitcher /> },
      { key: "contact", title: tr("ご意見・ご相談"), href: "/contact" },
      { key: "legal", title: tr("サポート"), content: <AppSettingsLegalSection /> },
      { key: "store", title: "App Store", content: <AppSettingsRestorePurchasesSection /> },
      {
        key: "delete",
        title: tr("危険な操作"),
        footer: tr("削除するとワークスペースのデータにアクセスできなくなります。有料プランは先に解約してください。"),
        content: <AppSettingsAccountDeleteSection />,
      },
    ];
    const selected = menu.find((item) => item.key === activeItem);

    return (
      <AppSettingsShell>
        <ul className="grid grid-cols-2 gap-3 min-[360px]:grid-cols-3">
          {menu.map(({ key, title, href }) => {
            const label = <><span className="craft-settings-icon" aria-hidden><MyPageIcon name={key} /></span><span className="break-words">{title}</span></>;
            return (
              <li key={key} data-setting={key} className="min-w-0">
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
