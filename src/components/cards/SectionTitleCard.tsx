"use client";

import { BRAND_ACCENT } from "@/lib/brand-accent";

import type { EditorCard } from "@/components/editor/types";
import { getTitleFontSizeStyle, getBodyFontSizeStyle } from "@/components/editor/types";
import { InlineEditable } from "@/components/editor/InlineEditable";
import { useEditor2Store } from "@/components/editor/store";
import { useCardInlineEdit } from "./card-inline-edit";
import { getLocalizedContent, type LocalizedString } from "@/lib/localized-content";
import { optionalText } from "@/lib/optional-text";

type SectionTitleCardProps = { card: EditorCard; isSelected?: boolean; locale?: string };

type SectionAlign = "left" | "center";

function resolveSectionAlign(card: EditorCard): SectionAlign {
  const styleAlign = card.style?.textAlign;
  if (styleAlign === "left" || styleAlign === "center") return styleAlign;
  const contentAlign = (card.content as Record<string, unknown> | undefined)?.align;
  if (contentAlign === "center") return "center";
  return "left";
}

export function SectionTitleCard({ card, locale = "ja" }: SectionTitleCardProps) {
  const { editable, onActivate } = useCardInlineEdit(card.id);
  const updateCard = useEditor2Store((s) => s.updateCard);
  const c = card.content as Record<string, unknown> | undefined;
  const title = getLocalizedContent(c?.title as LocalizedString | undefined, locale);
  const subtitle = optionalText(getLocalizedContent(c?.subtitle as LocalizedString | undefined, locale));
  const align = resolveSectionAlign(card);
  const showLine = c?.showLine !== false;
  const accent =
    typeof c?.accentColor === "string" && c.accentColor.trim() ? c.accentColor.trim() : BRAND_ACCENT;

  const update = (patch: Record<string, unknown>) => {
    updateCard(card.id, { content: { ...c, ...patch } });
  };

  const placeholders =
    locale === "en"
      ? { title: "Section title", subtitle: "Supporting line" }
      : { title: "セクション見出し", subtitle: "補足の一文" };

  return (
    <section
      className="pres-block pres-section-title"
      data-align={align}
      style={{ ["--pres-accent" as string]: accent }}
    >
      <h2 className="pres-section-title__heading" data-block-title="" style={getTitleFontSizeStyle()}>
        <InlineEditable
          value={title}
          onSave={(v) => update({ title: v })}
          editable={editable}
          onActivate={onActivate}
          className="pres-section-title__heading"
          placeholder={placeholders.title}
          required={editable}
        />
      </h2>
      {showLine ? <div className="pres-section-title__line" aria-hidden /> : null}
      {subtitle ? (
        <p className="pres-section-title__sub" style={getBodyFontSizeStyle()}>
          <InlineEditable
            value={subtitle}
            onSave={(v) => update({ subtitle: v })}
            editable={editable}
            onActivate={onActivate}
            className="pres-section-title__sub"
            placeholder={placeholders.subtitle}
          />
        </p>
      ) : null}
    </section>
  );
}
