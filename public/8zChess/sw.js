/* 8zChess Standalone PWA Service Worker (v1.9.8)
 * Strictly scoped to /8zChess/ with SHELL_CACHE ('8zchess-v1.9.8') and zero-mix update guard.
 * Shares immutable 52.4 MB NNUE v109 binary cache (ENGINE_CACHE) safely.
 * Applies CORP/COEP isolation headers to /chess/vendor/stockfish-full/* (Stockfish 19 WASM, GPL-3.0).
 * SPDX-License-Identifier: MIT
 */
'use strict';

const SHELL_CACHE = '8zchess-v1.9.8';
const ENGINE_CACHE = '8zchess-nnue-v1.0-8zvc-c110';
const SF19_CACHE = '8zchess-sf19-v19.0.1';
const ENGINE_DIR_MARKER = '/engines/8zchess/';
const SF19_DIR_MARKER = '/vendor/stockfish-full/';

const SHELL_ASSETS = [
  '/8zChess/',
  '/8zChess/index.html',
  '/8zChess/styles.css',
  '/8zChess/styles.css?v=20270102-v198',
  '/8zChess/boot.js',
  '/8zChess/boot.js?v=20270102-v198',
  '/8zChess/app.js',
  '/8zChess/app.js?v=20270102-v198',
  '/8zChess/image-to-fen-core.js',
  '/8zChess/image-to-fen-ui.js',
  '/8zChess/image-to-fen-ui.js?v=20270102-v198',
  '/8zChess/time-manager.js',
  '/8zChess/time-manager.js?v=20261230-v195',
  '/8zChess/engine-elo-tracker.js',
  '/8zChess/engine-elo-tracker.js?v=20270101-v196',
  '/8zChess/engine-elo-ui.js',
  '/8zChess/engine-elo-ui.js?v=20270101-v196',
  '/8zChess/lab-features.js',
  '/8zChess/lab-features.js?v=20270102-v198',
  '/8zChess/autosave.js',
  '/8zChess/autosave.js?v=20270102-v198',
  '/8zChess/pgn-transfer.js',
  '/8zChess/pgn-transfer.js?v=20261230-v180',
  '/8zChess/chessdb-client.js',
  '/8zChess/chessdb-client.js?v=20261229-v160',
  '/8zChess/tcec-openings.js',
  '/8zChess/tcec-openings.js?v=20261230-v180',
  '/8zChess/tournament.js',
  '/8zChess/tournament.js?v=20270101-v196',
  '/8zChess/i18n.js',
  '/8zChess/i18n.js?v=20270102-v198',
  '/8zChess/pieces.js',
  '/8zChess/top-games.js',
  '/8zChess/chess-logic.js',
  '/8zChess/deep-eval-cache.js',
  '/8zChess/deep-eval-cache.js?v=20261229-v151',
  '/8zChess/time-controls.js',
  '/8zChess/time-controls.js?v=20270101-v196',
  '/8zChess/elo-tracker.js',
  '/8zChess/elo-tracker.js?v=20261230-v180',
  '/8zChess/omen-native-client.js',
  '/8zChess/omen-native-client.js?v=20261230-v195',
  '/8zChess/engine-client.js',
  '/8zChess/engine-client.js?v=20261230-v195',
  '/8zChess/sf19-client.js',
  '/8zChess/sf19-client.js?v=20261230-v195',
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
  // Zero-mix guard (V4_CONTRARIAN_RHP8): DO NOT call self.skipWaiting() unconditionally in install!
  // Keeps any running tournament tab pinned to its matching app.js + engine-worker.js pair until
  // the client explicitly sends { type: '8Z_APPLY_UPDATE' } when idle or after user clicks Reload.
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      await Promise.all(
        SHELL_ASSETS.map((url) =>
          fetch(url, { cache: 'reload' })
            .then((res) => (res && res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      );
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
          .filter((k) => (k.startsWith('8zchess-shell-') || (k.startsWith('8zchess-v') && !k.startsWith('8zchess-nnue-') && !k.startsWith('8zchess-sf19-'))) && k !== SHELL_CACHE)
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
  const isOwnApp = url.pathname.startsWith('/8zChess/') || url.pathname === '/8zChess';
  if (!isOwnApp && !isChessLib) return;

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
