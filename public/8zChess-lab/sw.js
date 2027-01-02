/* 8zChess Lab Standalone PWA Service Worker (v1.9.10-lab)
 * Strictly scoped to /8zChess-lab/ with isolated SHELL_CACHE ('8zchess-lab-v1.9.10').
 * NEVER touches production /8zChess/ caches or registrations.
 * Shares immutable 52.4 MB NNUE v109 binary cache (ENGINE_CACHE) safely.
 * Applies CORP/COEP isolation headers to /chess/vendor/stockfish-full/* (Stockfish 19 WASM, GPL-3.0).
 * SPDX-License-Identifier: MIT
 */
'use strict';

const SHELL_CACHE = '8zchess-lab-v1.9.11';
const ENGINE_CACHE = '8zchess-nnue-v1.0-8zvc-c110';
const SF19_CACHE = '8zchess-sf19-v19.0.1';
const ENGINE_DIR_MARKER = '/engines/8zchess/';
const SF19_DIR_MARKER = '/vendor/stockfish-full/';

const SHELL_ASSETS = [
  '/8zChess-lab/',
  '/8zChess-lab/index.html',
  '/8zChess-lab/styles.css',
  '/8zChess-lab/styles.css?v=20270102-v1911lab',
  '/8zChess-lab/boot.js',
  '/8zChess-lab/boot.js?v=20270102-v1911lab',
  '/8zChess-lab/app.js',
  '/8zChess-lab/app.js?v=20270102-v1911lab',
  '/8zChess-lab/image-to-fen-core.js',
  '/8zChess-lab/image-to-fen-ui.js',
  '/8zChess-lab/image-to-fen-ui.js?v=20270102-v1911lab',
  '/8zChess-lab/time-manager.js',
  '/8zChess-lab/time-manager.js?v=20261230-v192lab',
  '/8zChess-lab/engine-elo-tracker.js',
  '/8zChess-lab/engine-elo-tracker.js?v=20270101-v198lab',
  '/8zChess-lab/engine-elo-ui.js',
  '/8zChess-lab/engine-elo-ui.js?v=20270101-v198lab',
  '/8zChess-lab/lab-features.js',
  '/8zChess-lab/lab-features.js?v=20270101-v199lab',
  '/8zChess-lab/autosave.js',
  '/8zChess-lab/autosave.js?v=20270101-v199lab',
  '/8zChess-lab/pgn-transfer.js',
  '/8zChess-lab/pgn-transfer.js?v=20261230-v180',
  '/8zChess-lab/chessdb-client.js',
  '/8zChess-lab/chessdb-client.js?v=20261229-v160',
  '/8zChess-lab/tcec-openings.js',
  '/8zChess-lab/tcec-openings.js?v=20261230-v180',
  '/8zChess-lab/tournament.js',
  '/8zChess-lab/tournament.js?v=20270101-v198lab',
  '/8zChess-lab/i18n.js',
  '/8zChess-lab/i18n.js?v=20270102-v1911lab',
  '/8zChess-lab/pieces.js',
  '/8zChess-lab/top-games.js',
  '/8zChess-lab/chess-logic.js',
  '/8zChess-lab/deep-eval-cache.js',
  '/8zChess-lab/deep-eval-cache.js?v=20261229-v151',
  '/8zChess-lab/time-controls.js',
  '/8zChess-lab/time-controls.js?v=20270101-v198lab',
  '/8zChess-lab/elo-tracker.js',
  '/8zChess-lab/elo-tracker.js?v=20261230-v180',
  '/8zChess-lab/omen-native-client.js',
  '/8zChess-lab/omen-native-client.js?v=20261230-v195lab',
  '/8zChess-lab/engine-client.js',
  '/8zChess-lab/engine-client.js?v=20261230-v195lab',
  '/8zChess-lab/sf19-client.js',
  '/8zChess-lab/sf19-client.js?v=20261230-v195lab',
  '/8zChess-lab/engine-worker.js',
  '/8zChess-lab/manifest.webmanifest',
  '/8zChess-lab/icons/icon.svg',
  '/8zChess-lab/icons/icon-192.png',
  '/8zChess-lab/icons/icon-512.png',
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
  // LAB channel (v1.8.1-lab): instant auto-update via immediate skipWaiting()
  // so every new LAB test build activates automatically without manual clicks.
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

self.addEventListener('message', (event) => {
  if (event && event.data && event.data.type === '8Z_APPLY_UPDATE') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(async (keys) => {
      await Promise.all(
        keys
          .filter((k) => k.startsWith('8zchess-lab-') && k !== SHELL_CACHE)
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

  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/.netlify/functions/')) return;

  if (url.pathname.includes(SF19_DIR_MARKER)) {
    const isLargeWasm = url.pathname.endsWith('.wasm');
    if (isLargeWasm) {
      event.respondWith(
        caches.open(SF19_CACHE).then(async (cache) => {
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

  const isChessLib = url.pathname === '/chess/js/chess.min.js' || url.pathname === '/js/chess.min.js';
  const isOwnApp = url.pathname.startsWith('/8zChess-lab/') || url.pathname === '/8zChess-lab';
  if (!isOwnApp && !isChessLib) return;

  if (isChessLib || url.pathname.startsWith('/8zChess-lab/icons/')) {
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

  const isNav = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          const key = isNav ? '/8zChess-lab/index.html' : req;
          caches.open(SHELL_CACHE).then((c) => c.put(key, copy)).catch(() => {});
        }
        return ensureIsolationHeaders(res, isNav);
      })
      .catch(async () => {
        const cache = await caches.open(SHELL_CACHE);
        const hit =
          (await cache.match(req)) ||
          (await cache.match(req, { ignoreSearch: true })) ||
          (isNav ? ((await cache.match('/8zChess-lab/index.html')) || (await cache.match('/8zChess-lab/'))) : undefined);
        return hit ? ensureIsolationHeaders(hit, isNav) : undefined;
      })
  );
});
