"use client";

import Link from "next/link";
import styles from "./LpHeroHotel.module.css";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui";
import { ClipReveal, WordReveal } from "@/components/lp/hotel/LpHotelMotion";
import { InfomiiWordmark } from "@/components/brand/InfomiiWordmark";
import {
  LP_HOTEL_CTA_LG_CLASS,
  LP_HOTEL_GRADIENT_TEXT_CLASS,
  LP_HOTEL_GLOW_RGBA,
  LP_HOTEL_RING_RGBA,
} from "@/lib/lp/hotel-accent";
import { LP_ASSET_VERSION } from "@/lib/lp/data";
import { LP_POP_HEADING_CLASS } from "@/lib/lp/typography";

const GUEST_PREVIEW_SRC = `/demo/guest-live?embed=1&fit=device&variant=infomii-hotel&lpv=${LP_ASSET_VERSION}&mock=2`;
const HERO_IMAGE_SRC = "/lp/hero/hotel-desk-qr.png";
const HERO_IMAGE_ALT =
  "ホテルフロントのQR案内。紙の館内案内に代わるスマホ向けインフォメーションの現場イメージ";

type LpHeroHotelProps = {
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

function GuestPhoneMock({ src }: { src: string }) {
  const screenRadius = "1.55rem";

  return (
    <div className={styles.phone}>
      <div
        className="pointer-events-none absolute -inset-8 -z-10 rounded-[3rem] blur-2xl"
        style={{
          background: `radial-gradient(circle at 50% 40%, ${LP_HOTEL_GLOW_RGBA}, transparent 62%)`,
        }}
        aria-hidden
      />
      <div
        className={styles.frame}
        style={{ boxShadow: `0 28px 64px rgba(15, 23, 42, 0.5), 0 0 0 1px ${LP_HOTEL_RING_RGBA}, inset 0 0 0 1px rgba(255, 255, 255, 0.06)` }}
      >
        <div
          className={styles.notch}
          aria-hidden
        />
        <div
          className={styles.screen}
          style={{
            borderRadius: screenRadius,
            clipPath: `inset(0 round ${screenRadius})`,
          }}
        >
          <iframe
            src={src}
            title="Infomii ゲスト画面プレビュー"
            className={styles.preview}
            loading="eager"
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Hotel LP hero: photo + copy + phone. Text entrance only — no parallax / float / draw frame.
 */
export function LpHeroHotel({
  ctaHref,
  demoEditorHref = "/demo/editor",
  eyebrow = "ホテル向け 案内運用OS",
  headlineLine1 = "ホテル案内を、",
  headlineLine2 = "現場が自分で回す。",
  h1 = "ホテル案内を、現場が自分で回す。",
  subline = "テンプレで数分公開。QR・多言語・チーム更新まで。",
  previewSrc = GUEST_PREVIEW_SRC,
}: LpHeroHotelProps) {
  const popHeadingClass = LP_POP_HEADING_CLASS;
  const reduceMotion = useReducedMotion();

  return (
    <section className={styles.hero}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static LP hero art */}
      <img
        src={HERO_IMAGE_SRC}
        alt={HERO_IMAGE_ALT}
        width={1536}
        height={1024}
        className={styles.photo}
        draggable={false}
      />

      <div
        className={styles.shade}
        aria-hidden
      />
      <div
        className={styles.bottomShade}
        aria-hidden
      />

      <div
        className={styles.leftGlow}
        aria-hidden
      />
      <div
        className={styles.rightGlow}
        aria-hidden
      />

      <div className={styles.container}>
        <div className={styles.grid}>
          <div className="max-w-2xl text-white">
            <ClipReveal delay={0.05} duration={0.7}>
              <p className="text-sm font-medium tracking-[0.14em] text-white/75 sm:tracking-[0.18em]">
                {eyebrow}
              </p>
            </ClipReveal>

            <ClipReveal delay={0.12} duration={0.85} className="mt-4">
              <p className={styles.wordmark}>
                <InfomiiWordmark tone="onDark" />
              </p>
            </ClipReveal>

            <div className={styles.headline}>
              <ClipReveal delay={0.22}>
                <span className={`block text-white ${popHeadingClass}`}>{headlineLine1}</span>
              </ClipReveal>
              <ClipReveal delay={0.32}>
                <span className={`block ${LP_HOTEL_GRADIENT_TEXT_CLASS} lg:whitespace-nowrap`}>
                  {headlineLine2}
                </span>
              </ClipReveal>
            </div>
            <h1 className="sr-only">{h1}</h1>

            <ClipReveal delay={0.42} className="mt-4">
              <p className={styles.subline}>
                <WordReveal text={subline} delay={0.44} />
              </p>
            </ClipReveal>

            <ClipReveal delay={0.52} className="mt-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Button
                  href={ctaHref}
                  size="lg"
                  className={`${LP_HOTEL_CTA_LG_CLASS} w-full sm:w-auto shadow-[0_0_28px_rgba(5,150,105,0.22)] hover:!shadow-[0_12px_36px_rgba(5,150,105,0.35)]`}
                >
                  無料で公開する
                </Button>
                <Link
                  href={demoEditorHref}
                  className="inline-flex min-h-[44px] items-center justify-center px-2 text-sm font-semibold text-emerald-100/90 underline-offset-4 transition hover:text-white hover:underline"
                >
                  30秒デモを見る
                </Link>
              </div>
              <p className={styles.ctaNote}>
                クレジットカード不要 · 登録だけで2ページまで公開
              </p>
            </ClipReveal>
          </div>

          <motion.div
            className={styles.mock}
            initial={reduceMotion ? false : { opacity: 0, y: 28 }}
            animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <GuestPhoneMock src={previewSrc} />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
