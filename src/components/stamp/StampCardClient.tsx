"use client";

import { useSiteLanguage, useSiteText } from "@/components/SiteLanguage";
import { InfomiiLoader } from "@/components/brand/InfomiiLoader";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { StampGuestScreen } from "@/components/stamp/StampGuestScreen";
import { buildAuthCallbackUrl } from "@/lib/auth-redirect";
import { normalizeStampStyle, type StampRewardTier } from "@/lib/stamp/styles";
import type { StampCardView } from "@/lib/stamp/types";
import { writeStoredCardToken } from "@/lib/stamp/guest-storage";
import {
  buildStampCardPath,
  buildStampScanPath,
  extractStampCodeFromScanText,
} from "@/lib/stamp/types";
import { StampGuestNotice } from "@/components/stamp/StampGuestNotice";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";
import "@/styles/stamp.css";

function formatCooldownLabel(
  nextStampAt: string | null | undefined,
  lang: string,
  timezone?: string,
): string | null {
  if (!nextStampAt) return null;
  const next = new Date(nextStampAt);
  if (Number.isNaN(next.getTime()) || next.getTime() <= Date.now()) return null;
  const label = next.toLocaleString(lang, {
    timeZone: timezone || undefined,
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return label;
}

async function getAccessToken(): Promise<string | null> {
  const client = getBrowserSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token ?? null;
}

export function StampCardClient() {
  const tr = useSiteText();
  const lang = useSiteLanguage();
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = typeof params.token === "string" ? decodeURIComponent(params.token) : "";
  const [view, setView] = useState<StampCardView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [showManual, setShowManual] = useState(false);
  const [animateLatest, setAnimateLatest] = useState(false);
  const [earnPopOpen, setEarnPopOpen] = useState(false);
  const [useConfirmTier, setUseConfirmTier] = useState<StampRewardTier | null>(null);
  const [useBusy, setUseBusy] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const [conflict, setConflict] = useState<{
    current: { token: string; path: string; stampCount: number };
    existing: { token: string; path: string; stampCount: number };
  } | null>(null);
  const prevCountRef = useRef<number | null>(null);
  const linkAttemptedRef = useRef(false);
  const earnedHandledRef = useRef(false);

  const reload = useCallback(
    async (opts?: { celebrate?: boolean }) => {
      if (!token) return;
      const res = await fetch(`/api/stamp/cards/${encodeURIComponent(token)}`);
      const data = (await res.json().catch(() => ({}))) as StampCardView & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "カードを読み込めません");
        setView(null);
        return;
      }
      const gained =
        opts?.celebrate === true ||
        (prevCountRef.current !== null && data.stampCount > prevCountRef.current);
      if (gained) {
        setAnimateLatest(true);
        setEarnPopOpen(true);
        window.setTimeout(() => setAnimateLatest(false), 900);
        window.setTimeout(() => setEarnPopOpen(false), 2800);
      }
      prevCountRef.current = data.stampCount;
      setView(data);
      setError(null);
      if (data.program.pageSlug) {
        writeStoredCardToken(data.program.pageSlug, token);
      }
    },
    [token],
  );

  useEffect(() => {
    void reload();
  }, [reload]);

  const linkToAccount = useCallback(
    async (resolve?: "current" | "existing") => {
      const accessToken = await getAccessToken();
      if (!accessToken || !token) return false;
      setSaveBusy(true);
      try {
        const res = await fetch(`/api/stamp/cards/${encodeURIComponent(token)}/link`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(resolve ? { resolve } : {}),
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          path?: string;
          token?: string;
          switchedToExisting?: boolean;
          conflict?: boolean;
          current?: { token: string; path: string; stampCount: number };
          existing?: { token: string; path: string; stampCount: number };
          view?: StampCardView;
        };
        if (!res.ok) throw new Error(data.error ?? "保存に失敗しました");

        if (data.conflict && data.current && data.existing) {
          setConflict({ current: data.current, existing: data.existing });
          return false;
        }

        setConflict(null);

        if (data.switchedToExisting && data.token && data.token !== token) {
          if (view?.program.pageSlug) {
            writeStoredCardToken(view.program.pageSlug, data.token);
          }
          setSaveNote("保存済みのカードを開きます。");
          router.replace(data.path ?? buildStampCardPath(data.token));
          return true;
        }

        if (data.view) setView(data.view);
        else await reload();
        setSaveNote("アカウントに保存しました。別の端末からも復元できます。");
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "保存に失敗しました");
        return false;
      } finally {
        setSaveBusy(false);
      }
    },
    [reload, router, token, view?.program.pageSlug],
  );

  useEffect(() => {
    if (!token || linkAttemptedRef.current) return;
    const shouldSave =
      searchParams.get("save") === "1" || searchParams.get("linked") === "1";
    if (!shouldSave) return;
    linkAttemptedRef.current = true;
    void (async () => {
      await linkToAccount();
      router.replace(buildStampCardPath(token));
    })();
  }, [linkToAccount, router, searchParams, token]);

  useEffect(() => {
    if (!view || !token || earnedHandledRef.current) return;
    if (searchParams.get("earned") !== "1") return;
    earnedHandledRef.current = true;
    setAnimateLatest(true);
    setEarnPopOpen(true);
    window.setTimeout(() => setAnimateLatest(false), 900);
    window.setTimeout(() => setEarnPopOpen(false), 2800);
    prevCountRef.current = view.stampCount;
    router.replace(buildStampCardPath(token));
  }, [router, searchParams, token, view]);

  useEffect(() => {
    if (searchParams.get("manual") !== "1") return;
    setShowManual(true);
    router.replace(buildStampCardPath(token));
  }, [router, searchParams, token]);

  function openCameraScan() {
    setError(null);
    router.push(buildStampScanPath(token));
  }

  async function applyCode(stampCode: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/stamp/cards/${encodeURIComponent(token)}/stamp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stampCode }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "スタンプを付けられませんでした");
      setShowManual(false);
      await reload({ celebrate: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました");
    } finally {
      setBusy(false);
    }
  }

  async function confirmUse() {
    if (!useConfirmTier) return;
    setUseBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/stamp/cards/${encodeURIComponent(token)}/redeem`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier: useConfirmTier }),
      });
      const data = (await res.json().catch(() => ({}))) as StampCardView & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "特典の使用に失敗しました");
      setUseConfirmTier(null);
      prevCountRef.current = data.stampCount ?? 0;
      setView(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました");
    } finally {
      setUseBusy(false);
    }
  }

  async function startSaveOAuth(provider: "google" | "apple") {
    const client = getBrowserSupabaseClient();
    if (!client) {
      setError("認証の準備ができていません");
      return;
    }
    setSaveBusy(true);
    setError(null);
    const accessToken = await getAccessToken();
    if (accessToken) {
      await linkToAccount();
      return;
    }
    const { error: oauthError } = await client.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: buildAuthCallbackUrl({
          next: `${buildStampCardPath(token)}?save=1`,
        }),
      },
    });
    if (oauthError) {
      setSaveBusy(false);
      setError(oauthError.message || "ログインを開始できませんでした");
    }
  }

  if (!view) {
    return (
      <main className="stamp-surface mx-auto flex min-h-[100dvh] max-w-md items-center justify-center bg-[#f6f8fa] px-6">
        {error ? <p className="text-sm text-slate-600">{tr(error)}</p> : <InfomiiLoader />}
      </main>
    );
  }

  const accent = view.program.accentColor || "#0f766e";
  const styleId = normalizeStampStyle(view.program.stampStyle);
  const time = formatCooldownLabel(view.nextStampAt, lang, view.program.timezone);
  const cooldownLabel = time ? tr("本日分は済み · 次は {time} 以降").replace("{time}", time) : null;
  const entryHint = view.program.pageSlug
    ? tr("なくした場合は入口QRから再開するか、アカウント保存済みなら同じアカウントで復元できます。")
    : tr("なくした場合は入口QRから再開してください。");

  return (
    <main className="mx-auto min-h-[100dvh] max-w-md bg-[#f6f8fa]">
      <StampGuestScreen
        title={view.program.title}
        description={view.program.description}
        reward5={{
          title: view.program.rewardTitle5,
          description: view.program.rewardDescription5,
        }}
        reward10={{
          title: view.program.rewardTitle10,
          description: view.program.rewardDescription10,
        }}
        accent={accent}
        styleId={styleId}
        stampCount={view.stampCount}
        cooldownLabel={cooldownLabel}
        animateLatest={animateLatest}
        earnPopOpen={earnPopOpen}
        onEarnPopClose={() => setEarnPopOpen(false)}
        useConfirmTier={useConfirmTier}
        useConfirmBusy={useBusy}
        onUseReward={(tier) => setUseConfirmTier(tier)}
        onCancelUse={() => setUseConfirmTier(null)}
        onConfirmUse={() => void confirmUse()}
        footerNote={`${tr("ブックマークかホーム画面追加もおすすめです。")} ${entryHint}`}
        primaryAction={
          !view.isFull ? (
            <button
              type="button"
              disabled={busy || Boolean(cooldownLabel)}
              onClick={openCameraScan}
              className="stamp-cta stamp-cta-primary"
            >
              {cooldownLabel ? tr("今日のスタンプは受け取り済み") : tr("QRを読んでスタンプをためる")}
            </button>
          ) : null
        }
        secondaryActions={
          <div className="stamp-actions-panel space-y-2.5">
            {!view.isFull ? (
              <>
                <button
                  type="button"
                  className="w-full text-center text-[12px] text-slate-500 underline-offset-2 hover:text-slate-700 hover:underline"
                  onClick={() => setShowManual((v) => !v)}
                >
                  {showManual ? tr("コード入力を閉じる") : tr("カメラが使えない場合（コード入力）")}
                </button>
                {showManual ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="mb-2 text-[11px] leading-relaxed text-slate-500">
                      {tr("スタッフから伝えられた押印コードを入力してください。")}
                    </p>
                    <div className="flex gap-2">
                      <input
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                        value={manualCode}
                        onChange={(e) => setManualCode(e.target.value)}
                        placeholder={tr("押印コード")}
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <button
                        type="button"
                        disabled={busy}
                        className="rounded-xl bg-slate-900 px-3.5 text-sm font-semibold text-white"
                        onClick={() => {
                          const code =
                            extractStampCodeFromScanText(manualCode) ?? manualCode.trim();
                          if (code) void applyCode(code);
                        }}
                      >
                        {tr("受け取る")}
                      </button>
                    </div>
                  </div>
                ) : null}
              </>
            ) : null}

            <StampGuestNotice variant="card" />

            {view.linkedToAccount ? (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-center text-[12px] font-medium text-emerald-800">
                {tr("アカウントに保存済み · 別端末でも復元できます")}
              </p>
            ) : (
              <div className="rounded-[1.15rem] border border-slate-200 bg-white p-3.5">
                <p className="text-center text-[12px] leading-relaxed text-slate-600">
                  {tr("任意：Google / Appleで保存すると、機種変更後もカードを復元できます")}
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={saveBusy}
                    onClick={() => void startSaveOAuth("google")}
                    className="stamp-cta stamp-cta-secondary text-[13px]"
                  >
                    Google
                  </button>
                  <button
                    type="button"
                    disabled={saveBusy}
                    onClick={() => void startSaveOAuth("apple")}
                    className="stamp-cta stamp-cta-secondary text-[13px]"
                  >
                    Apple
                  </button>
                </div>
                {saveNote ? (
                  <p className="mt-2 text-center text-[11px] text-slate-500">{tr(saveNote)}</p>
                ) : null}
              </div>
            )}
          </div>
        }
      />
      {error ? <p className="px-4 pb-6 text-center text-sm text-rose-600">{tr(error)}</p> : null}

      {conflict ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-5">
          <button
            type="button"
            aria-label={tr("閉じる")}
            className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px]"
            onClick={() => setConflict(null)}
            disabled={saveBusy}
          />
          <div className="relative w-full max-w-[320px] rounded-[1.35rem] bg-white px-5 py-6 shadow-[0_28px_56px_-24px_rgba(15,23,42,0.5)]">
            <p className="text-center text-lg font-bold tracking-tight text-slate-900">
              {tr("どちらのカードを使いますか？")}
            </p>
            <p className="mt-2 text-center text-[12px] leading-relaxed text-slate-500">
              {tr("このアカウントには保存済みのカードがあります。統合はされません。使う方を選んでください。")}
            </p>
            <div className="mt-4 grid gap-2">
              <button
                type="button"
                disabled={saveBusy}
                onClick={() => void linkToAccount("current")}
                className="rounded-xl border border-slate-200 px-4 py-3 text-left hover:bg-slate-50"
              >
                <span className="block text-sm font-bold text-slate-900">
                  {tr("今の端末のカードを使う")}
                </span>
                <span className="block text-[12px] text-slate-500">
                  {tr("スタンプ {count} 個 · 保存済みカードは無効化されます").replace("{count}", String(conflict.current.stampCount))}
                </span>
              </button>
              <button
                type="button"
                disabled={saveBusy}
                onClick={() => void linkToAccount("existing")}
                className="rounded-xl border border-slate-200 px-4 py-3 text-left hover:bg-slate-50"
              >
                <span className="block text-sm font-bold text-slate-900">
                  {tr("保存済みのカードを使う")}
                </span>
                <span className="block text-[12px] text-slate-500">
                  {tr("スタンプ {count} 個 · こちらを開きます").replace("{count}", String(conflict.existing.stampCount))}
                </span>
              </button>
              <button
                type="button"
                disabled={saveBusy}
                onClick={() => setConflict(null)}
                className="mt-1 text-center text-[12px] text-slate-500 underline-offset-2 hover:underline"
              >
                {tr("あとで決める")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
