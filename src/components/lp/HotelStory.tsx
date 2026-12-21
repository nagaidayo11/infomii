"use client";

import { SectionTyping } from "./SectionTyping";
import Image from "next/image";
import { useState } from "react";
import type { HotelLpContent } from "@/lib/lp/vertical-data";
import { lpText } from "@/lib/lp/lp-text";
import type { SupportedLocale } from "@/lib/localized-content";
import { ScrollReveal, StaggerReveal } from "@/components/motion";
import s from "./HotelStory.module.css";

const settings = [
  ["01", "Wi-Fi接続", "客室のWi-Fi案内をスマホで読み取る宿泊客"],
  ["02", "朝食会場", "朝のレストランに並ぶ和朝食"],
  ["03", "客室フロア", "客室のドアが並ぶホテルの廊下"],
  ["04", "大浴場", "営業を休止している大浴場の入口"],
  ["05", "多言語案内", "ロビーでスマホの案内を確認する旅行者"],
  ["06", "フロント", "フロントでパソコンを使うスタッフ"],
];
const icons = [
  "M4 5h24v22H4zM4 12h24M13 12v15",
  "M6 24v-5L21 4l5 5-15 15H6ZM17 8l5 5M5 28h22",
  "M4 4h9v9H4zM19 4h9v9h-9zM4 19h9v9H4zM19 19h4v4h5v5M19 28h2M28 19h.1",
];

export function HotelStory({ lang, items, steps }: {
  lang: SupportedLocale;
  items: HotelLpContent["valuePoints"];
  steps: HotelLpContent["workflowSteps"];
}) {
  const tr = lpText(lang);
  const [active, setActive] = useState(0);
  const [photo, place, alt] = settings[active];
  return (
    <>
      <section id="operations" className={s.story}>
        <ScrollReveal>
          <p className={s.label}>{tr("ホテルの現場で")}</p>
          <h2><SectionTyping text={tr("よくある質問に、\n写真とことばで先回り。")} /></h2>
        </ScrollReveal>
        <div data-after-typing="" className={s.split}>
          <ScrollReveal className={s.stage}>
            <Image key={photo} src={`/lp/story/${photo}.webp`} unoptimized fill
              sizes="(min-width: 900px) 560px, 95vw" alt={tr(alt)} />
            <span key={place}>0{active + 1}　/　{tr(place)}</span>
          </ScrollReveal>
          <ScrollReveal className={s.list}>
            {items.map(({title, body}, i) => (
              <div key={title} className={s.item}>
                <button type="button" aria-expanded={active === i} aria-controls={`benefit-${i}`}
                  onClick={() => setActive(i)}>
                  <small>0{i + 1}</small>{title}<span aria-hidden>＋</span>
                </button>
                <div id={`benefit-${i}`} aria-hidden={active !== i}>
                  <p>{body}</p>
                </div>
              </div>
            ))}
          </ScrollReveal>
        </div>
      </section>
      <section id="how-it-works" className={s.night}>
        <div className={s.story}>
          <ScrollReveal>
            <p className={s.label}>{tr("はじめかた")}</p>
            <h2><SectionTyping text={tr("テンプレートから、\n客室に置くQRまで。")} /></h2>
          </ScrollReveal>
          <div data-after-typing="">
            <StaggerReveal className={s.steps} staggerDelay={0.14}>
              {steps.map(({step, title, desc}, i) => (
                <div key={step}>
                  <svg viewBox="0 0 32 32" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
                    <path d={icons[i]} />
                  </svg>
                  <small>STEP 0{step}</small>
                  <h3>{title}</h3>
                  <p>{desc}</p>
                </div>
              ))}
            </StaggerReveal>
          </div>
        </div>
      </section>
    </>
  );
}
