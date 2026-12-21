import { BRAND_ACCENT, BRAND_ACCENT_STRONG } from "@/lib/brand-accent";

/** LP /lp/business accent — matches --color-ds-accent in globals.css */
export const LP_HOTEL_ACCENT = BRAND_ACCENT;
export const LP_HOTEL_ACCENT_STRONG = BRAND_ACCENT_STRONG;

/** Primary CTA — same treatment as LpSaasHeader */
export const LP_HOTEL_CTA_CLASS =
  "lp-action !border-ds-accent/30 !bg-ds-accent !text-white hover:!bg-ds-accent-strong hover:!shadow-[0_2px_8px_rgba(5,150,105,0.22)]";

/** Shared chrome for the marketing header (LP and blog). */
export const LP_HEADER_BAR_CLASS =
  "sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md transition-shadow duration-300 motion-safe:hover:shadow-sm";

// Align the wordmark with the 72rem blog container and keep the globe at the viewport edge.
export const LP_HEADER_ROW_CLASS =
  "flex h-14 w-full items-center gap-2 px-4 sm:gap-3 sm:pr-6 sm:pl-[calc(1.5rem+max(0px,50%-36rem))]";

export const LP_HEADER_BRAND_CLASS =
  "shrink-0 text-lg font-semibold tracking-tight text-slate-900 transition-colors duration-200 motion-safe:hover:text-emerald-800";

export const LP_HEADER_NAV_LINK_CLASS =
  "site-nav-link inline-flex min-h-[44px] items-center rounded-lg px-2 py-2 text-sm font-semibold text-slate-600 transition-colors duration-200 " +
  "hover:text-emerald-800 " +
  "sm:px-3";

export const LP_HEADER_CTA_CLASS =
  "lp-action min-h-[44px] !border-ds-accent/30 !bg-ds-accent hover:!bg-ds-accent-strong hover:!shadow-[0_2px_8px_rgba(5,150,105,0.22)]";

export const LP_HEADER_CTA_DESKTOP_CLASS = `${LP_HEADER_CTA_CLASS} px-3 sm:px-4`;

export const LP_HOTEL_CTA_LG_CLASS = `${LP_HOTEL_CTA_CLASS} min-h-[52px] px-8 !text-base`;

/** Hero / dark-surface accent type — same green family as the Infomii “ii”. */
export const LP_HOTEL_GRADIENT_TEXT_CLASS =
  "bg-gradient-to-r from-emerald-200 via-emerald-300 to-emerald-400 bg-clip-text text-transparent";

export const LP_HOTEL_GLOW_RGBA = "rgba(5, 150, 105, 0.28)";
export const LP_HOTEL_RING_RGBA = "rgba(5, 150, 105, 0.12)";
