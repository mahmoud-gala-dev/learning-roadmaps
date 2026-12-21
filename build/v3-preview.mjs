#!/usr/bin/env node
// Builds the preview at v3-preview/ from the split production build (dist/): the page a reader
// gets, plus the per-roadmap data it fetches. The root index.html on main is not touched.
//
// Why the split build and not the single file: at 760+ lessons the single file passes 12 MB and
// takes tens of seconds to become interactive on a phone, which also made the browser pass test
// something nobody will ever load. The preview is now index + v3-data, same as production.
//
// The preview keeps its own storage namespace so its progress and notes never mix with the site.
// Usage: node build/v3-preview.mjs
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(ROOT, 'v3-preview');

// always rebuild the split output first, so the preview can never lag the content
try {
  execFileSync(process.execPath, [path.join(ROOT, 'build/v3-split.mjs')], { stdio: 'ignore' });
} catch (e) {
  // a degraded sandbox can refuse to fork; the preview still works from the dist/ on disk
  const mf = (() => { try { return JSON.parse(fs.readFileSync(path.join(DIST, 'v3-data/index.json'), 'utf8')); } catch { return null; } })();
  const head = (() => {
    // read the ref directly: in a sandbox that cannot fork, spawning git fails too
    try {
      const ref = fs.readFileSync(path.join(ROOT, '.git/HEAD'), 'utf8').trim();
      const sha = ref.startsWith('ref: ') ? fs.readFileSync(path.join(ROOT, '.git', ref.slice(5)), 'utf8').trim() : ref;
      return sha.slice(0, 7);
    } catch { return 'unknown'; }
  })();
  console.warn('!! split build did not run (' + (e.signal || e.code || e.message) + ') — FALLING BACK TO THE dist/ ON DISK');
  console.warn('!! that dist/ is: tree ' + head + ', ' + (mf ? mf.lessonCount + ' lessons, built ' + mf.generatedAt : 'manifest unreadable'));
  console.warn('!! if those numbers are not what you just merged, the preview you are about to publish is STALE');
}

const manifest = JSON.parse(fs.readFileSync(path.join(DIST, 'v3-data', 'index.json'), 'utf8'));
const n = manifest.lessonCount;
let html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

// storage isolation
for (const key of ['rm_state', 'rm_quiz', 'rm_last', 'rm_pos', 'rm_hl', 'rm_ex', 'rm_fc', 'rm_fx', 'rm_theme']) {
  html = html.split(`'${key}'`).join(`'pv_${key}'`);
}
html = html.replace(/indexedDB\.open\('rm_notes'/, "indexedDB.open('pv_rm_notes'");

// no service worker / manifest inside the preview path
html = html.replace(/<link rel="manifest"[^>]*>/, '');
html = html.split("navigator.serviceWorker.register('sw.js')").join("Promise.resolve()");

// the header link to the previous version is relative to the site root; inside v3-preview/ that
// resolved to /learning-roadmaps/v3-preview/v2/ and 404'd
if (html.includes("a.href = 'v2/'")) html = html.replace("a.href = 'v2/'", "a.href = '../v2/'");
else console.warn('v2 link anchor not found — preview header link left as-is');

// preview badge
const badge = `<style>#pvBadge{position:fixed;inset-inline-start:12px;bottom:12px;z-index:9999;display:flex;gap:8px;align-items:center;
padding:7px 12px;border-radius:999px;background:#4f46e5;color:#fff;font:600 13px/1 Tajawal,system-ui,sans-serif;
box-shadow:0 8px 24px #0006;text-decoration:none}#pvBadge span{font-weight:400;opacity:.9}
/* the phone bottom bar is fixed at the same edge; the badge sat on top of it and swallowed taps */
@media(max-width:700px){#pvBadge{display:none}}</style>
<a id="pvBadge" href="../index.html" title="العودة للنسخة الأصلية">معاينة محتوى 3.0 <span>· ${n} درس جديد · النسخة الأصلية ↗</span></a>`;
const cut = html.lastIndexOf('</body>');
if (cut < 0) throw new Error('no closing </body> found');
html = html.slice(0, cut) + badge + '\n' + html.slice(cut);

// guard: the (now empty) V3 data block must still be there for the lazy loader to fill
const check = /\/\*V3-DATA:BEGIN\*\/const V3=([\s\S]*?);\/\*V3-DATA:END\*\//.exec(html);
if (!check) throw new Error('V3 data block missing from the preview');
if (!html.includes('v3-data/')) throw new Error('preview lost the per-roadmap loader');

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), html);
fs.rmSync(path.join(OUT, 'v3-data'), { recursive: true, force: true });
fs.cpSync(path.join(DIST, 'v3-data'), path.join(OUT, 'v3-data'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'icon.svg'), path.join(OUT, 'icon.svg'));
const dataMb = manifest.roadmaps.reduce((a, r) => a + r.bytes, 0) / 1048576;
console.log(`preview written: v3-preview/index.html (${(html.length / 1048576).toFixed(2)} MB, ${n} V3 lessons) + v3-data/ (${dataMb.toFixed(1)} MB across ${manifest.roadmaps.length} roadmaps)`);
