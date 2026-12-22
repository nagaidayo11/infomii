import type {
  Information,
  InformationBlock,
  InformationStatus,
  InformationTheme,
} from "@/types/information";
import { createSlug } from "@/lib/slug";
import { shouldUseAppleIapBilling } from "@/lib/app-store-compliance";
import { starterTemplates, type StarterTemplate } from "@/lib/templates";
import { isLoginRequiredMessage } from "@/lib/billing-auth";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";
import { getMultiPageTemplate } from "@/lib/multi-page-templates/data";
import { templatePageToInformationBlocks } from "@/lib/multi-page-templates/convert";
import { canUseDevBusinessOverride } from "@/lib/dev-business-override";
import { AccessRevokedError } from "@/lib/access-revoked";
import { applyMarketplaceTemplateMenuImages } from "@/lib/template-preview";
import { PRESET_HERO_SAMPLE_IMAGE } from "@/components/editor/types";
import { normalizeCardWidthModeContent } from "@/lib/editor/card-width-mode";
import {
  coerceLiveOpsLevel,
  overlayLiveOpsStatusOnContent,
} from "@/lib/editor/live-ops/status";
import { liveOpsKeyForCardType } from "@/lib/editor/live-ops/registry";
import { resolvePageLiveOps } from "@/lib/editor/live-ops/page-store";
import type { LiveOpsKey, LiveOpsStatus } from "@/lib/editor/live-ops/types";
import type {
  MultiPageTemplateId,
  MultiPageTemplate,
} from "@/lib/multi-page-templates/types";
import type { PlanLimitTier } from "@/lib/plan-limits";
import {
  createDefaultGuestShellConfig,
  parseGuestShellConfig,
  type GuestShellConfig,
} from "@/lib/guest-shell";
import { resolveTemplateGuestShellConfig } from "@/lib/template-guest-shell";
import {
  buildPageGuestShellEditorState,
  getConnectionRootPageIdForPage,
  linkActiveGuestShell,
  linkPageLinksCard,
  type DirectedPageGraph,
  type PageGuestShellEditorState,
} from "@/lib/page-guest-shell";
import { inferSubscriptionBillingInterval } from "@/lib/billing-interval";
import {
  formatCreatePageLimitError,
  formatPublishLimitError,
  normalizeMaxPublishedPages,
  resolveEffectivePageLimit,
  resolveMaxPublishedPagesByPlan,
  resolvePlanTierFromSubscription,
} from "@/lib/plan-limits";
import { STAMP_SUNSET_BODY } from "@/lib/stamp/sunset";

const LOCAL_STORAGE_KEY = "hotel-informations";
const ensuredSubscriptionHotelIds = new Set<string>();
const ensuringSubscriptionByHotelId = new Map<string, Promise<void>>();

async function postAuthenticatedWorkspaceApi<T extends Record<string, unknown>>(
  path: string,
  body: Record<string, unknown>,
): Promise<T> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase設定が未完了です");
  }
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) {
    throw new Error("ログインが必要です");
  }
  const res = await fetch(path, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const payload = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(typeof payload.error === "string" ? payload.error : "リクエストに失敗しました");
  }
  return payload;
}

async function ensureSubscriptionOnceForHotel(hotelId: string): Promise<void> {
  if (ensuredSubscriptionHotelIds.has(hotelId)) return;
  const existing = ensuringSubscriptionByHotelId.get(hotelId);
  if (existing) return existing;

  const pending = postAuthenticatedWorkspaceApi("/api/workspace/ensure-subscription", {
    hotel_id: hotelId,
  })
    .then(() => {
      ensuredSubscriptionHotelIds.add(hotelId);
    })
    .finally(() => {
      ensuringSubscriptionByHotelId.delete(hotelId);
    });
  ensuringSubscriptionByHotelId.set(hotelId, pending);
  return pending;
}

function toError(error: unknown, fallback: string): Error {
  if (error instanceof Error) {
    if (error.message.includes("row-level security policy") && error.message.includes("hotel_memberships")) {
      return new AccessRevokedError();
    }
    return error;
  }
  if (typeof error === "object" && error && "message" in error) {
    const message = String((error as { message?: unknown }).message ?? fallback);
    if (message.includes("row-level security policy") && message.includes("hotel_memberships")) {
      return new AccessRevokedError();
    }
    return new Error(message);
  }
  return new Error(fallback);
}

type SupabaseInformationRow = {
  id: string;
  title: string;
  body: string;
  images: string[] | null;
  content_blocks: unknown;
  theme: unknown;
  status: InformationStatus;
  publish_at: string | null;
  unpublish_at: string | null;
  slug: string;
  updated_at: string;
};

function normalizeBlocks(value: unknown, fallbackBody: string): InformationBlock[] {
  if (Array.isArray(value) && value.length > 0) {
    return value
      .map((item, index) => {
        if (!item || typeof item !== "object") {
          return null;
        }
        const block = item as Partial<InformationBlock>;
        const type = block.type;
        if (
          type !== "title" &&
          type !== "heading" &&
          type !== "paragraph" &&
          type !== "image" &&
          type !== "divider" &&
          type !== "icon" &&
          type !== "space" &&
          type !== "section" &&
          type !== "columns" &&
          type !== "iconRow" &&
          type !== "cta" &&
          type !== "badge" &&
          type !== "hours" &&
          type !== "pricing" &&
          type !== "quote" &&
          type !== "checklist" &&
          type !== "gallery" &&
          type !== "columnGroup"
        ) {
          return null;
        }
        return {
          id: typeof block.id === "string" && block.id ? block.id : `block-${index + 1}`,
          type,
          text: typeof block.text === "string" ? block.text : undefined,
          url: typeof block.url === "string" ? block.url : undefined,
          icon: typeof block.icon === "string" ? block.icon : undefined,
          iconSize:
            block.iconSize === "sm" ||
              block.iconSize === "md" ||
              block.iconSize === "lg" ||
              block.iconSize === "xl"
              ? block.iconSize
              : undefined,
          label: typeof block.label === "string" ? block.label : undefined,
          description:
            typeof block.description === "string" ? block.description : undefined,
          textSize:
            block.textSize === "sm" || block.textSize === "md" || block.textSize === "lg"
              ? block.textSize
              : undefined,
          fontFamily: typeof block.fontFamily === "string" ? block.fontFamily : undefined,
          textColor: typeof block.textColor === "string" ? block.textColor : undefined,
          textWeight:
            block.textWeight === "normal" ||
              block.textWeight === "medium" ||
              block.textWeight === "semibold"
              ? block.textWeight
              : undefined,
          textAlign:
            block.textAlign === "left" ||
              block.textAlign === "center" ||
              block.textAlign === "right"
              ? block.textAlign
              : undefined,
          spacing:
            block.spacing === "sm" || block.spacing === "md" || block.spacing === "lg"
              ? block.spacing
              : undefined,
          dividerThickness:
            block.dividerThickness === "thin" ||
              block.dividerThickness === "medium" ||
              block.dividerThickness === "thick"
              ? block.dividerThickness
              : undefined,
          dividerColor: typeof block.dividerColor === "string" ? block.dividerColor : undefined,
          cardRadius:
            block.cardRadius === "sm" ||
              block.cardRadius === "md" ||
              block.cardRadius === "lg" ||
              block.cardRadius === "xl" ||
              block.cardRadius === "full"
              ? block.cardRadius
              : undefined,
          sectionTitle: typeof block.sectionTitle === "string" ? block.sectionTitle : undefined,
          sectionBody: typeof block.sectionBody === "string" ? block.sectionBody : undefined,
          sectionBackgroundColor:
            typeof block.sectionBackgroundColor === "string" ? block.sectionBackgroundColor : undefined,
          leftTitle: typeof block.leftTitle === "string" ? block.leftTitle : undefined,
          leftText: typeof block.leftText === "string" ? block.leftText : undefined,
          rightTitle: typeof block.rightTitle === "string" ? block.rightTitle : undefined,
          rightText: typeof block.rightText === "string" ? block.rightText : undefined,
          columnsBackgroundColor:
            typeof block.columnsBackgroundColor === "string" ? block.columnsBackgroundColor : undefined,
          iconRowBackgroundColor:
            typeof block.iconRowBackgroundColor === "string" ? block.iconRowBackgroundColor : undefined,
          iconItems: Array.isArray(block.iconItems)
            ? block.iconItems
              .map((entry, itemIndex) => {
                if (!entry || typeof entry !== "object") {
                  return null;
                }
                const item = entry as {
                  id?: unknown;
                  icon?: unknown;
                  label?: unknown;
                  nodeId?: unknown;
                  link?: unknown;
                  backgroundColor?: unknown;
                };
                return {
                  id:
                    typeof item.id === "string" && item.id
                      ? item.id
                      : `icon-item-${itemIndex + 1}`,
                  icon: typeof item.icon === "string" ? item.icon : "info",
                  label: typeof item.label === "string" ? item.label : "",
                  nodeId: typeof item.nodeId === "string" ? item.nodeId : "",
                  link: typeof item.link === "string" ? item.link : "",
                  backgroundColor:
                    typeof item.backgroundColor === "string" ? item.backgroundColor : "#ffffff",
                };
              })
              .filter(
                (entry): entry is {
                  id: string;
                  icon: string;
                  label: string;
                  nodeId: string;
                  link: string;
                  backgroundColor: string;
                } =>
                  Boolean(entry),
              )
            : undefined,
          ctaLabel: typeof block.ctaLabel === "string" ? block.ctaLabel : undefined,
          ctaUrl: typeof block.ctaUrl === "string" ? block.ctaUrl : undefined,
          badgeText: typeof block.badgeText === "string" ? block.badgeText : undefined,
          badgeColor: typeof block.badgeColor === "string" ? block.badgeColor : undefined,
          badgeTextColor: typeof block.badgeTextColor === "string" ? block.badgeTextColor : undefined,
          hoursItems: Array.isArray(block.hoursItems)
            ? block.hoursItems
              .map((entry, itemIndex) => {
                if (!entry || typeof entry !== "object") {
                  return null;
                }
                const item = entry as { id?: unknown; label?: unknown; value?: unknown };
                return {
                  id:
                    typeof item.id === "string" && item.id
                      ? item.id
                      : `hours-item-${itemIndex + 1}`,
                  label: typeof item.label === "string" ? item.label : "",
                  value: typeof item.value === "string" ? item.value : "",
                };
              })
              .filter(
                (entry): entry is { id: string; label: string; value: string } =>
                  Boolean(entry),
              )
            : undefined,
          pricingItems: Array.isArray(block.pricingItems)
            ? block.pricingItems
              .map((entry, itemIndex) => {
                if (!entry || typeof entry !== "object") {
                  return null;
                }
                const item = entry as { id?: unknown; label?: unknown; value?: unknown };
                return {
                  id:
                    typeof item.id === "string" && item.id
                      ? item.id
                      : `pricing-item-${itemIndex + 1}`,
                  label: typeof item.label === "string" ? item.label : "",
                  value: typeof item.value === "string" ? item.value : "",
                };
              })
              .filter(
                (entry): entry is { id: string; label: string; value: string } =>
                  Boolean(entry),
              )
            : undefined,
          quoteAuthor: typeof block.quoteAuthor === "string" ? block.quoteAuthor : undefined,
          checklistItems: Array.isArray(block.checklistItems)
            ? block.checklistItems
              .map((entry, itemIndex) => {
                if (!entry || typeof entry !== "object") {
                  return null;
                }
                const item = entry as { id?: unknown; text?: unknown };
                return {
                  id:
                    typeof item.id === "string" && item.id
                      ? item.id
                      : `check-item-${itemIndex + 1}`,
                  text: typeof item.text === "string" ? item.text : "",
                };
              })
              .filter((entry): entry is { id: string; text: string } => Boolean(entry))
            : undefined,
          galleryItems: Array.isArray(block.galleryItems)
            ? block.galleryItems
              .map((entry, itemIndex) => {
                if (!entry || typeof entry !== "object") {
                  return null;
                }
                const item = entry as { id?: unknown; url?: unknown; caption?: unknown };
                return {
                  id:
                    typeof item.id === "string" && item.id
                      ? item.id
                      : `gallery-item-${itemIndex + 1}`,
                  url: typeof item.url === "string" ? item.url : "",
                  caption: typeof item.caption === "string" ? item.caption : "",
                };
              })
              .filter((entry): entry is { id: string; url: string; caption: string } => Boolean(entry))
            : undefined,
          columnGroupItems: Array.isArray(block.columnGroupItems)
            ? block.columnGroupItems
              .map((entry, itemIndex) => {
                if (!entry || typeof entry !== "object") {
                  return null;
                }
                const item = entry as { id?: unknown; title?: unknown; body?: unknown };
                return {
                  id:
                    typeof item.id === "string" && item.id
                      ? item.id
                      : `column-group-item-${itemIndex + 1}`,
                  title: typeof item.title === "string" ? item.title : "",
                  body: typeof item.body === "string" ? item.body : "",
                };
              })
              .filter((entry): entry is { id: string; title: string; body: string } => Boolean(entry))
            : undefined,
        } as InformationBlock;
      })
      .filter((block): block is InformationBlock => Boolean(block));
  }

  const body = fallbackBody.trim();
  if (!body) {
    return [
      {
        id: "block-1",
        type: "paragraph",
        text: "",
      },
    ];
  }

  return body.split(/\n{2,}/).map((text, index) => ({
    id: `block-${index + 1}`,
    type: "paragraph",
    text: text.trim(),
  }));
}

function normalizeTheme(value: unknown): InformationTheme {
  if (!value || typeof value !== "object") {
    return {};
  }
  const theme = value as Record<string, unknown>;
  const nodeMapRaw = theme.nodeMap;
  const nodeMap =
    nodeMapRaw && typeof nodeMapRaw === "object"
      ? (() => {
        const map = nodeMapRaw as {
          enabled?: unknown;
          nodes?: unknown;
          edges?: unknown;
        };
        const nodes = Array.isArray(map.nodes)
          ? map.nodes
            .map((entry, index) => {
              if (!entry || typeof entry !== "object") {
                return null;
              }
              const node = entry as {
                id?: unknown;
                title?: unknown;
                icon?: unknown;
                x?: unknown;
                y?: unknown;
                targetSlug?: unknown;
              };
              const x = typeof node.x === "number" ? node.x : 50;
              const y = typeof node.y === "number" ? node.y : 50;
              return {
                id:
                  typeof node.id === "string" && node.id
                    ? node.id
                    : `node-${index + 1}`,
                title: typeof node.title === "string" ? node.title : "ページ",
                icon: typeof node.icon === "string" ? node.icon : "📄",
                x: Math.min(98, Math.max(2, x)),
                y: Math.min(98, Math.max(2, y)),
                targetSlug:
                  typeof node.targetSlug === "string" ? node.targetSlug : "",
              };
            })
            .filter(
              (
                entry,
              ): entry is {
                id: string;
                title: string;
                icon: string;
                x: number;
                y: number;
                targetSlug: string;
              } => Boolean(entry),
            )
          : [];
        const edges = Array.isArray(map.edges)
          ? map.edges
            .map((entry, index) => {
              if (!entry || typeof entry !== "object") {
                return null;
              }
              const edge = entry as { id?: unknown; from?: unknown; to?: unknown };
              if (typeof edge.from !== "string" || typeof edge.to !== "string") {
                return null;
              }
              return {
                id:
                  typeof edge.id === "string" && edge.id
                    ? edge.id
                    : `edge-${index + 1}`,
                from: edge.from,
                to: edge.to,
              };
            })
            .filter((entry): entry is { id: string; from: string; to: string } => Boolean(entry))
          : [];
        return {
          enabled: map.enabled === true,
          nodes,
          edges,
        };
      })()
      : undefined;

  return {
    backgroundColor:
      typeof theme.backgroundColor === "string" ? theme.backgroundColor : undefined,
    textColor: typeof theme.textColor === "string" ? theme.textColor : undefined,
    fontFamily: typeof theme.fontFamily === "string" ? theme.fontFamily : undefined,
    titleSize:
      theme.titleSize === "sm" || theme.titleSize === "md" || theme.titleSize === "lg"
        ? theme.titleSize
        : undefined,
    titleColor: typeof theme.titleColor === "string" ? theme.titleColor : undefined,
    titleWeight:
      theme.titleWeight === "normal" ||
        theme.titleWeight === "medium" ||
        theme.titleWeight === "semibold"
        ? theme.titleWeight
        : undefined,
    titleAlign:
      theme.titleAlign === "left" || theme.titleAlign === "center" || theme.titleAlign === "right"
        ? theme.titleAlign
        : undefined,
    bodySize:
      theme.bodySize === "sm" || theme.bodySize === "md" || theme.bodySize === "lg"
        ? theme.bodySize
        : undefined,
    nodeMap,
  };
}

function blocksToBody(blocks: InformationBlock[]): string {
  return blocks
    .filter(
      (block) =>
        block.type === "title" ||
        block.type === "heading" ||
        block.type === "paragraph" ||
        block.type === "icon" ||
        block.type === "section" ||
        block.type === "columns" ||
        block.type === "iconRow" ||
        block.type === "cta" ||
        block.type === "badge" ||
        block.type === "hours" ||
        block.type === "pricing" ||
        block.type === "quote" ||
        block.type === "checklist" ||
        block.type === "columnGroup",
    )
    .map((block) => {
      if (block.type === "icon") {
        return [block.label?.trim(), block.description?.trim()].filter(Boolean).join("\n");
      }
      if (block.type === "section") {
        return [block.sectionTitle?.trim(), block.sectionBody?.trim()].filter(Boolean).join("\n");
      }
      if (block.type === "columns") {
        return [
          block.leftTitle?.trim(),
          block.leftText?.trim(),
          block.rightTitle?.trim(),
          block.rightText?.trim(),
        ]
          .filter(Boolean)
          .join("\n");
      }
      if (block.type === "iconRow") {
        return (block.iconItems ?? [])
          .map((entry) => entry.label.trim())
          .filter(Boolean)
          .join(" / ");
      }
      if (block.type === "cta") {
        return [block.ctaLabel?.trim(), block.ctaUrl?.trim()].filter(Boolean).join("\n");
      }
      if (block.type === "badge") {
        return block.badgeText?.trim() ?? "";
      }
      if (block.type === "hours") {
        return (block.hoursItems ?? [])
          .map((entry) => `${entry.label.trim()} ${entry.value.trim()}`.trim())
          .filter(Boolean)
          .join("\n");
      }
      if (block.type === "pricing") {
        return (block.pricingItems ?? [])
          .map((entry) => `${entry.label.trim()} ${entry.value.trim()}`.trim())
          .filter(Boolean)
          .join("\n");
      }
      if (block.type === "quote") {
        return [block.text?.trim(), block.quoteAuthor?.trim()].filter(Boolean).join("\n");
      }
      if (block.type === "checklist") {
        return (block.checklistItems ?? [])
          .map((entry) => entry.text.trim())
          .filter(Boolean)
          .join("\n");
      }
      if (block.type === "columnGroup") {
        return (block.columnGroupItems ?? [])
          .flatMap((entry) => [entry.title.trim(), entry.body.trim()])
          .filter(Boolean)
          .join("\n");
      }
      return block.text?.trim() ?? "";
    })
    .filter(Boolean)
    .join("\n\n");
}

function blocksToImages(blocks: InformationBlock[]): string[] {
  return blocks
    .flatMap((block) => {
      if (block.type === "image" && typeof block.url === "string") {
        return [block.url];
      }
      if (block.type === "gallery") {
        return (block.galleryItems ?? [])
          .map((entry) => entry.url.trim())
          .filter(Boolean);
      }
      return [];
    })
    .slice(0, 3);
}

export type SubscriptionPlan = PlanLimitTier;
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "canceled";

export type BillingProvider = "stripe" | "apple";

export type HotelSubscription = {
  id: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  maxPublishedPages: number;
  cancelAtPeriodEnd: boolean;
  cancelAt: string | null;
  currentPeriodEnd: string | null;
  hasStripeCustomer: boolean;
  billingProvider: BillingProvider | null;
  hasAppleSubscription: boolean;
  billingInterval: "monthly" | "yearly" | null;
  updatedAt: string;
};

export const BUSINESS_TRANSLATION_INCLUDED_MONTHLY = 1000;

export type TranslationUsageSummary = {
  monthKey: string;
  usedRuns: number;
  includedRuns: number;
  overageRuns: number;
};

export type HotelViewMetrics = {
  totalViews7d: number;
  qrViews7d: number;
  totalViewsToday: number;
  qrViewsToday: number;
  topPages: Array<{
    informationId: string;
    title: string;
    views: number;
    qrViews: number;
  }>;
  /** All pages with 7d view counts (for dashboard table). */
  pageStats: Array<{
    informationId: string;
    title: string;
    views: number;
    qrViews: number;
  }>;
};

export type HotelAuditLog = {
  id: string;
  action: string;
  message: string;
  targetType: string | null;
  targetId: string | null;
  actorUserId: string | null;
  createdAt: string;
};

export type DashboardBootstrapData = {
  hotelName: string;
  subscription: HotelSubscription | null;
  informations: Information[];
  /** Published count aligned to existing pages (ignores orphan informations). */
  publishedPageCount: number;
};

export type HotelInvite = {
  id: string;
  code: string;
  role: "admin" | "editor" | "viewer";
  isActive: boolean;
  consumedAt: string | null;
  createdAt: string;
};

export type HotelMember = {
  userId: string;
  email: string | null;
  /** profiles.display_name。未作成の場合は null */
  displayName?: string | null;
  role: "owner" | "admin" | "editor" | "viewer";
  createdAt: string;
};

export type PublishApprovalRequest = {
  id: string;
  informationId: string;
  hotelId: string;
  requestedByUserId: string;
  status: "pending" | "approved" | "rejected";
  requestedAt: string;
  reviewedByUserId: string | null;
  reviewedAt: string | null;
  reviewComment: string | null;
};

export type HotelInviteMetrics = {
  issued: number;
  redeemed: number;
  active: number;
  redeemRate: number;
  pendingApproval: number;
  pendingOver24h: number;
};

export type OnboardingFunnel7d = {
  lpAttributedLogins: number;
  signupCompleted: number;
  lpToSignupRate: number;
  templateCreateFlow: {
    intentLogins: number;
    editorOpened: number;
    completionRate: number;
  };
  byLandingPage: Array<{
    lp: "business" | "resort" | "spa" | "unknown";
    logins: number;
    signups: number;
    rate: number;
  }>;
  byChannel: Array<{
    channel: "x" | "instagram" | "tiktok" | "other" | "unknown";
    logins: number;
    signups: number;
    rate: number;
  }>;
  byVariant: Array<{
    variant: "a" | "b" | "c";
    logins: number;
    signups: number;
    rate: number;
  }>;
  wizard: {
    started: number;
    step1Completed: number;
    completed: number;
    dropoff: number;
    qrDistributedCompleted: number;
    step1CompletionRate: number;
    retention7d: {
      eligible: number;
      retained: number;
      rate: number;
    };
  };
};

async function appendAuditLog(params: {
  hotelId: string;
  action: string;
  message: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return;
  }

  const { error } = await supabase.from("audit_logs").insert({
    hotel_id: params.hotelId,
    actor_user_id: user.id,
    action: params.action,
    target_type: params.targetType ?? null,
    target_id: params.targetId ?? null,
    message: params.message,
    metadata: params.metadata ?? {},
  });

  if (error) {
    console.error("failed to append audit log", error.message);
  }
}

function mapRow(row: SupabaseInformationRow): Information {
  const contentBlocks = normalizeBlocks(row.content_blocks, row.body);
  return {
    id: row.id,
    title: row.title,
    body: row.body || blocksToBody(contentBlocks),
    images: (row.images ?? []).length > 0 ? (row.images ?? []) : blocksToImages(contentBlocks),
    contentBlocks,
    theme: normalizeTheme(row.theme),
    status: row.status,
    publishAt: row.publish_at ?? null,
    unpublishAt: row.unpublish_at ?? null,
    slug: row.slug,
    updatedAt: row.updated_at,
  };
}

function cloneTemplateBlocks(blocks: InformationBlock[]): InformationBlock[] {
  return blocks.map((block) => ({
    ...block,
    iconItems: block.iconItems?.map((entry) => ({ ...entry })),
    hoursItems: block.hoursItems?.map((entry) => ({ ...entry })),
    pricingItems: block.pricingItems?.map((entry) => ({ ...entry })),
    checklistItems: block.checklistItems?.map((entry) => ({ ...entry })),
    galleryItems: block.galleryItems?.map((entry) => ({ ...entry })),
    columnGroupItems: block.columnGroupItems?.map((entry) => ({ ...entry })),
  }));
}

function resolveTemplateBlocks(template: StarterTemplate): InformationBlock[] {
  if (template.blocks && template.blocks.length > 0) {
    return cloneTemplateBlocks(template.blocks);
  }
  return normalizeBlocks([], template.body);
}

function applyTemplateInitialDefaults(blocks: InformationBlock[]): InformationBlock[] {
  const next = cloneTemplateBlocks(blocks);
  const joinedText = next
    .map((block) => {
      if (block.type === "section") {
        return `${block.sectionTitle ?? ""}\n${block.sectionBody ?? ""}`;
      }
      if (block.type === "paragraph" || block.type === "title" || block.type === "heading") {
        return block.text ?? "";
      }
      if (block.type === "iconRow") {
        return (block.iconItems ?? []).map((item) => `${item.label ?? ""} ${item.link ?? ""}`).join("\n");
      }
      if (block.type === "cta") {
        return `${block.ctaLabel ?? ""} ${block.ctaUrl ?? ""}`;
      }
      return "";
    })
    .join("\n")
    .toLowerCase();

  const hasContact = /(?:\+?\d[\d\-()\s]{8,}\d)|(?:@)|(?:tel:)|(?:連絡|お問い合わせ|フロント|電話)/i.test(joinedText);
  if (!hasContact) {
    next.push({
      id: crypto.randomUUID(),
      type: "section",
      sectionTitle: "お問い合わせ",
      sectionBody: "フロント: 03-1234-5678\nメール: front@example.com",
      sectionBackgroundColor: "#f8fafc",
      spacing: "md",
    });
  }

  const hasHoursData = next.some(
    (block) =>
      block.type === "hours" &&
      (block.hoursItems ?? []).some((entry) => (entry.label ?? "").trim() && (entry.value ?? "").trim()),
  );
  if (!hasHoursData) {
    const hoursBlock = next.find((block) => block.type === "hours");
    if (hoursBlock && hoursBlock.type === "hours") {
      hoursBlock.hoursItems = [
        ...(hoursBlock.hoursItems ?? []),
        {
          id: crypto.randomUUID(),
          label: "チェックイン",
          value: "15:00-24:00",
        },
      ];
      if ((hoursBlock.hoursItems ?? []).length < 2) {
        hoursBlock.hoursItems.push({
          id: crypto.randomUUID(),
          label: "チェックアウト",
          value: "10:00まで",
        });
      }
    } else {
      next.push({
        id: crypto.randomUUID(),
        type: "hours",
        hoursItems: [
          { id: crypto.randomUUID(), label: "チェックイン", value: "15:00-24:00" },
          { id: crypto.randomUUID(), label: "チェックアウト", value: "10:00まで" },
        ],
        spacing: "md",
      });
    }
  }

  return next;
}

function resolveLimitByPlan(plan: SubscriptionPlan): number {
  return resolveMaxPublishedPagesByPlan(plan);
}

function applyDevBusinessOverrideToSubscription(
  subscription: HotelSubscription,
): HotelSubscription {
  return {
    ...subscription,
    plan: "business",
    status: subscription.status === "canceled" ? "active" : subscription.status,
    maxPublishedPages: Math.max(subscription.maxPublishedPages, resolveLimitByPlan("business")),
  };
}

function createDevBusinessOverrideSubscriptionFallback(): HotelSubscription {
  return {
    id: "dev-business-override",
    plan: "business",
    status: "active",
    maxPublishedPages: resolveLimitByPlan("business"),
    cancelAtPeriodEnd: false,
    cancelAt: null,
    currentPeriodEnd: null,
    hasStripeCustomer: false,
    billingProvider: null,
    hasAppleSubscription: false,
    billingInterval: null,
    updatedAt: new Date().toISOString(),
  };
}

/** Avoid rewriting subscriptions on every plan poll while the editor is open. */
const recentDevBusinessPersistByHotel = new Map<string, number>();
const DEV_BUSINESS_PERSIST_TTL_MS = 60_000;

function storedSubscriptionNeedsDevBusinessPersist(
  subscription: HotelSubscription | null,
): boolean {
  if (!subscription) return true;
  if (subscription.plan !== "business") return true;
  if (subscription.status !== "active" && subscription.status !== "trialing") return true;
  if (subscription.maxPublishedPages < resolveLimitByPlan("business")) return true;
  return false;
}

/**
 * Persist DEV Business override onto `subscriptions` so public guest pages
 * (nav caps, locale toggle, etc.) see the same plan as the editor.
 */
async function persistDevBusinessOverrideToStoredSubscription(
  hotelId: string,
  existing: HotelSubscription | null,
): Promise<HotelSubscription | null> {
  if (!storedSubscriptionNeedsDevBusinessPersist(existing)) {
    return existing;
  }

  const last = recentDevBusinessPersistByHotel.get(hotelId) ?? 0;
  if (Date.now() - last < DEV_BUSINESS_PERSIST_TTL_MS && existing?.plan === "business") {
    return existing;
  }
  recentDevBusinessPersistByHotel.set(hotelId, Date.now());

  const supabase = getBrowserSupabaseClient();
  if (!supabase) return existing;

  const businessLimit = resolveLimitByPlan("business");
  const nowIso = new Date().toISOString();
  const patch = {
    plan: "business" as const,
    status: "active" as const,
    max_published_pages: businessLimit,
    updated_at: nowIso,
  };

  if (existing) {
    const { error } = await supabase
      .from("subscriptions")
      .update(patch)
      .eq("hotel_id", hotelId);
    if (error) {
      recentDevBusinessPersistByHotel.delete(hotelId);
      return existing;
    }
  } else {
    const { error } = await supabase.from("subscriptions").insert({
      hotel_id: hotelId,
      ...patch,
    });
    if (error) {
      recentDevBusinessPersistByHotel.delete(hotelId);
      return existing;
    }
  }

  void appendAuditLog({
    hotelId,
    action: "subscription.dev_business_override_persisted",
    message: "DEV Business override を DB 契約へ反映しました（公開ページ用）",
    targetType: "subscription",
    metadata: { plan: "business", status: "active" },
  }).catch(() => {
    /* best-effort */
  });

  if (!existing) {
    return {
      id: "dev-business-override-persisted",
      plan: "business",
      status: "active",
      maxPublishedPages: businessLimit,
      cancelAtPeriodEnd: false,
      cancelAt: null,
      currentPeriodEnd: null,
      hasStripeCustomer: false,
      billingProvider: null,
      hasAppleSubscription: false,
      billingInterval: null,
      updatedAt: nowIso,
    };
  }

  return {
    ...existing,
    plan: "business",
    status: "active",
    maxPublishedPages: Math.max(existing.maxPublishedPages, businessLimit),
    updatedAt: nowIso,
  };
}

export async function isDevBusinessOverrideActiveForCurrentUser(): Promise<boolean> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return false;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return canUseDevBusinessOverride(user);
}

function bootstrapLocalData(): Information[] {
  const now = new Date().toISOString();
  return starterTemplates.map((template, i) => {
    const blocks = resolveTemplateBlocks(template);
    return {
      id: `local-${i + 1}`,
      title: template.title,
      body: blocksToBody(blocks),
      images: blocksToImages(blocks),
      contentBlocks: blocks,
      theme: {},
      status: i === 0 ? "published" : "draft",
      publishAt: null,
      unpublishAt: null,
      slug: createSlug(template.title),
      updatedAt: now,
    };
  });
}

function getLocalData(): Information[] {
  if (typeof window === "undefined") {
    return [];
  }

  const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
  if (!raw) {
    const initial = bootstrapLocalData();
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }

  try {
    return JSON.parse(raw) as Information[];
  } catch {
    const initial = bootstrapLocalData();
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
}

function setLocalData(items: Information[]): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
}

function buildDefaultHotelName(email: string | null | undefined): string {
  if (!email) {
    return "My Store";
  }
  const label = email.split("@")[0]?.trim();
  if (!label) {
    return "My Store";
  }
  return `${label} Store`;
}

export async function ensureUserHotelScope(): Promise<string | null> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    throw toError(userError, "ユーザー情報の取得に失敗しました");
  }
  if (!user) {
    return null;
  }

  const { data: membership, error: membershipError } = await supabase
    .from("hotel_memberships")
    .select("hotel_id, role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (membershipError) {
    throw toError(membershipError, "施設所属の確認に失敗しました");
  }

  if (membership?.hotel_id) {
    const { data: hotel } = await supabase
      .from("hotels")
      .select("owner_user_id")
      .eq("id", membership.hotel_id)
      .maybeSingle();
    if (hotel && !hotel.owner_user_id) {
      await supabase
        .from("hotels")
        .update({ owner_user_id: user.id })
        .eq("id", membership.hotel_id)
        .is("owner_user_id", null);
    }
    try {
      await ensureSubscriptionOnceForHotel(membership.hotel_id);
    } catch {
      // Best-effort: local dev without service role must not block subscription reads.
    }
    return membership.hotel_id;
  }

  return ensureUserHotelScopeForOnboarding();
}

/**
 * 初回オンボーディング専用:
 * 所属がなければ施設と所属を作成して返す。
 */
export async function ensureUserHotelScopeForOnboarding(): Promise<string | null> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) {
    throw toError(userError, "ユーザー情報の取得に失敗しました");
  }
  if (!user) {
    return null;
  }

  const { data: membership, error: membershipError } = await supabase
    .from("hotel_memberships")
    .select("hotel_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (membershipError) {
    throw toError(membershipError, "施設所属の確認に失敗しました");
  }
  if (membership?.hotel_id) {
    try {
      await ensureSubscriptionOnceForHotel(membership.hotel_id);
    } catch {
      // Best-effort: local dev without service role must not block hotel scope reads.
    }
    return membership.hotel_id;
  }

  const defaultName = buildDefaultHotelName(user.email);
  const bootstrapResult = await postAuthenticatedWorkspaceApi<{ hotel_id?: string }>(
    "/api/workspace/bootstrap",
    { default_name: defaultName },
  );
  const hotelId = bootstrapResult.hotel_id;
  if (typeof hotelId !== "string" || !hotelId) {
    throw new Error("ワークスペースの作成に失敗しました");
  }
  return hotelId;
}

export type HotelRole = "owner" | "admin" | "editor" | "viewer";

/** 現在のユーザーの施設内権限。owner/editor は編集可、viewer は閲覧のみ。 */
export async function getCurrentUserHotelRole(): Promise<HotelRole | null> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) return null;
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) return null;
  const { data: membership } = await supabase
    .from("hotel_memberships")
    .select("hotel_id, role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership?.hotel_id) return null;
  const { data: hotel } = await supabase
    .from("hotels")
    .select("owner_user_id")
    .eq("id", membership.hotel_id)
    .maybeSingle();
  if (hotel?.owner_user_id === user.id) return "owner";
  if (membership.role === "admin") return "admin";
  return (membership.role === "viewer" ? "viewer" : "editor") as HotelRole;
}

/** 施設のカスタムドメイン取得（Business向け） */
export async function getHotelCustomDomain(): Promise<string | null> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) return null;
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) return null;
  const { data } = await supabase
    .from("hotels")
    .select("custom_domain")
    .eq("id", hotelId)
    .maybeSingle();
  const d = data?.custom_domain;
  return typeof d === "string" && d.trim() ? d.trim() : null;
}

/** 施設のカスタムドメイン設定（Businessプランのみ、オーナーのみ） */
export async function setHotelCustomDomain(domain: string | null): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) throw new Error("Supabase設定が未完了です");
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) throw new Error("施設が選択されていません");
  const role = await getCurrentUserHotelRole();
  if (role !== "owner") throw new Error("オーナーのみカスタムドメインを設定できます");
  const sub = await getCurrentHotelSubscription();
  if (sub?.plan !== "business") throw new Error("カスタムドメインはBusinessプランでご利用いただけます");
  const value = domain && domain.trim() ? domain.trim().toLowerCase() : null;
  if (value && !/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/i.test(value)) {
    throw new Error("有効なドメインを入力してください（例: info.example.com）");
  }
  const { error } = await supabase
    .from("hotels")
    .update({ custom_domain: value })
    .eq("id", hotelId);
  if (error) throw toError(error, "カスタムドメインの更新に失敗しました");
}

export async function getCurrentHotelSubscription(options?: {
  /**
   * When false, return the stored subscriptions row only.
   * Guest chrome / public nav caps must use this so editor preview matches guests.
   */
  applyDevOverride?: boolean;
}): Promise<HotelSubscription | null> {
  const applyDevOverride = options?.applyDevOverride !== false;
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return null;
  }

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return null;
  }

  let { data: rows, error } = await supabase
    .from("subscriptions")
    .select(
      "id,plan,status,max_published_pages,cancel_at_period_end,cancel_at,current_period_end,stripe_customer_id,stripe_price_id,billing_provider,apple_original_transaction_id,apple_product_id,updated_at"
    )
    .eq("hotel_id", hotelId)
    .order("updated_at", { ascending: false })
    .limit(1);

  const errorMessage = (error as { message?: string } | null)?.message ?? "";
  const errorCode = (error as { code?: string } | null)?.code ?? "";
  const missingCancelColumns =
    (errorCode === "42703" || errorCode === "PGRST204" || /schema cache/i.test(errorMessage)) &&
    (/cancel_at_period_end/i.test(errorMessage) || /cancel_at/i.test(errorMessage));
  if (missingCancelColumns) {
    const fallback = await supabase
      .from("subscriptions")
      .select("id,plan,status,max_published_pages,current_period_end,stripe_customer_id,updated_at")
      .eq("hotel_id", hotelId)
      .order("updated_at", { ascending: false })
      .limit(1);
    rows = fallback.data
      ? fallback.data.map((row) => ({
          ...row,
          cancel_at_period_end: false,
          cancel_at: null,
          billing_provider: null,
          apple_original_transaction_id: null,
          apple_product_id: null,
          stripe_price_id: null,
        }))
      : null;
    error = fallback.error;
  }

  if (error) {
    throw toError(error, "プラン情報の取得に失敗しました");
  }

  const data = rows?.[0] ?? null;
  const overrideActive =
    applyDevOverride && (await isDevBusinessOverrideActiveForCurrentUser());

  if (!data) {
    if (overrideActive) {
      const persisted = await persistDevBusinessOverrideToStoredSubscription(hotelId, null);
      return persisted
        ? applyDevBusinessOverrideToSubscription(persisted)
        : createDevBusinessOverrideSubscriptionFallback();
    }
    return null;
  }

  const normalizedPlan = resolvePlanTierFromSubscription(data.plan);
  const normalizedLimit = normalizeMaxPublishedPages(normalizedPlan, data.max_published_pages);

  if (data.max_published_pages !== normalizedLimit) {
    void supabase
      .from("subscriptions")
      .update({ max_published_pages: normalizedLimit })
      .eq("id", data.id);
  }

  const billingProvider =
    (data as { billing_provider?: BillingProvider | null }).billing_provider ?? null;
  const appleOriginalTransactionId =
    (data as { apple_original_transaction_id?: string | null }).apple_original_transaction_id ??
    null;
  const appleProductId = (data as { apple_product_id?: string | null }).apple_product_id ?? null;
  const stripePriceId = (data as { stripe_price_id?: string | null }).stripe_price_id ?? null;

  let subscription: HotelSubscription = {
    id: data.id,
    plan: normalizedPlan,
    status: data.status,
    maxPublishedPages: normalizedLimit,
    cancelAtPeriodEnd: Boolean((data as { cancel_at_period_end?: boolean | null }).cancel_at_period_end),
    cancelAt: (data as { cancel_at?: string | null }).cancel_at ?? null,
    currentPeriodEnd: data.current_period_end,
    hasStripeCustomer: Boolean(data.stripe_customer_id),
    billingProvider,
    hasAppleSubscription: Boolean(appleOriginalTransactionId) || billingProvider === "apple",
    billingInterval: inferSubscriptionBillingInterval({ appleProductId, stripePriceId }),
    updatedAt: data.updated_at,
  };

  if (overrideActive) {
    subscription =
      (await persistDevBusinessOverrideToStoredSubscription(hotelId, subscription)) ??
      subscription;
    return applyDevBusinessOverrideToSubscription(subscription);
  }

  return subscription;
}

export async function getCurrentHotelTranslationUsage(): Promise<TranslationUsageSummary> {
  const supabase = getBrowserSupabaseClient();
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthKey = `${monthStart.getFullYear()}-${String(monthStart.getMonth() + 1).padStart(2, "0")}`;

  if (!supabase) {
    return {
      monthKey,
      usedRuns: 0,
      includedRuns: BUSINESS_TRANSLATION_INCLUDED_MONTHLY,
      overageRuns: 0,
    };
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return {
      monthKey,
      usedRuns: 0,
      includedRuns: BUSINESS_TRANSLATION_INCLUDED_MONTHLY,
      overageRuns: 0,
    };
  }

  const { count } = await supabase
    .from("audit_logs")
    .select("id", { count: "exact", head: true })
    .eq("hotel_id", hotelId)
    .eq("action", "ai.translation_run")
    .gte("created_at", monthStart.toISOString());

  const usedRuns = count ?? 0;
  return {
    monthKey,
    usedRuns,
    includedRuns: BUSINESS_TRANSLATION_INCLUDED_MONTHLY,
    overageRuns: Math.max(0, usedRuns - BUSINESS_TRANSLATION_INCLUDED_MONTHLY),
  };
}

export async function trackCurrentHotelTranslationRun(metadata?: {
  locale?: "en" | "zh" | "zh-TW" | "ko";
  translatedItems?: number;
  /** editor の言語トグルからか、公開前の自動補完からか、プレビュー前の自動補完からか */
  source?: "editor_locale" | "pre_publish" | "preview";
}): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) return;
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) return;
  await appendAuditLog({
    hotelId,
    action: "ai.translation_run",
    message: "多言語翻訳を実行しました",
    targetType: "translation",
    metadata: {
      locale: metadata?.locale,
      translatedItems: metadata?.translatedItems ?? 0,
      source: metadata?.source,
    },
  });
}

export async function updateCurrentHotelSubscription(
  plan: SubscriptionPlan,
  status: SubscriptionStatus,
): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase設定が未完了です");
  }

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    throw new Error("施設情報が見つかりません");
  }

  const { error } = await supabase
    .from("subscriptions")
    .update({
      plan,
      status,
      max_published_pages: resolveLimitByPlan(plan),
      updated_at: new Date().toISOString(),
    })
    .eq("hotel_id", hotelId);

  if (error) {
    throw toError(error, "プラン更新に失敗しました");
  }

  await appendAuditLog({
    hotelId,
    action: "subscription.updated",
    message: `契約プランを更新しました（plan=${plan}, status=${status}）`,
    targetType: "subscription",
    metadata: { plan, status, maxPublishedPages: resolveLimitByPlan(plan) },
  });
}

export async function getCurrentHotelName(): Promise<string | null> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return null;
  }

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return null;
  }

  const { data, error } = await supabase
    .from("hotels")
    .select("name")
    .eq("id", hotelId)
    .maybeSingle();

  if (error) {
    throw toError(error, "施設名の取得に失敗しました");
  }

  return data?.name ?? null;
}

export async function getCurrentHotelGuestShell(): Promise<GuestShellConfig> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) return createDefaultGuestShellConfig();

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) return createDefaultGuestShellConfig();

  const { data, error } = await supabase
    .from("hotels")
    .select("guest_shell")
    .eq("id", hotelId)
    .maybeSingle();

  if (error) {
    // Column may be missing until migration is applied.
    return createDefaultGuestShellConfig();
  }

  return parseGuestShellConfig((data as { guest_shell?: unknown } | null)?.guest_shell);
}

/** Whether hotels.guest_shell exists in the connected Supabase project. */
export async function isGuestShellColumnAvailable(): Promise<boolean> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) return false;

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) return false;

  const { error } = await supabase
    .from("hotels")
    .select("guest_shell")
    .eq("id", hotelId)
    .limit(1)
    .maybeSingle();

  if (!error) return true;

  const message =
    typeof error === "object" && error && "message" in error
      ? String((error as { message?: unknown }).message)
      : "";
  if (message.includes("guest_shell") && message.includes("schema cache")) {
    return false;
  }
  // Other errors (RLS, network): assume column exists and surface the real issue on save.
  return true;
}

export async function isPageGuestShellColumnAvailable(): Promise<boolean> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) return false;

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) return false;

  const { error } = await supabase
    .from("pages")
    .select("guest_shell")
    .eq("hotel_id", hotelId)
    .limit(1)
    .maybeSingle();

  if (!error) return true;

  const message =
    typeof error === "object" && error && "message" in error
      ? String((error as { message?: unknown }).message)
      : "";
  if (message.includes("guest_shell") && message.includes("schema cache")) {
    return false;
  }
  return true;
}

export async function getPageGuestShellEditorState(
  pageId: string,
): Promise<PageGuestShellEditorState | null> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) return null;

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) return null;

  const [{ data: pageRow, error: pageError }, columnReady, hotelShell] = await Promise.all([
    supabase.from("pages").select("id,guest_shell").eq("id", pageId).eq("hotel_id", hotelId).maybeSingle(),
    isPageGuestShellColumnAvailable().catch(() => true),
    getCurrentHotelGuestShell().catch(() => createDefaultGuestShellConfig()),
  ]);

  if (pageError || !pageRow) return null;

  const { rootPageId, rootPageTitle } = await getConnectionRootPageIdForPage(supabase, hotelId, pageId);

  let rootShell: unknown | null = null;
  if (rootPageId !== pageId && columnReady) {
    const { data: rootRow } = await supabase
      .from("pages")
      .select("guest_shell")
      .eq("id", rootPageId)
      .maybeSingle();
    rootShell = (rootRow as { guest_shell?: unknown } | null)?.guest_shell ?? null;
  }

  const pageShell = columnReady
    ? ((pageRow as { guest_shell?: unknown }).guest_shell ?? null)
    : null;

  return buildPageGuestShellEditorState({
    pageId,
    pageShell,
    rootPageId,
    rootPageTitle,
    rootShell,
    hotelShell,
    columnReady,
  });
}

export async function updatePageGuestShell(
  pageId: string,
  config: GuestShellConfig,
): Promise<GuestShellConfig> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) throw new Error("Supabase設定が未完了です");

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) throw new Error("ページの更新対象が見つかりません");

  const next = parseGuestShellConfig(config);
  const { error } = await supabase
    .from("pages")
    .update({ guest_shell: next })
    .eq("id", pageId)
    .eq("hotel_id", hotelId);

  if (error) {
    const message =
      typeof error === "object" && error && "message" in error
        ? String((error as { message?: unknown }).message)
        : "";
    if (message.includes("guest_shell") && message.includes("schema cache")) {
      throw new Error(
        "データベースに pages.guest_shell 列がまだありません。Supabase マイグレーション（page_guest_shell）を適用してください。",
      );
    }
    throw toError(error, "ページの下タブナビ保存に失敗しました");
  }

  return next;
}

export async function clearPageGuestShellOverride(pageId: string): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) throw new Error("Supabase設定が未完了です");

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) throw new Error("ページの更新対象が見つかりません");

  const { error } = await supabase
    .from("pages")
    .update({ guest_shell: null })
    .eq("id", pageId)
    .eq("hotel_id", hotelId);

  if (error) {
    throw toError(error, "下タブナビの継承設定に戻せませんでした");
  }
}

export async function updateCurrentHotelGuestShell(config: GuestShellConfig): Promise<GuestShellConfig> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) throw new Error("Supabase設定が未完了です");

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) throw new Error("施設情報の更新対象が見つかりません");

  const next = parseGuestShellConfig(config);
  const { error } = await supabase
    .from("hotels")
    .update({ guest_shell: next })
    .eq("id", hotelId);

  if (error) {
    const message = typeof error === "object" && error && "message" in error
      ? String((error as { message?: unknown }).message)
      : "";
    if (message.includes("guest_shell") && message.includes("schema cache")) {
      throw new Error(
        "データベースに guest_shell 列がまだありません。管理者が Supabase マイグレーション（hotel_guest_shell）を適用してください。",
      );
    }
    throw toError(error, "ゲストナビ設定の更新に失敗しました");
  }

  await appendAuditLog({
    hotelId,
    action: "hotel.updated",
    message: next.enabled ? "ゲストナビを更新しました" : "ゲストナビをOFFにしました",
    targetType: "hotel",
    targetId: hotelId,
    metadata: {
      guest_shell_enabled: next.enabled,
      guest_shell_nav_style: next.navStyle,
      tab_count: next.tabs.length,
    },
  });

  return next;
}

export async function updateCurrentHotelName(name: string): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return;
  }

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    throw new Error("施設情報の更新対象が見つかりません");
  }

  const next = name.trim();
  if (!next) {
    throw new Error("施設名を入力してください");
  }

  const { error } = await supabase
    .from("hotels")
    .update({ name: next })
    .eq("id", hotelId);

  if (error) {
    throw toError(error, "施設名の更新に失敗しました");
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<string | null>("infomii:hotel-name-updated", { detail: next }),
    );
  }

  await appendAuditLog({
    hotelId,
    action: "hotel.updated",
    message: `施設名を更新しました（${next}）`,
    targetType: "hotel",
    targetId: hotelId,
    metadata: { name: next },
  });
}

export async function listInformations(): Promise<Information[]> {
  const supabase = getBrowserSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("informations")
      .select("id,title,body,images,content_blocks,theme,status,publish_at,unpublish_at,slug,updated_at")
      .order("updated_at", { ascending: false });

    if (error) {
      throw toError(error, "一覧取得に失敗しました");
    }

    return (data ?? []).map((row) => mapRow(row as SupabaseInformationRow));
  }

  return getLocalData().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getDashboardBootstrapData(): Promise<DashboardBootstrapData> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return {
      hotelName: "Infomii",
      subscription: null,
      informations: [],
      publishedPageCount: 0,
    };
  }

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return {
      hotelName: "Infomii",
      subscription: null,
      informations: [],
      publishedPageCount: 0,
    };
  }

  const [hotelRes, subResInitial, infoRes, pagesRes] = await Promise.all([
    supabase.from("hotels").select("name").eq("id", hotelId).maybeSingle(),
    supabase
      .from("subscriptions")
      .select(
        "id,plan,status,max_published_pages,cancel_at_period_end,cancel_at,current_period_end,stripe_customer_id,stripe_price_id,billing_provider,apple_original_transaction_id,apple_product_id,updated_at"
      )
      .eq("hotel_id", hotelId)
      .order("updated_at", { ascending: false })
      .limit(1),
    supabase
      .from("informations")
      .select("id,title,body,images,content_blocks,theme,status,publish_at,unpublish_at,slug,updated_at")
      .eq("hotel_id", hotelId)
      .order("updated_at", { ascending: false }),
    supabase.from("pages").select("slug").eq("hotel_id", hotelId),
  ]);
  let subRows = subResInitial.data;
  let subError = subResInitial.error;
  const subErrorMessage = (subError as { message?: string } | null)?.message ?? "";
  const subErrorCode = (subError as { code?: string } | null)?.code ?? "";
  const bootstrapMissingCancelColumns =
    (subErrorCode === "42703" || subErrorCode === "PGRST204" || /schema cache/i.test(subErrorMessage)) &&
    (/cancel_at_period_end/i.test(subErrorMessage) || /cancel_at/i.test(subErrorMessage));
  if (bootstrapMissingCancelColumns) {
    const fallback = await supabase
      .from("subscriptions")
      .select("id,plan,status,max_published_pages,current_period_end,stripe_customer_id,updated_at")
      .eq("hotel_id", hotelId)
      .order("updated_at", { ascending: false })
      .limit(1);
    subRows = fallback.data
      ? fallback.data.map((row) => ({
          ...row,
          cancel_at_period_end: false,
          cancel_at: null,
          billing_provider: null,
          apple_original_transaction_id: null,
          apple_product_id: null,
          stripe_price_id: null,
        }))
      : null;
    subError = fallback.error;
  }

  if (hotelRes.error) {
    throw toError(hotelRes.error, "施設名の取得に失敗しました");
  }
  if (subError) {
    throw toError(subError, "プラン情報の取得に失敗しました");
  }
  if (infoRes.error) {
    throw toError(infoRes.error, "一覧取得に失敗しました");
  }
  if (pagesRes.error) {
    throw toError(pagesRes.error, "ページ一覧の取得に失敗しました");
  }

  const latestSub = subRows?.[0] ?? null;
  const subscription = latestSub
    ? {
      id: latestSub.id,
      plan: resolvePlanTierFromSubscription(latestSub.plan),
      status: latestSub.status,
      maxPublishedPages: normalizeMaxPublishedPages(
        resolvePlanTierFromSubscription(latestSub.plan),
        latestSub.max_published_pages,
      ),
      cancelAtPeriodEnd: Boolean((latestSub as { cancel_at_period_end?: boolean | null }).cancel_at_period_end),
      cancelAt: (latestSub as { cancel_at?: string | null }).cancel_at ?? null,
      currentPeriodEnd: latestSub.current_period_end,
      hasStripeCustomer: Boolean(latestSub.stripe_customer_id),
      billingProvider:
        (latestSub as { billing_provider?: BillingProvider | null }).billing_provider ?? null,
      hasAppleSubscription:
        Boolean((latestSub as { apple_original_transaction_id?: string | null }).apple_original_transaction_id) ||
        (latestSub as { billing_provider?: BillingProvider | null }).billing_provider === "apple",
      billingInterval: inferSubscriptionBillingInterval({
        appleProductId: (latestSub as { apple_product_id?: string | null }).apple_product_id ?? null,
        stripePriceId: (latestSub as { stripe_price_id?: string | null }).stripe_price_id ?? null,
      }),
      updatedAt: latestSub.updated_at,
    }
    : null;

  const overrideEnabled = await isDevBusinessOverrideActiveForCurrentUser();
  const normalizedSubscription = subscription && overrideEnabled
    ? applyDevBusinessOverrideToSubscription(subscription)
    : subscription ?? (overrideEnabled ? createDevBusinessOverrideSubscriptionFallback() : null);

  const existingPageSlugs = new Set((pagesRes.data ?? []).map((row) => (row as { slug: string }).slug));

  /** deletePage は `pages` を削除するが `informations` 行は残るため、一覧では pages に slug が残るものだけを表示する */
  const informations = (infoRes.data ?? [])
    .map((row) => mapRow(row as SupabaseInformationRow))
    .filter((info) => existingPageSlugs.has(info.slug));

  const publishedPageCount = informations.filter((info) => info.status === "published").length;

  return {
    hotelName: hotelRes.data?.name ?? "Infomii",
    subscription: normalizedSubscription,
    informations,
    publishedPageCount,
  };
}

export async function getCurrentHotelPublishedCount(): Promise<number> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return 0;
  }

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return 0;
  }

  const { count, error } = await supabase
    .from("informations")
    .select("id", { count: "exact", head: true })
    .eq("hotel_id", hotelId)
    .eq("status", "published");

  if (error) {
    throw toError(error, "公開件数の取得に失敗しました");
  }

  return count ?? 0;
}

export type HotelPageLink = {
  id: string;
  title: string;
  slug: string;
  status: InformationStatus;
};

export type HotelNodeMapInfo = {
  id: string;
  title: string;
  slug: string;
  nodeMap?: InformationTheme["nodeMap"];
};

export async function listCurrentHotelPageLinks(): Promise<HotelPageLink[]> {
  const supabase = getBrowserSupabaseClient();
  if (supabase) {
    const hotelId = await ensureUserHotelScope();
    if (!hotelId) {
      return [];
    }
    const { data, error } = await supabase
      .from("informations")
      .select("id,title,slug,status")
      .eq("hotel_id", hotelId)
      .order("updated_at", { ascending: false });
    if (error) {
      throw toError(error, "ページ一覧の取得に失敗しました");
    }
    return (data ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      status: row.status as InformationStatus,
    }));
  }
  return getLocalData().map((row) => ({
    id: row.id,
    title: row.title,
    slug: row.slug,
    status: row.status,
  }));
}

export async function listCurrentHotelNodeMapInfos(): Promise<HotelNodeMapInfo[]> {
  const supabase = getBrowserSupabaseClient();
  if (supabase) {
    const hotelId = await ensureUserHotelScope();
    if (!hotelId) {
      return [];
    }
    const { data, error } = await supabase
      .from("informations")
      .select("id,title,slug,theme")
      .eq("hotel_id", hotelId)
      .order("updated_at", { ascending: false });
    if (error) {
      throw toError(error, "ノードマップ情報の取得に失敗しました");
    }
    return (data ?? []).map((row) => {
      const mapped = normalizeTheme((row as { theme?: unknown }).theme);
      return {
        id: (row as { id: string }).id,
        title: (row as { title: string }).title,
        slug: (row as { slug: string }).slug,
        nodeMap: mapped.nodeMap,
      };
    });
  }
  return getLocalData().map((row) => ({
    id: row.id,
    title: row.title,
    slug: row.slug,
    nodeMap: normalizeTheme(row.theme).nodeMap,
  }));
}

export async function getInformation(id: string): Promise<Information | null> {
  const supabase = getBrowserSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("informations")
      .select("id,title,body,images,content_blocks,theme,status,publish_at,unpublish_at,slug,updated_at")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw toError(error, "詳細取得に失敗しました");
    }

    return data ? mapRow(data as SupabaseInformationRow) : null;
  }

  const found = getLocalData().find((item) => item.id === id);
  return found ?? null;
}

export async function getInformationBySlug(slug: string): Promise<Information | null> {
  const normalizedSlug = slug.trim();
  if (!normalizedSlug) return null;
  const supabase = getBrowserSupabaseClient();
  if (supabase) {
    const hotelId = await ensureUserHotelScope();
    if (!hotelId) return null;
    const { data, error } = await supabase
      .from("informations")
      .select("id,title,body,images,content_blocks,theme,status,publish_at,unpublish_at,slug,updated_at")
      .eq("hotel_id", hotelId)
      .eq("slug", normalizedSlug)
      .maybeSingle();
    if (error || !data) return null;
    return mapRow(data as SupabaseInformationRow);
  }
  return getLocalData().find((item) => item.slug === normalizedSlug) ?? null;
}

export async function setInformationStatusBySlug(
  slug: string,
  status: InformationStatus
): Promise<InformationStatus> {
  let info = await getInformationBySlug(slug);
  if (!info) {
    const supabase = getBrowserSupabaseClient();
    const hotelId = await ensureUserHotelScope();
    if (!supabase || !hotelId) {
      throw new Error("公開状態を変更する対象ページが見つかりません");
    }
    const { data: page, error: pageError } = await supabase
      .from("pages")
      .select("title,slug")
      .eq("hotel_id", hotelId)
      .eq("slug", slug)
      .maybeSingle();
    if (pageError || !page) {
      throw new Error("公開状態を変更する対象ページが見つかりません");
    }
    const { error: insertError } = await supabase.from("informations").insert({
      hotel_id: hotelId,
      title: page.title ?? "",
      body: "",
      images: [],
      content_blocks: [],
      theme: {},
      status: "draft",
      publish_at: null,
      unpublish_at: null,
      slug: page.slug,
    });
    if (insertError) {
      throw toError(insertError, "公開状態の初期化に失敗しました");
    }
    info = await getInformationBySlug(slug);
    if (!info) {
      throw new Error("公開状態を変更する対象ページが見つかりません");
    }
  }
  const now = new Date().toISOString();
  await updateInformation(info.id, {
    status,
    publishAt: status === "published" ? now : null,
    unpublishAt: status === "draft" ? now : null,
  });
  if (status === "published" && typeof window !== "undefined") {
    // Search notification is best-effort and must not delay or fail publishing.
    void fetch("/api/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
      keepalive: true,
    }).catch(() => undefined);
  }
  return status;
}

export async function createInformationFromTemplate(
  templateIndex = 0,
): Promise<string> {
  const template = starterTemplates[templateIndex] ?? starterTemplates[0];
  const supabase = getBrowserSupabaseClient();
  const blocks = applyTemplateInitialDefaults(resolveTemplateBlocks(template));

  if (supabase) {
    const hotelId = await ensureUserHotelScope();
    if (!hotelId) {
      throw new Error("ログインユーザーの所属施設を取得できませんでした");
    }

    const { data, error } = await supabase
      .from("informations")
      .insert({
        hotel_id: hotelId,
        title: template.title,
        body: blocksToBody(blocks),
        images: blocksToImages(blocks),
        content_blocks: blocks,
        theme: {},
        status: "draft",
        publish_at: null,
        unpublish_at: null,
        slug: createSlug(template.title),
      })
      .select("id")
      .single();

    if (error) {
      throw toError(error, "新規作成に失敗しました");
    }

    await appendAuditLog({
      hotelId,
      action: "information.created",
      message: `インフォメーションを新規作成しました（${template.title}）`,
      targetType: "information",
      targetId: data.id,
      metadata: { templateTitle: template.title },
    });
    await appendAuditLog({
      hotelId,
      action: "template.selected",
      message: `テンプレートを選択しました（${template.title}）`,
      targetType: "template",
      targetId: data.id,
      metadata: { templateTitle: template.title, templateIndex },
    });

    return data.id;
  }

  const items = getLocalData();
  const now = new Date().toISOString();
  const next = {
    id: `local-${crypto.randomUUID()}`,
    title: template.title,
    body: blocksToBody(blocks),
    images: blocksToImages(blocks),
    contentBlocks: blocks,
    theme: {},
    status: "draft" as InformationStatus,
    publishAt: null,
    unpublishAt: null,
    slug: createSlug(template.title),
    updatedAt: now,
  };

  items.unshift(next);
  setLocalData(items);
  return next.id;
}

export async function createBlankInformation(
  title = "新規インフォメーション",
): Promise<string> {
  const nextTitle = title.trim() || "新規インフォメーション";
  const supabase = getBrowserSupabaseClient();
  const blocks = normalizeBlocks([], "");

  if (supabase) {
    const hotelId = await ensureUserHotelScope();
    if (!hotelId) {
      throw new Error("ログインユーザーの所属施設を取得できませんでした");
    }

    const { data, error } = await supabase
      .from("informations")
      .insert({
        hotel_id: hotelId,
        title: nextTitle,
        body: blocksToBody(blocks),
        images: blocksToImages(blocks),
        content_blocks: blocks,
        theme: {},
        status: "draft",
        publish_at: null,
        unpublish_at: null,
        slug: createSlug(nextTitle),
      })
      .select("id")
      .single();

    if (error) {
      throw toError(error, "新規作成に失敗しました");
    }

    await appendAuditLog({
      hotelId,
      action: "information.created",
      message: "インフォメーションを白紙で新規作成しました",
      targetType: "information",
      targetId: data.id,
      metadata: { source: "blank" },
    });

    return data.id;
  }

  const items = getLocalData();
  const now = new Date().toISOString();
  const next = {
    id: `local-${crypto.randomUUID()}`,
    title: nextTitle,
    body: blocksToBody(blocks),
    images: blocksToImages(blocks),
    contentBlocks: blocks,
    theme: {},
    status: "draft" as InformationStatus,
    publishAt: null,
    unpublishAt: null,
    slug: createSlug(nextTitle),
    updatedAt: now,
  };

  items.unshift(next);
  setLocalData(items);
  return next.id;
}

/**
 * Template generation: creates multiple pages from a template object.
 * Each template page becomes one Information with predefined blocks.
 * Use this with built-in templates (by id) or with templates loaded from JSON.
 */
export async function createPagesFromTemplate(
  template: MultiPageTemplate
): Promise<string[]> {
  const ids: string[] = [];
  for (const page of template.pages) {
    const id = await createBlankInformation(page.title);
    const contentBlocks = templatePageToInformationBlocks(page);
    await updateInformation(id, {
      contentBlocks,
      body: blocksToBody(contentBlocks),
      images: blocksToImages(contentBlocks),
    });
    ids.push(id);
  }
  return ids;
}

/** Creates pages from a built-in template by id (e.g. "hotel-basic"). */
export async function createPagesFromMultiPageTemplate(
  templateId: MultiPageTemplateId
): Promise<string[]> {
  const template = getMultiPageTemplate(templateId);
  if (!template) {
    throw new Error("テンプレートが見つかりません");
  }
  return createPagesFromTemplate(template);
}

export async function updateInformation(
  id: string,
  patch: Partial<
    Pick<
      Information,
      | "title"
      | "body"
      | "images"
      | "contentBlocks"
      | "theme"
      | "status"
      | "publishAt"
      | "unpublishAt"
      | "slug"
    >
  >,
): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (supabase) {
    let current:
      | {
        status: InformationStatus;
        hotel_id: string | null;
        title: string;
      }
      | null = null;

    if (patch.status !== undefined) {
      const { data: currentData, error: currentError } = await supabase
        .from("informations")
        .select("status,hotel_id,title")
        .eq("id", id)
        .maybeSingle();

      if (currentError) {
        throw toError(currentError, "公開状態の確認に失敗しました");
      }

      if (!currentData) {
        throw new Error("対象インフォメーションが見つかりません");
      }

      current = currentData as {
        status: InformationStatus;
        hotel_id: string | null;
        title: string;
      };
    }

    if (patch.status === "published") {
      if (!current) {
        throw new Error("対象インフォメーションが見つかりません");
      }

      if (current.status !== "published") {
        const overrideEnabled = await isDevBusinessOverrideActiveForCurrentUser();
        if (!current.hotel_id) {
          throw new Error("施設情報が紐づいていないため公開できません");
        }

        const { data: sub, error: subError } = await supabase
          .from("subscriptions")
          .select("max_published_pages,status,plan")
          .eq("hotel_id", current.hotel_id)
          .maybeSingle();

        if (subError) {
          throw toError(subError, "プラン情報の確認に失敗しました");
        }
        if (!sub && !overrideEnabled) {
          throw new Error("サブスクリプション情報が見つかりません");
        }
        if (!overrideEnabled && sub && sub.status !== "active" && sub.status !== "trialing") {
          throw new Error("現在の契約ステータスでは公開できません");
        }

        const { count, error: countError } = await supabase
          .from("informations")
          .select("id", { count: "exact", head: true })
          .eq("hotel_id", current.hotel_id)
          .eq("status", "published");

        if (countError) {
          throw toError(countError, "公開件数の確認に失敗しました");
        }

        const publishedCount = count ?? 0;
        const publishLimit = sub
          ? resolveEffectivePageLimit({
              plan: sub.plan as SubscriptionPlan,
              storedMax: sub.max_published_pages,
              existingCount: publishedCount,
            })
          : 0;
        if (!overrideEnabled && sub && publishedCount >= publishLimit) {
          throw new Error(formatPublishLimitError(sub.plan as SubscriptionPlan, publishLimit));
        }
      }
    }

    const { error } = await supabase
      .from("informations")
      .update({
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.body !== undefined ? { body: patch.body } : {}),
        ...(patch.images !== undefined ? { images: patch.images } : {}),
        ...(patch.contentBlocks !== undefined ? { content_blocks: patch.contentBlocks } : {}),
        ...(patch.theme !== undefined ? { theme: patch.theme } : {}),
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.publishAt !== undefined ? { publish_at: patch.publishAt } : {}),
        ...(patch.unpublishAt !== undefined ? { unpublish_at: patch.unpublishAt } : {}),
        ...(patch.slug !== undefined ? { slug: patch.slug } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      throw toError(error, "更新に失敗しました");
    }

    if (
      patch.status !== undefined &&
      current &&
      current.hotel_id &&
      patch.status !== current.status
    ) {
      await appendAuditLog({
        hotelId: current.hotel_id,
        action: patch.status === "published" ? "information.published" : "information.unpublished",
        message:
          patch.status === "published"
            ? `インフォメーションを公開しました（${current.title}）`
            : `インフォメーションを下書きに戻しました（${current.title}）`,
        targetType: "information",
        targetId: id,
        metadata: { previousStatus: current.status, nextStatus: patch.status },
      });
    }

    return;
  }

  const items = getLocalData();
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) {
    return;
  }

  items[index] = {
    ...items[index],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  setLocalData(items);
}

export async function deleteInformation(id: string): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (supabase) {
    const { data: current, error: currentError } = await supabase
      .from("informations")
      .select("id,title,hotel_id")
      .eq("id", id)
      .maybeSingle();

    if (currentError) {
      throw toError(currentError, "削除対象の確認に失敗しました");
    }
    if (!current) {
      throw new Error("対象インフォメーションが見つかりません");
    }

    const { error } = await supabase.from("informations").delete().eq("id", id);
    if (error) {
      throw toError(error, "削除に失敗しました");
    }

    if (current.hotel_id) {
      await appendAuditLog({
        hotelId: current.hotel_id,
        action: "information.deleted",
        message: `インフォメーションを削除しました（${current.title}）`,
        targetType: "information",
        targetId: id,
        metadata: { title: current.title },
      });
    }

    return;
  }

  const items = getLocalData();
  const nextItems = items.filter((item) => item.id !== id);
  setLocalData(nextItems);
}

export function buildPublicUrl(slug: string): string {
  if (typeof window === "undefined") {
    return `/p/${slug}`;
  }
  return `${window.location.origin}/p/${slug}`;
}

/** Classic /p page QR entry — `/go/` is never in AASA (avoids opening Infomii app). */
export function buildPublicQrUrl(slug: string): string {
  if (typeof window === "undefined") {
    return `/go/${slug}?src=qr`;
  }
  return `${window.location.origin}/go/${slug}?src=qr`;
}

/** Public URL for card-based guest pages.
 * Use `/qr/[slug]` (not `/v/`) so iOS Camera / Universal Links open the web page
 * instead of the Infomii app (legacy AASA may still claim `/v/*` on devices).
 */
export function buildPublicUrlV(slug: string): string {
  if (typeof window === "undefined") return `/qr/${slug}`;
  return `${window.location.origin}/qr/${slug}`;
}

/** Guest-facing URL for a page row. Stamp cards use `/s/p/`, guides use `/qr/`. */
export function buildPagePublicUrl(slug: string, kind?: "guide" | "stamp"): string {
  if (kind === "stamp") {
    const path = `/s/p/${encodeURIComponent(slug)}`;
    if (typeof window === "undefined") return path;
    return `${window.location.origin}${path}`;
  }
  return buildPublicUrlV(slug);
}

/** Same as buildPublicUrlV — kept for call sites that want an explicit QR URL. */
export function buildPublicQrUrlV(slug: string): string {
  return buildPublicUrlV(slug);
}

export async function getCurrentHotelViewMetrics(): Promise<HotelViewMetrics> {
  const empty: HotelViewMetrics = {
    totalViews7d: 0,
    qrViews7d: 0,
    totalViewsToday: 0,
    qrViewsToday: 0,
    topPages: [],
    pageStats: [],
  };

  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return empty;
  }

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return empty;
  }

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 7);

  const [
    { data: views7d, error: views7dError },
    { data: viewsToday, error: viewsTodayError },
    { data: infos, error: infosError },
    { data: pageSlugRows, error: pagesError },
  ] = await Promise.all([
    supabase
      .from("information_views")
      .select("information_id,source,created_at")
      .eq("hotel_id", hotelId)
      .gte("created_at", sevenDaysAgo.toISOString()),
    supabase
      .from("information_views")
      .select("source", { count: "exact" })
      .eq("hotel_id", hotelId)
      .gte("created_at", startOfToday.toISOString()),
    supabase.from("informations").select("id,title,slug").eq("hotel_id", hotelId),
    supabase.from("pages").select("slug,title").eq("hotel_id", hotelId),
  ]);

  if (views7dError) {
    throw toError(views7dError, "閲覧データの取得に失敗しました");
  }
  if (viewsTodayError) {
    throw toError(viewsTodayError, "本日の閲覧データの取得に失敗しました");
  }
  if (infosError) {
    throw toError(infosError, "ページ情報の取得に失敗しました");
  }
  if (pagesError) {
    throw toError(pagesError, "ページ一覧の取得に失敗しました");
  }

  /** pages.title を最新の表示名ソースとして扱い、slug で informations と突合する。 */
  const pageRows = (pageSlugRows ?? []) as Array<{ slug: string; title: string | null }>;
  const activeSlugs = new Set(pageRows.map((row) => row.slug));
  const pageTitleBySlug = new Map(
    pageRows.map((row) => [row.slug, String(row.title ?? "").trim()] as const)
  );
  const infosForStats = (infos ?? []).filter((row) => activeSlugs.has(row.slug));

  const rows = views7d ?? [];

  const totalViews7d = rows.length;
  let qrViews7d = 0;
  const totalViewsToday = (viewsToday ?? []).length;
  let qrViewsToday = 0;
  const aggregate = new Map<string, { views: number; qrViews: number }>();

  for (const row of rows) {
    if (row.source === "qr") {
      qrViews7d += 1;
    }

    const item = aggregate.get(row.information_id) ?? { views: 0, qrViews: 0 };
    item.views += 1;
    if (row.source === "qr") {
      item.qrViews += 1;
    }
    aggregate.set(row.information_id, item);
  }

  for (const row of viewsToday ?? []) {
    if (row.source === "qr") {
      qrViewsToday += 1;
    }
  }

  const allPageStats = infosForStats
    .map((row) => {
      const agg = aggregate.get(row.id) ?? { views: 0, qrViews: 0 };
      const latestPageTitle = pageTitleBySlug.get(row.slug) ?? "";
      return {
        informationId: row.id,
        title: latestPageTitle || row.title || "無題ページ",
        views: agg.views,
        qrViews: agg.qrViews,
      };
    })
    .sort((a, b) => b.views - a.views);

  const topPages = allPageStats.slice(0, 5);

  return {
    totalViews7d,
    qrViews7d,
    totalViewsToday,
    qrViewsToday,
    topPages,
    pageStats: allPageStats,
  };
}

export type QrScanDayBucket = {
  /** ISO date yyyy-mm-dd */
  date: string;
  count: number;
};

/**
 * QR source only, last 7 days, one bucket per day (JST-aligned by UTC date from created_at).
 */
export async function getQrScansLast7Days(): Promise<QrScanDayBucket[]> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return buildEmptyLast7Days();
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return buildEmptyLast7Days();
  }
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 7);

  const { data, error } = await supabase
    .from("information_views")
    .select("created_at")
    .eq("hotel_id", hotelId)
    .eq("source", "qr")
    .gte("created_at", sevenDaysAgo.toISOString());

  if (error) {
    throw toError(error, "QRスキャン推移の取得に失敗しました");
  }

  const buckets = new Map<string, number>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    buckets.set(key, 0);
  }
  for (const row of data ?? []) {
    const key = (row.created_at as string).slice(0, 10);
    if (buckets.has(key)) {
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
  }
  return Array.from(buckets.entries()).map(([date, count]) => ({ date, count }));
}

function buildEmptyLast7Days(): QrScanDayBucket[] {
  const out: QrScanDayBucket[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    out.push({ date: d.toISOString().slice(0, 10), count: 0 });
  }
  return out;
}

export function qrCodeImageUrl(dataUrl: string, size = 280): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(dataUrl)}`;
}

export type PageViewAnalytics = {
  totalViews: number;
  byCountry: Array<{ country: string; count: number }>;
  byLanguage: Array<{ language: string; count: number }>;
  byDay: Array<{ date: string; count: number }>;
};

/**
 * Page view analytics for current hotel's pages.
 * - totalViews / byCountry / byLanguage: last 30 days
 * - byDay: last 90 days (for selectable 7/30/60/90 day chart)
 */
export async function getPageViewAnalytics(): Promise<PageViewAnalytics> {
  const empty: PageViewAnalytics = {
    totalViews: 0,
    byCountry: [],
    byLanguage: [],
    byDay: [],
  };
  const supabase = getBrowserSupabaseClient();
  if (!supabase) return empty;
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) return empty;

  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const ninetyDaysAgo = new Date(now);
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
  const thirtyDaysAgoMs = thirtyDaysAgo.getTime();

  const { data: infoRows, error: infoError } = await supabase
    .from("informations")
    .select("id")
    .eq("hotel_id", hotelId);
  if (infoError || !infoRows?.length) return empty;
  const pageIds = infoRows.map((r) => r.id);

  const { data: views, error } = await supabase
    .from("page_views")
    .select("country, language, viewed_at, device")
    .in("page_id", pageIds)
    .gte("viewed_at", ninetyDaysAgo.toISOString());
  if (error) throw toError(error, "ページビュー分析の取得に失敗しました");

  const rows = views ?? [];
  const rowsLast30 = rows.filter((r) => {
    const viewedAt = new Date(String(r.viewed_at)).getTime();
    return Number.isFinite(viewedAt) && viewedAt >= thirtyDaysAgoMs;
  });
  const totalViews = rowsLast30.length;
  const countryCount = new Map<string, number>();
  const languageCount = new Map<string, number>();
  const dayCount = new Map<string, number>();
  for (const r of rowsLast30) {
    const c = (r.country as string) || "不明";
    countryCount.set(c, (countryCount.get(c) ?? 0) + 1);
    const lang = (r.language as string) || "不明";
    languageCount.set(lang, (languageCount.get(lang) ?? 0) + 1);
  }
  for (const r of rows) {
    const dateKey = (r.viewed_at as string).slice(0, 10);
    dayCount.set(dateKey, (dayCount.get(dateKey) ?? 0) + 1);
  }

  const byCountry = Array.from(countryCount.entries())
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count);
  const byLanguage = Array.from(languageCount.entries())
    .map(([language, count]) => ({ language, count }))
    .sort((a, b) => b.count - a.count);
  const sortedDays = Array.from(dayCount.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  const byDay = sortedDays.map(([date, count]) => ({ date, count }));

  return { totalViews, byCountry, byLanguage, byDay };
}

export async function listCurrentHotelAuditLogs(limit = 20): Promise<HotelAuditLog[]> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return [];
  }

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return [];
  }

  const { data, error } = await supabase
    .from("audit_logs")
    .select("id,action,message,target_type,target_id,actor_user_id,created_at")
    .eq("hotel_id", hotelId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw toError(error, "監査ログの取得に失敗しました");
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    action: row.action,
    message: row.message,
    targetType: row.target_type,
    targetId: row.target_id,
    actorUserId: row.actor_user_id,
    createdAt: row.created_at,
  }));
}

function makeInviteCode(length = 8): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < length; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function createHotelInvite(role: "admin" | "editor" | "viewer" = "editor"): Promise<HotelInvite> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase設定が未完了です");
  }
  const sub = await getCurrentHotelSubscription();
  if (sub?.plan !== "business") {
    throw new Error("チーム招待はBusinessプランでご利用いただけます");
  }
  const hotelRole = await getCurrentUserHotelRole();
  if (hotelRole !== "owner" && hotelRole !== "admin") {
    throw new Error("招待コードの発行はオーナーまたは管理者のみ可能です");
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    throw new Error("施設情報が見つかりません");
  }
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    throw new Error("ユーザー情報の取得に失敗しました");
  }

  const code = makeInviteCode(8);
  const { data, error } = await supabase
    .from("hotel_invites")
    .insert({
      hotel_id: hotelId,
      code,
      created_by_user_id: user.id,
      is_active: true,
      role,
    })
    .select("id,code,role,is_active,consumed_at,created_at")
    .single();

  if (error || !data) {
    throw toError(error, "招待コードの発行に失敗しました");
  }

  await appendAuditLog({
    hotelId,
    action: "invite.created",
    message: `スタッフ招待コードを発行しました（${data.code}）`,
    targetType: "invite",
    targetId: data.id,
    metadata: { inviteCode: data.code },
  });

  return {
    id: data.id,
    code: data.code,
    role: (data.role === "viewer" ? "viewer" : data.role === "admin" ? "admin" : "editor") as
      | "admin"
      | "editor"
      | "viewer",
    isActive: data.is_active,
    consumedAt: data.consumed_at,
    createdAt: data.created_at,
  };
}

export async function listCurrentHotelInvites(limit = 20): Promise<HotelInvite[]> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return [];
  }
  const sub = await getCurrentHotelSubscription().catch(() => null);
  if (sub?.plan !== "business") {
    return [];
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return [];
  }

  const { data, error } = await supabase
    .from("hotel_invites")
    .select("id,code,role,is_active,consumed_at,created_at")
    .eq("hotel_id", hotelId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw toError(error, "招待コード一覧の取得に失敗しました");
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    code: row.code,
    role: (row.role === "viewer" ? "viewer" : row.role === "admin" ? "admin" : "editor") as
      | "admin"
      | "editor"
      | "viewer",
    isActive: row.is_active,
    consumedAt: row.consumed_at,
    createdAt: row.created_at,
  }));
}

export async function revokeHotelInvite(inviteId: string): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase設定が未完了です");
  }
  const sub = await getCurrentHotelSubscription();
  if (sub?.plan !== "business") {
    throw new Error("チーム招待はBusinessプランでご利用いただけます");
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    throw new Error("施設情報が見つかりません");
  }

  const { error } = await supabase
    .from("hotel_invites")
    .update({ is_active: false })
    .eq("id", inviteId)
    .eq("hotel_id", hotelId);

  if (error) {
    throw toError(error, "招待コードの無効化に失敗しました");
  }

  await appendAuditLog({
    hotelId,
    action: "invite.revoked",
    message: "スタッフ招待コードを無効化しました",
    targetType: "invite",
    targetId: inviteId,
  });
}

export async function getCurrentHotelInviteMetrics(): Promise<HotelInviteMetrics> {
  const invites = await listCurrentHotelInvites(100);
  const issued = invites.length;
  const redeemed = invites.filter((invite) => invite.consumedAt !== null).length;
  const active = invites.filter((invite) => invite.isActive).length;
  const now = Date.now();
  const pendingApproval = invites.filter((invite) => invite.isActive && !invite.consumedAt).length;
  const pendingOver24h = invites.filter((invite) => {
    if (!invite.isActive || invite.consumedAt) {
      return false;
    }
    const createdAt = new Date(invite.createdAt).getTime();
    if (!Number.isFinite(createdAt)) {
      return false;
    }
    return now - createdAt >= 24 * 60 * 60 * 1000;
  }).length;
  const redeemRate = issued > 0 ? Math.round((redeemed / issued) * 100) : 0;
  return {
    issued,
    redeemed,
    active,
    redeemRate,
    pendingApproval,
    pendingOver24h,
  };
}

export async function redeemHotelInvite(inputCode: string): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase設定が未完了です");
  }
  const code = inputCode.trim().toUpperCase();
  if (!code) {
    return;
  }
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    throw new Error("ユーザー情報の取得に失敗しました");
  }

  let safeHotelId: string | null = null;
  try {
    const redeemResult = await postAuthenticatedWorkspaceApi<{ hotel_id?: string }>(
      "/api/invite/redeem",
      { code },
    );
    safeHotelId = typeof redeemResult.hotel_id === "string" ? redeemResult.hotel_id : null;
  } catch (err) {
    throw toError(err, "招待コードの適用に失敗しました");
  }

  if (!safeHotelId) {
    return;
  }

  await appendAuditLog({
    hotelId: safeHotelId,
    action: "invite.accepted",
    message: `招待コードで施設に参加しました（${code}）`,
    targetType: "invite",
    targetId: code,
    metadata: { inviteCode: code },
  });
}

export async function requestPublishApprovalBySlug(slug: string): Promise<PublishApprovalRequest> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) throw new Error("Supabase設定が未完了です");
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) throw new Error("施設情報が見つかりません");
  const role = await getCurrentUserHotelRole();
  if (role !== "editor") throw new Error("公開申請は編集担当（editor）のみ実行できます");
  const sub = await getCurrentHotelSubscription();
  if (sub?.plan !== "business") throw new Error("公開申請フローはBusinessプランでご利用いただけます");

  const { data: info, error: infoError } = await supabase
    .from("informations")
    .select("id,title")
    .eq("hotel_id", hotelId)
    .eq("slug", slug)
    .maybeSingle();
  if (infoError || !info) throw new Error("公開対象ページが見つかりません");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("認証が必要です");

  const { data, error } = await supabase
    .from("publish_approval_requests")
    .insert({
      information_id: info.id,
      hotel_id: hotelId,
      requested_by_user_id: user.id,
      status: "pending",
    })
    .select("id,information_id,hotel_id,requested_by_user_id,status,requested_at,reviewed_by_user_id,reviewed_at,review_comment")
    .single();
  if (error || !data) throw toError(error, "公開申請の作成に失敗しました");

  await appendAuditLog({
    hotelId,
    action: "information.publish_requested",
    message: `公開申請を作成しました（${info.title}）`,
    targetType: "information",
    targetId: info.id,
  });
  return {
    id: data.id,
    informationId: data.information_id,
    hotelId: data.hotel_id,
    requestedByUserId: data.requested_by_user_id,
    status: data.status as "pending" | "approved" | "rejected",
    requestedAt: data.requested_at,
    reviewedByUserId: data.reviewed_by_user_id,
    reviewedAt: data.reviewed_at,
    reviewComment: data.review_comment,
  };
}

export async function getPendingPublishApprovalBySlug(slug: string): Promise<PublishApprovalRequest | null> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) return null;
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) return null;
  const { data: info } = await supabase
    .from("informations")
    .select("id")
    .eq("hotel_id", hotelId)
    .eq("slug", slug)
    .maybeSingle();
  if (!info?.id) return null;
  const { data, error } = await supabase
    .from("publish_approval_requests")
    .select("id,information_id,hotel_id,requested_by_user_id,status,requested_at,reviewed_by_user_id,reviewed_at,review_comment")
    .eq("hotel_id", hotelId)
    .eq("information_id", info.id)
    .eq("status", "pending")
    .order("requested_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  return {
    id: data.id,
    informationId: data.information_id,
    hotelId: data.hotel_id,
    requestedByUserId: data.requested_by_user_id,
    status: data.status as "pending" | "approved" | "rejected",
    requestedAt: data.requested_at,
    reviewedByUserId: data.reviewed_by_user_id,
    reviewedAt: data.reviewed_at,
    reviewComment: data.review_comment,
  };
}

export async function approvePublishApprovalBySlug(slug: string): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) throw new Error("Supabase設定が未完了です");
  const role = await getCurrentUserHotelRole();
  if (role !== "owner" && role !== "admin") {
    throw new Error("公開承認はオーナー/管理者のみ実行できます");
  }
  const pending = await getPendingPublishApprovalBySlug(slug);
  if (!pending) throw new Error("承認待ちの公開申請がありません");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("認証が必要です");
  await setInformationStatusBySlug(slug, "published");
  const { error } = await supabase
    .from("publish_approval_requests")
    .update({
      status: "approved",
      reviewed_by_user_id: user.id,
      reviewed_at: new Date().toISOString(),
      review_comment: "approved_and_published",
    })
    .eq("id", pending.id);
  if (error) throw toError(error, "公開申請の承認記録に失敗しました");
}

type CheckoutSessionOptions = {
  successPath?: string;
  cancelPath?: string;
  plan?: "pro" | "business";
  interval?: "monthly" | "yearly";
};

export type OpsHealthSnapshot = {
  checkedAt: string;
  env: {
    supabasePublic: boolean;
    supabaseService: boolean;
    stripeSecret: boolean;
    stripePrice: boolean;
    stripeWebhook: boolean;
  };
  stripe: {
    ok: boolean;
    message: string;
  };
  membership: {
    ok: boolean;
    hotelId: string | null;
  };
  billing: {
    ok: boolean;
    plan: string | null;
    status: string | null;
    hasStripeCustomer: boolean;
    lastSyncAt: string | null;
    webhookLastReceivedAt: string | null;
    funnel7d: {
      upgradeClicks: number;
      checkoutSessions: number;
      completedCheckouts: number;
      checkoutResumeClicks: number;
      clickToCheckoutRate: number;
      checkoutToPaidRate: number;
      resumeClickRate: number;
    };
    message: string;
  };
  onboarding: {
    totalPages: number;
    publishedPages: number;
    draftPages: number;
    firstPublishedReady: boolean;
  };
  week2Review: {
    kpi: {
      lpToSignupRate: number;
      publishCompletionRate: number;
      proConversionRate: number;
    };
    focus: {
      strong: string[];
      weak: string[];
    };
  };
  week3Review: {
    kpi: {
      lpToSignupRate: number;
      publishCompletionRate: number;
      proConversionRate: number;
    };
    focusTop2: string[];
    weak: string[];
  };
  execution: {
    avgMinutesToPublish: number;
    samples: number;
    lastPublishedAt: string | null;
  };
  dormancy: {
    latestUpdateAt: string | null;
    daysSinceLastUpdate: number | null;
    isDormant7d: boolean;
    stage: "healthy" | "notice3d" | "warning7d" | "critical14d";
    message: string;
  };
  performance7d: {
    lcpAvgMs: number;
    lcpP75Ms: number;
    loadAvgMs: number;
    loadP75Ms: number;
    clsAvg: number;
    clsP75: number;
    inpAvgMs: number;
    inpP75Ms: number;
    sampleCount: number;
    lastMeasuredAt: string | null;
    lcpByPage: Array<{
      path: string;
      lcpMs: number;
      loadMs: number;
      cls: number;
      inpMs: number;
      priorityScore: number;
      effort: "S" | "M" | "L";
      samples: number;
    }>;
    slowPages: Array<{
      path: string;
      lcpMs: number;
      loadMs: number;
      cls: number;
      inpMs: number;
      priorityScore: number;
      effort: "S" | "M" | "L";
      samples: number;
    }>;
  };
  restart7d: {
    clicks: number;
    publishes: number;
    completionRate: number;
    byPath: {
      template: number;
      draft: number;
      publish: number;
    };
    byFacility: {
      business: number;
      resort: number;
      spa: number;
    };
    byFacilityCompletionRate: {
      business: number;
      resort: number;
      spa: number;
    };
    retention7d: {
      eligible: number;
      retained: number;
      rate: number;
    };
    retention14d: {
      eligible: number;
      retained: number;
      rate: number;
    };
    byPathRetention: {
      template: { eligible: number; retained7d: number; rate7d: number; retained14d: number; rate14d: number };
      draft: { eligible: number; retained7d: number; rate7d: number; retained14d: number; rate14d: number };
      publish: { eligible: number; retained7d: number; rate7d: number; retained14d: number; rate14d: number };
    };
  };
  week4Review: {
    kpi: {
      lpToSignupRate: number;
      publishCompletionRate: number;
      proConversionRate: number;
      retentionRate: number;
    };
    standardize: string[];
    stopOrFix: string[];
  };
  week7Review: {
    kpi: {
      lpToSignupRate: number;
      firstPublishRate: number;
      proConversionRate: number;
      retention14dRate: number;
    };
    lpWinnerByIndustry: {
      business: "a" | "b" | "c" | "-";
      resort: "a" | "b" | "c" | "-";
      spa: "a" | "b" | "c" | "-";
    };
    templateToPublishMedianMinutes: number;
    templateToPublishMedianByIndustry: {
      business: number;
      resort: number;
      spa: number;
    };
    dormancyNoticeSent7d: {
      day3: number;
      day7: number;
      day14: number;
    };
  };
  week9Preview: {
    winnerOnlyMode: boolean;
    sectionCvr: {
      hero: number;
      sticky: number;
      bottom: number;
    };
    channelRecommendedVariant: {
      x: "a" | "b" | "c" | "-";
      instagram: "a" | "b" | "c" | "-";
      tiktok: "a" | "b" | "c" | "-";
      other: "a" | "b" | "c" | "-";
      unknown: "a" | "b" | "c" | "-";
    };
    restartDefaultPathByFacility: {
      business: "template" | "draft" | "publish";
      resort: "template" | "draft" | "publish";
      spa: "template" | "draft" | "publish";
    };
    dormancyReactionByChannel: {
      line: { read: number; noResponse: number };
      mail: { read: number; noResponse: number };
      dashboard: { read: number; noResponse: number };
    };
    templatePublishTrend4w: Array<{
      label: string;
      medianMinutes: number;
    }>;
  };
  week10Preview: {
    lpScrollHeatmap: {
      hero: number;
      sticky: number;
      bottom: number;
    };
    revisitPredictionScore: number;
    dormancyWinnerChannelByFacility: {
      business: "line" | "mail" | "dashboard";
      resort: "line" | "mail" | "dashboard";
      spa: "line" | "mail" | "dashboard";
    };
    dormancyReactionTrend4w: Array<{
      label: string;
      sent: number;
      reacted: number;
      rate: number;
    }>;
    proBlockerTopReasons: Array<{
      reason: string;
      count: number;
    }>;
    billingManagementCompletion7d: {
      started: number;
      completed: number;
      rate: number;
    };
    actionExecutionRate: number;
  };
  week11Preview: {
    onboardingCompletionByScale: {
      small: number;
      mid: number;
      large: number;
    };
    secondPublishShortcutReady: boolean;
    secondPublishMedianHours: number;
    ctaRateByDevice: {
      sp: number;
      pc: number;
      unknown: number;
    };
    caseSectionViewRate: number;
    optimizedDormancySendWindow: string;
    dormancyWinnerCopyVariant: "short" | "detail";
    retention7dByDormancyChannel: {
      line: number;
      mail: number;
      dashboard: number;
    };
    blockerImprovementTasks: string[];
    executedImprovementsCount: number;
    criticalAlertCount: number;
  };
  week12Preview: {
    ctaRateByDeviceSource: {
      sp: {
        x: number;
        instagram: number;
        tiktok: number;
        other: number;
        unknown: number;
      };
      pc: {
        x: number;
        instagram: number;
        tiktok: number;
        other: number;
        unknown: number;
      };
      unknown: {
        x: number;
        instagram: number;
        tiktok: number;
        other: number;
        unknown: number;
      };
    };
    casePriorityByIndustry: Array<{
      industry: "business" | "resort" | "spa";
      viewRate: number;
    }>;
    dormancyBestWindowByWeekday: Array<{
      weekday: string;
      window: string;
      readRate: number;
    }>;
    dormancyWinnerCopyByChannel: {
      line: "short" | "detail";
      mail: "short" | "detail";
      dashboard: "short" | "detail";
    };
    republishRateByDormancyChannel: {
      line: number;
      mail: number;
      dashboard: number;
    };
    proBlockerActionPlan: Array<{
      reason: string;
      action: string;
      priority: "high" | "medium" | "low";
    }>;
    billingDropoffByStep: {
      upgradeToCheckout: number;
      checkoutToPaid: number;
      paidToPortal: number;
    };
    recoveryShortcutMedianMinutes: number;
    weeklyOpsSavedHours: number;
    criticalAlertRoutes: {
      slack: boolean;
      mail: boolean;
      dashboard: boolean;
    };
    priorityCardOrder: string[];
    referralInflowRate: number;
  };
  week13Preview: {
    billingCompletionDaily7d: Array<{
      label: string;
      rate: number;
      started: number;
      completed: number;
    }>;
    republish14dByDormancyChannel: {
      line: number;
      mail: number;
      dashboard: number;
    };
    autoReminderIntervalHours: number;
    top3WeeklyActions: string[];
    webhookResendCheck: {
      needed: boolean;
      lastFailureAt: string | null;
      guide: string;
    };
    kpiReview: {
      lpToSignupRate: number;
      publishCompletionRate: number;
      proConversionRate: number;
      retention14dRate: number;
      referralRate: number;
    };
  };
  week14Preview: {
    ctaDropoffHeatmap: {
      hero: number;
      sticky: number;
      bottom: number;
    };
    lpSpeedTrend4w: Array<{
      label: string;
      lcpMs: number;
      loadMs: number;
    }>;
    wizardDropoffByReason: Array<{
      reason: string;
      count: number;
    }>;
    billingCompletionByWeekday: Array<{
      weekday: string;
      started: number;
      completed: number;
      rate: number;
    }>;
    checkoutAutoResendReady: boolean;
    rewardRecoveryMessage: string;
    retentionDownsideAlert: {
      needed: boolean;
      message: string;
    };
    recoveryPlaybook: string[];
    weeklyReportAudit: {
      sent7d: number;
      lastSentAt: string | null;
    };
    kpiReview: {
      lpToSignupRate: number;
      publishCompletionRate: number;
      proConversionRate: number;
      retention14dRate: number;
      referralRate: number;
      recoveryMinutes: number;
    };
  };
  week15Preview: {
    lpAnxietyReliefMessage: string;
    ctaFunnelByRefKeyword: Array<{
      ref: "lp-hero" | "lp-sticky" | "lp-bottom";
      keyword: "checkin" | "bath" | "breakfast" | "wifi" | "unknown";
      logins: number;
      signups: number;
      rate: number;
    }>;
    lpLcpBottleneckFactors: Array<{
      factor: string;
      severity: "high" | "medium" | "low";
    }>;
    templateFirstPublishRate: Array<{
      templateTitle: string;
      selected: number;
      published: number;
      rate: number;
    }>;
    checkoutResumeOneClickReady: boolean;
    billingPortalTransitionRate7d: number;
    retention14dSplit: {
      newUsers: number;
      existingUsers: number;
    };
    weeklyBottlenecks: string[];
    criticalRecoveryChecklist: {
      needed: boolean;
      items: string[];
    };
    weeklyReportImprovementExecutionRate: number;
    kpiReview: {
      lpToSignupRate: number;
      firstPublishRate: number;
      proConversionRate: number;
      retention14dRate: number;
      recoveryMinutes: number;
    };
  };
  recentBillingLogs: Array<{
    id: string;
    action: string;
    message: string;
    created_at: string;
  }>;
};

type OpsRecoveryAction = "ensure_scope" | "sync_subscription";

async function getAccessTokenOrThrow(): Promise<string> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase設定が未完了です");
  }
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    throw toError(sessionError, "認証セッション取得に失敗しました");
  }
  if (!session?.access_token) {
    throw new Error("ログインセッションが見つかりません");
  }
  return session.access_token;
}

export async function getOpsHealthSnapshot(): Promise<OpsHealthSnapshot> {
  const token = await getAccessTokenOrThrow();
  const response = await fetch("/api/ops/health", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const payload = (await response.json()) as OpsHealthSnapshot & { message?: string };
  if (!response.ok) {
    throw new Error(payload.message || "運用ヘルス取得に失敗しました");
  }
  return payload;
}

export async function runOpsRecoveryAction(action: OpsRecoveryAction): Promise<string> {
  const token = await getAccessTokenOrThrow();
  const response = await fetch("/api/ops/recover", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action }),
  });
  const payload = (await response.json()) as { message?: string };
  if (!response.ok) {
    throw new Error(payload.message || "復旧操作に失敗しました");
  }
  return payload.message || "復旧操作を実行しました";
}

export async function runOpsAlertTest(): Promise<string> {
  const token = await getAccessTokenOrThrow();
  const response = await fetch("/api/ops/test-alert", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const payload = (await response.json()) as {
    message?: string;
    channels?: {
      slack?: { ok: boolean; detail: string };
      email?: { ok: boolean; detail: string };
    };
  };
  if (!response.ok) {
    const detail = payload.channels?.email?.detail || payload.channels?.slack?.detail;
    throw new Error(`${payload.message || "通知テストに失敗しました"}${detail ? `: ${detail}` : ""}`);
  }
  const email = payload.channels?.email;
  const slack = payload.channels?.slack;
  return `${payload.message || "通知テストを送信しました"} / Slack: ${slack?.ok ? "OK" : "NG"} / Mail: ${email?.ok ? "OK" : "NG"}${email?.detail ? ` (${email.detail})` : ""}`;
}

export async function trackUpgradeClick(
  context:
    | "dashboard"
    | "dashboard-pro"
    | "dashboard-business"
    | "editor"
    | "lp-pricing-pro"
    | "lp-pricing-business",
): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return;
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return;
  }
  await appendAuditLog({
    hotelId,
    action: "billing.upgrade_click",
    message: `アップグレード導線をクリックしました（${context}）`,
    targetType: "subscription",
    metadata: { context },
  });
}

export async function trackBillingResumeClick(): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return;
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return;
  }
  await appendAuditLog({
    hotelId,
    action: "billing.checkout_resume_click",
    message: "checkout未完了リマインドから決済再開をクリックしました",
    targetType: "subscription",
    metadata: { context: "dashboard" },
  });
}

export async function trackOpsRestartFlowClick(
  path: "template" | "draft" | "publish",
  facilityType?: "business" | "resort" | "spa",
): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return;
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return;
  }
  await appendAuditLog({
    hotelId,
    action: "ops.restart_flow_click",
    message: `再開導線をクリックしました（${path}）`,
    targetType: "ops",
    metadata: { path, facilityType: facilityType ?? "business" },
  });
}

export async function trackShareClick(channel: "line" | "mail"): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return;
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return;
  }
  await appendAuditLog({
    hotelId,
    action: "share.channel_click",
    message: `公開後共有をクリックしました（${channel}）`,
    targetType: "share",
    metadata: { channel },
  });
}

export async function trackDormancyNoticeVariantCopy(variant: "short" | "detail"): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return;
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return;
  }
  await appendAuditLog({
    hotelId,
    action: "ops.dormancy_notice_copy",
    message: `休眠通知テンプレをコピーしました（${variant}）`,
    targetType: "ops",
    metadata: { variant },
  });
}

export async function setSharedTemplateFavorite(templateIndex: number, favorite: boolean): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return;
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return;
  }
  await appendAuditLog({
    hotelId,
    action: "template.favorite_set",
    message: `テンプレお気に入りを更新しました（${templateIndex}: ${favorite ? "on" : "off"}）`,
    targetType: "template",
    metadata: {
      templateIndex,
      favorite,
    },
  });
}

export async function getSharedTemplateFavorites(): Promise<number[]> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return [];
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return [];
  }
  const sinceIso = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from("audit_logs")
    .select("metadata,created_at")
    .eq("hotel_id", hotelId)
    .eq("action", "template.favorite_set")
    .gte("created_at", sinceIso)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) {
    throw toError(error, "テンプレお気に入りの取得に失敗しました");
  }
  const stateByIndex = new Map<number, boolean>();
  for (const row of data ?? []) {
    const metadata = row.metadata as Record<string, unknown> | null;
    const index = typeof metadata?.templateIndex === "number" ? metadata.templateIndex : Number(metadata?.templateIndex);
    const favorite = Boolean(metadata?.favorite);
    if (!Number.isInteger(index) || index < 0) {
      continue;
    }
    if (!stateByIndex.has(index)) {
      stateByIndex.set(index, favorite);
    }
  }
  return Array.from(stateByIndex.entries())
    .filter(([, favorite]) => favorite)
    .map(([index]) => index)
    .sort((a, b) => a - b);
}

type OnboardingSourceRef = "lp-hero" | "lp-sticky" | "lp-bottom";
type OnboardingAuthAction = "login_success" | "signup_completed";
type OnboardingWizardAction = "wizard_started" | "wizard_step_completed" | "wizard_dropoff" | "wizard_completed";
type OnboardingSourceChannel = "x" | "instagram" | "tiktok" | "other" | "unknown";
type OnboardingCtaVariant = "a" | "b" | "c";
type OnboardingLandingPage = "business" | "resort" | "spa" | "unknown";
type OnboardingDeviceType = "sp" | "pc" | "unknown";

function toOnboardingSourceRef(value: string | null | undefined): OnboardingSourceRef | null {
  if (!value) {
    return null;
  }
  if (value === "lp-hero" || value === "lp-sticky" || value === "lp-bottom") {
    return value;
  }
  return null;
}

function toOnboardingSourceChannel(value: string | null | undefined): OnboardingSourceChannel {
  const normalized = (value ?? "").trim().toLowerCase();
  if (normalized === "x" || normalized === "twitter") {
    return "x";
  }
  if (normalized === "instagram" || normalized === "insta" || normalized === "ig") {
    return "instagram";
  }
  if (normalized === "tiktok" || normalized === "tiktok") {
    return "tiktok";
  }
  if (normalized.length === 0) {
    return "unknown";
  }
  return "other";
}

function toOnboardingCtaVariant(value: string | null | undefined): OnboardingCtaVariant {
  const normalized = (value ?? "").trim().toLowerCase();
  if (normalized === "b" || normalized === "c") {
    return normalized;
  }
  return "a";
}

function toOnboardingLandingPage(value: string | null | undefined): OnboardingLandingPage {
  const normalized = (value ?? "").trim().toLowerCase();
  if (normalized === "business" || normalized === "resort" || normalized === "spa") {
    return normalized;
  }
  return "unknown";
}

function toOnboardingDeviceType(value: string | null | undefined): OnboardingDeviceType {
  const normalized = (value ?? "").trim().toLowerCase();
  if (normalized === "sp" || normalized === "mobile") {
    return "sp";
  }
  if (normalized === "pc" || normalized === "desktop") {
    return "pc";
  }
  return "unknown";
}

function toOnboardingKeyword(
  value: string | null | undefined,
): "checkin" | "bath" | "breakfast" | "wifi" | "unknown" {
  const normalized = (value ?? "").trim().toLowerCase();
  if (normalized === "checkin" || normalized === "bath" || normalized === "breakfast" || normalized === "wifi") {
    return normalized;
  }
  return "unknown";
}

export async function trackOnboardingAuthEvent(
  action: OnboardingAuthAction,
  params?: {
    sourceRef?: string | null;
    sourceChannel?: string | null;
    ctaVariant?: string | null;
    landingPage?: string | null;
    deviceType?: string | null;
    keyword?: string | null;
    templateIntent?: boolean;
  },
): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return;
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return;
  }
  const safeRef = toOnboardingSourceRef(params?.sourceRef);
  const sourceChannel = toOnboardingSourceChannel(params?.sourceChannel);
  const ctaVariant = toOnboardingCtaVariant(params?.ctaVariant);
  const landingPage = toOnboardingLandingPage(params?.landingPage);
  const deviceType = toOnboardingDeviceType(params?.deviceType);
  const keyword = toOnboardingKeyword(params?.keyword);
  const templateIntent = params?.templateIntent === true;
  const actionName = `onboarding.${action}`;
  const message =
    action === "signup_completed"
      ? `新規登録が完了しました${safeRef ? `（${safeRef}）` : ""} / ${sourceChannel.toUpperCase()} / variant:${ctaVariant} / lp:${landingPage} / kw:${keyword}`
      : `ログインしました${safeRef ? `（${safeRef}）` : ""} / ${sourceChannel.toUpperCase()} / variant:${ctaVariant} / lp:${landingPage} / kw:${keyword}`;

  await appendAuditLog({
    hotelId,
    action: actionName,
    message,
    targetType: "onboarding",
    metadata: {
      sourceRef: safeRef,
      sourceType: safeRef?.startsWith("lp-") ? "lp" : "unknown",
      sourceChannel,
      ctaVariant,
      landingPage,
      deviceType,
      keyword,
      templateIntent,
    },
  });
}

export async function trackOnboardingTemplateEditorOpenedEvent(params?: {
  sourceRef?: string | null;
  sourceChannel?: string | null;
  ctaVariant?: string | null;
  landingPage?: string | null;
  deviceType?: string | null;
  keyword?: string | null;
}): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return;
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return;
  }
  const safeRef = toOnboardingSourceRef(params?.sourceRef);
  const sourceChannel = toOnboardingSourceChannel(params?.sourceChannel);
  const ctaVariant = toOnboardingCtaVariant(params?.ctaVariant);
  const landingPage = toOnboardingLandingPage(params?.landingPage);
  const deviceType = toOnboardingDeviceType(params?.deviceType);
  const keyword = toOnboardingKeyword(params?.keyword);

  await appendAuditLog({
    hotelId,
    action: "onboarding.template_editor_opened",
    message: `LPテンプレ作成導線の編集画面に到達（${safeRef ?? "unknown"}） / ${sourceChannel.toUpperCase()} / variant:${ctaVariant} / lp:${landingPage} / kw:${keyword}`,
    targetType: "onboarding",
    metadata: {
      sourceRef: safeRef,
      sourceType: safeRef?.startsWith("lp-") ? "lp" : "unknown",
      sourceChannel,
      ctaVariant,
      landingPage,
      deviceType,
      keyword,
      templateIntent: true,
    },
  });
}

export async function trackOnboardingWizardEvent(
  action: OnboardingWizardAction,
  params?: {
    step?: number;
    reason?: string;
  },
): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return;
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return;
  }
  await appendAuditLog({
    hotelId,
    action: `onboarding.${action}`,
    message: `初回公開ウィザード: ${action}${params?.step ? ` step${params.step}` : ""}`,
    targetType: "onboarding",
    metadata: {
      step: params?.step ?? null,
      reason: params?.reason ?? null,
    },
  });
}

export async function getOnboardingFunnel7d(): Promise<OnboardingFunnel7d> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return {
      lpAttributedLogins: 0,
      signupCompleted: 0,
      lpToSignupRate: 0,
      templateCreateFlow: {
        intentLogins: 0,
        editorOpened: 0,
        completionRate: 0,
      },
      byLandingPage: [],
      byChannel: [],
      byVariant: [],
      wizard: {
        started: 0,
        step1Completed: 0,
        completed: 0,
        dropoff: 0,
        qrDistributedCompleted: 0,
        step1CompletionRate: 0,
        retention7d: { eligible: 0, retained: 0, rate: 0 },
      },
    };
  }

  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return {
      lpAttributedLogins: 0,
      signupCompleted: 0,
      lpToSignupRate: 0,
      templateCreateFlow: {
        intentLogins: 0,
        editorOpened: 0,
        completionRate: 0,
      },
      byLandingPage: [],
      byChannel: [],
      byVariant: [],
      wizard: {
        started: 0,
        step1Completed: 0,
        completed: 0,
        dropoff: 0,
        qrDistributedCompleted: 0,
        step1CompletionRate: 0,
        retention7d: { eligible: 0, retained: 0, rate: 0 },
      },
    };
  }

  const sinceIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("audit_logs")
    .select("action,metadata,created_at,actor_user_id")
    .eq("hotel_id", hotelId)
    .in("action", [
      "onboarding.login_success",
      "onboarding.signup_completed",
      "onboarding.wizard_started",
      "onboarding.wizard_step_completed",
      "onboarding.wizard_dropoff",
      "onboarding.wizard_completed",
      "onboarding.template_editor_opened",
    ])
    .gte("created_at", sinceIso);

  if (error) {
    throw toError(error, "オンボーディング指標の取得に失敗しました");
  }

  const activitySinceIso = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
  const { data: activityData, error: activityError } = await supabase
    .from("audit_logs")
    .select("created_at,actor_user_id")
    .eq("hotel_id", hotelId)
    .gte("created_at", activitySinceIso);

  if (activityError) {
    throw toError(activityError, "継続率指標の取得に失敗しました");
  }

  let lpAttributedLogins = 0;
  let signupCompleted = 0;
  let templateIntentLogins = 0;
  let templateEditorOpened = 0;
  const landingPageMap = new Map<OnboardingLandingPage, { logins: number; signups: number }>();
  const channelMap = new Map<OnboardingSourceChannel, { logins: number; signups: number }>();
  const variantMap = new Map<OnboardingCtaVariant, { logins: number; signups: number }>();
  let wizardStarted = 0;
  let wizardStep1Completed = 0;
  let wizardCompleted = 0;
  let wizardDropoff = 0;
  let wizardQrDistributedCompleted = 0;

  for (const row of data ?? []) {
    const metadata = row.metadata as Record<string, unknown> | null;
    const sourceRef = toOnboardingSourceRef(
      typeof metadata?.sourceRef === "string" ? metadata.sourceRef : null,
    );
    const sourceChannel = toOnboardingSourceChannel(
      typeof metadata?.sourceChannel === "string" ? metadata.sourceChannel : null,
    );
    const ctaVariant = toOnboardingCtaVariant(
      typeof metadata?.ctaVariant === "string" ? metadata.ctaVariant : null,
    );
    const landingPage = toOnboardingLandingPage(
      typeof metadata?.landingPage === "string" ? metadata.landingPage : null,
    );
    const templateIntent = metadata?.templateIntent === true;

    if (row.action === "onboarding.login_success" && sourceRef) {
      lpAttributedLogins += 1;
      if (templateIntent) {
        templateIntentLogins += 1;
      }
      const landingPageStat = landingPageMap.get(landingPage) ?? { logins: 0, signups: 0 };
      landingPageStat.logins += 1;
      landingPageMap.set(landingPage, landingPageStat);
      const channelStat = channelMap.get(sourceChannel) ?? { logins: 0, signups: 0 };
      channelStat.logins += 1;
      channelMap.set(sourceChannel, channelStat);

      const variantStat = variantMap.get(ctaVariant) ?? { logins: 0, signups: 0 };
      variantStat.logins += 1;
      variantMap.set(ctaVariant, variantStat);
    }

    if (row.action === "onboarding.signup_completed") {
      signupCompleted += 1;
      const landingPageStat = landingPageMap.get(landingPage) ?? { logins: 0, signups: 0 };
      landingPageStat.signups += 1;
      landingPageMap.set(landingPage, landingPageStat);
      const channelStat = channelMap.get(sourceChannel) ?? { logins: 0, signups: 0 };
      channelStat.signups += 1;
      channelMap.set(sourceChannel, channelStat);

      const variantStat = variantMap.get(ctaVariant) ?? { logins: 0, signups: 0 };
      variantStat.signups += 1;
      variantMap.set(ctaVariant, variantStat);
    }
    if (row.action === "onboarding.template_editor_opened" && sourceRef) {
      templateEditorOpened += 1;
    }
    if (row.action === "onboarding.wizard_started") {
      wizardStarted += 1;
    }
    if (row.action === "onboarding.wizard_step_completed") {
      const step = typeof metadata?.step === "number" ? metadata.step : Number(metadata?.step ?? 0);
      const reason = typeof metadata?.reason === "string" ? metadata.reason : "";
      if (step === 1) {
        wizardStep1Completed += 1;
      }
      if (step === 3 && reason === "qr_distributed") {
        wizardQrDistributedCompleted += 1;
      }
    }
    if (row.action === "onboarding.wizard_completed") {
      wizardCompleted += 1;
    }
    if (row.action === "onboarding.wizard_dropoff") {
      wizardDropoff += 1;
    }
  }

  const retentionBoundaryMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const wizardCompletedActors = new Set<string>();
  for (const row of data ?? []) {
    if (row.action !== "onboarding.wizard_completed") {
      continue;
    }
    const actorUserId =
      typeof row.actor_user_id === "string" ? row.actor_user_id : "";
    const createdAtMs = new Date(row.created_at).getTime();
    if (!actorUserId || !Number.isFinite(createdAtMs) || createdAtMs > retentionBoundaryMs) {
      continue;
    }
    wizardCompletedActors.add(actorUserId);
  }
  const activeActorsLast7d = new Set<string>();
  for (const row of activityData ?? []) {
    const actorUserId =
      typeof row.actor_user_id === "string" ? row.actor_user_id : "";
    const createdAtMs = new Date(row.created_at).getTime();
    if (!actorUserId || !Number.isFinite(createdAtMs) || createdAtMs < retentionBoundaryMs) {
      continue;
    }
    activeActorsLast7d.add(actorUserId);
  }
  let wizardRetainedCount7d = 0;
  for (const actorUserId of wizardCompletedActors) {
    if (activeActorsLast7d.has(actorUserId)) {
      wizardRetainedCount7d += 1;
    }
  }

  const lpToSignupRate =
    lpAttributedLogins > 0 ? Math.round((signupCompleted / lpAttributedLogins) * 100) : 0;

  const byLandingPage: OnboardingFunnel7d["byLandingPage"] = (["business", "resort", "spa", "unknown"] as const)
    .map((lp) => {
      const counts = landingPageMap.get(lp) ?? { logins: 0, signups: 0 };
      return {
        lp,
        logins: counts.logins,
        signups: counts.signups,
        rate: counts.logins > 0 ? Math.round((counts.signups / counts.logins) * 100) : 0,
      };
    })
    .sort((a, b) => b.logins - a.logins);

  const byChannel = Array.from(channelMap.entries())
    .map(([channel, counts]) => ({
      channel,
      logins: counts.logins,
      signups: counts.signups,
      rate: counts.logins > 0 ? Math.round((counts.signups / counts.logins) * 100) : 0,
    }))
    .sort((a, b) => b.logins - a.logins);

  const byVariant: OnboardingFunnel7d["byVariant"] = (["a", "b", "c"] as const).map((variant) => {
    const counts = variantMap.get(variant) ?? { logins: 0, signups: 0 };
    return {
      variant,
      logins: counts.logins,
      signups: counts.signups,
      rate: counts.logins > 0 ? Math.round((counts.signups / counts.logins) * 100) : 0,
    };
  });

  return {
    lpAttributedLogins,
    signupCompleted,
    lpToSignupRate,
    templateCreateFlow: {
      intentLogins: templateIntentLogins,
      editorOpened: templateEditorOpened,
      completionRate: templateIntentLogins > 0 ? Math.round((templateEditorOpened / templateIntentLogins) * 100) : 0,
    },
    byLandingPage,
    byChannel,
    byVariant,
    wizard: {
      started: wizardStarted,
      step1Completed: wizardStep1Completed,
      completed: wizardCompleted,
      dropoff: wizardDropoff,
      qrDistributedCompleted: wizardQrDistributedCompleted,
      step1CompletionRate: wizardStarted > 0 ? Math.round((wizardStep1Completed / wizardStarted) * 100) : 0,
      retention7d: {
        eligible: wizardCompletedActors.size,
        retained: wizardRetainedCount7d,
        rate:
          wizardCompletedActors.size > 0
            ? Math.round((wizardRetainedCount7d / wizardCompletedActors.size) * 100)
            : 0,
      },
    },
  };
}

export async function trackDormancyNoticeSent(
  stage: "day3" | "day7" | "day14",
  channel: "line" | "mail" | "dashboard",
): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return;
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return;
  }
  await appendAuditLog({
    hotelId,
    action: "ops.dormancy_notice_sent",
    message: `休眠通知を送信しました（${stage} / ${channel}）`,
    targetType: "ops",
    metadata: { stage, channel },
  });
}

export async function trackDormancyNoticeReaction(
  channel: "line" | "mail" | "dashboard",
  reaction: "read" | "no_response",
): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return;
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return;
  }
  await appendAuditLog({
    hotelId,
    action: "ops.dormancy_notice_reaction",
    message: `休眠通知の反応を記録しました（${channel} / ${reaction}）`,
    targetType: "ops",
    metadata: { channel, reaction },
  });
}

export async function trackRestartWinnerLocked(path: "template" | "draft" | "publish"): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return;
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return;
  }
  await appendAuditLog({
    hotelId,
    action: "ops.restart_winner_locked",
    message: `再開勝ち導線を固定しました（${path}）`,
    targetType: "ops",
    metadata: { path },
  });
}

export async function trackProBlockerReason(
  reason: "price" | "timing" | "feature_unclear" | "approval_needed" | "other",
): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    return;
  }
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) {
    return;
  }
  await appendAuditLog({
    hotelId,
    action: "ops.pro_blocker_reason",
    message: `Pro転換の阻害要因を記録しました（${reason}）`,
    targetType: "ops",
    metadata: { reason },
  });
}

export async function runOpsWeeklyReport(
  message: string,
  options?: { improvementExecutionRate?: number },
): Promise<string> {
  const token = await getAccessTokenOrThrow();
  const response = await fetch("/api/ops/weekly-report", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ message, improvementExecutionRate: options?.improvementExecutionRate }),
  });
  const payload = (await response.json()) as {
    message?: string;
    channels?: {
      slack?: { ok: boolean; detail: string };
      email?: { ok: boolean; detail: string };
    };
  };
  if (!response.ok) {
    const detail = payload.channels?.email?.detail || payload.channels?.slack?.detail;
    throw new Error(`${payload.message || "週次レポート送信に失敗しました"}${detail ? `: ${detail}` : ""}`);
  }
  const email = payload.channels?.email;
  const slack = payload.channels?.slack;
  return `${payload.message || "週次レポートを送信しました"} / Slack: ${slack?.ok ? "OK" : "NG"} / Mail: ${email?.ok ? "OK" : "NG"}${email?.detail ? ` (${email.detail})` : ""}`;
}

export async function createStripeCheckoutSession(
  options?: CheckoutSessionOptions,
): Promise<string> {
  if (shouldUseAppleIapBilling()) {
    throw new Error("アプリでは App Store からお申し込みください。プランタブを開いてください。");
  }
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase設定が未完了です");
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    if (isLoginRequiredMessage(String(sessionError.message ?? ""))) {
      throw new Error("ログインが必要です。サインインしてから再度お試しください。");
    }
    throw toError(sessionError, "認証セッション取得に失敗しました");
  }
  if (!session?.access_token) {
    throw new Error("ログインが必要です。サインインしてから再度お試しください。");
  }

  const response = await fetch("/api/stripe/checkout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({
      successPath: options?.successPath,
      cancelPath: options?.cancelPath,
      plan: options?.plan ?? "pro",
      interval: options?.interval ?? "monthly",
    }),
  });

  const payload = (await response.json()) as { url?: string; portal_url?: string; message?: string };
  const checkoutUrl = payload.portal_url ?? payload.url;
  if (!response.ok || !checkoutUrl) {
    const apiMessage = payload.message || "Checkout作成に失敗しました";
    if (response.status === 401 || isLoginRequiredMessage(apiMessage)) {
      throw new Error("ログインが必要です。サインインしてから再度お試しください。");
    }
    throw new Error(apiMessage);
  }

  return checkoutUrl;
}

export type StripeSubscriptionSyncPayload = {
  ok: true;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  currentPeriodEnd: string | null;
  billingInterval: "monthly" | "yearly" | null;
};

/** Refresh subscription metadata (e.g. current_period_end) from the billing provider. */
export async function syncStripeSubscriptionFromServer(): Promise<StripeSubscriptionSyncPayload> {
  const token = await getAccessTokenOrThrow();
  const response = await fetch("/api/stripe/sync", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  const payload = (await response.json()) as StripeSubscriptionSyncPayload & { message?: string };
  if (!response.ok || !payload.ok) {
    throw new Error(payload.message || "契約情報の同期に失敗しました");
  }
  return payload;
}

export async function createStripePortalSession(): Promise<string> {
  if (shouldUseAppleIapBilling()) {
    throw new Error("アプリでは App Store のサブスクリプション管理をご利用ください。");
  }
  const supabase = getBrowserSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase設定が未完了です");
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    if (isLoginRequiredMessage(String(sessionError.message ?? ""))) {
      throw new Error("ログインが必要です。サインインしてから再度お試しください。");
    }
    throw toError(sessionError, "認証セッション取得に失敗しました");
  }
  if (!session?.access_token) {
    throw new Error("ログインが必要です。サインインしてから再度お試しください。");
  }

  const response = await fetch("/api/stripe/portal", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
  });

  const payload = (await response.json()) as { url?: string; message?: string };
  if (!response.ok || !payload.url) {
    const apiMessage = payload.message || "Customer Portal開始に失敗しました";
    if (response.status === 401 || isLoginRequiredMessage(apiMessage)) {
      throw new Error("ログインが必要です。サインインしてから再度お試しください。");
    }
    throw new Error(apiMessage);
  }

  return payload.url;
}

// --- Template marketplace (templates + pages + cards) ---

export type TemplateRow = {
  id: string;
  slug?: string | null;
  name: string;
  description: string;
  preview_image: string;
  cards: Array<{ type: string; content: Record<string, unknown>; order: number }>;
  created_at: string;
  /** Category for marketplace filter: travel | oshi | personal | business | resort | … */
  category?: string | null;
  review_status?: "ok" | "needs_review" | "regenerating" | "failed" | null;
  consistency_score?: number | null;
  consistency_reason?: string | null;
  regen_requested_at?: string | null;
  regen_completed_at?: string | null;
  regen_error?: string | null;
};

export type TemplateReviewStatus = "ok" | "needs_review" | "failed";

function parseTemplateReviewStatus(value: unknown): TemplateReviewStatus {
  if (value === "ok" || value === "needs_review" || value === "failed") {
    return value;
  }
  return "ok";
}

/** Returns true if the error indicates the templates table does not exist (e.g. not yet created in Supabase). */
function isTemplatesTableMissing(error: unknown): boolean {
  const msg = error && typeof error === "object" && "message" in error
    ? String((error as { message?: unknown }).message)
    : "";
  return (
    /schema cache/i.test(msg) ||
    /could not find the table.*templates/i.test(msg) ||
    /relation "public\.templates" does not exist/i.test(msg)
  );
}

/** Marketplace listing — omits heavy `cards` JSON for faster page load. */
export async function listTemplates(): Promise<TemplateRow[]> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("templates")
    .select(
      "id,slug,name,description,preview_image,created_at,category,review_status,consistency_score,consistency_reason,regen_requested_at,regen_completed_at,regen_error"
    )
    .order("created_at", { ascending: false });
  if (error) {
    if (isTemplatesTableMissing(error)) return [];
    throw toError(error, "テンプレート一覧の取得に失敗しました");
  }
  return (data ?? []).map((row) => ({ ...row, cards: [] })) as TemplateRow[];
}

export async function getTemplateWithCards(templateId: string): Promise<TemplateRow | null> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("templates")
    .select("id,slug,name,description,preview_image,cards,created_at,category")
    .eq("id", templateId)
    .maybeSingle();
  if (error) {
    if (isTemplatesTableMissing(error)) return null;
    throw toError(error, "テンプレートの取得に失敗しました");
  }
  return (data as TemplateRow | null) ?? null;
}

export async function recheckTemplateConsistency(
  templateId: string
): Promise<{ id: string; review_status: TemplateReviewStatus; consistency_score: number; consistency_reason: string }> {
  const token = await getAccessTokenOrThrow();
  const response = await fetch(`/api/templates/${templateId}/recheck-consistency`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const payload = (await response.json()) as {
    id?: string;
    review_status?: string;
    consistency_score?: number;
    consistency_reason?: string;
    error?: string;
  };
  if (!response.ok) throw new Error(payload.error || "テンプレート整合再評価に失敗しました");
  return {
    id: payload.id || templateId,
    review_status: parseTemplateReviewStatus(payload.review_status),
    consistency_score: typeof payload.consistency_score === "number" ? payload.consistency_score : 100,
    consistency_reason: payload.consistency_reason || "",
  };
}

/** Error code when page limit is reached (for UI to show upgrade modal). */
export const PAGE_LIMIT_REACHED = "PAGE_LIMIT_REACHED";

let createPageInFlight: Promise<string> | null = null;
let createPageSnapshot: { title: string; id: string; at: number } | null = null;
const CREATE_PAGE_DEDUPE_MS = 2500;

const deletePageInFlight = new Map<string, Promise<void>>();
let deletePageGlobalLockUntil = 0;

/** Creates a blank page (cards table empty). Use for new-page onboarding in the card editor. */
export async function createBlankPage(title = ""): Promise<string> {
  const normalizedTitle = (title ?? "").trim();
  if (!normalizedTitle) {
    throw new Error("ページ名を入力してください。");
  }
  const now = Date.now();
  if (createPageSnapshot && now - createPageSnapshot.at < CREATE_PAGE_DEDUPE_MS) {
    return createPageSnapshot.id;
  }
  if (createPageInFlight) {
    return createPageInFlight;
  }

  const run = async (): Promise<string> => {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) throw new Error("Supabase設定が未完了です");
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) throw new Error("施設が選択されていません");

  const { data: existingPages, error: existingPagesError } = await supabase
    .from("pages")
    .select("id,title")
    .eq("hotel_id", hotelId);
  if (existingPagesError) throw toError(existingPagesError, "既存ページの確認に失敗しました");
  const normalizedLower = normalizedTitle.toLocaleLowerCase("ja-JP");
  const hasDuplicateTitle = (existingPages ?? []).some(
    (row) => String(row.title ?? "").trim().toLocaleLowerCase("ja-JP") === normalizedLower
  );
  if (hasDuplicateTitle) {
    throw new Error("同名のページが既に存在します。別のタイトルを入力してください。");
  }

  const sub = await getCurrentHotelSubscription();
  if (sub) {
    const { count, error } = await supabase
      .from("pages")
      .select("id", { count: "exact", head: true })
      .eq("hotel_id", hotelId);
    const pageCount = count ?? 0;
    const createLimit = resolveEffectivePageLimit({
      plan: resolvePlanTierFromSubscription(sub.plan),
      storedMax: sub.maxPublishedPages,
      existingCount: pageCount,
    });
    if (!error && pageCount >= createLimit) {
      const e = new Error(
        formatCreatePageLimitError(resolvePlanTierFromSubscription(sub.plan), createLimit),
      ) as Error & {
        code?: string;
      };
      e.code = PAGE_LIMIT_REACHED;
      throw e;
    }
  }

  const nextTitle = normalizedTitle;
  const baseSlug = createSlug(nextTitle);
  const slug = `${baseSlug}-${Date.now().toString(36)}`;

  const { data: newPage, error } = await supabase
    .from("pages")
    .insert({ hotel_id: hotelId, title: nextTitle, slug })
    .select("id")
    .single();
  if (error || !newPage) throw toError(error ?? new Error("Insert failed"), "ページの作成に失敗しました");
  const pageId = newPage.id as string;
  createPageSnapshot = { title: normalizedTitle, id: pageId, at: Date.now() };
  return pageId;
  };

  createPageInFlight = run();
  try {
    return await createPageInFlight;
  } finally {
    createPageInFlight = null;
  }
}

/** Stamp card creation is closed during the sunset notice window. */
export async function createStampPage(_title = "スタンプカード"): Promise<string> {
  const sunset = new Error(STAMP_SUNSET_BODY) as Error & { code?: string };
  sunset.code = "STAMP_SUNSET";
  throw sunset;
}

export async function getStampProgramByPageId(pageId: string) {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("stamp_programs")
    .select("*")
    .eq("page_id", pageId)
    .maybeSingle();
  if (error || !data) return null;
  return data;
}

export async function updateStampProgram(
  pageId: string,
  patch: {
    title?: string;
    description?: string;
    stamps_required?: number;
    reward_title?: string;
    reward_description?: string;
    reward_title_5?: string;
    reward_description_5?: string;
    reward_title_10?: string;
    reward_description_10?: string;
    accent_color?: string;
    stamp_style?: string;
    cooldown_hours?: number;
    once_per_day?: boolean;
    timezone?: string;
    rotating_qr?: boolean;
  },
) {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) throw new Error("Supabase設定が未完了です");
  const { error } = await supabase
    .from("stamp_programs")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("page_id", pageId);
  if (error) throw toError(error, "スタンプ設定の保存に失敗しました");

  if (typeof patch.title === "string" && patch.title.trim()) {
    await supabase.from("pages").update({ title: patch.title.trim() }).eq("id", pageId);
  }
}

export async function publishStampProgram(pageId: string, publish: boolean) {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) throw new Error("Supabase設定が未完了です");
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) throw new Error("施設が選択されていません");

  const { data: page, error: pageError } = await supabase
    .from("pages")
    .select("id, slug, title, kind, hotel_id")
    .eq("id", pageId)
    .maybeSingle();
  if (pageError || !page || page.kind !== "stamp") {
    throw new Error("スタンプカードページが見つかりません");
  }

  const status = publish ? "published" : "draft";
  await setInformationStatusBySlug(page.slug, status);
  const { error } = await supabase
    .from("stamp_programs")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("page_id", pageId);
  if (error) throw toError(error, "公開状態の更新に失敗しました");
}

export async function createPageFromTemplate(templateId: string): Promise<{ pageId: string }> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) throw new Error("Supabase設定が未完了です");
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) throw new Error("施設が選択されていません");

  const { data: template, error: tError } = await supabase
    .from("templates")
    .select("id,name,slug,cards")
    .eq("id", templateId)
    .single();
  if (tError || !template) {
    throw toError(
      tError ?? new Error("Not found"),
      "テンプレートを取得できませんでした。時間をおいて再度お試しください。"
    );
  }

  const title = (template.name as string) ?? "無題のページ";
  const baseSlug = createSlug(title);
  const slug = `${baseSlug}-${Date.now().toString(36)}`;
  const templateSlug =
    typeof (template as { slug?: unknown }).slug === "string"
      ? ((template as { slug: string }).slug).trim()
      : "";

  const guestShell = resolveTemplateGuestShellConfig(templateSlug || null);

  let pageId: string;
  {
    const { data: newPage, error: pError } = await supabase
      .from("pages")
      .insert({ hotel_id: hotelId, title, slug, guest_shell: guestShell })
      .select("id")
      .single();
    if (newPage?.id) {
      pageId = newPage.id as string;
    } else {
      const missingGuestShell =
        typeof pError?.message === "string" &&
        pError.message.includes("guest_shell") &&
        (pError.message.includes("schema cache") || pError.message.includes("column"));
      if (!missingGuestShell) {
        throw toError(
          pError ?? new Error("Insert failed"),
          "ページ作成に失敗しました。ページ上限・重複・権限設定をご確認ください。"
        );
      }
      const { data: fallbackPage, error: fallbackError } = await supabase
        .from("pages")
        .insert({ hotel_id: hotelId, title, slug })
        .select("id")
        .single();
      if (fallbackError || !fallbackPage) {
        throw toError(
          fallbackError ?? new Error("Insert failed"),
          "ページ作成に失敗しました。ページ上限・重複・権限設定をご確認ください。"
        );
      }
      pageId = fallbackPage.id as string;
    }
  }

  const rawCards =
    (template.cards as Array<{ type: string; content?: Record<string, unknown>; order?: number }>) ?? [];
  const cards = rawCards.filter((card) => card.type !== "icon");
  if (cards.length > 0) {
    const normalizeTemplateContent = (
      type: string,
      content: Record<string, unknown> | undefined,
    ): Record<string, unknown> => {
      const base = applyMarketplaceTemplateMenuImages(templateSlug, type, { ...(content ?? {}) });
      if (type === "hero" && (typeof base.image !== "string" || !base.image.trim())) {
        base.image = PRESET_HERO_SAMPLE_IMAGE;
      }
      if (type === "image" && (typeof base.src !== "string" || !base.src.trim())) {
        base.src = PRESET_HERO_SAMPLE_IMAGE;
      }
      if (type === "gallery" && Array.isArray(base.items)) {
        base.items = base.items.map((item, i) => {
          const row = item && typeof item === "object" ? { ...(item as Record<string, unknown>) } : {};
          if (typeof row.src !== "string" || !row.src.trim()) row.src = PRESET_HERO_SAMPLE_IMAGE;
          if (typeof row.alt !== "string" || !row.alt.trim()) row.alt = `gallery-${i + 1}`;
          return row;
        });
      }
      const rawStyle = base["_style"];
      if (rawStyle && typeof rawStyle === "object" && !Array.isArray(rawStyle)) {
        const style = { ...(rawStyle as Record<string, unknown>) };
        // Template forcing font-size / block color tends to break visual balance.
        delete style.fontSize;
        delete style.backgroundColor;
        delete style.padding;
        if (Object.keys(style).length === 0) delete base["_style"];
        else base["_style"] = style;
      }
      return base;
    };

    const rows = cards.map((c, i) => ({
      page_id: pageId,
      type: c.type ?? "text",
      content: normalizeTemplateContent(c.type ?? "text", c.content),
      order: c.order ?? i,
    }));
    const { error: cError } = await supabase.from("cards").insert(rows);
    if (cError) {
      throw toError(
        cError,
        "テンプレートの内容を反映できませんでした。カード定義を確認して再実行してください。"
      );
    }
  }

  return { pageId };
}

export type PageCardRow = { id: string; type: string; content: Record<string, unknown>; order: number };

/** Key used inside content JSON to persist card style (no DB schema change). */
const STYLE_KEY = "_style";
/** Key used inside first card content JSON to persist page-level style (background etc.). */
const PAGE_STYLE_KEY = "_pageStyle";

export type PageBackgroundStyle = {
  mode: "solid" | "gradient";
  color: string;
  from: string;
  to: string;
  angle: number;
};

export type PageHeaderTitleStyle = {
  fontFamily?: string;
  fontSize?: string;
};

export type PageStyleForSave = {
  background?: PageBackgroundStyle;
  headerTitle?: PageHeaderTitleStyle;
};

function readHeaderTitleStyle(raw: unknown): PageHeaderTitleStyle | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const fontFamily = typeof obj.fontFamily === "string" ? obj.fontFamily.trim() : "";
  const fontSize = typeof obj.fontSize === "string" ? obj.fontSize.trim() : "";
  if (!fontFamily && !fontSize) return undefined;
  return {
    ...(fontFamily ? { fontFamily } : {}),
    ...(fontSize ? { fontSize } : {}),
  };
}

/** Read page-level style (stored in first card content._pageStyle). */
export function getPageStyleFromRows(rows: PageCardRow[]): PageStyleForSave | null {
  const first = rows[0];
  if (!first || typeof first.content !== "object" || !first.content || Array.isArray(first.content)) {
    return null;
  }
  const raw = (first.content as Record<string, unknown>)[PAGE_STYLE_KEY];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const headerTitle = readHeaderTitleStyle(obj.headerTitle);
  const bg = obj.background;
  if (!bg || typeof bg !== "object" || Array.isArray(bg)) {
    return headerTitle ? { headerTitle } : null;
  }
  const background = bg as Record<string, unknown>;
  const mode = background.mode === "gradient" ? "gradient" : "solid";
  return {
    background: {
      mode,
      color: typeof background.color === "string" ? background.color : "#ffffff",
      from: typeof background.from === "string" ? background.from : "#f8fafc",
      to: typeof background.to === "string" ? background.to : "#e2e8f0",
      angle: typeof background.angle === "number" ? background.angle : 180,
    },
    ...(headerTitle ? { headerTitle } : {}),
  };
}

/** Convert a DB row to Card: extract style from content._style, return content without it. */
export function rowToCard(row: PageCardRow): { id: string; type: string; content: Record<string, unknown>; style?: Record<string, unknown>; order: number } {
  const content = normalizeCardWidthModeContent(row.type, { ...row.content });
  const style = content[STYLE_KEY] as Record<string, unknown> | undefined;
  delete content[STYLE_KEY];
  delete content[PAGE_STYLE_KEY];
  return {
    id: row.id,
    type: row.type,
    content,
    ...(style != null && typeof style === "object" && !Array.isArray(style) ? { style } : {}),
    order: row.order,
  };
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isSupabaseId(id: string): boolean {
  return UUID_REGEX.test(id);
}

export type PageRow = {
  id: string;
  title: string;
  slug: string;
  kind?: "guide" | "stamp";
  /** Mirrors `informations.status` for this slug (default draft if no row). */
  publishStatus?: "published" | "draft";
  previewCards?: Array<{ type: string; content: Record<string, unknown>; order: number }>;
};

/** List all pages for the current hotel (card-based pages). Used for pageLinks block. */
export async function listPagesForHotel(): Promise<PageRow[]> {
  const supabase = getBrowserSupabaseClient();
  const hotelId = await ensureUserHotelScope();
  if (!supabase || !hotelId) return [];
  const { data, error } = await supabase
    .from("pages")
    .select("id,title,slug,kind")
    .eq("hotel_id", hotelId)
    .order("title", { ascending: true });
  if (error) return [];
  return (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    slug: row.slug,
    kind: row.kind === "stamp" ? "stamp" : "guide",
  }));
}

export type PageConnectionTreeNode = {
  pageId: string;
  children: PageConnectionTreeNode[];
};

export type PageConnectionFlatNode = {
  page: PageRow;
  depth: number;
  isRoot: boolean;
  hasChildren: boolean;
};

export type PageConnectionSet = {
  id: string;
  name: string;
  mode: "single" | "linked";
  pageCount: number;
  rootPageId: string;
  pages: PageRow[];
  /** Directed tree from pageLinks (root → linked pages). */
  tree: PageConnectionTreeNode;
};

type CardLinkRow = {
  page_id: string;
  type?: string;
  content: Record<string, unknown>;
  order?: number;
};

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

function buildConnectionTree(
  rootId: string,
  groupIdSet: Set<string>,
  directedOut: Map<string, Set<string>>,
  idToPage: Map<string, PageRow>,
): PageConnectionTreeNode {
  const visited = new Set<string>();

  const walk = (pageId: string): PageConnectionTreeNode => {
    visited.add(pageId);
    const childIds = [...(directedOut.get(pageId) ?? [])]
      .filter((id) => groupIdSet.has(id) && !visited.has(id))
      .sort((a, b) => comparePageTitle(idToPage.get(a), idToPage.get(b)));
    return {
      pageId,
      children: childIds.map((id) => walk(id)),
    };
  };

  const tree = walk(rootId);
  const orphans = [...groupIdSet]
    .filter((id) => !visited.has(id))
    .sort((a, b) => comparePageTitle(idToPage.get(a), idToPage.get(b)));
  for (const orphanId of orphans) {
    tree.children.push(walk(orphanId));
  }
  return tree;
}

/** Flatten a connection tree for directory-style rendering. */
export function flattenPageConnectionTree(
  set: PageConnectionSet,
): PageConnectionFlatNode[] {
  if (!set.tree?.pageId) {
    return set.pages.map((page) => ({
      page,
      depth: page.id === set.rootPageId ? 0 : 1,
      isRoot: page.id === set.rootPageId,
      hasChildren: false,
    }));
  }

  const idToPage = new Map(set.pages.map((page) => [page.id, page]));
  const rows: PageConnectionFlatNode[] = [];

  const walk = (node: PageConnectionTreeNode, depth: number) => {
    const page = idToPage.get(node.pageId);
    if (!page) return;
    rows.push({
      page,
      depth,
      isRoot: depth === 0,
      hasChildren: node.children.length > 0,
    });
    for (const child of node.children) walk(child, depth + 1);
  };

  walk(set.tree, 0);
  return rows;
}

/**
 * Build connected page sets from pageLinks cards and an active guest nav (ルート).
 * Publish status is not part of the link: a saved route connects draft pages too.
 * - 1 page: single
 * - 2+ pages connected by internal links or guest-nav tabs: linked (UI label: ページ連携)
 * - tree follows directed edges from a chosen root
 */
export async function listPageConnectionSetsForHotel(): Promise<PageConnectionSet[]> {
  const supabase = getBrowserSupabaseClient();
  const hotelId = await ensureUserHotelScope();
  if (!supabase || !hotelId) return [];

  type ListedPage = {
    id: string;
    title: string | null;
    slug: string;
    kind?: string | null;
    guest_shell?: unknown;
  };
  const withShell = await supabase
    .from("pages")
    .select("id,title,slug,kind,guest_shell")
    .eq("hotel_id", hotelId)
    .order("title", { ascending: true });
  let pagesData: ListedPage[] | null = (withShell.data ?? null) as ListedPage[] | null;
  let pagesError: { message?: string } | null = withShell.error;
  if (pagesError) {
    const message = typeof pagesError.message === "string" ? pagesError.message : "";
    if (!message.includes("guest_shell")) return [];
    const fallback = await supabase
      .from("pages")
      .select("id,title,slug,kind")
      .eq("hotel_id", hotelId)
      .order("title", { ascending: true });
    pagesData = (fallback.data ?? []) as ListedPage[];
    pagesError = fallback.error;
  }
  if (pagesError) return [];
  const rawPages = (pagesData ?? []).map((p) => ({
    id: p.id,
    title: p.title ?? "",
    slug: p.slug,
    kind: (p.kind === "stamp" ? "stamp" : "guide") as "guide" | "stamp",
  }));
  if (rawPages.length === 0) return [];

  const { data: infoRows } = await supabase
    .from("informations")
    .select("slug,status")
    .eq("hotel_id", hotelId);
  const slugPublished = new Map<string, boolean>();
  for (const row of infoRows ?? []) {
    const r = row as { slug: string; status: string };
    slugPublished.set(r.slug, r.status === "published");
  }
  const pageIds = rawPages.map((p) => p.id);
  const { data: previewCardRows, error: previewCardsError } = await supabase
    .from("cards")
    .select("page_id,type,content,order")
    .in("page_id", pageIds)
    .order("order", { ascending: true });

  const cardsByPageId = new Map<string, Array<{ type: string; content: Record<string, unknown>; order: number }>>();
  if (!previewCardsError) {
    for (const row of (previewCardRows ?? []) as CardLinkRow[]) {
      if (!row.page_id || typeof row.type !== "string") continue;
      const list = cardsByPageId.get(row.page_id) ?? [];
      list.push({
        type: row.type,
        content: row.content ?? {},
        order: typeof row.order === "number" ? row.order : list.length,
      });
      cardsByPageId.set(row.page_id, list);
    }
  }

  const pages: PageRow[] = rawPages.map((p) => ({
    ...p,
    publishStatus: slugPublished.get(p.slug) === true ? "published" : "draft",
    previewCards: cardsByPageId.get(p.id) ?? [],
  }));

  const slugToId = new Map(pages.map((p) => [p.slug, p.id]));
  const idToPage = new Map(pages.map((p) => [p.id, p]));
  const undirected = new Map<string, Set<string>>();
  const directedOut = new Map<string, Set<string>>();
  const directedIn = new Map<string, Set<string>>();
  const graph: DirectedPageGraph = { undirected, directedOut, directedIn };
  for (const p of pages) {
    undirected.set(p.id, new Set<string>());
    directedOut.set(p.id, new Set<string>());
    directedIn.set(p.id, new Set<string>());
  }

  if (!previewCardsError) {
    const linkCards = ((previewCardRows ?? []) as CardLinkRow[]).filter((row) => row.type === "pageLinks");
    for (const row of linkCards) {
      linkPageLinksCard(graph, row.page_id, row.content, slugToId);
    }
  }
  for (const row of (pagesData ?? []) as Array<{ id: string; guest_shell?: unknown }>) {
    linkActiveGuestShell(graph, row.id, row.guest_shell, slugToId);
  }

  const visited = new Set<string>();
  const sets: PageConnectionSet[] = [];
  const sortedIds = [...pageIds].sort((a, b) => comparePageTitle(idToPage.get(a), idToPage.get(b)));

  for (const startId of sortedIds) {
    if (visited.has(startId)) continue;
    const stack = [startId];
    const groupIds: string[] = [];
    visited.add(startId);
    while (stack.length > 0) {
      const cur = stack.pop() as string;
      groupIds.push(cur);
      for (const next of undirected.get(cur) ?? []) {
        if (visited.has(next)) continue;
        visited.add(next);
        stack.push(next);
      }
    }
    const groupIdSet = new Set(groupIds);
    const rootId = pickConnectionRootId(groupIds, directedOut, directedIn, idToPage);
    const tree = buildConnectionTree(rootId, groupIdSet, directedOut, idToPage);
    const orderedIds: string[] = [];
    const collect = (node: PageConnectionTreeNode) => {
      orderedIds.push(node.pageId);
      for (const child of node.children) collect(child);
    };
    collect(tree);
    const groupPages = orderedIds
      .map((id) => idToPage.get(id))
      .filter((p): p is PageRow => Boolean(p));
    if (groupPages.length === 0) continue;
    const root = idToPage.get(rootId) ?? groupPages[0]!;
    const isLinked = groupPages.length > 1;
    sets.push({
      id: `set-${root.id}`,
      name: isLinked ? `${root.title || "ページ連携"} セット` : (root.title || "単発ページ"),
      mode: isLinked ? "linked" : "single",
      pageCount: groupPages.length,
      rootPageId: root.id,
      pages: groupPages,
      tree,
    });
  }

  return sets.sort((a, b) => {
    if (a.mode !== b.mode) return a.mode === "linked" ? -1 : 1;
    return a.name.localeCompare(b.name, "ja");
  });
}

/** Delete a card-based page and its cards. Fails if page is not in current hotel scope. */
export async function deletePage(pageId: string): Promise<void> {
  const now = Date.now();
  if (deletePageGlobalLockUntil > now) {
    // Ignore duplicated delete operations fired almost simultaneously.
    return;
  }
  const inflight = deletePageInFlight.get(pageId);
  if (inflight) {
    return inflight;
  }

  const run = async (): Promise<void> => {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) throw new Error("Supabase設定が未完了です");
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) throw new Error("施設が選択されていません");
  if (!pageId || typeof pageId !== "string" || !isSupabaseId(pageId)) {
    throw new Error("不正なページIDです");
  }

  const { data: page, error: fetchError } = await supabase
    .from("pages")
    .select("id,slug")
    .eq("id", pageId)
    .eq("hotel_id", hotelId)
    .maybeSingle();
  if (fetchError || !page) throw toError(fetchError ?? new Error("Not found"), "ページが見つかりません");

  const nowIso = new Date().toISOString();
  const { error: infoSyncError } = await supabase
    .from("informations")
    .update({
      status: "draft",
      publish_at: null,
      unpublish_at: nowIso,
      updated_at: nowIso,
    })
    .eq("hotel_id", hotelId)
    .eq("slug", page.slug)
    .eq("status", "published");
  if (infoSyncError) {
    throw toError(infoSyncError, "公開状態の同期解除に失敗しました");
  }

  const { error: cardsError } = await supabase.from("cards").delete().eq("page_id", pageId);
  if (cardsError) throw toError(cardsError, "カードの削除に失敗しました");
  const { data: deletedPages, error: pageError } = await supabase
    .from("pages")
    .delete()
    .eq("id", pageId)
    .eq("hotel_id", hotelId)
    .select("id");
  if (pageError) throw toError(pageError, "ページの削除に失敗しました");
  if (!deletedPages || deletedPages.length !== 1) {
    throw new Error("削除対象ページの特定に失敗しました。再読み込みして再試行してください。");
  }
  };

  const promise = run().finally(() => {
    deletePageInFlight.delete(pageId);
    deletePageGlobalLockUntil = Date.now() + 1500;
  });
  deletePageInFlight.set(pageId, promise);
  return promise;
}

/** Update title of a card-based page in current hotel scope. */
export async function updatePageTitle(pageId: string, title: string): Promise<void> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) throw new Error("Supabase設定が未完了です");
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) throw new Error("施設が選択されていません");

  const normalizedTitle = title.trim();
  if (!normalizedTitle) {
    throw new Error("ページ名を入力してください。");
  }
  const { data: existingPages, error: existingPagesError } = await supabase
    .from("pages")
    .select("id,title")
    .eq("hotel_id", hotelId);
  if (existingPagesError) throw toError(existingPagesError, "既存ページの確認に失敗しました");
  const normalizedLower = normalizedTitle.toLocaleLowerCase("ja-JP");
  const hasDuplicateTitle = (existingPages ?? []).some(
    (row) =>
      String(row.id) !== pageId &&
      String(row.title ?? "").trim().toLocaleLowerCase("ja-JP") === normalizedLower
  );
  if (hasDuplicateTitle) {
    throw new Error("同名のページが既に存在します。別のタイトルを入力してください。");
  }
  const { error } = await supabase
    .from("pages")
    .update({ title: normalizedTitle })
    .eq("id", pageId)
    .eq("hotel_id", hotelId);

  if (error) throw toError(error, "ページ名の更新に失敗しました");
}

/** Delete all pages (and cards) in current hotel scope. */
export async function deleteAllPagesForHotel(): Promise<{ deletedPages: number }> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) throw new Error("Supabase設定が未完了です");
  const hotelId = await ensureUserHotelScope();
  if (!hotelId) throw new Error("施設が選択されていません");

  const { data: rows, error: fetchError } = await supabase
    .from("pages")
    .select("id")
    .eq("hotel_id", hotelId);
  if (fetchError) throw toError(fetchError, "ページ一覧の取得に失敗しました");

  const pageIds = (rows ?? []).map((row) => row.id as string).filter(Boolean);
  if (pageIds.length === 0) {
    return { deletedPages: 0 };
  }

  const { error: cardsError } = await supabase.from("cards").delete().in("page_id", pageIds);
  if (cardsError) throw toError(cardsError, "カードの全削除に失敗しました");

  const { error: pageError } = await supabase.from("pages").delete().eq("hotel_id", hotelId);
  if (pageError) throw toError(pageError, "ページの全削除に失敗しました");

  await appendAuditLog({
    hotelId,
    action: "page.deleted_all",
    message: `ページを全削除しました（${pageIds.length}件）`,
    targetType: "page",
    metadata: { deletedCount: pageIds.length },
  });

  return { deletedPages: pageIds.length };
}

export async function getPage(pageId: string): Promise<PageRow | null> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("pages")
    .select("id,title,slug,kind")
    .eq("id", pageId)
    .maybeSingle();
  if (error || !data) return null;
  return {
    id: data.id,
    title: data.title,
    slug: data.slug,
    kind: data.kind === "stamp" ? "stamp" : "guide",
  };
}

export async function getPageCards(pageId: string): Promise<PageCardRow[]> {
  const supabase = getBrowserSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("cards")
    .select("id,type,content,order")
    .eq("page_id", pageId)
    .order("order", { ascending: true });
  if (error) return [];
  return (data ?? []) as PageCardRow[];
}

/** Page with cards array in display order. Card-based page structure. */
export type PageWithCards = { id: string; title: string; cards: ReturnType<typeof rowToCard>[] };

export async function getPageWithCards(pageId: string): Promise<PageWithCards | null> {
  const [page, rows] = await Promise.all([getPage(pageId), getPageCards(pageId)]);
  if (!page) return null;
  const cards = rows.map(rowToCard);
  return { id: page.id, title: page.title, cards };
}

export type EditorCardForSave = {
  id: string;
  type: string;
  content: Record<string, unknown>;
  style?: Record<string, unknown>;
  order: number;
};

/**
 * Persist cards to Supabase. Updates existing (by UUID id), inserts new (nanoid), deletes removed.
 * Returns map of client id -> server id for newly inserted cards so the store can be updated.
 * For live-ops cards, page.ops is authoritative: autosave stamps ops onto card content and
 * never lets a stale in-memory level/note/updatedAt clobber the ops store.
 */
export async function savePageCards(
  pageId: string,
  cards: EditorCardForSave[],
  options?: { pageStyle?: PageStyleForSave | null; allowEmpty?: boolean }
): Promise<{
  updatedIds: Record<string, string>;
  /** cardId → content after live-ops overlay (when ops differed from local). */
  liveOpsContentById: Record<string, Record<string, unknown>>;
  /** @deprecated Alias of liveOpsContentById (breakfast-only naming). */
  breakfastCrowdContentById: Record<string, Record<string, unknown>>;
}> {
  const supabase = getBrowserSupabaseClient();
  const updatedIds: Record<string, string> = {};
  const liveOpsContentById: Record<string, Record<string, unknown>> = {};
  if (!supabase) {
    return { updatedIds, liveOpsContentById, breakfastCrowdContentById: liveOpsContentById };
  }

  const existing = await getPageCards(pageId);
  /** Avoid wiping DB when autosave/navigation races deliver an empty in-memory store. */
  if (cards.length === 0 && existing.length > 0 && !options?.allowEmpty) {
    return { updatedIds, liveOpsContentById, breakfastCrowdContentById: liveOpsContentById };
  }
  const storeIds = new Set(cards.map((c) => c.id));

  const pageStyle = options?.pageStyle;
  const hasPageStyle =
    !!pageStyle &&
    typeof pageStyle === "object" &&
    !Array.isArray(pageStyle) &&
    (pageStyle.background != null || pageStyle.headerTitle != null);

  const keysNeeded = new Set<LiveOpsKey>();
  for (const c of cards) {
    const key = liveOpsKeyForCardType(c.type);
    if (key) keysNeeded.add(key);
  }
  const opsByKey: Partial<Record<LiveOpsKey, LiveOpsStatus | null>> = {};
  await Promise.all(
    [...keysNeeded].map(async (key) => {
      opsByKey[key] = await resolvePageLiveOps(pageId, key, {
        cardRows: [
          ...cards
            .filter((c) => liveOpsKeyForCardType(c.type) === key)
            .map((c) => ({ content: c.content })),
          ...existing
            .filter((r) => liveOpsKeyForCardType(r.type) === key)
            .map((r) => ({ content: r.content })),
        ],
        fetchCardRows: async () =>
          existing
            .filter((r) => liveOpsKeyForCardType(r.type) === key)
            .map((r) => ({ content: r.content })),
      }).catch(() => null);
    }),
  );

  for (let index = 0; index < cards.length; index += 1) {
    const card = cards[index];
    let contentBase = normalizeCardWidthModeContent(card.type, { ...card.content });
    delete contentBase[PAGE_STYLE_KEY];

    const opsKey = liveOpsKeyForCardType(card.type);
    if (opsKey) {
      const ops = opsByKey[opsKey];
      if (ops) {
        const before = contentBase;
        contentBase = overlayLiveOpsStatusOnContent(contentBase, ops);
        if (
          contentBase.level !== before.level ||
          contentBase.updatedAt !== before.updatedAt ||
          contentBase.note !== before.note
        ) {
          liveOpsContentById[card.id] = {
            level: contentBase.level,
            note: contentBase.note,
            updatedAt: contentBase.updatedAt,
          };
        }
      } else {
        contentBase.level = coerceLiveOpsLevel(contentBase.level);
      }
    }

    const contentWithPageStyle =
      hasPageStyle && index === 0
        ? { ...contentBase, [PAGE_STYLE_KEY]: pageStyle }
        : contentBase;
    const contentToSave =
      card.style != null && Object.keys(card.style).length > 0
        ? { ...contentWithPageStyle, [STYLE_KEY]: card.style }
        : contentWithPageStyle;

    if (isSupabaseId(card.id)) {
      const { error } = await supabase
        .from("cards")
        .update({ type: card.type, content: contentToSave, order: card.order })
        .eq("id", card.id);
      if (error) throw toError(error, "カードの更新に失敗しました");
    } else {
      const { data: inserted, error } = await supabase
        .from("cards")
        .insert({
          page_id: pageId,
          type: card.type,
          content: contentToSave,
          order: card.order,
        })
        .select("id")
        .single();
      if (error) throw toError(error, "カードの追加に失敗しました");
      if (inserted?.id) updatedIds[card.id] = inserted.id as string;
    }
  }

  const toDelete = existing.filter((r) => !storeIds.has(r.id));
  for (const row of toDelete) {
    await supabase.from("cards").delete().eq("id", row.id);
  }

  return { updatedIds, liveOpsContentById, breakfastCrowdContentById: liveOpsContentById };
}
