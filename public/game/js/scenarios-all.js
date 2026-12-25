import { PHYSICS_SCENARIOS } from './scenarios-physics.js';
import { CSMATH_SCENARIOS } from './scenarios-csmath.js';

const ALT_KEYWORDS = {
  alt_ailerons: ['krilc', 'zakrilc', 'aileron', 'hinged flap', 'teca kril'],
  alt_liftbelt: ['gosenic', 'lift-belt', 'liftbelt', 'caterpillar', 'neskoncen trak', 'trak lopatic', 'lifting slat'],
  alt_canard_tail: ['zadnj visinsk', 'repn krmil', 'tail elevator', 'canard', 'krmil zadaj'],
  alt_moving_coil: ['gibljiv tuljav', 'premik tuljav', 'premikas tuljav', 'premikam tuljav', 'moving coil', 'move coil', 'rotate coil'],
  alt_variable_current: ['reostat', 'spremenljiv tok', 'spreminj tok', 'varying current', 'sliding contact', 'pulzn tok'],
  alt_rotating_wire_loop: ['vrtec zank', 'zicn zank', 'rotating loop', 'wire loop', 'spinning loop'],
  alt_molecular: ['molekul', 'trki delc', 'molecular', 'kinetic theory', 'delc sil'],
  alt_slip: ['deln zdrs', 'pogoj zdrs', 'dolzin zdrs', 'partial slip', 'slip length', 'navier slip'],
  alt_heat_analogy: ['prevajanj toplot', 'difuzij gibaln', 'fourier', 'heat conduction', 'momentum diffusion'],
  alt_ferraris: ['ferraris'],
  alt_three_phase: ['trifaz', 'tri faz', 'three-phase', 'three phase', '120 stopinj', '120 deg'],
  alt_split_phase: ['kondenzat', 'razcepljen', 'split-phase', 'split phase', 'capacitor'],
  alt_switched: ['bailey', 'baily', 'koracn', 'vrtec stikal', 'step-switched', 'rotating switch', 'switched reluctance']
};

const CSMATH_ANACHRONISM_TERMS = {
  euler1736: [
    { terms: ['računalnik', 'computer', 'algoritem na računalniku', 'python'], note: { sl: 'Elektronski računalniki nastanejo šele 200 let pozneje.', en: 'Electronic computers arrive 200 years later.' } },
    { terms: ['hierholzer'], note: { sl: 'Hierholzerjev postopek je objavljen šele leta 1873.', en: 'Hierholzer’s algorithm was published in 1873.' } }
  ],
  turing1936: [
    { terms: ['tranzistor', 'transistor', 'mikroprocesor', 'cpu', 'python', 'javascript', 'prevajalnik', 'compiler'], note: { sl: 'Elektronski računalniki in programski jeziki nastanejo šele v 1940-ih in 1950-ih.', en: 'Electronic computers and programming languages appear in the 1940s–1950s.' } }
  ],
  huffman1951: [
    { terms: ['zip', 'gzip', 'jpeg', 'mp3', 'png', 'aritmetično kodiranje', 'arithmetic coding', 'zstd'], note: { sl: 'Sodobni formati in aritmetično kodiranje pridejo desetletja pozneje.', en: 'Modern archive formats and arithmetic coding arrive decades later.' } }
  ],
  fortran1954: [
    { terms: ['bnf', 'yacc', 'llvm', 'gcc', 'python', 'rust', 'ssa'], note: { sl: 'BNF (1959), yacc (1970-a) in LLVM (2000-a) še ne obstajajo leta 1954.', en: 'BNF (1959), yacc (1970s) and LLVM (2000s) do not exist in 1954.' } }
  ],
  dijkstra1956: [
    { terms: ['gps', 'google maps', 'satelit', 'fibonaccijeva kopica', 'fibonacci heap', 'python', 'algol'], note: { sl: 'Satelitska navigacija, Fibonaccijeve kopice (1984) in ALGOL (1958) leta 1956 še ne obstajajo.', en: 'GPS, Fibonacci heaps (1984) and ALGOL (1958) do not exist in 1956.' } }
  ]
};

function normalizeAlt(a) {
  const keywords = Array.isArray(a.keywords) && a.keywords.length
    ? a.keywords
    : (ALT_KEYWORDS[a.id] || [a.id.replace(/^alt_/, '')]);
  const evaluation = a.evaluation || a.valid_because || a.text || { sl: '', en: '' };
  const seed_prompt = a.seed_prompt || {
    sl: `Kako bi idejo »${a.title?.sl || a.id}« preverili z najcenejšim merljivim preizkusom in kje bi se lahko zlomila?`,
    en: `How would you test “${a.title?.en || a.id}” with the cheapest falsifiable experiment and where could it break?`
  };
  return { ...a, label: a.title || a.label, core: evaluation, keywords, evaluation, seed_prompt };
}

function normalizeContrastingCases(cc) {
  if (!cc) return [];
  if (Array.isArray(cc)) {
    return cc.map((item, idx) => ({
      id: item.id || `cc${idx + 1}`,
      a: item.a || { sl: '', en: '' },
      b: item.b || { sl: '', en: '' },
      question: item.question || null
    }));
  }
  if (typeof cc === 'object' && (Array.isArray(cc.sl) || Array.isArray(cc.en))) {
    const slArr = Array.isArray(cc.sl) ? cc.sl : [];
    const enArr = Array.isArray(cc.en) ? cc.en : [];
    return [{
      id: 'cc1',
      a: { sl: slArr[0] || '', en: enArr[0] || '' },
      b: { sl: slArr[1] || '', en: enArr[1] || '' },
      question: null
    }];
  }
  return [];
}

function normalizeReveal(s) {
  const raw = s.reveal;
  const alts = (s.alternatives_ok || []).map(normalizeAlt);
  if (raw && typeof raw === 'object' && ('summary' in raw || 'historical' in raw || 'solution' in raw)) {
    return {
      ...raw,
      title: raw.title || s.title,
      summary: raw.summary || raw.historical || raw.solution || { sl: '', en: '' },
      why_it_worked: raw.why_it_worked || null,
      sources: raw.sources || s.sources || [],
      alternatives: raw.alternatives || alts,
      img_reveal: raw.img_reveal || s.img_reveal || null,
      img_reveal_caption: raw.img_reveal_caption || s.img_reveal_caption || null
    };
  }
  return {
    title: s.title,
    summary: raw || { sl: '', en: '' },
    why_it_worked: null,
    sources: s.sources || [],
    alternatives: alts,
    img_reveal: s.img_reveal || null,
    img_reveal_caption: s.img_reveal_caption || null
  };
}

function normalizeTransfer(t) {
  if (!t || typeof t !== 'object') return null;
  const options = Array.isArray(t.options) ? t.options.map((o) => ({
    ...o,
    explanation: o.explanation || o.feedback || o.explain || { sl: '', en: '' }
  })) : [];
  return {
    ...t,
    question: t.question || t.stem || t.prompt || { sl: '', en: '' },
    options
  };
}

function normalizeR4Baseline(r4) {
  if (!r4) return { sl: '', en: '' };
  if (typeof r4 === 'string') return { sl: r4, en: r4 };
  if ('sl' in r4 || 'en' in r4) return r4;
  const slParts = [r4.answer?.sl, r4.gap?.sl].filter(Boolean);
  const enParts = [r4.answer?.en, r4.gap?.en].filter(Boolean);
  return {
    sl: slParts.join(' — '),
    en: enParts.join(' — ')
  };
}

function normalizeAnachronisms(s) {
  if (Array.isArray(s.anachronisms)) return s.anachronisms;
  return CSMATH_ANACHRONISM_TERMS[s.id] || [];
}

function normalizeLevels(s) {
  const out = {};
  for (const lv of ['os', 'ss', 'uni']) {
    const src = s.levels?.[lv] || {};
    out[lv] = {
      ...src,
      scene: src.scene || s.scene || src.prompt || { sl: '', en: '' },
      question: src.question || src.prompt || { sl: '', en: '' },
      math_note: src.math_note || null
    };
  }
  return out;
}

function normalizeScenario(s) {
  const levels = normalizeLevels(s);
  const byLevel = (field) => ({
    os: levels.os?.[field] || { sl: '', en: '' },
    ss: levels.ss?.[field] || { sl: '', en: '' },
    uni: levels.uni?.[field] || { sl: '', en: '' }
  });
  const alternatives_ok = (s.alternatives_ok || []).map(normalizeAlt);
  return {
    ...s,
    levels,
    setting: byLevel('scene'),
    opening_question: byLevel('question'),
    inventory: s.era_inventory,
    contrast: normalizeContrastingCases(s.contrasting_cases),
    transfer: normalizeTransfer(s.transfer_check),
    reveal: normalizeReveal(s),
    r4_baseline: normalizeR4Baseline(s.r4_baseline),
    anachronisms: normalizeAnachronisms(s),
    figure: s.img ? { src: s.img, caption: s.img_caption, alt: s.title } : null,
    alternatives_ok
  };
}

export const ALL_SCENARIOS = [
  ...PHYSICS_SCENARIOS.map(normalizeScenario),
  ...CSMATH_SCENARIOS.map(normalizeScenario)
];

export const DOMAIN_LABELS = {
  all: { sl: 'Vse domene', en: 'All domains' },
  physics: { sl: 'Fizika & Inženirstvo', en: 'Physics & Engineering' },
  computers: { sl: 'Računalniki', en: 'Computers' },
  languages: { sl: 'Programski jeziki', en: 'Programming Languages' },
  math: { sl: 'Matematika', en: 'Mathematics' },
  algorithms: { sl: 'Algoritmi', en: 'Algorithms' }
};

export const LEVEL_LABELS = {
  os: { sl: 'OŠ (6.–9. r. · 10–14 let)', en: 'Middle School (ages 10–14)' },
  ss: { sl: 'SŠ / Gimnazija (15–18 let)', en: 'High School (ages 15–18)' },
  uni: { sl: 'Fakulteta / Raziskovalec (18+)', en: 'University / Researcher (18+)' }
};

export function getScenarioById(id) {
  return ALL_SCENARIOS.find(s => s.id === id) || null;
}
