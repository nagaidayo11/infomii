"use client";

import { DEFAULT_PHONE } from "../../lib/default-phone";
import { useSiteText } from "@/components/SiteLanguage";

import { readEditorText, writeEditorSource } from "@/lib/localized-content";
import { editorDefaultLabel } from "@/lib/editor/localize-card-defaults";
import { getEditorContentLocale, setEditorContentLocale } from "@/components/editor/editor-content-locale";
import { useSiteLanguage } from "@/components/SiteLanguage";
import { BRAND_ACCENT } from "@/lib/brand-accent";
import { useRef, useEffect, useState } from "react";
import { EDITOR_FONT_OPTIONS } from "@/lib/editor-font-options";
import { getLocalizedContent, readStoredColor } from "@/lib/localized-content";
import { listPagesForHotel, type PageRow } from "@/lib/storage";
import type { LocalizedString } from "@/lib/localized-content";
import { PageHelp } from "@/components/help/PageHelp";
import { FIELD_HELP } from "@/lib/page-help-content";
import { Input } from "@/components/ui/Input";
import { ColorField, DEFAULT_BODY_COLOR, DEFAULT_BOX_COLOR, DEFAULT_TITLE_COLOR } from "./ColorField";
import { INFO_TONE_FIELD } from "@/components/cards/desk-tone";
import { ImageUpload } from "./ImageUpload";
import { ImageFramingControl } from "./ImageFramingControl";
import { VideoUpload } from "./VideoUpload";
import { IconTokenSelect } from "./IconTokenSelect";
import type { EditorCard } from "./types";
import { BUSINESS_ONLY_CARD_TYPES, PRO_AND_ABOVE_CARD_TYPES } from "./types";
import { getCardTypeLabel, type LibraryAudience } from "@/lib/editor/card-library-config";
import { HERO_SLIDER_MAX_ITEMS, createDefaultHeroSliderSlide } from "./types";
import { createPersonalHeroSliderSlide } from "@/lib/editor/card-defaults-personal";
import { readCardWidthMode, readTabsInfoImageWidthMode } from "@/lib/editor/card-width-mode";
import { heroDefaultTextColors, readHeroLayout } from "@/lib/editor/hero-layout";
import { readWelcomeLayout } from "@/lib/editor/welcome-layout";
import { isFacilityInfoType } from "@/lib/editor/facility-info-presets";
import {
  PHOTO_SPLIT_MAX_ITEMS,
  createEmptyPhotoSplitItem,
  isPhotoSplitAlign,
  isPhotoSplitMark,
  isPhotoSplitMediaSize,
  isPhotoSplitVAlign,
  normalizePhotoSplitItems,
  type PhotoSplitItem,
} from "@/lib/editor/photo-split";
import { FacilityInfoSettingsFields } from "./FacilityInfoSettingsFields";
import {
  SOCIAL_PLATFORM_OPTIONS,
  defaultLabelForPlatform,
  isSocialPlatform,
  resolveSocialPlatform,
} from "@/components/cards/social-platform-icon";
import {
  LIVE_OPS_DEFINITIONS,
  LIVE_OPS_LEVELS,
  buildLiveOpsHref,
  coerceLiveOpsLevel,
  formatLiveOpsUpdatedAt,
  liveOpsKeyForCardType,
  nowLiveOpsUpdatedAt,
  readLiveOpsLevelLabels,
  readLiveOpsCustomLabel,
  saveLiveOpsStatus,
  writeLiveOpsNoteJa,
  type LiveOpsKey,
  type LiveOpsLevel,
} from "@/lib/editor/live-ops";
import { useEditor2Store } from "./store";
import Link from "next/link";
import { useClientShell } from "@/components/app-shell/useClientShell";
import { AppSegmentedControl } from "@/components/app-shell/primitives";
import { PageLinksNativeSettings } from "./PageLinksNativeSettings";
import { TabsInfoNativeSettings } from "./TabsInfoNativeSettings";
import { ScheduleNativeSettings } from "./ScheduleNativeSettings";
import {
  ChecklistNativeSettings,
  FaqNativeSettings,
  StepsNativeSettings,
} from "./ListBlockNativeSettings";
import {
  NearbyNativeSettings,
  SocialLinksNativeSettings,
  InfoNativeSettings,
} from "./ListLinkNativeSettings";
import {
  TextNativeSettings,
  HeadingBodyNativeSettings,
  ButtonNativeSettings,
  QuoteNativeSettings,
  MapNativeSettings,
  WelcomeNativeSettings,
  CheckoutNativeSettings,
  NoticeNativeSettings,
  HighlightNativeSettings,
  ContactHubNativeSettings,
  ImageNativeSettings,
  HeroNativeSettings,
  EmergencyNativeSettings,
  OpenStatusNativeSettings,
  CouponNativeSettings,
  CampaignTimerNativeSettings,
  MenuShellNativeSettings,
} from "./SimpleBlockNativeSettings";
import {
  MenuItemsNativeSettings,
  MenuTagItemsNativeSettings,
  DrinkItemsNativeSettings,
  ComboItemsNativeSettings,
} from "./MenuItemsNativeSettings";
import {
  MenuCategoriesNativeSettings,
  MenuTimeBandNativeSettings,
  MenuGridNativeSettings,
} from "./MenuComplexNativeSettings";

import { CollapsibleItemSection, useCollapsibleItemIndex } from "./CollapsibleItemSection";
import {
  StyleChoiceBar,
  StyleStepSlider,
  TEXT_ALIGN_CHOICES,
  FONT_SIZE_CHOICES,
  FONT_SIZE_BODY_CHOICES,
  FONT_WEIGHT_TITLE_CHOICES,
  FONT_WEIGHT_BODY_CHOICES,
  normalizeFontSizeChoice,
  normalizeBodyFontSizeChoice,
  normalizeFontWeightChoice,
  normalizeBodyFontWeightChoice,
  normalizeLineHeightChoice,
  normalizeTextAlignChoice,
  LINE_HEIGHT_CHOICES,
} from "./StyleChoiceBar";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition-[border-color,box-shadow] duration-150 ease-out placeholder:text-slate-400 focus:border-ds-primary focus:ring-2 focus:ring-ds-primary/20 focus:shadow-[0_0_0_3px_rgba(37,99,235,0.08)]";
const labelClass = "mb-1.5 block text-xs font-medium text-slate-500";
const hintClass = "mt-1.5 text-[11px] leading-snug text-slate-400";
const hintMutedClass = "text-[11px] leading-snug text-slate-400";
const addButtonClass =
  "rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 min-h-[34px]";
const removeButtonClass =
  "rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 min-h-[34px]";
const reorderButtonClass =
  "rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 min-h-[34px] min-w-[34px]";

const webToolBtnClass =
  "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-35";
const webToolDangerBtnClass =
  "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-35";
const checkboxRowClass =
  "flex min-h-[44px] items-center gap-2 rounded-md px-2 text-sm text-slate-700";
const checkboxInlineRowClass =
  "inline-flex min-h-[44px] items-center gap-2 rounded-md px-2 text-sm text-slate-700";
const compactGridClass = "grid grid-cols-1 gap-2.5 md:grid-cols-2";
const MENU_GRID_MIN_COLUMNS = 2;
const MENU_GRID_MAX_COLUMNS = 6;
const contentSectionId = "settings-content";
const displaySectionId = "settings-display";
const appearanceSectionId = "settings-appearance";
const appearanceTypographyId = "appearance-typography";
const appearanceSpacingId = "appearance-spacing";

function webTabClass(active: boolean) {
  return (
    "border-b-2 pb-2 text-sm transition " +
    (active
      ? "border-slate-900 font-semibold text-slate-900"
      : "border-transparent font-medium text-slate-400 hover:text-slate-600")
  );
}

function SettingsSection({
  title,
  children,
  sectionId,
  contentClassName,
}: {
  title: string;
  children: React.ReactNode;
  sectionId?: string;
  contentClassName?: string;
}) {
  const { isNativeUi } = useClientShell();
  const tr = useSiteText();
  const hideTitle = !title || (!isNativeUi && (title === "コンテンツ" || title === "見た目の調整"));
  return (
    <div
      id={sectionId}
      className={isNativeUi ? "space-y-3 scroll-mt-28" : "space-y-2.5 scroll-mt-24"}
    >
      {hideTitle ? null : (
        <h3
          className={
            isNativeUi
              ? "text-xs font-semibold uppercase tracking-wider text-slate-500 "
              : "text-[11px] font-medium text-slate-400"
          }
        >
          {tr(title)}
        </h3>
      )}
      <div className={`space-y-2.5 ${contentClassName ?? ""}`.trim()}>{children}</div>
    </div>
  );
}

function StyleGroup({
  summary,
  defaultOpen = true,
  children,
}: {
  summary: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const { isNativeUi } = useClientShell();
  const tr = useSiteText();
  if (isNativeUi) {
    return (
      <details
        open={defaultOpen}
        className="group app-smooth-details rounded-xl border border-slate-200/90 bg-white [&_summary::-webkit-details-marker]:hidden"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-left text-xs font-semibold text-slate-800 outline-none ring-offset-2 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-ds-primary/30 ">
          <span>{tr(summary)}</span>
          <span className="text-[10px] text-slate-400 transition-transform group-open:rotate-180" aria-hidden>
            ▼
          </span>
        </summary>
        <div className="space-y-3 border-t border-slate-100 px-3 pb-3 pt-2">{children}</div>
      </details>
    );
  }
  return (
    <details
      open={defaultOpen}
      className="group app-smooth-details [&_summary::-webkit-details-marker]:hidden"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-1.5 text-left text-[11px] font-medium text-slate-500 outline-none hover:text-slate-800 focus-visible:ring-2 focus-visible:ring-ds-primary/30">
        <span>{tr(summary)}</span>
        <span className="text-[10px] text-slate-300 transition-transform group-open:rotate-180" aria-hidden>
          ▼
        </span>
      </summary>
      <div className="space-y-2.5 pb-1 pt-0.5">{children}</div>
    </details>
  );
}

function isoToLocalInput(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function localInputToIso(value: string): string {
  if (!value.trim()) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString();
}

const NOTICE_PRIORITY_PRESETS = [
  { value: "info", label: "情報" },
  { value: "warning", label: "警告" },
];

type CardUpdatePatch = { content?: Record<string, unknown>; style?: Record<string, unknown> };
type SettingsPalette = "content" | "appearance" | "appearance-spacing";

const BOX_SURFACE_CARD_TYPES = new Set<EditorCard["type"]>([
  "quote",
  "highlight",
  "notice",
  "faq",
  "checklist",
  "steps",
  "kpi",
  "compare",
  "schedule",
  "contact_hub",
  "pageLinks",
  "iconAccordion",
  "accordion_info",
  "coupon",
  "wifi",
  "laundry",
  "restaurant",
  "parking",
  "breakfast",
  "checkout",
  "nearby",
  "spa",
  "open_status",
  "notice_ticker",
  "icon",
]);

function showsBoxColor(type: EditorCard["type"], content: Record<string, unknown>): boolean {
  if (type === "welcome") return content.layout !== "plain" && content.layout !== "quote";
  if (type === "info") return content.layout !== "inline" && content.layout !== "table";
  return BOX_SURFACE_CARD_TYPES.has(type);
}

export type CardSettingsProps = {
  card: EditorCard | null;
  onUpdate: (id: string, patch: CardUpdatePatch) => void;
  onDuplicateCard?: (id: string) => void;
  onRemoveCard?: (id: string) => void;
  onMoveCardUp?: () => void;
  onMoveCardDown?: () => void;
  canMoveCardUp?: boolean;
  canMoveCardDown?: boolean;
  demoMode?: boolean;
  onLockedAction?: (message: string) => void;
  /** When set and card.id matches, scroll panel to top instantly (no smooth scroll) so new-card flow feels immediate. */
  lastAddedCardId?: string | null;
  isBusinessEnabled?: boolean;
  isBusinessPlan?: boolean;
  canUseProBlocks?: boolean;
  libraryAudience?: LibraryAudience;
};

function LiveOpsCrowdOpsLink({ opsKey }: { opsKey: LiveOpsKey }) {
  const tr = useSiteText();
  const pageId = useEditor2Store((s) => s.pageMeta.pageId);
  if (!pageId) return null;
  return (
    <Link
      href={buildLiveOpsHref(opsKey, pageId)}
      className="inline-flex min-h-[40px] w-full items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-900 transition hover:bg-emerald-100"
    >
      {tr("フロントデスクで切替")}
    </Link>
  );
}

/** Level / note / updatedAt — writes page.ops (source of truth) and mirrors into card content. */
function LiveOpsCrowdOpsFields({
  cardId,
  opsKey,
  content,
  onUpdate,
}: {
  cardId: string;
  opsKey: LiveOpsKey;
  content: Record<string, unknown>;
  onUpdate: (next: Record<string, unknown>) => void;
}) {
  const tr = useSiteText();
  const lang = useSiteLanguage();
  const def = LIVE_OPS_DEFINITIONS[opsKey];
  const pageId = useEditor2Store((s) => s.pageMeta.pageId);
  const noteJa = readEditorText(content.note, getEditorContentLocale());

  async function persistOps(level: LiveOpsLevel, note: string) {
    const optimisticAt = nowLiveOpsUpdatedAt();
    onUpdate({
      ...content,
      level,
      note: writeLiveOpsNoteJa(content.note, note),
      updatedAt: optimisticAt,
    });
    if (!pageId) return;
    try {
      const status = await saveLiveOpsStatus(pageId, opsKey, { level, note }, { mirrorToCards: false });
      const latest = useEditor2Store.getState().cards.find((card) => card.id === cardId)?.content;
      if (!latest || latest.updatedAt !== optimisticAt) return;
      onUpdate({
        ...latest,
        level: status.level,
        note: writeLiveOpsNoteJa(latest.note, status.note),
        updatedAt: status.updatedAt,
      });
    } catch {
      /* Local preview already updated; ops write may fail until migration is applied. */
    }
  }

  return (
    <>
      <div className="w-full">
        <label className={labelClass}>{tr("混雑レベル")}</label>
        <div className="grid grid-cols-2 gap-2">
          {LIVE_OPS_LEVELS.map((level) => {
            const selected = coerceLiveOpsLevel(content.level) === level;
            const tone = def.levelTones[level];
            return (
              <button
                key={level}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  void persistOps(level, noteJa);
                }}
                className={
                  "min-h-[44px] break-words rounded-xl border px-2.5 py-2 text-sm font-medium transition-colors " +
                  (selected ? tone.opsSelected : tone.opsIdle)
                }
              >
                {readLiveOpsCustomLabel(content.levelLabels, level, lang).trim() || tr(def.editorLabels[level])}
              </button>
            );
          })}
        </div>
      </div>
      <fieldset className="space-y-2">
        <legend className={labelClass}>{tr("レベルごとの表示文言（任意）")}</legend>
        {LIVE_OPS_LEVELS.map((level) => (
          <Input
            key={level}
            id={`live-ops-label-${cardId}-${level}`}
            label={tr(def.editorLabels[level])}
            value={readLiveOpsCustomLabel(content.levelLabels, level, lang)}
            placeholder={def.statusLabels[level][lang]}
            onChange={(event) => {
              const levelLabels = { ...readLiveOpsLevelLabels(content.levelLabels) };
              const text = event.target.value;
              if (text) levelLabels[level] = text;
              else delete levelLabels[level];
              onUpdate({ ...content, levelLabels });
            }}
          />
        ))}
      </fieldset>
      <div className="w-full">
        <label className={labelClass}>{tr("メモ（任意）")}</label>
        <textarea
          value={noteJa}
          onChange={(e) => {
            const nextNote = e.target.value;
            onUpdate({
              ...content,
              note: writeLiveOpsNoteJa(content.note, nextNote),
            });
          }}
          onBlur={(e) => {
            void persistOps(coerceLiveOpsLevel(content.level), e.target.value);
          }}
          rows={2}
          placeholder={tr("例: 最終入場は9:00です")}
          className={inputClass}
        />
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          {formatLiveOpsUpdatedAt(content.updatedAt, lang) ?? tr("最終更新 —")}
        </p>
        <button
          type="button"
          onClick={() => {
            void persistOps(coerceLiveOpsLevel(content.level), noteJa);
          }}
          className={addButtonClass}
        >
          {tr("いま更新")}
        </button>
      </div>
    </>
  );
}

function readJaText(value: unknown): string {
  return readEditorText(value, getEditorContentLocale());
}

function writeJaTextPreserving<T extends string | boolean>(prev: unknown, value: T): T {
  if (typeof value !== "string") return value;
  const locale = getEditorContentLocale();
  const looksLocalized = Boolean(prev && typeof prev === "object" && !Array.isArray(prev));
  const keepPlain =
    !looksLocalized &&
    (/^https?:\/\//i.test(value) ||
      /^#[0-9a-f]{3,8}$/i.test(value) ||
      /^[a-z][a-z0-9_-]{0,31}$/.test(value));
  if (keepPlain) return value;
  if (locale === "ja" && !looksLocalized) return value;
  return writeEditorSource(prev, value, locale) as T;
}

type NearbyItem = { name?: string; description?: string; link?: string };
type FaqItem = { q?: string; a?: string };
type GalleryImageItem = { src?: string; alt?: string; caption?: string };
type PageLinksItem = {
  label?: string | import("@/lib/localized-content").LocalizedString;
  description?: string | import("@/lib/localized-content").LocalizedString;
  icon?: string;
  linkType?: "page" | "url";
  pageSlug?: string;
  link?: string;
};
type ChecklistItem = { text?: string; checked?: boolean };
type StepsItem = { title?: string; description?: string };
type KpiItem = { label?: string; value?: string };
type ScheduleItem = { day?: string; time?: string; label?: string };
type ScheduleRule = {
  itemIndex?: number;
  days?: number[];
  start?: string;
  end?: string;
  startDate?: string;
  endDate?: string;
};
type MenuItem = { name?: string; price?: string; description?: string; imageSrc?: string; imageAlt?: string };
type MenuTagItem = {
  name?: string;
  price?: string;
  description?: string;
  tag?: string;
  imageSrc?: string;
  imageAlt?: string;
};
type MenuCategoryRow = { title?: string; imageSrc?: string; imageAlt?: string; items?: MenuTagItem[] };
type DrinkItem = { name?: string; sizes?: string; note?: string; imageSrc?: string; imageAlt?: string };
type SalonItem = { name?: string; duration?: string; price?: string; description?: string; imageSrc?: string; imageAlt?: string };
type ComboItem = { name?: string; includes?: string; price?: string; imageSrc?: string; imageAlt?: string };
type TimeSlotRow = {
  label?: string;
  start?: string;
  end?: string;
  items?: MenuTagItem[];
};
type InfoRowItem = { label?: string; value?: string; show?: boolean; tel?: boolean; key?: string };
type TabsInfoItem = {
  label?: string;
  body?: string;
  imageSrc?: string;
  linkEnabled?: boolean;
  linkType?: "internal" | "external";
  href?: string;
};
type HeroSliderItem = {
  src?: string;
  alt?: string;
  caption?: string;
  linkEnabled?: boolean;
  linkType?: "internal" | "external";
  href?: string;
  openInNewTab?: boolean;
};

function getHeroSlideLinkValidation(item: HeroSliderItem): { level: "error" | "hint"; message: string } | null {
  if (item.linkEnabled !== true) return null;
  const href = typeof item.href === "string" ? item.href.trim() : "";
  if (!href) return { level: "error", message: "遷移先URLを入力してください。" };
  if (item.linkType === "external") {
    if (!/^https?:\/\//i.test(href)) return { level: "error", message: "外部URLは http:// または https:// で始めてください。" };
    return null;
  }
  if (!href.startsWith("/")) return { level: "error", message: "内部リンクは / から始めてください（例: /p/sample）。" };
  if (!(href.startsWith("/p/") || href.startsWith("/v/"))) {
    return { level: "hint", message: "推奨: 内部リンクは /p/... または /v/... を使ってください。" };
  }
  return null;
}

function PageNavigationSettings({
  content,
  update,
  disabled = false,
  disabledHint,
}: {
  content: Record<string, unknown>;
  update: (key: string, value: unknown) => void;
  /** Image-backed links stay off until that image exists. */
  disabled?: boolean;
  disabledHint?: string;
}) {
  const tr = useSiteText();
  const enabled = !disabled && content.linkEnabled === true;
  const destination =
    typeof content.href === "string"
      ? content.href
      : typeof content.linkUrl === "string"
        ? content.linkUrl
        : "";
  const linkType =
    content.linkType === "external" || (!content.linkType && /^https?:\/\//i.test(destination.trim()))
      ? "external"
      : "internal";
  const invalidDestination =
    enabled &&
    (linkType === "external"
      ? !/^https?:\/\//i.test(destination.trim())
      : !/^\/(?:p|v)\//.test(destination.trim()));

  return (
    <div className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3">
      <label className={checkboxRowClass + " px-0" + (disabled ? " opacity-50" : "")}>
        <input
          type="checkbox"
          checked={enabled}
          disabled={disabled}
          onChange={(e) => update("linkEnabled", e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary disabled:cursor-not-allowed"
        />
        {tr("ページ遷移を有効化")}
      </label>
      {disabled && disabledHint ? <p className={"mt-1.5 " + hintMutedClass}>{disabledHint}</p> : null}
      {enabled ? (
        <div className="mt-2 space-y-2">
          <div className="w-full">
            <label className={labelClass}>{tr("リンク種別")}</label>
            <select
              value={linkType}
              onChange={(e) => update("linkType", e.target.value)}
              className={inputClass}
            >
              <option value="internal">{tr("内部ページ")}</option>
              <option value="external">{tr("外部URL")}</option>
            </select>
          </div>
          <Input
            label={tr("遷移先")}
            value={destination}
            onChange={(e) => update("href", e.target.value)}
            placeholder={linkType === "external" ? "https://example.com" : tr("/p/sample または /v/sample")}
          />
          {invalidDestination ? (
            <p className="text-[11px] text-rose-600">
              {linkType === "external"
                ? tr("外部URLは http:// または https:// で始めてください。")
                : tr("内部ページは /p/... または /v/... のURLを入力してください。")}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function InfoRowsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const rows = (Array.isArray(content.rows) ? content.rows : []) as InfoRowItem[];
  const setRows = (next: InfoRowItem[]) => onUpdate("rows", next);
  const updateRow = (index: number, field: keyof InfoRowItem, value: string) => {
    const next = [...rows];
    next[index] = { ...(next[index] ?? {}), [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value) };
    setRows(next);
  };
  const addRow = () => setRows([...rows, { label: "", value: "", show: true }]);
  const removeRow = (index: number) => setRows(rows.filter((_, i) => i !== index));
  const toggleShow = (index: number, show: boolean) => {
    const next = [...rows];
    next[index] = { ...(next[index] ?? {}), show };
    setRows(next);
  };
  return (
    <div className="space-y-3">
      <div className="w-full">
        <label className={labelClass}>{tr("色味")}</label>
        <select
          value={
            ["slate", "clear", "amber", "sky", "emerald", "rose"].includes(String(content.tone))
              ? String(content.tone)
              : "slate"
          }
          onChange={(e) => onUpdate("tone", e.target.value)}
          className={inputClass}
        >
          <option value="slate">{tr("標準（グレー）")}</option>
          <option value="clear">{tr("透明")}</option>
          <option value="amber">{tr("アンバー（朝食など）")}</option>
          <option value="sky">{tr("スカイ（スパなど）")}</option>
          <option value="emerald">{tr("エメラルド")}</option>
          <option value="rose">{tr("ローズ")}</option>
        </select>
      </div>
      <ColorField
        label={tr("色")}
        value={typeof content.color === "string" ? content.color : ""}
        onChange={(next) => onUpdate("color", next)}
        placeholder={(INFO_TONE_FIELD[String(content.tone)] ?? INFO_TONE_FIELD.slate).hex}
        emptyLabel={(INFO_TONE_FIELD[String(content.tone)] ?? INFO_TONE_FIELD.slate).emptyLabel}
      />
      <p className={hintMutedClass}>{tr("色を入れると、上の色味よりこちらが使われます。空にすると色味に戻ります。")}</p>
      <div className="flex items-center justify-between gap-2">
        <span className={labelClass}>{tr("行（ラベル・値）")}</span>
        <button
          type="button"
          onClick={addRow}
          className={`shrink-0 ${addButtonClass}`}
        >
          {tr("+ 行を追加")}
        </button>
      </div>
      {rows.length === 0 ? (
        <p className={hintMutedClass}>{tr("行が未設定です。追加するか、キャンバス上のブロックから編集できます。")}</p>
      ) : null}
      {rows.map((row, i) => (
        <div key={i} className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/90 p-3">
          <label className={checkboxInlineRowClass + " min-h-0 px-0"}>
            <input
              type="checkbox"
              checked={row.show !== false}
              onChange={(e) => toggleShow(i, e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary"
            />
            <span>{tr("この行を表示")}</span>
          </label>
          {row.show !== false ? (
            <>
              <Input
                label={tr("見出し")}
                value={readJaText(row.label)}
                onChange={(e) => updateRow(i, "label", e.target.value)}
                placeholder={tr("例: ネットワーク名")}
              />
              <Input
                label={tr("本文")}
                value={readJaText(row.value)}
                onChange={(e) => updateRow(i, "value", e.target.value)}
                placeholder={tr("表示する内容")}
              />
            </>
          ) : null}
          <button
            type="button"
            onClick={() => removeRow(i)}
            className="text-xs font-medium text-rose-600 hover:text-rose-700"
          >
            {tr("この行を削除")}
          </button>
        </div>
      ))}
    </div>
  );
}

function GalleryItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : [{ src: "", alt: "" }]) as GalleryImageItem[];
  const rawColumns = typeof content.columns === "number" ? content.columns : Number(content.columns);
  const columns = rawColumns === 2 || rawColumns === 3 || rawColumns === 4 ? rawColumns : 2;
  const setItems = (next: GalleryImageItem[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof GalleryImageItem, value: string) => {
    const next = [...items];
    next[index] = { ...(next[index] ?? {}), [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value) };
    setItems(next);
  };
  const addItem = () => {
    const next = [...items, { src: "", alt: "" }];
    setItems(next);
    expandLast(next.length);
  };

  return (
    <div className="space-y-3">
      <div className="w-full">
        <label className={labelClass}>{tr("列数")}</label>
        <select
          value={String(columns)}
          onChange={(e) => onUpdate("columns", Number(e.target.value))}
          className={inputClass}
        >
          <option value="2">{tr("2列")}</option>
          <option value="3">{tr("3列")}</option>
          <option value="4">{tr("4列")}</option>
        </select>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("画像")}</span>
        <button
          type="button"
          onClick={addItem}
          className={addButtonClass}
        >
          {tr("+ 追加")}
        </button>
      </div>
      {items.slice(0, 12).map((_, i) => (
        <CollapsibleItemSection
            key={i}
            label={items[i]?.caption || items[i]?.alt || tr("画像 {n}").replace("{n}", String(i + 1))}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <ImageUpload
            previewUrl={items[i]?.src}
            onUploaded={(url) => updateItem(i, "src", url)}
            className="!items-start !rounded-lg !border !border-slate-200 !bg-white !p-3"
          />
          <Input
            label={tr("代替テキスト")}
            value={items[i]?.alt ?? ""}
            onChange={(e) => updateItem(i, "alt", e.target.value)}
            placeholder={tr("任意")}
          />
          <Input
            label={tr("キャプション（任意）")}
            value={items[i]?.caption ?? ""}
            onChange={(e) => updateItem(i, "caption", e.target.value)}
            placeholder={tr("空欄にすると表示しません")}
          />
          <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

type IconShortcutItem = {
  label?: string | import("@/lib/localized-content").LocalizedString;
  icon?: string;
  linkType?: "page" | "url";
  pageSlug?: string;
  link?: string;
};

function IconShortcutsItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const [pages, setPages] = useState<PageRow[]>([]);
  useEffect(() => {
    listPagesForHotel().then(setPages);
  }, []);

  const items = (Array.isArray(content.items) ? content.items : []) as IconShortcutItem[];
  const rawIconSize = typeof content.iconSize === "string" ? content.iconSize : "";
  const iconSize = rawIconSize === "sm" || rawIconSize === "lg" ? rawIconSize : "md";
  const rawColumns = typeof content.columns === "number" ? content.columns : Number(content.columns);
  const columns = rawColumns === 2 || rawColumns === 3 ? rawColumns : 3;
  const rawStyleVariant = typeof content.styleVariant === "string" ? content.styleVariant : "";
  const styleVariant = rawStyleVariant === "circle" ? "circle" : "tile";
  const rawCircleShadow =
    typeof content.circleIconShadowStrength === "string" ? content.circleIconShadowStrength : "";
  const circleShadowStrength =
    rawCircleShadow === "none" || rawCircleShadow === "sm" || rawCircleShadow === "lg"
      ? rawCircleShadow
      : "md";
  const rawTileShadow =
    typeof content.tileShadowStrength === "string" ? content.tileShadowStrength : "";
  const tileShadowStrength =
    rawTileShadow === "none" || rawTileShadow === "sm" || rawTileShadow === "md" || rawTileShadow === "lg"
      ? rawTileShadow
      : "md";
  const setItems = (next: IconShortcutItem[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof IconShortcutItem, value: string) => {
    const next = [...items];
    next[index] = {
      ...(next[index] ?? {}),
      [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value),
    };
    setItems(next);
  };
  const defaultPageSlug = pages[0]?.slug ?? "";
  const addItem = () => {
    const next = [
      ...items,
      { label: editorDefaultLabel(getEditorContentLocale(), "新規"), icon: "info", linkType: "page" as const, pageSlug: defaultPageSlug, link: "" },
    ];
    setItems(next);
    expandLast(next.length);
  };

  return (
    <div className="space-y-3">
      <StyleGroup summary="アイコン・表示・影" defaultOpen={false}>
        <div className="w-full">
          <label className={labelClass}>{tr("列数")}</label>
          <select
            aria-label={tr("列数")}
            value={columns}
            onChange={(e) => onUpdate("columns", Number(e.target.value))}
            className={inputClass}
          >
            <option value={2}>{tr("2列")}</option>
            <option value={3}>{tr("3列")}</option>
          </select>
        </div>
        <div className="w-full">
          <label className={labelClass}>{tr("アイコンサイズ")}</label>
          <select
            aria-label={tr("アイコンサイズ")}
            value={iconSize}
            onChange={(e) => onUpdate("iconSize", e.target.value)}
            className={inputClass}
          >
            <option value="sm">{tr("小")}</option>
            <option value="md">{tr("標準")}</option>
            <option value="lg">{tr("大")}</option>
          </select>
        </div>
        <div className="w-full">
          <label className={labelClass}>{tr("表示スタイル")}</label>
          <select
            aria-label={tr("表示スタイル")}
            value={styleVariant}
            onChange={(e) => onUpdate("styleVariant", e.target.value)}
            className={inputClass}
          >
            <option value="tile">{tr("カード")}</option>
            <option value="circle">{tr("サークル")}</option>
          </select>
        </div>
        {styleVariant === "circle" ? (
          <div className="w-full">
            <label className={labelClass}>{tr("丸アイコンの影")}</label>
            <select
              aria-label={tr("丸アイコンの影の強さ")}
              value={circleShadowStrength}
              onChange={(e) => onUpdate("circleIconShadowStrength", e.target.value)}
              className={inputClass}
            >
              <option value="none">{tr("なし")}</option>
              <option value="sm">{tr("弱い")}</option>
              <option value="md">{tr("標準")}</option>
              <option value="lg">{tr("強い")}</option>
            </select>
          </div>
        ) : (
          <div className="w-full">
            <label className={labelClass}>{tr("カードタイルの影")}</label>
            <select
              aria-label={tr("カードタイルの影の強さ")}
              value={tileShadowStrength}
              onChange={(e) => onUpdate("tileShadowStrength", e.target.value)}
              className={inputClass}
            >
              <option value="none">{tr("なし")}</option>
              <option value="sm">{tr("弱い")}</option>
              <option value="md">{tr("標準")}</option>
              <option value="lg">{tr("強い")}</option>
            </select>
          </div>
        )}
      </StyleGroup>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("ショートカット")}</span>
        <button type="button" onClick={addItem} className={addButtonClass}>
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.label)}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <Input
            label={tr("ラベル（任意）")}
            value={readJaText(item.label)}
            onChange={(e) => updateItem(i, "label", e.target.value)}
            placeholder={tr("空欄にすると表示しません")}
          />
          <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          <IconTokenSelect
            label={tr("アイコン")}
            value={item.icon}
            onChange={(next) => updateItem(i, "icon", next)}
            className={inputClass}
            labelClassName={labelClass}
          />
          <div className="w-full">
            <label className={labelClass}>{tr("リンク先")}</label>
            <select
              value={item.linkType ?? "page"}
              onChange={(e) => {
                const nextType = e.target.value as "page" | "url";
                const next = [...items];
                const current = next[i] ?? {};
                next[i] = {
                  ...current,
                  linkType: nextType,
                  pageSlug:
                    nextType === "page"
                      ? (typeof current.pageSlug === "string" && current.pageSlug) || defaultPageSlug
                      : current.pageSlug,
                };
                setItems(next);
              }}
              className={inputClass}
            >
              <option value="page">{tr("Infomii内ページ")}</option>
              <option value="url">{tr("外部URL")}</option>
            </select>
          </div>
          {(item.linkType ?? "page") === "page" ? (
            <div className="w-full">
              <label className={labelClass}>{tr("ページを選択")}</label>
              <select
                value={readJaText(item.pageSlug) || defaultPageSlug}
                onChange={(e) => updateItem(i, "pageSlug", e.target.value)}
                className={inputClass}
              >
                {pages.length === 0 ? <option value="">{tr("ページがありません")}</option> : null}
                {pages.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.title || p.slug || ""}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <Input
              label="URL"
              value={readJaText(item.link)}
              onChange={(e) => updateItem(i, "link", e.target.value)}
              placeholder="https://..."
            />
          )}
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

type ImageTileItem = {
  src?: string;
  label?: string;
  alt?: string;
  linkEnabled?: boolean;
  linkType?: "page" | "url";
  pageSlug?: string;
  link?: string;
};

function ImageTilesItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const [pages, setPages] = useState<PageRow[]>([]);
  useEffect(() => {
    listPagesForHotel().then(setPages);
  }, []);

  const items = (Array.isArray(content.items) ? content.items : []) as ImageTileItem[];
  const rawColumns = typeof content.columns === "number" ? content.columns : Number(content.columns);
  const columns = rawColumns === 2 || rawColumns === 3 ? rawColumns : 2;
  const setItems = (next: ImageTileItem[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof ImageTileItem, value: string | boolean) => {
    const next = [...items];
    next[index] = {
      ...(next[index] ?? {}),
      [field]:
        typeof value === "string"
          ? writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value)
          : value,
    };
    setItems(next);
  };
  const defaultPageSlug = pages[0]?.slug ?? "";
  const addItem = () => {
    const next = [
      ...items,
      { src: "", label: "", linkEnabled: false, linkType: "page" as const, pageSlug: defaultPageSlug, link: "" },
    ];
    setItems(next);
    expandLast(next.length);
  };

  return (
    <div className="space-y-3">
      <div className="w-full">
        <label className={labelClass}>{tr("列数")}</label>
        <select
          value={String(columns)}
          onChange={(e) => onUpdate("columns", Number(e.target.value))}
          className={inputClass}
        >
          <option value="2">{tr("2列")}</option>
          <option value="3">{tr("3列")}</option>
        </select>
      </div>
      <label className={checkboxInlineRowClass}>
        <input
          type="checkbox"
          checked={content.showLabels !== false}
          onChange={(e) => onUpdate("showLabels", e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400"
        />
        {tr("ラベルを表示する")}
      </label>
      <p className={hintClass}>{tr("オフにするとすべての写真下のラベルを非表示にします。各ラベルは空欄でも非表示です。")}</p>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("写真")}</span>
        <button type="button" onClick={addItem} className={addButtonClass}>
          {tr("+ 追加")}
        </button>
      </div>
      {items.slice(0, 12).map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.label) || readJaText(item.alt) || tr("写真 {n}").replace("{n}", String(i + 1))}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <ImageUpload
            previewUrl={item.src}
            onUploaded={(url) => updateItem(i, "src", url)}
            className="!items-start !rounded-lg !border !border-slate-200 !bg-white !p-3"
          />
          <Input
            label={tr("ラベル（任意）")}
            value={readJaText(item.label) || readJaText(item.alt)}
            onChange={(e) => updateItem(i, "label", e.target.value)}
            placeholder={tr("空欄にすると表示しません")}
          />
          <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          <label className={checkboxRowClass}>
            <input
              type="checkbox"
              checked={item.linkEnabled !== false}
              onChange={(e) => updateItem(i, "linkEnabled", e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary"
            />
            {tr("ページ遷移を有効化")}
          </label>
          {item.linkEnabled !== false ? <>
          <div className="w-full">
            <label className={labelClass}>{tr("リンク種別")}</label>
            <select
              value={item.linkType ?? "page"}
              onChange={(e) => {
                const nextType = e.target.value as "page" | "url";
                const next = [...items];
                const current = next[i] ?? {};
                next[i] = {
                  ...current,
                  linkType: nextType,
                  pageSlug:
                    nextType === "page"
                      ? (typeof current.pageSlug === "string" && current.pageSlug) || defaultPageSlug
                      : current.pageSlug,
                };
                setItems(next);
              }}
              className={inputClass}
            >
              <option value="page">{tr("Infomii内ページ")}</option>
              <option value="url">{tr("外部URL")}</option>
            </select>
          </div>
          {(item.linkType ?? "page") === "page" ? (
            <div className="w-full">
              <label className={labelClass}>{tr("ページを選択")}</label>
              <select
                value={readJaText(item.pageSlug) || defaultPageSlug}
                onChange={(e) => updateItem(i, "pageSlug", e.target.value)}
                className={inputClass}
              >
                {pages.length === 0 ? <option value="">{tr("ページがありません")}</option> : null}
                {pages.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.title || p.slug || ""}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <Input
              label="URL"
              value={readJaText(item.link)}
              onChange={(e) => updateItem(i, "link", e.target.value)}
              placeholder="https://..."
            />
          )}
          </> : null}
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function DayTimelineItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as Array<{
    time?: string;
    title?: string | LocalizedString;
    description?: string | LocalizedString;
  }>;
  const setItems = (next: typeof items) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: "time" | "title" | "description", value: string) => {
    const next = [...items];
    next[index] = {
      ...(next[index] ?? {}),
      [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value),
    };
    setItems(next);
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("項目")}</span>
        <button
          type="button"
          onClick={() => {
            const next = [...items, { time: "", title: editorDefaultLabel(getEditorContentLocale(), "新規"), description: "" }];
            setItems(next);
            expandLast(next.length);
          }}
          className={addButtonClass}
        >
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => {
        const timeLabel = readJaText(item.time).trim();
        const titleLabel = readJaText(item.title).trim();
        const collapsedLabel =
          timeLabel && titleLabel ? `${timeLabel} ${titleLabel}` : timeLabel || titleLabel || tr("項目 {n}").replace("{n}", String(i + 1));
        return (
        <CollapsibleItemSection
            key={i}
            label={collapsedLabel}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <Input label={tr("時刻")} value={readJaText(item.time)} onChange={(e) => updateItem(i, "time", e.target.value)} placeholder="15:00" />
          <Input label={tr("タイトル")} value={readJaText(item.title)} onChange={(e) => updateItem(i, "title", e.target.value)} placeholder={tr("チェックイン")} />
          <div className="w-full">
            <label className={labelClass}>{tr("説明（任意）")}</label>
            <textarea
              value={readJaText(item.description)}
              onChange={(e) => updateItem(i, "description", e.target.value)}
              rows={2}
              className={inputClass}
              placeholder={tr("空欄にすると表示しません")}
            />
            <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          </div>
          </CollapsibleItemSection>
        );
      })}
    </div>
  );
}

function PhotoSplitItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = normalizePhotoSplitItems(content.items, content);
  const setItems = (next: PhotoSplitItem[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, patch: Partial<PhotoSplitItem>) => {
    const next = items.map((item, i) => (i === index ? { ...item, ...patch } : item));
    setItems(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("列")}</span>
        <button
          type="button"
          disabled={items.length >= PHOTO_SPLIT_MAX_ITEMS}
          onClick={() => {
            const next = [...items, createEmptyPhotoSplitItem()];
            setItems(next);
            expandLast(next.length);
          }}
          className={addButtonClass}
        >
          {tr("+ 列を追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.title) || tr("{n}列目").replace("{n}", String(i + 1))}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <ImageUpload
            previewUrl={typeof item.image === "string" ? item.image : ""}
            onUploaded={(url) => updateItem(i, { image: url })}
            className="!items-start !rounded-lg !border !border-slate-200 !bg-white !p-3"
          />
          <Input
            label={tr("見出し")}
            value={readJaText(item.title)}
            onChange={(e) =>
              updateItem(i, { title: writeJaTextPreserving(item.title, e.target.value) })
            }
            placeholder={tr("客室")}
          />
          <div className="w-full">
            <label className={labelClass}>{tr("本文")}</label>
            <textarea
              value={readJaText(item.body)}
              onChange={(e) =>
                updateItem(i, { body: writeJaTextPreserving(item.body, e.target.value) })
              }
              rows={3}
              className={inputClass}
              placeholder={tr("説明文。箇条書きは改行で区切る")}
            />
          </div>
          <PageNavigationSettings
            content={item}
            update={(key, value) => updateItem(i, { [key]: value })}
          />
          <button
            type="button"
            onClick={() => updateItem(i, { reverse: !item.reverse })}
            className="app-button-native min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {item.reverse ? tr("配置: テキスト | 写真") : tr("配置: 写真 | テキスト")}{tr("（入れ替え）")}
          </button>
          <div className="w-full">
            <label className={labelClass}>{tr("写真カラムの大きさ")}</label>
            <select
              value={item.mediaSize}
              onChange={(e) =>
                updateItem(i, {
                  mediaSize: isPhotoSplitMediaSize(e.target.value) ? e.target.value : "md",
                })
              }
              className={inputClass}
            >
              <option value="sm">{tr("小")}</option>
              <option value="md">{tr("中")}</option>
              <option value="lg">{tr("大")}</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="w-full">
              <label className={labelClass}>{tr("横位置")}</label>
              <select
                value={item.align}
                onChange={(e) =>
                  updateItem(i, {
                    align: isPhotoSplitAlign(e.target.value) ? e.target.value : "left",
                  })
                }
                className={inputClass}
              >
                <option value="left">{tr("左揃え")}</option>
                <option value="center">{tr("中央")}</option>
              </select>
            </div>
            <div className="w-full">
              <label className={labelClass}>{tr("縦位置")}</label>
              <select
                value={item.valign}
                onChange={(e) =>
                  updateItem(i, {
                    valign: isPhotoSplitVAlign(e.target.value) ? e.target.value : "center",
                  })
                }
                className={inputClass}
              >
                <option value="start">{tr("上寄せ")}</option>
                <option value="center">{tr("中央")}</option>
                <option value="end">{tr("下寄せ")}</option>
              </select>
            </div>
          </div>
          <div className="w-full">
            <label className={labelClass}>{tr("テキストの飾り")}</label>
            <select
              value={item.mark}
              onChange={(e) =>
                updateItem(i, {
                  mark: isPhotoSplitMark(e.target.value) ? e.target.value : "none",
                })
              }
              className={inputClass}
            >
              <option value="none">{tr("なし")}</option>
              <option value="bar">{tr("縦アクセントバー")}</option>
              <option value="dots">{tr("箇条書きドット")}</option>
            </select>
          </div>
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function ScrollCardsItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as Array<{
    src?: string;
    label?: string | LocalizedString;
    description?: string | LocalizedString;
    linkEnabled?: boolean;
    linkType?: "internal" | "external" | "page" | "url";
    pageSlug?: string;
    link?: string;
    href?: string;
  }>;
  const setItems = (next: typeof items) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: string, value: string | boolean) => {
    const next = [...items];
    next[index] = {
      ...(next[index] ?? {}),
      [field]: typeof value === "boolean" || field === "src" || field === "linkType" || field === "pageSlug" || field === "link" || field === "href"
        ? value
        : writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value),
    };
    setItems(next);
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("カード")}</span>
        <button
          type="button"
          onClick={() => {
            const next = [
              ...items,
              { src: "", label: editorDefaultLabel(getEditorContentLocale(), "新規"), description: "", linkEnabled: false, linkType: "external" as const, pageSlug: "", link: "", href: "" },
            ];
            setItems(next);
            expandLast(next.length);
          }}
          className={addButtonClass}
        >
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.label)}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <ImageUpload
            previewUrl={typeof item.src === "string" ? item.src : ""}
            onUploaded={(url) => updateItem(i, "src", url)}
            className="!items-start !rounded-lg !border !border-slate-200 !bg-white !p-3"
          />
          <Input
            label={tr("ラベル（任意）")}
            value={readJaText(item.label)}
            onChange={(e) => updateItem(i, "label", e.target.value)}
            placeholder={tr("空欄にすると表示しません")}
          />
          <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          <Input
            label={tr("説明（任意）")}
            value={readJaText(item.description)}
            onChange={(e) => updateItem(i, "description", e.target.value)}
            placeholder={tr("空欄にすると表示しません")}
          />
          <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          <label className={checkboxRowClass}>
            <input
              type="checkbox"
              checked={item.linkEnabled !== false}
              onChange={(e) => updateItem(i, "linkEnabled", e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary"
            />
            {tr("ページ遷移を有効化")}
          </label>
          {item.linkEnabled !== false ? (
            <>
              <div className="w-full">
                <label className={labelClass}>{tr("リンク種別")}</label>
                <select
                  value={item.linkType === "external" || item.linkType === "url" ? "external" : "internal"}
                  onChange={(e) => updateItem(i, "linkType", e.target.value)}
                  className={inputClass}
                >
                  <option value="internal">{tr("内部ページ")}</option>
                  <option value="external">{tr("外部URL")}</option>
                </select>
              </div>
              <Input
                label={tr("遷移先")}
                value={item.href ?? (item.linkType === "page" && item.pageSlug ? `/v/${item.pageSlug}` : item.link ?? "")}
                onChange={(e) => updateItem(i, "href", e.target.value)}
                placeholder={item.linkType === "external" || item.linkType === "url" ? "https://example.com" : tr("/p/sample または /v/sample")}
              />
            </>
          ) : null}
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function HeroSliderItemsEditor({
  content,
  onUpdate,
  libraryAudience = "hotel",
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
  libraryAudience?: LibraryAudience;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.slides) ? content.slides : []) as HeroSliderItem[];
  const visibleItems = items.slice(0, HERO_SLIDER_MAX_ITEMS);
  const setItems = (next: HeroSliderItem[]) => onUpdate("slides", next.slice(0, HERO_SLIDER_MAX_ITEMS));
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } =
    useCollapsibleItemIndex(visibleItems.length);
  const updateItem = (index: number, field: keyof HeroSliderItem, value: unknown) => {
    const next = [...items];
    next[index] = { ...(next[index] ?? {}), [field]: value };
    setItems(next);
  };
  const addItem = () => {
    if (items.length >= HERO_SLIDER_MAX_ITEMS) return;
    const slide =
      libraryAudience === "personal"
        ? createPersonalHeroSliderSlide(items.length)
        : createDefaultHeroSliderSlide(items.length);
    const next = [...items, slide as HeroSliderItem];
    setItems(next);
    expandLast(Math.min(next.length, HERO_SLIDER_MAX_ITEMS));
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("スライド画像")}</span>
        <button
          type="button"
          onClick={addItem}
          disabled={items.length >= HERO_SLIDER_MAX_ITEMS}
          className={`${addButtonClass} disabled:cursor-not-allowed disabled:opacity-40`}
        >
          {tr("+ 追加")}
        </button>
      </div>
      <p className="text-[11px] text-slate-500">{tr("最大")} {HERO_SLIDER_MAX_ITEMS} {tr("枚まで。3〜5枚目はテンプレ画像と既定キャプションを自動で追加します。")}</p>
      {visibleItems.map((_, i) => (
        <CollapsibleItemSection
          key={i}
          label={
            readJaText(items[i]?.caption).trim() ||
            readJaText(items[i]?.alt).trim() ||
            tr("スライド {n}").replace("{n}", String(i + 1))
          }
          expanded={expandedIndex === i}
          onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
          index={i}
          count={visibleItems.length}
          onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
          onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
          onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
          onRemove={() => {
            setItems(items.filter((_, idx) => idx !== i));
            afterRemove(i, visibleItems.length - 1);
          }}
        >
          <ImageUpload
            previewUrl={items[i]?.src}
            onUploaded={(url) => updateItem(i, "src", url)}
            className="!items-start !rounded-lg !border !border-slate-200 !bg-white !p-3"
          />
          <Input
            label={tr("代替テキスト")}
            value={readJaText(items[i]?.alt)}
            onChange={(e) => updateItem(i, "alt", writeEditorSource(items[i]?.alt, e.target.value, getEditorContentLocale()))}
            placeholder={tr("任意")}
          />
          <Input
            label={tr("キャプション（任意）")}
            value={readJaText(items[i]?.caption)}
            onChange={(e) => updateItem(i, "caption", writeEditorSource(items[i]?.caption, e.target.value, getEditorContentLocale()))}
            placeholder={tr("空欄にすると表示しません")}
          />
          <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          <label className={checkboxRowClass}>
            <input
              type="checkbox"
              checked={items[i]?.linkEnabled === true}
              onChange={(e) => updateItem(i, "linkEnabled", e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary"
            />
            {tr("ページ遷移を有効化")}
          </label>
          {items[i]?.linkEnabled ? (
            <>
              <div className="w-full">
                <label className={labelClass}>{tr("リンク種別")}</label>
                <select
                  value={items[i]?.linkType === "external" ? "external" : "internal"}
                  onChange={(e) =>
                    updateItem(i, "linkType", e.target.value === "external" ? "external" : "internal")
                  }
                  className={inputClass}
                >
                  <option value="internal">{tr("内部ページ")}</option>
                  <option value="external">{tr("外部URL")}</option>
                </select>
              </div>
              <Input
                label={tr("遷移先")}
                value={items[i]?.href ?? ""}
                onChange={(e) => updateItem(i, "href", e.target.value)}
                placeholder={
                  items[i]?.linkType === "external" ? "https://example.com" : tr("/p/sample または /v/sample")
                }
              />
              {(() => {
                const validation = getHeroSlideLinkValidation(items[i] ?? {});
                if (!validation) return null;
                return (
                  <p
                    className={`text-xs ${validation.level === "error" ? "text-rose-600" : "text-amber-600"}`}
                  >
                    {tr(validation.message)}
                  </p>
                );
              })()}
              {items[i]?.linkType === "external" ? (
                <label className={checkboxRowClass}>
                  <input
                    type="checkbox"
                    checked={items[i]?.openInNewTab === true}
                    onChange={(e) => updateItem(i, "openInNewTab", e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary"
                  />
                  {tr("新しいタブで開く")}
                </label>
              ) : null}
            </>
          ) : null}
        </CollapsibleItemSection>
      ))}
    </div>
  );
}

function NearbyItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as NearbyItem[];
  const setItems = (next: NearbyItem[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof NearbyItem, value: string) => {
    const next = [...items];
    next[index] = { ...(next[index] ?? {}), [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value) };
    setItems(next);
  };
  const addItem = () => {
    const next = [...items, { name: "", description: "", link: "" }];
    setItems(next);
    expandLast(next.length);
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("項目")}</span>
        <button
          type="button"
          onClick={addItem}
          className={addButtonClass}
        >
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.name)}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <Input
            label={tr("名前")}
            value={readJaText(item.name)}
            onChange={(e) => updateItem(i, "name", e.target.value)}
            placeholder={tr("スポット名")}
          />
          <Input
            label={tr("説明（任意）")}
            value={readJaText(item.description)}
            onChange={(e) => updateItem(i, "description", e.target.value)}
            placeholder={tr("空欄にすると表示しません")}
          />
          <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          <Input
            label={tr("リンクURL")}
            value={readJaText(item.link)}
            onChange={(e) => updateItem(i, "link", e.target.value)}
            placeholder="https://..."
          />
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function FaqItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as FaqItem[];
  const setItems = (next: FaqItem[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof FaqItem, value: string) => {
    const next = [...items];
    next[index] = { ...(next[index] ?? {}), [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value) };
    setItems(next);
  };
  const addItem = () => {
    const next = [...items, { q: "", a: "" }];
    setItems(next);
    expandLast(next.length);
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("質問と回答")}</span>
        <button
          type="button"
          onClick={addItem}
          className={addButtonClass}
        >
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.q)}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <Input
            label={tr("質問")}
            value={readJaText(item.q)}
            onChange={(e) => updateItem(i, "q", e.target.value)}
            placeholder="Q"
            error={readJaText(item.q).trim() ? undefined : tr("必須項目です")}
          />
          <div className="w-full">
            <label className={labelClass}>{tr("回答")}</label>
            <textarea
              value={readJaText(item.a)}
              onChange={(e) => updateItem(i, "a", e.target.value)}
              placeholder={tr("空欄にすると表示しません")}
              rows={2}
              className={inputClass}
            />
            <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          </div>
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function TabsInfoItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.tabs) ? content.tabs : []) as TabsInfoItem[];
  const setItems = (next: TabsInfoItem[]) => onUpdate("tabs", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } =
    useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof TabsInfoItem, value: string) => {
    const next = [...items];
    next[index] = {
      ...(next[index] ?? {}),
      [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value),
    };
    setItems(next);
  };
  const addItem = () => {
    const next = [...items, { label: "", body: "" }];
    setItems(next);
    expandLast(next.length);
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("タブ項目")}</span>
        <button type="button" onClick={addItem} className={addButtonClass}>
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
          key={i}
          label={readJaText(item.label) || tr("タブ {n}").replace("{n}", String(i + 1))}
          expanded={expandedIndex === i}
          onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
          index={i}
          count={items.length}
          onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
          onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
          onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
          onRemove={() => {
            setItems(items.filter((_, idx) => idx !== i));
            afterRemove(i, items.length - 1);
          }}
        >
          <Input
            label={tr("タブラベル")}
            value={readJaText(item.label)}
            onChange={(e) => updateItem(i, "label", e.target.value)}
            placeholder={tr("タブ {n}").replace("{n}", String(i + 1))}
          />
          <ImageUpload
            previewUrl={item.imageSrc}
            onUploaded={(url) => updateItem(i, "imageSrc", url)}
            className="!items-start !rounded-lg !border !border-slate-200 !bg-white !p-3"
          />
          {item.imageSrc ? (
            <button
              type="button"
              onClick={() => updateItem(i, "imageSrc", "")}
              className={removeButtonClass}
            >
              {tr("画像を外す")}
            </button>
          ) : null}
          <PageNavigationSettings
            content={item as Record<string, unknown>}
            disabled={!item.imageSrc}
            disabledHint={tr("画像を入れると、その画像からページへ進めるようになります。")}
            update={(key, value) => {
              const next = [...items];
              next[i] = { ...(next[i] ?? {}), [key]: value };
              setItems(next);
            }}
          />
          <div className="w-full">
            <label className={labelClass}>{tr("本文")}</label>
            <textarea
              value={readJaText(item.body)}
              onChange={(e) => updateItem(i, "body", e.target.value)}
              placeholder={tr("タブに表示する内容")}
              rows={2}
              className={inputClass}
            />
          </div>
        </CollapsibleItemSection>
      ))}
    </div>
  );
}

function TickerItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as string[];
  const setItems = (next: string[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } =
    useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, value: string) => {
    const next = [...items];
    next[index] = writeJaTextPreserving(next[index], value);
    setItems(next);
  };
  const addItem = () => {
    const next = [...items, ""];
    setItems(next);
    expandLast(next.length);
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("お知らせ文")}</span>
        <button type="button" onClick={addItem} className={addButtonClass}>
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
          key={i}
          label={readJaText(item).trim() || tr("メッセージ {n}").replace("{n}", String(i + 1))}
          expanded={expandedIndex === i}
          onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
          index={i}
          count={items.length}
          onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
          onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
          onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
          onRemove={() => {
            setItems(items.filter((_, idx) => idx !== i));
            afterRemove(i, items.length - 1);
          }}
        >
          <Input
            label={tr("メッセージ {n}").replace("{n}", String(i + 1))}
            value={item ?? ""}
            onChange={(e) => updateItem(i, e.target.value)}
            placeholder={tr("流すお知らせ文")}
          />
        </CollapsibleItemSection>
      ))}
    </div>
  );
}

function AccordionItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as Array<{ title?: string; body?: string }>;
  const setItems = (next: Array<{ title?: string; body?: string }>) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: "title" | "body", value: string) => {
    const next = [...items];
    next[index] = { ...(next[index] ?? {}), [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value) };
    setItems(next);
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("項目")}</span>
        <button type="button" onClick={() => {
          const next = [...items, { title: "", body: "" }];
          setItems(next);
          expandLast(next.length);
        }} className={addButtonClass}>{tr("+ 追加")}</button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.title)}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <Input
            label={tr("見出し")}
            value={readJaText(item.title)}
            onChange={(e) => updateItem(i, "title", e.target.value)}
            placeholder={tr("項目 {n}").replace("{n}", String(i + 1))}
            error={readJaText(item.title).trim() ? undefined : tr("必須項目です")}
          />
          <div className="w-full">
            <label className={labelClass}>{tr("本文")}</label>
            <textarea
              value={readJaText(item.body)}
              onChange={(e) => updateItem(i, "body", e.target.value)}
              rows={2}
              className={inputClass}
              placeholder={tr("空欄にすると折りたたみ内では表示しません")}
            />
            <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          </div>
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

type IconAccordionItem = {
  label?: string | LocalizedString;
  description?: string | LocalizedString;
  icon?: string;
  body?: string | LocalizedString;
};

function IconAccordionItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as IconAccordionItem[];
  const setItems = (next: IconAccordionItem[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof IconAccordionItem, value: string) => {
    const next = [...items];
    next[index] = {
      ...(next[index] ?? {}),
      [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value),
    };
    setItems(next);
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("項目")}</span>
        <button
          type="button"
          onClick={() => {
            const next = [...items, { label: editorDefaultLabel(getEditorContentLocale(), "新規"), description: "", icon: "info", body: "" }];
            setItems(next);
            expandLast(next.length);
          }}
          className={addButtonClass}
        >
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.label)}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <IconTokenSelect
            label={tr("アイコン")}
            value={typeof item.icon === "string" ? item.icon : "info"}
            onChange={(next) => updateItem(i, "icon", next || "info")}
            className={inputClass}
            labelClassName={labelClass}
          />
          <Input
            label={tr("ラベル")}
            value={readJaText(item.label)}
            onChange={(e) => updateItem(i, "label", e.target.value)}
            placeholder={tr("項目 {n}").replace("{n}", String(i + 1))}
          />
          <Input
            label={tr("説明（任意）")}
            value={readJaText(item.description)}
            onChange={(e) => updateItem(i, "description", e.target.value)}
            placeholder={tr("空欄にすると表示しません")}
          />
          <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          <div className="w-full">
            <label className={labelClass}>{tr("開いたときの本文")}</label>
            <textarea
              value={readJaText(item.body)}
              onChange={(e) => updateItem(i, "body", e.target.value)}
              rows={3}
              className={inputClass}
              placeholder={tr("タップで表示する詳しい案内")}
            />
          </div>
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function MapPinsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const pins = (Array.isArray(content.pins) ? content.pins : []) as Array<{
    name?: string;
    walk?: string;
    note?: string;
  }>;
  const setPins = (next: typeof pins) => onUpdate("pins", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(pins.length);
  const updatePin = (index: number, field: "name" | "walk" | "note", value: string) => {
    const next = [...pins];
    next[index] = {
      ...(next[index] ?? {}),
      [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value),
    };
    setPins(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("周辺ピン")}</span>
        <button
          type="button"
          onClick={() => {
            const next = [...pins, { name: "", walk: "", note: "" }];
            setPins(next);
            expandLast(next.length);
          }}
          className={addButtonClass}
        >
          {tr("+ 追加")}
        </button>
      </div>
      {pins.map((pin, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(pin.name)}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={pins.length}
            onMoveUp={() => moveKeepingExpanded(pins, i, -1, setPins)}
            onMoveDown={() => moveKeepingExpanded(pins, i, 1, setPins)}
            onReorder={(to) => reorderKeepingExpanded(pins, i, to, setPins)}
            onRemove={() => {
              setPins(pins.filter((_, idx) => idx !== i));
              afterRemove(i, pins.length - 1);
            }}
          >
            <Input
            label={tr("スポット名")}
            value={readJaText(pin.name)}
            onChange={(e) => updatePin(i, "name", e.target.value)}
            placeholder={tr("コンビニ")}
          />
          <Input
            label={tr("徒歩目安（任意）")}
            value={readJaText(pin.walk)}
            onChange={(e) => updatePin(i, "walk", e.target.value)}
            placeholder={tr("空欄にすると表示しません")}
          />
          <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          <Input
            label={tr("補足（任意）")}
            value={readJaText(pin.note)}
            onChange={(e) => updatePin(i, "note", e.target.value)}
            placeholder={tr("空欄にすると表示しません")}
          />
          <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function SocialLinksItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as Array<{
    platform?: string;
    label?: string;
    href?: string;
    handle?: string;
  }>;
  const labelStyle = content.labelStyle === "icon" ? "icon" : "text";
  const setItems = (
    next: Array<{ platform?: string; label?: string; href?: string; handle?: string }>,
  ) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } =
    useCollapsibleItemIndex(items.length);
  const updateItem = (
    index: number,
    field: "platform" | "label" | "href" | "handle",
    value: string,
  ) => {
    const next = [...items];
    const prev = { ...(next[index] ?? {}) };
    if (field === "platform") {
      prev.platform = value;
      const platformLabel = defaultLabelForPlatform(
        isSocialPlatform(value) ? value : "other",
      );
      // Keep custom labels; only sync when empty or still a known platform name.
      const currentLabel = readJaText(prev.label).trim();
      if (
        !currentLabel ||
        SOCIAL_PLATFORM_OPTIONS.some((o) => o.label === currentLabel)
      ) {
        prev.label = platformLabel;
      }
    } else {
      prev[field] = writeJaTextPreserving((prev as Record<string, unknown>)[field], value);
    }
    next[index] = prev;
    setItems(next);
  };
  return (
    <div className="space-y-3">
      <div className="w-full">
        <label className={labelClass}>{tr("項目の表示")}</label>
        <select
          aria-label={tr("SNS項目の表示")}
          value={labelStyle}
          onChange={(e) => onUpdate("labelStyle", e.target.value === "icon" ? "icon" : "text")}
          className={inputClass}
        >
          <option value="text">{tr("タイトルテキスト")}</option>
          <option value="icon">{tr("アイコン")}</option>
        </select>
        <p className="mt-1 text-[11px] leading-snug text-slate-400">
          {tr("アイコンは公式ロゴではなく、各SNSを示すオリジナルアイコンです。")}
        </p>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("SNS項目")}</span>
        <button
          type="button"
          onClick={() => {
            const next = [...items, { platform: "other", label: "", href: "", handle: "" }];
            setItems(next);
            expandLast(next.length);
          }}
          className={addButtonClass}
        >
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => {
        const platform = resolveSocialPlatform(item);
        return (
          <CollapsibleItemSection
            key={i}
            label={readJaText(item.label).trim() || defaultLabelForPlatform(platform)}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <div className="w-full">
              <label className={labelClass}>SNS</label>
              <select
                aria-label={`SNS ${i + 1}`}
                value={platform}
                onChange={(e) => updateItem(i, "platform", e.target.value)}
                className={inputClass}
              >
                {SOCIAL_PLATFORM_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {tr(opt.label)}
                  </option>
                ))}
              </select>
            </div>
            {labelStyle === "text" ? (
              <Input
                label={tr("名称")}
                value={item.label ?? ""}
                onChange={(e) => updateItem(i, "label", e.target.value)}
                placeholder="Instagram"
              />
            ) : null}
            <Input
              label={tr("ハンドル")}
              value={item.handle ?? ""}
              onChange={(e) => updateItem(i, "handle", e.target.value)}
              placeholder="@example"
            />
            <Input
              label="URL"
              value={item.href ?? ""}
              onChange={(e) => updateItem(i, "href", e.target.value)}
              placeholder="https://..."
            />
          </CollapsibleItemSection>
        );
      })}
    </div>
  );
}

function ProgressItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as Array<{ label?: string; done?: boolean }>;
  const setItems = (next: Array<{ label?: string; done?: boolean }>) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("ステップ")}</span>
        <button type="button" onClick={() => {
          const next = [...items, { label: "", done: false }];
          setItems(next);
          expandLast(next.length);
        }} className={addButtonClass}>{tr("+ 追加")}</button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.label)}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <Input label={tr("ラベル")} value={readJaText(item.label)} onChange={(e) => {
            const next = [...items];
            next[i] = { ...(next[i] ?? {}), label: writeJaTextPreserving((next[i] as Record<string, unknown> | undefined)?.label, e.target.value) };
            setItems(next);
          }} placeholder={tr("ステップ {n}").replace("{n}", String(i + 1))} />
          <label className={checkboxInlineRowClass}>
            <input type="checkbox" checked={item.done === true} onChange={(e) => {
              const next = [...items];
              next[i] = { ...(next[i] ?? {}), done: e.target.checked };
              setItems(next);
            }} className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary" />
            {tr("完了済み")}
          </label>
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function PageLinksItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const [pages, setPages] = useState<PageRow[]>([]);
  useEffect(() => {
    listPagesForHotel().then(setPages);
  }, []);

  const items = (Array.isArray(content.items) ? content.items : []) as PageLinksItem[];
  const rawColumns = typeof content.columns === "number" ? content.columns : Number(content.columns);
  const columns = rawColumns === 1 || rawColumns === 2 || rawColumns === 3 || rawColumns === 4 ? rawColumns : 3;
  const rawIconSize = typeof content.iconSize === "string" ? content.iconSize : "";
  const iconSize = rawIconSize === "sm" || rawIconSize === "lg" ? rawIconSize : "md";
  const rawStyleVariant = typeof content.styleVariant === "string" ? content.styleVariant : "";
  const styleVariant =
    rawStyleVariant === "circle" || rawStyleVariant === "list" || rawStyleVariant === "poster"
      ? rawStyleVariant
      : "tile";
  const rawCircleShadow =
    typeof content.circleIconShadowStrength === "string" ? content.circleIconShadowStrength : "";
  const circleShadowStrength =
    rawCircleShadow === "none" || rawCircleShadow === "sm" || rawCircleShadow === "lg"
      ? rawCircleShadow
      : "md";
  const rawTileShadow =
    typeof content.tileShadowStrength === "string" ? content.tileShadowStrength : "";
  const tileShadowStrength =
    rawTileShadow === "none" || rawTileShadow === "sm" || rawTileShadow === "md" || rawTileShadow === "lg"
      ? rawTileShadow
      : "md";
  const accentColor =
    typeof content.accentColor === "string" && content.accentColor.trim()
      ? content.accentColor.trim()
      : BRAND_ACCENT;
  const setItems = (next: PageLinksItem[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof PageLinksItem, value: string) => {
    const next = [...items];
    next[index] = { ...(next[index] ?? {}), [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value) };
    setItems(next);
  };
  const defaultPageSlug = pages[0]?.slug ?? "";
  const addItem = () => {
    const next = [
      ...items,
      { label: editorDefaultLabel(getEditorContentLocale(), "新規"), icon: "info", linkType: "page" as const, pageSlug: defaultPageSlug, link: "" },
    ];
    setItems(next);
    expandLast(next.length);
  };
  const openLinkedPageEditor = (slug: string) => {
    if (typeof window === "undefined") return;
    const target = pages.find((p) => p.slug === slug);
    if (!target?.id) return;
    window.open(`/editor/${target.id}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-3">
      <div className="w-full">
        <label className={labelClass}>{tr("列数")}</label>
        <select
          value={String(columns)}
          onChange={(e) => onUpdate("columns", Number(e.target.value))}
          className={inputClass}
        >
          <option value="2">{tr("2列")}</option>
          <option value="3">{tr("3列")}</option>
          <option value="4">{tr("4列")}</option>
        </select>
      </div>
      <StyleGroup summary="アイコン・表示・影" defaultOpen={false}>
        <div className="w-full">
          <label className={labelClass}>{tr("アイコンサイズ")}</label>
          <select
            aria-label={tr("アイコンサイズ")}
            value={iconSize}
            onChange={(e) => onUpdate("iconSize", e.target.value)}
            className={inputClass}
          >
            <option value="sm">{tr("小")}</option>
            <option value="md">{tr("標準")}</option>
            <option value="lg">{tr("大")}</option>
          </select>
        </div>
        <div className="w-full">
          <label className={labelClass}>{tr("表示スタイル")}</label>
          <select
            aria-label={tr("表示スタイル")}
            value={styleVariant}
            onChange={(e) => onUpdate("styleVariant", e.target.value)}
            className={inputClass}
          >
            <option value="tile">{tr("カードグリッド")}</option>
            <option value="circle">{tr("サークル")}</option>
            <option value="list">{tr("リスト")}</option>
            <option value="poster">{tr("ポスター")}</option>
          </select>
        </div>
        {styleVariant !== "circle" ? (
          <div className="w-full">
            <label className={labelClass}>{tr("アクセント色")}</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={accentColor}
                onChange={(e) => onUpdate("accentColor", e.target.value)}
                className="h-9 w-12 cursor-pointer rounded border border-slate-200"
              />
              <input
                type="text"
                value={accentColor}
                onChange={(e) => onUpdate("accentColor", e.target.value)}
                placeholder={BRAND_ACCENT}
                className={inputClass + " flex-1"}
              />
            </div>
          </div>
        ) : null}
        {styleVariant === "circle" || styleVariant === "list" ? (
          <div className="w-full">
            <label className={labelClass}>
              {styleVariant === "list" ? tr("アイコンの影") : tr("丸アイコンの影")}
            </label>
            <select
              aria-label={tr("アイコンの影の強さ")}
              value={circleShadowStrength}
              onChange={(e) => onUpdate("circleIconShadowStrength", e.target.value)}
              className={inputClass}
            >
              <option value="none">{tr("なし")}</option>
              <option value="sm">{tr("弱い")}</option>
              <option value="md">{tr("標準")}</option>
              <option value="lg">{tr("強い")}</option>
            </select>
          </div>
        ) : (
          <div className="w-full">
            <label className={labelClass}>
              {styleVariant === "poster" ? tr("ポスターの影") : tr("カードタイルの影")}
            </label>
            <select
              aria-label={tr("カードの影の強さ")}
              value={tileShadowStrength}
              onChange={(e) => onUpdate("tileShadowStrength", e.target.value)}
              className={inputClass}
            >
              <option value="none">{tr("なし")}</option>
              <option value="sm">{tr("弱い")}</option>
              <option value="md">{tr("標準")}</option>
              <option value="lg">{tr("強い")}</option>
            </select>
          </div>
        )}
      </StyleGroup>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("リンク項目")}</span>
        <button
          type="button"
          onClick={addItem}
          className={addButtonClass}
        >
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.label)}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <Input
            label={(item.linkType ?? "page") === "url" ? tr("URLラベル（任意）") : tr("ラベル（任意）")}
            value={readJaText(item.label)}
            onChange={(e) => updateItem(i, "label", e.target.value)}
            placeholder={tr("空欄にすると表示しません")}
          />
          <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          {styleVariant !== "circle" ? (
            <>
              <Input
                label={tr("説明（任意）")}
                value={readJaText(item.description)}
                onChange={(e) => updateItem(i, "description", e.target.value)}
                placeholder={tr("空欄にすると表示しません")}
              />
              <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
            </>
          ) : null}
          <IconTokenSelect
            label={tr("アイコン")}
            value={item.icon}
            onChange={(next) => updateItem(i, "icon", next)}
            className={inputClass}
            labelClassName={labelClass}
          />
          <div className="w-full">
            <label className={labelClass}>{tr("リンク先")}</label>
            <select
              value={item.linkType ?? "page"}
              onChange={(e) => {
                const nextType = e.target.value as "page" | "url";
                const next = [...items];
                const current = next[i] ?? {};
                next[i] = {
                  ...current,
                  linkType: nextType,
                  pageSlug:
                    nextType === "page"
                      ? (typeof current.pageSlug === "string" && current.pageSlug) || defaultPageSlug
                      : current.pageSlug,
                };
                setItems(next);
              }}
              className={inputClass}
            >
              <option value="page">{tr("Infomii内で作成したページと連携する")}</option>
              <option value="url">{tr("外部URL")}</option>
            </select>
          </div>
          {(item.linkType ?? "page") === "page" ? (
            <div className="w-full">
              <label className={labelClass}>{tr("ページを選択")}</label>
              <select
                value={readJaText(item.pageSlug) || defaultPageSlug}
                onChange={(e) => updateItem(i, "pageSlug", e.target.value)}
                className={inputClass}
              >
                {pages.length === 0 ? <option value="">{tr("ページがありません")}</option> : null}
                {pages.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.title || p.slug || ""}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => openLinkedPageEditor(item.pageSlug ?? "")}
                disabled={!item.pageSlug}
                className="mt-2 min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {tr("リンク先ページを編集する")}
              </button>
            </div>
          ) : (
            <>
              <Input
                label={tr("URLラベル")}
                value={readJaText(item.label)}
                onChange={(e) => updateItem(i, "label", e.target.value)}
                placeholder={tr("例: 公式サイト")}
              />
              <Input
                label="URL"
                value={readJaText(item.link)}
                onChange={(e) => updateItem(i, "link", e.target.value)}
                placeholder="https://..."
              />
            </>
          )}
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function ChecklistItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as ChecklistItem[];
  const setItems = (next: ChecklistItem[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof ChecklistItem, value: string | boolean) => {
    const next = [...items];
    next[index] = { ...(next[index] ?? {}), [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value) };
    setItems(next);
  };
  const addItem = () => {
    const next = [...items, { text: "", checked: false }];
    setItems(next);
    expandLast(next.length);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("チェック項目")}</span>
        <button type="button" onClick={addItem} className={addButtonClass}>
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.text)}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <Input
            label={tr("項目")}
            value={readJaText(item.text)}
            onChange={(e) => updateItem(i, "text", e.target.value)}
            placeholder={tr("内容")}
          />
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={item.checked === true}
              onChange={(e) => updateItem(i, "checked", e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary"
            />
            <span className="text-sm text-slate-700">{tr("初期状態を完了にする")}</span>
          </label>
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function StepsItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as StepsItem[];
  const setItems = (next: StepsItem[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof StepsItem, value: string) => {
    const next = [...items];
    const current = (next[index] ?? {}) as Record<string, unknown>;
    const prevField = current[field];
    const localizedValue = writeEditorSource(prevField, value, getEditorContentLocale());
    next[index] = { ...(next[index] ?? {}), [field]: localizedValue };
    setItems(next);
  };
  const addItem = () => {
    const next = [...items, { title: "", description: "" }];
    setItems(next);
    expandLast(next.length);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("ステップ")}</span>
        <button type="button" onClick={addItem} className={addButtonClass}>
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readEditorText(item.title, getEditorContentLocale()) || `Step ${i + 1}`}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <Input
            label={tr("Step {n} タイトル").replace("{n}", String(i + 1))}
            value={readEditorText(item.title, getEditorContentLocale())}
            onChange={(e) => updateItem(i, "title", e.target.value)}
            placeholder={tr("手順名")}
            error={readEditorText(item.title, getEditorContentLocale()).trim() ? undefined : tr("必須項目です")}
          />
          <div className="w-full">
            <label className={labelClass}>{tr("説明（任意）")}</label>
            <textarea
              value={readEditorText(item.description, getEditorContentLocale())}
              onChange={(e) => updateItem(i, "description", e.target.value)}
              placeholder={tr("空欄にすると表示しません")}
              rows={2}
              className={inputClass}
            />
            <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          </div>
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function KpiItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as KpiItem[];
  const setItems = (next: KpiItem[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof KpiItem, value: string) => {
    const next = [...items];
    next[index] = { ...(next[index] ?? {}), [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value) };
    setItems(next);
  };
  const addItem = () => {
    const next = [...items, { label: "", value: "" }];
    setItems(next);
    expandLast(next.length);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("数値項目")}</span>
        <button type="button" onClick={addItem} className={addButtonClass}>
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.label)}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <Input
            label={tr("ラベル")}
            value={readJaText(item.label)}
            onChange={(e) => updateItem(i, "label", e.target.value)}
            placeholder={tr("項目名")}
          />
          <Input
            label={tr("値")}
            value={readJaText(item.value)}
            onChange={(e) => updateItem(i, "value", e.target.value)}
            placeholder="15:00 / 120 / 95%"
          />
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

const MIN_PRICING_COLS = 2;
const MAX_PRICING_COLS = 4;

type ComparePricingRow = { label?: unknown; values?: unknown };

function ComparePricingSettings({
  content,
  patchContent,
}: {
  content: Record<string, unknown>;
  patchContent: (patch: Record<string, unknown>) => void;
}) {
  const tr = useSiteText();
  const headers = Array.isArray(content.pricingColumnHeaders)
    ? ([...content.pricingColumnHeaders] as unknown[])
    : [];
  const rows = (Array.isArray(content.pricingRows) ? content.pricingRows : []) as ComparePricingRow[];
  const cols = Math.min(MAX_PRICING_COLS, Math.max(MIN_PRICING_COLS, headers.length));

  const padRowsToHeaders = (newHeaders: unknown[]) => {
    const c = newHeaders.length;
    return rows.map((row) => {
      const vals = Array.isArray(row.values) ? row.values.map((x) => (typeof x === "string" ? x : "")) : [];
      const nextVals = [...vals];
      while (nextVals.length < c) nextVals.push("");
      return { ...row, values: nextVals.slice(0, c) };
    });
  };

  const setHeaders = (newHeaders: unknown[]) => {
    patchContent({
      pricingColumnHeaders: newHeaders,
      pricingRows: padRowsToHeaders(newHeaders),
    });
  };

  const updateHeader = (i: number, v: string) => {
    const next = [...headers];
    next[i] = writeJaTextPreserving(next[i], v);
    setHeaders(next);
  };

  const addColumn = () => {
    if (headers.length >= MAX_PRICING_COLS) return;
    setHeaders([...headers, ""]);
  };

  const removeColumn = () => {
    if (headers.length <= MIN_PRICING_COLS) return;
    setHeaders(headers.slice(0, -1));
  };

  const addRow = () => {
    const blank = Array.from({ length: cols }, () => "");
    patchContent({ pricingRows: [...rows, { label: "", values: blank }] });
  };

  const removeRow = (i: number) => {
    patchContent({ pricingRows: rows.filter((_, idx) => idx !== i) });
  };

  const moveRow = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    const tmp = next[i];
    next[i] = next[j];
    next[j] = tmp;
    patchContent({ pricingRows: next });
  };

  const duplicateRow = (i: number) => {
    const row = rows[i];
    const vals = Array.isArray(row.values) ? row.values.map((x) => (typeof x === "string" ? x : "")) : [];
    const padded = [...vals];
    while (padded.length < cols) padded.push("");
    const labelJa = readJaText((row as Record<string, unknown>).label);
    const copy: ComparePricingRow = {
      label: labelJa ? `${labelJa}（複製）` : "",
      values: [...padded],
    };
    patchContent({ pricingRows: [...rows.slice(0, i + 1), copy, ...rows.slice(i + 1)] });
  };

  const updateRowLabel = (i: number, v: string) => {
    const next = [...rows];
    const cur = next[i] ?? {};
    next[i] = { ...cur, label: writeJaTextPreserving((cur as Record<string, unknown>).label, v) };
    patchContent({ pricingRows: next });
  };

  const updateCell = (ri: number, ci: number, v: string) => {
    const next = rows.map((row, idx) => {
      if (idx !== ri) return row;
      const vals = Array.isArray(row.values) ? row.values.map((x) => (typeof x === "string" ? x : "")) : [];
      const nv = [...vals];
      while (nv.length < cols) nv.push("");
      nv[ci] = v;
      return { ...row, values: nv };
    });
    patchContent({ pricingRows: next });
  };

  const highlightRaw = content.highlightColumnIndex;
  const highlightSelectValue =
    typeof highlightRaw === "number" && Number.isFinite(highlightRaw) ? String(Math.max(0, Math.floor(highlightRaw))) : "";

  const cellInputClass = inputClass + " !min-h-[36px] !py-1.5 text-xs";
  const planPlaceholders = ["シングル", "ダブル", "ツイン", "スイート"] as const;
  const rowLabelPlaceholders = ["おすすめ", "定員", "料金目安", "設備"] as const;

  return (
    <div className="space-y-3">
      <p className={hintMutedClass}>
        {tr("プラン名と各行の内容を下で編集できます。行の並びは「↑」「↓」、同じ内容を増やすときは「複製」が便利です。")}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={addColumn} disabled={headers.length >= MAX_PRICING_COLS} className={addButtonClass}>
          {tr("列を追加（最大4）")}
        </button>
        <button type="button" onClick={removeColumn} disabled={headers.length <= MIN_PRICING_COLS} className={removeButtonClass}>
          {tr("右端の列を削除")}
        </button>
        <button type="button" onClick={addRow} className={addButtonClass}>
          {tr("+ 行を追加")}
        </button>
      </div>
      <div className="w-full">
        <label className={labelClass}>{tr("おすすめ列の強調（公開ページでハイライト）")}</label>
        <select
          value={highlightSelectValue}
          onChange={(e) => {
            const v = e.target.value;
            if (v === "") patchContent({ highlightColumnIndex: null });
            else patchContent({ highlightColumnIndex: Number(v) });
          }}
          className={inputClass}
        >
          <option value="">{tr("なし")}</option>
          {Array.from({ length: cols }, (_, i) => (
            <option key={i} value={i}>
              {readJaText(headers[i]) || tr("列{n}").replace("{n}", String(i + 1))}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
        <p className="text-[11px] font-semibold text-slate-700">{tr("プラン名（列の見出し）")}</p>
        <div className="space-y-2">
          {Array.from({ length: cols }, (_, i) => (
            <div key={i} className="min-w-0">
              <label className="mb-1 block text-[10px] font-medium text-slate-500">{tr("プラン")} {i + 1}</label>
              <input
                type="text"
                value={readJaText(headers[i])}
                onChange={(e) => updateHeader(i, e.target.value)}
                placeholder={tr(planPlaceholders[i] ?? "見出し")}
                className={cellInputClass + " w-full min-w-0"}
                aria-label={tr("列{n}の見出し").replace("{n}", String(i + 1))}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {rows.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 px-3 py-6 text-center text-xs text-slate-500">
            {tr("行がありません。「+ 行を追加」から追加してください。")}
          </p>
        ) : (
          rows.map((row, ri) => {
            const vals = Array.isArray(row.values) ? row.values.map((x) => (typeof x === "string" ? x : "")) : [];
            const padded = [...vals];
            while (padded.length < cols) padded.push("");
            return (
              <div key={ri} className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <label className="mb-1 block text-[10px] font-medium text-slate-500">{tr("項目")}</label>
                    <input
                      type="text"
                      value={readJaText((row as Record<string, unknown>).label)}
                      onChange={(e) => updateRowLabel(ri, e.target.value)}
                      placeholder={tr(rowLabelPlaceholders[ri] ?? "例: 定員")}
                      className={cellInputClass + " w-full min-w-0"}
                      aria-label={tr("行{n}の見出し").replace("{n}", String(ri + 1))}
                    />
                  </div>
                  <div className="flex shrink-0 flex-col gap-1 pt-4">
                    <button
                      type="button"
                      onClick={() => moveRow(ri, -1)}
                      disabled={ri === 0}
                      className={`${reorderButtonClass} !min-h-[30px] !min-w-0 !px-2 !py-0.5 text-[11px] disabled:opacity-40`}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveRow(ri, 1)}
                      disabled={ri >= rows.length - 1}
                      className={`${reorderButtonClass} !min-h-[30px] !min-w-0 !px-2 !py-0.5 text-[11px] disabled:opacity-40`}
                    >
                      ↓
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {Array.from({ length: cols }, (_, ci) => (
                    <div key={ci} className="min-w-0">
                      <label className="mb-1 block truncate text-[10px] font-medium text-slate-500">
                        {readJaText(headers[ci]) || tr("プラン {n}").replace("{n}", String(ci + 1))}
                      </label>
                      <input
                        type="text"
                        value={padded[ci] ?? ""}
                        onChange={(e) => updateCell(ri, ci, e.target.value)}
                        placeholder={tr("内容")}
                        className={cellInputClass + " w-full min-w-0"}
                        aria-label={tr("行{r}・列{c}").replace("{r}", String(ri + 1)).replace("{c}", String(ci + 1))}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => duplicateRow(ri)}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                  >
                    {tr("複製")}
                  </button>
                  <button type="button" onClick={() => removeRow(ri)} className={`${removeButtonClass} !min-h-[30px] text-[11px]`}>
                    {tr("削除")}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function ScheduleItemsEditor({
  content,
  onUpdate,
  isBusinessEnabled,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
  isBusinessEnabled: boolean;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as ScheduleItem[];
  const rules = (Array.isArray(content.rules) ? content.rules : []) as ScheduleRule[];
  const dynamicEnabled = content.dynamicEnabled === true;
  const setItems = (next: ScheduleItem[]) => onUpdate("items", next);
  const setRules = (next: ScheduleRule[]) => onUpdate("rules", next);
  const updateItem = (index: number, field: keyof ScheduleItem, value: string) => {
    const next = [...items];
    next[index] = { ...(next[index] ?? {}), [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value) };
    setItems(next);
  };
  const addItem = () =>
    setItems([
      ...items,
      {
        day: "",
        time: "",
        label: "",
      },
    ]);
  const removeItem = (index: number) => setItems(items.filter((_, i) => i !== index));
  const moveItem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    setItems(next);
    // Keep rules aligned with item reorder.
    const remapped = rules.map((rule) => {
      if (typeof rule.itemIndex !== "number") return rule;
      if (rule.itemIndex === index) return { ...rule, itemIndex: target };
      if (rule.itemIndex === target) return { ...rule, itemIndex: index };
      return rule;
    });
    setRules(remapped);
  };
  const updateRule = (index: number, patch: Partial<ScheduleRule>) => {
    const next = [...rules];
    next[index] = { ...(next[index] ?? {}), ...patch };
    setRules(next);
  };
  const addRule = () =>
    setRules([
      ...rules,
      { itemIndex: 0, days: [1, 2, 3, 4, 5, 6, 0], start: "09:00", end: "18:00", startDate: "", endDate: "" },
    ]);
  const removeRule = (index: number) => setRules(rules.filter((_, i) => i !== index));
  const dayOptions = [
    { v: 0, label: "日曜日" },
    { v: 1, label: "月曜日" },
    { v: 2, label: "火曜日" },
    { v: 3, label: "水曜日" },
    { v: 4, label: "木曜日" },
    { v: 5, label: "金曜日" },
    { v: 6, label: "土曜日" },
  ] as const;
  const daySummary = (days: number[] | undefined): string => {
    const normalized = Array.isArray(days) ? days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) : [];
    if (normalized.length === 7) return tr("毎日");
    if (normalized.length === 0) return tr("未指定");
    return normalized.map((d) => tr(dayOptions.find((opt) => opt.v === d)?.label ?? "")).join(tr("・"));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("日程項目")}</span>
        <button type="button" onClick={addItem} className={addButtonClass}>
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <div key={i} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => moveItem(i, -1)}
              disabled={i === 0}
              className={`${reorderButtonClass} disabled:opacity-40`}
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => moveItem(i, 1)}
              disabled={i === items.length - 1}
              className={`${reorderButtonClass} disabled:opacity-40`}
            >
              ↓
            </button>
            <button type="button" onClick={() => removeItem(i)} className={removeButtonClass}>
              {tr("削除")}
            </button>
          </div>
          <Input
            label={tr("曜日・区分")}
            value={item.day ?? ""}
            onChange={(e) => updateItem(i, "day", e.target.value)}
            placeholder={tr("毎日 / 平日 / 土日")}
          />
          <Input
            label={tr("時間")}
            value={item.time ?? ""}
            onChange={(e) => updateItem(i, "time", e.target.value)}
            placeholder="7:00-22:00"
          />
          <Input
            label={tr("補足（任意）")}
            value={item.label ?? ""}
            onChange={(e) => updateItem(i, "label", e.target.value)}
            placeholder={tr("空欄にすると表示しません")}
          />
          <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
        </div>
      ))}
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-700">{tr("動的強調（Businessプラン限定）")}</p>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={dynamicEnabled}
              disabled={!isBusinessEnabled}
              onChange={(e) => onUpdate("dynamicEnabled", e.target.checked)}
              className="rounded border-slate-300"
            />
            {tr("有効")}
          </label>
        </div>
        {!isBusinessEnabled ? (
          <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs text-amber-800">
            {tr("この機能はBusinessプランで利用できます。Businessプラン未加入では静的表示にフォールバックします。")}
          </p>
        ) : null}
        <div className="mt-3 space-y-2">
          <Input
            label={tr("タイムゾーン")}
            value={typeof content.timezone === "string" ? content.timezone : "Asia/Tokyo"}
            onChange={(e) => onUpdate("timezone", e.target.value.trim() || "Asia/Tokyo")}
            placeholder="Asia/Tokyo"
            disabled={!isBusinessEnabled}
          />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">{tr("動的ルール")}</span>
            <button
              type="button"
              onClick={addRule}
              disabled={!isBusinessEnabled}
              className={`${addButtonClass} disabled:opacity-40`}
            >
              {tr("+ ルール追加")}
            </button>
          </div>
          {rules.map((rule, i) => {
            const selectedDays = Array.isArray(rule.days) ? rule.days : [];
            return (
              <div key={i} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex justify-between">
                  <p className="text-xs font-medium text-slate-700">{tr("ルール")} {i + 1}</p>
                  <button
                    type="button"
                    onClick={() => removeRule(i)}
                    disabled={!isBusinessEnabled}
                    className={`${removeButtonClass} disabled:opacity-40`}
                  >
                    {tr("削除")}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="col-span-2">
                    <label className={labelClass}>{tr("対象行")}</label>
                    <select
                      value={typeof rule.itemIndex === "number" ? rule.itemIndex : 0}
                      onChange={(e) => updateRule(i, { itemIndex: parseInt(e.target.value, 10) || 0 })}
                      disabled={!isBusinessEnabled}
                      className={inputClass}
                    >
                      {items.map((item, idx) => (
                        <option key={idx} value={idx}>
                          {item.day || tr("行 {n}").replace("{n}", String(idx + 1))} / {item.time || "-"}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input
                    label={tr("開始時刻")}
                    value={typeof rule.start === "string" ? rule.start : ""}
                    onChange={(e) => updateRule(i, { start: e.target.value })}
                    placeholder="09:00"
                    disabled={!isBusinessEnabled}
                  />
                  <Input
                    label={tr("終了時刻")}
                    value={typeof rule.end === "string" ? rule.end : ""}
                    onChange={(e) => updateRule(i, { end: e.target.value })}
                    placeholder="18:00"
                    disabled={!isBusinessEnabled}
                  />
                  <div>
                    <label className={labelClass}>{tr("開始日（任意）")}</label>
                    <input
                      type="date"
                      value={typeof rule.startDate === "string" ? rule.startDate : ""}
                      onChange={(e) => updateRule(i, { startDate: e.target.value })}
                      className={inputClass}
                      disabled={!isBusinessEnabled}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>{tr("終了日（任意）")}</label>
                    <input
                      type="date"
                      value={typeof rule.endDate === "string" ? rule.endDate : ""}
                      onChange={(e) => updateRule(i, { endDate: e.target.value })}
                      className={inputClass}
                      disabled={!isBusinessEnabled}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-500">{tr("曜日")}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {dayOptions.map((opt) => {
                      const checked = selectedDays.includes(opt.v);
                      return (
                        <label
                          key={opt.v}
                          className={
                            "inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs " +
                            (checked ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700")
                          }
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? Array.from(new Set([...selectedDays, opt.v]))
                                : selectedDays.filter((d) => d !== opt.v);
                              updateRule(i, { days: next });
                            }}
                            disabled={!isBusinessEnabled}
                            className="sr-only"
                          />
                          {tr(opt.label)}
                        </label>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-slate-500">{tr("選択:")} {daySummary(selectedDays)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MenuHeroFields({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const heroAlt = typeof content.heroAlt === "string" ? content.heroAlt : "";

  return (
    <div className="space-y-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-3">
      <p className="text-xs font-medium text-slate-600">{tr("カード上部ヒーロー（任意）")}</p>
      <ImageUpload
        previewUrl={typeof content.heroSrc === "string" ? content.heroSrc : ""}
        onUploaded={(url) => onUpdate("heroSrc", url)}
        className="!items-start !rounded-lg !border !border-slate-200 !bg-white !p-3"
      />
      <Input
        label={tr("ヒーロー代替テキスト")}
        value={heroAlt}
        onChange={(e) => onUpdate("heroAlt", e.target.value)}
        placeholder={tr("任意（アクセシビリティ）")}
      />
    </div>
  );
}

function MenuItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as MenuItem[];
  const setItems = (next: MenuItem[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof MenuItem, value: string) => {
    const next = [...items];
    next[index] = { ...(next[index] ?? {}), [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value) };
    setItems(next);
  };
  const addItem = () => {
    const next = [...items, { name: "", price: "", description: "", imageSrc: "", imageAlt: "" }];
    setItems(next);
    expandLast(next.length);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("メニュー項目")}</span>
        <button type="button" onClick={addItem} className={addButtonClass}>
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.name) || tr("メニュー {n}").replace("{n}", String(i + 1))}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <Input
            label={tr("メニュー名")}
            value={item.name ?? ""}
            onChange={(e) => updateItem(i, "name", e.target.value)}
            placeholder={tr("朝食ビュッフェ")}
          />
          <Input
            label={tr("価格")}
            value={item.price ?? ""}
            onChange={(e) => updateItem(i, "price", e.target.value)}
            placeholder={tr("1,800円")}
          />
          <Input
            label={tr("説明（任意）")}
            value={item.description ?? ""}
            onChange={(e) => updateItem(i, "description", e.target.value)}
            placeholder={tr("空欄にすると表示しません")}
          />
          <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          <ImageUpload
            previewUrl={item.imageSrc}
            onUploaded={(url) => updateItem(i, "imageSrc", url)}
            className="!items-start !rounded-lg !border !border-slate-200 !bg-white !p-3"
          />
          <Input
            label={tr("品目画像の代替テキスト")}
            value={item.imageAlt ?? ""}
            onChange={(e) => updateItem(i, "imageAlt", e.target.value)}
            placeholder={tr("任意")}
          />
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function MenuTagItemsEditor({
  items,
  onChange,
}: {
  items: MenuTagItem[];
  onChange: (next: MenuTagItem[]) => void;
}) {
  const tr = useSiteText();
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } =
    useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof MenuTagItem, value: string) => {
    const next = [...items];
    next[index] = { ...(next[index] ?? {}), [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value) };
    onChange(next);
  };
  const addItem = () => {
    const next = [...items, { name: "", price: "", description: "", tag: "", imageSrc: "", imageAlt: "" }];
    onChange(next);
    expandLast(next.length);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("品目")}</span>
        <button type="button" onClick={addItem} className={addButtonClass}>
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
          key={i}
          label={readJaText(item.name) || tr("品目 {n}").replace("{n}", String(i + 1))}
          expanded={expandedIndex === i}
          onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
          index={i}
          count={items.length}
          onMoveUp={() => moveKeepingExpanded(items, i, -1, onChange)}
          onMoveDown={() => moveKeepingExpanded(items, i, 1, onChange)}
          onReorder={(to) => reorderKeepingExpanded(items, i, to, onChange)}
          onRemove={() => {
            onChange(items.filter((_, idx) => idx !== i));
            afterRemove(i, items.length - 1);
          }}
        >
          <Input label={tr("名前")} value={item.name ?? ""} onChange={(e) => updateItem(i, "name", e.target.value)} />
          <Input label={tr("価格")} value={item.price ?? ""} onChange={(e) => updateItem(i, "price", e.target.value)} />
          <Input
            label={tr("説明（任意）")}
            value={item.description ?? ""}
            onChange={(e) => updateItem(i, "description", e.target.value)}
            placeholder={tr("空欄にすると表示しません")}
          />
          <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          <Input label={tr("タグ（任意）")} value={item.tag ?? ""} onChange={(e) => updateItem(i, "tag", e.target.value)} placeholder={tr("人気 / 新作")} />
          <ImageUpload
            previewUrl={item.imageSrc}
            onUploaded={(url) => updateItem(i, "imageSrc", url)}
            className="!items-start !rounded-lg !border !border-slate-200 !bg-white !p-3"
          />
          <Input
            label={tr("品目画像の代替テキスト")}
            value={item.imageAlt ?? ""}
            onChange={(e) => updateItem(i, "imageAlt", e.target.value)}
            placeholder={tr("任意")}
          />
        </CollapsibleItemSection>
      ))}
    </div>
  );
}

function MenuCategoriesGroupsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const categories = (Array.isArray(content.categories) ? content.categories : []) as MenuCategoryRow[];
  const setCategories = (next: MenuCategoryRow[]) => onUpdate("categories", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(categories.length);
  const updateCatTitle = (ci: number, title: string) => {
    const next = [...categories];
    next[ci] = { ...(next[ci] ?? {}), title };
    setCategories(next);
  };
  const updateCatField = (ci: number, field: keyof MenuCategoryRow, value: string) => {
    const next = [...categories];
    next[ci] = { ...(next[ci] ?? {}), [field]: writeJaTextPreserving((next[ci] as Record<string, unknown> | undefined)?.[field], value) };
    setCategories(next);
  };
  const updateCatItems = (ci: number, items: MenuTagItem[]) => {
    const next = [...categories];
    next[ci] = { ...(next[ci] ?? {}), items };
    setCategories(next);
  };
  const addCategory = () => {
    const next = [
      ...categories,
      {
        title: "新規カテゴリ",
        imageSrc: "",
        imageAlt: "",
        items: [{ name: "", price: "", description: "", tag: "", imageSrc: "", imageAlt: "" }],
      },
    ];
    setCategories(next);
    expandLast(next.length);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("カテゴリ")}</span>
        <button type="button" onClick={addCategory} className={addButtonClass}>
          {tr("+ カテゴリ追加")}
        </button>
      </div>
      {categories.map((cat, ci) => (
        <CollapsibleItemSection
            key={ci}
            label={readJaText(cat.title) || tr("カテゴリ {n}").replace("{n}", String(ci + 1))}
            expanded={expandedIndex === ci}
            onToggle={() => setExpandedIndex(expandedIndex === ci ? null : ci)}
            index={ci}
            count={categories.length}
            onMoveUp={() => moveKeepingExpanded(categories, ci, -1, setCategories)}
            onMoveDown={() => moveKeepingExpanded(categories, ci, 1, setCategories)}
            onReorder={(to) => reorderKeepingExpanded(categories, ci, to, setCategories)}
            onRemove={() => {
              setCategories(categories.filter((_, idx) => idx !== ci));
              afterRemove(ci, categories.length - 1);
            }}
            removeLabel={tr("カテゴリを削除")}
          >
            <Input
            label={tr("カテゴリ名")}
            value={cat.title ?? ""}
            onChange={(e) => updateCatTitle(ci, e.target.value)}
            placeholder={tr("フード / ドリンク")}
          />
          <p className="mt-3 text-[11px] font-medium text-slate-500">{tr("カテゴリ画像（任意・バナー）")}</p>
          <ImageUpload
            previewUrl={typeof categories[ci]?.imageSrc === "string" ? categories[ci]?.imageSrc : ""}
            onUploaded={(url) => updateCatField(ci, "imageSrc", url)}
            className="!items-start !rounded-lg !border !border-slate-200 !bg-white !p-3"
          />
          <Input
            label={tr("カテゴリ画像の代替テキスト")}
            value={cat.imageAlt ?? ""}
            onChange={(e) => updateCatField(ci, "imageAlt", e.target.value)}
            placeholder={tr("任意")}
          />
          <div className="mt-3">
            <MenuTagItemsEditor
              items={Array.isArray(cat.items) ? cat.items : []}
              onChange={(items) => updateCatItems(ci, items)}
            />
          </div>
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function DrinkItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as DrinkItem[];
  const setItems = (next: DrinkItem[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof DrinkItem, value: string) => {
    const next = [...items];
    next[index] = { ...(next[index] ?? {}), [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value) };
    setItems(next);
  };
  const addItem = () => {
    const next = [...items, { name: "", sizes: "", note: "", imageSrc: "", imageAlt: "" }];
    setItems(next);
    expandLast(next.length);
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("ドリンク")}</span>
        <button type="button" onClick={addItem} className={addButtonClass}>
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.name) || tr("ドリンク {n}").replace("{n}", String(i + 1))}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <Input label={tr("名称")} value={item.name ?? ""} onChange={(e) => updateItem(i, "name", e.target.value)} />
          <Input label={tr("サイズ・価格")} value={item.sizes ?? ""} onChange={(e) => updateItem(i, "sizes", e.target.value)} placeholder={tr("S 350円 / L 450円")} />
          <Input label={tr("備考")} value={item.note ?? ""} onChange={(e) => updateItem(i, "note", e.target.value)} placeholder="ICE/HOT" />
          <ImageUpload
            previewUrl={item.imageSrc}
            onUploaded={(url) => updateItem(i, "imageSrc", url)}
            className="!items-start !rounded-lg !border !border-slate-200 !bg-white !p-3"
          />
          <Input label={tr("品目画像の代替テキスト")} value={item.imageAlt ?? ""} onChange={(e) => updateItem(i, "imageAlt", e.target.value)} placeholder={tr("任意")} />
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function SalonItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as SalonItem[];
  const setItems = (next: SalonItem[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof SalonItem, value: string) => {
    const next = [...items];
    next[index] = { ...(next[index] ?? {}), [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value) };
    setItems(next);
  };
  const addItem = () => {
    const next = [...items, { name: "", duration: "", price: "", description: "", imageSrc: "", imageAlt: "" }];
    setItems(next);
    expandLast(next.length);
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("施術")}</span>
        <button type="button" onClick={addItem} className={addButtonClass}>
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.name) || tr("施術 {n}").replace("{n}", String(i + 1))}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <Input label={tr("施術名")} value={item.name ?? ""} onChange={(e) => updateItem(i, "name", e.target.value)} />
          <Input label={tr("所要時間")} value={item.duration ?? ""} onChange={(e) => updateItem(i, "duration", e.target.value)} placeholder={tr("60分")} />
          <Input label={tr("価格")} value={item.price ?? ""} onChange={(e) => updateItem(i, "price", e.target.value)} />
          <Input
            label={tr("説明（任意）")}
            value={item.description ?? ""}
            onChange={(e) => updateItem(i, "description", e.target.value)}
            placeholder={tr("空欄にすると表示しません")}
          />
          <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
          <ImageUpload
            previewUrl={item.imageSrc}
            onUploaded={(url) => updateItem(i, "imageSrc", url)}
            className="!items-start !rounded-lg !border !border-slate-200 !bg-white !p-3"
          />
          <Input label={tr("品目画像の代替テキスト")} value={item.imageAlt ?? ""} onChange={(e) => updateItem(i, "imageAlt", e.target.value)} placeholder={tr("任意")} />
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function ComboItemsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as ComboItem[];
  const setItems = (next: ComboItem[]) => onUpdate("items", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(items.length);
  const updateItem = (index: number, field: keyof ComboItem, value: string) => {
    const next = [...items];
    next[index] = { ...(next[index] ?? {}), [field]: writeJaTextPreserving((next[index] as Record<string, unknown> | undefined)?.[field], value) };
    setItems(next);
  };
  const addItem = () => {
    const next = [...items, { name: "", includes: "", price: "", imageSrc: "", imageAlt: "" }];
    setItems(next);
    expandLast(next.length);
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("セット")}</span>
        <button type="button" onClick={addItem} className={addButtonClass}>
          {tr("+ 追加")}
        </button>
      </div>
      {items.map((item, i) => (
        <CollapsibleItemSection
            key={i}
            label={readJaText(item.name) || tr("セット {n}").replace("{n}", String(i + 1))}
            expanded={expandedIndex === i}
            onToggle={() => setExpandedIndex(expandedIndex === i ? null : i)}
            index={i}
            count={items.length}
            onMoveUp={() => moveKeepingExpanded(items, i, -1, setItems)}
            onMoveDown={() => moveKeepingExpanded(items, i, 1, setItems)}
            onReorder={(to) => reorderKeepingExpanded(items, i, to, setItems)}
            onRemove={() => {
              setItems(items.filter((_, idx) => idx !== i));
              afterRemove(i, items.length - 1);
            }}
          >
            <Input label={tr("セット名")} value={item.name ?? ""} onChange={(e) => updateItem(i, "name", e.target.value)} />
          <Input label={tr("内容")} value={item.includes ?? ""} onChange={(e) => updateItem(i, "includes", e.target.value)} />
          <Input label={tr("価格")} value={item.price ?? ""} onChange={(e) => updateItem(i, "price", e.target.value)} />
          <ImageUpload
            previewUrl={item.imageSrc}
            onUploaded={(url) => updateItem(i, "imageSrc", url)}
            className="!items-start !rounded-lg !border !border-slate-200 !bg-white !p-3"
          />
          <Input label={tr("品目画像の代替テキスト")} value={item.imageAlt ?? ""} onChange={(e) => updateItem(i, "imageAlt", e.target.value)} placeholder={tr("任意")} />
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function MenuTimeBandSlotsEditor({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const slots = (Array.isArray(content.slots) ? content.slots : []) as TimeSlotRow[];
  const setSlots = (next: TimeSlotRow[]) => onUpdate("slots", next);
  const { expandedIndex, setExpandedIndex, expandLast, afterRemove, moveKeepingExpanded, reorderKeepingExpanded } = useCollapsibleItemIndex(slots.length);
  const updateSlot = (si: number, patch: Partial<TimeSlotRow>) => {
    const next = [...slots];
    next[si] = { ...(next[si] ?? {}), ...patch };
    setSlots(next);
  };
  const updateSlotItems = (si: number, items: MenuTagItem[]) => updateSlot(si, { items });
  const addSlot = () => {
    const next = [
      ...slots,
      {
        label: "ランチ",
        start: "11:00",
        end: "14:00",
        items: [{ name: "", price: "", description: "", tag: "", imageSrc: "", imageAlt: "" }],
      },
    ];
    setSlots(next);
    expandLast(next.length);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{tr("時間帯スロット")}</span>
        <button type="button" onClick={addSlot} className={addButtonClass}>
          {tr("+ 追加")}
        </button>
      </div>
      {slots.map((slot, si) => (
        <CollapsibleItemSection
            key={si}
            label={readJaText(slot.label) || tr("スロット {n}").replace("{n}", String(si + 1))}
            expanded={expandedIndex === si}
            onToggle={() => setExpandedIndex(expandedIndex === si ? null : si)}
            index={si}
            count={slots.length}
            onMoveUp={() => moveKeepingExpanded(slots, si, -1, setSlots)}
            onMoveDown={() => moveKeepingExpanded(slots, si, 1, setSlots)}
            onReorder={(to) => reorderKeepingExpanded(slots, si, to, setSlots)}
            onRemove={() => {
              setSlots(slots.filter((_, idx) => idx !== si));
              afterRemove(si, slots.length - 1);
            }}
            removeLabel={tr("スロット削除")}
          >
            <Input label={tr("表示名")} value={slot.label ?? ""} onChange={(e) => updateSlot(si, { label: e.target.value })} />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Input label={tr("開始 (HH:MM)")} value={slot.start ?? ""} onChange={(e) => updateSlot(si, { start: e.target.value })} />
            <Input label={tr("終了 (HH:MM)")} value={slot.end ?? ""} onChange={(e) => updateSlot(si, { end: e.target.value })} />
          </div>
          <p className="mt-2 text-[11px] text-slate-500">{tr("同日の範囲のみ対応（終了は含まない）")}</p>
          <div className="mt-3">
            <MenuTagItemsEditor
              items={Array.isArray(slot.items) ? slot.items : []}
              onChange={(items) => updateSlotItems(si, items)}
            />
          </div>
          </CollapsibleItemSection>
      ))}
    </div>
  );
}

function normalizeMenuGridRows(rawRows: unknown, columns: number): LocalizedString[][] {
  if (!Array.isArray(rawRows)) return [];
  return rawRows
    .filter((row) => Array.isArray(row))
    .map((row) => {
      const next = (row as unknown[]).slice(0, columns).map((cell) => (cell ?? "") as LocalizedString);
      while (next.length < columns) next.push("");
      return next;
    });
}

/** Colors may be stored as { ja, en, zh, ko } after translation. The block resolves that; settings must too. */
function withPlainColors(content: Record<string, unknown>): Record<string, unknown> {
  const keys = ["accentColor", "color", "gradientTo"] as const;
  let next = content;
  for (const key of keys) {
    if (!(key in content)) continue;
    const plain = readStoredColor(content[key], "");
    if (!plain || content[key] === plain) continue;
    if (next === content) next = { ...content };
    next[key] = plain;
  }
  return next;
}

/** CardSettings panel: shows Content, Appearance, and Behavior for the selected card. Updates the canvas in real time. */
export function CardSettings({
  card,
  onUpdate,
  onDuplicateCard,
  onRemoveCard,
  onMoveCardUp,
  onMoveCardDown,
  canMoveCardUp = false,
  canMoveCardDown = false,
  demoMode = false,
  onLockedAction,
  lastAddedCardId = null,
  isBusinessEnabled = false,
  isBusinessPlan = false,
  canUseProBlocks = false,
  libraryAudience = "hotel",
}: CardSettingsProps) {
  const tr = useSiteText();
  const uiLanguage = useSiteLanguage();
  setEditorContentLocale(uiLanguage);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activePalette, setActivePalette] = useState<SettingsPalette>("content");
  const { isNativeUi } = useClientShell();

  useEffect(() => {
    if (card?.id) {
      const isNewlyAdded = card.id === lastAddedCardId;
      scrollRef.current?.scrollTo({ top: 0, behavior: isNewlyAdded ? "auto" : "smooth" });
    }
  }, [card?.id, lastAddedCardId]);

  if (!card) {
    return (
      <div className={"flex min-h-0 flex-1 flex-col overflow-hidden" + (isNativeUi ? " app-native-settings-root" : "")}>
        <div className={isNativeUi ? "app-native-settings-empty" : "border-b border-slate-200 bg-white px-4 py-3"}>
          <h2 className={isNativeUi ? "text-base font-extrabold text-[var(--app-text)]" : "text-sm font-semibold text-slate-800"}>
            {isNativeUi ? tr("ブロックを選んで編集") : tr("ブロックを選択")}
          </h2>
          <p className={isNativeUi ? "mt-2 text-sm leading-relaxed text-[var(--app-text-muted)]" : "mt-1 text-[11px] leading-snug text-slate-400"}>
            {isNativeUi
              ? tr("ページ上のブロックをタップすると、内容や見た目をここで整えられます。")
              : tr("キャンバスでブロックを選ぶと、ここで編集できます。")}
          </p>
        </div>
      </div>
    );
  }

  const content = withPlainColors(card.content as Record<string, unknown>);
  const liveOpsKey = liveOpsKeyForCardType(card.type);
  const style = (card.style ?? {}) as Record<string, unknown>;
  const position = (style._position ?? {}) as Record<string, unknown>;
  const rawSpaceHeight = Number(position.h ?? content.height ?? 48);
  const spaceHeight = Number.isFinite(rawSpaceHeight) ? Math.max(24, Math.min(480, rawSpaceHeight)) : 48;
  const update = (key: string, value: unknown) => {
    onUpdate(card.id, { content: { ...content, [key]: value } });
  };
  const patchContent = (patch: Record<string, unknown>) => {
    onUpdate(card.id, { content: { ...content, ...patch } });
  };
  const updateStyle = (key: string, value: unknown) => {
    const next = value === undefined || value === "" ? undefined : value;
    const nextStyle = next != null ? { ...style, [key]: next } : { ...style };
    if (next === undefined) delete nextStyle[key];
    // Keep sectionTitle content.align in sync so the accent bar follows 寄せ.
    if (card.type === "sectionTitle" && key === "textAlign") {
      const align = next === "center" || next === "left" ? next : "left";
      onUpdate(card.id, {
        style: nextStyle,
        content: { ...content, align },
      } as CardUpdatePatch);
      return;
    }
    onUpdate(card.id, { style: nextStyle } as CardUpdatePatch);
  };
  const updateStyles = (patch: Record<string, unknown>) => {
    const nextStyle = { ...style } as Record<string, unknown>;
    for (const [key, value] of Object.entries(patch)) {
      const next = value === undefined || value === "" ? undefined : value;
      if (next === undefined) delete nextStyle[key];
      else nextStyle[key] = next;
    }
    onUpdate(card.id, { style: nextStyle } as CardUpdatePatch);
  };
  /** 多言語フィールドの表示値（日本語を優先） */
  const display = (key: string) =>
    readEditorText(content[key], getEditorContentLocale());

  const isProOnlyCard = PRO_AND_ABOVE_CARD_TYPES.includes(card.type);
  const isBusinessOnlyCard = BUSINESS_ONLY_CARD_TYPES.includes(card.type);
  const supportsBusinessTonePreset =
    isBusinessOnlyCard && card.type !== "menu_time_band";
  const proLocked = isProOnlyCard && !canUseProBlocks;
  const businessLocked = isBusinessOnlyCard && !isBusinessEnabled;
  const planLocked = proLocked || businessLocked;
  const noTextFormattingCardTypes: Array<EditorCard["type"]> = ["divider", "space"];
  const noTitleTypographyCardTypes: Array<EditorCard["type"]> = ["text", "image", "divider", "space"];
  const noBodyTypographyCardTypes: Array<EditorCard["type"]> = ["button", "action", "divider", "space"];
  const noTextAlignCardTypes: Array<EditorCard["type"]> = [
    "action",
    "button",
    "pageLinks",
    "schedule",
    "kpi",
    "compare",
    "campaign_timer",
    "social_links",
    "progress_steps",
    "image",
    "video",
    "divider",
    "space",
  ];
  const noLineHeightCardTypes: Array<EditorCard["type"]> = [
    "action",
    "button",
    "pageLinks",
    "schedule",
    "kpi",
    "compare",
    "campaign_timer",
    "social_links",
    "progress_steps",
    "image",
    "video",
    "divider",
    "space",
  ];
  const supportsTextFormatting = !noTextFormattingCardTypes.includes(card.type);
  const supportsTextAlign = !noTextAlignCardTypes.includes(card.type);
  const supportsLineHeight = !noLineHeightCardTypes.includes(card.type);
  const supportsBoxColor = showsBoxColor(card.type, content);
  // Size/weight are per title & body only — no block-wide「全体」bulk control.
  const supportsTitleTypography = !noTitleTypographyCardTypes.includes(card.type);
  const supportsBodyTypography =
    !noBodyTypographyCardTypes.includes(card.type) &&
    !(card.type === "hero_slider" && content.showCaptions === false) &&
    !(card.type === "image_tiles" && content.showLabels === false);
  const supportsTitleFontWeight = supportsTitleTypography;
  const supportsBodyFontWeight = supportsBodyTypography;
  const canEditCard = Boolean(onDuplicateCard || onRemoveCard);
  const canReorderCard = Boolean(onMoveCardUp || onMoveCardDown);
  const jumpToSection = (sectionId: string) => {
    const container = scrollRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(`#${sectionId}`);
    if (!target) return;
    const details = target.closest("details");
    if (details instanceof HTMLDetailsElement) {
      details.open = true;
    }
    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const nextTop = container.scrollTop + (targetRect.top - containerRect.top) - 8;
    container.scrollTo({ top: Math.max(0, nextTop), behavior: "smooth" });
  };
  const activatePalette = (palette: SettingsPalette, sectionId: string) => {
    setActivePalette(palette);
    window.setTimeout(() => jumpToSection(sectionId), 0);
  };
  const handleDuplicateCard = () => {
    if (!card || !onDuplicateCard) return;
    onDuplicateCard(card.id);
  };
  const handleRemoveCard = () => {
    if (!card || !onRemoveCard) return;
    onRemoveCard(card.id);
  };
  const isDeleteProtected = Boolean(style.deleteProtected);
  const toggleDeleteProtection = () => {
    updateStyle("deleteProtected", !isDeleteProtected);
  };

  /** 多言語フィールドの更新（変更した日本語だけを再翻訳の対象にする）。翻訳は公開・プレビュー時に一括実行。 */
  const updateLocalized = (key: string, value: string) => {
    const cur = content[key];
    const next = writeEditorSource(cur, value, getEditorContentLocale());
    update(key, next);
  };

  if (planLocked) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0 border-b border-slate-200 bg-white px-4 pt-3 pb-2">
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 truncate text-sm font-semibold text-slate-800">
              {tr(getCardTypeLabel(card.type, libraryAudience))}
            </p>
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={toggleDeleteProtection}
                disabled
                aria-label={isDeleteProtected ? tr("削除保護: ロック中") : tr("削除保護: ロック解除中")}
                title={isDeleteProtected ? tr("削除保護: ロック中（このブロックは編集不可）") : tr("削除保護: ロック解除中（このブロックは編集不可）")}
                className={webToolBtnClass + (isDeleteProtected ? " text-emerald-700" : "")}
              >
                {isDeleteProtected ? (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <rect x="5" y="11" width="14" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 1 1 8 0v4" />
                  </svg>
                ) : (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <rect x="5" y="11" width="14" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 0 1 7-2" />
                  </svg>
                )}
              </button>
              {canReorderCard ? (
                <>
                  <button
                    type="button"
                    onClick={onMoveCardUp}
                    disabled={!canMoveCardUp}
                    aria-label={tr("ブロックを上へ移動")}
                    className={webToolBtnClass}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={onMoveCardDown}
                    disabled={!canMoveCardDown}
                    aria-label={tr("ブロックを下へ移動")}
                    className={webToolBtnClass}
                  >
                    ↓
                  </button>
                </>
              ) : null}
              {canEditCard ? (
                <>
                  <button
                    type="button"
                    onClick={handleDuplicateCard}
                    disabled={!onDuplicateCard}
                    aria-label={tr("コピー")}
                    title={tr("コピー")}
                    className={webToolBtnClass}
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <rect x="9" y="9" width="13" height="13" rx="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveCard}
                    disabled={!onRemoveCard}
                    aria-label={tr("削除")}
                    title={tr("削除")}
                    className={webToolDangerBtnClass}
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                    </svg>
                  </button>
                </>
              ) : null}
            </div>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-slate-400">
            {businessLocked ? tr("Businessプラン限定ブロック") : tr("Proプラン以上のブロック")}
          </p>
        </div>
        <div
          ref={scrollRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 pb-8"
        >
          <section className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900">
            {businessLocked
              ? tr("このブロックの編集はBusinessプランでご利用いただけます。公開ページでの表示は維持されます。")
              : tr("このブロックの編集はProプラン以上でご利用いただけます。公開ページでの表示は維持されます。")}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className={"flex min-h-0 flex-1 flex-col overflow-hidden" + (isNativeUi ? " app-native-settings-root" : "")}>
      <div
        className={
          "shrink-0 border-b bg-white px-4 " +
          (isNativeUi
            ? "app-native-settings-chrome flex flex-col border-[var(--app-border)]"
            : "border-slate-200 pt-3")
        }
      >
        {isNativeUi ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <p className="app-native-settings-chrome__type flex min-w-0 items-center gap-1.5 tracking-tight text-[var(--app-text)]">
              <svg
                className="h-3.5 w-3.5 shrink-0 text-[var(--app-accent)]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth={2}
                aria-hidden
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                />
              </svg>
              <span className="truncate" title={tr(getCardTypeLabel(card.type, libraryAudience))}>
                {tr(getCardTypeLabel(card.type, libraryAudience))}
              </span>
            </p>
            {canEditCard || canReorderCard ? (
              <div className="app-native-settings-toolbar">
                <button
                  type="button"
                  onClick={toggleDeleteProtection}
                  aria-pressed={isDeleteProtected}
                  aria-label={isDeleteProtected ? tr("削除保護を解除") : tr("削除保護を有効化")}
                  title={isDeleteProtected ? tr("削除保護: ロック中") : tr("削除保護: ロック解除中")}
                  className="app-native-settings-icon-action"
                >
                  {isDeleteProtected ? (
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <rect x="5" y="11" width="14" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 1 1 8 0v4" />
                    </svg>
                  ) : (
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <rect x="5" y="11" width="14" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 0 1 7-2" />
                    </svg>
                  )}
                </button>
                {canReorderCard ? (
                  <>
                    <button
                      type="button"
                      onClick={onMoveCardUp}
                      disabled={!canMoveCardUp}
                      aria-label={tr("ブロックを上へ移動")}
                      className={`${reorderButtonClass} !min-h-[34px] !min-w-[34px] disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={onMoveCardDown}
                      disabled={!canMoveCardDown}
                      aria-label={tr("ブロックを下へ移動")}
                      className={`${reorderButtonClass} !min-h-[34px] !min-w-[34px] disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      ↓
                    </button>
                  </>
                ) : null}
                <button
                  type="button"
                  onClick={handleDuplicateCard}
                  disabled={!onDuplicateCard}
                  className="app-native-settings-action"
                >
                  {tr("コピー")}
                </button>
                <button
                  type="button"
                  onClick={handleRemoveCard}
                  disabled={!onRemoveCard || isDeleteProtected}
                  className="app-native-settings-action app-native-settings-action--danger"
                >
                  {tr("削除")}
                </button>
              </div>
            ) : null}
          </div>
          {isBusinessPlan && activePalette === "content" ? (
            <p className="app-native-settings-chrome__hint text-[var(--app-text-muted)]">
              {tr("プレビュー・公開・公開更新時に自動翻訳されます")}
            </p>
          ) : null}
          <AppSegmentedControl
            variant="filled"
            ariaLabel={tr("設定タブ")}
            value={activePalette}
            onChange={(id) => {
              if (id === "content") activatePalette("content", contentSectionId);
              else if (id === "appearance") activatePalette("appearance", appearanceSectionId);
              else activatePalette("appearance-spacing", appearanceSpacingId);
            }}
            options={[
              { id: "content", label: "内容" },
              { id: "appearance", label: { ja:"デザイン", en:"Design", ko:"디자인", zh:"设计", "zh-TW":"設計" }[uiLanguage] },
              { id: "appearance-spacing", label: { ja:"大きさ", en:"Size", ko:"크기", zh:"大小", "zh-TW":"大小" }[uiLanguage] },
            ]}
          />
        </div>
        ) : (
        <div className="flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 truncate text-sm font-semibold text-slate-800">
              {tr(getCardTypeLabel(card.type, libraryAudience))}
            </p>
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={toggleDeleteProtection}
                aria-pressed={isDeleteProtected}
                aria-label={isDeleteProtected ? tr("削除保護を解除") : tr("削除保護を有効化")}
                title={isDeleteProtected ? tr("削除保護: ロック中") : tr("削除保護: ロック解除中")}
                className={webToolBtnClass + (isDeleteProtected ? " text-emerald-700" : "")}
              >
                {isDeleteProtected ? (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <rect x="5" y="11" width="14" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 1 1 8 0v4" />
                  </svg>
                ) : (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <rect x="5" y="11" width="14" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 0 1 7-2" />
                  </svg>
                )}
              </button>
              {canReorderCard ? (
                <>
                  <button
                    type="button"
                    onClick={onMoveCardUp}
                    disabled={!canMoveCardUp}
                    aria-label={tr("ブロックを上へ移動")}
                    className={webToolBtnClass}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={onMoveCardDown}
                    disabled={!canMoveCardDown}
                    aria-label={tr("ブロックを下へ移動")}
                    className={webToolBtnClass}
                  >
                    ↓
                  </button>
                </>
              ) : null}
              <button
                type="button"
                onClick={handleDuplicateCard}
                disabled={!onDuplicateCard}
                aria-label={tr("コピー")}
                title={tr("コピー")}
                className={webToolBtnClass}
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              </button>
              <button
                type="button"
                onClick={handleRemoveCard}
                disabled={!onRemoveCard || isDeleteProtected}
                aria-label={tr("削除")}
                title={tr("削除")}
                className={webToolDangerBtnClass}
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </svg>
              </button>
            </div>
          </div>
          {isBusinessPlan ? (
            <p className="mt-1 text-[11px] leading-snug text-slate-400">
              {tr("プレビュー・公開・公開更新時に自動翻訳されます")}
            </p>
          ) : null}
          <div className="mt-2 flex gap-4">
            <button
              type="button"
              onClick={() => activatePalette("content", contentSectionId)}
              className={webTabClass(activePalette === "content")}
            >
              {tr("コンテンツ")}
            </button>
            <button
              type="button"
              onClick={() => activatePalette("appearance", appearanceSectionId)}
              className={webTabClass(activePalette === "appearance")}
            >
              {tr("見た目")}
            </button>
            <button
              type="button"
              onClick={() => activatePalette("appearance-spacing", appearanceSpacingId)}
              className={webTabClass(activePalette === "appearance-spacing")}
            >
              {tr("サイズ")}
            </button>
          </div>
        </div>
        )}
      </div>
      <div
        ref={scrollRef}
        className={
          "min-h-0 flex-1 overflow-y-auto overscroll-contain " +
          (isNativeUi ? "app-native-settings-scroll" : "px-4 py-3 pb-8")
        }
      >
        <div id={contentSectionId} hidden={activePalette !== "content"} className={isNativeUi ? "space-y-3" : "space-y-4"}>
          {card.type === "welcome" && (
            isNativeUi ? (
              <WelcomeNativeSettings
                display={display}
                updateLocalized={updateLocalized}
                content={content}
                onUpdate={update}
              />
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("ようこそ")}
              />
              <div className="w-full">
                <label className={labelClass}>{tr("メッセージ（任意）")}</label>
                <textarea
                  value={display("message")}
                  onChange={(e) => updateLocalized("message", e.target.value)}
                  placeholder={tr("空欄にすると表示しません")}
                  rows={3}
                  className={inputClass}
                />
                <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
              </div>
              {readWelcomeLayout(content.layout) === "quote" ? (
              <div className="w-full">
                <label className={labelClass}>{tr("アクセント色")}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={
                      typeof content.accentColor === "string" && content.accentColor.trim()
                        ? content.accentColor.trim()
                        : BRAND_ACCENT
                    }
                    onChange={(e) => update("accentColor", e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                  />
                  <input
                    type="text"
                    value={(content.accentColor as string) ?? ""}
                    onChange={(e) => update("accentColor", e.target.value || undefined)}
                    placeholder={BRAND_ACCENT}
                    className={inputClass + " flex-1"}
                  />
                </div>
                <p className={hintClass}>
                  {tr("左のアクセントラインに使われます。")}
                </p>
              </div>
              ) : null}
            </SettingsSection>
            )
          )}

          {card.type === "hero" && (
            isNativeUi ? (
              <HeroNativeSettings
                display={display}
                updateLocalized={updateLocalized}
                content={content}
                onUpdate={update}
              >
                <div className="w-full">
                  <label className={labelClass}>{tr("幅")}</label>
                  <select
                    value={readCardWidthMode(content, "full")}
                    onChange={(e) => update("widthMode", e.target.value)}
                    className={inputClass}
                  >
                    <option value="inset">{tr("余白あり")}</option>
                    <option value="full">{tr("画面いっぱい")}</option>
                  </select>
                  <p className={hintClass}>
                    {tr("画面いっぱいだと、ページ左右の余白を超えて写真が端まで広がります。")}
                  </p>
                </div>
                <div className="w-full">
                  <label className={labelClass}>{tr("画像")}</label>
                  <ImageUpload previewUrl={typeof content.image === "string" ? content.image : ""} onUploaded={(url) => update("image", url)} className="mt-1.5" />
                </div>
                {typeof content.image === "string" && content.image.trim() ? (
                  <div className="w-full">
                    <label className={labelClass}>{tr("表示位置・ズーム")}</label>
                    <ImageFramingControl
                      imageUrl={content.image}
                      content={content}
                      onUpdate={update}
                      previewAspectClass="aspect-[2/1]"
                    />
                  </div>
                ) : null}
                <PageNavigationSettings content={content} update={update} />
              </HeroNativeSettings>
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder="Infomii Hotel"
              />
              <Input
                label={tr("サブタイトル（任意）")}
                value={display("subtitle")}
                onChange={(e) => updateLocalized("subtitle", e.target.value)}
                placeholder={tr("空欄にすると表示しません")}
              />
              <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
              <div className="w-full">
                <label className={labelClass}>{tr("幅")}</label>
                <select
                  value={readCardWidthMode(content, "full")}
                  onChange={(e) => update("widthMode", e.target.value)}
                  className={inputClass}
                >
                  <option value="inset">{tr("余白あり")}</option>
                  <option value="full">{tr("画面いっぱい")}</option>
                </select>
                <p className={hintClass}>
                  {tr("画面いっぱいだと、ページ左右の余白を超えて写真が端まで広がります。")}
                </p>
              </div>
              <div className="w-full">
                <label className={labelClass}>{tr("画像")}</label>
                <ImageUpload previewUrl={typeof content.image === "string" ? content.image : ""} onUploaded={(url) => update("image", url)} className="mt-1.5" />
              </div>
              {typeof content.image === "string" && content.image.trim() ? (
                <div className="w-full">
                  <label className={labelClass}>{tr("表示位置・ズーム")}</label>
                  <ImageFramingControl
                    imageUrl={content.image}
                    content={content}
                    onUpdate={update}
                    previewAspectClass="aspect-[2/1]"
                  />
                </div>
              ) : null}
              <PageNavigationSettings content={content} update={update} />
            </SettingsSection>
            )
          )}

          {card.type === "hero_slider" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("おすすめ案内")}
              />
              <HeroSliderItemsEditor content={content} onUpdate={update} libraryAudience={libraryAudience} />
              <div className="w-full">
                <label className={labelClass}>{tr("幅")}</label>
                <select
                  value={readCardWidthMode(content, "full")}
                  onChange={(e) => update("widthMode", e.target.value)}
                  className={inputClass}
                >
                  <option value="inset">{tr("余白あり")}</option>
                  <option value="full">{tr("画面いっぱい")}</option>
                </select>
              </div>
              <div className="w-full">
                <label className={labelClass}>{tr("高さ")}</label>
                <select
                  value={(content.height as string) ?? "m"}
                  onChange={(e) => update("height", e.target.value)}
                  className={inputClass}
                >
                  <option value="s">{tr("小")}</option>
                  <option value="m">{tr("標準")}</option>
                  <option value="l">{tr("大")}</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className={checkboxRowClass}>
                  <input type="checkbox" checked={content.autoplay !== false} onChange={(e) => update("autoplay", e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary" />
                  {tr("自動再生")}
                </label>
                <label className={checkboxRowClass}>
                  <input type="checkbox" checked={content.showCaptions !== false} onChange={(e) => update("showCaptions", e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary" />
                  {tr("キャプション表示")}
                </label>
                <label className={checkboxRowClass}>
                  <input type="checkbox" checked={content.transitionEnabled !== false} onChange={(e) => update("transitionEnabled", e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary" />
                  {tr("トランジション")}
                </label>
              </div>
              <div className="w-full">
                <label className={labelClass}>{tr("トランジション種別")}</label>
                <select
                  value={(content.transitionType as string) ?? "fade"}
                  onChange={(e) => update("transitionType", e.target.value)}
                  className={inputClass}
                >
                  <option value="fade">{tr("フワッと")}</option>
                  <option value="slide">{tr("スクロール")}</option>
                  <option value="zoom">{tr("ズーム")}</option>
                </select>
              </div>
              <Input
                label={tr("トランジション時間（ms）")}
                type="number"
                min={250}
                max={1200}
                step={50}
                value={(content.transitionDurationMs as number | string | undefined) ?? 500}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === "") {
                    update("transitionDurationMs", "");
                    return;
                  }
                  const parsed = Number(raw);
                  if (!Number.isFinite(parsed)) return;
                  update("transitionDurationMs", parsed);
                }}
                onBlur={(e) => {
                  const parsed = Number(e.target.value);
                  update("transitionDurationMs", Number.isFinite(parsed) ? Math.max(250, Math.min(1200, parsed)) : 500);
                }}
                placeholder="250-1200"
              />
              <Input
                label={tr("自動再生間隔（秒）")}
                type="number"
                min={2}
                max={10}
                step={1}
                value={(content.intervalSec as number | string | undefined) ?? 4}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === "") {
                    update("intervalSec", "");
                    return;
                  }
                  const parsed = Number(raw);
                  if (!Number.isFinite(parsed)) return;
                  update("intervalSec", parsed);
                }}
                onBlur={(e) => {
                  const parsed = Number(e.target.value);
                  update("intervalSec", Number.isFinite(parsed) ? Math.max(2, Math.min(10, parsed)) : 4);
                }}
                placeholder="2-10"
              />
            </SettingsSection>
          )}

          {card.type === "info" && (
            isNativeUi ? (
              <InfoNativeSettings
                content={content}
                onUpdate={update}
                title={display("title")}
                onTitleChange={(v) => updateLocalized("title", v)}
                iconSelect={
                  <IconTokenSelect
                    label={tr("アイコン")}
                    value={(content.icon as string) ?? ""}
                    onChange={(next) => update("icon", next)}
                    allowEmpty
                    className="app-field-input"
                    labelClassName="app-field-label"
                  />
                }
              />
            ) : (
              <SettingsSection title={tr("コンテンツ")}>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder="Wi-Fi"
                />
                <IconTokenSelect
                  label={tr("アイコン")}
                  value={(content.icon as string) ?? ""}
                  onChange={(next) => update("icon", next)}
                  allowEmpty
                  className={inputClass}
                  labelClassName={labelClass}
                />
                <InfoRowsEditor content={content} onUpdate={update} />
              </SettingsSection>
            )
          )}

          {card.type === "highlight" && (
            isNativeUi ? (
              <HighlightNativeSettings
                content={content}
                onUpdate={update}
                display={display}
                updateLocalized={updateLocalized}
              />
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("重要なお知らせ")}
              />
              <div className="w-full">
                <label className={labelClass}>{tr("本文")}</label>
                <textarea
                  value={display("body")}
                  onChange={(e) => updateLocalized("body", e.target.value)}
                  placeholder={tr("強調したい内容")}
                  rows={3}
                  className={inputClass}
                />
              </div>
              <div className="w-full">
                <label className={labelClass}>{tr("アクセント")}</label>
                <select
                  value={(content.accent as string) ?? "amber"}
                  onChange={(e) => update("accent", e.target.value)}
                  className={inputClass}
                >
                  <option value="amber">{tr("アンバー")}</option>
                  <option value="blue">{tr("ブルー")}</option>
                  <option value="emerald">{tr("エメラルド")}</option>
                </select>
              </div>
            </SettingsSection>
            )
          )}

          {card.type === "action" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("ラベル")}
                value={display("label")}
                onChange={(e) => update("label", e.target.value)}
                placeholder={tr("詳しく見る")}
              />
              <Input
                label={tr("リンクURL")}
                value={display("href")}
                onChange={(e) => update("href", e.target.value)}
                placeholder={tr("https://... または #")}
              />
            </SettingsSection>
          )}

          {card.type === "text" && (
            isNativeUi ? (
              <TextNativeSettings display={display} updateLocalized={updateLocalized} />
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
                <div className="w-full">
                  <label className={labelClass}>{tr("テキスト")}</label>
                  <textarea
                    value={display("content")}
                    onChange={(e) => updateLocalized("content", e.target.value)}
                    placeholder={tr("見出しまたは本文")}
                    rows={3}
                    className={inputClass}
                  />
                </div>
            </SettingsSection>
            )
          )}

          {card.type === "heading_body" && (
            isNativeUi ? (
              <HeadingBodyNativeSettings
                content={content}
                onUpdate={update}
                display={display}
                updateLocalized={updateLocalized}
              />
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("見出しテキスト")}
              />
              <div className="w-full">
                <label className={labelClass}>{tr("本文")}</label>
                <textarea
                  value={display("body")}
                  onChange={(e) => updateLocalized("body", e.target.value)}
                  placeholder={tr("本文テキスト")}
                  rows={4}
                  className={inputClass}
                />
              </div>
              <label className={checkboxRowClass}>
                <input
                  type="checkbox"
                  checked={content.dividerEnabled === true}
                  onChange={(e) => update("dividerEnabled", e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary"
                />
                {tr("区切り線を表示")}
              </label>
              {content.dividerEnabled === true ? (
                <div className="w-full">
                  <label className={labelClass}>{tr("線種")}</label>
                  <select
                    value={(content.dividerStyle as string) === "dashed" ? "dashed" : "solid"}
                    onChange={(e) => update("dividerStyle", e.target.value)}
                    className={inputClass}
                  >
                    <option value="solid">{tr("実線")}</option>
                    <option value="dashed">{tr("破線")}</option>
                  </select>
                </div>
              ) : null}
            </SettingsSection>
            )
          )}

          {card.type === "image" && (
            isNativeUi ? (
              <ImageNativeSettings display={display} updateLocalized={updateLocalized}>
                <div className="w-full">
                  <label className={labelClass}>{tr("画像")}</label>
                  <ImageUpload
                    previewUrl={typeof content.src === "string" ? content.src : ""}
                    onUploaded={(url) => update("src", url)}
                    className="mt-1.5"
                  />
                </div>
                {typeof content.src === "string" && content.src.trim() ? (
                  <div className="w-full">
                    <label className={labelClass}>{tr("表示位置・ズーム")}</label>
                    <ImageFramingControl
                      imageUrl={content.src}
                      content={content}
                      onUpdate={update}
                    />
                  </div>
                ) : null}
                <PageNavigationSettings content={content} update={update} />
              </ImageNativeSettings>
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
                <div className="w-full">
                  <label className={labelClass}>{tr("画像")}</label>
                  <ImageUpload
                    previewUrl={typeof content.src === "string" ? content.src : ""}
                    onUploaded={(url) => update("src", url)}
                    className="mt-1.5"
                  />
                </div>
                {typeof content.src === "string" && content.src.trim() ? (
                  <div className="w-full">
                    <label className={labelClass}>{tr("表示位置・ズーム")}</label>
                    <ImageFramingControl
                      imageUrl={content.src}
                      content={content}
                      onUpdate={update}
                    />
                  </div>
                ) : null}
                <PageNavigationSettings content={content} update={update} />
                <Input
                  label={tr("キャプション（任意）")}
                  value={display("alt")}
                  onChange={(e) => updateLocalized("alt", e.target.value)}
                  placeholder={tr("空欄にすると表示しません")}
                />
                <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
            </SettingsSection>
            )
          )}

          {card.type === "video" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("館内のご案内")}
              />
              <div className="w-full">
                <label className={labelClass}>{tr("動画ファイル")}</label>
                <VideoUpload onUploaded={(url) => update("videoUrl", url)} className="mt-1.5" />
                <p className={hintClass}>{tr("ヒーローと同じく Supabase に保存されます。アップロード後は下のURL欄に反映されます。")}</p>
              </div>
              <div className="w-full">
                <label className={labelClass}>{tr("動画のURL（アップロード・埋め込み）")}</label>
                <textarea
                  value={typeof content.videoUrl === "string" ? content.videoUrl : ""}
                  onChange={(e) => update("videoUrl", e.target.value)}
                  placeholder={tr("アップロードで自動入力されるか、YouTube / Vimeo / mp4 直リンクを貼り付け")}
                  rows={2}
                  className={inputClass}
                />
                <p className="mt-1 text-[11px] leading-snug text-slate-400">
                  {tr("アップロード済みの直リンクの確認・差し替え、または YouTube・Vimeo の埋め込みURLを指定できます。")}
                </p>
              </div>
              {typeof content.videoUrl === "string" && content.videoUrl.trim().length > 0 ? (
                <button
                  type="button"
                  onClick={() => update("videoUrl", "")}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  {tr("動画をクリア")}
                </button>
              ) : null}
              <Input
                label={tr("キャプション（任意）")}
                value={display("caption")}
                onChange={(e) => updateLocalized("caption", e.target.value)}
                placeholder={tr("空欄にすると表示しません")}
              />
              <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
            </SettingsSection>
          )}

          {card.type === "icon" && (
            <SettingsSection title={tr("コンテンツ")}>
              <IconTokenSelect
                label={tr("アイコン")}
                value={(content.icon as string) ?? ""}
                onChange={(next) => update("icon", next)}
                className={inputClass}
                labelClassName={labelClass}
              />
              <Input
                label={tr("ラベル")}
                value={display("label")}
                onChange={(e) => updateLocalized("label", e.target.value)}
                placeholder={tr("ラベル")}
              />
              <Input
                label={tr("補足（任意）")}
                value={display("description")}
                onChange={(e) => updateLocalized("description", e.target.value)}
                placeholder={tr("空欄にすると表示しません")}
              />
              <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
            </SettingsSection>
          )}

          {isFacilityInfoType(card.type) && (
            <SettingsSection title={tr("コンテンツ")}>
              <FacilityInfoSettingsFields
                type={card.type}
                content={content}
                display={display}
                updateLocalized={updateLocalized}
                update={update}
                patchContent={patchContent}
                inputClass={inputClass}
                labelClass={labelClass}
                checkboxRowClass={checkboxRowClass}
                Input={Input}
              />
            </SettingsSection>
          )}

          {card.type === "checkout" && (
            isNativeUi ? (
              <CheckoutNativeSettings
                content={content}
                onUpdate={update}
                display={display}
                updateLocalized={updateLocalized}
                patchContent={patchContent}
              />
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("チェックアウト")}
              />
              <div className="space-y-2 rounded-lg border border-slate-100 bg-slate-50/40 px-2.5 py-2">
                <label className={checkboxRowClass + " min-h-0 px-0"}>
                  <input
                    type="checkbox"
                    checked={content.show_time !== false}
                    onChange={(e) => patchContent({ show_time: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary"
                  />
                  <span>{tr("時刻を表示")}</span>
                </label>
                {content.show_time !== false ? (
                  <Input
                    label={tr("時間")}
                    value={display("time")}
                    onChange={(e) => updateLocalized("time", e.target.value)}
                    placeholder="11:00"
                  />
                ) : null}
              </div>
              <div className="space-y-2 rounded-lg border border-slate-100 bg-slate-50/40 px-2.5 py-2">
                <label className={checkboxRowClass + " min-h-0 px-0"}>
                  <input
                    type="checkbox"
                    checked={content.show_note === true || (content.show_note !== false && Boolean(display("note")))}
                    onChange={(e) => patchContent({ show_note: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary"
                  />
                  <span>{tr("補足を表示")}</span>
                </label>
                {(content.show_note === true || (content.show_note !== false && Boolean(display("note")))) && (
                  <Input
                    label={tr("補足")}
                    value={display("note")}
                    onChange={(e) => updateLocalized("note", e.target.value)}
                    placeholder={tr("任意")}
                  />
                )}
              </div>
              <Input
                label={tr("リンクURL")}
                value={display("linkUrl")}
                onChange={(e) => update("linkUrl", e.target.value)}
                placeholder="https://..."
              />
              <Input
                label={tr("リンクラベル")}
                value={display("linkLabel")}
                onChange={(e) => updateLocalized("linkLabel", e.target.value)}
                placeholder={tr("詳細")}
              />
            </SettingsSection>
            )
          )}

          {card.type === "pageLinks" && (
            isNativeUi ? (
              <PageLinksNativeSettings
                content={content}
                onUpdate={update}
                title={display("title")}
                onTitleChange={(v) => updateLocalized("title", v)}
              />
            ) : (
              <SettingsSection title={tr("コンテンツ")}>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder={tr("メニュー")}
                />
                <PageLinksItemsEditor content={content} onUpdate={update} />
              </SettingsSection>
            )
          )}

          {card.type === "iconAccordion" && (
            <SettingsSection title={tr("コンテンツ")}>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder={tr("よく使うご案内")}
                />
              {content.styleVariant !== "list" ? (
              <div className="w-full">
                <label className={labelClass}>{tr("列数")}</label>
                <select
                  value={String(
                    typeof content.columns === "number"
                      ? content.columns
                      : Number(content.columns) || 2,
                  )}
                  onChange={(e) => update("columns", Number(e.target.value))}
                  className={inputClass}
                >
                  <option value="2">{tr("2列")}</option>
                  <option value="3">{tr("3列")}</option>
                  {content.styleVariant === "poster" ? null : <option value="4">{tr("4列")}</option>}
                </select>
              </div>
              ) : null}
              <div className="w-full">
                <label className={labelClass}>{tr("アイコンサイズ")}</label>
                <select
                  value={
                    content.iconSize === "sm" || content.iconSize === "lg"
                      ? String(content.iconSize)
                      : "md"
                  }
                  onChange={(e) => update("iconSize", e.target.value)}
                  className={inputClass}
                >
                  <option value="sm">{tr("小")}</option>
                  <option value="md">{tr("中")}</option>
                  <option value="lg">{tr("大")}</option>
                </select>
              </div>
              {(() => {
                const raw = typeof content.styleVariant === "string" ? content.styleVariant : "";
                const styleVariant =
                  raw === "circle" || raw === "list" || raw === "poster" ? raw : "tile";
                const rawCircle =
                  typeof content.circleIconShadowStrength === "string"
                    ? content.circleIconShadowStrength
                    : "";
                const circleShadow =
                  rawCircle === "none" || rawCircle === "sm" || rawCircle === "lg"
                    ? rawCircle
                    : "md";
                const rawTile =
                  typeof content.tileShadowStrength === "string" ? content.tileShadowStrength : "";
                const tileShadow =
                  rawTile === "none" ||
                  rawTile === "sm" ||
                  rawTile === "md" ||
                  rawTile === "lg"
                    ? rawTile
                    : "md";
                if (styleVariant === "circle" || styleVariant === "list") {
                  return (
                    <div className="w-full">
                      <label className={labelClass}>
                        {styleVariant === "list" ? tr("アイコンの影") : tr("丸アイコンの影")}
                      </label>
                      <select
                        aria-label={tr("アイコンの影の強さ")}
                        value={circleShadow}
                        onChange={(e) => update("circleIconShadowStrength", e.target.value)}
                        className={inputClass}
                      >
                        <option value="none">{tr("なし")}</option>
                        <option value="sm">{tr("弱い")}</option>
                        <option value="md">{tr("標準")}</option>
                        <option value="lg">{tr("強い")}</option>
                      </select>
                    </div>
                  );
                }
                return (
                  <div className="w-full">
                    <label className={labelClass}>
                      {styleVariant === "poster" ? tr("ポスターの影") : tr("カードタイルの影")}
                    </label>
                    <select
                      aria-label={tr("カードの影の強さ")}
                      value={tileShadow}
                      onChange={(e) => update("tileShadowStrength", e.target.value)}
                      className={inputClass}
                    >
                      <option value="none">{tr("なし")}</option>
                      <option value="sm">{tr("弱い")}</option>
                      <option value="md">{tr("標準")}</option>
                      <option value="lg">{tr("強い")}</option>
                    </select>
                  </div>
                );
              })()}
              {(() => {
                const raw = typeof content.styleVariant === "string" ? content.styleVariant : "";
                return raw === "circle" ? null : (
              <div className="w-full">
                <label className={labelClass}>{tr("アクセント色")}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={
                      typeof content.accentColor === "string" && content.accentColor.trim()
                        ? content.accentColor.trim()
                        : BRAND_ACCENT
                    }
                    onChange={(e) => update("accentColor", e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                  />
                  <input
                    type="text"
                    value={(content.accentColor as string) ?? ""}
                    onChange={(e) => update("accentColor", e.target.value || undefined)}
                    placeholder={BRAND_ACCENT}
                    className={inputClass + " flex-1"}
                  />
                </div>
              </div>
                );
              })()}
              <IconAccordionItemsEditor content={content} onUpdate={update} />
            </SettingsSection>
          )}

          {card.type === "icon_shortcuts" && (
            <SettingsSection title={tr("コンテンツ")}>
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                {tr("このブロックは廃止予定です。新規追加は「他ページへの入口」をご利用ください（既存ページの表示・編集は継続できます）。")}
              </p>
              <Input
                label={tr("タイトル（任意）")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("よく使う案内")}
              />
              <IconShortcutsItemsEditor content={content} onUpdate={update} />
            </SettingsSection>
          )}

          {card.type === "image_tiles" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル（任意）")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("写真ギャラリー")}
              />
              <p className={hintMutedClass}>
                {tr("写真をタップするとリンク先へ移動できます。各写真のリンクは下の項目で設定してください。")}
              </p>
              <ImageTilesItemsEditor content={content} onUpdate={update} />
            </SettingsSection>
          )}

          {card.type === "storyBand" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("短い見出し（任意）")}
                value={display("eyebrow")}
                onChange={(e) => updateLocalized("eyebrow", e.target.value)}
                placeholder={tr("空欄にすると表示しません")}
              />
              <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("静かな時間をお過ごしください")}
              />
              <div className="w-full">
                <label className={labelClass}>{tr("キャプション（任意）")}</label>
                <textarea
                  value={display("caption")}
                  onChange={(e) => updateLocalized("caption", e.target.value)}
                  rows={2}
                  className={inputClass}
                  placeholder={tr("空欄にすると表示しません")}
                />
                <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
              </div>
              <ImageUpload previewUrl={typeof content.image === "string" ? content.image : ""} onUploaded={(url) => update("image", url)} className="mt-1.5" />
              <PageNavigationSettings content={content} update={update} />
              <label className={checkboxInlineRowClass}>
                <input
                  type="checkbox"
                  checked={content.overlay !== false}
                  onChange={(e) => update("overlay", e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400"
                />
                {tr("写真の上に文字を重ねる")}
              </label>
              {content.overlay === false ? (
              <div className="w-full">
                <label className={labelClass}>{tr("アクセント色")}</label>
                <input
                  type="color"
                  value={
                    typeof content.accentColor === "string" && content.accentColor.trim()
                      ? content.accentColor.trim()
                      : BRAND_ACCENT
                  }
                  onChange={(e) => update("accentColor", e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                />
                <p className={hintClass}>{tr("写真の下に置いた見出しの色に使われます。")}</p>
              </div>
              ) : null}
            </SettingsSection>
          )}

          {card.type === "photoSplit" && (
            <SettingsSection title={tr("コンテンツ")}>
              <p className={hintMutedClass}>
                {tr("各列は写真とテキストの2カラムです。左右の入れ替え・写真幅・文字位置・ページ遷移は列ごとに設定できます。")}
              </p>
              {normalizePhotoSplitItems(content.items, content).some((item) => item.mark === "bar") ? (
              <div className="w-full">
                <label className={labelClass}>{tr("アクセント色")}</label>
                <input
                  type="color"
                  value={
                    typeof content.accentColor === "string" && content.accentColor.trim()
                      ? content.accentColor.trim()
                      : BRAND_ACCENT
                  }
                  onChange={(e) => update("accentColor", e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                />
                <p className={hintClass}>{tr("「縦アクセントバー」を選んだ列の線色です。")}</p>
              </div>
              ) : null}
              <PhotoSplitItemsEditor content={content} onUpdate={update} />
            </SettingsSection>
          )}

          {card.type === "editorialCover" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("短い見出し")}
                value={display("kicker")}
                onChange={(e) => updateLocalized("kicker", e.target.value)}
                placeholder={tr("場所やカテゴリ")}
              />
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("カバーの見出し")}
              />
              <Input
                label={tr("補足")}
                value={display("fact")}
                onChange={(e) => updateLocalized("fact", e.target.value)}
                placeholder={tr("任意")}
              />
              <ImageUpload previewUrl={typeof content.image === "string" ? content.image : ""} onUploaded={(url) => update("image", url)} className="mt-1.5" />
              <PageNavigationSettings content={content} update={update} />
            </SettingsSection>
          )}

          {card.type === "dayTimeline" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("滞在の一日")}
              />
              <div className="w-full">
                <label className={labelClass}>{tr("アクセント色")}</label>
                <input
                  type="color"
                  value={
                    typeof content.accentColor === "string" && content.accentColor.trim()
                      ? content.accentColor.trim()
                      : BRAND_ACCENT
                  }
                  onChange={(e) => update("accentColor", e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                />
              </div>
              <DayTimelineItemsEditor content={content} onUpdate={update} />
            </SettingsSection>
          )}

          {card.type === "scrollCards" && (
            <SettingsSection title={tr("コンテンツ")}>
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                {tr("このブロックは廃止予定です。新規追加は「写真ギャラリー」をご利用ください（既存ページの表示・編集は継続できます）。")}
              </p>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("おすすめのご案内")}
              />
              <ScrollCardsItemsEditor content={content} onUpdate={update} />
            </SettingsSection>
          )}

          {card.type === "sectionTitle" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("見出し")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("館内のご案内")}
              />
              <Input
                label={tr("補足（任意）")}
                value={display("subtitle")}
                onChange={(e) => updateLocalized("subtitle", e.target.value)}
                placeholder={tr("空欄にすると表示しません")}
              />
              <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
              <label className={checkboxInlineRowClass}>
                <input
                  type="checkbox"
                  checked={content.showLine !== false}
                  onChange={(e) => update("showLine", e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400"
                />
                {tr("アクセントラインを表示")}
              </label>
              {content.showLine !== false ? (
              <div className="w-full">
                <label className={labelClass}>{tr("アクセント色")}</label>
                <input
                  type="color"
                  value={
                    typeof content.accentColor === "string" && content.accentColor.trim()
                      ? content.accentColor.trim()
                      : BRAND_ACCENT
                  }
                  onChange={(e) => update("accentColor", e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                />
              </div>
              ) : null}
            </SettingsSection>
          )}

          {card.type === "photoCompare" && (
            <SettingsSection title={tr("コンテンツ")}>
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                {tr("このブロックは廃止予定です。新規追加は「写真ギャラリー」をご利用ください（既存ページの表示・編集は継続できます）。")}
              </p>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("客室タイプ")}
              />
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <p className="text-xs font-medium text-slate-500">{tr("左側")}</p>
                <ImageUpload previewUrl={typeof content.leftSrc === "string" ? content.leftSrc : ""} onUploaded={(url) => update("leftSrc", url)} />
                <Input
                  label={tr("ラベル（任意）")}
                  value={display("leftLabel")}
                  onChange={(e) => updateLocalized("leftLabel", e.target.value)}
                  placeholder={tr("空欄にすると表示しません")}
                />
              </div>
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <p className="text-xs font-medium text-slate-500">{tr("右側")}</p>
                <ImageUpload previewUrl={typeof content.rightSrc === "string" ? content.rightSrc : ""} onUploaded={(url) => update("rightSrc", url)} />
                <Input
                  label={tr("ラベル（任意）")}
                  value={display("rightLabel")}
                  onChange={(e) => updateLocalized("rightLabel", e.target.value)}
                  placeholder={tr("空欄にすると表示しません")}
                />
              </div>
              <div className="w-full">
                <label className={labelClass}>{tr("キャプション（任意）")}</label>
                <textarea
                  value={display("caption")}
                  onChange={(e) => updateLocalized("caption", e.target.value)}
                  rows={2}
                  className={inputClass}
                  placeholder={tr("空欄にすると表示しません")}
                />
                <p className={hintClass}>{tr("空欄にするとページ上では非表示になります")}</p>
              </div>
              <PageNavigationSettings content={content} update={update} />
            </SettingsSection>
          )}

          {card.type === "emergency" && (
            isNativeUi ? (
              <EmergencyNativeSettings
                display={display}
                updateLocalized={updateLocalized}
                onUpdate={update}
              />
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("緊急連絡先")}
              />
              <Input
                label={tr("消防")}
                value={display("fire")}
                onChange={(e) => update("fire", e.target.value)}
                placeholder="119"
              />
              <Input
                label={tr("警察")}
                value={display("police")}
                onChange={(e) => update("police", e.target.value)}
                placeholder="110"
              />
              <Input
                label={tr("病院")}
                value={display("hospital")}
                onChange={(e) => updateLocalized("hospital", e.target.value)}
                placeholder={tr("救急病院番号・住所")}
              />
              <Input
                label={tr("補足")}
                value={display("note")}
                onChange={(e) => updateLocalized("note", e.target.value)}
                placeholder={tr("任意")}
              />
            </SettingsSection>
            )
          )}

          {card.type === "map" && (
            isNativeUi ? (
              <MapNativeSettings
                content={content}
                display={display}
                updateLocalized={updateLocalized}
                onUpdate={update}
              />
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder={tr("例: 場所")}
                />
                <div className="w-full">
                  <label className={labelClass}>{tr("住所")}</label>
                  <textarea
                    value={display("address")}
                    onChange={(e) => updateLocalized("address", e.target.value)}
                    placeholder={tr("住所または場所名")}
                    rows={2}
                    className={inputClass}
                  />
                </div>
                <div className="w-full">
                  <label className={labelClass}>{tr("Googleマップ埋め込み")}</label>
                  <textarea
                    value={display("mapEmbedUrl")}
                    onChange={(e) => update("mapEmbedUrl", e.target.value)}
                    placeholder={tr("Googleマップの共有URL または iframe埋め込みコードを貼り付け")}
                    rows={3}
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] leading-snug text-slate-400">
                    {tr("共有URL・「地図を埋め込む」のiframeコードのどちらでもOKです。")}
                  </p>
                </div>
                <div className="w-full">
                  <label className={labelClass}>{tr("アクセント色")}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={
                        typeof content.accentColor === "string" && content.accentColor.trim()
                          ? content.accentColor.trim()
                          : BRAND_ACCENT
                      }
                      onChange={(e) => update("accentColor", e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                    />
                    <input
                      type="text"
                      value={(content.accentColor as string) ?? ""}
                      onChange={(e) => update("accentColor", e.target.value || undefined)}
                      placeholder={BRAND_ACCENT}
                      className={inputClass + " flex-1"}
                    />
                  </div>
                </div>
                <MapPinsEditor content={content} onUpdate={update} />
            </SettingsSection>
            )
          )}

          {card.type === "nearby" && (
            isNativeUi ? (
              <NearbyNativeSettings
                content={content}
                onUpdate={update}
                title={display("title")}
                onTitleChange={(v) => updateLocalized("title", v)}
              />
            ) : (
              <SettingsSection title={tr("コンテンツ")}>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder={tr("周辺案内")}
                />
                <NearbyItemsEditor content={content} onUpdate={update} />
              </SettingsSection>
            )
          )}


          {card.type === "notice" && (
            isNativeUi ? (
              <NoticeNativeSettings
                content={content}
                onUpdate={update}
                display={display}
                updateLocalized={updateLocalized}
              />
            ) : (
            <>
              <SettingsSection title={tr("コンテンツ")}>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder={tr("お知らせ")}
                />
                <div className="w-full">
                  <label className={labelClass}>{tr("本文")}</label>
                  <textarea
                    value={display("body")}
                    onChange={(e) => updateLocalized("body", e.target.value)}
                    placeholder={tr("お知らせ内容")}
                    rows={3}
                    className={inputClass}
                  />
                </div>
              </SettingsSection>
              <SettingsSection title={tr("表示オプション")} sectionId={displaySectionId}>
                <div className="w-full">
                  <label className={labelClass}>{tr("重要度スタイル")}</label>
                  <select
                    value={(content.variant as string) ?? "info"}
                    onChange={(e) => {
                      const v = e.target.value;
                      onUpdate(card.id, {
                        content: {
                          ...content,
                          variant: v,
                        },
                      });
                    }}
                    className={inputClass}
                  >
                    {NOTICE_PRIORITY_PRESETS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {tr(p.label)}
                      </option>
                    ))}
                  </select>
                </div>
              </SettingsSection>
            </>
            )
          )}

          {card.type === "button" && (
            isNativeUi ? (
              <ButtonNativeSettings
                display={display}
                updateLocalized={updateLocalized}
                onUpdate={update}
              />
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("ラベル")}
                value={display("label")}
                onChange={(e) => updateLocalized("label", e.target.value)}
                placeholder={tr("ボタンテキスト")}
              />
              <Input
                label={tr("リンク")}
                value={display("href")}
                onChange={(e) => update("href", e.target.value)}
                placeholder="https://..."
              />
            </SettingsSection>
            )
          )}

          {card.type === "campaign_timer" && (
            isNativeUi ? (
              <CampaignTimerNativeSettings
                content={content}
                onUpdate={update}
                display={display}
                updateLocalized={updateLocalized}
                isoToLocalInput={isoToLocalInput}
                localInputToIso={localInputToIso}
              />
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("キャンペーン名")}
              />
              <div className="w-full">
                <label className={labelClass}>{tr("説明")}</label>
                <textarea
                  value={display("description")}
                  onChange={(e) => updateLocalized("description", e.target.value)}
                  placeholder={tr("任意")}
                  rows={3}
                  className={inputClass}
                />
              </div>
              <div className="w-full">
                <label className={labelClass}>{tr("開始日時")}</label>
                <input
                  type="datetime-local"
                  value={isoToLocalInput(content.startAt)}
                  onChange={(e) => update("startAt", localInputToIso(e.target.value))}
                  className={inputClass}
                />
              </div>
              <div className="w-full">
                <label className={labelClass}>{tr("終了日時")}</label>
                <input
                  type="datetime-local"
                  value={isoToLocalInput(content.endAt)}
                  onChange={(e) => update("endAt", localInputToIso(e.target.value))}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-1 gap-2">
                <label className={checkboxRowClass}>
                  <input type="checkbox" checked={content.hideBeforeStart === true} onChange={(e) => update("hideBeforeStart", e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary" />
                  {tr("開始前は非表示")}
                </label>
                <label className={checkboxRowClass}>
                  <input type="checkbox" checked={content.hideAfterEnd === true} onChange={(e) => update("hideAfterEnd", e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary" />
                  {tr("終了後は非表示")}
                </label>
                <label className={checkboxRowClass}>
                  <input type="checkbox" checked={content.showSeconds !== false} onChange={(e) => update("showSeconds", e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary" />
                  {tr("秒を表示")}
                </label>
              </div>
              <Input label={tr("CTAラベル")} value={display("ctaLabel")} onChange={(e) => update("ctaLabel", e.target.value)} placeholder={tr("詳細を見る")} />
              <Input label="CTA URL" value={display("ctaUrl")} onChange={(e) => update("ctaUrl", e.target.value)} placeholder="https://..." />
            </SettingsSection>
            )
          )}

          {card.type === "gallery" && (
            <SettingsSection title={tr("コンテンツ")}>
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                {tr("このブロックは廃止予定です。新規追加は「写真ギャラリー」をご利用ください（ラベル表示切替・タップでリンクが可能です）。")}
              </p>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("任意のギャラリー名")}
              />
              <GalleryItemsEditor content={content} onUpdate={update} />
              <PageNavigationSettings content={content} update={update} />
            </SettingsSection>
          )}

          {card.type === "divider" && (
            <SettingsSection title={tr("表示オプション")} sectionId={displaySectionId}>
              <div className="w-full">
                <label className={labelClass}>{tr("スタイル")}</label>
                <select
                  value={(content.style as string) ?? "line"}
                  onChange={(e) => update("style", e.target.value)}
                  className={inputClass}
                >
                  <option value="line">{tr("実線")}</option>
                  <option value="dotted">{tr("点線")}</option>
                </select>
              </div>
              <div className="w-full">
                <label className={labelClass}>{tr("太さ")}</label>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { value: 1, label: "細" },
                    { value: 2, label: "標準" },
                    { value: 4, label: "太" },
                    { value: 6, label: "極太" },
                  ].map((option) => {
                    const current = Number(content.thickness ?? 1);
                    const selected = current === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => update("thickness", option.value)}
                        className={
                          "min-h-[36px] rounded-md border text-xs font-medium " +
                          (selected
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50")
                        }
                      >
                        {tr(option.label)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <ColorField
                label={tr("線の色")}
                value={(content.color as string) ?? ""}
                onChange={(next) => update("color", next)}
                placeholder="#e2e8f0"
              />
              {(content.style as string) !== "dotted" ? (
                <>
                  <label className={checkboxInlineRowClass + " min-h-0 px-0"}>
                    <input
                      type="checkbox"
                      checked={
                        typeof content.gradientTo === "string" && content.gradientTo.trim().length > 0
                      }
                      onChange={(e) =>
                        update(
                          "gradientTo",
                          e.target.checked
                            ? (typeof content.gradientTo === "string" && content.gradientTo.trim()) ||
                              "#94a3b8"
                            : undefined,
                        )
                      }
                      className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary"
                    />
                    <span>{tr("グラデーションにする")}</span>
                  </label>
                  {typeof content.gradientTo === "string" && content.gradientTo.trim() ? (
                    <ColorField
                      label={tr("終わりの色")}
                      value={content.gradientTo}
                      onChange={(next) => update("gradientTo", next || "#94a3b8")}
                      placeholder="#94a3b8"
                    />
                  ) : null}
                </>
              ) : null}
            </SettingsSection>
          )}

          {card.type === "space" && (
            <SettingsSection title={tr("コンテンツ")} contentClassName={compactGridClass}>
              <div className="w-full">
                <label className={labelClass}>{tr("現在の余白 (px)")}</label>
                <input
                  type="number"
                  value={spaceHeight}
                  readOnly
                  className={inputClass}
                />
              </div>
              <p className={hintMutedClass}>
                {tr("青枠を上下にドラッグすると余白が変わり、ここに現在のpxが表示されます。")}
              </p>
            </SettingsSection>
          )}

          {card.type === "faq" && (
            isNativeUi ? (
              <FaqNativeSettings
                content={content}
                onUpdate={update}
                title={display("title")}
                onTitleChange={(v) => updateLocalized("title", v)}
              />
            ) : (
              <SettingsSection title={tr("コンテンツ")}>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder={tr("よくある質問")}
                />
                <FaqItemsEditor content={content} onUpdate={update} />
              </SettingsSection>
            )
          )}

          {card.type === "faq_search" && (
            isNativeUi ? (
              <>
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                  {tr("このブロックは廃止予定です。新規追加は「よくある質問」をご利用ください（既存ページの表示・編集は継続できます）。ページを開き直すと「よくある質問」に統合されます。")}
                </p>
                <FaqNativeSettings
                  content={content}
                  onUpdate={update}
                  title={display("title")}
                  onTitleChange={(v) => updateLocalized("title", v)}
                />
              </>
            ) : (
              <SettingsSection title={tr("コンテンツ")}>
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                  {tr("このブロックは廃止予定です。新規追加は「よくある質問」をご利用ください（既存ページの表示・編集は継続できます）。ページを開き直すと「よくある質問」に統合されます。")}
                </p>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder={tr("よくあるご質問")}
                />
                <FaqItemsEditor content={content} onUpdate={update} />
              </SettingsSection>
            )
          )}

          {card.type === "quote" && (
            isNativeUi ? (
              <QuoteNativeSettings display={display} updateLocalized={updateLocalized} />
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
              <div className="w-full">
                <label className={labelClass}>{tr("引用文")}</label>
                <textarea
                  value={display("quote")}
                  onChange={(e) => updateLocalized("quote", e.target.value)}
                  placeholder={tr("引用文")}
                  rows={3}
                  className={inputClass}
                />
              </div>
              <Input
                label={tr("出典・著者")}
                value={display("author")}
                onChange={(e) => updateLocalized("author", e.target.value)}
                placeholder={tr("フロント / レビュー投稿者")}
              />
            </SettingsSection>
            )
          )}

          {card.type === "checklist" && (
            isNativeUi ? (
              <ChecklistNativeSettings
                content={content}
                onUpdate={update}
                title={display("title")}
                onTitleChange={(v) => updateLocalized("title", v)}
              />
            ) : (
              <SettingsSection title={tr("コンテンツ")}>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder={tr("チェックリスト")}
                />
                <ChecklistItemsEditor content={content} onUpdate={update} />
              </SettingsSection>
            )
          )}

          {card.type === "steps" && (
            isNativeUi ? (
              <StepsNativeSettings
                content={content}
                onUpdate={update}
                title={display("title")}
                onTitleChange={(v) => updateLocalized("title", v)}
              />
            ) : (
              <SettingsSection title={tr("コンテンツ")}>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder={tr("ご利用ステップ")}
                />
                <StepsItemsEditor content={content} onUpdate={update} />
              </SettingsSection>
            )
          )}

          {card.type === "tabs_info" && (
            isNativeUi ? (
              <>
                <TabsInfoNativeSettings
                  content={content}
                  onUpdate={update}
                  title={display("title")}
                  onTitleChange={(v) => updateLocalized("title", v)}
                />
              </>
            ) : (
              <SettingsSection title={tr("コンテンツ")}>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder={tr("館内案内タブ")}
                />
                <div className="w-full">
                  <div className="mb-1.5 flex items-center gap-1.5">
                    <label className="text-xs font-medium text-slate-500">{tr("初期表示タブ")}</label>
                    <PageHelp
                      size="sm"
                      align="left"
                      title={FIELD_HELP.tabsDefaultIndex.title}
                      description={FIELD_HELP.tabsDefaultIndex.description}
                      items={[...FIELD_HELP.tabsDefaultIndex.items]}
                      label={tr("初期表示タブの説明")}
                    />
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={(content.defaultIndex as number | string | undefined) ?? 0}
                    onChange={(e) => update("defaultIndex", Number(e.target.value) || 0)}
                    className={inputClass}
                  />
                </div>
                <div className="w-full">
                  <label className={labelClass}>{tr("アクセント色")}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={
                        typeof content.accentColor === "string" && content.accentColor.trim()
                          ? content.accentColor.trim()
                          : BRAND_ACCENT
                      }
                      onChange={(e) => update("accentColor", e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                    />
                    <input
                      type="text"
                      value={(content.accentColor as string) ?? ""}
                      onChange={(e) => update("accentColor", e.target.value || undefined)}
                      placeholder={BRAND_ACCENT}
                      className={inputClass + " flex-1"}
                    />
                  </div>
                </div>
                <div className="w-full">
                  <label className={labelClass}>{tr("画像の幅")}</label>
                  <select
                    value={readTabsInfoImageWidthMode(content)}
                    onChange={(e) => update("imageWidthMode", e.target.value)}
                    className={inputClass}
                  >
                    <option value="inset">{tr("余白あり")}</option>
                    <option value="full">{tr("画面いっぱい")}</option>
                  </select>
                  <p className={hintClass}>
                    {tr("すべてのタブ画像に共通です。画面いっぱいだと、ページ左右の余白を超えて写真が端まで広がります。")}
                  </p>
                </div>
                <TabsInfoItemsEditor content={content} onUpdate={update} />
              </SettingsSection>
            )
          )}

          {card.type === "compare" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("比較・料金")}
              />
              <div className="w-full">
                <label className={labelClass}>{tr("レイアウト")}</label>
                <select
                  value={content.layout === "pricing" ? "pricing" : "twoColumn"}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === "twoColumn") {
                      update("layout", "twoColumn");
                      return;
                    }
                    const h = Array.isArray(content.pricingColumnHeaders) ? content.pricingColumnHeaders : [];
                    if (h.length < 2) {
                      onUpdate(card.id, {
                        content: {
                          ...content,
                          layout: "pricing",
                          pricingColumnHeaders: ["シングル", "ダブル", "ツイン"],
                          pricingRows: [
                            { label: "おすすめ", values: ["1名向け", "カップル", "2ベッド"] },
                            { label: "定員", values: ["1名", "2名", "2名"] },
                            { label: "料金目安", values: ["7,800円〜", "9,800円〜", "10,800円〜"] },
                          ],
                          highlightColumnIndex: 1,
                        },
                      });
                    } else {
                      update("layout", "pricing");
                    }
                  }}
                  className={inputClass}
                >
                  <option value="twoColumn">{tr("2列で比較（シンプル）")}</option>
                  <option value="pricing">{tr("料金表・比較表（複数列）")}</option>
                </select>
              </div>
              {content.layout === "pricing" ? (
                <ComparePricingSettings
                  content={content}
                  patchContent={(patch) => onUpdate(card.id, { content: { ...content, ...patch } })}
                />
              ) : (
                <div className={compactGridClass}>
                  <Input
                    label={tr("左タイトル")}
                    value={display("leftTitle")}
                    onChange={(e) => updateLocalized("leftTitle", e.target.value)}
                    placeholder={tr("スタンダード")}
                  />
                  <Input
                    label={tr("右タイトル")}
                    value={display("rightTitle")}
                    onChange={(e) => updateLocalized("rightTitle", e.target.value)}
                    placeholder={tr("プレミアム")}
                  />
                  <Input
                    label={tr("左説明")}
                    value={display("leftBody")}
                    onChange={(e) => updateLocalized("leftBody", e.target.value)}
                    placeholder={tr("内容")}
                  />
                  <Input
                    label={tr("右説明")}
                    value={display("rightBody")}
                    onChange={(e) => updateLocalized("rightBody", e.target.value)}
                    placeholder={tr("内容")}
                  />
                </div>
              )}
            </SettingsSection>
          )}

          {card.type === "kpi" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder="KPI"
              />
              <KpiItemsEditor content={content} onUpdate={update} />
            </SettingsSection>
          )}

          {card.type === "notice_ticker" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("お知らせ")}
              />
              <div className="w-full">
                <label className={labelClass}>{tr("速度")}</label>
                <select
                  value={(content.speed as string) ?? "normal"}
                  onChange={(e) => update("speed", e.target.value)}
                  className={inputClass}
                >
                  <option value="slow">{tr("ゆっくり")}</option>
                  <option value="normal">{tr("標準")}</option>
                  <option value="fast">{tr("はやい")}</option>
                </select>
              </div>
              <label className={checkboxInlineRowClass}>
                <input
                  type="checkbox"
                  checked={content.pauseOnHover !== false}
                  onChange={(e) => update("pauseOnHover", e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400"
                />
                {tr("ホバー時に停止")}
              </label>
              <TickerItemsEditor content={content} onUpdate={update} />
            </SettingsSection>
          )}

          {card.type === "coupon" && (
            isNativeUi ? (
              <CouponNativeSettings
                display={display}
                updateLocalized={updateLocalized}
                onUpdate={update}
              />
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("ご宿泊者限定クーポン")}
              />
              <Input
                label={tr("クーポンコード")}
                value={display("code")}
                onChange={(e) => update("code", e.target.value)}
                placeholder="WELCOME10"
              />
              <Input
                label={tr("有効期限")}
                value={display("expiryText")}
                onChange={(e) => update("expiryText", e.target.value)}
                placeholder={tr("有効期限: 2026/12/31")}
              />
              <div className="w-full">
                <label className={labelClass}>{tr("注意事項")}</label>
                <textarea
                  value={display("notes")}
                  onChange={(e) => update("notes", e.target.value)}
                  placeholder={tr("利用条件や注意点")}
                  rows={2}
                  className={inputClass}
                />
              </div>
              <Input
                label={tr("CTAラベル（任意）")}
                value={display("ctaLabel")}
                onChange={(e) => update("ctaLabel", e.target.value)}
                placeholder={tr("詳細を見る")}
              />
              <Input
                label={tr("CTAリンクURL（任意）")}
                value={display("ctaUrl")}
                onChange={(e) => update("ctaUrl", e.target.value)}
                placeholder="https://..."
              />
              <div className="w-full">
                <label className={labelClass}>{tr("CTA背景色")}</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={(() => {
                      const v = (content.ctaBgColor as string) ?? "#0f172a";
                      const hex = v.startsWith("#") ? v.slice(1) : v;
                      return hex.length >= 6 ? `#${hex.slice(0, 6)}` : "#0f172a";
                    })()}
                    onChange={(e) => update("ctaBgColor", e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                  />
                  <input
                    type="text"
                    value={(content.ctaBgColor as string) ?? ""}
                    onChange={(e) => update("ctaBgColor", e.target.value || undefined)}
                    placeholder="#0f172a"
                    className={inputClass + " flex-1"}
                  />
                </div>
              </div>
              <div className="w-full">
                <label className={labelClass}>{tr("CTA文字色")}</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={(() => {
                      const v = (content.ctaTextColor as string) ?? "#ffffff";
                      const hex = v.startsWith("#") ? v.slice(1) : v;
                      return hex.length >= 6 ? `#${hex.slice(0, 6)}` : "#ffffff";
                    })()}
                    onChange={(e) => update("ctaTextColor", e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                  />
                  <input
                    type="text"
                    value={(content.ctaTextColor as string) ?? ""}
                    onChange={(e) => update("ctaTextColor", e.target.value || undefined)}
                    placeholder="#ffffff"
                    className={inputClass + " flex-1"}
                  />
                </div>
              </div>
            </SettingsSection>
          )
          )}

          {card.type === "accordion_info" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("よくあるご案内")}
                error={display("title").trim() ? undefined : tr("必須項目です")}
              />
              <AccordionItemsEditor content={content} onUpdate={update} />
            </SettingsSection>
          )}

          {card.type === "open_status" && (
            isNativeUi ? (
              <OpenStatusNativeSettings
                content={content}
                onUpdate={update}
                display={display}
                updateLocalized={updateLocalized}
              />
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
              <Input label={tr("タイトル")} value={display("title")} onChange={(e) => updateLocalized("title", e.target.value)} placeholder={tr("営業時間")} />
              <div className="w-full">
                <label className={labelClass}>{tr("判定モード")}</label>
                <select value={(content.mode as string) ?? "manual"} onChange={(e) => update("mode", e.target.value)} className={inputClass}>
                  <option value="manual">{tr("手動")}</option>
                  <option value="hours">{tr("時間帯で自動")}</option>
                </select>
              </div>
              {(content.mode as string) !== "hours" ? (
                <label className={checkboxInlineRowClass}>
                  <input type="checkbox" checked={content.openNow !== false} onChange={(e) => update("openNow", e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary" />
                  {tr("現在営業中")}
                </label>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Input label={tr("開始時刻")} value={String(content.startHour ?? 7)} onChange={(e) => update("startHour", Number(e.target.value) || 0)} placeholder="7" />
                  <Input label={tr("終了時刻")} value={String(content.endHour ?? 23)} onChange={(e) => update("endHour", Number(e.target.value) || 24)} placeholder="23" />
                </div>
              )}
              <Input label={tr("営業時間テキスト")} value={display("hoursText")} onChange={(e) => updateLocalized("hoursText", e.target.value)} placeholder="7:00-23:00" />
              <Input label={tr("営業中ラベル")} value={display("openLabel")} onChange={(e) => updateLocalized("openLabel", e.target.value)} placeholder={tr("営業中")} />
              <Input label={tr("営業時間外ラベル")} value={display("closedLabel")} onChange={(e) => updateLocalized("closedLabel", e.target.value)} placeholder={tr("営業時間外")} />
            </SettingsSection>
            )
          )}

          {liveOpsKey && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={LIVE_OPS_DEFINITIONS[liveOpsKey].defaultTitle}
              />
              <LiveOpsCrowdOpsFields
                cardId={card.id}
                opsKey={liveOpsKey}
                content={content}
                onUpdate={(next) => onUpdate(card.id, { content: next })}
              />
              <LiveOpsCrowdOpsLink opsKey={liveOpsKey} />
            </SettingsSection>
          )}

          {card.type === "social_links" && (
            isNativeUi ? (
              <SocialLinksNativeSettings
                content={content}
                onUpdate={update}
                title={display("title")}
                onTitleChange={(v) => updateLocalized("title", v)}
              />
            ) : (
              <SettingsSection title={tr("コンテンツ")}>
                <Input label={tr("タイトル")} value={display("title")} onChange={(e) => updateLocalized("title", e.target.value)} placeholder={tr("公式SNS")} />
                <SocialLinksItemsEditor content={content} onUpdate={update} />
              </SettingsSection>
            )
          )}

          {card.type === "contact_hub" && (
            isNativeUi ? (
              <ContactHubNativeSettings
                display={display}
                updateLocalized={updateLocalized}
                onUpdate={update}
              />
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
              <Input label={tr("タイトル")} value={display("title")} onChange={(e) => updateLocalized("title", e.target.value)} placeholder={tr("お問い合わせ")} />
              <div className={compactGridClass}>
                <Input label={tr("電話番号")} value={display("phone")} onChange={(e) => update("phone", e.target.value)} placeholder={DEFAULT_PHONE} />
                <Input label={tr("メール")} value={display("email")} onChange={(e) => update("email", e.target.value)} placeholder="front@example.com" />
                <Input label="LINE URL" value={display("lineUrl")} onChange={(e) => update("lineUrl", e.target.value)} placeholder="https://..." />
                <Input label={tr("地図URL")} value={display("mapUrl")} onChange={(e) => update("mapUrl", e.target.value)} placeholder="https://..." />
              </div>
              <div className="w-full">
                <label className={labelClass}>{tr("補足")}</label>
                <textarea value={display("note")} onChange={(e) => updateLocalized("note", e.target.value)} rows={2} className={inputClass} />
              </div>
            </SettingsSection>
            )
          )}

          {card.type === "progress_steps" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input label={tr("タイトル")} value={display("title")} onChange={(e) => updateLocalized("title", e.target.value)} placeholder={tr("ご利用の流れ")} />
              <Input label={tr("現在ステップ")} value={String(content.currentStep ?? 1)} onChange={(e) => update("currentStep", Number(e.target.value) || 1)} placeholder="1" />
              <ProgressItemsEditor content={content} onUpdate={update} />
            </SettingsSection>
          )}

          {card.type === "emergency_banner" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input label={tr("タイトル")} value={display("title")} onChange={(e) => {
                updateLocalized("title", e.target.value);
              }} placeholder={tr("緊急のお知らせ")} />
              <div className="w-full">
                <label className={labelClass}>{tr("本文")}</label>
                <textarea value={display("message")} onChange={(e) => {
                  updateLocalized("message", e.target.value);
                }} rows={3} className={inputClass} />
              </div>
              <div className="w-full">
                <label className={labelClass}>{tr("重要度")}</label>
                <select value={(content.level as string) ?? "high"} onChange={(e) => {
                  update("level", e.target.value);
                }} className={inputClass}>
                  <option value="high">{tr("高")}</option>
                  <option value="medium">{tr("中")}</option>
                  <option value="low">{tr("低")}</option>
                </select>
              </div>
            </SettingsSection>
          )}

          {card.type === "scheduled_banner" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input label={tr("タイトル")} value={display("title")} onChange={(e) => {
                updateLocalized("title", e.target.value);
              }} placeholder={tr("期間限定のお知らせ")} />
              <div className="w-full">
                <label className={labelClass}>{tr("本文")}</label>
                <textarea value={display("message")} onChange={(e) => {
                  updateLocalized("message", e.target.value);
                }} rows={3} className={inputClass} />
              </div>
              <div className="w-full">
                <label className={labelClass}>{tr("開始日時")}</label>
                <input type="datetime-local" value={isoToLocalInput(content.startAt)} onChange={(e) => {
                  const next = localInputToIso(e.target.value);
                  update("startAt", next);
                }} className={inputClass} />
              </div>
              <div className="w-full">
                <label className={labelClass}>{tr("終了日時")}</label>
                <input type="datetime-local" value={isoToLocalInput(content.endAt)} onChange={(e) => {
                  const next = localInputToIso(e.target.value);
                  update("endAt", next);
                }} className={inputClass} />
              </div>
            </SettingsSection>
          )}

          {card.type === "schedule" && (
            isNativeUi ? (
              <ScheduleNativeSettings
                content={content}
                onUpdate={update}
                title={display("title")}
                onTitleChange={(v) => updateLocalized("title", v)}
                isBusinessEnabled={isBusinessEnabled}
              />
            ) : (
              <SettingsSection title={tr("コンテンツ")}>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder={tr("予定・日程")}
                />
                <ScheduleItemsEditor content={content} onUpdate={update} isBusinessEnabled={isBusinessEnabled} />
              </SettingsSection>
            )
          )}

          {card.type === "menu" && (
            isNativeUi ? (
              <MenuShellNativeSettings
                title={display("title")}
                onTitleChange={(v) => updateLocalized("title", v)}
                titlePlaceholder={tr("メニュー")}
              >
                <MenuHeroFields content={content} onUpdate={update} />
                <MenuItemsNativeSettings content={content} onUpdate={update} />
              </MenuShellNativeSettings>
            ) : (
              <SettingsSection title={tr("コンテンツ")}>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder={tr("メニュー")}
                />
                <MenuHeroFields content={content} onUpdate={update} />
                <MenuItemsEditor content={content} onUpdate={update} />
              </SettingsSection>
            )
          )}

          {card.type === "menu_categories" && (
            isNativeUi ? (
              <MenuShellNativeSettings
                title={display("title")}
                onTitleChange={(v) => updateLocalized("title", v)}
                titlePlaceholder={tr("メニュー")}
              >
                <MenuHeroFields content={content} onUpdate={update} />
                <MenuCategoriesNativeSettings content={content} onUpdate={update} />
              </MenuShellNativeSettings>
            ) : (
              <SettingsSection title={tr("コンテンツ")}>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder={tr("メニュー")}
                />
                <MenuHeroFields content={content} onUpdate={update} />
                <MenuCategoriesGroupsEditor content={content} onUpdate={update} />
              </SettingsSection>
            )
          )}

          {card.type === "daily_special" && (
            isNativeUi ? (
              <MenuShellNativeSettings
                title={display("title")}
                onTitleChange={(v) => updateLocalized("title", v)}
                titlePlaceholder={tr("本日のおすすめ")}
              >
                <MenuHeroFields content={content} onUpdate={update} />
                <label className="flex min-h-[var(--app-tap-min)] cursor-pointer items-center gap-3 rounded-[var(--app-radius-md)] border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm font-medium text-[var(--app-text)]">
                  <input
                    type="checkbox"
                    checked={content.showDate === true}
                    onChange={(e) => update("showDate", e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--app-border)] text-[var(--app-accent)]"
                  />
                  {tr("日付を表示（自動：今日の日付。下記で上書き可）")}
                </label>
                <Input
                  label={tr("日付の上書き（任意）")}
                  value={typeof content.dateOverride === "string" ? content.dateOverride : ""}
                  onChange={(e) => update("dateOverride", e.target.value)}
                  placeholder={tr("例: 2026年4月12日（空なら自動）")}
                />
                <MenuTagItemsNativeSettings
                  items={(Array.isArray(content.items) ? content.items : []) as MenuTagItem[]}
                  onChange={(items) => update("items", items)}
                />
              </MenuShellNativeSettings>
            ) : (
              <SettingsSection title={tr("コンテンツ")}>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder={tr("本日のおすすめ")}
                />
                <MenuHeroFields content={content} onUpdate={update} />
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={content.showDate === true}
                    onChange={(e) => update("showDate", e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  {tr("日付を表示（自動：今日の日付。下記で上書き可）")}
                </label>
                <Input
                  label={tr("日付の上書き（任意）")}
                  value={typeof content.dateOverride === "string" ? content.dateOverride : ""}
                  onChange={(e) => update("dateOverride", e.target.value)}
                  placeholder={tr("例: 2026年4月12日（空なら自動）")}
                />
                <MenuTagItemsEditor
                  items={(Array.isArray(content.items) ? content.items : []) as MenuTagItem[]}
                  onChange={(items) => update("items", items)}
                />
              </SettingsSection>
            )
          )}

          {card.type === "drink_menu" && (
            isNativeUi ? (
              <MenuShellNativeSettings
                title={display("title")}
                onTitleChange={(v) => updateLocalized("title", v)}
                titlePlaceholder={tr("ドリンク")}
              >
                <MenuHeroFields content={content} onUpdate={update} />
                <DrinkItemsNativeSettings content={content} onUpdate={update} />
              </MenuShellNativeSettings>
            ) : (
              <SettingsSection title={tr("コンテンツ")}>
                <Input
                  label={tr("タイトル")}
                  value={display("title")}
                  onChange={(e) => updateLocalized("title", e.target.value)}
                  placeholder={tr("ドリンク")}
                />
                <MenuHeroFields content={content} onUpdate={update} />
                <DrinkItemsEditor content={content} onUpdate={update} />
              </SettingsSection>
            )
          )}

          {card.type === "salon_service_menu" && (
            <SettingsSection title={tr("コンテンツ")}>
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                {tr("このブロックは廃止予定です。新規追加はできません（既存ページの表示・編集は継続できます）。")}
              </p>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("施術メニュー")}
              />
              <MenuHeroFields content={content} onUpdate={update} />
              <SalonItemsEditor content={content} onUpdate={update} />
            </SettingsSection>
          )}

          {card.type === "combo_set_menu" && (
            isNativeUi ? (
              <MenuShellNativeSettings
                title={display("title")}
                onTitleChange={(v) => updateLocalized("title", v)}
                titlePlaceholder={tr("セット・コース")}
              >
                <MenuHeroFields content={content} onUpdate={update} />
                <ComboItemsNativeSettings content={content} onUpdate={update} />
              </MenuShellNativeSettings>
            ) : (
<SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("セット・コース")}
              />
              <MenuHeroFields content={content} onUpdate={update} />
              <ComboItemsEditor content={content} onUpdate={update} />
            </SettingsSection>
            )
          )}

          {card.type === "menu_grid" && (
            isNativeUi ? (
              <MenuShellNativeSettings
                title={display("title")}
                onTitleChange={(v) => updateLocalized("title", v)}
                titlePlaceholder={tr("メニュー表")}
              >
                <MenuGridNativeSettings
                  content={content}
                  onUpdate={update}
                  onPatchContent={(patch) =>
                    onUpdate(card.id, { content: { ...content, ...patch } })
                  }
                />
              </MenuShellNativeSettings>
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("メニュー表")}
              />
              {(() => {
                const rawColumns = Number(content.columns ?? 3);
                const columns = Math.min(MENU_GRID_MAX_COLUMNS, Math.max(MENU_GRID_MIN_COLUMNS, Number.isFinite(rawColumns) ? Math.round(rawColumns) : 3));
                const rows = normalizeMenuGridRows(content.rows, columns);
                const hasHeader = content.hasHeader !== false;
                const showBorder = content.showBorder !== false;
                const cellPadding = content.cellPadding === "sm" || content.cellPadding === "lg" ? content.cellPadding : "md";
                const setColumns = (nextColumns: number) => {
                  const clamped = Math.min(MENU_GRID_MAX_COLUMNS, Math.max(MENU_GRID_MIN_COLUMNS, nextColumns));
                  const nextRows = normalizeMenuGridRows(content.rows, clamped).map((row) => {
                    const cells = row.slice(0, clamped);
                    while (cells.length < clamped) cells.push("");
                    return cells;
                  });
                  onUpdate(card.id, { content: { ...content, columns: clamped, rows: nextRows } });
                };
                const setRows = (nextRows: LocalizedString[][]) => onUpdate(card.id, { content: { ...content, columns, rows: nextRows } });
                const addRow = () => {
                  const blank = Array.from({ length: columns }, () => "");
                  setRows([...rows, blank]);
                };
                const removeRow = (rowIndex: number) => setRows(rows.filter((_, idx) => idx !== rowIndex));
                const moveRow = (rowIndex: number, dir: -1 | 1) => {
                  const to = rowIndex + dir;
                  if (to < 0 || to >= rows.length) return;
                  const next = [...rows];
                  const [picked] = next.splice(rowIndex, 1);
                  next.splice(to, 0, picked);
                  setRows(next);
                };
                const updateCell = (rowIndex: number, colIndex: number, value: string) => {
                  const next = rows.map((row) => [...row]);
                  if (!next[rowIndex]) return;
                  next[rowIndex][colIndex] = writeEditorSource(next[rowIndex][colIndex], value, getEditorContentLocale());
                  setRows(next);
                };
                return (
                  <>
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500">{tr("列数")}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setColumns(columns - 1)}
                            disabled={columns <= MENU_GRID_MIN_COLUMNS}
                            className={`${reorderButtonClass} disabled:opacity-40`}
                            aria-label={tr("列を減らす")}
                          >
                            {tr("- 列")}
                          </button>
                          <span className="min-w-[3rem] text-center text-sm font-semibold text-slate-700">{columns}{tr("列")}</span>
                          <button
                            type="button"
                            onClick={() => setColumns(columns + 1)}
                            disabled={columns >= MENU_GRID_MAX_COLUMNS}
                            className={`${reorderButtonClass} disabled:opacity-40`}
                            aria-label={tr("列を増やす")}
                          >
                            {tr("+ 列")}
                          </button>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <label className={checkboxInlineRowClass}>
                          <input
                            type="checkbox"
                            checked={hasHeader}
                            onChange={(e) => update("hasHeader", e.target.checked)}
                            className="rounded border-slate-300"
                          />
                          {tr("先頭行をヘッダーにする")}
                        </label>
                        <label className={checkboxInlineRowClass}>
                          <input
                            type="checkbox"
                            checked={showBorder}
                            onChange={(e) => update("showBorder", e.target.checked)}
                            className="rounded border-slate-300"
                          />
                          {tr("罫線を表示")}
                        </label>
                      </div>
                      <div className="mt-2 w-full">
                        <label className={labelClass}>{tr("セル余白")}</label>
                        <select value={cellPadding} onChange={(e) => update("cellPadding", e.target.value)} className={inputClass}>
                          <option value="sm">{tr("小")}</option>
                          <option value="md">{tr("標準")}</option>
                          <option value="lg">{tr("大")}</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-500">{tr("行データ")}</span>
                      <button type="button" onClick={addRow} className={addButtonClass}>
                        {tr("+ 行を追加")}
                      </button>
                    </div>
                    {rows.map((row, rowIndex) => (
                      <div key={`menu-grid-row-${rowIndex}`} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-500">{tr("行")} {rowIndex + 1}</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => moveRow(rowIndex, -1)}
                              disabled={rowIndex === 0}
                              className={`${reorderButtonClass} disabled:opacity-40`}
                              aria-label={tr("行を上へ移動")}
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              onClick={() => moveRow(rowIndex, 1)}
                              disabled={rowIndex === rows.length - 1}
                              className={`${reorderButtonClass} disabled:opacity-40`}
                              aria-label={tr("行を下へ移動")}
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              onClick={() => removeRow(rowIndex)}
                              disabled={rows.length <= 1}
                              className={`${removeButtonClass} disabled:opacity-40`}
                            >
                              {tr("削除")}
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                          {row.map((cell, colIndex) => (
                            <div key={`menu-grid-cell-${rowIndex}-${colIndex}`} className="w-full">
                              <label className={labelClass}>{tr("列")} {colIndex + 1}</label>
                              <textarea
                                value={readJaText(cell)}
                                onChange={(e) => updateCell(rowIndex, colIndex, e.target.value)}
                                rows={2}
                                className={`${inputClass} min-h-[44px]`}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </>
                );
              })()}
            </SettingsSection>
            )
          )}

          {card.type === "menu_sheet_sync" && (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("メニュー")}
              />
              <Input
                label={tr("CSVのURL（https・公開リンク）")}
                value={typeof content.csvUrl === "string" ? content.csvUrl : ""}
                onChange={(e) => update("csvUrl", e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/.../export?format=csv&gid=0"
              />
              <p className={hintMutedClass}>
                {tr("公開CSVからメニュー一覧を自動表示します。URLは公開されたCSVリンクを指定してください。")}
              </p>
              <Input
                label={tr("区切り文字")}
                value={typeof content.delimiter === "string" ? content.delimiter : ","}
                onChange={(e) => update("delimiter", e.target.value.slice(0, 1) || ",")}
                placeholder=","
              />
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={content.hasHeader !== false}
                  onChange={(e) => update("hasHeader", e.target.checked)}
                  className="rounded border-slate-300"
                />
                {tr("1行目をヘッダーとしてスキップ")}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label={tr("名前列（0始まり）")}
                  value={String(content.nameColumn ?? 0)}
                  onChange={(e) => update("nameColumn", parseInt(e.target.value, 10) || 0)}
                />
                <Input
                  label={tr("価格列")}
                  value={String(content.priceColumn ?? 1)}
                  onChange={(e) => update("priceColumn", parseInt(e.target.value, 10) || 0)}
                />
                <Input
                  label={tr("説明列（-1で無効）")}
                  value={String(content.descriptionColumn ?? 2)}
                  onChange={(e) => update("descriptionColumn", parseInt(e.target.value, 10))}
                />
                <Input
                  label={tr("タグ列（-1で無効）")}
                  value={String(content.tagColumn ?? -1)}
                  onChange={(e) => update("tagColumn", parseInt(e.target.value, 10))}
                />
              </div>
              <Input
                label={tr("取得失敗時の文言")}
                value={display("fallbackText")}
                onChange={(e) => updateLocalized("fallbackText", e.target.value)}
              />
              <Input
                label={tr("クライアントキャッシュ（秒）")}
                value={String(content.cacheTtlSec ?? 120)}
                onChange={(e) => update("cacheTtlSec", Math.min(600, Math.max(30, parseInt(e.target.value, 10) || 120)))}
              />
            </SettingsSection>
          )}

          {card.type === "menu_time_band" && (
            isNativeUi ? (
              <MenuShellNativeSettings
                title={display("title")}
                onTitleChange={(v) => updateLocalized("title", v)}
                titlePlaceholder={tr("時間帯別メニュー")}
              >
                <MenuHeroFields content={content} onUpdate={update} />
                <MenuTimeBandNativeSettings
                  content={content}
                  onUpdate={update}
                  display={display}
                  updateLocalized={updateLocalized}
                />
              </MenuShellNativeSettings>
            ) : (
            <SettingsSection title={tr("コンテンツ")}>
              <Input
                label={tr("タイトル")}
                value={display("title")}
                onChange={(e) => updateLocalized("title", e.target.value)}
                placeholder={tr("時間帯別メニュー")}
              />
              <MenuHeroFields content={content} onUpdate={update} />
              <Input
                label={tr("タイムゾーン（IANA）")}
                value={typeof content.timezone === "string" ? content.timezone : "Asia/Tokyo"}
                onChange={(e) => update("timezone", e.target.value.trim() || "Asia/Tokyo")}
                placeholder="Asia/Tokyo"
              />
              <Input
                label={tr("アクティブ帯の見出し")}
                value={display("currentBandLabel")}
                onChange={(e) => updateLocalized("currentBandLabel", e.target.value)}
                placeholder={tr("ただいまのメニュー")}
              />
              <Input
                label={tr("該当なし時のメッセージ")}
                value={display("outsideMessage")}
                onChange={(e) => updateLocalized("outsideMessage", e.target.value)}
              />
              <MenuTimeBandSlotsEditor content={content} onUpdate={update} />
            </SettingsSection>
            )
          )}

        </div>
        <div hidden={activePalette === "content"} className={isNativeUi ? "space-y-3" : "space-y-4"}>
          <SettingsSection title={isNativeUi ? "" : tr("見た目の調整")} sectionId={appearanceSectionId}>
            {activePalette === "appearance" ? (
            <>
            {card.type === "info" ? (
              <div className="mb-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                <p className={labelClass}>{tr("並びの見え方")}</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { value: "cards", label: "カード", hint: "行ごとに面" },
                      { value: "table", label: "表形式", hint: "区切り線" },
                      { value: "inline", label: "シンプル", hint: "枠なし" },
                    ] as const
                  ).map((opt) => {
                    const selected =
                      (content.layout === "table" || content.layout === "inline"
                        ? content.layout
                        : "cards") === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => update("layout", opt.value)}
                        className={
                          "rounded-lg border px-2 py-2 text-center transition " +
                          (selected
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300")
                        }
                      >
                        <span className="block text-xs font-semibold">{tr(opt.label)}</span>
                        <span
                          className={
                            "mt-0.5 block text-[10px] leading-tight " +
                            (selected ? "text-white/75" : "text-slate-500")
                          }
                        >
                          {tr(opt.hint)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className={hintMutedClass}>
                  {tr("左のキャンバスで、項目の並び方がすぐに切り替わります。")}
                </p>
              </div>
            ) : null}
            {card.type === "welcome" ? (
              <div className="mb-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                <p className={labelClass}>{tr("あいさつ文の見え方")}</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { value: "boxed", label: "ボックス", hint: "薄い面あり" },
                      { value: "plain", label: "シンプル", hint: "枠なし" },
                      { value: "quote", label: "引用", hint: "左に線" },
                    ] as const
                  ).map((opt) => {
                    const selected =
                      (content.layout === "plain" || content.layout === "quote"
                        ? content.layout
                        : "boxed") === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => update("layout", opt.value)}
                        className={
                          "rounded-lg border px-2 py-2 text-center transition " +
                          (selected
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300")
                        }
                      >
                        <span className="block text-xs font-semibold">{tr(opt.label)}</span>
                        <span
                          className={
                            "mt-0.5 block text-[10px] leading-tight " +
                            (selected ? "text-white/75" : "text-slate-500")
                          }
                        >
                          {tr(opt.hint)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {readWelcomeLayout(content.layout) === "quote" ? (
                  <div className="w-full">
                    <label className={labelClass}>{tr("アクセント色")}</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={
                          typeof content.accentColor === "string" && content.accentColor.trim()
                            ? content.accentColor.trim()
                            : BRAND_ACCENT
                        }
                        onChange={(e) => update("accentColor", e.target.value)}
                        className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                      />
                      <input
                        type="text"
                        value={(content.accentColor as string) ?? ""}
                        onChange={(e) => update("accentColor", e.target.value || undefined)}
                        placeholder={BRAND_ACCENT}
                        className={inputClass + " flex-1"}
                      />
                    </div>
                    <p className={hintClass}>{tr("左のアクセントラインの色です。")}</p>
                  </div>
                ) : null}
              </div>
            ) : null}
            {card.type === "pageLinks" || card.type === "iconAccordion" ? (
              <div className="mb-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                <p className={labelClass}>
                  {card.type === "iconAccordion" ? tr("案内の見え方") : tr("入口の見え方")}
                </p>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {(
                    [
                      { value: "tile", label: "カード", hint: "グリッド" },
                      { value: "circle", label: "サークル", hint: "丸アイコン" },
                      { value: "list", label: "リスト", hint: "横並び行" },
                      { value: "poster", label: "ポスター", hint: "大きめ" },
                    ] as const
                  ).map((opt) => {
                    const raw = typeof content.styleVariant === "string" ? content.styleVariant : "";
                    const current =
                      raw === "circle" || raw === "list" || raw === "poster" ? raw : "tile";
                    const selected = current === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => update("styleVariant", opt.value)}
                        className={
                          "rounded-lg border px-2 py-2 text-center transition " +
                          (selected
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300")
                        }
                      >
                        <span className="block text-xs font-semibold">{tr(opt.label)}</span>
                        <span
                          className={
                            "mt-0.5 block text-[10px] leading-tight " +
                            (selected ? "text-white/75" : "text-slate-500")
                          }
                        >
                          {tr(opt.hint)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
            {card.type === "hero" ? (
              <div className="mb-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                <p className={labelClass}>{tr("トップ写真の見え方")}</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { value: "overlay", label: "重ね", hint: "写真の上" },
                      { value: "stack", label: "下配置", hint: "写真の下" },
                      { value: "split", label: "帯付き", hint: "色帯" },
                    ] as const
                  ).map((opt) => {
                    const selected =
                      (content.layout === "stack" || content.layout === "split"
                        ? content.layout
                        : "overlay") === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => update("layout", opt.value)}
                        className={
                          "rounded-lg border px-2 py-2 text-center transition " +
                          (selected
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300")
                        }
                      >
                        <span className="block text-xs font-semibold">{tr(opt.label)}</span>
                        <span
                          className={
                            "mt-0.5 block text-[10px] leading-tight " +
                            (selected ? "text-white/75" : "text-slate-500")
                          }
                        >
                          {tr(opt.hint)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {readHeroLayout(content.layout) === "split" ? (
                  <div className="w-full">
                    <label className={labelClass}>{tr("帯の色")}</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={
                          typeof content.accentColor === "string" && content.accentColor.trim()
                            ? content.accentColor.trim()
                            : BRAND_ACCENT
                        }
                        onChange={(e) => update("accentColor", e.target.value)}
                        className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                      />
                      <input
                        type="text"
                        value={(content.accentColor as string) ?? ""}
                        onChange={(e) => update("accentColor", e.target.value || undefined)}
                        placeholder={BRAND_ACCENT}
                        className={inputClass + " flex-1"}
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
            </>
            ) : null}
            {demoMode ? (
              <button
                type="button"
                onClick={() =>
                  onLockedAction?.(tr("デモモードでは詳細設定は利用できません。無料登録で解放されます。"))
                }
                className="w-full rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100"
              >
                {tr("デモではブロックスタイル詳細設定は利用できません")}
              </button>
            ) : (
              <>
                {activePalette === "appearance" ? (
                <div className="space-y-2.5">
            {supportsTextFormatting ? (
              <>
                <div id={appearanceTypographyId} className="w-full">
                  <label className={labelClass}>{tr("フォント")}</label>
                  <select
                    value={(style.fontFamily as string) ?? ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      updateStyle("fontFamily", v === "" ? undefined : v);
                    }}
                    className={inputClass}
                  >
                    {EDITOR_FONT_OPTIONS.map((opt) => (
                      <option
                        key={opt.label + opt.value}
                        value={opt.value}
                        style={opt.value ? { fontFamily: opt.value } : undefined}
                      >
                        {tr(opt.label)}
                      </option>
                    ))}
                  </select>
                </div>
                {supportsTitleTypography ? (
                  <ColorField
                    compact={isNativeUi}
                    label={card.type === "quote" ? tr("引用元の色") : tr("タイトルの色")}
                    value={(style.titleColor as string) ?? ""}
                    fallback={card.type === "hero" ? heroDefaultTextColors(readHeroLayout(content.layout)).title : DEFAULT_TITLE_COLOR}
                    onChange={(next) => updateStyle("titleColor", next)}
                  />
                ) : null}
                {supportsBodyTypography ? (
                  <ColorField
                    compact={isNativeUi}
                    label={tr("本文の色")}
                    value={(style.textColor as string) ?? ""}
                    fallback={card.type === "hero" ? heroDefaultTextColors(readHeroLayout(content.layout)).body : DEFAULT_BODY_COLOR}
                    onChange={(next) => updateStyle("textColor", next)}
                  />
                ) : null}
                {supportsBoxColor ? (
                  <ColorField
                    compact={isNativeUi}
                    label={tr("ブロックの色")}
                    value={typeof style.backgroundColor === "string" ? style.backgroundColor : ""}
                    fallback={DEFAULT_BOX_COLOR}
                    onChange={(next) => updateStyle("backgroundColor", next)}
                  />
                ) : null}
                {supportsTitleTypography ? (
                  <>
                    <label className={checkboxInlineRowClass + " min-h-0 px-0"}>
                      <input
                        type="checkbox"
                        checked={
                          typeof style.titleGradientTo === "string" && style.titleGradientTo.trim().length > 0
                        }
                        onChange={(e) =>
                          updateStyle(
                            "titleGradientTo",
                            e.target.checked
                              ? (typeof style.titleGradientTo === "string" && style.titleGradientTo.trim()) ||
                                "#059669"
                              : undefined,
                          )
                        }
                        className="h-4 w-4 rounded border-slate-300 text-ds-primary focus:ring-ds-primary"
                      />
                      <span>{tr("グラデーションにする")}</span>
                    </label>
                    {typeof style.titleGradientTo === "string" && style.titleGradientTo.trim() ? (
                      <ColorField
                        compact={isNativeUi}
                        label={tr("終わりの色")}
                        value={style.titleGradientTo}
                        onChange={(next) => updateStyle("titleGradientTo", next || "#059669")}
                        placeholder="#059669"
                      />
                    ) : null}
                  </>
                ) : null}
                {supportsBusinessTonePreset ? (
                  <div className="w-full">
                    <label className={labelClass}>{tr("要素カラー（Businessプラン限定）")}</label>
                    <select
                      value={(style.innerTonePreset as string) ?? ""}
                      onChange={(e) => updateStyle("innerTonePreset", e.target.value || undefined)}
                      className={inputClass}
                    >
                      <option value="">{tr("標準")}</option>
                      <option value="slate">{tr("落ち着き（グレー）")}</option>
                      <option value="blue">{tr("案内（ブルー）")}</option>
                      <option value="emerald">{tr("完了/推奨（グリーン）")}</option>
                      <option value="amber">{tr("注意（アンバー）")}</option>
                      <option value="rose">{tr("重要（ローズ）")}</option>
                      <option value="violet">{tr("特集（バイオレット）")}</option>
                    </select>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">
                      {tr("重要度のようにプリセット色を選べます。標準で既定色に戻ります。")}
                    </p>
                  </div>
                ) : null}
              </>
            ) : (
              <p className={hintMutedClass}>{tr("このブロックは文字スタイル設定の対象外です。")}</p>
            )}
                </div>
                ) : null}
                {activePalette === "appearance-spacing" ? (
                  <div id={appearanceSpacingId} className={isNativeUi ? "space-y-2" : "space-y-4"}>
                  {supportsTitleTypography || supportsBodyTypography ? (
                    <div className={isNativeUi ? "grid grid-cols-2 gap-2" : "space-y-3"}>
                      {supportsTitleTypography ? (
                        <div className="w-full">
                          <label className={labelClass}>{tr(isNativeUi ? "タイトルサイズ" : "タイトル")}</label>
                          <StyleStepSlider
                            ariaLabel={tr("タイトルサイズ")}
                            options={FONT_SIZE_CHOICES}
                            value={normalizeFontSizeChoice(style.titleFontSize)}
                            onChange={(next) => updateStyle("titleFontSize", next)}
                          />
                        </div>
                      ) : null}
                      {supportsBodyTypography ? (
                        <div className="w-full">
                          <label className={labelClass}>{tr(isNativeUi ? "サブテキストサイズ" : "サブテキスト")}</label>
                          <StyleStepSlider
                            ariaLabel={tr("サブテキストサイズ")}
                            options={FONT_SIZE_BODY_CHOICES}
                            value={normalizeBodyFontSizeChoice(style.bodyFontSize)}
                            onChange={(next) => updateStyle("bodyFontSize", next)}
                          />
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                  {supportsTitleFontWeight || supportsBodyFontWeight ? (
                    <div className={isNativeUi ? "grid grid-cols-2 gap-2" : "space-y-3"}>
                      {supportsTitleFontWeight ? (
                        <div className="w-full">
                          <label className={labelClass}>{tr(isNativeUi ? "タイトルウェイト" : "タイトル")}</label>
                          <StyleStepSlider
                            ariaLabel={tr("タイトルウェイト")}
                            options={FONT_WEIGHT_TITLE_CHOICES}
                            value={normalizeFontWeightChoice(style.titleFontWeight)}
                            onChange={(next) => updateStyle("titleFontWeight", next)}
                            showAllLabels
                          />
                        </div>
                      ) : null}
                      {supportsBodyFontWeight ? (
                        <div className="w-full">
                          <label className={labelClass}>{tr(isNativeUi ? "サブテキストウェイト" : "サブテキスト")}</label>
                          <StyleStepSlider
                            ariaLabel={tr("サブテキストウェイト")}
                            options={FONT_WEIGHT_BODY_CHOICES}
                            value={normalizeBodyFontWeightChoice(style.bodyFontWeight)}
                            onChange={(next) => updateStyle("bodyFontWeight", next)}
                            showAllLabels
                          />
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                  {supportsTextAlign || supportsLineHeight ? (
                    <div className={isNativeUi ? "space-y-2" : "space-y-3"}>
                      {supportsTextAlign ? (
                        <div className="w-full">
                          <label className={labelClass}>{tr("寄せ")}</label>
                          <StyleChoiceBar
                            ariaLabel={tr("寄せ")}
                            options={TEXT_ALIGN_CHOICES}
                            value={normalizeTextAlignChoice(
                              (style.textAlign as string) ||
                                (card.type === "sectionTitle" ? content.align : undefined),
                            )}
                            onChange={(next) =>
                              updateStyle("textAlign", next === "center" ? "center" : "left")
                            }
                          />
                        </div>
                      ) : null}
                      {supportsLineHeight ? (
                        <div className="w-full">
                          <label className={labelClass}>{tr("行間")}</label>
                          <StyleChoiceBar
                            ariaLabel={tr("行間")}
                            options={LINE_HEIGHT_CHOICES}
                            value={normalizeLineHeightChoice(style.lineHeight)}
                            onChange={(next) => updateStyle("lineHeight", next || undefined)}
                          />
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                  </div>
                ) : null}
              </>
            )}
          </SettingsSection>
        </div>
      </div>
    </div>
  );
}

/** @deprecated Use CardSettings instead. */
export const SettingsPanel = CardSettings;
