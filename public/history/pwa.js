(function () {
  'use strict';

  var ROOT = new URL('./', location.href).pathname;
  var STATE_KEY = 'humanityHistoryResumeV1';
  var BOOT_KEY = 'humanityHistoryPwaBootV1';
  var RESTORE_KEY = 'humanityHistoryPwaRestoreV1';
  var THEME_KEY = 'humanityHistoryThemeV1';
  var LANG_KEY = 'humanityHistoryLanguageV1';
  var PROGRESS_KEY = 'humanityHistoryProgressV1';
  var deferredInstall = null;

  var CHAPTERS = [
    { num: '01', file: '01_deep_humanity_300000_20000_bce.html', en: 'Deep Humanity', sl: 'Globoka človeškost', rangeEn: '300,000–20,000 BCE', rangeSl: '300.000–20.000 pr. n. št.', cards: 14 },
    { num: '02', file: '02_ice_age_transition_20000_10000_bce.html', en: 'Last Ice Age Transition', sl: 'Prehod iz ledene dobe', rangeEn: '20,000–10,000 BCE', rangeSl: '20.000–10.000 pr. n. št.', cards: 10 },
    { num: '03', file: '03_agriculture_10000_3000_bce.html', en: 'Agriculture & Villages', sl: 'Kmetijstvo in vasi', rangeEn: '10,000–3,000 BCE', rangeSl: '10.000–3.000 pr. n. št.', cards: 7 },
    { num: '04', file: '04_ancient_world_3000_1000_bce.html', en: 'Ancient World', sl: 'Stari svet', rangeEn: '3,000–1,000 BCE', rangeSl: '3.000–1.000 pr. n. št.', cards: 20 },
    { num: '05', file: '05_classical_world_1000_bce_500_ce.html', en: 'Classical & Axial Worlds', sl: 'Klasični in osni svet', rangeEn: '1,000 BCE–500 CE', rangeSl: '1.000 pr. n. št.–500 n. št.', cards: 15 },
    { num: '06', file: '06_medieval_world_500_1500.html', en: 'Medieval Worlds', sl: 'Srednjeveški svetovi', rangeEn: '500–1500 CE', rangeSl: '500–1500', cards: 10 },
    { num: '07', file: '07_early_modern_1500_1800.html', en: 'Early Modern: Ocean & Print', sl: 'Zgodnji novi vek', rangeEn: '1500–1800 CE', rangeSl: '1500–1800', cards: 6 },
    { num: '08', file: '08_industrial_age_1800_1900.html', en: 'Industrial Fire', sl: 'Industrijski ogenj', rangeEn: '1800–1900 CE', rangeSl: '1800–1900', cards: 5 },
    { num: '09', file: '09_machine_age_1900_2000.html', en: 'Machine Century', sl: 'Stoletje strojev', rangeEn: '1900–2000 CE', rangeSl: '1900–2000', cards: 10 },
    { num: '10', file: '10_digital_ai_age_2000_2026.html', en: 'Digital & AI Age', sl: 'Digitalna in AI doba', rangeEn: '2000–2026 CE', rangeSl: '2000–2026', cards: 11 },
    { num: '11', file: '11_one_possible_branch_2026_2036.html', en: 'One Possible Branch (Scenario)', sl: 'Ena možna veja (scenarij)', rangeEn: '2026–2036 (Scenario)', rangeSl: '2026–2036 (scenarij)', cards: 18 }
  ];

  var NAV_DICT = {
    'Contents': 'Kazalo',
    'About': 'O projektu',
    'Methodology': 'Metodologija',
    'Method': 'Metoda',
    'Timeline': 'Časovnica',
    'Timeline map': 'Časovnica',
    'Glossary': 'Slovar',
    'Changelog': 'Spremembe',
    'Future Branch': 'Možna veja',
    'Project Sources': 'Viri projekta',
    'Companions': 'Eseji',
    'Religions': 'Religije',
    'Cards': 'Kartice',
    'People': 'Ljudje',
    'Sources': 'Viri',
    '← Contents': '← Kazalo',
    'Next chapter →': 'Naslednje →',
    '← Previous chapter': '← Prejšnje',
    '← Previous': '← Prejšnje',
    'Next →': 'Naslednje →',
    'Menu': 'Meni',
    'Install': 'Namesti',
    '↑ Top': '↑ Vrh',
    'Deep-Time Explorer': 'Časovni raziskovalec'
  };

  function safeGet(k) {
    try { return localStorage.getItem(k); } catch (e) { return null; }
  }
  function safeSet(k, v) {
    try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ }
  }
  function safeRemove(k) {
    try { localStorage.removeItem(k); } catch (e) { /* storage unavailable */ }
  }
  function getLang() {
    return safeGet(LANG_KEY) === 'sl' ? 'sl' : 'en';
  }
  function currentFile() {
    var seg = location.pathname.split('/').pop() || 'index.html';
    return seg === '' ? 'index.html' : seg;
  }
  function chapterByFile(file) {
    for (var i = 0; i < CHAPTERS.length; i++) {
      if (CHAPTERS[i].file === file) return CHAPTERS[i];
    }
    return null;
  }

  /* --- Theme Manager (WCAG AA Dark / Light) --- */
  function getTheme() {
    var saved = safeGet(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return 'dark';
  }

  function updateThemeButtons(theme) {
    var isLight = theme === 'light';
    var sl = getLang() === 'sl';
    document.querySelectorAll('[data-hist-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
      var nextLabel = isLight
        ? (sl ? 'Preklopi na temno temo' : 'Switch to dark theme')
        : (sl ? 'Preklopi na svetlo temo' : 'Switch to light theme');
      btn.setAttribute('aria-label', nextLabel);
      btn.setAttribute('title', nextLabel);
      var icon = btn.querySelector('.hist-theme-icon');
      var lbl = btn.querySelector('.hist-theme-label');
      if (icon) icon.textContent = isLight ? '☾' : '☀';
      if (lbl) lbl.textContent = isLight ? (sl ? 'Temna' : 'Dark') : (sl ? 'Svetla' : 'Light');
    });
  }

  function applyTheme(theme) {
    var t = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'light' ? '#f5f7fb' : '#05070d');
    updateThemeButtons(t);
    window.dispatchEvent(new CustomEvent('history:themechange', { detail: { theme: t } }));
  }

  window.histGetTheme = getTheme;
  window.histSetTheme = function (theme) {
    var t = theme === 'light' ? 'light' : 'dark';
    safeSet(THEME_KEY, t);
    applyTheme(t);
  };
  window.histToggleTheme = function () {
    window.histSetTheme(getTheme() === 'light' ? 'dark' : 'light');
  };

  /* Apply theme immediately to avoid flash */
  applyTheme(getTheme());

  /* --- Reading Progress & Last-Read Persistence --- */
  function loadProgress() {
    try {
      var raw = safeGet(PROGRESS_KEY);
      if (!raw) return { lastFile: null, lastPart: null, lastCard: null, lastScrollPct: 0, ts: 0, visited: {} };
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return { lastFile: null, lastPart: null, lastCard: null, lastScrollPct: 0, ts: 0, visited: {} };
      if (!parsed.visited || typeof parsed.visited !== 'object') parsed.visited = {};
      return parsed;
    } catch (e) {
      return { lastFile: null, lastPart: null, lastCard: null, lastScrollPct: 0, ts: 0, visited: {} };
    }
  }

  function saveChapterVisit(file, cardId, scrollPct) {
    var ch = chapterByFile(file);
    if (!ch) return loadProgress();
    var p = loadProgress();
    var pct = Math.max(0, Math.min(100, Math.round(scrollPct || 0)));
    var prev = p.visited[ch.num] || { ts: 0, maxPct: 0, lastCard: null };
    p.lastFile = ch.file;
    p.lastPart = ch.num;
    p.lastCard = cardId || prev.lastCard || null;
    p.lastScrollPct = pct;
    p.ts = Date.now();
    p.visited[ch.num] = {
      ts: p.ts,
      maxPct: Math.max(prev.maxPct || 0, pct),
      lastCard: cardId || prev.lastCard || null
    };
    safeSet(PROGRESS_KEY, JSON.stringify(p));
    window.dispatchEvent(new CustomEvent('history:progresschange', { detail: p }));
    return p;
  }

  function clearProgress() {
    safeRemove(PROGRESS_KEY);
    var empty = loadProgress();
    window.dispatchEvent(new CustomEvent('history:progresschange', { detail: empty }));
    return empty;
  }

  window.HistoryProgress = {
    CHAPTERS: CHAPTERS,
    load: loadProgress,
    saveChapterVisit: saveChapterVisit,
    clear: clearProgress,
    chapterByFile: chapterByFile
  };

  function detectVisibleCard() {
    var cards = document.querySelectorAll('.a4-card[id], [id^="card-"]');
    if (!cards.length) return null;
    var best = null;
    var anchorY = window.innerHeight * 0.35;
    for (var i = 0; i < cards.length; i++) {
      var rect = cards[i].getBoundingClientRect();
      if (rect.top <= anchorY) best = cards[i].id;
      else break;
    }
    return best || cards[0].id || null;
  }

  function calcScrollPct() {
    var doc = document.documentElement;
    var max = Math.max(1, doc.scrollHeight - doc.clientHeight);
    return Math.round(((window.scrollY || doc.scrollTop || 0) / max) * 100);
  }

  function trackCurrentChapter() {
    var f = currentFile();
    var ch = chapterByFile(f);
    if (!ch) return;
    var initialCard = location.hash ? location.hash.replace(/^#/, '') : detectVisibleCard();
    saveChapterVisit(ch.file, initialCard, calcScrollPct());
    var timer = 0;
    function onScrollTrack() {
      clearTimeout(timer);
      timer = setTimeout(function () {
        saveChapterVisit(ch.file, detectVisibleCard(), calcScrollPct());
      }, 220);
    }
    addEventListener('scroll', onScrollTrack, { passive: true });
    addEventListener('hashchange', function () {
      saveChapterVisit(ch.file, location.hash ? location.hash.replace(/^#/, '') : detectVisibleCard(), calcScrollPct());
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        saveChapterVisit(ch.file, detectVisibleCard(), calcScrollPct());
      }
    });
  }

  /* --- Inject Theme toggle + Bilingual Nav translation --- */
  function injectThemeButtons() {
    document.querySelectorAll('.hist-lang-switch').forEach(function (sw) {
      if (sw.querySelector('[data-hist-theme-toggle]')) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hist-theme-btn';
      btn.setAttribute('data-hist-theme-toggle', '1');
      btn.innerHTML = '<span class="hist-theme-icon" aria-hidden="true">☀</span><span class="hist-theme-label">Light</span>';
      btn.addEventListener('click', function () {
        window.histToggleTheme();
      });
      sw.insertBefore(btn, sw.firstChild);
    });
    updateThemeButtons(getTheme());
  }

  function translateChrome(lang) {
    var sl = lang === 'sl';
    document.querySelectorAll('.nav a, .mobile-menu-grid a, .mobile-navbtn, .mobile-menu-head span, .back-top, .reader-trust-bar a, .footer-nav a').forEach(function (el) {
      if (!el.dataset.histOrigText) {
        el.dataset.histOrigText = (el.textContent || '').trim();
      }
      var orig = el.dataset.histOrigText;
      if (Object.prototype.hasOwnProperty.call(NAV_DICT, orig)) {
        el.textContent = sl ? NAV_DICT[orig] : orig;
      }
    });
    document.querySelectorAll('[data-hist-lang]').forEach(function (btn) {
      var active = btn.getAttribute('data-hist-lang') === (sl ? 'sl' : 'en');
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    updateThemeButtons(getTheme());
    renderContinueBar();
    markVisitedChapters();
  }

  function hookLanguageSwitch() {
    var prevSetLang = window.histSetLang;
    window.histSetLang = function (lang) {
      var norm = lang === 'sl' ? 'sl' : 'en';
      if (typeof prevSetLang === 'function') {
        prevSetLang(norm);
      } else {
        safeSet(LANG_KEY, norm);
        document.documentElement.lang = norm;
        if (document.body) document.body.classList.toggle('hist-lang-sl', norm === 'sl');
      }
      translateChrome(norm);
      window.dispatchEvent(new CustomEvent('history:langchange', { detail: { lang: norm } }));
    };
    window.histToggleLang = function () {
      window.histSetLang(getLang() === 'sl' ? 'en' : 'sl');
    };
    translateChrome(getLang());
  }

  /* --- Continue Reading Banner & Visited Badges on index/timeline --- */
  function renderContinueBar() {
    var f = currentFile();
    if (f !== 'index.html' && f !== 'timeline.html') return;
    var existing = document.getElementById('histContinueBar');
    var p = loadProgress();
    var ch = p.lastFile ? chapterByFile(p.lastFile) : null;
    if (!ch) {
      if (existing) existing.remove();
      return;
    }
    var sl = getLang() === 'sl';
    var visitedCount = Object.keys(p.visited || {}).length;
    var href = ch.file + (p.lastCard ? '#' + p.lastCard : '');
    var cardNote = p.lastCard ? (' · ' + p.lastCard.replace('card-', sl ? 'kartica ' : 'card ')) : '';

    var bar = existing;
    if (!bar) {
      bar = document.createElement('section');
      bar.id = 'histContinueBar';
      bar.className = 'hist-continue-bar';
      bar.setAttribute('aria-label', sl ? 'Nadaljuj branje' : 'Continue reading');
      var hero = document.querySelector('main .hero');
      if (hero && hero.parentNode) {
        hero.parentNode.insertBefore(bar, hero.nextSibling);
      } else {
        var main = document.querySelector('main');
        if (main) main.insertBefore(bar, main.firstChild);
      }
    }
    bar.innerHTML =
      '<div class="hist-continue-meta">' +
        '<div class="hist-continue-kicker">' + (sl ? 'Shranjen napredek · ' + visitedCount + '/11 poglavij' : 'Saved reading progress · ' + visitedCount + '/11 chapters') + '</div>' +
        '<div class="hist-continue-title">' + ch.num + ' · ' + (sl ? ch.sl : ch.en) + cardNote + ' (' + (p.lastScrollPct || 0) + '%)</div>' +
      '</div>' +
      '<div class="hist-continue-actions">' +
        '<a class="hist-continue-btn" href="' + href + '">' + (sl ? 'Nadaljuj branje →' : 'Continue reading →') + '</a>' +
        '<button type="button" class="hist-continue-reset" data-hist-reset-progress>' + (sl ? 'Počisti' : 'Reset') + '</button>' +
      '</div>';

    var resetBtn = bar.querySelector('[data-hist-reset-progress]');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        clearProgress();
        renderContinueBar();
        markVisitedChapters();
      });
    }
  }

  function markVisitedChapters() {
    var p = loadProgress();
    var visited = p.visited || {};
    var sl = getLang() === 'sl';
    document.querySelectorAll('.toc-part').forEach(function (part) {
      var numEl = part.querySelector('.part-num');
      if (!numEl) return;
      var num = (numEl.textContent || '').trim();
      var titleWrap = part.querySelector('.part-title');
      if (!titleWrap) return;
      var badge = titleWrap.querySelector('.hist-read-badge');
      if (visited[num]) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'hist-read-badge';
          titleWrap.appendChild(badge);
        }
        badge.textContent = (sl ? '✓ Brano ' : '✓ Read ') + (visited[num].maxPct || 0) + '%';
      } else if (badge) {
        badge.remove();
      }
    });
    document.querySelectorAll('.timeline-item').forEach(function (item) {
      var sm = item.querySelector('small');
      if (!sm) return;
      var m = (sm.textContent || '').match(/(\d{2})/);
      if (!m) return;
      var num = m[1];
      var badge = item.querySelector('.hist-read-badge');
      if (visited[num]) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'hist-read-badge';
          sm.insertAdjacentElement('afterend', badge);
        }
        badge.textContent = (sl ? '✓ ' : '✓ ') + (visited[num].maxPct || 0) + '%';
      } else if (badge) {
        badge.remove();
      }
    });
  }

  /* --- Original PWA Standalone Resume + Auto-Hide Reader Controls + Install --- */
  function standalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }
  function loadState() {
    try {
      var r = safeGet(STATE_KEY);
      if (!r) return null;
      var s = JSON.parse(r);
      return s && typeof s.path === 'string' ? s : null;
    } catch (e) { return null; }
  }
  function saveState() {
    if (!location.pathname.startsWith(ROOT)) return;
    safeSet(STATE_KEY, JSON.stringify({ path: location.pathname, y: Math.max(0, Math.round(window.scrollY || 0)), ts: Date.now() }));
  }
  function resume() {
    if (!standalone()) return false;
    var s = loadState();
    var boot = sessionStorage.getItem(BOOT_KEY);
    if (!boot) {
      sessionStorage.setItem(BOOT_KEY, '1');
      if (s && s.path && s.path.startsWith(ROOT)) {
        if (s.path !== location.pathname) {
          sessionStorage.setItem(RESTORE_KEY, '1');
          location.replace(s.path);
          return true;
        }
        requestAnimationFrame(function () { setTimeout(function () { scrollTo(0, Math.max(0, s.y || 0)); }, 80); });
      }
    } else if (sessionStorage.getItem(RESTORE_KEY) === '1' && s && s.path === location.pathname) {
      sessionStorage.removeItem(RESTORE_KEY);
      requestAnimationFrame(function () { setTimeout(function () { scrollTo(0, Math.max(0, s.y || 0)); }, 80); });
    }
    return false;
  }
  function reader() {
    var c = document.querySelector('.reader-controls');
    if (!c) return;
    var last = scrollY || 0, tick = false, lock = 0;
    function show() { document.body.classList.remove('history-reader-controls-hidden'); }
    function hide() { document.body.classList.add('history-reader-controls-hidden'); }
    c.addEventListener('pointerdown', function () { lock = Date.now() + 900; show(); }, { passive: true });
    c.addEventListener('focusin', function () { lock = Date.now() + 900; show(); });
    addEventListener('scroll', function () {
      if (tick) return;
      tick = true;
      requestAnimationFrame(function () {
        var y = Math.max(0, scrollY || 0), d = y - last;
        if (y < 24 || Date.now() < lock) show();
        else if (Math.abs(d) >= 10) { d > 0 ? hide() : show(); last = y; }
        tick = false;
      });
    }, { passive: true });
  }
  function modal(msg) {
    var old = document.querySelector('.history-install-modal');
    if (old) old.remove();
    var sl = getLang() === 'sl';
    var w = document.createElement('div');
    w.className = 'history-install-modal';
    w.setAttribute('role', 'dialog');
    w.setAttribute('aria-modal', 'true');
    var c = document.createElement('div');
    c.className = 'history-install-card';
    var h = document.createElement('h2');
    h.textContent = sl ? 'Namesti Zgodovino Človeštva' : 'Install Humanity History';
    var p = document.createElement('p');
    p.innerHTML = msg;
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = sl ? 'Zapri' : 'Close';
    b.addEventListener('click', function () { w.remove(); });
    c.append(h, p, b);
    w.append(c);
    w.addEventListener('click', function (e) { if (e.target === w) w.remove(); });
    document.body.append(w);
    b.focus();
  }
  function install() {
    if (standalone()) return;
    if (deferredInstall) {
      deferredInstall.prompt();
      deferredInstall.userChoice.finally(function () { deferredInstall = null; });
      return;
    }
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
    var sl = getLang() === 'sl';
    if (sl) {
      modal(ios
        ? 'V Safariju tapni <strong>Deli</strong> in nato <strong>Dodaj na začetni zaslon</strong>. Po prvem uspešnem nalaganju je celotna zbirka na voljo brez povezave.'
        : 'Uporabi ukaz brskalnika <strong>Namesti aplikacijo</strong> ali <strong>Dodaj na začetni zaslon</strong>. Za branje brez povezave stran enkrat naloži s povezavo.');
    } else {
      modal(ios
        ? 'In Safari tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>. After the first successful online load, the complete History reading set is available offline.'
        : 'Use your browser\'s <strong>Install app</strong> or <strong>Add to Home Screen</strong> command. Load once online before relying on offline reading.');
    }
  }
  function links() {
    if (standalone()) return;
    document.querySelectorAll('.nav,.mobile-menu-grid').forEach(function (t) {
      if (t.querySelector('.history-install-link')) return;
      var a = document.createElement('a');
      a.href = '#';
      a.className = 'history-install-link';
      a.textContent = 'Install';
      a.dataset.histOrigText = 'Install';
      a.setAttribute('aria-label', 'Install Humanity History');
      a.addEventListener('click', function (e) { e.preventDefault(); install(); });
      t.appendChild(a);
    });
  }

  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredInstall = e; });
  addEventListener('appinstalled', function () { document.querySelectorAll('.history-install-link').forEach(function (e) { e.remove(); }); });

  if ('serviceWorker' in navigator) {
    addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () {});
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (resume()) return;
    injectThemeButtons();
    reader();
    links();
    hookLanguageSwitch();
    trackCurrentChapter();
    renderContinueBar();
    markVisitedChapters();

    var t = 0;
    addEventListener('scroll', function () {
      clearTimeout(t);
      t = setTimeout(saveState, 160);
    }, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') saveState();
    });
    addEventListener('pagehide', saveState);
  });
})();
