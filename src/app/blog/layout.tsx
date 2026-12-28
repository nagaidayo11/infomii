import { languagePath } from "@/lib/seo/locales";
import { landingLanguage } from "@/lib/lp/language";
import { siteText } from "@/lib/site/text";
import { SiteLanguage } from "@/components/SiteLanguage";
import { SiteLanguageSwitcher } from "@/components/SiteLanguageSwitcher";
import Link from "next/link";
import { InfomiiWordmark } from "@/components/brand/InfomiiWordmark";
import { Button } from "@/components/ui";
import {
  LP_HEADER_BAR_CLASS,
  LP_HEADER_ROW_CLASS,
  LP_HEADER_BRAND_CLASS,
  LP_HEADER_CTA_DESKTOP_CLASS,
  LP_HEADER_NAV_LINK_CLASS,
} from "@/lib/lp/hotel-accent";
import s from "./journal.module.css";
import type { Metadata } from "next";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://infomii.com";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await landingLanguage();
  return {
    alternates: {
      types: {
        "application/rss+xml": `${appUrl}/blog/rss.xml${lang === "ja" ? "" : "?lang=" + lang}`,
      },
    },
  };
}

export default async function BlogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const lang = await landingLanguage();
  const tr = siteText(lang);
  return (
    <SiteLanguage lang={lang}>
      <header className={`${LP_HEADER_BAR_CLASS} ${s.bar}`}>
        <div className={`${LP_HEADER_ROW_CLASS} max-sm:h-auto max-sm:flex-wrap max-sm:py-1 max-[460px]:gap-1 max-[460px]:px-2`}>
          <Link href={languagePath("/blog", lang)} className={LP_HEADER_BRAND_CLASS}>
            <InfomiiWordmark />
            <span className="ml-1.5 max-sm:sr-only text-[0.82em] font-medium text-ds-accent">Blog</span>
          </Link>
          <nav className="ml-auto flex items-center justify-end gap-0.5 max-sm:order-last max-sm:w-full max-sm:flex-wrap max-sm:justify-between sm:gap-1">
            <Link href={languagePath("/lp/business", lang)} className={`${LP_HEADER_NAV_LINK_CLASS} max-[460px]:px-1! max-[460px]:text-xs!`}>
              {tr("サービス紹介")}
            </Link>
            <Link href={languagePath("/blog#articles", lang)} className={`${LP_HEADER_NAV_LINK_CLASS} max-[460px]:px-1! max-[460px]:text-xs!`}>
              {tr("記事一覧")}
            </Link>
            <Button href="/login?ref=blog&next=%2Fdashboard%3Ftab%3Dcreate" size="md" className={`${LP_HEADER_CTA_DESKTOP_CLASS} max-[460px]:px-2! max-[460px]:text-xs!`}>
              {tr("無料ではじめる")}
            </Button>
          </nav>
          <div className="max-sm:ml-auto"><SiteLanguageSwitcher lang={lang} /></div>
        </div>
      </header>
      <div className={s.journal}>
        {children}
        <footer className={s.footer}>
          <h2>{tr("自分の施設なら、どんな案内になる？")}</h2>
          <p>{tr("スマホでの見え方や、案内ページを更新する流れを確認できます。")}</p>
          <Link className={s.button} href="/login?ref=blog&next=%2Fdashboard%3Ftab%3Dcreate">
            {tr("無料ではじめる →")}
          </Link>
          <Link href="/demo/editor">{tr("登録なしでデモを試す →")}</Link>
        </footer>
      </div>
    </SiteLanguage>
  );
}
