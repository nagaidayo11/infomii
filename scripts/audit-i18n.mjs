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
function check(source, text, lang, id) {
  if ((source.includes("チェックアウト") && lang.startsWith("zh") && !text?.includes("退房")) || !text?.trim() || /appeal block|호소 블록|上诉|离职|토토사이트|86-755-|prosecution|Infom\s+ii|infomiii|without credit card|make your first hotel for|起诉块/i.test(text) ||
    /[ぁ-んァ-ヶ]/.test(text) || tokens(source)!==tokens(text)) failures.push([id,lang,source.slice(0,30),text?.slice(0,55)]);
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
assert.equal(alternatesFor("/blog","zh").languages["zh-Hans"],"/blog?lang=zh");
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
