import {
  ENGINE_ID, ENGINE_VERSION, PREFIX, LOCAL_ID, LIMITS, METRICS, SECTIONS, DATASETS,
  getDataset, isLoadable, kindOfEngine, isStarValue, certState, gapToReference
} from './gaia3d-catalog.mjs';
import { createGaiaView } from './gaia3d-view.mjs';

const showPi3d = /\/rad(?:\.html)?$/i.test(globalThis.location?.pathname || '');
const visibleDatasets = DATASETS.filter((d) => showPi3d || d.section !== 'pi3d');

const TXT = {
  sl: {
    title: '8zTSP-Gaia · 3D', canvas: 'Vrtljiv 3D pogled zvezd. Puščice vrtijo, + in − približata, 0 ponastavi.',
    pick: '— izberi 3D nabor —', group: '8zTSP-Gaia · knjižnica',
    optimum: 'Dokazani optimum', tspDownload: 'Prenesi .tsp', local: 'Lokalna datoteka (.xyz / .tsp)',
    localNote: 'Datoteka ostane v tej napravi; nič se ne pošlje na strežnik.',
    load: 'Naloži', replay: 'Naloži in predvajaj', again: 'Predvajaj znova', run: 'Zaženi', stop: 'Ustavi',
    import: 'Uvozi datoteko', choose: 'Izberi', chosen: 'Izbrano', showAll: 'Pokaži vse nabore',
    spin: 'Vrtenje', reset: 'Ponastavi pogled', flat: '2D pogled',
    length: 'Dolžina ture', start: 'Začetna NN', moves: 'Izboljšave', time: 'Čas', fps: 'Sličice/s', detail: 'Prikaz',
    full: 'poln', everyNth: (k) => `vsaka ${k}. točka`,

    meta: 'Metapodatki', source: 'Vir', licence: 'Licenca', credit: 'Navedba', points: 'Število točk',
    metric: 'Metrika', unit: 'Enota', hashData: 'SHA-256 podatkov', hashTour: 'SHA-256 ture', hashCoords: 'SHA-256 koordinat (f64 LE)',
    engine: 'Različica motorja', status: 'Status 8zNAS', size: 'Prenos', unknown: 'še ni vpisano', none: '—',
    pass: '8zNAS CERTIFIED PASS', claimed: 'PASS naveden · potrdilo še ni vpisano', noCert: 'ni 8zNAS preverbe',
    localRun: 'LOKALNI TEK · NI 8zNAS CERTIFIKAT', tourCard: 'Tura tega teka', file: 'Datoteka',
    reference: 'Cookova referenca', runs: 'Naši teki', runName: 'Tek', gap: 'Razlika do reference', curve: 'Krivulja napredka',
    noCurve: 'Krivulja še ni vpisana.', sameMetric: 'Primerjava velja samo v tej metriki. Dolžine raw-f64 iz DR3 niso primerljive.',
    ph_download: 'Prenos', ph_verify: 'Preverjanje SHA-256', ph_parse: 'Branje datoteke', ph_split: 'Median-split',
    ph_knn: 'Iskanje sosedov', ph_nn: 'Tura najbližjega soseda', ph_opt: '2-opt',
    m_ready: 'Izberi zvezdni nabor. Nič se ne prenese, dokler ne pritisneš Naloži ali Zaženi.',
    m_selected: 'Nabor je izbran. Podatki se še niso prenesli.',
    m_locked: 'Nalaganje je zaklenjeno: v katalogu manjka SHA-256.',
    m_busy2d: 'Teče 2D tek. Najprej ga ustavi ali počakaj, da se konča.',
    m_busy3d: 'Teče 8zTSP-Gaia. Najprej ga ustavi ali počakaj, da se konča.',
    m_loaded: (n) => `Naloženo: ${n} točk.`, m_viewOnly: (n) => `Naloženo: ${n} točk. Zagon v brskalniku je omejen, na voljo je ogled.`,
    m_cancelled: 'Preklicano.', m_external: 'Ta nabor uvozi iz lastne kopije.', m_info: 'Ta nabor je samo informativen.',

    r_optimum: 'Končano: 2-opt ne najde več izboljšave.', r_time: 'Končano: časovna omejitev.', r_stopped: 'Ustavljeno; prikazana je zadnja veljavna tura.',
    e_http: 'Prenos ni uspel.', e_hash: 'SHA-256 se ne ujema. Podatki so zavrnjeni.', e_format: 'Oblika datoteke ni pravilna.',
    e_gzip: 'Ta brskalnik ne podpira razpakiranja gzip.', e_count: 'Število točk se ne ujema.', e_tour: 'Tura ni veljavna.',
    e_ext: 'Podprti sta končnici .xyz in .tsp.', e_tsp2d: 'Datoteka ni EUC_3D. 2D nabore uvozi v 2D motorju.',
    e_line: 'Neveljavna vrstica s koordinatami.', e_many: 'Datoteka ima preveč točk.', e_few: 'Datoteka ima premalo točk.',
    e_solveLimit: 'Nabor je prevelik za zagon v brskalniku.', e_nodata: 'Najprej naloži nabor.', e_busy: 'Obdelava že teče.',
    e_internal: 'Nepričakovana napaka v 3D motorju. 2D ni prizadet.'
  },
  en: {
    title: '8zTSP-Gaia · 3D', canvas: 'Rotatable 3D star view. Arrows rotate, + and − zoom, 0 resets.',
    pick: '— choose a 3D set —', group: '8zTSP-Gaia · library',
    optimum: 'Proven optimum', tspDownload: 'Download .tsp', local: 'Local file (.xyz / .tsp)',
    localNote: 'The file stays on this device; nothing is sent to the server.',
    load: 'Load', replay: 'Load and play', again: 'Play again', run: 'Run', stop: 'Stop',
    import: 'Import file', choose: 'Choose', chosen: 'Chosen', showAll: 'Show all sets',
    spin: 'Rotation', reset: 'Reset view', flat: '2D view',
    length: 'Tour length', start: 'Initial NN', moves: 'Improvements', time: 'Time', fps: 'Frames/s', detail: 'Detail',

    full: 'full', everyNth: (k) => `1 in ${k} points`,
    meta: 'Metadata', source: 'Source', licence: 'Licence', credit: 'Credit', points: 'Points',
    metric: 'Metric', unit: 'Unit', hashData: 'Data SHA-256', hashTour: 'Tour SHA-256', hashCoords: 'Coordinate SHA-256 (f64 LE)',
    engine: 'Engine version', status: '8zNAS status', size: 'Download', unknown: 'not entered yet', none: '—',
    pass: '8zNAS CERTIFIED PASS', claimed: 'PASS stated · receipt not entered yet', noCert: 'no 8zNAS check',
    localRun: 'LOCAL RUN · NOT 8zNAS CERTIFIED', tourCard: 'Tour from this run', file: 'File',
    reference: 'Cook reference', runs: 'Our runs', runName: 'Run', gap: 'Gap to reference', curve: 'Progress curve',
    noCurve: 'The curve has not been entered yet.', sameMetric: 'The comparison holds in this metric only. DR3 raw-f64 lengths are not comparable.',
    ph_download: 'Downloading', ph_verify: 'Checking SHA-256', ph_parse: 'Reading file', ph_split: 'Median split',
    ph_knn: 'Finding neighbours', ph_nn: 'Nearest-neighbour tour', ph_opt: '2-opt',
    m_ready: 'Choose a star set. Nothing downloads until you press Load or Run.',
    m_selected: 'Set chosen. No data has been downloaded yet.',
    m_locked: 'Loading is locked: the catalogue has no SHA-256.',
    m_busy2d: 'A 2D run is active. Stop it or wait for it to finish.',
    m_busy3d: '8zTSP-Gaia is running. Stop it or wait for it to finish.',
    m_loaded: (n) => `Loaded: ${n} points.`, m_viewOnly: (n) => `Loaded: ${n} points. Browser runs are limited, so this set is view only.`,

    m_cancelled: 'Cancelled.', m_external: 'Import this set from your own copy.', m_info: 'This set is for information only.',
    r_optimum: 'Finished: 2-opt finds no further improvement.', r_time: 'Finished: time limit reached.', r_stopped: 'Stopped; showing the last valid tour.',
    e_http: 'The download failed.', e_hash: 'SHA-256 mismatch. The data was rejected.', e_format: 'The file format is invalid.',
    e_gzip: 'This browser cannot decompress gzip.', e_count: 'The number of points does not match.', e_tour: 'The tour is invalid.',
    e_ext: 'Supported extensions are .xyz and .tsp.', e_tsp2d: 'The file is not EUC_3D. Import 2D sets in a 2D engine.',
    e_line: 'Invalid coordinate line.', e_many: 'The file has too many points.', e_few: 'The file has too few points.',
    e_solveLimit: 'The set is too large for a browser run.', e_nodata: 'Load a set first.', e_busy: 'Processing is already active.',
    e_internal: 'Unexpected error in the 3D engine. 2D is not affected.'
  }
};

/**
 * Čista odločitvena funkcija (brez DOM), zato jo je mogoče neposredno testirati.
 * state: { engine, last2d, filter:'all'|'2d'|'3d', busy:''|'2d'|'3d' }
 * event: { type:'engine', id } | { type:'dataset', value } | { type:'showAll' }
 */

export function decideSelection(state, event) {
  if (event.type === 'showAll') {
    return { ok: true, engine: state.engine, last2d: state.last2d, filter: 'all', view: kindOfEngine(state.engine) };
  }
  const target = event.type === 'engine' ? kindOfEngine(event.id) : isStarValue(event.value) ? '3d' : '2d';
  if (state.busy === '3d' || (state.busy === '2d' && target === '3d')) return { ok: false, reason: state.busy };
  if (event.type === 'engine') {
    return { ok: true, engine: event.id, last2d: target === '2d' ? event.id : state.last2d, filter: target, view: target };
  }
  const engine = target === '3d' ? ENGINE_ID : kindOfEngine(state.engine) === '2d' ? state.engine : state.last2d;
  return {
    ok: true, engine, last2d: state.last2d, filter: state.filter, view: target,
    dataset: target === '3d' ? event.value.slice(PREFIX.length) || null : undefined
  };
}


function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...kids.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}
function svg(tag, attrs, text) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (text) el.textContent = text;
  return el;

}
const link = (url, text) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, text);

export function mountGaia3D(bridge) {
  const { engineSelect, librarySelect, startButton, stopButton = null, stage2d } = bridge;
  for (const [k, v] of Object.entries({ engineSelect, librarySelect, startButton, stage2d })) {
    if (!(v instanceof Element)) throw new TypeError(`gaia3d bridge: ${k}`);
  }
  if (typeof bridge.isRunActive !== 'function' || typeof bridge.getLang !== 'function') {
    throw new TypeError('gaia3d bridge: isRunActive/getLang');
  }

  const first2d = [...engineSelect.options].map((o) => o.value).find((v) => v !== ENGINE_ID) || '';
  const initial = engineSelect.value === ENGINE_ID ? first2d : engineSelect.value;
  const s = { engine: initial, last2d: initial, filter: 'all', dataset: null, last2dSet: librarySelect.value };
  let lang = bridge.getLang() === 'en' ? 'en' : 'sl';

  let worker = null, seq = 0, job = null, runAfterLoad = false;
  let loaded = null, live = null, result = null, message = ['m_ready'];
  const savedOptions = new WeakMap();

  const t = (key, ...a) => { const v = TXT[lang][key]; return typeof v === 'function' ? v(...a) : v ?? key; };
  const loc = (v) => (v && typeof v === 'object' ? v[lang] : v);
  const num = (v, digits = 0) =>
    new Intl.NumberFormat(lang === 'sl' ? 'sl-SI' : 'en-GB', { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(v);
  const in3d = () => s.engine === ENGINE_ID;
  const busy = () => (job ? '3d' : bridge.isRunActive() ? '2d' : '');
  const current = () => (s.dataset ? getDataset(s.dataset) : null);

  /* ---------- DOM ---------- */
  document.head.append(h('link', { rel: 'stylesheet', href: new URL('./gaia3d.css', import.meta.url).href }));

  const notice = h('p', { class: 'g3d-notice', role: 'status', 'aria-live': 'polite' });

  const showAllBtn = h('button', { type: 'button', class: 'g3d-btn g3d-quiet', onclick: () => apply(decide({ type: 'showAll' })) });
  const bar = h('div', { class: 'g3d-bar' }, notice, showAllBtn);

  const canvas = h('canvas', { class: 'g3d-canvas', tabindex: '0', role: 'img' });
  const spinBtn = h('button', { type: 'button', class: 'g3d-btn g3d-small', onclick: () => { view.setSpin(!view.isSpin()); renderControls(); } });
  const flatBtn = h('button', { type: 'button', class: 'g3d-btn g3d-small', onclick: () => { view.setFlat(!view.isFlat()); renderControls(); } });
  const resetBtn = h('button', { type: 'button', class: 'g3d-btn g3d-small', onclick: () => view.reset() });
  const loadBtn = h('button', { type: 'button', class: 'g3d-btn', onclick: onLoad });
  const runBtn = h('button', { type: 'button', class: 'g3d-btn g3d-primary', onclick: onRun });
  const stopBtn = h('button', { type: 'button', class: 'g3d-btn g3d-danger', onclick: onStop });
  const importBtn = h('button', { type: 'button', class: 'g3d-btn', onclick: () => fileInput.click() });
  // Brez "accept": iOS bi neznani končnici .tsp/.xyz lahko zasenčil. Končnico preveri delavec.
  const fileInput = h('input', { type: 'file', class: 'g3d-file', tabindex: '-1', 'aria-hidden': 'true', onchange: onFile });
  const phase = h('span', { class: 'g3d-phase' });
  const meter = h('progress', { class: 'g3d-progress', max: '1' });
  const stats = h('dl', { class: 'g3d-stats' });

  const fpsOut = h('dd'), detailOut = h('dd');
  const tourBox = h('div'), library = h('div', { class: 'g3d-library' }), title = h('h2');

  const root = h('section', { class: 'g3d g3d-off' },
    h('div', { class: 'g3d-main' },
      title,
      h('div', { class: 'g3d-stage' }, canvas, h('div', { class: 'g3d-tools' }, flatBtn, spinBtn, resetBtn)),
      h('div', { class: 'g3d-actions' }, runBtn, stopBtn, loadBtn, importBtn, fileInput),
      h('div', { class: 'g3d-job' }, phase, meter),
      stats, tourBox),
    library);
  const libAnchor = librarySelect.closest('.row, .field, label') || librarySelect;
  libAnchor.after(bar);
  stage2d.after(root);

  const view = createGaiaView(canvas, {
    onStats: (fps, step) => {
      fpsOut.textContent = num(fps);

      detailOut.textContent = step === 1 ? t('full') : t('everyNth', step);
    }
  });

  /* ---------- vezava motor ↔ knjižnica ---------- */
  const decide = (event) => decideSelection({ engine: s.engine, last2d: s.last2d, filter: s.filter, busy: busy() }, event);

  function ensureOptions() {
    if (![...engineSelect.options].some((o) => o.value === ENGINE_ID)) engineSelect.append(new Option('8zTSP-Gaia · 3D', ENGINE_ID));
    const keepEngine = s.engine, keep = librarySelect.value;
    let group = librarySelect.querySelector('optgroup[data-g3d]');
    if (!group) { group = h('optgroup', { 'data-g3d': true }); librarySelect.append(group); }
    group.label = t('group');
    group.replaceChildren(
      new Option(t('pick'), PREFIX),
      ...visibleDatasets.map((d) => new Option(loc(d.warning) ? `${loc(d.name)} · ${loc(d.warning)}` : loc(d.name), PREFIX + d.id)),

      new Option(t('local'), PREFIX + LOCAL_ID)
    );
    if (in3d()) { engineSelect.value = keepEngine; librarySelect.value = PREFIX + (s.dataset || ''); }
    else librarySelect.value = keep;
  }

  function applyFilter() {
    for (const o of librarySelect.options) {
      const star = isStarValue(o.value);
      const off = (s.filter === '2d' && star) || (s.filter === '3d' && !star);
      if (off) {
        if (!savedOptions.has(o)) savedOptions.set(o, { hidden: o.hidden, disabled: o.disabled });
        o.hidden = true; o.disabled = true; // iOS ne skrije možnosti, zato je tudi onemogočena
      } else if (savedOptions.has(o)) {
        const was = savedOptions.get(o);
        o.hidden = was.hidden; o.disabled = was.disabled;

        savedOptions.delete(o);
      }
    }
    const group = librarySelect.querySelector('optgroup[data-g3d]');
    if (group) group.hidden = s.filter === '2d';
    showAllBtn.hidden = s.filter === 'all';
  }

  function apply(d) {
    if (!d.ok) { say(d.reason === '2d' ? 'm_busy2d' : 'm_busy3d'); return false; }
    const was3d = in3d();
    if (d.view === '3d' && !was3d && !isStarValue(librarySelect.value)) s.last2dSet = librarySelect.value;
    s.engine = d.engine; s.last2d = d.last2d; s.filter = d.filter;
    if (d.dataset !== undefined && d.dataset !== s.dataset) {
      s.dataset = d.dataset;
      dropData();

      const ds = current();
      message = !s.dataset ? ['m_ready']
        : s.dataset === LOCAL_ID || ds?.mode === 'external' ? ['m_external']
        : ds?.mode === 'info' ? ['m_info']
        : isLoadable(ds) ? ['m_selected'] : ['m_locked'];
    } else if (d.view === '3d' && !was3d) message = [s.dataset ? 'm_selected' : 'm_ready'];
    else if (d.view === '2d') message = null;

    applyFilter();
    engineSelect.value = s.engine;
    if (d.view === '3d') librarySelect.value = PREFIX + (s.dataset || '');
    else if (isStarValue(librarySelect.value)) librarySelect.value = s.last2dSet;

    root.classList.toggle('g3d-off', d.view !== '3d');
    stage2d.classList.toggle('g3d-off', d.view === '3d');
    view.setActive(d.view === '3d');

    if (was3d && d.view === '2d') window.dispatchEvent(new Event('resize')); // 2D platno naj znova izmeri prostor
    render();
    return true;
  }

  // Faza capture na dokumentu: 2D poslušalci dogodka za 3D sploh ne dobijo.
  function onSelect(e) {
    const isEngine = e.target === engineSelect;
    if (!isEngine && e.target !== librarySelect) return;
    const d = decide(isEngine ? { type: 'engine', id: engineSelect.value } : { type: 'dataset', value: librarySelect.value });
    if (!d.ok || d.view === '3d') e.stopImmediatePropagation();
    if (e.type === 'input') return;
    if (!d.ok) {
      engineSelect.value = s.engine;
      librarySelect.value = in3d() ? PREFIX + (s.dataset || '') : s.last2dSet;
    }

    apply(d);
  }
  function onFocus(e) { // ujame tudi programske spremembe obstoječe aplikacije
    if (in3d() || (e.target !== engineSelect && e.target !== librarySelect)) return;
    if (engineSelect.value !== ENGINE_ID) { s.engine = engineSelect.value; s.last2d = s.engine; }
    if (!isStarValue(librarySelect.value)) s.last2dSet = librarySelect.value;
  }
  function onClick(e) {
    if (!in3d()) return;
    if (startButton.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); onRun(); }
    else if (stopButton && stopButton.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); onStop(); }
  }

  /* ---------- delavec ---------- */
  function ensureWorker() {
    if (worker) return worker;

    worker = new Worker(new URL('./gaia3d-worker.mjs', import.meta.url), { type: 'module' });
    worker.onmessage = onWorker;
    worker.onerror = () => {
      worker.terminate(); worker = null;
      job = null; runAfterLoad = false; loaded = null;
      say('e_internal'); render();
    };
    return worker;
  }
  function send(type, payload) {
    if (busy()) { say(job ? 'm_busy3d' : 'm_busy2d'); return false; }
    const runId = ++seq;
    job = { runId, phase: null, ratio: null };
    message = null;
    ensureWorker().postMessage({ type, runId, ...payload });
    render();

    return true;
  }
  function dropData() {
    loaded = null; live = null; result = null;
    view.clear();
    if (worker) worker.postMessage({ type: 'drop' });
  }

  function onWorker(e) {
    const m = e.data;
    if (!job || m.runId !== job.runId) return;
    if (m.type === 'progress') { job.phase = m.phase; job.ratio = m.ratio; renderJob(); return; }
    if (m.type === 'tour') {
      live = { length: m.length, moves: m.moves, ms: m.ms, initial: live ? live.initial : m.length };
      view.setTour(m.tour); renderStats(); return;
    }

    job = null;
    if (m.type === 'points') {
      const ds = current(), replay = ds?.mode === 'replay';
      loaded = { n: m.n, metric: m.metric, hash: m.hash, name: loaded?.name || null, replay, solvable: !replay && m.n <= LIMITS.solve };
      live = null; result = null;
      view.setPoints(m.display, m.n);
      if (m.tour) { view.setTour(m.tour); view.play(9000); }
      message = [loaded.solvable || replay ? 'm_loaded' : 'm_viewOnly', { n: m.n }];
      if (runAfterLoad && loaded.solvable) { runAfterLoad = false; startSolve(); return; }
    } else if (m.type === 'solved') {
      result = m;
      live = { length: m.length, moves: m.moves, ms: m.ms, initial: m.initial };
      view.setTour(m.tour);
      message = [`r_${m.reason}`];
    } else if (m.type === 'cancelled') message = ['m_cancelled'];
    else message = [TXT.sl[`e_${m.code}`] ? `e_${m.code}` : 'e_internal'];

    runAfterLoad = false;
    render();
  }

  /* ---------- dejanja ---------- */
  function startLoad() {
    const ds = current();
    if (!isLoadable(ds)) { say(ds?.mode === 'external' ? 'm_external' : ds?.mode === 'info' ? 'm_info' : 'm_locked'); return; }
    send('load', {
      url: ds.file.url, bytes: ds.file.bytes, sha256Gz: ds.file.sha256Gz, sha256Raw: ds.file.sha256Raw,
      points: ds.points, metric: ds.metric, mode: ds.mode, format: ds.file.format
    });
  }
  function startSolve() {
    live = null; result = null;
    send('solve', { seconds: current()?.runSeconds || 30 });

  }
  function onLoad() {
    if (loaded?.replay) { view.play(9000); return; }
    runAfterLoad = false;
    startLoad();
  }
  function onRun() {
    if (job) { say('m_busy3d'); return; }
    if (!s.dataset) { say('m_ready'); return; }
    const ds = current();
    if (loaded?.solvable) startSolve();
    else if (loaded && !loaded.replay) say('e_solveLimit');
    else if (ds?.mode === 'live') { runAfterLoad = true; startLoad(); if (!job) runAfterLoad = false; }
    else if (ds?.mode === 'replay') onLoad();
    else if (ds?.mode === 'info') say('m_info');
    else fileInput.click();

  }
  function onStop() {
    if (job && worker) { runAfterLoad = false; worker.postMessage({ type: 'cancel', runId: job.runId }); }
  }
  function onFile() {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    if (busy()) { say(job ? 'm_busy3d' : 'm_busy2d'); return; }
    if (!apply(decide({ type: 'dataset', value: PREFIX + LOCAL_ID }))) return;
    dropData();
    if (send('parse', { file })) loaded = { name: file.name };
  }

  /* ---------- izris ---------- */
  function say(...m) { message = m; renderMessage(); }

  function renderMessage() {
    if (!message) { notice.textContent = ''; return; }
    const [key, arg] = message;
    notice.textContent = t(key, arg ? num(arg.n) : undefined);
  }
  const row = (label, value) => [h('dt', null, label), h('dd', null, value ?? t('unknown'))];
  const hash = (v) => (v ? h('code', null, v) : null);
  const badge = (state) => h('span', { class: `g3d-badge g3d-${state}` }, t(state === 'pass' ? 'pass' : state === 'claimed' ? 'claimed' : 'noCert'));
  const withUnit = (v, unit, digits) => (Number.isFinite(v) ? `${num(v, digits)}${unit ? ` ${unit}` : ''}` : null);

  function metaList(ds) {
    const metric = ds.metric ? METRICS[ds.metric] : null;
    return h('dl', { class: 'g3d-meta' },
      row(t('source'), ds.sourceUrl ? link(ds.sourceUrl, ds.source) : ds.source),
      row(t('licence'), ds.licence ? (ds.licenceUrl ? link(ds.licenceUrl, loc(ds.licence)) : loc(ds.licence)) : null),
      ds.credit && row(t('credit'), ds.credit),

      row(t('points'), num(ds.points)),
      row(t('metric'), metric && loc(metric.label)),
      row(t('unit'), ds.unit),
      row(t('optimum'), withUnit(ds.optimum, ds.unit, 0)),
      ds.file?.format === 'tsplib-euc3d' && row(t('tspDownload'), link(ds.file.url, loc(ds.name))),
      ds.file && row(t('size'), ds.file.bytes ? `${num(ds.file.bytes / 1024)} KB` : null),
      row(t('hashData'), hash(ds.file?.sha256Raw || ds.sourceSha256)),
      ds.mode === 'live' && row(t('engine'), ENGINE_VERSION),
      ds.tour && row(t('engine'), ds.tour.engine),
      ds.tour && row(t('length'), withUnit(ds.tour.length, ds.unit, 3)),
      ds.tour && row(t('hashTour'), hash(ds.tour.sha256)),
      !ds.reference && !Number.isFinite(ds.optimum) && row(t('status'), badge(certState(ds.tour))));
  }

  function waterlooBlock(ds) {
    const ref = ds.reference;
    const rows = ds.runs.map((r) => {
      const gap = gapToReference(r, ref);

      return h('tr', null,
        h('th', { scope: 'row' }, loc(r.label)),
        h('td', null, Number.isFinite(r.length) ? num(r.length) : t('unknown')),
        h('td', null, gap === null ? t('none') : `${num(gap * 100, 3)} %`),
        h('td', null, r.engine || t('unknown')),
        h('td', null, hash(r.sha256) || t('unknown')),
        h('td', null, badge(certState(r))));
    });
    return h('div', { class: 'g3d-waterloo' },
      h('p', null, ds.links.map((l, i) => [i ? ' · ' : null, link(l.url, loc(l.label))])),
      h('dl', { class: 'g3d-meta' },
        row(t('reference'), `${num(ref.length)} × ${num(ref.pcPerUnit, 1)} pc = ${num(ref.length * ref.pcPerUnit, 1)} pc`)),
      h('p', { class: 'g3d-note' }, t('sameMetric')),
      h('div', { class: 'g3d-scroll', tabindex: '0', role: 'region', 'aria-label': t('runs') },
        h('table', null,
          h('caption', null, t('runs')),

          h('thead', null, h('tr', null,
            [t('runName'), `${t('length')} (0${lang === 'sl' ? ',' : '.'}1 pc)`, t('gap'), t('engine'), t('hashTour'), t('status')]
              .map((x) => h('th', { scope: 'col' }, x)))),
          h('tbody', null, rows))),
      curveBlock(ds));
  }

  function curveBlock(ds) {
    const c = ds.curve;
    if (c.length < 2) return h('p', { class: 'g3d-note' }, t('noCurve'));
    const W = 320, H = 130, L = 8, B = 20, T = 16;
    const x1 = c[c.length - 1][0] || 1;
    const ys = c.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const X = (v) => L + (v / x1) * (W - 2 * L);
    const Y = (v) => T + (1 - (v - y0) / (y1 - y0 || 1)) * (H - T - B);
    const pct = (v) => `${num(((v - ds.reference.length) / ds.reference.length) * 100, 2)} %`;

    const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': t('curve'), class: 'g3d-curve' });
    g.append(
      svg('line', { x1: L, y1: H - B, x2: W - L, y2: H - B, class: 'g3d-axis' }),
      svg('polyline', { points: c.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' '), class: 'g3d-line' }),
      svg('text', { x: L, y: 11 }, pct(y1)),
      svg('text', { x: W - L, y: Y(ys[ys.length - 1]) - 5, 'text-anchor': 'end' }, pct(ys[ys.length - 1])),
      svg('text', { x: L, y: H - 6 }, '0 min'),
      svg('text', { x: W - L, y: H - 6, 'text-anchor': 'end' }, `${num(x1 / 60)} min`));
    return h('figure', null, h('figcaption', null, `${t('curve')} · ${t('gap')}`), g);
  }

  function chooseButton(id) {
    const on = s.dataset === id;
    return h('button', {
      type: 'button', class: 'g3d-btn g3d-small', 'aria-pressed': String(on),
      onclick: () => apply(decide({ type: 'dataset', value: PREFIX + id }))

    }, t(on ? 'chosen' : 'choose'));
  }
  function card(ds) {
    const on = s.dataset === ds.id;
    return h('article', { class: `g3d-card${on ? ' g3d-on' : ''}${ds.warning ? ' g3d-synthetic' : ''}` },
      ds.warning && h('p', { class: 'g3d-warning' }, loc(ds.warning)),
      h('header', null, h('h4', null, loc(ds.name), ds.stage && h('small', null, ds.stage)), chooseButton(ds.id)),
      h('p', null, loc(ds.note)),
      h('details', { open: on }, h('summary', null, t('meta')), metaList(ds)),
      ds.reference && on && waterlooBlock(ds));
  }
  function localCard() {
    const on = s.dataset === LOCAL_ID;
    return h('article', { class: `g3d-card${on ? ' g3d-on' : ''}` },
      h('header', null, h('h4', null, t('local')), chooseButton(LOCAL_ID)),
      h('p', null, t('localNote')),

      on && loaded?.n && h('dl', { class: 'g3d-meta' },
        row(t('source'), t('local')), row(t('file'), loaded.name), row(t('licence'), null),
        row(t('points'), num(loaded.n)), row(t('metric'), loc(METRICS[loaded.metric].label)),
        row(t('hashCoords'), hash(loaded.hash)), row(t('engine'), ENGINE_VERSION), row(t('status'), badge('none'))));
  }

  function renderStats() {
    const ds = current(), digits = loaded?.metric && METRICS[loaded.metric].rounded ? 0 : 3;
    const cell = (label, value) => h('div', null, h('dt', null, label), value instanceof Element ? value : h('dd', null, value));
    stats.replaceChildren(
      cell(t('length'), live ? withUnit(live.length, ds?.unit, digits) : t('none')),
      cell(t('start'), live ? withUnit(live.initial, ds?.unit, digits) : t('none')),
      cell(t('moves'), live ? num(live.moves) : t('none')),
      cell(t('time'), live ? `${num(live.ms / 1000, 1)} s` : t('none')),
      cell(t('fps'), fpsOut), cell(t('detail'), detailOut));
  }

  function renderJob() {
    const on = Boolean(job);
    phase.textContent = on && job.phase ? t(`ph_${job.phase}`) : '';
    meter.hidden = !on;
    if (on && Number.isFinite(job.ratio)) meter.value = job.ratio; else meter.removeAttribute('value');
  }
  function renderControls() {
    const ds = current(), running = Boolean(job);
    const replay = ds?.mode === 'replay', local = s.dataset === LOCAL_ID || ds?.mode === 'external';
    title.textContent = t('title');
    canvas.setAttribute('aria-label', t('canvas'));
    showAllBtn.textContent = t('showAll');
    runBtn.textContent = t('run'); stopBtn.textContent = t('stop'); importBtn.textContent = t('import');
    loadBtn.textContent = t(loaded?.replay ? 'again' : replay ? 'replay' : 'load');
    runBtn.hidden = replay || ds?.mode === 'info' || ds?.mode === 'external';
    runBtn.disabled = running || !(loaded?.solvable || (ds?.mode === 'live' && isLoadable(ds)));

    stopBtn.hidden = !running;
    loadBtn.hidden = local || !ds || ds.mode === 'info';
    loadBtn.disabled = running || !isLoadable(ds);
    importBtn.disabled = running;
    flatBtn.textContent = t('flat'); flatBtn.setAttribute('aria-pressed', String(view.isFlat()));
    spinBtn.textContent = t('spin'); spinBtn.setAttribute('aria-pressed', String(view.isSpin()));
    resetBtn.textContent = t('reset');
  }
  function render() {
    renderMessage(); renderControls(); renderJob(); renderStats();
    tourBox.replaceChildren(...(result ? [h('article', { class: 'g3d-card' },
      h('h4', null, t('tourCard')),
      h('dl', { class: 'g3d-meta' },
        row(t('source'), current() ? loc(current().name) : loaded?.name),
        row(t('licence'), current() ? loc(current().licence) : null),
        row(t('points'), num(loaded.n)),

        row(t('metric'), loc(METRICS[result.metric].label)),
        row(t('length'), withUnit(result.length, current()?.unit, METRICS[result.metric].rounded ? 0 : 3)),
        Number.isFinite(current()?.optimum) && result.metric === current().metric && row(t('optimum'), num(current().optimum)),
        Number.isFinite(current()?.optimum) && result.metric === current().metric && row(t('gap'), num(result.length - current().optimum)),
        row(t('hashTour'), hash(result.hash)),
        row(t('engine'), ENGINE_VERSION),
        row(t('status'), h('span', { class: 'g3d-badge g3d-none' }, t('localRun')))))] : []));
    library.replaceChildren(
      ...SECTIONS.filter((sec) => showPi3d || sec.id !== 'pi3d').map((sec) => h('section', null,
        h('h3', null, loc(sec.title)), visibleDatasets.filter((d) => d.section === sec.id).map(card))),
      h('section', null, h('h3', null, t('local')), localCard()));
  }

  /* ---------- zagon ---------- */
  function refresh() {
    lang = bridge.getLang() === 'en' ? 'en' : 'sl';
    ensureOptions(); applyFilter(); render();
  }

  document.addEventListener('input', onSelect, true);
  document.addEventListener('change', onSelect, true);
  document.addEventListener('focusin', onFocus, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('8ztsp:lang', refresh);
  document.addEventListener('8ztsp:choice-rendered', refresh);

  message = null;
  refresh();
  if (new URLSearchParams(window.location.search).get('mode') === 'gaia') {
    apply(decide({ type: 'engine', id: ENGINE_ID })); // samo izbira; brez prenosa in brez teka
  }

  return Object.freeze({
    refresh,
    requestEngine: (id) => apply(decide({ type: 'engine', id })),

    requestDataset: (id) => apply(decide({ type: 'dataset', value: PREFIX + id })),
    isRunning: () => Boolean(job)
  });
}
