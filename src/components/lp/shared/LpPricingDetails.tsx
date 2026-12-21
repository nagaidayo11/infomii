import { Button } from "@/components/ui";
import { CheckoutButton } from "@/components/lp/CheckoutButton";
import { HorizontalScrollHint } from "@/components/lp/HorizontalScrollHint";
import { lpText } from "@/lib/lp/lp-text";
import type { SupportedLocale } from "@/lib/localized-content";

type LpPricingDetailsProps = {
  lang?: SupportedLocale;
  freeSignupHref: string;
  hasProAnnual?: boolean;
  hasBusinessAnnual?: boolean;
};

export function LpPricingDetails({ lang = "ja", freeSignupHref, hasProAnnual }: LpPricingDetailsProps) {
  const tr = lpText(lang);
  const no = <span className="text-slate-300">—</span>;
  const yes = <span className="font-medium text-emerald-700">✓</span>;

  return (
    <section
      id="pricing-details"
      aria-labelledby="pricing-details-heading"
      className="mt-10 scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ring-1 ring-slate-100"
    >
      <h3 id="pricing-details-heading" className="text-sm font-semibold text-slate-900">{tr("プラン別の詳細比較")}</h3>

      <div className="mt-4">
        <p className="mb-3 text-xs text-slate-500 sm:hidden">{tr("横にスクロールして比較できます")}</p>
        <HorizontalScrollHint
          className="relative min-w-0"
          viewportClassName="overflow-x-auto overscroll-x-contain"
          showEdgeFade={false}
        >
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <caption className="sr-only">{tr("Infomii プラン比較")}</caption>
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-slate-500">
                  {tr("項目")}
                </th>
                <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-slate-600">
                  Free
                </th>
                <th scope="col" className="border-x border-slate-200 bg-emerald-50/80 px-3 py-3 text-center text-xs font-semibold text-emerald-800">
                  Pro
                </th>
                <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-slate-600">
                  Business
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <th scope="row" className="px-4 py-2.5 text-left font-medium text-slate-700">
                  {tr("公開ページ数")}
                </th>
                <td className="px-3 py-2.5 text-center tabular-nums">{tr("2本")}</td>
                <td className="border-x border-slate-100 bg-emerald-50/40 px-3 py-2.5 text-center tabular-nums">{tr("最大20本")}</td>
                <td className="px-3 py-2.5 text-center font-semibold text-emerald-700">{tr("無制限")}</td>
              </tr>
              <tr>
                <th scope="row" className="px-4 py-2.5 text-left font-medium text-slate-700">
                  {tr("QR / テンプレ")}
                </th>
                <td className="px-3 py-2.5 text-center">{yes}</td>
                <td className="border-x border-slate-100 bg-emerald-50/40 px-3 py-2.5 text-center">{yes}</td>
                <td className="px-3 py-2.5 text-center">{yes}</td>
              </tr>
              <tr>
                <th scope="row" className="px-4 py-2.5 text-left font-medium text-slate-700">
                  {tr("閲覧分析")}
                </th>
                <td className="px-3 py-2.5 text-center">{no}</td>
                <td className="border-x border-slate-100 bg-emerald-50/40 px-3 py-2.5 text-center">{yes}</td>
                <td className="px-3 py-2.5 text-center">{yes}</td>
              </tr>
              <tr>
                <th scope="row" className="px-4 py-2.5 text-left font-medium text-slate-700">
                  {tr("チーム招待")}
                </th>
                <td className="px-3 py-2.5 text-center">{no}</td>
                <td className="border-x border-slate-100 bg-emerald-50/40 px-3 py-2.5 text-center">{no}</td>
                <td className="px-3 py-2.5 text-center">
                  {yes}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-4 py-2.5 text-left font-medium text-slate-700">
                  {tr("多言語自動翻訳")}
                </th>
                <td className="px-3 py-2.5 text-center">{no}</td>
                <td className="border-x border-slate-100 bg-emerald-50/40 px-3 py-2.5 text-center">{no}</td>
                <td className="px-3 py-2.5 text-center">
                  {yes}
                </td>
              </tr>
            </tbody>
          </table>
        </HorizontalScrollHint>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button href={freeSignupHref} className="min-h-[44px] !bg-emerald-600 !text-white hover:!bg-emerald-700">
            {tr("無料ではじめる")}
          </Button>
          <CheckoutButton lang={lang} plan="pro" variant="secondary" className="min-h-[44px]">
            {tr("Proを試す")}{hasProAnnual ? tr("（月払い）") : ""}
          </CheckoutButton>
          <CheckoutButton lang={lang} plan="business" variant="secondary" className="min-h-[44px]" adaptiveBusinessCta>
            {tr("Businessを見る")}
          </CheckoutButton>
        </div>
      </div>
    </section>
  );
}
