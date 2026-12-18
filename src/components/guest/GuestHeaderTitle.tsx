"use client";

import type { CSSProperties } from "react";
import { resolveFontSize } from "@/components/editor/types";
import { OverflowMarquee } from "./OverflowMarquee";

/** Unset header title stays at the original 15px. */
export function headerTitleStyle(font?: { fontFamily?: string; fontSize?: string }): CSSProperties {
  const sized = font?.fontSize ? resolveFontSize(font.fontSize) : undefined;
  return {
    fontSize: sized ?? "0.9375rem",
    fontWeight: 700,
    lineHeight: 1.25,
    letterSpacing: "-0.025em",
    ...(font?.fontFamily ? { fontFamily: font.fontFamily } : {}),
  };
}

export function GuestHeaderTitle({
  title,
  className = "",
  as: Tag = "h1",
  style,
}: {
  title: string;
  className?: string;
  as?: "h1" | "div";
  style?: CSSProperties;
}) {
  return (
    <Tag className={"min-w-0 flex-1 overflow-hidden " + className} style={style}>
      <OverflowMarquee text={title} style={style} />
    </Tag>
  );
}
