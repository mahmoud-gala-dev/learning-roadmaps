// بناء محتوى JavaScript: دمج دروس من /downloads/wip-js، تشغيل كل مثال على Node، وإعادة توليد فهرس البحث.
// التشغيل: node tools/build-js.mjs
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { buildSearch } from './build-search.mjs';

const ROOT = '/downloads/v2site';
const WIP = '/downloads/wip-js';
const TMP = '/tmp/jsrun';
const MOD = path.join(ROOT, 'data/js.json');
const TODAY = new Date().toISOString().slice(0, 10);
const NODE = process.version.replace(/^v/, '');

fs.mkdirSync(TMP, { recursive: true });

const mod = JSON.parse(fs.readFileSync(MOD, 'utf8'));
const byId = new Map();
for (const s of mod.sections) for (const l of s.lessons) byId.set(l.id, { section: s, lesson: l });

function runJs(code, tag) {
  const f = path.join(TMP, tag.replace(/[^a-z0-9]+/gi, '_') + '.mjs');
  fs.writeFileSync(f, code, 'utf8');
  try {
    const out = execFileSync(process.execPath, ['--no-warnings', f], { encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] });
    return { ok: true, out };
  } catch (e) {
    return { ok: false, out: (e.stdout || '') + '', err: ((e.stderr || '') + '' + String(e.message || '')).trim() };
  }
}

const wipFiles = fs.existsSync(WIP) ? fs.readdirSync(WIP).filter(f => /\.mjs$/.test(f)).sort() : [];
if (!wipFiles.length) { console.error('مفيش ملفات في ' + WIP); process.exit(1); }

const report = [];
let failed = 0;

for (const file of wipFiles) {
  const lessons = (await import(path.join(WIP, file))).default;
  for (const w of lessons) {
    const hit = byId.get(w.id);
    if (!hit) { console.error('درس مش موجود: ' + w.id); failed++; continue; }
    const target = hit.lesson;
    // وراثة تأكيدات المخرجات من النسخة المحفوظة (بتتحفظ في data وتُختبر في كل بناء)
    (w.examples||[]).forEach((ex,i)=>{ const t=(target.examples||[])[i]; if(!ex.expect && t && t.expect) ex.expect=t.expect; });
    if (w.challenge && target.challenge && !w.challenge.expect && target.challenge.expect) w.challenge.expect = target.challenge.expect;
    const req = ['title', 'summary', 'why', 'theory', 'examples', 'usage', 'mistakes', 'bestPractices', 'summaryPoints', 'quiz', 'challenge'];
    const missing = req.filter(k => w[k] === undefined || w[k] === null || (Array.isArray(w[k]) && !w[k].length));
    if (missing.length) { console.error(w.id + ' ناقص: ' + missing.join(', ')); failed++; continue; }
    for (const q of w.quiz) {
      if (!q.q || !Array.isArray(q.options) || q.options.length !== 4 || typeof q.answer !== 'number' || !q.explain) {
        console.error(w.id + ' كويز غلط: ' + JSON.stringify(q).slice(0, 120)); failed++;
      }
    }

    // الملاحظات ممكن تحدد السطر بنص مميز (`at`) بدل رقم محسوب بالإيد
    for (const b of [...w.examples, ...(w.challenge ? [w.challenge] : [])]) {
      if (!b || !b.code || !b.notes) continue;
      const lines = b.code.split('\n');
      for (const n of b.notes) {
        if (n.at === undefined) continue;
        const hits = lines.map((t, i) => (t.includes(n.at) ? i + 1 : 0)).filter(Boolean);
        if (hits.length !== 1) { console.error(w.id + ' ملاحظة مش فريدة: ' + n.at + ' (' + hits.length + ')'); failed++; continue; }
        n.line = hits[0];
        delete n.at;
      }
    }

    let runs = 0, ok = 0;
    for (const ex of w.examples) {
      const r = runJs(ex.code, w.id + '-' + (ex.kind || 'x') + '-' + runs);
      runs++;
      if (r.ok && ex.expect && !r.out.includes(ex.expect)) { ex.err = 'المخرجات مش فيها: ' + ex.expect; console.error('تأكيد فشل في ' + w.id + ': ' + ex.expect); failed++; }
      else if (r.ok) { ok++; ex.out = r.out.replace(/\s+$/, ''); delete ex.err; }
      else { ex.err = r.err.replace(/\s+$/, ''); console.error('فشل تشغيل مثال في ' + w.id + ':\n' + r.err.slice(0, 900)); failed++; }
    }
    if (w.challenge && w.challenge.solution) {
      const r = runJs(w.challenge.solution, w.id + '-challenge');
      runs++;
      if (r.ok && w.challenge.expect && !r.out.includes(w.challenge.expect)) { console.error('تأكيد فشل (تحدي) في ' + w.id + ': ' + w.challenge.expect); failed++; }
      else if (r.ok) { ok++; w.challenge.out = r.out.replace(/\s+$/, ''); }
      else { console.error('فشل حل التحدي في ' + w.id + ':\n' + r.err.slice(0, 900)); failed++; }
    }

    for (const k of Object.keys(w)) target[k] = w[k];
    const allRan = runs > 0 && ok === runs;
    target.status = allRan ? 'reviewed' : 'draft';
    target.updated = TODAY;
    target.reviewedBy = allRan ? 'Instinct — كل الأمثلة اتنفذت على Node ' + NODE : null;
    target.ran = { runtime: 'Node ' + NODE, at: TODAY, samples: ok, of: runs };
    report.push({ id: w.id, samples: ok + '/' + runs, chars: JSON.stringify(w).length });
  }
}

// تصحيح أرقام الملاحظات: لو الملاحظة بتشاور على سطر فاضي أو بره الكود، ننقلها لأقرب سطر كود بعدها
function fixNotes(l) {
  const blocks = [...(l.examples || []), ...(l.challenge ? [l.challenge] : [])];
  for (const b of blocks) {
    if (!b.code || !b.notes) continue;
    const lines = b.code.split('\n');
    for (const n of b.notes) {
      const i = Number(n.line);
      if (i >= 1 && i <= lines.length && lines[i - 1].trim()) { n.line = i; continue; }
      let pick = 0;
      for (let k = Math.max(1, i); k <= lines.length; k++) if (lines[k - 1].trim()) { pick = k; break; }
      if (!pick) for (let k = Math.min(lines.length, i - 1); k >= 1; k--) if (lines[k - 1].trim()) { pick = k; break; }
      if (pick) n.line = pick;
    }
  }
}
for (const s of mod.sections) for (const l of s.lessons) if (l.status !== 'stub') fixNotes(l);

// تمرير تعويضي: تشغيل أمثلة أي درس مكتوب لسه من غير ناتج مسجل
let backfill = 0;
for (const s of mod.sections) for (const l of s.lessons) {
  if (l.status === 'stub') continue;
  let ok = 0, runs = 0;
  for (const ex of (l.examples || [])) {
    if (ex.out !== undefined && ex.out !== null) continue;
    const r = runJs(ex.code, l.id + '-bf-' + runs);
    runs++;
    if (r.ok) { ok++; ex.out = r.out.replace(/\s+$/, ''); }
    else { console.error('فشل تعويضي في ' + l.id + ':\n' + r.err.slice(0, 600)); failed++; }
  }
  if (l.challenge && l.challenge.solution && (l.challenge.out === undefined || l.challenge.out === null)) {
    const r = runJs(l.challenge.solution, l.id + '-bf-challenge');
    runs++;
    if (r.ok) { ok++; l.challenge.out = r.out.replace(/\s+$/, ''); }
    else { console.error('فشل تعويضي (تحدي) في ' + l.id + ':\n' + r.err.slice(0, 600)); failed++; }
  }
  if (runs) backfill += runs;
}

const items = buildSearch();

const idxPath = path.join(ROOT, 'data/index.json');
const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
const r = idx.roadmaps.find(x => x.id === 'js');
const all = mod.sections.flatMap(s => s.lessons);
r.counts = { sections: mod.sections.length, lessons: all.length, written: all.filter(l => l.status !== 'stub').length };
r.version = mod.version;
idx.updated = TODAY;
fs.writeFileSync(idxPath, JSON.stringify(idx, null, 1));

mod.updated = TODAY;
fs.writeFileSync(MOD, JSON.stringify(mod, null, 1));

console.log('Node ' + NODE + ' | دروس محدثة: ' + report.length + ' | أخطاء: ' + failed + ' | تعويضي: ' + backfill);
console.log(report.map(x => x.id + '  ' + x.samples + '  ' + x.chars + 'B').join('\n'));
console.log('إجمالي المكتوب: ' + r.counts.written + '/' + all.length + ' | البحث: ' + items + ' عنصر');
process.exit(failed ? 1 : 0);
