import { languagePath, alternatesFor, ogLocale } from "@/lib/seo/locales";
import { landingLanguage } from "@/lib/lp/language";
import { siteText } from "@/lib/site/text";
import s from "../../journal.module.css";
import { Articles, Topics } from "../../Journal";
import type { Metadata } from "next";

import { notFound } from "next/navigation";
import { BLOG_CATEGORIES, getCategory, getPostsByCategory } from "@/lib/blog";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  breadcrumbJsonLd,
  itemListJsonLd,
  organizationJsonLd,
  websiteJsonLd,
} from "@/lib/seo/structured-data";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://infomii.com";

type BlogCategoryPageProps = {
  params: Promise<{ category: string }>;
};

export function generateStaticParams() {
  return BLOG_CATEGORIES.map((category) => ({ category: category.id }));
}

export async function generateMetadata({
  params,
}: BlogCategoryPageProps): Promise<Metadata> {
  const lang = await landingLanguage();
  const tr = siteText(lang);
  const { category: categoryId } = await params;
  const category = getCategory(categoryId);
  if (!category) {
    return {
      title: tr("カテゴリが見つかりません"),
      robots: { index: false, follow: false },
    };
  }
  const title = tr(category.label);
  const alternates = alternatesFor(`${appUrl}/blog/category/${category.id}`, lang);
  return {
    title,
    description: tr(category.description),
    alternates,
    openGraph: {
      title: `${title} | Infomii Blog`,
      description: tr(category.description),
      url: alternates.canonical, locale: ogLocale[lang],
      type: "website",
    },
  };
}

export default async function BlogCategoryPage({
  params,
}: BlogCategoryPageProps) {
  const lang = await landingLanguage();
  const tr = siteText(lang);
  const { category: categoryId } = await params;
  const category = getCategory(categoryId);
  if (!category) notFound();

  const posts = getPostsByCategory(category.id, lang);

  return (
    <main className={s.wrap}>
      <JsonLd
        data={[
          organizationJsonLd(lang),
          websiteJsonLd(lang),
          breadcrumbJsonLd([
            { name: tr("ホーム"), path: languagePath("/lp/business", lang) },
            { name: tr("ブログ"), path: languagePath("/blog", lang) },
            { name: tr(category.label), path: languagePath(`/blog/category/${category.id}`, lang) },
          ]),
          itemListJsonLd(
            `${tr(category.label)}`,
            posts.map((post) => ({
              name: post.title,
              path: languagePath(`/blog/${post.slug}`, lang),
            })),
          ),
        ]}
      />
      <section className={s.archive}>
        <h1>{tr(category.label)}</h1>
        <p>{tr(category.description)}</p>
        <Topics active={category.id} />
        <Articles posts={posts} searchable />
      </section>
    </main>
  );
}
