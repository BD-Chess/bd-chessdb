// A curated anchor is a *position after* the given half-move. Verify it against
// the loaded main line; malformed metadata never prevents the game from loading.
function chessBestTopPickAnchor(headers, history, ChessCtor) {
  const raw = headers && headers.ChessBestAnchorPly;
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return null;
  const ply = Number(raw);
  if (!Number.isSafeInteger(ply) || ply > history.length) return null;
  if (headers.ChessBestAnchorSAN && headers.ChessBestAnchorSAN !== history[ply - 1].san) return null;
  if (headers.ChessBestAnchorFEN) {
    try {
      const replay = new ChessCtor(headers.FEN || new ChessCtor().fen());
      for (let i = 0; i < ply; i++) {
        if (!replay.move(history[i].san)) return null;
      }
      if (replay.fen() !== headers.ChessBestAnchorFEN) return null;
    } catch (_) {
      return null;
    }
  }
  return ply - 1;
}

function chessBestTopPickTitle(value, fallback) {
  return String(value || '').replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
    .replace(/<[^>]*>/g, '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 160) || fallback;
}

function chessBestTopPickResumeCursor(meta, pgn, headers, history, ChessCtor) {
  if (!meta || !Number.isSafeInteger(meta.cursor) || meta.cursor < 0 || meta.cursor > history.length ||
      meta.totalPlies !== history.length || meta.pgnLength !== pgn.length ||
      meta.source !== (headers.ChessBestSource || '') ||
      chessBestTopPickAnchor(headers, history, ChessCtor) === null) return null;
  return meta.cursor;
}

// A workspace cursor is meaningful only for this complete line and exact FEN.
// It shares the atomic PGN record; legacy records simply have no resume field.
function chessBestGameResumeCursor(meta, pgn, headers, history, ChessCtor) {
  if (!meta || !Number.isSafeInteger(meta.cursor) || meta.cursor < 0 || meta.cursor > history.length ||
      meta.totalPlies !== history.length || meta.pgnLength !== pgn.length || typeof meta.fen !== 'string') return null;
  const replay = new ChessCtor(headers.FEN || new ChessCtor().fen());
  for (const move of history.slice(0, meta.cursor)) if (!replay.move(move.san)) return null;
  return replay.fen() === meta.fen ? meta.cursor : null;
}

function initAll() {
  if (window.ChessLabReady) return window.ChessLabReady;
  window.ChessLabReady = (async () => {
    if (!window.ChessLabStorage) throw new Error('LAB storage migration could not be loaded. Reload to retry.');
    await window.ChessLabStorage.ready;
    initAllCore();
  })();
  return window.ChessLabReady;
}

function initAllCore() {
  const LAB_KEYS = window.ChessLabStorage.KEYS;
  const STORAGE_KEY_SETTINGS = LAB_KEYS.settings;
  const STORAGE_KEY_GAME     = LAB_KEYS.game;
  const STORAGE_KEY_TOP_PICK = LAB_KEYS.topPick;
  const ENABLE_COACH         = false;

  /* ------------------------------------------------------------------
     1. DEFAULT SETTINGS
  ------------------------------------------------------------------*/
  const settings = {
	drawDelay: 5000,
    badgeInitialDelay: 4000,
    retryInterval: 6000,
    tryLaterDuration: 3000,
	evalMode: 'direct',
    analysisSource: 'cdb', cdbEnabled: true, analysisLink: false, // Independent card controls by default
    sfRootNodes: 24000,
    sfAnalysisDepth: 11,
    allCDBSeconds: 4, allSFSeconds: 4, allDCCSeconds: 4,
	flipBoard: false,
    theme: 'dark',
    topN: 5,
    bg: '#151a19',
    notation: 'score',
    font: '14px',
    pieceSize: 'medium',
    /* historySize: 'small', */
    historySize: window.innerWidth <= 600 ? 'smallest' : 'small',
    nextDot: true,     // show next‑move preview by default
    showTimers: true,
    timerDisplayDefaults: 2,
    showTimestamps: false,
    ioFormat: 'fen',   // NEW  (fen | pgn)  for Format / Input / Copy row
    /* DCC Lookahead settings */
    dccEnabled: true,
    dccDepth: 5,         // half-moves of lookahead (1-10)
    dccTopCandidates: 3, // how many top moves DCC evaluates (1-10)
    dccEvalFloor: 80,    // ignore moves more than this many cp below best
    dccTieThreshold: 10, // centipawns — below this = "tied"
    dccPolicy: 'balanced',
    dccDefenseCheck: true,
    dccDefenseCandidates: 2,
    dccDefensePlies: 3,
    dccStructureMode: 'descriptive',
    dccSensors: { stability: true, floor: true, volatility: true, trend: true, structure: false },
    dccClickAction: 'hybrid', // details, play, or both
    dccOnly: false,      // hide raw ChessDB scores, show only DCC view
    simSpeed: 1000,      // ms per move (0 = max speed, no board update)
    showSimEval: true,
    cdbStartOn: true, cdbStartMoves: 8, cdbStartMode: 'random_main',
    simGames: 5,         // games per simulation run
    dccTakeover: 'auto',  // when DCC takes over: 'auto' or number of half-moves
    opponentModel: 'realistic', // v0.6.0: 'perfect', 'realistic', 'weak'
    coachMode: 'silent',
    coachOpen: false
  };

  // DCC view toggle state
  let dccViewActive = false;
  // Store latest DCC results for the analysis panel
  let latestDCCResults = [];
  let pinnedDCCDetails = null;
  // v0.6.1: Per-move DCC annotations for PGN export
  // Keyed by half-move index → best DCC result at that position
  let dccMoveAnnotations = {};
  // Ownership of Sim/Replay UI. New game invalidates pending cleanup as well
  // as pending moves, so an old request cannot restore an old result panel.
  let activityEpoch = 0;
  let simRunning = false;
  let simAbort = false;
  let replayRunning = false;
  let replayAbort = false;
  let simSession = null;
  const simExperiments = [];
  let tournamentRunner = null, tournamentUI = null, simStore = null;
  let simEvents = [];
  const openingCollections = [];
  let studyUI = null, deepUI = null, researchUI = null;
  let lastAnalysisResult = null;
  let activeAnalysisProvider = null, activeAnalysisFen = null;
  let lastDecision = null;
  const labListeners = new Set();
  const sourceObservations = new Map();
  const labSnapshots = new Map();
  try { for (const item of JSON.parse(localStorage.getItem(window.ChessDataGuard?.key('ChessBest:LAB:v2:data-positions') || 'ChessBest:LAB:v2:data-positions') || '[]')) { window.ChessEvidence.validate(item); labSnapshots.set(item.payload.fen, item); } } catch (_) {}
  const acknowledgedAutoPauses = new Set();
  let offlineEvidence = null;


	// ─── display the PGN “Opening” tag under the moves ─────────────────
	function showOpening() {
	  const hdrs = game.header();            // get all headers as an object
	  const name = hdrs && hdrs.Opening       // pull the Opening field
				   ? hdrs.Opening
				   : '';
	  document.getElementById('openingName')
			  .textContent = name;
	}
	// ────────────────────────────────────────────────────────────────────



  // ─── Track the most-recently loaded PGN and current move index ───
  let lastLoadedPGN = null;
  let lastMoveIndex  = -1;
  let activeTopPickPGN = null, restoreTopPickCursor = null, restoreGameCursor = null;
  let reviewSourceCache = null;

  /* ------------------------------------------------------------------
     2. LOAD SAVED SETTINGS
  ------------------------------------------------------------------*/
  const defaultSettings = JSON.parse(JSON.stringify(settings));
  const unsavedKeys = new Set();
  function storageFailure(error) {
    return ['QuotaExceededError', 'SecurityError', 'InvalidStateError', 'NS_ERROR_DOM_QUOTA_REACHED'].includes(error?.name) || error?.code === 22 || error?.code === 1014;
  }
  function persistenceStatus() {
    let notice = document.getElementById('chessPersistenceStatus');
    if (!notice && unsavedKeys.size) {
      notice = document.createElement('p'); notice.id = 'chessPersistenceStatus';
      notice.setAttribute('role', 'status'); notice.setAttribute('aria-live', 'polite');
      notice.style.cssText = 'margin:.4rem auto;padding:.5rem .75rem;max-width:70rem;border:1px solid #be973d;border-radius:.4rem;color:#f4d58a;background:#302815;font:13px/1.4 system-ui';
      (document.getElementById('main') || document.body).before(notice);
    }
    if (notice) {
      notice.hidden = !unsavedKeys.size;
      const text = 'Changes not saved in this browser. Keep this tab open; PGN and Study export are still available. Storage will be retried on the next save.';
      if (unsavedKeys.size && notice.textContent !== text) notice.textContent = text;
    }
  }
  function readLocal(key) {
    try { return localStorage.getItem(key); }
    catch (error) { if (!storageFailure(error)) throw error; unsavedKeys.add(key); persistenceStatus(); return null; }
  }
  function writeLocal(key, value) {
    try {
      window.ChessDataGuard?.assertWritable();
      // Do not overwrite an unreadable durable value with a session default.
      localStorage.getItem(key);
      if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value);
      if (localStorage.getItem(key) !== value) { unsavedKeys.add(key); persistenceStatus(); return false; }
      unsavedKeys.delete(key); persistenceStatus(); return true;
    } catch (error) {
      if (!storageFailure(error)) throw error;
      unsavedKeys.add(key); persistenceStatus(); return false;
    }
  }
  function persistSettings() { return writeLocal(STORAGE_KEY_SETTINGS, JSON.stringify(settings)); }
  const saved = readLocal(STORAGE_KEY_SETTINGS);
  if (saved) {
    try {
      const prior = JSON.parse(saved);
      Object.assign(settings, prior);
      // Adopt the requested new default once, then retain the user's later choice.
      if (prior.timerDisplayDefaults !== 2) settings.showTimers = true;
      settings.timerDisplayDefaults = 2;
      persistSettings();
    }
    catch (e) { console.error('Bad settings JSON', e); }
  }
  if (!ENABLE_COACH) {
    settings.coachMode = 'silent';
    settings.coachOpen = false;
  }
  // Older board modes now use the CDB-first board. Keep an explicitly saved
  // DCC board preference when migrating the former DCC/All selections.
  if (settings.analysisSource === 'dcc' || settings.analysisSource === 'all') settings.dccEnabled = true;
  settings.analysisSource = window.ChessAnalysisSession?.getSettings?.().boardSource || (['sf','sf-lite'].includes(settings.analysisSource) ? 'sf-lite' : 'cdb');
  for (const key of ['allCDBSeconds', 'allSFSeconds', 'allDCCSeconds'])
    settings[key] = Math.max(1, Math.min(30, Number(settings[key]) || 4));
  if (![12000, 24000, 48000].includes(Number(settings.sfRootNodes))) settings.sfRootNodes = 24000;
  function normalizeSFDepth(value) {
    const depth = Number(value);
    return value == null || value === '' || !Number.isFinite(depth) ? 11 : Math.max(1, Math.min(128, Math.round(depth)));
  }
  settings.sfAnalysisDepth = normalizeSFDepth(settings.sfAnalysisDepth);
  function saveSettings() {
    invalidateDCCAnalysis();
    return persistSettings();
  }
  const LICHESS_TOKEN_KEY   = LAB_KEYS.lichessToken;
  const LICHESS_PUBLIC_TOKEN_URL = 'Lichess-API.txt';
  const ANTHROPIC_TOKEN_KEY = LAB_KEYS.anthropicToken;

  const DEFAULT_BOTS_CONFIG = {
    lichess_bots: [
      { label: 'Easy (~1000)', username: 'turochamp-2ply' },
      { label: 'Medium (~1600)', username: 'sargon-3ply' },
      { label: 'Strong (~2200)', username: 'CatrieverBot' },
      { label: 'Expert (~2600)', username: 'bot913' },
      { label: 'Elite (~3000+)', username: 'SF_Bot1nok' }
    ],
    time_controls: [
      { label: 'Bullet 1+0', clock: { limit: 60, increment: 0 } },
      { label: 'Bullet 2+1', clock: { limit: 120, increment: 1 } },
      { label: 'Blitz 3+0', clock: { limit: 180, increment: 0 } },
      { label: 'Blitz 5+0', clock: { limit: 300, increment: 0 } },
      { label: 'Rapid 10+0', clock: { limit: 600, increment: 0 } }
    ]
  };

  const DEFAULT_COACH_CONFIG = {
    coach_modes: [
      { value: 'silent', label: 'Silent', description: 'No coaching — just play' },
      { value: 'key-moments', label: 'Key moments', description: 'Coach speaks only when it matters' },
      { value: 'every-move', label: 'Every move', description: 'Coach comments on every move' },
      { value: 'ask-mode', label: 'Ask mode', description: 'Coach only speaks when you ask' }
    ]
  };

  let botsConfig = JSON.parse(JSON.stringify(DEFAULT_BOTS_CONFIG));
  let coachConfig = JSON.parse(JSON.stringify(DEFAULT_COACH_CONFIG));

  const playState = {
    active: false,
    mode: 'idle',
    userColor: 'w',
    waiting: false,
    startFen: null,
    preSessionFen: null,
    preSessionPgn: null,
    assistanceLocked: false,
    coachWarningShown: false,
    lichess: {
      token: '',
      gameId: null,
      botUsername: '',
      selectedColor: 'random',
      timeLabel: '',
      streamAbort: null,
      eventAbort: null,
      lastMoves: '',
      challengeId: null,
      ready: false,
      openingRetryCount: 0,
      preparedOpeningUci: '',
      preparedOpeningSan: '',
      preparedOpeningApplied: false,
      preparedOpeningSent: false
    },
    autoPilot: false,
    autoMoveBusy: false,
    launchMode: 'sim'
  };

  async function loadPlayConfig(url, fallback) {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const data = await r.json();
      return data && typeof data === 'object' ? data : fallback;
    } catch (err) {
      console.warn('Config fallback for', url, err);
      return JSON.parse(JSON.stringify(fallback));
    }
  }

  async function bootPlayConfigs() {
    botsConfig = await loadPlayConfig('config/bots.json', DEFAULT_BOTS_CONFIG);
    if (ENABLE_COACH) {
      coachConfig = await loadPlayConfig('config/coach.json', DEFAULT_COACH_CONFIG);
    }
    hydrateSimModal();
    if (ENABLE_COACH) hydrateCoachModes();
    disableCoachUi();
  }

  /* ------------------------------------------------------------------
     3. COPY‑TO‑CLIPBOARD HELPER
  ------------------------------------------------------------------*/
  function copyText(txt) {
    if (navigator.clipboard) return navigator.clipboard.writeText(txt);
    const ta = document.createElement('textarea');
    ta.value = txt; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); document.body.removeChild(ta);
  }

  /* ------------------------------------------------------------------
     4. POPULAR GAMES  (json file)
  ------------------------------------------------------------------*/

  /* ------------------------------------------------------------------
     4. POPULAR GAMES  (PGN files per category)
  ------------------------------------------------------------------*/
  const gameBuckets = [
    { name: 'ChessBest Top Picks', files: ['ChessBest_Top_Picks.pgn', 'ChessBest_Top_Picks_TCEC.pgn'], topPicks: true },
    { name: 'FIDE World Championship 2026', file: 'FIDE_WCC_2026.pgn' },
    { name: 'Openings - Top Lines',  files: [
      'TopLines/c4_top_43_moves.pgn',
      'TopLines/d4_top_22_moves.pgn',
      'TopLines/d4_top_27_moves.pgn',
      'TopLines/e4_top_62_moves.pgn',
      'TopLines/Nf3_top_26_moves.pgn'
    ]},
    { name: 'Book - DCC (flat)',     file: 'TopLines/8zC-book_dcc_flat.pgn' },
    { name: 'Book - Raw (flat)',     file: 'TopLines/8zC-book_raw_flat.pgn' },
    { name: 'Book - EndEval (flat)', file: 'TopLines/8zC-book_endeval_flat.pgn' },
    { name: 'Magnus Carlsen',        file: 'CarlsenM_Selected.pgn' },
    { name: 'Garry Kasparov',        file: 'KasparovG_Selected.pgn' },
    { name: 'Hikaru Nakamura',       file: 'NakamuraH_Selected.pgn' },
    { name: 'Fabiano Caruana',       file: 'CaruanaF_Selected.pgn' },
    { name: 'Dommaraju Gukesh',      file: 'GukeshD_Selected.pgn' },
    { name: 'Judit Polgár',          file: 'PolgarJ_Selected.pgn' },
    { name: 'Bobby Fischer',         file: 'FischerB_Selected.pgn' },
    { name: 'José Raúl Capablanca',  file: 'CapablancaJ_Selected.pgn' },
    { name: 'Emanuel Lasker',        file: 'LaskerE_Selected.pgn' },
    { name: 'TCEC SuFi & other engine games', file: 'TCEC_SuFi_and_Stockfish.pgn' },
    { name: 'TCEC Cup 14 SF vs Lc0 (2024)',   file: 'TCEC_Cup14_SF_vs_Lc0_2024.pgn' },
    { name: 'TCEC S27 (2022) White Wins',     file: 'TCEC_Season27_WhiteWins_2022.pgn' },
    { name: 'TCEC S27 (2022) Black Wins',     file: 'TCEC_Season27_BlackWins_2022.pgn' },
    { name: 'Various Games',                  file: 'Various_Games.pgn' }
  ];

function cleanOpeningTitle(value) {
  return String(value || '')
    .replace(/\s*\(Top\s*line\)\s*$/i, '')
    .trim();
}

function cleanEventTitle(value) {
  return String(value || '')
    .replace(/^\(([^,]+),\s*\d+\s*moves?\)\s*/i, '')
    .trim();
}

function parseTopLineFileMeta(fileStem) {
  const m = String(fileStem || '').match(/^([A-Za-z0-9+#-]+)_top_(\d+)_moves$/i);
  return m ? { seed: m[1], moveCount: m[2] } : null;
}

function buildPrettyGameTitle(tags, bucket, file, fallbackCoreTitle) {
  const fileStem = String(file || '').split('/').pop().replace(/\.pgn$/i, '');
  const topMeta = parseTopLineFileMeta(fileStem);
  const openingTitle = cleanOpeningTitle(tags.Opening || '');
  const eventTitle = cleanEventTitle(tags.Event || '');

  if (Array.isArray(bucket.files) && topMeta) {
    const parts = [];
    if (topMeta.seed) parts.push(topMeta.seed);
    if (openingTitle) parts.push(openingTitle);
    else if (eventTitle) parts.push(eventTitle);
    if (topMeta.moveCount) parts.push(`${topMeta.moveCount} moves`);
    return parts.join(' · ');
  }

  return openingTitle || eventTitle || fallbackCoreTitle;
}


  const panel = document.getElementById('popularGamesPanel');
  const libraryHeader = panel.querySelector('.drawer-heading');
  panel.replaceChildren();
  if (libraryHeader) panel.appendChild(libraryHeader);
  const heading = document.createElement('div');
  heading.innerText = 'Load a game:';
  heading.style.fontWeight = 'bold';
  heading.style.marginBottom = '8px';
  panel.appendChild(heading);

gameBuckets.forEach((bucket, bucketIndex) => {
  const collection = { id: String(bucketIndex), label: bucket.name, games: [] };
  openingCollections.push(collection);
  // 1) Create the <select> and placeholder up front, then append it immediately.
  const sel = document.createElement('select');
  sel.style.width  = '100%';
  sel.style.margin = '4px 0 12px';

  const placeholder = new Option(`${bucket.name} — Select a game`, '');
  placeholder.disabled = true;
  placeholder.selected = true;
  sel.appendChild(placeholder);

  panel.appendChild(sel);

  // 2) Fetch and populate options into the already‑appended select
  const bucketFiles = Array.isArray(bucket.files)
    ? bucket.files
    : (bucket.file ? [bucket.file] : []);

  Promise.allSettled(
    bucketFiles.map(file =>
      fetch(`Games/${file}`)
        .then(r => {
          if (!r.ok) throw new Error(`HTTP ${r.status} for ${file}`);
          return r.text();
        })
        .then(txt => ({ file, txt }))
    )
  )
    .then(results => {
      results.forEach(res => {
        if (res.status !== 'fulfilled') {
          console.error('Failed to load PGN bucket file:', res.reason);
          return;
        }
        const { file, txt } = res.value;
        const trimmed = String(txt || '').trim();
        if (!trimmed) return;

        const games = trimmed.split(/\n\s*\n(?=\[Event)/);
        games.forEach(gt => {
          const tags = {};
          gt.split('\n').forEach(l => {
            const m = l.match(/^\[(\w+)\s+"(.+)"\]$/);
            if (m) tags[m[1]] = m[2];
          });
          const coreTitle = (tags.Opening && (!tags.White || tags.White === 'Book'))
            ? `${cleanOpeningTitle(tags.Opening)}${tags.Mode ? ` (${tags.Mode})` : ''}`
            : `${tags.Result||''} ${tags.White||''} vs. ${tags.Black||''} (${tags.Site||''}, ${tags.Date||''})`;

          const title = bucket.topPicks
            ? chessBestTopPickTitle(tags.ChessBestTitle, coreTitle)
            : buildPrettyGameTitle(tags, bucket, file, coreTitle);
          collection.games.push({ id: `${bucketIndex}:${collection.games.length}`, label: title, pgn: gt });
          const opt = new Option(title, gt);
          opt.title = title;
          sel.appendChild(opt);
        });
      });
    })
    .catch(console.error);

	// 3) Wire up load-on-change
    const loadSelectedGame = async () => {
      if (!sel.value) return false;
      if (playState.active || simRunning || replayRunning) {
        showGameLoadProblem(new Error('Pause the current game, simulation or Replay before opening a Library game.'));
        return false;
      }

      const title = sel.selectedOptions[0]?.text || 'Selected game';
      const selectedPGN = sel.value;
      try {
        const loaded = await loadStudyPGN(selectedPGN, title, { topPick: bucket.topPicks, library: true }, () => {
          let curatedReview = false;
          if (bucket.topPicks) {
            const headers = game.header();
            const anchor = chessBestTopPickAnchor(headers, fullHistory, Chess);
            if (anchor !== null) {
              jumpTo(anchor);
              curatedReview = Boolean(headers.ChessBestTitle && headers.ChessBestTeaser);
            }
          }
          panel.classList.remove('open');
          document.getElementById('btnGames')?.setAttribute('aria-expanded', 'false');
          sel.selectedIndex = 0;
          document.dispatchEvent(new CustomEvent('chess:library-loaded', {
            detail: { view: curatedReview ? 'review' : 'moves', curatedReview }
          }));
        });
        if (!loaded) {
          showGameLoadProblem(new Error('The selected Library game was not opened. Your current board was kept.'));
          return false;
        }
        return true;
      }
      catch (error) { showGameLoadProblem(error); return false; }
    };
    sel.onchange = loadSelectedGame;
    sel.chessLoadSelected = loadSelectedGame;
  
});

  /* ------------------------------------------------------------------
     5. CHESS OBJECT  +  RESTORE SAVED PGN
  ------------------------------------------------------------------*/
  const game = new Chess();

  function stripRAV(pgn) {
    let out = '';
    let depth = 0;
    for (const ch of String(pgn || '')) {
      if (ch === '(') { depth++; continue; }
      if (ch === ')') { if (depth > 0) depth--; continue; }
      if (depth === 0) out += ch;
    }
    return out;
  }

  function makeLoadablePgn(pgn) {
    return stripRAV(String(pgn || '')).replace(/\{[^}]*\}/g, '');
  }

  // One atomic record owns the complete PGN + workspace/curated cursor. Legacy plain-PGN games
  // and the separate legacy marker remain readable; new saves never update
  // that pair partially. The old marker is ignored for an envelope, even null.
  const MAX_STUDY_PGN_BYTES = 2000000;
  const savedGameRecord = readLocal(STORAGE_KEY_GAME);
  let savedGame = savedGameRecord, savedTopPick = null, savedResume;
  let gameEnvelope = false, gameRecordCorrupt = false;
  if (savedGameRecord?.trimStart().startsWith('{')) {
    try {
      const record = JSON.parse(savedGameRecord);
      if (record.schema !== 'chessbest-game/1' || typeof record.pgn !== 'string') throw Error('Unsupported saved game');
      savedGame = record.pgn; savedTopPick = record.topPick; savedResume = record.resume; gameEnvelope = true;
      if (Object.hasOwn(record, 'resume') && !savedResume) throw Error('Invalid workspace resume');
    } catch (error) { console.warn('Invalid saved game record; original bytes retained', error); savedGame = null; gameRecordCorrupt = true; }
  }
  if (typeof savedGame === 'string') {
    if (!gameEnvelope) {
      const marker = readLocal(STORAGE_KEY_TOP_PICK);
      try { savedTopPick = marker ? JSON.parse(marker) : null; }
      catch (error) { console.warn('Invalid Top Pick resume marker', error); }
    }
    try {
      const savedProbe = savedGame === '' ? new Chess() : validateStudyPGN(savedGame, { allowEmptyMoves: true });
      if (!savedProbe.history().length) {
        // chess.js rejects a legal headers-only PGN. A zero-move workspace is
        // restored from its validated root, retaining source headers/comments.
        if (!game.load(savedProbe.fen())) throw Error('Invalid saved root');
        const parsed = window.ChessStudy.parsePGN(Chess, savedGame);
        for (const [name, value] of Object.entries(parsed.headers)) game.header(name,value);
      } else if (!game.load_pgn(savedProbe.pgn())) throw Error('Invalid saved PGN');
      lastLoadedPGN = savedGame;
      if (savedTopPick) {
          restoreTopPickCursor = chessBestTopPickResumeCursor(
            savedTopPick, savedGame, game.header(), game.history({ verbose: true }), Chess);
          if (restoreTopPickCursor !== null) activeTopPickPGN = savedGame;
      }
      restoreGameCursor = restoreTopPickCursor;
      if (savedResume !== undefined) {
        restoreGameCursor = chessBestGameResumeCursor(
          savedResume, savedGame, game.header(), game.history({ verbose: true }), Chess);
        if (restoreGameCursor === null || (restoreTopPickCursor !== null && restoreGameCursor !== restoreTopPickCursor)) {
          gameRecordCorrupt = true; restoreGameCursor = null;
          console.warn('Invalid saved workspace cursor; original bytes retained');
        }
      }
    } catch (error) {
      console.warn('Invalid saved game; original bytes retained', error);
      gameRecordCorrupt = true;
    }
  }

  /* ------------------------------------------------------------------
     6. CHESSBOARD.JS
  ------------------------------------------------------------------*/
  let resizeFrame = 0;
  window.addEventListener('8zc:resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => { board.resize(); });
  });
  const board = Chessboard('board', {
    draggable: true,
    position : game.fen(),
    pieceTheme: 'img/chesspieces/wikipedia/{piece}.png',
	
    onDrop: (src, dst) => playManualMove(src, dst)

  });

  // Shared with DCC candidate buttons: preserve the board's move, clock and live-session rules.
  function playManualMove(src, dst, promotion = 'q') {
      if (simRunning || replayRunning) return 'snapback';
      if (!workspace.beforeMove()) return 'snapback';
      if (playState.active && playState.mode === 'lichess' && (!playState.lichess.ready || playState.lichess.pendingMove)) return 'snapback';
	  if (playState.active && (playState.mode === 'dccbot' || playState.mode === 'lichess')) {
	    if (playState.autoPilot) return 'snapback';
	    if (playState.waiting) return 'snapback';
	    if (game.turn() !== playState.userColor) return 'snapback';
	  }

	  // Check before the move is made
	  const fenBeforeMove = game.fen();
	  const curBefore = game.history().map(x => x.san);
	  const refBefore = fullHistory.map(x => x.san).slice(0, curBefore.length + 1);

	  // Make the move
	  const m = game.move({ from: src, to: dst, promotion });
	  if (!m) return 'snapback';
      if (playState.mode !== 'lichess' && !workspace.recordMove(fenBeforeMove, m) && workspace.isTimed()) {
        game.undo(); return 'snapback';
      }

	  // Check if new move breaks the PGN history
	  const curAfter = game.history().map(x => x.san);
	  const refAfter = fullHistory.map(x => x.san).slice(0, curAfter.length);
		if (JSON.stringify(curAfter) !== JSON.stringify(refAfter) && branchIndex < 0) {
		  branchIndex = curBefore.length - 1;
		}

    pinnedDCCDetails = null;
	lastAction = 'move';
	window._skipDivergedReset = true;
	updateBoard(false);

	  if (playState.active && (playState.mode === 'dccbot' || playState.mode === 'lichess')) {
	    Promise.resolve(handleLiveUserMove(m, fenBeforeMove)).catch(err => {
	      console.error('Live move handler failed:', err);
	      reportSessionIssue('Move relay failed', err);
	    });
	  }

  }

  /* ------------------------------------------------------------------
     7. STATE
  ------------------------------------------------------------------*/
  let fullHistory   = [];
  let branchIndex = -1;  // move number of first off-PGN branch
  let prevHighlight = [];
  let divergedIndex = -1;  // NEW: index of divergence from PGN history
  let lastAction = null;
  let showEval      = !window.ChessDataGuard?.restoredPaused;
  let evalBarVisible = true;
  // per‐move “in book” flags parsed from PGN comments
  let bookFlags = [];
  let evalRetries = 0;
  let evalRetryTimer = null;


  function persistGame() {
    if (gameRecordCorrupt) { unsavedKeys.add(STORAGE_KEY_GAME); persistenceStatus(); return false; }
    const snapshot = getReviewGame();
    if (!snapshot.lineValid) { unsavedKeys.add(STORAGE_KEY_GAME); persistenceStatus(); return false; }
    const pgn = snapshot.sourcePGN;
    let topPick = null;
    if (activeTopPickPGN && lastLoadedPGN === activeTopPickPGN && snapshot.sourceIsOriginal) {
      topPick = { cursor: snapshot.cursor, totalPlies: snapshot.totalPly, pgnLength: pgn.length,
        source: game.header().ChessBestSource || '' };
    } else activeTopPickPGN = null;
    const resume = { cursor: snapshot.cursor, totalPlies: snapshot.totalPly, pgnLength: pgn.length, fen: game.fen() };
    // setItem is atomic: refusal leaves the last complete PGN/cursor intact.
    const saved = writeLocal(STORAGE_KEY_GAME, JSON.stringify({ schema: 'chessbest-game/1', pgn, topPick, resume }));
    if (saved) { unsavedKeys.delete(STORAGE_KEY_TOP_PICK); persistenceStatus(); }
    return saved;
  }


	/**
	 * Given raw PGN with {Book} comments,
	 * return a Boolean[] aligned to each half-move.
    */
	function extractBookFlags(pgn) {
	  const mainline = stripRAV(pgn);
	  // 1) Pull out every comment, note which are “Book”
	  const rawFlags = [];
	  mainline.replace(/\{([^}]*)\}/g, (_, comment) => {
		rawFlags.push(comment.includes('Book'));
		return '';
	  });

	  // 2) Strip comments & move-numbers, split into SAN tokens
	  const moves = mainline
		.replace(/\{[^}]*\}/g, '')          // remove comments
		.replace(/\d+\.(\.\.)?\s*/g, '')    // remove move numbers
		.trim()
		.split(/\s+/)                       // split on whitespace
		.filter(tok => tok && !/^\d+$/.test(tok) && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(tok));

	  // 3) Map each SAN to its flag (default false)
	  return moves.map((_, i) => Boolean(rawFlags[i]));
	}

  /* ------------------------------------------------------------------
     8a. MDL+DCC EVAL LAYER — Core Functions
  ------------------------------------------------------------------*/

  const DCC = window.ChessDCC;
  const SIM = window.ChessSim;
  const SF = window.ChessSFProvider;
  let analysisGeneration = 0;
  let annotationRequestId = 0;
  let localController = null, localProvider = null;
  let sfAnalysisFen = null, sfAnalysisDepth = null, sfWorking = false, cdbRefreshing = false;
  let deepAnalysisFen = null;
  let activeLookaheadId = 0;
  let latestDCCReceipt = null;
  let sourceAnalyses = { CDB: null, '8ZC': null, SF: null, RLE:null, LC0:null, BER:null, DCC: null };
  const analysisMemo = new Map();
  const analysisPending = new Map();
  const requestPending = new Map();
  const simRequests = new Set();
  let engineCards = null, evalHistoryFingerprint=null, linkedCard=null;
  const cardControlCache=new Map();
  function cacheCardControls(){if(engineCards)for(const source of ['SF','8ZC','RLE','LC0','BER'])cardControlCache.set(source,engineCards.state(source));}
  let analysisActivity = null, activityPositionKey = null, probeActivity = null, probeSerial = 0, interactiveStopped = !!window.ChessDataGuard?.restoredPaused;
  const canAnalyzeInteractive = () => !document.hidden && !offlineEvidence && showEval && !simRunning && !replayRunning && !playState.assistanceLocked;
  const refreshAnalysisActivity = () => analysisActivity?.refresh();
  function stopInteractiveProbe() {
    const job = probeActivity;
    if (!job?.running || localController !== job.controller) return;
    job.running = false;
    job.controller.abort(); job.provider.destroy();
    job.last = job.provider.activitySnapshot?.() || {state:'stopped',mode:job.mode};
    localController = null; localProvider = null;
    refreshAnalysisActivity();
  }
  function registerInteractiveProbe(provider, controller, fen, mode) {
    const job = {provider,controller,fen,mode,id:'board-dcc-'+(++probeSerial),positionKey:activityPositionKey,running:true,last:null};
    probeActivity = job; refreshAnalysisActivity();
    return () => {
      if(probeActivity!==job)return;
      job.running=false;job.last=provider.activitySnapshot?.()||{state:controller.signal.aborted?'stopped':'complete',mode};
      refreshAnalysisActivity();
    };
  }
  function interactiveAnalysisSnapshot() {
    const owners=[engineCards?.activitySnapshot?.(),deepUI?.activitySnapshot?.()].filter(Boolean);
    if(probeActivity){
      const job=probeActivity, child=job.running?job.provider.activitySnapshot?.():job.last;
      const running=job.running&&localController===job.controller&&!job.controller.signal.aborted;
      owners.push({owner:'probe',following:false,running,
        children:[{...(child||{mode:job.mode,state:running?'preparing':'stopped'}),id:job.id,positionKey:job.positionKey}]});
    }
    const active=owners.filter(owner=>owner.running||owner.following||owner.pending);
    return {display:settings.analysisSource==='cdb'?'CDB':window.ChessEngineRegistry?.label(settings.analysisSource)||settings.analysisSource,
      positionKey:activityPositionKey,owners:active.length?active:owners};
  }
  function stopInteractiveAnalysis() {
    interactiveStopped=true;
    // These controllers own interactive work only. Do not call workspace.pause,
    // the global session owner, Sim/replay cancellation or game actor teardown.
    engineCards?.stopAll('shared-stop');deepUI?.stop();stopInteractiveProbe();
    refreshAnalysisActivity();
  }
  const cardMode = source => source==='8ZC'?'8zchess':source==='BER'?'berserk':source==='RLE'?'reckless':source==='LC0'?'lc0':source==='CDB'?'cdb':settings.sfCardMode;
  function linkedDCCMode(receipt) {
    if (!receipt || receipt.fen && receipt.fen !== game.fen()) return null;
    if (receipt.provider === 'CDB') return 'cdb';
    const role = receipt.provider, registry = window.ChessEngineRegistry;
    const identityMode = (registry?.modes?.() || ['sf-lite','sf-full','8zchess','berserk']).find(mode =>
      receipt.engineId && (receipt.engineId === mode || receipt.engineId ===
        (mode === 'sf-lite' ? window.ChessDeepEngine?.ENGINE?.id : window.ChessAnalysisSession?.descriptors?.[mode]?.id)));
    const recorded = receipt.engineMode || identityMode || (role === 'BER' && !receipt.engineId ? 'berserk' : role === '8ZC' && !receipt.engineId ? '8zchess' : null);
    if (!recorded || identityMode && identityMode !== recorded || registry?.roleFor(recorded) !== role) return null;
    return recorded;
  }
  function selectLinkedCard(source) {
    if (!settings.analysisLink) return;
    // A retained DCC decision belongs to its measured engine, independently
    // of today's Stockfish checkbox. Missing identity is never guessed.
    const mode=source==='DCC'?linkedDCCMode(latestDCCReceipt):cardMode(source);
    if(!mode)return;
    linkedCard=source;
    window.ChessAnalysisSession?.configure?.({boardSource:mode,
      ...(mode!=='cdb'?{analysisMode:mode}:{}),
      ...(source==='DCC'&&['sf-lite','sf-full'].includes(mode)?{sfCardMode:mode}:{})});
    const select=document.getElementById('analysisSource');
    if(select){select.value=mode;const event=new Event('change',{bubbles:true});event.chessAnalysisHandled=true;event.chessAnalysisPassive=true;event.chessLinkedCard=true;select.dispatchEvent(event);}
    positionEval.render();
  }
  settings.sfCardMode = window.ChessAnalysisSession?.getSettings?.().sfCardMode || (settings.sfCardMode === 'sf-full' ? 'sf-full' : 'sf-lite');
  settings.slot5Engine = window.ChessAnalysisSession?.getSettings?.().slot5Engine || 'lc0';
  settings.slot6Engine = window.ChessAnalysisSession?.getSettings?.().slot6Engine || 'reckless';
  window.ChessAnalysisSession?.subscribeSettings?.(next=>{
    const nextSlot5 = next.slot5Engine || 'lc0';
    const nextSlot6 = next.slot6Engine || 'reckless';
    if(settings.sfCardMode===next.sfCardMode&&settings.slot5Engine===nextSlot5&&settings.slot6Engine===nextSlot6)return;
    settings.sfCardMode=next.sfCardMode;
    settings.slot5Engine=nextSlot5;
    settings.slot6Engine=nextSlot6;
    cacheCardControls();persistSettings();
    positionEval.render();
  });
  const positionEval = window.ChessEvalBar.create({ game, settings,
    isVisible: () => (simRunning ? settings.showSimEval !== false : replayRunning ? evalBarVisible : showEval) && !(playState.active && playState.assistanceLocked),
    getBadgeControl: source => {
      const allRunning = !!engineCards?.isAllRunning();
      if (source === 'DCC') {
        const toggle = document.getElementById('btnViewToggle');
        return { disabled: !toggle || toggle.disabled, selected:settings.analysisLink&&linkedCard==='DCC', allRunning,
          title: dccViewActive ? 'Click to show moves' : 'Click to show DCC analysis', pressed: dccViewActive };
      }
      const available = !offlineEvidence && showEval && !simRunning && !replayRunning && !(playState.active && playState.assistanceLocked);
      if(['SF','8ZC','BER','RLE','LC0'].includes(source)){
        const activity=analysisActivity?.card(source),external=(activity?.busy||activity?.following)&&activity.owner!=='cards';
        return {...(external?{disabled:!available,working:true,title:activity.action,variant:activity.child.mode==='sf-full'?'Full':'Lite'}:
          cardControlCache.get(source)||{disabled:!available,title:'Analyze local engine'}),
          activity,selected:settings.analysisLink&&linkedCard===source,allRunning};
      }
      return { disabled: !available || cdbRefreshing || settings.cdbEnabled === false, selected:settings.analysisLink&&linkedCard==='CDB', allRunning,
        note:cdbRefreshing?'Fetching position data':null,
        title: cdbRefreshing ? 'Refreshing CDB evaluation…' : available ? 'Click to refresh CDB evaluation for this position' : 'CDB refresh is unavailable during play or while Eval is hidden', working: cdbRefreshing };
    },
    onBadgeAction: (source, intent = {}) => {
      const live=window.ChessAnalysisActivity?.card(interactiveAnalysisSnapshot(),source);
      if(live&&(live.following||['queued','loading','preparing','ready','searching','running','stopping'].includes(live.child.state))&&live.owner!=='cards'){
        if(live.owner==='deep')deepUI?.stop();else stopInteractiveProbe();
        refreshAnalysisActivity();return;
      }
      const stopped=engineCards?.stopRole(source);
      // A budget may finish while the finger is held down. That Stop press
      // must not start a new, larger-budget search on pointer-up.
      if(stopped||intent.stopOnly)return;
      selectLinkedCard(source);
      if (['SF','8ZC','BER','RLE','LC0'].includes(source)) {
        engineCards?.analyze(cardMode(source));
      }
      else if (source === 'CDB') refreshCDBCurrentPosition();
      else if (source === 'DCC') {
        document.getElementById('btnViewToggle')?.click();
      }
    } });
  const workspace = window.ChessWorkspace.create({ Chess, game, settings,
    onDisplaySettings: () => {
      persistSettings();
      renderHistory(); renderLichessClocks();
    },
    analyze: async (fen, cancelled) => {
      const selected = settings.analysisSource, generation = analysisGeneration;
      const stale = () => cancelled() || generation !== analysisGeneration || selected !== settings.analysisSource;
      const cdb = settings.cdbEnabled === false ? {moves:[]} : await cachedFetchChessDB(fen);
      if (stale()) return null;
      if (selected === 'sf-lite' || !cdb.moves.length) {
        if (interactiveStopped) return null;
        const local = await runLocalSF(fen, { dcc: true, cancelled: stale });
        return stale() ? null : local.analysis;
      }
      return DCC.analyze({ Chess, fen, settings: { ...settings }, moves: cdb.moves,
        getPV: fetchPV, getScore: fetchScore, cancelled: stale });
    },
    onAnnotations: (fen, rows) => { dccMoveAnnotations[fen] = rows; },
    getAnalysis: () => ({ receipt: latestDCCReceipt, candidates: latestDCCResults }),
    isBusy: () => playState.active || simRunning || replayRunning,
    isSimulationRunning: () => simRunning,
    stopActivities: () => { activityEpoch++; invalidateDCCAnalysis(); simSession = null; }
  });
  const CACHE_KEY = LAB_KEYS.evalCache;
  let evalCache = {};
  try { evalCache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); } catch (_) {}
  const ADSR_SHAPES = {
    sustained: { color: '#75e3b2', desc: 'Sustained: small evaluation changes' },
    building: { color: '#8cddff', desc: 'Building: evaluation improves along the line' },
    spike: { color: '#ffd58a', desc: 'Spike: a gain then a retreat' },
    collapse: { color: '#ff9da7', desc: 'Declining evaluation along the line' },
    volatile: { color: '#d3b8ff', desc: 'Volatile: large evaluation changes' },
    mixed: { color: '#bfccd9', desc: 'Mixed trajectory' },
    unknown: { color: '#a4b6c8', desc: 'Insufficient measured samples' }
  };
  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
  function syncSFAnalysisControl() {
    const button = document.getElementById('btnAnalysisDeepen');
    if (!button) return;
    const deepFollowing = !!deepUI?.isFollowing?.(), deepWorking = deepFollowing && !!deepUI?.isRunning?.();
    const available = !offlineEvidence && showEval &&
      !simRunning && !replayRunning && !(playState.active && playState.assistanceLocked);
    const working = deepFollowing ? deepWorking : sfWorking;
    button.disabled = !available || (settings.analysisSource!=='cdb'&&!window.ChessEngineRegistry?.supported(settings.analysisSource)) || (settings.analysisSource==='cdb'&&(settings.cdbEnabled===false||cdbRefreshing));
    button.title = !available ? 'Show Eval for deeper SF analysis' :
      deepWorking ? 'Click to stop Deep SF analysis' : deepFollowing ? 'Click for deeper Deep SF analysis' :
      sfWorking ? 'Click to stop SF analysis' : 'Click for deeper analysis';
    button.setAttribute('aria-label', working && available ? 'Deeper SF — stop SF' : 'Deeper SF — deepen analysis');
    window.ChessAnalysisControls?.refresh?.();
    button.textContent = settings.analysisSource==='cdb'?'Refresh evals':'Deeper search';
    if(settings.analysisSource==='cdb')button.title='Refresh ChessDB evaluations for the current position';
    button.setAttribute('aria-label',button.textContent);
    button.classList.toggle('is-working',settings.analysisSource==='cdb'?cdbRefreshing:!!engineCards?.state(window.ChessEngineRegistry?.roleFor(settings.analysisSource)||'SF')?.working);

  }
  function syncDCCBadgeControl() {
    const card = document.getElementById('allEvalBadges')?.querySelector?.('[data-eval-source="DCC"]');
    if (!card) return;
    const action = dccViewActive ? 'Click to show moves' : 'Click to show DCC analysis';
    const note=card.querySelector('small'),coverage=window.ChessLanguage?.sourceAttribute(note,'title')??note?.title??'';
    card.title = [action,coverage].filter(Boolean).join('. ');
    card.setAttribute('aria-label', `ChessDCC: ${card.querySelector('.all-eval-move')?.textContent || '—'}. ${card.title}`);
    card.setAttribute('aria-pressed', String(dccViewActive));
    card.classList.toggle('is-active', dccViewActive);
  }
  function invalidateDCCAnalysis() {
    analysisGeneration++;
    activeLookaheadId++;
    lastAnalysisResult = null; activeAnalysisProvider = null; activeAnalysisFen = null;
    sourceAnalyses = { CDB: null, '8ZC': null, SF: null, RLE:null, LC0:null, BER:null, DCC: null };
    if (localController) localController.abort();
    if (localProvider) localProvider.destroy();
    localController = null; localProvider = null;
    latestDCCResults = [];
    latestDCCReceipt = null;
    sfWorking = false;
    syncSFAnalysisControl();
  }
  function evalTrend(seq) { return DCC.sensors(seq, game.fen()).trend; }
  function trendArrow(trend) { return { rising: '↑', falling: '↓', stable: '→' }[trend] || '—'; }
  function persistEvalCache() {
    const keys = Object.keys(evalCache);
    if (keys.length > 1500) keys.slice(0, keys.length - 1200).forEach(k => delete evalCache[k]);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(evalCache)); } catch (_) {}
  }
  async function fetchChessText(action, fen, learn = 0, requestOptions = {}) {
    const source = settings.evalMode;
    const key = `${DCC.VERSION}:${source}:${action}:learn=${learn}:${fen}`;
    const cached = evalCache[key];
    const observationKey = `${action}:${learn}:${fen}`;
    const observe = (text, startedAt, finishedAt, cacheHit, fetchedAt, error = null) => {
      if (sourceObservations.size > 1800) sourceObservations.delete(sourceObservations.keys().next().value);
      sourceObservations.set(observationKey, { kind: 'transport', fen, source,
        request: { action, learn, showall: 1 }, response: text, startedAt, finishedAt, cacheHit,
        metadata: { fetchedAt, engineVersion: null, error } });
      return text;
    };
    if (!requestOptions.force && cached && Date.now() - cached.time < 300000) {
      const at = new Date().toISOString();
      return observe(cached.text, at, at, true, new Date(cached.time).toISOString());
    }
    const pendingKey = key + (simRunning ? ':sim:' + activityEpoch : ':normal') + (requestOptions.signal ? ':bounded:' + (requestOptions.timeoutMs || 0) : '') + (requestOptions.force ? ':refresh' : '') + (requestOptions.requestBudget ? ':prefix:'+requestOptions.requestBudget.id : '');
    if (requestPending.has(pendingKey)) return requestPending.get(pendingKey);
    const unhurried = simRunning, requestEpoch = activityEpoch;
    const pending = (async () => {
      const startedAt = new Date().toISOString();
      if (!requestOptions.signal) await sleep(150);
      if (unhurried && requestEpoch !== activityEpoch) { requestPending.delete(pendingKey); return ''; }
      const requestStartedMs = Date.now();
      const controller = new AbortController();
      if (unhurried) simRequests.add(controller);
      const abortRequest = () => controller.abort();
      requestOptions.signal?.addEventListener('abort', abortRequest, { once: true });
      if (requestOptions.signal?.aborted) controller.abort();
      const timer = setTimeout(abortRequest, Math.max(1, requestOptions.timeoutMs || 15000));
      try {
        requestOptions.requestBudget?.take();
        const base = source === 'proxy' && action === 'queryall'
          ? '/.netlify/functions/queryall?'
          : `https://www.chessdb.cn/cdb.php?action=${action}&`;
        const response = await fetch(`${base}board=${encodeURIComponent(fen)}&learn=${learn}&showall=1`, { signal: controller.signal });
        if (!response.ok) throw new Error(`ChessDB HTTP ${response.status}`);
        const text = (await response.text()).trim();
        // Unknown, rate limited and error responses are deliberately not persisted.
        if (!controller.signal.aborted && /^(move:|score:|eval:|checkmate|stalemate)/.test(text) && (!evalCache[key] || evalCache[key].time <= requestStartedMs)) {
          evalCache[key] = { time: Date.now(), text };
          persistEvalCache();
        }
        const at = new Date().toISOString();
        return observe(text, startedAt, at, false, at);
      } catch (err) {
        console.warn(`ChessDB ${action} unavailable:`, err.name);
        return observe('', startedAt, new Date().toISOString(), false, null, requestOptions.requestBudget ? (err.name==='AbortError' ? 'CDB timeout' : err.message) : err.name);
      } finally { clearTimeout(timer); requestOptions.signal?.removeEventListener('abort', abortRequest); simRequests.delete(controller); requestPending.delete(pendingKey); }
    })();
    requestPending.set(pendingKey, pending);
    return pending;
  }
  async function cachedFetchChessDB(fen, options = {}) {
    if (offlineEvidence) return (await offlineEvidence.provider.getMoves(fen)) || { fen, moves: [] };
    // Match the original /chess/ source contract. learn=0 can leave all but
    // one score unknown; learn=1 supplies the other evaluated candidates.
    // Each request has its own cache key and may fail independently.
    const [verified, cloud] = await Promise.all([
      fetchChessText('queryall', fen, 0, options), fetchChessText('queryall', fen, 1, options)
    ]);
    const moveMap = new Map();
    for (const text of [cloud, verified]) {
      for (const line of text.split('|')) {
        const m = line.match(/move:([a-h][1-8][a-h][1-8][qrbn]?),score:(-?\d+),rank:(\d+)/);
        if (!m) continue; // Unknown scores must not overwrite measured values.
        const score = Number(m[2]), rank = Number(m[3]);
        if (score <= -999 && rank < 2) continue; // Original unverified-loss filter.
        moveMap.set(m[1], { move: m[1], score, rank });
      }
    }
    // Preserve ChessDB's order within score/rank ties (not alphabetical UCI).
    const moves = Array.from(moveMap.values(), (move, sourceOrder) => ({ ...move, sourceOrder }));
    const legal = DCC.legalMoves(Chess, fen, moves);
    const observations = [0, 1].map(learn => sourceObservations.get(`queryall:${learn}:${fen}`));
    const unavailable = observations.every(record => !record || !!record.metadata?.error);
    const preparationError = options.requestBudget && observations.map(record=>record?.metadata?.error).filter(Boolean).join('; ');
    return { fen, moves: legal, provider: 'CDB', source:settings.evalMode, observedAt:new Date().toISOString(), reason: legal.length ? 'CDB evaluated candidates' :
      preparationError || (unavailable ? 'CDB network/provider unavailable' : 'CDB no usable database evaluation') };
  }
  async function runLocalSF(fen, { nodes, depth = nodes == null ? settings.sfAnalysisDepth : undefined, dcc = false, cancelled = () => false, onInfo } = {}) {
    if (localController) localController.abort();
    if (localProvider) localProvider.destroy();
    const controller = new AbortController();
    const provider = SF.create({ Chess, Engine: window.ChessAnalysisSession ? { create: config => window.ChessAnalysisSession.create({ ...config, analysisMode: 'sf-lite' }) } : window.ChessDeepEngine, DCC, onActivity:refreshAnalysisActivity });
    localController = controller; localProvider = provider;
    const finishActivity = !simRunning&&!replayRunning ? registerInteractiveProbe(provider,controller,fen,'sf-lite') : null;
    try {
      if (cancelled()) controller.abort();
      const root = await provider.root(fen, { nodes, depth, signal: controller.signal, onInfo });
      if (cancelled()) controller.abort();
      const analysis = dcc && root.moves.length ? await provider.analyzeDCC(fen, root, settings, controller.signal) : null;
      if (analysis) Object.assign(analysis.receipt, { engineMode: 'sf-lite',
        engineId: root.result?.engine?.id || root.result?.children?.['sf-lite']?.engine?.id || window.ChessDeepEngine?.ENGINE?.id,
        engineName: root.result?.engine?.name || window.ChessDeepEngine?.ENGINE?.name });
      if (cancelled()) controller.abort();
      if (controller.signal.aborted) { const e = new Error('Stale SF analysis'); e.name = 'AbortError'; throw e; }
      return { root, analysis, ledger: { ...provider.ledger } };
    } finally {
      if (localController === controller) { localController = null; localProvider = null; }
      provider.destroy();
      finishActivity?.();
    }
  }
  async function fetchPV(fen, options = {}) {
    if (offlineEvidence) return (await offlineEvidence.provider.getPV(fen)) || { score: null, depth: 0, pv: [] };
    const text = await fetchChessText('querypv', fen, 0, options);
    const score = text.match(/score:(-?\d+)/), depth = text.match(/depth:(\d+)/), pv = text.match(/pv:([^\r\n]+)/);
    return { score: score ? Number(score[1]) : null, depth: depth ? Number(depth[1]) : 0, pv: pv ? pv[1].split('|').filter(Boolean) : [] };
  }
  async function fetchScore(fen, options = {}) {
    if (offlineEvidence) return offlineEvidence.provider.getScore(fen);
    const text = await fetchChessText('queryscore', fen, 0, options);
    const score = text.match(/eval:(-?\d+)/);
    return score ? Number(score[1]) : null;
  }
  function evidenceProviders(collector) {
    const wrap = (kind, fn, actions) => async fen => {
      const startedAt = new Date().toISOString();
      const source = settings.evalMode;
      const response = await fn(fen);
      if (collector) {
        const records = actions.map(([action, learn]) => sourceObservations.get(`${action}:${learn}:${fen}`)).filter(Boolean);
        records.forEach(record => collector.capture(record));
        collector.capture({ kind, fen, source, request: { kind, fen }, response,
          startedAt, finishedAt: new Date().toISOString(), cacheHit: records.length ? records.every(r => r.cacheHit) : null,
          metadata: { fetchedAt: records.map(r => r.metadata.fetchedAt), engineVersion: null } });
      }
      return response;
    };
    return { getMoves: wrap('moves', cachedFetchChessDB, [['queryall', 0], ['queryall', 1]]),
      getPV: wrap('pv', fetchPV, [['querypv', 0]]), getScore: wrap('score', fetchScore, [['queryscore', 0]]) };
  }
  // Analysis sources belong to their measured position, not to the board's
  // display selector. Keep CDB, local SF and the DCC controller independently.
  function recordSourceAnalysis(role, fen, analysis, details = {}) {
    if (fen !== game.fen() || !analysis) return;
    const positionHistory = { startFen: game.header().FEN || new Chess().fen(),
      moves: game.history({ verbose: true }).map(normalizeUci) };
    const provider = role === 'DCC' ? analysis.receipt?.provider : role;
    if (!['CDB', '8ZC', 'SF', 'BER','RLE','LC0'].includes(provider)) return;
    const receipt = { ...analysis.receipt, ...details, fen, provider, role,
      scorePOV: 'root player to move', positionHistory,
      // Attached workspace history is not a claim that a FEN-only provider
      // received it or used it to evaluate repetition.
      providerPositionContext: details.providerPositionContext || (provider === 'CDB' ? 'fen-only' : 'unknown'),
      capturedAt: new Date().toISOString() };
    sourceAnalyses[role] = { generation: analysisGeneration,
      snapshot: JSON.parse(JSON.stringify({ ...analysis, receipt })) };
  }
  function recordSourceMoves(provider, fen, response, details = {}) {
    const moves = response?.moves || [];
    recordSourceAnalysis(provider, fen, { allMoves: moves,
      candidates: moves.map(move => ({ ...move, raw: move.score })),
      receipt: { status: moves.length ? 'ready' : 'unavailable', reason: response?.reason || null,
        source: response?.source || (provider === 'CDB' ? 'ChessDB' : 'Stockfish 18 Lite') } }, details);
  }
  function currentSourceAnalyses() {
    const fen = game.fen(), history = { startFen: game.header().FEN || new Chess().fen(),
      moves: game.history({ verbose: true }).map(normalizeUci) };
    return Object.fromEntries(['CDB', '8ZC', 'SF', 'BER','RLE','LC0', 'DCC'].map(role => {
      const entry = sourceAnalyses[role], snapshot = entry?.snapshot;
      const current = entry?.generation === analysisGeneration && snapshot?.receipt.fen === fen &&
        JSON.stringify(snapshot.receipt.positionHistory) === JSON.stringify(history);
      return [role, current ? JSON.parse(JSON.stringify(snapshot)) : null];
    }));
  }
  function getLabContext() {
    const fen = game.fen();
    const rootFen = game.header().FEN || new Chess().fen();
    const history = game.history({ verbose: true }).map(normalizeUci);
    const analysisSources = currentSourceAnalyses();
    const analysis = analysisSources.DCC || analysisSources[activeAnalysisProvider] || null;
    return { fen, startFen: rootFen, rootFen, moves: history, history, positionHistory: { startFen: rootFen, moves: history }, pgn: game.pgn(),
      headers: { ...game.header() }, settings: JSON.parse(JSON.stringify(settings)),
      analysis, analysisSources, boardAnalysisProvider: activeAnalysisFen === fen ? activeAnalysisProvider : null,
      evidence: analysisSources.DCC?.receipt.provider === 'CDB' ? labSnapshots.get(fen) || null : null, lastDecision,
      assistanceLocked: !!playState.assistanceLocked, simRunning,
      evidenceMode: offlineEvidence ? 'offline' : 'live',
      evidenceCoverage:offlineEvidence?{...offlineEvidence.provider.stats(),captured:offlineEvidence.snapshot.payload.records.filter(r=>['moves','pv','score'].includes(r.kind)).length,dropped:offlineEvidence.snapshot.payload.droppedRecords||0,snapshotId:offlineEvidence.snapshot.id}:null };
  }
  // Review reads the complete loaded main line. getLabContext() deliberately
  // describes only the current cursor, which can be midway through a game.
  function getReviewGame() {
    let headers = { ...game.header() };
    const startFen = headers.FEN || new Chess().fen();
    const moves = fullHistory.map(move => ({ san: move.san, from: move.from, to: move.to,
      promotion: move.promotion || '' }));
    const replay = new Chess(startFen);
    const cursorMoves = game.history();
    let cursorFen = replay.fen();
    Object.entries(headers).forEach(([key, value]) => replay.header(key, value));
    for (const [index, move] of moves.entries()) {
      if (!replay.move(move.san)) return { sourcePGN: '', headers, startFen, moves: [],
        cursor: game.history().length, totalPly: 0, lineValid: false, blocked: true };
      if (index + 1 === cursorMoves.length) cursorFen = replay.fen();
    }
    const lineValid = cursorMoves.length <= moves.length && cursorFen === game.fen() &&
      cursorMoves.every((san, i) => san === moves[i].san);
    // Original PGN may contain annotations absent from the board's PGN. Check
    // the full line before attaching those annotations to a changed variation.
    let sourcePGN = replay.pgn(), sourceIsOriginal = false;
    if (lastLoadedPGN && lastLoadedPGN.length <= 2000000) {
      try {
        // The immutable source is parsed once, not on every navigation/save.
        if (reviewSourceCache?.pgn !== lastLoadedPGN) {
          const original = validateStudyPGN(lastLoadedPGN, { allowEmptyMoves: true });
          reviewSourceCache = { pgn: lastLoadedPGN, startFen: original.header().FEN || new Chess().fen(),
            line: original.history() };
        }
        const line = reviewSourceCache.line;
        if (reviewSourceCache.startFen === startFen &&
            line.length === moves.length && line.every((san, i) => san === moves[i].san)) {
          sourcePGN = lastLoadedPGN;
          sourceIsOriginal = true;
        }
      } catch (_) { /* Keep the reconstructed, verified main line. */ }
    }
    if (lastLoadedPGN && !sourceIsOriginal) {
      // A manually explored branch is a different game record. In particular,
      // the original Top Pick anchor and TCEC adjudication cannot describe it.
      headers = Object.fromEntries(Object.entries(headers).filter(([key]) =>
        !/^(?:ChessBest(?:AnchorPly|AnchorFEN|AnchorSAN|Teaser|Source|Title)|Result|Termination|TerminationDetails)$/i.test(key)));
      const explored = new Chess(startFen);
      Object.entries(headers).forEach(([key, value]) => explored.header(key, value));
      for (const move of moves) explored.move(move.san);
      sourcePGN = explored.pgn();
    }
    return { sourcePGN, sourceIsOriginal, lineChanged: !!lastLoadedPGN && !sourceIsOriginal,
      headers, startFen, moves, cursor: game.history().length,
      totalPly: moves.length, lineValid, blocked: !!playState.active || replayRunning };
  }
  function navigateReview(ply) {
    if (!Number.isSafeInteger(ply) || ply < 0 || ply > fullHistory.length)
      throw new Error('This review moment is outside the loaded game.');
    if (playState.active || replayRunning)
      throw new Error('Pause the current game or Replay before reviewing a position.');
    jumpTo(ply - 1);
    return getLabContext();
  }
  function openReviewStudy(which = 'compare') {
    pauseLab();
    studyUI?.open(which === 'compare' ? 'compare' : 'study');
  }
  function pauseLab(reason) {
    if (playState.assistanceLocked) throw new Error('Analysis tools are unavailable in this live game.');
    const deepPanelOnly = reason === 'deep-panel';
    if (deepPanelOnly) return;
    if(!deepPanelOnly)engineCards?.stopAll();
    if (reason === 'deep-analysis') {
      engineCards?.stopAll();
      deepAnalysisFen = game.fen();

      if (settings.analysisSource === 'sf-lite') positionEval.update(deepAnalysisFen, null, 'SF');
      syncSFAnalysisControl();
    }
    if (simRunning) pauseSimulation('Paused for analysis. Open Sim to choose engines and continue.');
    if (replayRunning) stopReplay();
    if (playState.active && playState.mode !== 'lichess') leaveActiveSession('Paused for study.');
    workspace.pause();
    // Opening the Deep panel alone does not take over the normal SF lane.
    // Starting Deep analysis does: keep one local Stockfish worker at a time.
    if (!deepPanelOnly) {
      if (localController) localController.abort();
      if (localProvider) localProvider.destroy();
    }
  }
  function navigateStudy(request) {
    if (playState.active && playState.mode === 'lichess') throw new Error('End the live session before changing the study position.');
    const probe = new Chess(request.startFen || new Chess().fen());
    for (const move of request.moves || []) if (!DCC.play(probe, move)) throw new Error('Study contains an illegal move.');
    if (request.fen && probe.fen() !== request.fen) throw new Error('Study position does not match its move path.');
    pauseLab();
    activityEpoch++; replayRunning = false; replayAbort = true; playState.replaying = false;
    game.load(request.startFen || new Chess().fen());
    for (const move of request.moves || []) DCC.play(game, move);
    if (request.pgn) {
      const headers = new Chess();
      if (headers.load_pgn(makeLoadablePgn(request.pgn))) Object.entries(headers.header()).forEach(([k,v]) => game.header(k,v));
    }
    lastDecision = null; lastLoadedPGN = request.pgn || game.pgn(); bookFlags = []; divergedIndex = -1;
    workspace.reset(); window._skipDivergedReset = false;
    updateBoard(true); showOpening(); refreshPlayUi();
  }
  function utf8ByteLength(text) {
    const str = String(text ?? '');
    if (typeof TextEncoder === 'function') {
      return new TextEncoder().encode(str).length;
    }
    if (typeof Blob === 'function') {
      return new Blob([str]).size;
    }
    return str.length;
  }

  function normalizeImportedPgn(rawText) {
    let text = String(rawText ?? '');
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    text = text.replace(/\r\n?/g, '\n');

    let out = '';
    let inBrace = false;
    let inLineComment = false;
    let inTag = false;
    let inTagQuote = false;
    let atLineStart = true;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inLineComment) {
        out += ch;
        if (ch === '\n') {
          inLineComment = false;
          atLineStart = true;
        }
        continue;
      }
      if (inBrace) {
        out += ch;
        if (ch === '}') inBrace = false;
        atLineStart = (ch === '\n');
        continue;
      }
      if (inTag) {
        out += ch;
        if (inTagQuote) {
          if (ch === '\\' && i + 1 < text.length) {
            out += text[++i];
            continue;
          }
          if (ch === '"') inTagQuote = false;
        } else {
          if (ch === '"') inTagQuote = true;
          else if (ch === ']') {
            inTag = false;
            // Permit another header tag after optional whitespace on the same line.
            atLineStart = true;
          }
          else if (ch === '\n') { inTag = false; atLineStart = true; }
        }
        continue;
      }
      if (ch === '[' && atLineStart) {
        inTag = true;
        inTagQuote = false;
        atLineStart = false;
        out += ch;
        continue;
      }
      if (ch === '{') {
        inBrace = true;
        atLineStart = false;
        out += ch;
        continue;
      }
      if (ch === ';') {
        inLineComment = true;
        atLineStart = false;
        out += ch;
        continue;
      }
      if (ch === '\u200B') {
        // P3: strip only proven-invalid U+200B in syntactic movetext;
        // headers, brace/line comments and ZWJ/ZWNJ (U+200C/U+200D/U+2060) stay intact.
        continue;
      }
      out += ch;
      if (ch === '\n') atLineStart = true;
      else if (ch !== ' ' && ch !== '\t') atLineStart = false;
    }
    return out.trim();
  }

  function loadProbePgnStrict(probe, pgnText) {
    if (typeof probe.load_pgn === 'function') {
      return probe.load_pgn(pgnText) === true;
    }
    if (typeof probe.loadPgn === 'function') {
      const res = probe.loadPgn(pgnText);
      return res === true;
    }
    throw new Error('Chess PGN loader is unavailable.');
  }

  function prepareValidatedStudyPGN(text, options = {}) {
    const raw = String(text ?? '');
    if (raw.length > MAX_STUDY_PGN_BYTES || utf8ByteLength(raw) > MAX_STUDY_PGN_BYTES) {
      throw new Error('PGN is too large for one study (2 MB maximum).');
    }
    const normalizedText = normalizeImportedPgn(raw);
    if (!normalizedText) {
      throw new Error('PGN is empty.');
    }
    const allowEmptyMoves = Boolean(options.allowEmptyMoves || options.library || options.archive);

    if (window.ChessStudy) {
      const parsed = window.ChessStudy.parsePGN(Chess, normalizedText);
      let node = parsed.nodes.root;
      let mainlinePlies = 0;
      while (node.children.length) {
        node = parsed.nodes[node.children[0]];
        mainlinePlies += 1;
      }
      if (!allowEmptyMoves && mainlinePlies === 0) {
        throw new Error('PGN contains no chess moves.');
      }
      const clean = window.ChessStudy.pathPGN(Chess, parsed, node.id);
      const probe = new Chess(parsed.rootFen);
      if (clean && !loadProbePgnStrict(probe, clean)) {
        throw new Error('Invalid PGN main line.');
      }
      if (!allowEmptyMoves && probe.history().length === 0) {
        throw new Error('PGN contains no chess moves.');
      }
      // pathPGN describes a selected Study path with an unfinished result.
      // Here the entire source main line was validated, so retain its result.
      probe.header('Result', parsed.result);
      return { probe, normalizedText };
    }

    const probe = new Chess();
    if (!loadProbePgnStrict(probe, makeLoadablePgn(normalizedText))) {
      throw new Error('Invalid PGN.');
    }
    if (!allowEmptyMoves && probe.history().length === 0) {
      throw new Error('PGN contains no chess moves.');
    }
    return { probe, normalizedText };
  }

  function validateStudyPGN(text, options = {}) {
    return prepareValidatedStudyPGN(text, options).probe;
  }

  function showGameLoadProblem(error) {
    if (studyUI?.showLoadProblem) studyUI.showLoadProblem(error);
    else updateSimStatus((error?.message || String(error)) + ' Your current game was kept.');
  }

  function handleLoadStudyOutcome(outcome) {
    if (!outcome || typeof outcome !== 'object') {
      if (outcome === false) {
        showGameLoadProblem(new Error('Could not load the selected PGN.'));
      }
      return;
    }
    if (outcome.ok === true) {
      if (outcome.completionError) {
        const err = new Error(
          'The study was saved, but opening it on the board did not complete: ' +
          (outcome.completionError?.message || String(outcome.completionError))
        );
        err.code = 'OPEN_FAILED_AFTER_SAVE';
        showGameLoadProblem(err);
      } else if (!outcome.loaded) {
        const err = new Error('The study was saved, but the board did not switch to it.');
        err.code = outcome.code || 'SAVED_NOT_OPENED';
        showGameLoadProblem(err);
      }
      return;
    }

    const code = String(outcome.code || 'IMPORT_FAILED');
    if (code === 'CANCELLED') return;
    if (outcome.uiHandled) return;

    if (code === 'CAPACITY' || code === 'QUOTA' || code === 'PENDING_ACTION') {
      const defaultMsg = code === 'CAPACITY'
        ? 'Study capacity limit reached. A pending draft/recovery action is available in Study Manager.'
        : code === 'QUOTA'
          ? 'Browser storage quota reached. Check Study Manager for pending draft or recovery options.'
          : 'A previous study import action is pending in Study Manager.';
      const err = new Error(outcome.message || defaultMsg);
      err.code = code;
      showGameLoadProblem(err);
      return;
    }

    const err = new Error(outcome.message || ('Could not import PGN (' + code + ').'));
    err.code = code;
    showGameLoadProblem(err);
  }

  let studyLoadRequest = 0;

  async function loadStudyPGNWithOutcome(text, title = 'Imported study', options = {}, onLoaded) {
    const { probe, normalizedText } = prepareValidatedStudyPGN(text, options);
    if (playState.active || simRunning || replayRunning) {
      throw new Error('Pause the current activity before loading a study.');
    }
    const request = ++studyLoadRequest, originFen = game.fen(), epoch = activityEpoch;
    const originMoves = JSON.stringify(game.history());
    let loaded = false;
    const openCommitted = () => {
      if (request !== studyLoadRequest || epoch !== activityEpoch || game.fen() !== originFen ||
        JSON.stringify(game.history()) !== originMoves || playState.active || simRunning || replayRunning) {
        throw new Error('The workspace changed while saving. Open the saved Study when ready; the current position was kept.');
      }
      game.load(probe.header().FEN || new Chess().fen());
      Object.entries(probe.header()).forEach(([k, v]) => game.header(k, v));
      probe.history({ verbose: true }).forEach(m => DCC.play(game, normalizeUci(m)));
      lastLoadedPGN = normalizedText; activeTopPickPGN = options.topPick ? normalizedText : null;
      lastDecision = null; divergedIndex = -1; bookFlags = extractBookFlags(normalizedText);
      workspace.reset(); window._skipDivergedReset = false;
      updateBoard(true); showOpening();
      document.getElementById('gameTitle').textContent = title;
      lastMoveIndex = game.history().length - 1;
      onLoaded?.(); loaded = true;
    };
    // Built-in Library games and archived simulations are already durable
    // source records. Opening them must not be blocked by mutable Study
    // capacity or an unrelated pending Study draft.
    if (options.archive || options.library) openCommitted();
    if (options.archive || options.library) {
      return { ok: true, loaded: true, saved: false, code: 'OK', completionError: null, rawResult: null };
    }
    if (!studyUI) throw new Error('Study storage is unavailable. The current game was kept.');
    const rawResult = await studyUI.importPGN(normalizedText, { onCommitted: openCommitted });
    if (rawResult && typeof rawResult === 'object') {
      if (rawResult.ok === true) {
        if (rawResult.completionError) {
          return {
            ok: true,
            loaded: false,
            saved: true,
            code: 'OPEN_FAILED_AFTER_SAVE',
            message: rawResult.completionError?.message || String(rawResult.completionError),
            completionError: rawResult.completionError,
            rawResult
          };
        }
        return {
          ok: true,
          loaded,
          saved: true,
          code: loaded ? 'OK' : 'SAVED_NOT_OPENED',
          completionError: null,
          rawResult
        };
      }
      const code = String(rawResult.code || 'IMPORT_FAILED');
      return {
        ok: false,
        loaded: false,
        saved: Boolean(rawResult.saved || rawResult.pendingDraft || rawResult.pendingOperationId),
        code,
        message: rawResult.message || rawResult.error?.message || '',
        completionError: rawResult.completionError || null,
        uiHandled: Boolean(rawResult.uiHandled || rawResult.pendingOperationId),
        rawResult
      };
    }
    return {
      ok: loaded,
      loaded,
      saved: loaded,
      code: loaded ? 'OK' : 'IMPORT_FAILED',
      message: loaded ? '' : 'Could not load the selected PGN.',
      completionError: null,
      rawResult: rawResult ?? null
    };
  }

  async function loadStudyPGN(text, title = 'Imported study', options = {}, onLoaded) {
    const outcome = await loadStudyPGNWithOutcome(text, title, options, onLoaded);
    return Boolean(outcome.loaded);
  }

  function restoreEvidence(snapshot) {
    window.ChessEvidence.validate(snapshot);
    const payload = snapshot.payload;
    pauseLab();
    stopInteractiveAnalysis();invalidateDCCAnalysis();
    offlineEvidence = { snapshot, provider: window.ChessEvidence.replay(snapshot) };
    analysisMemo.clear(); analysisPending.clear();
    labSnapshots.set(payload.fen, snapshot);
    updateBoard(false);
    updateSimStatus('Offline evidence: only recorded source answers are available. Use Evidence → Return to live to reconnect.');
  }
  function resumeLiveEvidence() {
    offlineEvidence = null; analysisMemo.clear(); analysisPending.clear();
    invalidateDCCAnalysis(); updateBoard(false);
    updateSimStatus('Live ChessDB source enabled.');
  }
  function updateDCCProgress(done, total, unit = 'source probes') {
    const el = document.getElementById('dccProgress');
    if (!el) return;
    el.dataset.fen=game.fen();
    el.textContent = total > 0 ? `${done}/${total}` : 'No data';
    el.title = total > 0 ? `${done}/${total} ${unit}` : 'No measured evidence available';
    el.style.color = '#8cddff';
  }
  async function runDCCLookahead(moveList, baseFen, precomputed = null) {
    const id = ++activeLookaheadId;
    const cached = !precomputed && analysisMemo.get(dccMemoKey(baseFen, moveList, settings));
    const retained = cached && Date.now()-cached.time<120000 ? cached.result : null;
    if(!precomputed&&!retained){
      latestDCCReceipt = { ...latestDCCReceipt, status: 'pending', fen:baseFen };
      positionEval.updateDCC(baseFen, null, null, 'pending');
      renderDCCView();
    }
    let result;
    try { result = precomputed || retained || await analyzePosition(baseFen, moveList); }
    catch (error) {
      if (error.name !== 'AbortError') console.warn('DCC lookahead unavailable:', error);
      result = null;
    }
    if (id !== activeLookaheadId || game.fen() !== baseFen || !showEval) return;
    const source = settings.analysisSource;
    if (!result) {
      latestDCCReceipt = { status: 'unknown', reason: 'DCC analysis unavailable' };
      positionEval.updateDCC(baseFen, null, null, 'unavailable');
      renderDCCView();
      return;
    }
    latestDCCResults = result.candidates.map(c => c.data);
    latestDCCReceipt = result.receipt;
    result.receipt.provider ||= 'CDB';
    decorateDCCPresentation(result);
    recordSourceAnalysis('DCC', baseFen, result);
    positionEval.updateDCC(baseFen, result.dcc1Move ? uciToSan(baseFen, result.dcc1Move) : null, result.receipt.engineName || result.receipt.provider, hasMeasuredDCCChoice(result) ? 'ready' : 'raw-safety');
    if (source === 'cdb' && result.receipt.provider==='CDB' || source==='8zchess'&&result.receipt.provider==='8ZC' || source==='berserk'&&result.receipt.provider==='BER' || ['sf-lite','sf-full'].includes(source)&&result.receipt.provider==='SF') showAnalysisCandidates(moveList, result.receipt.provider, result);
    lastAnalysisResult = result;
    labListeners.forEach(listener => listener(getLabContext()));
    // CDB-derived DCC scores must never replace SF overlay score provenance.
    const canDecorate = source === 'cdb' ? result.receipt.provider === 'CDB' : source==='8zchess' ? result.receipt.provider==='8ZC' : source==='berserk' ? result.receipt.provider==='BER' : ['sf-lite','sf-full'].includes(source)&&result.receipt.provider === 'SF';
    if (canDecorate && (settings.dccEnabled || source === 'dcc' || source === 'all'))
      latestDCCResults.forEach(data => updateDCCBadge(data.move, data, 'done'));
    dccMoveAnnotations[baseFen] = latestDCCResults.slice();
    const progress = document.getElementById('dccProgress');
    if (progress) {progress.dataset.fen=baseFen;updateDCCProgress(result.receipt.completed || 0,result.receipt.total || 0,'measured candidates');}
    renderDCCView();
    if (simSession && !simRunning) renderSimDecision(SIM.decision(Chess, baseFen, result.receipt.provider === 'SF' ? 'sf' : 'raw', result.allMoves, result), baseFen);
    if (settings.dccOnly && canDecorate && (settings.dccEnabled || source === 'dcc' || source === 'all')) applyDCCOnlyBadges();
  }
  function updateDCCBadge(move, data, status) {
    const cell = document.querySelector(`.square-${move.slice(2, 4)}`);
    const ov = cell && cell.querySelector('.overlay');
    if (!ov || ov.dataset.move !== move) return;
    ov.querySelectorAll('.dcc-arrow,.dcc-loading,.dcc-adsr-label,.dcc-mdl-star,.dcc-tunnel-label').forEach(e => e.remove());
    ov.classList.remove('dcc-stable', 'dcc-unstable', 'dcc-mdl-pick');
    if (status !== 'done' || !data) return;
    ov.dataset.dccMove = move;
    ov.dataset.dccTrend = data.trend;
    ov.dataset.dccStability = Number.isFinite(data.stability) ? data.stability.toFixed(2) : '';
    ov.dataset.dccRank = String(latestDCCResults.findIndex(r => r.move === move) + 1);
    const mark = document.createElement('span');
    mark.className = 'dcc-arrow';
    mark.textContent = ' ' + (data.arrow || '—');
    ov.appendChild(mark);
    if (data.isMdlPick) {
      ov.classList.add('dcc-mdl-pick');
      const star = document.createElement('span'); star.className = 'dcc-mdl-star'; star.textContent = ' ★';
      star.title = 'Shared DCC policy choice (see DCC panel for reason)'; ov.appendChild(star);
    }
    if (Number.isFinite(data.stability)) ov.classList.add(data.stability > 0.6 ? 'dcc-stable' : 'dcc-unstable');
    ov.title = `${latestDCCReceipt?.engineName||latestDCCReceipt?.provider||'DCC'} · ${move}: raw ${formatDCCScore(data.raw ?? data.score, data.rawScore)}; ${data.status || 'partial'} DCC; mover perspective`;
  }
  function showDCCInfoPanel(ov) {
    const data = latestDCCResults.find(r => r.move === (ov.dataset.dccMove || ov.dataset.move));
    if (data) showDCCDetails(data);
  }
  function dccScoreType(value, detail = {}, receipt = latestDCCReceipt || {}) {
    const bound = ['lower','upper','unknown'].includes(detail.bound) ? detail.bound : null;
    const type = detail.scoreType || detail.type;
    if (type === 'unknown' || type === 'q') return { type:'unknown' };
    if (type === 'mate') {
      const moves = Number.isSafeInteger(detail.mateIn) ? Math.abs(detail.mateIn) :
        Number.isSafeInteger(detail.moves) && detail.moves >= 0 ? detail.moves : null;
      const plies = Number.isSafeInteger(detail.plies) && detail.plies >= 0 ? detail.plies : null;
      const sign = Number.isFinite(detail.mateIn) ? Math.sign(detail.mateIn) || 1 : detail.sign;
      return [1,-1].includes(sign) && (moves !== null || plies !== null) ?
        { type:'mate', sign, moves, plies, bound, raw:detail.raw, encoding:detail.encoding } : { type:'unknown' };
    }
    if (type === 'terminal' || type === 'draw' || type === 'special') return { ...detail, type };
    if (detail.terminal && detail.fen) {
      try {
        const board = new Chess(detail.fen);
        if (board.in_checkmate()) return { type:'terminal', state:'checkmate' };
        if (board.in_draw() || board.in_stalemate()) return { type:'draw' };
      } catch (_) {}
    }
    const cp = type === 'cp' && Number.isFinite(detail.cp) ? detail.cp : value;
    if (!Number.isFinite(cp)) return { type:'unknown' };
    if (type === 'cp') return { type:'cp', cp, bound };
    // This exact convention is already verified by Review V4's mate fixtures.
    // It applies only to CDB, never to an arbitrary large native score.
    if (receipt.provider === 'CDB') return { ...(window.ChessGameReview?.decodeCdb(cp) ||
      (Math.abs(cp)<10000 ? {type:'cp',cp} : {type:'special',raw:cp})), bound };
    return Math.abs(cp)<10000 ? { type:'cp', cp, bound } : { type:'special', raw:cp, bound };
  }
  function formatDCCScore(value, detail = {}, receipt = latestDCCReceipt || {}) {
    const score = dccScoreType(value, detail || {}, receipt);
    const bound = score.bound === 'lower' ? '≥' : score.bound === 'upper' ? '≤' : score.bound === 'unknown' ? '?' : '';
    if (score.type === 'cp') return bound + (score.cp>0?'+':score.cp<0?'−':'') + Math.abs(Math.round(score.cp)) + ' cp';
    if (score.type === 'mate') return bound + (score.sign<0?'−':'') + 'M' + (score.moves ?? Math.ceil(score.plies/2)) +
      (score.plies !== null ? ' · '+score.plies+' plies' : '');
    if (score.type === 'terminal') return 'Checkmate';
    if (score.type === 'draw') return 'Draw';
    if (score.type === 'special') return bound + 'Decisive / tablebase · raw ' + score.raw;
    return 'Unknown';
  }
  function decorateDCCPresentation(result) {
    const receipt = result.receipt || {}, rawMoves = result.allMoves || [];
    const decorateLine = line => {
      for (const sample of line.samples || []) sample.typedScore = dccScoreType(sample.score, sample, receipt);
      const last = line.samples?.at(-1);
      line.endScore = dccScoreType(line.endEval, last?.typedScore || {}, receipt);
    };
    for (const candidate of result.candidates || []) {
      const data = candidate.data || candidate;
      data.rawScore = dccScoreType(data.raw, rawMoves.find(move=>move.move===data.move) || {}, receipt);
      decorateLine(data);
      const floor = (data.samples || []).find(sample=>Number.isFinite(sample.score)&&sample.score===data.floor);
      data.floorScore = dccScoreType(data.floor, floor?.typedScore || {}, receipt);
      data.metricsAreCp = !!data.samples?.length && data.samples.filter(sample=>Number.isFinite(sample.score)).every(sample=>sample.typedScore.type==='cp');
      for (const branch of data.defense?.branches || []) decorateLine(branch);
    }
  }
  function formatDCCMetric(value, data) {
    if (!Number.isFinite(value)) return 'Unknown';
    return (value>0?'+':value<0?'−':'') + Math.abs(Math.round(value)) + (data.metricsAreCp ? ' cp' : ' mixed score units');
  }
  function labElement(tag, text, className) {
    const node = document.createElement(tag); if (text !== undefined) node.textContent = text;
    if (className) node.className = className; return node;
  }
  function showDCCDetails(r, fen = latestDCCReceipt?.fen || game.fen(), pinned = false) {
    const panel = document.getElementById('dccInfoPanel');
    if (!panel || !r) return;
    panel.replaceChildren();
    panel.appendChild(labElement('strong', `${uciToSan(fen, r.move)} · ${r.status}`));
    const path = labElement('div', undefined, 'dcc-info-path'), cursor = new Chess(fen);
    for (const sample of r.samples || []) {
      const played = DCC.play(cursor, sample.move);
      const button = labElement('button', `${played?.san || sample.move} · ${formatDCCScore(sample.score, sample.typedScore || sample)}`, 'dcc-path-move dcc-details-button');
      button.type = 'button';
      const moves = (r.samples || []).filter(s => s.ply <= sample.ply).map(s => s.move);
      button.onclick = () => { pauseLab(); studyUI?.preview({ fen, moves, title: 'Sampled DCC line', analysis: lastAnalysisResult?.receipt?.fen === fen ? lastAnalysisResult : null }); };
      path.appendChild(button);
    }
    if (!path.childNodes.length) path.textContent = 'No measured line available.';
    panel.appendChild(path);
    panel.appendChild(labElement('div', `Mover POV · floor ${formatDCCScore(r.floor, r.floorScore)} · variation ${formatDCCMetric(r.volatility, r)} · recovery ${formatDCCMetric(r.recovery, r)}. Observed ${r.observedPlies}/${r.targetPlies} plies; requested ${r.requestedPlies}; source PV depth ${r.pvDepth || 'unknown'}.`, 'dcc-info-summary'));
    if (r.gaps?.length) panel.appendChild(labElement('p', `Missing samples: ${r.gaps.join(', ')}. No transition is inferred across them.`));
    const contributions = labElement('details');
    contributions.appendChild(labElement('summary', 'What contributes to the DCC rank?'));
    const values = Object.entries(r.sensorContributions || {}).map(([name, value]) => `${name}: ${Number(value).toFixed(2)}`).join(' · ');
    contributions.appendChild(labElement('p', `${values}. Rank contributions are heuristic units, not centipawns. FEN complexity: ${Number(r.complexity).toFixed(3)}.`));
    panel.appendChild(contributions);
    if (r.defense) {
      const defense = labElement('details');
      defense.appendChild(labElement('summary', `Tested defenses · ${r.defense.complete ? 'planned coverage complete' : 'partial coverage'}`));
      defense.appendChild(labElement('p', 'These are sampled replies, not an exhaustive proof or forced-mate claim.'));
      for (const branch of r.defense.branches || []) {
        const b = new Chess(fen), names = (branch.moves || []).map(uci => DCC.play(b, uci)?.san || uci);
        const button = labElement('button', `${names.join(' ')} · ${formatDCCScore(branch.endEval, branch.endScore)} · ${branch.complete ? 'measured' : 'partial'}`, 'btn');
        button.type = 'button'; button.onclick = () => { pauseLab(); studyUI?.preview({ fen, moves: branch.moves, title: 'Tested opponent reply' }); };
        defense.appendChild(button);
      }
      for (const question of r.defense.questions || []) defense.appendChild(labElement('p', question.question));
      panel.appendChild(defense);
    }
    markDCCDetails(panel, r, fen, pinned);
    panel.style.display = 'block';
  }
  function dccClickAction() {
    return ['details', 'play', 'hybrid'].includes(settings.dccClickAction) ? settings.dccClickAction : 'hybrid';
  }
  function dccClickLabel(move) {
    return (dccClickAction() === 'details' ? 'Inspect ' : dccClickAction() === 'play' ? 'Play ' : 'Play and inspect ') + move;
  }
  function handleDCCCandidateClick(data, fen) {
    if (!data || fen !== game.fen() || playState.assistanceLocked) return;
    const mode = dccClickAction();
    const played = mode !== 'details' && playDCCCandidate(data.move, fen);
    if (mode !== 'play') showDCCDetails(data, fen, !!played);
  }
  function markDCCDetails(panel, data, fen, pinned) {
    pinnedDCCDetails = pinned ? { data, fen } : null;
    panel.dataset.fen = fen;
    if (pinned) {
      const origin = document.createElement('div');
      origin.className = 'dcc-info-summary';
      origin.textContent = `Selected ${uciToSan(fen, data.move)} (${data.move}) · analysis of the position before this move.`;
      origin.title = fen; panel.prepend(origin);
    }
  }
  function playDCCCandidate(move, fen) {
    // A rendered recommendation belongs to one exact position. Never replay a stale click.
    if (fen !== game.fen() || replayRunning || playState.assistanceLocked) return false;
    if (!DCC.play(new Chess(fen), move)) return false;
    if (simRunning) pauseSimulation('Paused to play the selected DCC candidate. Open Sim to choose engines and continue.');
    return playManualMove(move.slice(0, 2), move.slice(2, 4), move[4] || 'q') !== 'snapback';
  }
  function renderDCCView() {
    const panel = document.getElementById('dccAnalysisPanel');
    if (!panel) return;
    panel.style.display = dccViewActive ? 'block' : 'none';
    if (!dccViewActive) return;
    panel.replaceChildren();
    if (!latestDCCResults.length) {
      panel.appendChild(labElement('div', latestDCCReceipt?.status === 'pending' ? 'Measuring candidate lines…' : 'No evaluated candidates yet. Show Eval or try another position.', 'dcc-analysis-empty'));
      return;
    }
    const fen = latestDCCReceipt?.fen || game.fen(), receipt = latestDCCReceipt || {};
    panel.appendChild(labElement('div', `★ DCC · ${receipt.engineName || receipt.provider || 'pending source'} · Raw / End: typed source scores, mover POV. Move click: ${dccClickAction()} · change in Settings.`, 'dcc-policy-note'));
    const table = labElement('table', undefined, 'dcc-analysis-table'), head = labElement('thead'), header = labElement('tr');
    for (const label of ['Pick','Move','Raw','End','Stable','Plies']) header.appendChild(labElement('th', label));
    head.appendChild(header); table.appendChild(head); const body = labElement('tbody');
    latestDCCResults.forEach((r, i) => {
      const row = labElement('tr', undefined, 'dcc-analysis-row'); row.dataset.move = r.move;
      row.appendChild(labElement('td', r.isMdlPick ? '★' : String(i + 1)));
      const cell = labElement('td'), button = labElement('button', uciToSan(fen, r.move), 'dcc-details-button dcc-candidate-button');
      button.type = 'button'; button.dataset.move = r.move;
      button.setAttribute('aria-label', dccClickLabel(button.textContent)); button.title = dccClickLabel(button.textContent);
      button.onclick = () => handleDCCCandidateClick(r, fen); cell.appendChild(button); row.appendChild(cell);
      for (const value of [formatDCCScore(r.raw, r.rawScore, receipt), formatDCCScore(r.endEval, r.endScore, receipt), Number.isFinite(r.stability) ? Math.round(r.stability * 100) + '%' : '—', `${r.observedPlies}/${r.targetPlies}${r.complete ? '' : ' · ?'}`]) row.appendChild(labElement('td', value));
      body.appendChild(row);
    });
    table.appendChild(body); panel.appendChild(table);
    const coverage = receipt.coverage;
    const caption=labElement('div','','dcc-analysis-pv'),reason=labElement('span',receipt.reason||'');
    reason.setAttribute('translate','no');caption.append(reason,' ',labElement('span',`${receipt.completed || 0}/${receipt.total || latestDCCResults.length} complete`),' · ',labElement('span',`${receipt.calls || 0} probes`));
    caption.append(`${receipt.limited ? ' · funding limit reached' : ''}. ${coverage ? `${coverage.eligibleInspected}/${coverage.eligible} near-tied candidates inspected; ${coverage.unscoredLegal || 0} legal moves without a source score.` : ''} DCC rank is a heuristic, not an engine evaluation.`);
    panel.appendChild(caption);
  }
  function applyDCCOnlyBadges() {
    if (!settings.dccOnly) return;
    document.querySelectorAll('.overlay').forEach(ov => {
      const index = latestDCCResults.findIndex(r => r.move === ov.dataset.move);
      if (index < 0) { ov.style.opacity = '0.45'; return; }
      const r = latestDCCResults[index];
      ov.style.opacity = '1';
      ov.childNodes.forEach(n => { if (n.nodeType === 3) n.textContent = ''; });
      let label = ov.querySelector('.dcc-only-label');
      if (!label) { label = document.createElement('span'); label.className = 'dcc-only-label'; ov.prepend(label); }
      label.textContent = `${index + 1}${r.complete ? '' : '?'}`;
    });
  }

  // ── Match Accuracy Tracker ──────────────────────────────────────
  let matchStats = { chessdbMatch: 0, dccMatch: 0, totalMoves: 0 };

  function updateMatchAccuracy() {
    const el = document.getElementById('dccAccuracyPanel');
    if (!el) return;
    if (matchStats.totalMoves === 0) {
      el.style.display = 'none';
      return;
    }
    const cdbPct = Math.round(100 * matchStats.chessdbMatch / matchStats.totalMoves);
    const dccPct = Math.round(100 * matchStats.dccMatch / matchStats.totalMoves);
    el.innerHTML = `
      <span class="acc-label">ChessDB accuracy:</span> <span class="acc-val">${cdbPct}%</span>
      &nbsp;|&nbsp;
      <span class="acc-label">DCC accuracy:</span> <span class="acc-val ${dccPct > cdbPct ? 'acc-better' : ''}">${dccPct}%</span>
      <span class="acc-count">(${matchStats.totalMoves} moves)</span>
    `;
    el.style.display = 'block';
  }

  // Track accuracy when user navigates through a loaded PGN
  function trackMoveAccuracy(playedMoveSan, allMoves, dccData) {
    if (!lastLoadedPGN || allMoves.length === 0) return;
    // Convert SAN to UCI-ish for comparison
    const probe = new Chess(game.fen());
    // allMoves[0] is chessdb best
    const chessdbBest = allMoves[0]?.move;
    // Find the played move's UCI
    const hist = game.history({ verbose: true });
    const lastPlayed = hist[hist.length - 1];
    if (!lastPlayed) return;
    const playedUCI = lastPlayed.from + lastPlayed.to;

    matchStats.totalMoves++;
    if (chessdbBest && playedUCI.startsWith(chessdbBest.slice(0, 4))) {
      matchStats.chessdbMatch++;
    }
    // DCC: check if the played move matches the DCC-preferred move
    // (highest stability + trend among top moves with lookahead data)
    if (dccData && dccData.bestMove) {
      if (playedUCI.startsWith(dccData.bestMove.slice(0, 4))) {
        matchStats.dccMatch++;
      }
    }
    updateMatchAccuracy();
  }


  /* ------------------------------------------------------------------
     8. APPLY SETTINGS  (theme, fonts, sizes, format‑label)
  ------------------------------------------------------------------*/
  function applySettings() {
    document.getElementById('settingSFDepth').value = settings.sfAnalysisDepth;
    document.getElementById('settingSFEngine').value = settings.sfCardMode;
    const slot6El = document.getElementById('settingCardSlot6');
    if (slot6El) slot6El.value = settings.slot6Engine || 'reckless';
    const slot5El = document.getElementById('settingCardSlot5');
    if (slot5El) slot5El.value = settings.slot5Engine || 'lc0';
    positionEval.render();
    document.getElementById('settingEvalMode').value = settings.evalMode;
    /* theme */
	document.body.classList.toggle('light-theme', settings.theme === 'light');
	// sync the Settings-panel checkbox
	document.getElementById('settingTheme').checked = (settings.theme === 'light');
	document.body.style.background =
	  settings.theme === 'dark' ? settings.bg : '';
	  
	/* board orientation */
	board.orientation(settings.flipBoard ? 'black' : 'white');
    positionEval.render();

    /* CSS vars */
    document.documentElement.style.setProperty('--overlay-font', settings.font);
    document.documentElement.style.setProperty('--moves-font',  settings.font);
    document.documentElement.style.setProperty('--analysis-font', settings.font);
    document.documentElement.style.setProperty('--piece-scale',
      { small: .6, medium: .8, big: 1 }[settings.pieceSize]);


	//— center all pieces based on the new scale
	const boardEl = document.getElementById('board');
	const squareW = boardEl.clientWidth / 8;
	const scale   = { small: .6, medium: .8, big: 1 }[settings.pieceSize];
	const offset  = (squareW * (1 - scale)) / 2;
	document.querySelectorAll('#board img').forEach(img => {
	  const m = img.style.transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
	  if (!m) return;
	  const tx = parseFloat(m[1]) + offset;
	  const ty = parseFloat(m[2]) + offset;
	  img.style.transform = `translate(${tx}px, ${ty}px)`;
	});

    /* history height */
    const histHeight = { smallest: '60px', small:'140px', medium:'300px', big:'450px' }[settings.historySize];
    document.getElementById('moves').style.height = histHeight;
    // v0.6.1: DCC panel matches history height
    const dccPanel = document.getElementById('dccAnalysisPanel');
    if (dccPanel) { dccPanel.style.maxHeight = histHeight; dccPanel.style.overflowY = 'auto'; }

    /* format toggle label:  "FEN | pgn"  or  "fen | PGN" 
    document.getElementById('btnFormat').innerText =
      settings.ioFormat === 'fen' ? 'FEN|pgn' : 'fen|PGN'; */

    /* OLD labesl: format toggle label:  "FEN | pgn"  or  "fen | PGN" */
    document.getElementById('btnFormat').innerText =
      settings.ioFormat === 'fen' ? 'FEN|pgn' : 'PGN|fen';

    /* NEW labels: format toggle label: bold the active part */
    const btnFormat = document.getElementById('btnFormat');
    btnFormat.innerHTML =
      settings.ioFormat === 'fen'
        ? '<strong>FEN</strong>|pgn'
        : '<strong>PGN</strong>|fen';

    document.getElementById('settingDrawDelay').value         = settings.drawDelay;
    document.getElementById('settingBadgeInitialDelay').value = settings.badgeInitialDelay;
    document.getElementById('settingRetryInterval').value     = settings.retryInterval;
    document.getElementById('settingTryLaterDuration').value  = settings.tryLaterDuration;

    // ─── NEW: sync “Double Size” setting & apply it ────────────────
    document.getElementById('settingDoubleBoard').checked = settings.doubleBoard;
    // reuse the boardEl you declared above; no const here
    if (settings.doubleBoard) boardEl.classList.add('scaled');
    else boardEl.classList.remove('scaled');
    board.resize(); // tell chessboard.js to recalculate dimensions

    // ─── DCC Lookahead settings sync ─────────────────────────────────
    const dccEl = document.getElementById('settingDccEnabled');
    if (dccEl) dccEl.checked = settings.dccEnabled;
    const mainDccEl = document.getElementById('analysisDCC');
    if (mainDccEl) mainDccEl.checked = settings.dccEnabled;
    const dccClickEl = document.getElementById('settingDccClickAction');
    if (dccClickEl) dccClickEl.value = dccClickAction();
    const dccDepthEl = document.getElementById('settingDccDepth');
    if (dccDepthEl) dccDepthEl.value = settings.dccDepth;
    const dccTopEl = document.getElementById('settingDccTopCandidates');
    if (dccTopEl) dccTopEl.value = settings.dccTopCandidates;
    const dccFloorEl = document.getElementById('settingDccEvalFloor');
    if (dccFloorEl) dccFloorEl.value = settings.dccEvalFloor;
    for (const [id, key] of Object.entries({ settingDccPolicy: 'dccPolicy', settingDccDefenseCheck: 'dccDefenseCheck',
      settingDccDefenseCandidates: 'dccDefenseCandidates', settingDccDefensePlies: 'dccDefensePlies', settingDccStructureMode: 'dccStructureMode' })) {
      const el = document.getElementById(id); if (!el) continue;
      if (el.type === 'checkbox') el.checked = !!settings[key]; else el.value = settings[key];
    }
    for (const sensor of ['stability', 'floor', 'volatility', 'trend', 'structure']) {
      const el = document.getElementById('settingDccSensor' + sensor[0].toUpperCase() + sensor.slice(1));
      if (el) el.checked = settings.dccSensors?.[sensor] !== false;
    }
    const dccOnlyEl = document.getElementById('settingDccOnly');
    if (dccOnlyEl) dccOnlyEl.checked = settings.dccOnly;
    const simSpeedEl = document.getElementById('settingSimSpeed');
    if (simSpeedEl) simSpeedEl.value = settings.simSpeed;
    const simEvalEl = document.getElementById('settingSimEval');
    if (simEvalEl) simEvalEl.checked = settings.showSimEval !== false;
    if (simRunning && lastDecision) renderSimDecision(lastDecision.pick, lastDecision.fen, lastDecision.caption);
    const simGamesEl = document.getElementById('settingSimGames');
    if (simGamesEl) simGamesEl.value = settings.simGames;
    const takeoverEl = document.getElementById('settingDccTakeover');
    if (takeoverEl) takeoverEl.value = settings.dccTakeover;
    const dccInfoPanel = document.getElementById('dccInfoPanel');
    if (dccInfoPanel && !settings.dccEnabled) dccInfoPanel.style.display = 'none';
    const dccAccPanel = document.getElementById('dccAccuracyPanel');
    if (dccAccPanel && !settings.dccEnabled) dccAccPanel.style.display = 'none';
    // v0.6.0: Opponent model sync
    const oppModelEl = document.getElementById('settingOpponentModel');
    if (oppModelEl) oppModelEl.value = settings.opponentModel;
    const coachModeEl = document.getElementById('coachModeSelect');
    if (coachModeEl) coachModeEl.value = settings.coachMode || 'key-moments';
    setCoachPanelOpen(!!settings.coachOpen);
    // ─────────────────────────────────────────────────────────────────
	
  }

  /* ------------------------------------------------------------------
     9. FETCH ANNOTATIONS (ChessDB.cn)
  ------------------------------------------------------------------*/
  function hasMeasuredDCCChoice(analysis) {
    return !!analysis?.candidates?.some(candidate => candidate.move === analysis.dcc1Move && candidate.data?.isMdlPick) &&
      /^(Raw and DCC agree|DCC preference|Verified immediate checkmate)/.test(analysis.receipt.reason || '') &&
      (analysis.receipt.provider !== 'SF' || analysis.receipt.status === 'complete');
  }
  function showAnalysisCandidates(moves, provider, analysis) {
    const panel = document.getElementById('analysisCandidates');
    if (!panel) return;
    panel.replaceChildren(); panel.style.display = moves.length ? 'block' : 'none';
    if (!moves.length) return;
    const title = document.createElement('strong'); title.textContent = `${analysis?.receipt?.engineName || (provider === 'SF' ? 'Stockfish 18 Lite' : provider === '8ZC' ? '8zChess (8zVC)' : provider === 'BER' ? 'Berserk 14' : 'ChessDB')} · raw #1 ${uciToSan(game.fen(), moves[0].move)}`;
    panel.appendChild(title);
    for (const move of moves.slice(0, Math.min(settings.topN || 5, 8))) {
      const row = document.createElement('div');
      const neural = move.scoreType === 'q' ? window.ChessEvalBar.neuralScore(move.nativeQ, move.wdl) : null;
      const displayCp = neural?.cp ?? null;
      const score = move.scoreType === 'q' ? displayCp === null ? '—' : `${displayCp > 0 ? '+' : ''}${displayCp} cp` : move.scoreType === 'mate' ? `#${move.mateIn}` : `${move.score >= 0 ? '+' : ''}${move.score} cp`;
      if (move.scoreType === 'q') row.title = neural ? `LC Zero ${neural.description} · root player perspective · model estimates` : 'LC Zero evaluation unavailable';
      const pv = move.pv?.slice(0, 5).join(' ') || '';
      row.textContent = `${uciToSan(game.fen(), move.move)} · ${score}${move.depth ? ` · depth ${move.depth}` : ''}${pv ? ' · PV ' + pv : ''}`;
      panel.appendChild(row);
    }
    if (analysis?.receipt) {
      const detail = document.createElement('div');
      const choice=labElement('span',`${hasMeasuredDCCChoice(analysis) ? 'DCC choice' : 'Raw choice retained'} ${analysis.dcc1Move ? uciToSan(game.fen(), analysis.dcc1Move) : '—'}`);
      const reason=labElement('span',analysis.receipt.reason || analysis.receipt.status);reason.setAttribute('translate','no');
      detail.append(choice,' · ',reason,' · ',labElement('span',`${analysis.receipt.calls || 0} probes`));
      panel.appendChild(detail);
    }
  }
  async function fetchAnnotations({ refreshCDB = false } = {}) {
    syncSFAnalysisControl();
    if (!showEval || simRunning || replayRunning || (playState.active && playState.assistanceLocked)) return;
    const fen=game.fen(),generation=analysisGeneration,epoch=activityEpoch,requestId=++annotationRequestId;
    const current=()=>requestId===annotationRequestId&&generation===analysisGeneration&&epoch===activityEpoch&&game.fen()===fen&&showEval&&!simRunning&&!replayRunning;
    const status=document.getElementById('analysisSourceStatus');
    activeLookaheadId++;positionEval.markComparisonPending?.(fen);
    document.querySelectorAll('.overlay').forEach(el=>el.remove());
    status.textContent='Loading position data…';
    let cdb;
    try{cdb=settings.cdbEnabled===false?{moves:[],reason:'CDB disabled'}:await cachedFetchChessDB(fen,{force:refreshCDB});}
    catch(error){if(!current())return;cdb={moves:[],reason:'CDB unavailable: '+error.message};}
    if(!current())return;
    const selected=settings.analysisSource;
    recordSourceMoves('CDB',fen,cdb,{providerPositionContext:'fen-only'});
    positionEval.updateSource(fen,cdb.moves[0]?.score,'CDB',null,cdb.moves[0]?uciToSan(fen,cdb.moves[0].move):null);
    if(selected==='cdb'){
      activeAnalysisProvider='CDB';activeAnalysisFen=fen;
      positionEval.update(fen,cdb.moves[0]?.score,'CDB',true);
      cdb.moves.slice(0,settings.topN||5).forEach((move,i)=>annotateMove(move.move,move.score,i===0,'CDB',move));
      showAnalysisCandidates(cdb.moves,'CDB');
    }
    // CDB and its DCC card remain useful even while a local source is selected.
    const dcc=cdb.moves.length?runDCCLookahead(cdb.moves,fen):null;
    if(window.ChessEngineRegistry?.supported(selected)){
      const cached=engineCards?.get(selected,fen);
      if(cached?.lines?.length){publishEngineSnapshot(cached,{depth:cached.requestedDepth});status.textContent=(cached.engine?.name||selected)+' · cached analysis';}
      else status.textContent=(window.ChessEngineRegistry?.label(selected)||selected)+' · ready, press Deeper search';
    }else status.textContent=selected==='cdb'?(cdb.moves.length?'ChessDB · position data':cdb.reason||'ChessDB unavailable'):
      (selected==='8zchess'?'8zChess':selected==='reckless'?'Reckless':'LCZero')+' · unavailable in this release';
    if(dcc)await dcc;
    else if(selected==='cdb'||['reckless','lc0'].includes(selected)){
      const fallback=engineCards?.get(settings.sfCardMode,fen)||engineCards?.get('8zchess',fen)||engineCards?.get('berserk',fen);
      if(fallback?.lines?.length)publishEngineSnapshot(fallback,{depth:fallback.requestedDepth});
      else{latestDCCResults=[];latestDCCReceipt={status:'unknown',reason:'No measured DCC source'};
        positionEval.updateDCC(fen,null,null,'unavailable');renderDCCView();}
    }
  }

  /* ------------------------------------------------------------------
     10. BOARD OVERLAYS / HISTORY RENDER (unchanged logic)
  ------------------------------------------------------------------*/
  function annotateMove(move, score, best, source = 'CDB', detail = null) {
    const sq   = move.slice(2, 4);
    const cell = document.querySelector(`.square-${sq}`);
    if (!cell) return;

	// Raw #1 wins when two legal moves reach the same square. Compare stored
	// numeric scores for other badges; visible mate/dot labels are not numbers.
	const nativeQ = detail?.scoreType === 'q' ? detail.nativeQ : null;
	const newScore = detail?.scoreType === 'q' ? (Number.isFinite(nativeQ) && Math.abs(nativeQ) <= 1 ? nativeQ : NaN) : Number(score);
	const existingOv = cell.querySelector('.overlay');
	if (existingOv) {
	  if (existingOv.dataset.rawBest === 'true' && !best) return;
	  const oldScore = existingOv.dataset.rawScore === '' ? NaN : Number(existingOv.dataset.rawScore);
	  if (!best && Number.isFinite(oldScore) && (!Number.isFinite(newScore) || oldScore >= newScore)) return;
	  existingOv.remove();              // remove the old, keep going to draw new
	}
	
	// create the badge and tag it with its raw move string
	const ov  = document.createElement('div');
	ov.dataset.move = move;
	ov.dataset.rawScore = Number.isFinite(newScore) ? String(newScore) : '';
	ov.dataset.rawBest = String(!!best);
	const neural = detail?.scoreType === 'q' ? window.ChessEvalBar.neuralScore(nativeQ, detail.wdl) : null;
	const num = detail?.scoreType === 'q' ? neural?.cp ?? null : parseInt(score, 10);
	ov.innerText = settings.notation==='dot' ? '•' : detail?.scoreType==='q' ? (num === null ? '—' : (num > 0 ? '+' : '') + num) : detail?.scoreType === 'mate' ? `#${detail.mateIn}` : (detail?.bound==='lower'?'≥':detail?.bound==='upper'?'≤':'')+(num>0?`+${num}`:String(num));
	ov.title = `${source} ${detail?.scoreType==='q' ? (neural ? neural.description + ' · root player perspective · model estimates' : 'evaluation unavailable') : detail?.scoreType === 'mate' ? 'mate ' + detail.mateIn : num + ' cp'} · ${best ? 'raw #1' : 'candidate'}`;

	const badgeClass = detail?.scoreType==='q' ? (num === null || Math.abs(num) <= 20 ? 'zero' : num > 0 ? 'positive' : 'negative') : Math.abs(num) <= 20 ? 'zero'
					: num > 0 ? 'positive'
					: 'negative';

	ov.className = best ? 'overlay best' : `overlay ${badgeClass}`;

	ov.onclick = e => {
	  e.stopPropagation();
      if (playState.active || simRunning || replayRunning) return;
      if (!workspace.beforeMove()) return;
      const fenBeforeMove = game.fen();
	  // Capture the position before branching
	  const curBefore = game.history().map(x => x.san);
	  const refBefore = fullHistory.map(x => x.san).slice(0, curBefore.length + 1);

	  // Execute the move
	  const m = game.move({ from: move.slice(0,2), to: sq, promotion: move[4] || 'q' });
	  if (m) {
        if (!workspace.recordMove(fenBeforeMove, m) && workspace.isTimed()) { game.undo(); updateBoard(false); return; }
		// Compare to the original PGN path
		const curAfter = game.history().map(x => x.san);
		const refAfter = fullHistory.map(x => x.san).slice(0, curAfter.length);
		if (JSON.stringify(curAfter) !== JSON.stringify(refAfter) && branchIndex < 0) {
		  branchIndex = curBefore.length - 1;
		}

	  }

  	  lastAction = 'move';
	  window._skipDivergedReset = true;
	  updateBoard(false);
	};

	// ── DCC: click to show eval path in info panel ──────────────
	ov.addEventListener('click', (e) => {
	  if (ov.dataset.dccMove) {
	    showDCCInfoPanel(ov);
	  }
	}, true);
		// hover preview disabled intentionally; click remains active

	// clear preview highlights on mousedown (before your existing click logic runs)
	ov.addEventListener('mousedown', () => {
      document.querySelector(`.square-${move.slice(0, 2)}`)?.classList.remove('preview-square');
	  cell.classList.remove('preview-square');
	});
	// ──────────────────────────────────────────────────────────────────────────


    cell.appendChild(ov);
    // if badges arrive after “Try Later”, flip the button back
    const btn = document.getElementById('btnHideEval');
    if (btn && btn.innerText === 'Try Later') { setHideEvalLabel(showEval); btn.style.background = ''; }

  }

  function highlightLast() {
    prevHighlight.forEach(sq=>{
      const el=document.querySelector(`.square-${sq}`);
      if(el) el.classList.remove('highlightSquare');
    });
    prevHighlight = [];

    const hist = game.history({ verbose:true });
    if (!hist.length) return;
    const last = hist[hist.length-1];
    ['from','to'].forEach(k=>{
      const el=document.querySelector(`.square-${last[k]}`);
      if(el){ el.classList.add('highlightSquare'); prevHighlight.push(last[k]); }
    });
  }

  function renderHistory() {
    const display = document.getElementById('workspaceDisplay');
    const savedScroll = display?.scrollTop || 0;
    const anchor = display && Array.from(display.querySelectorAll('#moves tr[data-history-pair]'))
      .find(row => row.getBoundingClientRect().bottom > display.getBoundingClientRect().top);
    const anchorKey = anchor?.dataset.historyPair;
    const anchorOffset = anchor ? anchor.getBoundingClientRect().top - display.getBoundingClientRect().top : null;
    const focusedPly = document.activeElement?.dataset?.historyPly;
    const div=document.getElementById('moves'); div.innerHTML='';
    const tbl=document.createElement('table');
    const pairs=[];
    let moveNumber = Number((game.header().FEN || getStartFen()).split(' ')[5]);
    fullHistory.forEach((move, i) => {
      if (!pairs.length || move.color === 'w') pairs.push({ number: moveNumber, iW: -1, iB: -1 });
      const pair = pairs[pairs.length - 1];
      pair[move.color] = move;
      pair[move.color === 'w' ? 'iW' : 'iB'] = i;
      if (move.color === 'b') moveNumber++;
    });

    const rev=pairs.slice().reverse(), total=rev.length, cur=game.history().length-1;
    rev.forEach((p,idx)=>{
      const tr=document.createElement('tr');
      tr.dataset.historyPair = `${p.iW}:${p.iB}:${p.w?.san || ''}:${p.b?.san || ''}`;
      if(p.iW===cur||p.iB===cur) tr.classList.add('selected');
      const tdNum=document.createElement('td');
      tdNum.textContent=`${p.number}.`; tr.appendChild(tdNum);

      ['W','B'].forEach(col=>{
        const mv=p[`i${col}`]>=0 ? p[col.toLowerCase()] : null;
        const td=document.createElement('td');
        td.className='move';
        if(mv){
          const plyIdx = p[`i${col}`];
          td.dataset.historyPly = String(plyIdx);
          workspace.decorate(td, plyIdx, mv);
          const jumpBtn = document.createElement('button');
          jumpBtn.type = 'button';
          jumpBtn.className = 'move-jump-btn';
          jumpBtn.textContent = mv.san;
          jumpBtn.setAttribute('aria-label', `Go to ${mv.san} at ply ${plyIdx + 1}`);
          jumpBtn.onclick = () => jumpTo(plyIdx);
          if (plyIdx === cur) td.classList.add('current');
          const infoBtn = document.createElement('button');
          infoBtn.type = 'button';
          infoBtn.className = 'move-review-info-btn';
          infoBtn.textContent = 'ⓘ';
          infoBtn.setAttribute('aria-label', `Review hint for ${mv.san} at ply ${plyIdx + 1}`);
          let hoverTimer = null;
          const populateHint = () => {
            const movesList = fullHistory.map(m => (m.from || '') + (m.to || '') + (m.promotion || ''));
            const gk = window.ChessGameReview?.hashText
              ? window.ChessGameReview.hashText(movesList.join(' '))
              : (window.ChessSha256?.sha256 ? window.ChessSha256.sha256(movesList.join(' ')) : 'current-game');
            window.ChessGameStatsEvidence?.getGameSnapshot?.({ gameKey: gk, totalPlies: fullHistory.length })
              .then(snap => {
                const stats = window.ChessGameStatsScore?.computeGameStatistics?.(snap);
                const entry = stats?.perPly?.[plyIdx];
                if (!entry) return;
                infoBtn.title = entry.category === 'COMPARABLE'
                  ? (window.ChessGameStatsScore?.formatComparableEntry
                      ? window.ChessGameStatsScore.formatComparableEntry(mv.san, entry)
                      : `${mv.san} · #${entry.relativeRank} · −${entry.lossCp} cp · ${entry.points}/100`)
                  : `${mv.san} · ${entry.category}`;
              }).catch(() => {});
          };
          infoBtn.addEventListener('mouseenter', () => {
            clearTimeout(hoverTimer);
            hoverTimer = setTimeout(populateHint, 260);
          });
          infoBtn.addEventListener('focus', populateHint);
          infoBtn.addEventListener('mouseleave', () => clearTimeout(hoverTimer));
          infoBtn.addEventListener('click', event => {
            event.stopPropagation();
            window.ChessReviewUI?.openAt?.(plyIdx);
          });
          td.append(jumpBtn, infoBtn);
		  if (
		    divergedIndex >= 0 &&
		    // only highlight once current history index ≥ divergence index
		    (game.history().length - 1) >= divergedIndex &&
		    p[`i${col}`] === divergedIndex
		  ) {
		    td.classList.add('diverged');
		  }

        }
        tr.appendChild(td);
      });
      tbl.appendChild(tr);
    });
    div.appendChild(tbl);

    // Automated play never scrolls the reading area or page. User navigation
    // may reveal a selected row, within this central area only.
    const selected = tbl.querySelector('tr.selected');
    if (display && !display.classList.contains('is-deep-analysis')) {
      if (simRunning || replayRunning || playState.autoPilot) {
        const restored = anchorKey && Array.from(tbl.querySelectorAll('tr')).find(row => row.dataset.historyPair === anchorKey);
        if (restored && anchorOffset !== null) display.scrollTop += restored.getBoundingClientRect().top - display.getBoundingClientRect().top - anchorOffset;
        else display.scrollTop = savedScroll;
        if (focusedPly !== undefined) tbl.querySelector(`[data-history-ply="${focusedPly}"]`)?.focus({ preventScroll: true });
      }
      else if (selected && !dccViewActive) {
        const row = selected.getBoundingClientRect(), area = display.getBoundingClientRect();
        if (row.top < area.top || row.bottom > area.bottom) {
          display.scrollTop += row.top - area.top - (display.clientHeight - row.height) / 2;
        }
      }
    }

  }

  /* ------------------------------------------------------------------
     11. UPDATE BOARD
  ------------------------------------------------------------------*/
	function updateBoard(reset, save = true) {
	  // — Cancel any pending draw banner if we move again —
	  if (window.drawBannerTimeoutId) {
		clearTimeout(window.drawBannerTimeoutId);
		window.drawBannerTimeoutId = null;
		if (window.prevGameTitle) {
		  document.getElementById('gameTitle').innerHTML = window.prevGameTitle;
		  window.prevGameTitle = null;
		}
	  }

      const activityHistory={startFen:game.header().FEN||new Chess().fen(),moves:game.history({verbose:true}).map(normalizeUci)};
      activityPositionKey=JSON.stringify([game.fen(),activityHistory]);
      refreshAnalysisActivity();
      const evalContext=JSON.stringify([game.fen(),activityHistory.startFen,activityHistory.moves]);
      const positionChanged=evalContext!==evalHistoryFingerprint;
      if(positionChanged){positionEval.clearLocalSources?.(game.fen());positionEval.clearDCC?.(game.fen());evalHistoryFingerprint=evalContext;}
	  engineCards?.positionChanged();
	  board.position(game.fen());
	  positionEval.render();
	  document.querySelectorAll('.overlay,.next-dot').forEach(el => el.remove());
	  const candidatesPanel = document.getElementById('analysisCandidates');
	  if (candidatesPanel) { candidatesPanel.replaceChildren(); candidatesPanel.style.display = 'none'; }
	  // Only a changed position/history invalidates measured DCC evidence.
	  if(positionChanged)invalidateDCCAnalysis();
	  renderDCCView();
	  if(positionChanged)updateDCCProgress(0, 0);
	  // Hide DCC info panel on board change
	  const dccPanel = document.getElementById('dccInfoPanel');
      if (lastAction === 'history' || (reset && !playState.active)) pinnedDCCDetails = null;
      if (pinnedDCCDetails) showDCCDetails(pinnedDCCDetails.data, pinnedDCCDetails.fen, true);
      else if (dccPanel) dccPanel.style.display = 'none';
      const decisionPanel = document.getElementById('simDecisionPanel');
      if (decisionPanel && !lastDecision) decisionPanel.style.display = 'none';
      else if (lastDecision) renderSimDecision(lastDecision.pick, lastDecision.fen, 'Last decision');
	  
		if (reset) {
		  // only reload original PGN on a true reset
		  if (!window._skipDivergedReset) {
			fullHistory = game.history({ verbose: true });
			// apply our parsed “in-book” flags
			fullHistory.forEach((mv,i) => {
			  mv.book = Boolean(bookFlags[i]);
			});			
			divergedIndex = -1;
		  }
		  // clear the skip-reset flag for next time
		  window._skipDivergedReset = false;
		}

    // Browsing history selects a cursor; only a played move replaces the line.

    // ─── Combined branching & history update ───
    if (!reset && lastAction === 'move') {
      const cur = game.history();
      const ref = fullHistory.map(x => x.san).slice(0, cur.length);
      // record the first branch point
      // if (JSON.stringify(cur) !== JSON.stringify(ref) && divergedIndex < 0) {
      if (fullHistory.length > cur.length
          && JSON.stringify(cur) !== JSON.stringify(ref)
          && divergedIndex < 0) {
        divergedIndex = cur.length - 1;
      }
      // always rebuild history to include the new move
      fullHistory = game.history({ verbose: true });
      if (!window._skipDivergedReset) {
        branchIndex = -1;
      }
    }
    // Capture after the newest move/branch has updated the complete line.
    if (save) persistGame();
    // clear the action flag
    lastAction = null;

	// always re-render history & highlight
	renderHistory();
	highlightLast();
    const context = getLabContext();
    labListeners.forEach(listener => listener(context));
	  
	  // record current move index for the “return to last spot” link
	  if (!reset) {
	    lastMoveIndex = game.history().length - 1;
	  }



	// ─── Draw‐detection banner (use custom threefold check) ──────────────────────────────────
	{
	  const titleEl   = document.getElementById('gameTitle');
	  const prevTitle = window.prevGameTitle || titleEl.innerHTML;
	  let   drawMsg   = null;

	  // 1) Insufficient material
	  if (game.insufficient_material && game.insufficient_material()) {
		drawMsg = 'Draw — insufficient material';
	  }
	  // 2) Stalemate
	  else if (game.in_stalemate && game.in_stalemate()) {
		drawMsg = 'Draw — stalemate';
	  }
	  // 3) Three-fold repetition (custom)
	  else {
        const count = game.in_threefold_repetition() ? 3 : 0;
		if (count >= 3) {
		  drawMsg = 'Draw — threefold repetition';
		}
		// 4) Fifty-move rule
		else {
		  const halfmoves =
			typeof game._half_moves === 'number'
			  ? game._half_moves
			  : parseInt(game.fen().split(' ')[4], 10);
		  if (halfmoves >= 100) {
			drawMsg = 'Draw — fifty-move rule';
		  }
		}
	  }

	  if (drawMsg) {
		// clear any pending banner
		if (window.drawBannerTimeoutId) {
		  clearTimeout(window.drawBannerTimeoutId);
		  window.drawBannerTimeoutId = null;
		}
		// show the message, then restore the title
		window.prevGameTitle      = prevTitle;
		titleEl.innerHTML         = drawMsg;
		window.drawBannerTimeoutId = setTimeout(() => {
		  titleEl.innerHTML         = window.prevGameTitle;
		  window.prevGameTitle      = null;
		  window.drawBannerTimeoutId = null;
		}, settings.drawDelay);
	  }
	}
	// ───────────────────────────────────────────────────────────────────────────────────────────




	  if (showEval) {
		setTimeout(fetchAnnotations, 0);
		document.querySelectorAll('.overlay').forEach(o => o.style.display = 'block');

		const overlays = document.querySelectorAll('.overlay');
		const btn = document.getElementById('btnHideEval');
		  if (overlays.length === 0 && settings.topN > 0 && settings.analysisSource === 'cdb') {
		  setTimeout(() => {
			if (document.querySelectorAll('.overlay').length === 0) {
			  evalRetries = 0;
			  btn.innerText = 'Calc... 2x 6s';
			  btn.style.background = '#9c27b0';
			  startEvalRetry();
			}
		  }, settings.badgeInitialDelay);
		}
	  } else {
		document.querySelectorAll('.overlay').forEach(o => o.style.display = 'none');
	  }

		// ─── Next-move dot ──────────────────────────────────────────────
		if (settings.nextDot && showEval) {
		  const idx = game.history().length;
		  if (idx < fullHistory.length) {
			const nm = fullHistory[idx];
			['to','from'].forEach(k => {
			  const cell = document.querySelector(`.square-${nm[k]}`);
			  if (cell) {
				const d = document.createElement('div');
				// light-green for in-book moves
				const isBook = nm.book === true;
				d.className = isBook
				  ? 'next-dot book-dot'
				  : 'next-dot';
				d.style.bottom = '4px';
				d.style.left   = '4px';
				cell.appendChild(d);
			  }
			});
		  }
		}

	}
// ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

  
    /* ------------------------------------------------------------------
     11.5 AUTO EVAL RETRY LOGIC (after badges fail to load)
  ------------------------------------------------------------------*/
function startEvalRetry() {
  evalRetryTimer = setInterval(() => {
    evalRetries++;
    fetchAnnotations();
    const overlays = document.querySelectorAll('.overlay');
    const btn = document.getElementById('btnHideEval');

    if (overlays.length > 0) {
      // Got annotations—stop retrying and reset button
      clearInterval(evalRetryTimer);
      setHideEvalLabel(showEval);
      btn.style.background = '';
    } else if (evalRetries >= 2) {  // Two retries exhausted
      clearInterval(evalRetryTimer);
      // Show “Try Later” for 3 seconds
      btn.innerText = 'Try Later';
      btn.style.background = '#9c27b0';
      setTimeout(() => {
        // Revert back to default
        setHideEvalLabel(showEval);
        btn.style.background = '';
      }, settings.tryLaterDuration);
    }
  }, settings.retryInterval);
}

  /* ------------------------------------------------------------------
     12. JUMP TO MOVE & NAV BUTTONS
  ------------------------------------------------------------------*/
function jumpTo(i, { preserveTiming = false } = {}){
  if (playState.active || replayRunning) return;
  if (simRunning) pauseSimulation('Paused at the selected move. Open Sim to choose engines and continue.');
  const headers = game.header();
  game.load(headers.FEN || new Chess().fen());
  Object.entries(headers).forEach(([k,v]) => game.header(k,v));
  fullHistory.forEach((m,idx)=>{ if(idx<=i) game.move(m.san); });
  if (!preserveTiming) workspace.history();
  lastAction = 'history';
  updateBoard(false);
}

  ['first','prev','next','last'].forEach(id=>{
    document.getElementById(id).onclick=()=>{
      if (playState.active || replayRunning) return;
      if (simRunning) pauseSimulation();
      if(id==='first') jumpTo(-1);
      else if(id==='prev'){
        game.undo();
        workspace.history();
        updateBoard(false);
      }
      else if(id==='next'){
        const m=fullHistory[game.history().length];
        if(m){
          game.move(m.san);
          workspace.history();
          updateBoard(false);
        }
      }
      else jumpTo(fullHistory.length-1);
    };
  });


  /* ------------------------------------------------------------------
     13. ROW 1  (Format | Input | Copy)
  ------------------------------------------------------------------*/
  document.getElementById('btnFormat').onclick = () => {
    settings.ioFormat = settings.ioFormat==='fen' ? 'pgn' : 'fen';
    saveSettings(); applySettings();
  };

  document.getElementById('btnInput').onclick = async () => {
    if (playState.active || simRunning || replayRunning) return;
    const value = prompt(settings.ioFormat === 'fen' ? 'FEN (optionally followed by moves in UCI)' : 'Paste PGN');
    if (!value) return;
    const probe = new Chess();
    try {
      if (settings.ioFormat === 'fen') {
        const [fen, line] = value.trim().split(/\s+moves\s+/);
        if (!probe.load(fen)) throw new Error('Invalid FEN');
        for (const uci of (line || '').split(/\s+/).filter(Boolean)) if (!DCC.play(probe, uci)) throw new Error('Illegal move: ' + uci);
        lastLoadedPGN = null; bookFlags = [];
      } else {
        const outcome = await loadStudyPGNWithOutcome(value);
        handleLoadStudyOutcome(outcome);
        return;
      }
      game.load_pgn(probe.pgn());
      if (!probe.history().length) game.load(probe.fen());
      workspace.reset();
      window._skipDivergedReset = false;
      updateBoard(true); showOpening();
    } catch (err) { showGameLoadProblem(err); }
  };

  // ── v0.6.1: Generate PGN with DCC comments ────────────────────
  async function exportStudyPGN() {
    if (!studyUI) return generateDCCPgn();
    const hist = game.history({ verbose: true }), replay = new Chess(game.header().FEN || undefined);
    const comments = hist.map((move, index) => {
      const fen = replay.fen(), uci = normalizeUci(move);
      const data = dccMoveAnnotations[fen]?.find(r => r.move === uci);
      const parts = [];
      if (data) parts.push(`Source ${formatDCCScore(data.raw, data.rawScore)}; DCC rank ${Number(data.dccScore).toFixed(2)}; ${data.status}; mover POV`);
      const decision = simExperiments.flatMap(run => run.trace).find(row => row.fen === fen && row.move === uci);
      if (decision) parts.push(`Sim ${decision.policy || decision.engine || 'recorded'}; CDB ${decision.raw_best}; DCC ${decision.dcc_choice}; coverage ${decision.coverage}`);
      const timing = workspace.pgnTime(index, move, fen); if (timing) parts.push(timing);
      replay.move(move.san); return parts.join(' · ');
    });
    const result = await studyUI.exportWorkspacePGN(getLabContext(), {
      moves: hist.map(normalizeUci), comments, sourcePGN: lastLoadedPGN
    });
    if (!result.ok) throw new Error('PGN export is pending. Resolve the retained action in Manage Studies, then retry export.');
    return result.pgn;
  }
  function generateDCCPgn() {
    const replay = new Chess(game.header().FEN || undefined);
    const hist = game.history({ verbose: true });
    const headers = game.header();
    let pgn = '';

    // PGN headers
    for (const [k, v] of Object.entries(headers)) {
      const value = String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]/g, ' ');
      pgn += `[${k} "${value}"]\n`;
    }
    if (Object.keys(headers).length > 0) pgn += '\n';

    for (let i = 0; i < hist.length; i++) {
      const fenKey = replay.fen();
      const mv = hist[i];

      // Move number
      const moveNumber = Number(replay.fen().split(' ')[5]);
      if (replay.turn() === 'w') pgn += `${moveNumber}. `;
      else if (i === 0) pgn += `${moveNumber}... `;

      pgn += mv.san + ' ';

      // Look up DCC data for this position → this move
      const dccResults = dccMoveAnnotations[fenKey];
      if (dccResults) {
        const uci = mv.from + mv.to + (mv.promotion || '');
        const match = dccResults.find(r =>
          r.move === uci
        );
        if (match) {
          const parts = [`Raw cp: ${match.score > 0 ? '+' : ''}${match.score}`, `DCC rank-score: ${match.dccScore?.toFixed(1) ?? '?'}`, `coverage:${match.status || 'partial'}`, `plies:${match.observedPlies}/${match.targetPlies}`, 'POV:mover'];
          parts.push(match.arrow + (match.adsr ? match.adsr.label : ''));
          if (Number.isFinite(match.stability))
            parts.push(`stab:${match.stability.toFixed(2)}`);
          if (match.momentum !== undefined && Math.abs(match.momentum) > 0.1)
            parts.push(`momentum:${match.momentum > 0 ? '+' : ''}${match.momentum.toFixed(0)}`);
          if (match.adsr && match.adsr.shape !== 'unknown')
            parts.push(`ADSR:${match.adsr.shape}`);
          if (match.tunnel) parts.push('⛏tunnel');
          pgn += `{${parts.join(' ')}} `;
        }
      }

      replay.move(mv.san);
      const timing = workspace.pgnTime(i, mv, fenKey);
      if (timing) pgn += `{${timing}} `;
    }

    // Result
    if (game.in_checkmate()) pgn += game.turn() === 'w' ? '0-1' : '1-0';
    else if (game.in_draw() || game.in_stalemate()) pgn += '1/2-1/2';
    else pgn += '*';

    return pgn;
  }

	// FEN + moves
	document.getElementById('btnCopy').onclick = async () => {
	  if (settings.ioFormat === 'fen') {
		// ChessDB style: initial position + full move list
		const initialFen = game.header().FEN || new Chess().fen();
		const moves = game.history({ verbose: true }).map(m => m.from + m.to + (m.promotion || '')).join(' ');
		copyText(`${initialFen} moves ${moves}`);
	  } else {
		try { copyText(await exportStudyPGN()); }
        catch (error) { updateSimStatus(error.message); }
	  }
	};

  /*
	// keep this in utils.js, same location
	document.getElementById('btnCopy').onclick = () => {
	  if (settings.ioFormat === 'fen') {
		// serialize full move list as long-algebraic
		const moves = fullHistory.map(m => m.from + m.to).join(' ');
		copyText(`${game.fen()} moves ${moves}`);
	  } else {
		copyText(game.pgn());
	  }
	};
*/

  /* ------------------------------------------------------------------
     14. ROW 2  (New | Save | Load)
  ------------------------------------------------------------------*/

  function startNewGame() {
    pinnedDCCDetails = null;
    offlineEvidence = null;
    const wasLichess = playState.active && playState.mode === 'lichess';
    if (simRunning) pauseSimulation();
    activityEpoch++;
    simRequests.forEach(controller => controller.abort());
    simAbort = true;
    replayAbort = true;
    simRunning = false;
    replayRunning = false;
    playState.replaying = false;
    leaveActiveSession('');
    closeSimModal();
    document.getElementById('replayModal').style.display = 'none';
    clearInterval(evalRetryTimer); evalRetryTimer = null;
    lastLoadedPGN = null; bookFlags = []; dccMoveAnnotations = {};
    fullHistory = []; lastMoveIndex = -1; lastAction = null; divergedIndex = -1;
    preSimFen = null; preSimMoveIndex = -1;
    simSession = null;
    lastDecision = null; acknowledgedAutoPauses.clear();
    window._skipDivergedReset = false;
    game.reset();
    workspace.reset();
    try { studyUI?.newStudy(); }
    catch (error) {
      if (error.code === 'STUDY_LIMIT') studyUI.showLimitWarning(() => studyUI.newStudy());
      else updateSimStatus(error.message);
    }
    showEval = true;
    setBoardThinking(false);
    document.getElementById('board-container').style.opacity = '1';
    for (const id of ['simStatsPanel', 'simStatusBar', 'simDecisionPanel', 'dccInfoPanel', 'dccAccuracyPanel']) {
      const panel = document.getElementById(id);
      if (panel) { panel.replaceChildren(); panel.style.display = 'none'; }
    }
    document.getElementById('moves').style.display = dccViewActive ? 'none' : '';
    document.getElementById('dccAnalysisPanel').style.display = dccViewActive ? 'block' : 'none';
    const replayButton = document.getElementById('btnReplay');
    replayButton.textContent = 'DCC replay'; replayButton.style.background = '';
    refreshPlayUi();
    updateBoard(true);
    document.getElementById('openingName').textContent = '';
    document.getElementById('gameTitle').textContent = 'Your next move starts here';
    if (wasLichess) updateSimStatus('New local game. The previous game remains on Lichess.');
  }
  document.getElementById('btnNew').onclick = startNewGame;


  document.getElementById('btnSave').onclick = async () => {
    try {
      const text = await exportStudyPGN();
      const blob=new Blob([text],{type:'text/plain'});
      const a=document.createElement('a');
      a.href=URL.createObjectURL(blob);
      a.download='chessbest_dcc_game.pgn';
      a.click(); URL.revokeObjectURL(a.href);
    } catch (error) { updateSimStatus(error.message); }
  };

  function readPgnFileText(file) {
    if (typeof file.text === 'function') {
      return file.text();
    }
    return new Promise((resolve, reject) => {
      try {
        const reader = new FileReader();
        reader.onload = evt => resolve(String(evt.target.result ?? ''));
        reader.onerror = () => reject(new Error('Could not read the selected PGN file.'));
        reader.onabort = () => reject(new Error('Reading the selected PGN file was cancelled.'));
        reader.readAsText(file);
      } catch (err) {
        reject(err);
      }
    });
  }

  const btnLoadEl = document.getElementById('btnLoad');
  const filePgnEl = document.getElementById('filePGN');

  if (btnLoadEl && filePgnEl) {
    btnLoadEl.onclick = () => {
      filePgnEl.value = '';
      filePgnEl.click();
    };

    filePgnEl.onchange = async e => {
      const input = e.target;
      const file = input && input.files && input.files[0];
      if (!file) return;
      try {
        if (typeof file.size === 'number' && file.size > MAX_STUDY_PGN_BYTES) {
          throw new Error('PGN file is too large for one study (2 MB maximum).');
        }
        const rawText = await readPgnFileText(file);
        const outcome = await loadStudyPGNWithOutcome(rawText, file.name);
        handleLoadStudyOutcome(outcome);
      } catch (error) {
        showGameLoadProblem(error);
      } finally {
        input.value = '';
      }
    };
  }



  /* ------------------------------------------------------------------
     15. ROW 3  (Games | Theme | Settings)
  ------------------------------------------------------------------*/
  const workspaceDrawers = [['popularGamesPanel', 'btnGames', 'btnCloseGames'], ['settingsPanel', 'btnSettings', 'btnCloseSettings']];
  workspaceDrawers.forEach(([panelId, buttonId, closeId]) => {
    const panel = document.getElementById(panelId), button = document.getElementById(buttonId);
    if (panelId === 'popularGamesPanel' && !document.body.classList.contains('app-mobile')) return;
    const close = () => { panel.classList.remove('open'); button.setAttribute('aria-expanded', 'false'); button.focus({ preventScroll: true }); };
    button.onclick = () => {
      const open = !panel.classList.contains('open');
      workspaceDrawers.forEach(([otherId, otherButton]) => {
        document.getElementById(otherId).classList.remove('open');
        document.getElementById(otherButton).setAttribute('aria-expanded', 'false');
      });
      panel.classList.toggle('open', open); button.setAttribute('aria-expanded', String(open));
      if (open) document.getElementById(closeId).focus({ preventScroll: true });
    };
    document.getElementById(closeId).onclick = close;
    panel.addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } });
  });

  const flipBoardAction = () => {
    settings.flipBoard = !settings.flipBoard;
    saveSettings();
    applySettings();
    updateBoard(false);
    document.dispatchEvent(new CustomEvent('chess:board-flipped', { detail: { flipped: !!settings.flipBoard } }));
    return true;
  };
  document.getElementById('btnFlip').onclick = flipBoardAction;
  window.chessBestFlipBoard = flipBoardAction;

  // Reset all settings back to defaults
  document.getElementById('btnResetSettings').onclick = () => {
    for (const key of Object.keys(settings)) delete settings[key];
    Object.assign(settings, JSON.parse(JSON.stringify(defaultSettings)));
    window.ChessAnalysisSession?.configure?.({ slot5Engine: 'lc0', slot6Engine: 'reckless' });
    writeLocal(STORAGE_KEY_SETTINGS, null);
    applySettings(); tournamentRunner?.refreshEvaluation?.(); updateBoard(false);
  };

	  

  /* ------------------------------------------------------------------
     16. HIDE / SHOW EVAL
  ------------------------------------------------------------------*/

	function setHideEvalLabel(visible) {
      const btn = document.getElementById('btnHideEval');
      if (!btn) return;
      const isMobile = document.body.classList.contains('app-mobile');
      btn.classList.toggle('is-eval-hidden', !visible);
      btn.setAttribute('aria-pressed', String(!visible));
      btn.textContent = isMobile ? (visible ? 'Hide' : 'Show') : (visible ? 'Hide Eval' : 'Show Eval');
    }
    window.chessBestSyncHideEval = () => setHideEvalLabel(simRunning ? settings.showSimEval !== false : replayRunning ? evalBarVisible : showEval);

	document.getElementById('btnHideEval').onclick = () => {
      if (simRunning || replayRunning) {
        evalBarVisible = simRunning ? settings.showSimEval === false : !evalBarVisible;
        if (simRunning) {
          settings.showSimEval = evalBarVisible; saveSettings();
          document.getElementById('settingSimEval').checked = evalBarVisible;
          tournamentRunner?.refreshEvaluation?.();
          if (lastDecision) renderSimDecision(lastDecision.pick, lastDecision.fen, lastDecision.caption);
        }
        positionEval.render();
        setHideEvalLabel(evalBarVisible);
        return;
      }
	  showEval = !showEval;
      if(showEval)window.ChessDataGuard?.resume();
	  positionEval.render();
	  // cancel any pending retries when hiding
	  if (!showEval && evalRetryTimer) clearInterval(evalRetryTimer);
	  setHideEvalLabel(showEval);
	  // only fetch & show badges when visible
	  if (showEval) {
		setTimeout(fetchAnnotations, 0);
		document.querySelectorAll('.overlay')
		  .forEach(o => o.style.display = 'block');
	  } else {
		document.querySelectorAll('.overlay')
		  .forEach(o => o.style.display = 'none');
	  }
	  // keep next-move dots in sync
	  if (settings.nextDot) {
		document.querySelectorAll('.next-dot')
		  .forEach(d => d.style.display = showEval ? 'block' : 'none');
	  }
	};
	
	// initialize the Hide/Show label on page load
	setHideEvalLabel(showEval);

	/* ------------------------------------------------------------------
	   17. Thresholds collapse/expand in Settings panel
	  ------------------------------------------------------------------*/
	const btnThresh = document.getElementById('toggleThresholds');
	const grpThresh = document.getElementById('thresholdSettings');
	btnThresh.addEventListener('click', e => {
	  e.preventDefault();
	  grpThresh.classList.toggle('hidden');
	  btnThresh.innerText = grpThresh.classList.contains('hidden')
		? 'Thresholds ▼'
		: 'Thresholds ▲';
	});
	/* ─────────────────────────────────────────────────────────────────── */

 /* ------------------------------------------------------------------
    18. SETTINGS PANEL HANDLERS  (updated to include delay settings)
 ------------------------------------------------------------------*/
	[
      'settingEvalMode',
	  'settingTopN',
	  'settingHistorySize',
	  'settingBg',
	  'settingFont',
	  'settingNotation',
	  'settingPieceSize',
	  'settingNextDot',
	  'settingDoubleBoard',
	  'settingTheme',
	  'settingDrawDelay',
	  'settingBadgeInitialDelay',
	  'settingRetryInterval',
	  'settingTryLaterDuration',
	  'settingDccEnabled',
	  'settingDccDepth',
	  'settingDccTopCandidates',
	  'settingDccEvalFloor',
	  'settingDccOnly',
	  'settingSimSpeed',
      'settingSimEval',
	].forEach(id => {
	  document.getElementById(id).onchange = e => {
		switch (id) {
          case 'settingEvalMode': settings.evalMode = e.target.value === 'proxy' ? 'proxy' : 'direct'; break;
		  case 'settingTopN':
			settings.topN = e.target.value === 'all'
			  ? Infinity
			  : parseInt(e.target.value, 10);
			break;
		  case 'settingHistorySize':
			settings.historySize = e.target.value;
			break;
		  case 'settingBg':
			settings.bg = e.target.value;
			break;
		  case 'settingFont':
			settings.font = e.target.value;
			break;
		  case 'settingNotation':
			settings.notation = e.target.value;
			break;
		  case 'settingPieceSize':
			settings.pieceSize = e.target.value;
			break;
		  case 'settingNextDot':
			settings.nextDot = e.target.checked;
			break;
		  // ─── NEW case for Double Size ───
		  case 'settingDoubleBoard':
			settings.doubleBoard = e.target.checked;
			break;
		  case 'settingTheme':
			settings.theme = e.target.checked ? 'light' : 'dark';
			// auto-sync Main background to theme default
			if (settings.theme === 'light') {
			  settings.bg = '#ffffff';
			  document.getElementById('settingBg').value = '#ffffff';
			} else {
			  settings.bg = '#151a19';
			  document.getElementById('settingBg').value = '#151a19';
			}
			break;
		  // ─── New delay settings ───
		  case 'settingDrawDelay':
			settings.drawDelay = parseInt(e.target.value, 10) || 0;
			break;
		  case 'settingBadgeInitialDelay':
			settings.badgeInitialDelay = parseInt(e.target.value, 10) || 0;
			break;
		  case 'settingRetryInterval':
			settings.retryInterval = parseInt(e.target.value, 10) || 0;
			break;
		  case 'settingTryLaterDuration':
			settings.tryLaterDuration = parseInt(e.target.value, 10) || 0;
			break;
		  // ─── DCC Lookahead settings ───
		  case 'settingDccEnabled':
			settings.dccEnabled = e.target.checked;
			document.getElementById('analysisDCC').checked = settings.dccEnabled;
			break;
		  case 'settingDccDepth':
			settings.dccDepth = parseInt(e.target.value, 10) || 5;
			break;
		  case 'settingDccTopCandidates':
			settings.dccTopCandidates = parseInt(e.target.value, 10) || 3;
			break;
		  case 'settingDccEvalFloor':
			settings.dccEvalFloor = parseInt(e.target.value, 10) || 80;
			break;
		  case 'settingDccOnly':
			settings.dccOnly = e.target.checked;
			break;
		  case 'settingSimSpeed':
			settings.simSpeed = parseInt(e.target.value, 10);
			break;
          case 'settingSimEval':
            settings.showSimEval = e.target.checked;
            if (simRunning) evalBarVisible = e.target.checked;
            break;

		  // ────────────────────────────
		}
		const presentationOnly = ['settingFont','settingHistorySize','settingBg','settingTheme','settingDoubleBoard','settingPieceSize'].includes(id);
        if (presentationOnly) persistSettings(); else saveSettings();
		applySettings();
		if (id === 'settingSimEval') { tournamentRunner?.refreshEvaluation?.(); positionEval.render(); refreshPlayUi(); return; }
        if (presentationOnly) { board.resize(); renderHistory(); positionEval.render(); return; }
		updateBoard(false);
	  };
	});
	
	// ─── DISABLE “Double Size” ON MOBILE ────────────────────────────────
	const isMobile = /Mobi|Android/i.test(navigator.userAgent);
	const dblCB    = document.getElementById('settingDoubleBoard');
	if (isMobile && dblCB) {
	  dblCB.disabled = true;                          // make the checkbox inert
	  dblCB.parentNode.classList.add('disabled-setting'); // gray out its label
	}
	// ─────────────────────────────────────────────────────────────────────


  /* ------------------------------------------------------------------
     19. KEYBOARD NAVIGATION  (unchanged)
  ------------------------------------------------------------------*/
  for (const [id, key] of Object.entries({ settingDccPolicy: 'dccPolicy', settingDccDefenseCheck: 'dccDefenseCheck',
    settingDccDefenseCandidates: 'dccDefenseCandidates', settingDccDefensePlies: 'dccDefensePlies', settingDccStructureMode: 'dccStructureMode' })) {
    document.getElementById(id)?.addEventListener('change', e => {
      if (simRunning) pauseSimulation('Paused after DCC settings changed. Open Sim to continue.');
      settings[key] = e.target.type === 'checkbox' ? e.target.checked : /Candidates|Plies/.test(id) ? Number(e.target.value) : e.target.value;
      saveSettings(); applySettings(); updateBoard(false);
    });
  }
  for (const sensor of ['stability', 'floor', 'volatility', 'trend', 'structure']) {
    document.getElementById('settingDccSensor' + sensor[0].toUpperCase() + sensor.slice(1))?.addEventListener('change', e => {
      if (simRunning) pauseSimulation('Paused after DCC sensors changed. Open Sim to continue.');
      settings.dccSensors = { ...settings.dccSensors, [sensor]: e.target.checked };
      saveSettings(); applySettings(); updateBoard(false);
    });
  }
  document.addEventListener('keydown',e=>{
    if (e.defaultPrevented || playState.active || replayRunning || e.target.closest('[role=dialog], dialog, [contenteditable], [role=tablist], [role=tab]')) return;
    if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName) || e.ctrlKey || e.altKey || e.metaKey) return;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    if (simRunning) pauseSimulation();
	const btn = document.getElementById('btnHideEval');
	setHideEvalLabel(showEval);
	if (btn) btn.style.background = '';
    if(e.key==='ArrowLeft'){ game.undo(); workspace.history(); updateBoard(false); }
    else if(e.key==='ArrowRight'){
      const m=fullHistory[game.history().length];
      if(m){ game.move(m.san); workspace.history(); updateBoard(false); }
    } else if(e.key==='ArrowUp' || e.key==='Home') jumpTo(-1);
    else if(e.key==='ArrowDown' || e.key==='End')  jumpTo(fullHistory.length-1);
  });

  /* ------------------------------------------------------------------
     INIT
  ------------------------------------------------------------------*/
  const dccEngineJobs = new Set();
  function localMoves(fen,child) {
    const side=fen.split(' ')[1]==='w'?1:-1;
    return (child.lines||[]).filter(line=>line.pv?.length&&['cp','mate','q'].includes(line.score?.type)&&Number.isFinite(line.score.white))
      .map(line=>({move:line.pv[0],pv:line.pv.slice(),rank:line.multipv||1,scoreType:line.score.type,
        score:line.score.type==='cp'?(Number.isFinite(line.score.root)?line.score.root:line.score.white*side):null,
        nativeQ:line.score.type==='q'?line.score.root:null,wdl:line.score.wdl||null,visits:line.visits??null,
        mateIn:line.score.type==='mate'?(Number.isFinite(line.score.root)?line.score.root:line.score.white*side):null,
        bound:line.score.bound||'unknown',depth:line.depth??null})).sort((a,b)=>a.rank-b.rank);
  }
  function publishEngineSnapshot(snapshot,search={}) {
    const fen=snapshot.fen;
    if(game.fen()!==fen||offlineEvidence||simRunning||replayRunning||playState.assistanceLocked)return;
    const history=search.history||snapshot.positionHistory||snapshot.limits?.history;
    if(history && JSON.stringify([fen,history])!==activityPositionKey)return;
    // Publish the independent scores together, then repaint the six badges once.
    positionEval.batch(() => {
    for(const [mode,child]of Object.entries(snapshot.children||{[snapshot.mode]:snapshot})){
      const moves=localMoves(fen,child),best=child.lines?.find(line=>(line.multipv||1)===1);
      if(!moves.length||!best)continue;
      const role=window.ChessEngineRegistry?.roleFor(mode)||(mode==='8zchess'?'8ZC':mode==='berserk'?'BER':'SF'),name=child.engine?.name||window.ChessEngineRegistry?.label(mode)||mode;
      positionEval.updateSource(fen,best.score,role,best.depth,uciToSan(fen,moves[0].move),!!child.limits?.searchMoves?.length,'deep',
        {variant:mode==='sf-full'?'Full':mode==='sf-lite'?'Lite':child.engine?.variant||mode,engineName:name});
      recordSourceMoves(role,fen,{moves,source:name},{engineName:name,engineId:child.engine?.id||mode,engineMode:mode,
        depth:child.linesDepth??child.depth??null,nodes:child.nodes??null,visits:child.visits??null,
        schema:'chessbest-engine-evidence/1',sessionId:snapshot.sessionId||null,jobId:child.jobId||snapshot.jobId||null,generation:snapshot.generation??analysisGeneration,engine:child.engine,requestedBudget:child.requestedBudget||child.limits,actualSearchMs:child.actualSearchMs??child.searchElapsedMs??null,queueWaitMs:child.queueWaitMs,initializationMs:child.initializationMs,stopReason:child.stopReason||null,
        restricted:!!child.limits?.searchMoves?.length,providerPositionContext:(child.limits?.history||(child.positionHistory&&Array.isArray(child.positionHistory.moves))||(snapshot.positionHistory&&Array.isArray(snapshot.positionHistory.moves))||search.history)?'move-history':'fen-only'});
      // Only the selected single source is allowed to paint the board.
      if(!showEval)continue;
      const selectedSource=settings.analysisSource;
      if(selectedSource===mode){
        activeAnalysisProvider=role;activeAnalysisFen=fen;positionEval.update(fen,best.score,role);
        document.querySelectorAll('.overlay').forEach(el=>el.remove());
        moves.slice(0,Math.min(settings.topN||5,10)).forEach((move,i)=>annotateMove(move.move,move.score,i===0,name,move));
        showAnalysisCandidates(moves,role,{receipt:{engineName:name}});
      }
      // Displaying a retained result after a variant toggle must not start DCC probes.
      if(interactiveStopped||engineCards?.isAllRunning()||deepUI?.isRunning?.()||search.displayOnly||['8zchess','reckless','lc0'].includes(mode)||search.streaming&&Object.keys(snapshot.children||{}).length>1)continue;
      if(Object.keys(snapshot.children||{}).length>1&&selectedSource!==mode)continue;
      const fallbackDCC=!sourceAnalyses.CDB?.snapshot?.allMoves?.length;
      // Reuse a valid CDB decision instead of launching local DCC probes.
      if(!fallbackDCC)continue;
      const done=child.status==='complete'||['complete','partial','stopped'].includes(snapshot.status);
      const jobKey=fen+'|'+mode+'|'+analysisGeneration+'|'+(child.jobId||snapshot.sessionId||child.startedAt||snapshot.startedAt||search.depth);
      if(!done||snapshot.stopped||child.stopped||dccEngineJobs.has(jobKey))continue;
      dccEngineJobs.add(jobKey);if(dccEngineJobs.size>100)dccEngineJobs.delete(dccEngineJobs.values().next().value);
      const generation=analysisGeneration,epoch=activityEpoch;
      const current=()=>!interactiveStopped&&settings.analysisSource===selectedSource&&(selectedSource===mode||!sourceAnalyses.CDB?.snapshot?.allMoves?.length)&&game.fen()===fen&&generation===analysisGeneration&&epoch===activityEpoch&&showEval;
      const controller=new AbortController();localController?.abort();localProvider?.destroy();localController=controller;
      const provider=SF.create({Chess,Engine:window.ChessAnalysisSession.backendFor(mode,Chess),DCC,multiPV:Math.max(1,moves.length),mode,onActivity:refreshAnalysisActivity});localProvider=provider;
      const finishActivity=registerInteractiveProbe(provider,controller,fen,mode);
      Object.assign(provider.ledger,{rootNodes:child.nodes||0,rootDepth:child.linesDepth||child.depth||null,
        rootElapsedMs:child.searchElapsedMs||child.elapsedMs||0});
      const root={moves,complete:!!child.completeMultiPV&&!child.stopped&&moves.every(m=>m.bound==='exact'),
        unboundedTie:moves.length<new Chess(fen).moves().length&&moves[0].score-moves.at(-1).score<=10};
      provider.analyzeDCC(fen,root,{...settings},controller.signal,{deadline:performance.now()+2000,probeMovetime:100}).then(analysis=>{
        if(!current()||controller.signal.aborted)return;
        Object.assign(analysis.receipt,{provider:role,engineName:name,engineId:child.engine?.id||mode,engineMode:mode,rootNodes:child.nodes||0});
        return runDCCLookahead(moves,fen,analysis);
      }).catch(error=>{if(error.name!=='AbortError'&&current())positionEval.updateDCC(fen,null,name,'unavailable');})
        .finally(()=>{provider.destroy();finishActivity();if(localProvider===provider)localProvider=null;if(localController===controller)localController=null;});
    }
    });
  }
  function beginDeepAnalysis(search = {}) {
    interactiveStopped=false;stopInteractiveProbe();deepAnalysisFen=search.fen||game.fen();sfWorking=false;syncSFAnalysisControl();
    return snapshot=>{engineCards?.ingest(snapshot);publishEngineSnapshot(snapshot,{...search,streaming:true});};
  }
  engineCards=window.ChessEngineCards.create({Chess,
    // Card status needs the current root/history, not a rebuilt PGN and cloned
    // evidence for every badge. Read fresh history so repetition stays isolated.
    getContext:()=>({fen:game.fen(),positionHistory:{startFen:game.header().FEN||new Chess().fen(),
      moves:game.history({verbose:true}).map(normalizeUci)},settings,
      canAnalyze:!document.hidden&&!offlineEvidence&&showEval&&!simRunning&&!replayRunning&&!playState.assistanceLocked}),
    beforeStart:()=>{interactiveStopped=false;deepUI?.stop?.();stopInteractiveProbe();localController?.abort();localProvider?.destroy();sfWorking=false;},
    beforeFollow:()=>{interactiveStopped=false;deepUI?.stop?.();stopInteractiveProbe();},
    // Queued mobile cards start later than beforeStart. Retire any intervening
    // local DCC probe before allocating their heavy worker; keep DCC policy intact.
    beforeRun:()=>{localController?.abort();localProvider?.destroy();localController=null;localProvider=null;},
    canRetainPrepared:()=>!localProvider&&!localController,
    onResult:publishEngineSnapshot,
    onState:()=>{
      cacheCardControls();refreshAnalysisActivity();
      positionEval.render();
      const follow=document.getElementById('analysisAllMoves');
      if(follow)follow.checked=!!engineCards?.isFollowing();
      const runMode=document.getElementById('settingEngineRunMode');
      if(runMode)runMode.value=engineCards?.isFollowing()?'auto':'tap';
      const button=document.getElementById('btnAnalyzeAll');
      if(button){const running=engineCards?.isAllRunning();button.classList.toggle('is-working',!!running);
        button.querySelector('.all-desktop-label').textContent=running?'Stop all':'All engines';
        button.querySelector('.all-mobile-label').textContent=running?'Stop all':'All engines';
        button.disabled=offlineEvidence||!showEval||simRunning||replayRunning||playState.assistanceLocked;}
      syncSFAnalysisControl();
    }});
  const labHost = {
    canRestoreData: () => {
      if(workspace.pendingData?.())throw Error('A workspace review is still pending. Keep this tab open and retry after it finishes.');
      if (playState.active || simRunning || replayRunning || tournamentRunner?.busy() || engineCards?.isAllRunning() || deepUI?.isRunning?.())
        throw Error('Pause the current game, simulation and analysis before loading DATA.');
    },
    prepareData: async () => {
      window.ChessDataGuard?.assertWritable();
      if (playState.active && playState.mode === 'lichess') throw Error('End the live Lichess session before Save DATA.');
      stopInteractiveAnalysis(); pauseLab('data');
      if (tournamentRunner?.busy()) await tournamentRunner.pause('Paused for Save DATA');
      await tournamentRunner?.settled();
      workspace.pause(); await workspace.dataReady?.(); await studyUI?.dataSnapshot();
      const language=window.ChessLanguage?.getLanguage();
      if(language)localStorage.setItem(window.ChessDataGuard?.key('ChessBest:LAB:v2:language') || 'ChessBest:LAB:v2:language',language);
      if (!persistGame() || !persistSettings()) throw Error('Game/settings could not be saved. Existing bytes were retained.');
      persistEvalCache();
    },
    dataStores: () => ({ evidence: researchUI?.store, sim: simStore }),
    dataMemory: async () => ({ pending: (await studyUI?.dataSnapshot())?.pending || null,
      evidence: await researchUI?.store.dataSnapshot(), positions: [...labSnapshots.values()] }),
    Chess, mount: document.body, getContext: getLabContext, canAnalyze:canAnalyzeInteractive,
    getAnalysisActivity:interactiveAnalysisSnapshot,stopAnalysis:stopInteractiveAnalysis,
    saveBeforeUpdate: () => {
      const gameSaved = persistGame(), settingsSaved = persistSettings();
      for (const [key, pending] of [['study', studyUI?.getPending()], ['evidence', researchUI?.store.status().unsaved]])
        if (pending) unsavedKeys.add(key); else unsavedKeys.delete(key);
      persistenceStatus(); return gameSaved && settingsSaved && !unsavedKeys.size;
    }, getReviewGame, navigateReview, openReviewStudy,
    pause: pauseLab, navigate: navigateStudy,
    onCDBSearch: async () => {
      const fen=game.fen();await refreshCDBCurrentPosition();
      if(game.fen()!==fen)throw new Error('Position changed while refreshing ChessDB');
      const response=sourceAnalyses.CDB?.snapshot;const side=fen.split(' ')[1]==='w'?1:-1;
      const lines=(response?.allMoves||[]).map((move,i)=>({multipv:i+1,depth:null,pv:[move.move],score:
        Number.isFinite(move.score)&&Math.abs(move.score)<10000?{type:'cp',root:move.score,white:move.score*side,bound:'exact',whiteBound:'exact'}:
        {type:'decisive',label:move.score*side>0?'W':move.score*side<0?'B':'—'}}));
      return {mode:'cdb',fen,lines,engine:{name:'ChessDB',id:'cdb'},status:'complete',completeMultiPV:false,bestMove:lines[0]?.pv[0]||null};
    },
    getAdditionalAnalysis:()=>({cdbEnabled:settings.cdbEnabled!==false,dccEnabled:!!settings.dccEnabled,
      cdb:sourceAnalyses.CDB?.snapshot||null,dcc:latestDCCReceipt}),
    playSuggestedMove: uci => !!uci && playManualMove(uci.slice(0,2), uci.slice(2,4), uci[4] || 'q') !== 'snapback',
    loadFenPosition: rawFen => {
      if (playState.active || simRunning || replayRunning) {
        pauseLab('image-fen');
        if (playState.active) leaveActiveSession('');
      }
      const probe = new Chess();
      const cleanFen = String(rawFen || '').trim();
      if (!probe.load(cleanFen)) throw new Error('Invalid FEN position.');
      stopInteractiveAnalysis();
      lastLoadedPGN = null; activeTopPickPGN = null; bookFlags = [];
      dccMoveAnnotations = {}; lastDecision = null;
      fullHistory = []; lastMoveIndex = -1; lastAction = null; divergedIndex = -1;
      game.reset();
      game.load(probe.fen());
      game.header('SetUp', '1', 'FEN', probe.fen());
      workspace.reset();
      window._skipDivergedReset = false;
      updateBoard(true);
      showOpening();
      const titleEl = document.getElementById('gameTitle');
      if (titleEl) {
        titleEl.textContent = window.ChessLanguage?.getLanguage() === 'sl'
          ? 'Položaj iz slike (FEN)'
          : 'Position from image (FEN)';
      }
      return probe.fen();
    },
    onChange: listener => { labListeners.add(listener); return () => labListeners.delete(listener); },
    analyze: (fen, options) => analyzePosition(fen, undefined, options || {}),
    getEvidence: () => labSnapshots.get(game.fen()) || null,
    getEngineCardState: source=>engineCards?.state(source),
    getEngineCardResult: mode=>engineCards?.get(mode),
    onPreview: request => studyUI?.preview(request),
    onSaveLine: request => studyUI?.saveLine({ fen: request.fen, pv: request.pv,
      title: `${request.source || 'Stockfish'} ${request.depth || ''}`, comment: `${request.source || 'Stockfish18'} · depth ${request.depth || 'unknown'} · ${JSON.stringify({ evaluation:request.evaluation || {}, engine:request.engine || null, jobId:request.jobId || null, threadsEffective:request.threadsEffective || 1, analysisMode:request.analysisMode || 'sf-lite' })}` }),
    captureEvidence: async () => { const fen = game.fen(); await analyzePosition(fen); return labSnapshots.get(fen) || null; },
    onRestore: restoreEvidence, resumeLive: resumeLiveEvidence };
  studyUI = window.ChessStudyUI?.create(labHost) || null;
  function syncDeepAnalysisState(state = {}) {
    deepAnalysisFen=state.running||state.following?state.fen:null;
    syncSFAnalysisControl();
    refreshAnalysisActivity();
  }
  deepUI = window.ChessDeepUI?.create({ ...labHost, onSearchStart: beginDeepAnalysis,
    onFollowEnable:()=>{interactiveStopped=false;engineCards?.stopAll('takeover');stopInteractiveProbe();},
    onStateChange: syncDeepAnalysisState,
    onClose: () => syncDeepAnalysisState({ following: false }) }) || null;
  researchUI = window.ChessResearchUI?.create(labHost) || null;
  document.getElementById('btnStudy')?.addEventListener('click', () => { pauseLab(); studyUI?.open(); });
  document.getElementById('btnEvidence')?.addEventListener('click', () => { pauseLab(); researchUI?.open('evidence'); });
  document.getElementById('btnBenchmark')?.addEventListener('click', () => { pauseLab(); researchUI?.open('benchmark'); });
  document.addEventListener('chess:pause-request', () => pauseLab());
  // Explicit board-state integration for extension panels; no engine commands are exposed to Gemini.
  window.ChessLabHost = labHost;
  analysisActivity=window.ChessAnalysisActivity?.create({getSnapshot:interactiveAnalysisSnapshot,stop:stopInteractiveAnalysis,onPaint:()=>positionEval.render()})||null;
  window.ChessAnalysisSession?.subscribeSettings?.(refreshAnalysisActivity);
  window.ChessGemini.create({ currentFen: () => game.fen(), snapshot: () => {
    const fen = game.fen(), analysisSources = currentSourceAnalyses();
    const config = DCC.config({ ...settings, dccNoDeadline: simRunning });
    const memo = activeAnalysisFen === fen ? analysisSources[activeAnalysisProvider] : null;
    const dcc = analysisSources.DCC, data = (dcc?.candidates || []).map(candidate => candidate.data || candidate);
    const provider = memo?.receipt.provider || null;
    const candidatesFor = record => (record?.allMoves || []).slice(0, 10).map(m => ({ move: m.move, san: uciToSan(fen, m.move),
      scoreType:['cp','mate','q'].includes(m.scoreType)?m.scoreType:'cp',score:m.scoreType==='q'||m.scoreType==='mate'?null:m.score,nativeQ:m.nativeQ??null,wdl:m.wdl||null,visits:m.visits??null,
      mateIn: m.scoreType === 'mate' ? m.mateIn : null }));
    const candidates = candidatesFor(memo);
    return { capturedAt: new Date().toISOString(), fen, sideToMove: game.turn(),
      assistanceLocked: !!playState.assistanceLocked,
      mode: simRunning ? 'sim' : workspace.isHuman() ? 'two local humans' : playState.active ? playState.mode : 'analysis',
      historySAN: game.history().slice(-100), headers: game.header(),
      legalMoves: game.moves({ verbose: true }).map(m => ({ san: m.san, uci: normalizeUci(m) })),
      scorePOV: 'root player to move; candidate scores are typed as cp, mate or native neural Q', analysisProvider: provider, dccConfig: config,
      analysisCandidates: candidates, cdbCandidates: candidatesFor(analysisSources.CDB),
      sfCandidates:candidatesFor(analysisSources.SF),eightZChessCandidates:candidatesFor(analysisSources['8ZC']),recklessCandidates:candidatesFor(analysisSources.RLE),lc0Candidates:candidatesFor(analysisSources.LC0),berserkCandidates:candidatesFor(analysisSources.BER),
      sourceReceipts: Object.fromEntries(['CDB', '8ZC', 'SF', 'BER','RLE','LC0', 'DCC'].map(role => [role, analysisSources[role]?.receipt || null])),
      dccReceipt: dcc?.receipt || { status: 'unknown', reason: 'Current-position DCC analysis is not ready.' },
      dccCandidates: data.slice(0, 10).map(r => ({ move: r.move, san: uciToSan(fen, r.move), rawCp: r.raw,
        dccRankScore: r.dccScore, endCp: r.endEval, stability: r.stability, shape: r.adsr?.shape,
        status: r.status, observedPlies: r.observedPlies, targetPlies: r.targetPlies,
        chosen: r.isMdlPick, samples: (r.samples || []).slice(0, 10) })),
      previousMoveReview: workspace.lastReview()?.afterFen === fen ? workspace.lastReview() : null,
      timers: workspace.clockSnapshot() };
  } });
  applySettings();
  const sourceSelect = document.getElementById('analysisSource');
  const dccSelect = document.getElementById('analysisDCC');
  const cdbSelect = document.getElementById('analysisCDB');
  sourceSelect.value = settings.analysisSource;
  function syncDCCSelector() {
    dccSelect.checked = !!settings.dccEnabled;
    dccSelect.disabled = false;
    if(cdbSelect)cdbSelect.checked=settings.cdbEnabled !== false;
    dccSelect.title = 'Show DCC details on the board; its card is always calculated';
  }
  syncDCCSelector();
  const cardTimeSelect=document.getElementById('settingAnalysisTime');
  if(cardTimeSelect){
    const preferred=window.ChessAnalysisSession?.getSettings?.().analysisTimeMs||settings.analysisTimeMs||(window.ChessAnalysisSession?.capabilities?.().mobile?5000:15000);
    if(!Array.from(cardTimeSelect.options).some(option=>Number(option.value)===preferred)){const option=document.createElement('option');option.value=String(preferred);option.textContent=preferred/1000+' s';cardTimeSelect.appendChild(option);}
    cardTimeSelect.value=String(preferred);
    cardTimeSelect.addEventListener('change',()=>{settings.analysisTimeMs=Number(cardTimeSelect.value);window.ChessAnalysisSession?.configure?.({analysisTimeMs:settings.analysisTimeMs,
      ...(settings.analysisLink?{deepTimeMs:settings.analysisTimeMs}:{})});persistSettings();});
  }
  document.getElementById('settingSFDepth').addEventListener('change', event => {
    settings.sfAnalysisDepth = normalizeSFDepth(event.target.value);
    event.target.value = String(settings.sfAnalysisDepth);
    sfAnalysisDepth = null;
    persistSettings();
    // The review limit does not interrupt a Sim or change its node budget.
    if (simRunning || replayRunning || offlineEvidence || (playState.active && playState.assistanceLocked)) return;
    invalidateDCCAnalysis();
    annotationRequestId++;
    fetchAnnotations();
  });
  sourceSelect.addEventListener('change', event => {
    if (!event.chessAnalysisHandled) window.ChessAnalysisSession?.configure?.({ boardSource: sourceSelect.value });
    settings.analysisSource = window.ChessAnalysisSession?.getSettings?.().boardSource || sourceSelect.value;
    if(settings.analysisLink&&!event.chessLinkedCard)linkedCard=settings.analysisSource==='cdb'?'CDB':window.ChessEngineRegistry?.roleFor(settings.analysisSource);
    syncDCCSelector();
    if(event.chessAnalysisPassive){
      clearInterval(evalRetryTimer);evalRetryTimer=null;
      document.querySelectorAll('.overlay').forEach(el=>el.remove());
      const candidates=document.getElementById('analysisCandidates');candidates.replaceChildren();candidates.style.display='none';
      positionEval.clearBoard?.(game.fen());activeAnalysisProvider=null;activeAnalysisFen=null;
      persistSettings();
      const fen=game.fen();
      if(settings.analysisSource==='cdb'){
        const retained=settings.cdbEnabled===false?null:currentSourceAnalyses().CDB;
        const moves=retained?.allMoves||[];
        activeAnalysisProvider='CDB';activeAnalysisFen=fen;
        positionEval.update(fen,moves[0]?.score,'CDB',true);
        moves.slice(0,settings.topN||5).forEach((move,i)=>annotateMove(move.move,move.score,i===0,'CDB',move));
        showAnalysisCandidates(moves,'CDB');
        document.getElementById('analysisSourceStatus').textContent=settings.cdbEnabled===false?'CDB disabled':moves.length?'Retained ChessDB position data':'Ready · press Refresh evals';
      }else{
        const cached=engineCards?.get(settings.analysisSource,fen);
        if(cached?.lines?.length)publishEngineSnapshot(cached,{displayOnly:true});
        document.getElementById('analysisSourceStatus').textContent=cached?.lines?.length?'Retained '+(cached.engine?.name||settings.analysisSource)+' analysis':'Ready · press Deeper search';
      }
      syncSFAnalysisControl();positionEval.render();return;
    }
    sfAnalysisDepth = null;
    positionEval.clearBoard?.(game.fen());
    invalidateDCCAnalysis(); annotationRequestId++;
    clearInterval(evalRetryTimer); evalRetryTimer = null;
    document.querySelectorAll('.overlay').forEach(el => el.remove());
    const candidates = document.getElementById('analysisCandidates');
    candidates.replaceChildren(); candidates.style.display = 'none';
    lastDecision = null; document.getElementById('simDecisionPanel').style.display = 'none';
    lastAnalysisResult = null; activeAnalysisProvider = null; activeAnalysisFen = null;
    renderDCCView();
    positionEval.updateDCC(game.fen(), null, null, 'pending');
    positionEval.clearBoard?.(game.fen());
    saveSettings(); fetchAnnotations();
  });
  dccSelect.addEventListener('change', () => { settings.dccEnabled = dccSelect.checked; saveSettings(); fetchAnnotations(); });
  cdbSelect?.addEventListener('change',()=>{settings.cdbEnabled=cdbSelect.checked;saveSettings();annotationRequestId++;activeLookaheadId++;fetchAnnotations();});
  async function refreshCDBCurrentPosition() {
    const card = document.getElementById('allEvalBadges')?.querySelector('[data-eval-source="CDB"]');
    if (!card || card.disabled || cdbRefreshing) return;
    const fen=game.fen(),epoch=activityEpoch;
    cdbRefreshing = true; positionEval.render();syncSFAnalysisControl();
    try {
      const response=await cachedFetchChessDB(fen,{force:true});
      if(game.fen()!==fen||epoch!==activityEpoch||settings.cdbEnabled===false)return;
      recordSourceMoves('CDB',fen,response,{providerPositionContext:'fen-only'});
      positionEval.updateSource(fen,response.moves[0]?.score,'CDB',null,response.moves[0]?uciToSan(fen,response.moves[0].move):null);
      if(settings.analysisSource==='cdb'){
        activeAnalysisProvider='CDB';activeAnalysisFen=fen;
        positionEval.update(fen,response.moves[0]?.score,'CDB',true);
        document.querySelectorAll('.overlay').forEach(el=>el.remove());
        response.moves.slice(0,settings.topN||5).forEach((move,i)=>annotateMove(move.move,move.score,i===0,'CDB',move));
        showAnalysisCandidates(response.moves,'CDB');
        document.getElementById('analysisSourceStatus').textContent=response.moves.length?'ChessDB · refreshed':response.reason||'ChessDB unavailable';
      }
      if(response.moves.length)void runDCCLookahead(response.moves,fen);
      return response;
    }
    catch (error) {
      console.warn('CDB refresh unavailable:', error);
      document.getElementById('analysisSourceStatus').textContent = 'CDB refresh failed. Try again later.';
    } finally { cdbRefreshing = false; positionEval.render();syncSFAnalysisControl(); }
  }
  document.getElementById('btnAnalysisDeepen').addEventListener('click',()=>{
    if(settings.analysisSource==='cdb')refreshCDBCurrentPosition();
    else engineCards?.analyze(settings.analysisSource);
  });
  document.getElementById('btnAnalyzeAll').addEventListener('click',()=>{
    if(window.ChessAnalysisActivity?.active(interactiveAnalysisSnapshot()))stopInteractiveAnalysis();else engineCards?.analyzeAll();
  });
  document.getElementById('analysisAllMoves').addEventListener('change',event=>engineCards?.setFollowing(event.target.checked));
  const engineRunModeSelect=document.getElementById('settingEngineRunMode');
  if(engineRunModeSelect){
    engineRunModeSelect.value=engineCards?.isFollowing()?'auto':'tap';
    engineRunModeSelect.addEventListener('change',event=>engineCards?.setFollowing(event.target.value==='auto'));
  }
  const linkToggle=document.getElementById('analysisLink');
  linkToggle.checked=!!settings.analysisLink;
  if(settings.analysisLink)linkedCard=settings.analysisSource==='cdb'?'CDB':window.ChessEngineRegistry?.roleFor(settings.analysisSource);
  linkToggle.addEventListener('change',()=>{
    settings.analysisLink=linkToggle.checked;
    linkedCard=settings.analysisLink?(settings.analysisSource==='cdb'?'CDB':window.ChessEngineRegistry?.roleFor(settings.analysisSource)):null;
    persistSettings();
    window.ChessAnalysisControls?.syncLinkedDeep?.();positionEval.render();
  });
  if (lastLoadedPGN) bookFlags = extractBookFlags(lastLoadedPGN);
  // Do not overwrite a saved cursor with a transient end-of-line boot state.
  updateBoard(true, restoreGameCursor === null);
  if (restoreGameCursor !== null) {
    const restoredData = !!window.ChessDataGuard?.restoredPaused;
    jumpTo(restoreGameCursor - 1, { preserveTiming: restoredData });
    // DATA timing belongs to the displayed cursor, not the transient full-line
    // boot position. Read it after navigation, before any history-clock rewrite.
    if (restoredData) { workspace.restoreSavedTiming(); workspace.render(); }
  }
  if (restoreTopPickCursor !== null) {
    document.getElementById('gameTitle').textContent = chessBestTopPickTitle(
      game.header().ChessBestTitle, 'ChessBest Top Pick');
  }
  showOpening();
  refreshPlayUi();
  disableCoachUi();
  bootPlayConfigs().catch(err => console.warn('Play config boot failed:', err));

  document.querySelectorAll('input[name="simOpponent"]').forEach(el => {
    el.addEventListener('change', syncSimModalState);
  });
  document.getElementById('simSwapEngines').onclick = () => {
    const white = document.getElementById('simWhiteEngine');
    const black = document.getElementById('simBlackEngine');
    [white.value, black.value] = [black.value, white.value];
  };
  const simStartBtn = document.getElementById('simStartBtn');
  if (simStartBtn) simStartBtn.addEventListener('click', () => {
    launchFromSimModal().catch(err => {
      const msg = String(err?.message || err || 'unknown error');
      console.warn('Play start failed:', err);
      updateSimStatus(`Start failed: ${msg}`);
      leaveActiveSession('');
    });
  });
  const simCancelBtn = document.getElementById('simCancelBtn');
  if (simCancelBtn) simCancelBtn.addEventListener('click', closeSimModal);
  const simModal = document.getElementById('simModal');
  if (simModal) simModal.addEventListener('click', e => {
    if (e.target === simModal) closeSimModal();
  });

  const coachModeSelect = document.getElementById('coachModeSelect');
  if (coachModeSelect) coachModeSelect.addEventListener('change', e => {
    settings.coachMode = e.target.value;
    saveSettings();
  });
  const coachCloseBtn = document.getElementById('btnCoachClose');
  if (coachCloseBtn) coachCloseBtn.addEventListener('click', () => setCoachPanelOpen(false));
  const coachClearBtn = document.getElementById('btnCoachClear');
  if (coachClearBtn) coachClearBtn.addEventListener('click', clearCoachMessages);
  const coachAskBtn = document.getElementById('btnCoachAsk');
  if (coachAskBtn) coachAskBtn.addEventListener('click', () => askCoachQuestion());
  const coachAskInput = document.getElementById('coachAskInput');
  if (coachAskInput) coachAskInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      askCoachQuestion();
    }
  });

  // ═══════════════════════════════════════════════════════════════════
  // SIMULATION ENGINE — DCC vs Raw ChessDB
  // ═══════════════════════════════════════════════════════════════════

  let preSimFen = null;      // saved before sim starts
  let preSimMoveIndex = -1;  // where we were in the game

  // Pick move using DCC: eval floor + candidates + PV+ADSR ranking
  async function pickDCCMove(simGame, overrideCandidates) {
    const fen = simGame.fen();
    const analysis = await analyzePosition(fen, undefined, { settings: overrideCandidates ? { dccTopCandidates: overrideCandidates } : {} });
    if (!analysis || simGame.fen() !== fen || !analysis.dcc1Move) return null;
    const selected = analysis.allMoves.find(m => m.move === analysis.dcc1Move);
    if (!selected) return null;
    const detail = analysis.candidates.find(c => c.move === selected.move)?.data;
    dccMoveAnnotations[fen] = analysis.candidates.map(c => c.data);
    return { ...selected, _dccScore: detail?.dccScore, _stability: detail?.stability,
      _adsrShape: detail?.adsr.shape, _momentum: detail?.momentum, _tunnel: detail?.tunnel,
      _receipt: analysis.receipt };
  }

  // Pick move using raw ChessDB: opponent model governs selection
  // v0.6.0: supports 'perfect', 'realistic', 'weak' models
  async function pickRawMove(simGame) {
    const result = await cachedFetchChessDB(simGame.fen());
    if (!result.moves || result.moves.length === 0) return null;
    
    const model = settings.opponentModel || 'realistic';
    
    if (model === 'perfect') {
      return result.moves[0]; // always top-1
    } else if (model === 'weak') {
      // Uniform random from top-5
      const pool = result.moves.slice(0, Math.min(5, result.moves.length));
      return pool[Math.floor(Math.random() * pool.length)];
    } else {
      // Realistic: weighted random from top-3 (60/30/10)
      const pool = result.moves.slice(0, Math.min(3, result.moves.length));
      const weights = [0.6, 0.3, 0.1];
      let r = Math.random(), cum = 0;
      for (let i = 0; i < pool.length; i++) {
        cum += weights[Math.min(i, weights.length - 1)];
        if (r < cum) return pool[i];
      }
      return pool[0];
    }
  }

  // Update sim status bar
  function updateSimStatus(msg) {
    const bar = document.getElementById('simStatusBar');
    if (bar) { bar.textContent = msg; bar.style.display = 'block'; }
  }

  function downloadSimExperiments(format) {
    const text = format === 'csv' ? SIM.toCSV(simExperiments)
      : simExperiments.map(run => SIM.toPGN(Chess, run)).join('\n\n');
    const blob = new Blob([text], { type: format === 'csv' ? 'text/csv' : 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = `chessbest_position_experiments.${format}`;
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderSimDecision(pick, fen, caption = 'Current position') {
    const panel = document.getElementById('simDecisionPanel');
    if (!panel || !pick) return;
    lastDecision = { pick, fen, caption };
    if (simRunning && settings.showSimEval === false) { panel.style.display = 'none'; return; }
    const san = move => move ? uciToSan(fen, move) : 'unknown';
    panel.replaceChildren();
    const heading = document.createElement('strong');
    heading.textContent = `${caption} · ${pick.side === 'w' ? 'White' : 'Black'} to move${fen !== game.fen() ? ' · previous position' : ''}`;
    const choices = document.createElement('div');
    choices.textContent = `${pick.engine_name || pick.provider} #1: ${san(pick.raw_best)} (${SIM.scoreText(pick)})${pick.dcc_requested ? ' · DCC: ' + san(pick.dcc_choice) : ''}`;
    const ties = document.createElement('div');
    ties.textContent = pick.score_type === 'q' ? 'Native neural Q / WDL · centipawn ties do not apply' : pick.score_type === 'mate' ? 'Mate score · centipawn ties/gap not applicable' : pick.exact_ties == null ? 'Native engine move · candidate tie count unavailable' : `${pick.exact_ties} at best eval · ${pick.near_ties} within 10 cp · DCC gap: ${pick.dcc_raw_gap ?? '?'} cp`;
    const verdict = document.createElement('div');
    verdict.textContent = !pick.dcc_requested ? 'Source top choice.' : pick.dcc_choice ? (pick.dcc_choice === pick.raw_best ? 'Same choice.' : 'DCC chooses a different move.') : 'DCC comparison unavailable.';
    verdict.textContent += ` Coverage: ${pick.coverage}${pick.coverage_reason ? ' · ' + pick.coverage_reason : ''}. Scores are from the mover’s perspective.${pick.provider === 'SF' ? ' Root '+(pick.root_nodes ?? '?')+' nodes; DCC extra '+(pick.dcc_extra_nodes ?? '?')+' nodes (compute unmatched).' : ''}`;
    const inspect = document.createElement('button'); inspect.type = 'button'; inspect.className = 'btn';
    inspect.textContent = 'Compare A/B';
    inspect.onclick = () => { pauseLab(); studyUI?.open('compare'); };
    panel.append(heading, choices, ties, verdict, inspect);
    panel.dataset.fen = fen;
    panel.style.display = 'block';
  }

  function renderSimStats() {
    const panel = document.getElementById('simStatsPanel');
    if (!panel || !simExperiments.length) return;
    panel.replaceChildren(); panel.style.display = 'block';
    const line = document.createElement('div');
    const run = simSession || simExperiments[simExperiments.length - 1];
    line.textContent = `${SIM.label(run.white)} / ${SIM.label(run.black)} · ${run.trace.length} played plies · ${run.state} · ${run.result}`;
    const button = document.createElement('button'); button.className = 'btn'; button.textContent = 'Matches & tournaments';
    button.onclick = () => openTournamentUI(); panel.append(line, button);
  }

  function returnToSimStart(index) {
    const run = simExperiments[index];
    if (!run || playState.active || replayRunning) return;
    pauseSimulation('Paused to revisit a starting position.');
    invalidateDCCAnalysis();
    if (!run.startPgn || !game.load_pgn(run.startPgn)) game.load(run.startFen);
    workspace.history();
    lastLoadedPGN = null; bookFlags = []; divergedIndex = -1;
    window._skipDivergedReset = false;
    updateBoard(true);
    document.getElementById('gameTitle').textContent = `Experiment #${run.id} · starting position`;
    updateSimStatus('Choose engines in Sim to explore another line from this position.');
  }

  function pauseSimulation(message = 'Paused. Choose a position, then open Sim to continue.') {
    if (tournamentRunner?.busy()) {
      tournamentRunner.pause(message).catch(error => updateSimStatus(error.message));
      return;
    }
    if (!simRunning) return;
    const run = simSession;
    activityEpoch++;
    simAbort = true;
    simRunning = false;
    simRequests.forEach(controller => controller.abort());
    workspace.pause();
    invalidateDCCAnalysis();
    if (run) { Object.assign(run, SIM.outcome(game)); run.finalFen = game.fen(); }
    showEval = true;
    setBoardThinking(false);
    refreshPlayUi();
    document.getElementById('board-container').style.opacity = '1';
    renderSimStats();
    updateSimStatus(message);
    fetchAnnotations();
  }

  // A position experiment commits to the real game/history. Navigation can
  // pause it synchronously; every awaited decision checks ownership and FEN.
  async function runSimulation(white, black, startFen) {
    return startTournament({ format: 'single', white, black, openingSource: 'current',
      limitMode: 'depth', depth: settings.sfAnalysisDepth, movePauseMs: settings.simSpeed, openingCount: 1 });
  }


  // ═══════════════════════════════════════════════════════════════════
  // PLAY MODAL + LIVE PLAY + COACH (v0.7.0 experimental)
  // ═══════════════════════════════════════════════════════════════════

  function getStartFen() {
    return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  }

  function normalizeUci(moveObj) {
    if (!moveObj) return '';
    if (typeof moveObj === 'string') return moveObj;
    return (moveObj.from || '') + (moveObj.to || '') + (moveObj.promotion || '');
  }

  function setBoardThinking(on) {
    const el = document.getElementById('board-container');
    if (!el) return;
    el.classList.toggle('live-thinking', !!on);
  }

  function disableCoachUi() {
    if (ENABLE_COACH) return;
    settings.coachMode = 'silent';
    settings.coachOpen = false;
    const panel = document.getElementById('coachPanel');
    const btn = document.getElementById('btnCoach');
    const askInput = document.getElementById('coachAskInput');
    const askBtn = document.getElementById('btnCoachAsk');
    if (panel) {
      panel.style.display = 'none';
      panel.hidden = true;
    }
    if (btn) btn.style.display = 'none';
    if (askInput) askInput.disabled = true;
    if (askBtn) askBtn.disabled = true;
  }

  function setCoachNotice(text) {
    if (!ENABLE_COACH) return;
    const el = document.getElementById('coachNotice');
    if (!el) return;
    if (!text) {
      el.style.display = 'none';
      el.textContent = '';
      return;
    }
    el.style.display = 'block';
    el.textContent = text;
  }

  function queueCoachMessage(kind, text, meta='') {
    if (!ENABLE_COACH) return;
    const box = document.getElementById('coachMessages');
    if (!box || !text) return;
    const div = document.createElement('div');
    div.className = `coach-msg ${kind}`;
    if (meta) {
      const metaEl = document.createElement('span');
      metaEl.className = 'coach-msg-meta';
      metaEl.textContent = meta;
      div.appendChild(metaEl);
    }
    const body = document.createElement('div');
    body.textContent = text;
    div.appendChild(body);
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function clearCoachMessages() {
    if (!ENABLE_COACH) return;
    const box = document.getElementById('coachMessages');
    if (box) box.innerHTML = '';
  }

  function setCoachPanelOpen(open) {
    if (!ENABLE_COACH) {
      disableCoachUi();
      return;
    }
    settings.coachOpen = !!open;
    saveSettings();
    const panel = document.getElementById('coachPanel');
    const btn = document.getElementById('btnCoach');
    if (panel) panel.style.display = open ? 'block' : 'none';
    if (btn) btn.classList.toggle('coach-active', !!open);
  }

  function hydrateCoachModes() {
    if (!ENABLE_COACH) return;
    const sel = document.getElementById('coachModeSelect');
    if (!sel) return;
    sel.innerHTML = '';
    (coachConfig.coach_modes || []).forEach(mode => {
      const opt = document.createElement('option');
      opt.value = mode.value;
      opt.textContent = mode.label;
      sel.appendChild(opt);
    });
    sel.value = settings.coachMode || 'key-moments';
  }

  function hydrateSimModal() {
    const botSel = document.getElementById('lichessBotLevel');
    const timeSel = document.getElementById('simTimeSelect');
    const lichessRadio = document.querySelector('input[name="simOpponent"][value="lichess"]');
    if (!botSel || !timeSel) return;
    botSel.innerHTML = '';
    timeSel.innerHTML = '';
    const botList = Array.isArray(botsConfig.lichess_bots) ? botsConfig.lichess_bots : [];
    const defaultBotIdx = Math.max(0, botList.length - 2);
    botList.forEach((bot, idx) => {
      const opt = document.createElement('option');
      opt.value = bot.username;
      opt.textContent = bot.label;
      if (idx === defaultBotIdx) opt.selected = true;
      botSel.appendChild(opt);
    });
    const timeList = Array.isArray(botsConfig.time_controls) ? botsConfig.time_controls : [];
    let defaultTimeMatched = false;
    timeList.forEach(tc => {
      const clock = tc.clock || {};
      const opt = document.createElement('option');
      opt.value = JSON.stringify(clock);
      opt.textContent = tc.label;
      const isRapid10 = ((tc.label || '').includes('10+0')) || (Number(clock.limit || 0) === 600 && Number(clock.increment || 0) === 0);
      if (isRapid10 && !defaultTimeMatched) {
        opt.selected = true;
        defaultTimeMatched = true;
      }
      timeSel.appendChild(opt);
    });
    if (!defaultTimeMatched && timeSel.options.length) timeSel.options[0].selected = true;
    // Keep the selected local/remote mode; loading bot metadata must not change it.
    syncSimModalState();
  }

  function currentSimMode() {
    const checked = document.querySelector('input[name="simOpponent"]:checked');
    return checked ? checked.value : 'self';
  }

  
function syncSimModalState() {
  const mode = currentSimMode();
  const launchMode = playState.launchMode || 'sim';
  const lichessControls = document.getElementById('lichessControls');
  const note = document.getElementById('simFairPlayNote');
  const title = document.getElementById('simModalTitle');
  const hint = document.getElementById('simModeHint');
  const colorSel = document.getElementById('simColorSelect');
  const colorLabel = document.getElementById('simColorLabel');
  const localSim = launchMode === 'sim' && mode !== 'lichess';
  document.getElementById('simLocalMatch').hidden = !localSim;
  document.getElementById('simSessionOptions').hidden = localSim;
  document.getElementById('simSelfOption').hidden = launchMode !== 'sim';
  document.getElementById('simLocalBotOption').hidden = launchMode === 'sim';
  document.getElementById('simLocalSpeed').value = String(settings.simSpeed);
  document.getElementById('simSFNodes').value = String(settings.sfRootNodes);
  document.getElementById('simPositionInfo').textContent = `Starts at the displayed position · ${game.turn() === 'w' ? 'White' : 'Black'} to move · move ${game.fen().split(' ')[5]}`;

  if (lichessControls) lichessControls.style.display = mode === 'lichess' ? 'grid' : 'none';

  if (launchMode === 'simw') {
    if (title) title.textContent = 'Play as Black — White engine';
    if (hint) hint.textContent = 'White is the engine side you choose here. Black is human. DCC stays on for both sides and will be saved into the PGN.';
    if (colorLabel) colorLabel.textContent = 'Engine color';
    if (colorSel) { colorSel.value = 'white'; colorSel.disabled = true; }
  } else if (launchMode === 'simb') {
    if (title) title.textContent = 'Play as White — Black engine';
    if (hint) hint.textContent = 'Black is the engine side you choose here. White is human. DCC stays on for both sides and will be saved into the PGN.';
    if (colorLabel) colorLabel.textContent = 'Engine color';
    if (colorSel) { colorSel.value = 'black'; colorSel.disabled = true; }
  } else {
    if (title) title.textContent = 'Sim — test DCC at this position';
    if (hint) hint.textContent = 'Choose each side’s move policy. Click a move in the history to pause there. Open Sim again to change engines and continue from that position.';
    if (colorLabel) colorLabel.textContent = '8Z color';
    if (colorSel) { colorSel.disabled = false; }
  }

  if (note) {
    note.style.display = 'block';
    if (mode === 'lichess') {
      note.textContent = launchMode === 'sim'
        ? 'Lichess bot research mode. 8Z will challenge the selected Lichess bot and auto-play the chosen color.'
        : 'Lichess bot + human mode. The selected engine color is played by the Lichess bot. The opposite color is human. DCC remains on for both sides.';
    } else if (localSim) {
      note.textContent = 'Choose CDB/SF, CDB/SF + DCC, SF or SF + DCC for each side. DCC uses a 10 cp safety guard; SF continuation probes use local Stockfish. Both SF sides share the selected root node budget. Extra DCC nodes are counted and exported separately.';
    } else if (mode === 'dccbot') {
      note.textContent = launchMode === 'sim'
        ? '8Z local bot mode. Use this for browser-side training and debugging without Lichess.'
        : 'Local browser bot mode. The selected engine color is played automatically by 8Z-CDB-DCC. The other color is human.';
    } else {
      note.textContent = 'Self mode keeps the current local simulation path. DCC remains active and PGN comments stay enabled.';
    }
  }
}


  
function openSimModal(launchMode = 'sim') {
  if (workspace.isHuman()) workspace.stop();
  if (replayRunning) { stopReplay(); return; }
  if (simRunning) pauseSimulation('Paused to choose engines. Start continues from the displayed position.');
  if (playState.active) {
    leaveActiveSession(playState.mode === 'lichess'
      ? 'Local live session stopped. The Lichess game may still be running.'
      : '8Z session stopped.');
    return;
  }
  playState.launchMode = launchMode || 'sim';
  if (launchMode === 'sim' && tournamentUI) { openTournamentUI(); return; }
  if (launchMode === 'sim' && currentSimMode() === 'dccbot') document.querySelector('input[name="simOpponent"][value="self"]').checked = true;
  if (launchMode !== 'sim' && currentSimMode() === 'self') document.querySelector('input[name="simOpponent"][value="dccbot"]').checked = true;
  const modal = document.getElementById('simModal');
  if (modal) modal.style.display = 'flex';
  syncSimModalState();
}

  function closeSimModal() {
    const modal = document.getElementById('simModal');
    if (modal) modal.style.display = 'none';
  }

  
function refreshPlayUi() {
  document.dispatchEvent(new CustomEvent('chess:activity', { detail: { simRunning,
    kind: simRunning ? 'sim' : replayRunning ? 'replay' : playState.active ? 'local' : 'analysis', paused: !simRunning } }));
  document.getElementById('controls')?.classList.toggle('is-automating', simRunning || replayRunning || !!playState.autoPilot);
  positionEval.render();
  const btnSim = document.getElementById('btnSim');
  const btnReplay = document.getElementById('btnReplay');
  const btnView = document.getElementById('btnViewToggle');
  const btnHide = document.getElementById('btnHideEval');
  if (btnSim) {
    btnSim.textContent = simRunning ? 'Pause' : playState.active ? 'Stop' : 'Sim / Play';
    btnSim.setAttribute('aria-label', simRunning ? 'Pause simulation and configure' : playState.active ? 'Stop active game' : 'Sim / Play: games, tournaments or play against the engine');
    btnSim.style.background = playState.active ? '#ff4c4c' : '#2a2520';
    btnSim.style.color = playState.active ? '#fff' : '#f59e0b';
    btnSim.disabled = !!playState.replaying;
    const mobileSim=document.getElementById('appSim');
    if(mobileSim){mobileSim.textContent=simRunning?'Pause':playState.active?'Stop':'SIM';mobileSim.disabled=btnSim.disabled;mobileSim.setAttribute('aria-label',btnSim.getAttribute('aria-label'));}
  }
  if (btnReplay) btnReplay.disabled = playState.active || simRunning;
  if (btnView) btnView.disabled = false;
  if (btnHide) btnHide.disabled = false;
  const askInput = document.getElementById('coachAskInput');
  const askBtn = document.getElementById('btnCoachAsk');
  if (askInput) askInput.disabled = !ENABLE_COACH;
  if (askBtn) askBtn.disabled = !ENABLE_COACH;
  if (!playState.active) setCoachNotice('');
  if (btnHide) setHideEvalLabel(simRunning ? settings.showSimEval !== false : replayRunning ? evalBarVisible : showEval);
}

function enterActiveSession(mode, opts = {}) {
  if (playState.active || replayRunning || simRunning) throw new Error('Stop the current activity before starting a game.');
  invalidateDCCAnalysis();
  clearLichessStreams();
  playState.sessionId = (playState.sessionId || 0) + 1;
  playState.sessionAbort = new AbortController();
  playState.active = true;
  playState.mode = mode;
  workspace.start(mode);
  playState.userColor = opts.userColor || 'w';
  playState.waiting = mode === 'lichess';
  playState.startFen = opts.startFen || game.fen();
  playState.preSessionFen = game.fen();
  playState.preSessionPgn = game.pgn();
  playState.assistanceLocked = false;
  playState.prevShowEval = showEval;
  playState.autoPilot = !!opts.autoPilot;
  playState.autoMoveBusy = false;
  const live = playState.lichess;
  live.botUsername = opts.botUsername || '';
  live.selectedColor = opts.selectedColor || 'random';
  live.timeLabel = opts.timeLabel || '';
  live.lastMoves = null;
  live.initialFen = getStartFen();
  live.gameId = null;
  live.challengeId = null;
  live.ready = false;
  live.pendingMove = null;
  live.headers = null;
  live.apiKind = 'board';
  live.clocks = null;
  clearCoachMessages();
  if (mode === 'dccbot') {
    setCoachPanelOpen(true);
    setPlayTitle('8Z-CDB-DCC Training');
    queueCoachMessage('system', 'Local training started.', `You are ${playState.userColor === 'w' ? 'White' : 'Black'}`);
  } else if (mode === 'lichess') {
    setCoachPanelOpen(true);
    setPlayTitle(`${playState.autoPilot ? '8Z' : 'Human'} vs ${opts.botUsername || 'Bot'}`);
    game.reset();
    window._skipDivergedReset = false;
    updateBoard(true);
    renderLichessClocks();
  }
  board.orientation(playState.userColor === 'b' ? 'black' : 'white');
  refreshPlayUi();
  return playState.sessionId;
}

  function setPlayTitle(text) {
    const el = document.getElementById('gameTitle');
    if (el) el.innerHTML = text;
  }

function clearLichessStreams() {
  try { playState.lichess.streamAbort?.abort(); } catch (_) {}
  try { playState.lichess.eventAbort?.abort(); } catch (_) {}
  playState.lichess.streamAbort = null;
  playState.lichess.eventAbort = null;
}

function leaveActiveSession(message = '') {
  workspace.stop();
  invalidateDCCAnalysis();
  playState.sessionId = (playState.sessionId || 0) + 1;
  try { playState.sessionAbort?.abort(); } catch (_) {}
  playState.sessionAbort = null;
  clearLichessStreams();
  clearTimeout(playState.lichess.autoTimer);
  clearInterval(playState.lichess.clockTimer);
  playState.lichess.autoTimer = null;
  playState.lichess.clockTimer = null;
  const clocks = playState.lichess.clocks;
  if (clocks) clocks.running = false;
  renderLichessClocks();
  setBoardThinking(false);
  const wasLocked = playState.assistanceLocked;
  playState.active = false;
  playState.mode = 'idle';
  playState.waiting = false;
  playState.assistanceLocked = false;
  playState.lichess.gameId = null;
  playState.lichess.challengeId = null;
  playState.lichess.ready = false;
  playState.lichess.pendingMove = null;
  playState.autoPilot = false;
  playState.autoMoveBusy = false;
  if (typeof playState.prevShowEval === 'boolean') showEval = playState.prevShowEval;
  applySettings();
  refreshPlayUi();
  if (message) {
    updateSimStatus(message);
    queueCoachMessage('system', message);
  }
  if (wasLocked) updateBoard(false);
}

  function applyUciMove(targetGame, uci) {
    if (!uci || uci.length < 4) return null;
    return targetGame.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci.length > 4 ? uci[4] : undefined
    });
  }

  function uciToSan(fen, uci) {
    try {
      const probe = new Chess(fen);
      const m = applyUciMove(probe, uci);
      return m?.san || uci;
    } catch (_) {
      return uci;
    }
  }

  function clearStoredLichessToken() {
    try { localStorage.removeItem(LICHESS_TOKEN_KEY); } catch (_) {}
    playState.lichess.token = '';
  }

function describeErr(err) {
  return String(err?.message || err || 'unknown error').replace(/\s+/g, ' ').trim();
}

function sessionIsCurrent(sessionId, mode, gameId) {
  return playState.active && playState.sessionId === sessionId &&
    (!mode || playState.mode === mode) &&
    (!gameId || playState.lichess.gameId === gameId);
}

function sessionAbortError() {
  return new DOMException('Session stopped or replaced.', 'AbortError');
}

function renderLichessClocks() {
  const host = document.getElementById('workspaceClockSlot');
  if (!host) return;
  let row = document.getElementById('liveClocks');
  if (!row) {
    row = document.createElement('div');
    row.id = 'liveClocks';
    row.className = 'live-clocks';
    row.setAttribute('aria-label', 'Lichess clocks');
    row.innerHTML = '<span class="live-clock" data-side="w"></span><span class="live-clock" data-side="b"></span>';
    host.appendChild(row);
  }
  const clocks = playState.lichess.clocks;
  row.hidden = !clocks || !settings.showTimers;
  if (!clocks) return;
  const elapsed = clocks.running && playState.lichess.ready ? Math.max(0, Date.now() - clocks.receivedAt) : 0;
  row.classList.toggle('stale', !playState.lichess.ready && clocks.running);
  for (const side of ['w', 'b']) {
    const node = row.querySelector(`[data-side="${side}"]`);
    const active = clocks.running && clocks.turn === side;
    const remaining = Math.max(0, clocks[side] - (active ? elapsed : 0));
    const seconds = Math.ceil(remaining / 1000);
    node.textContent = `${side === 'w' ? 'White' : 'Black'} ${active && elapsed > 0 ? '~' : ''}${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    node.classList.toggle('is-running', active);
    node.title = playState.lichess.ready ? 'Server clock, interpolated between updates' : 'Last server clock; reconnecting';
  }
}

function updateLichessClocks(state) {
  if (Number.isFinite(state?.wtime) && Number.isFinite(state?.btime)) {
    playState.lichess.clocks = {
      w: state.wtime, b: state.btime, turn: game.turn(), receivedAt: Date.now(),
      running: state.status === 'started'
    };
    if (!playState.lichess.clockTimer) {
      playState.lichess.clockTimer = setInterval(renderLichessClocks, 250);
    }
  }
  renderLichessClocks();
}

  function reportSessionIssue(prefix, err, opts = {}) {
    let msg = `${prefix}: ${describeErr(err)}`;
    if (opts.clearToken) {
      clearStoredLichessToken();
      msg += ' Stored Lichess token was cleared. Enter a fresh token and try again.';
    }
    console.warn(prefix, err);
    updateSimStatus(msg);
    queueCoachMessage('system', msg);
    return msg;
  }

function syncGameFromMoves(movesStr, initialFen) {
  const live = playState.lichess;
  const normalized = String(movesStr || '').trim().split(/\s+/).filter(Boolean).join(' ');
  const moves = normalized ? normalized.split(' ') : [];
  const startFen = initialFen === 'startpos' ? getStartFen() : (initialFen || live.initialFen || getStartFen());
  // Validate the entire server snapshot before touching the visible game.
  const authoritative = new Chess(startFen);
  for (const uci of moves) {
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci) || !applyUciMove(authoritative, uci)) {
      throw new Error('Lichess sent a move list that cannot be reconstructed.');
    }
  }
  const changed = normalized !== live.lastMoves || startFen !== live.initialFen || game.fen() !== authoritative.fen();
  live.initialFen = startFen;
  live.lastMoves = normalized;
  const pending = live.pendingMove;
  if (pending && moves.length > pending.ply) {
    pending.confirmed = moves[pending.ply] === pending.uci;
    live.pendingMove = null;
  }
  if (changed) {
    game.load(startFen);
    for (const uci of moves) applyUciMove(game, uci);
    if (live.headers) for (const [key, value] of Object.entries(live.headers)) game.header(key, String(value));
    lastAction = 'move';
    window._skipDivergedReset = false;
    updateBoard(true);
  }
  return changed;
}

async function readNdjsonStream(response, onEvent, signal) {
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  if (!response.body) throw new Error('Lichess streaming response has no body.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      if (signal?.aborted) throw sessionAbortError();
      const { value, done } = await reader.read();
      if (signal?.aborted) throw sessionAbortError();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        if (!line.trim()) continue;
        const result = await onEvent(JSON.parse(line));
        if (result !== null && result !== undefined && result !== false) return result;
      }
      if (done) break;
    }
    return buffer.trim() ? await onEvent(JSON.parse(buffer)) : null;
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

  function unmaskLichessTokenText(text) {
    const raw = String(text || '');
    const match = raw.match(/8ZC-LICHESS-V1\s*:\s*([\s\S]*)/i);
    if (!match) return '';
    try {
      const packed = match[1].replace(/[^A-Za-z0-9_-]/g, '');
      if (!packed) return '';
      let b64 = packed.split('').reverse().join('');
      while (b64.length % 4) b64 += '=';
      b64 = b64.replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      let seed = (0x4D444C58 ^ bin.length) >>> 0;
      for (let i = 0; i < bin.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223 + i * 97) >>> 0;
        const k = ((seed >>> 16) & 255) ^ ((i * 73 + 41) & 255) ^ 0xA5;
        out[i] = bin.charCodeAt(i) ^ k;
      }
      const decoded = new TextDecoder().decode(out).trim();
      const prefix = 'LICHESS_TOKEN_V1:';
      if (!decoded.startsWith(prefix)) return '';
      return decoded.slice(prefix.length).trim();
    } catch (_) {
      return '';
    }
  }

  function cleanLichessTokenText(text) {
    const masked = unmaskLichessTokenText(text);
    if (masked) return masked;

    // Backward-compatible fallback: a plain token file still works if needed.
    const lines = String(text || '')
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => line && !line.startsWith('#') && !line.startsWith('//'));
    if (!lines.length) return '';
    let token = lines[0]
      .replace(/^Bearer\s+/i, '')
      .replace(/^token\s*[:=]\s*/i, '')
      .trim();
    return token;
  }

  async function fetchPublicLichessToken() {
    try {
      const url = new URL(LICHESS_PUBLIC_TOKEN_URL, window.location.href);
      url.searchParams.set('_', String(Date.now()));
      const res = await fetch(url.href, { cache: 'no-store' });
      if (!res.ok) return '';
      return cleanLichessTokenText(await res.text());
    } catch (_) {
      return '';
    }
  }

  async function ensureLichessToken() {
    // First try the public site token file next to chess.html.
    // Fallback keeps the older manual/localStorage mode working.
    let token = await fetchPublicLichessToken();
    if (token) {
      try { localStorage.setItem(LICHESS_TOKEN_KEY, token); } catch (_) {}
      return token;
    }
    token = localStorage.getItem(LICHESS_TOKEN_KEY) || '';
    if (!token) {
      token = prompt('Enter your Lichess API token.');
      if (token) localStorage.setItem(LICHESS_TOKEN_KEY, token.trim());
    }
    return (token || '').trim();
  }

  async function ensureAnthropicKey(promptIfMissing = false) {
    if (!ENABLE_COACH) return '';
    let key = localStorage.getItem(ANTHROPIC_TOKEN_KEY) || '';
    if (!key && promptIfMissing) {
      key = prompt('Enter your Anthropic API key for Claude coach replies.');
      if (key) localStorage.setItem(ANTHROPIC_TOKEN_KEY, key.trim());
    }
    return (key || '').trim();
  }

function guessUserColorFromGameFull(payload, botUsername, selectedColor) {
  const account = (playState.lichess.accountId || '').toLowerCase();
  const white = String(payload?.white?.id || payload?.white?.name || '').toLowerCase();
  const black = String(payload?.black?.id || payload?.black?.name || '').toLowerCase();
  if (account && white === account) return 'w';
  if (account && black === account) return 'b';
  const bot = String(botUsername || '').toLowerCase();
  if (bot && white === bot) return 'b';
  if (bot && black === bot) return 'w';
  return selectedColor === 'black' ? 'b' : 'w';
}

async function startLichessEventWait(token, sessionId, challengeReady) {
  const ctrl = new AbortController();
  playState.lichess.eventAbort = ctrl;
  const res = await fetch('https://lichess.org/api/stream/event', {
    headers: { Authorization: `Bearer ${token}` }, signal: ctrl.signal
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Lichess event stream failed (${res.status})`);
  }
  return readNdjsonStream(res, async evt => {
    const challengeId = await challengeReady;
    if (!sessionIsCurrent(sessionId, 'lichess') || !challengeId) throw sessionAbortError();
    const id = evt?.game?.gameId || evt?.game?.id || evt?.gameId;
    if (evt?.type === 'gameStart' && id === challengeId) return id;
    if ((evt?.type === 'challengeDeclined' || evt?.type === 'challengeCanceled') && evt.challenge?.id === challengeId) {
      throw new Error(`Lichess challenge ${evt.type === 'challengeDeclined' ? 'declined' : 'canceled'}.`);
    }
    return null;
  }, ctrl.signal);
}

async function challengeLichessBot(botUsername, selectedColor, clock, sessionId) {
  const token = await ensureLichessToken();
  if (!sessionIsCurrent(sessionId, 'lichess')) throw sessionAbortError();
  if (!token) throw new Error('Missing Lichess token.');
  const live = playState.lichess;
  live.token = token;
  const signal = playState.sessionAbort.signal;
  const profileResponse = await fetch('https://lichess.org/api/account', {
    headers: { Authorization: `Bearer ${token}` }, signal
  });
  if (!profileResponse.ok) throw new Error(`Lichess account lookup failed (${profileResponse.status}).`);
  const profile = await profileResponse.json();
  if (!sessionIsCurrent(sessionId, 'lichess')) throw sessionAbortError();
  live.accountId = profile.id || profile.username || '';
  live.apiKind = profile.title === 'BOT' ? 'bot' : 'board';
  if (playState.autoPilot && live.apiKind !== 'bot') {
    throw new Error('Automated Sim requires a Lichess BOT account with bot:play access. Choose Play as White or Play as Black under Simulation for human play.');
  }
  const body = new URLSearchParams();
  body.set('rated', 'false');
  body.set('clock.limit', String(Math.max(15, Number(clock.limit) || 180)));
  body.set('clock.increment', String(Math.max(0, Number(clock.increment) || 0)));
  body.set('color', selectedColor || 'random');
  let resolveChallenge;
  const challengeReady = new Promise(resolve => { resolveChallenge = resolve; });
  const startPromise = startLichessEventWait(token, sessionId, challengeReady);
  // Attach a rejection handler immediately, including while the challenge POST is pending.
  startPromise.catch(() => {});
  let timeout;
  try {
    const resp = await fetch(`https://lichess.org/api/challenge/${encodeURIComponent(botUsername)}`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}` }, body, signal
    });
    if (!resp.ok) throw new Error(await resp.text().catch(() => '') || `Challenge failed (${resp.status})`);
    const data = await resp.json();
    if (!sessionIsCurrent(sessionId, 'lichess')) throw sessionAbortError();
    live.challengeId = data?.challenge?.id || data?.id || null;
    if (!live.challengeId) throw new Error('Lichess did not return a challenge ID.');
    resolveChallenge(live.challengeId);
    const gameId = await Promise.race([
      startPromise,
      new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('Timed out waiting for this Lichess challenge to start.')), 30000); })
    ]);
    if (!sessionIsCurrent(sessionId, 'lichess')) throw sessionAbortError();
    if (!gameId) throw new Error('Lichess event stream closed before the challenge started.');
    return gameId;
  } finally {
    clearTimeout(timeout);
    resolveChallenge(null);
    // This per-challenge event stream is no longer needed after matching a game.
    if (playState.sessionId === sessionId) {
      live.eventAbort?.abort();
      live.eventAbort = null;
    }
  }
}

async function startLichessGameStream(gameId, sessionId) {
  if (!sessionIsCurrent(sessionId, 'lichess', gameId)) return;
  const live = playState.lichess;
  const ctrl = new AbortController();
  live.streamAbort = ctrl;
  live.ready = false;
  playState.waiting = true;
  renderLichessClocks();
  const res = await fetch(`https://lichess.org/api/${live.apiKind || 'board'}/game/stream/${encodeURIComponent(gameId)}`, {
    headers: { Authorization: `Bearer ${live.token}` }, signal: ctrl.signal
  });
  if (!res.ok) {
    const error = new Error(await res.text().catch(() => '') || `Game stream failed (${res.status})`);
    error.httpStatus = res.status;
    throw error;
  }
  await readNdjsonStream(res, async payload => {
    if (!sessionIsCurrent(sessionId, 'lichess', gameId) || ctrl.signal.aborted) return true;
    const isFull = payload?.type === 'gameFull';
    if (!isFull && payload?.type !== 'gameState') return null;
    if (isFull) {
      playState.userColor = guessUserColorFromGameFull(payload, live.botUsername, live.selectedColor);
      board.orientation(playState.userColor === 'b' ? 'black' : 'white');
      live.headers = {
        Event: 'Lichess casual game', Site: `https://lichess.org/${gameId}`,
        White: payload.white?.name || payload.white?.id || 'White',
        Black: payload.black?.name || payload.black?.id || 'Black', Result: '*'
      };
    }
    const state = isFull ? payload.state || {} : payload;
    syncGameFromMoves(state.moves || '', isFull ? payload.initialFen || 'startpos' : undefined);
    live.ready = true;
    // A failed network send is retried only after a fresh full server snapshot.
    if (isFull && live.pendingMove?.uncertain && !live.pendingMove.inflight) live.pendingMove = null;
    updateLichessClocks(state);
    if (state.status && state.status !== 'started' && state.status !== 'created') {
      const result = state.winner === 'white' ? '1-0' : state.winner === 'black' ? '0-1'
        : ['draw', 'stalemate'].includes(state.status) ? '1/2-1/2' : '*';
      game.header('Result', result);
      leaveActiveSession(`Lichess game finished: ${state.status}${result !== '*' ? ` (${result})` : ''}.`);
      return true;
    }
    playState.waiting = !!live.pendingMove || game.turn() !== playState.userColor;
    if (live.pendingMove) updateSimStatus('Move sent · awaiting Lichess confirmation…');
    else if (game.turn() !== playState.userColor) updateSimStatus(`Waiting for ${live.botUsername}…`);
    else if (playState.autoPilot) {
      updateSimStatus('8Z-DCC is preparing a move…');
      scheduleLichessOpeningKick(gameId, 1, 80);
    } else updateSimStatus('Your move.');
    return null;
  }, ctrl.signal);
}

async function startLichessGameStreamLoop(gameId, sessionId = playState.sessionId) {
  let attempt = 0;
  while (sessionIsCurrent(sessionId, 'lichess', gameId)) {
    try {
      await startLichessGameStream(gameId, sessionId);
    } catch (err) {
      if (!sessionIsCurrent(sessionId, 'lichess', gameId)) return;
      if (err.httpStatus === 401 || err.httpStatus === 403 || err.httpStatus === 404) {
        leaveActiveSession(`Lichess stream unavailable: ${describeErr(err)}`);
        return;
      }
      if (err.name !== 'AbortError') console.warn('Lichess stream error:', err);
    }
    if (!sessionIsCurrent(sessionId, 'lichess', gameId)) return;
    playState.lichess.ready = false;
    playState.waiting = true;
    renderLichessClocks();
    updateSimStatus(`Lichess reconnecting… (${++attempt})`);
    await sleep(Math.min(5000, 500 * attempt));
  }
}

function scheduleLichessOpeningKick(gameId, tries = 1, delayMs = 120) {
  const live = playState.lichess;
  const sessionId = playState.sessionId;
  clearTimeout(live.autoTimer);
  live.autoTimer = setTimeout(() => {
    live.autoTimer = null;
    if (!sessionIsCurrent(sessionId, 'lichess', gameId)) return;
    runLichessAutoMove().catch(err => {
      if (sessionIsCurrent(sessionId, 'lichess', gameId)) reportSessionIssue('8Z move failed', err);
    });
  }, delayMs);
}

async function sendLichessMove(uci, expectedFen = game.fen(), sessionId = playState.sessionId) {
  const live = playState.lichess;
  const gameId = live.gameId;
  if (!sessionIsCurrent(sessionId, 'lichess', gameId) || !live.ready || game.fen() !== expectedFen) return false;
  if (live.pendingMove) return false;
  if (!applyUciMove(new Chess(expectedFen), uci)) throw new Error('Move is illegal in the confirmed Lichess position.');
  const pending = {
    uci, ply: (live.lastMoves || '').split(/\s+/).filter(Boolean).length,
    fen: expectedFen, inflight: true, uncertain: false, confirmed: false
  };
  live.pendingMove = pending;
  playState.waiting = true;
  try {
    const resp = await fetch(`https://lichess.org/api/${live.apiKind || 'board'}/game/${encodeURIComponent(gameId)}/move/${encodeURIComponent(uci)}`, {
      method: 'POST', headers: { Authorization: `Bearer ${live.token}` }, signal: playState.sessionAbort.signal
    });
    if (!sessionIsCurrent(sessionId, 'lichess', gameId)) return false;
    if (!resp.ok) {
      const error = new Error(await resp.text().catch(() => '') || `Move rejected (${resp.status})`);
      error.httpStatus = resp.status;
      throw error;
    }
    // The board advances only when the server move stream confirms the move.
    pending.accepted = true;
    return true;
  } catch (err) {
    if (!sessionIsCurrent(sessionId, 'lichess', gameId)) return false;
    if (pending.confirmed) return true;
    if (live.pendingMove === pending) {
      if (err.httpStatus && err.httpStatus < 500) live.pendingMove = null;
      else pending.uncertain = true;
      live.ready = false;
      playState.waiting = true;
      live.streamAbort?.abort();
    }
    throw err;
  } finally {
    pending.inflight = false;
  }
}

  async function buildCoachSnapshot(preFen, moveObj, actorLabel) {
    const analysis = await analyzePosition(preFen);
    const uci = normalizeUci(moveObj);
    const sorted = (analysis?.candidates || []).slice().sort((a, b) => b.dcc - a.dcc);
    const played = sorted.find(c => c.move === uci) || null;
    const dccRank = played ? (sorted.findIndex(c => c === played) + 1) : null;
    const best = sorted[0] || null;
    return {
      actorLabel,
      fen: preFen,
      move: moveObj,
      uci,
      san: moveObj?.san || uci,
      played,
      dccRank,
      best,
      bestSan: best ? uciToSan(preFen, best.move) : null,
      gap: played && best ? Math.max(0, best.dcc - played.dcc) : null,
      candidates: sorted
    };
  }

  function shouldSpeakCoach(snapshot) {
    const mode = settings.coachMode || 'key-moments';
    if (mode === 'silent' || mode === 'ask-mode') return false;
    if (mode === 'every-move') return true;
    if (!snapshot) return false;
    if (snapshot.dccRank && snapshot.dccRank > 1 && (snapshot.gap || 0) >= 15) return true;
    if (snapshot.played?.adsr === 'collapse' || snapshot.played?.adsr === 'spike') return true;
    if (snapshot.played?.tunnel) return true;
    return snapshot.dccRank === 1;
  }

  function fallbackCoachComment(snapshot) {
    if (!snapshot) return 'No coach signal yet.';
    const played = snapshot.played;
    const best = snapshot.best;
    const san = snapshot.san;
    if (snapshot.dccRank === 1 && played) {
      return `Good move. ${san} was the steadiest continuation here, and the position keeps a healthier shape over the next replies.`;
    }
    if (!played && best) {
      return `${san} was outside the main DCC pool here. ${snapshot.bestSan || best.move} looked structurally safer over the next few replies.`;
    }
    if (played && best) {
      const shape = played.adsr === 'collapse' ? 'It loses shape quickly under best play.'
        : played.adsr === 'spike' ? 'It looks sharp at first but the line fades.'
        : 'It is playable, but there was a steadier option.';
      return `${san} is playable. ${snapshot.bestSan || best.move} was the cleaner DCC continuation. ${shape}`;
    }
    return `Played ${san}. The coach needs a little more data for a sharper comment here.`;
  }

  async function requestCoachComment(snapshot, question = '') {
    if (!ENABLE_COACH) return '';
    const key = await ensureAnthropicKey(false);
    if (!key) {
      return question
        ? 'Ask mode needs your Claude API key. Automatic built-in coach comments still work without it.'
        : fallbackCoachComment(snapshot);
    }

    const recent = game.history({ verbose: true }).slice(-8).map(m => m.san).join(' ');
    const systemPrompt = question
      ? 'You are a warm chess coach. Keep answers short, concrete, and practical. Prefer structure, king safety, piece activity, and plans over jargon.'
      : 'You are a warm chess coach. Keep comments to at most 3 sentences. Praise briefly when the move is best, otherwise explain the more stable option without scolding.';
    const userPrompt = question
      ? `Position: ${game.fen()}\nRecent moves: ${recent}\nQuestion: ${question}\nAnswer in at most 4 short sentences.`
      : `Position before move: ${snapshot?.fen || ''}\nMove played: ${snapshot?.san || ''}\nDCC rank: #${snapshot?.dccRank || 'n/a'}\nBest DCC move: ${snapshot?.bestSan || snapshot?.best?.move || 'n/a'}\nPlayed ADSR: ${snapshot?.played?.adsr || 'n/a'}\nBest ADSR: ${snapshot?.best?.adsr || 'n/a'}\nGap: ${snapshot?.gap || 0}\nGive one short coaching comment.`;

    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 180,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }]
      })
    });
    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(txt || `Claude API error (${resp.status})`);
    }
    const data = await resp.json();
    return data?.content?.[0]?.text || fallbackCoachComment(snapshot);
  }

  async function maybeEmitCoach(actorLabel, preFen, moveObj) {
    if (!ENABLE_COACH) return;
    if (!settings.coachOpen) return;
    if (playState.active && playState.assistanceLocked) return;
    const snapshot = await buildCoachSnapshot(preFen, moveObj, actorLabel);
    if (!shouldSpeakCoach(snapshot)) return;
    let text = '';
    try {
      text = await requestCoachComment(snapshot, '');
    } catch (err) {
      console.warn('Coach API failed, using fallback:', err);
      text = fallbackCoachComment(snapshot);
    }
    queueCoachMessage('coach', text, `${actorLabel} played ${snapshot.san}${snapshot.dccRank ? ` · DCC #${snapshot.dccRank}` : ''}`);
  }

  async function askCoachQuestion() {
    if (!ENABLE_COACH) return;
    const input = document.getElementById('coachAskInput');
    if (!input) return;
    const question = (input.value || '').trim();
    if (!question) return;
    input.value = '';
    queueCoachMessage('user', question, 'You');
    if (playState.active && playState.assistanceLocked) {
      queueCoachMessage('system', 'Live help is off during an ongoing Lichess game. Finish the game first, then review it here.');
      return;
    }
    try {
      const text = await requestCoachComment(null, question);
      queueCoachMessage('coach', text, 'Coach');
    } catch (err) {
      queueCoachMessage('system', `Coach request failed: ${err.message || err}`);
    }
  }

async function runDccBotTurn() {
  const sessionId = playState.sessionId;
  if (!sessionIsCurrent(sessionId, 'dccbot') || playState.autoMoveBusy || game.turn() === playState.userColor) return;
  if (game.game_over()) { leaveActiveSession('Game over. Training session finished.'); return; }
  playState.autoMoveBusy = true;
  playState.waiting = true;
  setBoardThinking(true);
  updateSimStatus('8Z-CDB-DCC is thinking…');
  const fenBefore = game.fen();
  try {
    const pick = await pickDCCMove(new Chess(fenBefore));
    if (!sessionIsCurrent(sessionId, 'dccbot') || game.fen() !== fenBefore) return;
    if (!pick?.move) throw new Error('No DCC move is available for this position.');
    const move = applyUciMove(game, pick.move);
    if (!move) throw new Error('DCC move became illegal in the current position.');
    workspace.recordMove(fenBefore, move);
    lastAction = 'move';
    window._skipDivergedReset = true;
    updateBoard(false);
    updateSimStatus(`8Z played ${move.san}`);
    await maybeEmitCoach('8Z', fenBefore, move);
    if (!sessionIsCurrent(sessionId, 'dccbot')) return;
    if (game.game_over()) leaveActiveSession('Game over. Training session finished.');
    else updateSimStatus('Your move.');
  } catch (err) {
    if (sessionIsCurrent(sessionId, 'dccbot')) leaveActiveSession(`Training stopped: ${describeErr(err)}`);
  } finally {
    if (sessionIsCurrent(sessionId, 'dccbot')) {
      setBoardThinking(false);
      playState.autoMoveBusy = false;
      playState.waiting = game.turn() !== playState.userColor;
    }
  }
}

async function prepareLocalLichessOpeningPreview() {
  // Opening selection starts from the first authoritative gameFull snapshot.
  return null;
}

async function runLichessAutoMove() {
  const sessionId = playState.sessionId;
  const live = playState.lichess;
  const gameId = live.gameId;
  if (!sessionIsCurrent(sessionId, 'lichess', gameId) || !playState.autoPilot) return;
  if (playState.autoMoveBusy || !live.ready || live.pendingMove || game.turn() !== playState.userColor || game.game_over()) return;
  playState.autoMoveBusy = true;
  playState.waiting = true;
  setBoardThinking(true);
  updateSimStatus('8Z-DCC is thinking…');
  const fenBefore = game.fen();
  try {
    const pick = await pickDCCMove(new Chess(fenBefore));
    if (!sessionIsCurrent(sessionId, 'lichess', gameId) || !live.ready || game.fen() !== fenBefore) return;
    if (!pick?.move) throw new Error('No DCC move is available for this position.');
    const sent = await sendLichessMove(pick.move, fenBefore, sessionId);
    if (sent && sessionIsCurrent(sessionId, 'lichess', gameId) && game.fen() === fenBefore) {
      updateSimStatus(`8Z submitted ${uciToSan(fenBefore, pick.move)} · awaiting Lichess confirmation…`);
    }
  } catch (err) {
    if (!sessionIsCurrent(sessionId, 'lichess', gameId)) return;
    reportSessionIssue('8Z move paused', err);
  } finally {
    if (sessionIsCurrent(sessionId, 'lichess', gameId)) {
      setBoardThinking(false);
      playState.autoMoveBusy = false;
      playState.waiting = !live.ready || !!live.pendingMove || game.turn() !== playState.userColor;
      if (game.fen() !== fenBefore && live.ready && !live.pendingMove && game.turn() === playState.userColor) {
        scheduleLichessOpeningKick(gameId);
      }
    }
  }
}

async function handleLiveUserMove(moveObj, fenBeforeMove) {
  const sessionId = playState.sessionId;
  if (!playState.active) return;
  if (playState.mode === 'dccbot') {
    playState.waiting = true;
    await maybeEmitCoach('You', fenBeforeMove, moveObj);
    if (!sessionIsCurrent(sessionId, 'dccbot')) return;
    if (game.game_over()) { leaveActiveSession('Game over. Training session finished.'); return; }
    await sleep(180);
    if (sessionIsCurrent(sessionId, 'dccbot')) await runDccBotTurn();
    return;
  }
  if (playState.mode === 'lichess') {
    // onDrop may have applied the human move locally. Undo it synchronously,
    // preserving history, and relay from the latest confirmed server position.
    syncGameFromMoves(playState.lichess.lastMoves || '');
    if (game.fen() !== fenBeforeMove) return;
    playState.waiting = true;
    updateSimStatus('Sending move to Lichess…');
    try {
      const sent = await sendLichessMove(normalizeUci(moveObj), fenBeforeMove, sessionId);
      if (sent && sessionIsCurrent(sessionId, 'lichess') && game.fen() === fenBeforeMove) {
        updateSimStatus('Move submitted · awaiting Lichess confirmation…');
      }
    } catch (err) {
      if (sessionIsCurrent(sessionId, 'lichess')) reportSessionIssue('Move relay paused; reconnecting', err);
    }
  }
}

async function startDccBotSession(selectedColor) {
  const userColor = selectedColor === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : (selectedColor === 'black' ? 'b' : 'w');
  const sessionId = enterActiveSession('dccbot', { userColor, startFen: game.fen(), selectedColor });
  updateSimStatus(`8Z-CDB-DCC live · You are ${userColor === 'w' ? 'White' : 'Black'}`);
  if (game.turn() !== userColor) {
    playState.waiting = true;
    await sleep(180);
    if (sessionIsCurrent(sessionId, 'dccbot')) await runDccBotTurn();
  }
}

async function startLichessSession(botUsername, selectedColor, clock, timeLabel, opts = {}) {
  if (!String(botUsername || '').trim()) throw new Error('Choose a Lichess opponent first.');
  const sessionId = enterActiveSession('lichess', {
    userColor: selectedColor === 'black' ? 'b' : 'w', botUsername, selectedColor,
    timeLabel, startFen: getStartFen(), autoPilot: !!opts.autoPilot
  });
  updateSimStatus(`Challenging ${botUsername} on Lichess…`);
  try {
    const gameId = await challengeLichessBot(botUsername, selectedColor, clock, sessionId);
    if (!sessionIsCurrent(sessionId, 'lichess')) return;
    playState.lichess.gameId = gameId;
    updateSimStatus(`Lichess game ${gameId} started · synchronizing board…`);
    startLichessGameStreamLoop(gameId, sessionId).catch(err => {
      if (sessionIsCurrent(sessionId, 'lichess', gameId)) leaveActiveSession(`Lichess connection stopped: ${describeErr(err)}`);
    });
  } catch (err) {
    if (!sessionIsCurrent(sessionId, 'lichess')) return;
    leaveActiveSession(`Lichess start failed: ${describeErr(err)}`);
  }
}

async function launchFromSimModal() {
  if (playState.active || simRunning || replayRunning) {
    closeSimModal();
    updateSimStatus('Stop the current activity before starting another.');
    return;
  }
  const mode = currentSimMode();
  const launchMode = playState.launchMode || 'sim';
  const selectedColor = document.getElementById('simColorSelect')?.value || 'random';
  const timeSel = document.getElementById('simTimeSelect');
  const timeLabel = timeSel?.selectedOptions?.[0]?.textContent || 'Blitz 3+0';
  let clock = { limit: 180, increment: 0 };
  try { clock = { ...clock, ...JSON.parse(timeSel?.value || '{}') }; } catch (_) {}
  closeSimModal();
  if (launchMode === 'sim' && (mode === 'self' || mode === 'dccbot')) {
    const white = document.getElementById('simWhiteEngine').value;
    const black = document.getElementById('simBlackEngine').value;
    settings.simSpeed = Number(document.getElementById('simLocalSpeed').value);
    settings.sfRootNodes = Number(document.getElementById('simSFNodes').value);
    saveSettings();
    await runSimulation(white, black, game.fen());
    return;
  }
  const engineColor = launchMode === 'simw' ? 'white' : 'black';
  const humanColor = engineColor === 'white' ? 'black' : 'white';
  if (mode === 'self' || mode === 'dccbot') {
    await startDccBotSession(humanColor);
    return;
  }
  if (mode === 'lichess') {
    const botUsername = document.getElementById('lichessBotLevel')?.value || botsConfig.lichess_bots?.[0]?.username || '';
    await startLichessSession(botUsername, launchMode === 'sim' ? selectedColor : humanColor,
      clock, timeLabel, { autoPilot: launchMode === 'sim' });
  }
}

  let simLeaseRefreshTimer = null;
  async function refreshSimArchive() {
    if (!simStore) return;
    const [runs, events] = await Promise.all([simStore.listRuns(), simStore.listEvents()]);
    simExperiments.splice(0, simExperiments.length, ...runs);
    clearTimeout(simLeaseRefreshTimer);
    let lease = null;
    try { lease = JSON.parse(localStorage.getItem(LAB_KEYS.simLease) || 'null'); } catch (_) {}
    if (!tournamentRunner?.busy() && lease?.expires > Date.now()) {
      simLeaseRefreshTimer = setTimeout(() => {
        refreshSimArchive().catch(error => updateSimStatus(error.message));
      }, Math.min(35000, lease.expires - Date.now() + 50));
    }
    if (!tournamentRunner?.busy() && (!lease || lease.expires <= Date.now())) {
      for (const event of events) if (event.state === 'running') event.state = 'paused';
      for (const run of runs) if (run.state === 'running') run.state = 'paused';
    }
    simEvents = events;
    tournamentUI?.render(events, runs);
    const collections = events.map(event => ({ id: event.id,
      label: `${event.config?.format === 'single' ? 'My matches' : 'My tournaments'} · ${event.name}`,
      games: runs.filter(run => run.eventId === event.id).map(run => ({ id: run.id,
        label: `${SIM.label(run.white)} vs ${SIM.label(run.black)} · ${run.result} · ${run.state}`,
        pgn: run.pgn || SIM.toPGN(Chess, run) })) })).filter(collection => collection.games.length);
    window.dispatchEvent(new CustomEvent('chess-sim-collections', { detail: collections }));
    renderSimStats();
  }
  function openTournamentUI(openingSource) {
    tournamentUI?.open({ currentGameTitle: document.getElementById('gameTitle').textContent,
      openingSource: openingSource || (fullHistory.length || game.history().length || game.fen() !== new Chess().fen() ? 'current' : undefined),
      collections: openingCollections.map(c => ({ id: c.id, label: c.label, count: c.games.length })) });
    refreshSimArchive().catch(error => updateSimStatus(error.message));
  }
  async function startTournament(config) {
    if (playState.active || replayRunning || simRunning || tournamentRunner?.busy()) throw new Error('Pause the current activity first.');
    const T = window.ChessTournament;
    let extracted;
    if (config.openingSource === 'collection') {
      const collection = openingCollections.find(c => c.id === String(config.collectionId));
      if (!collection?.games.length) throw new Error('This collection has not loaded or has no games. Choose another collection.');
      extracted = T.extractOpenings(Chess, collection.games.map(g => g.pgn).join('\n\n'), {
        mode: config.openingMode === 'moves' ? 'fullmoves' : 'auto', fullmoves: config.openingMoves || 9 });
    } else if (config.openingSource === 'cdb') extracted = {openings:[],rejected:[],duplicates:0};
    else extracted = T.extractOpenings(Chess, '', { mode: 'current', currentFen: game.fen(), currentPgn: game.pgn() });
    extracted.openings = extracted.openings.filter(opening => !new Chess(opening.startFen).game_over());
    if (config.openingSource !== 'cdb' && !extracted.openings.length) throw new Error('No playable orthodox positions in this selection. Chess960 and finished games are excluded.');
    if (config.format === 'duel' && config.white === config.black) throw new Error('Choose two different engines for a paired duel.');
    if (config.openingSource !== 'cdb' && Number(config.openingCount) > extracted.openings.length) throw new Error(`Only ${extracted.openings.length} unique playable openings are available. Lower the opening count.`);
    // Freeze the source selection for repeatable paired games.
    config.openingReport = { available: extracted.openings.length, rejected: extracted.rejected.length, duplicates: extracted.duplicates };
    if (workspace.isHuman()) workspace.stop();
    stopInteractiveAnalysis();
    offlineEvidence = null; invalidateDCCAnalysis();
    return tournamentRunner.start(config, extracted.openings);
  }
  async function openArchivedGame(id) {
    if (tournamentRunner.busy()) { await tournamentRunner.pause('Paused to review an archived game'); await tournamentRunner.settled(); }
    const run = await simStore.getRun(id);
    if (!run) throw new Error('Saved game not found.');
    await loadStudyPGN(run.pgn || SIM.toPGN(Chess, run), `${run.eventName || 'Our engines'} · ${SIM.label(run.white)} vs ${SIM.label(run.black)} · ${run.result}`, { archive: true });
    tournamentUI.close(); panel.classList.remove('open');
    document.getElementById('btnGames')?.setAttribute('aria-expanded', 'false');
    document.dispatchEvent(new CustomEvent('chess:library-loaded', { detail: { view: 'moves', curatedReview: false } }));
  }
  async function exportTournament(format, eventId) {
    const runs = (await simStore.listRuns()).filter(run => !eventId || run.eventId === eventId);
    let content;
    if (format === 'json') {
      const full = await simStore.exportJSON();
      content = typeof full === 'string' ? full : JSON.stringify(full, null, 2);
    } else content = format === 'csv' ? SIM.toCSV(runs) : runs.map(run => SIM.toPGN(Chess, run)).join('\n\n');
    const url = URL.createObjectURL(new Blob([content], { type: format === 'json' ? 'application/json' : 'text/plain' }));
    const a = document.createElement('a'); a.href = url; a.download = `ChessBest-${eventId || 'archive'}.${format}`;
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (window.ChessSimStore && window.ChessSimRunner && window.ChessTournamentUI) {
    simStore = window.ChessSimStore.create();
    const idle = (run, event) => {
      simRunning = false; simAbort = false; showEval = true;
      workspace.stop(); setBoardThinking(false); refreshPlayUi(); updateBoard(false);
      renderSimStats();
      updateSimStatus(`${event?.name || 'Simulation'}: ${event?.state || 'paused'}${run ? ` · ${run.result} · ${run.reason || ''}` : event?.reason ? ' · '+event.reason : ''}`);
      refreshSimArchive().catch(error => updateSimStatus(error.message));
    };
    tournamentRunner = window.ChessSimRunner.create({ Chess, SIM, Tournament: window.ChessTournament,
      SF, Engine: window.ChessDeepEngine, DCC, game, workspace, store: simStore,
      getCDB: cachedFetchChessDB, getPV: fetchPV, getScore: fetchScore, settings: () => ({ ...settings }),
      callbacks: {
        preparing(value) {
          simRunning=true; simAbort=false;
          const message=value.requestedPlies ? `CDB start · ${value.actualPlies/2}/${value.requestedPlies/2} moves` : 'Preparing simulation…';
          tournamentUI?.setStatus(message); updateSimStatus(message); refreshPlayUi();
        },
        prepared(opening) { const message=window.ChessCDBStart.status(opening); tournamentUI?.setStatus(message); updateSimStatus(message); },
        preparationEnd(_ok,reason) { simRunning=false; simAbort=false; refreshPlayUi(); tournamentUI?.setStatus(reason); updateSimStatus(reason); },
        started(run) {
          activityEpoch++; invalidateDCCAnalysis(); simSession = run; simRunning = true; simAbort = false; showEval = false;
          evalBarVisible = settings.showSimEval !== false;
          game.header('Event', run.eventName, 'White', SIM.label(run.white), 'Black', SIM.label(run.black), 'Date', run.startedAt.slice(0, 10).replace(/-/g, '.'), 'Result', '*');
          clearInterval(evalRetryTimer); evalRetryTimer = null;
          lastLoadedPGN = null; lastDecision = null; divergedIndex = -1;
          bookFlags = Array(game.history().length).fill(true); window._skipDivergedReset = false;
          updateBoard(true); refreshPlayUi();
          document.getElementById('gameTitle').textContent = `${run.eventName} · ${SIM.label(run.white)} vs ${SIM.label(run.black)}`;
          if(run.opening?.cdbStart)updateSimStatus(window.ChessCDBStart.status(run.opening));
        },
        thinking(run, policy, side) { setBoardThinking(true); updateSimStatus(`${side === 'w' ? 'White' : 'Black'} · ${SIM.label(policy)} · thinking…`); },
        decision(decision) {
          setBoardThinking(false); renderSimDecision(decision.pick, decision.fen);
          if (decision.analysis) {
            latestDCCResults = decision.analysis.candidates.map(c => c.data); latestDCCReceipt = decision.analysis.receipt;
            decorateDCCPresentation(decision.analysis);
            dccMoveAnnotations[decision.fen] = latestDCCResults.slice(); renderDCCView();
          }
          updateSimStatus(`${SIM.label(decision.pick.policy)} · ${decision.pick.provider}${decision.pick.fallback_reason ? ' fallback' : ''} · ${uciToSan(decision.fen, decision.pick.move)}`);
        },
        move(run) { simSession = run; lastAction = 'move'; window._skipDivergedReset = true; updateBoard(false); },
        shouldPause(decision, run) {
          const lab = window.ChessLabLayout?.getSettings() || {}, pick = decision.pick;
          const currentEval = (!pick.score_type || pick.score_type === 'cp') && Number.isFinite(pick.raw_best_score) ? (pick.side === 'w' ? pick.raw_best_score : -pick.raw_best_score) : null;
          const prior = run.previousEvalWhite; run.previousEvalWhite = currentEval;
          if (lab.pauseOnDisagreement && pick.changed) return 'Auto-pause: source and DCC disagree';
          if (lab.pauseOnMissing && pick.dcc_requested && pick.coverage !== 'complete') return 'Auto-pause: incomplete DCC coverage';
          if (lab.pauseOnSwing && Number.isFinite(prior) && Math.abs(currentEval - prior) >= (Number(lab.pauseSwingCp) || 50)) return 'Auto-pause: evaluation changed';
          return null;
        },
        paused: idle, idle, change: () => { refreshSimArchive().catch(error => updateSimStatus(error.message)); },
        error(error) { updateSimStatus(`Simulation paused: ${error.message}`); }
      } });
    tournamentUI = window.ChessTournamentUI.create({
      onStart: startTournament,
      getPreferences: () => ({cdbStartOn:settings.cdbStartOn,cdbStartMoves:settings.cdbStartMoves,cdbStartMode:settings.cdbStartMode}),
      onPreferences(value) { Object.assign(settings,value); if(!persistSettings())throw Error('Simulation preferences could not be saved.'); },
      onCancelStart: () => { if(tournamentRunner.isPreparing())return tournamentRunner.pause('CDB start cancelled'); },
      onPause: () => tournamentRunner.pause(),
      onResume: async id => { if (playState.active || replayRunning) throw new Error('Stop the current activity first.'); deepUI?.stop?.(); engineCards?.stopAll('simulation'); await tournamentRunner.resume(id); },
      onOpenGame: openArchivedGame, onExport: exportTournament,
      onImport: async data => {
        if (tournamentRunner.busy()) throw new Error('Pause the simulation before importing.');
        await simStore.importJSON(typeof data === 'string' ? data : JSON.stringify(data)); await refreshSimArchive();
      },
      onHuman(color) { openSimModal(color === 'black' ? 'simw' : 'simb'); },
      onLichess() { playState.launchMode = 'sim'; document.querySelector('input[name="simOpponent"][value="lichess"]').checked = true;
        document.getElementById('simModal').style.display = 'flex'; syncSimModalState(); }
    });
    window.addEventListener('chess-sim-open-game', event => openArchivedGame(event.detail.id).catch(error => updateSimStatus(error.message)));
    const useOpening = document.createElement('button'); useOpening.type = 'button'; useOpening.className = 'btn';
    useOpening.id = 'btnUseTournamentOpening'; useOpening.textContent = 'Use position in Sim / tournament'; useOpening.title = 'Use the displayed position as a paired opening';
    useOpening.onclick = () => { panel.classList.remove('open'); openTournamentUI('current'); }; document.getElementById('popularGamesPanel').appendChild(useOpening);
    window.addEventListener('pagehide', () => {
      try { tournamentRunner.checkpoint(); }
      catch (error) { updateSimStatus(`Checkpoint unavailable: ${error.message}`); }
      finally { tournamentRunner.pause('Browser closed; resume from saved game').catch(() => {}); }
    });
    simStore.ready().then(refreshSimArchive).catch(error => updateSimStatus(`Game archive unavailable: ${error.message}`));
  }

  // ─── Sim button handlers ───────────────────────────────────────────
  const btnSimMain = document.getElementById('btnSim');
  if (btnSimMain) btnSimMain.onclick = () => openSimModal('sim');
  const btnCoach = document.getElementById('btnCoach');
  if (btnCoach) {
    if (!ENABLE_COACH) btnCoach.style.display = 'none';
    btnCoach.onclick = () => setCoachPanelOpen(!settings.coachOpen);
  }
  // TopC: quick input for Top Candidates
  const btnTopC = document.getElementById('btnTopC');
  if (btnTopC) {
    btnTopC.textContent = 'TopC:' + settings.dccTopCandidates;
    btnTopC.onclick = () => {
      const val = prompt('Top Candidates (1-10):', settings.dccTopCandidates);
      if (val !== null) {
        const n = Math.max(1, Math.min(10, parseInt(val, 10) || 3));
        settings.dccTopCandidates = n;
        saveSettings();
        btnTopC.textContent = 'TopC:' + n;
        const sel = document.getElementById('settingDccTopCandidates');
        if (sel) sel.value = n;
      }
    };
  }
  // ────────────────────────────────────────────────────────────────────

  // ═══════════════════════════════════════════════════════════════════
  // DCC REPLAY — Analyze loaded game with DCC eval (v0.6.1)
  // ═══════════════════════════════════════════════════════════════════

  // Analyze a single position: return DCC data for all candidates + identify DCC #1
  function dccMemoKey(fen, moves, snapshot) {
    const identity=window.ChessEvidence?.candidateDigest(moves)||JSON.stringify(moves);
    return `${fen}|${JSON.stringify(DCC.config(snapshot))}|${identity}`;
  }
  async function analyzePosition(fen, suppliedMoves, options = {}) {
    const generation = analysisGeneration;
    const snapshot = { ...settings, ...(options.settings || {}) };
    const signature = JSON.stringify(DCC.config(snapshot));
    const stale = () => generation !== analysisGeneration || JSON.stringify(DCC.config({ ...settings, ...(options.settings || {}) })) !== signature;
    const collector = offlineEvidence ? null : window.ChessEvidence?.createCollector({ maxRecords: 1200 });
    const providers = evidenceProviders(collector);
    const rootMoves = suppliedMoves || (await providers.getMoves(fen)).moves;
    if (stale()) return null;
    if (suppliedMoves && collector) {
      for (const learn of [0, 1]) {
        const observed = sourceObservations.get(`queryall:${learn}:${fen}`);
        if (observed) collector.capture(observed);
      }
      collector.capture({ kind: 'moves', fen, source: settings.evalMode, request: { kind: 'moves', fen },
        response: { fen, moves: suppliedMoves }, startedAt: null, finishedAt: new Date().toISOString(), cacheHit: null,
        metadata: { engineVersion: null } });
    }
    // A refreshed candidate score or provider ordering must not reuse an old DCC decision.
    const key = dccMemoKey(fen, rootMoves, snapshot);
    const cached = analysisMemo.get(key);
    if (cached && Date.now() - cached.time < 120000) {
      cached.result.receipt.provider = 'CDB';
      lastAnalysisResult = cached.result;
      if (cached.evidence) labSnapshots.set(fen, cached.evidence);
      labListeners.forEach(listener => listener(getLabContext()));
      return cached.result;
    }
    const pendingKey = generation + '|' + key;
    if (analysisPending.has(pendingKey)) return analysisPending.get(pendingKey);
    const pending = DCC.analyze({ Chess, fen, settings: snapshot, moves: rootMoves,
      ...providers,
      cancelled: stale, progress: (done, total) => { if (!stale()) updateDCCProgress(done, total); }
    }).then(result => {
      if (stale()) return null;
      result.receipt.provider = 'CDB';
      lastAnalysisResult = result;
      if (collector) {
        const evidence = collector.snapshot(result, { settings: snapshot, sourceVersion: DCC.VERSION, label: 'Position analysis' });
        if (labSnapshots.size > 40) labSnapshots.delete(labSnapshots.keys().next().value);
        labSnapshots.set(fen, evidence);
      }
      labListeners.forEach(listener => listener(getLabContext()));
      if (result.receipt.status === 'complete') {
        if (analysisMemo.size > 100) analysisMemo.delete(analysisMemo.keys().next().value);
        analysisMemo.set(key, { time: Date.now(), result, evidence: labSnapshots.get(fen) || null });
      }
      return result;
    }).catch(err => {
      if (err.name !== 'AbortError') console.warn('DCC analysis unavailable:', err.message);
      return null;
    }).finally(() => analysisPending.delete(pendingKey));
    analysisPending.set(pendingKey, pending);
    return pending;
  }

  // Main replay function. Raw database evaluations and DCC preference scores
  // remain separate; matching DCC #1 is agreement, not engine accuracy.
  function stopReplay() {
    if (!replayRunning) return;
    replayAbort = true;
    invalidateDCCAnalysis();
    updateSimStatus('Stopping Replay…');
  }

  function replayAgreement(annotations, side) {
    const known = annotations.filter(a => a.side === side && a.isDCC1 !== null);
    const matched = known.filter(a => a.isDCC1).length;
    return { known: known.length, matched, pct: known.length ? Math.round(100 * matched / known.length) : null };
  }

  function renderReplayProgress(annotations, total, phase = 'Reviewing', headers = {}) {
    const panel = document.getElementById('simStatsPanel');
    if (!panel) return;
    const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const processed = annotations.length;
    const pct = total ? Math.round(100 * processed / total) : 0;
    const scored = annotations.filter(a => a.isDCC1 !== null).length;
    const row = side => {
      const stats = replayAgreement(annotations, side);
      const label = side === 'w' ? 'White' : 'Black';
      const player = headers[label] || label;
      const sampled = annotations.filter(a => a.side === side && Number.isFinite(a.stability));
      const stability = sampled.length ? (sampled.reduce((sum, a) => sum + a.stability, 0) / sampled.length).toFixed(2) : 'unknown';
      return `<div class="replay-side"><strong>${escape(player)} (${label})</strong><br>DCC #1 agreement: <strong>${stats.pct === null ? '—' : `${stats.pct}%`}</strong> (${stats.matched}/${stats.known} comparable plies)<br>Mean sampled stability: ${stability}</div>`;
    };
    panel.innerHTML = `<div class="sim-stats-header"><span class="sim-title">DCC Replay · ${escape(phase)}</span></div>
      <div class="replay-summary" style="padding:10px;line-height:1.7">
        <div>${processed}/${total} plies reviewed (${pct}%) · ${scored} with DCC comparison · ${processed - scored} unavailable</div>
        <progress value="${processed}" max="${Math.max(1, total)}" aria-label="Replay progress" style="width:100%"></progress>
        ${row('w')}${row('b')}
        <div class="replay-method-note">Agreement measures the sampled DCC preference, not engine accuracy. Raw centipawn evaluation and DCC rank score are separate values; missing samples remain unknown.</div>
      </div>`;
    panel.style.display = 'block';
  }

  async function replayGame(overrides = {}) {
    if (replayRunning) { stopReplay(); return; }
    if (playState.active || simRunning) { updateSimStatus('Stop the current game or simulation before Replay.'); return; }
    if (fullHistory.length === 0) { alert('Load a PGN game first.'); return; }
    workspace.stop();
    const epoch = ++activityEpoch;
    const snapshot = { ...settings, ...overrides };
    invalidateDCCAnalysis();
    const generation = analysisGeneration;
    replayRunning = true;
    replayAbort = false;
    playState.replaying = true;
    refreshPlayUi();
    const btn = document.getElementById('btnReplay');
    if (btn) {
      btn.textContent = 'Stop';
      btn.style.background = '#ff4c4c';
      btn.style.color = '#fff';
    }
    const moves = fullHistory.map(move => ({ ...move }));
    const headers = { ...game.header() };
    const annotations = [];
    const replaySettings = {
      depth: snapshot.dccDepth, candidates: snapshot.dccTopCandidates, floor: snapshot.dccEvalFloor
    };
    let state = 'stopped';
    let failure = '';
    let initialFen;
    try {
      while (game.history().length > 0) game.undo();
      initialFen = game.fen();
      board.position(initialFen);
      positionEval.render();
      document.querySelectorAll('.overlay,.next-dot').forEach(el => el.remove());
      renderReplayProgress(annotations, moves.length, 'Reviewing', headers);
      for (let i = 0; i < moves.length; i++) {
        if (replayAbort || analysisGeneration !== generation) break;
        const fen = game.fen();
        const side = game.turn();
        const mv = moves[i];
        const moveUci = normalizeUci(mv);
        document.querySelectorAll('.overlay,.next-dot').forEach(el => el.remove());
        updateSimStatus(`Replay ${i + 1}/${moves.length}: analyzing ${mv.san}…`);
        const analysis = await analyzePosition(fen, undefined, { settings: snapshot });
        // Stop/navigation/settings changes may happen while requests are pending.
        if (replayAbort || analysisGeneration !== generation || game.fen() !== fen || playState.active || simRunning) break;
        const ann = {
          ply: i + 1, side, san: mv.san, uci: moveUci, raw: null, dcc: null,
          stability: null, adsr: null, trend: '', momentum: null, tunnel: false,
          isDCC1: null, observedPlies: null, samplePlies: null, coverage: 'unknown'
        };
        if (analysis) {
          positionEval.update(fen, analysis.allMoves[0]?.score);
          latestDCCResults = analysis.candidates.map(candidate => candidate.data).filter(Boolean);
          latestDCCReceipt = analysis.receipt;
          decorateDCCPresentation(analysis);
          renderDCCView();
          if (snapshot.simSpeed > 0) {
            analysis.allMoves.slice(0, snapshot.topN || 5).forEach((m, idx) => annotateMove(m.move, m.score, idx === 0));
            for (const candidate of analysis.candidates) {
              if (candidate.data) updateDCCBadge(candidate.move, candidate.data, 'done');
            }
          }
          // Full UCI matching is required: queen and knight promotions differ.
          const played = analysis.candidates.find(c => c.move === moveUci);
          const rawMatch = analysis.allMoves.find(m => m.move === moveUci);
          ann.raw = played?.raw ?? rawMatch?.score ?? null;
          if (played) {
            ann.dcc = played.dcc;
            ann.stability = played.stability;
            ann.adsr = played.adsr;
            ann.trend = played.trend;
            ann.momentum = played.momentum;
            ann.tunnel = played.tunnel;
            ann.observedPlies = played.data?.observedPlies ?? null;
            ann.samplePlies = played.data?.targetPlies ?? null;
          }
          ann.coverage = analysis.receipt?.status || 'unknown';
          ann.isDCC1 = analysis.dcc1Move && ann.coverage === 'complete' ? analysis.dcc1Move === moveUci : null;
        }
        const playedMove = applyUciMove(game, moveUci);
        if (!playedMove) throw new Error(`PGN move ${i + 1} (${mv.san}) is illegal at the replay position.`);
        annotations.push(ann);
        board.position(game.fen());
        positionEval.render();
        renderHistory();
        renderReplayProgress(annotations, moves.length, 'Reviewing', headers);
        if (snapshot.simSpeed > 0) await sleep(Math.max(80, snapshot.simSpeed));
      }
      if (annotations.length === moves.length && !replayAbort && analysisGeneration === generation) {
        state = annotations.every(a => a.isDCC1 !== null) ? 'complete' : 'finished with gaps';
      }
    } catch (err) {
      state = 'failed';
      failure = describeErr(err);
      console.warn('Replay failed:', err);
    } finally {
      if (epoch !== activityEpoch) return;
      replayRunning = false;
      replayAbort = false;
      playState.replaying = false;
      invalidateDCCAnalysis();
      if (btn) {
        btn.textContent = 'DCC replay';
        btn.style.background = '#203030';
        btn.style.color = '#00e5ff';
      }
      refreshPlayUi();
      document.querySelectorAll('.overlay,.next-dot').forEach(el => el.remove());
      board.position(game.fen());
      renderHistory();
      renderReplayProgress(annotations, moves.length, state, headers);
      const white = replayAgreement(annotations, 'w');
      const black = replayAgreement(annotations, 'b');
      const annotatedPGN = generateAnnotatedPGN(headers, moves, annotations, white.pct, black.pct,
        { state, initialFen, settings: replaySettings });
      const panel = document.getElementById('simStatsPanel');
      if (panel) {
        const save = document.createElement('button');
        save.id = 'btnSaveAnnotatedPGN';
        save.textContent = state === 'complete' ? 'Save Annotated PGN' : 'Save Partial Review PGN';
        save.onclick = () => {
          const blob = new Blob([annotatedPGN], { type: 'application/x-chess-pgn' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = 'chessdcc_replay.pgn';
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        };
        panel.appendChild(save);
      }
      updateSimStatus(`Replay ${state}: ${annotations.length}/${moves.length} plies reviewed.${failure ? ` ${failure}` : ''}`);
    }
  }

  function generateAnnotatedPGN(headers, moves, annotations, wPct, bPct, meta = {}) {
    const escapeTag = value => String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ');
    const tags = { ...headers };
    // Replace old ambiguous accuracy tags when re-reviewing an earlier export.
    delete tags.DCC_WhiteAccuracy;
    delete tags.DCC_BlackAccuracy;
    if (meta.initialFen && meta.initialFen !== getStartFen()) {
      tags.SetUp = '1';
      tags.FEN = meta.initialFen;
    }
    const used = meta.settings || { depth: settings.dccDepth, candidates: settings.dccTopCandidates, floor: settings.dccEvalFloor };
    Object.assign(tags, {
      DCC_Version: 'new', DCC_Depth: used.depth, DCC_TopCandidates: used.candidates,
      DCC_EvalFloor: used.floor, DCC_Completion: meta.state || 'partial',
      DCC_ReviewedPlies: annotations.length, DCC_TotalPlies: moves.length,
      DCC_WhiteAgreement: wPct === null ? 'unknown' : `${wPct}%`,
      DCC_BlackAgreement: bPct === null ? 'unknown' : `${bPct}%`,
      DCC_RawPerspective: 'side to move before played move',
      DCC_ScoreMeaning: 'raw_cp is database evaluation; dcc_rank is a preference score, not an engine evaluation'
    });
    let pgn = Object.entries(tags).filter(([key]) => /^[A-Za-z0-9_]+$/.test(key))
      .map(([key, value]) => `[${key} "${escapeTag(value)}"]`).join('\n') + '\n\n';
    const start = (meta.initialFen || headers.FEN || getStartFen()).split(/\s+/);
    let side = start[1] === 'b' ? 'b' : 'w';
    let number = Number(start[5]) || 1;
    for (let i = 0; i < moves.length; i++) {
      if (side === 'w') pgn += `${number}. `;
      else if (i === 0) pgn += `${number}... `;
      pgn += `${moves[i].san} `;
      const ann = annotations[i];
      if (ann) {
        const parts = [`coverage=${ann.coverage || 'unknown'}`];
        if (Number.isFinite(ann.raw)) parts.push(`raw_cp=${ann.raw}`);
        if (Number.isFinite(ann.dcc)) parts.push(`dcc_rank=${ann.dcc}`);
        if (Number.isFinite(ann.stability)) parts.push(`stability=${ann.stability.toFixed(2)}`);
        if (ann.adsr) parts.push(`ADSR=${ann.adsr}`);
        if (ann.isDCC1 !== null) parts.push(`DCC#1=${ann.isDCC1 ? 'yes' : 'no'}`);
        if (Number.isFinite(ann.observedPlies)) parts.push(`observed_plies=${ann.observedPlies}`);
        if (Number.isFinite(ann.samplePlies)) parts.push(`sample_plies=${ann.samplePlies}`);
        pgn += `{DCC: ${parts.length ? parts.join(' ') : 'unavailable'}} `;
      } else if (i === annotations.length) pgn += '{DCC: remaining plies not reviewed} ';
      if (side === 'b') { pgn += '\n'; number++; }
      side = side === 'w' ? 'b' : 'w';
    }
    return pgn + (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(headers.Result || '') ? headers.Result : '*') + '\n';
  }

  const btnReplay = document.getElementById('btnReplay');
  const replayModal = document.getElementById('replayModal');
  if (btnReplay && replayModal) {
    btnReplay.onclick = () => {
      if (replayRunning) { stopReplay(); return; }
      if (playState.active || simRunning) { updateSimStatus('Stop the current game or simulation before Replay.'); return; }
      replayModal.style.display = 'flex';
    };
    document.getElementById('replayCancel').onclick = () => { replayModal.style.display = 'none'; };
    replayModal.onclick = event => { if (event.target === replayModal) replayModal.style.display = 'none'; };
    document.getElementById('replayStart').onclick = async () => {
      replayModal.style.display = 'none';
      if (playState.active || simRunning || replayRunning) return;
      const number = (id, fallback, min, max) => {
        const value = Number(document.getElementById(id)?.value);
        return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
      };
      const saved = {
        dccDepth: settings.dccDepth, dccTopCandidates: settings.dccTopCandidates,
        dccEvalFloor: settings.dccEvalFloor, simSpeed: settings.simSpeed
      };
      const overrides = {
        dccDepth: number('replayDepth', saved.dccDepth, 1, 10),
        dccTopCandidates: number('replayTopC', saved.dccTopCandidates, 1, 10),
        dccEvalFloor: number('replayFloor', saved.dccEvalFloor, 0, 1000),
        simSpeed: number('replaySpeed', saved.simSpeed, 0, 10000)
      };
      await replayGame(overrides);
    };
  }

  document.getElementById('settingDccClickAction').onchange = event => {
    settings.dccClickAction = event.target.value;
    settings.dccClickAction = dccClickAction();
    persistSettings();
    renderDCCView();
  };

  // ─── DCC View toggle button ────────────────────────────────────────
  const btnToggle = document.getElementById('btnViewToggle');
  if (btnToggle) {
    btnToggle.title = 'Show DCC analysis';
    btnToggle.setAttribute('aria-pressed', 'false');
    btnToggle.onclick = () => {
      dccViewActive = !dccViewActive;
      const movesEl = document.getElementById('moves');
      const dccPanel = document.getElementById('dccAnalysisPanel');
      if (dccViewActive) {
        movesEl.style.display = 'none';
        dccPanel.style.display = 'block';
        btnToggle.textContent = 'Moves';
        btnToggle.style.background = '#00e5ff';
        btnToggle.style.color = '#000';
        renderDCCView();
      } else {
        movesEl.style.display = '';
        dccPanel.style.display = 'none';
        btnToggle.textContent = 'DCC analysis';
        btnToggle.style.background = '#2a3540';
        btnToggle.style.color = '#fff';
      }
      btnToggle.title = dccViewActive ? 'Show moves' : 'Show DCC analysis';
      btnToggle.setAttribute('aria-pressed', String(dccViewActive));
      syncDCCBadgeControl();
    };
  }
  // ────────────────────────────────────────────────────────────────────

  
  // ─── Clickable title: reload or jump back to orange move (and clear highlight) ───
  const titleEl = document.getElementById('gameTitle');
  titleEl.style.cursor = 'pointer';
  titleEl.onclick = () => {
    if (playState.active || replayRunning) return;
    // If sim is running → stop it
    if (simRunning) {
      pauseSimulation();
      return;
    }

    // If we just returned from a sim → restore pre-sim position
    if (preSimFen) {
      game.load(preSimFen);
      board.position(game.fen());
      updateBoard(false);
      preSimFen = null;
      preSimMoveIndex = -1;
      return;
    }

    const branchPoint = divergedIndex;
    // nothing to do if no PGN loaded and no branch point
    if (branchPoint < 0 && !lastLoadedPGN) return;

    // clear the orange highlight
    divergedIndex = -1;

    if (lastLoadedPGN) {
      game.reset();
      bookFlags = extractBookFlags(lastLoadedPGN);
      game.load_pgn(makeLoadablePgn(lastLoadedPGN));
      window._skipDivergedReset = false;
      updateBoard(true);
      if (branchPoint >= 0) {
        jumpTo(branchPoint - 1);
      } else if (lastMoveIndex >= 0) {
        jumpTo(lastMoveIndex);
      }
    } else {
      // pure “scratch” game: just jump back to that move
      jumpTo(branchPoint);
    }
  };

  // ─── Optional #pgn=<utf8-base64url> handoff receiver (e.g. from 8zChess Lab) ───
  try {
    const rawHash = String(window.location.hash || '');
    const mHash = rawHash.match(/(?:^#|&)pgn=([A-Za-z0-9_-]+)/);
    if (mHash && mHash[1] && mHash[1].length <= 262144) {
      let b64 = mHash[1].replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const pgnText = new TextDecoder('utf-8', { fatal: false }).decode(bytes).trim();
      if (pgnText) {
        const hdr = (tag) => (pgnText.match(new RegExp(`\\[${tag} "([^"]+)"\\]`)) || [])[1] || '';
        const w = hdr('White'), b = hdr('Black'), op = hdr('Opening'), res = hdr('Result');
        const title = (w && b)
          ? `${w} vs ${b}${res && res !== '*' ? ` (${res})` : ''}`
          : (op || '8zChess Lab PGN');
        loadStudyPGNWithOutcome(pgnText, title, { archive: true })
          .then(() => {
            try {
              if (window.history?.replaceState) {
                window.history.replaceState(null, '', window.location.pathname + window.location.search);
              }
            } catch (_) {}
          })
          .catch((err) => console.warn('[ChessBest LAB] Failed to load #pgn hash:', err));
      }
    }
  } catch (err) {
    console.warn('[ChessBest LAB] Failed to import #pgn hash:', err);
  }

  // ─── Progressive OMEN Standalone Opener for /8zChess-lab/ links (falls back cleanly on non-OMEN) ───
  if (!window._omen8zChessLinkHooked) {
    window._omen8zChessLinkHooked = true;
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const a = e.target?.closest?.('a[href*="/8zChess"]');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (!/^\/8zChess(?:-lab)?\/?(?:#|$)/i.test(href)) return;
      e.preventDefault();
      const targetApp = /\/8zChess-lab/i.test(href) ? '8zchess-lab' : '8zchess';
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 450) : null;
      fetch('http://127.0.0.1:18845/open-app', {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ app: targetApp }),
        ...(ctrl ? { signal: ctrl.signal } : {}),
      })
        .then((res) => {
          if (timer) clearTimeout(timer);
          if (!res || !res.ok) window.location.assign(href);
        })
        .catch(() => {
          if (timer) clearTimeout(timer);
          window.location.assign(href);
        });
    });
  }

  // ────────────────────────────────────────────────────────────────────────

}

/* ------------------------------------------------------------------
   BOOTSTRAP
------------------------------------------------------------------*/
window.addEventListener('load', () => { initAll().catch(error => {
  if (window.ChessLabStorage) window.ChessLabStorage.showFailure();
  else {
    const notice = document.createElement('p'); notice.setAttribute('role', 'alert');
    notice.textContent = error.message; document.body.prepend(notice);
  }
}); });
