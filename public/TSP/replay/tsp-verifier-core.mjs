// 8zTSP Independent 0-Float O(N) TSPLIB + .tour Verifier Core (BD x AI Lab, 2026-12-25)
// Strictly 0-Float (100% BigInt integer arithmetic) for coordinate parsing, bijection checking,
// exact TSPLIB EUC_2D / EUC_3D / CEIL_2D edge lengths, total tour length, and TOP-K seam ranking.

const MAX_REPORT_ITEMS = 12;

// Known north-up orientation overrides for latitude/longitude Waterloo TSP files
// (Waterloo stores lat as X, west-longitude or east-longitude as Y).
export const KNOWN_ORIENTATIONS = Object.freeze({
  nu3496: { swapXY: true, flipX: true, flipY: false, xScale: 0.975783, label: 'Nicaragua (north up)' },
  qa194: { swapXY: true, flipX: false, flipY: false, xScale: 0.903, label: 'Qatar (north up)' },
  si6035_gurs_20261115: { swapXY: false, flipX: false, flipY: false, xScale: 1, label: 'Slovenia D96/TM (north up)' },
});

/**
 * Pure-integer bit length of a non-negative BigInt (zero floats, zero strings).
 */
export function bigintBitLength(n) {
  if (n <= 0n) return 0;
  let bits = 0;
  let v = n;
  while (v >= (1n << 64n)) { v >>= 64n; bits += 64; }
  while (v >= (1n << 16n)) { v >>= 16n; bits += 16; }
  while (v >= (1n << 4n)) { v >>= 4n; bits += 4; }
  while (v > 0n) { v >>= 1n; bits += 1; }
  return bits;
}

/**
 * Exact integer square root: returns floor(sqrt(n)) for any BigInt n >= 0n.
 * Invariant guaranteed: r * r <= n && (r + 1n) * (r + 1n) > n.
 */
export function bigintIsqrt(n) {
  if (n < 0n) throw new RangeError('Negative radicand in bigintIsqrt');
  if (n < 2n) return n;
  const bl = bigintBitLength(n);
  let x = 1n << BigInt((bl + 1) >> 1);
  while (true) {
    const y = (x + n / x) >> 1n;
    if (y >= x) break;
    x = y;
  }
  while (x * x > n) x -= 1n;
  while ((x + 1n) * (x + 1n) <= n) x += 1n;
  return x;
}

/**
 * Parse a decimal / scientific-notation numeric token without floating point.
 * Returns { neg: boolean, digits: string, exp: number } representing (-1)^neg * BigInt(digits) * 10^exp.
 */
export function parseDecimalToken(raw) {
  const m = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/.exec(raw);
  if (!m) return null;
  const neg = m[1] === '-';
  const intPart = m[2] || '';
  const fracPart = m[3] || m[4] || '';
  const expPart = m[5] ? parseInt(m[5], 10) : 0;
  if (!Number.isSafeInteger(expPart) || Math.abs(expPart) > 1000) return null;
  let digits = (intPart + fracPart).replace(/^0+/, '');
  if (!digits) return { neg: false, digits: '0', exp: 0 };
  let exp = expPart - fracPart.length;
  // Strip trailing zeros to keep exponent compact
  let end = digits.length;
  while (end > 1 && digits.charCodeAt(end - 1) === 48) {
    end -= 1;
    exp += 1;
  }
  if (end !== digits.length) digits = digits.slice(0, end);
  return { neg, digits, exp };
}

function pow10BigInt(k) {
  if (k <= 0) return 1n;
  return 10n ** BigInt(k);
}

/**
 * Exact 0-Float TSPLIB edge distance between two BigInt-scaled points.
 * True squared distance is d2 / scale2.
 * - EUC_2D / EUC_3D: TSPLIB nint(sqrt(d2 / scale2)) = floor(sqrt(d2 / scale2) + 1/2)
 *   Verified exactly via 4 * d2 >= (2q + 1)^2 * scale2 where q = isqrt(floor(d2 / scale2)).
 * - CEIL_2D: ceil(sqrt(d2 / scale2))
 *   Verified exactly via q^2 * scale2 === d2 ? q : q + 1.
 */
export function exactEdgeDistance(dx, dy, dz, is3d, metric, scale2) {
  const d2 = dx * dx + dy * dy + (is3d ? dz * dz : 0n);
  if (d2 === 0n) return 0n;
  const q = bigintIsqrt(d2 / scale2);
  if (metric === 'CEIL_2D') {
    return q * q * scale2 === d2 ? q : q + 1n;
  }
  // EUC_2D or EUC_3D (TSPLIB half-up rounding, matching Concorde & LKH)
  const twoQPlus1 = (q << 1n) + 1n;
  return (d2 << 2n) >= twoQPlus1 * twoQPlus1 * scale2 ? q + 1n : q;
}

/**
 * Format an integer percentage (basis points * 10 = thousandths of a percent) strictly without floats.
 */
export function formatBigIntPercent(part, total) {
  if (total <= 0n) return '0.000%';
  const scaled = (part * 100000n + (total >> 1n)) / total;
  const whole = scaled / 1000n;
  const frac = (scaled % 1000n).toString().padStart(3, '0');
  return `${whole.toString()}.${frac}%`;
}

/**
 * Format BigInt with grouping separators (locale-aware string manipulation, 0-Float).
 */
export function formatBigIntGrouped(val, sep = ',') {
  const s = val.toString();
  const neg = s.startsWith('-');
  const body = neg ? s.slice(1) : s;
  let out = '';
  for (let i = 0; i < body.length; i++) {
    if (i > 0 && (body.length - i) % 3 === 0) out += sep;
    out += body[i];
  }
  return neg ? '-' + out : out;
}

/**
 * Pure-JS SHA-256 fallback (FIPS 180-4) used only if Web Crypto SubtleCrypto is unavailable.
 */
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256Pure(bytes) {
  const len = bytes.length;
  const bitLenHi = Math.floor(len / 0x20000000);
  const bitLenLo = (len << 3) >>> 0;
  const paddedLen = ((len + 9 + 63) & ~63);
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

export async function sha256Hex(uint8Array) {
  try {
    if (globalThis.crypto && globalThis.crypto.subtle && typeof globalThis.crypto.subtle.digest === 'function') {
      const digest = await globalThis.crypto.subtle.digest('SHA-256', uint8Array);
      const view = new Uint8Array(digest);
      let hex = '';
      for (let i = 0; i < view.length; i++) hex += view[i].toString(16).padStart(2, '0');
      return hex;
    }
  } catch (_) {}
  return sha256Pure(uint8Array);
}

/**
 * Parse a TSPLIB .tsp instance strictly in 0-Float BigInt coordinates.
 */
export function parseTspText(text) {
  const lines = text.split(/\r?\n/);
  const header = {};
  let sectionLine = -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const upper = line.toUpperCase();
    if (upper.startsWith('NODE_COORD_SECTION')) {
      sectionLine = i + 1;
      break;
    }
    const colon = line.indexOf(':');
    if (colon !== -1) {
      const k = line.slice(0, colon).trim().toUpperCase();
      const v = line.slice(colon + 1).trim();
      header[k] = header[k] ? `${header[k]} | ${v}` : v;
    } else {
      const parts = line.split(/\s+/);
      if (parts.length >= 2) {
        header[parts[0].toUpperCase()] = parts.slice(1).join(' ');
      }
    }
  }
  if (sectionLine === -1) {
    return { ok: false, errorCode: 'TSP_NO_SECTION', error: 'Missing NODE_COORD_SECTION in .tsp file.' };
  }

  const metric = (header.EDGE_WEIGHT_TYPE || 'EUC_2D').toUpperCase().trim();
  if (metric !== 'EUC_2D' && metric !== 'EUC_3D' && metric !== 'CEIL_2D') {
    return {
      ok: false,
      errorCode: 'UNSUPPORTED_METRIC',
      metric,
      error: `Unsupported EDGE_WEIGHT_TYPE "${metric}". Supported: EUC_2D, EUC_3D, CEIL_2D.`,
    };
  }
  const is3d = metric === 'EUC_3D';
  const dim = parseInt(header.DIMENSION || '', 10);
  if (!Number.isInteger(dim) || dim < 3 || dim > 5000000) {
    return { ok: false, errorCode: 'INVALID_DIMENSION', error: `Invalid DIMENSION "${header.DIMENSION || ''}".` };
  }

  const rawX = new Array(dim + 1);
  const rawY = new Array(dim + 1);
  const rawZ = is3d ? new Array(dim + 1) : null;
  const seen = new Uint8Array(dim + 1);
  let count = 0;
  let minExp = 0;
  const stride = is3d ? 4 : 3;

  for (let i = sectionLine; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const up = line.toUpperCase();
    if (up === 'EOF' || up === '-1' || up.startsWith('DISPLAY_DATA_SECTION') || up.startsWith('TOUR_SECTION')) break;
    const tok = line.split(/\s+/);
    if (tok.length < stride) {
      return { ok: false, errorCode: 'TSP_MALFORMED_ROW', line: i + 1, error: `Malformed coordinate row at line ${i + 1}.` };
    }
    const id = parseInt(tok[0], 10);
    if (!/^\d+$/.test(tok[0]) || id < 1 || id > dim) {
      return { ok: false, errorCode: 'TSP_ID_RANGE', line: i + 1, city: tok[0], error: `City ID ${tok[0]} outside 1..${dim} at line ${i + 1}.` };
    }
    if (seen[id]) {
      return { ok: false, errorCode: 'TSP_DUPLICATE_NODE', line: i + 1, city: id, error: `Duplicate city coordinate ID ${id} at line ${i + 1}.` };
    }
    const px = parseDecimalToken(tok[1]);
    const py = parseDecimalToken(tok[2]);
    const pz = is3d ? parseDecimalToken(tok[3]) : null;
    if (!px || !py || (is3d && !pz)) {
      return { ok: false, errorCode: 'TSP_BAD_COORD', line: i + 1, city: id, error: `Invalid coordinate value for city ${id} at line ${i + 1}.` };
    }
    seen[id] = 1;
    rawX[id] = px;
    rawY[id] = py;
    if (is3d) rawZ[id] = pz;
    if (px.exp < minExp) minExp = px.exp;
    if (py.exp < minExp) minExp = py.exp;
    if (is3d && pz.exp < minExp) minExp = pz.exp;
    count += 1;
  }

  if (count !== dim) {
    return { ok: false, errorCode: 'TSP_NODE_COUNT', expected: dim, actual: count, error: `Expected ${dim} cities, parsed ${count}.` };
  }

  const scaleDigits = minExp < 0 ? -minExp : 0;
  const scale = pow10BigInt(scaleDigits);
  const scale2 = scale * scale;

  const xs = new Array(dim + 1);
  const ys = new Array(dim + 1);
  const zs = is3d ? new Array(dim + 1) : null;

  const toScaled = (p) => {
    const shift = p.exp + scaleDigits;
    let v = BigInt(p.digits);
    if (shift > 0) v *= pow10BigInt(shift);
    else if (shift < 0) v /= pow10BigInt(-shift);
    return p.neg ? -v : v;
  };

  let minX = null, maxX = null, minY = null, maxY = null, minZ = null, maxZ = null;
  for (let id = 1; id <= dim; id++) {
    const bx = toScaled(rawX[id]);
    const by = toScaled(rawY[id]);
    xs[id] = bx;
    ys[id] = by;
    if (minX === null || bx < minX) minX = bx;
    if (maxX === null || bx > maxX) maxX = bx;
    if (minY === null || by < minY) minY = by;
    if (maxY === null || by > maxY) maxY = by;
    if (is3d) {
      const bz = toScaled(rawZ[id]);
      zs[id] = bz;
      if (minZ === null || bz < minZ) minZ = bz;
      if (maxZ === null || bz > maxZ) maxZ = bz;
    }
  }

  return {
    ok: true,
    name: (header.NAME || 'instance').trim(),
    comment: header.COMMENT || '',
    metric,
    is3d,
    dimension: dim,
    scaleDigits,
    scale,
    scale2,
    xs,
    ys,
    zs,
    bounds: { minX, maxX, minY, maxY, minZ, maxZ },
  };
}

/**
 * Parse a TSPLIB .tour file (handles multi-token lines, -1, EOF).
 */
export function parseTourText(text) {
  const lines = text.split(/\r?\n/);
  const header = {};
  let sectionLine = -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const upper = line.toUpperCase();
    if (upper.startsWith('TOUR_SECTION')) {
      sectionLine = i + 1;
      break;
    }
    const colon = line.indexOf(':');
    if (colon !== -1) {
      const k = line.slice(0, colon).trim().toUpperCase();
      const v = line.slice(colon + 1).trim();
      header[k] = header[k] ? `${header[k]} | ${v}` : v;
    }
  }
  if (sectionLine === -1) {
    return { ok: false, errorCode: 'TOUR_NO_SECTION', error: 'Missing TOUR_SECTION in .tour file.' };
  }

  const order = [];
  let badToken = null;
  outer: for (let i = sectionLine; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const words = line.split(/\s+/);
    for (let j = 0; j < words.length; j++) {
      const w = words[j];
      if (w === '-1' || w.toUpperCase() === 'EOF') break outer;
      if (!/^[+-]?\d+$/.test(w)) {
        badToken = { token: w, line: i + 1 };
        break outer;
      }
      order.push(parseInt(w, 10));
    }
  }

  if (badToken) {
    return {
      ok: false,
      errorCode: 'TOUR_BAD_TOKEN',
      token: badToken.token,
      line: badToken.line,
      error: `Non-integer token "${badToken.token}" at line ${badToken.line} in TOUR_SECTION.`,
    };
  }

  const declaredDim = header.DIMENSION ? parseInt(header.DIMENSION, 10) : null;
  return {
    ok: true,
    name: (header.NAME || '').trim(),
    comment: header.COMMENT || '',
    declaredDimension: Number.isInteger(declaredDim) ? declaredDim : null,
    order,
  };
}

/**
 * Build compact normalized Float32 display coordinates strictly for Canvas rendering
 * AFTER 0-Float verification has completed.
 */
export function buildDisplayPoints(tsp, orientationOverride = null) {
  const n = tsp.dimension;
  const { minX, maxX, minY, maxY, minZ, maxZ } = tsp.bounds;
  const key = tsp.name.toLowerCase();
  const orient = orientationOverride || KNOWN_ORIENTATIONS[key] || { swapXY: false, flipX: false, flipY: false, xScale: 1 };

  const spanX = maxX > minX ? maxX - minX : 1n;
  const spanY = maxY > minY ? maxY - minY : 1n;
  const spanZ = tsp.is3d && maxZ > minZ ? maxZ - minZ : 1n;
  const RES = 1000000n; // integer normalization into [0..1_000_000] first

  const stride = tsp.is3d ? 3 : 2;
  const out = new Float32Array(n * stride);

  // Preserve true aspect ratio across axes
  const effSpanX = orient.swapXY ? spanY : spanX;
  const effSpanY = orient.swapXY ? spanX : spanY;
  let maxSpan = effSpanX > effSpanY ? effSpanX : effSpanY;
  if (tsp.is3d && spanZ > maxSpan) maxSpan = spanZ;
  if (maxSpan <= 0n) maxSpan = 1n;

  const midX = (minX + maxX) >> 1n;
  const midY = (minY + maxY) >> 1n;
  const midZ = tsp.is3d ? ((minZ + maxZ) >> 1n) : 0n;

  for (let id = 1; id <= n; id++) {
    const rawDx = tsp.xs[id] - midX;
    const rawDy = tsp.ys[id] - midY;
    let cx = orient.swapXY ? rawDy : rawDx;
    let cy = orient.swapXY ? rawDx : rawDy;
    if (orient.flipX) cx = -cx;
    if (orient.flipY) cy = -cy;

    const nx = Number((cx * RES * 2n) / maxSpan) / 1000000;
    const ny = Number((cy * RES * 2n) / maxSpan) / 1000000;
    const base = (id - 1) * stride;
    out[base] = nx * (orient.xScale || 1);
    out[base + 1] = ny;
    if (tsp.is3d) {
      const cz = tsp.zs[id] - midZ;
      out[base + 2] = Number((cz * RES * 2n) / maxSpan) / 1000000;
    }
  }
  return { points: out, stride, orientation: orient };
}

/**
 * Full 0-Float O(N) verification of a TSPLIB .tsp instance and .tour file.
 * Accepts text strings and optional raw Uint8Arrays for exact SHA-256 hashing.
 */
export async function verifyTourZeroFloat({
  tspText,
  tourText,
  tspBytes = null,
  tourBytes = null,
  topK = 10,
  includeDisplay = true,
  orientationOverride = null,
}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const enc = new TextEncoder();
  const rawTourBytes = tourBytes || enc.encode(tourText);
  const rawTspBytes = tspBytes || enc.encode(tspText);

  const [tourSha256, tspSha256] = await Promise.all([
    sha256Hex(rawTourBytes),
    sha256Hex(rawTspBytes),
  ]);

  const tsp = parseTspText(tspText);
  if (!tsp.ok) {
    const elapsedMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
    return {
      status: 'FAIL',
      stage: 'PARSE_TSP',
      errorCode: tsp.errorCode,
      error: tsp.error,
      tourSha256,
      tspSha256,
      tourBytes: rawTourBytes.byteLength,
      tspBytes: rawTspBytes.byteLength,
      elapsedMs,
      zeroFloat: true,
    };
  }

  const tour = parseTourText(tourText);
  if (!tour.ok) {
    const elapsedMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
    return {
      status: 'FAIL',
      stage: 'PARSE_TOUR',
      errorCode: tour.errorCode,
      error: tour.error,
      instanceName: tsp.name,
      dimension: tsp.dimension,
      metric: tsp.metric,
      is3d: tsp.is3d,
      tourSha256,
      tspSha256,
      tourBytes: rawTourBytes.byteLength,
      tspBytes: rawTspBytes.byteLength,
      elapsedMs,
      zeroFloat: true,
      display: includeDisplay ? buildDisplayPoints(tsp, orientationOverride) : null,
    };
  }

  const n = tsp.dimension;
  const order = tour.order;
  const firstPos = new Int32Array(n + 1); // 0 = unseen, else 1-indexed step position
  const duplicates = [];
  const outOfRange = [];
  let duplicateCount = 0;
  let outOfRangeCount = 0;

  // O(N) bijection pass 1: range & duplicate detection
  for (let i = 0; i < order.length; i++) {
    const c = order[i];
    if (c < 1 || c > n) {
      outOfRangeCount += 1;
      if (outOfRange.length < MAX_REPORT_ITEMS) outOfRange.push({ city: c, step: i + 1 });
    } else if (firstPos[c] !== 0) {
      duplicateCount += 1;
      if (duplicates.length < MAX_REPORT_ITEMS) {
        duplicates.push({ city: c, firstStep: firstPos[c], duplicateStep: i + 1 });
      }
    } else {
      firstPos[c] = i + 1;
    }
  }

  // O(N) bijection pass 2: missing city detection
  const missing = [];
  let missingCount = 0;
  for (let id = 1; id <= n; id++) {
    if (firstPos[id] === 0) {
      missingCount += 1;
      if (missing.length < MAX_REPORT_ITEMS) missing.push(id);
    }
  }

  const lengthMismatch = order.length !== n;
  const dimHeaderMismatch = tour.declaredDimension !== null && tour.declaredDimension !== n;
  const bijectionPass = !lengthMismatch && duplicateCount === 0 && missingCount === 0 && outOfRangeCount === 0;

  if (!bijectionPass) {
    const reasons = [];
    if (outOfRangeCount > 0) reasons.push(`${outOfRangeCount} out-of-range city ID(s)`);
    if (duplicateCount > 0) reasons.push(`${duplicateCount} duplicate city visit(s) (e.g. city #${duplicates[0].city} at steps ${duplicates[0].firstStep} & ${duplicates[0].duplicateStep})`);
    if (missingCount > 0) reasons.push(`${missingCount} missing city/cities (e.g. city #${missing[0]})`);
    if (lengthMismatch) reasons.push(`tour length ${order.length} != instance dimension ${n}`);
    const elapsedMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;

    return {
      status: 'FAIL',
      stage: 'BIJECTION',
      errorCode: outOfRangeCount > 0 ? 'OUT_OF_RANGE' : (duplicateCount > 0 ? 'DUPLICATE_CITY' : (missingCount > 0 ? 'MISSING_CITY' : 'LENGTH_MISMATCH')),
      error: `Invalid permutation: ${reasons.join('; ')}.`,
      instanceName: tsp.name,
      metric: tsp.metric,
      is3d: tsp.is3d,
      dimension: n,
      tourCityCount: order.length,
      declaredTourDimension: tour.declaredDimension,
      dimHeaderMismatch,
      scaleDigits: tsp.scaleDigits,
      bijection: {
        pass: false,
        expectedN: n,
        actualN: order.length,
        uniqueVisited: n - missingCount,
        duplicateCount,
        missingCount,
        outOfRangeCount,
        duplicates,
        missing,
        outOfRange,
      },
      tourSha256,
      tspSha256,
      tourBytes: rawTourBytes.byteLength,
      tspBytes: rawTspBytes.byteLength,
      elapsedMs,
      zeroFloat: true,
      display: includeDisplay ? buildDisplayPoints(tsp, orientationOverride) : null,
      order: includeDisplay ? Int32Array.from(order) : null,
    };
  }

  // O(N) exact 0-Float distance sum & TOP-K longest edges / seams
  const k = Math.max(1, Math.min(50, topK | 0));
  const topEdges = []; // kept sorted descending by dist (BigInt), length <= k
  let minTopDist = -1n;
  let totalLength = 0n;
  let maxEdgeDist = 0n;
  let minEdgeDist = null;
  let zeroEdges = 0;

  const { xs, ys, zs, is3d, metric, scale2 } = tsp;
  for (let i = 0; i < n; i++) {
    const a = order[i];
    const b = order[i + 1 === n ? 0 : i + 1];
    const dx = xs[a] - xs[b];
    const dy = ys[a] - ys[b];
    const dz = is3d ? zs[a] - zs[b] : 0n;
    const d = exactEdgeDistance(dx, dy, dz, is3d, metric, scale2);
    totalLength += d;
    if (d === 0n) zeroEdges += 1;
    if (d > maxEdgeDist) maxEdgeDist = d;
    if (minEdgeDist === null || d < minEdgeDist) minEdgeDist = d;

    if (topEdges.length < k || d > minTopDist) {
      const item = { step: i, from: a, to: b, dist: d };
      // Insert in descending order (k <= 50, insertion is O(k) tiny)
      let pos = topEdges.length;
      while (pos > 0 && topEdges[pos - 1].dist < d) pos -= 1;
      topEdges.splice(pos, 0, item);
      if (topEdges.length > k) topEdges.pop();
      minTopDist = topEdges[topEdges.length - 1].dist;
    }
  }

  const topEdgesOut = topEdges.map((e, idx) => ({
    rank: idx + 1,
    step: e.step,
    from: e.from,
    to: e.to,
    length: e.dist.toString(),
    share: formatBigIntPercent(e.dist, totalLength),
  }));

  const meanEdge = n > 0 ? totalLength / BigInt(n) : 0n;
  const elapsedMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;

  return {
    status: 'PASS',
    stage: 'VERIFIED',
    instanceName: tsp.name,
    tspComment: tsp.comment,
    tourComment: tour.comment,
    metric,
    is3d,
    dimension: n,
    tourCityCount: n,
    scaleDigits: tsp.scaleDigits,
    dimHeaderMismatch,
    totalLength: totalLength.toString(),
    meanEdge: meanEdge.toString(),
    minEdge: (minEdgeDist ?? 0n).toString(),
    maxEdge: maxEdgeDist.toString(),
    zeroEdges,
    topEdges: topEdgesOut,
    bijection: {
      pass: true,
      expectedN: n,
      actualN: n,
      uniqueVisited: n,
      duplicateCount: 0,
      missingCount: 0,
      outOfRangeCount: 0,
      duplicates: [],
      missing: [],
      outOfRange: [],
    },
    tourSha256,
    tspSha256,
    tourBytes: rawTourBytes.byteLength,
    tspBytes: rawTspBytes.byteLength,
    elapsedMs,
    zeroFloat: true,
    display: includeDisplay ? buildDisplayPoints(tsp, orientationOverride) : null,
    order: includeDisplay ? Int32Array.from(order) : null,
  };
}
