import { store } from './lib/store.js';
import { highlight, copyButton, arWrap, isoRuns } from './lib/code.js';
import { search, quickSearch, loadIndex, loadTech } from './lib/search.js';
import { emptyArt, sectionArt, conceptOf } from './lib/art.js';
import { lessonArt, heroArt, buildArtPlan } from './lib/scene.js';

const $ = s => document.querySelector(s);
const view = () => $('#view');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// كود داخل الشرح: الرمز القصير يفضل جوه السطر بـLTR معزول، وأي كود فيه مسافات أو أقواس ينزل في سطر لوحده
const ic = raw => {
  const t = String(raw == null ? '' : raw).trim();
  const simple = t.length > 0 && t.length <= 48 && !/[{}]/.test(t);
  const body = arWrap(t); // النص واصل مُهرَّب من fmt/list، فمفيش تهرير تاني هنا
  return simple
    ? '<code dir="ltr">' + body + '</code>'
    : '<code class="blk" dir="ltr">' + body + '</code>';
};
const ICO = {
  moon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8Z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.2v2.2M12 19.6v2.2M2.2 12h2.2M19.6 12h2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M19.1 4.9l-1.6 1.6M6.5 17.5l-1.6 1.6"/></svg>'
};

let INDEX = null;
const MODS = new Map();
const LIDX = new Map();
let ART_PLAN = new Map();
const RELATED = new Map(); // tech → { lessonId: [[id, title], ...] }
async function loadRelated(tech) {
  if (RELATED.has(tech)) return RELATED.get(tech);
  try { RELATED.set(tech, await (await fetch('data/related/' + tech + '.json', { cache: 'no-cache' })).json()); }
  catch (e) { RELATED.set(tech, {}); }
  return RELATED.get(tech);
}
let EDITORIAL = { reviewed: {} };
const isEditorial = id => !!(EDITORIAL.reviewed && EDITORIAL.reviewed[id]);
let curLesson = null;
let PATH = null;
let pendingQuery = '';

/* ---------- إعدادات القراءة ---------- */
const PREF_DEF = { code: 13, text: 16.5, lh: 1.95 };
const PREF_LIM = { code: [11, 20], text: [14, 22], lh: [1.6, 2.3] };
function applyPrefs() {
  const p = { ...PREF_DEF, ...store.prefs() };
  const r = document.documentElement.style;
  r.setProperty('--code-fs', p.code + 'px');
  r.setProperty('--text-fs', p.text + 'px');
  r.setProperty('--lh', String(p.lh));
}
function bumpPref(k, d) {
  const p = { ...PREF_DEF, ...store.prefs() };
  const [lo, hi] = PREF_LIM[k];
  p[k] = Math.min(hi, Math.max(lo, +(p[k] + d).toFixed(2)));
  store.setPrefs(p);
  applyPrefs();
  toast(k === 'code' ? 'حجم الكود: ' + p.code + 'px' : k === 'text' ? 'حجم الشرح: ' + p.text + 'px' : 'تباعد الأسطر: ' + p.lh);
}
function resetPrefs() {
  store.setPrefs({ ...PREF_DEF });
  applyPrefs();
  toast('رجعنا للإعدادات الافتراضية');
}

/* ---------- boot ---------- */
async function boot() {
  applyTheme();
  applyPrefs();
  try {
    INDEX = await (await fetch('data/index.json', { cache: 'no-cache' })).json();
  } catch (e) {
    view().innerHTML = '<div class="card">تعذر تحميل الفهرس. جرّب تحديث الصفحة.</div>';
    return;
  }
  try { EDITORIAL = await (await fetch('data/editorial.json', { cache: 'no-cache' })).json(); } catch (e) { EDITORIAL = { reviewed: {} }; }
  renderNav();
  bind();
  window.addEventListener('hashchange', route);
  // مفيش تحميل مسبق: كل تقنية بتتحمّل لما تتفتح، والعدادات بتيجي من data/index.json
  route();
  registerSW();
}

/* ---------- service worker ---------- */
function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('sw.js').then(reg => {
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      if (!nw) return;
      nw.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) {
          toastAction('نسخة جديدة جاهزة', 'حدّث', () => location.reload());
        }
      });
    });
  }).catch(() => {});
}

function bind() {
  $('#themeBtn').addEventListener('click', () => {
    const cur = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = cur;
    store.setTheme(cur);
    $('#themeBtn').innerHTML = cur === 'dark' ? ICO.moon : ICO.sun;
  });
  const q = $('#q');
  let t;
  q.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      const v = q.value.trim();
      if (v.length > 1) location.hash = '#/search/' + encodeURIComponent(v);
      else if (location.hash.startsWith('#/search')) location.hash = '#/';
    }, 260);
  });
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing) { e.preventDefault(); q.focus(); }
    if (e.key === 'Escape' && document.activeElement === q) { q.value = ''; q.blur(); }
    if (!typing && location.hash.startsWith('#/l/') && curLesson) {
      if (e.key === 'ArrowLeft' && curLesson.next) location.hash = '#/l/' + curLesson.next.id;
      if (e.key === 'ArrowRight' && curLesson.prev) location.hash = '#/l/' + curLesson.prev.id;
    }
  });
  $('#navToggle').addEventListener('click', () => {
    const open = $('#side').classList.toggle('open');
    $('#navToggle').setAttribute('aria-expanded', String(open));
  });
  view().addEventListener('click', e => {
    if (e.target.closest('.nav-link')) $('#side').classList.remove('open');
    const sc = e.target.closest('.scene');
    if (sc) reactScene(sc);
  });
  view().addEventListener('keydown', e => {
    const sc = e.target.closest && e.target.closest('.scene');
    if (sc && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); reactScene(sc); }
  });
  wireSelection();
}

function applyTheme() {
  const saved = store.theme();
  const sys = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  const th = saved || sys;
  document.documentElement.dataset.theme = th;
  const b = $('#themeBtn');
  if (b) b.innerHTML = th === 'dark' ? ICO.moon : ICO.sun;
}

/* ---------- data ---------- */
async function loadModule(id) {
  if (MODS.has(id)) return MODS.get(id);
  const meta = (INDEX.roadmaps || []).find(r => r.id === id);
  if (!meta || !meta.file) return null;
  const [mod] = await Promise.all([
    fetch(meta.file, { cache: 'no-cache' }).then(r => r.json()),
    loadRelated(id)
  ]);
  MODS.set(id, mod);
  const flat = [];
  for (const s of mod.sections) for (const l of s.lessons) flat.push({ lesson: l, section: s, mod });
  flat.forEach((x, i) => {
    x.prev = flat[i - 1] || null;
    x.next = flat[i + 1] || null;
    LIDX.set(x.lesson.id, x);
  });
  ensureArt(mod);
  return mod;
}

// رسم الدروس بيتحسب لكل موديول لحظة تحميله بدل ما يتحسب لكل الدروس مرة واحدة.
function ensureArt(mod) {
  const items = mod.sections.flatMap(s => s.lessons.map(l => ({ id: l.id, concept: conceptOf(l) })));
  const { plan } = buildArtPlan(items);
  for (const [k, v] of plan) ART_PLAN.set(k, v);
}

async function loadPath() {
  if (PATH) return PATH;
  try { PATH = await (await fetch('data/path.json', { cache: 'no-cache' })).json(); }
  catch (e) { PATH = { paths: {} }; }
  return PATH;
}

const writtenCount = mod => mod.sections.reduce((a, s) => a + s.lessons.filter(l => l.status !== 'stub').length, 0);
const totalLessons = mod => mod.sections.reduce((a, s) => a + s.lessons.length, 0);
const pct = (done, total) => total ? Math.round((done / total) * 100) : 0;

/* ---------- nav ---------- */
function renderNav() {
  const cur = (location.hash.match(/^#\/t\/([^/]+)/) || [])[1] || '';
  const nav = $('#nav');
  nav.innerHTML = (INDEX.roadmaps || []).map(r => {
    const mod = MODS.get(r.id);
    const total = mod ? totalLessons(mod) : r.counts.lessons;
    const done = store.doneCount(r.id + '/');
    return `<a class="nav-item nav-link ${cur === r.id ? 'act' : ''} ${r.ready ? '' : 'soon'}" href="${r.ready ? '#/t/' + r.id : '#/t/' + r.id}">
      <span class="ico">${esc(r.icon)}</span>
      <span class="nm">${esc(r.name.en)}</span>
      <span class="pc">${r.ready ? done + '/' + total : 'قريبًا'}</span>
    </a>`;
  }).join('');
  const ready = (INDEX.roadmaps || []).filter(r => r.ready).length;
  $('#sideCount').textContent = ready + ' من ' + INDEX.roadmaps.length + ' جاهزة';
  const due = store.dueCount();
  const badge = $('#dueBadge');
  if (badge) {
    badge.textContent = due ? String(due) : '';
    badge.hidden = !due;
  }
}

/* ---------- router ---------- */
function route() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [h, anchor] = raw.split('#');
  pendingAnchor = anchor ? decodeURIComponent(anchor) : '';
  const [pathPart, qs] = h.split('?');
  const parts = pathPart.split('/');
  curLesson = null;
  pendingQuery = qs ? (new URLSearchParams(qs).get('q') || '') : '';
  if (!h) return renderHome();
  if (parts[0] === 't') return renderTech(parts[1], parts[2] === 'path');
  if (parts[0] === 'l') return renderLesson(pathPart.slice(2));
  if (parts[0] === 'search') return renderSearch(decodeURIComponent(parts.slice(1).join('/')));
  if (parts[0] === 'me') return renderMe();
  if (parts[0] === 'notes') return renderNotes(parts[1] || '');
  if (parts[0] === 'bm') return renderBm();
  if (parts[0] === 'review') return renderReview(parts[1] || '');
  if (parts[0] === 'weak') return renderWeak(parts[1] || '');
  renderHome();
}

let pendingAnchor = '';
let sceneIO = null;
if ('IntersectionObserver' in window) {
  sceneIO = new IntersectionObserver(es => {
    es.forEach(e => e.target.classList.toggle('paused', !e.isIntersecting));
  }, { rootMargin: '150px' });
}
function watchScenes() {
  document.querySelectorAll('.scene').forEach(el => {
    if (sceneIO) sceneIO.observe(el);
    else el.classList.add('paused');
  });
}
document.addEventListener('visibilitychange', () => {
  document.documentElement.classList.toggle('tab-hidden', document.hidden);
});

function done(then) {
  renderNav();
  watchScenes();
  then && then();
  view().focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
  if (pendingAnchor) {
    const el = document.getElementById(pendingAnchor);
    if (el) { el.scrollIntoView({ block: 'start' }); pendingAnchor = ''; }
  }
}

/* ---------- home ---------- */
function renderHome() {
  const ready = (INDEX.roadmaps || []).filter(r => r.ready);
  const totalAll = (INDEX.roadmaps || []).reduce((a, r) => a + r.counts.lessons, 0);
  let doneAll = 0, totalReady = 0;
  for (const r of ready) {
    const mod = MODS.get(r.id);
    const t = mod ? totalLessons(mod) : r.counts.lessons;
    totalReady += t;
    doneAll += store.doneCount(r.id + '/');
  }
  const p = pct(doneAll, totalReady);
  const due = store.dueCount();
  const notes = store.noteCount('');
  const bm = Object.keys(store.bm()).length;
  view().innerHTML = `
    <section class="hero">
      ${ring(p, 96)}
      <div class="heroArt" aria-hidden="true">${heroArt()}</div>
      <div>
        <h1>كل التوثيق الرسمي، بشرح عربي أصلي</h1>
        <p class="muted">الهيكل من فهرس الدوكس الرسمي نفسه، والشرح مكتوب عندنا من الصفر. التقدم والملاحظات بيتحفظوا في المتصفح.</p>
        <div>
          <span class="stat"><b>${doneAll}</b> درس خلصته</span>
          <span class="stat"><b>${totalAll}</b> درس مخطط</span>
          <span class="stat"><b>${ready.length}</b> تقنية جاهزة</span>
        </div>
        <div class="quick">
          <a class="qcard" href="#/review"><b>${due}</b><span>درس مستحق للمراجعة</span></a>
          <a class="qcard" href="#/notes"><b>${notes}</b><span>ملاحظة مكتوبة</span></a>
          <a class="qcard" href="#/bm"><b>${bm}</b><span>درس في المفضلة</span></a>
        </div>
      </div>
    </section>
    <h2>التقنيات</h2>
    <div class="grid">
      ${(INDEX.roadmaps || []).map(r => {
        const mod = MODS.get(r.id);
        const total = mod ? totalLessons(mod) : r.counts.lessons;
        const d = store.doneCount(r.id + '/');
        return `<a class="r-card" href="#/t/${r.id}">
          <div class="hd"><span class="ico">${esc(r.icon)}</span><b>${esc(r.name.en)}</b>
            ${r.ready ? '' : '<span class="badge stub">قيد الإعداد</span>'}</div>
          <small class="muted">${r.counts.sections} قسم · ${total} درس${r.ready ? ' · ' + (mod ? writtenCount(mod) : (r.counts.written || 0)) + ' مكتوب' : ''}</small>
          <div class="bar"><i style="width:${pct(d, total)}%"></i></div>
          <small class="muted">${d} خلصت</small>
        </a>`;
      }).join('')}
    </div>`;
  done();
}

function ring(p, size = 96) {
  const r = size / 2 - 7, c = 2 * Math.PI * r;
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="نسبة الإنجاز ${p}%">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--bd)" stroke-width="7"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--ac)" stroke-width="7"
      stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c - (c * p) / 100}"
      transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="52%" text-anchor="middle" fill="var(--tx)" font-size="${size / 4.2}" font-weight="700">${p}%</text>
  </svg>`;
}

/* ---------- tech ---------- */
async function renderTech(id, pathMode) {
  const meta = (INDEX.roadmaps || []).find(r => r.id === id);
  if (!meta) return renderHome();
  const mod = await loadModule(id);
  if (!mod) {
    view().innerHTML = `<div class="card">
      <h1>${esc(meta.name.en)}</h1>
      <p class="muted">المحتوى لسه بيتكتب. الخطة: ${meta.counts.sections} قسم و${meta.counts.lessons} درس على ترتيب فهرس الدوكس الرسمي.</p>
      <a class="btn" href="#/">رجوع للرئيسية</a></div>`;
    return done();
  }
  const total = totalLessons(mod);
  const d = store.doneCount(id + '/');
  const written = writtenCount(mod);
  const pj = await loadPath();
  const order = (pj.paths || {})[id] || [];
  const tailIds = pathMode ? ((pj.tail || {})[id] || []) : [];
  const tailSet = new Set(tailIds);
  const tailLessons = tailIds.map(tid => (LIDX.get(tid) || {}).lesson).filter(Boolean);
  const byId = new Map(mod.sections.map(s => [s.id, s]));
  const orderedBase = pathMode && order.length
    ? [...order.map(sid => byId.get(sid)).filter(Boolean), ...mod.sections.filter(s => !order.includes(s.id))]
    : mod.sections;
  const ordered = tailSet.size
    ? orderedBase.map(s => ({ ...s, lessons: s.lessons.filter(l => !tailSet.has(l.id)) })).filter(s => s.lessons.length)
    : orderedBase;
  const sortedLessons = s2 => [...s2.lessons].sort((a, b) => (a.level || 1) - (b.level || 1) || a.order - b.order);
  const flatPath = [...ordered.flatMap(sortedLessons), ...tailLessons];
  const pathDone = flatPath.filter(l => store.isDone(l.id)).length;
  const pathNext = flatPath.find(l => !store.isDone(l.id)) || null;
  const dueHere = store.dueCount(id + '/');
  const notesHere = store.noteCount(id + '/');

  const sectionHtml = (s, i) => {
    const dn = s.lessons.filter(l => store.isDone(l.id)).length;
    const lessons = pathMode ? [...s.lessons].sort((a, b) => (a.level || 1) - (b.level || 1) || a.order - b.order) : s.lessons;
    return `<details class="sec" open>
      <summary>${pathMode ? `<span class="step">${i + 1}</span>` : ''}<span class="secart">${sectionArt(id, s.id, conceptOf(s.lessons[0] || {}))}</span><span dir="ltr">${esc(s.title.en)}</span>${s.title.ar ? `<span class="muted small">${esc(s.title.ar)}</span>` : ''}
        <span class="cnt">${dn}/${s.lessons.length}</span></summary>
      ${lessons.map((l, li) => `<a class="lrow${pathMode && store.isDone(l.id) ? ' pdone' : ''}${pathMode && pathNext && l.id === pathNext.id ? ' pnext' : ''}" href="#/l/${l.id}">
        <span class="n">${pathMode ? li + 1 : l.order}</span>
        <span class="t" dir="ltr">${esc(l.title.en)}</span>
        ${store.notesOf(l.id).length ? `<span class="badge note-b">${store.notesOf(l.id).length} ملاحظة</span>` : ''}
        ${l.status === 'stub' ? '<span class="badge stub">قيد الكتابة</span>' : (store.isDone(l.id) ? '<span class="badge ok">خلصته</span>' : (pathMode && pathNext && l.id === pathNext.id ? '<span class="badge ac">التالي</span>' : ''))}
        ${l.level ? `<span class="badge">L${l.level}</span>` : ''}
      </a>`).join('')}
    </details>`;
  };

  view().innerHTML = `
    <div class="card" style="margin-bottom:16px">
      <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
        ${ring(pct(d, total), 76)}
        <div style="flex:1;min-width:220px">
          <h1 style="margin:0">${esc(mod.name.en)} <span class="badge">${esc(mod.version)}</span></h1>
          <p class="muted" style="margin:4px 0">${esc(mod.tagline ? mod.tagline.ar : '')}</p>
          <div class="small muted">${mod.sections.length} قسم · ${total} درس · ${written} مكتوب · ${d} خلصت</div>
          <div class="small" style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">
            <a class="badge" href="#/review/${id}">${dueHere} مستحق للمراجعة</a>
            <a class="badge" href="#/notes/${id}">${notesHere} ملاحظة</a>
            <a class="badge" href="#/weak/${id}">نقاط الضعف</a>
          </div>
        </div>
        <a class="btn" href="${esc(mod.source.index)}" target="_blank" rel="noopener">التوثيق الرسمي</a>
      </div>
      <div class="switch" role="group" aria-label="طريقة العرض">
        <a class="sw ${pathMode ? '' : 'act'}" href="#/t/${id}">ترتيب الدوكس</a>
        <a class="sw ${pathMode ? 'act' : ''}" href="#/t/${id}/path">مسار التعلّم</a>
      </div>
      ${pathMode ? `<div class="pathprog">
        <div class="pphd"><b>${pathDone} من ${flatPath.length} درس خلصتهم في المسار</b><span>${Math.round(pathDone / flatPath.length * 100)}%</span></div>
        <div class="bar"><i style="width:${Math.round(pathDone / flatPath.length * 100)}%"></i></div>
        ${pathNext
          ? `<a class="btn primary ppnext" href="#/l/${pathNext.id}"><b>كمّل من هنا</b><span dir="ltr">${esc(pathNext.title.en)}</span></a>`
          : `<div class="ppdone">خلصت المسار كله ✓</div>`}
      </div>
      <p class="muted small" style="margin:8px 0 0">المسار المقترح للمبتدئ مبني على مستوى الدروس المسجّل: الأقسام الأسهل الأول، وأقسام المراجع (FAQ والملاحق) في الآخر، وجوه كل قسم الدروس مرتبة من الأسهل. ده عرض بس، ترتيب الدوكس الأصلي زي ما هو.</p>` : ''}
    </div>
    ${ordered.map(sectionHtml).join('')}
    ${tailLessons.length ? `<details class="sec" open>
      <summary><span class="secart">📎</span><span dir="ltr">Reference &amp; meta</span><span class="muted small">مراجع وصفحات ميتا</span>
        <span class="cnt">${tailLessons.filter(l => store.isDone(l.id)).length}/${tailLessons.length}</span></summary>
      ${tailLessons.map((l, li) => `<a class="lrow${store.isDone(l.id) ? ' pdone' : ''}" href="#/l/${l.id}">
        <span class="n">${li + 1}</span>
        <span class="t" dir="ltr">${esc(l.title.en)}</span>
        ${store.isDone(l.id) ? '<span class="badge ok">خلصته</span>' : ''}
        ${l.level ? `<span class="badge">L${l.level}</span>` : ''}
      </a>`).join('')}
    </details>` : ''}`;
  done();
}

/* ---------- lesson ---------- */
async function renderLesson(fullId) {
  const modId = fullId.split('/')[0];
  const mod = await loadModule(modId);
  if (!mod || !LIDX.has(fullId)) {
    view().innerHTML = '<div class="card">الدرس مش موجود. <a class="btn" href="#/">رجوع</a></div>';
    return done();
  }
  const item = LIDX.get(fullId);
  const l = item.lesson;
  curLesson = item;
  store.setPos(modId, l.id);
  const isDone = store.isDone(l.id);
  const isBm = store.isBm(l.id);
  const score = store.scoreOf(l.id);
  const rv = store.reviewOf(l.id);

  const toc = mod.sections.map(s => `<details ${s.id === item.section.id ? 'open' : ''}>
      <summary><span dir="ltr">${esc(s.title.en)}</span></summary>
      ${s.lessons.map(x => `<a href="#/l/${x.id}" class="${x.id === l.id ? 'cur' : ''}"><span dir="ltr">${esc(x.title.en)}</span></a>`).join('')}
    </details>`).join('');

  const meta = `<div class="lmeta">
      ${l.level ? `<span class="badge">مستوى ${l.level}</span>` : ''}
      <span class="badge">${esc(l.version)}</span>
      <span class="badge ${l.status === 'stub' ? 'stub' : l.status === 'draft' ? 'draft' : 'ok'}">${statusAr(l.status)}</span>
      ${isEditorial(l.id)
        ? '<span class="badge ok" title="حد قرأ الشرح ده ومراجعه">مراجَع تحريرياً</span>'
        : '<span class="badge warn2" title="الشرح مكتوب آلياً والأمثلة اتنفذت، بس مفيش حد قرأه للمراجعة">مش مراجَع تحريرياً</span>'}
      ${l.minutes ? `<span class="badge">${l.minutes} دقايق</span>` : ''}
      ${l.ran ? `<span class="badge ok">الأمثلة متشغّلة على ${esc(l.ran.runtime || ('PHP ' + l.ran.php))}</span>` : ''}
      <a class="badge" href="${esc(l.source.url)}" target="_blank" rel="noopener">المصدر الرسمي ↗</a>
    </div>
    <div class="prefs" role="group" aria-label="إعدادات القراءة">
      <span class="pfg"><span class="pl">الكود</span>
        <button class="pf" data-pf="code" data-d="-1" aria-label="تصغير الكود">A−</button>
        <button class="pf" data-pf="code" data-d="1" aria-label="تكبير الكود">A+</button></span>
      <span class="pfg"><span class="pl">الشرح</span>
        <button class="pf" data-pf="text" data-d="-1" aria-label="تصغير الشرح">A−</button>
        <button class="pf" data-pf="text" data-d="1" aria-label="تكبير الشرح">A+</button></span>
      <span class="pfg"><span class="pl">تباعد</span>
        <button class="pf" data-pf="lh" data-d="-0.1" aria-label="تقليل التباعد">−</button>
        <button class="pf" data-pf="lh" data-d="0.1" aria-label="زيادة التباعد">+</button>
        <button class="pf reset" id="prefReset" aria-label="إرجاع الافتراضي">↺</button></span>
    </div>`;

  let body;
  if (l.status === 'stub') {
    body = `<div class="note warn">الدرس ده لسه بيتكتب. مكانه محجوز في الشجرة بنفس ترتيب الدوكس الرسمي، والمصدر الرسمي متاح من الزرار فوق.</div>`;
  } else {
    body = lessonBody(l);
  }

  view().innerHTML = `
    <div class="lgrid">
      <aside class="toc" aria-label="فهرس الدروس">${toc}</aside>
      <article>
        <div class="small muted"><a href="#/t/${modId}">${esc(mod.name.en)}</a> · <span dir="ltr">${esc(item.section.title.en)}</span></div>
        <h1>${esc(l.title.ar || l.title.en)}</h1>
        <div class="small muted" style="direction:ltr;text-align:right">${esc(l.title.en)}</div>
        <div class="lart">${lessonArt(l, { tech: modId, section: item.section.id, plan: ART_PLAN.get(l.id) })}</div>
        ${meta}
        <div class="lbody">${body}</div>
        ${notesPanel(l.id)}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:26px 0 10px">
          <button class="btn ${isDone ? 'done' : 'primary'}" id="markDone">${isDone ? '✓ خلصته' : 'علّم كمنجز'}</button>
          <button class="btn" id="reportBtn">بلّغ عن خطأ${(store.reports()[l.id] || []).length ? ' (' + (store.reports()[l.id] || []).length + ')' : ''}</button>
          <button class="btn ${isBm ? 'done' : ''}" id="markBm">${isBm ? '★ في المفضلة' : '☆ حفظ'}</button>
          <button class="btn" id="addNoteBtn">✎ ملاحظة</button>
          ${rv ? `<span class="badge">المراجعة الجاية: ${fmtDate(rv.due)}</span>` : ''}
        </div>
        <nav class="lnav">
          ${item.prev ? `<a class="btn" href="#/l/${item.prev.lesson.id}">→ <span dir="ltr">${esc(item.prev.lesson.title.en)}</span></a>` : '<span></span>'}
          ${item.next ? `<a class="btn" href="#/l/${item.next.lesson.id}"><span dir="ltr">${esc(item.next.lesson.title.en)}</span> ←</a>` : '<span></span>'}
        </nav>
      </article>
    </div>`;

  document.querySelectorAll('[data-pf]').forEach(b => b.addEventListener('click', () => bumpPref(b.dataset.pf, +b.dataset.d)));
  $('#prefReset').addEventListener('click', resetPrefs);

  const reportBtn = $('#reportBtn');
  if (reportBtn) reportBtn.addEventListener('click', () => {
    const old = document.getElementById('reportBox');
    if (old) { old.remove(); return; }
    const box = document.createElement('div');
    box.id = 'reportBox';
    box.className = 'card reportbox';
    box.innerHTML = `<p class="small muted" style="margin-top:0">اكتب اللي لقيت فيه غلط، كود، شرح، ترجمة. البلاغ بيتسجل عندك في المتصفح وبيطلع مع النسخة الاحتياطية.</p>
      <textarea id="reportText" rows="3" placeholder="مثال: المثال التاني مش بيطبع الناتج المكتوب"></textarea>
      <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
        <button class="btn primary" id="reportSend">سجّل البلاغ</button>
        <button class="btn" id="reportCancel">إلغاء</button>
      </div>`;
    $('#markDone').parentElement.insertAdjacentElement('afterend', box);
    $('#reportCancel').addEventListener('click', () => box.remove());
    $('#reportSend').addEventListener('click', () => {
      const t = $('#reportText').value.trim();
      if (!t) { toast('اكتب وصف المشكلة الأول'); return; }
      const n = store.addReport(l.id, t);
      box.remove();
      reportBtn.textContent = 'بلّغ عن خطأ (' + n + ')';
      toast('تم تسجيل البلاغ');
    });
  });

  $('#markDone').addEventListener('click', e => {
    const on = !store.isDone(l.id);
    store.setDone(l.id, on);
    e.currentTarget.classList.toggle('primary', !on);
    e.currentTarget.classList.toggle('done', on);
    e.currentTarget.textContent = on ? '✓ خلصته' : 'علّم كمنجز';
    toast(on ? 'تم تسجيل الدرس، هيرجع للمراجعة بعد 3 أيام' : 'اتشال من المنجز');
    renderNav();
  });
  $('#markBm').addEventListener('click', e => {
    const on = store.toggleBm(l.id);
    e.currentTarget.classList.toggle('done', on);
    e.currentTarget.textContent = on ? '★ في المفضلة' : '☆ حفظ';
    toast(on ? 'اتحفظ في المفضلة' : 'اتشال من المفضلة');
  });
  $('#addNoteBtn').addEventListener('click', () => openNoteModal(l.id, ''));
  wireNotesPanel(l.id);
  wireQuiz(l);
  wireAsk(l);
  if (score.answered) showScore(l);
  if (pendingQuery) jumpToMatch(pendingQuery);
  done();
}

function fmtDate(ts) {
  try { return new Date(ts).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }); } catch (e) { return ''; }
}

function statusAr(s) {
  // reviewed هنا معناه إن الأمثلة اتنفذت آلياً، مش إن حد قرأ الشرح
  return ({ stub: 'قيد الكتابة', draft: 'مسودة', reviewed: 'الأمثلة متشغّلة', published: 'منشور' })[s] || s;
}

function fmt(t) {
  if (!t) return '';
  return String(t).split(/\n{2,}/).map(p =>
    '<p>' + isoRuns(esc(p).replace(/`([^`]+)`/g, (m, c) => ic(c)).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>')) + '</p>'
  ).join('');
}

function list(items) {
  return '<ul>' + items.map(x => '<li>' + isoRuns(esc(x).replace(/`([^`]+)`/g, (m, c) => ic(c))) + '</li>').join('') + '</ul>';
}

function codeBox(ex) {
  const id = 'c' + Math.random().toString(36).slice(2, 8);
  return `<div class="codebox">
    <header><b>${esc(ex.title ? (ex.title.ar || ex.title.en) : 'كود')}</b><span class="sp"></span><span class="badge">${esc(ex.lang)}</span><span data-copy="${id}"></span></header>
    <pre><code id="${id}">${highlight(ex.code, ex.lang)}</code></pre>
    ${ex.out ? `<div class="runout"><span class="lbl">الناتج الفعلي</span><pre dir="ltr">${arWrap(esc(ex.out))}</pre></div>` : ''}
    ${ex.notes && ex.notes.length ? `<div class="note">${ex.notes.map(n => `<div class="codeline"><b dir="ltr">${arWrap(esc(n.line))}</b><span>${isoRuns(esc(n.text))}</span></div>`).join('')}</div>` : ''}
  </div>`;
}

/* ---------- برومبت جاهز للموديل (ChatGPT / Claude) ---------- */
const LESSON_STACK = { django: 'Python', react: 'JavaScript / JSX', next: 'JavaScript أو TypeScript', laravel: 'PHP', wp: 'PHP', node: 'JavaScript', js: 'JavaScript', python: 'Python', php: 'PHP', git: 'أوامر Git في الطرفية' };

function askPrompt(l, tech, roadmapVersion) {
  const L = [];
  L.push('أنت مدرّس برمجة صبور، وبتشرح لمبتدئ تمامًا بالعربي المصري البسيط.');
  L.push('عندي درس من مرجع رسمي وعايز أفهمه من الأول، مش عايز ملخص.');
  L.push('');
  L.push('== بيانات الدرس ==');
  L.push(`التقنية / الفريمورك: ${tech.en}${tech.ar && tech.ar !== tech.en ? ' (' + tech.ar + ')' : ''}`);
  const version = l.version || roadmapVersion;
  if (version) L.push(`الإصدار: ${version}`);
  if (l.source && l.source.section) L.push(`القسم في المرجع: ${l.source.section}`);
  L.push(`عنوان الدرس: ${l.title.en}${l.title.ar && l.title.ar !== l.title.en ? ' / ' + l.title.ar : ''}`);
  L.push(`لغة البرمجة أو بيئة المثال: ${LESSON_STACK[l.id.split('/')[0]] || tech.en}`);
  L.push('مستوى الشرح المطلوب: مبتدئ، حتى لو عنوان الدرس متقدم.');
  if (l.summary) L.push(`ملخص الدرس كما هو مكتوب: ${l.summary}`);
  if (l.source && l.source.url) L.push(`الرابط الرسمي: ${l.source.url}`);
  L.push('');
  L.push('== المطلوب منك ==');
  L.push('1. اشرح الفكرة من الصفر، بجمل قصيرة، كأني أول مرة أسمع عن الموضوع.');
  L.push('2. اشرح المصطلحات الإنجليزية اللي هتقابلني، كل مصطلح بجملة واحدة قبل ما تستخدمه.');
  L.push('3. اضرب تشبيه واحد من الحياة اليومية للفكرة الأساسية.');
  L.push('4. لو الموضوع ينفع له كود، ادّيني مثال صغير مناسب للغة والنسخة، واشرحه سطر بسطر واكتب الناتج المتوقع. لو المثال محتاج مشروع أو تبعية، اذكرها. ما تقولش إنك شغّلت المثال إلا لو شغلته فعلًا.');
  L.push('5. اذكر 3 أخطاء شائعة بيعملها المبتدئين في الجزء ده، وإزاي يتجنبوها.');
  L.push('6. في الآخر اسألني 3 أسئلة قصيرة تتأكد إني فهمت، واستنى إجابتي قبل ما تدّيني الحل.');
  L.push('اكتب بالعربي، ومتستخدمش رمز تعبيري، ومتطولش في الكلام النظري.');
  return L.join('\n');
}

function askBlock(l, tech, roadmapVersion) {
  const prompt = askPrompt(l, tech, roadmapVersion);
  const saved = store.askOf(l.id);
  return `<h4 id="ask">اسأل موديل خارجي (برومبت جاهز)<a class="hanchor" href="#/l/${l.id}#ask" title="لينك للقسم ده" aria-label="لينك للقسم">#</a></h4>
    <p class="ask-lead">لو الشرح هنا مش كفاية، انسخ البرومبت ده وحطه في ChatGPT أو Claude، وبعدين الصق رده هنا عشان يفضل مع الدرس.</p>
    <div class="askbox">
      <pre class="askprompt" id="ask-${l.id.replace(/[^a-z0-9]/gi, '-')}">${esc(prompt)}</pre>
      <div class="askactions">
        <button class="btn" data-copyprompt="${l.id}">انسخ البرومبت</button>
        <a class="btn ghost" href="https://chatgpt.com/" target="_blank" rel="noreferrer">افتح ChatGPT</a>
        <a class="btn ghost" href="https://claude.ai/new" target="_blank" rel="noreferrer">افتح Claude</a>
      </div>
      <label class="askpaste"><span>الصق رد الموديل هنا (يتحفظ على جهازك)</span>
        <textarea data-askpaste="${l.id}" rows="4" maxlength="20000" placeholder="الصق الرد هنا…">${esc(saved ? (saved.t || '') : '')}</textarea>
      </label>
      <div class="small muted" data-askstatus role="status"></div>
      <div class="askresult" data-askresult="${l.id}"></div>
    </div>`;
}

function lessonBody(l) {
  const H = (id, text) => `<h4 id="${id}">${text}<a class="hanchor" href="#/l/${l.id}#${id}" title="لينك للقسم ده" aria-label="لينك للقسم">#</a></h4>`;
  let h = '';
  if (l.summary) h += `<div class="note">${fmt(l.summary)}</div>`;
  if (l.why) h += H('why', 'ليه بنحتاجه؟') + fmt(l.why);
  if (l.theory) h += H('theory', 'الشرح') + fmt(l.theory);
  if (l.internals) h += H('internals', 'كيف يعمل من الداخل') + fmt(l.internals);
  if (l.examples && l.examples.length) {
    h += H('examples', 'أمثلة') + l.examples.map(codeBox).join('');
  }
  if (l.usage && l.usage.length) h += H('usage', 'استخدامات عملية') + list(l.usage);
  if (l.mistakes && l.mistakes.length) h += H('mistakes', 'أخطاء شائعة') + list(l.mistakes);
  if (l.bestPractices && l.bestPractices.length) h += H('best', 'أفضل الممارسات') + list(l.bestPractices);
  if (l.security && l.security.length) h += `<div class="note secnote"><b>أمان:</b>${list(l.security)}</div>`;
  if (l.summaryPoints && l.summaryPoints.length) h += H('summary', 'ملخص الدرس') + list(l.summaryPoints);
  const techMeta = (INDEX.roadmaps || []).find(x => x.id === l.id.split('/')[0]) || { name: { en: techName(l.id.split('/')[0]) } };
  h += askBlock(l, techMeta.name || { en: techName(l.id.split('/')[0]) }, techMeta.version);
  if (l.quiz && l.quiz.length) {
    h += H('quiz', 'اختبر نفسك') + `<div class="score" data-score hidden></div>` + l.quiz.map((q, i) => `<div class="quiz" data-quiz="${i}">
      <p><b>${esc(q.q)}</b></p>
      ${q.options.map((o, oi) => `<button class="qopt" data-o="${oi}">${isoRuns(esc(o))}</button>`).join('')}
      <div class="qexp" hidden></div></div>`).join('');
  }
  if (l.challenge) {
    h += H('challenge', 'تحدي عملي') + `
      <details class="sec"><summary>${isoRuns(esc(l.challenge.brief))}<span class="cnt">افتح</span></summary>
        <div style="padding:0 16px 16px">
          ${l.challenge.hint ? `<div class="note">تلميح: ${isoRuns(esc(l.challenge.hint))}</div>` : ''}
          ${l.challenge.solution ? codeBox({ title: { ar: 'حل مقترح' }, code: l.challenge.solution, lang: (l.examples && l.examples[0] && l.examples[0].lang) || 'php', out: l.challenge.out }) : ''}
        </div></details>`;
  }
  const rel = ((RELATED.get(l.id.split('/')[0]) || {})[l.id] || []).filter(([rid]) => rid !== l.id);
  if (rel.length) {
    h += H('related', 'دروس مرتبطة') + '<div class="rellist">' + rel.map(([rid, rt]) =>
      `<a class="relcard" href="#/l/${rid}"><b>${esc(rt)}</b><span class="small muted">${esc(techName(rid.split('/')[0]))}</span></a>`).join('') + '</div>';
  }
  return h;
}

/* ---------- الكويز ---------- */
function wireQuiz(l) {
  const saved = store.quizOf(l.id);
  document.querySelectorAll('.quiz').forEach(box => {
    const qi = +box.dataset.quiz;
    const q = l.quiz[qi];
    const exp = box.querySelector('.qexp');
    const prev = saved[qi];
    box.querySelectorAll('.qopt').forEach(btn => {
      btn.addEventListener('click', () => {
        if (box.dataset.answered) return;
        box.dataset.answered = '1';
        const ok = +btn.dataset.o === q.answer;
        box.querySelectorAll('.qopt').forEach(b => {
          b.disabled = true;
          if (+b.dataset.o === q.answer) b.classList.add('ok');
        });
        if (!ok) btn.classList.add('no');
        store.setQuizQ(l.id, qi, ok);
        exp.hidden = false;
        exp.innerHTML = (ok ? 'صح. ' : 'لأ. ') + isoRuns(esc(q.explain || ''));
        showScore(l);
      });
    });
    if (prev !== undefined) {
      box.dataset.answered = '1';
      box.querySelectorAll('.qopt').forEach(b => {
        b.disabled = true;
        if (+b.dataset.o === q.answer) b.classList.add('ok');
      });
      exp.hidden = false;
      exp.innerHTML = (prev === 1 ? 'صح. ' : 'لأ. ') + esc(q.explain || '');
    }
  });
  document.querySelectorAll('[data-copy]').forEach(span => {
    const pre = span.closest('.codebox').querySelector('code');
    span.appendChild(copyButton(() => pre.textContent));
  });
}

/* ---------- البرومبت الجاهز: نسخ + لصق الرد ---------- */
function wireAsk(l) {
  const btn = document.querySelector(`[data-copyprompt="${l.id}"]`);
  const pre = document.querySelector('.askprompt');
  if (btn && pre) {
    btn.addEventListener('click', async () => {
      const text = pre.textContent;
      try {
        await navigator.clipboard.writeText(text);
        toast('اتنسخ البرومبت، الصقه في ChatGPT أو Claude');
      } catch (e) {
        const r = document.createRange();
        r.selectNodeContents(pre);
        const sel = getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
        toast('حددت البرومبت، اضغط Ctrl+C');
      }
    });
  }
  const ta = document.querySelector('[data-askpaste]');
  const out = document.querySelector('[data-askresult]');
  if (!ta || !out) return;
  const status = document.querySelector('[data-askstatus]');
  const draw = (text) => {
    out.replaceChildren();
    if (!text.trim()) return;
    const card = document.createElement('div');
    card.className = 'ask-saved';
    const title = document.createElement('b');
    title.textContent = 'رد الموديل الخارجي (مش جزء من المحتوى الرسمي)';
    const body = document.createElement('div');
    body.className = 'ask-reply-text';
    body.textContent = text;
    card.append(title, body);
    out.append(card);
  };
  draw(ta.value);
  ta.addEventListener('input', () => {
    const saved = store.setAsk(l.id, ta.value);
    status.textContent = !saved ? 'الرد ما اتحفظش في المتصفح. احتفظ بنسخة منه.'
      : ta.value.trim() ? 'تم الحفظ على الجهاز ده.' : 'تم مسح الرد.';
    draw(ta.value);
  });
}

function showScore(l) {
  const el = document.querySelector('[data-score]');
  if (!el) return;
  const s = store.scoreOf(l.id);
  el.hidden = false;
  el.innerHTML = `نتيجتك: <b>${s.right}/${l.quiz.length}</b> (${s.answered} سؤال اتجاوب) · <a href="#/weak/${l.id.split('/')[0]}">شوف نقاط الضعف</a>`;
}

/* ---------- الملاحظات ---------- */
function notesPanel(lessonId) {
  const notes = store.notesOf(lessonId);
  return `<section class="notes" id="notesPanel">
    <h4>ملاحظاتك على الدرس (${notes.length})</h4>
    ${notes.length ? notes.map((n, i) => `<div class="note-item">
      ${n.anchor ? `<blockquote>${esc(n.anchor)}</blockquote>` : ''}
      <p>${esc(n.text)}</p>
      <div class="small muted">${fmtDate(n.at)}</div>
      <button class="linkbtn" data-del="${i}">حذف</button>
    </div>`).join('') : '<p class="muted small">لسه مفيش ملاحظات. حدد أي جملة في الشرح واختار «أضف ملاحظة»، أو اضغط زرار الملاحظة فوق.</p>'}
  </section>`;
}

function wireNotesPanel(lessonId) {
  document.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
    store.delNote(lessonId, +b.dataset.del);
    const p = document.getElementById('notesPanel');
    if (p) p.outerHTML = notesPanel(lessonId);
    wireNotesPanel(lessonId);
    toast('اتشالت الملاحظة');
  }));
}

let selText = '';
function wireSelection() {
  const fab = document.getElementById('noteFab');
  const hide = () => { fab.hidden = true; };
  document.addEventListener('mouseup', () => {
    setTimeout(() => {
      if (!curLesson) return hide();
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) return hide();
      const t = sel.toString().trim();
      if (t.length < 6) return hide();
      const node = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
      if (!node || !node.closest('.lbody')) return hide();
      selText = t.slice(0, 400);
      const r = sel.getRangeAt(0).getBoundingClientRect();
      fab.hidden = false;
      fab.style.top = Math.max(8, r.top - 44) + 'px';
      fab.style.left = Math.min(window.innerWidth - 150, Math.max(8, r.left)) + 'px';
    }, 10);
  });
  document.addEventListener('selectionchange', () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) hide();
  });
  fab.addEventListener('click', () => {
    if (!curLesson) return;
    hide();
    openNoteModal(curLesson.lesson.id, selText);
  });
}

function openNoteModal(lessonId, anchor) {
  const m = document.getElementById('noteModal');
  const an = document.getElementById('noteAnchor');
  an.textContent = anchor || '';
  an.hidden = !anchor;
  const ta = document.getElementById('noteText');
  ta.value = '';
  m.hidden = false;
  ta.focus();
  const close = () => { m.hidden = true; };
  const save = () => {
    const txt = ta.value.trim();
    if (!txt) return toast('اكتب الملاحظة الأول');
    store.addNote(lessonId, txt, anchor);
    close();
    const p = document.getElementById('notesPanel');
    if (p) { p.outerHTML = notesPanel(lessonId); wireNotesPanel(lessonId); }
    toast('اتحفظت الملاحظة');
  };
  document.getElementById('noteSave').onclick = save;
  document.getElementById('noteCancel').onclick = close;
  m.onclick = e => { if (e.target === m) close(); };
}

/* ---------- صفحات: الملاحظات، المفضلة، المراجعة، الضعف ---------- */
function techName(id) {
  const r = (INDEX.roadmaps || []).find(x => x.id === id);
  return r ? r.name.en : id;
}

function renderNotes(techId) {
  const all = store.notes();
  const ids = Object.keys(all).filter(k => !techId || k.startsWith(techId + '/'));
  const rows = [];
  for (const id of ids) for (const n of all[id]) rows.push({ id, n });
  rows.sort((a, b) => (a.n.at < b.n.at ? 1 : -1));
  view().innerHTML = `
    <h1>الملاحظات</h1>
    <div class="row" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
      <a class="btn ${techId ? '' : 'primary'}" href="#/notes">الكل (${rows.length})</a>
      ${(INDEX.roadmaps || []).filter(r => r.ready).map(r => `<a class="btn ${techId === r.id ? 'primary' : ''}" href="#/notes/${r.id}">${esc(r.name.en)} (${store.noteCount(r.id + '/')})</a>`).join('')}
    </div>
    <input class="noteSearch" id="noteSearch" type="search" placeholder="ابحث في الملاحظات…" aria-label="بحث في الملاحظات">
    <div id="noteList">${notesRows(rows)}</div>`;
  const inp = $('#noteSearch');
  inp.addEventListener('input', () => {
    const q = inp.value.trim().toLowerCase();
    $('#noteList').innerHTML = notesRows(q ? rows.filter(r => (r.n.text + ' ' + r.n.anchor).toLowerCase().includes(q)) : rows);
  });
  done();
}

function notesRows(rows) {
  if (!rows.length) return `<div class="card empty">${emptyArt('notes')}<p class="muted">مفيش ملاحظات لسه. حدد أي جملة في درس واختار «أضف ملاحظة».</p></div>`;
  return rows.map(r => `<div class="card note-item" style="margin-bottom:10px">
    <div class="small muted"><a href="#/l/${r.id}">${esc(LIDX.get(r.id) ? (LIDX.get(r.id).lesson.title.ar || LIDX.get(r.id).lesson.title.en) : r.id)}</a> · ${esc(techName(r.id.split('/')[0]))}</div>
    ${r.n.anchor ? `<blockquote>${esc(r.n.anchor)}</blockquote>` : ''}
    <p>${esc(r.n.text)}</p>
    <div class="small muted">${fmtDate(r.n.at)}</div>
  </div>`).join('');
}

function renderBm() {
  const ids = Object.keys(store.bm());
  view().innerHTML = `
    <h1>المفضلة (${ids.length})</h1>
    ${ids.length ? ids.map(id => {
      const it = LIDX.get(id);
      const t = it ? (it.lesson.title.ar || it.lesson.title.en) : id;
      const en = it ? it.lesson.title.en : '';
      return `<a class="lrow card" style="margin-bottom:8px;display:flex;gap:10px;align-items:center" href="#/l/${id}">
        <span style="flex:1"><b>${esc(t)}</b><div class="small muted" dir="ltr">${esc(en)}</div>
        <div class="small muted">${esc(techName(id.split('/')[0]))}</div></span>
        ${store.isDone(id) ? '<span class="badge ok">خلصته</span>' : ''}
      </a>`;
    }).join('') : `<div class="card empty">${emptyArt('bm')}<p class="muted">مفيش دروس محفوظة. اضغط ☆ حفظ في أي درس.</p></div>`}`;
  done();
}

function renderReview(techId) {
  const due = store.due(techId || '');
  const rvAll = store.review();
  const upcoming = Object.keys(rvAll)
    .filter(k => (!techId || k.startsWith(techId + '/')) && rvAll[k].due > Date.now())
    .sort((a, b) => rvAll[a].due - rvAll[b].due).slice(0, 12);
  view().innerHTML = `
    <h1>المراجعة</h1>
    <p class="muted small">كل درس بتعلّمه كمنجز بيرجع لك بعد 3 أيام، وبعدها 7 أيام، وبعدها 30 يوم، وبعد كده يخرج من القائمة.</p>
    <div class="row" style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">
      <a class="btn ${techId ? '' : 'primary'}" href="#/review">الكل (${store.dueCount()})</a>
      ${(INDEX.roadmaps || []).filter(r => r.ready).map(r => `<a class="btn ${techId === r.id ? 'primary' : ''}" href="#/review/${r.id}">${esc(r.name.en)} (${store.dueCount(r.id + '/')})</a>`).join('')}
    </div>
    <h3>مستحق الآن (${due.length})</h3>
    ${due.length ? due.map(id => {
      const it = LIDX.get(id);
      const rv = store.reviewOf(id);
      return `<div class="card rv" style="margin-bottom:8px">
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <a href="#/l/${id}" style="flex:1"><b>${esc(it ? (it.lesson.title.ar || it.lesson.title.en) : id)}</b>
            <div class="small muted" dir="ltr">${esc(it ? it.lesson.title.en : '')}</div>
            <div class="small muted">${esc(techName(id.split('/')[0]))} · مرحلة ${rv ? rv.stage + 1 : 1} من 3</div></a>
          <button class="btn primary" data-rv="${id}">راجعته</button>
        </div>
      </div>`;
    }).join('') : `<div class="card empty">${emptyArt('review')}<p class="muted">مفيش دروس مستحقة دلوقتي. علّم درس كمنجز وهيرجع لك بعد 3 أيام.</p></div>`}
    ${upcoming.length ? `<h3>جاي قريب</h3>${upcoming.map(id => `<div class="kv"><a href="#/l/${id}">${esc(LIDX.get(id) ? (LIDX.get(id).lesson.title.ar || LIDX.get(id).lesson.title.en) : id)}</a><span>${fmtDate(rvAll[id].due)}</span></div>`).join('')}` : ''}`;
  document.querySelectorAll('[data-rv]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.rv;
    const next = store.advanceReview(id);
    toast(next ? 'تمام، هيرجع بعد ' + (next.stage === 1 ? '7' : '30') + ' يوم' : 'خلصت مراجعة الدرس ده');
    renderReview(techId);
  }));
  done();
}

function renderWeak(techId) {
  const ready = (INDEX.roadmaps || []).filter(r => r.ready);
  const id = techId || 'js';
  const mod = MODS.get(id);
  if (!mod) return renderHome();
  const bySection = new Map();
  for (const s of mod.sections) bySection.set(s.id, { sec: s, wrong: [], right: 0, answered: 0 });
  for (const s of mod.sections) for (const l of s.lessons) {
    const sc = store.scoreOf(l.id);
    if (!sc.answered) continue;
    const row = bySection.get(s.id);
    row.answered += sc.answered;
    row.right += sc.right;
    if (sc.right < sc.answered) row.wrong.push({ l, wrong: sc.answered - sc.right, of: sc.answered });
  }
  const rows = [...bySection.values()].filter(r => r.answered).sort((a, b) => (b.answered - b.right) - (a.answered - a.right));
  view().innerHTML = `
    <h1>نقاط الضعف</h1>
    <p class="muted small">مبني على إجابات الكويز المحفوظة في المتصفح. الأقسام اللي فيها أخطاء أكتر بتظهر الأول.</p>
    <div class="row" style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">
      ${ready.map(r => `<a class="btn ${id === r.id ? 'primary' : ''}" href="#/weak/${r.id}">${esc(r.name.en)}</a>`).join('')}
    </div>
    ${rows.length ? rows.map(r => `<div class="card" style="margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <b dir="ltr">${esc(r.sec.title.en)}</b>
        <span class="badge ${r.answered - r.right > 0 ? 'draft' : 'ok'}">${r.right}/${r.answered} صح</span>
      </div>
      ${r.wrong.length ? `<ul>${r.wrong.map(w => `<li><a href="#/l/${w.l.id}">${esc(w.l.title.ar || w.l.title.en)}</a> <span class="muted small">(${w.wrong} خطأ من ${w.of})</span></li>`).join('')}</ul>` : '<p class="muted small">مفيش أخطاء هنا.</p>'}
    </div>`).join('') : '<div class="card"><p class="muted">لسه مجاوبتش أي كويز في التقنية دي.</p></div>'}`;
  done();
}

/* ---------- search ---------- */
function snippet(x, q) {
  const s = String(x || '');
  const i = s.indexOf(String(q).toLowerCase());
  if (i < 0) return '';
  const a = Math.max(0, i - 40), b = Math.min(s.length, i + q.length + 60);
  return (a > 0 ? '…' : '') + s.slice(a, b) + (b < s.length ? '…' : '');
}

function mark(text, q) {
  const t = esc(text);
  const needle = esc(String(q));
  if (!needle) return t;
  try {
    const re = new RegExp('(' + needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
    return t.replace(re, '<mark>$1</mark>');
  } catch (e) { return t; }
}

async function renderSearch(q) {
  q = (q || '').trim();
  if (!q) {
    view().innerHTML = `<h1>بحث</h1><div class="card empty">${emptyArt('search')}<p class="muted">اكتب كلمة في خانة البحث فوق.</p></div>`;
    return done();
  }
  const card = r => {
    const inCode = r.src === 'code';
    const sn = r.snip || snippet(r.x, q);
    return `<a class="lrow card sr" style="margin-bottom:8px;display:block" href="#/l/${r.id}${r.anchor ? '#' + r.anchor : ''}">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <b style="flex:1">${mark(r.t, q)}</b>
        ${inCode ? '<span class="badge code-b">داخل الكود</span>' : ''}
        <span class="badge">${esc(r.tech)}</span>
      </div>
      ${r.a ? `<div class="small muted">${mark(r.a, q)}</div>` : ''}
      <div class="small muted">${esc(r.sec)}${r.s ? ' · ' + esc(r.s).slice(0, 110) : ''}</div>
      ${sn ? `<div class="snip" dir="ltr">${arWrap(mark(sn, q))}</div>` : ''}
    </a>`;
  };
  const box = (items, note) => `
    <h1>نتائج البحث</h1>
    <p class="muted">عن «${esc(q)}»: ${items.length} نتيجة${note ? ' · ' + esc(note) : ''}</p>
    ${items.length ? items.map(card).join('') : `<div class="card empty">${emptyArt('search')}<p class="muted">مفيش نتايج. جرّب كلمة تانية.</p></div>`}`;

  view().innerHTML = box(await quickSearch(q), '');
  done();
  const idx = await loadIndex();
  const techs = (idx.techs || []).map(t => t.id);
  let checked = 0;
  for (const id of techs) {
    await loadTech(id);
    checked++;
    const all = await search(q);
    const y = window.scrollY;
    view().innerHTML = box(all, `اتفحص ${checked} من ${techs.length} تقنية`);
    window.scrollTo(0, y);
  }
  view().innerHTML = box(await search(q), '');
}

function jumpToMatch(q) {
  const ql = q.toLowerCase();
  const codes = [...document.querySelectorAll('.codebox')];
  const hit = codes.find(c => c.textContent.toLowerCase().includes(ql));
  if (!hit) return;
  hit.classList.add('hit');
  setTimeout(() => hit.scrollIntoView({ block: 'center', behavior: 'smooth' }), 120);
}

/* ---------- me ---------- */
async function renderMe() {
  const ready = (INDEX.roadmaps || []).filter(r => r.ready);
  const rows = [];
  for (const r of ready) {
    const mod = MODS.get(r.id);
    const total = mod ? totalLessons(mod) : r.counts.lessons;
    const d = store.doneCount(r.id + '/');
    rows.push(`<div class="kv"><span><a href="#/t/${r.id}">${esc(r.name.en)}</a></span><span>${d}/${total} · ${pct(d, total)}% · <a href="#/review/${r.id}">${store.dueCount(r.id + '/')} مراجعة</a> · <a href="#/notes/${r.id}">${store.noteCount(r.id + '/')} ملاحظة</a></span></div>`);
  }
  const quiz = store.quiz();
  let answered = 0, correct = 0;
  for (const id of Object.keys(quiz)) { const s = store.scoreOf(id); answered += s.answered; correct += s.right; }
  const bm = Object.keys(store.bm());
  view().innerHTML = `
    <h1>تقدمي</h1>
    <div class="card" style="margin-bottom:14px">${rows.join('') || '<p class="muted">لسه مفيش تقدم.</p>'}</div>
    <div class="card" style="margin-bottom:14px">
      <h3 style="margin-top:0">الكويز</h3>
      <div class="kv"><span>أسئلة اتجاوبت</span><span>${answered}</span></div>
      <div class="kv"><span>إجابات صحيحة</span><span>${correct}</span></div>
      <div class="kv"><span>نسبة الصح</span><span>${answered ? Math.round((correct / answered) * 100) : 0}%</span></div>
      <p class="small muted">شوف <a href="#/weak/js">نقاط الضعف</a> لكل تقنية.</p>
    </div>
    <div class="card" style="margin-bottom:14px">
      <h3 style="margin-top:0">المفضلة (${bm.length})</h3>
      ${bm.length ? bm.slice(0, 8).map(id => `<div class="kv"><a href="#/l/${id}">${esc(LIDX.get(id) ? (LIDX.get(id).lesson.title.ar || LIDX.get(id).lesson.title.en) : id)}</a></div>`).join('') + (bm.length > 8 ? `<p class="small muted"><a href="#/bm">كل المفضلة</a></p>` : '') : '<p class="muted">مفيش دروس محفوظة.</p>'}
    </div>
    <div class="card" style="margin-bottom:14px">
      <h3 style="margin-top:0">بلاغات الأخطاء (${store.reportsCount()})</h3>
      ${(() => {
        const all = store.reports();
        const rows2 = [];
        for (const [id, list] of Object.entries(all)) {
          const ttl = LIDX.get(id) ? (LIDX.get(id).lesson.title.ar || LIDX.get(id).lesson.title.en) : id;
          for (const r of list) rows2.push(`<div class="kv"><span><a href="#/l/${id}">${esc(ttl)}</a><br><span class="small muted">${esc(r.note)}</span></span><span class="small muted">${fmtDate(r.at)}</span></div>`);
        }
        return rows2.length ? rows2.slice(-8).join('') + '<p class="small muted">البلاغات بتطلع مع ملف النسخة الاحتياطية.</p>' : '<p class="muted">مفيش بلاغات.</p>';
      })()}
    </div>
    <div class="card" style="margin-bottom:14px">
      <h3 style="margin-top:0">نسخة احتياطية</h3>
      <p class="muted small">كل حاجتك، التقدم، الملاحظات، المفضلة، درجات الكويز، قائمة المراجعة، آخر موضع، والإعدادات، في ملف JSON واحد. الاستيراد بيرجّعها زي ما كانت وبيعيد تحميل الصفحة.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn primary" id="expBtn">صدّر نسخة</button>
        <label class="btn" for="impFile">استورد نسخة</label>
        <input id="impFile" type="file" accept="application/json,.json" hidden>
      </div>
      <p class="small muted" id="impMsg" hidden></p>
    </div>
    <div class="card">
      <h3 style="margin-top:0">نقل التقدم من النسخة القديمة</h3>
      <p class="muted small">بيقرأ تقدمك القديم من نفس المتصفح ويحوّله للدروس الجديدة. القديم بيفضل زي ما هو.</p>
      <button class="btn" id="migrate">${store.migrated() ? 'تم النقل قبل كده، أعملها تاني' : 'انقل تقدمي'}</button>
    </div>`;
  $('#migrate').addEventListener('click', migrate);
  const expBtn = $('#expBtn');
  if (expBtn) expBtn.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(store.exportAll(), null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'hub-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('تم تصدير النسخة');
  });
  const impFile = $('#impFile');
  if (impFile) impFile.addEventListener('change', async e => {
    const f = e.target.files && e.target.files[0];
    const msg = $('#impMsg');
    if (!f) return;
    try {
      const obj = JSON.parse(await f.text());
      const n = store.importAll(obj);
      msg.hidden = false;
      msg.textContent = 'تم استيراد ' + n + ' مجموعة بيانات. الصفحة هتعيد التحميل…';
      setTimeout(() => location.reload(), 900);
    } catch (err) {
      msg.hidden = false;
      msg.textContent = 'الملف مش نسخة احتياطية صالحة.';
    }
  });
  done();
}

async function migrate() {
  let old = {};
  try { old = JSON.parse(localStorage.getItem('rm_state') || '{}'); } catch (e) {}
  const keys = Object.keys(old).filter(k => old[k]);
  if (!keys.length) return toast('مفيش تقدم قديم في المتصفح ده');
  let map;
  try { map = await (await fetch('data/legacy-map.json', { cache: 'no-cache' })).json(); }
  catch (e) { return toast('ملف الربط مش متاح'); }
  const rev = new Map();
  for (const [newId, olds] of Object.entries(map.map || {})) {
    for (const o of olds) {
      if (!rev.has(o)) rev.set(o, []);
      rev.get(o).push(newId);
    }
  }
  let n = 0;
  for (const k of keys) for (const id of rev.get(k) || []) {
    if (!store.isDone(id)) { store.setDone(id, true); n++; }
  }
  store.setMigrated();
  toast('تم نقل ' + n + ' درس');
  renderMe();
}

/* ---------- تفاعل الرسمة ---------- */
function reactScene(sc) {
  sc.classList.add('is-on');
  clearTimeout(sc._t);
  sc._t = setTimeout(() => sc.classList.remove('is-on'), 2800);
}

/* ---------- misc ---------- */
let toastT;
function toast(msg) {
  const t = $('#toast');
  t.innerHTML = esc(msg);
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 2200);
}
function toastAction(msg, label, fn) {
  const t = $('#toast');
  t.innerHTML = esc(msg) + ' <button class="linkbtn" id="toastAct">' + esc(label) + '</button>';
  t.classList.add('show');
  $('#toastAct').onclick = () => { t.classList.remove('show'); fn(); };
}

boot();
