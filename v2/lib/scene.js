// نظام الشخصيات: مساعد كرتوني ثابت الهوية (اسمه «نون») + مشهد لكل درس.
// الشخصية واحدة، وبتتغير وضعيتها وتعبيرها، ومعاها عنصر حقيقي من موضوع الدرس (كروت أنواع، ماكينة دالة، كراتين، قاعدة بيانات...).
// كل حاجة SVG مرسومة بإيد، بدون أي مكتبة، ومحسوبة حتمياً من هوية الدرس.

import { conceptOf, lessonArt as geometricLessonArt } from './art.js';

/* ---------- الألوان ---------- */
const PALETTE = {
  js: ['#f7df1e', '#ffc93c'],
  php: ['#8f9ad6', '#b8a7f2'],
  python: ['#4b8bbe', '#ffd43b'],
  django: ['#2fa37a', '#6fd6a8'],
  react: ['#61dafb', '#9be7ff'],
  node: ['#68a063', '#a3d977'],
  next: ['#c9ced6', '#eef1f6'],
  wp: ['#3b8fb5', '#86c5e0'],
  git: ['#f05032', '#ffa07a'],
  laravel: ['#ff2d20', '#ff8a65']
};
const FALLBACK = ['#ffd93d', '#ffb703'];
const INK = '#0e1725';

function hash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

/* ---------- العناصر الحقيقية اللي الشخصية بتشتغل بيها ---------- */
const PROPS = {
  cards: c => `
  <g transform="rotate(-8)">
    <rect x="-72" y="-50" width="48" height="58" rx="10" fill="#fbfcff" stroke="${INK}" stroke-width="3.6"/>
    <path d="M-72 -40a10 10 0 0 1 10-10h28a10 10 0 0 1 10 10v7h-48z" fill="${c[1]}" stroke="${INK}" stroke-width="3.6"/>
    <text x="-48" y="0" text-anchor="middle" font-size="16" font-weight="700" fill="${INK}" font-family="ui-monospace,Menlo,monospace">int</text>
  </g>
  <g>
    <rect x="-20" y="-62" width="48" height="58" rx="10" fill="#fbfcff" stroke="${INK}" stroke-width="3.6"/>
    <path d="M-20 -52a10 10 0 0 1 10-10h28a10 10 0 0 1 10 10v7h-48z" fill="${c[0]}" stroke="${INK}" stroke-width="3.6"/>
    <text x="4" y="-12" text-anchor="middle" font-size="16" font-weight="700" fill="${INK}" font-family="ui-monospace,Menlo,monospace">str</text>
  </g>
  <g transform="rotate(7)">
    <rect x="32" y="-44" width="48" height="58" rx="10" fill="#fbfcff" stroke="${INK}" stroke-width="3.6"/>
    <path d="M32 -34a10 10 0 0 1 10-10h28a10 10 0 0 1 10 10v7H32z" fill="${c[1]}" stroke="${INK}" stroke-width="3.6"/>
    <text x="56" y="4" text-anchor="middle" font-size="15" font-weight="700" fill="${INK}" font-family="ui-monospace,Menlo,monospace">bool</text>
  </g>`,
  machine: c => `
  <rect x="-64" y="-70" width="124" height="68" rx="15" fill="#e9eef7" stroke="${INK}" stroke-width="3.8"/>
  <path d="M-38 -70 L-24 -92 H20 L34 -70" fill="${c[1]}" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
  <rect x="-52" y="-62" width="16" height="8" rx="4" fill="${c[0]}" opacity=".55"/>
  <circle cx="2" cy="-36" r="16" fill="${c[0]}" stroke="${INK}" stroke-width="3.6"/>
  <path d="M-6 -36h16M2 -44v16" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M64 -36 H100" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/>
  <path d="M92 -45l9 9-9 9" fill="none" stroke="${INK}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M-100 -33 H-72" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/>
  <path d="M-81 -42l-9 9 9 9" fill="none" stroke="${INK}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  crates: c => `
  <g>
    <rect x="-78" y="-44" width="48" height="46" rx="8" fill="${c[0]}" stroke="${INK}" stroke-width="3.6"/>
    <path d="M-78 -32h48" stroke="${INK}" stroke-width="3" opacity=".45"/>
    <circle cx="-68" cy="-38" r="1.8" fill="${INK}" opacity=".5"/><circle cx="-40" cy="-38" r="1.8" fill="${INK}" opacity=".5"/>
    <text x="-54" y="-16" text-anchor="middle" font-size="16" font-weight="700" fill="${INK}" font-family="ui-monospace,Menlo,monospace">0</text>
  </g>
  <g>
    <rect x="-22" y="-44" width="48" height="46" rx="8" fill="${c[1]}" stroke="${INK}" stroke-width="3.6"/>
    <path d="M-22 -32h48" stroke="${INK}" stroke-width="3" opacity=".45"/>
    <circle cx="-12" cy="-38" r="1.8" fill="${INK}" opacity=".5"/><circle cx="16" cy="-38" r="1.8" fill="${INK}" opacity=".5"/>
    <text x="2" y="-16" text-anchor="middle" font-size="16" font-weight="700" fill="${INK}" font-family="ui-monospace,Menlo,monospace">1</text>
  </g>
  <g>
    <rect x="34" y="-44" width="48" height="46" rx="8" fill="${c[0]}" stroke="${INK}" stroke-width="3.6" opacity=".85"/>
    <path d="M34 -32h48" stroke="${INK}" stroke-width="3" opacity=".45"/>
    <circle cx="44" cy="-38" r="1.8" fill="${INK}" opacity=".5"/><circle cx="72" cy="-38" r="1.8" fill="${INK}" opacity=".5"/>
    <text x="58" y="-16" text-anchor="middle" font-size="16" font-weight="700" fill="${INK}" font-family="ui-monospace,Menlo,monospace">2</text>
  </g>`,
  laptop: c => `
  <path d="M-62 -20 H62 L70 18 H-70 Z" fill="${c[1]}" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
  <rect x="-52" y="-70" width="104" height="52" rx="8" fill="#101a28" stroke="${INK}" stroke-width="3.8"/>
  <path d="M-40 -57h34M-40 -48h54M-40 -39h24" stroke="${c[0]}" stroke-width="4.4" stroke-linecap="round"/>
  <path d="M-16 18h32" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/>`,
  book: c => `
  <path d="M0 -50c-18-9-38-10-56-4v66c18-6 38-5 56 4z" fill="#fbfcff" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
  <path d="M0 -50c18-9 38-10 56-4v66c-18-6-38-5-56 4z" fill="#f2f5fb" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
  <path d="M0 -50v66" stroke="${INK}" stroke-width="3.6"/>
  <path d="M-44 -38h28M-44 -27h28M-44 -16h20M16 -38h28M16 -27h28M16 -16h20" stroke="${c[0]}" stroke-width="3.4" stroke-linecap="round"/>`,
  stack: c => `
  <rect x="-42" y="-16" width="84" height="16" rx="5" fill="${c[0]}" stroke="${INK}" stroke-width="3.2"/>
  <rect x="-38" y="-32" width="76" height="16" rx="5" fill="${c[1]}" stroke="${INK}" stroke-width="3.2"/>
  <rect x="-32" y="-48" width="64" height="16" rx="5" fill="#fbfcff" stroke="${INK}" stroke-width="3.2"/>`,
  db: c => `
  <ellipse cx="0" cy="-64" rx="46" ry="15" fill="${c[1]}" stroke="${INK}" stroke-width="3.8"/>
  <path d="M-46 -64v56c0 9 21 15 46 15s46-6 46-15v-56" fill="${c[0]}" stroke="${INK}" stroke-width="3.8"/>
  <path d="M-46 -36c0 9 21 15 46 15s46-6 46-15" fill="none" stroke="${INK}" stroke-width="3.4" opacity=".8"/>`,
  gear: c => `
  <path d="M0 -62l11 5 9-7 9 11 12 1 2 12 10 8-6 11 4 12-11 6-4 12-12-1-9 9-10-7-12 3-5-12-11-5 4-12-7-10 10-8z" fill="${c[0]}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <circle cx="0" cy="-15" r="16" fill="${c[1]}" stroke="${INK}" stroke-width="3.6"/>`,
  bug: c => `
  <ellipse cx="0" cy="-22" rx="32" ry="27" fill="${c[0]}" stroke="${INK}" stroke-width="3.8"/>
  <path d="M0 -49v50" stroke="${INK}" stroke-width="3.4" opacity=".7"/>
  <path d="M-32 -34h-16M-32 -16h-16M-29 -45l-13-9M32 -34h16M32 -16h16M29 -45l13-9M-11 -49l-7-13M11 -49l7-13" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`,
  shield: c => `
  <path d="M0 -68l44 15v28c0 24-20 39-44 50-24-11-44-26-44-50v-28z" fill="${c[0]}" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
  <path d="M-17 -13l13 13 24-28" fill="none" stroke="#fbfcff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  key: c => `
  <rect x="6" y="-58" width="48" height="50" rx="9" fill="${c[1]}" stroke="${INK}" stroke-width="3.8"/>
  <path d="M17 -58v-9a13 13 0 0 1 26 0v9" fill="none" stroke="${INK}" stroke-width="3.8"/>
  <circle cx="30" cy="-33" r="5.5" fill="${INK}"/>
  <circle cx="-36" cy="-10" r="18" fill="none" stroke="${INK}" stroke-width="6.5"/>
  <path d="M-23 -2l38 14M6 4l-7 13M-4 1l-7 13" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/>`,
  magnifier: c => `
  <rect x="-64" y="-62" width="72" height="68" rx="9" fill="#fbfcff" stroke="${INK}" stroke-width="3.8"/>
  <path d="M-52 -44h38M-52 -30h38M-52 -16h24" stroke="${c[0]}" stroke-width="4.4" stroke-linecap="round"/>
  <circle cx="20" cy="-16" r="26" fill="rgba(255,255,255,.22)" stroke="${INK}" stroke-width="5.5"/>
  <path d="M38 4l22 22" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`,
  cloud: c => `
  <path d="M-44 -16a20 20 0 0 1 7-33 24 24 0 0 1 46-6 19 19 0 0 1 13 32z" fill="${c[1]}" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
  <path d="M-6 -4v30" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/>
  <path d="M-17 18l11 13 11-13" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  branch: c => `
  <path d="M-36 30V-44" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/>
  <path d="M-36 6c0-18 44-6 44-28" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/>
  <circle cx="-36" cy="-48" r="9" fill="${c[0]}" stroke="${INK}" stroke-width="3.6"/>
  <circle cx="-36" cy="30" r="9" fill="${c[1]}" stroke="${INK}" stroke-width="3.6"/>
  <circle cx="8" cy="-26" r="9" fill="${c[0]}" stroke="${INK}" stroke-width="3.6"/>`,
  route: c => `
  <path d="M-62 18C-34 18-42-34-9-34S28 14 56-16" fill="none" stroke="${INK}" stroke-width="4.4" stroke-dasharray="10 9" stroke-linecap="round"/>
  <path d="M-62 4a13 13 0 1 1 0 26 13 13 0 0 1 0-26z" fill="${c[0]}" stroke="${INK}" stroke-width="3.6"/>
  <path d="M56 -50a13 13 0 1 1 0 26 13 13 0 0 1 0-26z" fill="${c[1]}" stroke="${INK}" stroke-width="3.6"/>`,
  terminal: c => `
  <rect x="-70" y="-62" width="140" height="88" rx="11" fill="#101a28" stroke="${INK}" stroke-width="3.8"/>
  <path d="M-70 -42h140" stroke="${INK}" stroke-width="3.6"/>
  <circle cx="-54" cy="-52" r="4.4" fill="${c[0]}"/><circle cx="-39" cy="-52" r="4.4" fill="${c[1]}" opacity=".7"/><circle cx="-24" cy="-52" r="4.4" fill="#fbfcff" opacity=".5"/>
  <path d="M-54 -24l13 9-13 9" fill="none" stroke="${c[0]}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M-30 -6h36" stroke="${c[0]}" stroke-width="4.4" stroke-linecap="round"/>
  <rect class="sc-cursor" x="-26" y="-33" width="11" height="18" fill="${c[1]}"/>`,
  spark: c => `
  <path d="M4 -68L-30 -8h24l-11 50 42-61H-4z" fill="${c[0]}" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
  <path d="M-62 -48h15M-66 -22h11M-60 4h15" stroke="${c[1]}" stroke-width="4.4" stroke-linecap="round"/>`,
  bubble: c => `
  <path d="M-64 -58h92a13 13 0 0 1 13 13v28a13 13 0 0 1-13 13H-22l-20 18v-18h-22a13 13 0 0 1-13-13v-28a13 13 0 0 1 13-13z" fill="${c[1]}" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
  <path d="M-50 -38h62M-50 -22h40" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/>
  <path d="M38 -6h48a11 11 0 0 1 11 11v18a11 11 0 0 1-11 11H68l-13 13V34H38a11 11 0 0 1-11-11V5a11 11 0 0 1 11-11z" fill="${c[0]}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>`,
  tree: c => `
  <rect x="-68" y="-64" width="56" height="44" rx="8" fill="${c[1]}" stroke="${INK}" stroke-width="3.6"/>
  <path d="M-62 -64h20l7 9h-27z" fill="${c[0]}" stroke="${INK}" stroke-width="3.6"/>
  <rect x="-34" y="-10" width="58" height="42" rx="8" fill="#fbfcff" stroke="${INK}" stroke-width="3.6"/>
  <path d="M-18 4h28M-18 18h20" stroke="${c[0]}" stroke-width="3.6" stroke-linecap="round"/>
  <path d="M-40 -20v-16h-20" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`,
  doc: c => `
  <path d="M-44 -68h62l28 28v76h-90z" fill="#fbfcff" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
  <path d="M18 -68v28h28" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M-28 -24h52M-28 -6h52M-28 12h32" stroke="${c[0]}" stroke-width="4.4" stroke-linecap="round"/>`
};

/* ---------- موضوع الدرس → مشهد ---------- */
const SCENES = {
  types:   { prop: 'cards',     pose: 'present', mood: 'curious',   line: 'كل قيمة ليها نوع' },
  fn:      { prop: 'machine',   pose: 'present', mood: 'happy',     line: 'مدخل جوه، ناتج بره' },
  array:   { prop: 'crates',    pose: 'cheer',   mood: 'happy',     line: 'الترتيب بيفرق' },
  db:      { prop: 'db',        pose: 'inspect', mood: 'focused',   line: 'البيانات محفوظة هنا' },
  queue:   { prop: 'crates',    pose: 'push',    mood: 'focused',   line: 'واحد ورا التاني' },
  route:   { prop: 'route',     pose: 'present', mood: 'happy',     line: 'الطلب بيروح فين؟' },
  ui:      { prop: 'laptop',    pose: 'type',    mood: 'focused',   line: 'نبني الواجهة' },
  class:   { prop: 'tree',      pose: 'present', mood: 'curious',   line: 'كل حاجة ليها أصل' },
  error:   { prop: 'bug',       pose: 'inspect', mood: 'surprised', line: 'فيه باج هنا!' },
  shield:  { prop: 'shield',    pose: 'present', mood: 'focused',   line: 'البيانات في أمان' },
  key:     { prop: 'key',       pose: 'present', mood: 'curious',   line: 'مفتاح الدخول' },
  test:    { prop: 'terminal',  pose: 'type',    mood: 'focused',   line: 'الاختبار عدّى' },
  config:  { prop: 'gear',      pose: 'build',   mood: 'focused',   line: 'إعدادات منظمة' },
  perf:    { prop: 'spark',     pose: 'cheer',   mood: 'surprised', line: 'أسرع بكتير' },
  cache:   { prop: 'db',        pose: 'present', mood: 'happy',     line: 'محفوظ للاستخدام' },
  file:    { prop: 'doc',       pose: 'read',    mood: 'focused',   line: 'الملف اتقرا' },
  string:  { prop: 'doc',       pose: 'read',    mood: 'happy',     line: 'نص بيتعالج' },
  number:  { prop: 'machine',   pose: 'present', mood: 'focused',   line: 'حساب بالظبط' },
  event:   { prop: 'bubble',    pose: 'present', mood: 'surprised', line: 'حصل حدث' },
  session: { prop: 'key',       pose: 'present', mood: 'curious',   line: 'الجلسة محفوظة' },
  form:    { prop: 'doc',       pose: 'type',    mood: 'focused',   line: 'تحقق من المدخلات' },
  module:  { prop: 'tree',      pose: 'present', mood: 'happy',     line: 'حزم مترابطة' },
  data:    { prop: 'doc',       pose: 'read',    mood: 'curious',   line: 'بيانات مقروءة' },
  branch:  { prop: 'branch',    pose: 'present', mood: 'happy',     line: 'فرع جديد' },
  async:   { prop: 'cloud',     pose: 'cheer',   mood: 'happy',     line: 'شغال في الخلفية' },
  compass: { prop: 'book',      pose: 'read',    mood: 'curious',   line: 'نبدأ من هنا' },
  node:    { prop: 'book',      pose: 'read',    mood: 'happy',     line: 'خطوة جديدة' }
};

/* ---------- الشخصية (نون) ----------
   شبكة الوحدات: رأس ١١٦×١٠٤ في (٩٢..٢٠٨ ، ٣٤..١٣٨)، جسم من ١٢٤ لـ٢٠٦، الأرض ٢١٤. */
const ARMS = {
  present: { l: 12, r: -108 },
  think:   { l: 4, r: 116 },
  type:    { l: 28, r: -28 },
  read:    { l: 52, r: -52 },
  cheer:   { l: 146, r: -146 },
  push:    { l: 20, r: -94 },
  inspect: { l: 8, r: -126 },
  build:   { l: 14, r: -100 },
  sleep:   { l: 3, r: -3 }
};

function face(mood, c) {
  const brow = {
    happy:     'M112 60q11-7 22-3M166 57q11-5 22 3',
    curious:   'M112 58q11-8 22-3M166 52q11-7 22 0',
    focused:   'M112 58q11-3 22 3M166 61q11-5 22-3',
    surprised: 'M112 54q11-9 22-3M166 52q11-7 22-3',
    sleepy:    'M112 65q11 3 22 0M166 65q11 3 22 0'
  }[mood] || 'M112 60q11-7 22-3M166 57q11-5 22 3';
  const mouth = {
    happy:     `<path d="M136 108q14 13 28 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
    curious:   `<ellipse cx="150" cy="112" rx="6" ry="7.5" fill="${INK}"/>`,
    focused:   `<path d="M138 112h24" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
    surprised: `<ellipse cx="150" cy="113" rx="8" ry="10" fill="${INK}"/>`,
    sleepy:    `<path d="M139 111q11 7 22 0" fill="none" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/>`
  }[mood] || '';
  const pr = mood === 'surprised' ? 9 : mood === 'sleepy' ? 5.5 : 8;
  const lid = mood === 'sleepy' ? 0.4 : 1;
  const px = mood === 'curious' ? 3 : 0;
  return `
  <g class="sc-eyes">
    <ellipse cx="128" cy="86" rx="17" ry="18" fill="#fbfcff" stroke="${INK}" stroke-width="3.4"/>
    <ellipse cx="172" cy="86" rx="17" ry="18" fill="#fbfcff" stroke="${INK}" stroke-width="3.4"/>
    <g style="opacity:${lid}">
      <circle cx="${132 + px}" cy="88" r="${pr}" fill="${INK}"/>
      <circle cx="${176 + px}" cy="88" r="${pr}" fill="${INK}"/>
      <circle cx="${134.5 + px}" cy="83" r="2.6" fill="#fbfcff"/>
      <circle cx="${178.5 + px}" cy="83" r="2.6" fill="#fbfcff"/>
    </g>
  </g>
  <path d="${brow}" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
  ${mouth}
  <ellipse cx="106" cy="102" rx="8.5" ry="5" fill="#ff8fa3" opacity=".38"/>
  <ellipse cx="194" cy="102" rx="8.5" ry="5" fill="#ff8fa3" opacity=".38"/>`;
}

function arm(side, deg, c) {
  const x = side === 'l' ? 114 : 186;
  const dx = side === 'l' ? -9 : 9;
  return `<g style="transform-box:fill-box;transform-origin:50% 0;transform:rotate(${deg}deg)">
    <g class="sc-armsway" style="transform-box:fill-box;transform-origin:50% 0">
      <path d="M${x} 166q${dx} 17 ${dx * 0.7} 33" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/>
      <path d="M${x} 166q${dx} 17 ${dx * 0.7} 33" fill="none" stroke="${c[0]}" stroke-width="10.5" stroke-linecap="round"/>
      <circle cx="${x + dx * 0.7}" cy="${199}" r="9.5" fill="${c[1]}" stroke="${INK}" stroke-width="3.4"/>
    </g>
  </g>`;
}

function chara(c, mood, pose, tilt) {
  const a = ARMS[pose] || ARMS.present;
  return `<g class="sc-char" transform="rotate(${tilt} 150 214)">
  <g class="sc-breathe">
    <g class="sc-hop">
      <ellipse cx="150" cy="216" rx="56" ry="8" fill="${INK}" opacity=".15"/>
      <rect x="122" y="198" width="24" height="18" rx="8" fill="${INK}"/>
      <rect x="154" y="198" width="24" height="18" rx="8" fill="${INK}"/>
      <path d="M108 202v-38a42 42 0 0 1 84 0v38z" fill="${c[0]}" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
      <path d="M120 178h60" stroke="${INK}" stroke-width="3" opacity=".16"/>
      ${arm('l', a.l, c)}
      ${arm('r', a.r, c)}
      <g class="sc-head">
        <path d="M150 36V22" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
        <circle class="sc-ant" cx="150" cy="15" r="8" fill="${c[1]}" stroke="${INK}" stroke-width="3.4"/>
        <rect x="92" y="34" width="116" height="104" rx="44" fill="${c[1]}" stroke="${INK}" stroke-width="4"/>
        <path d="M104 52a42 42 0 0 1 30-14" fill="none" stroke="#fbfcff" stroke-width="5" stroke-linecap="round" opacity=".4"/>
        ${face(mood, c)}
      </g>
    </g>
  </g>
</g>`;
}

function sidekick(c, x) {
  return `<g transform="translate(${x} 214) scale(.8)"><g class="sc-side" style="transform-box:fill-box;transform-origin:50% 100%">
    <ellipse cx="0" cy="14" rx="20" ry="4.5" fill="${INK}" opacity=".14"/>
    <path d="M-18 14v-16a18 18 0 0 1 36 0v16z" fill="${c[1]}" stroke="${INK}" stroke-width="3.4"/>
    <circle cx="-7" cy="-6" r="3.6" fill="${INK}"/><circle cx="7" cy="-6" r="3.6" fill="${INK}"/>
    <path d="M-6 3q6 5 12 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M-18 -4q-7 7-5 14M18 -4q7 7 5 14" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
  </g></g>`;
}

/* ---------- المشهد ---------- */
const W = 460, H = 230;

export function sceneFor(lesson, opts = {}) {
  const tech = opts.tech || String(lesson.id || '').split('/')[0] || 'js';
  const c = PALETTE[tech] || FALLBACK;
  const concept = opts.concept || conceptOf(lesson);
  const spec = SCENES[concept] || SCENES.node;
  const seed = hash(String(lesson.id || '') + '|' + concept);
  const uid = 'n' + (seed % 99991).toString(36);
  const tilt = ((seed >> 3) % 5) - 2;
  const sideX = 236 + ((seed >> 7) % 3) * 10;
  const withSide = (seed >> 11) % 3 !== 0;
  const propX = 356 + ((seed >> 13) % 3) * 6;
  const propY = 200;

  return `<figure class="scene" tabindex="0" role="button" aria-label="رسمة توضيحية متحركة: ${spec.line}">
  <svg class="art art-scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="${uid}s" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${c[0]}" stop-opacity=".26"/>
        <stop offset="1" stop-color="${c[0]}" stop-opacity=".02"/>
      </linearGradient>
      <radialGradient id="${uid}g" cx="34%" cy="48%" r="58%">
        <stop offset="0" stop-color="${c[1]}" stop-opacity=".34"/>
        <stop offset="1" stop-color="${c[1]}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="var(--card2)"/>
    <rect width="${W}" height="${H}" fill="url(#${uid}s)"/>
    <ellipse cx="150" cy="150" rx="200" ry="120" fill="url(#${uid}g)"/>
    <g opacity=".55">
      <path d="M28 52a13 13 0 0 1 4-22 16 16 0 0 1 30-4 12 12 0 0 1 7 22z" fill="${c[1]}" opacity=".4"/>
      <path d="M382 46a10 10 0 0 1 3-17 12 12 0 0 1 23-3 9 9 0 0 1 5 17z" fill="${c[0]}" opacity=".35"/>
    </g>
    <path d="M0 214c70-7 130 5 200 0s170-8 260-1" fill="none" stroke="${c[0]}" stroke-width="2.6" opacity=".3"/>
    <ellipse cx="72" cy="212" rx="46" ry="6" fill="${INK}" opacity=".1"/>
    <g transform="translate(72 208)"><g class="sc-prop" style="transform-box:fill-box;transform-origin:50% 100%">${PROPS.stack(c)}</g></g>
    <ellipse cx="${propX}" cy="204" rx="60" ry="7" fill="${INK}" opacity=".1"/>
    <g transform="translate(24 0)">${chara(c, spec.mood, spec.pose, tilt)}</g>
    ${withSide ? sidekick(c, sideX) : ''}
    <g transform="translate(${propX} ${propY})">
      <g class="sc-prop" style="transform-box:fill-box;transform-origin:50% 100%">${(PROPS[spec.prop] || PROPS.book)(c)}</g>
    </g>
  </svg>
  <figcaption class="bub"><span>${spec.line}</span></figcaption>
</figure>`;
}

/* ---------- الرئيسية ---------- */
export function heroArt() {
  const c = ['#ffd93d', '#ffb703'];
  const uid = 'hero';
  return `<figure class="scene scene-hero" tabindex="0" role="button" aria-label="نون بيذاكر معاك">
  <svg class="art art-hero" viewBox="0 0 380 250" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <radialGradient id="${uid}g" cx="46%" cy="48%" r="60%">
        <stop offset="0" stop-color="${c[1]}" stop-opacity=".34"/>
        <stop offset="1" stop-color="${c[1]}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="190" cy="160" rx="180" ry="115" fill="url(#${uid}g)"/>
    <path d="M0 216c60-7 120 5 190 0s130-7 190-1" fill="none" stroke="${c[0]}" stroke-width="2.6" opacity=".3"/>
    <g transform="translate(-16 2)">${chara(c, 'happy', 'cheer', 0)}</g>
    <g transform="translate(318 206)"><g class="sc-prop" style="transform-box:fill-box;transform-origin:50% 100%">${PROPS.laptop(c)}</g></g>
    <g transform="translate(52 208)"><g class="sc-prop" style="transform-box:fill-box;transform-origin:50% 100%">${PROPS.book(c)}</g></g>
  </svg>
  <figcaption class="bub"><span>أهلاً بيك، نبدأ؟</span></figcaption>
</figure>`;
}

/* ---------- اختيار المشهد للدروس ---------- */
// العينة: ٣ دروس من ٣ تقنيات. الباقي لسه على الرسم الهندسي لحد ما الاتجاه يتوافق عليه.
export const SAMPLE = new Set([
  'php/language-reference/types',
  'js/functions/closures',
  'python/data-structures/more-on-lists'
]);

export function lessonArt(lesson, opts = {}) {
  const id = String(lesson.id || '');
  if (SAMPLE.has(id)) return sceneFor(lesson, opts);
  return geometricLessonArt(lesson, opts);
}
