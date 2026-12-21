import type { Metadata } from "next";
import { TermsOfServiceSections } from "@/lib/legal-content";
import { LegalPageFrame } from "@/components/legal/LegalPageFrame";
import { landingLanguage } from "@/lib/lp/language";
import { siteText } from "@/lib/site/text";

export async function generateMetadata(): Promise<Metadata> {
  const tr = siteText(await landingLanguage());
  return {
    title: tr("利用規約"),
    description: tr("Infomiiの利用規約。サービス利用条件、禁止事項、免責事項を定めます。"),
    alternates: { canonical: "/terms" },
    robots: { index: true, follow: true },
  };
}

export default async function TermsPage() {
  const lang = await landingLanguage();
  const tr = siteText(lang);
  return (
    <LegalPageFrame
      lang={lang}
      kicker="Terms"
      title={tr("利用規約")}
      meta={tr("最終更新: 2026年6月")}
    >
      <TermsOfServiceSections lang={lang} />
    </LegalPageFrame>
  );
}
