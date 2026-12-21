import type { ReactNode } from "react";
import { landingLanguage } from "@/lib/lp/language";
import { SiteLanguage } from "@/components/SiteLanguage";

/**
 * Guest live demos fill the iframe/viewport edge-to-edge so nested
 * `h-full` scroll areas (header + main) get a real height budget.
 */
export default async function GuestLiveLayout({ children }: { children: ReactNode }) {
  return (
    <SiteLanguage lang={await landingLanguage()}>
      <div className="fixed inset-0 flex flex-col overflow-hidden bg-white">{children}</div>
    </SiteLanguage>
  );
}
