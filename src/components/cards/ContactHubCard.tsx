"use client";

import type { EditorCard } from "@/components/editor/types";
import { getBodyFontSizeStyle } from "@/components/editor/types";
import { Card } from "@/components/ui/Card";
import { editorInnerRadiusClassName } from "@/components/editor/inner-radius";
import { useClientShell } from "@/components/app-shell/useClientShell";
import { AppSectionHeader } from "@/components/app-shell/primitives";
import { useCardContentEditor } from "./card-content-edit";
import { CardTitleInline, PlainInline } from "./card-inline-fields";
import { NativePhoneIcon } from "./native-guest-icons";

const CONTACT_LABELS = {
  ja: { title: "お問い合わせ", phone: "電話", email: "メール", map: "地図", note: "補足" },
  en: { title: "Contact", phone: "Phone", email: "Email", map: "Map", note: "Note" },
  ko: { title: "문의", phone: "전화", email: "이메일", map: "지도", note: "메모" },
  "zh-TW": { title: "聯絡我們", phone: "電話", email: "電子信箱", map: "地圖", note: "備註" }, zh: { title: "联系我们", phone: "电话", email: "邮箱", map: "地图", note: "备注" },
} as const;

function contactLabels(locale: string | undefined) {
  if (locale === "en" || locale === "ko" || locale === "zh" || locale === "zh-TW") return CONTACT_LABELS[locale];
  return CONTACT_LABELS.ja;
}

export function ContactHubCard({ card, locale = "ja" }: { card: EditorCard; isSelected?: boolean; locale?: string }) {
  const editor = useCardContentEditor(card);
  const { isNativeUi } = useClientShell();
  const c = editor.content;
  const bind = { editable: editor.editable, onActivate: editor.onActivate };
  const labels = contactLabels(locale);
  const title = typeof c.title === "string" ? c.title : labels.title;
  const phone = typeof c.phone === "string" ? c.phone : "";
  const email = typeof c.email === "string" ? c.email : "";
  const lineUrl = typeof c.lineUrl === "string" ? c.lineUrl : "";
  const mapUrl = typeof c.mapUrl === "string" ? c.mapUrl : "";
  const note = typeof c.note === "string" ? c.note : "";

  const rowClass = `${editorInnerRadiusClassName} block border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700`;

  const rows: { key: string; label: string; value: string; field: "phone" | "email" | "lineUrl" | "mapUrl" }[] = [
    { key: "phone", label: labels.phone, value: phone, field: "phone" },
    { key: "email", label: labels.email, value: email, field: "email" },
    { key: "line", label: "LINE", value: lineUrl, field: "lineUrl" },
    { key: "map", label: labels.map, value: mapUrl, field: "mapUrl" },
  ];
  const visibleRows = rows.filter((row) => row.value.trim() && !/^https?:\/\/$/i.test(row.value.trim()));

  if (isNativeUi) {

    return (
      <div className="app-native-section app-native-guest-card">
        <AppSectionHeader title={title || labels.title} icon={<NativePhoneIcon />} />
        <div className="space-y-2" style={getBodyFontSizeStyle()}>
          {visibleRows.map((row) => (
            <div key={row.key} className="app-native-contact-row">
              <span className="shrink-0 text-xs font-bold opacity-70">{row.label}</span>
              <span className="min-w-0 flex-1 truncate">
                <PlainInline
                  value={row.value}
                  onSave={(v) => editor.setPlainField(row.field, v)}
                  bind={bind}
                  placeholder={row.label}
                  className="text-[var(--app-tile-text)]"
                />
              </span>
            </div>
          ))}
        </div>
        {(bind.editable || note) ? (
          <p className="text-xs text-[var(--app-text-muted)]" style={getBodyFontSizeStyle()}>
            <PlainInline
              value={note}
              onSave={(v) => editor.setPlainField("note", v)}
              bind={bind}
              multiline
              className="block w-full min-h-[1lh] text-xs text-[var(--app-text-muted)]"
              placeholder={labels.note}
            />
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <Card padding="md">
      <CardTitleInline title={title} onSave={(v) => editor.setPlainField("title", v)} placeholder={labels.title} bind={bind} />
      <div className="mt-3 space-y-2 text-sm" style={getBodyFontSizeStyle()}>
        {visibleRows.map((row) => (
          <div key={row.key} data-block-body="" data-inner-surface className={rowClass}>
            {row.label}:{" "}
            <PlainInline
              value={row.value}
              onSave={(value) => editor.setPlainField(row.field, value)}
              bind={bind}
            />
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-500" style={getBodyFontSizeStyle()}>
        <PlainInline
          value={note}
          onSave={(v) => editor.setPlainField("note", v)}
          bind={bind}
          multiline
          className="block w-full min-h-[1lh] text-xs text-slate-500"
          placeholder={labels.note}
        />
      </p>
    </Card>
  );
}
