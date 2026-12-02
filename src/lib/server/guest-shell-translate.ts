import type { SupabaseClient } from "@supabase/supabase-js";
import {
  guestShellLabelNeedsTranslation,
  getGuestShellLabelJa,
  withGuestShellLabelTranslation,
  type GuestShellConfig,
  type GuestShellTab,
} from "@/lib/guest-shell";
import { getConnectionRootPageIdForPage } from "@/lib/page-guest-shell";

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const MODEL_CANDIDATES = ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4.1-nano"] as const;

type Translation = { en: string; zh: string; ko: string };

function tabsNeedingTranslation(config: GuestShellConfig): GuestShellTab[] {
  return config.tabs.filter((tab) => guestShellLabelNeedsTranslation(tab.label, tab.labelTranslatedFrom));
}

async function translateFooterLabels(texts: string[]): Promise<Map<string, Translation> | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || texts.length === 0) return null;
  const prompt = `次の日本語テキスト一覧を、英語・中国語（簡体字）・韓国語に翻訳してください。
フッターの短いメニュー名です。自然で短い表現にしてください。必ずJSONのみを返し、説明やマークダウンは出力しないでください。
入力のiをそのまま維持し、件数を減らしたり並びを変えたりしないでください。

入力:
${JSON.stringify(texts.map((t, i) => ({ i, ja: t })))}

出力形式（このJSONのみ）:
{
  "items": [
    { "i": 0, "en": "English", "zh": "中文", "ko": "한국어" }
  ]
}`;

  for (const model of MODEL_CANDIDATES) {
    try {
      const res = await fetch(OPENAI_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.3,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const raw = data.choices?.[0]?.message?.content?.trim() ?? "";
      const trimmed = raw.trim();
      const codeBlock = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
      const parsed = JSON.parse(codeBlock ? codeBlock[1].trim() : trimmed) as {
        items?: Array<{ i?: number; en?: string; zh?: string; ko?: string }>;
      };
      const items = Array.isArray(parsed.items) ? parsed.items : [];
      const map = new Map<string, Translation>();
      for (const item of items) {
        if (typeof item.i !== "number") continue;
        const source = texts[item.i];
        if (!source || typeof item.en !== "string" || typeof item.zh !== "string" || typeof item.ko !== "string") {
          continue;
        }
        map.set(source, { en: item.en.trim(), zh: item.zh.trim(), ko: item.ko.trim() });
      }
      if (map.size === texts.length) return map;
    } catch {
      /* try the next model */
    }
  }
  return null;
}

async function persistHealedShell(
  supabase: SupabaseClient,
  page: { id: string; hotel_id: string | null },
  healed: GuestShellConfig,
): Promise<void> {
  const { data: pageRow } = await supabase.from("pages").select("guest_shell").eq("id", page.id).maybeSingle();
  if (pageRow && (pageRow as { guest_shell?: unknown }).guest_shell != null) {
    await supabase.from("pages").update({ guest_shell: healed }).eq("id", page.id);
    return;
  }
  const hotelId = page.hotel_id;
  if (!hotelId) return;
  const { rootPageId } = await getConnectionRootPageIdForPage(supabase, hotelId, page.id);
  if (rootPageId !== page.id) {
    const { data: rootRow } = await supabase.from("pages").select("guest_shell").eq("id", rootPageId).maybeSingle();
    if (rootRow && (rootRow as { guest_shell?: unknown }).guest_shell != null) {
      await supabase.from("pages").update({ guest_shell: healed }).eq("id", rootPageId);
      return;
    }
  }
  const { data: hotelRow } = await supabase.from("hotels").select("guest_shell").eq("id", hotelId).maybeSingle();
  if (hotelRow && (hotelRow as { guest_shell?: unknown }).guest_shell != null) {
    await supabase.from("hotels").update({ guest_shell: healed }).eq("id", hotelId);
  }
}

/**
 * Translate footer labels that are still the stock ホーム / フロント / FAQ copy
 * (or missing en/zh/ko) and store them on the shell that guests actually read.
 * Block content is translated the same way at preview and publish.
 */
export async function healStoredGuestShellLabels(
  supabase: SupabaseClient,
  page: { id: string; hotel_id: string | null },
  config: GuestShellConfig,
): Promise<GuestShellConfig> {
  const pending = tabsNeedingTranslation(config);
  if (pending.length === 0) return config;
  const texts = Array.from(
    new Set(
      pending
        .map((tab) => getGuestShellLabelJa(tab.label).trim())
        .filter((ja) => ja.length >= 2),
    ),
  );
  const translated = await translateFooterLabels(texts);
  if (!translated) return config;
  const healed: GuestShellConfig = {
    ...config,
    tabs: config.tabs.map((tab) => {
      if (!guestShellLabelNeedsTranslation(tab.label, tab.labelTranslatedFrom)) return tab;
      const ja = getGuestShellLabelJa(tab.label).trim();
      const result = translated.get(ja);
      if (!result) return tab;
      return withGuestShellLabelTranslation(tab, result);
    }),
  };
  try {
    await persistHealedShell(supabase, page, healed);
  } catch {
    /* Still show the fresh translations for this request. */
  }
  return healed;
}
