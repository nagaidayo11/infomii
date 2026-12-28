import { languagePath, alternatesFor, ogLocale } from "@/lib/seo/locales";
import { landingLanguage } from "@/lib/lp/language";
import { siteText } from "@/lib/site/text";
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
  const lang = await landingLanguage();
  const tr = siteText(lang);
  const { slug } = await params;
  const post = getPostBySlug(slug, lang);
  if (!post) {
    return {
      title: tr("記事が見つかりません"),
      robots: { index: false, follow: false },
    };
  }
  const alternates = alternatesFor(`${appUrl}/blog/${post.slug}`, lang);
  return {
    title: post.title,
    description: post.description,
    alternates,
    openGraph: {
      siteName: "Infomii",
      title: post.title,
      description: post.description,
      images: [{ url: languagePath(`${appUrl}/blog/${slug}/opengraph-image`, lang), alt: post.title }],
      type: "article",
      url: alternates.canonical, locale: ogLocale[lang],
      publishedTime: `${post.date}T00:00:00.000Z`,
      ...(post.updated
        ? { modifiedTime: `${post.updated}T00:00:00.000Z` }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      images: [languagePath(`${appUrl}/blog/${slug}/twitter-image`, lang)],
      title: post.title,
      description: post.description,
    },
  };
}

function displayDate(iso: string, lang: string) {
  return lang === "ja" ? iso : new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(iso));
}

const serviceLinks: Record<string, { label: string; hash: string } | undefined> = {
  "hotel-qr-guide": { label: "客室のQRコードから開ける館内案内をInfomiiで作る", hash: "" },
  "how-to-create-hotel-guide": { label: "館内案内の作成をデモで試す", hash: "#live-demo" },
  "hotel-information-smartphone": { label: "スマホで読めるホテルの館内案内システム「Infomii」を見る", hash: "" },
  "infomii-features-overview": { label: "Infomiiで館内情報を更新する流れを見る", hash: "#operations" },
  "infomii-pricing-plans": { label: "Infomiiの最新料金とプラン別の機能を比較する", hash: "#pricing" },
};

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const lang = await landingLanguage();
  const tr = siteText(lang);
  const { slug } = await params;
  const service = serviceLinks[slug];
  const post = getPostBySlug(slug, lang);
  if (!post) notFound();

  const categories = getPostCategories(post.slug);
  const primaryCategory = categories[0] ?? null;
  const relatedPosts = getRelatedPosts(
    post.slug,
    Math.max(3, post.relatedSlugs?.length ?? 0),
    post.relatedSlugs,
    lang,
  );
  const tocHeadings = post.headings.filter((heading) => heading.level === 2);
  const jsonLd = [
    organizationJsonLd(lang),
    articleJsonLd({
      lang,
      title: post.title,
      description: post.description,
      slug: post.slug,
      datePublished: `${post.date}T00:00:00.000Z`,
      ...(post.updated
        ? { dateModified: `${post.updated}T00:00:00.000Z` }
        : {}),
    }),
    breadcrumbJsonLd([
      { name: tr("ホーム"), path: languagePath("/lp/business", lang) },
      { name: tr("ブログ"), path: languagePath("/blog", lang) },
      ...(primaryCategory
        ? [
            {
              name: tr(primaryCategory.label),
              path: languagePath(`/blog/category/${primaryCategory.id}`, lang),
            },
          ]
        : []),
      { name: post.title, path: languagePath(`/blog/${post.slug}`, lang) },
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
  const serviceHref = service && languagePath("/lp/business" + service.hash, lang);
  // Don't repeat an inline link already present in the article introduction.
  const showServiceLink = serviceHref && !(intro + before).includes(`href="${serviceHref}"`);
  const headings = [...tocHeadings];
  if (example)
    headings.splice(
      headings.filter((h) => before.includes(`id="${h.id}"`)).length,
      0,
      { id: "example", level: 2, text: tr("構成例") + " " + example.title[lang] },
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
        <nav aria-label={tr("パンくず")} className={s.crumb}>
          <Link href={languagePath("/blog", lang)}>{tr("ブログ")}</Link>
          {categories.map((c) => (
            <Link key={c.id} href={languagePath(`/blog/category/${c.id}`, lang)}>
              {tr(c.label)}
            </Link>
          ))}
        </nav>
        <header className={s.lead}>
          <div>
            <p className={s.meta}>
              {lang === "ja" ? "公開" : tr("公開日")} {displayDate(post.date, lang)} {post.updated && `　${tr("更新")} ${displayDate(post.updated, lang)}`}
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
            <nav aria-label={tr("目次")}>
              <strong>{tr("この記事の目次")}</strong>
              {contents}
              <Link className={s.button} href="/login?ref=blog&next=%2Fdashboard%3Ftab%3Dcreate">
                {tr("無料ではじめる →")}
              </Link>
            </nav>
          </aside>
          <div>
            <details className={s.mobile}>
              <summary>{tr("この記事の目次")}</summary>
              {contents}
            </details>
            <p className={s.mobileStart}>
              <Link className={s.button} href="/login?ref=blog&next=%2Fdashboard%3Ftab%3Dcreate">
                {tr("無料ではじめる →")}
              </Link>
              <Link href="/demo/editor">{tr("登録なしでデモを試す")}</Link>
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
            {service && showServiceLink && (
              <p className="my-6">
                <Link className="font-semibold text-emerald-800 underline underline-offset-4" href={serviceHref}>
                  {tr(service.label)} →
                </Link>
              </p>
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
        aria-label={tr("記事を読み終えた方へ")}
      >
        <Link
          className="font-semibold underline underline-offset-4"
          href={languagePath("/blog#articles", lang)}
        >
          {tr("← 記事一覧へ")}
        </Link>
        <Link className="font-semibold text-emerald-800 underline underline-offset-4" href={serviceHref ?? languagePath("/lp/business", lang)}>
          {service && !showServiceLink ? tr(service.label) : tr("Infomiiの館内案内サービスを見る")}
        </Link>
        <Link className={s.button} href="/login?ref=blog&next=%2Fdashboard%3Ftab%3Dcreate">
          {tr("無料ではじめる →")}
        </Link>
      </nav>
      {relatedPosts.length > 0 && (
        <section className={s.archive}>
          <h2>{tr("関連する記事")}</h2>
          <Articles posts={relatedPosts} />
        </section>
      )}
    </main>
  );
}
