import { appTemplateSamples } from "./app-template-samples";
import type { SupportedLocale } from "./localized-content";
import { normalizeMarketplaceTemplateCardContent, TEMPLATE_MARKETPLACE_CATEGORY_FALLBACKS } from "./template-preview";
import { localizeTemplatePreviewContent } from "./template-preview-locale";

// Use each starter's existing sample content and lead with the blocks guests need first.
const openingBlocks: Readonly<Record<string, readonly string[]>> = {
  "travel-itinerary": ["schedule", "map"],
  "travel-weekend": ["welcome", "steps"],
  "travel-group": ["hero", "schedule"],
  "travel-camp-outdoor": ["checklist", "map"],
  "oshi-live-set": ["schedule", "checklist"],
  "oshi-fan-meet": ["welcome", "steps"],
  "oshi-link-hub": ["hero", "pageLinks"],
  "oshi-offline-meetup": ["notice", "schedule", "map"],
  "personal-date-plan": ["schedule", "hero"],
  "personal-link-collection": ["welcome", "pageLinks"],
  "personal-event-guide": ["schedule", "map"],
  "personal-wedding-party": ["hero", "schedule", "map"],
  "personal-housewarming": ["welcome", "map", "checklist"],
  "food-kitchen-car-today": ["open_status", "tabs_info", "map"],
  "food-truck-weekly": ["schedule", "welcome"],
  "food-festival-stall": ["map", "steps"],
  "food-preorder-pickup": ["welcome", "schedule", "checklist"],
  "food-cafe-popup": ["tabs_info", "hero"],
  "lightbiz-salon": ["tabs_info", "steps"],
  "lightbiz-fitness-studio": ["schedule", "welcome"],
  "lightbiz-classroom": ["schedule", "highlight"],
  "lightbiz-popup-shop": ["gallery", "open_status"],
  "lightbiz-office-visit": ["steps", "map"],
  "lightbiz-freelance-portfolio": ["hero", "tabs_info"],
};

export function prepareAppTemplateCards(
  template: Parameters<typeof normalizeMarketplaceTemplateCardContent>[2],
  cards: { type: string; order?: number; content?: Record<string, unknown> }[],
  locale: SupportedLocale,
) {
  const slug = template.slug;
  const opening = slug && Object.hasOwn(openingBlocks, slug) ? openingBlocks[slug] : undefined;
  if (!opening) return null;

  const remaining = [...cards].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const lead = opening.flatMap((type) => {
    const index = remaining.findIndex((card) => card.type === type);
    return index < 0 ? [] : remaining.splice(index, 1);
  });
  const sample = appTemplateSamples[slug as keyof typeof appTemplateSamples];
  const isPhotoFirst = lead[0]?.type === "hero";
  const first = isPhotoFirst ? lead.splice(0, 1) : [];
  // A custom checklist or menu replaces the first generic block of the same kind.
  const replaceIndex = lead.findIndex((card) => card.type === sample.type);
  if (replaceIndex >= 0) lead.splice(replaceIndex, 1);
  const fallback = TEMPLATE_MARKETPLACE_CATEGORY_FALLBACKS[template.category ?? ""] ??
    TEMPLATE_MARKETPLACE_CATEGORY_FALLBACKS.travel;

  // Starter shortcuts are placeholders. Keep them available to edit after the sample content.
  return [
    ...first,
    sample,
    ...lead,
    ...remaining.filter((card) => card.type !== "pageLinks"),
    ...remaining.filter((card) => card.type === "pageLinks"),
  ].map(({ type, content }, order) => ({
    type,
    order,
    content: localizeTemplatePreviewContent(
      normalizeMarketplaceTemplateCardContent(type, content, template, fallback),
      locale,
    ),
  }));
}
