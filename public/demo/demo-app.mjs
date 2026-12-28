/* ============================================================================
   BD × AI Lab · /demo/ · Paket W4B · v1.0 · demo-app.mjs
   ============================================================================
   En sam ES modul. Nič CDN, nič eval, nič inline izvršilnega JS, nič <style>,
   nič style="" atributov. Vse meritve pridejo iz <script id="showcase-facts">
   (ki ga zapolni scripts/build_showcase_facts.py) ali iz tihe osvežitve
   ./data/showcase_facts.json na https:. V tej datoteki NI nobene merilne
   številke — samo ključi, poti in vedenje.

   POGODBI MODULOV ŠTUDIJ (obe morata delovati brezhibno):

     W1  export default function createStudy(ctx, host)
         poganja jih createKernel(stageEl, {...}) iz ../shared/hero-kernel.mjs
         prek kernel.loadStudy(mod, act) / setComposition(aspect) /
         interact(evt) / pause() / resume() / setLang(lang)

     W2  export default api
         api = { id, acts, mount(stageEl, ctx), composition(aspect),
                 play(actIndex), pause(), interact(evt), reset(), destroy() }
         montirajo se v #w2-stage-host znotraj #study-stage, z istim ctx.

   ctx.fact(kljuc, fallback) vrne CEL objekt iz data.facts[kljuc] (value,
   value_en, unit, label_sl/en, r4_guardrail_sl/en, source_sha256, verify_cmd,
   public_url, verified_date, bytes, raw_bytes ...), za pike pa poišče pot;
   če ključa ni, vrne fallback — tako študije dobijo svoje geometrijske
   konstante IN naše resnične vrednosti.
   ========================================================================== */

'use strict';

/* ---------------------------------------------------------------- konstante */

const APP_ID = 'showcase-app';
const FACTS_SCRIPT_ID = 'showcase-facts';
const URL_FACTS = './data/showcase_facts.json';
const URL_PROFILES = './data/profiles.json';
const HTTP_TIMEOUT_MS = 1500;
const HOLD_MS = 2000;
const TRIPLE_TAP_WINDOW_MS = 1500;
const TRIPLE_TAP_COUNT = 3;
const MIN_STEP_MS = 1200;

const KERNEL_URL = '../shared/hero-kernel.mjs';
const studyUrl = (id) => '../shared/studies/' + String(id) + '.mjs';

/* 14 javnih ključev iz showcase_facts.json (vrstni red = vrstni red tabele) */
const FACT_KEYS = [
  'pattern_law',
  'pi_by_area',
  'claustrum_fleet_r6',
  'tsp_finland_1h_browser',
  'tsp_nu3496_ios_native',
  'bridge_tsp_8zc_finland',
  'c_enwik8_gpu_llm_track_b',
  'c_enwik8_hutter_arena',
  'c_silesia_hybrid_v62',
  'c_silesia_dna_cleanroom',
  'c_silesia_dna_r131_2g',
  'ai_cvetka_27b_local',
  'ai_rose_100to1',
  'cfh_muse_3d_ac0'
];

/* parametri za π-oder: samo k/n, brez merilnih vrednosti */
const PI_PRESETS = [[7, 6], [9, 8], [12, 10]];

const EMPTY_FACTS = {
  schema: '8z.showcase.facts/1',
  facts: {},
  sota_honest_limits: [],
  ip_matrix: [],
  fleet_public_names: [],
  ios_apps_public: [],
  manifest_sha256: ''
};

/* ------------------------------------------------------------------- besede */

const UI = {
  sl: {
    act: 'Dejanje',
    next: 'Naslednje dejanje',
    prev: 'Prejšnje dejanje',
    copy: 'Kopiraj ukaz',
    copied: 'Ukaz je v odložišču ✓',
    copyFail: 'Odložišče ni dosegljivo',
    live: 'Odpri javni vir ↗',
    labelCol: 'Dejstvo',
    valueCol: 'Vrednost',
    dateCol: 'Merjeno',
    shaCol: 'SHA-256',
    statusCol: 'R4',
    ipTierCol: 'Nivo',
    ipTextCol: 'Kaj je notri',
    noData: 'Podatek ni na voljo',
    noPublicSha: 'ni javnega SHA-256',
    shaArtifact: 'art',
    shaManifest: 'cert',
    shaReport: 'poročilo',
    chip: '⚡ Preizkusi čip',
    ctrlToggleRule: 'Vzorec ↔ Pravilo',
    ctrlPi: 'k/n',
    ctrlClaustrum: 'Projekcija / Vesolje',
    ctrlFinland: 'Tura ↔ Most 8zC',
    ctrlHutter: 'enwik8 ↔ Silesia',
    ctrlRose: 'SLIM/ASYM ↔ Kristal',
    ctrlMuse: '360° Otoki [D·S·A]',
    stage: 'Oder',
    manifest: 'manifest',
    factory: 'Modul ni na voljo',
    kioskEnd: 'Kiosk · konec'
  },
  en: {
    act: 'Act',
    next: 'Next act',
    prev: 'Previous act',
    copy: 'Copy command',
    copied: 'Command copied ✓',
    copyFail: 'Clipboard unavailable',
    live: 'Open public source ↗',
    labelCol: 'Fact',
    valueCol: 'Value',
    dateCol: 'Measured',
    shaCol: 'SHA-256',
    statusCol: 'R4',
    ipTierCol: 'Tier',
    ipTextCol: 'What is inside',
    noData: 'Not available',
    noPublicSha: 'no public SHA-256',
    shaArtifact: 'art',
    shaManifest: 'cert',
    shaReport: 'report',
    chip: '⚡ Test the chip',
    ctrlToggleRule: 'Pattern ↔ Rule',
    ctrlPi: 'k/n',
    ctrlClaustrum: 'Projection / Universe',
    ctrlFinland: 'Tour ↔ 8zC bridge',
    ctrlHutter: 'enwik8 ↔ Silesia',
    ctrlRose: 'SLIM/ASYM ↔ Crystal',
    ctrlMuse: '360° Islands [D·S·A]',
    stage: 'Stage',
    manifest: 'manifest',
    factory: 'Module not available',
    kioskEnd: 'Kiosk · end'
  }
};

/* --------------------------------------------------- vgrajeni fallback poti */

const FALLBACK_PROFILES = JSON.parse(`{
  "schema": "8z.showcase.profiles/1",
  "default": "60s",
  "profiles": [
    {
      "id": "60s", "label_sl": "60 s", "label_en": "60 s",
      "desc_sl": "5 dejanj · tihi SMS", "desc_en": "5 acts · silent SMS",
      "kiosk": false, "autoplay": true, "r4Expanded": false, "idleResetMs": 0,
      "steps": [
        { "study": "pattern", "act": 0, "ms": 10000, "factKey": "pattern_law", "altFactKey": null,
          "interaction": "toggleRule", "flowSlot": "F1", "pauseForInteract": false,
          "tag_sl": "MDL · vzorec", "tag_en": "MDL · pattern",
          "question_sl": "Kaj pa ti toliko delaš z AI?", "question_en": "What do you actually build with AI?" },
        { "study": "finland", "act": 0, "ms": 14000, "factKey": "tsp_finland_1h_browser", "altFactKey": null,
          "interaction": "finlandBridge", "flowSlot": "F3", "pauseForInteract": false,
          "tag_sl": "TSP · Finska", "tag_en": "TSP · Finland",
          "question_sl": "Koliko kilometrov obrne tvoj telefon v eni uri?", "question_en": "How many kilometres does your phone tour in one hour?" },
        { "study": "hutter", "act": 0, "ms": 14000, "factKey": "c_enwik8_gpu_llm_track_b", "altFactKey": "c_silesia_dna_cleanroom",
          "interaction": "hutterToggle", "flowSlot": "F4", "pauseForInteract": false,
          "tag_sl": "8zC · kompresija", "tag_en": "8zC · compression",
          "question_sl": "Kaj je najmanjši pošten opis datoteke?", "question_en": "What is the smallest honest description of a file?" },
        { "study": "ai8rose", "act": 1, "ms": 12000, "factKey": "ai_rose_100to1", "altFactKey": "ai_cvetka_27b_local",
          "interaction": "roseToggle", "flowSlot": "F4", "pauseForInteract": false,
          "tag_sl": "RoSE · destilacija", "tag_en": "RoSE · distillation",
          "question_sl": "Kaj ostane od besedila pri 100:1?", "question_en": "What remains of a text at 100:1?" },
        { "study": "claustrum", "act": 0, "ms": 10000, "factKey": "claustrum_fleet_r6", "altFactKey": null,
          "interaction": "claustrumTouch", "flowSlot": "F2", "pauseForInteract": false,
          "tag_sl": "R6 · jedro", "tag_en": "R6 · nucleus",
          "question_sl": "Kako izgleda možgansko jedro v živo?", "question_en": "What does a brain nucleus look like live?" }
      ]
    },
    {
      "id": "3m", "label_sl": "3–5 min", "label_en": "3–5 min",
      "desc_sl": "7 dejanj · R6 Celotno letalo + 3 postanki", "desc_en": "7 acts · R6 full aircraft + 3 stops",
      "kiosk": false, "autoplay": true, "r4Expanded": false, "idleResetMs": 0,
      "steps": [
        { "study": "pattern", "act": 0, "ms": 11000, "factKey": "pattern_law", "altFactKey": null,
          "interaction": "toggleRule", "flowSlot": "F1", "pauseForInteract": true,
          "tag_sl": "MDL · vzorec", "tag_en": "MDL · pattern",
          "question_sl": "Zakaj bi eno krivuljo zavrtel 48-krat?", "question_en": "Why rotate one curve 48 times?" },
        { "study": "pi", "act": 0, "ms": 11000, "factKey": "pi_by_area", "altFactKey": null,
          "interaction": "piSliders", "flowSlot": "F1", "pauseForInteract": false,
          "tag_sl": "π · mnogokotnik", "tag_en": "π · polygon",
          "question_sl": "Kaj ima mnogokotnik s številom π?", "question_en": "What does a polygon have to do with π?" },
        { "study": "claustrum", "act": 0, "ms": 12000, "factKey": "claustrum_fleet_r6", "altFactKey": null,
          "interaction": "claustrumTouch", "flowSlot": "F2", "pauseForInteract": false,
          "tag_sl": "R6 · jedro", "tag_en": "R6 · nucleus",
          "question_sl": "Kako izgleda možgansko jedro v živo?", "question_en": "What does a brain nucleus look like live?" },
        { "study": "finland", "act": 0, "ms": 14000, "factKey": "tsp_finland_1h_browser", "altFactKey": "bridge_tsp_8zc_finland",
          "interaction": "finlandBridge", "flowSlot": "F3", "pauseForInteract": true,
          "tag_sl": "TSP · Finska", "tag_en": "TSP · Finland",
          "question_sl": "Koliko kilometrov obrne tvoj telefon v eni uri?", "question_en": "How many kilometres does your phone tour in one hour?" },
        { "study": "hutter", "act": 0, "ms": 14000, "factKey": "c_silesia_hybrid_v62", "altFactKey": "c_enwik8_hutter_arena",
          "interaction": "hutterToggle", "flowSlot": "F4", "pauseForInteract": false,
          "tag_sl": "8zC · kompresija", "tag_en": "8zC · compression",
          "question_sl": "Kaj je najmanjši pošteni opis 100 MB?", "question_en": "What is the smallest honest description of 100 MB?" },
        { "study": "ai8rose", "act": 1, "ms": 12000, "factKey": "ai_cvetka_27b_local", "altFactKey": "ai_rose_100to1",
          "interaction": "roseToggle", "flowSlot": "F4", "pauseForInteract": true,
          "tag_sl": "RoSE · destilacija", "tag_en": "RoSE · distillation",
          "question_sl": "Kaj ostane od besedila pri 100:1?", "question_en": "What remains of a text at 100:1?" },
        { "study": "muse3d", "act": 0, "ms": 12000, "factKey": "cfh_muse_3d_ac0", "altFactKey": null,
          "interaction": "museOrbit", "flowSlot": "F5", "pauseForInteract": false,
          "tag_sl": "CFH · 3D", "tag_en": "CFH · 3D",
          "question_sl": "Kako vidiš 3D objekt brez uteži?", "question_en": "How do you see a 3D object with no weights?" }
      ]
    },
    {
      "id": "15m", "label_sl": "15+ min", "label_en": "15+ min",
      "desc_sl": "7 dejanj · UL FRI & R4 X-Ray", "desc_en": "7 acts · UL FRI & R4 X-Ray",
      "kiosk": false, "autoplay": false, "r4Expanded": true, "idleResetMs": 0,
      "steps": [
        { "study": "pattern", "act": 0, "ms": 0, "factKey": "pattern_law", "altFactKey": null,
          "interaction": "toggleRule", "flowSlot": "F1", "pauseForInteract": true,
          "tag_sl": "MDL · vzorec", "tag_en": "MDL · pattern",
          "question_sl": "Kako bi to razložil študentu na UL FRI?", "question_en": "How would you explain this to a UL FRI student?" },
        { "study": "pi", "act": 0, "ms": 0, "factKey": "pi_by_area", "altFactKey": null,
          "interaction": "piSliders", "flowSlot": "F1", "pauseForInteract": true,
          "tag_sl": "π · mnogokotnik", "tag_en": "π · polygon",
          "question_sl": "Kje se analitična meja sreča z numeriko?", "question_en": "Where does the analytic bound meet numerics?" },
        { "study": "claustrum", "act": 0, "ms": 0, "factKey": "claustrum_fleet_r6", "altFactKey": null,
          "interaction": "claustrumTouch", "flowSlot": "F2", "pauseForInteract": true,
          "tag_sl": "R6 · jedro", "tag_en": "R6 · nucleus",
          "question_sl": "Kaj od tega je merljivo in kaj je interpretacija?", "question_en": "What here is measured and what is interpretation?" },
        { "study": "finland", "act": 0, "ms": 0, "factKey": "tsp_finland_1h_browser", "altFactKey": "bridge_tsp_8zc_finland",
          "interaction": "finlandBridge", "flowSlot": "F3", "pauseForInteract": true,
          "tag_sl": "TSP · Finska", "tag_en": "TSP · Finland",
          "question_sl": "Kako primerjamo 1h hevristiko z objavljenim optimumom?", "question_en": "How do we compare a 1h heuristic with a published optimum?" },
        { "study": "hutter", "act": 0, "ms": 0, "factKey": "c_silesia_hybrid_v62", "altFactKey": "c_enwik8_hutter_arena",
          "interaction": "hutterToggle", "flowSlot": "F4", "pauseForInteract": true,
          "tag_sl": "8zC · kompresija", "tag_en": "8zC · compression",
          "question_sl": "Kaj je S v Hutter Prize in kaj v Track B?", "question_en": "What is S under Hutter Prize rules and what is it in Track B?" },
        { "study": "ai8rose", "act": 1, "ms": 0, "factKey": "ai_cvetka_27b_local", "altFactKey": "ai_rose_100to1",
          "interaction": "roseToggle", "flowSlot": "F4", "pauseForInteract": true,
          "tag_sl": "RoSE · destilacija", "tag_en": "RoSE · distillation",
          "question_sl": "Kje je meja med destilacijo in kodekom?", "question_en": "Where is the line between distillation and a codec?" },
        { "study": "muse3d", "act": 0, "ms": 0, "factKey": "cfh_muse_3d_ac0", "altFactKey": null,
          "interaction": "museOrbit", "flowSlot": "F5", "pauseForInteract": true,
          "tag_sl": "CFH · 3D", "tag_en": "CFH · 3D",
          "question_sl": "Kako ločimo raziskavo AC0 od medicinske naprave?", "question_en": "How do we keep AC0 research separate from a medical device?" }
      ]
    },
    {
      "id": "kiosk", "label_sl": "Kiosk", "label_en": "Kiosk",
      "desc_sl": "Podaš telefon v roke · QR + čip-test", "desc_en": "Hand the phone over · QR + chip test",
      "kiosk": true, "autoplay": true, "r4Expanded": false, "idleResetMs": 90000,
      "steps": [
        { "study": "pattern", "act": 0, "ms": 12000, "factKey": "pattern_law", "altFactKey": null,
          "interaction": "toggleRule", "flowSlot": "F1", "pauseForInteract": false,
          "tag_sl": "MDL · vzorec", "tag_en": "MDL · pattern",
          "question_sl": "Kaj vidiš na tem vzorcu?", "question_en": "What do you see in this pattern?" },
        { "study": "finland", "act": 2, "ms": 16000, "factKey": "tsp_finland_1h_browser", "altFactKey": "tsp_nu3496_ios_native",
          "interaction": "chipTest", "flowSlot": "F3", "pauseForInteract": false,
          "tag_sl": "TSP · čip-test", "tag_en": "TSP · chip test",
          "question_sl": "Preizkusi čip: kako hitro potuješ?", "question_en": "Test the chip: how fast do you travel?" },
        { "study": "hutter", "act": 0, "ms": 14000, "factKey": "c_silesia_dna_cleanroom", "altFactKey": "c_silesia_hybrid_v62",
          "interaction": "hutterToggle", "flowSlot": "F4", "pauseForInteract": false,
          "tag_sl": "8zC · kompresija", "tag_en": "8zC · compression",
          "question_sl": "Kaj je manjše: slika ali opis slike?", "question_en": "Which is smaller: the picture or its description?" },
        { "study": "ai8rose", "act": 1, "ms": 12000, "factKey": "ai_rose_100to1", "altFactKey": "ai_cvetka_27b_local",
          "interaction": "roseToggle", "flowSlot": "F4", "pauseForInteract": false,
          "tag_sl": "RoSE · destilacija", "tag_en": "RoSE · distillation",
          "question_sl": "Kaj ostane od besedila pri 100:1?", "question_en": "What remains of a text at 100:1?" },
        { "study": "muse3d", "act": 0, "ms": 12000, "factKey": "cfh_muse_3d_ac0", "altFactKey": null,
          "interaction": "museOrbit", "flowSlot": "F5", "pauseForInteract": false,
          "tag_sl": "CFH · 3D", "tag_en": "CFH · 3D",
          "question_sl": "Zavrti otoke in poglej, kaj ostane.", "question_en": "Orbit the islands and see what remains." }
      ]
    }
  ]
}`);

/* -------------------------------------------------------------------- stanje */

const state = {
  profile: null,
  profiles: [],
  index: 0,
  lang: 'sl',
  alt: false,
  facts: EMPTY_FACTS,
  factsFrom: 'none',
  kernel: null,
  kernelStudy: null,
  kernelFactory: null,
  w2: null,
  engine: 'w1',
  studies: new Map(),
  modulesBroken: new Set(),
  timer: 0,
  idleTimer: 0,
  paused: false,
  stepped: false,
  pendingAct: null,
  piIndex: 0,
  orbitDeg: 0,
  reducedMotion: false,
  hostBarUnlocked: false
};

let app = null;
let stage = null;

/* --------------------------------------------------------------- pripomočki */

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

function node(tag, opts) {
  const o = opts || {};
  const n = document.createElement(tag);
  if (o.className) n.className = o.className;
  if (o.text != null) n.textContent = String(o.text);
  if (o.attrs) {
    Object.keys(o.attrs).forEach((k) => {
      if (o.attrs[k] != null) n.setAttribute(k, String(o.attrs[k]));
    });
  }
  if (o.dataset) {
    Object.keys(o.dataset).forEach((k) => {
      if (o.dataset[k] != null) n.dataset[k] = String(o.dataset[k]);
    });
  }
  return n;
}

function setHidden(el, hidden) {
  if (!el) return;
  if (hidden) {
    el.setAttribute('hidden', '');
    if (el.style) el.style.display = 'none';
  } else {
    el.removeAttribute('hidden');
    if (el.style) el.style.removeProperty('display');
  }
}

function warn() {
  try {
    if (typeof console !== 'undefined' && console.warn) {
      console.warn.apply(console, ['[demo-app]'].concat(Array.prototype.slice.call(arguments)));
    }
  } catch (err) { /* tiho */ }
}

function pick(step, base, lang) {
  if (!step) return '';
  const a = step[base + '_' + lang];
  if (a != null && a !== '') return a;
  const b = step[base + '_sl'];
  if (b != null && b !== '') return b;
  return '';
}

function pathGet(root, path) {
  if (!root || typeof path !== 'string') return undefined;
  return path.split('.').reduce((acc, part) => {
    if (acc == null) return undefined;
    if (part === '') return acc;
    return acc[part];
  }, root);
}

/* ------------------------------------------------------------------- podatki */

function readInlineFacts() {
  const el = document.getElementById(FACTS_SCRIPT_ID);
  if (!el) return null;
  const raw = (el.textContent || '').trim();
  if (!raw || raw === '{}' || raw === 'null') return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.facts) return null;
    return parsed;
  } catch (err) {
    warn('showcase-facts ni veljaven JSON', err);
    return null;
  }
}

async function fetchJSON(url, timeoutMs) {
  if (typeof fetch !== 'function') return null;
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, timeoutMs) : 0;
  try {
    const init = { credentials: 'same-origin', cache: 'no-cache' };
    if (ctrl) init.signal = ctrl.signal;
    const res = await fetch(url, init);
    if (!res || !res.ok) return null;
    return await res.json();
  } catch (err) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function loadProfiles() {
  const remote = await fetchJSON(URL_PROFILES, HTTP_TIMEOUT_MS);
  if (remote && Array.isArray(remote.profiles) && remote.profiles.length) return remote;
  return FALLBACK_PROFILES;
}

/* Vgrajeni blok je v izvorni datoteki prazen ({}); v javnem buildu ga zapolni
   scripts/build_showcase_facts.py, zato je tam izris takojšen (0 ms).
   Kadar bloka še ni, podatke poberemo iz ./data/showcase_facts.json. */
async function resolveFacts() {
  const inline = readInlineFacts();
  if (inline) {
    state.factsFrom = 'inline';
    return inline;
  }
  const remote = await fetchJSON(URL_FACTS, HTTP_TIMEOUT_MS);
  if (remote && remote.facts) {
    state.factsFrom = 'remote';
    return remote;
  }
  state.factsFrom = 'none';
  return EMPTY_FACTS;
}

/* tiha osvežitev samo na https:, da vgrajeni blok ne zastara */
async function refreshFacts() {
  if (location.protocol !== 'https:') return;
  if (state.factsFrom !== 'inline') return;
  const fresh = await fetchJSON(URL_FACTS, HTTP_TIMEOUT_MS);
  if (!fresh || !fresh.facts) return;
  state.facts = fresh;
  renderChrome();
  renderR4();
  renderLiveLink();
}

/* ------------------------------------------------------------------- fakture */

function currentStep() {
  const steps = (state.profile && state.profile.steps) || [];
  return steps[state.index] || null;
}

function factBag() {
  return (state.facts && state.facts.facts) || {};
}

function currentFactKey() {
  const step = currentStep();
  if (!step) return '';
  if (state.alt && step.altFactKey) return step.altFactKey;
  return step.factKey || '';
}

function currentFact() {
  const key = currentFactKey();
  return key ? factBag()[key] || null : null;
}

function factText(f, lang) {
  if (!f) return '·';
  let raw = f.value;
  if (lang === 'en' && f.value_en != null && f.value_en !== '') raw = f.value_en;
  if (raw == null || raw === '') return '·';
  const unitRaw = (lang === 'en' && f.unit_en != null && f.unit_en !== '') ? f.unit_en : f.unit;
  const unit = unitRaw ? ' ' + unitRaw : '';
  return String(raw) + unit;
}

function guardrailText(f, lang) {
  if (!f) return UI[state.lang].noData;
  const g = lang === 'en' ? (f.r4_guardrail_en || f.r4_guardrail_sl) : (f.r4_guardrail_sl || f.r4_guardrail_en);
  return g || UI[lang].noData;
}

function shortSha(sha) {
  if (!sha) return '·';
  const s = String(sha);
  return s.length > 14 ? s.slice(0, 12) + '…' : s;
}

function formatShaCell(f, lang) {
  const t = UI[lang] || UI.sl;
  if (!f) return { text: '·', title: '' };
  const art = f.artifact_sha256 || null;
  const man = f.manifest_sha256 || null;
  const src = f.source_sha256 || art || man || null;
  const scope = (lang === 'en' ? (f.verification_scope_en || f.verification_scope_sl) : (f.verification_scope_sl || f.verification_scope_en)) || '';
  const ref = f.result_ref || '';
  if (!src) {
    const label = t.noPublicSha + (f.result_ref_short ? ' · ' + f.result_ref_short : '');
    const tip = [t.noPublicSha, ref, scope].filter(Boolean).join(' — ');
    return { text: label, title: tip };
  }
  const parts = [];
  if (art) parts.push(t.shaArtifact + ': ' + shortSha(art));
  if (man) parts.push((art ? t.shaManifest : t.shaReport) + ': ' + shortSha(man));
  if (!parts.length) parts.push(shortSha(src));
  const tipParts = [];
  if (art) tipParts.push('artifact (' + (f.artifact_name || 'file') + '): ' + art);
  if (man) tipParts.push('manifest (' + (f.manifest_name || 'report') + '): ' + man);
  if (scope) tipParts.push(scope);
  return { text: parts.join(' · '), title: tipParts.join(' | ') };
}

/* ---------------------------------------------------------------- postavitev */

function aspect() {
  const el = stage || app;
  const rect = el && el.getBoundingClientRect ? el.getBoundingClientRect() : { width: 16, height: 9 };
  const w = rect.width || 16;
  const h = rect.height || 9;
  return Math.round((w / Math.max(1, h)) * 1000) / 1000;
}

function actFor(step) {
  if (!step) return 0;
  if (Number.isInteger(state.pendingAct)) return state.pendingAct;
  return step.act | 0;
}

function actCount(api) {
  const a = api && api.acts;
  if (Array.isArray(a)) return a.length || 1;
  const n = Number(a);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/* ------------------------------------------------------------------- motorji */

function isW2Module(api) {
  return !!api && typeof api === 'object' && typeof api.mount === 'function';
}

async function loadStudy(id) {
  if (!id) return null;
  if (state.studies.has(id)) return state.studies.get(id);
  let promise;
  if (state.modulesBroken.has(id)) {
    promise = Promise.resolve(null);
  } else {
    promise = import(studyUrl(id))
      .then((mod) => (mod && (mod.default != null ? mod.default : mod)) || null)
      .catch((err) => {
        state.modulesBroken.add(id);
        warn('študija ni na voljo: ' + id, err);
        return null;
      });
  }
  state.studies.set(id, promise);
  return promise;
}

async function getKernelFactory() {
  if (state.kernelFactory) return state.kernelFactory;
  try {
    const mod = await import(KERNEL_URL);
    const factory = (mod && (mod.createKernel || mod.default)) || null;
    if (typeof factory !== 'function') throw new Error('createKernel ni funkcija');
    state.kernelFactory = factory;
    return factory;
  } catch (err) {
    warn('hero-kernel ni na voljo', err);
    return null;
  }
}

async function getKernel() {
  if (state.kernel) return state.kernel;
  const factory = await getKernelFactory();
  if (!factory) return null;
  try {
    state.kernel = factory(stage, {
      facts: state.facts,
      lang: state.lang,
      theme: 'dark',
      bindPointer: false,
      onMetric: handleMetric
    });
  } catch (err) {
    warn('kernel se ni zagnal', err);
    state.kernel = null;
  }
  return state.kernel;
}

function kernelCanvases() {
  if (!stage) return [];
  return Array.from(stage.children).filter((child) => {
    return child && child.tagName && child.tagName.toLowerCase() === 'canvas';
  });
}

function hideKernelLayers(hide) {
  kernelCanvases().forEach((c) => setHidden(c, hide));
}

function clearStageFeedback() {
  const fb = $('#stage-fallback');
  if (fb) fb.remove();
}

function showStageFeedback(step) {
  clearStageFeedback();
  const t = UI[state.lang];
  const box = node('div', {
    className: 'stage-fallback',
    attrs: { id: 'stage-fallback', role: 'status' },
    text: t.factory + ': ' + (step && step.study ? step.study : '?')
  });
  if (stage) stage.append(box);
}

async function mountKernelStudy(api, step) {
  teardownW2();
  const kernel = await getKernel();
  if (!kernel) {
    showStageFeedback(step);
    return;
  }
  state.engine = 'w1';
  if (stage) stage.dataset.engine = 'w1';
  if (app) app.dataset.engine = 'w1';
  setHidden($('#w2-stage-host'), true);
  hideKernelLayers(false);

  const svg = $('#inline-pattern-svg');
  setHidden(svg, step.study !== 'pattern');
  if (svg) svg.dataset.mode = state.alt ? 'rule' : 'pattern';

  try { if (typeof kernel.setLang === 'function') kernel.setLang(state.lang); } catch (err) { warn('setLang', err); }
  try { kernel.loadStudy(api, actFor(step)); } catch (err) { warn('loadStudy', err); }
  try { if (typeof kernel.setComposition === 'function') kernel.setComposition(aspect()); } catch (err) { warn('setComposition', err); }
  try { if (typeof kernel.resume === 'function') kernel.resume(); } catch (err) { warn('resume', err); }

  state.kernelStudy = api;
  clearStageFeedback();
}

async function mountW2Study(api, step) {
  teardownW2();
  try { if (state.kernel && typeof state.kernel.pause === 'function') state.kernel.pause(); } catch (err) { /* tiho */ }
  hideKernelLayers(true);
  setHidden($('#inline-pattern-svg'), true);

  const host = $('#w2-stage-host');
  if (!host) {
    showStageFeedback(step);
    return;
  }
  setHidden(host, false);
  if (stage) stage.dataset.engine = 'w2';
  if (app) app.dataset.engine = 'w2';

  state.engine = 'w2';
  state.w2 = { mod: api, host: host };

  const ctx = makeCtx();
  let act = actFor(step);
  const total = actCount(api);
  if (total > 0) act = Math.max(0, Math.min(total - 1, act));

  try {
    api.mount(host, ctx);
    if (typeof api.composition === 'function') api.composition(aspect());
    if (typeof api.play === 'function') api.play(act);
  } catch (err) {
    warn('W2 modul se ni montiral', err);
    showStageFeedback(step);
    return;
  }
  clearStageFeedback();
}

function teardownW2() {
  const cur = state.w2;
  state.w2 = null;
  if (!cur) return;
  try { if (typeof cur.mod.pause === 'function') cur.mod.pause(); } catch (err) { /* tiho */ }
  try { if (typeof cur.mod.destroy === 'function') cur.mod.destroy(); } catch (err) { /* tiho */ }
  try { cur.host.replaceChildren(); } catch (err) { /* tiho */ }
  setHidden(cur.host, true);
}

async function mountEngine(step) {
  if (!step) return;
  const api = await loadStudy(step.study);
  if (!api) {
    teardownW2();
    hideKernelLayers(true);
    showStageFeedback(step);
    return;
  }
  if (isW2Module(api)) await mountW2Study(api, step);
  else await mountKernelStudy(api, step);
}

/* ------------------------------------------------------------------ ctx.fact */

function makeCtx() {
  return {
    fact(key, fallback) {
      const bag = factBag();
      if (bag && typeof key === 'string' && key !== '') {
        if (Object.prototype.hasOwnProperty.call(bag, key) && bag[key] != null) return bag[key];
        if (key.indexOf('.') >= 0) {
          const hit = pathGet(bag, key);
          if (hit !== undefined) return hit;
          const alt = pathGet(state.facts, key);
          if (alt !== undefined) return alt;
        }
      }
      return fallback;
    },
    lang: state.lang,
    theme: 'dark',
    reducedMotion: state.reducedMotion,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    aspect: aspect(),
    onMetric: handleMetric
  };
}

function handleMetric(metric) {
  const box = $('#act-metric');
  if (!box) return;
  if (!metric) {
    setHidden(box, true);
    box.textContent = '·';
    return;
  }
  const parts = [];
  if (metric.label != null) parts.push(String(metric.label));
  if (metric.value != null) parts.push(String(metric.value));
  if (metric.unit != null) parts.push(String(metric.unit));
  if (!parts.length) {
    setHidden(box, true);
    return;
  }
  box.textContent = parts.join(' ');
  setHidden(box, false);
}

/* ------------------------------------------------------------------ interakcija */

function sendInteract(evt) {
  const step = currentStep();
  state.stepped = true;
  schedule();
  armIdle();
  const payload = Object.assign({ slot: step ? step.interaction : '' }, evt || {});
  payload.lang = state.lang;
  payload.alt = state.alt;
  payload.t = Date.now();
  try {
    if (state.engine === 'w2' && state.w2 && typeof state.w2.mod.interact === 'function') {
      state.w2.mod.interact(payload);
    } else if (state.kernel && typeof state.kernel.interact === 'function') {
      state.kernel.interact(payload);
    }
  } catch (err) {
    warn('interact', err);
  }
}

/* -------------------------------------------------------------------- kontrola */

function buildControl(step) {
  const t = UI[state.lang];
  const wrap = node('div', { className: 'control', dataset: { control: step.interaction || '' } });

  const button = (label, role, onClick, opts) => {
    const o = opts || {};
    const b = node('button', {
      className: o.primary ? 'btn btn-ctl btn-primary' : 'btn btn-ctl',
      text: label,
      attrs: { type: 'button' }
    });
    b.dataset.role = role;
    if (o.pressed != null) b.setAttribute('aria-pressed', o.pressed ? 'true' : 'false');
    b.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      onClick(ev);
    });
    return b;
  };

  /* oznaka preklopa se sestavi iz TRENUTNIH dejstev, ne iz vpisanih številk */
  const pairLabel = (primaryKey, altKey, fallback) => {
    const bag = factBag();
    const a = bag[primaryKey];
    const b = altKey ? bag[altKey] : null;
    if (a && b) return factText(a, state.lang) + ' ↔ ' + factText(b, state.lang);
    return fallback;
  };

  const toggle = (label, role) => button(label, role, () => {
    state.alt = !state.alt;
    renderChrome();
    sendInteract({ type: 'toggle', factKey: currentFactKey() });
  }, { pressed: state.alt });

  switch (step.interaction) {
    case 'toggleRule':
      wrap.append(toggle(t.ctrlToggleRule, 'toggle-rule'));
      break;

    case 'piSliders': {
      const preset = PI_PRESETS[state.piIndex % PI_PRESETS.length];
      wrap.append(button(t.ctrlPi + ' ' + preset[0] + '/' + preset[1], 'pi-slider', () => {
        state.piIndex = (state.piIndex + 1) % PI_PRESETS.length;
        const next = PI_PRESETS[state.piIndex];
        renderChrome();
        sendInteract({ type: 'param', k: next[0], n: next[1] });
      }));
      break;
    }

    case 'claustrumTouch':
      wrap.append(toggle(t.ctrlClaustrum, 'claustrum-view'));
      break;

    case 'finlandBridge':
      wrap.append(toggle(t.ctrlFinland, 'finland-bridge'));
      wrap.append(button(t.chip, 'chip-test', () => {
        sendInteract({ type: 'chip-test' });
      }));
      break;

    case 'chipTest':
      wrap.append(button(t.chip, 'chip-test', () => {
        sendInteract({ type: 'chip-test' });
      }, { primary: true }));
      break;

    case 'hutterToggle':
      wrap.append(toggle(pairLabel(step.factKey, step.altFactKey, t.ctrlHutter), 'hutter-toggle'));
      break;

    case 'roseToggle':
      wrap.append(toggle(pairLabel(step.factKey, step.altFactKey, t.ctrlRose), 'rose-toggle'));
      break;

    case 'museOrbit':
      wrap.append(button(t.ctrlMuse + ' · ' + state.orbitDeg + '°', 'muse-orbit', () => {
        state.orbitDeg = (state.orbitDeg + 120) % 360;
        renderChrome();
        sendInteract({ type: 'orbit', deg: state.orbitDeg });
      }));
      break;

    default:
      break;
  }

  return wrap;
}

/* --------------------------------------------------------------------- chrome */

function renderChrome() {
  const step = currentStep();
  if (!step || !app) return;
  const lang = state.lang;
  const t = UI[lang];
  const f = currentFact();
  const steps = (state.profile && state.profile.steps) || [];
  const total = steps.length || 1;
  const key = currentFactKey();

  app.dataset.profile = state.profile ? state.profile.id : '';
  app.dataset.lang = lang;
  app.dataset.kiosk = state.profile && state.profile.kiosk ? 'true' : 'false';
  app.dataset.progress = String(state.index);
  app.dataset.interaction = step.interaction || '';

  document.documentElement.setAttribute('lang', lang);
  document.documentElement.dataset.lang = lang;

  const kicker = $('#act-kicker');
  if (kicker) {
    kicker.textContent = t.act + ' ' + (state.index + 1) + '/' + total + ' · ' + pick(step, 'tag', lang);
  }

  const question = $('#act-question');
  if (question) question.textContent = pick(step, 'question', lang);

  const headline = $('#act-headline');
  if (headline) {
    headline.textContent = factText(f, lang);
    headline.dataset.fact = key;
    headline.dataset.factField = 'value';
  }

  const guardrail = $('#act-guardrail');
  if (guardrail) guardrail.dataset.fact = key;
  const gtext = $('#act-guardrail-text');
  if (gtext) gtext.textContent = guardrailText(f, lang);
  const gtag = $('#act-guardrail-tag');
  if (gtag) {
    gtag.textContent = 'R4';
    gtag.dataset.status = (f && f.r4_status) || '';
  }

  const svg = $('#inline-pattern-svg');
  if (svg) {
    svg.dataset.mode = state.alt ? 'rule' : 'pattern';
    svg.setAttribute('aria-label', state.alt
      ? (lang === 'en' ? 'One rule, zero stored curves' : 'Eno pravilo, nič shranjenih krivulj')
      : (lang === 'en' ? 'One pattern from one curve and 48 rotations of 7.5 degrees' : 'En vzorec iz ene krivulje in 48 zasukov po 7,5 stopinje'));
  }

  const bar = $('#progress-bar');
  if (bar) {
    bar.dataset.progress = String(state.index);
    bar.setAttribute('aria-valuemin', '1');
    bar.setAttribute('aria-valuemax', String(total));
    bar.setAttribute('aria-valuenow', String(state.index + 1));
  }
  const pct = Math.round(((state.index + 1) / total) * 100);
  const fill = $('.progress-fill');
  if (fill) {
    fill.dataset.progress = String(state.index);
    fill.dataset.percent = String(pct);
    if (fill.style) {
      fill.style.setProperty('--fill', pct + '%');
      fill.style.width = pct + '%';
    }
  }
  renderDots(total);

  const controls = $('#act-controls');
  if (controls) {
    controls.setAttribute('aria-label', (lang === 'en' ? 'Tactile trigger' : 'Taktilni sprožilec') + ': ' + (step.interaction || ''));
    controls.replaceChildren(buildControl(step));
  }

  const nextBtn = $('#tap-next');
  if (nextBtn) nextBtn.setAttribute('aria-label', t.next);
  const prevBtn = $('#tap-prev');
  if (prevBtn) prevBtn.setAttribute('aria-label', t.prev);
  const langBtn = $('#btn-lang');
  if (langBtn) {
    langBtn.textContent = lang === 'sl' ? 'SL / EN' : 'EN / SL';
    langBtn.setAttribute('aria-label', lang === 'sl' ? 'Preklopi v angleščino' : 'Switch to Slovene');
  }
  const copyBtn = $('#btn-copy-nas');
  if (copyBtn) copyBtn.textContent = t.copy;
  const liveLink = $('#r4-live-link');
  if (liveLink) liveLink.textContent = t.live;

  $$('[data-external]').forEach((n) => {
    n.classList.toggle('kiosk-hide', !!(state.profile && state.profile.kiosk));
  });

  renderProfileOptions();
  updateCopyState('·');
}

function renderDots(total) {
  const ol = $('#progress-dots');
  if (!ol) return;
  if (ol.dataset.count !== String(total)) {
    const items = [];
    for (let i = 0; i < total; i += 1) {
      items.push(node('li', { className: 'progress-dot', dataset: { index: String(i) } }));
    }
    ol.replaceChildren.apply(ol, items);
    ol.dataset.count = String(total);
  }
  $$('.progress-dot', ol).forEach((li, i) => {
    const isActive = i === state.index;
    li.classList.toggle('is-active', isActive);
    li.classList.toggle('is-done', i < state.index);
    li.dataset.state = isActive ? 'active' : (i < state.index ? 'done' : 'todo');
  });
}

/* ---------------------------------------------------------------- R4 predal */

function renderR4() {
  const lang = state.lang;
  const t = UI[lang];
  const bag = factBag();

  const tbody = $('#r4-facts-tbody');
  if (tbody) {
    const rows = FACT_KEYS.map((key) => {
      const f = bag[key] || null;
      const tr = node('tr', { dataset: { fact: key } });
      const shaInfo = formatShaCell(f, lang);
      tr.append(
        node('th', { className: 'cell-label', attrs: { scope: 'row' }, text: f ? ((lang === 'en' ? f.label_en : f.label_sl) || key) : key }),
        node('td', { className: 'cell-value chip-mono', text: f ? factText(f, lang) : '·' }),
        node('td', { className: 'cell-date', text: (f && f.verified_date) || '·' }),
        node('td', {
          className: 'cell-sha chip-mono',
          text: shaInfo.text,
          attrs: shaInfo.title ? { title: shaInfo.title } : undefined,
          dataset: {
            artifactSha256: (f && f.artifact_sha256) || '',
            manifestSha256: (f && f.manifest_sha256) || ''
          }
        }),
        node('td', {
          className: 'cell-status',
          text: (f && f.r4_status) || '·',
          dataset: { status: (f && f.r4_status) || '' }
        })
      );
      return tr;
    });
    tbody.replaceChildren.apply(tbody, rows);
  }

  const manifest = $('#r4-manifest-sha');
  if (manifest) {
    const sha = state.facts && state.facts.manifest_sha256;
    manifest.textContent = sha ? (t.manifest + ' ' + shortSha(sha)) : '·';
    manifest.dataset.sha = sha || '';
  }

  const limits = $('#r4-limits-list');
  if (limits) {
    const src = (state.facts && state.facts.sota_honest_limits) || [];
    const items = src.map((item) => {
      const text = lang === 'en' ? (item.en || item.sl) : (item.sl || item.en);
      return node('li', { className: 'r4-item', dataset: { id: item.id || '' }, text: text || '·' });
    });
    limits.replaceChildren.apply(limits, items.length ? items : [node('li', { className: 'r4-item', text: t.noData })]);
  }

  const ipBody = $('#r4-ip-tbody');
  if (ipBody) {
    const src = (state.facts && state.facts.ip_matrix) || [];
    const rows = src.map((row) => {
      const tr = node('tr', { dataset: { tier: row.tier || '' } });
      tr.append(
        node('th', { className: 'cell-tier', attrs: { scope: 'row' }, text: row.tier || '·' }),
        node('td', { className: 'cell-text', text: (lang === 'en' ? (row.en || row.sl) : (row.sl || row.en)) || '·' })
      );
      return tr;
    });
    ipBody.replaceChildren.apply(ipBody, rows);
  }

  renderLiveLink();
  updateCopyState('·');
}

function renderLiveLink() {
  const link = $('#r4-live-link');
  if (!link) return;
  const f = currentFact();
  const href = f && f.public_url;
  if (!href) {
    link.setAttribute('href', './');
    link.dataset.fact = '';
    return;
  }
  let resolved = href;
  try { resolved = new URL(href, location.origin).href; } catch (err) { resolved = href; }
  link.setAttribute('href', resolved);
  link.dataset.fact = currentFactKey();
}

function updateCopyState(text) {
  const out = $('#copy-state');
  if (out) out.textContent = text;
}

async function copyText(text) {
  if (!text) return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) { /* padec na execCommand */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.className = 'sr-only';
    document.body.append(ta);
    ta.select();
    const ok = typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
    ta.remove();
    return !!ok;
  } catch (err) {
    return false;
  }
}

/* ------------------------------------------------------------------ dialogi */

function openDialog(dialog) {
  if (!dialog) return;
  let opened = false;
  try {
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
      opened = true;
    }
  } catch (err) { opened = false; }
  if (!opened) dialog.setAttribute('open', '');
}

function closeDialog(dialog) {
  if (!dialog) return;
  try {
    if (typeof dialog.close === 'function' && dialog.hasAttribute('open')) {
      dialog.close();
      return;
    }
  } catch (err) { /* tiho */ }
  dialog.removeAttribute('open');
}

/* -------------------------------------------------------------- potek profila */

function schedule() {
  clearTimeout(state.timer);
  const step = currentStep();
  if (!step) return;
  const profile = state.profile || {};
  if (!profile.autoplay) return;
  if (state.paused || document.hidden) return;
  if (step.pauseForInteract && !state.stepped) return;
  const ms = Math.max(MIN_STEP_MS, Number(step.ms) || 0);
  if (!ms) return;
  state.timer = setTimeout(() => {
    if (state.paused || document.hidden) return;
    next();
  }, ms);
}

function armIdle() {
  clearTimeout(state.idleTimer);
  const profile = state.profile || {};
  const ms = Number(profile.idleResetMs) || 0;
  if (!ms) return;
  state.idleTimer = setTimeout(() => {
    if (state.paused || document.hidden) return;
    hideEnd();
    show(0);
  }, ms);
}

async function show(index, opts) {
  const o = opts || {};
  const steps = (state.profile && state.profile.steps) || [];
  if (!steps.length) return;
  clearTimeout(state.timer);
  const clamped = Math.max(0, Math.min(steps.length - 1, index | 0));
  state.index = clamped;
  state.alt = false;
  state.stepped = false;
  state.pendingAct = Number.isInteger(o.actOverride) ? o.actOverride : null;
  hideEnd();
  renderChrome();
  await mountEngine(currentStep());
  renderLiveLink();
  renderVideo(currentStep());
  schedule();
  armIdle();
}

function next() {
  const steps = (state.profile && state.profile.steps) || [];
  if (!steps.length) return;
  if (state.index + 1 >= steps.length) {
    endProfile();
    return;
  }
  show(state.index + 1);
}

function prev() {
  if (state.index <= 0) {
    show(0);
    return;
  }
  show(state.index - 1);
}

function endProfile() {
  clearTimeout(state.timer);
  try { if (state.kernel && typeof state.kernel.pause === 'function') state.kernel.pause(); } catch (err) { /* tiho */ }
  try { if (state.w2 && typeof state.w2.mod.pause === 'function') state.w2.mod.pause(); } catch (err) { /* tiho */ }
  const kind = state.profile && state.profile.kiosk ? 'kiosk' : '60';
  showEnd(kind);
}

function showEnd(kind) {
  const overlay = $('#end-overlay');
  if (!overlay) return;
  overlay.dataset.kind = kind;
  setHidden(overlay, false);
  setHidden($('#kiosk-end'), kind !== 'kiosk');
  setHidden($('#end-60'), kind !== '60');
  const first = overlay.querySelector('button');
  if (first && typeof first.focus === 'function') {
    try { first.focus({ preventScroll: true }); } catch (err) { try { first.focus(); } catch (e) { /* tiho */ } }
  }
}

function hideEnd() {
  const overlay = $('#end-overlay');
  if (!overlay) return;
  setHidden(overlay, true);
  overlay.dataset.kind = '';
}

function startChipTest() {
  const steps = (state.profile && state.profile.steps) || [];
  const idx = steps.findIndex((s) => s.study === 'finland');
  if (idx < 0) {
    sendInteract({ type: 'chip-test' });
    return;
  }
  hideEnd();
  show(idx, { actOverride: 2 });
}

/* ------------------------------------------------------------------ kiosk QR */

/* 37 × 37 QR (verzija 5, ECC L, byte mode) za https://www.mdlxdcc.org/demo/.
   Matrika je v index.html kot data-qr-b64 (1 bit = 1 modul, 1369 bitov);
   tu se samo prelije v en <path>, brez mrežnega dostopa in brez knjižnic. */
function paintKioskQr() {
  const svg = document.getElementById('kiosk-qr-svg');
  if (!svg || svg.dataset.qrPainted === 'true') return;
  const b64 = svg.getAttribute('data-qr-b64') || '';
  const path = svg.querySelector('path.qr-modules');
  if (!b64 || !path) return;
  let bin = '';
  try { bin = atob(b64); } catch (err) { warn('QR zapis ni berljiv', err); return; }
  const size = 37;
  const need = Math.ceil((size * size) / 8);
  if (bin.length < need) { warn('QR zapis je prekratek'); return; }
  const bit = (r, c) => {
    const i = r * size + c;
    return (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
  };
  let d = '';
  for (let r = 0; r < size; r += 1) {
    let c = 0;
    while (c < size) {
      if (!bit(r, c)) { c += 1; continue; }
      const start = c;
      while (c < size && bit(r, c)) c += 1;
      const len = c - start;
      d += 'M' + start + ' ' + r + 'h' + len + 'v1h-' + len + 'z';
    }
  }
  path.setAttribute('d', d);
  svg.dataset.qrPainted = 'true';
}

/* --------------------------------------------------------------- Flow video */

function renderVideo(step) {
  const layer = $('#v11-video-layer');
  if (!layer) return;
  const media = (state.facts && state.facts.flow_media) || null;
  const slot = step && step.flowSlot;
  const spec = (slot && media && media[slot]) || null;
  if (!spec) {
    stopVideo();
    setHidden(layer, true);
    layer.dataset.slot = '';
    return;
  }
  const apply = () => {
    const video = $('#bg-flow-video');
    const poster = $('#bg-flow-poster');
    if (poster && spec.poster) {
      poster.setAttribute('src', spec.poster);
      setHidden(poster, false);
    }
    if (video) {
      if (spec.src && !state.reducedMotion) {
        if (video.getAttribute('src') !== spec.src) video.setAttribute('src', spec.src);
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        const p = video.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } else {
        try { video.pause(); } catch (err) { /* tiho */ }
        video.removeAttribute('src');
      }
    }
    layer.dataset.slot = slot;
    setHidden(layer, false);
  };
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(apply, { timeout: 900 });
  } else {
    setTimeout(apply, 160);
  }
}

function stopVideo() {
  const video = $('#bg-flow-video');
  if (!video) return;
  try { video.pause(); } catch (err) { /* tiho */ }
  video.removeAttribute('src');
}

/* ---------------------------------------------------------------- profilna plošča */

function renderProfileOptions() {
  const current = state.profile ? state.profile.id : '';
  $$('.profile-option[data-profile-id]').forEach((btn) => {
    const on = btn.dataset.profileId === current;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

async function selectProfile(id) {
  const found = (state.profiles || []).find((p) => p.id === id);
  if (!found) return;
  state.profile = found;
  closeDialog($('#profile-sheet'));
  syncUrl();
  await show(0);
}

/* -------------------------------------------------------------------- kiosk */

function syncUrl() {
  try {
    const params = new URLSearchParams(location.search);
    if (state.profile) params.set('mode', state.profile.id);
    params.set('lang', state.lang);
    const qs = params.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  } catch (err) { /* tiho */ }
}

function unlockHostBar() {
  if (state.hostBarUnlocked) return;
  state.hostBarUnlocked = true;
  setHidden($('#host-bar'), false);
  if (app) app.dataset.hostbar = 'true';
  try {
    const bridge = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.bdHost;
    if (bridge && typeof bridge.postMessage === 'function') bridge.postMessage({ type: 'unlockHostBar' });
  } catch (err) { /* tiho */ }
}

/* ------------------------------------------------------------ service worker */

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const proto = location.protocol;
  const host = location.hostname;
  const allowed = proto === 'https:' || host === '127.0.0.1' || host === 'localhost';
  if (!allowed || proto === 'bdlab:') return;
  try {
    navigator.serviceWorker.register('./sw.js', { scope: '/demo/' }).catch(() => {});
  } catch (err) { /* tiho */ }
}

/* ------------------------------------------------------------------- vezave */

function wireStaticChrome() {
  const nextBtn = $('#tap-next');
  if (nextBtn) nextBtn.addEventListener('click', (ev) => { ev.preventDefault(); next(); });

  const prevBtn = $('#tap-prev');
  if (prevBtn) prevBtn.addEventListener('click', (ev) => { ev.preventDefault(); prev(); });

  const langBtn = $('#btn-lang');
  if (langBtn) {
    langBtn.addEventListener('click', (ev) => {
      ev.preventDefault();
      setLang(state.lang === 'sl' ? 'en' : 'sl');
    });
  }

  const profileBtn = $('#btn-profile');
  if (profileBtn) {
    profileBtn.addEventListener('click', (ev) => {
      ev.preventDefault();
      renderProfileOptions();
      openDialog($('#profile-sheet'));
    });
  }

  const r4Btn = $('#btn-r4');
  if (r4Btn) {
    r4Btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      renderR4();
      openDialog($('#r4-drawer'));
    });
  }

  $$('.profile-option[data-profile-id]').forEach((opt) => {
    opt.addEventListener('click', (ev) => {
      ev.preventDefault();
      selectProfile(opt.dataset.profileId);
    });
  });

  const copyBtn = $('#btn-copy-nas');
  if (copyBtn) {
    copyBtn.addEventListener('click', async (ev) => {
      ev.preventDefault();
      const key = currentFactKey();
      const f = key ? factBag()[key] : null;
      const cmd = (f && f.verify_cmd) || '';
      const ok = await copyText(cmd);
      updateCopyState(ok ? UI[state.lang].copied : UI[state.lang].copyFail);
      copyBtn.dataset.state = ok ? 'ok' : 'fail';
    });
  }

  document.addEventListener('click', (ev) => {
    const target = ev.target;
    if (!target || typeof target.closest !== 'function') return;

    const closer = target.closest('[data-close]');
    if (closer) {
      ev.preventDefault();
      const id = closer.dataset.close;
      const el = id ? document.getElementById(id) : null;
      if (el) {
        if (el.tagName === 'DIALOG') closeDialog(el);
        else setHidden(el, true);
      }
      return;
    }

    const action = target.closest('[data-action]');
    if (action) {
      ev.preventDefault();
      const kind = action.dataset.action;
      if (kind === 'restart') { hideEnd(); show(0); }
      else if (kind === 'chip-test') { startChipTest(); }
      else if (kind === 'profile') { hideEnd(); renderProfileOptions(); openDialog($('#profile-sheet')); }
    }
  });

  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (ev) => {
      if (ev.target === dialog) closeDialog(dialog);
    });
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    const open = document.querySelector('dialog[open]');
    if (ev.key === 'Escape') {
      if (open) { closeDialog(open); ev.preventDefault(); }
      else if (!$('#end-overlay') || $('#end-overlay').hasAttribute('hidden') === false) { hideEnd(); }
      return;
    }
    if (open) return;
    if (ev.key === 'ArrowRight' || ev.key === ' ' || ev.key === 'Spacebar') {
      ev.preventDefault();
      next();
    } else if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      prev();
    }
  });

  if (stage) {
    stage.addEventListener('pointerdown', (ev) => {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      sendInteract({
        type: 'tap',
        x: ev.clientX - rect.left,
        y: ev.clientY - rect.top,
        u: (ev.clientX - rect.left) / w,
        v: (ev.clientY - rect.top) / h
      });
      armIdle();
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      state.paused = true;
      clearTimeout(state.timer);
      try { if (state.kernel && typeof state.kernel.pause === 'function') state.kernel.pause(); } catch (err) { /* tiho */ }
      try { if (state.w2 && typeof state.w2.mod.pause === 'function') state.w2.mod.pause(); } catch (err) { /* tiho */ }
      stopVideo();
    } else {
      state.paused = false;
      try { if (state.kernel && typeof state.kernel.resume === 'function') state.kernel.resume(); } catch (err) { /* tiho */ }
      schedule();
    }
  });

  window.addEventListener('resize', () => {
    const a = aspect();
    try {
      if (state.kernel && typeof state.kernel.setComposition === 'function') state.kernel.setComposition(a);
    } catch (err) { /* tiho */ }
    try {
      if (state.w2 && typeof state.w2.mod.composition === 'function') state.w2.mod.composition(a);
    } catch (err) { /* tiho */ }
  });

  wireHostBar();
}

function wireHostBar() {
  const trigger = $('#brand-host-trigger');
  if (!trigger) return;
  let holdTimer = 0;
  let taps = [];

  const cancelHold = () => {
    if (holdTimer) clearTimeout(holdTimer);
    holdTimer = 0;
    trigger.dataset.hold = 'false';
  };

  trigger.addEventListener('pointerdown', () => {
    trigger.dataset.hold = 'true';
    if (holdTimer) clearTimeout(holdTimer);
    holdTimer = setTimeout(() => {
      cancelHold();
      unlockHostBar();
    }, HOLD_MS);
  });

  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((type) => {
    trigger.addEventListener(type, cancelHold);
  });

  trigger.addEventListener('click', (ev) => {
    ev.preventDefault();
    const now = Date.now();
    taps = taps.filter((t) => now - t < TRIPLE_TAP_WINDOW_MS);
    taps.push(now);
    if (taps.length >= TRIPLE_TAP_COUNT) {
      taps = [];
      unlockHostBar();
    }
  });

  trigger.addEventListener('contextmenu', (ev) => ev.preventDefault());
}

function setLang(lang) {
  state.lang = lang === 'en' ? 'en' : 'sl';
  renderChrome();
  renderR4();
  renderLiveLink();
  try { if (state.kernel && typeof state.kernel.setLang === 'function') state.kernel.setLang(state.lang); } catch (err) { /* tiho */ }
  const step = currentStep();
  if (step) mountEngine(step).then(() => schedule());
  syncUrl();
}

/* ---------------------------------------------------------------------- zagon */

function normalizeProfileId(want, profiles) {
  const list = profiles || [];
  const fallback = FALLBACK_PROFILES.default || (list[0] && list[0].id) || '60s';
  if (!want) return fallback;
  const w = String(want).toLowerCase();
  if (w === 'expert') return '15m';
  const hit = list.find((p) => p.id === w);
  return hit ? hit.id : fallback;
}

async function boot() {
  app = document.getElementById(APP_ID);
  if (!app) return;
  stage = document.getElementById('study-stage') || app;

  state.reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  state.facts = await resolveFacts();

  const params = new URLSearchParams(location.search);
  const wantLang = (params.get('lang') || '').toLowerCase();
  state.lang = wantLang === 'en' ? 'en' : 'sl';

  const bundle = await loadProfiles();
  state.profiles = bundle.profiles || FALLBACK_PROFILES.profiles;
  const wanted = normalizeProfileId((params.get('mode') || '').toLowerCase(), state.profiles);
  state.profile = state.profiles.find((p) => p.id === wanted) || state.profiles[0];

  wireStaticChrome();
  renderR4();
  syncUrl();

  paintKioskQr();
  registerServiceWorker();

  await show(0);

  refreshFacts();
}

boot();
