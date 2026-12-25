(function () {
  'use strict';

  /* ========================================================================
     1. GLOBAL PAGE SHELL: LANGUAGE, THEME (DARK/LIGHT), PROGRESS, READER SIZE
     ======================================================================== */
  var LANG_KEY = 'bdLangPref';
  var THEME_KEY = 'lciTheme';
  var READER_KEY = 'lciReaderSize';
  var PROFILE_KEY = 'lci_rci_sim_profile_v1';

  var simInstances = [];

  function safeGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
      return true;
    } catch (e) {
      return false;
    }
  }

  function currentLang() {
    return document.documentElement.getAttribute('data-lang') === 'en' ? 'en' : 'sl';
  }

  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }

  function applyLang(lang) {
    lang = lang === 'en' ? 'en' : 'sl';
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('lang', lang);
    safeSet(LANG_KEY, lang);
    document.querySelectorAll('[data-set-lang]').forEach(function (btn) {
      var active = btn.getAttribute('data-set-lang') === lang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    updateThemeButtons();
    simInstances.forEach(function (inst) {
      inst.onEnvChange();
    });
  }

  function updateThemeButtons() {
    var theme = currentTheme();
    var lang = currentLang();
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      var isLight = theme === 'light';
      btn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
      if (lang === 'en') {
        btn.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
        btn.textContent = isLight ? '\u263E Dark' : '\u2600 Light';
      } else {
        btn.setAttribute('aria-label', isLight ? 'Preklopi na temno temo' : 'Preklopi na svetlo temo');
        btn.textContent = isLight ? '\u263E Temna' : '\u2600 Svetla';
      }
    });
  }

  function applyTheme(theme) {
    theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    safeSet(THEME_KEY, theme);
    updateThemeButtons();
    simInstances.forEach(function (inst) {
      inst.redrawCharts(true);
    });
  }

  function initGlobalShell() {
    var savedLang = safeGet(LANG_KEY);
    if (savedLang === 'sl' || savedLang === 'en') {
      applyLang(savedLang);
    } else {
      applyLang(document.documentElement.getAttribute('data-lang') || 'sl');
    }

    var savedTheme = safeGet(THEME_KEY);
    if (savedTheme === 'light' || savedTheme === 'dark') {
      applyTheme(savedTheme);
    } else {
      applyTheme('dark');
    }

    document.addEventListener('click', function (ev) {
      var langBtn = ev.target.closest && ev.target.closest('[data-set-lang]');
      if (langBtn) {
        applyLang(langBtn.getAttribute('data-set-lang'));
        return;
      }
      var themeBtn = ev.target.closest && ev.target.closest('[data-theme-toggle]');
      if (themeBtn) {
        applyTheme(currentTheme() === 'light' ? 'dark' : 'light');
      }
    });

    // Scroll progress
    var bar = document.getElementById('progress');
    if (bar) {
      var updateBar = function () {
        var h = document.documentElement;
        var max = (h.scrollHeight - h.clientHeight) || 1;
        bar.style.width = Math.min(100, Math.max(0, (h.scrollTop / max) * 100)) + '%';
      };
      document.addEventListener('scroll', updateBar, { passive: true });
      updateBar();
    }

    // Reader font size controls
    var levels = [90, 100, 112, 125, 140];
    var labels = ['XS', 'M', 'L', 'XL', 'XXL'];
    var getIdx = function () {
      var v = parseInt(safeGet(READER_KEY), 10);
      return isNaN(v) ? 1 : Math.max(0, Math.min(levels.length - 1, v));
    };
    var applySize = function (i) {
      document.documentElement.style.fontSize = levels[i] + '%';
      safeSet(READER_KEY, String(i));
      var lab = document.getElementById('readerSizeLabel');
      if (lab) lab.textContent = labels[i] + ' ' + levels[i] + '%';
    };
    applySize(getIdx());
    document.addEventListener('click', function (ev) {
      var dec = ev.target.closest && ev.target.closest('[data-reader-dec]');
      var inc = ev.target.closest && ev.target.closest('[data-reader-inc]');
      if (dec) applySize(Math.max(0, getIdx() - 1));
      if (inc) applySize(Math.min(levels.length - 1, getIdx() + 1));
    });
  }

  /* ========================================================================
     2. VERIFIED LCI v0.26 MAIN32 DATASET (ALL 32 COUNTRIES x 7 DIMENSIONS)
     ======================================================================== */
  var DIMENSIONS = [
    {
      key: 'material',
      colorDark: '#fbbf24',
      colorLight: '#b45309',
      shortSl: 'Material',
      shortEn: 'Material',
      sl: 'Materialna blaginja ve\u010dine',
      en: 'Majority Material Life',
      defaultRaw: 25
    },
    {
      key: 'health',
      colorDark: '#4ade80',
      colorLight: '#047857',
      shortSl: 'Zdravje',
      shortEn: 'Health',
      sl: 'Zdravje in vitalnost (LPi)',
      en: 'Health & Vitality (LPi)',
      defaultRaw: 12
    },
    {
      key: 'safety',
      colorDark: '#38e8ff',
      colorLight: '#0369a1',
      shortSl: 'Varnost',
      shortEn: 'Safety',
      sl: 'Vsakdanja varnost in svoboda',
      en: 'Everyday Safety & Freedom',
      defaultRaw: 30
    },
    {
      key: 'rci',
      colorDark: '#ff7b97',
      colorLight: '#be123c',
      shortSl: 'RCI / Dr\u017eava',
      shortEn: 'RCI / State',
      sl: 'Ne-plenilska dr\u017eava / RCI-lite',
      en: 'State Non-Predation / RCI-lite',
      defaultRaw: 5
    },
    {
      key: 'nature',
      colorDark: '#2dd4bf',
      colorLight: '#0f766e',
      shortSl: 'Okolje',
      shortEn: 'Nature',
      sl: 'Okolje in uporabna narava',
      en: 'Environment & Usable Nature',
      defaultRaw: 10
    },
    {
      key: 'social',
      colorDark: '#c4b5fd',
      colorLight: '#6d28d9',
      shortSl: 'Kohezija',
      shortEn: 'Cohesion',
      sl: 'Socialna kohezija',
      en: 'Social Cohesion & Contribution',
      defaultRaw: 15
    },
    {
      key: 'opp',
      colorDark: '#fb923c',
      colorLight: '#c2410c',
      shortSl: 'Prihodnost',
      shortEn: 'Future',
      sl: 'Prihodnost in inovacije',
      en: 'Opportunity & Innovation',
      defaultRaw: 3
    }
  ];

  var PRESETS = {
    lci_v026: {
      id: 'lci_v026',
      sl: 'LCI v0.26 Referenca',
      en: 'LCI v0.26 Reference',
      weights: { material: 25, health: 12, safety: 30, rci: 5, nature: 10, social: 15, opp: 3 }
    },
    balanced: {
      id: 'balanced',
      sl: 'Uravnote\u017eeni',
      en: 'Balanced (Equal)',
      weights: { material: 50, health: 50, safety: 50, rci: 50, nature: 50, social: 50, opp: 50 }
    },
    material: {
      id: 'material',
      sl: 'Materialni',
      en: 'Material Focus',
      weights: { material: 42, health: 10, safety: 15, rci: 5, nature: 5, social: 7, opp: 16 }
    },
    rci: {
      id: 'rci',
      sl: 'Ne-plenilska dr\u017eava RCI',
      en: 'Non-Predatory State RCI',
      weights: { material: 16, health: 8, safety: 18, rci: 35, nature: 6, social: 6, opp: 11 }
    },
    health_env: {
      id: 'health_env',
      sl: 'Zdravje & Okolje',
      en: 'Health & Environment',
      weights: { material: 8, health: 30, safety: 15, rci: 4, nature: 30, social: 10, opp: 3 }
    }
  };

  var PRESET_ORDER = ['lci_v026', 'balanced', 'material', 'rci', 'health_env'];

  // Exact published LCI v0.26 MAIN32 sub-index scores + derived WDI-only nature layer
  var COUNTRIES = [
    { iso3: 'SVN', sl: 'Slovenija', en: 'Slovenia', eu: true, exyu: true, lci_pub: 77.85, rank_pub: 1, safety: 88.70, material: 70.85, social: 83.69, health: 68.47, nature: 80.28, nature_wdi: 68.23, rci: 58.06, opp: 60.97 },
    { iso3: 'NOR', sl: 'Norve\u0161ka', en: 'Norway', eu: true, exyu: false, lci_pub: 76.04, rank_pub: 2, safety: 81.61, material: 78.46, social: 72.21, health: 85.22, nature: 48.12, nature_wdi: 28.62, rci: 87.10, opp: 57.42 },
    { iso3: 'CHE', sl: '\u0160vica', en: 'Switzerland', eu: true, exyu: false, lci_pub: 73.62, rank_pub: 3, safety: 88.66, material: 70.30, social: 62.09, health: 79.19, nature: 43.97, nature_wdi: 16.17, rci: 74.19, opp: 84.19 },
    { iso3: 'NLD', sl: 'Nizozemska', en: 'Netherlands', eu: true, exyu: false, lci_pub: 66.48, rank_pub: 4, safety: 67.04, material: 80.57, social: 79.88, health: 57.54, nature: 43.02, nature_wdi: 47.12, rci: 16.13, opp: 74.19 },
    { iso3: 'IRL', sl: 'Irska', en: 'Ireland', eu: false, exyu: false, lci_pub: 64.07, rank_pub: 5, safety: 68.30, material: 70.24, social: 55.89, health: 76.17, nature: 32.54, nature_wdi: 14.24, rci: 77.42, opp: 45.81 },
    { iso3: 'JPN', sl: 'Japonska', en: 'Japan', eu: false, exyu: false, lci_pub: 63.52, rank_pub: 6, safety: 83.19, material: 32.37, social: 54.96, health: 62.33, nature: 71.84, nature_wdi: 73.34, rci: 96.77, opp: 90.97 },
    { iso3: 'FIN', sl: 'Finska', en: 'Finland', eu: false, exyu: false, lci_pub: 63.04, rank_pub: 7, safety: 68.81, material: 65.51, social: 55.05, health: 54.79, nature: 53.68, nature_wdi: 52.68, rci: 80.65, opp: 59.68 },
    { iso3: 'DNK', sl: 'Danska', en: 'Denmark', eu: true, exyu: false, lci_pub: 62.99, rank_pub: 8, safety: 66.18, material: 64.64, social: 59.46, health: 73.05, nature: 44.25, nature_wdi: 37.85, rci: 54.84, opp: 70.65 },
    { iso3: 'SGP', sl: 'Singapur', en: 'Singapore', eu: false, exyu: false, lci_pub: 62.66, rank_pub: 9, safety: 78.51, material: 70.04, social: 50.93, health: 62.43, nature: 12.72, nature_wdi: 6.82, rci: 67.74, opp: 60.32 },
    { iso3: 'SWE', sl: '\u0160vedska', en: 'Sweden', eu: true, exyu: false, lci_pub: 62.63, rank_pub: 10, safety: 54.67, material: 65.42, social: 52.42, health: 75.96, nature: 57.74, nature_wdi: 57.54, rci: 96.77, opp: 76.13 },
    { iso3: 'AUT', sl: 'Avstrija', en: 'Austria', eu: true, exyu: false, lci_pub: 61.41, rank_pub: 11, safety: 55.19, material: 71.07, social: 59.51, health: 49.06, nature: 78.58, nature_wdi: 77.38, rci: 41.94, opp: 77.10 },
    { iso3: 'FRA', sl: 'Francija', en: 'France', eu: false, exyu: false, lci_pub: 53.65, rank_pub: 12, safety: 55.08, material: 49.46, social: 36.70, health: 59.94, nature: 72.36, nature_wdi: 67.66, rci: 64.52, opp: 53.23 },
    { iso3: 'CZE', sl: '\u010ce\u0161ka', en: 'Czechia', eu: true, exyu: false, lci_pub: 53.18, rank_pub: 13, safety: 41.90, material: 61.05, social: 82.87, health: 38.76, nature: 48.22, nature_wdi: 46.72, rci: 35.48, opp: 55.48 },
    { iso3: 'ESP', sl: '\u0160panija', en: 'Spain', eu: false, exyu: false, lci_pub: 52.79, rank_pub: 14, safety: 70.69, material: 36.86, social: 23.07, health: 66.29, nature: 67.68, nature_wdi: 61.78, rci: 70.97, opp: 21.29 },
    { iso3: 'ITA', sl: 'Italija', en: 'Italy', eu: false, exyu: false, lci_pub: 52.57, rank_pub: 15, safety: 67.82, material: 50.35, social: 30.02, health: 60.41, nature: 57.07, nature_wdi: 38.27, rci: 32.26, opp: 18.71 },
    { iso3: 'KOR', sl: 'Ju\u017ena Koreja', en: 'South Korea', eu: false, exyu: false, lci_pub: 52.39, rank_pub: 16, safety: 47.77, material: 41.96, social: 54.96, health: 56.56, nature: 50.87, nature_wdi: 44.97, rci: 90.32, opp: 97.74 },
    { iso3: 'HRV', sl: 'Hrva\u0161ka', en: 'Croatia', eu: true, exyu: true, lci_pub: 51.29, rank_pub: 17, safety: 57.06, material: 49.07, social: 50.39, health: 50.52, nature: 69.03, nature_wdi: 58.43, rci: 12.90, opp: 24.52 },
    { iso3: 'AUS', sl: 'Avstralija', en: 'Australia', eu: false, exyu: false, lci_pub: 51.23, rank_pub: 18, safety: 36.59, material: 56.50, social: 51.98, health: 72.89, nature: 57.29, nature_wdi: 50.99, rci: 38.71, opp: 63.87 },
    { iso3: 'CAN', sl: 'Kanada', en: 'Canada', eu: false, exyu: false, lci_pub: 50.45, rank_pub: 19, safety: 57.65, material: 53.39, social: 49.21, health: 45.11, nature: 46.54, nature_wdi: 35.54, rci: 19.35, opp: 46.45 },
    { iso3: 'DEU', sl: 'Nem\u010dija', en: 'Germany', eu: true, exyu: false, lci_pub: 50.37, rank_pub: 20, safety: 50.43, material: 48.83, social: 41.99, health: 32.88, nature: 62.20, nature_wdi: 72.20, rci: 83.87, opp: 79.35 },
    { iso3: 'SVK', sl: 'Slova\u0161ka', en: 'Slovakia', eu: false, exyu: false, lci_pub: 48.10, rank_pub: 21, safety: 44.93, material: 51.01, social: 65.30, health: 17.43, nature: 69.57, nature_wdi: 79.07, rci: 48.39, opp: 20.32 },
    { iso3: 'GBR', sl: 'Zdru\u017eeno kraljestvo', en: 'United Kingdom', eu: false, exyu: false, lci_pub: 47.79, rank_pub: 22, safety: 62.14, material: 42.06, social: 35.53, health: 29.60, nature: 55.92, nature_wdi: 56.62, rci: 45.16, opp: 63.23 },
    { iso3: 'EST', sl: 'Estonija', en: 'Estonia', eu: false, exyu: false, lci_pub: 43.16, rank_pub: 23, safety: 43.35, material: 29.53, social: 36.36, health: 47.24, nature: 53.60, nature_wdi: 63.10, rci: 96.77, opp: 48.39 },
    { iso3: 'NZL', sl: 'Nova Zelandija', en: 'New Zealand', eu: false, exyu: false, lci_pub: 42.30, rank_pub: 24, safety: 14.95, material: 44.68, social: 51.81, health: 73.10, nature: 78.03, nature_wdi: 74.83, rci: 22.58, opp: 39.03 },
    { iso3: 'PRT', sl: 'Portugalska', en: 'Portugal', eu: false, exyu: false, lci_pub: 41.16, rank_pub: 25, safety: 41.41, material: 39.50, social: 37.71, health: 45.01, nature: 62.72, nature_wdi: 56.72, rci: 9.68, opp: 34.84 },
    { iso3: 'HUN', sl: 'Mad\u017earska', en: 'Hungary', eu: false, exyu: false, lci_pub: 38.32, rank_pub: 26, safety: 32.51, material: 34.20, social: 54.74, health: 36.37, nature: 36.15, nature_wdi: 37.15, rci: 61.29, opp: 25.48 },
    { iso3: 'POL', sl: 'Poljska', en: 'Poland', eu: false, exyu: false, lci_pub: 38.18, rank_pub: 27, safety: 17.42, material: 51.78, social: 68.09, health: 24.56, nature: 55.11, nature_wdi: 63.31, rci: 3.23, opp: 39.03 },
    { iso3: 'USA', sl: 'ZDA', en: 'United States', eu: false, exyu: false, lci_pub: 37.39, rank_pub: 28, safety: 24.00, material: 54.84, social: 43.43, health: 8.27, nature: 49.10, nature_wdi: 40.20, rci: 29.03, opp: 87.10 },
    { iso3: 'MNE', sl: '\u010crna gora', en: 'Montenegro', eu: false, exyu: true, lci_pub: 32.61, rank_pub: 29, safety: 48.43, material: 13.12, social: 13.83, health: 43.95, nature: 69.61, nature_wdi: 54.51, rci: 6.45, opp: 5.48 },
    { iso3: 'SRB', sl: 'Srbija', en: 'Serbia', eu: false, exyu: true, lci_pub: 27.45, rank_pub: 30, safety: 33.83, material: 15.45, social: 23.37, health: 29.92, nature: 33.55, nature_wdi: 24.15, rci: 51.61, opp: 13.55 },
    { iso3: 'BIH', sl: 'Bosna in Hercegovina', en: 'Bosnia and Herzegovina', eu: false, exyu: true, lci_pub: 24.98, rank_pub: 31, safety: 30.85, material: 19.73, social: 30.45, health: 9.00, nature: 38.36, nature_wdi: 27.16, rci: 25.81, opp: 0.65 },
    { iso3: 'MKD', sl: 'Severna Makedonija', en: 'North Macedonia', eu: false, exyu: true, lci_pub: 22.72, rank_pub: 32, safety: 32.62, material: 14.78, social: 17.48, health: 4.53, nature: 59.28, nature_wdi: 70.98, rci: 0.00, opp: 4.84 }
  ];

  var COUNTRY_BY_ISO = {};
  COUNTRIES.forEach(function (c) {
    COUNTRY_BY_ISO[c.iso3] = c;
  });

  // Deterministic Halton sequence bases (primes) for 128 reproducible +/-20% sensitivity probes
  var HALTON_PRIMES = [2, 3, 5, 7, 11, 13, 17];
  function halton(index, base) {
    var result = 0;
    var f = 1 / base;
    var i = index;
    while (i > 0) {
      result += f * (i % base);
      i = Math.floor(i / base);
      f /= base;
    }
    return result;
  }

  var PERTURB_SAMPLES = [];
  (function buildSamples() {
    for (var n = 1; n <= 128; n++) {
      var mult = {};
      for (var d = 0; d < DIMENSIONS.length; d++) {
        // Maps [0, 1) -> [0.80, 1.20] deterministically
        mult[DIMENSIONS[d].key] = 0.8 + 0.4 * halton(n, HALTON_PRIMES[d]);
      }
      PERTURB_SAMPLES.push(mult);
    }
  })();

  /* ========================================================================
     3. PURE DETERMINISTIC MATH ENGINE
     ======================================================================== */
  function normalizeWeights(raw) {
    var sum = 0;
    DIMENSIONS.forEach(function (d) {
      var v = Number(raw[d.key]);
      if (!isFinite(v) || v < 0) v = 0;
      sum += v;
    });
    var norm = {};
    var fallbackEqual = sum <= 0;
    DIMENSIONS.forEach(function (d) {
      var v = Number(raw[d.key]);
      if (!isFinite(v) || v < 0) v = 0;
      norm[d.key] = fallbackEqual ? 1 / DIMENSIONS.length : v / sum;
    });

    // Hamilton / largest-remainder rounding to 0.1% so displayed sum is always 100.0%
    var tenths = DIMENSIONS.map(function (d) {
      var exact = norm[d.key] * 1000;
      var floored = Math.floor(exact);
      return { key: d.key, floored: floored, rem: exact - floored };
    });
    var totalTenths = tenths.reduce(function (a, b) { return a + b.floored; }, 0);
    var deficit = 1000 - totalTenths;
    tenths.slice().sort(function (a, b) { return b.rem - a.rem; }).slice(0, Math.max(0, deficit)).forEach(function (item) {
      item.floored += 1;
    });
    var pctDisplay = {};
    tenths.forEach(function (item) {
      pctDisplay[item.key] = item.floored / 10;
    });

    return {
      norm: norm,
      pctDisplay: pctDisplay,
      pctSum: tenths.reduce(function (a, b) { return a + b.floored; }, 0) / 10,
      rawSum: sum,
      fallbackEqual: fallbackEqual
    };
  }

  function dimScore(country, dimKey, wdiOnly) {
    if (dimKey === 'nature' && wdiOnly) return country.nature_wdi;
    return country[dimKey];
  }

  function scoreCountries(list, normWeights, wdiOnly) {
    var rows = list.map(function (c) {
      var total = 0;
      DIMENSIONS.forEach(function (d) {
        total += dimScore(c, d.key, wdiOnly) * normWeights[d.key];
      });
      return {
        country: c,
        iso3: c.iso3,
        score: total,
        deltaPub: total - c.lci_pub,
        rank: 0
      };
    });
    rows.sort(function (a, b) {
      if (Math.abs(b.score - a.score) > 1e-9) return b.score - a.score;
      return a.iso3 < b.iso3 ? -1 : 1;
    });
    rows.forEach(function (r, idx) {
      r.rank = idx + 1;
    });
    return rows;
  }

  function computeSpearman(rankedRows) {
    var n = rankedRows.length;
    if (n < 2) return 1;
    // Reference order within the same subset by published LCI
    var refSorted = rankedRows.slice().sort(function (a, b) {
      return a.country.rank_pub - b.country.rank_pub;
    });
    var refRank = {};
    refSorted.forEach(function (r, idx) {
      refRank[r.iso3] = idx + 1;
    });
    var d2 = 0;
    rankedRows.forEach(function (r) {
      var diff = r.rank - refRank[r.iso3];
      d2 += diff * diff;
    });
    return 1 - (6 * d2) / (n * (n * n - 1));
  }

  function computeSensitivity(scopeList, rawWeights, normObj, wdiOnly) {
    var baseAll = scoreCountries(COUNTRIES, normObj.norm, wdiOnly);
    var baseScope = scoreCountries(scopeList, normObj.norm, wdiOnly);
    var svnScope = baseScope.find(function (r) { return r.iso3 === 'SVN'; }) || baseScope[0];
    var svnAll = baseAll.find(function (r) { return r.iso3 === 'SVN'; }) || baseAll[0];

    // Single-dimension +/-20% perturbation + analytical +10pp leverage
    var dimImpacts = DIMENSIONS.map(function (d) {
      var rawUp = Object.assign({}, rawWeights);
      var rawDn = Object.assign({}, rawWeights);
      var curRaw = Number(rawWeights[d.key]) || 0;
      if (curRaw === 0) {
        // If user zeroed out a slider, test +10 raw bump to still reveal potential leverage
        rawUp[d.key] = 10;
        rawDn[d.key] = 0;
      } else {
        rawUp[d.key] = Math.min(100, curRaw * 1.2);
        rawDn[d.key] = Math.max(0, curRaw * 0.8);
      }
      var upNorm = normalizeWeights(rawUp).norm;
      var dnNorm = normalizeWeights(rawDn).norm;
      var upScope = scoreCountries(scopeList, upNorm, wdiOnly);
      var dnScope = scoreCountries(scopeList, dnNorm, wdiOnly);
      var upSvn = upScope.find(function (r) { return r.iso3 === 'SVN'; });
      var dnSvn = dnScope.find(function (r) { return r.iso3 === 'SVN'; });

      var dScoreUp = upSvn.score - svnScope.score;
      var dScoreDn = dnSvn.score - svnScope.score;
      var swing = Math.abs(dScoreUp) + Math.abs(dScoreDn);
      var rankSwing = Math.max(Math.abs(upSvn.rank - svnScope.rank), Math.abs(dnSvn.rank - svnScope.rank));
      var xSvn = dimScore(COUNTRY_BY_ISO.SVN, d.key, wdiOnly);
      // Exact analytical sensitivity for a +10 percentage-point shift in normalized weight
      var leverage10pp = 0.1 * (xSvn - svnScope.score);

      return {
        dim: d,
        weightPct: normObj.pctDisplay[d.key],
        svnDimScore: xSvn,
        leverage10pp: leverage10pp,
        dScoreUp: dScoreUp,
        dScoreDn: dScoreDn,
        rankUp: upSvn.rank,
        rankDn: dnSvn.rank,
        swing: swing,
        rankSwing: rankSwing
      };
    });

    var topImpact = dimImpacts.slice().sort(function (a, b) {
      if (b.rankSwing !== a.rankSwing) return b.rankSwing - a.rankSwing;
      return b.swing - a.swing;
    })[0];

    // 128 deterministic +/-20% Halton multi-dimensional perturbations
    var sameRankCount = 0;
    var top3Count = 0;
    var minRank = 999;
    var maxRank = 0;
    PERTURB_SAMPLES.forEach(function (mult) {
      var pRaw = {};
      DIMENSIONS.forEach(function (d) {
        pRaw[d.key] = (Number(rawWeights[d.key]) || 0) * mult[d.key];
      });
      var pNorm = normalizeWeights(pRaw).norm;
      var pScored = scoreCountries(scopeList, pNorm, wdiOnly);
      var pSvn = pScored.find(function (r) { return r.iso3 === 'SVN'; });
      if (pSvn.rank === svnScope.rank) sameRankCount += 1;
      if (pSvn.rank <= 3) top3Count += 1;
      if (pSvn.rank < minRank) minRank = pSvn.rank;
      if (pSvn.rank > maxRank) maxRank = pSvn.rank;
    });

    // Nearest challenger to Slovenia in active scope
    var challenger = null;
    if (svnScope.rank === 1 && baseScope.length > 1) {
      challenger = { row: baseScope[1], relation: 'behind' };
    } else if (svnScope.rank > 1) {
      challenger = { row: baseScope[svnScope.rank - 2], relation: 'ahead' };
    }
    var challengerGapDim = null;
    if (challenger) {
      var worstDiff = Infinity;
      DIMENSIONS.forEach(function (d) {
        var diff = dimScore(COUNTRY_BY_ISO.SVN, d.key, wdiOnly) - dimScore(challenger.row.country, d.key, wdiOnly);
        if (diff < worstDiff) {
          worstDiff = diff;
          challengerGapDim = { dim: d, diff: diff };
        }
      });
    }

    // Cross-profile summary (all 5 presets)
    var profileSummary = PRESET_ORDER.map(function (pid) {
      var p = PRESETS[pid];
      var pn = normalizeWeights(p.weights).norm;
      var scScope = scoreCountries(scopeList, pn, wdiOnly);
      var scAll = scoreCountries(COUNTRIES, pn, wdiOnly);
      var sScope = scScope.find(function (r) { return r.iso3 === 'SVN'; });
      var sAll = scAll.find(function (r) { return r.iso3 === 'SVN'; });
      return {
        preset: p,
        scopeRank: sScope.rank,
        scopeTotal: scScope.length,
        main32Rank: sAll.rank,
        score: sAll.score
      };
    });

    return {
      baseScope: baseScope,
      baseAll: baseAll,
      svnScope: svnScope,
      svnAll: svnAll,
      dimImpacts: dimImpacts,
      topImpact: topImpact,
      stabilityPct: (sameRankCount / PERTURB_SAMPLES.length) * 100,
      top3Pct: (top3Count / PERTURB_SAMPLES.length) * 100,
      minRank: minRank,
      maxRank: maxRank,
      spearman: computeSpearman(baseScope),
      challenger: challenger,
      challengerGapDim: challengerGapDim,
      profileSummary: profileSummary
    };
  }

  /* ========================================================================
     4. BILINGUAL UI DICTIONARY (SL + EN)
     ======================================================================== */
  var UI_TEXT = {
    sl: {
      eyebrow: 'INTERAKTIVNI SIMULATOR · 7 DIMENZIJ · 0 SKRITIH UTE\u017dI',
      title: 'LCI / RCI Multi-Dimenzijski Simulator ute\u017ei in ob\u010dutljivosti',
      subtitle: 'Nastavi lastne ute\u017ei (0\u2013100, samodejna normalizacija na 100,0 %), primerjaj Slovenijo z evropskimi primerjalnimi dr\u017eavami ali celotnim MAIN32 in preveri ob\u010dutljivost lestvice (\u00b120 %).',
      presetsLabel: 'Profili ute\u017ei:',
      scopeLabel: 'Nabor dr\u017eav:',
      scopeEu: 'Evropska primerjava (10)',
      scopeAll: 'Vseh 32 (MAIN32)',
      scopeExyu: 'Ex-YU blok (6)',
      wdiLabel: 'Samo uradni WDI vir narave (brez ro\u010dnega compactness seeda)',
      slidersTitle: '7 preglednih dimenzij (drsniki 0\u2013100)',
      normLabel: 'Vsota normaliziranih ute\u017ei:',
      normEqualFallback: 'Vsi drsniki so 0 \u2192 enake ute\u017ei (14,3 %)',
      btnSave: 'Shrani profil',
      btnReset: 'Ponastavi',
      btnJson: 'Izvozi JSON',
      btnCsv: 'Izvozi CSV',
      visualTitle: '60 FPS Radar & Razvrstitveni graf',
      cmpALabel: 'Primerjalna dr\u017eava A (zlata)',
      cmpBLabel: 'Primerjalna dr\u017eava B (zelena)',
      radarCap: '7-osni radar primerja Slovenijo z izbranima dr\u017eavama; obodna kro\u017eca ozna\u010dujeta te\u017eo posamezne osi.',
      barTitle: 'Razvrstitev v aktivnem naboru',
      kpiRankLbl: 'Slovenija · Aktivni rang',
      kpiImpactLbl: 'Najve\u010dji vpliv (\u00b120 %)',
      kpiStabLbl: 'Stabilnost lestvice (\u00b120 %)',
      kpiChallLbl: 'Najbli\u017eji izzivalec',
      profilesHead: 'Stabilnost Slovenije po 5 profilih ute\u017ei (klikni za preklop)',
      sensHead: 'What-If analiza ob\u010dutljivosti (\u00b120 % ute\u017ei na dimenzijo)',
      thDim: 'Dimenzija',
      thWeight: 'Ute\u017e',
      thSvn: 'SVN',
      thLev: '+10 ot vpliv',
      thMinus: '\u221220 % ute\u017e',
      thPlus: '+20 % ute\u017e',
      thTornado: 'Razpon \u0394',
      tableHead: 'Primerjalna tabela dr\u017eav (klikni vrstico za prikaz na radarju, stolpec za sortiranje)',
      thRank: 'Rang',
      thShift: '\u0394 rang',
      thCountry: 'Dr\u017eava',
      thScore: 'Rezultat',
      thDelta: '\u0394 v0.26',
      savedMsg: 'Profil shranjen v localStorage.',
      resetMsg: 'Ponastavljeno na LCI v0.26 referenco.',
      jsonMsg: 'Izvo\u017een JSON profil',
      csvMsg: 'Izvo\u017eena CSV tabela',
      loadedSaved: 'Nalo\u017een shranjeni profil iz localStorage.',
      behind: 'za SVN',
      ahead: 'pred SVN',
      gapNote: 'Najve\u010dji minus SVN:',
      spearmanLbl: 'Spearman \u03c1 vs v0.26:',
      top3Lbl: 'Top 3 v',
      runsLbl: '128 deterministi\u010dnih \u00b120 % testov',
      methodHtml: '<strong>Viri in po\u0161tena metodolo\u0161ka omejitev:</strong> Simulator poganja preverjene kazalnike LCI v0.26 MAIN32 (Eurostat AROPE/materialna prikraj\u0161anost, Svetovna banka WDI, OWID/UNODC, WHO/HALE &amp; olimpijska baza, RCI-lite ne-plenilska dr\u017eava; SURS nacionalni override za no\u010dno varnost v Sloveniji je javno ozna\u010den, uporabno naravo pa lahko z enim klikom preklopi\u0161 na \u010disti WDI vir). <strong>Omejitev kompozitnih indeksov:</strong> noben enojni se\u0161tevek ne dolo\u010di objektivno \u00bbnajbolj\u0161e dr\u017eave na svetu\u00ab \u2014 izbira ute\u017ei je vrednostna odlo\u010ditev, MAIN32 pa je pilotski nabor 32 dr\u017eav, ne vseh 195 dr\u017eav sveta (guardrail v0.28).'
    },
    en: {
      eyebrow: 'INTERACTIVE SIMULATOR · 7 DIMENSIONS · ZERO HIDDEN WEIGHTS',
      title: 'LCI / RCI Multi-Dimension Weight & Sensitivity Simulator',
      subtitle: 'Adjust all 7 weights (0\u2013100, auto-normalized to 100.0%), compare Slovenia against European peers or full MAIN32, and inspect \u00b120% rank sensitivity in real time.',
      presetsLabel: 'Weight profiles:',
      scopeLabel: 'Country universe:',
      scopeEu: 'European Peers (10)',
      scopeAll: 'All 32 (MAIN32)',
      scopeExyu: 'Ex-YU Block (6)',
      wdiLabel: 'Source-Auditable WDI Nature only (disable manual compactness seed)',
      slidersTitle: '7 Transparent Dimensions (0\u2013100 Sliders)',
      normLabel: 'Normalized weight total:',
      normEqualFallback: 'All sliders at 0 \u2192 equal fallback (14.3%)',
      btnSave: 'Save Profile',
      btnReset: 'Reset',
      btnJson: 'Export JSON',
      btnCsv: 'Export CSV',
      visualTitle: '60 FPS Radar & Live Ranking Chart',
      cmpALabel: 'Comparison Country A (Gold)',
      cmpBLabel: 'Comparison Country B (Green)',
      radarCap: '7-axis radar compares Slovenia against two selected peers; outer node halos scale with each axis weight.',
      barTitle: 'Live Ranking in Active Universe',
      kpiRankLbl: 'Slovenia · Active Rank',
      kpiImpactLbl: 'Top Impact (\u00b120%)',
      kpiStabLbl: 'Rank Stability (\u00b120%)',
      kpiChallLbl: 'Nearest Challenger',
      profilesHead: 'Slovenia Rank Across 5 Weight Profiles (click to apply)',
      sensHead: 'What-If Sensitivity Breakdown (\u00b120% weight per dimension)',
      thDim: 'Dimension',
      thWeight: 'Weight',
      thSvn: 'SVN',
      thLev: '+10 pp lift',
      thMinus: '\u221220% weight',
      thPlus: '+20% weight',
      thTornado: '\u0394 Swing',
      tableHead: 'Comparative Country Table (click any row to plot on radar, headers to sort)',
      thRank: 'Rank',
      thShift: '\u0394 Rank',
      thCountry: 'Country',
      thScore: 'Score',
      thDelta: '\u0394 v0.26',
      savedMsg: 'Profile saved to localStorage.',
      resetMsg: 'Reset to LCI v0.26 reference weights.',
      jsonMsg: 'Exported JSON profile',
      csvMsg: 'Exported CSV table',
      loadedSaved: 'Restored saved profile from localStorage.',
      behind: 'behind SVN',
      ahead: 'ahead of SVN',
      gapNote: 'Largest SVN gap:',
      spearmanLbl: 'Spearman \u03c1 vs v0.26:',
      top3Lbl: 'Top 3 in',
      runsLbl: '128 deterministic \u00b120% probes',
      methodHtml: '<strong>Sources &amp; Honest Methodological Limit:</strong> Powered by verified LCI v0.26 MAIN32 public indicators (Eurostat AROPE/deprivation, World Bank WDI, OWID/UNODC, WHO/HALE &amp; Olympic base, RCI-lite non-predation signal; Slovenia\u2019s SURS national night-safety override is openly flagged, and usable nature can be switched to pure WDI source-auditable mode with one click). <strong>Composite-index caveat:</strong> no single weighted sum proves an objective \u201cbest country in the world\u201d\u2014weights reflect explicit value choices, and MAIN32 is a 32-country peer pilot, not a global ranking of all nations (v0.28 guardrail).'
    }
  };

  function countryName(c, lang) {
    return lang === 'en' ? c.en : c.sl;
  }

  function dimName(d, lang) {
    return lang === 'en' ? d.en : d.sl;
  }

  function dimShort(d, lang) {
    return lang === 'en' ? d.shortEn : d.shortSl;
  }

  function fmtSigned(val, decimals) {
    var d = decimals === undefined ? 2 : decimals;
    var s = val.toFixed(d);
    return val > 0 ? '+' + s : s;
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* ========================================================================
     5. SIMULATOR WIDGET INSTANCE
     ======================================================================== */
  function LciSimulator(mountEl) {
    this.root = mountEl;
    this.state = {
      weights: Object.assign({}, PRESETS.lci_v026.weights),
      activePreset: 'lci_v026',
      scope: 'eu',
      wdiOnly: false,
      cmpA: 'CHE',
      cmpB: 'AUT',
      sortKey: 'score',
      sortDir: 'desc'
    };
    this.anim = {
      rafId: 0,
      radarCurr: null,
      radarTarget: null,
      barCurr: {},
      barTarget: {}
    };
    this.lastAnalysis = null;
    this.restoredFromStorage = false;

    this.loadSavedProfile();
    this.buildDOM();
    this.bindEvents();
    this.update(true);
    this.attachResize();
  }

  LciSimulator.prototype.loadSavedProfile = function () {
    var raw = safeGet(PROFILE_KEY);
    if (!raw) return;
    try {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.weights) {
        var valid = true;
        var nextW = {};
        DIMENSIONS.forEach(function (d) {
          var n = Number(parsed.weights[d.key]);
          if (!isFinite(n) || n < 0 || n > 100) valid = false;
          nextW[d.key] = Math.round(Math.max(0, Math.min(100, n)));
        });
        if (valid) {
          this.state.weights = nextW;
          this.state.activePreset = parsed.activePreset && PRESETS[parsed.activePreset] ? parsed.activePreset : 'custom';
          if (parsed.scope === 'eu' || parsed.scope === 'all' || parsed.scope === 'exyu') {
            this.state.scope = parsed.scope;
          }
          this.state.wdiOnly = !!parsed.wdiOnly;
          if (parsed.cmpA && COUNTRY_BY_ISO[parsed.cmpA]) this.state.cmpA = parsed.cmpA;
          if (parsed.cmpB && COUNTRY_BY_ISO[parsed.cmpB]) this.state.cmpB = parsed.cmpB;
          this.restoredFromStorage = true;
        }
      }
    } catch (e) {
      // Ignore corrupt localStorage payload
    }
  };

  LciSimulator.prototype.saveProfile = function (silent) {
    var payload = {
      version: 'wh53-v1',
      savedAt: new Date().toISOString(),
      weights: this.state.weights,
      activePreset: this.state.activePreset,
      scope: this.state.scope,
      wdiOnly: this.state.wdiOnly,
      cmpA: this.state.cmpA,
      cmpB: this.state.cmpB
    };
    safeSet(PROFILE_KEY, JSON.stringify(payload));
    if (!silent) {
      this.setStatus(UI_TEXT[currentLang()].savedMsg);
    }
  };

  LciSimulator.prototype.getScopeCountries = function () {
    if (this.state.scope === 'all') return COUNTRIES;
    if (this.state.scope === 'exyu') {
      return COUNTRIES.filter(function (c) { return c.exyu; });
    }
    return COUNTRIES.filter(function (c) { return c.eu; });
  };

  LciSimulator.prototype.buildDOM = function () {
    var lang = currentLang();
    var t = UI_TEXT[lang];
    var uid = 'sim-' + Math.random().toString(36).slice(2, 7);
    this.uid = uid;

    this.root.innerHTML =
      '<div class="sim-shell" data-sim-ready="true">' +
        '<div class="sim-header">' +
          '<div>' +
            '<div class="sim-eyebrow" data-t="eyebrow"></div>' +
            '<h2 class="sim-title" data-t="title"></h2>' +
            '<p class="sim-sub" data-t="subtitle"></p>' +
          '</div>' +
        '</div>' +

        '<div class="sim-toolbar">' +
          '<div class="sim-group" role="group" aria-label="Weight presets" data-preset-group>' +
            '<span class="sim-group-label" data-t="presetsLabel"></span>' +
            PRESET_ORDER.map(function (pid) {
              return '<button type="button" class="sim-btn" data-preset="' + pid + '" aria-pressed="false"></button>';
            }).join('') +
          '</div>' +
          '<div class="sim-group" role="group" aria-label="Country scope" data-scope-group>' +
            '<span class="sim-group-label" data-t="scopeLabel"></span>' +
            '<button type="button" class="sim-btn" data-scope="eu" aria-pressed="false"></button>' +
            '<button type="button" class="sim-btn" data-scope="all" aria-pressed="false"></button>' +
            '<button type="button" class="sim-btn" data-scope="exyu" aria-pressed="false"></button>' +
            '<label class="sim-toggle-label" for="' + uid + '-wdi">' +
              '<input type="checkbox" id="' + uid + '-wdi" data-wdi-toggle/>' +
              '<span data-t="wdiLabel"></span>' +
            '</label>' +
          '</div>' +
        '</div>' +

        '<div class="sim-workspace">' +
          '<div class="sim-panel">' +
            '<div class="sim-panel-head">' +
              '<h3 class="sim-panel-title" data-t="slidersTitle"></h3>' +
            '</div>' +
            '<div class="norm-bar-wrap">' +
              '<div class="norm-bar-meta">' +
                '<span data-t="normLabel"></span>' +
                '<span class="norm-sum-badge" data-norm-sum>100.0 %</span>' +
              '</div>' +
              '<div class="norm-stack" data-norm-stack aria-hidden="true"></div>' +
            '</div>' +
            '<div class="dim-list" data-dim-list></div>' +
            '<div class="sim-actions">' +
              '<button type="button" class="sim-btn gold-accent" data-action="save" data-t="btnSave"></button>' +
              '<button type="button" class="sim-btn" data-action="reset" data-t="btnReset"></button>' +
              '<button type="button" class="sim-btn" data-action="export-json" data-t="btnJson"></button>' +
              '<button type="button" class="sim-btn" data-action="export-csv" data-t="btnCsv"></button>' +
            '</div>' +
            '<div class="sim-status" role="status" aria-live="polite" data-sim-status></div>' +
          '</div>' +

          '<div class="sim-panel">' +
            '<div class="sim-panel-head">' +
              '<h3 class="sim-panel-title" data-t="visualTitle"></h3>' +
            '</div>' +
            '<div class="compare-bar">' +
              '<div class="compare-field">' +
                '<label for="' + uid + '-cmpA" data-t="cmpALabel"></label>' +
                '<select class="compare-select" id="' + uid + '-cmpA" data-cmp-select="A"></select>' +
              '</div>' +
              '<div class="compare-field">' +
                '<label for="' + uid + '-cmpB" data-t="cmpBLabel"></label>' +
                '<select class="compare-select" id="' + uid + '-cmpB" data-cmp-select="B"></select>' +
              '</div>' +
            '</div>' +
            '<div class="charts-grid">' +
              '<figure class="chart-card">' +
                '<div class="chart-legend" data-radar-legend></div>' +
                '<div class="canvas-frame">' +
                  '<canvas class="sim-radar-canvas" data-radar-canvas role="img" aria-label="7-dimension LCI radar chart"></canvas>' +
                '</div>' +
                '<figcaption class="muted sim-caption" data-t="radarCap"></figcaption>' +
              '</figure>' +
              '<figure class="chart-card">' +
                '<div class="sim-panel-head sim-panel-head-tight">' +
                  '<span class="sim-panel-title" data-t="barTitle"></span>' +
                '</div>' +
                '<div class="canvas-frame">' +
                  '<canvas class="sim-bar-canvas" data-bar-canvas role="img" aria-label="Country composite score bar chart"></canvas>' +
                '</div>' +
              '</figure>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="sim-kpis" data-sim-kpis>' +
          '<div class="sim-kpi"><div class="sim-kpi-lbl" data-t="kpiRankLbl"></div><div class="sim-kpi-val" data-kpi="rank"></div><div class="sim-kpi-sub" data-kpi-sub="rank"></div></div>' +
          '<div class="sim-kpi"><div class="sim-kpi-lbl" data-t="kpiImpactLbl"></div><div class="sim-kpi-val" data-kpi="impact"></div><div class="sim-kpi-sub" data-kpi-sub="impact"></div></div>' +
          '<div class="sim-kpi"><div class="sim-kpi-lbl" data-t="kpiStabLbl"></div><div class="sim-kpi-val" data-kpi="stability"></div><div class="sim-kpi-sub" data-kpi-sub="stability"></div></div>' +
          '<div class="sim-kpi"><div class="sim-kpi-lbl" data-t="kpiChallLbl"></div><div class="sim-kpi-val" data-kpi="challenger"></div><div class="sim-kpi-sub" data-kpi-sub="challenger"></div></div>' +
        '</div>' +

        '<h3 class="sim-panel-title sim-subhead-sm" data-t="profilesHead"></h3>' +
        '<div class="profile-strip" data-profile-strip></div>' +

        '<h3 class="sim-panel-title sim-subhead" data-t="sensHead"></h3>' +
        '<div class="table-scroll">' +
          '<table class="sim-sens-table">' +
            '<thead><tr>' +
              '<th data-t="thDim"></th>' +
              '<th class="num" data-t="thWeight"></th>' +
              '<th class="num" data-t="thSvn"></th>' +
              '<th class="num" data-t="thLev"></th>' +
              '<th class="num" data-t="thMinus"></th>' +
              '<th class="num" data-t="thPlus"></th>' +
              '<th data-t="thTornado"></th>' +
            '</tr></thead>' +
            '<tbody data-sens-tbody></tbody>' +
          '</table>' +
        '</div>' +

        '<h3 class="sim-panel-title sim-subhead" data-t="tableHead"></h3>' +
        '<div class="table-scroll">' +
          '<table class="sim-table">' +
            '<thead data-rank-thead></thead>' +
            '<tbody data-rank-tbody></tbody>' +
          '</table>' +
        '</div>' +

        '<div class="method-box" data-method-box></div>' +
      '</div>';

    // Build 7 dimension slider rows & norm stack segments once
    var dimList = this.root.querySelector('[data-dim-list]');
    var stack = this.root.querySelector('[data-norm-stack]');
    var self = this;
    DIMENSIONS.forEach(function (d) {
      var seg = document.createElement('span');
      seg.className = 'norm-seg';
      seg.setAttribute('data-seg', d.key);
      stack.appendChild(seg);

      var row = document.createElement('div');
      row.className = 'dim-row';
      var inputId = self.uid + '-w-' + d.key;
      row.innerHTML =
        '<div class="dim-row-top">' +
          '<label class="dim-label" for="' + inputId + '">' +
            '<span class="dim-swatch" data-swatch="' + d.key + '"></span>' +
            '<span data-dim-label="' + d.key + '"></span>' +
          '</label>' +
          '<div class="dim-metrics">' +
            '<span class="dim-svn-score" data-dim-svn="' + d.key + '"></span>' +
            '<span class="dim-raw" data-dim-raw="' + d.key + '"></span>' +
            '<span class="dim-pct" data-dim-pct="' + d.key + '"></span>' +
          '</div>' +
        '</div>' +
        '<input class="dim-slider" type="range" min="0" max="100" step="1" id="' + inputId + '" data-dim-slider="' + d.key + '"/>';
      dimList.appendChild(row);
    });

    this.radarCanvas = this.root.querySelector('[data-radar-canvas]');
    this.barCanvas = this.root.querySelector('[data-bar-canvas]');
    this.populateCompareSelects();
    this.syncStaticLabels();

    if (this.restoredFromStorage) {
      this.setStatus(t.loadedSaved);
    }
  };

  LciSimulator.prototype.populateCompareSelects = function () {
    var lang = currentLang();
    var selA = this.root.querySelector('[data-cmp-select="A"]');
    var selB = this.root.querySelector('[data-cmp-select="B"]');
    var opts = COUNTRIES.filter(function (c) { return c.iso3 !== 'SVN'; }).slice().sort(function (a, b) {
      return countryName(a, lang).localeCompare(countryName(b, lang));
    });
    [selA, selB].forEach(function (sel, idx) {
      var cur = idx === 0 ? this.state.cmpA : this.state.cmpB;
      sel.innerHTML = '';
      opts.forEach(function (c) {
        var o = document.createElement('option');
        o.value = c.iso3;
        o.textContent = countryName(c, lang) + ' (' + c.iso3 + ')';
        if (c.iso3 === cur) o.selected = true;
        sel.appendChild(o);
      });
    }, this);
  };

  LciSimulator.prototype.syncStaticLabels = function () {
    var lang = currentLang();
    var t = UI_TEXT[lang];
    this.root.querySelectorAll('[data-t]').forEach(function (el) {
      var key = el.getAttribute('data-t');
      if (t[key] !== undefined) el.textContent = t[key];
    });
    PRESET_ORDER.forEach(function (pid) {
      var btn = this.root.querySelector('[data-preset="' + pid + '"]');
      if (btn) btn.textContent = lang === 'en' ? PRESETS[pid].en : PRESETS[pid].sl;
    }, this);
    var sEu = this.root.querySelector('[data-scope="eu"]');
    var sAll = this.root.querySelector('[data-scope="all"]');
    var sEx = this.root.querySelector('[data-scope="exyu"]');
    if (sEu) sEu.textContent = t.scopeEu;
    if (sAll) sAll.textContent = t.scopeAll;
    if (sEx) sEx.textContent = t.scopeExyu;

    DIMENSIONS.forEach(function (d) {
      var lbl = this.root.querySelector('[data-dim-label="' + d.key + '"]');
      if (lbl) lbl.textContent = dimName(d, lang);
    }, this);

    var methodBox = this.root.querySelector('[data-method-box]');
    if (methodBox) methodBox.innerHTML = t.methodHtml;

    this.buildRankingHeader();
  };

  LciSimulator.prototype.buildRankingHeader = function () {
    var lang = currentLang();
    var t = UI_TEXT[lang];
    var thead = this.root.querySelector('[data-rank-thead]');
    var cols = [
      { key: 'score', label: t.thRank, num: true },
      { key: 'shift', label: t.thShift, num: true, nosort: true },
      { key: 'name', label: t.thCountry, num: false },
      { key: 'score', label: t.thScore, num: true },
      { key: 'delta', label: t.thDelta, num: true }
    ];
    DIMENSIONS.forEach(function (d) {
      cols.push({ key: d.key, label: dimShort(d, lang), num: true });
    });

    var tr = document.createElement('tr');
    var self = this;
    cols.forEach(function (col) {
      var th = document.createElement('th');
      if (col.num) th.className = 'num';
      if (col.nosort) {
        th.textContent = col.label;
      } else {
        var active = self.state.sortKey === col.key;
        th.setAttribute('aria-sort', active ? (self.state.sortDir === 'asc' ? 'ascending' : 'descending') : 'none');
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sort-btn';
        btn.setAttribute('data-sort-key', col.key);
        var arrow = active ? (self.state.sortDir === 'asc' ? ' \u25b2' : ' \u25bc') : '';
        btn.textContent = col.label + arrow;
        th.appendChild(btn);
      }
      tr.appendChild(th);
    });
    thead.innerHTML = '';
    thead.appendChild(tr);
  };

  LciSimulator.prototype.bindEvents = function () {
    var self = this;

    // Sliders
    this.root.addEventListener('input', function (ev) {
      var slider = ev.target.closest && ev.target.closest('[data-dim-slider]');
      if (!slider) return;
      var key = slider.getAttribute('data-dim-slider');
      self.state.weights[key] = Math.max(0, Math.min(100, parseInt(slider.value, 10) || 0));
      self.state.activePreset = 'custom';
      self.saveProfile(true);
      self.update(false);
    });

    // Click delegation (presets, scopes, actions, profile strip, table rows, sort headers)
    this.root.addEventListener('click', function (ev) {
      var presetBtn = ev.target.closest && ev.target.closest('[data-preset]');
      if (presetBtn) {
        var pid = presetBtn.getAttribute('data-preset');
        if (PRESETS[pid]) {
          self.state.weights = Object.assign({}, PRESETS[pid].weights);
          self.state.activePreset = pid;
          self.saveProfile(true);
          self.update(false);
        }
        return;
      }

      var scopeBtn = ev.target.closest && ev.target.closest('[data-scope]');
      if (scopeBtn) {
        self.state.scope = scopeBtn.getAttribute('data-scope');
        self.saveProfile(true);
        self.update(false);
        return;
      }

      var actionBtn = ev.target.closest && ev.target.closest('[data-action]');
      if (actionBtn) {
        var act = actionBtn.getAttribute('data-action');
        if (act === 'save') {
          self.saveProfile(false);
        } else if (act === 'reset') {
          self.state.weights = Object.assign({}, PRESETS.lci_v026.weights);
          self.state.activePreset = 'lci_v026';
          self.state.wdiOnly = false;
          self.state.cmpA = 'CHE';
          self.state.cmpB = 'AUT';
          self.state.sortKey = 'score';
          self.state.sortDir = 'desc';
          self.populateCompareSelects();
          self.saveProfile(true);
          self.update(false);
          self.setStatus(UI_TEXT[currentLang()].resetMsg);
        } else if (act === 'export-json') {
          self.exportJSON();
        } else if (act === 'export-csv') {
          self.exportCSV();
        }
        return;
      }

      var sortBtn = ev.target.closest && ev.target.closest('[data-sort-key]');
      if (sortBtn) {
        var sk = sortBtn.getAttribute('data-sort-key');
        if (self.state.sortKey === sk) {
          self.state.sortDir = self.state.sortDir === 'desc' ? 'asc' : 'desc';
        } else {
          self.state.sortKey = sk;
          self.state.sortDir = sk === 'name' ? 'asc' : 'desc';
        }
        self.buildRankingHeader();
        self.renderRankingTable(self.lastAnalysis);
        return;
      }

      var rowTr = ev.target.closest && ev.target.closest('tr[data-country-iso]');
      if (rowTr) {
        var iso = rowTr.getAttribute('data-country-iso');
        if (iso && iso !== 'SVN' && COUNTRY_BY_ISO[iso]) {
          if (iso === self.state.cmpB) {
            self.state.cmpB = self.state.cmpA;
          }
          self.state.cmpA = iso;
          self.populateCompareSelects();
          self.saveProfile(true);
          self.update(false);
        }
      }
    });

    // WDI toggle & compare selects
    this.root.addEventListener('change', function (ev) {
      if (ev.target.matches && ev.target.matches('[data-wdi-toggle]')) {
        self.state.wdiOnly = !!ev.target.checked;
        self.saveProfile(true);
        self.update(false);
        return;
      }
      var cmpSel = ev.target.closest && ev.target.closest('[data-cmp-select]');
      if (cmpSel) {
        var slot = cmpSel.getAttribute('data-cmp-select');
        if (slot === 'A') self.state.cmpA = cmpSel.value;
        else self.state.cmpB = cmpSel.value;
        self.saveProfile(true);
        self.update(false);
      }
    });
  };

  LciSimulator.prototype.setStatus = function (msg) {
    var el = this.root.querySelector('[data-sim-status]');
    if (el) el.textContent = msg;
  };

  LciSimulator.prototype.onEnvChange = function () {
    this.populateCompareSelects();
    this.syncStaticLabels();
    this.update(true);
  };

  LciSimulator.prototype.update = function (instant) {
    var lang = currentLang();
    var theme = currentTheme();
    var t = UI_TEXT[lang];
    var normObj = normalizeWeights(this.state.weights);
    var scopeList = this.getScopeCountries();
    var analysis = computeSensitivity(scopeList, this.state.weights, normObj, this.state.wdiOnly);
    this.lastAnalysis = analysis;
    this.lastNorm = normObj;

    // Update preset & scope active states
    this.root.querySelectorAll('[data-preset]').forEach(function (btn) {
      var active = btn.getAttribute('data-preset') === this.state.activePreset;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }, this);

    this.root.querySelectorAll('[data-scope]').forEach(function (btn) {
      var active = btn.getAttribute('data-scope') === this.state.scope;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }, this);

    var wdiBox = this.root.querySelector('[data-wdi-toggle]');
    if (wdiBox) wdiBox.checked = this.state.wdiOnly;

    // Normalization banner & stacked bar
    var sumEl = this.root.querySelector('[data-norm-sum]');
    if (sumEl) {
      sumEl.textContent = normObj.fallbackEqual
        ? t.normEqualFallback + ' (' + normObj.pctSum.toFixed(1) + ' %)'
        : normObj.pctSum.toFixed(1) + ' %';
    }

    DIMENSIONS.forEach(function (d) {
      var col = theme === 'light' ? d.colorLight : d.colorDark;
      var seg = this.root.querySelector('[data-seg="' + d.key + '"]');
      if (seg) {
        seg.style.width = normObj.pctDisplay[d.key] + '%';
        seg.style.backgroundColor = col;
      }
      var sw = this.root.querySelector('[data-swatch="' + d.key + '"]');
      if (sw) sw.style.backgroundColor = col;

      var slider = this.root.querySelector('[data-dim-slider="' + d.key + '"]');
      if (slider) {
        slider.value = String(this.state.weights[d.key]);
        slider.setAttribute('aria-valuetext', this.state.weights[d.key] + ' (' + normObj.pctDisplay[d.key].toFixed(1) + '%)');
      }
      var rawEl = this.root.querySelector('[data-dim-raw="' + d.key + '"]');
      if (rawEl) rawEl.textContent = '(' + this.state.weights[d.key] + ')';
      var pctEl = this.root.querySelector('[data-dim-pct="' + d.key + '"]');
      if (pctEl) pctEl.textContent = normObj.pctDisplay[d.key].toFixed(1) + ' %';
      var svnEl = this.root.querySelector('[data-dim-svn="' + d.key + '"]');
      if (svnEl) svnEl.textContent = 'SVN ' + dimScore(COUNTRY_BY_ISO.SVN, d.key, this.state.wdiOnly).toFixed(1);
    }, this);

    // Update KPIs
    this.renderKPIs(analysis, lang, t);
    this.renderProfileStrip(analysis, lang);
    this.renderSensitivityTable(analysis, lang);
    this.renderRankingTable(analysis);
    this.renderLegend(analysis, lang, theme);

    // Update Canvas targets & animate at 60 FPS (instant under reduced-motion)
    this.scheduleChartRender(analysis, normObj, instant || prefersReducedMotion());

    // Expose read-only diagnostic state for deterministic inspection
    window.__LCI_SIM_STATE__ = {
      weightsRaw: Object.assign({}, this.state.weights),
      weightsNormPct: Object.assign({}, normObj.pctDisplay),
      normSumPct: normObj.pctSum,
      activePreset: this.state.activePreset,
      scope: this.state.scope,
      wdiOnly: this.state.wdiOnly,
      svnScopeRank: analysis.svnScope.rank,
      svnMain32Rank: analysis.svnAll.rank,
      svnScore: Number(analysis.svnScope.score.toFixed(2)),
      topImpactDim: analysis.topImpact.dim.key,
      stabilityPct: Number(analysis.stabilityPct.toFixed(1)),
      spearman: Number(analysis.spearman.toFixed(4))
    };
  };

  LciSimulator.prototype.renderKPIs = function (a, lang, t) {
    var kRank = this.root.querySelector('[data-kpi="rank"]');
    var kRankSub = this.root.querySelector('[data-kpi-sub="rank"]');
    kRank.textContent = '#' + a.svnScope.rank + ' / ' + a.baseScope.length + ' · ' + a.svnScope.score.toFixed(2);
    kRankSub.textContent = 'MAIN32 #' + a.svnAll.rank + ' / 32 · \u0394 v0.26: ' + fmtSigned(a.svnScope.deltaPub, 2);

    var kImp = this.root.querySelector('[data-kpi="impact"]');
    var kImpSub = this.root.querySelector('[data-kpi-sub="impact"]');
    kImp.textContent = dimShort(a.topImpact.dim, lang);
    kImpSub.textContent = '\u00b120 %: ' + fmtSigned(a.topImpact.dScoreDn, 2) + ' / ' + fmtSigned(a.topImpact.dScoreUp, 2) +
      ' (#' + a.topImpact.rankDn + '\u2013#' + a.topImpact.rankUp + ')';

    var kStab = this.root.querySelector('[data-kpi="stability"]');
    var kStabSub = this.root.querySelector('[data-kpi-sub="stability"]');
    kStab.textContent = a.stabilityPct.toFixed(0) + ' % (#' + a.minRank + '\u2013#' + a.maxRank + ')';
    kStabSub.textContent = t.top3Lbl + ' ' + a.top3Pct.toFixed(0) + ' % · ' + t.spearmanLbl + ' ' + a.spearman.toFixed(2);

    var kCh = this.root.querySelector('[data-kpi="challenger"]');
    var kChSub = this.root.querySelector('[data-kpi-sub="challenger"]');
    if (a.challenger) {
      var gap = Math.abs(a.svnScope.score - a.challenger.row.score);
      var relTxt = a.challenger.relation === 'behind' ? t.behind : t.ahead;
      kCh.textContent = countryName(a.challenger.row.country, lang) + ' (' + gap.toFixed(2) + ')';
      var gapDimTxt = a.challengerGapDim
        ? t.gapNote + ' ' + dimShort(a.challengerGapDim.dim, lang) + ' (' + fmtSigned(a.challengerGapDim.diff, 1) + ')'
        : '';
      kChSub.textContent = '#' + a.challenger.row.rank + ' ' + relTxt + (gapDimTxt ? ' · ' + gapDimTxt : '');
    } else {
      kCh.textContent = '\u2014';
      kChSub.textContent = '';
    }
  };

  LciSimulator.prototype.renderProfileStrip = function (a, lang) {
    var strip = this.root.querySelector('[data-profile-strip]');
    var activePreset = this.state.activePreset;
    strip.innerHTML = '';
    a.profileSummary.forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'profile-chip' + (item.preset.id === activePreset ? ' active' : '');
      btn.setAttribute('data-preset', item.preset.id);
      var nameSpan = document.createElement('span');
      nameSpan.className = 'profile-chip-name';
      nameSpan.textContent = lang === 'en' ? item.preset.en : item.preset.sl;
      var valSpan = document.createElement('span');
      valSpan.className = 'profile-chip-val';
      valSpan.textContent = '#' + item.scopeRank + '/' + item.scopeTotal + ' · ' + item.score.toFixed(2) + ' (M32 #' + item.main32Rank + ')';
      btn.appendChild(nameSpan);
      btn.appendChild(valSpan);
      strip.appendChild(btn);
    });
  };

  LciSimulator.prototype.renderSensitivityTable = function (a, lang) {
    var tbody = this.root.querySelector('[data-sens-tbody]');
    var maxAbs = 0.01;
    a.dimImpacts.forEach(function (item) {
      maxAbs = Math.max(maxAbs, Math.abs(item.dScoreDn), Math.abs(item.dScoreUp));
    });
    tbody.innerHTML = '';
    a.dimImpacts.forEach(function (item) {
      var tr = document.createElement('tr');
      var negW = Math.min(100, (Math.max(0, -Math.min(item.dScoreDn, item.dScoreUp)) / maxAbs) * 100);
      var posW = Math.min(100, (Math.max(0, Math.max(item.dScoreDn, item.dScoreUp)) / maxAbs) * 100);
      var levCls = item.leverage10pp >= 0 ? 'delta-up' : 'delta-down';
      tr.innerHTML =
        '<td><strong>' + dimName(item.dim, lang) + '</strong></td>' +
        '<td class="num">' + item.weightPct.toFixed(1) + ' %</td>' +
        '<td class="num">' + item.svnDimScore.toFixed(2) + '</td>' +
        '<td class="num ' + levCls + '">' + fmtSigned(item.leverage10pp, 2) + '</td>' +
        '<td class="num">' + fmtSigned(item.dScoreDn, 2) + ' (#' + item.rankDn + ')</td>' +
        '<td class="num">' + fmtSigned(item.dScoreUp, 2) + ' (#' + item.rankUp + ')</td>' +
        '<td><div class="tornado-wrap" aria-hidden="true">' +
          '<div class="tornado-neg-cell"><div class="tornado-neg" style="width:' + negW.toFixed(1) + '%"></div></div>' +
          '<div class="tornado-mid"></div>' +
          '<div class="tornado-pos-cell"><div class="tornado-pos" style="width:' + posW.toFixed(1) + '%"></div></div>' +
        '</div></td>';
      tbody.appendChild(tr);
    });
  };

  LciSimulator.prototype.renderRankingTable = function (a) {
    var lang = currentLang();
    var tbody = this.root.querySelector('[data-rank-tbody]');
    var wdiOnly = this.state.wdiOnly;
    var sortKey = this.state.sortKey;
    var sortDir = this.state.sortDir;

    // Reference rank within active scope for rank-shift badge
    var refOrder = a.baseScope.slice().sort(function (x, y) {
      return x.country.rank_pub - y.country.rank_pub;
    });
    var refRankMap = {};
    refOrder.forEach(function (r, idx) { refRankMap[r.iso3] = idx + 1; });

    var rows = a.baseScope.slice();
    rows.sort(function (x, y) {
      var vx, vy;
      if (sortKey === 'name') {
        vx = countryName(x.country, lang);
        vy = countryName(y.country, lang);
        return sortDir === 'asc' ? vx.localeCompare(vy) : vy.localeCompare(vx);
      }
      if (sortKey === 'score') {
        vx = x.score;
        vy = y.score;
      } else if (sortKey === 'delta') {
        vx = x.deltaPub;
        vy = y.deltaPub;
      } else {
        vx = dimScore(x.country, sortKey, wdiOnly);
        vy = dimScore(y.country, sortKey, wdiOnly);
      }
      if (Math.abs(vx - vy) > 1e-9) {
        return sortDir === 'asc' ? vx - vy : vy - vx;
      }
      return x.rank - y.rank;
    });

    tbody.innerHTML = '';
    var self = this;
    rows.forEach(function (r) {
      var tr = document.createElement('tr');
      tr.setAttribute('data-country-iso', r.iso3);
      if (r.iso3 === 'SVN') tr.className = 'is-svn';
      else if (r.iso3 === self.state.cmpA) tr.className = 'is-cmp-a';
      else if (r.iso3 === self.state.cmpB) tr.className = 'is-cmp-b';

      var rankShift = refRankMap[r.iso3] - r.rank;
      var shiftHtml = '<span class="delta-flat">\u2014</span>';
      if (rankShift > 0) shiftHtml = '<span class="delta-up">\u25b2 +' + rankShift + '</span>';
      else if (rankShift < 0) shiftHtml = '<span class="delta-down">\u25bc ' + rankShift + '</span>';

      var deltaCls = r.deltaPub > 0.05 ? 'delta-up' : (r.deltaPub < -0.05 ? 'delta-down' : 'delta-flat');
      var pctW = Math.max(0, Math.min(100, r.score));

      var dimCells = DIMENSIONS.map(function (d) {
        return '<td class="num">' + dimScore(r.country, d.key, wdiOnly).toFixed(1) + '</td>';
      }).join('');

      tr.innerHTML =
        '<td class="num">#' + r.rank + '</td>' +
        '<td class="num">' + shiftHtml + '</td>' +
        '<td><div class="country-cell"><span class="iso-pill">' + r.iso3 + '</span><span>' + countryName(r.country, lang) + '</span></div></td>' +
        '<td class="num"><strong>' + r.score.toFixed(2) + '</strong><span class="mini-bar" aria-hidden="true"><span class="mini-bar-fill" style="width:' + pctW.toFixed(1) + '%"></span></span></td>' +
        '<td class="num ' + deltaCls + '">' + fmtSigned(r.deltaPub, 2) + '</td>' +
        dimCells;
      tbody.appendChild(tr);
    });
  };

  LciSimulator.prototype.renderLegend = function (a, lang, theme) {
    var legend = this.root.querySelector('[data-radar-legend]');
    if (!legend) return;
    var cs = getComputedStyle(document.documentElement);
    var cSvn = cs.getPropertyValue('--cyan').trim() || '#38e8ff';
    var cA = cs.getPropertyValue('--gold').trim() || '#fbbf24';
    var cB = cs.getPropertyValue('--green').trim() || '#4ade80';

    var mapAll = {};
    a.baseAll.forEach(function (r) { mapAll[r.iso3] = r; });

    var items = [
      { iso: 'SVN', cls: 'legend-dot-svn' },
      { iso: this.state.cmpA, cls: 'legend-dot-a' },
      { iso: this.state.cmpB, cls: 'legend-dot-b' }
    ];
    legend.innerHTML = items.map(function (it) {
      var r = mapAll[it.iso];
      if (!r) return '';
      return '<span class="legend-item"><span class="legend-dot ' + it.cls + '"></span>' +
        countryName(r.country, lang) + ' (' + r.score.toFixed(1) + ', #' + r.rank + ')</span>';
    }).join('');
  };

  /* ========================================================================
     6. 60 FPS CANVAS RADAR + HORIZONTAL RANKING BAR RENDERER
     ======================================================================== */
  LciSimulator.prototype.scheduleChartRender = function (analysis, normObj, instant) {
    var wdiOnly = this.state.wdiOnly;
    var targetRadar = {
      svn: DIMENSIONS.map(function (d) { return dimScore(COUNTRY_BY_ISO.SVN, d.key, wdiOnly); }),
      cmpA: DIMENSIONS.map(function (d) { return dimScore(COUNTRY_BY_ISO[this.state.cmpA], d.key, wdiOnly); }, this),
      cmpB: DIMENSIONS.map(function (d) { return dimScore(COUNTRY_BY_ISO[this.state.cmpB], d.key, wdiOnly); }, this),
      weights: DIMENSIONS.map(function (d) { return normObj.norm[d.key]; })
    };

    var topBars = analysis.baseScope.slice(0, 10);
    var targetBar = {};
    topBars.forEach(function (r) { targetBar[r.iso3] = r.score; });

    if (instant || !this.anim.radarCurr) {
      if (this.anim.rafId) {
        cancelAnimationFrame(this.anim.rafId);
        this.anim.rafId = 0;
      }
      this.anim.radarCurr = targetRadar;
      this.anim.barCurr = targetBar;
      this.drawRadar(targetRadar);
      this.drawBarChart(topBars, targetBar);
      return;
    }

    var startRadar = {
      svn: this.anim.radarCurr.svn.slice(),
      cmpA: this.anim.radarCurr.cmpA.slice(),
      cmpB: this.anim.radarCurr.cmpB.slice(),
      weights: this.anim.radarCurr.weights.slice()
    };
    var startBar = Object.assign({}, this.anim.barCurr);
    var startTs = performance.now();
    var duration = 220;
    var self = this;

    if (this.anim.rafId) cancelAnimationFrame(this.anim.rafId);

    var step = function (now) {
      var p = Math.min(1, (now - startTs) / duration);
      var ease = 1 - Math.pow(1 - p, 3);
      var interpRadar = {
        svn: startRadar.svn.map(function (v, i) { return v + (targetRadar.svn[i] - v) * ease; }),
        cmpA: startRadar.cmpA.map(function (v, i) { return v + (targetRadar.cmpA[i] - v) * ease; }),
        cmpB: startRadar.cmpB.map(function (v, i) { return v + (targetRadar.cmpB[i] - v) * ease; }),
        weights: startRadar.weights.map(function (v, i) { return v + (targetRadar.weights[i] - v) * ease; })
      };
      var interpBar = {};
      topBars.forEach(function (r) {
        var sv = startBar[r.iso3] !== undefined ? startBar[r.iso3] : r.score;
        interpBar[r.iso3] = sv + (r.score - sv) * ease;
      });
      self.anim.radarCurr = interpRadar;
      self.anim.barCurr = interpBar;
      self.drawRadar(interpRadar);
      self.drawBarChart(topBars, interpBar);
      if (p < 1) {
        self.anim.rafId = requestAnimationFrame(step);
      } else {
        self.anim.rafId = 0;
      }
    };
    this.anim.rafId = requestAnimationFrame(step);
  };

  LciSimulator.prototype.redrawCharts = function (instant) {
    if (!this.lastAnalysis || !this.lastNorm) return;
    this.renderLegend(this.lastAnalysis, currentLang(), currentTheme());
    this.scheduleChartRender(this.lastAnalysis, this.lastNorm, !!instant);
  };

  LciSimulator.prototype.sizeCanvas = function (canvas, defaultH) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var rect = canvas.getBoundingClientRect();
    var cssW = Math.max(240, Math.floor(rect.width || 360));
    var cssH = Math.max(220, Math.floor(rect.height || defaultH));
    var pxW = Math.floor(cssW * dpr);
    var pxH = Math.floor(cssH * dpr);
    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    return { ctx: ctx, w: cssW, h: cssH };
  };

  LciSimulator.prototype.drawRadar = function (rData) {
    if (!this.radarCanvas) return;
    var box = this.sizeCanvas(this.radarCanvas, 320);
    var ctx = box.ctx;
    var w = box.w;
    var h = box.h;
    var lang = currentLang();
    var isLight = currentTheme() === 'light';
    var cs = getComputedStyle(document.documentElement);
    var cSvn = cs.getPropertyValue('--cyan').trim() || '#38e8ff';
    var cA = cs.getPropertyValue('--gold').trim() || '#fbbf24';
    var cB = cs.getPropertyValue('--green').trim() || '#4ade80';
    var cText = cs.getPropertyValue('--text').trim() || '#eef3fc';
    var cMuted = cs.getPropertyValue('--muted').trim() || '#9aaac6';
    var gridColor = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(203, 213, 231, 0.16)';

    var cx = w / 2;
    var cy = h / 2 + 4;
    var radius = Math.max(58, Math.min(w * 0.34, h * 0.37));
    var n = DIMENSIONS.length;
    var stepAngle = (Math.PI * 2) / n;
    var startAngle = -Math.PI / 2;

    // Concentric rings
    ctx.lineWidth = 1;
    [20, 40, 60, 80, 100].forEach(function (ring) {
      var r = (ring / 100) * radius;
      ctx.beginPath();
      for (var i = 0; i < n; i++) {
        var ang = startAngle + i * stepAngle;
        var x = cx + Math.cos(ang) * r;
        var y = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = gridColor;
      ctx.stroke();

      if (ring === 40 || ring === 80 || ring === 100) {
        ctx.fillStyle = cMuted;
        ctx.font = '10px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(ring), cx + 4, cy - r + 2);
      }
    });

    // Axes + weight halos + labels
    for (var i = 0; i < n; i++) {
      var ang = startAngle + i * stepAngle;
      var ex = cx + Math.cos(ang) * radius;
      var ey = cy + Math.sin(ang) * radius;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = gridColor;
      ctx.stroke();

      // Weight halo on perimeter
      var wt = rData.weights[i] || 0;
      var haloR = 3 + Math.min(11, wt * 28);
      ctx.beginPath();
      ctx.arc(ex, ey, haloR, 0, Math.PI * 2);
      ctx.fillStyle = isLight ? 'rgba(3, 105, 161, 0.16)' : 'rgba(56, 232, 255, 0.20)';
      ctx.fill();

      // Label placement
      var lblR = radius + 20;
      var lx = cx + Math.cos(ang) * lblR;
      var ly = cy + Math.sin(ang) * lblR;
      ctx.fillStyle = cText;
      ctx.font = '600 11px system-ui, "Segoe UI", sans-serif';
      var cosA = Math.cos(ang);
      ctx.textAlign = Math.abs(cosA) < 0.2 ? 'center' : (cosA > 0 ? 'left' : 'right');
      ctx.textBaseline = 'middle';
      var lblTxt = dimShort(DIMENSIONS[i], lang) + ' ' + Math.round(wt * 100) + '%';
      ctx.fillText(lblTxt, lx, ly);
    }

    // Helper to draw country polygon
    function drawPoly(vals, strokeCol, fillAlpha, lineW) {
      ctx.beginPath();
      for (var k = 0; k < n; k++) {
        var ang = startAngle + k * stepAngle;
        var r = (Math.max(0, Math.min(100, vals[k])) / 100) * radius;
        var px = cx + Math.cos(ang) * r;
        var py = cy + Math.sin(ang) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.save();
      ctx.globalAlpha = fillAlpha;
      ctx.fillStyle = strokeCol;
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = lineW;
      ctx.stroke();

      for (var j = 0; j < n; j++) {
        var a2 = startAngle + j * stepAngle;
        var r2 = (Math.max(0, Math.min(100, vals[j])) / 100) * radius;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = strokeCol;
        ctx.fill();
      }
    }

    drawPoly(rData.cmpB, cB, isLight ? 0.12 : 0.14, 1.8);
    drawPoly(rData.cmpA, cA, isLight ? 0.14 : 0.16, 2.0);
    drawPoly(rData.svn, cSvn, isLight ? 0.20 : 0.24, 2.6);
  };

  LciSimulator.prototype.drawBarChart = function (rows, scoresMap) {
    if (!this.barCanvas) return;
    var box = this.sizeCanvas(this.barCanvas, 280);
    var ctx = box.ctx;
    var w = box.w;
    var h = box.h;
    var lang = currentLang();
    var isLight = currentTheme() === 'light';
    var cs = getComputedStyle(document.documentElement);
    var cSvn = cs.getPropertyValue('--cyan').trim() || '#38e8ff';
    var cA = cs.getPropertyValue('--gold').trim() || '#fbbf24';
    var cB = cs.getPropertyValue('--green').trim() || '#4ade80';
    var cText = cs.getPropertyValue('--text').trim() || '#eef3fc';
    var cMuted = cs.getPropertyValue('--muted').trim() || '#9aaac6';
    var barBase = isLight ? 'rgba(15, 23, 42, 0.20)' : 'rgba(154, 170, 198, 0.34)';
    var trackCol = isLight ? 'rgba(15, 23, 42, 0.07)' : 'rgba(255, 255, 255, 0.06)';

    var padL = Math.min(122, Math.max(84, w * 0.28));
    var padR = 52;
    var padT = 8;
    var padB = 10;
    var count = Math.max(1, rows.length);
    var rowH = (h - padT - padB) / count;
    var barH = Math.max(10, Math.min(17, rowH * 0.58));
    var plotW = Math.max(60, w - padL - padR);

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var val = scoresMap[r.iso3] !== undefined ? scoresMap[r.iso3] : r.score;
      var y = padT + i * rowH + (rowH - barH) / 2;
      var bw = (Math.max(0, Math.min(100, val)) / 100) * plotW;

      // Track
      ctx.fillStyle = trackCol;
      ctx.fillRect(padL, y, plotW, barH);

      // Bar color
      var fillCol = barBase;
      if (r.iso3 === 'SVN') fillCol = cSvn;
      else if (r.iso3 === this.state.cmpA) fillCol = cA;
      else if (r.iso3 === this.state.cmpB) fillCol = cB;
      ctx.fillStyle = fillCol;
      ctx.fillRect(padL, y, bw, barH);

      // Country label
      ctx.fillStyle = r.iso3 === 'SVN' ? cSvn : cText;
      ctx.font = (r.iso3 === 'SVN' ? '700 ' : '500 ') + '11.5px system-ui, "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      var lbl = '#' + r.rank + ' ' + countryName(r.country, lang);
      if (lbl.length > 17 && w < 380) lbl = '#' + r.rank + ' ' + r.iso3;
      ctx.fillText(lbl, padL - 8, y + barH / 2);

      // Score value
      ctx.fillStyle = r.iso3 === 'SVN' ? cSvn : cMuted;
      ctx.font = '700 11px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(val.toFixed(1), padL + plotW + 6, y + barH / 2);
    }
  };

  LciSimulator.prototype.attachResize = function () {
    var self = this;
    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function () {
        self.redrawCharts(true);
      });
      ro.observe(this.root);
    } else {
      window.addEventListener('resize', function () {
        self.redrawCharts(true);
      });
    }
  };

  /* ========================================================================
     7. JSON & CSV EXPORT
     ======================================================================== */
  LciSimulator.prototype.triggerDownload = function (filename, mime, content) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 150);
    return blob.size;
  };

  LciSimulator.prototype.exportJSON = function () {
    if (!this.lastAnalysis || !this.lastNorm) return;
    var a = this.lastAnalysis;
    var n = this.lastNorm;
    var payload = {
      schema: 'lci-rci-simulator/v1',
      exportedAt: new Date().toISOString(),
      dataset: 'LCI v0.26 MAIN32 (with v0.28 guardrails)',
      activePreset: this.state.activePreset,
      scope: this.state.scope,
      wdiNatureOnly: this.state.wdiOnly,
      weightsRaw: this.state.weights,
      weightsNormalizedPct: n.pctDisplay,
      weightsNormalizedSumPct: n.pctSum,
      sloveniaSummary: {
        scopeRank: a.svnScope.rank,
        scopeCount: a.baseScope.length,
        main32Rank: a.svnAll.rank,
        score: Number(a.svnScope.score.toFixed(2)),
        deltaVsV026: Number(a.svnScope.deltaPub.toFixed(2)),
        topImpactDimension: a.topImpact.dim.key,
        stabilityPct20: Number(a.stabilityPct.toFixed(1)),
        top3StabilityPct20: Number(a.top3Pct.toFixed(1)),
        rankRange20: [a.minRank, a.maxRank],
        spearmanVsV026: Number(a.spearman.toFixed(4))
      },
      ranking: a.baseScope.map(function (r) {
        var row = {
          rank: r.rank,
          iso3: r.iso3,
          countryEn: r.country.en,
          countrySl: r.country.sl,
          score: Number(r.score.toFixed(2)),
          lciV026Ref: r.country.lci_pub,
          deltaVsV026: Number(r.deltaPub.toFixed(2))
        };
        DIMENSIONS.forEach(function (d) {
          row[d.key] = dimScore(r.country, d.key, this.state.wdiOnly);
        }, this);
        return row;
      }, this)
    };
    var text = JSON.stringify(payload, null, 2);
    var fname = 'lci_rci_' + this.state.activePreset + '_' + this.state.scope + '.json';
    var bytes = this.triggerDownload(fname, 'application/json;charset=utf-8', text);
    this.root.setAttribute('data-last-export-type', 'json');
    this.root.setAttribute('data-last-export-bytes', String(bytes));
    this.setStatus(UI_TEXT[currentLang()].jsonMsg + ' (' + fname + ', ' + bytes + ' B).');
  };

  LciSimulator.prototype.exportCSV = function () {
    if (!this.lastAnalysis || !this.lastNorm) return;
    var a = this.lastAnalysis;
    var wdiOnly = this.state.wdiOnly;
    var header = ['rank', 'iso3', 'country_en', 'country_sl', 'composite_score', 'lci_v026_ref', 'delta_v026']
      .concat(DIMENSIONS.map(function (d) { return d.key; }));
    var lines = [header.join(',')];
    a.baseScope.forEach(function (r) {
      var cells = [
        r.rank,
        r.iso3,
        '"' + r.country.en.replace(/"/g, '""') + '"',
        '"' + r.country.sl.replace(/"/g, '""') + '"',
        r.score.toFixed(2),
        r.country.lci_pub.toFixed(2),
        r.deltaPub.toFixed(2)
      ];
      DIMENSIONS.forEach(function (d) {
        cells.push(dimScore(r.country, d.key, wdiOnly).toFixed(2));
      });
      lines.push(cells.join(','));
    });
    var csv = '\uFEFF' + lines.join('\r\n') + '\r\n';
    var fname = 'lci_rci_' + this.state.activePreset + '_' + this.state.scope + '.csv';
    var bytes = this.triggerDownload(fname, 'text/csv;charset=utf-8', csv);
    this.root.setAttribute('data-last-export-type', 'csv');
    this.root.setAttribute('data-last-export-bytes', String(bytes));
    this.setStatus(UI_TEXT[currentLang()].csvMsg + ' (' + fname + ', ' + bytes + ' B).');
  };

  /* ========================================================================
     8. BOOTSTRAP
     ======================================================================== */
  function boot() {
    initGlobalShell();
    document.querySelectorAll('[data-lci-simulator]').forEach(function (el) {
      simInstances.push(new LciSimulator(el));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
