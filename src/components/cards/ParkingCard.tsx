"use client";

import type { EditorCard } from "@/components/editor/types";
import { CARD_BLOCK_TITLE_CLASS, getTitleFontSizeStyle, getBodyFontSizeStyle } from "@/components/editor/types";
import { InlineEditable } from "@/components/editor/InlineEditable";
import { getLocalizedContent } from "@/lib/localized-content";
import type { LocalizedString } from "@/lib/localized-content";
import { editorInnerRadiusClassName } from "@/components/editor/inner-radius";
import { Card } from "@/components/ui/Card";
import { useEditor2Store } from "@/components/editor/store";
import { useClientShell } from "@/components/app-shell/useClientShell";
import { useCardInlineEdit } from "./card-inline-edit";
import { NativeParkingIcon } from "./native-guest-icons";
import { NativeHotelSection, NativeKvList, NativeKvRow } from "./native-hotel-ui";

type ParkingCardProps = {
  card: EditorCard;
  isSelected?: boolean;
  locale?: string;
};

function isLocalizedObj(v: unknown): v is Record<string, string> {
  return typeof v === "object" && v !== null && !Array.isArray(v) && ("ja" in v || "en" in v);
}

export function ParkingCard({ card, isSelected, locale = "ja" }: ParkingCardProps) {
  const { editable, onActivate } = useCardInlineEdit(card.id);
  const { isNativeUi } = useClientShell();
  const updateCard = useEditor2Store((s) => s.updateCard);
  const c = card.content as Record<string, unknown> | undefined;
  const labels =
    locale === "ko"
      ? { title: "주차장", capacity: "수용 대수", fee: "요금", location: "위치", note: "비고", titlePlaceholder: "주차장", capacityPlaceholder: "50대", feePlaceholder: "무료", locationPlaceholder: "부지 내" }
      : locale === "zh-TW" ? { title: "停車場", capacity: "車位數", fee: "費用", location: "位置", note: "備註", titlePlaceholder: "停車場", capacityPlaceholder: "50個車位", feePlaceholder: "免費", locationPlaceholder: "院內" } : locale === "zh"
        ? { title: "停车场", capacity: "车位数", fee: "费用", location: "位置", note: "备注", titlePlaceholder: "停车场", capacityPlaceholder: "50个车位", feePlaceholder: "免费", locationPlaceholder: "院内" }
        : locale === "en"
          ? { title: "Parking", capacity: "Capacity", fee: "Fee", location: "Location", note: "Note", titlePlaceholder: "Parking", capacityPlaceholder: "50 spaces", feePlaceholder: "Free", locationPlaceholder: "On-site" }
          : { title: "駐車場", capacity: "台数", fee: "料金", location: "場所", note: "備考", titlePlaceholder: "駐車場", capacityPlaceholder: "50台", feePlaceholder: "無料", locationPlaceholder: "敷地内" };
  const title = getLocalizedContent(c?.title as LocalizedString | undefined, locale);
  const capacity = getLocalizedContent(c?.capacity as LocalizedString | undefined, locale);
  const fee = getLocalizedContent(c?.fee as LocalizedString | undefined, locale);
  const note = getLocalizedContent(c?.note as LocalizedString | undefined, locale);
  const address = getLocalizedContent(c?.address as LocalizedString | undefined, locale);

  const updateKey = (key: string, nextValue: string) => {
    const cur = c?.[key];
    const next = isLocalizedObj(cur) ? { ...cur, ja: nextValue } : nextValue;
    updateCard(card.id, { content: { ...c, [key]: next } });
  };

  const titleNode = (editable || title) ? (
    <InlineEditable
      value={title}
      onSave={(v) => updateKey("title", v)}
      editable={editable}
      onActivate={onActivate}
      className="app-section-header__title"
      placeholder={labels.titlePlaceholder}
    />
  ) : (
    title || labels.titlePlaceholder
  );

  if (isNativeUi) {
    return (
      <NativeHotelSection title={titleNode} icon={<NativeParkingIcon />} onActivate={onActivate}>
        <NativeKvList>
          <NativeKvRow label={labels.capacity}>
            <InlineEditable
              value={capacity}
              onSave={(v) => updateKey("capacity", v)}
              editable={editable}
              onActivate={onActivate}
              placeholder={labels.capacityPlaceholder}
            />
          </NativeKvRow>
          <NativeKvRow label={labels.fee}>
            <InlineEditable
              value={fee}
              onSave={(v) => updateKey("fee", v)}
              editable={editable}
              onActivate={onActivate}
              placeholder={labels.feePlaceholder}
            />
          </NativeKvRow>
          <NativeKvRow label={labels.location}>
            <InlineEditable
              value={address}
              onSave={(v) => updateKey("address", v)}
              editable={editable}
              onActivate={onActivate}
              placeholder={labels.locationPlaceholder}
            />
          </NativeKvRow>
        </NativeKvList>
        {(isSelected || note.trim().length > 0 || editable) ? (
          <p className="mt-2 text-sm text-[var(--app-text-muted)]">
            <InlineEditable
              value={note}
              onSave={(v) => updateKey("note", v)}
              editable={editable}
              onActivate={onActivate}
              multiline
              className="block w-full min-h-[1lh] text-sm text-[var(--app-text-muted)]"
              placeholder={labels.note}
            />
          </p>
        ) : null}
      </NativeHotelSection>
    );
  }

  return (
    <Card padding="md" className="">
      {(editable || title) ? (
        <p className={CARD_BLOCK_TITLE_CLASS} style={getTitleFontSizeStyle()}>
          <InlineEditable value={title} onSave={(v) => updateKey("title", v)} editable={editable} onActivate={onActivate} className={CARD_BLOCK_TITLE_CLASS} placeholder={labels.titlePlaceholder} />
        </p>
      ) : null}
      <div data-inner-surface className={`mt-2 space-y-1 ${editorInnerRadiusClassName} bg-slate-50 px-3 py-2`}>
      <p className="text-slate-600" style={getBodyFontSizeStyle()}>
        {labels.capacity}: <InlineEditable value={capacity} onSave={(v) => updateKey("capacity", v)} editable={editable} onActivate={onActivate} className="text-slate-600" placeholder={labels.capacityPlaceholder} />
      </p>
      <p className="mt-0.5 text-slate-600" style={getBodyFontSizeStyle()}>
        {labels.fee}: <InlineEditable value={fee} onSave={(v) => updateKey("fee", v)} editable={editable} onActivate={onActivate} className="text-slate-600" placeholder={labels.feePlaceholder} />
      </p>
      <p className="mt-0.5 text-slate-600" style={getBodyFontSizeStyle()}>
        {labels.location}: <InlineEditable value={address} onSave={(v) => updateKey("address", v)} editable={editable} onActivate={onActivate} className="text-slate-600" placeholder={labels.locationPlaceholder} />
      </p>
      <p className="mt-1 text-slate-500" style={getBodyFontSizeStyle()}>
        <InlineEditable value={note} onSave={(v) => updateKey("note", v)} editable={editable} onActivate={onActivate} multiline className="block w-full min-h-[1lh] text-slate-500" placeholder={labels.note} />
      </p>
      </div>
    </Card>
  );
}
