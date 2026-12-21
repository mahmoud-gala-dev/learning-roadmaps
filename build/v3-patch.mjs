#!/usr/bin/env node
/* One-time/idempotent patch of index.html to host the V3 lesson renderer.
   - V3 data markers (filled by build/v3-merge.mjs)
   - renderer block from build/v3-render.js
   - stylesheet from build/v3.css
   - search also looks inside V3 lesson text
   Safe to re-run. */
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const HTML = path.join(ROOT, 'index.html');
const render = fs.readFileSync(path.join(ROOT, 'build/v3-render.js'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'build/v3.css'), 'utf8');
let s = fs.readFileSync(HTML, 'utf8');
let changed = 0;

/* 1. data markers */
if (!s.includes('/*V3-DATA:BEGIN*/')) {
  const a = 'const META={django_roadmap:';
  if (!s.includes(a)) throw new Error('anchor const META not found');
  s = s.replace(a, '/*V3-DATA:BEGIN*/const V3={};/*V3-DATA:END*/\n' + a);
  changed++;
}

/* 2. renderer block */
const RB = '/*V3-RENDER:BEGIN*/', RE = '/*V3-RENDER:END*/';
const rblock = RB + render + RE;
if (s.includes(RB)) {
  s = s.replace(new RegExp(RB.replace(/[*/]/g, m => '\\' + m) + '[\\s\\S]*?' + RE.replace(/[*/]/g, m => '\\' + m)), () => rblock);
} else {
  const a = 'window.__go=(id,p)=>{';
  if (!s.includes(a)) throw new Error('anchor window.__go not found');
  s = s.replace(a, () => rblock + '\n' + a);
}
changed++;

/* 3. stylesheet */
const SB = '<style id="v3css">', SE = '</style>';
if (s.includes(SB)) {
  s = s.replace(new RegExp('<style id="v3css">[\\s\\S]*?</style>'), () => SB + css + SE);
} else {
  s = s.replace('</body>', SB + css + SE + '</body>');
}
changed++;

/* 4. search inside V3 text */
const oldCond = "||e.includes(q)||(x&&(x.c.toLowerCase().includes(q)||x.n.toLowerCase().includes(q))))";
const newCond = "||e.includes(q)||(V3TXT[l.ek]||'').includes(q)||(x&&(x.c.toLowerCase().includes(q)||x.n.toLowerCase().includes(q))))";
if (s.includes(oldCond)) { s = s.replace(oldCond, () => newCond); changed++; }

/* 5. V3TXT index built once, right after the renderer */
if (!s.includes('const V3TXT={};')) {
  const a = 'const _ltV3=lessonTab;';
  const idx = "const V3TXT={};for(const _k in V3){const _v=V3[_k];V3TXT[_k]=[_v.titleAr,_v.titleEn,_v.introduction,_v.what,_v.why,(_v.objectives||[]).join(' '),(_v.summary||[]).join(' '),(_v.terms||[]).map(t=>t.ar+' '+t.en).join(' ')].join(' ').toLowerCase()}\n";
  s = s.replace(a, idx + a);
  changed++;
}

fs.writeFileSync(HTML, s);
console.log('patch ok — steps applied:', changed, 'size', s.length);
