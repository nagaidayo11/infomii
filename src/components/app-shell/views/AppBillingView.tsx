"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { BusinessPlanSection } from "@/components/settings/BusinessPlanSection";
import { AppTabPage } from "../primitives/AppTabPage";

export function AppBillingView() {
  const tr = useSiteText();
  return (
    <AppTabPage
      title={tr("プラン")}
      description={tr("今のプラン確認とアップグレード。お申し込みは App Store 経由です。")}
      className="pb-8"
      contentClassName="app-plan-page-content"
    >
      <BusinessPlanSection
        layout="app"
        successPath="/settings/billing?billing=success"
        cancelPath="/settings/billing"
      />
    </AppTabPage>
  );
}
