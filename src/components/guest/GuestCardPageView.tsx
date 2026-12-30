"use client";

import type { FormEvent, MouseEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import type { EditorCard } from "@/components/editor/types";
import { GuestChecklistPageContext } from "@/components/cards/ChecklistCard";
import { CardRenderer } from "@/components/cards/CardRenderer";
import { LocaleProvider } from "@/components/locale-context";
import { PublicPageShell } from "@/components/public-page/PublicPageShell";
import { GuestBottomTabBar } from "@/components/guest/GuestBottomTabBar";
import { GuestHeaderBackButton } from "@/components/guest/GuestHeaderBackButton";
import { GuestHamburgerMenu } from "@/components/guest/GuestHamburgerMenu";
import { GuestLanguageToggle } from "@/components/guest/GuestLanguageToggle";
import { GuestShareButton } from "@/components/guest/GuestShareButton";
import { ClientShellContext } from "@/components/app-shell/ClientShellProvider";
import { useClientShell } from "@/components/app-shell/useClientShell";
import { normalizeLocale, type SupportedLocale } from "@/lib/localized-content";
import {
  getGuestShellNavStyle,
  resolveVisibleGuestShellTabs,
  type GuestShellConfig,
  type GuestShellTab,
} from "@/lib/guest-shell";
import {
  GUEST_CARD_STACK_CLASS,
  GUEST_CARD_STACK_FLUSH_CLASS,
} from "@/lib/editor/card-width-mode";
import type { PageBackgroundStyle, PageHeaderTitleStyle } from "@/lib/storage";

type GuestCardPageViewProps = {
  title: string;
  localizedTitles?: Partial<Record<SupportedLocale, string>>;
  cards: EditorCard[];
  initialLocale: SupportedLocale;
  /** `?lang=xx` 指定時はブラウザ言語で上書きしない */
  localeLocked?: boolean;
  /** LP iframe などの埋め込み表示 */
  isEmbed?: boolean;
  /** Flush nesting for CSS phone shells (avoids double border-radius). */
  embedFit?: "card" | "device";
  pageBackground?: PageBackgroundStyle | null;
  headerTitleStyle?: PageHeaderTitleStyle | null;
  unpublishedPreview?: boolean;
  /** 言語トグル押下時の軽い案内ポップ（LPデモ用） */
  localeToggleHint?: string | null;
  /** true のとき言語トグルで実際の表示言語は変更しない（デモ用） */
  disableLocaleSwitch?: boolean;
  /** false のとき言語トグル自体を表示しない */
  showLocaleToggle?: boolean;
  /**
   * @deprecated Language is always the header Language + dropdown control.
   * Kept for call-site compatibility; ignored.
   */
  localeToggleVariant?: "pills" | "language";
  /** Circular brand mark in page header */
  brandLogoSrc?: string | null;
  /** true のとき Business 動的機能を有効化 */
  businessFeaturesEnabled?: boolean;
  /** Free: fewer links. Omit = no extra cap beyond config. */
  guestNavMaxVisible?: number;
  /** Optional back button (for child pages). Ignored when `parentHref` is set. */
  backButton?: ReactNode;
  /** Parent guest page. Renders the header-left back control on child pages only. */
  parentHref?: string | null;
  /** true のときリンク・ボタンなどの操作を無効化（LP埋め込みプレビュー用） */
  disableInteractions?: boolean;
  /** Facility-wide guest nav config */
  guestShell?: GuestShellConfig | null;
  /** Current page slug (for active tab + navigation) */
  currentSlug?: string;
  /** Preview mode for guest links */
  preview?: boolean;
  onPreviewTab?: (tab: GuestShellTab) => void;
  /** App WebView client */
  clientApp?: boolean;
  /** Edge-to-edge hero/list (hospitality home). */
  contentInset?: "default" | "flush";
};

/**
 * Public view of a card-based page. Detects visitor language and falls back to English.
 */
export function GuestCardPageView({
  title,
  localizedTitles,
  cards,
  initialLocale,
  localeLocked = false,
  isEmbed = false,
  embedFit = "card",
  pageBackground = null,
  headerTitleStyle = null,
  localeToggleHint = null,
  disableLocaleSwitch = false,
  showLocaleToggle = true,
  brandLogoSrc = null,
  businessFeaturesEnabled = false,
  guestNavMaxVisible,
  backButton,
  parentHref = null,
  disableInteractions = false,
  unpublishedPreview = false,
  guestShell = null,
  currentSlug = "",
  preview = false,
  onPreviewTab,
  clientApp = false,
  contentInset = "default",
}: GuestCardPageViewProps) {
  const clientShell = useClientShell();
  const { isNativeUi } = clientShell;
  const [locale, setLocale] = useState<SupportedLocale>(initialLocale);
  const [hintVisible, setHintVisible] = useState(false);
  const [hintNonce, setHintNonce] = useState(0);

  const navStyle = guestShell ? getGuestShellNavStyle(guestShell) : "off";
  const shellTabs = useMemo(
    () =>
      guestShell
        ? resolveVisibleGuestShellTabs(guestShell, {
            businessFeaturesEnabled,
            maxVisibleTabs: guestNavMaxVisible,
          })
        : [],
    [guestShell, businessFeaturesEnabled, guestNavMaxVisible],
  );

  useEffect(() => {
    if (localeLocked || typeof navigator === "undefined") return;
    const normalized = normalizeLocale(navigator.language);
    if (!normalized) return;
    const timer = window.setTimeout(() => {
      setLocale((current) => (current === normalized ? current : normalized));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [localeLocked]);

  const triggerLocaleHint = () => {
    if (localeToggleHint?.trim()) {
      setHintNonce((prev) => prev + 1);
      setHintVisible(true);
    }
  };

  const onLocaleChange = (next: SupportedLocale) => {
    if (!disableLocaleSwitch) setLocale(next);
    triggerLocaleHint();
  };

  const localeToggleActions = showLocaleToggle ? (
    <GuestLanguageToggle locale={locale} onLocaleChange={onLocaleChange} onHint={triggerLocaleHint} />
  ) : null;

  const hamburgerMenu =
    !disableInteractions &&
    navStyle === "hamburger" &&
    shellTabs.length > 0 &&
    currentSlug ? (
      <GuestHamburgerMenu
        tabs={shellTabs}
        currentSlug={currentSlug}
        locale={locale}
        preview={preview}
        clientApp={clientApp}
        previewMode={!!onPreviewTab}
        onPreviewTab={onPreviewTab}
        contained
      />
    ) : null;

  const shareAction = isNativeUi ? (
    <GuestShareButton title={localizedTitles?.[locale] ?? title} disabled={disableInteractions} />
  ) : null;

  const headerActions =
    localeToggleActions || hamburgerMenu || shareAction ? (
      <div className="flex flex-nowrap items-center justify-end gap-2">
        {shareAction}
        {localeToggleActions}
        {hamburgerMenu}
      </div>
    ) : null;

  const stopInteractiveAction = (event: MouseEvent<HTMLDivElement> | FormEvent<HTMLDivElement>) => {
    if (!disableInteractions) return;
    const target = event.target as HTMLElement | null;
    if (!target) return;
    const actionable = target.closest("a, button, input, select, textarea, [role='button'], form");
    if (!actionable) return;
    // Allow locale chrome in the header even when page interactions are locked.
    if (target.closest("[data-guest-header]")) return;
    event.preventDefault();
    event.stopPropagation();
  };

  const showBottomTabs = navStyle === "tabs" && shellTabs.length > 0;
  const bottomChrome = showBottomTabs ? (
    <GuestBottomTabBar
      tabs={shellTabs}
      currentSlug={currentSlug || shellTabs.find((t) => t.type === "home")?.pageSlug || ""}
      locale={locale}
      preview={preview}
      clientApp={clientApp}
      onPreviewTab={onPreviewTab}
      previewMode={isEmbed || disableInteractions}
    />
  ) : null;

  return (
    <LocaleProvider value={locale}>
      <PublicPageShell
        title={localizedTitles?.[locale] ?? title}
        brandLogoSrc={brandLogoSrc}
        backButton={parentHref ? <GuestHeaderBackButton href={parentHref} /> : backButton}
        pageBackground={pageBackground}
        headerActions={headerActions}
        headerTitleStyle={headerTitleStyle}
        bottomChrome={bottomChrome}
        isEmbed={isEmbed}
        embedFit={embedFit}
        hardNavigation={!disableInteractions}
        contentInset={contentInset}
      >
        {hintVisible && localeToggleHint && (
          <div
            key={hintNonce}
            onAnimationEnd={() => setHintVisible(false)}
            className={
              "toast-slide-in-out rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs leading-relaxed text-teal-900 " +
              (contentInset === "flush" ? "mx-3.5 mt-3" : "card-content-inset")
            }
            style={{ animationDuration: "2s" }}
          >
            {localeToggleHint}
          </div>
        )}
        <div
          className={contentInset === "flush" ? GUEST_CARD_STACK_FLUSH_CLASS : GUEST_CARD_STACK_CLASS}
          onClickCapture={stopInteractiveAction}
          onSubmitCapture={stopInteractiveAction}
          aria-disabled={disableInteractions || undefined}
        >
          <ClientShellContext.Provider value={{ ...clientShell, isNativeUi: false }}>
            <GuestChecklistPageContext.Provider value={!preview && !unpublishedPreview && !disableInteractions && !isEmbed && currentSlug ? currentSlug : null}>
              <CardRenderer cards={cards} businessFeaturesEnabled={businessFeaturesEnabled} />
            </GuestChecklistPageContext.Provider>
          </ClientShellContext.Provider>
        </div>
      </PublicPageShell>
    </LocaleProvider>
  );
}
