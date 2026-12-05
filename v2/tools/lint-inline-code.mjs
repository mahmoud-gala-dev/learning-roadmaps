#!/usr/bin/env node
// Lint: كود داخل الشرح
// بيدور على أي `كود` مكتوب جوه جملة عربية وفيه أكتر من رمز (مسافات أو أقواس {})
// اللي بيتحول تلقائيًا لبلوك في app.js، لكن الأفضل يتحول لسطر مستقل في المحتوى.
// Usage: node tools/lint-inline-code.mjs [--strict] [--file data/js.json]
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const fileArg = args.includes('--file') ? args[args.indexOf('--file') + 1] : null;
const dataDir = path.resolve(process.cwd(), 'data');
const files = fileArg
  ? [path.resolve(fileArg)]
  : fs.readdirSync(dataDir)
      .filter(f => f.endsWith('.json') && f !== 'search.json' && f !== 'index.json' && f !== 'legacy-map.json' && f !== 'terms.json')
      .map(f => path.join(dataDir, f));

const MULTI = /[\s{}]/;              // مسافة أو قوس متعرج = كود مركّب
const ARABIC = /[\u0600-\u06FF]/;    // عربي جوه باكتيك = خطر ترتيب

function texts(lesson) {
  const out = [];
  const push = (field, value) => { if (typeof value === 'string' && value) out.push([field, value]); };
  for (const f of ['summary', 'why', 'theory', 'internals']) push(f, lesson[f]);
  for (const f of ['usage', 'mistakes', 'bestPractices', 'security', 'summaryPoints']) {
    if (Array.isArray(lesson[f])) lesson[f].forEach((v, i) => push(`${f}[${i}]`, v));
  }
  if (Array.isArray(lesson.quiz)) {
    lesson.quiz.forEach((q, i) => {
      push(`quiz[${i}].q`, q.q);
      push(`quiz[${i}].explain`, q.explain);
      if (Array.isArray(q.options)) q.options.forEach((o, j) => push(`quiz[${i}].options[${j}]`, o));
    });
  }
  if (lesson.challenge) { push('challenge.brief', lesson.challenge.brief); push('challenge.hint', lesson.challenge.hint); }
  if (Array.isArray(lesson.examples)) {
    lesson.examples.forEach((ex, i) => {
      if (ex.title) push(`examples[${i}].title`, ex.title.ar || ex.title.en);
      if (Array.isArray(ex.notes)) ex.notes.forEach((n, j) => push(`examples[${i}].notes[${j}].text`, n.text));
    });
  }
  return out;
}

let totalSpans = 0, totalLessons = 0, arabicInside = 0;
const rows = [];

for (const file of files) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  let fileSpans = 0;
  const samples = [];
  for (const section of data.sections || []) {
    for (const lesson of section.lessons || []) {
      let lessonSpans = 0;
      for (const [field, value] of texts(lesson)) {
        for (const match of value.matchAll(/`([^`]+)`/g)) {
          const span = match[1].trim();
          if (ARABIC.test(span)) arabicInside++;
          if (!MULTI.test(span)) continue;
          lessonSpans++;
          if (samples.length < 6) samples.push(`${lesson.id} → ${field}: ${span.slice(0, 70)}`);
        }
      }
      if (lessonSpans) { totalLessons++; fileSpans += lessonSpans; }
    }
  }
  totalSpans += fileSpans;
  rows.push([path.basename(file), fileSpans, samples]);
}

for (const [name, count, samples] of rows) {
  if (!count) continue;
  console.log(`\n${name}: ${count} كود مركّب داخل جملة`);
  for (const s of samples) console.log('  - ' + s);
}
console.log(`\nالإجمالي: ${totalSpans} كود مركّب في ${totalLessons} درس | عربي جوه باكتيك: ${arabicInside}`);
if (strict && (arabicInside > 0)) process.exitCode = 1;
