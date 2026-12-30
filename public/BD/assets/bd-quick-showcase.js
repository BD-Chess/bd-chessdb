/* ==========================================================================
   BD × AI Lab — Quick Showcase, Audience Switcher, DualFrame & Font Scale
   Target: public/BD/assets/bd-quick-showcase.js
   CSP-safe, zero dependencies, zero globals
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY_FONT = 'mdlxdcc-font';
  var FONT_MIN = 0.70;
  var FONT_MAX = 2.00;
  var FONT_STEP = 0.10;
  var FONT_DEFAULT = 1.00;

  function clampScale(n) {
    if (typeof n !== 'number' || !isFinite(n)) {
      return FONT_DEFAULT;
    }
    var rounded = Math.round(n * 100) / 100;
    if (rounded < FONT_MIN) return FONT_MIN;
    if (rounded > FONT_MAX) return FONT_MAX;
    return rounded;
  }

  function safeGetStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeSetStorage(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {
      /* Ignore storage quota / private mode restrictions */
    }
  }

  function detectPercentFormat(resetBtn) {
    if (resetBtn && typeof resetBtn.textContent === 'string') {
      if (resetBtn.textContent.indexOf(' %') !== -1) {
        return true;
      }
      if (resetBtn.textContent.indexOf('%') !== -1) {
        return false;
      }
    }
    var lang = (document.documentElement.getAttribute('lang') || '').toLowerCase();
    return lang.indexOf('sl') === 0;
  }

  /* ------------------------------------------------------------------------
     1. Font Scale Controller (70%–200%, step 10%)
     ------------------------------------------------------------------------ */
  function initFontScale() {
    var downBtn = document.getElementById('fs-down');
    var resetBtn = document.getElementById('fs-reset');
    var upBtn = document.getElementById('fs-up');

    var spaceBeforePercent = detectPercentFormat(resetBtn);
    var storedRaw = safeGetStorage(STORAGE_KEY_FONT);
    var currentScale = storedRaw !== null ? clampScale(parseFloat(storedRaw)) : FONT_DEFAULT;

    function applyScale(nextScale, persist) {
      currentScale = clampScale(nextScale);
      var fixed = currentScale.toFixed(2);
      document.documentElement.style.setProperty('--scale', fixed);

      var pct = Math.round(currentScale * 100);
      var label = spaceBeforePercent ? pct + ' %' : pct + '%';

      if (resetBtn) {
        resetBtn.textContent = label;
      }
      if (downBtn) {
        var atMin = currentScale <= FONT_MIN + 0.001;
        downBtn.setAttribute('aria-disabled', atMin ? 'true' : 'false');
      }
      if (upBtn) {
        var atMax = currentScale >= FONT_MAX - 0.001;
        upBtn.setAttribute('aria-disabled', atMax ? 'true' : 'false');
      }
      if (persist) {
        safeSetStorage(STORAGE_KEY_FONT, fixed);
      }
    }

    applyScale(currentScale, false);

    if (downBtn) {
      downBtn.addEventListener('click', function () {
        if (currentScale <= FONT_MIN + 0.001) return;
        applyScale(Math.round((currentScale - FONT_STEP) * 100) / 100, true);
      });
    }

    if (upBtn) {
      upBtn.addEventListener('click', function () {
        if (currentScale >= FONT_MAX - 0.001) return;
        applyScale(Math.round((currentScale + FONT_STEP) * 100) / 100, true);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        applyScale(FONT_DEFAULT, true);
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. Audience Switcher ([data-qs-tab] / [data-qs-panel])
     ------------------------------------------------------------------------ */
  function initAudienceSwitcher() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-qs-tab]'));
    var panels = Array.prototype.slice.call(document.querySelectorAll('[data-qs-panel]'));
    if (!tabs.length || !panels.length) return;

    function getPanelForKey(key) {
      for (var i = 0; i < panels.length; i++) {
        if (panels[i].getAttribute('data-qs-panel') === key) {
          return panels[i];
        }
      }
      return document.getElementById('qs-panel-' + key);
    }

    function activateAudience(targetKey, moveFocus) {
      var matched = false;
      for (var i = 0; i < tabs.length; i++) {
        if (tabs[i].getAttribute('data-qs-tab') === targetKey) {
          matched = true;
          break;
        }
      }
      if (!matched) {
        targetKey = 'general';
      }

      for (var t = 0; t < tabs.length; t++) {
        var tab = tabs[t];
        var key = tab.getAttribute('data-qs-tab');
        var isSelected = key === targetKey;
        tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        tab.tabIndex = isSelected ? 0 : -1;
        if (isSelected && moveFocus) {
          tab.focus();
        }
      }

      for (var p = 0; p < panels.length; p++) {
        var panel = panels[p];
        var pKey = panel.getAttribute('data-qs-panel');
        var isMatch = pKey === targetKey || panel.id === 'qs-panel-' + targetKey;
        if (isMatch) {
          panel.removeAttribute('hidden');
          panel.hidden = false;
        } else {
          panel.setAttribute('hidden', '');
          panel.hidden = true;
        }
      }
    }

    for (var i = 0; i < tabs.length; i++) {
      (function (index) {
        var tab = tabs[index];
        tab.addEventListener('click', function () {
          var key = tab.getAttribute('data-qs-tab') || 'general';
          activateAudience(key, false);
        });

        tab.addEventListener('keydown', function (ev) {
          var nextIdx = -1;
          if (ev.key === 'ArrowRight') {
            nextIdx = (index + 1) % tabs.length;
          } else if (ev.key === 'ArrowLeft') {
            nextIdx = (index - 1 + tabs.length) % tabs.length;
          } else if (ev.key === 'Home') {
            nextIdx = 0;
          } else if (ev.key === 'End') {
            nextIdx = tabs.length - 1;
          }
          if (nextIdx !== -1) {
            ev.preventDefault();
            var nextKey = tabs[nextIdx].getAttribute('data-qs-tab') || 'general';
            activateAudience(nextKey, true);
          }
        });
      })(i);
    }

    function applyDeepLink(scrollIntoViewFlag) {
      var initialAudience = null;
      try {
        var params = new URLSearchParams(window.location.search || '');
        var qAud = params.get('audience');
        if (qAud === 'expert' || qAud === 'general') {
          initialAudience = qAud;
        }
      } catch (e) {
        /* URLSearchParams fallback */
      }

      var rawHash = window.location.hash ? window.location.hash.slice(1) : '';
      var decodedHash = rawHash;
      try {
        decodedHash = decodeURIComponent(rawHash);
      } catch (e2) {
        decodedHash = rawHash;
      }

      var targetEl = decodedHash ? document.getElementById(decodedHash) : null;

      if (decodedHash.indexOf('qs-exp-') === 0 || decodedHash === 'qs-panel-expert') {
        initialAudience = 'expert';
      } else if (decodedHash.indexOf('qs-gen-') === 0 || decodedHash === 'qs-panel-general') {
        initialAudience = 'general';
      } else if (targetEl) {
        var parentPanel = targetEl.closest ? targetEl.closest('[data-qs-panel]') : null;
        if (parentPanel) {
          var panelKey = parentPanel.getAttribute('data-qs-panel');
          if (panelKey) {
            initialAudience = panelKey;
          } else if (parentPanel.id === 'qs-panel-expert') {
            initialAudience = 'expert';
          } else if (parentPanel.id === 'qs-panel-general') {
            initialAudience = 'general';
          }
        }
      }

      var shell = document.getElementById('quick-showcase-shell');
      var shouldOpenShell =
        Boolean(initialAudience) ||
        decodedHash === 'kaj-smo-ustvarili' ||
        decodedHash === 'what-we-created' ||
        decodedHash === 'quick-showcase' ||
        decodedHash === 'quick-showcase-shell';
      if (shell && shouldOpenShell) {
        shell.open = true;
      }

      if (initialAudience) {
        activateAudience(initialAudience, false);
      } else {
        /* Respect pre-rendered default or fall back to general */
        var activeKey = 'general';
        for (var k = 0; k < tabs.length; k++) {
          if (tabs[k].getAttribute('aria-selected') === 'true') {
            activeKey = tabs[k].getAttribute('data-qs-tab') || 'general';
            break;
          }
        }
        if (!getPanelForKey(activeKey)) {
          activeKey = 'general';
        }
        activateAudience(activeKey, false);
      }

      if (targetEl) {
        var detailsCard = null;
        if (targetEl.tagName && targetEl.tagName.toLowerCase() === 'details') {
          detailsCard = targetEl;
        } else if (targetEl.closest) {
          detailsCard = targetEl.closest('details.qs-card');
        }
        if (detailsCard) {
          detailsCard.open = true;
        }
        if (scrollIntoViewFlag && typeof targetEl.scrollIntoView === 'function') {
          targetEl.scrollIntoView({ block: 'nearest' });
        }
      }
    }

    applyDeepLink(Boolean(window.location.hash));

    window.addEventListener('hashchange', function () {
      applyDeepLink(true);
    });
  }

  /* ------------------------------------------------------------------------
     3. Interactive DualFrame Mini-Demo Controller (.qs-df-demo)
     ------------------------------------------------------------------------ */
  function getViewportOrient() {
    if (window.innerWidth && window.innerHeight) {
      return window.innerWidth >= window.innerHeight ? 'L' : 'P';
    }
    if (window.matchMedia && window.matchMedia('(orientation: landscape)').matches) {
      return 'L';
    }
    return 'P';
  }

  function initDualFrameInstance(demoEl) {
    var stage = demoEl.querySelector('.qs-df-stage');
    var mainImg = demoEl.querySelector('.qs-df-img');
    var origImg = demoEl.querySelector('.qs-df-orig-img');
    var liveEl = demoEl.querySelector('.qs-df-live');
    var actionBtns = Array.prototype.slice.call(demoEl.querySelectorAll('[data-df-action]'));
    var parentDetails = demoEl.closest ? demoEl.closest('details') : null;

    if (!stage || !mainImg) return null;

    var mode = 'auto'; // 'auto' | 'P' | 'L'
    var showBoundary = stage.getAttribute('data-boundary') === 'true';

    function isVisibleForLoad() {
      return !parentDetails || parentDetails.open === true;
    }

    function getActiveOrient() {
      return mode === 'auto' ? getViewportOrient() : mode;
    }

    function getAttrLabel(names, fallback) {
      for (var i = 0; i < names.length; i++) {
        var val =
          demoEl.getAttribute(names[i]) ||
          stage.getAttribute(names[i]) ||
          (liveEl && liveEl.getAttribute(names[i]));
        if (val) return val;
      }
      return fallback;
    }

    function syncImages(orient) {
      if (!isVisibleForLoad()) return;

      var targetSrc =
        orient === 'P'
          ? mainImg.getAttribute('data-src-p') || demoEl.getAttribute('data-src-p')
          : mainImg.getAttribute('data-src-l') || demoEl.getAttribute('data-src-l');

      if (targetSrc && mainImg.getAttribute('src') !== targetSrc) {
        mainImg.setAttribute('loading', 'lazy');
        mainImg.setAttribute('src', targetSrc);
      }

      if (showBoundary) {
        var origSrc =
          (origImg && origImg.getAttribute('data-src-orig')) ||
          mainImg.getAttribute('data-src-orig') ||
          demoEl.getAttribute('data-src-orig');

        if (origImg && origSrc && origImg.getAttribute('src') !== origSrc) {
          origImg.setAttribute('loading', 'lazy');
          origImg.setAttribute('src', origSrc);
        }
      }
    }

    function syncLiveStatus(orient) {
      if (!liveEl) return;

      /* Support pre-composed status attributes or composable token attributes from HTML */
      var directAttr = '';
      if (mode === 'auto' && orient === 'L') {
        directAttr = getAttrLabel(['data-label-status-auto-l', 'data-label-auto-l'], '');
      } else if (mode === 'auto' && orient === 'P') {
        directAttr = getAttrLabel(['data-label-status-auto-p', 'data-label-auto-p'], '');
      } else if (mode === 'L') {
        directAttr = getAttrLabel(['data-label-status-l', 'data-label-locked-l'], '');
      } else if (mode === 'P') {
        directAttr = getAttrLabel(['data-label-status-p', 'data-label-locked-p'], '');
      }

      var text = directAttr;
      if (!text) {
        var btnTextMap = {};
        for (var b = 0; b < actionBtns.length; b++) {
          var act = actionBtns[b].getAttribute('data-df-action');
          if (act) {
            btnTextMap[act] = (actionBtns[b].textContent || '').trim();
          }
        }

        var labelAuto = getAttrLabel(['data-label-auto'], btnTextMap.auto || 'Auto');
        var labelL = getAttrLabel(['data-label-l', 'data-label-landscape'], btnTextMap.L || '16:9');
        var labelP = getAttrLabel(['data-label-p', 'data-label-portrait'], btnTextMap.P || '9:16');

        var orientText = orient === 'L' ? labelL : labelP;
        var ratioText = orient === 'L' ? '16:9' : '9:16';
        var orientWithRatio =
          orientText.indexOf(ratioText) !== -1 ? orientText : orientText + ' (' + ratioText + ')';

        if (mode === 'auto') {
          text = labelAuto + ' · ' + orientWithRatio;
        } else {
          text = orientWithRatio;
        }
      }

      if (showBoundary) {
        var bOn = getAttrLabel(
          ['data-label-boundary-on', 'data-label-boundary', 'data-label-bound'],
          ''
        );
        if (bOn) {
          text += bOn.indexOf('·') !== -1 && bOn.trim().indexOf('·') === 0 ? bOn : ' · ' + bOn;
        }
      } else {
        var bOff = getAttrLabel(['data-label-boundary-off'], '');
        if (bOff) {
          text += ' · ' + bOff;
        }
      }

      if (liveEl.textContent !== text) {
        liveEl.textContent = text;
      }
    }

    function render() {
      var orient = getActiveOrient();
      stage.setAttribute('data-orient', orient);
      stage.setAttribute('data-boundary', showBoundary ? 'true' : 'false');

      for (var i = 0; i < actionBtns.length; i++) {
        var btn = actionBtns[i];
        var action = btn.getAttribute('data-df-action');
        if (action === 'boundary') {
          btn.setAttribute('aria-pressed', showBoundary ? 'true' : 'false');
        } else {
          btn.setAttribute('aria-pressed', action === mode ? 'true' : 'false');
        }
      }

      syncImages(orient);
      syncLiveStatus(orient);
    }

    for (var i = 0; i < actionBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var action = btn.getAttribute('data-df-action');
          if (action === 'boundary') {
            showBoundary = !showBoundary;
          } else if (action === 'auto' || action === 'P' || action === 'L') {
            mode = action;
          }
          render();
        });
      })(actionBtns[i]);
    }

    if (parentDetails) {
      parentDetails.addEventListener('toggle', function () {
        if (parentDetails.open) {
          render();
        }
      });
    }

    render();

    return {
      onViewportChange: function () {
        if (mode === 'auto') {
          render();
        }
      }
    };
  }

  function initAllDualFrames() {
    var demos = Array.prototype.slice.call(document.querySelectorAll('.qs-df-demo'));
    if (!demos.length) return;

    var controllers = [];
    for (var i = 0; i < demos.length; i++) {
      var ctrl = initDualFrameInstance(demos[i]);
      if (ctrl) controllers.push(ctrl);
    }

    function notifyViewportChange() {
      for (var j = 0; j < controllers.length; j++) {
        controllers[j].onViewportChange();
      }
    }

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (resizeTimer) {
        window.clearTimeout(resizeTimer);
      }
      resizeTimer = window.setTimeout(notifyViewportChange, 60);
    });

    if (window.matchMedia) {
      var mql = window.matchMedia('(orientation: landscape)');
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', notifyViewportChange);
      } else if (typeof mql.addListener === 'function') {
        mql.addListener(notifyViewportChange);
      }
    }
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  function boot() {
    initFontScale();
    initAudienceSwitcher();
    initAllDualFrames();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
