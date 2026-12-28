import { DEFAULT_PHONE, DEFAULT_TEL_HREF } from "./default-phone";
import type { InformationBlock } from "@/types/information";

export type IndustryPreset =
  | "hotel_business"
  | "hotel_resort"
  | "ryokan"
  | "restaurant"
  | "cafe"
  | "salon"
  | "clinic"
  | "retail";

export type StarterTemplate = {
  industry: IndustryPreset;
  title: string;
  body: string;
  blocks?: InformationBlock[];
};

type TemplateSection = {
  title: string;
  body: string;
};

type TemplateQuickLink = {
  icon: string;
  label: string;
  link?: string;
  backgroundColor?: string;
};

type TemplateLayoutVariant =
  | "hero"
  | "story"
  | "catalog"
  | "practical"
  | "compact"
  | "timeline";

function buildTemplateBlocks(params: {
  title: string;
  badgeText: string;
  lead: string;
  variant?: TemplateLayoutVariant;
  heroImageUrl?: string;
  quickLinks?: TemplateQuickLink[];
  hours?: Array<[string, string]>;
  pricing?: Array<[string, string]>;
  columns?: {
    leftTitle: string;
    leftText: string;
    rightTitle: string;
    rightText: string;
  };
  sections: TemplateSection[];
  ctaLabel?: string;
  ctaUrl?: string;
}): InformationBlock[] {
  const blocks: InformationBlock[] = [];
  const variant = params.variant ?? "hero";

  const addTitle = () =>
    blocks.push({ id: "title-1", type: "title", text: params.title, textWeight: "semibold", textSize: "lg" });
  const addBadge = () =>
    blocks.push({ id: "badge-1", type: "badge", badgeText: params.badgeText, badgeColor: "#dcfce7", badgeTextColor: "#065f46" });
  const addLead = () => blocks.push({ id: "paragraph-1", type: "paragraph", text: params.lead });
  const addImage = () => {
    if (!params.heroImageUrl) return;
    blocks.push({ id: "image-1", type: "image", url: params.heroImageUrl, spacing: "md" });
  };
  const addQuickLinks = () => {
    if (!params.quickLinks || params.quickLinks.length === 0) return;
    blocks.push({
      id: "icon-row-1",
      type: "iconRow",
      iconRowBackgroundColor: "#f8fafc",
      iconItems: params.quickLinks.map((entry, index) => ({
        id: `icon-item-${index + 1}`,
        icon: entry.icon,
        label: entry.label,
        link: entry.link ?? "",
        nodeId: "",
        backgroundColor: entry.backgroundColor ?? "#ffffff",
      })),
    });
  };
  const addHours = () => {
    if (!params.hours || params.hours.length === 0) return;
    blocks.push({
      id: "hours-1",
      type: "hours",
      hoursItems: params.hours.map(([label, value], index) => ({
        id: `hours-item-${index + 1}`,
        label,
        value,
      })),
    });
  };
  const addPricing = () => {
    if (!params.pricing || params.pricing.length === 0) return;
    blocks.push({
      id: "pricing-1",
      type: "pricing",
      pricingItems: params.pricing.map(([label, value], index) => ({
        id: `pricing-item-${index + 1}`,
        label,
        value,
      })),
    });
  };
  const addColumns = () => {
    if (!params.columns) return;
    blocks.push({
      id: "columns-1",
      type: "columns",
      leftTitle: params.columns.leftTitle,
      leftText: params.columns.leftText,
      rightTitle: params.columns.rightTitle,
      rightText: params.columns.rightText,
      columnsBackgroundColor: "#f8fafc",
    });
  };
  const addSections = () => {
    params.sections.forEach((section, index) => {
      blocks.push({
        id: `section-${index + 1}`,
        type: "section",
        sectionTitle: section.title,
        sectionBody: section.body,
        sectionBackgroundColor: "#f8fafc",
      });
    });
  };
  const addCta = () => {
    if (!params.ctaLabel || !params.ctaUrl) return;
    blocks.push({
      id: "cta-1",
      type: "cta",
      ctaLabel: params.ctaLabel,
      ctaUrl: params.ctaUrl,
      textWeight: "semibold",
      textAlign: "left",
    });
  };

  if (variant === "story") {
    addTitle();
    addLead();
    addImage();
    addSections();
    addQuickLinks();
    addBadge();
    addCta();
    addHours();
    addPricing();
    addColumns();
    return blocks;
  }
  if (variant === "catalog") {
    addTitle();
    addImage();
    addPricing();
    addQuickLinks();
    addSections();
    addBadge();
    addCta();
    addHours();
    addColumns();
    return blocks;
  }
  if (variant === "practical") {
    addBadge();
    addTitle();
    addHours();
    addColumns();
    addSections();
    addQuickLinks();
    addLead();
    addCta();
    addPricing();
    return blocks;
  }
  if (variant === "compact") {
    addBadge();
    addTitle();
    addSections();
    addQuickLinks();
    addLead();
    addCta();
    addHours();
    addPricing();
    return blocks;
  }
  if (variant === "timeline") {
    addTitle();
    addBadge();
    addHours();
    addSections();
    addImage();
    addQuickLinks();
    addLead();
    addCta();
    addPricing();
    addColumns();
    return blocks;
  }
  addTitle();
  addBadge();
  addImage();
  addLead();
  addQuickLinks();
  addHours();
  addPricing();
  addColumns();
  addSections();
  addCta();

  return blocks;
}

export const INDUSTRY_PRESET_LABELS: Record<IndustryPreset, string> = {
  hotel_business: "ホテル（ビジネス）",
  hotel_resort: "ホテル（リゾート）",
  ryokan: "旅館",
  restaurant: "飲食店",
  cafe: "カフェ",
  salon: "サロン",
  clinic: "クリニック",
  retail: "小売店",
};

export const starterTemplates: StarterTemplate[] = [
  {
    industry: "hotel_business",
    title: "【ビジネスホテル】チェックイン・館内総合案内",
    body: "本日はご宿泊ありがとうございます。滞在中のご案内をまとめました。\n\n【チェックイン / チェックアウト】\nチェックイン: 15:00〜24:00\nチェックアウト: 10:00まで\n延長利用: 1時間ごと [料金] 円（空室時のみ）\n\n【館内設備】\nコインランドリー: 2F（24時間）\n自動販売機: 2F / 5F\n製氷機: 5F\n電子レンジ: 2F\n\n【朝食】\n会場: 1F レストラン\n時間: 6:30〜9:30（最終入店 9:00）\n\n【よくあるお問い合わせ】\nWi-Fi: 客室TVの案内画面をご確認ください\nタクシー手配: フロント内線 [番号]\n荷物預かり: 当日中まで対応",
    blocks: buildTemplateBlocks({
      title: "チェックイン・館内総合案内",
      badgeText: "まずはこちらを確認",
      lead: "滞在中に必要な情報を1ページにまとめています。",
      variant: "practical",
      heroImageUrl: "/templates/hotel-business.svg",
      quickLinks: [
        { icon: "svg:wifi", label: "Wi-Fi", link: "/p/wifi" },
        { icon: "svg:washing-machine", label: "ランドリー", link: "/p/laundry" },
        { icon: "svg:utensils", label: "朝食", link: "/p/breakfast" },
      ],
      hours: [
        ["チェックイン", "15:00〜24:00"],
        ["チェックアウト", "10:00まで"],
        ["朝食（1F）", "6:30〜9:30（最終 9:00）"],
      ],
      columns: {
        leftTitle: "アクセス",
        leftText: "駅から徒歩 [分]\nタクシー [分]",
        rightTitle: "駐車場",
        rightText: "平面 [台] / 立体 [台]\n1泊 [料金] 円",
      },
      sections: [
        {
          title: "館内設備",
          body: "コインランドリー: 2F（24時間）\n自動販売機: 2F / 5F\n製氷機: 5F\n電子レンジ: 2F",
        },
        {
          title: "お問い合わせ",
          body: "Wi-Fi案内: 客室TVをご確認ください\nタクシー手配: フロント内線 [番号]\n荷物預かり: 当日中まで対応",
        },
      ],
      ctaLabel: "フロントへ連絡",
      ctaUrl: DEFAULT_TEL_HREF,
    }),
  },
  {
    industry: "hotel_business",
    title: "【ビジネスホテル】深夜到着・セルフチェックイン案内",
    body: `深夜にご到着のお客様向け案内です。\n\n【チェックイン方法】\n1. 入口横タブレットで予約名を入力\n2. 本人確認書類を読み取り\n3. ルームキーを受け取り客室へ\n\n【フロント対応時間】\n有人対応: 7:00〜24:00\n緊急連絡: 内線 [番号] / 外線 ${DEFAULT_PHONE}\n\n【注意事項】\n24:00以降は正面自動ドアが施錠されます\n予約番号が不明な場合は確認メールをご提示ください\n\n【周辺情報】\nコンビニ: 徒歩2分\nコインパーキング: 徒歩1分`,
    blocks: buildTemplateBlocks({
      title: "深夜到着・セルフチェックイン案内",
      badgeText: "深夜到着向け",
      lead: "24:00以降の来館でも迷わないように手順をまとめています。",
      variant: "timeline",
      heroImageUrl: "/templates/hotel-business.svg",
      quickLinks: [
        { icon: "svg:info", label: "本人確認" },
        { icon: "svg:key", label: "ルームキー" },
        { icon: "svg:car", label: "駐車場案内", link: "/p/parking" },
      ],
      sections: [
        { title: "チェックイン手順", body: "1. タブレットで予約名入力\n2. 本人確認書類を読み取り\n3. ルームキーを受け取り客室へ" },
        { title: "フロント対応", body: `有人対応: 7:00〜24:00\n緊急連絡: 内線 [番号] / 外線 ${DEFAULT_PHONE}` },
        { title: "周辺情報", body: "コンビニ: 徒歩2分\nコインパーキング: 徒歩1分" },
      ],
      ctaLabel: "緊急連絡先へ発信",
      ctaUrl: DEFAULT_TEL_HREF,
    }),
  },
  {
    industry: "hotel_business",
    title: "【JP/EN】チェックイン・館内導線（バイリンガル）",
    body: "日本語 / English で同時案内するテンプレです。\n\n【チェックイン / Check-in】\n15:00〜24:00 / 3:00 PM - 12:00 AM\n\n【チェックアウト / Check-out】\n10:00まで / Until 10:00 AM\n\n【Wi-Fi / Internet】\n客室TVをご確認ください / Check your room TV guide\n\n【緊急連絡 / Emergency】\nフロント内線 [番号] / Front desk ext. [number]",
    blocks: buildTemplateBlocks({
      title: "チェックイン / Check-in Guide",
      badgeText: "JP / EN",
      lead: "日本語と英語の案内を1ページで管理できます。",
      variant: "hero",
      heroImageUrl: "/templates/hotel-business.svg",
      quickLinks: [
        { icon: "svg:bell", label: "Front / フロント" },
        { icon: "svg:wifi", label: "Wi-Fi" },
        { icon: "svg:taxi", label: "Taxi / タクシー" },
      ],
      hours: [
        ["チェックイン / Check-in", "15:00〜24:00 / 3:00 PM - 12:00 AM"],
        ["チェックアウト / Check-out", "10:00まで / Until 10:00 AM"],
      ],
      sections: [
        { title: "館内設備 / Facility", body: "ランドリー: 2F / Laundry: 2F\n電子レンジ: 2F / Microwave: 2F" },
        { title: "連絡先 / Contact", body: "フロント内線 [番号] / Front desk ext. [number]" },
      ],
      ctaLabel: "Contact Front Desk",
      ctaUrl: DEFAULT_TEL_HREF,
    }),
  },
  {
    industry: "hotel_business",
    title: "【ホテル共通】トップ案内ハブ（円形アイコン12）",
    body: "トップ画面で使う、アイコン中心の案内メニューです。\n\n【メニュー】\nはじめに / 朝食 / ハッピーアワー / Wi-Fi / 客室案内 / アメニティ / 貸出品・売店 / 客室清掃 / コインランドリー / 電子レンジ / 駐車場 / 宅急便\n\n【使い方】\n各アイコンをタップして詳細ページへ移動してください。",
    blocks: [
      {
        id: "hub-title",
        type: "title",
        text: "ホテルご案内トップ",
        textAlign: "center",
        textWeight: "semibold",
        textSize: "lg",
      },
      {
        id: "hub-heading",
        type: "heading",
        text: "MENU",
        textColor: "#2f5d3d",
        textWeight: "semibold",
        textSize: "lg",
      },
      {
        id: "hub-icons",
        type: "iconRow",
        iconRowBackgroundColor: "#f3f4f6",
        cardRadius: "full",
        iconSize: "lg",
        textAlign: "center",
        iconItems: [
          { id: "hub-1", icon: "svg:info", label: "はじめに", link: "/p/start", backgroundColor: "#ffffff" },
          { id: "hub-2", icon: "svg:utensils", label: "朝食", link: "/p/breakfast", backgroundColor: "#ffffff" },
          { id: "hub-3", icon: "svg:ticket", label: "ハッピーアワー", link: "/p/happy-hour", backgroundColor: "#ffffff" },
          { id: "hub-4", icon: "svg:wifi", label: "Wi-Fi", link: "/p/wifi", backgroundColor: "#ffffff" },
          { id: "hub-5", icon: "svg:key", label: "客室案内", link: "/p/room-guide", backgroundColor: "#ffffff" },
          { id: "hub-6", icon: "svg:toothbrush", label: "アメニティ", link: "/p/amenity", backgroundColor: "#ffffff" },
          { id: "hub-7", icon: "svg:hanger", label: "貸出品・売店", link: "/p/rental-shop", backgroundColor: "#ffffff" },
          { id: "hub-8", icon: "svg:broom", label: "客室清掃", link: "/p/cleaning", backgroundColor: "#ffffff" },
          { id: "hub-9", icon: "svg:washing-machine", label: "コインランドリー", link: "/p/laundry", backgroundColor: "#ffffff" },
          { id: "hub-10", icon: "svg:microwave", label: "電子レンジ", link: "/p/microwave", backgroundColor: "#ffffff" },
          { id: "hub-11", icon: "svg:car", label: "駐車場", link: "/p/parking", backgroundColor: "#ffffff" },
          { id: "hub-12", icon: "svg:package", label: "宅急便", link: "/p/delivery", backgroundColor: "#ffffff" },
        ],
      },
      {
        id: "hub-note",
        type: "section",
        sectionTitle: "スマホの方はこちら",
        sectionBody: "各メニューをタップすると詳細ページが開きます。",
        sectionBackgroundColor: "#f8fafc",
      },
    ],
  },
  {
    industry: "hotel_resort",
    title: "【リゾートホテル】トップ案内ハブ（円形アイコン15）",
    body: "リゾート滞在向けのトップメニューです。主要導線を円形アイコンでまとめています。\n\n【メニュー】\nはじめに / 朝食 / アクティビティ / Wi-Fi / 客室案内 / アメニティ / 売店 / 清掃 / ランドリー / プール / 駐車場 / 宅急便 / スパ予約 / タクシー / モーニングコール",
    blocks: [
      {
        id: "resort-hub-title",
        type: "title",
        text: "リゾートご案内トップ",
        textAlign: "center",
        textWeight: "semibold",
        textSize: "lg",
      },
      {
        id: "resort-hub-heading",
        type: "heading",
        text: "MENU",
        textColor: "#2f5d3d",
        textWeight: "semibold",
        textSize: "lg",
      },
      {
        id: "resort-hub-icons",
        type: "iconRow",
        iconRowBackgroundColor: "#f3f4f6",
        cardRadius: "full",
        iconSize: "lg",
        textAlign: "center",
        iconItems: [
          { id: "resort-hub-1", icon: "svg:info", label: "はじめに", link: "/p/start", backgroundColor: "#ffffff" },
          { id: "resort-hub-2", icon: "svg:utensils", label: "朝食", link: "/p/breakfast", backgroundColor: "#ffffff" },
          { id: "resort-hub-3", icon: "svg:ticket", label: "アクティビティ", link: "/p/activity", backgroundColor: "#ffffff" },
          { id: "resort-hub-4", icon: "svg:wifi", label: "Wi-Fi", link: "/p/wifi", backgroundColor: "#ffffff" },
          { id: "resort-hub-5", icon: "svg:key", label: "客室案内", link: "/p/room-guide", backgroundColor: "#ffffff" },
          { id: "resort-hub-6", icon: "svg:toothbrush", label: "アメニティ", link: "/p/amenity", backgroundColor: "#ffffff" },
          { id: "resort-hub-7", icon: "svg:hanger", label: "売店", link: "/p/shop", backgroundColor: "#ffffff" },
          { id: "resort-hub-8", icon: "svg:broom", label: "清掃", link: "/p/cleaning", backgroundColor: "#ffffff" },
          { id: "resort-hub-9", icon: "svg:washing-machine", label: "ランドリー", link: "/p/laundry", backgroundColor: "#ffffff" },
          { id: "resort-hub-10", icon: "svg:bath", label: "プール/スパ", link: "/p/spa", backgroundColor: "#ffffff" },
          { id: "resort-hub-11", icon: "svg:car", label: "駐車場", link: "/p/parking", backgroundColor: "#ffffff" },
          { id: "resort-hub-12", icon: "svg:package", label: "宅急便", link: "/p/delivery", backgroundColor: "#ffffff" },
          { id: "resort-hub-13", icon: "svg:bath", label: "スパ予約", link: "/p/spa-reserve", backgroundColor: "#ffffff" },
          { id: "resort-hub-14", icon: "svg:taxi", label: "タクシー", link: "/p/taxi", backgroundColor: "#ffffff" },
          { id: "resort-hub-15", icon: "svg:phone", label: "モーニングコール", link: "/p/wakeup-call", backgroundColor: "#ffffff" },
        ],
      },
    ],
  },
  {
    industry: "ryokan",
    title: "【旅館】トップ案内ハブ（円形アイコン15）",
    body: "旅館滞在向けのトップメニューです。館内導線を円形アイコンでまとめています。\n\n【メニュー】\nはじめに / お食事 / 大浴場 / Wi-Fi / 客室案内 / アメニティ / 売店 / 清掃 / ランドリー / 館内マップ / 駐車場 / 宅急便 / 貸切風呂 / タクシー / モーニングコール",
    blocks: [
      {
        id: "ryokan-hub-title",
        type: "title",
        text: "旅館ご案内トップ",
        textAlign: "center",
        textWeight: "semibold",
        textSize: "lg",
      },
      {
        id: "ryokan-hub-heading",
        type: "heading",
        text: "MENU",
        textColor: "#2f5d3d",
        textWeight: "semibold",
        textSize: "lg",
      },
      {
        id: "ryokan-hub-icons",
        type: "iconRow",
        iconRowBackgroundColor: "#f3f4f6",
        cardRadius: "full",
        iconSize: "lg",
        textAlign: "center",
        iconItems: [
          { id: "ryokan-hub-1", icon: "svg:info", label: "はじめに", link: "/p/start", backgroundColor: "#ffffff" },
          { id: "ryokan-hub-2", icon: "svg:utensils", label: "お食事", link: "/p/dining", backgroundColor: "#ffffff" },
          { id: "ryokan-hub-3", icon: "svg:bath", label: "大浴場", link: "/p/bath", backgroundColor: "#ffffff" },
          { id: "ryokan-hub-4", icon: "svg:wifi", label: "Wi-Fi", link: "/p/wifi", backgroundColor: "#ffffff" },
          { id: "ryokan-hub-5", icon: "svg:key", label: "客室案内", link: "/p/room-guide", backgroundColor: "#ffffff" },
          { id: "ryokan-hub-6", icon: "svg:toothbrush", label: "アメニティ", link: "/p/amenity", backgroundColor: "#ffffff" },
          { id: "ryokan-hub-7", icon: "svg:hanger", label: "売店", link: "/p/shop", backgroundColor: "#ffffff" },
          { id: "ryokan-hub-8", icon: "svg:broom", label: "清掃", link: "/p/cleaning", backgroundColor: "#ffffff" },
          { id: "ryokan-hub-9", icon: "svg:washing-machine", label: "ランドリー", link: "/p/laundry", backgroundColor: "#ffffff" },
          { id: "ryokan-hub-10", icon: "svg:map-pin", label: "館内マップ", link: "/p/map", backgroundColor: "#ffffff" },
          { id: "ryokan-hub-11", icon: "svg:car", label: "駐車場", link: "/p/parking", backgroundColor: "#ffffff" },
          { id: "ryokan-hub-12", icon: "svg:package", label: "宅急便", link: "/p/delivery", backgroundColor: "#ffffff" },
          { id: "ryokan-hub-13", icon: "svg:bath", label: "貸切風呂", link: "/p/private-bath", backgroundColor: "#ffffff" },
          { id: "ryokan-hub-14", icon: "svg:taxi", label: "タクシー", link: "/p/taxi", backgroundColor: "#ffffff" },
          { id: "ryokan-hub-15", icon: "svg:phone", label: "モーニングコール", link: "/p/wakeup-call", backgroundColor: "#ffffff" },
        ],
      },
    ],
  },
  {
    industry: "hotel_resort",
    title: "【リゾートホテル】滞在アクティビティ案内",
    body: "ご滞在中にお楽しみいただけるプログラムをご案内します。\n\n【朝ヨガ】\n7:00〜7:40（ガーデン）\n参加費: 無料 / 事前予約不要\n\n【サンセットクルーズ】\n17:30〜18:30（要予約）\n料金: 大人 [料金] 円 / 小人 [料金] 円\n\n【キッズプログラム】\n10:00〜16:00（ロビー集合）\n対象: 4〜10歳\n\n【予約方法】\nフロント内線 [番号] または QR 予約フォーム\n\n【雨天時】\n屋内ワークショップへ振替実施",
    blocks: buildTemplateBlocks({
      title: "滞在アクティビティ案内",
      badgeText: "本日のおすすめ体験",
      lead: "予約が必要なプログラムは早めの確保がおすすめです。",
      variant: "catalog",
      heroImageUrl: "/templates/hotel-resort.svg",
      quickLinks: [
        { icon: "svg:clock", label: "朝ヨガ", link: "https://example.com/reserve/yoga" },
        { icon: "svg:ticket", label: "クルーズ", link: "https://example.com/reserve/cruise" },
        { icon: "svg:info", label: "キッズ", link: "https://example.com/reserve/kids" },
      ],
      hours: [
        ["朝ヨガ", "7:00〜7:40（ガーデン）"],
        ["キッズプログラム", "10:00〜16:00（ロビー集合）"],
        ["サンセットクルーズ", "17:30〜18:30（要予約）"],
      ],
      pricing: [
        ["朝ヨガ", "無料"],
        ["サンセットクルーズ（大人）", "[料金] 円"],
        ["サンセットクルーズ（小人）", "[料金] 円"],
      ],
      sections: [
        { title: "予約方法", body: "フロント内線 [番号] / QR予約フォーム" },
        { title: "雨天時", body: "屋内ワークショップへ振替実施" },
      ],
      ctaLabel: "アクティビティを予約",
      ctaUrl: "https://example.com/reserve",
    }),
  },
  {
    industry: "hotel_resort",
    title: "【JP/EN】リゾート施設・温浴案内",
    body: "海外ゲスト向けに日本語/英語で温浴・施設情報を案内します。\n\n【大浴場 / Public Bath】\n15:00〜24:00 / 5:00〜9:30\n\n【プール / Pool】\n9:00〜18:00\n\n【予約 / Reservation】\nフロントまたは客室タブレット / Front desk or room tablet\n\n【注意事項 / Notice】\nタオルを客室から持参 / Please bring towels from your room",
    blocks: buildTemplateBlocks({
      title: "温浴・施設案内 / Spa & Facility",
      badgeText: "JP / EN",
      lead: "リゾート滞在に必要な施設ルールを二言語でまとめます。",
      variant: "story",
      heroImageUrl: "/templates/hotel-resort.svg",
      quickLinks: [
        { icon: "svg:bath", label: "Bath / 温浴" },
        { icon: "svg:bath", label: "Pool / プール" },
        { icon: "svg:phone", label: "Reserve / 予約" },
      ],
      hours: [
        ["大浴場 / Public Bath", "15:00〜24:00 / 5:00〜9:30"],
        ["プール / Pool", "9:00〜18:00"],
      ],
      sections: [
        { title: "予約方法 / Reservation", body: "フロント または 客室タブレット\nFront desk or room tablet" },
        { title: "注意事項 / Notice", body: "タオルは客室から持参\nPlease bring towels from your room" },
      ],
      ctaLabel: "施設ルールを確認",
      ctaUrl: "https://example.com/facility",
    }),
  },
  {
    industry: "hotel_resort",
    title: "【リゾートホテル】プール・スパ利用ガイド",
    body: "プール・スパの利用方法をご案内します。\n\n【屋外プール】\n営業: 9:00〜18:00\nタオル: プール受付で貸出\n\n【スパ】\n営業時間: 14:00〜23:00（最終受付 22:00）\n予約: 当日10:00より受付\n\n【ドレスコード / 注意事項】\nガラス製品の持ち込み不可\n12歳未満は保護者同伴\n混雑時は入場制限あり\n\n【おすすめ時間帯】\n比較的空いている時間: 9:00〜11:00 / 20:00以降",
    blocks: buildTemplateBlocks({
      title: "プール・スパ利用ガイド",
      badgeText: "混雑ピーク回避に便利",
      lead: "快適にご利用いただくための営業時間・注意事項をまとめています。",
      variant: "story",
      heroImageUrl: "/templates/hotel-resort.svg",
      quickLinks: [
        { icon: "svg:bath", label: "プール" },
        { icon: "svg:bath", label: "スパ" },
        { icon: "svg:info", label: "注意事項" },
      ],
      hours: [
        ["屋外プール", "9:00〜18:00"],
        ["スパ", "14:00〜23:00（最終 22:00）"],
      ],
      sections: [
        { title: "予約", body: "スパ予約は当日10:00より受付" },
        { title: "ドレスコード / 注意事項", body: "ガラス製品持込不可\n12歳未満は保護者同伴\n混雑時は入場制限あり" },
        { title: "おすすめ時間帯", body: "9:00〜11:00 / 20:00以降" },
      ],
    }),
  },
  {
    industry: "ryokan",
    title: "【旅館】お食事処のご案内",
    body: "お食事のお時間と会場についてご案内いたします。\n\n【ご夕食】\n18:00 / 18:30 / 19:00（3部制）\n会場: [会場名]\n\n【ご朝食】\n7:00〜9:00（最終入場 8:30）\n\n【アレルギー対応】\n事前申告制です。該当の方はチェックイン時にお知らせください。\n\n【お子様向け対応】\nキッズメニュー: あり / なし\nベビーチェア: あり / なし",
    blocks: buildTemplateBlocks({
      title: "お食事処のご案内",
      badgeText: "夕食は3部制です",
      lead: "お時間になりましたら会場までお越しください。",
      variant: "timeline",
      heroImageUrl: "/templates/ryokan.svg",
      quickLinks: [
        { icon: "svg:utensils", label: "夕食会場" },
        { icon: "svg:utensils", label: "朝食会場" },
        { icon: "svg:phone", label: "アレルギー連絡", link: DEFAULT_TEL_HREF },
      ],
      hours: [
        ["ご夕食", "18:00 / 18:30 / 19:00"],
        ["ご朝食", "7:00〜9:00（最終 8:30）"],
      ],
      sections: [
        { title: "会場", body: "[会場名]" },
        { title: "アレルギー対応", body: "事前申告制です。チェックイン時にお知らせください。" },
        { title: "お子様向け", body: "キッズメニュー: あり / なし\nベビーチェア: あり / なし" },
      ],
      ctaLabel: "食事時間を確認",
      ctaUrl: "https://example.com/dining",
    }),
  },
  {
    industry: "ryokan",
    title: "【旅館】大浴場・貸切風呂のご案内",
    body: "湯処のご利用方法をご案内します。\n\n【大浴場】\n利用時間: 15:00〜24:00 / 5:00〜9:30\n備品: シャンプー・ボディソープ・ドライヤー\n\n【貸切風呂】\n利用時間: 45分制\n予約方法: フロントまたは客室タブレット\n料金: 1回 [料金] 円\n\n【お願い】\n貴重品は客室金庫をご利用ください\n湯あたり防止のため長湯にご注意ください",
    blocks: buildTemplateBlocks({
      title: "大浴場・貸切風呂のご案内",
      badgeText: "入浴前にご確認ください",
      lead: "混雑回避に便利な時間帯情報も掲載しています。",
      variant: "compact",
      heroImageUrl: "/templates/ryokan.svg",
      quickLinks: [
        { icon: "svg:bath", label: "大浴場" },
        { icon: "svg:bath", label: "貸切風呂" },
        { icon: "svg:key", label: "貴重品管理" },
      ],
      hours: [
        ["大浴場", "15:00〜24:00 / 5:00〜9:30"],
        ["貸切風呂", "45分制（予約）"],
      ],
      pricing: [["貸切風呂（1回）", "[料金] 円"]],
      sections: [
        { title: "予約方法", body: "フロント または 客室タブレットで予約" },
        { title: "お願い", body: "貴重品は客室金庫をご利用ください\n湯あたり防止のため長湯にご注意ください" },
      ],
    }),
  },
  {
    industry: "hotel_business",
    title: "【ビジネスホテル】朝食会場・混雑時間のご案内",
    body: "朝食会場の営業時間と混雑傾向をご案内します。\n\n【営業時間】\n6:30〜9:30（最終入店 9:00）\n\n【比較的空いている時間】\n6:30〜7:15 / 8:45〜9:15\n\n【混雑しやすい時間】\n7:30〜8:30\n\n【会場】\n1F レストラン\n\n【注意事項】\n混雑時は入場をお待ちいただく場合があります",
    blocks: buildTemplateBlocks({
      title: "朝食会場・混雑時間のご案内",
      badgeText: "朝のご案内",
      lead: "混雑ピークを避けて、スムーズに朝食をご利用いただけます。",
      variant: "timeline",
      heroImageUrl: "/templates/hotel-business.svg",
      quickLinks: [
        { icon: "svg:utensils", label: "朝食時間" },
        { icon: "svg:map-pin", label: "会場案内" },
        { icon: "svg:phone", label: "会場へ連絡", link: DEFAULT_TEL_HREF },
      ],
      hours: [["営業時間", "6:30〜9:30（最終 9:00）"]],
      sections: [
        { title: "空いている時間", body: "6:30〜7:15 / 8:45〜9:15" },
        { title: "混雑しやすい時間", body: "7:30〜8:30" },
        { title: "注意事項", body: "混雑時は入場をお待ちいただく場合があります" },
      ],
      ctaLabel: "朝食の詳細を見る",
      ctaUrl: "https://example.com/breakfast",
    }),
  },
  {
    industry: "hotel_business",
    title: "【ビジネスホテル】客室設備・貸出備品案内",
    body: "客室設備と貸出備品の一覧です。\n\n【客室設備】\nWi-Fi / 冷蔵庫 / ドライヤー / 加湿空気清浄機\n\n【無料貸出】\n充電器 / アイロン / 毛布 / 枕追加\n\n【有料サービス】\nクリーニング / マッサージ手配\n\n【申込方法】\nフロント内線 [番号] へご連絡ください",
    blocks: buildTemplateBlocks({
      title: "客室設備・貸出備品案内",
      badgeText: "設備情報",
      lead: "滞在中によく使う設備・貸出品を一覧で確認できます。",
      variant: "practical",
      heroImageUrl: "/templates/hotel-business.svg",
      quickLinks: [
        { icon: "svg:wifi", label: "Wi-Fi" },
        { icon: "svg:washing-machine", label: "ランドリー", link: "/p/laundry" },
        { icon: "svg:bell", label: "貸出申込" },
      ],
      sections: [
        { title: "客室設備", body: "Wi-Fi / 冷蔵庫 / ドライヤー / 加湿空気清浄機" },
        { title: "無料貸出", body: "充電器 / アイロン / 毛布 / 枕追加" },
        { title: "有料サービス", body: "クリーニング / マッサージ手配" },
      ],
      ctaLabel: "フロントに申込",
      ctaUrl: DEFAULT_TEL_HREF,
    }),
  },
  {
    industry: "hotel_resort",
    title: "【リゾートホテル】雨天時プログラム変更案内",
    body: "天候不良時のプログラム変更をご案内します。\n\n【変更対象】\n屋外ヨガ / クルーズ / ガーデンイベント\n\n【振替プログラム】\n屋内ワークショップ / キッズクラフト / 温浴優待\n\n【案内更新】\n当日7:00時点の天候で最終決定\n\n【連絡先】\nフロント内線 [番号]",
    blocks: buildTemplateBlocks({
      title: "雨天時プログラム変更案内",
      badgeText: "当日更新",
      lead: "屋外アクティビティの変更情報をリアルタイムで共有できます。",
      variant: "story",
      heroImageUrl: "/templates/hotel-resort.svg",
      quickLinks: [
        { icon: "svg:info", label: "変更対象" },
        { icon: "svg:bed", label: "屋内プログラム" },
        { icon: "svg:phone", label: "問い合わせ", link: DEFAULT_TEL_HREF },
      ],
      sections: [
        { title: "変更対象", body: "屋外ヨガ / クルーズ / ガーデンイベント" },
        { title: "振替プログラム", body: "屋内ワークショップ / キッズクラフト / 温浴優待" },
        { title: "最終決定時間", body: "当日7:00時点の天候で更新" },
      ],
      ctaLabel: "最新の実施状況を見る",
      ctaUrl: "https://example.com/weather-plan",
    }),
  },
  {
    industry: "hotel_resort",
    title: "【リゾートホテル】送迎シャトル・アクセス案内",
    body: "送迎シャトルとアクセス情報をご案内します。\n\n【無料送迎】\n駅発: 14:30 / 15:30 / 16:30\nホテル発: 9:00 / 10:00 / 11:00\n\n【乗り場】\n駅東口ロータリー [番号]\n\n【所要時間】\n約25分（交通状況で変動）\n\n【予約】\n前日21:00までにフロントへ",
    blocks: buildTemplateBlocks({
      title: "送迎シャトル・アクセス案内",
      badgeText: "来館前に確認",
      lead: "チェックイン前に必要な移動情報を1ページで確認できます。",
      variant: "timeline",
      heroImageUrl: "/templates/hotel-resort.svg",
      quickLinks: [
        { icon: "svg:bus", label: "送迎時刻" },
        { icon: "svg:map-pin", label: "乗り場" },
        { icon: "svg:phone", label: "予約連絡", link: DEFAULT_TEL_HREF },
      ],
      hours: [
        ["駅発", "14:30 / 15:30 / 16:30"],
        ["ホテル発", "9:00 / 10:00 / 11:00"],
      ],
      sections: [
        { title: "乗り場", body: "駅東口ロータリー [番号]" },
        { title: "所要時間", body: "約25分（交通状況で変動）" },
        { title: "予約", body: "前日21:00までにフロントへ連絡" },
      ],
      ctaLabel: "送迎を予約する",
      ctaUrl: "https://example.com/shuttle",
    }),
  },
  {
    industry: "ryokan",
    title: "【旅館】チェックイン前後の荷物預かり案内",
    body: "荷物預かりサービスのご案内です。\n\n【チェックイン前】\n当日朝からお預かり可能\n\n【チェックアウト後】\n当日18:00までお預かり可能\n\n【お預かり場所】\nフロント横クローク\n\n【注意事項】\n貴重品・割れ物・生ものはお預かりできません",
    blocks: buildTemplateBlocks({
      title: "チェックイン前後の荷物預かり案内",
      badgeText: "到着前・出発後に便利",
      lead: "観光前後の移動をスムーズにする荷物預かり情報です。",
      variant: "compact",
      heroImageUrl: "/templates/ryokan.svg",
      quickLinks: [
        { icon: "svg:package", label: "預かり時間" },
        { icon: "svg:map-pin", label: "観光案内" },
        { icon: "svg:phone", label: "フロント連絡", link: DEFAULT_TEL_HREF },
      ],
      hours: [
        ["チェックイン前", "当日朝から可能"],
        ["チェックアウト後", "当日18:00まで"],
      ],
      sections: [
        { title: "お預かり場所", body: "フロント横クローク" },
        { title: "お預かり不可", body: "貴重品 / 割れ物 / 生もの" },
      ],
      ctaLabel: "荷物預かりを相談",
      ctaUrl: DEFAULT_TEL_HREF,
    }),
  },
  {
    industry: "ryokan",
    title: "【旅館】館内ルール・夜間静粛時間のご案内",
    body: "快適にお過ごしいただくための館内ルールです。\n\n【静粛時間】\n22:00〜7:00\n\n【共用部利用】\nロビー: 24時間\n大浴場: 15:00〜24:00 / 5:00〜9:30\n\n【お願い】\n客室外での通話はロビーをご利用ください\n深夜の入浴時は足音にご配慮ください",
    blocks: buildTemplateBlocks({
      title: "館内ルール・静粛時間のご案内",
      badgeText: "ご滞在中のお願い",
      lead: "他のお客様にも配慮した快適な滞在ルールを共有します。",
      variant: "practical",
      heroImageUrl: "/templates/ryokan.svg",
      quickLinks: [
        { icon: "svg:clock", label: "静粛時間" },
        { icon: "svg:bath", label: "大浴場" },
        { icon: "svg:phone", label: "連絡先", link: DEFAULT_TEL_HREF },
      ],
      hours: [
        ["静粛時間", "22:00〜7:00"],
        ["大浴場", "15:00〜24:00 / 5:00〜9:30"],
      ],
      sections: [
        { title: "共用部利用", body: "ロビー: 24時間\n大浴場: 15:00〜24:00 / 5:00〜9:30" },
        { title: "お願い", body: "客室外の通話はロビーをご利用ください\n深夜の入浴時は足音にご配慮ください" },
      ],
      ctaLabel: "館内ルールを確認",
      ctaUrl: "https://example.com/rules",
    }),
  },
  {
    industry: "restaurant",
    title: "【飲食店】本日のおすすめメニュー",
    body: "本日のおすすめメニューです。\n\n【数量限定】\n・季節の前菜盛り合わせ\n・本日の鮮魚カルパッチョ\n\n【おすすめドリンク】\n・自家製レモンサワー\n・ノンアルレモネード\n\n【売り切れ情報】\n[商品名] は本日分終了しました\n\n【ラストオーダー】\nフード 22:00 / ドリンク 22:30",
    blocks: buildTemplateBlocks({
      title: "本日のおすすめメニュー",
      badgeText: "数量限定あり",
      lead: "売り切れ次第終了します。スタッフまでお気軽にお声がけください。",
      variant: "catalog",
      heroImageUrl: "/templates/restaurant.svg",
      quickLinks: [
        { icon: "svg:ticket", label: "メニュー一覧", link: "/p/menu" },
        { icon: "svg:map-pin", label: "アクセス", link: "/p/access" },
        { icon: "svg:phone", label: "予約電話", link: DEFAULT_TEL_HREF },
      ],
      hours: [["ラストオーダー", "フード 22:00 / ドリンク 22:30"]],
      pricing: [
        ["季節の前菜盛り合わせ", "[料金] 円"],
        ["鮮魚カルパッチョ", "[料金] 円"],
        ["自家製レモンサワー", "[料金] 円"],
      ],
      sections: [
        {
          title: "本日のおすすめ",
          body: "・季節の前菜盛り合わせ\n・本日の鮮魚カルパッチョ\n・自家製レモンサワー\n・ノンアルレモネード",
        },
        { title: "売り切れ情報", body: "[商品名] は本日分終了しました" },
      ],
      ctaLabel: "予約する",
      ctaUrl: "https://example.com/restaurant-reserve",
    }),
  },
  {
    industry: "restaurant",
    title: "【飲食店】営業時間・予約・席利用案内",
    body: `ご来店前にご確認ください。\n\n【営業時間】\nランチ 11:30〜14:30\nディナー 17:30〜23:00\n定休日: [曜日]\n\n【ご予約】\n電話: ${DEFAULT_PHONE}\nネット予約: [URL]\n\n【席利用について】\n混雑時は90分制となる場合があります\nピーク帯: 19:00〜21:00\n\n【お支払い】\nクレジット: 可 / 不可\n電子マネー: 可 / 不可`,
    blocks: buildTemplateBlocks({
      title: "営業時間・予約・席利用案内",
      badgeText: "ご来店前に確認",
      lead: "ピーク時間帯の席利用ルールを事前共有して、オペレーションを安定化します。",
      variant: "practical",
      heroImageUrl: "/templates/restaurant.svg",
      quickLinks: [
        { icon: "svg:ticket", label: "予約", link: "https://example.com/restaurant-reserve" },
        { icon: "svg:clock", label: "営業時間" },
        { icon: "svg:credit-card", label: "支払い方法" },
      ],
      hours: [
        ["ランチ", "11:30〜14:30"],
        ["ディナー", "17:30〜23:00"],
        ["定休日", "[曜日]"],
      ],
      sections: [
        { title: "席利用ルール", body: "混雑時は90分制\nピーク帯: 19:00〜21:00" },
        { title: "予約方法", body: `電話: ${DEFAULT_PHONE}\nネット予約: [URL]` },
      ],
      ctaLabel: "空席を確認する",
      ctaUrl: "https://example.com/restaurant-reserve",
    }),
  },
  {
    industry: "restaurant",
    title: "【飲食店】宴会・コース利用案内",
    body: "宴会・コース利用のご案内です。\n\n【コース】\n・スタンダード [料金] 円\n・プレミアム [料金] 円\n\n【飲み放題】\n120分（L.O. 30分前）\n\n【予約締切】\n前日 20:00まで\n\n【キャンセルポリシー】\n当日: 100% / 前日: 50%\n\n【貸切】\n人数: [最小]〜[最大] 名\n時間帯: [時間帯]",
    blocks: buildTemplateBlocks({
      title: "宴会・コース利用案内",
      badgeText: "団体利用向け",
      lead: "宴会予約時に必要な条件を1ページで共有できます。",
      variant: "story",
      heroImageUrl: "/templates/restaurant.svg",
      quickLinks: [
        { icon: "svg:utensils", label: "コース一覧" },
        { icon: "svg:ticket", label: "飲み放題" },
        { icon: "svg:map-pin", label: "貸切条件" },
      ],
      pricing: [
        ["スタンダード", "[料金] 円"],
        ["プレミアム", "[料金] 円"],
        ["飲み放題（120分）", "[料金] 円"],
      ],
      sections: [
        { title: "予約締切", body: "前日 20:00まで" },
        { title: "キャンセルポリシー", body: "当日: 100% / 前日: 50%" },
        { title: "貸切条件", body: "人数: [最小]〜[最大] 名\n時間帯: [時間帯]" },
      ],
      ctaLabel: "宴会を問い合わせる",
      ctaUrl: "https://example.com/restaurant-party",
    }),
  },
  {
    industry: "cafe",
    title: "【カフェ】季節限定ドリンクのお知らせ",
    body: "季節限定メニューのご案内です。\n\n【販売期間】\n3月1日〜4月30日\n\n【期間限定メニュー】\n・さくらラテ\n・抹茶いちごスムージー\n\n【サイズ / 価格】\nS [料金] 円 / M [料金] 円\n\n【提供形態】\n店内 / テイクアウト どちらも可",
    blocks: buildTemplateBlocks({
      title: "季節限定ドリンクのお知らせ",
      badgeText: "期間限定",
      lead: "テイクアウト対応。混雑時は提供にお時間をいただく場合があります。",
      variant: "catalog",
      heroImageUrl: "/templates/cafe.svg",
      quickLinks: [
        { icon: "svg:ticket", label: "限定ドリンク", link: "/p/seasonal" },
        { icon: "svg:package", label: "テイクアウト", link: "/p/takeout" },
        { icon: "svg:map-pin", label: "店舗情報", link: "/p/store" },
      ],
      hours: [["販売期間", "3月1日〜4月30日"]],
      pricing: [
        ["さくらラテ（S）", "[料金] 円"],
        ["さくらラテ（M）", "[料金] 円"],
        ["抹茶いちごスムージー", "[料金] 円"],
      ],
      sections: [
        { title: "期間限定メニュー", body: "・さくらラテ\n・抹茶いちごスムージー" },
        { title: "提供形態", body: "店内 / テイクアウト どちらも可" },
      ],
      ctaLabel: "モバイルオーダー",
      ctaUrl: "https://example.com/cafe-order",
    }),
  },
  {
    industry: "cafe",
    title: "【カフェ】Wi-Fi・電源・滞在ルール案内",
    body: "快適にご利用いただくためのご案内です。\n\n【Wi-Fi】\nSSID: [SSID]\nPASS: [PASSWORD]\n\n【電源席】\n窓側 [席数] 席\n利用時間の目安: 2時間\n\n【お願い】\n混雑時は長時間利用をご遠慮ください\nオンライン会議はイヤホン着用をお願いします\n\n【ラストオーダー】\n閉店30分前",
    blocks: buildTemplateBlocks({
      title: "Wi-Fi・電源・滞在ルール案内",
      badgeText: "作業利用向けガイド",
      lead: "店内ルールを明確にして、快適な空間を維持します。",
      variant: "practical",
      heroImageUrl: "/templates/cafe.svg",
      quickLinks: [
        { icon: "svg:wifi", label: "Wi-Fi情報" },
        { icon: "svg:info", label: "電源席" },
        { icon: "svg:bell", label: "通話ルール" },
      ],
      hours: [["ラストオーダー", "閉店30分前"]],
      columns: {
        leftTitle: "Wi-Fi",
        leftText: "SSID: [SSID]\nPASS: [PASSWORD]",
        rightTitle: "電源席",
        rightText: "窓側 [席数] 席\n利用目安: 2時間",
      },
      sections: [
        { title: "お願い", body: "混雑時は長時間利用をご遠慮ください\nオンライン会議はイヤホン着用をお願いします" },
      ],
    }),
  },
  {
    industry: "salon",
    title: "【サロン】ご来店前のご案内",
    body: "ご予約ありがとうございます。ご来店前にご確認ください。\n\n【ご来店時間】\nご予約の5分前を目安にお越しください\n\n【施術前のお願い】\n整髪料 / メイクの有無は事前にお知らせください\n体調不良時は無理せずご相談ください\n\n【遅刻時】\n10分以上遅れる場合はお電話ください\n\n【キャンセルポリシー】\n前日まで無料 / 当日 [条件]",
    blocks: buildTemplateBlocks({
      title: "ご来店前のご案内",
      badgeText: "予約前に要確認",
      lead: "スムーズな施術のため、ご来店前にご確認をお願いします。",
      variant: "timeline",
      heroImageUrl: "/templates/salon.svg",
      quickLinks: [
        { icon: "svg:info", label: "施術前準備" },
        { icon: "svg:ticket", label: "予約変更", link: "https://example.com/salon-reserve" },
        { icon: "svg:phone", label: "遅刻連絡", link: DEFAULT_TEL_HREF },
      ],
      hours: [
        ["ご来店目安", "予約時間の5分前"],
        ["遅刻連絡", "10分以上遅れる場合は電話連絡"],
      ],
      sections: [
        { title: "施術前のお願い", body: "整髪料 / メイクの有無は事前にお知らせください\n体調不良時は無理せずご相談ください" },
        { title: "キャンセルポリシー", body: "前日まで無料 / 当日 [条件]" },
      ],
      ctaLabel: "予約内容を確認",
      ctaUrl: "https://example.com/salon-reserve",
    }),
  },
  {
    industry: "salon",
    title: "【サロン】料金・指名・オプション案内",
    body: "メニューと追加オプションのご案内です。\n\n【基本メニュー】\nカット: [料金] 円\nカラー: [料金] 円\nトリートメント: [料金] 円\n\n【指名料金】\nスタイリスト指名: [料金] 円\n\n【オプション】\nヘッドスパ 15分: [料金] 円\n\n【お支払い】\n現金 / カード / QR決済 対応",
    blocks: buildTemplateBlocks({
      title: "料金・指名・オプション案内",
      badgeText: "料金を事前に明確化",
      lead: "メニュー価格の見える化で予約前の不安を減らします。",
      variant: "catalog",
      heroImageUrl: "/templates/salon.svg",
      quickLinks: [
        { icon: "svg:ticket", label: "基本メニュー" },
        { icon: "svg:credit-card", label: "指名料金" },
        { icon: "svg:info", label: "オプション" },
      ],
      pricing: [
        ["カット", "[料金] 円"],
        ["カラー", "[料金] 円"],
        ["トリートメント", "[料金] 円"],
        ["指名料金", "[料金] 円"],
      ],
      sections: [
        { title: "追加オプション", body: "ヘッドスパ 15分: [料金] 円" },
        { title: "お支払い", body: "現金 / カード / QR決済 対応" },
      ],
      ctaLabel: "空き枠を確認する",
      ctaUrl: "https://example.com/salon-reserve",
    }),
  },
  {
    industry: "clinic",
    title: "【クリニック】受診前のご案内",
    body: `スムーズなご案内のため、受診前にご確認ください。\n\n【受付時間】\n午前 9:00〜12:00 / 午後 15:00〜18:00\n休診日: [曜日]\n\n【ご持参いただくもの】\n健康保険証 / 診察券 / お薬手帳\n紹介状（お持ちの方）\n\n【発熱・感染症状がある方】\n来院前に ${DEFAULT_PHONE} へご連絡ください\n\n【お支払い】\n現金 / クレジット / 電子決済 対応`,
    blocks: buildTemplateBlocks({
      title: "受診前のご案内",
      badgeText: "来院前に確認",
      lead: "受診前に必要な持ち物・連絡事項を掲載しています。",
      variant: "practical",
      heroImageUrl: "/templates/clinic.svg",
      quickLinks: [
        { icon: "svg:ticket", label: "持ち物確認" },
        { icon: "svg:phone", label: "発熱時連絡", link: DEFAULT_TEL_HREF },
        { icon: "svg:ticket", label: "Web予約", link: "https://example.com/clinic-reserve" },
      ],
      hours: [
        ["午前受付", "9:00〜12:00"],
        ["午後受付", "15:00〜18:00"],
        ["休診日", "[曜日]"],
      ],
      sections: [
        { title: "持ち物", body: "健康保険証 / 診察券 / お薬手帳\n紹介状（お持ちの方）" },
        { title: "発熱・感染症状がある方", body: `来院前に ${DEFAULT_PHONE} へご連絡ください` },
        { title: "お支払い", body: "現金 / クレジット / 電子決済 対応" },
      ],
      ctaLabel: "Web予約へ進む",
      ctaUrl: "https://example.com/clinic-reserve",
    }),
  },
  {
    industry: "clinic",
    title: "【クリニック】予防接種・健診の予約案内",
    body: `予防接種・健診の予約手順をご案内します。\n\n【予約方法】\n電話: ${DEFAULT_PHONE}\nWeb: [予約URL]\n\n【当日の流れ】\n1. 受付\n2. 問診票記入\n3. 診察 / 接種\n\n【持ち物】\n母子手帳（対象者）\n自治体クーポン（対象者）\n\n【注意事項】\n接種後15分は院内で様子観察をお願いします`,
    blocks: buildTemplateBlocks({
      title: "予防接種・健診の予約案内",
      badgeText: "予約必須メニュー",
      lead: "接種当日の流れと持ち物を分かりやすく整理しています。",
      variant: "story",
      heroImageUrl: "/templates/clinic.svg",
      quickLinks: [
        { icon: "svg:info", label: "接種案内" },
        { icon: "svg:ticket", label: "問診票" },
        { icon: "svg:ticket", label: "予約ページ", link: "https://example.com/clinic-reserve" },
      ],
      sections: [
        { title: "予約方法", body: `電話: ${DEFAULT_PHONE}\nWeb: [予約URL]` },
        { title: "当日の流れ", body: "1. 受付\n2. 問診票記入\n3. 診察 / 接種" },
        { title: "持ち物", body: "母子手帳（対象者）\n自治体クーポン（対象者）" },
      ],
      ctaLabel: "予防接種を予約",
      ctaUrl: "https://example.com/clinic-reserve",
    }),
  },
  {
    industry: "retail",
    title: "【小売店】キャンペーンのお知らせ",
    body: "期間限定キャンペーン実施中です。\n\n【期間】\n[開始日]〜[終了日]\n\n【内容】\n対象商品2点以上で10%OFF\n会員様はさらに [特典]\n\n【対象外】\nセール品 / 一部ブランド商品\n\n【在庫】\n在庫がなくなり次第終了となります",
    blocks: buildTemplateBlocks({
      title: "キャンペーンのお知らせ",
      badgeText: "期間限定キャンペーン",
      lead: "対象商品・対象外条件をご確認のうえご利用ください。",
      variant: "catalog",
      heroImageUrl: "/templates/retail.svg",
      quickLinks: [
        { icon: "svg:package", label: "対象商品", link: "https://example.com/retail-campaign" },
        { icon: "svg:ticket", label: "会員特典" },
        { icon: "svg:package", label: "在庫確認" },
      ],
      hours: [["期間", "[開始日]〜[終了日]"]],
      sections: [
        { title: "特典内容", body: "対象商品2点以上で10%OFF\n会員様はさらに [特典]" },
        { title: "対象外", body: "セール品 / 一部ブランド商品" },
        { title: "在庫", body: "在庫がなくなり次第終了となります" },
      ],
      ctaLabel: "対象商品を見る",
      ctaUrl: "https://example.com/retail-campaign",
    }),
  },
  {
    industry: "retail",
    title: "【小売店】返品・交換ポリシー案内",
    body: `返品・交換ルールをご案内します。\n\n【返品可能期間】\n購入日より [日数] 日以内\n\n【必要なもの】\nレシート / 購入履歴\n未使用・タグ付き商品\n\n【返品不可】\n食品 / 衛生商品 / セール最終価格商品\n\n【お問い合わせ】\n店頭スタッフ または ${DEFAULT_PHONE}`,
    blocks: buildTemplateBlocks({
      title: "返品・交換ポリシー案内",
      badgeText: "購入前に確認",
      lead: "返品可否の基準を明確化し、問い合わせ対応を効率化します。",
      variant: "compact",
      heroImageUrl: "/templates/retail.svg",
      quickLinks: [
        { icon: "svg:info", label: "返品条件" },
        { icon: "svg:ticket", label: "必要書類" },
        { icon: "svg:phone", label: "問い合わせ", link: DEFAULT_TEL_HREF },
      ],
      sections: [
        { title: "返品可能期間", body: "購入日より [日数] 日以内" },
        { title: "必要なもの", body: "レシート / 購入履歴\n未使用・タグ付き商品" },
        { title: "返品不可", body: "食品 / 衛生商品 / セール最終価格商品" },
      ],
    }),
  },
];
