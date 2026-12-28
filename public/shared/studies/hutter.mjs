/**
 * BD x AI Lab /demo/ - Paket W2
 * public/shared/studies/hutter.mjs  (v1.0)
 *
 * Hutter Prize / MDL study - 3 acts, canvas carries geometry only.
 * No text is drawn on the canvas on purpose: every number, label and R4
 * figure lives in the HTML DOM card fed by showcase_facts.json via ctx.fact().
 *
 * Contract: hero-kernel.mjs
 *   export default { id, acts, composition, mount, play, pause, interact, reset, destroy }
 * Helpers: fitCanvas, rgba, cssVar from '../hero-kernel.mjs'
 * ES2022, no build step, no external library, no eval, no inline JS/CSS markup.
 */
import { fitCanvas, rgba, cssVar } from '../hero-kernel.mjs';

const TAU = Math.PI * 2;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

const ACT_IDS = ['enwik8', 'silesia', 'sha256_verify'];
const ACT_MS_DEFAULT = 11000;

/* Fact keys: first hit wins, everything is optional. */
const KEYS = {
  actMs: ['hutter.act_ms', 'hutter.actMs'],
  enwik8S2: ['hutter.enwik8.s2_pct', 'hutter.enwik8.ai_h_s2_pct', 'hutter.enwik8.s2', 'enwik8.s2_pct'],
  enwik8TrackB: ['hutter.enwik8.trackb_pct', 'hutter.enwik8.track_b_pct', 'hutter.enwik8.trackb', 'enwik8.trackb_pct'],
  silesiaRaw: ['hutter.silesia.raw_mb', 'hutter.silesia.raw', 'silesia.raw_mb'],
  silesiaDna: ['hutter.silesia.dna_mb', 'hutter.silesia.clean_room_mb', 'hutter.silesia.zpaq_mb', 'silesia.dna_mb'],
  silesiaHybrid: ['hutter.silesia.hybrid_mb', 'hutter.silesia.v62_mb', 'hutter.silesia.flz_mb', 'silesia.hybrid_mb'],
  verifyBlocks: ['hutter.sha256.blocks', 'hutter.sha256.verify_blocks', 'sha256.blocks']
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

/* Accepts 10.81, "10,81 %" or 0.1081 and returns a percentage number. */
function pct(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return n <= 1 ? n * 100 : n;
}

/* Defensive wrapper: rgba() is a kernel helper, never let it break a frame. */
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
  const bg = cssVar('--bg') || (light ? '#f3f7f4' : '#101a1c');
  const ink = cssVar('--ink') || (light ? '#14211f' : '#edf0e7');
  const muted = cssVar('--muted') || (light ? '#4c5f58' : '#a8b6b2');
  const line = cssVar('--line') || (light ? '#b9c9c1' : '#35484a');
  const accent = cssVar('--accent') || '#b7d9bb';
  const accent2 = cssVar('--accent2') || '#88cbc6';
  return {
    light: light,
    bg: bg,
    ink: ink,
    muted: muted,
    line: line,
    accent: accent,
    accent2: accent2,
    gold: light ? '#8a5a00' : '#ffcc5c',
    sage: light ? '#3f7a52' : '#b7d9bb',
    verify: light ? '#1f7a4a' : '#6fe39b'
  };
}

let instance = null;

const api = {
  id: 'hutter',
  title: 'Hutter Prize · MDL',
  acts: [
    { id: 'enwik8', label: 'enwik8' },
    { id: 'silesia', label: 'Silesia' },
    { id: 'sha256_verify', label: 'SHA-256 verify' }
  ],

  composition(aspect) {
    const a = aspect === 'portrait' || aspect === 'square' || aspect === 'landscape' ? aspect : 'landscape';
    return {
      aspect: a,
      ratio: a === 'portrait' ? 0.75 : a === 'square' ? 1 : 1.6,
      minWidth: 220,
      minHeight: 200,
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
      canvas.className = 'hero-canvas hutter-study';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'MDL compression comparison, animated geometry');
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
      rain: [],
      flow: [],
      seed: 0x5eed1a,
      cw: 0,
      ch: 0,
      dpr: 1,
      ro: null,
      offs: [],
      actMs: Math.max(3200, num(host, KEYS.actMs, ACT_MS_DEFAULT))
    };

    /* ---------------- random + particles ---------------- */

    function rnd() {
      S.seed = (S.seed * 1664525 + 1013904223) >>> 0;
      return S.seed / 4294967296;
    }

    function seedParticles() {
      S.rain.length = 0;
      S.flow.length = 0;
      for (let i = 0; i < 128; i += 1) {
        S.rain.push({
          x: rnd(),
          y: rnd(),
          v: 0.2 + rnd() * 0.58,
          s: 0.7 + rnd() * 1.6,
          a: 0.28 + rnd() * 0.68
        });
      }
      for (let i = 0; i < 36; i += 1) {
        S.flow.push({
          u: rnd(),
          lane: i % 2,
          v: 0.34 + rnd() * 0.42,
          s: 1 + rnd() * 1.7,
          a: 0.3 + rnd() * 0.62
        });
      }
    }

    function updateParticles(dt) {
      for (let i = 0; i < S.rain.length; i += 1) {
        const q = S.rain[i];
        q.y += q.v * dt;
        if (q.y > 1) {
          q.y -= 1;
          q.x = rnd();
          q.v = 0.2 + rnd() * 0.58;
        }
      }
      for (let i = 0; i < S.flow.length; i += 1) {
        const q = S.flow[i];
        q.u += q.v * dt;
        if (q.u > 1) {
          q.u -= 1;
          q.v = 0.34 + rnd() * 0.42;
          q.a = 0.3 + rnd() * 0.62;
        }
      }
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

    /* ---------------- shared chrome ---------------- */

    function backdrop(P, cw, ch) {
      const grd = g.createRadialGradient(cw * 0.5, ch * 0.44, Math.min(cw, ch) * 0.05, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.78);
      grd.addColorStop(0, tint(P.bg, 1));
      grd.addColorStop(0.55, tint(P.bg, 1));
      grd.addColorStop(1, tint(P.line, P.light ? 0.18 : 0.14));
      g.fillStyle = grd;
      g.fillRect(0, 0, cw, ch);
    }

    function rings(P, cw, ch, radius, alpha) {
      const cx = cw * 0.5;
      const cy = ch * 0.47;
      const R = Math.max(12, radius);
      g.save();
      g.strokeStyle = tint(P.line, 0.75 * alpha);
      g.lineWidth = Math.max(1, Math.min(cw, ch) / 840);
      g.setLineDash([Math.max(3, R * 0.012), Math.max(6, R * 0.036)]);
      g.beginPath();
      g.arc(cx, cy, R, 0, TAU);
      g.stroke();
      g.setLineDash([]);
      const tk = Math.max(4, Math.min(cw, ch) * 0.022);
      g.strokeStyle = tint(P.line, 0.85 * alpha);
      g.beginPath();
      g.moveTo(cx - R - tk, cy);
      g.lineTo(cx - R + tk * 0.4, cy);
      g.moveTo(cx + R - tk * 0.4, cy);
      g.lineTo(cx + R + tk, cy);
      g.moveTo(cx, cy - R - tk);
      g.lineTo(cx, cy - R + tk * 0.4);
      g.moveTo(cx, cy + R - tk * 0.4);
      g.lineTo(cx, cy + R + tk);
      g.stroke();

      for (let k = 0; k < 3; k += 1) {
        const rr = R * (0.42 + k * 0.21);
        const a0 = S.t * (0.42 + k * 0.16) * (k % 2 ? -1 : 1);
        g.strokeStyle = tint(k === 0 ? P.accent : P.accent2, (P.light ? 0.15 : 0.1) * alpha);
        g.lineWidth = Math.max(1, Math.min(cw, ch) / 780);
        g.beginPath();
        g.arc(cx, cy, rr, a0, a0 + Math.PI * (0.62 + k * 0.16));
        g.stroke();
      }
      g.restore();
    }

    function barShape(x, w, baseY, h, colTop, colBottom, alpha, texture) {
      if (h <= 0.5) return;
      const y = baseY - h;
      const r = Math.min(w * 0.3, 12);
      const grd = g.createLinearGradient(0, baseY, 0, y);
      grd.addColorStop(0, tint(colBottom, 0.1 * alpha));
      grd.addColorStop(0.62, tint(colBottom, 0.42 * alpha));
      grd.addColorStop(1, tint(colTop, 0.9 * alpha));
      rrect(g, x, y, w, h, r);
      g.fillStyle = grd;
      g.fill();
      g.strokeStyle = tint(colTop, 0.6 * alpha);
      g.lineWidth = Math.max(1, 1.1);
      g.stroke();

      if (texture) {
        const step = Math.max(4, h / 26);
        g.strokeStyle = tint(colTop, 0.16 * alpha);
        g.lineWidth = 1;
        g.beginPath();
        for (let yy = y + step; yy < baseY - 1; yy += step) {
          g.moveTo(x + w * 0.14, yy);
          g.lineTo(x + w * 0.86, yy);
        }
        g.stroke();
      }

      const capGrd = g.createLinearGradient(x, 0, x + w, 0);
      capGrd.addColorStop(0, tint(colTop, 0.12 * alpha));
      capGrd.addColorStop(0.5, tint(colTop, 1 * alpha));
      capGrd.addColorStop(1, tint(colTop, 0.12 * alpha));
      g.strokeStyle = capGrd;
      g.lineWidth = Math.max(1.4, w * 0.07);
      g.beginPath();
      g.moveTo(x + r * 0.5, y + g.lineWidth * 0.5);
      g.lineTo(x + w - r * 0.5, y + g.lineWidth * 0.5);
      g.stroke();

      g.save();
      g.globalAlpha = 0.11;
      g.strokeStyle = colTop;
      g.lineWidth = Math.max(5, w * 0.26);
      rrect(g, x, y, w, h, r);
      g.stroke();
      g.restore();
    }

    function targetLine(x, w, y, col, alpha) {
      g.save();
      g.strokeStyle = tint(col, 0.34 * alpha);
      g.lineWidth = 1;
      g.setLineDash([2, 5]);
      g.beginPath();
      g.moveTo(x - w * 0.18, y);
      g.lineTo(x + w + w * 0.18, y);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = tint(col, 0.8 * alpha);
      g.beginPath();
      g.arc(x + w + w * 0.18, y, Math.max(1.4, w * 0.035), 0, TAU);
      g.fill();
      g.restore();
    }

    function gate(x, y, radius, col, alpha, spin) {
      g.save();
      g.translate(x, y);
      g.rotate(spin);
      g.strokeStyle = tint(col, 0.85 * alpha);
      g.lineWidth = Math.max(1, radius * 0.13);
      g.beginPath();
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * TAU;
        const px = Math.cos(a) * radius;
        const py = Math.sin(a) * radius;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.stroke();
      g.fillStyle = tint(col, 0.2 * alpha);
      g.fill();
      g.restore();
    }

    function qPoint(p0, p1, p2, t) {
      const mt = 1 - t;
      return {
        x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
        y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y
      };
    }

    function drawCurve(p0, p1, p2, col, alpha, q) {
      g.save();
      g.strokeStyle = tint(col, 0.2 * alpha);
      g.lineWidth = 1;
      g.setLineDash([2, 6]);
      g.beginPath();
      g.moveTo(p0.x, p0.y);
      g.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
      g.stroke();
      g.setLineDash([]);
      if (q) {
        const pt = qPoint(p0, p1, p2, q.u);
        g.fillStyle = tint(col, clamp(q.a * (0.45 + q.s * 0.3), 0, 1));
        g.beginPath();
        g.arc(pt.x, pt.y, q.s, 0, TAU);
        g.fill();
        g.globalAlpha = 0.22;
        g.beginPath();
        g.arc(pt.x, pt.y, q.s * 2.6, 0, TAU);
        g.fill();
      }
      g.restore();
    }

    /* ---------------- act 0: enwik8 ---------------- */

    function drawEnwik8(P, cw, ch) {
      const pad = Math.min(cw, ch) * 0.09;
      const baseY = ch - Math.max(16, pad * 0.72);
      const topY = Math.max(14, pad * 0.62);
      const H = Math.max(24, baseY - topY);
      const s2 = pct(num(host, KEYS.enwik8S2, 10.81));
      const trackB = pct(num(host, KEYS.enwik8TrackB, 8.32));
      const p = easeOut(S.actT / 0.9);

      rings(P, cw, ch, Math.min(cw, ch) * 0.44, 0.5);

      const span = cw - pad * 2;
      const lane = span / 3;
      const bw = clamp(lane * 0.44, 20, 132);
      const cxRaw = pad + lane * 0.5;
      const cxS2 = pad + lane * 1.5;
      const cxTb = pad + lane * 2.5;

      const hS2 = Math.max(4, (H * s2) / 100) * p;
      const hTb = Math.max(4, (H * trackB) / 100) * p;

      /* sockets under the columns */
      g.save();
      g.strokeStyle = tint(P.line, 0.5);
      g.lineWidth = 1;
      [cxRaw, cxS2, cxTb].forEach((cx) => {
        const w = cx === cxRaw ? bw : bw * 0.82;
        g.beginPath();
        g.moveTo(cx - w * 0.75, baseY + 6);
        g.lineTo(cx + w * 0.75, baseY + 6);
        g.stroke();
      });
      g.restore();

      /* raw column at full height */
      barShape(cxRaw - bw / 2, bw, baseY, H * p, P.accent2, P.accent2, 0.95, true);

      /* compressed columns */
      barShape(cxS2 - bw * 0.41, bw * 0.82, baseY, hS2, P.sage, P.accent, 0.95, true);
      barShape(cxTb - bw * 0.41, bw * 0.82, baseY, hTb, P.gold, P.accent, 0.98, true);
      targetLine(cxS2 - bw * 0.41, bw * 0.82, baseY - hS2, P.sage, 0.8);
      targetLine(cxTb - bw * 0.41, bw * 0.82, baseY - hTb, P.gold, 0.9);

      /* gates on top of each compressed column */
      gate(cxS2, baseY - hS2 - Math.max(7, pad * 0.22), Math.max(4, bw * 0.11), P.sage, 0.85, S.t * 0.9);
      gate(cxTb, baseY - hTb - Math.max(7, pad * 0.22), Math.max(4, bw * 0.11), P.gold, 0.9, -S.t * 1.15);

      /* byte rain inside the raw column */
      for (let i = 0; i < S.rain.length; i += 1) {
        const q = S.rain[i];
        const x = cxRaw - bw / 2 + 4 + q.x * (bw - 8);
        const y = baseY - q.y * H * p;
        if (y < baseY - H * p) continue;
        g.fillStyle = tint(P.ink, 0.2 + q.a * 0.55);
        g.fillRect(x, y, q.s, q.s * 2.4);
      }

      /* compression flow: raw -> S2 and raw -> Track B */
      const startA = { x: cxRaw, y: baseY - H * p };
      const startB = { x: cxRaw, y: baseY - H * p };
      for (let i = 0; i < S.flow.length; i += 1) {
        const q = S.flow[i];
        const toGold = q.lane === 1;
        const end = toGold
          ? { x: cxTb, y: baseY - hTb - Math.max(7, pad * 0.22) }
          : { x: cxS2, y: baseY - hS2 - Math.max(7, pad * 0.22) };
        const start = toGold ? startB : startA;
        const ctrl = {
          x: (start.x + end.x) * 0.5,
          y: Math.max(8, Math.min(start.y, end.y) - Math.max(16, H * 0.13))
        };
        drawCurve(start, ctrl, end, toGold ? P.gold : P.sage, 0.9, q);
      }

      /* raw mass indicator: stacked hairline at the top of the raw column */
      g.save();
      g.strokeStyle = tint(P.accent2, 0.7);
      g.lineWidth = Math.max(1.6, bw * 0.05);
      g.beginPath();
      g.moveTo(cxRaw - bw * 0.36, baseY - H * p - 5);
      g.lineTo(cxRaw + bw * 0.36, baseY - H * p - 5);
      g.stroke();
      g.restore();
    }

    /* ---------------- act 1: silesia pipeline ---------------- */

    function drawSilesia(P, cw, ch) {
      const pad = Math.min(cw, ch) * 0.09;
      const baseY = ch - Math.max(16, pad * 0.72);
      const topY = Math.max(14, pad * 0.62);
      const H = Math.max(24, baseY - topY);
      const raw = Math.max(1, num(host, KEYS.silesiaRaw, 212));
      const dna = Math.max(0, num(host, KEYS.silesiaDna, 35.98));
      const hybrid = Math.max(0, num(host, KEYS.silesiaHybrid, 24.59));
      const p = easeOut(S.actT / 1.05);

      const rDna = clamp(dna / raw, 0, 1);
      const rHybrid = clamp(hybrid / raw, 0, 1);

      rings(P, cw, ch, Math.min(cw, ch) * 0.44, 0.42);

      const span = cw - pad * 2;
      const stepX = span / 3;
      const bw = clamp(stepX * 0.34, 18, 108);
      const cx0 = pad + stepX * 0.5;
      const cx1 = pad + stepX * 1.5;
      const cx2 = pad + stepX * 2.5;

      const hDna = Math.max(4, H * rDna) * p;
      const hHybrid = Math.max(4, H * rHybrid) * p;

      barShape(cx0 - bw / 2, bw, baseY, H * p, P.accent2, P.accent2, 0.9, true);
      barShape(cx1 - bw * 0.4, bw * 0.8, baseY, hDna, P.sage, P.accent, 0.92, true);
      barShape(cx2 - bw * 0.4, bw * 0.8, baseY, hHybrid, P.gold, P.accent, 0.96, true);

      targetLine(cx1 - bw * 0.4, bw * 0.8, baseY - hDna, P.sage, 0.75);
      targetLine(cx2 - bw * 0.4, bw * 0.8, baseY - hHybrid, P.gold, 0.85);

      /* stage gates: zpaq -m5 then flz 2.0 -smax */
      const gateR = Math.max(5, bw * 0.13);
      const gateOff = Math.max(8, pad * 0.2);
      const gy1 = baseY - hDna - gateOff;
      const gy2 = baseY - hHybrid - gateOff;
      gate(cx1, gy1, gateR, P.sage, 0.9, S.t * 0.8);
      gate(cx2, gy2, gateR, P.gold, 0.95, -S.t * 1.05);

      /* pipes */
      for (let i = 0; i < S.flow.length; i += 1) {
        const q = S.flow[i];
        const second = q.lane === 1;
        const start = second ? { x: cx1, y: gy1 } : { x: cx0, y: baseY - H * p };
        const end = second ? { x: cx2, y: gy2 } : { x: cx1, y: gy1 };
        const ctrl = {
          x: (start.x + end.x) * 0.5,
          y: Math.max(8, Math.min(start.y, end.y) - Math.max(12, H * 0.1))
        };
        drawCurve(start, ctrl, end, second ? P.gold : P.accent2, 0.85, q);
      }

      /* compression ratio arcs between columns */
      g.save();
      g.lineWidth = Math.max(1, bw * 0.045);
      for (let i = 0; i < 3; i += 1) {
        const t = clamp(S.actT * 0.8 - i * 0.18, 0, 1);
        if (t <= 0) continue;
        g.strokeStyle = tint(i === 2 ? P.gold : P.sage, 0.16 + 0.5 * (1 - t) * (1 - t));
        g.beginPath();
        g.arc(cx1, baseY, Math.max(6, bw * 0.7) + i * bw * 0.22, Math.PI * 1.08, Math.PI * 1.08 + Math.PI * 0.84 * t);
        g.stroke();
      }
      g.restore();

      /* residual re-expansion hint above the hybrid column */
      g.save();
      g.strokeStyle = tint(P.gold, 0.28);
      g.lineWidth = 1;
      g.setLineDash([2, 5]);
      g.beginPath();
      g.moveTo(cx2 - bw * 0.4, baseY - hHybrid);
      g.lineTo(cx2 - bw * 0.4, baseY - H * p);
      g.stroke();
      g.setLineDash([]);
      g.restore();
    }

    /* ---------------- act 2: sha256 verification matrix ---------------- */

    function drawVerify(P, cw, ch) {
      const pad = Math.min(cw, ch) * 0.08;
      const x0 = pad;
      const y0 = Math.max(12, pad * 0.85);
      const gw = Math.max(20, cw - pad * 2);
      const gh = Math.max(20, ch - pad * 2.5);

      const unit = Math.max(9, Math.min(cw, ch) * 0.046);
      const cols = clamp(Math.round(gw / unit), 10, 48);
      const rows = clamp(Math.round(gh / unit), 8, 34);
      const cellW = gw / cols;
      const cellH = gh / rows;
      const gap = Math.max(1, Math.min(cellW, cellH) * 0.24);
      const wCell = Math.max(1, cellW - gap);
      const hCell = Math.max(1, cellH - gap);

      const speed = 0.62;
      const front = ((S.actT * speed) % 1.85) - 0.35;

      /* frame with the four cardinal ticks */
      g.save();
      g.strokeStyle = tint(P.line, 0.65);
      g.lineWidth = 1;
      const fr = Math.min(cw, ch) * 0.05;
      g.beginPath();
      g.moveTo(x0 - pad * 0.4 + fr, y0 - pad * 0.45);
      g.lineTo(x0 - pad * 0.4, y0 - pad * 0.45);
      g.lineTo(x0 - pad * 0.4, y0 - pad * 0.45 + fr);
      g.moveTo(x0 + gw + pad * 0.4 - fr, y0 - pad * 0.45);
      g.lineTo(x0 + gw + pad * 0.4, y0 - pad * 0.45);
      g.lineTo(x0 + gw + pad * 0.4, y0 - pad * 0.45 + fr);
      g.moveTo(x0 - pad * 0.4, y0 + gh + pad * 0.45 - fr);
      g.lineTo(x0 - pad * 0.4, y0 + gh + pad * 0.45);
      g.lineTo(x0 - pad * 0.4 + fr, y0 + gh + pad * 0.45);
      g.moveTo(x0 + gw + pad * 0.4, y0 + gh + pad * 0.45 - fr);
      g.lineTo(x0 + gw + pad * 0.4, y0 + gh + pad * 0.45);
      g.lineTo(x0 + gw + pad * 0.4 - fr, y0 + gh + pad * 0.45);
      g.stroke();
      g.restore();

      /* bit matrix */
      for (let i = 0; i < cols; i += 1) {
        const wc = (i / cols) * 0.62;
        for (let j = 0; j < rows; j += 1) {
          const coord = wc + (j / rows) * 0.38;
          const d = front - coord;
          const x = x0 + i * cellW + gap * 0.5;
          const y = y0 + j * cellH + gap * 0.5;
          if (d < 0) {
            g.fillStyle = tint(P.line, 0.16);
            g.fillRect(x, y, wCell, hCell);
            continue;
          }
          const glow = Math.exp(-d * 2.4);
          const a = clamp(0.2 + 0.72 * glow, 0.16, 0.96);
          g.fillStyle = tint(P.verify, a);
          g.fillRect(x, y, wCell, hCell);
          if (glow > 0.45) {
            g.save();
            g.globalAlpha = (glow - 0.45) * 1.2;
            g.fillStyle = tint(P.verify, 0.35);
            g.fillRect(x - gap * 0.4, y - gap * 0.4, wCell + gap * 0.8, hCell + gap * 0.8);
            g.restore();
          }
        }
      }

      /* scan bar of the cold decode */
      const fx = x0 + clamp(front, 0, 1) * gw;
      if (front > 0 && front < 1) {
        g.save();
        const grd = g.createLinearGradient(fx - gw * 0.09, 0, fx + gw * 0.09, 0);
        grd.addColorStop(0, tint(P.verify, 0));
        grd.addColorStop(0.5, tint(P.verify, 0.3));
        grd.addColorStop(1, tint(P.verify, 0));
        g.fillStyle = grd;
        g.fillRect(fx - gw * 0.09, y0 - 4, gw * 0.18, gh + 8);
        g.strokeStyle = tint(P.verify, 0.85);
        g.lineWidth = Math.max(1, Math.min(cw, ch) * 0.0025);
        g.beginPath();
        g.moveTo(fx, y0 - 6);
        g.lineTo(fx, y0 + gh + 6);
        g.stroke();
        g.restore();
      }

      /* digest band: one square per verified block */
      const blocks = clamp(Math.round(num(host, KEYS.verifyBlocks, 8)), 4, 16);
      const bandY = y0 + gh + pad * 0.9;
      const bandW = Math.min(gw * 0.72, blocks * Math.max(10, cw * 0.035));
      const sq = bandW / blocks;
      const progress = clamp((S.actT * 0.42) % 1.2, 0, 1);
      for (let i = 0; i < blocks; i += 1) {
        const x = x0 + (gw - bandW) * 0.5 + i * sq;
        const filled = progress >= (i + 1) / blocks;
        g.fillStyle = filled ? tint(P.verify, 0.85) : tint(P.line, 0.24);
        const inset = sq * 0.16;
        g.fillRect(x + inset, bandY, sq - inset * 2, Math.max(3, sq * 0.34));
      }

      /* verification halo around the whole block */
      g.save();
      g.globalAlpha = 0.1 + 0.12 * Math.abs(Math.sin(S.actT * 1.6));
      g.strokeStyle = P.verify;
      g.lineWidth = Math.max(4, Math.min(cw, ch) * 0.012);
      rrect(g, x0 - pad * 0.5, y0 - pad * 0.5, gw + pad, gh + pad, Math.min(cw, ch) * 0.03);
      g.stroke();
      g.restore();
    }

    /* ---------------- render + loop ---------------- */

    function render() {
      if (!S.alive) return;
      if (!measure()) return;
      const P = palette();
      g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
      g.clearRect(0, 0, S.cw, S.ch);
      backdrop(P, S.cw, S.ch);
      const act = ACT_IDS[S.act] || ACT_IDS[0];
      if (act === 'silesia') drawSilesia(P, S.cw, S.ch);
      else if (act === 'sha256_verify') drawVerify(P, S.cw, S.ch);
      else drawEnwik8(P, S.cw, S.ch);
    }

    function step(dt) {
      S.t += dt;
      S.actT += dt;
      updateParticles(dt);
      if (S.auto && !S.paused && S.actT >= S.actMs / 1000) {
        S.act = (S.act + 1) % ACT_IDS.length;
        S.actT = 0;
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

    /* ---------------- lifecycle plumbing ---------------- */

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

    seedParticles();

    try {
      S.reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (err) {
      S.reduced = false;
    }
    try {
      if (window.matchMedia) {
        mq = window.matchMedia('(prefers-reduced-motion: reduce)');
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
        S.actT = 0;
        S.t = 0;
        S.seed = 0x5eed1a;
        seedParticles();
        S.paused = false;
        if (S.reduced) render();
        else resume();
        render();
      },

      interact(evt) {
        const type = evt && evt.type;
        if (type === 'toggleCorpus') {
          S.auto = false;
          S.act = S.act === 1 ? 0 : 1;
          S.actT = 0;
          render();
          return ACT_IDS[S.act];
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
