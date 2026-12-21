import { landingLanguage } from "@/lib/lp/language";
import { SiteLanguage } from "@/components/SiteLanguage";
import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default async function LoginLayout({ children }: { children: React.ReactNode }) {
  return <SiteLanguage lang={await landingLanguage()}>{children}</SiteLanguage>;
}
