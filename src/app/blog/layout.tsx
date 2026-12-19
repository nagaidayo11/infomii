import Link from "next/link";
import { InfomiiWordmark } from "@/components/brand/InfomiiWordmark";
import { Button, Container } from "@/components/ui";
import {
  LP_HEADER_BAR_CLASS,
  LP_HEADER_BRAND_CLASS,
  LP_HEADER_CTA_DESKTOP_CLASS,
  LP_HEADER_NAV_LINK_CLASS,
} from "@/lib/lp/hotel-accent";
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
    <>
      <header className={`${LP_HEADER_BAR_CLASS} ${s.bar}`}>
        <Container className="flex h-14 items-center gap-2 sm:gap-3">
          <Link href="/blog" className={LP_HEADER_BRAND_CLASS}>
            <InfomiiWordmark />
            <span className="ml-1.5 text-[0.82em] font-medium text-ds-accent">Blog</span>
          </Link>
          <nav className="ml-auto flex shrink-0 items-center justify-end gap-0.5 sm:gap-1">
            <Link href="/blog#articles" className={LP_HEADER_NAV_LINK_CLASS}>
              記事一覧
            </Link>
            <Button href="/login?ref=blog&next=%2Fdashboard%3Ftab%3Dcreate" size="md" className={LP_HEADER_CTA_DESKTOP_CLASS}>
              無料ではじめる
            </Button>
          </nav>
        </Container>
      </header>
      <div className={s.journal}>
        {children}
        <footer className={s.footer}>
          <h2>自分の施設なら、どんな案内になる？</h2>
          <p>スマホでの見え方や、案内ページを更新する流れを確認できます。</p>
          <Link className={s.button} href="/login?ref=blog&next=%2Fdashboard%3Ftab%3Dcreate">
            無料ではじめる →
          </Link>
          <Link href="/demo/editor">登録なしでデモを試す →</Link>
        </footer>
      </div>
    </>
  );
}
