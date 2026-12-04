// بحث محلي في فهرس الدروس (بيتولد بسكربت من ملفات المحتوى)
let cache = null;

const norm = s => String(s || '')
  .toLowerCase()
  .replace(/[\u064B-\u0652\u0670]/g, '')
  .replace(/[أإآ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ')
  .trim();

export async function loadSearch() {
  if (cache) return cache;
  const res = await fetch('data/search.json', { cache: 'no-cache' });
  const data = await res.json();
  cache = (data.items || []).map(it => ({ ...it, nt: norm(it.t), na: norm(it.a), ns: norm(it.s), nx: norm(it.x) }));
  return cache;
}

export async function search(q, limit = 30) {
  const items = await loadSearch();
  const nq = norm(q);
  if (!nq) return [];
  const words = nq.split(' ').filter(Boolean);
  const out = [];
  for (const it of items) {
    let score = 0;
    if (it.nt === nq) score += 100;
    else if (it.nt.startsWith(nq)) score += 60;
    else if (it.nt.includes(nq)) score += 40;
    if (it.na && it.na.includes(nq)) score += 34;
    if (it.ns && it.ns.includes(nq)) score += 16;
    if (!score) {
      let hits = 0;
      for (const w of words) if (it.nx && it.nx.includes(w)) hits++;
      if (hits === words.length) score += 8;
    }
    if (score) out.push({ ...it, score });
  }
  out.sort((a, b) => b.score - a.score || a.t.localeCompare(b.t));
  return out.slice(0, limit);
}
