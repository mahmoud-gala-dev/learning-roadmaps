#!/usr/bin/env node
// Builds a self-contained preview of the V3 content at v3-preview/index.html.
// The production page at the repo root is not touched. The preview is the same app with:
//   - its own storage namespace, so progress/notes in the preview never mix with the real site
//   - no service worker and no manifest (both would 404 or cache across paths)
//   - a small badge saying it is a preview, with a link back to the original
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'index.html');
const OUT = path.join(ROOT, 'v3-preview');
let html = fs.readFileSync(SRC, 'utf8');

const v3m = /\/\*V3-DATA:BEGIN\*\/const V3=([\s\S]*?);\/\*V3-DATA:END\*\//.exec(html);
const V3 = v3m ? JSON.parse(v3m[1]) : {};
const n = Object.keys(V3).length;

// storage isolation
for (const key of ['rm_state', 'rm_quiz', 'rm_last', 'rm_pos', 'rm_hl', 'rm_ex', 'rm_fc', 'rm_fx', 'rm_theme']) {
  html = html.split(`'${key}'`).join(`'pv_${key}'`);
}
html = html.replace(/indexedDB\.open\('rm_notes'/, "indexedDB.open('pv_rm_notes'");

// no service worker / manifest inside the preview path
html = html.replace(/<link rel="manifest"[^>]*>/, '');
html = html.split("navigator.serviceWorker.register('sw.js')").join("Promise.resolve()");
html = html.replace(/<link rel="icon" href="icon\.svg">/, '<link rel="icon" href="icon.svg">');

// the header link to the previous version is relative to the site root; inside v3-preview/ that
// resolved to /learning-roadmaps/v3-preview/v2/ and 404'd
if (html.includes("a.href = 'v2/'")) html = html.replace("a.href = 'v2/'", "a.href = '../v2/'");
else console.warn('v2 link anchor not found — preview header link left as-is');

// preview badge
const badge = `<style>#pvBadge{position:fixed;inset-inline-start:12px;bottom:12px;z-index:9999;display:flex;gap:8px;align-items:center;
padding:7px 12px;border-radius:999px;background:#4f46e5;color:#fff;font:600 13px/1 Tajawal,system-ui,sans-serif;
box-shadow:0 8px 24px #0006;text-decoration:none}#pvBadge span{font-weight:400;opacity:.9}</style>
<a id="pvBadge" href="../index.html" title="العودة للنسخة الأصلية">معاينة محتوى 3.0 <span>· ${n} درس جديد · النسخة الأصلية ↗</span></a>`;
const cut = html.lastIndexOf('</body>');
if (cut < 0) throw new Error('no closing </body> found');
html = html.slice(0, cut) + badge + '\n' + html.slice(cut);

// guard: the inlined V3 data must still parse after every replacement
const check = /\/\*V3-DATA:BEGIN\*\/const V3=([\s\S]*?);\/\*V3-DATA:END\*\//.exec(html);
if (!check) throw new Error('V3 data block missing from the preview');
JSON.parse(check[1]);

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), html);
fs.copyFileSync(path.join(ROOT, 'icon.svg'), path.join(OUT, 'icon.svg'));
console.log(`preview written: v3-preview/index.html (${(html.length / 1048576).toFixed(2)} MB, ${n} V3 lessons)`);
