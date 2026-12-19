import { exampleFor } from "../examples";
import { topicFor } from "../topics";
import s from "../journal.module.css";
import { Articles, Cover, Example } from "../Journal";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getAllPosts,
  getPostBySlug,
  getPostCategories,
  getRelatedPosts,
} from "@/lib/blog";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  articleJsonLd,
  breadcrumbJsonLd,
  faqJsonLd,
  organizationJsonLd,
} from "@/lib/seo/structured-data";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://infomii.com";

type BlogPostPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) {
    return {
      title: "記事が見つかりません",
      robots: { index: false, follow: false },
    };
  }
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      siteName: "Infomii",
      title: post.title,
      description: post.description,
      type: "article",
      url: `${appUrl}/blog/${post.slug}`,
      publishedTime: `${post.date}T00:00:00.000Z`,
      ...(post.updated
        ? { modifiedTime: `${post.updated}T00:00:00.000Z` }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const categories = getPostCategories(post.slug);
  const primaryCategory = categories[0] ?? null;
  const relatedPosts = getRelatedPosts(
    post.slug,
    Math.max(3, post.relatedSlugs?.length ?? 0),
    post.relatedSlugs,
  );
  const tocHeadings = post.headings.filter((heading) => heading.level === 2);
  const jsonLd = [
    organizationJsonLd(),
    articleJsonLd({
      title: post.title,
      description: post.description,
      slug: post.slug,
      datePublished: `${post.date}T00:00:00.000Z`,
      ...(post.updated
        ? { dateModified: `${post.updated}T00:00:00.000Z` }
        : {}),
    }),
    breadcrumbJsonLd([
      { name: "ホーム", path: "/lp/business" },
      { name: "ブログ", path: "/blog" },
      ...(primaryCategory
        ? [
            {
              name: primaryCategory.label,
              path: `/blog/category/${primaryCategory.id}`,
            },
          ]
        : []),
      { name: post.title, path: `/blog/${post.slug}` },
    ]),
    ...(post.faq.length >= 2 ? [faqJsonLd(post.faq)] : []),
  ];

  const topic = topicFor(slug);
  const { layout } = topic;
  const example = exampleFor(slug, topic);
  const sections = post.contentHtml.split(/(?=<h2 )/);
  const intro = sections[0].startsWith("<h2 ") ? "" : (sections.shift() ?? "");
  const afterTable = sections.findIndex((html) => html.includes("<table")) + 1;
  const position = !example
    ? 0
    : Math.min(
        sections.length,
        { story: 0, steps: 1, desk: 2, compare: afterTable || 1 }[layout],
      );
  const before = sections.slice(0, position).join("");
  const body = sections.slice(position).join("");
  const headings = [...tocHeadings];
  if (example)
    headings.splice(
      headings.filter((h) => before.includes(`id="${h.id}"`)).length,
      0,
      { id: "example", level: 2, text: "構成例　" + example.title.ja },
    );
  const contents = (
    <ol className={s.contents}>
      {headings.map((h) => (
        <li key={h.id}>
          <a href={`#${h.id}`}>{h.text}</a>
        </li>
      ))}
    </ol>
  );

  return (
    <main className={s.wrap}>
      <JsonLd data={jsonLd} />
      <article data-format={layout}>
        <nav aria-label="パンくず" className={s.crumb}>
          <Link href="/blog">ブログ</Link>
          {categories.map((c) => (
            <Link key={c.id} href={`/blog/category/${c.id}`}>
              {c.label}
            </Link>
          ))}
        </nav>
        <header className={s.lead}>
          <div>
            <p className={s.meta}>
              公開 {post.date} {post.updated && `　更新 ${post.updated}`}
            </p>
            <h1>
              {post.title.split("｜")[0]}
              {post.title.includes("｜") && (
                <small>{post.title.split("｜").slice(1).join("｜")}</small>
              )}
            </h1>
            <p>{post.description}</p>
          </div>
          <Cover post={post} large />
        </header>
        <div className={s.columns}>
          <aside>
            <nav aria-label="目次">
              <strong>この記事の目次</strong>
              {contents}
              <Link className={s.button} href="/login?ref=blog&next=%2Fdashboard%3Ftab%3Dcreate">
                無料ではじめる →
              </Link>
            </nav>
          </aside>
          <div>
            <details className={s.mobile}>
              <summary>この記事の目次</summary>
              {contents}
            </details>
            <p className={s.mobileStart}>
              <Link className={s.button} href="/login?ref=blog&next=%2Fdashboard%3Ftab%3Dcreate">
                無料ではじめる →
              </Link>
              <Link href="/demo/editor">登録なしでデモを試す</Link>
            </p>
            {intro && (
              <div
                className={s.prose}
                dangerouslySetInnerHTML={{ __html: intro }}
              />
            )}
            {before && (
              <div
                className={s.prose}
                dangerouslySetInnerHTML={{ __html: before }}
              />
            )}
            {example && <Example slug={slug} />}
            <div
              className={s.prose}
              dangerouslySetInnerHTML={{ __html: body }}
            />
          </div>
        </div>
      </article>
      <nav
        className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 py-6"
        aria-label="記事を読み終えた方へ"
      >
        <Link
          className="font-semibold underline underline-offset-4"
          href="/blog#articles"
        >
          ← 記事一覧へ
        </Link>
        <Link className={s.button} href="/login?ref=blog&next=%2Fdashboard%3Ftab%3Dcreate">
          無料ではじめる →
        </Link>
      </nav>
      {relatedPosts.length > 0 && (
        <section className={s.archive}>
          <h2>関連する記事</h2>
          <Articles posts={relatedPosts} />
        </section>
      )}
    </main>
  );
}
