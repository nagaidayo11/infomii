import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { ClientShellProvider } from "@/components/app-shell";
import { AuthProvider } from "@/components/auth-provider";
import { ButtonLiftProvider } from "@/components/providers/ButtonLiftProvider";
import { MARKETING_GOOGLE_FONTS_HREF } from "@/lib/google-fonts";
import { landingLanguage } from "@/lib/lp/language";
import { languagePath } from "@/lib/seo/locales";
import { SiteLanguage } from "@/components/SiteLanguage";
import "./globals.css";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://infomii.com";
const metadataBase = (() => {
  try {
    const u = appUrl?.trim();
    if (u && u.startsWith("http")) return new URL(u);
  } catch {
    /* fallback */
  }
  return new URL("https://infomii.com");
})();

const siteMetadata = {
  ja: {
    title: "Infomii｜ホテル館内案内ページ作成SaaS",
    description: "ホテル向けの館内案内をスマホページとQRでペーパーレス化。最短数分で作成・公開し、現場で即時更新できます。",
    locale: "ja_JP",
  },
  en: {
    title: "Infomii | Digital guest guides for hotels",
    description: "Create a mobile guest guide in minutes, share it with a QR code and update it anytime.",
    locale: "en_US",
  },
  ko: {
    title: "Infomii | 호텔 모바일 이용 안내서",
    description: "몇 분 만에 호텔 이용 안내서를 만들고 QR 코드로 공유하세요. 변경 사항은 바로 반영할 수 있습니다.",
    locale: "ko_KR",
  },
  "zh-TW": {
    title: "Infomii | 飯店電子指南",
    description: "幾分鐘即可製作飯店電子指南，住客掃描 QR Code就能查看，飯店可隨時更新內容。",
    locale: "zh_TW",
  }, zh: {
    title: "Infomii | 酒店电子指南",
    description: "几分钟即可制作酒店电子指南，住客扫码就能查看，酒店可随时更新内容。",
    locale: "zh_CN",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const lang = await landingLanguage();
  const { title, description, locale } = siteMetadata[lang];
  const ogImage = languagePath("/opengraph-image", lang);
  return {
    metadataBase,
    title: {
      default: title,
      template: "%s | Infomii",
    },
    description,
    // Do not set a sitewide canonical/OG url here — child routes without an override
    // would inherit /lp/business and mis-canonicalize legal/login/app pages.
    manifest: "/manifest.webmanifest",
    openGraph: {
      type: "website",
      siteName: "Infomii",
      locale: locale,
      title,
      description,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [languagePath("/twitter-image", lang)],
    },
    // Search Console 等の所有権確認。トークンは env で差し替え（未設定なら出力しない）。
    ...((process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION)
      ? {
          verification: {
            ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
              ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
              : {}),
            ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
              ? { other: { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } }
              : {}),
          },
        }
      : {}),
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const lang = await landingLanguage();
  return (
    <html lang={lang === "zh" ? "zh-Hans" : lang} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* LP/blog 向け軽量セット。エディタ用フォントは EditorWebFonts で必要なルートだけ追加。 */}
        <link rel="stylesheet" href={MARKETING_GOOGLE_FONTS_HREF} />
      </head>
      <body className="font-sans lux-shell ds-app min-h-[100dvh] overflow-x-hidden bg-ds-bg text-ds-foreground antialiased [-webkit-tap-highlight-color:transparent]">
        <GoogleAnalytics />
        <AuthProvider>
          <Suspense fallback={null}>
            <ClientShellProvider>
              <SiteLanguage lang={lang}>
                <ButtonLiftProvider>{children}</ButtonLiftProvider>
              </SiteLanguage>
            </ClientShellProvider>
          </Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}
