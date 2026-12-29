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
  const [totalViews7d, setTotalViews7d] = useState<number | null>(null);
  const [loading, setLoading] = useState(!initialCache);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [role, setRole] = useState<"owner" | "admin" | "editor" | "viewer" | null>(
    initialCache?.role ?? null,
  );
  const deleteBusyRef = useRef(false);
  const { showToast } = useAppToast();
  const { confirm } = useAppDialog();
  const { creating, handleCreate, planLimitModalOpen, setPlanLimitModalOpen } = useBlankWork();

  const canEdit = role === "owner" || role === "admin" || role === "editor";
  const pageCount = sets.reduce((acc, set) => acc + set.pageCount, 0);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    const hasCache = Boolean(getPagesListViewCache());
    if (!opts?.silent && !hasCache) {
      setLoading(true);
    }
    try {
      const [bootstrap, connectionSets, r] = await withTimeout(
        Promise.all([
          getDashboardBootstrapData(),
          listPageConnectionSetsForHotel().catch(() => []),
          getCurrentUserHotelRole().catch(() => null),
        ]),
        APP_PAGES_LOAD_TIMEOUT_MS,
      );
      const nextInfoBySlug = new Map(
        (bootstrap.informations ?? []).map((info) => [
          info.slug,
          { status: info.status, updatedAt: info.updatedAt },
        ]),
      );
      setRole(r);
      setSets(connectionSets);
      setInfoBySlug(nextInfoBySlug);
      setPagesListViewCache({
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
    let active = true;
    void getCurrentHotelViewMetrics().then((metrics) => {
      if (active) setTotalViews7d(metrics?.totalViews7d ?? null);
    }).catch(() => {});
    return () => { active = false; };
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
      message: `${page.title || tr("無題")}\n${tr("ページを削除しますか？")}\n${tr("削除すると元に戻せません。")}`,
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

  return (
    <AppTabPage
      title={tr(APP_PAGES_TAB_LABEL)}
      description={loading ? undefined : pageCount === 1 ? tr("1件") : `${pageCount}${tr("件")}`}
      className="app-pages-tab"
      contentClassName="space-y-4"
      headerAction={
        <div className="flex items-center gap-2">
          {!loading && pageCount > 0 ? (
            <button
              type="button"
              onClick={() => void load({ silent: true })}
              className="app-pressable ui-pop-tap rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-sm font-medium text-[var(--app-text)]"
              aria-label={tr("一覧を更新")}
            >
              {tr("再取得")}
            </button>
          ) : null}
          <PageHelp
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


      <PlanLimitModal open={planLimitModalOpen} onClose={() => setPlanLimitModalOpen(false)} />
    </AppTabPage>
  );
}
