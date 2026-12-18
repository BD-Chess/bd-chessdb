// 3D projektor na 2D Canvas. Risalna zanka ne ustvarja objektov ali polj:
// pomnilnik se dodeli le ob spremembi velikosti ali podatkov.
const YAW = 0, PITCH = 1, ZOOM = 2, PANX = 3, PANY = 4, LAST = 5, COST = 6,
  REVEAL = 7, PLAY0 = 8, PLAYMS = 9, FPS = 10, STAT = 11, SETTLE = 12;
const CAM = 3.2, NEAR = 0.25, SPIN = 0.00012;
const PIXEL_BUDGET = 1_300_000, COST_HI = 11, COST_LO = 4, MAX_STRIDE = 64;

const abgr = (r, g, b) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
const BG = abgr(9, 13, 24);

function ramp(stops) {
  const out = new Uint32Array(256), last = stops.length - 1;
  for (let i = 0; i < 256; i++) {
    const p = (i / 255) * last, a = Math.min(last - 1, Math.floor(p)), f = p - a;
    const A = stops[a], B = stops[a + 1];
    out[i] = abgr(

      Math.round(A[0] + (B[0] - A[0]) * f),
      Math.round(A[1] + (B[1] - A[1]) * f),
      Math.round(A[2] + (B[2] - A[2]) * f)
    );
  }
  return out;
}
const TOUR_LUT = ramp([[255, 196, 92], [255, 120, 110], [150, 130, 255], [84, 200, 255], [255, 196, 92]]);
const DEPTH_LUT = ramp([[62, 84, 130], [150, 180, 230], [255, 250, 235]]);

// Liang–Barsky obrez + DDA; samo skalarji.
function line(buf, W, H, x0, y0, x1, y1, c) {
  const dx = x1 - x0, dy = y1 - y0, xm = W - 1, ym = H - 1;
  let t0 = 0, t1 = 1;
  if (dx === 0) { if (x0 < 0 || x0 > xm) return; }
  else {

    let a = -x0 / dx, b = (xm - x0) / dx;
    if (a > b) { const t = a; a = b; b = t; }
    if (a > t0) t0 = a;
    if (b < t1) t1 = b;
  }
  if (dy === 0) { if (y0 < 0 || y0 > ym) return; }
  else {
    let a = -y0 / dy, b = (ym - y0) / dy;
    if (a > b) { const t = a; a = b; b = t; }
    if (a > t0) t0 = a;
    if (b < t1) t1 = b;
  }
  if (t0 > t1) return;
  let x = x0 + t0 * dx, y = y0 + t0 * dy;
  const ex = (t1 - t0) * dx, ey = (t1 - t0) * dy;
  const steps = (Math.max(Math.abs(ex), Math.abs(ey)) | 0) + 1;

  const ix = ex / steps, iy = ey / steps;
  for (let s = 0; s <= steps; s++) {
    buf[(y | 0) * W + (x | 0)] = c;
    x += ix; y += iy;
  }
}

export function createGaiaView(canvas, { onStats = null } = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const S = new Float64Array(16);
  const pid = new Float64Array([-1, -1]), px = new Float64Array(2), py = new Float64Array(2);
  let W = 0, H = 0, img = null, buf = null;
  let P = null, n = 0, tour = null;
  let flat = false, active = false, raf = 0, stride = 1, pointers = 0;
  let spin = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;


  function reset() {
    S[YAW] = 0.6; S[PITCH] = -1.1; S[ZOOM] = 1; S[PANX] = 0; S[PANY] = 0;
    wake();
  }

  function draw(step) {
    buf.fill(BG);
    if (n > 0) {
      const cy = flat ? 1 : Math.cos(S[YAW]), sy = flat ? 0 : Math.sin(S[YAW]);
      const cp = flat ? 1 : Math.cos(S[PITCH]), sp = flat ? 0 : Math.sin(S[PITCH]);
      const m = Math.min(W, H), f = 0.42 * m * S[ZOOM];
      const ox = W * 0.5 + S[PANX] * m, oy = H * 0.5 + S[PANY] * m;
      const lines = tour !== null, reveal = S[REVEAL];
      const end = lines ? Math.max(1, Math.floor(n * reveal)) : n;
      const big = n <= 60_000 && W > 700;
      const lut = 256 / n;

      let has = false, lx = 0, ly = 0, hasFirst = false, fx = 0, fy = 0;

      for (let k = 0; k < end; k += step) {
        const i = (lines ? tour[k] : k) * 3;
        const x = P[i], y = P[i + 1], z = P[i + 2];
        const x1 = cy * x - sy * y, y1 = sy * x + cy * y;
        const z2 = sp * y1 + cp * z;
        let w = 1;
        if (!flat) {
          const q = CAM - z2;
          if (q < NEAR) { has = false; continue; }
          w = CAM / q;
        }
        const sx = ox + f * w * x1, sv = oy - f * w * (cp * y1 - sp * z);
        if (lines) {
          if (has) line(buf, W, H, lx, ly, sx, sv, TOUR_LUT[(k * lut) | 0]);

          if (k === 0) { hasFirst = true; fx = sx; fy = sv; }
          lx = sx; ly = sv; has = true;
        } else if (sx >= 0 && sv >= 0 && sx < W - 1 && sv < H - 1) {
          let c = ((z2 + 1.3) * 98) | 0;
          c = DEPTH_LUT[c < 0 ? 0 : c > 255 ? 255 : c];
          const at = (sv | 0) * W + (sx | 0);
          buf[at] = c;
          if (big) { buf[at + 1] = c; buf[at + W] = c; buf[at + W + 1] = c; }
        }
      }
      if (lines && reveal >= 1 && has && hasFirst) line(buf, W, H, lx, ly, fx, fy, TOUR_LUT[255]);
    }
    ctx.putImageData(img, 0, 0);
  }

  function frame(t) {

    raf = 0;
    if (!active || document.hidden || buf === null) { S[LAST] = 0; return; }
    const gap = S[LAST] > 0 ? t - S[LAST] : 0;
    S[LAST] = t;
    let moving = pointers > 0 || t < S[SETTLE];
    if (spin && pointers === 0 && !flat && n > 0) {
      S[YAW] += (gap > 100 ? 100 : gap) * SPIN;
      moving = true;
    }
    if (S[PLAYMS] > 0) {
      if (S[PLAY0] === 0) S[PLAY0] = t;
      const r = (t - S[PLAY0]) / S[PLAYMS];
      if (r >= 1) { S[REVEAL] = 1; S[PLAYMS] = 0; } else S[REVEAL] = r;
      moving = true;
    }
    const step = moving ? stride : 1;

    const c0 = performance.now();
    draw(step);
    const cost = performance.now() - c0;
    if (!moving) { S[LAST] = 0; return; } // mirovanje = polna slika, nato 0 % CPE

    S[COST] += (cost - S[COST]) * 0.2;
    if (S[COST] > COST_HI && stride < MAX_STRIDE) { stride *= 2; S[COST] = 7; }
    else if (S[COST] < COST_LO && stride > 1) { stride /= 2; S[COST] = 7; }
    if (gap > 0) S[FPS] += (1000 / gap - S[FPS]) * 0.1;
    if (onStats !== null && t - S[STAT] > 500) { S[STAT] = t; onStats(S[FPS], step); }
    raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (active && raf === 0 && !document.hidden) raf = requestAnimationFrame(frame);
  }


  function resize() {
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (cw === 0 || ch === 0) return;
    const scale = Math.min(window.devicePixelRatio || 1, Math.sqrt(PIXEL_BUDGET / (cw * ch)));
    const w = Math.max(1, Math.round(cw * scale)), h = Math.max(1, Math.round(ch * scale));
    if (w !== W || h !== H) {
      W = w; H = h;
      canvas.width = W; canvas.height = H;
      img = ctx.createImageData(W, H);
      buf = new Uint32Array(img.data.buffer);
    }
    wake();
  }

  const zoomBy = (k) => { S[ZOOM] = Math.min(40, Math.max(0.3, S[ZOOM] * k)); };

  const settle = () => { S[SETTLE] = performance.now() + 160; wake(); };
  const slot = (id) => (pid[0] === id ? 0 : pid[1] === id ? 1 : -1);

  function down(e) {
    if (e.button > 0) return;
    const k = slot(-1);
    if (k < 0) return;
    canvas.setPointerCapture(e.pointerId);
    pid[k] = e.pointerId; px[k] = e.clientX; py[k] = e.clientY;
    pointers++;
    wake();
  }
  function move(e) {
    const k = slot(e.pointerId);
    if (k < 0) return;
    const m = Math.min(canvas.clientWidth, canvas.clientHeight) || 1;

    const dx = (e.clientX - px[k]) / m, dy = (e.clientY - py[k]) / m;
    if (pointers === 2) {
      const o = 1 - k;
      const d0 = Math.hypot(px[k] - px[o], py[k] - py[o]);
      const d1 = Math.hypot(e.clientX - px[o], e.clientY - py[o]);
      if (d0 > 0 && d1 > 0) zoomBy(d1 / d0);
      S[PANX] += dx / 2; S[PANY] += dy / 2;
    } else if (flat || e.shiftKey) {
      S[PANX] += dx; S[PANY] += dy;
    } else {
      S[YAW] += dx * Math.PI;
      S[PITCH] = Math.min(0, Math.max(-Math.PI, S[PITCH] + dy * Math.PI));
    }
    px[k] = e.clientX; py[k] = e.clientY;
    wake();
  }

  function up(e) {
    const k = slot(e.pointerId);
    if (k < 0) return;
    pid[k] = -1; pointers--;
    settle();
  }
  function wheel(e) {
    e.preventDefault();
    zoomBy(Math.exp(-e.deltaY * 0.0015));
    settle();
  }
  function key(e) {
    const r = 0.08;
    if (e.key === 'ArrowLeft') { if (flat) S[PANX] -= r; else S[YAW] -= r; }
    else if (e.key === 'ArrowRight') { if (flat) S[PANX] += r; else S[YAW] += r; }
    else if (e.key === 'ArrowUp') { if (flat) S[PANY] -= r; else S[PITCH] = Math.max(-Math.PI, S[PITCH] - r); }

    else if (e.key === 'ArrowDown') { if (flat) S[PANY] += r; else S[PITCH] = Math.min(0, S[PITCH] + r); }
    else if (e.key === '+' || e.key === '=') zoomBy(1.15);
    else if (e.key === '-') zoomBy(1 / 1.15);
    else if (e.key === '0') reset();
    else return;
    e.preventDefault();
    settle();
  }

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', wheel, { passive: false });
  canvas.addEventListener('keydown', key);
  canvas.addEventListener('dblclick', reset);

  document.addEventListener('visibilitychange', wake);
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  S[REVEAL] = 1; S[COST] = 7; S[FPS] = 60;
  reset();

  return Object.freeze({
    setActive(on) { active = on; if (on) { resize(); wake(); } },
    setPoints(display, count) {
      P = display; n = count; tour = null; stride = 1;
      S[REVEAL] = 1; S[PLAYMS] = 0; S[COST] = 7;
      wake();
    },
    setTour(order) { tour = order; wake(); },
    play(ms) {

      if (tour === null) return;
      S[REVEAL] = 0; S[PLAY0] = 0; S[PLAYMS] = ms;
      wake();
    },
    clear() { P = null; n = 0; tour = null; S[PLAYMS] = 0; S[REVEAL] = 1; wake(); },
    setFlat(on) { flat = on; S[PANX] = 0; S[PANY] = 0; wake(); },
    isFlat: () => flat,
    setSpin(on) { spin = on; wake(); },
    isSpin: () => spin,
    reset
  });
}
