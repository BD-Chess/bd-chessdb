/* =========================================================================
 * CFH MOD Web — Bilingual SL <-> EN Internationalization Engine (cfh_i18n.js)
 * BD x AI Lab (mdlxdcc.org) · True-Black OLED Edition · CSP & XSS Safe
 * ========================================================================= */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'cfh_lang';
  var SUPPORTED_LANGS = Object.freeze(['sl', 'en']);
  var listeners = [];

  var DICT = {
    'app.title': {
      sl: 'CFH MOD Web · Muse S Athena OLED Studio',
      en: 'CFH MOD Web · Muse S Athena OLED Studio'
    },
    'app.ac0_badge': {
      sl: 'AC0 · SAMO ZA RAZISKAVE · 0 B V OBLAK',
      en: 'AC0 · RESEARCH ONLY · 0 B TO CLOUD'
    },
    'nav.tab1': {
      sl: '1/5 · Živi 3D & Telemetrija',
      en: '1/5 · Live 3D & Telemetry'
    },
    'nav.tab2': {
      sl: '2/5 · 7 Mini-Grafov (G1–G7)',
      en: '2/5 · 7 Mini-Graphs (G1–G7)'
    },
    'nav.tab3': {
      sl: '3/5 · Slepi Experiment Studio',
      en: '3/5 · Blind Experiment Studio'
    },
    'nav.tab4': {
      sl: '4/5 · 0-Hz Sleep Recorder',
      en: '4/5 · 0-Hz Sleep Recorder'
    },
    'nav.tab5': {
      sl: '5/5 · Mediji & Frekvence',
      en: '5/5 · Listen & Watch Media'
    },
    'ble.connect': {
      sl: 'Poveži Muse S Athena (BLE)',
      en: 'Connect Muse S Athena (BLE)'
    },
    'ble.disconnect': {
      sl: 'Prekini povezavo',
      en: 'Disconnect'
    },
    'ble.ios_bridge': {
      sl: 'iOS CoreBluetooth most',
      en: 'iOS CoreBluetooth Bridge'
    },
    'ble.sim_toggle': {
      sl: 'Sintetični testni tok',
      en: 'Synthetic Test Stream'
    },
    'rec.start': {
      sl: '● Začni snemanje',
      en: '● Start Recording'
    },
    'rec.stop': {
      sl: '■ Ustavi snemanje',
      en: '■ Stop Recording'
    },
    'rec.marker': {
      sl: '🏷 Dodaj oznako',
      en: '🏷 Add Marker'
    },
    'rec.state_active': {
      sl: 'SNEMANJE AKTIVNO',
      en: 'RECORDING ACTIVE'
    },
    'rec.state_idle': {
      sl: 'MIROVANJE (ROČNI ZAGON)',
      en: 'IDLE (MANUAL START)'
    },
    'wasm.status_ok': {
      sl: '0-Float WASM ABI 0x00010002 aktiven',
      en: '0-Float WASM ABI 0x00010002 active'
    },
    'export.heading': {
      sl: 'Deterministični izvoz seje (6 formatov)',
      en: 'Deterministic Session Export (6 formats)'
    },
    'guide.heading': {
      sl: 'CFH Rose Vodnik (Raziskovalni pomočnik)',
      en: 'CFH Rose Guide (Research Assistant)'
    },
    'media.tab_heading': {
      sl: '5/5 · Mediji & Frekvence — Zunanji YouTube & YouTube Music katalog',
      en: '5/5 · Listen & Watch Media — External YouTube & YouTube Music Catalog'
    },
    'media.ac0_title': {
      sl: 'AC0 / SAMO ZA RAZISKAVE · 100 % ROČNO SNEMANJE IN OZNAČEVANJE',
      en: 'AC0 / RESEARCH ONLY · 100% MANUAL RECORDING & TAGGING'
    },
    'media.ac0_body': {
      sl: 'Poslušanje ali gledanje medijev spreminja stanje možganov in je metodološko ločeno od budnega mirnega izhodišča (baseline). Zavihek vsebuje izključno čiste zunanje https:// povezave na YouTube in YouTube Music (brez vgrajenih predvajalnikov in brez generatorjev zvoka). Klik na povezavo NIKOLI ne zažene snemanja in NIKOLI samodejno ne doda oznake [M]. Brez medicinskih trditev · 0 B osebnih EEG podatkov.',
      en: 'Listening to or watching media alters brain state and is methodologically distinct from a quiet waking baseline. This tab contains pure external https:// links to YouTube and YouTube Music only (no embedded players and no built-in audio generators). Clicking a link NEVER starts recording and NEVER auto-inserts an [M] marker. No medical claims · 0 B personal EEG data.'
    },
    'media.filter_all': {
      sl: 'Vse',
      en: 'All'
    },
    'media.open_btn': {
      sl: '▶ Odpri (YT/YTM)',
      en: '▶ Open (YT/YTM)'
    },
    'media.marker_btn': {
      sl: '🏷 [M]',
      en: '🏷 [M]'
    },
    'media.add_heading': {
      sl: '+ Dodaj link',
      en: '+ Add link'
    },
    'media.add_btn': {
      sl: '+ Dodaj link',
      en: '+ Add link'
    }
  };

  function normalizeLang(raw) {
    var s = String(raw || '').trim().toLowerCase();
    if (s === 'en' || s.indexOf('en-') === 0 || s.indexOf('en_') === 0) {
      return 'en';
    }
    return 'sl';
  }

  function readStoredLang() {
    try {
      if (global.localStorage) {
        var saved = global.localStorage.getItem(STORAGE_KEY);
        if (saved) return normalizeLang(saved);
      }
    } catch (_) {}
    if (typeof document !== 'undefined' && document.documentElement) {
      var docLang = document.documentElement.dataset.lang || document.documentElement.lang;
      if (docLang) return normalizeLang(docLang);
    }
    return 'sl';
  }

  var currentLang = readStoredLang();

  function syncDocumentRoot() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    document.documentElement.lang = currentLang;
    document.documentElement.dataset.lang = currentLang;
  }

  function getLang() {
    return currentLang;
  }

  function isEn() {
    return currentLang === 'en';
  }

  function isSl() {
    return currentLang === 'sl';
  }

  function tr(sl, en) {
    if (currentLang === 'en') {
      return (en !== undefined && en !== null) ? String(en) : String(sl !== undefined && sl !== null ? sl : '');
    }
    return (sl !== undefined && sl !== null) ? String(sl) : String(en !== undefined && en !== null ? en : '');
  }

  function registerDict(entries) {
    if (!entries || typeof entries !== 'object') return;
    var keys = Object.keys(entries);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var val = entries[k];
      if (val && typeof val === 'object') {
        DICT[k] = {
          sl: val.sl !== undefined ? String(val.sl) : '',
          en: val.en !== undefined ? String(val.en) : ''
        };
      }
    }
  }

  function t(key, vars) {
    var entry = DICT[key];
    var out = entry ? tr(entry.sl, entry.en) : String(key || '');
    if (vars && typeof vars === 'object') {
      var vKeys = Object.keys(vars);
      for (var i = 0; i < vKeys.length; i++) {
        var vk = vKeys[i];
        var token = '{' + vk + '}';
        out = out.split(token).join(String(vars[vk]));
      }
    }
    return out;
  }

  function collectMatching(root, selector) {
    var list = [];
    if (!root) return list;
    if (root.nodeType === 1 && typeof root.matches === 'function' && root.matches(selector)) {
      list.push(root);
    }
    if (typeof root.querySelectorAll === 'function') {
      var found = root.querySelectorAll(selector);
      for (var i = 0; i < found.length; i++) {
        list.push(found[i]);
      }
    }
    return list;
  }

  function applyDomI18n(rootEl) {
    var root = rootEl || (typeof document !== 'undefined' ? document : null);
    if (!root) return;

    var keyNodes = collectMatching(root, '[data-i18n-key]');
    for (var k = 0; k < keyNodes.length; k++) {
      var kEl = keyNodes[k];
      var dictKey = kEl.getAttribute('data-i18n-key');
      if (dictKey && DICT[dictKey]) {
        kEl.textContent = t(dictKey);
      }
    }

    var textNodes = collectMatching(root, '[data-i18n-sl], [data-i18n-en]');
    for (var i = 0; i < textNodes.length; i++) {
      var el = textNodes[i];
      var sl = el.getAttribute('data-i18n-sl');
      var en = el.getAttribute('data-i18n-en');
      if (sl !== null || en !== null) {
        el.textContent = tr(sl !== null ? sl : en, en !== null ? en : sl);
      }
    }

    var phNodes = collectMatching(root, '[data-i18n-ph-sl], [data-i18n-ph-en]');
    for (var p = 0; p < phNodes.length; p++) {
      var pEl = phNodes[p];
      var phSl = pEl.getAttribute('data-i18n-ph-sl');
      var phEn = pEl.getAttribute('data-i18n-ph-en');
      if (phSl !== null || phEn !== null) {
        var nextPh = tr(phSl !== null ? phSl : phEn, phEn !== null ? phEn : phSl);
        pEl.setAttribute('placeholder', nextPh);
        if ('placeholder' in pEl) {
          pEl.placeholder = nextPh;
        }
      }
    }

    var titleNodes = collectMatching(root, '[data-i18n-title-sl], [data-i18n-title-en]');
    for (var ti = 0; ti < titleNodes.length; ti++) {
      var tEl = titleNodes[ti];
      var tSl = tEl.getAttribute('data-i18n-title-sl');
      var tEn = tEl.getAttribute('data-i18n-title-en');
      if (tSl !== null || tEn !== null) {
        tEl.setAttribute('title', tr(tSl !== null ? tSl : tEn, tEn !== null ? tEn : tSl));
      }
    }

    var ariaNodes = collectMatching(root, '[data-i18n-aria-sl], [data-i18n-aria-en]');
    for (var a = 0; a < ariaNodes.length; a++) {
      var aEl = ariaNodes[a];
      var aSl = aEl.getAttribute('data-i18n-aria-sl');
      var aEn = aEl.getAttribute('data-i18n-aria-en');
      if (aSl !== null || aEn !== null) {
        aEl.setAttribute('aria-label', tr(aSl !== null ? aSl : aEn, aEn !== null ? aEn : aSl));
      }
    }

    var langBtns = collectMatching(root, '[data-set-lang]');
    for (var b = 0; b < langBtns.length; b++) {
      var btn = langBtns[b];
      var targetLang = normalizeLang(btn.getAttribute('data-set-lang'));
      var active = targetLang === currentLang;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (btn.classList) {
        btn.classList.toggle('active', active);
      }
    }
  }

  function setLang(lang, opts) {
    currentLang = normalizeLang(lang);
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, currentLang);
      }
    } catch (_) {}

    syncDocumentRoot();

    if (!opts || !opts.skipDom) {
      applyDomI18n(typeof document !== 'undefined' ? document : null);
    }

    var snapshot = listeners.slice();
    for (var i = 0; i < snapshot.length; i++) {
      try {
        snapshot[i](currentLang);
      } catch (err) {
        if (global.console && typeof global.console.error === 'function') {
          global.console.error('[CFHI18n] onChange listener error:', err);
        }
      }
    }
    return currentLang;
  }

  function toggleLang() {
    return setLang(currentLang === 'en' ? 'sl' : 'en');
  }

  function onChange(fn) {
    if (typeof fn !== 'function') {
      return function () {};
    }
    if (listeners.indexOf(fn) === -1) {
      listeners.push(fn);
    }
    return function unsubscribe() {
      var idx = listeners.indexOf(fn);
      if (idx !== -1) {
        listeners.splice(idx, 1);
      }
    };
  }

  syncDocumentRoot();
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        syncDocumentRoot();
        applyDomI18n(document);
      });
    } else {
      applyDomI18n(document);
    }
  }

  global.CFHI18n = {
    STORAGE_KEY: STORAGE_KEY,
    SUPPORTED_LANGS: SUPPORTED_LANGS,
    DICT: DICT,
    getLang: getLang,
    setLang: setLang,
    toggleLang: toggleLang,
    tr: tr,
    t: t,
    isEn: isEn,
    isSl: isSl,
    registerDict: registerDict,
    applyDomI18n: applyDomI18n,
    onChange: onChange
  };
})(typeof window !== 'undefined' ? window : globalThis);
