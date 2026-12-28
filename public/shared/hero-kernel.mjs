/*!
 * BD × AI Lab /demo/ · public/shared/hero-kernel.mjs
 * Paket W1 · v1.0 (zamrznjena specifikacija)
 *
 * Skupno jedro za vse hero študije: en sam rAF loop, en osnovni canvas,
 * meritve izključno iz showcase_facts.json in javni dogodki na stage elementu.
 *
 * POGODBA ŠTUDIJE (ES modul):
 *   export default function create(ctx, host) { ... return instance; }
 *
 *   ctx = {
 *     fact(key, fallback), lang, theme, composition, reducedMotion,
 *     dpr, aspect, factVersion, onMetric(obj), onInteractState(str)
 *   }
 *   host = { stage, canvas, layer(name), release(name) }
 *
 *   instance (vse opcijsko):
 *     init(), setAct(i), resize(size), frame(dt, elapsed), interact(evt),
 *     setLang(lang), setTheme(theme), setComposition(mode),
 *     reset(), metrics(), destroy()
 *
 * Brez zunanjih knjižnic, brez eval, brez inline skriptov in brez
 * trdo vpisanih merilnih številk (vse gre skozi ctx.fact()).
 */

const FACTS_DEFAULT = new URL('../demo/data/showcase_facts.json', import.meta.url).href;
const DPR_CAP = 2;

/* ------------------------------------------------------------------ */
/* Helperji                                                            */
/* ------------------------------------------------------------------ */

export function clamp(value, lo, hi) {
  const v = Number(value);
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function round3(value) {
  return Math.round(value * 1000) / 1000;
}

/**
 * Pretvori barvo (#rgb, #rgba, #rrggbb, #rrggbbaa, rgb(), rgba()) v
 * `rgba(r,g,b,a)` z množenjem alfa kanala.
 */
export function rgba(hex, a = 1) {
  let alpha = Number(a);
  if (!Number.isFinite(alpha)) alpha = 1;
  alpha = alpha < 0 ? 0 : alpha > 1 ? 1 : alpha;

  const value = typeof hex === 'string' ? hex.trim() : '';
  if (!value) return 'rgba(0,0,0,' + round3(alpha) + ')';

  if (value.charAt(0) === '#') {
    let h = value.slice(1);
    if (h.length === 3 || h.length === 4) {
      h = h.split('').map((ch) => ch + ch).join('');
    }
    if (h.length !== 6 && h.length !== 8) return 'rgba(0,0,0,' + round3(alpha) + ')';
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    const inner = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
      return 'rgba(0,0,0,' + round3(alpha) + ')';
    }
    return 'rgba(' + r + ',' + g + ',' + b + ',' + round3(alpha * (Number.isFinite(inner) ? inner : 1)) + ')';
  }

  if (/^rgba?\(/i.test(value)) {
    const parts = value
      .replace(/^rgba?\(/i, '')
      .replace(/\)\s*$/, '')
      .split(/[,\s/]+/)
      .filter(Boolean)
      .map(Number);
    const r = Number.isFinite(parts[0]) ? parts[0] : 0;
    const g = Number.isFinite(parts[1]) ? parts[1] : 0;
    const b = Number.isFinite(parts[2]) ? parts[2] : 0;
    const inner = parts.length > 3 && Number.isFinite(parts[3]) ? parts[3] : 1;
    return 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + round3(alpha * inner) + ')';
  }

  return value;
}

/** Preberi CSS custom property iz korena dokumenta (ali fallback). */
export function cssVar(name, fallback = '') {
  if (typeof document === 'undefined' || !name) return fallback;
  const root = document.documentElement;
  if (!root || typeof getComputedStyle !== 'function') return fallback;
  let raw = '';
  try {
    raw = getComputedStyle(root).getPropertyValue(name);
  } catch (_) {
    return fallback;
  }
  const trimmed = raw && raw.trim();
  return trimmed ? trimmed : fallback;
}

/**
 * Nastavi backing store canvasa na CSS velikost × devicePixelRatio.
 * Vrne { width, height, cssWidth, cssHeight, dpr, changed }.
 */
export function fitCanvas(canvas, maxDpr = DPR_CAP) {
  const out = { width: 0, height: 0, cssWidth: 0, cssHeight: 0, dpr: 1, changed: false };
  if (!canvas) return out;

  const cap = Math.max(1, Number.isFinite(maxDpr) ? maxDpr : DPR_CAP);
  const raw = typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1;
  const dpr = Math.min(cap, Math.max(1, Number.isFinite(raw) ? raw : 1));

  let cssW = canvas.clientWidth || 0;
  let cssH = canvas.clientHeight || 0;
  if ((!cssW || !cssH) && typeof canvas.getBoundingClientRect === 'function') {
    const rect = canvas.getBoundingClientRect();
    cssW = cssW || rect.width || 0;
    cssH = cssH || rect.height || 0;
  }
  cssW = Math.max(1, Math.round(cssW || canvas.width || 1));
  cssH = Math.max(1, Math.round(cssH || canvas.height || 1));

  const w = Math.max(1, Math.round(cssW * dpr));
  const h = Math.max(1, Math.round(cssH * dpr));

  if (canvas.width !== w) {
    canvas.width = w;
    out.changed = true;
  }
  if (canvas.height !== h) {
    canvas.height = h;
    out.changed = true;
  }

  out.width = canvas.width;
  out.height = canvas.height;
  out.cssWidth = cssW;
  out.cssHeight = cssH;
  out.dpr = dpr;
  return out;
}

function prefersReduced() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches === true;
  } catch (_) {
    return false;
  }
}

function currentDpr(cap) {
  if (typeof window === 'undefined' || !window.devicePixelRatio) return 1;
  return clamp(window.devicePixelRatio, 1, cap);
}

function applyFullBleed(el, pointerEvents) {
  if (!el || !el.style) return;
  el.style.position = 'absolute';
  el.style.left = '0';
  el.style.top = '0';
  el.style.width = '100%';
  el.style.height = '100%';
  el.style.display = 'block';
  el.style.pointerEvents = pointerEvents || 'none';
}

/* ------------------------------------------------------------------ */
/* Jedro                                                               */
/* ------------------------------------------------------------------ */

export function createKernel(stageEl, opts = {}) {
  if (!stageEl || typeof stageEl.appendChild !== 'function') {
    throw new TypeError('createKernel(stageEl, opts): stageEl mora biti DOM element.');
  }

  const options = {
    lang: 'sl',
    theme: 'dark',
    composition: 'auto',
    maxDpr: DPR_CAP,
    factsUrl: FACTS_DEFAULT,
    facts: null,
    mirrorTheme: true,
    autoPause: true,
    bindPointer: false,
    onMetric: null,
    onInteractState: null,
    ...opts,
  };

  /* --- stanje ---------------------------------------------------- */

  const facts = new Map();
  const layers = new Map();
  const listeners = [];

  let study = null;
  let actIndex = 0;
  let elapsed = 0;
  let lastTs = 0;
  let rafId = 0;
  let running = false;
  let destroyed = false;
  let manualPause = false;
  let inView = true;
  let pageVisible = typeof document === 'undefined' || document.visibilityState !== 'hidden';
  let compositionLocked = options.composition === 'portrait' || options.composition === 'landscape';
  let lastMetric = null;
  let sizeSignature = '';
  let layerSeq = 0;

  /* --- stage priprava -------------------------------------------- */

  if (getComputedStyle(stageEl).position === 'static') {
    stageEl.style.position = 'relative';
  }
  stageEl.classList.add('hero-kernel-stage');
  stageEl.dataset.hero = 'ready';

  const canvas = document.createElement('canvas');
  canvas.className = 'hero-kernel-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', options.lang === 'sl' ? 'Hero vizualizacija' : 'Hero visualisation');
  applyFullBleed(canvas, 'none');
  stageEl.appendChild(canvas);

  /* --- facts ------------------------------------------------------ */

  function indexFacts(obj, prefix = '') {
    if (!obj || typeof obj !== 'object') return false;
    let changed = false;
    for (const key of Object.keys(obj)) {
      if (!key) continue;
      const value = obj[key];
      const path = prefix ? prefix + '.' + key : key;
      if (typeof value === 'number') {
        if (Number.isFinite(value)) {
          facts.set(path, value);
          changed = true;
        }
      } else if (typeof value === 'string' || Array.isArray(value) || typeof value === 'boolean') {
        facts.set(path, value);
        changed = true;
      } else if (value && typeof value === 'object') {
        if (indexFacts(value, path)) changed = true;
      }
    }
    return changed;
  }

  if (options.facts) indexFacts(options.facts);

  async function loadFacts(url) {
    if (!url || typeof fetch !== 'function') return;
    try {
      const response = await fetch(url, { cache: 'force-cache', credentials: 'same-origin' });
      if (!response || !response.ok) return;
      const json = await response.json();
      if (indexFacts(json)) {
        factVersion += 1;
        ctx.factVersion = factVersion;
        dispatch('hero:facts', { count: facts.size, version: factVersion });
      }
    } catch (_) {
      /* facts so opcijski: študije uporabijo vgrajeni fallback */
    }
  }

  let factVersion = 0;

  function fact(key, fallback) {
    if (typeof key !== 'string' || !key) return fallback;
    if (facts.has(key)) return facts.get(key);
    const lower = key.toLowerCase();
    if (facts.has(lower)) return facts.get(lower);
    return fallback;
  }

  /* --- dogodki ---------------------------------------------------- */

  function dispatch(name, detail) {
    if (typeof CustomEvent !== 'function') return;
    try {
      stageEl.dispatchEvent(new CustomEvent(name, { detail, bubbles: false }));
    } catch (_) {
      /* brez CustomEvent: tiho */
    }
  }

  function report(error) {
    const message = error && error.message ? error.message : String(error);
    if (typeof console !== 'undefined' && console.warn) console.warn('[hero-kernel]', message);
    dispatch('hero:error', { message });
  }

  /* --- ctx -------------------------------------------------------- */

  function readAspect() {
    if (typeof stageEl.getBoundingClientRect !== 'function') return 1;
    const rect = stageEl.getBoundingClientRect();
    if (!rect || !rect.height) return 1;
    return Math.max(0.01, rect.width / rect.height);
  }

  const ctx = {
    fact,
    lang: options.lang,
    theme: options.theme,
    composition: options.composition === 'auto' ? 'portrait' : options.composition,
    reducedMotion: prefersReduced(),
    dpr: currentDpr(options.maxDpr),
    aspect: 1,
    factVersion: 0,
    onMetric(payload) {
      const detail = Object.assign(
        { act: actIndex, t: Math.round(elapsed), ts: Date.now() },
        payload && typeof payload === 'object' ? payload : { value: payload }
      );
      lastMetric = detail;
      if (typeof options.onMetric === 'function') {
        try {
          options.onMetric(detail);
        } catch (error) {
          report(error);
        }
      }
      dispatch('hero:metric', detail);
      return detail;
    },
    onInteractState(state) {
      const value = String(state || 'idle');
      stageEl.dataset.interact = value;
      if (typeof options.onInteractState === 'function') {
        try {
          options.onInteractState(value);
        } catch (error) {
          report(error);
        }
      }
      dispatch('hero:interact-state', { state: value, act: actIndex });
      return value;
    },
  };

  ctx.aspect = readAspect();
  if (!compositionLocked) ctx.composition = ctx.aspect < 1 ? 'portrait' : 'landscape';
  stageEl.dataset.composition = ctx.composition;
  stageEl.dataset.lang = ctx.lang;
  stageEl.dataset.theme = ctx.theme;

  /* --- host ------------------------------------------------------- */

  const host = {
    stage: stageEl,
    canvas,
    layer(name) {
      const key = String(name || 'layer-' + ++layerSeq);
      if (layers.has(key)) return layers.get(key);
      const el = document.createElement('canvas');
      el.className = 'hero-kernel-layer hero-kernel-layer--' + key;
      el.setAttribute('aria-hidden', 'true');
      applyFullBleed(el, 'none');
      stageEl.appendChild(el);
      layers.set(key, el);
      return el;
    },
    release(name) {
      const key = String(name);
      const el = layers.get(key);
      if (el && el.parentNode) el.parentNode.removeChild(el);
      layers.delete(key);
    },
  };

  /* --- merjenje --------------------------------------------------- */

  function measure(force) {
    const rect = typeof stageEl.getBoundingClientRect === 'function' ? stageEl.getBoundingClientRect() : null;
    const width = Math.max(1, Math.round((rect && rect.width) || stageEl.clientWidth || 1));
    const height = Math.max(1, Math.round((rect && rect.height) || stageEl.clientHeight || 1));
    const dpr = currentDpr(options.maxDpr);
    const signature = width + 'x' + height + '@' + dpr;
    if (!force && signature === sizeSignature) return null;
    sizeSignature = signature;

    ctx.dpr = dpr;
    ctx.aspect = Math.max(0.01, width / height);
    if (!compositionLocked) {
      const next = ctx.aspect < 1 ? 'portrait' : 'landscape';
      if (next !== ctx.composition) {
        ctx.composition = next;
        stageEl.dataset.composition = next;
        if (study && typeof study.setComposition === 'function') {
          try {
            study.setComposition(next);
          } catch (error) {
            report(error);
          }
        }
      }
    }

    const size = { width, height, cssWidth: width, cssHeight: height, dpr, aspect: ctx.aspect, composition: ctx.composition };
    if (study && typeof study.resize === 'function') {
      try {
        study.resize(size);
      } catch (error) {
        report(error);
      }
    }
    dispatch('hero:resize', size);
    return size;
  }

  /* --- loop ------------------------------------------------------- */

  function tick(ts) {
    if (!running || destroyed) return;
    rafId = requestAnimationFrame(tick);
    if (!lastTs) lastTs = ts;
    let dt = ts - lastTs;
    lastTs = ts;
    if (!Number.isFinite(dt) || dt < 0) dt = 0;
    if (dt > 50) dt = 50;
    elapsed += dt;

    measure(false);

    if (study && typeof study.frame === 'function') {
      try {
        study.frame(dt, elapsed);
      } catch (error) {
        stop();
        report(error);
      }
    } else if (study && typeof study.draw === 'function') {
      try {
        study.draw(elapsed);
      } catch (error) {
        stop();
        report(error);
      }
    }
  }

  function start() {
    if (running || destroyed) return;
    running = true;
    lastTs = 0;
    stageEl.dataset.paused = 'false';
    rafId = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    lastTs = 0;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (!destroyed) stageEl.dataset.paused = 'true';
  }

  function sync() {
    const shouldRun = !destroyed && inView && pageVisible && !manualPause;
    if (shouldRun) start();
    else stop();
  }

  /* --- opazovalci ------------------------------------------------- */

  let observer = null;
  let resizeObserver = null;

  if (options.autoPause !== false && typeof IntersectionObserver === 'function') {
    observer = new IntersectionObserver(
      (entries) => {
        if (!entries || !entries.length) return;
        inView = entries.some((entry) => entry.isIntersecting);
        sync();
      },
      { root: null, threshold: 0.01 }
    );
    observer.observe(stageEl);
  }

  function onVisibility() {
    pageVisible = typeof document === 'undefined' || document.visibilityState !== 'hidden';
    sync();
  }

  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', onVisibility);
    listeners.push(['document', 'visibilitychange', onVisibility]);
  }

  function onWindowResize() {
    measure(true);
  }

  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('resize', onWindowResize, { passive: true });
    window.addEventListener('orientationchange', onWindowResize, { passive: true });
    listeners.push(['window', 'resize', onWindowResize]);
    listeners.push(['window', 'orientationchange', onWindowResize]);
  }

  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(() => {
      measure(false);
    });
    resizeObserver.observe(stageEl);
  }

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onChange = () => {
        ctx.reducedMotion = mq.matches === true;
        dispatch('hero:motion', { reducedMotion: ctx.reducedMotion });
      };
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', onChange);
        listeners.push(['mq', 'change', onChange, mq]);
      }
    } catch (_) {
      /* ignore */
    }
  }

  /* --- interakcija ------------------------------------------------ */

  function normalizeEvent(evt) {
    const event = typeof evt === 'string' ? { type: evt } : { ...(evt || {}) };
    if (!event.type) event.type = 'toggle';
    if (typeof event.clientX === 'number' && typeof event.clientY === 'number' && typeof canvas.getBoundingClientRect === 'function') {
      const rect = canvas.getBoundingClientRect();
      if (rect && rect.width && rect.height) {
        event.nx = (event.clientX - rect.left) / rect.width;
        event.ny = (event.clientY - rect.top) / rect.height;
      }
    }
    if (event.type === 'drag' && (event.dx == null || event.dy == null)) {
      event.dx = 0;
      event.dy = 0;
    }
    return event;
  }

  function interact(evt) {
    const event = normalizeEvent(evt);
    if (study && typeof study.interact === 'function') {
      try {
        study.interact(event);
      } catch (error) {
        report(error);
      }
    }
    if (event.type === 'press' || event.type === 'toggle' || event.type === 'tap') {
      ctx.onInteractState(event.type);
    } else if (event.type === 'release') {
      ctx.onInteractState('idle');
    }
    return event;
  }

  let pointerDown = null;

  function onPointerDown(event) {
    pointerDown = { x: event.clientX, y: event.clientY };
    interact({ type: 'press', clientX: event.clientX, clientY: event.clientY });
  }

  function onPointerMove(event) {
    if (!pointerDown) return;
    const dx = event.clientX - pointerDown.x;
    const dy = event.clientY - pointerDown.y;
    if (Math.abs(dx) + Math.abs(dy) < 1) return;
    pointerDown = { x: event.clientX, y: event.clientY };
    interact({ type: 'drag', dx, dy, clientX: event.clientX, clientY: event.clientY });
  }

  function onPointerUp(event) {
    if (!pointerDown) return;
    const dx = event.clientX - pointerDown.x;
    const dy = event.clientY - pointerDown.y;
    pointerDown = null;
    if (Math.abs(dx) + Math.abs(dy) < 8) {
      interact({ type: 'tap', clientX: event.clientX, clientY: event.clientY });
    } else {
      interact({ type: 'release', clientX: event.clientX, clientY: event.clientY });
    }
  }

  if (options.bindPointer === true && typeof stageEl.addEventListener === 'function') {
    stageEl.addEventListener('pointerdown', onPointerDown, { passive: true });
    stageEl.addEventListener('pointermove', onPointerMove, { passive: true });
    stageEl.addEventListener('pointerup', onPointerUp, { passive: true });
    stageEl.addEventListener('pointercancel', onPointerUp, { passive: true });
    listeners.push(['stage', 'pointerdown', onPointerDown]);
    listeners.push(['stage', 'pointermove', onPointerMove]);
    listeners.push(['stage', 'pointerup', onPointerUp]);
    listeners.push(['stage', 'pointercancel', onPointerUp]);
  }

  /* --- javni API -------------------------------------------------- */

  function resolveFactory(mod) {
    if (typeof mod === 'function') return mod;
    if (!mod || typeof mod !== 'object') return null;
    if (typeof mod.create === 'function') return mod.create;
    if (typeof mod.default === 'function') return mod.default;
    if (mod.default && typeof mod.default.create === 'function') return mod.default.create;
    return null;
  }

  function teardownStudy() {
    if (!study) return;
    if (typeof study.destroy === 'function') {
      try {
        study.destroy();
      } catch (error) {
        report(error);
      }
    }
    study = null;
    for (const key of Array.from(layers.keys())) host.release(key);
    const g2d = canvas.getContext('2d');
    if (g2d) g2d.clearRect(0, 0, canvas.width, canvas.height);
  }

  function loadStudy(studyMod, index = 0) {
    if (destroyed) return null;
    const factory = resolveFactory(studyMod);
    if (!factory) {
      report(new Error('loadStudy: modul ne izvozi tovarniške funkcije.'));
      return null;
    }
    teardownStudy();
    actIndex = Math.max(0, Math.round(Number(index) || 0));

    let instance = null;
    try {
      instance = factory(ctx, host);
    } catch (error) {
      report(error);
      return null;
    }
    if (!instance || typeof instance !== 'object') {
      report(new Error('loadStudy: študija ni vrnila objekta.'));
      return null;
    }
    study = instance;

    try {
      if (typeof study.init === 'function') study.init();
      if (typeof study.setLang === 'function') study.setLang(ctx.lang);
      if (typeof study.setTheme === 'function') study.setTheme(ctx.theme);
      if (typeof study.setComposition === 'function') study.setComposition(ctx.composition);
      if (typeof study.setAct === 'function') study.setAct(actIndex);
    } catch (error) {
      report(error);
    }

    elapsed = 0;
    measure(true);
    dispatch('hero:study', { act: actIndex, kind: study.constructor && study.constructor.name ? study.constructor.name : 'study' });
    sync();
    return study;
  }

  function setComposition(mode) {
    const next = mode === 'landscape' ? 'landscape' : 'portrait';
    compositionLocked = true;
    if (next === ctx.composition) return next;
    ctx.composition = next;
    stageEl.dataset.composition = next;
    if (study && typeof study.setComposition === 'function') {
      try {
        study.setComposition(next);
      } catch (error) {
        report(error);
      }
    }
    measure(true);
    dispatch('hero:composition', { composition: next });
    return next;
  }

  function setLang(lang) {
    const next = String(lang || 'sl').slice(0, 8);
    ctx.lang = next;
    stageEl.dataset.lang = next;
    stageEl.setAttribute('lang', next);
    canvas.setAttribute('aria-label', next === 'sl' ? 'Hero vizualizacija' : 'Hero visualisation');
    if (study && typeof study.setLang === 'function') {
      try {
        study.setLang(next);
      } catch (error) {
        report(error);
      }
    }
    dispatch('hero:lang', { lang: next });
    return next;
  }

  function setTheme(theme) {
    const next = theme === 'light' ? 'light' : 'dark';
    ctx.theme = next;
    stageEl.dataset.theme = next;
    if (options.mirrorTheme !== false) document.documentElement.dataset.theme = next;
    if (study && typeof study.setTheme === 'function') {
      try {
        study.setTheme(next);
      } catch (error) {
        report(error);
      }
    }
    dispatch('hero:theme', { theme: next });
    return next;
  }

  function pause() {
    manualPause = true;
    sync();
    dispatch('hero:pause', {});
  }

  function resume() {
    manualPause = false;
    inView = true;
    pageVisible = typeof document === 'undefined' || document.visibilityState !== 'hidden';
    sync();
    dispatch('hero:resume', {});
  }

  function reset() {
    elapsed = 0;
    lastTs = 0;
    if (study && typeof study.reset === 'function') {
      try {
        study.reset();
      } catch (error) {
        report(error);
      }
    }
    sync();
    dispatch('hero:reset', { act: actIndex });
  }

  function setAct(index) {
    const next = Math.max(0, Math.round(Number(index) || 0));
    const changed = next !== actIndex;
    actIndex = next;
    if (study && typeof study.setAct === 'function') {
      try {
        study.setAct(next);
      } catch (error) {
        report(error);
      }
    }
    if (changed) dispatch('hero:act', { act: next });
    return next;
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    stop();
    teardownStudy();
    if (observer) observer.disconnect();
    if (resizeObserver) resizeObserver.disconnect();
    for (const entry of listeners) {
      const [scope, type, handler, target] = entry;
      if (scope === 'document') document.removeEventListener(type, handler);
      else if (scope === 'window') window.removeEventListener(type, handler);
      else if (scope === 'stage') stageEl.removeEventListener(type, handler);
      else if (scope === 'mq' && target && target.removeEventListener) target.removeEventListener(type, handler);
    }
    listeners.length = 0;
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    delete stageEl.dataset.hero;
    dispatch('hero:destroy', {});
  }

  const api = {
    loadStudy,
    setComposition,
    setLang,
    setTheme,
    pause,
    resume,
    interact,
    reset,
    destroy,
    setAct,
    fact,
    measure: () => measure(true),
    get canvas() {
      return canvas;
    },
    get stage() {
      return stageEl;
    },
    get study() {
      return study;
    },
    get ctx() {
      return ctx;
    },
    get lastMetric() {
      return lastMetric;
    },
    get running() {
      return running;
    },
    get act() {
      return actIndex;
    },
  };

  setLang(ctx.lang);
  setTheme(ctx.theme);
  measure(true);
  loadFacts(options.factsUrl);

  return api;
}

export default createKernel;
