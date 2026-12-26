(function (global) {
  'use strict';

  const MARKER_RE = /^(M[1-8]|[DSAMN])(?:$|[^A-Z0-9])/;
  const MIME_BY_FMT = {
    txt: 'text/plain;charset=utf-8',
    csv: 'text/csv;charset=utf-8',
    json: 'application/json;charset=utf-8',
    md: 'text/markdown;charset=utf-8',
    edf: 'application/octet-stream',
    '8zc': 'application/octet-stream'
  };
  const SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function getCore() {
    if (typeof Core !== 'undefined' && Core) return Core;
    return global.CFHCore || global.Core || null;
  }

  function bytesToHex(u8) {
    const c = getCore();
    if (c && typeof c.bytesToHex === 'function') return c.bytesToHex(u8);
    let out = '';
    for (let i = 0; i < u8.length; i++) out += u8[i].toString(16).padStart(2, '0');
    return out;
  }

  function notifyStatus(onStatus, msg) {
    if (typeof onStatus === 'function') {
      onStatus(msg);
    } else if (global.document) {
      const el = global.document.getElementById('fitWizardStatus');
      if (el) el.textContent = msg;
    }
  }

  function sha256HexSync(u8) {
    const len = u8.byteLength;
    const paddedLen = Math.ceil((len + 9) / 64) * 64;
    const buf = new Uint8Array(paddedLen);
    buf.set(u8);
    buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(paddedLen - 8, Math.floor(len / 0x20000000), false);
    dv.setUint32(paddedLen - 4, (len << 3) >>> 0, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const W = new Int32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));

    for (let off = 0; off < paddedLen; off += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getInt32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
        const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + SHA256_K[i] + W[i]) | 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
      h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }

  function runLiveWindowDsp(state, wasmH, originType, maxDataLines, onUpdated) {
    const markerLines = state.rawTxtLines.filter(
      (l) => l.startsWith('#MARKER\t') || l.startsWith('#CFH_DATA_ORIGIN\t')
    );
    const recentData = state.rawTxtLines.slice(-maxDataLines).filter((l) => !l.startsWith('#'));
    const sliceTxt = markerLines.concat(recentData).join('\n') + '\n';
    loadTxtSessionIntoState(state, wasmH, sliceTxt, originType, state.sessionId, true, onUpdated);
  }

  function loadTxtSessionIntoState(state, wasmH, txt, originType, sidLabel, optsKeepRawLines, onUpdated) {
    if (!state || !wasmH || typeof txt !== 'string') return;
    if (state.sleepRecording) {
      state.sleepDspCallsDuringSleep = (state.sleepDspCallsDuringSleep || 0) + 1;
      return;
    }
    const core = getCore();
    let resolvedOrigin = originType || 'IMPORTED_RECORDING';
    if (/^#CFH_DATA_ORIGIN\tSYNTHETIC_SELFTEST/m.test(txt)) {
      resolvedOrigin = 'SYNTHETIC_SELFTEST';
    }
    state.dataOrigin = resolvedOrigin;
    state.origin = state.streamOrigin = state.dataOrigin;
    state.simActive = (state.dataOrigin === 'SYNTHETIC_SELFTEST');
    if (global.document && global.document.body && global.document.body.dataset) {
      global.document.body.dataset.origin = resolvedOrigin;
    }
    if (sidLabel) state.sessionId = sidLabel;

    const lines = txt.split(/\r?\n/).filter((l) => l.length > 0);
    if (!optsKeepRawLines) state.rawTxtLines = lines;
    const firstData = lines.find((l) => !l.startsWith('#') && l.includes('\t'));
    if (firstData) state.startTimeIso = firstData.split('\t')[0];
    const t0IsoMs = Date.parse(state.startTimeIso) || 0;
    const parsedMarkers = [];
    for (let li = 0; li < lines.length; li++) {
      const ln = lines[li];
      if (ln.startsWith('#MARKER\t')) {
        const parts = ln.split('\t');
        const mMs = Date.parse(parts[1] || '');
        const mSec = (t0IsoMs > 0 && Number.isFinite(mMs))
          ? Math.max(0, (mMs - t0IsoMs) / 1000.0)
          : Number(parts[3] || 0);
        const mm = (parts[2] || 'N').trim().toUpperCase().match(MARKER_RE);
        if (mm) parsedMarkers.push({ tSec: mSec, code: mm[1] });
      }
    }

    const dec = wasmH.decodeTxtBytes(new TextEncoder().encode(txt));
    const { ne, no, ni, eegFlat, optFlat, imuFlat, batFlat } = dec;
    state.eeg4 = [];
    for (let i = 0; i < ne; i++) {
      state.eeg4.push([eegFlat[i * 4], eegFlat[i * 4 + 1], eegFlat[i * 4 + 2], eegFlat[i * 4 + 3]]);
    }
    state.batCurve = batFlat ? Array.from(batFlat, (v) => v / 256.0) : [];
    if (state.batCurve.length) state.headbandBatPct = state.batCurve[state.batCurve.length - 1];

    const fnirs = core.computeFnirsMbll(optFlat, no);
    state.fnirsStatus16 = fnirs.status16;
    state.fnirsSeries = fnirs.series;

    state.epochs = [];
    state.liveEpochs = state.displayEpochs = state.epochs;
    const winEeg = Math.min(4096, Math.floor(ne / 256) * 256);
    if (winEeg < 1024) {
      if (typeof onUpdated === 'function') onUpdated();
      return state.epochs;
    }

    const hopEeg = Math.max(256, Math.floor((ne - winEeg) / 48) || 256);
    const totalEpochs = Math.floor((ne - winEeg) / hopEeg) + 1;
    const autoDemoClusters = (resolvedOrigin === 'SYNTHETIC_SELFTEST' && parsedMarkers.length === 0);
    let prevDcc = 1, baseTheta = null, basePsi = null, epIdx = 0;

    for (let s0 = 0; s0 + winEeg <= ne; s0 += hopEeg, epIdx++) {
      const tSec = Math.round((s0 + winEeg) / 256.0);
      const rTp9 = new Uint16Array(winEeg), rAf7 = new Uint16Array(winEeg), rAf8 = new Uint16Array(winEeg), rTp10 = new Uint16Array(winEeg);
      const sTp9 = new Int32Array(winEeg), sTp10 = new Int32Array(winEeg), sTpBip = new Int32Array(winEeg), sAfBip = new Int32Array(winEeg), sApGrad = new Int32Array(winEeg);
      const tpBipUv = new Float64Array(winEeg), afBipUv = new Float64Array(winEeg), apGradUv = new Float64Array(winEeg);
      const mseLen = Math.min(1024, winEeg);
      const mseSig = new Array(mseLen);

      for (let i = 0; i < winEeg; i++) {
        const f = state.eeg4[s0 + i];
        rTp9[i] = f[0]; rAf7[i] = f[1]; rAf8[i] = f[2]; rTp10[i] = f[3];
        const c0 = f[0] - 8192, c1 = f[1] - 8192, c2 = f[2] - 8192, c3 = f[3] - 8192;
        sTp9[i] = c0; sTp10[i] = c3;
        sTpBip[i] = c0 - c3; sAfBip[i] = c1 - c2; sApGrad[i] = ((c0 + c3) >> 1) - ((c1 + c2) >> 1);
        tpBipUv[i] = (sTpBip[i] * 1450.0) / 16383.0;
        afBipUv[i] = (sAfBip[i] * 1450.0) / 16383.0;
        apGradUv[i] = (sApGrad[i] * 1450.0) / 16383.0;
        if (i < mseLen) mseSig[i] = sTpBip[i];
      }

      const spec = core.computePsdAndBands(tpBipUv, 256.0);
      const afSpec = core.computePsdAndBands(afBipUv, 256.0);
      const emgUv2 = afSpec ? afSpec.emg : (spec ? spec.emg : 0);
      const eogRatio = (afSpec && spec) ? (afSpec.delta / Math.max(0.2, spec.delta)) : 1.0;

      const imuEnd = Math.min(ni, Math.floor(((s0 + winEeg) / 256.0) * 52));
      const imuStart = Math.max(0, imuEnd - Math.floor((winEeg / 256.0) * 52));
      let gyroSq = 0, gyroN = 0, accXSum = 0, accYSum = 0, accZSum = 0;
      for (let g = imuStart; g < imuEnd; g++) {
        accXSum += imuFlat[g * 6] / 16384.0;
        accYSum += imuFlat[g * 6 + 1] / 16384.0;
        accZSum += imuFlat[g * 6 + 2] / 16384.0;
        const gx = imuFlat[g * 6 + 3] * -0.0074768, gy = imuFlat[g * 6 + 4] * -0.0074768, gz = imuFlat[g * 6 + 5] * -0.0074768;
        gyroSq += (gx * gx + gy * gy + gz * gz) / 3.0;
        gyroN++;
      }
      const gyroRmsDeg = gyroN ? Math.sqrt(gyroSq / gyroN) : 0.4;
      let imuPitchRawDeg = NaN;
      if (gyroN > 0) {
        const axM = accXSum / gyroN, ayM = accYSum / gyroN, azM = accZSum / gyroN;
        if (Math.hypot(axM, ayM, azM) > 0.05) {
          const yz = (azM >= -1e-6 ? 1 : -1) * Math.hypot(ayM, azM);
          imuPitchRawDeg = (Math.atan2(-axM, yz) * 180.0) / Math.PI;
        }
      }

      const optEnd = Math.min(no, Math.floor(((s0 + winEeg) / 256.0) * 64));
      const optStart = Math.max(0, optEnd - Math.floor((winEeg / 256.0) * 64));
      const ppg = no > 0 ? core.computePpgStrictRmssd(optFlat, optStart, optEnd) : { hr: NaN, rmssd: NaN, sqi: 0, wave: [], nPairs: 0 };

      if (baseTheta === null && spec) baseTheta = spec.theta;
      const thetaDeltaBp = (spec && baseTheta > 0) ? Math.round(((spec.theta - baseTheta) / baseTheta) * 10000) : 0;

      const wRes = wasmH.analyzeEpoch16s(
        rTp9, rAf7, rAf8, rTp10, sTp9, sTp10, sTpBip, sAfBip, sApGrad, mseSig,
        {
          nSurrogates: 200, rngSeed: 20261225 + state.epochs.length,
          gyroMdegS: Math.round(gyroRmsDeg * 1000), emgQ4: Math.round(emgUv2 * 16),
          prevDccPass: prevDcc, optRNirRedBp: fnirs.rWlBp, fnirsOxyVolBp: fnirs.oxyVolBp,
          thetaDeltaBp, psiDeltaBp: -1200, tpAsymBp: 900
        }
      );
      if (basePsi === null) basePsi = wRes.psi8zQ16;
      prevDcc = wRes.dccPass ? 1 : 0;
      const fnRow = (fnirs.series && fnirs.series[Math.min(fnirs.series.length - 1, Math.max(0, tSec - 1))]) || { dHbO2: 0, dHbR: 0, dHbT: 0, oxyZ: 0 };

      const mseVals = Array.from(wRes.mseSampenBp, (v) => (v === 0xFFFFFFFF ? NaN : v / 10000.0));
      const finiteMse = mseVals.filter(Number.isFinite).sort((a, b) => a - b);
      const bmseMean = finiteMse.length ? finiteMse[finiteMse.length >> 1] : NaN;
      const mseSlopeT8T1 = (Number.isFinite(mseVals[3]) && Number.isFinite(mseVals[0])) ? (mseVals[3] - mseVals[0]) : NaN;
      const mseRatioT8T1 = (Number.isFinite(mseVals[3]) && Number.isFinite(mseVals[0]) && Math.abs(mseVals[0]) > 1e-6) ? (mseVals[3] / mseVals[0]) : NaN;
      const fnirsOxyZ = Number.isFinite(fnRow.oxyZ) ? fnRow.oxyZ : 0;

      const totPow = spec ? Math.max(1e-9, spec.total) : 1.0;
      const alphaPct = spec ? (100.0 * spec.alpha) / totPow : 0.0;
      const deltaPct = spec ? (100.0 * spec.delta) / totPow : 0.0;
      const thetaPct = spec ? (100.0 * spec.theta) / totPow : 0.0;
      const betaPct = spec ? (100.0 * spec.beta) / totPow : 0.0;
      const psdDb36 = new Array(36).fill(0);
      if (spec && spec.freqs && spec.psd) {
        for (let fi = 0; fi < 36; fi++) {
          const bin = Math.min(spec.psd.length - 1, Math.max(1, Math.round(((fi + 1) * 512) / 256)));
          psdDb36[fi] = 10.0 * Math.log10(Math.max(1e-9, spec.psd[bin]));
        }
        const sortedRef = psdDb36.slice(3, 30).sort((a, b) => a - b);
        const medDb = sortedRef[sortedRef.length >> 1] || 0;
        for (let fi = 0; fi < 36; fi++) {
          psdDb36[fi] = Math.max(-14, Math.min(14, Number((psdDb36[fi] - medDb + 1.5).toFixed(2))));
        }
      }

      let st3d = (state.live3d && state.live3d.activeMark) || 'N';
      if (parsedMarkers.length) {
        st3d = 'N';
        for (let mi = 0; mi < parsedMarkers.length; mi++) {
          if (parsedMarkers[mi].tSec <= tSec + 0.5) st3d = parsedMarkers[mi].code;
        }
      } else if (autoDemoClusters) {
        st3d = epIdx < totalEpochs / 3 ? 'D' : (epIdx < (2 * totalEpochs) / 3 ? 'S' : 'A');
      }

      if (Number.isFinite(imuPitchRawDeg)) {
        if (global.CFHLive3D && typeof global.CFHLive3D.updateImuTilt === 'function') {
          global.CFHLive3D.updateImuTilt(state, imuPitchRawDeg);
        } else if (state.live3d) {
          state.live3d.imuRawDeg = imuPitchRawDeg;
          if (st3d === 'D' || state.live3d.imuRefDeg === null || !Number.isFinite(state.live3d.imuRefDeg)) {
            state.live3d.imuRefDeg = imuPitchRawDeg;
          }
          state.live3d.headTiltDeg = imuPitchRawDeg - state.live3d.imuRefDeg;
        }
      }

      state.epochs.push({
        s0, sEnd: s0 + winEeg,
        tSec, dtS: Math.round(hopEeg / 256.0),
        hr: ppg.hr, rmssd: ppg.rmssd, sqi: ppg.sqi, ppgWave: ppg.wave, nPairs: ppg.nPairs,
        spec, emgUv2, eogRatio, gyroRmsDeg, imuPitchRawDeg,
        alphaPct, deltaPct, thetaPct, betaPct, bmseMean, psdDb36, state3d: st3d,
        mseSlopeT8T1, mseRatioT8T1, fnirsOxyZ,
        beta1f: spec ? spec.beta1f : 1.0,
        tpBipWave: Array.from(tpBipUv.slice(-512)),
        afBipWave: Array.from(afBipUv.slice(-512)),
        apGradWave: Array.from(apGradUv.slice(-512)),
        dwpliAlpha: wRes.dwpliBp[2] / 10000.0, dwpli1_20: wRes.dwpliBp[4] / 10000.0,
        dwpliBands: Array.from(wRes.dwpliBp, (v) => v / 10000.0),
        p95Alpha: wRes.p95Bp[2] / 10000.0, p99Alpha: wRes.p99Bp[2] / 10000.0,
        mse4: mseVals,
        psi8z: wRes.psi8zQ16 / 65536.0, i8zSym: wRes.i8zSymQ16 / 65536.0, i8zEx: wRes.i8zExcessQ16 / 65536.0,
        morton: wRes.mortonBp / 10000.0, mortonBp: wRes.mortonBp,
        dccBp: wRes.dccBp, dccPass: wRes.dccPass, rejectFlags: wRes.rejectFlags,
        falsifierMask: wRes.falsifierMask, verdictCode: wRes.verdictCode,
        verdictLabelSl: wRes.verdictCode === 1 ? 'KANDIDAT ZA PODPIS RC POD AC0' : 'NI IZPOLNJENO (AC0)',
        fpz50Pct: wRes.fpz50Bp / 100.0, contactStatus: wRes.contactStatus, satBp: wRes.satBp,
        dHbO2: fnRow.dHbO2, dHbR: fnRow.dHbR, dHbT: fnRow.dHbT, wasmMs: wRes.wasmMs,
        stateLabel: !wRes.dccPass ? 'ARTEFAKT' : (spec && spec.alphaPeakRatio > 2.2 ? 'MIRNO' : 'FOKUS')
      });
    }

    state.recElapsedSec = Math.round(ne / 256.0);
    state.liveEpochs = state.displayEpochs = state.epochs;
    if (typeof onUpdated === 'function') onUpdated();
    return state.epochs;
  }

  function ingestLiveBlePacket(state, wasmH, uuid, u8, onUpdated) {
    if (!state || !u8) return;
    if (!Array.isArray(state.rawTxtLines)) state.rawTxtLines = [];
    if (!Array.isArray(state.walCurrentLines)) state.walCurrentLines = [];
    const line = `${new Date().toISOString()}\t${uuid}\t${bytesToHex(u8)}`;
    state.rawTxtLines.push(line);
    state.walCurrentLines.push(line);
    state.walPacketsCount = (state.walPacketsCount || 0) + 1;

    if (u8.length >= 6) {
      const seq = u8[1];
      if (state.walLastSeq !== null && state.walLastSeq !== undefined) {
        const d = (seq - state.walLastSeq + 256) & 0xFF;
        if (d > 1 && d <= 64) state.walLostPackets = (state.walLostPackets || 0) + (d - 1);
      }
      state.walLastSeq = seq;
      const tick = new DataView(u8.buffer, u8.byteOffset, u8.byteLength).getUint32(2, true);
      if (state.lastRawTickU32 !== null && state.lastRawTickU32 !== undefined) {
        const dtTicks = (tick - state.lastRawTickU32) >>> 0;
        if (tick < state.lastRawTickU32 && dtTicks <= 0x7FFFFFFF) {
          state.clockWrapsDetected = (state.clockWrapsDetected || 0) + 1;
        }
        if (dtTicks <= 0x7FFFFFFF) state.unwrappedTicksU64 = (state.unwrappedTicksU64 || 0) + dtTicks;
      }
      state.lastRawTickU32 = tick;
    }
    if (u8.length >= 16 && (u8[9] === 0x88 || u8[9] === 0x98)) {
      state.headbandBatPct = (u8[14] | (u8[15] << 8)) / 256.0;
    }
    if (!state.sleepRecording && wasmH && state.wasmReady !== false && state.rawTxtLines.length >= 120) {
      const nowMs = Date.now();
      if (!state._lastLiveBleDspMs || (nowMs - state._lastLiveBleDspMs >= 1000)) {
        state._lastLiveBleDspMs = nowMs;
        runLiveWindowDsp(state, wasmH, 'LIVE_BLE_HARDWARE', 4800, onUpdated);
      }
    }
  }

  async function connectRealMuseBle(state, wasmH, onUpdated, onStatus) {
    if (!state) return false;
    if (state.isNativeIOS && global.webkit && global.webkit.messageHandlers && global.webkit.messageHandlers.cfhNative) {
      global.webkit.messageHandlers.cfhNative.postMessage({
        cmd: 'connect',
        preset: state.preset,
        useL1: state.useL1,
        mode: state.mode,
        chunkMinutes: state.chunkMinutes
      });
      notifyStatus(onStatus, 'Poslana zahteva iOS CoreBluetooth...');
      return true;
    }
    if (!global.navigator || !global.navigator.bluetooth) {
      notifyStatus(onStatus, '⚠ Web Bluetooth ni podprt v tem brskalniku. Uporabi Chrome/Edge prek HTTPS/localhost ali iOS ovoj CFHMuseiOS.');
      return false;
    }
    const core = getCore();
    try {
      const dev = await global.navigator.bluetooth.requestDevice({
        filters: [{ services: [core.MUSE_SERVICE_UUID] }, { namePrefix: 'Muse' }],
        optionalServices: [core.MUSE_SERVICE_UUID, core.MUSE_SERVICE_FULL]
      });
      if (state.bleDevice && state._bleDiscHandler) {
        try { state.bleDevice.removeEventListener('gattserverdisconnected', state._bleDiscHandler); } catch (_) {}
      }
      state._bleDiscHandler = () => {
        state.bleConnected = false;
        state.recordingActive = false;
        state.connState = 'OFFLINE';
        if (typeof onUpdated === 'function') onUpdated();
      };
      dev.addEventListener('gattserverdisconnected', state._bleDiscHandler);

      state.bleDevice = dev;
      state.dataOrigin = 'LIVE_BLE_HARDWARE';
      state.origin = state.streamOrigin = 'LIVE_BLE_HARDWARE';
      state.simActive = false;
      if (!state.sessionId) state.sessionId = 'ble_' + Date.now();
      state.rawTxtLines = [`#CFH_DATA_ORIGIN\tLIVE_BLE_HARDWARE\tsession=${state.sessionId}`];
      state.connState = 'CONNECTING';
      state.bleConnected = false;
      if (typeof onUpdated === 'function') onUpdated();

      const server = await dev.gatt.connect();
      const svc = await server.getPrimaryService(core.MUSE_SERVICE_FULL);
      const ctrl = await svc.getCharacteristic(core.CONTROL_UUID);
      state.ctrlChar = ctrl;
      await ctrl.startNotifications();
      ctrl.addEventListener('characteristicvaluechanged', (ev) => {
        const dv = ev.target && ev.target.value;
        if (!dv) return;
        const txt = new TextDecoder().decode(new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength));
        const m = txt.match(/"bp"\s*:\s*([\d.]+)/);
        if (m) {
          state.headbandBatPct = parseFloat(m[1]);
          if (typeof onUpdated === 'function') onUpdated();
        }
      });

      for (const uuid of [core.DATA1_UUID, core.DATA2_UUID].filter(Boolean)) {
        try {
          const ch = await svc.getCharacteristic(uuid);
          await ch.startNotifications();
          ch.addEventListener('characteristicvaluechanged', (ev) => {
            const dv = ev.target && ev.target.value;
            if (dv) ingestLiveBlePacket(state, wasmH, uuid, new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength), onUpdated);
          });
        } catch (_) {}
      }

      const frameCmd = (c) => {
        const p = c + '\n', u = new Uint8Array(p.length + 1);
        u[0] = p.length;
        for (let i = 0; i < p.length; i++) u[i + 1] = p.charCodeAt(i);
        return u;
      };
      const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
      const preset = state.preset || 'p1035';
      for (const [cmd, w] of [['v6', 160], ['s', 160], ['h', 160], [preset, 160], ['s', 160], ['dc001', 60], ['dc001', 90]]) {
        await ctrl.writeValueWithoutResponse(frameCmd(cmd));
        await sleepMs(w);
      }
      if (state.useL1 && state.mode !== 'sleep') {
        await ctrl.writeValueWithoutResponse(frameCmd('L1'));
        await sleepMs(200);
      }
      await ctrl.writeValueWithoutResponse(frameCmd('s'));
      state.connState = 'STREAMING';
      state.bleConnected = true;
      state.recordingActive = true;
      notifyStatus(onStatus, 'BLE povezan: ' + (dev.name || 'Muse'));
      if (typeof onUpdated === 'function') onUpdated();
      return true;
    } catch (err) {
      state.bleConnected = false;
      state.connState = 'OFFLINE';
      notifyStatus(onStatus, 'BLE povezava preklicana: ' + (err && err.message ? err.message : err));
      if (typeof onUpdated === 'function') onUpdated();
      return false;
    }
  }

  function disconnectMuseBle(state, onUpdated) {
    if (!state) return;
    if (state.isNativeIOS && global.webkit && global.webkit.messageHandlers && global.webkit.messageHandlers.cfhNative) {
      try { global.webkit.messageHandlers.cfhNative.postMessage({ cmd: 'disconnect' }); } catch (_) {}
    }
    try {
      if (state.bleDevice && state.bleDevice.gatt && state.bleDevice.gatt.connected) {
        state.bleDevice.gatt.disconnect();
      }
    } catch (_) {}
    state.ctrlChar = null;
    state.bleConnected = false;
    state.recordingActive = false;
    state.connState = 'OFFLINE';
    if (typeof onUpdated === 'function') onUpdated();
  }

  function installIosNativeBridge(state, wasmH, onUpdated, onSwitchMode) {
    global.onCfhNativeEvent = function (ev) {
      if (!ev || typeof ev !== 'object' || !state) return;
      let touched = false;
      if (ev.connState) {
        state.connState = ev.connState;
        state.bleConnected = (ev.connState === 'STREAMING' || ev.connState === 'CONNECTED');
        touched = true;
      }
      if (typeof ev.headbandBatPct === 'number') { state.headbandBatPct = ev.headbandBatPct; touched = true; }
      if (typeof ev.phoneBatPct === 'number') { state.phoneBatPct = ev.phoneBatPct; touched = true; }

      const wasmOk = Boolean(wasmH && state.wasmReady !== false);
      if (Array.isArray(ev.bleBatch) && ev.bleBatch.length && !state.sleepRecording) {
        state.dataOrigin = 'LIVE_BLE_HARDWARE';
        state.origin = state.streamOrigin = 'LIVE_BLE_HARDWARE';
        state.simActive = false;
        if (!Array.isArray(state.rawTxtLines)) state.rawTxtLines = [];
        ev.bleBatch.forEach((ln) => {
          state.rawTxtLines.push(ln);
          state.walPacketsCount = (state.walPacketsCount || 0) + 1;
        });
        const nowMs = Date.now();
        if (wasmOk && state.rawTxtLines.length >= 120 && (!state._lastIosDspMs || (nowMs - state._lastIosDspMs >= 1000))) {
          state._lastIosDspMs = nowMs;
          runLiveWindowDsp(state, wasmH, 'LIVE_BLE_HARDWARE', 4800, onUpdated);
          touched = false;
        }
      }

      if (Array.isArray(ev.overnightChunkUrls) && ev.overnightChunkUrls.length && wasmOk) {
        (async () => {
          try {
            const parts = [];
            for (const u of ev.overnightChunkUrls) {
              const resp = await fetch(u);
              const bytes = new Uint8Array(await resp.arrayBuffer());
              const rep = wasmH.walRecover(bytes);
              parts.push(new TextDecoder().decode(bytes.subarray(0, rep.cleanByteLen)));
            }
            loadTxtSessionIntoState(state, wasmH, parts.join(''), 'LIVE_BLE_HARDWARE', ev.sessionId || 'ios_overnight', false, onUpdated);
            if (typeof onSwitchMode === 'function') onSwitchMode('live');
          } catch (_) {}
        })();
      } else if (touched && typeof onUpdated === 'function') {
        onUpdated();
      }
    };
    return global.onCfhNativeEvent;
  }

  function disconnectLocalBridge(state, onUpdated) {
    if (!state) return;
    if (state.localBridgeEs) {
      try { state.localBridgeEs.close(); } catch (_) {}
      state.localBridgeEs = null;
    }
    state.localBridgeConnected = false;
    if (!state.bleConnected) state.connState = 'OFFLINE';
    if (typeof onUpdated === 'function') onUpdated();
  }

  function connectLocalBridge(state, wasmH, bridgeUrl, onUpdated, onStatus) {
    if (!state) return null;
    disconnectLocalBridge(state);
    const url = String(bridgeUrl || state.localBridgeUrl || 'http://127.0.0.1:8765/events').trim();
    if (typeof global.EventSource !== 'function') {
      notifyStatus(onStatus, 'EventSource ni podprt v tem okolju.');
      return null;
    }
    try {
      const es = new global.EventSource(url);
      state.localBridgeEs = es;
      state.localBridgeUrl = url;
      state.connState = 'CONNECTING';
      let openedOnce = false;

      const handleIncoming = (ev) => {
        if (!ev || !ev.data || state.sleepRecording) return;
        const raw = String(ev.data).trim();
        if (!raw) return;
        let streamOrigin = 'LIVE_LOCAL_BRIDGE';
        const batch = [];
        if (raw[0] === '{' || raw[0] === '[') {
          try {
            const obj = JSON.parse(raw);
            if (Array.isArray(obj)) {
              batch.push(...obj);
            } else if (obj && typeof obj === 'object') {
              if (obj.origin) streamOrigin = obj.origin;
              if (typeof obj.headbandBatPct === 'number') state.headbandBatPct = obj.headbandBatPct;
              if (obj.sessionId) state.sessionId = obj.sessionId;
              if (typeof obj.fullTxt === 'string' || typeof obj.sessionTxt === 'string') {
                loadTxtSessionIntoState(state, wasmH, obj.fullTxt || obj.sessionTxt, streamOrigin, state.sessionId, false, onUpdated);
                return;
              }
              if (Array.isArray(obj.lines)) batch.push(...obj.lines);
              if (Array.isArray(obj.bleBatch)) batch.push(...obj.bleBatch);
              if (typeof obj.line === 'string') batch.push(obj.line);
              if (obj.uuid && obj.hex) batch.push(`${obj.ts || new Date().toISOString()}\t${obj.uuid}\t${obj.hex}`);
            }
          } catch (_) {}
        } else {
          batch.push(...raw.split(/\r?\n/).filter(Boolean));
        }
        if (!batch.length) return;
        if (!Array.isArray(state.rawTxtLines) || !state.rawTxtLines.length || state.dataOrigin !== streamOrigin) {
          if (!state.sessionId) state.sessionId = 'bridge_' + Date.now();
          state.rawTxtLines = [`#CFH_DATA_ORIGIN\t${streamOrigin}\tsession=${state.sessionId}`];
        }
        state.dataOrigin = streamOrigin;
        state.origin = state.streamOrigin = streamOrigin;
        state.simActive = false;
        for (let i = 0; i < batch.length; i++) {
          state.rawTxtLines.push(batch[i]);
          state.walPacketsCount = (state.walPacketsCount || 0) + 1;
        }
        const nowMs = Date.now();
        if (wasmH && state.wasmReady !== false && state.rawTxtLines.length >= 120 && (!state._lastBridgeDspMs || (nowMs - state._lastBridgeDspMs >= 1000))) {
          state._lastBridgeDspMs = nowMs;
          runLiveWindowDsp(state, wasmH, streamOrigin, 4800, onUpdated);
        }
      };

      es.onopen = () => {
        openedOnce = true;
        state.localBridgeConnected = true;
        state.connState = 'STREAMING';
        notifyStatus(onStatus, 'Lokalni most povezan: ' + url);
        if (typeof onUpdated === 'function') onUpdated();
      };
      es.onmessage = handleIncoming;
      ['ble', 'packet', 'batch'].forEach((evtName) => es.addEventListener(evtName, handleIncoming));
      es.onerror = () => {
        notifyStatus(onStatus, 'Napaka ali prekinitev lokalnega mostu: ' + url);
        if (!openedOnce || es.readyState === 2) disconnectLocalBridge(state, onUpdated);
      };
      return es;
    } catch (err) {
      disconnectLocalBridge(state, onUpdated);
      notifyStatus(onStatus, 'Napaka pri odpiranju lokalnega mostu: ' + (err && err.message ? err.message : err));
      return null;
    }
  }

  function exportSessionFormat(state, wasmH, fmt) {
    const core = getCore();
    if (!core || typeof core.buildDeterministicExports !== 'function') {
      throw new Error('Core.buildDeterministicExports ni na voljo.');
    }
    const key = String(fmt || 'txt').trim().toLowerCase().replace(/^\./, '');
    const bundle = core.buildDeterministicExports(state, wasmH);
    const mapObj = (bundle && (bundle.files || bundle.formats || bundle.artifacts || bundle.exports)) || bundle || {};
    let entry = mapObj[key] ?? (key === '8zc' ? (mapObj.c8z ?? bundle.c8z ?? bundle.bytes8zc) : null) ?? bundle[key];

    let rawData = entry, filename = null, sha256 = null, mime = MIME_BY_FMT[key] || 'application/octet-stream';
    if (entry && typeof entry === 'object' && !(entry instanceof Uint8Array) && !(entry instanceof ArrayBuffer) && !ArrayBuffer.isView(entry)) {
      rawData = entry.bytes ?? entry.data ?? entry.content ?? entry.text ?? entry.buffer ?? '';
      filename = entry.filename || entry.name || null;
      sha256 = entry.sha256 || entry.hash || null;
      mime = entry.mime || entry.mimeType || mime;
    }

    let bytes;
    if (rawData instanceof Uint8Array) bytes = rawData;
    else if (rawData instanceof ArrayBuffer) bytes = new Uint8Array(rawData);
    else if (ArrayBuffer.isView(rawData)) bytes = new Uint8Array(rawData.buffer, rawData.byteOffset, rawData.byteLength);
    else bytes = new TextEncoder().encode(String(rawData ?? ''));

    const sidSafe = String((bundle && bundle.baseName) || (state && state.sessionId) || 'cfh_session').replace(/[^a-zA-Z0-9._-]+/g, '_');
    filename = filename || (bundle && bundle.filenames && bundle.filenames[key]) || `${sidSafe}.${key}`;
    sha256 = sha256
      || (bundle && bundle.hashes && bundle.hashes[key])
      || (bundle && bundle.sha256 && bundle.sha256[key])
      || (wasmH && typeof wasmH.sha256Hex === 'function' ? wasmH.sha256Hex(bytes) : sha256HexSync(bytes));
    const summary = (entry && entry.summary) || (bundle && bundle.summary) || {
      sessionId: state && state.sessionId,
      origin: state && state.dataOrigin,
      epochs: state && state.epochs ? state.epochs.length : 0,
      format: key
    };

    if (global.document && typeof Blob !== 'undefined' && global.URL && typeof global.URL.createObjectURL === 'function') {
      const url = global.URL.createObjectURL(new Blob([bytes], { type: mime }));
      const a = global.document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      global.document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        if (a.parentNode) a.parentNode.removeChild(a);
        global.URL.revokeObjectURL(url);
      }, 1500);
    }
    return { filename, bytes, sha256, summary };
  }

  async function importSessionFile(state, wasmH, file, onUpdated) {
    if (!state || !wasmH || !file) return null;
    const name = String(file.name || 'imported_session.txt');
    const sidLabel = name.replace(/\.(8zc|txt)$/i, '') || 'imported_session';
    const buf = typeof file.arrayBuffer === 'function'
      ? await file.arrayBuffer()
      : await new Promise((res, rej) => {
          const fr = new FileReader();
          fr.onload = () => res(fr.result);
          fr.onerror = () => rej(fr.error);
          fr.readAsArrayBuffer(file);
        });
    const rawBytes = new Uint8Array(buf);
    const is8zc = /\.8zc$/i.test(name) || (rawBytes.length >= 4 && rawBytes[0] === 0x38 && rawBytes[1] === 0x5A && rawBytes[2] === 0x43);

    let txt = '';
    if (is8zc) {
      const dec8 = wasmH.decode8zc(rawBytes);
      if (typeof dec8 === 'string') txt = dec8;
      else if (dec8 instanceof Uint8Array) txt = new TextDecoder().decode(dec8);
      else if (dec8 && typeof dec8 === 'object') {
        txt = typeof dec8.txt === 'string'
          ? dec8.txt
          : new TextDecoder().decode(dec8.bytes || dec8.payload || dec8.data || new Uint8Array(0));
      }
    } else {
      txt = new TextDecoder().decode(rawBytes);
    }

    loadTxtSessionIntoState(state, wasmH, txt, 'IMPORTED_RECORDING', sidLabel, false, onUpdated);
    return {
      filename: name,
      sessionId: state.sessionId,
      origin: state.dataOrigin,
      epochs: state.epochs ? state.epochs.length : 0
    };
  }

  global.CFHSessionEngine = {
    loadTxtSessionIntoState,
    ingestLiveBlePacket,
    connectRealMuseBle,
    disconnectMuseBle,
    installIosNativeBridge,
    connectLocalBridge,
    disconnectLocalBridge,
    exportSessionFormat,
    importSessionFile
  };
})(typeof window !== 'undefined' ? window : globalThis);

(function (global) {
  'use strict';

  const doc = global.document;
  const GRAPH_IDS = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'];
  const MODES = ['live', 'bento', 'studio', 'sleep', 'media'];
  let activeState = null;
  let activeWasmH = null;
  let mountedApi = null;

  const $ = (id) => (doc ? doc.getElementById(id) : null);
  const $all = (sel, root = doc) => (root ? Array.from(root.querySelectorAll(sel)) : []);
  const setText = (idOrEl, txt) => {
    const el = typeof idOrEl === 'string' ? $(idOrEl) : idOrEl;
    if (el) el.textContent = txt;
  };
  const fmtNum = (v, d = 3) => (Number.isFinite(v) ? v.toFixed(d) : '--');
  const fmtSigned = (v, d = 2) => (Number.isFinite(v) ? (v >= 0 ? '+' : '') + v.toFixed(d) : '--');
  const fmtMmSs = (sec) => {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };

  function installRafSleepProbe() {
    if (typeof global.requestAnimationFrame !== 'function' || global.__cfhRafPatched) return;
    const origRaf = global.requestAnimationFrame.bind(global);
    global.__cfhRafPatched = true;
    global.requestAnimationFrame = function (cb) {
      if (activeState && activeState.sleepRecording) {
        activeState.sleepRafCallsDuringSleep = (activeState.sleepRafCallsDuringSleep || 0) + 1;
        return 0;
      }
      return origRaf(cb);
    };
  }

  function computeZone(w, h) {
    const landscape = w > h;
    if (landscape && h < 500) return 'mobile-landscape';
    if (w >= 1180) return 'desktop-split';
    if (w >= 740) return landscape ? 'tablet-landscape' : 'tablet-portrait';
    return landscape ? 'mobile-landscape' : 'mobile-portrait';
  }

  function extractContact4(ep) {
    const cs = ep && ep.contactStatus;
    if (Array.isArray(cs) || ArrayBuffer.isView(cs)) {
      return [cs[0] ?? 1, cs[1] ?? 1, cs[2] ?? 1, cs[3] ?? 1];
    }
    if (typeof cs === 'number') {
      return [cs & 3, (cs >> 2) & 3, (cs >> 4) & 3, (cs >> 6) & 3];
    }
    return ep ? [1, 1, 1, 1] : [4, 4, 4, 4];
  }

  function sha256String(wasmH, str) {
    const bytes = new TextEncoder().encode(str);
    if (wasmH && typeof wasmH.sha256Hex === 'function') {
      try { return wasmH.sha256Hex(bytes); } catch (_) { return wasmH.sha256Hex(str); }
    }
    let h = 0x811c9dc5;
    for (let i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i], 0x01000193) >>> 0;
    return h.toString(16).padStart(8, '0').repeat(8);
  }

  function cryptoRandInt(maxExclusive) {
    if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
      const u = new Uint32Array(1);
      global.crypto.getRandomValues(u);
      return u[0] % maxExclusive;
    }
    return Math.floor(Math.random() * maxExclusive);
  }

  async function mountUnifiedApp(opts = {}) {
    if (mountedApi) return mountedApi;

    const Core = global.CFHUnifiedCore || global.CFHCore || global.Core;
    if (Core && !global.Core) global.Core = Core;
    const Engine = global.CFHSessionEngine;
    const I18n = global.CFHI18n;
    const MediaTab = global.CFHMediaTab;
    const Live3D = global.CFHLive3D;
    const ExpStats = global.CFHExperimentStats;
    const RoseGuide = global.CFHRoseGuide;

    const layoutType = opts.layoutType || 'Unified_V2';
    const state = Core.createInitialState(layoutType);
    activeState = state;

    state.live3d = Live3D && typeof Live3D.createLive3dState === 'function'
      ? Live3D.createLive3dState()
      : { activeMark: 'N', imuRawDeg: 0, imuRefDeg: null, headTiltDeg: 0 };
    state.graphsFrozen = false;
    state.graphWindowSec = 30;
    state.focusedGraph = state.focusedGraph || 'G1';
    state.fsShowAll = false;
    state.theme = state.theme || 'dark';
    state.mode = state.mode || 'live';
    state.markers = Array.isArray(state.markers) ? state.markers : [];
    state.recTimerSec = 0;
    state.sleepRecording = false;
    state.sleepRafCallsDuringSleep = 0;
    state.sleepCanvasDrawsDuringSleep = 0;
    state.sleepDspCallsDuringSleep = 0;
    state.studio = {
      active: false, blocks: [], schedule: null, timerId: null,
      unblinded: false, condA: '', condB: '', currentIdx: -1, remainingSec: 0, commitmentHmac: ''
    };

    installRafSleepProbe();

    let wasmH = null;
    let mediaCtrl = null;
    let recIntervalId = null;
    let lastUnlockClickMs = 0;

    const getLang = () => (I18n && typeof I18n.getLang === 'function' ? I18n.getLang() : (state.lang || 'sl'));
    const isEn = () => getLang() === 'en';
    const tr = (sl, en) => (isEn() ? en : sl);

    function setFitStatus(msg) {
      setText('fitWizardStatus', String(msg || ''));
    }

    function updateResponsiveZone() {
      if (!doc || !doc.documentElement) return;
      const zone = computeZone(global.innerWidth || 1280, global.innerHeight || 800);
      state.zone = zone;
      const effTheme = state.sleepRecording ? 'oled' : (state.theme || 'dark');
      doc.documentElement.dataset.zone = zone;
      doc.documentElement.dataset.theme = effTheme;
      const meta = $('metaThemeColor');
      if (meta) meta.setAttribute('content', effTheme === 'oled' ? '#000000' : '#0b0f14');
    }

    function syncRecordingControls() {
      const recOn = Boolean(state.recordingActive);
      const btnRec = $('btnRecordToggle');
      if (btnRec) {
        btnRec.classList.toggle('recording', recOn);
        btnRec.setAttribute('aria-pressed', String(recOn));
      }
      const btnQuick = $('btnQuickMarker');
      if (btnQuick) btnQuick.disabled = !recOn;
      const btnCustom = $('btnAddCustomMarker');
      if (btnCustom) btnCustom.disabled = !recOn;
      $all('.manual-mark-trigger').forEach((b) => { b.disabled = !recOn; });
      if (mediaCtrl && typeof mediaCtrl.setRecordingActive === 'function') {
        mediaCtrl.setRecordingActive(recOn);
      }
    }

    function setRecordingState(active) {
      state.recordingActive = Boolean(active);
      if (recIntervalId) { clearInterval(recIntervalId); recIntervalId = null; }
      if (state.recordingActive) {
        state._recAnchorMs = Date.now() - (state.recTimerSec * 1000);
        recIntervalId = setInterval(() => {
          state.recTimerSec = Math.max(0, Math.floor((Date.now() - state._recAnchorMs) / 1000));
          if (!state.sleepRecording) setText('recTimerPill', fmtMmSs(state.recTimerSec));
        }, 1000);
      }
      if (!state.sleepRecording) setText('recTimerPill', fmtMmSs(state.recTimerSec));
      syncRecordingControls();
    }

    function handleManualMarker(code, customLabel) {
      if (state.sleepRecording) return;
      const normCode = String(code || 'M').trim().toUpperCase().replace(/[\t\r\n]+/g, ' ') || 'M';
      const safeLbl = customLabel ? String(customLabel).trim().replace(/[\t\r\n]+/g, ' ').slice(0, 80) : '';
      const iso = new Date().toISOString();
      const lastEp = state.epochs && state.epochs.length ? state.epochs[state.epochs.length - 1] : null;
      const tSec = state.recordingActive ? state.recTimerSec : (lastEp ? lastEp.tSec : (state.recElapsedSec || 0));

      if (!Array.isArray(state.rawTxtLines)) state.rawTxtLines = [];
      const rawLine = safeLbl
        ? `#MARKER\t${iso}\t${normCode}\t${tSec}\t${safeLbl}`
        : `#MARKER\t${iso}\t${normCode}\t${tSec}`;
      state.rawTxtLines.push(rawLine);
      state.markers.push({ iso, code: normCode, tSec, label: safeLbl });

      if (state.live3d) state.live3d.activeMark = normCode;
      if (lastEp) lastEp.state3d = normCode;

      const listEl = $('markerLogList');
      if (listEl) {
        const tag = (listEl.tagName === 'UL' || listEl.tagName === 'OL') ? 'li' : 'div';
        const row = doc.createElement(tag);
        row.className = 'marker-log-item';
        row.textContent = `[${fmtMmSs(tSec)}] ${normCode}${safeLbl ? ' — ' + safeLbl : ''}`;
        listEl.prepend(row);
      }
      setText('markerCountPill', String(state.markers.length));
      if (Live3D && typeof Live3D.render === 'function') Live3D.render(state);
    }

    function renderTopbarAndKpis() {
      const lastEp = state.epochs && state.epochs.length ? state.epochs[state.epochs.length - 1] : null;
      const badge = $('originBadge');
      if (badge) {
        const orig = state.dataOrigin || 'SYNTHETIC_SELFTEST';
        if (orig === 'SYNTHETIC_SELFTEST') {
          badge.className = 'origin-badge synth';
          badge.textContent = tr('SYNTH TOK', 'SYNTH STREAM');
        } else if (orig === 'LIVE_BLE_HARDWARE' || orig === 'LIVE_LOCAL_BRIDGE') {
          badge.className = 'origin-badge live';
          badge.textContent = tr('PRAVI BLE', 'LIVE BLE');
        } else {
          badge.className = 'origin-badge imported';
          badge.textContent = tr('UVOŽENO', 'IMPORTED');
        }
      }

      const c4 = extractContact4(lastEp);
      const elecNames = ['TP9', 'AF7', 'AF8', 'TP10'];
      elecNames.forEach((nm, idx) => {
        const dot = $('elecDot' + nm);
        if (dot) dot.className = `elec-dot st-${c4[idx]}`;
        const fitEl = $('fitVal' + nm);
        if (fitEl) {
          const stTxt = c4[idx] === 1 ? tr('DOBRO', 'GOOD') : (c4[idx] === 2 ? tr('SREDNJE', 'OK') : tr('SLABO', 'CHECK'));
          fitEl.textContent = `${c4[idx]} · ${stTxt}`;
        }
      });

      const bat = Number.isFinite(state.headbandBatPct) && state.headbandBatPct > 0
        ? `${Math.round(state.headbandBatPct)}%`
        : (state.dataOrigin === 'SYNTHETIC_SELFTEST' ? '92%' : '--%');
      const srcTag = state.bleConnected
        ? 'LIVE'
        : (state.localBridgeConnected ? 'BRIDGE' : (state.dataOrigin === 'SYNTHETIC_SELFTEST' ? 'SYNTH' : 'FILE'));
      setText('bleTelemetryPill', `BLE: ${srcTag} · ${bat} · 256 Hz`);

      const btnBle = $('btnConnectBle');
      if (btnBle) {
        btnBle.classList.toggle('connected', Boolean(state.bleConnected));
        btnBle.setAttribute('aria-pressed', String(Boolean(state.bleConnected)));
      }
      syncRecordingControls();

      if (!lastEp) return;
      setText('kpiValPsi', fmtNum(lastEp.psi8z, 3));
      setText('kpiSubPsi', `I_8z ${fmtNum(lastEp.i8zSym, 3)} · ${lastEp.verdictCode === 1 ? 'RC*' : 'AC0'}`);
      setText('kpiValMse', fmtNum(lastEp.bmseMean, 3));
      setText('kpiSubMse', `Δ(τ8-τ1) ${fmtSigned(lastEp.mseSlopeT8T1, 3)} · R ${fmtNum(lastEp.mseRatioT8T1, 2)}`);
      setText('kpiValDwpli', fmtNum(lastEp.dwpliAlpha, 3));
      setText('kpiSubDwpli', `p95 ${fmtNum(lastEp.p95Alpha, 3)} · 1-20Hz ${fmtNum(lastEp.dwpli1_20, 3)}`);
      setText('kpiValFnirs', fmtSigned(lastEp.fnirsOxyZ, 2));
      setText('kpiSubFnirs', `ΔHbO₂ ${fmtSigned(lastEp.dHbO2, 2)} · ΔHbR ${fmtSigned(lastEp.dHbR, 2)} µM`);
      const dccPct = Number.isFinite(lastEp.dccBp) ? (lastEp.dccBp / 100).toFixed(1) : '0.0';
      setText('kpiValQuality', dccPct);
      setText('kpiSubQuality', `${lastEp.dccPass ? 'PASS' : tr('ARTEFAKT', 'ARTIFACT')} · HR ${Number.isFinite(lastEp.hr) ? Math.round(lastEp.hr) : '--'}`);
    }

    function renderFullscreenGraphs() {
      if (state.sleepRecording) return;
      const overlay = $('graphFullscreenOverlay');
      if (!overlay || overlay.hidden || !Core || typeof Core.renderGraphToCanvas !== 'function') return;
      GRAPH_IDS.forEach((gid) => {
        const fsCv = $('fsCv' + gid);
        if (!fsCv) return;
        const card = (fsCv.parentElement && fsCv.parentElement !== overlay && fsCv.parentElement.querySelectorAll('canvas').length === 1)
          ? fsCv.parentElement
          : fsCv;
        const visible = state.fsShowAll || state.focusedGraph === gid;
        card.hidden = !visible;
        if (visible) Core.renderGraphToCanvas(fsCv, gid, state, true);
      });
    }

    function renderGraphs() {
      if (state.graphsFrozen || state.sleepRecording) return;
      const lastEp = state.epochs && state.epochs.length ? state.epochs[state.epochs.length - 1] : null;
      if (Core && typeof Core.renderGraphToCanvas === 'function') {
        GRAPH_IDS.forEach((gid) => {
          const cv = $('cv' + gid);
          if (cv) Core.renderGraphToCanvas(cv, gid, state, false);
        });
      }
      if (lastEp) {
        setText('valG1', `${fmtNum(lastEp.fpz50Pct, 1)}% 50Hz · ${lastEp.stateLabel}`);
        setText('valG2', `α ${fmtNum(lastEp.alphaPct, 1)}% · θ ${fmtNum(lastEp.thetaPct, 1)}% · β ${fmtNum(lastEp.betaPct, 1)}%`);
        setText('valG3', `${fmtNum(lastEp.bmseMean, 3)} (Δ ${fmtSigned(lastEp.mseSlopeT8T1, 3)})`);
        setText('valG4', `α ${fmtNum(lastEp.dwpliAlpha, 3)} · p95 ${fmtNum(lastEp.p95Alpha, 3)}`);
        setText('valG5', `Ψ ${fmtNum(lastEp.psi8z, 3)} · M ${fmtNum(lastEp.morton, 3)}`);
        setText('valG6', `HbO2 ${fmtSigned(lastEp.dHbO2, 2)} · OxyZ ${fmtSigned(lastEp.fnirsOxyZ, 2)}`);
        setText('valG7', `HR ${Number.isFinite(lastEp.hr) ? Math.round(lastEp.hr) : '--'} · RMSSD ${Number.isFinite(lastEp.rmssd) ? Math.round(lastEp.rmssd) + 'ms' : '--'}`);
      }
      renderFullscreenGraphs();
    }

    function renderAllUi() {
      if (state.sleepRecording) return;
      updateResponsiveZone();
      renderTopbarAndKpis();
      renderGraphs();
      if (Live3D && typeof Live3D.render === 'function') Live3D.render(state);
    }

    function switchMode(mode) {
      if (!MODES.includes(mode)) return;
      state.mode = mode;
      const root = $('workspaceRoot');
      if (root) {
        root.dataset.activeMode = mode;
        root.classList.toggle('bento-active', mode === 'bento');
      }
      const viewMap = { live: 'viewLive', studio: 'viewStudio', sleep: 'viewSleep', media: 'viewMedia' };
      Object.entries(viewMap).forEach(([m, id]) => {
        const v = $(id);
        if (v) v.hidden = (mode !== m);
      });
      $all('[data-mode]').forEach((btn) => {
        const active = btn.dataset.mode === mode;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      if (!state.sleepRecording && (mode === 'live' || mode === 'bento')) renderAllUi();
    }

    // 1. Mount 3D & Media Tab 5/5
    const mount3d = $('cfhLive3DMount');
    if (mount3d && Live3D && typeof Live3D.buildLive3dCardHtml === 'function') {
      mount3d.innerHTML = Live3D.buildLive3dCardHtml();
      if (typeof Live3D.wireLive3d === 'function') {
        Live3D.wireLive3d(state, { onRecordMarker: (code) => handleManualMarker(code) });
      }
    }
    const mountMedia = $('mediaTabMount');
    if (mountMedia && MediaTab && typeof MediaTab.mountMediaTab === 'function') {
      mediaCtrl = MediaTab.mountMediaTab(mountMedia, {
        isRecordingActive: () => Boolean(state.recordingActive),
        onManualMarker: (lbl) => { if (state.recordingActive) handleManualMarker('M', lbl); }
      });
    }

    // 2. Topbar, BLE, Recording, Modals, Theme & I18n
    $('btnConnectBle')?.addEventListener('click', async () => {
      if (state.bleConnected) Engine.disconnectMuseBle(state, renderAllUi);
      else await Engine.connectRealMuseBle(state, wasmH, renderAllUi, setFitStatus);
    });

    $('btnRecordToggle')?.addEventListener('click', () => {
      if (!state.recordingActive) state.recTimerSec = 0;
      setRecordingState(!state.recordingActive);
    });

    $('btnQuickMarker')?.addEventListener('click', () => {
      if (state.recordingActive) handleManualMarker('M');
    });

    $('btnTopbarMore')?.addEventListener('click', (ev) => {
      const sec = $('topbarSecondary');
      if (!sec) return;
      const open = sec.classList.toggle('is-open');
      ev.currentTarget.setAttribute('aria-expanded', String(open));
    });

    const toggleFitModal = (forceOpen) => {
      const modal = $('fitCheckModal');
      if (!modal) return;
      modal.hidden = typeof forceOpen === 'boolean' ? !forceOpen : !modal.hidden;
      if (!modal.hidden) renderTopbarAndKpis();
    };
    $('btnIosBridge')?.addEventListener('click', () => toggleFitModal(true));
    $('btnFitCheck')?.addEventListener('click', () => toggleFitModal());
    $('btnCloseFitModal')?.addEventListener('click', () => toggleFitModal(false));
    $('btnConnectBridgeNow')?.addEventListener('click', () => {
      const url = $('inpBridgeUrl')?.value || '';
      Engine.connectLocalBridge(state, wasmH, url, renderAllUi, setFitStatus);
    });

    $('btnSimToggle')?.addEventListener('click', () => {
      if (!wasmH) return;
      Engine.loadTxtSessionIntoState(
        state, wasmH, Core.buildSyntheticAthenaTxt(32, 'p1041'),
        'SYNTHETIC_SELFTEST', 'synth_reload_32s', false, renderAllUi
      );
    });

    $('btnImportSession')?.addEventListener('click', () => $('inpImportFile')?.click());
    $('inpImportFile')?.addEventListener('change', async (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (file && wasmH) await Engine.importSessionFile(state, wasmH, file, renderAllUi);
      ev.target.value = '';
    });

    $('btnThemeToggle')?.addEventListener('click', () => {
      state.theme = state.theme === 'oled' ? 'dark' : 'oled';
      renderAllUi();
    });

    function applyLanguage(lang) {
      state.lang = lang;
      if (doc.documentElement) doc.documentElement.lang = lang;
      if (I18n && typeof I18n.setLang === 'function') I18n.setLang(lang);
      ['sl', 'en'].forEach((code) => {
        const b = $(code === 'sl' ? 'btnLangSl' : 'btnLangEn');
        if (b) {
          b.classList.toggle('active', code === lang);
          b.setAttribute('aria-pressed', String(code === lang));
        }
      });
      if (I18n && typeof I18n.applyDomI18n === 'function') I18n.applyDomI18n(doc);
      if (Live3D && typeof Live3D.retranslate === 'function') Live3D.retranslate(state);
      if (mediaCtrl && typeof mediaCtrl.retranslate === 'function') mediaCtrl.retranslate(lang);
      renderAllUi();
    }
    $('btnLangSl')?.addEventListener('click', () => applyLanguage('sl'));
    $('btnLangEn')?.addEventListener('click', () => applyLanguage('en'));

    // 3. Mode Tabs & Keyboard Shortcuts
    $all('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => switchMode(btn.dataset.mode));
    });

    global.addEventListener('keydown', (ev) => {
      const tag = (ev.target && ev.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ev.target && ev.target.isContentEditable)) return;
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.key === 'Escape') {
        const fs = $('graphFullscreenOverlay');
        if (fs && !fs.hidden) fs.hidden = true;
        toggleFitModal(false);
        const dr = $('aiGuideDrawer');
        if (dr) { dr.hidden = true; dr.classList.remove('is-open'); }
        return;
      }
      if (state.sleepRecording) return;
      if (/^[1-5]$/.test(ev.key)) {
        switchMode(MODES[Number(ev.key) - 1]);
      } else if (/^[asdnmASDNM]$/.test(ev.key) && state.recordingActive) {
        handleManualMarker(ev.key.toUpperCase());
      }
    });

    global.addEventListener('resize', () => {
      if (!state.sleepRecording) renderAllUi();
    });

    // 4. Graphs, Fullscreen Overlay & Split Divider
    $('selGraphWindow')?.addEventListener('change', (ev) => {
      state.graphWindowSec = Number(ev.target.value) || 30;
      renderGraphs();
    });

    $('btnFreezeGraphs')?.addEventListener('click', (ev) => {
      state.graphsFrozen = !state.graphsFrozen;
      ev.currentTarget.classList.toggle('active', state.graphsFrozen);
      ev.currentTarget.setAttribute('aria-pressed', String(state.graphsFrozen));
      if (!state.graphsFrozen) renderGraphs();
    });

    const openGraphFs = (gid, showAll) => {
      const overlay = $('graphFullscreenOverlay');
      if (!overlay) return;
      if (gid) state.focusedGraph = gid;
      state.fsShowAll = Boolean(showAll);
      overlay.hidden = false;
      renderFullscreenGraphs();
    };
    $('btnExpandAllGraphs')?.addEventListener('click', () => openGraphFs(state.focusedGraph, true));
    $('btnFsShowAll')?.addEventListener('click', () => openGraphFs(state.focusedGraph, true));
    $('btnCloseGraphFs')?.addEventListener('click', () => {
      const overlay = $('graphFullscreenOverlay');
      if (overlay) overlay.hidden = true;
    });
    $all('[data-open-fs]').forEach((btn) => {
      btn.addEventListener('click', () => openGraphFs(btn.dataset.openFs, false));
    });

    const divider = $('splitDivider');
    const paneAnalytics = $('paneAnalytics');
    if (divider && paneAnalytics) {
      let dragging = false;
      divider.addEventListener('pointerdown', (ev) => {
        dragging = true;
        try { divider.setPointerCapture(ev.pointerId); } catch (_) {}
        ev.preventDefault();
      });
      divider.addEventListener('pointermove', (ev) => {
        if (!dragging || !paneAnalytics.parentElement) return;
        const rect = paneAnalytics.parentElement.getBoundingClientRect();
        if (rect.width <= 0) return;
        const isRight = paneAnalytics.previousElementSibling === divider
          || paneAnalytics.getBoundingClientRect().left >= divider.getBoundingClientRect().left;
        const rawPct = isRight
          ? ((rect.right - ev.clientX) / rect.width) * 100
          : ((ev.clientX - rect.left) / rect.width) * 100;
        const pct = Math.max(18, Math.min(65, rawPct));
        paneAnalytics.style.width = `${pct.toFixed(2)}%`;
        paneAnalytics.style.flexBasis = `${pct.toFixed(2)}%`;
        renderGraphs();
      });
      const endDrag = () => { dragging = false; };
      divider.addEventListener('pointerup', endDrag);
      divider.addEventListener('pointercancel', endDrag);
    }

    // 5. Manual Markers Card
    $all('.manual-mark-trigger[data-mark-code]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.recordingActive) handleManualMarker(btn.dataset.markCode);
      });
    });

    const submitCustomMarker = () => {
      if (!state.recordingActive) return;
      const inp = $('inpCustomMarker');
      const val = (inp && inp.value ? inp.value : '').trim();
      if (!val) { handleManualMarker('M'); return; }
      if (/^(M[1-8]|[DSAMN])$/i.test(val)) handleManualMarker(val.toUpperCase());
      else handleManualMarker('M', val);
      if (inp) inp.value = '';
    };
    $('btnAddCustomMarker')?.addEventListener('click', submitCustomMarker);
    $('inpCustomMarker')?.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); submitCustomMarker(); }
    });

    // 6. Tab 3/5 Blind Experiment Studio
    function appendStudioRow(blk, reveal) {
      const tbody = $('tbodyStudioBlocks');
      if (!tbody) return;
      const trEl = doc.createElement('tr');
      trEl.dataset.slot = blk.slot;
      const label = reveal
        ? `${blk.slot} → ${blk.cond === 'A' ? state.studio.condA : state.studio.condB}`
        : blk.slot;
      [label, fmtNum(blk.psi, 3), fmtNum(blk.mse, 3), fmtNum(blk.dwpli, 3), fmtSigned(blk.oxyZ, 2), `${blk.dccPct.toFixed(1)}%`]
        .forEach((cellTxt) => {
          const td = doc.createElement('td');
          td.textContent = cellTxt;
          trEl.appendChild(td);
        });
      tbody.appendChild(trEl);
    }

    function summarizeRecentBlock(startEpochIdx) {
      const eps = state.epochs || [];
      const slice = eps.slice(startEpochIdx).length ? eps.slice(startEpochIdx) : (eps.length ? [eps[eps.length - 1]] : []);
      if (!slice.length) return { psi: 0, mse: 0, dwpli: 0, oxyZ: 0, dccPct: 0 };
      const avg = (fn) => {
        const vals = slice.map(fn).filter(Number.isFinite);
        return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : NaN;
      };
      return {
        psi: avg((e) => e.psi8z),
        mse: avg((e) => e.bmseMean),
        dwpli: avg((e) => e.dwpliAlpha),
        oxyZ: avg((e) => e.fnirsOxyZ),
        dccPct: avg((e) => (Number.isFinite(e.dccBp) ? e.dccBp / 100 : 0)) || 0
      };
    }

    function stopStudioTimer() {
      if (state.studio.timerId) { clearInterval(state.studio.timerId); state.studio.timerId = null; }
      state.studio.active = false;
    }

    $('btnStudioStart')?.addEventListener('click', () => {
      stopStudioTimer();
      if (Core && typeof Core.engageBiofeedbackHardOff === 'function') {
        Core.engageBiofeedbackHardOff(state, 'BLIND_STUDIO');
      }
      const condA = ($('inpStudioCondA')?.value || 'Pogoj A').trim();
      const condB = ($('inpStudioCondB')?.value || 'Pogoj B').trim();
      const pairsEl = $('inpStudioPairs') || $('selStudioPairs');
      const secEl = $('inpStudioBlockSec') || $('selStudioBlockSec') || $('inpStudioDurSec');
      const pairs = Math.max(1, Math.min(24, parseInt(pairsEl && pairsEl.value, 10) || 3));
      const blockSec = Math.max(1, Math.min(900, parseInt(secEl && secEl.value, 10) || 16));

      const condPool = [];
      for (let p = 0; p < pairs; p++) condPool.push('A', 'B');
      for (let i = condPool.length - 1; i > 0; i--) {
        const j = cryptoRandInt(i + 1);
        [condPool[i], condPool[j]] = [condPool[j], condPool[i]];
      }
      const schedule = condPool.map((cond, idx) => ({
        idx, cond, slot: `SLOT_${String(idx + 1).padStart(2, '0')}`
      }));
      const nonceBytes = new Uint8Array(16);
      if (global.crypto && global.crypto.getRandomValues) global.crypto.getRandomValues(nonceBytes);
      const nonceHex = Array.from(nonceBytes, (b) => b.toString(16).padStart(2, '0')).join('');
      const commitPayload = `CFH_BLIND_V2|${nonceHex}|A=${condA}|B=${condB}|${schedule.map((s) => `${s.slot}:${s.cond}`).join(',')}`;
      const commitmentHmac = sha256String(wasmH, commitPayload);

      state.studio = {
        active: true, blocks: [], schedule, timerId: null, unblinded: false,
        condA, condB, currentIdx: 0, remainingSec: blockSec, blockSec,
        blockStartEpoch: (state.epochs || []).length, commitmentHmac
      };

      const tbody = $('tbodyStudioBlocks');
      if (tbody) tbody.textContent = '';
      setText('studioStatsVerdict', '');
      const btnUnblind = $('btnStudioUnblind');
      if (btnUnblind) btnUnblind.disabled = true;

      const updateStudioHud = () => {
        const cur = state.studio.schedule[state.studio.currentIdx];
        if (!cur) return;
        setText('studioBlindMaskLabel', cur.slot);
        setText('studioBlockCountdown', fmtMmSs(state.studio.remainingSec));
        setText('studioProgressText', `${cur.slot} (${state.studio.currentIdx + 1}/${schedule.length}) · HMAC ${commitmentHmac.slice(0, 14)}…`);
        const cue = $('studioVisualCueBox');
        if (cue) {
          cue.dataset.slot = cur.slot;
          cue.textContent = `${cur.slot} · ${fmtMmSs(state.studio.remainingSec)}`;
        }
      };

      updateStudioHud();
      state.studio.timerId = setInterval(() => {
        state.studio.remainingSec--;
        if (state.studio.remainingSec > 0) {
          updateStudioHud();
          return;
        }
        const cur = state.studio.schedule[state.studio.currentIdx];
        const metrics = summarizeRecentBlock(state.studio.blockStartEpoch);
        const rec = { ...cur, ...metrics };
        state.studio.blocks.push(rec);
        appendStudioRow(rec, false);

        state.studio.currentIdx++;
        if (state.studio.currentIdx >= state.studio.schedule.length) {
          stopStudioTimer();
          setText('studioBlockCountdown', '00:00');
          setText('studioProgressText', `${tr('Končano', 'Completed')} (${state.studio.blocks.length}) · HMAC ${commitmentHmac.slice(0, 16)}…`);
          setText('studioVisualCueBox', tr('BLOKI ZAKLJUČENI — PRIPRAVLJENO NA RAZKRITJE', 'BLOCKS COMPLETE — READY TO UNBLIND'));
          if (btnUnblind) btnUnblind.disabled = false;
        } else {
          state.studio.remainingSec = state.studio.blockSec;
          state.studio.blockStartEpoch = (state.epochs || []).length;
          updateStudioHud();
        }
      }, 1000);
    });

    $('btnStudioAbort')?.addEventListener('click', () => {
      stopStudioTimer();
      setText('studioVisualCueBox', tr('PREKINJENO', 'ABORTED'));
      if (state.studio.blocks.length >= 2) {
        const btnUnblind = $('btnStudioUnblind');
        if (btnUnblind) btnUnblind.disabled = false;
      }
    });

    $('btnStudioUnblind')?.addEventListener('click', () => {
      if (!state.studio.blocks.length) return;
      stopStudioTimer();
      state.studio.unblinded = true;
      state.studio.condA = state.studio.condA || ($('inpStudioCondA')?.value || 'Pogoj A').trim();
      state.studio.condB = state.studio.condB || ($('inpStudioCondB')?.value || 'Pogoj B').trim();

      const tbody = $('tbodyStudioBlocks');
      if (tbody) {
        tbody.textContent = '';
        state.studio.blocks.forEach((b) => appendStudioRow(b, true));
      }
      const valsA = state.studio.blocks.filter((b) => b.cond === 'A').map((b) => b.psi).filter(Number.isFinite);
      const valsB = state.studio.blocks.filter((b) => b.cond === 'B').map((b) => b.psi).filter(Number.isFinite);
      const cdRaw = ExpStats && typeof ExpStats.cliffsDelta === 'function' ? ExpStats.cliffsDelta(valsA, valsB) : NaN;
      const cliffD = typeof cdRaw === 'number' ? cdRaw : Number(cdRaw && (cdRaw.delta ?? cdRaw.d));
      const pRaw = ExpStats && typeof ExpStats.exactOrBlockPermutationTwoSidedP === 'function'
        ? ExpStats.exactOrBlockPermutationTwoSidedP(valsA, valsB)
        : NaN;
      const pVal = typeof pRaw === 'number' ? pRaw : Number(pRaw && (pRaw.pValue ?? pRaw.p));
      const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : NaN);
      const verdict = (Number.isFinite(pVal) && pVal < 0.05)
        ? tr('KANDIDAT RAZLIKE POD AC0 (p < 0.05)', 'CANDIDATE DIFFERENCE UNDER AC0 (p < 0.05)')
        : tr('AC0 NI ZAVRNJEN (ni značilne razlike)', 'AC0 NOT REJECTED (null stands)');

      setText(
        'studioStatsVerdict',
        `${state.studio.condA} (n=${valsA.length}, Ψ=${fmtNum(mean(valsA), 3)}) vs ${state.studio.condB} (n=${valsB.length}, Ψ=${fmtNum(mean(valsB), 3)}) · Cliff δ=${fmtNum(cliffD, 3)} · p=${fmtNum(pVal, 4)} · ${verdict} · SHA-256=${state.studio.commitmentHmac}`
      );
    });

    // 7. Tab 4/5 0-Hz Sleep Recorder
    function updateSleepLockSummary() {
      const bat = Number.isFinite(state.headbandBatPct) ? `${Math.round(state.headbandBatPct)}%` : '--%';
      const mins = Math.floor((state.recTimerSec || 0) / 60);
      setText('sleepLockSummary', `0-Hz SLEEP · ${mins} min · PKT ${state.walPacketsCount || 0} · BAT ${bat}`);
    }

    async function enterSleepOledLock() {
      if (Live3D && typeof Live3D.stopAutoRotate === 'function') Live3D.stopAutoRotate(state);
      if (doc.body) doc.body.classList.add('mode-sleep-locked');
      const lockEl = $('sleepOledLock');
      if (lockEl) lockEl.hidden = false;
      if (typeof doc.getAnimations === 'function') {
        doc.getAnimations().forEach((a) => { try { a.pause(); } catch (_) {} });
      }
      state.sleepRafCallsDuringSleep = 0;
      state.sleepCanvasDrawsDuringSleep = 0;
      state.sleepDspCallsDuringSleep = 0;
      state.sleepRecording = true;
      updateResponsiveZone();
      updateSleepLockSummary();

      if (global.navigator && global.navigator.wakeLock && typeof global.navigator.wakeLock.request === 'function') {
        try { state._wakeLock = await global.navigator.wakeLock.request('screen'); } catch (_) {}
      }
      if (state._sleepTimeoutId) clearTimeout(state._sleepTimeoutId);
      const scheduleMinuteTick = () => {
        state._sleepTimeoutId = setTimeout(() => {
          if (!state.sleepRecording) return;
          updateSleepLockSummary();
          scheduleMinuteTick();
        }, 60000);
      };
      scheduleMinuteTick();
    }

    async function exitSleepOledLock() {
      state.sleepRecording = false;
      if (state._sleepTimeoutId) { clearTimeout(state._sleepTimeoutId); state._sleepTimeoutId = null; }
      if (state._wakeLock) {
        try { await state._wakeLock.release(); } catch (_) {}
        state._wakeLock = null;
      }
      if (doc.body) doc.body.classList.remove('mode-sleep-locked');
      const lockEl = $('sleepOledLock');
      if (lockEl) lockEl.hidden = true;
      renderAllUi();
    }

    $('btnStartSleepRec')?.addEventListener('click', () => {
      state.preset = 'p21';
      state.useL1 = false;
      setRecordingState(true);
      enterSleepOledLock();
    });
    $('btnEngageSleepOled')?.addEventListener('click', () => enterSleepOledLock());
    $('btnStopSleepRec')?.addEventListener('click', () => {
      setRecordingState(false);
      exitSleepOledLock();
    });
    $('btnUnlockSleepOled')?.addEventListener('dblclick', () => exitSleepOledLock());
    $('btnUnlockSleepOled')?.addEventListener('click', () => {
      const now = Date.now();
      if (now - lastUnlockClickMs < 650) { lastUnlockClickMs = 0; exitSleepOledLock(); }
      else lastUnlockClickMs = now;
    });

    // 8. 6 Deterministic Session Exports & Reset
    $all('[data-export-fmt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!wasmH) return;
        const res = Engine.exportSessionFormat(state, wasmH, btn.dataset.exportFmt);
        if (res) setText('exportSha256Line', `SHA-256: ${res.sha256} (${res.filename})`);
      });
    });

    $('btnResetSession')?.addEventListener('click', () => {
      stopStudioTimer();
      setRecordingState(false);
      state.recTimerSec = 0;
      state.markers = [];
      const listEl = $('markerLogList');
      if (listEl) listEl.textContent = '';
      setText('markerCountPill', '0');
      setText('recTimerPill', '00:00');
      setText('exportSha256Line', '');
      if (wasmH) {
        Engine.loadTxtSessionIntoState(
          state, wasmH, Core.buildSyntheticAthenaTxt(32, 'p1041'),
          'SYNTHETIC_SELFTEST', 'synth_reset_32s', false, renderAllUi
        );
      }
    });

    // 9. AI Vodnik Drawer
    const setAiDrawer = (open) => {
      const dr = $('aiGuideDrawer');
      if (!dr) return;
      dr.hidden = !open;
      dr.classList.toggle('is-open', open);
    };
    $('btnAiGuide')?.addEventListener('click', () => {
      const dr = $('aiGuideDrawer');
      setAiDrawer(dr ? dr.hidden : true);
    });
    $('btnCloseAiGuide')?.addEventListener('click', () => setAiDrawer(false));

    async function askGuideQuestion(rawQ) {
      const question = String(rawQ || '').trim();
      if (!question) return;
      setAiDrawer(true);
      const box = $('aiMessagesBox');
      const pushMsg = (cls, txt) => {
        if (!box) return;
        const div = doc.createElement('div');
        div.className = `ai-msg ${cls}`;
        div.textContent = txt;
        box.appendChild(div);
        box.scrollTop = box.scrollHeight;
      };
      pushMsg('ai-msg-user', question);
      if (!RoseGuide || typeof RoseGuide.askAiGuide !== 'function') return;
      const res = await Promise.resolve(RoseGuide.askAiGuide({
        question, appState: state, focusedGraphId: state.focusedGraph || 'G1',
        dialogMode: 'HELPER', onlineEnabled: false
      }));
      const reply = typeof res === 'string' ? res : String((res && (res.answer ?? res.reply ?? res.text)) || '');
      pushMsg('ai-msg-assistant', reply);
    }

    $all('[data-ai-topic]').forEach((btn) => {
      btn.addEventListener('click', () => askGuideQuestion(btn.dataset.aiTopic || btn.textContent));
    });
    $('btnSendAiQuery')?.addEventListener('click', () => {
      const inp = $('inpAiQuery');
      if (!inp) return;
      const q = inp.value;
      inp.value = '';
      askGuideQuestion(q);
    });
    $('inpAiQuery')?.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' && !ev.shiftKey) {
        ev.preventDefault();
        $('btnSendAiQuery')?.click();
      }
    });

    // 10. WASM Init, Boot Stream & Arena Probes
    updateResponsiveZone();
    switchMode(state.mode);
    syncRecordingControls();

    try {
      await Core.initWasm(state);
      state.wasmReady = true;
      wasmH = Core.makeWasmHelpers(state);
      activeWasmH = wasmH;
      setText('wasmStatusPill', 'WASM 0x00010002 ✓');
      Engine.installIosNativeBridge(state, wasmH, renderAllUi, switchMode);
      Engine.loadTxtSessionIntoState(
        state, wasmH, Core.buildSyntheticAthenaTxt(32, 'p1041'),
        'SYNTHETIC_SELFTEST', 'synth_boot_32s', false, renderAllUi
      );
    } catch (err) {
      setText('wasmStatusPill', 'WASM ERR');
    }

    global.__cfhGenerateAllExports = (fmt) => {
      if (!activeState || !activeWasmH) return null;
      if (fmt) return Engine.exportSessionFormat(activeState, activeWasmH, fmt);
      return Core.buildDeterministicExports(activeState, activeWasmH);
    };

    const getMediaCounts = () => {
      if (mediaCtrl) {
        if (typeof mediaCtrl.getCounts === 'function') return mediaCtrl.getCounts();
        if (typeof mediaCtrl.getMediaCounts === 'function') return mediaCtrl.getMediaCounts();
        if (mediaCtrl.counts) return mediaCtrl.counts;
      }
      return { links: $all('#mediaTabMount a[href]').length };
    };

    const probeDef = {
      wasmReady: () => Boolean(state.wasmReady),
      dataOrigin: () => state.dataOrigin || 'UNKNOWN',
      zone: () => (doc.documentElement && doc.documentElement.dataset.zone) || state.zone || 'desktop-split',
      embeddedIframes: () => (doc ? doc.getElementsByTagName('iframe').length : 0),
      sleepRecording: () => Boolean(state.sleepRecording),
      sleepRafCalls: () => state.sleepRafCallsDuringSleep || 0,
      sleepCanvasDraws: () => state.sleepCanvasDrawsDuringSleep || 0,
      sleepDspCalls: () => state.sleepDspCallsDuringSleep || 0,
      activeCssAnimations: () => (doc && typeof doc.getAnimations === 'function'
        ? doc.getAnimations().filter((a) => a.playState === 'running').length : 0),
      mediaCounts: () => getMediaCounts(),
      lang: () => getLang()
    };
    const arenaProbe = {};
    Object.keys(probeDef).forEach((k) => {
      Object.defineProperty(arenaProbe, k, { enumerable: true, configurable: true, get: probeDef[k] });
    });
    global.__CFH_ARENA_PROBE__ = arenaProbe;

    mountedApi = { state, switchMode, renderAllUi, handleManualMarker, enterSleepOledLock, exitSleepOledLock };
    return mountedApi;
  }

  global.CFHUnifiedApp = { mountUnifiedApp };

  if (doc) {
    if (doc.readyState === 'loading') {
      doc.addEventListener('DOMContentLoaded', () => mountUnifiedApp({ layoutType: 'Unified_V2' }), { once: true });
    } else {
      mountUnifiedApp({ layoutType: 'Unified_V2' });
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
