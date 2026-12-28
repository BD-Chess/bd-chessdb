/*!
 * BD × AI Lab /demo/ · public/shared/studies/claustrum.mjs
 * Paket W1 · v1.0
 *
 * Študija "Claustrum": dvojni Canvas2D (sled + žareča glava), trije
 * Lorenzovi sistemi, sklopljeni prek Lempel–Ziv kompleksnosti (LZC),
 * pet projekcij in dva atmosferska načina (mavrični, kozmični).
 *
 *   ẋᵢ = 10(yᵢ − xᵢ) + c(x̄ − xᵢ)
 *   ẏᵢ = xᵢ(28 − zᵢ) − yᵢ
 *   żᵢ = xᵢyᵢ − (8/3)zᵢ
 *
 * Projekcije:
 *   1 Butterfly  uᵢ = xᵢ, vᵢ = zᵢ
 *   2 Wings      uᵢ = xᵢ, vᵢ = yᵢ
 *   3 Flame      uᵢ = yᵢ, vᵢ = zᵢ
 *   4 Column     uᵢ = √(xᵢ²+yᵢ²), vᵢ = zᵢ
 *   5 Ribbon     uᵢ = atan2(yᵢ,xᵢ), vᵢ = √(xᵢ²+yᵢ²)
 *
 * Javi: onMetric({ lzc, target, coupling, projection })
 */

import { fitCanvas, rgba, cssVar, clamp } from '../hero-kernel.mjs';

const DCC_FORMULAS = {
  1: { name: 'Butterfly', view: 'uᵢ=xᵢ, vᵢ=zᵢ' },
  2: { name: 'Wings', view: 'uᵢ=xᵢ, vᵢ=yᵢ' },
  3: { name: 'Flame', view: 'uᵢ=yᵢ, vᵢ=zᵢ' },
  4: { name: 'Column', view: 'rᵢ=√(xᵢ²+yᵢ²), uᵢ=rᵢ, vᵢ=zᵢ' },
  5: { name: 'Ribbon', view: 'θᵢ=atan2(yᵢ,xᵢ), rᵢ=√(xᵢ²+yᵢ²), uᵢ=θᵢ, vᵢ=rᵢ' },
};

export { DCC_FORMULAS };

/** Lempel–Ziv kompleksnost binarnih zgodovin (enaka metrika kot v izvoru). */
export function lzc(bits) {
  const n = bits ? bits.length : 0;
  if (!n) return 1;
  let c = 1;
  let l = 1;
  let i = 0;
  let k = 1;
  let kmax = 1;
  let guard = 0;
  while (guard++ < 4 * n + 64) {
    if (i + k >= n || l + k >= n) {
      c++;
      break;
    }
    if (bits[i + k] === bits[l + k]) {
      k++;
    } else {
      if (k > kmax) kmax = k;
      i++;
      if (i === l) {
        c++;
        l += kmax;
        if (l + 1 >= n) break;
        i = 0;
        k = 1;
        kmax = 1;
      } else {
        k = 1;
      }
    }
  }
  while (c > 32) c = Math.ceil(c / 2);
  return c;
}

const PROJECTIONS = {
  1: { ur: [-26, 26], vr: [0, 56] },
  2: { ur: [-26, 26], vr: [-32, 32] },
  3: { ur: [-32, 32], vr: [0, 56] },
  4: { ur: [0, 48], vr: [0, 56] },
  5: { ur: [-Math.PI, Math.PI], vr: [0, 48] },
};

export default function createClaustrum(ctx, host) {
  const trailCanvas = host.canvas;
  const tctx = trailCanvas && trailCanvas.getContext ? trailCanvas.getContext('2d') : null;
  const headCanvas = typeof host.layer === 'function' ? host.layer('head') : null;
  const hctx = headCanvas && headCanvas.getContext ? headCanvas.getContext('2d') : null;

  /* ---------------- nastavitve iz faktov ---------------- */

  let configVersion = -1;
  let config = null;

  function readConfig() {
    configVersion = ctx.factVersion;
    return {
      systems: Math.max(1, Math.min(3, Math.round(ctx.fact('claustrum.systems', 3)))),
      trail: Math.max(120, Math.min(4000, Math.round(ctx.fact('claustrum.trailPoints', 1100)))),
      step: ctx.fact('claustrum.step', 0.0042),
      minTarget: ctx.fact('claustrum.minTarget', 5),
      maxTarget: ctx.fact('claustrum.maxTarget', 30),
      reportMs: ctx.fact('claustrum.reportMs', 200),
      sampleMs: Math.max(16, ctx.fact('claustrum.sampleMs', 130)),
      headRatio: ctx.fact('claustrum.headRatio', 0.022),
      padRatio: ctx.fact('claustrum.padRatio', 0.04),
      relax: ctx.fact('claustrum.relax', 0.018),
      strokeRatio: ctx.fact('claustrum.strokeRatio', 0.0026),
    };
  }

  function ensureConfig() {
    if (!config || configVersion !== ctx.factVersion) config = readConfig();
    return config;
  }

  /* ---------------- stanje ---------------- */

  let systems = [];
  let history = [];
  let bits = new Uint8Array(64);
  let bitIndex = 0;
  let coupling = 15;
  let target = 15;
  let projection = 1;
  let rainbow = false;
  let cosmic = false;
  let speed = 1;
  let view = { ox: 0, oy: 0, rot: 0 };
  let elapsed = 0;
  let sinceReport = 0;
  let sinceLzc = 0;
  let lzcValue = 1;
  let hue = 188;
  let stars = null;
  let starsKey = '';
  let destroyed = false;
  let dirty = true;
  let lastPressAt = -1e9;

  /* ---------------- fizika ---------------- */

  function spawn() {
    const count = ensureConfig().systems;
    systems = [];
    history = [];
    for (let i = 0; i < count; i++) {
      const d = i - (count - 1) / 2;
      systems.push({
        x: 1 + d * 2.2,
        y: 1 + d * 1.1,
        z: 20 + ((i % 2 ? 0.02 : -0.02) * Math.abs(d) || 0),
      });
      history.push([]);
    }
    bits = new Uint8Array(64);
    bitIndex = 0;
    coupling = (ensureConfig().minTarget + ensureConfig().maxTarget) / 2;
    target = coupling;
    lzcValue = 1;
  }

  function respawnOne(index) {
    systems[index] = { x: 0.9 + index * 0.07, y: 1.02, z: 20 };
  }

  function step(h) {
    const count = systems.length;
    let sum = 0;
    for (let i = 0; i < count; i++) sum += systems[i].x;
    const xbar = sum / count;

    for (let i = 0; i < count; i++) {
      const s = systems[i];
      const dx = 10 * (s.y - s.x) + coupling * (xbar - s.x);
      const dy = s.x * (28 - s.z) - s.y;
      const dz = s.x * s.y - (8 / 3) * s.z;
      s.x += dx * h;
      s.y += dy * h;
      s.z += dz * h;
      if (!Number.isFinite(s.x) || !Number.isFinite(s.y) || !Number.isFinite(s.z) || Math.abs(s.x) > 1e4 || Math.abs(s.z) > 1e4) {
        respawnOne(i);
      }
    }

    for (let i = 0; i < count; i++) {
      const trail = history[i];
      trail.push({ x: systems[i].x, y: systems[i].y, z: systems[i].z });
      if (trail.length > ensureConfig().trail) trail.shift();
    }
  }

  /* ---------------- projekcije ---------------- */

  function project(p) {
    switch (projection) {
      case 2:
        return [p.x, p.y];
      case 3:
        return [p.y, p.z];
      case 4:
        return [Math.hypot(p.x, p.y), p.z];
      case 5:
        return [Math.atan2(p.y, p.x), Math.hypot(p.x, p.y)];
      case 1:
      default:
        return [p.x, p.z];
    }
  }

  function frameTransform(w, h) {
    const cfg = ensureConfig();
    const range = PROJECTIONS[projection] || PROJECTIONS[1];
    const pad = Math.min(w, h) * cfg.padRatio;
    const spanU = range.ur[1] - range.ur[0];
    const spanV = range.vr[1] - range.vr[0];
    const scale = Math.min(
      ((w - pad * 2) * (ctx.composition === 'portrait' ? 0.86 : 0.9)) / spanU,
      ((h - pad * 2) * 0.9) / spanV
    );
    const uc = (range.ur[0] + range.ur[1]) / 2;
    const vc = (range.vr[0] + range.vr[1]) / 2;
    return { scale, uc, vc, cx: w / 2, cy: h / 2 };
  }

  function toScreen(u, v, tf, indexOffset) {
    const cos = Math.cos(view.rot);
    const sin = Math.sin(view.rot);
    const du = (u - tf.uc) * tf.scale + view.ox + (indexOffset || 0);
    const dv = (v - tf.vc) * tf.scale + view.oy;
    return [tf.cx + du * cos - dv * sin, tf.cy - (du * sin + dv * cos)];
  }

  /* ---------------- kozmično ozadje ---------------- */

  function buildStars(w, h) {
    const key = w + 'x' + h;
    if (stars && starsKey === key) return stars;
    starsKey = key;
    stars = document.createElement('canvas');
    stars.width = Math.max(1, w);
    stars.height = Math.max(1, h);
    const g = stars.getContext('2d');
    if (!g) return stars;
    g.fillStyle = '#02070d';
    g.fillRect(0, 0, w, h);
    let seed = 0x8dcc2026 >>> 0;
    const rnd = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const m = Math.min(w, h);
    const count = Math.max(110, Math.min(520, Math.round(Math.sqrt(w * h) * 0.31)));
    for (let i = 0; i < count; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const p = rnd();
      const r = (p > 0.987 ? 2.15 : p > 0.92 ? 1.15 : 0.42 + rnd() * 0.56) * Math.max(1, m / 760);
      g.fillStyle = rnd() > 0.91 ? 'rgba(255,202,145,' + (0.34 + rnd() * 0.38).toFixed(3) + ')' : 'rgba(198,232,255,' + (0.26 + rnd() * 0.44).toFixed(3) + ')';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    const haze = g.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.42, Math.max(w, h) * 0.62);
    haze.addColorStop(0, 'rgba(28,72,96,0.34)');
    haze.addColorStop(0.55, 'rgba(10,32,48,0.16)');
    haze.addColorStop(1, 'rgba(2,7,13,0)');
    g.fillStyle = haze;
    g.fillRect(0, 0, w, h);
    return stars;
  }

  /* ---------------- risanje ---------------- */

  function render() {
    ensureConfig();
    if (!tctx) {
      dirty = false;
      return;
    }
    const size = fitCanvas(trailCanvas, 2);
    const w = size.width;
    const h = size.height;

    tctx.setTransform(1, 0, 0, 1, 0, 0);
    if (cosmic) {
      const layer = buildStars(w, h);
      tctx.clearRect(0, 0, w, h);
      tctx.drawImage(layer, 0, 0);
    } else {
      tctx.fillStyle = cssVar('--bg', '#101a1c');
      tctx.fillRect(0, 0, w, h);
    }

    const tf = frameTransform(w, h);
    const accent = cssVar('--accent', '#b7d9bb');
    const accent2 = cssVar('--accent2', '#88cbc6');
    const stroke = Math.max(1, Math.min(w, h) * ensureConfig().strokeRatio);

    for (let s = 0; s < history.length; s++) {
      const trail = history[s];
      if (trail.length < 2) continue;
      const chunkSize = Math.max(8, Math.round(trail.length / 42));
      for (let start = 0; start < trail.length - 1; start += chunkSize) {
        const end = Math.min(trail.length - 1, start + chunkSize);
        const progress = start / Math.max(1, trail.length - 1);
        const alpha = 0.06 + 0.86 * Math.pow(progress, 1.6);
        if (rainbow) {
          const local = (hue + progress * 250 + s * 34) % 360;
          tctx.strokeStyle = 'hsla(' + local.toFixed(1) + ',86%,' + (54 + progress * 16).toFixed(1) + '%,' + alpha.toFixed(3) + ')';
        } else {
          tctx.strokeStyle = rgba(s === 0 ? accent : s === 1 ? accent2 : accent, alpha);
        }
        tctx.lineWidth = stroke * (0.6 + progress * 1.1);
        tctx.beginPath();
        for (let i = start; i <= end; i++) {
          const p = project(trail[i]);
          const [sx, sy] = toScreen(p[0], p[1], tf, 0);
          if (i === start) tctx.moveTo(sx, sy);
          else tctx.lineTo(sx, sy);
        }
        tctx.stroke();
      }
    }

    /* žareča glava */
    if (hctx) {
      const hsize = fitCanvas(headCanvas, 2);
      hctx.setTransform(1, 0, 0, 1, 0, 0);
      hctx.clearRect(0, 0, hsize.width, hsize.height);
      const radius = Math.max(6, Math.min(w, h) * ensureConfig().headRatio);
      hctx.globalCompositeOperation = 'lighter';
      for (let s = 0; s < systems.length; s++) {
        const p = project(systems[s]);
        const [sx, sy] = toScreen(p[0], p[1], tf, 0);
        const tint = (alpha) =>
          rainbow
            ? 'hsla(' + ((hue + s * 40) % 360).toFixed(1) + ',92%,62%,' + alpha.toFixed(3) + ')'
            : rgba(s === 0 ? accent : accent2, alpha);
        const grad = hctx.createRadialGradient(sx, sy, 0, sx, sy, radius);
        grad.addColorStop(0, tint(0.86));
        grad.addColorStop(0.35, tint(0.34));
        grad.addColorStop(1, tint(0));
        hctx.fillStyle = grad;
        hctx.beginPath();
        hctx.arc(sx, sy, radius, 0, Math.PI * 2);
        hctx.fill();
        hctx.fillStyle = rainbow ? 'rgba(255,255,255,0.92)' : rgba('#ffffff', 0.9);
        hctx.beginPath();
        hctx.arc(sx, sy, Math.max(1.1, radius * 0.13), 0, Math.PI * 2);
        hctx.fill();
      }
      hctx.globalCompositeOperation = 'source-over';
    }

    dirty = false;
  }

  /* ---------------- zanka ---------------- */

  function frame(dt) {
    if (destroyed) return;
    const cfg = ensureConfig();
    elapsed += dt;
    sinceReport += dt;
    sinceLzc += dt;
    hue = (hue + dt * 0.012) % 360;

    const substeps = Math.max(1, Math.min(12, Math.round(speed * 2)));
    const h = cfg.step / Math.max(1, substeps * 0.55);
    for (let i = 0; i < substeps; i++) step(h);

    if (sinceLzc >= cfg.sampleMs) {
      sinceLzc = 0;
      const count = systems.length;
      let sum = 0;
      for (let i = 0; i < count; i++) sum += systems[i].x;
      const xbar = sum / count;
      bits[bitIndex % bits.length] = systems[0].x - xbar >= 0 ? 1 : 0;
      bitIndex++;
      lzcValue = lzc(bits);
      const span = Math.max(1, cfg.maxTarget - cfg.minTarget);
      target = clamp(cfg.minTarget + (lzcValue - 3) * (span / 9), cfg.minTarget, cfg.maxTarget);
    }
    coupling += (target - coupling) * cfg.relax;

    if (sinceReport >= cfg.reportMs) {
      sinceReport = 0;
      ctx.onMetric({
        lzc: lzcValue,
        target: Math.round(target * 10) / 10,
        coupling: Math.round(coupling * 10) / 10,
        projection,
        projectionName: (DCC_FORMULAS[projection] || DCC_FORMULAS[1]).name,
        rainbow,
        cosmic,
        speed,
      });
    }

    render();
  }

  /* ---------------- interakcija ---------------- */

  function interact(evt) {
    if (!evt) return false;
    switch (evt.type) {
      case 'drag': {
        const dx = Number(evt.dx) || 0;
        const dy = Number(evt.dy) || 0;
        view.ox += dx;
        view.oy += dy;
        dirty = true;
        return true;
      }
      case 'setTarget': {
        const cfg = ensureConfig();
        target = clamp(Number(evt.value) || cfg.minTarget, cfg.minTarget, cfg.maxTarget);
        coupling = target;
        ctx.onMetric({ lzc: lzcValue, target, coupling, projection });
        dirty = true;
        return true;
      }
      case 'setProjection': {
        projection = clamp(Math.round(Number(evt.value) || 1), 1, 5);
        dirty = true;
        ctx.onMetric({ lzc: lzcValue, target, coupling, projection });
        return true;
      }
      case 'cycleProjection':
      case 'cycle':
      case 'toggle':
      case 'press': {
        if (evt.type === 'press') lastPressAt = elapsed;
        projection = (projection % 5) + 1;
        dirty = true;
        ctx.onMetric({ lzc: lzcValue, target, coupling, projection });
        return true;
      }
      case 'tap': {
        if (elapsed - lastPressAt < 500) return false;
        projection = (projection % 5) + 1;
        dirty = true;
        ctx.onMetric({ lzc: lzcValue, target, coupling, projection });
        return true;
      }
      case 'release': {
        lastPressAt = -1e9;
        return false;
      }
      case 'toggleRainbow': {
        rainbow = !rainbow;
        dirty = true;
        return true;
      }
      case 'toggleCosmic': {
        cosmic = !cosmic;
        stars = null;
        starsKey = '';
        dirty = true;
        return true;
      }
      case 'setSpeed': {
        speed = clamp(Number(evt.value) || 1, 1, 16);
        return true;
      }
      case 'resetView': {
        view = { ox: 0, oy: 0, rot: 0 };
        dirty = true;
        return true;
      }
      default:
        return false;
    }
  }

  function reset() {
    elapsed = 0;
    sinceReport = 0;
    sinceLzc = 0;
    view = { ox: 0, oy: 0, rot: 0 };
    spawn();
    render();
  }

  function setComposition() {
    dirty = true;
    stars = null;
    starsKey = '';
  }

  function setAct(index) {
    const modes = [1, 2, 3, 4, 5];
    if (index >= 0) projection = modes[index % modes.length];
    dirty = true;
  }

  function setLang() {
    dirty = true;
  }

  function setTheme() {
    dirty = true;
  }

  function destroy() {
    destroyed = true;
    if (tctx) {
      tctx.setTransform(1, 0, 0, 1, 0, 0);
      tctx.clearRect(0, 0, trailCanvas.width, trailCanvas.height);
    }
    if (hctx) {
      hctx.setTransform(1, 0, 0, 1, 0, 0);
      hctx.clearRect(0, 0, headCanvas.width, headCanvas.height);
    }
    stars = null;
    history = [];
  }

  /* ---------------- init ---------------- */

  ensureConfig();
  spawn();
  render();
  ctx.onMetric({ lzc: lzcValue, target, coupling, projection, projectionName: DCC_FORMULAS[projection].name });

  return {
    init() {
      dirty = true;
      render();
    },
    frame,
    interact,
    reset,
    setAct,
    setComposition,
    setLang,
    setTheme,
    destroy,
    metrics() {
      return { lzc: lzcValue, target, coupling, projection };
    },
    get projection() {
      return projection;
    },
  };
}
