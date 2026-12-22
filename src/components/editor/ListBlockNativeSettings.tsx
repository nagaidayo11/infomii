"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { useState } from "react";
import { readEditorText, writeEditorSource, type LocalizedString } from "@/lib/localized-content";
import { getEditorContentLocale } from "@/components/editor/editor-content-locale";
import { editorDefaultLabel } from "@/lib/editor/localize-card-defaults";
import {
  AppFieldInput,
  AppFieldLabel,
  AppSectionHeader,
} from "@/components/app-shell/primitives";
import { NativeCollapsibleItemSection } from "@/components/editor/NativeCollapsibleItemSection";
import { moveAndKeepExpanded } from "@/components/editor/NativeItemSectionToolbar";

function readJaText(value: unknown): string {
  return readEditorText(value, getEditorContentLocale());
}

type ChecklistItem = { text?: string | LocalizedString; checked?: boolean };

export function ChecklistNativeSettings({
  content,
  onUpdate,
  title,
  onTitleChange,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
  title: string;
  onTitleChange: (value: string) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as ChecklistItem[];
  const [expandedIndex, setExpandedIndex] = useState<number | null>(items.length > 0 ? 0 : null);
  const setItems = (next: ChecklistItem[]) => onUpdate("items", next);

  return (
    <div className="app-native-settings space-y-5">
      <div>
        <AppFieldLabel>{tr("タイトル")}</AppFieldLabel>
        <AppFieldInput value={title} onChange={(e) => onTitleChange(e.target.value)} placeholder={tr("チェックリスト")} />
      </div>
      <div>
        <AppSectionHeader
          title={tr("項目")}
          trailing={
            <button
              type="button"
              className="app-native-add-btn ui-pop-tap"
              onClick={() => {
                const next = [...items, { text: editorDefaultLabel(getEditorContentLocale(), "新規"), checked: false }];
                setItems(next);
                setExpandedIndex(next.length - 1);
              }}
            >
              {tr("+ 追加")}
            </button>
          }
        />
        <div className="mt-2 overflow-hidden rounded-[var(--app-radius-lg)] border border-[var(--app-border)] bg-[var(--app-surface)]">
          {items.map((item, i) => {
            const expanded = expandedIndex === i;
            return (
              <NativeCollapsibleItemSection
                key={i}
                label={readJaText(item.text) || `${tr("項目")} ${i + 1}`}
                expanded={expanded}
                onToggle={() => setExpandedIndex(expanded ? null : i)}
                index={i}
                count={items.length}
                onMove={(dir) => moveAndKeepExpanded(items, i, dir, setItems, setExpandedIndex)}
                onRemove={() => {
                  setItems(items.filter((_, idx) => idx !== i));
                  setExpandedIndex(null);
                }}
              >
                <div>
                  <AppFieldLabel>{tr("テキスト")}</AppFieldLabel>
                  <AppFieldInput
                    value={readJaText(item.text)}
                    onChange={(e) => {
                      const next = [...items];
                      next[i] = { ...next[i], text: writeEditorSource(next[i]?.text, e.target.value, getEditorContentLocale()) };
                      setItems(next);
                    }}
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-sm text-[var(--app-text)]">
                  <input
                    type="checkbox"
                    checked={item.checked === true}
                    onChange={(e) => {
                      const next = [...items];
                      next[i] = { ...next[i], checked: e.target.checked };
                      setItems(next);
                    }}
                  />
                  {tr("初期チェック")}
                </label>
              </NativeCollapsibleItemSection>
            );
          })}
        </div>
      </div>
    </div>
  );
}

type FaqItem = { q?: string | LocalizedString; a?: string | LocalizedString };

export function FaqNativeSettings({
  content,
  onUpdate,
  title,
  onTitleChange,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
  title: string;
  onTitleChange: (value: string) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as FaqItem[];
  const [expandedIndex, setExpandedIndex] = useState<number | null>(items.length > 0 ? 0 : null);
  const setItems = (next: FaqItem[]) => onUpdate("items", next);

  return (
    <div className="app-native-settings space-y-5">
      <div>
        <AppFieldLabel>{tr("タイトル")}</AppFieldLabel>
        <AppFieldInput value={title} onChange={(e) => onTitleChange(e.target.value)} placeholder={tr("よくある質問")} />
      </div>
      <div>
        <AppSectionHeader
          title="Q&A"
          trailing={
            <button
              type="button"
              className="app-native-add-btn ui-pop-tap"
              onClick={() => {
                const next = [...items, { q: "", a: "" }];
                setItems(next);
                setExpandedIndex(next.length - 1);
              }}
            >
              {tr("+ 追加")}
            </button>
          }
        />
        <div className="mt-2 overflow-hidden rounded-[var(--app-radius-lg)] border border-[var(--app-border)] bg-[var(--app-surface)]">
          {items.map((item, i) => {
            const expanded = expandedIndex === i;
            const q = readJaText(item.q) || `${tr("質問")} ${i + 1}`;
            return (
              <NativeCollapsibleItemSection
                key={i}
                label={q}
                expanded={expanded}
                onToggle={() => setExpandedIndex(expanded ? null : i)}
                index={i}
                count={items.length}
                onMove={(dir) => moveAndKeepExpanded(items, i, dir, setItems, setExpandedIndex)}
                onRemove={() => {
                  setItems(items.filter((_, idx) => idx !== i));
                  setExpandedIndex(null);
                }}
              >
                <div>
                  <AppFieldLabel>{tr("質問")}</AppFieldLabel>
                  <AppFieldInput
                    value={readJaText(item.q)}
                    onChange={(e) => {
                      const next = [...items];
                      next[i] = { ...next[i], q: writeEditorSource(next[i]?.q, e.target.value, getEditorContentLocale()) };
                      setItems(next);
                    }}
                  />
                </div>
                <div>
                  <AppFieldLabel>{tr("回答")}</AppFieldLabel>
                  <textarea
                    className="app-field-input min-h-[5rem] py-2"
                    rows={3}
                    value={readJaText(item.a)}
                    onChange={(e) => {
                      const next = [...items];
                      next[i] = { ...next[i], a: writeEditorSource(next[i]?.a, e.target.value, getEditorContentLocale()) };
                      setItems(next);
                    }}
                  />
                </div>
              </NativeCollapsibleItemSection>
            );
          })}
        </div>
      </div>
    </div>
  );
}

type StepsItem = { title?: string | LocalizedString; description?: string | LocalizedString };

export function StepsNativeSettings({
  content,
  onUpdate,
  title,
  onTitleChange,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
  title: string;
  onTitleChange: (value: string) => void;
}) {
  const tr = useSiteText();
  const items = (Array.isArray(content.items) ? content.items : []) as StepsItem[];
  const [expandedIndex, setExpandedIndex] = useState<number | null>(items.length > 0 ? 0 : null);
  const setItems = (next: StepsItem[]) => onUpdate("items", next);

  return (
    <div className="app-native-settings space-y-5">
      <div>
        <AppFieldLabel>{tr("タイトル")}</AppFieldLabel>
        <AppFieldInput value={title} onChange={(e) => onTitleChange(e.target.value)} placeholder={tr("ステップ")} />
      </div>
      <div>
        <AppSectionHeader
          title={tr("手順")}
          trailing={
            <button
              type="button"
              className="app-native-add-btn ui-pop-tap"
              onClick={() => {
                const next = [...items, { title: "", description: "" }];
                setItems(next);
                setExpandedIndex(next.length - 1);
              }}
            >
              {tr("+ 追加")}
            </button>
          }
        />
        <div className="mt-2 overflow-hidden rounded-[var(--app-radius-lg)] border border-[var(--app-border)] bg-[var(--app-surface)]">
          {items.map((item, i) => {
            const expanded = expandedIndex === i;
            return (
              <NativeCollapsibleItemSection
                key={i}
                label={readJaText(item.title) || `ステップ ${i + 1}`}
                expanded={expanded}
                onToggle={() => setExpandedIndex(expanded ? null : i)}
                index={i}
                count={items.length}
                onMove={(dir) => moveAndKeepExpanded(items, i, dir, setItems, setExpandedIndex)}
                onRemove={() => {
                  setItems(items.filter((_, idx) => idx !== i));
                  setExpandedIndex(null);
                }}
              >
                <div>
                  <AppFieldLabel>{tr("ステップ名")}</AppFieldLabel>
                  <AppFieldInput
                    value={readJaText(item.title)}
                    onChange={(e) => {
                      const next = [...items];
                      next[i] = { ...next[i], title: writeEditorSource(next[i]?.title, e.target.value, getEditorContentLocale()) };
                      setItems(next);
                    }}
                  />
                </div>
                <div>
                  <AppFieldLabel>{tr("説明")}</AppFieldLabel>
                  <textarea
                    className="app-field-input min-h-[4rem] py-2"
                    rows={2}
                    value={readJaText(item.description)}
                    onChange={(e) => {
                      const next = [...items];
                      next[i] = { ...next[i], description: writeEditorSource(next[i]?.description, e.target.value, getEditorContentLocale()) };
                      setItems(next);
                    }}
                  />
                </div>
              </NativeCollapsibleItemSection>
            );
          })}
        </div>
      </div>
    </div>
  );
}
