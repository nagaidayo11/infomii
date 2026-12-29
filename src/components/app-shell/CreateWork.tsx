"use client";

import { useState } from "react";
import { useSiteLanguage, useSiteText } from "@/components/SiteLanguage";
import { GeneratePageFromDescription } from "@/components/ai/GeneratePageFromDescription";
import { PlanLimitModal } from "@/components/plan-limit/PlanLimitModal";
import { getCurrentUserHotelRole } from "@/lib/storage";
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
  const [editable, setEditable] = useState<boolean | null>(null);
  const lang = useSiteLanguage();
  const [create, blank, ai] = labels[lang];
  const tr = useSiteText();
  const { creating, handleCreate, planLimitModalOpen, setPlanLimitModalOpen } = useBlankWork();
  function open() {
    setScreen("choose");
    setEditable(null);
    getCurrentUserHotelRole().then(role => setEditable(!!role && role !== "viewer")).catch(() => setEditable(false));
  }
  return (
    <>
      <button type="button" className="craft-create ui-pop-tap" onClick={open} aria-haspopup="dialog">
        <span aria-hidden>＋</span>{create}
      </button>
      <AppBottomSheet open={!!screen} title={screen === "ai" ? ai : create} onClose={() => setScreen(null)}>
        {screen === "ai" ? <GeneratePageFromDescription variant="app" /> : (
          <div className="craft-choices">
            <AppShellLink href="/templates" onClick={() => setScreen(null)}><i aria-hidden>❀</i>{tr("テンプレートを選ぶ")}</AppShellLink>
            <button disabled={!editable || creating} onClick={() => { setScreen(null); void handleCreate(); }}><i aria-hidden>✎</i>{blank}</button>
            <button disabled={!editable} onClick={() => setScreen("ai")}><i aria-hidden>✦</i>{ai}</button>
            {editable === false && <p>{{ ja:"編集権限を確認できません", en:"Editing access unavailable", ko:"편집 권한을 확인할 수 없습니다", zh:"无法确认编辑权限", "zh-TW":"無法確認編輯權限" }[lang]}</p>}
          </div>
        )}
      </AppBottomSheet>
      <PlanLimitModal open={planLimitModalOpen} onClose={() => setPlanLimitModalOpen(false)} />
    </>
  );
}
