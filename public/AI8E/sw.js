"use strict";

// AI8 Evolving PWA Service Worker — strictly scoped to /AI8E/ (or /ai8e/).
// Network-first so online visits always receive the newest living edition;
// offline visits gracefully serve the cached shell, icons, diagrams, and manifest.
const VERSION = "ai8e-pwa-20261204-r1";
const PREFIX = "ai8e-pwa-";
const CACHE = PREFIX + VERSION;
const SHELL = [
  "/AI8E/",
  "/AI8E/index.html",
  "/AI8E/ai8e.css?v=0.02-pwa1",
  "/AI8E/ai8e.js?v=0.02-pwa1",
  "/AI8E/manifest.webmanifest",
  "/AI8E/versions/manifest.json",
  "/AI8E/icons/favicon-32.png",
  "/AI8E/icons/apple-touch-icon.png",
  "/AI8E/icons/icon-192.png",
  "/AI8E/icons/icon-512.png",
  "/AI8E/icons/icon-maskable-512.png",
  "/AI8E/assets/ai8-system-overview-r1.jpg",
  "/AI8E/assets/ai8-system-detailed-r1.jpg",
  "/AI8E/assets/ai8-stream-of-thought-r1.jpg",
  "/AI8E/assets/ai8-system-overview-r1-en.jpg",
  "/AI8E/assets/ai8-system-detailed-r1-en.jpg",
  "/AI8E/assets/ai8-stream-of-thought-r1-en.jpg"
];

function isInScope(pathname) {
  const lower = pathname.toLowerCase();
  return lower === "/ai8e" || lower.startsWith("/ai8e/");
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        Promise.all(
          SHELL.map((url) =>
            fetch(url, { cache: "no-store" })
              .then((res) => (res.ok ? cache.put(url, res) : null))
              .catch(() => null)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(PREFIX) && k !== CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !isInScope(url.pathname)) return;

  event.respondWith(
    fetch(req, { cache: "no-store" })
      .then((res) => {
        if (res && res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cache = await caches.open(CACHE);
        const exact = await cache.match(req, { ignoreSearch: false });
        if (exact) return exact;
        const noQuery = await cache.match(url.pathname, { ignoreSearch: true });
        if (noQuery) return noQuery;
        if (req.mode === "navigate") {
          return (await cache.match("/AI8E/")) || (await cache.match("/AI8E/index.html"));
        }
        return new Response("Offline", { status: 503, statusText: "Offline" });
      })
  );
});
