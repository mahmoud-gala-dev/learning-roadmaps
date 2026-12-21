// Does the mobile bar's التالي actually navigate when it is tapped?
//
// The destination rule can be right and the tap still dead: the bar is built inside a script block,
// so an inline onclick="bbNextGo()" cannot reach a function declared there. That is exactly what
// shipped once — the item hid correctly at the path end while every tap did nothing. This test runs
// the SHIPPED bar block against a minimal DOM stub and calls the handler the way a tap does:
//   - mid-path         -> one lesson forward (goL)
//   - end of a roadmap -> the first lesson of the next roadmap (jump)
//   - end of the path  -> nothing, and the item is hidden
// No browser, so it is safe in a sandbox where Chrome is off limits.
import fs from 'fs';

const html = fs.readFileSync(new URL('../dist-qa/index.html', import.meta.url).pathname, 'utf8');

function block(i){let d=0,j=i,q=null,e=false;for(;j<html.length;j++){const c=html[j];if(q){if(e)e=false;else if(c==='\\')e=true;else if(c===q)q=null}else{if(c==='"'||c==="'")q=c;else if(c==='['||c==='{')d++;else if(c===']'||c==='}'){d--;if(!d){j++;break}}}}return html.slice(i,j)}
const m0 = /const DATA\s*=\s*([\[{])/.exec(html);
const DATA = eval('(' + block(m0.index + m0[0].length - 1) + ')');
function lessons(r){
  const out = [];
  for (const s of r.sections) for (const t of s.topics) {
    const subs = t.subTopics || [];
    if (subs.length) for (const x of subs) out.push({ ek: r.id + '/' + t.id + '/' + x.id });
    else out.push({ ek: r.id + '/' + t.id });
  }
  return out;
}
function nextRoadmapStart(r){
  const ri = DATA.findIndex(x => x.id === r.id);
  if (ri < 0 || ri + 1 >= DATA.length) return null;
  const nr = DATA[ri + 1], L = lessons(nr);
  return L.length ? { r: nr, i: 0 } : null;
}

// lift the shipped bottom-bar block: from its comment to the PWA block that follows it
const from = html.indexOf('/* bottom bar (mobile) */');
const to = html.indexOf('/* PWA */');
if (from < 0 || to < 0) throw new Error('bottom-bar block not found in the built page');
const src = html.slice(from, to);
const build = new Function('document','cur','POS','goL','jump','curR','lessons','nextRoadmapStart','renderNav','lessonTab','addEventListener','location','navigator',
  src + '\nreturn {bbNextGo, bbNextTarget, bbSyncNext, bb};');

let calls = [];
// run the bar block the way the page runs it: with `cur` and `POS` at that moment
function runWith(curVal, posObj, goL, jump) {
  const el = { className: '', innerHTML: '', style: {}, setAttribute() {}, querySelector: () => null, appendChild() {}, onclick: null };
  const document = {
    createElement: () => el,
    body: { appendChild() {}, classList: { add() {}, remove() {}, toggle() {} } },
    getElementById: (id) => (id === 'bbNext' ? el : null),
  };
  const curR = () => DATA.find(r => r.id === curVal);
  const api = build(document, curVal, posObj, goL, jump, curR, lessons, nextRoadmapStart, () => {}, () => {}, () => {}, {}, {});
  return { api, el };
}

let bad = 0;
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} -> ${JSON.stringify(got)}${ok ? '' : ' (want ' + JSON.stringify(want) + ')'}`);
};

// 1. the handler is attached to the button and reachable, which is what was missing
{
  const { api, el } = runWith('home', {}, () => {}, () => {});
  check('button has a tap handler', typeof el.onclick, 'function');
  check('handler is reachable for an inline attribute', typeof api.bbNextGo, 'function');
}

// 2. mid-path: one lesson forward
{
  calls = [];
  const { el } = runWith('php_roadmap', { php_roadmap: 5 }, (i, d) => calls.push(['goL', i, d]), (rid, i) => calls.push(['jump', rid, i]));
  el.onclick();
  check('mid-path tap goes one lesson forward', calls[0], ['goL', 6, 'n']);
}

// 3. end of a roadmap: the first lesson of the next roadmap
{
  calls = [];
  const last = lessons(DATA.find(r => r.id === 'php_roadmap')).length - 1;
  const { el } = runWith('php_roadmap', { php_roadmap: last }, (i, d) => calls.push(['goL', i, d]), (rid, i) => calls.push(['jump', rid, i]));
  el.onclick();
  check('roadmap-end tap exits into the next roadmap', calls[0], ['jump', 'react_roadmap', 0]);
}

// 4. end of the whole path: nothing, and the item is hidden
{
  calls = [];
  const lastR = DATA[DATA.length - 1];
  const { api, el } = runWith(lastR.id, { [lastR.id]: lessons(lastR).length - 1 }, (i, d) => calls.push(['goL', i, d]), (rid, i) => calls.push(['jump', rid, i]));
  api.bbSyncNext();
  el.onclick();
  check('end-of-path tap does nothing', calls.length, 0);
  check('end-of-path item is hidden', el.style.display, 'none');
}

// 5. a mid-path lesson again: the item comes back
{
  const { api, el } = runWith('git_roadmap', { git_roadmap: 2 }, () => {}, () => {});
  api.bbSyncNext();
  check('item is visible again mid-path', el.style.display, '');
}

console.log(`\n${6 - bad}/6 cases behave as intended`);
process.exit(bad ? 1 : 0);
