import { landingLanguage } from "@/lib/lp/language";
import { SiteLanguage } from "@/components/SiteLanguage";

export default async function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return <SiteLanguage lang={await landingLanguage()}>{children}</SiteLanguage>;
}
