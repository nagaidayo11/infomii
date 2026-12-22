import type { SupportedLocale } from "@/lib/localized-content";
import { htmlLocale, languagePath } from "./locales";
/**
 * JSON-LD (schema.org) builders for SEO rich results.
 * Keep values in sync with LP copy and pricing single-sources.
 */
import { PLAN_MONTHLY_YEN } from "@/lib/plan-pricing";

export const SEO_APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "https://infomii.com").replace(/\/$/, "");

const ORG_ID = `${SEO_APP_URL}/#organization`;
const WEBSITE_ID = `${SEO_APP_URL}/#website`;

export function organizationJsonLd(lang: SupportedLocale = "ja"): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: "Infomii",
    url: SEO_APP_URL,
    logo: `${SEO_APP_URL}/icon-512.png`,
    description: {
      ja: "ホテル・宿泊施設向けの館内案内をスマホ・QRでペーパーレス化できるSaaS。",
      en: "Infomii helps hotels share digital guest guides via QR codes.",
      ko: "Infomii는 숙소에서 모바일 이용 안내를 QR 코드로 공유할 수 있는 서비스입니다.",
      "zh-TW": "Infomii 幫助飯店通過QR Code分享電子住宿指南。", zh: "Infomii 帮助酒店通过二维码分享电子入住指南。",
    }[lang],
  };
}

export function websiteJsonLd(lang: SupportedLocale = "ja"): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: "Infomii",
    url: SEO_APP_URL,
    inLanguage: htmlLocale(lang),
    publisher: { "@id": ORG_ID },
  };
}

/**
 * SoftwareApplication with plan offers. Prices are ex-first-tier (Free=0).
 */
export function softwareApplicationJsonLd(lang: SupportedLocale = "ja"): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Infomii",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web, iOS, Android",
    url: SEO_APP_URL,
    publisher: { "@id": ORG_ID },
    inLanguage: htmlLocale(lang),
    description: {
      en: "Create a digital guest directory your hotel team can update without replacing printed QR codes.",
      ko: "호텔 직원이 QR 코드를 교체하지 않고도 투숙객 안내를 직접 업데이트할 수 있습니다.",
      "zh-TW": "飯店員工可隨時更新住客指南，無需重新印製QR Code。", zh: "酒店员工可随时更新住客指南，无需重新印制二维码。",
      ja: "ホテルの館内案内をスマホページとQRで作成・公開。現場で即時更新でき、ペーパーレス運用に対応。",
    }[lang],
    offers: [
      {
        "@type": "Offer",
        name: "Free",
        price: "0",
        priceCurrency: "JPY",
      },
      {
        "@type": "Offer",
        name: "Pro",
        price: String(PLAN_MONTHLY_YEN.pro),
        priceCurrency: "JPY",
      },
      {
        "@type": "Offer",
        name: "Business",
        price: String(PLAN_MONTHLY_YEN.business),
        priceCurrency: "JPY",
      },
    ],
  };
}

export type BreadcrumbItem = { name: string; path: string };

export function breadcrumbJsonLd(items: BreadcrumbItem[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${SEO_APP_URL}${item.path.startsWith("/") ? item.path : `/${item.path}`}`,
    })),
  };
}

export function itemListJsonLd(
  name: string,
  items: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: `${SEO_APP_URL}${item.path.startsWith("/") ? item.path : `/${item.path}`}`,
    })),
  };
}

export type FaqItem = { q: string; a: string };

export function faqJsonLd(items: readonly FaqItem[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

export type ArticleJsonLdInput = {
  title: string;
  description: string;
  slug: string;
  datePublished: string;
  dateModified?: string;
  image?: string;
};

export function articleJsonLd(input: ArticleJsonLdInput & { lang?: SupportedLocale }): Record<string, unknown> {
  const base = `${SEO_APP_URL}/blog/${input.slug}`;
  const url = input.lang ? languagePath(base, input.lang) : base;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: input.title,
    description: input.description,
    datePublished: input.datePublished,
    dateModified: input.dateModified ?? input.datePublished,
    inLanguage: htmlLocale(input.lang ?? "ja"),
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    image: input.image ?? `${base}/opengraph-image`,
    author: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
  };
}
