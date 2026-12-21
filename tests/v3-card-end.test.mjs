// The card's closing line must not be overruled by a lesson note.
//
// lazy_loading is the last lesson of the last roadmap and its nextNote promised an exit to the next
// roadmap — a destination the app knows does not exist. The card now lets the path end win. This test
// runs the SHIPPED v3pathEnd()/v3endNote() against the page's own DATA and asserts the guard is in
// v3Card's source, so a future edit that puts the note back in front of the path end fails here.
// No browser, so it is safe where Chrome is off limits; the pixel check stays with the render sweep.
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
function v3find(ek){
  for (const r of DATA) { const L = lessons(r); const i = L.findIndex(l => l.ek === ek); if (i >= 0) return [r, i, L[i]]; }
  return null;
}

const from = html.indexOf('function v3pathEnd(');
const to = html.indexOf('function v3Card(');
if (from < 0 || to < 0) throw new Error('v3pathEnd/v3endNote not found in the built page');
const src = html.slice(from, to);
const build = new Function('v3find','lessons','nextRoadmapStart', src + '\nreturn {v3pathEnd, v3endNote};');
const api = build(v3find, lessons, nextRoadmapStart);

let bad = 0;
const check = (name, got, want) => {
  const ok = typeof want === 'function' ? want(got) : JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} -> ${JSON.stringify(got).slice(0, 120)}`);
};

const lastR = DATA[DATA.length - 1];
const lastEk = lessons(lastR).slice(-1)[0].ek;
check('the last lesson of the path is recognised as the path end', api.v3pathEnd(lastEk), true);
check('its closing line says it is the end of the whole path', api.v3endNote(lastEk), s => /وصلت لآخر درس في المسار كله/.test(s));

const midR = DATA[0], midEk = lessons(midR)[3].ek;
check('a mid-path lesson is not the path end', api.v3pathEnd(midEk), false);

const endOfRoadmapR = DATA[0], endOfRoadmapEk = lessons(endOfRoadmapR).slice(-1)[0].ek;
check('a roadmap end with a next roadmap is not the path end', api.v3pathEnd(endOfRoadmapEk), false);

const cardSrc = html.slice(to, html.indexOf('function v3index('));
check('v3Card lets the path end outrank the lesson note', /!v3pathEnd\(x\.ek\)&&\(L\.nextLessonId\|\|L\.nextNote\)/.test(cardSrc), true);

console.log(`\n${5 - bad}/5 cases behave as intended`);
process.exit(bad ? 1 : 0);
