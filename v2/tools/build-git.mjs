// بناء محتوى Git: دمج دروس من /downloads/wip-git، تشغيل كل مثال فعليًا على Git محلي، وتحديث الفهارس.
// التشغيل: ONLY=01 node tools/build-git.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildSearch } from './build-search.mjs';

const ROOT = '/downloads/v2site';
const WIP = '/downloads/wip-git';
const RUN = '/downloads/gitkit/runs';
const MOD = path.join(ROOT, 'data/git.json');
const TODAY = new Date().toISOString().slice(0, 10);

fs.mkdirSync(RUN, { recursive: true });

const gitVer = execFileSync('git', ['--version'], { encoding: 'utf8' }).trim().replace(/^git version /, '');
const bashVer = execFileSync('bash', ['-c', 'echo $BASH_VERSION'], { encoding: 'utf8' }).trim().split('.')[0];
const RUNTIME = 'Git ' + gitVer + ' / Bash ' + bashVer;

const mod = JSON.parse(fs.readFileSync(MOD, 'utf8'));
const byId = new Map();
for (const s of mod.sections) for (const l of s.lessons) byId.set(l.id, { section: s, lesson: l });

function slugify(tag) {
  return tag.replace(/[^a-z0-9]+/gi, '_').toLowerCase();
}

// مثال Git: بيتشغل في مستودع مؤقت نضيف، بهوم معزول وإعدادات ثابتة عشان المخرجات تبقى حتمية
function runBash(code, tag, expect) {
  const dir = path.join(RUN, slugify(tag));
  fs.rmSync(dir, { recursive: true, force: true });
  const work = path.join(dir, 'work');
  const home = path.join(dir, 'home');
  fs.mkdirSync(work, { recursive: true });
  fs.mkdirSync(home, { recursive: true });
  const script = path.join(dir, 'run.sh');
  fs.writeFileSync(script, 'set -u\n' + code, 'utf8');
  const env = {
    ...process.env,
    HOME: home,
    XDG_CONFIG_HOME: path.join(home, '.config'),
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Mahmoud',
    GIT_AUTHOR_EMAIL: 'mahmoud@example.com',
    GIT_COMMITTER_NAME: 'Mahmoud',
    GIT_COMMITTER_EMAIL: 'mahmoud@example.com',
    GIT_AUTHOR_DATE: '2026-01-01T10:00:00 +0000',
    GIT_COMMITTER_DATE: '2026-01-01T10:00:00 +0000',
    GIT_TERMINAL_PROMPT: '0',
    GIT_PAGER: 'cat',
    PAGER: 'cat',
    TZ: 'UTC',
    LC_ALL: 'C',
    LANG: 'C'
  };
  try {
    const out = execFileSync('bash', [script], {
      cwd: work,
      encoding: 'utf8',
      timeout: 60000,
      env,
      stdio: ['ignore', 'pipe', 'pipe']
    });
    const text = out.replace(/\s+$/, '');
    if (expect && !text.includes(expect)) return { ok: false, err: 'المخرجات مش فيها: ' + expect + '\n' + text.slice(-700) };
    return { ok: true, out: text };
  } catch (e) {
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
      const r = runBash(ex.code, w.id + '-' + runs, ex.expect);
      runs++;
      if (r.ok) { ok++; delete ex.err; ex.out = r.out.replace(/\s+$/, ''); }
      else { ex.err = r.err; console.error('فشل تشغيل مثال في ' + w.id + ':\n' + r.err.slice(0, 800)); failed++; }
    }
    if (w.challenge && w.challenge.solution) {
      const r = runBash(w.challenge.solution, w.id + '-challenge', w.challenge.expect);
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

mod.schema = 'hub/v2';
mod.id = 'git';
mod.order = 10;
mod.icon = 'GI';
mod.name = { en: 'Git', ar: 'Git' };
mod.version = 'Pro Git 2nd ed. / Git ' + gitVer;
mod.docsVersion = '2nd edition';
mod.source = {
  title: 'Pro Git (2nd edition)',
  index: 'https://git-scm.com/book/en/v2',
  version: 'Git ' + gitVer
};
for (const s of mod.sections) (s.lessons || []).forEach((l, i) => { l.order = i + 1; });
fs.writeFileSync(MOD, JSON.stringify(mod, null, 1));

buildSearch();

const idxPath = path.join(ROOT, 'data/index.json');
const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
const r = idx.roadmaps.find((x) => x.id === 'git');
const all = mod.sections.flatMap((s) => s.lessons);
r.counts = { sections: mod.sections.length, lessons: all.length, written: all.filter((l) => l.status === 'reviewed').length };
r.version = mod.version;
r.file = 'data/git.json';
r.ready = r.counts.written === all.length;
idx.updated = TODAY;
fs.writeFileSync(idxPath, JSON.stringify(idx, null, 1));

console.log(RUNTIME + ' | دروس محدثة: ' + report.length + ' | أخطاء: ' + failed);
for (const x of report) console.log(x.id.padEnd(56) + x.samples + '  ' + x.chars + 'B');
console.log('إجمالي المكتوب: ' + r.counts.written + '/' + all.length);
if (failed) process.exitCode = 1;
