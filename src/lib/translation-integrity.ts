// Identifiers and markup may move but must survive the translation intact.
// Floor labels may change script or language (1階 / 一楼 / first floor) as long as the floor stays the same.
// Brand and plan names stay in the original Latin spelling.

const PROTECTED_NAMES = ["Infomii", "Business", "Free", "Pro"] as const;

const NAME_FORMS: Record<(typeof PROTECTED_NAMES)[number], string[]> = {
  Infomii: ["인포미이", "인포미", "インフォミー", "インフォミイ", "インフォミ", "因佛米", "因弗米"],
  Business: ["ビジネス", "비즈니스"],
  Free: ["フリー"],
  Pro: ["プロ", "프로"],
};

const KANJI_DIGITS: Record<string, number> = {
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};

const ENGLISH_FLOORS: Record<string, number> = {
  ground: 1,
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
  fifth: 5,
  sixth: 6,
  seventh: 7,
  eighth: 8,
  ninth: 9,
  tenth: 10,
  eleventh: 11,
  twelfth: 12,
};

const FLOOR_PATTERN =
  /(?:地下|지하|basement\s+)?(?:[0-9０-９]+\s*(?:階|楼|樓|层|層|층)|[一二三四五六七八九十]+\s*(?:階|楼|樓|层|層)|[0-9０-９]+\s*[Ff]\b|[Bb][0-9０-９]+\b|[0-9０-９]+(?:st|nd|rd|th)\s+floors?|floors?\s+[0-9０-９]+|(?:ground|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)\s+floors?)/gi;

const OTHER_PROTECTED =
  /\]\([^)]+\)|https?:\/\/[^\s<>)\]。、，]+|<\/?[a-zA-Z][^>]*>|\$?\{\{?[\w.-]+\}?\}|%(?:\d+\$)?[sd]|Infomii|(?<![a-zA-Z])(?:Free|Pro|Business)(?![a-zA-Z])|\d+(?:[.,:]\d+)*|\*\*|`[^`]+`/g;

function normalizeDigits(text: string): string {
  return text.replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
}

function parseKanjiNumber(raw: string): number | null {
  if (raw === "十") return 10;
  const ten = raw.indexOf("十");
  if (ten === -1) return raw.length === 1 ? (KANJI_DIGITS[raw] ?? null) : null;
  const left = raw.slice(0, ten);
  const right = raw.slice(ten + 1);
  const tens = left ? KANJI_DIGITS[left] : 1;
  const ones = right ? KANJI_DIGITS[right] : 0;
  if (!tens || (right && !ones)) return null;
  return tens * 10 + ones;
}

function canonicalFloor(match: string): string | null {
  const normalized = normalizeDigits(match);
  const lower = normalized.toLowerCase();
  const basement = /地下|지하|basement|^b\d/.test(lower);
  let floor: number | null = null;
  const basementCode = lower.match(/^b(\d+)\b/);
  const digits = normalized.match(/\d+/);
  if (basementCode) floor = Number(basementCode[1]);
  else if (digits) floor = Number(digits[0]);
  else {
    const english = lower.match(/\b(ground|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)\b/);
    if (english) floor = ENGLISH_FLOORS[english[1]] ?? null;
    else {
      const kanji = match.match(/[一二三四五六七八九十]+/);
      if (kanji) floor = parseKanjiNumber(kanji[0]);
    }
  }
  if (!floor || floor < 1 || floor > 200) return null;
  return `${basement ? "B" : "F"}${floor}`;
}

function protectedParts(text: string) {
  const floors: string[] = [];
  const withoutFloors = normalizeDigits(text).replace(FLOOR_PATTERN, (match) => {
    const token = canonicalFloor(match);
    if (token) floors.push(token);
    return " ";
  });
  const rest = withoutFloors.match(OTHER_PROTECTED) ?? [];
  return [...floors, ...rest].sort().join("\n");
}

/** Keep untranslated brand and plan names in the original Latin spelling. */
export function keepOriginalTerms(source: string, output: string): string {
  let next = output;
  for (const name of PROTECTED_NAMES) {
    if (!source.includes(name) || next.includes(name)) continue;
    for (const form of NAME_FORMS[name]) {
      if (next.includes(form)) next = next.split(form).join(name);
    }
    if (!next.includes(name) && source.trimStart().startsWith(name)) {
      next = next.replace(/^\S+/, name);
    }
  }
  return next;
}

export function preservesContent(source: string, output: unknown): boolean {
  return typeof output === "string" && !!output.trim() && protectedParts(source) === protectedParts(output);
}
