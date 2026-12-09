/* C.U.L.T.U.R.E. Kidz offline helper.
   App files are cached so the app opens fast and works offline.
   Content (data/content.json) and pages always try the network first,
   so new posts show up as soon as they are published.
   Change VERSION whenever you edit css/js/images so phones pick up the new files. */
const VERSION = 'ck-v5';
const CORE = [
  './', 'index.html', 'css/style.css', 'js/common.js', 'js/app.js',
  'images/logo.webp', 'images/bg.webp', 'images/icon-192.png', 'manifest.webmanifest'
];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', ev => {
  ev.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;                 // fonts, YouTube, GitHub API: leave alone
  if (url.pathname.endsWith('admin.html') || url.pathname.endsWith('/js/admin.js') || url.pathname.startsWith('/.netlify/')) return;
  if (url.pathname.includes('/media/') || req.headers.has('range')) return;   // the theme song streams normally

  const isContent = url.pathname.endsWith('/data/content.json');
  const fresh = req.mode === 'navigate' || isContent;
  if (fresh) {
    // network first, fall back to the saved copy when offline
    ev.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(isContent ? new Request('data/content.json') : req, copy)); }
      return res;
    }).catch(() => caches.match(isContent ? 'data/content.json' : req).then(r => r || caches.match('index.html'))));
    return;
  }
  // cache first for app files and photos
  ev.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  })));
});
