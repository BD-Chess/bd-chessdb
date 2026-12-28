/*!
 * BD × AI Lab /demo/ · public/shared/studies/pi.mjs
 * Paket W1 · v1.0
 *
 * Študija "Pi": k stranic (3..60), n zasukov (1..60), L = lcm(k, n).
 *   π ≈ L · sin(π/L) · cos(π/k) / cos(π/k − π/L)
 *
 * Risanje: krog + L-kotnik (poligon) + ovojnica (zvezdni obhod z zasukom
 * L/k) + žareči sledilec. V portretu je vse centrirano na OLED črni
 * podlagi, brez stika z robovi. Vse številke pridejo iz ctx.fact().
 *
 * Javi: onMetric({ k, n, L, area, err })
 */

import { fitCanvas, rgba, cssVar, clamp } from '../hero-kernel.mjs';

function gcd(a, b) {
  a = Math.abs(a | 0);
  b = Math.abs(b | 0);
  while (b) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a || 1;
}

/** Točna ocena π iz k stranic in n zasukov. */
export function piEstimate(k, n) {
  k = clamp(Math.round(k), 3, 3000);
  n = clamp(Math.round(n), 1, 3000);
  const L = k * (n / gcd(k, n));
  const a = Math.PI / k;
  const b = Math.PI / L;
  return L * Math.sin(b) * Math.cos(a) / Math.cos(a - b);
}

export function piPerimRatio(k, n) {
  k = clamp(Math.round(k), 3, 3000);
  n = clamp(Math.round(n), 1, 3000);
  const L = k * (n / gcd(k, n));
  const a = Math.PI / k;
  const b = Math.PI / L;
  return L * Math.sin(b) / Math.cos(a - b);
}

function formatArea(v) {
  const z = Math.round(v);
  return Math.abs(v - z) < 1e-12 ? String(z) : v.toFixed(6);
}

export { formatArea };

export default function createPi(ctx, host) {
  const canvas = host.canvas;
  const painter = canvas && canvas.getContext ? canvas.getContext('2d') : null;

  const K_MIN = 3;
  const K_MAX = 60;
  const N_MIN = 1;
  const N_MAX = 60;

  let k = 12;
  let n = 5;
  let shown = 1;
  let revealFrom = 0;
  let revealAt = 0;
  let elapsed = 0;
  let dirty = true;
  let destroyed = false;
  let actIndex = 0;
  let geometryVersion = -1;
  let geom = null;
  let cycleIndex = 0;
  let lastPressAt = -1e9;

  function readGeometry() {
    geometryVersion = ctx.factVersion;
    return {
      radiusPortrait: ctx.fact('pi.radiusPortrait', 0.4),
      radiusLandscape: ctx.fact('pi.radiusLandscape', 0.38),
      centerPortraitY: ctx.fact('pi.centerPortraitY', 0.46),
      revealMs: ctx.fact('pi.revealMs', 900),
      minRadiusRatio: ctx.fact('pi.minRadiusRatio', 0.16),
      dotRatio: ctx.fact('pi.dotRatio', 0.011),
      strokeRatio: ctx.fact('pi.strokeRatio', 0.0016),
      cycle: [
        [12, 5],
        [6, 1],
        [24, 8],
        [48, 16],
        [60, 30],
        [60, 59]
      ],
    };
  }

  function ensureGeometry() {
    if (!geom || geometryVersion !== ctx.factVersion) geom = readGeometry();
    return geom;
  }

  function totals() {
    const g = gcd(k, n);
    const L = k * (n / g);
    return { g, L, step: L / k };
  }

  function clampParams(nextK, nextN) {
    k = Math.round(clamp(nextK, K_MIN, K_MAX));
    n = Math.round(clamp(nextN, N_MIN, N_MAX));
  }

  function setParams(nextK, nextN, animate) {
    clampParams(nextK, nextN);
    ensureGeometry();
    if (animate === false || ctx.reducedMotion) {
      shown = n;
    } else {
      shown = Math.min(shown, n);
      if (shown < 1) shown = 1;
      revealFrom = shown;
      revealAt = elapsed;
    }
    dirty = true;
    report();
  }

  function value() {
    return piEstimate(k, n);
  }

  function report() {
    const { L } = totals();
    const area = value();
    ctx.onMetric({ k, n, L, area, err: Math.abs(Math.PI - area), display: formatArea(area) });
  }

  /* ---------------- risanje ---------------- */

  function render() {
    ensureGeometry();
    if (!painter) {
      dirty = false;
      return;
    }
    const size = fitCanvas(canvas, 2);
    const w = size.width;
    const h = size.height;
    painter.setTransform(1, 0, 0, 1, 0, 0);

    const bg = cssVar('--hero-stage-bg', '#000000');
    painter.fillStyle = bg;
    painter.fillRect(0, 0, w, h);

    const portrait = ctx.composition === 'portrait';
    const ratio = portrait ? geom.radiusPortrait : geom.radiusLandscape;
    const m = Math.min(w, h);
    const R = Math.max(m * geom.minRadiusRatio, m * ratio);
    const cx = w / 2;
    const cy = portrait ? h * geom.centerPortraitY : h / 2;

    const line = cssVar('--line', '#35484a');
    const ink = cssVar('--accent', '#b7d9bb');
    const ink2 = cssVar('--accent2', '#88cbc6');
    const stroke = Math.max(1, m * geom.strokeRatio);

    /* krog */
    painter.save();
    painter.strokeStyle = rgba(line, 0.75);
    painter.lineWidth = stroke;
    if (painter.setLineDash) painter.setLineDash([Math.max(2, m * 0.006), Math.max(3, m * 0.012)]);
    painter.beginPath();
    painter.arc(cx, cy, R, 0, Math.PI * 2);
    painter.stroke();
    if (painter.setLineDash) painter.setLineDash([]);
    painter.restore();

    const { L, step } = totals();
    const reveal = clamp(shown / Math.max(1, n), 0, 1);
    const drawn = Math.max(2, Math.round(L * (ctx.reducedMotion ? 1 : reveal)));

    const vertex = (index) => {
      const angle = (index / L) * Math.PI * 2 - Math.PI / 2;
      return [cx + Math.cos(angle) * R, cy + Math.sin(angle) * R];
    };

    /* L-kotnik (poligon) */
    if (L <= 720) {
      painter.beginPath();
      for (let i = 0; i <= L; i++) {
        const [px, py] = vertex(i % L);
        if (i === 0) painter.moveTo(px, py);
        else painter.lineTo(px, py);
      }
      painter.strokeStyle = rgba(line, 0.42);
      painter.lineWidth = stroke * 0.8;
      painter.stroke();
    }

    /* ovojnica: zvezdni obhod z zasukom L/k */
    painter.beginPath();
    for (let i = 0; i < drawn; i++) {
      const [px, py] = vertex((i * step) % L);
      if (i === 0) painter.moveTo(px, py);
      else painter.lineTo(px, py);
    }
    painter.strokeStyle = rgba(ink, 0.9);
    painter.lineWidth = stroke * 1.35;
    if (painter.setLineDash) painter.setLineDash([]);
    painter.stroke();

    /* k oglišč (stranice) */
    const dotR = Math.max(1.2, m * geom.dotRatio);
    painter.fillStyle = rgba(ink2, 0.95);
    for (let i = 0; i < k; i++) {
      const [px, py] = vertex((i * step) % L);
      painter.beginPath();
      painter.arc(px, py, dotR, 0, Math.PI * 2);
      painter.fill();
    }

    /* sledilec */
    const [hx, hy] = vertex(((drawn - 1) * step) % L);
    painter.fillStyle = rgba(ink2, 1);
    painter.beginPath();
    painter.arc(hx, hy, dotR * 1.9, 0, Math.PI * 2);
    painter.fill();

    dirty = false;
  }

  function frame(dt) {
    if (destroyed) return;
    elapsed += dt;
    ensureGeometry();

    if (shown < n) {
      const span = Math.max(1, ctx.reducedMotion ? 1 : geom.revealMs);
      const progress = clamp((elapsed - revealAt) / span, 0, 1);
      shown = revealFrom + (n - revealFrom) * progress;
      if (progress >= 1) shown = n;
      dirty = true;
    }

    if (dirty) render();
  }

  /* ---------------- interakcija ---------------- */

  function interact(evt) {
    if (!evt) return false;
    if (evt.type === 'setParam') {
      const nextK = evt.k != null ? evt.k : evt.value && evt.value.k;
      const nextN = evt.n != null ? evt.n : evt.value && evt.value.n;
      setParams(nextK != null ? nextK : k, nextN != null ? nextN : n);
      return true;
    }
    if (evt.type === 'release') {
      lastPressAt = -1e9;
      return false;
    }
    if (evt.type === 'cycle' || evt.type === 'toggle' || evt.type === 'press' || evt.type === 'tap') {
      if (evt.type === 'press') lastPressAt = elapsed;
      if (evt.type === 'tap' && elapsed - lastPressAt < 500) return false;
      ensureGeometry();
      cycleIndex = (cycleIndex + 1) % geom.cycle.length;
      const pair = geom.cycle[cycleIndex];
      setParams(pair[0], pair[1]);
      return true;
    }
    if (evt.type === 'step') {
      const delta = Number(evt.delta) || 1;
      setParams(k + delta, n);
      return true;
    }
    return false;
  }

  function setAct(index) {
    actIndex = Math.max(0, Math.round(Number(index) || 0));
    ensureGeometry();
    const pair = geom.cycle[actIndex % geom.cycle.length];
    elapsed = 0;
    revealAt = 0;
    shown = 1;
    revealFrom = 1;
    cycleIndex = actIndex % geom.cycle.length;
    setParams(pair[0], pair[1]);
  }

  function setComposition() {
    dirty = true;
  }

  function setLang() {
    dirty = true;
  }

  function setTheme() {
    dirty = true;
  }

  function reset() {
    elapsed = 0;
    revealAt = 0;
    shown = 1;
    revealFrom = 1;
    dirty = true;
    report();
  }

  function destroy() {
    destroyed = true;
    if (painter) {
      painter.setTransform(1, 0, 0, 1, 0, 0);
      painter.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  /* ---------------- init ---------------- */

  ensureGeometry();
  render();
  report();

  return {
    init() {
      dirty = true;
      render();
    },
    frame,
    interact,
    setAct,
    setComposition,
    setLang,
    setTheme,
    reset,
    destroy,
    metrics() {
      return { k, n, L: totals().L, area: value(), err: Math.abs(Math.PI - value()) };
    },
    get k() {
      return k;
    },
    get n() {
      return n;
    },
  };
}
