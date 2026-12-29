/* 8zChess Standalone PWA Service Worker
 * Precaches lightweight /8zChess/ app shell; caches shared 8zVC WASM/NNUE on first fetch
 * without duplicating the 52.4 MB network or blocking initial SW install.
 * SPDX-License-Identifier: MIT
 */
'use strict';

const SHELL_CACHE = '8zchess-shell-v1.1.0-20261229';
const ENGINE_CACHE = '8zchess-nnue-v1.0-8zvc-c110';
const ENGINE_MARKER = '/engines/8zchess/v1.0-8zvc-c110/';

const SHELL_ASSETS = [
  '/8zChess/',
  '/8zChess/index.html',
  '/8zChess/styles.css',
  '/8zChess/boot.js',
  '/8zChess/app.js',
  '/8zChess/i18n.js',
  '/8zChess/pieces.js',
  '/8zChess/top-games.js',
  '/8zChess/chess-logic.js',
  '/8zChess/elo-tracker.js',
  '/8zChess/engine-client.js',
  '/8zChess/engine-worker.js',
  '/8zChess/manifest.webmanifest',
  '/8zChess/icons/icon.svg',
  '/8zChess/icons/icon-192.png',
  '/8zChess/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      await Promise.all(
        SHELL_ASSETS.map((url) =>
          fetch(url, { cache: 'no-cache' })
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
          .filter((k) => k.startsWith('8zchess-shell-') && k !== SHELL_CACHE)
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

  // Cache-first for shared 8zVC WASM & NNUE parts (52.4 MB one-time download)
  if (url.pathname.includes(ENGINE_MARKER)) {
    event.respondWith(
      caches.open(ENGINE_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached && cached.ok) return cached;
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          cache.put(req, fresh.clone()).catch(() => {});
        }
        return fresh;
      })
    );
    return;
  }

  // Only manage /8zChess/ and chess.min.js; leave other apps untouched
  const isChessLib = url.pathname === '/chess/js/chess.min.js' || url.pathname === '/js/chess.min.js';
  const isOwnApp = url.pathname.startsWith('/8zChess/') || url.pathname === '/8zChess';
  if (!isOwnApp && !isChessLib) return;

  const isNav = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  if (isNav) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put('/8zChess/index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(SHELL_CACHE);
          return (
            (await cache.match(req)) ||
            (await cache.match('/8zChess/index.html')) ||
            (await cache.match('/8zChess/'))
          );
        })
    );
    return;
  }

  event.respondWith(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const cached = await cache.match(req);
      const net = fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || net;
    })
  );
});
