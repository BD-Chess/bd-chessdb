/* 8Z-Audio / xFLAC — 0-Float Integer LPC (Q12) & Golomb-Rice MDL Audio Analyzer
 * 100% client-side, deterministic, zero-float core DSP (BigInt + Int16/Int32/Uint8).
 * Works in browser (window.ACLabEngine + DOM controller) and Node.js (module.exports).
 */
(function (root) {
  'use strict';

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. PURE 0-FLOAT INTEGER DSP CORE
  // ═══════════════════════════════════════════════════════════════════════════

  // Build 1024-entry Q15 sine LUT [-32767..32767] via pure BigInt Q30 Taylor series.
  function buildSinLutQ15() {
    const N = 1024;
    const Q = 256;
    const lut = new Int16Array(N);
    const HALF_PI_Q30 = 1686629713n; // round((pi / 2) * 2^30)
    const ONE_Q30 = 1n << 30n;
    const HALF_Q30 = 1n << 29n;

    for (let i = 0; i <= Q; i++) {
      const x = (HALF_PI_Q30 * BigInt(i)) / BigInt(Q);
      const x2 = (x * x) >> 30n;
      const x3 = (x2 * x) >> 30n;
      const x5 = (x3 * x2) >> 30n;
      const x7 = (x5 * x2) >> 30n;
      const x9 = (x7 * x2) >> 30n;
      const x11 = (x9 * x2) >> 30n;
      let valQ30 = x - (x3 / 6n) + (x5 / 120n) - (x7 / 5040n) + (x9 / 362880n) - (x11 / 39916800n);
      if (valQ30 > ONE_Q30) valQ30 = ONE_Q30;
      if (valQ30 < 0n) valQ30 = 0n;
      const v = Number((valQ30 * 32767n + HALF_Q30) >> 30n);
      lut[i] = v;
      if (i > 0 && i < Q) lut[2 * Q - i] = v;
    }
    lut[Q] = 32767;
    lut[2 * Q] = 0;
    for (let i = 1; i < 2 * Q; i++) {
      lut[2 * Q + i] = -lut[i];
    }
    return lut;
  }

  const SIN_Q15 = buildSinLutQ15();

  // Pure-integer linear interpolation over 1024-entry Q15 sine LUT (< 0.3 LSB error).
  function sinInterpQ15(phaseQ26) {
    const idx = (phaseQ26 >>> 16) & 1023;
    const frac = phaseQ26 & 65535;
    const s0 = SIN_Q15[idx];
    const s1 = SIN_Q15[(idx + 1) & 1023];
    return s0 + (((s1 - s0) * frac) >> 16);
  }

  // Pure-integer apodization windows in Q12 [0..4096].
  function buildWindowQ12(N, kind) {
    const w = new Int32Array(N);
    if (kind === 'rect' || N < 4) {
      w.fill(4096);
      return w;
    }
    if (kind === 'hann') {
      const denom = N - 1;
      for (let n = 0; n < N; n++) {
        const idx = (Number((BigInt(n) * 1024n) / BigInt(denom)) + 256) & 1023;
        const cosQ15 = SIN_Q15[idx];
        w[n] = ((32767 - cosQ15) * 4096) >> 16;
      }
      return w;
    }
    // Default: Tukey (alpha = 0.25 -> 12.5% cosine taper on each edge, flat center).
    const edge = N >> 3; // N / 8
    for (let n = 0; n < N; n++) {
      if (n < edge) {
        const idx = (Number((BigInt(n) * 512n) / BigInt(edge)) + 256) & 1023;
        const cosQ15 = SIN_Q15[idx];
        w[n] = ((32767 - cosQ15) * 4096) >> 16;
      } else if (n >= N - edge) {
        const d = N - 1 - n;
        const idx = (Number((BigInt(d) * 512n) / BigInt(edge)) + 256) & 1023;
        const cosQ15 = SIN_Q15[idx];
        w[n] = ((32767 - cosQ15) * 4096) >> 16;
      } else {
        w[n] = 4096;
      }
    }
    return w;
  }

  // Deterministic 32-bit FNV-1a checksum over Int16Array (little-endian bytes) for verification.
  function fnv1aInt16Hex(samples) {
    let h = 0x811c9dc5;
    for (let i = 0; i < samples.length; i++) {
      const v = samples[i] & 0xffff;
      h ^= (v & 0xff);
      h = Math.imul(h, 0x01000193) >>> 0;
      h ^= ((v >>> 8) & 0xff);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0').toUpperCase();
  }

  // Deterministic 0-Float built-in 16-bit PCM signal presets (N = 4096, 22050 Hz).
  function generatePreset(kind, N, sampleRate) {
    const len = N || 4096;
    const sr = sampleRate || 22050;
    const x = new Int16Array(len);
    const FULL_CYCLE = 1024 * 65536;
    const FULL_BIG = BigInt(FULL_CYCLE);
    const SR_BIG = BigInt(sr);
    const freqToStep = (hz) => Number((BigInt(hz) * FULL_BIG) / SR_BIG) | 0;

    if (kind === 'harmonic') {
      // Pure tone + 2nd & 3rd harmonics (440 Hz, 880 Hz, 1320 Hz): textbook AR(6) signal!
      const s1 = freqToStep(440);
      const s2 = freqToStep(880);
      const s3 = freqToStep(1320);
      let p1 = 0, p2 = 0, p3 = 0;
      for (let n = 0; n < len; n++) {
        const v1 = sinInterpQ15(p1);
        const v2 = sinInterpQ15(p2);
        const v3 = sinInterpQ15(p3);
        let s = (v1 * 150 + v2 * 64 + v3 * 28) >> 8;
        if (s > 32767) s = 32767;
        if (s < -32768) s = -32768;
        x[n] = s;
        p1 = (p1 + s1) & (FULL_CYCLE - 1);
        p2 = (p2 + s2) & (FULL_CYCLE - 1);
        p3 = (p3 + s3) & (FULL_CYCLE - 1);
      }
    } else if (kind === 'transient') {
      // Percussive drum/transient bursts on quiet harmonic pad.
      let rng = 0x8A5D1023 | 0;
      const nextRng = () => {
        rng ^= rng << 13;
        rng ^= rng >>> 17;
        rng ^= rng << 5;
        return rng;
      };
      const hit1 = len >> 3;
      const hit2 = (len * 3) >> 3;
      const hit3 = (len * 11) >> 4;
      let envBody = 0, envSnap = 0, phBody = 0, phPad = 0;
      const stepPad = freqToStep(220);
      for (let n = 0; n < len; n++) {
        if (n === hit1 || n === hit2 || n === hit3) {
          envBody = 4096;
          envSnap = 4096;
          phBody = 0;
        }
        const bodyHz = 72 + ((envBody * 260) >> 12);
        const stepBody = Number((BigInt(bodyHz) * FULL_BIG) / SR_BIG) | 0;
        phBody = (phBody + stepBody) & (FULL_CYCLE - 1);
        phPad = (phPad + stepPad) & (FULL_CYCLE - 1);
        const body = (sinInterpQ15(phBody) * envBody) >> 12;
        const snap = ((nextRng() >> 16) * envSnap) >> 13;
        const pad = sinInterpQ15(phPad) >> 4;
        let s = ((body * 7) >> 3) + snap + pad;
        if (s > 32767) s = 32767;
        if (s < -32768) s = -32768;
        x[n] = s;
        envBody = (envBody * 4068) >> 12;
        envSnap = (envSnap * 3920) >> 12;
      }
    } else if (kind === 'formant') {
      // Vocal formant /a/: smooth integer glottal pulse -> 2 cascaded 2nd-order all-pole resonators.
      const period = Number(SR_BIG / 138n) | 0;
      const f1Idx = (Number((730n * 1024n) / SR_BIG) + 256) & 1023;
      const f2Idx = (Number((1180n * 1024n) / SR_BIG) + 256) & 1023;
      const r1 = 3840; // ~0.9375 in Q12
      const r2 = 3720; // ~0.908 in Q12
      const c11 = (2 * r1 * SIN_Q15[f1Idx]) >> 15;
      const c12 = -((r1 * r1) >> 12);
      const c21 = (2 * r2 * SIN_Q15[f2Idx]) >> 15;
      const c22 = -((r2 * r2) >> 12);
      let y1_1 = 0, y1_2 = 0, y2_1 = 0, y2_2 = 0;
      for (let n = 0; n < len; n++) {
        const pos = n % period;
        // Shaped glottal flow derivative pulse (bounded excitation for realistic vocal LPC)
        let exc = 0;
        if (pos < 12) exc = pos * 110;
        else if (pos < 20) exc = (20 - pos) * 165;
        else if (pos < 26) exc = -((26 - pos) * 140);
        let y1 = exc + ((c11 * y1_1 + c12 * y1_2 + 2048) >> 12);
        if (y1 > 28000) y1 = 28000;
        if (y1 < -28000) y1 = -28000;
        y1_2 = y1_1; y1_1 = y1;
        let y2 = (y1 >> 1) + ((c21 * y2_1 + c22 * y2_2 + 2048) >> 12);
        if (y2 > 32767) y2 = 32767;
        if (y2 < -32768) y2 = -32768;
        y2_2 = y2_1; y2_1 = y2;
        x[n] = y2;
      }
    } else {
      // 'noise': Deterministic broadband integer white noise (xorshift32).
      let rng = 0x5EED8244 | 0;
      for (let n = 0; n < len; n++) {
        rng ^= rng << 13;
        rng ^= rng >>> 17;
        rng ^= rng << 5;
        x[n] = rng >> 17; // [-16384..16383]
      }
    }
    return { samples: x, sampleRate: sr, preset: kind };
  }

  // Pure BigInt Q30 Levinson-Durbin -> Q12 quantized signed 16-bit LPC coefficients (orders 0..maxOrder).
  function computeIntegerLpcCoeffs(x, maxOrder, windowKind) {
    const N = x.length;
    const win = buildWindowQ12(N, windowKind || 'tukey');
    const xw = new Int32Array(N);
    for (let n = 0; n < N; n++) {
      xw[n] = (x[n] * win[n]) >> 12;
    }

    const R = new Array(maxOrder + 1).fill(0n);
    for (let lag = 0; lag <= maxOrder; lag++) {
      let acc = 0n;
      for (let n = lag; n < N; n++) {
        acc += BigInt(xw[n]) * BigInt(xw[n - lag]);
      }
      R[lag] = acc;
    }
    // Tiny integer ridge prevents singular Toeplitz on silent/constant frames.
    R[0] = R[0] + (R[0] >> 20n) + 1n;

    const S = 1n << 30n;
    const CLAMP_K = S - 64n;
    const HALF_SHIFT = 1n << 17n;
    const Q30_TO_Q12_DIV = 1n << 18n;
    let E = R[0];
    let aPrev = new Array(maxOrder + 1).fill(0n);
    const coeffsByOrder = [new Int32Array(0)];

    for (let m = 1; m <= maxOrder; m++) {
      let acc = R[m] * S;
      for (let j = 1; j < m; j++) {
        acc -= aPrev[j] * R[m - j];
      }
      let km = E > 0n ? (acc / E) : 0n;
      if (km > CLAMP_K) km = CLAMP_K;
      if (km < -CLAMP_K) km = -CLAMP_K;

      const aCur = new Array(maxOrder + 1).fill(0n);
      aCur[m] = km;
      for (let j = 1; j < m; j++) {
        aCur[j] = aPrev[j] - ((km * aPrev[m - j]) / S);
      }

      const oneMinusK2 = S - ((km * km) / S);
      E = (E * oneMinusK2) / S;
      if (E < 1n) E = 1n;
      aPrev = aCur;

      const q = new Int32Array(m);
      for (let j = 1; j <= m; j++) {
        const v = aCur[j];
        let q12 = Number((v >= 0n ? (v + HALF_SHIFT) : (v - HALF_SHIFT)) / Q30_TO_Q12_DIV);
        if (q12 > 32767) q12 = 32767;
        if (q12 < -32768) q12 = -32768;
        q[j - 1] = q12;
      }
      coeffsByOrder.push(q);
    }
    return coeffsByOrder;
  }

  // Exact ZigZag mapping between signed 32-bit residuals and non-negative integers.
  function zigzagEncode(e) {
    return e >= 0 ? (e * 2) : ((-e) * 2 - 1);
  }
  function zigzagDecode(u) {
    return (u & 1) === 0 ? (u / 2) : -((u + 1) / 2);
  }

  // Search optimal Golomb-Rice parameter k in [0..14] using exact integer bit counts.
  function findOptimalRiceK(residuals, startIdx) {
    const N = residuals.length;
    let bestK = 0;
    let bestBits = Number.MAX_SAFE_INTEGER;
    for (let k = 0; k <= 14; k++) {
      let bits = 0;
      for (let n = startIdx; n < N; n++) {
        const e = residuals[n];
        const u = e >= 0 ? (e * 2) : ((-e) * 2 - 1);
        bits += (u >>> k) + 1 + k;
      }
      if (bits < bestBits) {
        bestBits = bits;
        bestK = k;
      }
    }
    return { k: bestK, riceBits: bestBits };
  }

  // Actual bit-packed Golomb-Rice encoder & decoder for true roundtrip verification.
  function encodeRiceBitstream(residuals, startIdx, k, expectedBits) {
    const buf = new Uint8Array((expectedBits + 7) >> 3);
    const mask = (1 << k) - 1;
    let bitPos = 0;
    const N = residuals.length;
    for (let n = startIdx; n < N; n++) {
      const u = zigzagEncode(residuals[n]);
      const q = u >>> k;
      const r = u & mask;
      bitPos += q; // Uint8Array is zero-initialized
      buf[bitPos >> 3] |= (1 << (7 - (bitPos & 7)));
      bitPos++;
      for (let b = k - 1; b >= 0; b--) {
        if ((r >>> b) & 1) {
          buf[bitPos >> 3] |= (1 << (7 - (bitPos & 7)));
        }
        bitPos++;
      }
    }
    return { bytes: buf, bitLength: bitPos };
  }

  function decodeRiceBitstream(buf, count, k) {
    const out = new Int32Array(count);
    const mul = 1 << k;
    let bitPos = 0;
    for (let i = 0; i < count; i++) {
      let q = 0;
      while (((buf[bitPos >> 3] >>> (7 - (bitPos & 7))) & 1) === 0) {
        q++;
        bitPos++;
      }
      bitPos++; // consume unary terminator bit 1
      let r = 0;
      for (let b = 0; b < k; b++) {
        r = (r << 1) | ((buf[bitPos >> 3] >>> (7 - (bitPos & 7))) & 1);
        bitPos++;
      }
      out[i] = zigzagDecode((q * mul) + r);
    }
    return { residuals: out, bitsRead: bitPos };
  }

  // Exact integer energy (sum of squares) for prediction gain calculation (display only).
  function sumSquaresBig(arr, startIdx) {
    let acc = 0n;
    for (let i = startIdx; i < arr.length; i++) {
      const v = BigInt(arr[i]);
      acc += v * v;
    }
    return acc;
  }

  // Evaluate LPC order p in [0..12] with exact Q12 prediction, Rice encode/decode & lossless self-test.
  function evaluateLpcOrder(x, order, coeffsQ12, sigEnergyBig) {
    const N = x.length;
    const res = new Int32Array(N);
    for (let n = 0; n < order; n++) res[n] = x[n];
    for (let n = order; n < N; n++) {
      let s = 2048n;
      for (let k = 0; k < order; k++) {
        s += BigInt(coeffsQ12[k]) * BigInt(x[n - 1 - k]);
      }
      const pred = Number(s >> 12n);
      res[n] = x[n] - pred;
    }

    const { k: riceK, riceBits } = findOptimalRiceK(res, order);
    const enc = encodeRiceBitstream(res, order, riceK, riceBits);
    const dec = decodeRiceBitstream(enc.bytes, N - order, riceK);

    // Reconstruct purely from warmup + Q12 coeffs + decoded Rice residuals.
    const rec = new Int16Array(N);
    for (let n = 0; n < order; n++) rec[n] = x[n];
    for (let n = order; n < N; n++) {
      let s = 2048n;
      for (let k = 0; k < order; k++) {
        s += BigInt(coeffsQ12[k]) * BigInt(rec[n - 1 - k]);
      }
      const pred = Number(s >> 12n);
      rec[n] = pred + dec.residuals[n - order];
    }

    let bitErrors = 0;
    for (let n = 0; n < N; n++) {
      if (rec[n] !== x[n]) bitErrors++;
    }
    if (enc.bitLength !== riceBits || dec.bitsRead !== riceBits) bitErrors++;

    const frameMetaBits = 16;
    const coeffHeaderBits = order === 0 ? 0 : (8 + order * 16);
    const warmupBits = order * 16;
    const headerBits = frameMetaBits + coeffHeaderBits + warmupBits;
    const totalBits = headerBits + riceBits;

    const resEnergyBig = sumSquaresBig(res, order);
    let predGainDb = 0;
    if (sigEnergyBig > 0n && resEnergyBig > 0n) {
      predGainDb = 10 * Math.log10(Number(sigEnergyBig) / Number(resEnergyBig));
    } else if (sigEnergyBig > 0n && resEnergyBig === 0n) {
      predGainDb = 96.3;
    }

    let peakResidual = 0;
    for (let n = order; n < N; n++) {
      const a = res[n] < 0 ? -res[n] : res[n];
      if (a > peakResidual) peakResidual = a;
    }

    return {
      family: 'LPC',
      order,
      label: 'LPC-' + order,
      coeffsQ12: Array.from(coeffsQ12),
      riceK,
      frameMetaBits,
      coeffHeaderBits,
      warmupBits,
      headerBits,
      riceBits,
      totalBits,
      bpb: totalBits / N,
      ratioPct: (totalBits / (N * 16)) * 100,
      predGainDb,
      peakResidual,
      bitErrors,
      roundtripPass: bitErrors === 0,
      recChecksum: fnv1aInt16Hex(rec),
      residuals: res
    };
  }

  // Evaluate FLAC FIXED predictor order d in [0..4] with full Rice encode/decode roundtrip check.
  function evaluateFixedOrder(x, order, sigEnergyBig) {
    const N = x.length;
    const res = new Int32Array(N);
    for (let n = 0; n < order; n++) res[n] = x[n];
    for (let n = order; n < N; n++) {
      let pred = 0;
      if (order === 1) pred = x[n - 1];
      else if (order === 2) pred = 2 * x[n - 1] - x[n - 2];
      else if (order === 3) pred = 3 * x[n - 1] - 3 * x[n - 2] + x[n - 3];
      else if (order === 4) pred = 4 * x[n - 1] - 6 * x[n - 2] + 4 * x[n - 3] - x[n - 4];
      res[n] = x[n] - pred;
    }

    const { k: riceK, riceBits } = findOptimalRiceK(res, order);
    const enc = encodeRiceBitstream(res, order, riceK, riceBits);
    const dec = decodeRiceBitstream(enc.bytes, N - order, riceK);

    const rec = new Int16Array(N);
    for (let n = 0; n < order; n++) rec[n] = x[n];
    for (let n = order; n < N; n++) {
      let pred = 0;
      if (order === 1) pred = rec[n - 1];
      else if (order === 2) pred = 2 * rec[n - 1] - rec[n - 2];
      else if (order === 3) pred = 3 * rec[n - 1] - 3 * rec[n - 2] + rec[n - 3];
      else if (order === 4) pred = 4 * rec[n - 1] - 6 * rec[n - 2] + 4 * rec[n - 3] - rec[n - 4];
      rec[n] = pred + dec.residuals[n - order];
    }

    let bitErrors = 0;
    for (let n = 0; n < N; n++) {
      if (rec[n] !== x[n]) bitErrors++;
    }
    if (enc.bitLength !== riceBits || dec.bitsRead !== riceBits) bitErrors++;

    const frameMetaBits = 16;
    const warmupBits = order * 16;
    const headerBits = frameMetaBits + warmupBits;
    const totalBits = headerBits + riceBits;

    const resEnergyBig = sumSquaresBig(res, order);
    let predGainDb = 0;
    if (sigEnergyBig > 0n && resEnergyBig > 0n) {
      predGainDb = 10 * Math.log10(Number(sigEnergyBig) / Number(resEnergyBig));
    }

    let peakResidual = 0;
    for (let n = order; n < N; n++) {
      const a = res[n] < 0 ? -res[n] : res[n];
      if (a > peakResidual) peakResidual = a;
    }

    return {
      family: 'FIXED',
      order,
      label: 'FIXED-' + order,
      coeffsQ12: order === 0 ? [] :
                 order === 1 ? [4096] :
                 order === 2 ? [8192, -4096] :
                 order === 3 ? [12288, -12288, 4096] :
                 [16384, -24576, 16384, -4096],
      riceK,
      frameMetaBits,
      coeffHeaderBits: 0,
      warmupBits,
      headerBits,
      riceBits,
      totalBits,
      bpb: totalBits / N,
      ratioPct: (totalBits / (N * 16)) * 100,
      predGainDb,
      peakResidual,
      bitErrors,
      roundtripPass: bitErrors === 0,
      recChecksum: fnv1aInt16Hex(rec),
      residuals: res
    };
  }

  // Full deterministic analysis over FIXED 0..4 and LPC 0..12 with MDL winner selection.
  function analyzeFrame(samples, options) {
    const opts = options || {};
    const sampleRate = opts.sampleRate || 22050;
    const windowKind = opts.windowKind || 'tukey';
    const maxOrder = 12;
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

    const N = samples.length;
    const srcChecksum = fnv1aInt16Hex(samples);
    const sigEnergyBig = sumSquaresBig(samples, 0);
    const coeffsByOrder = computeIntegerLpcCoeffs(samples, maxOrder, windowKind);

    const lpcResults = [];
    for (let p = 0; p <= maxOrder; p++) {
      lpcResults.push(evaluateLpcOrder(samples, p, coeffsByOrder[p], sigEnergyBig));
    }

    const fixedResults = [];
    for (let d = 0; d <= 4; d++) {
      fixedResults.push(evaluateFixedOrder(samples, d, sigEnergyBig));
    }

    // Pure integer MDL comparison on exact totalBits (tie-break: lower order).
    let bestLpc = lpcResults[0];
    for (let i = 1; i < lpcResults.length; i++) {
      if (lpcResults[i].totalBits < bestLpc.totalBits) bestLpc = lpcResults[i];
    }
    let bestFixed = fixedResults[0];
    for (let i = 1; i < fixedResults.length; i++) {
      if (fixedResults[i].totalBits < bestFixed.totalBits) bestFixed = fixedResults[i];
    }
    const overallBest = bestFixed.totalBits < bestLpc.totalBits ? bestFixed : bestLpc;

    const totalPredictors = lpcResults.length + fixedResults.length;
    let passedPredictors = 0;
    let totalBitErrors = 0;
    for (const r of lpcResults) {
      if (r.roundtripPass && r.recChecksum === srcChecksum) passedPredictors++;
      totalBitErrors += r.bitErrors;
    }
    for (const r of fixedResults) {
      if (r.roundtripPass && r.recChecksum === srcChecksum) passedPredictors++;
      totalBitErrors += r.bitErrors;
    }

    const elapsedMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;

    return {
      N,
      sampleRate,
      windowKind,
      sourceName: opts.sourceName || 'preset',
      srcChecksum,
      rawBits: N * 16,
      lpc: lpcResults,
      fixed: fixedResults,
      bestLpc,
      bestFixed,
      overallBest,
      mdlWinnerOrder: bestLpc.order,
      allRoundtripPass: passedPredictors === totalPredictors && totalBitErrors === 0,
      passedPredictors,
      totalPredictors,
      totalBitErrors,
      roundtripStatus: (passedPredictors === totalPredictors && totalBitErrors === 0)
        ? 'LOSSLESS_ROUNDTRIP_PASS'
        : 'LOSSLESS_ROUNDTRIP_FAIL',
      elapsedMs,
      samples
    };
  }

  // Pure-integer RIFF 16-bit PCM WAV Parser (client-side, zero external deps).
  function parseWav16(arrayBuffer, options) {
    const opts = options || {};
    const channelMode = opts.channelMode || 'mid'; // 'mid' | 'left' | 'right'
    const maxFrame = opts.frameSize || 4096;
    const offsetReq = opts.offsetSamples || 0;

    if (!arrayBuffer || arrayBuffer.byteLength < 44) {
      throw new Error('WAV too short (< 44 bytes)');
    }
    const dv = new DataView(arrayBuffer);
    const tag4 = (off) => String.fromCharCode(
      dv.getUint8(off), dv.getUint8(off + 1), dv.getUint8(off + 2), dv.getUint8(off + 3)
    );
    if (tag4(0) !== 'RIFF' || tag4(8) !== 'WAVE') {
      throw new Error('Not a valid RIFF/WAVE file');
    }

    let pos = 12;
    let fmt = null;
    let dataOff = -1;
    let dataLen = 0;

    while (pos + 8 <= dv.byteLength) {
      const id = tag4(pos);
      const size = dv.getUint32(pos + 4, true);
      const bodyStart = pos + 8;
      if (id === 'fmt ') {
        if (size < 16 || bodyStart + 16 > dv.byteLength) throw new Error('Truncated fmt chunk');
        fmt = {
          audioFormat: dv.getUint16(bodyStart, true),
          numChannels: dv.getUint16(bodyStart + 2, true),
          sampleRate: dv.getUint32(bodyStart + 4, true),
          bitsPerSample: dv.getUint16(bodyStart + 14, true)
        };
      } else if (id === 'data') {
        dataOff = bodyStart;
        dataLen = Math.min(size, dv.byteLength - bodyStart);
        break;
      }
      pos = bodyStart + size + (size & 1);
    }

    if (!fmt) throw new Error('Missing fmt chunk');
    if (fmt.audioFormat !== 1) throw new Error('Only uncompressed PCM (format=1) WAV is supported');
    if (fmt.bitsPerSample !== 16) throw new Error('Only 16-bit PCM WAV is supported (found ' + fmt.bitsPerSample + '-bit)');
    if (fmt.numChannels < 1 || fmt.numChannels > 2) {
      throw new Error('Only mono (1ch) or stereo (2ch) WAV is supported');
    }
    if (dataOff < 0 || dataLen < 128) throw new Error('Missing or too-short PCM data chunk');

    const bytesPerFrame = fmt.numChannels * 2;
    const totalFrames = (dataLen / bytesPerFrame) | 0;
    if (totalFrames < 64) throw new Error('WAV has fewer than 64 samples');

    const frameCount = Math.min(maxFrame, totalFrames);
    const maxOffset = Math.max(0, totalFrames - frameCount);
    const startFrame = Math.max(0, Math.min(offsetReq, maxOffset));
    const samples = new Int16Array(frameCount);

    for (let i = 0; i < frameCount; i++) {
      const bytePos = dataOff + (startFrame + i) * bytesPerFrame;
      if (fmt.numChannels === 1) {
        samples[i] = dv.getInt16(bytePos, true);
      } else {
        const L = dv.getInt16(bytePos, true);
        const R = dv.getInt16(bytePos + 2, true);
        if (channelMode === 'left') samples[i] = L;
        else if (channelMode === 'right') samples[i] = R;
        else samples[i] = (L + R) >> 1; // Lossless integer Mid channel
      }
    }

    return {
      samples,
      sampleRate: fmt.sampleRate,
      numChannels: fmt.numChannels,
      bitsPerSample: fmt.bitsPerSample,
      totalFrames,
      startFrame,
      channelMode
    };
  }

  // Pure-integer RIFF 16-bit PCM WAV encoder (mono, useful for deterministic WAV fixtures).
  function encodeWav16(samples, sampleRate) {
    const sr = sampleRate || 22050;
    const dataSize = samples.length * 2;
    const buf = new ArrayBuffer(44 + dataSize);
    const dv = new DataView(buf);
    const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(off + i, s.charCodeAt(i)); };
    writeStr(0, 'RIFF');
    dv.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    dv.setUint32(16, 16, true);
    dv.setUint16(20, 1, true); // PCM
    dv.setUint16(22, 1, true); // mono
    dv.setUint32(24, sr, true);
    dv.setUint32(28, sr * 2, true);
    dv.setUint16(32, 2, true);
    dv.setUint16(34, 16, true);
    writeStr(36, 'data');
    dv.setUint32(40, dataSize, true);
    for (let i = 0; i < samples.length; i++) {
      dv.setInt16(44 + i * 2, samples[i], true);
    }
    return buf;
  }

  const Engine = {
    SIN_Q15,
    buildWindowQ12,
    fnv1aInt16Hex,
    generatePreset,
    computeIntegerLpcCoeffs,
    zigzagEncode,
    zigzagDecode,
    findOptimalRiceK,
    encodeRiceBitstream,
    decodeRiceBitstream,
    evaluateLpcOrder,
    evaluateFixedOrder,
    analyzeFrame,
    parseWav16,
    encodeWav16
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Engine;
  }
  if (root) {
    root.ACLabEngine = Engine;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. BROWSER INTERACTIVE UI, 60 FPS CANVAS, WEBAUDIO & JSON EXPORT
  // ═══════════════════════════════════════════════════════════════════════════
  if (typeof document === 'undefined') return;

  const I18N = {
    en: {
      waveOriginal: 'Original PCM x[n]',
      waveResidual: 'Prediction Residual e[n]',
      waveSub: '16-bit integer frame',
      mdlTitle: 'MDL Cost (bits/sample) across LPC Orders p = 0..12',
      mdlRice: 'Rice Residual',
      mdlHeader: 'Header + Q12 Coeffs',
      mdlBestFixed: 'Best FIXED',
      mdlWinner: 'MDL p*',
      bpbUnit: 'bpb',
      playingOrig: 'Playing Original PCM...',
      playingRes: 'Playing Residual e[n]...',
      stopped: 'Playback stopped',
      wavLoaded: 'Loaded WAV',
      wavError: 'WAV error',
      clipLoading: 'Loading benchmark WAV clip...',
      presetNames: {
        harmonic: 'Pure Tone + Harmonics (440/880/1320 Hz)',
        transient: 'Percussive Transient / Drum Bursts',
        formant: 'Vocal Formant /a/ (All-Pole AR Resonator)',
        noise: 'Broadband Integer White Noise (xorshift32)',
        clip_fh: 'Clip: BD — Fractured Harmony (16-bit WAV)',
        clip_aai: 'Clip: BD — Awakening AI (16-bit WAV)'
      },
      passText: 'LOSSLESS_ROUNDTRIP_PASS · 0 bit errors',
      failText: 'LOSSLESS_ROUNDTRIP_FAIL'
    },
    sl: {
      waveOriginal: 'Izvirni PCM x[n]',
      waveResidual: 'Predikcijski ostanek e[n]',
      waveSub: '16-bitni celoštevilski okvir',
      mdlTitle: 'MDL strošek (bitov/vzorec) po LPC redih p = 0..12',
      mdlRice: 'Rice ostanek',
      mdlHeader: 'Glava + Q12 koef.',
      mdlBestFixed: 'Najboljši FIXED',
      mdlWinner: 'MDL p*',
      bpbUnit: 'bpb',
      playingOrig: 'Predvajam izvirni PCM...',
      playingRes: 'Predvajam ostanek e[n]...',
      stopped: 'Predvajanje ustavljeno',
      wavLoaded: 'Naložen WAV',
      wavError: 'Napaka WAV',
      clipLoading: 'Nalagam testni WAV posnetek...',
      presetNames: {
        harmonic: 'Čisti ton + harmoniki (440/880/1320 Hz)',
        transient: 'Udarni transient / boben',
        formant: 'Govorni formant /a/ (AR resonator)',
        noise: 'Širokopasovni celoštevilski šum (xorshift32)',
        clip_fh: 'Posnetek: BD — Fractured Harmony (16-bit WAV)',
        clip_aai: 'Posnetek: BD — Awakening AI (16-bit WAV)'
      },
      passText: 'LOSSLESS_ROUNDTRIP_PASS · 0 bitnih napak',
      failText: 'LOSSLESS_ROUNDTRIP_FAIL'
    }
  };

  function getLang() {
    return (document.documentElement.dataset.lang === 'sl') ? 'sl' : 'en';
  }
  function isLightTheme() {
    return document.documentElement.dataset.theme === 'light';
  }
  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function initLab() {
    const labEl = document.getElementById('ac-lpc-lab');
    if (!labEl) return;

    const canvasWave = document.getElementById('lab-canvas-wave');
    const canvasMdl = document.getElementById('lab-canvas-mdl');
    const fileInput = document.getElementById('lab-wav-input');
    const dropZone = document.getElementById('lab-dropzone');
    const windowSel = document.getElementById('lab-window-select');
    const chanSel = document.getElementById('lab-channel-select');
    const offsetWrap = document.getElementById('lab-offset-wrap');
    const offsetSlider = document.getElementById('lab-offset-slider');
    const offsetVal = document.getElementById('lab-offset-val');

    const btnPlayOrig = document.getElementById('lab-play-orig');
    const btnPlayRes = document.getElementById('lab-play-res');
    const btnStop = document.getElementById('lab-stop-audio');
    const btnExport = document.getElementById('lab-export-json');

    const elRoundtrip = document.getElementById('lab-roundtrip-badge');
    const elMdlOrder = document.getElementById('lab-kpi-order');
    const elBpb = document.getElementById('lab-kpi-bpb');
    const elRatio = document.getElementById('lab-kpi-ratio');
    const elRiceK = document.getElementById('lab-kpi-ricek');
    const elGain = document.getElementById('lab-kpi-gain');
    const elFixedBest = document.getElementById('lab-kpi-fixed');
    const elSourceInfo = document.getElementById('lab-source-info');
    const elStatusLive = document.getElementById('lab-status-live');
    const elOrderPills = document.getElementById('lab-order-pills');
    const elCoeffsBox = document.getElementById('lab-coeffs-box');
    const elFixedRow = document.getElementById('lab-fixed-row');

    const state = {
      presetKey: 'harmonic',
      windowKind: 'tukey',
      channelMode: 'mid',
      wavBuffer: null,
      wavFilename: '',
      wavOffset: 0,
      wavTotalFrames: 4096,
      analysis: null,
      inspectedFamily: 'LPC',
      inspectedOrder: 0,
      audioCtx: null,
      activeSource: null,
      playStartTime: 0,
      playDuration: 0,
      isPlaying: false,
      rafId: 0,
      barHitboxes: []
    };

    function setLiveStatus(msg) {
      if (elStatusLive) elStatusLive.textContent = msg;
    }

    function stopPlayback() {
      if (state.activeSource) {
        try { state.activeSource.stop(); } catch (_) {}
        try { state.activeSource.disconnect(); } catch (_) {}
        state.activeSource = null;
      }
      state.isPlaying = false;
      if (state.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = 0;
      }
      drawAllCanvases();
    }

    function getInspectedResult() {
      if (!state.analysis) return null;
      if (state.inspectedFamily === 'FIXED') {
        return state.analysis.fixed[state.inspectedOrder] || state.analysis.bestFixed;
      }
      return state.analysis.lpc[state.inspectedOrder] || state.analysis.bestLpc;
    }

    function runAnalysisOnSamples(samples, sampleRate, sourceName) {
      stopPlayback();
      state.analysis = Engine.analyzeFrame(samples, {
        sampleRate,
        windowKind: state.windowKind,
        sourceName
      });
      state.inspectedFamily = 'LPC';
      state.inspectedOrder = state.analysis.mdlWinnerOrder;
      renderAll();
    }

    function loadPreset(key) {
      state.presetKey = key;
      state.wavBuffer = null;
      state.wavFilename = '';
      if (offsetWrap) offsetWrap.hidden = true;
      document.querySelectorAll('.lab-preset-btn').forEach(btn => {
        const active = btn.dataset.preset === key;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      const dict = I18N[getLang()];
      if (key === 'clip_fh' || key === 'clip_aai') {
        const url = key === 'clip_fh' ? 'Clips/BD_FracturedHarmony_clip.wav' : 'Clips/BD_AwakeningAI_clip.wav';
        setLiveStatus(dict.clipLoading);
        fetch(url)
          .then(r => {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.arrayBuffer();
          })
          .then(buf => {
            state.wavBuffer = buf;
            state.wavFilename = url.split('/').pop();
            // Start 2 seconds in so clip has rich audio content
            const peek = Engine.parseWav16(buf, { channelMode: state.channelMode, frameSize: 4096, offsetSamples: 0 });
            const startOff = peek.totalFrames > 92000 ? 88200 : 0;
            state.wavOffset = startOff;
            state.wavTotalFrames = peek.totalFrames;
            applyWavBuffer();
          })
          .catch(err => {
            setLiveStatus(dict.wavError + ': ' + err.message);
          });
        return;
      }

      const gen = Engine.generatePreset(key, 4096, 22050);
      runAnalysisOnSamples(gen.samples, gen.sampleRate, dict.presetNames[key] || key);
      setLiveStatus((dict.presetNames[key] || key) + ' · ' + state.analysis.roundtripStatus);
    }

    function applyWavBuffer() {
      if (!state.wavBuffer) return;
      const dict = I18N[getLang()];
      try {
        const parsed = Engine.parseWav16(state.wavBuffer, {
          channelMode: state.channelMode,
          frameSize: 4096,
          offsetSamples: state.wavOffset
        });
        state.wavTotalFrames = parsed.totalFrames;
        const maxOff = Math.max(0, parsed.totalFrames - parsed.samples.length);
        if (offsetWrap && offsetSlider && offsetVal) {
          offsetWrap.hidden = maxOff === 0;
          offsetSlider.max = String(maxOff);
          offsetSlider.value = String(parsed.startFrame);
          offsetVal.textContent = parsed.startFrame + ' / ' + parsed.totalFrames;
        }
        const label = state.wavFilename + ' (' + parsed.sampleRate + ' Hz · ' +
          (parsed.numChannels === 2 ? ('2ch ' + parsed.channelMode.toUpperCase()) : '1ch') + ')';
        runAnalysisOnSamples(parsed.samples, parsed.sampleRate, label);
        setLiveStatus(dict.wavLoaded + ': ' + label + ' · ' + state.analysis.roundtripStatus);
      } catch (err) {
        setLiveStatus(dict.wavError + ': ' + err.message);
      }
    }

    function handleWavFile(file) {
      if (!file) return;
      state.presetKey = 'custom_wav';
      document.querySelectorAll('.lab-preset-btn').forEach(btn => {
        btn.classList.remove('active');
        btn.setAttribute('aria-pressed', 'false');
      });
      const reader = new FileReader();
      reader.onload = function (ev) {
        state.wavBuffer = ev.target.result;
        state.wavFilename = file.name;
        state.wavOffset = 0;
        applyWavBuffer();
      };
      reader.readAsArrayBuffer(file);
    }

    function playBuffer(isResidual) {
      if (!state.analysis) return;
      stopPlayback();
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!state.audioCtx) state.audioCtx = new AudioCtx();
      if (state.audioCtx.state === 'suspended') state.audioCtx.resume();

      const resObj = getInspectedResult();
      const srcArr = isResidual ? resObj.residuals : state.analysis.samples;
      const sr = state.analysis.sampleRate;
      // Repeat frame smoothly so short 4096-sample (~185 ms) clip plays ~0.75 s for clear auditioning
      const repeats = Math.max(1, Math.min(6, Math.round((sr * 0.75) / srcArr.length)));
      const totalLen = srcArr.length * repeats;
      const audioBuf = state.audioCtx.createBuffer(1, totalLen, sr);
      const ch = audioBuf.getChannelData(0);

      for (let r = 0; r < repeats; r++) {
        const base = r * srcArr.length;
        for (let i = 0; i < srcArr.length; i++) {
          let v = srcArr[i] / 32768;
          if (v > 1) v = 1;
          if (v < -1) v = -1;
          // Tiny 32-sample edge fade to avoid click at start/end of playback
          const gIdx = base + i;
          if (gIdx < 32) v *= gIdx / 32;
          else if (gIdx > totalLen - 32) v *= (totalLen - gIdx) / 32;
          ch[gIdx] = v * 0.85;
        }
      }

      const src = state.audioCtx.createBufferSource();
      src.buffer = audioBuf;
      src.connect(state.audioCtx.destination);
      src.onended = () => {
        if (state.activeSource === src) {
          state.activeSource = null;
          state.isPlaying = false;
          if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = 0; }
          drawAllCanvases();
          setLiveStatus(I18N[getLang()].stopped);
        }
      };

      state.activeSource = src;
      state.isPlaying = true;
      state.playStartTime = state.audioCtx.currentTime;
      state.playDuration = audioBuf.duration;
      src.start();
      setLiveStatus(isResidual ? I18N[getLang()].playingRes : I18N[getLang()].playingOrig);

      if (!prefersReducedMotion()) {
        const tick = () => {
          if (!state.isPlaying) return;
          drawWaveCanvas();
          state.rafId = requestAnimationFrame(tick);
        };
        state.rafId = requestAnimationFrame(tick);
      }
    }

    function exportJson() {
      if (!state.analysis) return;
      const a = state.analysis;
      const payload = {
        tool: '8Z-Audio 0-Float Integer LPC & Rice Residual Analyzer',
        timestamp: new Date().toISOString(),
        source: a.sourceName,
        sampleRate: a.sampleRate,
        frameSamples: a.N,
        windowApodization: a.windowKind,
        pcmChecksumFNV1a: a.srcChecksum,
        roundtripStatus: a.roundtripStatus,
        verifiedPredictors: a.passedPredictors + '/' + a.totalPredictors,
        totalBitErrors: a.totalBitErrors,
        mdlWinnerLpcOrder: a.mdlWinnerOrder,
        bestLpcBpb: Number(a.bestLpc.bpb.toFixed(4)),
        bestFixedOrder: a.bestFixed.order,
        bestFixedBpb: Number(a.bestFixed.bpb.toFixed(4)),
        elapsedMs: Number(a.elapsedMs.toFixed(2)),
        lpcOrders: a.lpc.map(r => ({
          order: r.order,
          riceK: r.riceK,
          headerBits: r.headerBits,
          riceBits: r.riceBits,
          totalBits: r.totalBits,
          bpb: Number(r.bpb.toFixed(4)),
          ratioPct: Number(r.ratioPct.toFixed(2)),
          predGainDb: Number(r.predGainDb.toFixed(2)),
          roundtripPass: r.roundtripPass,
          bitErrors: r.bitErrors,
          coeffsQ12: r.coeffsQ12
        })),
        fixedOrders: a.fixed.map(r => ({
          order: r.order,
          riceK: r.riceK,
          headerBits: r.headerBits,
          riceBits: r.riceBits,
          totalBits: r.totalBits,
          bpb: Number(r.bpb.toFixed(4)),
          ratioPct: Number(r.ratioPct.toFixed(2)),
          roundtripPass: r.roundtripPass,
          bitErrors: r.bitErrors
        }))
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = '8z-audio-lpc-mdl-' + state.presetKey + '.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    // ── Render KPIs, Order Pills, FIXED row, Coeffs ──
    function renderAll() {
      const a = state.analysis;
      if (!a) return;
      const dict = I18N[getLang()];
      const cur = getInspectedResult();

      if (elRoundtrip) {
        elRoundtrip.textContent = a.allRoundtripPass
          ? (dict.passText + ' (' + a.passedPredictors + '/' + a.totalPredictors + ')')
          : dict.failText;
        elRoundtrip.className = 'lab-rt-badge ' + (a.allRoundtripPass ? 'pass' : 'fail');
        elRoundtrip.dataset.status = a.roundtripStatus;
      }

      if (elMdlOrder) elMdlOrder.textContent = 'p* = ' + a.mdlWinnerOrder;
      if (elBpb) elBpb.textContent = cur.bpb.toFixed(3) + ' ' + dict.bpbUnit;
      if (elRatio) elRatio.textContent = cur.ratioPct.toFixed(1) + '%';
      if (elRiceK) elRiceK.textContent = 'k = ' + cur.riceK;
      if (elGain) elGain.textContent = (cur.predGainDb >= 0 ? '+' : '') + cur.predGainDb.toFixed(1) + ' dB';
      if (elFixedBest) elFixedBest.textContent = 'FIXED-' + a.bestFixed.order + ' (' + a.bestFixed.bpb.toFixed(2) + ')';

      if (elSourceInfo) {
        const displayName = (state.presetKey !== 'custom_wav' && dict.presetNames[state.presetKey])
          ? dict.presetNames[state.presetKey]
          : a.sourceName;
        elSourceInfo.textContent = displayName + ' · N=' + a.N + ' · ' + a.sampleRate + ' Hz · FNV1a=' + a.srcChecksum + ' · ' + a.elapsedMs.toFixed(1) + ' ms';
      }

      // Render LPC order selector pills (p = 0..12)
      if (elOrderPills) {
        elOrderPills.innerHTML = '';
        for (const r of a.lpc) {
          const btn = document.createElement('button');
          btn.type = 'button';
          const isWinner = r.order === a.mdlWinnerOrder;
          const isSelected = state.inspectedFamily === 'LPC' && state.inspectedOrder === r.order;
          btn.className = 'lab-order-pill' + (isWinner ? ' is-winner' : '') + (isSelected ? ' is-selected' : '');
          btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
          btn.dataset.order = String(r.order);
          btn.innerHTML = '<span class="op-id">p=' + r.order + (isWinner ? ' ★' : '') + '</span>' +
                          '<span class="op-bpb">' + r.bpb.toFixed(2) + '</span>';
          btn.addEventListener('click', () => {
            state.inspectedFamily = 'LPC';
            state.inspectedOrder = r.order;
            renderAll();
          });
          elOrderPills.appendChild(btn);
        }
      }

      // Render FIXED 0..4 pills
      if (elFixedRow) {
        elFixedRow.innerHTML = '';
        for (const f of a.fixed) {
          const btn = document.createElement('button');
          btn.type = 'button';
          const isBestF = f.order === a.bestFixed.order;
          const isSelected = state.inspectedFamily === 'FIXED' && state.inspectedOrder === f.order;
          btn.className = 'lab-fixed-pill' + (isBestF ? ' is-best' : '') + (isSelected ? ' is-selected' : '');
          btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
          btn.innerHTML = '<span>FIXED-' + f.order + (isBestF ? ' ✓' : '') + '</span> <strong>' + f.bpb.toFixed(2) + ' bpb</strong>';
          btn.addEventListener('click', () => {
            state.inspectedFamily = 'FIXED';
            state.inspectedOrder = f.order;
            renderAll();
          });
          elFixedRow.appendChild(btn);
        }
      }

      // Render quantized Q12 coefficients inspector
      if (elCoeffsBox) {
        if (cur.order === 0) {
          elCoeffsBox.innerHTML = '<span class="coeff-empty">' +
            (getLang() === 'sl'
              ? 'Red 0 (brez prediktorja): e[n] = x[n], 0 koeficientnih bitov.'
              : 'Order 0 (verbatim / no predictor): e[n] = x[n], 0 coefficient bits.') +
            '</span>';
        } else {
          const headerSummary = cur.label + ' · Q12: e[n] = x[n] − ((Σ a_k·x[n−k] + 2048) >> 12) · ' +
            'hdr=' + cur.headerBits + ' b + rice=' + cur.riceBits + ' b = ' + cur.totalBits + ' b';
          const pills = cur.coeffsQ12.map((c, idx) =>
            '<span class="coeff-chip">a<sub>' + (idx + 1) + '</sub>=' + c + '</span>'
          ).join('');
          elCoeffsBox.innerHTML = '<div class="coeff-formula">' + headerSummary + '</div><div class="coeff-chips">' + pills + '</div>';
        }
      }

      drawAllCanvases();
    }

    // ── HiDPI Canvas Setup ──
    function prepCanvas(canvas, cssHeight) {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(260, Math.floor(rect.width || 640));
      const h = cssHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { ctx, w, h };
    }

    function palette() {
      if (isLightTheme()) {
        return {
          bg: '#ffffff',
          grid: 'rgba(15, 23, 42, 0.08)',
          axis: 'rgba(15, 23, 42, 0.25)',
          text: '#1e293b',
          muted: '#475569',
          cyan: '#00689d',
          green: '#0d7a4f',
          gold: '#9a5b00',
          barRice: '#0284c7',
          barHeader: '#d97706',
          barWinRice: '#059669',
          barWinHeader: '#b45309',
          selStroke: '#0f172a',
          playhead: '#dc2626'
        };
      }
      return {
        bg: '#060b14',
        grid: 'rgba(148, 163, 184, 0.10)',
        axis: 'rgba(148, 163, 184, 0.28)',
        text: '#e8edf5',
        muted: '#94a3b8',
        cyan: '#00e5ff',
        green: '#34d399',
        gold: '#f59e0b',
        barRice: '#0ea5e9',
        barHeader: '#f59e0b',
        barWinRice: '#34d399',
        barWinHeader: '#fbbf24',
        selStroke: '#ffffff',
        playhead: '#ff6b8a'
      };
    }

    function drawWaveCanvas() {
      if (!canvasWave || !state.analysis) return;
      const { ctx, w, h } = prepCanvas(canvasWave, 250);
      const pal = palette();
      const dict = I18N[getLang()];
      const a = state.analysis;
      const cur = getInspectedResult();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const padL = 12, padR = 12, padT = 26, padB = 14;
      const plotW = w - padL - padR;
      const midTop = padT + (h - padT - padB) * 0.25;
      const midBot = padT + (h - padT - padB) * 0.76;
      const ampHalf = (h - padT - padB) * 0.21;

      // Grid lines
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (let i = 1; i < 8; i++) {
        const gx = padL + (plotW * i) / 8;
        ctx.beginPath(); ctx.moveTo(gx, padT); ctx.lineTo(gx, h - padB); ctx.stroke();
      }
      // Center baselines
      ctx.strokeStyle = pal.axis;
      ctx.beginPath();
      ctx.moveTo(padL, midTop); ctx.lineTo(w - padR, midTop);
      ctx.moveTo(padL, midBot); ctx.lineTo(w - padR, midBot);
      ctx.stroke();

      // Min/Max envelope rendering per pixel column (accurate for 4096 samples)
      function drawTrace(arr, startIdx, midY, color) {
        const N = arr.length;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (let px = 0; px < plotW; px++) {
          const i0 = Math.max(startIdx, Math.floor((px * N) / plotW));
          const i1 = Math.max(i0 + 1, Math.floor(((px + 1) * N) / plotW));
          let mn = 32768, mx = -32768;
          for (let i = i0; i < i1 && i < N; i++) {
            const v = arr[i];
            if (v < mn) mn = v;
            if (v > mx) mx = v;
          }
          if (mn > mx) continue;
          const y1 = midY - Math.max(-1, Math.min(1, mx / 32768)) * ampHalf;
          const y2 = midY - Math.max(-1, Math.min(1, mn / 32768)) * ampHalf;
          const x = padL + px + 0.5;
          ctx.moveTo(x, y1);
          ctx.lineTo(x, Math.abs(y2 - y1) < 1 ? y1 + 1 : y2);
        }
        ctx.stroke();
      }

      drawTrace(a.samples, 0, midTop, pal.cyan);
      drawTrace(cur.residuals, cur.order, midBot, pal.green);

      // Labels
      ctx.font = '600 11px ui-monospace, Consolas, monospace';
      ctx.fillStyle = pal.cyan;
      ctx.fillText(dict.waveOriginal + '  (±32767)', padL + 4, 16);
      ctx.fillStyle = pal.green;
      ctx.fillText(dict.waveResidual + ' [' + cur.label + ']  peak=' + cur.peakResidual, padL + 4, (h + padT) * 0.50 + 4);

      // Live playhead cursor during WebAudio playback
      if (state.isPlaying && state.audioCtx && state.playDuration > 0) {
        const elapsed = (state.audioCtx.currentTime - state.playStartTime);
        const frac = (elapsed / state.playDuration) % 1;
        const px = padL + frac * plotW;
        ctx.strokeStyle = pal.playhead;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, padT);
        ctx.lineTo(px, h - padB);
        ctx.stroke();
      }
    }

    function drawMdlCanvas() {
      if (!canvasMdl || !state.analysis) return;
      const { ctx, w, h } = prepCanvas(canvasMdl, 250);
      const pal = palette();
      const dict = I18N[getLang()];
      const a = state.analysis;

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const padL = 42, padR = 14, padT = 34, padB = 34;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const maxBpb = 17.5; // 16-bit raw + small headroom

      // Horizontal grid lines (0, 4, 8, 12, 16 bpb)
      ctx.font = '500 10px ui-monospace, Consolas, monospace';
      for (let v = 0; v <= 16; v += 4) {
        const y = padT + plotH - (v / maxBpb) * plotH;
        ctx.strokeStyle = v === 16 ? pal.axis : pal.grid;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
        ctx.fillStyle = pal.muted;
        ctx.textAlign = 'right';
        ctx.fillText(String(v), padL - 6, y + 3);
      }

      // Draw stacked bars for LPC p = 0..12
      const count = a.lpc.length;
      const slotW = plotW / count;
      const barW = Math.max(10, Math.min(34, slotW - 6));
      state.barHitboxes = [];

      for (let i = 0; i < count; i++) {
        const r = a.lpc[i];
        const x = padL + i * slotW + (slotW - barW) / 2;
        const riceBpb = r.riceBits / a.N;
        const hdrBpb = r.headerBits / a.N;
        const totalBpb = Math.min(maxBpb, r.bpb);

        const hTotal = (totalBpb / maxBpb) * plotH;
        const hRice = (Math.min(maxBpb, riceBpb) / maxBpb) * plotH;
        const hHdr = Math.max(hdrBpb > 0 ? 2 : 0, hTotal - hRice);

        const yBase = padT + plotH;
        const yRiceTop = yBase - hRice;
        const yTop = yBase - hRice - hHdr;

        const isWinner = r.order === a.mdlWinnerOrder;
        const isSelected = state.inspectedFamily === 'LPC' && state.inspectedOrder === r.order;

        // Rice residual portion
        ctx.fillStyle = isWinner ? pal.barWinRice : pal.barRice;
        ctx.fillRect(x, yRiceTop, barW, hRice);

        // Header + Q12 Coeff overhead portion (stacked on top)
        ctx.fillStyle = isWinner ? pal.barWinHeader : pal.barHeader;
        ctx.fillRect(x, yTop, barW, hHdr);

        if (isSelected) {
          ctx.strokeStyle = pal.selStroke;
          ctx.lineWidth = 2;
          ctx.strokeRect(x - 1, yTop - 1, barW + 2, hRice + hHdr + 2);
        }

        // Value label above bar (show on desktop or for winner/selected/even)
        ctx.textAlign = 'center';
        if (w >= 460 || isWinner || isSelected || i % 2 === 0) {
          ctx.fillStyle = isWinner ? pal.green : pal.muted;
          ctx.font = (isWinner ? '700' : '500') + ' 10px ui-monospace, Consolas, monospace';
          ctx.fillText(r.bpb.toFixed(1), x + barW / 2, Math.max(padT + 10, yTop - 5));
        }

        // Winner star badge
        if (isWinner) {
          ctx.fillStyle = pal.green;
          ctx.font = '700 10px ui-monospace, Consolas, monospace';
          ctx.fillText('★ p*', x + barW / 2, Math.max(padT - 3, yTop - 17));
        }

        // X-axis order label
        ctx.fillStyle = isSelected ? pal.text : pal.muted;
        ctx.font = (isWinner || isSelected ? '700' : '500') + ' 11px ui-monospace, Consolas, monospace';
        ctx.fillText(String(r.order), x + barW / 2, h - 14);

        state.barHitboxes.push({ x: padL + i * slotW, w: slotW, order: r.order });
      }

      // Dashed horizontal reference line for best FLAC FIXED order
      const fixedY = padT + plotH - (Math.min(maxBpb, a.bestFixed.bpb) / maxBpb) * plotH;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, fixedY);
      ctx.lineTo(w - padR, fixedY);
      ctx.stroke();
      ctx.restore();

      // Legend header
      ctx.textAlign = 'left';
      ctx.font = '600 11px ui-monospace, Consolas, monospace';
      ctx.fillStyle = pal.text;
      ctx.fillText(dict.mdlTitle, padL, 14);

      // Mini legend (top right if space allows)
      ctx.font = '500 10px ui-monospace, Consolas, monospace';
      ctx.fillStyle = pal.gold;
      ctx.textAlign = 'right';
      ctx.fillText('--- ' + dict.mdlBestFixed + ' (d=' + a.bestFixed.order + ': ' + a.bestFixed.bpb.toFixed(2) + ')', w - padR, 14);
    }

    function drawAllCanvases() {
      drawWaveCanvas();
      drawMdlCanvas();
    }

    // Click on MDL bar chart selects that order
    if (canvasMdl) {
      canvasMdl.addEventListener('click', (ev) => {
        const rect = canvasMdl.getBoundingClientRect();
        const cx = ev.clientX - rect.left;
        for (const box of state.barHitboxes) {
          if (cx >= box.x && cx <= box.x + box.w) {
            state.inspectedFamily = 'LPC';
            state.inspectedOrder = box.order;
            renderAll();
            break;
          }
        }
      });
    }

    // Preset buttons
    document.querySelectorAll('.lab-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => loadPreset(btn.dataset.preset));
    });

    // Window & channel controls
    if (windowSel) {
      windowSel.addEventListener('change', () => {
        state.windowKind = windowSel.value;
        if (state.wavBuffer) applyWavBuffer();
        else loadPreset(state.presetKey);
      });
    }
    if (chanSel) {
      chanSel.addEventListener('change', () => {
        state.channelMode = chanSel.value;
        if (state.wavBuffer) applyWavBuffer();
      });
    }
    if (offsetSlider) {
      offsetSlider.addEventListener('input', () => {
        state.wavOffset = parseInt(offsetSlider.value, 10) || 0;
        if (state.wavBuffer) applyWavBuffer();
      });
    }

    // WAV upload & drag/drop
    if (fileInput) {
      fileInput.addEventListener('change', () => {
        if (fileInput.files && fileInput.files[0]) handleWavFile(fileInput.files[0]);
      });
    }
    if (dropZone) {
      ['dragenter', 'dragover'].forEach(evName => {
        dropZone.addEventListener(evName, (e) => {
          e.preventDefault();
          dropZone.classList.add('dragover');
        });
      });
      ['dragleave', 'drop'].forEach(evName => {
        dropZone.addEventListener(evName, (e) => {
          e.preventDefault();
          dropZone.classList.remove('dragover');
        });
      });
      dropZone.addEventListener('drop', (e) => {
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) handleWavFile(f);
      });
    }

    // Playback & Export buttons
    if (btnPlayOrig) btnPlayOrig.addEventListener('click', () => playBuffer(false));
    if (btnPlayRes) btnPlayRes.addEventListener('click', () => playBuffer(true));
    if (btnStop) btnStop.addEventListener('click', () => { stopPlayback(); setLiveStatus(I18N[getLang()].stopped); });
    if (btnExport) btnExport.addEventListener('click', exportJson);

    // React to theme / language / viewport resize
    window.addEventListener('ac-theme-change', drawAllCanvases);
    window.addEventListener('ac-lang-change', renderAll);
    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(drawAllCanvases, 80);
    }, { passive: true });

    // Expose inspection API for diagnostics / automated testing
    window.__acLabState = () => state.analysis;
    window.__acLabLoadPreset = loadPreset;

    // Boot with deterministic Harmonic preset
    loadPreset('harmonic');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLab);
  } else {
    initLab();
  }
})(typeof window !== 'undefined' ? window : globalThis);
