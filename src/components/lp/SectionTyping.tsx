"use client";

import { useLayoutEffect, useRef, useMemo, useState } from "react";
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

// Share one passive listener across all pending headings. A short rolling
// window catches both single jumps and flicks spread over several frames.
const pending = new Set<HTMLElement>();
const samples: { time: number; y: number }[] = [];

function onScroll() {
  const time = performance.now();
  const y = window.scrollY;
  while (samples.length > 1 && samples[1].time < time - 180) samples.shift();
  const start = samples[0];
  samples.push({ time, y });
  if (!start || Math.abs(y - start.y) < Math.min(280, window.innerHeight * 0.3)) return;

  // Release only the content below the heading. The typewriter keeps its own clock.
  for (const heading of pending) {
    if (heading.hasAttribute("data-show-body")) continue;
    const rect = heading.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) heading.dataset.showBody = "";
  }
}

function watchScroll(heading: HTMLElement) {
  if (!pending.size) {
    samples.push({ time: performance.now(), y: window.scrollY });
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  pending.add(heading);
  return () => {
    pending.delete(heading);
    if (!pending.size) {
      window.removeEventListener("scroll", onScroll);
      samples.length = 0;
    }
  };
}

export function SectionTyping({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const parts = useMemo(() => timeline(text), [text]);
  const [elapsed, setElapsed] = useState(Infinity);

  useLayoutEffect(() => {
    const el = ref.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!el) return;
    el.dataset.state = "done";
    if (!window.IntersectionObserver || motion.matches) return;
    let timer: number;
    const times = parts.flatMap(part => [
      ...part.keys.map(key => key.start), part.delay, part.delay + part.hold,
    ]);
    // A deep link or restored scroll position can put the heading above the viewport.
    if (el.getBoundingClientRect().bottom <= 0) return;
    el.dataset.state = "waiting";
    let started = false;
    const observer = new IntersectionObserver(entries => {
      // An anchor can scroll straight to the section body without intersecting the title.
      if (el.getBoundingClientRect().bottom <= 0) return finish();
      if (started || !entries.some(entry => entry.target === el && entry.isIntersecting)) return;
      started = true;
      const start = performance.now();
      function tick() {
        const now = performance.now() - start;
        const next = times.find(time => time > now);
        if (next === undefined) return finish();
        setElapsed(now);
        timer = window.setTimeout(tick, Math.ceil(next - now));
      }
      tick();
    }, { rootMargin: "0px 0px -5% 0px" });
    const stopWatching = watchScroll(el);
    const section = el.closest("section");
    function stop() {
      observer.disconnect();
      clearTimeout(timer);
      stopWatching();
      section?.removeEventListener("focusin", finish);
      motion.removeEventListener("change", finish);
    }
    function finish() {
      stop();
      if (el) el.dataset.state = "done";
      setElapsed(Infinity);
    }
    section?.addEventListener("focusin", finish);
    motion.addEventListener("change", finish);
    observer.observe(el);
    if (section) observer.observe(section);
    return () => {
      stop();
      el.removeAttribute("data-state");
      el.removeAttribute("data-show-body");
    };
  }, [parts]);

  return (
    <span ref={ref} data-typed-heading="" className={s.title} data-state={elapsed === Infinity ? "done" : "playing"}>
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
