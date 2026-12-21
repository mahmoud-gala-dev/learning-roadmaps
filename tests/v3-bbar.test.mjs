// Mobile bottom bar: does التالي go where the desktop pager goes?
// Runs the SHIPPED bbNextTarget() out of the built page against the page's own DATA, with goL/jump
// instrumented, for all 1014 lessons. No browser needed, so it is safe to run in a sandbox where
// Chrome is off limits. The on-screen check still belongs to the render sweep.
//
// Why: the bar's التالي used to call goL(i+1), which does nothing at the last lesson of a roadmap,
// so a phone reader was stuck there while the desktop pager exited into the next roadmap. It must
// also drop the item at the end of the whole path, like the desktop button.
import fs from 'fs';

const html = fs.readFileSync(new URL('../dist-qa/index.html', import.meta.url).pathname, 'utf8');

function block(i){let d=0,j=i,q=null,e=false;for(;j<html.length;j++){const c=html[j];if(q){if(e)e=false;else if(c==='\\')e=true;else if(c===q)q=null}else{if(c==='"'||c==="'")q=c;else if(c==='['||c==='{')d++;else if(c===']'||c==='}'){d--;if(!d){j++;break}}}}return html.slice(i,j)}
const m0 = /const DATA\s*=\s*([\[{])/.exec(html);
const DATA = eval('(' + block(m0.index + m0[0].length - 1) + ')');

// the page's lesson flattener, same shape as the app's lessons(r)
function lessons(r){
  const out = [];
  for (const s of r.sections) for (const t of s.topics) {
    const subs = t.subTopics || [];
    if (subs.length) for (const x of subs) out.push({ ek: r.id + '/' + t.id + '/' + x.id, title: x.title });
    else out.push({ ek: r.id + '/' + t.id, title: t.title });
  }
  return out;
}
function nextRoadmapStart(r){
  const ri = DATA.findIndex(x => x.id === r.id);
  if (ri < 0 || ri + 1 >= DATA.length) return null;
  const nr = DATA[ri + 1], L = lessons(nr);
  if (!L.length) return null;
  return { r: nr, i: 0, title: L[0].title };
}

// lift the shipped functions out of the page
const start = html.indexOf('function bbNextTarget(){');
const end = html.indexOf('try{var _rnBB=renderNav;');
if (start < 0 || end < 0) throw new Error('bbNextTarget not found in the built page');
const src = html.slice(start, end);
const calls = [];
let cur = 'home', POS = {};
const goL = (i, d) => calls.push(['goL', i, d]);
const jump = (rid, i) => calls.push(['jump', rid, i]);
const curR = () => DATA.find(r => r.id === cur);
const build = new Function('cur','POS','goL','jump','curR','lessons','nextRoadmapStart','document', src + '\nreturn {bbNextTarget, bbNextGo};');
const doc = { getElementById: () => null };
const apiFor = (curVal, posObj) => build(curVal, posObj, goL, jump, curR, lessons, nextRoadmapStart, doc);

let checked = 0, wrong = 0;
for (let ri = 0; ri < DATA.length; ri++) {
  const r = DATA[ri], L = lessons(r);
  cur = r.id;
  for (let i = 0; i < L.length; i++) {
    const posObj = {}; posObj[r.id] = i;
    const f = apiFor(r.id, posObj).bbNextTarget();
    calls.length = 0;
    if (f) f();
    checked++;
    let want;
    if (i + 1 < L.length) want = ['goL', i + 1, 'n'];
    else {
      const nx = nextRoadmapStart(r);
      want = nx ? ['jump', nx.r.id, 0] : null;
    }
    const got = calls.length ? calls[0] : null;
    const same = (want === null && got === null) || (want && got && want.every((v, k) => got[k] === v));
    if (!same) { wrong++; if (wrong <= 8) console.log('MISMATCH', r.id, 'L' + i, 'want', JSON.stringify(want), 'got', JSON.stringify(got)); }
  }
}
// the last lesson of the whole path must offer nothing, so the item can be dropped
const lastR = DATA[DATA.length - 1], lastL = lessons(lastR);
cur = lastR.id;
const atEnd = apiFor(lastR.id, { [lastR.id]: lastL.length - 1 }).bbNextTarget();
console.log('lessons checked:', checked, 'wrong destinations:', wrong);
console.log('end of the whole path (' + lastR.id + ' L' + (lastL.length - 1) + ') target:', atEnd ? 'A DESTINATION (wrong)' : 'none (item dropped)');

/* The destination rule can be perfect and the tap still dead: the bar lives inside a script block,
   so an inline onclick cannot reach a function declared there. That is exactly what shipped once —
   the item hid correctly and the tap did nothing. These static checks fail if the handler stops
   being reachable: the built page must publish it, and must bind it to the button in JS. A runtime
   assertion (typeof window.bbNextGo === 'function' in a real dump) belongs to the render sweep. */
const reach = [
  ['handler published for an inline attribute', /window\.bbNextGo\s*=\s*bbNextGo/.test(html)],
  ['button bound in JS after the bar is built', /getElementById\('bbNext'\)[^\n]*\.onclick\s*=/.test(html)],
  ['button exists with the id the binding uses', /id="bbNext"/.test(html)],
];
let reachBad = 0;
for (const [name, ok] of reach) { if (!ok) reachBad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`); }

process.exit(wrong || atEnd || reachBad ? 1 : 0);
