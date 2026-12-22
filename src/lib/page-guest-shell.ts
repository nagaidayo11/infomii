import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createDefaultGuestShellConfig,
  getGuestShellNavStyle,
  parseGuestShellConfig,
  type GuestShellConfig,
} from "@/lib/guest-shell";

export const PAGE_GUEST_SHELL_MIGRATION_SQL = `alter table public.pages
add column if not exists guest_shell jsonb;`;

export type PageGuestShellInheritMode = "root" | "inherited" | "override";

export type GuestShellOwner =
  | { kind: "page"; pageId: string }
  | { kind: "hotel" }
  | null;

export type PageGuestShellEditorState = {
  effective: GuestShellConfig;
  editing: GuestShellConfig;
  mode: PageGuestShellInheritMode;
  pageId: string;
  rootPageId: string;
  rootPageTitle: string;
  isRootPage: boolean;
  hasPageOverride: boolean;
  columnReady: boolean;
  /** Row that stores the shell currently shown. Null for unsaved defaults. */
  shellOwner: GuestShellOwner;
};

type PageRow = { id: string; title: string; slug: string; guest_shell?: unknown };
type CardLinkRow = { page_id: string; content: Record<string, unknown> };

export type DirectedPageGraph = {
  undirected: Map<string, Set<string>>;
  directedOut: Map<string, Set<string>>;
  directedIn: Map<string, Set<string>>;
};

function readPageLinkSlug(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const record = value as Record<string, unknown>;
  for (const key of ["ja", "en", "zh", "ko", "zh-TW"]) {
    const text = record[key];
    if (typeof text === "string" && text.trim()) return text.trim();
  }
  return "";
}

/** Publish state is irrelevant: a saved internal link is a connection. */
export function linkPagesInGraph(graph: DirectedPageGraph, fromId: string, toId: string): void {
  if (!fromId || !toId || fromId === toId) return;
  if (!graph.undirected.has(fromId) || !graph.undirected.has(toId)) return;
  graph.undirected.get(fromId)?.add(toId);
  graph.undirected.get(toId)?.add(fromId);
  graph.directedOut.get(fromId)?.add(toId);
  graph.directedIn.get(toId)?.add(fromId);
}

function linkSlugInGraph(
  graph: DirectedPageGraph,
  fromId: string,
  slug: string,
  slugToId: Map<string, string>,
): void {
  const targetId = slugToId.get(slug);
  if (!targetId) return;
  linkPagesInGraph(graph, fromId, targetId);
}

/** pageLinks cards. Empty or external links do not connect pages. */
export function linkPageLinksCard(
  graph: DirectedPageGraph,
  pageId: string,
  content: Record<string, unknown> | null | undefined,
  slugToId: Map<string, string>,
): void {
  const items = Array.isArray(content?.items) ? content.items : [];
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const record = item as { linkType?: unknown; pageSlug?: unknown };
    if ((record.linkType ?? "page") !== "page") continue;
    const slug = readPageLinkSlug(record.pageSlug);
    if (!slug) continue;
    linkSlugInGraph(graph, pageId, slug, slugToId);
  }
}

/**
 * Guest nav on this page (bottom tabs or hamburger).
 * Inactive nav is ignored so leftover default slugs do not glue unrelated pages.
 * Draft / unpublished targets still count: the route connection is the link.
 */
export function linkActiveGuestShell(
  graph: DirectedPageGraph,
  pageId: string,
  shell: unknown,
  slugToId: Map<string, string>,
): void {
  const config = parseGuestShellConfig(shell);
  if (getGuestShellNavStyle(config) === "off") return;
  for (const tab of config.tabs) {
    if (!tab.enabled || tab.type === "phone" || tab.type === "locale") continue;
    const slug = tab.pageSlug?.trim() ?? "";
    if (!slug) continue;
    linkSlugInGraph(graph, pageId, slug, slugToId);
  }
}

function comparePageTitle(a: PageRow | undefined, b: PageRow | undefined): number {
  return (a?.title ?? "").localeCompare(b?.title ?? "", "ja");
}

function pickConnectionRootId(
  groupIds: string[],
  directedOut: Map<string, Set<string>>,
  directedIn: Map<string, Set<string>>,
  idToPage: Map<string, PageRow>,
): string {
  const sources = groupIds.filter((id) => (directedIn.get(id)?.size ?? 0) === 0);
  const candidates = sources.length > 0 ? sources : groupIds;
  return [...candidates].sort((a, b) => {
    const outDiff = (directedOut.get(b)?.size ?? 0) - (directedOut.get(a)?.size ?? 0);
    if (outDiff !== 0) return outDiff;
    return comparePageTitle(idToPage.get(a), idToPage.get(b));
  })[0]!;
}

type BuiltPageGraph = {
  pages: PageRow[];
  graph: DirectedPageGraph;
  idToPage: Map<string, PageRow>;
  slugToId: Map<string, string>;
};

async function readHotelPages(
  supabase: SupabaseClient,
  hotelId: string,
): Promise<PageRow[] | null> {
  const withShell = await supabase
    .from("pages")
    .select("id,title,slug,guest_shell")
    .eq("hotel_id", hotelId)
    .order("title", { ascending: true });

  if (!withShell.error) return (withShell.data ?? []) as PageRow[];
  const message = typeof withShell.error.message === "string" ? withShell.error.message : "";
  if (!message.includes("guest_shell")) return null;
  const fallback = await supabase
    .from("pages")
    .select("id,title,slug")
    .eq("hotel_id", hotelId)
    .order("title", { ascending: true });
  return (fallback.data ?? []) as PageRow[];
}

function buildPageGraph(pages: PageRow[]): BuiltPageGraph {
  const slugToId = new Map(pages.map((p) => [p.slug, p.id]));
  const idToPage = new Map(pages.map((p) => [p.id, p]));
  const undirected = new Map<string, Set<string>>();
  const directedOut = new Map<string, Set<string>>();
  const directedIn = new Map<string, Set<string>>();
  const graph: DirectedPageGraph = { undirected, directedOut, directedIn };
  for (const page of pages) {
    undirected.set(page.id, new Set<string>());
    directedOut.set(page.id, new Set<string>());
    directedIn.set(page.id, new Set<string>());
  }
  return { pages, graph, idToPage, slugToId };
}

async function connectHotelPages(
  supabase: SupabaseClient,
  built: BuiltPageGraph,
): Promise<void> {
  const pageIds = built.pages.map((page) => page.id);
  if (pageIds.length === 0) return;
  const { data: linkCards } = await supabase
    .from("cards")
    .select("page_id,content")
    .eq("type", "pageLinks")
    .in("page_id", pageIds);
  for (const row of (linkCards ?? []) as CardLinkRow[]) {
    linkPageLinksCard(built.graph, row.page_id, row.content, built.slugToId);
  }
  for (const page of built.pages) {
    linkActiveGuestShell(built.graph, page.id, page.guest_shell, built.slugToId);
  }
}

function connectionGroup(
  built: BuiltPageGraph,
  pageId: string,
): { groupIds: string[]; rootId: string } | null {
  const pageIds = built.pages.map((page) => page.id);
  const visited = new Set<string>();
  const sortedIds = [...pageIds].sort((a, b) => comparePageTitle(built.idToPage.get(a), built.idToPage.get(b)));
  for (const startId of sortedIds) {
    if (visited.has(startId)) continue;
    const stack = [startId];
    const groupIds: string[] = [];
    visited.add(startId);
    while (stack.length > 0) {
      const cur = stack.pop() as string;
      groupIds.push(cur);
      for (const next of built.graph.undirected.get(cur) ?? []) {
        if (visited.has(next)) continue;
        visited.add(next);
        stack.push(next);
      }
    }
    if (!groupIds.includes(pageId)) continue;
    return {
      groupIds,
      rootId: pickConnectionRootId(groupIds, built.graph.directedOut, built.graph.directedIn, built.idToPage),
    };
  }
  return null;
}

/** Resolve connection-set root page id for a page (falls back to the page itself). */
export async function getConnectionRootPageIdForPage(
  supabase: SupabaseClient,
  hotelId: string,
  pageId: string,
): Promise<{ rootPageId: string; rootPageTitle: string }> {
  const pages = await readHotelPages(supabase, hotelId);
  if (!pages || pages.length === 0) {
    return { rootPageId: pageId, rootPageTitle: "" };
  }
  const built = buildPageGraph(pages);
  await connectHotelPages(supabase, built);
  const group = connectionGroup(built, pageId);
  if (!group) {
    const self = built.idToPage.get(pageId);
    return { rootPageId: pageId, rootPageTitle: self?.title ?? "" };
  }
  const root = built.idToPage.get(group.rootId);
  return { rootPageId: group.rootId, rootPageTitle: root?.title ?? "" };
}

/**
 * Parent page a child should return to.
 * Root / standalone pages return null (no back control).
 * `preferredSlug` (from `?from=` or Referer) wins when that page actually links here.
 */
export async function resolveGuestChildBackTarget(
  supabase: SupabaseClient,
  hotelId: string,
  pageId: string,
  preferredSlug?: string | null,
): Promise<{ slug: string; title: string } | null> {
  const pages = await readHotelPages(supabase, hotelId);
  if (!pages || pages.length === 0) return null;
  const built = buildPageGraph(pages);
  await connectHotelPages(supabase, built);
  const self = built.idToPage.get(pageId);
  if (!self) return null;
  const group = connectionGroup(built, pageId);
  if (!group || group.rootId === pageId) return null;

  const inbound = built.graph.directedIn.get(pageId) ?? new Set<string>();
  const preferredId = preferredSlug?.trim() ? built.slugToId.get(preferredSlug.trim()) : undefined;
  let targetId: string | null = null;
  if (preferredId && preferredId !== pageId && inbound.has(preferredId)) {
    targetId = preferredId;
  } else if (inbound.has(group.rootId)) {
    targetId = group.rootId;
  } else if (inbound.size > 0) {
    targetId = [...inbound].sort((a, b) => comparePageTitle(built.idToPage.get(a), built.idToPage.get(b)))[0] ?? null;
  } else {
    targetId = group.rootId;
  }
  const target = targetId ? built.idToPage.get(targetId) : undefined;
  if (!target || target.id === pageId) return null;
  return { slug: target.slug, title: target.title };
}

/** Effective guest shell for display (page → root → hotel → default). */
export function resolveEffectiveGuestShell(input: {
  pageId: string;
  pageShell: unknown | null | undefined;
  rootPageId: string;
  rootShell: unknown | null | undefined;
  hotelShell: unknown | null | undefined;
}): GuestShellConfig {
  if (input.pageShell != null) {
    return parseGuestShellConfig(input.pageShell);
  }
  if (input.pageId !== input.rootPageId && input.rootShell != null) {
    return parseGuestShellConfig(input.rootShell);
  }
  if (input.hotelShell != null) {
    return parseGuestShellConfig(input.hotelShell);
  }
  return createDefaultGuestShellConfig();
}

export function buildPageGuestShellEditorState(input: {
  pageId: string;
  pageShell: unknown | null | undefined;
  rootPageId: string;
  rootPageTitle: string;
  rootShell: unknown | null | undefined;
  hotelShell: unknown | null | undefined;
  columnReady: boolean;
}): PageGuestShellEditorState {
  const effective = resolveEffectiveGuestShell(input);
  const isRootPage = input.pageId === input.rootPageId;
  const hasPageOverride = input.pageShell != null;

  let mode: PageGuestShellInheritMode = "root";
  if (!isRootPage && !hasPageOverride) mode = "inherited";
  if (!isRootPage && hasPageOverride) mode = "override";

  const editing = hasPageOverride
    ? parseGuestShellConfig(input.pageShell)
    : effective;

  let shellOwner: GuestShellOwner = null;
  if (input.pageShell != null) {
    shellOwner = { kind: "page", pageId: input.pageId };
  } else if (!isRootPage && input.rootShell != null) {
    shellOwner = { kind: "page", pageId: input.rootPageId };
  } else if (input.hotelShell != null) {
    shellOwner = { kind: "hotel" };
  }

  return {
    effective,
    editing,
    mode,
    pageId: input.pageId,
    rootPageId: input.rootPageId,
    rootPageTitle: input.rootPageTitle,
    isRootPage,
    hasPageOverride,
    columnReady: input.columnReady,
    shellOwner,
  };
}
