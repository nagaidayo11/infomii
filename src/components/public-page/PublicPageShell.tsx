"use client";

import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { useCallback } from "react";
import {
  GUEST_CARD_STACK_CLASS,
  GUEST_CARD_STACK_FLUSH_CLASS,
} from "@/lib/editor/card-width-mode";
import { GUEST_PAGE_MAX_CONTENT_WIDTH_PX } from "@/lib/guest-page-layout";
import { interceptGuestAnchorHardNavigation } from "@/lib/guest-hard-navigation";
import type { PageBackgroundStyle, PageHeaderTitleStyle } from "@/lib/storage";
import { GuestHeaderTitle, headerTitleStyle } from "@/components/guest/GuestHeaderTitle";
import { PhoneDeviceFrame } from "@/components/ui/PhoneDeviceFrame";
import { useClientShell } from "@/components/app-shell/useClientShell";

type PublicPageShellProps = {
  /** Page or facility name — shown in header so guests quickly understand where they are */
  title: string;
  /** Optional circular brand mark next to title */
  brandLogoSrc?: string | null;
  /** Optional back link (e.g. when coming from hub) */
  backButton?: ReactNode;
  /** Primary + secondary content. Use large touch-friendly cards inside. */
  children: ReactNode;
  /** Optional contact/CTA section at bottom */
  contactActions?: ReactNode;
  /** Facility-wide bottom tab chrome (Core Guide–style) */
  bottomChrome?: ReactNode;
  /** Optional actions rendered on the same row as title (e.g. language toggle) */
  headerActions?: ReactNode;
  /** Font and size for the page name in the header. */
  headerTitleStyle?: PageHeaderTitleStyle | null;
  /** Embed mode: no outer padding, no header chrome */
  isEmbed?: boolean;
  /**
   * How embed chrome nests in a host phone frame.
   * - card: rounded inset (default, e.g. demo panels)
   * - device: flush square screen for CSS/device shells (avoids double radius / notch clash)
   */
  embedFit?: "card" | "device";
  /** Page background style configured in editor */
  pageBackground?: PageBackgroundStyle | null;
  /** Same-origin links use full page loads (required for app WebView / preview). */
  hardNavigation?: boolean;
  /** Flush main content (edge-to-edge hero/list hospitality home). */
  contentInset?: "default" | "flush";
};

export function PageHeader({
  title,
  brandLogoSrc,
  backButton,
  headerActions,
  headerTitleStyle: headerTitleFont,
  className = "px-4 py-3",
  style,
  embedded = false,
  isNativeUi = false,
}: {
  title: string;
  brandLogoSrc?: string | null;
  backButton?: ReactNode;
  headerActions?: ReactNode;
  headerTitleStyle?: PageHeaderTitleStyle | null;
  className?: string;
  style?: CSSProperties;
  embedded?: boolean;
  isNativeUi?: boolean;
}) {
  if (!backButton && !title.trim() && !headerActions) return null;

  const headerChromeClass = isNativeUi
    ? "border-b border-[var(--app-border)] bg-[color-mix(in_srgb,var(--app-surface)_92%,transparent)] backdrop-blur-sm"
    : "border-b border-slate-200/80 bg-white/95 backdrop-blur-sm";

  return (
    <header
      className={`app-page-enter relative z-[90] shrink-0 overflow-visible safe-area-inset-top ${headerChromeClass} ${className}`}
      style={style}
      data-guest-header
    >
      <div
        className="mx-auto flex w-full flex-col gap-2.5"
        style={{ maxWidth: GUEST_PAGE_MAX_CONTENT_WIDTH_PX }}
      >
        {(backButton || title.trim() || headerActions) && (
          <div className="flex items-center justify-between gap-2">
            {backButton ? <div className="shrink-0 self-center empty:hidden">{backButton}</div> : null}
            {title.trim() ? (
              brandLogoSrc ? (
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={brandLogoSrc}
                    alt=""
                    className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-slate-200/80"
                  />
                  <GuestHeaderTitle
                    as={embedded ? "div" : "h1"}
                    title={title}
                    style={headerTitleStyle(headerTitleFont ?? undefined)}
                    className={isNativeUi ? "text-[var(--app-text)]" : "text-slate-900"}
                  />
                </div>
              ) : (
                <GuestHeaderTitle
                  as={embedded ? "div" : "h1"}
                  title={title}
                  style={headerTitleStyle(headerTitleFont ?? undefined)}
                  className={isNativeUi ? "text-[var(--app-text)]" : "text-slate-900"}
                />
              )
            ) : (
              <div className="min-w-0 flex-1" />
            )}
            {headerActions ? <div className="flex shrink-0 items-center justify-end">{headerActions}</div> : null}
          </div>
        )}
      </div>
    </header>
  );
}

function PageContent({
  title,
  brandLogoSrc,
  backButton,
  children,
  contactActions,
  bottomChrome,
  headerActions,
  headerTitleStyle: headerTitleFont,
  headerClassName,
  headerStyle,
  contentClassName,
  guestGutter,
  contentInset,
  embedded = false,
  isNativeUi = false,
}: Omit<PublicPageShellProps, "isEmbed" | "pageBackground" | "hardNavigation"> & {
  headerClassName?: string;
  headerStyle?: CSSProperties;
  contentClassName?: string;
  guestGutter?: string;
  embedded?: boolean;
  isNativeUi?: boolean;
}) {
  const Content = embedded ? "div" : "main";
  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <PageHeader
        embedded={embedded}
        title={title}
        brandLogoSrc={brandLogoSrc}
        backButton={backButton}
        headerActions={headerActions}
        headerTitleStyle={headerTitleFont}
        className={headerClassName}
        style={headerStyle}
        isNativeUi={isNativeUi}
      />
      <Content
        className="guest-page guest-content-gutter guest-page-main template-preview-scroll min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
        data-guest-gutter={guestGutter}
        data-guest-content-inset={contentInset}
        style={
          guestGutter != null
            ? ({
                ["--guest-gutter" as string]: guestGutter === "0" ? "0px" : `${guestGutter}rem`,
              } as CSSProperties)
            : undefined
        }
      >
        <div
          className={"app-stagger mx-auto w-full " + (contentClassName ?? GUEST_CARD_STACK_CLASS)}
          style={{ maxWidth: GUEST_PAGE_MAX_CONTENT_WIDTH_PX }}
        >
          {children}
        </div>
      </Content>
      {contactActions ? (
        <footer className="app-page-enter shrink-0 border-t border-slate-200/80 bg-white px-4 py-5" style={{ animationDelay: "180ms" }}>
          <div className="mx-auto w-full" style={{ maxWidth: GUEST_PAGE_MAX_CONTENT_WIDTH_PX }}>
            {contactActions}
          </div>
        </footer>
      ) : null}
      {bottomChrome ? (
        <div className="guest-bottom-chrome shrink-0 z-30 bg-white">
          {bottomChrome}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Public page layout for guests (QR / shared link).
 * Mobile: full-bleed. Desktop: phone chassis filling most of the viewport height.
 */
export function PublicPageShell({
  title,
  brandLogoSrc = null,
  backButton,
  children,
  contactActions,
  bottomChrome,
  headerActions,
  headerTitleStyle: headerTitleFont = null,
  isEmbed = false,
  embedFit = "card",
  pageBackground = null,
  hardNavigation = true,
  contentInset = "default",
}: PublicPageShellProps) {
  const { isNativeUi } = useClientShell();
  const onGuestLinkCapture = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (!hardNavigation) return;
      interceptGuestAnchorHardNavigation(event.nativeEvent);
    },
    [hardNavigation],
  );

  const pageBackgroundStyle =
    pageBackground?.mode === "gradient"
      ? `linear-gradient(${pageBackground.angle}deg, ${pageBackground.from}, ${pageBackground.to})`
      : pageBackground?.color ?? "#ffffff";
  const flush = contentInset === "flush";
  const deviceEmbed = isEmbed && embedFit === "device";
  const mainPadStyle: CSSProperties | undefined = flush
    ? undefined
    : deviceEmbed
      ? ({
          ["--guest-main-pad-y-top" as string]: "0.5rem",
          ["--guest-main-pad-y-bottom" as string]: "1.25rem",
        } as CSSProperties)
      : undefined;
  const guestGutter = flush ? "0" : deviceEmbed ? "0.75" : isEmbed ? "0.875" : undefined;
  const contentClassName = flush ? GUEST_CARD_STACK_FLUSH_CLASS : GUEST_CARD_STACK_CLASS;
  const headerClassName = deviceEmbed
    ? "px-3 pb-2"
    : isEmbed
      ? "px-3.5 pb-2.5 pt-3"
      : "px-4 py-3";

  if (isEmbed) {
    return (
      <div
        className={
          deviceEmbed
            ? "guest-page relative flex h-full min-h-0 flex-col overflow-hidden bg-white"
            : "guest-page relative h-[100dvh] overflow-hidden rounded-[1.5rem] bg-white pt-3"
        }
        style={{ background: pageBackgroundStyle, ...mainPadStyle }}
        data-guest-page-shell
        onClickCapture={onGuestLinkCapture}
      >
        <div className="relative z-[1] flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <PageContent
            embedded
            title={title}
            brandLogoSrc={brandLogoSrc}
            backButton={backButton}
            contactActions={contactActions}
            bottomChrome={bottomChrome}
            headerActions={headerActions}
            headerTitleStyle={headerTitleFont}
            headerClassName={headerClassName}
            headerStyle={deviceEmbed ? { paddingTop: "2.75rem" } : undefined}
            contentClassName={contentClassName}
            guestGutter={guestGutter}
            contentInset={contentInset}
            isNativeUi={isNativeUi}
          >
            {children}
          </PageContent>
        </div>
      </div>
    );
  }

  const inner = (
    <div className="relative z-[1] flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <PageContent
        title={title}
        brandLogoSrc={brandLogoSrc}
        backButton={backButton}
        contactActions={contactActions}
        bottomChrome={bottomChrome}
        headerActions={headerActions}
        headerTitleStyle={headerTitleFont}
        headerClassName={headerClassName}
        contentClassName={contentClassName}
        guestGutter={guestGutter}
        contentInset={contentInset}
        isNativeUi={isNativeUi}
      >
        {children}
      </PageContent>
    </div>
  );

  return (
    <div
      className="guest-page flex h-[100dvh] max-h-[100dvh] flex-col overflow-hidden bg-[#e8eef4] md:bg-slate-300"
      data-guest-page-root
    >
      {/* Mobile: full-bleed, no chassis */}
      <div
        className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-white md:hidden"
        data-guest-page-shell
        style={{ background: pageBackgroundStyle }}
        onClickCapture={onGuestLinkCapture}
      >
        {inner}
      </div>

      {/* Desktop: fixed 400 screen width, with top/bottom inset */}
      <div className="hidden h-full min-h-0 w-full flex-1 md:flex">
        <PhoneDeviceFrame
          width={350}
          fillHeight
          verticalInset={28}
          manageScroll={false}
          className="h-full w-full"
          screenStyle={{ background: pageBackgroundStyle }}
        >
          <div
            className="relative flex h-full min-h-0 flex-col overflow-hidden"
            data-guest-page-shell
            onClickCapture={onGuestLinkCapture}
          >
            {inner}
          </div>
        </PhoneDeviceFrame>
      </div>
    </div>
  );
}
