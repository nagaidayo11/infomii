"use client";

import { useSiteText } from "@/components/SiteLanguage";
import s from "./InfomiiLoader.module.css";

// Each continuous pen stroke has its own normalized path length.
const strokes = [
  ["M6 9v34", 0],
  ["M18 20v23", 100],
  ["M18 31c0-15 19-16 19-2v14", 170],
  ["M61 8Q52 6 52 16V43", 270],
  ["M45 21h15", 390],
  ["M75 19c-14 0-14 25 0 25s14-25 0-25", 440],
  ["M95 20v23", 560],
  ["M95 30c0-14 16-14 16-2v15", 620],
  ["M111 30c0-14 16-14 16-2v15", 730],
  ["M139 20v23", 840],
  ["M151 20v23", 940],
] as const;

export function InfomiiDrawing({ loop = false }: { loop?: boolean }) {
  return (
      <svg aria-hidden viewBox="0 0 158 52" fill="none" strokeWidth="6" strokeLinecap="round">
        {strokes.map(([d, delay]) => (
          <path key={d} d={d} pathLength="1" stroke={delay >= 840 ? "#059669" : "#101c33"}
            style={{ animationDelay: (loop ? delay - 1200 : delay) + "ms" }} />
        ))}
        <circle cx="139" cy="9" r="3.4" fill="#059669" />
        <circle cx="151" cy="9" r="3.4" fill="#059669" />
      </svg>
  );
}

export function InfomiiLoader({ label }: { label?: string }) {
  const tr = useSiteText();
  return (
    <div role="status" className={s.loader}>
      <InfomiiDrawing loop />
      <span className="sr-only">{label ?? tr("読み込み中")}</span>
    </div>
  );
}
