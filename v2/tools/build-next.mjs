// بناء محتوى Next.js: دمج دروس من /downloads/wip-next، تشغيل كل مثال فعليًا (node أو next build)، وتحديث الفهارس.
// التشغيل: ONLY=01 node tools/build-next.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildSearch } from './build-search.mjs';

const ROOT = '/downloads/v2site';
const WIP = '/downloads/wip-next';
const APP = '/downloads/nextapp';
const RUN = '/downloads/nextapp/.runs';
const BUILDS = '/downloads/nextapp/.builds';
const MOD = path.join(ROOT, 'data/next.json');
const TODAY = new Date().toISOString().slice(0, 10);

fs.mkdirSync(RUN, { recursive: true });
fs.mkdirSync(BUILDS, { recursive: true });

const nodeVer = process.version.replace(/^v/, '');
const nextVer = JSON.parse(fs.readFileSync(path.join(APP, 'node_modules/next/package.json'), 'utf8')).version;
const RUNTIME = 'Next.js ' + nextVer + ' / Node ' + nodeVer;

const mod = JSON.parse(fs.readFileSync(MOD, 'utf8'));
const byId = new Map();
for (const s of mod.sections) for (const l of s.lessons) byId.set(l.id, { section: s, lesson: l });

function runNode(code, tag) {
  const file = path.join(RUN, tag.replace(/[^a-z0-9]+/gi, '_') + '.mjs');
  fs.writeFileSync(file, code, 'utf8');
  try {
    const out = execFileSync(process.execPath, [file], { encoding: 'utf8', timeout: 60000, cwd: APP, stdio: ['ignore', 'pipe', 'pipe'] });
    return { ok: true, out };
  } catch (e) {
    return { ok: false, err: ((e.stdout || '') + '' + (e.stderr || '') + '' + String(e.message || '')).trim() };
  }
}

function runApp(files, tag, expect) {
  const dir = path.join(BUILDS, tag.replace(/[^a-z0-9]+/gi, '_'));
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'lesson-app', private: true }, null, 2));
  fs.writeFileSync(path.join(dir, 'next.config.mjs'), 'const nextConfig = {};\nexport default nextConfig;\n');
  for (const [rel, body] of Object.entries(files)) {
    const target = path.join(dir, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, body, 'utf8');
  }
  try {
    const out = execFileSync(process.execPath, [path.join(APP, 'node_modules/next/dist/bin/next'), 'build'], {
      encoding: 'utf8', timeout: 120000, cwd: dir, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' }
    });
    const text = out.replace(/\s+$/, '');
    if (expect && !text.includes(expect)) return { ok: false, err: 'المخرجات مش فيها: ' + expect + '\n' + text.slice(-700) };
    return { ok: true, out: text };
  } catch (e) {
    return { ok: false, err: ((e.stdout || '') + '' + (e.stderr || '') + '' + String(e.message || '')).trim().slice(-900) };
  }
}

const ONLY = process.env.ONLY ? process.env.ONLY.split(',').map((x) => x.trim()).filter(Boolean) : null;
const wipFiles = fs.existsSync(WIP) ? fs.readdirSync(WIP).filter((f) => /\.mjs$/.test(f)).sort()
  .filter((f) => !ONLY || ONLY.some((k) => f.includes(k))) : [];
if (!wipFiles.length) { console.error('مفيش ملفات في ' + WIP); process.exit(1); }

const report = [];
let failed = 0;

for (const file of wipFiles) {
  const lessons = (await import(path.join(WIP, file))).default;
  for (const w of lessons) {
    const hit = byId.get(w.id);
    if (!hit) { console.error('درس مش موجود: ' + w.id); failed++; continue; }
    const target = hit.lesson;
    const req = ['title', 'summary', 'why', 'theory', 'examples', 'usage', 'mistakes', 'bestPractices', 'summaryPoints', 'quiz', 'challenge'];
    const missing = req.filter((k) => w[k] === undefined || w[k] === null || (Array.isArray(w[k]) && !w[k].length));
    if (missing.length) { console.error(w.id + ' ناقص: ' + missing.join(', ')); failed++; continue; }
    for (const q of w.quiz) {
      if (!q.q || !Array.isArray(q.options) || q.options.length !== 4 || typeof q.answer !== 'number' || !q.explain) {
        console.error(w.id + ' كويز غلط: ' + JSON.stringify(q).slice(0, 120)); failed++;
      }
    }

    let anchorFailed = false;
    for (const b of [...w.examples, ...(w.challenge ? [w.challenge] : [])]) {
      const code = b.code || '';
      if (!code || !b.notes) continue;
      const lines = code.split('\n');
      for (const n of b.notes) {
        if (n.at === undefined) continue;
        const hits = lines.map((t, i) => (t.includes(n.at) ? i + 1 : 0)).filter(Boolean);
        if (hits.length !== 1) {
          console.error(w.id + ' ملاحظة مش فريدة: ' + n.at + ' (' + hits.length + ')');
          failed++; anchorFailed = true; continue;
        }
        n.line = hits[0];
        delete n.at;
      }
    }
    if (anchorFailed) continue;

    let runs = 0, ok = 0;
    for (const ex of w.examples) {
      let r;
      if (ex.kind === 'app') {
        r = runApp(ex.files || {}, w.id + '-' + runs, ex.expect);
        if (r.ok) ex.out = r.out;
      } else {
        r = runNode(ex.code, w.id + '-' + runs);
        if (r.ok) ex.out = r.out.replace(/\s+$/, '');
      }
      runs++;
      if (r.ok) { ok++; delete ex.err; }
      else { ex.err = r.err; console.error('فشل تشغيل مثال في ' + w.id + ':\n' + r.err.slice(0, 800)); failed++; }
    }
    if (w.challenge && w.challenge.solution) {
      let r;
      if (w.challenge.kind === 'app') r = runApp(w.challenge.files || {}, w.id + '-challenge', w.challenge.expect);
      else r = runNode(w.challenge.solution, w.id + '-challenge');
      runs++;
      if (r.ok) { ok++; if (w.challenge.kind === 'app') w.challenge.out = r.out; else w.challenge.out = r.out.replace(/\s+$/, ''); }
      else { console.error('فشل حل التحدي في ' + w.id + ':\n' + r.err.slice(0, 800)); failed++; }
    }

    for (const k of Object.keys(w)) target[k] = w[k];
    const allRan = runs > 0 && ok === runs;
    target.status = allRan ? 'reviewed' : 'draft';
    target.updated = TODAY;
    target.reviewedBy = allRan ? 'Instinct — كل الأمثلة اتنفذت على ' + RUNTIME : null;
    target.ran = { runtime: RUNTIME, at: TODAY, samples: ok, of: runs };
    report.push({ id: w.id, samples: ok + '/' + runs, chars: JSON.stringify(w).length });
  }
}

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

// مصدر رسمي لكل درس
for (const s of mod.sections) for (const l of s.lessons) {
  if (!l.source || !l.source.url) {
    const slug = l.id.split('/').slice(1).join('/');
    l.source = { url: 'https://nextjs.org/docs/app/' + slug, section: s.title.en };
  }
}
for (const s of mod.sections) for (const l of s.lessons) if (l.examples && l.examples.length) fixNotes(l);
const SOURCE_FIX = { 'next/config/experimental': 'https://nextjs.org/docs/app/api-reference/config/next-config-js' };
for (const s of mod.sections) for (const l of s.lessons) {
  if (SOURCE_FIX[l.id]) l.source = { ...(l.source || {}), url: SOURCE_FIX[l.id] };
}

// مستوى وتاجات لكل درس (زي باقي اللغات)
const LEVELS = { 'getting-started': 1, guides: 2, 'api-directives': 2, 'api-components': 2, 'api-file-conventions': 3, 'api-functions': 3, 'api-config': 3, 'api-cli': 1, 'api-adapters': 3 };
for (const s of mod.sections) for (const l of s.lessons) {
  if (typeof l.level !== 'number') l.level = LEVELS[s.id] || 2;
  if (!Array.isArray(l.tags)) l.tags = [];
}

// تحويل أمثلة التطبيق (files) لصيغة كود واحدة عشان الصفحة تعرضها
function flattenFiles(l) {
  const blocks = [...(l.examples || []), ...(l.challenge ? [l.challenge] : [])];
  for (const b of blocks) {
    if (b.code || !b.files) continue;
    b.code = Object.entries(b.files).map(([p, body]) => '// ' + p + '\n' + String(body).replace(/\s+$/, '')).join('\n\n');
    b.lang = b.lang || 'js';
    const lines = b.code.split('\n');
    for (const n of b.notes || []) {
      const at = n.at;
      delete n.at;
      if (at === undefined) continue;
      const hits = lines.map((t, i) => (t.includes(at) ? i + 1 : 0)).filter(Boolean);
      n.line = hits.length ? hits[0] : 1;
    }
  }
}
for (const s of mod.sections) for (const l of s.lessons) if (l.examples && l.examples.length) flattenFiles(l);

buildSearch();

const idxPath = path.join(ROOT, 'data/index.json');
const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
const r = idx.roadmaps.find((x) => x.id === 'next');
const all = mod.sections.flatMap((s) => s.lessons);
r.counts = { sections: mod.sections.length, lessons: all.length, written: all.filter((l) => l.status === 'reviewed').length };
r.version = mod.version;
r.file = 'data/next.json';
r.ready = r.counts.written === all.length;
idx.updated = TODAY;
fs.writeFileSync(idxPath, JSON.stringify(idx, null, 1));

mod.schema = 'hub/v2';
mod.id = 'next';
mod.order = 8;
fs.writeFileSync(MOD, JSON.stringify(mod, null, 1));

console.log(RUNTIME + ' | دروس محدثة: ' + report.length + ' | أخطاء: ' + failed);
for (const x of report) console.log(x.id.padEnd(52) + x.samples + '  ' + x.chars + 'B');
console.log('إجمالي المكتوب: ' + r.counts.written + '/' + all.length);
if (failed) process.exitCode = 1;
