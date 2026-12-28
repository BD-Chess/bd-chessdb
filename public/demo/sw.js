/* ============================================================================
   BD × AI Lab · /demo/ · service worker
   v1.0 · paket W5 · predpomnilnik 'bdxai-demo-v10-r2'
   ----------------------------------------------------------------------------
   POGODBA:
   · PRECACHE_ASSETS vsebuje natanko 18 resničnih, obstoječih poti (0 × 404).
   · Ob 'activate' se pobrišejo SAMO stari 'bdxai-demo-*' predpomnilniki,
     nikoli tuji predpomnilniki drugega izvora ali druge aplikacije.
   · 'fetch' prestreže samo isti izvor in samo poti, ki se začnejo z
     '/demo/', '/shared/' ali '/PWA/icon-'.
   · '/demo/data/showcase_facts.json' je NETWORK-FIRST (številke morajo biti
     sveže), vse ostalo je CACHE-FIRST s tiho osvežitvijo v ozadju.
   · Navigacija v '/demo/' (tudi '?mode=...') ob offline vrne predpomnjen
     '/demo/index.html'.
   · Nič ne kliče zunanjih virov, nič ne uporablja eval, nič ne piše v
     IndexedDB. Samo Cache API in fetch na isti izvor.
   ========================================================================== */

'use strict';

/* 1 · KONSTANTE ========================================================== */

const VERSION = '1.1.2-r4-trace';

const CACHE_NAME = 'bdxai-demo-v11-r3';
const CACHE_PREFIX = 'bdxai-demo-';

const OFFLINE_URL = '/demo/index.html';
const OFFLINE_ALIAS = '/demo/';

/* Poti, ki se predpomnijo ob namestitvi (v1.1: 18 jeder + 10 Flow media datotek). */
const PRECACHE_ASSETS = [
  '/demo/',
  '/demo/index.html',
  '/demo/demo.css',
  '/demo/demo-app.mjs',
  '/demo/manifest.webmanifest',
  '/demo/data/showcase_facts.json',
  '/demo/data/profiles.json',
  '/demo/media/F1_coffee_hands.mp4',
  '/demo/media/F1_coffee_hands_poster.webp',
  '/demo/media/F2_night_fleet.mp4',
  '/demo/media/F2_night_fleet_poster.webp',
  '/demo/media/F3_nordic_lights.mp4',
  '/demo/media/F3_nordic_lights_poster.webp',
  '/demo/media/F4_amber_crystal.mp4',
  '/demo/media/F4_amber_crystal_poster.webp',
  '/demo/media/F5_dawn_water.mp4',
  '/demo/media/F5_dawn_water_poster.webp',
  '/shared/hero-kernel.mjs',
  '/shared/studies/pattern.mjs',
  '/shared/studies/pi.mjs',
  '/shared/studies/claustrum.mjs',
  '/shared/studies/finland.mjs',
  '/shared/studies/finland-data.mjs',
  '/shared/studies/hutter.mjs',
  '/shared/studies/ai8rose.mjs',
  '/shared/studies/muse3d.mjs',
  '/PWA/icon-192.png',
  '/PWA/icon-512.png'
];

/* Dovoljeni predponi poti. Vse ostalo gre naravnost v omrežje. */
const SCOPE_PREFIXES = ['/demo/', '/shared/', '/PWA/icon-'];

/* Edina pot z network-first strategijo: sveže številke so pomembnejše od hitrosti. */
const NETWORK_FIRST_PATHS = ['/demo/data/showcase_facts.json'];

/* 2 · POMOŽNE FUNKCIJE ================================================== */

function isInScope(pathname) {
  for (let i = 0; i < SCOPE_PREFIXES.length; i += 1) {
    if (pathname.indexOf(SCOPE_PREFIXES[i]) === 0) return true;
  }
  return false;
}

function isNetworkFirst(pathname) {
  return NETWORK_FIRST_PATHS.indexOf(pathname) !== -1;
}

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

function isCacheable(response) {
  if (!response) return false;
  if (!response.ok) return false;
  if (response.status !== 200) return false;
  if (response.type === 'opaque' || response.type === 'opaqueredirect') return false;
  if (response.type === 'error') return false;
  return true;
}

function isNavigation(request, url) {
  if (request.mode === 'navigate') return true;
  if (request.destination === 'document') return true;
  if (request.headers.get('accept') && request.headers.get('accept').indexOf('text/html') !== -1) {
    return true;
  }
  return url.pathname === '/demo/' || url.pathname === '/demo/index.html';
}

/* 3 · ODGOVORI V SILI =================================================== */

function assetFailure(error) {
  const message = error && error.message ? error.message : 'offline';
  return new Response('', {
    status: 504,
    statusText: 'Offline',
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-BD-Demo': 'offline ' + message
    }
  });
}

/* Brez vstavljenih slogov: tudi rezervna stran ostane čista. */
function offlineDocument(error) {
  const message = error && error.message ? error.message : 'offline';
  const html = [
    '<!DOCTYPE html>',
    '<html lang="sl" data-lang="sl">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    '<title>BD × AI Lab · brez povezave</title>',
    '<meta name="color-scheme" content="dark">',
    '<meta name="theme-color" content="#000000">',
    '<link rel="manifest" href="/demo/manifest.webmanifest">',
    '<link rel="stylesheet" href="/demo/demo.css">',
    '</head>',
    '<body>',
    '<div id="showcase-app" class="showcase-app" data-profile="60s" data-lang="sl" data-kiosk="false" data-progress="0">',
    '<header class="topbar"><button id="brand-host-trigger" class="brand" type="button">',
    '<span class="brand-mark" aria-hidden="true">8z</span>',
    '<span class="brand-text">BD &times; AI Lab</span></button></header>',
    '<main class="stage-wrap">',
    '<section id="act-copy" class="act-copy">',
    '<p id="act-kicker" class="act-kicker">Brez povezave</p>',
    '<h1 id="act-headline" class="act-headline">Demo ni naložen.</h1>',
    '<p id="act-question" class="act-question">Predpomnjeni pogled še ni pripravljen. Poveži se in osveži stran.</p>',
    '<p id="act-metric" class="act-metric" hidden>' + message + '</p>',
    '</section>',
    '<div id="study-stage" class="study-stage"></div>',
    '<div class="act-foot"><p id="act-guardrail" class="act-guardrail">',
    '<span id="act-guardrail-tag" class="chip chip-r4">R4</span>',
    '<span id="act-guardrail-text">Brez povezave ne pokažemo nobene nove številke.</span>',
    '</p></div>',
    '</main>',
    '<footer class="app-foot"><span class="foot-item">Vsaka številka nosi vir, razpon in datum meritve.</span>',
    '<span class="foot-item">offline</span></footer>',
    '</div>',
    '</body>',
    '</html>'
  ].join('\n');

  return new Response(html, {
    status: 503,
    statusText: 'Offline',
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

/* 4 · NAMESTITEV ======================================================== */

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const requests = PRECACHE_ASSETS.map((path) => new Request(path, { cache: 'reload' }));

      try {
        await cache.addAll(requests);
      } catch (error) {
        /* Ena manjkajoča datoteka ne sme ubiti namestitve: poskusimo vsako
           pot posebej in obdržimo tisto, kar je res dosegljivo. */
        let failures = 0;
        for (let i = 0; i < requests.length; i += 1) {
          try {
            await cache.add(requests[i]);
          } catch (inner) {
            failures += 1;
          }
        }
        if (failures === requests.length) throw error;
        if (failures > 0) {
          self.console.warn('[sw] precache: ' + failures + '/' + requests.length + ' poti ni bilo mogoče predpomniti');
        }
      }

      await self.skipWaiting();
    })()
  );
});

/* 5 · AKTIVACIJA ======================================================== */

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.map((name) => {
          if (name === CACHE_NAME) return Promise.resolve(false);
          if (name.indexOf(CACHE_PREFIX) === 0) return caches.delete(name);
          return Promise.resolve(false);
        })
      );

      if (self.registration && self.registration.navigationPreload) {
        try {
          await self.registration.navigationPreload.disable();
        } catch (error) {
          /* Preload ni na voljo: navigacijo rešujemo sami. */
        }
      }

      await self.clients.claim();
    })()
  );
});

/* 6 · STRATEGIJE ======================================================== */

async function revalidate(request, cache) {
  try {
    const fresh = await fetch(request, { cache: 'no-cache' });
    if (isCacheable(fresh)) {
      await cache.put(request, fresh.clone());
    }
  } catch (error) {
    /* Tiho: obdržimo predpomnjeno različico. */
  }
}

async function cacheFirst(request, event) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  if (cached) {
    if (event && typeof event.waitUntil === 'function') {
      event.waitUntil(revalidate(request, cache));
    }
    return cached;
  }

  try {
    const response = await fetch(request);
    if (isCacheable(response)) {
      const copy = response.clone();
      if (event && typeof event.waitUntil === 'function') {
        event.waitUntil(cache.put(request, copy));
      } else {
        await cache.put(request, copy);
      }
    }
    return response;
  } catch (error) {
    const loose = await cache.match(request, { ignoreSearch: true });
    if (loose) return loose;
    return assetFailure(error);
  }
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);

  try {
    const response = await fetch(request, { cache: 'no-store' });
    if (isCacheable(response)) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) {
      const headers = new Headers(cached.headers);
      headers.set('X-BD-Demo', 'cache-fallback');
      return new Response(cached.body, {
        status: cached.status,
        statusText: cached.statusText,
        headers: headers
      });
    }
    return assetFailure(error);
  }
}

async function handleNavigation(request, event) {
  const cache = await caches.open(CACHE_NAME);

  try {
    const response = await fetch(request);
    if (isCacheable(response)) {
      const copy = response.clone();
      if (event && typeof event.waitUntil === 'function') {
        event.waitUntil(cache.put(OFFLINE_URL, copy));
      }
      return response;
    }
    throw new Error('HTTP ' + response.status);
  } catch (error) {
    const cached =
      (await cache.match(OFFLINE_URL)) ||
      (await caches.match(OFFLINE_URL)) ||
      (await cache.match(OFFLINE_ALIAS));

    if (cached) return cached;
    return offlineDocument(error);
  }
}

/* 7 · FETCH ============================================================= */

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (!request) return;
  if (request.method !== 'GET') return;

  /* Znana Chrome posebnost: 'only-if-cached' je dovoljen samo za same-origin. */
  if (request.cache === 'only-if-cached' && request.mode !== 'same-origin') return;

  /* Range zahtev (video/audio) ne predpomnjujemo. */
  if (request.headers.has('range')) return;

  let url;
  try {
    url = new URL(request.url);
  } catch (error) {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (!isSameOrigin(url)) return;
  if (!isInScope(url.pathname)) return;

  if (isNavigation(request, url)) {
    if (url.pathname.indexOf('/demo/') === 0 || url.pathname === '/demo') {
      event.respondWith(handleNavigation(request, event));
      return;
    }
    return;
  }

  if (isNetworkFirst(url.pathname)) {
    event.respondWith(networkFirst(request));
    return;
  }

  event.respondWith(cacheFirst(request, event));
});

/* 8 · SPOROČILA ======================================================== */

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;

  const type = typeof data === 'string' ? data : data.type;

  if (type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (type === 'PING' || type === 'GET_VERSION') {
    const payload = { type: 'PONG', version: VERSION, cache: CACHE_NAME };
    const port = event.ports && event.ports[0];
    if (port) {
      port.postMessage(payload);
    } else if (event.source && typeof event.source.postMessage === 'function') {
      event.source.postMessage(payload);
    }
  }
});

/* 9 · SAMOČIŠČENJE STANJA ============================================== */

self.addEventListener('sync', (event) => {
  if (event.tag !== 'bdxai-demo-refresh') return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const keys = await cache.keys();
      for (let i = 0; i < keys.length; i += 1) {
        try {
          await revalidate(keys[i], cache);
        } catch (error) {
          /* Tiho: ena pot ne sme ustaviti cele osvežitve. */
        }
      }
    })()
  );
});
