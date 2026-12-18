"use client";

import { usePathname } from "next/navigation";
import { OpeningBackdrop } from "@/components/lp/OpeningBackdrop";
import { InfomiiLoader } from "@/components/brand/InfomiiLoader";
import { useClientShell } from "@/components/app-shell/useClientShell";
import { useBootAutoReload } from "@/lib/boot-auto-reload";

function isLoginToDashboardBoot(path: string | null): boolean {
  return path === "/login" || path === "/dashboard" || path === "/auth/callback";
}

export default function GlobalLoading() {
  const path = usePathname();
  const { isAppShell } = useClientShell();
  const showBootRecovery = useBootAutoReload(isLoginToDashboardBoot(path), isAppShell);
  if (path === "/" || path === "/lp/business") return <OpeningBackdrop />;
  return (
    <div className="grid min-h-[100dvh] place-items-center">
      <div className="flex flex-col items-center">
        <InfomiiLoader />
        {showBootRecovery ? (
          <button
            type="button"
            className="mt-4 text-sm font-medium text-emerald-700 underline underline-offset-2"
            onClick={() => window.location.reload()}
          >
            進まないときは再読み込み
          </button>
        ) : null}
      </div>
    </div>
  );
}
