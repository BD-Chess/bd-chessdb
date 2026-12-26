const CACHE_NAME = 'cfh-muse-web-v2-prod-20261226-45cec2e0';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './cfh_wasm_inline.js',
  './cfh_muse_wasm.wasm',
  './cfh_experiment_stats.js',
  './cfh_rose_guide.js',
  './cfh_unified_core.js',
  './app.js',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './manifest.webmanifest'
];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (ev) => {
  if (ev.request.method !== 'GET' || !ev.request.url.startsWith(self.location.origin)) return;
  if (ev.request.mode === 'navigate') {
    ev.respondWith(
      fetch(ev.request)
        .then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy)).catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match(ev.request).then((m) => m || caches.match('./index.html')))
    );
    return;
  }
  ev.respondWith(
    caches.match(ev.request).then((cached) => {
      if (cached) return cached;
      return fetch(ev.request).catch(() => caches.match('./index.html'));
    })
  );
});
