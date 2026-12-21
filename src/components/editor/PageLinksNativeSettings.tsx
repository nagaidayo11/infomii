"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { BRAND_ACCENT } from "@/lib/brand-accent";
import { useCallback, useEffect, useState } from "react";
import { readEditorText, writeEditorSource, type LocalizedString } from "@/lib/localized-content";
import { editorDefaultLabel } from "@/lib/editor/localize-card-defaults";
import { getEditorContentLocale } from "@/components/editor/editor-content-locale";
import { listPagesForHotel, type PageRow } from "@/lib/storage";
import { IconTokenSelect } from "@/components/editor/IconTokenSelect";
import {
  AppFieldInput,
  AppFieldLabel,
  AppOptionCard,
  AppOptionCardRow,
  AppSectionHeader,
} from "@/components/app-shell/primitives";
import { NativeCollapsibleItemSection } from "@/components/editor/NativeCollapsibleItemSection";
import { moveListItem } from "@/lib/editor/move-list-item";

type PageLinksItem = {
  label?: string | LocalizedString;
  description?: string | LocalizedString;
  icon?: string;
  linkType?: "page" | "url";
  pageSlug?: string;
  link?: string;
};

function readJaText(value: unknown): string {
  return readEditorText(value, getEditorContentLocale());
}

function resolvePageRef(pages: PageRow[], value: unknown, fallbackSlug?: string): PageRow | null {
  const ref = readJaText(value).trim();
  if (ref) {
    const exact = pages.find((p) => p.slug === ref || p.id === ref || p.title === ref);
    if (exact) return exact;
  }
  if (!fallbackSlug) return null;
  return pages.find((p) => p.slug === fallbackSlug) ?? null;
}

function ColumnsPreview({ cols }: { cols: 2 | 3 }) {
  return (
    <div className="flex gap-0.5" aria-hidden>
      {Array.from({ length: cols }).map((_, i) => (
        <span
          key={i}
          className="h-5 w-2.5 rounded-[3px]"
          style={{ background: "color-mix(in srgb, var(--app-accent) 35%, transparent)" }}
        />
      ))}
    </div>
  );
}

type PageLinksNativeSettingsProps = {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
  /** Block title field (localized display string) */
  title: string;
  onTitleChange: (value: string) => void;
};

/** App native settings for pageLinks (Phase 2). */
export function PageLinksNativeSettings({
  content,
  onUpdate,
  title,
  onTitleChange,
}: PageLinksNativeSettingsProps) {
  const tr = useSiteText();
  const [pages, setPages] = useState<PageRow[]>([]);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);

  useEffect(() => {
    listPagesForHotel().then(setPages);
  }, []);

  const items = (Array.isArray(content.items) ? content.items : []) as PageLinksItem[];
  const rawColumns = typeof content.columns === "number" ? content.columns : Number(content.columns);
  const columns = rawColumns === 2 || rawColumns === 3 || rawColumns === 4 ? rawColumns : 2;
  const rawStyleVariant = typeof content.styleVariant === "string" ? content.styleVariant : "";
  const styleVariant =
    rawStyleVariant === "circle" || rawStyleVariant === "list" || rawStyleVariant === "poster"
      ? rawStyleVariant
      : "tile";
  const accentColor =
    typeof content.accentColor === "string" && content.accentColor.trim()
      ? content.accentColor.trim()
      : BRAND_ACCENT;
  const defaultPageSlug = pages[0]?.slug ?? "";

  const setItems = useCallback((next: PageLinksItem[]) => onUpdate("items", next), [onUpdate]);
  const updateItem = (index: number, field: keyof PageLinksItem, value: string) => {
    const next = [...items];
    const localized = field === "label" || field === "description"
      ? writeEditorSource((next[index] as Record<string, unknown> | undefined)?.[field], value, getEditorContentLocale())
      : value;
    next[index] = { ...(next[index] ?? {}), [field]: localized };
    setItems(next);
  };
  const addItem = () => {
    const next = [
      ...items,
      { label: editorDefaultLabel(getEditorContentLocale(), "新規"), icon: "info", linkType: "page" as const, pageSlug: defaultPageSlug, link: "" },
    ];
    setItems(next);
    setExpandedIndex(next.length - 1);
  };
  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
    setExpandedIndex((cur) => {
      if (cur == null) return null;
      if (cur === index) return null;
      if (cur > index) return cur - 1;
      return cur;
    });
  };
  const moveItem = (index: number, dir: -1 | 1) => {
    const next = moveListItem(items, index, dir);
    if (!next) return;
    setItems(next);
    setExpandedIndex(index + dir);
  };

  useEffect(() => {
    if (!defaultPageSlug || pages.length === 0 || items.length === 0) return;
    let changed = false;
    const next = items.map((item) => {
      if ((item.linkType ?? "page") !== "page") return item;
      const currentSlug = readJaText(item.pageSlug).trim();
      const resolved = resolvePageRef(pages, item.pageSlug, currentSlug ? undefined : defaultPageSlug);
      if (!resolved?.slug || resolved.slug === currentSlug) return item;
      changed = true;
      return { ...item, pageSlug: resolved.slug };
    });
    if (changed) setItems(next);
  }, [defaultPageSlug, items, pages, setItems]);

  const openLinkedPageEditor = (pageRef: unknown) => {
    if (typeof window === "undefined") return;
    const target = resolvePageRef(pages, pageRef);
    if (!target?.id) return;
    const href = new URL(`/editor/${target.id}`, window.location.origin);
    const isAppShell =
      new URLSearchParams(window.location.search).get("client") === "app" ||
      document.documentElement.getAttribute("data-client-shell") === "app" ||
      document.documentElement.getAttribute("data-infomii-native") === "1";
    if (isAppShell) {
      href.searchParams.set("client", "app");
      window.location.assign(`${href.pathname}${href.search}`);
      return;
    }
    window.open(`${href.pathname}${href.search}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="app-native-settings space-y-5">
      <div>
        <AppFieldLabel htmlFor="native-page-links-title">{tr("タイトル")}</AppFieldLabel>
        <AppFieldInput
          id="native-page-links-title"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder={tr("リンク")}
        />
      </div>

      <div>
        <AppFieldLabel>{tr("表示スタイル")}</AppFieldLabel>
        <select
          value={styleVariant}
          onChange={(e) => onUpdate("styleVariant", e.target.value)}
          className="app-field-input"
        >
          <option value="tile">{tr("カードグリッド")}</option>
          <option value="circle">{tr("サークル")}</option>
          <option value="list">{tr("リスト")}</option>
          <option value="poster">{tr("ポスター")}</option>
        </select>
      </div>

      {styleVariant !== "circle" ? (
        <div>
          <AppFieldLabel htmlFor="native-page-links-accent">{tr("アクセント色")}</AppFieldLabel>
          <div className="flex items-center gap-2">
            <input
              id="native-page-links-accent"
              type="color"
              value={accentColor}
              onChange={(e) => onUpdate("accentColor", e.target.value)}
              className="h-10 w-12 cursor-pointer rounded-[var(--app-radius-md)] border border-[var(--app-border)] bg-white"
            />
            <AppFieldInput
              value={accentColor}
              onChange={(e) => onUpdate("accentColor", e.target.value)}
              placeholder={BRAND_ACCENT}
            />
          </div>
        </div>
      ) : null}

      {styleVariant !== "list" ? (
        <div>
          <AppFieldLabel>{tr("列数")}</AppFieldLabel>
          <AppOptionCardRow aria-label={tr("列数")}>
            <AppOptionCard
              label={tr("2列")}
              selected={columns === 2}
              preview={<ColumnsPreview cols={2} />}
              onClick={() => onUpdate("columns", 2)}
            />
            <AppOptionCard
              label={tr("3列")}
              selected={columns === 3 || columns === 4}
              preview={<ColumnsPreview cols={3} />}
              onClick={() => onUpdate("columns", 3)}
            />
          </AppOptionCardRow>
        </div>
      ) : null}

      <div>
        <AppSectionHeader
          title={tr("リンク項目")}
          trailing={
            <button
              type="button"
              onClick={addItem}
              className="app-native-add-btn ui-pop-tap"
            >
              {tr("+ 追加")}
            </button>
          }
        />

        <div className="mt-2 overflow-hidden rounded-[var(--app-radius-lg)] border border-[var(--app-border)] bg-[var(--app-surface)]">
          {items.length === 0 ? (
            <p className="px-4 py-4 text-sm text-[var(--app-text-muted)]">{tr("リンクを追加してください")}</p>
          ) : (
            items.map((item, i) => {
              const label = readJaText(item.label) || "項目";
              const resolvedPage = resolvePageRef(pages, item.pageSlug);
              const expanded = expandedIndex === i;

              return (
                <NativeCollapsibleItemSection
                  key={i}
                  label={label}
                  expanded={expanded}
                  onToggle={() => setExpandedIndex(expanded ? null : i)}
                  index={i}
                  count={items.length}
                  onMove={(dir) => moveItem(i, dir)}
                  onRemove={() => removeItem(i)}
                >
                  <div>
                    <AppFieldLabel>{tr("ラベル")}</AppFieldLabel>
                    <AppFieldInput
                      value={readJaText(item.label)}
                      onChange={(e) => updateItem(i, "label", e.target.value)}
                      placeholder={tr("航空券")}
                    />
                  </div>
                  {styleVariant !== "circle" ? (
                    <div>
                      <AppFieldLabel>{tr("説明（任意）")}</AppFieldLabel>
                      <AppFieldInput
                        value={readJaText(item.description)}
                        onChange={(e) => updateItem(i, "description", e.target.value)}
                        placeholder={tr("15:00〜 / 客室・ロビー")}
                      />
                    </div>
                  ) : null}
                  <IconTokenSelect
                    label={tr("アイコン")}
                    value={item.icon}
                    onChange={(next) => updateItem(i, "icon", next)}
                    className="w-full rounded-[var(--app-radius-md)] border border-[var(--app-border)] bg-white px-3 py-2 text-sm"
                    labelClassName="mb-1.5 block text-xs font-semibold text-[var(--app-text-muted)]"
                  />
                  <div>
                    <AppFieldLabel>{tr("リンク先")}</AppFieldLabel>
                    <select
                      value={item.linkType ?? "page"}
                      onChange={(e) => {
                        const nextType = e.target.value as "page" | "url";
                        const next = [...items];
                        const current = next[i] ?? {};
                        next[i] = {
                          ...current,
                          linkType: nextType,
                          pageSlug:
                            nextType === "page"
                              ? (typeof current.pageSlug === "string" && current.pageSlug) ||
                                defaultPageSlug
                              : current.pageSlug,
                        };
                        setItems(next);
                      }}
                      className="app-field-input"
                    >
                      <option value="page">{tr("Infomii内のページ")}</option>
                      <option value="url">{tr("外部URL")}</option>
                    </select>
                  </div>
                  {(item.linkType ?? "page") === "page" ? (
                    <div>
                      <AppFieldLabel>{tr("ページを選択")}</AppFieldLabel>
                      <select
                        value={resolvedPage?.slug ?? ""}
                        onChange={(e) => updateItem(i, "pageSlug", e.target.value)}
                        className="app-field-input"
                      >
                        {pages.length === 0 ? <option value="">{tr("ページがありません")}</option> : null}
                        {pages.length > 0 ? <option value="">{tr("ページを選択")}</option> : null}
                        {pages.map((p) => (
                          <option key={p.id} value={p.slug}>
                            {p.title || p.slug || ""}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => openLinkedPageEditor(item.pageSlug)}
                        disabled={!resolvedPage?.id}
                        className="mt-2 min-h-[44px] w-full rounded-[var(--app-radius-md)] border border-[var(--app-border)] bg-white px-3 py-2 text-sm font-medium text-[var(--app-text)] disabled:opacity-50"
                      >
                        {tr("リンク先ページを編集する")}
                      </button>
                    </div>
                  ) : (
                    <div>
                      <AppFieldLabel>URL</AppFieldLabel>
                      <AppFieldInput
                        value={readJaText(item.link)}
                        onChange={(e) => updateItem(i, "link", e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                  )}
                </NativeCollapsibleItemSection>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
