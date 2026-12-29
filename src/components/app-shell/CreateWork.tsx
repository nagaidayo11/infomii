"use client";

import { useState } from "react";
import { useSiteLanguage, useSiteText } from "@/components/SiteLanguage";
import { GeneratePageFromDescription } from "@/components/ai/GeneratePageFromDescription";
import { PlanLimitModal } from "@/components/plan-limit/PlanLimitModal";
import { TabDrawing } from "./icons/TabDrawing";
import { AppShellLink } from "./AppShellLink";
import { AppBottomSheet } from "./primitives/AppBottomSheet";
import { useBlankWork } from "./useBlankWork";

const labels = {
  ja: ["つくる", "白紙からつくる", "AIとつくる"],
  en: ["Create", "Start from scratch", "Create with AI"],
  ko: ["만들기", "빈 페이지로 시작", "AI로 만들기"],
  zh: ["创建", "从空白页开始", "用 AI 创建"],
  "zh-TW": ["建立", "從空白頁開始", "用 AI 建立"],
};

export function CreateWork() {
  const [screen, setScreen] = useState<"choose" | "ai" | null>(null);
  const lang = useSiteLanguage();
  const [create, blank, ai] = labels[lang];
  const tr = useSiteText();
  const { limitPlan, creating, handleCreate, planLimitModalOpen, setPlanLimitModalOpen } = useBlankWork();
  return (
    <>
      <button type="button" className="craft-create ui-pop-tap" onClick={() => setScreen("choose")} aria-haspopup="dialog">
        <span aria-hidden>＋</span>{create}
      </button>
      <AppBottomSheet open={!!screen} title={screen === "ai" ? ai : create} onClose={() => setScreen(null)} size={screen === "ai" ? "comfortable" : "compact"}>
        {screen === "ai" ? <GeneratePageFromDescription variant="app" /> : (
          <div className="craft-choices">
            <AppShellLink href="/templates" onClick={() => setScreen(null)}>
              <span className="craft-choice-icon" aria-hidden><TabDrawing tab="templates" /></span>
              {tr("テンプレートを選ぶ")}
            </AppShellLink>
            <button type="button" disabled={creating} onClick={() => { setScreen(null); void handleCreate(); }}>
              <span className="craft-choice-icon" aria-hidden>
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z" fill="#fff7ed" />
                  <path d="M14 3v6h6M8 14h8m-8 3h5" />
                </svg>
              </span>
              {blank}
            </button>
            <button type="button" onClick={() => setScreen("ai")}>
              <span className="craft-choice-icon" aria-hidden>
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10 4c.8 4.2 2.8 6.2 7 7-4.2.8-6.2 2.8-7 7-.8-4.2-2.8-6.2-7-7 4.2-.8 6.2-2.8 7-7Z" fill="#ede2ff" />
                  <path d="M19 3v6m-3-3h6m-4 9v5m-2.5-2.5h5" />
                </svg>
              </span>
              {ai}
            </button>
          </div>
        )}
      </AppBottomSheet>
      <PlanLimitModal currentPlan={limitPlan} open={planLimitModalOpen} onClose={() => setPlanLimitModalOpen(false)} />
    </>
  );
}
