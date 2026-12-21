// Unit tests for the render checker. No browser needed: each case is a DOM string, one that a
// broken page would produce and one that a real render produces. The point of these tests is the
// false positive that made 607 lessons look rendered when their card had never been on screen:
// the page carries the renderer source inline, so grepping the raw dump always finds 'v3card' and
// all 18 headings. judge() must fail on that.
import { judge } from './v3-judge.mjs';

const EK = 'php_roadmap/array_functions/array_sorting';
const SLUG = 'array-sorting'; // the renderer replaces non-alphanumerics with dashes
const KEYS = ['intro','prereq','obj','what','why','ana','terms','syn','ex','mis','dbg','best','cmp','exc','quiz','proj','sum','ref'];

// 1. a page that rendered nothing, but whose inline source mentions everything
const sourceOnly = `<html><body><div id="lc"></div>
<script>function v3Card(){return '<div class="lcard c-long v3card">'}
const V3T={intro:'مقدمة الدرس',prereq:'المتطلبات السابقة',obj:'أهداف التعلم',what:'ما هو المفهوم؟',why:'لماذا نحتاج إليه؟',ana:'تشبيهات من الحياة',terms:'مصطلحات الدرس'};</script></body></html>`;

// 2. a real render: the card with all 18 sections, keyed to the slug, and real text
const real = `<html><body><div id="lc"><div class="lcard c-long v3card"><div class="lb">` +
  KEYS.map(k => `<section class="lsec v3sec" id="v3s-${SLUG}-${k}"><h4>عنوان ${k}</h4><div class="lp"><p>${'نص الدرس '.repeat(40)}</p></div></section>`).join('') +
  `</div></div></div><div class="lnav"></div></body></html>`;

// 3. one section short
const short = real.replace(/<section class="lsec v3sec" id="v3s-array-sorting-quiz">[\s\S]*?<\/section>/, '');

// 4. undefined leaking into prose, and the same word inside a code block (legitimate)
const undefProse = real.replace('<p>', '<p>undefined</p><p>'); // a paragraph whose whole text is the word
const undefCode = real.replace('<p>', '<pre>undefined</pre><p>');

const cases = [
  ['page that rendered nothing but carries the source', sourceOnly, false],
  ['real render with 18 sections', real, true],
  ['17 sections', short, false],
  ['undefined in prose', undefProse, false],
  ['undefined inside pre (legitimate)', undefCode, true],
];
let bad = 0;
for (const [name, dom, want] of cases) {
  const j = judge(dom, EK);
  const pass = j.ok === want;
  if (!pass) bad++;
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${name} -> ok=${j.ok} sections=${j.sections} chars=${j.chars} missing=${j.missing.join(',') || '-'}`);
}
console.log(`\n${cases.length - bad}/${cases.length} cases behave as intended`);
process.exit(bad ? 1 : 0);
