#!/usr/bin/env node
// Production build with per-roadmap V3 data, loaded on demand.
//
// Why: the single-file build inlines every lesson into index.html. At 1014 lessons that is a
// ~15-16 MB document a phone has to parse before it shows anything. This build keeps the same
// app but moves the lesson payload into one JSON file per roadmap under v3-data/, and the page
// fetches a roadmap the first time a reader opens one of its lessons.
//
// It writes to dist/ and never touches index.html or v3-preview/, so the current preview keeps
// working exactly as it does today.
//
// Usage: node build/v3-split.mjs [--out dist]
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const OUT = path.resolve(ROOT, args.includes('--out') ? args[args.indexOf('--out') + 1] : 'dist');

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const m = /\/\*V3-DATA:BEGIN\*\/const V3=([\s\S]*?);\/\*V3-DATA:END\*\//.exec(html);
if (!m) {
  console.error('no V3-DATA block found in index.html — run node build/v3-merge.mjs first');
  process.exit(1);
}
const V3 = JSON.parse(m[1]);
const keys = Object.keys(V3);
if (!keys.length) {
  console.error('V3 data is empty');
  process.exit(1);
}

// group lessons by roadmap (the first path segment of the lesson key)
const byRoadmap = {};
for (const k of keys) {
  const rm = k.split('/')[0];
  (byRoadmap[rm] = byRoadmap[rm] || {})[k] = V3[k];
}

fs.rmSync(path.join(OUT, 'v3-data'), { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'v3-data'), { recursive: true });

const manifest = { generatedAt: new Date().toISOString(), lessonCount: keys.length, roadmaps: [] };
let dataBytes = 0;
for (const [rm, lessons] of Object.entries(byRoadmap)) {
  const body = JSON.stringify(lessons);
  fs.writeFileSync(path.join(OUT, 'v3-data', rm + '.json'), body);
  dataBytes += Buffer.byteLength(body);
  manifest.roadmaps.push({ id: rm, lessons: Object.keys(lessons).length, bytes: Buffer.byteLength(body) });
}
fs.writeFileSync(path.join(OUT, 'v3-data', 'index.json'), JSON.stringify(manifest, null, 1));

// compact search index: a reader can search before opening any roadmap, so the box needs a
// haystack per lesson without pulling 13 MB. Titles plus the opening of the lesson text.
const sidx = [];
for (const k of keys) {
  const v = V3[k];
  const txt = [v.titleAr, v.titleEn, (v.introduction || '').slice(0, 260), (v.what || '').slice(0, 200),
    (v.terms || []).map(t => t.ar + ' ' + t.en).join(' '), (v.objectives || []).join(' ')].join(' ');
  sidx.push([k, txt.toLowerCase()]);
}
fs.writeFileSync(path.join(OUT, 'v3-data', 'search.json'), JSON.stringify(sidx));

// the page keeps an empty V3 and fills it per roadmap
let out = html.replace(
  /\/\*V3-DATA:BEGIN\*\/const V3=[\s\S]*?;\/\*V3-DATA:END\*\//,
  '/*V3-DATA:BEGIN*/const V3={};/*V3-DATA:END*/'
);

const LOADER = `
/* ---------- per-roadmap lazy loading (production build) ---------- */
window.__v3Manifest=${JSON.stringify(manifest.roadmaps)};
window.__v3Loads={};
window.__v3Index=function(v){return [v.titleAr,v.titleEn,v.introduction,v.what,v.why,(v.objectives||[]).join(' '),(v.summary||[]).join(' '),(v.terms||[]).map(function(t){return t.ar+' '+t.en}).join(' ')].join(' ').toLowerCase()};
window.__v3Load=function(rm){
  if(!rm)return Promise.resolve({});
  if(window.__v3Loads[rm])return window.__v3Loads[rm];
  window.__v3Loads[rm]=fetch('v3-data/'+rm+'.json',{cache:'force-cache'}).then(function(r){
    if(!r.ok)throw new Error('v3-data/'+rm+'.json '+r.status);
    return r.json();
  }).then(function(d){
    for(var k in d){V3[k]=d[k];V3TXT[k]=window.__v3Index(d[k]);}
    return d;
  }).catch(function(e){
    console.error('تعذّر تحميل بيانات المسار',rm,e);
    window.__v3Loads[rm]=null;
    return {};
  });
  return window.__v3Loads[rm];
};
window.__v3LoadAll=function(){
  return Promise.all((window.__v3Manifest||[]).map(function(x){return window.__v3Load(x.id)}));
};
/* re-enter the lesson view once its roadmap arrives */
(function(){
  var prev=lessonTab;
  lessonTab=function(r,dir){
    var x=lessons(r)[POS[r.id]||0];
    if(x&&!V3[x.ek]){
      window.__v3Load(x.ek.split('/')[0]).then(function(){prev(r,dir)});
      return;
    }
    prev(r,dir);
  };
})();
/* search must see every roadmap, not just the loaded ones */
(function(){
  var loaded=false;
  document.addEventListener('input',function(e){
    var t=e.target;
    if(!t||!t.id||!/search|q|find/i.test(t.id))return;
    if(loaded)return;
    loaded=true;
    window.__v3LoadAll();
  },true);
})();
`;

const anchor = '/*V3-RENDER:END*/';
if (!out.includes(anchor)) {
  console.error('no V3-RENDER:END anchor — cannot install the loader');
  process.exit(1);
}
out = out.replace(anchor, LOADER + '\n' + anchor);
fs.writeFileSync(path.join(OUT, 'index.html'), out);

const kb = n => (n / 1024).toFixed(0) + ' KB';
// --- QA-lite page: same app, legacy lesson text stripped ---
// Chrome pays the parse cost of the inline legacy data (EXPL/EXMP, ~4 MB) on every render, which
// makes rendering 1000 lessons for QA take hours. The QA page drops that payload: it is only used
// by the render test, never shipped.
function stripLiteral(html, name) {
  const at = html.indexOf('const ' + name + '=');
  if (at < 0) return html;
  const start = html.indexOf('=', at) + 1;
  let i = start, depth = 0, q = null, esc = false;
  for (; i < html.length; i++) {
    const c = html[i];
    if (q) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') q = c;
    else if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') { depth--; if (!depth) { i++; break; } }
  }
  const empty = html[start] === '{' ? '{}' : '[]';
  return html.slice(0, start) + empty + html.slice(i);
}
let qa = out;
qa = stripLiteral(qa, 'EXPL');
qa = stripLiteral(qa, 'EXMP');
const QA = path.join(ROOT, 'dist-qa');
fs.mkdirSync(QA, { recursive: true });
fs.cpSync(path.join(OUT, 'v3-data'), path.join(QA, 'v3-data'), { recursive: true });
fs.writeFileSync(path.join(QA, 'index.html'), qa);
console.log(`  qa page         ${kb(Buffer.byteLength(qa))} (legacy text stripped, render test only)`);

console.log(`split build: ${OUT}`);
console.log(`  index.html      ${kb(Buffer.byteLength(out))} (was ${kb(Buffer.byteLength(html))})`);
console.log(`  v3-data/        ${kb(dataBytes)} across ${manifest.roadmaps.length} roadmaps`);
for (const r of manifest.roadmaps) console.log(`    ${r.id.padEnd(28)} ${String(r.lessons).padStart(4)} lessons  ${kb(r.bytes)}`);
