import { ArticleSearch } from "./ArticleSearch";
import { exampleFor } from "./examples";
import Image from "next/image";
import Link from "next/link";
import {
  BLOG_CATEGORIES,
  getPostCategories,
  type BlogPostMeta,
} from "@/lib/blog";
import s from "./journal.module.css";

import { thumbnail, topicFor } from "./topics";
import { GuestCardPageView } from "@/components/guest/GuestCardPageView";
import type { EditorCard } from "@/components/editor/types";
import type { GuestShellConfig } from "@/lib/guest-shell";
import { BRAND_ACCENT } from "@/lib/brand-accent";

export function Cover({
  post,
  large = false,
}: {
  post: BlogPostMeta;
  large?: boolean;
}) {
  return (
    <span className={s.cover}>
      <Image
        src={thumbnail(post.slug)}
        fill
        priority={large}
        sizes={
          large
            ? "(min-width: 900px) 620px, 100vw"
            : "(min-width: 900px) 380px, 100vw"
        }
        alt=""
      />
    </span>
  );
}

export function Topics({ active }: { active?: string }) {
  return (
    <nav aria-label="記事のカテゴリー" className={s.topics}>
      <Link aria-current={!active ? "page" : undefined} href="/blog">
        すべて
      </Link>
      {BLOG_CATEGORIES.map((c) => (
        <Link
          key={c.id}
          aria-current={active === c.id ? "page" : undefined}
          href={`/blog/category/${c.id}`}
        >
          {c.label}
        </Link>
      ))}
    </nav>
  );
}

export function Articles({
  posts,
  searchable,
  featured,
}: {
  posts: BlogPostMeta[];
  searchable?: boolean;
  featured?: boolean;
}) {
  const cards = posts.map((post) => (
    <li key={post.slug}>
      <Link href={`/blog/${post.slug}`}>
        <Cover post={post} />
        <span className={s.meta}>
          {getPostCategories(post.slug)[0]?.label ?? "館内案内"}
          <time>{post.updated ?? post.date}</time>
        </span>
        <strong>{post.title}</strong>
        <span className={s.summary}>{post.description}</span>
      </Link>
    </li>
  ));
  if (!searchable) return <ul className={s.cards}>{cards}</ul>;
  return (
    <ArticleSearch
      featured={featured}
      index={posts.map((post) => post.title + " " + post.description)}
    >
      {cards}
    </ArticleSearch>
  );
}

type Localized = { ja: string; en: string; ko: string; zh: string };
type ExampleRow = { label: Localized; value: Localized };

const copy = {
  noticeTitle: { ja: "ご確認ください", en: "Please check", ko: "확인해 주세요", zh: "请确认" },
  steps: { ja: "手順", en: "Steps", ko: "이용 절차", zh: "步骤" },
  checklist: { ja: "当日の確認", en: "Before you go", ko: "당일 확인", zh: "当天确认" },
  gallery: { ja: "写真で見る", en: "In photos", ko: "사진으로 보기", zh: "图片介绍" },
  table: { ja: "項目別のご案内", en: "Service details", ko: "항목별 안내", zh: "分项指南" },
  info: { ja: "ご案内", en: "Information", ko: "안내", zh: "指南" },
  more: { ja: "あわせて", en: "Also", ko: "함께 확인", zh: "另外" },
  hours: { ja: "時間と場所", en: "Hours and place", ko: "시간과 장소", zh: "时间与地点" },
  contact: { ja: "フロントへ", en: "Front desk", ko: "프런트", zh: "前台" },
  home: { ja: "ホーム", en: "Home", ko: "홈", zh: "首页" },
  guide: { ja: "案内", en: "Guide", ko: "안내", zh: "指南" },
  front: { ja: "フロント", en: "Front desk", ko: "프론트", zh: "前台" },
  wifi: { ja: "Wi-Fi", en: "Wi-Fi", ko: "Wi-Fi", zh: "Wi-Fi" },
};

const GALLERY = [
  { src: "/block-defaults/breakfast.webp", alt: "朝食会場" },
  { src: "/block-defaults/public-bath.webp", alt: "大浴場" },
  { src: "/block-defaults/lobby.webp", alt: "ロビー" },
  { src: "/block-defaults/garden.webp", alt: "庭" },
  { src: "/block-defaults/guest-room.webp", alt: "客室" },
  { src: "/block-defaults/restaurant.webp", alt: "レストラン" },
  { src: "/block-defaults/lounge.webp", alt: "ラウンジ" },
  { src: "/block-defaults/check-in.webp", alt: "フロント" },
];

function jaOf(field: Localized | string): string {
  return typeof field === "string" ? field : field.ja;
}

function pickPhotos(slug: string, count: number) {
  const start = [...slug].reduce((sum, char) => sum + char.charCodeAt(0), 0) % GALLERY.length;
  return Array.from({ length: count }, (_, index) => GALLERY[(start + index) % GALLERY.length]);
}

function heroCard(order: number, title: Localized, image: string, stacked: boolean): EditorCard {
  return {
    id: "example-hero",
    order,
    type: "hero",
    content: {
      title,
      image,
      layout: stacked ? "stack" : "overlay",
      widthMode: "full",
    },
  };
}

function accentSplit(order: number, rows: ExampleRow[], cover: string, second: string): EditorCard {
  const pair = rows.slice(0, 2);
  return {
    id: "example-split",
    order,
    type: "photoSplit",
    content: {
      accentColor: BRAND_ACCENT,
      items: pair.map((row, index) => ({
        image: index === 0 ? cover : second,
        imageAlt: jaOf(row.label),
        title: row.label,
        body: row.value,
        reverse: index === 1,
        mediaSize: "md",
        align: "left",
        valign: "center",
        mark: "bar",
      })),
    },
  };
}

function galleryCard(order: number, slug: string, rows: ExampleRow[]): EditorCard {
  const photos = pickPhotos(slug, Math.min(4, Math.max(rows.length, 2)));
  return {
    id: "example-gallery",
    order,
    type: "image_tiles",
    content: {
      title: copy.gallery,
      columns: 2,
      showLabels: true,
      layout: "caption",
      items: photos.map((photo, index) => ({
        src: photo.src,
        label: rows[index]?.label ?? { ja: photo.alt, en: photo.alt, ko: photo.alt, zh: photo.alt },
        linkEnabled: false,
        linkType: "page" as const,
        pageSlug: "",
        link: "",
      })),
    },
  };
}

function infoCard(order: number, rows: ExampleRow[], table: boolean, id = "example-info"): EditorCard {
  return {
    id,
    order,
    type: "info",
    content: {
      title: table ? copy.table : copy.info,
      layout: table ? "table" : "cards",
      tone: table ? "sky" : "emerald",
      rows,
    },
  };
}

function shellFor(slug: string, hamburger: boolean): GuestShellConfig {
  const tabs: GuestShellConfig["tabs"] = [
    {
      id: "home",
      type: "home",
      label: copy.home,
      enabled: true,
      pageSlug: slug,
      icon: "home",
    },
    {
      id: "guide",
      type: "page",
      label: copy.guide,
      enabled: true,
      pageSlug: slug,
      icon: "page",
    },
    {
      id: "front",
      type: "phone",
      label: copy.front,
      enabled: true,
      phone: "03-1234-5678",
      icon: "phone",
    },
  ];
  if (hamburger) {
    tabs.push({
      id: "wifi",
      type: "page",
      label: copy.wifi,
      enabled: true,
      pageSlug: slug,
      icon: "wifi",
    });
  }
  return {
    enabled: true,
    navStyle: hamburger ? "hamburger" : "tabs",
    tabs,
  };
}

export function Example({ slug }: { slug: string }) {
  const topic = topicFor(slug);
  const example = exampleFor(slug, topic);
  if (!example) return null;
  const { layout, tip } = topic;
  const title = example.title.ja;
  const rows = example.rows as ExampleRow[];
  const cover = thumbnail(slug);
  const photos = pickPhotos(slug, 4);
  const hamburger = layout === "story" || layout === "desk";
  const notice: EditorCard = {
    id: "example-notice",
    order: 4,
    type: "notice",
    content: {
      title: copy.noticeTitle,
      body: tip,
      variant: layout === "desk" ? "warning" : "info",
    },
  };
  let cards: EditorCard[];
  let blockList: string;
  if (layout === "story") {
    cards = [
      heroCard(0, example.title, cover, true),
      accentSplit(1, rows, cover, photos[1].src),
      galleryCard(2, slug, rows),
      ...(rows.length > 2
        ? [
            infoCard(3, rows.slice(2), false, "example-more"),
          ]
        : []),
      notice,
    ];
    blockList = [
      "トップ写真",
      "縦アクセントバー",
      "写真ギャラリー",
      rows.length > 2 ? "項目リスト" : "",
      "お知らせ",
      "右上のハンバーガー",
    ]
      .filter(Boolean)
      .join(" ＋ ");
  } else if (layout === "steps") {
    cards = [
      heroCard(0, example.title, cover, false),
      {
        id: "example-steps",
        order: 1,
        type: "steps",
        content: {
          title: copy.steps,
          items: rows.map((row) => ({
            title: row.label,
            description: row.value,
          })),
        },
      },
      {
        id: "example-check",
        order: 2,
        type: "checklist",
        content: {
          title: copy.checklist,
          items: rows.map((row) => ({
            text: `${jaOf(row.label)}：${jaOf(row.value)}`,
            checked: false,
          })),
        },
      },
      {
        id: "example-highlight",
        order: 3,
        type: "highlight",
        content: {
          title: copy.noticeTitle,
          body: tip,
          accent: "emerald",
        },
      },
    ];
    blockList = "トップ写真 ＋ 手順 ＋ チェックリスト ＋ アクセント枠 ＋ フッター";
  } else if (layout === "compare") {
    cards = [
      heroCard(0, example.title, cover, false),
      {
        id: "example-section",
        order: 1,
        type: "sectionTitle",
        content: {
          title: example.title,
          subtitle: tip,
          align: "left",
          showLine: true,
          accentColor: BRAND_ACCENT,
        },
      },
      infoCard(2, rows, true),
      {
        id: "example-tabs",
        order: 3,
        type: "tabs_info",
        content: {
          title: copy.more,
          defaultIndex: 0,
          accentColor: BRAND_ACCENT,
          imageWidthMode: "inset",
          tabs: rows.slice(0, 3).map((row, index) => ({
            label: jaOf(row.label),
            body: jaOf(row.value),
            imageSrc: photos[index].src,
          })),
        },
      },
    ];
    blockList = "トップ写真 ＋ 区切り見出し ＋ 表 ＋ タブ ＋ フッター";
  } else {
    cards = [
      heroCard(0, example.title, cover, false),
      infoCard(1, rows.slice(0, 2), false),
      {
        id: "example-hours",
        order: 2,
        type: "schedule",
        content: {
          title: copy.hours,
          dynamicEnabled: false,
          timezone: "Asia/Tokyo",
          rules: [],
          items: rows.map((row) => ({
            day: jaOf(row.label),
            time: "",
            label: jaOf(row.value),
          })),
        },
      },
      {
        id: "example-contact",
        order: 3,
        type: "contact_hub",
        content: {
          title: copy.contact,
          phone: "03-1234-5678",
          email: "",
          lineUrl: "",
          mapUrl: "",
          note: tip,
        },
      },
      galleryCard(4, slug, rows),
    ];
    blockList = "トップ写真 ＋ 項目リスト ＋ 時間表 ＋ 連絡先 ＋ 写真ギャラリー ＋ 右上のハンバーガー";
  }
  cards = cards.map((card, order) => ({ ...card, order }));
  return (
    <figure className={s.example} id="example">
      <figcaption>
        <div className={s.kicker}>Infomii のブロック構成例</div>
        <h2>{title}</h2>
        <p>{tip}</p>
        <p>{blockList}</p>
        <Link href="/lp/business">Infomiiのデモを見る →</Link>
      </figcaption>
      <div
        className={s.screen}
        data-phone-screen=""
        role="group"
        aria-label={title + "の表示例"}
      >
        <GuestCardPageView
          title="ホテル青葉"
          cards={cards}
          initialLocale="ja"
          localeLocked
          isEmbed
          embedFit="device"
          preview
          currentSlug={slug}
          guestShell={shellFor(slug, hamburger)}
          localizedTitles={{
            en: "Hotel Aoba",
            ko: "호텔 아오바",
            zh: "青叶酒店",
          }}
        />
      </div>
    </figure>
  );
}
