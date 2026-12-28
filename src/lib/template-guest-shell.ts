import {
  createDefaultGuestShellConfig,
  DEFAULT_GUEST_SHELL_PHONE,
  withGuestShellNavStyle,
  type GuestShellConfig,
  type GuestShellNavStyle,
  type GuestShellTab,
  type GuestShellTabIcon,
} from "@/lib/guest-shell";
import type { LocalizedContent } from "@/lib/localized-content";

/**
 * Per-template guest chrome for marketplace preview + page create.
 * Target mix ≈ tabs 60% / hamburger 25% / off 15%.
 */
export const TEMPLATE_GUEST_NAV_BY_SLUG: Record<string, GuestShellNavStyle> = {
  // ── hotel (20): tabs 12 · hamburger 5 · off 3 ───────────────────────────
  "case-business-hotel": "tabs",
  "hotel-guest-guide": "tabs",
  "hotel-stay-flow": "tabs",
  "hotel-plan-pricing": "hamburger",
  "hotel-long-stay": "tabs",
  "case-onsen-ryokan": "tabs",
  "hotel-ryokan-omotenashi": "tabs",
  "hotel-ryokan-onsen-etiquette": "hamburger",
  "case-resort-stay": "tabs",
  "hotel-live-crowd": "tabs",
  "hotel-restaurant-menu": "hamburger",
  "hotel-resort-gallery": "off",
  "hotel-spa-wellness": "hamburger",
  "hotel-family-stay": "tabs",
  "hotel-core-hub": "tabs",
  "hotel-area-sightseeing": "off",
  "hotel-airbnb-self-checkin": "tabs",
  "hotel-airbnb-house-guide": "off",
  "hotel-inbound-multilingual": "hamburger",
  "hotel-inbound-arrival-support": "tabs",

  // ── btoc (24): tabs 14 · hamburger 6 · off 4 ─────────────────────────────
  "travel-itinerary": "tabs",
  "travel-weekend": "tabs",
  "travel-group": "tabs",
  "oshi-live-set": "tabs",
  "oshi-fan-meet": "tabs",
  "oshi-link-hub": "hamburger",
  "personal-date-plan": "hamburger",
  "personal-link-collection": "off",
  "personal-event-guide": "tabs",
  "food-kitchen-car-today": "tabs",
  "food-truck-weekly": "tabs",
  "food-festival-stall": "tabs",
  "food-preorder-pickup": "hamburger",
  "food-cafe-popup": "off",
  "lightbiz-salon": "tabs",
  "lightbiz-fitness-studio": "tabs",
  "lightbiz-classroom": "tabs",
  "lightbiz-popup-shop": "hamburger",
  "lightbiz-office-visit": "hamburger",
  "lightbiz-freelance-portfolio": "off",
  "travel-camp-outdoor": "tabs",
  "personal-wedding-party": "hamburger",
  "personal-housewarming": "off",
  "oshi-offline-meetup": "tabs",
};

const NAV_STYLE_LABELS: Record<GuestShellNavStyle, string> = {
  tabs: "下タブナビ",
  hamburger: "ハンバーガー",
  off: "メニューなし",
};

const NAV_STYLE_HINTS: Record<GuestShellNavStyle, string> = {
  tabs: "画面下に常時表示。よく使う導線向け",
  hamburger: "右上から開く。コンテンツを広く見せたいとき向け",
  off: "ナビなし。1ページ完結の案内向け",
};

type TemplateGuestNavFamily =
  | "hotel"
  | "airbnb"
  | "travel"
  | "oshi"
  | "personal"
  | "food"
  | "lightbiz";

const HOME_LABEL: LocalizedContent = {
  ja: "ホーム",
  en: "Home",
  "zh-TW": "首頁",
  zh: "首页",
  ko: "홈",
};

/** Extra canned footer labels used by non-hotel templates. */
export const TEMPLATE_GUEST_SHELL_CANNED_LABELS: LocalizedContent[] = [
  { ja: "連絡", en: "Contact", "zh-TW": "聯絡", zh: "联系", ko: "연락" },
  { ja: "電話", en: "Call", "zh-TW": "電話", zh: "电话", ko: "전화" },
  { ja: "ホスト", en: "Host", "zh-TW": "房東", zh: "房东", ko: "호스트" },
  { ja: "日程", en: "Schedule", "zh-TW": "日程", zh: "日程", ko: "일정" },
  { ja: "案内", en: "Guide", "zh-TW": "指南", zh: "指南", ko: "안내" },
  { ja: "リンク", en: "Links", "zh-TW": "連結", zh: "链接", ko: "링크" },
  { ja: "メニュー", en: "Menu", "zh-TW": "菜單", zh: "菜单", ko: "메뉴" },
  { ja: "アクセス", en: "Access", "zh-TW": "交通", zh: "交通", ko: "오시는 길" },
];

function canned(ja: string): LocalizedContent {
  return TEMPLATE_GUEST_SHELL_CANNED_LABELS.find((item) => item.ja === ja) ?? HOME_LABEL;
}

function tab(
  id: string,
  type: GuestShellTab["type"],
  label: LocalizedContent,
  extras?: { icon?: GuestShellTabIcon; phone?: string | null },
): GuestShellTab {
  return {
    id,
    type,
    label: { ...label },
    enabled: true,
    pageSlug: null,
    phone: type === "phone" ? extras?.phone ?? DEFAULT_GUEST_SHELL_PHONE : null,
    icon: extras?.icon ?? (type === "locale" ? "locale" : type),
  };
}

function familyFromSlug(slug: string | null | undefined): TemplateGuestNavFamily {
  if (!slug) return "hotel";
  if (slug.includes("airbnb")) return "airbnb";
  if (slug.startsWith("travel-")) return "travel";
  if (slug.startsWith("oshi-")) return "oshi";
  if (slug.startsWith("personal-")) return "personal";
  if (slug.startsWith("food-")) return "food";
  if (slug.startsWith("lightbiz-")) return "lightbiz";
  if (slug.startsWith("hotel-") || slug.startsWith("case-")) return "hotel";
  return "personal";
}

function tabsForFamily(family: TemplateGuestNavFamily): GuestShellTab[] {
  if (family === "hotel") {
    return createDefaultGuestShellConfig().tabs.map((item) => ({
      ...item,
      label: typeof item.label === "object" && item.label ? { ...item.label } : item.label,
    }));
  }
  if (family === "airbnb") {
    return [
      tab("home", "home", HOME_LABEL, { icon: "home" }),
      tab("host", "phone", canned("ホスト"), { icon: "phone" }),
      tab("guide", "page", canned("案内"), { icon: "key" }),
    ];
  }
  if (family === "travel") {
    return [
      tab("home", "home", HOME_LABEL, { icon: "home" }),
      tab("contact", "phone", canned("連絡"), { icon: "phone" }),
      tab("schedule", "page", canned("日程"), { icon: "clock" }),
    ];
  }
  if (family === "oshi") {
    return [
      tab("home", "home", HOME_LABEL, { icon: "home" }),
      tab("contact", "phone", canned("連絡"), { icon: "phone" }),
      tab("guide", "page", canned("案内"), { icon: "ticket" }),
    ];
  }
  if (family === "food") {
    return [
      tab("home", "home", HOME_LABEL, { icon: "home" }),
      tab("call", "phone", canned("電話"), { icon: "phone" }),
      tab("menu", "page", canned("メニュー"), { icon: "menu" }),
    ];
  }
  if (family === "lightbiz") {
    return [
      tab("home", "home", HOME_LABEL, { icon: "home" }),
      tab("call", "phone", canned("電話"), { icon: "phone" }),
      tab("access", "page", canned("アクセス"), { icon: "map" }),
    ];
  }
  return [
    tab("home", "home", HOME_LABEL, { icon: "home" }),
    tab("contact", "phone", canned("連絡"), { icon: "phone" }),
    tab("links", "page", canned("リンク"), { icon: "search" }),
  ];
}

export function getTemplateGuestNavStyle(slug: string | null | undefined): GuestShellNavStyle {
  if (!slug) return "tabs";
  return TEMPLATE_GUEST_NAV_BY_SLUG[slug] ?? "tabs";
}

/** Preview / apply config. Footer labels follow the template family; nav style may be off. */
export function resolveTemplateGuestShellConfig(
  slug: string | null | undefined,
): GuestShellConfig {
  const navStyle = getTemplateGuestNavStyle(slug);
  const tabs = tabsForFamily(familyFromSlug(slug));
  return withGuestShellNavStyle(
    {
      enabled: navStyle !== "off",
      navStyle,
      tabs,
    },
    navStyle,
  );
}

export function getTemplateGuestNavLabel(navStyle: GuestShellNavStyle): string {
  return NAV_STYLE_LABELS[navStyle];
}

export function getTemplateGuestNavHint(navStyle: GuestShellNavStyle): string {
  return NAV_STYLE_HINTS[navStyle];
}
