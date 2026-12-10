import { nanoid } from "nanoid";
import type { PageBlock } from "@/components/page-editor/types";

export type GalleryTemplateId = "hotel-basic" | "ryokan" | "resort" | "minpaku";

export type GalleryTemplate = {
  id: GalleryTemplateId;
  name: string;
  description: string;
  previewImage: string;
  /** 自動で含まれるページ構成（カードに表示） */
  pages: string[];
  accent: string;
  industry: string;
  useCase: string;
  tone: string;
  mustIncludeElements: string[];
  forbiddenElements: string[];
  imagePromptSeed: string;
  recommendedPlan: "free" | "pro" | "business";
};

/**
 * テンプレート4種。適用で館内案内・WiFi・朝食・チェックアウト・周辺観光の構成が入ります。
 */
export const GALLERY_TEMPLATES: GalleryTemplate[] = [
  {
    id: "hotel-basic",
    name: "ホテル基本",
    description: "シティホテル向けの標準テンプレートです。各セクションの文言を編集してご利用ください。",
    previewImage:
      "/templates/previews/business/case-business-hotel.jpg",
    pages: ["館内案内", "WiFi", "朝食", "チェックアウト", "周辺観光"],
    accent: "from-slate-600 to-slate-800",
    industry: "ホテル",
    useCase: "館内案内",
    tone: "実用",
    mustIncludeElements: ["館内", "フロント", "客室"],
    forbiddenElements: ["ビーチ", "温泉露天"],
    imagePromptSeed: "city hotel lobby information display, practical clean composition",
    recommendedPlan: "pro",
  },
  {
    id: "ryokan",
    name: "旅館",
    description: "旅館・和宿向け。おもてなしと館内の流れが伝わる構成です。",
    previewImage:
      "/templates/previews/ryokan/hotel-ryokan-omotenashi.jpg",
    pages: ["館内案内", "WiFi", "朝食", "チェックアウト", "周辺観光"],
    accent: "from-amber-700 to-stone-800",
    industry: "旅館",
    useCase: "おもてなし案内",
    tone: "和風",
    mustIncludeElements: ["和室", "温泉", "旅館"],
    forbiddenElements: ["高層ビル", "ネオン街"],
    imagePromptSeed: "traditional ryokan entrance and tatami atmosphere",
    recommendedPlan: "pro",
  },
  {
    id: "resort",
    name: "リゾートホテル",
    description: "リゾート施設向け。アクティビティや周辺情報を足しやすい構成です。",
    previewImage:
      "/templates/previews/resort/case-resort-stay.jpg",
    pages: ["館内案内", "WiFi", "朝食", "チェックアウト", "周辺観光"],
    accent: "from-cyan-600 to-teal-700",
    industry: "リゾートホテル",
    useCase: "滞在体験案内",
    tone: "開放的",
    mustIncludeElements: ["プール", "海", "リゾート"],
    forbiddenElements: ["会議室中心"],
    imagePromptSeed: "resort hotel poolside and sunny vacation mood",
    recommendedPlan: "business",
  },
  {
    id: "minpaku",
    name: "民泊",
    description: "民泊・一棟貸し向け。ハウスルールと周辺をまとめやすい構成です。",
    previewImage:
      "/templates/previews/airbnb/hotel-airbnb-house-guide.jpg",
    pages: ["館内案内", "WiFi", "朝食", "チェックアウト", "周辺観光"],
    accent: "from-violet-600 to-indigo-800",
    industry: "民泊",
    useCase: "セルフ利用案内",
    tone: "カジュアル",
    mustIncludeElements: ["リビング", "キッチン", "セルフチェックイン"],
    forbiddenElements: ["大規模ロビー"],
    imagePromptSeed: "cozy airbnb living room with self check-in guide feel",
    recommendedPlan: "free",
  },
];

export function evaluateTemplateImageConsistency(template: GalleryTemplate): number {
  const source = `${template.name} ${template.description} ${template.previewImage}`.toLowerCase();
  const positiveMatches = template.mustIncludeElements.filter((k) => source.includes(k.toLowerCase())).length;
  const negativeMatches = template.forbiddenElements.filter((k) => source.includes(k.toLowerCase())).length;
  const posScore = (positiveMatches / Math.max(1, template.mustIncludeElements.length)) * 80;
  const negPenalty = (negativeMatches / Math.max(1, template.forbiddenElements.length)) * 40;
  return Math.max(0, Math.min(100, Math.round(20 + posScore - negPenalty)));
}

export function evaluateTemplateMismatchReason(template: GalleryTemplate): string {
  const source = `${template.name} ${template.description} ${template.previewImage}`.toLowerCase();
  const mustMisses = template.mustIncludeElements.filter((k) => !source.includes(k.toLowerCase()));
  const forbiddenHits = template.forbiddenElements.filter((k) => source.includes(k.toLowerCase()));
  if (forbiddenHits.length > 0) return `禁止要素混入: ${forbiddenHits.join(" / ")}`;
  if (mustMisses.length > 0) return `必須要素不足: ${mustMisses.join(" / ")}`;
  return "タイトルと画像の整合は概ね良好";
}

function nid() {
  return nanoid(8);
}

/**
 * テンプレート適用時にキャンバスへ流し込むブロック一式。
 * 館内案内 → WiFi → 朝食 → チェックアウト → 周辺観光 の順で並びます。
 */
export function buildBlocksForTemplate(templateId: GalleryTemplateId): PageBlock[] {
  const heroCopy: Record<
    GalleryTemplateId,
    { title: string; lead: string }
  > = {
    "hotel-basic": {
      title: "館内案内",
      lead: "ご滞在に役立つ情報をまとめました。各項目からご確認ください。",
    },
    ryokan: {
      title: "館内案内",
      lead: "旅館のご利用について、WiFi・お食事・チェックアウト・周辺までご案内します。",
    },
    resort: {
      title: "館内案内",
      lead: "リゾート内のご案内です。WiFi・朝食・チェックアウト・周辺観光をご確認ください。",
    },
    minpaku: {
      title: "館内案内",
      lead: "民泊のご利用案内です。WiFi・朝食の扱い・チェックアウト・周辺情報を編集してご利用ください。",
    },
  };
  const hero = heroCopy[templateId];
  const preview =
    GALLERY_TEMPLATES.find((t) => t.id === templateId)?.previewImage ?? "";

  const blocks: PageBlock[] = [];

  blocks.push({
    id: nid(),
    type: "image",
    src: preview,
    alt: hero.title,
  });
  blocks.push({ id: nid(), type: "text", content: hero.title });
  blocks.push({ id: nid(), type: "text", content: hero.lead });

  // WiFi
  blocks.push({ id: nid(), type: "divider" });
  blocks.push({ id: nid(), type: "text", content: "WiFi" });
  blocks.push({
    id: nid(),
    type: "wifi",
    ssid: "Guest-WiFi",
    password: "（編集してください）",
    label: "SSID・パスワード",
  });
  blocks.push({
    id: nid(),
    type: "text",
    content:
      "客室カードや備品に記載の情報を転記するか、フロント案内に差し替えてください。",
  });
  blocks.push({
    id: nid(),
    type: "button",
    label: "WiFi情報",
    href: "#wifi",
  });

  // 朝食
  blocks.push({ id: nid(), type: "divider" });
  blocks.push({ id: nid(), type: "text", content: "朝食" });
  blocks.push({
    id: nid(),
    type: "breakfast",
    title: "朝食",
    time: "7:00-9:30",
    place: "1F レストラン",
    note: "形式・会場は編集してください",
  });
  blocks.push({
    id: nid(),
    type: "text",
    content:
      "ビュッフェ・和食・簡易軽食など、提供内容に合わせて編集してください。",
  });
  blocks.push({
    id: nid(),
    type: "button",
    label: "朝食のご案内",
    href: "#breakfast",
  });

  // チェックアウト
  blocks.push({ id: nid(), type: "divider" });
  blocks.push({ id: nid(), type: "text", content: "チェックアウト" });
  blocks.push({
    id: nid(),
    type: "checkout",
    title: "チェックアウト",
    time: "11:00",
    note: "鍵返却・ゴミ出しなど施設ルールに合わせて編集してください",
  });
  blocks.push({
    id: nid(),
    type: "text",
    content:
      "チェックアウト時刻・返却物・追加料金の有無を記載してください。",
  });
  blocks.push({
    id: nid(),
    type: "button",
    label: "チェックアウトのご案内",
    href: "#checkout",
  });

  // 周辺観光
  blocks.push({ id: nid(), type: "divider" });
  blocks.push({ id: nid(), type: "text", content: "周辺観光" });
  blocks.push({
    id: nid(),
    type: "map",
    address: "住所を入力してください",
  });
  blocks.push({
    id: nid(),
    type: "text",
    content:
      "近隣の観光スポット・コンビニ・駅・アクセス方法などを追記できます。",
  });
  blocks.push({
    id: nid(),
    type: "button",
    label: "周辺マップ",
    href: "#map",
  });

  return blocks;
}
