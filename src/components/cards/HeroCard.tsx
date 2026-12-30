"use client";

import type { CSSProperties, ReactNode } from "react";
import { BRAND_ACCENT } from "@/lib/brand-accent";
import type { EditorCard } from "@/components/editor/types";
import { EditorCoverImage } from "@/components/editor/EditorCoverImage";
import { getTitleFontSizeStyle, getBodyFontSizeStyle } from "@/components/editor/types";
import { InlineEditable } from "@/components/editor/InlineEditable";
import { ImageUpload, ReplaceCardPhoto } from "@/components/editor/ImageUpload";
import { imageFramingClassName, imageFramingStyle, readImageFraming } from "@/lib/image-framing";
import { editorInnerRadiusClassName } from "@/components/editor/inner-radius";
import { useEditor2Store } from "@/components/editor/store";
import { useClientShell } from "@/components/app-shell/useClientShell";
import { useCardInlineEdit } from "./card-inline-edit";
import { getLocalizedContent, type LocalizedString } from "@/lib/localized-content";
import { readCardWidthMode, GUEST_HERO_FLUSH_TOP_CLASS } from "@/lib/editor/card-width-mode";
import { heroDefaultTextColors, readHeroLayout } from "@/lib/editor/hero-layout";
import { optionalText } from "@/lib/optional-text";
import { useGuestPageHref } from "@/lib/use-guest-page-href";
import { resolveCardNavigationHref } from "@/lib/editor/card-navigation";

type HeroCardProps = { card: EditorCard; isSelected?: boolean; locale?: string };

export function HeroCard({ card, locale = "ja" }: HeroCardProps) {
  const { editable, onActivate } = useCardInlineEdit(card.id);
  const { isNativeUi, isAppShell } = useClientShell();
  const resolveGuestHref = useGuestPageHref();
  const updateCard = useEditor2Store((s) => s.updateCard);
  const c = card.content as Record<string, unknown> | undefined;
  const linkHref = resolveCardNavigationHref(c, editable, resolveGuestHref);
  const title = getLocalizedContent(c?.title as LocalizedString | undefined, locale);
  const image = (c?.image as string) ?? "";
  const framing = readImageFraming(c);
  const framingStyle = imageFramingStyle(framing);
  const framingClass = imageFramingClassName(framing);
  const subtitle = optionalText(getLocalizedContent(c?.subtitle as LocalizedString | undefined, locale));
  const overlayAlign = c?.overlayAlign === "center" ? "center" : "bottom";
  const layout = readHeroLayout(c?.layout);
  const colors = heroDefaultTextColors(layout);
  const savedTitleColor = card.style?.titleColor;
  const savedBodyColor = card.style?.textColor;
  const titleColor = (typeof savedTitleColor === "string" && savedTitleColor.trim()) || colors.title;
  const bodyColor = (typeof savedBodyColor === "string" && savedBodyColor.trim()) || colors.body;
  const accent =
    typeof c?.accentColor === "string" && c.accentColor.trim() ? c.accentColor.trim() : BRAND_ACCENT;
  const fullBleed = readCardWidthMode(c, "full") === "full";
  const squareCorners = c?.cornerStyle === "square" || fullBleed;
  // Inset keeps all four corners rounded. Flush-top only for full-bleed / square style.
  const radiusClass = squareCorners
    ? `rounded-none ${GUEST_HERO_FLUSH_TOP_CLASS}`
    : editorInnerRadiusClassName;
  const labels =
    locale === "ko"
      ? { titlePlaceholder: "제목", subtitlePlaceholder: "부제" }
      : locale === "zh-TW" ? { titlePlaceholder: "標題", subtitlePlaceholder: "副標題" } : locale === "zh"
        ? { titlePlaceholder: "标题", subtitlePlaceholder: "副标题" }
        : locale === "en"
          ? { titlePlaceholder: "Title", subtitlePlaceholder: "Subtitle" }
          : { titlePlaceholder: "タイトル", subtitlePlaceholder: "サブタイトル" };

  const update = (key: string, value: string) => {
    updateCard(card.id, { content: { ...c, [key]: value } });
  };

  const mediaAspect =
    layout === "overlay" && overlayAlign === "center"
      ? "aspect-[16/10] min-h-[168px]"
      : "aspect-[2/1] min-h-[140px]";
  const withLink = (content: ReactNode) =>
    linkHref ? <a href={linkHref} className="block">{content}</a> : content;

  const media = (
    <div
      className={
        "relative w-full overflow-hidden " +
        (squareCorners
          ? `rounded-none ${GUEST_HERO_FLUSH_TOP_CLASS} `
          : `${editorInnerRadiusClassName} `) +
        (isNativeUi ? "bg-[var(--app-surface-muted)] " : "bg-slate-800 ") +
        mediaAspect
      }
    >
      {editable && isAppShell && image && <ReplaceCardPhoto cardId={card.id} field="image" />}
      {image ? (
        <EditorCoverImage
          src={image}
          alt={title || ""}
          priority
          sizes="420px"
          className={framingClass}
          style={framingStyle}
        />
      ) : (
        <ImageUpload
          onUploaded={(url) => update("image", url)}
          className="relative z-0 h-full min-h-[140px] w-full"
        />
      )}
      {layout === "overlay" ? (
        <div
          className={
            "pointer-events-none absolute inset-0 z-10 " +
            (overlayAlign === "center"
              ? isNativeUi
                ? "bg-gradient-to-b from-black/40 via-black/28 to-black/50"
                : "bg-gradient-to-b from-black/35 via-black/25 to-black/45"
              : isNativeUi
                ? "bg-gradient-to-t from-black/65 via-black/25 to-transparent"
                : "bg-gradient-to-t from-black/60 to-transparent")
          }
        />
      ) : null}
    </div>
  );

  const titleField = (className: string, style?: CSSProperties) =>
    editable || title ? (
      <h2 data-block-title="" className={className} style={{ ...style, color: titleColor }}>
        <InlineEditable
          value={title}
          onSave={(v) => update("title", v)}
          editable={editable}
          onActivate={onActivate}
            placeholder={labels.titlePlaceholder}
          required={editable}
        />
      </h2>
    ) : null;

  const subtitleField = (className: string, style?: CSSProperties) =>
    subtitle ? (
      <p className={className} style={{ ...style, color: bodyColor }}>
        <InlineEditable
          value={subtitle}
          onSave={(v) => update("subtitle", v)}
          editable={editable}
          onActivate={onActivate}
            placeholder={labels.subtitlePlaceholder}
        />
      </p>
    ) : null;

  if (layout === "stack") {
    return withLink(
      <section className={`pres-hero pres-hero--stack overflow-hidden ${radiusClass}`}>
        {media}
        <div className="pres-hero__copy-below">
          {titleField("pres-hero__title", getTitleFontSizeStyle())}
          {subtitleField("pres-hero__subtitle", getBodyFontSizeStyle())}
        </div>
      </section>,
    );
  }

  if (layout === "split") {
    return withLink(
      <section
        className={`pres-hero pres-hero--split overflow-hidden ${radiusClass}`}
        style={{ ["--pres-accent" as string]: accent }}
      >
        {media}
        <div className="pres-hero__band">
          {titleField("pres-hero__band-title", getTitleFontSizeStyle())}
          {subtitleField("pres-hero__band-subtitle", getBodyFontSizeStyle())}
        </div>
      </section>,
    );
  }

  if (isNativeUi) {
    return withLink(
      <div
        className={
          "app-native-hero app-interactive relative w-full overflow-hidden " +
          (fullBleed ? "app-native-hero--bleed " : "") +
          radiusClass
        }
      >
        {media}
        <div
          className={
            "absolute z-20 text-white " +
            (overlayAlign === "center"
              ? "inset-0 flex flex-col items-center justify-center px-5 text-center"
              : "bottom-0 left-0 right-0 p-4")
          }
        >
          {titleField("app-native-hero-title leading-snug break-words [overflow-wrap:anywhere]", getTitleFontSizeStyle())}
          {subtitleField("app-native-hero-subtitle mt-1 break-words [overflow-wrap:anywhere]", getBodyFontSizeStyle())}
        </div>
      </div>,
    );
  }

  return withLink(
    <div
      data-inner-surface
      className={
        "app-interactive relative w-full overflow-hidden bg-transparent " +
        radiusClass
      }
    >
      {media}
      <div
        className={
          "absolute z-20 text-white " +
          (overlayAlign === "center"
            ? "inset-0 flex flex-col items-center justify-center px-5 text-center"
            : "bottom-0 left-0 right-0 p-4")
        }
      >
        {titleField(
          "leading-snug break-words [overflow-wrap:anywhere] " +
            (overlayAlign === "center" ? "tracking-wide" : "leading-tight"),
          getTitleFontSizeStyle(),
        )}
        {subtitleField(
          "break-words [overflow-wrap:anywhere] " +
            (overlayAlign === "center" ? "mt-2 tracking-wide" : "mt-1"),
          getBodyFontSizeStyle(),
        )}
      </div>
    </div>,
  );
}
