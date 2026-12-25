/* 8Z Hub & 8zip — Theme & Bilingual Controller */
(function () {
  'use strict';
  const root = document.documentElement;

  let savedLang = null;
  let savedTheme = null;
  try {
    const q = new URL(location.href).searchParams.get('lang');
    savedLang = q || localStorage.getItem('mdlxdcc-lang') || localStorage.getItem('8zc-language');
    savedTheme = localStorage.getItem('8zc-theme') || localStorage.getItem('8zc-story-theme');
  } catch (_) {}

  function setLang(lang) {
    const next = lang === 'sl' ? 'sl' : 'en';
    root.dataset.lang = next;
    root.lang = next;
    try {
      localStorage.setItem('mdlxdcc-lang', next);
      localStorage.setItem('8zc-language', next);
    } catch (_) {}
    document.querySelectorAll('[data-set-lang]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.setLang === next));
    });
  }

  function setTheme(theme) {
    const next = theme === 'light' ? 'light' : 'dark';
    root.dataset.theme = next;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = next === 'light' ? '#f4f7fb' : '#06101c';
    try { localStorage.setItem('8zc-theme', next); } catch (_) {}
    document.querySelectorAll('[data-theme-choice]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.themeChoice === next));
    });
  }

  document.querySelectorAll('[data-set-lang]').forEach(b => {
    b.addEventListener('click', () => setLang(b.dataset.setLang));
  });
  document.querySelectorAll('[data-theme-choice]').forEach(b => {
    b.addEventListener('click', () => setTheme(b.dataset.themeChoice));
  });

  setTheme(savedTheme === 'light' ? 'light' : 'dark');
  setLang(savedLang === 'sl' ? 'sl' : 'en');
})();
