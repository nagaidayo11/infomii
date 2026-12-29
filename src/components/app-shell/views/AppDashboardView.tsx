"use client";

import { useSiteLanguage, useSiteText } from "@/components/SiteLanguage";

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { PublishModal } from "@/components/editor/PublishModal";
import {
  buildPagePublicUrl,
  getCurrentUserHotelRole,
  getDashboardBootstrapData,
  listPagesForHotel,
  type DashboardBootstrapData,
  type PageRow,
} from "@/lib/storage";
import { formatDisplayNameWithSan } from "@/lib/user-label";
import { useProfileDisplayName } from "@/lib/use-profile-display-name";
import { useNotifyNativeAppShellWhenReady } from "@/lib/native-app-bridge";
import {
  getDashboardViewCache,
  setDashboardViewCache,
} from "@/lib/session-resume-cache";
import { AppHomeContinueCard } from "../AppHomeContinueCard";
import { AppEmptyState } from "../AppEmptyState";
import { AppIconEmptyPages } from "../icons/AppIconSet";
import { AppShellLink } from "../AppShellLink";
import { AppSection } from "../primitives/AppSection";
import { AppTabPage } from "../primitives/AppTabPage";
import { usePendingPublishApprovalCount } from "@/components/app/usePendingPublishApprovalCount";
import { AppPageLoading } from "../AppPageLoading";

const APP_DASHBOARD_LOAD_TIMEOUT_MS = 10_000;

const starterLabels: Record<string, Record<string, string>> = {
  en: { キッチンカー:"Food truck", 出店予定:"Weekly stops", 仕事:"Work", サロン:"Salon" },
  ko: { キッチンカー:"푸드트럭", 出店予定:"영업 일정", 仕事:"업무", サロン:"미용실" },
  zh: { キッチンカー:"餐车", 出店予定:"出摊日程", 仕事:"工作", サロン:"美发店" },
  "zh-TW": { キッチンカー:"餐車", 出店予定:"出攤日程", 仕事:"工作", サロン:"美髮店" },
};

const APP_HOME_STARTERS = [
  {
    href: "/templates?category=travel",
    image: "/templates/previews/travel/travel-itinerary.jpg",
    kicker: "旅",
    title: "旅行しおり",
    body: "日程・持ち物・MAP",
  },
  {
    href: "/templates?category=oshi",
    image: "/templates/previews/oshi/oshi-live-set.jpg",
    kicker: "推し活",
    title: "ライブ遠征",
    body: "集合・グッズ・帰り",
  },
  {
    href: "/templates?category=personal",
    image: "/templates/previews/personal/personal-date-plan.jpg",
    kicker: "予定",
    title: "おでかけ",
    body: "リンク・予定・メモ",
  },
  {
    href: "/templates?category=food",
    image: "/templates/previews/food/food-truck-weekly.jpg",
    kicker: "フード", title: "キッチンカー", body: "出店予定",
  },
  {
    href: "/templates?category=lightbiz",
    image: "/templates/previews/lightbiz/lightbiz-salon.jpg",
    kicker: "仕事", title: "サロン", body: "営業時間",
  },
] as const;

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

function sortPagesByRecent(
  pages: PageRow[],
  infoBySlug: Map<string, { status?: string; updatedAt?: string }>,
): PageRow[] {
  return [...pages].sort((a, b) => {
    const aTime = infoBySlug.get(a.slug)?.updatedAt ?? "";
    const bTime = infoBySlug.get(b.slug)?.updatedAt ?? "";
    return bTime.localeCompare(aTime);
  });
}

export function AppDashboardView() {
  const tr = useSiteText();
  const lang = useSiteLanguage();
  const starterText = (value: string) => starterLabels[lang]?.[value] ?? tr(value);
  const initialCache = getDashboardViewCache();
  const [bootstrap, setBootstrap] = useState<DashboardBootstrapData | null>(
    initialCache?.bootstrap ?? null,
  );
  const { displayName: profileDisplayName, loaded: profileLoaded } = useProfileDisplayName();
  const [pages, setPages] = useState<PageRow[]>(initialCache?.pages ?? []);
  const [loading, setLoading] = useState(!initialCache);
  const [role, setRole] = useState<"owner" | "admin" | "editor" | "viewer" | null>(
    initialCache?.role ?? null,
  );
  const [sharePage, setSharePage] = useState<{
    title: string;
    slug: string;
    publicUrl: string;
  } | null>(null);

  const canEdit = role === "owner" || role === "admin" || role === "editor";
  const teamPendingApprovals = usePendingPublishApprovalCount();

  useNotifyNativeAppShellWhenReady(!loading && profileLoaded);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    const hasCache = Boolean(getDashboardViewCache());
    if (!opts?.silent && !hasCache) {
      setLoading(true);
    }
    try {
      const [b, r, pageResult] = await withTimeout(
        Promise.all([
          getDashboardBootstrapData(),
          getCurrentUserHotelRole().catch(() => null),
          listPagesForHotel()
            .then((p) => ({ ok: true as const, pages: p }))
            .catch(() => ({ ok: false as const, pages: [] as PageRow[] })),
        ]),
        APP_DASHBOARD_LOAD_TIMEOUT_MS,
      );
      const nextPages = pageResult.ok ? pageResult.pages : [];
      setBootstrap(b);
      setRole(r);
      if (pageResult.ok) {
        setPages(nextPages);
      }
      setDashboardViewCache({
        bootstrap: b,
        pages: nextPages,
        role: r,
      });
    } catch {
      if (!getDashboardViewCache()) {
        setBootstrap(null);
        setRole(null);
        setPages([]);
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

  const displayName = profileDisplayName?.trim() ?? "";
  const greetingName = lang === "ja" && displayName ? formatDisplayNameWithSan(displayName) : displayName || null;

  const infoBySlug = useMemo(
    () => new Map((bootstrap?.informations ?? []).map((info) => [info.slug, info])),
    [bootstrap?.informations],
  );

  const sortedPages = useMemo(
    () => sortPagesByRecent(pages, infoBySlug),
    [pages, infoBySlug],
  );
  const continuePage = sortedPages[0] ?? null;
  const pageCount = pages.length;

  return (
    <AppTabPage
      title={greetingName ?? "Infomii"}
      description={pageCount > 0 ? tr("続きから、すぐ編集。") : tr("好きな案内を、1ページに。")}
      className="pb-4"
      contentClassName="space-y-4"
    >
      {loading ? (
        <AppPageLoading />
      ) : (
        <>
          {teamPendingApprovals > 0 ? (
            <AppSection revealDelay={0}>
              <AppShellLink
                href="/dashboard/team"
                className="block rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
              >
                <span className="font-semibold">{tr("公開の承認待ちが")} {teamPendingApprovals} {tr("件")}</span>
                <span className="mt-0.5 block text-xs text-amber-800/90">{tr("チーム画面で確認できます")}</span>
              </AppShellLink>
            </AppSection>
          ) : null}

          {continuePage ? (
            <AppSection revealDelay={75}>
              <AppHomeContinueCard
                key={continuePage.id}
                pageId={continuePage.id}
                title={continuePage.title}
                status={infoBySlug.get(continuePage.slug)?.status === "published" ? "published" : "draft"}
                updatedAt={infoBySlug.get(continuePage.slug)?.updatedAt ?? ""}
                onShare={
                  infoBySlug.get(continuePage.slug)?.status === "published"
                    ? () =>
                        setSharePage({
                          title: continuePage.title.trim() || "無題",
                          slug: continuePage.slug,
                          publicUrl: buildPagePublicUrl(continuePage.slug),
                        })
                    : undefined
                }
              />
            </AppSection>
          ) : (
            <AppSection revealDelay={60}>
              <AppEmptyState
                icon={<AppIconEmptyPages />}
                title={tr("まだページがありません")}
                description={tr("AIでつくるか、テンプレートから始めてみましょう。")}
                action={
                  <AppShellLink
                    href="/templates"
                    className="app-touch-btn app-touch-btn-primary app-pressable flex items-center justify-center bg-[var(--app-accent)] font-semibold !text-white"
                  >
                    {tr("テンプレートを選ぶ")}
                  </AppShellLink>
                }
              />
            </AppSection>
          )}

          {canEdit ? (
            <AppSection revealDelay={35}>
              <div className="app-home-starter-panel">
                <div className="app-home-starter-head">
                  <div>
                    <p className="app-home-starter-kicker">{tr("テンプレから始める")}</p>
                    <h2 className="app-home-starter-title">{tr("近い用途を選ぶ")}</h2>
                  </div>
                  <AppShellLink href="/templates" className="app-home-starter-more app-pressable">
                    {tr("すべて")}
                  </AppShellLink>
                </div>
                <div className="app-home-starter-grid">
                  {APP_HOME_STARTERS.map((item) => (
                    <AppShellLink
                      key={item.href}
                      href={item.href}
                      data-craft={item.href.split("=")[1]}
                      className="app-home-starter-card app-pressable ui-pop-tap no-underline"
                      style={{ "--starter-image": `url(${item.image})` } as CSSProperties}
                    >
                      <span className="app-home-starter-badge">{starterText(item.kicker)}</span>
                      <span className="app-home-starter-card-title">{starterText(item.title)}</span>
                      <span className="app-home-starter-card-body">{starterText(item.body)}</span>
                    </AppShellLink>
                  ))}
                </div>
              </div>
            </AppSection>
          ) : null}

        </>
      )}
      {sharePage ? (
        <PublishModal
          variant="share"
          publicUrl={sharePage.publicUrl}
          pageTitle={sharePage.title}
          slug={sharePage.slug}
          onClose={() => setSharePage(null)}
        />
      ) : null}
    </AppTabPage>
  );
}
