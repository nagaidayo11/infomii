import type { CSSProperties, ReactNode, SVGProps } from "react";

export type LineIconName =
  | "wifi"
  | "breakfast"
  | "utensils"
  | "checkout"
  | "clock"
  | "restaurant"
  | "spa"
  | "bath"
  | "parking"
  | "car"
  | "map"
  | "map-pin"
  | "nearby"
  | "notice"
  | "bell"
  | "emergency"
  | "phone"
  | "laundry"
  | "washing-machine"
  | "taxi"
  | "train"
  | "bus"
  | "credit-card"
  | "key"
  | "toothbrush"
  | "hanger"
  | "broom"
  | "microwave"
  | "package"
  | "bed"
  | "ticket"
  | "info"
  | "link"
  | "language"
  | "coffee"
  | "shopping-bag"
  | "camera"
  | "gift"
  | "baby"
  | "shield"
  | "check"
  | "quote"
  | "checklist"
  | "steps"
  | "compare"
  | "kpi";

const EMOJI_RE = /[\p{Extended_Pictographic}\p{Emoji_Presentation}]/u;

/** 旧データの絵文字のみ（読み取り専用。新規は LineIcon トークンのみ） */
const LEGACY_EMOJI_TO_TOKEN: Record<string, LineIconName> = {
  "📶": "wifi",
  "🍳": "breakfast",
  "🕐": "checkout",
  "🍽️": "restaurant",
  "♨️": "spa",
  "🅿️": "parking",
  "📍": "map",
  "🗺️": "nearby",
  "📢": "notice",
  "🚨": "emergency",
  "🧺": "laundry",
  "🚕": "taxi",
  "ℹ️": "info",
  "📌": "link",
};

const ICON_ALIASES: Record<string, LineIconName> = {
  wifi: "wifi",
  "wi-fi": "wifi",
  internet: "wifi",
  breakfast: "breakfast",
  utensils: "breakfast",
  morning: "breakfast",
  checkout: "checkout",
  clock: "clock",
  "check-out": "checkout",
  restaurant: "restaurant",
  dining: "restaurant",
  spa: "spa",
  bath: "bath",
  onsen: "spa",
  parking: "parking",
  car: "car",
  map: "map",
  "map-pin": "map-pin",
  nearby: "nearby",
  location: "nearby",
  notice: "notice",
  bell: "bell",
  alert: "notice",
  emergency: "emergency",
  phone: "phone",
  laundry: "laundry",
  // Same glyph as laundry — keep one canonical token in the editor picker.
  "washing-machine": "laundry",
  taxi: "taxi",
  train: "train",
  bus: "bus",
  "credit-card": "credit-card",
  key: "key",
  toothbrush: "toothbrush",
  hanger: "hanger",
  broom: "broom",
  microwave: "microwave",
  package: "package",
  bed: "bed",
  ticket: "ticket",
  info: "info",
  link: "link",
  language: "language",
  coffee: "coffee",
  "shopping-bag": "shopping-bag",
  shopping: "shopping-bag",
  camera: "camera",
  gift: "gift",
  baby: "baby",
  shield: "shield",
  check: "check",
  quote: "quote",
  checklist: "checklist",
  steps: "steps",
  compare: "compare",
  kpi: "kpi",
  "周辺": "nearby",
  "地図": "map",
  "緊急": "emergency",
  "ランドリー": "laundry",
  "朝食": "breakfast",
  "タクシー": "taxi",
};

export function normalizeIconToken(raw: unknown, fallback: LineIconName = "info"): LineIconName {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  const legacyEmoji = LEGACY_EMOJI_TO_TOKEN[trimmed];
  if (legacyEmoji) return legacyEmoji;
  let key = trimmed.toLowerCase();
  if (key.startsWith("svg:")) key = key.slice(4);
  const mapped = ICON_ALIASES[key];
  if (mapped) return mapped;
  if (EMOJI_RE.test(trimmed)) return fallback;
  return fallback;
}

type LineIconProps = {
  name: LineIconName;
  className?: string;
  style?: CSSProperties;
};

function IconShell({
  className,
  style,
  children,
}: {
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const props: SVGProps<SVGSVGElement> = {
    className,
    style,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    focusable: false,
  };
  return <svg {...props}>{children}</svg>;
}

/**
 * Hospitality line icons. Geometry follows Lucide (ISC) on a shared 24×24 grid
 * so the picker reads as one set. Breakfast is knife and fork; the sun glyph is gone.
 */
export function LineIcon({ name, className = "h-5 w-5", style }: LineIconProps) {
  switch (name) {
    case "wifi":
      return (
        <IconShell className={className} style={style}>
          <path d="M12 20h.01" />
          <path d="M2 8.82a15 15 0 0 1 20 0" />
          <path d="M5 12.859a10 10 0 0 1 14 0" />
          <path d="M8.5 16.429a5 5 0 0 1 7 0" />
        </IconShell>
      );
    case "breakfast":
    case "utensils":
      return (
        <IconShell className={className} style={style}>
          <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
          <path d="M7 2v20" />
          <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
        </IconShell>
      );
    case "restaurant":
      return (
        <IconShell className={className} style={style}>
          <path d="M3 20a1 1 0 0 1-1-1v-1a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1Z" />
          <path d="M20 16a8 8 0 1 0-16 0" />
          <path d="M12 4v4" />
          <path d="M10 4h4" />
        </IconShell>
      );
    case "checkout":
      return (
        <IconShell className={className} style={style}>
          <path d="m16 17 5-5-5-5" />
          <path d="M21 12H9" />
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        </IconShell>
      );
    case "clock":
      return (
        <IconShell className={className} style={style}>
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v6l4 2" />
        </IconShell>
      );
    case "spa":
      return (
        <IconShell className={className} style={style}>
          <path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
          <path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
          <path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
        </IconShell>
      );
    case "bath":
      return (
        <IconShell className={className} style={style}>
          <path d="M10 4 8 6" />
          <path d="M17 19v2" />
          <path d="M2 12h20" />
          <path d="M7 19v2" />
          <path d="M9 5 7.621 3.621A2.121 2.121 0 0 0 4 5v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" />
        </IconShell>
      );
    case "parking":
      return (
        <IconShell className={className} style={style}>
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <path d="M9 17V7h4a3 3 0 0 1 0 6H9" />
        </IconShell>
      );
    case "car":
      return (
        <IconShell className={className} style={style}>
          <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
          <circle cx="7" cy="17" r="2" />
          <path d="M9 17h6" />
          <circle cx="17" cy="17" r="2" />
        </IconShell>
      );
    case "taxi":
      return (
        <IconShell className={className} style={style}>
          <path d="M10 2h4" />
          <path d="m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8" />
          <path d="M7 14h.01" />
          <path d="M17 14h.01" />
          <rect width="18" height="8" x="3" y="10" rx="2" />
          <path d="M5 18v2" />
          <path d="M19 18v2" />
        </IconShell>
      );
    case "map":
      return (
        <IconShell className={className} style={style}>
          <path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z" />
          <path d="M15 5.764v15" />
          <path d="M9 3.236v15" />
        </IconShell>
      );
    case "map-pin":
      return (
        <IconShell className={className} style={style}>
          <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
          <circle cx="12" cy="10" r="3" />
        </IconShell>
      );
    case "nearby":
      return (
        <IconShell className={className} style={style}>
          <circle cx="12" cy="12" r="10" />
          <path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z" />
        </IconShell>
      );
    case "notice":
      return (
        <IconShell className={className} style={style}>
          <path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
          <path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14" />
          <path d="M8 6v8" />
        </IconShell>
      );
    case "bell":
      return (
        <IconShell className={className} style={style}>
          <path d="M10.268 21a2 2 0 0 0 3.464 0" />
          <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
        </IconShell>
      );
    case "emergency":
      return (
        <IconShell className={className} style={style}>
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </IconShell>
      );
    case "phone":
      return (
        <IconShell className={className} style={style}>
          <path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384" />
        </IconShell>
      );
    case "laundry":
    case "washing-machine":
      return (
        <IconShell className={className} style={style}>
          <path d="M3 6h3" />
          <path d="M17 6h.01" />
          <rect width="18" height="20" x="3" y="2" rx="2" />
          <circle cx="12" cy="13" r="5" />
          <path d="M12 18a2.5 2.5 0 0 0 0-5 2.5 2.5 0 0 1 0-5" />
        </IconShell>
      );
    case "train":
      return (
        <IconShell className={className} style={style}>
          <path d="M8 3.1V7a4 4 0 0 0 8 0V3.1" />
          <path d="m9 15-1-1" />
          <path d="m15 15 1-1" />
          <path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z" />
          <path d="m8 19-2 3" />
          <path d="m16 19 2 3" />
        </IconShell>
      );
    case "bus":
      return (
        <IconShell className={className} style={style}>
          <path d="M4 6 2 7" />
          <path d="M10 6h4" />
          <path d="m22 7-2-1" />
          <rect width="16" height="16" x="4" y="3" rx="2" />
          <path d="M4 11h16" />
          <path d="M8 15h.01" />
          <path d="M16 15h.01" />
          <path d="M6 19v2" />
          <path d="M18 21v-2" />
        </IconShell>
      );
    case "credit-card":
      return (
        <IconShell className={className} style={style}>
          <rect width="20" height="14" x="2" y="5" rx="2" />
          <path d="M2 10h20" />
        </IconShell>
      );
    case "key":
      return (
        <IconShell className={className} style={style}>
          <path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" />
          <circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />
        </IconShell>
      );
    case "toothbrush":
      return (
        <IconShell className={className} style={style}>
          <rect x="6.5" y="2" width="11" height="4.5" rx="1.5" />
          <path d="M12 6.5v15" />
        </IconShell>
      );
    case "hanger":
      return (
        <IconShell className={className} style={style}>
          <path d="M12 8c0-3.2 3.4-3.4 3.4-1" />
          <path d="m12 8-8 8" />
          <path d="m12 8 8 8" />
          <path d="M4 16h16" />
        </IconShell>
      );
    case "broom":
      return (
        <IconShell className={className} style={style}>
          <path d="M12 2v6" />
          <path d="M4 8h16" />
          <path d="M6.5 8v8" />
          <path d="M9.5 8v9.5" />
          <path d="M12.5 8v8" />
          <path d="M15.5 8v9.5" />
          <path d="M18.5 8v8" />
        </IconShell>
      );
    case "microwave":
      return (
        <IconShell className={className} style={style}>
          <rect width="20" height="15" x="2" y="4" rx="2" />
          <rect width="8" height="7" x="6" y="8" rx="1" />
          <path d="M18 8v7" />
          <path d="M6 19v2" />
          <path d="M18 19v2" />
        </IconShell>
      );
    case "package":
      return (
        <IconShell className={className} style={style}>
          <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />
          <path d="M12 22V12" />
          <path d="m3.29 7 8.71 5 8.71-5" />
          <path d="m7.5 4.27 9 5.15" />
        </IconShell>
      );
    case "bed":
      return (
        <IconShell className={className} style={style}>
          <path d="M2 4v16" />
          <path d="M2 8h18a2 2 0 0 1 2 2v10" />
          <path d="M2 17h20" />
          <path d="M6 8v9" />
        </IconShell>
      );
    case "ticket":
      return (
        <IconShell className={className} style={style}>
          <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
          <path d="M13 5v2" />
          <path d="M13 17v2" />
          <path d="M13 11v2" />
        </IconShell>
      );
    case "link":
      return (
        <IconShell className={className} style={style}>
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </IconShell>
      );
    case "language":
      return (
        <IconShell className={className} style={style}>
          <circle cx="12" cy="12" r="10" />
          <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
          <path d="M2 12h20" />
        </IconShell>
      );
    case "coffee":
      return (
        <IconShell className={className} style={style}>
          <path d="M10 2v2" />
          <path d="M14 2v2" />
          <path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" />
          <path d="M6 2v2" />
        </IconShell>
      );
    case "shopping-bag":
      return (
        <IconShell className={className} style={style}>
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
          <path d="M3 6h18" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </IconShell>
      );
    case "camera":
      return (
        <IconShell className={className} style={style}>
          <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
          <circle cx="12" cy="13" r="3" />
        </IconShell>
      );
    case "gift":
      return (
        <IconShell className={className} style={style}>
          <rect x="3" y="8" width="18" height="4" rx="1" />
          <path d="M12 8v13" />
          <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
          <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
        </IconShell>
      );
    case "baby":
      return (
        <IconShell className={className} style={style}>
          <path d="M9 12h.01" />
          <path d="M15 12h.01" />
          <path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5" />
          <path d="M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1" />
        </IconShell>
      );
    case "shield":
      return (
        <IconShell className={className} style={style}>
          <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
          <path d="m9 12 2 2 4-4" />
        </IconShell>
      );
    case "check":
      return (
        <IconShell className={className} style={style}>
          <circle cx="12" cy="12" r="10" />
          <path d="m9 12 2 2 4-4" />
        </IconShell>
      );
    case "quote":
      return (
        <IconShell className={className} style={style}>
          <path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" />
          <path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" />
        </IconShell>
      );
    case "checklist":
      return (
        <IconShell className={className} style={style}>
          <path d="M13 5h8" />
          <path d="M13 12h8" />
          <path d="M13 19h8" />
          <path d="m3 7 2 2 4-4" />
          <path d="m3 12 2 2 4-4" />
          <path d="m3 17 2 2 4-4" />
        </IconShell>
      );
    case "steps":
      return (
        <IconShell className={className} style={style}>
          <circle cx="6" cy="6" r="2" />
          <circle cx="18" cy="12" r="2" />
          <circle cx="6" cy="18" r="2" />
          <path d="M8 7 16 11" />
          <path d="M16 13 8 17" />
        </IconShell>
      );
    case "compare":
      return (
        <IconShell className={className} style={style}>
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <path d="M12 3v18" />
        </IconShell>
      );
    case "kpi":
      return (
        <IconShell className={className} style={style}>
          <path d="M3 3v16a2 2 0 0 0 2 2h16" />
          <path d="M18 17V9" />
          <path d="M13 17V5" />
          <path d="M8 17v-3" />
        </IconShell>
      );
    case "info":
    default:
      return (
        <IconShell className={className} style={style}>
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </IconShell>
      );
  }
}
