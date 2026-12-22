import { languagePath, alternatesFor, ogLocale } from "@/lib/seo/locales";
import { landingLanguage } from "@/lib/lp/language";
import { siteText } from "@/lib/site/text";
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

export async function generateMetadata(): Promise<Metadata> {
  const lang = await landingLanguage();
  const tr = siteText(lang);
  const alternates = alternatesFor(`${appUrl}/blog`, lang);
  return {
    title: tr("ブログ"),
    description:
      tr("ホテルの館内案内の作り方、QRコード化、ホテルDX、紙からの置き換えまで。宿泊施設の現場向け実践記事。"),
    alternates,
    openGraph: {
      title: tr("Infomiiブログ | ホテル運営に効くQR案内ノウハウ"),
      description:
        tr("ホテルの館内案内の作り方、QR化、ホテルDX、紙からの置き換えまで。宿泊施設の現場向け実践記事。"),
      url: alternates.canonical, locale: ogLocale[lang],
      type: "website",
    },
  };
}

export default async function BlogIndexPage() {
  const lang = await landingLanguage();
  const tr = siteText(lang);
  const posts = getAllPosts(lang);
  const pillars = getPillarPosts(lang);
  const [feature] = pillars;
  const pillarSlugs = new Set(pillars.map((post) => post.slug));
  const rest = posts.filter((post) => !pillarSlugs.has(post.slug));

  return (
    <main className={s.wrap}>
      <JsonLd
        data={[
          organizationJsonLd(lang),
          websiteJsonLd(lang),
          breadcrumbJsonLd([
            { name: tr("ホーム"), path: languagePath("/lp/business", lang) },
            { name: tr("ブログ"), path: languagePath("/blog", lang) },
          ]),
          itemListJsonLd(
            lang === "ja" ? "Infomiiブログの記事一覧" : tr("記事一覧"),
            posts.map((post) => ({
              name: post.title,
              path: languagePath(`/blog/${post.slug}`, lang),
            })),
          ),
        ]}
      />
      <h1 className="sr-only">{tr("ホテル運営をラクにする実践記事")}</h1>
      {feature && (
        <Link className={s.feature} href={languagePath(`/blog/${feature.slug}`, lang)}>
          <Cover post={feature} large />
          <div>
            <p className={s.kicker}>{tr("PICK UP　／　はじめての館内案内")}</p>
            <h2>
              {feature.title.split("｜")[0]}
              <small>{feature.title.split("｜")[1]}</small>
            </h2>
            <p>
              {tr("Wi-Fi、朝食、チェックアウト。ゲストが知りたい順に情報を並べ、客室のQRコードから読める案内を作ります。")}
            </p>
            <strong>{tr("記事を読む　→")}</strong>
          </div>
        </Link>
      )}
      <section id="articles" className={s.archive}>
        <h2>{tr("ホテル運営の実践記事")}</h2>
        <Topics />
        <Articles posts={[...pillars, ...rest]} searchable featured />
      </section>
    </main>
  );
}
