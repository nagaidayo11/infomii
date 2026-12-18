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
  const { category: categoryId } = await params;
  const category = getCategory(categoryId);
  if (!category) {
    return {
      title: "カテゴリが見つかりません",
      robots: { index: false, follow: false },
    };
  }
  const title = `${category.label}の記事`;
  return {
    title,
    description: category.description,
    alternates: { canonical: `/blog/category/${category.id}` },
    openGraph: {
      title: `${title} | Infomiiブログ`,
      description: category.description,
      url: `${appUrl}/blog/category/${category.id}`,
      type: "website",
    },
  };
}

export default async function BlogCategoryPage({
  params,
}: BlogCategoryPageProps) {
  const { category: categoryId } = await params;
  const category = getCategory(categoryId);
  if (!category) notFound();

  const posts = getPostsByCategory(category.id);

  return (
    <main className={s.wrap}>
      <JsonLd
        data={[
          organizationJsonLd(),
          websiteJsonLd(),
          breadcrumbJsonLd([
            { name: "ホーム", path: "/lp/business" },
            { name: "ブログ", path: "/blog" },
            { name: category.label, path: `/blog/category/${category.id}` },
          ]),
          itemListJsonLd(
            `${category.label}の記事一覧`,
            posts.map((post) => ({
              name: post.title,
              path: `/blog/${post.slug}`,
            })),
          ),
        ]}
      />
      <section className={s.archive}>
        <h1>{category.label}</h1>
        <p>{category.description}</p>
        <Topics active={category.id} />
        <Articles posts={posts} searchable />
      </section>
    </main>
  );
}
