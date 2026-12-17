import Link from "next/link";
import { InfomiiWordmark } from "@/components/brand/InfomiiWordmark";
import s from "./journal.module.css";
import type { Metadata } from "next";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://infomii.com";

export const metadata: Metadata = {
  alternates: {
    types: {
      "application/rss+xml": `${appUrl}/blog/rss.xml`,
    },
  },
};

export default function BlogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={s.journal}>
      <header className={s.header}>
        <div>
          <Link href="/blog">
            <InfomiiWordmark /> <span>Blog</span>
          </Link>
          <nav>
            <Link href="/blog#articles">記事一覧</Link>
            <Link className={s.button} href="/lp/business">
              Infomiiとは ↗
            </Link>
          </nav>
        </div>
      </header>
      {children}
      <footer className={s.footer}>
        <h2>自分の施設なら、どんな案内になる？</h2>
        <p>スマホでの見え方や、案内ページを更新する流れを確認できます。</p>
        <Link className={s.button} href="/lp/business">
          Infomiiの機能と料金を見る →
        </Link>
        <Link href="/demo/editor">30秒デモを試す →</Link>
      </footer>
    </div>
  );
}
