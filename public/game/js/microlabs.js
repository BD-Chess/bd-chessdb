export function mountMicroLab(container, labId, lang, level, opts) {
  if (!container || typeof container.appendChild !== 'function' || typeof document === 'undefined') {
    return function noop() {};
  }
  if (typeof container.__microLabUnmount === 'function') {
    try { container.__microLabUnmount(); } catch (err) { /* ignore */ }
  }
  const L = lang === 'en' ? 'en' : 'sl';
  const options = (opts && typeof opts === 'object') ? opts : {};
  const cleanups = [];
  UID_SEQ += 1;
  const uidBase = 'microlab' + UID_SEQ + '-';
  let seq = 0;
  let lastSnapshot = null;

  const ctx = {
    L: L,
    level: level || 'ss',
    labId: labId,
    t: function (sl, en) { return L === 'en' ? en : sl; },
    fmt: function (n, d) {
      const digits = d || 0;
      let v = Number(n);
      if (!Number.isFinite(v)) return '—';
      if (Math.abs(v) < 0.5 * Math.pow(10, -digits)) v = 0;
      const s = v.toFixed(digits);
      return L === 'sl' ? s.replace('.', ',') : s;
    },
    id: function (p) { seq += 1; return uidBase + (p || 'id') + seq; },
    onCleanup: function (fn) { cleanups.push(fn); },
    reduceMotion: prefersReducedMotion(),
    emitSnapshot: function (snap) {
      lastSnapshot = Object.assign({ labId: labId, lang: L, level: level || 'ss', updatedAt: new Date().toISOString() }, snap || {});
      container.__microLabSnapshot = lastSnapshot;
      if (typeof options.onSnapshot === 'function') {
        try { options.onSnapshot(lastSnapshot); } catch (err) { /* ignore */ }
      }
      try {
        container.dispatchEvent(new CustomEvent('microlab:snapshot', { detail: lastSnapshot, bubbles: true }));
      } catch (err) { /* ignore */ }
    }
  };
  while (container.firstChild) container.removeChild(container.firstChild);
  const builder = Object.prototype.hasOwnProperty.call(LABS, labId) ? LABS[labId] : null;
  const root = builder ? builder(ctx) : unknownLab(ctx, labId);
  container.appendChild(root);
  let done = false;
  function unmount() {
    if (done) return;
    done = true;
    for (let i = 0; i < cleanups.length; i++) {
      try { cleanups[i](); } catch (err) { /* ignore */ }
    }
    if (root.parentNode === container) container.removeChild(root);
    if (container.__microLabUnmount === unmount) container.__microLabUnmount = undefined;
  }
  container.__microLabUnmount = unmount;
  container.__microLabGetSnapshot = function () { return lastSnapshot; };
  return unmount;
}

/* ------------------------------------------------------------------ */
/* Shared constants & helpers (no eval, no innerHTML, CSP-safe CSSOM)  */
/* ------------------------------------------------------------------ */

const SVGNS = 'http://www.w3.org/2000/svg';
const C = {
  ink: 'var(--ink, #eff5fc)',
  muted: 'var(--muted, #b9c8d7)',
  acc: 'var(--accent, #7ae3ce)',
  accInk: 'var(--accent-ink, #062019)',
  gold: 'var(--gold, #f0c070)',
  warn: 'var(--err, var(--warn, #fb7185))',
  ok: 'var(--ok, #34d399)',
  panel: 'var(--panel, #121e2e)',
  surface: 'var(--surface, #16263a)',
  line: 'var(--line, #2e4258)'
};
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
let UID_SEQ = 0;

const LABS = {
  euler_bridges: labEuler,
  dijkstra_graph: labDijkstra,
  huffman_tree: labHuffman,
  turing_tape: labTuring,
  compiler_ir: labCompiler,
  wright_lift: labWright,
  faraday_flux: labFaraday,
  viscous_shear: labViscous,
  rotating_field: labRotating
};

function prefersReducedMotion() {
  try {
    return !!(typeof window !== 'undefined' && window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (err) {
    return false;
  }
}

function setStyle(n, obj) {
  Object.keys(obj).forEach(function (k) { n.style[k] = obj[k]; });
}

function applyAttrs(n, attrs) {
  if (!attrs) return;
  Object.keys(attrs).forEach(function (k) {
    const v = attrs[k];
    if (v === undefined || v === null || v === false) return;
    if (k === 'style') setStyle(n, v);
    else if (k === 'text') n.textContent = String(v);
    else n.setAttribute(k, v === true ? '' : String(v));
  });
}

function appendKids(n, kids) {
  if (kids === undefined || kids === null) return;
  const arr = Array.isArray(kids) ? kids : [kids];
  arr.forEach(function (c) {
    if (c === undefined || c === null || c === false) return;
    n.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  });
}

function el(tag, attrs, kids) {
  const n = document.createElement(tag);
  applyAttrs(n, attrs);
  appendKids(n, kids);
  return n;
}

function sv(tag, attrs, kids) {
  const n = document.createElementNS(SVGNS, tag);
  applyAttrs(n, attrs);
  appendKids(n, kids);
  return n;
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function r1(n) { return Math.round(n * 10) / 10; }

function shell(ctx, title, instr) {
  const hid = ctx.id('title');
  const root = el('section', {
    'aria-labelledby': hid,
    'data-microlab': ctx.labId || '',
    style: {
      width: '100%', maxWidth: '100%', overflowX: 'hidden', boxSizing: 'border-box', minWidth: '0',
      background: C.panel, color: C.ink, border: '1px solid ' + C.line, borderRadius: '12px',
      padding: '14px', fontFamily: 'inherit', lineHeight: '1.48'
    }
  });
  root.appendChild(el('h3', { id: hid, text: title, style: { margin: '0 0 4px', fontSize: '1.14rem', color: C.ink, overflowWrap: 'anywhere' } }));
  root.appendChild(el('p', { text: instr, style: { margin: '0 0 10px', color: C.muted, fontSize: '0.95rem', overflowWrap: 'anywhere' } }));
  const status = el('p', {
    role: 'status', 'aria-live': 'polite',
    style: {
      margin: '10px 0 0', padding: '8px 10px', borderRadius: '8px', background: C.surface,
      borderLeft: '3px solid ' + C.acc, fontWeight: '600', minHeight: '1.5em', color: C.ink,
      fontSize: '0.93rem', overflowWrap: 'anywhere'
    }
  });
  return { root: root, status: status, say: function (msg) { status.textContent = msg; } };
}

function row(kids) {
  return el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', margin: '8px 0', maxWidth: '100%' } }, kids);
}

function para(style) {
  return el('p', { style: Object.assign({ margin: '6px 0 0', overflowWrap: 'anywhere', color: C.ink, fontSize: '0.94rem' }, style || {}) });
}

function subhead(text) {
  return el('h4', { text: text, style: { margin: '14px 0 6px', fontSize: '1rem', color: C.ink } });
}

function metricsGrid(items) {
  const g = el('div', {
    style: {
      display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 135px), 1fr))',
      gap: '8px', margin: '10px 0'
    }
  });
  const cells = {};
  items.forEach(function (it) {
    const val = el('strong', { text: it.value || '—', style: { display: 'block', fontFamily: MONO, fontSize: '1rem', color: C.ink, fontVariantNumeric: 'tabular-nums' } });
    const box = el('div', {
      style: {
        padding: '8px 10px', borderRadius: '8px', background: C.surface,
        border: '1px solid ' + C.line, minWidth: '0'
      }
    }, [
      el('span', { text: it.label, style: { display: 'block', fontSize: '0.78rem', color: C.muted, marginBottom: '2px' } }),
      val
    ]);
    g.appendChild(box);
    cells[it.key] = { box: box, val: val };
  });
  return { grid: g, cells: cells };
}

function btn(label, onClick) {
  const b = el('button', {
    type: 'button', text: label,
    style: {
      minHeight: '44px', minWidth: '44px', padding: '8px 14px', border: '2px solid ' + C.acc,
      borderRadius: '8px', background: C.surface, color: C.ink, font: 'inherit', fontWeight: '600',
      fontSize: '0.92rem', cursor: 'pointer', touchAction: 'manipulation', maxWidth: '100%',
      whiteSpace: 'normal', boxSizing: 'border-box', textAlign: 'center', lineHeight: '1.2'
    }
  });
  b.addEventListener('click', onClick);
  return b;
}

function setPressed(b, on) {
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  b.style.background = on ? C.acc : C.surface;
  b.style.color = on ? C.accInk : C.ink;
  b.style.borderColor = C.acc;
}

function slider(ctx, o) {
  const id = ctx.id('rng');
  const out = el('output', { for: id, style: { fontWeight: '700', fontFamily: MONO, color: C.acc } });
  const lab = el('label', { for: id, style: { display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', fontWeight: '600', fontSize: '0.92rem', overflowWrap: 'anywhere', marginBottom: '2px' } }, [el('span', { text: o.label }), out]);
  const input = el('input', {
    type: 'range', id: id, min: o.min, max: o.max, step: o.step,
    style: { width: '100%', maxWidth: '100%', minHeight: '44px', margin: '0', boxSizing: 'border-box', accentColor: C.acc, cursor: 'pointer', touchAction: 'pan-y' }
  });
  function show(v) {
    input.value = String(v);
    const txt = o.format(Number(input.value));
    out.textContent = txt;
    input.setAttribute('aria-valuetext', txt);
  }
  input.addEventListener('input', function () {
    show(input.value);
    o.onInput(Number(input.value));
  });
  show(o.value);
  return { wrap: el('div', { style: { margin: '8px 0', width: '100%', minWidth: '0' } }, [lab, input]), input: input, show: show };
}

function svgBox(ctx, w, h, label, interactive) {
  return sv('svg', {
    viewBox: '0 0 ' + w + ' ' + h,
    role: interactive ? 'group' : 'img',
    'aria-label': label,
    preserveAspectRatio: 'xMidYMid meet',
    style: {
      width: '100%', maxWidth: '100%', height: 'auto', display: 'block', background: C.panel,
      border: '1px solid ' + C.line, borderRadius: '8px', boxSizing: 'border-box', touchAction: 'manipulation'
    }
  });
}

function svgButton(node, label, fn) {
  node.setAttribute('tabindex', '0');
  node.setAttribute('role', 'button');
  node.setAttribute('aria-label', label);
  node.style.cursor = 'pointer';
  node.addEventListener('click', fn);
  node.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      fn();
    }
  });
  node.addEventListener('focus', function () { node.style.outline = '3px solid ' + C.acc; node.style.outlineOffset = '2px'; });
  node.addEventListener('blur', function () { node.style.outline = ''; });
  return node;
}

function stext(x, y, str, o) {
  const opt = o || {};
  return sv('text', {
    x: x, y: y, 'text-anchor': opt.anchor || 'middle', 'dominant-baseline': 'central',
    style: {
      fill: opt.fill || C.ink, fontSize: (opt.size || 13) + 'px', fontWeight: String(opt.weight || 400),
      pointerEvents: 'none', fontFamily: opt.mono ? MONO : 'inherit'
    }
  }, str);
}

function makeArrow(color, width, headSize) {
  const line = sv('line', { style: { stroke: color, strokeWidth: String(width), strokeLinecap: 'round' } });
  const head = sv('polygon', { style: { fill: color } });
  const g = sv('g', { 'aria-hidden': 'true' }, [line, head]);
  return { g: g, line: line, head: head, hs: headSize };
}

function setArrow(a, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) { a.g.style.display = 'none'; return; }
  a.g.style.display = '';
  const hs = Math.min(a.hs, len);
  const ux = dx / len;
  const uy = dy / len;
  const bx = x2 - ux * hs;
  const by = y2 - uy * hs;
  const k = hs * 0.55;
  a.line.setAttribute('x1', r1(x1));
  a.line.setAttribute('y1', r1(y1));
  a.line.setAttribute('x2', r1(bx));
  a.line.setAttribute('y2', r1(by));
  a.head.setAttribute('points',
    r1(x2) + ',' + r1(y2) + ' ' + r1(bx - uy * k) + ',' + r1(by + ux * k) + ' ' + r1(bx + uy * k) + ',' + r1(by - ux * k));
}

function colorArrow(a, color, width) {
  a.line.style.stroke = color;
  a.line.style.strokeWidth = String(width);
  a.head.style.fill = color;
}

function makeLoop(ctx, fn) {
  const hasRaf = typeof requestAnimationFrame === 'function';
  const raf = hasRaf ? requestAnimationFrame : function (cb) { return setTimeout(function () { cb(Date.now()); }, 16); };
  const caf = hasRaf ? cancelAnimationFrame : clearTimeout;
  let id = null;
  let last = null;
  let running = false;
  function frame(now) {
    if (!running) return;
    const dt = last === null ? 0 : Math.min(0.08, Math.max(0, (now - last) / 1000));
    last = now;
    fn(dt);
    if (running) id = raf(frame);
  }
  const api = {
    start: function () { if (running) return; running = true; last = null; id = raf(frame); },
    stop: function () { running = false; if (id !== null) caf(id); id = null; },
    isRunning: function () { return running; }
  };
  ctx.onCleanup(api.stop);
  return api;
}

function makeBar(label) {
  const fill = el('div', { style: { height: '100%', width: '0%', background: C.acc, transition: 'width 120ms ease' } });
  const track = el('div', { 'aria-hidden': 'true', style: { height: '14px', width: '100%', border: '1px solid ' + C.line, borderRadius: '4px', overflow: 'hidden', boxSizing: 'border-box', background: C.surface } }, [fill]);
  const txt = el('span', { style: { fontWeight: '700', fontFamily: MONO } });
  const wrap = el('div', { style: { margin: '6px 0', width: '100%', minWidth: '0' } }, [
    el('div', { style: { overflowWrap: 'anywhere', fontSize: '0.92rem' } }, [label + ': ', txt]),
    track
  ]);
  return {
    wrap: wrap,
    set: function (frac, text, color) {
      fill.style.width = (clamp(frac, 0, 1) * 100).toFixed(1) + '%';
      fill.style.background = color || C.acc;
      txt.textContent = text;
    }
  };
}

function makeTrialLog(ctx) {
  const list = el('ul', {
    style: {
      margin: '6px 0 0', paddingLeft: '18px', fontSize: '0.86rem', fontFamily: MONO,
      color: C.muted, display: 'grid', gap: '3px'
    }
  });
  const wrap = el('div', { style: { marginTop: '8px' }, hidden: true }, [
    el('p', { text: ctx.t('Zabeležene meritve (prenesejo se v R5 Seed Card):', 'Logged measurements (included in R5 Seed Card):'), style: { margin: '0 0 4px', fontSize: '0.84rem', fontWeight: '700', color: C.ink } }),
    list
  ]);
  const entries = [];
  return {
    wrap: wrap,
    entries: entries,
    add: function (txt) {
      entries.push(txt);
      if (entries.length > 5) entries.shift();
      while (list.firstChild) list.removeChild(list.firstChild);
      entries.forEach(function (item) { list.appendChild(el('li', { text: item })); });
      wrap.hidden = false;
    }
  };
}

function unknownLab(ctx, labId) {
  const s = shell(ctx, ctx.t('Neznan laboratorij', 'Unknown lab'),
    ctx.t('Laboratorij »' + String(labId) + '« ne obstaja.', 'Lab "' + String(labId) + '" does not exist.'));
  return s.root;
}

/* ------------------------------------------------------------------ */
/* 1. euler_bridges                                                    */
/* ------------------------------------------------------------------ */

function labEuler(ctx) {
  const t = ctx.t;
  const s = shell(ctx,
    t('Königsberški mostovi', 'The Bridges of Königsberg'),
    t('Klikni začetno obrežje, nato zaporedoma klikaj mostove — ali lahko vse prečkaš natanko enkrat? Preizkusi tudi dodajanje 8. mostu!',
      'Click a starting bank, then click bridges one by one — can you cross all of them exactly once? You can also test adding an 8th bridge!'));
  const lands = {
    A: { sub: t('Sever', 'North'), x: 10, y: 8, w: 300, h: 44, cx: 160, cy: 30, bx: 285, by: 30 },
    B: { sub: t('Otok Kneiphof', 'Kneiphof Island'), ellipse: true, cx: 150, cy: 120, bx: 100, by: 120 },
    C: { sub: t('Jug', 'South'), x: 10, y: 188, w: 300, h: 44, cx: 160, cy: 210, bx: 285, by: 210 },
    D: { sub: t('Vzhod', 'East'), x: 340, y: 8, w: 72, h: 224, cx: 376, cy: 120, bx: 376, by: 168 }
  };
  const KEYS = ['A', 'B', 'C', 'D'];
  const BASE_BRIDGES = [
    { id: 1, a: 'A', b: 'B', x1: 115, y1: 52, x2: 115, y2: 97, lx: 131, ly: 75 },
    { id: 2, a: 'A', b: 'B', x1: 185, y1: 52, x2: 185, y2: 97, lx: 201, ly: 75 },
    { id: 3, a: 'B', b: 'C', x1: 115, y1: 143, x2: 115, y2: 188, lx: 131, ly: 165 },
    { id: 4, a: 'B', b: 'C', x1: 185, y1: 143, x2: 185, y2: 188, lx: 201, ly: 165 },
    { id: 5, a: 'A', b: 'D', x1: 310, y1: 30, x2: 340, y2: 30, lx: 325, ly: 64 },
    { id: 6, a: 'B', b: 'D', x1: 220, y1: 120, x2: 340, y2: 120, lx: 280, ly: 106 },
    { id: 7, a: 'C', b: 'D', x1: 310, y1: 210, x2: 340, y2: 210, lx: 325, ly: 176 },
    { id: 8, a: 'A', b: 'C', x1: 42, y1: 52, x2: 42, y2: 188, lx: 60, ly: 120, extra: true }
  ];
  const landName = function (k) { return k + ' · ' + lands[k].sub; };

  let cur = null;
  const crossed = new Set();
  let route = [];
  let attempts = 0;
  let extraBridge = false;
  let showDeg = ctx.level !== 'os';

  function activeBridges() {
    return BASE_BRIDGES.filter(function (b) { return !b.extra || extraBridge; });
  }
  function getDegrees() {
    const d = { A: 0, B: 0, C: 0, D: 0 };
    activeBridges().forEach(function (b) { d[b.a] += 1; d[b.b] += 1; });
    return d;
  }

  const svg = svgBox(ctx, 420, 240, t('Zemljevid: reka, štiri obrežja in mostovi', 'Map: river, four land masses and bridges'), true);
  svg.appendChild(sv('rect', { x: 0, y: 0, width: 420, height: 240, style: { fill: C.acc, fillOpacity: '0.14' } }));

  const landArt = {};
  KEYS.forEach(function (k) {
    const d = lands[k];
    const shape = d.ellipse
      ? sv('ellipse', { cx: d.cx, cy: d.cy, rx: 70, ry: 26 })
      : sv('rect', { x: d.x, y: d.y, width: d.w, height: d.h, rx: 6 });
    setStyle(shape, { fill: C.panel, stroke: C.ink, strokeWidth: '2' });
    const g = sv('g', {}, [shape, stext(d.cx, d.cy - 7, k, { size: 18, weight: 700 }), stext(d.cx, d.cy + 11, d.sub, { size: 11 })]);
    svgButton(g, landName(k), function () { clickLand(k); });
    svg.appendChild(g);
    landArt[k] = { g: g, shape: shape };
  });

  BASE_BRIDGES.forEach(function (b) {
    const hit = sv('line', { x1: b.x1, y1: b.y1, x2: b.x2, y2: b.y2, style: { stroke: 'transparent', strokeWidth: '28', pointerEvents: 'stroke' } });
    const vis = sv('line', { x1: b.x1, y1: b.y1, x2: b.x2, y2: b.y2, style: { stroke: C.ink, strokeWidth: '7', strokeLinecap: 'round' } });
    const num = stext(b.lx, b.ly, String(b.id), { size: 12, weight: 700 });
    const g = sv('g', {}, [hit, vis, num]);
    svgButton(g, '', function () { clickBridge(b); });
    svg.appendChild(g);
    b.art = { g: g, vis: vis, num: num };
  });

  const badges = {};
  KEYS.forEach(function (k) {
    const d = lands[k];
    const txt = stext(d.bx, d.by, '0', { size: 13, weight: 700, fill: C.accInk });
    const circ = sv('circle', { cx: d.bx, cy: d.by, r: 12, style: { fill: C.gold, stroke: C.panel, strokeWidth: '2' } });
    const g = sv('g', { 'aria-hidden': 'true' }, [circ, txt]);
    svg.appendChild(g);
    badges[k] = { g: g, txt: txt, circ: circ };
  });

  const m = metricsGrid([
    { key: 'crossed', label: t('Prečkano', 'Crossed'), value: '0/7' },
    { key: 'odd', label: t('Liha obrežja', 'Odd banks'), value: '4' },
    { key: 'attempts', label: t('Poskusi', 'Attempts'), value: '0' }
  ]);
  const routeP = para();
  const degP = para({ color: C.muted });
  const resetBtn = btn(t('Ponastavi', 'Reset'), reset);
  const degBtn = btn(t('Število mostov/obrežje', 'Bridges per bank'), function () {
    showDeg = !showDeg;
    render();
  });
  const extraBtn = btn(t('+ 8. most (A–C)', '+ 8th bridge (A–C)'), function () {
    extraBridge = !extraBridge;
    reset();
    s.say(extraBridge
      ? t('Dodan 8. most med A in C: število lihih obrežij pade s 4 na 2! Zdaj poskusi začeti na B ali D.',
        'Added 8th bridge between A and C: odd banks drop from 4 to 2! Now try starting at B or D.')
      : t('Nazaj na zgodovinski Königsberg (7 mostov, 4 liha obrežja).',
        'Back to historical Königsberg (7 bridges, 4 odd banks).'));
  });

  function clickLand(k) {
    if (cur === null) {
      cur = k;
      route = [k];
      attempts += 1;
      s.say(t('Začetek: ' + landName(k) + '. Zdaj klikni most, ki se dotika tega obrežja.',
        'Start: ' + landName(k) + '. Now click a bridge touching this bank.'));
    } else if (k === cur) {
      s.say(t('Tukaj si. Za premik klikni most.', 'You are here. Click a bridge to move.'));
    } else {
      s.say(t('Na obrežje ' + k + ' prideš le čez most — klikni most.', 'You can reach bank ' + k + ' only over a bridge — click one.'));
    }
    render();
  }

  function clickBridge(b) {
    if (b.extra && !extraBridge) return;
    const total = activeBridges().length;
    if (cur === null) {
      s.say(t('Najprej klikni začetno obrežje.', 'First click a starting bank.'));
    } else if (crossed.has(b.id)) {
      s.say(t('Most ' + b.id + ' je že prečkan — vsak most le enkrat!', 'Bridge ' + b.id + ' is already crossed — each bridge only once!'));
    } else if (b.a !== cur && b.b !== cur) {
      s.say(t('Most ' + b.id + ' se ne dotika obrežja ' + cur + '.', 'Bridge ' + b.id + ' does not touch bank ' + cur + '.'));
    } else {
      const next = b.a === cur ? b.b : b.a;
      crossed.add(b.id);
      cur = next;
      route.push('(' + b.id + ') ' + next);
      if (crossed.size === total) {
        s.say(t('✓ Uspelo! Vseh ' + total + ' mostov prečkanih natanko enkrat! Poglej začetno in končno obrežje.',
          '✓ Success! All ' + total + ' bridges crossed exactly once! Notice your start and end banks.'));
      } else {
        const left = activeBridges().filter(function (x) { return !crossed.has(x.id) && (x.a === cur || x.b === cur); });
        if (left.length === 0) {
          s.say(t('Z obrežja ' + cur + ' ne vodi noben neprečkan most več — konec pri ' + crossed.size + '/' + total + '. Primerjaj število mostov na vsakem obrežju!',
            'No uncrossed bridge leaves bank ' + cur + ' — stuck at ' + crossed.size + '/' + total + '. Compare the bridge counts on each bank!'));
        } else {
          s.say(t('Most ' + b.id + ' prečkan, zdaj si na ' + landName(cur) + '.', 'Bridge ' + b.id + ' crossed, you are now on ' + landName(cur) + '.'));
        }
      }
    }
    render();
  }

  function reset() {
    cur = null;
    crossed.clear();
    route = [];
    s.say(t('Ponastavljeno. Izberi začetno obrežje.', 'Reset. Choose a starting bank.'));
    render();
  }

  function render() {
    const deg = getDegrees();
    const oddCount = KEYS.filter(function (k) { return deg[k] % 2 === 1; }).length;
    const total = activeBridges().length;
    KEYS.forEach(function (k) {
      const here = cur === k;
      landArt[k].shape.style.stroke = here ? C.acc : C.ink;
      landArt[k].shape.style.strokeWidth = here ? '5' : '2';
      landArt[k].g.setAttribute('aria-label', landName(k) + (here ? t(' – tukaj si', ' – you are here') : ''));
      badges[k].g.style.display = showDeg ? '' : 'none';
      badges[k].txt.textContent = String(deg[k]);
      badges[k].circ.style.fill = deg[k] % 2 === 1 ? C.gold : C.acc;
    });
    BASE_BRIDGES.forEach(function (b) {
      const visible = !b.extra || extraBridge;
      b.art.g.style.display = visible ? '' : 'none';
      if (!visible) return;
      const done = crossed.has(b.id);
      b.art.vis.style.stroke = done ? C.acc : (b.extra ? C.gold : C.ink);
      b.art.vis.style.strokeWidth = done ? '10' : '7';
      b.art.vis.style.strokeDasharray = done ? 'none' : '5 4';
      b.art.num.textContent = done ? '✓' + b.id : String(b.id);
      b.art.g.setAttribute('aria-label',
        t('Most ' + b.id + ': ' + b.a + '–' + b.b, 'Bridge ' + b.id + ': ' + b.a + '–' + b.b) + (done ? t(' (prečkan)', ' (crossed)') : ''));
    });
    setPressed(degBtn, showDeg);
    setPressed(extraBtn, extraBridge);
    m.cells.crossed.val.textContent = crossed.size + '/' + total;
    m.cells.odd.val.textContent = showDeg ? String(oddCount) : '?';
    m.cells.attempts.val.textContent = String(attempts);
    routeP.textContent = route.length ? t('Pot: ', 'Route: ') + route.join(' → ') : t('Pot: še ni začeta', 'Route: not started');
    degP.textContent = showDeg
      ? t('Mostovi na obrežje: ', 'Bridges per bank: ') + KEYS.map(function (k) { return k + '=' + deg[k] + (deg[k] % 2 ? t(' (liho)', ' (odd)') : t(' (sodo)', ' (even)')); }).join(', ')
      : '';
    ctx.emitSnapshot({
      summary: t('Königsberg (' + total + ' mostov): prečkano ' + crossed.size + '/' + total + ', lihih obrežij = ' + oddCount,
        'Königsberg (' + total + ' bridges): crossed ' + crossed.size + '/' + total + ', odd banks = ' + oddCount),
      params: { bridges: total, extra_bridge_AC: extraBridge, crossed: crossed.size, odd_banks: oddCount, attempts: attempts, route: route.join('->') || 'none' }
    });
  }

  s.root.append(svg, m.grid, routeP, row([resetBtn, degBtn, extraBtn]), degP, s.status);
  render();
  return s.root;
}

/* ------------------------------------------------------------------ */
/* 2. dijkstra_graph                                                   */
/* ------------------------------------------------------------------ */

function shortestPath(nodes, edges, src, dst) {
  const dist = {};
  const prev = {};
  const done = {};
  const trace = [];
  nodes.forEach(function (n) { dist[n] = Infinity; });
  dist[src] = 0;
  for (;;) {
    let u = null;
    nodes.forEach(function (n) {
      if (!done[n] && dist[n] < Infinity && (u === null || dist[n] < dist[u])) u = n;
    });
    if (u === null) break;
    done[u] = true;
    const updates = [];
    edges.forEach(function (e) {
      if (e[0] === u && dist[u] + e[2] < dist[e[1]]) {
        dist[e[1]] = dist[u] + e[2];
        prev[e[1]] = u;
        updates.push(e[1] + '=' + dist[e[1]]);
      }
    });
    trace.push({ settled: u, d: dist[u], distSnapshot: Object.assign({}, dist), updates: updates });
  }
  const path = [];
  let n = dst;
  while (n !== undefined) { path.unshift(n); n = prev[n]; }
  return { dist: dist[dst], path: path, trace: trace };
}

function labDijkstra(ctx) {
  const t = ctx.t;
  const s = shell(ctx,
    t('Najcenejša pot od S do T', 'Cheapest route from S to T'),
    t('Klikaj mesta po enosmernih cestah od S do T in poišči najcenejšo pot — ali pa po korakih opazuj, kako se zaklepajo najmanjše razdalje.',
      'Click cities along the one-way roads from S to T to find the cheapest route — or step through how tentative distances get locked one by one.'));
  const P = { S: [40, 120], A: [150, 45], B: [150, 195], C: [290, 45], D: [290, 195], T: [382, 120] };
  const NODES = ['S', 'A', 'B', 'C', 'D', 'T'];
  const E = [['S', 'A', 2], ['S', 'B', 5], ['A', 'B', 1], ['A', 'C', 7], ['B', 'D', 2], ['C', 'T', 1], ['D', 'T', 3], ['B', 'C', 3]];
  const R = 23;
  const w = function (u, v) {
    for (let i = 0; i < E.length; i++) if (E[i][0] === u && E[i][1] === v) return E[i][2];
    return null;
  };
  const cost = function (p) { let c = 0; for (let i = 1; i < p.length; i++) c += w(p[i - 1], p[i]); return c; };
  const best = shortestPath(NODES, E, 'S', 'T');
  const NAIVE = ['S', 'A', 'C', 'T'];
  const naiveCost = cost(NAIVE);
  const bestEdges = new Set();
  for (let i = 1; i < best.path.length; i++) bestEdges.add(best.path[i - 1] + '>' + best.path[i]);

  let path = ['S'];
  let showOpt = false;
  let stepIdx = 0;

  const svg = svgBox(ctx, 420, 240, t('Utežen usmerjen graf šestih mest', 'Weighted directed graph of six cities'), true);
  const edgeArt = {};
  E.forEach(function (e) {
    const p1 = P[e[0]];
    const p2 = P[e[1]];
    const dx = p2[0] - p1[0];
    const dy = p2[1] - p1[1];
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const a = makeArrow(C.ink, 2.5, 12);
    setArrow(a, p1[0] + ux * (R + 2), p1[1] + uy * (R + 2), p2[0] - ux * (R + 4), p2[1] - uy * (R + 4));
    svg.appendChild(a.g);
    const mx = (p1[0] + p2[0]) / 2;
    const my = (p1[1] + p2[1]) / 2;
    svg.appendChild(sv('rect', { x: mx - 13, y: my - 10, width: 26, height: 20, rx: 4, 'aria-hidden': 'true', style: { fill: C.panel, stroke: C.line, strokeWidth: '1' } }));
    const lbl = stext(mx, my, String(e[2]), { size: 13, weight: 700, mono: true });
    lbl.setAttribute('aria-hidden', 'true');
    svg.appendChild(lbl);
    edgeArt[e[0] + '>' + e[1]] = a;
  });
  const nodeArt = {};
  NODES.forEach(function (k) {
    const circle = sv('circle', { cx: P[k][0], cy: P[k][1], r: R, style: { fill: C.panel, stroke: C.ink, strokeWidth: '2.5' } });
    const label = stext(P[k][0], P[k][1], k, { size: 18, weight: 700 });
    const distTag = stext(P[k][0], P[k][1] + 34, '', { size: 11, weight: 700, fill: C.gold, mono: true });
    const g = sv('g', {}, [circle, label, distTag]);
    svgButton(g, k, function () { clickNode(k); });
    svg.appendChild(g);
    nodeArt[k] = { g: g, circle: circle, label: label, distTag: distTag };
  });

  const m = metricsGrid([
    { key: 'cost', label: t('Cena tvoje poti', 'Your route cost'), value: '0' },
    { key: 'naive', label: t('Naivna (S→A→C→T)', 'Naive (S→A→C→T)'), value: String(naiveCost) },
    { key: 'settled', label: t('Zaklenjena mesta', 'Locked cities'), value: '0/6' }
  ]);
  const pathP = para({ fontWeight: '700' });
  const stepP = para({ fontFamily: MONO, fontSize: '0.88rem', color: C.muted });
  const undoBtn = btn(t('Razveljavi korak', 'Undo step'), function () {
    if (path.length > 1) path.pop();
    s.say(t('Zadnji korak razveljavljen.', 'Last step undone.'));
    render();
  });
  const stepBtn = btn(t('Korak tabele razdalj', 'Step distance table'), function () {
    if (stepIdx < best.trace.length) {
      const tr = best.trace[stepIdx];
      stepIdx += 1;
      s.say(t('Korak ' + stepIdx + ': zaklenjeno mesto ' + tr.settled + ' (razdalja ' + tr.d + ')' + (tr.updates.length ? ', posodobljeni sosedi: ' + tr.updates.join(', ') : '.'),
        'Step ' + stepIdx + ': locked city ' + tr.settled + ' (distance ' + tr.d + ')' + (tr.updates.length ? ', updated neighbours: ' + tr.updates.join(', ') : '.')));
    } else {
      stepIdx = 0;
      s.say(t('Tabela razdalj ponastavljena.', 'Distance table reset.'));
    }
    render();
  });
  const resetBtn = btn(t('Ponastavi', 'Reset'), function () {
    path = ['S'];
    showOpt = false;
    stepIdx = 0;
    s.say(t('Ponastavljeno. Začni v S.', 'Reset. Start at S.'));
    render();
  });
  const optBtn = btn(t('Primerjaj z optimumom', 'Compare with optimum'), function () {
    showOpt = !showOpt;
    render();
  });

  function clickNode(k) {
    const last = path[path.length - 1];
    if (k === last && path.length > 1) {
      path.pop();
      s.say(t('Korak razveljavljen.', 'Step undone.'));
    } else if (last === 'T') {
      s.say(t('Pot je že v cilju. Ponastavi ali razveljavi korak.', 'The route already reached T. Reset or undo a step.'));
    } else if (path.indexOf(k) !== -1) {
      s.say(t(k + ' je že na tvoji poti.', k + ' is already on your route.'));
    } else if (w(last, k) === null) {
      s.say(t('Ni enosmerne ceste ' + last + ' → ' + k + '.', 'There is no one-way road ' + last + ' → ' + k + '.'));
    } else {
      path.push(k);
      const c = cost(path);
      if (k === 'T') {
        if (c === best.dist) {
          s.say(t('✓ Odlično! Cena ' + c + ' je najnižja možna — za ' + (naiveCost - c) + ' ceneje od naivne poti (' + naiveCost + ').',
            '✓ Excellent! Cost ' + c + ' is the lowest possible — ' + (naiveCost - c) + ' cheaper than the naive route (' + naiveCost + ').'));
        } else if (c < naiveCost) {
          s.say(t('Cena ' + c + ': boljše od naivne poti (' + naiveCost + '), a obstaja še cenejša pot.',
            'Cost ' + c + ': better than the naive route (' + naiveCost + '), but an even cheaper route exists.'));
        } else {
          s.say(t('Cena ' + c + ': ni ceneje od naivne poti (' + naiveCost + '). Poskusi znova!',
            'Cost ' + c + ': not cheaper than the naive route (' + naiveCost + '). Try again!'));
        }
      } else {
        s.say(t('Na ' + k + ': skupna cena ' + c + '.', 'At ' + k + ': total cost ' + c + '.'));
      }
    }
    render();
  }

  function render() {
    const inPath = new Set();
    for (let i = 1; i < path.length; i++) inPath.add(path[i - 1] + '>' + path[i]);
    const settledSet = new Set();
    for (let i = 0; i < stepIdx; i++) settledSet.add(best.trace[i].settled);
    const snapDist = stepIdx > 0 ? best.trace[stepIdx - 1].distSnapshot : null;

    Object.keys(edgeArt).forEach(function (key) {
      const a = edgeArt[key];
      if (inPath.has(key)) { colorArrow(a, C.acc, 5); a.line.style.strokeDasharray = 'none'; }
      else if (showOpt && bestEdges.has(key)) { colorArrow(a, C.gold, 4); a.line.style.strokeDasharray = '8 5'; }
      else { colorArrow(a, C.ink, 2.5); a.line.style.strokeDasharray = 'none'; }
    });
    const last = path[path.length - 1];
    NODES.forEach(function (k) {
      const on = path.indexOf(k) !== -1;
      const settled = settledSet.has(k);
      nodeArt[k].circle.style.fill = on ? C.acc : (settled ? C.gold : C.panel);
      nodeArt[k].label.style.fill = (on || settled) ? C.accInk : C.ink;
      nodeArt[k].circle.style.strokeWidth = k === last ? '5' : '2.5';
      nodeArt[k].distTag.textContent = snapDist ? (snapDist[k] === Infinity ? '∞' : 'd=' + snapDist[k]) : '';
      nodeArt[k].g.setAttribute('aria-label', t('Mesto ', 'City ') + k + (on ? t(' (na poti)', ' (on route)') : ''));
    });
    const curCost = cost(path);
    m.cells.cost.val.textContent = String(curCost);
    m.cells.settled.val.textContent = stepIdx + '/' + NODES.length;
    pathP.textContent = t('Tvoja pot: ', 'Your route: ') + path.join(' → ') + ' · ' + t('cena: ', 'cost: ') + curCost +
      (showOpt ? ' | ' + t('optimum: ', 'optimum: ') + best.path.join(' → ') + ' = ' + best.dist : '');
    stepP.textContent = snapDist
      ? t('Začasne razdalje: ', 'Tentative distances: ') + NODES.map(function (k) { return k + '=' + (snapDist[k] === Infinity ? '∞' : snapDist[k]) + (settledSet.has(k) ? '🔒' : ''); }).join(' · ')
      : t('Uporabi »Korak tabele razdalj«, da vidiš, katero mesto je varno zakleniti naslednje.', 'Use "Step distance table" to observe which city can be locked safely next.');
    setPressed(optBtn, showOpt);
    ctx.emitSnapshot({
      summary: t('Graf S→T: pot ' + path.join('→') + ' (cena ' + curCost + ', naivna ' + naiveCost + ')',
        'Graph S→T: route ' + path.join('→') + ' (cost ' + curCost + ', naive ' + naiveCost + ')'),
      params: { route: path.join('->'), cost: curCost, naive_cost: naiveCost, settled_steps: stepIdx }
    });
  }

  s.root.append(svg, m.grid, pathP, stepP, row([undoBtn, stepBtn, resetBtn, optBtn]), s.status);
  render();
  return s.root;
}

/* ------------------------------------------------------------------ */
/* 3. huffman_tree                                                     */
/* ------------------------------------------------------------------ */

function labHuffman(ctx) {
  const t = ctx.t;
  const fmt = ctx.fmt;
  const pct = function (n, d) { return fmt(n, d) + (ctx.L === 'sl' ? ' %' : '%'); };
  const s = shell(ctx,
    t('Brezpredponska koda in drevo bitov', 'Prefix-free code & bit tree'),
    t('Vsakemu znaku vpiši dvojiško kodo (0/1). Opazuj drevo kod, Kraftovo vsoto Σ 2^(−lᵢ) in povprečno dolžino proti entropiji.',
      'Assign a binary codeword (0/1) to each symbol. Watch the code tree, Kraft sum Σ 2^(−lᵢ), and average length against entropy.'));
  const SYM = [['E', 0.45], ['T', 0.25], ['A', 0.15], ['O', 0.10], ['Z', 0.05]];
  const FIXED = { E: '000', T: '001', A: '010', O: '011', Z: '100' };
  const H = SYM.reduce(function (acc, sp) { return acc - sp[1] * Math.log2(sp[1]); }, 0);

  const cellStyle = { padding: '6px', borderBottom: '1px solid ' + C.line, textAlign: 'left', verticalAlign: 'middle' };
  const thead = el('thead', {}, el('tr', {}, [
    el('th', { scope: 'col', text: t('Znak', 'Symbol'), style: cellStyle }),
    el('th', { scope: 'col', text: t('Verjetnost', 'Probability'), style: cellStyle }),
    el('th', { scope: 'col', text: t('Koda (0/1)', 'Code (0/1)'), style: cellStyle }),
    el('th', { scope: 'col', text: t('Bitov', 'Bits'), style: cellStyle })
  ]));
  const tbody = el('tbody');
  const inputs = {};
  const lenCells = {};
  SYM.forEach(function (sp) {
    const sym = sp[0];
    const inp = el('input', {
      type: 'text', inputmode: 'numeric', autocomplete: 'off', spellcheck: 'false', maxlength: '8',
      pattern: '[01]*', 'aria-label': t('Koda za znak ', 'Code for symbol ') + sym,
      style: {
        minHeight: '44px', width: '100%', maxWidth: '9em', boxSizing: 'border-box', fontFamily: MONO,
        fontSize: '1rem', padding: '6px 8px', border: '2px solid ' + C.line, borderRadius: '6px',
        background: C.surface, color: C.ink
      }
    });
    inp.value = FIXED[sym];
    inp.addEventListener('input', evaluate);
    inputs[sym] = inp;
    lenCells[sym] = el('td', { style: Object.assign({}, cellStyle, { fontFamily: MONO }) });
    tbody.appendChild(el('tr', {}, [
      el('th', { scope: 'row', text: sym, style: Object.assign({}, cellStyle, { fontFamily: MONO, fontSize: '1.1rem' }) }),
      el('td', { text: pct(sp[1] * 100, 0), style: cellStyle }),
      el('td', { style: cellStyle }, inp),
      lenCells[sym]
    ]));
  });
  const table = el('table', { style: { borderCollapse: 'collapse', width: '100%', minWidth: '0' } }, [thead, tbody]);
  const tableWrap = el('div', { style: { width: '100%', maxWidth: '100%', overflowX: 'auto' } }, table);

  const treeSvg = svgBox(ctx, 420, 175, t('Dvojiško drevo tvojih kod', 'Binary tree of your codewords'), false);

  const wordId = ctx.id('word');
  const wordInput = el('input', {
    id: wordId, type: 'text', value: 'ETAE', maxlength: '16', autocomplete: 'off', spellcheck: 'false',
    style: { minHeight: '44px', maxWidth: '12rem', fontFamily: MONO, textTransform: 'uppercase', padding: '6px 10px', background: C.surface, color: C.ink, border: '1px solid ' + C.line, borderRadius: '6px' }
  });
  wordInput.addEventListener('input', evaluate);

  const m = metricsGrid([
    { key: 'avg', label: t('Povpr. dolžina L', 'Avg length L'), value: '3,00' },
    { key: 'ent', label: t('Entropija H', 'Entropy H'), value: fmt(H, 2) },
    { key: 'kraft', label: t('Kraft Σ 2⁻ˡ', 'Kraft Σ 2⁻ˡ'), value: '0,63' }
  ]);
  const pA = para();
  const pC = para({ fontFamily: MONO, fontSize: '0.88rem' });

  const fixedBtn = btn(t('Fiksna 3-bitna', 'Fixed 3-bit'), function () {
    SYM.forEach(function (sp) { inputs[sp[0]].value = FIXED[sp[0]]; });
    evaluate();
  });
  const clearBtn = btn(t('Počisti', 'Clear'), function () {
    SYM.forEach(function (sp) { inputs[sp[0]].value = ''; });
    evaluate();
    inputs.E.focus();
  });

  function drawTree(codes, bad) {
    while (treeSvg.firstChild) treeSvg.removeChild(treeSvg.firstChild);
    const rootNode = { path: '', syms: [], ch: { '0': null, '1': null } };
    let maxDepth = 1;
    SYM.forEach(function (sp) {
      const sym = sp[0];
      const code = codes[sym];
      if (!/^[01]+$/.test(code)) return;
      maxDepth = Math.max(maxDepth, Math.min(code.length, 5));
      let cur = rootNode;
      for (let i = 0; i < Math.min(code.length, 5); i++) {
        const b = code[i];
        if (!cur.ch[b]) cur.ch[b] = { path: cur.path + b, syms: [], ch: { '0': null, '1': null } };
        cur = cur.ch[b];
      }
      cur.syms.push(sym);
    });
    const dy = Math.min(34, 140 / Math.max(maxDepth, 1));
    function renderNode(node, x, y, span) {
      ['0', '1'].forEach(function (bit) {
        const child = node.ch[bit];
        if (!child) return;
        const cx = bit === '0' ? x - span : x + span;
        const cy = y + dy;
        treeSvg.appendChild(sv('line', { x1: r1(x), y1: r1(y), x2: r1(cx), y2: r1(cy), style: { stroke: C.line, strokeWidth: '2' } }));
        treeSvg.appendChild(stext((x + cx) / 2 + (bit === '0' ? -6 : 6), (y + cy) / 2 - 3, bit, { size: 10, fill: C.muted, mono: true }));
        renderNode(child, cx, cy, span / 2);
      });
      const hasKids = !!(node.ch['0'] || node.ch['1']);
      const conflict = node.syms.length > 1 || (node.syms.length > 0 && hasKids) || node.syms.some(function (sm) { return bad[sm]; });
      const isLeafSym = node.syms.length > 0;
      treeSvg.appendChild(sv('circle', {
        cx: r1(x), cy: r1(y), r: isLeafSym ? 12 : 6,
        style: { fill: conflict ? C.warn : (isLeafSym ? C.acc : C.surface), stroke: C.ink, strokeWidth: '1.5' }
      }));
      if (isLeafSym) {
        treeSvg.appendChild(stext(x, y, node.syms.join('/'), { size: 11, weight: 700, fill: conflict ? '#ffffff' : C.accInk, mono: true }));
      }
    }
    renderNode(rootNode, 210, 18, 95);
  }

  function evaluate() {
    const codes = {};
    const bad = {};
    let incomplete = false;
    SYM.forEach(function (sp) {
      const sym = sp[0];
      const v = inputs[sym].value.trim();
      codes[sym] = v;
      if (v === '' || !/^[01]+$/.test(v)) { incomplete = true; bad[sym] = true; }
      lenCells[sym].textContent = /^[01]+$/.test(v) ? String(v.length) : '—';
    });
    const pairs = [];
    for (let i = 0; i < SYM.length; i++) {
      for (let j = i + 1; j < SYM.length; j++) {
        const a = SYM[i][0];
        const b = SYM[j][0];
        const ca = codes[a];
        const cb = codes[b];
        if (!/^[01]+$/.test(ca) || !/^[01]+$/.test(cb)) continue;
        if (ca === cb) pairs.push(t(a + ' in ' + b + ' enaki (' + ca + ')', a + ' and ' + b + ' identical (' + ca + ')'));
        else if (cb.indexOf(ca) === 0) pairs.push(t(a + ' (' + ca + ') je predpona ' + b + ' (' + cb + ')', a + ' (' + ca + ') prefixes ' + b + ' (' + cb + ')'));
        else if (ca.indexOf(cb) === 0) pairs.push(t(b + ' (' + cb + ') je predpona ' + a + ' (' + ca + ')', b + ' (' + cb + ') prefixes ' + a + ' (' + ca + ')'));
        else continue;
        bad[a] = true;
        bad[b] = true;
      }
    }
    SYM.forEach(function (sp) {
      const sym = sp[0];
      inputs[sym].style.borderColor = bad[sym] ? C.warn : C.line;
      inputs[sym].setAttribute('aria-invalid', bad[sym] ? 'true' : 'false');
    });
    drawTree(codes, bad);

    if (incomplete) {
      m.cells.avg.val.textContent = '—';
      m.cells.kraft.val.textContent = '—';
      pA.textContent = t('Vpiši dvojiško kodo (0/1) za vseh 5 znakov.', 'Enter a binary code (0/1) for all 5 symbols.');
      pC.textContent = '';
      s.say(t('Dopolni vse kode.', 'Complete all codes.'));
      return;
    }
    const avg = SYM.reduce(function (acc, sp) { return acc + sp[1] * codes[sp[0]].length; }, 0);
    const kraft = SYM.reduce(function (acc, sp) { return acc + Math.pow(2, -codes[sp[0]].length); }, 0);
    const save = (3 - avg) / 3 * 100;
    m.cells.avg.val.textContent = fmt(avg, 2) + ' b';
    m.cells.kraft.val.textContent = fmt(kraft, 3);

    pA.textContent = pairs.length === 0
      ? t('✓ Brezpredponska koda (vsi znaki so listi drevesa) · prihranek proti 3-bitni: ', '✓ Prefix-free code (all symbols are tree leaves) · saving vs 3-bit: ') + pct(save, 1)
      : t('✗ Trk predpon: ', '✗ Prefix collision: ') + pairs.join('; ') + '.';

    const cleanWord = (wordInput.value || 'ETAE').toUpperCase().replace(/[^ETAOZ]/g, '') || 'ETAE';
    const bits = cleanWord.split('').map(function (c) { return codes[c]; }).join('');
    let buf = '';
    let out = '';
    for (let i = 0; i < bits.length; i++) {
      buf += bits[i];
      for (let k = 0; k < SYM.length; k++) {
        if (codes[SYM[k][0]] === buf) { out += SYM[k][0]; buf = ''; break; }
      }
    }
    if (buf) out += '?';
    const ok = out === cleanWord && pairs.length === 0;
    pC.textContent = t('Dekodiranje: ', 'Decode test: ') + cleanWord + ' → ' + bits + ' (' + bits.length + ' b) → ' + out + (ok ? ' ✓' : ' ✗');
    s.say(ok
      ? t('✓ Koda deluje brez dvoumnosti: L = ' + fmt(avg, 2) + ' b/znak (entropija H ≈ ' + fmt(H, 2) + ').',
        '✓ Unambiguous code: L = ' + fmt(avg, 2) + ' bits/symbol (entropy H ≈ ' + fmt(H, 2) + ').')
      : t('Koda je dvoumna — prestavi označene znake v liste drevesa.', 'Ambiguous code — move highlighted symbols to leaves of the tree.'));

    ctx.emitSnapshot({
      summary: t('Koda (' + (pairs.length === 0 ? 'brezpredponska' : 'trk') + '): L=' + fmt(avg, 2) + ' b/znak, H=' + fmt(H, 2) + ', Kraft=' + fmt(kraft, 3),
        'Code (' + (pairs.length === 0 ? 'prefix-free' : 'collision') + '): L=' + fmt(avg, 2) + ' b/sym, H=' + fmt(H, 2) + ', Kraft=' + fmt(kraft, 3)),
      params: { codes: codes, avg_bits: Number(avg.toFixed(3)), entropy: Number(H.toFixed(3)), kraft_sum: Number(kraft.toFixed(3)), prefix_free: pairs.length === 0 }
    });
  }

  s.root.append(tableWrap, treeSvg, m.grid,
    row([el('label', { for: wordId, text: t('Testna beseda (E,T,A,O,Z):', 'Test word (E,T,A,O,Z):'), style: { margin: '0', fontSize: '0.9rem' } }), wordInput, fixedBtn, clearBtn]),
    pA, pC, s.status);
  evaluate();
  return s.root;
}

/* ------------------------------------------------------------------ */
/* 4. turing_tape                                                      */
/* ------------------------------------------------------------------ */

function labTuring(ctx) {
  const t = ctx.t;
  const s = shell(ctx,
    t('Stroj s trakom: en stroj, različne tabele', 'Tape machine: one machine, different tables'),
    t('Izberi program (tabelo pravil), uredi celice s klikom in opazuj, kako se ista strojna glava obnaša povsem različno, ko zamenjaš samo zapis tabele.',
      'Choose a rule table, click cells to edit bits, and watch the exact same hardware behave completely differently when only the table changes.'));
  const N = 11;
  const INIT = ['_', '_', '1', '0', '1', '1', '1', '_', '_', '_', '_'];
  const HEAD0 = 2;
  const PROGS = {
    1: {
      name: t('1: obrni bite 0↔1', '1: flip bits 0↔1'),
      rules: [['q0', '0', '1', 'R', 'q0'], ['q0', '1', '0', 'R', 'q0'], ['q0', '_', '_', 'N', 'H']]
    },
    2: {
      name: t('2: prištej 1 (binarno)', '2: add 1 (binary)'),
      rules: [
        ['q0', '0', '0', 'R', 'q0'], ['q0', '1', '1', 'R', 'q0'], ['q0', '_', '_', 'L', 'q1'],
        ['q1', '1', '0', 'L', 'q1'], ['q1', '0', '1', 'N', 'H'], ['q1', '_', '1', 'N', 'H']
      ]
    },
    3: {
      name: t('3: preveri sodost 1-k', '3: check even parity'),
      rules: [
        ['q0', '0', '0', 'R', 'q0'], ['q0', '1', '1', 'R', 'q1'], ['q0', '_', '0', 'N', 'H'],
        ['q1', '0', '0', 'R', 'q1'], ['q1', '1', '1', 'R', 'q0'], ['q1', '_', '1', 'N', 'H']
      ]
    }
  };
  const HALT = t('STOP', 'HALT');
  const moveName = { R: t('→ desno', '→ right'), L: t('← levo', '← left'), N: t('• ostane', '• stay') };

  let prog = 1;
  let tape = INIT.slice();
  let startTape = INIT.slice();
  let head = HEAD0;
  let state = 'q0';
  let steps = 0;
  let timer = null;

  const svg = svgBox(ctx, 440, 110, t('Trak z 11 celicami in bralno-pisalno glavo', 'Tape with 11 cells and a read/write head'), true);
  const cells = [];
  for (let i = 0; i < N; i++) {
    const rect = sv('rect', { x: i * 40 + 1, y: 52, width: 38, height: 44, rx: 3, style: { fill: C.surface, stroke: C.ink, strokeWidth: '2' } });
    const txt = stext(i * 40 + 20, 74, '_', { size: 20, weight: 700, mono: true });
    const g = sv('g', {}, [rect, txt]);
    const idx = i;
    svgButton(g, '', function () { editCell(idx); });
    svg.appendChild(g);
    cells.push({ g: g, rect: rect, txt: txt });
  }
  const headPoly = sv('polygon', { points: '8,24 32,24 20,46', style: { fill: C.gold } });
  const headTxt = stext(20, 12, 'q0', { size: 13, weight: 700, mono: true });
  const headG = sv('g', { 'aria-hidden': 'true' }, [headPoly, headTxt]);
  svg.appendChild(headG);

  const progBtns = {};
  [1, 2, 3].forEach(function (n) {
    progBtns[n] = btn(PROGS[n].name, function () { setProg(n); });
  });
  const stepBtn = btn(t('Korak', 'Step'), function () {
    if (timer) stopRun();
    step();
  });
  const runBtn = btn(t('Zaženi', 'Run'), toggleRun);
  const resetBtn = btn(t('Ponastavi', 'Reset'), function () {
    reset();
    s.say(t('Trak in glava sta ponastavljena.', 'Tape and head reset.'));
  });

  const encodedP = para({ fontFamily: MONO, fontSize: '0.82rem', color: C.muted });
  const cellStyle = { padding: '6px', borderBottom: '1px solid ' + C.line, textAlign: 'left', whiteSpace: 'nowrap' };
  const tbody = el('tbody');
  const table = el('table', { style: { borderCollapse: 'collapse', width: '100%', fontFamily: MONO, fontSize: '0.88rem' } }, [
    el('caption', { text: t('Tabela pravil', 'Rule table'), style: { textAlign: 'left', fontWeight: '700', padding: '4px 0', fontFamily: 'inherit' } }),
    el('thead', {}, el('tr', {}, [t('Stanje', 'State'), t('Bere', 'Reads'), t('Zapiše', 'Writes'), t('Premik', 'Move'), t('Novo', 'Next')].map(function (h) {
      return el('th', { scope: 'col', text: h, style: cellStyle });
    }))),
    tbody
  ]);
  const tableWrap = el('div', { style: { width: '100%', maxWidth: '100%', overflowX: 'auto', marginTop: '8px' } }, table);
  let ruleRows = [];
  const infoP = para({ fontWeight: '700', fontFamily: MONO });

  function buildTable() {
    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);
    ruleRows = PROGS[prog].rules.map(function (r) {
      const tr = el('tr', {}, [r[0], r[1], r[2], moveName[r[3]], r[4] === 'H' ? HALT : r[4]].map(function (c) {
        return el('td', { text: c, style: cellStyle });
      }));
      tbody.appendChild(tr);
      return tr;
    });
  }

  function bitsValue(arr) {
    const str = arr.join('').replace(/^_+|_+$/g, '');
    return /^[01]+$/.test(str) ? { s: str, v: parseInt(str, 2) } : null;
  }

  function step() {
    if (state === 'H') {
      s.say(t('Stroj je ustavljen. Ponastavi za nov zagon.', 'The machine has halted. Reset to run again.'));
      return false;
    }
    if (steps === 0) startTape = tape.slice();
    const read = tape[head];
    const rules = PROGS[prog].rules;
    let rule = null;
    for (let i = 0; i < rules.length; i++) if (rules[i][0] === state && rules[i][1] === read) { rule = rules[i]; break; }
    if (!rule) {
      state = 'H';
      s.say(t('Ni pravila — stroj se ustavi.', 'No matching rule — halt.'));
      render();
      return false;
    }
    tape[head] = rule[2];
    head += rule[3] === 'R' ? 1 : rule[3] === 'L' ? -1 : 0;
    state = rule[4];
    steps += 1;
    if (head < 0 || head >= N) {
      head = clamp(head, 0, N - 1);
      state = 'H';
      s.say(t('Glava je dosegla rob traku — ustavitev.', 'Head reached the end of the tape — halt.'));
    } else if (state === 'H') {
      if (prog === 1) {
        s.say(t('Ustavljeno po ' + steps + ' korakih: vsi biti so obrnjeni.', 'Halted after ' + steps + ' steps: all bits flipped.'));
      } else if (prog === 2) {
        const b = bitsValue(startTape);
        const a = bitsValue(tape);
        s.say(t('Ustavljeno po ' + steps + ' korakih', 'Halted after ' + steps + ' steps') +
          (a && b ? ': ' + b.s + ' (' + b.v + ') + 1 = ' + a.s + ' (' + a.v + ').' : '.'));
      } else {
        s.say(t('Ustavljeno po ' + steps + ' korakih: na konec je zapisan paritetni bit ' + tape[head] + ' (0 = sodo število enic, 1 = liho).',
          'Halted after ' + steps + ' steps: appended parity bit ' + tape[head] + ' (0 = even number of 1s, 1 = odd).'));
      }
    }
    render();
    return state !== 'H';
  }

  function stopRun() {
    if (timer) clearInterval(timer);
    timer = null;
    runBtn.textContent = t('Zaženi', 'Run');
    setPressed(runBtn, false);
  }

  function toggleRun() {
    if (timer) { stopRun(); return; }
    if (state === 'H') {
      s.say(t('Stroj je ustavljen. Najprej ponastavi.', 'The machine has halted. Reset first.'));
      return;
    }
    runBtn.textContent = t('Ustavi', 'Stop');
    setPressed(runBtn, true);
    timer = setInterval(function () { if (!step()) stopRun(); }, ctx.reduceMotion ? 750 : 380);
  }

  function reset() {
    stopRun();
    tape = INIT.slice();
    startTape = INIT.slice();
    head = HEAD0;
    state = 'q0';
    steps = 0;
    render();
  }

  function setProg(n) {
    prog = n;
    buildTable();
    reset();
    s.say(t('Naložen ' + PROGS[n].name + '. Stroj je enak — zamenjal se je le zapis tabele pravil.',
      'Loaded ' + PROGS[n].name + '. Hardware is identical — only the rule table changed.'));
  }

  function editCell(i) {
    if (timer) { s.say(t('Najprej ustavi stroj.', 'Stop the machine first.')); return; }
    const order = ['0', '1', '_'];
    tape[i] = order[(order.indexOf(tape[i]) + 1) % 3];
    if (steps === 0) startTape = tape.slice();
    render();
    s.say(t('Celica ' + (i + 1) + ' → ' + tape[i], 'Cell ' + (i + 1) + ' → ' + tape[i]));
  }

  function render() {
    for (let i = 0; i < N; i++) {
      const c = cells[i];
      c.txt.textContent = tape[i];
      c.rect.style.stroke = i === head ? C.gold : C.line;
      c.rect.style.strokeWidth = i === head ? '4' : '2';
      c.g.setAttribute('aria-label', t('Celica ', 'Cell ') + (i + 1) + ': ' + tape[i] + (i === head ? t(' (glava)', ' (head)') : ''));
    }
    headG.setAttribute('transform', 'translate(' + head * 40 + ',0)');
    headTxt.textContent = state === 'H' ? HALT : state;
    const rules = PROGS[prog].rules;
    ruleRows.forEach(function (tr, i) {
      const active = state !== 'H' && rules[i][0] === state && rules[i][1] === tape[head];
      tr.style.background = active ? C.acc : 'transparent';
      tr.style.color = active ? C.accInk : C.ink;
      tr.style.fontWeight = active ? '700' : '400';
    });
    [1, 2, 3].forEach(function (n) { setPressed(progBtns[n], n === prog); });
    const encoded = rules.map(function (r) { return r.join(','); }).join(';');
    encodedP.textContent = t('Zapis tabele kot niz podatkov (' + encoded.length + ' znakov): ', 'Table encoded as data string (' + encoded.length + ' chars): ') + encoded;
    infoP.textContent = t('Korakov: ', 'Steps: ') + steps + ' · ' + t('stanje: ', 'state: ') + (state === 'H' ? HALT : state) + ' · ' + tape.join('');
    ctx.emitSnapshot({
      summary: t('Trak (' + PROGS[prog].name + '): ' + steps + ' korakov, trak=' + tape.join(''),
        'Tape (' + PROGS[prog].name + '): ' + steps + ' steps, tape=' + tape.join('')),
      params: { program: prog, steps: steps, state: state, tape: tape.join(''), table_bytes: encoded.length }
    });
  }

  ctx.onCleanup(stopRun);
  s.root.append(row([progBtns[1], progBtns[2], progBtns[3]]), svg, infoP, encodedP, row([stepBtn, runBtn, resetBtn]), tableWrap, s.status);
  buildTable();
  render();
  return s.root;
}

/* ------------------------------------------------------------------ */
/* 5. compiler_ir                                                      */
/* ------------------------------------------------------------------ */

function labCompiler(ctx) {
  const t = ctx.t;
  const s = shell(ctx,
    t('Prevajalnik formul v strojne ukaze', 'Formula translator to machine instructions'),
    t('Primerjaj dva izraza, število registrov in ponovno uporabo vmesnih vrednosti (skupni delni izrazi) proti ročnemu zbirniku.',
      'Compare two formulas, register count, and reuse of intermediate values (common sub-expressions) against hand-written assembly.'));
  const spill = t('izlij v pomnilnik', 'spill to memory');
  const EXPR = {
    simple: {
      label: 'y = (a + b) * c − d',
      hand: [
        ['LOAD  R1, a', 'R1 = a'],
        ['ADD   R1, R1, b', 'R1 = a + b'],
        ['MUL   R1, R1, c', 'R1 = (a + b) * c'],
        ['SUB   R1, R1, d', 'R1 = (a + b) * c − d'],
        ['STORE y, R1', 'y = R1']
      ],
      target: 6,
      code: function (regs, reuse) {
        if (reuse) return EXPR.simple.hand;
        if (regs === 4) {
          return [
            ['LOAD  R1, a', 'R1 = a'], ['LOAD  R2, b', 'R2 = b'],
            ['ADD   R3, R1, R2', 'R3 = a + b'], ['LOAD  R4, c', 'R4 = c'],
            ['STORE s1, R1', spill], ['MUL   R1, R3, R4', 'R1 = (a+b)*c'],
            ['STORE s2, R2', spill], ['LOAD  R2, d', 'R2 = d'],
            ['STORE s3, R3', spill], ['SUB   R3, R1, R2', 'R3 = (a+b)*c − d'],
            ['STORE y, R3', 'y = R3']
          ];
        }
        return [
          ['LOAD  R1, a', 'R1 = a'], ['LOAD  R2, b', 'R2 = b'],
          ['STORE s1, R1', spill], ['ADD   R1, s1, R2', 'R1 = a + b'],
          ['STORE s2, R2', spill], ['LOAD  R2, c', 'R2 = c'],
          ['STORE s3, R1', spill], ['MUL   R1, s3, R2', 'R1 = (a+b)*c'],
          ['STORE s4, R2', spill], ['LOAD  R2, d', 'R2 = d'],
          ['STORE s5, R1', spill], ['SUB   R1, s5, R2', 'R1 = (a+b)*c − d'],
          ['STORE y, R1', 'y = R1']
        ];
      }
    },
    cse: {
      label: 'y = (a+b)*(a+b) + c*(a+b)',
      hand: [
        ['LOAD  R1, a', 'R1 = a'],
        ['ADD   R1, R1, b', 'R1 = T = a + b (1×)'],
        ['ADD   R2, R1, c', 'R2 = T + c'],
        ['MUL   R1, R1, R2', 'R1 = T * (T + c)'],
        ['STORE y, R1', 'y = R1']
      ],
      target: 6,
      code: function (regs, reuse) {
        if (reuse) {
          return [
            ['LOAD  R1, a', 'R1 = a'],
            ['ADD   R1, R1, b', 'R1 = T = a + b (' + t('enkrat!', 'once!') + ')'],
            ['MUL   R2, R1, R1', 'R2 = T * T'],
            ['MUL   R1, R1, c', 'R1 = T * c'],
            ['ADD   R1, R2, R1', 'R1 = T*T + c*T'],
            ['STORE y, R1', 'y = R1']
          ];
        }
        const extra = regs === 2 ? [['STORE s1, R1', spill], ['STORE s2, R2', spill]] : [];
        return [
          ['LOAD  R1, a', 'R1 = a'], ['ADD   R1, R1, b', '1. (a+b)'],
          ['LOAD  R2, a', 'R2 = a'], ['ADD   R2, R2, b', '2. (a+b) ' + t('ponovljeno', 'repeated')],
          ['MUL   R1, R1, R2', '(a+b)*(a+b)'],
          ...extra,
          ['LOAD  R2, a', 'R2 = a'], ['ADD   R2, R2, b', '3. (a+b) ' + t('ponovljeno', 'repeated')],
          ['MUL   R2, R2, c', 'c*(a+b)'],
          ['ADD   R1, R1, R2', 'y'],
          ['STORE y, R1', 'y = R1']
        ];
      }
    }
  };

  let exprKey = 'cse';
  let regs = 2;
  let reuse = false;

  const fmtLines = function (lines) {
    return lines.map(function (l, i) {
      const num = (i + 1 < 10 ? ' ' : '') + (i + 1) + '  ';
      const ins = l[0].length < 18 ? l[0] + ' '.repeat(18 - l[0].length) : l[0] + ' ';
      return num + ins + '; ' + l[1];
    }).join('\n');
  };
  const preStyle = {
    fontFamily: MONO, fontSize: '0.84rem', margin: '0', padding: '8px', background: C.surface, color: C.ink,
    border: '1px solid ' + C.line, borderRadius: '6px', overflowX: 'auto', maxWidth: '100%', whiteSpace: 'pre', boxSizing: 'border-box'
  };
  const compPre = el('pre', { tabindex: '0', 'aria-label': t('Ukazi prevajalnika', 'Compiler instructions'), style: preStyle });
  const handPre = el('pre', { tabindex: '0', 'aria-label': t('Ročni zbirnik', 'Hand-written assembly'), style: preStyle });
  const compHead = el('h4', { style: { margin: '8px 0 4px', fontSize: '0.98rem' } });
  const handHead = el('h4', { style: { margin: '8px 0 4px', fontSize: '0.98rem' } });
  const colStyle = { flex: '1 1 250px', minWidth: '0', maxWidth: '100%' };
  const cols = el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '10px', width: '100%' } }, [
    el('div', { style: colStyle }, [compHead, compPre]),
    el('div', { style: colStyle }, [handHead, handPre])
  ]);

  const exprBtns = {
    cse: btn('y=(a+b)²+c(a+b)', function () { exprKey = 'cse'; render(); }),
    simple: btn('y=(a+b)c−d', function () { exprKey = 'simple'; render(); })
  };
  const regBtns = {};
  [2, 4].forEach(function (n) {
    regBtns[n] = btn(n === 2 ? t('2 registra', '2 registers') : t('4 registri', '4 registers'), function () { regs = n; render(); });
  });
  const reuseBtn = btn(t('Ponovna uporaba (CSE + registri): OFF', 'Reuse (CSE + registers): OFF'), function () {
    reuse = !reuse;
    render();
  });

  const barComp = makeBar(t('Prevajalnik', 'Compiler'));
  const barHand = makeBar(t('Ročni zbirnik', 'Hand assembly'));

  function render() {
    const ex = EXPR[exprKey];
    const lines = ex.code(regs, reuse);
    const cycles = lines.length;
    const spills = lines.filter(function (l) { return /^STORE\s+s\d/.test(l[0]); }).length;
    compPre.textContent = fmtLines(lines);
    handPre.textContent = fmtLines(ex.hand);
    compHead.textContent = t('Prevajalnik (' + cycles + ' ciklov · ' + spills + ' izlivov)', 'Compiler (' + cycles + ' cycles · ' + spills + ' spills)');
    handHead.textContent = t('Ročni zbirnik (' + ex.hand.length + ' ciklov)', 'Hand assembly (' + ex.hand.length + ' cycles)');
    setPressed(exprBtns.cse, exprKey === 'cse');
    setPressed(exprBtns.simple, exprKey === 'simple');
    [2, 4].forEach(function (n) { setPressed(regBtns[n], regs === n); });
    reuseBtn.textContent = reuse ? t('Ponovna uporaba: ON ✓', 'Reuse optimization: ON ✓') : t('Ponovna uporaba: OFF', 'Reuse optimization: OFF');
    setPressed(reuseBtn, reuse);
    barComp.set(cycles / 13, cycles + t(' ciklov', ' cycles'), cycles <= ex.target ? C.ok : C.warn);
    barHand.set(ex.hand.length / 13, ex.hand.length + t(' ciklov', ' cycles'), C.acc);
    s.say(cycles <= ex.target
      ? t('✓ Cilj dosežen: ' + cycles + ' ≤ ' + ex.target + ' ciklov — skoraj enako hitro kot ročni zbirnik!',
        '✓ Target met: ' + cycles + ' ≤ ' + ex.target + ' cycles — nearly matching hand-written assembly!')
      : t('✗ ' + cycles + ' ciklov (' + (cycles - ex.hand.length) + ' več od ročnega) — preizkusi ponovno uporabo vmesnih vrednosti!',
        '✗ ' + cycles + ' cycles (' + (cycles - ex.hand.length) + ' more than hand code) — try reusing intermediate values!'));
    ctx.emitSnapshot({
      summary: t('Prevajalnik (' + ex.label + '): ' + cycles + ' ciklov vs ročno ' + ex.hand.length + ' (reuse=' + reuse + ', spills=' + spills + ')',
        'Compiler (' + ex.label + '): ' + cycles + ' cycles vs hand ' + ex.hand.length + ' (reuse=' + reuse + ', spills=' + spills + ')'),
      params: { expression: ex.label, registers: regs, reuse_opt: reuse, compiler_cycles: cycles, hand_cycles: ex.hand.length, spills: spills }
    });
  }

  s.root.append(row([exprBtns.cse, exprBtns.simple, regBtns[2], regBtns[4], reuseBtn]), cols, barComp.wrap, barHand.wrap, s.status);
  render();
  return s.root;
}

/* ------------------------------------------------------------------ */
/* 6. wright_lift                                                      */
/* ------------------------------------------------------------------ */

function labWright(ctx) {
  const t = ctx.t;
  const fmt = ctx.fmt;
  const s = shell(ctx,
    t('Delavnica kril in pogona: vzgon, koeficient in zrak', 'Wing & propulsion bench: lift, coefficient and airflow'),
    t('Preizkusi kot napada α, primerjaj staro Smeatonovo konstanto (0,005) z izmerjeno (0,0033) in opazuj vpliv površine pogona na potrebno moč.',
      'Explore angle of attack α, compare the old Smeaton constant (0.005) against measured (0.0033), and see how swept propulsion area affects power.'));

  const CL = function (a) { return a <= 15 ? 0.2 + 0.09 * a : 1.55 - 0.15 * (a - 15); };
  const CD = function (a) { return 0.02 + 0.0012 * a * a + (a > 15 ? 0.03 * (a - 15) : 0); };
  let alpha = 5;
  let kCoeff = 0.0033;
  let area = 2.0;

  const svg1 = svgBox(ctx, 420, 195, t('Krilo v zračnem toku z vektorjema vzgona in upora', 'Wing in airflow with lift and drag vectors'), false);
  [55, 105, 155].forEach(function (y) {
    const a = makeArrow(C.line, 2, 8);
    setArrow(a, 10, y, 80, y);
    svg1.appendChild(a.g);
  });
  const foil = sv('path', { d: 'M120 108 C150 82 250 86 290 108 C250 116 150 120 120 108 Z', style: { fill: C.ink, stroke: C.ink, strokeWidth: '1' } });
  const foilG = sv('g', {}, [foil]);
  svg1.appendChild(foilG);
  const swirl = sv('g', { 'aria-hidden': 'true' }, [
    sv('circle', { cx: 315, cy: 138, r: 10, style: { fill: 'none', stroke: C.warn, strokeWidth: '2.5', strokeDasharray: '6 4' } }),
    sv('circle', { cx: 345, cy: 152, r: 13, style: { fill: 'none', stroke: C.warn, strokeWidth: '2.5', strokeDasharray: '6 4' } })
  ]);
  svg1.appendChild(swirl);
  const liftArrow = makeArrow(C.acc, 5, 14);
  const dragArrow = makeArrow(C.warn, 5, 12);
  svg1.append(liftArrow.g, dragArrow.g);
  const liftLbl = stext(215, 36, t('vzgon', 'lift'), { size: 13, weight: 700, anchor: 'start', fill: C.acc });
  const dragLbl = stext(305, 94, t('upor', 'drag'), { size: 13, weight: 700, anchor: 'start', fill: C.warn });
  const stallLbl = stext(12, 18, t('ZLOM VZGONA!', 'STALL!'), { size: 14, weight: 700, anchor: 'start', fill: C.warn });
  svg1.append(liftLbl, dragLbl, stallLbl);

  const m = metricsGrid([
    { key: 'ld', label: 'L / D', value: '—' },
    { key: 'liftRatio', label: t('Napoved vzgona', 'Predicted lift'), value: '100 %' },
    { key: 'power', label: t('Moč pogona (400 N)', 'Propulsion power (400 N)'), value: '—' },
    { key: 'wake', label: t('Hitrost curka 2v', 'Wake jet 2v'), value: '—' }
  ]);
  const barL = makeBar(t('Vzgon C_L', 'Lift C_L'));
  const barD = makeBar(t('Upor C_D', 'Drag C_D'));
  const barP = makeBar(t('Idealna moč P = T^(3/2)/√(2ρA)', 'Ideal power P = T^(3/2)/√(2ρA)'));
  const twistP = para({ fontFamily: MONO, fontSize: '0.84rem', color: C.muted });

  const sl1 = slider(ctx, {
    label: t('Kot napada krila α', 'Wing angle of attack α'), min: 0, max: 20, step: 1, value: alpha,
    format: function (v) { return v + '°'; },
    onInput: function (v) { alpha = v; renderAll(true); }
  });
  const sl2 = slider(ctx, {
    label: t('Prebrisana površina pogona A', 'Swept propulsion area A'), min: 0.5, max: 5, step: 0.1, value: area,
    format: function (v) { return fmt(v, 1) + ' m²'; },
    onInput: function (v) { area = v; renderAll(true); }
  });
  const kOldBtn = btn('k = 0,005 (1899)', function () { kCoeff = 0.005; renderAll(true); });
  const kNewBtn = btn('k = 0,0033 (1901)', function () { kCoeff = 0.0033; renderAll(true); });

  const T = 400;
  const RHO = 1.225;
  const PMAX = Math.pow(T, 1.5) / Math.sqrt(2 * RHO * 0.5);

  function renderAll(announce) {
    const cl = CL(alpha);
    const cd = CD(alpha);
    const ld = cl / cd;
    foilG.setAttribute('transform', 'rotate(' + alpha + ' 205 108)');
    const ll = 14 + cl * 44;
    setArrow(liftArrow, 205, 102, 205, 102 - ll);
    liftLbl.setAttribute('y', String(r1(Math.max(14, 102 - ll + 8))));
    setArrow(dragArrow, 300, 108, 300 + cd * 155, 108);
    const st = alpha > 15;
    swirl.style.display = st ? '' : 'none';
    stallLbl.style.display = st ? '' : 'none';
    barL.set(cl / 1.6, fmt(cl, 2), C.acc);
    barD.set(cd / 0.7, fmt(cd, 2), C.warn);

    const P = Math.pow(T, 1.5) / Math.sqrt(2 * RHO * area);
    const v = Math.sqrt(T / (2 * RHO * area));
    barP.set(P / PMAX, fmt(P / 1000, 2) + ' kW', P / PMAX > 0.6 ? C.warn : C.acc);
    m.cells.ld.val.textContent = fmt(ld, 1);
    m.cells.liftRatio.val.textContent = fmt((kCoeff / 0.0033) * 100, 0) + ' %';
    m.cells.power.val.textContent = fmt(P / 1000, 2) + ' kW';
    m.cells.wake.val.textContent = fmt(2 * v, 1) + ' m/s';
    setPressed(kOldBtn, kCoeff === 0.005);
    setPressed(kNewBtn, kCoeff === 0.0033);

    const vFlight = 12;
    const omega = 350 * 2 * Math.PI / 60;
    const ang = function (r) { return Math.atan2(vFlight, omega * r) * 180 / Math.PI; };
    twistP.textContent = t('Kot lokalnega zraka na lopatici (350 obr/min, 43 km/h): r=0,4 m → ', 'Local airflow angle along blade (350 rpm, 43 km/h): r=0.4 m → ') +
      fmt(ang(0.4), 0) + '° · r=0,8 m → ' + fmt(ang(0.8), 0) + '° · r=1,3 m → ' + fmt(ang(1.3), 0) + '°';

    if (announce) {
      s.say(st
        ? t('Pozor: nad 15° se tok odlepi (zlom vzgona) — vzgon pade, upor poskoči!', 'Warning: above 15° flow separates (stall) — lift drops and drag jumps!')
        : (kCoeff === 0.005
          ? t('Stara konstanta k=0,005 preceni vzgon za +52 %! Pri A=' + fmt(area, 1) + ' m² je idealna moč ' + fmt(P / 1000, 2) + ' kW.',
            'Old constant k=0.005 overpredicts lift by +52%! At A=' + fmt(area, 1) + ' m² ideal power is ' + fmt(P / 1000, 2) + ' kW.')
          : t('Pri α=' + alpha + '° je L/D=' + fmt(ld, 1) + ', idealna moč pogona pri A=' + fmt(area, 1) + ' m² pa ' + fmt(P / 1000, 2) + ' kW.',
            'At α=' + alpha + '° L/D=' + fmt(ld, 1) + ', ideal propulsion power at A=' + fmt(area, 1) + ' m² is ' + fmt(P / 1000, 2) + ' kW.')));
    }
    ctx.emitSnapshot({
      summary: t('Krilo α=' + alpha + '° (L/D=' + fmt(ld, 1) + '), k=' + kCoeff + ', pogon A=' + fmt(area, 1) + ' m² → P=' + fmt(P / 1000, 2) + ' kW',
        'Wing α=' + alpha + '° (L/D=' + fmt(ld, 1) + '), k=' + kCoeff + ', disc A=' + fmt(area, 1) + ' m² → P=' + fmt(P / 1000, 2) + ' kW'),
      params: { alpha_deg: alpha, CL: Number(cl.toFixed(3)), CD: Number(cd.toFixed(3)), L_over_D: Number(ld.toFixed(2)), smeaton_k: kCoeff, disc_area_m2: area, ideal_power_kW: Number((P / 1000).toFixed(2)) }
    });
  }

  s.root.append(svg1, sl1.wrap, row([kOldBtn, kNewBtn]), barL.wrap, barD.wrap, sl2.wrap, barP.wrap, m.grid, twistP, s.status);
  renderAll(false);
  return s.root;
}

/* ------------------------------------------------------------------ */
/* 7. faraday_flux — Ballistic Galvanometer & Quantitative dΦ/dt      */
/* ------------------------------------------------------------------ */

function labFaraday(ctx) {
  const t = ctx.t;
  const fmt = ctx.fmt;
  const s = shell(ctx,
    t('Balistični galvanometer: magnetni pretok Φ in dΦ/dt', 'Ballistic galvanometer: magnetic flux Φ and dΦ/dt'),
    t('Preizkusi paličasti magnet skozi tuljavo ali železni obroč s stikalom. Primerjaj pretok Φ(t) in sunek toka I(t) na grafu spodaj.',
      'Test a bar magnet through a coil or an iron ring with a battery switch. Compare flux Φ(t) and current pulse I(t) on the strip chart below.'));

  let mode = 'magnet'; // 'magnet' | 'ring'
  let turns = 100;
  let pos = 15;
  let lastPos = 15;
  let ringSwitch = false;
  let ringFlux = 0;
  let prevFlux = 0;
  let emf = 0;
  let needle = 0;
  let needleVel = 0;
  let peakEmf = 0;
  let chargeInt = 0;
  let anim = null;
  let moving = false;

  const HIST = 90;
  const fluxHist = new Array(HIST).fill(0);
  const currHist = new Array(HIST).fill(0);
  let histTick = 0;

  const GX = 135;
  const GY = 218;
  const COIL_X = 72;
  const COIL_W = 19;

  function dipoleFlux(x) {
    const u = (x - COIL_X) / COIL_W;
    return 1.0 / Math.pow(1 + u * u, 1.5);
  }
  prevFlux = dipoleFlux(pos);

  const svg = svgBox(ctx, 420, 240, t('Magnet, tuljava, balistični galvanometer in graf Φ(t) ter I(t)', 'Magnet, coil, ballistic galvanometer and Φ(t)/I(t) chart'), false);
  // Magnet track + coil group
  const magnetScene = sv('g', {});
  magnetScene.appendChild(sv('line', { x1: 12, y1: 68, x2: 396, y2: 68, style: { stroke: C.line, strokeWidth: '2', strokeDasharray: '5 5' } }));
  const coilEllipses = sv('g', {});
  for (let i = 0; i < 8; i++) {
    coilEllipses.appendChild(sv('ellipse', { cx: 266 + i * 11, cy: 68, rx: 6, ry: 30, style: { fill: 'none', stroke: C.acc, strokeWidth: '2.8' } }));
  }
  magnetScene.appendChild(coilEllipses);
  magnetScene.appendChild(stext(305, 24, t('tuljava (N ovojev)', 'coil (N turns)'), { size: 11, weight: 700 }));
  const magnet = sv('g', {}, [
    sv('rect', { x: -34, y: -13, width: 34, height: 26, rx: 2, style: { fill: C.acc } }),
    sv('rect', { x: 0, y: -13, width: 34, height: 26, rx: 2, style: { fill: C.warn } }),
    stext(-17, 0, 'S', { size: 14, weight: 700, fill: C.accInk }),
    stext(17, 0, 'N', { size: 14, weight: 700, fill: '#ffffff' })
  ]);
  magnetScene.appendChild(magnet);
  svg.appendChild(magnetScene);

  // Iron ring scene (hidden unless mode==='ring')
  const ringScene = sv('g', { style: { display: 'none' } });
  const ringCore = sv('circle', { cx: 210, cy: 64, r: 40, style: { fill: 'none', stroke: C.line, strokeWidth: '14' } });
  ringScene.appendChild(ringCore);
  for (let a = -55; a <= 55; a += 22) {
    const rad = a * Math.PI / 180;
    ringScene.appendChild(sv('circle', { cx: r1(210 - 40 * Math.cos(rad)), cy: r1(64 + 40 * Math.sin(rad)), r: 5, style: { fill: C.gold } }));
    ringScene.appendChild(sv('circle', { cx: r1(210 + 40 * Math.cos(rad)), cy: r1(64 + 40 * Math.sin(rad)), r: 5, style: { fill: C.acc } }));
  }
  const ringSwTxt = stext(92, 64, t('STIKALO: OFF', 'SWITCH: OFF'), { size: 12, weight: 700, fill: C.muted, mono: true });
  ringScene.appendChild(ringSwTxt);
  ringScene.appendChild(stext(332, 64, t('Tuljava B → G', 'Coil B → G'), { size: 12, weight: 700, fill: C.acc }));
  svg.appendChild(ringScene);

  // Galvanometer dial
  svg.appendChild(sv('path', { d: 'M' + (GX - 56) + ' ' + GY + ' A56 56 0 0 1 ' + (GX + 56) + ' ' + GY + ' Z', style: { fill: C.surface, stroke: C.ink, strokeWidth: '2.5' } }));
  [-60, -30, 0, 30, 60].forEach(function (a) {
    const rad = a * Math.PI / 180;
    svg.appendChild(sv('line', {
      x1: r1(GX + 46 * Math.sin(rad)), y1: r1(GY - 46 * Math.cos(rad)),
      x2: r1(GX + 55 * Math.sin(rad)), y2: r1(GY - 55 * Math.cos(rad)),
      style: { stroke: C.ink, strokeWidth: a === 0 ? '3' : '1.8' }
    }));
  });
  svg.appendChild(stext(GX - 64, GY - 10, '−', { size: 15, weight: 700 }));
  svg.appendChild(stext(GX, GY - 65, '0', { size: 12, weight: 700, mono: true }));
  svg.appendChild(stext(GX + 64, GY - 10, '+', { size: 15, weight: 700 }));
  svg.appendChild(stext(GX, GY - 18, 'G', { size: 12, weight: 700, fill: C.muted }));
  const needleLine = sv('line', { x1: GX, y1: GY, x2: GX, y2: GY - 48, style: { stroke: C.warn, strokeWidth: '3.5', strokeLinecap: 'round' } });
  svg.appendChild(needleLine);
  svg.appendChild(sv('circle', { cx: GX, cy: GY, r: 5, style: { fill: C.ink } }));

  // Live strip chart (Φ(t) and I(t))
  const CX0 = 212;
  const CY0 = 136;
  const CW = 196;
  const CH = 86;
  svg.appendChild(sv('rect', { x: CX0, y: CY0, width: CW, height: CH, rx: 6, style: { fill: C.surface, stroke: C.line, strokeWidth: '1.5' } }));
  svg.appendChild(sv('line', { x1: CX0, y1: CY0 + CH / 2, x2: CX0 + CW, y2: CY0 + CH / 2, style: { stroke: C.line, strokeWidth: '1', strokeDasharray: '3 3' } }));
  const fluxPoly = sv('polyline', { style: { fill: 'none', stroke: C.acc, strokeWidth: '2.2' } });
  const currPoly = sv('polyline', { style: { fill: 'none', stroke: C.gold, strokeWidth: '2.4' } });
  svg.append(fluxPoly, currPoly);
  svg.appendChild(stext(CX0 + 8, CY0 + 11, 'Φ(t)', { size: 10, weight: 700, anchor: 'start', fill: C.acc, mono: true }));
  svg.appendChild(stext(CX0 + 50, CY0 + 11, 'I(t) ∝ −N·dΦ/dt', { size: 10, weight: 700, anchor: 'start', fill: C.gold, mono: true }));

  const m = metricsGrid([
    { key: 'flux', label: t('Pretok Φ (rel.)', 'Flux Φ (rel.)'), value: '0,00' },
    { key: 'curr', label: t('Trenutni tok I', 'Current I'), value: '0,00 mA' },
    { key: 'peak', label: t('Vršni |I_max|', 'Peak |I_max|'), value: '0,00 mA' },
    { key: 'charge', label: t('Balistični ∫|I|dt', 'Ballistic ∫|I|dt'), value: '0,00 mC' }
  ]);
  const trialLog = makeTrialLog(ctx);

  const modeMagBtn = btn(t('Magnet + tuljava', 'Magnet + coil'), function () { setMode('magnet'); });
  const modeRingBtn = btn(t('Železni obroč + stikalo', 'Iron ring + switch'), function () { setMode('ring'); });
  const turnBtns = {};
  [50, 100, 200].forEach(function (n) {
    turnBtns[n] = btn('N = ' + n, function () { turns = n; peakEmf = 0; chargeInt = 0; updateButtons(); emitSnap(); });
  });

  const sl = slider(ctx, {
    label: t('Položaj magneta x (tuljava pri x = 72)', 'Magnet position x (coil at x = 72)'), min: 0, max: 100, step: 1, value: pos,
    format: function (v) { return String(v); },
    onInput: function (v) { anim = null; pos = v; }
  });
  const slowBtn = btn(t('Počasen potisk', 'Slow push'), function () { launchSweep(1100); });
  const fastBtn = btn(t('Hiter potisk', 'Fast push'), function () { launchSweep(320); });
  const swBtn = btn(t('Vklopi baterijo (ON)', 'Switch battery ON'), function () {
    ringSwitch = !ringSwitch;
    peakEmf = 0;
    chargeInt = 0;
    ringCore.style.stroke = ringSwitch ? C.gold : C.line;
    ringSwTxt.textContent = ringSwitch ? t('STIKALO: ON', 'SWITCH: ON') : t('STIKALO: OFF', 'SWITCH: OFF');
    ringSwTxt.style.fill = ringSwitch ? C.gold : C.muted;
    swBtn.textContent = ringSwitch ? t('Izklopi baterijo (OFF)', 'Switch battery OFF') : t('Vklopi baterijo (ON)', 'Switch battery ON');
    setPressed(swBtn, ringSwitch);
    s.say(ringSwitch
      ? t('Vklop baterije → pretok v obroču skokovito naraste → kratek sunek na igli, nato spet 0 pri stalnem toku!',
        'Battery ON → ring flux surges → brief kick on the needle, then back to 0 during steady current!')
      : t('Izklop baterije → pretok upade → sunek v nasprotno smer!',
        'Battery OFF → ring flux collapses → kick in the opposite direction!'));
  });
  const logBtn = btn(t('Zabeleži meritev', 'Log measurement'), function () {
    const entry = (mode === 'ring' ? t('Obroč', 'Ring') : t('Magnet', 'Magnet')) +
      ' N=' + turns + ' · |I_max|=' + fmt(peakEmf, 2) + ' mA · ∫|I|dt=' + fmt(chargeInt, 2) + ' mC';
    trialLog.add(entry);
    emitSnap();
    s.say(t('Meritev shranjena za R5 Seed Card: ', 'Measurement logged for R5 Seed Card: ') + entry);
  });

  function launchSweep(durMs) {
    peakEmf = 0;
    chargeInt = 0;
    const target = pos < 50 ? 96 : 10;
    anim = { from: pos, to: target, start: null, dur: durMs };
  }

  function setMode(next) {
    mode = next;
    anim = null;
    peakEmf = 0;
    chargeInt = 0;
    magnetScene.style.display = mode === 'magnet' ? '' : 'none';
    ringScene.style.display = mode === 'ring' ? '' : 'none';
    sl.wrap.style.display = mode === 'magnet' ? '' : 'none';
    slowBtn.style.display = mode === 'magnet' ? '' : 'none';
    fastBtn.style.display = mode === 'magnet' ? '' : 'none';
    swBtn.style.display = mode === 'ring' ? '' : 'none';
    updateButtons();
    emitSnap();
    s.say(mode === 'ring'
      ? t('Način železnega obroča: vklopi in izklopi baterijo ter opazuj, kdaj igla sploh zaniha.',
        'Iron-ring mode: switch the battery ON and OFF and observe exactly when the needle deflects.')
      : t('Način magneta in tuljave: primerjaj počasen in hiter potisk ter število ovojev N.',
        'Magnet-and-coil mode: compare slow vs fast push and coil turn count N.'));
  }

  function updateButtons() {
    setPressed(modeMagBtn, mode === 'magnet');
    setPressed(modeRingBtn, mode === 'ring');
    [50, 100, 200].forEach(function (n) { setPressed(turnBtns[n], turns === n); });
    setPressed(swBtn, ringSwitch);
  }

  function emitSnap() {
    ctx.emitSnapshot({
      summary: t('Galvanometer (' + (mode === 'ring' ? 'obroč' : 'magnet') + ', N=' + turns + '): |I_max|=' + fmt(peakEmf, 2) + ' mA, ∫|I|dt=' + fmt(chargeInt, 2) + ' mC',
        'Galvanometer (' + mode + ', N=' + turns + '): |I_max|=' + fmt(peakEmf, 2) + ' mA, ∫|I|dt=' + fmt(chargeInt, 2) + ' mC'),
      params: {
        mode: mode,
        turns_N: turns,
        magnet_pos: Math.round(pos),
        peak_current_mA: Number(peakEmf.toFixed(2)),
        ballistic_charge_mC: Number(chargeInt.toFixed(2)),
        logged_trials: trialLog.entries.slice()
      }
    });
  }

  let elapsed = 0;
  let lastSnapEmit = 0;
  const loop = makeLoop(ctx, function (dt) {
    elapsed += dt;
    if (mode === 'magnet' && anim) {
      if (anim.start === null) anim.start = elapsed;
      const f = clamp((elapsed - anim.start) * 1000 / anim.dur, 0, 1);
      const ease = f * f * (3 - 2 * f);
      pos = anim.from + (anim.to - anim.from) * ease;
      sl.show(Math.round(pos));
      if (f >= 1) anim = null;
    }

    let curFlux = prevFlux;
    if (mode === 'magnet') {
      curFlux = dipoleFlux(pos);
    } else {
      const targetFlux = ringSwitch ? 1.0 : 0.0;
      const tau = 0.10;
      ringFlux += (targetFlux - ringFlux) * (1 - Math.exp(-dt / tau));
      curFlux = ringFlux;
    }

    if (dt > 0.0005) {
      const dPhiDt = (curFlux - prevFlux) / dt;
      prevFlux = curFlux;
      const rawEmf = -(turns / 100) * dPhiDt * 1.35; // mA-scaled current
      emf += (rawEmf - emf) * Math.min(1, dt * 18);
      if (Math.abs(emf) < 0.01) emf = 0;

      if (Math.abs(emf) > peakEmf) peakEmf = Math.abs(emf);
      chargeInt += Math.abs(emf) * dt;

      // Damped 2nd-order ballistic galvanometer needle
      const targetDeg = clamp(emf * 11, -72, 72);
      const omega0 = 13;
      const zeta = 0.62;
      const acc = omega0 * omega0 * (targetDeg - needle) - 2 * zeta * omega0 * needleVel;
      needleVel += acc * dt;
      needle = clamp(needle + needleVel * dt, -76, 76);
      if (Math.abs(needle) < 0.08 && Math.abs(needleVel) < 0.2 && targetDeg === 0) {
        needle = 0;
        needleVel = 0;
      }
    }

    magnet.setAttribute('transform', 'translate(' + r1(44 + pos * 3.15) + ',68)');
    needleLine.setAttribute('transform', 'rotate(' + r1(needle) + ' ' + GX + ' ' + GY + ')');

    histTick += 1;
    if (histTick % 2 === 0) {
      fluxHist.push(curFlux);
      fluxHist.shift();
      currHist.push(clamp(emf / 6.5, -1, 1));
      currHist.shift();
      const fp = [];
      const cp = [];
      for (let i = 0; i < HIST; i++) {
        const px = CX0 + 4 + (i / (HIST - 1)) * (CW - 8);
        const pyF = CY0 + CH - 10 - fluxHist[i] * (CH - 24);
        const pyC = CY0 + CH / 2 - currHist[i] * (CH / 2 - 10);
        fp.push(r1(px) + ',' + r1(pyF));
        cp.push(r1(px) + ',' + r1(pyC));
      }
      fluxPoly.setAttribute('points', fp.join(' '));
      currPoly.setAttribute('points', cp.join(' '));
    }

    m.cells.flux.val.textContent = fmt(curFlux, 2);
    m.cells.curr.val.textContent = fmt(emf, 2) + ' mA';
    m.cells.peak.val.textContent = fmt(peakEmf, 2) + ' mA';
    m.cells.charge.val.textContent = fmt(chargeInt, 2) + ' mC';

    if (mode === 'magnet') {
      if (!moving && Math.abs(emf) > 0.35) {
        moving = true;
        s.say(t('Magnet se premika → Φ(t) se spreminja → sunek toka (poglej obrat predznaka pri prehodu sredine tuljave!).',
          'Magnet moves → Φ(t) changes → current pulse (notice the sign flip as it crosses the coil centre!).'));
      } else if (moving && Math.abs(emf) < 0.05 && !anim) {
        moving = false;
        emitSnap();
        s.say(t('Magnet miruje → dΦ/dt = 0 → tok usahne na 0 (balistična igla se umiri).',
          'Magnet at rest → dΦ/dt = 0 → current drops to 0 (ballistic needle settles).'));
      }
    }
    if (elapsed - lastSnapEmit > 1.2) {
      lastSnapEmit = elapsed;
      emitSnap();
    }
  });

  s.root.append(
    row([modeMagBtn, modeRingBtn, turnBtns[50], turnBtns[100], turnBtns[200]]),
    svg,
    sl.wrap,
    row([slowBtn, fastBtn, swBtn, logBtn]),
    m.grid,
    trialLog.wrap,
    s.status
  );
  setMode('magnet');
  loop.start();
  return s.root;
}

/* ------------------------------------------------------------------ */
/* 8. viscous_shear — Pipe Profile, Q ∝ R⁴, Wall Shear & Reynolds Re  */
/* ------------------------------------------------------------------ */

function labViscous(ctx) {
  const t = ctx.t;
  const fmt = ctx.fmt;
  const s = shell(ctx,
    t('Viskozni tok v cevi: profil hitrosti, strig τ in Reynoldsovo število Re', 'Viscous pipe flow: velocity profile, wall shear τ & Reynolds number Re'),
    t('Spreminjaj viskoznost μ, polmer cevi R in tlačni padec Δp/L. Preizkusi podvojitev R (opazuj faktor pretoka Q!) ter primerjaj oprijem z delnim zdrsom.',
      'Adjust viscosity μ, pipe radius R, and pressure drop Δp/L. Try doubling R (watch the Q multiplier!) and compare no-slip vs partial slip.'));

  const NL = 9;
  const CY = 112;
  const X0 = 28;
  let mu = 1.0;       // mPa·s (0 = ideal Euler fluid, 1.0 = water at 20°C)
  let radMm = 2.0;    // mm (1.0 .. 4.0)
  let dpDx = 2.0;     // kPa/m (0.5 .. 8.0)
  let slipOn = false; // Navier partial slip
  let phase = 0;

  const layers = [];
  for (let i = 0; i < NL; i++) layers.push(-1 + (2 * i + 1) / NL);

  const svg = svgBox(ctx, 420, 224, t('Vzdolžni prerez cevi s puščicami hitrosti plasti in sledilnimi delci', 'Longitudinal pipe section with velocity arrows and tracer particles'), false);
  const fluidBg = sv('rect', { x: 10, y: 40, width: 400, height: 144, style: { fill: C.acc, fillOpacity: '0.1' } });
  svg.appendChild(fluidBg);
  const shearLines = [];
  for (let k = 1; k < NL; k++) {
    const rb = -1 + 2 * k / NL;
    const ln = sv('line', { x1: 18, y1: CY, x2: 410, y2: CY, style: { stroke: C.warn } });
    svg.appendChild(ln);
    shearLines.push({ rb: rb, ln: ln });
  }
  const wallTopLine = sv('line', { x1: 10, y1: 40, x2: 410, y2: 40, style: { stroke: C.ink, strokeWidth: '6' } });
  const wallBotLine = sv('line', { x1: 10, y1: 184, x2: 410, y2: 184, style: { stroke: C.ink, strokeWidth: '6' } });
  svg.append(wallTopLine, wallBotLine);
  svg.appendChild(sv('line', { x1: 286, y1: 22, x2: 286, y2: 202, style: { stroke: C.line, strokeWidth: '1.5', strokeDasharray: '4 4' } }));
  const profile = sv('polyline', { style: { fill: 'none', stroke: C.ink, strokeWidth: '2.2', strokeDasharray: '6 4' } });
  svg.appendChild(profile);
  const arrows = layers.map(function () {
    const a = makeArrow(C.acc, 3, 9);
    svg.appendChild(a.g);
    return a;
  });
  const tracers = [];
  layers.forEach(function (r, i) {
    [0, 56].forEach(function (off) {
      const c = sv('circle', { cx: 300, cy: CY, r: 3.8, style: { fill: C.gold } });
      svg.appendChild(c);
      tracers.push({ c: c, r: r, off: off + i * 9, seed: i * 1.7 + off });
    });
  });
  const wallTopTxt = stext(145, 14, '', { size: 11, weight: 700 });
  const regimeTxt = stext(408, 14, '', { size: 11, weight: 700, anchor: 'end', mono: true });
  svg.append(wallTopTxt, regimeTxt);

  const m = metricsGrid([
    { key: 'Q', label: t('Pretok Q (mL/s)', 'Flow Q (mL/s)'), value: '—' },
    { key: 'qFactor', label: t('Faktor (R / 1 mm)⁴', 'Factor (R / 1 mm)⁴'), value: '16,0×' },
    { key: 'tau', label: t('Stenski strig τ_w', 'Wall shear τ_w'), value: '—' },
    { key: 'Re', label: t('Reynolds Re', 'Reynolds Re'), value: '—' }
  ]);
  const trialLog = makeTrialLog(ctx);

  const slMu = slider(ctx, {
    label: t('Viskoznost μ (voda ≈ 1,0 mPa·s)', 'Viscosity μ (water ≈ 1.0 mPa·s)'), min: 0, max: 10, step: 0.5, value: mu,
    format: function (v) { return v === 0 ? t('0 (idealna Eulerjeva)', '0 (ideal Euler)') : fmt(v, 1) + ' mPa·s'; },
    onInput: function (v) { mu = v; render(true); }
  });
  const slR = slider(ctx, {
    label: t('Polmer cevi R', 'Pipe radius R'), min: 1.0, max: 4.0, step: 0.2, value: radMm,
    format: function (v) { return fmt(v, 1) + ' mm'; },
    onInput: function (v) { radMm = v; render(true); }
  });
  const slDp = slider(ctx, {
    label: t('Tlačni padec Δp/L', 'Pressure drop Δp/L'), min: 0.5, max: 8.0, step: 0.5, value: dpDx,
    format: function (v) { return fmt(v, 1) + ' kPa/m'; },
    onInput: function (v) { dpDx = v; render(true); }
  });

  const slipBtn = btn(t('Robni pogoj: oprijem u(R)=0', 'Wall: no-slip u(R)=0'), function () {
    slipOn = !slipOn;
    render(true);
  });
  const logBtn = btn(t('Zabeleži meritev', 'Log measurement'), function () {
    const st = compute();
    const entry = 'μ=' + fmt(mu, 1) + ' mPa·s, R=' + fmt(radMm, 1) + ' mm → Q=' + (st.ideal ? '∞' : fmt(st.Q_mLs, 2) + ' mL/s') + ', Re=' + (st.ideal ? '∞' : fmt(st.Re, 0));
    trialLog.add(entry);
    emitSnap(st);
    s.say(t('Meritev shranjena: ', 'Measurement logged: ') + entry);
  });

  function compute() {
    const R = radMm * 1e-3;       // m
    const G = dpDx * 1e3;         // Pa/m
    const ls = slipOn ? 0.25e-3 : 0; // slip length 0.25 mm
    const tauW = 0.5 * R * G;     // Pa
    if (mu <= 0) {
      return { ideal: true, R: R, tauW: 0, Q_mLs: Infinity, uMean: 2.0, uMax: 2.0, Re: Infinity, regime: 'ideal', qFactor: Math.pow(radMm, 4) };
    }
    const muSI = mu * 1e-3;       // Pa·s
    const Q = (Math.PI * Math.pow(R, 4) * G / (8 * muSI)) * (1 + 4 * ls / R); // m³/s
    const uMean = Q / (Math.PI * R * R);
    const uMax = (G / (4 * muSI)) * (R * R + 2 * ls * R);
    const Re = (1000 * uMean * (2 * R)) / muSI;
    const regime = Re < 2300 ? 'laminar' : (Re <= 4000 ? 'transitional' : 'turbulent');
    return { ideal: false, R: R, ls: ls, G: G, muSI: muSI, tauW: tauW, Q_mLs: Q * 1e6, uMean: uMean, uMax: uMax, Re: Re, regime: regime, qFactor: Math.pow(radMm, 4) };
  }

  function profileNorm(st, rFrac) {
    if (st.ideal) return 0.72;
    const slipFrac = slipOn ? (2 * 0.25 / radMm) : 0;
    const denom = 1 + slipFrac;
    const shape = st.regime === 'turbulent'
      ? Math.pow(Math.max(0, 1 - Math.abs(rFrac)), 1 / 7)
      : ((1 - rFrac * rFrac) + slipFrac) / denom;
    return clamp(shape, 0, 1);
  }

  function halfH() { return 36 + (radMm - 1.0) * 14.5; }

  function placeTracers(st) {
    const rh = halfH();
    const speedScale = st.ideal ? 1.0 : clamp(0.35 + Math.log10(1 + st.uMax * 6) * 0.55, 0.25, 1.8);
    tracers.forEach(function (tr) {
      const vn = profileNorm(st, tr.r);
      const x = 294 + ((phase * 58 * speedScale * Math.max(0.06, vn) + tr.off) % 112);
      const jitter = st.regime === 'turbulent' ? Math.sin(phase * 14 + tr.seed) * 4.5 : 0;
      tr.c.setAttribute('cx', String(r1(x)));
      tr.c.setAttribute('cy', String(r1(clamp(CY + tr.r * rh + jitter, CY - rh + 4, CY + rh - 4))));
    });
  }

  function emitSnap(st) {
    ctx.emitSnapshot({
      summary: st.ideal
        ? t('Idealna tekočina (μ=0): čepni profil brez oprijema in brez strižne sile.', 'Ideal fluid (μ=0): plug profile with no wall grip and zero shear.')
        : t('Cev R=' + fmt(radMm, 1) + ' mm, μ=' + fmt(mu, 1) + ' mPa·s, Δp/L=' + fmt(dpDx, 1) + ' kPa/m → Q=' + fmt(st.Q_mLs, 2) + ' mL/s, τ_w=' + fmt(st.tauW, 2) + ' Pa, Re=' + fmt(st.Re, 0) + ' (' + st.regime + ')',
          'Pipe R=' + fmt(radMm, 1) + ' mm, μ=' + fmt(mu, 1) + ' mPa·s, Δp/L=' + fmt(dpDx, 1) + ' kPa/m → Q=' + fmt(st.Q_mLs, 2) + ' mL/s, τ_w=' + fmt(st.tauW, 2) + ' Pa, Re=' + fmt(st.Re, 0) + ' (' + st.regime + ')'),
      params: {
        viscosity_mPas: mu,
        radius_mm: radMm,
        dp_dL_kPam: dpDx,
        wall_condition: slipOn ? 'navier_partial_slip' : 'no_slip',
        Q_mLs: st.ideal ? null : Number(st.Q_mLs.toFixed(3)),
        r4_factor: Number(st.qFactor.toFixed(1)),
        wall_shear_Pa: Number(st.tauW.toFixed(3)),
        reynolds: st.ideal ? null : Math.round(st.Re),
        regime: st.regime,
        logged_trials: trialLog.entries.slice()
      }
    });
  }

  function render(announce) {
    const st = compute();
    const rh = halfH();
    const topY = CY - rh;
    const botY = CY + rh;
    fluidBg.setAttribute('y', String(r1(topY)));
    fluidBg.setAttribute('height', String(r1(rh * 2)));
    wallTopLine.setAttribute('y1', String(r1(topY)));
    wallTopLine.setAttribute('y2', String(r1(topY)));
    wallBotLine.setAttribute('y1', String(r1(botY)));
    wallBotLine.setAttribute('y2', String(r1(botY)));

    const arrowMax = st.ideal ? 155 : clamp(70 + Math.log10(1 + st.uMax * 12) * 95, 45, 225);
    const pts = [];
    const wallFrac = st.ideal ? 0.72 : (slipOn ? profileNorm(st, 1) : 0);
    pts.push(r1(X0 + wallFrac * arrowMax) + ',' + r1(topY));
    layers.forEach(function (r, i) {
      const vn = profileNorm(st, r);
      const y = CY + r * rh;
      setArrow(arrows[i], X0, y, X0 + Math.max(4, vn * arrowMax), y);
      pts.push(r1(X0 + vn * arrowMax) + ',' + r1(y));
    });
    pts.push(r1(X0 + wallFrac * arrowMax) + ',' + r1(botY));
    profile.setAttribute('points', pts.join(' '));

    shearLines.forEach(function (sl0) {
      const y = CY + sl0.rb * rh;
      sl0.ln.setAttribute('y1', String(r1(y)));
      sl0.ln.setAttribute('y2', String(r1(y)));
      const tn = st.ideal ? 0 : clamp((st.tauW / 8) * Math.abs(sl0.rb), 0, 1);
      sl0.ln.style.display = tn > 0.01 ? '' : 'none';
      sl0.ln.style.strokeWidth = String(r1(0.6 + tn * 4.2));
      sl0.ln.style.strokeOpacity = String(r1(0.25 + 0.7 * tn));
    });

    wallTopTxt.textContent = st.ideal
      ? t('ob steni: prosti zdrs (μ = 0)', 'at wall: free slip (μ = 0)')
      : (slipOn ? t('ob steni: Navierov delni zdrs', 'at wall: Navier partial slip') : t('ob steni: u = 0 (oprijem)', 'at wall: u = 0 (no-slip)'));
    const regLabel = st.regime === 'ideal' ? t('IDEALNA', 'IDEAL')
      : st.regime === 'laminar' ? t('GLADEK (LAMINAREN)', 'LAMINAR')
        : st.regime === 'transitional' ? t('PREHODNI', 'TRANSITIONAL')
          : t('VRTINČAST (TURBULENTEN)', 'TURBULENT');
    regimeTxt.textContent = regLabel;
    regimeTxt.style.fill = st.regime === 'turbulent' ? C.warn : (st.regime === 'transitional' ? C.gold : C.ok);

    m.cells.Q.val.textContent = st.ideal ? '∞' : fmt(st.Q_mLs, 2);
    m.cells.qFactor.val.textContent = fmt(st.qFactor, 1) + '×';
    m.cells.tau.val.textContent = fmt(st.tauW, 2) + ' Pa';
    m.cells.Re.val.textContent = st.ideal ? '∞' : fmt(st.Re, 0);

    slipBtn.textContent = slipOn ? t('Robni pogoj: delni zdrs (Navier)', 'Wall: partial slip (Navier)') : t('Robni pogoj: oprijem u(R)=0', 'Wall: no-slip u(R)=0');
    setPressed(slipBtn, slipOn);
    placeTracers(st);

    if (announce) {
      if (st.ideal) {
        s.say(t('μ = 0 (idealna tekočina): plasti drsijo brez trenja — ravni profil, ni upora (d’Alembertov paradoks).',
          'μ = 0 (ideal fluid): layers slide without friction — flat plug profile, zero drag (d’Alembert’s paradox).'));
      } else if (st.regime === 'turbulent') {
        s.say(t('Re ≈ ' + fmt(st.Re, 0) + ' (> 4000): tok postane vrtinčast — preprosti parabolični zakon v široki/hitri cevi ne zadostuje več!',
          'Re ≈ ' + fmt(st.Re, 0) + ' (> 4000): flow turns turbulent — the simple parabolic law breaks down in wide/fast pipes!'));
      } else {
        s.say(t('Gladek tok (Re ≈ ' + fmt(st.Re, 0) + '): pretok Q = ' + fmt(st.Q_mLs, 2) + ' mL/s (razmerje (R/1 mm)⁴ = ' + fmt(st.qFactor, 1) + '×), stenski strig τ_w = ' + fmt(st.tauW, 2) + ' Pa.',
          'Laminar flow (Re ≈ ' + fmt(st.Re, 0) + '): Q = ' + fmt(st.Q_mLs, 2) + ' mL/s ((R/1 mm)⁴ = ' + fmt(st.qFactor, 1) + '×), wall shear τ_w = ' + fmt(st.tauW, 2) + ' Pa.'));
      }
    }
    emitSnap(st);
  }

  if (!ctx.reduceMotion) {
    const loop = makeLoop(ctx, function (dt) {
      phase += dt;
      if (phase > 1000) phase = 0;
      placeTracers(compute());
    });
    loop.start();
  }

  s.root.append(svg, slMu.wrap, slR.wrap, slDp.wrap, row([slipBtn, logBtn]), m.grid, trialLog.wrap, s.status);
  render(false);
  return s.root;
}

/* ------------------------------------------------------------------ */
/* 9. rotating_field — Polyphase Vector Field & Slip Induction Rotor  */
/* ------------------------------------------------------------------ */

function labRotating(ctx) {
  const t = ctx.t;
  const fmt = ctx.fmt;
  const s = shell(ctx,
    t('Večfazno magnetno polje in bakreni rotor', 'Polyphase magnetic field & conductive rotor'),
    t('Preizkusi 2-fazni (90°) in 3-fazni (120°) stator, fazni zamik φ, obrat faz ter obremenitev rotorja. Opazuj, kdaj se rotor zavrti sam in zakaj vedno nekoliko zaostaja (zdrs)!',
      'Test 2-phase (90°) and 3-phase (120°) stators, phase shift φ, phase reversal, and rotor load. Watch when the rotor self-starts and why it always lags behind the field (slip)!'));

  const CX = 210;
  const CY = 122;
  const K = 72;
  let phases = 2;       // 2 | 3
  let phi = 0;          // degrees (for 2-phase)
  let reversed = false;
  let loadPct = 15;     // 0 .. 60
  let theta = 0;        // field electrical phase (deg)
  let rotorAngle = 0;   // deg
  let rotorSpeed = 0;   // normalized to sync speed = 1.0 (signed)
  let playing = true;

  const svg = svgBox(ctx, 420, 244, t('Mirujoče tuljave, vektorsko polje B in bakreni rotor', 'Stationary coils, magnetic field vector B and copper rotor'), false);
  svg.appendChild(sv('circle', { cx: CX, cy: CY, r: K, style: { fill: 'none', stroke: C.line, strokeWidth: '1', strokeDasharray: '3 4' } }));
  svg.appendChild(sv('line', { x1: 72, y1: CY, x2: 348, y2: CY, style: { stroke: C.line, strokeWidth: '1' } }));
  svg.appendChild(sv('line', { x1: CX, y1: 28, x2: CX, y2: 216, style: { stroke: C.line, strokeWidth: '1' } }));

  // Copper rotor disc in the middle
  const rotorG = sv('g', { transform: 'translate(' + CX + ',' + CY + ')' });
  rotorG.appendChild(sv('circle', { cx: 0, cy: 0, r: 30, style: { fill: C.gold, fillOpacity: '0.24', stroke: C.gold, strokeWidth: '2.5' } }));
  for (let a = 0; a < 360; a += 60) {
    const ar = a * Math.PI / 180;
    rotorG.appendChild(sv('line', { x1: r1(12 * Math.cos(ar)), y1: r1(12 * Math.sin(ar)), x2: r1(28 * Math.cos(ar)), y2: r1(28 * Math.sin(ar)), style: { stroke: C.gold, strokeWidth: '2' } }));
  }
  rotorG.appendChild(sv('circle', { cx: 22, cy: 0, r: 4, style: { fill: C.gold } }));
  svg.appendChild(rotorG);

  // 2-phase coils
  const g2 = sv('g', {});
  const c2 = {
    xL: sv('rect', { x: 40, y: 97, width: 24, height: 50, rx: 4, style: { stroke: C.ink, strokeWidth: '2' } }),
    xR: sv('rect', { x: 356, y: 97, width: 24, height: 50, rx: 4, style: { stroke: C.ink, strokeWidth: '2' } }),
    yT: sv('rect', { x: 185, y: 6, width: 50, height: 22, rx: 4, style: { stroke: C.ink, strokeWidth: '2' } }),
    yB: sv('rect', { x: 185, y: 216, width: 50, height: 22, rx: 4, style: { stroke: C.ink, strokeWidth: '2' } })
  };
  Object.keys(c2).forEach(function (k) { g2.appendChild(c2[k]); });
  g2.append(stext(52, 162, 'A', { size: 12, weight: 700 }), stext(368, 162, 'A', { size: 12, weight: 700 }),
    stext(250, 17, 'B', { size: 12, weight: 700 }), stext(250, 227, 'B', { size: 12, weight: 700 }));
  svg.appendChild(g2);

  // 3-phase coils (0°, 120°, 240° pairs)
  const g3 = sv('g', { style: { display: 'none' } });
  const c3 = [];
  const C3_LABELS = ['A', 'B', 'C'];
  for (let p = 0; p < 3; p++) {
    const ang = p * 120 * Math.PI / 180;
    const pair = [1, -1].map(function (sgn) {
      const px = CX + sgn * 102 * Math.cos(ang);
      const py = CY - sgn * 102 * Math.sin(ang);
      const circ = sv('circle', { cx: r1(px), cy: r1(py), r: 15, style: { stroke: C.ink, strokeWidth: '2' } });
      g3.appendChild(circ);
      g3.appendChild(stext(px, py, C3_LABELS[p] + (sgn > 0 ? '+' : '−'), { size: 11, weight: 700, fill: C.ink, mono: true }));
      return circ;
    });
    c3.push(pair);
  }
  svg.appendChild(g3);

  const locus = sv('polyline', { style: { fill: 'none', stroke: C.ink, strokeWidth: '1.8', strokeOpacity: '0.5', strokeDasharray: '2 5' } });
  const vecA = makeArrow(C.muted, 2.5, 9);
  const vecB = makeArrow(C.gold, 2.5, 9);
  const vecTot = makeArrow(C.acc, 5.5, 15);
  svg.append(locus, vecA.g, vecB.g, vecTot.g);
  svg.appendChild(sv('circle', { cx: CX, cy: CY, r: 4.5, style: { fill: C.ink } }));
  svg.appendChild(stext(14, 18, 'B_tot', { size: 13, weight: 700, anchor: 'start', fill: C.acc, mono: true }));

  const m = metricsGrid([
    { key: 'uniform', label: t('Krožnost |B|min/|B|max', 'Circularity |B|min/|B|max'), value: '0,00' },
    { key: 'fb', label: t('Naprej B+ / Nazaj B−', 'Fwd B+ / Rev B−'), value: '0,71 / 0,71' },
    { key: 'rpm', label: t('Hitrost rotorja ωr/ωs', 'Rotor speed ωr/ωs'), value: '0 %' },
    { key: 'slip', label: t('Zdrs s', 'Slip s'), value: '100 %' }
  ]);
  const formulaP = para({ fontFamily: MONO, fontSize: '0.86rem', color: C.muted });
  const trialLog = makeTrialLog(ctx);

  const p2Btn = btn(t('2-fazni (90°)', '2-phase (90°)'), function () { phases = 2; updateUI(true); });
  const p3Btn = btn(t('3-fazni (120°)', '3-phase (120°)'), function () { phases = 3; updateUI(true); });
  const revBtn = btn(t('Obrni smer (A↔B)', 'Reverse (A↔B)'), function () { reversed = !reversed; updateUI(true); });
  const playBtn = btn(t('Ustavi', 'Pause'), function () {
    playing = !playing;
    if (playing) loop.start(); else loop.stop();
    playBtn.textContent = playing ? t('Ustavi', 'Pause') : t('Predvajaj', 'Play');
    setPressed(playBtn, playing);
  });
  const phiPresets = [0, 45, 90].map(function (deg) {
    return {
      deg: deg,
      b: btn('φ = ' + deg + '°', function () { phases = 2; phi = deg; slPhi.show(deg); updateUI(true); })
    };
  });
  const logBtn = btn(t('Zabeleži meritev', 'Log measurement'), function () {
    const st = fieldStats();
    const entry = phases + 'φ' + (phases === 2 ? ' (φ=' + phi + '°)' : '') + ' · |B|min/max=' + fmt(st.ratio, 2) + ' · ωr=' + fmt(rotorSpeed * 100, 0) + '% · zdrs=' + fmt(st.slip * 100, 0) + '%';
    trialLog.add(entry);
    emitSnap(st);
    s.say(t('Meritev shranjena: ', 'Measurement logged: ') + entry);
  });

  const slPhi = slider(ctx, {
    label: t('Fazni zamik φ (za 2-fazni stator)', 'Phase shift φ (for 2-phase stator)'), min: 0, max: 180, step: 5, value: phi,
    format: function (v) { return v + '°'; },
    onInput: function (v) { phases = 2; phi = v; updateUI(true); }
  });
  const slLoad = slider(ctx, {
    label: t('Mehanska obremenitev rotorja', 'Mechanical load on rotor'), min: 0, max: 60, step: 5, value: loadPct,
    format: function (v) { return v + ' %'; },
    onInput: function (v) { loadPct = v; }
  });

  function fieldComponents(degTheta) {
    const rad = degTheta * Math.PI / 180;
    const sgn = reversed ? -1 : 1;
    if (phases === 2) {
      const ph = sgn * phi * Math.PI / 180;
      const ix = Math.cos(rad);
      const iy = Math.cos(rad - ph);
      return { bx: ix, by: iy, currents: [ix, iy] };
    }
    const iA = Math.cos(rad);
    const iB = Math.cos(rad - sgn * 2 * Math.PI / 3);
    const iC = Math.cos(rad - sgn * 4 * Math.PI / 3);
    const bx = (2 / 3) * (iA + iB * Math.cos(2 * Math.PI / 3) + iC * Math.cos(4 * Math.PI / 3));
    const by = (2 / 3) * (iB * Math.sin(2 * Math.PI / 3) + iC * Math.sin(4 * Math.PI / 3));
    return { bx: bx, by: by, currents: [iA, iB, iC] };
  }

  function fieldStats() {
    const sgn = reversed ? -1 : 1;
    let bPlusSq, bMinusSq;
    if (phases === 3) {
      bPlusSq = reversed ? 0 : 1;
      bMinusSq = reversed ? 1 : 0;
    } else {
      const ph = sgn * phi * Math.PI / 180;
      bPlusSq = 0.5 * (1 + Math.sin(ph));
      bMinusSq = 0.5 * (1 - Math.sin(ph));
    }
    const bPlus = Math.sqrt(Math.max(0, bPlusSq));
    const bMinus = Math.sqrt(Math.max(0, bMinusSq));
    const bMax = bPlus + bMinus;
    const bMin = Math.abs(bPlus - bMinus);
    const ratio = bMax > 0.001 ? bMin / bMax : 0;
    const targetDir = bPlusSq >= bMinusSq ? 1 : -1;
    const slip = Math.abs(targetDir - rotorSpeed);
    return { bPlusSq: bPlusSq, bMinusSq: bMinusSq, bPlus: bPlus, bMinus: bMinus, ratio: ratio, slip: slip };
  }

  function coilPaint(node, I) {
    node.style.fill = I >= 0 ? C.acc : C.warn;
    node.style.fillOpacity = String(r1(0.14 + 0.84 * Math.abs(I)));
  }

  function emitSnap(st) {
    ctx.emitSnapshot({
      summary: t(phases + '-fazni stator' + (phases === 2 ? ' (φ=' + phi + '°)' : '') + ': krožnost=' + fmt(st.ratio, 2) + ', rotor ωr/ωs=' + fmt(rotorSpeed * 100, 0) + '%, zdrs=' + fmt(st.slip * 100, 0) + '%',
        phases + '-phase stator' + (phases === 2 ? ' (φ=' + phi + '°)' : '') + ': circularity=' + fmt(st.ratio, 2) + ', rotor ωr/ωs=' + fmt(rotorSpeed * 100, 0) + '%, slip=' + fmt(st.slip * 100, 0) + '%'),
      params: {
        phases: phases,
        phi_deg: phases === 2 ? phi : 120,
        reversed: reversed,
        load_pct: loadPct,
        circularity: Number(st.ratio.toFixed(3)),
        rotor_speed_pct: Math.round(rotorSpeed * 100),
        slip_pct: Math.round(st.slip * 100),
        logged_trials: trialLog.entries.slice()
      }
    });
  }

  function drawLocus() {
    const pts = [];
    for (let a = 0; a <= 360; a += 6) {
      const f = fieldComponents(a);
      pts.push(r1(CX + K * f.bx) + ',' + r1(CY - K * f.by));
    }
    locus.setAttribute('points', pts.join(' '));
  }

  function updateUI(announce) {
    g2.style.display = phases === 2 ? '' : 'none';
    g3.style.display = phases === 3 ? '' : 'none';
    slPhi.wrap.style.display = phases === 2 ? '' : 'none';
    setPressed(p2Btn, phases === 2);
    setPressed(p3Btn, phases === 3);
    setPressed(revBtn, reversed);
    setPressed(playBtn, playing);
    phiPresets.forEach(function (pr) { setPressed(pr.b, phases === 2 && phi === pr.deg); });
    drawLocus();
    const st = fieldStats();
    formulaP.textContent = phases === 2
      ? 'I_A = cos θ,  I_B = cos(θ ' + (reversed ? '+ ' : '− ') + phi + '°)  |  |B|min/|B|max = ' + fmt(st.ratio, 2)
      : t('3 faze (0°, 120°, 240°): krožno polje stalne jakosti |B| = konst.', '3 phases (0°, 120°, 240°): constant-magnitude circular field |B| = const.');
    if (announce) {
      if (phases === 3) {
        s.say(t('3-fazni stator (120°): gladko krožno polje (krožnost 1,00) brez ščetk — ob zamenjavi dveh faz rotor obrne smer!',
          '3-phase stator (120°): smooth circular field (1.00) with zero brushes — swapping two phases reverses the rotor!'));
      } else if (phi === 0 || phi === 180) {
        s.say(t('φ = ' + phi + '°: naprej (B+) in nazaj (B−) sta enaka — zagonski navor je 0, rotor miruje!',
          'φ = ' + phi + '°: forward (B+) and backward (B−) components cancel — starting torque is 0, rotor cannot self-start!'));
      } else if (phi === 90) {
        s.say(t('φ = 90°: popoln krog (krožnost 1,00)! Rotor se sam zažene in sledi polju z majhnim zdrsom.',
          'φ = 90°: perfect circle (1.00)! The rotor self-starts and follows the field with small slip.'));
      } else {
        s.say(t('φ = ' + phi + '°: eliptično polje (krožnost ' + fmt(st.ratio, 2) + ') — rotor se vrti, a z večjim utripanjem kot pri 90°.',
          'φ = ' + phi + '°: elliptical field (circularity ' + fmt(st.ratio, 2) + ') — rotor turns, with more ripple than at 90°.'));
      }
    }
    emitSnap(st);
  }

  let snapAccum = 0;
  function stepVisual(dt) {
    const syncDegPerSec = 135;
    theta = (theta + dt * syncDegPerSec) % 360;
    const st = fieldStats();
    // Induction motor torque-slip curve for forward & backward rotating components
    const s0 = 0.22;
    const sFwd = 1 - rotorSpeed;
    const sRev = 1 + rotorSpeed;
    const tauFwd = st.bPlusSq * (2 * sFwd * s0) / (sFwd * sFwd + s0 * s0);
    const tauRev = st.bMinusSq * (2 * sRev * s0) / (sRev * sRev + s0 * s0);
    const tauEm = tauFwd - tauRev;
    const loadDrag = (loadPct / 100) * 0.55 * (Math.abs(rotorSpeed) > 0.01 ? Math.sign(rotorSpeed) : 0);
    const friction = 0.08 * rotorSpeed;
    rotorSpeed = clamp(rotorSpeed + (tauEm - loadDrag - friction) * dt * 2.4, -0.99, 0.99);
    if (Math.abs(tauEm) < 0.02 && Math.abs(rotorSpeed) < 0.02) rotorSpeed = 0;
    rotorAngle = (rotorAngle - rotorSpeed * syncDegPerSec * dt) % 360;

    const f = fieldComponents(theta);
    if (phases === 2) {
      coilPaint(c2.xL, f.currents[0]);
      coilPaint(c2.xR, f.currents[0]);
      coilPaint(c2.yT, f.currents[1]);
      coilPaint(c2.yB, f.currents[1]);
      setArrow(vecA, CX, CY, CX + K * f.bx, CY);
      setArrow(vecB, CX, CY, CX, CY - K * f.by);
    } else {
      for (let p = 0; p < 3; p++) {
        coilPaint(c3[p][0], f.currents[p]);
        coilPaint(c3[p][1], -f.currents[p]);
      }
      vecA.g.style.display = 'none';
      vecB.g.style.display = 'none';
    }
    setArrow(vecTot, CX, CY, CX + K * f.bx, CY - K * f.by);
    rotorG.setAttribute('transform', 'translate(' + CX + ',' + CY + ') rotate(' + r1(rotorAngle) + ')');

    m.cells.uniform.val.textContent = fmt(st.ratio, 2);
    m.cells.fb.val.textContent = fmt(st.bPlus, 2) + ' / ' + fmt(st.bMinus, 2);
    m.cells.rpm.val.textContent = fmt(rotorSpeed * 100, 0) + ' %';
    m.cells.slip.val.textContent = fmt(st.slip * 100, 0) + ' %';

    snapAccum += dt;
    if (snapAccum > 1.2) {
      snapAccum = 0;
      emitSnap(st);
    }
  }

  const loop = makeLoop(ctx, stepVisual);
  if (ctx.reduceMotion) {
    playing = false;
    playBtn.textContent = t('Predvajaj', 'Play');
  } else {
    loop.start();
  }

  s.root.append(
    row([p2Btn, p3Btn, revBtn, playBtn]),
    row(phiPresets.map(function (p) { return p.b; }).concat([logBtn])),
    svg,
    slPhi.wrap,
    slLoad.wrap,
    m.grid,
    formulaP,
    trialLog.wrap,
    s.status
  );
  updateUI(false);
  stepVisual(0.016);
  return s.root;
}
