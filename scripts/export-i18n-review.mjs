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
import path from "node:path";
load.extensions[".webp"] = mod => { mod.exports = {}; };
const { topicFor } = load("../src/app/blog/topics.ts");
const { exampleFor } = load("../src/app/blog/examples.ts");
const out = process.argv[2];
if (!out) throw Error("Specify a new output directory");
fs.mkdirSync(out);
function cell(value) {
  const safe = String(value ?? "").replace(/^([\s]*[=+@-])/, "'$1");
  return '"' + safe.replaceAll('"', '""') + '"';
}
const posts = getAllPosts();
for (const [index, lang] of locales.entries()) {
  const rows = [["Context", "Japanese", lang, "Suggested revision", "Status", "Reviewer", "Notes"]];
  function add(context, original, translation) {
    rows.push([context, original, translation, "", "Pending", "", ""]);
  }
  for (const name of ["site/articles","site/messages","lp/lp-copy","editor/card-default-copy","site/demo-copy"]) {
    for (const [source,row] of Object.entries(load("../src/lib/"+name+".json"))) {
      add(name, source, Array.isArray(row) ? row[index] : row[lang]);
    }
  }
  for (const {slug} of posts) {
    const source = getPostBySlug(slug,"ja");
    const target = getPostBySlug(slug,lang);
    for (const key of ["title","description","content"]) add(slug+"/"+key,source[key],target[key]);
    const example = exampleFor(slug,topicFor(slug));
    if (example) {
      [example.title,...example.rows.flatMap(r=>[r.label,r.value])].forEach((field,i)=>{
        add(slug+"/example/"+i,field.ja,field[lang]);
      });
    }
  }
  fs.writeFileSync(path.join(out,lang+".csv"),"\uFEFF"+rows.map(row=>row.map(cell).join(",")).join("\r\n"));
  console.log(lang,rows.length-1);
}
