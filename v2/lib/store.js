// تخزين حالة المستخدم في المتصفح. مفاتيح جديدة تماما، مفيش أي كتابة على مفاتيح النسخة القديمة.
const K = {
  progress: 'hub_v2_progress',
  bm: 'hub_v2_bm',
  quiz: 'hub_v2_quiz',
  pos: 'hub_v2_pos',
  theme: 'hub_v2_theme',
  migrated: 'hub_v2_migrated'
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

export const store = {
  progress: () => read(K.progress, {}),
  isDone: id => !!read(K.progress, {})[id],
  setDone(id, on) {
    const p = read(K.progress, {});
    if (on) p[id] = { done: true, at: new Date().toISOString() };
    else delete p[id];
    write(K.progress, p);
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
  setQuiz(id, ok) {
    const q = read(K.quiz, {});
    q[id] = ok ? 1 : 0;
    write(K.quiz, q);
  },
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
