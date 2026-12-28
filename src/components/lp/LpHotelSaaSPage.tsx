import { languagePath } from "@/lib/seo/locales";
import type { SupportedLocale } from "@/lib/localized-content";
import { LandingDocumentLanguage } from "./LandingDocumentLanguage";
import { SectionTyping } from "./SectionTyping";
import { HotelStory } from "./HotelStory";
import { HotelIntro } from "./HotelTour";
import Link from "next/link";
import { InfomiiWordmark } from "@/components/brand/InfomiiWordmark";
import { Container } from "@/components/ui";
import { LpHeroHotel } from "@/components/lp/LpHeroHotel";
import { LpSaasHeader } from "@/components/lp/LpSaasHeader";
import {
  LpHotelBeforeAfterMotion,
  LpHotelScenesMarquee,
  LpHotelTrustMarquee,
  LpHotelValueMotion,
  LpHotelWorkflowMotion,
} from "@/components/lp/hotel/LpHotelAnimatedSections";
import { LpDemoSection } from "@/components/lp/shared/LpDemoSection";
import { LpFaqSection } from "@/components/lp/shared/LpFaqSection";
import { LpFinalCtaSection } from "@/components/lp/shared/LpFinalCtaSection";
import { LpPricing } from "@/components/lp/shared/LpPricing";
import { localizeLp, lpText } from "@/lib/lp/lp-text";
import { BUSINESS_LP_CONTENT, type HotelLpContent } from "@/lib/lp/vertical-data";
import { LP_PAGE_TYPOGRAPHY_CLASS } from "@/lib/lp/typography";

const DEMO_EDITOR_HREF = "/demo/editor";

type LpHotelSaaSPageProps = {
  content?: HotelLpContent;
  lang: SupportedLocale;
};

export default function LpHotelSaaSPage({ lang, content = BUSINESS_LP_CONTENT }: LpHotelSaaSPageProps) {
  const tr = lpText(lang);
  const shown = localizeLp(content, lang);
  const isBusiness = content.loginRef === "lp-business";
  const loginHref = `/login?ref=${content.loginRef}`;
  const ctaHref = `/login?ref=${content.loginRef}&next=%2Fdashboard%3Ftab%3Dcreate`;
  const hasProAnnual = !!process.env.STRIPE_PRO_ANNUAL_PRICE_ID;
  const hasBusinessAnnual = !!process.env.STRIPE_BUSINESS_ANNUAL_PRICE_ID;
  const samplePageFullHref = content.hero.previewSrc.replace("embed=1&fit=device&", "");

  const heading = (text: string) => isBusiness ? <SectionTyping text={text} /> : text;
  return (
    <main
      lang={lang === "zh" ? "zh-Hans" : lang}
      className={
        "lp-page lp-hotel-surface min-h-screen w-full max-w-full min-w-0 overflow-x-clip bg-[#f4faf7] text-slate-900 antialiased " +
        "font-['M_PLUS_Rounded_1c','Noto_Sans_JP',system-ui,sans-serif] " +
        LP_PAGE_TYPOGRAPHY_CLASS
      }
    >
      <LandingDocumentLanguage lang={lang} />
      {isBusiness && <HotelIntro />}
      <LpSaasHeader lang={lang} loginHref={loginHref} ctaHref={ctaHref} />

      <LpHeroHotel
        lang={lang}
        tour={isBusiness}
        ctaHref={ctaHref}
        demoEditorHref={DEMO_EDITOR_HREF}
        eyebrow={shown.hero.eyebrow}
        headlineLine1={shown.hero.headlineLine1}
        headlineLine2={shown.hero.headlineLine2}
        h1={shown.hero.h1}
        subline={shown.hero.subline}
        previewSrc={content.hero.previewSrc}
      />

      <LpHotelTrustMarquee points={shown.trustPoints} />

      {isBusiness ? (
        <HotelStory lang={lang} items={shown.valuePoints} steps={shown.workflowSteps} />
      ) : (
        <>
          <LpHotelValueMotion
            items={shown.valuePoints}
            kicker={shown.sections.value.kicker}
            title={heading(shown.sections.value.title)}
            description={shown.sections.value.description}
          />

          <LpHotelWorkflowMotion
            steps={shown.workflowSteps}
            kicker={shown.sections.workflow.kicker}
            title={heading(shown.sections.workflow.title)}
            description={shown.sections.workflow.description}
          />
        </>
      )}

      <LpDemoSection
        lang={lang}
        ctaHref={ctaHref}
        demoEditorHref={DEMO_EDITOR_HREF}
        samplePageHref={samplePageFullHref}
        title={heading(shown.sections.demo.title)}
        description={shown.sections.demo.description}
      />

      <LpHotelScenesMarquee
        scenes={shown.propertyTypes}
        bullets={shown.sceneBullets}
        kicker={shown.sections.scenes.kicker}
        title={heading(shown.sections.scenes.title)}
        description={shown.sections.scenes.description}
      />

      <LpHotelBeforeAfterMotion
        rows={shown.beforeAfter}
        kicker={shown.sections.beforeAfter.kicker}
        title={heading(shown.sections.beforeAfter.title)}
        description={shown.sections.beforeAfter.description}
      />

      <div className="bg-slate-50/90 py-6 text-center text-sm text-slate-600">
        <Container>
          {tr("置き換えの手順や想定導入事例は")}
          <Link
            href={languagePath(content.hubBlogHref, lang)}
            className="mx-1 font-semibold text-emerald-800 underline decoration-emerald-300/80 underline-offset-2 hover:text-emerald-950"
          >
            {shown.hubBlogAnchorLabel}
          </Link>
          {tr("にもまとめています。")}
        </Container>
      </div>

      <LpPricing
        lang={lang}
        title={heading(tr("安心して、無料から始められます"))}
        plans={shown.plans}
        freeSignupHref={ctaHref}
        hasProAnnual={hasProAnnual}
        hasBusinessAnnual={hasBusinessAnnual}
      />

      <LpFaqSection title={heading(tr("よくある質問"))} items={shown.faq} variant="white" />

      <LpFinalCtaSection
        lang={lang}
        ctaHref={ctaHref}
        loginHref={loginHref}
        demoEditorHref={DEMO_EDITOR_HREF}
        title={heading(shown.sections.finalCta.title)}
        description={
          <>
            {shown.sections.finalCta.description}
          </>
        }
        trustPoints={shown.trustPoints}
        revealIntensity="strong"
      />

      <footer className="border-t border-slate-200 bg-slate-50/80 py-8">
        <Container className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <p className="text-sm text-slate-500">
            © {new Date().getFullYear()} <InfomiiWordmark />
          </p>
          <div className="flex flex-wrap justify-center gap-6 text-sm sm:justify-end">
            <Link
              href={languagePath("/blog", lang)}
              className="text-slate-600 underline decoration-transparent underline-offset-4 transition hover:text-emerald-700 hover:decoration-emerald-400/80"
            >
              {tr("ブログ")}
            </Link>
            <Link
              href={languagePath("/blog/how-to-create-hotel-guide", lang)}
              className="text-slate-600 underline decoration-transparent underline-offset-4 transition hover:text-emerald-700 hover:decoration-emerald-400/80"
            >
              {tr("館内案内の作り方")}
            </Link>
            <Link
              href={languagePath("/blog/hotel-dx-getting-started", lang)}
              className="text-slate-600 underline decoration-transparent underline-offset-4 transition hover:text-emerald-700 hover:decoration-emerald-400/80"
            >
              {tr("ホテルDX")}
            </Link>
            <Link
              href="/contact"
              className="text-slate-600 underline decoration-transparent underline-offset-4 transition hover:text-emerald-700 hover:decoration-emerald-400/80"
            >
              {tr("ご意見・ご相談")}
            </Link>
            <Link
              href="/terms"
              className="text-slate-600 underline decoration-transparent underline-offset-4 transition hover:text-emerald-700 hover:decoration-emerald-400/80"
            >
              {tr("利用規約")}
            </Link>
            <Link
              href="/privacy"
              className="text-slate-600 underline decoration-transparent underline-offset-4 transition hover:text-emerald-700 hover:decoration-emerald-400/80"
            >
              {tr("プライバシーポリシー")}
            </Link>
            <Link
              href={loginHref}
              className="text-slate-600 underline decoration-transparent underline-offset-4 transition hover:text-emerald-700 hover:decoration-emerald-400/80"
            >
              {tr("ログイン")}
            </Link>
          </div>
        </Container>
      </footer>
    </main>
  );
}
