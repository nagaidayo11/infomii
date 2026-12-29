"use client";

import type { EditorCard } from "@/components/editor/types";
import { getBodyFontSizeStyle } from "@/components/editor/types";
import { EditorCoverImage } from "@/components/editor/EditorCoverImage";
import { InlineEditable } from "@/components/editor/InlineEditable";
import { ImageUpload, ReplaceCardPhoto } from "@/components/editor/ImageUpload";
import { imageFramingClassName, imageFramingStyle, readImageFraming } from "@/lib/image-framing";
import { getLocalizedContent } from "@/lib/localized-content";
import type { LocalizedString } from "@/lib/localized-content";
import { editorInnerRadiusClassName } from "@/components/editor/inner-radius";
import { Card } from "@/components/ui/Card";
import { useEditor2Store } from "@/components/editor/store";
import { useClientShell } from "@/components/app-shell/useClientShell";
import { optionalText } from "@/lib/optional-text";
import { useCardInlineEdit } from "./card-inline-edit";
import { useGuestPageHref } from "@/lib/use-guest-page-href";
import { resolveCardNavigationHref } from "@/lib/editor/card-navigation";

type ImageCardProps = {
  card: EditorCard;
  isSelected?: boolean;
  locale?: string;
};

function isLocalizedObj(v: unknown): v is Record<string, string> {
  return typeof v === "object" && v !== null && !Array.isArray(v) && ("ja" in v || "en" in v);
}

export function ImageCard({ card, isSelected, locale = "ja" }: ImageCardProps) {
  const { editable, onActivate } = useCardInlineEdit(card.id);
  const { isNativeUi, isAppShell } = useClientShell();
  const resolveGuestHref = useGuestPageHref();
  const updateCard = useEditor2Store((s) => s.updateCard);
  const c = card.content as Record<string, unknown> | undefined;
  const src = (c?.src as string | undefined) ?? "";
  const linkHref = resolveCardNavigationHref(c, editable, resolveGuestHref);
  const alt = optionalText(getLocalizedContent(c?.alt as LocalizedString | undefined, locale));
  const framing = readImageFraming(c);
  const framingStyle = imageFramingStyle(framing);
  const framingClass = imageFramingClassName(framing);
  const labels =
    locale === "ko"
      ? { altPlaceholder: "설명(선택)" }
      : locale === "zh-TW" ? { altPlaceholder: "說明（可選）" } : locale === "zh"
        ? { altPlaceholder: "说明（可选）" }
        : locale === "en"
          ? { altPlaceholder: "Description (optional)" }
          : { altPlaceholder: "説明（任意）" };

  const updateKey = (key: string, nextValue: string) => {
    const cur = c?.[key];
    const next = isLocalizedObj(cur) ? { ...cur, ja: nextValue } : nextValue;
    updateCard(card.id, { content: { ...c, [key]: next } });
  };
  const updateSrc = (v: string) => updateCard(card.id, { content: { ...c, src: v } });

  if (isNativeUi) {
    const imageContent = (
      <div className="app-native-section app-native-guest-card">
        {src ? (
          <div className="app-native-media relative aspect-video w-full">
            {editable && <ReplaceCardPhoto cardId={card.id} field="src" />}
            <EditorCoverImage src={src} alt={alt} sizes="420px" className={framingClass} style={framingStyle} />
          </div>
        ) : (
          <div className="app-native-media aspect-video w-full">
            <ImageUpload onUploaded={updateSrc} className="h-full min-h-[120px]" />
          </div>
        )}
        {alt ? (
          <p className="app-native-media-caption">
            <InlineEditable
              value={alt}
              onSave={(v) => updateKey("alt", v)}
              editable={editable}
              onActivate={onActivate}
              className="text-[var(--app-text-muted)]"
              placeholder={labels.altPlaceholder}
            />
          </p>
        ) : null}
      </div>
    );
    return linkHref ? <a href={linkHref} className="block">{imageContent}</a> : imageContent;
  }

  const imageContent = (
    <Card padding="none" style={{ backgroundColor: "transparent" }} className="overflow-hidden">
      {src ? (
        <div
          data-inner-surface
          className={`relative aspect-video w-full overflow-hidden ${editorInnerRadiusClassName} bg-transparent`}
        >
          {editable && isAppShell && src && <ReplaceCardPhoto cardId={card.id} field="src" />}
          <EditorCoverImage src={src} alt={alt} sizes="420px" className={framingClass} style={framingStyle} />
        </div>
      ) : (
        <div className={`aspect-video w-full ${editorInnerRadiusClassName}`}>
          <ImageUpload onUploaded={updateSrc} className="h-full min-h-[120px]" />
        </div>
      )}
      {alt ? (
        <p
          className="mt-2 text-slate-500"
          style={getBodyFontSizeStyle()}
        >
          <InlineEditable
            value={alt}
            onSave={(v) => updateKey("alt", v)}
            editable={editable}
            onActivate={onActivate}
            className="text-slate-500"
            placeholder={labels.altPlaceholder}
          />
        </p>
      ) : null}
    </Card>
  );
  return linkHref ? <a href={linkHref} className="block">{imageContent}</a> : imageContent;
}
