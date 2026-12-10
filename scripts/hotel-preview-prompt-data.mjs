/**
 * Hotel marketplace template preview prompts — slug paths match marketplaceTemplatePreviewPath().
 * Run: npm run templates:previews:hotel:manifest && npm run templates:previews:hotel:openai
 */

const BASE = [
  "Hotel guest-guide template listing card hero image.",
  "Photorealistic commercial quality, 5:3 horizontal composition (~1920×1152).",
  "One real location in one photograph, with practical architecture and believable circulation. Do not combine features, locations, or moments into one image.",
  "Keep walls, door frames, beds and built-in furniture on consistent room axes. Leave clear walking paths. Keep wet and dry areas physically separate.",
  "No readable text, logos, watermarks, QR codes, or UI overlays.",
].join(" ");

const NEGATIVE = "Avoid: blurry, low quality, readable signage, brand logos, watermark.";

/** @type {Record<string, string>} */
const CATEGORY_CORE = {
  business:
    "Compact city business hotel near a station. Clean lobby threshold, taxi drop-off, or walkway to entrance. Functional, practical, urban — no palm trees or beach resort mood.",
  resort:
    "Resort hotel integrated with nature — sea, forest, or lush garden. Arrival deck, open lobby transition, or scenic walkway. Non-everyday vacation atmosphere — not a dense office district.",
  ryokan:
    "Traditional Japanese ryokan inn. Wooden lattice, tile roof, stone path, paper lanterns, garden gate. Calm, refined wa aesthetic — not modern glass tower, not tropical resort.",
  airbnb:
    "Whole-house vacation rental or small guesthouse in a residential neighborhood. Porch, keybox area, or cozy entrance — homelike, not a large hotel tower.",
  guide:
    "Hotel as a destination within a walkable town or sightseeing area. Street approach with the property as focal point — urban exploration context.",
  inbound:
    "International-friendly hotel arrival: bright entrance, clear circulation, welcoming lobby edge. Universal, approachable — not dark alley mood.",
};

/** Template-specific scene overrides (merged with category core). */
/** @type {Record<string, string>} */
const SLUG_SCENE = {
  "case-business-hotel":
    "One compact Japanese business hotel lobby in bright morning daylight. A simple window-side waiting area, a traveler with a carry-on, and a compact reception counter in the distance. Leave a clear walkway. No night exterior, check-in interaction, readable signs, or collage.",
  "case-onsen-ryokan":
    "One empty outdoor stone-lined onsen bath in a Japanese ryokan garden, viewed from the bathing area toward a privacy fence. No clothing, yukata, towels, slippers, or adjoining interiors in the wet area.",
  "case-resort-stay":
    "One outdoor coastal resort pool terrace, seen entirely from the outdoor deck with the sea beyond. No indoor lobby or other facilities visible.",
  "hotel-guest-guide":
    "A compact Japanese hotel guest room at dusk. Show a single bed and a wall-mounted writing desk on opposite parallel walls, the desk's long edge exactly parallel to the bed's long edge. Both follow the same room axes and have a clear central walkway, desk chair tucked in. View from entry, corrected straight verticals.",
  "hotel-core-hub":
    "One compact Japanese hotel lobby, genuine arrival circulation, a reception counter to one side and a visible central walkway toward the elevators. No street, river or pool.",
  "hotel-live-crowd":
    "One quiet hotel breakfast buffet room, a single straight counter with covered dishes, a few guests spaced naturally, separate dining tables and generous walking aisle. No pools or other facilities.",
  "hotel-restaurant-menu":
    "One hotel restaurant dining room in morning light, linen-free oak tables laid with simple Japanese breakfast setting, aligned chairs and clear aisle. No lobby sofas or view of a pool.",
  "hotel-stay-flow":
    "One modest Japanese city hotel reception, understated straight front desk at an angle and one guest with a suitcase checking in, believable interaction, space in front of desk. No conference facilities.",
  "hotel-resort-gallery":
    "One quiet outdoor ocean-view resort terrace with a simple timber railing, small table and chairs naturally positioned on level stone paving. No swimming pool or lobby.",
  "hotel-ryokan-omotenashi":
    "One quiet traditional ryokan tatami guest room, with rectangular mats and a low tea table aligned to the walls, two floor cushions, and shoji admitting garden daylight. Keep the walkway clear. No reception, dining room, bath, or collage.",
  "hotel-airbnb-self-checkin":
    "One small Japanese vacation rental entrance with a recognizable physical combination lockbox mounted on the wall beside a closed timber front door, sensible step and porch. No hotel reception or signage.",
  "hotel-area-sightseeing":
    "One walkable street in a Japanese town at early evening, realistic sidewalk width and buildings along the same street axes, understated street furniture. No readable text or train crossing into buildings.",
  "hotel-inbound-multilingual":
    "One contemporary Japanese hotel reception desk with one arriving international traveler and their suitcase, simple warm lighting and unobstructed circulation. No airport, aircraft, or signage.",
  "hotel-plan-pricing":
    "One compact Japanese city hotel exterior in cool morning daylight, seen from the pedestrian street. Show a believable entrance canopy, a clear approach and orderly windows. No guest room, cars, readable signs, or collage.",
  "hotel-long-stay":
    "One hotel laundry room, with two stacked commercial washer-dryer units along a wall and a wood folding counter. Leave the aisle unobstructed. No beds, kitchenette, signs, or collage.",
  "hotel-spa-wellness":
    "One unoccupied dry hotel sauna, timber bench with sensible step height, guarded electric heater in corner on other side of the aisle. No bath, drinks, clothing or towels.",
  "hotel-family-stay":
    "One realistic Japanese family hotel guest room, two parallel twin beds aligned against one straight headboard wall and a modest sofa by the window, clear paths, no pool or adjoining lobby.",
  "hotel-ryokan-onsen-etiquette":
    "One unoccupied indoor hinoki communal bath at a historic Japanese ryokan, one soaking pool, wet stone perimeter and daylight through screened windows. No clothing, slippers, towels or exterior architecture.",
  "hotel-airbnb-house-guide":
    "One small vacation-rental living room from a single fixed interior viewpoint, modest sofa, low coffee table with a closed blank booklet, subtle wood and soft daylight. No outdoor facade, superimposed layout or collage.",
  "hotel-inbound-arrival-support":
    "One curbside airport shuttle boarding bay outside a Japanese hotel, bus stopped parallel to curb, a single traveler with luggage on the pedestrian pavement, sense of safe separation. No lobby furniture on pavement and no visible text.",
};

/** @type {Array<{slug: string, name: string, category: string}>} */
export const HOTEL_PREVIEW_TEMPLATES = [
  { slug: "case-business-hotel", name: "【事例】ビジネスホテル案内", category: "business" },
  { slug: "case-onsen-ryokan", name: "【事例】温泉旅館・温浴案内", category: "ryokan" },
  { slug: "case-resort-stay", name: "【事例】リゾート滞在案内", category: "resort" },
  { slug: "hotel-guest-guide", name: "1枚完結・ゲスト案内", category: "business" },
  { slug: "hotel-core-hub", name: "館内ハブ・サークル導線", category: "guide" },
  { slug: "hotel-live-crowd", name: "ライブ混雑・いま状況ボード", category: "resort" },
  { slug: "hotel-restaurant-menu", name: "レストラン・メニュー特化", category: "resort" },
  { slug: "hotel-stay-flow", name: "滞在の流れ・ステップ", category: "business" },
  { slug: "hotel-resort-gallery", name: "リゾート・体験ギャラリー", category: "resort" },
  { slug: "hotel-ryokan-omotenashi", name: "旅館・おもてなし案内", category: "ryokan" },
  { slug: "hotel-airbnb-self-checkin", name: "民泊・セルフチェックイン", category: "airbnb" },
  { slug: "hotel-area-sightseeing", name: "周辺観光・回遊ガイド", category: "guide" },
  { slug: "hotel-inbound-multilingual", name: "インバウンド・多言語案内", category: "inbound" },
  { slug: "hotel-plan-pricing", name: "料金・プラン比較", category: "business" },
  { slug: "hotel-long-stay", name: "長期滞在・生活案内", category: "business" },
  { slug: "hotel-spa-wellness", name: "スパ・ウェルネス案内", category: "resort" },
  { slug: "hotel-family-stay", name: "ファミリー滞在", category: "resort" },
  { slug: "hotel-ryokan-onsen-etiquette", name: "旅館・温泉マナー", category: "ryokan" },
  { slug: "hotel-airbnb-house-guide", name: "民泊・ハウスガイド", category: "airbnb" },
  { slug: "hotel-inbound-arrival-support", name: "インバウンド・到着サポート", category: "inbound" },
];

function buildPrompt(template) {
  const categoryCore = CATEGORY_CORE[template.category] ?? CATEGORY_CORE.business;
  const slugScene = SLUG_SCENE[template.slug] ?? categoryCore;
  return [
    BASE,
    `Category: ${template.category}.`,
    `Template focus (${template.name}): ${slugScene}`,
    NEGATIVE,
  ].join(" ");
}

/** @type {import('./btoc-preview-prompt-data.mjs').BtocPreviewEntry[]} */
export const HOTEL_PREVIEW_ENTRIES = HOTEL_PREVIEW_TEMPLATES.map((t, i) => ({
  slug: t.slug,
  name: t.name,
  category: t.category,
  categoryIndex: i,
  previewPath: `/templates/previews/${t.category}/${t.slug}.jpg`,
  hint: SLUG_SCENE[t.slug] ?? null,
  prompt: buildPrompt(t),
}));
