// Spot check on the built preview: quiz present and lesson-own, legacy quiz absent,
// header chip shows completion. Usage: node tests/v3-spot.mjs <roadmap>/L<n> ...
import fs from 'fs'; import path from 'path'; import os from 'os';
import { execFile } from 'child_process'; import { promisify } from 'util';
const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'v3-preview/index.html'), 'utf8');
const DATA = eval('(' + (function block(i) { let d = 0, j = i, q = null, e = false; for (; j < html.length; j++) { const c = html[j]; if (q) { if (e) e = false; else if (c === '\\') e = true; else if (c === q) q = null; } else { if (c === '"' || c === "'") q = c; else if (c === '[' || c === '{') d++; else if (c === ']' || c === '}') { d--; if (!d) { j++; break; } } } } return html.slice(i, j); })(/const DATA\s*=\s*([\[{])/.exec(html).index + /const DATA\s*=\s*([\[{])/.exec(html)[0].length - 1) + ')');
function eks(r) { const out = []; for (const s of r.sections) for (const t of s.topics) { const subs = t.subTopics || []; if (subs.length) { for (const x of subs) out.push(r.id + '/' + t.id + '/' + x.id); } else out.push(r.id + '/' + t.id); } return out; }
const targets = process.argv.slice(2).map(a => { const [rid, l] = a.split('/L'); return { rid, i: +l }; });
const jobs = [];
for (const t of targets) { const r = DATA.find(x => x.id === t.rid); const L = eks(r); jobs.push({ ...t, ek: L[t.i] }); }
async function one(j) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-'));
  const url = 'file://' + path.join(ROOT, 'v3-preview/index.html') + '#' + j.rid + '/L' + j.i;
  let dom = '';
  try { const r = await run('google-chrome', ['--headless=new', '--disable-gpu', '--no-sandbox', '--user-data-dir=' + prof, '--virtual-time-budget=7000', '--dump-dom', url], { encoding: 'utf8', timeout: 90000, maxBuffer: 256 * 1024 * 1024 }); dom = r.stdout; }
  catch (e) { return { ...j, err: e.message.slice(0, 70) }; }
  const legacy = (dom.match(/class="lcard c-quiz"/g) || []).length;
  const quizSection = (dom.match(/class="lsec v3sec c-quiz"/g) || []).length;
  const v3q = (dom.match(/class="v3q"/g) || []).length;
  const v3card = dom.includes('v3card');
  const m = /<p class="v3qq">([\s\S]*?)<\/p>/.exec(dom);
  const firstQ = m ? m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '';
  const pp = /<span class="pp"[^>]*>([^<]*)</.exec(dom);
  let want = '';
  try { const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/v3', j.ek + '.json'), 'utf8')); want = ((c.quiz && c.quiz[0] && c.quiz[0].q) || '').replace(/\s+/g, ' ').trim(); } catch (e) { want = 'NO CONTENT FILE'; }
  const norm = s => (s || '').replace(/[^\u0621-\u064Aa-zA-Z0-9]+/g, '');
  const own = norm(want) && norm(firstQ).includes(norm(want).slice(0, 24));
  const ok = want === 'NO CONTENT FILE' ? legacy > 0 : (own && legacy === 0 && v3q > 0 && v3card);
  return { ...j, legacy, quizSection, v3q, v3card, firstQ, want, own, pp: pp ? pp[1] : '', ok };
}
const out = []; for (const j of jobs) out.push(await one(j));
let bad = 0;
for (const o of out) {
  if (!o.ok) bad++;
  console.log(`${o.ok ? 'OK  ' : 'FAIL'} ${o.rid} L${o.i} card=${o.v3card} quizSection=${o.quizSection} v3q=${o.v3q} legacy=${o.legacy} own=${o.own ? 'y' : 'n'} pp=${o.pp} q="${(o.firstQ || '').slice(0, 44)}" want="${(o.want || '').slice(0, 34)}"`);
}
console.log(`\n${out.length - bad}/${out.length} OK`);
