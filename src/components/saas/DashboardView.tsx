"use client";

import { useSiteLanguage, useSiteText } from "@/components/SiteLanguage";

import { useCallback, useEffect, useRef, useState } from "react";
import { readAndClearDashboardInviteError, readAndClearDashboardInviteSuccess } from "@/lib/invite-pending";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getCurrentUserHotelRole,
  getDashboardBootstrapData,
  getCurrentHotelViewMetrics,
  getPageViewAnalytics,
  createBlankPage,
  deletePage,
  listPagesForHotel,
  listCurrentHotelAuditLogs,
  setInformationStatusBySlug,
  updatePageTitle,
  PAGE_LIMIT_REACHED,
  type PageRow,
  type HotelViewMetrics,
  type PageViewAnalytics,
} from "@/lib/storage";
import type { DashboardBootstrapData } from "@/lib/storage";
import { PlanLimitModal } from "@/components/plan-limit/PlanLimitModal";
import { FullScreenLoadingOverlay } from "@/components/ui/FullScreenLoadingOverlay";
import { UpgradeCtaBanner } from "@/components/dashboard/UpgradeCtaBanner";
import { useRouteProgressLoading } from "@/components/app/RouteProgressContext";
import { useClientShell } from "@/components/app-shell/useClientShell";
import { AppDashboardView } from "@/components/app-shell/views/AppDashboardView";
import { PageCard } from "./PageCard";
import {
  buildPageUpdateActivity,
  RecentFacilityActivity,
  type FacilityActivityItem,
} from "./RecentFacilityActivity";
import { AppPageLoading } from "@/components/app-shell/AppPageLoading";
import { useProfileDisplayName } from "@/lib/use-profile-display-name";
import { formatDisplayNameWithSan } from "@/lib/user-label";
import { listLiveOpsKeysByPageIds, type LiveOpsKey } from "@/lib/editor/live-ops";
import { LiveOpsDashboardHelp } from "@/components/ops/LiveOpsDashboardHelp";
import { usePendingPublishApprovalCount } from "@/components/app/usePendingPublishApprovalCount";
import { EmptyState } from "@/components/ui/EmptyState";
import { dispatchHotelNameUpdated } from "@/lib/use-hotel-name";
import { DashboardContinueCard } from "@/components/dashboard/DashboardContinueCard";
import { PlanUsageStrip } from "@/components/dashboard/PlanUsageStrip";
import { DashboardHomeStarters } from "@/components/dashboard/DashboardHomeStarters";

export function DashboardView() {
  const { isAppShell } = useClientShell();
  return isAppShell ? <AppDashboardView /> : <DashboardViewWeb />;
}

function DashboardViewWeb() {
  const tr = useSiteText();
  const lang = useSiteLanguage();
  const router = useRouter();
  const { displayName, loaded: profileLoaded } = useProfileDisplayName();
  const greetingName = lang === "ja" && displayName ? formatDisplayNameWithSan(displayName) : displayName || null;
  const [bootstrap, setBootstrap] = useState<DashboardBootstrapData | null>(null);
  const [chartDays, setChartDays] = useState<7 | 30>(7);
  const [viewMetrics, setViewMetrics] = useState<HotelViewMetrics | null>(null);
  const [pageViewAnalytics, setPageViewAnalytics] = useState<PageViewAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [planLimitModalOpen, setPlanLimitModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingPublishId, setTogglingPublishId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [role, setRole] = useState<"owner" | "admin" | "editor" | "viewer" | null>(null);
  const [cardPages, setCardPages] = useState<PageRow[]>([]);
  const [liveOpsByPageId, setLiveOpsByPageId] = useState<Record<string, LiveOpsKey[]>>({});
  const [activityItems, setActivityItems] = useState<FacilityActivityItem[]>([]);
  const createBusyRef = useRef(false);
  const deleteBusyRef = useRef(false);
  const [inviteNotice, setInviteNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const canEdit = role === "owner" || role === "admin" || role === "editor";
  const teamPendingApprovals = usePendingPublishApprovalCount();

  useRouteProgressLoading(loading);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (readAndClearDashboardInviteSuccess()) {
      setInviteNotice({ type: "ok", text: tr("招待先に参加しました。") });
    }
    const err = readAndClearDashboardInviteError();
    if (err) {
      setInviteNotice({ type: "err", text: err });
    }
  }, []);

  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    try {
      const [b, v, p, r, pagesResult] = await Promise.all([
        getDashboardBootstrapData(),
        getCurrentHotelViewMetrics().catch(() => null),
        getPageViewAnalytics().catch(() => null),
        getCurrentUserHotelRole().catch(() => null),
        listPagesForHotel()
          .then((pages) => ({ ok: true as const, pages }))
          .catch(() => ({ ok: false as const, pages: [] as PageRow[] })),
      ]);
      setBootstrap(b);
      setViewMetrics(v);
      setPageViewAnalytics(p);
      setRole(r);
      if (b?.hotelName) {
        dispatchHotelNameUpdated(b.hotelName);
      }
      const pageActivity = buildPageUpdateActivity(
        (b?.informations ?? []).map((info) => ({
          id: info.id,
          title: info.title,
          updatedAt: info.updatedAt,
        })),
        5,
      );
      if (b?.subscription?.plan === "business") {
        const logs = await listCurrentHotelAuditLogs(8).catch(() => []);
        if (logs.length > 0) {
          setActivityItems(
            logs.map((log) => ({
              id: log.id,
              message: log.message,
              createdAt: log.createdAt,
            })),
          );
        } else {
          setActivityItems(pageActivity);
        }
      } else {
        setActivityItems(pageActivity);
      }
      if (pagesResult.ok) {
        setCardPages(pagesResult.pages);
        const ops = await listLiveOpsKeysByPageIds(pagesResult.pages.map((p) => p.id)).catch(
          () => ({}) as Record<string, LiveOpsKey[]>,
        );
        setLiveOpsByPageId(ops);
      } else {
        setLiveOpsByPageId({});
      }
    } finally {
      setLoading(false);
    }
  }, []);

  async function handleDeletePage(id: string) {
    if (deleteBusyRef.current) return;
    deleteBusyRef.current = true;
    setDeletingId(id);
    try {
      await deletePage(id);
      setCardPages((prev) => prev.filter((p) => p.id !== id));
      await loadBootstrap();
    } catch (e) {
      alert(e instanceof Error ? e.message : tr("削除に失敗しました"));
    } finally {
      setDeletingId(null);
      deleteBusyRef.current = false;
    }
  }

  async function handleRenamePage(id: string, nextTitle: string) {
    try {
      await updatePageTitle(id, nextTitle);
      setCardPages((prev) =>
        prev.map((page) => (page.id === id ? { ...page, title: nextTitle } : page))
      );
    } catch (e) {
      alert(e instanceof Error ? e.message : tr("ページ名の更新に失敗しました"));
    }
  }

  async function handleTogglePublish(id: string, nextStatus: "draft" | "published") {
    const target = cardPages.find((p) => p.id === id);
    if (!target) return;
    setTogglingPublishId(id);
    try {
      await setInformationStatusBySlug(target.slug, nextStatus);
      await loadBootstrap();
    } catch (e) {
      alert(e instanceof Error ? e.message : tr("公開状態の変更に失敗しました"));
    } finally {
      setTogglingPublishId(null);
    }
  }

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  async function handleCreatePage() {
    if (createBusyRef.current) return;
    const entered = window.prompt(tr("新規ページ名を入力してください"));
    if (entered == null) return;
    const normalizedTitle = entered.trim();
    if (!normalizedTitle) {
      setCreateError(tr("タイトルを入力して下さい。"));
      return;
    }
    setCreateError(null);
    createBusyRef.current = true;
    setCreating(true);
    let navigated = false;
    try {
      const pageId = await createBlankPage(normalizedTitle);
      if (pageId && typeof pageId === "string") {
        router.push(`/editor/${pageId}`);
        navigated = true;
      }
    } catch (e) {
      const err = e as Error & { code?: string };
      const message = err instanceof Error ? err.message : tr("ページの作成に失敗しました");
      if (err.code === PAGE_LIMIT_REACHED) {
        setPlanLimitModalOpen(true);
        setCreateError(null);
      } else {
        setCreateError(message);
      }
    } finally {
      createBusyRef.current = false;
      if (!navigated) setCreating(false);
    }
  }

  const items = cardPages;
  const infoBySlug = new Map((bootstrap?.informations ?? []).map((info) => [info.slug, info]));
  const sortedByRecent = [...items].sort((a, b) => {
    const aTime = infoBySlug.get(a.slug)?.updatedAt ?? "";
    const bTime = infoBySlug.get(b.slug)?.updatedAt ?? "";
    return bTime.localeCompare(aTime);
  });
  const continuePage = sortedByRecent[0] ?? null;
  const recent = sortedByRecent.slice(continuePage ? 1 : 0, continuePage ? 6 : 5);
  const published = items.filter((i) => infoBySlug.get(i.slug)?.status === "published");
  const countsByDate = new Map(pageViewAnalytics?.byDay.map(({ date, count }) => [date, count]));
  const chartData = Array.from({ length: chartDays }, (_, index) => {
    const day = new Date();
    day.setUTCDate(day.getUTCDate() - (chartDays - index - 1));
    const date = day.toISOString().slice(0, 10);
    return { date, label: `${day.getUTCMonth() + 1}/${day.getUTCDate()}`, count: countsByDate.get(date) ?? 0 };
  });
  const chartTotal = chartData.reduce((sum, day) => sum + day.count, 0);
  const chartMax = Math.max(1, ...chartData.map((day) => day.count));
  const sevenDayViews = viewMetrics?.totalViews7d ?? chartData.slice(-7).reduce((sum, day) => sum + day.count, 0);
  const topPages = viewMetrics?.pageStats?.filter((page) => page.views > 0).slice(0, 5) ?? [];
  const topPageMax = Math.max(1, ...topPages.map((page) => page.views));

  if ((loading && !bootstrap) || (!bootstrap?.hotelName && !profileLoaded)) {
    return <AppPageLoading />;
  }

  return (
    <div className="app-main-container space-y-6">
      {inviteNotice ? (
        <div
          className={
            "rounded-lg border px-4 py-3 text-sm " +
            (inviteNotice.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900")
          }
        >
          {inviteNotice.text}
        </div>
      ) : null}

      <header className="app-page-header flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {bootstrap?.hotelName ? (
            <p className="truncate text-sm font-medium text-slate-600" title={bootstrap.hotelName}>
              {bootstrap.hotelName}
            </p>
          ) : profileLoaded && greetingName ? (
            <p className="text-sm text-slate-500">{greetingName}</p>
          ) : null}
          <div className="flex items-start gap-2">
            <h1
              className={
                (bootstrap?.hotelName) || (profileLoaded && greetingName)
                  ? "mt-1 app-page-title"
                  : "app-page-title"
              }
            >
              {tr("ダッシュボード")}
            </h1>
            <LiveOpsDashboardHelp className="mt-1 shrink-0" />
          </div>
        </div>
        {!loading && canEdit ? (
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={handleCreatePage}
              disabled={creating}
              className="app-button-native inline-flex min-h-[40px] items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium !text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {creating ? tr("作成中…") : tr("ページを作成")}
            </button>
            <Link
              href="/templates?category=business"
              className="app-button-native inline-flex min-h-[40px] items-center justify-center rounded-md border border-[#e6e8eb] bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              {tr("テンプレート")}
            </Link>
          </div>
        ) : null}
      </header>

      {role === "viewer" && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
          {tr("閲覧権限のため、ページの作成・編集はできません。オーナーに編集権限の付与を依頼してください。")}
        </p>
      )}

      {teamPendingApprovals > 0 ? (
        <Link
          href="/dashboard/team"
          className="block rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 transition hover:bg-amber-100/80"
        >
          <span className="font-semibold">{tr("公開の承認待ちが")} {teamPendingApprovals} {tr("件あります")}</span>
          <span className="mt-0.5 block text-xs text-amber-800/90">{tr("チーム画面で内容を確認し、承認または却下できます。")}</span>
        </Link>
      ) : null}

      {createError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {createError}
        </div>
      )}

      {loading ? (
        <div className="h-80 animate-pulse rounded-2xl bg-slate-100" aria-label={tr("利用状況を読み込み中")} />
      ) : (
        <section aria-label={tr("案内ページの利用状況")} className="space-y-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[
              { label: tr("閲覧数 · 7日間"), value: viewMetrics || pageViewAnalytics ? sevenDayViews : null, href: "/dashboard/analytics", primary: true },
              { label: tr("QR経由 · 7日間"), value: viewMetrics?.qrViews7d, href: "/dashboard/qr" },
              { label: tr("公開中のページ"), value: published.length, href: "/dashboard/pages" },
              { label: tr("下書き"), value: items.length - published.length, href: "/dashboard/pages" },
            ].map(({ label, value, href, primary }) => (
              <Link key={label} href={href} className="dashboard-metric rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 sm:p-5">
                <span className="flex justify-between gap-1 text-xs font-medium">
                  {label}<span aria-hidden="true" className={primary ? "text-emerald-700" : undefined}>↗</span>
                </span>
                <span className="mt-3 block text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">{value?.toLocaleString(lang) ?? "—"}</span>
              </Link>
            ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-700">{tr("閲覧の推移")}</h2>
                  <p className="mt-1 text-3xl font-semibold tabular-nums text-slate-950">
                    {pageViewAnalytics ? chartTotal.toLocaleString(lang) : "—"}
                    <span className="ml-2 text-xs font-medium text-slate-500">{" "}{tr("閲覧")}</span>
                  </p>
                </div>
                <div className="flex gap-0.5 rounded-lg bg-slate-100 p-1" aria-label={tr("集計期間")}>
                  {([7, 30] as const).map((days) => (
                    <button key={days} type="button" aria-pressed={chartDays === days} onClick={() => setChartDays(days)} className={`rounded-md px-3 py-1 text-xs font-medium ${chartDays === days ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>
                      {days}{tr("日")}
                    </button>
                  ))}
                </div>
              </div>
              {pageViewAnalytics ? (
                <div className="relative mt-5">
                  {chartTotal === 0 && (
                    <p className="pointer-events-none absolute inset-x-0 top-1/3 text-center text-xs text-slate-500">{tr("この期間の閲覧はまだありません")}</p>
                  )}
                  <ol className="flex h-36 items-end gap-1 border-b border-slate-200 bg-[linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[length:100%_25%] px-1 sm:gap-2" aria-label={tr("日別の閲覧数（UTC）")}>
                    {chartData.map((day) => (
                      <li key={day.date} className="flex h-full min-w-0 flex-1 items-end" title={`${day.label} · ${day.count} ${tr("閲覧")}`}>
                        <span className="sr-only">{day.label} · {day.count} {tr("閲覧")}</span>
                        <span aria-hidden="true" className={`w-full rounded-t ${day.count ? "bg-emerald-600 hover:bg-emerald-700" : "bg-slate-200"}`} style={{ height: day.count ? `${day.count / chartMax * 100}%` : 1 }} />
                      </li>
                    ))}
                  </ol>
                  <div className="mt-2 flex justify-between text-xs tabular-nums text-slate-500" aria-hidden="true">
                    <span>{chartData[0]?.label}</span>
                    <span>{chartData.at(-1)?.label}</span>
                  </div>
                </div>
              ) : (
                <p className="grid h-40 place-items-center text-sm text-slate-500">{tr("閲覧データを取得できませんでした")}</p>
              )}
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-slate-900">{tr("人気ページ · 7日間")}</h2>
                <Link href="/dashboard/analytics" className="shrink-0 text-xs font-medium text-emerald-700 hover:underline">{tr("分析へ ↗")}</Link>
              </div>
              {topPages.length > 0 ? (
                <ol className="mt-5 space-y-4">
                  {topPages.map((page) => (
                    <li key={page.informationId}>
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="truncate text-slate-700" title={page.title}>{page.title}</span>
                        <span className="shrink-0 font-semibold tabular-nums text-slate-900">{page.views.toLocaleString(lang)}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-slate-100" aria-hidden="true">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${page.views / topPageMax * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-5 text-sm text-slate-500">
                  {viewMetrics ? tr("閲覧されたページがここに表示されます。") : tr("ページ別の閲覧数を取得できませんでした。")}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {!loading && canEdit && items.length === 0 ? <DashboardHomeStarters /> : null}

      {!loading && continuePage ? (
        <DashboardContinueCard
          pageId={continuePage.id}
          title={continuePage.title}
          status={infoBySlug.get(continuePage.slug)?.status === "published" ? "published" : "draft"}
          updatedAt={infoBySlug.get(continuePage.slug)?.updatedAt ?? new Date().toISOString()}
        />
      ) : null}

      {!loading && bootstrap?.subscription ? (
        <PlanUsageStrip
          plan={bootstrap.subscription.plan}
          createdCount={bootstrap.createdPageCount ?? items.length}
          maxPublishedPages={bootstrap.subscription.maxPublishedPages}
        />
      ) : null}

      {!loading && bootstrap?.subscription ? (
        <UpgradeCtaBanner
          currentPlan={bootstrap.subscription.plan as "free" | "pro" | "business"}
          createdCount={bootstrap.createdPageCount ?? items.length}
          maxPublishedPages={bootstrap.subscription.maxPublishedPages}
        />
      ) : null}

      <details className="app-smooth-details rounded-xl border border-slate-200 bg-white">
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-slate-700">{tr("最近の活動")}</summary>
        <div className="px-4 pb-4">
          <RecentFacilityActivity
            items={activityItems}
            loading={loading}
            moreHref={bootstrap?.subscription?.plan === "business" ? "/dashboard/team" : "/settings"}
            moreLabel={bootstrap?.subscription?.plan === "business" ? tr("チーム・履歴へ") : tr("設定へ")}
            emptyHint={tr("ページを編集すると、ここに最近の活動が表示されます")}
          />
        </div>
      </details>

      {(loading || items.length === 0 || recent.length > 0) ? (
      <section>
        <div className="flex items-center justify-between gap-2">
          <h2 className="app-section-title">{tr("最近のページ")}</h2>
          <Link href="/dashboard/pages" className="text-xs font-medium text-slate-500 hover:text-slate-800">
            {tr("すべて見る")}
          </Link>
        </div>
        {loading ? (
          <div className="mt-3 space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[72px] animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            className="mt-3"
            compact
            title={tr("まだ案内ページがありません")}
            description={tr("テンプレートから始めるか、空白ページを作成すると、ここに最近のページが表示されます。")}
            action={
              canEdit ? (
                <>
                  <Link
                    href="/templates?category=business"
                    className="app-button-native inline-flex min-h-[40px] items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium !text-white hover:bg-slate-800"
                  >
                    {tr("テンプレートを選ぶ")}
                  </Link>
                  <button
                    type="button"
                    onClick={handleCreatePage}
                    disabled={creating}
                    className="app-button-native inline-flex min-h-[40px] items-center justify-center rounded-md border border-[#e6e8eb] bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    {tr("空白から作成")}
                  </button>
                </>
              ) : undefined
            }
          />
        ) : recent.length === 0 ? null : (
          <div className="mt-3 space-y-2">
            {recent.map((item) => {
              const stat = viewMetrics?.pageStats?.find((p) => p.informationId === item.id);
              return (
                <PageCard
                  key={item.id}
                  id={item.id}
                  editHref={`/editor/${item.id}`}
                  title={item.title}
                  slug={item.slug}
                  status={infoBySlug.get(item.slug)?.status === "published" ? "published" : "draft"}
                  updatedAt={infoBySlug.get(item.slug)?.updatedAt ?? new Date().toISOString()}
                  views7d={stat?.views}
                  qrViews7d={stat?.qrViews}
                  onDelete={deletingId ? undefined : handleDeletePage}
                  onRename={canEdit ? handleRenamePage : undefined}
                  onTogglePublish={canEdit ? handleTogglePublish : undefined}
                  publishToggling={togglingPublishId === item.id}
                  canEdit={canEdit}
                  liveOpsKeys={liveOpsByPageId[item.id] ?? []}
                />
              );
            })}
          </div>
        )}
      </section>
      ) : null}

      <p className="text-center text-xs text-slate-500">
        {tr("使いづらい点や、欲しい機能・ブロックがあれば")}{" "}
        <Link href="/contact" className="font-medium text-slate-700 underline underline-offset-2 hover:text-emerald-700">
          {tr("気軽にご連絡ください")}
        </Link>
      </p>

      <PlanLimitModal
        open={planLimitModalOpen}
        onClose={() => setPlanLimitModalOpen(false)}
        currentPlan={bootstrap?.subscription?.plan}
      />
      {mounted && creating &&
        createPortal(
          <FullScreenLoadingOverlay
            title={tr("作成中…")}
            subtitle={tr("新しい案内ページを用意しています")}
            classNameZ="z-40"
          />,
          document.body
        )}
    </div>
  );
}
