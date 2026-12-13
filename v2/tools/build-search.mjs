// فهرس البحث: عنوان لكل درس في ملف صغير (بيتحمّل أول حاجة)، ونص الكود والشرح مقسّم لكل تقنية
// في ملف لوحده بيتحمّل لما البحث يحتاجه، وفهرس رموز (symbols) عشان أسماء الدوال والمتغيرات تتلاقى.
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(new URL('.', import.meta.url).pathname, '..');
const OUT = path.join(ROOT, 'data/search');
const SYM_RE = /[A-Za-z_$][A-Za-z0-9_$]*/g;

export function buildSearch() {
  const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/index.json'), 'utf8'));
  fs.mkdirSync(OUT, { recursive: true });
  const titles = [];
  const perTech = {};
  const symbols = new Map();
  for (const r of idx.roadmaps) {
    if (!r.file) continue;
    const f = path.join(ROOT, r.file);
    if (!fs.existsSync(f)) continue;
    const mod = JSON.parse(fs.readFileSync(f, 'utf8'));
    const items = [];
    for (const s of mod.sections) for (const l of s.lessons) {
      const code = [
        (l.examples || []).map(e => e.code || '').join('\n'),
        (l.challenge && l.challenge.solution) || ''
      ].join('\n').trim();
      const body = [l.summary, l.why, l.theory, l.internals, (l.mistakes || []).join(' '), (l.bestPractices || []).join(' '),
        (l.examples || []).map(e => ((e.title && (e.title.ar || e.title.en)) || '') + ' ' + ((e.notes || []).map(n => n.text).join(' '))).join(' ')].join(' ');
      const flat = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
      titles.push({ id: l.id, tech: r.name.en, techId: r.id, t: l.title.en, a: l.title.ar || '', s: l.summary || '', sec: r.name.en + ' · ' + s.title.en, status: l.status });
      items.push({
        id: l.id,
        x: flat(l.title.en + ' ' + (l.title.ar || '') + ' ' + body + ' ' + code),
        k: code
      });
      // رموز الكود: كل معرّف في الأمثلة والحلول
      const seen = new Set();
      for (const m of (code.match(SYM_RE) || [])) {
        if (m.length < 3 || seen.has(m)) continue;
        seen.add(m);
        const arr = symbols.get(m) || [];
        if (arr.length < 40 && arr[arr.length - 1] !== l.id) arr.push(l.id);
        symbols.set(m, arr);
      }
    }
    perTech[r.id] = items;
    fs.writeFileSync(path.join(OUT, r.id + '.json'), JSON.stringify({ tech: r.id, items }));
  }
  fs.writeFileSync(path.join(OUT, 'titles.json'), JSON.stringify({ schema: 'hub/v2-search', items: titles }));
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({
    schema: 'hub/v2-search-index',
    techs: Object.keys(perTech).map(k => ({ id: k, count: perTech[k].length }))
  }));
  // فهرس الرموز: بنسيب الرموز اللي بتفرّق فعلاً (مش الكلمات الشائعة، ومش اللي في كل درس)
  const COMMON = new Set(('const let var function return if else for while class new await async import export from default ' +
    'try catch throw this super typeof instanceof delete void yield true false null undefined switch case break continue ' +
    'public private protected static echo print def self none string int float bool array object list dict map set type ' +
    'interface extends implements package namespace use require include').split(' '));
  const symObj = {};
  for (const [k, v] of symbols) {
    if (v.length && k.length >= 4 && v.length <= 8 && !COMMON.has(k.toLowerCase())) symObj[k] = v.join(' ');
  }
  fs.writeFileSync(path.join(OUT, 'symbols.json'), JSON.stringify({ schema: 'hub/v2-symbols', map: symObj }));
  // الملف القديم المتجمد بيتشال من البناء
  try { fs.unlinkSync(path.join(ROOT, 'data/search.json')); } catch (e) {}
  return titles.length;
}

if (process.argv[1] && process.argv[1].endsWith('build-search.mjs')) {
  console.log('بحث: ' + buildSearch() + ' عنصر');
}
