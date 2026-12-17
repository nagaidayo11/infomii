"use client";

import { useEffect, useRef, useMemo, useState } from "react";
import s from "./SectionTyping.module.css";

import { typing } from "./typing";

const readings: Record<string, string> = {
  質問: "しつもん", 写真: "しゃしん", 先回り: "さきまわり", 客室: "きゃくしつ",
  シティ: "してぃ", ホテル: "ほてる", 小規模宿: "しょうきぼやど", 登録: "とうろく",
  案内: "あんない", 運用: "うんよう", 現場: "げんば", 更新: "こうしん",
  安心: "あんしん", 無料: "むりょう", 紙: "かみ", 置く: "おく",
  軽さ: "かるさ", 確かめる: "たしかめる", 始め: "はじめ",
  テンプレート: "てんぷれーと", ページ: "ぺーじ",
};
const words = new RegExp(`(${Object.keys(readings).join("|")})`, "g");
const initials: Record<string, string> = {
  ん: "n", を: "w",
  し: "sh", ち: "ch", つ: "ts", じ: "j", きゃ: "ky", しゃ: "sh", しょ: "sh", てぃ: "th", りょ: "ry",
};
for (const row of ["kかきくけこ","gがぎぐげご","sさすせそ","tたてと","dだでど","nなにぬねの","hはひふへほ","bばびぶべぼ","pぱぴぷぺぽ","mまみむめも","yやゆよ","rらりるれろ","wわ"]) {
  for (const kana of row.slice(1)) initials[kana] = row[0];
}

export function SectionTyping({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const parts = useMemo(() => timeline(text), [text]);
  const [elapsed, setElapsed] = useState(Infinity);

  useEffect(() => {
    const el = ref.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!el || !window.IntersectionObserver || motion.matches) return;
    let timer: number;
    const times = parts.flatMap(part => [
      ...part.keys.map(key => key.start), part.delay, part.delay + part.hold,
    ]);
    el.dataset.state = "waiting";
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      const start = performance.now();
      function tick() {
        const now = performance.now() - start;
        const next = times.find(time => time > now);
        setElapsed(next === undefined ? Infinity : now);
        if (next !== undefined) timer = window.setTimeout(tick, Math.ceil(next - now));
      }
      tick();
    }, { rootMargin: "0px 0px -5% 0px" });
    function finish() {
      observer.disconnect();
      clearTimeout(timer);
      el?.removeAttribute("data-state");
      setElapsed(Infinity);
    }
    motion.addEventListener("change", finish);
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      motion.removeEventListener("change", finish);
    };
  }, [parts]);

  return (
    <span ref={ref} className={s.title} data-state={elapsed === Infinity ? "done" : "playing"}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {parts.map(({ word, keys, delay, hold }, i) => {
          if (word === "\n") return <br key={i} />;
          const confirmed = elapsed >= delay;
          const input = !confirmed && keys.find(k => elapsed >= k.start && elapsed < k.start + k.duration);
          const active = confirmed && elapsed < delay + hold;
          return (
            <span key={i} className={s.unit} data-convert={!!readings[word]}>
              <span className={s.result} data-active={active} style={{ visibility: confirmed ? "visible" : "hidden" }}>{word}</span>
              {input && (
                <span className={s.key}>
                  {input.key}
                </span>
              )}
            </span>
          );
        })}
      </span>
    </span>
  );
}

function timeline(text: string) {
  let time = typing.pause;
  const parts = text.split(words).flatMap(word => readings[word] ? [word] : Array.from(word));
  return parts.map(word => {
    const keys: { key: string; start: number; duration: number }[] = [];
    function push(key: string, extra = 0) {
      const duration = typing.key(key) + extra;
      keys.push({ key, start: time, duration });
      time += duration;
    }
    const reading = readings[word] ?? word;
    let prefix = "";
    for (const kana of reading.match(/.[ゃゅょぃ]?/gu) ?? []) {
      const initial = initials[kana];
      if (initial) push(prefix + initial);
      prefix += kana;
      if (reading !== word) push(prefix, prefix === reading ? typing.conversion : 0);
    }
    const delay = time;
    const hold = readings[word] ? typing.selection : typing.key(word);
    time += hold + (word === "、" ? typing.pause : 0);
    return { word, keys, delay, hold };
  });
}
