/* Service worker للنسخة الجديدة. الاستراتيجية:
   - التنقل: الشبكة الأول وبعدها الكاش (عشان المحتوى ميبقاش قديم للأبد).
   - ملفات data/*.json: الشبكة الأول وبعدها الكاش.
   - الأصول الثابتة: الكاش الأول مع تحديث في الخلفية (stale-while-revalidate).
   غيّر رقم النسخة لما تغيّر ملفات الواجهة نفسها. */
const V = 'hub-v2-16';
const SHELL = [
  './', './index.html', './ui.css', './app.js',
  './lib/store.js', './lib/code.js', './lib/search.js', './lib/art.js', './lib/scene.js',
  './icon.svg', './icon-maskable.svg', './manifest.webmanifest',
  './data/index.json', './data/path.json', './data/editorial.json',
  './fonts/tajawal-arabic-400.woff2', './fonts/tajawal-arabic-700.woff2',
  './fonts/tajawal-arabic-500.woff2', './fonts/tajawal-arabic-800.woff2',
  './fonts/tajawal-latin-400.woff2', './fonts/tajawal-latin-700.woff2',
  './fonts/firacode-latin-400.woff2', './fonts/firacode-latin-500.woff2'
];

self.addEventListener('install', e => {
  // بنخزّن كل ملف لوحده: فشل ملف واحد مايفضّيش الكاش كله
  e.waitUntil(
    caches.open(V)
      .then(c => Promise.allSettled(SHELL.map(u => c.add(u))))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const isJson = url => /\/data\/.*\.json$/.test(new URL(url).pathname);

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => { caches.open(V).then(c => c.put('./index.html', res.clone())); return res; })
        .catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  if (isJson(req.url)) {
    e.respondWith(
      fetch(req).then(res => { caches.open(V).then(c => c.put(req, res.clone())); return res; })
        .catch(() => caches.match(req))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && res.ok) caches.open(V).then(c => c.put(req, res.clone()));
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
