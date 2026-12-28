import { languagePath } from "@/lib/seo/locales";
import { landingLanguage } from "@/lib/lp/language";
import { siteText } from "@/lib/site/text";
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
import { ExampleScreen } from "./ExampleScreen";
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

export async function Topics({ active }: { active?: string }) {
  const lang = await landingLanguage();
  const tr = siteText(lang);
  return (
    <nav aria-label={tr("記事のカテゴリー")} className={s.topics}>
      <Link aria-current={!active ? "page" : undefined} href={languagePath("/blog", lang)}>
        {tr("すべて")}
      </Link>
      {BLOG_CATEGORIES.map((c) => (
        <Link
          key={c.id}
          aria-current={active === c.id ? "page" : undefined}
          href={languagePath(`/blog/category/${c.id}`, lang)}
        >
          {tr(c.label)}
        </Link>
      ))}
    </nav>
  );
}

export async function Articles({
  posts,
  searchable,
  featured,
}: {
  posts: BlogPostMeta[];
  searchable?: boolean;
  featured?: boolean;
}) {
  const lang = await landingLanguage();
  const tr = siteText(lang);
  const cards = posts.map((post) => (
    <li key={post.slug}>
      <Link href={languagePath(`/blog/${post.slug}`, lang)}>
        <Cover post={post} />
        <span className={s.meta}>
          {tr(getPostCategories(post.slug)[0]?.label ?? "館内案内")}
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

type Localized = { ja: string; en: string; ko: string; zh: string; "zh-TW": string };
type ExampleRow = { label: Localized; value: Localized };

const home = { ja: "ホーム", en: "Home", ko: "홈", "zh-TW": "首頁", zh: "首页" };
const details = { ja: "ご案内", en: "Details", ko: "안내", "zh-TW": "指南", zh: "指南" };
const more = { ja: "ご利用の前に", en: "Before you go", ko: "이용 전 안내", "zh-TW": "使用須知", zh: "使用须知" };
const steps = { ja: "手順", en: "Steps", ko: "이용 절차", "zh-TW": "步驟", zh: "步骤" };
const gallery = { ja: "館内写真", en: "Photos", ko: "시설 사진", "zh-TW": "設施照片", zh: "设施照片" };

type Icon = NonNullable<GuestShellConfig["tabs"][number]["icon"]>;
type Section = {
  card: EditorCard;
  name: string;
  label: Localized;
  icon: Icon;
};

function section(type: EditorCard["type"], name: string, label: Localized, icon: Icon,
  content: EditorCard["content"]): Section {
  return { name, label, icon, card: { type, id: "example-" + type, order: 0, content } };
}

// Use guest-facing photos inside the guide, keeping editorial artwork on the article.
const guidePhotos: Record<string, string> = {
  "ancillary-revenue-guide-placements": "room-service",
  "boutique-hotel-tone-guide": "cafe",
  "breakfast-guide-block-design": "breakfast",
  "business-hotel-guide-minimum": "guest-room",
  "checkin-congestion-guide-fix": "check-in",
  "checkin-guide-page-build": "lobby",
  "checkin-qr-placement-hotel": "lobby",
  "checkout-guide-reduce-calls": "check-in",
  "city-hotel-inbound-guide": "station",
  "digital-hotel-floor-map": "inn",
  "fireworks-event-stay-guide": "inn",
  "guest-info-clear-writing": "lobby",
  "guest-info-content-items": "inn",
  "guest-info-emergency-notice-kit": "facilities",
  "guest-info-inquiry-driven-improvement": "facilities",
  "guest-info-mobile-ux": "guest-room",
  "guest-info-multilingual-basics": "restaurant",
  "guest-info-proactive-complaint-guardrails": "guest-room",
  "guest-info-seasonal-content-swap": "garden",
  "guest-satisfaction-guide-touchpoints": "public-bath",
  "happy-hour-digital-notice": "restaurant-beer",
  "hotel-guide-pdf-vs-web": "station",
  "hotel-information-smartphone": "guest-room",
  "hotel-qr-guide": "guest-room",
  "hotel-restaurant-inroom-guide": "room-service",
  "how-to-create-hotel-guide": "inn",
  "inbound-complaint-guide-fix": "check-in",
  "inbound-efficiency-guide-flow": "station",
  "infomii-block-editor": "lounge",
  "infomii-features-overview": "support",
  "inquiry-reduction-playbook": "support",
  "large-bath-house-rules-guide": "public-bath",
  "minpaku-qr-guest-guide": "inn",
  "multilingual-qr-placement": "lobby",
  "obon-hotel-guide-checklist": "breakfast",
  "overnight-trouble-contact-guide": "lobby",
  "qr-content-landing-design": "inn",
  "repeat-guest-loyalty-messaging": "lounge",
  "resort-hotel-activity-guide": "sightseeing",
  "ryokan-onsen-guide-blocks": "private-bath",
  "self-checkin-hotel-guide": "check-in",
  "summer-family-hotel-guide": "garden",
  "typhoon-hotel-guest-notice": "inn",
  "unmanned-hotel-self-guide": "check-in",
  "wifi-qr-guide-setup": "guest-room",
};

const photoPairs: Record<string, [string, string]> = {
  "how-to-create-hotel-guide": ["check-in", "breakfast"],
  "infomii-block-editor": ["lounge", "coffee"],
  "boutique-hotel-tone-guide": ["cafe", "garden"],
  "digital-hotel-floor-map": ["public-bath", "check-in"],
};

function sectionsFor(slug: string, layout: ReturnType<typeof topicFor>["layout"], rows: ExampleRow[]) {
  const [a, b, c, d] = rows;
  const info = (items: ExampleRow[], table = false, title = details) =>
    section("info", table ? "項目別の表" : "情報カード", title, "page", {
      title, rows: items, layout: table ? "table" : "cards", tone: table ? "sky" : "emerald",
    });
  const notice = (row: ExampleRow, warning = false) =>
    section("notice", "お知らせ", row.label, "menu", {
      title: row.label, body: row.value, variant: warning ? "warning" : "info",
    });
  const flow = (items: ExampleRow[]) => section("steps", "手順ガイド", steps, "menu", {
    title: steps, items: items.map(row => ({ title: row.label, description: row.value })),
  });
  if (["hotel-qr-guide", "business-hotel-guide-minimum", "guest-info-mobile-ux"].includes(slug)) {
    const wifi = { ja: "Wi-Fi", en: "Wi-Fi", ko: "Wi-Fi", "zh-TW": "Wi-Fi", zh: "Wi-Fi" };
    return [
      section("info", "Wi-Fi接続案内", wifi, "wifi", {
        title: wifi, rows: [a, c], layout: "cards", tone: "emerald",
      }),
      section("info", "館内情報", details, "page", {
        title: details, rows: [b, d], layout: "table", tone: "sky",
      }),
    ].map((item, index) => ({ ...item, card: { ...item.card, id: "example-info-" + index } }));
  }
  const photos = photoPairs[slug]?.map(key => "/block-defaults/" + key + ".webp");
  if (photos && (slug === "digital-hotel-floor-map" || slug === "infomii-block-editor")) {
    return [
      section("image_tiles", "写真ギャラリー", gallery, "camera", {
        title: gallery, columns: 2, showLabels: true, layout: "caption",
        items: [a, b].map((row, i) => ({ src: photos[i], label: row.label, linkEnabled: false })),
      }),
      info([a, b, c], true),
      notice(d),
    ];
  }
  if (slug === "breakfast-guide-block-design") {
    const prices = { ja: "朝食料金（税込）", en: "Prices (tax included)", ko: "조식 요금 (세금 포함)", zh: "早餐价格（含税）", "zh-TW": "早餐價格（含稅）" };
    return [
      info([b, a, c], true),
      info([
        { label: { ja: "中学生以上", en: "Secondary school students and adults", ko: "중학생 이상", zh: "初中及以上", "zh-TW": "國中以上" },
          value: { ja: "2,200円", en: "¥2,200", ko: "2,200엔", zh: "2,200日元", "zh-TW": "2,200 日圓" } },
        { label: { ja: "小学生", en: "Primary school children", ko: "초등학생", zh: "小学生", "zh-TW": "國小學童" },
          value: { ja: "1,100円", en: "¥1,100", ko: "1,100엔", zh: "1,100日元", "zh-TW": "1,100 日圓" } },
        { label: { ja: "未就学児", en: "Preschool children", ko: "미취학 아동", zh: "学龄前儿童", "zh-TW": "學齡前兒童" },
          value: { ja: "無料", en: "Free", ko: "무료", zh: "免费", "zh-TW": "免費" } },
      ], true, prices),
      notice(d),
    ].map((item, index) => ({ ...item, card: { ...item.card, id: "example-breakfast-" + index } }));
  }
  if (photos) {
    return [
      section("photoSplit", "写真と説明", details, "camera", {
        accentColor: BRAND_ACCENT,
        items: [a, b].map((row, i) => ({
          image: photos[i], title: row.label, body: row.value, reverse: i === 1,
          mediaSize: "md", align: "left", valign: "center", mark: "bar",
        })),
      }),
      info([c, d], false, more),
    ];
  }
  if (slug === "checkin-guide-page-build") return [info([c], false, more), flow([a, d, b])];
  if (slug === "checkin-congestion-guide-fix") return [flow([a, c, b]), notice(d)];
  if (slug === "guest-satisfaction-guide-touchpoints") {
    return [info([a, b], true, a.label), info([c, d], true, c.label)].map((item, index) =>
      ({ ...item, card: { ...item.card, id: "example-time-" + index } }));
  }
  if (slug === "qr-content-landing-design") {
    return [
      section("notice", "Wi-Fi接続案内", c.label, "wifi", { title: c.label, body: c.value, variant: "info" }),
      info([a, b, d]),
    ];
  }
  if (slug === "hotel-guide-pdf-vs-web") return [notice(b), info([a, c, d], true)];
  if (slug === "guest-info-multilingual-basics") return [info([a, c, b], true), notice(d)];
  if (slug === "inquiry-reduction-playbook") return [info([a, c, b], true), notice(d)];
  if (slug === "multilingual-qr-placement") return [info([c, b]), notice(d)];
  if (slug === "hotel-information-smartphone") return [info([a, c], true), notice(b)];
  if (slug === "repeat-guest-loyalty-messaging") {
    return [info([a, b]), notice(d)];
  }
  if (slug === "typhoon-hotel-guest-notice") return [notice(a, true), info([c, b])];
  if (slug === "inbound-efficiency-guide-flow") return [flow([a, b]), notice(d)];
  if (/emergency|overnight|complaint/.test(slug)) {
    return [notice(a, true), info([b, c, d])];
  }
  if (slug === "wifi-qr-guide-setup") return [flow([a, c]), info([b, d], false, { ja: "接続サポート", en: "Connection help", ko: "연결 도움말", zh: "连接帮助", "zh-TW": "連線協助" })];
  if (layout === "steps") return [flow([a, b]), info([c], false, more), notice(d)];
  if (layout === "compare") return [info([a, b, c], true), notice(d)];
  if (layout === "story") return [info([a, b, c]), notice(d)];
  return [info([a, b, c], true), notice(d)];
}

const shortcuts = new Set([
  "how-to-create-hotel-guide", "hotel-qr-guide", "guest-info-mobile-ux",
  "infomii-features-overview", "guest-info-content-items",
  "multilingual-qr-placement", "business-hotel-guide-minimum",
]);

export async function Example({ slug }: { slug: string }) {
  const lang = await landingLanguage();
  const tr = siteText(lang);
  const topic = topicFor(slug);
  const example = exampleFor(slug, topic);
  if (!example) return null;
  const { layout, tip } = topic;
  const title = example.title[lang];
  const rows = example.rows;
  const quick = slug === "qr-content-landing-design";
  const hero = section("hero", "トップ写真", home, "home", {
    title: example.title, image: `/block-defaults/${guidePhotos[slug] ?? "inn"}.webp`,
    layout: layout === "story" && !quick ? "stack" : "overlay", widthMode: "full",
  });
  const sections = sectionsFor(slug, layout, rows);
  const hamburger = layout === "desk" || layout === "story";
  const shell: GuestShellConfig = {
    enabled: true,
    navStyle: hamburger ? "hamburger" : "tabs",
    tabs: [hero, ...sections].map(({ card, label, icon }) => ({
      id: card.id, type: card === hero.card ? "home" : "page",
      label, icon, enabled: true, pageSlug: card.id,
    })),
  };
  const blocks = [hero];
  if (shortcuts.has(slug)) {
    blocks.push(section("icon_shortcuts", "アイコンリンク", details, "menu", {
      columns: 2, styleVariant: "circle",
      items: sections.map(({ card, label, icon }) => ({
        label, icon: icon === "page" ? "map" : icon === "menu" ? "bell" : icon,
        linkType: "url", link: "#" + card.id,
      })),
    }));
  }
  blocks.push(...sections);
  const cards = blocks.map(({ card }, order) => ({ ...card, order }));
  return (
    <figure className={s.example} id="example">
      <figcaption>
        <div className={s.kicker}>{tr("Infomii のブロック構成例")}</div>
        <h2>{title}</h2>
        <p>{tr(tip)}</p>
        <p>{tr("架空のホテルの案内例です。時間や料金は自施設に合わせて変更してください。")}</p>
        <p>{cards.length}{tr("ブロック")}　{blocks.map(block => tr(block.name)).join(" ＋ ")}</p>
        <p>{hamburger ? tr("右上のメニュー") : tr("フッターメニュー")}{tr("から各項目に移動できます。")}</p>
        <Link href="/demo/editor">{tr("登録なしでデモを見る →")}</Link>
      </figcaption>
      <ExampleScreen lang={lang} title={title} cards={cards} shell={shell} />
    </figure>
  );
}
