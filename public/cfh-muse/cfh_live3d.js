/* =========================================================================
 * CFH MOD Web — Live 3D Mind Space & 3D Spectral Waterfall (cfh_live3d.js)
 * Desktop-Faithful Mirror of live_3d_widget.py · Pure HTML5 Canvas 2D
 * BD x AI Lab (mdlxdcc.org) · Pure 2D Canvas Projection · 0 CDN · SL <-> EN
 * ========================================================================= */
(function (global) {
  'use strict';

  var LIVE3D_STATES = Object.freeze({
    D: Object.freeze({
      code: 'D',
      sl: '[D] Dih',
      en: '[D] Breath',
      hex: '#38bdf8',
      rgb: Object.freeze([56, 189, 248])
    }),
    S: Object.freeze({
      code: 'S',
      sl: '[S] Spanje',
      en: '[S] Sleep',
      hex: '#818cf8',
      rgb: Object.freeze([129, 140, 248])
    }),
    A: Object.freeze({
      code: 'A',
      sl: '[A] AC sync',
      en: '[A] AC sync',
      hex: '#fb923c',
      rgb: Object.freeze([251, 146, 60])
    }),
    M: Object.freeze({
      code: 'M',
      sl: '[M] Oznaka',
      en: '[M] Marker',
      hex: '#648573',
      rgb: Object.freeze([100, 133, 115])
    }),
    N: Object.freeze({
      code: 'N',
      sl: '[N] Prehod',
      en: '[N] Transition',
      hex: '#64748b',
      rgb: Object.freeze([100, 116, 139])
    })
  });

  // Multi-episode marker palette M1..M8 mirroring live_3d_widget.py
  var M_PALETTE = Object.freeze([
    Object.freeze({ code: 'M1', hex: '#34d399', rgb: Object.freeze([52, 211, 153]) }),
    Object.freeze({ code: 'M2', hex: '#facc15', rgb: Object.freeze([250, 204, 21]) }),
    Object.freeze({ code: 'M3', hex: '#c084fc', rgb: Object.freeze([192, 132, 252]) }),
    Object.freeze({ code: 'M4', hex: '#f472b6', rgb: Object.freeze([244, 114, 182]) }),
    Object.freeze({ code: 'M5', hex: '#2dd4bf', rgb: Object.freeze([45, 212, 191]) }),
    Object.freeze({ code: 'M6', hex: '#fb7185', rgb: Object.freeze([251, 113, 133]) }),
    Object.freeze({ code: 'M7', hex: '#a3e635', rgb: Object.freeze([163, 230, 53]) }),
    Object.freeze({ code: 'M8', hex: '#60a5fa', rgb: Object.freeze([96, 165, 250]) })
  ]);

  var LIVE3D_METRIC_ORDER = Object.freeze([
    'alphaPct',
    'deltaPct',
    'thetaPct',
    'betaPct',
    'hr',
    'bmseMean',
    'mseSlopeT8T1',
    'mseRatioT8T1',
    'beta1f',
    'dHbO2',
    'dHbR',
    'fnirsOxyZ',
    'psi8z',
    'i8zEx',
    'dwpliAlpha',
    'emgUv2'
  ]);

  var LIVE3D_METRICS = Object.freeze({
    alphaPct: Object.freeze({
      key: 'alphaPct',
      sl: 'Alpha',
      en: 'Alpha',
      unit: '%',
      bounds: Object.freeze([0, 40]),
      decimals: 1,
      delta: Object.freeze([-25, 25])
    }),
    deltaPct: Object.freeze({
      key: 'deltaPct',
      sl: 'Delta',
      en: 'Delta',
      unit: '%',
      bounds: Object.freeze([0, 55]),
      decimals: 1,
      delta: Object.freeze([-35, 35])
    }),
    thetaPct: Object.freeze({
      key: 'thetaPct',
      sl: 'Theta',
      en: 'Theta',
      unit: '%',
      bounds: Object.freeze([0, 40]),
      decimals: 1,
      delta: Object.freeze([-20, 20])
    }),
    betaPct: Object.freeze({
      key: 'betaPct',
      sl: 'Beta',
      en: 'Beta',
      unit: '%',
      bounds: Object.freeze([5, 60]),
      decimals: 1,
      delta: Object.freeze([-20, 20])
    }),
    hr: Object.freeze({
      key: 'hr',
      sl: 'HR',
      en: 'HR',
      unit: 'bpm',
      bounds: Object.freeze([52, 85]),
      decimals: 0,
      delta: Object.freeze([-14, 14])
    }),
    bmseMean: Object.freeze({
      key: 'bmseMean',
      sl: 'Bitshift-MSE',
      en: 'Bitshift-MSE',
      unit: '',
      bounds: Object.freeze([0.40, 1.85]),
      decimals: 2,
      delta: Object.freeze([-0.8, 0.8])
    }),
    mseSlopeT8T1: Object.freeze({
      key: 'mseSlopeT8T1',
      sl: 'MSE naklon (τ8−τ1)',
      en: 'MSE slope (τ8−τ1)',
      unit: '',
      bounds: Object.freeze([-0.45, 0.65]),
      decimals: 2,
      delta: Object.freeze([-0.6, 0.6])
    }),
    mseRatioT8T1: Object.freeze({
      key: 'mseRatioT8T1',
      sl: 'MSE razmerje (τ8/τ1)',
      en: 'MSE ratio (τ8/τ1)',
      unit: '',
      bounds: Object.freeze([0.65, 1.55]),
      decimals: 2,
      delta: Object.freeze([-0.5, 0.5])
    }),
    beta1f: Object.freeze({
      key: 'beta1f',
      sl: '1/f β',
      en: '1/f β',
      unit: '',
      bounds: Object.freeze([-0.20, 1.90]),
      decimals: 2,
      delta: Object.freeze([-1.2, 1.2])
    }),
    dHbO2: Object.freeze({
      key: 'dHbO2',
      sl: 'Kort. ΔHbO₂',
      en: 'Cort. ΔHbO₂',
      unit: 'µM',
      bounds: Object.freeze([-2.5, 2.5]),
      decimals: 2,
      delta: Object.freeze([-4.0, 4.0])
    }),
    dHbR: Object.freeze({
      key: 'dHbR',
      sl: 'Kort. ΔHbR',
      en: 'Cort. ΔHbR',
      unit: 'µM',
      bounds: Object.freeze([-2.0, 2.0]),
      decimals: 2,
      delta: Object.freeze([-4.0, 4.0])
    }),
    fnirsOxyZ: Object.freeze({
      key: 'fnirsOxyZ',
      sl: 'fNIRS OXY z',
      en: 'fNIRS OXY z',
      unit: 'z',
      bounds: Object.freeze([-3.0, 3.0]),
      decimals: 2,
      delta: Object.freeze([-3.0, 3.0])
    }),
    psi8z: Object.freeze({
      key: 'psi8z',
      sl: 'Psi_8z',
      en: 'Psi_8z',
      unit: 'bpb',
      bounds: Object.freeze([3.10, 3.90]),
      decimals: 2,
      delta: Object.freeze([-1.5, 1.5])
    }),
    i8zEx: Object.freeze({
      key: 'i8zEx',
      sl: 'I_8z excess',
      en: 'I_8z excess',
      unit: 'bpb',
      bounds: Object.freeze([-0.20, 0.60]),
      decimals: 3,
      delta: Object.freeze([-0.5, 0.5])
    }),
    dwpliAlpha: Object.freeze({
      key: 'dwpliAlpha',
      sl: 'dwPLI(α)',
      en: 'dwPLI(α)',
      unit: '',
      bounds: Object.freeze([-0.15, 0.35]),
      decimals: 2,
      delta: Object.freeze([-0.4, 0.4])
    }),
    emgUv2: Object.freeze({
      key: 'emgUv2',
      sl: 'Čelni EMG',
      en: 'Frontal EMG',
      unit: 'µV²',
      bounds: Object.freeze([0, 80]),
      decimals: 1,
      delta: Object.freeze([-10, 10])
    })
  });

  var DELTA_BOUNDS = (function () {
    var map = {};
    for (var i = 0; i < LIVE3D_METRIC_ORDER.length; i++) {
      var k = LIVE3D_METRIC_ORDER[i];
      map[k] = LIVE3D_METRICS[k].delta;
    }
    return Object.freeze(map);
  })();

  var LIVE3D_PRESETS = Object.freeze([
    Object.freeze({
      idx: 0,
      label: '1 · α·δ·HR',
      axes: Object.freeze(['alphaPct', 'deltaPct', 'hr']),
      titleSl: 'Preset 1 · Alpha · Delta · Srčni utrip (HR)',
      titleEn: 'Preset 1 · Alpha · Delta · Heart Rate (HR)'
    }),
    Object.freeze({
      idx: 1,
      label: '2 · bMSE·β·HbO₂',
      axes: Object.freeze(['bmseMean', 'beta1f', 'dHbO2']),
      titleSl: 'Preset 2 · Bitshift-MSE · 1/f β · Kort. ΔHbO₂',
      titleEn: 'Preset 2 · Bitshift-MSE · 1/f β · Cort. ΔHbO₂'
    }),
    Object.freeze({
      idx: 2,
      label: '3 · Ψ·bMSE·EMG',
      axes: Object.freeze(['psi8z', 'bmseMean', 'emgUv2']),
      titleSl: 'Preset 3 · Psi_8z · Bitshift-MSE · Čelni EMG',
      titleEn: 'Preset 3 · Psi_8z · Bitshift-MSE · Frontal EMG'
    }),
    Object.freeze({
      idx: 3,
      label: '4 · I₈z·MSE∇·OXY',
      axes: Object.freeze(['i8zEx', 'mseSlopeT8T1', 'fnirsOxyZ']),
      titleSl: 'Preset 4 · I_8z excess · MSE naklon (τ8−τ1) · fNIRS OXY z',
      titleEn: 'Preset 4 · I_8z excess · MSE slope (τ8−τ1) · fNIRS OXY z'
    })
  ]);

  var METRIC_ALIASES = {
    alphaPct: ['alpha_pct', 'alpha'],
    deltaPct: ['delta_pct', 'delta'],
    thetaPct: ['theta_pct', 'theta'],
    betaPct: ['beta_pct', 'beta'],
    hr: ['heartRate', 'hrBpm', 'ppgHr'],
    bmseMean: ['bmse_mean', 'bmse', 'bitshiftMse'],
    mseSlopeT8T1: ['mse_slope_t8_t1', 'mseSlope'],
    mseRatioT8T1: ['mse_ratio_t8_t1', 'mseRatio'],
    beta1f: ['beta_1f', 'aperiodicBeta'],
    dHbO2: ['dhbo2', 'deltaHbO2'],
    dHbR: ['dhbr', 'deltaHbR'],
    fnirsOxyZ: ['fnirs_oxy_z', 'oxyZ'],
    psi8z: ['psi_8z', 'psi'],
    i8zEx: ['i8z_ex', 'i8z_excess', 'i8z'],
    dwpliAlpha: ['dwpli_alpha', 'dwpli'],
    emgUv2: ['emg_uv2', 'frontalEmg', 'emg']
  };

  var CUBE_FACES = [
    { axis: 0, sign: -1, corners: [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]] },
    { axis: 0, sign: 1, corners: [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]] },
    { axis: 1, sign: -1, corners: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]] },
    { axis: 1, sign: 1, corners: [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]] },
    { axis: 2, sign: -1, corners: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]] },
    { axis: 2, sign: 1, corners: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] }
  ];

  var CUBE_EDGES = [
    [[-1, -1, -1], [1, -1, -1]],
    [[-1, 1, -1], [1, 1, -1]],
    [[-1, -1, 1], [1, -1, 1]],
    [[-1, 1, 1], [1, 1, 1]],
    [[-1, -1, -1], [-1, 1, -1]],
    [[1, -1, -1], [1, 1, -1]],
    [[-1, -1, 1], [-1, 1, 1]],
    [[1, -1, 1], [1, 1, 1]],
    [[-1, -1, -1], [-1, -1, 1]],
    [[1, -1, -1], [1, -1, 1]],
    [[-1, 1, -1], [-1, 1, 1]],
    [[1, 1, -1], [1, 1, 1]]
  ];

  function tr(sl, en) {
    if (global.CFHI18n && typeof global.CFHI18n.tr === 'function') {
      return global.CFHI18n.tr(sl, en);
    }
    return sl;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function rgbaStr(rgb, a) {
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')';
  }

  function isMarkerState(code) {
    var c = String(code || '').trim().toUpperCase();
    return c === 'M' || /^M\d+$/.test(c);
  }

  function isDsaState(code) {
    var c = String(code || '').trim().toUpperCase();
    return c === 'D' || c === 'S' || c === 'A';
  }

  function resolveStateMeta(rawCode) {
    var c = String(rawCode || 'N').trim().toUpperCase();
    if (Object.prototype.hasOwnProperty.call(LIVE3D_STATES, c)) {
      return LIVE3D_STATES[c];
    }
    var mMatch = /^M(\d+)$/.exec(c);
    if (mMatch) {
      var epNum = parseInt(mMatch[1], 10);
      if (epNum >= 1) {
        var pal = M_PALETTE[(epNum - 1) % M_PALETTE.length];
        return {
          code: 'M' + epNum,
          baseCode: 'M',
          episode: epNum,
          sl: '[M' + epNum + '] Oznaka ' + epNum,
          en: '[M' + epNum + '] Marker ' + epNum,
          hex: pal.hex,
          rgb: pal.rgb
        };
      }
    }
    return LIVE3D_STATES.N;
  }

  function extractEpochStateCode(ep) {
    if (!ep || typeof ep !== 'object') return 'N';
    var raw = ep.state3d || ep.mTag || ep.mark || ep.state || ep.marker || 'N';
    var s = String(raw).trim().toUpperCase();
    var br = /^\[([A-Z]\d*)\]/.exec(s);
    if (br) s = br[1];
    if (Object.prototype.hasOwnProperty.call(LIVE3D_STATES, s) || /^M\d+$/.test(s)) {
      return s;
    }
    if (s.indexOf('DIH') === 0 || s.indexOf('BREATH') === 0) return 'D';
    if (s.indexOf('SPAN') === 0 || s.indexOf('SLEEP') === 0) return 'S';
    if (s.indexOf('AC') === 0) return 'A';
    if (s.charAt(0) === 'M') return 'M';
    return 'N';
  }

  function getMetricVal(ep, key) {
    if (!ep || typeof ep !== 'object') return 0;
    var direct = Number(ep[key]);
    if (Number.isFinite(direct)) return direct;
    var aliases = METRIC_ALIASES[key];
    if (aliases) {
      for (var i = 0; i < aliases.length; i++) {
        var alt = Number(ep[aliases[i]]);
        if (Number.isFinite(alt)) return alt;
      }
    }
    if (key === 'psi8z' && Number.isFinite(Number(ep.psiBp))) {
      return Number(ep.psiBp) / 1000.0;
    }
    return 0;
  }

  function getEpochTimeSec(ep, idx, firstEp) {
    if (!ep || typeof ep !== 'object') return idx;
    if (Number.isFinite(Number(ep.tSec))) return Number(ep.tSec);
    if (Number.isFinite(Number(ep.t))) return Number(ep.t);
    if (Number.isFinite(Number(ep.tsMs))) {
      var t0Ms = (firstEp && Number.isFinite(Number(firstEp.tsMs))) ? Number(firstEp.tsMs) : Number(ep.tsMs);
      return Math.max(0, (Number(ep.tsMs) - t0Ms) / 1000.0);
    }
    if (typeof ep.ts === 'string' || typeof ep.tsIso === 'string') {
      var parsed = Date.parse(ep.ts || ep.tsIso);
      if (Number.isFinite(parsed)) {
        var baseStr = firstEp ? (firstEp.ts || firstEp.tsIso) : null;
        var baseParsed = baseStr ? Date.parse(baseStr) : parsed;
        if (Number.isFinite(baseParsed)) {
          return Math.max(0, (parsed - baseParsed) / 1000.0);
        }
      }
    }
    return idx;
  }

  function computeMedian(vals) {
    if (!vals || vals.length === 0) return 0;
    var clean = [];
    for (var i = 0; i < vals.length; i++) {
      var n = Number(vals[i]);
      if (Number.isFinite(n)) clean.push(n);
    }
    if (clean.length === 0) return 0;
    clean.sort(function (a, b) { return a - b; });
    var mid = clean.length >> 1;
    if ((clean.length & 1) === 1) {
      return clean[mid];
    }
    return 0.5 * (clean[mid - 1] + clean[mid]);
  }

  function formatMetricLabel(key, isDelta) {
    var m = LIVE3D_METRICS[key] || LIVE3D_METRICS.alphaPct;
    var base = tr(m.sl, m.en);
    var prefix = isDelta ? 'Δ ' : '';
    return m.unit ? (prefix + base + ' (' + m.unit + ')') : (prefix + base);
  }

  function formatAxisNumber(val, decimals, signed) {
    var d = typeof decimals === 'number' ? decimals : 2;
    var num = Number.isFinite(val) ? val : 0;
    var eps = 0.5 * Math.pow(10, -d);
    if (Math.abs(num) < eps) {
      return (0).toFixed(d);
    }
    var absStr = Math.abs(num).toFixed(d);
    if (num < 0) {
      return '\u2212' + absStr;
    }
    return signed ? ('+' + absStr) : absStr;
  }

  function detectMatchingPreset(axX, axY, axZ) {
    for (var i = 0; i < LIVE3D_PRESETS.length; i++) {
      var a = LIVE3D_PRESETS[i].axes;
      if (a[0] === axX && a[1] === axY && a[2] === axZ) {
        return i;
      }
    }
    return -1;
  }

  function createLive3dState() {
    return {
      mode: 'phase',
      presetIdx: 0,
      axX: 'alphaPct',
      axY: 'deltaPct',
      axZ: 'hr',
      tailSec: 90,
      hideN: true,
      hideM: false,
      stretch: false,
      alignBaseline: false,
      autoRot: false,
      activeMark: 'N',
      mEpisodeCount: 0,
      camP: { azim: -38, elev: 24, zoom: 1.0 },
      camW: { azim: -52, elev: 30, zoom: 1.0 },
      imuRawDeg: 0,
      imuRefDeg: 0,
      headTiltDeg: 0,
      hits: [],
      hoverTip: null,
      fsModal: false,
      _rotTimer: null,
      _resizeObs: null,
      _escHandler: null,
      _fsChangeHandler: null,
      _i18nUnsub: null
    };
  }

  function ensureLive3dState(state) {
    if (!state) return createLive3dState();
    if (!state.live3d || typeof state.live3d !== 'object') {
      state.live3d = createLive3dState();
    }
    return state.live3d;
  }

  function getEpochsFromState(state) {
    if (!state || typeof state !== 'object') return [];
    if (Array.isArray(state.displayEpochs) && state.displayEpochs.length > 0) {
      return state.displayEpochs;
    }
    if (Array.isArray(state.epochs) && state.epochs.length > 0) {
      return state.epochs;
    }
    if (Array.isArray(state.liveEpochs) && state.liveEpochs.length > 0) {
      return state.liveEpochs;
    }
    return Array.isArray(state.epochs) ? state.epochs : [];
  }

  function isSyntheticOrigin(state) {
    if (!state || typeof state !== 'object') return true;
    var orig = String(state.origin || state.streamOrigin || '').toLowerCase();
    if (orig === 'live' || orig === 'imported' || orig === 'ble' || orig === 'bridge') {
      return false;
    }
    if (orig === 'synth' || orig === 'synthetic' || orig === 'demo') {
      return true;
    }
    if (state.bleConnected || state.bridgeConnected || state.importedSession) {
      return false;
    }
    return Boolean(state.simActive !== false);
  }

  function updateImuTilt(state, rawPitchDeg) {
    var l3 = ensureLive3dState(state);
    if (Number.isFinite(Number(rawPitchDeg))) {
      l3.imuRawDeg = Number(rawPitchDeg);
    }
    l3.headTiltDeg = l3.imuRawDeg - (Number(l3.imuRefDeg) || 0);
    syncTiltPillDom(l3);
    return l3.headTiltDeg;
  }

  function syncTiltPillDom(l3) {
    if (typeof document === 'undefined') return;
    var btn = document.getElementById('btnWeb3dTiltZero');
    if (!btn) return;
    var deg = Math.round(Number(l3.headTiltDeg) || 0);
    var absDeg = Math.abs(deg);
    var signStr = deg > 0 ? ('+' + deg) : (deg < 0 ? ('\u2212' + absDeg) : '0');

    btn.classList.remove('tilt-ok', 'tilt-warn', 'tilt-fwd');
    var statusWord;
    if (absDeg < 8) {
      btn.classList.add('tilt-ok');
      statusWord = 'OK';
    } else if (absDeg < 16) {
      btn.classList.add('tilt-warn');
      statusWord = tr('POZOR', 'WARN');
    } else {
      btn.classList.add('tilt-fwd');
      statusWord = tr('NAGIB!', 'TILT!');
    }

    btn.textContent = tr('Nagib: ', 'Tilt: ') + signStr + '° · ' + statusWord + ' ⌖';
    btn.setAttribute(
      'title',
      tr(
        'Klikni za kalibracijo trenutne drže glave na 0° (IMU referenca)',
        'Click to zero current head posture to 0° (IMU reference)'
      )
    );
  }

  function buildLive3dCardHtml() {
    var waterText = tr('5 · 3D Spekter', '5 · 3D Spectrum');
    var tailAllText = tr('Cela', 'All');
    var hideNText = tr('Skrij [N]', 'Hide [N]');
    var hideMText = tr('Skrij [M]', 'Hide [M]');
    var stretchText = tr('Avto-razteg', 'Auto-stretch');
    var alignText = tr('⌖ Poravnaj osnovi', '⌖ Align baseline');
    var fsText = tr('⛶ Celoten 3D', '⛶ Full 3D');
    var tiltText = tr('Nagib: 0° · OK ⌖', 'Tilt: 0° · OK ⌖');

    return [
      '<section class="cfh3d-card" id="sectionLive3dMind">',
      '  <div class="cfh3d-row">',
      '    <div class="cfh3d-grp" role="group" aria-label="3D Presets">',
      '      <button type="button" id="btnWeb3dPreset0" class="cfh3d-btn active" data-3d-preset="0">1 · α·δ·HR</button>',
      '      <button type="button" id="btnWeb3dPreset1" class="cfh3d-btn" data-3d-preset="1">2 · bMSE·β·HbO₂</button>',
      '      <button type="button" id="btnWeb3dPreset2" class="cfh3d-btn" data-3d-preset="2">3 · Ψ·bMSE·EMG</button>',
      '      <button type="button" id="btnWeb3dPreset3" class="cfh3d-btn" data-3d-preset="3">4 · I₈z·MSE∇·OXY</button>',
      '      <button type="button" id="btnWeb3dWater" class="cfh3d-btn">' + waterText + '</button>',
      '    </div>',
      '    <div class="cfh3d-grp">',
      '      <button type="button" id="btnWeb3dAutoRot" class="cfh3d-btn" aria-pressed="false">⟳ Auto</button>',
      '      <button type="button" id="btnWeb3dResetCam" class="cfh3d-btn" aria-label="Reset 3D Camera">↺</button>',
      '      <button type="button" id="btnWeb3dFs" class="cfh3d-btn">' + fsText + '</button>',
      '    </div>',
      '  </div>',
      '  <div class="cfh3d-row">',
      '    <div class="cfh3d-grp" role="group" aria-label="Comet Tail Window">',
      '      <button type="button" id="btnWeb3dTail30" class="cfh3d-btn" data-3d-tail="30">30s</button>',
      '      <button type="button" id="btnWeb3dTail90" class="cfh3d-btn active" data-3d-tail="90">90s</button>',
      '      <button type="button" id="btnWeb3dTail180" class="cfh3d-btn" data-3d-tail="180">3m</button>',
      '      <button type="button" id="btnWeb3dTailAll" class="cfh3d-btn" data-3d-tail="0">' + tailAllText + '</button>',
      '    </div>',
      '    <div class="cfh3d-grp">',
      '      <button type="button" id="btnWeb3dHideN" class="cfh3d-btn active" aria-pressed="true">' + hideNText + '</button>',
      '      <button type="button" id="btnWeb3dHideM" class="cfh3d-btn" aria-pressed="false">' + hideMText + '</button>',
      '      <button type="button" id="btnWeb3dStretch" class="cfh3d-btn" aria-pressed="false">' + stretchText + '</button>',
      '      <button type="button" id="btnWeb3dAlign" class="cfh3d-btn cfh3d-btn-gold" aria-pressed="false">' + alignText + '</button>',
      '    </div>',
      '  </div>',
      '  <div class="cfh3d-row">',
      '    <div class="cfh3d-grp" role="group" aria-label="State Markers">',
      '      <button type="button" id="btnWeb3dMarkD" class="cfh3d-btn cfh3d-mark-d" data-3d-mark="D">' + tr(LIVE3D_STATES.D.sl, LIVE3D_STATES.D.en) + '</button>',
      '      <button type="button" id="btnWeb3dMarkS" class="cfh3d-btn cfh3d-mark-s" data-3d-mark="S">' + tr(LIVE3D_STATES.S.sl, LIVE3D_STATES.S.en) + '</button>',
      '      <button type="button" id="btnWeb3dMarkA" class="cfh3d-btn cfh3d-mark-a" data-3d-mark="A">' + tr(LIVE3D_STATES.A.sl, LIVE3D_STATES.A.en) + '</button>',
      '      <button type="button" id="btnWeb3dMarkM" class="cfh3d-btn cfh3d-mark-m" data-3d-mark="M">' + tr(LIVE3D_STATES.M.sl, LIVE3D_STATES.M.en) + '</button>',
      '      <button type="button" id="btnWeb3dMarkN" class="cfh3d-btn cfh3d-mark-n active" data-3d-mark="N">' + tr(LIVE3D_STATES.N.sl, LIVE3D_STATES.N.en) + '</button>',
      '    </div>',
      '    <div class="cfh3d-grp">',
      '      <button type="button" id="btnWeb3dTiltZero" class="cfh3d-tilt-pill tilt-ok">' + tiltText + '</button>',
      '    </div>',
      '  </div>',
      '  <div class="cfh3d-axis-row" id="rowWeb3dAxes">',
      '    <div class="cfh3d-grp">',
      '      <label for="selWeb3dAxX">X:</label>',
      '      <select id="selWeb3dAxX" class="cfh3d-axis-sel"></select>',
      '    </div>',
      '    <div class="cfh3d-grp">',
      '      <label for="selWeb3dAxY">Y:</label>',
      '      <select id="selWeb3dAxY" class="cfh3d-axis-sel"></select>',
      '    </div>',
      '    <div class="cfh3d-grp">',
      '      <label for="selWeb3dAxZ">Z:</label>',
      '      <select id="selWeb3dAxZ" class="cfh3d-axis-sel"></select>',
      '    </div>',
      '  </div>',
      '  <div class="cfh3d-canvas-wrap" id="wrapLive3dMind">',
      '    <canvas id="cvLive3dMind" class="cfh3d-canvas" width="760" height="400"></canvas>',
      '  </div>',
      '</section>'
    ].join('\n');
  }

  function populateAxisSelectors(l3) {
    if (typeof document === 'undefined') return;
    var ids = [
      { id: 'selWeb3dAxX', prop: 'axX' },
      { id: 'selWeb3dAxY', prop: 'axY' },
      { id: 'selWeb3dAxZ', prop: 'axZ' }
    ];
    for (var s = 0; s < ids.length; s++) {
      var sel = document.getElementById(ids[s].id);
      if (!sel) continue;
      while (sel.firstChild) {
        sel.removeChild(sel.firstChild);
      }
      for (var i = 0; i < LIVE3D_METRIC_ORDER.length; i++) {
        var key = LIVE3D_METRIC_ORDER[i];
        var m = LIVE3D_METRICS[key];
        var opt = document.createElement('option');
        opt.value = key;
        var title = tr(m.sl, m.en);
        opt.textContent = m.unit ? (title + ' (' + m.unit + ')') : title;
        sel.appendChild(opt);
      }
      sel.value = l3[ids[s].prop] || LIVE3D_METRIC_ORDER[s];
    }
  }

  function isCardFullscreen(cardEl, l3) {
    if (!cardEl) return Boolean(l3 && l3.fsModal);
    var nativeFs = (typeof document !== 'undefined') &&
      (document.fullscreenElement === cardEl || document.webkitFullscreenElement === cardEl);
    return Boolean(nativeFs || (l3 && l3.fsModal));
  }

  function syncToolbarDom(state) {
    if (typeof document === 'undefined') return;
    var l3 = ensureLive3dState(state);
    var cardEl = document.getElementById('sectionLive3dMind');
    if (!cardEl) return;

    var presetBtns = cardEl.querySelectorAll('[data-3d-preset]');
    for (var i = 0; i < presetBtns.length; i++) {
      var pBtn = presetBtns[i];
      var idx = parseInt(pBtn.getAttribute('data-3d-preset'), 10);
      var pMeta = LIVE3D_PRESETS[idx];
      var isAct = (l3.mode === 'phase' && l3.presetIdx === idx);
      pBtn.classList.toggle('active', isAct);
      pBtn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
      if (pMeta) {
        pBtn.setAttribute('title', tr(pMeta.titleSl, pMeta.titleEn));
      }
    }

    var waterBtn = document.getElementById('btnWeb3dWater');
    if (waterBtn) {
      var isWater = l3.mode === 'waterfall';
      waterBtn.textContent = tr('5 · 3D Spekter', '5 · 3D Spectrum');
      waterBtn.classList.toggle('active', isWater);
      waterBtn.setAttribute('aria-pressed', isWater ? 'true' : 'false');
      waterBtn.setAttribute(
        'title',
        tr(
          '3D Spektralna pokrajina (1–36 Hz × Čas × dB)',
          '3D Spectral Waterfall Landscape (1–36 Hz × Time × dB)'
        )
      );
    }

    var tailBtns = cardEl.querySelectorAll('[data-3d-tail]');
    for (var t = 0; t < tailBtns.length; t++) {
      var tBtn = tailBtns[t];
      var sec = parseInt(tBtn.getAttribute('data-3d-tail'), 10);
      if (sec === 0) {
        tBtn.textContent = tr('Cela', 'All');
      }
      var tAct = l3.tailSec === sec;
      tBtn.classList.toggle('active', tAct);
      tBtn.setAttribute('aria-pressed', tAct ? 'true' : 'false');
    }

    var btnHideN = document.getElementById('btnWeb3dHideN');
    if (btnHideN) {
      btnHideN.textContent = tr('Skrij [N]', 'Hide [N]');
      btnHideN.classList.toggle('active', Boolean(l3.hideN));
      btnHideN.setAttribute('aria-pressed', l3.hideN ? 'true' : 'false');
    }

    var btnHideM = document.getElementById('btnWeb3dHideM');
    if (btnHideM) {
      btnHideM.textContent = tr('Skrij [M]', 'Hide [M]');
      btnHideM.classList.toggle('active', Boolean(l3.hideM));
      btnHideM.setAttribute('aria-pressed', l3.hideM ? 'true' : 'false');
    }

    var btnStretch = document.getElementById('btnWeb3dStretch');
    if (btnStretch) {
      btnStretch.textContent = tr('Avto-razteg', 'Auto-stretch');
      btnStretch.classList.toggle('active', Boolean(l3.stretch));
      btnStretch.setAttribute('aria-pressed', l3.stretch ? 'true' : 'false');
    }

    var btnAlign = document.getElementById('btnWeb3dAlign');
    if (btnAlign) {
      btnAlign.textContent = tr('⌖ Poravnaj osnovi', '⌖ Align baseline');
      btnAlign.classList.toggle('active', Boolean(l3.alignBaseline));
      btnAlign.setAttribute('aria-pressed', l3.alignBaseline ? 'true' : 'false');
      btnAlign.setAttribute(
        'title',
        tr(
          'Odštej mediano izhodišča ([D] Dih ali mediana seje) za neposredno Δ primerjavo stanj',
          'Subtract baseline median ([D] Breath or session median) for direct Δ state comparison'
        )
      );
    }

    var btnAuto = document.getElementById('btnWeb3dAutoRot');
    if (btnAuto) {
      btnAuto.classList.toggle('active', Boolean(l3.autoRot));
      btnAuto.setAttribute('aria-pressed', l3.autoRot ? 'true' : 'false');
      btnAuto.setAttribute('title', tr('Samodejno vrtenje 3D pogleda', 'Auto-rotate 3D camera'));
    }

    var btnReset = document.getElementById('btnWeb3dResetCam');
    if (btnReset) {
      btnReset.setAttribute('title', tr('Ponastavi 3D kot kamere', 'Reset 3D camera angle'));
    }

    var btnFs = document.getElementById('btnWeb3dFs');
    if (btnFs) {
      var fsNow = isCardFullscreen(cardEl, l3);
      btnFs.textContent = fsNow
        ? tr('✕ Zapri 3D', '✕ Exit 3D')
        : tr('⛶ Celoten 3D', '⛶ Full 3D');
      btnFs.classList.toggle('active', fsNow);
    }

    var markBtns = cardEl.querySelectorAll('[data-3d-mark]');
    var actCode = String(l3.activeMark || 'N').toUpperCase();
    for (var m = 0; m < markBtns.length; m++) {
      var mBtn = markBtns[m];
      var code = mBtn.getAttribute('data-3d-mark');
      var stMeta = LIVE3D_STATES[code];
      if (stMeta) {
        if (code === 'M' && isMarkerState(actCode) && actCode !== 'M') {
          mBtn.textContent = '[' + actCode + '] ' + tr('Oznaka', 'Marker');
        } else {
          mBtn.textContent = tr(stMeta.sl, stMeta.en);
        }
      }
      var markActive = (code === 'M') ? isMarkerState(actCode) : (actCode === code);
      mBtn.classList.toggle('active', markActive);
      mBtn.setAttribute('aria-pressed', markActive ? 'true' : 'false');
    }

    var selX = document.getElementById('selWeb3dAxX');
    var selY = document.getElementById('selWeb3dAxY');
    var selZ = document.getElementById('selWeb3dAxZ');
    if (selX && selX.value !== l3.axX) selX.value = l3.axX;
    if (selY && selY.value !== l3.axY) selY.value = l3.axY;
    if (selZ && selZ.value !== l3.axZ) selZ.value = l3.axZ;

    syncTiltPillDom(l3);
  }

  function stopAutoRotate(state) {
    var l3 = ensureLive3dState(state);
    if (l3._rotTimer) {
      clearInterval(l3._rotTimer);
      l3._rotTimer = null;
    }
    l3.autoRot = false;
    var btnAuto = typeof document !== 'undefined' ? document.getElementById('btnWeb3dAutoRot') : null;
    if (btnAuto) {
      btnAuto.classList.remove('active');
      btnAuto.setAttribute('aria-pressed', 'false');
    }
  }

  function startAutoRotate(state) {
    var l3 = ensureLive3dState(state);
    stopAutoRotate(state);
    if (state && state.sleepRecording) return;
    l3.autoRot = true;
    syncToolbarDom(state);
    l3._rotTimer = setInterval(function () {
      if (!l3.autoRot || (state && state.sleepRecording)) {
        stopAutoRotate(state);
        return;
      }
      if (typeof document !== 'undefined' && document.hidden) {
        return;
      }
      var cam = l3.mode === 'waterfall' ? l3.camW : l3.camP;
      cam.azim = ((cam.azim + 0.55 + 180) % 360 + 360) % 360 - 180;
      render(state);
    }, 45);
  }

  function exitFullscreen3d(cardEl, l3, state) {
    if (!cardEl || !l3) return;
    var hadModal = l3.fsModal;
    l3.fsModal = false;
    cardEl.classList.remove('cfh3d-fs-modal');
    if (typeof document !== 'undefined') {
      var isNative = document.fullscreenElement === cardEl || document.webkitFullscreenElement === cardEl;
      if (isNative) {
        var exitFn = document.exitFullscreen || document.webkitExitFullscreen;
        if (typeof exitFn === 'function') {
          try {
            var p = exitFn.call(document);
            if (p && typeof p.catch === 'function') p.catch(function () {});
          } catch (_) {}
        }
      }
    }
    syncToolbarDom(state);
    if (hadModal && !(state && state.sleepRecording)) {
      render(state);
    }
  }

  function toggleFullscreen3d(cardEl, l3, state) {
    if (!cardEl || !l3) return;
    if (isCardFullscreen(cardEl, l3)) {
      exitFullscreen3d(cardEl, l3, state);
      return;
    }
    var reqFn = cardEl.requestFullscreen || cardEl.webkitRequestFullscreen;
    if (typeof reqFn === 'function') {
      try {
        var res = reqFn.call(cardEl);
        if (res && typeof res.then === 'function') {
          res.then(function () {
            syncToolbarDom(state);
            if (!(state && state.sleepRecording)) render(state);
          }).catch(function () {
            l3.fsModal = true;
            cardEl.classList.add('cfh3d-fs-modal');
            syncToolbarDom(state);
            if (!(state && state.sleepRecording)) render(state);
          });
          return;
        }
        syncToolbarDom(state);
        if (!(state && state.sleepRecording)) render(state);
        return;
      } catch (_) {}
    }
    l3.fsModal = true;
    cardEl.classList.add('cfh3d-fs-modal');
    syncToolbarDom(state);
    if (!(state && state.sleepRecording)) render(state);
  }

  // -------------------------------------------------------------------------
  // 3D Projection & Drawing Primitives (Pure Canvas 2D)
  // -------------------------------------------------------------------------
  function makeProjector(cssW, cssH, cam) {
    var az = ((Number(cam.azim) || -38) * Math.PI) / 180.0;
    var el = (clamp(Number(cam.elev) || 24, -82, 82) * Math.PI) / 180.0;
    var zoom = clamp(Number(cam.zoom) || 1.0, 0.55, 2.4);
    var cosA = Math.cos(az);
    var sinA = Math.sin(az);
    var cosE = Math.cos(el);
    var sinE = Math.sin(el);
    var baseScale = Math.min(cssW, cssH) * 0.255 * zoom;
    var cx = cssW * 0.50;
    var cy = cssH * 0.475;

    return function project(nx, ny, nz) {
      var rx = nx * cosA - ny * sinA;
      var ry = nx * sinA + ny * cosA;
      var sy = nz * cosE - ry * sinE;
      var depth = nz * sinE + ry * cosE;
      var persp = 4.25 / (4.25 - depth * 0.52);
      return {
        x: cx + rx * baseScale * persp,
        y: cy - sy * baseScale * persp,
        depth: depth,
        persp: persp,
        scale: baseScale * persp
      };
    };
  }

  function mapToCube(v, lo, hi) {
    var span = hi - lo;
    if (!Number.isFinite(span) || Math.abs(span) < 1e-9) return 0;
    var t = ((v - lo) / span) * 2.0 - 1.0;
    return clamp(t, -1.0, 1.0);
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function computePhaseScaling(allEpochs, l3) {
    var keys = [l3.axX, l3.axY, l3.axZ];
    var offsets = [0, 0, 0];
    var alignBadge = '';

    if (l3.alignBaseline) {
      var dPool = [];
      var dsaPool = [];
      for (var i = 0; i < allEpochs.length; i++) {
        var ep = allEpochs[i];
        var c = extractEpochStateCode(ep);
        if (c === 'D') dPool.push(ep);
        if (isDsaState(c)) dsaPool.push(ep);
      }
      var refPool;
      if (dPool.length >= 2) {
        refPool = dPool;
        alignBadge = 'Δ [D]';
      } else if (dsaPool.length >= 2) {
        refPool = dsaPool;
        alignBadge = 'Δ med';
      } else {
        refPool = allEpochs;
        alignBadge = 'Δ med';
      }

      for (var k = 0; k < 3; k++) {
        var arr = [];
        for (var r = 0; r < refPool.length; r++) {
          arr.push(getMetricVal(refPool[r], keys[k]));
        }
        offsets[k] = computeMedian(arr);
      }
    }

    var bounds = [];
    for (var axisIdx = 0; axisIdx < 3; axisIdx++) {
      var key = keys[axisIdx];
      var mSpec = LIVE3D_METRICS[key] || LIVE3D_METRICS.alphaPct;
      var defaultPair = l3.alignBaseline ? mSpec.delta : mSpec.bounds;

      if (!l3.stretch) {
        bounds.push([defaultPair[0], defaultPair[1]]);
      } else {
        var dsaVals = [];
        var visVals = [];
        for (var eIdx = 0; eIdx < allEpochs.length; eIdx++) {
          var item = allEpochs[eIdx];
          var st = extractEpochStateCode(item);
          if (l3.hideN && st === 'N') continue;
          if (l3.hideM && isMarkerState(st)) continue;
          var centered = getMetricVal(item, key) - offsets[axisIdx];
          visVals.push(centered);
          if (isDsaState(st)) {
            dsaVals.push(centered);
          }
        }
        var stretchPool = dsaVals.length >= 2 ? dsaVals : visVals;
        if (stretchPool.length < 2) {
          bounds.push([defaultPair[0], defaultPair[1]]);
        } else {
          var minV = stretchPool[0];
          var maxV = stretchPool[0];
          for (var sv = 1; sv < stretchPool.length; sv++) {
            if (stretchPool[sv] < minV) minV = stretchPool[sv];
            if (stretchPool[sv] > maxV) maxV = stretchPool[sv];
          }
          var minSpan = Math.max(1e-4, (defaultPair[1] - defaultPair[0]) * 0.10);
          var rawSpan = maxV - minV;
          if (rawSpan < minSpan) {
            var midV = 0.5 * (minV + maxV);
            bounds.push([midV - minSpan * 0.5, midV + minSpan * 0.5]);
          } else {
            var pad = rawSpan * 0.12;
            bounds.push([minV - pad, maxV + pad]);
          }
        }
      }
    }

    return {
      keys: keys,
      offsets: offsets,
      bounds: bounds,
      alignBadge: alignBadge
    };
  }

  function drawBackWallsAndCube(ctx, project, isOled, alignBaseline) {
    var scoredFaces = [];
    for (var i = 0; i < CUBE_FACES.length; i++) {
      var f = CUBE_FACES[i];
      var sumD = 0;
      var pts = [];
      for (var c = 0; c < 4; c++) {
        var p = project(f.corners[c][0], f.corners[c][1], f.corners[c][2]);
        pts.push(p);
        sumD += p.depth;
      }
      scoredFaces.push({ face: f, pts: pts, avgDepth: sumD * 0.25 });
    }
    scoredFaces.sort(function (a, b) { return a.avgDepth - b.avgDepth; });

    var backFaces = scoredFaces.slice(0, 3);
    var backSigns = [1, 1, -1];
    for (var bf = 0; bf < backFaces.length; bf++) {
      backSigns[backFaces[bf].face.axis] = backFaces[bf].face.sign;
    }

    // Fill 3 back walls + 4x4 internal grid
    for (var w = 0; w < backFaces.length; w++) {
      var wall = backFaces[w];
      ctx.beginPath();
      ctx.moveTo(wall.pts[0].x, wall.pts[0].y);
      ctx.lineTo(wall.pts[1].x, wall.pts[1].y);
      ctx.lineTo(wall.pts[2].x, wall.pts[2].y);
      ctx.lineTo(wall.pts[3].x, wall.pts[3].y);
      ctx.closePath();
      ctx.fillStyle = isOled ? 'rgba(9, 14, 22, 0.78)' : 'rgba(18, 26, 38, 0.64)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(52, 71, 96, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // 4x4 subdivision lines (t = -0.5, 0.0, +0.5)
      var fixedAxis = wall.face.axis;
      var fixedVal = wall.face.sign;
      var freeAxes = [];
      for (var ax = 0; ax < 3; ax++) {
        if (ax !== fixedAxis) freeAxes.push(ax);
      }

      for (var step = 1; step <= 3; step++) {
        var t = -1.0 + step * 0.5;
        var isZeroLine = alignBaseline && step === 2;
        ctx.strokeStyle = isZeroLine
          ? 'rgba(242, 193, 78, 0.34)'
          : 'rgba(43, 59, 80, 0.48)';
        ctx.lineWidth = isZeroLine ? 1.15 : 0.85;

        for (var fa = 0; fa < 2; fa++) {
          var varyAxis = freeAxes[fa];
          var holdAxis = freeAxes[1 - fa];
          var pA = [0, 0, 0];
          var pB = [0, 0, 0];
          pA[fixedAxis] = fixedVal;
          pB[fixedAxis] = fixedVal;
          pA[holdAxis] = t;
          pB[holdAxis] = t;
          pA[varyAxis] = -1;
          pB[varyAxis] = 1;
          var sA = project(pA[0], pA[1], pA[2]);
          var sB = project(pB[0], pB[1], pB[2]);
          ctx.beginPath();
          ctx.moveTo(sA.x, sA.y);
          ctx.lineTo(sB.x, sB.y);
          ctx.stroke();
        }
      }
    }

    return backSigns;
  }

  function drawFrontWireframeAndAxes(ctx, project, backSigns, scaling, l3) {
    ctx.strokeStyle = 'rgba(65, 86, 114, 0.36)';
    ctx.lineWidth = 0.9;
    for (var i = 0; i < CUBE_EDGES.length; i++) {
      var e = CUBE_EDGES[i];
      var p0 = project(e[0][0], e[0][1], e[0][2]);
      var p1 = project(e[1][0], e[1][1], e[1][2]);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }

    var bx = backSigns[0];
    var by = backSigns[1];
    var bz = backSigns[2];
    var center2d = project(0, 0, 0);

    var xEdge = [[-1, -by, bz], [1, -by, bz]];
    var yEdge = [[-bx, -1, bz], [-bx, 1, bz]];
    var zCandA = [[bx, -by, -1], [bx, -by, 1]];
    var zCandB = [[-bx, by, -1], [-bx, by, 1]];
    var zProjA = project(zCandA[0][0], zCandA[0][1], zCandA[0][2]);
    var zProjB = project(zCandB[0][0], zCandB[0][1], zCandB[0][2]);
    var zEdge = zProjA.x <= zProjB.x ? zCandA : zCandB;

    var axisDefs = [
      { idx: 0, prefix: 'X', color: '#35d0e6', edge: xEdge },
      { idx: 1, prefix: 'Y', color: '#a78bfa', edge: yEdge },
      { idx: 2, prefix: 'Z', color: '#3ddc97', edge: zEdge }
    ];

    for (var a = 0; a < axisDefs.length; a++) {
      var ad = axisDefs[a];
      var key = scaling.keys[ad.idx];
      var mSpec = LIVE3D_METRICS[key] || LIVE3D_METRICS.alphaPct;
      var lo = scaling.bounds[ad.idx][0];
      var hi = scaling.bounds[ad.idx][1];
      var s0 = project(ad.edge[0][0], ad.edge[0][1], ad.edge[0][2]);
      var s1 = project(ad.edge[1][0], ad.edge[1][1], ad.edge[1][2]);

      ctx.strokeStyle = ad.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s0.x, s0.y);
      ctx.lineTo(s1.x, s1.y);
      ctx.stroke();

      var midX = 0.5 * (s0.x + s1.x);
      var midY = 0.5 * (s0.y + s1.y);
      var dx = s1.x - s0.x;
      var dy = s1.y - s0.y;
      var len = Math.hypot(dx, dy) || 1;
      var nx = -dy / len;
      var ny = dx / len;
      if (nx * (midX - center2d.x) + ny * (midY - center2d.y) < 0) {
        nx = -nx;
        ny = -ny;
      }

      ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillStyle = '#9aa8ba';
      ctx.textBaseline = 'middle';
      var fracs = [0, 0.5, 1];
      for (var tf = 0; tf < fracs.length; tf++) {
        var f = fracs[tf];
        var tx = s0.x + dx * f;
        var ty = s0.y + dy * f;
        ctx.strokeStyle = ad.color;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + nx * 5, ty + ny * 5);
        ctx.stroke();

        var val = lo + (hi - lo) * f;
        var txt = formatAxisNumber(val, mSpec.decimals, l3.alignBaseline);
        var lx = tx + nx * 15;
        var ly = ty + ny * 13;
        ctx.textAlign = nx < -0.25 ? 'right' : (nx > 0.25 ? 'left' : 'center');
        ctx.fillText(txt, lx, ly);
      }

      var titleTxt = ad.prefix + ': ' + formatMetricLabel(key, l3.alignBaseline);
      var titleX = midX + nx * 32;
      var titleY = midY + ny * 27;
      ctx.font = '700 11px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillStyle = ad.color;
      ctx.textAlign = nx < -0.35 ? 'right' : (nx > 0.35 ? 'left' : 'center');
      ctx.fillText(titleTxt, titleX, titleY);
    }
  }

  function drawStateCentroidsAndEllipses(ctx, project, groupedPoints) {
    var codes = Object.keys(groupedPoints);
    for (var i = 0; i < codes.length; i++) {
      var code = codes[i];
      var pts = groupedPoints[code];
      if (!pts || pts.length < 3) continue;

      var meta = resolveStateMeta(code);
      var sumX = 0;
      var sumY = 0;
      var sumZ = 0;
      for (var j = 0; j < pts.length; j++) {
        sumX += pts[j].nx;
        sumY += pts[j].ny;
        sumZ += pts[j].nz;
      }
      var n = pts.length;
      var mx = sumX / n;
      var my = sumY / n;
      var mz = sumZ / n;

      var vx = 0;
      var vy = 0;
      var vz = 0;
      for (var k = 0; k < n; k++) {
        var dx = pts[k].nx - mx;
        var dy = pts[k].ny - my;
        var dz = pts[k].nz - mz;
        vx += dx * dx;
        vy += dy * dy;
        vz += dz * dz;
      }
      var sdx = clamp(Math.sqrt(vx / n) * 1.35, 0.05, 0.62);
      var sdy = clamp(Math.sqrt(vy / n) * 1.35, 0.05, 0.62);
      var sdz = clamp(Math.sqrt(vz / n) * 1.35, 0.05, 0.62);

      var cProj = project(mx, my, mz);
      var avgRadPx = clamp(((sdx + sdy + sdz) / 3.0) * cProj.scale, 10, 72);

      // Soft translucent 3D bubble
      var grad = ctx.createRadialGradient(cProj.x, cProj.y, 1, cProj.x, cProj.y, avgRadPx);
      grad.addColorStop(0, rgbaStr(meta.rgb, 0.24));
      grad.addColorStop(0.65, rgbaStr(meta.rgb, 0.09));
      grad.addColorStop(1, rgbaStr(meta.rgb, 0.0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cProj.x, cProj.y, avgRadPx, 0, Math.PI * 2);
      ctx.fill();

      // 3 orthogonal 3D covariance ellipses (XY, XZ, YZ planes)
      var planes = [
        function (ang) { return [mx + sdx * Math.cos(ang), my + sdy * Math.sin(ang), mz]; },
        function (ang) { return [mx + sdx * Math.cos(ang), my, mz + sdz * Math.sin(ang)]; },
        function (ang) { return [mx, my + sdy * Math.cos(ang), mz + sdz * Math.sin(ang)]; }
      ];

      ctx.strokeStyle = rgbaStr(meta.rgb, 0.46);
      ctx.lineWidth = 1.15;
      var steps = 28;
      for (var pl = 0; pl < 3; pl++) {
        ctx.beginPath();
        for (var st = 0; st <= steps; st++) {
          var theta = (st / steps) * Math.PI * 2;
          var p3 = planes[pl](theta);
          var sp = project(
            clamp(p3[0], -1, 1),
            clamp(p3[1], -1, 1),
            clamp(p3[2], -1, 1)
          );
          if (st === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        }
        ctx.stroke();
      }

      // Centroid anchor + tag pill
      ctx.fillStyle = meta.hex;
      ctx.beginPath();
      ctx.arc(cProj.x, cProj.y, 4.2, 0, Math.PI * 2);
      ctx.fill();

      var shortTag = '[' + meta.code + ']';
      ctx.font = '700 10.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      var tw = ctx.measureText(shortTag).width + 10;
      drawRoundedRect(ctx, cProj.x - tw * 0.5, cProj.y - 20, tw, 15, 4);
      ctx.fillStyle = 'rgba(8, 12, 18, 0.84)';
      ctx.fill();
      ctx.strokeStyle = rgbaStr(meta.rgb, 0.75);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = meta.hex;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(shortTag, cProj.x, cProj.y - 12.5);
    }
  }

  function drawPhaseSpace(ctx, cssW, cssH, state, l3, isOled) {
    var allEpochs = getEpochsFromState(state);
    var project = makeProjector(cssW, cssH, l3.camP);
    var scaling = computePhaseScaling(allEpochs, l3);
    var backSigns = drawBackWallsAndCube(ctx, project, isOled, l3.alignBaseline);

    l3.hits = [];
    var stateCounts = Object.create(null);
    var groupedPoints = Object.create(null);
    var visiblePts = [];

    var firstEp = allEpochs.length > 0 ? allEpochs[0] : null;
    var latestTimeSec = allEpochs.length > 0
      ? getEpochTimeSec(allEpochs[allEpochs.length - 1], allEpochs.length - 1, firstEp)
      : 0;
    var cutoffSec = l3.tailSec > 0 ? (latestTimeSec - l3.tailSec) : -Infinity;

    for (var i = 0; i < allEpochs.length; i++) {
      var ep = allEpochs[i];
      var code = extractEpochStateCode(ep);
      stateCounts[code] = (stateCounts[code] || 0) + 1;

      if (l3.hideN && code === 'N') continue;
      if (l3.hideM && isMarkerState(code)) continue;

      var rawX = getMetricVal(ep, scaling.keys[0]);
      var rawY = getMetricVal(ep, scaling.keys[1]);
      var rawZ = getMetricVal(ep, scaling.keys[2]);

      var valX = rawX - scaling.offsets[0];
      var valY = rawY - scaling.offsets[1];
      var valZ = rawZ - scaling.offsets[2];

      var nx = mapToCube(valX, scaling.bounds[0][0], scaling.bounds[0][1]);
      var ny = mapToCube(valY, scaling.bounds[1][0], scaling.bounds[1][1]);
      var nz = mapToCube(valZ, scaling.bounds[2][0], scaling.bounds[2][1]);

      var proj = project(nx, ny, nz);
      var tSec = getEpochTimeSec(ep, i, firstEp);
      var ptObj = {
        idx: i,
        epoch: ep,
        tSec: tSec,
        inTail: tSec >= cutoffSec,
        stateCode: code,
        nx: nx,
        ny: ny,
        nz: nz,
        px: proj.x,
        py: proj.y,
        depth: proj.depth,
        vals: [valX, valY, valZ],
        rawVals: [rawX, rawY, rawZ]
      };
      visiblePts.push(ptObj);
      if (!groupedPoints[code]) groupedPoints[code] = [];
      groupedPoints[code].push(ptObj);
    }

    // 1. 12% Session Memory points & trace (older than tailSec)
    var prevMem = null;
    for (var m = 0; m < visiblePts.length; m++) {
      var mp = visiblePts[m];
      if (mp.inTail) {
        prevMem = null;
        continue;
      }
      var mMeta = resolveStateMeta(mp.stateCode);
      if (prevMem) {
        ctx.strokeStyle = rgbaStr(mMeta.rgb, 0.10);
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(prevMem.px, prevMem.py);
        ctx.lineTo(mp.px, mp.py);
        ctx.stroke();
      }
      ctx.fillStyle = rgbaStr(mMeta.rgb, 0.12);
      ctx.beginPath();
      ctx.arc(mp.px, mp.py, 2.2, 0, Math.PI * 2);
      ctx.fill();
      l3.hits.push({
        px: mp.px,
        py: mp.py,
        r: 4,
        idx: mp.idx,
        tSec: mp.tSec,
        stateCode: mp.stateCode,
        vals: mp.vals,
        rawVals: mp.rawVals
      });
      prevMem = mp;
    }

    // 2. State Centroids, 3 Orthogonal Ellipses & Translucent Bubbles
    drawStateCentroidsAndEllipses(ctx, project, groupedPoints);

    // 3. Active Comet Tail Trajectory (90s default)
    var tailPts = [];
    for (var tp = 0; tp < visiblePts.length; tp++) {
      if (visiblePts[tp].inTail) tailPts.push(visiblePts[tp]);
    }

    var tailLen = tailPts.length;
    for (var cIdx = 0; cIdx < tailLen; cIdx++) {
      var cp = tailPts[cIdx];
      var cMeta = resolveStateMeta(cp.stateCode);
      var frac = tailLen > 1 ? (cIdx / (tailLen - 1)) : 1.0;

      if (cIdx > 0) {
        var prev = tailPts[cIdx - 1];
        ctx.strokeStyle = rgbaStr(cMeta.rgb, 0.18 + 0.72 * frac);
        ctx.lineWidth = 1.1 + 2.4 * frac;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(prev.px, prev.py);
        ctx.lineTo(cp.px, cp.py);
        ctx.stroke();
      }

      var dotR = 2.1 + 2.8 * frac;
      ctx.fillStyle = rgbaStr(cMeta.rgb, 0.28 + 0.68 * frac);
      ctx.beginPath();
      ctx.arc(cp.px, cp.py, dotR, 0, Math.PI * 2);
      ctx.fill();

      l3.hits.push({
        px: cp.px,
        py: cp.py,
        r: dotR + 2,
        idx: cp.idx,
        tSec: cp.tSec,
        stateCode: cp.stateCode,
        vals: cp.vals,
        rawVals: cp.rawVals
      });
    }

    // 4. Comet Head Multi-Layer Glow
    if (tailLen > 0) {
      var head = tailPts[tailLen - 1];
      var hMeta = resolveStateMeta(head.stateCode);
      var halo = ctx.createRadialGradient(head.px, head.py, 1, head.px, head.py, 18);
      halo.addColorStop(0, rgbaStr(hMeta.rgb, 0.85));
      halo.addColorStop(0.45, rgbaStr(hMeta.rgb, 0.30));
      halo.addColorStop(1, rgbaStr(hMeta.rgb, 0.0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(head.px, head.py, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(head.px, head.py, 4.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hMeta.hex;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    // 5. Front Wireframe & Outer Orthogonal Axis Titles
    drawFrontWireframeAndAxes(ctx, project, backSigns, scaling, l3);

    // 6. Top HUD Pill & Bottom Legend
    drawHudPill(ctx, cssW, l3, allEpochs.length, visiblePts.length, scaling.alignBadge);
    drawBottomStateLegend(ctx, cssW, cssH, stateCounts, l3);

    if (visiblePts.length === 0) {
      ctx.font = '600 12.5px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillStyle = '#8b98a9';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var emptyMsg = allEpochs.length === 0
        ? tr('Čakanje na EEG/fNIRS epohe...', 'Waiting for EEG/fNIRS epochs...')
        : tr(
          'Vse trenutne točke so filtrirane (izklopite »Skrij [N]« ali označite stanje [D]/[S]/[A]).',
          'All current epochs are filtered (toggle off "Hide [N]" or mark state [D]/[S]/[A]).'
        );
      ctx.fillText(emptyMsg, cssW * 0.5, cssH * 0.5);
    }

    if (l3.hoverTip) {
      drawHoverTooltip(ctx, cssW, cssH, l3.hoverTip, scaling, l3);
    }
  }

  // -------------------------------------------------------------------------
  // 5 · 3D Spectral Waterfall Landscape (1–36 Hz × Time × dB)
  // -------------------------------------------------------------------------
  function extractEpochSpectrum36(ep) {
    var direct = ep && (ep.psdDb || ep.spectrumDb || ep.bins1_36);
    if (Array.isArray(direct) && direct.length >= 36) {
      var out = new Array(36);
      for (var i = 0; i < 36; i++) {
        out[i] = clamp(Number(direct[i]) || 0, -20, 35);
      }
      return out;
    }

    // Reconstruct physiologically coherent 1..36 Hz dB profile from measured band % + 1/f slope
    var dPct = clamp(getMetricVal(ep, 'deltaPct') || 18, 1, 80);
    var tPct = clamp(getMetricVal(ep, 'thetaPct') || 14, 1, 70);
    var aPct = clamp(getMetricVal(ep, 'alphaPct') || 20, 1, 75);
    var bPct = clamp(getMetricVal(ep, 'betaPct') || 18, 1, 75);
    var beta1f = clamp(getMetricVal(ep, 'beta1f') || 1.05, -0.4, 2.4);

    var bins = new Array(36);
    for (var f = 1; f <= 36; f++) {
      var aperiodic = 19.0 - 8.2 * beta1f * Math.log10(f + 0.6);
      var gDelta = (dPct * 0.26) * Math.exp(-0.5 * Math.pow((f - 2.3) / 1.25, 2));
      var gTheta = (tPct * 0.24) * Math.exp(-0.5 * Math.pow((f - 6.0) / 1.55, 2));
      var gAlpha = (aPct * 0.34) * Math.exp(-0.5 * Math.pow((f - 10.2) / 1.65, 2));
      var gBeta = (bPct * 0.19) * Math.exp(-0.5 * Math.pow((f - 19.5) / 4.8, 2));
      var gGamma = 2.2 * Math.exp(-0.5 * Math.pow((f - 32.5) / 3.5, 2));
      bins[f - 1] = clamp(aperiodic + gDelta + gTheta + gAlpha + gBeta + gGamma, -10, 32);
    }
    return bins;
  }

  function freqBandColor(freqHz, alpha) {
    var rgb;
    if (freqHz < 4) rgb = [129, 140, 248];       // Delta (1-4 Hz)
    else if (freqHz < 8) rgb = [56, 189, 248];   // Theta (4-8 Hz)
    else if (freqHz <= 13) rgb = [61, 220, 151]; // Alpha (8-13 Hz)
    else if (freqHz <= 30) rgb = [242, 193, 78]; // Beta (13-30 Hz)
    else rgb = [251, 146, 60];                   // Gamma (30-36 Hz)
    return rgbaStr(rgb, alpha);
  }

  function drawWaterfallSpectrum(ctx, cssW, cssH, state, l3, isOled) {
    l3.hits = [];
    var allEpochs = getEpochsFromState(state);
    var project = makeProjector(cssW, cssH, l3.camW);
    var dbLo = -8;
    var dbHi = 30;

    var floorCorners = [
      project(-1, -1, -1),
      project(1, -1, -1),
      project(1, 1, -1),
      project(-1, 1, -1)
    ];
    ctx.beginPath();
    ctx.moveTo(floorCorners[0].x, floorCorners[0].y);
    ctx.lineTo(floorCorners[1].x, floorCorners[1].y);
    ctx.lineTo(floorCorners[2].x, floorCorners[2].y);
    ctx.lineTo(floorCorners[3].x, floorCorners[3].y);
    ctx.closePath();
    ctx.fillStyle = isOled ? 'rgba(8, 13, 20, 0.82)' : 'rgba(16, 23, 34, 0.68)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(54, 73, 98, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    var freqMarks = [1, 4, 8, 13, 20, 30, 36];
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    for (var fm = 0; fm < freqMarks.length; fm++) {
      var hz = freqMarks[fm];
      var fx = ((hz - 1) / 35.0) * 2.0 - 1.0;
      var pBack = project(fx, 1, -1);
      var pFront = project(fx, -1, -1);
      ctx.strokeStyle = 'rgba(53, 74, 100, 0.44)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(pBack.x, pBack.y);
      ctx.lineTo(pFront.x, pFront.y);
      ctx.stroke();

      ctx.fillStyle = freqBandColor(hz, 0.95);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(hz + 'Hz', pFront.x, pFront.y + 6);
    }

    var firstEp = allEpochs.length > 0 ? allEpochs[0] : null;
    var latestSec = allEpochs.length > 0
      ? getEpochTimeSec(allEpochs[allEpochs.length - 1], allEpochs.length - 1, firstEp)
      : 0;
    var cutoff = l3.tailSec > 0 ? (latestSec - l3.tailSec) : -Infinity;

    var pool = [];
    for (var i = 0; i < allEpochs.length; i++) {
      var tSec = getEpochTimeSec(allEpochs[i], i, firstEp);
      if (tSec >= cutoff) {
        pool.push({ ep: allEpochs[i], tSec: tSec });
      }
    }

    var maxSlices = 34;
    var slices = [];
    if (pool.length <= maxSlices) {
      slices = pool;
    } else {
      for (var s = 0; s < maxSlices; s++) {
        var pickIdx = Math.round((s / (maxSlices - 1)) * (pool.length - 1));
        slices.push(pool[pickIdx]);
      }
    }

    var yPlusDepth = project(0, 1, 0).depth;
    var yMinusDepth = project(0, -1, 0).depth;
    var indices = [];
    for (var si = 0; si < slices.length; si++) indices.push(si);
    if (yPlusDepth > yMinusDepth) {
      indices.reverse();
    }

    for (var ord = 0; ord < indices.length; ord++) {
      var idx = indices[ord];
      var fracAge = slices.length > 1 ? (idx / (slices.length - 1)) : 1.0;
      var ny = 1.0 - fracAge * 2.0;
      var bins = extractEpochSpectrum36(slices[idx].ep);
      var ridgePts = [];

      for (var b = 0; b < 36; b++) {
        var nx = (b / 35.0) * 2.0 - 1.0;
        var nz = mapToCube(bins[b], dbLo, dbHi);
        ridgePts.push({ hz: b + 1, p: project(nx, ny, nz), base: project(nx, ny, -1) });
      }

      ctx.beginPath();
      ctx.moveTo(ridgePts[0].base.x, ridgePts[0].base.y);
      for (var r = 0; r < 36; r++) {
        ctx.lineTo(ridgePts[r].p.x, ridgePts[r].p.y);
      }
      ctx.lineTo(ridgePts[35].base.x, ridgePts[35].base.y);
      ctx.closePath();
      ctx.fillStyle = isOled ? 'rgba(3, 6, 10, 0.88)' : 'rgba(11, 16, 24, 0.84)';
      ctx.fill();

      var lineAlpha = 0.25 + 0.72 * fracAge;
      var lineW = idx === slices.length - 1 ? 2.3 : (0.95 + 0.9 * fracAge);
      for (var seg = 0; seg < 35; seg++) {
        ctx.strokeStyle = freqBandColor(ridgePts[seg].hz, lineAlpha);
        ctx.lineWidth = lineW;
        ctx.beginPath();
        ctx.moveTo(ridgePts[seg].p.x, ridgePts[seg].p.y);
        ctx.lineTo(ridgePts[seg + 1].p.x, ridgePts[seg + 1].p.y);
        ctx.stroke();
      }
    }

    var zBot = project(-1, 1, -1);
    var zTop = project(-1, 1, 1);
    ctx.strokeStyle = '#35d0e6';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(zBot.x, zBot.y);
    ctx.lineTo(zTop.x, zTop.y);
    ctx.stroke();
    ctx.fillStyle = '#35d0e6';
    ctx.font = '700 10.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(dbHi + ' dB', zTop.x - 7, zTop.y);
    ctx.fillText(dbLo + ' dB', zBot.x - 7, zBot.y);

    drawHudPill(ctx, cssW, l3, allEpochs.length, slices.length, '');
    drawWaterfallLegend(ctx, cssW, cssH);

    if (slices.length === 0) {
      ctx.font = '600 12.5px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillStyle = '#8b98a9';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        tr('Čakanje na spektralne epohe (1–36 Hz)...', 'Waiting for spectral epochs (1–36 Hz)...'),
        cssW * 0.5,
        cssH * 0.5
      );
    }
  }

  function drawHudPill(ctx, cssW, l3, totalCount, shownCount, alignBadge) {
    var modeTxt;
    if (l3.mode === 'waterfall') {
      modeTxt = tr('5 · 3D Spekter (1–36 Hz)', '5 · 3D Spectrum (1–36 Hz)');
    } else if (l3.presetIdx >= 0 && LIVE3D_PRESETS[l3.presetIdx]) {
      modeTxt = LIVE3D_PRESETS[l3.presetIdx].label;
    } else {
      modeTxt = tr('3D Fazni prostor', '3D Phase Space');
    }

    var tailTxt = l3.tailSec > 0
      ? (l3.tailSec === 180 ? '3m' : (l3.tailSec + 's'))
      : tr('Cela', 'All');

    var actMeta = resolveStateMeta(l3.activeMark);
    var parts = [
      modeTxt,
      'n=' + shownCount + '/' + totalCount,
      tr('sled ', 'tail ') + tailTxt,
      tr(actMeta.sl, actMeta.en)
    ];
    if (l3.mode === 'phase' && l3.alignBaseline && alignBadge) {
      parts.push(alignBadge);
    }
    if (l3.mode === 'phase' && l3.stretch) {
      parts.push('AUTO');
    }

    var text = parts.join('  ·  ');
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    var w = Math.min(cssW - 20, ctx.measureText(text).width + 22);
    var x = 10;
    var y = 10;

    drawRoundedRect(ctx, x, y, w, 24, 12);
    ctx.fillStyle = 'rgba(10, 15, 22, 0.84)';
    ctx.fill();
    ctx.strokeStyle = (l3.mode === 'phase' && l3.alignBaseline)
      ? 'rgba(242, 193, 78, 0.72)'
      : 'rgba(53, 208, 230, 0.38)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = (l3.mode === 'phase' && l3.alignBaseline) ? '#f2c14e' : '#e6edf3';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 11, y + 12.5, w - 20);
  }

  function drawBottomStateLegend(ctx, cssW, cssH, stateCounts, l3) {
    var baseOrder = ['D', 'S', 'A', 'M', 'N'];
    var items = [];
    for (var i = 0; i < baseOrder.length; i++) {
      var code = baseOrder[i];
      var cnt = stateCounts[code] || 0;
      if (code === 'M') {
        var keys = Object.keys(stateCounts);
        for (var k = 0; k < keys.length; k++) {
          if (/^M\d+$/.test(keys[k])) {
            cnt += stateCounts[keys[k]];
          }
        }
      }
      var meta = LIVE3D_STATES[code];
      var muted = (code === 'N' && l3.hideN) || (code === 'M' && l3.hideM);
      items.push({
        label: tr(meta.sl, meta.en) + ' (' + cnt + ')',
        hex: meta.hex,
        muted: muted
      });
    }

    ctx.font = '600 10.5px system-ui, -apple-system, "Segoe UI", sans-serif';
    var x = 12;
    var y = cssH - 14;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    for (var j = 0; j < items.length; j++) {
      var it = items[j];
      var tw = ctx.measureText(it.label).width;
      if (x + tw + 18 > cssW - 10) break;

      ctx.globalAlpha = it.muted ? 0.38 : 0.95;
      ctx.fillStyle = it.hex;
      ctx.beginPath();
      ctx.arc(x + 4, y, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#c9d4e2';
      ctx.fillText(it.label, x + 12, y);
      x += tw + 24;
    }
    ctx.globalAlpha = 1.0;
  }

  function drawWaterfallLegend(ctx, cssW, cssH) {
    var bands = [
      { txt: 'δ 1–4 Hz', hex: '#818cf8' },
      { txt: 'θ 4–8 Hz', hex: '#38bdf8' },
      { txt: 'α 8–13 Hz', hex: '#3ddc97' },
      { txt: 'β 13–30 Hz', hex: '#f2c14e' },
      { txt: 'γ 30–36 Hz', hex: '#fb923c' }
    ];
    ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    var x = 12;
    var y = cssH - 14;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (var i = 0; i < bands.length; i++) {
      var b = bands[i];
      var tw = ctx.measureText(b.txt).width;
      if (x + tw + 18 > cssW - 10) break;
      ctx.fillStyle = b.hex;
      ctx.beginPath();
      ctx.arc(x + 4, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c9d4e2';
      ctx.fillText(b.txt, x + 12, y);
      x += tw + 22;
    }
  }

  function drawHoverTooltip(ctx, cssW, cssH, hit, scaling, l3) {
    var meta = resolveStateMeta(hit.stateCode);
    var header = '#' + (hit.idx + 1) + ' · t=' + hit.tSec.toFixed(1) + 's · ' + tr(meta.sl, meta.en);
    var lines = [header];
    var prefixes = ['X', 'Y', 'Z'];

    for (var k = 0; k < 3; k++) {
      var key = scaling.keys[k];
      var mSpec = LIVE3D_METRICS[key] || LIVE3D_METRICS.alphaPct;
      var valStr = formatAxisNumber(hit.vals[k], mSpec.decimals, l3.alignBaseline);
      var unitSuffix = mSpec.unit ? (' ' + mSpec.unit) : '';
      var line = prefixes[k] + ' ' + (l3.alignBaseline ? 'Δ' : '') + tr(mSpec.sl, mSpec.en) + ': ' + valStr + unitSuffix;
      if (l3.alignBaseline) {
        line += ' (raw ' + formatAxisNumber(hit.rawVals[k], mSpec.decimals, false) + ')';
      }
      lines.push(line);
    }

    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    var maxW = 0;
    for (var i = 0; i < lines.length; i++) {
      var lw = ctx.measureText(lines[i]).width;
      if (lw > maxW) maxW = lw;
    }
    var boxW = maxW + 18;
    var boxH = lines.length * 16 + 12;
    var bx = hit.px + 14;
    var by = hit.py - boxH - 10;
    if (bx + boxW > cssW - 8) bx = hit.px - boxW - 14;
    if (bx < 8) bx = 8;
    if (by < 38) by = hit.py + 14;
    if (by + boxH > cssH - 8) by = cssH - boxH - 8;

    drawRoundedRect(ctx, bx, by, boxW, boxH, 7);
    ctx.fillStyle = 'rgba(8, 12, 18, 0.94)';
    ctx.fill();
    ctx.strokeStyle = meta.hex;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (var j = 0; j < lines.length; j++) {
      ctx.fillStyle = j === 0 ? meta.hex : '#e6edf3';
      ctx.fillText(lines[j], bx + 9, by + 6 + j * 16);
    }
  }

  // -------------------------------------------------------------------------
  // Main Render Entry Point (0-Hz Sleep Guarded)
  // -------------------------------------------------------------------------
  function render(state) {
    if (state && state.sleepRecording) {
      state.sleepCanvasDrawsDuringSleep = (state.sleepCanvasDrawsDuringSleep || 0) + 1;
      return;
    }
    if (typeof document === 'undefined') return;

    var canvas = document.getElementById('cvLive3dMind');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var l3 = ensureLive3dState(state);

    var epochs = getEpochsFromState(state);
    if (state && Number.isFinite(Number(state.imuPitchDeg))) {
      l3.imuRawDeg = Number(state.imuPitchDeg);
      l3.headTiltDeg = l3.imuRawDeg - (Number(l3.imuRefDeg) || 0);
      syncTiltPillDom(l3);
    } else if (epochs.length > 0) {
      var lastEp = epochs[epochs.length - 1];
      var epPitch = Number(lastEp.imuPitchDeg !== undefined ? lastEp.imuPitchDeg : lastEp.headTiltDeg);
      if (Number.isFinite(epPitch)) {
        l3.imuRawDeg = epPitch;
        l3.headTiltDeg = l3.imuRawDeg - (Number(l3.imuRefDeg) || 0);
        syncTiltPillDom(l3);
      }
    }

    var rect = canvas.getBoundingClientRect();
    var cssW = Math.max(240, Math.round(rect.width || canvas.clientWidth || 720));
    var cssH = Math.max(220, Math.round(rect.height || canvas.clientHeight || 380));
    var dpr = clamp(global.devicePixelRatio || 1, 1, 2.5);
    var targetW = Math.round(cssW * dpr);
    var targetH = Math.round(cssH * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var isOled = document.documentElement && document.documentElement.dataset.theme === 'oled';
    ctx.fillStyle = isOled ? '#000000' : '#0d131b';
    ctx.fillRect(0, 0, cssW, cssH);

    if (isSyntheticOrigin(state)) {
      ctx.save();
      ctx.font = '800 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillStyle = 'rgba(242, 193, 78, 0.22)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(
        tr('SYNTH / SINTETIČNI TESTNI TOK', 'SYNTH / SYNTHETIC DEMO STREAM'),
        cssW - 12,
        14
      );
      ctx.restore();
    }

    if (l3.mode === 'waterfall') {
      drawWaterfallSpectrum(ctx, cssW, cssH, state, l3, isOled);
    } else {
      drawPhaseSpace(ctx, cssW, cssH, state, l3, isOled);
    }

    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Interactive Wiring (Presets, Align, Orbit, Wheel/Pinch, Tooltip, Fullscreen)
  // -------------------------------------------------------------------------
  function wireLive3d(state, callbacks) {
    if (typeof document === 'undefined') return;
    var l3 = ensureLive3dState(state);
    var cbs = callbacks || {};

    var cardEl = document.getElementById('sectionLive3dMind');
    if (!cardEl) {
      var mountEl = document.getElementById('cfhLive3DMount');
      if (mountEl && typeof DOMParser !== 'undefined') {
        var parser = new DOMParser();
        var doc = parser.parseFromString(buildLive3dCardHtml(), 'text/html');
        if (doc && doc.body && doc.body.firstElementChild) {
          while (mountEl.firstChild) {
            mountEl.removeChild(mountEl.firstChild);
          }
          mountEl.appendChild(doc.body.firstElementChild);
          cardEl = document.getElementById('sectionLive3dMind');
        }
      }
    }
    if (!cardEl) return;

    populateAxisSelectors(l3);
    syncToolbarDom(state);

    if (cardEl.dataset.wired3d === '1') {
      if (!(state && state.sleepRecording)) render(state);
      return;
    }
    cardEl.dataset.wired3d = '1';

    var presetBtns = cardEl.querySelectorAll('[data-3d-preset]');
    for (var i = 0; i < presetBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var idx = parseInt(btn.getAttribute('data-3d-preset'), 10);
          var preset = LIVE3D_PRESETS[idx];
          if (!preset) return;
          l3.mode = 'phase';
          l3.presetIdx = idx;
          l3.axX = preset.axes[0];
          l3.axY = preset.axes[1];
          l3.axZ = preset.axes[2];
          l3.hoverTip = null;
          syncToolbarDom(state);
          if (!(state && state.sleepRecording)) render(state);
        });
      })(presetBtns[i]);
    }

    var waterBtn = document.getElementById('btnWeb3dWater');
    if (waterBtn) {
      waterBtn.addEventListener('click', function () {
        l3.mode = l3.mode === 'waterfall' ? 'phase' : 'waterfall';
        l3.hoverTip = null;
        syncToolbarDom(state);
        if (!(state && state.sleepRecording)) render(state);
      });
    }

    var tailBtns = cardEl.querySelectorAll('[data-3d-tail]');
    for (var t = 0; t < tailBtns.length; t++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          l3.tailSec = parseInt(btn.getAttribute('data-3d-tail'), 10) || 0;
          syncToolbarDom(state);
          if (!(state && state.sleepRecording)) render(state);
        });
      })(tailBtns[t]);
    }

    var btnHideN = document.getElementById('btnWeb3dHideN');
    if (btnHideN) {
      btnHideN.addEventListener('click', function () {
        l3.hideN = !l3.hideN;
        l3.hoverTip = null;
        syncToolbarDom(state);
        if (!(state && state.sleepRecording)) render(state);
      });
    }

    var btnHideM = document.getElementById('btnWeb3dHideM');
    if (btnHideM) {
      btnHideM.addEventListener('click', function () {
        l3.hideM = !l3.hideM;
        l3.hoverTip = null;
        syncToolbarDom(state);
        if (!(state && state.sleepRecording)) render(state);
      });
    }

    var btnStretch = document.getElementById('btnWeb3dStretch');
    if (btnStretch) {
      btnStretch.addEventListener('click', function () {
        l3.stretch = !l3.stretch;
        syncToolbarDom(state);
        if (!(state && state.sleepRecording)) render(state);
      });
    }

    var btnAlign = document.getElementById('btnWeb3dAlign');
    if (btnAlign) {
      btnAlign.addEventListener('click', function () {
        l3.alignBaseline = !l3.alignBaseline;
        syncToolbarDom(state);
        if (!(state && state.sleepRecording)) render(state);
      });
    }

    var btnAuto = document.getElementById('btnWeb3dAutoRot');
    if (btnAuto) {
      btnAuto.addEventListener('click', function () {
        if (l3.autoRot) {
          stopAutoRotate(state);
          syncToolbarDom(state);
        } else {
          startAutoRotate(state);
        }
      });
    }

    var btnReset = document.getElementById('btnWeb3dResetCam');
    if (btnReset) {
      btnReset.addEventListener('click', function () {
        if (l3.mode === 'waterfall') {
          l3.camW = { azim: -52, elev: 30, zoom: 1.0 };
        } else {
          l3.camP = { azim: -38, elev: 24, zoom: 1.0 };
        }
        if (!(state && state.sleepRecording)) render(state);
      });
    }

    var btnFs = document.getElementById('btnWeb3dFs');
    if (btnFs) {
      btnFs.addEventListener('click', function () {
        toggleFullscreen3d(cardEl, l3, state);
      });
    }

    var btnTilt = document.getElementById('btnWeb3dTiltZero');
    if (btnTilt) {
      btnTilt.addEventListener('click', function () {
        l3.imuRefDeg = Number(l3.imuRawDeg) || 0;
        l3.headTiltDeg = 0;
        syncTiltPillDom(l3);
      });
    }

    var markBtns = cardEl.querySelectorAll('[data-3d-mark]');
    for (var m = 0; m < markBtns.length; m++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var code = btn.getAttribute('data-3d-mark') || 'N';
          var prevCount = l3.mEpisodeCount || 0;
          var nextMark = code;
          if (code === 'M') {
            l3.mEpisodeCount = prevCount + 1;
            nextMark = 'M' + l3.mEpisodeCount;
          }
          l3.activeMark = nextMark;

          if (typeof cbs.onRecordMarker === 'function') {
            cbs.onRecordMarker(code, nextMark);
          }
          syncToolbarDom(state);
          if (!(state && state.sleepRecording)) render(state);
        });
      })(markBtns[m]);
    }

    function wireAxisSelect(selId, axisProp) {
      var sel = document.getElementById(selId);
      if (!sel) return;
      sel.addEventListener('change', function () {
        if (LIVE3D_METRICS[sel.value]) {
          l3[axisProp] = sel.value;
          l3.mode = 'phase';
          l3.presetIdx = detectMatchingPreset(l3.axX, l3.axY, l3.axZ);
          l3.hoverTip = null;
          syncToolbarDom(state);
          if (!(state && state.sleepRecording)) render(state);
        }
      });
    }
    wireAxisSelect('selWeb3dAxX', 'axX');
    wireAxisSelect('selWeb3dAxY', 'axY');
    wireAxisSelect('selWeb3dAxZ', 'axZ');

    var canvas = document.getElementById('cvLive3dMind');
    if (canvas) {
      var activePointers = new Map();
      var dragOrigin = null;
      var pinchStartDist = 0;
      var pinchStartZoom = 1.0;

      canvas.addEventListener('pointerdown', function (ev) {
        activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        if (typeof canvas.setPointerCapture === 'function') {
          try { canvas.setPointerCapture(ev.pointerId); } catch (_) {}
        }
        var cam = l3.mode === 'waterfall' ? l3.camW : l3.camP;
        if (activePointers.size === 1) {
          dragOrigin = {
            x: ev.clientX,
            y: ev.clientY,
            azim: cam.azim,
            elev: cam.elev
          };
          l3.hoverTip = null;
        } else if (activePointers.size === 2) {
          var pts = Array.from(activePointers.values());
          pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
          pinchStartZoom = cam.zoom;
        }
      });

      canvas.addEventListener('pointermove', function (ev) {
        if (state && state.sleepRecording) return;
        var cam = l3.mode === 'waterfall' ? l3.camW : l3.camP;

        if (activePointers.has(ev.pointerId)) {
          activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
          if (activePointers.size === 2 && pinchStartDist > 0) {
            var pts = Array.from(activePointers.values());
            var dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
            cam.zoom = clamp(pinchStartZoom * (dist / pinchStartDist), 0.55, 2.4);
            render(state);
            return;
          }
          if (activePointers.size === 1 && dragOrigin) {
            var dx = ev.clientX - dragOrigin.x;
            var dy = ev.clientY - dragOrigin.y;
            cam.azim = ((dragOrigin.azim - dx * 0.48 + 180) % 360 + 360) % 360 - 180;
            cam.elev = clamp(dragOrigin.elev + dy * 0.36, -82, 82);
            render(state);
            return;
          }
        }

        if (l3.mode !== 'phase' || !l3.hits || l3.hits.length === 0) {
          if (l3.hoverTip) {
            l3.hoverTip = null;
            render(state);
          }
          return;
        }

        var rect = canvas.getBoundingClientRect();
        var mx = ev.clientX - rect.left;
        var my = ev.clientY - rect.top;
        var best = null;
        var bestD = Infinity;
        for (var h = l3.hits.length - 1; h >= 0; h--) {
          var cand = l3.hits[h];
          var d = Math.hypot(mx - cand.px, my - cand.py);
          if (d <= cand.r + 9 && d < bestD) {
            best = cand;
            bestD = d;
          }
        }
        var prevIdx = l3.hoverTip ? l3.hoverTip.idx : -1;
        var nextIdx = best ? best.idx : -1;
        if (prevIdx !== nextIdx) {
          l3.hoverTip = best;
          render(state);
        }
      });

      function endPointer(ev) {
        activePointers.delete(ev.pointerId);
        if (activePointers.size === 0) {
          dragOrigin = null;
          pinchStartDist = 0;
        }
      }
      canvas.addEventListener('pointerup', endPointer);
      canvas.addEventListener('pointercancel', endPointer);
      canvas.addEventListener('pointerleave', function (ev) {
        if (!activePointers.has(ev.pointerId) && l3.hoverTip) {
          l3.hoverTip = null;
          if (!(state && state.sleepRecording)) render(state);
        }
      });

      canvas.addEventListener('wheel', function (ev) {
        ev.preventDefault();
        if (state && state.sleepRecording) return;
        var cam = l3.mode === 'waterfall' ? l3.camW : l3.camP;
        var factor = ev.deltaY < 0 ? 1.08 : 0.925;
        cam.zoom = clamp(cam.zoom * factor, 0.55, 2.4);
        render(state);
      }, { passive: false });

      canvas.addEventListener('dblclick', function () {
        toggleFullscreen3d(cardEl, l3, state);
      });

      if (typeof ResizeObserver !== 'undefined') {
        if (l3._resizeObs) l3._resizeObs.disconnect();
        l3._resizeObs = new ResizeObserver(function () {
          if (state && state.sleepRecording) return;
          render(state);
        });
        l3._resizeObs.observe(canvas);
      }
    }

    if (l3._escHandler) {
      document.removeEventListener('keydown', l3._escHandler);
    }
    l3._escHandler = function (ev) {
      if (ev.key === 'Escape' && l3.fsModal) {
        exitFullscreen3d(cardEl, l3, state);
      }
    };
    document.addEventListener('keydown', l3._escHandler);

    if (l3._fsChangeHandler) {
      document.removeEventListener('fullscreenchange', l3._fsChangeHandler);
      document.removeEventListener('webkitfullscreenchange', l3._fsChangeHandler);
    }
    l3._fsChangeHandler = function () {
      syncToolbarDom(state);
      if (!(state && state.sleepRecording)) render(state);
    };
    document.addEventListener('fullscreenchange', l3._fsChangeHandler);
    document.addEventListener('webkitfullscreenchange', l3._fsChangeHandler);

    if (l3._i18nUnsub) {
      l3._i18nUnsub();
      l3._i18nUnsub = null;
    }
    if (global.CFHI18n && typeof global.CFHI18n.onChange === 'function') {
      l3._i18nUnsub = global.CFHI18n.onChange(function () {
        retranslate(state);
      });
    }

    if (!(state && state.sleepRecording)) {
      render(state);
    }
  }

  function retranslate(state) {
    var l3 = ensureLive3dState(state);
    populateAxisSelectors(l3);
    syncToolbarDom(state);
    if (!(state && state.sleepRecording)) {
      render(state);
    }
  }

  global.CFHLive3D = {
    LIVE3D_STATES: LIVE3D_STATES,
    M_PALETTE: M_PALETTE,
    LIVE3D_METRIC_ORDER: LIVE3D_METRIC_ORDER,
    LIVE3D_METRICS: LIVE3D_METRICS,
    DELTA_BOUNDS: DELTA_BOUNDS,
    LIVE3D_PRESETS: LIVE3D_PRESETS,
    resolveStateMeta: resolveStateMeta,
    isMarkerState: isMarkerState,
    createLive3dState: createLive3dState,
    buildLive3dCardHtml: buildLive3dCardHtml,
    wireLive3d: wireLive3d,
    render: render,
    retranslate: retranslate,
    stopAutoRotate: stopAutoRotate,
    updateImuTilt: updateImuTilt
  };
})(typeof window !== 'undefined' ? window : globalThis);
