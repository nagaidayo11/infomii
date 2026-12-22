"use client";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const client = () => true;
const server = () => false;

/** Keep the server snapshot through hydration before reading browser-only state. */
export function useHydrated() {
  return useSyncExternalStore(subscribe, client, server);
}
