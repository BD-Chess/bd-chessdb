/* CFH-Muse Sleep PWA Service Worker — Network-First for code, Offline-First fallback */
const CACHE_NAME = 'cfh-muse-sleep-v2-0-1-20261227';
const ASSETS = [
  './',
  './index.html',
  './sleep_dsp_v2.js?v=2.0.1',
  './sleep_dsp_v2.js',
  './sleep_app.js?v=2.0.1',
  './sleep_app.js',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const isCode = url.pathname.endsWith('/') || url.pathname.endsWith('.html') || url.pathname.endsWith('.js');
  if (isCode) {
    event.respondWith(
      fetch(event.request).then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
        }
        return resp;
      }).catch(() =>
        caches.match(event.request, { ignoreSearch: true }).then((c) =>
          c || (url.pathname.endsWith('.js') ? caches.match(new Request(url.pathname)) : caches.match('./index.html'))
        )
      )
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
        }
        return resp;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
