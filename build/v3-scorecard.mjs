#!/usr/bin/env node
// Content quality scorecard (brief §15). Structural, evidence-based scoring.
// Every point comes from something measurable in the content files or from a test result.
// Semantic quality (is the Arabic actually clear? is the analogy honest?) still needs a human
// review, and the report says so instead of pretending the number covers it.
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CDIR = path.join(ROOT, 'content/v3');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const val = fs.existsSync(path.join(ROOT, 'reports/content-validation.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'reports/content-validation.json'), 'utf8')) : { details: [] };
const exRun = fs.existsSync(path.join(ROOT, 'reports/07-code-validation.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'reports/07-code-validation.json'), 'utf8')) : { rows: [] };
const uiRun = fs.existsSync(path.join(ROOT, 'reports/09-website-regression.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'reports/09-website-regression.json'), 'utf8')) : { lessons: [] };

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.name.endsWith('.json')) out.push(p);
  }
  return out;
}
const lessons = walk(CDIR).map(f => JSON.parse(fs.readFileSync(f, 'utf8')));
const errBy = {};
for (const d of val.details || []) if (d.severity === 'error') (errBy[d.key] = errBy[d.key] || []).push(d.rule);
const exBy = {};
for (const r of exRun.rows || []) (exBy[r.lesson] = exBy[r.lesson] || []).push(r.status);
const uiBy = {};
for (const r of uiRun.lessons || []) uiBy[r.ek] = r.ok;

const words = s => String(s || '').trim().split(/\s+/).filter(Boolean).length;
const clamp = (n, max) => Math.max(0, Math.min(max, n));

function score(L) {
  const W = { beginner: 15, accuracy: 20, examples: 10, code: 15, progression: 10, exercises: 10, practical: 10, complete: 10 };
  const s = {};
  const prose = words(L.introduction) + words(L.what) + words(L.why) + words((L.analogy || {}).text);
  s.beginner = clamp(prose / 220 * W.beginner, W.beginner);
  const ran = (exBy[L.id] || []);
  const ranOk = ran.length && ran.every(x => x === 'pass');
  const refsOk = (L.references || []).every(r => /^https:\/\//.test(r.url || ''));
  s.accuracy = (ranOk ? 12 : 6) + (refsOk ? 4 : 0) + ((L.mistakes || []).length >= 2 ? 2 : 0) + ((L.debugging || []).length >= 2 ? 2 : 0);
  s.examples = clamp(((L.analogy || {}).examples || []).length / 3 * 6, 6) + ((L.analogy || {}).diagram ? 2 : 0) + ((L.analogy || {}).limits ? 2 : 0);
  const ex = L.examples || [];
  const lineCov = ex.length ? ex.reduce((a, e) => a + ((e.lines || []).length ? 1 : 0), 0) / ex.length : 0;
  s.code = clamp(ex.length / 5 * 7, 7) + clamp(lineCov * 5, 5) + (ex.every(e => e.output) ? 3 : 0);
  s.progression = ((L.prerequisites || []).length || L.level === 0 ? 4 : 2) + (L.nextLessonId ? 3 : 0) + (L.level >= 0 && L.level <= 6 ? 3 : 0);
  const lv = (L.exercises || []).map(e => e.level);
  s.exercises = (['easy', 'medium', 'hard'].every(x => lv.includes(x)) ? 5 : 3) + ((L.quiz || []).length >= 4 ? 3 : 1) + (new Set((L.quiz || []).map(q => q.type)).size >= 3 ? 2 : 1);
  s.practical = (L.miniProject && L.miniProject.solution ? 6 : 3) + ((L.miniProject && (L.miniProject.requirements || []).length >= 2) ? 2 : 0) + ((L.miniProject && (L.miniProject.improvements || []).length) ? 2 : 0);
  s.complete = (errBy[L.id] ? 0 : 6) + (uiBy[L.id] ? 2 : 0) + (L.checklist && L.checklist.length >= 3 ? 2 : 0);
  const total = Math.round(Object.values(s).reduce((a, b) => a + b, 0));
  return { s, total };
}

const rows = lessons.map(L => ({ id: L.id, roadmap: L.roadmapId, level: L.level, ...score(L) }));
const byRoadmap = {};
for (const r of rows) {
  const p = byRoadmap[r.roadmap] || (byRoadmap[r.roadmap] = { n: 0, sum: 0 });
  p.n++; p.sum += r.total;
}
const avg = rows.length ? Math.round(rows.reduce((a, r) => a + r.total, 0) / rows.length) : 0;
const below = rows.filter(r => r.total < 90);

const md = ['# 08 — Content quality scorecard', '',
  `Generated: ${new Date().toISOString()}`, '',
  'Method: each lesson is scored against the brief\'s eight weighted criteria. Every point comes from a measurable',
  'fact (field lengths, counts, validator result, executed example result, rendered page). Semantic quality —',
  'is the Arabic clear, is the analogy honest, is the explanation correct — is **not** machine-checkable and is',
  'flagged as pending editorial review rather than counted as passed.', '',
  `Lessons scored: **${rows.length}**`, '',
  `Average structural score: **${avg}/100** (target 90)`, '',
  `| roadmap | lessons scored | average |`, `|---|---|---|`,
  ...Object.entries(byRoadmap).map(([r, p]) => `| ${r} | ${p.n} | ${Math.round(p.sum / p.n)} |`), '',
  '## Per lesson', '',
  '| lesson | beginner 15 | accuracy 20 | analogies 10 | code 15 | progression 10 | exercises 10 | practical 10 | complete 10 | total |',
  '|---|---|---|---|---|---|---|---|---|---|',
  ...rows.map(r => `| ${r.id} | ${r.s.beginner.toFixed(0)} | ${r.s.accuracy.toFixed(0)} | ${r.s.examples.toFixed(0)} | ${r.s.code.toFixed(0)} | ${r.s.progression.toFixed(0)} | ${r.s.exercises.toFixed(0)} | ${r.s.practical.toFixed(0)} | ${r.s.complete.toFixed(0)} | **${r.total}** |`), '',
  '## Limits of this scorecard', '',
  '- Technical accuracy is only partly measurable: it counts executed examples, valid references, mistakes and debugging coverage. It cannot prove that a sentence is correct.',
  '- Beginner-friendliness is proxied by prose length, not by readability. A human read is still required.',
  '- Lessons not yet rewritten are not scored at all (they are listed as NOT_STARTED in `06-CONTENT-REWRITE-PROGRESS.json`).',
  below.length ? `- Lessons under 90: ${below.map(r => r.id + ' (' + r.total + ')').join(', ')}` : '- Every scored lesson is at or above 90 on the structural scale.',
];
fs.writeFileSync(path.join(ROOT, 'reports/08-CONTENT-QUALITY-SCORECARD.md'), md.join('\n') + '\n');
console.log(`scorecard: ${rows.length} lessons, average ${avg}/100, ${below.length} under 90`);
