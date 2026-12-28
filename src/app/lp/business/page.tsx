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

export async function generateMetadata(): Promise<Metadata> {
  const lang = await landingLanguage();
  const alternates = alternatesFor(`${appUrl}/lp/business`, lang);
  const tr = lpText(lang);
  const title = tr("ホテルの館内案内・インフォメーションをスマホ化｜Infomii");
  const description = tr("ホテル・旅館の館内案内をQRコードでスマホに。専用アプリや専用端末は不要。Wi-Fiや朝食、館内施設の情報を現場で更新できるInfomii。無料で始められます。");
  return {
    title: { absolute: title }, description, alternates,
    openGraph: {
      locale: ogLocale[lang], url: alternates.canonical,
      title,
      description,
      images: [{ url: languagePath("/opengraph-image", lang), width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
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
