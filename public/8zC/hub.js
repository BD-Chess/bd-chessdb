(() => {
  'use strict';
  const read = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const store = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const params = new URLSearchParams(location.search);

  function setLang(lang) {
    const l = lang === 'en' ? 'en' : 'sl';
    document.documentElement.lang = l;
    store('8zc-language', l);
    document.querySelectorAll('.languages button[data-lang]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.lang === l));
    });
  }

  function setTheme(theme) {
    const t = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    store('8zc-theme', t);
    const btn = document.getElementById('theme');
    if (btn) btn.textContent = t === 'dark' ? '☀ Light' : '☾ Dark';
  }

  const reqLang = params.get('lang');
  setLang(reqLang === 'en' || reqLang === 'sl' ? reqLang : (read('8zc-language') || 'sl'));
  setTheme(read('8zc-theme') === 'light' ? 'light' : 'dark');

  document.querySelectorAll('.languages button[data-lang]').forEach((b) => {
    b.addEventListener('click', () => setLang(b.dataset.lang));
  });
  const themeBtn = document.getElementById('theme');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    });
  }
})();
