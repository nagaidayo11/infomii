"use client";

import { useSiteText } from "@/components/SiteLanguage";
import { SiteLanguageSwitcher } from "@/components/SiteLanguageSwitcher";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState, type ReactNode } from "react";
import type { EditorTopBarProps } from "@/components/editor/EditorTopBar";
import { buildAppSharePageLabel } from "@/lib/app-branding";
import { shareViaNativeApp } from "@/lib/native-app-bridge";
import { HeaderTitleSettings } from "@/components/editor/HeaderTitleSettings";
import { AppShellLink } from "./AppShellLink";
import { AppBottomSheet } from "./primitives/AppBottomSheet";
import { AppSwitch } from "./primitives/AppSwitch";

type EditorAppTopBarProps = Pick<
  EditorTopBarProps,
  | "backHref"
  | "demoMode"
  | "pageTitle"
  | "saving"
  | "lastSavedAt"
  | "saveError"
  | "onRetry"
  | "publicUrl"
  | "previewPreparing"
  | "publishing"
  | "qrPreparing"
  | "onPreview"
  | "onPublish"
  | "publishActionLabel"
  | "onQr"
  | "onTogglePublished"
  | "publishToggleLoading"
  | "publishToggleChecked"
  | "onUndo"
  | "onRedo"
  | "canUndo"
  | "canRedo"
  | "onClearAll"
  | "canClearAll"
  | "onRenamePageTitle"
  | "onBulkFont"
  | "publishNotice"
  | "liveOpsQuickLinks"
> & {
  onOpenPageSettings?: () => void;
};

function ShareArrowIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0 4 4m-4-4-4 4" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 12v6a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-6" />
    </svg>
  );
}

function AppSheetSection({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="app-sheet-section">
      <p className="app-sheet-section-label">{label}</p>
      {children}
    </div>
  );
}

function saveHintKey(
  saveError: string | null | undefined,
  saving: boolean | undefined,
  lastSavedAt: number | null | undefined,
): string {
  if (saveError) return "error";
  if (saving) return "saving";
  if (lastSavedAt != null) return "saved";
  return "idle";
}

function saveHintText(
  saveError: string | null | undefined,
  saving: boolean | undefined,
  lastSavedAt: number | null | undefined,
): string {
  if (saveError) return "保存エラー";
  if (saving) return "保存中…";
  if (lastSavedAt != null) return "保存済み";
  return "未保存";
}

/**
 * Canva-style editor header for native app shell: home | publish toggle | send (+ overflow menu).
 */
export function EditorAppTopBar({
  backHref = "/dashboard",
  demoMode = false,
  pageTitle,
  saving,
  lastSavedAt,
  saveError,
  onRetry,
  publicUrl,
  previewPreparing = false,
  publishing = false,
  qrPreparing = false,
  onPreview,
  onPublish,
  publishActionLabel = "公開",
  onQr,
  onTogglePublished,
  publishToggleLoading = false,
  publishToggleChecked = false,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  onClearAll,
  canClearAll = false,
  onRenamePageTitle,
  onBulkFont,
  publishNotice = null,
  liveOpsQuickLinks = null,
  onOpenPageSettings,
}: EditorAppTopBarProps) {
  const tr = useSiteText();
  const [moreOpen, setMoreOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameDraft, setRenameDraft] = useState("");
  const reduceMotion = useReducedMotion();

  const canTogglePublish = !demoMode && typeof onTogglePublished === "function";
  const showPublishActionButton =
    !demoMode && (!canTogglePublish || publishActionLabel !== "公開");
  const publishUpToDate =
    publishActionLabel === "公開更新" && publishNotice !== "unpublished_changes";

  const hintKey = saveHintKey(saveError, saving, lastSavedAt);
  const saveHint = saveHintText(saveError, saving, lastSavedAt);
  const handleSend = () => {
    if (publicUrl && shareViaNativeApp({
      title: pageTitle || "Infomii",
      url: publicUrl,
      message: buildAppSharePageLabel(pageTitle || "Infomii"),
    })) {
      return;
    }
    onQr();
  };

  return (
    <header
      className="editor-app-topbar grid min-h-[52px] shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1 border-b border-teal-700/20 bg-gradient-to-r from-teal-600 to-teal-500 px-1.5 pb-1.5 text-white shadow-sm"
      style={{
        paddingTop: "0.375rem",
        paddingLeft: "max(0.5rem, var(--infomii-safe-left-fallback, env(safe-area-inset-left, 0px)))",
        paddingRight: "max(0.5rem, var(--infomii-safe-right-fallback, env(safe-area-inset-right, 0px)))",
      }}
      role="banner"
      aria-label={tr("エディタ（アプリ）")}
    >
      <AppShellLink
        href={backHref}
        className="editor-topbar-btn editor-topbar-btn--round shrink-0"
        aria-label={tr("ホームに戻る")}
      >
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
        </svg>
      </AppShellLink>

      <div className="min-w-0 overflow-hidden px-0.5">
        <p className="truncate text-sm font-semibold leading-tight">{demoMode ? tr(pageTitle || "デモ編集画面") : pageTitle || tr("編集中")}</p>
        <div className="editor-save-hint">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={hintKey}
              className="editor-save-hint-line"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.15 }}
            >
              {tr(saveHint)}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-1">
        <SiteLanguageSwitcher />
        {publishNotice === "unpublished_changes" ? (
          <span
            className="rounded-full bg-amber-300 px-1.5 py-0.5 text-[10px] font-bold text-amber-950 shadow-sm"
            title={tr("未反映の変更があります。プレビュー・QR・公開更新で反映できます")}
            role="status"
          >
            {tr("未反映")}
          </span>
        ) : null}
        {publishNotice === "draft_off" ? (
          <span
            className="rounded-full bg-amber-300/90 px-1.5 py-0.5 text-[10px] font-semibold text-amber-950"
            title={tr("公開OFFです。ONにすると送れます")}
            role="status"
          >
            OFF
          </span>
        ) : null}
        {canTogglePublish ? (
          <AppSwitch
            variant="on-dark"
            compact
            label={tr("公開")}
            checked={publishToggleChecked}
            loading={publishToggleLoading}
            disabled={publishing}
            ariaLabel={tr("ゲスト向けの公開")}
            onCheckedChange={() => onTogglePublished?.()}
            className="min-h-0 max-w-[5.5rem] shrink-0"
          />
        ) : null}

        <button
          type="button"
          onClick={handleSend}
          disabled={publishing || qrPreparing}
          className="editor-topbar-btn editor-topbar-btn--share h-10 shrink-0"
          aria-label={tr("送る")}
        >
          {qrPreparing ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : (
            <>
              <ShareArrowIcon className="h-4 w-4" />
              <span className="editor-topbar-share-label">{tr("送る")}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="editor-topbar-btn h-10 w-10 shrink-0"
          aria-expanded={moreOpen}
          aria-haspopup="dialog"
          aria-label={tr("その他の操作")}
        >
          <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
            <circle cx="12" cy="6" r="1.5" />
            <circle cx="12" cy="12" r="1.5" />
            <circle cx="12" cy="18" r="1.5" />
          </svg>
        </button>
      </div>

      <AppBottomSheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title={tr("その他の操作")}
        panelClassName="app-bottom-sheet-panel--topbar-actions"
      >
        {saveError ? (
          <div className="border-b border-[var(--app-border)] px-3 py-2 text-sm text-rose-600">
            {saveError}
            {onRetry ? (
              <button
                type="button"
                className="app-sheet-action app-sheet-action--primary mt-1 !min-h-[40px] !px-0"
                onClick={() => {
                  onRetry();
                  setMoreOpen(false);
                }}
              >
                {tr("再試行")}
              </button>
            ) : null}
          </div>
        ) : null}

        {showPublishActionButton ? (
          <AppSheetSection label={tr("公開")}>
            <button
              type="button"
              role="menuitem"
              disabled={publishing || qrPreparing || publishUpToDate}
              title={publishUpToDate ? tr("反映する変更はありません") : undefined}
              className={
                "app-sheet-action app-sheet-action--primary" +
                (publishNotice === "unpublished_changes"
                  ? " !bg-emerald-600 !text-white"
                  : publishUpToDate
                    ? " !cursor-not-allowed !bg-slate-100 !text-slate-400"
                    : "")
              }
              onClick={() => {
                if (publishUpToDate) return;
                setMoreOpen(false);
                onPublish();
              }}
            >
              {publishing
                ? tr("処理中…")
                : publishNotice === "unpublished_changes"
                  ? `● ${publishActionLabel}`
                  : publishActionLabel}
            </button>
          </AppSheetSection>
        ) : null}

        <AppSheetSection label={tr("確認・送る")}>
          <button
            type="button"
            role="menuitem"
            disabled={!publicUrl || previewPreparing}
            className="app-sheet-action"
            onClick={() => {
              setMoreOpen(false);
              onPreview();
            }}
          >
            {tr("見え方を確認")}
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={publishing || qrPreparing}
            className="app-sheet-action app-sheet-action--primary"
            onClick={() => {
              setMoreOpen(false);
              handleSend();
            }}
          >
            {qrPreparing ? tr("準備中…") : tr("送る・見せる")}
          </button>
        </AppSheetSection>

        {onOpenPageSettings || onRenamePageTitle || onBulkFont || (liveOpsQuickLinks && liveOpsQuickLinks.length > 0) ? (
          <AppSheetSection label={tr("ページ")}>
            {onOpenPageSettings ? (
              <button
                type="button"
                role="menuitem"
                className="app-sheet-action"
                onClick={() => {
                  onOpenPageSettings();
                  setMoreOpen(false);
                }}
              >
                {tr("ページ設定")}
              </button>
            ) : null}
            {onRenamePageTitle ? (
              <button
                type="button"
                role="menuitem"
                className="app-sheet-action"
                onClick={() => {
                  setMoreOpen(false);
                  setRenameDraft(pageTitle ?? "");
                  setRenameOpen(true);
                }}
              >
                {tr("ページ名を変更")}
              </button>
            ) : null}
            {onBulkFont ? (
              <button
                type="button"
                role="menuitem"
                className="app-sheet-action"
                onClick={(e) => {
                  onBulkFont(e.currentTarget);
                  setMoreOpen(false);
                }}
              >
                {tr("一括フォント切替")}
              </button>
            ) : null}
            {liveOpsQuickLinks?.map((link) => (
              <AppShellLink
                key={link.href}
                href={link.href}
                role="menuitem"
                className="app-sheet-action"
                onClick={() => setMoreOpen(false)}
              >
                {link.label}{tr("を切替")}
              </AppShellLink>
            ))}
          </AppSheetSection>
        ) : null}

        <AppSheetSection label={tr("編集")}>
          <button
            type="button"
            role="menuitem"
            disabled={!canUndo || !onUndo}
            className="app-sheet-action"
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
            className="app-sheet-action"
            onClick={() => {
              onRedo?.();
              setMoreOpen(false);
            }}
          >
            {tr("やり直す")}
          </button>
        </AppSheetSection>

        {onClearAll ? (
          <AppSheetSection label={tr("注意")}>
            <button
              type="button"
              role="menuitem"
              disabled={!canClearAll}
              className="app-sheet-action app-sheet-action--danger"
              onClick={() => {
                onClearAll();
                setMoreOpen(false);
              }}
            >
              {tr("ブロックをすべて削除")}
            </button>
          </AppSheetSection>
        ) : null}
      </AppBottomSheet>

      {onRenamePageTitle ? (
        <AppBottomSheet open={renameOpen} onClose={() => setRenameOpen(false)} title={tr("ページ名を変更")}>
          <div className="app-sheet-section px-3 pb-4">
            <label className="app-sheet-section-label" htmlFor="editor-rename-page-title">
              {tr("ページ名")}
            </label>
            <input
              id="editor-rename-page-title"
              type="text"
              value={renameDraft}
              onChange={(e) => setRenameDraft(e.target.value)}
              className="app-editor-rename-input mt-1.5 w-full rounded-xl border border-[var(--app-border)] bg-white px-3 py-2.5 text-base text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
              placeholder={tr("旅のしおり")}
              autoFocus
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                const next = renameDraft.trim();
                if (!next) return;
                void onRenamePageTitle(next);
                setRenameOpen(false);
              }}
            />
            <div className="mt-3">
              <HeaderTitleSettings />
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className="app-sheet-action flex-1"
                onClick={() => setRenameOpen(false)}
              >
                {tr("キャンセル")}
              </button>
              <button
                type="button"
                className="app-sheet-action app-sheet-action--primary flex-1"
                disabled={!renameDraft.trim()}
                onClick={() => {
                  const next = renameDraft.trim();
                  if (!next) return;
                  void onRenamePageTitle(next);
                  setRenameOpen(false);
                }}
              >
                {tr("保存")}
              </button>
            </div>
          </div>
        </AppBottomSheet>
      ) : null}
    </header>
  );
}
