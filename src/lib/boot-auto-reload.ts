"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const WEB_BOOT_AUTO_RELOAD_MS = 6_000;
const APP_BOOT_AUTO_RELOAD_MS = 7_000;
const BOOT_RECOVERY_MS = 14_000;
const BOOT_AUTO_RELOAD_COOLDOWN_MS = 60_000;

function bootAutoReloadKey(pathname: string | null): string {
  return `infomii-app-boot-auto-reload:${pathname ?? "/dashboard"}`;
}

/**
 * Refresh the current document while the boot loader is on screen.
 * `location.replace` with the same URL does not reload, so the logo keeps looping.
 */
export function reloadCurrentBootRoute(pathname: string | null): boolean {
  if (typeof window === "undefined") return false;
  try {
    const key = bootAutoReloadKey(pathname);
    const lastReloadedAt = Number(window.sessionStorage.getItem(key) ?? "0");
    if (Number.isFinite(lastReloadedAt) && Date.now() - lastReloadedAt < BOOT_AUTO_RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(key, String(Date.now()));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

/** Keep reloading while the boot loader stays up, including after the cooldown. */
export function useBootAutoReload(active: boolean, isAppShell: boolean): boolean {
  const pathname = usePathname();
  const [showRecovery, setShowRecovery] = useState(false);

  if (!active && showRecovery) setShowRecovery(false);
  useEffect(() => {
    if (!active) return;

    let reloadTimer = 0;
    const armReload = (delay: number) => {
      window.clearTimeout(reloadTimer);
      reloadTimer = window.setTimeout(() => {
        if (reloadCurrentBootRoute(pathname)) return;
        setShowRecovery(true);
        const lastReloadedAt = Number(window.sessionStorage.getItem(bootAutoReloadKey(pathname)) ?? "0");
        const elapsed = Number.isFinite(lastReloadedAt) ? Date.now() - lastReloadedAt : BOOT_AUTO_RELOAD_COOLDOWN_MS;
        armReload(Math.max(250, BOOT_AUTO_RELOAD_COOLDOWN_MS - elapsed));
      }, delay);
    };

    armReload(isAppShell ? APP_BOOT_AUTO_RELOAD_MS : WEB_BOOT_AUTO_RELOAD_MS);
    const recoveryTimer = window.setTimeout(() => setShowRecovery(true), BOOT_RECOVERY_MS);
    return () => {
      window.clearTimeout(reloadTimer);
      window.clearTimeout(recoveryTimer);
    };
  }, [active, isAppShell, pathname]);

  return showRecovery;
}
