"use client";

import { useSiteText } from "@/components/SiteLanguage";
import { SiteLanguageSwitcher } from "@/components/SiteLanguageSwitcher";
import { formatRelativeTime } from "@/lib/format-relative-time";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PageHelp } from "@/components/help/PageHelp";
import { PAGE_HELP } from "@/lib/page-help-content";
import { HeaderTitleSettings } from "./HeaderTitleSettings";

export type EditorTopBarProps = {
  backHref?: string;
  demoMode?: boolean;
  pageTitle: string;
  saving: boolean;
  lastSavedAt: number | null;
  saveError?: string | null;
  onRetry?: () => void;
  status?: "draft" | "published";
  publicUrl: string | null;
  publishing?: boolean;
  /** True while opening QR modal (save only); distinct from full publish flow */
  qrPreparing?: boolean;
  /** True while saving / translating before opening preview */
  previewPreparing?: boolean;
  onBulkFont?: (anchorEl: HTMLElement) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  canClearAll?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onClearAll?: () => void;
  onPreview: () => void;
  onPublish: () => void;
  publishActionLabel?: string;
  onQr: () => void;
  onTogglePublished?: () => void;
  publishToggleLoading?: boolean;
  publishToggleChecked?: boolean;
  onRenamePageTitle?: (nextTitle: string) => Promise<void> | void;
  scrollPriorityMode?: boolean;
  onToggleScrollPriority?: () => void;
  /**
   * Publish status hint shown inline in the header publish cluster
   * (never as a strip under the toolbar — that would shrink the canvas).
   */
  publishNotice?: "draft_off" | "unpublished_changes" | null;
  /** When set, show front-desk quick ops entries for live crowd blocks on this page. */
  liveOpsQuickLinks?: Array<{ href: string; label: string; title?: string }> | null;
};

function PageTitleEditButton({
  pageTitle,
  onRenamePageTitle,
}: {
  pageTitle: string;
  onRenamePageTitle?: (nextTitle: string) => Promise<void> | void;
}) {
  const tr = useSiteText();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(pageTitle ?? "");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (rootRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function commitTitle() {
    if (!onRenamePageTitle) return;
    const next = draft.trim();
    const prev = (pageTitle ?? "").trim();
    if (!next || next === prev) return;
    await onRenamePageTitle(next);
  }

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        aria-label={tr("ページ名、フォント、フォントサイズを変更")}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => { if (!open) setDraft(pageTitle ?? ""); setOpen(!open); }}
        className="grid size-7 place-items-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.75}
            d="M16.862 3.487a2.25 2.25 0 1 1 3.182 3.182L8.25 18.463 4 19.5l1.037-4.25L16.862 3.487z"
          />
        </svg>
      </button>
      {open ? (
        <div
          role="dialog"
          aria-label={tr("ページ名とヘッダー文字")}
          className="absolute left-0 top-full mt-2"
          style={{
            width: 320,
            zIndex: 120,
            padding: 12,
            borderRadius: 12,
            border: "1px solid #e2e8f0",
            background: "#fff",
            boxShadow: "0 12px 32px rgba(15, 23, 42, 0.12)",
          }}
        >
          {onRenamePageTitle ? (
            <label className="mb-3 block">
              <span className="mb-1.5 block text-xs font-medium text-slate-500">{tr("名称")}</span>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => void commitTitle()}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  void commitTitle();
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-slate-400"
              />
            </label>
          ) : null}
          <HeaderTitleSettings />
        </div>
      ) : null}
    </div>
  );
}

function AutosaveStatus({
  saving,
  lastSavedAt,
  saveError,
  onRetry,
}: {
  saving: boolean;
  lastSavedAt: number | null;
  saveError: string | null;
  onRetry?: () => void;
}) {
  const tr = useSiteText();
  const [expiredSave, setExpiredSave] = useState<number | null>(null);
  useEffect(() => {
    if (!lastSavedAt) return;
    const timer = setTimeout(() => setExpiredSave(lastSavedAt), Math.max(0, lastSavedAt + 4000 - Date.now()));
    return () => clearTimeout(timer);
  }, [lastSavedAt]);
  if (saveError) {
    return (
      <span className="flex items-center gap-2 text-xs">
        <span className="text-red-600">{saveError}</span>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="rounded px-2 py-0.5 font-medium text-red-700 underline hover:no-underline"
          >
            {tr("再試行")}
          </button>
        )}
      </span>
    );
  }
  if (saving) {
    return (
      <span className="ui-pop-badge flex items-center gap-1.5 text-xs text-amber-600">
        <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-amber-500" />
        {tr("保存中…")}
      </span>
    );
  }
  if (lastSavedAt != null) {
    const justSaved = expiredSave !== lastSavedAt;
    return (
      <span className="ui-pop-badge flex items-center gap-1.5 text-xs text-slate-500">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-slate-700" />
        {justSaved ? tr("保存しました") : `${tr("保存済み")} · ${formatRelativeTime(lastSavedAt, true)}`}
      </span>
    );
  }
  return <span className="text-xs text-slate-400">{tr("未保存")}</span>;
}

function PreviewIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
      />
    </svg>
  );
}

/**
 * Editor top bar — clean, minimal SaaS style.
 * Back | Title | Autosave | 戻る…一括フォント・プレビュー・QR（lg）| 公開（右）
 */
export function EditorTopBar({
  backHref = "/dashboard",
  demoMode = false,
  pageTitle,
  saving,
  lastSavedAt,
  saveError = null,
  onRetry,
  status = "draft",
  publicUrl,
  publishing = false,
  qrPreparing = false,
  previewPreparing = false,
  onBulkFont,
  canUndo = false,
  canRedo = false,
  canClearAll = false,
  onUndo,
  onRedo,
  onClearAll,
  onPreview,
  onPublish,
  publishActionLabel = "公開",
  onQr,
  onTogglePublished,
  publishToggleLoading = false,
  publishToggleChecked = false,
  onRenamePageTitle,
  scrollPriorityMode = true,
  onToggleScrollPriority,
  publishNotice = null,
  liveOpsQuickLinks = null,
}: EditorTopBarProps) {
  const tr = useSiteText();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const moreMenuPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (moreMenuRef.current?.contains(target)) return;
      if (moreMenuPanelRef.current?.contains(target)) return;
      setMoreOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [moreOpen]);
  const isPublished = status === "published";
  const canTogglePublish = !demoMode && typeof onTogglePublished === "function";
  const showPublishActionButton =
    !demoMode && (!canTogglePublish || publishActionLabel !== "公開");
  const publishUpToDate =
    publishActionLabel === "公開更新" && publishNotice !== "unpublished_changes";
  /** デモ時は枠だけ出さない。編集者（トグルなし）はバッジ+CTAで表示 */
  const showPublishCluster = !demoMode && (canTogglePublish || showPublishActionButton);

  const publishClusterNode =
    showPublishCluster ? (
      <div
        className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-[#e6e8eb] bg-slate-50/90 px-2.5 py-2 sm:flex-row sm:items-center sm:gap-3 sm:py-1.5"
        role="group"
        aria-label={tr("公開設定")}
      >
        {canTogglePublish ? (
          <div
            className="flex min-w-0 items-center gap-2"
            title={
              publishNotice === "draft_off"
                ? tr("公開OFFです。ONにするとプレビュー・QR・公開URLが使えます。")
                : publishToggleChecked
                  ? tr("ON: 公開URL・QRから閲覧できます。OFFにするとゲストは閲覧できません（編集の反映とは別です）。")
                  : tr("OFF: ゲストは閲覧できません。ONにするとURL・QRが有効になります。")
            }
          >
            <button
              type="button"
              role="switch"
              aria-checked={publishToggleChecked}
              aria-label={tr("ゲスト向けの公開")}
              onClick={onTogglePublished}
              disabled={publishToggleLoading || publishing}
              className={
                "relative h-7 w-12 shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 " +
                (publishToggleChecked ? "bg-slate-900" : "bg-slate-300")
              }
            >
              {publishToggleLoading ? (
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/80 border-t-white" />
                </span>
              ) : (
                <span
                  className={
                    "pointer-events-none absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform duration-200 ease-out " +
                    (publishToggleChecked ? "translate-x-5" : "translate-x-0")
                  }
                />
              )}
            </button>
            <div className="min-w-0 leading-tight">
              <div className="text-xs font-semibold text-slate-800">{tr("ゲスト公開")}</div>
              <div
                className={
                  "hidden text-[10px] lg:block " +
                  (publishNotice === "draft_off" ? "font-medium text-amber-700" : "text-slate-500")
                }
              >
                {publishNotice === "draft_off"
                  ? tr("OFF（閲覧不可）")
                  : publishToggleChecked
                    ? tr("閲覧を許可")
                    : tr("閲覧は不可")}
              </div>
            </div>
          </div>
        ) : !demoMode ? (
          <span
            className={
              "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold " +
              (isPublished ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-amber-50 text-amber-800 ring-1 ring-amber-200")
            }
            title={
              publishNotice === "draft_off"
                ? tr("公開OFFです。公開後にプレビュー・QRが使えます。")
                : undefined
            }
          >
            {isPublished ? tr("公開中") : tr("公開OFF")}
          </span>
        ) : null}

        {canTogglePublish && showPublishActionButton ? (
          <div className="hidden h-8 w-px shrink-0 self-stretch bg-slate-200/90 sm:block" aria-hidden />
        ) : null}

        {showPublishActionButton ? (
          <button
            type="button"
            onClick={onPublish}
            disabled={publishing || qrPreparing || publishUpToDate}
            title={
              publishUpToDate
                ? tr("反映する変更はありません")
                : publishNotice === "unpublished_changes"
                  ? tr("未反映の変更を公開ページへ反映します")
                  : tr("編集を公開ページに反映します（翻訳チェックあり）。")
            }
            className={
              "ui-pop-tap shrink-0 rounded-lg px-3.5 py-2 text-xs font-bold transition disabled:cursor-not-allowed sm:py-1.5 " +
              (publishNotice === "unpublished_changes"
                ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30 ring-2 ring-emerald-300 ring-offset-1 hover:bg-emerald-500 disabled:opacity-50"
                : publishUpToDate
                  ? "cursor-not-allowed bg-slate-100 text-slate-400 shadow-none"
                  : "ui-dark-label shadow-sm hover:bg-slate-800 disabled:opacity-50")
            }
          >
            {publishing
              ? tr("処理中…")
              : publishNotice === "unpublished_changes"
                ? `● ${tr(publishActionLabel)}`
                : tr(publishActionLabel)}
          </button>
        ) : null}
      </div>
    ) : null;

  const previewQrBtnClass =
    "ui-pop-tap inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <header
      className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-2 py-1.5 sm:flex-nowrap sm:gap-3 sm:px-4 sm:py-0"
      role="banner"
      aria-label={tr("エディタツールバー")}
    >
      {/* Back to dashboard */}
      <Link
        href={backHref}
        className="flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
        aria-label={tr("ダッシュボードに戻る")}
      >
        <svg
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 19l-7-7 7-7"
          />
        </svg>
        <span className="hidden xl:inline">{backHref === "/dashboard" ? tr("ダッシュボード") : tr("戻る")}</span>
      </Link>

      <div className="h-4 w-px shrink-0 bg-slate-200/80" aria-hidden />

      {/* Page title */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h1
            className="truncate text-sm font-semibold text-slate-900"
            title={pageTitle}
          >
            {demoMode ? tr(pageTitle || "デモ編集画面") : pageTitle || ""}
          </h1>
          <PageTitleEditButton pageTitle={pageTitle ?? ""} onRenamePageTitle={demoMode ? undefined : onRenamePageTitle} />
          {demoMode && (
            <span className="rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
              {tr("デモ")}
            </span>
          )}
          <PageHelp
            className="shrink-0"
            title={PAGE_HELP.editor.title}
            description={PAGE_HELP.editor.description}
            items={[...PAGE_HELP.editor.items]}
            align="left"
          />
        </div>
      </div>

      {/* Autosave */}
      <div className="hidden shrink-0 items-center gap-2 sm:flex sm:gap-3">
        <AutosaveStatus saving={saving} lastSavedAt={lastSavedAt} saveError={saveError} onRetry={onRetry} />
      </div>

      {/* Page controls + プレビュー / QR — lg; モバイルは「その他」 */}
      <div className="hidden shrink-0 items-center gap-1 lg:flex">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo || !onUndo}
          className="ui-pop-tap grid size-8 place-items-center rounded-md text-lg leading-none text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
          title={tr("元に戻す")}
          aria-label={tr("元に戻す")}
        >
          <span aria-hidden="true">↶</span>
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo || !onRedo}
          className="ui-pop-tap grid size-8 place-items-center rounded-md text-lg leading-none text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
          title={tr("やり直す")}
          aria-label={tr("やり直す")}
        >
          <span aria-hidden="true">↷</span>
        </button>
        <button
          type="button"
          onClick={onClearAll}
          disabled={!canClearAll || !onClearAll}
          className="ui-pop-tap rounded-md px-2 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          title={tr("ページ内ブロックを全削除")}
        >
          {tr("全削除")}
        </button>
        {onBulkFont ? (
          <button
            type="button"
            onClick={(e) => onBulkFont(e.currentTarget)}
            data-bulk-font-anchor="true"
            className="ui-pop-tap rounded-md px-2 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
            title={tr("ページ内ブロックのフォントを一括変更")}
          >
            {tr("フォント")}
          </button>
        ) : null}
        {liveOpsQuickLinks && liveOpsQuickLinks.length > 0
          ? liveOpsQuickLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="ui-pop-tap rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-sm font-medium text-emerald-900 transition-colors hover:bg-emerald-100"
                title={link.title ?? `${link.label}クイック切替`}
              >
                {link.label}
              </Link>
            ))
          : null}
        <div className="mx-1 h-5 w-px shrink-0 bg-slate-200" aria-hidden />
        <button
          type="button"
          onClick={onPreview}
          disabled={!publicUrl || previewPreparing}
          title={tr("未反映があれば公開に反映し、ゲスト表示を別タブで開きます")}
          className={previewQrBtnClass + " bg-slate-100"}
        >
          {previewPreparing ? (
            <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
          ) : (
            <PreviewIcon className="h-4 w-4 shrink-0 text-slate-500" />
          )}
          <span>{previewPreparing ? tr("準備中…") : tr("プレビュー")}</span>
        </button>
        <button
          type="button"
          onClick={onQr}
          disabled={publishing || qrPreparing}
          title={tr("未反映があれば公開に反映し、QRコードと公開URLを表示します")}
          className={previewQrBtnClass}
          aria-label={tr("QRコードとURLを表示")}
        >
          {qrPreparing ? (
            <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
          ) : (
            <svg
              className="h-4 w-4 shrink-0 text-slate-500"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
              <path d="M14 14h1v4h4v-4" />
              <path d="M14 17h4" />
            </svg>
          )}
          <span>{qrPreparing ? tr("開いています…") : "QR / URL"}</span>
        </button>
      </div>

      {/* 公開まわり（sm〜lg はプレビュー・QR と同列） */}
      <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-1.5 pr-1 sm:gap-2">
        <SiteLanguageSwitcher />
        <div className="flex items-center gap-1.5 lg:hidden">
          <span
            className={
              "rounded-full px-2 py-0.5 text-[11px] font-semibold " +
              (isPublished ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-amber-50 text-amber-800 ring-1 ring-amber-200")
            }
            title={
              publishNotice === "draft_off"
                ? tr("公開OFFです。ONにするとプレビュー・QR・公開URLが使えます。")
                : undefined
            }
          >
            {isPublished ? tr("公開中") : tr("公開OFF")}
          </span>
          {publishNotice === "unpublished_changes" ? (
            <span
              className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm shadow-emerald-600/25"
              title={tr("未反映の変更があります。プレビュー・QR・公開更新のいずれかで公開ページへ反映できます")}
              role="status"
            >
              {tr("未反映")}
            </span>
          ) : null}
          <AutosaveStatus saving={saving} lastSavedAt={lastSavedAt} saveError={saveError} onRetry={onRetry} />
          <button
            type="button"
            onClick={onToggleScrollPriority}
            disabled={!onToggleScrollPriority}
            className={
              "ui-pop-tap rounded-full border px-2 py-0.5 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-50 " +
              (scrollPriorityMode
                ? "border-blue-200 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white text-slate-600")
            }
            aria-pressed={scrollPriorityMode}
            aria-label={tr("スクロールとブロック移動を切り替え")}
          >
            {scrollPriorityMode ? tr("スクロール") : tr("ブロック移動")}
          </button>
        </div>
        <div className="flex items-center gap-1 lg:hidden">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo || !onUndo}
            className="ui-pop-tap rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            title={tr("元に戻す")}
          >
            {tr("元に戻す")}
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo || !onRedo}
            className="ui-pop-tap rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            title={tr("やり直す")}
          >
            {tr("やり直す")}
          </button>
        </div>

        {/* sm〜lg-1: プレビュー・QR と公開（デスクトップは上の行に統合済み） */}
        <div className="hidden flex-wrap items-center justify-end gap-1.5 sm:flex lg:hidden">
          <button
            type="button"
            onClick={onPreview}
            disabled={!publicUrl || previewPreparing}
            title={tr("未反映があれば公開に反映し、ゲスト表示を別タブで開きます")}
            className={previewQrBtnClass}
          >
            {previewPreparing ? (
              <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
            ) : (
              <PreviewIcon className="h-4 w-4 shrink-0 text-slate-500" />
            )}
            <span>{previewPreparing ? tr("準備中…") : tr("プレビュー")}</span>
          </button>
          <div className="h-5 w-px shrink-0 bg-slate-200/90" aria-hidden />
          <button
            type="button"
            onClick={onQr}
            disabled={publishing || qrPreparing}
            title={tr("未反映があれば公開に反映し、QRコードと公開URLを表示します")}
            className={previewQrBtnClass}
            aria-label={tr("QRコードとURLを表示")}
          >
            {qrPreparing ? (
              <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
            ) : (
              <svg
                className="h-4 w-4 shrink-0 text-slate-500"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
                <path d="M14 14h1v4h4v-4" />
                <path d="M14 17h4" />
              </svg>
            )}
            <span>{qrPreparing ? tr("開いています…") : "QR / URL"}</span>
          </button>
          {publishClusterNode ? (
            <>
              <div className="h-7 w-px shrink-0 bg-slate-200 max-sm:hidden" aria-hidden />
              {publishClusterNode}
            </>
          ) : null}
        </div>

        {/* lg+: 公開まわりのみ（プレビュー・QRは左の操作行） */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex">{publishClusterNode}</div>

        {/* Mobile: 編集・言語・元に戻す等 */}
        <div className="relative lg:hidden" ref={moreMenuRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMoreOpen((o) => !o);
            }}
            className="ui-pop-tap flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[#e6e8eb] bg-white text-slate-700 transition hover:bg-slate-50"
            aria-expanded={moreOpen}
            aria-haspopup="true"
            aria-label={tr("その他の操作")}
          >
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
              <circle cx="12" cy="6" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="12" cy="18" r="1.5" />
            </svg>
          </button>
          {moreOpen && typeof document !== "undefined" &&
            createPortal(
              <>
                <button
                  type="button"
                  className="fixed inset-0 z-[139] bg-slate-900/20 lg:hidden"
                  aria-label={tr("メニューを閉じる")}
                  onClick={() => setMoreOpen(false)}
                />
                <div
                  ref={moreMenuPanelRef}
                  className="ui-pop-in fixed right-2 top-14 z-[140] max-h-[min(360px,65vh)] w-[min(calc(100vw-1rem),300px)] overflow-y-auto rounded-lg border border-[#e6e8eb] bg-white py-2 shadow-md"
                  role="menu"
                >
                <div className="px-4 pb-1 text-[11px] font-semibold tracking-wide text-slate-500">{tr("確認・共有")}</div>
                <button
                  type="button"
                  role="menuitem"
                  disabled={publishing || qrPreparing}
                  className="flex w-full px-4 py-3 text-left text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
                  onClick={() => {
                    setMoreOpen(false);
                    onPreview();
                  }}
                >
                  {previewPreparing ? tr("プレビュー準備中…") : tr("プレビュー")}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={publishing || qrPreparing}
                  className="flex w-full px-4 py-3 text-left text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
                  onClick={() => {
                    setMoreOpen(false);
                    onQr();
                  }}
                >
                  {qrPreparing ? tr("QRを準備中…") : tr("QRコード・公開URL")}
                </button>
                {!demoMode && (
                  <>
                    <div className="border-t border-slate-100" />
                    <div className="px-4 pb-1 pt-2 text-[11px] font-semibold tracking-wide text-slate-500">{tr("公開")}</div>
                  </>
                )}
                {canTogglePublish && (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={publishToggleLoading || publishing}
                    className="flex w-full px-4 py-3 text-left text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
                    onClick={() => {
                      setMoreOpen(false);
                      onTogglePublished?.();
                    }}
                  >
                    {publishToggleLoading
                      ? tr("公開状態を切替中…")
                      : publishToggleChecked
                        ? tr("ゲスト公開をOFFにする")
                        : tr("ゲスト公開をONにする")}
                  </button>
                )}
                {showPublishActionButton && (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={publishing || qrPreparing || publishUpToDate}
                    title={publishUpToDate ? tr("反映する変更はありません") : undefined}
                    className={
                      "flex w-full px-4 py-3 text-left text-sm font-bold disabled:opacity-40 " +
                      (publishNotice === "unpublished_changes"
                        ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        : publishUpToDate
                          ? "cursor-not-allowed text-slate-400"
                          : "text-slate-900 hover:bg-slate-50")
                    }
                    onClick={() => {
                      setMoreOpen(false);
                      onPublish();
                    }}
                  >
                    {publishing
                      ? tr("処理中…")
                      : publishNotice === "unpublished_changes"
                        ? `● ${tr(publishActionLabel)}`
                        : tr(publishActionLabel)}
                  </button>
                )}
                <div className="border-t border-slate-100" />
                <div className="px-4 pb-1 pt-2 text-[11px] font-semibold tracking-wide text-slate-500">{tr("編集操作")}</div>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!canUndo || !onUndo}
                  className={
                    "flex w-full px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  }
                  onClick={() => {
                    onUndo?.();
                    setMoreOpen(false);
                  }}
                >
                  {tr("元に戻す")}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!canRedo || !onRedo}
                  className="flex w-full px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  onClick={() => {
                    onRedo?.();
                    setMoreOpen(false);
                  }}
                >
                  {tr("やり直す")}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!canClearAll || !onClearAll}
                  className="flex w-full px-4 py-3 text-left text-sm text-rose-700 hover:bg-rose-50 disabled:opacity-40"
                  onClick={() => {
                    onClearAll?.();
                    setMoreOpen(false);
                  }}
                >
                  {tr("ブロックをすべて削除")}
                </button>
                {onBulkFont && (
                  <>
                    <div className="border-t border-slate-100" />
                    <button
                      type="button"
                      role="menuitem"
                      data-bulk-font-anchor="true"
                      className="flex w-full px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50"
                      onClick={(e) => {
                        onBulkFont(e.currentTarget);
                        setMoreOpen(false);
                      }}
                    >
                      {tr("一括フォント切替")}
                    </button>
                  </>
                )}
                {liveOpsQuickLinks && liveOpsQuickLinks.length > 0 ? (
                  <>
                    <div className="border-t border-slate-100" />
                    {liveOpsQuickLinks.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        role="menuitem"
                        className="flex w-full px-4 py-3 text-left text-sm font-medium text-emerald-900 hover:bg-emerald-50"
                        onClick={() => setMoreOpen(false)}
                      >
                        {link.label}{tr("を切替")}
                      </Link>
                    ))}
                  </>
                ) : null}
                </div>
              </>,
              document.body
            )}
        </div>
      </div>
    </header>
  );
}
