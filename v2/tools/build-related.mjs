// بناء دروس مرتبطة لكل درس: تشابه نصي حقيقي على العنوان + الملخص + الشرح + رموز الكود
// الناتج: data/related/<tech>.json  →  { "<lessonId>": [ "<id>", ... 4 ] }
import fs from 'node:fs';
import path from 'node:path';

const DATA = 'data';
const OUT = path.join(DATA, 'related');
const TECH_FILES = fs.readdirSync(DATA).filter(f => f.endsWith('.json') && !['index.json','path.json','terms.json','editorial.json','legacy-map.json'].includes(f));

const AR_STOP = new Set(('من في على عن إلى ان انه أنه هو هي هم ما لا لم لن قد كان كانت يكون تكون هذا هذه ذلك التي الذي اللي مع بين كل بعد قبل حتى أو ثم لكن بل إن أن إذا كما حيث عند لدي لدى وهو وهي وكذلك أيضا ايضا جدا فقط غير سوف ليس ليست هنا هناك ده دي دا إحنا احنا انت أنت انا أنا كده كذلك مثلا مثال').split(/\s+/));
const EN_STOP = new Set('the a an and or of to in on for with is are was were be been being it its this that these those you your we our they their he she his her not no do does did can could should would may might will just also more most such than then there here from as at by into about over under between each other some any all'.split(/\s+/));
const norm = s => String(s || '')
  .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه')
  .toLowerCase();
const tok = s => norm(s).split(/[^\p{L}\p{N}_$#]+/u).filter(w => w.length >= 3 && !AR_STOP.has(w) && !EN_STOP.has(w) && !/^\d+$/.test(w));

const lessons = [];
for (const f of TECH_FILES) {
  const mod = JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
  const tech = (mod.sections[0].lessons[0].id || mod.id + '/').split('/')[0];
  for (const sec of mod.sections) for (const l of sec.lessons) {
    const titleAr = (l.title && (l.title.ar || l.title.en)) || l.id;
    const titleEn = (l.title && l.title.en) || '';
    const text = [l.summary, l.why, l.theory && l.theory.slice(0, 900), l.usage, l.internals && l.internals.slice(0, 400),
      (l.summaryPoints || []).join(' '), (l.tags || []).join(' '), (l.mistakes || []).join(' '),
      (l.examples || []).map(e => e.code || '').join(' '), l.challenge ? (l.challenge.brief || '') + ' ' + (l.challenge.solution || '') : ''].filter(Boolean).join(' ');
    const titleTok = tok(titleAr + ' ' + titleEn);
    const bodyTok = tok(text + ' ' + sec.title);
    lessons.push({ id: l.id, tech, sec: sec.id || sec.title, titleAr, titleEn, titleTok, bodyTok, order: l.order });
  }
}

// tf-idf على مستوى الكوربس كله
const N = lessons.length;
const df = new Map();
const seen = new Map();
for (const l of lessons) {
  const set = new Set(l.bodyTok.concat(l.titleTok));
  seen.set(l.id, set);
  for (const t of set) df.set(t, (df.get(t) || 0) + 1);
}
const idf = t => Math.log(1 + N / (1 + (df.get(t) || 1)));
const vec = l => {
  const m = new Map();
  const add = (toks, mult) => { for (const t of toks) m.set(t, (m.get(t) || 0) + mult * idf(t)); };
  add(l.titleTok, 3.5);
  add(l.bodyTok, 1);
  let norm2 = 0; for (const v of m.values()) norm2 += v * v;
  const nrm = Math.sqrt(norm2) || 1;
  for (const [k, v] of m) m.set(k, v / nrm);
  return m;
};
const V = new Map(lessons.map(l => [l.id, vec(l)]));

// فهرس معكوس
const inv = new Map();
for (const l of lessons) for (const t of V.get(l.id).keys()) {
  if ((df.get(t) || 0) > 600) continue; // كلمات شائعة أوي مش هتفيد
  if (!inv.has(t)) inv.set(t, []);
  inv.get(t).push(l.id);
}
const score = new Map();
for (const l of lessons) {
  const acc = new Map();
  for (const [t, w] of V.get(l.id)) {
    const post = inv.get(t); if (!post || post.length > 600) continue;
    for (const other of post) {
      if (other === l.id) continue;
      acc.set(other, (acc.get(other) || 0) + w * V.get(other).get(t));
    }
  }
  score.set(l.id, acc);
}
const byId = new Map(lessons.map(l => [l.id, l]));
const byTech = new Map();
for (const l of lessons) { if (!byTech.has(l.tech)) byTech.set(l.tech, []); byTech.get(l.tech).push(l); }

const out = {};
let withAny = 0, withThree = 0, totalPairs = 0;
const perTech = {};
for (const l of lessons) {
  const acc = score.get(l.id);
  const ranked = [...acc.entries()]
    .map(([id, s]) => {
      const o = byId.get(id);
      let adj = s;
      if (o.tech === l.tech) adj *= 1.18;           // نفس التقنية أولى
      if (o.sec === l.sec) adj *= 1.06;             // نفس القسم
      return [id, adj];
    })
    .sort((a, b) => b[1] - a[1]);
  const picked = [];
  const seenTitles = new Set([l.titleAr]);
  const titleSet = new Set(l.titleTok);
  for (const [id, s] of ranked) {
    if (s <= 0.02) break;
    const o = byId.get(id);
    if (seenTitles.has(o.titleAr)) continue;         // منكررش نفس العنوان
    // لينك بين تقنيتين مختلفتين لازم يكون فيه كلمة مشتركة في العنوان نفسه (زي arrays أو middleware)
    if (o.tech !== l.tech && !o.titleTok.some(t => titleSet.has(t))) continue;
    seenTitles.add(o.titleAr);
    picked.push(id);
    if (picked.length >= 4) break;
  }
  // لو أقل من 3: كمّل بأقرب دروس في نفس القسم بعدين نفس التقنية
  if (picked.length < 3) {
    const sameSec = byTech.get(l.tech).filter(x => x.sec === l.sec && x.id !== l.id && !picked.includes(x.id));
    for (const x of sameSec) { if (picked.length >= 3) break; picked.push(x.id); }
  }
  if (picked.length < 3) {
    const near = byTech.get(l.tech).filter(x => x.id !== l.id && !picked.includes(x.id)).sort((a, b) => Math.abs((a.order || 0) - (l.order || 0)) - Math.abs((b.order || 0) - (l.order || 0)));
    for (const x of near) { if (picked.length >= 3) break; picked.push(x.id); }
  }
  out[l.id] = picked.map(id => [id, byId.get(id).titleAr]);
  if (picked.length) withAny++;
  if (picked.length >= 3) withThree++;
  totalPairs += picked.length;
  perTech[l.tech] = perTech[l.tech] || { n: 0, links: 0 };
  perTech[l.tech].n++; perTech[l.tech].links += picked.length;
}

fs.mkdirSync(OUT, { recursive: true });
for (const [tech, list] of byTech) {
  const obj = {};
  for (const l of list) obj[l.id] = out[l.id];
  fs.writeFileSync(path.join(OUT, tech + '.json'), JSON.stringify(obj));
}
console.log(JSON.stringify({ lessons: N, withAny, withThree, totalPairs, avg: +(totalPairs / N).toFixed(2), files: byTech.size, perTech }, null, 1));
