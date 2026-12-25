/* 8zCW · Crossword × MDL — Unified Interactive Engine (SL/EN, Smart Input, MDL Inspector, Zen, LocalStorage) */
(() => {
  'use strict';

  const STORAGE_PREFS_KEY = '8zCW:v2:prefs';
  const STORAGE_PROG_PREFIX = '8zCW:v2:progress:';
  const LEGACY_LAB_KEY = '8zCrosswords:LAB:v1:game';
  const LETTER_RE = /^[A-ZČŠŽĆĐÀÂÆÇÉÈÊËÏÎÔŒÙÛÜŸÁÍÓÚÑÄÖ]$/;
  const EXTRACT_LETTER_RE = /[A-ZČŠŽĆĐÀÂÆÇÉÈÊËÏÎÔŒÙÛÜŸÁÍÓÚÑÄÖ]/g;

  const I18N = {
    sl: {
      docTitle: 'Križanka × MDL · 8zCW | AIM³ Lab',
      titleHtml: 'Križanka <span class="accent">× MDL</span>',
      subtitle: 'Kompresija misli v prepleteno mrežo',
      across: 'Vodoravno',
      down: 'Navpično',
      acrossShort: 'V',
      downShort: 'N',
      dirAcrossBtn: '↔ Vodoravno',
      dirDownBtn: '↕ Navpično',
      tabAcross: 'Vodoravno',
      tabDown: 'Navpično',
      tabMdl: 'MDL analiza',
      statsTitle: 'Napredek',
      progress: 'Izpolnjeno',
      words: 'Rešene besede',
      errors: 'Napake',
      hints: 'Namigi',
      mdlTitle: 'MDL analiza prepletanja',
      mdlCrossings: 'Križanja',
      mdlLocked: 'Zaklenjene črke',
      mdlDictCov: 'Pokritost slovarja',
      mdlDictAvg: 'Povp. ocena slovarja',
      mdlEntropy: 'Entropija H₀',
      mdlDensity: 'Križanj / besedo',
      mdlBreakdown: 'Razčlenitev besed (brez razkritja rešitev)',
      mdlColClue: 'Geslo',
      mdlColWord: 'Beseda',
      mdlColLock: 'Križ.',
      mdlColScore: 'Ocena',
      mdlLoadingLex: 'Nalagam slovar…',
      mdlLexUnavail: 'Slovar nedostopen',
      mdlSummary: (m) =>
        `${m.whiteCells} belih · ${m.blackCells} črnih (${(m.blackRatio * 100).toFixed(1)}%) · ${m.symmetric180 ? '180° simetrična' : 'asimetrična'} · ICI ${(m.interlockIndex * 100).toFixed(1)}%`,
      packTitle: 'Pripravljene križanke',
      filterAll: 'Vse',
      filterSl: 'SL',
      filterEn: 'EN',
      prevPack: '◀ Prejšnja',
      nextPack: 'Naslednja ▶',
      btnCheckLetter: 'Preveri črko',
      btnCheckWord: 'Preveri besedo',
      btnCheckAll: 'Preveri mrežo',
      btnRevealLetter: 'Namig: črka',
      btnRevealWord: 'Razkrij besedo',
      btnSolution: 'Rešitev',
      btnReset: 'Ponastavi',
      btnSave: 'Shrani JSON',
      btnLoad: 'Naloži JSON',
      btnLoadPack: 'Naloži paket',
      btnLoadSingle: 'Naloži eno',
      btnUndo: 'Razveljavi',
      btnSkipOn: 'Preskok polnih: DA',
      btnSkipOff: 'Preskok polnih: NE',
      btnZenOn: 'Zen: VKLOP',
      btnZenOff: 'Zen način',
      themeToLight: '☀ Svetla',
      themeToDark: '☾ Temna',
      zenTimer: 'ZEN · ∞',
      helpTitle: 'Tipke in bližnjice',
      helpItems: [
        '<kbd>Preslednica</kbd> ali klik aktivne celice — preklop Vodoravno / Navpično',
        '<kbd>Puščice</kbd> — premik po mreži · <kbd>Tab</kbd> / <kbd>Enter</kbd> — naslednje geslo',
        '<kbd>Backspace</kbd> — brisanje · Samodejni preskok že vpisanih črk'
      ],
      libraryTitle: 'Knjižnica križank',
      libraryNote: 'Izbor pripravljenih SL in EN križank iz lokalnih paketov ter uvoz lastnih JSON datotek.',
      statusReady: (p) => `${p.title} · pripravljeno`,
      statusRestored: (p) => `${p.title} · napredek obnovljen iz brskalnika`,
      statusEmptyCell: 'Izbrana celica je prazna.',
      statusLetterOk: 'Črka je pravilna ✓',
      statusLetterErr: 'Črka ni pravilna ✗',
      statusWordEmpty: 'V aktivni besedi še ni vpisanih črk.',
      statusWordResult: (ok, err, total) =>
        err === 0
          ? `Beseda: ${ok}/${total} pravilnih ✓`
          : `Beseda: ${ok}/${total} pravilnih, ${err} ${err === 1 ? 'napaka' : 'napak'} ✗`,
      statusGridResult: (ok, err, total) =>
        err === 0
          ? `Mreža: ${ok}/${total} pravilnih črk ✓`
          : `Mreža: ${ok}/${total} pravilnih, ${err} ${err === 1 ? 'napaka' : 'napak'} ✗`,
      statusRevealLetter: 'Razkrita 1 črka (namig).',
      statusRevealWord: 'Razkrita aktivna beseda.',
      statusSolution: 'Celotna rešitev je prikazana.',
      statusReset: 'Križanka je ponastavljena.',
      statusUndone: 'Prejšnje stanje obnovljeno.',
      statusSingleDir: (d) =>
        d === 'across' ? 'To polje pripada samo vodoravnemu geslu.' : 'To polje pripada samo navpičnemu geslu.',
      statusDirChanged: (d) => `Smer: ${d === 'across' ? 'Vodoravno' : 'Navpično'}`,
      statusWin: (t, zen) => (zen ? '✦ KRIŽANKA REŠENA (Zen način)! ✦' : `✦ KRIŽANKA REŠENA v ${t}! ✦`),
      statusPackMissing: 'Paket križank ni najden. Uporabi Naloži JSON.',
      statusLoadErr: (m) => `Napaka pri nalaganju: ${m}`,
      statusLoadedFile: (n) => `Naloženo: ${n}`,
      noClueSelected: 'Izberi celico ali geslo',
      cellAria: (r, c, num, dirLabel, ch, state) =>
        `Vrstica ${r + 1}, stolpec ${c + 1}${num ? ', številka ' + num : ''}, ${dirLabel}, ${ch ? 'črka ' + ch : 'prazno'}${state ? ', ' + state : ''}`,
      stateOk: 'pravilno',
      stateErr: 'napaka',
      stateRev: 'namig',
      packMeta: (p) =>
        `<strong>${escHtml(p.title)}</strong>${p.sourceLabel ? ' · ' + escHtml(p.sourceLabel) : ''}${p.meta && p.meta.quality != null ? ' · Q ' + Number(p.meta.quality).toFixed(2) : ''}`,
      lettersUnit: (n) => `${n} črk`,
      dictSourceLabel: (l) => (l === 'sl' ? 'cw_sl_scored.json' : 'cw_en_scored.json'),
      prevClueAria: 'Prejšnje geslo',
      nextClueAria: 'Naslednje geslo',
      toggleDirAria: 'Preklopi smer Vodoravno / Navpično'
    },
    en: {
      docTitle: 'Crossword × MDL · 8zCW | AIM³ Lab',
      titleHtml: 'Crossword <span class="accent">× MDL</span>',
      subtitle: 'Compressing thought into an interlocked grid',
      across: 'Across',
      down: 'Down',
      acrossShort: 'A',
      downShort: 'D',
      dirAcrossBtn: '↔ Across',
      dirDownBtn: '↕ Down',
      tabAcross: 'Across',
      tabDown: 'Down',
      tabMdl: 'MDL Analysis',
      statsTitle: 'Progress',
      progress: 'Filled',
      words: 'Words solved',
      errors: 'Errors',
      hints: 'Hints',
      mdlTitle: 'MDL Interlock Inspector',
      mdlCrossings: 'Crossings',
      mdlLocked: 'Locked letters',
      mdlDictCov: 'Dict coverage',
      mdlDictAvg: 'Mean dict score',
      mdlEntropy: 'Entropy H₀',
      mdlDensity: 'Crossings / word',
      mdlBreakdown: 'Word-by-word breakdown (spoiler-safe)',
      mdlColClue: 'Clue',
      mdlColWord: 'Word',
      mdlColLock: 'Cross',
      mdlColScore: 'Score',
      mdlLoadingLex: 'Loading lexicon…',
      mdlLexUnavail: 'Lexicon unavailable',
      mdlSummary: (m) =>
        `${m.whiteCells} white · ${m.blackCells} black (${(m.blackRatio * 100).toFixed(1)}%) · ${m.symmetric180 ? '180° symmetric' : 'asymmetric'} · ICI ${(m.interlockIndex * 100).toFixed(1)}%`,
      packTitle: 'Prepared Puzzles',
      filterAll: 'All',
      filterSl: 'SL',
      filterEn: 'EN',
      prevPack: '◀ Prev',
      nextPack: 'Next ▶',
      btnCheckLetter: 'Check letter',
      btnCheckWord: 'Check word',
      btnCheckAll: 'Check grid',
      btnRevealLetter: 'Reveal letter',
      btnRevealWord: 'Reveal word',
      btnSolution: 'Solution',
      btnReset: 'Reset',
      btnSave: 'Save JSON',
      btnLoad: 'Load JSON',
      btnLoadPack: 'Load pack',
      btnLoadSingle: 'Load single',
      btnUndo: 'Undo',
      btnSkipOn: 'Skip filled: ON',
      btnSkipOff: 'Skip filled: OFF',
      btnZenOn: 'Zen: ON',
      btnZenOff: 'Zen mode',
      themeToLight: '☀ Light',
      themeToDark: '☾ Dark',
      zenTimer: 'ZEN · ∞',
      helpTitle: 'Keyboard & Shortcuts',
      helpItems: [
        '<kbd>Space</kbd> or tap active cell — toggle Across / Down',
        '<kbd>Arrows</kbd> — move across grid · <kbd>Tab</kbd> / <kbd>Enter</kbd> — next clue',
        '<kbd>Backspace</kbd> — erase · Auto-skips already-filled letters'
      ],
      libraryTitle: 'Puzzle Library',
      libraryNote: 'Prepared SL and EN crossword packs plus local JSON puzzle import.',
      statusReady: (p) => `${p.title} · ready`,
      statusRestored: (p) => `${p.title} · progress restored`,
      statusEmptyCell: 'Selected cell is empty.',
      statusLetterOk: 'Letter is correct ✓',
      statusLetterErr: 'Letter is incorrect ✗',
      statusWordEmpty: 'No letters entered in the active word yet.',
      statusWordResult: (ok, err, total) =>
        err === 0
          ? `Word: ${ok}/${total} correct ✓`
          : `Word: ${ok}/${total} correct, ${err} ${err === 1 ? 'error' : 'errors'} ✗`,
      statusGridResult: (ok, err, total) =>
        err === 0
          ? `Grid: ${ok}/${total} correct letters ✓`
          : `Grid: ${ok}/${total} correct, ${err} ${err === 1 ? 'error' : 'errors'} ✗`,
      statusRevealLetter: 'Revealed 1 letter (hint).',
      statusRevealWord: 'Revealed active word.',
      statusSolution: 'Full solution revealed.',
      statusReset: 'Puzzle reset.',
      statusUndone: 'Previous state restored.',
      statusSingleDir: (d) =>
        d === 'across' ? 'This cell belongs to an Across clue only.' : 'This cell belongs to a Down clue only.',
      statusDirChanged: (d) => `Direction: ${d === 'across' ? 'Across' : 'Down'}`,
      statusWin: (t, zen) => (zen ? '✦ PUZZLE SOLVED (Zen mode)! ✦' : `✦ PUZZLE SOLVED in ${t}! ✦`),
      statusPackMissing: 'Puzzle pack not found. Use Load JSON.',
      statusLoadErr: (m) => `Load error: ${m}`,
      statusLoadedFile: (n) => `Loaded: ${n}`,
      noClueSelected: 'Select a cell or clue',
      cellAria: (r, c, num, dirLabel, ch, state) =>
        `Row ${r + 1}, column ${c + 1}${num ? ', number ' + num : ''}, ${dirLabel}, ${ch ? 'letter ' + ch : 'empty'}${state ? ', ' + state : ''}`,
      stateOk: 'correct',
      stateErr: 'error',
      stateRev: 'revealed',
      packMeta: (p) =>
        `<strong>${escHtml(p.title)}</strong>${p.sourceLabel ? ' · ' + escHtml(p.sourceLabel) : ''}${p.meta && p.meta.quality != null ? ' · Q ' + Number(p.meta.quality).toFixed(2) : ''}`,
      lettersUnit: (n) => `${n} letters`,
      dictSourceLabel: (l) => (l === 'sl' ? 'cw_sl_scored.json' : 'cw_en_scored.json'),
      prevClueAria: 'Previous clue',
      nextClueAria: 'Next clue',
      toggleDirAria: 'Toggle direction Across / Down'
    }
  };

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const $ = (id) => document.getElementById(id);

  // ─── Configuration from <body data-base="..." data-mode="..."> ───
  const bodyEl = document.body;
  const BASE = bodyEl.dataset.base || './';
  const MODE = bodyEl.dataset.mode || 'current';
  const DEFAULT_LANG = bodyEl.dataset.defaultLang === 'en' ? 'en' : 'sl';

  // ─── Runtime State ───
  let prefs = {
    lang: DEFAULT_LANG,
    theme: 'dark',
    zenMode: false,
    skipFilled: true,
    packFilter: MODE === 'viewer' ? 'all' : DEFAULT_LANG,
    activePuzzleId: '',
    lastPuzzleByLang: { sl: '', en: '' },
    mobileTab: 'across'
  };

  let allPuzzles = [];
  let filteredPuzzles = [];
  let puzzle = null;
  let playerGrid = null;
  let checkMap = {}; // "r,c" -> "ok" | "err"
  let revealedSet = new Set(); // "r,c"
  let cellEls = [];
  let selR = -1;
  let selC = -1;
  let dir = 'across';
  let activeClue = null; // { dir, num }
  let seconds = 0;
  let errorCount = 0;
  let hintsUsed = 0;
  let solved = false;
  let timerHandle = null;
  let persistTimer = null;
  let undoSnapshot = null;
  let currentMdl = null;
  let booting = true;

  // Scored dictionary cache for MDL inspector: lang -> { status, map: Map<word, {s, t, h}>, promise }
  const lexCache = {};

  function L() {
    return I18N[prefs.lang] || I18N.sl;
  }

  // ─── Storage Helpers ───
  function readStorage(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function writeStorage(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (_) {
      return false;
    }
  }

  function removeStorage(key) {
    try {
      localStorage.removeItem(key);
    } catch (_) {}
  }

  function loadPrefs() {
    const saved = readStorage(STORAGE_PREFS_KEY);
    if (saved && typeof saved === 'object') {
      if (saved.lang === 'sl' || saved.lang === 'en') prefs.lang = saved.lang;
      if (saved.theme === 'dark' || saved.theme === 'light') prefs.theme = saved.theme;
      if (typeof saved.zenMode === 'boolean') prefs.zenMode = saved.zenMode;
      if (typeof saved.skipFilled === 'boolean') prefs.skipFilled = saved.skipFilled;
      if (saved.packFilter === 'sl' || saved.packFilter === 'en' || saved.packFilter === 'all') {
        prefs.packFilter = saved.packFilter;
      }
      if (typeof saved.activePuzzleId === 'string') prefs.activePuzzleId = saved.activePuzzleId;
      if (saved.lastPuzzleByLang && typeof saved.lastPuzzleByLang === 'object') {
        prefs.lastPuzzleByLang = {
          sl: String(saved.lastPuzzleByLang.sl || ''),
          en: String(saved.lastPuzzleByLang.en || '')
        };
      }
      if (saved.mobileTab === 'across' || saved.mobileTab === 'down' || saved.mobileTab === 'mdl') {
        prefs.mobileTab = saved.mobileTab;
      }
    }
  }

  function savePrefs() {
    if (booting) return true;
    return writeStorage(STORAGE_PREFS_KEY, prefs);
  }

  function progressKey(id) {
    return STORAGE_PROG_PREFIX + String(id || 'custom');
  }

  function buildProgressSnapshot() {
    if (!puzzle || !playerGrid) return null;
    return {
      schema: '8zCW.progress.v2',
      puzzleId: puzzle.id,
      lang: puzzle.lang,
      rows: puzzle.rows,
      cols: puzzle.cols,
      playerGrid: playerGrid.map((row) => row.slice()),
      checkMap: Object.assign({}, checkMap),
      revealed: Array.from(revealedSet),
      seconds,
      errorCount,
      hintsUsed,
      solved,
      selR,
      selC,
      dir,
      updatedAt: Date.now()
    };
  }

  function persistProgressNow() {
    if (booting || !puzzle) return true;
    const snap = buildProgressSnapshot();
    const ok1 = snap ? writeStorage(progressKey(puzzle.id), snap) : true;
    const ok2 = savePrefs();
    return ok1 && ok2;
  }

  function schedulePersist() {
    if (booting) return;
    clearTimeout(persistTimer);
    persistTimer = setTimeout(persistProgressNow, 120);
  }

  // ─── Normalization of Prepared / Imported Puzzles ───
  function inferPuzzleLang(raw, fallbackLang) {
    if (raw.lang === 'sl' || raw.lang === 'en') return raw.lang;
    if (raw.meta && (raw.meta.lang === 'sl' || raw.meta.lang === 'en')) return raw.meta.lang;
    const id = String(raw.id || '').toLowerCase();
    const src = String(raw.sourceLabel || '').toLowerCase();
    if (id.includes('-sl-') || src.includes('cw_sl')) return 'sl';
    if (id.includes('en') || src.includes('cw_en') || src.includes('clean11') || src.includes('dynamic11')) return 'en';
    return fallbackLang || 'en';
  }

  function normalizePuzzle(raw, fallbackLang, fallbackIdx) {
    const rows = Number(raw.rows);
    const cols = Number(raw.cols);
    const mask = (raw.mask || []).map((row) => row.map((v) => (v ? 1 : 0)));
    const solution = (raw.solution || []).map((row, r) =>
      row.map((ch, c) => (mask[r] && mask[r][c] ? String(ch || '').toUpperCase() : ''))
    );

    const clueMap = { across: {}, down: {} };
    for (const d of ['across', 'down']) {
      const src = raw.clueMap && raw.clueMap[d] ? raw.clueMap[d] : {};
      for (const [num, cl] of Object.entries(src)) {
        const cells = Array.isArray(cl.cells) ? cl.cells.map(([rr, cc]) => [Number(rr), Number(cc)]) : [];
        const first = cells[0] || [Number(cl.r || 0), Number(cl.c || 0)];
        const word = String(
          cl.word || cl.answer || cells.map(([rr, cc]) => (solution[rr] ? solution[rr][cc] : '')).join('')
        ).toUpperCase();
        clueMap[d][String(num)] = {
          num: cl.num != null ? Number(cl.num) : Number(num),
          r: cl.r != null ? Number(cl.r) : first[0],
          c: cl.c != null ? Number(cl.c) : first[1],
          len: cl.len != null ? Number(cl.len) : cells.length || word.length,
          text: String(cl.text || cl.clue || '…'),
          word,
          cells,
          score: cl.score != null ? Number(cl.score) : null
        };
      }
    }

    const numAssigned = Object.assign({}, raw.numAssigned || {});
    if (!Object.keys(numAssigned).length) {
      for (const d of ['across', 'down']) {
        for (const [num, cl] of Object.entries(clueMap[d])) {
          if (cl.cells.length) {
            const [rr, cc] = cl.cells[0];
            numAssigned[`${rr},${cc}`] = Number(num);
          }
        }
      }
    }

    const pLang = inferPuzzleLang(raw, fallbackLang);
    const id = String(raw.id || `cw-${pLang}-${rows}x${cols}-${fallbackIdx || 0}`);
    const initialPlayer = Array.isArray(raw.playerGrid)
      ? raw.playerGrid.map((row, r) =>
          row.map((ch, c) => (mask[r] && mask[r][c] ? String(ch || '').toUpperCase() : ''))
        )
      : null;

    return {
      id,
      lang: pLang,
      title: String(raw.title || `${rows}×${cols} ${pLang.toUpperCase()}`),
      rows,
      cols,
      mask,
      solution,
      clueMap,
      numAssigned,
      sourceLabel: String(raw.sourceLabel || ''),
      meta: raw.meta || {},
      initialPlayer
    };
  }

  // ─── Theme & Presentation ───
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', prefs.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', prefs.theme === 'light' ? '#f3f6fb' : '#070b14');
    const btn = $('btnTheme');
    if (btn) {
      btn.textContent = prefs.theme === 'dark' ? L().themeToLight : L().themeToDark;
      btn.setAttribute('aria-pressed', String(prefs.theme === 'light'));
    }
  }

  function toggleTheme() {
    prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    savePrefs();
  }

  function forcedAppView() {
    return new URLSearchParams(window.location.search).get('view') === 'app';
  }

  function applyPresentation() {
    const app = MODE === 'lab' && forcedAppView();
    bodyEl.classList.toggle('force-app', app);
    bodyEl.classList.toggle('tab-across', prefs.mobileTab === 'across');
    bodyEl.classList.toggle('tab-down', prefs.mobileTab === 'down');
    bodyEl.classList.toggle('tab-mdl', prefs.mobileTab === 'mdl');

    document.querySelectorAll('.cw-mobile-tabs .btn').forEach((btn) => {
      const active = btn.dataset.tab === prefs.mobileTab;
      btn.setAttribute('aria-pressed', String(active));
      btn.classList.toggle('cyan', active);
    });

    if (MODE === 'lab') {
      document.querySelectorAll('.channel-link').forEach((a) => a.classList.remove('channel-active'));
      const activeChan = document.querySelector(`.channel-link[data-channel="${app ? 'app' : 'lab'}"]`);
      if (activeChan) activeChan.classList.add('channel-active');
    }

    if (puzzle) setCellSize(puzzle.cols, puzzle.rows);
  }

  function setMobileTab(tab) {
    if (tab !== 'across' && tab !== 'down' && tab !== 'mdl') return;
    prefs.mobileTab = tab;
    applyPresentation();
    savePrefs();
  }

  // ─── Dynamic Cell Sizing (Guarantees overflowX === 0 on 390×844 & Crisp Desktop) ───
  function setCellSize(cols, rows) {
    const app = MODE === 'lab' && forcedAppView() && window.innerWidth > 720;
    const vw = app ? 430 : window.innerWidth;
    const vh = window.innerHeight;
    const isNarrow = vw <= 1080 || app;

    // Reserve exact horizontal padding + grid-wrap padding + border so grid NEVER overflows horizontally
    const availW = isNarrow ? Math.max(240, vw - 36) : Math.min(540, Math.floor(vw * 0.39));
    const availH = isNarrow ? Math.floor(vh * 0.52) : Math.floor(vh * 0.62);

    const byW = Math.floor(availW / cols);
    const byH = Math.floor(availH / Math.max(rows || cols, cols));
    let sz = Math.min(byW, byH, isNarrow ? 54 : 58);
    sz = Math.max(sz, Math.min(byW, 28));
    // Hard clamp to never exceed availW
    if (sz * cols > availW) {
      sz = Math.floor(availW / cols);
    }
    document.documentElement.style.setProperty('--cell-size', `${Math.max(24, sz)}px`);
  }

  // ─── Status & ARIA Live Announcements ───
  function setStatus(msg, tone, withUndo) {
    const bar = $('statusBar');
    const txt = $('statusText');
    const undoBtn = $('btnUndo');
    if (txt) txt.textContent = msg;
    if (bar) bar.className = 'cw-status-bar' + (tone ? ' ' + tone : '');
    if (undoBtn) {
      undoBtn.classList.toggle('visible', !!withUndo && !!undoSnapshot);
      undoBtn.textContent = L().btnUndo;
    }
    const live = $('cwLive');
    if (live && msg) {
      live.textContent = '';
      requestAnimationFrame(() => {
        live.textContent = msg;
      });
    }
  }

  // ─── Timer & Zen Mode ───
  function fmtTime(s) {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function renderTimer() {
    const el = $('timer');
    const btnZen = $('btnZen');
    if (el) {
      el.textContent = prefs.zenMode ? L().zenTimer : fmtTime(seconds);
      el.classList.toggle('zen', prefs.zenMode);
    }
    if (btnZen) {
      btnZen.textContent = prefs.zenMode ? L().btnZenOn : L().btnZenOff;
      btnZen.setAttribute('aria-pressed', String(prefs.zenMode));
      btnZen.classList.toggle('green', prefs.zenMode);
    }
  }

  function stopTimer() {
    if (timerHandle) {
      clearInterval(timerHandle);
      timerHandle = null;
    }
  }

  function startTimer() {
    stopTimer();
    renderTimer();
    if (solved || prefs.zenMode) return;
    timerHandle = setInterval(() => {
      if (solved || prefs.zenMode || document.visibilityState === 'hidden') return;
      seconds += 1;
      renderTimer();
      if (seconds % 10 === 0) schedulePersist();
    }, 1000);
  }

  function toggleZen() {
    prefs.zenMode = !prefs.zenMode;
    renderTimer();
    if (prefs.zenMode) stopTimer();
    else startTimer();
    savePrefs();
  }

  // ─── Word & Slot Helpers ───
  function getWordCells(r, c, d) {
    if (!puzzle || r < 0 || c < 0 || !puzzle.mask[r]?.[c]) return [];
    const cl = findClueObjForCell(r, c, d);
    if (cl && cl.cells.length) return cl.cells;
    const cells = [];
    if (d === 'across') {
      let sc = c;
      while (sc > 0 && puzzle.mask[r][sc - 1]) sc--;
      for (let cc = sc; cc < puzzle.cols && puzzle.mask[r][cc]; cc++) cells.push([r, cc]);
    } else {
      let sr = r;
      while (sr > 0 && puzzle.mask[sr - 1]?.[c]) sr--;
      for (let rr = sr; rr < puzzle.rows && puzzle.mask[rr]?.[c]; rr++) cells.push([rr, c]);
    }
    return cells.length >= 2 ? cells : [];
  }

  function findClueNumForCell(r, c, d) {
    if (!puzzle?.clueMap?.[d]) return null;
    for (const [num, cl] of Object.entries(puzzle.clueMap[d])) {
      if (cl.cells.some(([cr, cc]) => cr === r && cc === c)) return Number(num);
    }
    return null;
  }

  function findClueObjForCell(r, c, d) {
    const n = findClueNumForCell(r, c, d);
    return n != null ? puzzle.clueMap[d][String(n)] : null;
  }

  function orderedClues() {
    const list = [];
    if (!puzzle) return list;
    for (const d of ['across', 'down']) {
      const nums = Object.keys(puzzle.clueMap[d] || {})
        .map(Number)
        .sort((a, b) => a - b);
      for (const n of nums) {
        list.push({ dir: d, num: n, clue: puzzle.clueMap[d][String(n)] });
      }
    }
    return list;
  }

  // ─── Grid Rendering & Mobile Visibility Guarantee ───
  function buildGridDOM() {
    const grid = $('grid');
    if (!grid || !puzzle) return;
    grid.innerHTML = '';
    grid.style.gridTemplateColumns = `repeat(${puzzle.cols}, var(--cell-size))`;
    grid.style.gridTemplateRows = `repeat(${puzzle.rows}, var(--cell-size))`;
    grid.setAttribute('aria-rowcount', String(puzzle.rows));
    grid.setAttribute('aria-colcount', String(puzzle.cols));
    cellEls = Array.from({ length: puzzle.rows }, () => Array(puzzle.cols).fill(null));

    for (let r = 0; r < puzzle.rows; r++) {
      for (let c = 0; c < puzzle.cols; c++) {
        const isWhite = !!puzzle.mask[r][c];
        const cell = document.createElement('div');
        cell.className = 'cw-cell' + (isWhite ? '' : ' black');
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);
        cell.setAttribute('role', 'gridcell');
        cell.setAttribute('aria-rowindex', String(r + 1));
        cell.setAttribute('aria-colindex', String(c + 1));

        if (isWhite) {
          cell.tabIndex = -1;
          const num = puzzle.numAssigned[`${r},${c}`];
          if (num != null) {
            const ns = document.createElement('span');
            ns.className = 'clue-num';
            ns.setAttribute('aria-hidden', 'true');
            ns.textContent = String(num);
            cell.appendChild(ns);
          }
          const ls = document.createElement('span');
          ls.className = 'cell-letter';
          ls.setAttribute('aria-hidden', 'true');
          cell.appendChild(ls);

          cell.addEventListener('click', (ev) => {
            ev.preventDefault();
            onCellActivate(r, c, true);
          });
        } else {
          cell.setAttribute('aria-hidden', 'true');
        }

        cellEls[r][c] = cell;
        grid.appendChild(cell);
      }
    }
    renderGrid();
  }

  function renderGrid() {
    if (!puzzle) return;
    const wc = getWordCells(selR, selC, dir);
    const wordSet = new Set(wc.map(([r, c]) => `${r},${c}`));
    const tr = L();
    const dirLabel = dir === 'across' ? tr.across : tr.down;

    for (let r = 0; r < puzzle.rows; r++) {
      for (let c = 0; c < puzzle.cols; c++) {
        if (!puzzle.mask[r][c]) continue;
        const cell = cellEls[r]?.[c];
        if (!cell) continue;
        const key = `${r},${c}`;
        const ch = playerGrid[r][c] || '';
        const isSel = r === selR && c === selC;
        const isWord = !isSel && wordSet.has(key);
        const ck = checkMap[key] || '';
        const isRev = revealedSet.has(key);

        cell.classList.toggle('selected', isSel);
        cell.classList.toggle('word-highlight', isWord);
        cell.classList.toggle('cell-ok', ck === 'ok' && !isRev);
        cell.classList.toggle('cell-err', ck === 'err');
        cell.classList.toggle('cell-revealed', isRev);

        cell.tabIndex = isSel ? 0 : -1;
        cell.setAttribute('aria-selected', String(isSel));

        const num = puzzle.numAssigned[key] || null;
        const stateText = isRev ? tr.stateRev : ck === 'ok' ? tr.stateOk : ck === 'err' ? tr.stateErr : '';
        cell.setAttribute('aria-label', tr.cellAria(r, c, num, dirLabel, ch, stateText));

        const ls = cell.querySelector('.cell-letter');
        if (ls) ls.textContent = ch;
      }
    }
    positionKeyboardBridge();
  }

  function positionKeyboardBridge() {
    const kb = $('cwKeyCapture');
    const wrap = $('gridWrap');
    if (!kb || !wrap || selR < 0 || selC < 0) return;
    const cell = cellEls[selR]?.[selC];
    if (!cell) return;
    kb.style.top = `${cell.offsetTop}px`;
    kb.style.left = `${cell.offsetLeft}px`;
  }

  function focusKeyboardBridge() {
    const kb = $('cwKeyCapture');
    if (!kb) return;
    positionKeyboardBridge();
    try {
      kb.focus({ preventScroll: true });
    } catch (_) {
      kb.focus();
    }
  }

  function ensureActiveCellVisible() {
    if (selR < 0 || selC < 0) return;
    const cell = cellEls[selR]?.[selC];
    if (!cell) return;
    const sticky = $('stickyClueBar');
    const stickyBottom = sticky ? sticky.getBoundingClientRect().bottom : 0;
    const vpHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    const rect = cell.getBoundingClientRect();
    const marginTop = Math.max(stickyBottom + 10, 68);
    const marginBottom = vpHeight - 16;

    if (rect.top < marginTop || rect.bottom > marginBottom) {
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const targetDelta = rect.top < marginTop ? rect.top - marginTop - 8 : rect.bottom - marginBottom + 16;
      window.scrollBy({ top: targetDelta, behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  // ─── Sticky Clue Bar & Clue Lists ───
  function buildClueLists() {
    for (const d of ['across', 'down']) {
      const host = $(d === 'across' ? 'cluesAcross' : 'cluesDown');
      if (!host) continue;
      host.innerHTML = '';
      if (!puzzle?.clueMap?.[d]) continue;
      const nums = Object.keys(puzzle.clueMap[d])
        .map(Number)
        .sort((a, b) => a - b);
      for (const n of nums) {
        const cl = puzzle.clueMap[d][String(n)];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'clue-item';
        btn.id = `clue_${d}_${n}`;
        btn.dataset.dir = d;
        btn.dataset.num = String(n);
        btn.innerHTML = `<span class="clue-num-label">${n}.</span><span class="clue-text">${escHtml(cl.text)}</span><span class="clue-len">(${cl.len})</span>`;
        btn.addEventListener('click', () => {
          dir = d;
          const firstEmpty = cl.cells.find(([rr, cc]) => !playerGrid[rr][cc]);
          const [tr, tc] = firstEmpty || cl.cells[0];
          selectCell(tr, tc, d, true);
        });
        host.appendChild(btn);
      }
    }
    updateClueHighlightsAndSolved();
  }

  function updateStickyClueBar() {
    const tagEl = $('stickyClueTag');
    const textEl = $('stickyClueText');
    const dirBtn = $('btnToggleDir');
    const tr = L();

    if (dirBtn) {
      dirBtn.textContent = dir === 'across' ? tr.dirAcrossBtn : tr.dirDownBtn;
      dirBtn.setAttribute('aria-label', tr.toggleDirAria);
    }

    if (!activeClue || !puzzle?.clueMap?.[activeClue.dir]?.[String(activeClue.num)]) {
      if (tagEl) tagEl.textContent = '—';
      if (textEl) textEl.textContent = tr.noClueSelected;
      return;
    }
    const cl = puzzle.clueMap[activeClue.dir][String(activeClue.num)];
    const shortDir = activeClue.dir === 'across' ? tr.acrossShort : tr.downShort;
    const fullDir = activeClue.dir === 'across' ? tr.across : tr.down;
    if (tagEl) tagEl.textContent = `${activeClue.num}${shortDir} · ${fullDir} (${tr.lettersUnit(cl.len)})`;
    if (textEl) textEl.textContent = cl.text;
  }

  function updateClueHighlightsAndSolved() {
    if (!puzzle) return;
    let totalWords = 0;
    let solvedWords = 0;

    for (const d of ['across', 'down']) {
      for (const [num, cl] of Object.entries(puzzle.clueMap[d] || {})) {
        totalWords += 1;
        const isSolved = cl.cells.every(([r, c]) => playerGrid[r][c] === puzzle.solution[r][c]);
        if (isSolved) solvedWords += 1;
        const el = $(`clue_${d}_${num}`);
        if (el) {
          const isAct = activeClue && activeClue.dir === d && activeClue.num === Number(num);
          el.classList.toggle('active', !!isAct);
          el.classList.toggle('solved', isSolved);
          el.setAttribute('aria-current', isAct ? 'true' : 'false');
        }
      }
    }

    let filled = 0;
    let totalWhite = 0;
    for (let r = 0; r < puzzle.rows; r++) {
      for (let c = 0; c < puzzle.cols; c++) {
        if (puzzle.mask[r][c]) {
          totalWhite += 1;
          if (playerGrid[r][c]) filled += 1;
        }
      }
    }
    const pct = totalWhite ? Math.round((filled / totalWhite) * 100) : 0;

    if ($('mProgress')) $('mProgress').textContent = `${pct}%`;
    if ($('barProgress')) $('barProgress').style.width = `${pct}%`;
    if ($('mWords')) $('mWords').textContent = `${solvedWords} / ${totalWords}`;
    if ($('barWords')) $('barWords').style.width = totalWords ? `${Math.round((solvedWords / totalWords) * 100)}%` : '0%';
    if ($('mErrors')) $('mErrors').textContent = String(errorCount);
    if ($('mHints')) $('mHints').textContent = String(hintsUsed);
  }

  // ─── Selection & Smart Navigation ───
  function selectCell(r, c, forcedDir, focusBridge) {
    if (!puzzle || !puzzle.mask[r]?.[c]) return;
    selR = r;
    selC = c;
    if (forcedDir === 'across' || forcedDir === 'down') dir = forcedDir;

    let num = findClueNumForCell(r, c, dir);
    if (num == null) {
      const other = dir === 'across' ? 'down' : 'across';
      const altNum = findClueNumForCell(r, c, other);
      if (altNum != null) {
        dir = other;
        num = altNum;
      }
    }
    activeClue = num != null ? { dir, num } : null;

    renderGrid();
    updateStickyClueBar();
    updateClueHighlightsAndSolved();

    if (activeClue) {
      const clueEl = $(`clue_${activeClue.dir}_${activeClue.num}`);
      if (clueEl && clueEl.offsetParent !== null) {
        clueEl.scrollIntoView({ block: 'nearest' });
      }
    }
    if (focusBridge) {
      focusKeyboardBridge();
      ensureActiveCellVisible();
    }
    schedulePersist();
  }

  function onCellActivate(r, c, fromPointer) {
    if (!puzzle || !puzzle.mask[r]?.[c]) return;
    if (r === selR && c === selC) {
      toggleDirection(fromPointer);
      return;
    }
    selectCell(r, c, null, fromPointer);
  }

  function toggleDirection(focusBridge) {
    if (!puzzle || selR < 0 || selC < 0) return;
    const other = dir === 'across' ? 'down' : 'across';
    const altNum = findClueNumForCell(selR, selC, other);
    if (altNum != null) {
      dir = other;
      activeClue = { dir, num: altNum };
      renderGrid();
      updateStickyClueBar();
      updateClueHighlightsAndSolved();
      setStatus(L().statusDirChanged(dir), 'info', false);
      schedulePersist();
    } else {
      setStatus(L().statusSingleDir(dir), '', false);
    }
    if (focusBridge) {
      focusKeyboardBridge();
      ensureActiveCellVisible();
    }
  }

  function jumpClue(delta) {
    const list = orderedClues();
    if (!list.length) return;
    let idx = activeClue ? list.findIndex((x) => x.dir === activeClue.dir && x.num === activeClue.num) : -1;
    idx = (idx + delta + list.length) % list.length;
    const target = list[idx];
    const firstEmpty = target.clue.cells.find(([r, c]) => !playerGrid[r][c]);
    const [r, c] = firstEmpty || target.clue.cells[0];
    selectCell(r, c, target.dir, true);
  }

  function advanceAfterType() {
    const cells = getWordCells(selR, selC, dir);
    if (!cells.length) return;
    const idx = cells.findIndex(([r, c]) => r === selR && c === selC);
    if (idx < 0) return;

    if (prefs.skipFilled) {
      // 1) Next empty cell after cursor inside the current word
      for (let i = idx + 1; i < cells.length; i++) {
        const [rr, cc] = cells[i];
        if (!playerGrid[rr][cc]) {
          selectCell(rr, cc, dir, false);
          return;
        }
      }
      // 2) Earlier empty cell in the same word (wrapping inside word)
      for (let i = 0; i < idx; i++) {
        const [rr, cc] = cells[i];
        if (!playerGrid[rr][cc]) {
          selectCell(rr, cc, dir, false);
          return;
        }
      }
    }
    // 3) Plain step forward inside word
    if (idx + 1 < cells.length) {
      const [rr, cc] = cells[idx + 1];
      selectCell(rr, cc, dir, false);
    }
  }

  function retreatInWord() {
    const cells = getWordCells(selR, selC, dir);
    const idx = cells.findIndex(([r, c]) => r === selR && c === selC);
    if (idx > 0) {
      const [rr, cc] = cells[idx - 1];
      selectCell(rr, cc, dir, false);
      return true;
    }
    return false;
  }

  function moveArrow(dr, dc) {
    if (!puzzle || selR < 0 || selC < 0) return;
    const axisDir = dr !== 0 ? 'down' : 'across';
    let r = selR + dr;
    let c = selC + dc;
    while (r >= 0 && r < puzzle.rows && c >= 0 && c < puzzle.cols) {
      if (puzzle.mask[r][c]) {
        const hasAxis = findClueNumForCell(r, c, axisDir) != null;
        selectCell(r, c, hasAxis ? axisDir : null, true);
        return;
      }
      r += dr;
      c += dc;
    }
  }

  // ─── Letter Entry, Deletion & Win Detection ───
  function handleLetterInput(rawChar) {
    if (!puzzle || solved || selR < 0 || selC < 0) return;
    const ch = String(rawChar || '').toUpperCase();
    if (!LETTER_RE.test(ch)) return;

    const key = `${selR},${selC}`;
    playerGrid[selR][selC] = ch;
    delete checkMap[key];
    revealedSet.delete(key);

    renderGrid();
    advanceAfterType();
    updateClueHighlightsAndSolved();
    renderMdlWordTable();
    checkWin();
    persistProgressNow();
  }

  function handleBackspace(isForwardDelete) {
    if (!puzzle || solved || selR < 0 || selC < 0) return;
    const key = `${selR},${selC}`;
    if (playerGrid[selR][selC]) {
      playerGrid[selR][selC] = '';
      delete checkMap[key];
      revealedSet.delete(key);
    } else if (!isForwardDelete && retreatInWord()) {
      const pKey = `${selR},${selC}`;
      playerGrid[selR][selC] = '';
      delete checkMap[pKey];
      revealedSet.delete(pKey);
    }
    renderGrid();
    updateClueHighlightsAndSolved();
    renderMdlWordTable();
    persistProgressNow();
  }

  function checkWin() {
    if (!puzzle || solved) return;
    for (let r = 0; r < puzzle.rows; r++) {
      for (let c = 0; c < puzzle.cols; c++) {
        if (puzzle.mask[r][c] && playerGrid[r][c] !== puzzle.solution[r][c]) return;
      }
    }
    solved = true;
    stopTimer();
    for (let r = 0; r < puzzle.rows; r++) {
      for (let c = 0; c < puzzle.cols; c++) {
        if (puzzle.mask[r][c]) checkMap[`${r},${c}`] = 'ok';
      }
    }
    renderGrid();
    updateClueHighlightsAndSolved();
    renderMdlWordTable();
    setStatus(L().statusWin(fmtTime(seconds), prefs.zenMode), 'win', false);
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      let delay = 0;
      for (let r = 0; r < puzzle.rows; r++) {
        for (let c = 0; c < puzzle.cols; c++) {
          const el = cellEls[r]?.[c];
          if (el && puzzle.mask[r][c]) {
            const d = delay;
            setTimeout(() => el.classList.add('win-anim'), d);
            delay += 16;
          }
        }
      }
    }
    persistProgressNow();
  }

  // ─── Check & Reveal Actions ───
  function checkLetter() {
    if (!puzzle || selR < 0 || selC < 0) return;
    const key = `${selR},${selC}`;
    const val = playerGrid[selR][selC];
    if (!val) {
      setStatus(L().statusEmptyCell, '', false);
      return;
    }
    if (val === puzzle.solution[selR][selC]) {
      checkMap[key] = 'ok';
      setStatus(L().statusLetterOk, 'ok', false);
    } else {
      if (checkMap[key] !== 'err') errorCount += 1;
      checkMap[key] = 'err';
      setStatus(L().statusLetterErr, 'err', false);
    }
    renderGrid();
    updateClueHighlightsAndSolved();
    persistProgressNow();
    focusKeyboardBridge();
  }

  function checkWord() {
    if (!puzzle || selR < 0 || selC < 0) return;
    const cells = getWordCells(selR, selC, dir);
    if (!cells.length) return;
    let filled = 0;
    let ok = 0;
    let err = 0;
    for (const [r, c] of cells) {
      const val = playerGrid[r][c];
      if (!val) continue;
      filled += 1;
      const key = `${r},${c}`;
      if (val === puzzle.solution[r][c]) {
        checkMap[key] = 'ok';
        ok += 1;
      } else {
        if (checkMap[key] !== 'err') errorCount += 1;
        checkMap[key] = 'err';
        err += 1;
      }
    }
    renderGrid();
    updateClueHighlightsAndSolved();
    if (filled === 0) {
      setStatus(L().statusWordEmpty, '', false);
    } else {
      setStatus(L().statusWordResult(ok, err, cells.length), err === 0 ? 'ok' : 'err', false);
    }
    persistProgressNow();
    focusKeyboardBridge();
  }

  function checkAll() {
    if (!puzzle) return;
    let total = 0;
    let ok = 0;
    let err = 0;
    for (let r = 0; r < puzzle.rows; r++) {
      for (let c = 0; c < puzzle.cols; c++) {
        if (!puzzle.mask[r][c]) continue;
        total += 1;
        const val = playerGrid[r][c];
        if (!val) continue;
        const key = `${r},${c}`;
        if (val === puzzle.solution[r][c]) {
          checkMap[key] = 'ok';
          ok += 1;
        } else {
          if (checkMap[key] !== 'err') errorCount += 1;
          checkMap[key] = 'err';
          err += 1;
        }
      }
    }
    renderGrid();
    updateClueHighlightsAndSolved();
    if (ok === total && err === 0) {
      checkWin();
    } else {
      setStatus(L().statusGridResult(ok, err, total), err === 0 ? 'ok' : 'err', false);
    }
    persistProgressNow();
  }

  function revealLetter() {
    if (!puzzle || selR < 0 || selC < 0) return;
    const key = `${selR},${selC}`;
    const sol = puzzle.solution[selR][selC];
    if (playerGrid[selR][selC] !== sol) {
      playerGrid[selR][selC] = sol;
      revealedSet.add(key);
      checkMap[key] = 'ok';
      hintsUsed += 1;
    }
    renderGrid();
    advanceAfterType();
    updateClueHighlightsAndSolved();
    renderMdlWordTable();
    setStatus(L().statusRevealLetter, 'info', false);
    checkWin();
    persistProgressNow();
    focusKeyboardBridge();
  }

  function revealWord() {
    if (!puzzle || selR < 0 || selC < 0) return;
    const cells = getWordCells(selR, selC, dir);
    for (const [r, c] of cells) {
      const sol = puzzle.solution[r][c];
      const key = `${r},${c}`;
      if (playerGrid[r][c] !== sol) {
        playerGrid[r][c] = sol;
        revealedSet.add(key);
        checkMap[key] = 'ok';
        hintsUsed += 1;
      }
    }
    renderGrid();
    updateClueHighlightsAndSolved();
    renderMdlWordTable();
    setStatus(L().statusRevealWord, 'info', false);
    checkWin();
    persistProgressNow();
    focusKeyboardBridge();
  }

  function revealAll() {
    if (!puzzle) return;
    undoSnapshot = buildProgressSnapshot();
    for (let r = 0; r < puzzle.rows; r++) {
      for (let c = 0; c < puzzle.cols; c++) {
        if (!puzzle.mask[r][c]) continue;
        const key = `${r},${c}`;
        if (playerGrid[r][c] !== puzzle.solution[r][c]) {
          revealedSet.add(key);
        }
        playerGrid[r][c] = puzzle.solution[r][c];
        checkMap[key] = 'ok';
      }
    }
    solved = true;
    stopTimer();
    renderGrid();
    updateClueHighlightsAndSolved();
    renderMdlWordTable();
    setStatus(L().statusSolution, 'info', true);
    persistProgressNow();
  }

  function resetPuzzle() {
    if (!puzzle) return;
    undoSnapshot = buildProgressSnapshot();
    playerGrid = Array.from({ length: puzzle.rows }, () => Array(puzzle.cols).fill(''));
    checkMap = {};
    revealedSet = new Set();
    seconds = 0;
    errorCount = 0;
    hintsUsed = 0;
    solved = false;
    removeStorage(progressKey(puzzle.id));
    renderGrid();
    updateClueHighlightsAndSolved();
    renderMdlWordTable();
    startTimer();
    setStatus(L().statusReset, 'info', true);
    selectFirstWhiteCell(false);
  }

  function undoDestructiveAction() {
    if (!undoSnapshot || !puzzle || undoSnapshot.puzzleId !== puzzle.id) return;
    const s = undoSnapshot;
    undoSnapshot = null;
    playerGrid = s.playerGrid.map((row) => row.slice());
    checkMap = Object.assign({}, s.checkMap || {});
    revealedSet = new Set(Array.isArray(s.revealed) ? s.revealed : []);
    seconds = Number(s.seconds || 0);
    errorCount = Number(s.errorCount || 0);
    hintsUsed = Number(s.hintsUsed || 0);
    solved = !!s.solved;
    renderGrid();
    updateClueHighlightsAndSolved();
    renderMdlWordTable();
    startTimer();
    setStatus(L().statusUndone, 'ok', false);
    persistProgressNow();
  }

  // ─── Deterministic Local MDL Interlock & Scored Lexicon Inspector ───
  function computeStructuralMDL(p) {
    const R = p.rows;
    const C = p.cols;
    let whiteCells = 0;
    let symmetric180 = true;
    const letterFreq = {};

    for (let r = 0; r < R; r++) {
      for (let c = 0; c < C; c++) {
        if (p.mask[r][c] !== p.mask[R - 1 - r][C - 1 - c]) symmetric180 = false;
        if (p.mask[r][c]) {
          whiteCells += 1;
          const ch = p.solution[r][c] || '';
          if (ch) letterFreq[ch] = (letterFreq[ch] || 0) + 1;
        }
      }
    }
    const blackCells = R * C - whiteCells;
    const blackRatio = blackCells / Math.max(1, R * C);

    // Count how many words cover each cell
    const cellCov = {};
    const wordEntries = [];
    for (const d of ['across', 'down']) {
      const nums = Object.keys(p.clueMap[d] || {})
        .map(Number)
        .sort((a, b) => a - b);
      for (const n of nums) {
        const cl = p.clueMap[d][String(n)];
        for (const [rr, cc] of cl.cells) {
          const k = `${rr},${cc}`;
          cellCov[k] = (cellCov[k] || 0) + 1;
        }
        wordEntries.push({
          dir: d,
          num: n,
          word: cl.word,
          len: cl.cells.length,
          cells: cl.cells,
          metaScore: cl.score,
          dictScore: null,
          dictHinted: false,
          inDict: false,
          crossings: 0
        });
      }
    }

    let lockedCells = 0;
    for (const cnt of Object.values(cellCov)) {
      if (cnt >= 2) lockedCells += 1;
    }
    let totalLetterSlots = 0;
    for (const w of wordEntries) {
      totalLetterSlots += w.len;
      let x = 0;
      for (const [rr, cc] of w.cells) {
        if ((cellCov[`${rr},${cc}`] || 0) >= 2) x += 1;
      }
      w.crossings = x;
    }

    const totalWords = wordEntries.length;
    const lockedRatio = whiteCells ? lockedCells / whiteCells : 0;
    const avgCrossingsPerWord = totalWords ? (2 * lockedCells) / totalWords : 0;
    const interlockIndex = totalLetterSlots ? (2 * lockedCells) / totalLetterSlots : 0;

    // 0-order Shannon entropy H0 (bits / letter)
    let entropy = 0;
    for (const cnt of Object.values(letterFreq)) {
      const pr = cnt / Math.max(1, whiteCells);
      entropy -= pr * Math.log2(pr);
    }

    return {
      puzzleId: p.id,
      lang: p.lang,
      rows: R,
      cols: C,
      whiteCells,
      blackCells,
      blackRatio,
      lockedCells,
      lockedRatio,
      totalWords,
      totalLetterSlots,
      avgCrossingsPerWord,
      interlockIndex,
      symmetric180,
      entropy,
      uniqueLetters: Object.keys(letterFreq).length,
      wordEntries,
      lexStatus: 'loading',
      matchedWords: 0,
      hintedWords: 0,
      dictCoverage: null,
      meanDictScore: null,
      minDictScore: null,
      maxDictScore: null
    };
  }

  async function loadScoredLexicon(langCode) {
    const code = langCode === 'sl' ? 'sl' : 'en';
    if (lexCache[code]?.status === 'ready') return lexCache[code].map;
    if (lexCache[code]?.promise) return lexCache[code].promise;

    const url = `${BASE}cw_${code}_scored.json`;
    const promise = (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const map = new Map();
        const wordsObj = data && data.words ? data.words : {};
        for (const arr of Object.values(wordsObj)) {
          if (!Array.isArray(arr)) continue;
          for (const item of arr) {
            const w = String(item.w || '').toUpperCase();
            if (!w) continue;
            const s = Number(item.s || 0);
            const prev = map.get(w);
            if (!prev || s > prev.s) {
              map.set(w, { s, t: Number(item.t || 1), h: !!item.h });
            }
          }
        }
        lexCache[code] = { status: 'ready', map };
        return map;
      } catch (err) {
        console.warn('Scored lexicon load failed:', url, err);
        lexCache[code] = { status: 'error', map: null };
        return null;
      }
    })();

    lexCache[code] = { status: 'loading', map: null, promise };
    return promise;
  }

  async function computeAndRenderMDL(p) {
    const mdl = computeStructuralMDL(p);
    currentMdl = mdl;
    renderMdlPanel();

    const lexMap = await loadScoredLexicon(p.lang);
    if (!currentMdl || currentMdl.puzzleId !== p.id) return;

    if (!lexMap) {
      mdl.lexStatus = 'error';
      renderMdlPanel();
      return;
    }

    let matched = 0;
    let hinted = 0;
    let sumScore = 0;
    let minScore = Infinity;
    let maxScore = -Infinity;

    for (const w of mdl.wordEntries) {
      const rec = lexMap.get(w.word);
      if (rec) {
        w.inDict = true;
        w.dictScore = rec.s;
        w.dictHinted = rec.h;
        matched += 1;
        if (rec.h) hinted += 1;
        sumScore += rec.s;
        if (rec.s < minScore) minScore = rec.s;
        if (rec.s > maxScore) maxScore = rec.s;
      }
    }

    mdl.lexStatus = 'ready';
    mdl.matchedWords = matched;
    mdl.hintedWords = hinted;
    mdl.dictCoverage = mdl.totalWords ? matched / mdl.totalWords : 0;
    mdl.meanDictScore = matched ? sumScore / matched : null;
    mdl.minDictScore = matched ? minScore : null;
    mdl.maxDictScore = matched ? maxScore : null;

    renderMdlPanel();
  }

  function renderMdlPanel() {
    const m = currentMdl;
    const tr = L();
    if (!m) return;

    if ($('mdlSummaryLine')) $('mdlSummaryLine').textContent = tr.mdlSummary(m);
    if ($('mdlValCrossings')) $('mdlValCrossings').textContent = `${m.lockedCells} / ${m.whiteCells}`;
    if ($('mdlValLocked')) $('mdlValLocked').textContent = `${(m.lockedRatio * 100).toFixed(1)}%`;
    if ($('mdlBarLocked')) $('mdlBarLocked').style.width = `${Math.round(m.lockedRatio * 100)}%`;
    if ($('mdlValDensity')) $('mdlValDensity').textContent = m.avgCrossingsPerWord.toFixed(2);
    if ($('mdlValEntropy')) $('mdlValEntropy').textContent = `${m.entropy.toFixed(3)} b`;

    if ($('mdlValDictCov')) {
      if (m.lexStatus === 'ready') {
        $('mdlValDictCov').textContent = `${Math.round(m.dictCoverage * 100)}% (${m.matchedWords}/${m.totalWords})`;
      } else if (m.lexStatus === 'loading') {
        $('mdlValDictCov').textContent = tr.mdlLoadingLex;
      } else {
        $('mdlValDictCov').textContent = tr.mdlLexUnavail;
      }
    }
    if ($('mdlBarDictCov')) {
      $('mdlBarDictCov').style.width = m.lexStatus === 'ready' ? `${Math.round(m.dictCoverage * 100)}%` : '0%';
    }
    if ($('mdlValDictAvg')) {
      if (m.lexStatus === 'ready' && m.meanDictScore != null) {
        $('mdlValDictAvg').textContent = `${m.meanDictScore.toFixed(1)} / 100`;
      } else if (m.lexStatus === 'loading') {
        $('mdlValDictAvg').textContent = '…';
      } else {
        $('mdlValDictAvg').textContent = '—';
      }
    }
    if ($('mdlSubDict')) {
      if (m.lexStatus === 'ready' && m.minDictScore != null) {
        $('mdlSubDict').textContent = `${tr.dictSourceLabel(m.lang)} · ${m.minDictScore}–${m.maxDictScore}`;
      } else {
        $('mdlSubDict').textContent = tr.dictSourceLabel(m.lang);
      }
    }

    // Arena / structural tags
    const tagsHost = $('mdlTags');
    if (tagsHost && puzzle) {
      const tags = [];
      tags.push(`<span>${puzzle.rows}×${puzzle.cols} · <strong>${puzzle.lang.toUpperCase()}</strong></span>`);
      if (puzzle.meta?.quality != null) {
        tags.push(`<span>Q <strong>${Number(puzzle.meta.quality).toFixed(2)}</strong></span>`);
      }
      if (puzzle.meta?.signals?.sol_mdl != null) {
        tags.push(`<span>sol_mdl <strong>${Number(puzzle.meta.signals.sol_mdl).toFixed(3)}</strong></span>`);
      }
      if (puzzle.meta?.signals?.density_flow != null) {
        tags.push(`<span>flow <strong>${Number(puzzle.meta.signals.density_flow).toFixed(2)}</strong></span>`);
      }
      if (puzzle.meta?.nodes != null) {
        tags.push(`<span>nodes <strong>${puzzle.meta.nodes}</strong></span>`);
      }
      tagsHost.innerHTML = tags.map((t) => `<span class="mdl-tag">${t}</span>`).join('');
    }

    renderMdlWordTable();
  }

  function renderMdlWordTable() {
    const tbody = $('mdlWordTbody');
    if (!tbody || !currentMdl || !puzzle) return;
    const tr = L();
    const rowsHtml = currentMdl.wordEntries.map((w) => {
      const isRevealedOrSolved =
        solved || w.cells.every(([r, c]) => playerGrid[r][c] === puzzle.solution[r][c]);
      const displayWord = isRevealedOrSolved ? escHtml(w.word) : `${'•'.repeat(w.len)} (${w.len})`;
      const dirTag = w.dir === 'across' ? tr.acrossShort : tr.downShort;
      const scoreText = w.dictScore != null ? String(w.dictScore) : w.metaScore != null ? `${w.metaScore}*` : '—';
      return `<tr><td>${w.num}${dirTag}</td><td>${displayWord}</td><td>${w.crossings}/${w.len}</td><td>${scoreText}</td></tr>`;
    });
    tbody.innerHTML = rowsHtml.join('');
  }

  // ─── Pack Filtering, Selector & Viewer Library ───
  function refreshFilteredPuzzles() {
    if (prefs.packFilter === 'all') {
      filteredPuzzles = allPuzzles.slice();
    } else {
      filteredPuzzles = allPuzzles.filter((p) => p.lang === prefs.packFilter);
    }
    if (!filteredPuzzles.length) filteredPuzzles = allPuzzles.slice();

    const sel = $('packSelect');
    if (sel) {
      sel.innerHTML = '';
      filteredPuzzles.forEach((p, idx) => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = `${idx + 1}. [${p.lang.toUpperCase()}] ${p.title}`;
        sel.appendChild(opt);
      });
      if (puzzle && filteredPuzzles.some((p) => p.id === puzzle.id)) {
        sel.value = puzzle.id;
      }
    }

    const disableNav = filteredPuzzles.length <= 1;
    if ($('btnPrevPack')) $('btnPrevPack').disabled = disableNav;
    if ($('btnNextPack')) $('btnNextPack').disabled = disableNav;

    const slCnt = allPuzzles.filter((p) => p.lang === 'sl').length;
    const enCnt = allPuzzles.filter((p) => p.lang === 'en').length;
    if ($('filterSl')) {
      $('filterSl').textContent = `${L().filterSl} (${slCnt})`;
      $('filterSl').setAttribute('aria-pressed', String(prefs.packFilter === 'sl'));
    }
    if ($('filterEn')) {
      $('filterEn').textContent = `${L().filterEn} (${enCnt})`;
      $('filterEn').setAttribute('aria-pressed', String(prefs.packFilter === 'en'));
    }
    if ($('filterAll')) {
      $('filterAll').textContent = `${L().filterAll} (${allPuzzles.length})`;
      $('filterAll').setAttribute('aria-pressed', String(prefs.packFilter === 'all'));
    }

    renderViewerLibrary();
    updatePackMeta();
  }

  function renderViewerLibrary() {
    const host = $('puzzleList');
    if (!host) return;
    host.innerHTML = '';
    for (const p of filteredPuzzles) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'cw-lib-card' + (puzzle && puzzle.id === p.id ? ' active' : '');
      const q = p.meta?.quality != null ? `Q ${Number(p.meta.quality).toFixed(2)}` : `${p.rows}×${p.cols}`;
      const prog = readStorage(progressKey(p.id));
      let progTag = '';
      if (prog && prog.solved) progTag = ' · ✓';
      else if (prog && Array.isArray(prog.playerGrid)) {
        const filled = prog.playerGrid.flat().filter(Boolean).length;
        if (filled > 0) progTag = ` · ${filled}…`;
      }
      card.innerHTML = `<span class="cw-lib-title">[${p.lang.toUpperCase()}] ${escHtml(p.title)}${progTag}</span><span class="cw-lib-meta">${escHtml(p.sourceLabel || q)}</span>`;
      card.addEventListener('click', () => loadPuzzleById(p.id, false));
      host.appendChild(card);
    }
  }

  function updatePackMeta() {
    const el = $('packMeta');
    if (!el) return;
    if (puzzle) el.innerHTML = L().packMeta(puzzle);
    else el.textContent = L().statusPackMissing;
  }

  function selectFirstWhiteCell(focusBridge) {
    if (!puzzle) return;
    const list = orderedClues();
    if (list.length) {
      const first = list[0];
      const [r, c] = first.clue.cells[0];
      selectCell(r, c, first.dir, focusBridge);
      return;
    }
    for (let r = 0; r < puzzle.rows; r++) {
      for (let c = 0; c < puzzle.cols; c++) {
        if (puzzle.mask[r][c]) {
          selectCell(r, c, 'across', focusBridge);
          return;
        }
      }
    }
  }

  function loadPuzzleObject(p, fromImport) {
    if (!p) return;
    // Persist previous puzzle before switching
    if (puzzle && !booting) persistProgressNow();

    puzzle = p;
    undoSnapshot = null;
    prefs.activePuzzleId = p.id;
    prefs.lastPuzzleByLang[p.lang] = p.id;

    // Check saved progress in localStorage (unless imported file already has playerGrid)
    const saved = !fromImport ? readStorage(progressKey(p.id)) : null;
    let restored = false;

    if (
      saved &&
      saved.schema === '8zCW.progress.v2' &&
      saved.rows === p.rows &&
      saved.cols === p.cols &&
      Array.isArray(saved.playerGrid)
    ) {
      playerGrid = saved.playerGrid.map((row, r) =>
        row.map((ch, c) => (p.mask[r]?.[c] ? String(ch || '').toUpperCase() : ''))
      );
      checkMap = Object.assign({}, saved.checkMap || {});
      revealedSet = new Set(Array.isArray(saved.revealed) ? saved.revealed : []);
      seconds = Math.max(0, Number(saved.seconds || 0));
      errorCount = Math.max(0, Number(saved.errorCount || 0));
      hintsUsed = Math.max(0, Number(saved.hintsUsed || 0));
      solved = !!saved.solved;
      selR = Number.isInteger(saved.selR) ? saved.selR : -1;
      selC = Number.isInteger(saved.selC) ? saved.selC : -1;
      dir = saved.dir === 'down' ? 'down' : 'across';
      restored = playerGrid.some((row) => row.some(Boolean)) || seconds > 0;
    } else {
      playerGrid = p.initialPlayer
        ? p.initialPlayer.map((row) => row.slice())
        : Array.from({ length: p.rows }, () => Array(p.cols).fill(''));
      checkMap = {};
      revealedSet = new Set();
      seconds = 0;
      errorCount = 0;
      hintsUsed = 0;
      solved = false;
      selR = -1;
      selC = -1;
      dir = 'across';
    }

    setCellSize(p.cols, p.rows);
    buildGridDOM();
    buildClueLists();
    startTimer();
    refreshFilteredPuzzles();

    if (selR >= 0 && selC >= 0 && p.mask[selR]?.[selC]) {
      selectCell(selR, selC, dir, false);
    } else {
      selectFirstWhiteCell(false);
    }

    computeAndRenderMDL(p);
    setStatus(restored ? L().statusRestored(p) : L().statusReady(p), restored ? 'ok' : '', false);
    if (!booting) savePrefs();
  }

  function loadPuzzleById(id, fromImport) {
    const found = allPuzzles.find((p) => p.id === id);
    if (found) loadPuzzleObject(found, fromImport);
  }

  function stepPack(delta) {
    if (filteredPuzzles.length <= 1 || !puzzle) return;
    const idx = filteredPuzzles.findIndex((p) => p.id === puzzle.id);
    const nextIdx = (idx + delta + filteredPuzzles.length) % filteredPuzzles.length;
    loadPuzzleObject(filteredPuzzles[nextIdx], false);
  }

  // ─── Language & UI Translation ───
  function updateAllTranslations() {
    const tr = L();
    document.documentElement.lang = prefs.lang;
    document.title = tr.docTitle;

    if ($('titleText')) $('titleText').innerHTML = tr.titleHtml;
    if ($('subtitleText')) $('subtitleText').textContent = tr.subtitle;
    if ($('acrossTitle')) $('acrossTitle').textContent = tr.across;
    if ($('downTitle')) $('downTitle').textContent = tr.down;
    if ($('statsTitle')) $('statsTitle').textContent = tr.statsTitle;
    if ($('lblProgress')) $('lblProgress').textContent = tr.progress;
    if ($('lblWords')) $('lblWords').textContent = tr.words;
    if ($('lblErrors')) $('lblErrors').textContent = tr.errors;
    if ($('lblHints')) $('lblHints').textContent = tr.hints;

    if ($('mdlTitle')) $('mdlTitle').textContent = tr.mdlTitle;
    if ($('mdlLblCrossings')) $('mdlLblCrossings').textContent = tr.mdlCrossings;
    if ($('mdlLblLocked')) $('mdlLblLocked').textContent = tr.mdlLocked;
    if ($('mdlLblDictCov')) $('mdlLblDictCov').textContent = tr.mdlDictCov;
    if ($('mdlLblDictAvg')) $('mdlLblDictAvg').textContent = tr.mdlDictAvg;
    if ($('mdlLblEntropy')) $('mdlLblEntropy').textContent = tr.mdlEntropy;
    if ($('mdlLblDensity')) $('mdlLblDensity').textContent = tr.mdlDensity;
    if ($('mdlBreakdownSummary')) $('mdlBreakdownSummary').textContent = tr.mdlBreakdown;
    if ($('mdlThClue')) $('mdlThClue').textContent = tr.mdlColClue;
    if ($('mdlThWord')) $('mdlThWord').textContent = tr.mdlColWord;
    if ($('mdlThLock')) $('mdlThLock').textContent = tr.mdlColLock;
    if ($('mdlThScore')) $('mdlThScore').textContent = tr.mdlColScore;

    if ($('packTitle')) $('packTitle').textContent = tr.packTitle;
    if ($('btnPrevPack')) $('btnPrevPack').textContent = tr.prevPack;
    if ($('btnNextPack')) $('btnNextPack').textContent = tr.nextPack;

    if ($('btnCheckLetter')) $('btnCheckLetter').textContent = tr.btnCheckLetter;
    if ($('btnCheckWord')) $('btnCheckWord').textContent = tr.btnCheckWord;
    if ($('btnCheckAll')) $('btnCheckAll').textContent = tr.btnCheckAll;
    if ($('btnRevealLetter')) $('btnRevealLetter').textContent = tr.btnRevealLetter;
    if ($('btnRevealWord')) $('btnRevealWord').textContent = tr.btnRevealWord;
    if ($('btnSolution')) $('btnSolution').textContent = tr.btnSolution;
    if ($('btnReset')) $('btnReset').textContent = tr.btnReset;
    if ($('btnSave')) $('btnSave').textContent = tr.btnSave;
    if ($('btnLoad')) $('btnLoad').textContent = tr.btnLoad;
    if ($('btnLoadPack')) $('btnLoadPack').textContent = tr.btnLoadPack;
    if ($('btnLoadSingle')) $('btnLoadSingle').textContent = tr.btnLoadSingle;
    if ($('btnUndo')) $('btnUndo').textContent = tr.btnUndo;

    if ($('btnSkipFilled')) {
      $('btnSkipFilled').textContent = prefs.skipFilled ? tr.btnSkipOn : tr.btnSkipOff;
      $('btnSkipFilled').setAttribute('aria-pressed', String(prefs.skipFilled));
    }

    if ($('tabAcross')) $('tabAcross').textContent = tr.tabAcross;
    if ($('tabDown')) $('tabDown').textContent = tr.tabDown;
    if ($('tabMdl')) $('tabMdl').textContent = tr.tabMdl;

    if ($('btnPrevClue')) $('btnPrevClue').setAttribute('aria-label', tr.prevClueAria);
    if ($('btnNextClue')) $('btnNextClue').setAttribute('aria-label', tr.nextClueAria);

    if ($('helpTitle')) $('helpTitle').textContent = tr.helpTitle;
    if ($('helpList')) {
      $('helpList').innerHTML = tr.helpItems.map((line) => `<div>${line}</div>`).join('');
    }
    if ($('libraryTitle')) $('libraryTitle').textContent = tr.libraryTitle;
    if ($('libraryNote')) $('libraryNote').textContent = tr.libraryNote;

    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.langBtn === prefs.lang));
    });

    applyTheme();
    renderTimer();
    refreshFilteredPuzzles();
    updateStickyClueBar();
    if (puzzle) {
      renderGrid();
      renderMdlPanel();
    }
  }

  function switchLang(code, syncPuzzle) {
    if (code !== 'sl' && code !== 'en') return;
    prefs.lang = code;
    if (syncPuzzle && prefs.packFilter !== 'all') {
      prefs.packFilter = code;
    }
    updateAllTranslations();

    if (syncPuzzle && allPuzzles.length) {
      const targetList = allPuzzles.filter((p) => p.lang === code);
      if (targetList.length && (!puzzle || puzzle.lang !== code)) {
        const preferred =
          targetList.find((p) => p.id === prefs.lastPuzzleByLang[code]) || targetList[0];
        loadPuzzleObject(preferred, false);
      }
    }
    savePrefs();
  }

  function setPackFilter(filter) {
    if (filter !== 'sl' && filter !== 'en' && filter !== 'all') return;
    prefs.packFilter = filter;
    refreshFilteredPuzzles();
    if (filteredPuzzles.length && (!puzzle || !filteredPuzzles.some((p) => p.id === puzzle.id))) {
      const preferred =
        filteredPuzzles.find((p) => p.id === prefs.lastPuzzleByLang[filter]) || filteredPuzzles[0];
      loadPuzzleObject(preferred, false);
    }
    savePrefs();
  }

  // ─── JSON Export & Import ───
  function savePuzzleJSON() {
    if (!puzzle) return;
    const payload = {
      id: puzzle.id,
      lang: puzzle.lang,
      title: puzzle.title,
      rows: puzzle.rows,
      cols: puzzle.cols,
      mask: puzzle.mask,
      solution: puzzle.solution,
      clueMap: puzzle.clueMap,
      numAssigned: puzzle.numAssigned,
      sourceLabel: puzzle.sourceLabel,
      meta: puzzle.meta,
      playerGrid,
      seconds,
      errorCount
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `8zCW_${puzzle.lang}_${puzzle.rows}x${puzzle.cols}_${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function importJSONFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(String(ev.target.result || ''));
        if (Array.isArray(data.puzzles) && data.puzzles.length) {
          const added = data.puzzles.map((raw, i) => normalizePuzzle(raw, data.lang || prefs.lang, i));
          for (const np of added) {
            if (!allPuzzles.some((x) => x.id === np.id)) allPuzzles.unshift(np);
          }
          prefs.packFilter = 'all';
          refreshFilteredPuzzles();
          loadPuzzleObject(added[0], true);
          setStatus(L().statusLoadedFile(`${file.name} (${added.length})`), 'ok', false);
        } else if (data.rows && data.cols && data.mask && data.solution && data.clueMap) {
          const np = normalizePuzzle(data, data.lang || prefs.lang, Date.now());
          const idx = allPuzzles.findIndex((x) => x.id === np.id);
          if (idx >= 0) allPuzzles[idx] = np;
          else allPuzzles.unshift(np);
          prefs.packFilter = 'all';
          refreshFilteredPuzzles();
          loadPuzzleObject(np, true);
          setStatus(L().statusLoadedFile(file.name), 'ok', false);
        } else {
          throw new Error('Unsupported JSON schema');
        }
      } catch (err) {
        setStatus(L().statusLoadErr(err.message), 'err', false);
      }
    };
    reader.readAsText(file);
  }

  // ─── Pack Autoload (SL + EN) ───
  async function loadAllPacks() {
    const collected = [];
    const seen = new Set();

    function ingestPack(packObj, fallbackLang) {
      if (!packObj || !Array.isArray(packObj.puzzles)) return;
      packObj.puzzles.forEach((raw, idx) => {
        const np = normalizePuzzle(raw, packObj.lang || fallbackLang, idx);
        if (!seen.has(np.id)) {
          seen.add(np.id);
          collected.push(np);
        }
      });
    }

    // 1) Inline JS packs (instant, works offline & file://)
    if (window.CW_PUZZLES_SL_PACK) ingestPack(window.CW_PUZZLES_SL_PACK, 'sl');
    if (window.CW_PUZZLES_PACK) ingestPack(window.CW_PUZZLES_PACK, 'en');

    // 2) HTTP JSON fallback if either pack wasn't injected via <script>
    if (window.location.protocol !== 'file:') {
      if (!collected.some((p) => p.lang === 'sl')) {
        try {
          const r = await fetch(`${BASE}cw_puzzles_sl_pack.json`, { cache: 'no-store' });
          if (r.ok) ingestPack(await r.json(), 'sl');
        } catch (_) {}
      }
      if (!collected.some((p) => p.lang === 'en')) {
        try {
          const r = await fetch(`${BASE}cw_puzzles_pack.json`, { cache: 'no-store' });
          if (r.ok) ingestPack(await r.json(), 'en');
        } catch (_) {}
      }
    }

    allPuzzles = collected;
  }

  // ─── Event Wiring ───
  function bindEvents() {
    const kb = $('cwKeyCapture');

    // Mobile IME / soft-keyboard input listener
    if (kb) {
      kb.addEventListener('input', () => {
        const val = (kb.value || '').toUpperCase();
        kb.value = '';
        if (!val) return;
        const letters = val.match(EXTRACT_LETTER_RE);
        if (letters && letters.length) {
          handleLetterInput(letters[letters.length - 1]);
        }
      });
    }

    // Global keyboard handler (respects native controls!)
    document.addEventListener('keydown', (e) => {
      if (!puzzle || selR < 0) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const target = e.target;
      const isBridge = target === kb;
      const isCell = !!(target && target.classList && target.classList.contains('cw-cell'));
      const tag = target ? target.tagName : '';

      if (
        !isBridge &&
        !isCell &&
        (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY')
      ) {
        return;
      }

      if (e.key === ' ') {
        e.preventDefault();
        toggleDirection(false);
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        jumpClue(e.shiftKey ? -1 : 1);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        jumpClue(1);
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        moveArrow(0, 1);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        moveArrow(0, -1);
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        moveArrow(1, 0);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        moveArrow(-1, 0);
        return;
      }
      if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        handleBackspace(e.key === 'Delete');
        return;
      }
      if (e.key && e.key.length === 1) {
        const ch = e.key.toUpperCase();
        if (LETTER_RE.test(ch)) {
          e.preventDefault();
          handleLetterInput(ch);
        }
      }
    });

    // Header & preference controls
    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      btn.addEventListener('click', () => switchLang(btn.dataset.langBtn, true));
    });

    $('btnTheme')?.addEventListener('click', toggleTheme);
    $('btnZen')?.addEventListener('click', toggleZen);

    $('btnSkipFilled')?.addEventListener('click', () => {
      prefs.skipFilled = !prefs.skipFilled;
      updateAllTranslations();
      savePrefs();
    });

    // Sticky clue bar buttons
    $('btnPrevClue')?.addEventListener('click', () => jumpClue(-1));
    $('btnNextClue')?.addEventListener('click', () => jumpClue(1));
    $('btnToggleDir')?.addEventListener('click', () => toggleDirection(true));
    $('stickyClueBody')?.addEventListener('click', () => {
      focusKeyboardBridge();
      ensureActiveCellVisible();
    });

    // Check / Reveal / Reset / Undo / Save / Load
    $('btnCheckLetter')?.addEventListener('click', checkLetter);
    $('btnCheckWord')?.addEventListener('click', checkWord);
    $('btnCheckAll')?.addEventListener('click', checkAll);
    $('btnRevealLetter')?.addEventListener('click', revealLetter);
    $('btnRevealWord')?.addEventListener('click', revealWord);
    $('btnSolution')?.addEventListener('click', revealAll);
    $('btnReset')?.addEventListener('click', resetPuzzle);
    $('btnUndo')?.addEventListener('click', undoDestructiveAction);
    $('btnSave')?.addEventListener('click', savePuzzleJSON);

    $('btnLoad')?.addEventListener('click', () => $('loadFile')?.click());
    $('loadFile')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) importJSONFile(f);
      e.target.value = '';
    });

    $('btnLoadPack')?.addEventListener('click', () => $('packFile')?.click());
    $('packFile')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) importJSONFile(f);
      e.target.value = '';
    });

    $('btnLoadSingle')?.addEventListener('click', () => $('singleFile')?.click());
    $('singleFile')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) importJSONFile(f);
      e.target.value = '';
    });

    // Pack selector & filter chips
    $('filterSl')?.addEventListener('click', () => setPackFilter('sl'));
    $('filterEn')?.addEventListener('click', () => setPackFilter('en'));
    $('filterAll')?.addEventListener('click', () => setPackFilter('all'));
    $('btnPrevPack')?.addEventListener('click', () => stepPack(-1));
    $('btnNextPack')?.addEventListener('click', () => stepPack(1));
    $('packSelect')?.addEventListener('change', (e) => {
      if (e.target.value) loadPuzzleById(e.target.value, false);
    });

    // Mobile tabs
    document.querySelectorAll('.cw-mobile-tabs .btn').forEach((btn) => {
      btn.addEventListener('click', () => setMobileTab(btn.dataset.tab));
    });

    // Resize & visualViewport (mobile virtual keyboard!)
    window.addEventListener('resize', () => {
      applyPresentation();
      positionKeyboardBridge();
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => {
        ensureActiveCellVisible();
      });
    }

    // Lifecycle persistence
    window.addEventListener('pagehide', persistProgressNow);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') persistProgressNow();
    });
  }

  // ─── Boot ───
  async function init() {
    loadPrefs();
    bindEvents();
    applyTheme();
    applyPresentation();
    updateAllTranslations();

    await loadAllPacks();
    refreshFilteredPuzzles();

    if (allPuzzles.length) {
      // Pick restored activePuzzleId if present, else first in active filter/lang
      let initial =
        allPuzzles.find((p) => p.id === prefs.activePuzzleId) ||
        filteredPuzzles[0] ||
        allPuzzles[0];
      // If activePuzzleId belonged to another filter, ensure filter shows it
      if (prefs.packFilter !== 'all' && initial.lang !== prefs.packFilter) {
        prefs.packFilter = initial.lang;
      }
      loadPuzzleObject(initial, false);
    } else {
      setStatus(L().statusPackMissing, 'err', false);
    }

    booting = false;
    applyPresentation();
    savePrefs();
  }

  // Expose clean API (plus CW_LAB hook for /CW/new/pwa.js compatibility)
  const api = {
    getState: () => ({ prefs: Object.assign({}, prefs), progress: buildProgressSnapshot(), mdl: currentMdl }),
    persistLabState: persistProgressNow,
    applyPresentation,
    switchLang,
    toggleTheme,
    toggleZen,
    checkLetter,
    checkWord,
    revealLetter,
    resetPuzzle,
    storageKey: LEGACY_LAB_KEY
  };
  window.CW_APP = api;
  window.CW_LAB = api;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
