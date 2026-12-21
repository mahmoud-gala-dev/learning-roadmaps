// Unit tests for the render checker. The fixtures are real Chrome dumps of the served build
// (tests/fixtures/, produced by tests/make-fixtures.mjs), not hand-written fragments — the first
// version of this test used fragments shaped like the checker's own assumption, so it agreed with
// the bug while every real page failed.
//
// Two negative controls are permanent and must always fail:
//   - a real page that rendered nothing (real-no-card.html)
//   - a real page for a lesson that has no V3 content yet (judged under that lesson's key)
// plus a page showing a DIFFERENT lesson's card, which must fail when judged under this key.
import fs from 'fs';
import path from 'path';
import { judge } from './v3-judge.mjs';

const DIR = path.join(path.dirname(new URL(import.meta.url).pathname), 'fixtures');
const read = (n) => fs.readFileSync(path.join(DIR, n), 'utf8');
const keys = JSON.parse(read('keys.json'));

const cases = [
  ['real dump: a rendered lesson card', read('real-render-card.html'), keys.ek, true, 18],
  ['real dump: a page that rendered nothing', read('real-no-card.html'), keys.ek, false, 0],
  ['real dump: a lesson with no V3 content', read('real-no-card.html'), keys.noContentEk, false, 0],
  ['real dump: another lesson\'s card, judged under this key', read('real-other-lesson.html'), keys.ek, false, 0],
  ['real dump with one section removed', read('real-17-sections.html'), keys.ek, false, 17],
  ['real dump with undefined in prose', read('real-undefined-prose.html'), keys.ek, false, 18],
  ['real dump with undefined inside pre (legitimate)', read('real-undefined-in-pre.html'), keys.ek, true, 18],
];

let bad = 0;
for (const [name, dom, ek, wantOk, wantSections] of cases) {
  const j = judge(dom, ek);
  const pass = j.ok === wantOk && j.sections === wantSections;
  if (!pass) bad++;
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${name} -> ok=${j.ok} sections=${j.sections} chars=${j.chars} missing=${j.missing.join(',') || '-'}`);
}
console.log(`\n${cases.length - bad}/${cases.length} cases behave as intended`);
process.exit(bad ? 1 : 0);
