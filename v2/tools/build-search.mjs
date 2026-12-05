// فهرس البحث الموحد: بيقرا كل الخرائط اللي ليها ملف محتوى ويولّد data/search.json من كل الدروس.
import fs from 'fs';
import path from 'path';

const ROOT = '/downloads/v2site';

export function buildSearch() {
  const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/index.json'), 'utf8'));
  const items = [];
  for (const r of idx.roadmaps) {
    if (!r.file) continue;
    const f = path.join(ROOT, r.file);
    if (!fs.existsSync(f)) continue;
    const mod = JSON.parse(fs.readFileSync(f, 'utf8'));
    for (const s of mod.sections) for (const l of s.lessons) {
      const body = [l.summary, l.why, l.theory, l.internals, (l.mistakes || []).join(' '), (l.bestPractices || []).join(' '),
        (l.examples || []).map(e => (e.code || '') + ' ' + ((e.title && (e.title.ar || e.title.en)) || '') + ' ' + ((e.notes || []).map(n => n.text).join(' '))).join(' ')].join(' ');
      items.push({
        id: l.id,
        tech: r.name.en,
        t: l.title.en,
        a: l.title.ar || '',
        s: l.summary || '',
        sec: r.name.en + ' · ' + s.title.en,
        status: l.status,
        x: ((l.title.en + ' ' + (l.title.ar || '') + ' ' + body).toLowerCase().replace(/\s+/g, ' ')).trim()
      });
    }
  }
  fs.writeFileSync(path.join(ROOT, 'data/search.json'), JSON.stringify({ schema: 'hub/v2', items }, null, 0));
  return items.length;
}

if (process.argv[1] && process.argv[1].endsWith('build-search.mjs')) {
  console.log('بحث: ' + buildSearch() + ' عنصر');
}
