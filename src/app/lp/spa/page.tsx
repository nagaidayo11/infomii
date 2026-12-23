import { languagePath, alternatesFor, ogLocale } from "@/lib/seo/locales";
import { landingLanguage } from "@/lib/lp/language";
import { localizeLp, lpText } from "@/lib/lp/lp-text";
import type { Metadata } from "next";
import LpHotelSaaSPage from "@/components/lp/LpHotelSaaSPage";
import { JsonLd } from "@/components/seo/JsonLd";
import { SPA_LP_CONTENT } from "@/lib/lp/vertical-data";
import {
  breadcrumbJsonLd,
  faqJsonLd,
  organizationJsonLd,
  softwareApplicationJsonLd,
  websiteJsonLd,
} from "@/lib/seo/structured-data";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://infomii.com";

const japaneseMetadata: Metadata = {
  title: {
    absolute: "温浴・スパ向けインフォメーション｜スマホ案内を無料ではじめる | Infomii",
  },
  description:
    "温浴・スパの利用ルールや営業時間を、ゲストのスマホで見せる。紙の差し替え不要。無料で1ページから公開。",
  alternates: {
    canonical: "/lp/spa",
  },
  openGraph: {
    url: `${appUrl}/lp/spa`,
    title: "温浴・スパ向けインフォメーション | Infomii",
    description: "混雑時の案内やハウスルールをQRで統一。スマホからその場で更新。",
    images: ["/opengraph-image?lang=ja"],
  },
  twitter: {
    card: "summary_large_image",
    title: "温浴・スパ向けインフォメーション | Infomii",
    description: "紙の案内をスマホへ。無料ではじめられます。",
    images: ["/twitter-image?lang=ja"],
  },
};

/** Vertical keyword LP: spa-specific copy + shared product/pricing. */
export async function generateMetadata(): Promise<Metadata> {
  const lang = await landingLanguage();
  const alternates = alternatesFor(`${appUrl}/lp/spa`, lang);
  if (lang === "ja") return { ...japaneseMetadata, alternates, openGraph: {
    ...japaneseMetadata.openGraph, locale: ogLocale.ja, url: alternates.canonical,
  } };
  const tr = lpText(lang);
  const title = tr("温浴・スパ向けインフォメーション｜スマホ案内を無料ではじめる | Infomii");
  const description = tr("温浴・スパの利用ルールや営業時間を、ゲストのスマホで見せる。紙の差し替え不要。無料で1ページから公開。");
  return {
    title: { absolute: title }, description, alternates,
    openGraph: {
      ...japaneseMetadata.openGraph, locale: ogLocale[lang], url: alternates.canonical,
      title: tr("温浴・スパ向けインフォメーション | Infomii"),
      description: tr("混雑時の案内やハウスルールをQRで統一。スマホからその場で更新。"),
      images: [languagePath("/opengraph-image", lang)],
    },
    twitter: {
      card: "summary_large_image",
      title: tr("温浴・スパ向けインフォメーション | Infomii"),
      description: tr("紙の案内をスマホへ。無料ではじめられます。"),
      images: [languagePath("/twitter-image", lang)],
    },
  };
}

export default async function LpSpaPage() {
  const lang = await landingLanguage();
  const tr = lpText(lang);
  return (
    <>
      <JsonLd
        data={[
          organizationJsonLd(lang),
          websiteJsonLd(lang),
          softwareApplicationJsonLd(lang),
          breadcrumbJsonLd([
            { name: tr("ホーム"), path: languagePath("/lp/business", lang) },
            { name: tr("温浴・スパ向け"), path: languagePath("/lp/spa", lang) },
          ]),
          faqJsonLd(localizeLp(SPA_LP_CONTENT.faq, lang)),
        ]}
      />
      <LpHotelSaaSPage lang={lang} content={SPA_LP_CONTENT} />
    </>
  );
}
