import { DEFAULT_PHONE } from "./default-phone";
/**
 * Facility-wide / page-level guest shell (bottom tabs or hamburger).
 * Stored on hotels.guest_shell or pages.guest_shell jsonb.
 */

import {
  SUPPORTED_LOCALES,
  contentSourceLocale,
  getLocalizedContent,
  normalizeLocale,
  readEditorText,
  writeEditorSource,
  type LocalizedContent,
  type LocalizedString,
  type SupportedLocale,
} from "@/lib/localized-content";

/** Nav link types. `"locale"` is legacy-only (stripped on parse/resolve; language lives in header). */
export type GuestShellTabType = "home" | "phone" | "page" | "locale";

/** Optional visual override for bottom-tab icons (defaults follow `type`). */
export type GuestShellTabIcon =
  | "home"
  | "search"
  | "heart"
  | "menu"
  | "phone"
  | "page"
  | "locale"
  | "wifi"
  | "map"
  | "luggage"
  | "bed"
  | "key"
  | "clock"
  | "coffee"
  | "ticket"
  | "camera"
  | "parking"
  | "laundry"
  | "train";

/** Icons users can pick in the guest-nav editor (excludes legacy `locale`). */
export const GUEST_SHELL_TAB_ICON_CHOICES: Array<{
  value: Exclude<GuestShellTabIcon, "locale">;
  label: string;
}> = [
  { value: "home", label: "ホーム" },
  { value: "phone", label: "電話" },
  { value: "page", label: "FAQ" },
  { value: "map", label: "地図" },
  { value: "luggage", label: "荷物" },
  { value: "wifi", label: "Wi-Fi" },
  { value: "search", label: "検索" },
  { value: "heart", label: "ハート" },
  { value: "menu", label: "メニュー" },
  { value: "bed", label: "客室" },
  { value: "key", label: "鍵" },
  { value: "clock", label: "時間" },
  { value: "coffee", label: "カフェ" },
  { value: "ticket", label: "チケット" },
  { value: "camera", label: "カメラ" },
  { value: "parking", label: "駐車場" },
  { value: "laundry", label: "ランドリー" },
  { value: "train", label: "電車" },
];

/** Exclusive chrome: off | bottom tabs | hamburger menu. */
export type GuestShellNavStyle = "off" | "tabs" | "hamburger";

export type GuestShellTab = {
  id: string;
  type: GuestShellTabType;
  /** Plain string (legacy) or { ja, en, zh, ko } for Business multilingual. */
  label: LocalizedString;
  /**
   * Japanese source that `label.en/zh/ko` were translated from.
   * When this differs from the current Japanese label, those translations are stale.
   */
  labelTranslatedFrom?: string | null;
  enabled: boolean;
  /** Target page slug for home / page tabs */
  pageSlug?: string | null;
  /** Phone number for phone tabs (digits / + / - / spaces) */
  phone?: string | null;
  /** Optional icon override (e.g. search / heart / menu for hospitality demos). */
  icon?: GuestShellTabIcon | null;
};

export type GuestShellConfig = {
  /**
   * Legacy flag kept for older JSON / audit logs.
   * Prefer `navStyle`. Synced on parse: true when navStyle !== "off".
   */
  enabled: boolean;
  /** Exclusive display mode for guest chrome. */
  navStyle: GuestShellNavStyle;
  tabs: GuestShellTab[];
};

const DEFAULT_LABELS: Record<GuestShellTabType, LocalizedContent> = {
  home: { ja: "ホーム", en: "Home", "zh-TW": "首頁", zh: "首页", ko: "홈" },
  phone: { ja: "フロント", en: "Front desk", "zh-TW": "櫃檯", zh: "前台", ko: "프론트" },
  page: { ja: "FAQ", en: "FAQ", "zh-TW": "FAQ", zh: "FAQ", ko: "FAQ" },
  locale: { ja: "Language", en: "Language", "zh-TW": "Language", zh: "Language", ko: "Language" },
};

/** Label seeded by "add link" before the user renames it. */
const NEW_LINK_LABEL: LocalizedContent = { ja: "新規", en: "New", "zh-TW": "新", zh: "新", ko: "신규" };

/**
 * Built-in footer copy. If Japanese was edited but en/zh/ko still match one of
 * these sets, the translation belongs to the old default — not the current label.
 */
const CANNED_GUEST_SHELL_LABELS: LocalizedContent[] = [
  DEFAULT_LABELS.home,
  DEFAULT_LABELS.phone,
  DEFAULT_LABELS.page,
  DEFAULT_LABELS.locale,
  NEW_LINK_LABEL,
  { ja: "連絡", en: "Contact", "zh-TW": "聯絡", zh: "联系", ko: "연락" },
  { ja: "電話", en: "Call", "zh-TW": "電話", zh: "电话", ko: "전화" },
  { ja: "ホスト", en: "Host", "zh-TW": "房東", zh: "房东", ko: "호스트" },
  { ja: "日程", en: "Schedule", "zh-TW": "日程", zh: "日程", ko: "일정" },
  { ja: "案内", en: "Guide", "zh-TW": "指南", zh: "指南", ko: "안내" },
  { ja: "リンク", en: "Links", "zh-TW": "連結", zh: "链接", ko: "링크" },
  { ja: "メニュー", en: "Menu", "zh-TW": "菜單", zh: "菜单", ko: "메뉴" },
  { ja: "アクセス", en: "Access", "zh-TW": "交通", zh: "交通", ko: "오시는 길" },
];

export const DEFAULT_GUEST_SHELL_PHONE = DEFAULT_PHONE;

const LEGACY_DEFAULT_GUEST_SHELL_PHONES = new Set(["01234567890"]);

/** Empty or legacy dummy numbers resolve to the current default. */
export function resolveGuestShellPhone(phone: string | null | undefined): string {
  const trimmed = typeof phone === "string" ? phone.trim() : "";
  if (!trimmed || LEGACY_DEFAULT_GUEST_SHELL_PHONES.has(trimmed)) {
    return DEFAULT_GUEST_SHELL_PHONE;
  }
  return trimmed.slice(0, 40);
}

export const DEFAULT_GUEST_SHELL_TABS: GuestShellTab[] = [
  { id: "home", type: "home", label: { ...DEFAULT_LABELS.home }, enabled: true, pageSlug: null },
  { id: "front", type: "phone", label: { ...DEFAULT_LABELS.phone }, enabled: true, phone: DEFAULT_GUEST_SHELL_PHONE },
  { id: "faq", type: "page", label: { ...DEFAULT_LABELS.page }, enabled: true, pageSlug: null },
];

/** Run once in Supabase SQL Editor if guest_shell column is missing. */
export const GUEST_SHELL_MIGRATION_SQL = `alter table public.hotels
add column if not exists guest_shell jsonb not null default '{}'::jsonb;`;

export function createDefaultGuestShellConfig(): GuestShellConfig {
  return {
    enabled: false,
    navStyle: "off",
    tabs: DEFAULT_GUEST_SHELL_TABS.map((tab) => ({
      ...tab,
      label:
        typeof tab.label === "object" && tab.label
          ? { ...tab.label }
          : tab.label,
    })),
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function normalizeTabType(value: unknown): GuestShellTabType | null {
  if (value === "home" || value === "phone" || value === "page" || value === "locale") return value;
  return null;
}

const GUEST_SHELL_TAB_ICON_SET = new Set<string>([
  "home",
  "search",
  "heart",
  "menu",
  "phone",
  "page",
  "locale",
  "wifi",
  "map",
  "luggage",
  "bed",
  "key",
  "clock",
  "coffee",
  "ticket",
  "camera",
  "parking",
  "laundry",
  "train",
]);

function normalizeTabIcon(value: unknown): GuestShellTabIcon | null {
  if (typeof value !== "string") return null;
  if (!GUEST_SHELL_TAB_ICON_SET.has(value)) return null;
  return value as GuestShellTabIcon;
}

function normalizeNavStyle(value: unknown, enabledLegacy: boolean): GuestShellNavStyle {
  if (value === "off" || value === "tabs" || value === "hamburger") return value;
  // Legacy: only `enabled` existed → treat as bottom tabs when on.
  return enabledLegacy ? "tabs" : "off";
}

/** Canonical nav style (always prefer this over raw `enabled`). */
export function getGuestShellNavStyle(config: GuestShellConfig): GuestShellNavStyle {
  return normalizeNavStyle(config.navStyle, config.enabled === true);
}

export function withGuestShellNavStyle(
  config: GuestShellConfig,
  navStyle: GuestShellNavStyle,
): GuestShellConfig {
  return {
    ...config,
    navStyle,
    enabled: navStyle !== "off",
  };
}

function defaultLabelForType(type: GuestShellTabType): LocalizedContent {
  return { ...DEFAULT_LABELS[type] };
}

/** Parse label: string (legacy) or localized object. */
export function normalizeGuestShellLabel(
  raw: unknown,
  type: GuestShellTabType,
): LocalizedString {
  if (typeof raw === "string" && raw.trim()) {
    const ja = raw.trim().slice(0, 20);
    const defaults = DEFAULT_LABELS[type];
    // If it matches the default Japanese label, upgrade to full i18n defaults.
    if (ja === defaults.ja) return { ...defaults };
    return ja;
  }
  const obj = asRecord(raw);
  if (!obj) return defaultLabelForType(type);

  const pick = (key: keyof LocalizedContent): string | undefined => {
    const v = obj[key];
    return typeof v === "string" && v.trim() ? v.trim().slice(0, 20) : undefined;
  };
  const ja = pick("ja");
  const en = pick("en");
  const zh = pick("zh");
  const tw = pick("zh-TW");
  const ko = pick("ko");
  if (!ja && !en && !zh && !tw && !ko) return defaultLabelForType(type);

  const localized: LocalizedContent = {};
  if (ja) localized.ja = ja;
  if (en) localized.en = en;
  if (zh) localized.zh = zh;
  if (tw) localized["zh-TW"] = tw;
  if (ko) localized.ko = ko;

  // Upgrade bare default JA-only to full defaults when other langs missing.
  if (ja && ja === DEFAULT_LABELS[type].ja && !en && !zh && !tw && !ko) {
    return { ...DEFAULT_LABELS[type] };
  }
  return localized;
}

function cannedLabelMatchingLocales(label: LocalizedString): LocalizedContent | null {
  if (!label || typeof label !== "object") return null;
  const en = typeof label.en === "string" ? label.en.trim() : "";
  const zh = typeof label.zh === "string" ? label.zh.trim() : "";
  const ko = typeof label.ko === "string" ? label.ko.trim() : "";
  if (!en || !zh || !ko) return null;
  return (
    CANNED_GUEST_SHELL_LABELS.find((canned) => en === canned.en && zh === canned.zh && ko === canned.ko) ??
    null
  );
}

/**
 * True when en/zh/ko are still the stock ホーム / フロント / FAQ / 新規 translations
 * (or were produced for an older Japanese string) and must not be shown.
 */
export function guestShellLocaleTextIsStale(
  label: LocalizedString,
  translatedFrom?: string | null,
): boolean {
  const source = guestShellLabelSource(label);
  if (!source.text || typeof label !== "object" || !label) return false;
  const from = typeof translatedFrom === "string" ? translatedFrom.trim() : "";
  if (from) return from !== source.text;
  const canned = cannedLabelMatchingLocales(label);
  return Boolean(canned && canned.ja !== source.text);
}

export function getGuestShellTabLabel(
  tab: Pick<GuestShellTab, "label" | "type" | "labelTranslatedFrom">,
  locale: SupportedLocale | string,
): string {
  const preferred = normalizeLocale(String(locale));
  if (
    preferred &&
    guestShellLocaleTextIsStale(tab.label, tab.labelTranslatedFrom)
  ) {
    const source = guestShellLabelSource(tab.label);
    if (source.text) return source.text;
  }
  const text = getLocalizedContent(tab.label, locale);
  if (text) return text;
  return getLocalizedContent(DEFAULT_LABELS[tab.type], locale) || DEFAULT_LABELS[tab.type].ja || "";
}

/**
 * Recommended page-link presets for the remaining guest-nav slots
 * (beyond the default ホーム / フロント / FAQ).
 * Web keeps the fuller wording; App chrome uses the shorter `appLabel`.
 */
export const GUEST_SHELL_PAGE_PRESETS = [
  {
    id: "access-map",
    icon: "map" as const satisfies GuestShellTabIcon,
    label: {
      ja: "アクセス・地図",
      en: "Access / Map",
      "zh-TW": "交通・地圖", zh: "交通・地图",
      ko: "오시는 길",
    },
    appLabel: {
      ja: "地図",
      en: "Map",
      "zh-TW": "地圖", zh: "地图",
      ko: "지도",
    },
  },
  {
    id: "checkout-luggage",
    icon: "luggage" as const satisfies GuestShellTabIcon,
    label: {
      ja: "チェックアウト・荷物預かり",
      en: "Checkout / Luggage",
      "zh-TW": "退房・行李寄存", zh: "退房・行李寄存",
      ko: "체크아웃·짐",
    },
    appLabel: {
      ja: "荷物",
      en: "Luggage",
      "zh-TW": "行李", zh: "行李",
      ko: "짐",
    },
  },
] as const;

export type GuestShellPagePresetId = (typeof GUEST_SHELL_PAGE_PRESETS)[number]["id"];

function guestShellLabelMatchesPreset(
  text: string,
  preset: (typeof GUEST_SHELL_PAGE_PRESETS)[number],
): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  return (
    trimmed === preset.label.ja ||
    trimmed === preset.label.en ||
    trimmed === preset.label.zh ||
    trimmed === preset.label.ko ||
    trimmed === preset.appLabel.ja ||
    trimmed === preset.appLabel.en ||
    trimmed === preset.appLabel.zh ||
    trimmed === preset.appLabel.ko
  );
}

/** Resolve which glyph to show for a tab (explicit icon, else preset / type default). */
export function resolveGuestShellTabIcon(
  tab: Pick<GuestShellTab, "type" | "icon" | "label">,
): GuestShellTabIcon {
  if (tab.icon) return tab.icon;
  const ja = getLocalizedContent(tab.label, "ja");
  const en = getLocalizedContent(tab.label, "en");
  for (const preset of GUEST_SHELL_PAGE_PRESETS) {
    if (guestShellLabelMatchesPreset(ja, preset) || guestShellLabelMatchesPreset(en, preset)) {
      return preset.icon;
    }
  }
  return tab.type === "locale" ? "locale" : tab.type;
}

/**
 * Guest chrome label. On App, known long presets shorten to tab-friendly copy.
 * Custom labels are never remapped (saved wording wins).
 */
export function getGuestShellTabLabelForDisplay(
  tab: Pick<GuestShellTab, "label" | "type">,
  locale: SupportedLocale | string,
  options?: { clientApp?: boolean },
): string {
  const label = getGuestShellTabLabel(tab, locale);
  if (!options?.clientApp) return label;
  for (const preset of GUEST_SHELL_PAGE_PRESETS) {
    if (!guestShellLabelMatchesPreset(label, preset)) continue;
    if (locale === "en") return preset.appLabel.en;
    if (locale === "zh-TW") return preset.appLabel["zh-TW"];
  if (locale === "zh") return preset.appLabel.zh;
    if (locale === "ko") return preset.appLabel.ko;
    return preset.appLabel.ja;
  }
  return label;
}

/** Japanese display value for editor inputs. */
export function getGuestShellLabelJa(label: LocalizedString): string {
  return getLocalizedContent(label, "ja");
}

export function guestShellLabelSource(label: LocalizedString): { text: string; source: SupportedLocale } {
  if (typeof label === "string") return { text: label.trim().slice(0, 20), source: "ja" };
  const source = contentSourceLocale(label);
  return { text: readEditorText(label, source).trim().slice(0, 20), source };
}

export function getGuestShellLabelForEditor(label: LocalizedString, locale: SupportedLocale): string {
  return readEditorText(label, locale);
}

/**
 * Write the editor-language label.
 * Changing the text drops the other languages so they are translated again from the new source.
 */
export function writeGuestShellLabel(
  prev: LocalizedString | undefined,
  text: string,
  locale: SupportedLocale,
): LocalizedString {
  return writeEditorSource(prev, text.trim().slice(0, 20), locale);
}

/** @deprecated Use writeGuestShellLabel with the editor language. */
export function writeGuestShellLabelJa(
  prev: LocalizedString | undefined,
  ja: string,
): LocalizedString {
  return writeGuestShellLabel(prev, ja, "ja");
}

/** True when Business should fill the locales other than the editor source. */
export function guestShellLabelNeedsTranslation(
  label: LocalizedString,
  translatedFrom?: string | null,
): boolean {
  const source = guestShellLabelSource(label);
  if (source.text.length < 2) return false;
  if (typeof label === "string") return true;
  if (guestShellLocaleTextIsStale(label, translatedFrom)) return true;
  return (["ja", "en", "zh", "ko", "zh-TW"] as const).some((locale) => {
    if (locale === source.source) return false;
    const value = label[locale];
    return typeof value !== "string" || value.trim().length === 0;
  });
}

/** Apply translations onto a footer tab, keeping the editor source text. */
export function withGuestShellLabelTranslation(
  tab: GuestShellTab,
  translated: { ja: string; en: string; zh: string; "zh-TW": string; ko: string },
): GuestShellTab {
  const source = guestShellLabelSource(tab.label);
  if (!source.text) return tab;
  const next = {
    ja: translated.ja.trim().slice(0, 20),
    en: translated.en.trim().slice(0, 20),
    "zh-TW": translated["zh-TW"].trim().slice(0, 20),
    zh: translated.zh.trim().slice(0, 20),
    ko: translated.ko.trim().slice(0, 20),
    source: source.source,
  };
  if (tab.label && typeof tab.label === "object" && !guestShellLocaleTextIsStale(tab.label, tab.labelTranslatedFrom)) {
    for (const locale of SUPPORTED_LOCALES) {
      const existing = tab.label[locale];
      if (existing?.trim()) next[locale] = existing;
    }
  }
  next[source.source] = source.text;
  return {
    ...tab,
    label: next,
    labelTranslatedFrom: source.text,
  };
}

function normalizeTab(raw: unknown, index: number): GuestShellTab | null {
  const obj = asRecord(raw);
  if (!obj) return null;
  const type = normalizeTabType(obj.type);
  if (!type) return null;
  const id =
    typeof obj.id === "string" && obj.id.trim()
      ? obj.id.trim()
      : `${type}-${index}`;
  const label = normalizeGuestShellLabel(obj.label, type);
  const enabled = obj.enabled !== false;
  const pageSlug =
    typeof obj.pageSlug === "string" && obj.pageSlug.trim()
      ? obj.pageSlug.trim()
      : null;
  const phone =
    type === "phone"
      ? resolveGuestShellPhone(typeof obj.phone === "string" ? obj.phone : null)
      : typeof obj.phone === "string" && obj.phone.trim()
        ? obj.phone.trim().slice(0, 40)
        : null;
  const icon = normalizeTabIcon(obj.icon);
  const labelTranslatedFrom =
    typeof obj.labelTranslatedFrom === "string" && obj.labelTranslatedFrom.trim()
      ? obj.labelTranslatedFrom.trim().slice(0, 20)
      : null;
  return { id, type, label, enabled, pageSlug, phone, icon, labelTranslatedFrom };
}

/** Parse DB jsonb into a safe config. Missing/invalid → defaults (disabled). */
export function parseGuestShellConfig(raw: unknown): GuestShellConfig {
  const defaults = createDefaultGuestShellConfig();
  const obj = asRecord(raw);
  if (!obj) return defaults;

  const enabledLegacy = obj.enabled === true;
  const navStyle = normalizeNavStyle(obj.navStyle, enabledLegacy);
  const enabled = navStyle !== "off";

  const rawTabs = Array.isArray(obj.tabs) ? obj.tabs : null;
  if (!rawTabs || rawTabs.length === 0) {
    return { enabled, navStyle, tabs: defaults.tabs };
  }

  const tabs = rawTabs
    .map((tab, index) => normalizeTab(tab, index))
    .filter((tab): tab is GuestShellTab => Boolean(tab))
    // Language switching is header-only; drop legacy footer/hamburger locale tabs.
    .filter((tab) => tab.type !== "locale")
    .slice(0, 5);

  if (tabs.length === 0) {
    return { enabled, navStyle, tabs: defaults.tabs };
  }

  return { enabled, navStyle, tabs };
}

/**
 * The nav item for the page being viewed.
 * A home link with no destination is the shell home, not every page.
 */
export function isGuestShellTabCurrent(
  tab: GuestShellTab,
  currentSlug: string,
  tabs: GuestShellTab[],
): boolean {
  if (tab.type === "phone" || tab.type === "locale") return false;
  const current = currentSlug.trim();
  const slug = tab.pageSlug?.trim() ?? "";
  if (slug) return slug === current;
  if (tab.type !== "home" || !current) return false;
  const anotherPointsHere = tabs.some((other) => {
    if (other.id === tab.id) return false;
    if (other.type !== "home" && other.type !== "page") return false;
    return (other.pageSlug?.trim() ?? "") === current;
  });
  return !anotherPointsHere;
}

/** Tabs visible on guest UI when nav chrome is on (enabled tabs only). */
export function resolveVisibleGuestShellTabs(
  config: GuestShellConfig,
  opts?: {
    businessFeaturesEnabled?: boolean;
    /** Max enabled items to show (Free caps link count). */
    maxVisibleTabs?: number;
  },
): GuestShellTab[] {
  if (getGuestShellNavStyle(config) === "off") return [];

  // Locale tabs are never shown in nav (language is header Language + sheet).
  let tabs = config.tabs.filter((tab) => tab.enabled && tab.type !== "locale");
  // businessFeaturesEnabled kept for callers; locale nav no longer depends on it.
  void opts?.businessFeaturesEnabled;

  const cap = opts?.maxVisibleTabs;
  if (typeof cap === "number" && Number.isFinite(cap) && cap >= 0) {
    tabs = tabs.slice(0, Math.floor(cap));
  }
  return tabs;
}

/**
 * Clamp config before save so Free cannot store more enabled links than allowed.
 * Legacy locale tabs are stripped (language lives in the guest header).
 */
export function clampGuestShellConfigForPlan(
  config: GuestShellConfig,
  opts: { businessFeaturesEnabled: boolean; maxEnabledTabs: number },
): GuestShellConfig {
  const navStyle = getGuestShellNavStyle(config);
  if (navStyle === "off") {
    return { ...config, navStyle: "off", enabled: false };
  }

  void opts.businessFeaturesEnabled;
  let remaining = Math.max(0, opts.maxEnabledTabs);
  const tabs = config.tabs
    .filter((tab) => tab.type !== "locale")
    .map((tab) => {
      if (!tab.enabled) return tab;
      if (remaining <= 0) return { ...tab, enabled: false };
      remaining -= 1;
      return tab;
    });

  return {
    ...config,
    navStyle,
    enabled: true,
    tabs,
  };
}

export function toTelHref(phone: string): string | null {
  const trimmed = phone.trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/[^\d+]/g, "");
  if (digits.replace(/\D/g, "").length < 3) return null;
  return `tel:${digits}`;
}

export function buildGuestPagePath(
  slug: string,
  opts?: { preview?: boolean; clientApp?: boolean; lang?: string | null; returnEditor?: string | null },
): string {
  const params = new URLSearchParams();
  if (opts?.preview) params.set("preview", "1");
  if (opts?.clientApp) params.set("client", "app");
  if (opts?.lang) params.set("lang", opts.lang);
  if (opts?.returnEditor) params.set("returnEditor", opts.returnEditor);
  const qs = params.toString();
  return qs ? `/v/${encodeURIComponent(slug)}?${qs}` : `/v/${encodeURIComponent(slug)}`;
}
