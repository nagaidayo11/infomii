"use client";

import { InfomiiLoader } from "@/components/brand/InfomiiLoader";

type AppPageLoadingProps = {
  label?: string;
  /** Fill the remaining viewport under tab chrome. */
  fill?: boolean;
  className?: string;
};

/** App shell loading — same infomii stroke animation as the PC boot screen. */
export function AppPageLoading({ label, fill = true, className = "" }: AppPageLoadingProps) {
  return (
    <div
      className={
        "app-page-loading flex w-full flex-col items-center justify-center " +
        (fill ? "min-h-[min(28rem,calc(100dvh-12rem))]" : "py-10") +
        (className ? ` ${className}` : "")
      }
    >
      <InfomiiLoader label={label} />
    </div>
  );
}
