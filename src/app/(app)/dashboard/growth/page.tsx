"use client";

import { useSiteLanguage, useSiteText } from "@/components/SiteLanguage";

import { InfomiiLoader } from "@/components/brand/InfomiiLoader";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { isOpsAdminUser } from "@/lib/ops-auth";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";
import { PageHelp } from "@/components/help/PageHelp";

type GrowthSnapshot = {
  generatedAt: string;
  authUsers: number;
  authUsers7d: number;
  authUsers28d: number;
  likelyTestUsers: number;
  realCustomersEstimate: number;
  hotels: number;
  hotels28d: number;
  hotelsWithMembership: number;
  informations: number;
  publishedPages: number;
  publishedUpdated28d: number;
  editorPages: number;
  subscriptions: number;
  planCounts: { free: number; pro: number; business: number; other: number };
  paidSubscriptions: number;
  notes: string[];
};

function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export default function DashboardGrowthPage() {
  const lang = useSiteLanguage();
  const tr = useSiteText();
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<GrowthSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const allowed = Boolean(user && isOpsAdminUser(user));

  const load = useCallback(async () => {
    if (!user || !isOpsAdminUser(user)) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const client = getBrowserSupabaseClient();
      const {
        data: { session },
      } = (await client?.auth.getSession()) ?? { data: { session: null } };
      const token = session?.access_token;
      if (!token) throw new Error("セッションがありません");
      const res = await fetch("/api/ops/growth", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = (await res.json()) as GrowthSnapshot & { message?: string };
      if (!res.ok) throw new Error(json.message || "取得に失敗しました");
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "取得に失敗しました");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    void load();
  }, [authLoading, load]);

  if (authLoading || loading) {
    return (
      <main className="app-main-container py-8">
        <InfomiiLoader />
      </main>
    );
  }

  if (!allowed) {
    return (
      <main className="app-main-container py-8">
        <h1 className="text-xl font-semibold text-slate-900">{tr("成長指標")}</h1>
        <p className="mt-2 text-sm text-slate-600">{tr("このページは運用管理者のみ利用できます。")}</p>
      </main>
    );
  }

  return (
    <main className="app-main-container space-y-6 py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{tr("成長指標")}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {tr("週次で見る実顧客・公開・課金のスナップショット（ops admin）")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="app-button-native rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {tr("再読み込み")}
        </button>
      </div>

      <PageHelp
        title={tr("見方")}
        description={tr("Authユーザーはテスト除外の見積もりも併記。施設数はデモ含むため、所属付き施設数を優先してください。有料は subscriptions の plan 集計です。")}
      />

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{tr(error)}</p>
      ) : null}

      {data ? (
        <>
          <p className="text-xs text-slate-500">
            {tr("更新:")} {new Date(data.generatedAt).toLocaleString(lang)}
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label={tr("登録ユーザー（Auth）")}
              value={data.authUsers}
              hint={tr("推定利用者数 {n}（テストアカウント {m} 件を除外）").replace("{n}", String(data.realCustomersEstimate)).replace("{m}", String(data.likelyTestUsers))}
            />
            <StatCard label={tr("新規登録 7日 / 28日")} value={`${data.authUsers7d} / ${data.authUsers28d}`} />
            <StatCard
              label={tr("所属付き施設")}
              value={data.hotelsWithMembership}
              hint={tr("デモを含む施設総数 {n}").replace("{n}", String(data.hotels))}
            />
            <StatCard
              label={tr("公開ページ")}
              value={data.publishedPages}
              hint={tr("過去28日の更新 {n} 件 · 下書きを含む案内 {m} 件").replace("{n}", String(data.publishedUpdated28d)).replace("{m}", String(data.informations))}
            />
            <StatCard label={tr("エディタ pages")} value={data.editorPages} />
            <StatCard
              label={tr("有料サブスク")}
              value={data.paidSubscriptions}
              hint={`Free ${data.planCounts.free} / Pro ${data.planCounts.pro} / Business ${data.planCounts.business}`}
            />
            <StatCard label={tr("施設 新規28日")} value={data.hotels28d} />
            <StatCard label={tr("subscriptions 行")} value={data.subscriptions} />
          </div>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
            {data.notes.map((note) => (
              <li key={note}>{tr(note)}</li>
            ))}
          </ul>
        </>
      ) : null}
    </main>
  );
}
