import { METRICS, LIMITS } from './gaia3d-catalog.mjs';

const K = 8, LEAF = 8, SLICE_MS = 40, SNAPSHOT_MS = 700, MAX_DOWNLOAD = 64 * 1024 * 1024;
const CANCEL = Symbol('cancel');
let data = null, active = 0, stop = false, abort = null;

const fail = (code, detail = '') => Object.assign(new Error(detail || code), { code });
const breathe = () => new Promise((r) => setTimeout(r, 0));

async function sha256(bytes) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  let s = '';
  for (const b of d) s += b.toString(16).padStart(2, '0');
  return s;
}


/* ---------- vhod ---------- */

export function decodeG3D(buffer) {
  if (buffer.byteLength < 64) throw fail('format', 'header');
  const v = new DataView(buffer);
  if (v.getUint32(0, false) !== 0x47334431) throw fail('format', 'magic'); // "G3D1"
  const head = v.getUint32(4, true), n = v.getUint32(8, true);
  const flags = v.getUint32(12, true), nSource = v.getUint32(16, true);
  const f64 = (flags & 1) !== 0, hasTour = (flags & 2) !== 0, ordered = (flags & 4) !== 0;
  const coordBytes = n * 3 * (f64 ? 8 : 4);
  if (head !== 64 || n < 8 || buffer.byteLength !== head + coordBytes + (hasTour ? n * 4 : 0)) {
    throw fail('format', 'size');
  }
  const xyz = f64 ? new Float64Array(buffer, head, n * 3) : new Float32Array(buffer, head, n * 3);
  for (let i = 0; i < xyz.length; i++) if (!Number.isFinite(xyz[i])) throw fail('format', 'nan');
  let tour = null;

  if (hasTour) tour = new Uint32Array(buffer, head + coordBytes, n).slice();
  else if (ordered) { tour = new Uint32Array(n); for (let i = 0; i < n; i++) tour[i] = i; }
  if (tour) assertPermutation(tour, n);
  return { n, nSource, f64, xyz, tour };
}

function assertPermutation(tour, n) {
  if (tour.length !== n) throw fail('tour', 'length');
  const seen = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const c = tour[i];
    if (c >= n || seen[c]) throw fail('tour', 'permutation');
    seen[c] = 1;
  }
}


function toDisplay(xyz, n) {
  let mx = 0, my = 0, mz = 0, s = 0;
  for (let i = 0; i < n * 3; i += 3) { mx += xyz[i]; my += xyz[i + 1]; mz += xyz[i + 2]; }
  mx /= n; my /= n; mz /= n;
  for (let i = 0; i < n * 3; i += 3) {
    const a = xyz[i] - mx, b = xyz[i + 1] - my, c = xyz[i + 2] - mz;
    s += a * a + b * b + c * c;
  }
  const k = 1 / (2 * Math.sqrt(s / n) || 1);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i += 3) {
    out[i] = (xyz[i] - mx) * k;
    out[i + 1] = (xyz[i + 1] - my) * k;
    out[i + 2] = (xyz[i + 2] - mz) * k;
  }
  return out;

}

function sendPoints(m, g, hash) {
  const display = toDisplay(g.xyz, g.n);
  const transfer = [display.buffer];
  if (g.tour) transfer.push(g.tour.buffer);
  self.postMessage(
    { type: 'points', runId: m.runId, n: g.n, metric: m.metric, hash, display, tour: g.tour || null },
    transfer
  );
}

async function load(m) {
  abort = new AbortController();
  const res = await fetch(m.url, { credentials: 'same-origin', signal: abort.signal });
  if (!res.ok || !res.body) throw fail('http', String(res.status));

  const total = m.bytes || Number(res.headers.get('content-length')) || 0;
  const reader = res.body.getReader(), chunks = [];
  let got = 0, last = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); got += value.length;
    if (got > MAX_DOWNLOAD) { abort.abort(); throw fail('format', 'too large'); }
    const now = performance.now();
    if (now - last > 120) { last = now; progress(m, 'download', total ? Math.min(1, got / total) : null); }
  }
  let bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
  progress(m, 'verify', null);
  // Strežnik lahko .gz sam razpakira (Content-Encoding); zato odloča magična številka.
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    if (m.sha256Gz && (await sha256(bytes)) !== m.sha256Gz) throw fail('hash', 'gz');

    if (typeof DecompressionStream === 'undefined') throw fail('gzip');
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  }
  const hash = await sha256(bytes);
  if (hash !== m.sha256Raw) throw fail('hash', 'raw');
  if (stop) throw CANCEL;
  if (m.format === 'tsplib-euc3d') {
    if (m.mode !== 'live' || m.metric !== 'euc3d') throw fail('format', 'TSPLIB catalog mode');
    const file = new File([bytes], 'catalog.tsp');
    const parsed = await readCoordinates({ ...m, file });
    if (parsed.n !== m.points || !parsed.isTsp) throw fail('count', String(parsed.n));
    data = { n: parsed.n, xyz: parsed.xyz, metric: m.metric };
    sendPoints(m, { ...data, tour: null }, hash);
    return;
  }
  const g = decodeG3D(bytes.buffer);
  if (g.nSource !== m.points) throw fail('count', String(g.nSource));
  if (m.mode === 'live') {
    if (!g.f64 || g.n !== m.points) throw fail('format', 'live needs full f64');
    data = { n: g.n, xyz: g.xyz, metric: m.metric };
  } else {
    if (!g.tour) throw fail('tour', 'missing');
    data = null; // decimiranega posnetka ni dovoljeno reševati
  }

  sendPoints(m, g, hash);
}

async function readCoordinates(m) {
  const isTsp = /\.tsp$/i.test(m.file.name);
  if (!isTsp && !/\.xyz$/i.test(m.file.name)) throw fail('ext');
  let cap = 1 << 16, xyz = new Float64Array(cap * 3);
  let n = 0, dim = 0, type = '', inCoords = !isTsp, ended = false;

  const push = (x, y, z) => {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) throw fail('line', String(n + 1));
    if (n >= LIMITS.importPoints) throw fail('many');
    if (n === cap) {
      cap = Math.min(LIMITS.importPoints, cap * 2);
      const next = new Float64Array(cap * 3);
      next.set(xyz); xyz = next;

    }
    xyz[n * 3] = x; xyz[n * 3 + 1] = y; xyz[n * 3 + 2] = z; n++;
  };
  const takeLine = (rawLine) => {
    const s = rawLine.trim();
    if (!s || ended) return;
    if (!inCoords) {
      if (/^NODE_COORD_SECTION/i.test(s)) {
        if (type !== 'EUC_3D') throw fail('tsp2d', type || '?');
        inCoords = true;
        return;
      }
      const kv = /^([A-Z_]+)\s*:\s*(.*)$/i.exec(s);
      if (kv && /^DIMENSION$/i.test(kv[1])) dim = Number(kv[2]);
      if (kv && /^EDGE_WEIGHT_TYPE$/i.test(kv[1])) type = kv[2].trim().toUpperCase();
      return;

    }
    const f = s.split(/[\s,;]+/);
    if (isTsp) {
      if (s === '-1' || /^[A-Z]/i.test(s)) { ended = true; return; }
      if (f.length < 4) throw fail('line', String(n + 1));
      push(Number(f[1]), Number(f[2]), Number(f[3]));
      return;
    }
    if (s[0] === '#' || f.length < 3) return; // komentar ali vrstica s številom točk
    const o = Number.isFinite(Number(f[0])) ? 0 : 1; // neobvezna oznaka pred koordinatami
    if (n === 0 && !Number.isFinite(Number(f[o + 2]))) return; // naslovna vrstica
    push(Number(f[o]), Number(f[o + 1]), Number(f[o + 2]));
  };

  const reader = m.file.stream().getReader(), decoder = new TextDecoder();
  let tail = '', read = 0, last = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (stop) throw CANCEL;
    if (done) break;
    read += value.length;
    const parts = (tail + decoder.decode(value, { stream: true })).split('\n');
    tail = parts.pop();
    for (const p of parts) takeLine(p);
    const now = performance.now();
    if (now - last > 120) { last = now; progress(m, 'parse', read / m.file.size); await breathe(); }
  }
  takeLine(tail + decoder.decode());
  if (n < 8) throw fail('few');
  if (isTsp && dim && dim !== n) throw fail('count', `${dim} / ${n}`);
  return { n, xyz: xyz.slice(0, n * 3), isTsp };
}

async function parse(m) {
  const { n, xyz, isTsp } = await readCoordinates(m);
  const metric = isTsp ? 'euc3d' : 'raw-f64';

  const hash = await sha256(new Uint8Array(xyz.buffer));
  data = { n, xyz, metric };
  sendPoints({ runId: m.runId, metric }, { n, xyz, tour: null }, hash);
}

/* ---------- median-split + NN + 2-opt ---------- */

function select(perm, xyz, d, lo, hi, k) {
  while (hi > lo) {
    const p = xyz[3 * perm[(lo + hi) >> 1] + d];
    let i = lo, j = hi;
    while (i <= j) {
      while (xyz[3 * perm[i] + d] < p) i++;
      while (xyz[3 * perm[j] + d] > p) j--;
      if (i <= j) { const t = perm[i]; perm[i] = perm[j]; perm[j] = t; i++; j--; }
    }

    if (k <= j) hi = j;
    else if (k >= i) lo = i;
    else return;
  }
}

export function tourLength(tour, xyz, n, rounded) {
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const a = 3 * tour[i], b = 3 * tour[i + 1 === n ? 0 : i + 1];
    const dx = xyz[a] - xyz[b], dy = xyz[a + 1] - xyz[b + 1], dz = xyz[a + 2] - xyz[b + 2];
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    sum += rounded ? Math.floor(d + 0.5) : d;
  }
  return sum;
}


export async function solveTour(xyz, n, rounded, seconds, hooks) {
  const t0 = performance.now();
  let slice = t0, snap = t0;
  const pause = async (phase, ratio) => {
    hooks.progress(phase, ratio);
    await breathe();
    if (hooks.stopped()) throw CANCEL;
    slice = performance.now();
  };

  // 1) median-split: uravnoteženo kd-drevo v kopičnem oštevilčenju
  let depth = 0;
  while ((n >> depth) > LEAF) depth++;
  const inner = (1 << depth) - 1, nodes = (1 << (depth + 1)) - 1;
  const lo = new Int32Array(nodes), hi = new Int32Array(nodes);

  const sd = new Uint8Array(inner), sv = new Float64Array(inner);
  const perm = new Uint32Array(n);
  for (let i = 0; i < n; i++) perm[i] = i;
  hi[0] = n;
  for (let v = 0; v < inner; v++) {
    const a = lo[v], b = hi[v];
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = a; i < b; i++) {
      const q = 3 * perm[i], x = xyz[q], y = xyz[q + 1], z = xyz[q + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    const ex = x1 - x0, ey = y1 - y0, ez = z1 - z0;
    const d = ex >= ey && ex >= ez ? 0 : ey >= ez ? 1 : 2;
    const mid = (a + b) >> 1;

    select(perm, xyz, d, a, b - 1, mid);
    sd[v] = d; sv[v] = xyz[3 * perm[mid] + d];
    lo[2 * v + 1] = a; hi[2 * v + 1] = mid;
    lo[2 * v + 2] = mid; hi[2 * v + 2] = b;
    if ((v & 63) === 0 && performance.now() - slice > SLICE_MS) await pause('split', v / inner);
  }

  // Točke prerazporedimo po listih: boljša lokalnost predpomnilnika.
  const X = new Float64Array(n), Y = new Float64Array(n), Z = new Float64Array(n);
  for (let i = 0; i < n; i++) { const q = 3 * perm[i]; X[i] = xyz[q]; Y[i] = xyz[q + 1]; Z[i] = xyz[q + 2]; }
  const leafOf = new Int32Array(n), alive = new Int32Array(nodes);
  for (let v = 0; v < nodes; v++) {
    alive[v] = hi[v] - lo[v];
    if (v >= inner) for (let i = lo[v]; i < hi[v]; i++) leafOf[i] = v;
  }
  const dist = rounded

    ? (a, b) => { const x = X[a] - X[b], y = Y[a] - Y[b], z = Z[a] - Z[b]; return Math.floor(Math.sqrt(x * x + y * y + z * z) + 0.5); }
    : (a, b) => { const x = X[a] - X[b], y = Y[a] - Y[b], z = Z[a] - Z[b]; return Math.sqrt(x * x + y * y + z * z); };

  // 2) k najbližjih sosedov
  const k = Math.min(K, n - 1), near = new Int32Array(n * k);
  const kd = new Float64Array(k), ki = new Int32Array(k);
  let qi = 0, qx = 0, qy = 0, qz = 0;
  const knn = (v) => {
    if (v >= inner) {
      for (let j = lo[v], e = hi[v]; j < e; j++) {
        if (j === qi) continue;
        const a = X[j] - qx, b = Y[j] - qy, c = Z[j] - qz, d2 = a * a + b * b + c * c;
        if (d2 < kd[k - 1]) {
          let p = k - 1;
          while (p > 0 && kd[p - 1] > d2) { kd[p] = kd[p - 1]; ki[p] = ki[p - 1]; p--; }
          kd[p] = d2; ki[p] = j;

        }
      }
      return;
    }
    const diff = (sd[v] === 0 ? qx : sd[v] === 1 ? qy : qz) - sv[v];
    const first = diff < 0 ? 2 * v + 1 : 2 * v + 2;
    knn(first);
    if (diff * diff < kd[k - 1]) knn(4 * v + 3 - first);
  };
  for (let i = 0; i < n; i++) {
    qi = i; qx = X[i]; qy = Y[i]; qz = Z[i];
    kd.fill(Infinity);
    knn(0);
    for (let j = 0; j < k; j++) near[i * k + j] = ki[j];
    if ((i & 511) === 0 && performance.now() - slice > SLICE_MS) await pause('knn', i / n);
  }


  // 3) tura najbližjega soseda z brisanjem iz drevesa
  const dead = new Uint8Array(n), tour = new Int32Array(n), pos = new Int32Array(n);
  let best = -1, bestD = Infinity;
  const nearestAlive = (v) => {
    if (alive[v] === 0) return;
    if (v >= inner) {
      for (let j = lo[v], e = hi[v]; j < e; j++) {
        if (dead[j]) continue;
        const a = X[j] - qx, b = Y[j] - qy, c = Z[j] - qz, d2 = a * a + b * b + c * c;
        if (d2 < bestD) { bestD = d2; best = j; }
      }
      return;
    }
    const diff = (sd[v] === 0 ? qx : sd[v] === 1 ? qy : qz) - sv[v];
    const first = diff < 0 ? 2 * v + 1 : 2 * v + 2;

    nearestAlive(first);
    if (diff * diff < bestD) nearestAlive(4 * v + 3 - first);
  };
  const kill = (i) => {
    dead[i] = 1;
    for (let v = leafOf[i]; ; v = (v - 1) >> 1) { alive[v]--; if (v === 0) break; }
  };
  let cur = 0;
  kill(0);
  for (let s = 1; s < n; s++) {
    best = -1;
    for (let j = cur * k, e = j + k; j < e; j++) if (!dead[near[j]]) { best = near[j]; break; }
    if (best < 0) { bestD = Infinity; qx = X[cur]; qy = Y[cur]; qz = Z[cur]; nearestAlive(0); }
    cur = best; tour[s] = cur; pos[cur] = s;
    kill(cur);
    if ((s & 511) === 0 && performance.now() - slice > SLICE_MS) await pause('nn', s / n);

  }
  let len = 0;
  for (let i = 0; i < n; i++) len += dist(tour[i], tour[i + 1 === n ? 0 : i + 1]);
  const initial = len;

  const exportTour = () => { const o = new Uint32Array(n); for (let i = 0; i < n; i++) o[i] = perm[tour[i]]; return o; };
  hooks.snapshot(exportTour(), len, 0, performance.now() - t0);

  // 4) 2-opt s seznami sosedov in vrsto aktivnih točk
  const eps = rounded ? 0.5 : 1e-10 * (len / n);
  const maxRev = n <= 60_000 ? n : 30_000;
  const queue = new Int32Array(n), inQ = new Uint8Array(n).fill(1);
  for (let i = 0; i < n; i++) queue[i] = tour[i];
  let head = 0, count = n, moves = 0, reason = 'optimum';
  const push = (c) => {
    if (inQ[c]) return;

    inQ[c] = 1;
    let t = head + count; if (t >= n) t -= n;
    queue[t] = c; count++;
  };
  const cost = (i, j) => { let L = j - i; if (L < 0) L += n; L++; return L * 2 > n ? n - L : L; };
  const reverse = (i, j) => {
    let L = j - i; if (L < 0) L += n; L++;
    if (L * 2 > n) {
      const t = i;
      i = j + 1 === n ? 0 : j + 1;
      j = t === 0 ? n - 1 : t - 1;
      L = n - L;
    }
    for (let s = L >> 1; s > 0; s--) {
      const a = tour[i], b = tour[j];
      tour[i] = b; pos[b] = i; tour[j] = a; pos[a] = j;

      i = i + 1 === n ? 0 : i + 1;
      j = j === 0 ? n - 1 : j - 1;
    }
  };
  const improve = (a) => {
    for (let dir = 0; dir < 2; dir++) {
      const pa = pos[a];
      const b = dir === 0 ? tour[pa + 1 === n ? 0 : pa + 1] : tour[pa === 0 ? n - 1 : pa - 1];
      const dab = dist(a, b);
      for (let q = a * k, e = q + k; q < e; q++) {
        const c = near[q], g = dab - dist(a, c);
        if (g <= 0) break;
        const pc = pos[c];
        const d = dir === 0 ? tour[pc + 1 === n ? 0 : pc + 1] : tour[pc === 0 ? n - 1 : pc - 1];
        const gain = g + dist(c, d) - dist(b, d);
        if (gain <= eps) continue;

        const i = dir === 0 ? pos[b] : pa, j = dir === 0 ? pc : pos[d];
        if (cost(i, j) > maxRev) continue;
        reverse(i, j);
        len -= gain;
        push(b); push(c); push(d);
        return true;
      }
    }
    return false;
  };
  let tick = 0;
  while (count > 0) {
    const a = queue[head];
    head = head + 1 === n ? 0 : head + 1;
    count--; inQ[a] = 0;
    while (improve(a)) moves++;

    if ((++tick & 127) !== 0) continue;
    const now = performance.now();
    if (now - slice < SLICE_MS) continue;
    if (now - snap > SNAPSHOT_MS) { snap = now; hooks.snapshot(exportTour(), len, moves, now - t0); }
    hooks.progress('opt', Math.min(1, (now - t0) / (seconds * 1000)));
    await breathe();
    slice = performance.now();
    if (hooks.stopped()) { reason = 'stopped'; break; }
    if (now - t0 > seconds * 1000) { reason = 'time'; break; }
  }
  return { tour: exportTour(), initial, moves, reason, ms: performance.now() - t0 };
}

async function solve(m) {
  if (!data) throw fail('nodata');
  if (data.n > LIMITS.solve) throw fail('solveLimit');

  const { n, xyz, metric } = data, rounded = METRICS[metric].rounded;
  const r = await solveTour(xyz, n, rounded, m.seconds, {
    stopped: () => stop,
    progress: (phase, ratio) => progress(m, phase, ratio),
    snapshot: (tour, length, moves, ms) =>
      self.postMessage({ type: 'tour', runId: m.runId, tour, length, moves, ms }, [tour.buffer])
  });
  // Neodvisna končna preverba: permutacija + dolžina od začetka iz izvirnih koordinat.
  assertPermutation(r.tour, n);
  const length = tourLength(r.tour, xyz, n, rounded);
  const hash = await sha256(new Uint8Array(r.tour.buffer));
  self.postMessage({
    type: 'solved', runId: m.runId, tour: r.tour, length, hash, metric,
    initial: r.initial, moves: r.moves, ms: r.ms, reason: r.reason
  }, [r.tour.buffer]);
}


/* ---------- protokol ---------- */

function progress(m, phase, ratio) {
  self.postMessage({ type: 'progress', runId: m.runId, phase, ratio });
}

const OPS = new Map([['load', load], ['parse', parse], ['solve', solve]]);

async function run(op, m) {
  active = m.runId; stop = false;
  try {
    await op(m);
  } catch (err) {
    if (stop || err === CANCEL) self.postMessage({ type: 'cancelled', runId: m.runId });
    else self.postMessage({ type: 'error', runId: m.runId, code: err?.code || 'internal', detail: String(err?.message || err) });

  } finally {
    active = 0; abort = null;
  }
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = (e) => {
    const m = e.data;
    if (m.type === 'cancel') {
      if (m.runId === active) { stop = true; if (abort) abort.abort(); }
      return;
    }
    if (m.type === 'drop') { if (!active) data = null; return; }
    const op = OPS.get(m.type);
    if (!op) return;
    if (active) { self.postMessage({ type: 'error', runId: m.runId, code: 'busy', detail: '' }); return; }

    run(op, m);
  };
}
