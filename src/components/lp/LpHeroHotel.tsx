"use client";

import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { typing } from "./typing";
import { HotelTour } from "./HotelTour";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { LP_HOTEL_CTA_LG_CLASS } from "@/lib/lp/hotel-accent";
import { LP_ASSET_VERSION } from "@/lib/lp/data";
import { lpText } from "@/lib/lp/lp-text";
import type { SupportedLocale } from "@/lib/localized-content";
import styles from "./LpHeroHotel.module.css";

const GUEST_PREVIEW_SRC = `/demo/guest-live?embed=1&fit=device&variant=infomii-hotel&lpv=${LP_ASSET_VERSION}&mock=2`;

type LpHeroHotelProps = {
  lang?: SupportedLocale;
  tour?: boolean;
  ctaHref: string;
  samplePageHref?: string;
  demoEditorHref?: string;
  eyebrow?: string;
  headlineLine1?: string;
  headlineLine2?: string;
  h1?: string;
  subline?: string;
  previewSrc?: string;
};

type TapPoint = { x: number; y: number; key: number };

function wait(ms: number, isCancelled: () => boolean) {
  return new Promise<void>((resolve) => {
    window.setTimeout(() => resolve(), ms);
    if (isCancelled()) resolve();
  });
}

function animateScroll(el: HTMLElement, top: number, isCancelled: () => boolean) {
  const start = el.scrollTop;
  const change = top - start;
  const duration = 1200;
  const t0 = performance.now();
  return new Promise<void>((resolve) => {
    const tick = (now: number) => {
      if (isCancelled()) {
        resolve();
        return;
      }
      const progress = Math.min(1, (now - t0) / duration);
      const eased = 1 - (1 - progress) ** 3;
      el.scrollTop = start + change * eased;
      if (progress < 1) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
}

function GuestPhoneMock({ src, reduceMotion, lang }: { src: string; reduceMotion: boolean; lang: SupportedLocale }) {
  const tr = useMemo(() => lpText(lang), [lang]);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [caption, setCaption] = useState(tr("ゲストが案内を開く"));
  const [tap, setTap] = useState<TapPoint | null>(null);

  useEffect(() => {
    if (reduceMotion) return;
    const iframe = iframeRef.current;
    if (!iframe) return;
    let cancelled = false;
    let started = false;
    const isCancelled = () => cancelled;

    const scrollerOf = () => {
      const doc = iframe.contentDocument;
      if (!doc) return null;
      return (
        doc.querySelector<HTMLElement>(".guest-page-main") ??
        (doc.scrollingElement as HTMLElement | null)
      );
    };

    const showTap = (needle: string) => {
      const root = scrollerOf();
      if (!root) return;
      const walker = iframe.contentDocument?.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      if (!walker) return;
      let node = walker.nextNode();
      while (node) {
        if (node.textContent?.includes(needle) && node.parentElement) {
          const rect = node.parentElement.getBoundingClientRect();
          if (rect.width > 8 && rect.top > 0 && rect.bottom < root.clientHeight) {
            setTap({
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
              key: Date.now(),
            });
            return;
          }
        }
        node = walker.nextNode();
      }
    };

    const run = async () => {
      if (started) return;
      started = true;
      await wait(600, isCancelled);
      while (!isCancelled()) {
        const el = scrollerOf();
        if (!el) {
          await wait(400, isCancelled);
          continue;
        }
        const max = Math.max(0, el.scrollHeight - el.clientHeight);
        setCaption(tr("ゲストが案内を開く"));
        setTap(null);
        await animateScroll(el, 0, isCancelled);
        await wait(1500, isCancelled);
        if (isCancelled()) break;

        setCaption(tr("朝食の案内を確認する"));
        await animateScroll(el, max * 0.32, isCancelled);
        showTap(tr("朝食"));
        await wait(1600, isCancelled);
        setTap(null);
        if (isCancelled()) break;

        setCaption(tr("Wi-Fiとチェックアウトへ進む"));
        await animateScroll(el, max * 0.82, isCancelled);
        await wait(1700, isCancelled);
        if (isCancelled()) break;

        setCaption(tr("先頭の案内に戻る"));
        await animateScroll(el, 0, isCancelled);
        await wait(1400, isCancelled);
      }
    };

    const onLoad = () => {
      void run();
    };
    iframe.addEventListener("load", onLoad);
    if (iframe.contentDocument?.readyState === "complete") onLoad();
    return () => {
      cancelled = true;
      iframe.removeEventListener("load", onLoad);
    };
  }, [tr, reduceMotion, src]);

  return (
    <div className={styles.mock}>
      <div className={styles.phone}>
        <div className={styles.reflection} aria-hidden />
        <div className={styles.frame}>
          <div className={styles.notch} aria-hidden />
          <div className={styles.screen}>
            <iframe
              ref={iframeRef}
              src={src}
              title={tr("Infomii ゲスト画面プレビュー")}
              className={styles.preview}
              loading="eager"
            />
            {tap ? (
              <span
                key={tap.key}
                className={styles.tap}
                style={{ left: tap.x, top: tap.y }}
                aria-hidden
              />
            ) : null}
          </div>
        </div>
      </div>
      <p className={styles.caption}>{reduceMotion ? tr("ゲスト向けの案内画面") : caption}</p>
    </div>
  );
}

// Each sequence shows the pending consonant, kana, then the selected IME candidate.
const phrases = [
  ["h ほ ほt ほて ほてr ほてる", "ホテル"],
  ["n の", "の"],
  ["k か かn かん かんな かんない", "館内"],
  ["あ あn あん あんな あんない", "案内"],
  ["w を", "を、"],
  ["s す すm すま すまh すまほ", "スマホ"],
  ["d で", "で"],
  ["。", "。"],
] as const;

function buildTypingFrames() {
  const frames: { at: number; line: number; fixed: string; input: string; selected: boolean }[] = [];
  let at = 3430;
  let fixed = "";
  let line = 0;
  for (const [keys, result] of phrases) {
    for (const input of keys.split(" ")) {
      frames.push({ at, line, fixed, input, selected: false });
      at += typing.key(input);
    }
    if (result !== keys.split(" ").at(-1)) {
      at += typing.conversion;
      frames.push({ at, line, fixed, input: result, selected: true });
      at += typing.selection;
    }
    fixed += result;
    if (result.endsWith("、")) {
      at += typing.pause;
      line++;
      fixed = "";
    }
  }
  return frames;
}
const typingFrames = buildTypingFrames();

function TypewriterHeadline({
  line1,
  line2,
  onFinish,
}: {
  line1: string;
  line2: string;
  onFinish: (result: "typed" | "skipped") => void;
}) {
  const glyphs = useMemo(() => Array.from(`${line1}\n${line2}`), [line1, line2]);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let timer = 0;
    let index = 0;
    const start = window.setTimeout(() => {
      const tick = () => {
        index += 1;
        setShown(index);
        if (index >= glyphs.length) {
          onFinish("typed");
          return;
        }
        timer = window.setTimeout(tick, glyphs[index] === "\n" ? 180 : 52);
      };
      tick();
    }, 3430);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(timer);
    };
  }, [glyphs, onFinish]);

  const visible = glyphs.slice(0, shown);
  const breakAt = visible.indexOf("\n");
  const first = (breakAt === -1 ? visible : visible.slice(0, breakAt)).join("");
  const second = breakAt === -1 ? "" : visible.slice(breakAt + 1).join("");
  const done = shown >= glyphs.length;
  const typingSecond = breakAt !== -1;

  return (
    <span className={styles.typing} data-done={done}>
      <span>
        <span className={styles.lineBox}>
          <span className={styles.finished}>{line1}</span>
          <span className={styles.draft}>
            {first}
            {!typingSecond && !done ? <span className={styles.composing} /> : null}
          </span>
        </span>
      </span>
      <span className={styles.headlineAccent}>
        <span className={styles.lineBox}>
          <span className={styles.finished}>{line2}</span>
          <span className={styles.draft}>
            {second}
            {typingSecond && !done ? <span className={styles.composing} /> : null}
          </span>
        </span>
      </span>
    </span>
  );
}

function TypingHeadline({ onFinish }: { onFinish: (result: "typed" | "skipped") => void }) {
  const root = useRef<HTMLSpanElement>(null);
  const [step, setStep] = useState(-1);
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const animation = node.getAnimations()[0];
    if (!animation) return onFinish("skipped");
    let timer: number;
    function advance() {
      if (animation.playState === "idle") return onFinish("skipped");
      const elapsed = Number(animation.currentTime ?? 0);
      const next = typingFrames.findIndex(frame => frame.at > elapsed);
      if (next === -1) {
        setStep(typingFrames.length);
        onFinish("typed");
        return;
      }
      setStep(next - 1);
      timer = window.setTimeout(advance, Math.max(10, typingFrames[next].at - elapsed));
    }
    advance();
    return () => clearTimeout(timer);
  }, [onFinish]);
  const frame = typingFrames[step];
  return (
    <span ref={root} className={styles.typing} data-done={step === typingFrames.length}>
      {["ホテルの館内案内を、", "スマホで。"].map((text, line) => (
        <span key={text} className={line ? styles.headlineAccent : undefined}>
          <span className={styles.lineBox}>
            <span className={styles.finished}>{text}</span>
            <span className={styles.draft}>
              {frame && frame.line > line && text}
              {frame?.line === line && <>
                {frame.fixed}<span className={styles.composing} data-selected={frame.selected}>{frame.input}</span>
              </>}
            </span>
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * Hotel LP hero: white field, mint type, and a phone whose guest page plays itself.
 */
export function LpHeroHotel({
  lang = "ja",
  tour = false,
  ctaHref,
  demoEditorHref = "/demo/editor",
  eyebrow = "ホテル向け 案内運用OS",
  headlineLine1 = "ホテルの館内案内を、",
  headlineLine2 = "スマホで。",
  h1 = "ホテルの館内案内を、スマホで。",
  subline = "QRコードで開ける館内案内を無料で作成。朝食時間やWi-Fi情報も、現場のスタッフが更新できます。",
  previewSrc = GUEST_PREVIEW_SRC,
}: LpHeroHotelProps) {
  const tr = lpText(lang);
  const reduceMotion = useReducedMotion();

  const [typingResult, setTypingResult] = useState<"typed" | "skipped" | null>(null);
  const ime = tour && headlineLine1 === "ホテルの館内案内を、" && headlineLine2 === "スマホで。";
  const animateHeadline = tour && !reduceMotion;

  return (
    <section className={styles.hero} data-tour={tour}>
      <div className={styles.glow} aria-hidden />
      <div className={styles.container}>
        <div className={styles.grid}>
          <div className={styles.copy} data-typing={animateHeadline && typingResult === null}>
            <p className={styles.eyebrow}>{eyebrow}</p>
            <div className={styles.headline} aria-hidden={tour}>
              {animateHeadline && ime ? <TypingHeadline onFinish={setTypingResult} /> : animateHeadline ? (
                <TypewriterHeadline line1={headlineLine1} line2={headlineLine2} onFinish={setTypingResult} />
              ) : (
                <>
                  <span className="block">{headlineLine1}</span>
                  <span className={`block ${styles.headlineAccent}`}>{headlineLine2}</span>
                </>
              )}
            </div>
            <h1 className="sr-only">{h1}</h1>
            <p className={styles.subline}>{subline}</p>
            <div className={styles.actions}>
              <Button href={ctaHref} size="lg" className={`${LP_HOTEL_CTA_LG_CLASS} w-full sm:w-auto`}>
                {tr("無料で公開する")}
              </Button>
              <Link
                href={demoEditorHref}
                className="inline-flex min-h-[44px] items-center justify-center px-2 text-sm font-semibold text-emerald-800 underline-offset-4 hover:underline"
              >
                {tr("30秒デモを見る")}
              </Link>
            </div>
            <p className={styles.ctaNote}>{tr("クレジットカード不要 · 登録だけで1ページ公開")}</p>
          </div>

          {tour ? (
            <HotelTour lang={lang} reduced={reduceMotion} typingResult={animateHeadline ? typingResult : "skipped"} />
          ) : (
            <GuestPhoneMock src={previewSrc} reduceMotion={reduceMotion} lang={lang} />
          )}
        </div>
      </div>
    </section>
  );
}
