import type { EditorCard } from "@/components/editor/types";
import { isMediaCardType } from "@/components/editor/types";

export type CardWidthMode = "inset" | "full";

function coerceWidthModeToken(value: unknown): CardWidthMode | null {
  if (value === "full" || value === "inset") return value;
  // Batch-translate used to wrap enum strings as { ja, en, zh, ko }.
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const entry of Object.values(value as Record<string, unknown>)) {
      if (entry === "full" || entry === "inset") return entry;
    }
  }
  return null;
}

/**
 * Default is inset (with page gutter). Explicit `"full"` is edge-to-edge.
 * Pass `fallback` for media heroes (typically `"full"`) so missing widthMode
 * matches new-card defaults / seed templates.
 */
export function readCardWidthMode(
  content: unknown,
  fallback: CardWidthMode = "inset",
): CardWidthMode {
  if (!content || typeof content !== "object") return fallback;
  return coerceWidthModeToken((content as { widthMode?: unknown }).widthMode) ?? fallback;
}

/** Heal corrupted / missing widthMode into a plain enum string before persist. */
export function normalizeCardWidthModeContent(
  type: string,
  content: Record<string, unknown>,
): Record<string, unknown> {
  if (type === "tabs_info") {
    const mode = readTabsInfoImageWidthMode(content);
    return content.imageWidthMode == null || content.imageWidthMode === mode
      ? content
      : { ...content, imageWidthMode: mode };
  }
  if (type === "hero_slider") {
    const mode = readCardWidthMode(content, "inset");
    if (content.widthMode === mode) return content;
    return { ...content, widthMode: mode };
  }
  if (type !== "hero") return content;
  const mode = readCardWidthMode(content, "full");
  if (content.widthMode === mode) return content;
  return { ...content, widthMode: mode };
}

/**
 * Tabs-info image width (block-level, shared by every tab).
 * Defaults to inset so existing pages keep their card gutter.
 */
export function readTabsInfoImageWidthMode(content: unknown): CardWidthMode {
  if (!content || typeof content !== "object") return "inset";
  const raw = (content as { imageWidthMode?: unknown }).imageWidthMode;
  return coerceWidthModeToken(raw) ?? "inset";
}

export function isCardFullBleed(card: Pick<EditorCard, "type" | "content">): boolean {
  if (card.type === "editorialCover") return true;
  if (card.type === "image_tiles" && (card.content as { layout?: unknown } | undefined)?.layout === "poster") {
    return true;
  }
  if (card.type === "tabs_info") {
    return readTabsInfoImageWidthMode(card.content) === "full";
  }
  if (card.type === "hero_slider") {
    // Title sits above the photo, so the pair stays in the page gutter unless set to full.
    return readCardWidthMode(card.content, "inset") === "full";
  }
  if (card.type !== "hero") return false;
  // Heroes default to full-bleed (same as defaultContent / marketplace seeds).
  return readCardWidthMode(card.content, "full") === "full";
}

/**
 * Prefer positive inset margins over negative-margin “breakout”
 * (which gets clipped by overflow-x-hidden phone frames).
 * Margin lives in `.card-content-inset` (globals.css) so Tailwind
 * need not parse `var(..., fallback)` commas in arbitrary classes.
 */
export const CARD_INSET_GUTTER_CLASS = "card-content-inset";

export const CARD_FULL_BLEED_CLASS = "card-full-bleed w-full max-w-none";

/** Info / default inset surface (radius + light border/shadow). */
export const GUEST_CARD_SURFACE_CLASS = "guest-card-surface";

/** Media / live-ops: outer radius only — fill/border stay on the block. */
export const GUEST_CARD_SURFACE_MEDIA_CLASS = "guest-card-surface-media";

/** Heroes sit under the guest header — keep the top edge square. */
export const GUEST_HERO_FLUSH_TOP_CLASS = "guest-hero-flush-top";

export function isHeroCardType(type: string | undefined): boolean {
  return type === "hero" || type === "hero_slider";
}

/** Shared inner padding (`--guest-card-pad-x` / `--guest-card-pad-y`). */
export const GUEST_CARD_PAD_CLASS = "guest-card-pad";

/** Slightly tighter vertical pad (`--guest-card-pad-y-sm`). */
export const GUEST_CARD_PAD_SM_CLASS = "guest-card-pad-sm";

/** Vertical stack gap between guest cards (`--guest-stack-gap`). */
export const GUEST_CARD_STACK_CLASS = "guest-card-stack";

/** Flush / full-bleed stacks (`--guest-stack-gap-flush`). */
export const GUEST_CARD_STACK_FLUSH_CLASS = "guest-card-stack guest-card-stack-flush";

const LAYOUT_ONLY_CARD_TYPES = new Set(["space", "divider"]);

const STATUS_BAND_CARD_TYPES = new Set(["breakfast_crowd", "dinner_crowd", "spa_crowd"]);

/**
 * Width + surface chrome for a guest card wrapper.
 * Full-bleed: edge-to-edge square. Layout-only: gutter only.
 * Media / live-ops: gutter + radius. Info/default: gutter + surface.
 */
export function guestCardChromeClass(card: Pick<EditorCard, "type" | "content">): string {
  if (isCardFullBleed(card)) return CARD_FULL_BLEED_CLASS;
  if (LAYOUT_ONLY_CARD_TYPES.has(card.type)) return CARD_INSET_GUTTER_CLASS;
  if (isMediaCardType(card.type) || STATUS_BAND_CARD_TYPES.has(card.type)) {
    // Inset media keeps rounded corners on all sides. Full-bleed heroes use
    // CARD_FULL_BLEED_CLASS above (square / flush-top handled on the frame itself).
    return `${CARD_INSET_GUTTER_CLASS} ${GUEST_CARD_SURFACE_MEDIA_CLASS}`;
  }
  return `${CARD_INSET_GUTTER_CLASS} ${GUEST_CARD_SURFACE_CLASS}`;
}
