(function () {
  'use strict';

  /* CFH-Muse Sleep v2.0 — Clean-Room DSP & Dynamic Preset Engine (zero deps) */

  /* Hardware scaling & buffer geometry */
  const EEG_FS = 256;
  const EEG_CH = 4; // 0:TP9, 1:AF7, 2:AF8, 3:TP10
  const EEG_BUF_LEN = 1024; // 4 s @ 256 Hz -> 4 * 1024 * 4 B = 16 KiB
  const EEG_BUF_MASK = EEG_BUF_LEN - 1;
  const WIN_LEN = 512; // 2 s DSP epoch window

  const IMU_CH = 6; // ax, ay, az, gx, gy, gz
  const IMU_BUF_LEN = 256; // >4 s @ 52 Hz -> 6 * 256 * 4 B = 6 KiB
  const IMU_BUF_MASK = IMU_BUF_LEN - 1;
  const IMU_WIN_MAX = 52; // ~1 s @ 52 Hz

  const EEG_UV_SCALE = 0.08850637856314472;
  const ACC_SCALE = 6.10352e-5;
  const GYRO_SCALE = -0.0074768;

  /*
   * BUG-MOD-2: Under preset p1032 HIGH POWER, inner NIR/IR optics channels
   * legitimately sit around 12.2–13.5 uA (NOT saturated!), while AMB sits
   * near ~10.28 uA. Saturation thresholds must stay above 15.0 uA.
   */
  const OPTICS_HP_UNSAT_MAX_UA = 15.0;

  /* Raw 14-bit rail boundaries */
  const RAW_MAX_VAL = 16383;
  const RAIL_LOW = 8;
  const RAIL_HIGH = 16375;

  /* Reject & sleep-stage timing constants */
  const REJECT_GYRO = 1; // bit 0: gyroRms > 8.0 deg/s
  const REJECT_EMG = 2; // bit 1: activeFrontalEmg > 80.0 uV
  const REJECT_CLEAN = 4; // bit 2: cleanCount < 2

  const MS_2M = 120000;
  const MS_5M = 300000;
  const MS_15M = 900000;
  const MS_25M = 1500000;
  const MS_60M = 3600000;
  const WATCHDOG_MS = 8000;
  const MANUAL_TEST_MS = 10000;

  /* Goertzel bin ranges (df = 256 / 512 = 0.5 Hz -> k = 2 * fHz) */
  const BIN_DELTA = [1, 8]; // 0.5–4.0 Hz
  const BIN_THETA = [9, 15]; // 4.5–7.5 Hz
  const BIN_ALPHA = [16, 24]; // 8.0–12.0 Hz
  const BIN_BETA = [26, 56]; // 13.0–28.0 Hz
  const BIN_EMG = [60, 90]; // 30.0–45.0 Hz
  const MAX_BIN = 90;

  /* EOG 0.3–3.0 Hz filter @ 32 Hz (decimated by 8 from 256 Hz) */
  const EOG_DECIM = 8;
  const EOG_LEN = WIN_LEN / EOG_DECIM; // 64 samples
  const EOG_FC_HZ = 3.0;
  const EOG_FS_HZ = EEG_FS / EOG_DECIM;

  const EOG_K = Math.tan((Math.PI * EOG_FC_HZ) / EOG_FS_HZ);
  const EOG_K2 = EOG_K * EOG_K;
  const EOG_NORM = 1 / (1 + Math.SQRT2 * EOG_K + EOG_K2);
  const EOG_B0 = EOG_K2 * EOG_NORM;
  const EOG_B1 = 2 * EOG_B0;
  const EOG_B2 = EOG_B0;
  const EOG_A1 = 2 * (EOG_K2 - 1) * EOG_NORM;
  const EOG_A2 = (1 - Math.SQRT2 * EOG_K + EOG_K2) * EOG_NORM;

  /* Shared read-only tables (computed once at load) */
  const HANN_WIN = new Float32Array(WIN_LEN);
  let hannW2 = 0;
  for (let n = 0; n < WIN_LEN; n++) {
    const w = 0.5 * (1 - Math.cos((2 * Math.PI * n) / (WIN_LEN - 1)));
    HANN_WIN[n] = w;
    hannW2 += w * w;
  }
  const PSD_SCALE = 2.0 / (WIN_LEN * hannW2);

  const GOERTZEL_COEFF = new Float32Array(MAX_BIN + 1);
  for (let k = 1; k <= MAX_BIN; k++) {
    GOERTZEL_COEFF[k] = 2 * Math.cos((2 * Math.PI * k) / WIN_LEN);
  }

  const POSTURE_LABELS = {
    UPRIGHT: 'Pokonci',
    RIGHT_SIDE: 'Desni bok',
    LEFT_SIDE: 'Levi bok',
    SUPINE: 'Hrbet',
    PRONE: 'Trebuh',
    UNKNOWN: 'Neznana',
  };

  function toByteView(buf) {
    if (!buf) return null;
    if (buf instanceof DataView) {
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }
    return buf;
  }

  function read14BitLSB(b, pStart, valIdx) {
    const bitPos = valIdx * 14;
    const i = pStart + (bitPos >>> 3);
    const shift = bitPos & 7;
    const b0 = b[i] || 0;
    const b1 = b[i + 1] || 0;
    const b2 = shift + 14 > 16 ? b[i + 2] || 0 : 0;
    return ((b0 | (b1 << 8) | (b2 << 16)) >>> shift) & 0x3fff;
  }

  function readInt16LE(b, off) {
    const v = b[off] | (b[off + 1] << 8);
    return v & 0x8000 ? v - 0x10000 : v;
  }

  function resolveEffectivePosture(detected, profile) {
    if (profile === 'right_side') return 'RIGHT_SIDE';
    if (profile === 'left_side') return 'LEFT_SIDE';
    if (profile === 'supine') return 'SUPINE';
    return detected || 'UNKNOWN';
  }

  function classifyPosture(ax, ay, az) {
    if (az >= 0.65) return 'UPRIGHT';
    if (ay >= 0.55) return 'RIGHT_SIDE';
    if (ay <= -0.55) return 'LEFT_SIDE';
    if (ax <= -0.55) return 'SUPINE';
    if (ax >= 0.55) return 'PRONE';
    return 'UNKNOWN';
  }

  function createEngine(callbacks) {
    const cb = callbacks && typeof callbacks === 'object' ? callbacks : {};

    /* Pre-allocated ring buffers (< 32 KiB total typed arrays) */
    const eegBuf = new Float32Array(EEG_CH * EEG_BUF_LEN); // 16 KiB
    const imuBuf = new Float32Array(IMU_CH * IMU_BUF_LEN); // 6 KiB
    const compBuf = new Float32Array(WIN_LEN); // 2 KiB
    const qRaw = new Int32Array(WIN_LEN); // 2 KiB
    const cgBuf = new Int32Array(WIN_LEN >>> 1); // 1 KiB
    const eogL = new Float32Array(EOG_LEN); // 256 B
    const eogR = new Float32Array(EOG_LEN); // 256 B
    const eogTmp = new Float32Array(EOG_LEN); // 256 B
    const secRawMin = new Int32Array(EEG_CH); // 16 B
    const secRawMax = new Int32Array(EEG_CH); // 16 B

    let eegHead = 0;
    let eegCount = 0;
    let imuHead = 0;
    let imuCount = 0;
    let secRawCount = 0;
    let watchdogTimer = null;

    const dspState = {};

    function getApp() {
      if (typeof cb.getAppState === 'function') {
        const app = cb.getAppState();
        if (app && typeof app === 'object') return app;
      }
      return {};
    }

    function setPreset(p) {
      if (typeof cb.setAppPreset === 'function') {
        cb.setAppPreset(p);
      } else {
        const app = getApp();
        app.preset = p;
      }
    }

    function sleep(ms) {
      if (typeof cb.sleepMs === 'function') return cb.sleepMs(ms);
      return new Promise(function (resolve) {
        setTimeout(resolve, ms);
      });
    }

    function writeCmd(cmd) {
      if (typeof cb.writeCmdSafe === 'function') {
        return cb.writeCmdSafe(cmd);
      }
      return Promise.resolve();
    }

    function marker(tag, payload) {
      if (typeof cb.recordMarker === 'function') {
        cb.recordMarker(tag, payload);
      }
    }

    function logMsg(msg) {
      if (typeof cb.logStatus === 'function') cb.logStatus(msg);
    }

    function badge(text) {
      if (typeof cb.setHeaderBadge === 'function') cb.setHeaderBadge(text);
    }

    function clearWatchdog() {
      if (watchdogTimer !== null) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
    }

    function resetSecRaw() {
      for (let c = 0; c < EEG_CH; c++) {
        secRawMin[c] = RAW_MAX_VAL;
        secRawMax[c] = 0;
      }
      secRawCount = 0;
    }

function normAutoTarget(v) {
      if (v === null || v === undefined) return '';
      const s = String(v).trim();
      return (!s || s.toLowerCase() === 'off') ? '' : s;
    }

    function reset(basePreset, autoCfg, postureProfile) {
      clearWatchdog();
      eegBuf.fill(0);
      imuBuf.fill(0);
      compBuf.fill(0);
      eegHead = 0;
      eegCount = 0;
      imuHead = 0;
      imuCount = 0;
      resetSecRaw();

      const bp = basePreset ? String(basePreset) : 'p21';
      const prof =
        postureProfile === 'right_side' ||
        postureProfile === 'left_side' ||
        postureProfile === 'supine'
          ? postureProfile
          : 'auto';
      const cfg = autoCfg && typeof autoCfg === 'object' ? autoCfg : {};
      const autoTarget =
        cfg.autoTarget !== undefined ? normAutoTarget(cfg.autoTarget) : 'p1031';
      const autoN1 = cfg.autoN1 !== undefined ? !!cfg.autoN1 : true;
      const autoHourly =
        cfg.autoHourly !== undefined ? !!cfg.autoHourly : true;

      dspState.opticsHpUnsatMaxUa = OPTICS_HP_UNSAT_MAX_UA;
      dspState.currentBlock = 'B0_PRE';
      dspState.basePreset = bp;
      dspState.lastPreset = bp;
      dspState.autoCfg = { autoTarget, autoN1, autoHourly };
      dspState.postureProfile = prof;

      dspState.posture = 'UNKNOWN';
      dspState.effectivePosture = resolveEffectivePosture('UNKNOWN', prof);
      dspState.candidatePosture = 'UNKNOWN';
      dspState.candidateStreakSec = 0;
      dspState.still_s = 0;
      dspState.turns = 0;
      dspState.ax = 0;
      dspState.ay = 0;
      dspState.az = 0;
      dspState.gyroRms = 0;
      dspState.accDelta = 0;

      dspState.rawMin = [0, 0, 0, 0];
      dspState.rawMax = [0, 0, 0, 0];
      dspState.mean = [0, 0, 0, 0];
      dspState.std = [0, 0, 0, 0];
      dspState.railed = [false, false, false, false];
      dspState.flat = [false, false, false, false];
      dspState.highVar = [false, false, false, false];
      dspState.chEmg = [0, 0, 0, 0];
      dspState.activeFrontalEmg = 0;
      dspState.contactState = ['ok', 'ok', 'ok', 'ok'];
      dspState.weights = [0.25, 0.25, 0.25, 0.25];
      dspState.cleanCount = 0;

      dspState.deltaPct = 0;
      dspState.thetaPct = 0;
      dspState.alphaPct = 0;
      dspState.betaPct = 0;
      dspState.mse_t1 = 0;
      dspState.mse_t2 = 0;
      dspState.mse_t4 = 0;
      dspState.mse_t8 = 0;
      dspState.mse_slope_t8_t1 = 0;
      dspState.mseSlope = 0;
      dspState.eogAntiCorr = null;

      dspState.rejectFlags = 0;
      dspState.dccPass = 0;
      dspState.remStreakSec = 0;
      dspState.stage = 'W';

      dspState.baselineCleanCount = 0;
      dspState.baselineTheta = null;
      dspState.baselineMseSlope = null;
      dspState.f2Calibrated = false;

      dspState.sleepStartMs = 0;
      dspState.n1WindowDone = false;
      dspState.activeAutoMode = null;
      dspState.lastSwitchUpMs = 0;
      dspState.lastSwitchDownMs = 0;
      dspState.lastHourlyPulseMs = Date.now();
      dspState.switchCount = 0;
      dspState.lastSwitchReason = '';

      dspState.batGuardLocked = false;
      dspState.autoFaultLocked = false;
      dspState.switchBusy = false;
      dspState.manualTestActive = false;

      dspState.eegReady = false;
      dspState.epochCount = 0;
      dspState.lastEpochMs = 0;
    }

function setAutoConfig(cfg) {
      if (!cfg || typeof cfg !== 'object') return;
      if (cfg.autoTarget !== undefined) {
        dspState.autoCfg.autoTarget = normAutoTarget(cfg.autoTarget);
      }
      if (cfg.autoN1 !== undefined) dspState.autoCfg.autoN1 = !!cfg.autoN1;
      if (cfg.autoHourly !== undefined) {
        dspState.autoCfg.autoHourly = !!cfg.autoHourly;
      }
    }
    function setPostureProfile(profile) {
      const valid =
        profile === 'right_side' ||
        profile === 'left_side' ||
        profile === 'supine'
          ? profile
          : 'auto';
      dspState.postureProfile = valid;
      dspState.effectivePosture = resolveEffectivePosture(
        dspState.posture,
        valid
      );
    }

    function setBlock(blockName) {
      dspState.currentBlock = blockName ? String(blockName) : 'B0_PRE';
    }

    function onSleepMarked(nowMs) {
      const ts = typeof nowMs === 'number' ? nowMs : Date.now();
      dspState.currentBlock = 'SPANJE';
      dspState.sleepStartMs = ts;
      dspState.n1WindowDone = false;
      dspState.lastHourlyPulseMs = ts;
    }

    function pushEegSample4(v0, v1, v2, v3) {
      const raw = [v0, v1, v2, v3];
      for (let c = 0; c < EEG_CH; c++) {
        const v = raw[c];
        if (v < secRawMin[c]) secRawMin[c] = v;
        if (v > secRawMax[c]) secRawMax[c] = v;
        eegBuf[c * EEG_BUF_LEN + eegHead] = v * EEG_UV_SCALE;
      }
      secRawCount++;
      eegHead = (eegHead + 1) & EEG_BUF_MASK;
      if (eegCount < EEG_BUF_LEN) eegCount++;
    }

    function ingestEeg4(b, pStart) {
      const bytes = toByteView(b);
      const off = pStart | 0;
      if (!bytes || off + 28 > bytes.length) return false;
      for (let s = 0; s < 4; s++) {
        const base = s * 4;
        pushEegSample4(
          read14BitLSB(bytes, off, base),
          read14BitLSB(bytes, off, base + 1),
          read14BitLSB(bytes, off, base + 2),
          read14BitLSB(bytes, off, base + 3)
        );
      }
      return true;
    }

    function ingestEeg8(b, pStart) {
      const bytes = toByteView(b);
      const off = pStart | 0;
      if (!bytes || off + 28 > bytes.length) return false;
      for (let s = 0; s < 2; s++) {
        const base = s * 8;
        pushEegSample4(
          read14BitLSB(bytes, off, base),
          read14BitLSB(bytes, off, base + 1),
          read14BitLSB(bytes, off, base + 2),
          read14BitLSB(bytes, off, base + 3)
        );
      }
      return true;
    }

    function ingestAccGyro(b, pStart) {
      const bytes = toByteView(b);
      const off = pStart | 0;
      if (!bytes || off + 36 > bytes.length) return false;
      for (let s = 0; s < 3; s++) {
        const so = off + s * 12;
        const ax = readInt16LE(bytes, so) * ACC_SCALE;
        const ay = readInt16LE(bytes, so + 2) * ACC_SCALE;
        const az = readInt16LE(bytes, so + 4) * ACC_SCALE;
        const gx = readInt16LE(bytes, so + 6) * GYRO_SCALE;
        const gy = readInt16LE(bytes, so + 8) * GYRO_SCALE;
        const gz = readInt16LE(bytes, so + 10) * GYRO_SCALE;
        imuBuf[0 * IMU_BUF_LEN + imuHead] = ax;
        imuBuf[1 * IMU_BUF_LEN + imuHead] = ay;
        imuBuf[2 * IMU_BUF_LEN + imuHead] = az;
        imuBuf[3 * IMU_BUF_LEN + imuHead] = gx;
        imuBuf[4 * IMU_BUF_LEN + imuHead] = gy;
        imuBuf[5 * IMU_BUF_LEN + imuHead] = gz;
        imuHead = (imuHead + 1) & IMU_BUF_MASK;
        if (imuCount < IMU_BUF_LEN) imuCount++;
      }
      return true;
    }

    function goertzelRingMag2(chOff, startIdx, meanVal, kBin) {
      const coeff = GOERTZEL_COEFF[kBin];
      let s1 = 0;
      let s2 = 0;
      for (let n = 0; n < WIN_LEN; n++) {
        const x =
          (eegBuf[chOff + ((startIdx + n) & EEG_BUF_MASK)] - meanVal) *
          HANN_WIN[n];
        const s0 = x + coeff * s1 - s2;
        s2 = s1;
        s1 = s0;
      }
      const m2 = s1 * s1 + s2 * s2 - coeff * s1 * s2;
      return m2 > 0 ? m2 : 0;
    }

    function goertzelCompMag2(kBin) {
      const coeff = GOERTZEL_COEFF[kBin];
      let s1 = 0;
      let s2 = 0;
      for (let n = 0; n < WIN_LEN; n++) {
        const s0 = compBuf[n] * HANN_WIN[n] + coeff * s1 - s2;
        s2 = s1;
        s1 = s0;
      }
      const m2 = s1 * s1 + s2 * s2 - coeff * s1 * s2;
      return m2 > 0 ? m2 : 0;
    }

    function sumBandPower(kRange, isComp, chOff, startIdx, meanVal) {
      let acc = 0;
      for (let k = kRange[0]; k <= kRange[1]; k++) {
        acc += isComp
          ? goertzelCompMag2(k)
          : goertzelRingMag2(chOff, startIdx, meanVal, k);
      }
      return acc * PSD_SCALE;
    }

    /* Bitshift-MSE over composite 512-sample signal at tau = 1, 2, 4, 8 */
    function computeBitshiftMse(compStd) {
      if (compStd < 1e-6) {
        return { t1: 0, t2: 0, t4: 0, t8: 0, slope: 0 };
      }
      const qScale = 128.0 / compStd;
      for (let i = 0; i < WIN_LEN; i++) {
        qRaw[i] = Math.round(compBuf[i] * qScale);
      }
      const rTol = 26; // ~0.20 * sigma_orig in Q7 scale
      const scales = [1, 2, 4, 8];
      const out = [0, 0, 0, 0];

      for (let sIdx = 0; sIdx < 4; sIdx++) {
        const tau = scales[sIdx];
        const shift = sIdx; // log2(tau) = 0, 1, 2, 3
        const len = WIN_LEN >>> shift;
        const src = tau === 1 ? qRaw : cgBuf;
        if (tau > 1) {
          for (let i = 0; i < len; i++) {
            let sum = 0;
            const base = i << shift;
            for (let j = 0; j < tau; j++) sum += qRaw[base + j];
            cgBuf[i] = sum >> shift;
          }
        }
        let matchesB = 0;
        let matchesA = 0;
        const lim = len - 2;
        for (let i = 0; i < lim - 1; i++) {
          const a0 = src[i];
          const a1 = src[i + 1];
          const a2 = src[i + 2];
          for (let j = i + 1; j < lim; j++) {
            const d0 = a0 - src[j];
            if (d0 > rTol || d0 < -rTol) continue;
            const d1 = a1 - src[j + 1];
            if (d1 > rTol || d1 < -rTol) continue;
            matchesB++;
            const d2 = a2 - src[j + 2];
            if (d2 <= rTol && d2 >= -rTol) matchesA++;
          }
        }
        out[sIdx] =
          matchesB > 0
            ? -Math.log((matchesA + 1) / (matchesB + 1))
            : 0;
      }

      return {
        t1: out[0],
        t2: out[1],
        t4: out[2],
        t8: out[3],
        slope: out[3] - out[0],
      };
    }

    function detrendAndBandpassEog(arr) {
      let sum = 0;
      let sumIX = 0;
      const ic = (EOG_LEN - 1) * 0.5;
      for (let i = 0; i < EOG_LEN; i++) {
        sum += arr[i];
        sumIX += (i - ic) * arr[i];
      }
      const mean = sum / EOG_LEN;
      const slope = sumIX / ((EOG_LEN * (EOG_LEN * EOG_LEN - 1)) / 12);
      for (let i = 0; i < EOG_LEN; i++) {
        arr[i] -= mean + slope * (i - ic);
      }

      /* Forward 2-pole Butterworth LP (3 Hz @ 32 Hz) */
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < EOG_LEN; i++) {
        const x0 = arr[i];
        const y0 =
          EOG_B0 * x0 + EOG_B1 * x1 + EOG_B2 * x2 - EOG_A1 * y1 - EOG_A2 * y2;
        eogTmp[i] = y0;
        x2 = x1; x1 = x0;
        y2 = y1; y1 = y0;
      }

      /* Backward pass for zero-phase correlation */
      x1 = 0; x2 = 0; y1 = 0; y2 = 0;
      for (let i = EOG_LEN - 1; i >= 0; i--) {
        const x0 = eogTmp[i];
        const y0 =
          EOG_B0 * x0 + EOG_B1 * x1 + EOG_B2 * x2 - EOG_A1 * y1 - EOG_A2 * y2;
        arr[i] = y0;
        x2 = x1; x1 = x0;
        y2 = y1; y1 = y0;
      }
    }

    function computeEogAntiCorr(startIdx) {
      if (
        dspState.contactState[1] !== 'ok' ||
        dspState.contactState[2] !== 'ok'
      ) {
        return null;
      }
      const offL = 1 * EEG_BUF_LEN;
      const offR = 2 * EEG_BUF_LEN;
      const mL = dspState.mean[1];
      const mR = dspState.mean[2];

      for (let i = 0; i < EOG_LEN; i++) {
        let sL = 0;
        let sR = 0;
        const base = i * EOG_DECIM;
        for (let j = 0; j < EOG_DECIM; j++) {
          const idx = (startIdx + base + j) & EEG_BUF_MASK;
          sL += eegBuf[offL + idx] - mL;
          sR += eegBuf[offR + idx] - mR;
        }
        eogL[i] = sL / EOG_DECIM;
        eogR[i] = sR / EOG_DECIM;
      }

      detrendAndBandpassEog(eogL);
      detrendAndBandpassEog(eogR);

      let meanL = 0;
      let meanR = 0;
      for (let i = 0; i < EOG_LEN; i++) {
        meanL += eogL[i];
        meanR += eogR[i];
      }
      meanL /= EOG_LEN;
      meanR /= EOG_LEN;

      let sxy = 0, sxx = 0, syy = 0;
      for (let i = 0; i < EOG_LEN; i++) {
        const dl = eogL[i] - meanL;
        const dr = eogR[i] - meanR;
        sxy += dl * dr;
        sxx += dl * dl;
        syy += dr * dr;
      }
      const denom = Math.sqrt(sxx * syy);
      if (denom < 1e-12) return 0;
      const r = sxy / denom;
      return r > 1 ? 1 : r < -1 ? -1 : r;
    }

    function updatePostureFromImu() {
      const n = Math.min(imuCount, IMU_WIN_MAX);
      if (n <= 0) {
        dspState.gyroRms = 0;
        dspState.accDelta = 0;
        dspState.still_s = 0;
        dspState.effectivePosture = resolveEffectivePosture(
          dspState.posture,
          dspState.postureProfile
        );
        return;
      }

      const start = (imuHead - n + IMU_BUF_LEN) & IMU_BUF_MASK;
      let sumAx = 0, sumAy = 0, sumAz = 0, sumG2 = 0;
      for (let i = 0; i < n; i++) {
        const idx = (start + i) & IMU_BUF_MASK;
        sumAx += imuBuf[0 * IMU_BUF_LEN + idx];
        sumAy += imuBuf[1 * IMU_BUF_LEN + idx];
        sumAz += imuBuf[2 * IMU_BUF_LEN + idx];
        const gx = imuBuf[3 * IMU_BUF_LEN + idx];
        const gy = imuBuf[4 * IMU_BUF_LEN + idx];
        const gz = imuBuf[5 * IMU_BUF_LEN + idx];
        sumG2 += gx * gx + gy * gy + gz * gz;
      }

      const mx = sumAx / n;
      const my = sumAy / n;
      const mz = sumAz / n;
      let maxDelta = 0;
      for (let i = 0; i < n; i++) {
        const idx = (start + i) & IMU_BUF_MASK;
        const dx = imuBuf[0 * IMU_BUF_LEN + idx] - mx;
        const dy = imuBuf[1 * IMU_BUF_LEN + idx] - my;
        const dz = imuBuf[2 * IMU_BUF_LEN + idx] - mz;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d > maxDelta) maxDelta = d;
      }

      dspState.ax = mx;
      dspState.ay = my;
      dspState.az = mz;
      dspState.gyroRms = Math.sqrt(sumG2 / n);
      dspState.accDelta = maxDelta;

      if (dspState.gyroRms < 8.0 && dspState.accDelta < 0.08) {
        dspState.still_s++;
      } else {
        dspState.still_s = 0;
      }

      const rawPosture = classifyPosture(mx, my, mz);
      if (rawPosture === 'UNKNOWN' || rawPosture === dspState.posture) {
        dspState.candidatePosture = rawPosture;
        dspState.candidateStreakSec = 0;
      } else if (rawPosture === dspState.candidatePosture) {
        dspState.candidateStreakSec++;
        if (dspState.candidateStreakSec >= 5) {
          const prev = dspState.posture;
          dspState.posture = rawPosture;
          if (prev !== 'UNKNOWN' && prev !== rawPosture) {
            dspState.turns++;
          }
          dspState.candidateStreakSec = 0;
          marker(
            'POSTURE',
            `${dspState.posture} still_s=${dspState.still_s} turns=${dspState.turns}`
          );
        }
      } else {
        dspState.candidatePosture = rawPosture;
        dspState.candidateStreakSec = 1;
      }

      dspState.effectivePosture = resolveEffectivePosture(
        dspState.posture,
        dspState.postureProfile
      );
    }

    function runDspEpoch1Hz(nowMs) {
      const ts = typeof nowMs === 'number' ? nowMs : Date.now();
      dspState.lastEpochMs = ts;
      dspState.epochCount++;

      updatePostureFromImu();

      /* Snapshot & reset 1 s raw min/max window */
      const hadRaw = secRawCount > 0;
      for (let c = 0; c < EEG_CH; c++) {
        dspState.rawMin[c] = hadRaw ? secRawMin[c] : 0;
        dspState.rawMax[c] = hadRaw ? secRawMax[c] : 0;
      }
      resetSecRaw();

      if (eegCount < WIN_LEN) {
        dspState.eegReady = false;
        dspState.cleanCount = 0;
        dspState.rejectFlags =
          (dspState.gyroRms > 8.0 ? REJECT_GYRO : 0) | REJECT_CLEAN;
        dspState.dccPass = 0;
        dspState.remStreakSec = 0;
        return dspState;
      }

      dspState.eegReady = true;
      const startIdx = (eegHead - WIN_LEN + EEG_BUF_LEN) & EEG_BUF_MASK;
      const effPos = dspState.effectivePosture;
      const degraded = [false, false, false, false];

      for (let c = 0; c < EEG_CH; c++) {
        const chOff = c * EEG_BUF_LEN;
        let sum = 0;
        for (let n = 0; n < WIN_LEN; n++) {
          sum += eegBuf[chOff + ((startIdx + n) & EEG_BUF_MASK)];
        }
        const meanVal = sum / WIN_LEN;
        let varSum = 0;
        for (let n = 0; n < WIN_LEN; n++) {
          const d = eegBuf[chOff + ((startIdx + n) & EEG_BUF_MASK)] - meanVal;
          varSum += d * d;
        }
        const stdVal = Math.sqrt(varSum / WIN_LEN);
        const railed =
          hadRaw &&
          (dspState.rawMin[c] <= RAIL_LOW || dspState.rawMax[c] >= RAIL_HIGH);
        const flat = stdVal < 0.5;
        const highVar = stdVal > 120.0;
        const emgRms = Math.sqrt(
          sumBandPower(BIN_EMG, false, chOff, startIdx, meanVal)
        );

        dspState.mean[c] = meanVal;
        dspState.std[c] = stdVal;
        dspState.railed[c] = railed;
        dspState.flat[c] = flat;
        dspState.highVar[c] = highVar;
        dspState.chEmg[c] = emgRms;
        degraded[c] = railed || flat || highVar || emgRms > 80.0;
      }

      /* Posture-aware side calibration ('pillow' vs 'bad' vs 'ok') */
      let pillowTriggered = false;
      for (let c = 0; c < EEG_CH; c++) {
        if (!degraded[c]) {
          dspState.contactState[c] = 'ok';
        } else if (effPos === 'RIGHT_SIDE' && (c === 2 || c === 3)) {
          dspState.contactState[c] = 'pillow';
          pillowTriggered = true;
        } else if (effPos === 'LEFT_SIDE' && (c === 0 || c === 1)) {
          dspState.contactState[c] = 'pillow';
          pillowTriggered = true;
        } else {
          dspState.contactState[c] = 'bad';
        }
      }

      const rawW = [0, 0, 0, 0];
      let wSum = 0;
      let cleanCount = 0;
      for (let c = 0; c < EEG_CH; c++) {
        if (dspState.contactState[c] === 'ok') {
          cleanCount++;
          let w = 1.0;
          if (pillowTriggered && effPos === 'RIGHT_SIDE' && (c === 0 || c === 1)) {
            w = 2.0; // prioritize clean upper side TP9 + AF7
          } else if (
            pillowTriggered &&
            effPos === 'LEFT_SIDE' &&
            (c === 2 || c === 3)
          ) {
            w = 2.0; // prioritize clean upper side TP10 + AF8
          }
          rawW[c] = w;
          wSum += w;
        }
      }
      dspState.cleanCount = cleanCount;
      for (let c = 0; c < EEG_CH; c++) {
        dspState.weights[c] = wSum > 0 ? rawW[c] / wSum : 0;
      }

      /* Active frontal EMG excludes pillow-occluded lower frontal channel */
      const fList = [];
      if (dspState.contactState[1] !== 'pillow') fList.push(dspState.chEmg[1]);
      if (dspState.contactState[2] !== 'pillow') fList.push(dspState.chEmg[2]);
      if (fList.length === 0) {
        dspState.activeFrontalEmg =
          cleanCount > 0 ? Math.min(dspState.chEmg[1], dspState.chEmg[2]) : 999;
      } else {
        let mEmg = fList[0];
        for (let i = 1; i < fList.length; i++) {
          if (fList[i] > mEmg) mEmg = fList[i];
        }
        dspState.activeFrontalEmg = mEmg;
      }

      /* Build composite weighted clean EEG signal */
      let cVar = 0;
      for (let n = 0; n < WIN_LEN; n++) {
        let val = 0;
        const idx = (startIdx + n) & EEG_BUF_MASK;
        for (let c = 0; c < EEG_CH; c++) {
          const w = dspState.weights[c];
          if (w > 0) val += w * (eegBuf[c * EEG_BUF_LEN + idx] - dspState.mean[c]);
        }
        compBuf[n] = val;
        cVar += val * val;
      }
      const compStd = Math.sqrt(cVar / WIN_LEN);

      const pDelta = sumBandPower(BIN_DELTA, true);
      const pTheta = sumBandPower(BIN_THETA, true);
      const pAlpha = sumBandPower(BIN_ALPHA, true);
      const pBeta = sumBandPower(BIN_BETA, true);
      const pTotal = pDelta + pTheta + pAlpha + pBeta;

      if (pTotal > 1e-12) {
        dspState.deltaPct = pDelta / pTotal;
        dspState.thetaPct = pTheta / pTotal;
        dspState.alphaPct = pAlpha / pTotal;
        dspState.betaPct = pBeta / pTotal;
      } else {
        dspState.deltaPct = 0;
        dspState.thetaPct = 0;
        dspState.alphaPct = 0;
        dspState.betaPct = 0;
      }

      const mse = computeBitshiftMse(compStd);
      dspState.mse_t1 = mse.t1;
      dspState.mse_t2 = mse.t2;
      dspState.mse_t4 = mse.t4;
      dspState.mse_t8 = mse.t8;
      dspState.mse_slope_t8_t1 = mse.slope;
      dspState.mseSlope = mse.slope;

      dspState.eogAntiCorr = computeEogAntiCorr(startIdx);

      /* CFH MOD v1.1 reject flags */
      let flags = 0;
      if (dspState.gyroRms > 8.0) flags |= REJECT_GYRO;
      if (dspState.activeFrontalEmg > 80.0) flags |= REJECT_EMG;
      if (cleanCount < 2) flags |= REJECT_CLEAN;
      dspState.rejectFlags = flags;

      if (flags !== 0) {
        dspState.dccPass = 0;
        dspState.remStreakSec = 0;
      } else {
        dspState.dccPass = 1;

        /* Update baseline ONLY during clean B0_PRE / B0_NORMAL with still_s >= 3 */
        if (
          (dspState.currentBlock === 'B0_PRE' ||
            dspState.currentBlock === 'B0_NORMAL') &&
          dspState.still_s >= 3
        ) {
          dspState.baselineCleanCount++;
          const k = dspState.baselineCleanCount;
          dspState.baselineTheta =
            k === 1
              ? dspState.thetaPct
              : dspState.baselineTheta +
                (dspState.thetaPct - dspState.baselineTheta) / k;
          dspState.baselineMseSlope =
            k === 1
              ? dspState.mseSlope
              : dspState.baselineMseSlope +
                (dspState.mseSlope - dspState.baselineMseSlope) / k;
          dspState.f2Calibrated = k >= 15;
        }

        const remGeom =
          (dspState.eogAntiCorr !== null && dspState.eogAntiCorr <= -0.3) ||
          dspState.mseSlope >= 0.05 ||
          (dspState.baselineMseSlope !== null &&
            dspState.mseSlope - dspState.baselineMseSlope >= 0.08);
        const remHit =
          dspState.still_s >= 60 &&
          dspState.activeFrontalEmg <= 35.0 &&
          dspState.deltaPct < 0.42 &&
          dspState.thetaPct + dspState.betaPct >= 0.35 &&
          remGeom;

        dspState.remStreakSec = remHit
          ? dspState.remStreakSec + 1
          : Math.max(0, dspState.remStreakSec - 2);
      }

      /* Sleep staging */
      if (dspState.remStreakSec >= 15) {
        dspState.stage = 'REM';
      } else if (dspState.deltaPct >= 0.48 && dspState.still_s >= 45) {
        dspState.stage = 'N3';
      } else if (dspState.thetaPct >= 0.25 && dspState.alphaPct < 0.22) {
        dspState.stage = 'N1';
      } else if (dspState.currentBlock === 'SPANJE' && dspState.still_s >= 30) {
        dspState.stage = 'N2';
      } else {
        dspState.stage = 'W';
      }

      return dspState;
    }

    async function sendPresetSequence(targetPreset) {
      await writeCmd('h');
      await sleep(140);
      await writeCmd(targetPreset);
      await sleep(160);
      await writeCmd('dc001');
      await sleep(100);
      await writeCmd('dc001');
      await sleep(80);
    }

    async function switchPresetSafe(targetPreset, reason) {
      const target = String(targetPreset || dspState.basePreset);
      const rsn = String(reason || 'unspecified');
      const app = getApp();
      const oldPreset = app.preset || dspState.basePreset;
      const pktsBefore = Number(app.packets) || 0;
      const batStr =
        app.lastBatPct !== null && app.lastBatPct !== undefined
          ? `${Math.round(Number(app.lastBatPct))}%`
          : 'na';

      clearWatchdog();
      dspState.switchBusy = true;

      try {
        if (!app.demoMode && app.ctrlChar) {
          await sendPresetSequence(target);
        }
        setPreset(target);
        dspState.lastPreset = target;
        dspState.switchCount++;
        dspState.lastSwitchReason = rsn;

        marker(
          'PRESET_SWITCH',
          `${oldPreset}->${target} reason=${rsn} posture=${dspState.effectivePosture} bat=${batStr}`
        );
        logMsg(`Preklop ${oldPreset} → ${target} (${rsn})`);
        badge(`${target} · ${dspState.stage}`);

        if (!app.demoMode) {
          watchdogTimer = setTimeout(async function () {
            watchdogTimer = null;
            const appNow = getApp();
            const pktsNow = Number(appNow.packets) || 0;
            if (!appNow.demoMode && pktsNow === pktsBefore) {
              try {
                if (appNow.ctrlChar) {
                  await sendPresetSequence('p21');
                }
              } finally {
                setPreset('p21');
                dspState.lastPreset = 'p21';
                dspState.autoFaultLocked = true;
                dspState.activeAutoMode = null;
                dspState.lastSwitchReason = 'watchdog_fallback_p21';
                marker('PRESET_FALLBACK', 'p21');
                logMsg('WATCHDOG: Brez novih paketov v 8 s -> zasilni p21');
                badge('FAULT→p21');
              }
            }
          }, WATCHDOG_MS);
        }
      } finally {
        dspState.switchBusy = false;
      }
      return true;
    }

function evaluateDynamicPreset(nowMs) {
      const ts = typeof nowMs === 'number' ? nowMs : Date.now();
      const app = getApp();
      const curPreset = app.preset || dspState.basePreset;
      const base = dspState.basePreset;
      const cfg = dspState.autoCfg;

      /* Battery guard: lock & immediately return to base preset at <= 25% */
      if (
        app.lastBatPct !== null &&
        app.lastBatPct !== undefined &&
        Number(app.lastBatPct) <= 25.0
      ) {
        dspState.batGuardLocked = true;
        if (curPreset !== base && !dspState.switchBusy) {
          dspState.activeAutoMode = null;
          dspState.lastSwitchDownMs = ts;
          switchPresetSafe(base, 'bat_guard_25');
        }
        return;
      }

      const target = normAutoTarget(cfg.autoTarget);
      if (
        dspState.batGuardLocked ||
        dspState.autoFaultLocked ||
        dspState.switchBusy ||
        dspState.manualTestActive ||
        !target ||
        target === base
      ) {
        return;
      }

      const cooldownOk =
        dspState.lastSwitchDownMs === 0 ||
        ts - dspState.lastSwitchDownMs >= MS_5M;

      if (curPreset === base) {
        if (
          cfg.autoN1 &&
          dspState.sleepStartMs > 0 &&
          ts - dspState.sleepStartMs < MS_15M &&
          !dspState.n1WindowDone
        ) {
          dspState.activeAutoMode = 'n1';
          dspState.lastSwitchUpMs = ts;
          switchPresetSafe(target, 'n1_onset_15m');
        } else if (dspState.remStreakSec >= 60 && cooldownOk) {
          dspState.activeAutoMode = 'rem';
          dspState.lastSwitchUpMs = ts;
          switchPresetSafe(target, 'rem_detected_60s');
        } else if (
          cfg.autoHourly &&
          dspState.lastHourlyPulseMs > 0 &&
          ts - dspState.lastHourlyPulseMs >= MS_60M &&
          cooldownOk
        ) {
          dspState.activeAutoMode = 'hourly';
          dspState.lastSwitchUpMs = ts;
          dspState.lastHourlyPulseMs = ts;
          switchPresetSafe(target, 'hourly_pulse_2m');
        }
      } else if (curPreset === target) {
        const upMs = dspState.lastSwitchUpMs > 0 ? ts - dspState.lastSwitchUpMs : 0;
        if (dspState.activeAutoMode === 'n1') {
          if (
            upMs >= MS_15M ||
            (dspState.sleepStartMs > 0 && ts - dspState.sleepStartMs >= MS_15M)
          ) {
            dspState.n1WindowDone = true;
            dspState.activeAutoMode = null;
            dspState.lastSwitchDownMs = ts;
            switchPresetSafe(base, 'n1_end_15m');
          }
        } else if (dspState.activeAutoMode === 'hourly') {
          if (upMs >= MS_2M) {
            dspState.activeAutoMode = null;
            dspState.lastSwitchDownMs = ts;
            switchPresetSafe(base, 'hourly_end_2m');
          }
        } else if (dspState.activeAutoMode === 'rem') {
          if (upMs >= MS_25M) {
            dspState.activeAutoMode = null;
            dspState.lastSwitchDownMs = ts;
            switchPresetSafe(base, 'rem_max_25m');
          } else if (upMs >= MS_5M && dspState.remStreakSec === 0) {
            dspState.activeAutoMode = null;
            dspState.lastSwitchDownMs = ts;
            switchPresetSafe(base, 'rem_end_0s');
          }
        }
      }
    }

    async function runManualSwitchTest() {
      if (dspState.manualTestActive || dspState.switchBusy) {
        logMsg('Ročni test preklopa že teče.');
        return { ok: false, reason: 'busy' };
      }

      const normTarget = normAutoTarget(dspState.autoCfg.autoTarget);
      const target =
        normTarget && normTarget !== dspState.basePreset
          ? normTarget
          : dspState.basePreset === 'p1031'
          ? 'p1032'
          : 'p1031';
      const appStart = getApp();
      const pktsStart = Number(appStart.packets) || 0;

      dspState.manualTestActive = true;
      logMsg(`Ročni 10 s test: ${dspState.basePreset} → ${target}...`);

      try {
        await switchPresetSafe(target, 'manual_test_up');
        await sleep(MANUAL_TEST_MS);
        const appMid = getApp();
        const pktsDelta = (Number(appMid.packets) || 0) - pktsStart;
        if (!dspState.autoFaultLocked) {
          await switchPresetSafe(dspState.basePreset, 'manual_test_down');
        }
        const ok = !dspState.autoFaultLocked && (pktsDelta > 0 || !!appMid.demoMode);
        logMsg(
          `Ročni test končan: ${target} Δpkts=${pktsDelta} (${ok ? 'PASS' : 'FAIL'})`
        );
        return { ok, target, pktsDelta, fallback: dspState.autoFaultLocked };
      } finally {
        dspState.manualTestActive = false;
      }
    }

    function formatLiveBar() {
      const app = getApp();
      const curPreset = app.preset || dspState.basePreset;
      const posLabel =
        POSTURE_LABELS[dspState.effectivePosture] || POSTURE_LABELS.UNKNOWN;
      const normTarget = normAutoTarget(dspState.autoCfg.autoTarget);
      let modeTag;
      if (dspState.batGuardLocked) {
        modeTag = 'BAT≤25%';
      } else if (dspState.autoFaultLocked) {
        modeTag = 'FAULT';
      } else if (normTarget) {
        modeTag = `AUTO→${normTarget}`;
      } else {
        modeTag = 'ROČNO';
      }
      return `Lega: ${posLabel} · Faza: ${dspState.stage} · Profil: ${curPreset} (${modeTag}) · Preklopi: ${dspState.switchCount}`;
    }
    function formatDspDiag() {
      const eogStr =
        dspState.eogAntiCorr === null ? 'null' : dspState.eogAntiCorr.toFixed(3);
      const bTheta =
        dspState.baselineTheta === null
          ? 'null'
          : dspState.baselineTheta.toFixed(3);
      const bSlope =
        dspState.baselineMseSlope === null
          ? 'null'
          : dspState.baselineMseSlope.toFixed(3);
      return [
        `BLK=${dspState.currentBlock} STG=${dspState.stage} POS=${dspState.effectivePosture}(${dspState.postureProfile}) still=${dspState.still_s}s turns=${dspState.turns}`,
        `IMU gRMS=${dspState.gyroRms.toFixed(2)} dA=${dspState.accDelta.toFixed(3)} rej=0b${dspState.rejectFlags.toString(2).padStart(3, '0')} dcc=${dspState.dccPass} rem=${dspState.remStreakSec}s`,
        `CH=[${dspState.contactState.join(',')}] w=[${dspState.weights.map((v) => v.toFixed(2)).join(',')}] clean=${dspState.cleanCount} fEMG=${dspState.activeFrontalEmg.toFixed(1)}`,
        `PWR D=${(dspState.deltaPct * 100).toFixed(1)}% T=${(dspState.thetaPct * 100).toFixed(1)}% A=${(dspState.alphaPct * 100).toFixed(1)}% B=${(dspState.betaPct * 100).toFixed(1)}%`,
        `MSE=[${dspState.mse_t1.toFixed(2)},${dspState.mse_t2.toFixed(2)},${dspState.mse_t4.toFixed(2)},${dspState.mse_t8.toFixed(2)}] slope=${dspState.mse_slope_t8_t1.toFixed(3)} EOG=${eogStr}`,
        `CAL n=${dspState.baselineCleanCount} ok=${dspState.f2Calibrated} bT=${bTheta} bS=${bSlope} HPmax=${OPTICS_HP_UNSAT_MAX_UA.toFixed(1)}uA sw=${dspState.switchCount}`,
      ].join('\n');
    }

    function getState() {
      return dspState;
    }

    reset('p21');

    return {
      reset,
      setAutoConfig,
      setPostureProfile,
      setBlock,
      onSleepMarked,
      ingestEeg4,
      ingestEeg8,
      ingestAccGyro,
      runDspEpoch1Hz,
      evaluateDynamicPreset,
      switchPresetSafe,
      runManualSwitchTest,
      formatLiveBar,
      formatDspDiag,
      getState,
    };
  }

  globalThis.CFH_DSP_V2 = { createEngine };
})();
