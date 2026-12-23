export function mountMicroLab(container, labId, lang, level) {
  if (!container || typeof container.appendChild !== 'function' || typeof document === 'undefined') {
    return function noop() {};
  }
  if (typeof container.__microLabUnmount === 'function') {
    try { container.__microLabUnmount(); } catch (err) { /* ignore */ }
  }
  const L = lang === 'en' ? 'en' : 'sl';
  const cleanups = [];
  UID_SEQ += 1;
  const uidBase = 'microlab' + UID_SEQ + '-';
  let seq = 0;
  const ctx = {
    L: L,
    level: level,
    t: function (sl, en) { return L === 'en' ? en : sl; },
    fmt: function (n, d) {
      const digits = d || 0;
      let v = Number(n);
      if (Math.abs(v) < 0.5 * Math.pow(10, -digits)) v = 0;
      const s = v.toFixed(digits);
      return L === 'sl' ? s.replace('.', ',') : s;
    },
    id: function (p) { seq += 1; return uidBase + (p || 'id') + seq; },
    onCleanup: function (fn) { cleanups.push(fn); },
    reduceMotion: prefersReducedMotion()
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
  return unmount;
}

/* ------------------------------------------------------------------ */
/* Shared constants & helpers (no eval, no innerHTML, CSP-safe CSSOM)  */
/* ------------------------------------------------------------------ */

const SVGNS = 'http://www.w3.org/2000/svg';
const C = {
  ink: 'var(--ink, #111111)',
  acc: 'var(--accent, #0047ab)',
  warn: 'var(--warn, #b00020)',
  panel: 'var(--panel, #ffffff)',
  line: 'var(--line, #55596a)'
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
    'data-microlab': '',
    style: {
      width: '100%', maxWidth: '100%', overflowX: 'auto', boxSizing: 'border-box', minWidth: '0',
      background: C.panel, color: C.ink, border: '1px solid ' + C.line, borderRadius: '12px',
      padding: '12px', fontFamily: 'inherit', lineHeight: '1.45'
    }
  });
  root.appendChild(el('h3', { id: hid, text: title, style: { margin: '0 0 4px', fontSize: '1.15rem', color: C.ink, overflowWrap: 'anywhere' } }));
  root.appendChild(el('p', { text: instr, style: { margin: '0 0 10px', color: C.ink, overflowWrap: 'anywhere' } }));
  const status = el('p', {
    role: 'status', 'aria-live': 'polite',
    style: { margin: '10px 0 0', fontWeight: '600', minHeight: '1.5em', color: C.ink, overflowWrap: 'anywhere' }
  });
  return { root: root, status: status, say: function (msg) { status.textContent = msg; } };
}

function row(kids) {
  return el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', margin: '8px 0', maxWidth: '100%' } }, kids);
}

function para(style) {
  return el('p', { style: Object.assign({ margin: '6px 0 0', overflowWrap: 'anywhere', color: C.ink }, style || {}) });
}

function subhead(text) {
  return el('h4', { text: text, style: { margin: '16px 0 4px', fontSize: '1rem', color: C.ink } });
}

function btn(label, onClick) {
  const b = el('button', {
    type: 'button', text: label,
    style: {
      minHeight: '40px', minWidth: '40px', padding: '8px 14px', border: '2px solid ' + C.acc,
      borderRadius: '8px', background: C.panel, color: C.ink, font: 'inherit', fontWeight: '600',
      cursor: 'pointer', touchAction: 'manipulation', maxWidth: '100%', whiteSpace: 'normal',
      boxSizing: 'border-box', textAlign: 'center'
    }
  });
  b.addEventListener('click', onClick);
  return b;
}

function setPressed(b, on) {
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  b.style.background = on ? C.acc : C.panel;
  b.style.color = on ? C.panel : C.ink;
}

function slider(ctx, o) {
  const id = ctx.id('rng');
  const out = el('output', { for: id, style: { fontWeight: '700' } });
  const lab = el('label', { for: id, style: { display: 'block', fontWeight: '600', overflowWrap: 'anywhere' } }, [o.label + ': ', out]);
  const input = el('input', {
    type: 'range', id: id, min: o.min, max: o.max, step: o.step,
    style: { width: '100%', maxWidth: '100%', minHeight: '40px', margin: '0', boxSizing: 'border-box', accentColor: C.acc, cursor: 'pointer', touchAction: 'pan-y' }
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
  return { wrap: el('div', { style: { margin: '10px 0', width: '100%', minWidth: '0' } }, [lab, input]), input: input, show: show };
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
      pointerEvents: 'none', fontFamily: 'inherit'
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
    const dt = last === null ? 0 : Math.min(0.1, Math.max(0, (now - last) / 1000));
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
  const fill = el('div', { style: { height: '100%', width: '0%', background: C.acc } });
  const track = el('div', { 'aria-hidden': 'true', style: { height: '14px', width: '100%', border: '1px solid ' + C.line, borderRadius: '4px', overflow: 'hidden', boxSizing: 'border-box' } }, [fill]);
  const txt = el('span', { style: { fontWeight: '700' } });
  const wrap = el('div', { style: { margin: '6px 0', width: '100%', minWidth: '0' } }, [
    el('div', { style: { overflowWrap: 'anywhere' } }, [label + ': ', txt]),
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
    t('Klikni začetno obrežje, nato zaporedoma klikaj mostove — ali lahko vseh 7 prečkaš natanko enkrat?',
      'Click a starting bank, then click bridges one after another — can you cross all 7 exactly once?'));
  const lands = {
    A: { sub: t('Sever', 'North'), x: 10, y: 8, w: 300, h: 44, cx: 160, cy: 30, bx: 285, by: 30 },
    B: { sub: t('Otok Kneiphof', 'Kneiphof Island'), ellipse: true, cx: 150, cy: 120, bx: 100, by: 120 },
    C: { sub: t('Jug', 'South'), x: 10, y: 188, w: 300, h: 44, cx: 160, cy: 210, bx: 285, by: 210 },
    D: { sub: t('Vzhod', 'East'), x: 340, y: 8, w: 72, h: 224, cx: 376, cy: 120, bx: 376, by: 168 }
  };
  const KEYS = ['A', 'B', 'C', 'D'];
  const bridges = [
    { id: 1, a: 'A', b: 'B', x1: 115, y1: 52, x2: 115, y2: 97, lx: 131, ly: 75 },
    { id: 2, a: 'A', b: 'B', x1: 185, y1: 52, x2: 185, y2: 97, lx: 201, ly: 75 },
    { id: 3, a: 'B', b: 'C', x1: 115, y1: 143, x2: 115, y2: 188, lx: 131, ly: 165 },
    { id: 4, a: 'B', b: 'C', x1: 185, y1: 143, x2: 185, y2: 188, lx: 201, ly: 165 },
    { id: 5, a: 'A', b: 'D', x1: 310, y1: 30, x2: 340, y2: 30, lx: 325, ly: 64 },
    { id: 6, a: 'B', b: 'D', x1: 220, y1: 120, x2: 340, y2: 120, lx: 280, ly: 106 },
    { id: 7, a: 'C', b: 'D', x1: 310, y1: 210, x2: 340, y2: 210, lx: 325, ly: 176 }
  ];
  const deg = { A: 0, B: 0, C: 0, D: 0 };
  bridges.forEach(function (b) { deg[b.a] += 1; deg[b.b] += 1; });
  const landName = function (k) { return k + ' · ' + lands[k].sub; };

  let cur = null;
  const crossed = new Set();
  let route = [];
  let showDeg = ctx.level !== 'os';

  const svg = svgBox(ctx, 420, 240, t('Zemljevid: reka, štiri obrežja in sedem mostov', 'Map: river, four land masses and seven bridges'), true);
  svg.appendChild(sv('rect', { x: 0, y: 0, width: 420, height: 240, style: { fill: C.acc, fillOpacity: '0.16' } }));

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

  bridges.forEach(function (b) {
    const hit = sv('line', { x1: b.x1, y1: b.y1, x2: b.x2, y2: b.y2, style: { stroke: 'transparent', strokeWidth: '26', pointerEvents: 'stroke' } });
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
    const g = sv('g', { 'aria-hidden': 'true' }, [
      sv('circle', { cx: d.bx, cy: d.by, r: 12, style: { fill: C.warn, stroke: C.panel, strokeWidth: '2' } }),
      stext(d.bx, d.by, String(deg[k]), { size: 13, weight: 700, fill: C.panel })
    ]);
    svg.appendChild(g);
    badges[k] = g;
  });

  const counter = para({ fontWeight: '700', fontSize: '1.05rem', margin: '8px 0 0' });
  const routeP = para();
  const degP = para();
  const resetBtn = btn(t('Ponastavi', 'Reset'), reset);
  const degBtn = btn(t('Pokaži število mostov na obrežje', 'Show number of bridges per bank'), function () {
    showDeg = !showDeg;
    render();
  });

  function clickLand(k) {
    if (cur === null) {
      cur = k;
      route = [k];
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
      if (crossed.size === bridges.length) {
        s.say(t('Vseh 7 mostov prečkanih!', 'All 7 bridges crossed!'));
      } else {
        const left = bridges.filter(function (x) { return !crossed.has(x.id) && (x.a === cur || x.b === cur); });
        if (left.length === 0) {
          s.say(t('Z obrežja ' + cur + ' ne vodi noben neprečkan most več — konec pri ' + crossed.size + '/7. Poskusi drug začetek in razmisli, zakaj se vedno zatakne!',
            'No uncrossed bridge leaves bank ' + cur + ' — stuck at ' + crossed.size + '/7. Try another start and think about why it always gets stuck!'));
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
    KEYS.forEach(function (k) {
      const here = cur === k;
      landArt[k].shape.style.stroke = here ? C.acc : C.ink;
      landArt[k].shape.style.strokeWidth = here ? '5' : '2';
      landArt[k].g.setAttribute('aria-label', landName(k) + (here ? t(' – tukaj si', ' – you are here') : ''));
      badges[k].style.display = showDeg ? '' : 'none';
    });
    bridges.forEach(function (b) {
      const done = crossed.has(b.id);
      b.art.vis.style.stroke = done ? C.acc : C.ink;
      b.art.vis.style.strokeWidth = done ? '10' : '7';
      b.art.vis.style.strokeDasharray = done ? 'none' : '5 4';
      b.art.num.textContent = done ? '✓' + b.id : String(b.id);
      b.art.g.setAttribute('aria-label',
        t('Most ' + b.id + ': ' + b.a + '–' + b.b, 'Bridge ' + b.id + ': ' + b.a + '–' + b.b) + (done ? t(' (prečkan)', ' (crossed)') : ''));
    });
    setPressed(degBtn, showDeg);
    counter.textContent = t('Prečkano ' + crossed.size + '/7', 'Crossed ' + crossed.size + '/7');
    routeP.textContent = route.length ? t('Pot: ', 'Route: ') + route.join(' → ') : t('Pot: še ni začeta', 'Route: not started');
    degP.textContent = showDeg
      ? t('Mostovi na obrežje: ', 'Bridges per bank: ') + KEYS.map(function (k) { return k + ' = ' + deg[k]; }).join(', ')
      : '';
  }

  s.root.append(svg, counter, routeP, row([resetBtn, degBtn]), degP, s.status);
  render();
  return s.root;
}

/* ------------------------------------------------------------------ */
/* 2. dijkstra_graph                                                   */
/* Note: with the given weights the true optimum is S→A→B→C→T = 7      */
/* (S→A→B→D→T = 8). The lab computes the optimum with Dijkstra so the  */
/* displayed numbers are always mathematically correct.                */
/* ------------------------------------------------------------------ */

function dijkstra(nodes, edges, src, dst) {
  const dist = {};
  const prev = {};
  const done = {};
  nodes.forEach(function (n) { dist[n] = Infinity; });
  dist[src] = 0;
  for (;;) {
    let u = null;
    nodes.forEach(function (n) {
      if (!done[n] && dist[n] < Infinity && (u === null || dist[n] < dist[u])) u = n;
    });
    if (u === null) break;
    done[u] = true;
    edges.forEach(function (e) {
      if (e[0] === u && dist[u] + e[2] < dist[e[1]]) {
        dist[e[1]] = dist[u] + e[2];
        prev[e[1]] = u;
      }
    });
  }
  const path = [];
  let n = dst;
  while (n !== undefined) { path.unshift(n); n = prev[n]; }
  return { dist: dist[dst], path: path };
}

function labDijkstra(ctx) {
  const t = ctx.t;
  const s = shell(ctx,
    t('Najcenejša pot od S do T', 'Cheapest route from S to T'),
    t('Klikaj mesta po enosmernih cestah od S do T in poišči pot z najnižjo skupno ceno.',
      'Click cities along the one-way roads from S to T and find the route with the lowest total cost.'));
  const P = { S: [40, 120], A: [150, 45], B: [150, 195], C: [290, 45], D: [290, 195], T: [382, 120] };
  const NODES = ['S', 'A', 'B', 'C', 'D', 'T'];
  const E = [['S', 'A', 2], ['S', 'B', 5], ['A', 'B', 1], ['A', 'C', 7], ['B', 'D', 2], ['C', 'T', 1], ['D', 'T', 3], ['B', 'C', 3]];
  const R = 23;
  const w = function (u, v) {
    for (let i = 0; i < E.length; i++) if (E[i][0] === u && E[i][1] === v) return E[i][2];
    return null;
  };
  const cost = function (p) { let c = 0; for (let i = 1; i < p.length; i++) c += w(p[i - 1], p[i]); return c; };
  const best = dijkstra(NODES, E, 'S', 'T');
  const NAIVE = ['S', 'A', 'C', 'T'];
  const naiveCost = cost(NAIVE);
  const bestEdges = new Set();
  for (let i = 1; i < best.path.length; i++) bestEdges.add(best.path[i - 1] + '>' + best.path[i]);

  let path = ['S'];
  let showOpt = false;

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
    const lbl = stext(mx, my, String(e[2]), { size: 13, weight: 700 });
    lbl.setAttribute('aria-hidden', 'true');
    svg.appendChild(lbl);
    edgeArt[e[0] + '>' + e[1]] = a;
  });
  const nodeArt = {};
  NODES.forEach(function (k) {
    const circle = sv('circle', { cx: P[k][0], cy: P[k][1], r: R, style: { fill: C.panel, stroke: C.ink, strokeWidth: '2.5' } });
    const label = stext(P[k][0], P[k][1], k, { size: 18, weight: 700 });
    const g = sv('g', {}, [circle, label]);
    svgButton(g, k, function () { clickNode(k); });
    svg.appendChild(g);
    nodeArt[k] = { g: g, circle: circle, label: label };
  });

  const pathP = para({ fontWeight: '700', fontSize: '1.05rem', margin: '8px 0 0' });
  const naiveP = para();
  const optP = para();
  const undoBtn = btn(t('Razveljavi korak', 'Undo step'), function () {
    if (path.length > 1) path.pop();
    s.say(t('Zadnji korak razveljavljen.', 'Last step undone.'));
    render();
  });
  const resetBtn = btn(t('Ponastavi', 'Reset'), function () {
    path = ['S'];
    showOpt = false;
    s.say(t('Ponastavljeno. Začni v S.', 'Reset. Start at S.'));
    render();
  });
  const optBtn = btn(t('Pokaži najcenejšo pot', 'Show cheapest route'), function () {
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
          s.say(t('Odlično! Cena ' + c + ' je najnižja možna — za ' + (naiveCost - c) + ' ceneje od naivne poti (' + naiveCost + ').',
            'Excellent! Cost ' + c + ' is the lowest possible — ' + (naiveCost - c) + ' cheaper than the naive route (' + naiveCost + ').'));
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
    Object.keys(edgeArt).forEach(function (key) {
      const a = edgeArt[key];
      if (inPath.has(key)) { colorArrow(a, C.acc, 5); a.line.style.strokeDasharray = 'none'; }
      else if (showOpt && bestEdges.has(key)) { colorArrow(a, C.warn, 4); a.line.style.strokeDasharray = '8 5'; }
      else { colorArrow(a, C.ink, 2.5); a.line.style.strokeDasharray = 'none'; }
    });
    const last = path[path.length - 1];
    NODES.forEach(function (k) {
      const on = path.indexOf(k) !== -1;
      nodeArt[k].circle.style.fill = on ? C.acc : C.panel;
      nodeArt[k].label.style.fill = on ? C.panel : C.ink;
      nodeArt[k].circle.style.strokeWidth = k === last ? '5' : '2.5';
      nodeArt[k].g.setAttribute('aria-label', t('Mesto ', 'City ') + k + (on ? t(' (na poti)', ' (on route)') : ''));
    });
    pathP.textContent = t('Tvoja pot: ', 'Your route: ') + path.join(' → ') + ' · ' + t('cena: ', 'cost: ') + cost(path);
    naiveP.textContent = t('Naivna pot S → A → C → T (najcenejši prvi korak, nato naravnost proti T): ', 'Naive route S → A → C → T (cheapest first step, then straight toward T): ') + naiveCost;
    optP.textContent = showOpt
      ? t('Najcenejša pot (Dijkstra): ', 'Cheapest route (Dijkstra): ') + best.path.join(' → ') + ' = ' + best.dist
      : t('Najcenejša pot je skrita — poišči jo ali klikni gumb.', 'The cheapest route is hidden — find it or press the button.');
    setPressed(optBtn, showOpt);
  }

  s.root.append(svg, pathP, naiveP, optP, row([undoBtn, resetBtn, optBtn]), s.status);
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
    t('Brezpredponska koda (Huffman)', 'Prefix-free code (Huffman)'),
    t('Vsakemu znaku vpiši kodo iz 0 in 1 ter poskusi doseči čim krajšo povprečno dolžino, ki se še vedno nedvoumno dekodira.',
      'Type a code of 0s and 1s for each symbol and aim for the shortest average length that still decodes unambiguously.'));
  const SYM = [['E', 0.45], ['T', 0.25], ['A', 0.15], ['O', 0.10], ['Z', 0.05]];
  const FIXED = { E: '000', T: '001', A: '010', O: '011', Z: '100' };
  const H = SYM.reduce(function (acc, sp) { return acc - sp[1] * Math.log2(sp[1]); }, 0);
  const TEST = 'ETAE';

  const cellStyle = { padding: '6px', borderBottom: '1px solid ' + C.line, textAlign: 'left', verticalAlign: 'middle' };
  const thead = el('thead', {}, el('tr', {}, [
    el('th', { scope: 'col', text: t('Znak', 'Symbol'), style: cellStyle }),
    el('th', { scope: 'col', text: t('Verjetnost', 'Probability'), style: cellStyle }),
    el('th', { scope: 'col', text: t('Koda', 'Code'), style: cellStyle }),
    el('th', { scope: 'col', text: t('Bitov', 'Bits'), style: cellStyle })
  ]));
  const tbody = el('tbody');
  const inputs = {};
  const lenCells = {};
  SYM.forEach(function (sp) {
    const sym = sp[0];
    const inp = el('input', {
      type: 'text', inputmode: 'numeric', autocomplete: 'off', spellcheck: 'false', maxlength: '10',
      pattern: '[01]*', 'aria-label': t('Koda za znak ', 'Code for symbol ') + sym,
      style: {
        minHeight: '40px', width: '100%', maxWidth: '9em', boxSizing: 'border-box', fontFamily: MONO,
        fontSize: '1rem', padding: '6px 8px', border: '2px solid ' + C.line, borderRadius: '6px',
        background: C.panel, color: C.ink
      }
    });
    inp.value = FIXED[sym];
    inp.addEventListener('input', evaluate);
    inputs[sym] = inp;
    lenCells[sym] = el('td', { style: cellStyle });
    tbody.appendChild(el('tr', {}, [
      el('th', { scope: 'row', text: sym, style: Object.assign({}, cellStyle, { fontFamily: MONO, fontSize: '1.1rem' }) }),
      el('td', { text: pct(sp[1] * 100, 0), style: cellStyle }),
      el('td', { style: cellStyle }, inp),
      lenCells[sym]
    ]));
  });
  const table = el('table', { style: { borderCollapse: 'collapse', width: '100%', minWidth: '0' } }, [thead, tbody]);
  const tableWrap = el('div', { style: { width: '100%', maxWidth: '100%', overflowX: 'auto' } }, table);

  const pA = para();
  const pB = para();
  const pC = para({ fontFamily: 'inherit' });

  const fixedBtn = btn(t('Fiksna 3-bitna koda', 'Fixed 3-bit code'), function () {
    SYM.forEach(function (sp) { inputs[sp[0]].value = FIXED[sp[0]]; });
    evaluate();
  });
  const clearBtn = btn(t('Počisti', 'Clear'), function () {
    SYM.forEach(function (sp) { inputs[sp[0]].value = ''; });
    evaluate();
    inputs.E.focus();
  });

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
        if (ca === cb) pairs.push(t(a + ' in ' + b + ' imata enako kodo (' + ca + ')', a + ' and ' + b + ' share the same code (' + ca + ')'));
        else if (cb.indexOf(ca) === 0) pairs.push(t(a + ' (' + ca + ') je začetek ' + b + ' (' + cb + ')', a + ' (' + ca + ') is a prefix of ' + b + ' (' + cb + ')'));
        else if (ca.indexOf(cb) === 0) pairs.push(t(b + ' (' + cb + ') je začetek ' + a + ' (' + ca + ')', b + ' (' + cb + ') is a prefix of ' + a + ' (' + ca + ')'));
        else continue;
        bad[a] = true;
        bad[b] = true;
      }
    }
    SYM.forEach(function (sp) {
      const sym = sp[0];
      inputs[sym].style.borderColor = bad[sym] ? C.warn : C.line;
      inputs[sym].style.borderWidth = bad[sym] ? '3px' : '2px';
      inputs[sym].setAttribute('aria-invalid', bad[sym] ? 'true' : 'false');
    });

    if (incomplete) {
      pA.textContent = t('(a) Vpiši kodo iz samih 0 in 1 za vsak znak.', '(a) Enter a code made only of 0 and 1 for every symbol.');
    } else if (pairs.length === 0) {
      pA.textContent = t('(a) ✓ Koda je brezpredponska: nobena koda ni začetek druge.', '(a) ✓ The code is prefix-free: no code is the start of another.');
    } else {
      pA.textContent = t('(a) ✗ Ni brezpredponska: ', '(a) ✗ Not prefix-free: ') + pairs.join('; ') + '.';
    }

    if (incomplete) {
      pB.textContent = t('(b) Povprečna dolžina: — (manjkajo kode).', '(b) Average length: — (codes missing).');
      pC.textContent = t('(c) Dekodirni test »' + TEST + '«: — ', '(c) Decoding test "' + TEST + '": — ');
      s.say(t('Dopolni vse kode.', 'Complete all codes.'));
      return;
    }
    const avg = SYM.reduce(function (acc, sp) { return acc + sp[1] * codes[sp[0]].length; }, 0);
    const save = (3 - avg) / 3 * 100;
    pB.textContent = t('(b) Povprečna dolžina: ', '(b) Average length: ') + fmt(avg, 2) + t(' bita/znak · fiksna koda: 3 biti/znak · ', ' bits/symbol · fixed code: 3 bits/symbol · ') +
      (save >= 0 ? t('prihranek: ', 'saving: ') + pct(save, 1) : t('porabi ', 'uses ') + pct(-save, 1) + t(' več', ' more')) +
      t(' · spodnja meja (entropija) ≈ ', ' · lower bound (entropy) ≈ ') + fmt(H, 2);

    const bits = TEST.split('').map(function (c) { return codes[c]; }).join('');
    let buf = '';
    let out = '';
    for (let i = 0; i < bits.length; i++) {
      buf += bits[i];
      for (let k = 0; k < SYM.length; k++) {
        if (codes[SYM[k][0]] === buf) { out += SYM[k][0]; buf = ''; break; }
      }
    }
    if (buf) out += '?';
    const ok = out === TEST;
    pC.textContent = t('(c) Dekodirni test: ', '(c) Decoding test: ') + TEST + ' → ' + bits + ' (' + bits.length + t(' bitov', ' bits') + ') → ' +
      out + (ok ? ' ✓' : ' ✗') + (pairs.length ? t(' — brez brezpredponskosti je branje dvoumno.', ' — without the prefix-free property decoding is ambiguous.') : '');
    if (!pairs.length && ok) {
      s.say(t('Koda deluje: ' + fmt(avg, 2) + ' bita/znak.', 'Code works: ' + fmt(avg, 2) + ' bits/symbol.'));
    } else {
      s.say(t('Koda ni nedvoumna — preveri označena polja.', 'Code is ambiguous — check the highlighted fields.'));
    }
  }

  s.root.append(tableWrap, row([fixedBtn, clearBtn]), pA, pB, pC, s.status);
  evaluate();
  return s.root;
}

/* ------------------------------------------------------------------ */
/* 4. turing_tape                                                      */
/* ------------------------------------------------------------------ */

function labTuring(ctx) {
  const t = ctx.t;
  const s = shell(ctx,
    t('Turingov stroj: isti stroj, druga tabela', 'Turing machine: same machine, different table'),
    t('Izberi program in s Korak ali Zaženi opazuj, kako glava bere, piše in se premika po traku.',
      'Pick a program and use Step or Run to watch the head read, write and move along the tape.'));
  const N = 11;
  const INIT = ['_', '_', '1', '0', '1', '1', '1', '_', '_', '_', '_'];
  const HEAD0 = 2;
  const PROGS = {
    1: {
      name: t('Program 1: obrni vse bite 0↔1', 'Program 1: flip all bits 0↔1'),
      rules: [['q0', '0', '1', 'R', 'q0'], ['q0', '1', '0', 'R', 'q0'], ['q0', '_', '_', 'N', 'H']]
    },
    2: {
      name: t('Program 2: prištej 1 v binarnem', 'Program 2: add 1 in binary'),
      rules: [
        ['q0', '0', '0', 'R', 'q0'], ['q0', '1', '1', 'R', 'q0'], ['q0', '_', '_', 'L', 'q1'],
        ['q1', '1', '0', 'L', 'q1'], ['q1', '0', '1', 'N', 'H'], ['q1', '_', '1', 'N', 'H']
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
    const rect = sv('rect', { x: i * 40 + 1, y: 52, width: 38, height: 44, rx: 3, style: { fill: C.panel, stroke: C.ink, strokeWidth: '2' } });
    const txt = stext(i * 40 + 20, 74, '_', { size: 20, weight: 700 });
    txt.style.fontFamily = MONO;
    const g = sv('g', {}, [rect, txt]);
    const idx = i;
    svgButton(g, '', function () { editCell(idx); });
    svg.appendChild(g);
    cells.push({ g: g, rect: rect, txt: txt });
  }
  const headPoly = sv('polygon', { points: '8,24 32,24 20,46', style: { fill: C.warn } });
  const headTxt = stext(20, 12, 'q0', { size: 13, weight: 700 });
  const headG = sv('g', { 'aria-hidden': 'true' }, [headPoly, headTxt]);
  svg.appendChild(headG);

  const progBtns = {};
  [1, 2].forEach(function (n) {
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

  const cellStyle = { padding: '6px', borderBottom: '1px solid ' + C.line, textAlign: 'left', whiteSpace: 'nowrap' };
  const tbody = el('tbody');
  const table = el('table', { style: { borderCollapse: 'collapse', width: '100%', fontFamily: MONO } }, [
    el('caption', { text: t('Tabela pravil', 'Rule table'), style: { textAlign: 'left', fontWeight: '700', padding: '4px 0', fontFamily: 'inherit' } }),
    el('thead', {}, el('tr', {}, [t('Stanje', 'State'), t('Bere', 'Reads'), t('Zapiše', 'Writes'), t('Premik', 'Move'), t('Novo stanje', 'Next')].map(function (h) {
      return el('th', { scope: 'col', text: h, style: cellStyle });
    }))),
    tbody
  ]);
  const tableWrap = el('div', { style: { width: '100%', maxWidth: '100%', overflowX: 'auto', marginTop: '8px' } }, table);
  let ruleRows = [];
  const infoP = para({ fontWeight: '700' });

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
      s.say(t('Ni pravila za to stanje in simbol — stroj se ustavi.', 'No rule for this state and symbol — the machine halts.'));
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
      s.say(t('Glava je dosegla rob traku — ustavitev.', 'The head reached the end of the tape — halt.'));
    } else if (state === 'H') {
      if (prog === 1) {
        s.say(t('Ustavljeno po ' + steps + ' korakih: vsi biti so obrnjeni.', 'Halted after ' + steps + ' steps: all bits flipped.'));
      } else {
        const b = bitsValue(startTape);
        const a = bitsValue(tape);
        s.say(t('Ustavljeno po ' + steps + ' korakih', 'Halted after ' + steps + ' steps') +
          (a && b ? ': ' + b.s + ' (' + b.v + ') + 1 = ' + a.s + ' (' + a.v + ').' : '.'));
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
    timer = setInterval(function () { if (!step()) stopRun(); }, ctx.reduceMotion ? 800 : 450);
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
    s.say(t('Naložen ' + PROGS[n].name + '. Trak je enak — zamenjala se je le tabela pravil.',
      'Loaded ' + PROGS[n].name + '. Same tape — only the rule table changed.'));
  }

  function editCell(i) {
    if (timer) {
      s.say(t('Najprej ustavi stroj.', 'Stop the machine first.'));
      return;
    }
    const order = ['0', '1', '_'];
    tape[i] = order[(order.indexOf(tape[i]) + 1) % 3];
    if (steps === 0) startTape = tape.slice();
    render();
    s.say(t('Celica ' + (i + 1) + ' je zdaj ' + tape[i] + '.', 'Cell ' + (i + 1) + ' is now ' + tape[i] + '.'));
  }

  function render() {
    for (let i = 0; i < N; i++) {
      const c = cells[i];
      c.txt.textContent = tape[i];
      c.rect.style.stroke = i === head ? C.warn : C.ink;
      c.rect.style.strokeWidth = i === head ? '4' : '2';
      c.g.setAttribute('aria-label', t('Celica ', 'Cell ') + (i + 1) + ': ' + tape[i] + (i === head ? t(' (glava)', ' (head)') : ''));
    }
    headG.setAttribute('transform', 'translate(' + head * 40 + ',0)');
    headTxt.textContent = state === 'H' ? HALT : state;
    const rules = PROGS[prog].rules;
    ruleRows.forEach(function (tr, i) {
      const active = state !== 'H' && rules[i][0] === state && rules[i][1] === tape[head];
      tr.style.background = active ? C.acc : 'transparent';
      tr.style.color = active ? C.panel : C.ink;
      tr.style.fontWeight = active ? '700' : '400';
    });
    [1, 2].forEach(function (n) { setPressed(progBtns[n], n === prog); });
    infoP.textContent = t('Korakov: ', 'Steps: ') + steps + ' · ' + t('stanje: ', 'state: ') + (state === 'H' ? HALT : state) +
      ' · ' + t('trak: ', 'tape: ') + tape.join(' ');
  }

  ctx.onCleanup(stopRun);
  s.root.append(row([progBtns[1], progBtns[2]]), svg, infoP, row([stepBtn, runBtn, resetBtn]), tableWrap, s.status);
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
    t('Prevajalnik: y = (a + b) * c − d', 'Compiler: y = (a + b) * c − d'),
    t('Izberi število registrov in vklopi ali izklopi ponovno uporabo registra ter primerjaj cikle z ročnim zbirnikom.',
      'Choose the number of registers, toggle register reuse, and compare cycles with hand-written assembly.'));
  const spill = t('izlij v pomnilnik', 'spill to memory');
  const CODE = {
    reuse: [
      ['LOAD  R1, a', 'R1 = a'],
      ['ADD   R1, R1, b', 'R1 = a + b'],
      ['MUL   R1, R1, c', 'R1 = (a + b) * c'],
      ['SUB   R1, R1, d', 'R1 = (a + b) * c − d'],
      ['STORE y, R1', 'y = R1']
    ],
    off4: [
      ['LOAD  R1, a', 'R1 = a'],
      ['LOAD  R2, b', 'R2 = b'],
      ['ADD   R3, R1, R2', 'R3 = a + b (' + t('nov register', 'new register') + ')'],
      ['LOAD  R4, c', 'R4 = c'],
      ['STORE s1, R1', t('ni prostega registra → ', 'no free register → ') + spill],
      ['MUL   R1, R3, R4', 'R1 = (a + b) * c'],
      ['STORE s2, R2', spill],
      ['LOAD  R2, d', 'R2 = d'],
      ['STORE s3, R3', spill],
      ['SUB   R3, R1, R2', 'R3 = (a + b) * c − d'],
      ['STORE y, R3', 'y = R3']
    ],
    off2: [
      ['LOAD  R1, a', 'R1 = a'],
      ['LOAD  R2, b', 'R2 = b'],
      ['STORE s1, R1', t('ni 3. registra → ', 'no 3rd register → ') + spill],
      ['ADD   R1, s1, R2', 'R1 = a + b'],
      ['STORE s2, R2', spill],
      ['LOAD  R2, c', 'R2 = c'],
      ['STORE s3, R1', spill],
      ['MUL   R1, s3, R2', 'R1 = (a + b) * c'],
      ['STORE s4, R2', spill],
      ['LOAD  R2, d', 'R2 = d'],
      ['STORE s5, R1', spill],
      ['SUB   R1, s5, R2', 'R1 = (a + b) * c − d'],
      ['STORE y, R1', 'y = R1']
    ]
  };
  const HAND = CODE.reuse;
  const TARGET = 6;
  const MAXC = 13;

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
    fontFamily: MONO, fontSize: '0.85rem', margin: '0', padding: '8px', background: C.panel, color: C.ink,
    border: '1px solid ' + C.line, borderRadius: '6px', overflowX: 'auto', maxWidth: '100%', whiteSpace: 'pre', boxSizing: 'border-box'
  };
  const compPre = el('pre', { tabindex: '0', 'aria-label': t('Ukazi prevajalnika', 'Compiler instructions'), style: preStyle });
  const handPre = el('pre', { tabindex: '0', 'aria-label': t('Ročni zbirnik', 'Hand-written assembly'), style: preStyle, text: fmtLines(HAND) });
  const compHead = el('h4', { style: { margin: '8px 0 4px', fontSize: '1rem' } });
  const colStyle = { flex: '1 1 260px', minWidth: '0', maxWidth: '100%' };
  const cols = el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '12px', width: '100%' } }, [
    el('div', { style: colStyle }, [compHead, compPre]),
    el('div', { style: colStyle }, [el('h4', { text: t('Ročni zbirnik (' + HAND.length + ' ciklov)', 'Hand assembly (' + HAND.length + ' cycles)'), style: { margin: '8px 0 4px', fontSize: '1rem' } }), handPre])
  ]);

  const regBtns = {};
  [2, 4].forEach(function (n) {
    regBtns[n] = btn(n === 2 ? t('2 registra', '2 registers') : t('4 registri', '4 registers'), function () { regs = n; render(); });
  });
  const cbId = ctx.id('cb');
  const cb = el('input', { type: 'checkbox', id: cbId, style: { width: '24px', height: '24px', margin: '0', accentColor: C.acc, flex: '0 0 auto' } });
  cb.addEventListener('change', function () { reuse = cb.checked; render(); });
  const cbLabel = el('label', {
    for: cbId,
    style: { display: 'flex', alignItems: 'center', gap: '8px', minHeight: '40px', cursor: 'pointer', fontWeight: '600', maxWidth: '100%', overflowWrap: 'anywhere' }
  }, [cb, t('Ponovna uporaba registra (rezultat zapiši nazaj v isti register)', 'Register reuse (write the result back into the same register)')]);

  const barComp = makeBar(t('Prevajalnik', 'Compiler'));
  const barHand = makeBar(t('Ročni zbirnik', 'Hand assembly'));
  const explainP = para();
  const legendP = para({ fontSize: '0.9rem' });
  legendP.textContent = t('Poenostavljen model: vsak ukaz = 1 cikel; operand je lahko register ali spremenljivka v pomnilniku; s1…s5 so začasne pomnilniške celice.',
    'Simplified model: each instruction = 1 cycle; an operand may be a register or a memory variable; s1…s5 are temporary memory cells.');

  function render() {
    const key = reuse ? 'reuse' : (regs === 4 ? 'off4' : 'off2');
    const lines = CODE[key];
    const cycles = lines.length;
    const used = new Set();
    lines.forEach(function (l) { (l[0].match(/R\d/g) || []).forEach(function (r) { used.add(r); }); });
    compPre.textContent = fmtLines(lines);
    compHead.textContent = t('Prevajalnik (' + cycles + ' ciklov)', 'Compiler (' + cycles + ' cycles)');
    [2, 4].forEach(function (n) { setPressed(regBtns[n], regs === n); });
    cb.checked = reuse;
    barComp.set(cycles / MAXC, cycles + t(' ciklov', ' cycles') + ' · ' + t('uporabljenih registrov: ', 'registers used: ') + used.size + '/' + regs, cycles <= TARGET ? C.acc : C.warn);
    barHand.set(HAND.length / MAXC, HAND.length + t(' ciklov', ' cycles'), C.acc);
    if (reuse) {
      explainP.textContent = t('Rezultat vsakega koraka ostane v R1, operandi pridejo neposredno iz pomnilnika — dodatni registri tu ne pomagajo, pomaga ponovna uporaba.',
        'Each result stays in R1 and operands come straight from memory — extra registers do not help here, reuse does.');
    } else if (regs === 4) {
      explainP.textContent = t('Vsak vmesni rezultat dobi nov register; ko jih zmanjka, mora prevajalnik izlivati (STORE) v pomnilnik.',
        'Every intermediate value gets a fresh register; when they run out, the compiler must spill (STORE) to memory.');
    } else {
      explainP.textContent = t('Z le 2 registroma in brez ponovne uporabe skoraj vsak korak zahteva izlivanje v pomnilnik.',
        'With only 2 registers and no reuse, almost every step requires a spill to memory.');
    }
    s.say(cycles <= TARGET
      ? t('✓ Cilj dosežen: ' + cycles + ' ≤ ' + TARGET + ' ciklov — enako dobro kot ročni zbirnik.', '✓ Goal reached: ' + cycles + ' ≤ ' + TARGET + ' cycles — as good as hand assembly.')
      : t('✗ ' + cycles + ' ciklov > ' + TARGET + ' — ' + (cycles - HAND.length) + ' več kot ročni zbirnik.', '✗ ' + cycles + ' cycles > ' + TARGET + ' — ' + (cycles - HAND.length) + ' more than hand assembly.'));
  }

  s.root.append(row([regBtns[2], regBtns[4]]), cbLabel, cols, barComp.wrap, barHand.wrap, explainP, legendP, s.status);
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
    t('Delavnica bratov Wright: vzgon in pogon', 'Wright workshop: lift and propulsion'),
    t('Premikaj drsnika in opazuj, kako kot napada spreminja vzgon in upor ter kako velikost propelerja spreminja potrebno moč.',
      'Move the sliders to see how angle of attack changes lift and drag, and how propeller disc size changes the power needed.'));

  /* Part 1: angle of attack */
  const CL = function (a) { return a <= 15 ? 0.2 + 0.09 * a : 1.55 - 0.15 * (a - 15); };
  const CD = function (a) { return 0.02 + 0.0012 * a * a + (a > 15 ? 0.03 * (a - 15) : 0); };
  let alpha = 5;
  let stalled = false;

  const svg1 = svgBox(ctx, 420, 200, t('Krilo v zračnem toku z vektorjema vzgona in upora', 'Wing in airflow with lift and drag vectors'), false);
  [60, 110, 160].forEach(function (y) {
    const a = makeArrow(C.line, 2, 8);
    setArrow(a, 10, y, 80, y);
    svg1.appendChild(a.g);
  });
  svg1.appendChild(stext(45, 185, t('zračni tok', 'airflow'), { size: 11 }));
  const foil = sv('path', { d: 'M120 110 C150 84 250 88 290 110 C250 118 150 122 120 110 Z', style: { fill: C.ink, stroke: C.ink, strokeWidth: '1' } });
  const foilG = sv('g', {}, [foil]);
  svg1.appendChild(foilG);
  const swirl = sv('g', { 'aria-hidden': 'true' }, [
    sv('circle', { cx: 315, cy: 140, r: 10, style: { fill: 'none', stroke: C.warn, strokeWidth: '2.5', strokeDasharray: '6 4' } }),
    sv('circle', { cx: 345, cy: 155, r: 13, style: { fill: 'none', stroke: C.warn, strokeWidth: '2.5', strokeDasharray: '6 4' } }),
    sv('circle', { cx: 378, cy: 145, r: 9, style: { fill: 'none', stroke: C.warn, strokeWidth: '2.5', strokeDasharray: '6 4' } })
  ]);
  svg1.appendChild(swirl);
  const liftArrow = makeArrow(C.acc, 5, 14);
  const dragArrow = makeArrow(C.warn, 5, 12);
  svg1.appendChild(liftArrow.g);
  svg1.appendChild(dragArrow.g);
  const liftLbl = stext(215, 40, t('vzgon', 'lift'), { size: 13, weight: 700, anchor: 'start', fill: C.acc });
  const dragLbl = stext(305, 96, t('upor', 'drag'), { size: 13, weight: 700, anchor: 'start', fill: C.warn });
  const stallLbl = stext(10, 18, t('ZLOM VZGONA!', 'STALL!'), { size: 15, weight: 700, anchor: 'start', fill: C.warn });
  svg1.append(liftLbl, dragLbl, stallLbl);

  const barL = makeBar(t('Vzgon C_L', 'Lift C_L'));
  const barD = makeBar(t('Upor C_D', 'Drag C_D'));
  const ldP = para({ fontWeight: '700' });
  const stallAlert = el('p', { role: 'alert', style: { margin: '6px 0 0', fontWeight: '700', color: C.warn, minHeight: '1.4em', overflowWrap: 'anywhere' } });

  const sl1 = slider(ctx, {
    label: t('Kot napada α', 'Angle of attack α'), min: 0, max: 20, step: 1, value: alpha,
    format: function (v) { return v + '°'; },
    onInput: function (v) { alpha = v; renderWing(); }
  });

  function renderWing() {
    const cl = CL(alpha);
    const cd = CD(alpha);
    foilG.setAttribute('transform', 'rotate(' + alpha + ' 205 110)');
    const ll = 15 + cl * 45;
    setArrow(liftArrow, 205, 104, 205, 104 - ll);
    liftLbl.setAttribute('y', String(r1(Math.max(14, 104 - ll + 8))));
    const dl = cd * 160;
    setArrow(dragArrow, 300, 110, 300 + dl, 110);
    const st = alpha > 15;
    swirl.style.display = st ? '' : 'none';
    stallLbl.style.display = st ? '' : 'none';
    barL.set(cl / 1.6, fmt(cl, 2), C.acc);
    barD.set(cd / 0.7, fmt(cd, 2), C.warn);
    ldP.textContent = t('Razmerje vzgon/upor L/D ≈ ', 'Lift-to-drag ratio L/D ≈ ') + fmt(cl / cd, 1);
    if (st !== stalled) {
      stalled = st;
      stallAlert.textContent = st
        ? t('Pozor: nad 15° se tok odlepi od krila — vzgon pade, upor naraste!', 'Warning: above 15° the flow separates from the wing — lift drops, drag rises!')
        : '';
    }
  }

  /* Part 2: propeller disc area */
  const T = 400;
  const RHO = 1.225;
  const power = function (A) { return Math.pow(T, 1.5) / Math.sqrt(2 * RHO * A); };
  const vel = function (A) { return Math.sqrt(T / (2 * RHO * A)); };
  const PMAX = power(0.5);
  let area = 2.0;

  const svg2 = svgBox(ctx, 420, 200, t('Prerez toka skozi propeler', 'Stream tube through a propeller'), false);
  const tube = sv('path', { style: { fill: C.acc, fillOpacity: '0.15', stroke: C.acc, strokeWidth: '2' } });
  const disc = sv('line', { x1: 140, x2: 140, style: { stroke: C.ink, strokeWidth: '7', strokeLinecap: 'round' } });
  const vDisc = makeArrow(C.ink, 3, 10);
  const vWake = makeArrow(C.warn, 3, 10);
  const vLbl = stext(150, 88, 'v', { size: 13, weight: 700, anchor: 'start' });
  const wLbl = stext(262, 88, '2v', { size: 13, weight: 700, anchor: 'start', fill: C.warn });
  const pTxt = stext(10, 186, '', { size: 14, weight: 700, anchor: 'start' });
  svg2.append(tube, disc, vDisc.g, vWake.g, vLbl, wLbl, pTxt);

  const barP = makeBar(t('Idealna moč P', 'Ideal power P'));
  const propP = para();
  const formulaP = para({ fontSize: '0.9rem' });
  formulaP.textContent = 'P = T^(3/2) / √(2ρA) · T = 400 N · ρ = ' + fmt(RHO, 3) + ' kg/m³';

  const sl2 = slider(ctx, {
    label: t('Prebrisana površina propelerja A', 'Propeller disc area A'), min: 0.5, max: 5, step: 0.1, value: area,
    format: function (v) { return fmt(v, 1) + ' m²'; },
    onInput: function (v) { area = v; renderProp(true); }
  });

  function renderProp(announce) {
    const P = power(area);
    const v = vel(area);
    const D = Math.sqrt(4 * area / Math.PI);
    const h = D * 55;
    const cy = 100;
    const up = h * 0.707;
    const dn = h * 0.354;
    tube.setAttribute('d',
      'M10 ' + r1(cy - up) + ' C80 ' + r1(cy - up) + ' 110 ' + r1(cy - h / 2) + ' 140 ' + r1(cy - h / 2) +
      ' C200 ' + r1(cy - h / 2) + ' 260 ' + r1(cy - dn) + ' 410 ' + r1(cy - dn) +
      ' L410 ' + r1(cy + dn) + ' C260 ' + r1(cy + dn) + ' 200 ' + r1(cy + h / 2) + ' 140 ' + r1(cy + h / 2) +
      ' C110 ' + r1(cy + h / 2) + ' 80 ' + r1(cy + up) + ' 10 ' + r1(cy + up) + ' Z');
    disc.setAttribute('y1', String(r1(cy - h / 2)));
    disc.setAttribute('y2', String(r1(cy + h / 2)));
    setArrow(vDisc, 150, cy, 150 + v * 4, cy);
    setArrow(vWake, 262, cy + 14, 262 + 2 * v * 4, cy + 14);
    vLbl.setAttribute('y', String(r1(cy - 12)));
    wLbl.setAttribute('y', String(r1(cy - 2)));
    pTxt.textContent = 'P ≈ ' + fmt(P / 1000, 2) + ' kW';
    barP.set(P / PMAX, fmt(P / 1000, 2) + ' kW', P / PMAX > 0.6 ? C.warn : C.acc);
    propP.textContent = 'A = ' + fmt(area, 1) + ' m² · v ' + t('(skozi disk)', '(through disc)') + ' ≈ ' + fmt(v, 1) + ' m/s · ' +
      t('curek za propelerjem ≈ ', 'wake jet ≈ ') + fmt(2 * v, 1) + ' m/s · ' +
      t('najmanjši disk (0,5 m²) bi porabil ', 'the smallest disc (0.5 m²) would need ') + fmt(PMAX / P, 2) + t('-krat več moči.', '× more power.');
    if (announce) {
      s.say(t('Večja površina pospeši več zraka počasneje: enak potisk z manj izgubljene kinetične energije → manjša moč.',
        'A larger disc accelerates more air more slowly: same thrust with less kinetic energy wasted → less power.'));
    }
  }

  s.root.append(subhead(t('1) Kot napada', '1) Angle of attack')), svg1, sl1.wrap, barL.wrap, barD.wrap, ldP, stallAlert,
    subhead(t('2) Površina propelerja pri potisku 400 N', '2) Propeller area at 400 N thrust')), svg2, sl2.wrap, barP.wrap, propP, formulaP, s.status);
  renderWing();
  renderProp(false);
  return s.root;
}

/* ------------------------------------------------------------------ */
/* 7. faraday_flux                                                     */
/* ------------------------------------------------------------------ */

function labFaraday(ctx) {
  const t = ctx.t;
  const fmt = ctx.fmt;
  const s = shell(ctx,
    t('Faradayev poskus: magnet in tuljava', 'Faraday’s experiment: magnet and coil'),
    t('Premikaj magnet z drsnikom ali gumbom in opazuj galvanometer: tok teče le, dokler se magnet premika.',
      'Move the magnet with the slider or button and watch the galvanometer: current flows only while the magnet moves.'));
  let pos = 20;
  let lastPos = 20;
  let vel = 0;
  let needle = 0;
  let anim = null;
  let moving = false;
  const GX = 150;
  const GY = 222;

  const svg = svgBox(ctx, 420, 240, t('Magnet, tuljava in galvanometer', 'Magnet, coil and galvanometer'), false);
  svg.appendChild(sv('line', { x1: 10, y1: 80, x2: 300, y2: 80, style: { stroke: C.line, strokeWidth: '2', strokeDasharray: '6 5' } }));
  for (let i = 0; i < 7; i++) {
    svg.appendChild(sv('ellipse', { cx: 312 + i * 13, cy: 80, rx: 7, ry: 34, style: { fill: 'none', stroke: C.acc, strokeWidth: '3' } }));
  }
  svg.appendChild(stext(351, 30, t('tuljava', 'coil'), { size: 12, weight: 700 }));
  svg.appendChild(sv('polyline', { points: '312,114 312,200 214,200', style: { fill: 'none', stroke: C.ink, strokeWidth: '2' } }));
  svg.appendChild(sv('polyline', { points: '390,114 390,234 ' + GX + ',234 ' + GX + ',228', style: { fill: 'none', stroke: C.ink, strokeWidth: '2' } }));
  const magnet = sv('g', {}, [
    sv('rect', { x: 0, y: -15, width: 40, height: 30, style: { fill: C.acc } }),
    sv('rect', { x: 40, y: -15, width: 40, height: 30, style: { fill: C.warn } }),
    stext(20, 0, 'S', { size: 15, weight: 700, fill: C.panel }),
    stext(60, 0, 'N', { size: 15, weight: 700, fill: C.panel })
  ]);
  svg.appendChild(magnet);
  svg.appendChild(sv('path', { d: 'M' + (GX - 58) + ' ' + GY + ' A58 58 0 0 1 ' + (GX + 58) + ' ' + GY + ' Z', style: { fill: C.panel, stroke: C.ink, strokeWidth: '3' } }));
  [-60, -30, 0, 30, 60].forEach(function (a) {
    const rad = a * Math.PI / 180;
    svg.appendChild(sv('line', {
      x1: r1(GX + 48 * Math.sin(rad)), y1: r1(GY - 48 * Math.cos(rad)),
      x2: r1(GX + 57 * Math.sin(rad)), y2: r1(GY - 57 * Math.cos(rad)),
      style: { stroke: C.ink, strokeWidth: a === 0 ? '3' : '2' }
    }));
  });
  svg.appendChild(stext(GX - 66, GY - 10, '−', { size: 16, weight: 700 }));
  svg.appendChild(stext(GX, GY - 68, '0', { size: 13, weight: 700 }));
  svg.appendChild(stext(GX + 66, GY - 10, '+', { size: 16, weight: 700 }));
  svg.appendChild(stext(GX, GY - 18, 'G', { size: 13, weight: 700 }));
  const needleLine = sv('line', { x1: GX, y1: GY, x2: GX, y2: GY - 50, style: { stroke: C.warn, strokeWidth: '4', strokeLinecap: 'round' } });
  svg.appendChild(needleLine);
  svg.appendChild(sv('circle', { cx: GX, cy: GY, r: 5, style: { fill: C.ink } }));
  const velTxt = stext(10, 18, '', { size: 13, weight: 700, anchor: 'start' });
  const curTxt = stext(230, 160, '', { size: 13, weight: 700, anchor: 'start' });
  svg.append(velTxt, curTxt);

  const sl = slider(ctx, {
    label: t('Položaj magneta', 'Magnet position'), min: 0, max: 100, step: 1, value: pos,
    format: function (v) { return String(v); },
    onInput: function (v) { anim = null; pos = v; }
  });
  const fastBtn = btn(t('Premakni hitro', 'Move fast'), function () {
    anim = { from: pos, to: pos < 50 ? 100 : 0, start: null, dur: 300 };
  });
  const stillBtn = btn(t('Pusti pri miru', 'Leave still'), function () {
    anim = null;
    s.say(t('Magnet miruje — opazuj, kako se igla vrne na 0.', 'The magnet is at rest — watch the needle return to 0.'));
  });

  let elapsed = 0;
  const loop = makeLoop(ctx, function (dt) {
    elapsed += dt;
    if (anim) {
      if (anim.start === null) anim.start = elapsed;
      const f = clamp((elapsed - anim.start) * 1000 / anim.dur, 0, 1);
      pos = anim.from + (anim.to - anim.from) * f;
      sl.show(Math.round(pos));
      if (f >= 1) anim = null;
    }
    if (dt > 0) {
      const raw = (pos - lastPos) / dt;
      lastPos = pos;
      vel += (raw - vel) * Math.min(1, dt * 10);
      if (Math.abs(vel) < 0.05) vel = 0;
      const target = clamp(-vel * 0.25, -75, 75);
      needle += (target - needle) * Math.min(1, dt * 14);
      if (Math.abs(needle) < 0.05 && target === 0) needle = 0;
    }
    magnet.setAttribute('transform', 'translate(' + r1(10 + pos * 2.8) + ',80)');
    needleLine.setAttribute('transform', 'rotate(' + r1(needle) + ' ' + GX + ' ' + GY + ')');
    velTxt.textContent = 'Δx/Δt ≈ ' + fmt(vel, 0) + ' /s';
    curTxt.textContent = 'I ∝ ' + fmt(-needle / 75, 2);
    if (!moving && Math.abs(vel) > 5) {
      moving = true;
      s.say(t('Magnet se giblje → magnetni pretok skozi tuljavo se spreminja → inducirani tok, igla se odkloni.',
        'The magnet moves → the magnetic flux through the coil changes → induced current, the needle deflects.'));
    } else if (moving && Math.abs(vel) < 1) {
      moving = false;
      s.say(t('Magnet miruje → pretok se ne spreminja → ni toka, igla se vrne na 0.',
        'The magnet is at rest → the flux does not change → no current, the needle returns to 0.'));
    }
  });

  s.root.append(svg, sl.wrap, row([fastBtn, stillBtn]), s.status);
  magnet.setAttribute('transform', 'translate(' + r1(10 + pos * 2.8) + ',80)');
  velTxt.textContent = 'Δx/Δt ≈ 0 /s';
  curTxt.textContent = 'I ∝ 0';
  loop.start();
  return s.root;
}

/* ------------------------------------------------------------------ */
/* 8. viscous_shear                                                    */
/* ------------------------------------------------------------------ */

function labViscous(ctx) {
  const t = ctx.t;
  const fmt = ctx.fmt;
  const s = shell(ctx,
    t('Viskoznost: hitrostni profil v cevi', 'Viscosity: velocity profile in a pipe'),
    t('Premikaj drsnik viskoznosti in primerjaj, kako hitro tečejo plasti tekočine ob steni in v sredini.',
      'Move the viscosity slider and compare how fast the fluid layers flow near the wall and in the middle.'));
  const NL = 9;
  const CY = 110;
  const RH = 80;
  const X0 = 30;
  const SCALE = 150;
  let mu = 0;
  let phase = 0;
  const layers = [];
  for (let i = 0; i < NL; i++) layers.push(-1 + (2 * i + 1) / NL);
  const vOf = function (r) { return mu === 0 ? 1 : 1.5 * (1 - r * r); };

  const svg = svgBox(ctx, 420, 220, t('Vzdolžni prerez cevi s puščicami hitrosti plasti', 'Longitudinal pipe section with layer velocity arrows'), false);
  svg.appendChild(sv('rect', { x: 10, y: 30, width: 400, height: 160, style: { fill: C.acc, fillOpacity: '0.08' } }));
  const shearLines = [];
  for (let k = 1; k < NL; k++) {
    const rb = -1 + 2 * k / NL;
    const ln = sv('line', { x1: 20, y1: r1(CY + rb * RH), x2: 410, y2: r1(CY + rb * RH), style: { stroke: C.warn } });
    svg.appendChild(ln);
    shearLines.push({ rb: rb, ln: ln });
  }
  [30, 190].forEach(function (y) {
    svg.appendChild(sv('line', { x1: 10, y1: y, x2: 410, y2: y, style: { stroke: C.ink, strokeWidth: '6' } }));
    for (let x = 20; x < 410; x += 24) {
      const dy = y === 30 ? -8 : 8;
      svg.appendChild(sv('line', { x1: x, y1: y + dy / 2, x2: x + 8, y2: y + dy * 1.5, style: { stroke: C.ink, strokeWidth: '1.5' } }));
    }
  });
  svg.appendChild(sv('line', { x1: 290, y1: 34, x2: 290, y2: 186, style: { stroke: C.line, strokeWidth: '1.5', strokeDasharray: '4 4' } }));
  const profile = sv('polyline', { style: { fill: 'none', stroke: C.ink, strokeWidth: '2', strokeDasharray: '6 4' } });
  svg.appendChild(profile);
  const arrows = layers.map(function () {
    const a = makeArrow(C.acc, 3, 9);
    svg.appendChild(a.g);
    return a;
  });
  const tracers = [];
  layers.forEach(function (r, i) {
    [0, 52].forEach(function (off) {
      const c = sv('circle', { cx: 300, cy: r1(CY + r * RH), r: 4, style: { fill: C.ink } });
      svg.appendChild(c);
      tracers.push({ c: c, r: r, off: off + i * 7 });
    });
  });
  const wallTop = stext(150, 12, '', { size: 12, weight: 700 });
  const wallBot = stext(150, 208, '', { size: 12, weight: 700 });
  svg.append(wallTop, wallBot);

  const infoP = para({ fontWeight: '700' });
  const shearP = para();
  const legendP = para({ fontSize: '0.9rem' });
  legendP.textContent = t('Puščice: hitrost plasti · rdeče črte med plastmi: strižna sila (debelejša = večja) · desno: delci, ki jih nosi tok.',
    'Arrows: layer speed · red lines between layers: shear force (thicker = larger) · right: particles carried by the flow.');

  const sl = slider(ctx, {
    label: t('Viskoznost μ', 'Viscosity μ'), min: 0, max: 10, step: 1, value: mu,
    format: function (v) { return v === 0 ? t('0 – idealna tekočina', '0 – ideal fluid') : v + t(' – realna tekočina', ' – real fluid'); },
    onInput: function (v) { mu = v; render(true); }
  });

  function placeTracers() {
    tracers.forEach(function (tr) {
      const x = 300 + ((phase * 60 * vOf(tr.r) + tr.off) % 105);
      tr.c.setAttribute('cx', String(r1(x)));
    });
  }

  function render(announce) {
    const pts = [];
    if (mu > 0) pts.push(X0 + ',' + (CY - RH));
    else pts.push((X0 + SCALE) + ',' + (CY - RH));
    layers.forEach(function (r, i) {
      const v = vOf(r);
      const y = CY + r * RH;
      setArrow(arrows[i], X0, y, X0 + v * SCALE, y);
      pts.push(r1(X0 + v * SCALE) + ',' + r1(y));
    });
    if (mu > 0) pts.push(X0 + ',' + (CY + RH));
    else pts.push((X0 + SCALE) + ',' + (CY + RH));
    profile.setAttribute('points', pts.join(' '));
    shearLines.forEach(function (sl0) {
      const tn = mu === 0 ? 0 : (3 * mu * Math.abs(sl0.rb)) / 30;
      sl0.ln.style.display = tn > 0.005 ? '' : 'none';
      sl0.ln.style.strokeWidth = String(r1(0.5 + tn * 5));
      sl0.ln.style.strokeOpacity = String(r1(0.3 + 0.7 * tn));
    });
    const wallMsg = mu === 0 ? t('ob steni: zdrs, ni oprijema', 'at the wall: slip, no grip') : t('ob steni: v = 0 (oprijem)', 'at the wall: v = 0 (no-slip)');
    wallTop.textContent = wallMsg;
    wallBot.textContent = wallMsg;
    if (mu === 0) {
      infoP.textContent = t('Idealna tekočina: vse plasti tečejo enako hitro (v = 1).', 'Ideal fluid: all layers flow equally fast (v = 1).');
      shearP.textContent = t('Strižna sila med plastmi: 0 — plasti drsijo druga ob drugi brez trenja.', 'Shear force between layers: 0 — layers slide past each other without friction.');
    } else {
      infoP.textContent = t('Realna tekočina: parabolični profil — v sredini v = 1,5, ob steni v = 0 (enak povprečni pretok).',
        'Real fluid: parabolic profile — v = 1.5 in the middle, v = 0 at the wall (same mean flow).');
      shearP.textContent = t('Strižna napetost ob steni τ ≈ 3·μ = ', 'Wall shear stress τ ≈ 3·μ = ') + fmt(3 * mu, 0) +
        t(' (rel. enote), v sredini 0 · za enak pretok potrebuješ ', ' (rel. units), 0 in the middle · the same flow needs ') + mu +
        t('-krat večji tlačni padec kot pri μ = 1.', '× the pressure drop of μ = 1.');
    }
    if (announce) s.say(infoP.textContent);
    placeTracers();
  }

  if (!ctx.reduceMotion) {
    const loop = makeLoop(ctx, function (dt) {
      phase += dt;
      if (phase > 1000) phase = 0;
      placeTracers();
    });
    loop.start();
  }

  s.root.append(svg, sl.wrap, infoP, shearP, legendP, s.status);
  render(false);
  return s.root;
}

/* ------------------------------------------------------------------ */
/* 9. rotating_field                                                   */
/* Note: with I_y = sin(θ + φ) the field would ROTATE at φ = 0° and    */
/* only oscillate at φ = 90° — the opposite of the intended lesson.    */
/* The lab therefore uses I_y = cos(θ − φ): φ = 0° → in phase           */
/* (oscillation along the diagonal), φ = 90° → I_y = sin θ (rotation). */
/* ------------------------------------------------------------------ */

function labRotating(ctx) {
  const t = ctx.t;
  const fmt = ctx.fmt;
  const s = shell(ctx,
    t('Vrtilno magnetno polje', 'Rotating magnetic field'),
    t('Spreminjaj kot θ ali pritisni Predvajaj in primerjaj fazni zamik φ = 0° in φ = 90° med tokovoma v pravokotnih tuljavah.',
      'Change angle θ or press Play and compare phase shift φ = 0° and φ = 90° between the currents in the two perpendicular coils.'));
  const CX = 210;
  const CY = 120;
  const K = 75;
  let theta = 0;
  let phi = 0;
  let playing = false;

  const svg = svgBox(ctx, 420, 240, t('Dve pravokotni tuljavi in vektor magnetnega polja', 'Two perpendicular coils and the magnetic field vector'), false);
  svg.appendChild(sv('circle', { cx: CX, cy: CY, r: K, style: { fill: 'none', stroke: C.line, strokeWidth: '1', strokeDasharray: '3 4' } }));
  svg.appendChild(sv('line', { x1: 70, y1: CY, x2: 350, y2: CY, style: { stroke: C.line, strokeWidth: '1' } }));
  svg.appendChild(sv('line', { x1: CX, y1: 30, x2: CX, y2: 210, style: { stroke: C.line, strokeWidth: '1' } }));
  const coils = {
    xL: sv('rect', { x: 40, y: 95, width: 24, height: 50, rx: 4 }),
    xR: sv('rect', { x: 356, y: 95, width: 24, height: 50, rx: 4 }),
    yT: sv('rect', { x: 185, y: 4, width: 50, height: 22, rx: 4 }),
    yB: sv('rect', { x: 185, y: 214, width: 50, height: 22, rx: 4 })
  };
  Object.keys(coils).forEach(function (k) {
    setStyle(coils[k], { stroke: C.ink, strokeWidth: '2' });
    svg.appendChild(coils[k]);
  });
  svg.appendChild(stext(52, 160, 'X', { size: 13, weight: 700 }));
  svg.appendChild(stext(368, 160, 'X', { size: 13, weight: 700 }));
  svg.appendChild(stext(250, 15, 'Y', { size: 13, weight: 700, anchor: 'start' }));
  svg.appendChild(stext(250, 225, 'Y', { size: 13, weight: 700, anchor: 'start' }));
  const locus = sv('polyline', { style: { fill: 'none', stroke: C.ink, strokeWidth: '2', strokeOpacity: '0.55', strokeDasharray: '2 5', strokeLinecap: 'round' } });
  svg.appendChild(locus);
  const vec = makeArrow(C.acc, 6, 16);
  svg.appendChild(vec.g);
  svg.appendChild(sv('circle', { cx: CX, cy: CY, r: 5, style: { fill: C.ink } }));
  svg.appendChild(stext(16, 20, 'B', { size: 15, weight: 700, anchor: 'start', fill: C.acc }));

  const infoP = para({ fontWeight: '700' });
  const formulaP = para({ fontFamily: MONO, fontSize: '0.95rem' });

  const sl = slider(ctx, {
    label: t('Fazni kot θ', 'Phase angle θ'), min: 0, max: 360, step: 1, value: 0,
    format: function (v) { return v + '°'; },
    onInput: function (v) { theta = v; render(); }
  });

  const playBtn = btn(t('Predvajaj', 'Play'), function () {
    playing = !playing;
    if (playing) loop.start(); else loop.stop();
    playBtn.textContent = playing ? t('Ustavi', 'Stop') : t('Predvajaj', 'Play');
    setPressed(playBtn, playing);
  });
  setPressed(playBtn, false);
  const phiBtns = {};
  [0, 90].forEach(function (p) {
    phiBtns[p] = btn('φ = ' + p + '°', function () { setPhi(p); });
  });

  const loop = makeLoop(ctx, function (dt) {
    theta = (theta + dt * 90) % 360;
    sl.show(Math.round(theta) % 360);
    render();
  });

  function setPhi(p) {
    phi = p;
    s.say(p === 0
      ? t('φ = 0°: tokova sta v fazi — polje le niha naprej in nazaj po diagonali in vmes pade na 0.',
        'φ = 0°: currents in phase — the field only swings back and forth along the diagonal and passes through 0.')
      : t('φ = 90°: tokova sta zamaknjena za četrt periode — polje ima stalno jakost in se enakomerno vrti za 360°, brez ščetk in komutatorja.',
        'φ = 90°: currents a quarter period apart — the field keeps constant strength and turns smoothly through 360°, with no brushes or commutator.'));
    render();
  }

  function coilStyle(rect, I) {
    rect.style.fill = I >= 0 ? C.acc : C.warn;
    rect.style.fillOpacity = String(r1(0.12 + 0.88 * Math.abs(I)));
  }

  function render() {
    const rad = theta * Math.PI / 180;
    const ph = phi * Math.PI / 180;
    const ix = Math.cos(rad);
    const iy = Math.cos(rad - ph);
    coilStyle(coils.xL, ix);
    coilStyle(coils.xR, ix);
    coilStyle(coils.yT, iy);
    coilStyle(coils.yB, iy);
    setArrow(vec, CX, CY, CX + K * ix, CY - K * iy);
    const pts = [];
    for (let a = 0; a <= 360; a += 6) {
      const ar = a * Math.PI / 180;
      pts.push(r1(CX + K * Math.cos(ar)) + ',' + r1(CY - K * Math.cos(ar - ph)));
    }
    locus.setAttribute('points', pts.join(' '));
    const mag = Math.hypot(ix, iy);
    let dir = Math.atan2(iy, ix) * 180 / Math.PI;
    if (dir < 0) dir += 360;
    infoP.textContent = 'I_x = ' + fmt(ix, 2) + ' · I_y = ' + fmt(iy, 2) + ' · |B| = ' + fmt(mag, 2) + ' · ' +
      t('smer B = ', 'direction of B = ') + (mag < 0.01 ? '—' : fmt(dir, 0) + '°');
    formulaP.textContent = 'I_x = cos θ,  I_y = cos(θ − φ)' + (phi === 90 ? '  →  I_y = sin θ' : '  →  I_y = cos θ');
    [0, 90].forEach(function (p) { setPressed(phiBtns[p], phi === p); });
  }

  s.root.append(svg, sl.wrap, row([playBtn, phiBtns[0], phiBtns[90]]), infoP, formulaP, s.status);
  render();
  return s.root;
}
