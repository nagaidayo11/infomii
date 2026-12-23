"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { useState, type ReactNode } from "react";
import { readEditorText, writeEditorSource } from "@/lib/localized-content";
import { getEditorContentLocale } from "@/components/editor/editor-content-locale";
import {
  AppFieldInput,
  AppFieldLabel,
  AppOptionCard,
  AppOptionCardRow,
  AppSectionHeader,
} from "@/components/app-shell/primitives";
import { NativeCollapsibleItemSection } from "@/components/editor/NativeCollapsibleItemSection";
import { ColorField } from "@/components/editor/ColorField";
import { INFO_TONE_FIELD } from "@/components/cards/desk-tone";
import {
  SOCIAL_PLATFORM_OPTIONS,
  defaultLabelForPlatform,
  isSocialPlatform,
  resolveSocialPlatform,
} from "@/components/cards/social-platform-icon";
import { moveAndKeepExpanded } from "@/components/editor/NativeItemSectionToolbar";

function readJaText(value: unknown): string {
  return readEditorText(value, getEditorContentLocale());
}


type NearbyItem = { name?: string; description?: string; link?: string };

export function NearbyNativeSettings({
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
  const items = (Array.isArray(content.items) ? content.items : []) as NearbyItem[];
  const [expandedIndex, setExpandedIndex] = useState<number | null>(items.length > 0 ? 0 : null);
  const setItems = (next: NearbyItem[]) => onUpdate("items", next);
  const updateItem = (index: number, field: keyof NearbyItem, value: string) => {
    const next = [...items];
    next[index] = {
      ...(next[index] ?? {}),
      [field]: writeEditorSource((next[index] as Record<string, unknown> | undefined)?.[field], value, getEditorContentLocale()),
    };
    setItems(next);
  };

  return (
    <div className="app-native-settings space-y-5">
      <div>
        <AppFieldLabel>{tr("タイトル")}</AppFieldLabel>
        <AppFieldInput value={title} onChange={(e) => onTitleChange(e.target.value)} placeholder={tr("周辺案内")} />
      </div>
      <div>
        <AppSectionHeader
          title={tr("スポット")}
          trailing={
            <button
              type="button"
              className="app-native-add-btn ui-pop-tap"
              onClick={() => {
                const next = [...items, { name: "新規スポット", description: "", link: "" }];
                setItems(next);
                setExpandedIndex(next.length - 1);
              }}
            >
              {tr("+ 追加")}
            </button>
          }
        />
        <div className="mt-2 overflow-hidden rounded-[var(--app-radius-lg)] border border-[var(--app-border)] bg-[var(--app-surface)]">
          {items.length === 0 ? (
            <p className="px-4 py-3 text-sm text-[var(--app-text-muted)]">{tr("スポットを追加してください")}</p>
          ) : (
            items.map((item, i) => {
              const expanded = expandedIndex === i;
              const name = readJaText(item.name) || `スポット ${i + 1}`;
              return (
                <NativeCollapsibleItemSection
                  key={i}
                  label={name}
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
                    <AppFieldLabel>{tr("名前")}</AppFieldLabel>
                    <AppFieldInput
                      value={readJaText(item.name)}
                      onChange={(e) => updateItem(i, "name", e.target.value)}
                      placeholder={tr("スポット名")}
                    />
                  </div>
                  <div>
                    <AppFieldLabel>{tr("説明")}</AppFieldLabel>
                    <AppFieldInput
                      value={readJaText(item.description)}
                      onChange={(e) => updateItem(i, "description", e.target.value)}
                      placeholder={tr("任意")}
                    />
                  </div>
                  <div>
                    <AppFieldLabel>{tr("リンクURL")}</AppFieldLabel>
                    <AppFieldInput
                      value={readJaText(item.link)}
                      onChange={(e) => updateItem(i, "link", e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                </NativeCollapsibleItemSection>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

type SocialItem = {
  platform?: string;
  label?: string;
  href?: string;
  handle?: string;
};

export function SocialLinksNativeSettings({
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
  const items = (Array.isArray(content.items) ? content.items : []) as SocialItem[];
  const labelStyle = content.labelStyle === "icon" ? "icon" : "text";
  const [expandedIndex, setExpandedIndex] = useState<number | null>(items.length > 0 ? 0 : null);
  const setItems = (next: SocialItem[]) => onUpdate("items", next);

  const updateItem = (index: number, field: keyof SocialItem, value: string) => {
    const next = [...items];
    const prev = { ...(next[index] ?? {}) };
    if (field === "platform") {
      prev.platform = value;
      const platformLabel = defaultLabelForPlatform(isSocialPlatform(value) ? value : "other");
      const currentLabel = readJaText(prev.label).trim();
      if (!currentLabel || SOCIAL_PLATFORM_OPTIONS.some((o) => o.label === currentLabel)) {
        prev.label = platformLabel;
      }
    } else {
      prev[field] = writeEditorSource((prev as Record<string, unknown>)[field], value, getEditorContentLocale()) as string;
    }
    next[index] = prev;
    setItems(next);
  };

  return (
    <div className="app-native-settings space-y-5">
      <div>
        <AppFieldLabel>{tr("タイトル")}</AppFieldLabel>
        <AppFieldInput value={title} onChange={(e) => onTitleChange(e.target.value)} placeholder={tr("公式SNS")} />
      </div>

      <div>
        <AppSectionHeader title={tr("表示スタイル")} as="p" />
        <AppOptionCardRow className="mt-2" aria-label={tr("SNS項目の表示")}>
          <AppOptionCard
            label={tr("テキスト")}
            selected={labelStyle === "text"}
            onClick={() => onUpdate("labelStyle", "text")}
          />
          <AppOptionCard
            label={tr("アイコン")}
            selected={labelStyle === "icon"}
            onClick={() => onUpdate("labelStyle", "icon")}
          />
        </AppOptionCardRow>
        <p className="mt-1.5 text-xs text-[var(--app-text-muted)]">
          {tr("アイコンは公式ロゴではなく、各SNSを示すオリジナルアイコンです。")}
        </p>
      </div>

      <div>
        <AppSectionHeader
          title={tr("SNS項目")}
          trailing={
            <button
              type="button"
              className="app-native-add-btn ui-pop-tap"
              onClick={() => {
                const next = [...items, { platform: "other", label: "", href: "", handle: "" }];
                setItems(next);
                setExpandedIndex(next.length - 1);
              }}
            >
              {tr("+ 追加")}
            </button>
          }
        />
        <div className="mt-2 overflow-hidden rounded-[var(--app-radius-lg)] border border-[var(--app-border)] bg-[var(--app-surface)]">
          {items.length === 0 ? (
            <p className="px-4 py-3 text-sm text-[var(--app-text-muted)]">{tr("SNSを追加してください")}</p>
          ) : (
            items.map((item, i) => {
              const expanded = expandedIndex === i;
              const platform = resolveSocialPlatform(item);
              const rowTitle =
                (item.handle || "").trim() ||
                readJaText(item.label).trim() ||
                defaultLabelForPlatform(platform);
              return (
                <NativeCollapsibleItemSection
                  key={i}
                  label={rowTitle}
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
                    <AppFieldLabel>SNS</AppFieldLabel>
                    <select
                      aria-label={`SNS ${i + 1}`}
                      value={platform}
                      onChange={(e) => updateItem(i, "platform", e.target.value)}
                      className="app-field-input"
                    >
                      {SOCIAL_PLATFORM_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  {labelStyle === "text" ? (
                    <div>
                      <AppFieldLabel>{tr("名称")}</AppFieldLabel>
                      <AppFieldInput
                        value={item.label ?? ""}
                        onChange={(e) => updateItem(i, "label", e.target.value)}
                        placeholder="Instagram"
                      />
                    </div>
                  ) : null}
                  <div>
                    <AppFieldLabel>{tr("ハンドル")}</AppFieldLabel>
                    <AppFieldInput
                      value={item.handle ?? ""}
                      onChange={(e) => updateItem(i, "handle", e.target.value)}
                      placeholder="@example"
                    />
                  </div>
                  <div>
                    <AppFieldLabel>URL</AppFieldLabel>
                    <AppFieldInput
                      value={item.href ?? ""}
                      onChange={(e) => updateItem(i, "href", e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                </NativeCollapsibleItemSection>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

type InfoRowItem = { label?: string; value?: string; show?: boolean; tel?: boolean; key?: string };

const INFO_TONES = [
  { value: "slate", label: "標準（グレー）" },
  { value: "clear", label: "透明" },
  { value: "amber", label: "アンバー" },
  { value: "sky", label: "スカイ" },
  { value: "emerald", label: "エメラルド" },
  { value: "rose", label: "ローズ" },
] as const;

export function InfoNativeSettings({
  content,
  onUpdate,
  title,
  onTitleChange,
  iconSelect,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
  title: string;
  onTitleChange: (value: string) => void;
  iconSelect?: ReactNode;
}) {
  const tr = useSiteText();
  const rows = (Array.isArray(content.rows) ? content.rows : []) as InfoRowItem[];
  const tone = String(content.tone ?? "slate");
  const [expandedIndex, setExpandedIndex] = useState<number | null>(rows.length > 0 ? 0 : null);
  const setRows = (next: InfoRowItem[]) => onUpdate("rows", next);
  const updateRow = (index: number, field: keyof InfoRowItem, value: string | boolean) => {
    const next = [...rows];
    const prev = { ...(next[index] ?? {}) };
    if (field === "show" || field === "tel") {
      (prev as Record<string, unknown>)[field] = value;
    } else {
      (prev as Record<string, unknown>)[field] = writeEditorSource(
        (prev as Record<string, unknown>)[field],
        String(value),
        getEditorContentLocale(),
      );
    }
    next[index] = prev;
    setRows(next);
  };

  return (
    <div className="app-native-settings space-y-5">
      <div>
        <AppFieldLabel>{tr("タイトル")}</AppFieldLabel>
        <AppFieldInput value={title} onChange={(e) => onTitleChange(e.target.value)} placeholder="Wi-Fi" />
      </div>
      {iconSelect}
      <div>
        <AppSectionHeader title={tr("色味")} as="p" />
        <AppOptionCardRow className="mt-2 !grid-cols-2" aria-label={tr("色味")}>
          {INFO_TONES.map((t) => (
            <AppOptionCard
              key={t.value}
              label={t.label}
              selected={tone === t.value}
              onClick={() => onUpdate("tone", t.value)}
            />
          ))}
        </AppOptionCardRow>
        <div className="mt-3 space-y-2">
          <ColorField
            label={tr("色")}
            value={typeof content.color === "string" ? content.color : ""}
            onChange={(next) => onUpdate("color", next)}
            placeholder={(INFO_TONE_FIELD[tone] ?? INFO_TONE_FIELD.slate).hex}
            emptyLabel={(INFO_TONE_FIELD[tone] ?? INFO_TONE_FIELD.slate).emptyLabel}
          />
          <p className="text-xs text-[var(--app-text-muted)]">{tr("色を入れると、上の色味よりこちらが使われます。")}</p>
        </div>
      </div>
      <div>
        <AppSectionHeader
          title={tr("行")}
          trailing={
            <button
              type="button"
              className="app-native-add-btn ui-pop-tap"
              onClick={() => {
                const next = [...rows, { label: "見出し", value: "", show: true }];
                setRows(next);
                setExpandedIndex(next.length - 1);
              }}
            >
              {tr("+ 追加")}
            </button>
          }
        />
        <div className="mt-2 overflow-hidden rounded-[var(--app-radius-lg)] border border-[var(--app-border)] bg-[var(--app-surface)]">
          {rows.length === 0 ? (
            <p className="px-4 py-3 text-sm text-[var(--app-text-muted)]">{tr("行を追加してください")}</p>
          ) : (
            rows.map((row, i) => {
              const expanded = expandedIndex === i;
              const label = readJaText(row.label) || `${tr("行")} ${i + 1}`;
              return (
                <NativeCollapsibleItemSection
                  key={i}
                  label={label}
                  expanded={expanded}
                  onToggle={() => setExpandedIndex(expanded ? null : i)}
                  index={i}
                  count={rows.length}
                  onMove={(dir) => moveAndKeepExpanded(rows, i, dir, setRows, setExpandedIndex)}
                  onRemove={() => {
                    setRows(rows.filter((_, idx) => idx !== i));
                    setExpandedIndex(null);
                  }}
                >
                  <label className="flex min-h-[var(--app-tap-min)] items-center gap-3">
                    <input
                      type="checkbox"
                      checked={row.show !== false}
                      onChange={(e) => updateRow(i, "show", e.target.checked)}
                      className="h-4 w-4 rounded border-[var(--app-border)] text-[var(--app-accent)]"
                    />
                    <span className="text-sm font-medium text-[var(--app-text)]">{tr("この行を表示")}</span>
                  </label>
                  {row.show !== false ? (
                    <>
                      <div>
                        <AppFieldLabel>{tr("見出し")}</AppFieldLabel>
                        <AppFieldInput
                          value={readJaText(row.label)}
                          onChange={(e) => updateRow(i, "label", e.target.value)}
                          placeholder={tr("例: ネットワーク名")}
                        />
                      </div>
                      <div>
                        <AppFieldLabel>{tr("本文")}</AppFieldLabel>
                        <AppFieldInput
                          value={readJaText(row.value)}
                          onChange={(e) => updateRow(i, "value", e.target.value)}
                          placeholder={tr("表示する内容")}
                        />
                      </div>
                    </>
                  ) : null}
                </NativeCollapsibleItemSection>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
