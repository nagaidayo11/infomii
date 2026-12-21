import { landingLanguage } from "@/lib/lp/language";
import { SiteLanguage } from "@/components/SiteLanguage";
import { EditorWebFonts } from "@/components/seo/EditorWebFonts";

/** Demo editor uses the same optional typefaces as the signed-in editor. */
export default async function DemoEditorLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteLanguage lang={await landingLanguage()}>
      <EditorWebFonts />
      {children}
    </SiteLanguage>
  );
}
