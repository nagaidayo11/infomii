"use client";

import type { CSSProperties } from "react";
import type { EditorCard } from "@/components/editor/types";
import { normalizeHexColor } from "@/lib/editor/saved-colors";

type DividerCardProps = {
  card: EditorCard;
  isSelected?: boolean;
  locale?: string;
};

const THICKNESS = [1, 2, 4, 6] as const;

function readThickness(value: unknown): (typeof THICKNESS)[number] {
  const n = typeof value === "number" ? value : Number(value);
  return THICKNESS.includes(n as (typeof THICKNESS)[number]) ? (n as (typeof THICKNESS)[number]) : 1;
}

/** 区切り線: 線のみ表示。外枠なし。 */
export function DividerCard({ card }: DividerCardProps) {
  const content = (card.content ?? {}) as Record<string, unknown>;
  const dashed = content.style === "dotted";
  const thickness = readThickness(content.thickness);
  const color = normalizeHexColor(typeof content.color === "string" ? content.color : "") ?? "#e2e8f0";
  const gradientTo = normalizeHexColor(
    typeof content.gradientTo === "string" ? content.gradientTo : "",
  );
  const lineStyle: CSSProperties =
    !dashed && gradientTo
      ? {
          height: thickness,
          backgroundImage: `linear-gradient(90deg, ${color}, ${gradientTo})`,
        }
      : {
          borderTopStyle: dashed ? "dashed" : "solid",
          borderTopWidth: thickness,
          borderTopColor: color,
        };

  return (
    <div className="flex h-full min-h-6 w-full items-center">
      <div className="w-full rounded-full" style={lineStyle} aria-hidden />
    </div>
  );
}
