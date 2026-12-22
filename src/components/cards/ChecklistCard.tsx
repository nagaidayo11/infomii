"use client";

import type { EditorCard } from "@/components/editor/types";
import { CARD_BLOCK_TITLE_CLASS, getTitleFontSizeStyle, getBodyFontSizeStyle } from "@/components/editor/types";
import { InlineEditable } from "@/components/editor/InlineEditable";
import { editorInnerRadiusClassName } from "@/components/editor/inner-radius";
import { Card } from "@/components/ui/Card";
import { useEditor2Store } from "@/components/editor/store";
import { useClientShell } from "@/components/app-shell/useClientShell";
import { AppSectionHeader } from "@/components/app-shell/primitives";
import { useCardInlineEdit } from "./card-inline-edit";
import { NativeCheckIcon } from "./native-guest-icons";
import { getLocalizedContent, type LocalizedString } from "@/lib/localized-content";

type ChecklistItem = { text?: string; checked?: boolean };

type ChecklistCardProps = {
  card: EditorCard;
  isSelected?: boolean;
  locale?: string;
};

export function ChecklistCard({ card, isSelected = false, locale = "ja" }: ChecklistCardProps) {
  const { editable, onActivate } = useCardInlineEdit(card.id);
  const { isNativeUi } = useClientShell();
  const updateCard = useEditor2Store((s) => s.updateCard);
  const c = card.content as Record<string, unknown> | undefined;
  const items = (Array.isArray(c?.items) ? c.items : []) as ChecklistItem[];
  const labels =
    locale === "ko"
      ? { empty: "항목을 추가하세요", titlePlaceholder: "체크리스트" }
      : locale === "zh-TW" ? { empty: "請新增專案", titlePlaceholder: "清單" } : locale === "zh"
        ? { empty: "请添加项目", titlePlaceholder: "清单" }
        : locale === "en"
          ? { empty: "Add items", titlePlaceholder: "Checklist" }
          : { empty: "項目を追加してください", titlePlaceholder: "チェックリスト" };
  const title = getLocalizedContent(c?.title as LocalizedString | undefined, locale);

  const update = (patch: Record<string, unknown>) => {
    updateCard(card.id, { content: { ...c, ...patch } });
  };

  const updateItemText = (index: number, text: string) => {
    const next = [...items];
    next[index] = { ...(next[index] ?? {}), text };
    update({ items: next });
  };

  if (isNativeUi) {
    return (
      <div className="app-native-section app-native-guest-card">
        <AppSectionHeader
          title={title || labels.titlePlaceholder}
          icon={<NativeCheckIcon />}
        />
        <ul className="space-y-2" style={getBodyFontSizeStyle()}>
          {items.length === 0 ? (
            <li className="text-sm text-[var(--app-text-muted)]">{labels.empty}</li>
          ) : (
            items.map((item, i) => (
              <li key={i} className="app-native-check-row">
                <span
                  className={"app-native-check-box " + (item.checked ? "app-native-check-box--on" : "")}
                  aria-hidden
                >
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <path d="m5 12 4 4 10-10" />
                  </svg>
                </span>
                <span className="min-w-0 flex-1 text-[var(--app-text)]">
                  <InlineEditable
                    value={item.text ?? ""}
                    onSave={(v) => updateItemText(i, v)}
                    editable={editable}
                    onActivate={onActivate}
                    className="block w-full text-[var(--app-text)]"
                    placeholder="項目"
                  />
                </span>
              </li>
            ))
          )}
        </ul>
      </div>
    );
  }

  return (
    <Card padding="md">
      <p className={CARD_BLOCK_TITLE_CLASS} style={getTitleFontSizeStyle()}>
        <InlineEditable
          value={title}
          onSave={(v) => update({ title: v })}
          editable={editable}
          onActivate={onActivate}
          className={CARD_BLOCK_TITLE_CLASS}
          placeholder={labels.titlePlaceholder}
        />
      </p>
      <ul className="mt-3 space-y-2" style={getBodyFontSizeStyle()}>
        {items.length === 0 ? (
          <li className="text-slate-500">{labels.empty}</li>
        ) : (
          items.map((item, i) => (
            <li key={i} data-inner-surface className={`flex items-start gap-2 ${editorInnerRadiusClassName} bg-slate-50 px-2 py-1.5`}>
              <span
                className={
                  `mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center ${editorInnerRadiusClassName} border ` +
                  (item.checked ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 bg-white text-transparent")
                }
                aria-hidden
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="m5 12 4 4 10-10" />
                </svg>
              </span>
              <span className="min-w-0 flex-1 text-slate-700">
                <InlineEditable
                  value={item.text ?? ""}
                  onSave={(v) => updateItemText(i, v)}
                  editable={editable}
                  onActivate={onActivate}
                  className="block w-full text-slate-700"
                  placeholder="項目"
                />
              </span>
            </li>
          ))
        )}
      </ul>
    </Card>
  );
}
