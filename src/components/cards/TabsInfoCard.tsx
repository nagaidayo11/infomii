"use client";

import { useCardText } from "@/components/locale-context";

import { BRAND_ACCENT } from "@/lib/brand-accent";

import { useMemo, useState } from "react";
import type {EditorCard} from "@/components/editor/types";
import { getTitleFontSizeStyle, getBodyFontSizeStyle } from "@/components/editor/types";
import { EditorCoverImage } from "@/components/editor/EditorCoverImage";
import { InlineEditable } from "@/components/editor/InlineEditable";
import { readTabsInfoImageWidthMode } from "@/lib/editor/card-width-mode";
import { useCardContentEditor } from "./card-content-edit";
import { PlainInline } from "./card-inline-fields";
import { useGuestPageHref } from "@/lib/use-guest-page-href";
import { resolveCardNavigationHref } from "@/lib/editor/card-navigation";

type TabsInfoCardProps = {
  card: EditorCard;
  isSelected?: boolean;
  locale?: string;
};

function TabPanelImage({
  src,
  alt,
  fullBleed,
  href,
}: {
  src: string;
  alt: string;
  fullBleed: boolean;
  href: string;
}) {
  const className = "pres-tabs__media" + (fullBleed ? " pres-tabs__media--bleed" : "");
  const image = (
    <EditorCoverImage
      src={src}
      alt={alt}
      sizes={fullBleed ? "100vw" : "480px"}
      className="object-cover object-center"
    />
  );
  if (!href) return <div className={className}>{image}</div>;
  return (
    <a href={href} className={className + " block"} onClick={(e) => e.stopPropagation()}>
      {image}
    </a>
  );
}

type TabItem = {
  label?: string;
  body?: string;
  imageSrc?: string;
  linkEnabled?: boolean;
  linkType?: string;
  href?: string;
};

export function TabsInfoCard({ card }: TabsInfoCardProps) {
  const tr = useCardText();
  const editor = useCardContentEditor(card);
  const resolveGuestHref = useGuestPageHref();
  const content = editor.content;
  const bind = { editable: editor.editable, onActivate: editor.onActivate };
  const title = typeof content.title === "string" ? content.title : tr("案内");
  const accent =
    typeof content.accentColor === "string" && content.accentColor.trim()
      ? content.accentColor.trim()
      : BRAND_ACCENT;
  const imageFullBleed = readTabsInfoImageWidthMode(content) === "full";
  const defaultIndexRaw = Number(content.defaultIndex);
  const tabs = useMemo(
    () =>
      ((Array.isArray(content.tabs) ? content.tabs : []) as TabItem[])
        .map((t) => ({
          label: typeof t?.label === "string" && t.label.trim() ? t.label : "タブ",
          body: typeof t?.body === "string" ? t.body : "",
          imageSrc: typeof t?.imageSrc === "string" ? t.imageSrc : "",
          linkEnabled: t?.linkEnabled === true,
          linkType: typeof t?.linkType === "string" ? t.linkType : undefined,
          href: typeof t?.href === "string" ? t.href : "",
        }))
        .slice(0, 8),
    [content.tabs],
  );
  const defaultIndex =
    Number.isFinite(defaultIndexRaw) && defaultIndexRaw >= 0
      ? Math.min(defaultIndexRaw, Math.max(0, tabs.length - 1))
      : 0;
  const [activeIndex, setActiveIndex] = useState(defaultIndex);
  const active = tabs[activeIndex] ?? tabs[0] ?? { label: "タブ", body: "", imageSrc: "" };
  /** When images go edge-to-edge, keep title / tabs / body on the content column. */
  const textInsetClass = imageFullBleed ? "pres-tabs__text-inset" : "";

  return (
    <section
      className="pres-block"
      style={{ ["--pres-accent" as string]: accent }}
      onClick={bind.editable ? bind.onActivate : undefined}
    >
      {(bind.editable || title) ? (
        <h3 className={"pres-block__title " + textInsetClass} style={getTitleFontSizeStyle()}>
          <InlineEditable
            value={title}
            onSave={(v) => editor.setPlainField("title", v)}
            editable={bind.editable}
            onActivate={bind.onActivate}
            className="pres-block__title"
            placeholder="案内"
          />
        </h3>
      ) : null}

      {tabs.length === 0 ? (
        <p className={"text-sm text-slate-500 " + textInsetClass}>
          {tr("タブが未設定です。右パネルの設定から追加してください。")}
        </p>
      ) : (
        <>
          <div
            className={"pres-tabs__bar " + textInsetClass}
            role="tablist"
            aria-label={title || tr("案内")}
          >
            {tabs.map((tab, idx) => (
                <button
                  key={`${tab.label}-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  className="pres-tabs__tab"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex(idx);
                  }}
                >
                  {bind.editable ? (
                    <PlainInline
                      value={tab.label}
                      onSave={(v) => editor.setArrayItemField("tabs", idx, "label", v, false)}
                      bind={bind}
                      className="text-inherit"
                      placeholder="タブ名"
                    />
                  ) : (
                    tab.label
                  )}
                </button>
              ))}
          </div>
          <div
            className={"pres-tabs__panel" + (imageFullBleed ? " pres-tabs__panel--bleed" : "")}
            role="tabpanel"
          >
            {active.imageSrc ? (
              <TabPanelImage
                src={active.imageSrc}
                alt={active.label}
                fullBleed={imageFullBleed}
                href={resolveCardNavigationHref(active, editor.editable, resolveGuestHref)}
              />
            ) : null}
            <p className={"pres-tabs__body " + textInsetClass} style={getBodyFontSizeStyle()}>
              <PlainInline
                value={active.body}
                onSave={(v) =>
                  editor.setArrayItemField("tabs", activeIndex, "body", v, false)
                }
                bind={bind}
                multiline
                className="block w-full min-h-[1lh] whitespace-pre-line"
                placeholder="説明文を設定してください。"
              />
            </p>
          </div>
        </>
      )}
    </section>
  );
}
