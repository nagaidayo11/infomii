import { landingLanguage } from "@/lib/lp/language";
import { SiteLanguage } from "@/components/SiteLanguage";

export default async function DemoGuestLayout({ children }: { children: React.ReactNode }) {
  return <SiteLanguage lang={await landingLanguage()}>{children}</SiteLanguage>;
}
