import s from "./journal.module.css";
import { Articles, Topics, Cover } from "./Journal";
import type { Metadata } from "next";
import Link from "next/link";
import { getAllPosts, getPillarPosts } from "@/lib/blog";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  breadcrumbJsonLd,
  itemListJsonLd,
  organizationJsonLd,
  websiteJsonLd,
} from "@/lib/seo/structured-data";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://infomii.com";

export const metadata: Metadata = {
  title: "ブログ",
  description:
    "ホテルの館内案内の作り方、QRコード化、ホテルDX、紙からの置き換えまで。宿泊施設の現場向け実践記事。",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Infomiiブログ | ホテル運営に効くQR案内ノウハウ",
    description:
      "ホテルの館内案内の作り方、QR化、ホテルDX、紙からの置き換えまで。宿泊施設の現場向け実践記事。",
    url: `${appUrl}/blog`,
    type: "website",
  },
};

export default function BlogIndexPage() {
  const posts = getAllPosts();
  const pillars = getPillarPosts();
  const [feature, ...recommended] = pillars;
  const pillarSlugs = new Set(pillars.map((post) => post.slug));
  const rest = posts.filter((post) => !pillarSlugs.has(post.slug));

  return (
    <main className={s.wrap}>
      <JsonLd
        data={[
          organizationJsonLd(),
          websiteJsonLd(),
          breadcrumbJsonLd([
            { name: "ホーム", path: "/lp/business" },
            { name: "ブログ", path: "/blog" },
          ]),
          itemListJsonLd(
            "Infomiiブログの記事一覧",
            posts.map((post) => ({
              name: post.title,
              path: `/blog/${post.slug}`,
            })),
          ),
        ]}
      />
      <h1 className="sr-only">ホテル運営をラクにする実践記事</h1>
      {feature && (
        <Link className={s.feature} href={`/blog/${feature.slug}`}>
          <Cover post={feature} large />
          <div>
            <p className={s.kicker}>PICK UP　／　はじめての館内案内</p>
            <h2>
              {feature.title.split("｜")[0]}
              <small>{feature.title.split("｜")[1]}</small>
            </h2>
            <p>
              Wi-Fi、朝食、チェックアウト。ゲストが知りたい順に情報を並べ、客室のQRコードから読める案内を作ります。
            </p>
            <strong>記事を読む　→</strong>
          </div>
        </Link>
      )}
      <section id="articles" className={s.archive}>
        <h2>ホテル運営の実践記事</h2>
        <Topics />
        <Articles posts={[...recommended, ...rest]} />
      </section>
    </main>
  );
}
