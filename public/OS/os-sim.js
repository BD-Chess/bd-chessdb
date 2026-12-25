/* 8zOS (E4-Metal) Interactive VGA/Serial Console,
 * 0-Float Q16.16 Digital Claustrum + DCC Telemetry Visualizer,
 * Verbatim Historical S060 C++ Step-64 Core, and SL/EN + Theme Controller.
 * Zero external dependencies. 100% deterministic integer dynamics.
 */
(() => {
  'use strict';

  /* =========================================================================
   * 1. LANGUAGE (SL / EN) & THEME (DARK / LIGHT) CONTROLLER
   * ========================================================================= */
  const htmlEl = document.documentElement;
  const langBtn = document.getElementById('lang-toggle');
  const themeBtn = document.getElementById('theme-toggle');

  const UI_STR = {
    en: {
      pageTitle: '8zOS (E4-Metal) & Digital Claustrum — Interactive Simulator · BD × AI Lab',
      langBtn: 'SL',
      langAria: 'Switch language to Slovenian',
      themeDark: 'Light',
      themeLight: 'Dark',
      themeDarkAria: 'Switch to light theme',
      themeLightAria: 'Switch to dark theme',
      wbRun: 'Pause',
      wbPaused: 'Run',
      dccOn: 'DCC: ON',
      dccOff: 'DCC: OFF',
      stateHold: 'HOLD · CORRIDOR',
      stateAntiLock: 'ANTI-LOCK ↓K',
      stateRecouple: 'RE-COUPLE ↑K',
      stateBypass: 'BYPASSED (DCC OFF)',
      selfOk: '0-FLOAT Q16 · SELF-CHECK PASS',
      selfFail: '0-FLOAT Q16 · SELF-CHECK FAIL',
      s060Ok: 'SELF-CHECK · C++ STEP 64 MATCH',
      s060Fail: 'SELF-CHECK · FAILED',
      dispEnh: 'Display: enhanced',
      dispAuth: 'Display: authentic',
      autoOn: 'Auto colors: on',
      autoOff: 'Auto colors: off',
      s060Run: 'Pause',
      s060Paused: 'Run',
      cmpActivePrefix: 'ACTIVE ENGINE',
      cmpTwinPrefix: 'COUNTERFACTUAL TWIN (SAME SEED)',
      consolePlaceholder: 'Type command (help, stress high, dcc off, claustrum)...'
    },
    sl: {
      pageTitle: '8zOS (E4-Metal) & Digital Claustrum — Interaktivni simulator · BD × AI Lab',
      langBtn: 'EN',
      langAria: 'Preklopi jezik v angleščino',
      themeDark: 'Svetla',
      themeLight: 'Temna',
      themeDarkAria: 'Preklopi na svetlo temo',
      themeLightAria: 'Preklopi na temno temo',
      wbRun: 'Pavza',
      wbPaused: 'Zaženi',
      dccOn: 'DCC: VKLOPLJEN',
      dccOff: 'DCC: IZKLOPLJEN',
      stateHold: 'DRŽI · KORIDOR',
      stateAntiLock: 'PROTI ZAKLEPU ↓K',
      stateRecouple: 'PONOVNI SKLOP ↑K',
      stateBypass: 'OBVOD (DCC IZKLOPLJEN)',
      selfOk: '0-FLOAT Q16 · SAMOPREVERBA PASS',
      selfFail: '0-FLOAT Q16 · SAMOPREVERBA FAIL',
      s060Ok: 'SAMOPREVERBA · C++ KORAK 64 UJEMANJE',
      s060Fail: 'SAMOPREVERBA · NAPAKA',
      dispEnh: 'Prikaz: okrepljen',
      dispAuth: 'Prikaz: izvorni VGA',
      autoOn: 'Samodejne barve: da',
      autoOff: 'Samodejne barve: ne',
      s060Run: 'Pavza',
      s060Paused: 'Zaženi',
      cmpActivePrefix: 'AKTIVNI MOTOR',
      cmpTwinPrefix: 'PRIMERJALNI DVOJČEK (ISTO SEME)',
      consolePlaceholder: 'Vpiši ukaz (help, stress high, dcc off, claustrum)...'
    }
  };

  function detectInitialLang() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q === 'sl' || q === 'en') return q;
      const saved = localStorage.getItem('8z_os_lang');
      if (saved === 'sl' || saved === 'en') return saved;
    } catch (_) {}
    return 'en';
  }

  function detectInitialTheme() {
    try {
      const saved = localStorage.getItem('8z_os_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (_) {}
    return 'dark';
  }

  let currentLang = detectInitialLang();
  let currentTheme = detectInitialTheme();

  function tr(key) {
    return (UI_STR[currentLang] && UI_STR[currentLang][key]) || UI_STR.en[key] || key;
  }

  const langListeners = [];

  function applyLang(lang) {
    currentLang = lang === 'sl' ? 'sl' : 'en';
    htmlEl.lang = currentLang;
    document.title = tr('pageTitle');
    try {
      localStorage.setItem('8z_os_lang', currentLang);
    } catch (_) {}

    document.querySelectorAll('[data-lang]').forEach((el) => {
      el.hidden = el.getAttribute('data-lang') !== currentLang;
    });

    document.querySelectorAll('[data-en][data-sl]').forEach((el) => {
      const val = el.getAttribute(currentLang === 'sl' ? 'data-sl' : 'data-en');
      if (val !== null) el.textContent = val;
    });

    if (langBtn) {
      langBtn.textContent = tr('langBtn');
      langBtn.setAttribute('aria-label', tr('langAria'));
      langBtn.setAttribute('aria-pressed', String(currentLang === 'sl'));
    }
    const consoleInput = document.getElementById('wb-input');
    if (consoleInput) consoleInput.placeholder = tr('consolePlaceholder');

    applyThemeButtonLabel();
    langListeners.forEach((fn) => fn(currentLang));
  }

  function applyThemeButtonLabel() {
    if (!themeBtn) return;
    const isLight = currentTheme === 'light';
    themeBtn.textContent = isLight ? tr('themeLight') : tr('themeDark');
    themeBtn.setAttribute('aria-label', isLight ? tr('themeLightAria') : tr('themeDarkAria'));
    themeBtn.setAttribute('aria-pressed', String(isLight));
  }

  function applyTheme(theme) {
    currentTheme = theme === 'light' ? 'light' : 'dark';
    htmlEl.setAttribute('data-theme', currentTheme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', currentTheme === 'light' ? '#f5f7f6' : '#0b1014');
    try {
      localStorage.setItem('8z_os_theme', currentTheme);
    } catch (_) {}
    applyThemeButtonLabel();
  }

  if (langBtn) {
    langBtn.addEventListener('click', () => applyLang(currentLang === 'en' ? 'sl' : 'en'));
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', () => applyTheme(currentTheme === 'dark' ? 'light' : 'dark'));
  }

  applyTheme(currentTheme);
  applyLang(currentLang);

  /* =========================================================================
   * 2. PURE 0-FLOAT Q16.16 COUPLED-OSCILLATOR + DCC ENGINE
   * ========================================================================= */
  // Exact precomputed 256-entry quarter-wave sine table in Q14 (16384 = 1.0).
  // Zero floating-point math calls anywhere in the simulation step!
  const QTR_SIN_Q14 = new Int16Array([
    0,101,201,302,402,503,603,704,804,904,1005,1105,1205,1306,1406,1506,
    1606,1706,1806,1906,2006,2105,2205,2305,2404,2503,2603,2702,2801,2900,2999,3098,
    3196,3295,3393,3492,3590,3688,3786,3883,3981,4078,4176,4273,4370,4467,4563,4660,
    4756,4852,4948,5044,5139,5235,5330,5425,5520,5614,5708,5803,5897,5990,6084,6177,
    6270,6363,6455,6547,6639,6731,6823,6914,7005,7096,7186,7276,7366,7456,7545,7635,
    7723,7812,7900,7988,8076,8163,8250,8337,8423,8509,8595,8680,8765,8850,8935,9019,
    9102,9186,9269,9352,9434,9516,9598,9679,9760,9841,9921,10001,10080,10159,10238,10316,
    10394,10471,10549,10625,10702,10778,10853,10928,11003,11077,11151,11224,11297,11370,11442,11514,
    11585,11656,11727,11797,11866,11935,12004,12072,12140,12207,12274,12340,12406,12472,12537,12601,
    12665,12729,12792,12854,12916,12978,13039,13100,13160,13219,13279,13337,13395,13453,13510,13567,
    13623,13678,13733,13788,13842,13896,13949,14001,14053,14104,14155,14206,14256,14305,14354,14402,
    14449,14497,14543,14589,14635,14680,14724,14768,14811,14854,14896,14937,14978,15019,15059,15098,
    15137,15175,15213,15250,15286,15322,15357,15392,15426,15460,15493,15525,15557,15588,15619,15649,
    15679,15707,15736,15763,15791,15817,15843,15868,15893,15917,15941,15964,15986,16008,16029,16049,
    16069,16088,16107,16125,16143,16160,16176,16192,16207,16221,16235,16248,16261,16273,16284,16295,
    16305,16315,16324,16332,16340,16347,16353,16359,16364,16369,16373,16376,16379,16381,16383,16384
  ]);

  function sinQ14(angleU16) {
    const idx = (angleU16 & 0xFFFF) >>> 6;
    if (idx < 256) return QTR_SIN_Q14[idx];
    if (idx === 256) return 16384;
    if (idx < 512) return QTR_SIN_Q14[512 - idx];
    if (idx < 768) return -QTR_SIN_Q14[idx - 512];
    if (idx === 768) return -16384;
    return -QTR_SIN_Q14[1024 - idx];
  }

  function cosQ14(angleU16) {
    return sinQ14((angleU16 + 16384) & 0xFFFF);
  }

  function isqrtBigInt(n) {
    if (n <= 0n) return 0n;
    if (n < 4n) return 1n;
    let x = n;
    let y = (x + 1n) >> 1n;
    while (y < x) {
      x = y;
      y = (x + n / x) >> 1n;
    }
    return x;
  }

  function tdivInt(a, b) {
    if (b === 0) return 0;
    return Number(BigInt(a) / BigInt(b));
  }

  function lzc64(history) {
    let c = 1;
    let l = 1;
    let i = 0;
    let k = 1;
    let kMax = 1;
    for (;;) {
      if (i + k >= 64 || l + k >= 64) {
        c++;
        break;
      }
      if (history[i + k] === history[l + k]) {
        k++;
      } else {
        if (k > kMax) kMax = k;
        i++;
        if (i === l) {
          c++;
          l += kMax;
          if (l + 1 >= 64) break;
          i = 0;
          k = 1;
          kMax = 1;
        } else {
          k = 1;
        }
      }
    }
    return c;
  }

  const N_OSC = 12;
  const OMEGA_Q16 = new Int32Array([175, 205, 235, 265, 295, 325, 355, 385, 415, 445, 475, 505]);
  const DEFAULT_SEED = 0x8CE41337;
  const REF_FNV32_STEP64 = 0x2CFB45B0;
  const SCOPE_LEN = 240;

  const STRESS_TABLE = {
    low:  { entPeak: 35,  entTrough: 5, noiseAmp: 70,  freqComp: 5  },
    med:  { entPeak: 160, entTrough: 5, noiseAmp: 260, freqComp: 45 },
    high: { entPeak: 310, entTrough: 5, noiseAmp: 520, freqComp: 75 }
  };

  class ClaustrumQ16Engine {
    constructor(seed, stress, dccOn) {
      this.seed = (seed >>> 0) || DEFAULT_SEED;
      this.stress = STRESS_TABLE[stress] ? stress : 'med';
      this.dccOn = Boolean(dccOn);
      this.theta = new Uint16Array(N_OSC);
      this.hist = new Uint8Array(64);
      this.rTrace = new Uint16Array(SCOPE_LEN);
      this.kTrace = new Int32Array(SCOPE_LEN);
      this.swTrace = new Uint8Array(SCOPE_LEN); // 0=none, 1=anti-lock, 2=re-couple
      this.reset();
    }

    reset() {
      this.rng = this.seed >>> 0;
      for (let i = 0; i < N_OSC; i++) {
        this.theta[i] = ((i * 4200) + (this.nextU32() & 0x5FF)) & 0xFFFF;
      }
      this.phiExt = 16384;
      this.K = 26000;
      this.detuneQ8 = 0;
      this.hist.fill(0);
      this.hIdx = 0;
      this.lastLzc = 8;
      this.prevR = 550;
      this.rPermille = 550;
      this.meanCos = 0;
      this.meanSin = 0;
      this.stepNo = 0;
      this.lockTicks = 0;
      this.dissocTicks = 0;
      this.corridorTicks = 0;
      this.switches = 0;
      this.antiLockCount = 0;
      this.recoupleCount = 0;
      this.lastAction = this.dccOn ? 'HOLD' : 'BYPASS';
      this.rTrace.fill(550);
      this.kTrace.fill(26000);
      this.swTrace.fill(0);
      this.traceHead = 0;
      this.pulseFrames = 0;
      this.pulseKind = 0;
    }

    nextU32() {
      let x = this.rng >>> 0;
      x = (x ^ ((x << 13) >>> 0)) >>> 0;
      x = (x ^ (x >>> 17)) >>> 0;
      x = (x ^ ((x << 5) >>> 0)) >>> 0;
      this.rng = x;
      return x;
    }

    step() {
      const t = this.stepNo;
      const cfg = STRESS_TABLE[this.stress];
      const phaseCyc = t % 360;
      let entGain;
      let nAmp;
      let comp;
      if (phaseCyc < 220) {
        entGain = cfg.entPeak;
        nAmp = cfg.noiseAmp >> 2;
        comp = cfg.freqComp;
      } else {
        entGain = cfg.entTrough;
        nAmp = cfg.noiseAmp;
        comp = 0;
      }

      this.phiExt = (this.phiExt + 340) & 0xFFFF;

      let sumC = 0;
      let sumS = 0;
      for (let i = 0; i < N_OSC; i++) {
        sumC += cosQ14(this.theta[i]);
        sumS += sinQ14(this.theta[i]);
      }

      const magBig = isqrtBigInt(BigInt(sumC) * BigInt(sumC) + BigInt(sumS) * BigInt(sumS));
      const mag = Number(magBig);
      let R = Number((magBig * 1000n) / 196608n);
      if (R > 1000) R = 1000;
      this.rPermille = R;

      if (R >= 800) this.lockTicks++;
      else if (R <= 280) this.dissocTicks++;
      if (R >= 380 && R <= 760) this.corridorTicks++;

      const oi = t % N_OSC;
      const ci0 = cosQ14(this.theta[oi]);
      const si0 = sinQ14(this.theta[oi]);
      const denom = mag > 64 ? mag : 64;
      const dot = tdivInt(ci0 * sumC + si0 * sumS, denom);
      const cross = tdivInt(si0 * sumC - ci0 * sumS, denom);
      this.hist[this.hIdx] = (cross > 2400 || (dot < 9000 && (((this.theta[oi] >>> 12) & 1) === 1))) ? 1 : 0;
      this.hIdx = (this.hIdx + 1) & 63;
      if (this.hIdx === 0) {
        this.lastLzc = lzc64(this.hist);
      }

      const meanC = tdivInt(sumC, N_OSC);
      const meanS = tdivInt(sumS, N_OSC);
      this.meanCos = meanC;
      this.meanSin = meanS;

      let swEvent = 0;
      if ((t & 3) === 3) {
        const dR = R - this.prevR;
        this.prevR = R;
        if (this.dccOn) {
          const rPred = R + (dR << 1);
          if (rPred > 690) {
            const err = rPred - 620;
            this.K = Math.max(-65536, this.K - (1200 + err * 28));
            this.detuneQ8 = Math.min(220, this.detuneQ8 + 12);
            if (R > 770) {
              for (let i = 0; i < N_OSC; i++) {
                this.theta[i] = (this.theta[i] + (i - 5) * 90) & 0xFFFF;
              }
            }
            this.switches++;
            this.antiLockCount++;
            this.lastAction = 'ANTI_LOCK';
            swEvent = 1;
            this.pulseFrames = 14;
            this.pulseKind = 1;
          } else if (rPred < 450) {
            const err = 520 - rPred;
            this.K = Math.min(131072, this.K + (1400 + err * 34));
            this.detuneQ8 = Math.max(0, this.detuneQ8 - 14);
            this.switches++;
            this.recoupleCount++;
            this.lastAction = 'RECOUPLE';
            swEvent = 2;
            this.pulseFrames = 14;
            this.pulseKind = 2;
          } else {
            if (dR > 25) this.K = Math.max(-65536, this.K - dR * 30);
            else if (dR < -25) this.K = Math.min(131072, this.K + (-dR) * 30);
            if (this.detuneQ8 > 0) this.detuneQ8 = Math.max(0, this.detuneQ8 - 2);
            this.lastAction = 'HOLD';
          }
        } else {
          this.lastAction = 'BYPASS';
        }
      }

      const modSpan = nAmp * 2 + 1;
      for (let i = 0; i < N_OSC; i++) {
        const ci = cosQ14(this.theta[i]);
        const si = sinQ14(this.theta[i]);
        const mfQ14 = (ci * meanS - si * meanC) >> 14;
        const intPull = Number((BigInt(this.K) * BigInt(mfQ14)) >> 21n);
        const extPull = (entGain * sinQ14((this.phiExt - this.theta[i]) & 0xFFFF)) >> 14;
        const r = this.nextU32();
        const nVal = nAmp > 0 ? ((r % modSpan) - nAmp) : 0;
        let dOm = OMEGA_Q16[i] - 340;
        if (comp > 0) dOm = tdivInt(dOm * (100 - comp), 100);
        if (this.detuneQ8 > 0) dOm += ((OMEGA_Q16[i] - 340) * this.detuneQ8) >> 7;
        this.theta[i] = (this.theta[i] + 340 + dOm + intPull + extPull + nVal) & 0xFFFF;
      }

      this.rTrace[this.traceHead] = R;
      this.kTrace[this.traceHead] = this.K;
      this.swTrace[this.traceHead] = swEvent;
      this.traceHead = (this.traceHead + 1) % SCOPE_LEN;
      if (this.pulseFrames > 0) this.pulseFrames--;
      this.stepNo++;
    }

    stateHash32() {
      let h = 0x811c9dc5;
      const vals = [];
      for (let i = 0; i < N_OSC; i++) vals.push(this.theta[i]);
      vals.push(this.K >>> 0, this.detuneQ8 >>> 0, this.lastLzc >>> 0);
      for (let idx = 0; idx < vals.length; idx++) {
        const v = vals[idx] >>> 0;
        for (let sh = 0; sh < 32; sh += 8) {
          h = (h ^ ((v >>> sh) & 0xFF)) >>> 0;
          h = Math.imul(h, 0x01000193) >>> 0;
        }
      }
      return h >>> 0;
    }

    lockPctPermille() {
      if (this.stepNo === 0) return 0;
      return Math.trunc((this.lockTicks * 1000) / this.stepNo);
    }

    corridorPctPermille() {
      if (this.stepNo === 0) return 1000;
      return Math.trunc((this.corridorTicks * 1000) / this.stepNo);
    }
  }

  function runQ16SelfCheck() {
    const test = new ClaustrumQ16Engine(DEFAULT_SEED, 'med', true);
    for (let i = 0; i < 64; i++) test.step();
    return test.stateHash32() === REF_FNV32_STEP64;
  }

  function fmtPermillePct(pm) {
    const whole = Math.trunc(pm / 10);
    const frac = Math.abs(pm % 10);
    return whole + '.' + frac + '%';
  }

  function fmtPermilleUnit(pm) {
    return (pm / 1000).toFixed(3);
  }

  function fmtHex32(n) {
    return '0x' + (n >>> 0).toString(16).toUpperCase().padStart(8, '0');
  }

  /* =========================================================================
   * 3. INTERACTIVE WORKBENCH (CANVAS + TELEMETRY + VGA/SERIAL SHELL)
   * ========================================================================= */
  const wbCanvas = document.getElementById('workbench-canvas');
  const wbConsoleLog = document.getElementById('wb-console-log');
  const wbForm = document.getElementById('wb-console-form');
  const wbInput = document.getElementById('wb-input');

  if (wbCanvas && wbConsoleLog && wbForm && wbInput) {
    const wbCtx = wbCanvas.getContext('2d');
    const q16Ok = runQ16SelfCheck();

    let currentSeed = DEFAULT_SEED;
    let currentStress = 'med';
    let primaryDcc = true;

    let activeEng = new ClaustrumQ16Engine(currentSeed, currentStress, primaryDcc);
    let twinEng = new ClaustrumQ16Engine(currentSeed, currentStress, !primaryDcc);

    // Deterministic pre-warm of 240 integer steps so initial frame is rich and informative
    function warmBoth(steps) {
      for (let i = 0; i < steps; i++) {
        activeEng.step();
        twinEng.step();
      }
    }
    warmBoth(240);

    const wbEl = {
      selfBadge: document.getElementById('wb-self-badge'),
      modeBadge: document.getElementById('wb-mode-badge'),
      coherence: document.getElementById('wb-coherence'),
      coherenceSub: document.getElementById('wb-coherence-sub'),
      lockin: document.getElementById('wb-lockin'),
      lockinSub: document.getElementById('wb-lockin-sub'),
      corridor: document.getElementById('wb-corridor'),
      corridorSub: document.getElementById('wb-corridor-sub'),
      lzc: document.getElementById('wb-lzc'),
      lzcSub: document.getElementById('wb-lzc-sub'),
      coupling: document.getElementById('wb-coupling'),
      couplingSub: document.getElementById('wb-coupling-sub'),
      switches: document.getElementById('wb-switches'),
      switchesSub: document.getElementById('wb-switches-sub'),
      cmpActive: document.getElementById('wb-cmp-active'),
      cmpTwin: document.getElementById('wb-cmp-twin'),
      runBtn: document.getElementById('wb-run'),
      stepBtn: document.getElementById('wb-step'),
      resetBtn: document.getElementById('wb-reset'),
      dccBtn: document.getElementById('wb-dcc-toggle'),
      stressSel: document.getElementById('wb-stress-select'),
      seedSel: document.getElementById('wb-seed-select'),
      ariaLive: document.getElementById('wb-aria-live')
    };

    let wbRunning = q16Ok && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let wbOnscreen = true;

    function actionLabel(code) {
      if (code === 'ANTI_LOCK') return tr('stateAntiLock');
      if (code === 'RECOUPLE') return tr('stateRecouple');
      if (code === 'BYPASS') return tr('stateBypass');
      return tr('stateHold');
    }

    function updateWorkbenchHud() {
      if (wbEl.selfBadge) {
        wbEl.selfBadge.textContent = q16Ok ? tr('selfOk') : tr('selfFail');
        wbEl.selfBadge.className = 'wb-badge' + (q16Ok ? '' : ' off');
      }
      if (wbEl.modeBadge) {
        const modeTxt = (activeEng.dccOn ? 'DCC=ON' : 'DCC=OFF') + ' · STRESS=' + currentStress.toUpperCase();
        wbEl.modeBadge.textContent = modeTxt;
        wbEl.modeBadge.className = 'wb-badge ' + (activeEng.dccOn ? '' : 'off');
      }

      const rA = activeEng.rPermille;
      const rT = twinEng.rPermille;
      if (wbEl.coherence) {
        wbEl.coherence.textContent = fmtPermilleUnit(rA);
        wbEl.coherence.className = (rA >= 380 && rA <= 760) ? 'good' : (rA >= 800 ? 'bad' : 'warn');
      }
      if (wbEl.coherenceSub) {
        wbEl.coherenceSub.textContent = (twinEng.dccOn ? 'DCC ON ' : 'DCC OFF ') + fmtPermilleUnit(rT);
      }

      const lockA = activeEng.lockPctPermille();
      const lockT = twinEng.lockPctPermille();
      if (wbEl.lockin) {
        wbEl.lockin.textContent = fmtPermillePct(lockA);
        wbEl.lockin.className = lockA <= 100 ? 'good' : (lockA <= 350 ? 'warn' : 'bad');
      }
      if (wbEl.lockinSub) {
        wbEl.lockinSub.textContent = (twinEng.dccOn ? 'DCC ON ' : 'DCC OFF ') + fmtPermillePct(lockT);
      }

      const corrA = activeEng.corridorPctPermille();
      const corrT = twinEng.corridorPctPermille();
      if (wbEl.corridor) {
        wbEl.corridor.textContent = fmtPermillePct(corrA);
        wbEl.corridor.className = corrA >= 700 ? 'good' : (corrA >= 400 ? 'warn' : 'bad');
      }
      if (wbEl.corridorSub) {
        wbEl.corridorSub.textContent = (twinEng.dccOn ? 'DCC ON ' : 'DCC OFF ') + fmtPermillePct(corrT);
      }

      if (wbEl.lzc) {
        wbEl.lzc.textContent = activeEng.lastLzc + ' / 64b';
        wbEl.lzc.className = activeEng.lastLzc >= 6 ? 'good' : 'warn';
      }
      if (wbEl.lzcSub) {
        wbEl.lzcSub.textContent = 'twin ' + twinEng.lastLzc + ' · tick ' + activeEng.stepNo;
      }

      if (wbEl.coupling) {
        const kVal = (activeEng.K / 65536).toFixed(2);
        wbEl.coupling.textContent = (activeEng.K >= 0 ? '+' : '') + kVal;
        wbEl.coupling.className = activeEng.dccOn ? 'good' : 'warn';
      }
      if (wbEl.couplingSub) {
        wbEl.couplingSub.textContent = actionLabel(activeEng.lastAction);
      }

      if (wbEl.switches) {
        wbEl.switches.textContent = String(activeEng.switches);
        wbEl.switches.className = activeEng.dccOn ? 'good' : 'warn';
      }
      if (wbEl.switchesSub) {
        wbEl.switchesSub.textContent = fmtHex32(activeEng.stateHash32());
      }

      if (wbEl.dccBtn) {
        wbEl.dccBtn.textContent = activeEng.dccOn ? tr('dccOn') : tr('dccOff');
        wbEl.dccBtn.setAttribute('aria-pressed', String(activeEng.dccOn));
        wbEl.dccBtn.className = 'wb-btn ' + (activeEng.dccOn ? 'active' : 'danger');
      }
      if (wbEl.runBtn) {
        wbEl.runBtn.textContent = wbRunning ? tr('wbRun') : tr('wbPaused');
        wbEl.runBtn.setAttribute('aria-pressed', String(wbRunning));
      }
      if (wbEl.stressSel && wbEl.stressSel.value !== currentStress) {
        wbEl.stressSel.value = currentStress;
      }

      if (wbEl.cmpActive) {
        const tagA = activeEng.dccOn ? 'DCC ON' : 'DCC OFF';
        wbEl.cmpActive.innerHTML = '';
        const stA = document.createElement('strong');
        stA.textContent = tr('cmpActivePrefix') + ' [' + tagA + ']';
        wbEl.cmpActive.appendChild(stA);
        wbEl.cmpActive.appendChild(document.createTextNode(
          ' · R=' + fmtPermilleUnit(rA) +
          ' · lock=' + fmtPermillePct(lockA) +
          ' · corr=' + fmtPermillePct(corrA) +
          ' · sw=' + activeEng.switches
        ));
      }

      if (wbEl.cmpTwin) {
        const tagT = twinEng.dccOn ? 'DCC ON' : 'DCC OFF';
        wbEl.cmpTwin.innerHTML = '';
        const stT = document.createElement('strong');
        stT.textContent = tr('cmpTwinPrefix') + ' [' + tagT + ']';
        wbEl.cmpTwin.appendChild(stT);
        wbEl.cmpTwin.appendChild(document.createTextNode(
          ' · R=' + fmtPermilleUnit(rT) +
          ' · lock=' + fmtPermillePct(lockT) +
          ' · corr=' + fmtPermillePct(corrT) +
          ' · sw=' + twinEng.switches
        ));
      }
    }

    function drawWorkbenchCanvas() {
      const cw = wbCanvas.width;
      const ch = wbCanvas.height;
      wbCtx.fillStyle = '#04080b';
      wbCtx.fillRect(0, 0, cw, ch);

      // Subtle CRT grid
      wbCtx.strokeStyle = 'rgba(72, 118, 128, 0.14)';
      wbCtx.lineWidth = 1;
      for (let x = 0; x < cw; x += 32) {
        wbCtx.beginPath();
        wbCtx.moveTo(x + 0.5, 0);
        wbCtx.lineTo(x + 0.5, ch);
        wbCtx.stroke();
      }
      for (let y = 0; y < ch; y += 32) {
        wbCtx.beginPath();
        wbCtx.moveTo(0, y + 0.5);
        wbCtx.lineTo(cw, y + 0.5);
        wbCtx.stroke();
      }

      // Split layout: left = coupled oscillator ring, right = dual-trace oscilloscope
      const splitX = Math.floor(cw * 0.41);
      wbCtx.strokeStyle = '#1d323b';
      wbCtx.beginPath();
      wbCtx.moveTo(splitX + 0.5, 10);
      wbCtx.lineTo(splitX + 0.5, ch - 10);
      wbCtx.stroke();

      // --- LEFT: PHASE RING ---
      const cx = Math.floor(splitX * 0.5);
      const cy = Math.floor(ch * 0.53);
      const rad = Math.min(splitX * 0.37, ch * 0.35);

      // Adaptive corridor ring (0.38..0.76 of radius)
      wbCtx.beginPath();
      wbCtx.arc(cx, cy, rad * 0.76, 0, Math.PI * 2);
      wbCtx.fillStyle = 'rgba(126, 242, 186, 0.08)';
      wbCtx.fill();
      wbCtx.beginPath();
      wbCtx.arc(cx, cy, rad * 0.38, 0, Math.PI * 2);
      wbCtx.fillStyle = '#04080b';
      wbCtx.fill();

      // Corridor boundary circles
      wbCtx.setLineDash([4, 4]);
      wbCtx.strokeStyle = 'rgba(126, 242, 186, 0.35)';
      wbCtx.beginPath();
      wbCtx.arc(cx, cy, rad * 0.76, 0, Math.PI * 2);
      wbCtx.stroke();
      wbCtx.beginPath();
      wbCtx.arc(cx, cy, rad * 0.38, 0, Math.PI * 2);
      wbCtx.stroke();
      wbCtx.setLineDash([]);

      // Outer unit ring (lock-in danger perimeter)
      wbCtx.strokeStyle = activeEng.rPermille >= 800 ? 'rgba(255, 118, 134, 0.85)' : '#284550';
      wbCtx.lineWidth = activeEng.rPermille >= 800 ? 2.5 : 1.5;
      wbCtx.beginPath();
      wbCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      wbCtx.stroke();

      // DCC intervention pulse halo
      if (activeEng.pulseFrames > 0) {
        const alpha = (activeEng.pulseFrames / 14) * 0.48;
        wbCtx.strokeStyle = activeEng.pulseKind === 1
          ? 'rgba(255, 186, 115, ' + alpha.toFixed(2) + ')'
          : 'rgba(126, 227, 255, ' + alpha.toFixed(2) + ')';
        wbCtx.lineWidth = 4;
        wbCtx.beginPath();
        wbCtx.arc(cx, cy, rad + (15 - activeEng.pulseFrames) * 0.9, 0, Math.PI * 2);
        wbCtx.stroke();
      }

      // External stress entrainment marker on outer rim
      const extRad = (activeEng.phiExt / 65536) * Math.PI * 2;
      const ex = cx + Math.cos(extRad) * (rad + 10);
      const ey = cy + Math.sin(extRad) * (rad + 10);
      wbCtx.fillStyle = currentStress === 'high' ? '#ff6f82' : (currentStress === 'med' ? '#ffba73' : '#7ea3ab');
      wbCtx.beginPath();
      wbCtx.arc(ex, ey, 4.5, 0, Math.PI * 2);
      wbCtx.fill();

      // Twin coherence vector (dashed amber)
      const twinVecX = cx + (twinEng.meanCos / 16384) * rad;
      const twinVecY = cy + (twinEng.meanSin / 16384) * rad;
      wbCtx.strokeStyle = 'rgba(255, 186, 115, 0.55)';
      wbCtx.lineWidth = 1.6;
      wbCtx.setLineDash([4, 3]);
      wbCtx.beginPath();
      wbCtx.moveTo(cx, cy);
      wbCtx.lineTo(twinVecX, twinVecY);
      wbCtx.stroke();
      wbCtx.setLineDash([]);

      // Active coherence vector R (solid bright)
      const actVecX = cx + (activeEng.meanCos / 16384) * rad;
      const actVecY = cy + (activeEng.meanSin / 16384) * rad;
      const vecColor = (activeEng.rPermille >= 380 && activeEng.rPermille <= 760)
        ? '#7ef2ba'
        : (activeEng.rPermille >= 800 ? '#ff7c8d' : '#ffba73');
      wbCtx.strokeStyle = vecColor;
      wbCtx.lineWidth = 2.8;
      wbCtx.beginPath();
      wbCtx.moveTo(cx, cy);
      wbCtx.lineTo(actVecX, actVecY);
      wbCtx.stroke();
      wbCtx.fillStyle = vecColor;
      wbCtx.beginPath();
      wbCtx.arc(actVecX, actVecY, 5, 0, Math.PI * 2);
      wbCtx.fill();

      // 12 integer oscillators on the unit circle
      for (let i = 0; i < N_OSC; i++) {
        const ang = (activeEng.theta[i] / 65536) * Math.PI * 2;
        const ox = cx + Math.cos(ang) * rad;
        const oy = cy + Math.sin(ang) * rad;
        wbCtx.strokeStyle = 'rgba(126, 227, 255, 0.22)';
        wbCtx.lineWidth = 1;
        wbCtx.beginPath();
        wbCtx.moveTo(actVecX, actVecY);
        wbCtx.lineTo(ox, oy);
        wbCtx.stroke();

        wbCtx.fillStyle = activeEng.dccOn ? '#7ee3ff' : '#ff9da9';
        wbCtx.beginPath();
        wbCtx.arc(ox, oy, 4.8, 0, Math.PI * 2);
        wbCtx.fill();
      }

      // Ring header text
      wbCtx.fillStyle = '#c8f3e2';
      wbCtx.font = 'bold 11px ui-monospace, Consolas, monospace';
      wbCtx.fillText('CLAUSTRUM Q16 PHASE RING (N=12)', 14, 22);
      wbCtx.fillStyle = '#8aa8b0';
      wbCtx.font = '10.5px ui-monospace, Consolas, monospace';
      wbCtx.fillText('SEED ' + fmtHex32(currentSeed) + ' · R=' + fmtPermilleUnit(activeEng.rPermille), 14, ch - 12);

      // --- RIGHT: DUAL-TRACE TELEMETRY SCOPE ---
      const sx = splitX + 18;
      const sw = cw - sx - 16;
      const topY = 34;
      const scopeH = Math.floor(ch * 0.54);
      const botY = topY + scopeH;

      wbCtx.fillStyle = '#c8f3e2';
      wbCtx.font = 'bold 11px ui-monospace, Consolas, monospace';
      wbCtx.fillText('COHERENCE R(t) · ACTIVE vs COUNTERFACTUAL TWIN', sx, 22);

      // Lock-in danger band [0.80..1.00]
      const yLock = topY + scopeH * (1 - 0.80);
      wbCtx.fillStyle = 'rgba(255, 118, 134, 0.12)';
      wbCtx.fillRect(sx, topY, sw, yLock - topY);

      // Healthy adaptive corridor [0.38..0.76]
      const yCorrTop = topY + scopeH * (1 - 0.76);
      const yCorrBot = topY + scopeH * (1 - 0.38);
      wbCtx.fillStyle = 'rgba(126, 242, 186, 0.11)';
      wbCtx.fillRect(sx, yCorrTop, sw, yCorrBot - yCorrTop);

      // Scope border & horizontal guide labels
      wbCtx.strokeStyle = '#243c45';
      wbCtx.lineWidth = 1;
      wbCtx.strokeRect(sx, topY, sw, scopeH);

      wbCtx.fillStyle = '#ff8f9c';
      wbCtx.font = '9.5px ui-monospace, Consolas, monospace';
      wbCtx.fillText('LOCK-IN >=0.80', sx + 6, topY + 13);
      wbCtx.fillStyle = '#7ef2ba';
      wbCtx.fillText('CORRIDOR 0.38–0.76', sx + 6, yCorrTop + 13);

      // Plot counterfactual twin R(t) (dashed amber)
      wbCtx.strokeStyle = '#ffba73';
      wbCtx.lineWidth = 1.6;
      wbCtx.setLineDash([5, 4]);
      wbCtx.beginPath();
      for (let i = 0; i < SCOPE_LEN; i++) {
        const idx = (twinEng.traceHead + i) % SCOPE_LEN;
        const px = sx + (i / (SCOPE_LEN - 1)) * sw;
        const py = botY - (twinEng.rTrace[idx] / 1000) * scopeH;
        if (i === 0) wbCtx.moveTo(px, py);
        else wbCtx.lineTo(px, py);
      }
      wbCtx.stroke();
      wbCtx.setLineDash([]);

      // Plot active engine R(t) (solid mint/cyan)
      wbCtx.strokeStyle = activeEng.dccOn ? '#7ef2ba' : '#ff7c8d';
      wbCtx.lineWidth = 2.2;
      wbCtx.beginPath();
      for (let i = 0; i < SCOPE_LEN; i++) {
        const idx = (activeEng.traceHead + i) % SCOPE_LEN;
        const px = sx + (i / (SCOPE_LEN - 1)) * sw;
        const py = botY - (activeEng.rTrace[idx] / 1000) * scopeH;
        if (i === 0) wbCtx.moveTo(px, py);
        else wbCtx.lineTo(px, py);
      }
      wbCtx.stroke();

      // --- BOTTOM STRIP: COUPLING K(t) & DCC SWITCH MARKERS ---
      const kTop = botY + 26;
      const kH = ch - kTop - 22;
      wbCtx.fillStyle = '#8aa8b0';
      wbCtx.font = '10px ui-monospace, Consolas, monospace';
      wbCtx.fillText('DCC COUPLING K(t) [-1.0..+2.0] & INTERVENTION TICKS', sx, kTop - 7);

      wbCtx.strokeStyle = '#243c45';
      wbCtx.strokeRect(sx, kTop, sw, kH);

      // Zero line inside K strip (K range: -65536..+131072 => span 196608)
      const kZeroY = kTop + kH * (131072 / 196608);
      wbCtx.strokeStyle = 'rgba(138, 168, 176, 0.32)';
      wbCtx.beginPath();
      wbCtx.moveTo(sx, kZeroY);
      wbCtx.lineTo(sx + sw, kZeroY);
      wbCtx.stroke();

      // DCC intervention vertical ticks
      for (let i = 0; i < SCOPE_LEN; i++) {
        const idx = (activeEng.traceHead + i) % SCOPE_LEN;
        const swEv = activeEng.swTrace[idx];
        if (swEv !== 0) {
          const px = sx + (i / (SCOPE_LEN - 1)) * sw;
          wbCtx.strokeStyle = swEv === 1 ? 'rgba(255, 186, 115, 0.72)' : 'rgba(126, 227, 255, 0.72)';
          wbCtx.lineWidth = 1.4;
          wbCtx.beginPath();
          wbCtx.moveTo(px, kTop + 1);
          wbCtx.lineTo(px, kTop + kH - 1);
          wbCtx.stroke();
        }
      }

      // Coupling K(t) curve
      wbCtx.strokeStyle = '#7ee3ff';
      wbCtx.lineWidth = 1.8;
      wbCtx.beginPath();
      for (let i = 0; i < SCOPE_LEN; i++) {
        const idx = (activeEng.traceHead + i) % SCOPE_LEN;
        const norm = (activeEng.kTrace[idx] + 65536) / 196608;
        const px = sx + (i / (SCOPE_LEN - 1)) * sw;
        const py = kTop + kH * (1 - Math.max(0, Math.min(1, norm)));
        if (i === 0) wbCtx.moveTo(px, py);
        else wbCtx.lineTo(px, py);
      }
      wbCtx.stroke();

      // Legend footer
      wbCtx.fillStyle = activeEng.dccOn ? '#7ef2ba' : '#ff7c8d';
      wbCtx.fillText('— Active (' + (activeEng.dccOn ? 'DCC ON' : 'DCC OFF') + ')', sx, ch - 7);
      wbCtx.fillStyle = '#ffba73';
      wbCtx.fillText('--- Twin (' + (twinEng.dccOn ? 'DCC ON' : 'DCC OFF') + ')', sx + 148, ch - 7);
    }

    // Console helpers (strictly DOM textContent — zero unsafe HTML injection)
    function appendLine(text, cls) {
      const div = document.createElement('div');
      div.className = 'term-line' + (cls ? ' ' + cls : '');
      div.textContent = text;
      wbConsoleLog.appendChild(div);
      while (wbConsoleLog.childNodes.length > 220) {
        wbConsoleLog.removeChild(wbConsoleLog.firstChild);
      }
      wbConsoleLog.scrollTop = wbConsoleLog.scrollHeight;
    }

    function appendStoryLink(num, title, desc) {
      const div = document.createElement('div');
      div.className = 'term-line ok';
      div.appendChild(document.createTextNode('[Story ' + num + '] ' + title + ' — ' + desc + ' '));
      const a = document.createElement('a');
      a.href = 'BD_8Z_OS_Story' + num + '.html';
      a.textContent = 'Open BD_8Z_OS_Story' + num + '.html ↗';
      div.appendChild(a);
      wbConsoleLog.appendChild(div);
      wbConsoleLog.scrollTop = wbConsoleLog.scrollHeight;
    }

    const STORY_CATALOG = [
      { n: 1, title: 'Edition 1 · First Self-Contained Archive', desc: 'Original Dec 2025 10-chapter sprint log with inline data-URI screenshots (533 KB).' },
      { n: 2, title: 'Edition 2 · Lightbox & Multilingual Summaries', desc: 'Added full-screen image inspection and expanded SL/IT/DE/FR narrative (581 KB).' },
      { n: 3, title: 'Edition 3 · External PNG Asset Split', desc: 'Migrated inline PNGs to external 8Z OS *.PNG assets for fast loading (108 KB).' },
      { n: 4, title: 'Edition 4 · Narrative & Co-Creation Polish', desc: 'Refined human-AI dialogue chronology across Gemini, Claude, ChatGPT, and Grok.' },
      { n: 5, title: 'Edition 5 · Editorial Consensus Mirror', desc: 'Refined multilingual co-creation credits; mirrored in /BD/BD_8Z_OS_Story.html.' },
      { n: 6, title: 'Edition 6 · Embedded MP4 Demo Capture', desc: 'Added looping 8Z-OS_demo1.mp4 capture; baseline for preserved index-O.html.' }
    ];

    function printBootBanner() {
      appendLine('[BOOT] 0x7C00 MBR 512B -> BIOS INT 13h -> kernel @ 0x1000 -> VGA Mode 13h', 'boot');
      appendLine('[GDT ] CLI | lgdt [gdt_desc] | CR0.PE=1 | jmp dword 0x08:0x1000', 'boot');
      appendLine('[KERN] 8zOS v0.07-sim (E4-Metal Pedagogical Shell · i686 model in browser)', 'ok');
      appendLine('[IO  ] VGA 320x200x8 @ 0xA0000 | Serial COM1 0x3F8 115200 8N1 | IRQ1 KBD', 'muted');
      appendLine('[CLST] Q16.16 0-Float self-check: ' + (q16Ok ? 'PASS (' + fmtHex32(REF_FNV32_STEP64) + ')' : 'FAIL') + ' | seed=' + fmtHex32(currentSeed) + ' | DCC=ON | stress=med', q16Ok ? 'ok' : 'err');
      appendLine('[NOTE] Browser pedagogical simulator (AC0). Real VM/UEFI evidence below. Type "help".', 'warn');
    }

    function announceAria(msg) {
      if (wbEl.ariaLive) wbEl.ariaLive.textContent = msg;
    }

    function syncEnginesToConfig(resetNow, burstSteps) {
      if (resetNow) {
        activeEng = new ClaustrumQ16Engine(currentSeed, currentStress, primaryDcc);
        twinEng = new ClaustrumQ16Engine(currentSeed, currentStress, !primaryDcc);
      } else {
        activeEng.stress = currentStress;
        twinEng.stress = currentStress;
        activeEng.dccOn = primaryDcc;
        twinEng.dccOn = !primaryDcc;
      }
      if (burstSteps > 0) warmBoth(burstSteps);
      updateWorkbenchHud();
      drawWorkbenchCanvas();
    }

    const cmdHistory = [];
    let historyPos = -1;
    const CMD_NAMES = ['help', 'uname', 'mem', 'claustrum', 'stress', 'dcc', 'sched', 'story', 'seed', 'reset', 'clear'];

    function runCommand(raw) {
      const cleaned = raw.trim();
      if (!cleaned) return;
      cmdHistory.push(cleaned);
      historyPos = cmdHistory.length;
      appendLine('8zOS:/# ' + cleaned, 'cmd');

      const parts = cleaned.split(/\s+/);
      const cmd = parts[0].toLowerCase();
      const arg = (parts[1] || '').toLowerCase();

      if (cmd === 'help' || cmd === '?') {
        appendLine('Available E4-Metal shell commands:', 'ok');
        appendLine('  help                  Show this command reference', 'muted');
        appendLine('  uname [-a]            Kernel & simulator boundary identity', 'muted');
        appendLine('  mem                   Physical/simulated x86 memory map', 'muted');
        appendLine('  claustrum             Live Q16.16 coherence, LZC-64 & DCC vs Twin telemetry', 'muted');
        appendLine('  stress [low|med|high] Set external entrainment/noise stress regime', 'muted');
        appendLine('  dcc [on|off]          Enable or bypass Dynamic Complexity Controller', 'muted');
        appendLine('  sched                 Inspect cooperative kernel tick scheduler', 'muted');
        appendLine('  story [1..6]          Inspect & open Story1..Story6 archive editions', 'muted');
        appendLine('  seed [hex]            Reset deterministic seed (e.g. seed 0x8CE41337)', 'muted');
        appendLine('  reset                 Reset active & twin engines to tick 0 + 240 warm-up', 'muted');
        appendLine('  clear                 Clear VGA/Serial console screen', 'muted');
        announceAria('Printed shell help.');
        return;
      }

      if (cmd === 'uname') {
        appendLine('8zOS E4-Metal 0.07-sim i686-freestanding Q16.16-0Float', 'ok');
        appendLine('Runtime: Browser Pedagogical Simulator (NOT bare-metal x86 / NOT Linux).', 'warn');
        appendLine('Historical artifact: 512B BIOS MBR + 32-bit C++/NASM VM & x64 UEFI Boot Services.', 'muted');
        announceAria('Displayed uname system identity.');
        return;
      }

      if (cmd === 'mem') {
        appendLine('8zOS 32-bit Protected Mode Memory Layout (pedagogical model):', 'ok');
        appendLine('  0x00000000 - 0x000004FF   1.2 KiB   Real-mode IVT / BIOS Data Area', 'muted');
        appendLine('  0x00001000 - 0x00007BFF  27.0 KiB   kernel_main (.text + .rodata + .bss)', 'muted');
        appendLine('  0x00007C00 - 0x00007DFF   512 B     MBR Boot Sector (0xAA55 signature)', 'muted');
        appendLine('  0x000A0000 - 0x000AF9FF  64.0 KiB   VGA Mode 13h 320x200x8 framebuffer', 'muted');
        appendLine('  0x00100000 - 0x00100FFF   4.0 KiB   Claustrum Q16.16 oscillator bank (N=12)', 'muted');
        appendLine('  0x00101000 - 0x0010103F    64 B     LZC-64 binary observer ring buffer', 'muted');
        appendLine('  Live state: tick=' + activeEng.stepNo + ' | hash=' + fmtHex32(activeEng.stateHash32()) + ' | heap_allocs=0 (static)', 'boot');
        announceAria('Displayed memory map.');
        return;
      }

      if (cmd === 'claustrum') {
        warmBoth(32);
        updateWorkbenchHud();
        drawWorkbenchCanvas();
        appendLine('=== Digital Claustrum Q16.16 Telemetry (0-Float, AC0) ===', 'ok');
        appendLine('  Seed / Tick   : ' + fmtHex32(currentSeed) + ' / step ' + activeEng.stepNo + ' | stress=' + currentStress.toUpperCase(), 'muted');
        appendLine('  Active Mode   : ' + (activeEng.dccOn ? 'DCC ON' : 'DCC OFF') + ' | state=' + activeEng.lastAction + ' | K=' + (activeEng.K / 65536).toFixed(2), 'boot');
        appendLine('  Coherence R   : active=' + fmtPermilleUnit(activeEng.rPermille) + ' vs twin=' + fmtPermilleUnit(twinEng.rPermille) + ' (corridor 0.380..0.760)', 'ok');
        appendLine('  Lock-in >=0.80: active=' + fmtPermillePct(activeEng.lockPctPermille()) + ' vs twin=' + fmtPermillePct(twinEng.lockPctPermille()), activeEng.lockPctPermille() > 250 ? 'err' : 'ok');
        appendLine('  Corridor Keep : active=' + fmtPermillePct(activeEng.corridorPctPermille()) + ' vs twin=' + fmtPermillePct(twinEng.corridorPctPermille()), 'ok');
        appendLine('  LZC-64 / Sw   : LZC=' + activeEng.lastLzc + ' (twin ' + twinEng.lastLzc + ') | switches=' + activeEng.switches + ' (anti-lock ' + activeEng.antiLockCount + ', re-couple ' + activeEng.recoupleCount + ')', 'muted');
        appendLine('  State Hash32  : ' + fmtHex32(activeEng.stateHash32()) + ' (deterministic)', 'muted');
        announceAria('Claustrum telemetry updated: coherence ' + fmtPermilleUnit(activeEng.rPermille));
        return;
      }

      if (cmd === 'stress') {
        if (!arg) {
          appendLine('Current stress=' + currentStress + '. Usage: stress low | stress med | stress high', 'warn');
          return;
        }
        if (!STRESS_TABLE[arg]) {
          appendLine('Invalid stress level "' + arg + '". Expected: low, med, or high.', 'err');
          return;
        }
        currentStress = arg;
        syncEnginesToConfig(true, 360);
        appendLine('[STRESS] Regime set to ' + currentStress.toUpperCase() + ' (deterministic 360-tick evaluation from ' + fmtHex32(currentSeed) + ')', 'warn');
        appendLine('  Active (' + (activeEng.dccOn ? 'DCC ON' : 'DCC OFF') + '): R=' + fmtPermilleUnit(activeEng.rPermille) + ' | lock-in=' + fmtPermillePct(activeEng.lockPctPermille()) + ' | corridor=' + fmtPermillePct(activeEng.corridorPctPermille()) + ' | sw=' + activeEng.switches, 'ok');
        appendLine('  Twin   (' + (twinEng.dccOn ? 'DCC ON' : 'DCC OFF') + '): R=' + fmtPermilleUnit(twinEng.rPermille) + ' | lock-in=' + fmtPermillePct(twinEng.lockPctPermille()) + ' | corridor=' + fmtPermillePct(twinEng.corridorPctPermille()) + ' | sw=' + twinEng.switches, 'muted');
        announceAria('Stress changed to ' + currentStress);
        return;
      }

      if (cmd === 'dcc') {
        if (!arg) {
          appendLine('DCC controller is currently ' + (primaryDcc ? 'ON' : 'OFF') + '. Usage: dcc on | dcc off', 'warn');
          return;
        }
        if (arg !== 'on' && arg !== 'off') {
          appendLine('Invalid argument "' + arg + '". Expected: dcc on | dcc off', 'err');
          return;
        }
        primaryDcc = (arg === 'on');
        syncEnginesToConfig(true, 360);
        appendLine('[DCC] Controller switched ' + (primaryDcc ? 'ON (anti-lock-in governance active)' : 'OFF (open-loop static coupling K=+0.40)'), primaryDcc ? 'ok' : 'err');
        appendLine('  Active (' + (activeEng.dccOn ? 'DCC ON' : 'DCC OFF') + '): R=' + fmtPermilleUnit(activeEng.rPermille) + ' | lock-in=' + fmtPermillePct(activeEng.lockPctPermille()) + ' | corridor=' + fmtPermillePct(activeEng.corridorPctPermille()) + ' | sw=' + activeEng.switches, primaryDcc ? 'ok' : 'warn');
        appendLine('  Twin   (' + (twinEng.dccOn ? 'DCC ON' : 'DCC OFF') + '): R=' + fmtPermilleUnit(twinEng.rPermille) + ' | lock-in=' + fmtPermillePct(twinEng.lockPctPermille()) + ' | corridor=' + fmtPermillePct(twinEng.corridorPctPermille()) + ' | sw=' + twinEng.switches, 'muted');
        announceAria('DCC switched ' + (primaryDcc ? 'on' : 'off'));
        return;
      }

      if (cmd === 'sched') {
        const loadPct = currentStress === 'high' ? 84 : (currentStress === 'med' ? 52 : 24);
        appendLine('Cooperative Single-Core Tick Scheduler (no SMP / no preemptive MMU):', 'ok');
        appendLine('  PID  TASK                 PERIOD   STATE     NOTES', 'muted');
        appendLine('  0    idle_hlt             --       READY     yields remaining frame budget', 'muted');
        appendLine('  1    vga_blit_13h         16 ms    RUN       60 FPS canvas projection', 'muted');
        appendLine('  2    claustrum_q16_step   1 tick   RUN       N=12 Q16.16 integer phase step', 'muted');
        appendLine('  3    lzc64_observer       64 tick  RUN       last LZC=' + activeEng.lastLzc + ' bits', 'muted');
        appendLine('  4    dcc_governor         4 tick   ' + (activeEng.dccOn ? 'RUN      ' : 'BYPASSED ') + 'switches=' + activeEng.switches + ' action=' + activeEng.lastAction, activeEng.dccOn ? 'ok' : 'warn');
        appendLine('  5    serial_com1_rx       IRQ/poll READY     disturbance_load=' + loadPct + '% (' + currentStress + ')', 'muted');
        announceAria('Displayed scheduler table.');
        return;
      }

      if (cmd === 'story') {
        if (!arg) {
          appendLine('6 Archived Editions of the 8Z OS Origin Story:', 'ok');
          STORY_CATALOG.forEach((s) => appendStoryLink(s.n, s.title, s.desc));
          announceAria('Listed Story 1 through Story 6.');
          return;
        }
        const n = parseInt(arg, 10);
        const found = STORY_CATALOG.find((s) => s.n === n);
        if (!found) {
          appendLine('Usage: story [1..6]. Edition "' + arg + '" not found.', 'err');
          return;
        }
        appendStoryLink(found.n, found.title, found.desc);
        announceAria('Displayed Story ' + found.n);
        return;
      }

      if (cmd === 'seed') {
        if (!arg) {
          appendLine('Current deterministic seed: ' + fmtHex32(currentSeed) + '. Usage: seed 0x8CE41337', 'warn');
          return;
        }
        const parsed = parseInt(arg, arg.startsWith('0x') ? 16 : 10);
        if (!Number.isFinite(parsed) || parsed === 0) {
          appendLine('Invalid non-zero 32-bit seed: "' + arg + '"', 'err');
          return;
        }
        currentSeed = parsed >>> 0;
        syncEnginesToConfig(true, 240);
        appendLine('[SEED] Deterministic seed set to ' + fmtHex32(currentSeed) + ' (both engines synced, 240 warm ticks).', 'ok');
        announceAria('Seed updated to ' + fmtHex32(currentSeed));
        return;
      }

      if (cmd === 'reset') {
        syncEnginesToConfig(true, 240);
        appendLine('[RESET] Engines reset to tick 0 + 240 deterministic warm-up ticks. Hash=' + fmtHex32(activeEng.stateHash32()), 'ok');
        announceAria('Simulator reset.');
        return;
      }

      if (cmd === 'clear') {
        wbConsoleLog.innerHTML = '';
        appendLine('[CLEAR] Console buffer cleared. Type "help" for commands.', 'muted');
        announceAria('Console cleared.');
        return;
      }

      appendLine('Unknown command: "' + cmd + '". Type "help" for available commands.', 'err');
    }

    printBootBanner();
    updateWorkbenchHud();
    drawWorkbenchCanvas();

    wbForm.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const val = wbInput.value;
      wbInput.value = '';
      runCommand(val);
    });

    wbInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowUp') {
        if (cmdHistory.length === 0) return;
        ev.preventDefault();
        historyPos = Math.max(0, historyPos - 1);
        wbInput.value = cmdHistory[historyPos] || '';
      } else if (ev.key === 'ArrowDown') {
        if (cmdHistory.length === 0) return;
        ev.preventDefault();
        historyPos = Math.min(cmdHistory.length, historyPos + 1);
        wbInput.value = historyPos < cmdHistory.length ? cmdHistory[historyPos] : '';
      } else if (ev.key === 'Tab') {
        const cur = wbInput.value.trim().toLowerCase();
        if (!cur) return;
        const match = CMD_NAMES.find((c) => c.startsWith(cur));
        if (match) {
          ev.preventDefault();
          wbInput.value = match + (['stress', 'dcc', 'story', 'seed'].includes(match) ? ' ' : '');
        }
      }
    });

    // Quick command chips
    document.querySelectorAll('[data-shell-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cmd = btn.getAttribute('data-shell-cmd');
        if (cmd) runCommand(cmd);
      });
    });

    // Direct visual controls
    if (wbEl.runBtn) {
      wbEl.runBtn.addEventListener('click', () => {
        wbRunning = !wbRunning;
        updateWorkbenchHud();
      });
    }
    if (wbEl.stepBtn) {
      wbEl.stepBtn.addEventListener('click', () => {
        warmBoth(16);
        updateWorkbenchHud();
        drawWorkbenchCanvas();
      });
    }
    if (wbEl.resetBtn) {
      wbEl.resetBtn.addEventListener('click', () => runCommand('reset'));
    }
    if (wbEl.dccBtn) {
      wbEl.dccBtn.addEventListener('click', () => runCommand(primaryDcc ? 'dcc off' : 'dcc on'));
    }
    if (wbEl.stressSel) {
      wbEl.stressSel.addEventListener('change', () => runCommand('stress ' + wbEl.stressSel.value));
    }
    if (wbEl.seedSel) {
      wbEl.seedSel.addEventListener('change', () => runCommand('seed ' + wbEl.seedSel.value));
    }

    langListeners.push(() => updateWorkbenchHud());

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        wbOnscreen = entries[0] ? entries[0].isIntersecting : true;
      }, { rootMargin: '200px' }).observe(wbCanvas);
    }

    // 60 FPS deterministic animation loop
    let wbLastTs = 0;
    function wbLoop(ts) {
      if (wbRunning && wbOnscreen && ts - wbLastTs >= 16) {
        activeEng.step();
        twinEng.step();
        drawWorkbenchCanvas();
        if ((activeEng.stepNo & 3) === 0) updateWorkbenchHud();
        wbLastTs = ts;
      }
      requestAnimationFrame(wbLoop);
    }
    requestAnimationFrame(wbLoop);
  }

  /* =========================================================================
   * 4. VERBATIM HISTORICAL S060 16.16 LORENZ CORE (SECTION 04)
   * ========================================================================= */
  const s060Canvas = document.getElementById('claustrum-canvas');
  if (s060Canvas) {
    const badge = document.getElementById('claustrum-selfcheck');
    const ctx = s060Canvas.getContext('2d', { alpha: false });
    const W = 320;
    const H = 200;
    const FIX = 16n;
    const SIGMA = 655360;
    const RHO = 1835008;
    const BETA = 174718;
    const DT = 655;
    const HALF = 32768;
    const FIVE = 327680;
    const i32 = (n) => Number(BigInt.asIntN(32, BigInt(n)));
    const mul = (a, b) => Number(BigInt.asIntN(32, (BigInt(a) * BigInt(b)) >> FIX));
    const toInt = (x) => x >> 16;

    class S060ClaustrumCore {
      constructor() {
        this.fb = new Uint8Array(W * H);
        this.history = new Uint8Array(64);
        this.configure(15, 0);
      }
      configure(target, startU) {
        this.target = target;
        this.startU = startU;
        this.reset();
      }
      reset() {
        this.oscs = [
          { x: 65536, y: 65536, z: 1310720, color: 40 },
          { x: 72089, y: 65536, z: 1310720, color: 55 },
          { x: 58982, y: 65536, z: 1310720, color: 32 }
        ];
        this.history.fill(0);
        this.fb.fill(0);
        this.histIdx = 0;
        this.coupling = i32(this.startU * 65536);
        this.stepNo = 0;
        this.lastLzc = null;
        this.lastError = null;
      }
      controller() {
        this.history[this.histIdx] = this.oscs[0].x > 0 ? 1 : 0;
        this.histIdx = (this.histIdx + 1) % 64;
        if (this.histIdx !== 0) return;
        const score = lzc64(this.history);
        this.lastLzc = score;
        this.lastError = score - this.target;
        if (this.lastError < -2) this.coupling = i32(this.coupling - HALF);
        else if (this.lastError > 2) this.coupling = i32(this.coupling + HALF);
        if (this.coupling < 0) this.coupling = 0;
        if (this.coupling > FIVE) this.coupling = FIVE;
      }
      step() {
        const sum = i32(i32(this.oscs[0].x + this.oscs[1].x) + this.oscs[2].x);
        const mean = Math.trunc(sum / 3);
        for (const o of this.oscs) {
          let dx = mul(SIGMA, i32(o.y - o.x));
          const dy = i32(mul(o.x, i32(RHO - o.z)) - o.y);
          const dz = i32(mul(o.x, o.y) - mul(BETA, o.z));
          dx = i32(dx + mul(this.coupling, i32(mean - o.x)));
          o.x = i32(o.x + mul(dx, DT));
          o.y = i32(o.y + mul(dy, DT));
          o.z = i32(o.z + mul(dz, DT));
          const sx = 160 + toInt(i32(o.x * 4));
          const sy = 180 - toInt(i32(o.z * 4));
          if (sx >= 0 && sx < W && sy >= 0 && sy < H) {
            const p = sy * W + sx;
            this.fb[p] = o.color;
            if ((o.x & 15) === 0) this.fb[p] = 0;
          }
        }
        this.controller();
        const bar = toInt(i32(this.coupling * 20));
        const row = (H - 5) * W;
        for (let x = 0; x < W; x++) this.fb[row + x] = x < bar ? 40 : 0;
        for (let p = 0; p < W * H; p += 113) if (this.fb[p] > 0) this.fb[p]--;
        this.stepNo++;
      }
    }

    const core = new S060ClaustrumCore();
    const img = ctx.createImageData(W, H);
    const palette = new Uint8ClampedArray(256 * 3);
    const palettePresets = {
      neon: ['#00d9ff', '#ff4ecd', '#ffe66d'],
      matrix: ['#003b1f', '#00ff66', '#d7ff7a'],
      fire: ['#5d001e', '#ff5e00', '#ffe36e'],
      ice: ['#001a66', '#00d9ff', '#ffffff'],
      violet: ['#24005f', '#a94cff', '#ffb3f7'],
      mono: ['#202020', '#a0a0a0', '#ffffff']
    };
    const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

    function setPalette(mode, custom) {
      if (mode === 'original') {
        for (let n = 0; n < 256; n++) {
          palette[n * 3] = Math.floor(n / 4) * 255 / 63;
          palette[n * 3 + 1] = Math.floor(n / 8) * 255 / 63;
          palette[n * 3 + 2] = Math.floor(n / 6) * 255 / 63;
        }
        return;
      }
      const stops = (mode === 'custom' ? custom : palettePresets[mode] || palettePresets.neon).map(hexRgb);
      for (let n = 0; n < 256; n++) {
        if (n === 0) {
          palette[0] = palette[1] = palette[2] = 0;
          continue;
        }
        const t = Math.min(1, n / 63);
        const seg = t < 0.5 ? 0 : 1;
        const u = t < 0.5 ? t * 2 : (t - 0.5) * 2;
        const a = stops[seg];
        const b = stops[seg + 1];
        const j = n * 3;
        palette[j] = Math.round(a[0] + (b[0] - a[0]) * u);
        palette[j + 1] = Math.round(a[1] + (b[1] - a[1]) * u);
        palette[j + 2] = Math.round(a[2] + (b[2] - a[2]) * u);
      }
    }
    setPalette('original');

    function render() {
      const d = img.data;
      const f = core.fb;
      for (let p = 0, j = 0; p < f.length; p++, j += 4) {
        const q = f[p] * 3;
        d[j] = palette[q];
        d[j + 1] = palette[q + 1];
        d[j + 2] = palette[q + 2];
        d[j + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }

    function selfCheck() {
      const t = new S060ClaustrumCore();
      for (let i = 0; i < 64; i++) t.step();
      const got = [t.lastLzc, t.coupling, ...t.oscs.flatMap((o) => [o.x, o.y, o.z])];
      const want = [2, 0, 253914, -435122, 2191072, 229513, -431532, 2158873, 280674, -437501, 2225693];
      return got.length === want.length && got.every((v, i) => v === want[i]);
    }

    const ok = selfCheck();
    const el = {
      step: document.getElementById('cl-step'),
      lz: document.getElementById('cl-lzc'),
      u: document.getElementById('cl-u'),
      hist: document.getElementById('cl-history'),
      state: document.getElementById('cl-state'),
      meter: document.getElementById('claustrum-meter-fill'),
      run: document.getElementById('cl-run'),
      reset: document.getElementById('cl-reset'),
      display: document.getElementById('cl-display'),
      preset: document.getElementById('cl-preset'),
      palette: document.getElementById('cl-palette'),
      autoColors: document.getElementById('cl-auto-colors'),
      customColors: document.getElementById('cl-custom-colors'),
      colorA: document.getElementById('cl-color-a'),
      colorB: document.getElementById('cl-color-b'),
      colorC: document.getElementById('cl-color-c'),
      speed: document.getElementById('cl-speed'),
      speedOut: document.getElementById('cl-speed-out')
    };

    function controllerLabel() {
      if (core.lastLzc === null) return currentLang === 'sl' ? 'OGREVANJE SENZORJA' : 'WARMING SENSOR';
      if (core.lastError < -2) {
        return core.coupling === 0
          ? (currentLang === 'sl' ? 'ODKLOP · SPODNJA MEJA' : 'DECOUPLE REQUEST · LOWER LIMIT')
          : (currentLang === 'sl' ? 'ODKLAPLJANJE' : 'DECOUPLING');
      }
      if (core.lastError > 2) {
        return core.coupling === FIVE
          ? (currentLang === 'sl' ? 'SKLOP · ZGORNJA MEJA' : 'COUPLE REQUEST · UPPER LIMIT')
          : (currentLang === 'sl' ? 'SKLAPLJANJE' : 'COUPLING');
      }
      return currentLang === 'sl' ? 'MRTVI PAS' : 'DEADBAND';
    }

    let running = ok && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let onscreen = true;
    let autoColors = false;
    let autoColorAt = 0;

    function hud() {
      if (badge) {
        badge.textContent = ok ? tr('s060Ok') : tr('s060Fail');
        badge.style.color = ok ? '#8ee5c9' : '#ff8f9c';
      }
      el.step.textContent = core.stepNo.toLocaleString('en-US');
      el.lz.textContent = (core.lastLzc ?? '—') + ' / ' + core.target;
      el.u.textContent = (core.coupling / 65536).toFixed(1);
      el.hist.textContent = core.histIdx + ' / 64';
      el.state.textContent = controllerLabel();
      el.meter.style.width = Math.min(100, (core.coupling / FIVE) * 100) + '%';
      el.run.textContent = running ? tr('s060Run') : tr('s060Paused');
      el.display.textContent = s060Canvas.classList.contains('enhanced') ? tr('dispEnh') : tr('dispAuth');
      el.autoColors.textContent = autoColors ? tr('autoOn') : tr('autoOff');
    }

    function setPreset() {
      const p = el.preset.value;
      if (p === 'u2') core.configure(15, 2);
      else if (p === 'target0') core.configure(0, 0);
      else core.configure(15, 0);
      render();
      hud();
    }

    // Warm S060 by 128 steps on initial paint so reduced-motion users see the actual butterfly immediately
    for (let i = 0; i < 128; i++) core.step();

    el.run.addEventListener('click', () => {
      if (!ok) return;
      running = !running;
      hud();
    });
    el.reset.addEventListener('click', () => {
      core.reset();
      render();
      hud();
    });
    el.preset.addEventListener('change', setPreset);
    el.speed.addEventListener('input', () => {
      el.speedOut.textContent = el.speed.value + '×';
    });
    el.display.addEventListener('click', () => {
      s060Canvas.classList.toggle('enhanced');
      hud();
    });

    const customValues = () => [el.colorA.value, el.colorB.value, el.colorC.value];

    function setRainbowPalette(phase) {
      for (let n = 0; n < 256; n++) {
        if (n === 0) {
          palette[0] = palette[1] = palette[2] = 0;
          continue;
        }
        const h = (phase + n * 4.6) % 360;
        const c = 0.92;
        const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        const m = 0.08;
        let r = 0, g = 0, b = 0;
        if (h < 60) { r = c; g = x; }
        else if (h < 120) { r = x; g = c; }
        else if (h < 180) { g = c; b = x; }
        else if (h < 240) { g = x; b = c; }
        else if (h < 300) { r = x; b = c; }
        else { r = c; b = x; }
        const j = n * 3;
        palette[j] = Math.round((r + m) * 255);
        palette[j + 1] = Math.round((g + m) * 255);
        palette[j + 2] = Math.round((b + m) * 255);
      }
    }

    function applyPaletteSelection() {
      const mode = el.palette.value;
      el.customColors.hidden = mode !== 'custom';
      setPalette(mode, customValues());
      render();
    }

    el.palette.addEventListener('change', () => {
      autoColors = false;
      el.autoColors.setAttribute('aria-pressed', 'false');
      applyPaletteSelection();
      hud();
    });
    [el.colorA, el.colorB, el.colorC].forEach((inp) => {
      inp.addEventListener('input', () => {
        el.palette.value = 'custom';
        el.customColors.hidden = false;
        setPalette('custom', customValues());
        render();
      });
    });
    el.autoColors.addEventListener('click', () => {
      autoColors = !autoColors;
      el.autoColors.setAttribute('aria-pressed', String(autoColors));
      autoColorAt = 0;
      if (!autoColors) applyPaletteSelection();
      hud();
    });

    langListeners.push(() => hud());

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        onscreen = entries[0] ? entries[0].isIntersecting : true;
      }, { rootMargin: '200px' }).observe(s060Canvas);
    }

    let last = 0;
    function loop(ts) {
      if (autoColors && onscreen && (autoColorAt === 0 || ts - autoColorAt >= 40)) {
        setRainbowPalette((ts * 0.018) % 360);
        render();
        autoColorAt = ts;
      }
      if (running && onscreen && ts - last >= 16) {
        const n = Number(el.speed.value);
        for (let i = 0; i < n; i++) core.step();
        render();
        hud();
        last = ts;
      }
      requestAnimationFrame(loop);
    }
    render();
    hud();
    requestAnimationFrame(loop);
  }

  /* =========================================================================
   * 5. PAGE UX: DETAILS TOOLS, PROGRESS BAR, HASH REVEAL, LIGHTBOX, PRINT
   * ========================================================================= */
  const details = [...document.querySelectorAll('main details')];
  const readingTools = document.getElementById('reading-tools');
  if (readingTools) readingTools.hidden = false;
  const expandBtn = document.getElementById('expand');
  const collapseBtn = document.getElementById('collapse');
  if (expandBtn) expandBtn.addEventListener('click', () => details.forEach((d) => { d.open = true; }));
  if (collapseBtn) collapseBtn.addEventListener('click', () => details.forEach((d) => { d.open = false; }));

  function revealHash() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) { return; }
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    for (let el = target; el; el = el.parentElement) {
      if (el.tagName === 'DETAILS') el.open = true;
    }
    requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  }
  window.addEventListener('hashchange', revealHash);
  if (location.hash) revealHash();

  const bar = document.getElementById('progress');
  let queued = false;
  function updateProgress() {
    if (!bar) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (max > 0 ? Math.min(100, Math.max(0, (scrollY / max) * 100)) : 0) + '%';
    queued = false;
  }
  window.addEventListener('scroll', () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(updateProgress);
    }
  }, { passive: true });
  window.addEventListener('resize', updateProgress);
  details.forEach((d) => d.addEventListener('toggle', updateProgress));
  updateProgress();

  const dialog = document.getElementById('image-dialog');
  const fullImage = document.getElementById('full-image');
  const closeImageBtn = document.getElementById('close-image');
  let previousFocus = null;
  if (dialog && fullImage && typeof dialog.showModal === 'function') {
    document.querySelectorAll('.image-link').forEach((a) => {
      a.addEventListener('click', (ev) => {
        if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
        ev.preventDefault();
        previousFocus = a;
        fullImage.src = a.href;
        const img = a.querySelector('img');
        fullImage.alt = img ? img.alt : '';
        dialog.showModal();
        document.body.classList.add('modal-open');
      });
    });
    if (closeImageBtn) closeImageBtn.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (ev) => {
      if (ev.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) dialog.close();
      }
    });
    dialog.addEventListener('close', () => {
      document.body.classList.remove('modal-open');
      if (previousFocus) previousFocus.focus({ preventScroll: true });
    });
  }

  let printState;
  window.addEventListener('beforeprint', () => {
    printState = details.map((d) => d.open);
    details.forEach((d) => { d.open = true; });
  });
  window.addEventListener('afterprint', () => {
    if (printState) details.forEach((d, i) => { d.open = printState[i]; });
  });
})();
