// بحث محلي: فهرس عنوان صغير + فهرس رموز بيتحمّلوا أول حاجة، ونص الشرح والكود مقسّم لكل تقنية
// وبيتحمّل عند الطلب (تقنية ورا تقنية) عشان أول نتيجة تطلع بسرعة.
let T = null, SYM = null, IDX = null;
const TECH = new Map();

const norm = s => String(s || '')
  .toLowerCase()
  .replace(/[\u064B-\u0652\u0670]/g, '')
  .replace(/[أإآ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ')
  .trim();

const getJSON = async u => (await fetch(u, { cache: 'no-cache' })).json();

export async function loadTitles() {
  if (T) return T;
  const d = await getJSON('data/search/titles.json');
  T = (d.items || []).map(it => ({ ...it, nt: norm(it.t), na: norm(it.a), ns: norm(it.s) }));
  return T;
}
export async function loadSymbols() {
  if (SYM) return SYM;
  try { SYM = (await getJSON('data/search/symbols.json')).map || {}; } catch (e) { SYM = {}; }
  return SYM;
}
export async function loadIndex() {
  if (IDX) return IDX;
  try { IDX = await getJSON('data/search/index.json'); } catch (e) { IDX = { techs: [] }; }
  return IDX;
}
export async function loadTech(id) {
  if (TECH.has(id)) return TECH.get(id);
  let items = [];
  try {
    const d = await getJSON('data/search/' + id + '.json');
    items = (d.items || []).map(it => ({ ...it, nk: it.k || '' }));
  } catch (e) { items = []; }
  TECH.set(id, items);
  return items;
}

export const looksLikeSymbol = q => /^[A-Za-z_$][\w$.:#]*$/.test(q) &&
  (/[_$]/.test(q) || /[a-z][A-Z]/.test(q) || /^[A-Z0-9_]+$/.test(q) || /^[a-z]+\.[a-z]+$/.test(q));

function titleScore(it, nq, words) {
  let sc = 0;
  if (it.nt === nq) sc += 100;
  else if (it.nt.startsWith(nq)) sc += 60;
  else if (it.nt.includes(nq)) sc += 40;
  if (it.na && it.na.includes(nq)) sc += 34;
  if (it.ns && it.ns.includes(nq)) sc += 16;
  if (!sc) { let hits = 0; for (const w of words) if (it.nt.includes(w)) hits++; if (hits === words.length) sc += 20; }
  return sc;
}

function snippetAround(text, q) {
  if (!text) return '';
  const i = text.toLowerCase().indexOf(String(q).toLowerCase());
  if (i < 0) return '';
  const from = Math.max(0, i - 70), to = Math.min(text.length, i + String(q).length + 90);
  return (from ? '…' : '') + text.slice(from, to) + (to < text.length ? '…' : '');
}

// نتيجة سريعة من العناوين + الرموز، من غير تحميل نص أي تقنية
export async function quickSearch(q, limit = 30) {
  const [titles, symbols] = await Promise.all([loadTitles(), loadSymbols()]);
  const nq = norm(q), raw = String(q).trim(), words = nq.split(' ').filter(Boolean);
  const byId = new Map(titles.map(t => [t.id, t]));
  const out = [];
  const symMode = looksLikeSymbol(raw);
  const pushSym = (key, score) => {
    for (const id of String(symbols[key]).split(' ')) {
      const it = byId.get(id);
      if (it && !out.some(o => o.id === id)) out.push({ ...it, score, src: 'code', anchor: 'examples' });
    }
  };
  if (symMode && symbols[raw]) pushSym(raw, 300);
  if (symMode) {
    const lower = Object.keys(symbols).find(k => k.toLowerCase() === raw.toLowerCase());
    if (lower && lower !== raw) pushSym(lower, 220);
  }
  for (const it of titles) {
    const sc = titleScore(it, nq, words);
    if (!sc || out.some(o => o.id === it.id)) continue;
    out.push({ ...it, score: sc, src: 'title', anchor: '' });
  }
  out.sort((a, b) => b.score - a.score || a.t.localeCompare(b.t));
  return out.slice(0, limit);
}

// بحث كامل على التقنيات اللي اتحمّلت (أو المحددة)
export async function search(q, limit = 30, techIds = null) {
  const nq = norm(q), raw = String(q).trim(), words = nq.split(' ').filter(Boolean);
  const ids = techIds || [...TECH.keys()];
  const base = await quickSearch(q, 400);
  const byId = new Map(base.map(x => [x.id, x]));
  const titles = await loadTitles();
  const symMode = looksLikeSymbol(raw);
  const isUpper = /^[A-Z0-9_]{2,}$/.test(raw);
  const esc = raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const reTok = new RegExp('(^|[^A-Za-z0-9_$])' + esc + '([^A-Za-z0-9_$]|$)', 'i');
  const reExact = new RegExp('(^|[^A-Za-z0-9_$])' + esc + '([^A-Za-z0-9_$]|$)');
  const reCall = new RegExp('(^|[^A-Za-z0-9_$])' + esc + '\\s*\\(', 'i');
  const reSql = /(^|\s)select\b[\s\S]{0,200}?\bfrom\b/i;
  for (const techId of ids) {
    for (const it of TECH.get(techId) || []) {
      let sc = 0, src = '', anchor = '';
      if (it.nk && reTok.test(it.nk)) {
        // مطابقة الرمز جوّه الكود: عدد التكرار + مطابقة الحالة بالظبط + إنه بيتنادى كدالة
        const occ = (it.nk.match(new RegExp(esc, 'gi')) || []).length;
        sc += 80 + Math.min(occ, 3) * 15;
        if (reExact.test(it.k || '')) sc += 40;
        if (reCall.test(it.k || '')) sc += 30;
        if (isUpper && reSql.test(it.k || '')) sc += 120;
        src = 'code'; anchor = 'examples';
      }
      if (!sc && it.x && words.every(w => it.x.includes(w))) { sc += 8; src = 'body'; anchor = 'theory'; }
      if (!sc) continue;
      let rec = byId.get(it.id);
      if (rec) {
        if (rec.src === 'title' && isUpper && rec.t !== raw) rec.score = 0; // SELECT مش Select
        rec.score += sc;
        if (rec.src === 'title' || !rec.src) { rec.src = src; rec.anchor = anchor; }
      }
      else {
        const meta = titles.find(t => t.id === it.id);
        if (!meta) continue;
        rec = { ...meta, score: sc, src, anchor };
        byId.set(it.id, rec);
      }
      rec.snip = snippetAround(src === 'code' ? it.k : it.x, raw);
    }
  }
  const out = [...byId.values()];
  out.sort((a, b) => b.score - a.score || a.t.localeCompare(b.t));
  return out.slice(0, limit);
}
