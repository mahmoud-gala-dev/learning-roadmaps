import fs from 'node:fs';
const ROOT = '/downloads/v2site';
const a = (await import('/downloads/py-skeleton/skeleton-a.mjs')).default;
const b = (await import('/downloads/py-skeleton/skeleton-b.mjs')).default;
const sections = [...a, ...b];
const BASE = 'https://docs.python.org/3/tutorial/';
const html = {};
function page(p) {
  if (!html[p]) html[p] = fs.readFileSync('/tmp/py/' + p + '.html', 'utf8');
  return html[p];
}
const missing = [];
let count = 0;
const out = sections.map((s) => ({
  id: s.id,
  title: s.title,
  summary: s.summary,
  lessons: s.lessons.map(([p, anchor, en, ar]) => {
    count += 1;
    if (!page(p).includes('id="' + anchor + '"')) missing.push(p + '#' + anchor);
    return {
      id: s.id + '/' + anchor,
      title: { en, ar },
      source: { title: en, url: BASE + p + '.html#' + anchor },
      status: 'stub'
    };
  })
}));
if (missing.length) { console.error('مرساة غير موجودة: ' + missing.join(', ')); process.exit(1); }
const doc = {
  roadmap: 'python',
  title: { en: 'Python', ar: 'Python' },
  version: 'Python 3.12 (docs.python.org/3)',
  runtime: 'Python ' + process.env.PYVER,
  updated: new Date().toISOString().slice(0, 10),
  counts: { sections: out.length, lessons: count, written: 0 },
  sections: out
};
fs.writeFileSync(ROOT + '/data/python.json', JSON.stringify(doc, null, 1));
const idx = JSON.parse(fs.readFileSync(ROOT + '/data/index.json', 'utf8'));
const r = idx.roadmaps.find((x) => x.id === 'python');
r.file = 'data/python.json';
r.counts = { sections: out.length, lessons: count, written: 0 };
r.ready = true;
idx.updated = new Date().toISOString().slice(0, 10);
fs.writeFileSync(ROOT + '/data/index.json', JSON.stringify(idx, null, 1));
console.log('sections ' + out.length + ' | lessons ' + count + ' | anchors all verified');
