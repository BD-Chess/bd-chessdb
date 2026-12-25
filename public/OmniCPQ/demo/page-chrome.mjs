// Shared bilingual (SL/EN) and Dark/Light theme chrome controller for OmniCPQ public help pages.
// Zero network calls, zero external dependencies, strict CSP compatible.

const STORAGE_LANG = 'omnicpq_public_lang';
const STORAGE_THEME = 'omnicpq_public_theme';

function readPref(key, allowed, fallback) {
  try {
    const v = localStorage.getItem(key);
    if (allowed.includes(v)) return v;
  } catch { /* ignore */ }
  return fallback;
}

function initPageChrome() {
  const doc = document;
  const themeBtn = doc.getElementById('btn-theme');
  const langBtn = doc.getElementById('btn-lang');
  const live = doc.getElementById('a11y-live');

  let lang = readPref(STORAGE_LANG, ['sl', 'en'], 'sl');
  let theme = readPref(STORAGE_THEME, ['dark', 'light'], 'dark');

  function sync() {
    doc.documentElement.lang = lang;
    doc.documentElement.dataset.theme = theme;
    const titleSl = doc.documentElement.dataset.titleSl;
    const titleEn = doc.documentElement.dataset.titleEn;
    if (titleSl && titleEn) {
      doc.title = lang === 'sl' ? titleSl : titleEn;
    }

    for (const node of doc.querySelectorAll('[data-sl][data-en]')) {
      node.textContent = lang === 'sl' ? node.dataset.sl : node.dataset.en;
    }

    if (themeBtn) {
      themeBtn.textContent = theme === 'dark'
        ? (lang === 'sl' ? 'Svetla tema' : 'Light theme')
        : (lang === 'sl' ? 'Temna tema' : 'Dark theme');
      themeBtn.setAttribute('aria-pressed', String(theme === 'light'));
    }

    if (langBtn) {
      langBtn.textContent = lang === 'sl' ? 'EN' : 'SL';
      langBtn.setAttribute('aria-label', lang === 'sl' ? 'Switch language to English' : 'Preklopi jezik v slovenščino');
    }
  }

  themeBtn?.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(STORAGE_THEME, theme); } catch { /* ignore */ }
    sync();
    if (live) live.textContent = theme === 'dark'
      ? (lang === 'sl' ? 'Temna tema aktivna' : 'Dark theme active')
      : (lang === 'sl' ? 'Svetla tema aktivna' : 'Light theme active');
  });

  langBtn?.addEventListener('click', () => {
    lang = lang === 'sl' ? 'en' : 'sl';
    try { localStorage.setItem(STORAGE_LANG, lang); } catch { /* ignore */ }
    sync();
    if (live) live.textContent = lang === 'sl' ? 'Jezik: slovenščina' : 'Language: English';
  });

  sync();
}

if (typeof document !== 'undefined') {
  initPageChrome();
}
