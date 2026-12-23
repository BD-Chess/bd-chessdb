import { ALL_SCENARIOS, DOMAIN_LABELS, LEVEL_LABELS } from './scenarios-all.js';
import { buildCleanExternalPrompt } from './socratic-engine.js';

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
  level: 'mdlxdcc-level'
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
    'catalogue.title': 'Katalog oseb',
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
    'catalogue.title': 'People catalogue',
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

  $$('[data-i18n]').forEach((node) => {
    const key = node.getAttribute('data-i18n');
    const dict = I18N[state.lang];
    if (key && dict && Object.prototype.hasOwnProperty.call(dict, key)) {
      node.textContent = t(key);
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
  root.style.setProperty('--font-scale', String(state.font));
  root.style.fontSize = `${Math.round(state.font * 100)}%`;

  const down = $('#font-down');
  const up = $('#font-up');
  const reset = $('#font-reset');
  if (down) down.disabled = state.font <= FONT_MIN + 1e-9;
  if (up) up.disabled = state.font >= FONT_MAX - 1e-9;
  if (reset) reset.setAttribute('aria-pressed', String(Math.abs(state.font - 1) < 1e-9));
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

function buildCard(s) {
  const meta = el('div', { className: 'card-meta' }, [
    el('span', { className: 'badge badge-domain', text: domainLabel(s.domain) }),
    el('span', { className: 'year', text: s.year ?? '' })
  ]);
  if (s.liftbelt_origin) {
    meta.appendChild(el('span', { className: 'badge badge-gold', text: 'LIFT-BELT 🌱' }));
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
  const frag = document.createDocumentFragment();

  if (!list.length) {
    frag.appendChild(el('p', { className: 'muted', text: t('ui.noScenarios') }));
  } else {
    list.forEach((s) => frag.appendChild(buildCard(s)));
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
  const name = pick(raw, 'ime', 'name');
  if (!name) return null;
  return {
    id: `p${idx}`,
    name,
    category: pick(raw, 'kategorija', 'category'),
    description: pick(raw, 'kratek_opis', 'short_description'),
    period: pick(raw, 'obdobje', 'period'),
    keyMoment: pick(raw, 'kljucni_trenutek', 'key_moment')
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
    const arr = Array.isArray(data) ? data : Array.isArray(data?.people) ? data.people : [];
    peopleState.all = arr
      .map(normalizePerson)
      .filter(Boolean)
      .map((p) => ({
        ...p,
        _haystack: normalizeText([p.name, p.category, p.description, p.period, p.keyMoment].join(' '))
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
  const extra = [p.category, p.period].filter(Boolean).join(', ');
  return extra ? `${p.name} (${extra})` : p.name;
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

  if (lang === 'en') {
    const ctx = [
      `Person: ${person.name}`,
      person.category ? `Field: ${person.category}` : '',
      person.period ? `Period: ${person.period}` : '',
      person.description ? `Short description (for you only, do NOT reveal): ${person.description}` : '',
      person.keyMoment ? `Key moment (for you only, do NOT reveal): ${person.keyMoment}` : ''
    ].filter(Boolean).join('\n');

    return [
      'You are a Socratic guide. Lead me to rediscover a historic breakthrough on my own.',
      '',
      '## Context (hidden from the learner)',
      ctx,
      '',
      '## Level',
      `${levelLabel} – ${prof.name}.`,
      prof.style,
      '',
      '## Rules (0 spoilers)',
      `1. Do not reveal the person's name, the invention, the discovery or the final answer until I name it myself.`,
      '2. Ask exactly ONE question per message and wait for my answer.',
      '3. Start with the problem the person faced in their era, not with the solution.',
      `4. Guide me in ${prof.steps} steps; each step builds on my previous answer.`,
      '5. If I get stuck, give a smaller hint or a simpler sub-question – never the solution.',
      '6. If I answer wrongly, do not say "wrong"; ask a question that helps me spot the contradiction.',
      '7. If I explicitly write "I give up", give one strong hint and continue.',
      '',
      '## Finish',
      'When I reach the key insight on my own, confirm it and then produce:',
      '',
      '**Card B** – a short summary card:',
      '- who, when and where;',
      '- the problem they were solving;',
      '- the key insight (in my own words, as I discovered it);',
      '- why it matters today.',
      '',
      '**R5 Seed Card** – five reflection seeds:',
      '- R1: What did I already know that helped me?',
      '- R2: Which question was the turning point?',
      '- R3: What mistake did I make and what did I learn from it?',
      '- R4: Where else could this idea be applied?',
      '- R5: What new question does this open up for me?',
      '',
      'Reply in English. Begin now with your first question.'
    ].join('\n');
  }

  const ctx = [
    `Oseba: ${person.name}`,
    person.category ? `Področje: ${person.category}` : '',
    person.period ? `Obdobje: ${person.period}` : '',
    person.description ? `Kratek opis (samo zate, NE razkrij): ${person.description}` : '',
    person.keyMoment ? `Ključni trenutek (samo zate, NE razkrij): ${person.keyMoment}` : ''
  ].filter(Boolean).join('\n');

  return [
    'Si sokratski vodnik. Vodi me, da sam ponovno odkrijem zgodovinski preboj.',
    '',
    '## Kontekst (skrit pred učencem)',
    ctx,
    '',
    '## Stopnja',
    `${levelLabel} – ${prof.name}.`,
    prof.style,
    '',
    '## Pravila (0 spoilerjev)',
    '1. Ne razkrij imena osebe, izuma, odkritja ali končnega odgovora, dokler ga ne poimenujem sam.',
    '2. V vsakem sporočilu postavi natanko ENO vprašanje in počakaj na moj odgovor.',
    '3. Začni s problemom, s katerim se je oseba soočala v svojem času, ne z rešitvijo.',
    `4. Vodi me v ${prof.steps} korakih; vsak korak gradi na mojem prejšnjem odgovoru.`,
    '5. Če se zataknem, daj manjši namig ali preprostejše podvprašanje – nikoli rešitve.',
    '6. Če odgovorim napačno, ne reci »narobe«; postavi vprašanje, ki mi pomaga opaziti protislovje.',
    '7. Če izrecno napišem »vdam se«, daj en močan namig in nadaljuj.',
    '',
    '## Zaključek',
    'Ko sam pridem do ključnega spoznanja, ga potrdi in nato pripravi:',
    '',
    '**Kartica B** – kratka povzetna kartica:',
    '- kdo, kdaj in kje;',
    '- problem, ki ga je reševal/a;',
    '- ključno spoznanje (z mojimi besedami, kot sem ga odkril/a);',
    '- zakaj je to pomembno danes.',
    '',
    '**R5 Seed Card** – pet semen za razmislek:',
    '- R1: Kaj sem že vedel/a, kar mi je pomagalo?',
    '- R2: Katero vprašanje je bilo prelomno?',
    '- R3: Kakšno napako sem naredil/a in kaj sem se iz nje naučil/a?',
    '- R4: Kje drugje bi lahko uporabil/a to idejo?',
    '- R5: Katero novo vprašanje se mi s tem odpre?',
    '',
    'Odgovarjaj v slovenščini. Začni zdaj s prvim vprašanjem.'
  ].join('\n');
}

function stripMetaNoise(text) {
  return String(text)
    .split('\n')
    .filter((line) => !/sha3[-_ ]?256|sha-?256|checksum|hash\s*[:=]/i.test(line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildPrompt(person) {
  const { lang, level } = state;
  const personForEngine = {
    ime: person.name,
    name: person.name,
    kategorija: person.category,
    category: person.category,
    kratek_opis: person.description,
    short_description: person.description,
    obdobje: person.period,
    period: person.period,
    kljucni_trenutek: person.keyMoment,
    key_moment: person.keyMoment
  };

  if (typeof buildCleanExternalPrompt === 'function') {
    try {
      const out = buildCleanExternalPrompt({ person: personForEngine, lang, level, version: 'v2' });
      if (typeof out === 'string' && out.trim().length > 40) {
        const cleaned = stripMetaNoise(out);
        const hasCards = /Kartic[ao] B|Card B/i.test(cleaned) && /R5 Seed Card/i.test(cleaned);
        if (hasCards) return cleaned;
      }
    } catch (err) {
      console.warn('[hub] buildCleanExternalPrompt fallback:', err);
    }
  }

  return localPrompt(person, lang, level);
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
