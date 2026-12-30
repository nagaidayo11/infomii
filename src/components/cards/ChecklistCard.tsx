"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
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

type ChecklistItem = { id?: string; text?: LocalizedString; checked?: boolean };

export const GuestChecklistPageContext = createContext<string | null>(null);

function GuestChecklistItem({ storageKey, initialChecked, text, native }: {
  storageKey: string;
  initialChecked: boolean;
  text: string;
  native: boolean;
}) {
  const [override, setOverride] = useState<boolean | null>(null);
  useEffect(() => {
    const restore = () => {
      try {
        const saved = window.localStorage.getItem(storageKey);
        setOverride(saved === "1" ? true : saved === "0" ? false : null);
      } catch {
        // Storage can be disabled in embedded or private browser sessions.
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) restore();
    };
    restore();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [storageKey]);

  return (
    <li data-inner-surface>
      <label className={native
        ? "app-native-check-row min-h-11 cursor-pointer focus-within:outline focus-within:outline-2"
        : `flex min-h-11 cursor-pointer items-start gap-2 ${editorInnerRadiusClassName} bg-slate-50 px-2 py-2 focus-within:outline focus-within:outline-2`}>
        <input
          type="checkbox"
          className="mt-0.5 size-5 shrink-0 accent-emerald-600"
          checked={override ?? initialChecked}
          onChange={(event) => {
            const checked = event.currentTarget.checked;
            setOverride(checked);
            try {
              window.localStorage.setItem(storageKey, checked ? "1" : "0");
            } catch {
              // The control remains usable for the current visit.
            }
          }}
        />
        <span className="min-w-0 flex-1 break-words">{text}</span>
      </label>
    </li>
  );
}

type ChecklistCardProps = {
  card: EditorCard;
  isSelected?: boolean;
  locale?: string;
};

export function ChecklistCard({ card, isSelected = false, locale = "ja" }: ChecklistCardProps) {
  const guestPage = useContext(GuestChecklistPageContext);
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

  const occurrences = new Map<string, number>();
  const guestItems = guestPage && !editable ? items.map((item) => {
    const text = getLocalizedContent(item.text, locale);
    const identity = item.id || getLocalizedContent(item.text, "ja").trim();
    const occurrence = occurrences.get(identity) ?? 0;
    occurrences.set(identity, occurrence + 1);
    if (!text.trim()) return null;
    const storageKey = `infomii:guest-checklist:v1:${JSON.stringify([guestPage, card.id, identity, occurrence])}`;
    return <GuestChecklistItem key={storageKey} storageKey={storageKey} initialChecked={item.checked === true} text={text} native={isNativeUi} />;
  }) : null;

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
            guestItems ?? items.map((item, i) => (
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
                    value={getLocalizedContent(item.text, locale)}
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
          guestItems ?? items.map((item, i) => (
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
                  value={getLocalizedContent(item.text, locale)}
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
