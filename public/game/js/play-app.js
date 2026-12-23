import { ALL_SCENARIOS, DOMAIN_LABELS, LEVEL_LABELS, getScenarioById } from './scenarios-all.js';
import { SocraticSession, buildCleanExternalPrompt } from './socratic-engine.js';
import { mountMicroLab } from './microlabs.js';
import { createCvetkaAdapter, CVETKA_DEFAULTS } from './cvetka-adapter.js';

/* ------------------------------------------------------------------ */
/* Konstante in shranjevanje                                           */
/* ------------------------------------------------------------------ */

const LS = {
  lang: 'mdlxdcc-lang',
  theme: 'mdlxdcc-theme',
  font: 'mdlxdcc-font',
  level: 'mdlxdcc-level',
};

const LANGS = ['sl', 'en'];
const LEVELS = ['os', 'ss', 'uni'];
const MAX_HINTS = 3;
const FONT_MIN = 0.8;
const FONT_MAX = 1.5;
const FONT_STEP = 0.1;

function lsGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function lsSet(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    /* zasebni način ali onemogočen localStorage */
  }
}

/* ------------------------------------------------------------------ */
/* UI prevodi                                                          */
/* ------------------------------------------------------------------ */

const I18N = {
  sl: {
    'play.back': '← Nazaj na središče',
    'play.level': 'Raven',
    'play.level.os': 'Osnovna šola',
    'play.level.ss': 'Srednja šola',
    'play.level.uni': 'Univerza',
    'play.font.down': 'A−',
    'play.font.reset': 'A',
    'play.font.up': 'A+',
    'play.tab.story': 'Zgodba',
    'play.tab.guide': 'Vodnik',
    'guide.title': 'Sokratov vodnik',
    'guide.spoiler': 'Brez spojlerjev',
    'guide.spoiler.off': 'Rešitev razkrita',
    'guide.milestones': 'Mejniki',
    'guide.stars': 'Zvezdice',
    'guide.hints': 'Namigi',
    'guide.hint': 'Namig',
    'guide.reveal': 'Razkrij rešitev',
    'guide.confirmReveal': 'Da, razkrij',
    'guide.seed': 'Seme raziskave',
    'guide.ext': 'Zunanji AI poziv',
    'guide.send': 'Pošlji',
    'guide.placeholder': 'Zapiši svojo zamisel ali vprašanje …',
    'ep.inventory': 'Inventar',
    'ep.contrast': 'Kontrastna primera',
    'ep.question': 'Izziv',
    'ep.mathNote': 'Matematična opomba',
    'ep.hints': 'Odprti namigi',
    'reveal.title': 'Razkritje',
    'reveal.solution': 'Zgodovinska rešitev',
    'reveal.compare': 'Primerjava kartic',
    'reveal.stars': 'Ocena',
    'reveal.alternatives': 'Alternativne poti',
    'reveal.sources': 'Viri',
    'reveal.seed': 'Pretvori v seme raziskave',
    'transfer.title': 'Transferni preizkus (Z6)',
    'seed.title': 'Naslov',
    'seed.hyp': 'Hipoteza / zamisel',
    'seed.format': 'Oblika',
    'seed.copy': 'Kopiraj',
    'seed.dlMd': 'Prenesi .md',
    'seed.dlJson': 'Prenesi .json',
    'seed.close': 'Zapri',
    'ext.title': 'Čisti zunanji AI poziv (v2)',
    'ext.copy': 'Kopiraj poziv',
    'ext.close': 'Zapri',
    backHub: 'Vse epizode',
    levelOs: 'OŠ (6.–9. r. · 10–14 let)',
    levelSs: 'SŠ / Gimnazija (15–18 let)',
    levelUni: 'Fakulteta / Raziskovalec (18+)',
    tabStory: 'Prizor & Lab',
    tabGuide: 'Sokratov vodnik',
    guideTitle: 'Sokratov vodnik',
    spoilerCount: '0 spojlerjev',
    guideRail: 'Sokratov vodnik',
    btnHint: 'Namig',
    btnReveal: 'Razkrij zgodovino',
    btnConfirmReveal: 'Potrjujem razkritje',
    btnSeed: 'Izvozi seme R5',
    btnExt: 'V2 poziv za AI',
    yourIdea: 'Tvoja zamisel',
    ideaPlaceholder: 'Opiši svojo zamisel z orodji tistega časa …',
    eraHeading: '🧰 Inventar in omejitve',
    contrastHeading: '⚖️ Kontrastna primera A in B',
    microlabHeading: '🔬 Deterministični mikro-laboratorij',
    challengeHeading: '❓ Izziv',
    challengeInvite: 'Svojo zamisel vpiši v Sokratov vodnik — odgovoril bo z vprašanji, ne z rešitvijo.',
    revealHeading: '📜 Zgodovinska rešitev',
    btnSeedCard: 'Raziskovalno seme R5 Seed Card',
    transferHeading: '🧪 Z6 Prenos znanja — brez AI pomoči',
    seedTitle: '🌱 Raziskovalno seme R5',
    seedIdeaTitle: 'Naslov ideje',
    seedHyp: 'Jedrna hipoteza',
    seedFormat: 'Format izvoza',
    seedPreview: 'Predogled',
    seedNote: 'Zgled: LIFT-BELT — nastal med igranjem bratov Wright (dokaz obstoja n=1). Kratek naslov, preverljiva hipoteza, brez spojlerja epizode.',
    copy: 'Kopiraj',
    dlMd: 'Prenesi .md',
    dlJson: 'Prenesi .json',
    close: 'Zapri',
    extTitle: '📋 Čisti v2 poziv za zunanji AI',
    extLabel: 'Poziv za AI',
    cvetkaCfgSummary: '⚙ AI8-Cvetka (enojni LLM · brez gesla) & prijava lastnika',
    cvetkaEndpointLabel: 'Končna točka AI8-Cvetka (same-origin Netlify proxy)',
    cvetkaConnect: 'Preveri',
    cvetkaNote: 'Privzeti javni vodja je enojni lokalni LLM AI8-Cvetka (brez gesla, 0 cloud stroškov, brez Dvoboja/Zbora/8zMM). Vsi odgovori gredo skozi deterministični 0-spoiler filter z lokalnim offline fallbackom.',
    ownerAuthTitle: '🔐 Odklep GPT / Claude (ločeno geslo igre · strežniško)',
    ownerPassPh: 'Ločeno geslo za GPT / Claude',
    ownerLoginBtn: 'Odkleni GPT / Claude',
    gpuTakeoverTitle: '🖥️ Prevzemi GPU (ločeno lastniško geslo · GpuLeaseBrokerV04)',
    gpuPassPh: 'Lastniško geslo za prevzem GPU',
    gpuTakeoverBtn: 'Prevzemi GPU',
    gpuReleaseBtn: 'Vrni GPU v igro',
  },
  en: {
    'play.back': '← Back to hub',
    'play.level': 'Level',
    'play.level.os': 'Primary school',
    'play.level.ss': 'High school',
    'play.level.uni': 'University',
    'play.font.down': 'A−',
    'play.font.reset': 'A',
    'play.font.up': 'A+',
    'play.tab.story': 'Story',
    'play.tab.guide': 'Guide',
    'guide.title': 'Socratic guide',
    'guide.spoiler': 'Spoiler-free',
    'guide.spoiler.off': 'Solution revealed',
    'guide.milestones': 'Milestones',
    'guide.stars': 'Stars',
    'guide.hints': 'Hints',
    'guide.hint': 'Hint',
    'guide.reveal': 'Reveal solution',
    'guide.confirmReveal': 'Yes, reveal',
    'guide.seed': 'Research seed',
    'guide.ext': 'External AI prompt',
    'guide.send': 'Send',
    'guide.placeholder': 'Write your idea or question …',
    'ep.inventory': 'Inventory',
    'ep.contrast': 'Contrasting cases',
    'ep.question': 'Challenge',
    'ep.mathNote': 'Math note',
    'ep.hints': 'Opened hints',
    'reveal.title': 'Reveal',
    'reveal.solution': 'Historical solution',
    'reveal.compare': 'Card comparison',
    'reveal.stars': 'Rating',
    'reveal.alternatives': 'Alternative paths',
    'reveal.sources': 'Sources',
    'reveal.seed': 'Turn into a research seed',
    'transfer.title': 'Transfer test (Z6)',
    'seed.title': 'Title',
    'seed.hyp': 'Hypothesis / idea',
    'seed.format': 'Format',
    'seed.copy': 'Copy',
    'seed.dlMd': 'Download .md',
    'seed.dlJson': 'Download .json',
    'seed.close': 'Close',
    'ext.title': 'Clean external AI prompt (v2)',
    'ext.copy': 'Copy prompt',
    'ext.close': 'Close',
    backHub: 'All episodes',
    levelOs: 'Middle School (ages 10–14)',
    levelSs: 'High School (ages 15–18)',
    levelUni: 'University / Researcher (18+)',
    tabStory: 'Scene & Lab',
    tabGuide: 'Socratic Guide',
    guideTitle: 'Socratic Guide',
    spoilerCount: '0 spoilers',
    guideRail: 'Socratic Guide',
    btnHint: 'Hint',
    btnReveal: 'Reveal history',
    btnConfirmReveal: 'Confirm reveal',
    btnSeed: 'Export R5 Seed',
    btnExt: 'v2 AI Prompt',
    yourIdea: 'Your idea',
    ideaPlaceholder: 'Describe your idea using the tools of the era …',
    eraHeading: '🧰 Era Inventory & Constraints',
    contrastHeading: '⚖️ Contrasting Cases A & B',
    microlabHeading: '🔬 Deterministic Micro-Lab',
    challengeHeading: '❓ Challenge',
    challengeInvite: 'Write your idea in the Socratic Guide — it answers with questions, never spoilers.',
    revealHeading: '📜 Historical Solution',
    btnSeedCard: 'Export R5 Research Seed Card',
    transferHeading: '🧪 Z6 Transfer Check — No AI Help',
    seedTitle: '🌱 R5 Research Seed Card',
    seedIdeaTitle: 'Idea title',
    seedHyp: 'Core hypothesis',
    seedFormat: 'Export format',
    seedPreview: 'Preview',
    seedNote: 'Example: LIFT-BELT — born while playing the Wright Brothers episode (n=1 proof of existence). Clear title, falsifiable hypothesis, zero episode spoilers.',
    copy: 'Copy',
    dlMd: 'Download .md',
    dlJson: 'Download .json',
    close: 'Close',
    extTitle: '📋 Clean v2 Prompt for External AI',
    extLabel: 'Prompt for AI',
    cvetkaCfgSummary: '⚙ AI8-Cvetka (single LLM · no password) & owner login',
    cvetkaEndpointLabel: 'AI8-Cvetka endpoint (same-origin Netlify proxy)',
    cvetkaConnect: 'Connect',
    cvetkaNote: 'The default public guide is a single local LLM (AI8-Cvetka, no password, zero cloud costs, no Duel/Council/8zMM). Every reply passes through the deterministic 0-spoiler interceptor with offline fallback.',
    ownerAuthTitle: '🔐 Unlock GPT / Claude (separate game password · server-side)',
    ownerPassPh: 'Separate password for GPT / Claude',
    ownerLoginBtn: 'Unlock GPT / Claude',
    gpuTakeoverTitle: '🖥️ Take Over GPU (separate owner password · GpuLeaseBrokerV04)',
    gpuPassPh: 'Owner password for GPU takeover',
    gpuTakeoverBtn: 'Take Over GPU',
    gpuReleaseBtn: 'Return GPU to game',
  },
};

const MSG = {
  sl: {
    notFound: 'Scenarija ni bilo mogoče najti — prikazujem prvega iz zbirke.',
    revealWarn:
      'Preden pogledaš rešitev: kaj bi moralo veljati, da bi tvoja trenutna zamisel delovala? Če želiš vseeno videti zgodovinsko rešitev, potrdi z gumbom »Da, razkrij«.',
    revealDone: 'Rešitev je razkrita. Primerjaj jo s svojo potjo — in preizkusi se v transfernem izzivu spodaj.',
    hintsExhausted: 'Odprl/a si že vse namige.',
    hintLabel: (n) => `Namig ${n}`,
    cardA: 'Kartica A',
    cardB: 'Kartica B',
    copied: 'Kopirano ✓',
    copyFail: 'Kopiranje ni uspelo',
    correct: 'Pravilno! ',
    wrong: 'Ni čisto tako. ',
    transferIntro: 'Nov problem, ista struktura. Katera pot deluje?',
    seedTitle: (t) => `Raziskovalno seme: ${t}`,
    year: 'Leto',
    domain: 'Področje',
    level: 'Raven',
    noAnswer: 'Vodnik trenutno nima odgovora.',
  },
  en: {
    notFound: 'Scenario not found — showing the first one in the collection.',
    revealWarn:
      'Before you look at the solution: what would have to be true for your current idea to work? If you still want to see the historical solution, confirm with “Yes, reveal”.',
    revealDone: 'The solution is revealed. Compare it with your own path — and try the transfer challenge below.',
    hintsExhausted: 'You have already opened all hints.',
    hintLabel: (n) => `Hint ${n}`,
    cardA: 'Card A',
    cardB: 'Card B',
    copied: 'Copied ✓',
    copyFail: 'Copy failed',
    correct: 'Correct! ',
    wrong: 'Not quite. ',
    transferIntro: 'A new problem, the same structure. Which path works?',
    seedTitle: (t) => `Research seed: ${t}`,
    year: 'Year',
    domain: 'Domain',
    level: 'Level',
    noAnswer: 'The guide has no answer right now.',
  },
};

/* ------------------------------------------------------------------ */
/* Začetno stanje                                                      */
/* ------------------------------------------------------------------ */

const params = new URLSearchParams(window.location.search);

let lang = params.get('lang') || lsGet(LS.lang) || document.documentElement.lang || 'sl';
if (!LANGS.includes(lang)) lang = 'sl';

let level = params.get('level') || lsGet(LS.level) || 'ss';
if (!LEVELS.includes(level)) level = 'ss';

let theme = lsGet(LS.theme) || document.documentElement.dataset.theme || 'auto';

let fontScale = parseFloat(lsGet(LS.font));
if (!Number.isFinite(fontScale)) fontScale = 1;

const slug = params.get('slug') || params.get('id') || '';
let scenarioMissing = false;
let scenario = slug ? getScenarioById(slug) : null;
if (!scenario) {
  scenarioMissing = true;
  scenario = ALL_SCENARIOS[0];
}

const session = new SocraticSession(scenario, lang, level);

const state = {
  chatLog: [],
  openedHints: [],
  revealArmed: false,
  revealed: false,
  revealData: null,
  transferChoice: null,
  canReveal: false,
  seedAvailable: false,
};

/* ------------------------------------------------------------------ */
/* DOM                                                                 */
/* ------------------------------------------------------------------ */

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const el = {
  backHub: $('#back-hub'),
  levelSelect: $('#play-level'),
  fontDown: $('#font-down'),
  fontReset: $('#font-reset'),
  fontUp: $('#font-up'),
  mobTabStory: $('#mob-tab-story'),
  mobTabGuide: $('#mob-tab-guide'),
  mobUnread: $('#mob-unread'),
  playLayout: $('#play-layout'),
  guidePane: $('#guide-pane'),
  spoilerBadge: $('#spoiler-guard-badge'),
  ggCollapse: $('#gg-collapse'),
  ggBody: $('#gg-body'),
  ggMilestones: $('#gg-milestones'),
  ggStars: $('#gg-stars'),
  ggHintsCount: $('#gg-hints-count'),
  ggMessages: $('#gg-messages'),
  btnHint: $('#btn-hint'),
  hintCounter: $('#hint-counter'),
  btnReveal: $('#btn-reveal'),
  btnConfirmReveal: $('#btn-confirm-reveal'),
  btnOpenSeed: $('#btn-open-seed'),
  btnOpenExt: $('#btn-open-ext'),
  ggForm: $('#gg-form'),
  ggTextarea: $('#gg-textarea'),
  ggSend: $('#gg-send'),
  epEyebrow: $('#ep-eyebrow'),
  epTitle: $('#ep-title'),
  epSubtitle: $('#ep-subtitle'),
  epMeta: $('#ep-meta'),
  epFigure: $('#ep-figure'),
  epScene: $('#ep-scene'),
  epInventory: $('#ep-inventory'),
  epContrast: $('#ep-contrast'),
  microlabRoot: $('#microlab-root'),
  epQuestion: $('#ep-question'),
  epMathNote: $('#ep-math-note'),
  hintsStack: $('#hints-stack'),
  revealBox: $('#reveal-box'),
  revealSolution: $('#reveal-solution'),
  revealCompare: $('#reveal-compare'),
  revealStars: $('#reveal-stars'),
  revealAlternatives: $('#reveal-alternatives'),
  btnRevealSeed: $('#btn-reveal-seed'),
  revealSources: $('#reveal-sources'),
  transferBox: $('#transfer-box'),
  transferRoot: $('#transfer-root'),
  seedModal: $('#seed-modal'),
  seedTitle: $('#seed-title'),
  seedHyp: $('#seed-hyp'),
  seedPreview: $('#seed-preview'),
  seedCopy: $('#seed-copy'),
  seedDlMd: $('#seed-dl-md'),
  seedDlJson: $('#seed-dl-json'),
  seedClose: $('#seed-close'),
  extModal: $('#ext-modal'),
  extPromptBox: $('#ext-prompt-box'),
  extCopy: $('#ext-copy'),
  extClose: $('#ext-close'),
};

/* ------------------------------------------------------------------ */
/* Pomožne funkcije                                                    */
/* ------------------------------------------------------------------ */

const ui = (key) => (I18N[lang] && I18N[lang][key]) || null;
const msg = () => MSG[lang] || MSG.sl;

function isLangMap(v) {
  return v && typeof v === 'object' && !Array.isArray(v) && ('sl' in v || 'en' in v);
}

/** Razreši dvojezično vrednost v besedilo trenutnega jezika. */
function tx(v) {
  if (v == null) return '';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (Array.isArray(v)) return v.map(tx).filter(Boolean).join('\n\n');
  if (typeof v === 'object') {
    if (isLangMap(v)) return tx(v[lang] ?? v.sl ?? v.en);
    if ('text' in v) return tx(v.text);
    if ('content' in v) return tx(v.content);
  }
  return '';
}

/** Razreši objekt, ki je morda zavit v {sl, en}. */
function loc(v) {
  return isLangMap(v) ? v[lang] ?? v.sl ?? v.en : v;
}

/** Podatki za trenutno raven (podpira levels[level][lang] in levels[lang][level]). */
function levelData() {
  const levels = scenario.levels || {};
  let d = levels[level];
  if (!d && levels[lang]) d = levels[lang][level];
  d = loc(d);
  return d && typeof d === 'object' ? d : { scene: d };
}

function field(name, ...aliases) {
  const d = levelData();
  for (const k of [name, ...aliases]) {
    if (d[k] != null) return d[k];
  }
  for (const k of [name, ...aliases]) {
    if (scenario[k] != null) return scenario[k];
  }
  return null;
}

function clear(node) {
  if (node) node.replaceChildren();
}

function make(tag, opts = {}, children = []) {
  const n = document.createElement(tag);
  if (opts.className) n.className = opts.className;
  if (opts.text != null) n.textContent = opts.text;
  if (opts.attrs) for (const [k, v] of Object.entries(opts.attrs)) n.setAttribute(k, v);
  if (opts.dataset) Object.assign(n.dataset, opts.dataset);
  for (const c of [].concat(children)) if (c) n.append(c);
  return n;
}

/** Besedilo → odstavki (varno, brez innerHTML). */
function paragraphs(text, className) {
  const frag = document.createDocumentFragment();
  String(text || '')
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((chunk) => {
      const p = make('p', { className });
      chunk.split('\n').forEach((line, i) => {
        if (i) p.append(document.createElement('br'));
        p.append(document.createTextNode(line));
      });
      frag.append(p);
    });
  return frag;
}

function fillText(node, text) {
  if (!node) return;
  clear(node);
  node.append(paragraphs(text));
  node.hidden = !text;
}

function show(node, on = true) {
  if (node) node.hidden = !on;
}

function starsString(n, max = 3) {
  const k = Math.max(0, Math.min(max, Number(n) || 0));
  return '✦'.repeat(k) + '✧'.repeat(Math.max(0, max - k));
}

function setBtnLabel(btn, text) {
  if (!btn || !text) return;
  if (btn.dataset.i18n) return; // upravlja applyI18n
  btn.textContent = text;
}

/* ------------------------------------------------------------------ */
/* Tema, pisava, jezik, raven                                          */
/* ------------------------------------------------------------------ */

function applyTheme() {
  document.documentElement.dataset.theme = theme;
  $$('[data-theme-btn]').forEach((b) => {
    const on = b.dataset.themeBtn === theme;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
  });
}

function applyFont() {
  fontScale = Math.round(Math.max(FONT_MIN, Math.min(FONT_MAX, fontScale)) * 100) / 100;
  document.documentElement.style.setProperty('--font-scale', String(fontScale));
  document.documentElement.style.fontSize = `${fontScale * 100}%`;
  lsSet(LS.font, fontScale);
  if (el.fontDown) el.fontDown.disabled = fontScale <= FONT_MIN;
  if (el.fontUp) el.fontUp.disabled = fontScale >= FONT_MAX;
}

function applyI18n() {
  document.documentElement.lang = lang;

  $$('[data-i18n]').forEach((n) => {
    if (!n.dataset.i18nOrig) n.dataset.i18nOrig = n.textContent;
    const key = n.dataset.i18n;
    const val = ui(key) ?? n.getAttribute(`data-i18n-${lang}`) ?? (lang === 'sl' ? n.dataset.i18nOrig : null);
    if (val != null) n.textContent = val;
  });

  $$('[data-i18n-placeholder]').forEach((n) => {
    if (!n.dataset.i18nPhOrig) n.dataset.i18nPhOrig = n.getAttribute('placeholder') || '';
    const key = n.dataset.i18nPlaceholder;
    const val = ui(key) ?? n.getAttribute(`data-i18n-placeholder-${lang}`) ?? (lang === 'sl' ? n.dataset.i18nPhOrig : null);
    if (val != null) n.setAttribute('placeholder', val);
  });

  $$('[data-lang-btn]').forEach((b) => {
    const on = b.dataset.langBtn === lang;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
  });

  if (el.levelSelect) {
    Array.from(el.levelSelect.options || []).forEach((opt) => {
      const lbl = loc(LEVEL_LABELS?.[opt.value]);
      const t = tx(lbl) || ui(`play.level.${opt.value}`);
      if (t) opt.textContent = t;
    });
    el.levelSelect.value = level;
  }

  if (el.ggTextarea && !el.ggTextarea.dataset.i18nPlaceholder) {
    el.ggTextarea.setAttribute('placeholder', ui('guide.placeholder'));
  }

  updateSpoilerBadge();
  updateBackHub();
}

function updateBackHub() {
  if (!el.backHub) return;
  const base = el.backHub.getAttribute('data-base-href') || el.backHub.getAttribute('href') || 'index.html';
  if (!el.backHub.getAttribute('data-base-href')) el.backHub.setAttribute('data-base-href', base.split('?')[0]);
  const url = `${el.backHub.getAttribute('data-base-href')}?lang=${encodeURIComponent(lang)}&level=${encodeURIComponent(level)}`;
  if (el.backHub.tagName === 'A') el.backHub.setAttribute('href', url);
  else el.backHub.dataset.href = url;
}

function syncUrl() {
  const p = new URLSearchParams(window.location.search);
  p.set('slug', scenario.id || scenario.slug || slug);
  p.set('lang', lang);
  p.set('level', level);
  try {
    history.replaceState(null, '', `${window.location.pathname}?${p.toString()}`);
  } catch {
    /* ignore */
  }
}

function syncSession() {
  if (typeof session.setLanguage === 'function') session.setLanguage(lang);
  else if (typeof session.setLang === 'function') session.setLang(lang);
  else session.lang = lang;

  if (typeof session.setLevel === 'function') session.setLevel(level);
  else session.level = level;
}

function setLang(next) {
  if (!LANGS.includes(next) || next === lang) return;
  lang = next;
  lsSet(LS.lang, lang);
  syncSession();
  applyI18n();
  if (typeof updateEngineUI === 'function') updateEngineUI();
  renderEpisode();
  syncUrl();
}

function setLevel(next) {
  if (!LEVELS.includes(next) || next === level) return;
  level = next;
  lsSet(LS.level, level);
  syncSession();
  applyI18n();
  if (typeof updateEngineUI === 'function') updateEngineUI();
  renderEpisode();
  syncUrl();
}

/* ------------------------------------------------------------------ */
/* Epizoda                                                             */
/* ------------------------------------------------------------------ */

const DEEP_STORY_SLUGS = new Set(['dayton1903', 'faraday1831', 'navierstokes1845', 'tesla1888']);

function renderHeader() {
  const domainLbl = tx(loc(DOMAIN_LABELS?.[scenario.domain])) || tx(scenario.domain);
  const levelLbl = tx(loc(LEVEL_LABELS?.[level])) || ui(`play.level.${level}`) || level;

  if (el.epEyebrow) el.epEyebrow.textContent = tx(field('eyebrow')) || [domainLbl, tx(scenario.year)].filter(Boolean).join(' · ');
  if (el.epTitle) el.epTitle.textContent = tx(field('title')) || tx(scenario.title);
  if (el.epSubtitle) {
    const sub = tx(field('subtitle', 'tagline'));
    el.epSubtitle.textContent = sub;
    el.epSubtitle.hidden = !sub;
  }

  if (el.epMeta) {
    clear(el.epMeta);
    const items = [
      [msg().domain, domainLbl],
      [msg().year, tx(scenario.year ?? scenario.era)],
      [msg().level, levelLbl],
    ].filter(([, v]) => v);
    items.forEach(([k, v], idx) => {
      if (idx > 0) el.epMeta.append(document.createTextNode(' · '));
      el.epMeta.append(make('span', { className: 'ep-meta-item' }, [make('strong', { text: `${k}: ` }), document.createTextNode(v)]));
    });
    if (DEEP_STORY_SLUGS.has(scenario.id)) {
      el.epMeta.append(document.createTextNode(' · '));
      el.epMeta.append(make('a', {
        className: 'ep-deep-link',
        text: lang === 'en' ? '📖 Open 5-act deep story →' : '📖 Odpri 5-dejansko zgodbo →',
        attrs: { href: `/game/${scenario.id}/` }
      }));
    }
  }

  document.title = `${tx(scenario.title)} · mdlxdcc`;
}

function renderFigure() {
  if (!el.epFigure) return;
  clear(el.epFigure);
  const fig = loc(field('figure', 'image'));
  if (!fig) {
    el.epFigure.hidden = true;
    return;
  }
  const src = typeof fig === 'string' ? fig : fig.src || fig.url;
  if (!src) {
    el.epFigure.hidden = true;
    return;
  }
  const img = make('img', { attrs: { src, alt: tx(fig.alt) || tx(scenario.title), loading: 'lazy', decoding: 'async' } });
  el.epFigure.append(img);
  const cap = tx(fig.caption);
  if (cap) el.epFigure.append(make('figcaption', { text: cap }));
  el.epFigure.hidden = false;
}

function renderScene() {
  fillText(el.epScene, tx(field('scene', 'story', 'narrative')));
}

function renderInventory() {
  if (!el.epInventory) return;
  clear(el.epInventory);
  let inv = loc(field('inventory', 'tools'));
  if (!inv || (Array.isArray(inv) && !inv.length)) {
    el.epInventory.hidden = true;
    return;
  }
  if (!Array.isArray(inv)) inv = [inv];
  const ul = make('ul', { className: 'ep-inventory-list' });
  inv.forEach((item) => {
    const li = make('li');
    if (item && typeof item === 'object' && !isLangMap(item)) {
      const name = tx(item.name ?? item.title ?? item.label);
      const desc = tx(item.desc ?? item.description ?? item.note);
      if (item.icon) li.append(make('span', { className: 'inv-icon', text: `${item.icon} ` }));
      if (name) li.append(make('strong', { text: name }));
      if (desc) li.append(document.createTextNode(name ? ` — ${desc}` : desc));
    } else {
      li.textContent = tx(item);
    }
    ul.append(li);
  });
  el.epInventory.append(ul);
  el.epInventory.hidden = false;
}

function cardNode(card, fallbackLabel, key) {
  const c = loc(card) || {};
  const box = make('article', { className: `contrast-card contrast-card-${key}`, dataset: { card: key } });
  box.append(make('h4', { text: tx(c.title ?? c.label) || fallbackLabel }));
  box.append(paragraphs(tx(c.text ?? c.body ?? c.description ?? c)));
  const outcome = tx(c.outcome ?? c.result);
  if (outcome) box.append(make('p', { className: 'contrast-outcome', text: outcome }));
  return box;
}

function renderContrast() {
  if (!el.epContrast) return;
  clear(el.epContrast);
  const con = loc(field('contrast', 'contrast_cases', 'cases'));
  if (!con) {
    el.epContrast.hidden = true;
    return;
  }
  const a = con.a ?? con.A ?? (Array.isArray(con) ? con[0] : null);
  const b = con.b ?? con.B ?? (Array.isArray(con) ? con[1] : null);
  if (!a && !b) {
    el.epContrast.hidden = true;
    return;
  }
  const wrap = make('div', { className: 'contrast-grid' });
  if (a) wrap.append(cardNode(a, msg().cardA, 'a'));
  if (b) wrap.append(cardNode(b, msg().cardB, 'b'));
  el.epContrast.append(wrap);
  const prompt = tx(con.prompt ?? con.question);
  if (prompt) el.epContrast.append(make('p', { className: 'contrast-prompt', text: prompt }));
  el.epContrast.hidden = false;
}

function renderMicroLab() {
  if (!el.microlabRoot) return;
  clear(el.microlabRoot);
  if (!scenario.microlab) {
    el.microlabRoot.hidden = true;
    return;
  }
  el.microlabRoot.hidden = false;
  try {
    mountMicroLab(el.microlabRoot, scenario.microlab, lang, level);
  } catch (err) {
    console.error('[play-app] microlab mount failed', err);
    el.microlabRoot.hidden = true;
  }
}

function renderQuestion() {
  fillText(el.epQuestion, tx(field('question', 'challenge', 'task')));
  fillText(el.epMathNote, tx(field('math_note', 'mathNote')));
}

/* ------------------------------------------------------------------ */
/* Namigi                                                              */
/* ------------------------------------------------------------------ */

function scenarioHints() {
  const h = loc(field('hints'));
  return Array.isArray(h) ? h : [];
}

function hintText(entry) {
  const src = scenarioHints()[entry.index];
  return tx(src) || tx(entry.raw) || entry.fallback || '';
}

function renderHintsStack() {
  if (!el.hintsStack) return;
  clear(el.hintsStack);
  state.openedHints.forEach((h, i) => {
    const card = make('article', { className: 'hint-card', dataset: { hintIndex: String(h.index) } });
    card.append(make('h4', { text: msg().hintLabel(i + 1) }));
    card.append(paragraphs(hintText(h)));
    el.hintsStack.append(card);
  });
  el.hintsStack.hidden = state.openedHints.length === 0;
}

function normalizeHint(res) {
  if (res == null || res === false) return null;
  if (typeof res === 'string') return { raw: res, index: state.openedHints.length, fallback: res };
  if (typeof res === 'object') {
    if (isLangMap(res)) return { raw: res, index: state.openedHints.length };
    const raw = res.hint ?? res.text ?? res.content ?? res.message;
    if (raw == null) return null;
    const idx = Number.isInteger(res.index) ? res.index : Number.isInteger(res.level) ? res.level - 1 : state.openedHints.length;
    return { raw, index: idx, fallback: tx(raw) };
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Razkritje + transfer                                                */
/* ------------------------------------------------------------------ */

function revealSource() {
  const base = loc(state.revealData) || {};
  const sc = loc(scenario.reveal ?? scenario.solution) || {};
  const lv = loc(levelData().reveal) || {};
  return { ...sc, ...lv, ...(typeof base === 'object' ? base : {}) };
}

function renderReveal() {
  if (!el.revealBox) return;
  if (!state.revealed) {
    el.revealBox.hidden = true;
    return;
  }
  const r = revealSource();

  fillText(el.revealSolution, tx(r.historical ?? r.solution ?? r.text ?? r.summary ?? scenario.historical_solution));

  if (el.revealCompare) {
    clear(el.revealCompare);
    const a = r.card_a ?? r.cardA ?? r.a;
    const b = r.card_b ?? r.cardB ?? r.b;
    if (a || b) {
      const grid = make('div', { className: 'contrast-grid' });
      if (a) grid.append(cardNode(a, msg().cardA, 'a'));
      if (b) grid.append(cardNode(b, msg().cardB, 'b'));
      el.revealCompare.append(grid);
    }
    const cmp = tx(r.compare ?? r.comparison);
    if (cmp) el.revealCompare.append(paragraphs(cmp));
    el.revealCompare.hidden = !el.revealCompare.childNodes.length;
  }

  if (el.revealStars) {
    const prog = getProgress();
    const max = Number(r.max_stars ?? r.maxStars ?? prog.maxStars ?? 3) || 3;
    const n = r.stars ?? prog.stars;
    el.revealStars.textContent = starsString(n, max);
    el.revealStars.setAttribute('aria-label', `${Number(n) || 0} / ${max}`);
  }

  if (el.revealAlternatives) {
    clear(el.revealAlternatives);
    const alts = loc(r.alternatives ?? scenario.alternatives) || [];
    if (Array.isArray(alts) && alts.length) {
      const ul = make('ul', { className: 'reveal-alt-list' });
      alts.forEach((alt) => {
        const a = loc(alt) || {};
        const li = make('li', { className: 'reveal-alt' });
        const title = tx(a.title ?? a.name);
        const stars = a.stars != null ? ` ${starsString(a.stars, a.max_stars || 3)}` : '';
        if (title || stars) li.append(make('strong', { text: `${title}${stars}` }));
        li.append(paragraphs(tx(a.text ?? a.description ?? a.why ?? (typeof a === 'string' ? a : ''))));
        ul.append(li);
      });
      el.revealAlternatives.append(ul);
    }
    el.revealAlternatives.hidden = !el.revealAlternatives.childNodes.length;
  }

  if (el.revealSources) {
    clear(el.revealSources);
    const srcs = loc(r.sources ?? scenario.sources) || [];
    if (Array.isArray(srcs) && srcs.length) {
      const ol = make('ol', { className: 'reveal-source-list' });
      srcs.forEach((s) => {
        const src = loc(s);
        const li = make('li');
        const label = typeof src === 'string' ? src : tx(src.title ?? src.label ?? src.citation) || src.url || '';
        const url = typeof src === 'object' ? src.url ?? src.href : null;
        if (url && /^https?:\/\//i.test(url)) {
          li.append(make('a', { text: label || url, attrs: { href: url, target: '_blank', rel: 'noopener noreferrer' } }));
        } else {
          li.textContent = label;
        }
        ol.append(li);
      });
      el.revealSources.append(ol);
    }
    el.revealSources.hidden = !el.revealSources.childNodes.length;
  }

  el.revealBox.hidden = false;
}

function transferData() {
  return loc(levelData().transfer ?? scenario.transfer ?? scenario.z6 ?? revealSource().transfer) || null;
}

function renderTransfer() {
  if (!el.transferBox || !el.transferRoot) return;
  if (!state.revealed) {
    el.transferBox.hidden = true;
    return;
  }
  clear(el.transferRoot);
  const t = transferData();
  if (!t) {
    el.transferBox.hidden = true;
    return;
  }

  const title = tx(t.title);
  if (title) el.transferRoot.append(make('h4', { text: title }));
  el.transferRoot.append(make('p', { className: 'transfer-intro', text: tx(t.intro) || msg().transferIntro }));
  el.transferRoot.append(paragraphs(tx(t.prompt ?? t.question ?? t.scene), 'transfer-prompt'));

  const options = loc(t.options ?? t.choices) || [];
  const list = make('div', { className: 'transfer-options', attrs: { role: 'group' } });
  const feedback = make('div', { className: 'transfer-feedback', attrs: { 'aria-live': 'polite' } });

  const correctIdx = Number.isInteger(t.correct) ? t.correct : Number.isInteger(t.answer) ? t.answer : null;

  const showFeedback = (i) => {
    const opt = loc(options[i]) || {};
    const ok = opt.correct === true || correctIdx === i;
    clear(feedback);
    feedback.dataset.result = ok ? 'correct' : 'wrong';
    const expl = tx(opt.explanation ?? opt.feedback ?? opt.why) || tx(ok ? t.explanation_correct : t.explanation_wrong) || tx(t.explanation);
    feedback.append(make('strong', { text: ok ? msg().correct : msg().wrong }));
    feedback.append(document.createTextNode(expl));
    Array.from(list.children).forEach((btn, j) => {
      btn.classList.toggle('is-selected', j === i);
      btn.setAttribute('aria-pressed', String(j === i));
      const o = loc(options[j]) || {};
      const isOk = o.correct === true || correctIdx === j;
      btn.dataset.result = isOk ? 'correct' : j === i ? 'wrong' : '';
    });
  };

  options.forEach((o, i) => {
    const opt = loc(o);
    const btn = make('button', {
      className: 'transfer-option',
      text: tx(typeof opt === 'object' ? opt.text ?? opt.label ?? opt.title : opt),
      attrs: { type: 'button', 'aria-pressed': 'false' },
    });
    btn.addEventListener('click', () => {
      state.transferChoice = i;
      showFeedback(i);
    });
    list.append(btn);
  });

  el.transferRoot.append(list, feedback);
  if (state.transferChoice != null && state.transferChoice < options.length) showFeedback(state.transferChoice);
  el.transferBox.hidden = false;
}

function renderEpisode() {
  renderHeader();
  renderFigure();
  renderScene();
  renderInventory();
  renderContrast();
  renderMicroLab();
  renderQuestion();
  renderHintsStack();
  renderReveal();
  renderTransfer();
  updateProgress();
}

/* ------------------------------------------------------------------ */
/* Napredek                                                            */
/* ------------------------------------------------------------------ */

function getProgress() {
  let p = {};
  try {
    p = (typeof session.getProgress === 'function' ? session.getProgress() : session.progress ?? session.state) || {};
  } catch {
    p = {};
  }
  const ms = p.milestones ?? p.milestonesReached ?? p.reached;
  let reached = 0;
  let total = Number(p.milestonesTotal ?? p.totalMilestones ?? p.total) || 0;
  if (Array.isArray(ms)) {
    reached = ms.filter((m) => (typeof m === 'object' ? m.reached ?? m.done ?? true : !!m)).length;
    if (!total) total = ms.length;
  } else if (ms && typeof ms === 'object') {
    reached = Number(ms.reached ?? ms.count) || 0;
    total = Number(ms.total) || total;
  } else {
    reached = Number(ms) || 0;
  }
  if (!total) {
    const sm = loc(scenario.milestones ?? levelData().milestones);
    total = Array.isArray(sm) ? sm.length : 0;
  }
  const hintsUsed = Number(p.hintsUsed ?? p.hints_used ?? p.hints) || state.openedHints.length;
  return {
    reached,
    total,
    stars: Number(p.stars) || 0,
    maxStars: Number(p.maxStars ?? p.max_stars) || 3,
    hintsUsed: Math.max(hintsUsed, state.openedHints.length),
    maxHints: Number(p.maxHints ?? p.max_hints) || MAX_HINTS,
    canReveal: !!(p.canReveal ?? p.offerReveal),
  };
}

function updateProgress() {
  const p = getProgress();
  if (el.ggMilestones) el.ggMilestones.textContent = p.total ? `${p.reached}/${p.total}` : String(p.reached);
  if (el.ggStars) {
    el.ggStars.textContent = starsString(p.stars, p.maxStars);
    el.ggStars.setAttribute('aria-label', `${p.stars} / ${p.maxStars}`);
  }
  if (el.ggHintsCount) el.ggHintsCount.textContent = `${p.hintsUsed}/${p.maxHints}`;
  if (el.hintCounter) el.hintCounter.textContent = `${p.hintsUsed}/${p.maxHints}`;
  if (el.btnHint) {
    const exhausted = p.hintsUsed >= p.maxHints || state.revealed;
    el.btnHint.disabled = exhausted;
    el.btnHint.setAttribute('aria-disabled', String(exhausted));
  }
  if (p.canReveal) state.canReveal = true;
  show(el.btnConfirmReveal, (state.revealArmed || state.canReveal) && !state.revealed);
  show(el.btnOpenSeed, state.seedAvailable || state.revealed || p.reached > 0);
}

function updateSpoilerBadge() {
  if (!el.spoilerBadge) return;
  el.spoilerBadge.dataset.state = state.revealed ? 'off' : 'on';
  if (!el.spoilerBadge.dataset.i18n) {
    el.spoilerBadge.textContent = state.revealed ? ui('guide.spoiler.off') : ui('guide.spoiler');
  }
}

/* ------------------------------------------------------------------ */
/* Klepet                                                              */
/* ------------------------------------------------------------------ */

const VALID_ROLES = new Set(['user', 'assistant', 'card-b', 'hint', 'system']);

function appendMessage(role, text, extra = {}) {
  const content = typeof text === 'string' ? text : tx(text);
  if (!content) return;
  const r = VALID_ROLES.has(role) ? role : 'assistant';
  state.chatLog.push({ role: r, text: content, ...extra });

  if (el.ggMessages) {
    const node = make('div', { className: `gg-msg gg-msg-${r}`, dataset: { role: r } });
    if (extra.label) node.append(make('div', { className: 'gg-msg-label', text: extra.label }));
    node.append(paragraphs(content));
    el.ggMessages.append(node);
    el.ggMessages.scrollTop = el.ggMessages.scrollHeight;
  }

  if (r !== 'user') bumpUnread();
}

function normalizeRole(role) {
  if (!role) return 'assistant';
  const r = String(role).toLowerCase().replace(/_/g, '-');
  if (r === 'guide' || r === 'socrates' || r === 'bot') return 'assistant';
  if (r === 'cardb' || r === 'card-b' || r === 'counterexample') return 'card-b';
  return VALID_ROLES.has(r) ? r : 'assistant';
}

/** Normalizira odziv seje v seznam sporočil + zastavice. */
function handleResponse(res) {
  if (res == null) {
    appendMessage('assistant', msg().noAnswer);
    return;
  }
  if (typeof res === 'string') {
    appendMessage('assistant', res);
    return;
  }
  if (Array.isArray(res)) {
    res.forEach((m) => handleResponse(m));
    return;
  }

  const list = res.messages ?? res.replies;
  if (Array.isArray(list)) {
    list.forEach((m) => {
      if (typeof m === 'string') appendMessage('assistant', m);
      else appendMessage(normalizeRole(m.role ?? m.type), m.text ?? m.content ?? m.message, m.label ? { label: tx(m.label) } : {});
    });
  } else {
    const main = res.text ?? res.reply ?? res.message ?? res.content;
    if (main != null) appendMessage(normalizeRole(res.role ?? res.type), main);
  }

  if (res.cardB ?? res.card_b) appendMessage('card-b', res.cardB ?? res.card_b, { label: msg().cardB });
  if (res.hint) appendMessage('hint', res.hint, { label: msg().hintLabel(state.openedHints.length || 1) });

  if (res.canReveal || res.offerReveal || res.suggestReveal || res.pendingRevealConfirm) {
    state.canReveal = true;
    if (res.pendingRevealConfirm) state.revealArmed = true;
  }
  if (res.seed || res.seedAvailable || res.seedUnlocked || res.seedCandidate || res.offerSeed || res.milestoneReached || (Array.isArray(res.newAlternatives) && res.newAlternatives.length > 0)) {
    state.seedAvailable = true;
  }
  if (res.revealed || res.reveal) {
    state.revealData = res.reveal && typeof res.reveal === 'object' ? res.reveal : state.revealData;
    if (res.revealed) finishReveal(false);
  }
}

function sendPlayerMessage() {
  if (!el.ggTextarea) return;
  const text = el.ggTextarea.value.trim();
  if (!text) return;
  el.ggTextarea.value = '';
  appendMessage('user', text);

  if (el.ggSend) el.ggSend.disabled = true;
  Promise.resolve()
    .then(async () => {
      const detRes = session.processPlayerMessage(text);
      if (typeof window.__ai8Cvetka?.generateReply === 'function') {
        const live = await window.__ai8Cvetka.generateReply({
          scenario,
          session,
          playerText: text,
          deterministicResult: detRes,
          lang,
          level,
        });
        updateEngineUI();
        if (live.source === 'cvetka') {
          return { ...detRes, reply: live.reply, label: '🌸 AI8-Cvetka' };
        }
        if (live.source === 'claude' || live.source === 'gpt') {
          return { ...detRes, reply: live.reply, label: live.source === 'claude' ? '🔐 Claude' : '🔐 GPT' };
        }
        if (live.source === 'local_intercept') {
          return {
            ...detRes,
            label: lang === 'en' ? '🛡️ 0-spoiler guard (intercepted)' : '🛡️ 0-spoiler varovalka (prestregla spojler)',
          };
        }
      }
      return detRes;
    })
    .then((res) => handleResponse(res))
    .catch((err) => {
      console.error('[play-app] processPlayerMessage failed', err);
      appendMessage('assistant', msg().noAnswer);
    })
    .finally(() => {
      if (el.ggSend) el.ggSend.disabled = false;
      updateProgress();
      el.ggTextarea.focus();
    });
}

const cvetkaAdapter = createCvetkaAdapter();
window.__ai8Cvetka = cvetkaAdapter;

function updateEngineUI() {
  const st = cvetkaAdapter.getStatus(lang);
  const badge = document.getElementById('guide-engine-badge');
  const toggleBtn = document.getElementById('btn-toggle-cvetka');
  const epInput = document.getElementById('cvetka-endpoint-input');
  if (badge) {
    badge.dataset.engine = st.activeEngine;
    badge.textContent = st.badgeText;
  }
  if (toggleBtn) toggleBtn.textContent = st.toggleText;
  if (epInput && !epInput.value && st.endpoint) epInput.value = st.endpoint;
  const ownerBar = document.getElementById('owner-model-bar');
  if (ownerBar) {
    ownerBar.hidden = !st.ownerAuthenticated;
    ownerBar.querySelectorAll('[data-single-model]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.singleModel === st.selectedProvider));
    });
  }
  const btnRel = document.getElementById('btn-gpu-release');
  const btnTake = document.getElementById('btn-gpu-takeover');
  if (btnRel) btnRel.hidden = !st.gpuTakenOver;
  if (btnTake) btnTake.hidden = st.gpuTakenOver;
}

async function connectCvetka(customUrl) {
  if (typeof customUrl === 'string' && customUrl.trim()) {
    cvetkaAdapter.setEndpoint(customUrl.trim());
  } else if (!cvetkaAdapter.state.endpoint) {
    cvetkaAdapter.setEndpoint(CVETKA_DEFAULTS.proxyPath);
  }
  cvetkaAdapter.setMode('cvetka');
  const pr = await cvetkaAdapter.probe();
  updateEngineUI();
  if (pr.ok) {
    appendMessage('system', lang === 'en'
      ? `🌸 Connected to AI8-Cvetka (${cvetkaAdapter.state.model}, ${pr.latencyMs} ms). Deterministic 0-spoiler guard active.`
      : `🌸 Povezan z AI8-Cvetka (${cvetkaAdapter.state.model}, ${pr.latencyMs} ms). Deterministična 0-spoiler varovalka je aktivna.`);
  } else {
    appendMessage('system', lang === 'en'
      ? '🧭 AI8-Cvetka endpoint is currently unreachable — continuing seamlessly with the Local Socratic Engine (offline).'
      : '🧭 Končna točka AI8-Cvetka trenutno ni dosegljiva — igra brez prekinitve teče na lokalnem Sokratovem motorju (offline).');
  }
}

function lastPlayerIdea() {
  for (let i = state.chatLog.length - 1; i >= 0; i -= 1) {
    if (state.chatLog[i].role === 'user') return state.chatLog[i].text;
  }
  return '';
}

/* ------------------------------------------------------------------ */
/* Namig / razkritje                                                   */
/* ------------------------------------------------------------------ */

function onHint() {
  if (getProgress().hintsUsed >= MAX_HINTS) {
    appendMessage('assistant', msg().hintsExhausted);
    updateProgress();
    return;
  }
  let res;
  try {
    res = session.requestHint();
  } catch (err) {
    console.error('[play-app] requestHint failed', err);
    return;
  }
  Promise.resolve(res).then((r) => {
    const h = normalizeHint(r);
    if (!h) {
      appendMessage('assistant', msg().hintsExhausted);
      updateProgress();
      return;
    }
    state.openedHints.push(h);
    renderHintsStack();
    appendMessage('hint', hintText(h), { label: msg().hintLabel(state.openedHints.length) });
    updateProgress();
  });
}

function onReveal() {
  if (state.revealed) {
    el.revealBox?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (!state.revealArmed) {
    state.revealArmed = true;
    appendMessage('assistant', msg().revealWarn);
    show(el.btnConfirmReveal, true);
    el.btnConfirmReveal?.focus();
    return;
  }
  doReveal();
}

function doReveal() {
  let res;
  try {
    res = session.forceReveal();
  } catch (err) {
    console.error('[play-app] forceReveal failed', err);
  }
  Promise.resolve(res).then((r) => {
    if (r && typeof r === 'object') {
      state.revealData = r.reveal && typeof r.reveal === 'object' ? r.reveal : r;
      if (typeof r.message === 'string' || isLangMap(r.message)) appendMessage('assistant', r.message);
    } else if (typeof r === 'string') {
      appendMessage('assistant', r);
    }
    finishReveal(true);
  });
}

function finishReveal(announce) {
  if (state.revealed) return;
  state.revealed = true;
  state.revealArmed = false;
  state.seedAvailable = true;
  if (announce) appendMessage('assistant', msg().revealDone);
  updateSpoilerBadge();
  renderReveal();
  renderTransfer();
  updateProgress();
  if (el.btnReveal) el.btnReveal.setAttribute('aria-expanded', 'true');
  if (el.playLayout?.dataset.mobileView === 'guide' && window.matchMedia('(max-width: 900px)').matches) {
    setMobileView('story');
  }
  el.revealBox?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ------------------------------------------------------------------ */
/* Desktop collapse + mobilni zavihki                                  */
/* ------------------------------------------------------------------ */

function setCollapsed(collapsed) {
  if (!el.playLayout) return;
  el.playLayout.dataset.sidebarCollapsed = collapsed ? 'true' : 'false';
  if (el.ggCollapse) {
    el.ggCollapse.setAttribute('aria-expanded', String(!collapsed));
    el.ggCollapse.textContent = collapsed ? '⟨' : '⟩';
    el.ggCollapse.setAttribute('aria-label', collapsed ? (lang === 'sl' ? 'Razširi vodnika' : 'Expand guide') : lang === 'sl' ? 'Strni vodnika' : 'Collapse guide');
  }
  if (el.ggBody) el.ggBody.setAttribute('aria-hidden', String(collapsed));
}

function setMobileView(view) {
  if (!el.playLayout) return;
  const v = view === 'guide' ? 'guide' : 'story';
  el.playLayout.dataset.mobileView = v;
  [
    [el.mobTabStory, 'story'],
    [el.mobTabGuide, 'guide'],
  ].forEach(([btn, name]) => {
    if (!btn) return;
    const on = name === v;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', String(on));
  });
  if (v === 'guide') resetUnread();
}

function bumpUnread() {
  if (!el.mobUnread || !el.playLayout) return;
  if (el.playLayout.dataset.mobileView !== 'story') return;
  const n = (Number(el.mobUnread.dataset.count) || 0) + 1;
  el.mobUnread.dataset.count = String(n);
  el.mobUnread.textContent = n > 9 ? '9+' : String(n);
  el.mobUnread.hidden = false;
}

function resetUnread() {
  if (!el.mobUnread) return;
  el.mobUnread.dataset.count = '0';
  el.mobUnread.textContent = '';
  el.mobUnread.hidden = true;
}

/* ------------------------------------------------------------------ */
/* Modali                                                              */
/* ------------------------------------------------------------------ */

let lastFocus = null;

function openModal(modal) {
  if (!modal) return;
  lastFocus = document.activeElement;
  if (typeof modal.showModal === 'function') {
    if (!modal.open) modal.showModal();
  } else {
    modal.hidden = false;
    modal.classList.add('is-open');
  }
  modal.setAttribute('aria-hidden', 'false');
  const focusable = modal.querySelector('input, textarea, button, select, [tabindex]:not([tabindex="-1"])');
  focusable?.focus();
}

function closeModal(modal) {
  if (!modal) return;
  if (typeof modal.close === 'function' && modal.open) modal.close();
  modal.hidden = true;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
}

function isModalOpen(modal) {
  return !!modal && (modal.open || (!modal.hidden && modal.classList.contains('is-open')));
}

/* ---------- Seme raziskave ---------- */

function seedFormat() {
  const checked = document.querySelector('input[name="seed-format"]:checked');
  return checked && checked.value === 'json' ? 'json' : 'md';
}

function buildSeed() {
  const title = el.seedTitle?.value.trim() || '';
  const hyp = el.seedHyp?.value.trim() || '';
  let card;
  try {
    card = session.buildSeedCard(title, hyp);
  } catch (err) {
    console.error('[play-app] buildSeedCard failed', err);
    card = null;
  }

  let md = '';
  let jsonObj = null;
  if (typeof card === 'string') {
    md = card;
  } else if (card && typeof card === 'object') {
    md = tx(card.markdown ?? card.md) || '';
    jsonObj = card.json ?? card.data ?? null;
    if (typeof jsonObj === 'string') {
      try {
        jsonObj = JSON.parse(jsonObj);
      } catch {
        /* pusti niz */
      }
    }
    if (!jsonObj && !('markdown' in card) && !('md' in card)) jsonObj = card;
  }
  if (!jsonObj) {
    jsonObj = {
      scenario: scenario.id || scenario.slug || slug,
      title,
      hypothesis: hyp,
      lang,
      level,
      created: new Date().toISOString(),
    };
  }
  if (!md) {
    md = `# ${title}\n\n**Hypothesis:** ${hyp}\n\n_Scenario:_ ${tx(scenario.title)} (${level}, ${lang})\n`;
  }
  const json = typeof jsonObj === 'string' ? jsonObj : JSON.stringify(jsonObj, null, 2);
  return { md, json };
}

function updateSeedPreview() {
  if (!el.seedPreview) return;
  const { md, json } = buildSeed();
  el.seedPreview.textContent = seedFormat() === 'json' ? json : md;
  el.seedPreview.dataset.format = seedFormat();
}

function openSeedModal() {
  if (el.seedTitle && !el.seedTitle.value.trim()) {
    const suggested = tx(loc(scenario.seed)?.title) || tx(scenario.seed_title) || msg().seedTitle(tx(scenario.title));
    el.seedTitle.value = suggested;
  }
  if (el.seedHyp && !el.seedHyp.value.trim()) el.seedHyp.value = lastPlayerIdea();
  updateSeedPreview();
  openModal(el.seedModal);
}

function seedFileBase() {
  const raw = (el.seedTitle?.value || scenario.id || 'seed').toString();
  const base = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base || 'research-seed';
}

function downloadFile(content, filename, mime) {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function copyText(text, btn) {
  let ok = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      ok = true;
    }
  } catch {
    ok = false;
  }
  if (!ok) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
  }
  if (btn) {
    const orig = btn.dataset.origLabel || btn.textContent;
    btn.dataset.origLabel = orig;
    btn.textContent = ok ? msg().copied : msg().copyFail;
    clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(() => {
      btn.textContent = btn.dataset.i18n ? ui(btn.dataset.i18n) ?? orig : orig;
    }, 1600);
  }
  return ok;
}

/* ---------- Zunanji AI poziv ---------- */

function openExtModal() {
  let prompt = '';
  try {
    prompt = buildCleanExternalPrompt(scenario, lang, level);
  } catch (err) {
    console.error('[play-app] buildCleanExternalPrompt failed', err);
  }
  prompt = typeof prompt === 'string' ? prompt : tx(prompt);
  if (el.extPromptBox) {
    if ('value' in el.extPromptBox && /^(TEXTAREA|INPUT)$/.test(el.extPromptBox.tagName)) el.extPromptBox.value = prompt;
    else el.extPromptBox.textContent = prompt;
  }
  openModal(el.extModal);
}

function extPromptText() {
  if (!el.extPromptBox) return '';
  return /^(TEXTAREA|INPUT)$/.test(el.extPromptBox.tagName) ? el.extPromptBox.value : el.extPromptBox.textContent;
}

/* ------------------------------------------------------------------ */
/* Dogodki                                                             */
/* ------------------------------------------------------------------ */

function bindEvents() {
  $$('[data-lang-btn]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.langBtn)));

  $$('[data-theme-btn]').forEach((b) =>
    b.addEventListener('click', () => {
      theme = b.dataset.themeBtn || 'auto';
      lsSet(LS.theme, theme);
      applyTheme();
    })
  );

  el.levelSelect?.addEventListener('change', (e) => setLevel(e.target.value));

  el.fontDown?.addEventListener('click', () => {
    fontScale -= FONT_STEP;
    applyFont();
  });
  el.fontUp?.addEventListener('click', () => {
    fontScale += FONT_STEP;
    applyFont();
  });
  el.fontReset?.addEventListener('click', () => {
    fontScale = 1;
    applyFont();
  });

  if (el.backHub && el.backHub.tagName !== 'A') {
    el.backHub.addEventListener('click', () => {
      window.location.href = el.backHub.dataset.href || 'index.html';
    });
  }

  el.ggCollapse?.addEventListener('click', () => {
    setCollapsed(el.playLayout?.dataset.sidebarCollapsed !== 'true');
  });

  el.mobTabStory?.addEventListener('click', () => setMobileView('story'));
  el.mobTabGuide?.addEventListener('click', () => setMobileView('guide'));

  el.ggForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    sendPlayerMessage();
  });

  el.ggTextarea?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      sendPlayerMessage();
    }
  });

  el.btnHint?.addEventListener('click', onHint);
  el.btnReveal?.addEventListener('click', onReveal);
  el.btnConfirmReveal?.addEventListener('click', () => {
    state.revealArmed = true;
    doReveal();
  });

  el.btnOpenSeed?.addEventListener('click', openSeedModal);
  el.btnRevealSeed?.addEventListener('click', openSeedModal);
  el.btnOpenExt?.addEventListener('click', openExtModal);

  el.seedTitle?.addEventListener('input', updateSeedPreview);
  el.seedHyp?.addEventListener('input', updateSeedPreview);
  $$('input[name="seed-format"]').forEach((r) => r.addEventListener('change', updateSeedPreview));

  el.seedCopy?.addEventListener('click', () => {
    const { md, json } = buildSeed();
    copyText(seedFormat() === 'json' ? json : md, el.seedCopy);
  });
  el.seedDlMd?.addEventListener('click', () => {
    downloadFile(buildSeed().md, `${seedFileBase()}.md`, 'text/markdown');
  });
  el.seedDlJson?.addEventListener('click', () => {
    downloadFile(buildSeed().json, `${seedFileBase()}.json`, 'application/json');
  });
  el.seedClose?.addEventListener('click', () => closeModal(el.seedModal));

  el.extCopy?.addEventListener('click', () => copyText(extPromptText(), el.extCopy));
  el.extClose?.addEventListener('click', () => closeModal(el.extModal));

  [el.seedModal, el.extModal].forEach((m) => {
    if (!m) return;
    m.addEventListener('click', (e) => {
      if (e.target === m) closeModal(m);
    });
    m.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeModal(m);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (isModalOpen(el.seedModal)) {
      e.preventDefault();
      closeModal(el.seedModal);
    } else if (isModalOpen(el.extModal)) {
      e.preventDefault();
      closeModal(el.extModal);
    }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === LS.theme && e.newValue) {
      theme = e.newValue;
      applyTheme();
    } else if (e.key === LS.font && e.newValue) {
      fontScale = parseFloat(e.newValue) || 1;
      applyFont();
    }
  });
}

/* ------------------------------------------------------------------ */
/* Zagon                                                               */
/* ------------------------------------------------------------------ */

function init() {
  lsSet(LS.lang, lang);
  lsSet(LS.level, level);

  applyTheme();
  applyFont();
  applyI18n();

  if (el.playLayout) {
    if (!el.playLayout.dataset.sidebarCollapsed) el.playLayout.dataset.sidebarCollapsed = 'false';
    setCollapsed(el.playLayout.dataset.sidebarCollapsed === 'true');
    setMobileView(el.playLayout.dataset.mobileView || 'story');
  }
  resetUnread();

  show(el.btnConfirmReveal, false);
  show(el.btnOpenSeed, false);
  if (el.revealBox) el.revealBox.hidden = true;
  if (el.transferBox) el.transferBox.hidden = true;
  if (el.seedModal && typeof el.seedModal.showModal !== 'function') el.seedModal.hidden = true;
  if (el.extModal && typeof el.extModal.showModal !== 'function') el.extModal.hidden = true;

  renderEpisode();
  bindEvents();

  updateEngineUI();
  document.getElementById('btn-toggle-cvetka')?.addEventListener('click', () => {
    const st = cvetkaAdapter.getStatus(lang);
    if (st.activeEngine === 'cvetka') {
      cvetkaAdapter.setMode('local');
      updateEngineUI();
      appendMessage('system', lang === 'en'
        ? '🧭 Switched to Local Socratic Engine (offline).'
        : '🧭 Preklopljeno na lokalni Sokratov motor (offline).');
    } else {
      const val = document.getElementById('cvetka-endpoint-input')?.value?.trim();
      connectCvetka(val || undefined);
    }
  });
  document.getElementById('btn-save-cvetka')?.addEventListener('click', () => {
    const val = document.getElementById('cvetka-endpoint-input')?.value?.trim();
    connectCvetka(val || CVETKA_DEFAULTS.proxyPath);
  });
  document.getElementById('owner-login-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    const stEl = document.getElementById('owner-auth-status');
    const res = await cvetkaAdapter.loginOwner(form.elements.password.value);
    form.elements.password.value = '';
    updateEngineUI();
    if (stEl) {
      stEl.textContent = res.ok
        ? (lang === 'en' ? 'Unlocked: single-LLM selector (AI8-Cvetka / GPT / Claude) active.' : 'Odklenjeno: izbirnik enojnega modela (AI8-Cvetka / GPT / Claude) je aktiven.')
        : (lang === 'en' ? 'Cloud unlock rejected or unavailable (public AI8-Cvetka remains active).' : 'Odklep ni uspel ali ni dosegljiv (javna AI8-Cvetka ostaja aktivna).');
    }
  });
  document.getElementById('gpu-takeover-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    const stEl = document.getElementById('gpu-takeover-status');
    const passVal = form.elements.password.value;
    const res = await cvetkaAdapter.requestGpuTakeover('takeover', passVal);
    form.elements.password.value = '';
    updateEngineUI();
    if (stEl) {
      if (res.ok) {
        stEl.textContent = lang === 'en'
          ? 'GPU leased to BD: local AI8-Cvetka safely released; public players seamlessly use the deterministic 0-spoiler Socratic engine.'
          : 'GPU prevzet za BD: lokalna AI8-Cvetka je varno sproščena; javni igralci brez napake nadaljujejo na determinističnem 0-spoiler Sokratovem motorju.';
      } else if (res.lockedTest) {
        stEl.textContent = lang === 'en'
          ? 'GPU is currently locked by an active test — takeover deferred.'
          : 'GPU je trenutno zaklenjen zaradi aktivnega testa — prevzem odložen.';
      } else {
        stEl.textContent = lang === 'en'
          ? 'GPU takeover unavailable or rejected.'
          : 'Prevzem GPU ni uspel ali strežnik ni dosegljiv.';
      }
    }
  });
  document.getElementById('btn-gpu-release')?.addEventListener('click', async () => {
    const stEl = document.getElementById('gpu-takeover-status');
    const res = await cvetkaAdapter.requestGpuTakeover('release', '');
    updateEngineUI();
    if (stEl && res.ok) {
      stEl.textContent = lang === 'en'
        ? 'GPU returned to the game — live AI8-Cvetka reconnected.'
        : 'GPU vrnjen v igro — živa AI8-Cvetka je ponovno povezana.';
    }
  });
  document.querySelectorAll('#owner-model-bar [data-single-model]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (cvetkaAdapter.setSingleProvider(btn.dataset.singleModel)) {
        updateEngineUI();
        appendMessage('system', lang === 'en'
          ? `Single LLM switched to: ${btn.textContent.trim()}.`
          : `Enojni LLM preklopljen na: ${btn.textContent.trim()}.`);
      }
    });
  });
  if (cvetkaAdapter.state.mode === 'cvetka' && cvetkaAdapter.state.endpoint) {
    cvetkaAdapter.probe().then(() => updateEngineUI());
  }

  if (scenarioMissing) appendMessage('system', msg().notFound);

  try {
    const opening = session.getOpeningMessage();
    Promise.resolve(opening).then((o) => {
      handleResponse(o);
      updateProgress();
      resetUnread();
    });
  } catch (err) {
    console.error('[play-app] getOpeningMessage failed', err);
  }

  syncUrl();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
