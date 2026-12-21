#!/usr/bin/env node
/* V3 automated content validation (spec §14) + progress (spec §18).
   Reads the built page for the curriculum inventory, validates every content/v3 lesson,
   writes reports/content-validation.json / .md and reports/CONTENT-REWRITE-PROGRESS.json */
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

function block(i) {
  let depth = 0, j = i, instr = null, esc = false;
  for (; j < html.length; j++) {
    const c = html[j];
    if (instr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === instr) instr = null; }
    else { if (c === '"' || c === "'") instr = c; else if (c === '[' || c === '{') depth++; else if (c === ']' || c === '}') { depth--; if (depth === 0) { j++; break; } } }
  }
  return html.slice(i, j);
}
const DATA = eval('(' + block(/const DATA\s*=\s*([\[{])/.exec(html).index + /const DATA\s*=\s*([\[{])/.exec(html)[0].length - 1) + ')');
const V3m = /\/\*V3-DATA:BEGIN\*\/const V3=([\s\S]*?);\/\*V3-DATA:END\*\//.exec(html);
const V3 = V3m ? JSON.parse(V3m[1]) : {};

/* ---- inventory ---- */
const lessons = [];
for (const r of DATA) {
  for (const s of r.sections) for (const t of s.topics) {
    const tk = r.id + '/' + t.id;
    const subs = t.subTopics || [];
    if (subs.length) for (const x of subs) lessons.push({ ek: tk + '/' + x.id, tk, title: x.title, section: s.title, roadmap: r.id, sectionId: s.id, topicId: t.id, lessonId: x.id });
    else lessons.push({ ek: tk, tk, title: t.title, section: s.title, roadmap: r.id, sectionId: s.id, topicId: t.id, lessonId: t.id });
  }
}
const byKey = Object.fromEntries(lessons.map(l => [l.ek, l]));

/* ---- validation rules ---- */
const issues = [];
const add = (key, rule, msg, severity = 'error') => issues.push({ key, rule, severity, msg });
const PLACEHOLDER = /(lorem ipsum|\bTODO\b|\bTBD\b|هنا المحتوى|محتوى تجريبي|coming soon|placeholder text)/i;

for (const [key, L] of Object.entries(V3)) {
  const inv = byKey[key];
  if (!inv) { add(key, 'unknown-lesson', 'lesson key is not in the curriculum inventory'); continue; }
  const req = ['id', 'roadmapId', 'titleAr', 'titleEn', 'difficulty', 'level', 'estimatedMinutes', 'introduction', 'what', 'why', 'analogy', 'summary', 'checklist', 'contentVersion'];
  for (const f of req) if (L[f] === undefined || L[f] === null || L[f] === '') add(key, 'required-field', `missing ${f}`);
  if (L.roadmapId && L.roadmapId !== inv.roadmap) add(key, 'roadmap-mismatch', `roadmapId ${L.roadmapId} != ${inv.roadmap}`);
  if (L.contentVersion !== '3.0') add(key, 'content-version', 'contentVersion must be "3.0"');
  if (!['beginner', 'intermediate', 'advanced'].includes(L.difficulty)) add(key, 'difficulty', 'difficulty must be beginner|intermediate|advanced');
  if (!(Number.isInteger(L.level) && L.level >= 0 && L.level <= 6)) add(key, 'level', 'level must be an integer 0..6 (brief §4)');
  if (!Array.isArray(L.checklist) || L.checklist.length < 3) add(key, 'checklist', 'need a 3+ item revision checklist (brief §6.20)');
  if (!(L.estimatedMinutes >= 10 && L.estimatedMinutes <= 180)) add(key, 'minutes', 'estimatedMinutes out of range 10..180');
  for (const f of ['introduction', 'what', 'why']) if (typeof L[f] === 'string' && L[f].trim().length < 120) add(key, 'too-short', `${f} under 120 chars`);
  if (!Array.isArray(L.objectives) || L.objectives.length < 3) add(key, 'objectives', 'need at least 3 objectives');
  if (!Array.isArray(L.prerequisites)) add(key, 'prereq', 'prerequisites must be an array (may be empty)');
  for (const p of L.prerequisites || []) {
    if (!byKey[p]) add(key, 'prereq-invalid', `prerequisite ${p} does not exist`);
    if (p === key) add(key, 'prereq-self', 'lesson lists itself as a prerequisite');
  }
  if (!L.analogy || typeof L.analogy !== 'object' || !L.analogy.text || L.analogy.text.trim().length < 80) add(key, 'analogy', 'analogy.text under 80 chars');
  if (!Array.isArray(L.analogy && L.analogy.examples) || !(L.analogy.examples || []).length) add(key, 'analogy-examples', 'need at least one concrete analogy example with its mapping (brief §6.6)');
  for (const a of (L.analogy && L.analogy.examples) || []) if (!a.scene || !a.maps) add(key, 'analogy-example-fields', 'analogy example needs scene + maps');
  if (!Array.isArray(L.terms) || L.terms.length < 2) add(key, 'terms', 'need at least 2 terms');
  for (const t of L.terms || []) if (!t.ar || !t.en || !t.meaning) add(key, 'term-fields', 'term needs ar/en/meaning');
  if (!L.syntax || !L.syntax.code) add(key, 'syntax', 'missing syntax.code');
  if (!Array.isArray(L.examples) || !L.examples.length) add(key, 'examples', 'need at least 1 example');
  if (Array.isArray(L.examples) && L.examples.length < 5 && L.level >= 2) add(key, 'example-count', `practical lessons should carry 5-12 examples (brief §6.9); has ${L.examples.length}`, 'warn');
  for (const [i, ex] of (L.examples || []).entries()) {
    if (!ex.title || !ex.code || !ex.output) add(key, 'example-fields', `example ${i + 1} needs title/code/output`);
    if (!Array.isArray(ex.lines) || !ex.lines.length) add(key, 'example-lines', `example ${i + 1} has no line-by-line explanation`);
    for (const ln of ex.lines || []) if (!Array.isArray(ln) || ln.length < 2 || !ln[0] || !ln[1]) add(key, 'example-line-shape', `example ${i + 1} has a malformed line explanation`);
    if (/```/.test(ex.code)) add(key, 'code-fence', `example ${i + 1} code contains a markdown fence`);
  }
  if (!Array.isArray(L.mistakes) || L.mistakes.length < 2) add(key, 'mistakes', 'need at least 2 common mistakes');
  for (const m of L.mistakes || []) if (!m.wrong || !m.whyWrong || !m.error || !m.right || !m.prevent) add(key, 'mistake-fields', 'mistake needs wrong/whyWrong/error/right/prevent');
  if (!Array.isArray(L.debugging) || !L.debugging.length) add(key, 'debugging', 'need at least 1 debugging entry');
  if (!L.bestPractices || !Array.isArray(L.bestPractices.must) || L.bestPractices.must.length < 2) add(key, 'best-practices', 'need bestPractices.must with 2+ items');
  if (!Array.isArray(L.comparisons) || !L.comparisons.length) add(key, 'comparisons', 'need at least 1 comparison');
  const lv = (L.exercises || []).map(e => e.level);
  if (!Array.isArray(L.exercises) || L.exercises.length < 3) add(key, 'exercises', 'need at least 3 exercises');
  for (const need of ['easy', 'medium', 'hard']) if (!lv.includes(need)) add(key, 'exercise-levels', `missing a ${need} exercise`);
  for (const e of L.exercises || []) if (!e.task || !e.hint || !e.solution) add(key, 'exercise-fields', 'exercise needs task/hint/solution');
  if (!Array.isArray(L.quiz) || L.quiz.length < 4) add(key, 'quiz', 'need at least 4 quiz questions');
  for (const [i, q] of (L.quiz || []).entries()) {
    if (!q.type || !q.q || !q.whyRight) add(key, 'quiz-fields', `quiz ${i + 1} needs type/q/whyRight`);
    if (!['mcq', 'truefalse', 'predict', 'fill', 'fix', 'explain', 'code'].includes(q.type)) add(key, 'quiz-type', `quiz ${i + 1} type ${q.type} is not one of the brief's assessment types`);
    if (['mcq', 'truefalse', 'predict'].includes(q.type)) {
      if (!Array.isArray(q.options) || q.options.length < 2) add(key, 'quiz-options', `quiz ${i + 1} needs options`);
      if (!(q.answer >= 0 && q.answer < (q.options || []).length)) add(key, 'quiz-answer', `quiz ${i + 1} answer index out of range`);
    }
  }
  if (!L.miniProject || !Array.isArray(L.miniProject.steps) || L.miniProject.steps.length < 3) add(key, 'mini-project', 'miniProject needs 3+ steps');
  if (L.miniProject && (!Array.isArray(L.miniProject.requirements) || L.miniProject.requirements.length < 2)) add(key, 'project-requirements', 'miniProject needs 2+ requirements (brief §6.19)');
  if (L.miniProject && !L.miniProject.solution) add(key, 'project-solution', 'miniProject needs a reference solution (brief §6.19)');
  if (!Array.isArray(L.summary) || L.summary.length < 3) add(key, 'summary', 'need at least 3 summary points');
  if (!Array.isArray(L.glossary) || L.glossary.length < 2) add(key, 'glossary', 'need at least 2 glossary entries');
  if (!Array.isArray(L.references) || !L.references.length) add(key, 'references', 'need at least 1 reference');
  for (const r of L.references || []) if (!/^https:\/\//.test(r.url || '')) add(key, 'reference-url', `reference url must be https: ${r.url}`);
  if (L.nextLessonId && !byKey[L.nextLessonId]) add(key, 'next-invalid', `nextLessonId ${L.nextLessonId} does not exist`);
  const all = JSON.stringify(L);
  if (PLACEHOLDER.test(all)) add(key, 'placeholder', 'placeholder/TODO wording found');
}

/* prerequisite cycles */
const graph = Object.fromEntries(Object.entries(V3).map(([k, v]) => [k, (v.prerequisites || []).filter(p => byKey[p])]));
const state = {};
function dfs(n, stack) {
  if (state[n] === 2) return;
  if (state[n] === 1) { add(n, 'prereq-cycle', 'circular prerequisite: ' + stack.concat(n).join(' -> ')); return; }
  state[n] = 1;
  for (const m of graph[n] || []) dfs(m, stack.concat(n));
  state[n] = 2;
}
for (const k of Object.keys(graph)) dfs(k, []);

/* duplicate content across lessons */
const seen = {};
for (const [k, L] of Object.entries(V3)) {
  const sig = (L.what || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  if (sig.length < 40) continue;
  if (seen[sig]) add(k, 'duplicate-content', `same "what" text as ${seen[sig]}`);
  else seen[sig] = k;
}

/* coverage */
const done = Object.keys(V3);
const perRoadmap = {};
for (const l of lessons) {
  const p = perRoadmap[l.roadmap] || (perRoadmap[l.roadmap] = { total: 0, done: 0 });
  p.total++;
  if (V3[l.ek]) p.done++;
}
const counts = { lessons: 0, examples: 0, examplesLines: 0, exercises: 0, quiz: 0, projects: 0, terms: 0, mistakes: 0 };
for (const L of Object.values(V3)) {
  counts.lessons++;
  counts.examples += (L.examples || []).length;
  counts.examplesLines += (L.examples || []).reduce((a, e) => a + (e.lines || []).length, 0);
  counts.exercises += (L.exercises || []).length;
  counts.quiz += (L.quiz || []).length;
  counts.projects += L.miniProject ? 1 : 0;
  counts.terms += (L.terms || []).length;
  counts.mistakes += (L.mistakes || []).length;
}
const errors = issues.filter(i => i.severity === 'error');
const report = {
  generatedAt: new Date().toISOString(),
  inventory: { roadmaps: DATA.length, lessons: lessons.length },
  coverage: { done: done.length, total: lessons.length, percent: +(done.length / lessons.length * 100).toFixed(2), perRoadmap },
  counts,
  issues: { errors: errors.length, total: issues.length },
  details: issues.slice(0, 500),
};
fs.writeFileSync(path.join(ROOT, 'reports/content-validation.json'), JSON.stringify(report, null, 2));

const md = ['# V3 content validation', '', `Generated: ${report.generatedAt}`, '',
  `Lessons written: **${report.coverage.done} / ${report.coverage.total}** (${report.coverage.percent}%)`, '',
  '| roadmap | written | total |', '|---|---|---|',
  ...Object.entries(perRoadmap).map(([r, p]) => `| ${r} | ${p.done} | ${p.total} |`), '',
  `Errors: **${errors.length}** of ${issues.length} findings`, '',
  ...(errors.length ? ['| lesson | rule | detail |', '|---|---|---|', ...errors.slice(0, 200).map(i => `| ${i.key} | ${i.rule} | ${i.msg} |`)] : ['No validation errors.'])];
fs.writeFileSync(path.join(ROOT, 'reports/content-validation.md'), md.join('\n') + '\n');

console.log(`validated ${counts.lessons}/${lessons.length} lessons — ${errors.length} errors`);
if (errors.length) { for (const e of errors.slice(0, 30)) console.log('  ERR', e.key, e.rule, e.msg); process.exit(1); }
