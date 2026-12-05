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
  <path d="M-28 -24h52M-28 -6h52M-28 12h32" stroke="${c[0]}" stroke-width="4.4" stroke-linecap="round"/>`,
  plant: c => `
  <path d="M-22 0h44l-6 -26h-32z" fill="${c[1]}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
  <path d="M-14 -26v-12" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M-14 -34c-16-2-22-14-20-26 14-2 22 8 20 26z" fill="${c[0]}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M-14 -34c14-4 20-16 16-26-12 0-18 10-16 26z" fill="${c[0]}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>`,
  coffee: c => `
  <path d="M-26 -44h52v26a14 14 0 0 1-14 14h-24a14 14 0 0 1-14-14z" fill="#fbfcff" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M26 -38h8a9 9 0 0 1 0 18h-8" fill="none" stroke="${INK}" stroke-width="3.4"/>
  <path d="M-14 -52c0-6 8-6 8-12M2 -52c0-6 8-6 8-12" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity=".55"/>
  <path d="M-26 -34h52" stroke="${c[0]}" stroke-width="5"/>`,
  folder: c => `
  <path d="M-52 -52h26l8 10h26v46a8 8 0 0 1-8 8h-52a8 8 0 0 1-8-8v-48a8 8 0 0 1 8-8z" fill="${c[1]}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M-60 -34h64" stroke="${INK}" stroke-width="3.2" opacity=".45"/>`,
  chart: c => `
  <path d="M-52 0h96M-52 0v-72" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
  <rect x="-42" y="-28" width="18" height="28" rx="4" fill="${c[0]}" stroke="${INK}" stroke-width="3.2"/>
  <rect x="-16" y="-46" width="18" height="46" rx="4" fill="${c[1]}" stroke="${INK}" stroke-width="3.2"/>
  <rect x="10" y="-64" width="18" height="64" rx="4" fill="${c[0]}" stroke="${INK}" stroke-width="3.2"/>`,
  clock: c => `
  <circle cx="0" cy="-36" r="34" fill="#fbfcff" stroke="${INK}" stroke-width="3.8"/>
  <circle cx="0" cy="-36" r="26" fill="none" stroke="${c[0]}" stroke-width="3" opacity=".5"/>
  <path d="M0 -36v-18M0 -36l14 8" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  <path d="M0 -2v6" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  rocket: c => `
  <path d="M0 -74c16 14 24 32 24 50 0 10-4 18-10 24h-28c-6-6-10-14-10-24 0-18 8-36 24-50z" fill="#fbfcff" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <circle cx="0" cy="-42" r="11" fill="${c[1]}" stroke="${INK}" stroke-width="3.4"/>
  <path d="M-24 -30l-14 12 14 8M24 -30l14 12-14 8" fill="${c[0]}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
  <path d="M-8 0h16l-8 16z" fill="${c[0]}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>`,
  phone: c => `
  <rect x="-26" y="-72" width="52" height="72" rx="10" fill="#fbfcff" stroke="${INK}" stroke-width="3.8"/>
  <path d="M-8 -64h16" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
  <rect x="-16" y="-52" width="32" height="30" rx="5" fill="${c[1]}" stroke="${INK}" stroke-width="3"/>
  <path d="M-8 -12h16" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" opacity=".6"/>`,
  bell: c => `
  <path d="M0 -68c-15 0-24 11-24 26 0 14-4 20-10 26h68c-6-6-10-12-10-26 0-15-9-26-24-26z" fill="${c[1]}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M-8 0a8 8 0 0 0 16 0" fill="${c[0]}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
  <path d="M0 -68v-8" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`,
  puzzle: c => `
  <path d="M-52 -12h22a10 10 0 1 0 0-16h-22v-24h24a10 10 0 1 1 16 0h22v64h-62z" fill="${c[1]}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M10 12v-24h22a9 9 0 1 1 0-14H10" fill="${c[0]}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round" opacity=".95"/>`,
  box: c => `
  <path d="M-46 -46h92v46h-92z" fill="${c[1]}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M-52 -58h104v12h-104z" fill="${c[0]}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M0 -46v46" stroke="${INK}" stroke-width="3.4" opacity=".5"/>
  <path d="M-10 -58h20" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`

};

/* ---------- موضوع الدرس → عناصره ووضعياته ---------- */
const LINES = {
  types: 'كل قيمة ليها نوع', fn: 'مدخل جوه، ناتج بره', array: 'الترتيب بيفرق',
  db: 'البيانات محفوظة هنا', queue: 'واحد ورا التاني', route: 'الطلب بيروح فين؟',
  ui: 'نبني الواجهة', class: 'كل حاجة ليها أصل', error: 'فيه باج هنا!',
  shield: 'البيانات في أمان', key: 'مفتاح الدخول', test: 'الاختبار عدّى',
  config: 'إعدادات منظمة', perf: 'أسرع بكتير', cache: 'محفوظ للاستخدام',
  file: 'الملف اتقرا', string: 'نص بيتعالج', number: 'حساب بالظبط',
  event: 'حصل حدث', session: 'الجلسة محفوظة', form: 'تحقق من المدخلات',
  module: 'حزم مترابطة', data: 'بيانات مقروءة', branch: 'فرع جديد',
  async: 'شغال في الخلفية', compass: 'نبدأ من هنا', node: 'خطوة جديدة'
};

// كل موضوع وليه مجموعة عناصر منطقية ليه. العنصر بيتغيّر جوّه المجموعة عشان المشاهد متتكررش.
const PROP_SETS = {
  types:   ['cards', 'doc', 'terminal', 'laptop', 'chart', 'folder'],
  fn:      ['machine', 'laptop', 'terminal', 'book', 'gear', 'puzzle'],
  array:   ['crates', 'folder', 'box', 'chart', 'stack', 'tree'],
  db:      ['db', 'folder', 'chart', 'terminal', 'box', 'tree'],
  queue:   ['crates', 'box', 'clock', 'route', 'stack', 'folder'],
  route:   ['route', 'cloud', 'phone', 'chart', 'tree', 'rocket'],
  ui:      ['laptop', 'phone', 'puzzle', 'chart', 'terminal', 'folder'],
  class:   ['tree', 'folder', 'puzzle', 'box', 'stack', 'gear'],
  error:   ['bug', 'terminal', 'magnifier', 'bell', 'chart', 'coffee'],
  shield:  ['shield', 'key', 'magnifier', 'bell', 'phone', 'folder'],
  key:     ['key', 'shield', 'phone', 'folder', 'box', 'bell'],
  test:    ['terminal', 'chart', 'bell', 'doc', 'gear', 'clock'],
  config:  ['gear', 'puzzle', 'clock', 'folder', 'box', 'machine'],
  perf:    ['spark', 'chart', 'clock', 'rocket', 'gear', 'phone'],
  cache:   ['db', 'box', 'folder', 'clock', 'stack', 'chart'],
  file:    ['doc', 'folder', 'book', 'stack', 'box', 'coffee'],
  string:  ['doc', 'book', 'coffee', 'phone', 'folder', 'stack'],
  number:  ['machine', 'chart', 'clock', 'spark', 'gear', 'terminal'],
  event:   ['bubble', 'bell', 'phone', 'cloud', 'rocket', 'coffee'],
  session: ['key', 'phone', 'clock', 'shield', 'box', 'folder'],
  form:    ['doc', 'laptop', 'phone', 'puzzle', 'terminal', 'chart'],
  module:  ['tree', 'folder', 'puzzle', 'box', 'stack', 'gear'],
  data:    ['doc', 'chart', 'folder', 'db', 'terminal', 'stack'],
  branch:  ['branch', 'tree', 'rocket', 'cloud', 'gear', 'puzzle'],
  async:   ['cloud', 'clock', 'rocket', 'phone', 'spark', 'bell'],
  compass: ['book', 'stack', 'coffee', 'plant', 'folder', 'chart'],
  node:    ['book', 'stack', 'laptop', 'terminal', 'plant', 'coffee', 'chart', 'folder', 'box', 'spark']
};

const POSES = ['present', 'think', 'type', 'read', 'cheer', 'push', 'inspect', 'build', 'sleep', 'wave', 'shrug', 'pointdown'];
const MOODS = ['happy', 'curious', 'focused', 'surprised', 'sleepy'];

/* ---------- خطة الرسم: توزيع حتمي بيضمن إن مفيش مشهدين متطابقين ---------- */
// بنجمّع الدروس حسب الموضوع، وبندّي كل درس ثلاثية (عنصر، وضعية، تعبير) مش مستخدمة قبل كده في أي درس.
export function buildArtPlan(items) {
  const all = items.slice().sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const used = new Set();
  const plan = new Map();
  const stat = { total: all.length, assigned: 0, unique: 0, maxProbe: 0, duplicates: 0 };
  for (const it of all) {
    const concept = it.concept || 'node';
    const props = PROP_SETS[concept] || PROP_SETS.node;
    const P = props.length, Q = POSES.length, M = MOODS.length;
    const space = P * Q * M;
    const start = hash(String(it.id) + '|' + concept) % space;
    let picked = null;
    for (let k = 0; k < space; k++) {
      const slot = (start + k * 7) % space; // قفزة أولية عشان التوزيع ميبقاش متتالي
      const prop = props[slot % P];
      const pose = POSES[Math.floor(slot / P) % Q];
      const mood = MOODS[Math.floor(slot / (P * Q)) % M];
      const key = prop + '|' + pose + '|' + mood;
      if (!used.has(key)) { picked = { prop, pose, mood, key }; stat.maxProbe = Math.max(stat.maxProbe, k); break; }
    }
    if (!picked) {
      // مساحة الموضوع خلصت: نوسّع على مجموعة node (١٠ عناصر = ٦٠٠ احتمال)
      const wide = PROP_SETS.node, WP = wide.length;
      for (let k = 0; k < WP * Q * M; k++) {
        const slot = (start + k * 7) % (WP * Q * M);
        const prop = wide[slot % WP];
        const pose = POSES[Math.floor(slot / WP) % Q];
        const mood = MOODS[Math.floor(slot / (WP * Q)) % M];
        const key = prop + '|' + pose + '|' + mood;
        if (!used.has(key)) { picked = { prop, pose, mood, key }; stat.widened = (stat.widened || 0) + 1; break; }
      }
    }
    if (!picked) {
      stat.duplicates++;
      const prop = props[0], pose = POSES[0], mood = MOODS[0];
      picked = { prop, pose, mood, key: prop + '|' + pose + '|' + mood };
    }
    used.add(picked.key);
    plan.set(it.id, { prop: picked.prop, pose: picked.pose, mood: picked.mood });
    stat.assigned++;
  }
  stat.unique = new Set([...plan.values()].map(v => v.prop + '|' + v.pose + '|' + v.mood)).size;
  return { plan, stat };
}

/* ---------- الشخصية (نون) ----------
   شبكة الوحدات: رأس ١١٦×١٠٤ في (٩٢..٢٠٨ ، ٣٤..١٣٨)، جسم من ١٢٤ لـ٢٠٦، الأرض ٢١٤. */
const ARMS = {
  present:   { l: 12, r: -108 },
  think:     { l: 4, r: 116 },
  type:      { l: 28, r: -28 },
  read:      { l: 52, r: -52 },
  cheer:     { l: 146, r: -146 },
  push:      { l: 20, r: -94 },
  inspect:   { l: 8, r: -126 },
  build:     { l: 14, r: -100 },
  sleep:     { l: 3, r: -3 },
  wave:      { l: 10, r: -152 },
  shrug:     { l: 64, r: -64 },
  pointdown: { l: 8, r: -34 }
};

function face(mood, c) {
  const brow = {
    happy:     'M112 61q11-6 22-3M166 58q11-3 22 3',
    curious:   'M112 58q11-7 22-4M166 54q11-4 22 2',
    focused:   'M112 62q11-4 22-2M166 60q11-2 22 2',
    surprised: 'M112 54q11-9 22-5M166 49q11-4 22 0',
    sleepy:    'M112 66q11 1 22-2M166 64q11-3 22 2'
  }[mood] || 'M112 61q11-6 22-3M166 58q11-3 22 3';
  const mouth = {
    happy:     `<path d="M136 108q14 13 28 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
    curious:   `<ellipse cx="150" cy="112" rx="6" ry="7.5" fill="${INK}"/>`,
    focused:   `<path d="M138 111q12 6 24 0" fill="none" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/>`,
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
  return `<g transform="translate(${x} 218) scale(.72)"><g class="sc-side" style="transform-box:fill-box;transform-origin:50% 100%">
    <ellipse cx="0" cy="15" rx="21" ry="4.5" fill="${INK}" opacity=".14"/>
    <rect x="-13" y="6" width="10" height="9" rx="4" fill="${INK}"/>
    <rect x="3" y="6" width="10" height="9" rx="4" fill="${INK}"/>
    <path d="M-17 -8a17 17 0 0 1 34 0v16a6 6 0 0 1-6 6h-22a6 6 0 0 1-6-6z" fill="${c[1]}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="M-17 -2q-8 6-6 14M17 -2q8 6 6 14" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
    <circle cx="-7" cy="-9" r="3.6" fill="${INK}"/><circle cx="7" cy="-9" r="3.6" fill="${INK}"/>
    <path d="M-6 0q6 5 12 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
    <ellipse cx="-13" cy="-2" rx="3.4" ry="2" fill="#ff8fa3" opacity=".45"/>
    <ellipse cx="13" cy="-2" rx="3.4" ry="2" fill="#ff8fa3" opacity=".45"/>
  </g></g>`;
}

/* ---------- المشهد ---------- */
const W = 460, H = 230;

export function sceneFor(lesson, opts = {}) {
  const tech = opts.tech || String(lesson.id || '').split('/')[0] || 'js';
  const c = PALETTE[tech] || FALLBACK;
  const concept = opts.concept || conceptOf(lesson);
  const seed = hash(String(lesson.id || '') + '|' + concept);
  const set = PROP_SETS[concept] || PROP_SETS.node;
  const p = opts.plan && opts.plan.prop
    ? opts.plan
    : { prop: set[seed % set.length], pose: POSES[seed % POSES.length], mood: MOODS[(seed >> 5) % MOODS.length] };
  const spec = { prop: p.prop, pose: p.pose, mood: p.mood, line: LINES[concept] || LINES.node };
  const uid = 'n' + (seed % 99991).toString(36);
  const tilt = ((seed >> 3) % 5) - 2;
  const sideX = 250 + ((seed >> 7) % 3) * 8;
  const withSide = (seed >> 11) % 3 !== 0;
  const propX = 348 + ((seed >> 13) % 3) * 4;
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
    <ellipse cx="52" cy="212" rx="40" ry="6" fill="${INK}" opacity=".1"/>
    <g transform="translate(52 208)"><g class="sc-prop" style="transform-box:fill-box;transform-origin:50% 100%">${(PROPS[spec.prop === 'stack' ? 'plant' : 'stack'])(c)}</g></g>
    <ellipse cx="${propX}" cy="204" rx="54" ry="7" fill="${INK}" opacity=".1"/>
    <g transform="translate(8 0)">${chara(c, spec.mood, spec.pose, tilt)}</g>
    ${withSide ? sidekick(c, sideX) : ''}
    <g transform="translate(${propX} ${propY}) scale(.9)">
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

/* ---------- كل الدروس ---------- */
// الرسم بقى لكل درس. الرسم الهندسي القديم لسه متاح للرجوع بس مش مستخدم.
export function lessonArt(lesson, opts = {}) {
  return sceneFor(lesson, opts);
}

export { geometricLessonArt };
