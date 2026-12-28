/**
 * BD x AI Lab /demo/ - Paket W2
 * public/shared/studies/muse3d.mjs  (v1.0)
 *
 * Muse3D study - 3D phase-space cube on a pure black OLED field.
 * Render mode: 0-Float / AC0 (zero floating point dither, auto contrast 0):
 * the canvas paints #000000 and only additive light is layered on top.
 *
 *   360 deg automatic rotation plus manual rotation through
 *   interact({ type: 'drag', dx, dy })
 *   three procedural state islands [D] cyan-green, [S] indigo-grey,
 *   [A] warm gold, joined by a travelling light trajectory.
 *
 * Contract: hero-kernel.mjs
 *   export default { id, acts, composition, mount, play, pause, interact, reset, destroy }
 * Helpers: fitCanvas, rgba, cssVar from '../hero-kernel.mjs'
 * ES2022, no build step, no external library, no eval, no inline JS/CSS markup.
 */
import { fitCanvas, rgba, cssVar } from '../hero-kernel.mjs';

const TAU = Math.PI * 2;
const OLED = '#000000';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

const ACT_IDS = ['cube', 'islands', 'trajectory'];

/* Unit cube: 8 vertices, 12 edges, 6 quads. */
const CUBE_V = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, 1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, 1, 1],
  [-1, 1, 1]
];
const CUBE_E = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7]
];
const CUBE_F = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [2, 3, 7, 6],
  [1, 2, 6, 5],
  [0, 3, 7, 4]
];

const KEYS = {
  actMs: ['muse3d.act_ms', 'muse3d.actMs'],
  spin: ['muse3d.spin', 'muse3d.spin_rad_s', 'muse3d.rotation'],
  cube: ['muse3d.cube', 'muse3d.cube_size'],
  trail: ['muse3d.trail', 'muse3d.trail_points']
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

let instance = null;

const api = {
  id: 'muse3d',
  title: 'Muse3D · phase cube',
  acts: [
    { id: 'cube', label: 'Phase cube' },
    { id: 'islands', label: 'State islands' },
    { id: 'trajectory', label: 'Trajectory' }
  ],

  composition(aspect) {
    const a = aspect === 'portrait' || aspect === 'square' || aspect === 'landscape' ? aspect : 'square';
    return {
      aspect: a,
      ratio: a === 'portrait' ? 0.8 : a === 'square' ? 1 : 1.35,
      minWidth: 220,
      minHeight: 220,
      gravity: 'center',
      background: OLED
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
      canvas.className = 'hero-canvas muse3d-study';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'Rotating phase cube with three state islands');
      canvas.setAttribute('data-render-mode', '0-Float · AC0');
      stageEl.appendChild(canvas);
      /* Sizing stays with the host stylesheet. If the stage has no layout for the
         canvas yet we patch the box through CSSOM only (never a style attribute,
         so a strict style-src policy is untouched). */
      if (!canvas.clientWidth || !canvas.clientHeight) {
        canvas.style.display = 'block';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.touchAction = 'none';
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
      yaw: 0.58,
      pitch: 0.26,
      dragIdle: 0,
      spin: clamp(num(host, KEYS.spin, 0.34), 0, 4),
      trailLen: clamp(Math.round(num(host, KEYS.trail, 18)), 6, 60),
      cw: 0,
      ch: 0,
      dpr: 1,
      ro: null,
      offs: [],
      actMs: Math.max(3400, num(host, KEYS.actMs, 12000)),
      phase: 0
    };

    /* State islands: [D] cyan-green, [S] indigo-grey, [A] warm gold. */
    const ISLANDS = [
      { key: 'D', pos: [-0.52, 0.36, 0.3], color: '#5fd6c8', label: '[D]', sides: 6 },
      { key: 'S', pos: [0.48, -0.08, -0.44], color: '#8a93c8', label: '[S]', sides: 6 },
      { key: 'A', pos: [0.12, -0.52, 0.52], color: '#e8b062', label: '[A]', sides: 6 }
    ];

    /* ---------------- 3D projection ---------------- */

    function project(p, yaw, pitch, scale, cx, cy) {
      const cyw = Math.cos(yaw);
      const syw = Math.sin(yaw);
      const x1 = p[0] * cyw - p[2] * syw;
      const z1 = p[0] * syw + p[2] * cyw;
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const y1 = p[1] * cp - z1 * sp;
      const z2 = p[1] * sp + z1 * cp;
      const persp = 1 / (1 - z2 * 0.28);
      return { x: cx + x1 * scale * persp, y: cy - y1 * scale * persp, z: z2, s: persp };
    }

    /* Closed smooth loop through the three islands (barycentric blend). */
    function loopPoint(u) {
      const t = u * TAU;
      const w = [
        0.5 + 0.5 * Math.cos(t),
        0.5 + 0.5 * Math.cos(t - TAU / 3),
        0.5 + 0.5 * Math.cos(t - (2 * TAU) / 3)
      ];
      const sum = w[0] + w[1] + w[2];
      const out = [0, 0, 0];
      for (let i = 0; i < 3; i += 1) {
        const k = w[i] / sum;
        out[0] += ISLANDS[i].pos[0] * k;
        out[1] += ISLANDS[i].pos[1] * k;
        out[2] += ISLANDS[i].pos[2] * k;
      }
      /* slight lift so the loop does not sit dead centre */
      out[1] += Math.sin(t * 2) * 0.08;
      return out;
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

    /* ---------------- render ---------------- */

    function render() {
      if (!S.alive) return;
      if (!measure()) return;

      const cw = S.cw;
      const ch = S.ch;
      const m = Math.min(cw, ch);
      const cx = cw * 0.5;
      const cy = ch * 0.495;
      const R = m * 0.398;
      const scale = R * 0.62;
      const line = cssVar('--line') || '#35484a';
      const accent = cssVar('--accent') || '#b7d9bb';
      const accent2 = cssVar('--accent2') || '#88cbc6';
      const muted = cssVar('--muted') || '#a8b6b2';

      g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
      g.clearRect(0, 0, cw, ch);
      g.fillStyle = OLED;
      g.fillRect(0, 0, cw, ch);

      /* signature compass ring + cardinal ticks */
      g.save();
      g.strokeStyle = tint(line, 0.8);
      g.lineWidth = Math.max(1, cw / 820);
      g.setLineDash([Math.max(3, m * 0.01), Math.max(5, m * 0.017)]);
      g.beginPath();
      g.arc(cx, cy, R, 0, TAU);
      g.stroke();
      g.setLineDash([]);
      const tk = m * 0.022;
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
      g.restore();

      /* deep phase-space lens */
      g.save();
      g.beginPath();
      g.arc(cx, cy, R * 0.962, 0, TAU);
      const lens = g.createRadialGradient(cx, cy - R * 0.16, R * 0.04, cx, cy, R * 0.962);
      lens.addColorStop(0, '#0a1521');
      lens.addColorStop(0.68, '#0c171e');
      lens.addColorStop(1, '#0f1b1f');
      g.fillStyle = lens;
      g.fill();
      g.strokeStyle = tint(accent2, 0.22);
      g.lineWidth = Math.max(1, m * 0.0028);
      g.stroke();
      g.clip();

      /* floor grid of the phase space */
      g.save();
      g.strokeStyle = tint(line, 0.34);
      g.lineWidth = 1;
      const planeY = -1.05;
      for (let i = -2; i <= 2; i += 1) {
        const a = project([i * 0.55, planeY, -1.1], S.yaw, S.pitch, scale, cx, cy);
        const b = project([i * 0.55, planeY, 1.1], S.yaw, S.pitch, scale, cx, cy);
        const c = project([-1.1, planeY, i * 0.55], S.yaw, S.pitch, scale, cx, cy);
        const d = project([1.1, planeY, i * 0.55], S.yaw, S.pitch, scale, cx, cy);
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.moveTo(c.x, c.y);
        g.lineTo(d.x, d.y);
        g.stroke();
      }
      g.restore();

      const rot = S.yaw;
      const pit = S.pitch;
      const breathe = 1 + Math.sin(S.t * 0.7) * 0.015;

      /* cube faces, painter sorted back to front */
      const faces = CUBE_F.map(function (f) {
        const pts = f.map(function (idx) {
          return project(CUBE_V[idx], rot, pit, scale * breathe, cx, cy);
        });
        let z = 0;
        for (let i = 0; i < pts.length; i += 1) z += pts[i].z;
        return { pts: pts, z: z / pts.length };
      }).sort(function (a, b) {
        return a.z - b.z;
      });

      for (let i = 0; i < faces.length; i += 1) {
        const f = faces[i];
        const near = clamp((f.z + 1.6) / 3.2, 0, 1);
        g.save();
        g.beginPath();
        g.moveTo(f.pts[0].x, f.pts[0].y);
        for (let k = 1; k < f.pts.length; k += 1) g.lineTo(f.pts[k].x, f.pts[k].y);
        g.closePath();
        g.fillStyle = tint(accent2, 0.012 + 0.045 * near);
        g.fill();
        g.strokeStyle = tint(accent2, 0.05 + 0.1 * near);
        g.lineWidth = Math.max(1, m * 0.0016);
        g.stroke();
        g.restore();
      }

      /* cube edges */
      for (let i = 0; i < CUBE_E.length; i += 1) {
        const e = CUBE_E[i];
        const a = project(CUBE_V[e[0]], rot, pit, scale * breathe, cx, cy);
        const b = project(CUBE_V[e[1]], rot, pit, scale * breathe, cx, cy);
        const near = clamp(((a.z + b.z) * 0.5 + 1.6) / 3.2, 0, 1);
        g.save();
        g.strokeStyle = tint(accent, 0.14 + 0.42 * near);
        g.lineWidth = Math.max(1, m * (0.0018 + 0.0016 * near));
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.stroke();
        g.restore();
      }

      /* corner nodes */
      for (let i = 0; i < CUBE_V.length; i += 1) {
        const p = project(CUBE_V[i], rot, pit, scale * breathe, cx, cy);
        g.fillStyle = tint(accent2, 0.32 + 0.3 * clamp((p.z + 1.6) / 3.2, 0, 1));
        g.beginPath();
        g.arc(p.x, p.y, Math.max(1.1, m * 0.004 * p.s), 0, TAU);
        g.fill();
      }

      /* travelling trajectory with a fading comet trail */
      const showTrail = ACT_IDS[S.act] !== 'cube' || S.actT > 0.4;
      if (showTrail) {
        g.save();
        g.strokeStyle = tint(accent2, 0.16);
        g.lineWidth = Math.max(1, m * 0.0022);
        g.beginPath();
        for (let i = 0; i <= 96; i += 1) {
          const p = project(loopPoint(i / 96), rot, pit, scale, cx, cy);
          if (i === 0) g.moveTo(p.x, p.y);
          else g.lineTo(p.x, p.y);
        }
        g.closePath();
        g.stroke();
        g.restore();

        const head = (S.t * 0.14) % 1;
        const trail = S.trailLen;
        for (let k = trail; k >= 0; k -= 1) {
          const u = head - (k / trail) * 0.14;
          const p = project(loopPoint(((u % 1) + 1) % 1), rot, pit, scale, cx, cy);
          const fade = 1 - k / (trail + 1);
          const r = Math.max(1, m * 0.006 * p.s * (0.45 + 1.1 * fade));
          g.save();
          g.globalAlpha = clamp(0.08 + 0.75 * fade * fade, 0, 1);
          g.fillStyle = tint(k === 0 ? '#ffffff' : accent2, 0.9);
          g.beginPath();
          g.arc(p.x, p.y, r, 0, TAU);
          g.fill();
          if (k === 0) {
            g.globalAlpha = 0.28;
            g.beginPath();
            g.arc(p.x, p.y, r * 4.2, 0, TAU);
            g.fill();
          }
          g.restore();
        }
      }

      /* state islands */
      for (let i = 0; i < ISLANDS.length; i += 1) {
        const isl = ISLANDS[i];
        const p = project(isl.pos, rot, pit, scale, cx, cy);
        const depth = clamp((p.z + 1.6) / 3.2, 0, 1);
        const base = m * 0.085 * p.s;
        const pulse = 0.72 + 0.28 * Math.sin(S.t * 1.6 + i * 2.1);

        g.save();
        const glow = g.createRadialGradient(p.x, p.y, 1, p.x, p.y, base * 1.9);
        glow.addColorStop(0, tint(isl.color, 0.5 * pulse * (0.5 + 0.5 * depth)));
        glow.addColorStop(0.45, tint(isl.color, 0.14 * pulse));
        glow.addColorStop(1, tint(isl.color, 0));
        g.fillStyle = glow;
        g.beginPath();
        g.arc(p.x, p.y, base * 1.9, 0, TAU);
        g.fill();

        /* procedural polygon shell */
        g.strokeStyle = tint(isl.color, 0.55 + 0.4 * depth);
        g.lineWidth = Math.max(1, m * 0.0028);
        g.beginPath();
        const spin = S.t * (0.35 + i * 0.12) + i;
        for (let s = 0; s < isl.sides; s += 1) {
          const a = spin + (s / isl.sides) * TAU;
          const rr = base * (0.72 + 0.06 * Math.sin(S.t * 2 + s));
          const px = p.x + Math.cos(a) * rr;
          const py = p.y + Math.sin(a) * rr * 0.82;
          if (s === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.stroke();

        g.fillStyle = tint(isl.color, 0.9);
        g.beginPath();
        g.arc(p.x, p.y, Math.max(1.6, m * 0.009 * p.s), 0, TAU);
        g.fill();

        /* label kept to the pure tag letters */
        const fs = Math.max(8, Math.round(m * 0.024));
        g.font = '600 ' + fs + 'px Consolas, monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = tint(isl.color, 0.55 + 0.4 * depth);
        g.fillText(isl.label, p.x, p.y - base * 1.15 - fs * 0.6);
        g.restore();
      }

      /* vignette so the OLED field stays black at the rim */
      g.save();
      const vig = g.createRadialGradient(cx, cy, R * 0.55, cx, cy, R * 1.02);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.55)');
      g.fillStyle = vig;
      g.fillRect(cx - R, cy - R, R * 2, R * 2);
      g.restore();

      g.restore();

      /* hairline frame ticks outside the lens */
      g.save();
      g.strokeStyle = tint(muted, 0.3);
      g.lineWidth = 1;
      const e = m * 0.055;
      g.beginPath();
      g.moveTo(cx - R - e, cy + R + e * 0.2);
      g.lineTo(cx - R - e, cy + R + e);
      g.lineTo(cx - R - e * 0.2, cy + R + e);
      g.moveTo(cx + R + e, cy + R + e * 0.2);
      g.lineTo(cx + R + e, cy + R + e);
      g.lineTo(cx + R + e * 0.2, cy + R + e);
      g.stroke();
      g.restore();
    }

    /* ---------------- loop ---------------- */

    function step(dt) {
      S.t += dt;
      S.actT += dt;
      S.phase = (S.phase + dt) % TAU;
      if (S.dragIdle > 0) S.dragIdle = Math.max(0, S.dragIdle - dt);
      if (S.dragIdle <= 0) S.yaw = (S.yaw + dt * S.spin) % TAU;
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
        S.yaw = 0.58;
        S.pitch = 0.26;
        S.dragIdle = 0;
        S.paused = false;
        if (S.reduced) render();
        else resume();
        render();
      },

      interact(evt) {
        const type = evt && evt.type;
        if (type === 'drag') {
          const dx = Number(evt.dx);
          const dy = Number(evt.dy);
          if (Number.isFinite(dx) && dx !== 0) {
            S.yaw += dx * 0.0085;
            S.dragIdle = 2.6;
          }
          if (Number.isFinite(dy) && dy !== 0) {
            S.pitch = clamp(S.pitch + dy * 0.0065, -0.48, 0.48);
            S.dragIdle = 2.6;
          }
          if (!S.raf) render();
          return { yaw: S.yaw, pitch: S.pitch };
        }
        if (type === 'resetView') {
          S.yaw = 0.58;
          S.pitch = 0.26;
          S.dragIdle = 0;
          if (!S.raf) render();
          return { yaw: S.yaw, pitch: S.pitch };
        }
        if (type === 'toggleSpin') {
          S.spin = S.spin > 0.001 ? 0 : 0.34;
          S.dragIdle = 0;
          return S.spin > 0.001 ? 'spin' : 'still';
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

      getView() {
        return { yaw: S.yaw, pitch: S.pitch, spin: S.spin };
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
