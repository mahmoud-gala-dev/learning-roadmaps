#!/usr/bin/env node
// Prose-in-code audit for the V3 content.
//
// A field is a defect when it holds Arabic prose but is rendered as code. The test has to
// separate a real sentence in a code slot from code that happens to contain Arabic, so it
// looks for three things before calling a field prose:
//   1. a code marker anywhere in the text  ; { } $ = < > ( ) -> => // #word function class
//   2. a line that starts with a command   (shell, git, php, docker, cloud CLIs, ...)
//   3. a line that is a config entry       key=value, key: value, a bare path, a directive
// Any of the three means the field is code. What survives is prose.
//
// Known-good exceptions (WordPress pairs that are real code carrying Arabic strings) are
// listed by lesson|index|side so they stay visible rather than being silently dropped.
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CDIR = path.join(ROOT, 'content/v3');

const ARABIC = /[\u0600-\u06FF]/;
const CODEISH = /[;{}$=<>()]|->|=>|\/\/|#\s*\w|\bfunction\b|\bclass\b/;

// Commands that start a line of real code. Extended 22 Dec after the final audit: ln, doctl, vim and
// ./vendor/bin/... were being read as prose, which inflated the count. A line starting with ./
// counts as a command because that is how a project's own binaries are invoked.
const CMD = new RegExp('^\\s*(?:sudo\\s+)?(?:git|gh|npm|npx|yarn|pnpm|node|deno|php|composer|artisan|python3?|pip3?|django-admin|manage\\.py|curl|wget|mkdir|rmdir|cp|mv|ln|rm|ls|cat|echo|printf|cd|export|set|source|touch|chmod|chown|which|find|grep|rg|sed|awk|cut|sort|uniq|head|tail|wc|diff|tar|unzip|zip|ssh|scp|rsync|systemctl|service|docker|docker-compose|kubectl|helm|wp|mysql|psql|sqlite3|redis-cli|jest|vitest|eslint|prettier|tsc|vite|next|webpack|make|cmake|brew|apt|apt-get|yum|dnf|doctl|aws|gcloud|az|heroku|vercel|netlify|flyctl|sftp|ftp|openssl|crontab|supervisorctl|uwsgi|gunicorn|nginx|pm2|forever|newrelic-admin|sentry-cli|pytest|coverage|flask|uvicorn|celery|mix|rails|bundle|vim|vi|nano|emacs|less|more|man|watch|tmux|screen)\\b|\\./[-\\w./]+');

// Dockerfile and config-file lines: a directive, a key=value, a bare path, or a comment.
const CONFIG_LINE = /^\s*(?:#.*|[A-Z_]{2,}(?:\s+.*)?|[-\w.]+\s*[=:]\s*\S*|[-\w.*/]+\.\w{1,6}|[-\w./*]+|--[\w-]+(?:[= ]\S*)?)\s*$/;

const isCode = (t) => {
  const s = String(t || '');
  if (!s) return false;
  if (CODEISH.test(s)) return true;
  const lines = s.split('\n').filter((l) => l.trim());
  if (!lines.length) return false;
  if (lines.some((l) => CMD.test(l))) return true;
  // a config listing: every line is a directive, a key=value, a path or a comment
  if (lines.length >= 2 && lines.every((l) => CONFIG_LINE.test(l))) return true;
  return false;
};
const isProse = (t) => { const s = String(t || ''); return !!s && ARABIC.test(s) && !isCode(s); };

const KNOWN_CODE_WITH_ARABIC = new Set([
  'wordpress_plugins_roadmap/plugin_repository/svn_usage|1|wrong',
  'wordpress_plugins_roadmap/plugin_repository/svn_usage|1|right',
  'wordpress_plugins_roadmap/plugin_structure/plugin_header|0|wrong',
  'wordpress_plugins_roadmap/plugin_structure/plugin_header|0|right',
  'wordpress_plugins_roadmap/translation_files/poedit|0|wrong',
  'wordpress_plugins_roadmap/translation_files/poedit|0|right',
  'wordpress_plugins_roadmap/translation_files/pot_po_mo|1|wrong',
  'wordpress_plugins_roadmap/translation_files/pot_po_mo|1|right',
]);

const walk = (dir, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.name.endsWith('.json')) out.push(p);
  }
  return out;
};

const roadmaps = fs.readdirSync(CDIR).filter((d) => fs.statSync(path.join(CDIR, d)).isDirectory()).sort();
const byRoadmap = {};
const flagged = [];
let totals = { lessons: 0, codeFields: 0, conceptual: 0, knownFalsePositive: 0, all: 0 };

for (const r of roadmaps) {
  const rec = { lessons: 0, mistakes: 0, miniProject: 0, miniProjectStarter: 0, examplesCode: 0, syntaxCode: 0, exerciseSolutions: 0, knownFalsePositive: 0 };
  for (const f of walk(path.join(CDIR, r))) {
    const L = JSON.parse(fs.readFileSync(f, 'utf8'));
    rec.lessons++;
    const note = (slot, text) => flagged.push({ lesson: L.id, slot, text: String(text).slice(0, 140) });
    (L.mistakes || []).forEach((m, i) => {
      for (const k of ['wrong', 'right']) {
        if (!isProse(m[k])) continue;
        const id = `${L.id}|${i}|${k}`;
        if (KNOWN_CODE_WITH_ARABIC.has(id)) { rec.knownFalsePositive++; flagged.push({ lesson: L.id, slot: `mistakes[${i}].${k}`, knownFalsePositive: true, text: String(m[k]).slice(0, 140) }); continue; }
        rec.mistakes++; note(`mistakes[${i}].${k}`, m[k]);
      }
    });
    (L.exercises || []).forEach((e, i) => { if (isProse(e.solution)) { rec.exerciseSolutions++; note(`exercises[${i}].solution`, e.solution); } });
    if (L.miniProject && isProse(L.miniProject.solution)) { rec.miniProject++; note('miniProject.solution', L.miniProject.solution); }
    if (L.miniProject && isProse(L.miniProject.starter)) { rec.miniProjectStarter++; note('miniProject.starter', L.miniProject.starter); }
    (L.examples || []).forEach((e, i) => { if (isProse(e.code)) { rec.examplesCode++; note(`examples[${i}].code`, e.code); } });
    if (L.syntax && isProse(L.syntax.code)) { rec.syntaxCode++; note('syntax.code', L.syntax.code); }
  }
  const codeFields = rec.mistakes + rec.miniProject + rec.miniProjectStarter + rec.examplesCode + rec.syntaxCode;
  const all = codeFields + rec.exerciseSolutions + rec.knownFalsePositive;
  byRoadmap[r] = { ...rec, codeFields, all };
  totals.lessons += rec.lessons; totals.codeFields += codeFields; totals.conceptual += rec.exerciseSolutions;
  totals.knownFalsePositive += rec.knownFalsePositive; totals.all += all;
}

const out = { generatedAt: new Date().toISOString(), head: process.env.V3_HEAD || null, totals, byRoadmap, flagged };
fs.writeFileSync(path.join(ROOT, 'reports/prose-audit.json'), JSON.stringify(out, null, 2));

console.log(`head ${out.head} · ${totals.lessons} lessons`);
for (const [r, v] of Object.entries(byRoadmap)) {
  console.log(`  ${r.padEnd(30)} code ${String(v.codeFields).padStart(4)} | conceptual exercise ${String(v.exerciseSolutions).padStart(4)} | known false positive ${v.knownFalsePositive}   (mistakes ${v.mistakes}, miniProject ${v.miniProject}+${v.miniProjectStarter}, examples ${v.examplesCode}, syntax ${v.syntaxCode})`);
}
console.log(`TOTAL code fields ${totals.codeFields} | conceptual exercise solutions ${totals.conceptual} | known false positives ${totals.knownFalsePositive} | all matches ${totals.all}`);
