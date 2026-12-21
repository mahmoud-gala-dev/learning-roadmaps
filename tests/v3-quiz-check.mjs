// Per-roadmap quiz check: for each roadmap open L0 and L50, render the page in Chrome and assert
//  (a) the lesson's own quiz is present in the V3 card,
//  (b) its first question is the one in that lesson's content JSON,
//  (c) no legacy quiz card is left over.
import fs from 'fs'; import path from 'path'; import os from 'os';
import { execFile } from 'child_process'; import { promisify } from 'util';
const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'v3-preview/index.html'), 'utf8');
const DATA = eval('(' + (function block(i) { let d = 0, j = i, q = null, e = false; for (; j < html.length; j++) { const c = html[j]; if (q) { if (e) e = false; else if (c === '\\') e = true; else if (c === q) q = null; } else { if (c === '"' || c === "'") q = c; else if (c === '[' || c === '{') d++; else if (c === ']' || c === '}') { d--; if (!d) { j++; break; } } } } return html.slice(i, j); })(/const DATA\s*=\s*([\[{])/.exec(html).index + /const DATA\s*=\s*([\[{])/.exec(html)[0].length - 1) + ')');
function eks(r) { const out = []; for (const s of r.sections) for (const t of s.topics) { const subs = t.subTopics || []; if (subs.length) { for (const x of subs) out.push(r.id + '/' + t.id + '/' + x.id); } else out.push(r.id + '/' + t.id); } return out; }
const jobs = [];
for (const r of DATA) { const L = eks(r); for (const i of [0, 50]) if (i < L.length) jobs.push({ rid: r.id, i, ek: L[i] }); }
async function one(j) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'vq-'));
  const url = 'file://' + path.join(ROOT, 'v3-preview/index.html') + '#' + j.rid + '/L' + j.i;
  let dom = '';
  try { const r = await run('google-chrome', ['--headless=new', '--disable-gpu', '--no-sandbox', '--user-data-dir=' + prof, '--virtual-time-budget=3000', '--dump-dom', url], { encoding: 'utf8', timeout: 90000, maxBuffer: 256 * 1024 * 1024 }); dom = r.stdout; }
  catch (e) { return { ...j, err: e.message.slice(0, 80) }; }
  const legacy = (dom.match(/class="lcard c-quiz"/g) || []).length;
  const v3q = (dom.match(/class="v3q"/g) || []).length;
  const m = /<p class="v3qq">([\s\S]*?)<\/p>/.exec(dom);
  const firstQ = m ? m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '';
  const pp = /<span class="pp"[^>]*>([^<]*)</.exec(dom);
  let want = '';
  try { const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/v3', j.ek + '.json'), 'utf8')); want = ((c.quiz && c.quiz[0] && c.quiz[0].q) || '').replace(/\s+/g, ' ').trim(); }
  catch (e) { want = 'NO CONTENT FILE'; }
  return { ...j, legacy, v3q, firstQ, pp: pp ? pp[1] : '', want };
}
const out = []; let cur = 0;
await Promise.all(Array.from({ length: 6 }, async () => { while (cur < jobs.length) out.push(await one(jobs[cur++])); }));
out.sort((a, b) => a.rid.localeCompare(b.rid) || a.i - b.i);
const norm = s => (s || '').replace(/[^\u0621-\u064Aa-zA-Z0-9]+/g, ' ').trim();
let bad = 0;
for (const o of out) {
  const own = norm(o.firstQ) && norm(o.want) && norm(o.firstQ).startsWith(norm(o.want).slice(0, 20));
  const ok = own && o.legacy === 0 && o.v3q > 0;
  if (!ok) bad++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${o.rid} L${o.i} legacy=${o.legacy} v3q=${o.v3q} pp=${o.pp} own=${own ? 'y' : 'n'} q="${(o.firstQ || '').slice(0, 46)}" want="${(o.want || '').slice(0, 36)}"`);
}
console.log(`\n${out.length - bad}/${out.length} pages OK`);
process.exit(bad ? 1 : 0);
