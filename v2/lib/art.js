// مكتبة الرسم التوليدي للدروس: كل درس بياخد لوحة SVG خاصة بيه، والرمز جواها مشتق من موضوع الدرس نفسه.
// المفاتيح: موضوع الدرس (رمز) + التقنية (لون) + القسم (تفاصيل التركيب) + بصمة الدرس (توزيع العناصر).

const PALETTE = {
  js: ['#f7df1e', '#ffb703'],
  php: ['#9aa4d6', '#a78bfa'],
  python: ['#4b8bbe', '#ffd43b'],
  django: ['#2fa37a', '#44b78b'],
  react: ['#61dafb', '#22d3ee'],
  node: ['#68a063', '#8cc84b'],
  next: ['#c9ced6', '#e5e7eb'],
  wp: ['#3b8fb5', '#72aee6'],
  git: ['#f05032', '#fbbf24'],
  laravel: ['#ff2d20', '#ff8a65']
};
const FALLBACK = ['#ffd93d', '#ffb703'];

/* ---------- عشوائية حتمية ---------- */
function hash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- مفاهيم الدروس: كلمة مفتاحية → رمز ---------- */
const CONCEPTS = [
  [/async|promise|await|concurren|thread|event loop|غير متزامن|تزامن/, 'async'],
  [/security|auth|sanctum|csrf|password|encrypt|hash|threat|vulnerab|أمان|مصادقة/, 'shield'],
  [/test|phpunit|pest|assert|اختبار/, 'test'],
  [/database|migration|eloquent|query|sql|model|relation|قاعدة بيانات/, 'db'],
  [/cache|redis|memo|كاش|تخزين مؤقت/, 'cache'],
  [/queue|job|worker|schedule|task|طابور|مهمة/, 'queue'],
  [/route|routing|middleware|controller|request|response|http|rest|api/, 'route'],
  [/component|props|hook|state|render|jsx|تفاعل|مكون/, 'ui'],
  [/type|cast|coercion|union|enum|نوع|تحويل/, 'types'],
  [/function|closure|callback|arrow|دالة|وسيط/, 'fn'],
  [/class|object|oop|inherit|interface|trait|كائن|صنف/, 'class'],
  [/array|collection|map|set|list|مصفوفة|قائمة/, 'array'],
  [/string|regex|text|slug|نص|نصوص/, 'string'],
  [/number|math|float|int|digit|رقم|أرقام/, 'number'],
  [/error|exception|throw|debug|log|خطأ|استثناء/, 'error'],
  [/file|upload|storage|stream|filesystem|ملف|تخزين/, 'file'],
  [/config|env|install|deploy|setup|إعداد|تثبيت/, 'config'],
  [/event|listener|observer|emit|حدث/, 'event'],
  [/form|validat|input|نموذج|تحقق/, 'form'],
  [/performance|optim|speed|cache warm|أداء|تحسين/, 'perf'],
  [/git|branch|commit|merge|diff|فرع|دمج/, 'branch'],
  [/intro|overview|start|about|what is|مقدمة|تعريف|بداية/, 'compass'],
  [/session|cookie|state management|جلسة/, 'session'],
  [/json|xml|parse|serializ/, 'data'],
  [/module|package|import|export|حزمة|وحدة/, 'module']
];

function conceptOf(lesson) {
  const t = ((lesson.title && (lesson.title.en + ' ' + (lesson.title.ar || ''))) || '') + ' ' + (lesson.id || '');
  const low = t.toLowerCase();
  for (const [re, key] of CONCEPTS) if (re.test(low)) return key;
  return 'node';
}

/* ---------- مكتبة الرموز: كل رمز طبقات جوه مربع 64 ---------- */
const ICONS = {
  async: `<path class="a-draw" d="M14 40a12 12 0 0 1 12-12h12"/><path class="a-draw" d="M50 24a12 12 0 0 1-12 12H26"/><path d="M34 22l6 6-6 6"/><path d="M30 34l-6 6 6 6"/><circle cx="32" cy="32" r="22" opacity=".25"/>`,
  shield: `<path class="a-draw" d="M32 10l16 6v14c0 11-7 19-16 24-9-5-16-13-16-24V16z"/><path d="M25 32l5 5 10-11"/><circle cx="32" cy="32" r="24" opacity=".18"/>`,
  test: `<rect class="a-draw" x="14" y="14" width="36" height="36" rx="8"/><path d="M23 33l6 6 13-15"/><path d="M14 24h8M14 40h8" opacity=".5"/>`,
  db: `<ellipse class="a-draw" cx="32" cy="18" rx="16" ry="6"/><path d="M16 18v28c0 3 7 6 16 6s16-3 16-6V18"/><path d="M16 32c0 3 7 6 16 6s16-3 16-6" opacity=".65"/>`,
  cache: `<path class="a-draw" d="M16 24l16-8 16 8-16 8z"/><path d="M16 32l16 8 16-8" opacity=".7"/><path d="M16 40l16 8 16-8" opacity=".45"/>`,
  queue: `<path class="a-draw" d="M18 22h22l-5-5"/><path d="M18 32h28l-5-5" opacity=".75"/><path d="M18 42h22l-5-5" opacity=".5"/><circle cx="48" cy="22" r="3"/>`,
  route: `<circle cx="16" cy="18" r="5"/><circle cx="48" cy="46" r="5"/><path class="a-draw" d="M21 18h14a8 8 0 0 1 8 8v12"/><path d="M40 36l3 6 3-6" opacity=".8"/>`,
  ui: `<rect class="a-draw" x="12" y="12" width="26" height="26" rx="6"/><rect x="30" y="30" width="22" height="22" rx="6" opacity=".7"/><circle cx="25" cy="25" r="4"/>`,
  types: `<path class="a-draw" d="M14 20h20M24 20v24"/><path d="M40 22v20M40 22h8M40 32h6" opacity=".8"/><path d="M14 48h18" opacity=".5"/>`,
  fn: `<rect class="a-draw" x="12" y="16" width="40" height="32" rx="9"/><path d="M22 32h14"/><path d="M32 26l7 6-7 6"/><circle cx="20" cy="32" r="2.5"/>`,
  class: `<path class="a-draw" d="M32 12l18 10v20L32 52 14 42V22z"/><path d="M14 22l18 10 18-10M32 32v20" opacity=".65"/><circle cx="32" cy="12" r="3"/>`,
  array: `<g opacity=".9"><rect class="a-draw" x="12" y="24" width="8" height="16" rx="2"/><rect x="24" y="24" width="8" height="16" rx="2" opacity=".8"/><rect x="36" y="24" width="8" height="16" rx="2" opacity=".6"/><rect x="48" y="24" width="6" height="16" rx="2" opacity=".4"/></g>`,
  string: `<path class="a-draw" d="M20 20c-5 0-8 4-8 9s3 8 7 8c3 0 5-2 5-5s-2-5-5-5"/><path d="M44 20c5 0 8 4 8 9s-3 8-7 8c-3 0-5-2-5-5s2-5 5-5" opacity=".8"/>`,
  number: `<path class="a-draw" d="M24 14l-4 36M40 14l-4 36M14 26h36M12 40h36"/>`,
  error: `<path class="a-draw" d="M32 12l20 36H12z"/><path d="M32 26v10"/><circle cx="32" cy="42" r="1.6" fill="currentColor" stroke="none"/>`,
  file: `<path class="a-draw" d="M18 12h20l10 10v30H18z"/><path d="M38 12v10h10" opacity=".8"/><path d="M24 32h16M24 40h12" opacity=".6"/>`,
  config: `<path class="a-draw" d="M16 20h32M16 32h32M16 44h32" opacity=".5"/><circle cx="26" cy="20" r="4"/><circle cx="40" cy="32" r="4"/><circle cx="30" cy="44" r="4"/>`,
  event: `<circle class="a-draw" cx="32" cy="32" r="6"/><circle cx="32" cy="32" r="13" opacity=".55"/><circle cx="32" cy="32" r="20" opacity=".3"/><circle cx="32" cy="32" r="26" opacity=".15"/>`,
  form: `<rect class="a-draw" x="14" y="12" width="36" height="40" rx="6"/><path d="M22 24h20M22 32h20" opacity=".6"/><path d="M22 42l4 4 8-9"/>`,
  perf: `<path class="a-draw" d="M14 44a18 18 0 1 1 36 0"/><path d="M32 44l12-12"/><circle cx="32" cy="44" r="3"/>`,
  branch: `<circle cx="20" cy="16" r="4"/><circle cx="20" cy="48" r="4"/><circle cx="44" cy="30" r="4"/><path class="a-draw" d="M20 20v24"/><path d="M20 26c0 8 24 0 24 4" opacity=".8"/>`,
  compass: `<circle class="a-draw" cx="32" cy="32" r="20"/><path d="M32 14l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" opacity=".9"/>`,
  session: `<rect class="a-draw" x="14" y="18" width="36" height="28" rx="7"/><path d="M22 30h20M22 38h12" opacity=".6"/><circle cx="44" cy="38" r="3"/>`,
  data: `<path class="a-draw" d="M18 20l-6 12 6 12"/><path d="M46 20l6 12-6 12"/><path d="M28 18l-4 28M40 18l-4 28" opacity=".55"/>`,
  module: `<rect class="a-draw" x="12" y="12" width="16" height="16" rx="4"/><rect x="36" y="12" width="16" height="16" rx="4" opacity=".8"/><rect x="12" y="36" width="16" height="16" rx="4" opacity=".6"/><path d="M28 20h8M20 28v8" opacity=".7"/>`,
  node: `<circle cx="18" cy="20" r="5"/><circle cx="46" cy="20" r="5"/><circle cx="32" cy="46" r="5"/><path class="a-draw" d="M23 20h18M21 24l9 18M43 24l-9 18"/>`
};

const W = 360, H = 150;

/* ---------- لوحة الدرس ---------- */
export function lessonArt(lesson, opts = {}) {
  const tech = opts.tech || String(lesson.id || '').split('/')[0] || 'js';
  const section = opts.section || (String(lesson.id || '').split('/')[1] || 'intro');
  const level = Math.min(4, Math.max(1, lesson.level || 1));
  const [c1, c2] = PALETTE[tech] || FALLBACK;
  const concept = conceptOf(lesson);
  const seed = hash(String(lesson.id || '') + '|' + section + '|' + level + '|' + concept);
  const r = rng(seed);
  const uid = 'a' + (seed % 100000).toString(36);

  const ticks = 10 + level * 6;
  const tickG = [];
  for (let i = 0; i < ticks; i++) {
    const y = 18 + (i * (H - 36)) / (ticks - 1);
    const len = 6 + (r() > 0.7 ? 8 : 0);
    tickG.push(`<path d="M${W - 20 - len} ${Math.round(y)}H${W - 20}"/>`);
  }
  const orbits = 1 + level;
  const orbitG = Array.from({ length: orbits }, (_, i) => {
    const rad = 30 + i * 14 + Math.round(r() * 6);
    return `<circle cx="${Math.round(104 + r() * 8)}" cy="${H / 2}" r="${rad}" opacity="${(0.3 - i * 0.07).toFixed(2)}"/>`;
  }).join('');
  const sparks = Array.from({ length: 3 + level }, () => {
    const x = Math.round(150 + r() * (W - 210));
    const y = Math.round(20 + r() * (H - 40));
    return `<circle class="a-node" cx="${x}" cy="${y}" r="${(1.4 + r() * 1.8).toFixed(1)}" style="animation-delay:${(r() * 2).toFixed(2)}s"/>`;
  }).join('');

  const px = [[196, 112], [246, 74], [300, 100], [342, 58]];
  let flow = 'M' + px[0][0] + ' ' + px[0][1];
  for (let i = 1; i < px.length; i++) {
    const [ax, ay] = px[i - 1], [bx, by] = px[i];
    flow += ' Q' + Math.round((ax + bx) / 2) + ' ' + Math.round(ay - 24) + ' ' + bx + ' ' + by;
  }

  return `<svg class="art art-lesson" viewBox="0 0 ${W} ${H}" role="img" aria-label="رسم توضيحي للدرس" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="${uid}g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
    </linearGradient>
    <radialGradient id="${uid}h" cx="24%" cy="50%" r="58%">
      <stop offset="0" stop-color="${c1}" stop-opacity=".22"/><stop offset="1" stop-color="${c1}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#${uid}h)"/>
  <g stroke="url(#${uid}g)" stroke-width="1" fill="none" opacity=".38">
    ${Array.from({ length: orbits }, (_, i) => `<circle cx="86" cy="${H / 2}" r="${44 + i * 16}" opacity="${(0.5 - i * 0.12).toFixed(2)}"/>`).join('')}
  </g>
  <g stroke="url(#${uid}g)" stroke-width="1.2" opacity=".34" fill="none" stroke-linecap="round">${tickG.join('')}</g>
  <g fill="none" stroke="url(#${uid}g)" stroke-width="1.8" stroke-linecap="round" opacity=".85">
    <path class="a-draw" d="${flow}"/>
  </g>
  <g fill="url(#${uid}g)">
    ${px.map(([x, y], i) => `<circle class="a-node" cx="${x}" cy="${y}" r="${i === 0 ? 4 : 3}" style="animation-delay:${(i * 0.3).toFixed(2)}s"/>`).join('')}
    ${sparks}
  </g>
  <g transform="translate(52 27) scale(1.06)" fill="none" stroke="url(#${uid}g)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    ${ICONS[concept] || ICONS.node}
  </g>
</svg>`;
}

/* ---------- الرئيسية ---------- */
export function heroArt() {
  const uid = 'hero';
  const nodes = [[36, 200], [118, 150], [196, 176], [268, 96], [340, 62], [396, 128]];
  const path = `M36 200C84 200 90 150 118 150M118 150C160 150 168 176 196 176M196 176C236 176 240 96 268 96M268 96C300 96 312 62 340 62M340 62C368 62 376 110 396 128`;
  return `<svg class="art art-hero" viewBox="0 0 420 240" role="img" aria-label="خريطة تعلم: مسارات بتوصل لعُقد" aria-hidden="true">
  <defs>
    <linearGradient id="${uid}g" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="#ffd93d"/><stop offset="1" stop-color="#ffb703"/>
    </linearGradient>
  </defs>
  <g stroke="currentColor" opacity=".1">${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${16 + i * 30}H420"/>`).join('')}${Array.from({ length: 11 }, (_, i) => `<path d="M${14 + i * 40} 0V240"/>`).join('')}</g>
  <g fill="none" stroke="url(#${uid}g)" stroke-width="2.2" stroke-linecap="round">
    <path class="a-draw" d="${path}"/>
    <path class="a-draw" d="M36 200C96 200 104 216 168 214C232 212 268 150 340 140" opacity=".35" style="animation-delay:.5s"/>
  </g>
  <g fill="url(#${uid}g)">
    ${nodes.map(([x, y], i) => `<circle class="a-node" cx="${x}" cy="${y}" r="${i === 0 || i === 5 ? 5 : 3.6}" style="animation-delay:${(i * 0.28).toFixed(2)}s"/>`).join('')}
  </g>
  <g class="a-float" fill="none" stroke="url(#${uid}g)" stroke-width="1.7" opacity=".85" transform="translate(348 196)">
    <circle r="15"/><path d="M0 -15V0L10 7"/>
  </g>
  <g class="a-float" fill="none" stroke="url(#${uid}g)" stroke-width="1.5" opacity=".55" transform="translate(72 74)" style="animation-delay:1.2s">
    <path d="M-12 -8 L0 0 L-12 8"/><path d="M2 -8 L14 0 L2 8"/>
  </g>
</svg>`;
}

/* ---------- الحالات الفارغة ---------- */
export function emptyArt(kind) {
  const map = {
    notes: ['مفيش ملاحظات', ICONS.session],
    bm: ['مفيش دروس محفوظة', `<path class="a-draw" d="M32 12l16 7v22l-16 11-16-11V19z"/><path d="M32 12v40" opacity=".5"/>`],
    review: ['مفيش مراجعة مستحقة', ICONS.perf],
    search: ['مفيش نتايج', `<circle class="a-draw" cx="28" cy="28" r="15"/><path d="M39 39l11 11"/>`],
    offline: ['مفيش اتصال', `<path class="a-draw" d="M14 28c10-11 26-16 36-16"/><path d="M20 38c8-7 18-10 26-10" opacity=".7"/><path d="M28 46h.1" opacity=".5"/><path d="M12 12l40 40" opacity=".45"/>`]
  };
  const [label, paths] = map[kind] || map.notes;
  const uid = 'e' + hash(kind).toString(36);
  return `<svg class="art art-empty" viewBox="0 0 64 64" role="img" aria-label="${label}">
  <defs><linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="var(--ac)"/><stop offset="1" stop-color="var(--ac2)"/></linearGradient></defs>
  <circle cx="32" cy="32" r="29" fill="none" stroke="url(#${uid})" stroke-width="1" opacity=".22"/>
  <g fill="none" stroke="url(#${uid})" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
  <circle class="a-node" cx="52" cy="14" r="2.4" fill="var(--ac)" stroke="none"/>
</svg>`;
}

/* ---------- رمز صغير لقسم ---------- */
export function sectionArt(techId, sectionKey, conceptHint) {
  const [c1, c2] = PALETTE[techId] || FALLBACK;
  const seed = hash(techId + '|' + sectionKey);
  const key = conceptHint && ICONS[conceptHint] ? conceptHint : (CONCEPTS.find(([re]) => re.test(String(sectionKey).toLowerCase())) || [, 'node'])[1];
  const uid = 's' + (seed % 10000).toString(36);
  return `<svg class="art art-sec" viewBox="0 0 64 64" aria-hidden="true">
    <defs><linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
    <g fill="none" stroke="url(#${uid})" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" transform="translate(4 4) scale(.875)">
      ${ICONS[key] || ICONS.node}
    </g>
  </svg>`;
}

/* ---------- بصمة التركيب (للتحقق إن كل درس مختلف) ---------- */
export function signature(lesson, opts) {
  return hash(lessonArt(lesson, opts).replace(/\s+/g, ' ')).toString(36);
}

export { conceptOf };
