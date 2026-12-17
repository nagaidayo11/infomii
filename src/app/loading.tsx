"use client";

import { usePathname } from "next/navigation";
import { OpeningBackdrop } from "@/components/lp/OpeningBackdrop";
import { InfomiiLoader } from "@/components/brand/InfomiiLoader";
export default function GlobalLoading() {
  const path = usePathname();
  if (path === "/" || path === "/lp/business") return <OpeningBackdrop />;
  return <div className="grid min-h-[100dvh] place-items-center"><InfomiiLoader /></div>;
}
