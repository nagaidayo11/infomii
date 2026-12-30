"use client";

import { DEFAULT_PHONE } from "../../lib/default-phone";
import { readEditorText } from "@/lib/localized-content";
import { useSiteLanguage, useSiteText } from "@/components/SiteLanguage";

import { useState, type ReactNode } from "react";
import { BRAND_ACCENT } from "@/lib/brand-accent";
import { readStoredColor } from "@/lib/localized-content";
import { readHeroLayout } from "@/lib/editor/hero-layout";
import { readWelcomeLayout } from "@/lib/editor/welcome-layout";
import { NativeCollapsibleItemSection } from "@/components/editor/NativeCollapsibleItemSection";
import { moveListItem } from "@/lib/editor/move-list-item";
import {
  AppFieldInput,
  AppFieldLabel,
  AppFieldTextarea,
  AppOptionCard,
  AppOptionCardRow,
  AppSectionHeader,
} from "@/components/app-shell/primitives";

type FieldProps = {
  content: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
};

type LocalizedFieldProps = FieldProps & {
  display: (key: string) => string;
  updateLocalized: (key: string, value: string) => void;
};

function NativeField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <AppFieldLabel>{label}</AppFieldLabel>
      {children}
    </div>
  );
}

function readAccentColor(content?: Record<string, unknown>): string {
  return readStoredColor(content?.accentColor, BRAND_ACCENT);
}

export function AccentColorNativeField({
  content,
  onUpdate,
  hint,
}: {
  content?: Record<string, unknown>;
  onUpdate: (key: string, value: unknown) => void;
  hint?: string;
}) {
  const tr = useSiteText();
  const accentColor = readAccentColor(content);

  return (
    <NativeField label={tr("アクセント色")}>
      <div className="flex items-center gap-2">
        <input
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
      {hint ? <p className="mt-1.5 text-xs text-[var(--app-text-muted)]">{hint}</p> : null}
    </NativeField>
  );
}

function NativeToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex min-h-[var(--app-tap-min)] items-center gap-3 rounded-[var(--app-radius-md)] border border-[var(--app-border)] bg-[var(--app-surface)] px-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-[var(--app-border)] text-[var(--app-accent)] focus:ring-[var(--app-accent)]"
      />
      <span className="text-sm font-medium text-[var(--app-text)]">{label}</span>
    </label>
  );
}

export function TextNativeSettings({
  display,
  updateLocalized,
}: Pick<LocalizedFieldProps, "display" | "updateLocalized">) {
  const tr = useSiteText();
  return (
    <div className="app-native-settings space-y-5">
      <NativeField label={tr("テキスト")}>
        <AppFieldTextarea
          value={display("content")}
          onChange={(e) => updateLocalized("content", e.target.value)}
          placeholder={tr("見出しまたは本文")}
          rows={4}
        />
      </NativeField>
    </div>
  );
}

export function HeadingBodyNativeSettings({
  content,
  onUpdate,
  display,
  updateLocalized,
}: LocalizedFieldProps) {
  const tr = useSiteText();
  const dividerEnabled = content.dividerEnabled === true;
  return (
    <div className="app-native-settings space-y-5">
      <NativeField label={tr("タイトル")}>
        <AppFieldInput
          value={display("title")}
          onChange={(e) => updateLocalized("title", e.target.value)}
          placeholder={tr("見出しテキスト")}
        />
      </NativeField>
      <NativeField label={tr("本文")}>
        <AppFieldTextarea
          value={display("body")}
          onChange={(e) => updateLocalized("body", e.target.value)}
          placeholder={tr("本文テキスト")}
          rows={4}
        />
      </NativeField>
      <NativeToggle
        checked={dividerEnabled}
        onChange={(v) => onUpdate("dividerEnabled", v)}
        label={tr("区切り線を表示")}
      />
      {dividerEnabled ? (
        <div>
          <AppSectionHeader title={tr("線種")} as="p" />
          <AppOptionCardRow className="mt-2">
            <AppOptionCard
              selected={(content.dividerStyle as string) !== "dashed"}
              onClick={() => onUpdate("dividerStyle", "solid")}
              label={tr("実線")}
            />
            <AppOptionCard
              selected={(content.dividerStyle as string) === "dashed"}
              onClick={() => onUpdate("dividerStyle", "dashed")}
              label={tr("破線")}
            />
          </AppOptionCardRow>
        </div>
      ) : null}
    </div>
  );
}

export function ButtonNativeSettings({
  display,
  updateLocalized,
  onUpdate,
}: Pick<LocalizedFieldProps, "display" | "updateLocalized" | "onUpdate">) {
  const tr = useSiteText();
  return (
    <div className="app-native-settings space-y-5">
      <NativeField label={tr("ラベル")}>
        <AppFieldInput
          value={display("label")}
          onChange={(e) => updateLocalized("label", e.target.value)}
          placeholder={tr("ボタンテキスト")}
        />
      </NativeField>
      <NativeField label={tr("リンク")}>
        <AppFieldInput
          value={display("href")}
          onChange={(e) => onUpdate("href", e.target.value)}
          placeholder="https://..."
        />
      </NativeField>
    </div>
  );
}

export function QuoteNativeSettings({
  display,
  updateLocalized,
}: Pick<LocalizedFieldProps, "display" | "updateLocalized">) {
  const tr = useSiteText();
  return (
    <div className="app-native-settings space-y-5">
      <NativeField label={tr("引用文")}>
        <AppFieldTextarea
          value={display("quote")}
          onChange={(e) => updateLocalized("quote", e.target.value)}
          placeholder={tr("引用文")}
          rows={3}
        />
      </NativeField>
      <NativeField label={tr("出典・著者")}>
        <AppFieldInput
          value={display("author")}
          onChange={(e) => updateLocalized("author", e.target.value)}
          placeholder={tr("フロント / レビュー投稿者")}
        />
      </NativeField>
    </div>
  );
}

export function MapNativeSettings({
  display,
  updateLocalized,
  onUpdate,
  content,
}: Pick<LocalizedFieldProps, "display" | "updateLocalized" | "onUpdate"> & {
  content?: Record<string, unknown>;
}) {
  const tr = useSiteText();
  const mapLocale = useSiteLanguage();
  const pins = (Array.isArray(content?.pins) ? content.pins : []) as Array<{
    name?: string;
    walk?: string;
    note?: string;
  }>;
  const [expandedIndex, setExpandedIndex] = useState<number | null>(pins.length > 0 ? 0 : null);

  const setPins = (next: typeof pins) => onUpdate("pins", next);
  const updatePin = (index: number, field: "name" | "walk" | "note", value: string) => {
    const next = [...pins];
    next[index] = { ...(next[index] ?? {}), [field]: value };
    setPins(next);
  };

  return (
    <div className="app-native-settings space-y-5">
      <NativeField label={tr("タイトル")}>
        <AppFieldInput
          value={display("title")}
          onChange={(e) => updateLocalized("title", e.target.value)}
          placeholder={tr("例: 場所")}
        />
      </NativeField>
      <NativeField label={tr("住所")}>
        <AppFieldTextarea
          value={display("address")}
          onChange={(e) => updateLocalized("address", e.target.value)}
          placeholder={tr("住所または場所名")}
          rows={2}
        />
      </NativeField>
      <NativeField label={tr("Googleマップ埋め込み")}>
        <AppFieldTextarea
          value={display("mapEmbedUrl")}
          onChange={(e) => onUpdate("mapEmbedUrl", e.target.value)}
          placeholder={tr("共有URL または iframe埋め込みコード")}
          rows={3}
        />
      </NativeField>
      <p className="text-xs text-[var(--app-text-muted)]">
        {tr("共有URL・「地図を埋め込む」のiframeコードのどちらでもOKです。")}
      </p>
      <AccentColorNativeField content={content} onUpdate={onUpdate} />
      <div>
        <AppSectionHeader
          title={tr("周辺ピン")}
          trailing={
            <button
              type="button"
              onClick={() => {
                const next = [...pins, { name: "新規スポット", walk: "", note: "" }];
                setPins(next);
                setExpandedIndex(next.length - 1);
              }}
              className="app-native-add-btn ui-pop-tap"
            >
              {tr("+ 追加")}
            </button>
          }
        />
        <div className="mt-2 overflow-hidden rounded-[var(--app-radius-lg)] border border-[var(--app-border)] bg-[var(--app-surface)]">
          {pins.length === 0 ? (
            <p className="px-4 py-3 text-sm text-[var(--app-text-muted)]">{tr("周辺スポットを追加できます")}</p>
          ) : (
            pins.map((pin, i) => {
              const expanded = expandedIndex === i;
              return (
                <NativeCollapsibleItemSection
                  key={i}
                  label={readEditorText(pin.name, mapLocale).trim() || tr("スポット {n}").replace("{n}", String(i + 1))}
                  expanded={expanded}
                  onToggle={() => setExpandedIndex(expanded ? null : i)}
                  index={i}
                  count={pins.length}
                  onMove={(dir) => {
                    const next = moveListItem(pins, i, dir);
                    if (!next) return;
                    setPins(next);
                    setExpandedIndex(i + dir);
                  }}
                  onRemove={() => {
                    setPins(pins.filter((_, idx) => idx !== i));
                    setExpandedIndex(null);
                  }}
                >
                  <NativeField label={tr("スポット名")}>
                    <AppFieldInput
                      value={pin.name ?? ""}
                      onChange={(e) => updatePin(i, "name", e.target.value)}
                      placeholder={tr("コンビニ")}
                    />
                  </NativeField>
                  <NativeField label={tr("徒歩目安")}>
                    <AppFieldInput
                      value={pin.walk ?? ""}
                      onChange={(e) => updatePin(i, "walk", e.target.value)}
                      placeholder={tr("徒歩2分")}
                    />
                  </NativeField>
                  <NativeField label={tr("補足")}>
                    <AppFieldInput
                      value={pin.note ?? ""}
                      onChange={(e) => updatePin(i, "note", e.target.value)}
                      placeholder={tr("24時間営業")}
                    />
                  </NativeField>
                </NativeCollapsibleItemSection>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export function WelcomeNativeSettings({
  display,
  updateLocalized,
  content,
  onUpdate,
}: Pick<LocalizedFieldProps, "display" | "updateLocalized" | "onUpdate"> & {
  content?: Record<string, unknown>;
}) {
  const tr = useSiteText();
  return (
    <div className="app-native-settings space-y-5">
      <NativeField label={tr("タイトル")}>
        <AppFieldInput
          value={display("title")}
          onChange={(e) => updateLocalized("title", e.target.value)}
          placeholder={tr("ようこそ")}
        />
      </NativeField>
      <NativeField label={tr("メッセージ（任意）")}>
        <AppFieldTextarea
          value={display("message")}
          onChange={(e) => updateLocalized("message", e.target.value)}
          placeholder={tr("空欄にすると表示しません")}
          rows={3}
        />
      </NativeField>
      <p className="text-[11px] leading-snug text-slate-400">{tr("空欄にするとページ上では非表示になります")}</p>
      {readWelcomeLayout(content?.layout) === "quote" ? (
      <AccentColorNativeField
        content={content}
        onUpdate={onUpdate}
        hint={tr("左のアクセントラインに使われます。")}
      />
      ) : null}
    </div>
  );
}

export function CheckoutNativeSettings({
  content,
  onUpdate,
  display,
  updateLocalized,
  patchContent,
}: LocalizedFieldProps & {
  patchContent: (patch: Record<string, unknown>) => void;
}) {
  const tr = useSiteText();
  const showTime = content.show_time !== false;
  const showNote =
    content.show_note === true || (content.show_note !== false && Boolean(display("note")));

  return (
    <div className="app-native-settings space-y-2.5">
      <NativeField label={tr("タイトル")}>
        <AppFieldInput
          value={display("title")}
          onChange={(e) => updateLocalized("title", e.target.value)}
          placeholder={tr("チェックアウト")}
        />
      </NativeField>
      <div className="space-y-2">
        <NativeToggle
          checked={showTime}
          onChange={(v) => patchContent({ show_time: v })}
          label={tr("時刻を表示")}
        />
        {showTime ? (
          <NativeField label={tr("時間")}>
            <AppFieldInput
              value={display("time")}
              onChange={(e) => updateLocalized("time", e.target.value)}
              placeholder="11:00"
            />
          </NativeField>
        ) : null}
      </div>
      <div className="space-y-2">
        <NativeToggle
          checked={showNote}
          onChange={(v) => patchContent({ show_note: v })}
          label={tr("補足を表示")}
        />
        {showNote ? (
          <NativeField label={tr("補足")}>
            <AppFieldInput
              value={display("note")}
              onChange={(e) => updateLocalized("note", e.target.value)}
              placeholder={tr("任意")}
            />
          </NativeField>
        ) : null}
      </div>
      <NativeField label={tr("リンクURL")}>
        <AppFieldInput
          value={display("linkUrl")}
          onChange={(e) => onUpdate("linkUrl", e.target.value)}
          placeholder="https://..."
        />
      </NativeField>
      <NativeField label={tr("リンクラベル")}>
        <AppFieldInput
          value={display("linkLabel")}
          onChange={(e) => updateLocalized("linkLabel", e.target.value)}
          placeholder={tr("詳細")}
        />
      </NativeField>
    </div>
  );
}

export function NoticeNativeSettings({
  content,
  onUpdate,
  display,
  updateLocalized,
}: LocalizedFieldProps) {
  const tr = useSiteText();
  const variant = (content.variant as string) ?? "info";
  return (
    <div className="app-native-settings space-y-5">
      <NativeField label={tr("タイトル")}>
        <AppFieldInput
          value={display("title")}
          onChange={(e) => updateLocalized("title", e.target.value)}
          placeholder={tr("お知らせ")}
        />
      </NativeField>
      <NativeField label={tr("本文")}>
        <AppFieldTextarea
          value={display("body")}
          onChange={(e) => updateLocalized("body", e.target.value)}
          placeholder={tr("お知らせ内容")}
          rows={3}
        />
      </NativeField>
      <div>
        <AppSectionHeader title={tr("重要度")} as="p" />
        <AppOptionCardRow className="mt-2">
          <AppOptionCard
            selected={variant !== "warning"}
            onClick={() => onUpdate("variant", "info")}
            label={tr("お知らせ")}
          />
          <AppOptionCard
            selected={variant === "warning"}
            onClick={() => onUpdate("variant", "warning")}
            label={tr("ご注意")}
          />
        </AppOptionCardRow>
      </div>
    </div>
  );
}

export function HighlightNativeSettings({
  content,
  onUpdate,
  display,
  updateLocalized,
}: LocalizedFieldProps) {
  const tr = useSiteText();
  const accent = (content.accent as string) ?? "amber";
  return (
    <div className="app-native-settings space-y-5">
      <NativeField label={tr("タイトル")}>
        <AppFieldInput
          value={display("title")}
          onChange={(e) => updateLocalized("title", e.target.value)}
          placeholder={tr("重要なお知らせ")}
        />
      </NativeField>
      <NativeField label={tr("本文")}>
        <AppFieldTextarea
          value={display("body")}
          onChange={(e) => updateLocalized("body", e.target.value)}
          placeholder={tr("強調したい内容")}
          rows={3}
        />
      </NativeField>
      <div>
        <AppSectionHeader title={tr("アクセント")} as="p" />
        <AppOptionCardRow className="mt-2 !grid-cols-3">
          <AppOptionCard
            selected={accent === "amber"}
            onClick={() => onUpdate("accent", "amber")}
            label={tr("アンバー")}
          />
          <AppOptionCard
            selected={accent === "blue"}
            onClick={() => onUpdate("accent", "blue")}
            label={tr("ブルー")}
          />
          <AppOptionCard
            selected={accent === "emerald"}
            onClick={() => onUpdate("accent", "emerald")}
            label={tr("エメラルド")}
          />
        </AppOptionCardRow>
      </div>
    </div>
  );
}

export function ContactHubNativeSettings({
  display,
  updateLocalized,
  onUpdate,
}: Pick<LocalizedFieldProps, "display" | "updateLocalized" | "onUpdate">) {
  const tr = useSiteText();
  return (
    <div className="app-native-settings space-y-5">
      <NativeField label={tr("タイトル")}>
        <AppFieldInput
          value={display("title")}
          onChange={(e) => updateLocalized("title", e.target.value)}
          placeholder={tr("お問い合わせ")}
        />
      </NativeField>
      <NativeField label={tr("電話番号")}>
        <AppFieldInput
          value={display("phone")}
          onChange={(e) => onUpdate("phone", e.target.value)}
          placeholder={DEFAULT_PHONE}
        />
      </NativeField>
      <NativeField label={tr("メール")}>
        <AppFieldInput
          value={display("email")}
          onChange={(e) => onUpdate("email", e.target.value)}
          placeholder="front@example.com"
        />
      </NativeField>
      <NativeField label="LINE URL">
        <AppFieldInput
          value={display("lineUrl")}
          onChange={(e) => onUpdate("lineUrl", e.target.value)}
          placeholder="https://..."
        />
      </NativeField>
      <NativeField label={tr("地図URL")}>
        <AppFieldInput
          value={display("mapUrl")}
          onChange={(e) => onUpdate("mapUrl", e.target.value)}
          placeholder="https://..."
        />
      </NativeField>
      <NativeField label={tr("補足")}>
        <AppFieldTextarea
          value={display("note")}
          onChange={(e) => updateLocalized("note", e.target.value)}
          rows={2}
        />
      </NativeField>
    </div>
  );
}

export function ImageNativeSettings({
  display,
  updateLocalized,
  children,
}: Pick<LocalizedFieldProps, "display" | "updateLocalized"> & {
  children?: ReactNode;
}) {
  const tr = useSiteText();
  return (
    <div className="app-native-settings space-y-5">
      {children}
      <NativeField label={tr("キャプション（任意）")}>
        <AppFieldInput
          value={display("alt")}
          onChange={(e) => updateLocalized("alt", e.target.value)}
          placeholder={tr("空欄にすると表示しません")}
        />
      </NativeField>
      <p className="text-[11px] leading-snug text-slate-400">{tr("空欄にするとページ上では非表示になります")}</p>
    </div>
  );
}

export function HeroNativeSettings({
  display,
  updateLocalized,
  content,
  onUpdate,
  children,
}: Pick<LocalizedFieldProps, "display" | "updateLocalized" | "onUpdate"> & {
  content?: Record<string, unknown>;
  children?: ReactNode;
}) {
  const tr = useSiteText();
  return (
    <div className="app-native-settings space-y-5">
      <NativeField label={tr("タイトル")}>
        <AppFieldInput
          value={display("title")}
          onChange={(e) => updateLocalized("title", e.target.value)}
          placeholder="Infomii Hotel"
        />
      </NativeField>
      <NativeField label={tr("サブタイトル（任意）")}>
        <AppFieldInput
          value={display("subtitle")}
          onChange={(e) => updateLocalized("subtitle", e.target.value)}
          placeholder={tr("空欄にすると表示しません")}
        />
      </NativeField>
      <p className="text-[11px] leading-snug text-slate-400">{tr("空欄にするとページ上では非表示になります")}</p>
      {readHeroLayout(content?.layout) === "split" ? (
      <AccentColorNativeField
        content={content}
        onUpdate={onUpdate}
        hint={tr("「帯付き」レイアウトの色帯に使われます。")}
      />
      ) : null}
      {children}
    </div>
  );
}

export function EmergencyNativeSettings({
  display,
  updateLocalized,
  onUpdate,
}: Pick<LocalizedFieldProps, "display" | "updateLocalized" | "onUpdate">) {
  const tr = useSiteText();
  return (
    <div className="app-native-settings space-y-5">
      <NativeField label={tr("タイトル")}>
        <AppFieldInput
          value={display("title")}
          onChange={(e) => updateLocalized("title", e.target.value)}
          placeholder={tr("緊急連絡先")}
        />
      </NativeField>
      <NativeField label={tr("消防")}>
        <AppFieldInput
          value={display("fire")}
          onChange={(e) => onUpdate("fire", e.target.value)}
          placeholder="119"
        />
      </NativeField>
      <NativeField label={tr("警察")}>
        <AppFieldInput
          value={display("police")}
          onChange={(e) => onUpdate("police", e.target.value)}
          placeholder="110"
        />
      </NativeField>
      <NativeField label={tr("病院")}>
        <AppFieldInput
          value={display("hospital")}
          onChange={(e) => updateLocalized("hospital", e.target.value)}
          placeholder={tr("病院名・電話")}
        />
      </NativeField>
      <NativeField label={tr("補足")}>
        <AppFieldInput
          value={display("note")}
          onChange={(e) => updateLocalized("note", e.target.value)}
          placeholder={tr("任意")}
        />
      </NativeField>
    </div>
  );
}

export function OpenStatusNativeSettings({
  content,
  onUpdate,
  display,
  updateLocalized,
}: FieldProps & {
  display: (key: string) => string;
  updateLocalized: (key: string, value: string) => void;
}) {
  const tr = useSiteText();
  const mode = content.mode === "hours" ? "hours" : "manual";
  return (
    <div className="app-native-settings space-y-5">
      <NativeField label={tr("タイトル")}>
        <AppFieldInput
          value={display("title")}
          onChange={(e) => updateLocalized("title", e.target.value)}
          placeholder={tr("営業時間")}
        />
      </NativeField>
      <div>
        <AppSectionHeader title={tr("判定方法")} as="p" />
        <AppOptionCardRow className="mt-2">
          <AppOptionCard
            selected={mode === "manual"}
            onClick={() => onUpdate("mode", "manual")}
            label={tr("手動")}
          />
          <AppOptionCard
            selected={mode === "hours"}
            onClick={() => onUpdate("mode", "hours")}
            label={tr("時間帯")}
          />
        </AppOptionCardRow>
      </div>
      {mode === "manual" ? (
        <NativeToggle
          checked={content.openNow !== false}
          onChange={(v) => onUpdate("openNow", v)}
          label={tr("いま営業中")}
        />
      ) : (
        <>
          <NativeField label={tr("開始時")}>
            <AppFieldInput
              type="number"
              value={String(content.startHour ?? 7)}
              onChange={(e) => onUpdate("startHour", Number(e.target.value) || 0)}
            />
          </NativeField>
          <NativeField label={tr("終了時")}>
            <AppFieldInput
              type="number"
              value={String(content.endHour ?? 23)}
              onChange={(e) => onUpdate("endHour", Number(e.target.value) || 0)}
            />
          </NativeField>
        </>
      )}
      <NativeField label={tr("営業中ラベル")}>
        <AppFieldInput
          value={display("openLabel")}
          onChange={(e) => updateLocalized("openLabel", e.target.value)}
          placeholder={tr("営業中")}
        />
      </NativeField>
      <NativeField label={tr("営業時間外ラベル")}>
        <AppFieldInput
          value={display("closedLabel")}
          onChange={(e) => updateLocalized("closedLabel", e.target.value)}
          placeholder={tr("営業時間外")}
        />
      </NativeField>
      <NativeField label={tr("営業時間テキスト")}>
        <AppFieldInput
          value={display("hoursText")}
          onChange={(e) => updateLocalized("hoursText", e.target.value)}
          placeholder="7:00-23:00"
        />
      </NativeField>
    </div>
  );
}

export function CouponNativeSettings({
  display,
  updateLocalized,
  onUpdate,
}: Pick<LocalizedFieldProps, "display" | "updateLocalized" | "onUpdate">) {
  const tr = useSiteText();
  return (
    <div className="app-native-settings space-y-5">
      <NativeField label={tr("タイトル")}>
        <AppFieldInput
          value={display("title")}
          onChange={(e) => updateLocalized("title", e.target.value)}
          placeholder={tr("ご宿泊者限定クーポン")}
        />
      </NativeField>
      <NativeField label={tr("クーポンコード")}>
        <AppFieldInput
          value={display("code")}
          onChange={(e) => onUpdate("code", e.target.value)}
          placeholder="WELCOME10"
        />
      </NativeField>
      <NativeField label={tr("有効期限")}>
        <AppFieldInput
          value={display("expiryText")}
          onChange={(e) => onUpdate("expiryText", e.target.value)}
          placeholder={tr("有効期限: 2026/12/31")}
        />
      </NativeField>
      <NativeField label={tr("注意事項")}>
        <AppFieldTextarea
          value={display("notes")}
          onChange={(e) => onUpdate("notes", e.target.value)}
          placeholder={tr("利用条件や注意点")}
          rows={2}
        />
      </NativeField>
      <NativeField label={tr("CTAラベル（任意）")}>
        <AppFieldInput
          value={display("ctaLabel")}
          onChange={(e) => onUpdate("ctaLabel", e.target.value)}
          placeholder={tr("詳細を見る")}
        />
      </NativeField>
      <NativeField label={tr("CTAリンクURL（任意）")}>
        <AppFieldInput
          value={display("ctaUrl")}
          onChange={(e) => onUpdate("ctaUrl", e.target.value)}
          placeholder="https://..."
        />
      </NativeField>
    </div>
  );
}

export function CampaignTimerNativeSettings({
  content,
  onUpdate,
  display,
  updateLocalized,
  isoToLocalInput,
  localInputToIso,
}: LocalizedFieldProps & {
  isoToLocalInput: (value: unknown) => string;
  localInputToIso: (value: string) => string;
}) {
  const tr = useSiteText();
  return (
    <div className="app-native-settings space-y-5">
      <NativeField label={tr("タイトル")}>
        <AppFieldInput
          value={display("title")}
          onChange={(e) => updateLocalized("title", e.target.value)}
          placeholder={tr("キャンペーン名")}
        />
      </NativeField>
      <NativeField label={tr("説明")}>
        <AppFieldTextarea
          value={display("description")}
          onChange={(e) => updateLocalized("description", e.target.value)}
          placeholder={tr("任意")}
          rows={3}
        />
      </NativeField>
      <NativeField label={tr("開始日時")}>
        <AppFieldInput
          type="datetime-local"
          value={isoToLocalInput(content.startAt)}
          onChange={(e) => onUpdate("startAt", localInputToIso(e.target.value))}
        />
      </NativeField>
      <NativeField label={tr("終了日時")}>
        <AppFieldInput
          type="datetime-local"
          value={isoToLocalInput(content.endAt)}
          onChange={(e) => onUpdate("endAt", localInputToIso(e.target.value))}
        />
      </NativeField>
      <NativeToggle
        checked={content.hideBeforeStart === true}
        onChange={(v) => onUpdate("hideBeforeStart", v)}
        label={tr("開始前は非表示")}
      />
      <NativeToggle
        checked={content.hideAfterEnd === true}
        onChange={(v) => onUpdate("hideAfterEnd", v)}
        label={tr("終了後は非表示")}
      />
      <NativeToggle
        checked={content.showSeconds !== false}
        onChange={(v) => onUpdate("showSeconds", v)}
        label={tr("秒を表示")}
      />
      <NativeField label={tr("CTAラベル")}>
        <AppFieldInput
          value={display("ctaLabel")}
          onChange={(e) => onUpdate("ctaLabel", e.target.value)}
          placeholder={tr("詳細を見る")}
        />
      </NativeField>
      <NativeField label="CTA URL">
        <AppFieldInput
          value={display("ctaUrl")}
          onChange={(e) => onUpdate("ctaUrl", e.target.value)}
          placeholder="https://..."
        />
      </NativeField>
    </div>
  );
}

/** Lightweight native chrome around existing menu item editors. */
export function MenuShellNativeSettings({
  title,
  onTitleChange,
  titlePlaceholder,
  children,
}: {
  title: string;
  onTitleChange: (value: string) => void;
  titlePlaceholder: string;
  children: ReactNode;
}) {
  const tr = useSiteText();
  return (
    <div className="app-native-settings space-y-5">
      <NativeField label={tr("タイトル")}>
        <AppFieldInput value={title} onChange={(e) => onTitleChange(e.target.value)} placeholder={titlePlaceholder} />
      </NativeField>
      {children}
    </div>
  );
}
