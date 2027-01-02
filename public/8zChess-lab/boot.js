/* 8zChess Web PWA — Self-Hosted Bootstrap Loader
 * Loads self-hosted chess.min.js (/chess/js/chess.min.js primary, /js/chess.min.js fallback for chessbest.org)
 * and then starts ./app.js without any inline script tags (strict CSP compliant).
 */

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.async = false;
    el.onload = () => resolve(src);
    el.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(el);
  });
}

async function ensureChessLib() {
  if (typeof globalThis.Chess === 'function') return;
  for (const src of ['/chess/js/chess.min.js', '/js/chess.min.js']) {
    try {
      await loadScript(src);
      if (typeof globalThis.Chess === 'function') return;
    } catch (_) {}
  }
  throw new Error('Could not load self-hosted chess.min.js');
}

ensureChessLib()
  .then(() => import('./app.js?v=20270102-v1911lab'))
  .catch((err) => {
    const banner = document.getElementById('nnueBanner');
    const text = document.getElementById('nnueBannerText');
    if (banner) banner.classList.add('is-error');
    if (text) text.textContent = err?.message || '8zChess bootstrap failed';
  });
