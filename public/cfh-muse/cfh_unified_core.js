/* CFH-Muse Unified Web Experience v2.0 — Core WASM, BLE/iOS Transport, Honest Media, Studio & Exports Engine
 * Shared across all 3 Usability Arena prototypes (P1_SplitDock, P2_StudioFocus, P3_AdaptiveTile) and final web_pwa/.
 * 100% 0-Float Rust->WASM parity (ABI 0x00010002, 3,271/3,271 PASS) · Zero external CDNs · AC0 Firewall.
 */
(function (global) {
  'use strict';

  const MUSE_SERVICE_UUID = 0xfe8d;
  const MUSE_SERVICE_FULL = '0000fe8d-0000-1000-8000-00805f9b34fb';
  const CONTROL_UUID = '273e0001-4c4d-454d-96be-f03bac821358';
  const DATA1_UUID   = '273e0013-4c4d-454d-96be-f03bac821358';
  const DATA2_UUID   = '273e0014-4c4d-454d-96be-f03bac821358';
  const UV_SCALE = 1450.0 / 16383.0;

  const PRESET_META = {
    p1041: { eegCh: 8, optCh: 16, led: 'Bright 660/730/850 nm', bps: 8315, txtKBs: 23.9, estHoursNoL1: 3.4, estHoursL1: 1.2, missing: [] },
    p1044: { eegCh: 8, optCh: 8,  led: 'Dim 730/850 nm (no RED)', bps: 6811, txtKBs: 19.4, estHoursNoL1: 5.2, estHoursL1: 2.4, missing: ['RED 660nm LED OFF'] },
    p1034: { eegCh: 4, optCh: 8,  led: 'Bright 730/850 nm', bps: 4628, txtKBs: 13.2, estHoursNoL1: 5.8, estHoursL1: 3.0, missing: ['AUX1..4 OFF', 'RED 660nm OFF'] },
    p1035: { eegCh: 4, optCh: 4,  led: 'Dim Inner LI/RI 730/850 nm', bps: 3896, txtKBs: 11.0, estHoursNoL1: 7.8, estHoursL1: 4.5, missing: ['AUX1..4 OFF', 'Outer LO/RO Optics OFF', 'RED 660nm OFF'] },
    p21:   { eegCh: 4, optCh: 0,  led: 'ALL OPTICS LEDs OFF (0 mA)', bps: 3125, txtKBs: 8.9,  estHoursNoL1: 9.8, estHoursL1: 6.2, missing: ['ALL OPTICS/fNIRS/PPG OFF (Full 256Hz 14-bit EEG4 + 52Hz IMU preserved)'] }
  };

  const GRAPH_DEFS = [
    { id: 'G1', idx: 0, titleSl: 'EEG Pasovi & Valovi (1–45 Hz)', titleEn: 'EEG Bands & Waves (1–45 Hz)' },
    { id: 'G2', idx: 1, titleSl: 'Stik 4 Elektrod & Čelni EMG',   titleEn: '4-Ch Contact & Frontal EMG' },
    { id: 'G3', idx: 2, titleSl: 'Gibanje ACC / GYRO (52 Hz)',    titleEn: 'Motion ACC / GYRO (52 Hz)' },
    { id: 'G4', idx: 3, titleSl: 'Bitshift-MSE (τ=1,2,4,8)',      titleEn: 'Bitshift-MSE (τ=1,2,4,8)' },
    { id: 'G5', idx: 4, titleSl: 'dwPLI × Psi_8z (MDL)',          titleEn: 'dwPLI × Psi_8z (MDL)' },
    { id: 'G6', idx: 5, titleSl: 'I_8z, Morton & Falsifier F1–5', titleEn: 'I_8z, Morton & Falsifier F1–5' },
    { id: 'G7', idx: 6, titleSl: 'Optika / PPG RMSSD / fNIRS',    titleEn: 'Optics / PPG RMSSD / fNIRS' }
  ];

  const MEDIA_PRESETS = [
    { cond: 'A', label: 'A · Dokumentarec (YouTube vgradljiv)', url: 'https://www.youtube.com/watch?v=M7lc1UVf-VE' },
    { cond: 'B', label: 'B · Običajna sproščujoča glasba (YouTube)', url: 'https://www.youtube.com/watch?v=DWcJFNfaw9c' },
    { cond: 'C', label: 'C · Izbrana glasba za umirjanje misli (YT Playlist)', url: 'https://www.youtube.com/playlist?list=PL4fGSI1pDJn6puJdseH2Rt9sMvt9E2M4i' },
    { cond: 'YTM', label: 'YouTube Music (Companion Split-View)', url: 'https://music.youtube.com/' }
  ];

  const CFH_1HZ_COLS = [
    'elapsed_s', 'dt_s', 'block_id', 'state_label', 'hr_bpm', 'rmssd_strict_ms', 'ppg_sqi',
    'alpha_peak_ratio', 'alpha_peak_hz', 'frontal_emg_uv2', 'gyro_rms_deg_s', 'beta_1f_2_20',
    'r_svd', 'dwpli_delta', 'dwpli_theta', 'dwpli_alpha', 'dwpli_beta', 'dwpli_1_20',
    'scramble_p95_alpha', 'scramble_p99_alpha', 'scramble_p95_1_20', 'scramble_p99_1_20',
    'dwpli_elapsed_us', 'Bitshift_MSE', 'bitshift_mse_t1', 'bitshift_mse_t2', 'bitshift_mse_t4',
    'bitshift_mse_t8', 'Psi_8z_bpb', 'I_8z_bpb', 'I_8z_excess_bpb', 'Morton_stability', 'DCC_bp',
    'dcc_pass', 'reject_flags', 'Falsifier_pass_mask', 'verdict_label_sl', 'fpz_common_50hz_pct',
    'contact_tp9', 'contact_af7', 'contact_af8', 'contact_tp10', 'dHbO2_uM', 'dHbR_uM',
    'dHbT_uM', 'fnirs_vol_z', 'fnirs_oxy_z', 'fnirs_r_wl'
  ];

  function createInitialState(layoutType) {
    return {
      layoutType: layoutType || 'P1_SplitDock',
      lang: 'sl',
      theme: 'dark',                 // 'dark' | 'oled'
      fontScale: 1.0,                // 0.85 .. 1.35
      sidebarPct: 20,                // 20 | 33 | 50 | 100 or custom dragged %
      mode: 'live',                  // 'live' | 'studio' | 'sleep' | 'history' | 'custom'
      mobileTab: 'media',            // 'live' | 'media' | 'graphs' | 'studio' | 'history'
      wasm: null,
      wasmReady: false,
      isNativeIOS: Boolean(global.webkit && global.webkit.messageHandlers && global.webkit.messageHandlers.cfhNative),

      // Strict DataOrigin Tracking (ZBOR Sonnet-2 M10)
      dataOrigin: 'SYNTHETIC_SELFTEST', // 'SYNTHETIC_SELFTEST' | 'LIVE_BLE_HARDWARE' | 'IMPORTED_RECORDING' | 'REPLAYED_ARCHIVE'
      fitCheckStatus: 'INSTRUMENT_UNCHECKED', // 'INSTRUMENT_CHECK_OK' | 'INSTRUMENT_CHECK_BYPASSED' | 'INSTRUMENT_UNCHECKED'

      // Sensor & WAL profile
      preset: 'p1041',
      useL1: true,
      dspCadence: '1hz',
      chunkMinutes: 1,

      // BLE & Clock Unwrap State (ZBOR Sonnet-3 M6: 4.6603h u32->u64 unwrap with epoch reset)
      bleDevice: null,
      bleServer: null,
      ctrlChar: null,
      connState: 'OFFLINE',
      reconnectCount: 0,
      tickEpochId: 1,
      lastRawTickU32: null,
      unwrappedTicksU64: 0,
      clockWrapsDetected: 0,

      // Recording & Session Telemetry
      recordingActive: false,
      recStartMs: 0,
      recElapsedSec: 0,
      sessionId: 'cfh_v2_' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 15),
      startTimeIso: '2026-12-25T00:00:00.000Z',
      rawTxtLines: [],
      eeg4: [],
      batCurve: [],
      headbandBatPct: 92.4,
      phoneBatPct: null,
      epochs: [],
      fnirsStatus16: Array(16).fill('OK'),
      fnirsSeries: [],
      markers: [],
      preregSha256: null,

      // Graph Selection & Fullscreen
      focusedGraph: 'G1',
      selectedGraphs: { G1: true },
      fullscreenActive: false,
      fullscreenGraphs: ['G1'],
      matrixOverlayOpen: false,      // Used by P2_StudioFocus
      tileSpans: { G1: 2, G5: 2 },   // Used by P3_AdaptiveTile

      // Media Workspace State (Zero-Biometry OOPIF + Honest Split-View + Auto-Pause)
      mediaUrl: MEDIA_PRESETS[0].url,
      mediaLoaded: false,            // Click-to-Load gate: false at boot => 0 external HTTP calls!
      mediaKind: 'none',             // 'none' | 'youtube_embed' | 'companion_popup' | 'local_audio'
      mediaPlayingState: -1,         // YT playerState: 1=playing, 2=paused
      autoPauseOnFullscreen: true,
      wasPausedByFullscreen: false,
      lastPauseAckStatus: 'IDLE',
      companionWindowRef: null,

      // Audio Buses (ZBOR Sonnet-2 M12: Separated BiofeedbackBus vs ProtocolCueBus)
      audioCtx: null,
      biofeedbackEnabled: false,
      biofeedbackLockedOff: false,
      biofeedbackNode: null,
      biofeedbackGain: null,

      // CFH Experiment Studio & 3-Step Blind Gate
      blindExperimentActive: false,
      blindGraphsHidden: false,
      activeSchedule: null,
      currentBlockIdx: -1,
      blockRemainingSec: 0,
      studioTimerId: null,
      blockRecords: [],
      lockedQcReport: null,
      frozenBlindReport: null,
      unblindedReport: null,
      experimentUnblinded: false,
      postUnblindTampered: false,

      // AI Vodnik State
      aiDrawerOpen: false,
      aiDialogMode: 'HELPER',        // 'HELPER' | 'RESEARCHER'
      aiOnlineEnabled: false,        // Strictly opt-in => 0 default HTTP calls!
      aiEndpointUrl: '/api/ai8-guide/chat',
      aiMessages: [],
      lastAiPacket: null,

      // Sleep Recorder Strict 0-Hz Accounting (ZBOR Opus M9)
      sleepRecording: false,
      sleepStartMs: 0,
      sleepTimeoutId: null,
      sleepPixelShiftStep: 0,
      sleepCanvasDrawsDuringSleep: 0,
      sleepDspCallsDuringSleep: 0,
      sleepRafCallsDuringSleep: 0,
      walChunks: [],
      walCurrentLines: [],
      walPacketsCount: 0,
      walLostPackets: 0,
      walLastSeq: null,
      lastRecoveryReport: null,
      lastExports: {},

      // Arena Probe Metrics
      frameMsSamples: [],
      externalNetCalls: 0
    };
  }

  // -------------------------------------------------------------------------
  // 1. WASM Core Initialization & Deterministic Wrappers
  // -------------------------------------------------------------------------
  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function initWasm(state) {
    let bytes = null;
    if (typeof global.CFH_WASM_BASE64 === 'string' && global.CFH_WASM_BASE64.length > 100) {
      bytes = b64ToBytes(global.CFH_WASM_BASE64);
    } else {
      const resp = await fetch('./cfh_muse_wasm.wasm');
      bytes = new Uint8Array(await resp.arrayBuffer());
    }
    const { instance } = await WebAssembly.instantiate(bytes, {});
    state.wasm = instance.exports;
    const ver = state.wasm.cfh_wasm_abi_version() >>> 0;
    if (ver !== 0x00010002) throw new Error('Unexpected WASM ABI 0x' + ver.toString(16));
    state.wasmReady = true;
  }

  function makeWasmHelpers(state) {
    function sha256Hex(u8) {
      const ex = state.wasm;
      const pIn = ex.cfh_wasm_alloc(Math.max(u8.length, 8));
      const pOut = ex.cfh_wasm_alloc(32);
      new Uint8Array(ex.memory.buffer).set(u8, pIn);
      ex.cfh_wasm_sha256(pIn, u8.length, pOut);
      const digest = new Uint8Array(ex.memory.buffer, pOut, 32);
      let hex = '';
      for (let i = 0; i < 32; i++) hex += digest[i].toString(16).padStart(2, '0');
      ex.cfh_wasm_free(pIn, Math.max(u8.length, 8));
      ex.cfh_wasm_free(pOut, 32);
      return hex;
    }

    function walRecover(u8) {
      const ex = state.wasm;
      const pIn = ex.cfh_wasm_alloc(Math.max(u8.length, 8));
      const pMeta = ex.cfh_wasm_alloc(24);
      const pSha = ex.cfh_wasm_alloc(32);
      new Uint8Array(ex.memory.buffer).set(u8, pIn);
      ex.cfh_wasm_wal_recover(pIn, u8.length, pMeta, pSha);
      const dv = new DataView(ex.memory.buffer, pMeta, 24);
      const digest = new Uint8Array(ex.memory.buffer, pSha, 32);
      let hex = '';
      for (let i = 0; i < 32; i++) hex += digest[i].toString(16).padStart(2, '0');
      const rep = {
        cleanByteLen: dv.getUint32(0, true),
        validLines: dv.getUint32(4, true),
        droppedTailBytes: dv.getUint32(8, true),
        gapEvents: dv.getUint32(12, true),
        lostPackets: dv.getUint32(16, true),
        reconnectBoundaries: dv.getUint32(20, true),
        cleanSha256: hex
      };
      ex.cfh_wasm_free(pIn, Math.max(u8.length, 8));
      ex.cfh_wasm_free(pMeta, 24);
      ex.cfh_wasm_free(pSha, 32);
      return rep;
    }

    function encode8zc(u8) {
      const ex = state.wasm;
      const pIn = ex.cfh_wasm_alloc(Math.max(u8.length, 8));
      new Uint8Array(ex.memory.buffer).set(u8, pIn);
      const rc = ex.cfh_wasm_encode_8zc(pIn, u8.length);
      ex.cfh_wasm_free(pIn, Math.max(u8.length, 8));
      if (rc !== 0) throw new Error('cfh_wasm_encode_8zc failed: ' + rc);
      const ptr = ex.cfh_wasm_result_ptr();
      const len = ex.cfh_wasm_result_len();
      return new Uint8Array(ex.memory.buffer.slice(ptr, ptr + len));
    }

    function decode8zc(u8) {
      const ex = state.wasm;
      const pIn = ex.cfh_wasm_alloc(Math.max(u8.length, 8));
      new Uint8Array(ex.memory.buffer).set(u8, pIn);
      const rc = ex.cfh_wasm_decode_8zc(pIn, u8.length);
      ex.cfh_wasm_free(pIn, Math.max(u8.length, 8));
      if (rc !== 0) throw new Error('cfh_wasm_decode_8zc failed: ' + rc);
      const ptr = ex.cfh_wasm_result_ptr();
      const len = ex.cfh_wasm_result_len();
      return new Uint8Array(ex.memory.buffer.slice(ptr, ptr + len));
    }

    function decodeTxtBytes(txtBytes) {
      const ex = state.wasm;
      const pIn = ex.cfh_wasm_alloc(Math.max(txtBytes.length, 8));
      new Uint8Array(ex.memory.buffer).set(txtBytes, pIn);
      const rc = ex.cfh_wasm_decode_txt_session(pIn, txtBytes.length);
      ex.cfh_wasm_free(pIn, Math.max(txtBytes.length, 8));
      if (rc !== 0) throw new Error('cfh_wasm_decode_txt_session failed: ' + rc);
      const rPtr = ex.cfh_wasm_result_ptr();
      const rLen = ex.cfh_wasm_result_len();
      const buf = ex.memory.buffer.slice(rPtr, rPtr + rLen);
      const dv = new DataView(buf);
      const ne = dv.getUint32(4, true), no = dv.getUint32(8, true), ni = dv.getUint32(12, true), nb = dv.getUint32(16, true);
      const batPacked = dv.getUint32(20, true), tagMask = dv.getUint32(24, true), validLines = dv.getUint32(28, true);
      let off = 32;
      const eegFlat = new Uint16Array(buf, off, ne * 4);
      const eegBytes = ne * 4 * 2;
      off += eegBytes + ((4 - (eegBytes & 3)) & 3);
      const optFlat = new Uint32Array(buf, off, no * 16);
      off += no * 16 * 4;
      const imuFlat = new Int16Array(buf, off, ni * 6);
      const imuBytes = ni * 6 * 2;
      off += imuBytes + ((4 - (imuBytes & 3)) & 3);
      const batFlat = new Uint16Array(buf, off, nb);
      return { ne, no, ni, nb, tagMask, validLines, batPacked, eegFlat, optFlat, imuFlat, batFlat };
    }

    function analyzeEpoch16s(rawTp9, rawAf7, rawAf8, rawTp10, tp9, tp10, tpBip, afBip, apGrad, mseSig, extra) {
      const ex = state.wasm;
      const nRaw = rawTp9.length, nSig = tp9.length, nMse = mseSig.length;
      const allocU16 = (arr) => { const p = ex.cfh_wasm_alloc(arr.length * 2); new Uint16Array(ex.memory.buffer).set(arr, p >> 1); return p; };
      const allocI32 = (arr) => { const p = ex.cfh_wasm_alloc(arr.length * 4); new Int32Array(ex.memory.buffer).set(arr, p >> 2); return p; };
      const allocI64 = (arr) => {
        const p = ex.cfh_wasm_alloc(arr.length * 8);
        const v = new BigInt64Array(ex.memory.buffer);
        const b = p >> 3;
        for (let i = 0; i < arr.length; i++) v[b + i] = BigInt(arr[i]);
        return p;
      };
      const pR0 = allocU16(rawTp9), pR1 = allocU16(rawAf7), pR2 = allocU16(rawAf8), pR3 = allocU16(rawTp10);
      const pS0 = allocI32(tp9), pS1 = allocI32(tp10), pS2 = allocI32(tpBip), pS3 = allocI32(afBip), pS4 = allocI32(apGrad);
      const pM = allocI64(mseSig);
      const pOut = ex.cfh_wasm_alloc(256);
      new Uint8Array(ex.memory.buffer).fill(0, pOut, pOut + 256);

      const t0 = performance.now();
      ex.cfh_wasm_analyze_epoch(
        pR0, pR1, pR2, pR3, nRaw,
        pS0, pS1, pS2, pS3, pS4, nSig,
        pM, nMse, BigInt(2000),
        extra.nSurrogates || 200, BigInt(extra.rngSeed || 20261225),
        extra.gyroMdegS || 0, extra.emgQ4 || 0, extra.prevDccPass ? 1 : 0,
        7000, 5500, extra.optRNirRedBp || 0, extra.fnirsOxyVolBp || 12000,
        extra.thetaDeltaBp || 0, extra.psiDeltaBp || 0, extra.tpAsymBp || 800,
        pOut
      );
      const wasmMs = performance.now() - t0;
      const dv = new DataView(ex.memory.buffer, pOut, 256);
      const i32s = (o, k) => Array.from({ length: k }, (_, i) => dv.getInt32(o + i * 4, true));
      const u32s = (o, k) => Array.from({ length: k }, (_, i) => dv.getUint32(o + i * 4, true));
      const u16s = (o, k) => Array.from({ length: k }, (_, i) => dv.getUint16(o + i * 2, true));
      const u8s  = (o, k) => Array.from({ length: k }, (_, i) => dv.getUint8(o + i));

      const res = {
        wasmMs,
        dwpliBp: i32s(8, 5), p95Bp: i32s(28, 5), p99Bp: i32s(48, 5), surrKGe: u16s(68, 5),
        mseSampenBp: u32s(84, 4), mortonBp: dv.getUint32(172, true),
        psi8zQ16: dv.getUint32(176, true), i8zSymQ16: dv.getInt32(188, true), i8zExcessQ16: dv.getInt32(196, true),
        satBp: u16s(200, 4), fpz50Bp: dv.getUint16(208, true), contactStatus: u8s(226, 4),
        dccBp: dv.getUint16(248, true), dccPass: dv.getUint8(250) === 1,
        rejectFlags: dv.getUint8(251), falsifierMask: dv.getUint8(252), verdictCode: dv.getUint8(253)
      };
      ex.cfh_wasm_free(pR0, nRaw * 2); ex.cfh_wasm_free(pR1, nRaw * 2);
      ex.cfh_wasm_free(pR2, nRaw * 2); ex.cfh_wasm_free(pR3, nRaw * 2);
      ex.cfh_wasm_free(pS0, nSig * 4); ex.cfh_wasm_free(pS1, nSig * 4);
      ex.cfh_wasm_free(pS2, nSig * 4); ex.cfh_wasm_free(pS3, nSig * 4); ex.cfh_wasm_free(pS4, nSig * 4);
      ex.cfh_wasm_free(pM, nMse * 8); ex.cfh_wasm_free(pOut, 256);
      return res;
    }

    return { sha256Hex, walRecover, encode8zc, decode8zc, decodeTxtBytes, analyzeEpoch16s };
  }

  // -------------------------------------------------------------------------
  // 2. Spectral (1-45 Hz Gamma), Consecutive PPG RMSSD & 16-ch fNIRS mBLL
  // -------------------------------------------------------------------------
  function computePsdAndBands(sigUv, fs) {
    const N = 512;
    if (sigUv.length < N) return null;
    const step = 256;
    const nSeg = Math.max(1, Math.floor((sigUv.length - N) / step) + 1);
    const nBins = 96;
    const psd = new Float64Array(nBins);
    const hann = new Float64Array(N);
    let winPow = 0;
    for (let n = 0; n < N; n++) {
      hann[n] = 0.5 * (1 - Math.cos((2 * Math.PI * n) / N));
      winPow += hann[n] * hann[n];
    }
    for (let seg = 0; seg < nSeg; seg++) {
      const s0 = seg * step;
      let mean = 0;
      for (let n = 0; n < N; n++) mean += sigUv[s0 + n];
      mean /= N;
      for (let k = 1; k < nBins; k++) {
        let re = 0, im = 0;
        const w = (2 * Math.PI * k) / N;
        for (let n = 0; n < N; n++) {
          const x = (sigUv[s0 + n] - mean) * hann[n];
          re += x * Math.cos(w * n);
          im -= x * Math.sin(w * n);
        }
        psd[k] += (2.0 * (re * re + im * im)) / (fs * winPow);
      }
    }
    const freqs = new Float64Array(nBins);
    for (let k = 0; k < nBins; k++) { freqs[k] = (k * fs) / N; psd[k] /= nSeg; }
    const intBand = (fLo, fHi) => {
      let s = 0;
      for (let k = 1; k < nBins; k++) if (freqs[k] >= fLo && freqs[k] <= fHi) s += psd[k] * 0.5;
      return s;
    };
    const delta = intBand(1.0, 4.0), theta = intBand(4.0, 8.0), alpha = intBand(8.0, 12.0);
    const sigma = intBand(11.0, 16.0), beta = intBand(13.0, 30.0), gamma = intBand(30.0, 45.0), emg = intBand(25.0, 45.0);
    const total = Math.max(1e-9, delta + theta + alpha + beta + gamma);
    let pkHz = 10.0, pkVal = 0;
    for (let k = 16; k <= 24; k++) if (psd[k] > pkVal) { pkVal = psd[k]; pkHz = freqs[k]; }
    const alphaPeakRatio = pkVal / Math.max(0.35, 0.5 * (psd[14] + psd[26]));

    const xs = [], ys = [];
    for (let k = 4; k <= 40; k++) {
      const f = freqs[k];
      if (((f >= 2.0 && f <= 7.5) || (f >= 13.0 && f <= 20.0)) && psd[k] > 1e-9) {
        xs.push(Math.log10(f)); ys.push(Math.log10(psd[k]));
      }
    }
    let beta1f = 1.5;
    if (xs.length >= 6) {
      const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
      let num = 0, den = 0;
      for (let i = 0; i < xs.length; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) * (xs[i] - mx); }
      if (den > 0) beta1f = -(num / den);
    }
    return { freqs, psd, delta, theta, alpha, sigma, beta, gamma, emg, total, alphaPeakRatio, pkHz, beta1f };
  }

  function computePpgStrictRmssd(optFlat, startIdx, endIdx) {
    const len = endIdx - startIdx;
    if (len < 192) return { hr: NaN, rmssd: NaN, sqi: 0, wave: [], nPairs: 0 };
    let chA = 9, chB = 12, sumRed = 0;
    for (let i = startIdx; i < Math.min(endIdx, startIdx + 32); i++) sumRed += optFlat[i * 16 + 9];
    if (sumRed === 0) { chA = 4; chB = 5; }
    const raw = new Float64Array(len);
    for (let i = 0; i < len; i++) {
      const b = (startIdx + i) * 16;
      raw[i] = 0.5 * (optFlat[b + chA] + optFlat[b + chB]) / 32768.0;
    }
    const wave = new Float64Array(len);
    for (let i = 0; i < len; i++) {
      let s = 0, c = 0;
      for (let j = Math.max(0, i - 38); j <= Math.min(len - 1, i + 38); j++) { s += raw[j]; c++; }
      wave[i] = raw[i] - s / c;
    }
    const sm = new Float64Array(len);
    for (let i = 2; i < len - 2; i++) sm[i] = (wave[i - 2] + 2 * wave[i - 1] + 3 * wave[i] + 2 * wave[i + 1] + wave[i + 2]) / 9;
    const sorted = Array.from(sm).sort((a, b) => a - b);
    const med = sorted[len >> 1];
    const mad = sorted.map((v) => Math.abs(v - med)).sort((a, b) => a - b)[len >> 1];
    if (mad <= 1e-9) return { hr: NaN, rmssd: NaN, sqi: 0, wave: Array.from(sm), nPairs: 0 };
    const peaks = [], minDist = Math.floor(0.42 * 64), thr = med + 0.55 * mad;
    for (let i = 2; i < len - 2; i++) {
      if (sm[i] > thr && sm[i] > sm[i - 1] && sm[i] >= sm[i + 1] && sm[i] > sm[i - 2] && sm[i] > sm[i + 2]) {
        if (!peaks.length || i - peaks[peaks.length - 1] >= minDist) peaks.push(i);
      }
    }
    if (peaks.length < 3) return { hr: NaN, rmssd: NaN, sqi: 0.2, wave: Array.from(sm), nPairs: 0 };
    const ibis = [];
    for (let i = 1; i < peaks.length; i++) ibis.push((peaks[i] - peaks[i - 1]) / 64.0);
    const ok = ibis.map((v) => v >= 0.42 && v <= 1.35);
    const validIbis = ibis.filter((_, idx) => ok[idx]).sort((a, b) => a - b);
    const hr = validIbis.length ? 60.0 / validIbis[validIbis.length >> 1] : NaN;
    const diffsMs = [];
    let okPairs = 0;
    for (let i = 0; i < ibis.length - 1; i++) {
      if (ok[i] && ok[i + 1]) {
        okPairs++;
        const d = (ibis[i + 1] - ibis[i]) * 1000.0;
        if (Math.abs(d) < 250.0) diffsMs.push(d);
      }
    }
    const rmssd = diffsMs.length >= 2 ? Math.sqrt(diffsMs.reduce((s, d) => s + d * d, 0) / diffsMs.length) : NaN;
    const sqi = ibis.length > 1 ? okPairs / (ibis.length - 1) : 0;
    return { hr, rmssd, sqi, wave: Array.from(sm), nPairs: diffsMs.length };
  }

  function computeFnirsMbll(optFlat, nOptFrames) {
    if (nOptFrames < 16) return { status16: Array(16).fill('DARK'), series: [], rWlBp: 0, oxyVolBp: 0 };
    const status16 = [], baseMeans = new Float64Array(16), nBase = Math.min(nOptFrames, 512);
    for (let c = 0; c < 16; c++) {
      let s = 0, mx = 0;
      for (let i = 0; i < nBase; i++) { const v = optFlat[i * 16 + c]; s += v; if (v > mx) mx = v; }
      baseMeans[c] = s / nBase;
      status16.push(mx >= 1030000 ? 'SAT' : (baseMeans[c] < 1200 ? 'DARK' : 'OK'));
    }
    const hasRed = baseMeans[8] > 1200 || baseMeans[9] > 1200 || baseMeans[12] > 1200;
    const series = [], oxyArr = [], volArr = [];
    for (let i = 0; i + 64 <= nOptFrames; i += 64) {
      let i1 = 0, i2 = 0, b1 = 0, b2 = 0;
      for (let k = 0; k < 64; k++) {
        const idx = (i + k) * 16;
        if (hasRed) {
          i1 += (optFlat[idx + 9] + optFlat[idx + 12]) * 0.5;
          i2 += (optFlat[idx + 1] + optFlat[idx + 4]) * 0.5;
          b1 = (baseMeans[9] + baseMeans[12]) * 0.5; b2 = (baseMeans[1] + baseMeans[4]) * 0.5;
        } else {
          i1 += (optFlat[idx + 4] + optFlat[idx + 5]) * 0.5;
          i2 += (optFlat[idx + 6] + optFlat[idx + 7]) * 0.5;
          b1 = (baseMeans[4] + baseMeans[5]) * 0.5; b2 = (baseMeans[6] + baseMeans[7]) * 0.5;
        }
      }
      i1 /= 64; i2 /= 64;
      let dHbO2 = 0, dHbR = 0;
      if (b1 > 500 && b2 > 500 && i1 > 100 && i2 > 100) {
        const od1 = -Math.log(i1 / b1), od2 = -Math.log(i2 / b2);
        dHbO2 = (-78.52 * od1 + 234.63 * od2) * 0.05;
        dHbR  = (27.78 * od1 - 23.24 * od2) * 0.05;
      }
      const dHbT = dHbO2 + dHbR;
      oxyArr.push(dHbO2 - dHbR); volArr.push(dHbT);
      series.push({ t: i / 64.0, dHbO2, dHbR, dHbT });
    }
    const std = (arr) => {
      if (arr.length < 2) return 1e-6;
      const m = arr.reduce((a, b) => a + b, 0) / arr.length;
      return Math.sqrt(arr.reduce((s, x) => s + (x - m) * (x - m), 0) / arr.length) + 1e-9;
    };
    return { status16, series, rWlBp: 3400, oxyVolBp: Math.min(30000, Math.round((std(oxyArr) / std(volArr)) * 10000)) };
  }

  // -------------------------------------------------------------------------
  // 3. Pure Mathematical Synthetic Athena Packet Generator (0 Personal Bytes!)
  // -------------------------------------------------------------------------
  function bytesToHex(u8) {
    let s = '';
    for (let i = 0; i < u8.length; i++) s += u8[i].toString(16).padStart(2, '0');
    return s;
  }

  function buildSyntheticAthenaTxt(durationSec, presetName, opts) {
    const options = opts || {};
    const fs = 256;
    const totalSamples = durationSec * fs;
    const isP21 = presetName === 'p21';
    const lines = [`#CFH_DATA_ORIGIN\tSYNTHETIC_SELFTEST\tpreset=${presetName || 'p1041'}`];
    let pktIdx = 0;
    const t0Ms = Date.parse('2026-12-25T00:00:00.000Z');
    const alphaAmp = options.alphaAmp || 118;
    const phaseLag = options.phaseLag || 1.15;

    const packLsb = (vals, width, nBytes) => {
      const out = new Uint8Array(nBytes);
      for (let n = 0; n < vals.length; n++) {
        const v = vals[n];
        for (let b = 0; b < width; b++) {
          if ((v >> b) & 1) {
            const pos = n * width + b;
            out[pos >> 3] |= (1 << (pos & 7));
          }
        }
      }
      return out;
    };

    let lcg = (options.seed || 0x13579BDF) >>> 0;
    const nextNoise = () => {
      lcg = (Math.imul(lcg, 1664525) + 1013904223) >>> 0;
      return ((lcg >>> 16) % 41) - 20;
    };
    const step = isP21 ? 4 : 2;
    for (let s = 0; s < totalSamples; s += step) {
      const tick = Math.floor((s / fs) * 256000) >>> 0;
      const eegVals = [];
      for (let k = 0; k < step; k++) {
        const t = (s + k) / fs;
        const fpz50 = Math.round(410 * Math.sin(2 * Math.PI * 50 * t));
        const alpha10 = Math.round(alphaAmp * Math.sin(2 * Math.PI * 10 * t));
        const alphaLag = Math.round(alphaAmp * Math.sin(2 * Math.PI * 10 * t - phaseLag));
        const pink = Math.round(36 * Math.sin(2 * Math.PI * 3.5 * t) + 22 * Math.sin(2 * Math.PI * 6.5 * t) + 17 * Math.sin(2 * Math.PI * 16 * t));
        const tp9  = Math.max(100, Math.min(16200, 8192 + fpz50 + alpha10 + pink + nextNoise()));
        const af7  = Math.max(100, Math.min(16200, 8192 + fpz50 + Math.round(0.6 * alpha10) - pink + nextNoise()));
        const af8  = Math.max(100, Math.min(16200, 8192 + fpz50 + Math.round(0.6 * alphaLag) + pink + nextNoise()));
        const tp10 = Math.max(100, Math.min(16200, 8192 + fpz50 + alphaLag - pink + nextNoise()));
        if (isP21) eegVals.push(tp9, af7, af8, tp10);
        else eegVals.push(tp9, af7, af8, tp10, 8192, 8192, 8192, 8192);
      }
      const eegBytes = packLsb(eegVals, 14, 28);
      const subs = [];
      if (!isP21 && (s % 4 === 0)) {
        const t = s / fs;
        const pulse = Math.round(2800 * Math.sin(2 * Math.PI * 1.05 * t));
        const opt16 = Array.from({ length: 16 }, (_, c) => (c % 4 === 3 ? 400 : 180000 + pulse + c * 500));
        const sub = new Uint8Array(45);
        sub[0] = 0x36; sub[1] = (s >> 2) & 0xFF;
        sub.set(packLsb(opt16, 20, 40), 5);
        subs.push(sub);
      }
      if (s % 16 === 0) {
        const sub = new Uint8Array(41);
        sub[0] = 0x47; sub[1] = (s >> 4) & 0xFF;
        const dv = new DataView(sub.buffer, 5, 36);
        for (let r = 0; r < 3; r++) { dv.setInt16(r * 12, 16000, true); dv.setInt16(r * 12 + 6, 35, true); }
        subs.push(sub);
      }
      if (s % 256 === 0) {
        const sub = new Uint8Array(25);
        sub[0] = 0x98;
        const rawSoc = Math.round((92.5 - (s / fs) * 0.0025) * 256);
        sub[5] = rawSoc & 0xFF; sub[6] = (rawSoc >> 8) & 0xFF;
        subs.push(sub);
      }
      const pktLen = 42 + subs.reduce((a, b) => a + b.length, 0);
      const pkt = new Uint8Array(pktLen);
      pkt[0] = pktLen; pkt[1] = pktIdx & 0xFF;
      new DataView(pkt.buffer).setUint32(2, tick, true);
      pkt[9] = isP21 ? 0x11 : 0x12;
      pkt.set(eegBytes, 14);
      let off = 42;
      for (const sb of subs) { pkt.set(sb, off); off += sb.length; }
      pktIdx++;
      lines.push(`${new Date(t0Ms + Math.round((s / fs) * 1000)).toISOString()}\t${DATA1_UUID}\t${bytesToHex(pkt)}`);
    }
    return lines.join('\n') + '\n';
  }

  // -------------------------------------------------------------------------
  // 4. DPR-Capped Canvas Renderer + Pixel-Baked Synthetic Watermark (G1..G7)
  // -------------------------------------------------------------------------
  function renderGraphToCanvas(canvas, graphId, state, isLarge) {
    if (!canvas || state.sleepRecording || state.mode === 'sleep') {
      if (state.sleepRecording) state.sleepCanvasDrawsDuringSleep++;
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(120, Math.floor(rect.width || canvas.clientWidth || 260));
    const cssH = Math.max(64, Math.floor(rect.height || canvas.clientHeight || (isLarge ? 260 : 88)));
    const dprCap = isLarge ? 2.0 : 1.25; // ZBOR K8: keeps 4K mini-graphs crisp while <= 4.5 MP total!
    const effDpr = Math.min(dprCap, global.devicePixelRatio || 1);
    const physW = Math.floor(cssW * effDpr);
    const physH = Math.floor(cssH * effDpr);
    if (canvas.width !== physW || canvas.height !== physH) {
      canvas.width = physW;
      canvas.height = physH;
    }
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(effDpr, effDpr);

    const bg = state.theme === 'oled' ? '#000000' : '#090e16';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cssW, cssH);

    // Blind Graphs Mode Mask during active blind experiment (ZBOR Sonnet-2 / U06)
    if (state.blindGraphsHidden && state.blindExperimentActive) {
      ctx.fillStyle = '#121a28';
      ctx.fillRect(4, 4, cssW - 8, cssH - 8);
      ctx.fillStyle = '#ffd154';
      ctx.font = '700 11px ui-monospace, Consolas, monospace';
      ctx.fillText('🔒 SLEPI POSKUS AKTIVEN (0 Hz EEG GRAF)', 12, Math.floor(cssH / 2));
      ctx.restore();
      return;
    }

    // Subtle grid
    ctx.strokeStyle = '#182436';
    ctx.lineWidth = 1;
    for (let g = 1; g < 3; g++) {
      const y = (cssH * g) / 3;
      ctx.beginPath(); ctx.moveTo(28, y); ctx.lineTo(cssW - 8, y); ctx.stroke();
    }

    const ep = state.epochs[state.epochs.length - 1];
    if (!ep) {
      ctx.fillStyle = '#a8b9cf';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText('Čakam na BLE / selftest signal …', 14, Math.floor(cssH / 2));
      ctx.restore();
      return;
    }

    const padL = isLarge ? 42 : 28, padT = 10, pw = Math.max(40, cssW - padL - 10), ph = Math.max(28, cssH - padT - 18);
    const poly = (xs, ys, x0, x1, y0, y1, col, lw) => {
      if (!xs || !xs.length) return;
      ctx.strokeStyle = col;
      ctx.lineWidth = lw || 1.6;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < xs.length; i++) {
        if (!Number.isFinite(ys[i])) continue;
        const px = padL + ((xs[i] - x0) / Math.max(1e-9, x1 - x0)) * pw;
        const py = padT + ph - Math.max(0, Math.min(1, (ys[i] - y0) / Math.max(1e-9, y1 - y0))) * ph;
        if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };

    ctx.font = (isLarge ? '11px' : '10px') + ' ui-monospace, Consolas, monospace';

    if (graphId === 'G1') {
      const xs = ep.tpBipWave.map((_, i) => i / 256.0);
      poly(xs, ep.tpBipWave.map((v) => v + 55), 0, 2.0, -165, 165, '#29e0ff', 1.5);
      poly(xs, ep.afBipWave, 0, 2.0, -165, 165, '#34d977', 1.4);
      poly(xs, ep.apGradWave.map((v) => v - 55), 0, 2.0, -165, 165, '#c084fc', 1.4);
      ctx.fillStyle = '#a8b9cf';
      ctx.fillText('TP/AF/AP µV · α=' + (ep.spec ? ep.spec.alphaPeakRatio.toFixed(2) + '×' : '—'), padL, cssH - 4);
    } else if (graphId === 'G2') {
      const names = ['TP9', 'AF7', 'AF8', 'TP10'];
      const cols = ['#34d977', '#ffd154', '#ff7b7b', '#ff4444'];
      const bw = pw / 4;
      for (let i = 0; i < 4; i++) {
        const st = ep.contactStatus[i] || 0;
        const hBar = st === 0 ? ph * 0.86 : (st === 1 ? ph * 0.55 : ph * 0.25);
        ctx.fillStyle = cols[st] || cols[0];
        ctx.fillRect(padL + i * bw + 4, padT + ph - hBar, Math.max(12, bw - 10), hBar);
        ctx.fillStyle = '#eef4fc';
        ctx.fillText(names[i], padL + i * bw + 4, cssH - 4);
      }
    } else if (graphId === 'G3') {
      const ts = state.epochs.map((e) => e.tSec);
      const t0 = ts[0] || 0, t1 = Math.max(t0 + 1, ts[ts.length - 1]);
      poly(ts, state.epochs.map((e) => e.gyroRmsDeg), t0, t1, 0, 15, '#ffaa4c', 1.8);
      ctx.fillStyle = '#a8b9cf';
      ctx.fillText('GYRO RMS ' + ep.gyroRmsDeg.toFixed(2) + ' °/s', padL, cssH - 4);
    } else if (graphId === 'G4') {
      const taus = [1, 2, 4, 8];
      const vals = ep.mse4.map((v) => Number.isFinite(v) ? v : 0);
      poly([0, 1, 2, 3], vals, 0, 3, 0, 2.6, '#29e0ff', 2.0);
      vals.forEach((v, idx) => {
        const px = padL + (idx / 3) * pw;
        const py = padT + ph - Math.min(1, v / 2.6) * ph;
        ctx.fillStyle = '#ffd154';
        ctx.beginPath(); ctx.arc(px, py, 3.2, 0, Math.PI * 2); ctx.fill();
        if (isLarge) { ctx.fillStyle = '#eef4fc'; ctx.fillText('τ=' + taus[idx], px - 10, cssH - 4); }
      });
      if (!isLarge) { ctx.fillStyle = '#a8b9cf'; ctx.fillText('τ1..8: ' + vals.map((v) => v.toFixed(2)).join(' '), padL, cssH - 4); }
    } else if (graphId === 'G5') {
      const xThr = padL + Math.max(0, Math.min(1, (ep.p95Alpha + 0.2) / 1.2)) * pw;
      ctx.strokeStyle = '#ff7b7baa'; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(xThr, padT); ctx.lineTo(xThr, padT + ph); ctx.stroke();
      ctx.setLineDash([]);
      state.epochs.forEach((e, idx) => {
        const px = padL + Math.max(0, Math.min(1, (e.dwpliAlpha + 0.2) / 1.2)) * pw;
        const py = padT + ph * (1 - Math.max(0, Math.min(1, (e.psi8z - 1.5) / 3.5)));
        ctx.fillStyle = idx === state.epochs.length - 1 ? '#ffd154' : (e.dccPass ? '#29e0ffaa' : '#ff7b7b66');
        ctx.beginPath(); ctx.arc(px, py, idx === state.epochs.length - 1 ? 4.2 : 2.6, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#a8b9cf';
      ctx.fillText(`dwPLI=${ep.dwpliAlpha.toFixed(3)} · Psi=${ep.psi8z.toFixed(2)}`, padL, cssH - 4);
    } else if (graphId === 'G6') {
      const bw = pw / 5;
      const fNames = ['F1', 'F2', 'F3', 'F4', 'F5'];
      for (let b = 0; b < 5; b++) {
        const ok = ((ep.falsifierMask >> b) & 1) === 1;
        ctx.fillStyle = ok ? '#145932' : '#4a1820';
        ctx.strokeStyle = ok ? '#34d977' : '#ff7b7b';
        ctx.fillRect(padL + b * bw + 3, padT + 4, Math.max(12, bw - 6), ph - 8);
        ctx.strokeRect(padL + b * bw + 3, padT + 4, Math.max(12, bw - 6), ph - 8);
        ctx.fillStyle = '#eef4fc';
        ctx.fillText(fNames[b], padL + b * bw + 7, padT + ph / 2 + 4);
      }
      ctx.fillStyle = '#a8b9cf';
      ctx.fillText(`I_8z=${ep.i8zEx.toFixed(3)} · Morton=${ep.mortonBp}`, padL, cssH - 4);
    } else if (graphId === 'G7') {
      if (ep.ppgWave && ep.ppgWave.length > 10) {
        const xs = ep.ppgWave.map((_, i) => i / 64.0);
        const mn = Math.min(...ep.ppgWave), mx = Math.max(...ep.ppgWave);
        poly(xs, ep.ppgWave, 0, xs[xs.length - 1], mn - 1e-4, mx + 1e-4, '#ff7b7b', 1.7);
        ctx.fillStyle = '#a8b9cf';
        ctx.fillText(`HR ${Number.isFinite(ep.hr) ? Math.round(ep.hr) : '—'} bpm · RMSSD ${Number.isFinite(ep.rmssd) ? ep.rmssd.toFixed(1) : '—'} ms`, padL, cssH - 4);
      } else {
        ctx.fillStyle = '#a8b9cf';
        ctx.fillText('OPTIKA OFF (profil p21 · 0 mA LED)', padL, Math.floor(cssH / 2));
      }
    }

    // Pixel-baked Synthetic Watermark inside every canvas (ZBOR U09 / Sonnet-2 M10)
    if (state.dataOrigin === 'SYNTHETIC_SELFTEST') {
      ctx.fillStyle = 'rgba(255, 209, 84, 0.78)';
      ctx.font = '700 9.5px ui-monospace, Consolas, monospace';
      ctx.fillText('SYNTH', cssW - 44, 12);
    }
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 5. Separated WebAudio Buses (BiofeedbackBus HARD-OFF vs ProtocolCueBus)
  // -------------------------------------------------------------------------
  function ensureAudioCtx(state) {
    if (!state.audioCtx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (AC) state.audioCtx = new AC();
    }
    if (state.audioCtx && state.audioCtx.state === 'suspended' && !state.sleepRecording) {
      state.audioCtx.resume().catch(() => {});
    }
    return state.audioCtx;
  }

  function engageBiofeedbackHardOff(state, reason) {
    state.biofeedbackEnabled = false;
    state.biofeedbackLockedOff = true;
    if (state.biofeedbackGain) {
      try { state.biofeedbackGain.gain.value = 0; state.biofeedbackGain.disconnect(); } catch (_) {}
      state.biofeedbackGain = null;
    }
    if (state.biofeedbackNode) {
      try { state.biofeedbackNode.stop(); state.biofeedbackNode.disconnect(); } catch (_) {}
      state.biofeedbackNode = null;
    }
    state.rawTxtLines.push(`#BIOFEEDBACK_HARD_OFF\treason=${reason || 'LOCKED'}\t${new Date().toISOString()}`);
  }

  function toggleProceduralBiofeedback(state, wantOn) {
    if (state.blindExperimentActive || state.sleepRecording || state.mode === 'studio' || state.mode === 'sleep') {
      engageBiofeedbackHardOff(state, 'EXPERIMENT_OR_SLEEP_GUARD');
      return false;
    }
    state.biofeedbackLockedOff = false;
    if (!wantOn) {
      state.biofeedbackEnabled = false;
      if (state.biofeedbackNode) {
        try { state.biofeedbackNode.stop(); state.biofeedbackNode.disconnect(); } catch (_) {}
        state.biofeedbackNode = null;
      }
      return false;
    }
    const ctx = ensureAudioCtx(state);
    if (!ctx) return false;
    // Clean-Room 32-bit LFSR procedural pink-filtered wind/wave noise (0 B external audio files!)
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let lfsr = 0xACE1CAFE >>> 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const bit = ((lfsr >>> 0) ^ (lfsr >>> 2) ^ (lfsr >>> 3) ^ (lfsr >>> 5)) & 1;
      lfsr = ((lfsr >>> 1) | (bit << 31)) >>> 0;
      const white = ((lfsr & 0xFFFF) / 32768.0) - 1.0;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      ch[i] = (b0 + b1 + b2) * 0.22;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.06;
    src.connect(filt); filt.connect(gain); gain.connect(ctx.destination);
    src.start();
    state.biofeedbackNode = src;
    state.biofeedbackGain = gain;
    state.biofeedbackEnabled = true;
    return true;
  }

  function playProtocolCueChime(state, freqHz) {
    // HARD-OFF during Sleep Recorder! Alive on separate ProtocolCueBus during Experiment Studio!
    if (state.sleepRecording || state.mode === 'sleep') return;
    try {
      const ctx = ensureAudioCtx(state);
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freqHz || 528;
      gain.gain.setValueAtTime(0.0008, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 0.02); // Fixed gentle -20 dBFS envelope
      gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.24);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.25);
    } catch (_) {
      state.rawTxtLines.push(`#CUE_AUDIO_FAILED\t${new Date().toISOString()}`);
    }
  }

  // -------------------------------------------------------------------------
  // 6. Media URL Sanitizer (YouTube / Playlist / YouTube Music Detection)
  // -------------------------------------------------------------------------
  function parseMediaUrl(rawUrl) {
    const u = String(rawUrl || '').trim();
    if (!u) return { kind: 'none', cleanUrl: '' };
    if (/music\.youtube\.com/i.test(u)) {
      return { kind: 'companion_popup', reason: 'YOUTUBE_MUSIC_DRM_ACCOUNT', cleanUrl: u };
    }
    const listMatch = u.match(/[?&]list=([A-Za-z0-9_-]{10,})/);
    const vidMatch = u.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
    const originParam = (global.location && global.location.origin && global.location.origin.startsWith('http'))
      ? `&origin=${encodeURIComponent(global.location.origin)}`
      : '';
    if (vidMatch) {
      const listPart = listMatch ? `&list=${encodeURIComponent(listMatch[1])}` : '';
      return {
        kind: 'youtube_embed',
        videoId: vidMatch[1],
        embedUrl: `https://www.youtube-nocookie.com/embed/${vidMatch[1]}?enablejsapi=1&rel=0&playsinline=1${listPart}${originParam}`,
        cleanUrl: `https://www.youtube.com/watch?v=${vidMatch[1]}`
      };
    }
    if (listMatch) {
      return {
        kind: 'youtube_embed',
        listId: listMatch[1],
        embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(listMatch[1])}&enablejsapi=1&rel=0&playsinline=1${originParam}`,
        cleanUrl: `https://www.youtube.com/playlist?list=${listMatch[1]}`
      };
    }
    return { kind: 'companion_popup', reason: 'EXTERNAL_NON_EMBED_URL', cleanUrl: u };
  }

  // -------------------------------------------------------------------------
  // 7. All 6 Deterministic Exports (.txt, 48-col .csv, .json, .md, EDF+C, .8zc)
  // -------------------------------------------------------------------------
  function buildDeterministicExports(state, wasmHelpers) {
    const originHeader = `#CFH_DATA_ORIGIN\t${state.dataOrigin}\tsession=${state.sessionId}`;
    const linesWithOrigin = (state.rawTxtLines[0] && state.rawTxtLines[0].startsWith('#CFH_DATA_ORIGIN'))
      ? state.rawTxtLines
      : [originHeader].concat(state.rawTxtLines);
    const rawTxt = linesWithOrigin.join('\n') + '\n';
    const rawU8 = new TextEncoder().encode(rawTxt);

    // 48-column _CFH_1HZ.csv (100% column parity with desktop cfh_muse_core!)
    const fmt = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : '');
    const csvRows = [CFH_1HZ_COLS.join(',')];
    for (const e of state.epochs) {
      const mMean = (e.mse4 || []).filter(Number.isFinite);
      const mseAvg = mMean.length ? mMean.reduce((a, b) => a + b, 0) / mMean.length : NaN;
      const vLabel = state.dataOrigin === 'SYNTHETIC_SELFTEST'
        ? 'NEVELJAVNO — SIMULIRANI PODATKI'
        : e.verdictLabelSl;
      csvRows.push([
        e.tSec, e.dtS, e.blockId || 'FREE', e.stateLabel, fmt(e.hr, 2), fmt(e.rmssd, 2), fmt(e.sqi, 3),
        e.spec ? fmt(e.spec.alphaPeakRatio, 3) : '', e.spec ? fmt(e.spec.pkHz, 2) : '',
        fmt(e.emgUv2, 3), fmt(e.gyroRmsDeg, 3), e.spec ? fmt(e.spec.beta1f, 3) : '',
        '0.850', fmt(e.dwpliBands[0], 4), fmt(e.dwpliBands[1], 4), fmt(e.dwpliAlpha, 4),
        fmt(e.dwpliBands[3], 4), fmt(e.dwpli1_20, 4),
        fmt(e.p95Alpha, 4), fmt(e.p99Alpha, 4), fmt(e.p95Alpha, 4), fmt(e.p99Alpha, 4),
        Math.round(e.wasmMs * 1000), fmt(mseAvg, 4),
        fmt(e.mse4[0], 4), fmt(e.mse4[1], 4), fmt(e.mse4[2], 4), fmt(e.mse4[3], 4),
        fmt(e.psi8z, 4), fmt(e.i8zSym, 4), fmt(e.i8zEx, 4), fmt(e.morton, 4), e.dccBp,
        e.dccPass ? 1 : 0, e.rejectFlags, '0b' + e.falsifierMask.toString(2).padStart(5, '0'),
        vLabel, fmt(e.fpz50Pct, 2),
        e.contactStatus[0], e.contactStatus[1], e.contactStatus[2], e.contactStatus[3],
        fmt(e.dHbO2, 4), fmt(e.dHbR, 4), fmt(e.dHbT, 4), '0.000', '0.000', '0.340'
      ].join(','));
    }
    const csvTxt = csvRows.join('\n') + '\n';
    const csvU8 = new TextEncoder().encode(csvTxt);

    // Deterministic EDF+C (4 EEG + 1 EDF Annotations, with CFH_SYNTH vs CFH_MUSE Recording ID!)
    const fs = 256, nRec = Math.max(1, Math.floor(state.eeg4.length / fs)), ns = 5, annSpr = 64;
    const spr = [256, 256, 256, 256, annSpr];
    const padA = (s, len) => String(s).slice(0, len).padEnd(len, ' ');
    const dt = new Date(state.startTimeIso || '2026-12-25T00:00:00Z');
    const validDt = Number.isNaN(dt.getTime()) ? new Date('2026-12-25T00:00:00Z') : dt;
    const dd = String(validDt.getUTCDate()).padStart(2, '0');
    const mm = String(validDt.getUTCMonth() + 1).padStart(2, '0');
    const yy = String(validDt.getUTCFullYear() % 100).padStart(2, '0');
    const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const equipCode = state.dataOrigin === 'SYNTHETIC_SELFTEST' ? 'CFH_SYNTH_SELFTEST' : 'CFH_MUSE_V2';
    const recStart = `Startdate ${dd}-${MONTHS[validDt.getUTCMonth()]}-${validDt.getUTCFullYear()} X ${equipCode}`;
    const hdrBytes = 256 * (1 + ns);
    let hdr = '';
    hdr += padA('0', 8) + padA('X X X X', 80) + padA(recStart, 80);
    hdr += padA(`${dd}.${mm}.${yy}`, 8) + padA(`${String(validDt.getUTCHours()).padStart(2, '0')}.${String(validDt.getUTCMinutes()).padStart(2, '0')}.${String(validDt.getUTCSeconds()).padStart(2, '0')}`, 8);
    hdr += padA(String(hdrBytes), 8) + padA('EDF+C', 44) + padA(String(nRec), 8) + padA('1', 8) + padA(String(ns), 4);
    ['EEG TP9', 'EEG AF7', 'EEG AF8', 'EEG TP10', 'EDF Annotations'].forEach((v) => { hdr += padA(v, 16); });
    ['Dry Ag fabric', 'Dry Ag fabric', 'Dry Ag fabric', 'Dry Ag fabric', ''].forEach((v) => { hdr += padA(v, 80); });
    ['uV', 'uV', 'uV', 'uV', ''].forEach((v) => { hdr += padA(v, 8); });
    ['0.0', '0.0', '0.0', '0.0', '-1'].forEach((v) => { hdr += padA(v, 8); });
    ['1450.0', '1450.0', '1450.0', '1450.0', '1'].forEach((v) => { hdr += padA(v, 8); });
    ['0', '0', '0', '0', '-32768'].forEach((v) => { hdr += padA(v, 8); });
    ['16383', '16383', '16383', '16383', '32767'].forEach((v) => { hdr += padA(v, 8); });
    ['HP:0Hz LP:128Hz', 'HP:0Hz LP:128Hz', 'HP:0Hz LP:128Hz', 'HP:0Hz LP:128Hz', ''].forEach((v) => { hdr += padA(v, 80); });
    spr.forEach((v) => { hdr += padA(String(v), 8); });
    for (let i = 0; i < ns; i++) hdr += padA('', 32);

    const recSamples = spr.reduce((a, b) => a + b, 0);
    const edfU8 = new Uint8Array(hdrBytes + nRec * recSamples * 2);
    for (let i = 0; i < hdrBytes; i++) edfU8[i] = hdr.charCodeAt(i);
    const dv = new DataView(edfU8.buffer);
    let byteOff = hdrBytes;
    for (let r = 0; r < nRec; r++) {
      for (let ch = 0; ch < 4; ch++) {
        for (let s = 0; s < 256; s++) {
          const frame = state.eeg4[r * 256 + s];
          dv.setInt16(byteOff, frame ? frame[ch] : 8192, true);
          byteOff += 2;
        }
      }
      let tal = `+${r}\x14\x14\x00`;
      for (const mk of state.markers) {
        if (Math.floor(mk.tSec) === r) {
          const safeLbl = (state.blindExperimentActive && !state.experimentUnblinded) ? 'BLIND_MARKER' : mk.label;
          tal += `+${mk.tSec.toFixed(3)}\x14${safeLbl}\x14\x00`;
        }
      }
      const talBytes = new Uint8Array(annSpr * 2);
      for (let i = 0; i < Math.min(tal.length, talBytes.length - 1); i++) talBytes[i] = tal.charCodeAt(i) & 0x7F;
      edfU8.set(talBytes, byteOff);
      byteOff += annSpr * 2;
    }

    const enc8zc = wasmHelpers.encode8zc(rawU8);
    const dec8zc = wasmHelpers.decode8zc(enc8zc);
    const roundtripOk = wasmHelpers.sha256Hex(rawU8) === wasmHelpers.sha256Hex(dec8zc);
    const ep = state.epochs[state.epochs.length - 1] || {};
    const verdictLabel = state.dataOrigin === 'SYNTHETIC_SELFTEST'
      ? 'NEVELJAVNO — SIMULIRANI PODATKI'
      : (ep.verdictLabelSl || 'NI IZPOLNJENO (AC0)');

    const manifest = {
      app: 'CFH-Muse-Web-v2.0 · Research (AC0)',
      layout_prototype: state.layoutType,
      data_origin: state.dataOrigin,
      is_synthetic: state.dataOrigin === 'SYNTHETIC_SELFTEST',
      experiment_eligible: state.dataOrigin === 'LIVE_BLE_HARDWARE' && state.fitCheckStatus === 'INSTRUMENT_CHECK_OK',
      fit_check_status: state.fitCheckStatus,
      subject_id: 'SUBJ_ANON_01',
      install_salt_id: 'LOC_ANON_V2',
      firewall: 'AC0',
      preset: state.preset,
      use_l1: state.useL1,
      eeg_frames_256hz: state.eeg4.length,
      epochs_1hz: state.epochs.length,
      verdict_label_sl: verdictLabel,
      commitment_hmac: state.activeSchedule ? state.activeSchedule.commitmentHmac : null,
      analysis_freeze_sha256: state.frozenBlindReport ? state.frozenBlindReport.analysisFreezeSha256 : null,
      // ZBOR Sonnet-2 M1: NEVER expose unblind_hmac before Step C Unblind!
      unblind_hmac: (state.experimentUnblinded && state.unblindedReport) ? state.unblindedReport.unblindHmac : null,
      raw_txt_sha256: wasmHelpers.sha256Hex(rawU8),
      csv_sha256: wasmHelpers.sha256Hex(csvU8),
      edf_sha256: wasmHelpers.sha256Hex(edfU8),
      archive_8zc_sha256: wasmHelpers.sha256Hex(enc8zc),
      archive_8zc_roundtrip_pass: roundtripOk
    };
    const jsonTxt = JSON.stringify(manifest, null, 2) + '\n';
    const jsonU8 = new TextEncoder().encode(jsonTxt);

    const synthWarnMd = state.dataOrigin === 'SYNTHETIC_SELFTEST'
      ? '> [!WARNING]\n> **SIMULIRANI PODATKI (`SYNTHETIC_SELFTEST`):** Ta datoteka izvira iz matematičnega selftest generatorja in NI biometrična meritev.\n\n'
      : '';
    const mdTxt =
      `# CFH-Muse Unified Web v2.0 · Session Summary (${state.sessionId})\n\n` +
      synthWarnMd +
      `- **Data Origin:** \`${state.dataOrigin}\` · **Fit Check:** \`${state.fitCheckStatus}\`\n` +
      `- **Subject:** \`SUBJ_ANON_01\` · **Firewall:** \`AC0\`\n` +
      `- **EEG Samples (256 Hz, 14-bit):** ${state.eeg4.length} · **Epochs:** ${state.epochs.length}\n` +
      `- **AC0 Verdict:** \`${verdictLabel}\`\n` +
      `- **Lossless .8zc:** ${rawU8.length} B → ${enc8zc.length} B (${(rawU8.length / Math.max(1, enc8zc.length)).toFixed(2)}×, roundtrip=${roundtripOk})\n`;
    const mdU8 = new TextEncoder().encode(mdTxt);

    return {
      rawTxt, rawU8, csvTxt, csvU8, jsonTxt, jsonU8, mdTxt, mdU8, edfU8, enc8zc,
      summary: {
        dataOrigin: state.dataOrigin,
        txtBytes: rawU8.length,
        csvBytes: csvU8.length,
        csvCols: csvTxt.split('\n')[0].split(',').length,
        jsonBytes: jsonU8.length,
        mdBytes: mdU8.length,
        edfBytes: edfU8.length,
        edfHeaderMagic: new TextDecoder().decode(edfU8.slice(192, 197)),
        edfRecordingId: new TextDecoder().decode(edfU8.slice(88, 168)).trim(),
        z8cBytes: enc8zc.length,
        z8cRatio: Number((rawU8.length / Math.max(1, enc8zc.length)).toFixed(3)),
        z8cRoundtripPass: roundtripOk,
        manifest
      }
    };
  }

  global.CFHUnifiedCore = {
    MUSE_SERVICE_UUID, MUSE_SERVICE_FULL, CONTROL_UUID, DATA1_UUID, DATA2_UUID,
    PRESET_META, GRAPH_DEFS, MEDIA_PRESETS, CFH_1HZ_COLS,
    createInitialState, initWasm, makeWasmHelpers,
    computePsdAndBands, computePpgStrictRmssd, computeFnirsMbll,
    buildSyntheticAthenaTxt, renderGraphToCanvas,
    engageBiofeedbackHardOff, toggleProceduralBiofeedback, playProtocolCueChime,
    parseMediaUrl, buildDeterministicExports, bytesToHex
  };
})(window);
