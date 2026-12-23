"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { useState } from "react";
import { readEditorText, writeEditorSource, type LocalizedString } from "@/lib/localized-content";
import { getEditorContentLocale } from "@/components/editor/editor-content-locale";
import {
  AppFieldInput,
  AppFieldLabel,
  AppOptionCard,
  AppOptionCardRow,
  AppSectionHeader,
} from "@/components/app-shell/primitives";
import { ImageUpload } from "@/components/editor/ImageUpload";
import { MenuTagItemsNativeSettings } from "./MenuItemsNativeSettings";
import { NativeCollapsibleItemSection } from "@/components/editor/NativeCollapsibleItemSection";
import { moveAndKeepExpanded } from "@/components/editor/NativeItemSectionToolbar";

function readJaText(value: unknown): string {
  return readEditorText(value, getEditorContentLocale());
}


type MenuTagItem = {
  name?: string;
  price?: string;
  description?: string;
  tag?: string;
  imageSrc?: string;
  imageAlt?: string;
};

type MenuCategoryRow = {
  title?: string | LocalizedString;
  imageSrc?: string;
  imageAlt?: string | LocalizedString;
  items?: MenuTagItem[];
};

type TimeSlotRow = {
  label?: string;
  start?: string;
  end?: string;
  items?: MenuTagItem[];
};

export function MenuCategoriesNativeSettings({
  content,
  onUpdate,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
}) {
  const tr = useSiteText();
  const categories = (Array.isArray(content.categories) ? content.categories : []) as MenuCategoryRow[];
  const [expandedIndex, setExpandedIndex] = useState<number | null>(categories.length > 0 ? 0 : null);
  const setCategories = (next: MenuCategoryRow[]) => onUpdate("categories", next);

  return (
    <div>
      <AppSectionHeader
        title={tr("カテゴリ")}
        trailing={
          <button
            type="button"
            className="app-native-add-btn ui-pop-tap"
            onClick={() => {
              const next = [
                ...categories,
                {
                  title: "新規カテゴリ",
                  imageSrc: "",
                  imageAlt: "",
                  items: [{ name: "", price: "", description: "", tag: "", imageSrc: "", imageAlt: "" }],
                },
              ];
              setCategories(next);
              setExpandedIndex(next.length - 1);
            }}
          >
            {tr("+ 追加")}
          </button>
        }
      />
      <div className="mt-2 overflow-hidden rounded-[var(--app-radius-lg)] border border-[var(--app-border)] bg-[var(--app-surface)]">
        {categories.length === 0 ? (
          <p className="px-4 py-3 text-sm text-[var(--app-text-muted)]">{tr("カテゴリを追加してください")}</p>
        ) : (
          categories.map((cat, ci) => {
            const expanded = expandedIndex === ci;
            const title = readJaText(cat.title) || tr("カテゴリ {n}").replace("{n}", String(ci + 1));
            return (
              <NativeCollapsibleItemSection
                key={ci}
                label={title}
                expanded={expanded}
                onToggle={() => setExpandedIndex(expanded ? null : ci)}
                index={ci}
                count={categories.length}
                onMove={(dir) => moveAndKeepExpanded(categories, ci, dir, setCategories, setExpandedIndex)}
                onRemove={() => {
                  setCategories(categories.filter((_, i) => i !== ci));
                  setExpandedIndex(null);
                }}
              >
                <div>
                  <AppFieldLabel>{tr("カテゴリ名")}</AppFieldLabel>
                  <AppFieldInput
                    value={readJaText(cat.title)}
                    onChange={(e) => {
                      const next = [...categories];
                      next[ci] = {
                        ...cat,
                        title: writeEditorSource(cat.title, e.target.value, getEditorContentLocale()),
                      };
                      setCategories(next);
                    }}
                    placeholder={tr("フード / ドリンク")}
                  />
                </div>
                <div>
                  <AppFieldLabel>{tr("カテゴリ画像")}</AppFieldLabel>
                  <ImageUpload
                    previewUrl={typeof cat.imageSrc === "string" ? cat.imageSrc : ""}
                    onUploaded={(url) => {
                      const next = [...categories];
                      next[ci] = { ...cat, imageSrc: url };
                      setCategories(next);
                    }}
                    className="!items-start !rounded-[var(--app-radius-md)] !border !border-[var(--app-border)] !bg-[var(--app-surface)] !p-3"
                  />
                </div>
                <div>
                  <AppFieldLabel>{tr("代替テキスト")}</AppFieldLabel>
                  <AppFieldInput
                    value={readJaText(cat.imageAlt)}
                    onChange={(e) => {
                      const next = [...categories];
                      next[ci] = {
                        ...cat,
                        imageAlt: writeEditorSource(cat.imageAlt, e.target.value, getEditorContentLocale()),
                      };
                      setCategories(next);
                    }}
                    placeholder={tr("任意")}
                  />
                </div>
                <MenuTagItemsNativeSettings
                  items={Array.isArray(cat.items) ? cat.items : []}
                  onChange={(items) => {
                    const next = [...categories];
                    next[ci] = { ...cat, items };
                    setCategories(next);
                  }}
                />
              </NativeCollapsibleItemSection>
            );
          })
        )}
      </div>
    </div>
  );
}

export function MenuTimeBandNativeSettings({
  content,
  onUpdate,
  display,
  updateLocalized,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
  display: (key: string) => string;
  updateLocalized: (key: string, value: string) => void;
}) {
  const tr = useSiteText();
  const slots = (Array.isArray(content.slots) ? content.slots : []) as TimeSlotRow[];
  const [expandedIndex, setExpandedIndex] = useState<number | null>(slots.length > 0 ? 0 : null);
  const setSlots = (next: TimeSlotRow[]) => onUpdate("slots", next);

  return (
    <div className="app-native-settings space-y-5">
      <div>
        <AppFieldLabel>{tr("タイムゾーン（IANA）")}</AppFieldLabel>
        <AppFieldInput
          value={typeof content.timezone === "string" ? content.timezone : "Asia/Tokyo"}
          onChange={(e) => onUpdate("timezone", e.target.value.trim() || "Asia/Tokyo")}
          placeholder="Asia/Tokyo"
        />
      </div>
      <div>
        <AppFieldLabel>{tr("アクティブ帯の見出し")}</AppFieldLabel>
        <AppFieldInput
          value={display("currentBandLabel")}
          onChange={(e) => updateLocalized("currentBandLabel", e.target.value)}
          placeholder={tr("ただいまのメニュー")}
        />
      </div>
      <div>
        <AppFieldLabel>{tr("該当なし時のメッセージ")}</AppFieldLabel>
        <AppFieldInput
          value={display("outsideMessage")}
          onChange={(e) => updateLocalized("outsideMessage", e.target.value)}
          placeholder={tr("現在この時間帯の提供メニューはありません。")}
        />
      </div>

      <div>
        <AppSectionHeader
          title={tr("時間帯スロット")}
          trailing={
            <button
              type="button"
              className="app-native-add-btn ui-pop-tap"
              onClick={() => {
                const next = [
                  ...slots,
                  {
                    label: "ランチ",
                    start: "11:00",
                    end: "14:00",
                    items: [{ name: "", price: "", description: "", tag: "", imageSrc: "", imageAlt: "" }],
                  },
                ];
                setSlots(next);
                setExpandedIndex(next.length - 1);
              }}
            >
              {tr("+ 追加")}
            </button>
          }
        />
        <div className="mt-2 overflow-hidden rounded-[var(--app-radius-lg)] border border-[var(--app-border)] bg-[var(--app-surface)]">
          {slots.length === 0 ? (
            <p className="px-4 py-3 text-sm text-[var(--app-text-muted)]">{tr("スロットを追加してください")}</p>
          ) : (
            slots.map((slot, si) => {
              const expanded = expandedIndex === si;
              const label = readJaText(slot.label).trim() || tr("スロット {n}").replace("{n}", String(si + 1));
              return (
                <NativeCollapsibleItemSection
                  key={si}
                  label={label}
                  expanded={expanded}
                  onToggle={() => setExpandedIndex(expanded ? null : si)}
                  index={si}
                  count={slots.length}
                  onMove={(dir) => moveAndKeepExpanded(slots, si, dir, setSlots, setExpandedIndex)}
                  onRemove={() => {
                    setSlots(slots.filter((_, i) => i !== si));
                    setExpandedIndex(null);
                  }}
                >
                  <div>
                    <AppFieldLabel>{tr("表示名")}</AppFieldLabel>
                    <AppFieldInput
                      value={slot.label ?? ""}
                      onChange={(e) => {
                        const next = [...slots];
                        next[si] = { ...slot, label: e.target.value };
                        setSlots(next);
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <AppFieldLabel>{tr("開始")}</AppFieldLabel>
                      <AppFieldInput
                        value={slot.start ?? ""}
                        onChange={(e) => {
                          const next = [...slots];
                          next[si] = { ...slot, start: e.target.value };
                          setSlots(next);
                        }}
                        placeholder="11:00"
                      />
                    </div>
                    <div>
                      <AppFieldLabel>{tr("終了")}</AppFieldLabel>
                      <AppFieldInput
                        value={slot.end ?? ""}
                        onChange={(e) => {
                          const next = [...slots];
                          next[si] = { ...slot, end: e.target.value };
                          setSlots(next);
                        }}
                        placeholder="14:00"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-[var(--app-text-muted)]">{tr("同日の範囲のみ（終了は含まない）")}</p>
                  <MenuTagItemsNativeSettings
                    items={Array.isArray(slot.items) ? slot.items : []}
                    onChange={(items) => {
                      const next = [...slots];
                      next[si] = { ...slot, items };
                      setSlots(next);
                    }}
                  />
                </NativeCollapsibleItemSection>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

const GRID_MIN = 2;
const GRID_MAX = 6;

function normalizeRows(rawRows: unknown, columns: number): LocalizedString[][] {
  if (!Array.isArray(rawRows)) return [];
  return rawRows
    .filter((row) => Array.isArray(row))
    .map((row) => {
      const next = (row as unknown[]).slice(0, columns).map((cell) => (cell ?? "") as LocalizedString);
      while (next.length < columns) next.push("");
      return next;
    });
}

export function MenuGridNativeSettings({
  content,
  onUpdate,
  onPatchContent,
}: {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
  /** Bulk update columns+rows together */
  onPatchContent: (patch: Record<string, unknown>) => void;
}) {
  const tr = useSiteText();
  const rawColumns = Number(content.columns ?? 3);
  const columns = Math.min(GRID_MAX, Math.max(GRID_MIN, Number.isFinite(rawColumns) ? Math.round(rawColumns) : 3));
  const rows = normalizeRows(content.rows, columns);
  const hasHeader = content.hasHeader !== false;
  const showBorder = content.showBorder !== false;
  const cellPadding = content.cellPadding === "sm" || content.cellPadding === "lg" ? content.cellPadding : "md";
  const [expandedRow, setExpandedRow] = useState<number | null>(rows.length > 0 ? 0 : null);

  const setColumns = (nextColumns: number) => {
    const clamped = Math.min(GRID_MAX, Math.max(GRID_MIN, nextColumns));
    const nextRows = normalizeRows(content.rows, clamped).map((row) => {
      const cells = row.slice(0, clamped);
      while (cells.length < clamped) cells.push("");
      return cells;
    });
    onPatchContent({ columns: clamped, rows: nextRows });
  };
  const setRows = (nextRows: LocalizedString[][]) => onPatchContent({ columns, rows: nextRows });

  return (
    <div className="app-native-settings space-y-5">
      <div>
        <AppSectionHeader title={tr("列数")} as="p" />
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            className="app-native-settings-action"
            disabled={columns <= GRID_MIN}
            onClick={() => setColumns(columns - 1)}
          >
            {tr("− 列")}
          </button>
          <span className="min-w-[3rem] text-center text-sm font-bold text-[var(--app-text)]">{columns}{tr("列")}</span>
          <button
            type="button"
            className="app-native-settings-action"
            disabled={columns >= GRID_MAX}
            onClick={() => setColumns(columns + 1)}
          >
            {tr("+ 列")}
          </button>
        </div>
      </div>

      <label className="flex min-h-[var(--app-tap-min)] items-center gap-3 rounded-[var(--app-radius-md)] border border-[var(--app-border)] bg-[var(--app-surface)] px-3">
        <input
          type="checkbox"
          checked={hasHeader}
          onChange={(e) => onUpdate("hasHeader", e.target.checked)}
          className="h-4 w-4 rounded border-[var(--app-border)] text-[var(--app-accent)]"
        />
        <span className="text-sm font-medium text-[var(--app-text)]">{tr("先頭行をヘッダーにする")}</span>
      </label>
      <label className="flex min-h-[var(--app-tap-min)] items-center gap-3 rounded-[var(--app-radius-md)] border border-[var(--app-border)] bg-[var(--app-surface)] px-3">
        <input
          type="checkbox"
          checked={showBorder}
          onChange={(e) => onUpdate("showBorder", e.target.checked)}
          className="h-4 w-4 rounded border-[var(--app-border)] text-[var(--app-accent)]"
        />
        <span className="text-sm font-medium text-[var(--app-text)]">{tr("罫線を表示")}</span>
      </label>

      <div>
        <AppSectionHeader title={tr("セル余白")} as="p" />
        <AppOptionCardRow className="mt-2 !grid-cols-3">
          {(["sm", "md", "lg"] as const).map((pad) => (
            <AppOptionCard
              key={pad}
              label={pad === "sm" ? tr("狭") : pad === "lg" ? tr("広") : tr("標準")}
              selected={cellPadding === pad}
              onClick={() => onUpdate("cellPadding", pad)}
            />
          ))}
        </AppOptionCardRow>
      </div>

      <div>
        <AppSectionHeader
          title={tr("行")}
          trailing={
            <button
              type="button"
              className="app-native-add-btn ui-pop-tap"
              onClick={() => {
                const blank = Array.from({ length: columns }, () => "");
                const next = [...rows, blank];
                setRows(next);
                setExpandedRow(next.length - 1);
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
            rows.map((row, ri) => {
              const expanded = expandedRow === ri;
              const preview = row.map(readJaText).filter(Boolean).slice(0, 2).join(" / ") || tr("行 {n}").replace("{n}", String(ri + 1));
              const label = hasHeader && ri === 0 ? `${tr("ヘッダー")}: ${preview}` : preview;
              return (
                <NativeCollapsibleItemSection
                  key={ri}
                  label={label}
                  expanded={expanded}
                  onToggle={() => setExpandedRow(expanded ? null : ri)}
                  index={ri}
                  count={rows.length}
                  onMove={(dir) => {
                    const to = ri + dir;
                    if (to < 0 || to >= rows.length) return;
                    const next = [...rows];
                    const [picked] = next.splice(ri, 1);
                    next.splice(to, 0, picked);
                    setRows(next);
                    setExpandedRow(to);
                  }}
                  onRemove={() => {
                    setRows(rows.filter((_, i) => i !== ri));
                    setExpandedRow(null);
                  }}
                >
                  {row.map((cell, ci) => (
                    <div key={ci}>
                      <AppFieldLabel>
                        {hasHeader && ri === 0 ? tr("列{n}（ヘッダー）").replace("{n}", String(ci + 1)) : tr("列{n}").replace("{n}", String(ci + 1))}
                      </AppFieldLabel>
                      <AppFieldInput
                        value={readJaText(cell)}
                        onChange={(e) => {
                          const next = rows.map((r) => [...r]);
                          next[ri][ci] = writeEditorSource(next[ri][ci], e.target.value, getEditorContentLocale());
                          setRows(next);
                        }}
                        placeholder="—"
                      />
                    </div>
                  ))}
                </NativeCollapsibleItemSection>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
