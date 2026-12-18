"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { usePathname } from "next/navigation";

export type ButtonLiftValue = { liftEnabled: boolean };

export const ButtonLiftContext = createContext<ButtonLiftValue>({ liftEnabled: true });

export function useButtonLift() {
  return useContext(ButtonLiftContext);
}

/**
 * LP（/lp/*）・ブログ・編集（/editor*）ではホバー浮きを切り、ヘッダーCTAを同じ拡大と影にする。
 * それ以外ではボタンに浮きを付ける。ネイティブの button は `.app-button-native` と併用（globals.css）。
 */
export function ButtonLiftProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const liftEnabled = useMemo(() => {
    if (!pathname) return true;
    if (pathname.startsWith("/lp/")) return false;
    if (pathname.startsWith("/blog")) return false;
    if (pathname.startsWith("/editor")) return false;
    return true;
  }, [pathname]);

  useEffect(() => {
    document.documentElement.dataset.appButtonlift = liftEnabled ? "true" : "false";
    return () => {
      delete document.documentElement.dataset.appButtonlift;
    };
  }, [liftEnabled]);

  return <ButtonLiftContext.Provider value={{ liftEnabled }}>{children}</ButtonLiftContext.Provider>;
}
