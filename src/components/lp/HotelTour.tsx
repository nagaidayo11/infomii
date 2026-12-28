"use client";

import { InfomiiDrawing } from "@/components/brand/InfomiiLoader";
import { CardRenderer } from "@/components/cards/CardRenderer";
import type { EditorCard } from "@/components/editor/types";
import { GUEST_CARD_STACK_CLASS } from "@/lib/editor/card-width-mode";
import { PageHeader } from "@/components/public-page/PublicPageShell";
import { GuestBottomTabBar } from "@/components/guest/GuestBottomTabBar";
import { LocaleProvider } from "@/components/locale-context";
import type { GuestShellTab } from "@/lib/guest-shell";
import { localizeLp, lpText } from "@/lib/lp/lp-text";
import type { SupportedLocale } from "@/lib/localized-content";
import { useEffect, useMemo, useRef, useState } from "react";
import { useInView } from "framer-motion";
import s from "./HotelTour.module.css";

export function HotelIntro() {
  const intro = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const skip = () => intro.current?.setAttribute("hidden", "");
    if (location.hash || window.scrollY > 50) skip();
    const events = ["pointerdown", "keydown", "wheel", "touchmove"];
    events.forEach(event => window.addEventListener(event, skip, { once: true }));
    return () => events.forEach(event => window.removeEventListener(event, skip));
  }, []);
  return (
    <div ref={intro} aria-hidden className={s.intro}>
      <InfomiiDrawing />
    </div>
  );
}

const tabs: GuestShellTab[] = [
  { id: "home", type: "home", label: "ホーム", icon: "home", pageSlug: "home", enabled: true },
  { id: "front", type: "page", label: "フロント", icon: "phone", pageSlug: "front", enabled: true },
  { id: "wifi", type: "page", label: "Wi-Fi", icon: "wifi", pageSlug: "wifi", enabled: true },
];

const layouts = [
  { name: "写真ギャラリー", target: "wifi", hero: "overlay" },
  { name: "写真＋テキスト", target: "breakfast", hero: "stack" },
  { name: "表形式の館内案内", target: "breakfast", hero: "split" },
] as const;
function guideCards(index: number, lang: SupportedLocale): EditorCard[] {
  const tr = lpText(lang);
  const wifi = { title: tr("Wi-Fi案内"), ssid: "Aoba-Guest", password: "welcome2026", description: tr("客室・ロビーでご利用いただけます。") };
  const checkout = {
    title: tr("チェックアウト"), time: tr("11:00まで"), note: tr("1階フロントにカードキーをお返しください。"),
  };
  const breakfast = {
    title: tr("朝食ビュッフェ"), time: tr("6:30〜9:30（最終入場 9:15）"), location: tr("2階 レストラン"),
  };
  const front = { title: tr("フロント"), time: tr("24時間"), location: tr("1階 ロビー") };
  const photos = [breakfast, front].map((info, i) => ({
    title: info.title,
    mark: "bar",
    body: info.location + "\n" + info.time,
    image: i === 0 ? "/block-defaults/breakfast.webp" : "/block-defaults/check-in.webp",
  }));
  const table = index === 2;
  const story = index === 1;
  const titleColor = ["#085e51", "#694829", "#163756"][index];
  const cards: EditorCard[] = [];
  function add(id: string, type: EditorCard["type"], content: EditorCard["content"]) {
    cards.push({ id, type, content, order: cards.length,
      style: type === "hero" ? {} : { titleColor, innerBorderRadius: 8 } });
  }
  function gallery() {
    add("tiles", "image_tiles", {
      columns: 2, showLabels: true,
      items: photos.map(item => ({ src: item.image, alt: item.title, label: item.title })),
    });
  }
  function info(id: string, title: string, tone: string, rows: [string, string][]) {
    add(id, "info", {
      title, tone, layout: table ? "table" : "cards",
      rows: rows.map(([label, value]) => ({ label, value })),
    });
  }
  add("hero", "hero", {
    layout: layouts[index].hero, widthMode: "full", accentColor: titleColor,
    image: "/block-defaults/guest-room.webp",
    title: tr("ようこそ、ホテル青葉へ"), subtitle: tr("ご滞在中のご案内"),
  });
  if (index === 0) gallery();
  if (table) {
    info("wifi", wifi.title, "sky", [["SSID", wifi.ssid], [tr("パスワード"), wifi.password], [tr("利用場所"), wifi.description]]);
    gallery();
    add("breakfast", "schedule", {
      title: tr("館内の営業時間"), dynamicEnabled: false,
      items: [breakfast, front].map(item => ({
        day: item.title, time: item.time, label: item.location,
      })),
    });
    info("checkout", checkout.title, "slate", [[tr("時刻"), checkout.time], [tr("鍵の返却"), checkout.note]]);
  } else if (story) {
    add("wifi", "steps", {
      title: tr("Wi-Fiの接続手順"),
      items: [
        { title: tr("ネットワークを選択"), description: wifi.ssid },
        { title: tr("パスワードを入力"), description: wifi.password },
        { title: tr("接続を確認"), description: wifi.description },
      ],
    });
    add("breakfast", "photoSplit", { accentColor: "#ae7038", items: [photos[0]] });
    add("front", "photoSplit", { accentColor: "#ae7038", items: [photos[1]] });
    add("checkout", "checkout", checkout);
  } else {
    add("wifi", "wifi", wifi);
    info("front", front.title, "emerald", [[tr("場所"), front.location], [tr("受付"), front.time]]);
    add("breakfast", "dayTimeline", {
      title: tr("ご出発の朝"), accentColor: titleColor,
      items: [
        { time: "6:30", title: breakfast.title, description: breakfast.location + (lang === "ja" ? "・" : " · ") + breakfast.time },
        { time: checkout.time, title: checkout.title, description: checkout.note },
      ],
    });
  }
  return cards;
}

export function HotelTour({ lang, reduced, typingResult }: {
  lang: SupportedLocale;
  reduced: boolean;
  typingResult: "typed" | "skipped" | null;
}) {
  const tr = lpText(lang);
  const guides = useMemo(() => layouts.map((_, index) => guideCards(index, lang)), [lang]);
  const shownTabs = useMemo(() => localizeLp(tabs, lang), [lang]);
  const firstRun = useRef(true);
  const root = useRef<HTMLDivElement>(null);
  const visible = useInView(root, { amount: 0.35 });
  const [index, select] = useState(0);
  const [paused, pause] = useState(false);
  const { target } = layouts[index];
  const page = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState<number | null>(null);
  useEffect(() => {
    if (pending === null) return;
    const timeout = window.setTimeout(() => {
      select(pending);
      setPending(null);
    }, reduced ? 0 : 480);
    return () => clearTimeout(timeout);
  }, [pending, reduced]);

  function stop() {
    setPending(null);
    pause(true);
  }
  function changeLayout(next: number) {
    pause(true);
    setPending(next === index ? null : next);
    if (next === index) page.current?.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
  }
  const playing = typingResult !== null && visible && !reduced && !paused && pending === null;
  useEffect(() => {
    const el = page.current;
    const section = el?.querySelector<HTMLElement>(`[data-guest-card-id="${target}"]`);
    if (!playing || !el || !section) return;

    let cancelled = false;
    let timer = 0;
    let frame = 0;
    function start(finish = false) {
      if (cancelled || !el || !section) return;
      firstRun.current = false;
      const from = el.scrollTop;
      const bottom = el.scrollHeight - el.clientHeight;
      // Keep both legs visible even when the target is close to the last screen.
      const midway = Math.max(bottom * 0.4, Math.min(section.offsetTop - 16, bottom * 0.56));
      const to = finish ? bottom : Math.max(from, midway);
      const duration = finish ? 2600 : 2050;
      const startTime = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - startTime) / duration));
        el.scrollTop = from + (to - from) * (1 - Math.cos(Math.PI * t)) / 2;
        if (t < 1) frame = requestAnimationFrame(tick);
        else if (!finish && el.scrollHeight - el.clientHeight - el.scrollTop > 1) {
          timer = window.setTimeout(() => start(true), 2100);
        } else {
          timer = window.setTimeout(() => setPending((index + 1) % layouts.length), 3600);
        }
      };
      frame = requestAnimationFrame(tick);
    }
    // Let the phone finish entering before timing the first view.
    const entrance = root.current?.getAnimations().map(animation => animation.finished) ?? [];
    Promise.allSettled(entrance).then(() => {
      if (cancelled) return;
      const delay = firstRun.current && typingResult === "typed" ? 2000 : 2200;
      timer = window.setTimeout(start, delay);
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [playing, target, index, typingResult]);

  return (
    <div className={s.tour} ref={root} role="group" aria-label={tr("ゲスト向け案内の操作デモ")}>
      <div className={s.device}>
        <PageHeader embedded title={tr("ホテル青葉")} />
        <div key={index} ref={page} className={`${s.details} guest-page guest-content-gutter guest-page-main`} data-layout={index} data-leaving={pending !== null} tabIndex={0} aria-label={tr("ホテル青葉の館内案内")}
          onPointerDown={stop} onWheel={stop} onFocus={stop}>
          <div className={GUEST_CARD_STACK_CLASS}>
            <LocaleProvider value={lang}>
              <CardRenderer cards={guides[index]} appearAnimation={false} />
            </LocaleProvider>
          </div>
        </div>
        <div inert className="shrink-0">
          <GuestBottomTabBar tabs={shownTabs} currentSlug="home" locale={lang} previewMode />
        </div>
      </div>
      <div className={s.controls}>
        {layouts.map((item, i) => (
          <button key={item.name} type="button" className={s.dot} aria-label={tr(item.name)}
            aria-pressed={index === i} onClick={() => changeLayout(i)} />
        ))}
        {!reduced && <button type="button" aria-label={paused ? tr("自動再生を再開") : tr("自動再生を一時停止")}
          onClick={() => {
            if (paused) {
              if (page.current) page.current.scrollTop = 0;
            }
            if (paused) pause(false);
            else stop();
          }}>{paused ? "▶" : "Ⅱ"}</button>}
      </div>
    </div>
  );
}
