"use client";

import { useCardText } from "@/components/locale-context";

import { useMemo } from "react";
import type { EditorCard } from "@/components/editor/types";
import { getTitleFontSizeStyle, getBodyFontSizeStyle } from "@/components/editor/types";
import { editorInnerRadiusClassName } from "@/components/editor/inner-radius";
import { Card } from "@/components/ui/Card";
import { useCardContentEditor } from "./card-content-edit";
import { CardTitleInline, PlainInline } from "./card-inline-fields";

type NoticeTickerCardProps = {
  card: EditorCard;
  isSelected?: boolean;
  locale?: string;
};

type Speed = "slow" | "normal" | "fast";

const DURATION_BY_SPEED: Record<Speed, number> = {
  slow: 24,
  normal: 16,
  fast: 10,
};

export function NoticeTickerCard({ card }: NoticeTickerCardProps) {
  const tr = useCardText();
  const editor = useCardContentEditor(card);
  const content = editor.content;
  const bind = { editable: editor.editable, onActivate: editor.onActivate };
  const title = typeof content.title === "string" ? content.title : tr("お知らせ");
  const speed = content.speed === "slow" || content.speed === "fast" ? content.speed : "normal";
  const pauseOnHover = content.pauseOnHover !== false;
  const items = useMemo(
    () =>
      (Array.isArray(content.items) ? content.items : [])
        .map((it) => (typeof it === "string" ? it : ""))
        .slice(0, 12),
    [content.items],
  );
  const line = items.filter((it) => it.trim().length > 0).join("   •   ");
  const shouldAnimate = line.length > 0 && !bind.editable;

  return (
    <Card padding="md">
      <CardTitleInline
        title={title}
        onSave={(v) => editor.setPlainField("title", v)}
        placeholder="お知らせ"
        bind={bind}
      />
      <div
        data-inner-surface
        className={`mt-3 overflow-hidden border border-slate-200 bg-slate-50 px-3 py-2 ${editorInnerRadiusClassName}`}
        style={getBodyFontSizeStyle()}
      >
        {bind.editable ? (
          <div className="space-y-2">
            {items.length === 0 ? (
              <p className="text-slate-500">{tr("表示するお知らせを追加してください（設定パネル）。")}</p>
            ) : (
              items.map((text, idx) => (
                <p key={idx} className="text-slate-700">
                  <PlainInline
                    value={text}
                    onSave={(v) => editor.setStringArrayItem("items", idx, v)}
                    bind={bind}
                    className="block w-full text-slate-700"
                    placeholder={`${tr("お知らせ")} ${idx + 1}`}
                  />
                </p>
              ))
            )}
          </div>
        ) : shouldAnimate ? (
          <div>
            <div
              data-block-body=""
              className={`whitespace-nowrap text-slate-700 ${pauseOnHover ? "hover:[animation-play-state:paused]" : ""}`}
              style={{
                animation: `noticeTickerMarquee ${DURATION_BY_SPEED[speed]}s linear infinite`,
              }}
            >
              {line}
              {"   •   "}
              {line}
            </div>
          </div>
        ) : (
          <p className="text-slate-500">{tr("表示するお知らせを追加してください。")}</p>
        )}
      </div>
    </Card>
  );
}
