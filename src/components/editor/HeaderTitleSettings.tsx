"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { EDITOR_FONT_OPTIONS } from "@/lib/editor-font-options";
import { useEditor2Store } from "./store";
import { StyleStepSlider, type StyleChoiceOption } from "./StyleChoiceBar";

const HEADER_SIZE_CHOICES: StyleChoiceOption[] = [
  { value: "xs", label: "12", ariaLabel: "12px", title: "12px" },
  { value: "sm", label: "14", ariaLabel: "14px", title: "14px" },
  { value: "", label: "標準", ariaLabel: "標準（15px）", title: "標準 15px" },
  { value: "lg", label: "18", ariaLabel: "18px", title: "18px" },
  { value: "xl", label: "20", ariaLabel: "20px", title: "20px" },
  { value: "2xl", label: "24", ariaLabel: "24px", title: "24px" },
];

const labelClass = "mb-1.5 block text-xs font-medium text-slate-500";
const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-800 outline-none focus:border-slate-400";

/** Page header title (the name above the blocks) — font and size, saved with the page. */
export function HeaderTitleSettings() {
  const tr = useSiteText();
  const fontFamily = useEditor2Store((s) => s.headerTitleFontFamily);
  const fontSize = useEditor2Store((s) => s.headerTitleFontSize);
  const setHeaderTitleStyle = useEditor2Store((s) => s.setHeaderTitleStyle);

  return (
    <div className="space-y-2.5">
      <div>
        <label className={labelClass} htmlFor="header-title-font">
          {tr("フォント")}
        </label>
        <select
          id="header-title-font"
          value={fontFamily}
          onChange={(e) => setHeaderTitleStyle({ fontFamily: e.target.value })}
          className={inputClass}
          style={fontFamily ? { fontFamily } : undefined}
        >
          {EDITOR_FONT_OPTIONS.map((opt) => (
            <option key={opt.label + opt.value} value={opt.value} style={opt.value ? { fontFamily: opt.value } : undefined}>
              {tr(opt.label)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <span className={labelClass}>{tr("フォントサイズ")}</span>
        <StyleStepSlider
          ariaLabel={tr("ヘッダータイトルのフォントサイズ")}
          options={HEADER_SIZE_CHOICES}
          value={fontSize}
          onChange={(next) => setHeaderTitleStyle({ fontSize: next })}
        />
      </div>
    </div>
  );
}
