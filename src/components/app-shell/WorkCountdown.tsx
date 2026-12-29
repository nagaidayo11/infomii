"use client";

import { useEffect, useState } from "react";
import { useSiteLanguage } from "@/components/SiteLanguage";

// Interpret only an explicit calendar date. Never use publish times or visibility rules.
function workDay(title: string) {
  const match = title.match(/(?:^|\D)(20\d\d)(?:[-/.]|年)(\d{1,2})(?:[-/.]|月)(\d{1,2})(?!\d)/);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.getTime();
}

export function WorkCountdown({ title }: { title: string }) {
  const language = useSiteLanguage();
  const day = workDay(title);
  const [today, setToday] = useState<number>();
  useEffect(() => {
    if (day == null) return;
    let timer: number;
    function refresh() {
      window.clearTimeout(timer);
      const now = new Date();
      setToday(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
      timer = window.setTimeout(refresh, now.setHours(24, 0, 0, 0) - Date.now() + 50);
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [day]);
  if (day == null || today == null || day < today) return null;
  const n = (day - today) / 86400000;
  const labels = {
    ja: n ? `あと${n}日` : "今日",
    en: n ? `${n} day${n === 1 ? "" : "s"} to go` : "Today",
    ko: n ? `D-${n}` : "오늘",
    zh: n ? `还有 ${n} 天` : "今天",
    "zh-TW": n ? `還有 ${n} 天` : "今天",
  };
  return <span className="craft-countdown">{labels[language]}</span>;
}
