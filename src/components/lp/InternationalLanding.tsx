import { LandingDocumentLanguage } from "./LandingDocumentLanguage";
import Image from "next/image";
import Link from "next/link";
import { InfomiiWordmark } from "@/components/brand/InfomiiWordmark";
import { SiteLanguageSwitcher } from "@/components/SiteLanguageSwitcher";
import { copy } from "@/lib/lp/international";
import { PLAN_PRICE_DISPLAY } from "@/lib/plan-pricing";
import type { HotelLpContent } from "@/lib/lp/vertical-data";

const wrap = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const heading = "text-2xl font-bold tracking-tight sm:text-4xl";
const primary = "ds-button lp-action inline-flex min-h-11 items-center justify-center rounded-lg bg-emerald-700 px-4 py-3 font-semibold text-white hover:bg-emerald-800";
const anchor = "font-semibold text-emerald-800 underline underline-offset-4";

export function InternationalLanding({ lang, content }: { lang: keyof typeof copy; content: HotelLpContent }) {
  const t = copy[lang];
  const type = content.loginRef === "lp-spa" ? "spa" : content.loginRef === "lp-resort" ? "resort" : "business";
  const [category, title, intro, first, detail, second, note] = t[type];
  const login = "/login?ref=" + content.loginRef;
  const signup = login + "&next=%2Fdashboard%3Ftab%3Dcreate";
  const photo = type === "spa" ? "04" : type === "resort" ? "05" : "01";
  return (
    <main lang={lang === "zh" ? "zh-Hans" : lang} className="lp-page bg-white text-slate-900 [overflow-wrap:anywhere] [word-break:keep-all]">
      <LandingDocumentLanguage lang={lang} />
      <header className="border-b border-slate-200">
        <nav className={wrap + " flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm font-semibold sm:gap-x-7"}>
          <Link href="/lp/business" className="mr-auto text-xl"><InfomiiWordmark /></Link>
          <div className="order-last flex w-full justify-between gap-3 sm:order-none sm:w-auto sm:gap-6">
            {["benefits","demo","pricing","faq"].map((id,i)=><a className="site-nav-link" key={id} href={"#"+id}>{id === "faq" ? "FAQ" : t.nav[i]}</a>)}
          </div>
          <SiteLanguageSwitcher lang={lang} />
          <Link className="site-nav-link" href={login}>{t.nav[3]}</Link>
          <Link className={primary} href={signup}>{t.nav[4]}</Link>
        </nav>
      </header>
      <section className="bg-gradient-to-br from-emerald-50 via-white to-teal-50">
        <div className={wrap+" grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-24"}>
          <div>
            <p className="font-semibold text-emerald-700">{category}</p>
            <h1 className="mt-4 text-balance text-4xl font-bold leading-tight tracking-tight sm:text-5xl">{title}</h1>
            <p className="my-6 text-lg leading-relaxed text-slate-600">{intro}</p>
            <div className="flex flex-wrap items-center gap-5">
              <Link className={primary} href={signup}>{t.nav[4]}</Link>
              <a className={anchor} href="#demo">{t.nav[1]} →</a>
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
            <Image src={`/lp/story/${photo}.webp`} fill priority unoptimized alt="" className="object-cover" />
          </div>
        </div>
      </section>
      <ul className="flex flex-wrap justify-center gap-x-8 gap-y-2 border-y border-emerald-100 bg-emerald-50 px-5 py-5 text-sm">
        {t.trust.map(item=><li key={item}><span className="text-emerald-700">✓ </span>{item}</li>)}
      </ul>
      <section id="benefits" className={wrap+" py-16"}>
        <h2 className={heading}>{t.how}</h2>
        <div className="mt-9 grid gap-8 md:grid-cols-3">
          {t.steps.map(([name,body],i)=><div key={name}>
            <span className="font-bold text-emerald-700">0{i+1}</span>
            <h3 className="my-2 text-xl font-bold">{name}</h3>
            <p className="leading-7 text-slate-600">{body}</p>
          </div>)}
        </div>
      </section>
      <section id="demo" className="bg-slate-50">
        <div className={wrap+" grid items-center gap-10 py-16 md:grid-cols-2"}>
          <div>
            <h2 className={heading}>{t.compare}</h2>
            {t.rows.map(([before,after])=><div key={before} className="mt-5 border-t border-slate-200 pt-4">
              <p className="text-sm text-slate-500">{before}</p>
              <p className="mt-1 font-medium"><span className="text-emerald-700">→ </span>{after}</p>
            </div>)}
            <Link className={anchor+" mt-6 inline-block"} href="/demo/editor">{t.demo}</Link>
          </div>
          <div className="mx-auto w-full max-w-sm rounded-3xl bg-white p-6 shadow-lg">
            <h3 className="text-lg font-bold">{t.sample}</h3>
            {[[first,detail],[second,note]].map(([name,body])=><details open key={name} className="my-4 rounded-xl bg-emerald-50 p-4">
              <summary className="cursor-pointer font-semibold">{name}</summary><p className="mt-2">{body}</p>
            </details>)}
            <Link className={anchor} href={content.hero.previewSrc.replace("embed=1&fit=device&","")}>{t.more}</Link>
          </div>
        </div>
      </section>
      <section id="pricing" className={wrap+" py-16"}>
        <h2 className={heading}>{t.nav[2]}</h2>
        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          {content.plans.map(({id,name,priceLabel},i)=><article key={id} className="flex flex-col rounded-2xl border border-slate-200 p-6">
            <h3 className="font-bold text-emerald-700">{name}</h3>
            <p className="my-3 text-3xl font-bold">{priceLabel}<small className="text-sm">{id !== "free" && t.month}</small></p>
            {id !== "free" && <p className="text-sm text-slate-500">{PLAN_PRICE_DISPLAY[id].annual}{t.year}</p>}
            <ul className="my-6 flex-1 space-y-3">{t.plans[i].map(item=><li key={item}>✓ {item}</li>)}</ul>
            <Link className={primary} href={signup}>{t.nav[4]}</Link>
          </article>)}
        </div>
      </section>
      <section id="faq" className={wrap+" pb-16"}>
        <h2 className={heading+" mb-6"}>FAQ</h2>
        {t.faq.map(([q,a])=><details className="border-t border-slate-200 py-5" key={q}><summary className="cursor-pointer font-bold">{q}</summary><p className="mt-3 text-slate-600">{a}</p></details>)}
      </section>
      <section className="bg-gradient-to-br from-emerald-950 to-slate-900 px-5 py-16 text-center text-white">
        <h2 className={heading+" mb-7"}>{t.end}</h2>
        <Link className={primary} href={signup}>{t.nav[4]}</Link>
      </section>
      <footer className={wrap+" py-8 text-sm text-slate-600"}>
        <p>{t.note}</p>
        <div className="mt-3 flex flex-wrap gap-5">{["/blog","/contact","/terms","/privacy"].map((href,i)=><Link key={href} href={href}>{t.links[i]}</Link>)}</div>
      </footer>
    </main>
  );
}
