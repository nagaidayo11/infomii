"use client";

import { useState } from "react";
import { useSiteLanguage, useSiteText } from "@/components/SiteLanguage";
import { useEditor2Store, canColor } from "../editor/store";
import { AppBottomSheet } from "./primitives/AppBottomSheet";

const copy = {
  ja: ["配色", "完成イメージ", "文字と背景の色をまとめて変更します。写真やボタンはそのままです。", "空", "すみれ", "桃", "杏", "ミント"],
  en: ["Colors", "Preview", "Change text and background colors together. Photos and buttons stay as they are.", "Sky", "Violet", "Peach", "Apricot", "Mint"],
  ko: ["색상", "미리보기", "글자색과 배경색을 함께 변경합니다. 사진과 버튼은 그대로 유지됩니다.", "하늘", "보라", "복숭아", "살구", "민트"],
  zh: ["配色", "预览", "同时更改文字和背景颜色，保留照片和按钮。", "天空蓝", "紫罗兰", "桃粉", "杏色", "薄荷绿"],
  "zh-TW": ["配色", "預覽", "一起變更文字和背景顏色，保留照片與按鈕。", "天空藍", "紫羅蘭", "桃粉", "杏色", "薄荷綠"],
};
const palettes = [
  ["#215880","#324e62","#eaf6ff"],
  ["#60428c","#504464","#f4edff"],
  ["#953d52","#64414a","#fff0f2"],
  ["#894311","#654838","#fff3df"],
  ["#125f54","#30534e","#e3f9ef"],
];

function HistoryArrow({ redo = false }: { redo?: boolean }) {
  return (
    <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" style={{ transform: redo ? "scaleX(-1)" : undefined }}>
      <path d="M8 5 3 10l5 5M4 10h9q7 0 7 8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" fill="none" />
    </svg>
  );
}

export function CraftTools({ preview, disabled }: { preview: () => void; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [colors, view, hint, ...names] = copy[useSiteLanguage()];
  const tr = useSiteText();
  const store = useEditor2Store;
  const undo = useEditor2Store(s => s.historyPast.length > 0);
  const redo = useEditor2Store(s => s.historyFuture.length > 0);
  const canPaint = useEditor2Store(s => s.cards.some(card => canColor(card.type)));
  return (
    <div className="craft-tools">
      <button disabled={!undo} aria-label={tr("元に戻す")} onClick={() => store.getState().undo()}><HistoryArrow /></button>
      <button disabled={!redo} aria-label={tr("やり直す")} onClick={() => store.getState().redo()}><HistoryArrow redo /></button>
      <button disabled={!canPaint} onClick={() => setOpen(true)}><i aria-hidden />{colors}</button>
      <button disabled={disabled} onClick={preview}>{view} ↗</button>
      <AppBottomSheet open={open} title={colors} onClose={() => setOpen(false)}>
        <p className="px-4 py-2 text-sm">{hint}</p>
        <div className="craft-swatches">
          {palettes.map(([titleColor, textColor, backgroundColor], i) => (
            <button key={titleColor} style={{ color: titleColor, backgroundColor }} onClick={() => {
              store.getState().applyCardPalette({ titleColor, textColor, backgroundColor });
              setOpen(false);
            }}><b aria-hidden>Aa</b>{names[i]}</button>
          ))}
        </div>
      </AppBottomSheet>
    </div>
  );
}
