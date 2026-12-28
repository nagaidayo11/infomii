"use client";

import { useSiteText } from "@/components/SiteLanguage";
import { InfomiiLoader } from "@/components/brand/InfomiiLoader";

type AppAuthBootScreenProps = {
  /** Tab shell for dashboard routes; minimal chrome for editor */
  variant?: "tabs" | "editor";
  recoverable?: boolean;
  onRetry?: () => void;
  onLogin?: () => void;
};

/**
 * App WebView boot state while auth/session scope resolves.
 * Uses the same infomii stroke loader as PC.
 */
export function AppAuthBootScreen({
  recoverable = false,
  onRetry,
  onLogin,
}: AppAuthBootScreenProps) {
  const tr = useSiteText();

  return (
    <div
      className="app-auth-boot app-ambient-bg flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-4"
      role="status"
      aria-busy="true"
      aria-label={tr("起動中")}
    >
      <InfomiiLoader label={tr("読み込み中")} />
      {recoverable ? (
        <div className="mx-auto mt-6 w-full max-w-lg rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)]/92 p-4 shadow-sm">
          <p className="text-sm font-semibold text-[var(--app-text)]">{tr("読み込みに時間がかかっています")}</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--app-text-muted)]">
            {tr("通信状況を確認して、もう一度読み込み直してください。")}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRetry}
              className="app-pressable rounded-xl bg-[var(--app-accent)] px-3 py-2 text-sm font-semibold text-white"
            >
              {tr("再読み込み")}
            </button>
            <button
              type="button"
              onClick={onLogin}
              className="app-pressable rounded-xl border border-[var(--app-border)] bg-white px-3 py-2 text-sm font-semibold text-[var(--app-text)]"
            >
              {tr("ログインへ")}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
