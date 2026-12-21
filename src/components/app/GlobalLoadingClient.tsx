"use client";

import { usePathname } from "next/navigation";
import { OpeningBackdrop } from "@/components/lp/OpeningBackdrop";
import { InfomiiLoader } from "@/components/brand/InfomiiLoader";
import { useClientShell } from "@/components/app-shell/useClientShell";
import { useBootAutoReload } from "@/lib/boot-auto-reload";
import { siteText } from "@/lib/site/text";
import type { SupportedLocale } from "@/lib/localized-content";

function isLoginToDashboardBoot(path: string | null): boolean {
  return path === "/login" || path === "/dashboard" || path === "/auth/callback";
}

export function GlobalLoadingClient({ lang }: { lang: SupportedLocale }) {
  const path = usePathname();
  const { isAppShell } = useClientShell();
  const tr = siteText(lang);
  const showBootRecovery = useBootAutoReload(isLoginToDashboardBoot(path), isAppShell);
  if (path === "/" || path === "/lp/business") return <OpeningBackdrop label={tr("読み込み中")} />;
  return (
    <div className="grid min-h-[100dvh] place-items-center">
      <div className="flex flex-col items-center">
        <InfomiiLoader label={tr("読み込み中")} />
        {showBootRecovery ? (
          <button
            type="button"
            className="mt-4 text-sm font-medium text-emerald-700 underline underline-offset-2"
            onClick={() => window.location.reload()}
          >
            {tr("進まないときは再読み込み")}
          </button>
        ) : null}
      </div>
    </div>
  );
}
