#!/usr/bin/env node
// Static + render tests for the built site (spec §13 website testing).
//  1. every inline <script> in index.html must parse
//  2. every V3 lesson must render all 18 sections in a real browser
//  3. no "undefined" / "NaN" leaking into rendered lesson text
// Usage: node tests/v3-static.mjs [--all] [--limit N]
import fs from 'fs';
import path from 'path';
import os from 'os';
import vm from 'vm';
import { execFileSync } from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const args = process.argv.slice(2);
const ALL = args.includes('--all');
const DIST = args.includes('--dist');
const ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const LIMIT = ALL || ONLY || args.includes('--missing') ? 10000 : +(args[args.indexOf('--limit') + 1] || 12);

const results = { scripts: [], lessons: [], errors: [] };

/* 1. inline script syntax */
const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
let m, i = 0;
while ((m = re.exec(html))) {
  i++;
  try { new vm.Script(m[1], { filename: `inline-${i}.js` }); results.scripts.push({ n: i, ok: true }); }
  catch (e) { results.scripts.push({ n: i, ok: false, error: e.message }); results.errors.push(`inline script ${i}: ${e.message}`); }
}

/* 2/3. browser render of every written V3 lesson */
const v3m = /\/\*V3-DATA:BEGIN\*\/const V3=([\s\S]*?);\/\*V3-DATA:END\*\//.exec(html);
const V3 = v3m ? JSON.parse(v3m[1]) : {};
const keys = Object.keys(V3);
const SKIP = +(args[args.indexOf('--skip') + 1] || 0) || 0;
const MAX = args.includes('--max') ? +(args[args.indexOf('--max') + 1] || 0) : 0;
let sample = ONLY ? keys.filter(k => k.includes(ONLY)) : keys.slice(0, LIMIT);
// --missing renders only lessons that have no ok entry yet, so a sweep never re-renders
if (args.includes('--missing')) {
  let have = new Set();
  try { const prev = JSON.parse(fs.readFileSync(path.join(ROOT, 'reports/09-website-regression.json'), 'utf8'));
    have = new Set((prev.lessons || []).filter(l => l.ok).map(l => l.ek)); } catch {}
  sample = sample.filter(k => !have.has(k));
}
if (SKIP) sample = sample.slice(SKIP);
if (MAX) sample = sample.slice(0, MAX);
const HEADS = ['مقدمة الدرس', 'المتطلبات السابقة', 'أهداف التعلم', 'ما هو المفهوم؟', 'لماذا نحتاج إليه؟', 'تشبيهات من الحياة', 'مصطلحات الدرس', 'الصيغة (Syntax)', 'أمثلة الكود وشرحها سطر بسطر', 'الأخطاء الشائعة', 'تصحيح الأخطاء', 'أفضل الممارسات', 'مقارنات', 'تمارين عملية', 'اختبر فهمك', 'مشروع صغير', 'الملخص', 'قاموس المصطلحات والمراجع'];

const DATA = eval('(' + (function block(i) { let d = 0, j = i, q = null, e = false; for (; j < html.length; j++) { const c = html[j]; if (q) { if (e) e = false; else if (c === '\\') e = true; else if (c === q) q = null; } else { if (c === '"' || c === "'") q = c; else if (c === '[' || c === '{') d++; else if (c === ']' || c === '}') { d--; if (!d) { j++; break; } } } } return html.slice(i, j); })(/const DATA\s*=\s*([\[{])/.exec(html).index + /const DATA\s*=\s*([\[{])/.exec(html)[0].length - 1) + ')');

function indexOf(ek) {
  for (const r of DATA) {
    let n = 0;
    for (const s of r.sections) for (const t of s.topics) {
      const subs = t.subTopics || [];
      if (subs.length) { for (const x of subs) { if (r.id + '/' + t.id + '/' + x.id === ek) return [r.id, n]; n++; } }
      else { if (r.id + '/' + t.id === ek) return [r.id, n]; n++; }
    }
  }
  return null;
}

const chrome = ['google-chrome', 'google-chrome-stable', 'chromium'].find(b => { try { execFileSync('which', [b]); return true; } catch { return false; } });
if (!chrome) { results.errors.push('no chrome binary found — render test skipped'); }

/* --dist renders the production split build (small page + per-roadmap JSON) instead of the
   single-file index.html. The full build grows to ~15 MB at 1014 lessons, and chrome pays that
   parse cost on every render; the split build keeps each render fast and exercises the real
   production artefact at the same time. */
let DIST_PORT = 0, distServer = null;
if (DIST) {
  const { execFileSync: ef, spawn } = await import('child_process');
  ef(process.execPath, [path.join(ROOT, 'build/v3-split.mjs')], { stdio: 'ignore' });
  // file:// blocks fetch, so the split page must be served
  const { createServer } = await import('http');
  const QA = path.join(ROOT, 'dist-qa');
  const types = { '.html': 'text/html', '.json': 'application/json', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
  distServer = createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]);
    const file = path.join(QA, rel === '/' ? 'index.html' : rel);
    if (!file.startsWith(QA) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((ok) => distServer.listen(0, '127.0.0.1', ok));
  DIST_PORT = distServer.address().port;
}

// concurrent render: each lesson gets its own chrome profile; CONC at a time
const CONC = Math.max(1, +(args[args.indexOf('--conc') + 1] || 1) || 1);
const { execFile } = await import('child_process');
const { promisify } = await import('util');
const run = promisify(execFile);

import { judge } from './v3-judge.mjs';

async function checkOne(ek) {
  const pos = indexOf(ek);
  if (!pos) return { ek, error: 'not in inventory' };
  // The split page fetches v3-data/<roadmap>.json, and Chrome refuses fetch from a file://
  // document, so a split page opened from disk renders nothing at all. Serve it over http.
  const url = DIST
    ? `http://127.0.0.1:${DIST_PORT}/index.html#${pos[0]}/L${pos[1]}`
    : 'file://' + path.join(ROOT, 'index.html') + '#' + pos[0] + '/L' + pos[1];
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'v3t-'));
  let dom = '';
  try {
    const r = await run(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox', '--user-data-dir=' + prof, '--virtual-time-budget=4000', '--dump-dom', url], { encoding: 'utf8', timeout: 90000, maxBuffer: 128 * 1024 * 1024 });
    dom = r.stdout;
  } catch (e) { return { ek, error: 'chrome failed ' + e.message }; }
  const j = judge(dom, ek);
  return { ek, ...j };
}

let cursor = 0;
async function worker() {
  while (cursor < sample.length) {
    const ek = sample[cursor++];
    const r = await checkOne(ek);
    if (r.error) { results.errors.push(`${ek}: ${r.error}`); continue; }
    results.lessons.push({ ek: r.ek, ok: r.ok, missing: r.missing, badValue: r.badValue, sections: r.sections, chars: r.chars });
    if (!r.ok) results.errors.push(`${ek}: sections=${r.sections} chars=${r.chars} missing=${r.missing.join(',')} badValue=${r.badValue}`);
  }
}
await Promise.all(Array.from({ length: Math.min(CONC, sample.length) }, worker));
results.lessons.sort((a, b) => a.ek.localeCompare(b.ek));

// merge with existing evidence so a --only run does not erase earlier lessons
const regPath = path.join(ROOT, 'reports/09-website-regression.json');
let prev = { scripts: [], lessons: [], errors: [] };
try { prev = JSON.parse(fs.readFileSync(regPath, 'utf8')); } catch {}
const tested = new Set(results.lessons.map(l => l.ek));
const merged = {
  // keep any provenance block a previous run recorded; dropping it silently un-verifies every
  // lesson in the file
  ...(prev.verifiedWith ? { verifiedWith: prev.verifiedWith } : {}),
  scripts: results.scripts.length ? results.scripts : (prev.scripts || []),
  lessons: [...(prev.lessons || []).filter(l => !tested.has(l.ek)), ...results.lessons].sort((a, b) => a.ek.localeCompare(b.ek)),
  errors: results.errors
};
/* A partial run cannot speak for the whole file, but deleting the provenance block silently
   un-verifies every lesson an earlier run produced. Instead, keep the block and append a record of
   this run with the tree it ran on, so evidence from different chunks stays traceable. Entries
   written by the current runner also carry their own sections/chars counters. */
if (results.lessons.length) {
  const { execFileSync } = await import('child_process');
  let tree = 'unknown';
  try {
    tree = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
    const dirty = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).trim();
    if (dirty) tree += '+dirty';
  } catch {}
  const prevW = merged.verifiedWith || {};
  const runs = (prevW.runs || []).concat([{
    at: new Date().toISOString(),
    tree,
    lessons: results.lessons.length,
    ok: results.lessons.filter(l => l.ok).length,
    method: DIST ? 'served split build (dist-qa over http on 127.0.0.1)' : 'inlined index.html',
    checker: 'tests/v3-judge.mjs'
  }]);
  merged.verifiedWith = { ...prevW, runs };
  if (!merged.verifiedWith.tree) merged.verifiedWith.tree = tree;
}
if (distServer) { try { distServer.close(); } catch {} }
fs.writeFileSync(regPath, JSON.stringify(merged, null, 2));
// the human-readable report (09-WEBSITE-REGRESSION-REPORT.md) is maintained by hand;
// this run only refreshes the machine-readable results it cites.
console.log(`scripts ok ${results.scripts.filter(s => s.ok).length}/${results.scripts.length}; lessons ok ${results.lessons.filter(l => l.ok).length}/${results.lessons.length}`);
if (results.errors.length) { results.errors.slice(0, 20).forEach(e => console.log('  ' + e)); process.exit(1); }
