// 8zTSP Independent 0-Float O(N) TSPLIB + .tour Verifier UI & 60 FPS Canvas Zoom Viewer
// Supports EUC_2D, EUC_3D, CEIL_2D, drag-and-drop .tsp/.tour (including .gz), built-in samples,
// intentional corruption FAIL test, TOP-K seam highlighting & click-to-zoom, and SL+EN locale sync.
import {
  verifyTourZeroFloat,
  formatBigIntGrouped,
} from './tsp-verifier-core.mjs';

const COPY = {
  en: {
    kicker: '0-FLOAT INDEPENDENT VERIFIER · O(N) BIGINT · CLIENT-SIDE',
    title: 'TSPLIB + .tour Independent Verifier & Seam Zoom Viewer',
    lead: 'Drop any TSPLIB (.tsp) and tour (.tour / .tour.gz) files, or load a built-in verified instance in one click. Every city bijection (1..N exactly once) and every EUC_2D / EUC_3D / CEIL_2D edge length is verified strictly in 0-Float BigInt integer arithmetic with exact squared-threshold checks and SHA-256 tour fingerprinting.',
    sampleNu: 'Load nu3496 (96,132 · Optimum)',
    sampleSi: 'Load si6035 (8,728,254 m)',
    sample3d: 'Load 3D Demo (EUC_3D)',
    sampleCeil: 'Load CEIL_2D Demo',
    corruptBtn: 'Test Corrupted Tour (FAIL)',
    tspDrop: '1. Instance file (.tsp / .tsp.gz)',
    tourDrop: '2. Tour file (.tour / .tour.gz)',
    noFile: 'Drop a file here or choose from disk',
    topKLabel: 'Highlight TOP-K seams:',
    verifyBtn: 'Verify Tour (0-Float)',
    idleBadge: 'READY',
    idleMsg: 'Select a built-in verified tour above or drop your own .tsp and .tour files.',
    runningBadge: 'VERIFYING…',
    runningMsg: 'Running O(N) bijection check and exact 0-Float BigInt distance verification…',
    passBadge: 'PASS ✓',
    failBadge: 'FAIL ✕',
    kpiLength: 'Exact Length (0-Float)',
    kpiBijection: 'Permutation Bijection',
    kpiMetric: 'Metric & Precision',
    kpiTime: 'O(N) Verification',
    bijectionOk: (n) => `${n} / ${n} · 0 dup · 0 miss`,
    bijectionFail: (d, m, o) => `dup ${d} · miss ${m} · range ${o}`,
    scaleNote: (s) => `BigInt scale 10^${s} · 0 floats`,
    shaLabel: '.tour SHA-256:',
    copySha: 'Copy SHA-256',
    copiedSha: 'Copied ✓',
    zoomIn: 'Zoom +',
    zoomOut: 'Zoom −',
    resetView: 'Fit Map',
    toggleSeams: 'TOP-K Seams',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Close',
    rotate3d: 'Rotate 3D',
    canvasAria: 'Interactive tour map with TOP-K longest edges highlighted',
    canvasHint: 'Wheel / pinch to zoom · Drag to pan · Click any TOP-K seam row to zoom directly to it · Keys: + / − / 0 / Arrows.',
    canvasHint3d: 'EUC_3D projection · Drag to pan or toggle Rotate 3D · Wheel / pinch to zoom · Click any TOP-K seam row to inspect.',
    seamsTitle: 'TOP-K Longest Edges / Seams',
    seamsSub: 'Ranked strictly by exact BigInt edge length. Click a row to focus the Canvas.',
    diagTitle: 'Permutation Failure Diagnostics',
    diagSub: 'Exact defects detected in O(N) before accepting the tour:',
    colRank: '#',
    colEdge: 'Cities (u → v)',
    colLen: 'Length',
    colShare: 'Share',
    colJump: 'Inspect',
    focusBtn: 'Zoom',
    passSummary: (name, n, len, metric) => `Verified valid Hamiltonian tour for ${name}: all ${n} cities visited exactly once; exact ${metric} length = ${len} (0-Float BigInt).`,
    corruptNote: 'Synthetic corruption applied: duplicated city #1 and omitted another city to verify strict FAIL rejection.',
    errNeedBoth: 'Please load both a .tsp instance file and a .tour file first.',
    errFetch: (u, s) => `Could not load built-in file ${u} (HTTP ${s}).`,
  },
  sl: {
    kicker: '0-FLOAT NEODVISNI VERIFIKATOR · O(N) BIGINT · V BRSKALNIKU',
    title: 'TSPLIB + .tour neodvisni verifikator in Canvas pregledovalnik šivov',
    lead: 'Spusti poljubni datoteki TSPLIB (.tsp) in ture (.tour / .tour.gz) ali z enim klikom naloži vgrajeno preverjeno instanco. Bijekcija mest (1..N natanko enkrat) in vsaka dolžina roba EUC_2D / EUC_3D / CEIL_2D se preverita strogo v celoštevilski 0-Float BigInt aritmetiki z eksaktnim kvadratnim pragom ter SHA-256 prstnim odtisom ture.',
    sampleNu: 'Naloži nu3496 (96.132 · optimum)',
    sampleSi: 'Naloži si6035 (8.728.254 m)',
    sample3d: 'Naloži 3D demo (EUC_3D)',
    sampleCeil: 'Naloži CEIL_2D demo',
    corruptBtn: 'Testiraj pokvarjeno turo (FAIL)',
    tspDrop: '1. Datoteka instance (.tsp / .tsp.gz)',
    tourDrop: '2. Datoteka ture (.tour / .tour.gz)',
    noFile: 'Spusti datoteko sem ali jo izberi z diska',
    topKLabel: 'Označi TOP-K šivov:',
    verifyBtn: 'Preveri turo (0-Float)',
    idleBadge: 'PRIPRAVLJEN',
    idleMsg: 'Izberi vgrajeni vzorec zgoraj ali spusti svoji datoteki .tsp in .tour.',
    runningBadge: 'PREVERJAM …',
    runningMsg: 'Izvajam O(N) preverjanje bijekcije in eksaktni 0-Float BigInt izračun dolžine …',
    passBadge: 'PASS ✓',
    failBadge: 'FAIL ✕',
    kpiLength: 'Eksaktna dolžina (0-Float)',
    kpiBijection: 'Bijekcija permutacije',
    kpiMetric: 'Metrika in natančnost',
    kpiTime: 'O(N) verifikacija',
    bijectionOk: (n) => `${n} / ${n} · 0 duplikatov · 0 manjkajočih`,
    bijectionFail: (d, m, o) => `dupl. ${d} · manjk. ${m} · obseg ${o}`,
    scaleNote: (s) => `BigInt skala 10^${s} · 0 floatov`,
    shaLabel: '.tour SHA-256:',
    copySha: 'Kopiraj SHA-256',
    copiedSha: 'Kopirano ✓',
    zoomIn: 'Povečaj +',
    zoomOut: 'Pomanjšaj −',
    resetView: 'Cel zemljevid',
    toggleSeams: 'TOP-K šivi',
    fullscreen: 'Cel zaslon',
    exitFullscreen: 'Zapri',
    rotate3d: 'Zavrti 3D',
    canvasAria: 'Interaktivni zemljevid ture z označenimi TOP-K najdaljšimi robovi',
    canvasHint: 'Kolešček / ščip za povečavo · Povleci za premik · Klik na vrstico TOP-K približa šiv · Tipke: + / − / 0 / puščice.',
    canvasHint3d: 'Projekcija EUC_3D · Povleci za premik ali vklopi Zavrti 3D · Kolešček za povečavo · Klik na vrstico TOP-K približa rob.',
    seamsTitle: 'TOP-K najdaljših robov / šivov',
    seamsSub: 'Razvrščeno strogo po eksaktni BigInt dolžini roba. Klik na vrstico približa Canvas.',
    diagTitle: 'Diagnostika napak permutacije',
    diagSub: 'Natančne napake, zaznane v O(N) pred sprejemom ture:',
    colRank: '#',
    colEdge: 'Mesti (u → v)',
    colLen: 'Dolžina',
    colShare: 'Delež',
    colJump: 'Poglej',
    focusBtn: 'Približaj',
    passSummary: (name, n, len, metric) => `Veljavna Hamiltonova tura za ${name}: vseh ${n} mest obiskanih natanko enkrat; eksaktna dolžina ${metric} = ${len} (0-Float BigInt).`,
    corruptNote: 'Umetna okvara za preizkus: podvojeno mesto #1 in izpuščeno eno mesto za dokaz zanesljive zavrnitve FAIL.',
    errNeedBoth: 'Najprej naloži obe datoteki (.tsp in .tour).',
    errFetch: (u, s) => `Vgrajene datoteke ${u} ni bilo mogoče naložiti (HTTP ${s}).`,
  },
};

function getLang() {
  const d = document.documentElement;
  return (d.dataset.lang || d.lang || 'en').toLowerCase().startsWith('sl') ? 'sl' : 'en';
}

function fmtNum(bigStr, lang) {
  const sep = lang === 'sl' ? '.' : ',';
  return formatBigIntGrouped(BigInt(bigStr), sep);
}

async function readMaybeGzip(fileOrBytes, name) {
  let bytes;
  if (fileOrBytes instanceof Uint8Array) {
    bytes = fileOrBytes;
  } else {
    bytes = new Uint8Array(await fileOrBytes.arrayBuffer());
  }
  const isGz = (name && name.toLowerCase().endsWith('.gz')) || (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b);
  let text;
  if (isGz) {
    if (typeof DecompressionStream !== 'function') {
      throw new Error('Gzip decompression is not supported in this browser.');
    }
    const ds = new DecompressionStream('gzip');
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    text = await new Response(stream).text();
  } else {
    text = new TextDecoder('utf-8').decode(bytes);
  }
  return { bytes, text };
}

function buildSynthetic3DDemo() {
  // Deterministic 3D helix-lattice tour with 24 nodes (EUC_3D)
  const n = 24;
  const tspLines = [
    'NAME : demo_helix_3d_24',
    'COMMENT : Built-in 3D EUC_3D verification demo (24 integer lattice nodes)',
    'TYPE : TSP',
    `DIMENSION : ${n}`,
    'EDGE_WEIGHT_TYPE : EUC_3D',
    'NODE_COORD_SECTION',
  ];
  // Pure integer 3D spiral points
  const ring = [
    [100, 0], [87, 50], [50, 87], [0, 100], [-50, 87], [-87, 50],
    [-100, 0], [-87, -50], [-50, -87], [0, -100], [50, -87], [87, -50],
  ];
  for (let i = 0; i < n; i++) {
    const [rx, ry] = ring[i % 12];
    const z = i * 25;
    tspLines.push(`${i + 1} ${rx + (i >= 12 ? 35 : 0)} ${ry} ${z}`);
  }
  tspLines.push('EOF', '');
  const tourLines = [
    'NAME : demo_helix_3d_24',
    'COMMENT : Valid 3D tour with return seam from node 24 back to node 1',
    'TYPE : TOUR',
    `DIMENSION : ${n}`,
    'TOUR_SECTION',
    ...Array.from({ length: n }, (_, i) => String(i + 1)),
    '-1',
    'EOF',
    '',
  ];
  return {
    tspName: 'demo_helix_3d_24.tsp',
    tourName: 'demo_helix_3d_24.tour',
    tspText: tspLines.join('\n'),
    tourText: tourLines.join('\n'),
  };
}

function buildSyntheticCeil2DDemo() {
  const pts = [
    [0, 0], [30, 40], [100, 40], [130, 0], [160, 55], [140, 125],
    [85, 145], [25, 130], [-15, 85], [10, 45],
  ];
  const tspLines = [
    'NAME : demo_ceil2d_10',
    'COMMENT : Built-in CEIL_2D exact integer ceiling verification demo',
    'TYPE : TSP',
    `DIMENSION : ${pts.length}`,
    'EDGE_WEIGHT_TYPE : CEIL_2D',
    'NODE_COORD_SECTION',
    ...pts.map((p, i) => `${i + 1} ${p[0]} ${p[1]}`),
    'EOF',
    '',
  ];
  const tourLines = [
    'NAME : demo_ceil2d_10',
    'TYPE : TOUR',
    `DIMENSION : ${pts.length}`,
    'TOUR_SECTION',
    ...pts.map((_, i) => String(i + 1)),
    '-1',
    'EOF',
    '',
  ];
  return {
    tspName: 'demo_ceil2d_10.tsp',
    tourName: 'demo_ceil2d_10.tour',
    tspText: tspLines.join('\n'),
    tourText: tourLines.join('\n'),
  };
}

function corruptTourText(tourText) {
  const lines = tourText.split(/\r?\n/);
  let inSec = false;
  let firstCity = null;
  let replaced = false;
  const out = lines.map((line) => {
    const t = line.trim();
    if (!inSec) {
      if (t.toUpperCase().startsWith('TOUR_SECTION')) inSec = true;
      return line;
    }
    if (!t || t === '-1' || t.toUpperCase() === 'EOF') return line;
    const toks = t.split(/\s+/);
    for (let j = 0; j < toks.length; j++) {
      if (/^\d+$/.test(toks[j])) {
        if (firstCity === null) {
          firstCity = toks[j];
        } else if (!replaced && toks[j] !== firstCity) {
          toks[j] = firstCity; // duplicate firstCity, dropping original city
          replaced = true;
          return toks.join(' ');
        }
      }
    }
    return line;
  });
  return out.join('\n');
}

export function mountTourVerifier(root, options = {}) {
  if (!root) return null;
  const baseTours = options.toursBase || '/tsp/tours/';

  root.classList.add('tv-sec');
  root.innerHTML = `
    <p class="tv-kicker" data-tv="kicker"></p>
    <h2 class="tv-title" id="tour-verifier-h" data-tv="title"></h2>
    <p class="tv-lead" data-tv="lead"></p>

    <div class="tv-presets" role="group" aria-label="Built-in verified sample instances">
      <button type="button" class="tv-btn primary" id="tvSampleNu" data-tv="sampleNu"></button>
      <button type="button" class="tv-btn" id="tvSampleSi" data-tv="sampleSi"></button>
      <button type="button" class="tv-btn" id="tvSample3d" data-tv="sample3d"></button>
      <button type="button" class="tv-btn" id="tvSampleCeil" data-tv="sampleCeil"></button>
      <button type="button" class="tv-btn danger" id="tvCorruptBtn" data-tv="corruptBtn"></button>
    </div>

    <div class="tv-drop-grid">
      <label class="tv-drop" id="tvTspDrop">
        <span class="tv-drop-label" data-tv="tspDrop"></span>
        <input type="file" id="tvTspInput" accept=".tsp,.gz,.txt">
        <span class="tv-drop-meta" id="tvTspMeta" data-tv="noFile"></span>
      </label>
      <label class="tv-drop" id="tvTourDrop">
        <span class="tv-drop-label" data-tv="tourDrop"></span>
        <input type="file" id="tvTourInput" accept=".tour,.gz,.txt">
        <span class="tv-drop-meta" id="tvTourMeta" data-tv="noFile"></span>
      </label>
    </div>

    <div class="tv-bar">
      <button type="button" class="tv-btn primary" id="tvRunBtn" data-tv="verifyBtn"></button>
      <label class="tv-select-wrap">
        <span data-tv="topKLabel"></span>
        <select class="tv-select" id="tvTopK">
          <option value="5">TOP-5</option>
          <option value="10" selected>TOP-10</option>
          <option value="20">TOP-20</option>
          <option value="30">TOP-30</option>
        </select>
      </label>
    </div>

    <div class="tv-status-banner" id="tvStatusBanner" role="status" aria-live="polite">
      <span class="tv-badge" id="tvBadge"></span>
      <p class="tv-status-msg" id="tvStatusMsg"></p>
    </div>

    <div class="tv-kpis" id="tvKpis">
      <div class="tv-kpi">
        <span class="tv-kpi-l" data-tv="kpiLength"></span>
        <strong class="tv-kpi-v" id="tvKpiLen">—</strong>
        <span class="tv-kpi-s" id="tvKpiLenSub"></span>
      </div>
      <div class="tv-kpi">
        <span class="tv-kpi-l" data-tv="kpiBijection"></span>
        <strong class="tv-kpi-v" id="tvKpiBij">—</strong>
        <span class="tv-kpi-s" id="tvKpiBijSub"></span>
      </div>
      <div class="tv-kpi">
        <span class="tv-kpi-l" data-tv="kpiMetric"></span>
        <strong class="tv-kpi-v" id="tvKpiMet">—</strong>
        <span class="tv-kpi-s" id="tvKpiMetSub"></span>
      </div>
      <div class="tv-kpi">
        <span class="tv-kpi-l" data-tv="kpiTime"></span>
        <strong class="tv-kpi-v" id="tvKpiTime">—</strong>
        <span class="tv-kpi-s" id="tvKpiTimeSub"></span>
      </div>
    </div>

    <div class="tv-sha-row" id="tvShaRow" hidden>
      <div class="tv-sha-text"><b data-tv="shaLabel"></b> <span id="tvShaVal"></span></div>
      <button type="button" class="tv-btn" id="tvCopySha" data-tv="copySha"></button>
    </div>

    <div class="tv-main-grid">
      <div class="tv-canvas-box" id="tvCanvasBox">
        <div class="tv-canvas-tools">
          <button type="button" class="tv-btn" id="tvZoomIn" data-tv="zoomIn"></button>
          <button type="button" class="tv-btn" id="tvZoomOut" data-tv="zoomOut"></button>
          <button type="button" class="tv-btn" id="tvResetView" data-tv="resetView"></button>
          <button type="button" class="tv-btn" id="tvToggleSeams" aria-pressed="true" data-tv="toggleSeams"></button>
          <button type="button" class="tv-btn" id="tvRotate3d" aria-pressed="false" hidden data-tv="rotate3d"></button>
          <button type="button" class="tv-btn" id="tvFullscreen" data-tv="fullscreen"></button>
          <span class="tv-zoom-readout" id="tvZoomReadout">1.0×</span>
        </div>
        <canvas class="tv-canvas" id="tvCanvas" tabindex="0"></canvas>
        <p class="tv-canvas-hint" id="tvCanvasHint"></p>
      </div>

      <aside class="tv-side" id="tvSide">
        <h3 id="tvSideTitle"></h3>
        <p class="tv-side-sub" id="tvSideSub"></p>
        <div id="tvSideBody"></div>
      </aside>
    </div>
  `;

  const q = (sel) => root.querySelector(sel);
  const els = {
    sampleNu: q('#tvSampleNu'),
    sampleSi: q('#tvSampleSi'),
    sample3d: q('#tvSample3d'),
    sampleCeil: q('#tvSampleCeil'),
    corruptBtn: q('#tvCorruptBtn'),
    tspDrop: q('#tvTspDrop'),
    tourDrop: q('#tvTourDrop'),
    tspInput: q('#tvTspInput'),
    tourInput: q('#tvTourInput'),
    tspMeta: q('#tvTspMeta'),
    tourMeta: q('#tvTourMeta'),
    runBtn: q('#tvRunBtn'),
    topK: q('#tvTopK'),
    banner: q('#tvStatusBanner'),
    badge: q('#tvBadge'),
    statusMsg: q('#tvStatusMsg'),
    kpiLen: q('#tvKpiLen'),
    kpiLenSub: q('#tvKpiLenSub'),
    kpiBij: q('#tvKpiBij'),
    kpiBijSub: q('#tvKpiBijSub'),
    kpiMet: q('#tvKpiMet'),
    kpiMetSub: q('#tvKpiMetSub'),
    kpiTime: q('#tvKpiTime'),
    kpiTimeSub: q('#tvKpiTimeSub'),
    shaRow: q('#tvShaRow'),
    shaVal: q('#tvShaVal'),
    copySha: q('#tvCopySha'),
    canvasBox: q('#tvCanvasBox'),
    canvas: q('#tvCanvas'),
    canvasHint: q('#tvCanvasHint'),
    zoomIn: q('#tvZoomIn'),
    zoomOut: q('#tvZoomOut'),
    resetView: q('#tvResetView'),
    toggleSeams: q('#tvToggleSeams'),
    rotate3d: q('#tvRotate3d'),
    fullscreen: q('#tvFullscreen'),
    zoomReadout: q('#tvZoomReadout'),
    sideTitle: q('#tvSideTitle'),
    sideSub: q('#tvSideSub'),
    sideBody: q('#tvSideBody'),
  };

  let state = {
    tspName: '',
    tspText: '',
    tspBytes: null,
    tourName: '',
    tourText: '',
    tourBytes: null,
    result: null,
    showSeams: true,
    selectedSeamStep: -1,
    zoom: 1,
    panX: 0,
    panY: 0,
    yaw: 0.55,
    pitch: 0.35,
    rotateMode: false,
    corruptedDemo: false,
  };

  let worker = null;
  let workerSeq = 0;
  const workerPending = new Map();

  function getWorker() {
    if (worker) return worker;
    try {
      worker = new Worker(new URL('./tsp-verifier-worker.mjs', import.meta.url), { type: 'module' });
      worker.onmessage = (ev) => {
        const { id, ok, result, error } = ev.data || {};
        const p = workerPending.get(id);
        if (!p) return;
        workerPending.delete(id);
        if (ok) p.resolve(result);
        else p.reject(new Error(error || 'Worker verification failed'));
      };
      worker.onerror = () => {
        for (const p of workerPending.values()) p.reject(new Error('WORKER_FALLBACK'));
        workerPending.clear();
        worker = null;
      };
      return worker;
    } catch (_) {
      return null;
    }
  }

  async function runVerificationInWorker(payload) {
    const w = getWorker();
    if (!w) return verifyTourZeroFloat(payload);
    try {
      const id = ++workerSeq;
      return await new Promise((resolve, reject) => {
        workerPending.set(id, { resolve, reject });
        w.postMessage({ id, payload });
      });
    } catch (_) {
      return verifyTourZeroFloat(payload);
    }
  }

  // Canvas 60 FPS renderer (batched via requestAnimationFrame)
  let rafId = 0;
  function schedulePaint() {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      paintCanvas();
    });
  }

  function projectPoint(points, stride, cityId, rectW, rectH) {
    const idx = (cityId - 1) * stride;
    let x = points[idx];
    let y = points[idx + 1];
    if (stride === 3) {
      const z = points[idx + 2];
      const cy = Math.cos(state.yaw), sy = Math.sin(state.yaw);
      const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
      const rx = x * cy - z * sy;
      const rz = x * sy + z * cy;
      const ry = y * cp - rz * sp;
      x = rx;
      y = ry;
    }
    const pad = 28;
    const baseScale = Math.min(rectW - pad * 2, rectH - pad * 2) * 0.46;
    const s = baseScale * state.zoom;
    return [
      rectW * 0.5 + state.panX + x * s,
      rectH * 0.5 + state.panY - y * s,
    ];
  }

  function paintCanvas() {
    const canvas = els.canvas;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.round(rect.width * dpr);
    const ch = Math.round(rect.height * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    // Subtle coordinate grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    const step = 48;
    ctx.beginPath();
    for (let gx = (rect.width * 0.5 + state.panX) % step; gx < rect.width; gx += step) {
      ctx.moveTo(gx, 0); ctx.lineTo(gx, rect.height);
    }
    for (let gy = (rect.height * 0.5 + state.panY) % step; gy < rect.height; gy += step) {
      ctx.moveTo(0, gy); ctx.lineTo(rect.width, gy);
    }
    ctx.stroke();

    const res = state.result;
    if (!res || !res.display || !res.display.points) {
      ctx.fillStyle = '#9daec4';
      ctx.font = '14px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        getLang() === 'sl' ? 'Naloži .tsp + .tour za ogled poti in šivov' : 'Load .tsp + .tour to inspect route & seams',
        rect.width * 0.5,
        rect.height * 0.5
      );
      return;
    }

    const { points, stride } = res.display;
    const n = res.dimension;
    const order = res.order;

    // Draw tour polyline
    if (order && order.length >= 2) {
      ctx.strokeStyle = res.status === 'PASS' ? 'rgba(34, 211, 238, 0.78)' : 'rgba(251, 113, 133, 0.65)';
      ctx.lineWidth = Math.max(0.85, Math.min(2.2, 1.15 * Math.sqrt(state.zoom)));
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < order.length; i++) {
        const c = order[i];
        if (c < 1 || c > n) continue;
        const [px, py] = projectPoint(points, stride, c, rect.width, rect.height);
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
      }
      if (started && res.status === 'PASS') ctx.closePath();
      ctx.stroke();
    }

    // Draw cities (decimate slightly only if huge and zoomed out)
    const dotStep = n > 12000 && state.zoom < 3 ? Math.ceil(n / 12000) : 1;
    const radius = n > 4000 ? 1.1 : (n > 500 ? 1.6 : 2.6);
    ctx.fillStyle = '#e0f7ff';
    ctx.beginPath();
    for (let id = 1; id <= n; id += dotStep) {
      const [px, py] = projectPoint(points, stride, id, rect.width, rect.height);
      if (px < -6 || px > rect.width + 6 || py < -6 || py > rect.height + 6) continue;
      ctx.moveTo(px + radius, py);
      ctx.arc(px, py, radius, 0, Math.PI * 2);
    }
    ctx.fill();

    // Highlight TOP-K longest edges / seams on PASS
    if (res.status === 'PASS' && state.showSeams && Array.isArray(res.topEdges)) {
      for (let i = res.topEdges.length - 1; i >= 0; i--) {
        const edge = res.topEdges[i];
        const selected = edge.step === state.selectedSeamStep;
        const [ax, ay] = projectPoint(points, stride, edge.from, rect.width, rect.height);
        const [bx, by] = projectPoint(points, stride, edge.to, rect.width, rect.height);
        ctx.strokeStyle = selected ? '#34d399' : (edge.rank <= 3 ? '#fb7185' : '#f59e0b');
        ctx.lineWidth = selected ? 4.2 : (edge.rank <= 3 ? 3.0 : 2.2);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();

        // Seam rank badge at midpoint
        const mx = (ax + bx) * 0.5;
        const my = (ay + by) * 0.5;
        if (mx >= -20 && mx <= rect.width + 20 && my >= -20 && my <= rect.height + 20) {
          ctx.fillStyle = selected ? '#042f2e' : '#1e1008';
          ctx.strokeStyle = selected ? '#34d399' : (edge.rank <= 3 ? '#fb7185' : '#f59e0b');
          ctx.lineWidth = 1.4;
          const label = `#${edge.rank}`;
          ctx.font = '700 11px ui-monospace, Consolas, monospace';
          const tw = ctx.measureText(label).width + 8;
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(mx - tw / 2, my - 9, tw, 18, 5) : ctx.rect(mx - tw / 2, my - 9, tw, 18);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#f8fafc';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, mx, my);
        }
      }
    }

    // Highlight duplicate or missing cities on FAIL
    if (res.status === 'FAIL' && res.bijection) {
      const markCity = (cityId, color, tag) => {
        if (cityId < 1 || cityId > n) return;
        const [px, py] = projectPoint(points, stride, cityId, rect.width, rect.height);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.font = '700 11px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${tag} #${cityId}`, px + 11, py + 4);
      };
      for (const d of (res.bijection.duplicates || []).slice(0, 6)) markCity(d.city, '#fb7185', 'DUP');
      for (const m of (res.bijection.missing || []).slice(0, 6)) markCity(m, '#f59e0b', 'MISS');
    }

    els.zoomReadout.textContent = `${state.zoom.toFixed(state.zoom >= 10 ? 0 : 1)}×`;
  }

  function changeZoom(factor, anchorX = null, anchorY = null) {
    const rect = els.canvas.getBoundingClientRect();
    const next = Math.max(0.5, Math.min(64, state.zoom * factor));
    const ratio = next / state.zoom;
    const ax = anchorX === null ? rect.width * 0.5 : anchorX;
    const ay = anchorY === null ? rect.height * 0.5 : anchorY;
    state.panX = (ax - rect.width * 0.5) - ((ax - rect.width * 0.5) - state.panX) * ratio;
    state.panY = (ay - rect.height * 0.5) - ((ay - rect.height * 0.5) - state.panY) * ratio;
    state.zoom = next;
    schedulePaint();
  }

  function resetCamera() {
    state.zoom = 1;
    state.panX = 0;
    state.panY = 0;
    state.selectedSeamStep = -1;
    schedulePaint();
  }

  function focusEdge(edge) {
    const res = state.result;
    if (!res || !res.display || !res.display.points) return;
    const rect = els.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const { points, stride } = res.display;

    // Reset first to get un-panned screen position at zoom=1
    state.zoom = 1;
    state.panX = 0;
    state.panY = 0;
    const [ax, ay] = projectPoint(points, stride, edge.from, rect.width, rect.height);
    const [bx, by] = projectPoint(points, stride, edge.to, rect.width, rect.height);
    const segPx = Math.hypot(bx - ax, by - ay);
    const targetZoom = Math.max(2.2, Math.min(28, (Math.min(rect.width, rect.height) * 0.34) / Math.max(12, segPx)));
    const mx = (ax + bx) * 0.5;
    const my = (ay + by) * 0.5;
    state.zoom = targetZoom;
    state.panX = -(mx - rect.width * 0.5) * targetZoom;
    state.panY = -(my - rect.height * 0.5) * targetZoom;
    state.selectedSeamStep = edge.step;
    renderSidePanel();
    schedulePaint();
  }

  function renderSidePanel() {
    const lang = getLang();
    const t = COPY[lang];
    const res = state.result;
    if (!res) {
      els.sideTitle.textContent = t.seamsTitle;
      els.sideSub.textContent = t.seamsSub;
      els.sideBody.innerHTML = '';
      return;
    }

    if (res.status === 'PASS') {
      els.sideTitle.textContent = t.seamsTitle;
      els.sideSub.textContent = t.seamsSub;
      const rows = (res.topEdges || []).map((e) => {
        const sel = e.step === state.selectedSeamStep ? ' class="is-selected"' : '';
        return `<tr data-step="${e.step}"${sel}>
          <td>#${e.rank}</td>
          <td>${e.from} → ${e.to}</td>
          <td class="num">${fmtNum(e.length, lang)}</td>
          <td class="num">${e.share}</td>
          <td class="num"><button type="button" class="tv-edge-focus-btn" data-focus-step="${e.step}">${t.focusBtn}</button></td>
        </tr>`;
      }).join('');
      els.sideBody.innerHTML = `<div class="tv-edge-wrap"><table class="tv-edge-table">
        <thead><tr>
          <th>${t.colRank}</th>
          <th>${t.colEdge}</th>
          <th class="num">${t.colLen}</th>
          <th class="num">${t.colShare}</th>
          <th class="num">${t.colJump}</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table></div>`;
      els.sideBody.querySelectorAll('[data-step]').forEach((tr) => {
        tr.addEventListener('click', () => {
          const step = Number(tr.dataset.step);
          const edge = res.topEdges.find((x) => x.step === step);
          if (edge) focusEdge(edge);
        });
      });
    } else {
      els.sideTitle.textContent = t.diagTitle;
      els.sideSub.textContent = t.diagSub;
      const items = [];
      if (res.error) items.push(`<li><strong>${res.errorCode || 'ERROR'}:</strong> ${escapeHtml(res.error)}</li>`);
      const bij = res.bijection;
      if (bij) {
        if (bij.duplicateCount > 0) {
          const ex = bij.duplicates.map((d) => `#${d.city} (pos ${d.firstStep}, ${d.duplicateStep})`).join(', ');
          items.push(`<li>${lang === 'sl' ? 'Podvojena mesta' : 'Duplicate cities'} (${bij.duplicateCount}): <code>${escapeHtml(ex)}</code></li>`);
        }
        if (bij.missingCount > 0) {
          const ex = bij.missing.map((m) => `#${m}`).join(', ');
          items.push(`<li>${lang === 'sl' ? 'Manjkajoča mesta' : 'Missing cities'} (${bij.missingCount}): <code>${escapeHtml(ex)}</code></li>`);
        }
        if (bij.outOfRangeCount > 0) {
          const ex = bij.outOfRange.map((o) => `#${o.city} @${o.step}`).join(', ');
          items.push(`<li>${lang === 'sl' ? 'Izven obsega 1..N' : 'Out of range 1..N'} (${bij.outOfRangeCount}): <code>${escapeHtml(ex)}</code></li>`);
        }
      }
      if (state.corruptedDemo) {
        items.push(`<li><em>${escapeHtml(t.corruptNote)}</em></li>`);
      }
      els.sideBody.innerHTML = `<ul class="tv-diag-list">${items.join('')}</ul>`;
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function renderResult() {
    const lang = getLang();
    const t = COPY[lang];
    const res = state.result;

    els.banner.classList.remove('is-pass', 'is-fail');
    els.kpiLen.classList.remove('is-pass', 'is-fail');
    els.kpiBij.classList.remove('is-pass', 'is-fail');

    if (!res) {
      els.badge.textContent = t.idleBadge;
      els.statusMsg.textContent = t.idleMsg;
      els.kpiLen.textContent = '—'; els.kpiLenSub.textContent = '';
      els.kpiBij.textContent = '—'; els.kpiBijSub.textContent = '';
      els.kpiMet.textContent = '—'; els.kpiMetSub.textContent = '';
      els.kpiTime.textContent = '—'; els.kpiTimeSub.textContent = '';
      els.shaRow.hidden = true;
      els.rotate3d.hidden = true;
      els.canvasHint.textContent = t.canvasHint;
      renderSidePanel();
      schedulePaint();
      return;
    }

    if (res.status === 'PASS') {
      els.banner.classList.add('is-pass');
      els.badge.textContent = t.passBadge;
      const lenFmt = fmtNum(res.totalLength, lang);
      const nFmt = fmtNum(String(res.dimension), lang);
      els.statusMsg.textContent = t.passSummary(res.instanceName, nFmt, lenFmt, res.metric);
      els.kpiLen.textContent = lenFmt;
      els.kpiLen.classList.add('is-pass');
      els.kpiLenSub.textContent = `${lang === 'sl' ? 'Najdaljši šiv' : 'Max seam'}: ${fmtNum(res.maxEdge, lang)}`;
      els.kpiBij.textContent = '100% PASS';
      els.kpiBij.classList.add('is-pass');
      els.kpiBijSub.textContent = t.bijectionOk(nFmt);
    } else {
      els.banner.classList.add('is-fail');
      els.badge.textContent = t.failBadge;
      els.statusMsg.textContent = res.error || 'Verification failed.';
      els.kpiLen.textContent = 'REJECTED';
      els.kpiLen.classList.add('is-fail');
      els.kpiLenSub.textContent = res.errorCode || '';
      els.kpiBij.textContent = 'FAIL';
      els.kpiBij.classList.add('is-fail');
      if (res.bijection) {
        els.kpiBijSub.textContent = t.bijectionFail(res.bijection.duplicateCount, res.bijection.missingCount, res.bijection.outOfRangeCount);
      } else {
        els.kpiBijSub.textContent = res.stage || '';
      }
    }

    els.kpiMet.textContent = res.metric || '—';
    els.kpiMetSub.textContent = res.scaleDigits !== undefined ? t.scaleNote(res.scaleDigits) : '';
    els.kpiTime.textContent = `${res.elapsedMs.toFixed(1)} ms`;
    els.kpiTimeSub.textContent = res.dimension ? `O(N), N = ${fmtNum(String(res.dimension), lang)}` : '';

    if (res.tourSha256) {
      els.shaRow.hidden = false;
      els.shaVal.textContent = res.tourSha256;
    } else {
      els.shaRow.hidden = true;
    }

    els.rotate3d.hidden = !res.is3d;
    els.canvasHint.textContent = res.is3d ? t.canvasHint3d : t.canvasHint;
    renderSidePanel();
    schedulePaint();
  }

  function applyLocale() {
    const lang = getLang();
    const t = COPY[lang];
    root.querySelectorAll('[data-tv]').forEach((el) => {
      const k = el.dataset.tv;
      if (k in t && typeof t[k] === 'string') {
        if ((el === els.tspMeta && state.tspName) || (el === els.tourMeta && state.tourName)) return;
        el.textContent = t[k];
      }
    });
    els.canvas.setAttribute('aria-label', t.canvasAria);
    const isFull = els.canvasBox.classList.contains('is-full');
    els.fullscreen.textContent = isFull ? t.exitFullscreen : t.fullscreen;
    renderResult();
  }

  async function runVerify() {
    const lang = getLang();
    const t = COPY[lang];
    if (!state.tspText || !state.tourText) {
      els.banner.classList.remove('is-pass');
      els.banner.classList.add('is-fail');
      els.badge.textContent = t.failBadge;
      els.statusMsg.textContent = t.errNeedBoth;
      return;
    }
    els.banner.classList.remove('is-pass', 'is-fail');
    els.badge.textContent = t.runningBadge;
    els.statusMsg.textContent = t.runningMsg;
    els.runBtn.disabled = true;

    try {
      const topK = Number(els.topK.value) || 10;
      const result = await runVerificationInWorker({
        tspText: state.tspText,
        tourText: state.tourText,
        tspBytes: state.tspBytes,
        tourBytes: state.tourBytes,
        topK,
        includeDisplay: true,
      });
      state.result = result;
      state.zoom = 1;
      state.panX = 0;
      state.panY = 0;
      state.selectedSeamStep = -1;
      renderResult();
    } catch (err) {
      els.banner.classList.add('is-fail');
      els.badge.textContent = t.failBadge;
      els.statusMsg.textContent = err instanceof Error ? err.message : String(err);
    } finally {
      els.runBtn.disabled = false;
    }
  }

  async function loadRemotePair(tspFile, tourFile, corrupt = false) {
    const t = COPY[getLang()];
    state.corruptedDemo = corrupt;
    els.banner.classList.remove('is-pass', 'is-fail');
    els.badge.textContent = t.runningBadge;
    els.statusMsg.textContent = t.runningMsg;
    try {
      const [r1, r2] = await Promise.all([
        fetch(baseTours + tspFile),
        fetch(baseTours + tourFile),
      ]);
      if (!r1.ok) throw new Error(t.errFetch(tspFile, r1.status));
      if (!r2.ok) throw new Error(t.errFetch(tourFile, r2.status));
      const [b1, b2] = await Promise.all([r1.arrayBuffer(), r2.arrayBuffer()]);
      const d1 = await readMaybeGzip(new Uint8Array(b1), tspFile);
      const d2 = await readMaybeGzip(new Uint8Array(b2), tourFile);
      state.tspName = tspFile;
      state.tspText = d1.text;
      state.tspBytes = d1.bytes;
      if (corrupt) {
        const badText = corruptTourText(d2.text);
        state.tourName = tourFile.replace(/(\.tour(?:\.gz)?)$/i, '_CORRUPTED.tour');
        state.tourText = badText;
        state.tourBytes = new TextEncoder().encode(badText);
      } else {
        state.tourName = tourFile;
        state.tourText = d2.text;
        state.tourBytes = d2.bytes;
      }
      els.tspMeta.textContent = `${state.tspName} (${state.tspBytes.byteLength.toLocaleString()} B)`;
      els.tourMeta.textContent = `${state.tourName} (${state.tourBytes.byteLength.toLocaleString()} B)`;
      await runVerify();
    } catch (err) {
      els.banner.classList.add('is-fail');
      els.badge.textContent = t.failBadge;
      els.statusMsg.textContent = err instanceof Error ? err.message : String(err);
    }
  }

  async function handleFileSelect(kind, file) {
    if (!file) return;
    state.corruptedDemo = false;
    try {
      const parsed = await readMaybeGzip(file, file.name);
      if (kind === 'tsp') {
        state.tspName = file.name;
        state.tspText = parsed.text;
        state.tspBytes = parsed.bytes;
        els.tspMeta.textContent = `${file.name} (${parsed.bytes.byteLength.toLocaleString()} B)`;
      } else {
        state.tourName = file.name;
        state.tourText = parsed.text;
        state.tourBytes = parsed.bytes;
        els.tourMeta.textContent = `${file.name} (${parsed.bytes.byteLength.toLocaleString()} B)`;
      }
      if (state.tspText && state.tourText) await runVerify();
    } catch (err) {
      els.banner.classList.add('is-fail');
      els.badge.textContent = COPY[getLang()].failBadge;
      els.statusMsg.textContent = err instanceof Error ? err.message : String(err);
    }
  }

  function wireDropZone(zone, input, kind) {
    input.addEventListener('change', () => handleFileSelect(kind, input.files[0]));
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('is-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('is-over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('is-over');
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) handleFileSelect(kind, f);
    });
  }

  wireDropZone(els.tspDrop, els.tspInput, 'tsp');
  wireDropZone(els.tourDrop, els.tourInput, 'tour');

  els.sampleNu.addEventListener('click', () => loadRemotePair('nu3496.tsp', 'nu3496_96132.tour', false));
  els.sampleSi.addEventListener('click', () => loadRemotePair('si6035_gurs_20261115.tsp', 'si6035_gurs_20261115_8728254.tour', false));
  const loadInlineDemo = async (demo) => {
    state.corruptedDemo = false;
    const enc = new TextEncoder();
    state.tspName = demo.tspName;
    state.tspText = demo.tspText;
    state.tspBytes = enc.encode(demo.tspText);
    state.tourName = demo.tourName;
    state.tourText = demo.tourText;
    state.tourBytes = enc.encode(demo.tourText);
    els.tspMeta.textContent = `${state.tspName} (${state.tspBytes.byteLength} B)`;
    els.tourMeta.textContent = `${state.tourName} (${state.tourBytes.byteLength} B)`;
    await runVerify();
  };
  els.sample3d.addEventListener('click', () => loadInlineDemo(buildSynthetic3DDemo()));
  els.sampleCeil.addEventListener('click', () => loadInlineDemo(buildSyntheticCeil2DDemo()));
  els.corruptBtn.addEventListener('click', async () => {
    if (state.tspText && state.tourText && !state.corruptedDemo) {
      state.corruptedDemo = true;
      const badText = corruptTourText(state.tourText);
      state.tourName = (state.tourName || 'tour').replace(/(\.tour(?:\.gz)?)$/i, '') + '_CORRUPTED.tour';
      state.tourText = badText;
      state.tourBytes = new TextEncoder().encode(badText);
      els.tourMeta.textContent = `${state.tourName} (${state.tourBytes.byteLength.toLocaleString()} B)`;
      await runVerify();
    } else {
      await loadRemotePair('nu3496.tsp', 'nu3496_96132.tour', true);
    }
  });
  els.runBtn.addEventListener('click', () => runVerify());
  els.topK.addEventListener('change', () => { if (state.tspText && state.tourText) runVerify(); });

  els.copySha.addEventListener('click', async () => {
    if (!state.result || !state.result.tourSha256) return;
    try {
      await navigator.clipboard.writeText(state.result.tourSha256);
      els.copySha.textContent = COPY[getLang()].copiedSha;
      setTimeout(() => { els.copySha.textContent = COPY[getLang()].copySha; }, 1600);
    } catch (_) {}
  });

  // Canvas Zoom, Pan, Pinch & Keyboard
  els.zoomIn.addEventListener('click', () => changeZoom(1.4));
  els.zoomOut.addEventListener('click', () => changeZoom(1 / 1.4));
  els.resetView.addEventListener('click', resetCamera);
  els.toggleSeams.addEventListener('click', () => {
    state.showSeams = !state.showSeams;
    els.toggleSeams.setAttribute('aria-pressed', String(state.showSeams));
    schedulePaint();
  });
  els.rotate3d.addEventListener('click', () => {
    state.rotateMode = !state.rotateMode;
    els.rotate3d.setAttribute('aria-pressed', String(state.rotateMode));
  });
  els.fullscreen.addEventListener('click', () => {
    const entering = !els.canvasBox.classList.contains('is-full');
    els.canvasBox.classList.toggle('is-full', entering);
    els.fullscreen.textContent = entering ? COPY[getLang()].exitFullscreen : COPY[getLang()].fullscreen;
    schedulePaint();
  });

  els.canvas.addEventListener('wheel', (e) => {
    if (!state.result) return;
    e.preventDefault();
    const r = els.canvas.getBoundingClientRect();
    changeZoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });

  const pointers = new Map();
  els.canvas.addEventListener('pointerdown', (e) => {
    els.canvas.focus();
    els.canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
  });
  els.canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId) || !state.result) return;
    const prev = [...pointers.values()];
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    const next = [...pointers.values()];
    if (prev.length === 1) {
      const dx = next[0][0] - prev[0][0];
      const dy = next[0][1] - prev[0][1];
      if (state.result.is3d && state.rotateMode) {
        state.yaw += dx * 0.012;
        state.pitch = Math.max(-1.45, Math.min(1.45, state.pitch + dy * 0.012));
      } else {
        state.panX += dx;
        state.panY += dy;
      }
      schedulePaint();
    } else if (prev.length === 2) {
      const d0 = Math.hypot(prev[0][0] - prev[1][0], prev[0][1] - prev[1][1]);
      const d1 = Math.hypot(next[0][0] - next[1][0], next[0][1] - next[1][1]);
      const r = els.canvas.getBoundingClientRect();
      const cx = (next[0][0] + next[1][0]) * 0.5 - r.left;
      const cy = (next[0][1] + next[1][1]) * 0.5 - r.top;
      if (d0 > 2) changeZoom(d1 / d0, cx, cy);
    }
  });
  const endPtr = (e) => pointers.delete(e.pointerId);
  els.canvas.addEventListener('pointerup', endPtr);
  els.canvas.addEventListener('pointercancel', endPtr);
  els.canvas.addEventListener('lostpointercapture', endPtr);

  els.canvas.addEventListener('keydown', (e) => {
    if (!state.result) return;
    if (e.key === '+' || e.key === '=') { e.preventDefault(); changeZoom(1.3); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); changeZoom(1 / 1.3); }
    else if (e.key === '0') { e.preventDefault(); resetCamera(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); state.panX += 36; schedulePaint(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); state.panX -= 36; schedulePaint(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); state.panY += 36; schedulePaint(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); state.panY -= 36; schedulePaint(); }
    else if (e.key === 'Escape' && els.canvasBox.classList.contains('is-full')) {
      els.canvasBox.classList.remove('is-full');
      els.fullscreen.textContent = COPY[getLang()].fullscreen;
      schedulePaint();
    }
  });

  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => schedulePaint()).observe(els.canvas);
  }
  new MutationObserver(() => applyLocale()).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang', 'data-lang'],
  });

  applyLocale();

  const api = {
    loadSample: (name) => {
      if (name === 'nu3496') return loadRemotePair('nu3496.tsp', 'nu3496_96132.tour', false);
      if (name === 'si6035') return loadRemotePair('si6035_gurs_20261115.tsp', 'si6035_gurs_20261115_8728254.tour', false);
      if (name === '3d') return loadInlineDemo(buildSynthetic3DDemo());
      if (name === 'ceil2d') return loadInlineDemo(buildSyntheticCeil2DDemo());
      if (name === 'corrupt') return loadRemotePair('nu3496.tsp', 'nu3496_96132.tour', true);
      return Promise.resolve();
    },
    getState: () => ({
      status: state.result ? state.result.status : null,
      totalLength: state.result ? state.result.totalLength : null,
      dimension: state.result ? state.result.dimension : null,
      metric: state.result ? state.result.metric : null,
      tourSha256: state.result ? state.result.tourSha256 : null,
      topEdgesCount: state.result && state.result.topEdges ? state.result.topEdges.length : 0,
      zoom: state.zoom,
      zeroFloat: state.result ? state.result.zeroFloat : true,
    }),
  };
  window.tsp8zTourVerifier = api;
  return api;
}
