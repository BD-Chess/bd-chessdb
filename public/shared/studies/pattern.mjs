/*!
 * BD × AI Lab /demo/ · public/shared/studies/pattern.mjs
 * Paket W1 · v1.0
 *
 * Študija "Rozeta": 48 elips × 7,5° v viewBox 0 0 480 480
 * (cx = 294, cy = 240, rx = 63, ry = 168) iz showcase_facts.json.
 *
 * Dva načina delovanja:
 *  1) SVG način  — če v stageEl že obstaja inline #inline-pattern-svg,
 *     se priklopi nanj (FMF < 120 ms, brez risanja).
 *  2) Canvas način — enaka geometrija, narisana v hero canvas.
 *
 * Gladki 450 ms prehod pattern ↔ rule (48 elips se zloži v 1 elipso),
 * samodejni 3,2 s sprožilec v aktu 0 in ročni interact().
 */

import { fitCanvas, rgba, cssVar, clamp } from '../hero-kernel.mjs';

const NS = 'http://www.w3.org/2000/svg';
const SVG_ID = 'inline-pattern-svg';
const DEG = Math.PI / 180;

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export default function createPattern(ctx, host) {
  const stage = host.stage;
  const canvas = host.canvas;
  const painter = canvas && canvas.getContext ? canvas.getContext('2d') : null;

  /* ---------------- geometrija iz faktov ---------------- */

  let geom = null;
  let geomVersion = -1;

  function readGeometry() {
    const count = Math.max(1, Math.round(ctx.fact('pattern.rings', 48)));
    const stepDeg = ctx.fact('pattern.stepDeg', 7.5);
    const cx = ctx.fact('pattern.cx', 294);
    const cy = ctx.fact('pattern.cy', 240);
    const rx = ctx.fact('pattern.rx', 63);
    const ry = ctx.fact('pattern.ry', 168);
    const viewBox = ctx.fact('pattern.viewBox', 480);
    const morphMs = ctx.fact('pattern.morphMs', 450);
    const autoMs = ctx.fact('pattern.autoMs', 3200);
    const ringWidth = ctx.fact('pattern.ringWidth', 0.9);
    const foldWidth = ctx.fact('pattern.foldWidth', 1.9);
    const dotRadius = ctx.fact('pattern.dotRadius', 1.6);

    const rings = [];
    for (let i = 0; i < count; i++) {
      rings.push({ i, angle: i * stepDeg * DEG, el: null });
    }
    geomVersion = ctx.factVersion;
    return { count, stepDeg, cx, cy, rx, ry, viewBox, morphMs, autoMs, ringWidth, foldWidth, dotRadius, rings };
  }

  function ensureGeometry() {
    if (!geom || geomVersion !== ctx.factVersion) {
      const previous = geom;
      geom = readGeometry();
      if (previous && previous.count === geom.count) {
        for (let i = 0; i < geom.rings.length; i++) geom.rings[i].el = previous.rings[i] ? previous.rings[i].el : null;
      }
      rebuildSvgLinks();
    }
    return geom;
  }

  /* ---------------- stanje ---------------- */

  let svg = null;
  let mode = 'canvas';
  let t = 0;
  let from = 0;
  let to = 0;
  let t0 = 0;
  let duration = 450;
  let state = 'pattern';
  let elapsed = 0;
  let actIndex = 0;
  let interacted = false;
  let autoStage = 0;
  let nextAutoAt = 0;
  let dirty = true;
  let destroyed = false;
  let lastReported = null;
  let lastPressAt = -1e9;

  /* ---------------- SVG priklop ---------------- */

  function rebuildSvgLinks() {
    if (!svg || !geom) return;
    const existing = Array.from(svg.querySelectorAll('ellipse'));
    for (let i = 0; i < geom.rings.length; i++) {
      const ring = geom.rings[i];
      let el = existing[i] || null;
      let created = false;
      if (!el) {
        el = document.createElementNS(NS, 'ellipse');
        el.setAttribute('class', 'hero-pattern-ring');
        svg.appendChild(el);
        created = true;
      }
      if (!el.getAttribute('class')) el.setAttribute('class', 'hero-pattern-ring');
      el.setAttribute('cx', String(geom.cx));
      el.setAttribute('cy', String(geom.cy));
      el.setAttribute('rx', String(geom.rx));
      el.setAttribute('ry', String(geom.ry));
      el.setAttribute('fill', 'none');
      if (!el.getAttribute('stroke')) el.setAttribute('stroke', 'currentColor');
      if (!el.getAttribute('stroke-width')) el.setAttribute('stroke-width', String(geom.ringWidth));
      el.setAttribute('vector-effect', 'non-scaling-stroke');
      ring.el = el;
      ring.created = created;
    }
    for (let i = geom.rings.length; i < existing.length; i++) {
      existing[i].setAttribute('opacity', '0');
    }
  }

  function attachSvg() {
    if (!stage || typeof stage.querySelector !== 'function') return false;
    const el = stage.querySelector('#' + SVG_ID);
    if (!el || el.namespaceURI !== NS) return false;
    svg = el;
    if (!svg.getAttribute('viewBox')) {
      const vb = geom ? geom.viewBox : 480;
      svg.setAttribute('viewBox', '0 0 ' + vb + ' ' + vb);
    }
    if (!svg.getAttribute('preserveAspectRatio')) svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    if (!svg.getAttribute('aria-hidden')) svg.setAttribute('aria-hidden', 'true');
    rebuildSvgLinks();
    mode = 'svg';
    return true;
  }

  /* ---------------- risanje ---------------- */

  function renderCanvas() {
    if (!painter) return;
    const size = fitCanvas(canvas, 2);
    const w = size.width;
    const h = size.height;
    painter.setTransform(1, 0, 0, 1, 0, 0);
    painter.clearRect(0, 0, w, h);
    if (!geom) return;

    const scale = Math.min(w / geom.viewBox, h / geom.viewBox);
    const offX = (w - geom.viewBox * scale) / 2;
    const offY = (h - geom.viewBox * scale) / 2;
    const cx = offX + geom.cx * scale;
    const cy = offY + geom.cy * scale;

    const ink = cssVar('--accent', '#b7d9bb');
    const ink2 = cssVar('--accent2', '#88cbc6');
    const eased = easeInOut(clamp(t, 0, 1));

    for (const ring of geom.rings) {
      const alpha = ring.i === 0 ? 1 : Math.pow(Math.max(0, 1 - eased), 1.35);
      if (alpha <= 0.004) continue;
      const angle = ring.angle * (1 - eased);
      const fold = ring.i === 0 ? eased : 0;
      painter.save();
      painter.translate(cx, cy);
      painter.rotate(angle);
      painter.globalAlpha = alpha * 0.92;
      painter.strokeStyle = fold > 0.5 ? ink2 : ink;
      painter.lineWidth = Math.max(1, (geom.ringWidth + (geom.foldWidth - geom.ringWidth) * fold) * scale);
      painter.beginPath();
      painter.ellipse(0, 0, geom.rx * scale, geom.ry * scale, 0, 0, Math.PI * 2);
      painter.stroke();
      painter.restore();
    }

    painter.globalAlpha = 1;
    painter.fillStyle = rgba(ink, 0.55);
    painter.beginPath();
    painter.arc(cx, cy, Math.max(1, geom.dotRadius * scale), 0, Math.PI * 2);
    painter.fill();
  }

  function renderSvg() {
    if (!svg || !geom) return;
    const eased = easeInOut(clamp(t, 0, 1));
    for (const ring of geom.rings) {
      const el = ring.el;
      if (!el) continue;
      const angle = ring.angle * (1 - eased) / DEG;
      if (angle > 0.0005) {
        el.setAttribute('transform', 'rotate(' + angle.toFixed(3) + ' ' + geom.cx + ' ' + geom.cy + ')');
      } else {
        el.removeAttribute('transform');
      }
      const alpha = ring.i === 0 ? 1 : Math.pow(Math.max(0, 1 - eased), 1.35);
      el.setAttribute('opacity', alpha.toFixed(3));
      if (ring.i === 0) {
        el.setAttribute('stroke-width', (geom.ringWidth + (geom.foldWidth - geom.ringWidth) * eased).toFixed(3));
      }
    }
  }

  function render() {
    ensureGeometry();
    if (mode === 'svg') renderSvg();
    else renderCanvas();
    dirty = false;
    if (!lastReported || lastReported.state !== state) {
      lastReported = { state, t: Math.round(t * 1000) / 1000 };
      ctx.onMetric({ rings: geom.count, stepDeg: geom.stepDeg, state, t: lastReported.t, mode });
    }
  }

  /* ---------------- prehod ---------------- */

  function morphTo(target) {
    if (!geom) ensureGeometry();
    duration = ctx.reducedMotion ? 1 : geom.morphMs;
    from = t;
    to = target;
    t0 = elapsed;
    state = target === 1 ? 'rule' : 'pattern';
    dirty = true;
  }

  function flip() {
    const target = to === 1 ? 0 : 1;
    morphTo(target);
    return target;
  }

  /* ---------------- življenjski cikel ---------------- */

  function frame(dt) {
    if (destroyed) return;
    elapsed += dt;
    ensureGeometry();

    if (t !== to) {
      const span = Math.max(0.0001, duration);
      const progress = clamp((elapsed - t0) / span, 0, 1);
      t = from + (to - from) * progress;
      if (progress >= 1) {
        t = to;
        from = to;
      }
      dirty = true;
    }

    if (actIndex === 0 && !interacted && autoStage < 2 && elapsed >= nextAutoAt) {
      if (autoStage === 0) {
        morphTo(1);
        autoStage = 1;
        nextAutoAt = elapsed + geom.autoMs;
      } else if (autoStage === 1) {
        morphTo(0);
        autoStage = 2;
        nextAutoAt = Infinity;
      }
    }

    if (dirty) render();
  }

  function interact(evt) {
    const type = evt && evt.type;
    if (type === 'release') {
      lastPressAt = -1e9;
      return false;
    }
    if (type !== 'toggle' && type !== 'press' && type !== 'tap') return false;
    /* pointer binding pošlje press + tap: drugega ne štejemo dvakrat */
    if (type === 'tap' && elapsed - lastPressAt < 500) return false;
    if (type === 'press') lastPressAt = elapsed;
    interacted = true;
    autoStage = 2;
    nextAutoAt = Infinity;
    flip();
    return true;
  }

  function setAct(index) {
    actIndex = Math.max(0, Math.round(Number(index) || 0));
    interacted = false;
    autoStage = 0;
    elapsed = 0;
    t0 = 0;
    if (geom) nextAutoAt = actIndex === 0 ? geom.autoMs : Infinity;
    dirty = true;
  }

  function setComposition() {
    ensureGeometry();
    dirty = true;
  }

  function setLang() {
    if (mode === 'svg' && svg) {
      svg.setAttribute('aria-hidden', 'true');
    }
    dirty = true;
  }

  function setTheme() {
    dirty = true;
  }

  function reset() {
    elapsed = 0;
    t = 0;
    from = 0;
    to = 0;
    t0 = 0;
    state = 'pattern';
    interacted = false;
    autoStage = 0;
    lastReported = null;
    lastPressAt = -1e9;
    if (geom) nextAutoAt = actIndex === 0 ? geom.autoMs : Infinity;
    if (svg) {
      for (const ring of geom ? geom.rings : []) {
        if (ring.el) {
          ring.el.removeAttribute('transform');
          ring.el.setAttribute('opacity', '1');
        }
      }
    }
    dirty = true;
    render();
  }

  function destroy() {
    destroyed = true;
    if (painter) {
      painter.setTransform(1, 0, 0, 1, 0, 0);
      painter.clearRect(0, 0, canvas.width, canvas.height);
    }
    if (geom) {
      for (const ring of geom.rings) {
        if (ring.created && ring.el && ring.el.parentNode) ring.el.parentNode.removeChild(ring.el);
        ring.el = null;
        ring.created = false;
      }
    }
  }

  /* ---------------- init ---------------- */

  geom = readGeometry();
  ensureGeometry();
  if (!attachSvg()) {
    mode = 'canvas';
  }
  nextAutoAt = geom.autoMs;
  render();

  return {
    init() {
      if (!svg) attachSvg();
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
      return { rings: geom ? geom.count : 0, state, t };
    },
  };
}
