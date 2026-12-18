import Image from "next/image";
import Link from "next/link";
import {
  BLOG_CATEGORIES,
  getPostCategories,
  type BlogPostMeta,
} from "@/lib/blog";
import s from "./journal.module.css";

import { thumbnail, topicFor } from "./topics";
import { CardRenderer } from "@/components/cards/CardRenderer";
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

export function Articles({ posts }: { posts: BlogPostMeta[] }) {
  return (
    <ul className={s.cards}>
      {posts.map((post) => (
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
      ))}
    </ul>
  );
}

export function Example({ slug }: { slug: string }) {
  const { layout, title, rows, tip } = topicFor(slug);
  const steps = layout === "steps";
  const table = layout === "compare";
  const cards: EditorCard[] = [
    {
      id: "example-hero",
      order: 0,
      type: "hero",
      content: {
        title,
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
            title: "手順",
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
            title: table ? "項目別のご案内" : "ご案内",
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
        <div className="guest-page guest-content-gutter guest-page-main">
          <div className="guest-card-stack">
            <CardRenderer cards={cards} appearAnimation={false} />
          </div>
        </div>
      </div>
    </figure>
  );
}
