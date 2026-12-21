import type { Metadata } from "next";
import { PrivacyPolicySections, type LegalVariant } from "@/lib/legal-content";
import { LegalPageFrame } from "@/components/legal/LegalPageFrame";
import { landingLanguage } from "@/lib/lp/language";
import { siteText } from "@/lib/site/text";

export async function generateMetadata(): Promise<Metadata> {
  const tr = siteText(await landingLanguage());
  return {
    title: tr("プライバシーポリシー"),
    description: tr("Infomiiのプライバシーポリシー。取得する情報、利用目的、保管・開示の方針を説明します。"),
    alternates: { canonical: "/privacy" },
    robots: { index: true, follow: true },
  };
}

type PrivacyPageProps = {
  searchParams: Promise<{ client?: string }>;
};

export default async function PrivacyPage({ searchParams }: PrivacyPageProps) {
  const params = await searchParams;
  const lang = await landingLanguage();
  const tr = siteText(lang);
  const variant: LegalVariant = params.client === "app" ? "app" : "web";
  const subtitle = variant === "app" ? tr("iOS アプリ") : tr("Web サイト");

  return (
    <LegalPageFrame
      lang={lang}
      kicker="Privacy Policy"
      title={tr("プライバシーポリシー")}
      meta={`${tr("最終更新: 2026年6月")} · ${subtitle}`}
    >
      <PrivacyPolicySections variant={variant} lang={lang} />
    </LegalPageFrame>
  );
}
