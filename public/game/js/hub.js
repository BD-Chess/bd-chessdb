import { ALL_SCENARIOS, DOMAIN_LABELS, LEVEL_LABELS } from './scenarios-all.js';
import { SocraticSession, buildCleanExternalPrompt } from './socratic-engine.js';

/* =========================================================
   Konstante in privzete vrednosti
   ========================================================= */
const LANGS = ['sl', 'en'];
const THEMES = ['dark', 'light'];
const LEVELS = ['os', 'ss', 'uni'];
const DOMAINS = ['all', 'physics', 'computers', 'languages', 'math', 'algorithms'];
const FONT_MIN = 0.8;
const FONT_MAX = 1.5;
const FONT_STEP = 0.1;

const LS_KEYS = {
  lang: 'mdlxdcc-lang',
  theme: 'mdlxdcc-theme',
  font: 'mdlxdcc-font',
  level: 'mdlxdcc-level',
  progress: 'mdlxdcc-game-progress-v2'
};

/* =========================================================
   Prevodi (vsi data-i18n ključi iz index.html)
   ========================================================= */
const I18N = {
  sl: {
    'skip': 'Preskoči na vsebino',
    'brand': 'Pred izumom',
    'hero.title': 'Pred izumom – izumljaj z umetno inteligenco',
    'hero.lead': 'Postavi se v trenutek tik pred velikim odkritjem. Ne poznaš odgovora – imaš le problem, omejitve takratnega časa, deterministični mikro-laboratorij in Sokratovega vodnika, ki sprašuje, namesto da bi razkrival.',
    'deep.label': '📖 Poglobljene 5-dejanske zgodbe (z živo AI8-Cvetko):',
    'ui.deepStory': '📖 5-dejanska zgodba →',
    'badge.spoilers': '0 spojlerjev',
    'badge.episodes': '9 epizod · 5 domen',
    'badge.levels': '3 stopnje: OŠ · SŠ · Fakulteta',
    'badge.bridge': 'Most v raziskovanje (LIFT-BELT)',
    'hero.random': 'Naključna epizoda',
    'hero.choose': 'Izberi epizodo',
    'episodes.title': '9 interaktivnih epizod',
    'episodes.intro': 'Izberi stopnjo in področje, nato začni epizodo. Jezik, omejitve, kontrastni primeri in Sokratova vprašanja se prilagodijo izbrani stopnji.',
    'level.os': 'OŠ (6.–9. r. · 10–14 let)',
    'level.ss': 'SŠ / Gimnazija (15–18 let)',
    'level.uni': 'Fakulteta / Raziskovalec (18+)',
    'domain.all': 'Vse',
    'domain.physics': 'Fizika',
    'domain.computers': 'Računalniki',
    'domain.languages': 'Jeziki',
    'domain.math': 'Matematika',
    'domain.algorithms': 'Algoritmi',
    'bridge.title': 'Most »Igra → Resnično raziskovanje«',
    'bridge.p1': 'Med igranjem epizode bratov Wright je pri BD × AI Lab nastal resnični raziskovalni koncept LIFT-BELT (dokaz obstoja n = 1, da lahko drugačna pot v igri sproži novo raziskovalno seme).',
    'bridge.p2': 'Ta stran namenoma ne razkriva rešitve bratov Wright — ko predlagaš lastno veljavno pot (Kartica B), jo lahko z enim klikom izvoziš kot strukturirano R5 Seed Card (.md/.json).',
    'bridge.step1': '1. Izumi drugačno veljavno pot (Kartica B — enakovredna zgodovinski).',
    'bridge.step2': '2. Izvozi Raziskovalno seme (R5 Seed Card .md/.json z epistemskimi oznakami).',
    'bridge.step3': '3. Preveri z najcenejšim ovrgljivim preizkusom v resničnem svetu.',
    'bridge.openSeed': 'Ustvari R5 Seed Card',
    'bridge.liftbeltLink': 'Poglej primer LIFT-BELT →',
    'toolbar.label': 'Nastavitve prikaza',
    'font.down': 'Pomanjšaj pisavo',
    'font.reset': 'Ponastavi velikost pisave',
    'font.up': 'Povečaj pisavo',
    'hero.badges': 'Ključne lastnosti',
    'filters.level': 'Težavnostna stopnja',
    'filters.domain': 'Domena',
    'hubSeed.title': '🌱 Raziskovalno seme R5 (Seed Card)',
    'hubSeed.epLabel': 'Izvorna epizoda',
    'hubSeed.ideaTitle': 'Naslov tvoje zamisli',
    'hubSeed.hyp': 'Jedrna hipoteza / alternativna pot',
    'hubSeed.format': 'Format',
    'hubSeed.preview': 'Predogled',
    'hubSeed.copy': 'Kopiraj',
    'hubSeed.dlMd': 'Prenesi .md',
    'hubSeed.dlJson': 'Prenesi .json',
    'hubSeed.close': 'Zapri',
    'pageTitle': 'Pred izumom – Inventing with AI · BD × AI Lab',
    'catalogue.title': 'Katalog 852 oseb in generator poziva za zunanji AI',
    'catalogue.intro': 'Išči po imenu, področju, obdobju ali ključnem trenutku.',
    'catalogue.searchLabel': 'Iskanje oseb',
    'catalogue.selectLabel': 'Izberi osebo',
    'catalogue.surprise': 'Presenečenje',
    'catalogue.promptLabel': 'Poziv za zunanjo UI',
    'catalogue.copy': 'Kopiraj poziv',
    'catalogue.placeholder': 'npr. Tesla, algoritmi, 19. stoletje …',
    'rules.title': 'Pravila igre',
    'rules.c1.title': 'Brez spoilerjev',
    'rules.c1.body': 'Nihče ti ne pove odgovora. Vprašanja te vodijo, sklepe narediš sam.',
    'rules.c2.title': 'Korak za korakom',
    'rules.c2.body': 'Vsak korak gradi na prejšnjem. Če se zatakneš, dobiš namig – ne rešitve.',
    'rules.c3.title': 'Prilagojeno tebi',
    'rules.c3.body': 'Izberi stopnjo OŠ, SŠ ali UNI in vprašanja se prilagodijo tvojemu znanju.',
    'footer': 'Sokratove epizode izumov · Učenje z vprašanji, ne z odgovori.',
    // dodatni UI nizi
    'ui.play': 'Igraj zdaj →',
    'ui.noScenarios': 'Za izbrane filtre ni epizod.',
    'ui.peopleCount': (n, total) => `Prikazanih oseb: ${n} / ${total}`,
    'ui.peopleLoading': 'Nalagam katalog oseb …',
    'ui.peopleError': 'Kataloga oseb ni bilo mogoče naložiti.',
    'ui.selectPlaceholder': '— izberi osebo —',
    'ui.promptEmpty': 'Izberi osebo iz kataloga in tukaj se prikaže poziv.',
    'ui.copied': 'Poziv je kopiran v odložišče ✓',
    'ui.copyFail': 'Kopiranje ni uspelo – označi besedilo in ga kopiraj ročno.',
    'ui.nothingToCopy': 'Najprej izberi osebo.',
    'ui.noPeople': 'Ni oseb, ki bi ustrezale iskanju.'
  },
  en: {
    'skip': 'Skip to content',
    'brand': 'Inventing with AI',
    'hero.title': 'Before the Invention – Inventing with AI',
    'hero.lead': 'Step into the moment just before a historical breakthrough. You get the goal, real era constraints, an interactive micro-lab, and a Socratic guide that asks instead of spoiling.',
    'deep.label': '📖 Deep 5-act stories (with live AI8-Cvetka):',
    'ui.deepStory': '📖 5-act deep story →',
    'badge.spoilers': '0 spoilers',
    'badge.episodes': '9 episodes · 5 domains',
    'badge.levels': '3 levels: Middle · High · University',
    'badge.bridge': 'Game → Research Bridge (LIFT-BELT)',
    'hero.random': 'Random episode',
    'hero.choose': 'Choose an episode',
    'episodes.title': '9 Interactive Episodes',
    'episodes.intro': 'Pick a difficulty level and domain, then start an episode. Language, constraints, contrasting cases, and Socratic depth adapt automatically.',
    'level.os': 'Middle School (ages 10–14)',
    'level.ss': 'High School (ages 15–18)',
    'level.uni': 'University / Researcher (18+)',
    'domain.all': 'All',
    'domain.physics': 'Physics',
    'domain.computers': 'Computers',
    'domain.languages': 'Languages',
    'domain.math': 'Mathematics',
    'domain.algorithms': 'Algorithms',
    'bridge.title': 'Bridge: “Game → Real Research”',
    'bridge.p1': 'While playing the Wright Brothers episode at BD × AI Lab, an alternative path sparked the real research concept LIFT-BELT (an honest n = 1 proof of existence that play can seed real inquiry).',
    'bridge.p2': 'This page intentionally never spoils the Wrights’ historical solution — whenever you propose an original working path (Card B), export it in one click as a structured R5 Seed Card (.md/.json).',
    'bridge.step1': '1. Invent a working alternative path (Card B — valued equally to history).',
    'bridge.step2': '2. Export an R5 Research Seed Card (.md/.json with epistemic tags).',
    'bridge.step3': '3. Design the cheapest falsifiable real-world test.',
    'bridge.openSeed': 'Create R5 Seed Card',
    'bridge.liftbeltLink': 'View LIFT-BELT example →',
    'toolbar.label': 'Display settings',
    'font.down': 'Decrease text size',
    'font.reset': 'Reset text size',
    'font.up': 'Increase text size',
    'hero.badges': 'Key features',
    'filters.level': 'Difficulty level',
    'filters.domain': 'Domain',
    'hubSeed.title': '🌱 R5 Research Seed Card',
    'hubSeed.epLabel': 'Source episode',
    'hubSeed.ideaTitle': 'Title of your idea',
    'hubSeed.hyp': 'Core hypothesis / alternative path',
    'hubSeed.format': 'Format',
    'hubSeed.preview': 'Preview',
    'hubSeed.copy': 'Copy',
    'hubSeed.dlMd': 'Download .md',
    'hubSeed.dlJson': 'Download .json',
    'hubSeed.close': 'Close',
    'pageTitle': 'Before the Invention – Inventing with AI · BD × AI Lab',
    'catalogue.title': '852-Person Catalogue & External AI Prompt Generator',
    'catalogue.intro': 'Search by name, field, period or key moment.',
    'catalogue.searchLabel': 'Search people',
    'catalogue.selectLabel': 'Select a person',
    'catalogue.surprise': 'Surprise me',
    'catalogue.promptLabel': 'Prompt for external AI',
    'catalogue.copy': 'Copy prompt',
    'catalogue.placeholder': 'e.g. Tesla, algorithms, 19th century …',
    'rules.title': 'Rules of the game',
    'rules.c1.title': 'No spoilers',
    'rules.c1.body': 'Nobody tells you the answer. Questions guide you; you draw the conclusions.',
    'rules.c2.title': 'Step by step',
    'rules.c2.body': 'Each step builds on the previous one. If you get stuck, you get a hint – not the solution.',
    'rules.c3.title': 'Tailored to you',
    'rules.c3.body': 'Choose primary, secondary or university level and the questions adapt to your knowledge.',
    'footer': 'Socratic Invention Episodes · Learning through questions, not answers.',
    // extra UI strings
    'ui.play': 'Play now →',
    'ui.noScenarios': 'No episodes match the selected filters.',
    'ui.peopleCount': (n, total) => `People shown: ${n} / ${total}`,
    'ui.peopleLoading': 'Loading people catalogue …',
    'ui.peopleError': 'The people catalogue could not be loaded.',
    'ui.selectPlaceholder': '— select a person —',
    'ui.promptEmpty': 'Select a person from the catalogue and the prompt will appear here.',
    'ui.copied': 'Prompt copied to clipboard ✓',
    'ui.copyFail': 'Copy failed – select the text and copy it manually.',
    'ui.nothingToCopy': 'Select a person first.',
    'ui.noPeople': 'No people match your search.'
  }
};

function t(key, ...args) {
  const dict = I18N[state.lang] || I18N.sl;
  const val = dict[key] ?? I18N.sl[key] ?? key;
  return typeof val === 'function' ? val(...args) : val;
}

/* =========================================================
   Varno branje / pisanje localStorage
   ========================================================= */
function lsGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function lsSet(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    /* zasebni način ali onemogočen storage – ignoriraj */
  }
}

/* =========================================================
   Začetno stanje
   ========================================================= */
function clampFont(v) {
  const n = Number.parseFloat(v);
  if (!Number.isFinite(n)) return 1;
  const clamped = Math.min(FONT_MAX, Math.max(FONT_MIN, n));
  return Math.round(clamped * 10) / 10;
}

function initState() {
  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get('lang');
  const urlLevel = params.get('level');

  const lsLang = lsGet(LS_KEYS.lang);
  const lsTheme = lsGet(LS_KEYS.theme);
  const lsFont = lsGet(LS_KEYS.font);
  const lsLevel = lsGet(LS_KEYS.level);

  const lang = LANGS.includes(urlLang) ? urlLang : LANGS.includes(lsLang) ? lsLang : 'sl';
  const level = LEVELS.includes(urlLevel) ? urlLevel : LEVELS.includes(lsLevel) ? lsLevel : 'ss';
  const theme = THEMES.includes(lsTheme) ? lsTheme : 'dark';
  const font = lsFont !== null ? clampFont(lsFont) : 1;

  return { lang, theme, font, level, domain: 'all' };
}

const state = initState();

const peopleState = {
  all: [],
  filtered: [],
  selected: null,
  loaded: false,
  error: false
};

/* =========================================================
   Pomožne funkcije za DOM
   ========================================================= */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function el(tag, opts = {}, children = []) {
  const node = document.createElement(tag);
  if (opts.className) node.className = opts.className;
  if (opts.text !== undefined && opts.text !== null) node.textContent = String(opts.text);
  if (opts.attrs) {
    for (const [k, v] of Object.entries(opts.attrs)) {
      if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    }
  }
  for (const child of children) {
    if (child) node.appendChild(child);
  }
  return node;
}

function localized(value, lang = state.lang) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (typeof value === 'object') {
    return value[lang] ?? value.sl ?? value.en ?? '';
  }
  return '';
}

/* =========================================================
   Uporaba nastavitev na DOM
   ========================================================= */
function applyLang() {
  document.documentElement.lang = state.lang;
  document.title = t('pageTitle');

  $$('[data-i18n]').forEach((node) => {
    const key = node.getAttribute('data-i18n');
    const dict = I18N[state.lang];
    if (key && dict && Object.prototype.hasOwnProperty.call(dict, key)) {
      node.textContent = t(key);
    }
  });

  $$('[data-i18n-aria-label]').forEach((node) => {
    const key = node.getAttribute('data-i18n-aria-label');
    const dict = I18N[state.lang];
    if (key && dict && Object.prototype.hasOwnProperty.call(dict, key)) {
      node.setAttribute('aria-label', t(key));
    }
  });

  $$('[data-i18n-placeholder]').forEach((node) => {
    const key = node.getAttribute('data-i18n-placeholder');
    const dict = I18N[state.lang];
    if (key && dict && Object.prototype.hasOwnProperty.call(dict, key)) {
      node.setAttribute('placeholder', t(key));
    }
  });

  $$('[data-lang-btn]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.getAttribute('data-lang-btn') === state.lang));
  });
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  document.documentElement.style.colorScheme = state.theme;
  $$('[data-theme-btn]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.getAttribute('data-theme-btn') === state.theme));
  });
}

function applyFont() {
  const root = document.documentElement;
  root.style.setProperty('--scale', String(state.font));
  root.style.setProperty('--font-scale', String(state.font));
  root.style.fontSize = `${Math.round(state.font * 100)}%`;

  const down = $('#font-down');
  const up = $('#font-up');
  const reset = $('#font-reset');
  if (down) down.disabled = state.font <= FONT_MIN + 1e-9;
  if (up) up.disabled = state.font >= FONT_MAX - 1e-9;
  if (reset) {
    reset.textContent = `${Math.round(state.font * 100)}%`;
    reset.setAttribute('aria-pressed', String(Math.abs(state.font - 1) < 1e-9));
  }
}

function applyLevel() {
  $$('[data-level-btn]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.getAttribute('data-level-btn') === state.level));
  });
}

function applyDomain() {
  $$('[data-domain-btn]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.getAttribute('data-domain-btn') === state.domain));
  });
}

function syncUrl() {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('lang', state.lang);
    url.searchParams.set('level', state.level);
    window.history.replaceState(null, '', url.toString());
  } catch {
    /* ignoriraj */
  }
}

function persist() {
  lsSet(LS_KEYS.lang, state.lang);
  lsSet(LS_KEYS.theme, state.theme);
  lsSet(LS_KEYS.font, state.font.toFixed(1));
  lsSet(LS_KEYS.level, state.level);
}

function renderAll() {
  applyLang();
  applyTheme();
  applyFont();
  applyLevel();
  applyDomain();
  persist();
  syncUrl();
  renderScenarios();
  renderPeople();
  renderPrompt();
}

/* =========================================================
   Scenariji
   ========================================================= */
function scenarioMatchesLevel(s) {
  if (Array.isArray(s.levels) && s.levels.length) return s.levels.includes(state.level);
  return true;
}

function getFilteredScenarios() {
  const list = Array.isArray(ALL_SCENARIOS) ? ALL_SCENARIOS : [];
  return list.filter((s) => {
    if (!s || !s.id) return false;
    if (state.domain !== 'all' && s.domain !== state.domain) return false;
    return scenarioMatchesLevel(s);
  });
}

function domainLabel(domain) {
  const entry = DOMAIN_LABELS && DOMAIN_LABELS[domain];
  return localized(entry) || domain || '';
}

function playHref(s) {
  return `play.html?slug=${encodeURIComponent(s.id)}&lang=${encodeURIComponent(state.lang)}&level=${encodeURIComponent(state.level)}`;
}

const DEEP_STORY_SLUGS = new Set(['dayton1903', 'faraday1831', 'navierstokes1845', 'tesla1888']);

function loadSavedProgress() {
  try {
    const raw = lsGet(LS_KEYS.progress);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function buildCard(s, savedMap) {
  const meta = el('div', { className: 'card-meta' }, [
    el('span', { className: 'badge badge-domain', text: domainLabel(s.domain) }),
    el('span', { className: 'year', text: s.year ?? '' })
  ]);
  if (s.liftbelt_origin) {
    meta.appendChild(el('span', { className: 'badge badge-gold', text: 'LIFT-BELT 🌱' }));
  }
  const prog = savedMap && savedMap[s.id];
  if (prog && (prog.reached > 0 || prog.revealed)) {
    const txt = `🏁 ${prog.reached || 0}/${prog.total || 4}` + (prog.unaided ? ` · ✦${prog.unaided}` : '') + (prog.revealed ? ' ✓' : '');
    meta.appendChild(el('span', { className: 'ep-progress-badge', text: txt }));
  }

  const actions = [
    el('a', {
      className: 'btn btn-primary',
      text: t('ui.play'),
      attrs: { href: playHref(s) }
    })
  ];
  if (DEEP_STORY_SLUGS.has(s.id)) {
    actions.push(el('a', {
      className: 'btn btn-ghost',
      text: t('ui.deepStory'),
      attrs: { href: `/game/${s.id}/` }
    }));
  }

  return el('article', { className: 'scenario-card card', attrs: { 'data-domain': s.domain || '' } }, [
    meta,
    el('h3', { text: localized(s.title) }),
    el('p', { text: localized(s.subtitle) }),
    el('p', { className: 'muted', text: localized(s.inventor) }),
    el('div', { className: 'card-actions' }, actions)
  ]);
}

function renderScenarios() {
  const grid = $('#scenario-grid');
  if (!grid) return;

  const list = getFilteredScenarios();
  const savedMap = loadSavedProgress();
  const frag = document.createDocumentFragment();

  if (!list.length) {
    frag.appendChild(el('p', { className: 'muted', text: t('ui.noScenarios') }));
  } else {
    list.forEach((s) => frag.appendChild(buildCard(s, savedMap)));
  }

  grid.replaceChildren(frag);
}

function playRandom() {
  const pool = getFilteredScenarios();
  const source = pool.length ? pool : (Array.isArray(ALL_SCENARIOS) ? ALL_SCENARIOS.filter((s) => s && s.id) : []);
  if (!source.length) return;
  const s = source[Math.floor(Math.random() * source.length)];
  window.location.href = playHref(s);
}

function jumpToEpisodes() {
  const target = document.getElementById('epizode');
  if (!target) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}

/* =========================================================
   Osebe (people.json)
   ========================================================= */
function pick(obj, ...keys) {
  for (const k of keys) {
    const v = obj[k];
    if (v !== undefined && v !== null && v !== '') return localized(v);
  }
  return '';
}

function normalizePerson(raw, idx) {
  if (!raw || typeof raw !== 'object') return null;
  const nameSl = pick(raw, 'ime', 'name');
  const nameEn = pick(raw, 'ime_en', 'name') || nameSl;
  if (!nameSl && !nameEn) return null;
  const catSl = pick(raw, 'kategorija', 'category');
  const catEn = pick(raw, 'kategorija_en', 'category') || catSl;
  const descSl = pick(raw, 'kratek_opis', 'opis_sl', 'short_description');
  const descEn = pick(raw, 'kratek_opis_en', 'opis_en', 'short_description') || descSl;
  const periodSl = pick(raw, 'obdobje', 'period');
  const periodEn = pick(raw, 'obdobje_en', 'period') || periodSl;
  const kmSl = pick(raw, 'kljucni_trenutek', 'key_moment');
  const kmEn = pick(raw, 'kljucni_trenutek_en', 'key_moment') || kmSl;
  return {
    id: `p${idx}`,
    name: { sl: nameSl, en: nameEn },
    category: { sl: catSl, en: catEn },
    description: { sl: descSl, en: descEn },
    period: { sl: periodSl, en: periodEn },
    keyMoment: { sl: kmSl, en: kmEn }
  };
}

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

async function loadPeople() {
  const count = $('#people-count');
  if (count) count.textContent = t('ui.peopleLoading');

  try {
    const res = await fetch('assets/people.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const arr = Array.isArray(data)
      ? data
      : Array.isArray(data?.people)
        ? data.people
        : Array.isArray(data?.osebe)
          ? data.osebe
          : [];
    peopleState.all = arr
      .map(normalizePerson)
      .filter(Boolean)
      .map((p) => ({
        ...p,
        _haystack: normalizeText([
          p.name.sl, p.name.en, p.category.sl, p.category.en,
          p.description.sl, p.description.en, p.period.sl, p.period.en,
          p.keyMoment.sl, p.keyMoment.en
        ].join(' '))
      }));
    peopleState.loaded = true;
    peopleState.error = false;
  } catch (err) {
    console.error('[hub] people.json:', err);
    peopleState.all = [];
    peopleState.loaded = true;
    peopleState.error = true;
  }

  filterPeople();
}

function filterPeople() {
  const input = $('#people-search');
  const q = normalizeText(input ? input.value.trim() : '');
  const terms = q.split(/\s+/).filter(Boolean);

  peopleState.filtered = terms.length
    ? peopleState.all.filter((p) => terms.every((term) => p._haystack.includes(term)))
    : peopleState.all.slice();

  if (peopleState.selected && !peopleState.filtered.some((p) => p.id === peopleState.selected.id)) {
    peopleState.selected = null;
  }

  renderPeople();
  renderPrompt();
}

function personLabel(p) {
  const name = localized(p.name);
  const extra = [localized(p.category), localized(p.period)].filter(Boolean).join(', ');
  return extra ? `${name} (${extra})` : name;
}

function renderPeople() {
  const count = $('#people-count');
  const select = $('#people-select');

  if (count) {
    if (!peopleState.loaded) count.textContent = t('ui.peopleLoading');
    else if (peopleState.error) count.textContent = t('ui.peopleError');
    else if (!peopleState.filtered.length) count.textContent = t('ui.noPeople');
    else count.textContent = t('ui.peopleCount', peopleState.filtered.length, peopleState.all.length);
  }

  if (!select) return;

  const frag = document.createDocumentFragment();
  frag.appendChild(el('option', { text: t('ui.selectPlaceholder'), attrs: { value: '' } }));
  peopleState.filtered.forEach((p) => {
    const opt = el('option', { text: personLabel(p), attrs: { value: p.id } });
    if (peopleState.selected && peopleState.selected.id === p.id) opt.selected = true;
    frag.appendChild(opt);
  });
  select.replaceChildren(frag);
  select.value = peopleState.selected ? peopleState.selected.id : '';
  select.disabled = !peopleState.filtered.length;
}

function selectPersonById(id) {
  peopleState.selected = peopleState.filtered.find((p) => p.id === id) || null;
  const select = $('#people-select');
  if (select) select.value = peopleState.selected ? peopleState.selected.id : '';
  renderPrompt();
}

function surprisePerson() {
  const pool = peopleState.filtered;
  if (!pool.length) return;
  let next = pool[Math.floor(Math.random() * pool.length)];
  if (pool.length > 1 && peopleState.selected) {
    let guard = 0;
    while (next.id === peopleState.selected.id && guard++ < 10) {
      next = pool[Math.floor(Math.random() * pool.length)];
    }
  }
  selectPersonById(next.id);
}

/* =========================================================
   Čist v2 zunanji 0-spoiler poziv
   ========================================================= */
const LEVEL_PROFILE = {
  sl: {
    os: {
      name: 'osnovna šola (10–14 let)',
      style: 'Uporabljaj preprost jezik, kratke stavke in vsakdanje primere iz domačega okolja. Brez formul, razen najosnovnejših. Spodbujaj in hvali trud.',
      steps: '5–7'
    },
    ss: {
      name: 'srednja šola (15–19 let)',
      style: 'Uporabljaj jasen jezik, osnovne formule in sklepanje. Spodbujaj postavljanje hipotez in preverjanje z miselnimi poskusi.',
      steps: '6–9'
    },
    uni: {
      name: 'univerza',
      style: 'Uporabljaj strokovno terminologijo, formalno sklepanje in, kjer je smiselno, matematični zapis. Izzivaj predpostavke in zahtevaj utemeljitve.',
      steps: '8–12'
    }
  },
  en: {
    os: {
      name: 'primary school (ages 10–14)',
      style: 'Use simple language, short sentences and everyday examples. No formulas beyond the most basic ones. Encourage and praise effort.',
      steps: '5–7'
    },
    ss: {
      name: 'secondary school (ages 15–19)',
      style: 'Use clear language, basic formulas and reasoning. Encourage forming hypotheses and testing them with thought experiments.',
      steps: '6–9'
    },
    uni: {
      name: 'university',
      style: 'Use technical terminology, formal reasoning and, where appropriate, mathematical notation. Challenge assumptions and ask for justification.',
      steps: '8–12'
    }
  }
};

function localPrompt(person, lang, level) {
  const prof = (LEVEL_PROFILE[lang] || LEVEL_PROFILE.sl)[level] || LEVEL_PROFILE.sl.ss;
  const levelLabel = localized(LEVEL_LABELS && LEVEL_LABELS[level], lang) || prof.name;
  const pName = localized(person.name, lang);
  const pCat = localized(person.category, lang);
  const pPer = localized(person.period, lang);
  const pDesc = localized(person.description, lang);
  const pKm = localized(person.keyMoment, lang);

  if (lang === 'en') {
    const ctx = [
      `Person: ${pName}`,
      pCat ? `Field: ${pCat}` : '',
      pPer ? `Period: ${pPer}` : '',
      pDesc ? `Short description (for you only, do NOT reveal): ${pDesc}` : '',
      pKm ? `Key moment (for you only, do NOT reveal): ${pKm}` : ''
    ].filter(Boolean).join('\n');

    return [
      'You are a Socratic guide in "Before the Invention – Inventing with AI" (v2). Lead me to rediscover a historic breakthrough on my own.',
      '',
      '## Context (hidden from the learner)',
      ctx,
      '',
      '## Level',
      `${levelLabel} – ${prof.name}.`,
      prof.style,
      '',
      '## Rules (0 spoilers)',
      '1. Do not reveal the person\'s name, the invention, the discovery or the final answer until I explicitly confirm a reveal.',
      '2. Ask exactly ONE sharp guiding question per message and wait for my answer.',
      '3. Start with the problem and real constraints of that era, never with the solution.',
      `4. Guide me in ${prof.steps} steps; silently track key steps reached without hints (✦).`,
      '5. Give hints only on explicit request ("hint"), at most 3, one at a time — never the solution.',
      '6. Value original working alternative paths equally as **Card B** (not a consolation prize!).',
      '7. Point out anachronisms kindly with zero point penalty and ask how to do it with era tools.',
      '',
      '## Finish',
      'After my confirmed reveal (or when I propose a strong alternative path), produce:',
      '- **Card A / Card B** comparison against history (score 0–5 in 0.5 steps + ✦ unaided count);',
      '- **R5 Seed Card** (`ai8.r5.seed.v1` in Markdown + JSON): `DOKAZ` (evidence), `IZRAČUN` (calculation), `HIPOTEZA` (hypothesis), `NEZNANKA` (unknowns), R4 baseline, 3 open questions, and the **cheapest falsifiable test** (inspired by LIFT-BELT, n = 1).',
      '',
      'Reply in English. Begin now with the era scene and your first question.'
    ].join('\n');
  }

  const ctx = [
    `Oseba: ${pName}`,
    pCat ? `Področje: ${pCat}` : '',
    pPer ? `Obdobje: ${pPer}` : '',
    pDesc ? `Kratek opis (samo zate, NE razkrij): ${pDesc}` : '',
    pKm ? `Ključni trenutek (samo zate, NE razkrij): ${pKm}` : ''
  ].filter(Boolean).join('\n');

  return [
    'Si Sokratov vodnik v igri »Pred izumom – Inventing with AI« (v2). Vodi me, da sam odkrijem zgodovinski preboj.',
    '',
    '## Kontekst (skrit pred igralcem)',
    ctx,
    '',
    '## Stopnja',
    `${levelLabel} – ${prof.name}.`,
    prof.style,
    '',
    '## Pravila (0 spojlerjev)',
    '1. Ne razkrij imena osebe, izuma, odkritja ali rešitve, dokler ne potrdim razkritja.',
    '2. V vsakem sporočilu postavi natanko ENO ostro usmeritveno vprašanje in počakaj na odgovor.',
    '3. Začni s problemom in omejitvami tistega časa, nikoli z rešitvijo.',
    `4. Vodi me v ${prof.steps} korakih; tiho beleži korake, dosežene brez namiga (✦).`,
    '5. Namige daj le na izrecno zahtevo (»namig«), največ 3, enega po enega — nikoli rešitve.',
    '6. Izvirno delujočo drugačno pot enakovredno priznaj kot **Kartico B** (ne tolažilno nagrado!).',
    '7. Na anahronizme prijazno opozori brez odbitka točk in vprašaj, kako to izvesti z orodji tistega časa.',
    '',
    '## Zaključek',
    'Ob potrjenem razkritju (ali ob močni alternativni poti) pripravi:',
    '- **Kartico A / Kartico B** primerjavo z zgodovino (ocena 0–5 po 0,5 + število ✦);',
    '- **R5 Seed Card** (`ai8.r5.seed.v1` v Markdown + JSON): `DOKAZ`, `IZRAČUN`, `HIPOTEZA`, `NEZNANKA`, izhodišče R4, 3 odprta vprašanja in **najcenejši ovrgljiv test** (po vzoru LIFT-BELT, n = 1).',
    '',
    'Odgovarjaj v slovenščini. Začni s prizorom in prvim vprašanjem.'
  ].join('\n');
}

function buildPrompt(person) {
  return localPrompt(person, state.lang, state.level);
}

function renderPrompt() {
  const box = $('#ext-prompt');
  if (!box) return;

  const text = peopleState.selected ? buildPrompt(peopleState.selected) : '';
  if ('value' in box && (box.tagName === 'TEXTAREA' || box.tagName === 'INPUT')) {
    box.value = text;
    box.setAttribute('placeholder', t('ui.promptEmpty'));
  } else {
    box.textContent = text || t('ui.promptEmpty');
  }
  box.setAttribute('data-empty', String(!text));

  const copyBtn = $('#btn-copy-prompt');
  if (copyBtn) copyBtn.disabled = !text;
}

/* =========================================================
   Kopiranje v odložišče
   ========================================================= */
let copyStatusTimer = null;

function setCopyStatus(msg) {
  const status = $('#copy-status');
  if (!status) return;
  status.textContent = msg;
  if (copyStatusTimer) clearTimeout(copyStatusTimer);
  copyStatusTimer = setTimeout(() => {
    status.textContent = '';
  }, 4000);
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.top = '-9999px';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}

async function copyPrompt() {
  if (!peopleState.selected) {
    setCopyStatus(t('ui.nothingToCopy'));
    return;
  }
  const text = buildPrompt(peopleState.selected);
  let ok = false;
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = fallbackCopy(text);
    }
  } else {
    ok = fallbackCopy(text);
  }
  setCopyStatus(ok ? t('ui.copied') : t('ui.copyFail'));
}

/* =========================================================
   Dogodki
   ========================================================= */
function debounce(fn, ms) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

function bindEvents() {
  $('#font-down')?.addEventListener('click', () => {
    state.font = clampFont(state.font - FONT_STEP);
    renderAll();
  });
  $('#font-up')?.addEventListener('click', () => {
    state.font = clampFont(state.font + FONT_STEP);
    renderAll();
  });
  $('#font-reset')?.addEventListener('click', () => {
    state.font = 1;
    renderAll();
  });

  $$('[data-lang-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.getAttribute('data-lang-btn');
      if (LANGS.includes(v)) {
        state.lang = v;
        renderAll();
      }
    });
  });

  $$('[data-theme-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.getAttribute('data-theme-btn');
      if (THEMES.includes(v)) {
        state.theme = v;
        renderAll();
      }
    });
  });

  $$('[data-level-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.getAttribute('data-level-btn');
      if (LEVELS.includes(v)) {
        state.level = v;
        renderAll();
      }
    });
  });

  $$('[data-domain-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.getAttribute('data-domain-btn');
      if (DOMAINS.includes(v)) {
        state.domain = v;
        renderAll();
      }
    });
  });

  $('#btn-random-play')?.addEventListener('click', (e) => {
    e.preventDefault();
    playRandom();
  });

  $('#btn-jump-episodes')?.addEventListener('click', (e) => {
    e.preventDefault();
    jumpToEpisodes();
  });

  const search = $('#people-search');
  if (search) {
    const onSearch = debounce(filterPeople, 150);
    search.addEventListener('input', onSearch);
    search.addEventListener('search', filterPeople);
  }

  $('#people-select')?.addEventListener('change', (e) => {
    selectPersonById(e.target.value);
  });

  $('#btn-surprise-person')?.addEventListener('click', (e) => {
    e.preventDefault();
    surprisePerson();
  });

  $('#btn-copy-prompt')?.addEventListener('click', (e) => {
    e.preventDefault();
    copyPrompt();
  });

  // Hub R5 Seed Card modal
  const hubModal = $('#hub-seed-modal');
  const epSel = $('#hub-seed-ep');
  const titleInp = $('#hub-seed-idea-title');
  const hypInp = $('#hub-seed-hyp');
  const previewEl = $('#hub-seed-preview');
  let hubModalTrigger = null;

  function populateHubSeedEps() {
    if (!epSel) return;
    const prev = epSel.value;
    epSel.replaceChildren(...ALL_SCENARIOS.map((s) =>
      el('option', { text: `${localized(s.title)} (${s.year})`, attrs: { value: s.id } })
    ));
    if (prev && ALL_SCENARIOS.some((s) => s.id === prev)) epSel.value = prev;
  }

  function hubSeedFormat() {
    const r = document.querySelector('input[name="hub-seed-format"]:checked');
    return r && r.value === 'json' ? 'json' : 'md';
  }

  function buildHubSeed() {
    const sc = ALL_SCENARIOS.find((s) => s.id === epSel?.value) || ALL_SCENARIOS[0];
    const ses = new SocraticSession(sc, state.lang, state.level);
    const saved = loadSavedProgress()[sc.id];
    const simSnap = saved?.lastLabSnapshot || null;
    const ideaTitle = titleInp?.value.trim() || '';
    const hyp = hypInp?.value.trim() || '';
    return ses.buildSeedCard(ideaTitle, hyp, simSnap);
  }

  function updateHubSeedPreview() {
    if (!previewEl) return;
    const { markdown, json } = buildHubSeed();
    previewEl.textContent = hubSeedFormat() === 'json' ? json : markdown;
  }

  function openHubSeedModal() {
    if (!hubModal) return;
    hubModalTrigger = document.activeElement;
    populateHubSeedEps();
    if (titleInp && !titleInp.value.trim()) {
      titleInp.value = state.lang === 'en' ? 'My alternative path' : 'Moja alternativna pot';
    }
    updateHubSeedPreview();
    hubModal.hidden = false;
    titleInp?.focus();
  }

  function closeHubSeedModal() {
    if (!hubModal) return;
    hubModal.hidden = true;
    hubModalTrigger?.focus?.();
  }

  function dlHubFile(content, filename, mime) {
    const blob = new Blob([content], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  $('#btn-hub-seed')?.addEventListener('click', openHubSeedModal);
  $('#hub-seed-close')?.addEventListener('click', closeHubSeedModal);
  hubModal?.addEventListener('click', (e) => { if (e.target === hubModal) closeHubSeedModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && hubModal && !hubModal.hidden) closeHubSeedModal(); });
  epSel?.addEventListener('change', updateHubSeedPreview);
  titleInp?.addEventListener('input', updateHubSeedPreview);
  hypInp?.addEventListener('input', updateHubSeedPreview);
  $$('input[name="hub-seed-format"]').forEach((r) => r.addEventListener('change', updateHubSeedPreview));
  $('#hub-seed-copy')?.addEventListener('click', async () => {
    const { markdown, json } = buildHubSeed();
    const txt = hubSeedFormat() === 'json' ? json : markdown;
    let ok = false;
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(txt); ok = true; } } catch {}
    if (!ok) ok = fallbackCopy(txt);
    const btn = $('#hub-seed-copy');
    if (btn) {
      btn.textContent = ok ? (state.lang === 'en' ? 'Copied ✓' : 'Kopirano ✓') : (state.lang === 'en' ? 'Copy failed' : 'Kopiranje ni uspelo');
      setTimeout(() => { btn.textContent = t('hubSeed.copy'); }, 1500);
    }
  });
  $('#hub-seed-dl-md')?.addEventListener('click', () => {
    const { markdown } = buildHubSeed();
    dlHubFile(markdown, `r5-seed-${epSel?.value || 'idea'}.md`, 'text/markdown');
  });
  $('#hub-seed-dl-json')?.addEventListener('click', () => {
    const { json } = buildHubSeed();
    dlHubFile(json, `r5-seed-${epSel?.value || 'idea'}.json`, 'application/json');
  });
}

/* =========================================================
   Zagon
   ========================================================= */
function init() {
  bindEvents();
  renderAll();
  loadPeople();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
