"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  clampGuestShellConfigForPlan,
  createDefaultGuestShellConfig,
  guestShellLabelNeedsTranslation,
  type GuestShellConfig,
} from "@/lib/guest-shell";
import { resolveGuestNavLinkLimit, type PlanLimitTier } from "@/lib/plan-limits";
import type { GuestShellOwner, PageGuestShellEditorState } from "@/lib/page-guest-shell";
import {
  clearPageGuestShellOverride,
  getPageGuestShellEditorState,
  updateCurrentHotelGuestShell,
  updatePageGuestShell,
} from "@/lib/storage";
import {
  ensureDefaultTabs,
  ensureGuestShellLabelsTranslated,
  GuestShellEditorForm,
} from "./GuestShellEditorForm";

function PageShellCue({
  mode,
  rootTitle,
  saving,
  onSeparate,
  onReturn,
}: {
  mode: "root" | "inherited" | "separate";
  rootTitle: string;
  saving: boolean;
  onSeparate: () => void;
  onReturn: () => void;
}) {
  const linked = mode !== "separate";
  const caption =
    mode === "root"
      ? "ここがルート。子ページは最初このナビを使います。"
      : mode === "inherited"
        ? `${rootTitle}と同じナビです。`
        : "このページだけナビが違います。";
  const actionLabel = mode === "inherited" ? "このページだけ変える" : mode === "separate" ? "ルートのナビに戻す" : null;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2.5">
      <div className="flex flex-col items-center gap-1" aria-hidden>
        {mode === "root" ? null : (
          <>
            <span className="max-w-full truncate text-[11px] text-slate-400">{rootTitle}</span>
            <CueArrow linked={linked} />
          </>
        )}
        <CuePhone label="今のページ" />
      </div>
      <p className="mt-2 text-center text-[11px] leading-snug text-slate-600">{caption}</p>
      {actionLabel ? (
        <button
          type="button"
          onClick={mode === "inherited" ? onSeparate : onReturn}
          disabled={saving}
          className="mt-2 inline-flex min-h-[34px] w-full items-center justify-center rounded-lg bg-slate-900 px-2.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

function CuePhone({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="36" height="48" viewBox="0 0 36 48" aria-hidden>
        <rect x="1.5" y="1.5" width="33" height="45" rx="6" fill="#0f172a" />
        <rect x="8" y="10" width="14" height="2" rx="1" fill="#ffffff" />
        <rect x="8" y="15" width="20" height="1.5" rx="0.7" fill="#ffffff" opacity="0.55" />
        <rect x="6" y="38" width="24" height="4" rx="1.2" fill="#ffffff" />
      </svg>
      <span className="text-[10px] font-semibold text-slate-900">{label}</span>
    </div>
  );
}

function CueArrow({ linked }: { linked: boolean }) {
  return (
    <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden>
      <path
        d="M8 1.5v12"
        fill="none"
        stroke="#94a3b8"
        strokeWidth="1.5"
        strokeDasharray={linked ? undefined : "3 3"}
      />
      <path d="M3.5 10.5 8 15.5l4.5-5" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
    </svg>
  );
}

type GuestShellPagePanelProps = {
  pageId: string;
  isBusinessPlan?: boolean;
  planTier?: PlanLimitTier;
  onConfigChange?: (config: GuestShellConfig) => void;
  /** Child pages show a header back control; owner is where footer translations are stored. */
  onShellMeta?: (meta: { isChildPage: boolean; shellOwner: GuestShellOwner }) => void;
};

async function persistTranslatedShell(owner: GuestShellOwner, config: GuestShellConfig): Promise<void> {
  if (!owner) return;
  if (owner.kind === "page") {
    await updatePageGuestShell(owner.pageId, config);
    return;
  }
  await updateCurrentHotelGuestShell(config);
}

export function GuestShellPagePanel({
  pageId,
  isBusinessPlan = false,
  planTier,
  onConfigChange,
  onShellMeta,
}: GuestShellPagePanelProps) {
  const resolvedPlan: PlanLimitTier =
    planTier ?? (isBusinessPlan ? "business" : "free");
  const [state, setState] = useState<PageGuestShellEditorState | null>(null);
  const [config, setConfig] = useState<GuestShellConfig>(() => createDefaultGuestShellConfig());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");
  /** Avoid pushing the default "nav off" draft onto the canvas before the page shell loads. */
  const hydratedRef = useRef(false);
  const onConfigChangeRef = useRef(onConfigChange);
  onConfigChangeRef.current = onConfigChange;
  const onShellMetaRef = useRef(onShellMeta);
  onShellMetaRef.current = onShellMeta;

  const publishConfig = useCallback((next: GuestShellConfig) => {
    onConfigChangeRef.current?.(next);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage("");
    try {
      const next = await getPageGuestShellEditorState(pageId);
      if (!next) {
        setState(null);
        return;
      }
      setState(next);
      onShellMetaRef.current?.({
        isChildPage: !next.isRootPage,
        shellOwner: next.shellOwner,
      });
      const maxEnabledTabs = resolveGuestNavLinkLimit(resolvedPlan);
      let stored = ensureDefaultTabs(next.editing);
      const needsFooterTranslation = stored.tabs.some((tab) =>
        guestShellLabelNeedsTranslation(tab.label, tab.labelTranslatedFrom),
      );
      if (isBusinessPlan && needsFooterTranslation) {
        try {
          stored = ensureDefaultTabs(await ensureGuestShellLabelsTranslated(stored));
          await persistTranslatedShell(next.shellOwner, stored).catch(() => undefined);
        } catch {
          /* Keep the Japanese labels visible until the next preview translation. */
        }
      }
      const editing = ensureDefaultTabs(
        clampGuestShellConfigForPlan(stored, {
          businessFeaturesEnabled: isBusinessPlan,
          maxEnabledTabs,
        }),
      );
      hydratedRef.current = true;
      setConfig(editing);
      publishConfig(editing);
    } finally {
      setLoading(false);
    }
  }, [pageId, publishConfig, isBusinessPlan, resolvedPlan]);

  useEffect(() => {
    hydratedRef.current = false;
    void load();
  }, [load]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    publishConfig(config);
  }, [config, publishConfig]);

  async function handleSave(override?: GuestShellConfig) {
    const source = override ?? config;
    setSaving(true);
    setMessage("");
    try {
      const clamped = clampGuestShellConfigForPlan(source, {
        businessFeaturesEnabled: isBusinessPlan,
        maxEnabledTabs: resolveGuestNavLinkLimit(resolvedPlan),
      });
      const toSave = isBusinessPlan
        ? await ensureGuestShellLabelsTranslated(clamped)
        : clamped;
      if (toSave !== source) setConfig(ensureDefaultTabs(toSave));
      const next = await updatePageGuestShell(pageId, toSave);
      setConfig(ensureDefaultTabs(next));
      await load();
      setMessageTone("success");
      setMessage("このページのゲストナビを保存しました。");
    } catch (e) {
      setMessageTone("error");
      setMessage(e instanceof Error ? e.message : "保存に失敗しました");
      throw e;
    } finally {
      setSaving(false);
    }
  }

  async function handleClearOverride() {
    setSaving(true);
    setMessage("");
    try {
      await clearPageGuestShellOverride(pageId);
      await load();
      setMessageTone("success");
      setMessage("ルートページの設定を継承するように戻しました。");
    } catch (e) {
      setMessageTone("error");
      setMessage(e instanceof Error ? e.message : "更新に失敗しました");
    } finally {
      setSaving(false);
    }
  }

  function handleStartOverride() {
    if (!state) return;
    setConfig(ensureDefaultTabs({ ...state.effective }));
    setMessage("");
  }

  const inheritBanner = state ? (
    <PageShellCue
      mode={state.isRootPage ? "root" : state.mode === "inherited" ? "inherited" : "separate"}
      rootTitle={state.rootPageTitle || "ルート"}
      saving={saving}
      onSeparate={handleStartOverride}
      onReturn={() => void handleClearOverride()}
    />
  ) : null;

  if (loading) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="border-b border-slate-200 bg-white px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-800">ページ設定</h2>
          <div className="mt-3 h-24 animate-pulse rounded-lg bg-slate-100" aria-label="読み込み中" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="border-b border-slate-200 bg-white px-4 pt-3 pb-2">
        <h2 className="text-sm font-semibold text-slate-800">ページ設定</h2>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <GuestShellEditorForm
          config={config}
          onChange={setConfig}
          onSave={handleSave}
          saving={saving}
          columnReady={state?.columnReady ?? true}
          migrationScope="page"
          inheritBanner={inheritBanner}
          isBusinessPlan={isBusinessPlan}
          planTier={resolvedPlan}
          showTranslationHint
          compact
          secondaryActions={
            <button
              type="button"
              onClick={() => setConfig(createDefaultGuestShellConfig())}
              className="inline-flex min-h-[36px] items-center justify-center rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800"
            >
              初期値に戻す
            </button>
          }
        />
        {message ? (
          <p
            className={
              "mt-3 text-sm " + (messageTone === "success" ? "text-emerald-700" : "text-red-600")
            }
          >
            {message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
