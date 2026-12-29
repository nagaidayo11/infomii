"use client";

import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/components/auth-provider";
import { hasSupabaseEnv } from "@/lib/supabase-config";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";

export const PROFILE_DISPLAY_NAME_UPDATED_EVENT = "infomii:profile-display-name-updated";

export function dispatchProfileDisplayNameUpdated(displayName: string | null): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<string | null>(PROFILE_DISPLAY_NAME_UPDATED_EVENT, { detail: displayName }),
  );
}

const ProfileDisplayContext = createContext({ displayName: null as string | null, loaded: false });

export function ProfileDisplayNameProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [profile, setProfile] = useState<{ userId: string; displayName: string | null } | null>(null);

  useEffect(() => {
    if (!userId) return;
    const currentUserId = userId;

    const controller = new AbortController();
    let active = true;
    const update = (name: string | null) => {
      if (active) setProfile({ userId: currentUserId, displayName: name?.trim() || null });
    };
    const onUpdated = (event: Event) => {
      window.clearTimeout(timeout);
      controller.abort();
      update((event as CustomEvent<string | null>).detail);
    };
    window.addEventListener(PROFILE_DISPLAY_NAME_UPDATED_EVENT, onUpdated);

    const supabase = hasSupabaseEnv ? getBrowserSupabaseClient() : null;
    const timeout = window.setTimeout(() => {
      controller.abort();
      update(null);
    }, 8000);

    async function load() {
      try {
        const result = await supabase?.from("profiles").select("display_name")
          .eq("user_id", currentUserId).abortSignal(controller.signal).maybeSingle();
        if (!controller.signal.aborted) update(result?.data?.display_name ?? null);
      } catch {
        if (!controller.signal.aborted) update(null);
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void load();
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timeout);
      window.removeEventListener(PROFILE_DISPLAY_NAME_UPDATED_EVENT, onUpdated);
    };
  }, [userId]);

  const loaded = !userId || profile?.userId === userId;
  return createElement(ProfileDisplayContext.Provider, {
    value: { displayName: loaded && userId ? profile?.displayName ?? null : null, loaded },
  }, children);
}

export function useProfileDisplayName() {
  return useContext(ProfileDisplayContext);
}
