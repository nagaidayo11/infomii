import { landingLanguage } from "@/lib/lp/language";
import { SiteLanguage } from "@/components/SiteLanguage";
import AppGroupLayout from "./AppGroupLayout";
export default async function Layout({ children }: { children: React.ReactNode }) {
  return <SiteLanguage lang={await landingLanguage()}><AppGroupLayout>{children}</AppGroupLayout></SiteLanguage>;
}
