"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import s from "./SectionTyping.module.css";

const readings: Record<string, string[]> = {
  質問: ["s", "し", "しつ", "しつもん"],
  写真: ["sh", "しゃ", "しゃしん"],
  先回り: ["s", "さき", "さきまわり"],
  客室: ["k", "きゃく", "きゃくしつ"],
  シティ: ["s", "し", "してぃ"],
  ホテル: ["h", "ほ", "ほてる"],
  小規模宿: ["sh", "しょう", "しょうきぼ", "しょうきぼやど"],
  登録: ["t", "とう", "とうろく"],
  案内: ["あ", "あん", "あんない"],
  運用: ["う", "うん", "うんよう"],
  現場: ["g", "げん", "げんば"],
  更新: ["k", "こう", "こうしん"],
  安心: ["あ", "あん", "あんしん"],
  無料: ["m", "む", "むりょう"],
};
const words = new RegExp(`(${Object.keys(readings).join("|")})`, "g");

export function SectionTyping({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset.state = "waiting";
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      el.dataset.state = "playing";
      observer.disconnect();
    }, { rootMargin: "0px 0px -5% 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={ref} className={s.title}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {timeline(text).map(({ word, keys, start, delay, hold }, i) => {
          if (word === "\n") return <br key={i} />;
          return (
            <span key={i} className={s.unit} style={{ "--at": delay + "ms", "--hold": hold + "ms" } as CSSProperties}>
              <span className={s.result}>{word}</span>
              {keys.map((key, j) => (
                <span key={key} className={s.key} style={{ transform: `scaleX(${Math.min(1, word.length / key.length)})`, animationDelay: start + j * 56 + "ms" }}>{key}</span>
              ))}
            </span>
          );
        })}
      </span>
    </span>
  );
}

function timeline(text: string) {
  let time = 160;
  const parts = text.split(words).flatMap(word => readings[word] ? [word] : Array.from(word));
  return parts.map(word => {
    const keys = readings[word] ?? [];
    const start = time;
    const delay = start + keys.length * 56;
    const hold = keys.length || word === "、" ? 100 : 48;
    time = delay + hold;
    return { word, keys, start, delay, hold };
  });
}
