/* CURRENT optional runtime extension. sw.js remains generated normally.
 * Shared shell + optional offline engine packages + DATA preflight.
 * The generated shell owns atomic install/activation; optional packages stay separate.
 */
importScripts('sw.js','js/8zc-engine-assets-manifest.js','js/8zc-engine-assets-sw.js');

// Read-only DATA preflight: include older/uncontrolled CURRENT clients too.
self.addEventListener('message', event => {
  if (!event.ports?.[0]) return;
  if(event.data?.type==='CHESS_OFFLINE_SHELL') {
    event.ports[0].postMessage({release:RELEASE,cacheName:CACHE_NAME,root:ROOT.href,hashes:ASSET_HASHES});return;
  }
  if (event.data?.type !== 'CHESS_DATA_STATE') return;
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    event.ports[0].postMessage({ release: RELEASE, clients: clients.filter(client => new URL(client.url).pathname.startsWith(ROOT.pathname)).map(client => client.id) });
  })());
});
