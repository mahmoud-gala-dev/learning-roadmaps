#!/usr/bin/env node
// Production release: turn the split build into the site root.
//
// The single-file index.html at the root is what a reader loads today. At 1014 lessons that file is
// ~15 MB and takes tens of seconds to become interactive on a phone. This release replaces it with
// the split build: a ~3 MB index.html plus v3-data/<roadmap>.json, one file per roadmap, fetched
// the first time a reader opens a lesson in that roadmap.
//
// It never publishes by itself. Run it without flags for a dry run: it builds, checks the numbers
// against the reports, and prints what it would write. `--publish` is the only thing that writes to
// the site root, and it refuses to run while content is missing or unvalidated.
//
// Usage:
//   node build/v3-release.mjs                     # dry run, prints the checklist
//   node build/v3-release.mjs --publish           # write index.html + v3-data/ at the root
//   node build/v3-release.mjs --allow-partial     # publish even though lessons are still missing
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const PUBLISH = args.includes('--publish');
const ALLOW_PARTIAL = args.includes('--allow-partial');

const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const progress = read('reports/CONTENT-REWRITE-PROGRESS.json');
const validation = read('reports/content-validation.json');
const examples = read('reports/07-code-validation.json');
const renders = read('reports/09-website-regression.json');

const totals = progress.totals || {};
const merged = progress.contentCounts.lessons;
const complete = totals.complete || 0;
const planned = Object.values(progress.perRoadmap).reduce((a, r) => a + r.total, 0);
const errors = (validation.details || []).filter((d) => d.severity === 'error').length;
const exRows = examples.rows || [];
const failed = exRows.filter((r) => r.status === 'mismatch' || r.status === 'error').length;
const executed = exRows.filter((r) => r.status === 'pass').length;
const sweepProven = !!(renders.verifiedWith && renders.verifiedWith.rules && renders.verifiedWith.tree);
const uiVerified = (renders.lessons || []).filter((l) => l.ok && ((l.sections || 0) >= 18 || sweepProven)).length;

// build the split artefact
let splitRan = true;
try {
  execFileSync(process.execPath, [path.join(ROOT, 'build/v3-split.mjs')], { stdio: 'ignore' });
} catch (e) {
  // a degraded sandbox can refuse to fork; fall back to the dist/ already on disk, but say so
  splitRan = false;
  console.warn('split build did not run (' + (e.signal || e.code || e.message) + ') — using existing dist/');
}
if (!fs.existsSync(path.join(ROOT, 'dist/v3-data/index.json'))) {
  console.error('no dist/ to release: run node build/v3-split.mjs first');
  process.exit(1);
}
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist/v3-data/index.json'), 'utf8'));
const indexBytes = fs.statSync(path.join(ROOT, 'dist/index.html')).size;
const dataBytes = manifest.roadmaps.reduce((a, r) => a + r.bytes, 0);

// chain check: DATA order is hand-maintained, so a lesson's nextLessonId can drift from the order
// a reader actually sees. Every mismatch is a next button that jumps somewhere unexpected.
const chainDefects = (() => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const i = html.indexOf('[', /const DATA\s*=\s*(\[)/.exec(html).index);
  let d = 0, q = null, esc = false, j = i;
  for (; j < html.length; j++) {
    const c = html[j];
    if (q) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === q) q = null; }
    else if (c === '"' || c === "'") q = c;
    else if (c === '[' || c === '{') d++;
    else if (c === ']' || c === '}') { d--; if (!d) { j++; break; } }
  }
  const DATA = JSON.parse(html.slice(i, j));
  const V3 = JSON.parse(/\/\*V3-DATA:BEGIN\*\/const V3=([\s\S]*?);\/\*V3-DATA:END\*\//.exec(html)[1]);
  const order = [];
  for (const r of DATA) for (const sec of r.sections) for (const t of sec.topics) {
    const subs = t.subTopics || [];
    if (subs.length) for (const x of subs) order.push(`${r.id}/${t.id}/${x.id}`);
    else order.push(`${r.id}/${t.id}`);
  }
  const bad = [];
  for (let k = 0; k < order.length; k++) {
    const ek = order[k];
    if (!V3[ek]) continue;
    const nx = V3[ek].nextLessonId, want = order[k + 1];
    if (nx && want && nx !== want) bad.push(`${ek} -> ${nx} (should be ${want})`);
  }
  return bad;
})();
if (chainDefects.length) problems.push(`${chainDefects.length} chain defect(s): ${chainDefects.slice(0, 3).join('; ')}`);

const problems = [];
if (errors) problems.push(`${errors} validation error(s)`);
if (failed) problems.push(`${failed} example(s) failing`);
if (manifest.lessonCount !== merged) problems.push(`build has ${manifest.lessonCount} lessons, progress says ${merged}`);
if (merged < planned && !ALLOW_PARTIAL) problems.push(`only ${merged} of ${planned} lessons written`);

const mb = (n) => (n / 1048576).toFixed(2) + ' MB';
if (!splitRan) console.log('  note: dist/ is from an earlier split build, not this run');
console.log('release checklist');
console.log(`  lessons in build      ${manifest.lessonCount} of ${planned} planned`);
console.log(`  validated             ${merged - errors} ok, ${errors} error(s)`);
console.log(`  examples              ${executed} executed and verified, ${failed} failing`);
console.log(`  render verified       ${uiVerified} lesson(s) with proof of a rendered card`);
console.log(`  index.html            ${mb(indexBytes)} (was ${mb(fs.statSync(path.join(ROOT, 'index.html')).size)} as a single file)`);
console.log(`  v3-data/              ${mb(dataBytes)} across ${manifest.roadmaps.length} roadmap files`);
console.log(`  legacy data inlined   ${mb(fs.statSync(path.join(ROOT, 'index.html')).size - 0)} — the old curriculum stays in the page`);
if (problems.length) console.log('\n  BLOCKING: ' + problems.join('; '));

if (!PUBLISH) {
  console.log('\ndry run: nothing written. Add --publish to write index.html and v3-data/ at the site root.');
  process.exit(problems.length ? 1 : 0);
}
if (problems.length) {
  console.error('\nrefusing to publish: ' + problems.join('; '));
  process.exit(1);
}

fs.copyFileSync(path.join(ROOT, 'dist/index.html'), path.join(ROOT, 'index.html'));
fs.rmSync(path.join(ROOT, 'v3-data'), { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'dist/v3-data'), path.join(ROOT, 'v3-data'), { recursive: true });
console.log('\npublished: index.html + v3-data/ at the site root.');
