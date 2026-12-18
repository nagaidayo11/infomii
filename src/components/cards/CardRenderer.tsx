"use client";

import type { EditorCard } from "@/components/editor/types";
import { cardInnerSurfaceOverridden, getBlockStyle } from "@/components/editor/types";
import { useLocale } from "@/components/locale-context";
import { getLocalizedContent } from "@/lib/localized-content";
import { HeroCard } from "./HeroCard";
import { HeroSliderCard } from "./HeroSliderCard";
import { HeadingBodyCard } from "./HeadingBodyCard";
import { InfoCard } from "./InfoCard";
import { HighlightCard } from "./HighlightCard";
import { ActionCard } from "./ActionCard";
import { WelcomeCard } from "./WelcomeCard";
import { CheckoutCard } from "./CheckoutCard";
import { NearbyCard } from "./NearbyCard";
import { NoticeCard } from "./NoticeCard";
import { FacilityInfoRowsCard } from "./FacilityInfoRowsCard";
import { MapCard } from "./MapCard";
import { EmergencyCard } from "./EmergencyCard";
import { TextCard } from "./TextCard";
import { IconCard } from "./IconCard";
import { ImageCard } from "./ImageCard";
import { VideoCard } from "./VideoCard";
import { ButtonCard } from "./ButtonCard";
import { FaqCard } from "./FaqCard";
import { ScheduleCard } from "./ScheduleCard";
import { MenuCard } from "./MenuCard";
import { GalleryCard } from "./GalleryCard";
import { DividerCard } from "./DividerCard";
import { PageLinksCard } from "./PageLinksCard";
import { IconAccordionCard } from "./IconAccordionCard";
import { IconShortcutsCard } from "./IconShortcutsCard";
import { ImageTilesCard } from "./ImageTilesCard";
import { StoryBandCard } from "./StoryBandCard";
import { PhotoSplitCard } from "./PhotoSplitCard";
import { EditorialCoverCard } from "./EditorialCoverCard";
import { DayTimelineCard } from "./DayTimelineCard";
import { ScrollCardsCard } from "./ScrollCardsCard";
import { SectionTitleCard } from "./SectionTitleCard";
import { PhotoCompareCard } from "./PhotoCompareCard";
import { QuoteCard } from "./QuoteCard";
import { ChecklistCard } from "./ChecklistCard";
import { StepsCard } from "./StepsCard";
import { CompareCard } from "./CompareCard";
import { KpiCard } from "./KpiCard";
import { SpaceCard } from "./SpaceCard";
import { CampaignTimerCard } from "./CampaignTimerCard";
import { TabsInfoCard } from "./TabsInfoCard";
import { NoticeTickerCard } from "./NoticeTickerCard";
import { CouponCard } from "./CouponCard";
import { AccordionInfoCard } from "./AccordionInfoCard";
import { OpenStatusCard } from "./OpenStatusCard";
import { BreakfastCrowdCard } from "./BreakfastCrowdCard";
import { DinnerCrowdCard } from "./DinnerCrowdCard";
import { SpaCrowdCard } from "./SpaCrowdCard";
import { SocialLinksCard } from "./SocialLinksCard";
import { ContactHubCard } from "./ContactHubCard";
import { ProgressStepsCard } from "./ProgressStepsCard";
import { EmergencyBannerCard } from "./EmergencyBannerCard";
import { ScheduledBannerCard } from "./ScheduledBannerCard";
import { MenuCategoriesCard } from "./MenuCategoriesCard";
import { DailySpecialCard } from "./DailySpecialCard";
import { DrinkMenuCard } from "./DrinkMenuCard";
import { SalonServiceMenuCard } from "./SalonServiceMenuCard";
import { ComboSetMenuCard } from "./ComboSetMenuCard";
import { MenuGridCard } from "./MenuGridCard";
import { MenuSheetSyncCard } from "./MenuSheetSyncCard";
import { MenuTimeBandCard } from "./MenuTimeBandCard";
import { guestCardChromeClass, normalizeCardWidthModeContent } from "@/lib/editor/card-width-mode";

type SingleCardRendererProps = {
  card: EditorCard;
  isSelected?: boolean;
  showSpaceLabel?: boolean;
  businessFeaturesEnabled?: boolean;
};

function hasNonEmptyTextValue(value: unknown): boolean {
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.some((item) => hasNonEmptyTextValue(item));
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).some((child) => hasNonEmptyTextValue(child));
  }
  return false;
}

function shouldHideEmptyCard(card: EditorCard): boolean {
  // Layout-only blocks must stay visible even without text content.
  if (card.type === "space" || card.type === "divider") return false;
  return !hasNonEmptyTextValue(card.content);
}

function isLocalizedObject(value: unknown): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    ("ja" in (value as Record<string, unknown>) ||
      "en" in (value as Record<string, unknown>) ||
      "zh" in (value as Record<string, unknown>) ||
      "ko" in (value as Record<string, unknown>))
  );
}

function resolveContentByLocale(value: unknown, locale: string): unknown {
  if (isLocalizedObject(value)) {
    return getLocalizedContent(value as { ja?: string; en?: string; zh?: string; ko?: string }, locale);
  }
  if (Array.isArray(value)) {
    return value.map((item) => resolveContentByLocale(item, locale));
  }
  if (value && typeof value === "object") {
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      next[k] = resolveContentByLocale(v, k === "imageSrc" ? "ja" : locale);
    }
    return next;
  }
  return value;
}

/**
 * Renders a single card by type. Used by CardRenderer for both single and list modes.
 */
function SingleCardRenderer({
  card,
  isSelected = false,
  showSpaceLabel = false,
  businessFeaturesEnabled = false,
}: SingleCardRendererProps) {
  const locale = useLocale();
  const resolvedCard: EditorCard = {
    ...card,
    content: resolveContentByLocale(normalizeCardWidthModeContent(card.type, card.content), locale) as Record<string, unknown>,
  };

  if (shouldHideEmptyCard(resolvedCard)) return null;

  switch (resolvedCard.type) {
    case "hero":
      return <HeroCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "hero_slider":
      return <HeroSliderCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "heading_body":
      return <HeadingBodyCard card={resolvedCard} isSelected={isSelected} />;
    case "info":
      return <InfoCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "highlight":
      return <HighlightCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "action":
      return <ActionCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "welcome":
      return <WelcomeCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "wifi":
    case "breakfast":
    case "spa":
    case "parking":
    case "laundry":
    case "taxi":
    case "restaurant":
      return <FacilityInfoRowsCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "checkout":
      return <CheckoutCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "notice":
      return <NoticeCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "nearby":
      return <NearbyCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "map":
      return <MapCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "pageLinks":
      return <PageLinksCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "iconAccordion":
      return <IconAccordionCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "icon_shortcuts":
      return <IconShortcutsCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "image_tiles":
      return <ImageTilesCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "storyBand":
      return <StoryBandCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "photoSplit":
      return <PhotoSplitCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "editorialCover":
      return <EditorialCoverCard card={resolvedCard} locale={locale} />;
    case "dayTimeline":
      return <DayTimelineCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "scrollCards":
      return <ScrollCardsCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "sectionTitle":
      return <SectionTitleCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "photoCompare":
      return <PhotoCompareCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "button":
      return <ButtonCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "image":
      return <ImageCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "video":
      return <VideoCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "gallery":
      return <GalleryCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "faq":
      return <FaqCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "faq_search":
      // Deprecated duplicate of faq — keep rendering for unpublished legacy rows.
      return <FaqCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "emergency":
      return <EmergencyCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "text":
      return <TextCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "icon":
      return <IconCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "schedule":
      return (
        <ScheduleCard
          card={resolvedCard}
          isSelected={isSelected}
          locale={locale}
          businessFeaturesEnabled={businessFeaturesEnabled}
        />
      );
    case "menu":
      return <MenuCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "divider":
      return <DividerCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "quote":
      return <QuoteCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "checklist":
      return <ChecklistCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "steps":
      return <StepsCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "compare":
      return <CompareCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "kpi":
      return <KpiCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "space":
      return <SpaceCard card={resolvedCard} isSelected={isSelected} showLabel={showSpaceLabel} />;
    case "campaign_timer":
      return <CampaignTimerCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "tabs_info":
      return <TabsInfoCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "notice_ticker":
      return <NoticeTickerCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "coupon":
      return <CouponCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "accordion_info":
      return <AccordionInfoCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "open_status":
      return <OpenStatusCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "breakfast_crowd":
      return <BreakfastCrowdCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "dinner_crowd":
      return <DinnerCrowdCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "spa_crowd":
      return <SpaCrowdCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "social_links":
      return <SocialLinksCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "contact_hub":
      return <ContactHubCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "progress_steps":
      return <ProgressStepsCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "emergency_banner":
      return <EmergencyBannerCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "scheduled_banner":
      return <ScheduledBannerCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "menu_categories":
      return <MenuCategoriesCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "daily_special":
      return <DailySpecialCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "drink_menu":
      return <DrinkMenuCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "salon_service_menu":
      return <SalonServiceMenuCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "combo_set_menu":
      return <ComboSetMenuCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "menu_grid":
      return <MenuGridCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "menu_sheet_sync":
      return <MenuSheetSyncCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    case "menu_time_band":
      return <MenuTimeBandCard card={resolvedCard} isSelected={isSelected} locale={locale} />;
    default:
      return <TextCard card={resolvedCard as EditorCard} isSelected={isSelected} locale={locale} />;
  }
}

export type CardRendererSingleProps = {
  card: EditorCard;
  isSelected?: boolean;
  showSpaceLabel?: boolean;
};

export type CardRendererListProps = {
  cards: EditorCard[];
  selectedCardId?: string | null;
  showSpaceLabel?: boolean;
  businessFeaturesEnabled?: boolean;
  /** Staggered pop-in on each card. Off for one-shot surfaces (template preview). */
  appearAnimation?: boolean;
};

export type CardRendererProps = CardRendererSingleProps | CardRendererListProps;

function isListProps(props: CardRendererProps): props is CardRendererListProps {
  return "cards" in props && Array.isArray(props.cards);
}

/**
 * CardRenderer: render a single card or a list of cards (using cards.map()).
 * Supports: hero, info, highlight, action, welcome, wifi→info, breakfast→highlight,
 * checkout, notice, nearby, map, button, image, gallery, faq, emergency, laundry, taxi, restaurant, spa.
 */
export function CardRenderer(props: CardRendererProps) {
  if (isListProps(props)) {
    const {
      cards,
      selectedCardId = null,
      showSpaceLabel = false,
      businessFeaturesEnabled = false,
      appearAnimation = true,
    } = props;
    const sorted = [...cards].sort((a, b) => a.order - b.order);
    return (
      <>
        {sorted.map((card, idx) => {
          const blockStyle = getBlockStyle(card);
          const textColor =
            card.style && typeof card.style === "object" && typeof card.style.textColor === "string"
              ? card.style.textColor
              : undefined;
          return (
            <div
              key={card.id}
              data-guest-card-id={card.id}
              className={
                (textColor ? "editor-card-colorized " : "") +
                (cardInnerSurfaceOverridden(card.style) ? "editor-inner-surface-overridden " : "") +
                (typeof card.style?.titleGradientTo === "string" && card.style.titleGradientTo.trim()
                  ? "block-title-gradient "
                  : "") +
                guestCardChromeClass(card) +
                (appearAnimation ? " ui-pop-appear" : "")
              }
              style={{
                ...blockStyle,
                ...(textColor
                  ? ({
                      ["--editor-card-text-color"]: textColor,
                    } as Record<string, string>)
                  : {}),
                ...(appearAnimation ? { animationDelay: `${Math.min(idx, 5) * 40}ms` } : {}),
              }}
            >
              <SingleCardRenderer
                card={card}
                isSelected={selectedCardId === card.id}
                showSpaceLabel={showSpaceLabel}
                businessFeaturesEnabled={businessFeaturesEnabled}
              />
            </div>
          );
        })}
      </>
    );
  }

  const { card, isSelected = false, showSpaceLabel = false } = props;
  return <SingleCardRenderer card={card} isSelected={isSelected} showSpaceLabel={showSpaceLabel} />;
}
