/* Shared accessible navigation + theme + language helper for /AC/ subpages & /Mix/MP3_Resurrection.html */
(function () {
  'use strict';

  function applyTheme(theme) {
    const t = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    const btn = document.getElementById('theme-btn');
    if (btn) {
      btn.textContent = t === 'light' ? '☀' : '☾';
      btn.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false');
      btn.setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    }
    try { localStorage.setItem('8z-theme', t); } catch (_) {}
  }

  function applyLang(lang) {
    const l = lang === 'sl' ? 'sl' : 'en';
    document.documentElement.dataset.lang = l;
    document.documentElement.lang = l;
    const btnEn = document.getElementById('lang-en');
    const btnSl = document.getElementById('lang-sl');
    if (btnEn) {
      btnEn.classList.toggle('active', l === 'en');
      btnEn.setAttribute('aria-pressed', l === 'en' ? 'true' : 'false');
    }
    if (btnSl) {
      btnSl.classList.toggle('active', l === 'sl');
      btnSl.setAttribute('aria-pressed', l === 'sl' ? 'true' : 'false');
    }
    try { localStorage.setItem('8z-lang', l); } catch (_) {}
  }

  function initSubnav() {
    let savedTheme = 'dark';
    let savedLang = 'en';
    try {
      savedTheme = localStorage.getItem('8z-theme') || 'dark';
      savedLang = localStorage.getItem('8z-lang') || 'en';
    } catch (_) {}
    applyTheme(savedTheme);
    if (document.getElementById('lang-en') || document.getElementById('lang-sl')) {
      applyLang(savedLang);
    }

    const btnTheme = document.getElementById('theme-btn');
    if (btnTheme) {
      btnTheme.addEventListener('click', () => {
        applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
      });
    }
    const btnEn = document.getElementById('lang-en');
    const btnSl = document.getElementById('lang-sl');
    if (btnEn) btnEn.addEventListener('click', () => applyLang('en'));
    if (btnSl) btnSl.addEventListener('click', () => applyLang('sl'));

    const toggle = document.getElementById('ac-menu-toggle');
    const links = document.getElementById('ac-nav-links');
    if (toggle && links) {
      toggle.addEventListener('click', () => {
        const open = links.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && links.classList.contains('open')) {
          links.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
          toggle.focus();
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSubnav);
  } else {
    initSubnav();
  }
})();
