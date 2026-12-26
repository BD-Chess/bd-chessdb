/* =========================================================================
 * CFH MOD Web — Service Worker (sw.js)
 * Offline-Capable Deterministic Asset Cache · Zero Cloud Telemetry
 * ========================================================================= */
'use strict';

const CACHE_NAME = 'cfh-muse-web-v3-oled-20261226';

const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './cfh_wasm_inline.js',
  './cfh_muse_wasm.wasm',
  './cfh_experiment_stats.js',
  './cfh_rose_guide.js',
  './cfh_i18n.js',
  './cfh_unified_core.js',
  './cfh_live3d.js',
  './cfh_media_tab.js',
  './app.js',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './manifest.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      try {
        await cache.addAll(ASSETS);
      } catch (_) {
        await Promise.all(
          ASSETS.map((asset) => cache.add(asset).catch(() => null))
        );
      }
      await self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(async (keys) => {
      await Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      );
      await self.clients.claim();
    })
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (_) {
    return;
  }

  // Only intercept same-origin GET requests (never touch 127.0.0.1 bridge or external https:// links)
  if (url.origin !== self.location.origin) return;

  const acceptHeader = req.headers.get('accept') || '';
  const isNavigation = req.mode === 'navigate' || acceptHeader.includes('text/html');

  if (isNavigation) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (
            (await cache.match(req)) ||
            (await cache.match('./index.html')) ||
            (await cache.match('./'))
          );
        })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return cache.match(req, { ignoreSearch: true });
        });
    })
  );
});
