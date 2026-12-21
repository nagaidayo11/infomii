import type { Metadata } from "next";
import Link from "next/link";
import { SUPPORT_EMAIL } from "@/lib/app-store-compliance";
import { LegalPageFrame } from "@/components/legal/LegalPageFrame";
import { landingLanguage } from "@/lib/lp/language";
import { siteText } from "@/lib/site/text";

export async function generateMetadata(): Promise<Metadata> {
  const tr = siteText(await landingLanguage());
  return {
    title: tr("返金・キャンセルポリシー"),
    description: tr("Infomiiの返金・キャンセルポリシー。サブスクリプション解約と返金条件を説明します。"),
    alternates: { canonical: "/refund" },
    robots: { index: true, follow: true },
  };
}

export default async function RefundPage() {
  const lang = await landingLanguage();
  const tr = siteText(lang);
  return (
    <LegalPageFrame lang={lang} kicker="Refund & Cancellation" title={tr("返金・キャンセルポリシー")}>
      <section>
        <h2 className="text-base font-semibold text-slate-900">{tr("1. サブスクリプション解約")}</h2>
        <p>{tr("解約は次回更新日前までに実施してください。解約後は次回請求日以降の自動更新が停止されます。")}</p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900">{tr("2. 返金について")}</h2>
        <p>{tr("原則として、決済完了後の返金は行っていません。法令上必要な場合または当方の判断で返金対応を行うことがあります。")}</p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900">{tr("3. 日割り計算")}</h2>
        <p>{tr("月途中での解約について、日割りでの返金は行っていません。")}</p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900">{tr("4. 問い合わせ窓口")}</h2>
        <p>
          {tr("返金・請求に関するお問い合わせ:")}
          {" "}
          <Link href="/contact" className="text-emerald-700 underline">
            {tr("お問い合わせフォーム")}
          </Link>
          {" "}
          {tr("または")}{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-emerald-700 underline">
            {SUPPORT_EMAIL}
          </a>
        </p>
      </section>
    </LegalPageFrame>
  );
}
