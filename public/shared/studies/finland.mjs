/*!
 * BD × AI Lab /demo/ · public/shared/studies/finland.mjs
 * Paket W1 · v1.0
 *
 * Študija "Finska" v treh aktih:
 *   akt 0 — 64 × 112 gostotna mreža Finske + žareči komet vzdolž prave
 *           760-točkovne ture (naravno pokončno, OLED črna, brez besedila)
 *   akt 1 — 2D Mortonov Z-order quadtree prelet (most 8zTSP ↔ 8zC)
 *   akt 2 — chipTest: 4-sekundni lokalni 2-opt preizkus (kiosk, 3–5 m)
 *
 * Podatki: { FIN_UNPACK, FIN_RAW } iz './finland-data.mjs'.
 * Vse risanje je geometrija; nobene merilne številke ni v kodi, vse
 * pride iz ctx.fact().
 *
 * Javi: onMetric({ points, swaps, distBefore, distAfter, elapsedMs, done })
 */

import { FIN_UNPACK, FIN_RAW } from './finland-data.mjs';
import { fitCanvas, rgba, cssVar, clamp } from '../hero-kernel.mjs';

/* ------------------------------------------------------------------ */
/* Podatki                                                             */
/* ------------------------------------------------------------------ */

const num = (value, fallback) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);

const MAP = {
  aw: Math.max(0.1, num(FIN_UNPACK && FIN_UNPACK.aw, 9)),
  ah: Math.max(0.1, num(FIN_UNPACK && FIN_UNPACK.ah, 16)),
  gw: Math.max(1, Math.round(num(FIN_UNPACK && FIN_UNPACK.gw, 64))),
  gh: Math.max(1, Math.round(num(FIN_UNPACK && FIN_UNPACK.gh, 112))),
};

function normalizeCells(source) {
  const list = [];
  if (!source) return { list, maxLvl: 1 };
  if (Array.isArray(source) && source.length && Array.isArray(source[0])) {
    for (const cell of source) {
      if (cell && cell.length >= 3) list.push({ gx: cell[0] | 0, gy: cell[1] | 0, lvl: Number(cell[2]) || 0 });
    }
  } else if (Array.isArray(source) || ArrayBuffer.isView(source)) {
    if (source.length % 3 === 0) {
      for (let i = 0; i < source.length; i += 3) {
        list.push({ gx: source[i] | 0, gy: source[i + 1] | 0, lvl: Number(source[i + 2]) || 0 });
      }
    }
  } else if (typeof source === 'object') {
    const gx = source.gx || source.x || [];
    const gy = source.gy || source.y || [];
    const lvl = source.lvl || source.l || source.v || [];
    const n = Math.min(gx.length, gy.length, lvl.length);
    for (let i = 0; i < n; i++) list.push({ gx: gx[i] | 0, gy: gy[i] | 0, lvl: Number(lvl[i]) || 0 });
  }
  let maxLvl = 0;
  for (const cell of list) if (cell.lvl > maxLvl) maxLvl = cell.lvl;
  return { list, maxLvl: maxLvl || 1 };
}

const CELLS = normalizeCells(FIN_UNPACK && FIN_UNPACK.cells);

function morton(fx, fy, bits) {
  const limit = (1 << bits) - 1;
  let x = Math.round(clamp(fx, 0, 0.999999) * limit);
  let y = Math.round(clamp(fy, 0, 0.999999) * limit);
  let code = 0;
  for (let b = 0; b < bits; b++) {
    code |= ((x >> b) & 1) << (2 * b);
    code |= ((y >> b) & 1) << (2 * b + 1);
  }
  return code >>> 0;
}

function fallbackTour() {
  const sorted = CELLS.list
    .slice()
    .sort((a, b) => b.lvl - a.lvl)
    .slice(0, 760);
  if (!sorted.length) {
    const square = [];
    for (let i = 0; i < 760; i++) {
      const a = (i / 760) * Math.PI * 2;
      square.push([0.5 + Math.cos(a) * 0.34, 0.5 + Math.sin(a) * 0.34]);
    }
    return square;
  }
  return sorted
    .map((cell) => ({
      fx: (cell.gx + 0.5) / MAP.gw,
      fy: 1 - (cell.gy + 0.5) / MAP.gh,
    }))
    .sort((a, b) => morton(a.fx, a.fy, 8) - morton(b.fx, b.fy, 8))
    .map((p) => [p.fx, p.fy]);
}

function normalizeTour(raw) {
  let src = null;
  if (Array.isArray(raw)) src = raw;
  else if (raw && typeof raw === 'object') src = raw.tour || raw.tourXY || raw.path || raw.pts || raw.points || null;

  const points = [];
  if (Array.isArray(src) && src.length) {
    for (const item of src) {
      let x;
      let y;
      if (Array.isArray(item)) {
        x = Number(item[0]);
        y = Number(item[1]);
      } else if (item && typeof item === 'object') {
        if (Number.isFinite(Number(item.x)) && Number.isFinite(Number(item.y))) {
          x = Number(item.x);
          y = Number(item.y);
        } else if (Number.isFinite(Number(item.lon)) && Number.isFinite(Number(item.lat))) {
          x = Number(item.lon);
          y = Number(item.lat);
        } else if (Number.isFinite(Number(item[0]))) {
          x = Number(item[0]);
          y = Number(item[1]);
        }
      }
      if (Number.isFinite(x) && Number.isFinite(y)) points.push([x, y]);
    }
  }

  if (points.length < 3) return fallbackTour();

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of points) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  /* že normalizirano (0..1) */
  if (maxX <= 1.5001 && maxY <= 1.5001 && minX >= -0.0001 && minY >= -0.0001) {
    return points;
  }

  /* lon/lat (Finska: 19–32°E, 59,5–70,2°N) */
  if (minX > 10 && maxX < 35 && minY > 50 && maxY < 75) {
    const lonMin = 19;
    const lonMax = 32;
    const latMin = 59.5;
    const latMax = 70.2;
    return points.map(([x, y]) => [(x - lonMin) / (lonMax - lonMin), (y - latMin) / (latMax - latMin)]);
  }

  /* koordinate v istem prostoru kot mreža (0..aw, 0..ah, y proti severu) */
  return points.map(([x, y]) => [x / MAP.aw, y / MAP.ah]);
}

const TOUR = (() => {
  const list = normalizeTour(FIN_RAW);
  return list.length >= 3 ? list : fallbackTour();
})();

const TOUR_CUM = (() => {
  const cum = new Float64Array(TOUR.length + 1);
  for (let i = 1; i <= TOUR.length; i++) {
    const a = TOUR[i - 1];
    const b = TOUR[i % TOUR.length];
    cum[i] = cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return cum;
})();

const TOUR_LEN = TOUR_CUM[TOUR_CUM.length - 1] || 1;

const ZORDER = TOUR.map((p, index) => ({ index, code: morton(p[0], 1 - p[1], 8) }))
  .sort((a, b) => a.code - b.code)
  .map((entry) => entry.index);

function sampleTour(t) {
  const target = clamp(t, 0, 1) * TOUR_LEN;
  let lo = 0;
  let hi = TOUR.length;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (TOUR_CUM[mid] <= target) lo = mid;
    else hi = mid;
  }
  const a = TOUR[lo % TOUR.length];
  const b = TOUR[(lo + 1) % TOUR.length];
  const seg = TOUR_CUM[lo + 1] - TOUR_CUM[lo] || 1;
  const f = clamp((target - TOUR_CUM[lo]) / seg, 0, 1);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/* ------------------------------------------------------------------ */
/* Pomožne funkcije za 2-opt                                           */
/* ------------------------------------------------------------------ */

function tourLength(order, dist) {
  let total = 0;
  for (let i = 0; i < order.length; i++) total += dist(order[i], order[(i + 1) % order.length]);
  return total;
}

function nearestOrder(points) {
  const n = points.length;
  if (!n) return [];
  let start = 0;
  for (let i = 1; i < n; i++) if (points[i].x < points[start].x) start = i;
  const used = new Uint8Array(n);
  const order = [start];
  used[start] = 1;
  for (let step = 1; step < n; step++) {
    const last = order[order.length - 1];
    let best = -1;
    let bestD = Infinity;
    for (let j = 0; j < n; j++) {
      if (used[j]) continue;
      const d = (points[j].x - points[last].x) ** 2 + (points[j].y - points[last].y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = j;
      }
    }
    if (best < 0) break;
    used[best] = 1;
    order.push(best);
  }
  return order;
}

function twoOptPlan(points) {
  const n = points.length;
  const dist = (a, b) => Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y);
  const order = nearestOrder(points);
  const working = order.slice();
  const before = tourLength(order, dist);
  const steps = [];
  let guard = 0;
  while (guard++ < 400) {
    let bestGain = 1e-9;
    let bi = -1;
    let bj = -1;
    for (let i = 0; i < n - 1; i++) {
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        const a = working[i];
        const b = working[i + 1];
        const c = working[j];
        const d = working[(j + 1) % n];
        const gain = dist(a, b) + dist(c, d) - dist(a, c) - dist(b, d);
        if (gain > bestGain) {
          bestGain = gain;
          bi = i;
          bj = j;
        }
      }
    }
    if (bi < 0) break;
    let lo = bi + 1;
    let hi = bj;
    while (lo < hi) {
      const tmp = working[lo];
      working[lo] = working[hi];
      working[hi] = tmp;
      lo++;
      hi--;
    }
    steps.push({ i: bi, j: bj });
  }
  return { order, steps, before, after: tourLength(working, dist) };
}

/* ------------------------------------------------------------------ */
/* Študija                                                             */
/* ------------------------------------------------------------------ */

export default function createFinland(ctx, host) {
  const canvas = host.canvas;
  const painter = canvas && canvas.getContext ? canvas.getContext('2d') : null;

  let configVersion = -1;
  let config = null;

  function readConfig() {
    configVersion = ctx.factVersion;
    return {
      cometMs: Math.max(500, ctx.fact('finland.cometMs', 9000)),
      cometTail: clamp(ctx.fact('finland.cometTail', 0.13), 0.01, 0.6),
      cometSteps: Math.max(24, Math.round(ctx.fact('finland.cometSteps', 96))),
      zMs: Math.max(500, ctx.fact('finland.zMs', 11000)),
      arctic: clamp(ctx.fact('finland.arctic', 0.585), 0.05, 0.95),
      gridEvery: Math.max(2, Math.round(ctx.fact('finland.gridEvery', 8))),
      gridAlpha: ctx.fact('finland.gridAlpha', 0.16),
      cometDot: ctx.fact('finland.cometDot', 0.0042),
      cometGlow: ctx.fact('finland.cometGlow', 0.05),
      cellMinAlpha: ctx.fact('finland.cellMinAlpha', 0.1),
      cellMaxAlpha: ctx.fact('finland.cellMaxAlpha', 0.96),
      dimFactor: ctx.fact('finland.dimFactor', 0.3),
      chipPoints: Math.max(4, Math.round(ctx.fact('finland.chipPoints', 28))),
      chipMax: Math.max(6, Math.round(ctx.fact('finland.chipMax', 40))),
      chipStartAt: Math.max(4, Math.round(ctx.fact('finland.chipStartAt', 12))),
      chipDurationMs: Math.max(400, ctx.fact('finland.chipDurationMs', 2500)),
      chipMinMs: Math.max(200, ctx.fact('finland.chipMinMs', 900)),
      chipHoldMs: Math.max(200, ctx.fact('finland.chipHoldMs', 1000)),
      chipIdleMs: Math.max(100, ctx.fact('finland.chipIdleMs', 400)),
      chipStepMs: Math.max(16, ctx.fact('finland.chipStepMs', 85)),
      chipAuto: ctx.fact('finland.chipAuto', 1) >= 1,
      chipPadding: clamp(ctx.fact('finland.chipPadding', 0.12), 0.02, 0.4),
    };
  }

  function ensureConfig() {
    if (!config || configVersion !== ctx.factVersion) config = readConfig();
    return config;
  }

  let act = 0;
  let elapsed = 0;
  let actElapsed = 0;
  let comet = 0;
  let zProgress = 0;
  let destroyed = false;
  let dirty = true;
  let silhouette = null;
  let silhouetteKey = '';
  let reportedAct = -1;

  let chip = null;

  function chipState() {
    return {
      phase: 'idle',
      points: [],
      order: [],
      steps: [],
      applied: 0,
      distBefore: 0,
      distAfter: 0,
      elapsedMs: 0,
      duration: 1000,
      auto: ensureConfig().chipAuto,
      idleSince: 0,
      doneSince: 0,
      seed: 1,
    };
  }

  /* ---------------- sloj gostote ---------------- */

  function mapRect(width, height) {
    const padX = width * 0.04;
    const padY = height * 0.04;
    const availW = Math.max(1, width - padX * 2);
    const availH = Math.max(1, height - padY * 2);
    const scale = Math.min(availW / MAP.aw, availH / MAP.ah);
    const mapW = MAP.aw * scale;
    const mapH = MAP.ah * scale;
    return { x: (width - mapW) / 2, y: (height - mapH) / 2, w: mapW, h: mapH };
  }

  function accentColor() {
    return cssVar('--accent', '#b7d9bb');
  }

  function lineColor() {
    return cssVar('--line', '#35484a');
  }

  function buildSilhouette(rect) {
    const key = Math.round(rect.w) + 'x' + Math.round(rect.h) + '|' + ctx.theme + '|' + accentColor() + '|' + lineColor();
    if (silhouette && silhouetteKey === key) return silhouette;

    const layer = document.createElement('canvas');
    layer.width = Math.max(1, Math.round(rect.w));
    layer.height = Math.max(1, Math.round(rect.h));
    const g = layer.getContext('2d');
    silhouette = layer;
    silhouetteKey = key;
    if (!g) return layer;

    const cfg = ensureConfig();
    const cellW = layer.width / MAP.gw;
    const cellH = layer.height / MAP.gh;
    const accent = accentColor();
    const line = lineColor();

    /* nežna mreža */
    g.strokeStyle = rgba(line, cfg.gridAlpha);
    g.lineWidth = 1;
    for (let gx = 0; gx <= MAP.gw; gx += cfg.gridEvery) {
      g.beginPath();
      g.moveTo(gx * cellW, 0);
      g.lineTo(gx * cellW, layer.height);
      g.stroke();
    }
    for (let gy = 0; gy <= MAP.gh; gy += cfg.gridEvery) {
      g.beginPath();
      g.moveTo(0, gy * cellH);
      g.lineTo(layer.width, gy * cellH);
      g.stroke();
    }

    /* gostotne celice po nivojih */
    const buckets = 7;
    const groups = [];
    for (let b = 0; b < buckets; b++) groups.push([]);
    for (const cell of CELLS.list) {
      const norm = clamp(cell.lvl / CELLS.maxLvl, 0, 1);
      const index = Math.min(buckets - 1, Math.floor(norm * buckets));
      groups[index].push(cell);
    }

    const boxW = Math.max(1, cellW + 0.4);
    const boxH = Math.max(1, cellH + 0.4);
    for (let b = 0; b < buckets; b++) {
      const group = groups[b];
      if (!group.length) continue;
      const t = (b + 0.55) / buckets;
      const alpha = cfg.cellMinAlpha + (cfg.cellMaxAlpha - cfg.cellMinAlpha) * Math.pow(t, 1.25);
      g.fillStyle = rgba(b >= buckets - 2 ? accent : line, alpha);
      for (const cell of group) {
        const x = cell.gx * cellW;
        const y = layer.height - (cell.gy + 1) * cellH;
        g.fillRect(x, y, boxW, boxH);
      }
    }
    return layer;
  }

  /* ---------------- akt 0 ---------------- */

  function renderComet(c, rect, cfg) {
    const ac = accentColor();
    const ac2 = cssVar('--accent2', '#88cbc6');
    const head = sampleTour(comet);
    const hx = rect.x + head[0] * rect.w;
    const hy = rect.y + (1 - head[1]) * rect.h;
    const minSide = Math.min(rect.w, rect.h);

    for (let i = cfg.cometSteps; i > 0; i--) {
      const back = (i / cfg.cometSteps) * cfg.cometTail;
      const p = sampleTour((comet - back + 1) % 1);
      const px = rect.x + p[0] * rect.w;
      const py = rect.y + (1 - p[1]) * rect.h;
      const fade = 1 - i / cfg.cometSteps;
      c.fillStyle = rgba(i > cfg.cometSteps * 0.75 ? ac : ac2, fade * fade * 0.85);
      c.beginPath();
      c.arc(px, py, Math.max(0.7, minSide * cfg.cometDot * (0.35 + fade)), 0, Math.PI * 2);
      c.fill();
    }

    const glowRadius = Math.max(8, minSide * cfg.cometGlow);
    const glow = c.createRadialGradient(hx, hy, 0, hx, hy, glowRadius);
    glow.addColorStop(0, rgba(ac, 0.95));
    glow.addColorStop(0.28, rgba(ac, 0.42));
    glow.addColorStop(1, rgba(ac, 0));
    c.fillStyle = glow;
    c.beginPath();
    c.arc(hx, hy, glowRadius, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = rgba('#ffffff', 0.96);
    c.beginPath();
    c.arc(hx, hy, Math.max(1.2, minSide * 0.006), 0, Math.PI * 2);
    c.fill();
  }

  function renderAct0(c, size, cfg) {
    const w = size.width;
    const h = size.height;
    const rect = mapRect(w, h);
    const layer = buildSilhouette(rect);
    c.globalAlpha = 1;
    if (layer) c.drawImage(layer, rect.x, rect.y);

    /* arktični krog */
    const ay = rect.y + (1 - cfg.arctic) * rect.h;
    c.strokeStyle = rgba(cssVar('--accent2', '#88cbc6'), 0.28);
    c.lineWidth = Math.max(1, w * 0.0012);
    if (c.setLineDash) c.setLineDash([Math.max(2, w * 0.006), Math.max(4, w * 0.016)]);
    c.beginPath();
    c.moveTo(rect.x - w * 0.03, ay);
    c.lineTo(rect.x + rect.w + w * 0.03, ay);
    c.stroke();
    if (c.setLineDash) c.setLineDash([]);

    renderComet(c, rect, cfg);
  }

  /* ---------------- akt 1 ---------------- */

  function renderAct1(c, size, cfg) {
    const w = size.width;
    const h = size.height;
    const rect = mapRect(w, h);
    const layer = buildSilhouette(rect);
    c.globalAlpha = cfg.dimFactor;
    if (layer) c.drawImage(layer, rect.x, rect.y);
    c.globalAlpha = 1;

    const ac = accentColor();
    const ac2 = cssVar('--accent2', '#88cbc6');
    const line = lineColor();

    /* quadtree mreža */
    for (let depth = 1; depth <= 5; depth++) {
      const cells = 1 << depth;
      const alpha = 0.2 / depth;
      c.strokeStyle = rgba(line, alpha);
      c.lineWidth = 1;
      for (let i = 0; i <= cells; i++) {
        const x = rect.x + (i / cells) * rect.w;
        const y = rect.y + (i / cells) * rect.h;
        c.beginPath();
        c.moveTo(x, rect.y);
        c.lineTo(x, rect.y + rect.h);
        c.stroke();
        c.beginPath();
        c.moveTo(rect.x, y);
        c.lineTo(rect.x + rect.w, y);
        c.stroke();
      }
    }

    /* prava tura (meddomenski par) */
    c.strokeStyle = rgba(line, 0.55);
    c.lineWidth = Math.max(0.7, w * 0.0011);
    c.beginPath();
    for (let i = 0; i < TOUR.length; i++) {
      const p = TOUR[i];
      const x = rect.x + p[0] * rect.w;
      const y = rect.y + (1 - p[1]) * rect.h;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();

    /* Z-order prelet */
    const reveal = clamp(zProgress, 0, 1);
    const count = Math.max(2, Math.floor(reveal * ZORDER.length));
    c.strokeStyle = rgba(ac2, 0.95);
    c.lineWidth = Math.max(1, w * 0.0016);
    c.beginPath();
    for (let i = 0; i < count; i++) {
      const p = TOUR[ZORDER[i]];
      const x = rect.x + p[0] * rect.w;
      const y = rect.y + (1 - p[1]) * rect.h;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();

    const head = TOUR[ZORDER[Math.min(ZORDER.length - 1, count - 1)]];
    const hx = rect.x + head[0] * rect.w;
    const hy = rect.y + (1 - head[1]) * rect.h;
    c.fillStyle = rgba(ac, 1);
    c.beginPath();
    c.arc(hx, hy, Math.max(2, Math.min(rect.w, rect.h) * 0.008), 0, Math.PI * 2);
    c.fill();
  }

  /* ---------------- akt 2 ---------------- */

  function chipRect(width, height) {
    const cfg = ensureConfig();
    const side = Math.min(width, height) * (1 - cfg.chipPadding * 2);
    return { x: (width - side) / 2, y: (height - side) / 2, w: side, h: side };
  }

  function chipScreen(rect, point) {
    return [rect.x + point.x * rect.w, rect.y + point.y * rect.h];
  }

  function chipDist(points) {
    const dist = (a, b) => Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y);
    return points.length > 1 ? tourLength(chip.order, dist) : 0;
  }

  function chipRandom(count) {
    const state = chip;
    state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
    const points = [];
    for (let i = 0; i < count; i++) {
      state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
      const a = state.seed / 4294967296;
      state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
      const b = state.seed / 4294967296;
      points.push({ x: 0.08 + a * 0.84, y: 0.08 + b * 0.84 });
    }
    return points;
  }

  function chipPlan() {
    const cfg = ensureConfig();
    const plan = twoOptPlan(chip.points);
    chip.order = plan.order;
    chip.steps = plan.steps;
    chip.applied = 0;
    chip.distBefore = plan.before;
    chip.distAfter = plan.before;
    chip.elapsedMs = 0;
    chip.duration = Math.min(cfg.chipDurationMs, Math.max(cfg.chipMinMs, plan.steps.length * cfg.chipStepMs));
    chip.phase = plan.steps.length ? 'running' : 'done';
    chip.doneSince = 0;
    chip.distAfter = plan.steps.length ? plan.before : plan.after;
    reportChip(!plan.steps.length);
    dirty = true;
  }

  function chipStartRandom() {
    chip = chip || chipState();
    const cfg = ensureConfig();
    chip.points = chipRandom(cfg.chipPoints);
    chip.auto = false;
    chipPlan();
  }

  function chipReset(auto) {
    const cfg = ensureConfig();
    chip = chipState();
    chip.auto = auto != null ? auto : cfg.chipAuto;
    chip.seed = (Math.floor(elapsed * 1000) ^ 0x9e3779b9) >>> 0;
    dirty = true;
  }

  function reportChip(done) {
    if (!chip) return;
    ctx.onMetric({
      act: 2,
      points: chip.points.length,
      swaps: chip.applied,
      distBefore: Math.round(chip.distBefore * 10000) / 10000,
      distAfter: Math.round(chip.distAfter * 10000) / 10000,
      elapsedMs: Math.round(chip.elapsedMs),
      done: !!done,
      phase: chip.phase,
    });
  }

  function chipStep(dt) {
    const cfg = ensureConfig();
    if (!chip) return;
    if (chip.phase === 'idle') {
      chip.idleSince += dt;
      if (chip.auto && chip.idleSince >= cfg.chipIdleMs) {
        chip.points = chipRandom(cfg.chipPoints);
        chipPlan();
      }
      return;
    }
    if (chip.phase === 'running') {
      chip.elapsedMs += dt;
      const total = Math.max(1, chip.steps.length);
      const want = Math.min(total, Math.floor((chip.elapsedMs / Math.max(1, chip.duration)) * total + 1e-9));
      while (chip.applied < want) {
        const step = chip.steps[chip.applied];
        let lo = step.i + 1;
        let hi = step.j;
        while (lo < hi) {
          const tmp = chip.order[lo];
          chip.order[lo] = chip.order[hi];
          chip.order[hi] = tmp;
          lo++;
          hi--;
        }
        chip.applied++;
        reportChip(false);
      }
      chip.distAfter = chipDist(chip.points);
      if (chip.applied >= total || chip.elapsedMs >= chip.duration) {
        chip.elapsedMs = Math.min(chip.elapsedMs, chip.duration);
        chip.phase = 'done';
        chip.doneSince = 0;
        reportChip(true);
      }
      dirty = true;
      return;
    }
    if (chip.phase === 'done') {
      chip.doneSince += dt;
      if (chip.auto && chip.doneSince >= cfg.chipHoldMs) chipReset(true);
    }
  }

  function renderChip(c, size, cfg) {
    const w = size.width;
    const h = size.height;
    const rect = chipRect(w, h);
    const ac = accentColor();
    const ac2 = cssVar('--accent2', '#88cbc6');
    const line = lineColor();
    const minSide = Math.min(w, h);

    c.strokeStyle = rgba(line, 0.5);
    c.lineWidth = 1;
    if (c.setLineDash) c.setLineDash([Math.max(2, minSide * 0.008), Math.max(3, minSide * 0.014)]);
    c.beginPath();
    c.arc(w / 2, h / 2, rect.w * 0.5, 0, Math.PI * 2);
    c.stroke();
    if (c.setLineDash) c.setLineDash([]);

    if (!chip || !chip.points.length) return;

    const order = chip.order.length ? chip.order : chip.points.map((_, i) => i);
    c.strokeStyle = rgba(ac, 0.92);
    c.lineWidth = Math.max(1.2, minSide * 0.0034);
    c.beginPath();
    for (let i = 0; i < order.length; i++) {
      const [x, y] = chipScreen(rect, chip.points[order[i]]);
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
    c.stroke();

    /* zadnji razpleteni par */
    if (chip.applied > 0 && chip.applied <= chip.steps.length) {
      const step = chip.steps[chip.applied - 1];
      const a = chip.points[order[step.i]];
      const b = chip.points[order[Math.min(order.length - 1, step.j)]];
      if (a && b) {
        const [ax, ay] = chipScreen(rect, a);
        const [bx, by] = chipScreen(rect, b);
        c.strokeStyle = rgba(ac2, 0.85);
        c.lineWidth = Math.max(1, minSide * 0.0022);
        c.beginPath();
        c.moveTo(ax, ay);
        c.lineTo(bx, by);
        c.stroke();
      }
    }

    for (const point of chip.points) {
      const [x, y] = chipScreen(rect, point);
      c.fillStyle = rgba('#ffffff', 0.92);
      c.beginPath();
      c.arc(x, y, Math.max(1.6, minSide * 0.0055), 0, Math.PI * 2);
      c.fill();
    }
  }

  /* ---------------- risanje ---------------- */

  function render() {
    ensureConfig();
    if (!painter) {
      dirty = false;
      return;
    }
    const size = fitCanvas(canvas, 2);
    const w = size.width;
    const h = size.height;
    painter.setTransform(1, 0, 0, 1, 0, 0);
    painter.fillStyle = cssVar('--hero-stage-bg', '#000000');
    painter.fillRect(0, 0, w, h);
    painter.globalAlpha = 1;

    if (act === 1) renderAct1(painter, size, ensureConfig());
    else if (act === 2) renderChip(painter, size, ensureConfig());
    else renderAct0(painter, size, ensureConfig());

    painter.globalAlpha = 1;
    dirty = false;
  }

  function frame(dt) {
    if (destroyed) return;
    const cfg = ensureConfig();
    elapsed += dt;
    actElapsed += dt;

    if (act === 0) {
      const span = Math.max(1, ctx.reducedMotion ? cfg.cometMs * 2 : cfg.cometMs);
      comet = (comet + dt / span) % 1;
      dirty = true;
    } else if (act === 1) {
      const span = Math.max(1, ctx.reducedMotion ? cfg.zMs * 2 : cfg.zMs);
      zProgress = clamp(zProgress + dt / span, 0, 1);
      dirty = true;
    } else {
      chipStep(dt);
    }

    if (reportedAct !== act) {
      reportedAct = act;
      ctx.onMetric({
        act,
        tourPoints: TOUR.length,
        grid: MAP.gw + 'x' + MAP.gh,
        phase: act === 2 && chip ? chip.phase : act === 1 ? 'z-order' : 'comet',
      });
    }

    if (dirty) render();
  }

  /* ---------------- interakcija ---------------- */

  function setAct(index) {
    act = Math.max(0, Math.min(2, Math.round(Number(index) || 0)));
    actElapsed = 0;
    if (act === 0) comet = 0;
    if (act === 1) zProgress = 0;
    if (act === 2 && !chip) chipReset(true);
    reportedAct = -1;
    dirty = true;
    render();
  }

  function interact(evt) {
    if (!evt) return false;
    switch (evt.type) {
      case 'tap': {
        if (act !== 2) setAct(2);
        if (!chip) chipReset(false);
        chip.auto = false;
        if (chip.phase === 'running') return true;
        const cfg = ensureConfig();
        if (chip.points.length >= cfg.chipMax) return true;
        if (chip.phase === 'done') chipReset(false);
        chip.points.push({ x: clamp(evt.nx != null ? evt.nx : 0.5, 0.04, 0.96), y: clamp(evt.ny != null ? evt.ny : 0.5, 0.04, 0.96) });
        chip.phase = 'idle';
        chip.order = chip.points.map((_, i) => i);
        chip.distBefore = 0;
        chip.distAfter = 0;
        chip.applied = 0;
        chip.steps = [];
        dirty = true;
        if (chip.points.length >= cfg.chipStartAt) chipPlan();
        else reportChip(false);
        return true;
      }
      case 'random': {
        if (act !== 2) setAct(2);
        chipStartRandom();
        return true;
      }
      case 'start': {
        if (act !== 2) setAct(2);
        if (chip && chip.points.length >= 3) chipPlan();
        return true;
      }
      case 'reset': {
        chipReset(false);
        return true;
      }
      case 'setAct': {
        setAct(evt.value);
        return true;
      }
      case 'press': {
        /* dotik je vedno 'tap'; 'press' naj ne uniči stanja čipa */
        return false;
      }
      case 'toggle':
      case 'cycle': {
        if (act === 2) {
          chipReset(false);
          return true;
        }
        setAct(act + 1);
        return true;
      }
      default:
        return false;
    }
  }

  function resize() {
    silhouette = null;
    silhouetteKey = '';
    dirty = true;
  }

  function setComposition() {
    resize();
  }

  function setLang() {
    dirty = true;
  }

  function setTheme() {
    silhouette = null;
    silhouetteKey = '';
    dirty = true;
  }

  function reset() {
    elapsed = 0;
    actElapsed = 0;
    comet = 0;
    zProgress = 0;
    chipReset(true);
    reportedAct = -1;
    dirty = true;
    render();
  }

  function destroy() {
    destroyed = true;
    silhouette = null;
    silhouetteKey = '';
    chip = null;
    if (painter) {
      painter.setTransform(1, 0, 0, 1, 0, 0);
      painter.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  /* ---------------- init ---------------- */

  chip = chipState();
  chip.seed = 0x5eed1a7e;
  render();
  ctx.onMetric({ act: 0, tourPoints: TOUR.length, grid: MAP.gw + 'x' + MAP.gh, phase: 'comet' });
  reportedAct = 0;

  return {
    init() {
      dirty = true;
      render();
    },
    frame,
    interact,
    setAct,
    resize,
    setComposition,
    setLang,
    setTheme,
    reset,
    destroy,
    metrics() {
      return {
        act,
        points: chip ? chip.points.length : 0,
        swaps: chip ? chip.applied : 0,
        done: chip ? chip.phase === 'done' : false,
      };
    },
    get act() {
      return act;
    },
  };
}
