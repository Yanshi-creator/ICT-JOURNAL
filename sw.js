// Offline support. App files: network first, so updates show up right away; cache as fallback.
// Libraries and fonts from CDNs: cache first (they're versioned). Firestore traffic is never touched.
const VERSION = 'windage-v4.1.1';
const SHELL = [
  './', './index.html', './app.css', './manifest.webmanifest',
  './app.js', './store.js', './stats.js', './coach.js', './demo.js', './importer.js', './sharecard.js', './patterns.js', './billing.js', './stops.js', './mind.js', './growth.js', './review.js', './firebase-config.js',
  './icon-192.png', './icon-512.png',
];
const CDN = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === location.origin) {
    // 'no-cache' asks GitHub whether the file changed, so a new upload shows up on the next open
    // instead of up to 10 minutes later. Page loads ('navigate') can't be re-made, and already revalidate.
    const fresh = req.mode === 'navigate' ? req : new Request(req, { cache: 'no-cache' });
    e.respondWith(
      fetch(fresh).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  if (CDN.includes(url.hostname)) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }))
    );
  }
});
