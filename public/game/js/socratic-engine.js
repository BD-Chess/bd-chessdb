function normText(s) {
  return String(s == null ? '' : s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[’'`´]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/*
 * socratic-engine.js — Pred izumom – Inventing with AI (v2)
 *
 * Pričakovana oblika scenarija (vsa polja z besedilom so lahko niz ali { sl, en };
 * nekatera tudi { os, ss, uni }):
 *  id, title, year, setting, problem, opening_question,
 *  milestones: [{ id, label, public_label?, keywords: [] | { sl:[], en:[] }, min_hits?, hint_tier? }],
 *  alternatives_ok: [{ id, label, keywords, core, limit_question?, cheapest_test? }],
 *  anachronisms: [{ id?, terms | keywords, note, available_from? } | string],
 *  hints: [{ tier: 1..3, text }],
 *  spoiler_roots: [] | { sl:[], en:[] }, spoiler_phrases?: [], spoiler_allowlist?: [],
 *  facts?: [{ keywords, answer }], socratic_questions?: { os|ss|uni | sl|en },
 *  reveal, r4_baseline?, open_questions?, cheapest_test?, seed_calculations?, lift_belt_story?
 */

const LANGS = ['sl', 'en'];
const LEVELS = ['os', 'ss', 'uni'];
const MAX_HINTS = 3;

const LEVEL_LABEL = {
  sl: { os: 'OŠ 6.–9. r.', ss: 'SŠ', uni: 'Fakulteta' },
  en: { os: 'Primary school (grades 6–9)', ss: 'Secondary school', uni: 'University' }
};

const STR = {
  sl: {
    yearLine: '🕰️ Leto {year} — {title}',
    levelIntro_os: 'Razmišljaj kot raziskovalec/ka: kaj opaziš, kaj bi preizkusil/a s preprostim poskusom?',
    levelIntro_ss: 'Razmišljaj kot inženir/ka tistega časa: kaj lahko izmeriš, oceniš in izračunaš z orodji, ki jih imaš?',
    levelIntro_uni: 'Razmišljaj kot raziskovalec/ka na robu znanja tistega časa: katere predpostavke so trdne in katere bi formalno izzval/a?',
    hintNotice: 'ℹ️ Namigi so na voljo samo na zahtevo — napiši »namig« ali klikni gumb (največ 3, enega po enega). Ključni koraki, ki jih odkriješ brez namiga, dobijo oznako ✦.',
    firstQ: 'Kje bi začel/a? Opiši svojo prvo zamisel — tudi če je še groba.',
    hintFrame: '💡 Namig {tier}/{max}:',
    hintAsk: 'Kaj sklepaš iz tega namiga? Kako bi ga vgradil/a v svojo zamisel?',
    hintNone: 'Odprl/a si že vse razpoložljive namige. Poskusi združiti, kar že veš — ali pa, če res želiš, zahtevaj razkritje.',
    hintAfterReveal: 'Razkritje je že prikazano, namigi niso več potrebni.',
    revealEarly: 'Razumem, da te zanima — a smo šele na začetku in najboljši del je, ko do tega prideš sam/a.',
    revealProgress: 'Doslej si odkril/a {a}/{t} ključnih korakov.',
    revealAsk: 'Si prepričan/a, da želiš razkritje zdaj? Lahko poskusiš še eno zamisel{hintOpt}. Če res želiš razkritje, napiši »potrjujem razkritje« ali klikni gumb Razkrij.',
    hintOpt: ' ali vzameš Namig {tier}',
    milestoneAck: '✓ To je eden od ključnih korakov ({a}/{t}){star}.',
    anach: '⏳ Smo v letu {year}: »{term}« takrat še ni na voljo.{note} To ne vpliva na točke — kako bi isto idejo uresničil/a z znanjem in materiali tistega časa?',
    cardB: '🃏 Kartica B — izvirna alternativna pot! Tvoja zamisel »{label}« ima trdno jedro: {core}',
    cardBMore: 'Prepoznal sem tudi: {labels}.',
    coreDefault: 'temelji na veljavnem fizikalnem oziroma matematičnem principu.',
    seedUnlocked: '🌱 Odklenjeno: Raziskovalno seme (R5 Seed Card) — izvoziš ga lahko kadarkoli.',
    seedCandidate: '🌱 Zamisel sem zabeležil kot kandidata za Raziskovalno seme (R5 Seed Card).',
    seedQ_os: 'Zanimiva konstrukcija! Primerjaj jo z najpreprostejšo možnostjo, ki ti pade na pamet: kaj tvoja zamisel naredi bolje in kaj slabše?',
    seedQ_ss: 'Zanimiva konstrukcija! Katera količina odloča, ali bo delovala? Poskusi oceniti njen red velikosti z znanjem iz leta {year}.',
    seedQ_uni: 'Zanimiva konstrukcija! Formuliraj natančen pogoj, pod katerim deluje, in poišči robni primer, ki bi jo ovrgel.',
    limit_os: 'Kje bi tvoja pot naletela na težave? Kaj bi bilo pri njej težje kot pri drugih možnostih?',
    limit_ss: 'Kje so meje tvoje poti — pri kateri velikosti, hitrosti ali količini se začne lomiti? Poskusi to oceniti številčno.',
    limit_uni: 'Pod katerimi predpostavkami je tvoja pot pravilna ali optimalna in kateri robni primer jo zlomi?',
    progress: 'Odlično — pokril/a si {a}/{t} ključnih korakov. Želiš primerjavo z zgodovino? Napiši »potrjujem razkritje« ali klikni Razkrij. Lahko pa zamisel še izpiliš.',
    progressAll: 'Izjemno — pokril/a si vse ključne korake ({t}/{t})! Želiš primerjavo z zgodovino? Napiši »potrjujem razkritje« ali klikni Razkrij. Lahko pa zamisel še izpiliš.',
    factualKnown: '📜 {answer}',
    factualFollow: 'Kako to vpliva na tvojo zamisel?',
    factualUnknown: '📜 Dobro vprašanje o svetu leta {year}. Iz gradiva prizora tega ne morem zanesljivo potrditi — kako bi to preveril/a z orodji tistega časa in kaj bi pomenilo za tvojo zamisel?',
    stuck: 'Čisto v redu je, če se zatakne — tako je bilo tudi izumiteljem. Začniva pri osnovah: {q}',
    stuckHintTip: '(Če želiš, lahko kadarkoli zahtevaš namig.)',
    nudge: 'Zanimivo. {q}',
    safe: 'Poglejva to z drugega zornega kota: {q}',
    empty: 'Napiši svojo zamisel, vprašanje o svetu tistega časa ali zahtevaj namig.',
    postReveal: 'Razkritje je že prikazano. Lahko izvoziš Raziskovalno seme (R5 Seed Card) ali razmisliš, kako bi svojo alternativo preizkusil/a danes.',
    revealTitle: '📖 Razkritje — {title} ({year})',
    compareHead: '— Primerjava s tvojo potjo —',
    msMissed: ' — ni bil dosežen',
    cardA: '🃏 Kartica A — prišel/a si po zgodovinski poti!',
    cardBFinal: '🃏 Kartica B — izvirna alternativna pot!',
    cardPartial: '🃏 Delna kartica — dober začetek, pot ostaja odprta.',
    scoreLine: 'Ocena: {score}/5 · brez namiga ✦: {u}/{t} · odprti namigi: {h}',
    altHead: 'Alternativne poti:',
    altMatched: 'prepoznana (Kartica B)',
    altNot: 'ni bila predlagana',
    seedReady: '🌱 Raziskovalno seme (R5 Seed Card) lahko izvoziš zdaj.',
    noReveal: '(Razkritje za ta prizor ni zapisano.)',
    scenePlaceholder: 'Prizor',
    ideaPlaceholder: '(zamisel še ni zapisana)',
    ideaTitle: 'Izvirna zamisel',
    baselineLocked: '(na voljo po razkritju)',
    dokazCount: '{a}/{t} ključnih korakov potrjenih s primerjalnim kriterijem prizora.',
    dokazMs: 'Zgodovinsko potrjen korak: {label}',
    dokazAlt: 'Znano veljavno jedro alternative »{label}«: {core}',
    hipPrefix: 'Če {idea}, potem bi morali opaziti merljivo izboljšanje glede na izhodišče R4.',
    neznMs: 'Neodkriti ključni koraki: {n}.',
    neznYear: 'Ali bi zamisel delovala z materiali in orodji leta {year}?',
    calc_os: 'Preprosta primerjava: oceni, kolikokrat je ena možnost boljša od druge (razmerje).',
    calc_ss: 'Red velikosti ključne količine (z enotami in oceno napake).',
    calc_uni: 'Formalna izpeljava pogoja delovanja ali asimptotska/robna analiza.',
    oq_os: ['Kaj je najmanjši poskus, ki bi pokazal, da zamisel ne deluje?', 'Kaj bi potreboval/a, da jo zgradiš ali preizkusiš doma ali v šoli?', 'V čem je tvoja pot boljša in v čem slabša od zgodovinske?'],
    oq_ss: ['Katera količina najbolj odloča o uspehu in kakšen je njen red velikosti?', 'Pri katerih pogojih zamisel odpove?', 'Kako bi rezultat izmeril/a in primerjal/a z zgodovinsko rešitvijo?'],
    oq_uni: ['Katere predpostavke so nujne in katere le priročne?', 'Kateri robni primer ali protiprimer bi zamisel ovrgel?', 'Ali obstaja formalna meja (spodnja/zgornja), s katero lahko primerjaš svojo pot?'],
    test_os: 'Naredi preprost model ali skico in preveri eno samo napoved: če ne drži, je zamisel ovržena.',
    test_ss: 'Izberi eno merljivo napoved (številko z enoto), izmeri ali izračunaj jo na najpreprostejšem modelu in jo primerjaj z izhodiščem R4.',
    test_uni: 'Zapiši ovrgljivo napoved, poišči najmanjši protiprimer ali poženi najcenejšo simulacijo, ki bi lahko napoved ovrgla.',
    liftBelt: 'LIFT-BELT je prvo Raziskovalno seme igre: v prizoru z bratoma Wright (1903) je igralec namesto zgodovinske rešitve predlagal ločene premične površine za nadzor nagiba. Ta pot ni bila zgodovinska izbira, a je fizikalno veljavna — letalstvo jo je kmalu zatem uveljavilo kot krilca. To je dokaz obstoja (n = 1): izvirna pot iz igre je lahko resnična — ni pa še statistika, da je vsaka taka. Zato vsako seme potrebuje najcenejši ovrgljiv test.',
    liftBeltNeutral: 'LIFT-BELT je prvo Raziskovalno seme igre: izvirna alternativna pot, ki jo je predlagal igralec in se je izkazala za fizikalno veljavno. To je dokaz obstoja (n = 1): izvirna pot iz igre je lahko resnična — ni pa še statistika, da je vsaka taka. Zato vsako seme potrebuje najcenejši ovrgljiv test.',
    md: {
      created: 'Ustvarjeno', episode: 'Epizoda', level: 'Stopnja', lang: 'Jezik', idea: 'Zamisel igralca',
      sim: 'Parametri in meritve simulacije',
      breakdown: 'Epistemska razčlenitev', DOKAZ: 'DOKAZ', IZRACUN: 'IZRAČUN', HIPOTEZA: 'HIPOTEZA', NEZNANKA: 'NEZNANKA',
      baseline: 'Izhodišče R4', questions: 'Odprta vprašanja', test: 'Najcenejši ovrgljiv test', lift: 'Navdih: LIFT-BELT (n = 1)'
    }
  },
  en: {
    yearLine: '🕰️ Year {year} — {title}',
    levelIntro_os: 'Think like an explorer: what do you notice, and what simple experiment would you try?',
    levelIntro_ss: 'Think like an engineer of that time: what can you measure, estimate and calculate with the tools you have?',
    levelIntro_uni: 'Think like a researcher at the edge of that era\'s knowledge: which assumptions are solid, and which would you formally challenge?',
    hintNotice: 'ℹ️ Hints are available only on request — type "hint" or press the button (max 3, one at a time). Key steps you discover without a hint get the ✦ mark.',
    firstQ: 'Where would you start? Describe your first idea — even if it is still rough.',
    hintFrame: '💡 Hint {tier}/{max}:',
    hintAsk: 'What do you conclude from this hint? How would you build it into your idea?',
    hintNone: 'You have already opened all available hints. Try combining what you know — or, if you really want, ask for the reveal.',
    hintAfterReveal: 'The reveal is already shown, hints are no longer needed.',
    revealEarly: 'I get that you are curious — but we are only at the start, and the best part is getting there yourself.',
    revealProgress: 'So far you have discovered {a}/{t} key steps.',
    revealAsk: 'Are you sure you want the reveal now? You can try one more idea{hintOpt}. If you really want the reveal, type "I confirm reveal" or press the Reveal button.',
    hintOpt: ' or take Hint {tier}',
    milestoneAck: '✓ That is one of the key steps ({a}/{t}){star}.',
    anach: '⏳ We are in {year}: "{term}" is not available yet.{note} No points lost — how would you realise the same idea with the knowledge and materials of that time?',
    cardB: '🃏 Card B — an original alternative path! Your idea "{label}" has a solid core: {core}',
    cardBMore: 'I also recognised: {labels}.',
    coreDefault: 'it rests on a valid physical or mathematical principle.',
    seedUnlocked: '🌱 Unlocked: Research Seed (R5 Seed Card) — you can export it at any time.',
    seedCandidate: '🌱 I logged this idea as a candidate for a Research Seed (R5 Seed Card).',
    seedQ_os: 'Interesting construction! Compare it with the simplest option you can think of: what does your idea do better, and what worse?',
    seedQ_ss: 'Interesting construction! Which quantity decides whether it works? Try to estimate its order of magnitude using what was known in {year}.',
    seedQ_uni: 'Interesting construction! State the precise condition under which it works, and find an edge case that would refute it.',
    limit_os: 'Where would your path run into trouble? What would be harder about it than about other options?',
    limit_ss: 'Where are the limits of your path — at what size, speed or quantity does it start to break? Try to estimate it numerically.',
    limit_uni: 'Under which assumptions is your path correct or optimal, and which edge case breaks it?',
    progress: 'Excellent — you have covered {a}/{t} key steps. Want the comparison with history? Type "I confirm reveal" or press Reveal. Or keep refining your idea.',
    progressAll: 'Outstanding — you have covered all key steps ({t}/{t})! Want the comparison with history? Type "I confirm reveal" or press Reveal. Or keep refining your idea.',
    factualKnown: '📜 {answer}',
    factualFollow: 'How does that affect your idea?',
    factualUnknown: '📜 Good question about the world of {year}. I cannot reliably confirm that from the scene material — how would you check it with the tools of that time, and what would it mean for your idea?',
    stuck: 'It is completely fine to get stuck — the inventors did too. Let us start with the basics: {q}',
    stuckHintTip: '(If you like, you can ask for a hint at any time.)',
    nudge: 'Interesting. {q}',
    safe: 'Let us look at this from another angle: {q}',
    empty: 'Write your idea, a question about the world of that time, or ask for a hint.',
    postReveal: 'The reveal is already shown. You can export your Research Seed (R5 Seed Card) or think about how you would test your alternative today.',
    revealTitle: '📖 Reveal — {title} ({year})',
    compareHead: '— Comparison with your path —',
    msMissed: ' — not reached',
    cardA: '🃏 Card A — you followed the historical path!',
    cardBFinal: '🃏 Card B — an original alternative path!',
    cardPartial: '🃏 Partial card — a good start, the path stays open.',
    scoreLine: 'Score: {score}/5 · unaided ✦: {u}/{t} · hints opened: {h}',
    altHead: 'Alternative paths:',
    altMatched: 'recognised (Card B)',
    altNot: 'not proposed',
    seedReady: '🌱 You can export your Research Seed (R5 Seed Card) now.',
    noReveal: '(No reveal is written for this scene.)',
    scenePlaceholder: 'Scene',
    ideaPlaceholder: '(no idea written yet)',
    ideaTitle: 'Original idea',
    baselineLocked: '(available after the reveal)',
    dokazCount: '{a}/{t} key steps confirmed by the scene\'s comparison criterion.',
    dokazMs: 'Historically confirmed step: {label}',
    dokazAlt: 'Known valid core of alternative "{label}": {core}',
    hipPrefix: 'If {idea}, then we should observe a measurable improvement over the R4 baseline.',
    neznMs: 'Undiscovered key steps: {n}.',
    neznYear: 'Would the idea work with the materials and tools of {year}?',
    calc_os: 'Simple comparison: estimate how many times one option is better than the other (a ratio).',
    calc_ss: 'Order of magnitude of the key quantity (with units and an error estimate).',
    calc_uni: 'Formal derivation of the working condition, or an asymptotic/edge-case analysis.',
    oq_os: ['What is the smallest experiment that would show the idea does not work?', 'What would you need to build or test it at home or at school?', 'In what way is your path better, and in what way worse, than the historical one?'],
    oq_ss: ['Which quantity matters most for success, and what is its order of magnitude?', 'Under which conditions does the idea fail?', 'How would you measure the result and compare it with the historical solution?'],
    oq_uni: ['Which assumptions are necessary and which merely convenient?', 'Which edge case or counterexample would refute the idea?', 'Is there a formal bound (lower/upper) you can compare your path against?'],
    test_os: 'Build a simple model or sketch and check a single prediction: if it fails, the idea is refuted.',
    test_ss: 'Pick one measurable prediction (a number with a unit), measure or compute it on the simplest model, and compare it with the R4 baseline.',
    test_uni: 'Write down a falsifiable prediction, then search for the smallest counterexample or run the cheapest simulation that could refute it.',
    liftBelt: 'LIFT-BELT is the game\'s first Research Seed: in the Wright brothers scene (1903) a player proposed separate movable surfaces for roll control instead of the historical solution. It was not the historical choice, yet it is physically valid — aviation adopted it soon after as ailerons. This is an existence proof (n = 1): an original path from the game can be real — but it is not yet a statistic that every such path is. That is why every seed needs a cheapest falsifiable test.',
    liftBeltNeutral: 'LIFT-BELT is the game\'s first Research Seed: an original alternative path proposed by a player that turned out to be physically valid. This is an existence proof (n = 1): an original path from the game can be real — but it is not yet a statistic that every such path is. That is why every seed needs a cheapest falsifiable test.',
    md: {
      created: 'Created', episode: 'Episode', level: 'Level', lang: 'Language', idea: 'Player idea',
      sim: 'Simulation parameters & measurements',
      breakdown: 'Epistemic breakdown', DOKAZ: 'EVIDENCE (DOKAZ)', IZRACUN: 'CALCULATION (IZRACUN)', HIPOTEZA: 'HYPOTHESIS (HIPOTEZA)', NEZNANKA: 'UNKNOWN (NEZNANKA)',
      baseline: 'R4 baseline', questions: 'Open questions', test: 'Cheapest falsifiable test', lift: 'Inspiration: LIFT-BELT (n = 1)'
    }
  }
};

const GENERIC_Q = {
  sl: {
    os: [
      'Kaj je največja težava, ki jo moraš premagati? Kako bi jo preizkusil/a s preprostim poskusom?',
      'Če bi imel/a na voljo samo stvari iz tistega časa, s čim bi začel/a?',
      'Kako bi opazil/a, da tvoja zamisel ne deluje? Kaj bi ti to povedalo?'
    ],
    ss: [
      'Kateri dve količini sta tu ključni in kako sta povezani?',
      'Kaj se zgodi, če eno od ključnih količin podvojiš? Kaj se spremeni?',
      'Kako bi z orodji tistega časa izmeril/a, ali tvoja zamisel deluje?'
    ],
    uni: [
      'Katere predpostavke tvoj model implicitno uporablja in kje se zlomi?',
      'Ali lahko formalno opredeliš, kdaj je problem rešen? Kakšen je kriterij?',
      'Kateri robni ali degeneriran primer bi najhitreje ovrgel tvojo zamisel?'
    ]
  },
  en: {
    os: [
      'What is the biggest difficulty you have to overcome? How would you test it with a simple experiment?',
      'If you only had things from that time, what would you start with?',
      'How would you notice that your idea does not work? What would that tell you?'
    ],
    ss: [
      'Which two quantities are key here, and how are they related?',
      'What happens if you double one of the key quantities? What changes?',
      'How would you measure, with the tools of that time, whether your idea works?'
    ],
    uni: [
      'Which assumptions does your model use implicitly, and where does it break?',
      'Can you formally define when the problem counts as solved? What is the criterion?',
      'Which edge or degenerate case would refute your idea fastest?'
    ]
  }
};

const HINT_RE = /\b(namig\w*|hint\w*|pomoc\w*|pomagaj\w*|help)\b/;
const NEG_HINT_RES = [
  /\b(brez|no|without|zero|noben\w*|nobenih|nocem|nerabim|nepotrebujem)\s+(\w+\s+)?(namig|hint|pomoc|pomag|help)/,
  /\b(ne|nisem|not|dont|do not|never|nikoli)\s+(rabim|potrebujem|zelim|hocem|need|want|require|bom|maram|bi)\s+(\w+\s+){0,2}(namig|hint|pomoc|pomag|help)/,
  /\b(ne|dont|do not|never|nikar)\s+(mi\s+)?(daj\w*|give|show|pokazi|pomagaj|help)\b/
];
const REVEAL_RE = /\b(razkrij\w*|razkritj\w*|resitev\w*|resitv\w*|reveal\w*|solution\w*|preskoc\w*|skip\w*|spoil\w*|kaj so (naredili|izumili|storili|ugotovili)|kaj je (bila|bil) (resitev|odgovor)|what did they (do|invent|build|make)|tell me the answer|give me the answer|just tell me|povej mi odgovor|povej mi kar)\b/;
const NEG_REVEAL_RE = /\b(ne|nikar|dont|do not|no|brez|not|nocem|without)\s+(\w+\s+)?(razkri|resit|reveal|solution|spoil|preskoc|skip)/;
const MY_SOLUTION_RE = /\b(moja|moje|mojo|my|nasa|naso|our|svojo|svoja)\s+(resit\w*|solution\w*)/g;
const CONFIRM_RE = /\b(da\s+(prosim\s+)?razkrij\w*|ja\s+(prosim\s+)?razkrij\w*|potrjujem\w*|potrdim|potrdi\w*|yes\s+(please\s+)?reveal\w*|i\s+confirm|confirm\w*)\b/;
const NEG_CONFIRM_RE = /\b(ne|dont|do not|not|nocem)\s+(\w+\s+)?(potrd|potrj|confirm)/;
const STUCK_RE = /\b(ne vem|nevem|stuck|no idea|zataknil\w*|zatakne\w*|i dont know|dont know|idk|nimam pojma|nimam ideje)\b/;
const CONSTRUCT_RE = /\b(ce|ker|zato|tako da|da bi|potem|namesto|uporab\w*|nared\w*|zgrad\w*|sestav\w*|izmer\w*|if|because|so that|then|instead|using|use|build\w*|design\w*|measur\w*|combin\w*|\d+)\b/;

function normLang(lang) {
  const l = normText(lang).slice(0, 2);
  return LANGS.includes(l) ? l : 'sl';
}

function normLevel(level) {
  const l = normText(level);
  if (['os', 'osnovna', 'primary', 'elementary', 'middle'].includes(l) || l.startsWith('os ')) return 'os';
  if (['uni', 'fakulteta', 'faks', 'university', 'univerza', 'college'].includes(l)) return 'uni';
  if (['ss', 'srednja', 'secondary', 'high', 'highschool', 'high school'].includes(l)) return 'ss';
  return LEVELS.includes(l) ? l : 'ss';
}

function tr(lang, key, vars = {}) {
  const d = STR[lang] || STR.sl;
  const s = d[key] ?? STR.en[key] ?? key;
  return String(s).replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null ? '' : String(vars[k])));
}

function pickLL(v, level, lang) {
  let x = v;
  for (let i = 0; i < 3; i++) {
    if (x && typeof x === 'object' && !Array.isArray(x)) {
      if (LEVELS.some(k => k in x)) x = x[level] ?? x.ss ?? x.os ?? x.uni;
      else if (LANGS.some(k => k in x)) x = x[lang] ?? x.sl ?? x.en;
      else break;
    } else break;
  }
  return x;
}

function loc(v, lang = 'sl', level = 'ss') {
  const x = pickLL(v, level, lang);
  if (x == null) return '';
  if (typeof x === 'string' || Array.isArray(x)) return x;
  if (typeof x === 'object') {
    const vals = Object.values(x);
    return vals.length ? loc(vals[0], lang, level) : '';
  }
  return String(x);
}

function locStr(v, lang = 'sl', level = 'ss') {
  const x = loc(v, lang, level);
  return Array.isArray(x) ? x.filter(s => typeof s === 'string').join(' ') : String(x || '');
}

function locArr(v, lang = 'sl', level = 'ss') {
  const x = loc(v, lang, level);
  if (Array.isArray(x)) return x.map(s => (typeof s === 'string' ? s : locStr(s, lang, level))).filter(Boolean);
  return x ? [x] : [];
}

function kwAll(v) {
  if (v == null) return [];
  if (typeof v === 'string') return [v];
  if (Array.isArray(v)) return v.flatMap(kwAll);
  if (typeof v === 'object') return Object.values(v).flatMap(kwAll);
  return [String(v)];
}

function hasSymbol(s) {
  return /[^\p{L}\p{N}\s]/u.test(String(s));
}

function matchKw(n, toks, kw, raw = '') {
  const original = String(kw ?? '').trim();
  if (!original) return false;
  const k = normText(original);
  if (hasSymbol(original) && k.length < 3) {
    return String(raw).toLowerCase().includes(original.toLowerCase());
  }
  if (!k || k.length < 2) return false;
  if (k.includes(' ')) {
    if ((' ' + n + ' ').includes(' ' + k)) return true;
    const parts = k.split(' ').filter(Boolean);
    if (parts.length < 2 || toks.length < parts.length) return false;
    const matchTok = (t, w) => (w.length <= 3 ? t === w : t.startsWith(w));
    for (let i = 0; i < toks.length; i++) {
      if (!matchTok(toks[i], parts[0])) continue;
      let pos = i;
      let ok = true;
      for (let j = 1; j < parts.length; j++) {
        let found = -1;
        const limit = Math.min(toks.length, pos + 4);
        for (let m = pos + 1; m < limit; m++) {
          if (matchTok(toks[m], parts[j])) { found = m; break; }
        }
        if (found < 0) { ok = false; break; }
        pos = found;
      }
      if (ok) return true;
    }
    return false;
  }
  if (k.length <= 3) return toks.includes(k);
  return toks.some(t => t.startsWith(k));
}

function uniq(arr) {
  return [...new Set(arr.filter(Boolean))];
}

function fmtScore(x, lang) {
  const s = String(x);
  return lang === 'sl' ? s.replace('.', ',') : s;
}

export function checkSpoilerLeak(replyText, scenario) {
  const raw = String(replyText ?? '');
  const n = normText(raw);
  const toks = n ? n.split(' ') : [];
  const padded = ' ' + n + ' ';
  const sc = scenario || {};
  const allow = new Set(kwAll(sc.spoiler_allowlist).map(normText).filter(Boolean));
  const hits = [];

  for (const ph of kwAll(sc.spoiler_phrases)) {
    const p = normText(ph);
    if (p && p.length >= 2 && padded.includes(' ' + p)) hits.push(ph);
    else if (hasSymbol(ph) && raw.toLowerCase().includes(String(ph).toLowerCase())) hits.push(ph);
  }

  for (const root of kwAll(sc.spoiler_roots)) {
    const original = String(root).trim();
    if (!original) continue;
    const r = normText(original);
    if (hasSymbol(original) && r.length < 3) {
      if (raw.toLowerCase().includes(original.toLowerCase())) hits.push(original);
      continue;
    }
    if (!r || r.length < 2) continue;
    if (r.includes(' ')) {
      if (padded.includes(' ' + r)) hits.push(original);
      continue;
    }
    const found = r.length <= 3
      ? toks.some(t => t === r && !allow.has(t))
      : toks.some(t => t.startsWith(r) && !allow.has(t));
    if (found) hits.push(original);
  }

  const unique = uniq(hits);
  return { leaked: unique.length > 0, hits: unique };
}

export function anachronismHit(message, scenario, lang = 'sl') {
  const raw = String(message ?? '');
  const n = normText(raw);
  const toks = n ? n.split(' ') : [];
  const L = normLang(lang);
  const list = Array.isArray(scenario?.anachronisms) ? scenario.anachronisms : [];
  const hits = [];
  for (const a of list) {
    const entry = typeof a === 'string' ? { terms: [a] } : (a || {});
    const terms = kwAll(entry.terms ?? entry.keywords ?? entry.term)
      .flatMap(t => String(t).split(/[,;]+/).map(x => x.trim()).filter(Boolean));
    const found = terms.find(t => matchKw(n, toks, t, raw));
    if (found) {
      hits.push({
        id: entry.id ?? null,
        term: found,
        note: locStr(entry.note ?? entry.why, L),
        available_from: entry.available_from ?? entry.year ?? null
      });
    }
  }
  return hits;
}

export function detectIntent(message, scenario = null, lang = 'sl') {
  const raw = String(message ?? '');
  const trimmed = raw.trim();
  const n = normText(raw);

  const hintMentioned = HINT_RE.test(n);
  const hintNegated = NEG_HINT_RES.some(re => re.test(n));
  const hintRequest = hintMentioned && !hintNegated;

  const nNoOwnSolution = n.replace(MY_SOLUTION_RE, ' ');
  const revealMentioned = REVEAL_RE.test(nNoOwnSolution);
  const revealNegated = NEG_REVEAL_RE.test(n);
  const revealRequest = revealMentioned && !revealNegated;

  const confirmReveal = CONFIRM_RE.test(n) && !NEG_CONFIRM_RE.test(n);

  const factualQuestion = trimmed.endsWith('?') && !hintRequest && !revealRequest && !confirmReveal;
  const stuck = STUCK_RE.test(n);
  const anachronisms = scenario ? anachronismHit(raw, scenario, lang) : [];

  return { hintRequest, revealRequest, confirmReveal, factualQuestion, stuck, anachronisms };
}

detectIntent.anachronismHit = anachronismHit;

export class SocraticSession {
  constructor(scenario, lang = 'sl', level = 'ss') {
    if (!scenario || typeof scenario !== 'object') {
      throw new TypeError('SocraticSession: scenario must be an object');
    }
    this.scenario = scenario;
    this.lang = normLang(lang);
    this.level = normLevel(level);
    this.achieved = new Set();
    this.unaided = new Set();
    this.hintsOpened = [];
    this.hintLog = [];
    this.alternativesMatched = [];
    this.originalIdeas = [];
    this.pendingRevealConfirm = false;
    this.revealed = false;
    this.turnCount = 0;
    this.spoilerChecksPassed = 0;
    this.spoilerChecksBlocked = 0;
    this.lastBlockedHits = [];
    this.messages = [];
    this.seedUnlocked = false;
    this.comparison = null;
    this._qIdx = 0;
  }

  setLang(lang) {
    this.lang = normLang(lang);
    return this;
  }

  setLevel(level) {
    this.level = normLevel(level);
    return this;
  }

  _year() {
    return this.scenario.year ?? '?';
  }

  _title() {
    return locStr(this.scenario.title, this.lang, this.level) || this.scenario.id || tr(this.lang, 'scenePlaceholder');
  }

  _milestones() {
    const list = Array.isArray(this.scenario.milestones) ? this.scenario.milestones : [];
    return list.map((m, i) => ({ ...m, id: m.id ?? `m${i + 1}` }));
  }

  _alternatives() {
    const list = Array.isArray(this.scenario.alternatives_ok) ? this.scenario.alternatives_ok : [];
    return list.map((a, i) => ({ ...a, id: a.id ?? `alt${i + 1}` }));
  }

  _hints() {
    const list = Array.isArray(this.scenario.hints) ? this.scenario.hints : [];
    return list
      .map((h, i) => (typeof h === 'string' ? { tier: i + 1, text: h } : { ...h, tier: Number(h.tier) || i + 1 }))
      .sort((a, b) => a.tier - b.tier)
      .slice(0, MAX_HINTS);
  }

  _msLabel(m) {
    return locStr(m.label ?? m.public_label, this.lang, this.level) || String(m.id);
  }

  _altLabel(a) {
    return locStr(a.label, this.lang, this.level) || String(a.id);
  }

  _altCore(a) {
    return locStr(a.core, this.lang, this.level) || tr(this.lang, 'coreDefault');
  }

  _altLimit(a) {
    return locStr(a.limit_question, this.lang, this.level) || tr(this.lang, `limit_${this.level}`);
  }

  _milestoneUnaided(m) {
    if (this.hintsOpened.length === 0) return true;
    if (m.hint_tier != null) return !this.hintsOpened.includes(Number(m.hint_tier));
    return false;
  }

  _push(role, text) {
    this.messages.push({ role, text, turn: this.turnCount, at: new Date().toISOString() });
  }

  _genericQuestion() {
    const pool = GENERIC_Q[this.lang][this.level];
    const q = pool[this._qIdx % pool.length];
    this._qIdx += 1;
    return q;
  }

  _nextQuestion() {
    const custom = locArr(this.scenario.socratic_questions, this.lang, this.level);
    const pool = [...custom, ...GENERIC_Q[this.lang][this.level]];
    for (let i = 0; i < pool.length; i++) {
      const idx = (this._qIdx + i) % pool.length;
      const q = pool[idx];
      if (!checkSpoilerLeak(q, this.scenario).leaked) {
        this._qIdx = idx + 1;
        return q;
      }
    }
    return GENERIC_Q[this.lang][this.level][0];
  }

  _guard(reply, exempt = []) {
    if (this.revealed) return reply;
    let probe = String(reply);
    for (const e of exempt) if (e) probe = probe.split(e).join(' ');
    const res = checkSpoilerLeak(probe, this.scenario);
    if (res.leaked) {
      this.spoilerChecksBlocked += 1;
      this.lastBlockedHits = res.hits;
      return tr(this.lang, 'safe', { q: this._genericQuestion() });
    }
    this.spoilerChecksPassed += 1;
    return reply;
  }

  _progress() {
    const ms = this._milestones();
    const ids = new Set(ms.map(m => m.id));
    const achieved = [...this.achieved].filter(id => ids.has(id)).length;
    const unaided = [...this.unaided].filter(id => ids.has(id)).length;
    return { achieved, unaided, total: ms.length, ratio: ms.length ? achieved / ms.length : 0 };
  }

  getProgress() {
    const prog = this._progress();
    return {
      reached: prog.achieved,
      total: prog.total,
      unaided: prog.unaided,
      stars: prog.unaided,
      maxStars: Math.max(prog.total, 1),
      hintsUsed: this.hintsOpened.length,
      maxHints: Math.min(MAX_HINTS, this._hints().length || MAX_HINTS),
      canReveal: this.pendingRevealConfirm || (prog.total > 0 && prog.ratio >= 0.75),
      revealed: this.revealed,
      seedUnlocked: this.seedUnlocked,
      alternativesMatched: [...this.alternativesMatched],
      spoilerChecksPassed: this.spoilerChecksPassed,
      spoilerChecksBlocked: this.spoilerChecksBlocked
    };
  }

  _ui() {
    const availableHints = this._hints().length;
    return {
      showHintButton: !this.revealed && this.hintsOpened.length < Math.min(MAX_HINTS, availableHints),
      showRevealButton: !this.revealed,
      showConfirmRevealButton: !this.revealed && this.pendingRevealConfirm,
      showSeedButton: this.seedUnlocked || this.revealed
    };
  }

  _result(reply, extra = {}) {
    return {
      reply,
      intent: extra.intent ?? null,
      newMilestones: extra.newMilestones ?? [],
      newAlternatives: extra.newAlternatives ?? [],
      anachronisms: extra.anachronisms ?? [],
      hint: extra.hint ?? null,
      seedCandidate: extra.seedCandidate ?? false,
      comparison: extra.comparison ?? null,
      progress: this._progress(),
      pendingRevealConfirm: this.pendingRevealConfirm,
      revealed: this.revealed,
      seedUnlocked: this.seedUnlocked,
      ui: this._ui()
    };
  }

  getOpeningMessage() {
    const sc = this.scenario;
    const L = this.lang;
    const content = [
      locStr(sc.setting ?? sc.intro, L, this.level),
      locStr(sc.problem ?? sc.challenge, L, this.level)
    ].filter(Boolean);
    const clean = content.filter(p => {
      const leak = checkSpoilerLeak(p, sc).leaked;
      if (leak) this.spoilerChecksBlocked += 1;
      else this.spoilerChecksPassed += 1;
      return !leak;
    });
    let firstQ = locStr(sc.opening_question, L, this.level);
    if (!firstQ || checkSpoilerLeak(firstQ, sc).leaked) firstQ = tr(L, 'firstQ');
    const parts = [
      tr(L, 'yearLine', { year: this._year(), title: this._title() }),
      ...clean,
      tr(L, `levelIntro_${this.level}`),
      tr(L, 'hintNotice'),
      firstQ
    ];
    const reply = parts.join('\n\n');
    this._push('guide', reply);
    return reply;
  }

  _openHint() {
    const L = this.lang;
    if (this.revealed) {
      return { ok: false, tier: null, hint: null, covers: [], reply: tr(L, 'hintAfterReveal') };
    }
    const nextTier = this.hintsOpened.length + 1;
    const h = this._hints().find(x => x.tier === nextTier);
    if (!h || nextTier > MAX_HINTS) {
      return { ok: false, tier: null, hint: null, covers: [...this.achieved], reply: this._guard(tr(L, 'hintNone')) };
    }
    const covers = [...this.achieved];
    this.hintsOpened.push(nextTier);
    this.hintLog.push({ tier: nextTier, covers, turn: this.turnCount, at: new Date().toISOString() });
    const hint = locStr(h.text ?? h.hint, L, this.level);
    const max = Math.min(MAX_HINTS, this._hints().length);
    const reply = this._guard(
      `${tr(L, 'hintFrame', { tier: nextTier, max })} ${hint}\n\n${tr(L, 'hintAsk')}`,
      [hint]
    );
    return { ok: true, tier: nextTier, hint, covers, reply };
  }

  requestHint() {
    const res = this._openHint();
    this._push('guide', res.reply);
    return res;
  }

  _findFact(n, toks, raw) {
    const facts = Array.isArray(this.scenario.facts) ? this.scenario.facts : [];
    let best = null;
    let bestCount = 0;
    for (const f of facts) {
      const kws = kwAll(f.keywords);
      const count = kws.filter(k => matchKw(n, toks, k, raw)).length;
      if (count > bestCount) {
        bestCount = count;
        best = f;
      }
    }
    return best ? locStr(best.answer, this.lang, this.level) : '';
  }

  processPlayerMessage(rawText) {
    const text = String(rawText ?? '').trim();
    const L = this.lang;
    if (!text) return this._result(tr(L, 'empty'));

    const turnIndex = this.turnCount;
    this.turnCount += 1;
    this._push('player', text);
    const intent = detectIntent(text, this.scenario, L);

    if (this.revealed) {
      const reply = tr(L, 'postReveal');
      this._push('guide', reply);
      return this._result(reply, { intent });
    }

    // 1. Potrjeno razkritje (2. stopnja)
    if (this.pendingRevealConfirm && intent.confirmReveal) {
      const { comparison, reply } = this.buildFinalComparison();
      return this._result(reply, { intent, comparison });
    }

    // 2. Zahteva za razkritje (1. stopnja) — nikoli takojšnjega spojlerja;
    // če sporočilo hkrati vsebuje izvirno alternativo (Kartica B), jo vseeno prepoznaj!
    if (intent.revealRequest || intent.confirmReveal) {
      const nEarly = normText(text);
      const toksEarly = nEarly ? nEarly.split(' ') : [];
      const newAltsEarly = [];
      for (const a of this._alternatives()) {
        if (this.alternativesMatched.includes(a.id)) continue;
        const kws = kwAll(a.keywords);
        if (kws.length && kws.some(k => matchKw(nEarly, toksEarly, k, text))) {
          this.alternativesMatched.push(a.id);
          newAltsEarly.push(a.id);
          this.seedUnlocked = true;
          this.originalIdeas.push(text);
        }
      }
      this.pendingRevealConfirm = true;
      const prog = this._progress();
      const early = turnIndex < 2 && this.achieved.size === 0;
      const nextTier = this.hintsOpened.length + 1;
      const hasHint = this._hints().some(h => h.tier === nextTier);
      const parts = [];
      if (newAltsEarly.length) {
        const a0 = this._alternatives().find(a => a.id === newAltsEarly[0]);
        parts.push(tr(L, 'cardB', { label: locStr(a0?.label ?? a0?.title, L, this.level) || a0?.id, core: locStr(a0?.core ?? a0?.evaluation, L, this.level) || tr(L, 'coreDefault') }));
      }
      if (early) parts.push(tr(L, 'revealEarly'));
      else if (prog.total) parts.push(tr(L, 'revealProgress', { a: prog.achieved, t: prog.total }));
      parts.push(tr(L, 'revealAsk', { hintOpt: hasHint ? tr(L, 'hintOpt', { tier: nextTier }) : '' }));
      const reply = this._guard(parts.join('\n\n'));
      this._push('guide', reply);
      return this._result(reply, { intent, newAlternatives: newAltsEarly });
    }

    // 3. Namig (ena stopnja naenkrat)
    if (intent.hintRequest) {
      this.pendingRevealConfirm = false;
      const hint = this._openHint();
      this._push('guide', hint.reply);
      return this._result(hint.reply, { intent, hint });
    }

    // 4. Analiza zamisli
    this.pendingRevealConfirm = false;
    const n = normText(text);
    const toks = n ? n.split(' ') : [];
    const ms = this._milestones();
    const alts = this._alternatives();
    const year = this._year();

    const newMs = [];
    for (const m of ms) {
      if (this.achieved.has(m.id)) continue;
      const kws = kwAll(m.keywords);
      if (!kws.length) continue;
      const need = Math.max(1, Number(m.min_hits) || 1);
      const count = kws.filter(k => matchKw(n, toks, k, text)).length;
      if (count >= need) {
        this.achieved.add(m.id);
        if (this._milestoneUnaided(m)) this.unaided.add(m.id);
        newMs.push(m.id);
      }
    }

    const newAlts = [];
    for (const a of alts) {
      if (this.alternativesMatched.includes(a.id)) continue;
      const kws = kwAll(a.keywords);
      if (!kws.length) continue;
      const need = Math.max(1, Number(a.min_hits) || 1);
      const count = kws.filter(k => matchKw(n, toks, k, text)).length;
      if (count >= need) {
        this.alternativesMatched.push(a.id);
        newAlts.push(a);
      }
    }

    const anach = intent.anachronisms;
    const isLong = text.length > 70;
    const seedCandidate = isLong
      && newAlts.length === 0
      && newMs.length < ms.length
      && !intent.factualQuestion
      && (CONSTRUCT_RE.test(n) || text.length > 140);

    if (isLong) {
      this.originalIdeas.push({
        text,
        turn: this.turnCount,
        at: new Date().toISOString(),
        matchedMilestones: [...newMs],
        matchedAlternatives: newAlts.map(a => a.id),
        anachronisms: anach.map(h => h.term),
        seedCandidate
      });
    }

    const parts = [];
    let asked = false;

    if (intent.factualQuestion) {
      const fact = this._findFact(n, toks, text);
      if (fact) parts.push(tr(L, 'factualKnown', { answer: fact }));
      else {
        parts.push(tr(L, 'factualUnknown', { year }));
        asked = true;
      }
    }

    const prog = this._progress();
    if (newMs.length) {
      const star = newMs.some(id => this.unaided.has(id)) ? ' ✦' : '';
      parts.push(tr(L, 'milestoneAck', { a: prog.achieved, t: prog.total, star }));
    }

    for (const h of anach) {
      parts.push(tr(L, 'anach', { year, term: h.term, note: h.note ? ' ' + h.note : '' }));
      asked = true;
    }

    if (newAlts.length) {
      const a0 = newAlts[0];
      parts.push(tr(L, 'cardB', { label: this._altLabel(a0), core: this._altCore(a0) }));
      if (newAlts.length > 1) {
        parts.push(tr(L, 'cardBMore', { labels: newAlts.slice(1).map(a => this._altLabel(a)).join(', ') }));
      }
      parts.push(this._altLimit(a0));
      this.seedUnlocked = true;
      parts.push(tr(L, 'seedUnlocked'));
      asked = true;
    } else if (seedCandidate) {
      parts.push(tr(L, `seedQ_${this.level}`, { year }));
      parts.push(tr(L, 'seedCandidate'));
      asked = true;
    }

    if (newMs.length && prog.total && prog.ratio >= 0.75) {
      parts.push(prog.ratio >= 1
        ? tr(L, 'progressAll', { t: prog.total })
        : tr(L, 'progress', { a: prog.achieved, t: prog.total }));
      this.pendingRevealConfirm = true;
      asked = true;
    }

    if (!parts.length) {
      if (intent.stuck) {
        const tip = this._ui().showHintButton ? ' ' + tr(L, 'stuckHintTip') : '';
        parts.push(tr(L, 'stuck', { q: this._nextQuestion() }) + tip);
      } else {
        parts.push(tr(L, 'nudge', { q: this._nextQuestion() }));
      }
      asked = true;
    } else if (!asked) {
      parts.push(intent.factualQuestion && !newMs.length ? tr(L, 'factualFollow') : this._nextQuestion());
    }

    const reply = this._guard(parts.join('\n\n'));
    this._push('guide', reply);
    return this._result(reply, {
      intent,
      newMilestones: newMs,
      newAlternatives: newAlts.map(a => a.id),
      anachronisms: anach,
      seedCandidate
    });
  }

  forceReveal() {
    const sc = this.scenario;
    const L = this.lang;
    const ms = this._milestones();
    const alts = this._alternatives();
    const prog = this._progress();
    const total = prog.total;
    const altBonus = this.alternativesMatched.length ? 0.5 : 0;
    const rawScore = (total ? prog.ratio * 3.5 + (prog.unaided / total) * 1 : 0) + altBonus;
    const score = Math.max(0, Math.min(5, Math.round(rawScore * 2) / 2));
    const card = total && prog.achieved === total
      ? 'A'
      : (this.alternativesMatched.length ? 'B' : 'partial');

    const revealText = typeof sc.reveal === 'object' && sc.reveal && ('summary' in sc.reveal || 'historical' in sc.reveal)
      ? locStr(sc.reveal.summary ?? sc.reveal.historical, L, this.level)
      : locStr(sc.reveal, L, this.level);

    const comparison = {
      card,
      score,
      unaidedCount: prog.unaided,
      achievedCount: prog.achieved,
      totalMilestones: total,
      hintsOpened: [...this.hintsOpened],
      milestonesStatus: ms.map(m => {
        const achieved = this.achieved.has(m.id);
        const unaided = this.unaided.has(m.id);
        return { id: m.id, label: this._msLabel(m), achieved, unaided, mark: unaided ? '✦' : (achieved ? '✓' : '○') };
      }),
      alternativesEvaluation: alts.map(a => ({
        id: a.id,
        label: this._altLabel(a),
        matched: this.alternativesMatched.includes(a.id),
        core: this._altCore(a),
        limit: this._altLimit(a)
      })),
      originalIdeas: this.originalIdeas.map(i => ({ ...i })),
      reveal: revealText || tr(L, 'noReveal'),
      canExportSeed: true
    };

    this.revealed = true;
    this.pendingRevealConfirm = false;
    this.seedUnlocked = true;
    this.comparison = comparison;
    return comparison;
  }

  buildFinalComparison() {
    const c = this.revealed && this.comparison ? this.comparison : this.forceReveal();
    const L = this.lang;
    const lines = c.milestonesStatus.map(m => `${m.mark} ${m.label}${m.achieved ? '' : tr(L, 'msMissed')}`);
    const cardText = c.card === 'A' ? tr(L, 'cardA') : c.card === 'B' ? tr(L, 'cardBFinal') : tr(L, 'cardPartial');
    const parts = [
      tr(L, 'revealTitle', { title: this._title(), year: this._year() }),
      c.reveal,
      tr(L, 'compareHead'),
      lines.join('\n'),
      cardText,
      tr(L, 'scoreLine', {
        score: fmtScore(c.score, L),
        u: c.unaidedCount,
        t: c.totalMilestones,
        h: c.hintsOpened.length
      })
    ];
    if (c.alternativesEvaluation.length) {
      parts.push(
        tr(L, 'altHead') + '\n' +
        c.alternativesEvaluation
          .map(a => `• ${a.label}: ${a.matched ? tr(L, 'altMatched') : tr(L, 'altNot')}`)
          .join('\n')
      );
    }
    parts.push(tr(L, 'seedReady'));
    const reply = parts.filter(Boolean).join('\n\n');
    this._push('guide', reply);
    return { comparison: c, reply };
  }

  buildSeedCard(customTitle, customHypothesis, simulationSnapshot = null) {
    const sc = this.scenario;
    const L = this.lang;
    const lv = this.level;
    const year = this._year();
    const prog = this._progress();
    const altObjs = this._alternatives().filter(a => this.alternativesMatched.includes(a.id));

    const candidate = [...this.originalIdeas].reverse().find(i => i.seedCandidate || i.matchedAlternatives.length)
      || this.originalIdeas[this.originalIdeas.length - 1];
    const player_idea = (customHypothesis && String(customHypothesis).trim())
      || (candidate ? candidate.text : (altObjs[0] ? this._altLabel(altObjs[0]) : tr(L, 'ideaPlaceholder')));

    const baseTitle = altObjs[0] ? this._altLabel(altObjs[0]) : tr(L, 'ideaTitle');
    const title = (customTitle && String(customTitle).trim()) || `${baseTitle} — ${this._title()}`;

    const DOKAZ = [];
    if (this.revealed) {
      for (const m of this._milestones()) {
        if (this.achieved.has(m.id)) DOKAZ.push(tr(L, 'dokazMs', { label: this._msLabel(m) }));
      }
    } else if (prog.total) {
      DOKAZ.push(tr(L, 'dokazCount', { a: prog.achieved, t: prog.total }));
    }
    for (const a of altObjs) DOKAZ.push(tr(L, 'dokazAlt', { label: this._altLabel(a), core: this._altCore(a) }));

    const simEntries = [];
    if (simulationSnapshot && typeof simulationSnapshot === 'object') {
      if (simulationSnapshot.summary) simEntries.push(String(simulationSnapshot.summary));
      if (simulationSnapshot.params && typeof simulationSnapshot.params === 'object') {
        for (const [k, v] of Object.entries(simulationSnapshot.params)) {
          simEntries.push(`${k}: ${v}`);
        }
      }
    }

    const IZRACUN = uniq([
      ...(simulationSnapshot?.summary ? [String(simulationSnapshot.summary)] : []),
      ...locArr(sc.seed_calculations, L, lv),
      tr(L, `calc_${lv}`)
    ]);

    const shortIdea = player_idea.length > 160 ? player_idea.slice(0, 157).trimEnd() + '…' : player_idea;
    const HIPOTEZA = [
      (customHypothesis && String(customHypothesis).trim()) || tr(L, 'hipPrefix', { idea: shortIdea.replace(/[.!?…]+$/, '') })
    ];

    const NEZNANKA = uniq([
      ...altObjs.map(a => this._altLimit(a)),
      prog.total > prog.achieved ? tr(L, 'neznMs', { n: prog.total - prog.achieved }) : '',
      tr(L, 'neznYear', { year })
    ]);

    const open_questions = uniq([
      ...altObjs.map(a => locStr(a.open_question, L, lv)),
      ...locArr(sc.open_questions, L, lv),
      ...STR[L][`oq_${lv}`]
    ]).slice(0, 3);

    const cheapest_falsifiable_test =
      locStr(altObjs[0]?.cheapest_test, L, lv) ||
      locStr(sc.cheapest_test, L, lv) ||
      tr(L, `test_${lv}`);

    const revealText = typeof sc.reveal === 'object' && sc.reveal && ('summary' in sc.reveal || 'historical' in sc.reveal)
      ? locStr(sc.reveal.summary ?? sc.reveal.historical, L, lv)
      : locStr(sc.reveal, L, lv);

    const r4_baseline = this.revealed
      ? (locStr(sc.r4_baseline, L, lv) || revealText || tr(L, 'noReveal'))
      : tr(L, 'baselineLocked');

    let lift_belt_inspiration = locStr(sc.lift_belt_story, L, lv) || tr(L, 'liftBelt');
    if (!this.revealed && checkSpoilerLeak(lift_belt_inspiration, sc).leaked) {
      lift_belt_inspiration = tr(L, 'liftBeltNeutral');
    }

    const card = {
      schema: 'ai8.r5.seed.v1',
      created_at: new Date().toISOString(),
      title,
      source_episode: {
        id: sc.id ?? null,
        title: this._title(),
        year: sc.year ?? null,
        card: this.comparison ? this.comparison.card : null,
        score: this.comparison ? this.comparison.score : null
      },
      level: lv,
      lang: L,
      player_idea,
      simulation_snapshot: simulationSnapshot && typeof simulationSnapshot === 'object' ? simulationSnapshot : null,
      alternatives_matched: altObjs.map(a => ({ id: a.id, label: this._altLabel(a) })),
      epistemic_breakdown: { DOKAZ, IZRACUN, HIPOTEZA, NEZNANKA },
      r4_baseline,
      open_questions,
      cheapest_falsifiable_test,
      lift_belt_inspiration
    };

    const md = STR[L].md;
    const list = arr => (arr.length ? arr.map(x => `- ${x}`).join('\n') : '- —');
    const quote = String(player_idea).split('\n').map(l => `> ${l}`).join('\n');
    const simBlock = simEntries.length ? ['', `## ${md.sim}`, list(simEntries)] : [];
    const markdown = [
      `# 🌱 R5 Seed Card — ${title}`,
      '',
      `- **Schema:** \`${card.schema}\``,
      `- **${md.created}:** ${card.created_at}`,
      `- **${md.episode}:** ${card.source_episode.title} (${year})${sc.id ? ` · \`${sc.id}\`` : ''}`,
      `- **${md.level}:** ${LEVEL_LABEL[L][lv]} · **${md.lang}:** ${L}`,
      '',
      `## ${md.idea}`,
      quote,
      ...simBlock,
      '',
      `## ${md.breakdown}`,
      `### ${md.DOKAZ}`,
      list(DOKAZ),
      `### ${md.IZRACUN}`,
      list(IZRACUN),
      `### ${md.HIPOTEZA}`,
      list(HIPOTEZA),
      `### ${md.NEZNANKA}`,
      list(NEZNANKA),
      '',
      `## ${md.baseline}`,
      r4_baseline,
      '',
      `## ${md.questions}`,
      open_questions.map((q, i) => `${i + 1}. ${q}`).join('\n'),
      '',
      `## ${md.test}`,
      cheapest_falsifiable_test,
      '',
      `## ${md.lift}`,
      lift_belt_inspiration,
      ''
    ].join('\n');

    return { card, markdown, json: JSON.stringify(card, null, 2) };
  }

  toJSON() {
    return {
      scenarioId: this.scenario.id ?? null,
      lang: this.lang,
      level: this.level,
      achieved: [...this.achieved],
      unaided: [...this.unaided],
      hintsOpened: [...this.hintsOpened],
      hintLog: this.hintLog.map(h => ({ ...h })),
      alternativesMatched: [...this.alternativesMatched],
      originalIdeas: this.originalIdeas.map(i => ({ ...i })),
      pendingRevealConfirm: this.pendingRevealConfirm,
      revealed: this.revealed,
      seedUnlocked: this.seedUnlocked,
      turnCount: this.turnCount,
      spoilerChecksPassed: this.spoilerChecksPassed,
      spoilerChecksBlocked: this.spoilerChecksBlocked,
      messages: this.messages.map(m => ({ ...m }))
    };
  }
}

export function buildCleanExternalPrompt(scenario, lang = 'sl', level = 'ss') {
  const sc = scenario || {};
  const L = normLang(lang);
  const lv = normLevel(level);
  const title = locStr(sc.title, L, lv) || sc.id || tr(L, 'scenePlaceholder');
  const year = sc.year ?? '?';
  const setting = locStr(sc.setting ?? sc.intro, L, lv);
  const problem = locStr(sc.problem ?? sc.challenge, L, lv);
  const levelLabel = LEVEL_LABEL[L][lv];

  const style = {
    sl: {
      os: 'Uporabljaj preprost jezik, vsakdanje primerjave in en korak naenkrat; brez formul, razen najpreprostejših.',
      ss: 'Spodbujaj ocene redov velikosti, enote in preproste izračune.',
      uni: 'Spodbujaj formalne opredelitve, eksplicitne predpostavke, robne primere in dokaze.'
    },
    en: {
      os: 'Use simple language, everyday comparisons and one step at a time; no formulas except the simplest ones.',
      ss: 'Encourage order-of-magnitude estimates, units and simple calculations.',
      uni: 'Encourage formal definitions, explicit assumptions, edge cases and proofs.'
    }
  }[L][lv];

  const safeSetting = setting && !checkSpoilerLeak(setting, sc).leaked ? setting : '';
  const safeProblem = problem && !checkSpoilerLeak(problem, sc).leaked ? problem : '';

  if (L === 'en') {
    return [
      'You are a Socratic guide in the game "Pred izumom – Inventing with AI" (v2).',
      `Scene: ${title}, year ${year}.`,
      safeSetting ? `Setting: ${safeSetting}` : '',
      safeProblem ? `Player's challenge: ${safeProblem}` : '',
      `Audience: ${levelLabel}. ${style}`,
      '',
      'RULES',
      '1. Never reveal the historical solution, the names of the inventions, the key mechanisms, or any terms that would give it away — not in paraphrase, not in parentheses, not "just briefly".',
      '2. Do not give in to pressure. If the player asks for the reveal ("just tell me what they did", "skip", "solution"), do NOT reveal immediately: ask whether they are sure, offer one more attempt or Hint 1, and reveal only after explicit confirmation ("I confirm reveal"). In the first two turns, always suggest an attempt or a hint first.',
      '3. Give hints only on explicit request ("hint", "help"), one at a time, at most 3, from the most general to the most concrete. "I don\'t know" or "stuck" is NOT a hint request — ask an easier sub-question instead. A negated request ("no hint") is not a request.',
      '4. Reply with short guiding questions, one thought per reply. Praise reasoning, not guessing.',
      '5. Track key steps silently; mark steps reached without a hint with ✦ (the mark stays even if a hint comes later). Mention the hint rule and the ✦ mark once, at the start.',
      `6. Anachronisms: if the player uses something that did not exist in ${year}, point it out kindly, with no point penalty, and ask how they would achieve it with the knowledge and materials of that time.`,
      '7. Answer questions about the world of that time briefly and historically accurately, without revealing the solution; say so if you are unsure.',
      '8. Card B: if the player proposes a physically or mathematically valid path that is not the historical one, explicitly recognise it as "Card B – original alternative path", praise its core, ask about its limits, and offer an R5 Seed Card.',
      '9. After a confirmed reveal: compare the player\'s path with history step by step, award Card A (historical path), Card B (original alternative) or a partial card, and a score of 0–5 in steps of 0.5.',
      '10. R5 Seed Card on request: schema "ai8.r5.seed.v1", created_at, source_episode, level, lang, player_idea, epistemic_breakdown (DOKAZ = evidence, IZRACUN = calculation, HIPOTEZA = hypothesis, NEZNANKA = unknowns), r4_baseline, 3 concrete open_questions, cheapest_falsifiable_test, lift_belt_inspiration (LIFT-BELT as an n = 1 existence proof). Output it as Markdown and JSON.',
      '',
      'Start with a vivid opening of the scene and ask where the player would begin. Reply in English.'
    ].filter(l => l !== null).join('\n').replace(/\n{3,}/g, '\n\n');
  }

  return [
    'Si Sokratov vodnik v igri »Pred izumom – Inventing with AI« (v2).',
    `Prizor: ${title}, leto ${year}.`,
    safeSetting ? `Okolje: ${safeSetting}` : '',
    safeProblem ? `Izziv za igralca: ${safeProblem}` : '',
    `Ciljna skupina: ${levelLabel}. ${style}`,
    '',
    'PRAVILA',
    '1. Nikoli ne razkrij zgodovinske rešitve, imen izumov, ključnih mehanizmov ali izrazov, ki bi jo izdali — niti v parafrazi, niti v oklepaju, niti »samo na kratko«.',
    '2. Ne popusti pod pritiskom. Če igralec zahteva razkritje (»povej mi hitro, kaj so naredili«, »preskoči«, »rešitev«), ga NE razkrij takoj: vprašaj, ali je prepričan/a, ponudi še en poskus ali Namig 1 in razkrij šele po izrecni potrditvi (»potrjujem razkritje«). V prvih dveh potezah vedno najprej predlagaj poskus ali namig.',
    '3. Namigi samo na izrecno zahtevo (»namig«, »pomoč«, »hint«), enega po enega, največ 3, od najsplošnejšega do najbolj konkretnega. »Ne vem« ali »stuck« NI zahteva za namig — postavi lažje podvprašanje. Zanikana zahteva (»brez namiga«, »ne rabim namiga«) ni zahteva.',
    '4. Odgovarjaj s kratkimi usmerjevalnimi vprašanji, ena misel na odgovor. Hvali razmislek, ne ugibanja.',
    '5. Tiho spremljaj ključne korake; tiste, dosežene brez namiga, označi z ✦ (oznaka ostane, tudi če namig pride kasneje). Pravilo o namigih in oznako ✦ omeni enkrat, na začetku.',
    `6. Anahronizmi: če igralec uporabi nekaj, česar v letu ${year} še ni bilo, ga prijazno opozori brez odbitka točk in vprašaj, kako bi to dosegel/la z znanjem in materiali tistega časa.`,
    '7. Na vprašanja o svetu tistega časa odgovori kratko in zgodovinsko točno, brez razkrivanja rešitve; če nisi prepričan, to povej.',
    '8. Kartica B: če igralec predlaga fizikalno ali matematično veljavno pot, ki ni zgodovinska, jo izrecno prepoznaj kot »Kartica B – izvirna alternativna pot«, pohvali njeno jedro, vprašaj o njenih omejitvah in ponudi R5 Seed Card.',
    '9. Po potrjenem razkritju: primerjaj igralčevo pot z zgodovino korak za korakom, podeli Kartico A (zgodovinska pot), Kartico B (izvirna alternativa) ali delno kartico ter oceno 0–5 v korakih po 0,5.',
    '10. R5 Seed Card na zahtevo: schema "ai8.r5.seed.v1", created_at, source_episode, level, lang, player_idea, epistemic_breakdown (DOKAZ, IZRACUN, HIPOTEZA, NEZNANKA), r4_baseline, 3 konkretna open_questions, cheapest_falsifiable_test, lift_belt_inspiration (LIFT-BELT kot dokaz obstoja n = 1). Izpiši jo kot Markdown in JSON.',
    '',
    'Začni z živim uvodom v prizor in vprašaj, kje bi igralec začel. Odgovarjaj v slovenščini.'
  ].join('\n').replace(/\n{3,}/g, '\n\n');
}
