// Run from the repository root. Inspect published copy only, never customer data.
import { createRequire } from "node:module";
import fs from "node:fs";
import ts from "typescript";
const load = createRequire(import.meta.url);
load.extensions[".ts"] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file,"utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true }
}).outputText, file);
const { getAllPosts, getPostBySlug } = load("../src/lib/blog.ts");
const locales = ["en","ko","zh","zh-TW"];
const failures = [], warnings = [];
const tokens = s => (s.match(/\$?\{\{?[\w.-]+\}?\}|%(?:\d+\$)?[ds]|https?:\/\/[^\s)?]*/g) ?? []).sort().join("|");
function looksTruncated(source, text) {
  const value = String(text ?? "").trim();
  if (!value) return true;
  if (/^(ing|s|:|ify|rate|Low)$/i.test(value) && source.length > 4 && !/^(低|低い|低め)$/.test(source)) return true;
  if (/^(ing |s are |s and |s not |ation |ify |dow )/.test(value)) return true;
  if (/\b(dow strength|Font b change|Breadcr|H dous|Peri al|APP ATION|Pro ted|arison Table)\b/.test(value)) return true;
  if (/뚱 베어|팟캐스트/.test(value)) return true;
  if (source.length >= 10 && value.length <= 3 && /[A-Za-z]/.test(value) && !/^(OK|ID|QR|URL|PDF|CSV|API|Pro)$/i.test(value)) return true;
  return false;
}
function looksGarbage(source, text) {
  const value = String(text ?? "");
  if (/disco ed|디스코|迪斯科|Copyed|SUPABASE_SE ICE|NEXT_PUB _|HomeHomeAbout Us|ưμ㼯A|헤드링|科长|科長|회사연혁|의 특징|【특전】|왼손|벨트로|제출하기|用皮带|一张牌|一張牌|最后一个条目|最後一個條目|转 正 文|轉 正 文|Renewables|可再生能源/.test(value)) return true;
  const exact = value.trim();
  if (["- 연혁","- 한국어","기타 제품","퀵메뉴","의논문","의논하기","본문 바로가기","RECRUIT","숙박 플랜","숙박 약관","객실 수","관련 기사","관련 상품","제품 정보","회사 소개"].includes(exact)) {
    if (exact === "RECRUIT" && /採用|リクルート|recruit/i.test(source)) return false;
    if (exact === "숙박 플랜" && /宿泊プラン|숙박 플랜/.test(source)) return false;
    if (exact === "숙박 약관" && /宿泊約款|利用規約/.test(source)) return false;
    if (exact === "객실 수" && /客室数|객실 수/.test(source)) return false;
    if (exact === "관련 기사" && /関連記事|관련 기사/.test(source)) return false;
    if (exact === "관련 상품" && /関連商品|관련 상품/.test(source)) return false;
    if (exact === "제품 정보" && /製品情報|商品情報|제품 정보/.test(source)) return false;
    if (exact === "회사 소개" && /会社紹介|会社概要|制作会社/.test(source)) return false;
    return true;
  }
  return false;
}
function check(source, text, lang, id) {
  if ((source.includes("チェックアウト") && lang.startsWith("zh") && !text?.includes("退房")) || !text?.trim() || /appeal block|호소 블록|上诉|离职|토토사이트|86-755-|prosecution|Infom\s+ii|infomiii|without credit card|make your first hotel for|起诉块/i.test(text) ||
    /[ぁ-んァ-ヶ]/.test(text) || tokens(source)!==tokens(text) || looksTruncated(source, text) || looksGarbage(source, text)) failures.push([id,lang,source.slice(0,30),text?.slice(0,55)]);
  else if ((lang==="zh-TW" ? /[가-힣饭页码览费务语网图]/ : lang==="zh" ? /[가-힣體飯櫃頁碼瀏覽與設費務語網圖]/ : lang==="en" ? /[가-힣一-龥]/ : /[一-龥]/).test(text) ||
    ["Infomii","Free","Business","Pro"].some(name => new RegExp("(?<![a-zA-Z])"+name+"(?![a-zA-Z])").test(source) && !text.includes(name)))
    warnings.push([id,lang,source.slice(0,24),text.slice(0,50)]);
}
for (const name of ["site/articles","site/messages","lp/lp-copy","editor/card-default-copy","site/demo-copy"]) {
  const dict = load("../src/lib/"+name+".json");
  console.log(name,Object.keys(dict).length);
  for (const [source,row] of Object.entries(dict)) locales.forEach((lang,i)=>check(source,Array.isArray(row)?row[i]:row[lang],lang,name));
}
// Check literal lookups separately from assembled runtime strings.
const known = new Set(["site/messages","lp/lp-copy","site/demo-copy","editor/card-default-copy"]
  .flatMap(name=>Object.keys(load("../src/lib/"+name+".json"))));
for (const path of fs.readdirSync("src",{recursive:true}).filter(file=>/\.tsx?$/.test(file))) {
  const source = fs.readFileSync("src/"+path,"utf8");
  for (const [,literal] of source.matchAll(/\b(?:tr|t)\(("(?:[^"\\]|\\.)*")\)/g)) {
    const key=JSON.parse(literal);
    if (/[ぁ-んァ-ヶ一-龥]/.test(key) && !known.has(key)) failures.push([path,"missing",key]);
  }
}
const posts=getAllPosts();
const structure=s=>JSON.stringify(s.match(/^#{1,5} |^[-] |^\d+\. |\]\([^)]+\)|\*\*|\|/gm));
if (!posts.length) throw Error("No articles found");
for (const {slug} of posts) {
  const original=getPostBySlug(slug,"ja");
  for (const lang of locales) {
    const post=getPostBySlug(slug,lang);
    for (const field of ["title","description","content"]) check(original[field],post[field],lang,slug+"/"+field);
    if ([post.title,post.description].some(text=>!text || /[ぁ-んァ-ヶ]/.test(text)) ||
       !load("../src/lib/site/articles.json")[original.title]?.[locales.indexOf(lang)] ||
       structure(post.content)!==structure(original.content)||post.faq.length!==original.faq.length||post.headings.length!==original.headings.length)
      failures.push([slug,lang,"Markdown/FAQ"]);
  }
}
console.log(posts.length,"articles x 4 translations",failures.length,"errors",warnings.length,"review candidates");
for (const row of [...failures,...warnings]) console.log(JSON.stringify(row));
if (failures.length) process.exitCode=1;

// Offline regression tests. Never contact the translation service.
const { default: assert } = await import("node:assert/strict");
const { preservesContent } = load("../src/lib/translation-integrity.ts");
const { getVisitorLocaleFromHeader } = load("../src/lib/localized-content.ts");
const { languagePath, alternatesFor } = load("../src/lib/seo/locales.ts");
assert.equal(getVisitorLocaleFromHeader("ja;q=0.1,ko-KR;q=0.9"),"ko");
assert.equal(getVisitorLocaleFromHeader("fr,ja;q=0.1"),"en");
assert.equal(getVisitorLocaleFromHeader("zh-CN"),"zh");
assert.equal(languagePath("/lp/business#pricing","en"),"/lp/business?lang=en#pricing");
assert.equal(languagePath("/lp/business#pricing","ja"),"/lp/business#pricing");
assert.equal(alternatesFor("/blog","zh").languages["zh-Hans"],"/blog?lang=zh");
assert.equal(alternatesFor("/blog","ja").canonical,"/blog");
assert.equal(alternatesFor("/blog","ja").languages.ja,"/blog");
assert.equal(alternatesFor("/blog","ja").languages["x-default"],"/blog");
assert.equal(preservesContent("Infomii Pro {count}件","{count} items on Infomii Pro"),true);
for (const invalid of ["Infomii Pro","Infomii {count}","Pro {count}",""]) {
  assert.equal(preservesContent("Infomii Pro {count}件",invalid),false);
}
assert.equal(preservesContent("¥1,280","¥3,480"),false);
assert.equal(preservesContent("[料金](/pricing)","[Plans](/login)"),false);
assert.equal(preservesContent("<b>朝食</b>","Breakfast"),false);
assert.equal(getVisitorLocaleFromHeader("zh-Hant-TW"),"zh-TW");
assert.equal(getVisitorLocaleFromHeader("zh-HK"),"zh-TW");
assert.equal(getVisitorLocaleFromHeader("zh-Hans"),"zh");
assert.equal(alternatesFor("/blog","zh-TW").canonical,"/blog?lang=zh-TW");
assert.equal(alternatesFor("/lp/business","en").canonical,"/lp/business?lang=en");
