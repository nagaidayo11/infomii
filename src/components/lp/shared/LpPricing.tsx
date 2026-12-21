import { Section } from "@/components/ui";
import { LpPricingCard, LpPricingCompareLink } from "@/components/lp/shared/LpPricingCard";
import { LpPricingDetails } from "@/components/lp/shared/LpPricingDetails";
import type { LpPlanDefinition } from "@/lib/lp/plans";
import { lpText } from "@/lib/lp/lp-text";
import type { SupportedLocale } from "@/lib/localized-content";

type LpPricingProps = {
  lang?: SupportedLocale;
  plans: LpPlanDefinition[];
  freeSignupHref: string;
  hasProAnnual?: boolean;
  hasBusinessAnnual?: boolean;
  title?: React.ReactNode;
  description?: string;
  compareHint?: string;
};

export function LpPricing({
  lang = "ja",
  plans,
  freeSignupHref,
  hasProAnnual,
  hasBusinessAnnual,
  title,
  description,
  compareHint,
}: LpPricingProps) {
  const tr = lpText(lang);
  return (
    <Section id="pricing" kicker={tr("料金")} title={title ?? tr("安心して、無料から始められます")} description={description ?? tr("比較表より先に、まず1ページ作って試す。それが一番確実です。")} variant="muted" popTitle>
      <div className="grid gap-6 lg:grid-cols-3 lg:items-stretch">
        {plans.map((plan) => (
          <LpPricingCard
            key={plan.id}
            lang={lang}
            plan={plan}
            freeSignupHref={freeSignupHref}
            hasProAnnual={plan.id === "pro" ? hasProAnnual : undefined}
            hasBusinessAnnual={plan.id === "business" ? hasBusinessAnnual : undefined}
          />
        ))}
      </div>

      <LpPricingCompareLink lang={lang} hint={compareHint} />

      <LpPricingDetails
        lang={lang}
        freeSignupHref={freeSignupHref}
        hasProAnnual={hasProAnnual}
        hasBusinessAnnual={hasBusinessAnnual}
      />
    </Section>
  );
}
