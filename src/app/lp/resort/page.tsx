import { languagePath, alternatesFor, ogLocale } from "@/lib/seo/locales";
import { landingLanguage } from "@/lib/lp/language";
import { localizeLp, lpText } from "@/lib/lp/lp-text";
import type { Metadata } from "next";
import LpHotelSaaSPage from "@/components/lp/LpHotelSaaSPage";
import { JsonLd } from "@/components/seo/JsonLd";
import { RESORT_LP_CONTENT } from "@/lib/lp/vertical-data";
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
    absolute: "リゾートホテル向けインフォメーション｜スマホ案内を無料ではじめる | Infomii",
  },
  description:
    "リゾートホテルの滞在案内・体験導線・食事時間を、ゲストのスマホで見せる。紙の差し替え不要。無料で1ページから公開。",
  alternates: {
    canonical: "/lp/resort",
  },
  openGraph: {
    url: `${appUrl}/lp/resort`,
    title: "リゾートホテル向けインフォメーション | Infomii",
    description:
      "滞在中の案内をスマホに。送迎・アクティビティ・食事時間をQRで統一。",
    images: ["/opengraph-image?lang=ja"],
  },
  twitter: {
    card: "summary_large_image",
    title: "リゾートホテル向けインフォメーション | Infomii",
    description: "紙の館内案内をスマホへ。無料ではじめられます。",
    images: ["/twitter-image?lang=ja"],
  },
};

/** Vertical keyword LP: resort-specific copy + shared product/pricing. */
export async function generateMetadata(): Promise<Metadata> {
  const lang = await landingLanguage();
  const alternates = alternatesFor(`${appUrl}/lp/resort`, lang);
  if (lang === "ja") return { ...japaneseMetadata, alternates, openGraph: {
    ...japaneseMetadata.openGraph, locale: ogLocale.ja, url: alternates.canonical,
  } };
  const tr = lpText(lang);
  const title = tr("リゾートホテル向けインフォメーション｜スマホ案内を無料ではじめる | Infomii");
  const description = tr("リゾートホテルの滞在案内・体験導線・食事時間を、ゲストのスマホで見せる。紙の差し替え不要。無料で1ページから公開。");
  return {
    title: { absolute: title }, description, alternates,
    openGraph: {
      ...japaneseMetadata.openGraph, locale: ogLocale[lang], url: alternates.canonical,
      title: tr("リゾートホテル向けインフォメーション | Infomii"),
      description: tr("滞在中の案内をスマホに。送迎・アクティビティ・食事時間をQRで統一。"),
      images: [languagePath("/opengraph-image", lang)],
    },
    twitter: {
      card: "summary_large_image",
      title: tr("リゾートホテル向けインフォメーション | Infomii"),
      description: tr("紙の館内案内をスマホへ。無料ではじめられます。"),
      images: [languagePath("/twitter-image", lang)],
    },
  };
}

export default async function LpResortPage() {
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
            { name: tr("リゾート向け"), path: languagePath("/lp/resort", lang) },
          ]),
          faqJsonLd(localizeLp(RESORT_LP_CONTENT.faq, lang)),
        ]}
      />
      <LpHotelSaaSPage lang={lang} content={RESORT_LP_CONTENT} />
    </>
  );
}
