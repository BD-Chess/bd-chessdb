/* 8zChess Standalone PWA Service Worker (v1.5)
 * Network-first for lightweight /8zChess/ app-shell HTML/JS/CSS/manifest (instant updates without Ctrl+Shift+R)
 * with full offline cache fallback; cache-first for shared 8zVC WASM/NNUE files (both v1.0 & v1.1-mt)
 * with automatic CORP/COEP header guarantee for pre-existing cached NNUE parts!
 * Never intercepts cross-origin localhost OMEN Native Turbo (127.0.0.1:18845).
 * SPDX-License-Identifier: MIT
 */
'use strict';

const SHELL_CACHE = '8zchess-v1.7.2';
const ENGINE_CACHE = '8zchess-nnue-v1.0-8zvc-c110';
const ENGINE_DIR_MARKER = '/engines/8zchess/';

const SHELL_ASSETS = [
  '/8zChess/',
  '/8zChess/index.html',
  '/8zChess/styles.css',
  '/8zChess/styles.css?v=20261230-v172',
  '/8zChess/boot.js',
  '/8zChess/boot.js?v=20261230-v172',
  '/8zChess/app.js',
  '/8zChess/app.js?v=20261230-v172',
  '/8zChess/autosave.js',
  '/8zChess/autosave.js?v=20261230-v171',
  '/8zChess/chessdb-client.js',
  '/8zChess/chessdb-client.js?v=20261229-v160',
  '/8zChess/tcec-openings.js',
  '/8zChess/tcec-openings.js?v=20261230-v170',
  '/8zChess/tournament.js',
  '/8zChess/tournament.js?v=20261230-v171',
  '/8zChess/i18n.js',
  '/8zChess/i18n.js?v=20261230-v172',
  '/8zChess/pieces.js',
  '/8zChess/top-games.js',
  '/8zChess/chess-logic.js',
  '/8zChess/deep-eval-cache.js',
  '/8zChess/deep-eval-cache.js?v=20261229-v151',
  '/8zChess/time-controls.js',
  '/8zChess/time-controls.js?v=20261229-v151',
  '/8zChess/elo-tracker.js',
  '/8zChess/elo-tracker.js?v=20261229-v151',
  '/8zChess/omen-native-client.js',
  '/8zChess/omen-native-client.js?v=20261229-v151',
  '/8zChess/engine-client.js',
  '/8zChess/engine-client.js?v=20261229-v153',
  '/8zChess/engine-worker.js',
  '/8zChess/manifest.webmanifest',
  '/8zChess/icons/icon.svg',
  '/8zChess/icons/icon-192.png',
  '/8zChess/icons/icon-512.png',
];

function ensureIsolationHeaders(response, includeCoop = false) {
  if (!response || response.type === 'opaque') return response;
  const needCorp = !response.headers.get('cross-origin-resource-policy');
  const needCoep = !response.headers.get('cross-origin-embedder-policy');
  const needCoop = includeCoop && !response.headers.get('cross-origin-opener-policy');
  if (!needCorp && !needCoep && !needCoop) return response;
  const headers = new Headers(response.headers);
  if (needCorp) headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  if (needCoep) headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
  if (needCoop) headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      await Promise.all(
        SHELL_ASSETS.map((url) =>
          fetch(url, { cache: 'reload' })
            .then((res) => (res && res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      );
      await self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(async (keys) => {
      await Promise.all(
        keys
          .filter((k) => (k.startsWith('8zchess-shell-') || (k.startsWith('8zchess-v') && !k.startsWith('8zchess-nnue-'))) && k !== SHELL_CACHE)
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

  // Never intercept cross-origin requests (e.g. OMEN Native Turbo http://127.0.0.1:18845)
  if (url.origin !== self.location.origin) return;

  // Never cache Netlify serverless functions (e.g. /.netlify/functions/queryall ChessDB) — always network-only!
  if (url.pathname.startsWith('/.netlify/functions/')) return;

  // Cache-first for large immutable NNUE parts & WASM binaries; network-first for small MT worker JS
  if (url.pathname.includes(ENGINE_DIR_MARKER)) {
    const isLargeBinary = url.pathname.endsWith('.wasm') || /\.nnue\.zst\.part\d+$/.test(url.pathname);
    if (isLargeBinary) {
      event.respondWith(
        caches.open(ENGINE_CACHE).then(async (cache) => {
          const cached = await cache.match(req);
          if (cached && cached.ok) return ensureIsolationHeaders(cached, false);
          const fresh = await fetch(req);
          if (fresh && fresh.ok) {
            cache.put(req, fresh.clone()).catch(() => {});
          }
          return ensureIsolationHeaders(fresh, false);
        })
      );
      return;
    }
    // Engine JS glue/workers: network-first with offline cache fallback + guaranteed CORP/COEP
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            caches.open(SHELL_CACHE).then((c) => c.put(req, res.clone())).catch(() => {});
          }
          return ensureIsolationHeaders(res, false);
        })
        .catch(async () => {
          const cache = await caches.open(SHELL_CACHE);
          const cached = await cache.match(req);
          return cached ? ensureIsolationHeaders(cached, false) : undefined;
        })
    );
    return;
  }

  // Only manage /8zChess/ and chess.min.js; leave other apps untouched
  const isChessLib = url.pathname === '/chess/js/chess.min.js' || url.pathname === '/js/chess.min.js';
  const isOwnApp = url.pathname.startsWith('/8zChess/') || url.pathname === '/8zChess';
  if (!isOwnApp && !isChessLib) return;

  // Cache-first for static icons & chess.min.js (with guaranteed CORP header for COEP)
  if (isChessLib || url.pathname.startsWith('/8zChess/icons/')) {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached && cached.ok) return ensureIsolationHeaders(cached, false);
        const fresh = await fetch(req);
        if (fresh && fresh.ok && fresh.type === 'basic') {
          cache.put(req, fresh.clone()).catch(() => {});
        }
        return ensureIsolationHeaders(fresh, false);
      })
    );
    return;
  }

  // Network-first for HTML navigations and app-shell JS/CSS/manifest (always fresh online, offline-capable)
  const isNav = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          const key = isNav ? '/8zChess/index.html' : req;
          caches.open(SHELL_CACHE).then((c) => c.put(key, copy)).catch(() => {});
        }
        return ensureIsolationHeaders(res, isNav);
      })
      .catch(async () => {
        const cache = await caches.open(SHELL_CACHE);
        const hit =
          (await cache.match(req)) ||
          (await cache.match(req, { ignoreSearch: true })) ||
          (isNav ? ((await cache.match('/8zChess/index.html')) || (await cache.match('/8zChess/'))) : undefined);
        return hit ? ensureIsolationHeaders(hit, isNav) : undefined;
      })
  );
});
