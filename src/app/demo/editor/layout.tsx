import { EditorWebFonts } from "@/components/seo/EditorWebFonts";

/** Demo editor uses the same optional typefaces as the signed-in editor. */
export default function DemoEditorLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <EditorWebFonts />
      {children}
    </>
  );
}
