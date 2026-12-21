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
  return {
    title,
    description: tr(category.description),
    alternates: { canonical: `/blog/category/${category.id}` },
    openGraph: {
      title: `${title} | Infomii Blog`,
      description: tr(category.description),
      url: `${appUrl}/blog/category/${category.id}`,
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
          organizationJsonLd(),
          websiteJsonLd(),
          breadcrumbJsonLd([
            { name: tr("ホーム"), path: "/lp/business" },
            { name: tr("ブログ"), path: "/blog" },
            { name: tr(category.label), path: `/blog/category/${category.id}` },
          ]),
          itemListJsonLd(
            `${tr(category.label)}`,
            posts.map((post) => ({
              name: post.title,
              path: `/blog/${post.slug}`,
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
