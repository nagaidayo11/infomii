"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { useMemo, useState } from "react";
import { PublishModal } from "@/components/editor/PublishModal";
import {
  buildPagePublicUrl,
  flattenPageConnectionTree,
  type PageConnectionSet,
  type PageConnectionTreeNode,
  type PageRow,
} from "@/lib/storage";

function modeLabel(mode: PageConnectionSet["mode"]): string {
  return mode === "linked" ? "宿泊者向け・連携" : "単体ページ";
}

function modeBadgeClass(mode: PageConnectionSet["mode"]): string {
  return mode === "linked"
    ? "bg-slate-900 text-white"
    : "bg-slate-100 text-slate-600 ring-1 ring-slate-200/80";
}

function PagePublishBadge({ page }: { page: PageRow }) {
  const tr = useSiteText();
  const published = page.publishStatus === "published";
  return (
    <span
      className={
        "shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-medium " +
        (published
          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
          : "bg-slate-100 text-slate-600 ring-1 ring-slate-200/80")
      }
    >
      {published ? tr("公開中") : tr("非公開")}
    </span>
  );
}

type LayoutNode = {
  page: PageRow;
  depth: number;
  x: number;
  y: number;
};

function layoutTreeNodes(
  set: PageConnectionSet,
): { nodes: LayoutNode[]; width: number; height: number } {
  const idToPage = new Map(set.pages.map((page) => [page.id, page]));
  const nodes: LayoutNode[] = [];
  let leafIndex = 0;

  const walk = (node: PageConnectionTreeNode, depth: number): number => {
    const page = idToPage.get(node.pageId);
    if (!page) return leafIndex;
    if (node.children.length === 0) {
      const x = 28 + leafIndex * 168;
      leafIndex += 1;
      nodes.push({ page, depth, x, y: 28 + depth * 92 });
      return x;
    }
    const childXs = node.children.map((child) => walk(child, depth + 1));
    const x = (Math.min(...childXs) + Math.max(...childXs)) / 2;
    nodes.push({ page, depth, x, y: 28 + depth * 92 });
    return x;
  };

  walk(set.tree, 0);
  const maxDepth = nodes.reduce((max, node) => Math.max(max, node.depth), 0);
  const width = Math.max(320, leafIndex * 168 + 40);
  const height = Math.max(120, 56 + (maxDepth + 1) * 92);
  return { nodes, width, height };
}

type PageConnectionSetCardProps = {
  set: PageConnectionSet;
  deletingPageId: string | null;
  togglingPageId?: string | null;
  onEdit: (page: PageRow) => void;
  onRename: (page: PageRow) => void;
  onDelete: (page: PageRow) => void;
  onTogglePublish?: (page: PageRow, nextStatus: "draft" | "published") => void;
};

export function PageConnectionSetCard({
  set,
  deletingPageId,
  togglingPageId = null,
  onEdit,
  onRename,
  onDelete,
  onTogglePublish,
}: PageConnectionSetCardProps) {
  const tr = useSiteText();
  const [showTree, setShowTree] = useState(false);
  const [sharePage, setSharePage] = useState<PageRow | null>(null);
  const flatRows = useMemo(() => flattenPageConnectionTree(set), [set]);
  const publishedInSet = set.pages.filter((p) => p.publishStatus === "published").length;
  const treeLayout = useMemo(() => (showTree ? layoutTreeNodes(set) : null), [set, showTree]);
  const idToNode = useMemo(() => {
    const map = new Map<string, LayoutNode>();
    for (const node of treeLayout?.nodes ?? []) map.set(node.page.id, node);
    return map;
  }, [treeLayout]);

  const treeEdges = useMemo(() => {
    if (!treeLayout) return [] as Array<{ key: string; x1: number; y1: number; x2: number; y2: number }>;
    const edges: Array<{ key: string; x1: number; y1: number; x2: number; y2: number }> = [];
    const walk = (node: PageConnectionTreeNode) => {
      const from = idToNode.get(node.pageId);
      for (const child of node.children) {
        const to = idToNode.get(child.pageId);
        if (from && to) {
          edges.push({
            key: `${node.pageId}-${child.pageId}`,
            x1: from.x + 70,
            y1: from.y + 44,
            x2: to.x + 70,
            y2: to.y + 8,
          });
        }
        walk(child);
      }
    };
    walk(set.tree);
    return edges;
  }, [idToNode, set.tree, treeLayout]);

  return (
    <article className="relative rounded-lg border border-[#e6e8eb] bg-white has-[details[open]]:z-30">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-slate-900">{set.name}</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {set.pageCount === 1 ? tr("1ページ · 公開中") : `${set.pageCount} ${tr("ページ · 公開中")}`} {publishedInSet}/{set.pageCount}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {set.mode === "linked" && set.tree?.pageId ? (
            <button
              type="button"
              onClick={() => setShowTree((v) => !v)}
              className="rounded-md border border-[#e6e8eb] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              aria-expanded={showTree}
            >
              {showTree ? tr("つながり図を閉じる") : tr("つながり図")}
            </button>
          ) : null}
          <span className={"rounded-md px-2 py-0.5 text-xs font-medium " + modeBadgeClass(set.mode)}>
            {tr(modeLabel(set.mode))}
          </span>
        </div>
      </div>

      {showTree && treeLayout ? (
        <div className="border-b border-slate-100 bg-slate-50/60 px-4 py-3">
          <p className="mb-2 text-xs text-slate-500">{tr("ルートからリンク先へ、1本ずつ繋がる構造です。")}</p>
          <div className="-mx-1 overflow-x-auto px-1">
            <div className="relative" style={{ width: `${treeLayout.width}px`, height: `${treeLayout.height}px` }}>
              <svg className="absolute inset-0 h-full w-full" aria-hidden>
                {treeEdges.map((edge) => (
                  <line
                    key={edge.key}
                    x1={edge.x1}
                    y1={edge.y1}
                    x2={edge.x2}
                    y2={edge.y2}
                    stroke="#94a3b8"
                    strokeWidth={1.5}
                  />
                ))}
              </svg>
              {treeLayout.nodes.map((node) => (
                <button
                  key={node.page.id}
                  type="button"
                  onClick={() => onEdit(node.page)}
                  className="absolute w-[140px] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left transition hover:border-slate-300 hover:bg-slate-50"
                  style={{ left: `${node.x}px`, top: `${node.y}px` }}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    {node.depth === 0 ? tr("ルート") : `${tr("階層")} ${node.depth}`}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    <div className="line-clamp-1 min-w-0 flex-1 text-xs font-medium text-slate-900">
                      {node.page.title || tr("(無題)")}
                    </div>
                    <PagePublishBadge page={node.page} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <ul className="divide-y divide-slate-100" aria-label={`${set.name}${tr("の階層")}`}>
        {flatRows.map((row) => (
          <li key={row.page.id} className="px-3 py-2.5 sm:px-4">
            <div
              className="flex flex-wrap items-center gap-2 sm:gap-3"
              style={{ paddingLeft: `${Math.min(row.depth, 6) * 16}px` }}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2">
                {row.depth > 0 ? (
                  <span className="shrink-0 text-slate-300" aria-hidden>
                    └
                  </span>
                ) : (
                  <span className="shrink-0 text-slate-400" aria-hidden>
                    ▾
                  </span>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-medium text-slate-900">
                      {row.page.title || tr("(無題)")}
                    </span>
                    <PagePublishBadge page={row.page} />
                    {row.isRoot ? (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                        {tr("ルート")}
                      </span>
                    ) : null}
                  </div>
                  {row.hasChildren ? (
                    <p className="mt-0.5 text-xs text-slate-400">{tr("下層ページあり")}</p>
                  ) : null}
                </div>
              </div>
              <div className="ml-auto flex shrink-0 items-center gap-2">
                {row.page.publishStatus === "published" && (
                  <a
                    href={buildPagePublicUrl(row.page.slug, row.page.kind)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-md px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >
                    {tr("公開ページ")} <span aria-hidden="true">↗</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onEdit(row.page)}
                  className="rounded-md bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-200"
                >
                  {tr("編集")}
                </button>
                {row.page.publishStatus === "published" && (
                  <button
                    type="button"
                    onClick={() => setSharePage(row.page)}
                    className="rounded-md px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    aria-label={tr("{title}のQRコードと公開URLを表示").replace("{title}", row.page.title || tr("無題のページ"))}
                  >
                    QR / URL
                  </button>
                )}
                <details
                  className="relative"
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== "Escape" || !event.currentTarget.open) return;
                    event.currentTarget.open = false;
                    event.currentTarget.querySelector("summary")?.focus();
                  }}
                >
                  <summary
                    className="flex size-8 cursor-pointer list-none items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 [&::-webkit-details-marker]:hidden"
                    aria-label={tr("{title}のその他の操作").replace("{title}", row.page.title || tr("無題のページ"))}
                    title={tr("その他の操作")}
                  >
                    <span aria-hidden="true">•••</span>
                  </summary>
                  <div
                    className="absolute right-0 top-full z-20 mt-1 w-36 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
                    onClick={(event) => {
                      const details = event.currentTarget.closest("details");
                      if (details) details.open = false;
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onRename(row.page)}
                      className="block w-full rounded-md px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
                    >
                      {tr("名前変更")}
                    </button>
                    {onTogglePublish && (
                      <button
                        type="button"
                        disabled={togglingPageId != null}
                        onClick={() =>
                          onTogglePublish(row.page, row.page.publishStatus === "published" ? "draft" : "published")
                        }
                        className="block w-full rounded-md px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      >
                        {togglingPageId === row.page.id
                          ? tr("切替中…")
                          : row.page.publishStatus === "published" ? tr("非公開にする") : tr("公開する")}
                      </button>
                    )}
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      disabled={deletingPageId === row.page.id}
                      onClick={() => onDelete(row.page)}
                      className="block w-full rounded-md px-3 py-2 text-left text-xs text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      {deletingPageId === row.page.id ? tr("削除中…") : tr("削除")}
                    </button>
                  </div>
                </details>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {sharePage && (
        <PublishModal
          publicUrl={buildPagePublicUrl(sharePage.slug, sharePage.kind)}
          pageTitle={sharePage.title || tr("無題のページ")}
          slug={sharePage.slug}
          variant="share"
          onClose={() => setSharePage(null)}
        />
      )}
    </article>
  );
}
