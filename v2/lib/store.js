// تخزين حالة المستخدم في المتصفح. مفاتيح جديدة تماما، مفيش أي كتابة على مفاتيح النسخة القديمة.
const K = {
  progress: 'hub_v2_progress',
  bm: 'hub_v2_bm',
  quiz: 'hub_v2_quiz',
  pos: 'hub_v2_pos',
  theme: 'hub_v2_theme',
  migrated: 'hub_v2_migrated',
  prefs: 'hub_v2_prefs',
  notes: 'hub_v2_notes',
  review: 'hub_v2_review',
  reports: 'hub_v2_reports',
  ask: 'hub_v2_ask'
};

const read = (key, def) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : def;
  } catch (e) {
    return def;
  }
};
const write = (key, val) => {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
};

const DAY = 86400000;

export const store = {
  // نسخة احتياطية كاملة لكل الحالة (تصدير/استيراد ملف JSON)
  // بلاغات الأخطاء: بتتسجل محلياً وبتطلع مع النسخة الاحتياطية
  reports() { return read(K.reports, {}); },
  // إجابة الموديل اللي المستخدم لصقها في الدرس (برومبت جاهز → يلصق الرد هنا)
  askOf(id) { return read(K.ask, {})?.[id] || null; },
  setAsk(id, text) {
    const all = { ...read(K.ask, {}) };
    const t = String(text || '').slice(0, 20000);
    if (!t.trim()) delete all[id];
    else all[id] = { t, at: new Date().toISOString() };
    try {
      localStorage.setItem(K.ask, JSON.stringify(all));
      return true;
    } catch {
      return false;
    }
  },
  addReport(id, note) {
    const all = read(K.reports, {});
    const list = all[id] || [];
    list.push({ note: String(note || '').slice(0, 600), at: new Date().toISOString() });
    all[id] = list;
    write(K.reports, all);
    return list.length;
  },
  reportsCount() { return Object.values(read(K.reports, {})).reduce((a, b) => a + b.length, 0); },
  exportAll() {
    const data = {};
    for (const k of Object.keys(K)) data[K[k]] = read(K[k], null);
    return { schema: 'hub/v2-backup', version: 1, at: new Date().toISOString(), data };
  },
  importAll(obj) {
    if (!obj || obj.schema !== 'hub/v2-backup' || !obj.data || typeof obj.data !== 'object') throw new Error('bad-backup');
    let n = 0;
    for (const k of Object.keys(K)) {
      const v = obj.data[K[k]];
      if (v === undefined || v === null) continue;
      write(K[k], v); n++;
    }
    return n;
  },
  progress: () => read(K.progress, {}),
  isDone: id => !!read(K.progress, {})[id],
  setDone(id, on) {
    const p = read(K.progress, {});
    if (on) p[id] = { done: true, at: new Date().toISOString() };
    else delete p[id];
    write(K.progress, p);
    if (on) store.scheduleReview(id); else store.dropReview(id);
    return on;
  },
  doneCount(prefix) {
    const p = read(K.progress, {});
    return Object.keys(p).filter(k => k.startsWith(prefix)).length;
  },
  bm: () => read(K.bm, {}),
  isBm: id => !!read(K.bm, {})[id],
  toggleBm(id) {
    const b = read(K.bm, {});
    if (b[id]) delete b[id]; else b[id] = Date.now();
    write(K.bm, b);
    return !!b[id];
  },
  quiz: () => read(K.quiz, {}),
  quizOf(id) {
    const all = read(K.quiz, {});
    const v = all[id];
    if (v === undefined) return {};
    if (typeof v === 'number') return { 0: v };
    return v && typeof v === 'object' ? v : {};
  },
  setQuizQ(id, qi, ok) {
    const all = read(K.quiz, {});
    const cur = store.quizOf(id);
    cur[qi] = ok ? 1 : 0;
    all[id] = cur;
    write(K.quiz, all);
    return cur;
  },
  scoreOf(id) {
    const q = store.quizOf(id);
    const keys = Object.keys(q);
    return { answered: keys.length, right: keys.filter(k => q[k] === 1).length };
  },
  notes: () => read(K.notes, {}),
  notesOf: id => read(K.notes, {})[id] || [],
  addNote(id, text, anchor) {
    const all = read(K.notes, {});
    const list = all[id] || [];
    list.unshift({ text: String(text || '').trim(), anchor: String(anchor || '').trim(), at: new Date().toISOString() });
    all[id] = list;
    write(K.notes, all);
    return list;
  },
  delNote(id, idx) {
    const all = read(K.notes, {});
    const list = all[id] || [];
    list.splice(idx, 1);
    if (list.length) all[id] = list; else delete all[id];
    write(K.notes, all);
  },
  noteCount(prefix) {
    const all = read(K.notes, {});
    return Object.keys(all).filter(k => k.startsWith(prefix)).reduce((a, k) => a + all[k].length, 0);
  },
  review: () => read(K.review, {}),
  reviewOf(id) {
    const r = read(K.review, {})[id];
    return r || null;
  },
  scheduleReview(id) {
    const r = read(K.review, {});
    if (r[id]) return r[id];
    const due = Date.now() + 3 * DAY;
    r[id] = { stage: 0, due, setAt: Date.now() };
    write(K.review, r);
    return r[id];
  },
  dropReview(id) {
    const r = read(K.review, {});
    if (r[id]) { delete r[id]; write(K.review, r); }
  },
  advanceReview(id) {
    const r = read(K.review, {});
    const cur = r[id] || { stage: 0, due: Date.now() };
    const next = cur.stage + 1;
    if (next >= 3) { delete r[id]; write(K.review, r); return null; }
    const gap = next === 1 ? 7 : 30;
    r[id] = { stage: next, due: Date.now() + gap * DAY, setAt: cur.setAt || Date.now() };
    write(K.review, r);
    return r[id];
  },
  due(prefix) {
    const r = read(K.review, {});
    const now = Date.now();
    return Object.keys(r)
      .filter(k => (!prefix || k.startsWith(prefix)) && r[k].due <= now)
      .sort((a, b) => r[a].due - r[b].due);
  },
  dueCount(prefix) { return store.due(prefix).length; },
  prefs: () => read(K.prefs, {}),
  setPrefs(p) { write(K.prefs, p); },
  pos: () => read(K.pos, {}),
  setPos(moduleId, lessonId) {
    const p = read(K.pos, {});
    p[moduleId] = lessonId;
    write(K.pos, p);
  },
  theme: () => read(K.theme, null),
  setTheme(t) { write(K.theme, t); },
  migrated: () => read(K.migrated, false),
  setMigrated() { write(K.migrated, true); }
};
