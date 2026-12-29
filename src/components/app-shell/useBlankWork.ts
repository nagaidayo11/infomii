"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { PlanLimitTier } from "@/lib/plan-limits";
import { withAppClientQuery } from "@/lib/app-href";
import { createBlankPage, getCurrentUserHotelRole, PAGE_LIMIT_REACHED } from "@/lib/storage";
import { useAppDialog } from "./AppDialogProvider";
import { useAppToast } from "./AppToastProvider";

export function useBlankWork() {
  const router = useRouter();
  const { prompt } = useAppDialog();
  const { showToast } = useAppToast();
  const [creating, setCreating] = useState(false);
  const [planLimitModalOpen, setPlanLimitModalOpen] = useState(false);
  const [limitPlan, setLimitPlan] = useState<PlanLimitTier>();
  const createBusyRef = useRef(false);
  async function handleCreate() {
    if (createBusyRef.current) return;
    const entered = await prompt({
      title: "新しい作品",
      message: "作りたい作品の名前を入力してください",
      placeholder: "例: 京都2泊3日のしおり",
      confirmLabel: "作成",
    });
    if (entered == null) return;
    const title = entered.trim();
    if (!title) return;
    createBusyRef.current = true;
    setCreating(true);
    try {
      const role = await getCurrentUserHotelRole();
      if (role === "viewer") throw new Error("閲覧権限のため、ページの作成・編集はできません。オーナーに編集権限の付与を依頼してください。");
      if (!role) throw new Error("ログインが必要です");
      const id = await createBlankPage(title);
      if (!id) throw new Error();
      router.push(withAppClientQuery(`/editor/${id}`));
    } catch (e) {
      const err = e as Error & { code?: string; plan?: PlanLimitTier };
      if (err.code === PAGE_LIMIT_REACHED) {
        setLimitPlan(err.plan);
        setPlanLimitModalOpen(true);
      }
      else showToast(err.message || "作成に失敗しました", "error");
    } finally {
      createBusyRef.current = false;
      setCreating(false);
    }
  }
  return { limitPlan, creating, handleCreate, planLimitModalOpen, setPlanLimitModalOpen };
}
