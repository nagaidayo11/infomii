import type { Metadata } from "next";
import { CommerceDisclosureTable, type LegalVariant } from "@/lib/legal-content";
import { LegalPageFrame } from "@/components/legal/LegalPageFrame";
import { landingLanguage } from "@/lib/lp/language";
import { siteText } from "@/lib/site/text";

export async function generateMetadata(): Promise<Metadata> {
  const tr = siteText(await landingLanguage());
  return {
    title: tr("特定商取引法に基づく表記"),
    description: tr("Infomiiの特定商取引法に基づく表記。販売事業者、料金、支払方法、返品・キャンセル条件を記載します。"),
    alternates: { canonical: "/commerce" },
    robots: { index: true, follow: true },
  };
}

type CommercePageProps = {
  searchParams: Promise<{ client?: string }>;
};

export default async function CommercePage({ searchParams }: CommercePageProps) {
  const params = await searchParams;
  const lang = await landingLanguage();
  const tr = siteText(lang);
  const variant: LegalVariant = params.client === "app" ? "app" : "web";
  const subtitle = variant === "app" ? tr("iOS アプリ") : tr("Web サイト");

  return (
    <LegalPageFrame
      lang={lang}
      kicker="Act on Specified Commercial Transactions"
      title={tr("特定商取引法に基づく表記")}
      meta={`${tr("最終更新: 2026年6月")} · ${subtitle}`}
    >
      <p className="text-sm leading-6 text-slate-700">
        {tr("本ページは、Infomii（店舗向けインフォメーション作成SaaS）の有料プラン提供条件を記載しています。")}
      </p>
      <CommerceDisclosureTable variant={variant} lang={lang} />
    </LegalPageFrame>
  );
}
