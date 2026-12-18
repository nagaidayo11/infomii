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

export function Example({ slug }: { slug: string }) {
  const topic = topicFor(slug);
  const example = exampleFor(slug, topic);
  if (!example) return null;
  const { layout, tip } = topic;
  const title = example.title.ja;
  const rows = example.rows;
  const steps = layout === "steps";
  const table = layout === "compare";
  const cards: EditorCard[] = [
    {
      id: "example-hero",
      order: 0,
      type: "hero",
      content: {
        title: example.title,
        image: thumbnail(slug),
        layout: layout === "story" ? "stack" : "overlay",
        widthMode: "full",
      },
    },
    steps
      ? {
          id: "example-steps",
          order: 1,
          type: "steps",
          content: {
            title: { ja: "手順", en: "Steps", ko: "이용 절차", zh: "步骤" },
            items: rows.map((row) => ({
              title: row.label,
              description: row.value,
            })),
          },
        }
      : {
          id: "example-info",
          order: 1,
          type: "info",
          content: {
            title: table
              ? {
                  ja: "項目別のご案内",
                  en: "Service details",
                  ko: "항목별 안내",
                  zh: "分项指南",
                }
              : { ja: "ご案内", en: "Information", ko: "안내", zh: "指南" },
            layout: table ? "table" : "cards",
            tone: table ? "sky" : "emerald",
            rows,
          },
        },
  ];
  return (
    <figure className={s.example} id="example">
      <figcaption>
        <div className={s.kicker}>Infomii のブロック構成例</div>
        <h2>{title}</h2>
        <p>{tip}</p>
        <p>
          トップ写真 ＋{" "}
          {steps ? "手順" : table ? "情報（表形式）" : "情報（カード形式）"}
        </p>
        <Link href="/lp/business">Infomiiのデモを見る →</Link>
      </figcaption>
      <div className={s.screen} role="group" aria-label={title + "の表示例"}>
        <GuestCardPageView
          title="ホテル青葉"
          cards={cards}
          initialLocale="ja"
          localeLocked
          isEmbed
          embedFit="device"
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
