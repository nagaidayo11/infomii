"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { useId, useMemo, useState } from "react";
import { PublishModal } from "@/components/editor/PublishModal";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { buildPublicUrl } from "@/lib/storage";
import { useAppToast } from "./AppToastProvider";
import { AppShellLink } from "./AppShellLink";
import { TabDrawing } from "./icons/TabDrawing";
import { AppSwitch } from "./primitives/AppSwitch";
import type { LiveOpsKey } from "@/lib/editor/live-ops";
import { LiveOpsPageRowActions } from "@/components/ops/LiveOpsPageRowActions";

export type AppWorksListItemProps = {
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
  const [actionsOpen, setActionsOpen] = useState(false);
  const actionsId = useId();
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
    setShareOpen(true);
  };

  return (
    <>
      <article className="app-works-card app-shell-card ui-pop-card overflow-hidden">
        <div className="flex items-stretch gap-1 px-2 py-1">
          <AppShellLink
            href={editHref}
            className="app-pressable flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1.5 text-left no-underline"
          >
            <span aria-hidden className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--app-surface-muted)]">
              {preview.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={preview.image} alt="" loading="lazy" className="size-full object-cover" />
              ) : <TabDrawing tab="works" />}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-2 text-sm font-semibold text-[var(--app-text)]">{title || tr("無題")}</h3>
              <p className="mt-0.5 truncate text-xs text-[var(--app-text-muted)]">
                {published ? tr("公開中") : tr("下書き")} · {formatRelativeTime(updatedAt)}
              </p>
            </div>
          </AppShellLink>
          <button
            type="button"
            aria-label={`${tr("操作")} · ${title || tr("無題")}`}
            aria-expanded={actionsOpen}
            aria-controls={actionsId}
            onClick={() => setActionsOpen((open) => !open)}
            className="app-pressable min-w-11 rounded-lg text-xl text-[var(--app-text-muted)]"
          >
            <span aria-hidden>•••</span>
          </button>
        </div>
        <div id={actionsId} hidden={!actionsOpen} className="border-t border-[var(--app-border)]">
          <div className="flex flex-wrap items-center gap-3 px-3 py-2">
            {showPublishSwitch && onTogglePublish ? (
              <AppSwitch
                label={tr("公開")}
                checked={published}
                loading={publishToggling}
                onCheckedChange={(next) => void onTogglePublish(id, next ? "published" : "draft")}
              />
            ) : null}
            <button type="button" onClick={handleShareClick} className="app-pressable inline-flex min-h-11 items-center gap-1 px-2 text-sm font-semibold">
              <QrLinkIcon className="size-4" />
              {tr("送る")}
            </button>
            {onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(id)}
                disabled={deleting}
                className="app-works-delete-btn ui-pop-tap shrink-0"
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
              </button>
            ) : null}
          </div>

          {liveOpsKeys.length > 0 ? (
            <div className="border-t border-[var(--app-border)] px-3 py-2">
              <LiveOpsPageRowActions pageId={id} keys={liveOpsKeys} />
            </div>
          ) : null}
        </div>
      </article>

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
