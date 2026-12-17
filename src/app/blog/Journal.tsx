import Image from "next/image";
import Link from "next/link";
import {
  BLOG_CATEGORIES,
  getPostCategories,
  type BlogPostMeta,
} from "@/lib/blog";
import s from "./journal.module.css";

function photo(slug: string) {
  if (slug === "how-to-create-hotel-guide") return "/blog/guide.webp";
  if (slug === "hotel-qr-guide") return "/lp/story/01.webp";
  if (slug === "hotel-information-smartphone") return "/lp/story/03.webp";
  if (slug === "hotel-dx-getting-started") return "/lp/hero/hotel-desk-qr.png";
  const themes: [RegExp, string][] = [
    [/breakfast|food/, "breakfast"],
    [/bath|onsen/, "public-bath"],
    [/ryokan|inn-/, "inn"],
    [/checkin|checkout|front/, "check-in"],
    [/station|access/, "station"],
    [/room|wifi/, "guest-room"],
    [/resort|season/, "garden"],
    [/drink|happy-hour/, "restaurant-wine"],
  ];
  const match = themes.find(([pattern]) => pattern.test(slug));
  if (match) return `/block-defaults/${match[1]}.webp`;
  const choices: Record<string, string[]> = {
    qr: ["01", "02", "05"],
    operations: ["04", "05", "06"],
    inbound: ["03", "04"],
    "getting-started": ["02", "04", "06"],
    cx: ["01", "03", "06"],
  };
  const pool = choices[getPostCategories(slug)[0]?.id] ?? [
    "lobby",
    "lounge",
    "twin",
    "facilities",
  ];
  const name =
    pool[
      Array.from(slug).reduce((n, c) => n + c.charCodeAt(0), 0) % pool.length
    ];
  return /^\d/.test(name)
    ? `/lp/story/${name}.webp`
    : `/block-defaults/${name}.webp`;
}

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
        src={photo(post.slug)}
        fill
        priority={large}
        sizes={
          large
            ? "(min-width: 900px) 620px, 100vw"
            : "(min-width: 900px) 380px, 100vw"
        }
        alt={
          post.slug === "how-to-create-hotel-guide"
            ? "客室の卓上に置いたQRコードと、スマホで館内案内を見る宿泊客"
            : ""
        }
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

const examples = [
  [
    "写真ギャラリー",
    "朝食会場とフロントを写真で並べ、すぐ下にWi-Fiの接続情報を置きます。",
    "客室のQRコードから開くページなら、到着後すぐに使う情報を上にまとめましょう。",
  ],
  [
    "写真と手順",
    "接続手順は番号順に、朝食会場とフロントは写真の横に場所と時間を添えます。",
    "多言語で案内するときは、翻訳後も写真と説明を見比べられるよう、一つの手順を短く区切ります。",
  ],
  [
    "表形式の案内",
    "Wi-Fiの接続情報を表にし、館内の営業時間と鍵の返却方法を続けます。",
    "営業時間を変更するときは、会場名と時刻が同じ行にあると、スタッフも更新箇所を見つけやすくなります。",
  ],
];

export function Example({ category }: { category?: string }) {
  const i =
    category === "inbound" || category === "cx"
      ? 1
      : category === "operations" || category === "checkin"
        ? 2
        : 0;
  const [label, description, tip] = examples[i];
  return (
    <figure className={s.example} id="example">
      <figcaption>
        <div className={s.kicker}>Infomii のブロック構成例</div>
        <h2>{label}</h2>
        <p>{description}</p>
        <p>{tip}</p>
        <Link href="/lp/business">3つのレイアウトをデモで見る →</Link>
      </figcaption>
      <div
        className={s.screen}
        tabIndex={0}
        role="region"
        aria-label="スクロールして案内例を見る"
      >
        <Image
          width={620}
          height={1980}
          sizes="310px"
          alt={label + "を使ったホテル青葉の館内案内"}
          src={`/blog/blocks-${i}.webp`}
        />
      </div>
      <span>画面内をスクロール ↓</span>
    </figure>
  );
}
