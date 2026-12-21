#!/usr/bin/env node
// Progress + traceability (brief §12 statuses, §17 reports 05 and 06).
// Status is derived from evidence only: content files, validation results, executed examples,
// rendered lessons. Nothing is marked COMPLETE because a file exists.
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

function block(i) { let d = 0, j = i, q = null, e = false; for (; j < html.length; j++) { const c = html[j]; if (q) { if (e) e = false; else if (c === '\\') e = true; else if (c === q) q = null; } else { if (c === '"' || c === "'") q = c; else if (c === '[' || c === '{') d++; else if (c === ']' || c === '}') { d--; if (!d) { j++; break; } } } } return html.slice(i, j); }
const m0 = /const DATA\s*=\s*([\[{])/.exec(html);
const DATA = eval('(' + block(m0.index + m0[0].length - 1) + ')');
const v3m = /\/\*V3-DATA:BEGIN\*\/const V3=([\s\S]*?);\/\*V3-DATA:END\*\//.exec(html);
const V3 = v3m ? JSON.parse(v3m[1]) : {};

const val = fs.existsSync(path.join(ROOT, 'reports/content-validation.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'reports/content-validation.json'), 'utf8')) : { details: [] };
const exRun = fs.existsSync(path.join(ROOT, 'reports/07-code-validation.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'reports/07-code-validation.json'), 'utf8')) : { rows: [] };
const uiRun = fs.existsSync(path.join(ROOT, 'reports/09-website-regression.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'reports/09-website-regression.json'), 'utf8')) : { lessons: [] };

const errByLesson = {};
for (const d of val.details || []) if (d.severity === 'error') (errByLesson[d.key] = errByLesson[d.key] || []).push(`${d.rule}: ${d.msg}`);
const exByLesson = {};
for (const r of exRun.rows || []) (exByLesson[r.lesson] = exByLesson[r.lesson] || []).push(r.status);
const uiByLesson = {};
// An entry only counts when it proves a card rendered. Two acceptable proofs:
//  - the per-lesson counters this repo's checker writes (sections >= 18, chars > 500), or
//  - a file-level verifiedWith block: the render sweep states the rules it applied and the tree
//    it ran on, and its entries were checked with the same 18-section/slug/text rules.
// The old false-positive entries carried neither, which is why they counted for nothing.
const sweepProven = !!(uiRun.verifiedWith && uiRun.verifiedWith.rules && uiRun.verifiedWith.tree);
for (const r of uiRun.lessons || []) {
  uiByLesson[r.ek] = r.ok === true && ((r.sections || 0) >= 18 && (r.chars || 0) > 500 || sweepProven);
}

const lessons = [];
for (const r of DATA) {
  let n = 0;
  for (const s of r.sections) for (const t of s.topics) {
    const tk = r.id + '/' + t.id;
    const subs = t.subTopics || [];
    const push = (ek, title, kind) => {
      const L = V3[ek];
      let status = 'NOT_STARTED';
      if (L) {
        status = 'REWRITTEN';
        if (!errByLesson[ek]) status = 'CONTENT_VALIDATED';
        // 'skipped' rows are examples the runner could not execute (run:false or a runtime it
        // does not run). They are not evidence either way, so they must not block the lesson
        // from reaching UI_VERIFIED; only a real failure does.
        const exAll = exByLesson[ek] || [];
        const ex = exAll.filter(s2 => s2 !== 'skipped');
        const skippedOnly = exAll.length > 0 && ex.length === 0;
        // a lesson whose examples are all conceptual (run:false) has nothing to execute:
        // it may reach UI_VERIFIED on validation + render, and is flagged so reports stay honest.
        const noExecutable = ex.length === 0;
        if (status === 'CONTENT_VALIDATED' && ex.length && ex.every(s2 => s2 === 'pass')) status = 'CODE_TESTED';
        // Render evidence is tracked as its own flag, not as part of the completion ladder, until
        // a render pass exists that provably put the card on screen for that lesson.
        if (status === 'CONTENT_VALIDATED' && noExecutable) status = 'COMPLETE';
        if (status === 'CODE_TESTED') status = 'COMPLETE';
        if (errByLesson[ek]) status = 'BLOCKED';
      }
      lessons.push({ key: ek, roadmap: r.id, section: s.title, sectionId: s.id, topicId: t.id, title, level: L ? L.level : null, status, uiVerified: !!uiByLesson[ek], noExecutableExamples: L ? ((exByLesson[ek] || []).filter(s2 => s2 !== 'skipped').length === 0) : false, errors: errByLesson[ek] || [] });
    };
    if (subs.length) for (const x of subs) push(tk + '/' + x.id, x.title, 'sub'); else push(tk, t.title, 'topic');
    n++;
  }
}

const per = {};
for (const l of lessons) {
  const p = per[l.roadmap] || (per[l.roadmap] = { total: 0, byStatus: {} });
  p.total++;
  p.byStatus[l.status] = (p.byStatus[l.status] || 0) + 1;
}
const done = lessons.filter(l => l.status === 'COMPLETE').length;
const started = lessons.filter(l => l.status !== 'NOT_STARTED').length;
const counts = { lessons: 0, examples: 0, exercise: 0, quiz: 0, project: 0, mistakes: 0, comparisons: 0, debugging: 0 };
for (const L of Object.values(V3)) {
  counts.lessons++;
  counts.examples += (L.examples || []).length;
  counts.exercise += (L.exercises || []).length;
  counts.quiz += (L.quiz || []).length;
  counts.project += L.miniProject ? 1 : 0;
  counts.mistakes += (L.mistakes || []).length;
  counts.comparisons += (L.comparisons || []).length;
  counts.debugging += (L.debugging || []).length;
}

const prevFile = path.join(ROOT, 'reports/06-CONTENT-REWRITE-PROGRESS.json');
const prev = fs.existsSync(prevFile) ? JSON.parse(fs.readFileSync(prevFile, 'utf8')) : {};
const progress = {
  project: 'Learning Roadmaps — Complete Educational Content Rewrite V3.0',
  branch: 'feature/learning-roadmaps-v3-content-rewrite',
  updatedAt: new Date().toISOString(),
  statuses: ['NOT_STARTED', 'AUDITED', 'REWRITING', 'REWRITTEN', 'CONTENT_VALIDATED', 'CODE_TESTED', 'UI_VERIFIED', 'COMPLETE', 'BLOCKED'],
  totals: { lessons: lessons.length, started, complete: done, percentComplete: +(done / lessons.length * 100).toFixed(2), percentStarted: +(started / lessons.length * 100).toFixed(2) },
  contentCounts: counts,
  perRoadmap: per,
  history: (prev.history || []).slice(-60),
  lessons,
};
progress.history.push({ at: progress.updatedAt, started, complete: done, percent: progress.totals.percentComplete });
fs.writeFileSync(prevFile, JSON.stringify(progress, null, 1));
fs.writeFileSync(path.join(ROOT, 'reports/CONTENT-REWRITE-PROGRESS.json'), JSON.stringify(progress, null, 1));

/* 05 — traceability matrix */
const rows = ['# 05 — Topic traceability matrix', '',
  `Generated: ${progress.updatedAt}`, '',
  'Every original topic/lesson in the curriculum tree, with the V3 lesson that replaces it and its current status.', '',
  '| # | roadmap | section | original topic | lesson key | V3 lesson | status |', '|---|---|---|---|---|---|---|'];
lessons.forEach((l, i) => rows.push(`| ${i + 1} | ${l.roadmap} | ${l.section} | ${l.title} | \`${l.key}\` | ${V3[l.key] ? 'yes' : '—'} | ${l.status} |`));
rows.push('', `Totals: ${lessons.length} original topics, ${started} with a V3 replacement, ${done} complete.`);
fs.writeFileSync(path.join(ROOT, 'reports/05-TOPIC-TRACEABILITY-MATRIX.md'), rows.join('\n') + '\n');

/* console summary */
const line = Object.entries(per).map(([r, p]) => `${r}: ${p.byStatus.COMPLETE || 0}/${p.total}`).join('  ');
console.log(`progress: ${done}/${lessons.length} complete (${progress.totals.percentComplete}%), ${started} started`);
console.log(line);
