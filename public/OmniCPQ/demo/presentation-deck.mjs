// Interactive 100% client-side public presentation deck for OmniCPQ Sandbox.
// Zero backend API calls, zero proprietary data, full SL/EN + Dark/Light + keyboard support.

const STORAGE_LANG = 'omnicpq_public_lang';
const STORAGE_THEME = 'omnicpq_public_theme';

const SLIDES = Object.freeze([
  {
    id: 'overview',
    badge: { sl: '01 / 06 · PREGLED', en: '01 / 06 · OVERVIEW' },
    title: {
      sl: 'OmniCPQ javni peskovnik: od kompleksnih pravil do preverljive kosovnice',
      en: 'OmniCPQ Public Sandbox: From Complex Rules to Verifiable BOMs'
    },
    caption: {
      sl: 'Javna predstavitev metode brez prijave, brez poslovnih cenikov in brez strežniških klicev.',
      en: 'Public methodology walkthrough with zero login, zero proprietary price lists, and zero server calls.'
    },
    points: {
      sl: [
        ['Cilj', 'Preprečiti neveljavne kombinacije modulov pred oddajo ponudbe z determinističnim DAG reševalnikom.'],
        ['Trije javni paketi', 'Modularna robotska celica, Strežniški gručni komplet in Solarni mikrosistem (100 % generično).'],
        ['Dve neodvisni plasti', '1) Odjemalski CPQ reševalnik + BOM, 2) Browser-Bridge lokalna minimizacija opazovanja.']
      ],
      en: [
        ['Goal', 'Catch invalid module combinations before quoting using a deterministic DAG constraint solver.'],
        ['Three Public Packages', 'Modular Robotics Cell, Server Cluster Kit, and Solar Microgrid System (100% generic).'],
        ['Two Isolated Layers', '1) Client-side CPQ Solver + BOM, 2) Browser-Bridge local observation minimization.']
      ]
    }
  },
  {
    id: 'dag',
    badge: { sl: '02 / 06 · DAG GRAF', en: '02 / 06 · DAG GRAPH' },
    title: {
      sl: 'Aciklični graf odvisnosti (DAG) & takojšnja zaznava konfliktov',
      en: 'Directed Acyclic Dependency Graph (DAG) & Instant Conflict Detection'
    },
    caption: {
      sl: 'Vsako pravilo ima enoličen ID (npr. R-ROB-01) in človeško berljivo tehnično razlago.',
      en: 'Every rule carries a stable ID (e.g. R-ROB-01) and a transparent engineering explanation.'
    },
    points: {
      sl: [
        ['Topološko razvrščanje', 'Kahnov algoritem razvrsti osnovo (L0) pred odvisne podsisteme (L1–L2) in potrdi acikličnost.'],
        ['Vrste pravil', 'Kardinalnost skupin, medsebojne izključitve (CONFLICTS), obvezne odvisnosti (REQUIRES / REQUIRES_ANY) in energijska bilanca.'],
        ['Takojšen odziv', 'Vsak klik na modul v < 1 ms posodobi graf, diagnostiko, seštevek in odtis konfiguracije.']
      ],
      en: [
        ['Topological Sort', "Kahn's algorithm orders foundational modules (L0) ahead of dependent subsystems (L1–L2) and proves acyclicity."],
        ['Rule Families', 'Category cardinality, mutual exclusions (CONFLICTS), directed dependencies (REQUIRES / REQUIRES_ANY), and power envelope checks.'],
        ['Instant Feedback', 'Every toggle updates the live SVG graph, diagnostics, totals, and deterministic config fingerprint in < 1 ms.']
      ]
    }
  },
  {
    id: 'autoresolve',
    badge: { sl: '03 / 06 · AUTO-RESOLVE', en: '03 / 06 · AUTO-RESOLVE' },
    title: {
      sl: '1-klik samodejno razreševanje kosovnice (Auto-Resolve BOM)',
      en: '1-Click Deterministic Auto-Resolve BOM'
    },
    caption: {
      sl: 'Zanka fiksne točke v največ 20 determinističnih korakih razreši konflikte in tranzitivne odvisnosti.',
      en: 'A bounded fixed-point solver resolves conflicts and transitive dependencies deterministically.'
    },
    points: {
      sl: [
        ['Primer konflikta', 'Težka 35 kg roka + 230 V napajalnik + 3D skener + standardni PLC sproži 5+ pojasnjenih kršitev.'],
        ['Tranzitivna veriga', 'Auto-Resolve zamenja 230 V → 400 V, PLC → EtherCAT, doda varnostni okvir Cat.4 in tranzitivno dvokanalni rele E-Stop.'],
        ['Popolna sled', 'Vsak dodan ali zamenjan modul zapiše ID pravila in razlog v sled (Audit Trail) ter izvoz JSON/MD.']
      ],
      en: [
        ['Conflict Scenario', 'Heavy 35 kg arm + 230 V PSU + 3D scanner + standard PLC triggers 5+ explained violations.'],
        ['Transitive Closure', 'Auto-Resolve swaps 230 V → 400 V, PLC → EtherCAT, adds Cat.4 perimeter guarding, and transitively adds the dual-channel E-Stop relay.'],
        ['Full Auditability', 'Every swap or addition records its rule ID and reason in the Audit Trail and exported JSON/Markdown quote.']
      ]
    }
  },
  {
    id: 'speed',
    badge: { sl: '04 / 06 · ČAS & IZVOZ', en: '04 / 06 · SPEED & EXPORT' },
    title: {
      sl: 'Transparentna kosovnica, primerjava časa in izvoz JSON / Markdown',
      en: 'Transparent BOM, Time Comparison & JSON / Markdown Export'
    },
    caption: {
      sl: 'Brez skritih formul: odtis konfiguracije, seštevek in parametrični časovni model so popolnoma vidni.',
      en: 'No black boxes: config fingerprint, pricing breakdown, and parametric time model are fully inspectable.'
    },
    points: {
      sl: [
        ['Deterministični odtis', 'Enaka kombinacija modulov in količin vedno ustvari enak odtis (npr. ROB-CELL-XXXXXXXX).'],
        ['Primerjava časa', 'Parametrični model neposredno primerja ročno navzkrižno preverjanje pravil s takojšnjim DAG izračunom.'],
        ['Izvoz & trajnost', '1-klik prenos .json ali .md, kopiranje v odložišče in lokalno shranjevanje v brskalniku (localStorage).']
      ],
      en: [
        ['Deterministic Fingerprint', 'Identical module sets and quantities always produce the exact same quote fingerprint (e.g. ROB-CELL-XXXXXXXX).'],
        ['Time Comparison', 'Transparent parametric formula compares manual rule cross-checking against deterministic DAG evaluation.'],
        ['Export & Persistence', '1-click .json or .md download, clipboard copy, and automatic local browser persistence (localStorage).']
      ]
    }
  },
  {
    id: 'bridge',
    badge: { sl: '05 / 06 · BROWSER BRIDGE', en: '05 / 06 · BROWSER BRIDGE' },
    title: {
      sl: 'Browser-Bridge peskovnik: lokalna minimizacija pred prenosom',
      en: 'Browser-Bridge Sandbox: Local Minimization Before Any Transfer'
    },
    caption: {
      sl: 'V peskovniku lahko preizkusiš zaščitni tok razširitve brez nameščanja in brez dostopa do pravih sistemov.',
      en: 'Inspect the extension minimization contract right in the browser with zero install and zero live systems.'
    },
    points: {
      sl: [
        ['Lokalno čiščenje', 'Imena strank, e-pošte, URL-ji, marže in cene se nadomestijo z [CENA SKRITA] / [PRICE HIDDEN].'],
        ['Samo dovoljeni gumbi', 'Gumbi za pisanje (Oddaj, Izbriši, Shrani) se izločijo; ohrani se le varna bralna navigacija.'],
        ['Človeška potrditev + STOP', 'Vsak predlog navigacije zahteva izrecen klik potrditve; STOP takoj počisti stanje.']
      ],
      en: [
        ['Local Stripping', 'Customer names, emails, URLs, margins, and prices are stripped or masked to [PRICE HIDDEN].'],
        ['Allow-Listed Controls Only', 'Write buttons (Submit, Delete, Save) are blocked; only safe read-only navigation tabs pass through.'],
        ['Human Gate + STOP', 'Every navigation proposal requires explicit approval; STOP immediately clears pairing and observation.']
      ]
    }
  },
  {
    id: 'launch',
    badge: { sl: '06 / 06 · PREIZKUSI ZDAJ', en: '06 / 06 · TRY IT LIVE' },
    title: {
      sl: 'Odpri živi peskovnik in sproži prvi konflikt v 5 sekundah',
      en: 'Launch the Live Sandbox & Test a Conflict in 5 Seconds'
    },
    caption: {
      sl: 'Vse deluje 100 % odjemalsko na namizju in mobilnih napravah (390×844) s temno/svetlo temo ter SL/EN.',
      en: 'Runs 100% client-side on desktop and mobile (390×844) with Dark/Light themes and SL/EN support.'
    },
    points: {
      sl: [
        ['Korak 1', 'Odpri /OmniCPQ/demo/ in izberi enega od treh javnih paketov.'],
        ['Korak 2', 'Klikni »Sproži namerni konflikt« in preglej rdeče označene povezave v grafu DAG.'],
        ['Korak 3', 'Klikni »Auto-Resolve BOM (1 klik)«, preveri 0 konfliktov ter izvozi JSON ali Markdown ponudbo.']
      ],
      en: [
        ['Step 1', 'Open /OmniCPQ/demo/ and pick any of the three generic engineering packages.'],
        ['Step 2', 'Click "Trigger Conflict Scenario" and inspect the highlighted conflict edges in the live DAG.'],
        ['Step 3', 'Click "Auto-Resolve BOM (1 click)", confirm 0 conflicts, and export your JSON or Markdown quote.']
      ]
    }
  }
]);

function readPref(key, allowed, fallback) {
  try {
    const v = localStorage.getItem(key);
    if (allowed.includes(v)) return v;
  } catch { /* ignore */ }
  return fallback;
}

function el(tag, attrs = {}, text = '') {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) n.setAttribute(k, String(v));
  }
  if (text !== '') n.textContent = text;
  return n;
}

function initPresentation() {
  const doc = document;
  const $ = id => doc.getElementById(id);

  let lang = readPref(STORAGE_LANG, ['sl', 'en'], 'sl');
  let theme = readPref(STORAGE_THEME, ['dark', 'light'], 'dark');
  let idx = 0;
  let timer = null;
  let paused = true;

  function announce(msg) {
    const live = $('a11y-live');
    if (live) live.textContent = msg;
  }

  function stopAuto() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    paused = true;
    updateAutoButtons();
  }

  function startAuto() {
    stopAuto();
    paused = false;
    timer = setInterval(() => {
      if (idx < SLIDES.length - 1) {
        idx++;
        render();
      } else {
        stopAuto();
      }
    }, 6500);
    updateAutoButtons();
  }

  function updateAutoButtons() {
    const pauseBtn = $('btn-pause');
    const resumeBtn = $('btn-resume');
    if (pauseBtn) pauseBtn.disabled = paused;
    if (resumeBtn) resumeBtn.disabled = !paused;
  }

  function render() {
    const sl = lang === 'sl';
    const slide = SLIDES[idx];

    doc.documentElement.lang = lang;
    doc.documentElement.dataset.theme = theme;
    doc.title = sl ? 'OmniCPQ · Javna predstavitev peskovnika' : 'OmniCPQ · Public Sandbox Presentation';

    for (const node of doc.querySelectorAll('[data-sl][data-en]')) {
      node.textContent = sl ? node.dataset.sl : node.dataset.en;
    }

    const themeBtn = $('btn-theme');
    themeBtn.textContent = theme === 'dark' ? (sl ? 'Svetla tema' : 'Light theme') : (sl ? 'Temna tema' : 'Dark theme');
    themeBtn.setAttribute('aria-pressed', String(theme === 'light'));

    const langBtn = $('btn-lang');
    langBtn.textContent = sl ? 'EN' : 'SL';
    langBtn.setAttribute('aria-label', sl ? 'Switch language to English' : 'Preklopi jezik v slovenščino');

    $('scene-kind').textContent = slide.badge[lang];
    $('scene-title').textContent = slide.title[lang];
    $('scene-caption').textContent = slide.caption[lang];
    $('presentation-status').textContent = sl
      ? `Prizor ${idx + 1} od ${SLIDES.length} · 100 % javni odjemalski prikaz (brez prijave)`
      : `Slide ${idx + 1} of ${SLIDES.length} · 100% public client-side walkthrough (no login required)`;

    const content = $('scene-content');
    content.replaceChildren();
    const wrap = el('div', { class: 'table-scroll' });
    const table = el('table');
    const tbody = el('tbody');
    for (const [k, v] of slide.points[lang]) {
      const tr = el('tr');
      tr.append(el('th', { scope: 'row' }, k), el('td', {}, v));
      tbody.append(tr);
    }
    table.append(tbody);
    wrap.append(table);
    content.append(wrap);

    $('btn-prev').disabled = idx === 0;
    $('btn-next').disabled = idx === SLIDES.length - 1;
    updateAutoButtons();
  }

  $('btn-prev').addEventListener('click', () => { if (idx > 0) { idx--; render(); announce(SLIDES[idx].title[lang]); } });
  $('btn-next').addEventListener('click', () => { if (idx < SLIDES.length - 1) { idx++; render(); announce(SLIDES[idx].title[lang]); } });
  $('btn-pause').addEventListener('click', () => { stopAuto(); announce(lang === 'sl' ? 'Samodejno predvajanje ustavljeno.' : 'Auto-advance paused.'); });
  $('btn-resume').addEventListener('click', () => { startAuto(); announce(lang === 'sl' ? 'Samodejno predvajanje zagnano.' : 'Auto-advance started.'); });
  $('btn-repeat').addEventListener('click', () => { idx = 0; render(); announce(SLIDES[0].title[lang]); });
  $('btn-stop').addEventListener('click', () => { stopAuto(); idx = 0; render(); announce(lang === 'sl' ? 'Predstavitev ponastavljena.' : 'Presentation reset.'); });

  $('btn-theme').addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(STORAGE_THEME, theme); } catch { /* ignore */ }
    render();
  });

  $('btn-lang').addEventListener('click', () => {
    lang = lang === 'sl' ? 'en' : 'sl';
    try { localStorage.setItem(STORAGE_LANG, lang); } catch { /* ignore */ }
    render();
  });

  doc.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
    if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'n') {
      if (idx < SLIDES.length - 1) { idx++; render(); e.preventDefault(); }
    } else if (e.key === 'ArrowLeft') {
      if (idx > 0) { idx--; render(); e.preventDefault(); }
    } else if (e.key === 'Home') {
      idx = 0; render(); e.preventDefault();
    } else if (e.key === 'End') {
      idx = SLIDES.length - 1; render(); e.preventDefault();
    }
  });

  render();
}

if (typeof document !== 'undefined') {
  if (typeof window !== 'undefined' && window.opener) {
    const qForm = document.getElementById('presentation-question');
    if (qForm) qForm.classList.remove('panel-hidden');
  } else {
    initPresentation();
  }
}
