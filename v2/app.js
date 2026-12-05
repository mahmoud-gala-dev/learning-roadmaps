import { store } from './lib/store.js';
import { highlight, copyButton } from './lib/code.js';
import { search } from './lib/search.js';

const $ = s => document.querySelector(s);
const view = () => $('#view');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// كود داخل الشرح: الرمز القصير يفضل جوه السطر بـLTR معزول، وأي كود فيه مسافات أو أقواس ينزل في سطر لوحده
const ic = raw => {
  const t = String(raw == null ? '' : raw).trim();
  const simple = t.length > 0 && t.length <= 32 && !/[\s{}]/.test(t);
  // النص بيوصل مهروب بالفعل من esc قبل الاستدعاء
  return simple
    ? '<code dir="ltr">' + t + '</code>'
    : '<code class="blk" dir="ltr">' + t + '</code>';
};
const ICO = {
  moon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8Z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.2v2.2M12 19.6v2.2M2.2 12h2.2M19.6 12h2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M19.1 4.9l-1.6 1.6M6.5 17.5l-1.6 1.6"/></svg>'
};

let INDEX = null;
const MODS = new Map();
const LIDX = new Map();
let curLesson = null;

/* ---------- boot ---------- */
async function boot() {
  applyTheme();
  try {
    INDEX = await (await fetch('data/index.json', { cache: 'no-cache' })).json();
  } catch (e) {
    view().innerHTML = '<div class="card">تعذر تحميل الفهرس. جرّب تحديث الصفحة.</div>';
    return;
  }
  renderNav();
  bind();
  window.addEventListener('hashchange', route);
  await Promise.all((INDEX.roadmaps || []).filter(r => r.ready).map(r => loadModule(r.id).catch(() => null)));
  route();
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
  });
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
  const mod = await (await fetch(meta.file, { cache: 'no-cache' })).json();
  MODS.set(id, mod);
  const flat = [];
  for (const s of mod.sections) for (const l of s.lessons) flat.push({ lesson: l, section: s, mod });
  flat.forEach((x, i) => {
    x.prev = flat[i - 1] || null;
    x.next = flat[i + 1] || null;
    LIDX.set(x.lesson.id, x);
  });
  return mod;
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
}

/* ---------- router ---------- */
function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const parts = h.split('/');
  curLesson = null;
  if (!h) return renderHome();
  if (parts[0] === 't') return renderTech(parts[1]);
  if (parts[0] === 'l') return renderLesson(h.slice(2));
  if (parts[0] === 'search') return renderSearch(decodeURIComponent(parts.slice(1).join('/')));
  if (parts[0] === 'me') return renderMe();
  renderHome();
}

function done(then) {
  renderNav();
  then && then();
  view().focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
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
  view().innerHTML = `
    <section class="hero">
      ${ring(p, 96)}
      <div>
        <h1>كل التوثيق الرسمي، بشرح عربي أصلي</h1>
        <p class="muted">الهيكل من فهرس الدوكس الرسمي نفسه، والشرح مكتوب عندنا من الصفر. التقدم بيتحفظ في المتصفح.</p>
        <div>
          <span class="stat"><b>${doneAll}</b> درس خلصته</span>
          <span class="stat"><b>${totalAll}</b> درس مخطط</span>
          <span class="stat"><b>${ready.length}</b> تقنية جاهزة</span>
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
          <small class="muted">${r.counts.sections} قسم · ${total} درس${r.ready ? ' · ' + (mod ? writtenCount(mod) : 0) + ' مكتوب' : ''}</small>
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
async function renderTech(id) {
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
  view().innerHTML = `
    <div class="card" style="margin-bottom:16px">
      <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
        ${ring(pct(d, total), 76)}
        <div style="flex:1;min-width:220px">
          <h1 style="margin:0">${esc(mod.name.en)} <span class="badge">${esc(mod.version)}</span></h1>
          <p class="muted" style="margin:4px 0">${esc(mod.tagline ? mod.tagline.ar : '')}</p>
          <div class="small muted">${mod.sections.length} قسم · ${total} درس · ${written} مكتوب · ${d} خلصت</div>
        </div>
        <a class="btn" href="${esc(mod.source.index)}" target="_blank" rel="noopener">التوثيق الرسمي</a>
      </div>
    </div>
    ${mod.sections.map((s, i) => {
      const dn = s.lessons.filter(l => store.isDone(l.id)).length;
      return `<details class="sec" open>
        <summary><span dir="ltr">${esc(s.title.en)}</span>${s.title.ar ? `<span class="muted small">${esc(s.title.ar)}</span>` : ''}
          <span class="cnt">${dn}/${s.lessons.length}</span></summary>
        ${s.lessons.map(l => `<a class="lrow" href="#/l/${l.id}">
          <span class="n">${l.order}</span>
          <span class="t" dir="ltr">${esc(l.title.en)}</span>
          ${l.status === 'stub' ? '<span class="badge stub">قيد الكتابة</span>' : (store.isDone(l.id) ? '<span class="badge ok">خلصته</span>' : '')}
          <span class="badge">L${l.level}</span>
        </a>`).join('')}
      </details>`;
    }).join('')}`;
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

  const toc = mod.sections.map(s => `<details ${s.id === item.section.id ? 'open' : ''}>
      <summary><span dir="ltr">${esc(s.title.en)}</span></summary>
      ${s.lessons.map(x => `<a href="#/l/${x.id}" class="${x.id === l.id ? 'cur' : ''}"><span dir="ltr">${esc(x.title.en)}</span></a>`).join('')}
    </details>`).join('');

  const meta = `<div class="lmeta">
      <span class="badge">مستوى ${l.level}</span>
      <span class="badge">${esc(l.version)}</span>
      <span class="badge ${l.status === 'stub' ? 'stub' : l.status === 'draft' ? 'draft' : 'ok'}">${statusAr(l.status)}</span>
      ${l.minutes ? `<span class="badge">${l.minutes} دقايق</span>` : ''}
      ${l.ran ? `<span class="badge ok">الأمثلة متشغّلة على ${esc(l.ran.runtime || ('PHP ' + l.ran.php))}</span>` : ''}
      <a class="badge" href="${esc(l.source.url)}" target="_blank" rel="noopener">المصدر الرسمي ↗</a>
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
        ${meta}
        <div class="lbody">${body}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:26px 0 10px">
          <button class="btn ${isDone ? 'done' : 'primary'}" id="markDone">${isDone ? '✓ خلصته' : 'علّم كمنجز'}</button>
          <button class="btn ${isBm ? 'done' : ''}" id="markBm">${isBm ? '★ في المفضلة' : '☆ حفظ'}</button>
        </div>
        <nav style="display:flex;justify-content:space-between;gap:10px;border-top:1px solid var(--bd);padding-top:14px">
          ${item.prev ? `<a class="btn" href="#/l/${item.prev.lesson.id}">→ <span dir="ltr">${esc(item.prev.lesson.title.en)}</span></a>` : '<span></span>'}
          ${item.next ? `<a class="btn" href="#/l/${item.next.lesson.id}"><span dir="ltr">${esc(item.next.lesson.title.en)}</span> ←</a>` : '<span></span>'}
        </nav>
      </article>
    </div>`;

  $('#markDone').addEventListener('click', e => {
    const on = !store.isDone(l.id);
    store.setDone(l.id, on);
    e.currentTarget.classList.toggle('primary', !on);
    e.currentTarget.classList.toggle('done', on);
    e.currentTarget.textContent = on ? '✓ خلصته' : 'علّم كمنجز';
    toast(on ? 'تم تسجيل الدرس' : 'اتشال من المنجز');
    renderNav();
  });
  $('#markBm').addEventListener('click', e => {
    const on = store.toggleBm(l.id);
    e.currentTarget.classList.toggle('done', on);
    e.currentTarget.textContent = on ? '★ في المفضلة' : '☆ حفظ';
    toast(on ? 'اتحفظ في المفضلة' : 'اتشال من المفضلة');
  });
  wireQuiz(l);
  done();
}

function statusAr(s) {
  return ({ stub: 'قيد الكتابة', draft: 'مسودة', reviewed: 'مراجَع', published: 'منشور' })[s] || s;
}

function fmt(t) {
  if (!t) return '';
  return String(t).split(/\n{2,}/).map(p =>
    '<p>' + esc(p).replace(/`([^`]+)`/g, (m, c) => ic(c)).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>') + '</p>'
  ).join('');
}

function list(items) {
  return '<ul>' + items.map(x => '<li>' + esc(x).replace(/`([^`]+)`/g, (m, c) => ic(c)) + '</li>').join('') + '</ul>';
}

function codeBox(ex) {
  const id = 'c' + Math.random().toString(36).slice(2, 8);
  return `<div class="codebox">
    <header><b>${esc(ex.title ? (ex.title.ar || ex.title.en) : 'كود')}</b><span class="sp"></span><span class="badge">${esc(ex.lang)}</span><span data-copy="${id}"></span></header>
    <pre><code id="${id}">${highlight(ex.code, ex.lang)}</code></pre>
    ${ex.out ? `<div class="runout"><span class="lbl">الناتج الفعلي</span><pre>${esc(ex.out)}</pre></div>` : ''}
    ${ex.notes && ex.notes.length ? `<div class="note">${ex.notes.map(n => `<div class="codeline"><b>${esc(n.line)}</b><span>${esc(n.text)}</span></div>`).join('')}</div>` : ''}
  </div>`;
}

function lessonBody(l) {
  let h = '';
  if (l.summary) h += `<div class="note">${fmt(l.summary)}</div>`;
  if (l.why) h += `<h4>ليه بنحتاجه؟</h4>${fmt(l.why)}`;
  if (l.theory) h += `<h4>الشرح</h4>${fmt(l.theory)}`;
  if (l.internals) h += `<h4>كيف يعمل من الداخل</h4>${fmt(l.internals)}`;
  if (l.examples && l.examples.length) {
    h += `<h4>أمثلة</h4>` + l.examples.map(codeBox).join('');
  }
  if (l.usage && l.usage.length) h += `<h4>استخدامات عملية</h4>${list(l.usage)}`;
  if (l.mistakes && l.mistakes.length) h += `<h4>أخطاء شائعة</h4>${list(l.mistakes)}`;
  if (l.bestPractices && l.bestPractices.length) h += `<h4>أفضل الممارسات</h4>${list(l.bestPractices)}`;
  if (l.security && l.security.length) h += `<div class="note secnote"><b>أمان:</b>${list(l.security)}</div>`;
  if (l.summaryPoints && l.summaryPoints.length) h += `<h4>ملخص الدرس</h4>${list(l.summaryPoints)}`;
  if (l.quiz && l.quiz.length) {
    h += `<h4>اختبر نفسك</h4>` + l.quiz.map((q, i) => `<div class="quiz" data-quiz="${i}">
      <p><b>${esc(q.q)}</b></p>
      ${q.options.map((o, oi) => `<button class="qopt" data-o="${oi}">${esc(o)}</button>`).join('')}
      <div class="qexp" hidden></div></div>`).join('');
  }
  if (l.challenge) {
    h += `<h4>تحدي عملي</h4>
      <details class="sec"><summary>${esc(l.challenge.brief)}<span class="cnt">افتح</span></summary>
        <div style="padding:0 16px 16px">
          ${l.challenge.hint ? `<div class="note">تلميح: ${esc(l.challenge.hint)}</div>` : ''}
          ${l.challenge.solution ? `<div class="codebox"><header><b>حل مقترح</b></header><pre><code>${highlight(l.challenge.solution, (l.examples && l.examples[0] && l.examples[0].lang) || 'php')}</code></pre>${l.challenge.out ? `<div class="runout"><span class="lbl">الناتج الفعلي</span><pre>${esc(l.challenge.out)}</pre></div>` : ''}</div>` : ''}
        </div></details>`;
  }
  if (l.related && l.related.length) {
    h += `<h4>دروس مرتبطة</h4><ul>` + l.related.map(r => `<li><a href="#/l/${r}">${esc(r)}</a></li>`).join('') + '</ul>';
  }
  return h;
}

function wireQuiz(l) {
  document.querySelectorAll('.quiz').forEach(box => {
    const q = l.quiz[+box.dataset.quiz];
    const exp = box.querySelector('.qexp');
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
        store.setQuiz(l.id, ok);
        exp.hidden = false;
        exp.innerHTML = (ok ? 'صح. ' : 'لأ. ') + esc(q.explain || '');
      });
    });
  });
  document.querySelectorAll('[data-copy]').forEach(span => {
    const pre = span.closest('.codebox').querySelector('code');
    span.appendChild(copyButton(() => pre.textContent));
  });
}

/* ---------- search ---------- */
async function renderSearch(q) {
  const res = await search(q);
  view().innerHTML = `
    <h1>نتائج البحث</h1>
    <p class="muted">عن «${esc(q)}»: ${res.length} نتيجة</p>
    ${res.length ? res.map(r => `<a class="lrow card" style="margin-bottom:8px;display:flex;gap:10px;align-items:center" href="#/l/${r.id}">
      <span style="flex:1"><b>${esc(r.t)}</b> ${r.a ? `<span class="muted small">${esc(r.a)}</span>` : ''}
        <div class="small muted">${esc(r.sec)}${r.s ? ' · ' + esc(r.s) : ''}</div></span>
      ${r.status === 'stub' ? '<span class="badge stub">قيد الكتابة</span>' : '<span class="badge ok">مكتوب</span>'}
    </a>`).join('') : '<div class="card">مفيش نتايج. جرّب كلمة تانية.</div>'}`;
  done();
}

/* ---------- me ---------- */
async function renderMe() {
  const ready = (INDEX.roadmaps || []).filter(r => r.ready);
  const rows = [];
  for (const r of ready) {
    const mod = await loadModule(r.id);
    if (!mod) continue;
    const total = totalLessons(mod);
    const d = store.doneCount(r.id + '/');
    rows.push(`<div class="kv"><span>${esc(mod.name.en)}</span><span>${d}/${total} · ${pct(d, total)}%</span></div>`);
  }
  const bm = Object.keys(store.bm());
  const quiz = store.quiz();
  const answered = Object.keys(quiz).length;
  const correct = Object.values(quiz).filter(v => v === 1).length;
  view().innerHTML = `
    <h1>تقدمي</h1>
    <div class="card" style="margin-bottom:14px">${rows.join('') || '<p class="muted">لسه مفيش تقدم.</p>'}</div>
    <div class="card" style="margin-bottom:14px">
      <h3 style="margin-top:0">الكويز</h3>
      <div class="kv"><span>أسئلة اتجاوبت</span><span>${answered}</span></div>
      <div class="kv"><span>إجابات صحيحة</span><span>${correct}</span></div>
    </div>
    <div class="card" style="margin-bottom:14px">
      <h3 style="margin-top:0">المفضلة (${bm.length})</h3>
      ${bm.length ? bm.map(id => `<div class="kv"><a href="#/l/${id}">${esc(id)}</a></div>`).join('') : '<p class="muted">مفيش دروس محفوظة.</p>'}
    </div>
    <div class="card">
      <h3 style="margin-top:0">نقل التقدم من النسخة القديمة</h3>
      <p class="muted small">بيقرأ تقدمك القديم من نفس المتصفح ويحوّله للدروس الجديدة. القديم بيفضل زي ما هو.</p>
      <button class="btn" id="migrate">${store.migrated() ? 'تم النقل قبل كده، أعملها تاني' : 'انقل تقدمي'}</button>
    </div>`;
  $('#migrate').addEventListener('click', migrate);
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

/* ---------- misc ---------- */
let toastT;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 1800);
}

boot();
