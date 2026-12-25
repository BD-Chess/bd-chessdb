/* 8zC-M Formula DAG & 0-ULP Float Splitter — Deterministic Browser Engine
 * Clean-Room BD x AI Lab (MDL x DCC) — 100% local, zero external dependencies.
 * Guarantees exact IEEE-754 Float32 roundtrip (0 ULP, 0 bit errors, SHA-256 == PASS)
 * via bijective sortable BigInt ULP lattice + ZigZag + MDL bitstream coding.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Z8CMFormulaDag = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ---------------- 1. Pure-JS Synchronous SHA-256 (FIPS 180-4) ---------------- */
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

  function sha256Hex(bytes) {
    const len = bytes.length;
    const bitLenHi = Math.floor((len * 8) / 0x100000000);
    const bitLenLo = (len * 8) >>> 0;
    const paddedLen = ((len + 9 + 63) >> 6) << 6;
    const buf = new Uint8Array(paddedLen);
    buf.set(bytes);
    buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(paddedLen - 8, bitLenHi, false);
    dv.setUint32(paddedLen - 4, bitLenLo, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let off = 0; off < paddedLen; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
        const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map(v => v.toString(16).padStart(8, '0')).join('');
  }

  /* ---------------- 2. Exact IEEE-754 Float32 <-> Sortable BigInt ULP Lattice ---------------- */
  const _f32Buf = new ArrayBuffer(4);
  const _f32Dv = new DataView(_f32Buf);

  function f32ToU32(val) {
    _f32Dv.setFloat32(0, val, false);
    return _f32Dv.getUint32(0, false);
  }

  function u32ToF32(u32) {
    _f32Dv.setUint32(0, u32 >>> 0, false);
    return _f32Dv.getFloat32(0, false);
  }

  function u32ArrayToBytes(u32Arr) {
    const out = new Uint8Array(u32Arr.length * 4);
    const dv = new DataView(out.buffer);
    for (let i = 0; i < u32Arr.length; i++) {
      dv.setUint32(i * 4, u32Arr[i] >>> 0, false);
    }
    return out;
  }

  // Strictly bijective order-preserving mapping across all 2^32 Float32 bit patterns:
  // +0.0 -> 0n, -0.0 -> -1n, monotonic across positive and negative IEEE-754 floats.
  function u32ToOrdered(u32) {
    const u = u32 >>> 0;
    if ((u & 0x80000000) !== 0) {
      return BigInt((~u) >>> 0) - 0x80000000n;
    }
    return BigInt(u);
  }

  function orderedToU32(ord) {
    if (ord >= 0n) {
      return Number(ord) >>> 0;
    }
    const inv = Number(ord + 0x80000000n) >>> 0;
    return (~inv) >>> 0;
  }

  function zigzagEncode(r) {
    return r >= 0n ? (r << 1n) : ((-r << 1n) - 1n);
  }

  function zigzagDecode(z) {
    return (z & 1n) === 0n ? (z >> 1n) : -((z + 1n) >> 1n);
  }

  function absBig(x) { return x < 0n ? -x : x; }

  function bitLengthBig(n) {
    if (n <= 0n) return 0;
    return n.toString(2).length;
  }

  /* ---------------- 3. Pure-BigInt Rational Arithmetic & IEEE-754 Conversion ---------------- */
  function gcdBig(a, b) {
    a = absBig(a);
    b = absBig(b);
    while (b !== 0n) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a === 0n ? 1n : a;
  }

  function rat(n, d) {
    if (d === 0n) return { n: 0n, d: 1n };
    if (d < 0n) { n = -n; d = -d; }
    if (n === 0n) return { n: 0n, d: 1n };
    const g = gcdBig(n, d);
    return { n: n / g, d: d / g };
  }

  function ratAdd(a, b) { return rat(a.n * b.d + b.n * a.d, a.d * b.d); }
  function ratSub(a, b) { return rat(a.n * b.d - b.n * a.d, a.d * b.d); }
  function ratMul(a, b) { return rat(a.n * b.n, a.d * b.d); }
  function ratDiv(a, b) { return rat(a.n * b.d, a.d * b.n); }

  // Convert exact BigInt rational num/den to IEEE-754 Float32 U32 using pure BigInt
  // round-to-nearest-even (zero floating-point division, bit-identical across engines).
  function rationalToF32U32(num, den) {
    if (num === 0n || den === 0n) return 0;
    let sign = 0;
    let a = num;
    let b = den;
    if (b < 0n) { a = -a; b = -b; }
    if (a < 0n) { sign = 1; a = -a; }

    // Find floor(log2(a/b))
    let e = bitLengthBig(a) - bitLengthBig(b);
    // Adjust e so 2^e <= a/b < 2^(e+1)
    if (e >= 0) {
      if (a < (b << BigInt(e))) e--;
      else if (a >= (b << BigInt(e + 1))) e++;
    } else {
      const sh = BigInt(-e);
      if ((a << sh) < b) e--;
      else if ((a << BigInt(-e - 1)) >= b) e++;
    }

    if (e > 127) {
      return ((sign << 31) | 0x7f800000) >>> 0; // +/- Infinity
    }

    // Subnormal range: e < -126
    if (e < -126) {
      if (e < -150) return (sign << 31) >>> 0; // +/- 0.0
      const shift = 149; // value * 2^149 = subnormal significand
      const scaledA = a << BigInt(shift);
      let q = scaledA / b;
      const rem = scaledA % b;
      const twoRem = rem << 1n;
      if (twoRem > b || (twoRem === b && (q & 1n) === 1n)) q += 1n;
      if (q >= 0x800000n) {
        return ((sign << 31) | (1 << 23)) >>> 0;
      }
      return ((sign << 31) | Number(q)) >>> 0;
    }

    // Normal range: significand = round_even((a / b) * 2^(23 - e)) in [2^23, 2^24]
    const shift = 23 - e;
    let q, rem, denom;
    if (shift >= 0) {
      const scaledA = a << BigInt(shift);
      q = scaledA / b;
      rem = scaledA % b;
      denom = b;
    } else {
      const scaledB = b << BigInt(-shift);
      q = a / scaledB;
      rem = a % scaledB;
      denom = scaledB;
    }
    const twoRem = rem << 1n;
    if (twoRem > denom || (twoRem === denom && (q & 1n) === 1n)) {
      q += 1n;
    }
    let expField = e + 127;
    if (q >= 0x1000000n) {
      q >>= 1n;
      expField += 1;
      if (expField >= 255) return ((sign << 31) | 0x7f800000) >>> 0;
    }
    const mant = Number(q & 0x7fffffn);
    return ((sign << 31) | (expField << 23) | mant) >>> 0;
  }

  // Exact BigInt rational from Float32 bit pattern (exact dyadic rational)
  function f32U32ToExactRat(u32) {
    const sign = (u32 >>> 31) ? -1n : 1n;
    const exp = (u32 >>> 23) & 0xff;
    const frac = u32 & 0x7fffff;
    if (exp === 255) return { n: 0n, d: 1n }; // Inf/NaN guarded
    if (exp === 0) {
      if (frac === 0) return { n: 0n, d: 1n };
      return rat(sign * BigInt(frac), 1n << 149n);
    }
    const mant = BigInt(0x800000 | frac);
    const e = exp - 150;
    if (e >= 0) return { n: sign * (mant << BigInt(e)), d: 1n };
    return rat(sign * mant, 1n << BigInt(-e));
  }

  // Bounded continued-fraction rational simplification (pure BigInt)
  function simplifyRat(r, maxDen) {
    if (r.d <= maxDen) return r;
    const neg = r.n < 0n;
    let a = absBig(r.n);
    let b = r.d;
    let p0 = 0n, q0 = 1n;
    let p1 = 1n, q1 = 0n;
    while (b !== 0n) {
      const q = a / b;
      const p2 = q * p1 + p0;
      const q2 = q * q1 + q0;
      if (q2 > maxDen) {
        const k = (maxDen - q0) / q1;
        if (k > 0n) {
          const pk = k * p1 + p0;
          const qk = k * q1 + q0;
          // Compare |pk/qk - r| vs |p1/q1 - r|
          const lhs = absBig(pk * r.d - absBig(r.n) * qk) * q1;
          const rhs = absBig(p1 * r.d - absBig(r.n) * q1) * qk;
          if (lhs < rhs) return rat(neg ? -pk : pk, qk);
        }
        break;
      }
      p0 = p1; q0 = q1;
      p1 = p2; q1 = q2;
      const rem = a % b;
      a = b; b = rem;
    }
    return rat(neg ? -p1 : p1, q1);
  }

  // Exact BigInt Gaussian elimination over Q for (d+1)x(d+1) linear system
  function solveRationalSystem(mat, rhs) {
    const m = mat.length;
    const A = mat.map((row, i) => row.map(c => ({ n: c.n, d: c.d })).concat([{ n: rhs[i].n, d: rhs[i].d }]));
    for (let col = 0; col < m; col++) {
      let piv = col;
      while (piv < m && A[piv][col].n === 0n) piv++;
      if (piv === m) return null;
      if (piv !== col) { const tmp = A[col]; A[col] = A[piv]; A[piv] = tmp; }
      const pVal = A[col][col];
      for (let j = col; j <= m; j++) A[col][j] = ratDiv(A[col][j], pVal);
      for (let i = 0; i < m; i++) {
        if (i === col || A[i][col].n === 0n) continue;
        const factor = A[i][col];
        for (let j = col; j <= m; j++) {
          A[i][j] = ratSub(A[i][j], ratMul(factor, A[col][j]));
        }
      }
    }
    return A.map(row => row[m]);
  }

  // Exact BigInt least-squares polynomial fit of degree d on integer-scaled values
  function fitPolyRational(u32Arr, deg, maxDen) {
    const n = u32Arr.length;
    if (n <= deg) return null;

    // Choose deterministic integer scale S so float values preserve ~6-7 sig digits without huge BigInts
    let maxAbs = 0;
    const vals = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const v = u32ToF32(u32Arr[i]);
      if (!Number.isFinite(v)) return null;
      vals[i] = v;
      if (Math.abs(v) > maxAbs) maxAbs = Math.abs(v);
    }
    let scale = 10000n;
    if (maxAbs > 1e5) scale = 100n;
    else if (maxAbs > 0 && maxAbs < 1) scale = 1000000n;
    const scaleNum = Number(scale);

    const yScaled = new Array(n);
    for (let i = 0; i < n; i++) {
      yScaled[i] = BigInt(Math.round(vals[i] * scaleNum));
    }

    const m = deg + 1;
    // Compute power sums S_k = sum_{i=0}^{n-1} i^k in exact BigInt
    const powSums = new Array(2 * m).fill(0n);
    const rhsSums = new Array(m).fill(0n);
    for (let i = 0; i < n; i++) {
      const bi = BigInt(i);
      let p = 1n;
      for (let k = 0; k < 2 * m - 1; k++) {
        powSums[k] += p;
        if (k < m) rhsSums[k] += p * yScaled[i];
        p *= bi;
      }
    }

    const mat = [];
    const rhs = [];
    for (let r = 0; r < m; r++) {
      const row = [];
      for (let c = 0; c < m; c++) row.push({ n: powSums[r + c], d: 1n });
      mat.push(row);
      rhs.push(rat(rhsSums[r], scale));
    }
    const sol = solveRationalSystem(mat, rhs);
    if (!sol) return null;
    return sol.map(c => simplifyRat(c, maxDen));
  }

  function evalPolyRationalToU32(coeffs, idx) {
    const x = BigInt(idx);
    // Horner in exact BigInt rational: c_0 + c_1*x + ... + c_d*x^d
    let num = 0n;
    let den = 1n;
    for (let k = coeffs.length - 1; k >= 0; k--) {
      // (num/den)*x + c.n/c.d = (num*x*c.d + c.n*den) / (den*c.d)
      const c = coeffs[k];
      num = num * x * c.d + c.n * den;
      den = den * c.d;
      if (num !== 0n && den > 1000000000000n) {
        const g = gcdBig(num, den);
        num /= g;
        den /= g;
      }
    }
    return rationalToF32U32(num, den);
  }

  /* ---------------- 4. Pure-BigInt Deterministic Sine (Zero Float Drift!) ---------------- */
  // Evaluates sin(2*pi * phaseNum / phaseDen) in Q30 fixed-point using exact BigInt
  // Taylor polynomial on reduced angle theta in [-pi/2, pi/2]. Exact to < 0.25 ULP of Float32!
  const Q30 = 1n << 30n;
  // pi * 2^30 = 3373259426.02... -> 3373259426n
  const PI_Q30 = 3373259426n;
  const HALF_PI_Q30 = PI_Q30 >> 1n;

  function sinTurnQ30(turnNum, turnDen) {
    // Reduce turnNum / turnDen modulo 1 into [0, turnDen)
    let m = turnNum % turnDen;
    if (m < 0n) m += turnDen;
    // Map quadrant using 4*m / turnDen
    const q4 = m * 4n;
    let sign = 1n;
    let uNum; // in [0, turnDen] representing [0, pi/2]
    if (q4 < turnDen) {
      uNum = q4;
      sign = 1n;
    } else if (q4 < turnDen * 2n) {
      uNum = turnDen * 2n - q4;
      sign = 1n;
    } else if (q4 < turnDen * 3n) {
      uNum = q4 - turnDen * 2n;
      sign = -1n;
    } else {
      uNum = turnDen * 4n - q4;
      sign = -1n;
    }
    // theta in Q30 = (uNum / turnDen) * (pi / 2)
    const x = (uNum * HALF_PI_Q30 + (turnDen >> 1n)) / turnDen;
    const x2 = (x * x) >> 30n;
    // sin(x) ~= x * (1 - x^2/6 * (1 - x^2/20 * (1 - x^2/42 * (1 - x^2/72 * (1 - x^2/110)))))
    let acc = Q30 - ((x2 * Q30) / (110n * Q30));
    acc = Q30 - ((x2 * acc) / (72n * Q30));
    acc = Q30 - ((x2 * acc) / (42n * Q30));
    acc = Q30 - ((x2 * acc) / (20n * Q30));
    acc = Q30 - ((x2 * acc) / (6n * Q30));
    const res = (x * acc) >> 30n;
    return sign * res;
  }

  function evalSinQuantToU32(params, idx) {
    // params: { dc: rat, amp: rat, freqNum: BigInt, period: BigInt, phaseSteps: BigInt, phaseDen: BigInt, quantDen: BigInt }
    // turn = idx * freqNum / period + phaseSteps / phaseDen
    const turnNum = BigInt(idx) * params.freqNum * params.phaseDen + params.phaseSteps * params.period;
    const turnDen = params.period * params.phaseDen;
    const sQ30 = sinTurnQ30(turnNum, turnDen);
    // value = dc + amp * (sQ30 / Q30)
    const ampTermNum = params.amp.n * sQ30;
    const ampTermDen = params.amp.d * Q30;
    let num = params.dc.n * ampTermDen + ampTermNum * params.dc.d;
    let den = params.dc.d * ampTermDen;
    if (params.quantDen > 0n) {
      // Round to nearest 1 / quantDen in exact BigInt!
      const scaled = num * params.quantDen;
      const neg = scaled < 0n;
      const absScaled = neg ? -scaled : scaled;
      const rounded = (absScaled + (den >> 1n)) / den;
      return rationalToF32U32(neg ? -rounded : rounded, params.quantDen);
    }
    return rationalToF32U32(num, den);
  }

  function fitSinQuant(u32Arr) {
    const n = u32Arr.length;
    if (n < 8) return null;
    const vals = new Float64Array(n);
    let sum = 0, minV = Infinity, maxV = -Infinity;
    for (let i = 0; i < n; i++) {
      const v = u32ToF32(u32Arr[i]);
      if (!Number.isFinite(v)) return null;
      vals[i] = v;
      sum += v;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const span = maxV - minV;
    if (span < 1e-9) return null;
    const mean = sum / n;

    // Candidate rational periods P in [4, Math.min(64, n)] and harmonics k in [1, 3]
    let bestScore = Infinity;
    let bestCand = null;
    const maxP = Math.min(64, n);
    const phaseDen = 64n;

    for (let P = 4; P <= maxP; P++) {
      const kMax = P >= 12 ? 2 : 1;
      for (let k = 1; k <= kMax; k++) {
        if (gcdBig(BigInt(k), BigInt(P)) !== 1n) continue;
        if (k * 2 >= P) continue; // below Nyquist
        const w = (2 * Math.PI * k) / P;
        let cs = 0, sn = 0, cc = 0, ss = 0, sc = 0;
        for (let i = 0; i < n; i++) {
          const c = Math.cos(w * i);
          const s = Math.sin(w * i);
          const y = vals[i] - mean;
          cs += y * c;
          sn += y * s;
          cc += c * c;
          ss += s * s;
          sc += c * s;
        }
        const det = cc * ss - sc * sc;
        if (Math.abs(det) < 1e-9) continue;
        const aCos = (cs * ss - sn * sc) / det;
        const bSin = (sn * cc - cs * sc) / det;
        const amp = Math.hypot(aCos, bSin);
        if (amp < span * 0.15) continue;
        const phi = Math.atan2(aCos, bSin); // bSin*sin + aCos*cos = amp*sin(w*i + phi)
        let errSq = 0;
        for (let i = 0; i < n; i++) {
          const pred = mean + amp * Math.sin(w * i + phi);
          const d = vals[i] - pred;
          errSq += d * d;
        }
        if (errSq < bestScore) {
          bestScore = errSq;
          bestCand = { P, k, mean, amp, phi };
        }
      }
    }
    if (!bestCand) return null;

    // Quantize DC, amplitude, phase across denominator bounds [16, 64, 256] under true MDL bit-cost
    let normPhi = bestCand.phi / (2 * Math.PI);
    normPhi = ((normPhi % 1) + 1) % 1;
    const phaseSteps = BigInt(Math.round(normPhi * Number(phaseDen))) % phaseDen;

    const quantCandidates = [0n, 1n, 2n, 4n, 8n, 10n, 16n, 32n, 64n, 100n];
    const denBounds = [16n, 64n, 256n];
    const seenPairs = new Set();
    const pairList = [];
    for (const denB of denBounds) {
      const dcRat = simplifyRat(rat(BigInt(Math.round(bestCand.mean * 10000)), 10000n), denB);
      const ampRat = simplifyRat(rat(BigInt(Math.round(bestCand.amp * 10000)), 10000n), denB);
      const key = `${dcRat.n}/${dcRat.d}|${ampRat.n}/${ampRat.d}`;
      if (!seenPairs.has(key)) {
        seenPairs.add(key);
        pairList.push({ dcRat, ampRat });
      }
    }

    // Precompute sinTurnQ30 once per index (reused across all candidate pairs and quant steps)
    const freqNum = BigInt(bestCand.k);
    const period = BigInt(bestCand.P);
    const turnDen = period * phaseDen;
    const sinCache = new Array(n);
    const u32Ord = new Array(n);
    for (let i = 0; i < n; i++) {
      const turnNum = BigInt(i) * freqNum * phaseDen + phaseSteps * period;
      sinCache[i] = sinTurnQ30(turnNum, turnDen);
      u32Ord[i] = u32ToOrdered(u32Arr[i]);
    }

    let bestParams = null;
    let bestScoreBits = Infinity;

    for (const { dcRat, ampRat } of pairList) {
      const paramBits = gammaBitLen(zigzagEncode(dcRat.n)) + gammaBitLen(dcRat.d - 1n)
        + gammaBitLen(zigzagEncode(ampRat.n)) + gammaBitLen(ampRat.d - 1n);
      const ampDen = ampRat.d * Q30;
      const baseDen = dcRat.d * ampDen;
      const baseNums = new Array(n);
      for (let i = 0; i < n; i++) {
        baseNums[i] = dcRat.n * ampDen + ampRat.n * sinCache[i] * dcRat.d;
      }
      for (const qDen of quantCandidates) {
        let ulpBitSum = paramBits + gammaBitLen(qDen);
        let allZero = true;
        for (let i = 0; i < n; i++) {
          let predU32;
          if (qDen > 0n) {
            const scaled = baseNums[i] * qDen;
            const neg = scaled < 0n;
            const absScaled = neg ? -scaled : scaled;
            const rounded = (absScaled + (baseDen >> 1n)) / baseDen;
            predU32 = rationalToF32U32(neg ? -rounded : rounded, qDen);
          } else {
            predU32 = rationalToF32U32(baseNums[i], baseDen);
          }
          const diff = u32Ord[i] - u32ToOrdered(predU32);
          if (diff !== 0n) {
            allZero = false;
            ulpBitSum += gammaBitLen(zigzagEncode(diff));
            if (ulpBitSum >= bestScoreBits) break;
          }
        }
        if (allZero) ulpBitSum -= 10;
        if (ulpBitSum < bestScoreBits) {
          bestScoreBits = ulpBitSum;
          bestParams = {
            dc: dcRat,
            amp: ampRat,
            freqNum,
            period,
            phaseSteps,
            phaseDen,
            quantDen: qDen
          };
        }
      }
    }

    return bestParams;
  }

  /* ---------------- 5. Real BitWriter / BitReader + Elias-Gamma & Exp-Golomb ---------------- */
  class BitWriter {
    constructor() {
      this.bytes = [];
      this.cur = 0;
      this.bitsInCur = 0;
      this.bitLength = 0;
    }
    writeBit(b) {
      this.cur = (this.cur << 1) | (b ? 1 : 0);
      this.bitsInCur++;
      this.bitLength++;
      if (this.bitsInCur === 8) {
        this.bytes.push(this.cur & 0xff);
        this.cur = 0;
        this.bitsInCur = 0;
      }
    }
    writeBits(val, count) {
      const bv = typeof val === 'bigint' ? val : BigInt(val >>> 0);
      for (let i = count - 1; i >= 0; i--) {
        this.writeBit(Number((bv >> BigInt(i)) & 1n));
      }
    }
    // Elias-Gamma for non-negative BigInt v >= 0 (encodes v+1)
    writeGamma(v) {
      const x = (typeof v === 'bigint' ? v : BigInt(v)) + 1n;
      const len = bitLengthBig(x);
      for (let i = 0; i < len - 1; i++) this.writeBit(0);
      this.writeBits(x, len);
    }
    writeSignedGamma(v) {
      this.writeGamma(zigzagEncode(typeof v === 'bigint' ? v : BigInt(v)));
    }
    // Order-k Exp-Golomb for non-negative BigInt v >= 0
    writeExpGolomb(v, k) {
      const bv = typeof v === 'bigint' ? v : BigInt(v);
      const q = bv >> BigInt(k);
      this.writeGamma(q);
      if (k > 0) this.writeBits(bv & ((1n << BigInt(k)) - 1n), k);
    }
    toUint8Array() {
      const out = this.bytes.slice();
      if (this.bitsInCur > 0) {
        out.push((this.cur << (8 - this.bitsInCur)) & 0xff);
      }
      return new Uint8Array(out);
    }
  }

  class BitReader {
    constructor(u8) {
      this.u8 = u8;
      this.bitPos = 0;
    }
    readBit() {
      const byteIdx = this.bitPos >> 3;
      const bitIdx = 7 - (this.bitPos & 7);
      this.bitPos++;
      return (this.u8[byteIdx] >> bitIdx) & 1;
    }
    readBitsBig(count) {
      let v = 0n;
      for (let i = 0; i < count; i++) {
        v = (v << 1n) | BigInt(this.readBit());
      }
      return v;
    }
    readBitsNum(count) {
      return Number(this.readBitsBig(count));
    }
    readGamma() {
      let zeros = 0;
      while (this.readBit() === 0) zeros++;
      let v = 1n;
      for (let i = 0; i < zeros; i++) v = (v << 1n) | BigInt(this.readBit());
      return v - 1n;
    }
    readSignedGamma() {
      return zigzagDecode(this.readGamma());
    }
    readExpGolomb(k) {
      const q = this.readGamma();
      if (k === 0) return q;
      const rem = this.readBitsBig(k);
      return (q << BigInt(k)) | rem;
    }
  }

  function gammaBitLen(v) {
    const len = bitLengthBig(v + 1n);
    return 2 * len - 1;
  }

  function expGolombBitLen(v, k) {
    return gammaBitLen(v >> BigInt(k)) + k;
  }

  // Pick strictly MDL-optimal residual encoding among ALL_ZERO, ZERO_RLE+EG(k), and EG(k)
  function encodeResiduals(bw, residuals) {
    const zz = residuals.map(r => zigzagEncode(r));
    let allZero = true;
    for (let i = 0; i < zz.length; i++) {
      if (zz[i] !== 0n) { allZero = false; break; }
    }
    if (allZero) {
      bw.writeBits(0, 2); // resMode = 0: ALL_ZERO
      return { resMode: 'ALL_ZERO', k: 0 };
    }

    // Mode 2: Plain Exp-Golomb(k) over all zz
    let bestPlainK = 0;
    let bestPlainBits = Infinity;
    for (let k = 0; k <= 24; k++) {
      let bits = 2 + 5; // resMode + 5-bit k
      for (let i = 0; i < zz.length; i++) bits += expGolombBitLen(zz[i], k);
      if (bits < bestPlainBits) { bestPlainBits = bits; bestPlainK = k; }
    }

    // Mode 1: Zero-run RLE + Exp-Golomb(k) for non-zero entries
    // Format: [2b mode=1][5b k] then until n emitted:
    //   bit 0 -> gamma(runLen - 1) zeros
    //   bit 1 -> Exp-Golomb(zz_val - 1, k)
    let bestRleK = 0;
    let bestRleBits = Infinity;
    const tokens = [];
    for (let i = 0; i < zz.length;) {
      if (zz[i] === 0n) {
        let run = 0;
        while (i < zz.length && zz[i] === 0n) { run++; i++; }
        tokens.push({ zero: true, run });
      } else {
        tokens.push({ zero: false, val: zz[i] - 1n });
        i++;
      }
    }
    for (let k = 0; k <= 24; k++) {
      let bits = 2 + 5;
      for (let t = 0; t < tokens.length; t++) {
        const tok = tokens[t];
        bits += 1 + (tok.zero ? gammaBitLen(BigInt(tok.run - 1)) : expGolombBitLen(tok.val, k));
      }
      if (bits < bestRleBits) { bestRleBits = bits; bestRleK = k; }
    }

    if (bestRleBits < bestPlainBits) {
      bw.writeBits(1, 2);
      bw.writeBits(bestRleK, 5);
      for (let t = 0; t < tokens.length; t++) {
        const tok = tokens[t];
        if (tok.zero) {
          bw.writeBit(0);
          bw.writeGamma(BigInt(tok.run - 1));
        } else {
          bw.writeBit(1);
          bw.writeExpGolomb(tok.val, bestRleK);
        }
      }
      return { resMode: 'ZERO_RLE+EG', k: bestRleK };
    } else {
      bw.writeBits(2, 2);
      bw.writeBits(bestPlainK, 5);
      for (let i = 0; i < zz.length; i++) {
        bw.writeExpGolomb(zz[i], bestPlainK);
      }
      return { resMode: 'EXP_GOLOMB', k: bestPlainK };
    }
  }

  function decodeResiduals(br, count) {
    const resMode = br.readBitsNum(2);
    const out = new Array(count);
    if (resMode === 0) {
      for (let i = 0; i < count; i++) out[i] = 0n;
      return out;
    }
    if (resMode === 1) {
      const k = br.readBitsNum(5);
      let idx = 0;
      while (idx < count) {
        const flag = br.readBit();
        if (flag === 0) {
          const run = Number(br.readGamma()) + 1;
          for (let j = 0; j < run && idx < count; j++) out[idx++] = 0n;
        } else {
          const zzVal = br.readExpGolomb(k) + 1n;
          out[idx++] = zigzagDecode(zzVal);
        }
      }
      return out;
    }
    if (resMode === 2) {
      const k = br.readBitsNum(5);
      for (let i = 0; i < count; i++) {
        out[i] = zigzagDecode(br.readExpGolomb(k));
      }
      return out;
    }
    throw new Error('Unknown residual mode: ' + resMode);
  }

  /* ---------------- 6. Candidate Pack / Unpack (Real Lossless Archive Format "8M") ---------------- */
  const MODE_RAW = 0;
  const MODE_DELTA1_ULP = 1;
  const MODE_DELTA2_ULP = 2;
  const MODE_POLY_Q = 3;
  const MODE_SIN_QUANT = 4;
  const MODE_F32_PLANE = 5;

  function packCandidate(mode, u32Arr, params) {
    const n = u32Arr.length;
    const bw = new BitWriter();
    // 20-bit header: magic "8M" (16b) + mode (4b) + N (gamma)
    bw.writeBits(0x384d, 16);
    bw.writeBits(mode, 4);
    bw.writeGamma(BigInt(n));
    const headerBits = bw.bitLength;

    let predictedU32 = new Uint32Array(n);
    let residuals = new Array(n).fill(0n);
    let resInfo = { resMode: 'RAW', k: 0 };

    if (mode === MODE_RAW) {
      for (let i = 0; i < n; i++) {
        bw.writeBits(u32Arr[i], 32);
        predictedU32[i] = u32Arr[i];
      }
      const ruleBits = headerBits;
      const payloadBits = bw.bitLength - ruleBits;
      return { bytes: bw.toUint8Array(), totalBits: bw.bitLength, ruleBits, residualBits: payloadBits, predictedU32, residuals, resInfo };
    }

    if (mode === MODE_DELTA1_ULP) {
      bw.writeBits(u32Arr[0], 32);
      const ruleBits = bw.bitLength;
      predictedU32[0] = u32Arr[0];
      residuals[0] = 0n;
      let prevOrd = u32ToOrdered(u32Arr[0]);
      for (let i = 1; i < n; i++) {
        const curOrd = u32ToOrdered(u32Arr[i]);
        predictedU32[i] = u32Arr[i - 1];
        residuals[i] = curOrd - prevOrd;
        prevOrd = curOrd;
      }
      resInfo = encodeResiduals(bw, residuals.slice(1));
      return { bytes: bw.toUint8Array(), totalBits: bw.bitLength, ruleBits, residualBits: bw.bitLength - ruleBits, predictedU32, residuals, resInfo };
    }

    if (mode === MODE_DELTA2_ULP) {
      bw.writeBits(u32Arr[0], 32);
      if (n > 1) bw.writeBits(u32Arr[1], 32);
      const ruleBits = bw.bitLength;
      predictedU32[0] = u32Arr[0];
      if (n > 1) predictedU32[1] = u32Arr[1];
      let o0 = u32ToOrdered(u32Arr[0]);
      let o1 = n > 1 ? u32ToOrdered(u32Arr[1]) : o0;
      for (let i = 2; i < n; i++) {
        const predOrd = 2n * o1 - o0;
        const clampedPred = predOrd < -0x80000000n ? -0x80000000n : (predOrd > 0x7fffffffn ? 0x7fffffffn : predOrd);
        predictedU32[i] = orderedToU32(clampedPred);
        const curOrd = u32ToOrdered(u32Arr[i]);
        residuals[i] = curOrd - clampedPred;
        o0 = o1;
        o1 = curOrd;
      }
      resInfo = encodeResiduals(bw, n > 2 ? residuals.slice(2) : []);
      return { bytes: bw.toUint8Array(), totalBits: bw.bitLength, ruleBits, residualBits: bw.bitLength - ruleBits, predictedU32, residuals, resInfo };
    }

    if (mode === MODE_POLY_Q) {
      const coeffs = params.coeffs;
      bw.writeBits(coeffs.length - 1, 3); // degree 0..7
      for (let k = 0; k < coeffs.length; k++) {
        bw.writeSignedGamma(coeffs[k].n);
        bw.writeGamma(coeffs[k].d - 1n);
      }
      const ruleBits = bw.bitLength;
      for (let i = 0; i < n; i++) {
        const pred = evalPolyRationalToU32(coeffs, i);
        predictedU32[i] = pred;
        residuals[i] = u32ToOrdered(u32Arr[i]) - u32ToOrdered(pred);
      }
      resInfo = encodeResiduals(bw, residuals);
      return { bytes: bw.toUint8Array(), totalBits: bw.bitLength, ruleBits, residualBits: bw.bitLength - ruleBits, predictedU32, residuals, resInfo };
    }

    if (mode === MODE_SIN_QUANT) {
      bw.writeSignedGamma(params.dc.n);
      bw.writeGamma(params.dc.d - 1n);
      bw.writeSignedGamma(params.amp.n);
      bw.writeGamma(params.amp.d - 1n);
      bw.writeGamma(params.freqNum);
      bw.writeGamma(params.period - 1n);
      bw.writeGamma(params.phaseSteps);
      bw.writeGamma(params.phaseDen - 1n);
      bw.writeGamma(params.quantDen);
      const ruleBits = bw.bitLength;
      for (let i = 0; i < n; i++) {
        const pred = evalSinQuantToU32(params, i);
        predictedU32[i] = pred;
        residuals[i] = u32ToOrdered(u32Arr[i]) - u32ToOrdered(pred);
      }
      resInfo = encodeResiduals(bw, residuals);
      return { bytes: bw.toUint8Array(), totalBits: bw.bitLength, ruleBits, residualBits: bw.bitLength - ruleBits, predictedU32, residuals, resInfo };
    }

    if (mode === MODE_F32_PLANE) {
      // Explicit FMT_F32_ULP_V1 Sign+Exponent Plane (delta) + Mantissa Plane (order-1 delta)
      bw.writeBits(u32Arr[0], 32);
      const ruleBits = bw.bitLength;
      predictedU32[0] = u32Arr[0];
      const expDiffs = [];
      const mantDiffs = [];
      let prevSE = (u32Arr[0] >>> 23) & 0x1ff;
      let prevM = u32Arr[0] & 0x7fffff;
      for (let i = 1; i < n; i++) {
        const se = (u32Arr[i] >>> 23) & 0x1ff;
        const m = u32Arr[i] & 0x7fffff;
        predictedU32[i] = ((prevSE << 23) | prevM) >>> 0;
        expDiffs.push(BigInt(se - prevSE));
        mantDiffs.push(BigInt(m - prevM));
        residuals[i] = u32ToOrdered(u32Arr[i]) - u32ToOrdered(predictedU32[i]);
        prevSE = se;
        prevM = m;
      }
      const r1 = encodeResiduals(bw, expDiffs);
      const r2 = encodeResiduals(bw, mantDiffs);
      resInfo = { resMode: `SE:${r1.resMode}(k=${r1.k}) + M:${r2.resMode}(k=${r2.k})`, k: r2.k };
      return { bytes: bw.toUint8Array(), totalBits: bw.bitLength, ruleBits, residualBits: bw.bitLength - ruleBits, predictedU32, residuals, resInfo };
    }

    throw new Error('Unknown mode: ' + mode);
  }

  function unpackArchive(archiveBytes) {
    const br = new BitReader(archiveBytes);
    const magic = br.readBitsNum(16);
    if (magic !== 0x384d) throw new Error('Bad 8zC-M magic: 0x' + magic.toString(16));
    const mode = br.readBitsNum(4);
    const n = Number(br.readGamma());
    const out = new Uint32Array(n);

    if (mode === MODE_RAW) {
      for (let i = 0; i < n; i++) out[i] = br.readBitsNum(32) >>> 0;
      return out;
    }

    if (mode === MODE_DELTA1_ULP) {
      out[0] = br.readBitsNum(32) >>> 0;
      const res = decodeResiduals(br, Math.max(0, n - 1));
      let prevOrd = u32ToOrdered(out[0]);
      for (let i = 1; i < n; i++) {
        const curOrd = prevOrd + res[i - 1];
        out[i] = orderedToU32(curOrd);
        prevOrd = curOrd;
      }
      return out;
    }

    if (mode === MODE_DELTA2_ULP) {
      out[0] = br.readBitsNum(32) >>> 0;
      if (n > 1) out[1] = br.readBitsNum(32) >>> 0;
      const res = decodeResiduals(br, Math.max(0, n - 2));
      let o0 = u32ToOrdered(out[0]);
      let o1 = n > 1 ? u32ToOrdered(out[1]) : o0;
      for (let i = 2; i < n; i++) {
        const predOrd = 2n * o1 - o0;
        const clampedPred = predOrd < -0x80000000n ? -0x80000000n : (predOrd > 0x7fffffffn ? 0x7fffffffn : predOrd);
        const curOrd = clampedPred + res[i - 2];
        out[i] = orderedToU32(curOrd);
        o0 = o1;
        o1 = curOrd;
      }
      return out;
    }

    if (mode === MODE_POLY_Q) {
      const deg = br.readBitsNum(3);
      const coeffs = [];
      for (let k = 0; k <= deg; k++) {
        const num = br.readSignedGamma();
        const den = br.readGamma() + 1n;
        coeffs.push({ n: num, d: den });
      }
      const res = decodeResiduals(br, n);
      for (let i = 0; i < n; i++) {
        const pred = evalPolyRationalToU32(coeffs, i);
        out[i] = orderedToU32(u32ToOrdered(pred) + res[i]);
      }
      return out;
    }

    if (mode === MODE_SIN_QUANT) {
      const params = {
        dc: { n: br.readSignedGamma(), d: br.readGamma() + 1n },
        amp: { n: br.readSignedGamma(), d: br.readGamma() + 1n },
        freqNum: br.readGamma(),
        period: br.readGamma() + 1n,
        phaseSteps: br.readGamma(),
        phaseDen: br.readGamma() + 1n,
        quantDen: br.readGamma()
      };
      const res = decodeResiduals(br, n);
      for (let i = 0; i < n; i++) {
        const pred = evalSinQuantToU32(params, i);
        out[i] = orderedToU32(u32ToOrdered(pred) + res[i]);
      }
      return out;
    }

    if (mode === MODE_F32_PLANE) {
      out[0] = br.readBitsNum(32) >>> 0;
      const expDiffs = decodeResiduals(br, Math.max(0, n - 1));
      const mantDiffs = decodeResiduals(br, Math.max(0, n - 1));
      let prevSE = (out[0] >>> 23) & 0x1ff;
      let prevM = out[0] & 0x7fffff;
      for (let i = 1; i < n; i++) {
        const se = (prevSE + Number(expDiffs[i - 1])) & 0x1ff;
        const m = (prevM + Number(mantDiffs[i - 1])) & 0x7fffff;
        out[i] = ((se << 23) | m) >>> 0;
        prevSE = se;
        prevM = m;
      }
      return out;
    }

    throw new Error('Unknown archive mode: ' + mode);
  }

  /* ---------------- 7. Pure-JS Synchronous DEFLATE/LZ77-Style Baseline + Async Web zlib ---------------- */
  function estimateDeflateStyleBytes(rawBytes) {
    // Deterministic LZ77 (32 KiB window, min match 3) + 0-order Shannon/Huffman block cost + 6 B zlib header/adler32
    const n = rawBytes.length;
    if (n === 0) return 8;
    const freq = new Uint32Array(286); // literals 0..255 + length symbols 257..285
    let extraBits = 0;
    let tokens = 0;
    const head = new Map();

    for (let i = 0; i < n;) {
      let bestLen = 0;
      let bestDist = 0;
      if (i + 3 <= n) {
        const key = (rawBytes[i] << 16) | (rawBytes[i + 1] << 8) | rawBytes[i + 2];
        const prev = head.get(key);
        head.set(key, i);
        if (prev !== undefined && i - prev <= 32768) {
          let l = 0;
          const maxL = Math.min(258, n - i);
          while (l < maxL && rawBytes[prev + l] === rawBytes[i + l]) l++;
          if (l >= 3) {
            bestLen = l;
            bestDist = i - prev;
          }
        }
      }
      if (bestLen >= 3) {
        const lenSym = Math.min(285, 257 + Math.min(28, bestLen - 3));
        freq[lenSym]++;
        const distBits = bestDist <= 1 ? 0 : Math.ceil(Math.log2(bestDist));
        extraBits += 5 + Math.max(0, distBits - 2); // distance symbol + extra bits
        tokens++;
        for (let j = 1; j < bestLen && i + j + 3 <= n; j++) {
          const k2 = (rawBytes[i + j] << 16) | (rawBytes[i + j + 1] << 8) | rawBytes[i + j + 2];
          head.set(k2, i + j);
        }
        i += bestLen;
      } else {
        freq[rawBytes[i]]++;
        tokens++;
        i++;
      }
    }
    freq[256] = 1; // end-of-block
    tokens++;

    let huffBits = 0;
    let distinctSyms = 0;
    for (let s = 0; s < 286; s++) {
      if (freq[s] > 0) {
        distinctSyms++;
        const p = freq[s] / tokens;
        huffBits += freq[s] * Math.max(1, -Math.log2(p));
      }
    }
    // Dynamic Huffman tree header cost (~3 bits per active symbol + 17 bit header) + 6 B zlib framing
    const dynamicBytes = 6 + Math.ceil((17 + distinctSyms * 3.2 + huffBits + extraBits) / 8);
    // DEFLATE stored-block cap: 6 B zlib + 5 B stored block header + raw bytes
    const storedBytes = 6 + 5 + n;
    return Math.min(dynamicBytes, storedBytes);
  }

  async function measureRealDeflateBytes(rawBytes) {
    if (typeof CompressionStream === 'function') {
      try {
        const cs = new CompressionStream('deflate');
        const writer = cs.writable.getWriter();
        writer.write(rawBytes);
        writer.close();
        const reader = cs.readable.getReader();
        let total = 0;
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          total += value.byteLength;
        }
        return { bytes: total, method: 'real-zlib-deflate' };
      } catch (_) {
        // Fall through to deterministic estimator
      }
    }
    return { bytes: estimateDeflateStyleBytes(rawBytes), method: 'lz77-huffman-est' };
  }

  /* ---------------- 8. Finite Difference Diagnostics (Δ¹, Δ², Δ³) & Formatting ---------------- */
  function formatRat(r) {
    if (r.n === 0n) return '0';
    if (r.d === 1n) return r.n.toString();
    return `${r.n}/${r.d}`;
  }

  function formatPolyFormula(coeffs) {
    const parts = [];
    for (let k = coeffs.length - 1; k >= 0; k--) {
      const c = coeffs[k];
      if (c.n === 0n) continue;
      const neg = c.n < 0n;
      const absC = { n: absBig(c.n), d: c.d };
      const cStr = formatRat(absC);
      let term = '';
      if (k === 0) term = cStr;
      else if (k === 1) term = (absC.n === 1n && absC.d === 1n) ? 'n' : `(${cStr})·n`;
      else term = (absC.n === 1n && absC.d === 1n) ? `n^${k}` : `(${cStr})·n^${k}`;
      if (parts.length === 0) parts.push(neg ? `−${term}` : term);
      else parts.push(neg ? ` − ${term}` : ` + ${term}`);
    }
    return parts.length ? 'f(n) = ' + parts.join('') : 'f(n) = 0';
  }

  function formatSinFormula(p) {
    const dcStr = formatRat(p.dc);
    const ampStr = formatRat(p.amp);
    const freqStr = p.freqNum === 1n ? `n/${p.period}` : `${p.freqNum}n/${p.period}`;
    const phaseStr = p.phaseSteps === 0n ? '' : ` + 2π·${p.phaseSteps}/${p.phaseDen}`;
    const core = `${dcStr} + (${ampStr})·sin(2π·${freqStr}${phaseStr})`;
    return p.quantDen > 0n ? `f(n) = Q_{1/${p.quantDen}}(${core})` : `f(n) = ${core}`;
  }

  function computeFiniteDifferences(u32Arr) {
    const n = u32Arr.length;
    const vals = [];
    for (let i = 0; i < n; i++) vals.push(u32ToF32(u32Arr[i]));
    function diffs(arr) {
      const out = [];
      for (let i = 1; i < arr.length; i++) out.push(arr[i] - arr[i - 1]);
      return out;
    }
    function stats(arr) {
      if (!arr.length) return { min: 0, max: 0, spread: 0, constant: true, sample: '—' };
      let mn = Infinity, mx = -Infinity;
      for (const v of arr) { if (v < mn) mn = v; if (v > mx) mx = v; }
      const spread = mx - mn;
      const scale = Math.max(1, Math.abs(mn), Math.abs(mx));
      const constant = spread <= scale * 1e-5;
      const mid = arr[Math.floor(arr.length / 2)];
      return {
        min: mn,
        max: mx,
        spread,
        constant,
        sample: Number.isFinite(mid) ? Number(mid.toPrecision(5)).toString() : '—'
      };
    }
    const d1 = diffs(vals);
    const d2 = diffs(d1);
    const d3 = diffs(d2);
    return { d1: stats(d1), d2: stats(d2), d3: stats(d3) };
  }

  /* ---------------- 9. Input Parser & Presets ---------------- */
  function parseInputSequence(text) {
    if (typeof text !== 'string') return { error: 'empty' };
    const trimmed = text.trim();
    if (!trimmed) return { error: 'empty' };
    // Split on commas, semicolons, whitespace, newlines
    const rawTokens = trimmed.split(/[\s,;]+/).filter(Boolean);
    if (rawTokens.length < 4) return { error: 'too_short', count: rawTokens.length };
    if (rawTokens.length > 2048) return { error: 'too_long', count: rawTokens.length };

    const u32List = [];
    for (let i = 0; i < rawTokens.length; i++) {
      const tok = rawTokens[i];
      if (/^0x[0-9a-fA-F]{1,8}$/.test(tok)) {
        u32List.push(parseInt(tok, 16) >>> 0);
      } else {
        const v = Number(tok);
        if (!Number.isFinite(v)) return { error: 'invalid_token', token: tok, index: i };
        u32List.push(f32ToU32(v));
      }
    }
    return { u32: new Uint32Array(u32List) };
  }

  function buildPresets() {
    // 1. Linear Ramp (Δ¹ constant: 12.5 + (3/8)*n)
    const linear = [];
    for (let i = 0; i < 64; i++) linear.push((12.5 + 0.375 * i).toString());

    // 2. Quadratic Trajectory (Δ² constant: 100 + 3.5*n - 0.25*n^2)
    const quadratic = [];
    for (let i = 0; i < 64; i++) quadratic.push((100 + 3.5 * i - 0.25 * i * i).toString());

    // 3. Cubic Thermal Curve (Δ³ constant: 18 + 4.25*n - 0.5*n^2 + (1/64)*n^3)
    const cubic = [];
    for (let i = 0; i < 64; i++) cubic.push((18 + 4.25 * i - 0.5 * i * i + (i * i * i) / 64).toString());

    // 4. Periodic Sinusoid + Quantization (period 16, step 1/16)
    const sinQuant = [];
    const sinParams = {
      dc: rat(20n, 1n), amp: rat(12n, 1n), freqNum: 1n, period: 16n,
      phaseSteps: 0n, phaseDen: 64n, quantDen: 16n
    };
    for (let i = 0; i < 96; i++) {
      sinQuant.push(u32ToF32(evalSinQuantToU32(sinParams, i)).toString());
    }

    // 5. IEEE-754 32-bit Sensor Telemetry + Real Deterministic ULP Jitter (±1..6 ULP + 2 outliers)
    const sensor = [];
    let s = 0x51a7c3d9 >>> 0;
    function nextRand() {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17; s >>>= 0;
      s ^= s << 5; s >>>= 0;
      return s;
    }
    for (let i = 0; i < 80; i++) {
      const base = evalPolyRationalToU32([rat(4053n, 40n), rat(1n, 8n), rat(-1n, 1000n)], i);
      const r = nextRand();
      let jitter = BigInt((r % 9) - 4); // -4 .. +4 ULP
      if (i === 27) jitter = 18n;
      if (i === 59) jitter = -22n;
      const noisyU32 = orderedToU32(u32ToOrdered(base) + jitter);
      sensor.push('0x' + noisyU32.toString(16).padStart(8, '0'));
    }

    // 6. R4 Null Control: Random Float32 Noise (uncompressible by formulas -> honest negative formula gain!)
    const noise = [];
    let ns = 0x9e3779b9 >>> 0;
    for (let i = 0; i < 64; i++) {
      ns ^= ns << 13; ns >>>= 0;
      ns ^= ns >>> 17; ns >>>= 0;
      ns ^= ns << 5; ns >>>= 0;
      // Construct valid finite Float32 across exponents 118..134 with random 23-bit mantissa & sign
      const sign = (ns >>> 31) & 1;
      const exp = 118 + ((ns >>> 23) % 17);
      const mant = ns & 0x7fffff;
      const u = ((sign << 31) | (exp << 23) | mant) >>> 0;
      noise.push('0x' + u.toString(16).padStart(8, '0'));
    }

    return [
      { id: 'linear', values: linear.join(', ') },
      { id: 'quadratic', values: quadratic.join(', ') },
      { id: 'cubic', values: cubic.join(', ') },
      { id: 'sinquant', values: sinQuant.join(', ') },
      { id: 'sensor', values: sensor.join(', ') },
      { id: 'noise', values: noise.join(', ') }
    ];
  }

  /* ---------------- 10. Main MDL Arena Runner ---------------- */
  function analyzeSequenceSync(u32Arr) {
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const n = u32Arr.length;
    const rawBytes = u32ArrayToBytes(u32Arr);
    const rawBits = n * 32;
    const rawByteLen = n * 4;
    const inputSha256 = sha256Hex(rawBytes);
    const finiteDiffs = computeFiniteDifferences(u32Arr);
    const deflateEstBytes = estimateDeflateStyleBytes(rawBytes);

    const candidates = [];

    function runCandidate(id, family, formulaText, mode, params) {
      const packed = packCandidate(mode, u32Arr, params);
      const decoded = unpackArchive(packed.bytes);
      let bitMismatches = 0;
      let maxUlpDiff = 0n;
      let maxResidualUlp = 0n;
      let zeroResiduals = 0;
      for (let i = 0; i < n; i++) {
        if (decoded[i] !== u32Arr[i]) bitMismatches++;
        const d = absBig(u32ToOrdered(decoded[i]) - u32ToOrdered(u32Arr[i]));
        if (d > maxUlpDiff) maxUlpDiff = d;
        const rAbs = absBig(packed.residuals[i]);
        if (rAbs > maxResidualUlp) maxResidualUlp = rAbs;
        if (rAbs === 0n) zeroResiduals++;
      }
      const decodedSha256 = sha256Hex(u32ArrayToBytes(decoded));
      const verified = bitMismatches === 0 && maxUlpDiff === 0n && decodedSha256 === inputSha256;
      const totalBytes = packed.bytes.length;
      const savingsVsRawBits = rawBits - packed.totalBits;
      const savingsVsRawPct = rawBits > 0 ? (savingsVsRawBits / rawBits) * 100 : 0;
      candidates.push({
        id,
        family,
        formulaText,
        mode,
        totalBits: packed.totalBits,
        totalBytes,
        ruleBits: packed.ruleBits,
        residualBits: packed.residualBits,
        resInfo: packed.resInfo,
        savingsVsRawBits,
        savingsVsRawPct,
        zeroResiduals,
        maxResidualUlp: maxResidualUlp.toString(),
        bitMismatches,
        maxUlpDiff: Number(maxUlpDiff),
        verified,
        decodedSha256,
        bytes: packed.bytes,
        predictedU32: packed.predictedU32,
        residuals: packed.residuals
      });
    }

    // 1. Fail-closed RAW baseline
    runCandidate('RAW_F32', 'RAW', 'RAW IEEE-754 Float32 (no formula)', MODE_RAW, null);

    // 2. FMT_F32_ULP_V1 Lattice Δ¹ and Δ² + Sign/Exp/Mantissa plane splitter
    runCandidate('DELTA1_ULP', 'ULP', 'L[n] = L[n−1] + r[n]  (Δ¹ ULP)', MODE_DELTA1_ULP, null);
    if (n >= 3) {
      runCandidate('DELTA2_ULP', 'ULP', 'L[n] = 2·L[n−1] − L[n−2] + r[n]  (Δ² ULP)', MODE_DELTA2_ULP, null);
    }
    runCandidate('F32_PLANE', 'ULP', 'Sign+Exp Δ¹ ⊕ Mantissa Δ¹ (FMT_F32_ULP_V1)', MODE_F32_PLANE, null);

    // 3. Rational Polynomial DAGs (degrees 0, 1, 2, 3) with MDL-selected rational denominator bound
    for (let deg = 0; deg <= 3; deg++) {
      if (n <= deg + 1) continue;
      let bestDegCand = null;
      for (const maxDen of [64n, 1024n, 10000n]) {
        const coeffs = fitPolyRational(u32Arr, deg, maxDen);
        if (!coeffs) continue;
        const packed = packCandidate(MODE_POLY_Q, u32Arr, { coeffs });
        if (!bestDegCand || packed.totalBits < bestDegCand.totalBits) {
          bestDegCand = { coeffs, totalBits: packed.totalBits };
        }
      }
      if (bestDegCand) {
        const tag = deg === 0 ? 'POLY_D0' : `POLY_D${deg}`;
        const label = deg === 0 ? 'Const (Δ⁰)' : deg === 1 ? 'Linear (Δ¹)' : deg === 2 ? 'Quadratic (Δ²)' : 'Cubic (Δ³)';
        runCandidate(tag, label, formatPolyFormula(bestDegCand.coeffs), MODE_POLY_Q, { coeffs: bestDegCand.coeffs });
      }
    }

    // 4. Periodic Sinusoid + Quantization DAG
    const sinParams = fitSinQuant(u32Arr);
    if (sinParams) {
      runCandidate('SIN_QUANT_DAG', 'Periodic', formatSinFormula(sinParams), MODE_SIN_QUANT, sinParams);
    }

    // Strict MDL Arbiter: pick smallest verified totalBits (ties resolve to RAW_F32!)
    const verifiedCands = candidates.filter(c => c.verified);
    verifiedCands.sort((a, b) => {
      if (a.totalBits !== b.totalBits) return a.totalBits - b.totalBits;
      if (a.id === 'RAW_F32') return -1;
      if (b.id === 'RAW_F32') return 1;
      return 0;
    });
    const winner = verifiedCands[0];

    // Best non-RAW mathematical/ULP formula candidate (critical for R4 honesty on random noise!)
    const nonRaw = verifiedCands.filter(c => c.id !== 'RAW_F32');
    const bestFormula = nonRaw.length ? nonRaw[0] : winner;
    const mdlAdoptedFormula = winner.id !== 'RAW_F32' && winner.totalBits < rawBits;

    const elapsedMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0;

    return {
      n,
      rawBits,
      rawByteLen,
      inputSha256,
      finiteDiffs,
      deflateEstBytes,
      deflateBytes: deflateEstBytes,
      deflateMethod: 'lz77-huffman-est',
      candidates: verifiedCands,
      winner,
      bestFormula,
      mdlAdoptedFormula,
      allVerified: candidates.every(c => c.verified),
      elapsedMs,
      u32: u32Arr
    };
  }

  async function analyzeSequence(u32Arr) {
    const res = analyzeSequenceSync(u32Arr);
    const realDef = await measureRealDeflateBytes(u32ArrayToBytes(u32Arr));
    res.deflateBytes = realDef.bytes;
    res.deflateMethod = realDef.method;
    return res;
  }

  return {
    sha256Hex,
    f32ToU32,
    u32ToF32,
    u32ToOrdered,
    orderedToU32,
    zigzagEncode,
    zigzagDecode,
    rationalToF32U32,
    parseInputSequence,
    buildPresets,
    analyzeSequenceSync,
    analyzeSequence,
    unpackArchive
  };
});
