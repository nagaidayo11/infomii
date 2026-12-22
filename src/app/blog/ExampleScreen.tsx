"use client";

import { localizeDemoText } from "@/lib/demo/localize-demo";
import { useRef } from "react";
import { GuestCardPageView } from "@/components/guest/GuestCardPageView";
import type { EditorCard } from "@/components/editor/types";
import type { GuestShellConfig } from "@/lib/guest-shell";
import s from "./journal.module.css";

export function ExampleScreen({ title, cards, shell, lang }: {
  lang: import("@/lib/localized-content").SupportedLocale;
  title: string;
  cards: EditorCard[];
  shell: GuestShellConfig;
}) {
  const screen = useRef<HTMLDivElement>(null);
  function jump(id: string) {
    const pane = screen.current?.querySelector(".guest-page-main");
    const target = pane?.querySelector(`[data-guest-card-id="${CSS.escape(id)}"]`);
    if (!pane || !target) return;
    pane.scrollTop += target.getBoundingClientRect().top - pane.getBoundingClientRect().top - 16;
  }

  return (
    <div ref={screen} className={s.screen} data-phone-screen="" role="group"
      aria-label={title}
      onClickCapture={(event) => {
        const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#example-"]');
        if (!link) return;
        event.preventDefault();
        event.stopPropagation();
        jump(link.hash.slice(1));
      }}>
      <GuestCardPageView
        title={localizeDemoText("ホテル青葉", lang)}
        cards={cards}
        initialLocale={lang}
        localeLocked
        isEmbed
        embedFit="device"
        preview
        currentSlug={cards[0].id}
        guestShell={shell}
        onPreviewTab={(tab) => jump(tab.id)}
        localizedTitles={{ en: "Hotel Aoba", ko: "호텔 아오바", "zh-TW": "青葉飯店", zh: "青叶酒店" }}
      />
    </div>
  );
}
