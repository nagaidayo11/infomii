import type { ReactNode } from "react";
import Link from "next/link";
import { SiteLanguageSwitcher } from "@/components/SiteLanguageSwitcher";
import type { SupportedLocale } from "@/lib/localized-content";
import { siteText } from "@/lib/site/text";

export function LegalPageFrame({
  lang,
  kicker,
  title,
  meta,
  children,
}: {
  lang: SupportedLocale;
  kicker: string;
  title: string;
  meta?: string;
  children: ReactNode;
}) {
  const tr = siteText(lang);
  return (
    <main className="lux-main min-h-screen px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-4xl">
        <div className="mb-3 flex justify-end">
          <SiteLanguageSwitcher lang={lang} />
        </div>
        <article className="lux-card rounded-3xl p-6 sm:p-10">
          <p className="lux-kicker text-xs font-semibold">{kicker}</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">{title}</h1>
          {meta ? <p className="mt-2 text-sm text-slate-500">{meta}</p> : null}
          {lang !== "ja" ? (
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {tr("翻訳と日本語原文が異なる場合は、日本語の記載が優先されます。")}
            </p>
          ) : null}
          <div className="mt-6 space-y-5 text-sm leading-7 text-slate-700">{children}</div>
          <div className="mt-8">
            <Link href="/" className="text-sm text-emerald-700 hover:underline">
              {tr("← トップへ戻る")}
            </Link>
          </div>
        </article>
      </div>
    </main>
  );
}
