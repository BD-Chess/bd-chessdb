/* 8zChess Web PWA — Scoped Cache-First Worker Shim for Shared 8zVC (C110_CV) WASM-SIMD128.
 * Zero duplication of 52.4 MB NNUE: reuses /chess/engines/8zchess/v1.0-8zvc-c110/ (primary)
 * with clean fallback to /engines/8zchess/v1.0-8zvc-c110/ (for chessbest.org root overlay).
 * Persists assets in Cache Storage ('8zchess-nnue-v1.0-8zvc-c110') for instant offline restarts.
 * SPDX-License-Identifier: MIT
 */

const ENGINE_CACHE = '8zchess-nnue-v1.0-8zvc-c110';
const ENGINE_MARKER = '/engines/8zchess/v1.0-8zvc-c110/';
const WORKER_CANDIDATES = [
  '/chess/engines/8zchess/v1.0-8zvc-c110/eightzchess-worker.js',
  '/engines/8zchess/v1.0-8zvc-c110/eightzchess-worker.js',
];

const origFetch = self.fetch.bind(self);

self.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input?.url;
  if (url && url.includes(ENGINE_MARKER) && typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(ENGINE_CACHE);
      const cached = await cache.match(url);
      if (cached && cached.ok) return cached;
      const response = await origFetch(input, init);
      if (response && response.ok) {
        cache.put(url, response.clone()).catch(() => {});
      }
      return response;
    } catch (_) {
      // Fallback to direct fetch if Cache Storage is unavailable
    }
  }
  return origFetch(input, init);
};

// Buffer early messages until shared eightzchess-worker.js module registers its handler
const earlyMessages = [];
const earlyListener = (event) => earlyMessages.push(event.data);
self.addEventListener('message', earlyListener);

async function loadSharedWorker() {
  let lastErr = null;
  for (const candidate of WORKER_CANDIDATES) {
    try {
      await import(candidate);
      return;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Unable to import shared 8zVC worker');
}

loadSharedWorker()
  .then(() => {
    self.removeEventListener('message', earlyListener);
    for (const data of earlyMessages) {
      self.dispatchEvent(new MessageEvent('message', { data }));
    }
    earlyMessages.length = 0;
  })
  .catch((err) => {
    self.removeEventListener('message', earlyListener);
    for (const data of earlyMessages) {
      if (data && typeof data === 'object' && data.requestId) {
        self.postMessage({
          type: 'response',
          requestId: data.requestId,
          ok: false,
          error: {
            code: 'WORKER_IMPORT_ERROR',
            message: err instanceof Error ? err.message : String(err),
          },
        });
      }
    }
    earlyMessages.length = 0;
  });
