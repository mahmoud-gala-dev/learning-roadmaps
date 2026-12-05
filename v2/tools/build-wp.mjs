// بناء محتوى WordPress: دمج دروس من /downloads/wip-wp، تشغيل كل مثال فعليًا على WordPress 7.1.5 محليًا، وتحديث الفهارس.
// التشغيل: ONLY=01 node tools/build-wp.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildSearch } from './build-search.mjs';

const ROOT = '/downloads/v2site';
const WIP = '/downloads/wip-wp';
const WP = '/downloads/wordpress';
const RUN = '/downloads/wpkit/runs';
const PHP = '/tmp/phpcli/php';
const WPC = '/downloads/wpkit/wp-cli.phar';
const MOD = path.join(ROOT, 'data/wp.json');
const TODAY = new Date().toISOString().slice(0, 10);

fs.mkdirSync(RUN, { recursive: true });

function sh(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { encoding: 'utf8', timeout: 120000, stdio: ['ignore', 'pipe', 'pipe'], ...opts });
}
const wpVer = sh(PHP, [WPC, '--allow-root', '--path=' + WP, 'core', 'version']).trim();
const phpVer = sh(PHP, ['-r', 'echo PHP_VERSION;']).trim();
const RUNTIME = 'WordPress ' + wpVer + ' / PHP ' + phpVer;

const mod = JSON.parse(fs.readFileSync(MOD, 'utf8'));
const byId = new Map();
for (const s of mod.sections) for (const l of s.lessons) byId.set(l.id, { section: s, lesson: l });

function slugify(tag) {
  return tag.replace(/[^a-z0-9]+/gi, '_').toLowerCase();
}

// مثال PHP بيشتغل جوه WordPress كامل عن طريق wp eval-file
function runPhp(code, tag, expect) {
  const file = path.join(RUN, slugify(tag) + '.php');
  const body = /^\s*<\?php/.test(code) ? code : '<?php\n' + code;
  fs.writeFileSync(file, body, 'utf8');
  try {
    const out = sh(PHP, [WPC, '--allow-root', '--path=' + WP, 'eval-file', file]);
    const text = out.replace(/\s+$/, '');
    if (expect && !text.includes(expect)) return { ok: false, err: 'المخرجات مش فيها: ' + expect + '\n' + text.slice(-700) };
    return { ok: true, out: text };
  } catch (e) {
    return { ok: false, err: ((e.stdout || '') + String(e.stderr || '') + String(e.message || '')).trim().slice(-900) };
  }
}

// مثال إضافة كاملة: يتكتب في wp-content/plugins، يتفعل، يتفحص، ويتشال
function runPlugin(files, tag, expect) {
  const name = 'lr-' + slugify(tag);
  const dir = path.join(WP, 'wp-content/plugins', name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const [rel, body] of Object.entries(files)) {
    const target = path.join(dir, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, body, 'utf8');
  }
  let out = '';
  try {
    sh(PHP, [WPC, '--allow-root', '--path=' + WP, 'plugin', 'activate', name]);
    if (files['check.php']) {
      out = sh(PHP, [WPC, '--allow-root', '--path=' + WP, 'eval-file', path.join(dir, 'check.php')]);
    } else {
      out = sh(PHP, [WPC, '--allow-root', '--path=' + WP, 'plugin', 'get', name, '--field=status']);
    }
    const text = out.replace(/\s+$/, '');
    if (expect && !text.includes(expect)) {
      sh(PHP, [WPC, '--allow-root', '--path=' + WP, 'plugin', 'deactivate', name]);
      fs.rmSync(dir, { recursive: true, force: true });
      return { ok: false, err: 'المخرجات مش فيها: ' + expect + '\n' + text.slice(-700) };
    }
    sh(PHP, [WPC, '--allow-root', '--path=' + WP, 'plugin', 'deactivate', name]);
    fs.rmSync(dir, { recursive: true, force: true });
    return { ok: true, out: text };
  } catch (e) {
    try { sh(PHP, [WPC, '--allow-root', '--path=' + WP, 'plugin', 'deactivate', name]); } catch {}
    fs.rmSync(dir, { recursive: true, force: true });
    return { ok: false, err: ((e.stdout || '') + String(e.stderr || '') + String(e.message || '')).trim().slice(-900) };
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
      if (ex.kind === 'plugin') r = runPlugin(ex.files || {}, w.id + '-' + runs, ex.expect);
      else r = runPhp(ex.code, w.id + '-' + runs, ex.expect);
      runs++;
      if (r.ok) { ok++; delete ex.err; ex.out = r.out.replace(/\s+$/, ''); }
      else { ex.err = r.err; console.error('فشل تشغيل مثال في ' + w.id + ':\n' + r.err.slice(0, 800)); failed++; }
    }
    if (w.challenge && (w.challenge.solution || w.challenge.kind === 'plugin')) {
      let r;
      if (w.challenge.kind === 'plugin') r = runPlugin(w.challenge.files || {}, w.id + '-challenge', w.challenge.expect);
      else r = runPhp(w.challenge.solution, w.id + '-challenge', w.challenge.expect);
      runs++;
      if (r.ok) { ok++; w.challenge.out = r.out.replace(/\s+$/, ''); }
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

// مصدر رسمي لكل درس (روابط صفحة الهاندبوك نفسها)
const MOVED = {
  'wp/security/data-validation': 'https://developer.wordpress.org/apis/security/data-validation/',
  'wp/security/nonces': 'https://developer.wordpress.org/apis/security/nonces/',
  'wp/security/securing-input': 'https://developer.wordpress.org/apis/security/sanitizing/',
  'wp/security/securing-output': 'https://developer.wordpress.org/apis/security/escaping/',
  'wp/security': 'https://developer.wordpress.org/apis/security/'
};
for (const s of mod.sections) for (const l of s.lessons) {
  if (!l.source || !l.source.url) l.source = { url: 'https://developer.wordpress.org/plugins/' + l.id.split('/').slice(1).join('/') + '/', section: s.title.en };
  if (MOVED[l.id]) l.source = { url: MOVED[l.id], section: s.title.en, note: 'الصفحة في هاندبوك الإضافات اتنقلت لهاندبوك Common APIs' };
  if (typeof l.level !== 'number') l.level = s.level || 2;
  if (!Array.isArray(l.tags)) l.tags = [];
}
for (const s of mod.sections) for (const l of s.lessons) if (l.examples && l.examples.length) fixNotes(l);

// تحويل أمثلة الإضافة الكاملة (files) لصيغة كود واحدة عشان الصفحة تعرضها
function flattenFiles(l) {
  const blocks = [...(l.examples || []), ...(l.challenge ? [l.challenge] : [])];
  for (const b of blocks) {
    if (b.code || !b.files) continue;
    b.code = Object.entries(b.files).filter(([pth]) => pth !== 'check.php')
      .map(([pth, body]) => '// ' + pth + '\n' + String(body).replace(/\s+$/, '')).join('\n\n');
    b.lang = b.lang || 'php';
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
for (const s2 of mod.sections) for (const l of s2.lessons) if (l.examples && l.examples.length) flattenFiles(l);
for (const s2 of mod.sections) for (const l of s2.lessons) if (l.challenge && !l.challenge.code && l.challenge.solution) l.challenge.code = l.challenge.solution;

// تطبيع الحقول النصية لقوايم
for (const s2 of mod.sections) for (const l of s2.lessons) {
  for (const k of ['mistakes', 'bestPractices', 'summaryPoints', 'usage', 'security']) {
    if (typeof l[k] === 'string') l[k] = l[k].split(/\n|\\n/).map((x) => x.replace(/^-\s*/, '').trim()).filter(Boolean);
    else if (Array.isArray(l[k])) l[k] = l[k].flatMap((x) => String(x).split(/\n|\\n/)).map((x) => x.replace(/^-\s*/, '').trim()).filter(Boolean);
  }
}

mod.schema = 'hub/v2';
mod.id = 'wp';
mod.order = 9;
mod.icon = 'WO';
mod.name = { en: 'WordPress Plugin Development', ar: 'تطوير إضافات ووردبريس' };
mod.source = {
  title: 'WordPress Plugin Handbook',
  index: 'https://developer.wordpress.org/plugins/',
  version: 'WordPress 7.1.5'
};
// ترقيم الدروس جوه كل قسم زي باقي الطرق
for (const s3 of mod.sections) (s3.lessons || []).forEach((l, i) => { l.order = i + 1; });
fs.writeFileSync(MOD, JSON.stringify(mod, null, 1));

buildSearch();

const idxPath = path.join(ROOT, 'data/index.json');
const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
const r = idx.roadmaps.find((x) => x.id === 'wp');
const all = mod.sections.flatMap((s) => s.lessons);
r.counts = { sections: mod.sections.length, lessons: all.length, written: all.filter((l) => l.status === 'reviewed').length };
r.version = mod.version;
r.file = 'data/wp.json';
r.ready = r.counts.written === all.length;
idx.updated = TODAY;
fs.writeFileSync(idxPath, JSON.stringify(idx, null, 1));

mod.schema = 'hub/v2';
mod.id = 'wp';
mod.order = 9;
fs.writeFileSync(MOD, JSON.stringify(mod, null, 1));

console.log(RUNTIME + ' | دروس محدثة: ' + report.length + ' | أخطاء: ' + failed);
for (const x of report) console.log(x.id.padEnd(56) + x.samples + '  ' + x.chars + 'B');
console.log('إجمالي المكتوب: ' + r.counts.written + '/' + all.length);
if (failed) process.exitCode = 1;
