"use client";

import { useBlankWork } from "../useBlankWork";
import { useSiteText } from "@/components/SiteLanguage";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  deletePage,
  getCurrentUserHotelRole,
  getCurrentHotelViewMetrics,
  getDashboardBootstrapData,
  listPageConnectionSetsForHotel,
  setInformationStatusBySlug,
  type PageConnectionSet,
  type PageRow,
} from "@/lib/storage";
import { PlanLimitModal } from "@/components/plan-limit/PlanLimitModal";
import { AppHomeStatsStrip } from "../AppHomeStatsStrip";
import { AppPageSetsList } from "../AppPageSetsList";
import { APP_PAGES_TAB_LABEL } from "@/lib/app-branding";
import { AppEmptyState } from "../AppEmptyState";
import { AppIconEmptyPages } from "../icons/AppIconSet";
import { AppShellLink } from "../AppShellLink";
import { AppTabPage } from "../primitives/AppTabPage";
import { useAppToast } from "../AppToastProvider";
import { useAppDialog } from "../AppDialogProvider";
import { PageHelp } from "@/components/help/PageHelp";
import { PAGE_HELP } from "@/lib/page-help-content";
import {
  getPagesListViewCache,
  setPagesListViewCache,
} from "@/lib/session-resume-cache";
import { AppPageLoading } from "../AppPageLoading";

const APP_PAGES_LOAD_TIMEOUT_MS = 10_000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("timeout")), timeoutMs);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export function AppPagesListView() {
  const tr = useSiteText();
  const initialCache = getPagesListViewCache();
  const [sets, setSets] = useState<PageConnectionSet[]>(initialCache?.sets ?? []);
  const [infoBySlug, setInfoBySlug] = useState<
    Map<string, { status?: string; updatedAt?: string }>
  >(initialCache?.infoBySlug ?? new Map());
  const [totalViews7d, setTotalViews7d] = useState<number | null>(initialCache?.totalViews7d ?? null);
  const [loading, setLoading] = useState(!initialCache);
  const [refreshing, setRefreshing] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [role, setRole] = useState<"owner" | "admin" | "editor" | "viewer" | null>(
    initialCache?.role ?? null,
  );
  const deleteBusyRef = useRef(false);
  const { showToast } = useAppToast();
  const { confirm } = useAppDialog();
  const { limitPlan, creating, handleCreate, planLimitModalOpen, setPlanLimitModalOpen } = useBlankWork();

  const canEdit = role === "owner" || role === "admin" || role === "editor";
  const pageCount = sets.reduce((acc, set) => acc + set.pageCount, 0);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    const hasCache = Boolean(getPagesListViewCache());
    if (!opts?.silent && !hasCache) {
      setLoading(true);
    }
    try {
      const [bootstrap, connectionSets, r, metrics] = await withTimeout(
        Promise.all([
          getDashboardBootstrapData(),
          listPageConnectionSetsForHotel().catch(() => []),
          getCurrentUserHotelRole().catch(() => null),
          withTimeout(getCurrentHotelViewMetrics(), 2500).catch(() => null),
        ]),
        APP_PAGES_LOAD_TIMEOUT_MS,
      );
      const nextInfoBySlug = new Map(
        (bootstrap.informations ?? []).map((info) => [
          info.slug,
          { status: info.status, updatedAt: info.updatedAt },
        ]),
      );
      const nextViews = metrics?.totalViews7d ?? null;
      setTotalViews7d(nextViews);
      setRole(r);
      setSets(connectionSets);
      setInfoBySlug(nextInfoBySlug);
      setPagesListViewCache({
        totalViews7d: nextViews,
        sets: connectionSets,
        infoBySlug: nextInfoBySlug,
        role: r,
      });
    } catch {
      if (!getPagesListViewCache()) {
        setSets([]);
        setInfoBySlug(new Map());
        setRole(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void load({ silent: true });
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);



  async function handleTogglePublish(id: string, nextStatus: "draft" | "published") {
    const target = sets.flatMap((s) => s.pages).find((p) => p.id === id);
    if (!target) return;

    const prev = infoBySlug.get(target.slug);
    setInfoBySlug((map) => {
      const next = new Map(map);
      next.set(target.slug, {
        ...prev,
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      });
      return next;
    });
    setTogglingId(id);

    try {
      await setInformationStatusBySlug(target.slug, nextStatus);
      showToast(
        nextStatus === "published" ? "公開しました" : "下書きに戻しました",
        "success",
      );
    } catch (e) {
      setInfoBySlug((map) => {
        const next = new Map(map);
        if (prev) next.set(target.slug, prev);
        else next.delete(target.slug);
        return next;
      });
      showToast((e as Error).message || "公開状態の変更に失敗しました", "error");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete(page: PageRow) {
    if (!canEdit || deleteBusyRef.current) return;
    const ok = await confirm({
      title: "作品を削除",
      message: tr("「{title}」を削除しますか？ 元に戻せません。")
        .replace("{title}", () => page.title?.replace(/\s+/g, " ").trim() || tr("無題")),
      confirmLabel: "削除",
      destructive: true,
    });
    if (!ok) return;
    deleteBusyRef.current = true;
    setDeletingId(page.id);
    try {
      await deletePage(page.id);
      await load();
      showToast("削除しました", "success");
    } catch (e) {
      showToast((e as Error).message || "削除に失敗しました", "error");
    } finally {
      setDeletingId(null);
      deleteBusyRef.current = false;
    }
  }

  async function refreshList() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await load({ silent: true });
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <AppTabPage
      title={tr(APP_PAGES_TAB_LABEL)}
      description={loading ? undefined : pageCount === 1 ? tr("1件") : `${pageCount}${tr("件")}`}
      className="app-pages-tab app-content-together"
      contentClassName="space-y-4"
      headerAction={
        <div className="flex items-center gap-2">
          {!loading && pageCount > 0 ? (
            <button
              type="button"
              onClick={() => void refreshList()}
              disabled={refreshing}
              aria-busy={refreshing}
              title={tr("一覧を更新")}
              style={{ inlineSize: 44, blockSize: 44, minInlineSize: 44, minBlockSize: 44, padding: 0, borderRadius: "50%", boxSizing: "border-box" }}
              className="app-pressable ui-pop-tap grid shrink-0 place-items-center border border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2"
              aria-label={tr("一覧を更新")}
            >
              <svg
                width="20" height="20" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
                aria-hidden="true" className={refreshing ? "motion-safe:animate-spin" : undefined}
              >
                <path d="M20 8a8.5 8.5 0 1 0 .2 7.5M20 3v5h-5" />
              </svg>
            </button>
          ) : null}
          <PageHelp
            size="lg"
            fullWidth
            title={PAGE_HELP.pages.title}
            description={PAGE_HELP.pages.description}
            items={[...PAGE_HELP.pages.items]}
          />
        </div>
      }
    >
      {!loading && pageCount > 0 ? (
        <AppHomeStatsStrip
          pageCount={pageCount}
          publishedCount={sets.reduce((count, set) => count + set.pages.filter(
            (page) => infoBySlug.get(page.slug)?.status === "published",
          ).length, 0)}
          totalViews7d={totalViews7d}
        />
      ) : null}
      {loading ? (
        <AppPageLoading />
      ) : pageCount === 0 ? (
        <AppEmptyState
          icon={<AppIconEmptyPages />}
          title={tr("作品がまだありません")}
          description={tr("AIで作るか、テンプレートから始めると、ここに並びます。")}
          action={
            <div className="flex flex-col gap-3">
              <AppShellLink
                href="/templates"
                className="app-touch-btn app-touch-btn-primary app-pressable flex items-center justify-center bg-[var(--app-accent)] font-semibold !text-white no-underline hover:!text-white"
              >
                {tr("テンプレートへ")}
              </AppShellLink>
              <button
                type="button"
                disabled={creating || !canEdit}
                onClick={() => void handleCreate()}
                className="app-touch-btn app-pressable border border-[var(--app-border)] bg-[var(--app-surface)] font-semibold text-[var(--app-text)]"
              >
                {tr("空の作品から作る")}
              </button>
            </div>
          }
        />
      ) : (
        <AppPageSetsList
          sets={sets}
          infoBySlug={infoBySlug}
          togglingId={togglingId}
          deletingId={deletingId}
          canEdit={canEdit}
          onTogglePublish={handleTogglePublish}
          onDelete={(page) => void handleDelete(page)}
        />
      )}


      <PlanLimitModal currentPlan={limitPlan} open={planLimitModalOpen} onClose={() => setPlanLimitModalOpen(false)} />
    </AppTabPage>
  );
}
