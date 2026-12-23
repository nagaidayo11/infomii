import { languagePath, alternatesFor, ogLocale } from "@/lib/seo/locales";
import { landingLanguage } from "@/lib/lp/language";
import { localizeLp, lpText } from "@/lib/lp/lp-text";
import type { Metadata } from "next";
import LpHotelSaaSPage from "@/components/lp/LpHotelSaaSPage";
import { JsonLd } from "@/components/seo/JsonLd";
import { HOTEL_LP_FAQ } from "@/lib/lp/hotel-data";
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
    absolute: "スマホのホテル案内を、現場が作る | Infomii",
  },
  description:
    "忙しい現場でも、ホテル案内を自分たちで作れます。テンプレから数分でスマホ公開し、Wi-Fiや朝食時間の変更も印刷を待たずに直せます。無料ではじめられます。",
  alternates: { canonical: `${appUrl}/lp/business` },
  openGraph: {
    url: `${appUrl}/lp/business`,
    title: "スマホのホテル案内を、現場が作る | Infomii",
    description:
      "忙しい現場でも、ホテル案内を自分たちで作れます。テンプレから数分で公開し、変更もその場で直せます。",
    images: [{ url: "/opengraph-image?lang=ja", width: 1200, height: 630, alt: "Infomii" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "スマホのホテル案内を、現場が作る | Infomii",
    description: "ホテル案内を現場で作成。テンプレから数分公開。無料ではじめられます。",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const lang = await landingLanguage();
  const alternates = alternatesFor(`${appUrl}/lp/business`, lang);
  if (lang === "ja") return { ...japaneseMetadata, alternates, openGraph: {
    ...japaneseMetadata.openGraph, locale: ogLocale.ja, url: alternates.canonical,
  }, twitter: { ...japaneseMetadata.twitter, images: ["/twitter-image?lang=ja"] } };
  const tr = lpText(lang);
  const title = tr("スマホのホテル案内を、現場が作る | Infomii");
  const description = tr("忙しい現場でも、ホテル案内を自分たちで作れます。テンプレから数分でスマホ公開し、Wi-Fiや朝食時間の変更も印刷を待たずに直せます。無料ではじめられます。");
  return {
    title: { absolute: title }, description, alternates,
    openGraph: {
      ...japaneseMetadata.openGraph, locale: ogLocale[lang], url: alternates.canonical,
      title: tr("スマホのホテル案内を、現場が作る | Infomii"),
      description: tr("忙しい現場でも、ホテル案内を自分たちで作れます。テンプレから数分で公開し、変更もその場で直せます。"),
      images: [{ url: languagePath("/opengraph-image", lang), width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: tr("スマホのホテル案内を、現場が作る | Infomii"),
      description: tr("ホテル案内を現場で作成。テンプレから数分公開。無料ではじめられます。"),
      images: [languagePath("/twitter-image", lang)],
    },
  };
}

export default async function LpBusinessPage() {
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
            { name: tr("ホテル向け"), path: languagePath("/lp/business", lang) },
          ]),
          faqJsonLd(localizeLp(HOTEL_LP_FAQ, lang)),
        ]}
      />
      <LpHotelSaaSPage lang={lang} />
    </>
  );
}
