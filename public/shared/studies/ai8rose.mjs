/**
 * BD x AI Lab /demo/ - Paket W2
 * public/shared/studies/ai8rose.mjs  (v1.0)
 *
 * AI8ROSE study - 3 acts, geometry only, no text on the canvas.
 *   0 slim_asym   : NVMe SSD -> System RAM -> RTX 5090 VRAM packet flow
 *                   (portrait = bottom to top, landscape = left to right)
 *   1 rose_crystal: probabilistic cloud <-> 100:1 octahedral crystal with
 *                   gold page_id anchors, toggled by interact({type:'toggleCrystal'})
 *   2 local_pulse : rhythmic local token stream on a pure black OLED field
 *
 * Contract: hero-kernel.mjs
 *   export default { id, acts, composition, mount, play, pause, interact, reset, destroy }
 * Helpers: fitCanvas, rgba, cssVar from '../hero-kernel.mjs'
 * ES2022, no build step, no external library, no eval, no inline JS/CSS markup.
 */
import { fitCanvas, rgba, cssVar } from '../hero-kernel.mjs';

const TAU = Math.PI * 2;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

const ACT_IDS = ['slim_asym', 'rose_crystal', 'local_pulse'];

/* Octahedron: 6 vertices, 12 edges (opposite pairs excluded). */
const OCTA = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1]
];
const OCTA_EDGES = [
  [0, 2], [0, 3], [0, 4], [0, 5],
  [1, 2], [1, 3], [1, 4], [1, 5],
  [2, 4], [4, 3], [3, 5], [5, 2]
];
const ANCHOR_ORDER = [2, 3, 4, 5, 0, 1];

const KEYS = {
  actMs: ['ai8rose.act_ms', 'ai8rose.actMs'],
  ratio: ['ai8rose.crystal_ratio', 'ai8rose.ratio', 'ai8rose.compression_ratio'],
  anchors: ['ai8rose.anchors', 'ai8rose.page_ids', 'ai8rose.anchor_count'],
  tokens: ['ai8rose.tokens_per_s', 'ai8rose.tokens', 'ai8rose.local_rate'],
  layers: ['ai8rose.layers', 'ai8rose.pipeline_layers']
};

function num(host, keys, fallback) {
  if (host && typeof host.fact === 'function') {
    for (let i = 0; i < keys.length; i += 1) {
      let raw;
      try {
        raw = host.fact(keys[i]);
      } catch (err) {
        raw = undefined;
      }
      if (raw === null || raw === undefined || raw === '') continue;
      const parsed = typeof raw === 'number' ? raw : parseFloat(String(raw).replace(',', '.'));
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return fallback;
}

function tint(color, alpha) {
  try {
    const out = rgba(color, alpha);
    if (typeof out === 'string' && out.length > 0) return out;
  } catch (err) {
    /* fall through */
  }
  return color;
}

function rrect(g, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  g.beginPath();
  g.moveTo(x + radius, y);
  g.lineTo(x + w - radius, y);
  g.quadraticCurveTo(x + w, y, x + w, y + radius);
  g.lineTo(x + w, y + h - radius);
  g.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  g.lineTo(x + radius, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - radius);
  g.lineTo(x, y + radius);
  g.quadraticCurveTo(x, y, x + radius, y);
  g.closePath();
}

function palette() {
  let light = false;
  try {
    light = typeof document !== 'undefined' &&
      document.documentElement &&
      document.documentElement.dataset &&
      document.documentElement.dataset.theme === 'light';
  } catch (err) {
    light = false;
  }
  return {
    light: light,
    bg: cssVar('--bg') || (light ? '#f3f7f4' : '#101a1c'),
    ink: cssVar('--ink') || (light ? '#14211f' : '#e8f2ec'),
    muted: cssVar('--muted') || (light ? '#4c5f58' : '#9db8ae'),
    line: cssVar('--line') || (light ? '#b9c9c1' : '#35484a'),
    accent: cssVar('--accent') || '#b7d9bb',
    accent2: cssVar('--accent2') || '#88cbc6',
    gold: light ? '#8a5a00' : '#ffcc5c',
    indigo: light ? '#4a4f8a' : '#8a93c8',
    black: '#000000'
  };
}

let instance = null;

const api = {
  id: 'ai8rose',
  title: 'AI8ROSE · local inference',
  acts: [
    { id: 'slim_asym', label: 'Slim asymmetric pipeline' },
    { id: 'rose_crystal', label: 'Rose crystal' },
    { id: 'local_pulse', label: 'Local pulse' }
  ],

  composition(aspect) {
    const a = aspect === 'portrait' || aspect === 'square' || aspect === 'landscape' ? aspect : 'portrait';
    return {
      aspect: a,
      ratio: a === 'portrait' ? 0.72 : a === 'square' ? 1 : 1.55,
      minWidth: 220,
      minHeight: 240,
      gravity: 'center'
    };
  },

  mount(stageEl, ctx) {
    if (instance) {
      try { instance.destroy(); } catch (err) { /* ignore */ }
      instance = null;
    }
    if (!stageEl || typeof document === 'undefined') return null;

    const host = ctx && typeof ctx === 'object' ? ctx : { fact: () => undefined };

    let canvas = null;
    try {
      canvas = document.createElement('canvas');
      canvas.className = 'hero-canvas ai8rose-study';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'Local inference pipeline, animated geometry');
      stageEl.appendChild(canvas);
      /* Sizing stays with the host stylesheet. If the stage has no layout for the
         canvas yet we patch the box through CSSOM only (never a style attribute,
         so a strict style-src policy is untouched). */
      if (!canvas.clientWidth || !canvas.clientHeight) {
        canvas.style.display = 'block';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.touchAction = 'pan-y';
      }
    } catch (err) {
      return null;
    }

    const g = canvas.getContext('2d');
    if (!g) {
      try { canvas.remove(); } catch (err) { /* ignore */ }
      return null;
    }

    const layerCount = clamp(Math.round(num(host, KEYS.layers, 3)), 2, 4);

    const S = {
      canvas: canvas,
      g: g,
      host: host,
      act: 0,
      t: 0,
      actT: 0,
      last: 0,
      raf: 0,
      alive: true,
      auto: host.auto !== false,
      paused: false,
      reduced: false,
      hidden: false,
      seed: 0x8a8c0de5,
      packets: [],
      points: [],
      tokens: [],
      rings: [],
      emit: 0,
      emitters: 0,
      morph: 0,
      morphTarget: 0,
      yaw: 0.42,
      pitch: 0.22,
      cw: 0,
      ch: 0,
      dpr: 1,
      ro: null,
      offs: [],
      actMs: Math.max(3200, num(host, KEYS.actMs, 10000)),
      ratio: clamp(num(host, KEYS.ratio, 100), 2, 400),
      anchors: clamp(Math.round(num(host, KEYS.anchors, 4)), 1, 6),
      rate: clamp(num(host, KEYS.tokens, 29.2), 1, 400)
    };

    /* ---------------- random + particles ---------------- */

    function rnd() {
      S.seed = (S.seed * 1664525 + 1013904223) >>> 0;
      return S.seed / 4294967296;
    }

    function seedPackets() {
      S.packets.length = 0;
      const count = clamp(Math.round(layerCount * 14), 20, 64);
      for (let i = 0; i < count; i += 1) {
        S.packets.push({
          u: rnd(),
          side: rnd() * 2 - 1,
          v: 0.2 + rnd() * 0.24,
          s: 1.1 + rnd() * 2.1,
          ph: rnd() * TAU,
          a: 0.45 + rnd() * 0.55
        });
      }
    }

    function seedPoints() {
      S.points.length = 0;
      const count = clamp(Math.round(S.ratio), 24, 160);
      for (let i = 0; i < count; i += 1) {
        const ang = rnd() * TAU;
        const rad = Math.sqrt(rnd()) * 0.92;
        const edge = OCTA_EDGES[i % OCTA_EDGES.length];
        const k = (i * 0.6180339887498949) % 1;
        S.points.push({
          sx: Math.cos(ang) * rad,
          sy: Math.sin(ang) * rad * 0.86,
          wa: rnd() * TAU,
          wb: rnd() * TAU,
          speed: 0.25 + rnd() * 0.5,
          a: edge[0],
          b: edge[1],
          k: k < 0.12 ? 0.12 : k > 0.88 ? 0.88 : k,
          size: 0.9 + rnd() * 1.5,
          tw: rnd() * TAU
        });
      }
    }

    function seedTokens() {
      S.tokens.length = 0;
      S.rings.length = 0;
      S.emit = 0;
      S.emitters = 0;
    }

    /* ---------------- 3D helpers ---------------- */

    function project3(p, yaw, pitch, scale, cx, cy) {
      const cyw = Math.cos(yaw);
      const syw = Math.sin(yaw);
      const x1 = p[0] * cyw - p[2] * syw;
      const z1 = p[0] * syw + p[2] * cyw;
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const y1 = p[1] * cp - z1 * sp;
      const z2 = p[1] * sp + z1 * cp;
      const persp = 1 / (1 - z2 * 0.3);
      return { x: cx + x1 * scale * persp, y: cy - y1 * scale * persp, z: z2, s: persp };
    }

    function octaMix(ia, ib, k, yaw, pitch, scale, cx, cy) {
      const va = OCTA[ia % OCTA.length];
      const vb = OCTA[ib % OCTA.length];
      const p = [
        lerp(va[0], vb[0], k),
        lerp(va[1], vb[1], k),
        lerp(va[2], vb[2], k)
      ];
      return project3(p, yaw, pitch, scale, cx, cy);
    }

    /* ---------------- measuring ---------------- */

    function measure() {
      fitCanvas(canvas);
      let dpr = 1;
      const cssW = canvas.clientWidth || 0;
      if (cssW > 0 && canvas.width > 0) dpr = clamp(canvas.width / cssW, 1, 4);
      const cw = cssW > 0 ? cssW : Math.max(1, Math.round((canvas.width || 1) / dpr));
      const cssH = canvas.clientHeight || 0;
      const ch = cssH > 0 ? cssH : Math.max(1, Math.round((canvas.height || 1) / dpr));
      S.cw = cw;
      S.ch = ch;
      S.dpr = dpr;
      return cw > 1 && ch > 1;
    }

    /* ---------------- act 0: slim asymmetric pipeline ---------------- */

    function drawSlim(P, cw, ch) {
      const vertical = cw < ch * 1.02;
      const m = Math.min(cw, ch);
      const along = vertical ? ch : cw;
      const across = vertical ? cw : ch;
      const padA = along * 0.1;
      const cx = cw * 0.5;
      const cy = ch * 0.5;
      const halfMax = across * 0.4;
      const thickness = Math.max(6, m * 0.055);

      /* stage colours: NVMe, RAM, VRAM, extra layer */
      const ramp = [P.accent2, P.accent, P.gold, P.indigo];
      const stageU = [];
      for (let i = 0; i < layerCount; i += 1) {
        stageU.push(layerCount === 1 ? 0.5 : 0.16 + (i / (layerCount - 1)) * 0.68);
      }

      const axisAt = (u) => (vertical ? ch - padA - u * (ch - padA * 2) : padA + u * (cw - padA * 2));

      /* conduit rails at the slab edges */
      g.save();
      g.strokeStyle = tint(P.line, 0.7);
      g.lineWidth = 1;
      g.beginPath();
      if (vertical) {
        g.moveTo(cx - halfMax, ch - padA * 0.7);
        g.lineTo(cx - halfMax, padA * 0.7);
        g.moveTo(cx + halfMax, ch - padA * 0.7);
        g.lineTo(cx + halfMax, padA * 0.7);
      } else {
        g.moveTo(padA * 0.7, cy - halfMax);
        g.lineTo(cw - padA * 0.7, cy - halfMax);
        g.moveTo(padA * 0.7, cy + halfMax);
        g.lineTo(cw - padA * 0.7, cy + halfMax);
      }
      g.stroke();
      g.restore();

      /* stage slabs with asymmetric widths */
      for (let i = 0; i < layerCount; i += 1) {
        const col = ramp[i % ramp.length];
        const pulse = 0.72 + 0.28 * Math.sin(S.t * 1.35 + i * 1.7);
        const half = halfMax * (i % 2 === 0 ? 1 : 0.82);
        const a = axisAt(stageU[i]);
        const cells = 7;

        if (vertical) {
          const grd = g.createLinearGradient(cx - half, a, cx + half, a);
          grd.addColorStop(0, tint(col, 0.04));
          grd.addColorStop(0.5, tint(col, 0.2 * pulse));
          grd.addColorStop(1, tint(col, 0.04));
          rrect(g, cx - half, a - thickness * 0.5, half * 2, thickness, thickness * 0.4);
          g.fillStyle = grd;
          g.fill();
          g.strokeStyle = tint(col, 0.45 + 0.3 * pulse);
          g.lineWidth = Math.max(1, m * 0.0035);
          g.stroke();
          g.strokeStyle = tint(col, 0.85);
          g.lineWidth = Math.max(1.2, m * 0.005);
          g.beginPath();
          g.moveTo(cx - half * 0.88, a - thickness * 0.5);
          g.lineTo(cx + half * 0.88, a - thickness * 0.5);
          g.stroke();
          g.strokeStyle = tint(col, 0.16);
          g.lineWidth = 1;
          g.beginPath();
          for (let k = 1; k < cells; k += 1) {
            const x = cx - half + (half * 2 * k) / cells;
            g.moveTo(x, a - thickness * 0.3);
            g.lineTo(x, a + thickness * 0.3);
          }
          g.stroke();
        } else {
          const grd = g.createLinearGradient(a, cy - half, a, cy + half);
          grd.addColorStop(0, tint(col, 0.04));
          grd.addColorStop(0.5, tint(col, 0.2 * pulse));
          grd.addColorStop(1, tint(col, 0.04));
          rrect(g, a - thickness * 0.5, cy - half, thickness, half * 2, thickness * 0.4);
          g.fillStyle = grd;
          g.fill();
          g.strokeStyle = tint(col, 0.45 + 0.3 * pulse);
          g.lineWidth = Math.max(1, m * 0.0035);
          g.stroke();
          g.strokeStyle = tint(col, 0.85);
          g.lineWidth = Math.max(1.2, m * 0.005);
          g.beginPath();
          g.moveTo(a - thickness * 0.5, cy - half * 0.88);
          g.lineTo(a - thickness * 0.5, cy + half * 0.88);
          g.stroke();
          g.strokeStyle = tint(col, 0.16);
          g.lineWidth = 1;
          g.beginPath();
          for (let k = 1; k < cells; k += 1) {
            const y = cy - half + (half * 2 * k) / cells;
            g.moveTo(a - thickness * 0.3, y);
            g.lineTo(a + thickness * 0.3, y);
          }
          g.stroke();
        }
      }

      /* packets travelling through the stages */
      for (let i = 0; i < S.packets.length; i += 1) {
        const q = S.packets[i];
        const wobble = Math.sin(S.t * 1.7 + q.ph) * 0.3;
        const k = (q.side * 0.78 + wobble * 0.22) * halfMax;

        let stage = 0;
        for (let s2 = 0; s2 < stageU.length; s2 += 1) {
          if (q.u >= stageU[s2]) stage = s2;
        }
        const col = ramp[stage % ramp.length];
        const axis = axisAt(q.u);
        const px = vertical ? cx + k : axis;
        const py = vertical ? axis : cy + k;

        const grow = 1 + stage * 0.22;
        const r = q.s * grow * (0.9 + 0.5 * Math.sin(S.t * 2.4 + q.ph));
        g.save();
        g.globalAlpha = clamp(q.a, 0, 1);
        g.fillStyle = tint(col, 0.9);
        g.beginPath();
        g.arc(px, py, r, 0, TAU);
        g.fill();
        g.globalAlpha = clamp(q.a * 0.22, 0, 1);
        g.beginPath();
        g.arc(px, py, r * 3.4, 0, TAU);
        g.fill();
        g.restore();
      }

      /* entry and exit apertures */
      const aperture = (x, y, col) => {
        g.save();
        g.strokeStyle = tint(col, 0.8);
        g.lineWidth = Math.max(1.2, m * 0.004);
        g.beginPath();
        g.arc(x, y, Math.max(7, m * 0.048), 0, TAU);
        g.stroke();
        g.fillStyle = tint(col, 0.14);
        g.fill();
        g.restore();
      };
      if (vertical) {
        aperture(cx, axisAt(0), P.accent2);
        aperture(cx, axisAt(1), P.gold);
      } else {
        aperture(axisAt(0), cy, P.accent2);
        aperture(axisAt(1), cy, P.gold);
      }
    }

    /* ---------------- act 1: rose crystal ---------------- */

    function drawRose(P, cw, ch) {
      const m = Math.min(cw, ch);
      const cx = cw * 0.5;
      const cy = ch * 0.5;
      const scale = m * 0.32;
      const morph = clamp(S.morph, 0, 1);
      const breathe = 1 + Math.sin(S.t * 0.9) * 0.02;

      /* soft core light */
      const core = g.createRadialGradient(cx, cy, 1, cx, cy, scale * 1.7);
      core.addColorStop(0, tint(P.accent2, 0.1 + 0.1 * morph));
      core.addColorStop(0.55, tint(P.accent2, 0.03));
      core.addColorStop(1, tint(P.accent2, 0));
      g.fillStyle = core;
      g.beginPath();
      g.arc(cx, cy, scale * 1.7, 0, TAU);
      g.fill();

      /* crystal edges */
      if (morph > 0.02) {
        g.save();
        g.lineWidth = Math.max(1, m * 0.0032);
        for (let i = 0; i < OCTA_EDGES.length; i += 1) {
          const e = OCTA_EDGES[i];
          const a = project3(OCTA[e[0]], S.yaw, S.pitch, scale * breathe, cx, cy);
          const b = project3(OCTA[e[1]], S.yaw, S.pitch, scale * breathe, cx, cy);
          const z = (a.z + b.z) * 0.5;
          g.strokeStyle = tint(P.accent2, clamp((0.16 + 0.4 * (z + 1) * 0.5) * morph, 0, 0.85));
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
          g.stroke();
        }
        g.restore();
      }

      /* morphing cloud */
      for (let i = 0; i < S.points.length; i += 1) {
        const q = S.points[i];
        const drift = 1 - morph;
        const sx = cx + (q.sx * scale * 1.3 + Math.sin(S.t * q.speed + q.wa) * m * 0.035 * drift);
        const sy = cy + (q.sy * scale * 1.3 + Math.cos(S.t * q.speed * 0.8 + q.wb) * m * 0.035 * drift);
        const c3 = octaMix(q.a, q.b, q.k, S.yaw, S.pitch, scale * breathe, cx, cy);
        const k = easeOut(morph);
        const px = lerp(sx, c3.x, k);
        const py = lerp(sy, c3.y, k);
        const depth = clamp((c3.z + 1) * 0.5, 0, 1);
        const twinkle = 0.65 + 0.35 * Math.sin(S.t * 2.6 + q.tw);
        const alpha = lerp(0.28 + 0.4 * twinkle, 0.3 + 0.68 * depth * twinkle, k);
        const size = q.size * lerp(1, c3.s, k) * (0.85 + 0.35 * twinkle);
        g.fillStyle = morph > 0.5 ? tint(P.accent, alpha) : tint(P.muted, alpha * 0.85);
        g.beginPath();
        g.arc(px, py, size, 0, TAU);
        g.fill();
        if (k > 0.55) {
          g.save();
          g.globalAlpha = 0.16 * k;
          g.fillStyle = tint(P.accent2, 0.9);
          g.beginPath();
          g.arc(px, py, size * 2.9, 0, TAU);
          g.fill();
          g.restore();
        }
      }

      /* gold page_id anchors on crystal vertices */
      for (let i = 0; i < S.anchors; i += 1) {
        const v = OCTA[ANCHOR_ORDER[i % ANCHOR_ORDER.length]];
        const p = project3(v, S.yaw, S.pitch, scale * breathe * 1.04, cx, cy);
        const a = clamp(morph * (0.5 + 0.5 * clamp((p.z + 1) * 0.5, 0, 1)), 0, 1);
        if (a <= 0.03) continue;
        const r = Math.max(2.6, m * 0.013 * p.s);
        g.save();
        g.globalAlpha = a;
        g.strokeStyle = tint(P.gold, 0.95);
        g.lineWidth = Math.max(1, m * 0.003);
        g.beginPath();
        g.arc(p.x, p.y, r, 0, TAU);
        g.stroke();
        g.fillStyle = tint(P.gold, 0.9);
        g.beginPath();
        g.arc(p.x, p.y, r * 0.42, 0, TAU);
        g.fill();
        g.globalAlpha = a * 0.2;
        g.beginPath();
        g.arc(p.x, p.y, r * 2.8, 0, TAU);
        g.fillStyle = tint(P.gold, 0.9);
        g.fill();
        g.restore();

        /* anchor tethers into the crystal core */
        const cc = project3([0, 0, 0], S.yaw, S.pitch, scale * breathe, cx, cy);
        g.save();
        g.globalAlpha = a * 0.3;
        g.strokeStyle = tint(P.gold, 0.6);
        g.lineWidth = 1;
        g.setLineDash([2, 4]);
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(cc.x, cc.y);
        g.stroke();
        g.setLineDash([]);
        g.restore();
      }

      /* 100:1 compression ratio bar (pure geometry, no numbers) */
      const barW = Math.min(cw * 0.5, m * 0.52);
      const barH = Math.max(2, m * 0.008);
      const bx = cx - barW * 0.5;
      const by = cy + scale * 1.45;
      g.save();
      g.fillStyle = tint(P.line, 0.34);
      g.fillRect(bx, by, barW, barH);
      g.fillStyle = tint(morph > 0.5 ? P.gold : P.muted, 0.75);
      g.fillRect(bx, by, Math.max(barW * 0.02, barW * clamp(1 / S.ratio, 0.004, 1) * (0.4 + 0.6 * morph)), barH);
      g.restore();
    }

    /* ---------------- act 2: local pulse ---------------- */

    function drawPulse(P, cw, ch) {
      const m = Math.min(cw, ch);
      const cx = cw * 0.5;
      const baseY = ch * 0.9;

      /* emitter */
      const beat = (S.t * S.rate) % 1;
      const flash = 1 - beat;
      g.save();
      const beam = g.createLinearGradient(cx, baseY, cx, ch * 0.06);
      beam.addColorStop(0, tint(P.accent2, 0.16 + 0.12 * flash));
      beam.addColorStop(0.55, tint(P.accent2, 0.05));
      beam.addColorStop(1, tint(P.accent2, 0));
      g.fillStyle = beam;
      g.fillRect(cx - m * 0.09, ch * 0.04, m * 0.18, baseY - ch * 0.04);

      g.strokeStyle = tint(P.accent2, 0.5 + 0.4 * flash);
      g.lineWidth = Math.max(1.4, m * 0.005);
      g.beginPath();
      g.moveTo(cx - m * 0.2, baseY);
      g.lineTo(cx + m * 0.2, baseY);
      g.stroke();
      g.fillStyle = tint(P.accent2, 0.35 + 0.5 * flash);
      g.beginPath();
      g.arc(cx, baseY, Math.max(2.4, m * 0.012) * (0.8 + 0.5 * flash), 0, TAU);
      g.fill();
      g.restore();

      /* pulse rings */
      for (let i = 0; i < S.rings.length; i += 1) {
        const r = S.rings[i];
        g.save();
        g.globalAlpha = r.a;
        g.strokeStyle = tint(P.accent2, 0.7);
        g.lineWidth = Math.max(1, m * 0.0035);
        g.beginPath();
        g.ellipse(cx, baseY, r.r, r.r * 0.26, 0, 0, TAU);
        g.stroke();
        g.restore();
      }

      /* token stream */
      for (let i = 0; i < S.tokens.length; i += 1) {
        const tk = S.tokens[i];
        const y = tk.y;
        const x = cx + tk.x + Math.sin(S.t * 2.1 + tk.ph) * m * 0.018;
        const a = clamp(tk.a, 0, 1);
        const w = tk.w;
        const h = tk.h;
        const col = tk.gold ? P.gold : P.accent2;
        g.save();
        g.globalAlpha = a;
        rrect(g, x - w * 0.5, y - h * 0.5, w, h, h * 0.45);
        g.fillStyle = tint(col, 0.9);
        g.fill();
        g.globalAlpha = a * 0.2;
        rrect(g, x - w, y - h * 1.4, w * 2, h * 2.8, h);
        g.fillStyle = tint(col, 0.9);
        g.fill();
        g.restore();
      }

      /* silent cadence ticks along both rails */
      g.save();
      g.strokeStyle = tint(P.line, 0.55);
      g.lineWidth = 1;
      const ticks = 12;
      for (let i = 0; i <= ticks; i += 1) {
        const y = lerp(baseY, ch * 0.12, i / ticks);
        const w = (i % 3 === 0 ? m * 0.035 : m * 0.018);
        g.beginPath();
        g.moveTo(cx - m * 0.3 - w, y);
        g.lineTo(cx - m * 0.3, y);
        g.moveTo(cx + m * 0.3, y);
        g.lineTo(cx + m * 0.3 + w, y);
        g.stroke();
      }
      g.restore();
    }

    /* ---------------- render + loop ---------------- */

    function render() {
      if (!S.alive) return;
      if (!measure()) return;
      const P = palette();
      g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
      g.clearRect(0, 0, S.cw, S.ch);
      const act = ACT_IDS[S.act] || ACT_IDS[0];

      if (act === 'local_pulse') {
        g.fillStyle = P.black;
        g.fillRect(0, 0, S.cw, S.ch);
        drawPulse(P, S.cw, S.ch);
        return;
      }

      const grd = g.createRadialGradient(S.cw * 0.5, S.ch * 0.46, Math.min(S.cw, S.ch) * 0.04, S.cw * 0.5, S.ch * 0.5, Math.max(S.cw, S.ch) * 0.8);
      grd.addColorStop(0, tint(P.bg, 1));
      grd.addColorStop(0.6, tint(P.bg, 1));
      grd.addColorStop(1, tint(P.line, P.light ? 0.16 : 0.12));
      g.fillStyle = grd;
      g.fillRect(0, 0, S.cw, S.ch);

      if (act === 'rose_crystal') drawRose(P, S.cw, S.ch);
      else drawSlim(P, S.cw, S.ch);
    }

    function step(dt) {
      S.t += dt;
      S.actT += dt;
      S.yaw = (S.yaw + dt * 0.34) % TAU;

      if (S.morph !== S.morphTarget) {
        const dir = S.morphTarget > S.morph ? 1 : -1;
        S.morph = clamp(S.morph + dir * dt * 1.5, 0, 1);
      }

      const act = ACT_IDS[S.act] || ACT_IDS[0];

      if (act === 'slim_asym') {
        for (let i = 0; i < S.packets.length; i += 1) {
          const q = S.packets[i];
          q.u += q.v * dt;
          if (q.u > 1.06) {
            q.u = -0.06;
            q.side = rnd() * 2 - 1;
            q.v = 0.2 + rnd() * 0.24;
            q.a = 0.45 + rnd() * 0.55;
          }
        }
      } else if (act === 'local_pulse') {
        S.emit += dt * S.rate;
        let guard = 0;
        while (S.emit >= 1 && guard < 12) {
          S.emit -= 1;
          guard += 1;
          S.tokens.push({
            x: (rnd() * 2 - 1) * Math.min(S.cw * 0.06, 42),
            y: S.ch * 0.9 - Math.min(S.ch * 0.05, 26),
            v: S.ch * (0.16 + rnd() * 0.12),
            w: Math.max(4, Math.min(S.cw, S.ch) * 0.026) * (0.7 + rnd() * 0.7),
            h: Math.max(2, Math.min(S.cw, S.ch) * 0.011) * (0.8 + rnd() * 0.6),
            a: 0.35 + rnd() * 0.5,
            ph: rnd() * TAU,
            gold: rnd() > 0.82
          });
          S.emitters += 1;
          if (S.emitters % 4 === 0) {
            S.rings.push({ r: Math.min(S.cw, S.ch) * 0.03, a: 0.5 });
          }
        }
        const limit = 200;
        if (S.tokens.length > limit) S.tokens.splice(0, S.tokens.length - limit);
        for (let i = S.tokens.length - 1; i >= 0; i -= 1) {
          const tk = S.tokens[i];
          tk.y -= tk.v * dt;
          tk.a -= dt * 0.34;
          if (tk.y < S.ch * 0.08 || tk.a <= 0.02) S.tokens.splice(i, 1);
        }
        for (let i = S.rings.length - 1; i >= 0; i -= 1) {
          const rg = S.rings[i];
          rg.r += Math.min(S.cw, S.ch) * 0.34 * dt;
          rg.a -= dt * 1.1;
          if (rg.a <= 0.01) S.rings.splice(i, 1);
        }
      }

      if (S.auto && !S.paused && S.actT >= S.actMs / 1000) {
        S.act = (S.act + 1) % ACT_IDS.length;
        S.actT = 0;
        S.tokens.length = 0;
        S.rings.length = 0;
        S.emit = 0;
      }
    }

    function loop(ts) {
      if (!S.alive || S.paused) {
        S.raf = 0;
        return;
      }
      const dt = S.last ? clamp((ts - S.last) / 1000, 0.001, 0.05) : 0.016;
      S.last = ts;
      step(dt);
      render();
      S.raf = requestAnimationFrame(loop);
    }

    function resume() {
      if (!S.alive || S.paused || S.raf) return;
      if (S.reduced || S.hidden) {
        render();
        return;
      }
      S.last = 0;
      S.raf = requestAnimationFrame(loop);
    }

    function halt() {
      if (S.raf) cancelAnimationFrame(S.raf);
      S.raf = 0;
      S.last = 0;
    }

    /* ---------------- lifecycle ---------------- */

    function listen(target, type, fn) {
      try {
        target.addEventListener(type, fn);
      } catch (err) {
        return function () {};
      }
      return function () {
        try { target.removeEventListener(type, fn); } catch (err) { /* ignore */ }
      };
    }

    function onVisibility() {
      S.hidden = typeof document !== 'undefined' && document.hidden === true;
      if (S.hidden) halt();
      else if (!S.paused) resume();
    }

    function onResize() {
      if (S.reduced || !S.raf) render();
    }

    let mq = null;
    function onMotion() {
      S.reduced = !!(mq && mq.matches);
      if (S.reduced) {
        halt();
        render();
      } else if (!S.paused) {
        resume();
      }
    }

    seedPackets();
    seedPoints();
    seedTokens();

    try {
      if (window.matchMedia) {
        mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        S.reduced = !!mq.matches;
        if (mq.addEventListener) mq.addEventListener('change', onMotion);
        else if (mq.addListener) mq.addListener(onMotion);
      }
    } catch (err) {
      mq = null;
    }
    S.offs.push(listen(document, 'visibilitychange', onVisibility));
    S.offs.push(listen(window, 'resize', onResize));
    if (typeof ResizeObserver === 'function') {
      try {
        S.ro = new ResizeObserver(function () {
          onResize();
        });
        S.ro.observe(stageEl);
      } catch (err) {
        S.ro = null;
      }
    }

    const local = {
      canvas: canvas,

      play(index) {
        if (!S.alive) return;
        S.auto = false;
        if (typeof index === 'number' && Number.isFinite(index) && index >= 0) {
          S.act = Math.floor(index) % ACT_IDS.length;
          S.actT = 0;
          if (ACT_IDS[S.act] === 'local_pulse') {
            S.tokens.length = 0;
            S.rings.length = 0;
            S.emit = 0;
          }
          if (ACT_IDS[S.act] === 'rose_crystal') {
            S.morph = 0;
            S.morphTarget = 0;
          }
        }
        S.paused = false;
        resume();
        render();
      },

      pause() {
        S.paused = true;
        halt();
      },

      reset() {
        S.act = 0;
        S.t = 0;
        S.actT = 0;
        S.seed = 0x8a8c0de5;
        S.morph = 0;
        S.morphTarget = 0;
        S.yaw = 0.42;
        seedPackets();
        seedPoints();
        seedTokens();
        S.paused = false;
        if (S.reduced) render();
        else resume();
        render();
      },

      interact(evt) {
        const type = evt && evt.type;
        if (type === 'toggleCrystal') {
          S.auto = false;
          if (ACT_IDS[S.act] !== 'rose_crystal') {
            S.act = 1;
            S.actT = 0;
          }
          S.morphTarget = S.morphTarget > 0.5 ? 0 : 1;
          if (S.reduced) S.morph = S.morphTarget;
          render();
          return S.morphTarget > 0.5 ? 'crystal' : 'cloud';
        }
        if (type === 'next' || type === 'nextAct') {
          local.play((S.act + 1) % ACT_IDS.length);
          return ACT_IDS[S.act];
        }
        if (type === 'prev' || type === 'prevAct') {
          local.play((S.act + ACT_IDS.length - 1) % ACT_IDS.length);
          return ACT_IDS[S.act];
        }
        if (type === 'play' || type === 'resume') {
          S.paused = false;
          resume();
          return ACT_IDS[S.act];
        }
        if (type === 'pause') {
          local.pause();
          return ACT_IDS[S.act];
        }
        if (type === 'reset') {
          local.reset();
          return ACT_IDS[S.act];
        }
        return ACT_IDS[S.act];
      },

      getAct() {
        return ACT_IDS[S.act];
      },

      getState() {
        return {
          act: ACT_IDS[S.act],
          morph: S.morph,
          tokens: S.tokens.length,
          rate: S.rate
        };
      },

      destroy() {
        S.alive = false;
        halt();
        while (S.offs.length) {
          const off = S.offs.pop();
          try { off(); } catch (err) { /* ignore */ }
        }
        try {
          if (mq) {
            if (mq.removeEventListener) mq.removeEventListener('change', onMotion);
            else if (mq.removeListener) mq.removeListener(onMotion);
          }
        } catch (err) {
          /* ignore */
        }
        try { if (S.ro) S.ro.disconnect(); } catch (err) { /* ignore */ }
        S.ro = null;
        try { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); } catch (err) { /* ignore */ }
        if (instance === local) instance = null;
      }
    };

    instance = local;
    render();
    if (!S.reduced) resume();
    return local;
  },

  play(index) {
    if (instance && typeof instance.play === 'function') instance.play(index);
  },

  pause() {
    if (instance && typeof instance.pause === 'function') instance.pause();
  },

  interact(evt) {
    if (instance && typeof instance.interact === 'function') return instance.interact(evt);
    return ACT_IDS[0];
  },

  reset() {
    if (instance && typeof instance.reset === 'function') instance.reset();
  },

  destroy() {
    if (instance && typeof instance.destroy === 'function') instance.destroy();
    instance = null;
  }
};

export default api;
