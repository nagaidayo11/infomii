"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createDefaultGuestShellConfig,
  DEFAULT_GUEST_SHELL_PHONE,
  getGuestShellLabelJa,
  getGuestShellNavStyle,
  guestShellLabelNeedsTranslation,
  GUEST_SHELL_MIGRATION_SQL,
  GUEST_SHELL_TAB_ICON_CHOICES,
  resolveGuestShellTabIcon,
  withGuestShellLabelTranslation,
  withGuestShellNavStyle,
  writeGuestShellLabelJa,
  type GuestShellConfig,
  type GuestShellNavStyle,
  type GuestShellTab,
  type GuestShellTabIcon,
  type GuestShellTabType,
} from "@/lib/guest-shell";
import { resolveGuestNavLinkLimit, type PlanLimitTier } from "@/lib/plan-limits";
import { getLocalizedContent } from "@/lib/localized-content";
import { PAGE_GUEST_SHELL_MIGRATION_SQL } from "@/lib/page-guest-shell";
import { createBlankPage, listPagesForHotel, type PageRow } from "@/lib/storage";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";
import { GuestShellTabIconGlyph } from "@/components/guest/GuestShellTabIconGlyph";

const TYPE_LABEL: Record<Exclude<GuestShellTabType, "locale">, string> = {
  home: "ホーム",
  phone: "電話",
  page: "ページ",
};

/** Hard cap stored in guest_shell JSON (see parseGuestShellConfig). */
const HARD_MAX_TABS = 5;

const NAV_STYLE_OPTIONS: Array<{ value: GuestShellNavStyle; label: string; hint: string }> = [
  { value: "off", label: "なし", hint: "ナビを表示しません" },
  { value: "tabs", label: "下タブ", hint: "画面下に常時表示" },
  { value: "hamburger", label: "ハンバーガー", hint: "右上から必要な分だけ下に開く" },
];

function NavStyleSketch({
  kind,
  selected,
}: {
  kind: GuestShellNavStyle;
  selected: boolean;
}) {
  const ink = selected ? "#ffffff" : "#334155";
  const paper = selected ? "rgba(255,255,255,0.14)" : "#f8fafc";
  const line = selected ? "rgba(255,255,255,0.7)" : "#cbd5e1";
  return (
    <svg width="34" height="44" viewBox="0 0 34 44" aria-hidden className="shrink-0">
      <rect x="1" y="1" width="32" height="42" rx="6" fill={paper} stroke={line} />
      <rect x="8" y="7" width="12" height="2" rx="1" fill={ink} opacity="0.85" />
      <rect x="8" y="12" width="18" height="1.4" rx="0.7" fill={ink} opacity="0.28" />
      <rect x="8" y="16" width="14" height="1.4" rx="0.7" fill={ink} opacity="0.28" />
      {kind === "tabs" ? <rect x="5" y="35" width="24" height="4.5" rx="1.4" fill={ink} /> : null}
      {kind === "hamburger" ? (
        <g stroke={ink} strokeWidth="1.3" strokeLinecap="round">
          <path d="M21 7.2h7" />
          <path d="M21 10h7" />
          <path d="M21 12.8h7" />
        </g>
      ) : null}
    </svg>
  );
}

function defaultIconForType(type: Exclude<GuestShellTabType, "locale">): GuestShellTabIcon {
  return type;
}

function ensureDefaultTabs(config: GuestShellConfig): GuestShellConfig {
  const navStyle = getGuestShellNavStyle(config);
  const tabs = config.tabs.filter((tab) => tab.type !== "locale");
  const defaultedTabs = tabs.map((tab) =>
    tab.type === "phone" && !tab.phone?.trim()
      ? { ...tab, phone: DEFAULT_GUEST_SHELL_PHONE }
      : tab,
  );
  const normalized: GuestShellConfig = {
    ...config,
    navStyle,
    enabled: navStyle !== "off",
    tabs: defaultedTabs.length > 0 ? defaultedTabs : createDefaultGuestShellConfig().tabs,
  };
  if (normalized.tabs.length > 0) return normalized;
  return createDefaultGuestShellConfig();
}

async function translateJaToEnZhKo(
  text: string,
): Promise<{ en: string; zh: string; ko: string } | null> {
  const supabase = getBrowserSupabaseClient();
  const token = (await supabase?.auth.getSession())?.data.session?.access_token;
  const res = await fetch("/api/ai/translate-content", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { en?: string; zh?: string; ko?: string };
  if (typeof data.en !== "string" || typeof data.zh !== "string" || typeof data.ko !== "string") {
    return null;
  }
  return { en: data.en, zh: data.zh, ko: data.ko };
}

/** Fill missing en/zh/ko for Business before persist (one pass on save). */
export async function ensureGuestShellLabelsTranslated(
  config: GuestShellConfig,
): Promise<GuestShellConfig> {
  const tabs = await Promise.all(
    config.tabs.map(async (tab) => {
      if (!guestShellLabelNeedsTranslation(tab.label, tab.labelTranslatedFrom)) return tab;
      const ja = getGuestShellLabelJa(tab.label).trim();
      if (!ja) return tab;
      const result = await translateJaToEnZhKo(ja);
      if (!result) return tab;
      return withGuestShellLabelTranslation(tab, result);
    }),
  );
  return { ...config, tabs };
}

export type GuestShellEditorFormProps = {
  config: GuestShellConfig;
  onChange: (config: GuestShellConfig) => void;
  /** Pass a config to persist that snapshot (used before leaving for another page). */
  onSave: (nextConfig?: GuestShellConfig) => void | Promise<void>;
  saving?: boolean;
  columnReady?: boolean;
  saveLabel?: string;
  /** When set, shows migration hint for missing DB column */
  migrationScope?: "hotel" | "page";
  /** Optional inheritance banner above the form */
  inheritBanner?: React.ReactNode;
  secondaryActions?: React.ReactNode;
  /** Business: translate labels on save (not while typing) */
  isBusinessPlan?: boolean;
  /** Current plan for Free guest-nav link caps (defaults from isBusinessPlan). */
  planTier?: PlanLimitTier;
  showTranslationHint?: boolean;
  /** Editor sidebar: quieter chrome, same fields. */
  compact?: boolean;
};

export function GuestShellEditorForm({
  config,
  onChange,
  onSave,
  saving = false,
  columnReady = true,
  saveLabel = "保存する",
  migrationScope,
  inheritBanner,
  secondaryActions,
  isBusinessPlan = false,
  planTier,
  showTranslationHint = false,
  compact = false,
}: GuestShellEditorFormProps) {
  const [pages, setPages] = useState<PageRow[]>([]);
  const [openedTabId, setOpenedTabId] = useState<string | null>(null);
  const resolvedPlan: PlanLimitTier =
    planTier ?? (isBusinessPlan ? "business" : "free");
  const maxEnabledTabs = resolveGuestNavLinkLimit(resolvedPlan);
  const editableTabs = config.tabs.filter((tab) => tab.type !== "locale");
  const enabledCount = editableTabs.filter((t) => t.enabled).length;

  useEffect(() => {
    listPagesForHotel().then(setPages).catch(() => setPages([]));
  }, []);

  function updateTab(tabId: string, patch: Partial<GuestShellTab>) {
    if (patch.enabled === true) {
      const current = config.tabs.find((t) => t.id === tabId);
      if (current?.type === "locale" || patch.type === "locale") {
        return;
      }
      if (!current?.enabled && enabledCount >= maxEnabledTabs) {
        return;
      }
    }
    onChange({
      ...config,
      tabs: config.tabs
        .filter((tab) => tab.type !== "locale")
        .map((tab) => (tab.id === tabId ? { ...tab, ...patch } : tab)),
    });
  }

  function handleLabelChange(tab: GuestShellTab, value: string) {
    const nextLabel = writeGuestShellLabelJa(tab.label, value);
    const jaChanged = getGuestShellLabelJa(nextLabel) !== getGuestShellLabelJa(tab.label);
    updateTab(tab.id, {
      label: nextLabel,
      ...(jaChanged ? { labelTranslatedFrom: null } : {}),
    });
  }

  function addLink() {
    if (editableTabs.length >= HARD_MAX_TABS) return;
    const id = `page-${Date.now().toString(36)}`;
    const nextTab: GuestShellTab = {
      id,
      type: "page",
      label: { ja: "新規", en: "New", zh: "新", ko: "신규" },
      enabled: enabledCount < maxEnabledTabs,
      pageSlug: null,
      phone: null,
      icon: "page",
    };
    onChange({
      ...config,
      tabs: [...config.tabs.filter((tab) => tab.type !== "locale"), nextTab],
    });
    setOpenedTabId(id);
  }

  function removeTab(tabId: string) {
    if (editableTabs.length <= 1) return;
    onChange({
      ...config,
      tabs: config.tabs.filter((tab) => tab.id !== tabId && tab.type !== "locale"),
    });
    if (openedTabId === tabId) setOpenedTabId(null);
  }

  const canAddTab = editableTabs.length < HARD_MAX_TABS;
  const migrationSql =
    migrationScope === "page" ? PAGE_GUEST_SHELL_MIGRATION_SQL : GUEST_SHELL_MIGRATION_SQL;
  const migrationTable = migrationScope === "page" ? "pages" : "hotels";
  const navStyle = getGuestShellNavStyle(config);
  const navActive = navStyle !== "off";

  const planHint = !isBusinessPlan && navActive
    ? `表示リンクは最大${maxEnabledTabs}件。言語切替はBusinessプランです。`
    : null;

  return (
    <div className={"app-guest-shell-form " + (compact ? "space-y-3" : "space-y-4")}>
      {inheritBanner}

      {!columnReady && migrationScope ? (
        <section className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-950">
          <p className="font-medium">データベースの準備が必要です</p>
          <p className="mt-1 leading-relaxed">
            Supabase の <code className="rounded bg-amber-100 px-1">{migrationTable}</code> テーブルに{" "}
            <code className="rounded bg-amber-100 px-1">guest_shell</code> 列がまだありません。
            SQL Editor で次を1回実行してから、保存をお試しください。
          </p>
          <pre className="mt-2 overflow-x-auto rounded-md border border-amber-200 bg-white p-2 text-xs text-slate-800">
            {migrationSql}
          </pre>
        </section>
      ) : null}

      <fieldset className="app-guest-shell-nav-style space-y-2">
        <legend className={compact ? "text-[11px] font-medium text-slate-400" : "text-sm font-medium text-slate-800"}>
          {compact ? "表示形式" : "表示形式（いずれか1つ）"}
        </legend>
        {compact ? null : (
          <p className="text-xs text-slate-500">
            下タブとハンバーガーは同時に使えません。リンク設定は共通です。
          </p>
        )}
        <div className={compact ? "grid grid-cols-3 gap-1.5" : "flex flex-col gap-2"}>
          {NAV_STYLE_OPTIONS.map((option) => {
            const selected = navStyle === option.value;
            return (
              <label
                key={option.value}
                className={
                  compact
                    ? "flex cursor-pointer flex-col items-center gap-0.5 rounded-lg border px-1.5 py-2 text-center transition " +
                      (selected
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300")
                    : "flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 transition " +
                      (selected
                        ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600"
                        : "border-slate-200 bg-white hover:bg-slate-50")
                }
              >
                <input
                  type="radio"
                  name="guest-shell-nav-style"
                  value={option.value}
                  checked={selected}
                  onChange={() => onChange(withGuestShellNavStyle(config, option.value))}
                  className={compact ? "sr-only" : "mt-1 accent-emerald-700"}
                />
                <NavStyleSketch kind={option.value} selected={compact && selected} />
                <span className="min-w-0">
                  <span className={"block font-medium " + (compact ? "text-xs" : "text-sm text-slate-900")}>
                    {option.label}
                  </span>
                  {compact ? null : (
                    <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">{option.hint}</span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {compact ? (
        isBusinessPlan && showTranslationHint ? (
          <p className="text-[11px] leading-snug text-slate-400">
            保存時にラベルを自動翻訳します。言語切替はゲストページ右上の Language です。
          </p>
        ) : planHint ? (
          <p className="text-[11px] leading-snug text-slate-400">{planHint}</p>
        ) : null
      ) : (
        <>
          {isBusinessPlan && showTranslationHint ? (
            <p className="text-xs text-slate-500">
              Businessプランでは、保存時にラベルを EN / 中文 / 한국어 へまとめて翻訳します（入力中は翻訳しません）。
            </p>
          ) : null}

          {planHint ? (
            <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
              {resolvedPlan === "pro"
                ? `ゲストナビは最大${maxEnabledTabs}件まで表示できます。言語切替はBusinessプランの機能です（ヘッダーの Language）。`
                : `Freeではゲストナビの表示リンクは最大${maxEnabledTabs}件です。言語切替・多言語はBusinessプランで利用できます（ヘッダーの Language）。`}
            </p>
          ) : null}

          {isBusinessPlan ? (
            <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
              言語切替はゲストページ右上の「Language」からシートで行います。ナビ（下タブ / ハンバーガー）には言語項目を置きません。
            </p>
          ) : null}
        </>
      )}

      <div className={"space-y-2 " + (navActive ? "" : "pointer-events-none opacity-50")}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className={compact ? "text-[11px] font-medium text-slate-400" : "text-xs font-medium text-slate-600"}>
            {compact ? "リンク" : "リンク（共通）"}
            {navActive ? (
              <span className="ml-2 font-normal text-slate-400">
                表示中 {enabledCount}/{maxEnabledTabs}
                {" · "}
                設定 {editableTabs.length}/{HARD_MAX_TABS}
              </span>
            ) : null}
          </p>
          {navActive && canAddTab ? (
            <button
              type="button"
              onClick={addLink}
              className="inline-flex min-h-[32px] items-center justify-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              + リンクを追加
            </button>
          ) : null}
        </div>
        {editableTabs.map((tab) => {
          const enabledHint = tab.enabled ? "表示中" : "非表示";
          const typeLabel = TYPE_LABEL[tab.type as Exclude<GuestShellTabType, "locale">] ?? tab.type;
          const selectedIcon = resolveGuestShellTabIcon(tab);
          return (
            <details
              key={tab.id}
              open={openedTabId === tab.id ? true : undefined}
              onToggle={(event) => {
                const el = event.currentTarget;
                if (el.open) setOpenedTabId(tab.id);
                else if (openedTabId === tab.id) setOpenedTabId(null);
              }}
              className={
                "app-guest-shell-tab group [&_summary::-webkit-details-marker]:hidden " +
                (compact ? "border-b border-slate-100 last:border-b-0" : "rounded-lg border border-slate-200 bg-white")
              }
            >
              <summary className={"app-guest-shell-tab-summary flex cursor-pointer list-none items-center justify-between gap-2 text-left outline-none ring-offset-2 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-emerald-500/30 " + (compact ? "px-1 py-2" : "px-3 py-2.5")}>
                <span className={"flex min-w-0 items-center " + (compact ? "gap-2" : "gap-2.5")}>
                  <span className={"inline-flex shrink-0 items-center justify-center rounded-md bg-slate-50 text-slate-600 " + (compact ? "h-7 w-7" : "h-8 w-8")}>
                    <GuestShellTabIconGlyph name={selectedIcon} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    {compact ? null : (
                      <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
                        {typeLabel}
                      </span>
                    )}
                    <span className={"block truncate font-medium text-slate-800 " + (compact ? "text-sm" : "mt-0.5 text-sm")}>
                      {getGuestShellLabelJa(tab.label) || typeLabel}
                      <span className="ml-2 text-xs font-normal text-slate-400">{enabledHint}</span>
                    </span>
                  </span>
                </span>
                <span
                  className="shrink-0 text-[10px] text-slate-400 transition-transform group-open:rotate-180"
                  aria-hidden
                >
                  ▼
                </span>
              </summary>

              <div className={"space-y-2 " + (compact ? "px-1 pb-3 pt-1" : "border-t border-slate-100 px-3 pb-3 pt-2")}>
                <div className="app-guest-shell-tab-header flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-2">
                    <label className="block text-xs text-slate-500">
                      種類
                      <select
                        value={tab.type}
                        onChange={(e) => {
                          const nextType = e.target.value as Exclude<GuestShellTabType, "locale">;
                          updateTab(tab.id, {
                            type: nextType,
                            icon: defaultIconForType(nextType),
                            pageSlug: nextType === "phone" ? null : tab.pageSlug ?? null,
                            phone:
                              nextType === "phone"
                                ? tab.phone?.trim() || DEFAULT_GUEST_SHELL_PHONE
                                : null,
                          });
                        }}
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800"
                      >
                        <option value="home">ホーム</option>
                        <option value="phone">電話</option>
                        <option value="page">ページ</option>
                      </select>
                    </label>

                    <div className="block text-xs text-slate-500">
                      <span className="block">アイコン</span>
                      <div
                        className="mt-1.5 grid grid-cols-5 gap-1.5 sm:grid-cols-9"
                        role="listbox"
                        aria-label="アイコン"
                      >
                        {GUEST_SHELL_TAB_ICON_CHOICES.map((choice) => {
                          const selected = selectedIcon === choice.value;
                          return (
                            <button
                              key={choice.value}
                              type="button"
                              role="option"
                              aria-selected={selected}
                              title={choice.label}
                              aria-label={choice.label}
                              onClick={() => updateTab(tab.id, { icon: choice.value })}
                              className={
                                "inline-flex h-9 w-full items-center justify-center rounded-md border transition " +
                                (selected
                                  ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600"
                                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50")
                              }
                            >
                              <GuestShellTabIconGlyph name={choice.value} className="h-4 w-4" />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <label className="block text-xs text-slate-500">
                      ラベル
                      <input
                        type="text"
                        value={getGuestShellLabelJa(tab.label)}
                        onChange={(e) => handleLabelChange(tab, e.target.value)}
                        className="app-guest-shell-label-input mt-1 w-full min-w-[8rem] rounded-md border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900"
                        maxLength={20}
                        aria-label={`${typeLabel}のラベル`}
                        placeholder="例: アクセス・地図"
                      />
                    </label>
                    {isBusinessPlan && typeof tab.label === "object" && tab.label ? (
                      <p className="mt-1 truncate text-[10px] text-slate-400">
                        EN {getLocalizedContent(tab.label, "en") || "—"}
                        {" · "}
                        中文 {getLocalizedContent(tab.label, "zh") || "—"}
                        {" · "}
                        KO {getLocalizedContent(tab.label, "ko") || "—"}
                      </p>
                    ) : null}
                  </div>
                  <label className="app-guest-shell-display-toggle inline-flex items-center gap-2 text-xs font-medium text-slate-600">
                    <input
                      type="checkbox"
                      checked={tab.enabled}
                      disabled={!tab.enabled && enabledCount >= maxEnabledTabs}
                      onChange={(e) => updateTab(tab.id, { enabled: e.target.checked })}
                      className="app-guest-shell-checkbox"
                    />
                    <span>表示</span>
                  </label>
                </div>

                {tab.type === "home" || tab.type === "page" ? (
                  <label className="app-guest-shell-field block text-xs text-slate-500">
                    遷移先ページ
                    <select
                      value={tab.pageSlug ?? ""}
                      onChange={(e) =>
                        updateTab(tab.id, { pageSlug: e.target.value.trim() || null })
                      }
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-800"
                    >
                      <option value="">
                        {tab.type === "home" ? "現在のページ（ページトップ）" : "未設定"}
                      </option>
                      {pages.map((page) => (
                        <option key={page.id} value={page.slug}>
                          {page.title || "(無題)"}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}

                {tab.type === "home" || tab.type === "page" ? (
                  <DestinationPageSection
                    tab={tab}
                    pages={pages}
                    config={config}
                    onChange={onChange}
                    onSave={onSave}
                    onPagesLoaded={setPages}
                    disabled={!columnReady || saving}
                  />
                ) : null}

                {tab.type === "phone" ? (
                  <label className="app-guest-shell-field block text-xs text-slate-500">
                    フロント電話番号
                    <input
                      type="tel"
                      value={tab.phone ?? ""}
                      onChange={(e) => updateTab(tab.id, { phone: e.target.value || null })}
                      placeholder="例: 03-1234-5678"
                      className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-2 text-sm text-slate-800"
                    />
                  </label>
                ) : null}

                {editableTabs.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeTab(tab.id)}
                    className="inline-flex min-h-[32px] items-center justify-center rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    このリンクを削除
                  </button>
                ) : null}
              </div>
            </details>
          );
        })}
        {navActive && !canAddTab ? (
          <p className="text-[11px] leading-relaxed text-slate-500">
            リンクは最大{HARD_MAX_TABS}件までです。不要なリンクを削除すると追加できます。
          </p>
        ) : null}
      </div>

      <div className="app-guest-shell-actions flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void Promise.resolve(onSave()).catch(() => undefined)}
          disabled={saving || !columnReady}
          className={
            compact
              ? "inline-flex min-h-[36px] items-center justify-center rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              : "inline-flex min-h-[40px] items-center justify-center rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
          }
        >
          {saving ? "保存中…" : saveLabel}
        </button>
        {secondaryActions}
      </div>
    </div>
  );
}

function withTabPatch(
  config: GuestShellConfig,
  tabId: string,
  patch: Partial<GuestShellTab>,
): GuestShellConfig {
  return {
    ...config,
    tabs: config.tabs.map((tab) => (tab.id === tabId ? { ...tab, ...patch } : tab)),
  };
}

function DestinationPageSection({
  tab,
  pages,
  config,
  onChange,
  onSave,
  onPagesLoaded,
  disabled,
}: {
  tab: GuestShellTab;
  pages: PageRow[];
  config: GuestShellConfig;
  onChange: (config: GuestShellConfig) => void;
  onSave: (nextConfig?: GuestShellConfig) => void | Promise<void>;
  onPagesLoaded: (pages: PageRow[]) => void;
  disabled?: boolean;
}) {
  const router = useRouter();
  const label = getGuestShellLabelJa(tab.label);
  const [draftTitle, setDraftTitle] = useState(label);
  const [titleTouched, setTitleTouched] = useState(false);
  const [busy, setBusy] = useState<"edit" | "create" | null>(null);
  const [error, setError] = useState("");
  const selected = pages.find((page) => page.slug === tab.pageSlug);

  useEffect(() => {
    if (!titleTouched) setDraftTitle(label);
  }, [label, titleTouched]);

  async function openEditor(pageId: string, nextConfig: GuestShellConfig) {
    onChange(nextConfig);
    await onSave(nextConfig);
    router.push(`/editor/${pageId}`);
  }

  async function editSelected() {
    if (!selected || disabled || busy) return;
    setBusy("edit");
    setError("");
    try {
      await openEditor(selected.id, config);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ページを開けませんでした");
      setBusy(null);
    }
  }

  async function createDestination() {
    if (disabled || busy) return;
    const title = draftTitle.trim() || label.trim() || "新しいページ";
    setBusy("create");
    setError("");
    try {
      const pageId = await createBlankPage(title);
      const nextPages = await listPagesForHotel();
      onPagesLoaded(nextPages);
      const created = nextPages.find((page) => page.id === pageId);
      if (!created?.slug) throw new Error("作成したページのURLを取得できませんでした");
      const nextConfig = withTabPatch(config, tab.id, {
        type: "page",
        pageSlug: created.slug,
        phone: null,
      });
      await openEditor(pageId, nextConfig);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ページを作成できませんでした");
      setBusy(null);
    }
  }

  return (
    <div className="space-y-2 rounded-md bg-slate-50 px-2.5 py-2">
      <button
        type="button"
        onClick={() => void editSelected()}
        disabled={disabled || !selected || busy !== null}
        className="inline-flex min-h-[32px] w-full items-center justify-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        {busy === "edit" ? "保存して開いています…" : "このページを編集"}
      </button>
      <label className="block text-xs text-slate-500">
        新しいページ名
        <input
          value={draftTitle}
          onChange={(e) => {
            setTitleTouched(true);
            setDraftTitle(e.target.value);
          }}
          placeholder="ページ名"
          disabled={disabled || busy !== null}
          className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800"
        />
      </label>
      <button
        type="button"
        onClick={() => void createDestination()}
        disabled={disabled || busy !== null}
        className="inline-flex min-h-[32px] w-full items-center justify-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        {busy === "create" ? "作成しています…" : "作って遷移先にする"}
      </button>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

export { ensureDefaultTabs };
