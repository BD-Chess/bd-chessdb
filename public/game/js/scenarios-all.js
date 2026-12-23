import { PHYSICS_SCENARIOS } from './scenarios-physics.js';
import { CSMATH_SCENARIOS } from './scenarios-csmath.js';

const ALT_KEYWORDS = {
  alt_ailerons: ['krilc', 'zakrilc', 'aileron', 'flap', 'teca', 'hinged'],
  alt_liftbelt: ['gosenic', 'trak', 'lopatic', 'lift-belt', 'liftbelt', 'caterpillar', 'belt', 'slat', 'linearn'],
  alt_canard_tail: ['rep', 'kanard', 'canard', 'krmil', 'stabilizator', 'tail', 'elevator'],
  alt_moving_coil: ['tuljav', 'premik', 'coil', 'move', 'gibajoc'],
  alt_variable_current: ['sprememb', 'stikal', 'vklop', 'izklop', 'pulz', 'varying', 'switch', 'pulse', 'reostat'],
  alt_rotating_wire_loop: ['zank', 'vrtenj', 'okvir', 'rotating', 'loop', 'frame', 'dynamo'],
  alt_molecular: ['molekul', 'delc', 'atom', 'trki', 'particle', 'molecular', 'kinetic'],
  alt_slip: ['zdrs', 'slip', 'delni oprijem', 'partial slip', 'mikro'],
  alt_heat_analogy: ['toplot', 'difuzij', 'fourier', 'heat', 'diffusion', 'prevajanj'],
  alt_ferraris: ['ferraris', 'dve tuljav', 'two coil', '90 stopinj', '90 deg'],
  alt_three_phase: ['trifaz', 'tri faz', 'three-phase', 'three phase', '120'],
  alt_split_phase: ['kondenzat', 'cep', 'split-phase', 'capacitor', 'zamik'],
  alt_switched: ['stikal', 'rele', 'preklop', 'switched', 'reluctance', 'zaporedn']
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

function normalizeScenario(s) {
  const byLevel = field => ({
    os: s.levels?.os?.[field] || { sl: '', en: '' },
    ss: s.levels?.ss?.[field] || { sl: '', en: '' },
    uni: s.levels?.uni?.[field] || { sl: '', en: '' }
  });
  return {
    ...s,
    setting: byLevel('scene'),
    opening_question: byLevel('question'),
    inventory: s.era_inventory,
    contrast: s.contrasting_cases,
    transfer: s.transfer_check,
    figure: s.img ? { src: s.img, caption: s.img_caption, alt: s.title } : null,
    alternatives_ok: (s.alternatives_ok || []).map(normalizeAlt)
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
  return ALL_SCENARIOS.find(s => s.id === id) || ALL_SCENARIOS[0];
}
