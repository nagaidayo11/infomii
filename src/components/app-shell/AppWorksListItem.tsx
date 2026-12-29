"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PublishModal } from "@/components/editor/PublishModal";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { buildPublicUrl } from "@/lib/storage";
import { useAppToast } from "./AppToastProvider";
import { AppShellLink } from "./AppShellLink";
import { TabDrawing } from "./icons/TabDrawing";
import { OverflowMarquee } from "@/components/guest/OverflowMarquee";
import { AppSwitch } from "./primitives/AppSwitch";
import type { LiveOpsKey } from "@/lib/editor/live-ops";
import { LiveOpsPageRowActions } from "@/components/ops/LiveOpsPageRowActions";

export type AppWorksListItemProps = {
  compact?: boolean;
  id: string;
  title: string;
  slug?: string;
  status: "draft" | "published";
  updatedAt: string;
  publishToggling?: boolean;
  deleting?: boolean;
  /** Show publish switch (works list). Compact mode hides it. */
  showPublishSwitch?: boolean;
  onTogglePublish?: (id: string, nextStatus: "draft" | "published") => Promise<void> | void;
  onDelete?: (id: string) => void;
  liveOpsKeys?: LiveOpsKey[];
  previewCards?: Array<{ type: string; content: Record<string, unknown>; order?: number }>;
};

function TrashIcon() {
  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
      />
    </svg>
  );
}

function QrLinkIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0 4 4m-4-4-4 4" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 12v6a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-6" />
    </svg>
  );
}

type ResolvedWorkPreview = {
  image?: string;
  title: string;
  subtitle?: string;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function readString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function firstImageFromContent(content: Record<string, unknown>): string | undefined {
  const direct = readString(content.src) ?? readString(content.imageSrc) ?? readString(content.imageUrl) ?? readString(content.image);
  if (direct) return direct;

  for (const key of ["slides", "items", "images"]) {
    const items = Array.isArray(content[key]) ? content[key] : [];
    for (const item of items) {
      const row = asRecord(item);
      if (!row) continue;
      const src = readString(row.src) ?? readString(row.imageSrc) ?? readString(row.imageUrl) ?? readString(row.image);
      if (src) return src;
    }
  }
  return undefined;
}

function firstTextFromContent(content: Record<string, unknown>): string | undefined {
  return (
    readString(content.subtitle) ??
    readString(content.caption) ??
    readString(content.body) ??
    readString(content.description) ??
    readString(content.content) ??
    readString(content.note)
  );
}

export function resolveWorkPreview(
  cards: AppWorksListItemProps["previewCards"],
  fallbackTitle: string,
): ResolvedWorkPreview {
  const orderedCards = [...(cards ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const heroCard =
    orderedCards.find((card) => card.type === "hero" || card.type === "hero_slider") ??
    orderedCards.find((card) => firstImageFromContent(card.content));
  const textCard = orderedCards.find((card) => readString(card.content.title) || firstTextFromContent(card.content));
  const title = readString(heroCard?.content.title) ?? readString(textCard?.content.title) ?? (fallbackTitle || "無題");
  const subtitle = firstTextFromContent(heroCard?.content ?? {}) ?? firstTextFromContent(textCard?.content ?? {});
  return {
    image: heroCard ? firstImageFromContent(heroCard.content) : undefined,
    title,
    subtitle,
  };
}

export function AppWorksListItem({
  compact = false,
  id,
  title,
  slug,
  status,
  updatedAt,
  publishToggling = false,
  deleting = false,
  showPublishSwitch = true,
  onTogglePublish,
  onDelete,
  liveOpsKeys = [],
  previewCards,
}: AppWorksListItemProps) {
  const tr = useSiteText();
  const { showToast } = useAppToast();
  const [shareOpen, setShareOpen] = useState(false);
  const [anchor, setAnchor] = useState<{ left: number; top: number; width: number; above: boolean } | null>(null);
  const actionButton = useRef<HTMLButtonElement>(null);
  const actionPanel = useRef<HTMLDivElement>(null);
  const actionId = useId();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!anchor) return;
    const button = actionButton.current;
    const panel = actionPanel.current;
    panel?.querySelector<HTMLElement>('button:not([disabled]), a[href]')?.focus({ preventScroll: true });
    const close = () => setAnchor(null);
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (button?.contains(event.target) || panel?.contains(event.target)) return;
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      close();
      button?.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [anchor]);

  function toggleActions() {
    if (anchor) {
      setAnchor(null);
      return;
    }
    const rect = actionButton.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(208, window.innerWidth - 16);
    const above = window.innerHeight - rect.bottom < 164 && rect.top > 164;
    setAnchor({
      left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8)),
      top: above ? rect.top - 6 : rect.bottom + 6,
      width,
      above,
    });
  }
  const published = status === "published";
  const editHref = `/editor/${id}`;
  const publicUrl = slug ? buildPublicUrl(slug) : "";
  const preview = useMemo(
    () => resolveWorkPreview(previewCards, title),
    [previewCards, title],
  );

  const handleShareClick = () => {
    if (!slug) {
      showToast("ページ情報を読み込めませんでした", "error");
      return;
    }
    if (!published) {
      showToast("公開すると送れます", "info");
      return;
    }
    setAnchor(null);
    setShareOpen(true);
  };

  return (
    <>
      <article className="app-works-card app-shell-card ui-pop-card overflow-hidden">
        <div className={"flex items-stretch py-1 " + (compact ? "px-1" : "gap-1 px-2")}>
          <AppShellLink
            href={editHref}
            className={"app-works-card-link app-pressable flex min-w-0 flex-1 items-center rounded-lg text-left no-underline " +
              (compact ? "min-h-[60px] gap-1.5 px-1 py-1.5" : "gap-3 p-1.5")}
          >
            <span aria-hidden className={"relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--app-surface-muted)] " + (compact ? "size-8" : "size-12")}>
              {preview.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={preview.image} alt="" loading="lazy" className="size-full object-cover" />
              ) : <TabDrawing tab="works" />}
            </span>
            <div className="min-w-0 flex-1">
              <h3 title={title || tr("無題")} className="text-sm font-semibold text-[var(--app-text)]">
                <OverflowMarquee text={title || tr("無題")} />
              </h3>
              <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-[var(--app-text-muted)]">
                <span
                  aria-hidden="true"
                  className="app-status-dot"
                  style={{ backgroundColor: published ? "var(--app-accent)" : "#d97706" }}
                />
                <span className="shrink-0 whitespace-nowrap">{published ? tr("公開中") : tr("下書き中")}</span>
                {compact ? null : <span className="min-w-0 truncate">· {formatRelativeTime(updatedAt)}</span>}
              </p>
            </div>
          </AppShellLink>
          <button
            type="button"
            aria-label={`${tr("操作")} · ${title || tr("無題")}`}
            ref={actionButton}
            aria-expanded={Boolean(anchor)}
            aria-controls={anchor ? actionId : undefined}
            onClick={toggleActions}
            className="app-pressable min-w-11 rounded-lg text-xl text-[var(--app-text-muted)]"
          >
            <span aria-hidden>•••</span>
          </button>
        </div>
      </article>

      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {anchor && (
            <motion.div
              key="work-actions"
              id={actionId}
              ref={actionPanel}
              role="group"
              aria-label={`${tr("操作")} · ${title || tr("無題")}`}
              initial={{ opacity: 0, y: reduceMotion ? 0 : anchor.above ? 4 : -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduceMotion ? 0 : anchor.above ? 4 : -4 }}
              transition={{ duration: reduceMotion ? 0 : 0.16, ease: "easeOut" }}
              style={{
                left: anchor.left,
                width: anchor.width,
                maxHeight: anchor.above ? anchor.top - 8 : window.innerHeight - anchor.top - 8,
                ...(anchor.above ? { bottom: window.innerHeight - anchor.top } : { top: anchor.top }),
              }}
              className="fixed z-[120] overflow-y-auto rounded-xl border border-[var(--app-border,#dce7e3)] bg-white p-1.5 text-slate-800 shadow-lg"
            >
              <div className="grid gap-0.5">
                {showPublishSwitch && onTogglePublish ? (
                  <div className="px-2 py-1">
                    <AppSwitch
                      label={tr("公開")}
                      checked={published}
                      loading={publishToggling}
                      onCheckedChange={(next) => void onTogglePublish(id, next ? "published" : "draft")}
                    />
                  </div>
                ) : null}
                <button type="button" onClick={handleShareClick} className="app-pressable flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-start text-sm font-semibold hover:bg-slate-50">
                  <QrLinkIcon className="size-4" />
                  {tr("送る")}
                </button>
                {onDelete ? (
                  <button
                    type="button"
                    onClick={() => { setAnchor(null); onDelete(id); }}
                    disabled={deleting}
                    className="app-pressable flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-start text-sm font-semibold text-rose-700 hover:bg-rose-50"
                    aria-label={deleting ? tr("削除中") : tr("削除")}
                  >
                    {deleting ? (
                      <span
                        className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[var(--app-text-muted)] border-t-transparent"
                        aria-hidden
                      />
                    ) : (
                      <TrashIcon />
                    )}
                    {tr(deleting ? "削除中" : "削除")}
                  </button>
                ) : null}
              </div>

              {liveOpsKeys.length > 0 ? (
                <div className="border-t border-[var(--app-border)] px-3 py-2">
                  <LiveOpsPageRowActions pageId={id} keys={liveOpsKeys} />
                </div>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}

      {shareOpen && slug ? (
        <PublishModal
          variant="share"
          publicUrl={publicUrl || buildPublicUrl(slug)}
          pageTitle={title || tr("無題")}
          slug={slug}
          onClose={() => setShareOpen(false)}
        />
      ) : null}
    </>
  );
}
