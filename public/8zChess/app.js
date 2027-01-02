/* 8zChess Standalone PWA — Main Application Controller
 * 1:1 parity with iOS 8zChess v1.3.2 + Max Power 8zVC (C110_CV) WASM-SIMD128 (Hash 64 MB).
 * Zero inline scripts/styles, zero external CDNs, works on both mdlxdcc.org and chessbest.org.
 * SPDX-License-Identifier: MIT
 */

import { detectInitialLanguage, t } from './i18n.js?v=20270102-v198';
import { createImageToFenController } from './image-to-fen-ui.js?v=20270102-v198';
import { getPieceSvg } from './pieces.js';
import { TOP_CHESSBEST_GAMES } from './top-games.js';
import {
  START_FEN,
  createChess,
  moveToUci,
  parseUci,
  squareIndex,
  formatScore,
  formatElapsed,
  whiteEvalRatio,
  staticEvalWhite,
  repetitionKey,
  findKingSquare,
  parsePositionOrPgn,
  uciToSan,
  smartQualityMask,
  formatPvAsSan,
} from './chess-logic.js';
import {
  Z8ChessEngineController,
  STRENGTH_CONFIG,
  checkNnueCached,
  clearNnueCache,
  defaultWasmThreads,
} from './engine-client.js?v=20261230-v195';
import {
  Sf19EngineController,
  formatSf19BackendLabel,
  SF19_LICENSE_LABEL,
} from './sf19-client.js?v=20261230-v195';
import {
  ChessEloTracker,
  ChessEloMath,
  createCurrentGameMetrics,
  styleDerived,
  playLearnExtraDerived,
} from './elo-tracker.js?v=20261230-v180';
import {
  DeepEvalCache,
  fenCacheKey,
  isUnlimitedManualTimeControl,
  resolveEngineTurnDisposition,
  resolvePlayLearnSubmissionMode,
} from './deep-eval-cache.js?v=20261229-v151';
import {
  TIME_CONTROLS,
  TIME_CONTROL_GROUPS,
  formatClockSeconds,
  applyMoveClockIncrement,
  formatPgnTimeControl,
  shouldRunClock,
  createWallClockTracker,
} from './time-controls.js?v=20270101-v196';
import {
  computeAdaptiveTimeBudget,
  buildUciClockParams,
} from './time-manager.js?v=20261230-v195';
import {
  buildAutosaveSnapshot,
  saveAutosaveSnapshot,
  loadAutosaveSnapshot,
  shouldRestoreAutosave,
  reconstructGameFromAutosave,
} from './autosave.js?v=20270102-v198';
import {
  ChessDbClient,
  cdbFenKey,
  pickChessDbMove,
} from './chessdb-client.js?v=20261229-v160';
import {
  TCEC_OPENINGS,
  pickRandomTcecOpening,
  pickTcecOpeningSequence,
} from './tcec-openings.js?v=20261230-v180';
import {
  TOURNAMENT_GAME_COUNTS,
  TOURNAMENT_MATCHUPS,
  isCdbTournamentMatchup,
  isSf19TournamentMatchup,
  createTournament,
  getGameSpecForIndex,
  createAdjudicationTracker,
  stepAdjudicationTracker,
  recordTournamentGame,
  classifyTerminationKey,
  computeTournamentStats,
  buildTournamentPgn,
  buildTournamentMarkdownReport,
  getTournamentExportBaseName,
  saveTournamentState,
  loadTournamentStateSync,
  loadTournamentStateWithIdb,
  clearTournamentState,
} from './tournament.js?v=20270101-v196';
import { buildChessBestTransferHref } from './pgn-transfer.js?v=20261230-v180';
import {
  EngineEloTracker,
  computeGameTelemetryFromMoves,
  buildLedgerEntryFromTournament,
  parseTournamentPgnForLedger,
  buildEngineEloMarkdown,
} from './engine-elo-tracker.js?v=20270101-v196';
import { renderEngineEloPanel } from './engine-elo-ui.js?v=20270101-v196';
import {
  DEFAULT_LAB_FEATURES,
  normalizeLabFeatures,
  computeXrayTensionMap,
  classifyRefutation,
  buildSocraticHint,
  evaluateIntuitionCompass,
  loadIntuitionStats,
  recordIntuitionResult,
  buildNullMoveFen,
  loadMistakeVault,
  saveMistakeVault,
  addMistakeEntry,
  setMistakeSolved,
  deleteMistakeEntry,
  computeSplitBrainDiff,
  mergeTournamentPgns,
  buildEvalGraphModel,
} from './lab-features.js?v=20270102-v198';

const PREFS_KEY = 'z8chess.web.prefs.v1';
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const HASH_CHOICES_WASM = [16, 32, 64, 128, 256];
const HASH_CHOICES_OMEN = [16, 32, 64, 128, 256, 512, 1024];

function buildThreadChoices(maxThreads) {
  const cap = Math.max(1, Math.min(64, Number(maxThreads) || 1));
  const milestones = [1, 2, 4, 6, 8, 12, 16, 20, 24, 32, 48, 64];
  const out = milestones.filter((n) => n <= cap);
  if (!out.includes(cap)) out.push(cap);
  return out;
}

const ANALYSIS_DURATIONS = [
  { id: 'sec30', seconds: 30, labelEn: '30s', labelSl: '30s' },
  { id: 'min1', seconds: 60, labelEn: '1m', labelSl: '1m' },
  { id: 'min5', seconds: 300, labelEn: '5m', labelSl: '5m' },
  { id: 'min15', seconds: 900, labelEn: '15m', labelSl: '15m' },
  { id: 'hour1', seconds: 3600, labelEn: '1h', labelSl: '1h' },
  { id: 'hour4', seconds: 14400, labelEn: '4h', labelSl: '4h' },
  { id: 'day1', seconds: 86400, labelEn: '1d', labelSl: '1 dan' },
];

const BOARD_THEMES = [
  { id: 'blue', nameKey: 'themeBlue', subKey: 'themeBlueSub', lCls: 'sw-blue-l', dCls: 'sw-blue-d' },
  { id: 'green', nameKey: 'themeGreen', subKey: 'themeGreenSub', lCls: 'sw-green-l', dCls: 'sw-green-d' },
  { id: 'wood', nameKey: 'themeWood', subKey: 'themeWoodSub', lCls: 'sw-wood-l', dCls: 'sw-wood-d' },
  { id: 'slate', nameKey: 'themeSlate', subKey: 'themeSlateSub', lCls: 'sw-slate-l', dCls: 'sw-slate-d' },
];

const STRENGTH_ORDER = ['casual', 'club', 'strong', 'max'];

function loadPrefs() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {};
  } catch (_) {}
  const chosenTheme = saved.themeUserChosen === true && BOARD_THEMES.some((b) => b.id === saved.boardTheme)
    ? saved.boardTheme
    : 'blue';
  return {
    lang: detectInitialLanguage(saved.lang),
    boardTheme: chosenTheme,
    themeUserChosen: saved.themeUserChosen === true,
    strength: STRENGTH_CONFIG[saved.strength] ? saved.strength : 'max',
    timeControl: TIME_CONTROLS[saved.timeControl] ? saved.timeControl : 'blitz5_0',
    evalFormat: saved.evalFormat === 'pawns' ? 'pawns' : 'centipawns',
    analysisDuration: ANALYSIS_DURATIONS.some((d) => d.id === saved.analysisDuration) ? saved.analysisDuration : 'min5',
    tournamentMode: saved.tournamentMode === true,
    engineSource: saved.engineSource === 'wasm' ? 'wasm' : 'auto',
    wasmThreads: Number.isInteger(saved.wasmThreads) && saved.wasmThreads >= 1 && saved.wasmThreads <= 32
      ? saved.wasmThreads
      : defaultWasmThreads(),
    wasmHashMB: HASH_CHOICES_WASM.includes(saved.wasmHashMB) ? saved.wasmHashMB : 64,
    omenThreads: Number.isInteger(saved.omenThreads) && saved.omenThreads >= 1 && saved.omenThreads <= 64
      ? saved.omenThreads
      : 8,
    omenHashMB: HASH_CHOICES_OMEN.includes(saved.omenHashMB) ? saved.omenHashMB : 256,
    cdbEvalsEnabled: saved.cdbEvalsEnabled === true,
    cdbMovePolicy: saved.cdbMovePolicy === 'variety' ? 'variety' : 'best',
    labFeatures: normalizeLabFeatures(saved.labFeatures),
  };
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch (_) {}
}

const byId = (id) => document.getElementById(id);

const prefs = loadPrefs();
const eloTracker = new ChessEloTracker();
const engineEloTracker = new EngineEloTracker();
const deepEvalCache = new DeepEvalCache();
const chessDb = new ChessDbClient();
document.body.dataset.boardTheme = prefs.boardTheme;

const state = {
  // Game position & timeline
  startFen: START_FEN,
  customStart: false,
  currentOpening: null, // { id, eco, name, fen } | null
  recentSingleOpeningIds: [],
  timelineFens: [START_FEN],
  moveHistory: [], // { from, to, promotion, san, uci, color, fullmove, fenAfter }
  viewingPly: 0,
  repetitionCounts: { [repetitionKey(START_FEN)]: 1 },
  status: { type: 'ongoing', winner: null },

  // Mode & clocks
  // playMode: 'playWhite' | 'playBlack' | 'twoPlayer' | 'engineVsEngine' | 'playLearnWhite' | 'playLearnBlack'
  //         | 'humanVsCdbWhite' | 'z8vcVsCdb' | 'cdbVsZ8vc'
  playMode: 'playWhite',
  boardFlipped: false,
  whiteTimeRemaining: TIME_CONTROLS[prefs.timeControl].initialSec,
  blackTimeRemaining: TIME_CONTROLS[prefs.timeControl].initialSec,
  whiteBonusAwarded: false,
  blackBonusAwarded: false,
  isSelfPlayPaused: false,

  // Board interaction
  selectedSquare: null,
  legalMovesForSelection: [],
  pendingPromotion: null, // { from, to, color }
  hideBoardOverlays: false,

  // Engine & inspector
  engineState: 'downloading', // 'downloading' | 'loading-cache' | 'ready' | 'error'
  engineCached: false,
  engineError: '',
  engineRuntime: null,
  downloadPct: 0,
  downloadLoadedMb: '0.0',
  downloadTotalMb: '52.4',
  activePanelTab: 'moves', // 'moves' | 'thinking' | 'stats'
  evalCpWhite: 0,
  sf19EvalCpWhite: null,
  inspectorDepth: 0,
  inspectorNodes: 0,
  inspectorNps: 0,
  inspectorLines: [],

  // Search flags
  isEngineThinking: false,
  activeTurnEngine: '8zvc', // '8zvc' | 'sf19'
  sf19State: 'idle', // 'idle' | 'downloading' | 'ready' | 'error'
  sf19Runtime: null,
  sf19DownloadPct: 0,
  sf19Error: '',
  engineTurnPaused: false,
  engineSearchBestSnapshot: null,
  pendingEngineMove: null, // { fen, bestUci, snapshot } — parked in Unlimited (∞) until BD clicks Play Now!
  isHintSearching: false,
  hintMove: null, // { from, to, uci }
  isAnalysisEnabled: false,
  isAnalyzing: false,
  analysisSnapshot: null,
  analysisSnapshotFen: null,
  analysisElapsedSec: 0,
  analysisStartTs: 0,

  // ChessDB (CDB) dual-eval overlay & opponent state (v1.6)
  isCdbTurnThinking: false,
  cdbTurnNotice: '',
  cdbHandedOver: false,
  cdbEvalState: { fenKey: '', status: 'idle', moves: [], top5: [] },

  // Play & Learn
  playLearnPicks: [], // [{ from, to, promotion, uci }]
  playLearnExcludedUcis: new Set(),
  playLearnAttempt: 1,
  playLearnBanner: '',
  playLearnBannerIsSuccess: false,
  playLearnLastSnapshot: null,
  isEvaluatingPlayLearn: false,
  isEvaluatingPlayLearnUnlimited: false,
  playLearnUnlimitedCtx: null, // { fen, picks, candUcis }
  playLearnUnlimitedSnapshot: null,
  playLearnEvalProgress: { done: 0, total: 3 },
  playLearnTotalMoves: 0,
  playLearnFirstTryHits: 0,

  // Paired Internal Tournament state (v1.9.5: right-panel Stats tab, board always visible!)
  tournament: null, // active, paused, or completed tournament object (z8chess_tournament_v1)
  tournamentGameIndex: -1,
  tournamentWaitingNext: false,
  inspectedTournamentGameIndex: -1,
  loadedGameMeta: null, // { result, termination, finalEvalCpWhite, round, whiteName, blackName, openingName, rawPgn, initialPlyCount }
  swUpdatePending: false,
  swUpdateDismissed: false,
  adjudicationTracker: createAdjudicationTracker(),

  // New Game modal draft
  draftNewTab: 'single', // 'single' | 'tournament'
  draftSide: 'white', // 'white' | 'black' | 'random' | 'twoPlayer' (Single Game = 100% human play)
  draftStartPos: 'standard', // 'standard' | 'tcec'
  draftPlayLearn: false,
  draftCdbPolicy: prefs.cdbMovePolicy,
  draftTimeControl: prefs.timeControl,
  draftStrength: prefs.strength,
  draftTournMatchup: 'z8vcVsCdb',
  draftTournGames: 10,
  draftTournAdjudicate: true,

  // Load modal tab
  loadTab: 'top20',
  topGamesQuery: '',

  // 3-Style ELO & Deviation Tracking (1:1 iOS ChessEloTracker v1.3.3)
  currentGameMetrics: createCurrentGameMetrics(),
  lastGameSummary: null,
  currentGameFinalized: false,
  pendingHumanEvalBeforeStm: null,
  pendingHumanMoveUci: null,
  pendingHumanMoveSan: null,
  pendingHumanFenBefore: null,
  pendingHumanExpectedBestUci: null,
  pendingHumanStyle: null,
  lastKnownBestMoveUci: null,

  // 8zChess Coaching & Analysis Features runtime state (v1.9.8)
  labEvalHistory: { 0: 0 },
  labEvalHistoryBySource: { '8zvc': {}, 'sf19': {} },
  labRefutationOffer: null,
  labRefutationPlayback: null,
  labSocraticState: null,
  labIntuitionState: { fenKey: '', result: null },
  labThreatState: { fenKey: '', searching: false, from: null, to: null, san: '', scoreCpWhite: null, notice: '' },
  labMergeToast: '',
  engineEloMatchupFilter: 'all',
};

let labRefuteTimer = null;

let clockInterval = null;
let clockTickCount = 0;
const wallClock = createWallClockTracker();
let lastUciClockParams = null;
let analysisTimerInterval = null;
let wakeLockSentinel = null;
let bannerHideTimer = null;
let selfPlayDelayTimer = null;
let tournamentNextTimer = null;
let tournamentStatsAutoHideMs = 60000;
let tournamentStatsAutoHideDeadline = 0;
let tournamentStatsAutoHideInterval = null;
let lastStatsOverlayRenderKey = '';
let searchRunId = 0;
let cdbEvalSeq = 0;
let cdbEvalAbort = null;

function persistAutosave() {
  try {
    const snap = buildAutosaveSnapshot({
      state,
      prefs,
      pgn: exportPgn(),
      playerColor: humanColorForMode(),
    });
    saveAutosaveSnapshot(snap);
  } catch (_) {}
}

// ── Screen Wake Lock API (keeps device awake during long MultiPV-5 analysis) ──
async function acquireWakeLock() {
  if (!navigator.wakeLock?.request) return;
  if (wakeLockSentinel && !wakeLockSentinel.released) return;
  try {
    wakeLockSentinel = await navigator.wakeLock.request('screen');
    wakeLockSentinel.addEventListener('release', () => {
      wakeLockSentinel = null;
      renderStatus();
    });
    renderStatus();
  } catch (_) {}
}

function isTournamentRunning() {
  return Boolean(state.tournament && state.tournament.status === 'running');
}

function activeTournamentSpec() {
  if (!state.tournament || state.tournamentGameIndex < 0) return null;
  return getGameSpecForIndex(state.tournament, state.tournamentGameIndex);
}

async function releaseWakeLock() {
  if (isTournamentRunning()) return; // Keep screen/system awake throughout overnight tournaments!
  if (!wakeLockSentinel) return;
  try {
    await wakeLockSentinel.release();
  } catch (_) {}
  wakeLockSentinel = null;
  renderStatus();
}

document.addEventListener('visibilitychange', () => {
  const res = syncLiveClock();
  renderClocks();
  if (document.visibilityState === 'hidden') {
    persistAutosave();
    if (state.tournament) saveTournamentState(state.tournament);
  } else if (document.visibilityState === 'visible') {
    if (!res.flaggedColor && !isGameOver()) {
      startClockIfNeeded();
    }
    if (state.isAnalyzing || state.isEngineThinking || isTournamentRunning()) {
      acquireWakeLock();
    }
  }
});
window.addEventListener('pagehide', () => {
  syncLiveClock();
  persistAutosave();
  if (state.tournament) saveTournamentState(state.tournament);
});
window.addEventListener('beforeunload', () => {
  syncLiveClock();
  persistAutosave();
  if (state.tournament) saveTournamentState(state.tournament);
});

// ── Mutual Link Resolution (ChessBest <-> 8zChess + 1-Click #pgn Handoff + OMEN Standalone Opener) ──
function resolveChessBestHref() {
  return '/chess/';
}

async function tryOpenStandaloneAppViaOmen(appKey, hashFragment = '') {
  if (typeof fetch !== 'function') return false;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 450);
  try {
    const body = { app: appKey };
    if (hashFragment && hashFragment.startsWith('#')) body.hash = hashFragment;
    const res = await fetch('http://127.0.0.1:18845/open-app', {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    return Boolean(res && res.ok);
  } catch (_) {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function handleChessBestStandaloneClick(e, el, includePgn = true) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  const href = includePgn ? getChessBestTransferUrl() : resolveChessBestHref();
  if (el) el.href = href;
  const hashIdx = href.indexOf('#');
  const hashFrag = hashIdx >= 0 ? href.slice(hashIdx) : '';
  const openedStandalone = await tryOpenStandaloneAppViaOmen('chessbest', hashFrag);
  if (!openedStandalone) {
    window.open(href, '_blank', 'noopener,noreferrer');
  }
}

function getChessBestTransferUrl() {
  const baseHref = resolveChessBestHref();
  let pgnText = '';
  if (
    state.loadedGameMeta?.rawPgn &&
    state.moveHistory.length === state.loadedGameMeta.initialPlyCount
  ) {
    pgnText = state.loadedGameMeta.rawPgn;
  } else if (state.moveHistory.length > 0 || state.customStart) {
    pgnText = exportPgn();
  }
  return buildChessBestTransferHref(baseHref, pgnText);
}

function refreshChessBestLinkHref(el) {
  if (!el) return;
  el.href = getChessBestTransferUrl();
  el.target = '_blank';
  el.rel = 'noopener noreferrer';
  el.title = tr('chessBestTransferTitle');
}

function syncMutualLinks() {
  const cbHref = resolveChessBestHref();
  const footerLink = byId('footerChessBestLink');
  const aboutLink = byId('aboutChessBestLink');
  const archCbLink = byId('archLinkChessBest');
  if (footerLink) refreshChessBestLinkHref(footerLink);
  if (aboutLink) refreshChessBestLinkHref(aboutLink);
  if (archCbLink) {
    archCbLink.href = cbHref;
    archCbLink.target = '_blank';
    archCbLink.rel = 'noopener noreferrer';
  }
}

// ── Helper Getters ──
function tr(key, vars) {
  return t(prefs.lang, key, vars);
}

function getBackendBadgeLabel(rt = state.engineRuntime || engine?.getRuntimeInfo?.()) {
  if (!rt) return tr('backendWasm1tLabel');
  if (rt.backend === 'omen-native') {
    return tr('backendOmenLabel', { threads: rt.threads });
  }
  if (rt.backend === 'wasm-mt') {
    return tr('backendWasmMtLabel', { threads: rt.threads });
  }
  return tr('backendWasm1tLabel');
}

function getStrengthLabel(id, full = false) {
  if (id === 'casual') return tr('strCasual');
  if (id === 'club') return tr('strClub');
  if (id === 'strong') return tr('strStrong');
  return full ? tr('strMaxFull') : tr('strMax');
}

function getAnalysisDurationPreset() {
  return ANALYSIS_DURATIONS.find((d) => d.id === prefs.analysisDuration) || ANALYSIS_DURATIONS[2];
}

function getDurationLabel(preset) {
  return prefs.lang === 'sl' ? preset.labelSl : preset.labelEn;
}

function getSf19Label(rt = state.sf19Runtime || sf19Engine?.getRuntimeInfo?.()) {
  return formatSf19BackendLabel(rt);
}

function getTournamentMatchupLabel(matchup) {
  if (matchup === 'engineVsEngine') return tr('tournMatch8zvc8zvc');
  if (matchup === 'z8vcVsSf19' || matchup === 'sf19VsZ8vc') return tr('tournMatch8zvcSf19');
  if (matchup === 'z8vcVsCdbSf19' || matchup === 'cdbSf19VsZ8vc') return tr('tournMatch8zvcCdbSf19');
  return tr('tournMatch8zvcCdb');
}

function getTournamentPlayerName(tourn, side, forPgn = false) {
  const strLabel = getStrengthLabel(prefs.strength);
  const z8Name = forPgn ? `8zChess 8zVC (${strLabel})` : `8zVC (${strLabel})`;
  if (!tourn) return z8Name;
  if (tourn.matchup === 'engineVsEngine') {
    const lbl = side === 'A' ? (tourn.playerALabel || '8zVC (A)') : (tourn.playerBLabel || '8zVC (B)');
    return `${lbl} (${strLabel})`;
  }
  if (side === 'A') return z8Name;
  if (tourn.matchup === 'z8vcVsSf19') {
    return tourn.opponentBackendLabel || getSf19Label();
  }
  if (tourn.matchup === 'z8vcVsCdbSf19') {
    return `CDB+SF19 (${tourn.opponentBackendLabel || getSf19Label()})`;
  }
  return `CDB+8zVC (${strLabel})`;
}

function isPlayLearnMode() {
  return state.playMode === 'playLearnWhite' || state.playMode === 'playLearnBlack';
}

function isCdbMatchMode(mode = state.playMode) {
  return (
    mode === 'humanVsCdbWhite' ||
    mode === 'z8vcVsCdb' ||
    mode === 'cdbVsZ8vc' ||
    mode === 'z8vcVsCdbSf19' ||
    mode === 'cdbSf19VsZ8vc'
  );
}

function isEngineVsEngine() {
  return (
    state.playMode === 'engineVsEngine' ||
    state.playMode === 'z8vcVsCdb' ||
    state.playMode === 'cdbVsZ8vc' ||
    state.playMode === 'z8vcVsSf19' ||
    state.playMode === 'sf19VsZ8vc' ||
    state.playMode === 'z8vcVsCdbSf19' ||
    state.playMode === 'cdbSf19VsZ8vc'
  );
}

function sideController(color, mode = state.playMode) {
  if (mode === 'twoPlayer') return 'human';
  if (mode === 'playWhite' || mode === 'playLearnWhite') return color === 'w' ? 'human' : '8zvc';
  if (mode === 'playBlack' || mode === 'playLearnBlack') return color === 'b' ? 'human' : '8zvc';
  if (mode === 'engineVsEngine') return '8zvc';
  if (mode === 'humanVsCdbWhite') return color === 'w' ? 'human' : 'cdb';
  if (mode === 'z8vcVsCdb') return color === 'w' ? '8zvc' : 'cdb';
  if (mode === 'cdbVsZ8vc') return color === 'w' ? 'cdb' : '8zvc';
  if (mode === 'z8vcVsSf19') return color === 'w' ? '8zvc' : 'sf19';
  if (mode === 'sf19VsZ8vc') return color === 'w' ? 'sf19' : '8zvc';
  if (mode === 'z8vcVsCdbSf19') return color === 'w' ? '8zvc' : 'cdb-sf19';
  if (mode === 'cdbSf19VsZ8vc') return color === 'w' ? 'cdb-sf19' : '8zvc';
  return 'human';
}

function humanColorForMode() {
  if (state.playMode === 'playWhite' || state.playMode === 'playLearnWhite' || state.playMode === 'humanVsCdbWhite') return 'w';
  if (state.playMode === 'playBlack' || state.playMode === 'playLearnBlack') return 'b';
  return null;
}

function activeEloStyle() {
  if (state.playMode === 'twoPlayer' || isEngineVsEngine() || state.playMode === 'humanVsCdbWhite') return null;
  if (isPlayLearnMode()) return 'playLearn';
  return prefs.tournamentMode ? 'tournament' : 'freePlay';
}

function resetCurrentGameEloScratch() {
  state.currentGameMetrics = createCurrentGameMetrics();
  state.lastGameSummary = null;
  state.currentGameFinalized = false;
  state.pendingHumanEvalBeforeStm = null;
  state.pendingHumanMoveUci = null;
  state.pendingHumanExpectedBestUci = null;
  state.pendingHumanStyle = null;
  state.lastKnownBestMoveUci = null;
}

function livePlayLearnBadgeText() {
  const pl = styleDerived(eloTracker.store.playLearn);
  const ex = playLearnExtraDerived(eloTracker.store.playLearnExtra);
  if (state.currentGameMetrics.evaluatedMoves > 0) {
    const avg = Math.round(state.currentGameMetrics.totalCpLoss / state.currentGameMetrics.evaluatedMoves);
    return `🎯 ELO ${pl.roundedElo} · ${tr('eloSoloLabel')} ${ex.roundedSoloElo} · Δ${avg}cp`;
  }
  if (eloTracker.store.playLearn.evaluatedMoves > 0) {
    return `🎯 ELO ${pl.roundedElo} · ${tr('eloSoloLabel')} ${ex.roundedSoloElo} · Δ${Math.round(pl.avgCpLoss)}cp`;
  }
  return `🎯 ELO ${pl.roundedElo} · ${tr('eloSoloLabel')} ${ex.roundedSoloElo}`;
}

async function toggleQuickPlayLearn() {
  await stopAllSearches();
  state.selectedSquare = null;
  state.legalMovesForSelection = [];
  clearPlayLearnRound(false);
  if (isPlayLearnMode()) {
    state.playMode = state.playMode === 'playLearnBlack' ? 'playBlack' : 'playWhite';
  } else if (state.playMode === 'playBlack') {
    state.playMode = 'playLearnBlack';
  } else {
    state.playMode = 'playLearnWhite';
    state.boardFlipped = false;
  }
  persistAutosave();
  renderAll();
  if (!isGameOver() && isViewingLive() && !isHumanTurn()) {
    scheduleAutoTurn(140);
  }
}

function isViewingLive() {
  return state.viewingPly === state.moveHistory.length;
}

function displayedFen() {
  if (state.labRefutationPlayback && state.labRefutationPlayback.steps?.length) {
    const idx = Math.max(0, Math.min(state.labRefutationPlayback.stepIdx, state.labRefutationPlayback.steps.length - 1));
    return state.labRefutationPlayback.steps[idx].fen;
  }
  const idx = Math.max(0, Math.min(state.viewingPly, state.timelineFens.length - 1));
  return state.timelineFens[idx];
}

function liveFen() {
  return state.timelineFens[state.timelineFens.length - 1];
}

function displayedLastMove() {
  if (state.viewingPly <= 0 || state.viewingPly > state.moveHistory.length) return null;
  return state.moveHistory[state.viewingPly - 1];
}

function isGameOver() {
  return state.status.type !== 'ongoing';
}

function isTournamentLocked() {
  return prefs.tournamentMode && !isGameOver();
}

function isUnlimitedTime() {
  return isUnlimitedManualTimeControl(TIME_CONTROLS[prefs.timeControl]);
}

function isHumanTurn() {
  if (state.isEngineThinking || state.isCdbTurnThinking || state.pendingEngineMove || state.isEvaluatingPlayLearn || state.isEvaluatingPlayLearnUnlimited) return false;
  if (!isViewingLive()) {
    if (isTournamentLocked()) return false;
    const g = createChess(displayedFen());
    return g.moves().length > 0;
  }
  if (isGameOver()) return false;
  const turn = createChess(liveFen()).turn();
  return sideController(turn) === 'human';
}

function isPlayLearnPickActive() {
  return isPlayLearnMode() && isViewingLive() && isHumanTurn() && !isGameOver();
}

function playLearnTargetCount() {
  if (!isPlayLearnPickActive()) return 3;
  const legal = createChess(displayedFen()).moves({ verbose: true });
  const untried = legal.filter((m) => !state.playLearnExcludedUcis.has(moveToUci(m)));
  return Math.max(1, Math.min(3, untried.length));
}

function canUndo() {
  if (isTournamentLocked()) return false;
  if (state.isEvaluatingPlayLearn || state.isEvaluatingPlayLearnUnlimited) return false;
  if (state.playLearnPicks.length > 0) return true;
  return state.moveHistory.length > 0 && !state.isEngineThinking && !state.isCdbTurnThinking;
}

function canHint() {
  if (isTournamentLocked()) return false;
  return !state.isEngineThinking && !state.isCdbTurnThinking && !state.pendingEngineMove && !state.isEvaluatingPlayLearn && !state.isEvaluatingPlayLearnUnlimited;
}

function wantsDualEngineEvals() {
  return (state.isAnalysisEnabled || prefs.cdbEvalsEnabled) && !isTournamentLocked() && !isTournamentRunning();
}

function getOnBoardBadges() {
  if (!wantsDualEngineEvals() || !state.analysisSnapshot || !state.analysisSnapshot.lines?.length) {
    return [];
  }
  const seenDest = new Set();
  const badges = [];
  for (const line of state.analysisSnapshot.lines) {
    if (line.rank !== 1 && !line.isQualityGood) continue;
    if (!seenDest.has(line.to)) {
      seenDest.add(line.to);
      badges.push(line);
    }
  }
  return badges;
}

function getCdbOnBoardBadges() {
  if (!prefs.cdbEvalsEnabled || isTournamentLocked() || isTournamentRunning() || state.hideBoardOverlays) {
    return [];
  }
  const curKey = cdbFenKey(displayedFen());
  if (state.cdbEvalState.status !== 'ok' || state.cdbEvalState.fenKey !== curKey) {
    return [];
  }
  const seenDest = new Set();
  const out = [];
  for (const m of state.cdbEvalState.top5 || []) {
    if (!seenDest.has(m.to)) {
      seenDest.add(m.to);
      out.push(m);
      if (out.length >= 5) break;
    }
  }
  return out;
}

function clearCdbEvalState() {
  cdbEvalSeq++;
  if (cdbEvalAbort) {
    try { cdbEvalAbort.abort(); } catch (_) {}
    cdbEvalAbort = null;
  }
  state.cdbEvalState = { fenKey: '', status: 'idle', moves: [], top5: [] };
}

async function refreshCdbEvalsForCurrentPosition() {
  if (!prefs.cdbEvalsEnabled || isTournamentLocked() || isTournamentRunning()) {
    clearCdbEvalState();
    return;
  }
  const fen = displayedFen();
  const key = cdbFenKey(fen);
  const legalCount = createChess(fen).moves().length;
  if (!legalCount) {
    state.cdbEvalState = { fenKey: key, status: 'out_of_book', moves: [], top5: [] };
    renderBoardOverlays();
    if (state.activePanelTab === 'thinking') renderInspector();
    return;
  }

  const cached = chessDb.getCached(fen);
  if (cached) {
    state.cdbEvalState = {
      fenKey: key,
      status: cached.status,
      moves: cached.moves,
      top5: cached.top5,
    };
    renderBoardOverlays();
    if (state.activePanelTab === 'thinking') renderInspector();
    return;
  }

  if (cdbEvalAbort) {
    try { cdbEvalAbort.abort(); } catch (_) {}
  }
  const ctrl = new AbortController();
  cdbEvalAbort = ctrl;
  const reqSeq = ++cdbEvalSeq;
  state.cdbEvalState = { fenKey: key, status: 'loading', moves: [], top5: [] };
  renderBoardOverlays();
  if (state.activePanelTab === 'thinking') renderInspector();

  try {
    const res = await chessDb.queryPosition(fen, { signal: ctrl.signal });
    if (reqSeq !== cdbEvalSeq || !prefs.cdbEvalsEnabled || isTournamentLocked() || isTournamentRunning()) return;
    if (cdbFenKey(displayedFen()) !== key) return;
    state.cdbEvalState = {
      fenKey: key,
      status: res.status,
      moves: res.moves,
      top5: res.top5,
    };
    renderBoardOverlays();
    if (state.activePanelTab === 'thinking') renderInspector();
  } catch (err) {
    if (err?.name === 'AbortError' || reqSeq !== cdbEvalSeq) return;
    if (cdbFenKey(displayedFen()) !== key) return;
    state.cdbEvalState = { fenKey: key, status: 'error', moves: [], top5: [] };
    renderBoardOverlays();
    if (state.activePanelTab === 'thinking') renderInspector();
  }
}

async function toggleCdbEvals() {
  if (isTournamentLocked() || isTournamentRunning()) return;
  prefs.cdbEvalsEnabled = !prefs.cdbEvalsEnabled;
  savePrefs(prefs);
  persistAutosave();
  if (prefs.cdbEvalsEnabled) {
    renderQuickModeBar();
    refreshCdbEvalsForCurrentPosition();

    // BD v1.6.1: When CDB evals are ON, ALWAYS also show live 8zVC Top-5 evals alongside CDB
    // (including live MultiPV-5 during 8zVC vs ChessDB / ChessDB vs 8zVC without pausing the match!)
    if (state.isEvaluatingPlayLearnUnlimited && state.playLearnUnlimitedCtx) {
      refreshPlayLearnUnlimitedLiveSnapshot(
        state.playLearnUnlimitedCtx.fen,
        state.playLearnUnlimitedCtx.candUcis
      );
      renderAll();
      return;
    }
    if (state.isEngineThinking) {
      // Restart active 8zVC turn cleanly with MultiPV=5 (warm TT!) so 8zVC + CDB badges appear side by side!
      scheduleEngineMove(0);
      return;
    }
    if (!isGameOver() && !state.isCdbTurnThinking && !(isEngineVsEngine() && !state.isSelfPlayPaused)) {
      if (!state.isAnalyzing) {
        triggerLiveAnalysis();
        return;
      }
    }
    renderAll();
  } else {
    clearCdbEvalState();
    if (!state.isAnalysisEnabled) {
      state.analysisSnapshot = null;
      state.analysisSnapshotFen = null;
      if (state.isEvaluatingPlayLearnUnlimited && state.playLearnUnlimitedCtx) {
        refreshPlayLearnUnlimitedLiveSnapshot(
          state.playLearnUnlimitedCtx.fen,
          state.playLearnUnlimitedCtx.candUcis
        );
      } else if (state.isAnalyzing) {
        await stopAnalysisOnly();
      }
    }
    renderAll();
  }
}

const sf19Engine = new Sf19EngineController({
  sourceMode: prefs.engineSource,
  wasmThreads: prefs.wasmThreads,
  wasmHashMB: prefs.wasmHashMB,
  omenThreads: prefs.omenThreads,
  omenHashMB: prefs.omenHashMB,
  onStatus(info) {
    state.sf19State = info.state || (info.ready ? 'ready' : 'idle');
    state.sf19Error = info.error || '';
    state.sf19Runtime = info.runtime || sf19Engine.getRuntimeInfo();
    if (state.tournament && isSf19TournamentMatchup(state.tournament.matchup) && state.sf19State === 'ready') {
      state.tournament.opponentBackendLabel = formatSf19BackendLabel(state.sf19Runtime);
    }
    renderClocks();
    renderStatus();
    renderTournamentBar();
    if (state.activePanelTab === 'stats') renderInspector();
  },
  onProgress(p) {
    const total = p.total || 99076105;
    const loaded = Math.min(total, p.loaded || 0);
    state.sf19State = 'downloading';
    state.sf19DownloadPct = Math.min(100, Math.round((loaded / total) * 100));
    renderStatus();
  },
});
state.sf19Runtime = sf19Engine.getRuntimeInfo();

// ── Engine Controller Setup (3-Tier: OMEN Native Turbo -> WASM-MT SAB -> WASM-1T) ──
const engine = new Z8ChessEngineController({
  sourceMode: prefs.engineSource,
  wasmThreads: prefs.wasmThreads,
  wasmHashMB: prefs.wasmHashMB,
  omenThreads: prefs.omenThreads,
  omenHashMB: prefs.omenHashMB,
  onStatus(info) {
    state.engineState = info.state;
    state.engineCached = !!info.cached;
    state.engineError = info.error || '';
    state.engineRuntime = info.runtime || engine.getRuntimeInfo();
    sf19Engine.syncOmenBridge(state.engineRuntime?.omenAvailable ? state.engineRuntime.omenHealth : null);
    state.sf19Runtime = sf19Engine.getRuntimeInfo();
    renderHeader();
    renderNnueBanner();
    renderClocks();
    renderInspector();
    renderSettingsModalContent();
    if (info.state === 'ready') {
      clearTimeout(bannerHideTimer);
      bannerHideTimer = setTimeout(() => {
        const banner = byId('nnueBanner');
        if (banner && state.engineState === 'ready') banner.hidden = true;
      }, 2800);
    }
  },
  onProgress(p) {
    const total = p.total || 55486737;
    const loaded = Math.min(total, p.loaded || 0);
    state.downloadPct = Math.min(100, Math.round((loaded / total) * 100));
    state.downloadLoadedMb = (loaded / 1048576).toFixed(1);
    state.downloadTotalMb = (total / 1048576).toFixed(1);
    renderHeader();
    renderNnueBanner();
  },
});
state.engineRuntime = engine.getRuntimeInfo();

// ── Search Lifecycle & Cancellation ──
function stopAnalysisTimer() {
  if (analysisTimerInterval) {
    clearInterval(analysisTimerInterval);
    analysisTimerInterval = null;
  }
}

function startAnalysisTimer(maxSeconds) {
  stopAnalysisTimer();
  state.analysisStartTs = Date.now();
  state.analysisElapsedSec = 0;
  analysisTimerInterval = setInterval(() => {
    if (!state.isAnalyzing) {
      stopAnalysisTimer();
      return;
    }
    const el = Math.floor((Date.now() - state.analysisStartTs) / 1000);
    state.analysisElapsedSec = Math.min(el, maxSeconds);
    renderStatus();
    if (state.activePanelTab === 'thinking') renderInspector();
  }, 1000);
}

async function stopAllSearches() {
  searchRunId++;
  clearTimeout(selfPlayDelayTimer);
  stopAnalysisTimer();
  state.isEngineThinking = false;
  state.isCdbTurnThinking = false;
  state.engineSearchBestSnapshot = null;
  state.pendingEngineMove = null;
  state.isHintSearching = false;
  state.isAnalyzing = false;
  state.isEvaluatingPlayLearn = false;
  state.isEvaluatingPlayLearnUnlimited = false;
  state.playLearnUnlimitedCtx = null;
  state.playLearnUnlimitedSnapshot = null;
  renderAll();
  await releaseWakeLock();
  await Promise.all([
    engine.stop().catch(() => {}),
    Promise.resolve(sf19Engine.stop()).catch(() => {}),
  ]);
  renderAll();
}

async function stopAnalysisOnly() {
  searchRunId++;
  stopAnalysisTimer();
  state.isAnalyzing = false;
  renderAll();
  if (!state.isEngineThinking && !state.isHintSearching) {
    await releaseWakeLock();
  }
  await engine.stop();
}

// ── Live MultiPV-5 Analysis ──
async function toggleAnalysis() {
  if (isTournamentRunning()) return;
  state.isAnalysisEnabled = !state.isAnalysisEnabled;
  persistAutosave();
  if (state.isAnalysisEnabled) {
    state.hintMove = null;
    if (isEngineVsEngine() && !state.isSelfPlayPaused) {
      syncLiveClock({ forceFreezeAfterSettle: true });
      state.isSelfPlayPaused = true;
      await stopAllSearches();
      state.isAnalysisEnabled = true;
    }
    if (state.isEvaluatingPlayLearnUnlimited && state.playLearnUnlimitedCtx) {
      // 0 ms instant badges & Misli PV lines without interrupting live ∞ Play & Learn deepening!
      refreshPlayLearnUnlimitedLiveSnapshot(
        state.playLearnUnlimitedCtx.fen,
        state.playLearnUnlimitedCtx.candUcis
      );
      renderAll();
      return;
    }
    if (state.isEngineThinking) {
      if (!isTournamentLocked() && isUnlimitedTime()) {
        // Restart ∞ engine turn seamlessly with MultiPV=5 (TT stays warm on WASM-MT & OMEN Native!)
        scheduleEngineMove(0);
        return;
      }
      if (state.engineSearchBestSnapshot) {
        state.analysisSnapshot = state.engineSearchBestSnapshot;
        state.analysisSnapshotFen = liveFen();
        state.inspectorLines = state.engineSearchBestSnapshot.lines;
      }
      renderAll();
      return;
    }
    renderAll();
    triggerLiveAnalysis();
  } else {
    if (!wantsDualEngineEvals()) {
      state.analysisSnapshot = null;
      state.analysisSnapshotFen = null;
    }
    if (state.isEvaluatingPlayLearnUnlimited && state.playLearnUnlimitedCtx) {
      refreshPlayLearnUnlimitedLiveSnapshot(
        state.playLearnUnlimitedCtx.fen,
        state.playLearnUnlimitedCtx.candUcis
      );
      renderAll();
      return;
    }
    if (state.isEngineThinking || wantsDualEngineEvals()) {
      renderAll();
      return;
    }
    renderAll();
    await stopAnalysisOnly();
    renderAll();
  }
}

async function triggerLiveAnalysis() {
  if (!wantsDualEngineEvals()) return;
  if (state.isEngineThinking || state.isCdbTurnThinking || state.pendingEngineMove || state.isEvaluatingPlayLearn || state.isEvaluatingPlayLearnUnlimited) return;

  const fen = displayedFen();
  const legal = createChess(fen).moves();
  if (!legal.length) {
    state.analysisSnapshot = null;
    state.analysisSnapshotFen = null;
    await stopAnalysisOnly();
    renderAll();
    return;
  }

  const runId = ++searchRunId;
  stopAnalysisTimer();
  state.isHintSearching = false;
  state.hintMove = null;
  state.isAnalyzing = true;

  const dur = getAnalysisDurationPreset();
  const targetMs = dur.seconds * 1000;
  const historyUci = state.customStart
    ? []
    : state.moveHistory.slice(0, state.viewingPly).map((m) => m.uci);

  startAnalysisTimer(dur.seconds);
  acquireWakeLock();
  renderAll();

  try {
    const res = await engine.search({
      fen,
      historyUci,
      customStart: state.customStart,
      multiPv: 5,
      movetime: targetMs,
      onSnapshot(snap) {
        if (runId !== searchRunId || !wantsDualEngineEvals()) return;
        applyMultiPvSnapshot(snap, fen);
      },
    });
    if (runId !== searchRunId) return;
    stopAnalysisTimer();
    state.isAnalyzing = false;
    await releaseWakeLock();
    if (!res.aborted && res.snapshot && wantsDualEngineEvals()) {
      applyMultiPvSnapshot(res.snapshot, fen);
    }
    renderAll();
  } catch (_) {
    if (runId !== searchRunId) return;
    stopAnalysisTimer();
    state.isAnalyzing = false;
    await releaseWakeLock();
    renderAll();
  }
}

function stopRefutationPlayback({ rerender = false } = {}) {
  if (labRefuteTimer) {
    clearInterval(labRefuteTimer);
    labRefuteTimer = null;
  }
  if (state.labRefutationPlayback) {
    state.labRefutationPlayback = null;
    if (rerender) renderAll();
  }
}

function clearLabPositionOverlays({ clearRefutationOffer = false } = {}) {
  stopRefutationPlayback();
  if (clearRefutationOffer) state.labRefutationOffer = null;
  state.labSocraticState = null;
  state.labThreatState = { fenKey: '', searching: false, from: null, to: null, san: '', scoreCpWhite: null, notice: '' };
  const curFk = fenCacheKey(displayedFen());
  if (state.labIntuitionState.fenKey !== curFk) {
    state.labIntuitionState = { fenKey: '', result: null };
  }
}

function createEmptyEvalHistoryBySource() {
  return { '8zvc': {}, 'sf19': {} };
}

function resetLabEvalState(initialFen = START_FEN) {
  const startCp = initialFen === START_FEN ? 0 : Math.round(Number(staticEvalWhite(initialFen)) || 0);
  state.labEvalHistory = { 0: startCp };
  state.labEvalHistoryBySource = createEmptyEvalHistoryBySource();
}

function pruneLabEvalHistoryAfterPly(maxPly) {
  const limit = Math.max(0, Math.floor(Number(maxPly) || 0));
  for (const key of Object.keys(state.labEvalHistory || {})) {
    if (Number(key) > limit) delete state.labEvalHistory[key];
  }
  for (const src of ['8zvc', 'sf19']) {
    const bucket = state.labEvalHistoryBySource?.[src];
    if (!bucket) continue;
    for (const key of Object.keys(bucket)) {
      if (Number(key) > limit) delete bucket[key];
    }
  }
}

function recordLabEvalForPly(ply, scoreCpWhite, source = null) {
  const p = Number(ply);
  const cp = Number(scoreCpWhite);
  if (!Number.isInteger(p) || p < 0 || !Number.isFinite(cp)) return;
  const rounded = Math.round(cp);
  state.labEvalHistory[p] = rounded;
  if (!state.labEvalHistoryBySource) {
    state.labEvalHistoryBySource = createEmptyEvalHistoryBySource();
  }
  if (source === '8zvc' || source === 'sf19') {
    state.labEvalHistoryBySource[source][p] = rounded;
  }
}

function recordMultiPvEvalForPly(targetPly, scoreCpWhite) {
  const bySource = state.labEvalHistoryBySource;
  if (bySource?.sf19?.[targetPly] != null) return;
  const hasSf19Any = Object.keys(bySource?.sf19 || {}).length > 0;
  const has8zvcMove = state.moveHistory.some((m) => m?.source === '8zvc');
  const resolvedSource = hasSf19Any && !has8zvcMove ? null : '8zvc';
  recordLabEvalForPly(targetPly, scoreCpWhite, resolvedSource);
  const entry = targetPly > 0 ? state.moveHistory[targetPly - 1] : null;
  if (entry && Number.isFinite(Number(scoreCpWhite))) {
    entry.evalCpWhite = Math.round(Number(scoreCpWhite));
  }
}

function applyMultiPvSnapshot(snap, fen = displayedFen()) {
  deepEvalCache.recordSnapshot(fen, snap, { isGlobalSearch: true });
  state.analysisSnapshot = snap;
  state.analysisSnapshotFen = fen;
  state.inspectorDepth = snap.depth;
  state.inspectorNodes = snap.nodes;
  state.inspectorNps = snap.nps;
  state.inspectorLines = snap.lines;
  if (snap.lines[0]) {
    state.evalCpWhite = snap.lines[0].scoreCpWhite;
    if (fenCacheKey(fen) === fenCacheKey(displayedFen())) {
      recordMultiPvEvalForPly(state.viewingPly, snap.lines[0].scoreCpWhite);
    }
    if (isViewingLive() && isHumanTurn()) {
      state.lastKnownBestMoveUci = snap.lines[0].uciMove;
    }
  }
  renderHeader();
  renderEvalBar();
  renderBoardOverlays();
  renderStatus();
  if (state.activePanelTab === 'thinking') renderInspector();
}

// ── Hint Toggle (ON / OFF) + Socratic Coach 3-Step Progressive Mode ──
async function requestOrStopHint() {
  if (state.isHintSearching) {
    searchRunId++;
    state.isHintSearching = false;
    state.hintMove = null;
    renderAll();
    await engine.stop();
    await releaseWakeLock();
    renderAll();
    return;
  }

  // Socratic Coach 3-step progressive hints (when enabled & not in tournament lock)
  if (prefs.labFeatures?.socraticCoach && !isTournamentLocked()) {
    if (!canHint()) return;
    const fen = displayedFen();
    if (!createChess(fen).moves().length) return;
    const fk = fenCacheKey(fen);

    if (state.labSocraticState && state.labSocraticState.fenKey === fk) {
      if (state.labSocraticState.step < 3) {
        const nextStep = state.labSocraticState.step + 1;
        state.labSocraticState.step = nextStep;
        state.labSocraticState.hint = buildSocraticHint({
          fen,
          topLines: state.labSocraticState.topLines,
          step: nextStep,
          lang: prefs.lang,
          createChess,
        });
        renderAll();
      } else {
        state.labSocraticState = null;
        renderAll();
      }
      return;
    }

    if (activeEloStyle() === 'freePlay' && isViewingLive()) {
      state.currentGameMetrics.hintsUsed += 1;
    }

    // Reuse active MultiPV analysis lines immediately (0 ms) if already available for this FEN
    if (
      state.analysisSnapshot &&
      state.analysisSnapshotFen &&
      fenCacheKey(state.analysisSnapshotFen) === fk &&
      state.analysisSnapshot.lines?.length >= 1
    ) {
      const topLines = state.analysisSnapshot.lines.slice(0, 3);
      state.labSocraticState = {
        fenKey: fk,
        step: 1,
        topLines,
        hint: buildSocraticHint({ fen, topLines, step: 1, lang: prefs.lang, createChess }),
      };
      if (state.activePanelTab === 'stats') state.activePanelTab = 'moves';
      renderAll();
      return;
    }

    if (state.isAnalyzing) {
      stopAnalysisTimer();
      state.isAnalyzing = false;
    }
    const runId = ++searchRunId;
    state.isHintSearching = true;
    state.hintMove = null;
    renderAll();

    const historyUci = state.customStart
      ? []
      : state.moveHistory.slice(0, state.viewingPly).map((m) => m.uci);
    try {
      const res = await engine.search({
        fen,
        historyUci,
        customStart: state.customStart,
        multiPv: 3,
        movetime: 900,
      });
      if (runId !== searchRunId) return;
      state.isHintSearching = false;
      const lines = res?.snapshot?.lines || [];
      if (!res?.aborted && lines.length) {
        deepEvalCache.recordSnapshot(fen, res.snapshot, { isGlobalSearch: true });
        state.evalCpWhite = lines[0].scoreCpWhite;
        state.inspectorDepth = res.snapshot.depth;
        state.inspectorNodes = res.snapshot.nodes;
        state.inspectorNps = res.snapshot.nps;
        state.inspectorLines = lines;
        state.labSocraticState = {
          fenKey: fk,
          step: 1,
          topLines: lines.slice(0, 3),
          hint: buildSocraticHint({ fen, topLines: lines.slice(0, 3), step: 1, lang: prefs.lang, createChess }),
        };
        if (state.activePanelTab === 'stats') state.activePanelTab = 'moves';
      }
      renderAll();
    } catch (_) {
      if (runId !== searchRunId) return;
      state.isHintSearching = false;
      renderAll();
    }
    return;
  }

  if (state.hintMove) {
    state.hintMove = null;
    renderAll();
    return;
  }
  if (!canHint()) return;

  const fen = displayedFen();
  if (!createChess(fen).moves().length) return;

  if (activeEloStyle() === 'freePlay' && isViewingLive()) {
    state.currentGameMetrics.hintsUsed += 1;
  }

  const wasAnalysisOn = state.isAnalysisEnabled;
  if (state.isAnalyzing) {
    stopAnalysisTimer();
    state.isAnalyzing = false;
  }

  const runId = ++searchRunId;
  state.isHintSearching = true;
  state.hintMove = null;
  renderAll();

  const historyUci = state.customStart
    ? []
    : state.moveHistory.slice(0, state.viewingPly).map((m) => m.uci);

  try {
    const res = await engine.search({
      fen,
      historyUci,
      customStart: state.customStart,
      multiPv: 1,
      movetime: 1500,
      onSnapshot(snap) {
        if (runId !== searchRunId) return;
        deepEvalCache.recordSnapshot(fen, snap, { isGlobalSearch: true });
        state.inspectorDepth = snap.depth;
        state.inspectorNodes = snap.nodes;
        state.inspectorNps = snap.nps;
        state.inspectorLines = snap.lines;
        const top = snap.lines[0];
        if (top) {
          state.evalCpWhite = top.scoreCpWhite;
          state.hintMove = { from: top.from, to: top.to, uci: top.uciMove };
          renderHeader();
          renderEvalBar();
          renderBoard();
          renderBoardOverlays();
          if (state.activePanelTab === 'thinking') renderInspector();
        }
      },
    });
    if (runId !== searchRunId) return;
    state.isHintSearching = false;
    if (!res.aborted && res.snapshot?.lines?.[0]) {
      deepEvalCache.recordSnapshot(fen, res.snapshot, { isGlobalSearch: true });
      const top = res.snapshot.lines[0];
      state.inspectorDepth = res.snapshot.depth;
      state.inspectorNodes = res.snapshot.nodes;
      state.inspectorNps = res.snapshot.nps;
      state.inspectorLines = res.snapshot.lines;
      state.evalCpWhite = top.scoreCpWhite;
      state.hintMove = { from: top.from, to: top.to, uci: top.uciMove };
      if (isViewingLive() && isHumanTurn()) {
        state.lastKnownBestMoveUci = top.uciMove;
      }
    }
    renderAll();
    if (wasAnalysisOn && state.isAnalysisEnabled && !state.hintMove) {
      triggerLiveAnalysis();
    }
  } catch (_) {
    if (runId !== searchRunId) return;
    state.isHintSearching = false;
    renderAll();
  }
}

// ── Engine Move Execution ──
function pickInstantFallbackMove(fen) {
  const g = createChess(fen);
  const legal = g.moves({ verbose: true });
  if (!legal.length) return null;
  const side = g.turn();
  const sign = side === 'w' ? 1 : -1;
  let best = legal[0];
  let bestScore = -Infinity;
  for (const m of legal) {
    g.move(m);
    let sc;
    if (g.in_checkmate()) sc = 90000;
    else if (g.in_draw() || g.in_stalemate()) sc = 0;
    else sc = staticEvalWhite(g.fen()) * sign;
    g.undo();
    if (sc > bestScore) {
      bestScore = sc;
      best = m;
    }
  }
  return best;
}

function applyEngineResultAndCommit({ fen, bestUci, snapshot, engineKey = '8zvc' }) {
  if (snapshot) {
    state.inspectorDepth = snapshot.depth;
    state.inspectorNodes = snapshot.nodes;
    state.inspectorNps = snapshot.nps;
    state.inspectorLines = snapshot.lines;
    if (snapshot.lines[0]) {
      if (engineKey === 'sf19') {
        state.sf19EvalCpWhite = snapshot.lines[0].scoreCpWhite;
      } else {
        state.evalCpWhite = snapshot.lines[0].scoreCpWhite;
      }
    }
  }

  // Score the preceding human move (0 ms extra search overhead!) for Tournament / Free Play
  const humanColor = humanColorForMode();
  if (
    state.pendingHumanStyle &&
    state.pendingHumanEvalBeforeStm != null &&
    humanColor &&
    snapshot?.lines?.[0]
  ) {
    const sign = humanColor === 'w' ? 1 : -1;
    const afterStm = snapshot.lines[0].scoreCpWhite * sign;
    const cpLoss = ChessEloMath.clampedCpLoss(state.pendingHumanEvalBeforeStm, afterStm);
    const isExactTop1 = state.pendingHumanExpectedBestUci
      ? (state.pendingHumanMoveUci === state.pendingHumanExpectedBestUci || cpLoss === 0)
      : (cpLoss === 0);
    eloTracker.recordStandardMove({
      style: state.pendingHumanStyle,
      beforeStm: state.pendingHumanEvalBeforeStm,
      afterStm,
      exactTop1: isExactTop1,
      gameMetrics: state.currentGameMetrics,
    });

    // RHPi Lab: Capture "Why NOT this move?" refutation (>= 80 cp) & Mistake Vault (>= 120 cp)
    if (state.pendingHumanFenBefore && state.pendingHumanMoveUci && cpLoss >= 80) {
      const refPv = Array.isArray(snapshot.lines[0].pvUci) && snapshot.lines[0].pvUci.length
        ? snapshot.lines[0].pvUci.slice(0, 4)
        : [snapshot.lines[0].uciMove].filter(Boolean);
      const refAnalysis = classifyRefutation({
        fenBefore: state.pendingHumanFenBefore,
        badMoveUci: state.pendingHumanMoveUci,
        refutationPvUcis: refPv,
        evalLossCp: cpLoss,
        finalScoreWhite: snapshot.lines[0].scoreCpWhite,
        lang: prefs.lang,
        createChess,
      });
      if (prefs.labFeatures?.refuteExplain && refAnalysis) {
        state.labRefutationOffer = {
          fenBefore: state.pendingHumanFenBefore,
          badMoveUci: state.pendingHumanMoveUci,
          badMoveSan: state.pendingHumanMoveSan || state.pendingHumanMoveUci,
          evalLossCp: cpLoss,
          pvUcis: refPv,
          finalScoreWhite: snapshot.lines[0].scoreCpWhite,
          analysis: refAnalysis,
        };
      }
      if (prefs.labFeatures?.mistakeVault && cpLoss >= 120) {
        const bestUci = state.pendingHumanExpectedBestUci || '';
        addMistakeEntry({
          fen: state.pendingHumanFenBefore,
          playedUci: state.pendingHumanMoveUci,
          playedSan: state.pendingHumanMoveSan || state.pendingHumanMoveUci,
          bestUci,
          bestSan: bestUci ? uciToSan(state.pendingHumanFenBefore, bestUci) : '',
          evalLossCp: cpLoss,
          reason: refAnalysis?.title || '',
        });
      }
    }

    state.pendingHumanEvalBeforeStm = null;
    state.pendingHumanMoveUci = null;
    state.pendingHumanMoveSan = null;
    state.pendingHumanFenBefore = null;
    state.pendingHumanExpectedBestUci = null;
    state.pendingHumanStyle = null;
  }

  const ponderUci = snapshot?.lines?.[0]?.pvUci?.[1] || null;
  const g = createChess(fen);
  let mv = null;
  const candidateUci = bestUci || snapshot?.lines?.[0]?.uciMove || null;
  if (candidateUci) {
    const p = parseUci(candidateUci);
    if (p) mv = g.move({ from: p.from, to: p.to, promotion: p.promotion });
  }
  if (!mv) {
    const fb = pickInstantFallbackMove(fen);
    if (fb) mv = g.move({ from: fb.from, to: fb.to, promotion: fb.promotion });
  }
  if (mv) {
    const evalScoreWhite = snapshot?.lines?.[0]?.scoreCpWhite ?? null;
    const moveSource = engineKey === 'sf19' ? 'sf19' : '8zvc';
    commitMove(
      { from: mv.from, to: mv.to, promotion: mv.promotion },
      evalScoreWhite != null
        ? {
            evaluatedScoreWhite: evalScoreWhite,
            depth: snapshot?.depth || null,
            nps: snapshot?.nps || null,
            source: moveSource,
          }
        : { source: moveSource }
    );
    state.lastKnownBestMoveUci = ponderUci;
  } else {
    renderAll();
  }
}

async function playNow() {
  if (isGameOver()) return;

  // Case 1: Unlimited (∞) Play & Learn manual confirmation -> finalize & play deepest winning pick!
  if (state.isEvaluatingPlayLearnUnlimited && state.playLearnUnlimitedCtx) {
    confirmPlayLearnUnlimited();
    return;
  }

  // Case 2: Unlimited (∞) Engine Turn already finished & parked in pendingEngineMove -> commit now!
  if (state.pendingEngineMove) {
    const pending = state.pendingEngineMove;
    state.pendingEngineMove = null;
    state.isEngineThinking = false;
    state.engineTurnPaused = false;
    state.engineSearchBestSnapshot = null;
    applyEngineResultAndCommit(pending);
    return;
  }

  // Case 3: Engine actively thinking -> interrupt & immediately commit best-so-far move!
  if (!state.isEngineThinking) return;
  const fen = liveFen();
  const snap = state.engineSearchBestSnapshot;
  const bestUci = snap?.lines?.[0]?.uciMove || null;

  // Cancel active search cleanly & play best-so-far move IMMEDIATELY (0 ms UI latency!)
  searchRunId++;
  clearTimeout(selfPlayDelayTimer);
  state.isEngineThinking = false;
  state.engineTurnPaused = false;
  state.engineSearchBestSnapshot = null;
  state.pendingEngineMove = null;

  // Terminate synchronous WASM search immediately; engine.stop() increments opSeq synchronously
  // before commitMove() schedules any next move, so subsequent searches cleanly await worker respawn.
  engine.stop().catch(() => {});
  Promise.resolve(sf19Engine.stop()).catch(() => {});
  releaseWakeLock().catch(() => {});

  applyEngineResultAndCommit({ fen, bestUci, snapshot: snap, engineKey: state.activeTurnEngine || '8zvc' });
}

async function stopEngineThinking() {
  if (state.isEvaluatingPlayLearnUnlimited) {
    await cancelPlayLearnUnlimited();
    return;
  }
  if (!state.isEngineThinking) return;
  const fen = liveFen();
  const snap = state.engineSearchBestSnapshot;
  if (isUnlimitedTime() && snap?.lines?.[0]) {
    // In ∞ mode, preserve best-so-far move in pendingEngineMove so BD can still click Play Now or Resume!
    searchRunId++;
    clearTimeout(selfPlayDelayTimer);
    state.isEngineThinking = false;
    state.engineSearchBestSnapshot = null;
    syncLiveClock({ forceFreezeAfterSettle: true });
    state.engineTurnPaused = !isEngineVsEngine();
    if (isEngineVsEngine()) state.isSelfPlayPaused = true;
    state.pendingEngineMove = { fen, bestUci: snap.lines[0].uciMove, snapshot: snap, engineKey: state.activeTurnEngine || '8zvc' };
    renderAll();
    await releaseWakeLock();
    await Promise.all([
      engine.stop().catch(() => {}),
      Promise.resolve(sf19Engine.stop()).catch(() => {}),
    ]);
    renderAll();
    return;
  }
  syncLiveClock({ forceFreezeAfterSettle: true });
  if (isEngineVsEngine()) {
    state.isSelfPlayPaused = true;
    if (isTournamentRunning()) {
      clearTimeout(tournamentNextTimer);
      state.tournamentWaitingNext = false;
      state.tournament.status = 'paused';
      saveTournamentState(state.tournament);
    }
  } else {
    state.engineTurnPaused = true;
  }
  await stopAllSearches();
}

function resumeEngineThinking() {
  if (isGameOver()) return;
  state.engineTurnPaused = false;
  state.pendingEngineMove = null;
  if (isEngineVsEngine()) {
    state.isSelfPlayPaused = false;
  }
  state.viewingPly = state.moveHistory.length;
  startClockIfNeeded();
  scheduleAutoTurn(80);
}

function scheduleAutoTurn(delayMs = 0) {
  if (isGameOver()) return;
  if (isEngineVsEngine() && state.isSelfPlayPaused) return;
  const turn = createChess(liveFen()).turn();
  const ctrl = sideController(turn);
  if (ctrl === 'cdb') {
    scheduleChessDbMove(delayMs, '8zvc');
  } else if (ctrl === 'cdb-sf19') {
    scheduleChessDbMove(delayMs, 'sf19');
  } else if (ctrl === 'sf19') {
    scheduleEngineMove(delayMs, 'sf19');
  } else if (ctrl === '8zvc') {
    scheduleEngineMove(delayMs, '8zvc');
  }
}

function scheduleChessDbMove(delayMs = 0, handoverEngine = '8zvc') {
  if (isGameOver()) return;
  if (isEngineVsEngine() && state.isSelfPlayPaused) return;

  clearTimeout(selfPlayDelayTimer);
  const runId = ++searchRunId;
  stopAnalysisTimer();
  state.isAnalyzing = false;
  state.isHintSearching = false;
  state.hintMove = null;
  state.engineTurnPaused = false;
  state.pendingEngineMove = null;
  state.engineSearchBestSnapshot = null;
  state.isEngineThinking = false;
  state.isCdbTurnThinking = true;
  renderAll();

  const exec = async () => {
    if (runId !== searchRunId) return;
    const fen = liveFen();
    try {
      const res = await chessDb.queryPosition(fen);
      if (runId !== searchRunId) return;
      state.isCdbTurnThinking = false;

      if (res.status === 'ok' && res.moves.length > 0) {
        if (prefs.cdbEvalsEnabled && !isTournamentLocked() && !isTournamentRunning()) {
          state.cdbEvalState = {
            fenKey: res.fenKey,
            status: res.status,
            moves: res.moves,
            top5: res.top5,
          };
          renderBoardOverlays();
          if (state.activePanelTab === 'thinking') renderInspector();
        }
        const chosen = pickChessDbMove(res.moves, prefs.cdbMovePolicy);
        if (chosen) {
          state.cdbHandedOver = false;
          state.evalCpWhite = chosen.scoreCpWhite;
          state.cdbTurnNotice = tr('cdbBookMoveStatus', {
            score: formatScore(chosen.scoreCpWhite, prefs.evalFormat),
          });
          commitMove(
            {
              from: chosen.from,
              to: chosen.to,
              promotion: chosen.promotion || undefined,
            },
            { evaluatedScoreWhite: chosen.scoreCpWhite, source: 'cdb' }
          );
          return;
        }
      }

      // Out of ChessDB book (or network error) -> seamlessly hand over to 8zVC or Stockfish 19!
      state.cdbHandedOver = true;
      state.cdbTurnNotice = handoverEngine === 'sf19' ? tr('cdbOutOfBookHandoverSf19') : tr('cdbOutOfBookHandover');
      renderAll();
      scheduleEngineMove(60, handoverEngine);
    } catch (_) {
      if (runId !== searchRunId) return;
      state.isCdbTurnThinking = false;
      state.cdbHandedOver = true;
      state.cdbTurnNotice = handoverEngine === 'sf19' ? tr('cdbOutOfBookHandoverSf19') : tr('cdbOutOfBookHandover');
      renderAll();
      scheduleEngineMove(60, handoverEngine);
    }
  };

  const pacedDelay = (isEngineVsEngine() && prefs.cdbEvalsEnabled && !isTournamentRunning()) ? Math.max(delayMs, 420) : delayMs;
  if (pacedDelay > 0) {
    selfPlayDelayTimer = setTimeout(exec, pacedDelay);
  } else {
    exec();
  }
}

function scheduleEngineMove(delayMs = 0, engineKey = '8zvc') {
  if (isGameOver()) return;
  if (isEngineVsEngine() && state.isSelfPlayPaused) return;

  clearTimeout(selfPlayDelayTimer);
  const runId = ++searchRunId;
  stopAnalysisTimer();
  state.isAnalyzing = false;
  state.isHintSearching = false;
  state.hintMove = null;
  state.engineTurnPaused = false;
  state.pendingEngineMove = null;
  state.engineSearchBestSnapshot = null;
  state.activeTurnEngine = engineKey === 'sf19' ? 'sf19' : '8zvc';
  state.isEngineThinking = true;
  acquireWakeLock();
  if (prefs.cdbEvalsEnabled && !isTournamentLocked() && !isTournamentRunning() && state.cdbEvalState.fenKey !== cdbFenKey(liveFen())) {
    refreshCdbEvalsForCurrentPosition();
  }
  renderAll();

  const exec = async () => {
    if (runId !== searchRunId) return;
    const clockSync = syncLiveClock();
    renderClocks();
    if (clockSync.flaggedColor || isGameOver()) {
      state.isEngineThinking = false;
      releaseWakeLock().catch(() => {});
      renderAll();
      return;
    }
    const fen = liveFen();
    const historyUci = state.customStart ? [] : state.moveHistory.map((m) => m.uci);
    const cfg = STRENGTH_CONFIG[prefs.strength] || STRENGTH_CONFIG.max;
    const tc = TIME_CONTROLS[prefs.timeControl];
    const unlimited = isUnlimitedManualTimeControl(tc);

    // Unlimited (∞): search infinitely (NO 30s cutoff, NO low depth cutoff) and NEVER auto-commit!
    // Max strength timed games: true UCI wtime/btime (OMEN Native) + ChessDCC-style adaptive clock manager (WASM).
    // Casual / Club / Strong: preserve fixed strength presets untouched.
    let movetime = cfg.movetimeMs;
    let searchDepth = cfg.depth;
    let uciClock = null;
    let adaptiveBudget = null;
    if (unlimited) {
      searchDepth = 0;
    } else if (tc.initialSec > 0 && cfg.depth === 0) {
      const gProbe = createChess(fen);
      const side = gProbe.turn();
      const remSec = side === 'w' ? state.whiteTimeRemaining : state.blackTimeRemaining;
      if (prefs.strength === 'max') {
        const legalMoveCount = gProbe.moves().length;
        const fullMove = Number(fen.split(' ')[5]) || 1;
        adaptiveBudget = computeAdaptiveTimeBudget({
          remMs: Math.max(0, remSec) * 1000,
          incMs: tc.incSec * 1000,
          fullMove,
          legalMoveCount,
          timeControl: tc,
        });
        movetime = adaptiveBudget.maxMs;
        if (legalMoveCount > 1) {
          uciClock = buildUciClockParams({
            whiteTimeRemainingSec: state.whiteTimeRemaining,
            blackTimeRemainingSec: state.blackTimeRemaining,
            timeControl: tc,
            fullMove,
          });
          lastUciClockParams = {
            ...uciClock,
            side,
            whiteTimeRemainingSec: state.whiteTimeRemaining,
            blackTimeRemainingSec: state.blackTimeRemaining,
          };
        }
      } else if (remSec > 0) {
        const budgetMs = Math.round((remSec / 30 + tc.incSec * 0.7) * 1000);
        movetime = Math.max(350, Math.min(cfg.movetimeMs, budgetMs));
      }
    }

    try {
      const isSf19Turn = state.activeTurnEngine === 'sf19';
      const targetEngine = isSf19Turn ? sf19Engine : engine;
      const wantMultiPv5 = !isSf19Turn && !isTournamentRunning() && wantsDualEngineEvals();
      const res = await targetEngine.search({
        fen,
        historyUci,
        customStart: state.customStart,
        multiPv: wantMultiPv5 ? 5 : 1,
        depth: searchDepth,
        movetime,
        infinite: unlimited,
        ...(uciClock || {}),
        adaptiveBudget,
        onSnapshot(snap) {
          if (runId !== searchRunId) return;
          if (!isSf19Turn) deepEvalCache.recordSnapshot(fen, snap, { isGlobalSearch: true });
          state.engineSearchBestSnapshot = snap;
          state.inspectorDepth = snap.depth;
          state.inspectorNodes = snap.nodes;
          state.inspectorNps = snap.nps;
          state.inspectorLines = snap.lines;
          const showAna = wantMultiPv5;
          if (showAna) {
            state.analysisSnapshot = snap;
            state.analysisSnapshotFen = fen;
          }
          if (snap.lines[0]) {
            if (isSf19Turn) {
              state.sf19EvalCpWhite = snap.lines[0].scoreCpWhite;
            } else {
              state.evalCpWhite = snap.lines[0].scoreCpWhite;
            }
          }
          renderHeader();
          renderEvalBar();
          if (showAna) renderBoardOverlays();
          renderStatus();
          if (state.activePanelTab === 'thinking') renderInspector();
        },
      });
      if (runId !== searchRunId) return;
      if (isSf19Turn) {
        state.sf19Runtime = sf19Engine.getRuntimeInfo();
        if (state.tournament && isSf19TournamentMatchup(state.tournament.matchup)) {
          state.tournament.opponentBackendLabel = formatSf19BackendLabel(state.sf19Runtime);
        }
      }
      state.isEngineThinking = false;
      state.engineSearchBestSnapshot = null;
      await releaseWakeLock();
      if (res.aborted) {
        renderAll();
        return;
      }

      if (res.snapshot && !isSf19Turn) {
        deepEvalCache.recordSnapshot(fen, res.snapshot, { isGlobalSearch: true });
      }

      const resultPayload = {
        fen,
        bestUci: res.bestMove || res.snapshot?.lines?.[0]?.uciMove || null,
        snapshot: res.snapshot,
        engineKey: isSf19Turn ? 'sf19' : '8zvc',
      };
      const disp = resolveEngineTurnDisposition({
        timeControl: TIME_CONTROLS[prefs.timeControl],
        searchFinishedResult: resultPayload,
      });

      if (!disp.autoCommit) {
        // HARD INVARIANT (∞): Even if search ended naturally (mate / max depth), park & wait for BD's Play Now!
        state.pendingEngineMove = disp.pendingEngineMove;
        if (res.snapshot) {
          state.inspectorDepth = res.snapshot.depth;
          state.inspectorNodes = res.snapshot.nodes;
          state.inspectorNps = res.snapshot.nps;
          state.inspectorLines = res.snapshot.lines;
          if (wantsDualEngineEvals()) {
            state.analysisSnapshot = res.snapshot;
            state.analysisSnapshotFen = fen;
          }
          if (res.snapshot.lines[0]) {
            if (isSf19Turn) state.sf19EvalCpWhite = res.snapshot.lines[0].scoreCpWhite;
            else state.evalCpWhite = res.snapshot.lines[0].scoreCpWhite;
          }
        }
        renderAll();
        return;
      }

      applyEngineResultAndCommit(resultPayload);
    } catch (err) {
      if (runId !== searchRunId) return;
      console.error('[8zChess] scheduleEngineMove error:', err);
      state.isEngineThinking = false;
      state.engineSearchBestSnapshot = null;
      await releaseWakeLock();
      renderAll();
    }
  };

  if (delayMs > 0) {
    selfPlayDelayTimer = setTimeout(exec, delayMs);
  } else {
    exec();
  }
}

// ── Play & Learn (3-Candidate Trainer) ──
function clearPlayLearnRound(resetStats = false) {
  state.playLearnPicks = [];
  state.playLearnExcludedUcis = new Set();
  state.playLearnAttempt = 1;
  state.playLearnLastSnapshot = null;
  if (resetStats) {
    state.playLearnBanner = '';
    state.playLearnBannerIsSuccess = false;
    state.playLearnTotalMoves = 0;
    state.playLearnFirstTryHits = 0;
  }
}

function handlePlayLearnPick(moveObj) {
  const uci = moveToUci(moveObj);
  if (state.playLearnExcludedUcis.has(uci)) {
    state.playLearnBannerIsSuccess = false;
    state.playLearnBanner = tr('playLearnAlreadyTried');
    renderStatus();
    return;
  }

  const existingIdx = state.playLearnPicks.findIndex((p) => p.uci === uci);
  if (existingIdx >= 0) {
    state.playLearnPicks.splice(existingIdx, 1);
    persistAutosave();
    renderAll();
    return;
  }

  state.playLearnPicks.push({
    from: moveObj.from,
    to: moveObj.to,
    promotion: moveObj.promotion || null,
    uci,
  });
  persistAutosave();
  renderAll();

  if (state.playLearnPicks.length >= playLearnTargetCount()) {
    evaluatePlayLearnPicks();
  }
}

function finalizePlayLearnSnapshot(fen, picks, candUcis, snap) {
  state.playLearnLastSnapshot = snap;
  state.evalCpWhite = snap.bestScoreCpWhite;
  state.inspectorDepth = snap.bestDepth;

  // Record 1:1 iOS Play & Learn round stats (both failed 1st-try rounds and winning rounds!)
  const userColor = fen.split(' ')[1] === 'b' ? 'b' : 'w';
  const attemptUsed = state.playLearnAttempt;
  eloTracker.recordPlayLearnRound({
    snapshot: snap,
    userColor,
    attemptNumber: attemptUsed,
    gameMetrics: state.currentGameMetrics,
  });

  // RHPi Lab: Capture worst bad candidate (>= 80 cp) for "Why NOT?" & >= 120 cp for Mistake Vault
  if (Array.isArray(snap.candidates) && snap.candidates.length) {
    const sign = userColor === 'w' ? 1 : -1;
    const bestStm = (Number(snap.bestScoreCpWhite) || 0) * sign;
    let worstBad = null;
    let worstLoss = 0;
    for (const c of snap.candidates) {
      const cStm = (Number(c.scoreCpWhite) || 0) * sign;
      const loss = ChessEloMath.clampedCpLoss(bestStm, cStm);
      if (loss >= 80 && loss > worstLoss) {
        worstLoss = loss;
        worstBad = c;
      }
    }
    if (worstBad) {
      const cached = deepEvalCache.inspect(fen);
      const pvFull = cached?.moves?.[worstBad.uciMove]?.pvUci || [];
      const refPv = Array.isArray(pvFull) && pvFull.length > 1 ? pvFull.slice(1, 5) : [];
      const refAnalysis = classifyRefutation({
        fenBefore: fen,
        badMoveUci: worstBad.uciMove,
        refutationPvUcis: refPv,
        evalLossCp: worstLoss,
        finalScoreWhite: worstBad.scoreCpWhite,
        lang: prefs.lang,
        createChess,
      });
      if (prefs.labFeatures?.refuteExplain && refAnalysis) {
        state.labRefutationOffer = {
          fenBefore: fen,
          badMoveUci: worstBad.uciMove,
          badMoveSan: worstBad.sanMove || worstBad.uciMove,
          evalLossCp: worstLoss,
          pvUcis: refPv,
          finalScoreWhite: worstBad.scoreCpWhite,
          analysis: refAnalysis,
        };
      }
      if (prefs.labFeatures?.mistakeVault && worstLoss >= 120) {
        addMistakeEntry({
          fen,
          playedUci: worstBad.uciMove,
          playedSan: worstBad.sanMove || worstBad.uciMove,
          bestUci: snap.bestUci || '',
          bestSan: snap.bestSan || '',
          evalLossCp: worstLoss,
          reason: refAnalysis?.title || '',
        });
      }
    }
  }

  const summary = snap.candidates
    .map((c) => `${c.sanMove} ${formatScore(c.scoreCpWhite, prefs.evalFormat)}${c.isGood ? '✓' : '✗'}`)
    .join(' · ');

  if (snap.winningIndex >= 0 && snap.winningIndex < snap.candidates.length) {
    const winner = snap.candidates[snap.winningIndex];
    const winPick = picks.find((p) => p.uci === winner.uciMove) || parseUci(winner.uciMove);
    state.playLearnTotalMoves += 1;
    if (state.playLearnAttempt === 1) state.playLearnFirstTryHits += 1;
    state.playLearnBannerIsSuccess = true;
    state.playLearnBanner = tr('playLearnPlayed', {
      san: winner.sanMove,
      score: formatScore(winner.scoreCpWhite, prefs.evalFormat),
      depth: winner.depth || snap.bestDepth || 1,
      summary,
    });
    state.playLearnPicks = [];
    state.playLearnExcludedUcis = new Set();
    state.playLearnAttempt = 1;
    if (winPick) {
      commitMove({ from: winPick.from, to: winPick.to, promotion: winPick.promotion });
    } else {
      renderAll();
    }
  } else {
    for (const u of candUcis) state.playLearnExcludedUcis.add(u);
    state.playLearnPicks = [];
    state.playLearnAttempt += 1;
    const nextTarget = playLearnTargetCount();
    state.playLearnBannerIsSuccess = false;
    state.playLearnBanner = candUcis.length === 1
      ? tr('playLearnOneNotGood', { next: nextTarget, attempt: state.playLearnAttempt })
      : tr('playLearnNoneGood', { n: candUcis.length, next: nextTarget, attempt: state.playLearnAttempt });
    persistAutosave();
    renderAll();
  }
}

function buildLiveLinesFromDeepCache(fen, candUcis, { includeGlobalTop5 = false } = {}) {
  const side = fen.split(' ')[1] === 'b' ? 'b' : 'w';
  const sign = side === 'b' ? -1 : 1;
  const cached = deepEvalCache.inspect(fen);
  const movesMap = cached?.moves || {};
  const candSet = new Set((candUcis || []).map((u) => String(u).toLowerCase()));
  const selected = new Map();

  for (const u of candSet) {
    if (movesMap[u]) selected.set(u, movesMap[u]);
  }
  if (includeGlobalTop5) {
    const allSorted = Object.values(movesMap).sort((a, b) => {
      const diff = (b.scoreCpWhite * sign) - (a.scoreCpWhite * sign);
      return diff !== 0 ? diff : ((b.depth || 0) - (a.depth || 0));
    });
    for (const rec of allSorted.slice(0, 5)) {
      if (!selected.has(rec.uci)) selected.set(rec.uci, rec);
    }
  }

  const ordered = [...selected.values()].sort((a, b) => {
    const diff = (b.scoreCpWhite * sign) - (a.scoreCpWhite * sign);
    return diff !== 0 ? diff : ((b.depth || 0) - (a.depth || 0));
  });
  if (!ordered.length) return [];

  const mask = smartQualityMask(ordered.map((r) => r.scoreCpWhite), side);
  const lines = [];
  for (let i = 0; i < ordered.length; i++) {
    const rec = ordered[i];
    const parsed = parseUci(rec.uci);
    if (!parsed) continue;
    const pvUci = Array.isArray(rec.pvUci) && rec.pvUci.length ? rec.pvUci : [rec.uci];
    const sanMove = rec.san && rec.san !== rec.uci ? rec.san : uciToSan(fen, rec.uci);
    lines.push({
      rank: lines.length + 1,
      uciMove: rec.uci,
      from: parsed.from,
      to: parsed.to,
      fromSq: squareIndex(parsed.from),
      toSq: squareIndex(parsed.to),
      promotion: parsed.promotion || null,
      scoreCpWhite: rec.scoreCpWhite,
      depth: rec.depth || 1,
      pvUci,
      sanMove,
      sanPv: formatPvAsSan(fen, pvUci, 8) || sanMove,
      isQualityGood: Boolean(mask[i] || candSet.has(rec.uci)),
    });
  }
  return lines;
}

function refreshPlayLearnUnlimitedLiveSnapshot(fen, candUcis) {
  const merged = deepEvalCache.buildMergedPlayLearnSnapshot({
    fen,
    candidateUcis: candUcis,
    uciToSanFn: uciToSan,
  });
  state.playLearnUnlimitedSnapshot = merged;
  state.playLearnLastSnapshot = merged;
  state.evalCpWhite = merged.bestScoreCpWhite;
  state.inspectorDepth = Math.max(merged.bestDepth || 0, ...merged.candidates.map((c) => c.depth || 0));

  const liveLines = buildLiveLinesFromDeepCache(fen, candUcis, {
    includeGlobalTop5: wantsDualEngineEvals(),
  });
  state.inspectorLines = liveLines;

  if (wantsDualEngineEvals() && liveLines.length) {
    state.analysisSnapshot = {
      depth: state.inspectorDepth || 1,
      nodes: state.inspectorNodes || 0,
      nps: state.inspectorNps || 0,
      elapsedMs: 0,
      lines: liveLines,
    };
    state.analysisSnapshotFen = fen;
  }

  renderHeader();
  renderEvalBar();
  renderBoardOverlays();
  renderStatus();
  if (state.activePanelTab === 'thinking') renderInspector();
  return merged;
}

async function startPlayLearnUnlimited(fen, picks, candUcis, plan) {
  const runId = ++searchRunId;
  stopAnalysisTimer();
  state.isAnalyzing = false;
  state.isHintSearching = false;
  state.isEvaluatingPlayLearn = false;
  state.isEvaluatingPlayLearnUnlimited = true;
  state.playLearnUnlimitedCtx = { fen, picks, candUcis };
  acquireWakeLock();

  // Immediately render whatever deep evaluations are already cached (0 ms!)
  refreshPlayLearnUnlimitedLiveSnapshot(fen, candUcis);
  renderAll();

  const historyUci = state.customStart ? [] : state.moveHistory.map((m) => m.uci);

  try {
    // Phase 1: If no deep global reference bestMove exists yet, run a quick baseline probe
    if (plan.needGlobalBest) {
      const bestProbe = await engine.search({
        fen,
        historyUci,
        customStart: state.customStart,
        multiPv: 1,
        movetime: 650,
        onSnapshot(snap) {
          if (runId !== searchRunId || !state.isEvaluatingPlayLearnUnlimited) return;
          if (snap.nps) state.inspectorNps = snap.nps;
          if (snap.nodes) state.inspectorNodes = snap.nodes;
          deepEvalCache.recordSnapshot(fen, snap, { isGlobalSearch: true });
          refreshPlayLearnUnlimitedLiveSnapshot(fen, candUcis);
        },
      });
      if (runId !== searchRunId || !state.isEvaluatingPlayLearnUnlimited) return;
      if (!bestProbe.aborted && bestProbe.snapshot) {
        deepEvalCache.recordSnapshot(fen, bestProbe.snapshot, { isGlobalSearch: true });
        refreshPlayLearnUnlimitedLiveSnapshot(fen, candUcis);
      }
    }

    // Phase 2: Quickly evaluate any missing/shallow candidates first so all picks have real scores immediately
    for (const uci of plan.missingOrShallowUcis) {
      if (runId !== searchRunId || !state.isEvaluatingPlayLearnUnlimited) return;
      const res = await engine.search({
        fen,
        historyUci,
        customStart: state.customStart,
        multiPv: 1,
        movetime: 600,
        searchMoves: [uci],
        onSnapshot(snap) {
          if (runId !== searchRunId || !state.isEvaluatingPlayLearnUnlimited) return;
          if (snap.nps) state.inspectorNps = snap.nps;
          if (snap.nodes) state.inspectorNodes = snap.nodes;
          deepEvalCache.recordSnapshot(fen, snap, { isGlobalSearch: false });
          refreshPlayLearnUnlimitedLiveSnapshot(fen, candUcis);
        },
      });
      if (runId !== searchRunId || !state.isEvaluatingPlayLearnUnlimited) return;
      if (!res.aborted && res.snapshot) {
        deepEvalCache.recordSnapshot(fen, res.snapshot, { isGlobalSearch: false });
        refreshPlayLearnUnlimitedLiveSnapshot(fen, candUcis);
      }
    }

    // Phase 3: Continuous infinite deepening across ALL of BD's selected moves simultaneously!
    // NEVER auto-commits even if go infinite returns naturally — ALWAYS waits for BD's Play Now click!
    const deepRes = await engine.search({
      fen,
      historyUci,
      customStart: state.customStart,
      multiPv: candUcis.length,
      searchMoves: candUcis,
      infinite: true,
      onSnapshot(snap) {
        if (runId !== searchRunId || !state.isEvaluatingPlayLearnUnlimited) return;
        if (snap.nps) state.inspectorNps = snap.nps;
        if (snap.nodes) state.inspectorNodes = snap.nodes;
        deepEvalCache.recordSnapshot(fen, snap, { isGlobalSearch: false });
        refreshPlayLearnUnlimitedLiveSnapshot(fen, candUcis);
      },
    });
    if (runId !== searchRunId || !state.isEvaluatingPlayLearnUnlimited) return;
    if (!deepRes.aborted && deepRes.snapshot) {
      deepEvalCache.recordSnapshot(fen, deepRes.snapshot, { isGlobalSearch: false });
      refreshPlayLearnUnlimitedLiveSnapshot(fen, candUcis);
    }
    await releaseWakeLock();
    renderAll();
  } catch (_) {
    if (runId !== searchRunId) return;
    await releaseWakeLock();
    renderAll();
  }
}

function confirmPlayLearnUnlimited() {
  if (!state.isEvaluatingPlayLearnUnlimited || !state.playLearnUnlimitedCtx) return;
  const { fen, picks, candUcis } = state.playLearnUnlimitedCtx;

  searchRunId++;
  state.isEvaluatingPlayLearnUnlimited = false;
  state.playLearnUnlimitedCtx = null;
  state.playLearnUnlimitedSnapshot = null;

  // Stop background deepening synchronously before committing so engine turn cleanly awaits worker respawn
  engine.stop().catch(() => {});
  releaseWakeLock().catch(() => {});

  // Build final winner strictly from deepest merged evaluations max(deepEvalCache, live)!
  const finalSnap = deepEvalCache.buildMergedPlayLearnSnapshot({
    fen,
    candidateUcis: candUcis,
    uciToSanFn: uciToSan,
  });
  finalizePlayLearnSnapshot(fen, picks, candUcis, finalSnap);
}

async function cancelPlayLearnUnlimited() {
  if (!state.isEvaluatingPlayLearnUnlimited) return;
  searchRunId++;
  state.isEvaluatingPlayLearnUnlimited = false;
  state.playLearnUnlimitedCtx = null;
  state.playLearnUnlimitedSnapshot = null;
  state.playLearnPicks = [];
  persistAutosave();
  renderAll();
  await releaseWakeLock();
  await engine.stop();
  renderAll();
  if (wantsDualEngineEvals() && !isGameOver() && isViewingLive()) {
    triggerLiveAnalysis();
  }
}

async function evaluatePlayLearnPicks() {
  const picks = state.playLearnPicks.slice();
  if (!picks.length) return;

  const fen = liveFen();
  const candUcis = picks.map((p) => p.uci);

  // CRITICAL (v1.4): Sync active deep Analysis snapshot into deepEvalCache BEFORE stopping analysis!
  const samePosSnap = (
    state.analysisSnapshot &&
    state.analysisSnapshotFen &&
    fenCacheKey(state.analysisSnapshotFen) === fenCacheKey(fen)
  ) ? state.analysisSnapshot : null;

  const plan = deepEvalCache.planPlayLearnEvaluation(fen, candUcis, { activeSnapshot: samePosSnap });

  // HARD INVARIANT (v1.4.1): In Unlimited (∞) time, NEVER auto-commit — deepen continuously & wait for Play Now!
  if (resolvePlayLearnSubmissionMode({ timeControl: TIME_CONTROLS[prefs.timeControl] }) === 'manual-unlimited') {
    startPlayLearnUnlimited(fen, picks, candUcis, plan);
    return;
  }

  const runId = ++searchRunId;
  stopAnalysisTimer();
  const wasAnalyzing = state.isAnalyzing;
  state.isAnalyzing = false;
  state.isHintSearching = false;

  const historyUci = state.customStart ? [] : state.moveHistory.map((m) => m.uci);

  try {
    let snap;
    if (plan.isCaseA) {
      // Case A: All selected candidates & global best are ALREADY deeply cached -> 0 ms reuse, ZERO shallow search!
      if (wasAnalyzing) {
        engine.stop().catch(() => {});
        releaseWakeLock().catch(() => {});
      }
      snap = deepEvalCache.buildMergedPlayLearnSnapshot({
        fen,
        candidateUcis: candUcis,
        uciToSanFn: uciToSan,
      });
    } else {
      // Case B: Evaluate ONLY missing/shallow candidates (and global best only if cachedRefDepth < 12),
      // then monotonically merge so deeper cached evals are NEVER overwritten by shallower ones!
      state.isEvaluatingPlayLearn = true;
      const totalWork = (plan.needGlobalBest ? 1 : 0) + plan.missingOrShallowUcis.length;
      state.playLearnEvalProgress = { done: 0, total: Math.max(1, totalWork) };
      renderAll();

      const fresh = await engine.evaluateMissingCandidates({
        fen,
        historyUci,
        customStart: state.customStart,
        needGlobalBest: plan.needGlobalBest,
        missingUcis: plan.missingOrShallowUcis,
        bestMovetimeMs: plan.bestMovetimeMs,
        candidateMovetimeMs: plan.candidateMovetimeMs,
        onStep(done, total) {
          if (runId !== searchRunId) return;
          state.playLearnEvalProgress = { done, total: Math.max(1, total) };
          renderStatus();
        },
      });
      if (runId !== searchRunId) return;
      state.isEvaluatingPlayLearn = false;
      if (!fresh || fresh.aborted) {
        renderAll();
        return;
      }

      snap = deepEvalCache.buildMergedPlayLearnSnapshot({
        fen,
        candidateUcis: candUcis,
        freshBest: fresh.freshBest,
        freshCandidates: fresh.freshCandidates,
        uciToSanFn: uciToSan,
      });
    }

    if (runId !== searchRunId) return;
    state.isEvaluatingPlayLearn = false;
    if (!snap) {
      renderAll();
      return;
    }

    finalizePlayLearnSnapshot(fen, picks, candUcis, snap);
  } catch (_) {
    if (runId !== searchRunId) return;
    state.isEvaluatingPlayLearn = false;
    renderAll();
  }
}

// ── Game Lifecycle & Move Commit ──
function rebuildRepetitionCounts() {
  const counts = {};
  for (const f of state.timelineFens) {
    const k = repetitionKey(f);
    counts[k] = (counts[k] || 0) + 1;
  }
  state.repetitionCounts = counts;
}

function evaluateTerminalStatus(fen, repCount) {
  const g = createChess(fen);
  if (g.in_checkmate()) {
    const winner = g.turn() === 'w' ? 'b' : 'w';
    state.status = { type: 'checkmate', winner };
  } else if (g.in_stalemate()) {
    state.status = { type: 'stalemate', winner: null };
  } else if (repCount >= 3) {
    state.status = { type: 'drawThreefold', winner: null };
  } else if (Number(fen.split(' ')[4]) >= 100) {
    state.status = { type: 'drawFiftyMove', winner: null };
  } else if (g.insufficient_material()) {
    state.status = { type: 'drawInsufficient', winner: null };
  } else {
    state.status = { type: 'ongoing', winner: null };
  }
}

function branchIfReviewingHistory() {
  if (isViewingLive()) return;
  const keep = Math.max(0, Math.min(state.viewingPly, state.moveHistory.length));
  state.moveHistory = state.moveHistory.slice(0, keep);
  state.timelineFens = state.timelineFens.slice(0, keep + 1);
  pruneLabEvalHistoryAfterPly(keep);
  rebuildRepetitionCounts();
  state.status = { type: 'ongoing', winner: null };
}

function handleUserChosenMove(moveObj) {
  state.selectedSquare = null;
  state.legalMovesForSelection = [];
  if (isPlayLearnPickActive()) {
    handlePlayLearnPick(moveObj);
  } else {
    branchIfReviewingHistory();
    commitMove(moveObj);
  }
}

function finalizeCurrentGameIfNeeded() {
  if (state.currentGameFinalized || !isGameOver()) return;
  const style = activeEloStyle();
  const humanColor = humanColorForMode();
  if (!style || !humanColor) return;
  if (state.moveHistory.length < 2 && state.currentGameMetrics.evaluatedMoves < 1) return;

  let outcomeScore;
  if (state.status.type === 'checkmate' || state.status.type === 'timeout') {
    outcomeScore = state.status.winner === humanColor ? 1.0 : 0.0;
  } else if (state.status.type !== 'ongoing') {
    outcomeScore = 0.5;
  } else {
    return;
  }

  state.currentGameFinalized = true;
  state.lastGameSummary = eloTracker.finalizeGame({
    style,
    outcomeScore,
    strengthId: prefs.strength,
    gameMetrics: state.currentGameMetrics,
  });
}

function commitMove(moveObj, meta = null) {
  const curFen = liveFen();
  const g = createChess(curFen);
  const mover = g.turn();
  const fullmove = Number(curFen.split(' ')[5]) || 1;
  const played = g.move({ from: moveObj.from, to: moveObj.to, promotion: moveObj.promotion });
  if (!played) return;

  // Atomically settle monotonic wall time for mover BEFORE applying move or +increment.
  const tc = TIME_CONTROLS[prefs.timeControl];
  const nextColor = mover === 'w' ? 'b' : 'w';
  if (tc && tc.initialSec > 0) {
    const enforceFlag = Boolean(prefs.tournamentMode || isTournamentRunning());
    const moveCountBefore = state.moveHistory.length;
    const wasRunningBeforeMove = shouldRunClock({
      tc,
      isGameOver: isGameOver(),
      moveCount: moveCountBefore,
      isEngineVsEngine: isEngineVsEngine(),
      isTournamentRunning: isTournamentRunning(),
      isSelfPlayPaused: Boolean(state.isSelfPlayPaused),
      engineTurnPaused: Boolean(state.engineTurnPaused),
      isHumanTurn: sideController(mover) === 'human',
    });
    const shouldRunAfterMove = shouldRunClock({
      tc,
      isGameOver: false,
      moveCount: moveCountBefore + 1,
      isEngineVsEngine: isEngineVsEngine(),
      isTournamentRunning: isTournamentRunning(),
      isSelfPlayPaused: Boolean(state.isSelfPlayPaused),
      engineTurnPaused: false,
      isHumanTurn: sideController(nextColor) === 'human',
    });
    const moverCompletedMoves = state.customStart
      ? fullmove
      : state.moveHistory.filter((m) => m.color === mover).length + 1;
    const clockCommit = wallClock.commitMoveAndIncrement({
      mover,
      tc,
      moverCompletedMoves,
      alreadyAwardedBonus: mover === 'w' ? state.whiteBonusAwarded : state.blackBonusAwarded,
      runningBeforeMove: wasRunningBeforeMove,
      runningAfterMove: shouldRunAfterMove,
      whiteTimeRemaining: state.whiteTimeRemaining,
      blackTimeRemaining: state.blackTimeRemaining,
      enforceFlag,
    });
    state.whiteTimeRemaining = clockCommit.whiteTimeRemaining;
    state.blackTimeRemaining = clockCommit.blackTimeRemaining;
    if (clockCommit.flaggedColor) {
      handleClockFlag(clockCommit.flaggedColor);
      return;
    }
    if (mover === 'w') {
      state.whiteBonusAwarded = clockCommit.bonusAwarded;
    } else {
      state.blackBonusAwarded = clockCommit.bonusAwarded;
    }
  }

  // Capture standard human move baseline for 0 ms-overhead Tournament / Free Play deviation tracking
  const isStandardHumanMove =
    (state.playMode === 'playWhite' && mover === 'w') ||
    (state.playMode === 'playBlack' && mover === 'b');
  const style = activeEloStyle();
  if (isStandardHumanMove && (style === 'tournament' || style === 'freePlay')) {
    const sign = mover === 'w' ? 1 : -1;
    const baselineWhite = (state.moveHistory.length === 0 && !state.customStart) ? 25 : state.evalCpWhite;
    state.pendingHumanEvalBeforeStm = baselineWhite * sign;
    state.pendingHumanMoveUci = moveToUci(played);
    state.pendingHumanMoveSan = played.san;
    state.pendingHumanFenBefore = curFen;
    state.pendingHumanExpectedBestUci = state.lastKnownBestMoveUci;
    state.pendingHumanStyle = style;
  }
  state.lastKnownBestMoveUci = null;

  const nextFen = g.fen();
  state.loadedGameMeta = null;
  state.inspectedTournamentGameIndex = -1;
  state.timelineFens.push(nextFen);
  state.moveHistory.push({
    from: played.from,
    to: played.to,
    promotion: played.promotion || null,
    san: played.san,
    uci: moveToUci(played),
    color: mover,
    fullmove,
    fenAfter: nextFen,
    ...(meta?.source ? { source: meta.source } : {}),
    ...(meta?.evaluatedScoreWhite != null ? { evalCpWhite: Math.round(meta.evaluatedScoreWhite) } : {}),
    ...(meta?.depth ? { depth: meta.depth } : {}),
    ...(meta?.nps ? { nps: meta.nps } : {}),
  });
  state.viewingPly = state.moveHistory.length;
  const moveEvalCpWhite =
    meta?.evaluatedScoreWhite != null ? meta.evaluatedScoreWhite : staticEvalWhite(nextFen);
  const moveEvalSource = meta?.source || null;
  recordLabEvalForPly(state.viewingPly, moveEvalCpWhite, moveEvalSource);
  clearLabPositionOverlays({ clearRefutationOffer: isStandardHumanMove });
  state.selectedSquare = null;
  state.legalMovesForSelection = [];
  state.hintMove = null;
  state.analysisSnapshot = null;
  state.analysisSnapshotFen = null;

  const rk = repetitionKey(nextFen);
  const repCount = (state.repetitionCounts[rk] || 0) + 1;
  state.repetitionCounts[rk] = repCount;

  evaluateTerminalStatus(nextFen, repCount);

  // Smart endgame adjudication during paired internal tournaments (zero false mate triggers!)
  if (
    !isGameOver() &&
    isTournamentRunning() &&
    state.tournament?.adjudicate &&
    meta &&
    meta.evaluatedScoreWhite != null
  ) {
    const halfmoveClock = Number(nextFen.split(' ')[4]) || 0;
    const isCaptureOrPawn = Boolean(played.captured || played.piece === 'p');
    const adj = stepAdjudicationTracker(state.adjudicationTracker, {
      fullmove,
      halfmoveClock,
      scoreCpWhite: meta.evaluatedScoreWhite,
      isCaptureOrPawn,
      isEngineEvaluated: true,
    });
    if (adj.adjudicated) {
      state.status = { type: adj.type, winner: adj.winner };
    }
  }

  startClockIfNeeded();
  persistAutosave();

  if (!isGameOver()) {
    if (isEngineVsEngine()) {
      if (!state.isSelfPlayPaused) {
        scheduleAutoTurn(260);
      } else if (wantsDualEngineEvals()) {
        triggerLiveAnalysis();
      }
    } else if (state.playMode === 'twoPlayer') {
      if (wantsDualEngineEvals()) {
        triggerLiveAnalysis();
      } else {
        state.evalCpWhite = staticEvalWhite(nextFen);
      }
    } else if (!isHumanTurn()) {
      scheduleAutoTurn(120);
    } else if (wantsDualEngineEvals()) {
      triggerLiveAnalysis();
    }
    if (prefs.cdbEvalsEnabled) {
      refreshCdbEvalsForCurrentPosition();
    }
  } else {
    // If a human move delivered immediate checkmate, record 0-loss exact #1 move cleanly
    if (
      state.status.type === 'checkmate' &&
      state.pendingHumanStyle &&
      state.pendingHumanEvalBeforeStm != null &&
      state.status.winner === mover
    ) {
      eloTracker.recordStandardMove({
        style: state.pendingHumanStyle,
        beforeStm: state.pendingHumanEvalBeforeStm,
        afterStm: 90000,
        exactTop1: true,
        gameMetrics: state.currentGameMetrics,
      });
      state.pendingHumanEvalBeforeStm = null;
      state.pendingHumanMoveUci = null;
      state.pendingHumanExpectedBestUci = null;
      state.pendingHumanStyle = null;
    }
    stopClock();
    if (state.isAnalyzing) stopAnalysisOnly();
    finalizeCurrentGameIfNeeded();
    if (isTournamentRunning()) {
      onTournamentGameFinished();
    }
  }

  renderAll();
}

function getCurrentResultAndTermination() {
  let result = '*';
  let termination = 'unterminated';
  if (state.status.type === 'checkmate') {
    result = state.status.winner === 'w' ? '1-0' : '0-1';
    termination = 'normal';
  } else if (state.status.type === 'timeout') {
    result = state.status.winner === 'w' ? '1-0' : '0-1';
    termination = 'time forfeit';
  } else if (state.status.type === 'adjudicatedResign') {
    result = state.status.winner === 'w' ? '1-0' : '0-1';
    termination = 'adjudication (resign)';
  } else if (state.status.type === 'adjudicatedDraw') {
    result = '1/2-1/2';
    termination = 'adjudication (draw)';
  } else if (state.status.type === 'stalemate') {
    result = '1/2-1/2';
    termination = 'stalemate';
  } else if (state.status.type === 'drawThreefold') {
    result = '1/2-1/2';
    termination = 'threefold repetition';
  } else if (state.status.type === 'drawFiftyMove') {
    result = '1/2-1/2';
    termination = '50-move rule';
  } else if (state.status.type === 'drawInsufficient') {
    result = '1/2-1/2';
    termination = 'insufficient material';
  }
  return { result, termination };
}

function onTournamentGameFinished() {
  if (!isTournamentRunning()) return;
  const spec = activeTournamentSpec();
  if (!spec) return;

  clearTimeout(tournamentNextTimer);
  const { result, termination } = getCurrentResultAndTermination();
  if (isSf19TournamentMatchup(state.tournament.matchup)) {
    state.tournament.opponentBackendLabel = getSf19Label();
  }
  const pgn = exportPgn({ tournamentSpec: spec });
  const whiteName = getTournamentPlayerName(state.tournament, spec.whiteSide, false);
  const blackName = getTournamentPlayerName(state.tournament, spec.blackSide, false);

  const cdbMovesCount = state.moveHistory.filter((m) => m.source === 'cdb').length;
  const finalEvalCpWhite = Number.isFinite(Number(state.evalCpWhite)) ? Math.round(state.evalCpWhite) : null;
  const gameTelemetry = computeGameTelemetryFromMoves(state.moveHistory, {
    whiteSide: spec.whiteSide,
    result,
    termination,
  });
  recordTournamentGame(state.tournament, {
    index: spec.index,
    result,
    termination,
    plies: state.moveHistory.length,
    cdbMoves: isCdbTournamentMatchup(state.tournament.matchup) ? cdbMovesCount : null,
    finalEvalCpWhite,
    telemetry: gameTelemetry,
    pgn,
    whiteName,
    blackName,
  });
  saveTournamentState(state.tournament);

  if (state.tournament.games.length >= state.tournament.totalGames) {
    state.tournament.status = 'completed';
    state.tournamentGameIndex = -1;
    state.tournamentWaitingNext = false;
    clearTournamentStatsAutoHide();
    state.activePanelTab = 'stats';
    saveTournamentState(state.tournament);
    recordActiveTournamentIntoEngineElo();
    releaseWakeLock().catch(() => {});
    renderAll();
    return;
  }

  state.tournamentWaitingNext = true;
  renderAll();
  const nextIdx = state.tournament.games.length;
  tournamentNextTimer = setTimeout(() => {
    tournamentNextTimer = null;
    if (state.tournament && state.tournament.status === 'running') {
      launchTournamentGame(nextIdx);
    }
  }, 2000);
}

function clearTransientEvalOverlaysForTournament() {
  state.analysisSnapshot = null;
  state.analysisSnapshotFen = null;
  clearCdbEvalState();
}

async function launchTournamentGame(index) {
  if (!state.tournament) return;
  clearTimeout(tournamentNextTimer);
  state.tournamentWaitingNext = false;

  const spec = getGameSpecForIndex(state.tournament, index);
  if (!spec) {
    state.tournament.status = 'completed';
    state.tournamentGameIndex = -1;
    clearTournamentStatsAutoHide();
    if (state.tournament.games.length >= 1) {
      state.activePanelTab = 'stats';
    }
    saveTournamentState(state.tournament);
    await releaseWakeLock();
    renderAll();
    return;
  }

  state.tournament.status = 'running';
  clearTransientEvalOverlaysForTournament();
  state.tournament.currentGameIndex = spec.index;
  state.tournamentGameIndex = spec.index;
  state.adjudicationTracker = createAdjudicationTracker();

  prefs.timeControl = TIME_CONTROLS[state.tournament.timeControlId]
    ? state.tournament.timeControlId
    : 'blitz3_2';
  prefs.strength = STRENGTH_CONFIG[state.tournament.strengthId]
    ? state.tournament.strengthId
    : 'max';
  prefs.cdbMovePolicy = state.tournament.cdbMovePolicy === 'variety' ? 'variety' : 'best';
  savePrefs(prefs);
  saveTournamentState(state.tournament);

  state.playMode = spec.playMode;
  acquireWakeLock();
  await resetGame({ opening: spec.opening, preserveTournament: true });
}

async function startNewTournament() {
  clearTimeout(tournamentNextTimer);
  const tcId = (state.draftTimeControl && state.draftTimeControl !== 'untimed' && TIME_CONTROLS[state.draftTimeControl])
    ? state.draftTimeControl
    : 'blitz3_2';
  const totalGames = TOURNAMENT_GAME_COUNTS.includes(state.draftTournGames) ? state.draftTournGames : 10;
  const pairCount = totalGames / 2;
  const openings = pickTcecOpeningSequence(pairCount);

  state.tournament = createTournament({
    matchup: state.draftTournMatchup,
    totalGames,
    timeControlId: tcId,
    strengthId: state.draftStrength,
    cdbMovePolicy: state.draftCdbPolicy,
    adjudicate: state.draftTournAdjudicate,
    opponentBackendLabel: isSf19TournamentMatchup(state.draftTournMatchup) ? getSf19Label() : '',
    openings,
  });
  clearTournamentStatsAutoHide();
  clearTransientEvalOverlaysForTournament();
  state.inspectedTournamentGameIndex = -1;
  state.activePanelTab = 'thinking';
  saveTournamentState(state.tournament);
  await launchTournamentGame(0);
}

async function toggleTournamentPauseResume() {
  if (!state.tournament) return;
  if (state.tournament.status === 'completed') return;
  if (state.tournament.status === 'running') {
    syncLiveClock({ forceFreezeAfterSettle: true });
    clearTimeout(tournamentNextTimer);
    state.tournamentWaitingNext = false;
    state.tournament.status = 'paused';
    state.isSelfPlayPaused = true;
    clearTournamentStatsAutoHide();
    saveTournamentState(state.tournament);
    await stopAllSearches();
    await releaseWakeLock();
    renderAll();
  } else {
    state.tournament.status = 'running';
    clearTransientEvalOverlaysForTournament();
    saveTournamentState(state.tournament);
    acquireWakeLock();
    if (state.activePanelTab === 'stats') {
      startTournamentStatsAutoHide();
    }
    // If current board already belongs to the next uncompleted game & is ongoing, simply resume it;
    // otherwise launch the next scheduled tournament game cleanly!
    const expectedIdx = state.tournament.games.length;
    if (
      state.tournamentGameIndex === expectedIdx &&
      !isGameOver() &&
      state.currentOpening &&
      state.currentOpening.id === getGameSpecForIndex(state.tournament, expectedIdx)?.opening?.id
    ) {
      state.isSelfPlayPaused = false;
      state.viewingPly = state.moveHistory.length;
      startClockIfNeeded();
      renderAll();
      scheduleAutoTurn(120);
    } else {
      await launchTournamentGame(expectedIdx);
    }
  }
}

async function clearTournamentCompletely() {
  syncLiveClock({ forceFreezeAfterSettle: true });
  clearTimeout(tournamentNextTimer);
  clearTournamentStatsAutoHide();
  state.tournamentWaitingNext = false;
  const wasRunning = isTournamentRunning();
  if (state.tournament) {
    state.tournament.status = 'paused';
  }
  state.tournament = null;
  state.tournamentGameIndex = -1;
  state.inspectedTournamentGameIndex = -1;
  if (state.activePanelTab === 'stats') state.activePanelTab = 'moves';
  lastStatsOverlayRenderKey = '';
  clearTournamentState();
  if (wasRunning) {
    state.isSelfPlayPaused = true;
    await stopAllSearches();
  }
  await releaseWakeLock();
  renderAll();
}

async function stopOrClearTournament() {
  if (!state.tournament) return;
  const hasPlayedGames = (state.tournament.games?.length || 0) >= 1;
  if (state.tournament.status !== 'completed' && hasPlayedGames) {
    syncLiveClock({ forceFreezeAfterSettle: true });
    clearTimeout(tournamentNextTimer);
    clearTournamentStatsAutoHide();
    state.tournamentWaitingNext = false;
    state.tournament.status = 'completed';
    state.tournamentGameIndex = -1;
    state.isSelfPlayPaused = true;
    state.activePanelTab = 'stats';
    saveTournamentState(state.tournament);
    recordActiveTournamentIntoEngineElo();
    await stopAllSearches();
    await releaseWakeLock();
    renderAll();
    return;
  }
  await clearTournamentCompletely();
}

function getTournamentStatsAutoHideSec() {
  // v1.9.5: Auto-hide disabled per BD UX request — Stats stay open until user switches tab!
  return null;
}

function syncTournamentStatsAutoHideBadge() {
  const badge = byId('tsAutoHideBadge');
  if (badge) {
    badge.hidden = true;
    badge.textContent = '';
  }
}

function clearTournamentStatsAutoHide() {
  if (tournamentStatsAutoHideInterval) {
    clearInterval(tournamentStatsAutoHideInterval);
    tournamentStatsAutoHideInterval = null;
  }
  tournamentStatsAutoHideDeadline = 0;
  syncTournamentStatsAutoHideBadge();
}

function startTournamentStatsAutoHide() {
  clearTournamentStatsAutoHide();
}

function syncRightColumnStatsLayout() {
  const sideCol = document.querySelector('.side-column');
  if (sideCol) {
    sideCol.classList.toggle('is-stats-full', state.activePanelTab === 'stats');
  }
}

function setActivePanelTab(tab) {
  const validTab = (tab === 'thinking' || tab === 'stats') ? tab : 'moves';
  state.activePanelTab = validTab;
  clearTournamentStatsAutoHide();
  syncRightColumnStatsLayout();
  renderTournamentBar();
  renderActionGrid();
  renderInspector();
}

function toggleTournamentStatsOverlay() {
  if (!state.tournament) return;
  if (state.activePanelTab === 'stats') {
    setActivePanelTab('thinking');
  } else {
    setActivePanelTab('stats');
  }
}

async function openTournamentGameOnBoard(gameIndex) {
  if (!state.tournament || !Array.isArray(state.tournament.games)) return;
  const rec = state.tournament.games.find((g) => g.index === gameIndex);
  clearTournamentStatsAutoHide();
  if (isTournamentRunning()) {
    await toggleTournamentPauseResume();
  }
  state.inspectedTournamentGameIndex = gameIndex;
  // Keep right-hand Stats tab open so user can browse games rapidly on the always-visible left board!
  state.activePanelTab = 'stats';
  if (rec && rec.pgn && rec.pgn.trim()) {
    await loadPositionOrPgn(rec.pgn, {
      loadedGameMeta: {
        result: rec.result,
        termination: rec.termination,
        finalEvalCpWhite: rec.finalEvalCpWhite ?? null,
        round: rec.round,
        whiteName: rec.whiteName,
        blackName: rec.blackName,
        openingName: rec.openingName,
        rawPgn: rec.pgn,
      },
      keepStatsTab: true,
    });
  } else {
    renderTournamentBar();
    renderActionGrid();
    renderInspector();
  }
}

function downloadTournamentPgn() {
  if (!state.tournament || !state.tournament.games?.length) return false;
  const pgn = buildTournamentPgn(state.tournament);
  if (!pgn) return false;
  const blob = new Blob([pgn], { type: 'application/x-chess-pgn;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${getTournamentExportBaseName(state.tournament)}.pgn`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

function getTournamentMarkdownString() {
  if (!state.tournament || !state.tournament.games?.length) return '';
  const tcObj = TIME_CONTROLS[state.tournament.timeControlId];
  const tcLabel = tcObj ? (prefs.lang === 'sl' ? (tcObj.labelSl || tcObj.label) : tcObj.label) : state.tournament.timeControlId;
  const strengthLabel = getStrengthLabel(state.tournament.strengthId || prefs.strength);
  return buildTournamentMarkdownReport(state.tournament, {
    lang: prefs.lang,
    timeControlLabel: tcLabel,
    strengthLabel,
  });
}

function downloadTournamentMd() {
  const md = getTournamentMarkdownString();
  if (!md) return false;
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${getTournamentExportBaseName(state.tournament)}.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

async function resetGame({ opening = null, preserveTournament = false } = {}) {
  clearTimeout(tournamentNextTimer);
  state.tournamentWaitingNext = false;
  if (!preserveTournament && isTournamentRunning()) {
    state.tournament.status = 'paused';
    state.tournamentGameIndex = -1;
    saveTournamentState(state.tournament);
  }
  await stopAllSearches();
  stopClock();
  await engine.newGame();
  if (sf19Engine.ready) {
    await sf19Engine.newGame().catch(() => {});
  }

  let startFen = START_FEN;
  let customStart = false;
  let resolvedOpening = null;
  if (opening && opening.fen) {
    try {
      const probe = createChess(opening.fen);
      startFen = probe.fen();
      customStart = startFen !== START_FEN;
      resolvedOpening = {
        id: String(opening.id || ''),
        eco: String(opening.eco || ''),
        name: String(opening.name || ''),
        adv: opening.adv === 'black' ? 'black' : (opening.adv === 'white' ? 'white' : null),
        cp: Number.isFinite(Number(opening.cp)) ? Math.round(Number(opening.cp)) : null,
        fen: startFen,
      };
    } catch (_) {}
  }

  state.startFen = startFen;
  state.customStart = customStart;
  state.currentOpening = resolvedOpening;
  state.loadedGameMeta = null;
  state.inspectedTournamentGameIndex = -1;
  state.adjudicationTracker = createAdjudicationTracker();
  state.timelineFens = [startFen];
  state.moveHistory = [];
  state.viewingPly = 0;
  state.repetitionCounts = { [repetitionKey(startFen)]: 1 };
  state.status = { type: 'ongoing', winner: null };
  state.selectedSquare = null;
  state.legalMovesForSelection = [];
  state.pendingPromotion = null;
  state.evalCpWhite = staticEvalWhite(startFen);
  state.sf19EvalCpWhite = null;
  resetLabEvalState(startFen);
  clearLabPositionOverlays({ clearRefutationOffer: true });
  state.hintMove = null;
  state.analysisSnapshot = null;
  state.analysisSnapshotFen = null;
  state.inspectorLines = [];
  state.inspectorDepth = 0;
  state.inspectorNodes = 0;
  state.inspectorNps = 0;
  state.isSelfPlayPaused = false;
  state.engineTurnPaused = false;
  state.isCdbTurnThinking = false;
  state.cdbTurnNotice = '';
  state.cdbHandedOver = false;
  clearPlayLearnRound(true);
  resetCurrentGameEloScratch();

  const tc = TIME_CONTROLS[prefs.timeControl];
  state.whiteTimeRemaining = tc.initialSec;
  state.blackTimeRemaining = tc.initialSec;
  state.whiteBonusAwarded = false;
  state.blackBonusAwarded = false;
  state.boardFlipped = (state.playMode === 'playBlack' || state.playMode === 'playLearnBlack');

  startClockIfNeeded();
  persistAutosave();
  renderAll();
  if (prefs.cdbEvalsEnabled) refreshCdbEvalsForCurrentPosition();

  const firstTurn = createChess(startFen).turn();
  if (sideController(firstTurn) !== 'human') {
    scheduleAutoTurn(150);
  } else if (wantsDualEngineEvals()) {
    triggerLiveAnalysis();
  }
}

async function undoMove() {
  if (!canUndo()) return;
  if (state.playLearnPicks.length > 0) {
    state.playLearnPicks.pop();
    persistAutosave();
    renderAll();
    return;
  }

  syncLiveClock({ forceFreezeAfterSettle: true });
  await stopAllSearches();
  if (isEngineVsEngine()) state.isSelfPlayPaused = true;
  if (!isViewingLive()) branchIfReviewingHistory();

  if (activeEloStyle() === 'freePlay') {
    state.currentGameMetrics.undosUsed += 1;
  }
  state.pendingHumanEvalBeforeStm = null;
  state.pendingHumanMoveUci = null;
  state.pendingHumanExpectedBestUci = null;
  state.pendingHumanStyle = null;
  state.lastKnownBestMoveUci = null;

  const isHumanVsAi =
    state.playMode === 'playWhite' ||
    state.playMode === 'playBlack' ||
    state.playMode === 'humanVsCdbWhite' ||
    isPlayLearnMode();
  const steps = (isHumanVsAi && state.moveHistory.length >= 2 && isHumanTurn()) ? 2 : 1;

  for (let i = 0; i < steps; i++) {
    if (!state.moveHistory.length || state.timelineFens.length <= 1) break;
    state.moveHistory.pop();
    state.timelineFens.pop();
  }

  state.viewingPly = state.moveHistory.length;
  pruneLabEvalHistoryAfterPly(state.viewingPly);
  clearLabPositionOverlays({ clearRefutationOffer: true });
  rebuildRepetitionCounts();
  state.selectedSquare = null;
  state.legalMovesForSelection = [];
  state.hintMove = null;
  state.analysisSnapshot = null;
  state.analysisSnapshotFen = null;
  state.cdbTurnNotice = '';
  state.cdbHandedOver = false;
  state.status = { type: 'ongoing', winner: null };
  clearPlayLearnRound(false);
  state.evalCpWhite = staticEvalWhite(liveFen());
  startClockIfNeeded();
  persistAutosave();
  renderAll();

  if (prefs.cdbEvalsEnabled) refreshCdbEvalsForCurrentPosition();
  if (wantsDualEngineEvals()) {
    triggerLiveAnalysis();
  }
}

function selectPly(ply) {
  const clamped = Math.max(0, Math.min(ply, state.moveHistory.length));
  if (clamped === state.viewingPly) return;
  if (isEngineVsEngine() && !state.isSelfPlayPaused) {
    syncLiveClock({ forceFreezeAfterSettle: true });
    state.isSelfPlayPaused = true;
    stopAllSearches();
  }
  state.viewingPly = clamped;
  clearLabPositionOverlays({ clearRefutationOffer: false });
  state.selectedSquare = null;
  state.legalMovesForSelection = [];
  state.hintMove = null;
  state.playLearnPicks = [];
  state.analysisSnapshot = null;
  state.analysisSnapshotFen = null;
  if (prefs.cdbEvalsEnabled) {
    refreshCdbEvalsForCurrentPosition();
  }
  if (wantsDualEngineEvals()) {
    triggerLiveAnalysis();
  } else {
    state.evalCpWhite = staticEvalWhite(displayedFen());
    state.sf19EvalCpWhite = null;
  }
  persistAutosave();
  renderAll();
}

async function playAnalysisCandidate(line) {
  if (state.isEngineThinking || state.isCdbTurnThinking || state.pendingEngineMove || state.isEvaluatingPlayLearn || state.isEvaluatingPlayLearnUnlimited) return;
  const g = createChess(displayedFen());
  const parsed = parseUci(line.uciMove);
  if (!parsed) return;
  const check = g.move({ from: parsed.from, to: parsed.to, promotion: parsed.promotion });
  if (!check) return;
  if (isEngineVsEngine()) {
    syncLiveClock({ forceFreezeAfterSettle: true });
    state.isSelfPlayPaused = true;
    await stopAllSearches();
  }
  handleUserChosenMove({ from: parsed.from, to: parsed.to, promotion: parsed.promotion });
}

async function loadPositionOrPgn(rawText, { loadedGameMeta = null, keepStatsTab = false } = {}) {
  const parsed = parsePositionOrPgn(rawText);
  if (!parsed) return tr('errParsePgnFen');

  await stopAllSearches();
  stopClock();
  await engine.newGame();
  if (sf19Engine.ready) {
    await sf19Engine.newGame().catch(() => {});
  }

  state.startFen = parsed.startFen;
  state.customStart = parsed.customStart;
  state.currentOpening = parsed.headers?.Opening
    ? { id: '', eco: String(parsed.headers.ECO || ''), name: String(parsed.headers.Opening), fen: parsed.startFen }
    : null;
  state.timelineFens = [parsed.startFen, ...parsed.moves.map((m) => m.fenAfter)];
  state.moveHistory = parsed.moves;
  state.viewingPly = parsed.moves.length;
  resetLabEvalState(state.timelineFens[0] || START_FEN);
  for (let p = 1; p <= state.moveHistory.length; p++) {
    const m = state.moveHistory[p - 1];
    const cp =
      m?.evalCpWhite != null && Number.isFinite(Number(m.evalCpWhite))
        ? Number(m.evalCpWhite)
        : staticEvalWhite(state.timelineFens[p] || START_FEN);
    recordLabEvalForPly(p, cp, m?.evalCpWhite != null ? (m.source || null) : null);
  }
  clearLabPositionOverlays({ clearRefutationOffer: true });
  rebuildRepetitionCounts();

  if (!keepStatsTab) {
    state.inspectedTournamentGameIndex = -1;
  }

  const hdrRes = String(loadedGameMeta?.result || parsed.headers?.Result || '').trim();
  const hdrTerm = String(loadedGameMeta?.termination || parsed.headers?.Termination || '').trim();
  if (loadedGameMeta || (hdrRes && hdrRes !== '*')) {
    state.loadedGameMeta = {
      result: hdrRes || '*',
      termination: hdrTerm || 'normal',
      finalEvalCpWhite: loadedGameMeta?.finalEvalCpWhite ?? null,
      round: loadedGameMeta?.round || parsed.headers?.Round || '',
      whiteName: loadedGameMeta?.whiteName || parsed.headers?.White || '',
      blackName: loadedGameMeta?.blackName || parsed.headers?.Black || '',
      openingName: loadedGameMeta?.openingName || parsed.headers?.Opening || '',
      rawPgn: loadedGameMeta?.rawPgn || String(rawText || '').trim(),
      initialPlyCount: parsed.moves.length,
    };
  } else {
    state.loadedGameMeta = null;
  }

  state.selectedSquare = null;
  state.legalMovesForSelection = [];
  state.hintMove = null;
  state.analysisSnapshot = null;
  state.analysisSnapshotFen = null;
  state.pendingPromotion = null;
  state.isSelfPlayPaused = isEngineVsEngine();
  state.engineTurnPaused = false;
  state.isCdbTurnThinking = false;
  state.cdbTurnNotice = '';
  state.cdbHandedOver = false;
  clearPlayLearnRound(false);
  resetCurrentGameEloScratch();

  const tc = TIME_CONTROLS[prefs.timeControl];
  state.whiteTimeRemaining = tc.initialSec;
  state.blackTimeRemaining = tc.initialSec;
  state.whiteBonusAwarded = false;
  state.blackBonusAwarded = false;

  const finalFen = liveFen();
  evaluateTerminalStatus(finalFen, state.repetitionCounts[repetitionKey(finalFen)] || 1);
  // Apply recorded termination when inspecting an adjudicated or flagged PGN game
  if (state.status.type === 'ongoing' && state.loadedGameMeta && state.loadedGameMeta.result && state.loadedGameMeta.result !== '*') {
    const res = state.loadedGameMeta.result;
    const tKey = classifyTerminationKey(state.loadedGameMeta.termination);
    const winner = res === '1-0' ? 'w' : (res === '0-1' ? 'b' : null);
    if (tKey === 'resign' && winner) state.status = { type: 'adjudicatedResign', winner };
    else if (tKey === 'adjDraw') state.status = { type: 'adjudicatedDraw', winner: null };
    else if (tKey === 'timeout' && winner) state.status = { type: 'timeout', winner };
    else if (tKey === 'threefold') state.status = { type: 'drawThreefold', winner: null };
    else if (tKey === 'fiftyMove') state.status = { type: 'drawFiftyMove', winner: null };
    else if (tKey === 'stalemate') state.status = { type: 'stalemate', winner: null };
    else if (tKey === 'insufficient') state.status = { type: 'drawInsufficient', winner: null };
  }
  state.evalCpWhite = state.loadedGameMeta?.finalEvalCpWhite != null
    ? state.loadedGameMeta.finalEvalCpWhite
    : staticEvalWhite(finalFen);
  state.sf19EvalCpWhite = null;
  startClockIfNeeded();
  persistAutosave();
  renderAll();
  if (prefs.cdbEvalsEnabled) refreshCdbEvalsForCurrentPosition();

  if (wantsDualEngineEvals() && !isGameOver() && (isEngineVsEngine() || isHumanTurn())) {
    triggerLiveAnalysis();
  } else if (!isGameOver() && !isEngineVsEngine() && !isHumanTurn()) {
    scheduleAutoTurn(200);
  }
  return null;
}

// ── Clocks (Monotonic performance.now() wall-clock; Tournament Mode OFF = visual red orientation only!) ──
function isClockRunningNow(chessInstance = null) {
  const tc = TIME_CONTROLS[prefs.timeControl];
  const turn = chessInstance ? chessInstance.turn() : createChess(liveFen()).turn();
  return shouldRunClock({
    tc,
    isGameOver: isGameOver(),
    moveCount: state.moveHistory.length,
    isEngineVsEngine: isEngineVsEngine(),
    isTournamentRunning: isTournamentRunning(),
    isSelfPlayPaused: Boolean(state.isSelfPlayPaused),
    engineTurnPaused: Boolean(state.engineTurnPaused),
    isHumanTurn: sideController(turn) === 'human',
  });
}

function handleClockFlag(flaggedColor) {
  state.status = { type: 'timeout', winner: flaggedColor === 'w' ? 'b' : 'w' };
  stopClock();
  stopAllSearches();
  finalizeCurrentGameIfNeeded();
  persistAutosave();
  if (isTournamentRunning()) onTournamentGameFinished();
  renderAll();
}

function syncLiveClock({ forceFreezeAfterSettle = false } = {}) {
  const tc = TIME_CONTROLS[prefs.timeControl];
  if (!tc || tc.initialSec <= 0) {
    wallClock.freeze();
    return { running: false, flaggedColor: null, elapsedSec: 0 };
  }

  const chess = createChess(liveFen());
  const activeColor = chess.turn();
  const running = isClockRunningNow(chess);
  const enforceFlag = Boolean(prefs.tournamentMode || isTournamentRunning());

  const settled = wallClock.sync({
    activeColor,
    running,
    whiteTimeRemaining: state.whiteTimeRemaining,
    blackTimeRemaining: state.blackTimeRemaining,
    enforceFlag,
  });

  state.whiteTimeRemaining = settled.whiteTimeRemaining;
  state.blackTimeRemaining = settled.blackTimeRemaining;

  if (forceFreezeAfterSettle) {
    wallClock.freeze();
  }

  if (settled.flaggedColor) {
    renderClocks();
    handleClockFlag(settled.flaggedColor);
    return { running: false, flaggedColor: settled.flaggedColor, elapsedSec: settled.elapsedSec };
  }

  return {
    running: forceFreezeAfterSettle ? false : running,
    flaggedColor: null,
    elapsedSec: settled.elapsedSec,
  };
}

function stopClock({ settleBeforeFreeze = false } = {}) {
  if (settleBeforeFreeze) {
    syncLiveClock({ forceFreezeAfterSettle: true });
  } else {
    wallClock.freeze();
  }
  if (clockInterval) {
    clearInterval(clockInterval);
    clockInterval = null;
  }
}

function startClockIfNeeded() {
  if (clockInterval) {
    clearInterval(clockInterval);
    clockInterval = null;
  }
  const tc = TIME_CONTROLS[prefs.timeControl];
  if (!tc || tc.initialSec <= 0) {
    wallClock.freeze();
    return;
  }

  const initialSync = syncLiveClock();
  renderClocks();
  if (initialSync.flaggedColor || isGameOver()) return;

  clockInterval = setInterval(() => {
    const res = syncLiveClock();
    if (res.flaggedColor || !res.running) return;
    clockTickCount = (clockTickCount + 1) % 10;
    if (clockTickCount === 0) persistAutosave();
    renderClocks();
  }, 200);
}

function formatClock(sec) {
  return formatClockSeconds(sec, TIME_CONTROLS[prefs.timeControl]);
}

function exportPgn({ tournamentSpec = null } = {}) {
  const now = new Date();
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
  const engName = `8zChess 8zVC (${getStrengthLabel(prefs.strength)})`;
  const cdbName = `CDB+8zVC (${getStrengthLabel(prefs.strength)})`;
  const spec = tournamentSpec || activeTournamentSpec();

  let whiteName;
  let blackName;
  if (spec && state.tournament) {
    whiteName = getTournamentPlayerName(state.tournament, spec.whiteSide, true);
    blackName = getTournamentPlayerName(state.tournament, spec.blackSide, true);
  } else {
    const nameForSide = (color) => {
      const ctrl = sideController(color);
      if (ctrl === '8zvc') return engName;
      if (ctrl === 'sf19') return getSf19Label();
      if (ctrl === 'cdb-sf19') return `CDB+SF19 (${getSf19Label()})`;
      if (ctrl === 'cdb') return `ChessDB -> ${engName}`;
      return color === 'w' ? tr('playerWhitePgn') : tr('playerBlackPgn');
    };
    whiteName = nameForSide('w');
    blackName = nameForSide('b');
  }

  const { result, termination } = getCurrentResultAndTermination();
  const eventName = spec ? '8zChess TCEC Tournament' : '8zChess Web PWA Game';
  const headers = [
    `[Event "${eventName}"]`,
    '[Site "BD x AI Lab · 8zChess (8zVC C110_CV)"]',
    `[Date "${dateStr}"]`,
  ];
  if (spec) headers.push(`[Round "${spec.round}"]`);
  headers.push(
    `[White "${whiteName}"]`,
    `[Black "${blackName}"]`,
    `[Result "${result}"]`,
    `[TimeControl "${formatPgnTimeControl(TIME_CONTROLS[prefs.timeControl])}"]`
  );
  if (state.currentOpening) {
    if (state.currentOpening.eco) headers.push(`[ECO "${state.currentOpening.eco}"]`);
    if (state.currentOpening.name) headers.push(`[Opening "${state.currentOpening.name}"]`);
  }
  if (state.status.type !== 'ongoing') {
    headers.push(`[Termination "${termination}"]`);
  }
  if (spec) {
    headers.push(`[EngineBackend "${getBackendBadgeLabel()}"]`);
    if (state.tournament && isSf19TournamentMatchup(state.tournament.matchup)) {
      headers.push(`[OpponentEngine "${state.tournament.opponentBackendLabel || getSf19Label()}"]`);
      headers.push('[OpponentLicense "GPL-3.0-only (external UCI)"]');
    }
  }
  if (state.customStart) {
    headers.push('[SetUp "1"]');
    headers.push(`[FEN "${state.startFen}"]`);
  }

  const tokens = [];
  state.moveHistory.forEach((rec, idx) => {
    let moveTok;
    if (rec.color === 'w') moveTok = `${rec.fullmove}. ${rec.san}`;
    else if (idx === 0) moveTok = `${rec.fullmove}... ${rec.san}`;
    else moveTok = rec.san;
    if (spec && rec.evalCpWhite != null) {
      const scStr = Math.abs(rec.evalCpWhite) >= 85000
        ? (rec.evalCpWhite > 0 ? '+M1' : '-M1')
        : `${rec.evalCpWhite >= 0 ? '+' : ''}${(rec.evalCpWhite / 100).toFixed(2)}`;
      const tag = rec.source === 'cdb' ? 'cdb' : (rec.depth || 1);
      const npsPart = rec.nps ? ` nps=${Math.round(rec.nps)}` : '';
      moveTok += ` {[${scStr}/${tag}]${npsPart}}`;
    }
    tokens.push(moveTok);
  });
  tokens.push(result);
  return `${headers.join('\n')}\n\n${tokens.join(' ')}\n`;
}

// ── Board Square Selection & Drag-and-Drop ──
function handleSquareClick(sqName) {
  if (!isHumanTurn()) return;
  const fen = displayedFen();
  const g = createChess(fen);

  if (state.selectedSquare) {
    if (state.selectedSquare === sqName) {
      state.selectedSquare = null;
      state.legalMovesForSelection = [];
      renderBoard();
      return;
    }
    const matching = state.legalMovesForSelection.filter((m) => m.to === sqName);
    if (matching.length > 0) {
      if (matching.length > 1 && matching[0].promotion) {
        openPromotionModal(state.selectedSquare, sqName, g.turn());
        return;
      }
      handleUserChosenMove({ from: matching[0].from, to: matching[0].to, promotion: matching[0].promotion });
      return;
    }
  }

  const piece = g.get(sqName);
  if (piece && piece.color === g.turn()) {
    state.selectedSquare = sqName;
    state.legalMovesForSelection = g.moves({ square: sqName, verbose: true });
    renderBoard();
  } else {
    state.selectedSquare = null;
    state.legalMovesForSelection = [];
    renderBoard();
  }
}

function openPromotionModal(from, to, color) {
  state.pendingPromotion = { from, to, color };
  const grid = byId('promoGrid');
  grid.innerHTML = '';
  const pieces = [
    { type: 'q', label: tr('queen') },
    { type: 'r', label: tr('rook') },
    { type: 'b', label: tr('bishop') },
    { type: 'n', label: tr('knight') },
  ];
  for (const p of pieces) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'promo-btn';
    btn.innerHTML = `<span class="promo-piece">${getPieceSvg(color, p.type)}</span><span>${p.label}</span>`;
    btn.addEventListener('click', () => {
      const pending = state.pendingPromotion;
      state.pendingPromotion = null;
      byId('modalPromotion').close();
      if (pending) {
        handleUserChosenMove({ from: pending.from, to: pending.to, promotion: p.type });
      }
    });
    grid.appendChild(btn);
  }
  byId('promoTitle').textContent = tr('promoteTitle');
  byId('modalPromotion').querySelector('.modal-close').textContent = tr('cancel');
  byId('modalPromotion').showModal();
}

// Unified pointer drag-and-drop + click handler on the board
let dragCtx = null;

function squareFromPoint(clientX, clientY) {
  const frame = byId('boardFrame');
  const rect = frame.getBoundingClientRect();
  if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
    return null;
  }
  const colIdx = Math.min(7, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * 8)));
  const rowIdx = Math.min(7, Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * 8)));
  const rank = state.boardFlipped ? rowIdx : (7 - rowIdx);
  const file = state.boardFlipped ? (7 - colIdx) : colIdx;
  return `${FILES[file]}${rank + 1}`;
}

function cleanupDrag() {
  if (!dragCtx) return;
  if (dragCtx.ghost) dragCtx.ghost.remove();
  if (dragCtx.sourceEl) dragCtx.sourceEl.classList.remove('is-dragging');
  dragCtx = null;
}

function setupBoardPointerEvents() {
  const grid = byId('boardGrid');

  grid.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (!isHumanTurn()) return;
    const sqEl = e.target.closest('.sq');
    if (!sqEl) return;
    const sqName = sqEl.dataset.sq;
    const g = createChess(displayedFen());
    const piece = g.get(sqName);

    // If tapping a destination square of an already selected piece, let pointerup/click handle it cleanly
    if (state.selectedSquare && state.legalMovesForSelection.some((m) => m.to === sqName)) {
      return;
    }

    if (piece && piece.color === g.turn()) {
      const sqRect = sqEl.getBoundingClientRect();
      dragCtx = {
        pointerId: e.pointerId,
        fromSq: sqName,
        piece,
        startX: e.clientX,
        startY: e.clientY,
        sqSize: sqRect.width,
        dragging: false,
        ghost: null,
        sourceEl: sqEl,
        legalMoves: g.moves({ square: sqName, verbose: true }),
      };
      try { grid.setPointerCapture(e.pointerId); } catch (_) {}
    }
  });

  grid.addEventListener('pointermove', (e) => {
    if (!dragCtx || e.pointerId !== dragCtx.pointerId) return;
    const dist = Math.hypot(e.clientX - dragCtx.startX, e.clientY - dragCtx.startY);
    if (!dragCtx.dragging && dist >= 6) {
      dragCtx.dragging = true;
      state.selectedSquare = dragCtx.fromSq;
      state.legalMovesForSelection = dragCtx.legalMoves;
      renderBoard();
      const freshSource = grid.querySelector(`.sq[data-sq="${dragCtx.fromSq}"]`);
      if (freshSource) {
        freshSource.classList.add('is-dragging');
        dragCtx.sourceEl = freshSource;
      }
      const ghost = document.createElement('div');
      ghost.className = 'drag-ghost';
      ghost.style.width = `${dragCtx.sqSize * 0.96}px`;
      ghost.style.height = `${dragCtx.sqSize * 0.96}px`;
      ghost.innerHTML = getPieceSvg(dragCtx.piece.color, dragCtx.piece.type);
      document.body.appendChild(ghost);
      dragCtx.ghost = ghost;
    }
    if (dragCtx.dragging && dragCtx.ghost) {
      dragCtx.ghost.style.left = `${e.clientX}px`;
      dragCtx.ghost.style.top = `${e.clientY}px`;
    }
  });

  const finishPointer = (e) => {
    if (!dragCtx || e.pointerId !== dragCtx.pointerId) return;
    const ctx = dragCtx;
    const wasDragging = ctx.dragging;
    const targetSq = squareFromPoint(e.clientX, e.clientY);
    cleanupDrag();

    if (wasDragging) {
      if (targetSq && targetSq !== ctx.fromSq) {
        const matching = ctx.legalMoves.filter((m) => m.to === targetSq);
        if (matching.length > 0) {
          if (matching.length > 1 && matching[0].promotion) {
            openPromotionModal(ctx.fromSq, targetSq, ctx.piece.color);
          } else {
            handleUserChosenMove({ from: matching[0].from, to: matching[0].to, promotion: matching[0].promotion });
          }
          return;
        }
      }
      // Dropped outside legal squares -> keep selected or clear
      state.selectedSquare = null;
      state.legalMovesForSelection = [];
      renderBoard();
    } else {
      // Short click on own piece
      handleSquareClick(ctx.fromSq);
    }
  };

  grid.addEventListener('pointerup', finishPointer);
  grid.addEventListener('pointercancel', () => cleanupDrag());

  grid.addEventListener('click', (e) => {
    // Only handle clicks on empty/enemy squares or destination squares (own-piece clicks handled by pointerup)
    const sqEl = e.target.closest('.sq');
    if (!sqEl) return;
    const sqName = sqEl.dataset.sq;
    const g = createChess(displayedFen());
    const piece = g.get(sqName);
    if (piece && piece.color === g.turn() && !state.legalMovesForSelection.some((m) => m.to === sqName)) {
      return;
    }
    handleSquareClick(sqName);
  });
}

// ── Rendering Functions ──
function renderHeader() {
  document.documentElement.lang = prefs.lang;
  document.documentElement.dataset.lang = prefs.lang;
  document.body.dataset.boardTheme = prefs.boardTheme;
  document.title = tr('pageTitle');

  const sub = byId('brandSubtitle');
  if (state.engineState === 'downloading') {
    sub.textContent = tr('appSubtitleLoading', { pct: state.downloadPct, mb: state.downloadLoadedMb });
  } else if (state.engineState === 'loading-cache') {
    sub.textContent = tr('appSubtitleCache');
  } else if (state.engineState === 'error') {
    sub.textContent = tr('appSubtitleError');
  } else {
    sub.textContent = tr('appSubtitleReady', {
      strength: getStrengthLabel(prefs.strength),
      tc: TIME_CONTROLS[prefs.timeControl].label,
      backend: getBackendBadgeLabel(),
    });
  }

  const evalPill = byId('evalPill');
  const sf19Pill = byId('evalSf19Pill');
  const isSf19Mode = isSf19TournamentMatchup(state.playMode);
  const z8ScoreStr = formatScore(state.evalCpWhite, prefs.evalFormat);
  if (isSf19Mode) {
    evalPill.textContent = `8zVC: ${z8ScoreStr}`;
    evalPill.classList.add('is-dual');
    evalPill.classList.toggle('is-black-adv', state.evalCpWhite < 0);
    evalPill.title = `8zVC: ${z8ScoreStr}`;
    if (sf19Pill) {
      const hasSf19Eval = state.sf19EvalCpWhite !== null && Number.isFinite(Number(state.sf19EvalCpWhite));
      const sfStr = hasSf19Eval ? formatScore(state.sf19EvalCpWhite, prefs.evalFormat) : '—';
      sf19Pill.textContent = `SF19: ${sfStr}`;
      sf19Pill.title = `Stockfish 19: ${sfStr}`;
      sf19Pill.hidden = false;
    }
  } else {
    evalPill.textContent = z8ScoreStr;
    evalPill.classList.remove('is-dual');
    evalPill.classList.toggle('is-black-adv', state.evalCpWhite < 0);
    evalPill.title = tr('evalPillTitle');
    if (sf19Pill) sf19Pill.hidden = true;
  }

  byId('btnBrandSettings').setAttribute('aria-label', tr('brandAria'));
  byId('btnFlip').setAttribute('aria-label', tr('flipBoard'));
  byId('btnFlip').title = tr('flipBoard');
  byId('btnInfo').setAttribute('aria-label', tr('settingsAbout'));
  byId('btnInfo').title = tr('settingsAbout');
  const footerBuiltOn = byId('footerBuiltOnLabel');
  if (footerBuiltOn) footerBuiltOn.textContent = tr('footerBuiltOn');
  const footerSf19 = byId('footerSf19License');
  if (footerSf19) footerSf19.textContent = tr('footerSf19License');
}

function renderNnueBanner() {
  const banner = byId('nnueBanner');
  const txt = byId('nnueBannerText');
  const pct = byId('nnueBannerPct');
  const fill = byId('nnueProgressFill');

  banner.classList.remove('is-ready', 'is-error');
  if (state.engineState === 'downloading') {
    banner.hidden = false;
    if (state.downloadPct >= 99) {
      txt.textContent = tr('nnueDecompressing');
      pct.textContent = '100 %';
      fill.style.width = '100%';
    } else {
      txt.textContent = tr('nnueDownloading', {
        loaded: state.downloadLoadedMb,
        total: state.downloadTotalMb,
        pct: state.downloadPct,
      });
      pct.textContent = `${state.downloadPct} %`;
      fill.style.width = `${state.downloadPct}%`;
    }
  } else if (state.engineState === 'loading-cache') {
    banner.hidden = false;
    txt.textContent = tr('appSubtitleCache');
    pct.textContent = tr('badgeCache');
    fill.style.width = '100%';
  } else if (state.engineState === 'ready') {
    const rt = state.engineRuntime || engine.getRuntimeInfo();
    banner.classList.add('is-ready');
    if (rt.backend === 'omen-native') {
      txt.textContent = tr('nnueReadyOmen', { simd: rt.simd, threads: rt.threads, hash: rt.hashMB });
      pct.textContent = `${rt.threads}T · ${rt.hashMB} MB`;
    } else {
      const bLbl = getBackendBadgeLabel(rt);
      txt.textContent = state.engineCached
        ? tr('nnueReadyCached', { backend: bLbl, hash: rt.hashMB })
        : tr('nnueReadyFresh', { backend: bLbl, hash: rt.hashMB });
      pct.textContent = `${rt.threads}T · ${rt.hashMB} MB`;
    }
    fill.style.width = '100%';
  } else if (state.engineState === 'error') {
    banner.hidden = false;
    banner.classList.add('is-error');
    txt.textContent = state.engineError || tr('appSubtitleError');
    pct.textContent = tr('badgeErr');
    fill.style.width = '0%';
  }
}

function renderSwUpdateBanner() {
  const banner = byId('swUpdateBanner');
  if (!banner) return;
  const show = state.swUpdatePending && !state.swUpdateDismissed;
  banner.hidden = !show;
  if (!show) return;
  const txt = byId('swUpdateText');
  if (txt) txt.textContent = `🔄 ${tr('swUpdateNotice')}`;
  const btn = byId('btnSwUpdateApply');
  if (btn) btn.textContent = tr('swUpdateApplyBtn');
}

function renderTournamentBar() {
  const bar = byId('tournamentBar');
  if (!bar) return;
  const tourn = state.tournament;
  if (!tourn) {
    bar.hidden = true;
    return;
  }

  bar.hidden = false;
  const stats = computeTournamentStats(tourn);
  const isDone = tourn.status === 'completed';
  const isPaused = tourn.status === 'paused';
  bar.classList.toggle('is-done', isDone);

  const baseMatchupLbl = getTournamentMatchupLabel(tourn.matchup);
  const matchupLbl = isSf19TournamentMatchup(tourn.matchup)
    ? `${baseMatchupLbl} (${tourn.opponentBackendLabel || getSf19Label()})`
    : baseMatchupLbl;
  const curGameNum = Math.min(tourn.totalGames, stats.completed + 1);
  const titleEl = byId('tournBarTitle');
  if (isDone) {
    titleEl.textContent = tr('tournBarDone', { done: stats.completed, total: stats.totalGames, matchup: matchupLbl });
  } else if (isPaused) {
    titleEl.textContent = tr('tournBarPaused', { done: stats.completed, total: stats.totalGames, matchup: matchupLbl });
  } else {
    titleEl.textContent = tr('tournBarTitle', { cur: curGameNum, total: stats.totalGames, matchup: matchupLbl });
  }

  const scoreEl = byId('tournBarScore');
  scoreEl.textContent = `+${stats.winsA} =${stats.draws} -${stats.lossesA} · Ptnml [${stats.ptnml.join(',')}] · ΔElo ${stats.eloStr}`;

  const opEl = byId('tournBarOpening');
  const spec = activeTournamentSpec() || getGameSpecForIndex(tourn, Math.min(tourn.totalGames - 1, stats.completed));
  if (state.tournamentWaitingNext) {
    opEl.textContent = tr('tournBarNext');
  } else if (spec?.opening) {
    const advTag = spec.opening.adv === 'white'
      ? `[${tr('tournAdvWhite')}] `
      : (spec.opening.adv === 'black' ? `[${tr('tournAdvBlack')}] ` : '');
    opEl.textContent = `R${spec.round} · ${advTag}${spec.opening.eco} ${spec.opening.name}`;
  } else {
    opEl.textContent = '';
  }

  const btnStats = byId('btnTournToggleStats');
  const btnPR = byId('btnTournPauseResume');
  const btnExp = byId('btnTournExportPgn');
  const btnMd = byId('btnTournExportMd');
  const btnStop = byId('btnTournStopClear');
  if (btnStats) {
    btnStats.disabled = false;
    const isOpen = state.activePanelTab === 'stats';
    btnStats.textContent = isOpen ? tr('tournBoardBtn') : tr('tournStatsBtn');
    btnStats.classList.toggle('is-active', isOpen);
    btnStats.setAttribute('aria-pressed', String(isOpen));
  }
  btnPR.hidden = isDone;
  btnPR.textContent = isPaused ? tr('tournResumeBtn') : `⏸ ${tr('pause')}`;
  btnExp.disabled = stats.completed === 0;
  btnExp.textContent = `${tr('tournExportShort')} (${stats.completed})`;
  if (btnMd) {
    btnMd.disabled = stats.completed === 0;
    btnMd.textContent = tr('tournMdShort');
    btnMd.title = tr('tournMdTooltip');
  }
  btnStop.textContent = isDone ? tr('tournClearBtn') : tr('tournStopBtn');
}

function fmtLocaleNum(val, decimals = 1) {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  const s = Number(val).toFixed(decimals);
  return prefs.lang === 'sl' ? s.replace('.', ',') : s;
}

function fmtLocaleScore(val) {
  const n = Number(val) || 0;
  const s = Number.isInteger(n) ? `${n}.0` : n.toFixed(1);
  return prefs.lang === 'sl' ? s.replace('.', ',') : s;
}

function shortResultLabel(res) {
  if (res === '1/2-1/2') return '½';
  if (res === '1-0' || res === '0-1') return res;
  return '—';
}

// ── 8zChess Lab RHPi Features UI & Actions (v1.9.5) ──
function renderLabToolsBar() {
  const bar = byId('labToolsBar');
  if (!bar) return;
  const f = prefs.labFeatures || DEFAULT_LAB_FEATURES;
  const btnThreat = byId('btnLabThreat');
  const btnXray = byId('btnLabXray');
  const btnMistakes = byId('btnLabMistakes');
  const btnSpar = byId('btnLabSpar');

  if (btnThreat) {
    btnThreat.hidden = !f.prophylaxisThreat;
    btnThreat.textContent = state.labThreatState.searching ? tr('labBtnThreatSearching') : tr('labBtnThreat');
    btnThreat.classList.toggle('is-active', Boolean(state.labThreatState.from && state.labThreatState.to));
    btnThreat.disabled = state.labThreatState.searching || state.isEngineThinking || state.isCdbTurnThinking;
  }
  if (btnXray) {
    btnXray.hidden = false;
    btnXray.textContent = tr('labBtnXray');
    btnXray.classList.toggle('is-active', Boolean(f.chessXray));
    btnXray.setAttribute('aria-pressed', String(Boolean(f.chessXray)));
  }
  if (btnMistakes) {
    const count = loadMistakeVault().length;
    btnMistakes.hidden = !f.mistakeVault;
    btnMistakes.textContent = tr('labBtnMistakes', { n: count });
  }
  if (btnSpar) {
    btnSpar.hidden = !f.sparFromHere;
    btnSpar.textContent = tr('labBtnSpar');
    btnSpar.disabled = state.isEngineThinking || state.isCdbTurnThinking;
  }
  bar.hidden = false;
}

function startRefutationPlayback() {
  const offer = state.labRefutationOffer;
  if (!offer) return;
  stopRefutationPlayback();
  const fresh = classifyRefutation({
    fenBefore: offer.fenBefore,
    badMoveUci: offer.badMoveUci,
    refutationPvUcis: offer.pvUcis,
    evalLossCp: offer.evalLossCp,
    finalScoreWhite: offer.finalScoreWhite,
    lang: prefs.lang,
    createChess,
  });
  if (!fresh || !fresh.pvSteps?.length) return;
  offer.analysis = fresh;
  state.labRefutationPlayback = {
    offer,
    steps: fresh.pvSteps,
    stepIdx: 0,
  };
  renderBoard();
  renderBoardOverlays();
  renderInspector();

  if (fresh.pvSteps.length > 1) {
    labRefuteTimer = setInterval(() => {
      if (!state.labRefutationPlayback) {
        clearInterval(labRefuteTimer);
        labRefuteTimer = null;
        return;
      }
      if (state.labRefutationPlayback.stepIdx < state.labRefutationPlayback.steps.length - 1) {
        state.labRefutationPlayback.stepIdx += 1;
        renderBoard();
        renderBoardOverlays();
        renderInspector();
      } else {
        clearInterval(labRefuteTimer);
        labRefuteTimer = null;
      }
    }, 950);
  }
}

async function requestProphylaxisThreat() {
  if (!prefs.labFeatures?.prophylaxisThreat) return;
  if (state.isEngineThinking || state.isCdbTurnThinking) return;
  const fen = displayedFen();
  const fk = fenCacheKey(fen);

  if (state.labThreatState.fenKey === fk && state.labThreatState.from && state.labThreatState.to) {
    state.labThreatState = { fenKey: '', searching: false, from: null, to: null, san: '', scoreCpWhite: null, notice: '' };
    renderAll();
    return;
  }

  const nullRes = buildNullMoveFen(fen, createChess);
  if (!nullRes.ok) {
    state.labThreatState = {
      fenKey: fk,
      searching: false,
      from: null,
      to: null,
      san: '',
      scoreCpWhite: null,
      notice: nullRes.reason === 'in_check' ? tr('labThreatInCheck') : tr('labThreatNone'),
    };
    renderAll();
    return;
  }

  const runId = ++searchRunId;
  stopAnalysisTimer();
  state.isAnalyzing = false;
  state.labThreatState = { fenKey: fk, searching: true, from: null, to: null, san: '', scoreCpWhite: null, notice: '' };
  renderLabToolsBar();
  try {
    const res = await engine.search({
      fen: nullRes.fen,
      historyUci: [],
      customStart: true,
      multiPv: 1,
      movetime: 450,
    });
    if (runId !== searchRunId) return;
    const top = res?.snapshot?.lines?.[0];
    if (!res?.aborted && top) {
      state.labThreatState = {
        fenKey: fk,
        searching: false,
        from: top.from,
        to: top.to,
        san: top.sanMove || top.uciMove,
        scoreCpWhite: top.scoreCpWhite,
        notice: tr('labThreatFound', {
          san: top.sanMove || top.uciMove,
          score: formatScore(top.scoreCpWhite, prefs.evalFormat),
        }),
      };
    } else {
      state.labThreatState = {
        fenKey: fk,
        searching: false,
        from: null,
        to: null,
        san: '',
        scoreCpWhite: null,
        notice: tr('labThreatNone'),
      };
    }
    renderAll();
  } catch (_) {
    if (runId !== searchRunId) return;
    state.labThreatState = { fenKey: fk, searching: false, from: null, to: null, san: '', scoreCpWhite: null, notice: tr('labThreatNone') };
    renderAll();
  }
}

async function handleIntuitionGuess(guess) {
  const fen = displayedFen();
  const fk = fenCacheKey(fen);
  let topLines = [];
  if (
    state.analysisSnapshot &&
    state.analysisSnapshotFen &&
    fenCacheKey(state.analysisSnapshotFen) === fk &&
    state.analysisSnapshot.lines?.length >= 2
  ) {
    topLines = state.analysisSnapshot.lines.slice(0, 2);
  } else if (state.inspectorLines?.length >= 2 && isViewingLive()) {
    topLines = state.inspectorLines.slice(0, 2);
  } else {
    const runId = ++searchRunId;
    try {
      const res = await engine.search({
        fen,
        historyUci: state.customStart ? [] : state.moveHistory.slice(0, state.viewingPly).map((m) => m.uci),
        customStart: state.customStart,
        multiPv: 2,
        movetime: 450,
      });
      if (runId !== searchRunId) return;
      topLines = res?.snapshot?.lines?.slice(0, 2) || [];
    } catch (_) {
      topLines = [];
    }
  }
  const ev = evaluateIntuitionCompass({ guess, topLines });
  const stats = recordIntuitionResult(ev.hit);
  state.labIntuitionState = { fenKey: fk, result: { ...ev, stats } };
  renderInspector();
}

async function sparFromPosition(targetFen) {
  const cleanFen = String(targetFen || displayedFen()).trim();
  if (!cleanFen) return;
  let turn = 'w';
  try {
    turn = createChess(cleanFen).turn();
  } catch (_) {
    return;
  }
  if (isTournamentRunning()) {
    await toggleTournamentPauseResume();
  }
  state.playMode = turn === 'w' ? 'playWhite' : 'playBlack';
  state.activePanelTab = 'moves';
  syncRightColumnStatsLayout();
  await resetGame({
    opening: { id: 'SPAR', eco: '', name: '', fen: cleanFen },
    preserveTournament: true,
  });
}

function openMistakesModal() {
  renderMistakesModal();
  byId('modalMistakes')?.showModal();
}

function renderMistakesModal() {
  const titleEl = byId('mistakesTitle');
  const listEl = byId('mistakesList');
  const clearBtn = byId('btnClearMistakes');
  if (titleEl) titleEl.textContent = tr('labVaultTitle');
  if (byId('modalMistakes')?.querySelector('.modal-close')) {
    byId('modalMistakes').querySelector('.modal-close').textContent = tr('close');
  }
  if (clearBtn) clearBtn.textContent = tr('labVaultClearAll');
  if (!listEl) return;

  const items = loadMistakeVault();
  if (clearBtn) clearBtn.disabled = items.length === 0;
  listEl.innerHTML = '';
  if (!items.length) {
    listEl.innerHTML = `<div class="inspector-empty">${tr('labVaultEmpty')}</div>`;
    return;
  }

  for (const item of items) {
    const card = document.createElement('div');
    card.className = `mistake-item ${item.solved ? 'is-solved' : ''}`.trim();
    const head = document.createElement('div');
    head.className = 'mistake-item-head';
    const lhs = document.createElement('span');
    lhs.textContent = tr('labVaultLoss', {
      cp: item.evalLossCp,
      played: item.playedSan || item.playedUci,
      best: item.bestSan || item.bestUci || '—',
    });
    const rhs = document.createElement('span');
    rhs.textContent = item.solved ? tr('labVaultSolved') : '';
    head.append(lhs, rhs);

    const sub = document.createElement('div');
    sub.className = 'mistake-item-sub';
    sub.textContent = item.reason || item.fen;

    const acts = document.createElement('div');
    acts.className = 'lab-card-actions';

    const btnRetry = document.createElement('button');
    btnRetry.type = 'button';
    btnRetry.className = 'tourn-btn is-green';
    btnRetry.textContent = tr('labVaultRetry');
    btnRetry.addEventListener('click', async () => {
      byId('modalMistakes')?.close();
      await sparFromPosition(item.fen);
    });

    const btnSolve = document.createElement('button');
    btnSolve.type = 'button';
    btnSolve.className = 'tourn-btn is-cyan';
    btnSolve.textContent = item.solved ? tr('labVaultSolved') : tr('labVaultMarkSolved');
    btnSolve.addEventListener('click', () => {
      setMistakeSolved(item.id, !item.solved);
      renderMistakesModal();
      renderLabToolsBar();
    });

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'tourn-btn is-red';
    btnDel.textContent = tr('labVaultDelete');
    btnDel.addEventListener('click', () => {
      deleteMistakeEntry(item.id);
      renderMistakesModal();
      renderLabToolsBar();
    });

    acts.append(btnRetry, btnSolve, btnDel);
    card.append(head, sub, acts);
    listEl.appendChild(card);
  }
}

function mergeTournamentPgnTexts(pgnTexts) {
  const merged = mergeTournamentPgns(pgnTexts, {
    parsePositionOrPgn,
    tcecOpenings: TCEC_OPENINGS,
    createTournament,
    recordTournamentGame,
  });
  if (!merged) {
    state.labMergeToast = tr('labMergeErr');
    renderInspector();
    return null;
  }
  state.tournament = merged;
  state.tournamentGameIndex = -1;
  state.inspectedTournamentGameIndex = -1;
  state.activePanelTab = 'stats';
  lastStatsOverlayRenderKey = '';
  saveTournamentState(merged);
  const st = computeTournamentStats(merged);
  state.labMergeToast = tr('labMergeDone', {
    files: Array.isArray(pgnTexts) ? pgnTexts.length : 1,
    games: st.completed,
    pairs: st.completedPairs,
  });
  renderAll();
  return merged;
}

let evalGraphClipSeq = 0;

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v != null) el.setAttribute(k, String(v));
  }
  return el;
}

function buildEvalGraphCard() {
  if (!prefs.labFeatures?.analysisCockpit || state.moveHistory.length < 2) return null;
  const totalPlies = state.moveHistory.length;

  const model = buildEvalGraphModel({
    totalPlies,
    viewingPly: state.viewingPly,
    labEvalHistory: state.labEvalHistory,
    labEvalHistoryBySource: state.labEvalHistoryBySource,
    fallbackEvalAtPly: (p) => staticEvalWhite(state.timelineFens[p] || START_FEN),
    evalRatioFn: whiteEvalRatio,
    width: 1000,
    height: 104,
    padY: 6,
  });

  const card = document.createElement('div');
  card.className = 'eval-graph-card';

  const head = document.createElement('div');
  head.className = 'eval-graph-head';

  const headLeft = document.createElement('div');
  headLeft.className = 'eval-graph-head-left';

  const ttl = document.createElement('span');
  ttl.textContent = tr('labEvalGraphTitle');
  headLeft.append(ttl);

  if (model.isDualEngine) {
    const legend = document.createElement('span');
    legend.className = 'eval-graph-legend';

    const leg8z = document.createElement('span');
    leg8z.className = 'eval-graph-legend-item';
    leg8z.dataset.evalSeries = '8zvc';
    leg8z.textContent = '● 8zVC';

    const legSf = document.createElement('span');
    legSf.className = 'eval-graph-legend-item';
    legSf.dataset.evalSeries = 'sf19';
    legSf.textContent = '● SF19';

    legend.append(leg8z, legSf);
    headLeft.append(legend);
  }

  const curVal = document.createElement('span');
  const curCp = Number.isFinite(model.cursor?.cp)
    ? model.cursor.cp
    : (state.labEvalHistory[state.viewingPly] ?? state.evalCpWhite ?? 0);
  curVal.textContent = `Ply ${state.viewingPly}/${totalPlies} · ${formatScore(curCp, prefs.evalFormat)}`;
  head.append(headLeft, curVal);

  const stage = document.createElement('div');
  stage.className = 'eval-graph-stage';

  const clipUid = ++evalGraphClipSeq;
  const clipAboveId = `eval-clip-above-${clipUid}`;
  const clipBelowId = `eval-clip-below-${clipUid}`;

  const svg = createSvgEl('svg', {
    viewBox: `0 0 ${model.width} ${model.height}`,
    preserveAspectRatio: 'none',
    class: 'eval-graph-svg',
    role: 'img',
    'aria-label': tr('labEvalGraphTitle'),
  });

  const defs = createSvgEl('defs');
  const clipAbove = createSvgEl('clipPath', { id: clipAboveId });
  clipAbove.append(
    createSvgEl('rect', {
      x: 0,
      y: 0,
      width: model.width,
      height: model.refs.zero.y.toFixed(2),
    })
  );
  const clipBelow = createSvgEl('clipPath', { id: clipBelowId });
  clipBelow.append(
    createSvgEl('rect', {
      x: 0,
      y: model.refs.zero.y.toFixed(2),
      width: model.width,
      height: (model.height - model.refs.zero.y).toFixed(2),
    })
  );
  defs.append(clipAbove, clipBelow);
  svg.append(defs);

  // Subtle positive/negative translucent fills above & below 0.00
  for (const s of model.series) {
    if (!s.areaPath) continue;
    const fillModifier = model.isDualEngine ? ' is-dual' : '';
    svg.append(
      createSvgEl('path', {
        d: s.areaPath,
        'clip-path': `url(#${clipAboveId})`,
        class: `eval-svg-fill-above${fillModifier}`,
        'data-eval-series': s.id,
      }),
      createSvgEl('path', {
        d: s.areaPath,
        'clip-path': `url(#${clipBelowId})`,
        class: `eval-svg-fill-below${fillModifier}`,
        'data-eval-series': s.id,
      })
    );
  }

  // Subtle +5 / -5 reference lines and dashed 0.00 center line
  for (const ref of [model.refs.plus5, model.refs.minus5]) {
    svg.append(
      createSvgEl('line', {
        x1: 0,
        y1: ref.y.toFixed(2),
        x2: model.width,
        y2: ref.y.toFixed(2),
        class: 'eval-svg-ref-line',
        'vector-effect': 'non-scaling-stroke',
      })
    );
  }
  svg.append(
    createSvgEl('line', {
      x1: 0,
      y1: model.refs.zero.y.toFixed(2),
      x2: model.width,
      y2: model.refs.zero.y.toFixed(2),
      class: 'eval-svg-zero-line',
      'vector-effect': 'non-scaling-stroke',
    })
  );

  // Smooth monotone curves (1 green curve or 2 separate 8zVC + SF19 curves)
  for (const s of model.series) {
    if (!s.linePath) continue;
    svg.append(
      createSvgEl('path', {
        d: s.linePath,
        fill: 'none',
        stroke: s.color,
        'stroke-width': model.isDualEngine ? '1.9' : '2.1',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'vector-effect': 'non-scaling-stroke',
        class: 'eval-svg-curve',
        'data-eval-series': s.id,
      })
    );
  }

  stage.append(svg);

  // Non-stretched crisp HTML labels for +5 and -5
  for (const ref of [model.refs.plus5, model.refs.minus5]) {
    const lbl = document.createElement('span');
    lbl.className = 'eval-graph-ref-label';
    lbl.textContent = ref.label;
    lbl.style.top = `${ref.yPct.toFixed(2)}%`;
    stage.append(lbl);
  }

  // Non-stretched dot for single-point engine series
  for (const s of model.series) {
    if (!s.isSinglePoint || !s.points[0]) continue;
    const pt = s.points[0];
    const sDot = document.createElement('span');
    sDot.className = 'eval-graph-series-dot';
    sDot.dataset.evalSeries = s.id;
    sDot.style.left = `${pt.xPct.toFixed(3)}%`;
    sDot.style.top = `${pt.yPct.toFixed(3)}%`;
    stage.append(sDot);
  }

  // Vertical cursor line + perfectly circular non-stretched viewingPly marker
  const cursorLine = document.createElement('span');
  cursorLine.className = 'eval-graph-cursor-line';
  cursorLine.style.left = `${model.cursor.xPct.toFixed(3)}%`;

  const dot = document.createElement('span');
  dot.className = 'eval-graph-dot';
  dot.dataset.evalSeries = model.cursor.source || 'combined';
  dot.style.left = `${model.cursor.xPct.toFixed(3)}%`;
  dot.style.top = `${model.cursor.yPct.toFixed(3)}%`;

  stage.append(cursorLine, dot);

  stage.addEventListener('click', (e) => {
    const rect = stage.getBoundingClientRect();
    if (!rect.width) return;
    const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetPly = Math.round(frac * totalPlies);
    selectPly(targetPly);
  });

  card.append(head, stage);
  return card;
}

function buildLabInspectorCardsFragment() {
  const frag = document.createDocumentFragment();
  const f = prefs.labFeatures || DEFAULT_LAB_FEATURES;
  const curFk = fenCacheKey(displayedFen());

  // 1. Refutation ("Why NOT this move?") Card
  if (f.refuteExplain && state.labRefutationOffer) {
    const offer = state.labRefutationOffer;
    const pb = state.labRefutationPlayback;
    const card = document.createElement('div');
    card.className = 'lab-card is-warn';
    const head = document.createElement('div');
    head.className = 'lab-card-head';
    const title = document.createElement('span');
    title.className = 'lab-card-title';
    title.textContent = pb
      ? `❓ ${offer.analysis?.title || offer.badMoveSan}`
      : tr('labBtnWhyNot', { san: offer.badMoveSan });
    head.appendChild(title);

    const acts = document.createElement('div');
    acts.className = 'lab-card-actions';
    if (!pb) {
      const btnPlay = document.createElement('button');
      btnPlay.type = 'button';
      btnPlay.id = 'btnLabWhyNotPlay';
      btnPlay.className = 'tourn-btn is-red';
      btnPlay.textContent = tr('labBtnWhyNot', { san: offer.badMoveSan });
      btnPlay.addEventListener('click', startRefutationPlayback);
      acts.appendChild(btnPlay);
    } else {
      const btnClose = document.createElement('button');
      btnClose.type = 'button';
      btnClose.id = 'btnLabWhyNotClose';
      btnClose.className = 'tourn-btn is-amber';
      btnClose.textContent = tr('labBtnWhyNotClose');
      btnClose.addEventListener('click', () => stopRefutationPlayback({ rerender: true }));
      acts.appendChild(btnClose);
    }
    head.appendChild(acts);
    card.appendChild(head);

    if (pb && offer.analysis) {
      const body = document.createElement('div');
      body.className = 'lab-card-body';
      body.textContent = offer.analysis.explanation;
      card.appendChild(body);
    }
    frag.appendChild(card);
  }

  // 2. Socratic Coach 3-step progressive card
  if (f.socraticCoach && state.labSocraticState && state.labSocraticState.fenKey === curFk && state.labSocraticState.hint) {
    const h = state.labSocraticState.hint;
    const card = document.createElement('div');
    card.className = 'lab-card';
    const head = document.createElement('div');
    head.className = 'lab-card-head';
    const ttl = document.createElement('span');
    ttl.className = 'lab-card-title';
    ttl.textContent = h.badge;
    const btnNext = document.createElement('button');
    btnNext.type = 'button';
    btnNext.className = 'tourn-btn is-cyan';
    btnNext.textContent = h.step < 3 ? `→ ${h.step + 1}/3` : '✕';
    btnNext.addEventListener('click', () => requestOrStopHint());
    head.append(ttl, btnNext);
    const body = document.createElement('div');
    body.className = 'lab-card-body';
    body.textContent = h.text;
    card.append(head, body);
    frag.appendChild(card);
  }

  // 3. 10-Second Intuition Compass (in Play & Learn mode)
  if (f.intuitionCompass && isPlayLearnMode() && isHumanTurn() && !isGameOver()) {
    const card = document.createElement('div');
    card.className = 'lab-card is-gold';
    const res = state.labIntuitionState.fenKey === curFk ? state.labIntuitionState.result : null;
    if (!res) {
      const st = loadIntuitionStats();
      const head = document.createElement('div');
      head.className = 'lab-card-head';
      const ttl = document.createElement('span');
      ttl.className = 'lab-card-title';
      const pctTxt = st.total > 0 ? ` · ${Math.round((st.hits / st.total) * 100)}% (${st.hits}/${st.total})` : '';
      ttl.textContent = `${tr('labCompassPrompt')}${pctTxt}`;
      head.appendChild(ttl);
      const acts = document.createElement('div');
      acts.className = 'lab-card-actions';
      const bCalm = document.createElement('button');
      bCalm.type = 'button';
      bCalm.id = 'btnCompassCalm';
      bCalm.className = 'tourn-btn is-cyan';
      bCalm.textContent = tr('labCompassCalm');
      bCalm.addEventListener('click', () => handleIntuitionGuess('calm'));
      const bCrit = document.createElement('button');
      bCrit.type = 'button';
      bCrit.id = 'btnCompassCritical';
      bCrit.className = 'tourn-btn is-amber';
      bCrit.textContent = tr('labCompassCritical');
      bCrit.addEventListener('click', () => handleIntuitionGuess('critical'));
      acts.append(bCalm, bCrit);
      card.append(head, acts);
    } else {
      const pct = res.stats.total > 0 ? Math.round((res.stats.hits / res.stats.total) * 100) : 0;
      const body = document.createElement('div');
      body.className = 'lab-card-body';
      body.textContent = tr(res.hit ? 'labCompassHit' : 'labCompassMiss', {
        actual: res.actual === 'critical' ? tr('labCompassCritWord') : tr('labCompassCalmWord'),
        gap: res.gapCp,
        pct,
      });
      card.appendChild(body);
    }
    frag.appendChild(card);
  }

  // 4. Prophylaxis Threat Notice
  if (f.prophylaxisThreat && state.labThreatState.fenKey === curFk && state.labThreatState.notice) {
    const card = document.createElement('div');
    card.className = 'lab-card is-warn';
    const body = document.createElement('div');
    body.className = 'lab-card-body';
    body.textContent = state.labThreatState.notice;
    card.appendChild(body);
    frag.appendChild(card);
  }

  // 5. Split-Brain Diff (8zVC vs ChessDB) & Interactive Eval SVG Graph
  if (f.analysisCockpit) {
    if (
      state.inspectorLines?.length &&
      state.cdbEvalState?.top5?.length &&
      state.cdbEvalState.fenKey === cdbFenKey(displayedFen())
    ) {
      const sb = computeSplitBrainDiff({
        engineLines: state.inspectorLines,
        cdbTop5: state.cdbEvalState.top5,
      });
      if (sb) {
        const pill = document.createElement('div');
        pill.className = `split-brain-pill ${sb.diverged ? 'is-diff' : ''}`.trim();
        pill.textContent = sb.sameBest && !sb.diverged
          ? tr('labSplitBrainSame', { san: sb.engineSan, diff: sb.absDiffCp })
          : tr('labSplitBrainDiff', {
              eSan: sb.engineSan,
              eCp: formatScore(sb.engineCp, prefs.evalFormat),
              cSan: sb.cdbSan,
              cCp: formatScore(sb.cdbCp, prefs.evalFormat),
              diff: sb.absDiffCp,
            });
        frag.appendChild(pill);
      }
    }
    const graphCard = buildEvalGraphCard();
    if (graphCard) frag.appendChild(graphCard);
  }

  return frag;
}

function renderLabSettingsSection() {
  const secTitle = byId('setSecLabFeatures');
  const listEl = byId('labFeaturesList');
  if (secTitle) secTitle.textContent = tr('secLabFeatures');
  if (!listEl) return;
  const f = prefs.labFeatures || DEFAULT_LAB_FEATURES;
  const defs = [
    ['refuteExplain', 'labFeatRefuteTitle', 'labFeatRefuteDesc'],
    ['socraticCoach', 'labFeatSocraticTitle', 'labFeatSocraticDesc'],
    ['intuitionCompass', 'labFeatIntuitionTitle', 'labFeatIntuitionDesc'],
    ['prophylaxisThreat', 'labFeatThreatTitle', 'labFeatThreatDesc'],
    ['chessXray', 'labFeatXrayTitle', 'labFeatXrayDesc'],
    ['mistakeVault', 'labFeatVaultTitle', 'labFeatVaultDesc'],
    ['sparFromHere', 'labFeatSparTitle', 'labFeatSparDesc'],
    ['analysisCockpit', 'labFeatCockpitTitle', 'labFeatCockpitDesc'],
  ];
  listEl.innerHTML = '';
  for (const [key, titleKey, descKey] of defs) {
    const row = document.createElement('div');
    row.className = 'toggle-row';
    const copy = document.createElement('div');
    copy.className = 'toggle-copy';
    const ttl = document.createElement('span');
    ttl.className = 'toggle-title';
    ttl.textContent = tr(titleKey);
    const desc = document.createElement('span');
    desc.className = 'toggle-desc';
    desc.textContent = tr(descKey);
    copy.append(ttl, desc);

    const lbl = document.createElement('label');
    lbl.className = 'switch';
    const inp = document.createElement('input');
    inp.type = 'checkbox';
    inp.id = `toggleLab_${key}`;
    inp.dataset.labFeature = key;
    inp.checked = Boolean(f[key]);
    inp.addEventListener('change', (e) => {
      prefs.labFeatures = normalizeLabFeatures({ ...prefs.labFeatures, [key]: e.target.checked });
      savePrefs(prefs);
      if (!e.target.checked && key === 'refuteExplain') stopRefutationPlayback();
      if (!e.target.checked && key === 'socraticCoach') state.labSocraticState = null;
      if (!e.target.checked && key === 'prophylaxisThreat') {
        state.labThreatState = { fenKey: '', searching: false, from: null, to: null, san: '', scoreCpWhite: null, notice: '' };
      }
      renderAll();
    });
    const slider = document.createElement('span');
    slider.className = 'switch-slider';
    lbl.append(inp, slider);
    row.append(copy, lbl);
    listEl.appendChild(row);
  }
}

function renderTournamentStatsInInspector(scrollEl, titleEl, metricsEl) {
  const tourn = state.tournament;
  const isSl = prefs.lang === 'sl';
  const pctSuffix = isSl ? ' %' : '%';
  titleEl.textContent = `📊 ${tr('tournStatsTitle')}`;

  if (!tourn) {
    lastStatsOverlayRenderKey = '';
    metricsEl.innerHTML = '';
    if (prefs.labFeatures?.analysisCockpit) {
      const mBtn = document.createElement('button');
      mBtn.type = 'button';
      mBtn.id = 'btnStatsMergePgn';
      mBtn.className = 'tourn-btn is-cyan';
      mBtn.textContent = tr('labBtnMergePgn');
      mBtn.addEventListener('click', () => byId('fileInputMergePgn')?.click());
      metricsEl.appendChild(mBtn);
    }
    scrollEl.innerHTML = '';
    if (state.labMergeToast) {
      const tEl = document.createElement('div');
      tEl.className = 'lab-toast-inline';
      tEl.textContent = state.labMergeToast;
      scrollEl.appendChild(tEl);
    }
    const emptyEl = document.createElement('div');
    emptyEl.className = 'inspector-empty';
    emptyEl.textContent = tr('tournStatsNoTourn');
    scrollEl.appendChild(emptyEl);
    return;
  }

  const renderKey = `${tourn.id}|${tourn.status}|${tourn.games?.length || 0}|${state.tournamentGameIndex}|${state.inspectedTournamentGameIndex}|${prefs.lang}|${state.tournamentWaitingNext ? 1 : 0}|${prefs.labFeatures?.analysisCockpit ? 1 : 0}|${state.labMergeToast}`;
  const hasExistingPanel = Boolean(scrollEl.querySelector('.ts-panel-wrap'));
  if (hasExistingPanel && renderKey === lastStatsOverlayRenderKey) {
    syncTournamentStatsAutoHideBadge();
    return;
  }
  const prevScrollTop = hasExistingPanel ? scrollEl.scrollTop : 0;
  lastStatsOverlayRenderKey = renderKey;

  const st = computeTournamentStats(tourn);
  const curSpec = activeTournamentSpec() || getGameSpecForIndex(tourn, Math.min(Math.max(0, tourn.totalGames - 1), st.completed));
  const tcObj = TIME_CONTROLS[tourn.timeControlId];
  const tcLabel = tcObj ? (isSl ? (tcObj.labelSl || tcObj.label) : tcObj.label) : (tourn.timeControlId || '');
  const strLabel = getStrengthLabel(tourn.strengthId || prefs.strength);

  // Header metrics: progress pill + Merge PGN button + .md export button
  metricsEl.innerHTML = '';
  const mWrap = document.createElement('span');
  mWrap.className = 'inspector-metrics-wrap';
  const progPill = document.createElement('span');
  progPill.className = 'ts-progress-pill';
  progPill.textContent = `${st.completed}/${st.totalGames}`;
  const countdownPill = document.createElement('span');
  countdownPill.id = 'tsAutoHideBadge';
  countdownPill.className = 'ts-countdown-pill';
  countdownPill.hidden = true;
  if (prefs.labFeatures?.analysisCockpit) {
    const mergeBtn = document.createElement('button');
    mergeBtn.type = 'button';
    mergeBtn.id = 'btnStatsMergePgn';
    mergeBtn.className = 'tourn-btn is-cyan';
    mergeBtn.textContent = tr('labBtnMergePgn');
    mergeBtn.addEventListener('click', () => byId('fileInputMergePgn')?.click());
    mWrap.appendChild(mergeBtn);
  }
  const mdBtn = document.createElement('button');
  mdBtn.type = 'button';
  mdBtn.id = 'btnOverlayExportMd';
  mdBtn.className = 'tourn-btn is-amber';
  mdBtn.textContent = tr('tournMdShort');
  mdBtn.title = tr('tournMdTooltip');
  mdBtn.disabled = st.completed === 0;
  mdBtn.addEventListener('click', downloadTournamentMd);
  mWrap.append(progPill, countdownPill, mdBtn);
  metricsEl.appendChild(mWrap);

  scrollEl.innerHTML = '';
  const body = document.createElement('div');
  body.className = 'ts-panel-wrap';

  if (state.labMergeToast) {
    const toastEl = document.createElement('div');
    toastEl.className = 'lab-toast-inline';
    toastEl.textContent = state.labMergeToast;
    body.appendChild(toastEl);
  }

  // Live / Paused Match Status Strip (visible during active/paused tournament)
  if (tourn.status !== 'completed' && curSpec) {
    const liveStrip = document.createElement('div');
    liveStrip.className = `ts-live-strip ${tourn.status === 'paused' ? 'is-paused' : ''}`.trim();
    const dot = document.createElement('span');
    dot.className = 'ts-live-dot';
    dot.setAttribute('aria-hidden', 'true');
    const txt = document.createElement('span');
    txt.className = 'ts-live-text';
    const advPrefix = curSpec.opening?.adv === 'white'
      ? `[${tr('tournAdvWhite')}] `
      : (curSpec.opening?.adv === 'black' ? `[${tr('tournAdvBlack')}] ` : '');
    const opName = curSpec.opening
      ? `${advPrefix}${curSpec.opening.eco ? `${curSpec.opening.eco} ` : ''}${curSpec.opening.name}`
      : '';
    txt.textContent = tr(
      tourn.status === 'paused' ? 'tournStatsPausedBanner' : 'tournStatsLiveBanner',
      { round: curSpec.round, opening: opName, tc: tcLabel, strength: strLabel }
    );
    txt.title = txt.textContent;
    liveStrip.append(dot, txt);
    body.appendChild(liveStrip);
  }

  // 1. Hero Score Card
  const hero = document.createElement('div');
  hero.className = 'ts-hero';
  const heroTop = document.createElement('div');
  heroTop.className = 'ts-hero-top';
  const matchupEl = document.createElement('span');
  matchupEl.className = 'ts-matchup';
  matchupEl.textContent = `${st.playerALabel} vs ${st.playerBLabel}`;
  const scoreEl = document.createElement('span');
  const scoreCls = st.completed === 0
    ? 'is-even'
    : (st.scoreA > st.scoreB ? '' : (st.scoreA < st.scoreB ? 'is-neg' : 'is-even'));
  scoreEl.className = `ts-score-main ${scoreCls}`.trim();
  const pctDisplay = st.completed > 0 ? `${fmtLocaleNum(st.pctA * 100, 1)}${pctSuffix}` : '—';
  scoreEl.textContent = `${fmtLocaleScore(st.scoreA)} – ${fmtLocaleScore(st.scoreB)} (${pctDisplay})`;
  heroTop.append(matchupEl, scoreEl);

  const pills = document.createElement('div');
  pills.className = 'ts-hero-pills';

  const wdlPill = document.createElement('span');
  wdlPill.className = 'ts-pill';
  wdlPill.textContent = `+${st.winsA} =${st.draws} -${st.lossesA}`;

  const eloPill = document.createElement('span');
  const eloTone = st.eloDiff > 0 ? 'is-pos' : (st.eloDiff < 0 ? 'is-neg' : '');
  eloPill.className = `ts-pill ${eloTone}`.trim();
  const eloMain = isSl ? st.eloExactStr.replace('.', ',') : st.eloExactStr;
  eloPill.textContent = `ΔElo ${eloMain}${st.eloCi95 != null ? ` ± ${fmtLocaleNum(st.eloCi95, 1)}` : ''}`;

  const losPill = document.createElement('span');
  const losTone = st.losPct != null ? (st.losPct >= 60 ? 'is-pos' : (st.losPct <= 40 ? 'is-neg' : 'is-cyan')) : '';
  losPill.className = `ts-pill ${losTone}`.trim();
  losPill.textContent = `LOS ${st.losPct != null ? `${fmtLocaleNum(st.losPct, 1)}${pctSuffix}` : '—'}`;

  const pairPill = document.createElement('span');
  pairPill.className = 'ts-pill is-cyan';
  pairPill.textContent = `${tr('tournStatsPairs')} ${st.completedPairs}/${st.pairCount}`;

  pills.append(wdlPill, eloPill, losPill, pairPill);
  if (isSf19TournamentMatchup(tourn.matchup)) {
    const sfPill = document.createElement('span');
    sfPill.className = 'ts-pill is-cyan';
    sfPill.textContent = tourn.opponentBackendLabel || getSf19Label();
    pills.appendChild(sfPill);
  }
  hero.append(heroTop, pills);
  body.appendChild(hero);

  // 2. Pentanomial Card
  const ptnCard = document.createElement('div');
  ptnCard.className = 'ts-card';
  const ptnHead = document.createElement('div');
  ptnHead.className = 'ts-kicker-row';
  const ptnK = document.createElement('span');
  ptnK.className = 'ts-kicker';
  ptnK.textContent = 'PENTANOMIAL [LL, LD, WL+DD, WD, WW]';
  const ptnSub = document.createElement('span');
  ptnSub.className = 'ts-kicker-sub';
  ptnSub.textContent = `DD: ${st.ptnmlDD} · WL: ${st.ptnmlWL}`;
  ptnHead.append(ptnK, ptnSub);

  const ptnGrid = document.createElement('div');
  ptnGrid.className = 'ts-ptnml-grid';
  const ptnDefs = [
    { lbl: 'LL', idx: 0, cls: 'is-bad' },
    { lbl: 'LD', idx: 1, cls: 'is-bad' },
    { lbl: 'WL+DD', idx: 2, cls: '', sub: `${st.ptnmlWL}+${st.ptnmlDD}` },
    { lbl: 'WD', idx: 3, cls: 'is-good' },
    { lbl: 'WW', idx: 4, cls: 'is-good' },
  ];
  for (const def of ptnDefs) {
    const cell = document.createElement('div');
    cell.className = `ts-ptnml-cell ${st.ptnml[def.idx] > 0 ? def.cls : ''}`.trim();
    const l = document.createElement('span');
    l.className = 'ts-ptnml-lbl';
    l.textContent = def.lbl;
    const v = document.createElement('span');
    v.className = 'ts-ptnml-val';
    v.textContent = String(st.ptnml[def.idx]);
    cell.append(l, v);
    if (def.sub) {
      const s = document.createElement('span');
      s.className = 'ts-ptnml-sub';
      s.textContent = def.sub;
      cell.appendChild(s);
    }
    ptnGrid.appendChild(cell);
  }
  ptnCard.append(ptnHead, ptnGrid);
  body.appendChild(ptnCard);

  // 3. Two-column Compact Metrics: By Color + Length & CDB
  const grid2 = document.createElement('div');
  grid2.className = 'ts-grid-2';

  const makeKvRow = (k, v) => {
    const r = document.createElement('div');
    r.className = 'ts-kv-row';
    const ke = document.createElement('span');
    ke.className = 'ts-kv-key';
    ke.textContent = k;
    const ve = document.createElement('span');
    ve.className = 'ts-kv-val';
    ve.textContent = v;
    r.append(ke, ve);
    return r;
  };

  const colorCard = document.createElement('div');
  colorCard.className = 'ts-card';
  const colorK = document.createElement('span');
  colorK.className = 'ts-kicker';
  colorK.textContent = tr('tournStatsColorHead');
  const colorList = document.createElement('div');
  colorList.className = 'ts-kv-list';
  const wA = st.byColor.aWhite;
  const bA = st.byColor.aBlack;
  const ov = st.byColor.overall;
  const wAdv = st.byAdv?.whiteAdv;
  const bAdv = st.byAdv?.blackAdv;
  colorList.append(
    makeKvRow(
      tr('tournStatsWhiteA', { side: st.playerALabel }),
      wA.games > 0 ? `+${wA.wins}=${wA.draws}-${wA.losses} (${fmtLocaleNum(wA.pct * 100, 1)}${pctSuffix})` : '—'
    ),
    makeKvRow(
      tr('tournStatsBlackA', { side: st.playerALabel }),
      bA.games > 0 ? `+${bA.wins}=${bA.draws}-${bA.losses} (${fmtLocaleNum(bA.pct * 100, 1)}${pctSuffix})` : '—'
    ),
    makeKvRow(
      tr('tournStatsOverallColor'),
      ov.total > 0 ? `${ov.whiteWins} / ${ov.draws} / ${ov.blackWins}` : '0 / 0 / 0'
    )
  );
  if (wAdv && bAdv && (wAdv.games > 0 || bAdv.games > 0)) {
    colorList.append(
      makeKvRow(
        tr('tournStatsWhiteAdvPairs'),
        wAdv.games > 0 ? `+${wAdv.wins}=${wAdv.draws}-${wAdv.losses} (${fmtLocaleNum(wAdv.pct * 100, 1)}${pctSuffix})` : '—'
      ),
      makeKvRow(
        tr('tournStatsBlackAdvPairs'),
        bAdv.games > 0 ? `+${bAdv.wins}=${bAdv.draws}-${bAdv.losses} (${fmtLocaleNum(bAdv.pct * 100, 1)}${pctSuffix})` : '—'
      )
    );
  }
  colorCard.append(colorK, colorList);

  const lenCard = document.createElement('div');
  lenCard.className = 'ts-card';
  const lenK = document.createElement('span');
  lenK.className = 'ts-kicker';
  lenK.textContent = tr('tournStatsLenCdbHead');
  const lenList = document.createElement('div');
  lenList.className = 'ts-kv-list';
  lenList.append(
    makeKvRow(
      isSl ? 'Poteze' : 'Moves',
      st.length.count > 0
        ? tr('tournStatsMovesAvgMed', {
            avg: fmtLocaleNum(st.length.avgMoves, 1),
            med: fmtLocaleNum(st.length.medianMoves, 1),
          })
        : '—'
    ),
    makeKvRow(
      isSl ? 'Min–Maks' : 'Min–Max',
      st.length.count > 0
        ? tr('tournStatsMovesRange', { min: st.length.minMoves, max: st.length.maxMoves })
        : '—'
    ),
    makeKvRow(
      'CDB',
      st.cdb.trackedGames > 0
        ? tr('tournStatsCdbAvg', { avg: fmtLocaleNum(st.cdb.avgMoves, 1) })
        : tr('tournStatsCdbNone')
    )
  );
  lenCard.append(lenK, lenList);

  grid2.append(colorCard, lenCard);
  body.appendChild(grid2);

  // 4. Terminations Card
  const termCard = document.createElement('div');
  termCard.className = 'ts-card';
  const termK = document.createElement('span');
  termK.className = 'ts-kicker';
  termK.textContent = tr('tournStatsTermHead');
  const termWrap = document.createElement('div');
  termWrap.className = 'ts-chips-wrap';
  const termDefs = [
    ['resign', tr('tournTermResign')],
    ['adjDraw', tr('tournTermAdjDraw')],
    ['checkmate', tr('tournTermMate')],
    ['threefold', tr('tournTermThreefold')],
    ['fiftyMove', tr('tournTermFifty')],
    ['timeout', tr('tournTermTimeout')],
    ['stalemate', tr('tournTermStalemate')],
    ['insufficient', tr('tournTermInsuff')],
    ['other', tr('tournTermOther')],
  ];
  let termCountRendered = 0;
  for (const [key, label] of termDefs) {
    const cnt = st.terminations[key] || 0;
    if (!cnt) continue;
    termCountRendered += 1;
    const chip = document.createElement('span');
    chip.className = 'ts-term-chip';
    const strong = document.createElement('strong');
    strong.textContent = String(cnt);
    chip.append(document.createTextNode(`${label}: `), strong);
    termWrap.appendChild(chip);
  }
  if (termCountRendered > 0) {
    termCard.append(termK, termWrap);
  } else {
    const emptyTerm = document.createElement('span');
    emptyTerm.className = 'ts-hint-line';
    emptyTerm.textContent = tr('tournStatsNoTerminations');
    termCard.append(termK, emptyTerm);
  }
  body.appendChild(termCard);

  // Helper to render a compact pairs table with clickable games (loads onto always-visible left board!)
  const makePairsTable = (pairRows) => {
    const wrap = document.createElement('div');
    wrap.className = 'ts-table-wrap';
    const table = document.createElement('table');
    table.className = 'ts-table';
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    const headers = [
      '#',
      isSl ? 'Otvoritev' : 'Opening',
      `${st.playerALabel} (${isSl ? 'B' : 'W'})`,
      `${st.playerALabel} (${isSl ? 'Č' : 'B'})`,
      isSl ? 'Par' : 'Pair',
    ];
    for (const h of headers) {
      const th = document.createElement('th');
      th.textContent = h;
      hr.appendChild(th);
    }
    thead.appendChild(hr);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    const makeGameCell = (gameRec) => {
      const td = document.createElement('td');
      if (!gameRec) {
        td.textContent = '—';
        return td;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      const tone = gameRec.scoreForA === 1 ? 'is-win' : (gameRec.scoreForA === 0 ? 'is-loss' : '');
      const sel = state.inspectedTournamentGameIndex === gameRec.index ? 'is-selected' : '';
      btn.className = `ts-game-btn ${tone} ${sel}`.trim();
      btn.dataset.gameIndex = String(gameRec.index);
      btn.textContent = shortResultLabel(gameRec.result);
      btn.title = `R${gameRec.round} · ${gameRec.whiteName} vs ${gameRec.blackName} · ${gameRec.result} (${Math.ceil((gameRec.plies || 0) / 2)} ${isSl ? 'potez' : 'moves'})`;
      btn.addEventListener('click', () => openTournamentGameOnBoard(gameRec.index));
      td.appendChild(btn);
      return td;
    };

    for (const p of pairRows) {
      const trEl = document.createElement('tr');
      const tdNum = document.createElement('td');
      tdNum.className = 'ts-col-num';
      tdNum.textContent = String(p.pairNumber);

      const tdOp = document.createElement('td');
      tdOp.className = 'ts-col-op';
      const advLbl = p.openingAdv === 'white'
        ? tr('tournAdvWhite')
        : (p.openingAdv === 'black' ? tr('tournAdvBlack') : '');
      tdOp.title = `${advLbl ? `[${advLbl}] ` : ''}${p.openingEco ? `${p.openingEco} · ` : ''}${p.openingName}`;
      if (advLbl) {
        const advSp = document.createElement('span');
        advSp.className = `ts-adv-badge ${p.openingAdv === 'white' ? 'is-w' : 'is-b'}`;
        advSp.textContent = advLbl;
        tdOp.appendChild(advSp);
      }
      if (p.openingEco) {
        const ecoSp = document.createElement('span');
        ecoSp.className = 'ts-col-eco';
        ecoSp.textContent = p.openingEco;
        tdOp.appendChild(ecoSp);
      }
      tdOp.appendChild(document.createTextNode(p.openingName));

      const tdOut = document.createElement('td');
      const outBadge = document.createElement('span');
      const outTone = (p.outcome === 'WW' || p.outcome === 'WD')
        ? 'is-good'
        : ((p.outcome === 'LL' || p.outcome === 'LD') ? 'is-bad' : '');
      outBadge.className = `ts-outcome-badge ${outTone}`.trim();
      outBadge.textContent = p.outcome;
      tdOut.appendChild(outBadge);

      trEl.append(tdNum, tdOp, makeGameCell(p.game1), makeGameCell(p.game2), tdOut);
      tbody.appendChild(trEl);
    }

    table.appendChild(tbody);
    wrap.appendChild(table);
    return wrap;
  };

  // 5. Decisive Pairs Card (WW / WD / LD / LL)
  const decCard = document.createElement('div');
  decCard.className = 'ts-card';
  const decHead = document.createElement('div');
  decHead.className = 'ts-kicker-row';
  const decK = document.createElement('span');
  decK.className = 'ts-kicker';
  decK.textContent = tr('tournStatsDecisiveHead', { n: st.decisivePairs.length });
  const decHint = document.createElement('span');
  decHint.className = 'ts-hint-line';
  decHint.textContent = tr('tournStatsClickHint');
  decHead.append(decK, decHint);
  decCard.appendChild(decHead);
  if (st.decisivePairs.length > 0) {
    decCard.appendChild(makePairsTable(st.decisivePairs));
  } else {
    const empty = document.createElement('span');
    empty.className = 'ts-hint-line';
    empty.textContent = tr('tournStatsNoDecisive');
    decCard.appendChild(empty);
  }
  body.appendChild(decCard);

  // 6. All Played Pairs Card
  const allCard = document.createElement('div');
  allCard.className = 'ts-card';
  const allK = document.createElement('span');
  allK.className = 'ts-kicker';
  allK.textContent = tr('tournStatsAllPairsHead', { n: st.pairs.length });
  if (st.pairs.length > 0) {
    allCard.append(allK, makePairsTable(st.pairs));
  } else {
    const emptyPairs = document.createElement('span');
    emptyPairs.className = 'ts-hint-line';
    emptyPairs.textContent = tr('tournStatsZeroPairs', { round: curSpec?.round || '1.1' });
    allCard.append(allK, emptyPairs);
  }
  body.appendChild(allCard);

  scrollEl.appendChild(body);
  if (prevScrollTop > 0) {
    scrollEl.scrollTop = prevScrollTop;
  }
  syncTournamentStatsAutoHideBadge();
}

function renderClocks() {
  const curTurn = createChess(liveFen()).turn();
  const tc = TIME_CONTROLS[prefs.timeControl];
  const tournSpec = activeTournamentSpec();

  const renderOne = (isTop) => {
    const color = (state.boardFlipped === isTop) ? 'w' : 'b';
    const active = !isGameOver() && isViewingLive() && curTurn === color;
    const rem = color === 'w' ? state.whiteTimeRemaining : state.blackTimeRemaining;
    const flagged = tc.initialSec > 0 && rem <= 0.05;

    const strip = byId(isTop ? 'topClockStrip' : 'bottomClockStrip');
    const dot = byId(isTop ? 'topClockDot' : 'bottomClockDot');
    const nameEl = byId(isTop ? 'topClockName' : 'bottomClockName');
    const timeEl = byId(isTop ? 'topClockTime' : 'bottomClockTime');

    strip.classList.toggle('is-active', active);
    dot.classList.toggle('is-white', color === 'w');
    dot.classList.toggle('is-black', color === 'b');

    const colorLabel = color === 'w' ? tr('white') : tr('black');
    const strLabel = getStrengthLabel(prefs.strength);
    const ctrl = sideController(color);
    let title;
    if (tournSpec && state.tournament?.matchup === 'engineVsEngine') {
      const lbl = color === 'w' ? tournSpec.whiteLabel : tournSpec.blackLabel;
      title = `${lbl} (${strLabel})`;
    } else if (ctrl === '8zvc') {
      title = `8zVC (${strLabel})`;
    } else if (ctrl === 'sf19') {
      title = getSf19Label();
    } else if (ctrl === 'cdb-sf19') {
      const sfShort = getSf19Label().replace(/^Stockfish 19 · /, '');
      title = state.cdbHandedOver
        ? tr('cdbSf19PlayerHandedOver', { backend: sfShort })
        : tr('cdbSf19PlayerLabel', { backend: sfShort });
    } else if (ctrl === 'cdb') {
      title = state.cdbHandedOver ? tr('cdbPlayerHandedOver') : tr('cdbPlayerLabel');
    } else if (state.playMode === 'twoPlayer') {
      title = `${colorLabel} (${tr('human')})`;
    } else {
      title = `${colorLabel} (${tr('you')})`;
    }
    nameEl.textContent = title;
    timeEl.textContent = formatClock(rem);
    timeEl.classList.toggle('is-flagged', flagged);
    timeEl.classList.toggle('is-unlimited', tc.initialSec <= 0);
  };

  renderOne(true);
  renderOne(false);
}

function renderEvalBar() {
  const bar = byId('evalBar');
  const topEl = byId('evalBarTop');
  const wFrac = whiteEvalRatio(state.evalCpWhite);
  const topFrac = state.boardFlipped ? wFrac : (1.0 - wFrac);
  bar.classList.toggle('is-flipped', state.boardFlipped);
  topEl.style.height = `${Math.max(2, Math.min(98, topFrac * 100)).toFixed(2)}%`;

  const sfMarker = byId('evalSf19Marker');
  const showSf19 =
    isSf19TournamentMatchup(state.playMode) &&
    state.sf19EvalCpWhite !== null &&
    Number.isFinite(Number(state.sf19EvalCpWhite));
  if (sfMarker) {
    sfMarker.hidden = !showSf19;
    if (showSf19) {
      const sfFrac = whiteEvalRatio(state.sf19EvalCpWhite);
      const sfTopFrac = state.boardFlipped ? sfFrac : (1.0 - sfFrac);
      sfMarker.style.top = `${Math.max(2, Math.min(98, sfTopFrac * 100)).toFixed(2)}%`;
      const sfScoreStr = formatScore(state.sf19EvalCpWhite, prefs.evalFormat);
      const tip = `SF19: ${sfScoreStr}`;
      sfMarker.title = tip;
      sfMarker.setAttribute('aria-label', tip);
      bar.title = `8zVC: ${formatScore(state.evalCpWhite, prefs.evalFormat)} · ${tip}`;
    } else {
      sfMarker.removeAttribute('title');
      sfMarker.removeAttribute('aria-label');
      bar.removeAttribute('title');
    }
  }
}

function renderBoard() {
  const grid = byId('boardGrid');
  const fen = displayedFen();
  const g = createChess(fen);
  const board = g.board();
  const legalTargets = new Set(state.legalMovesForSelection.map((m) => m.to));
  const lastMv = displayedLastMove();
  const checkedKingSq = g.in_check() ? findKingSquare(fen, g.turn()) : null;
  const xrayMap = (!state.hideBoardOverlays && prefs.labFeatures?.chessXray) ? computeXrayTensionMap(fen, createChess) : null;
  const curFk = fenCacheKey(fen);
  const socraticFrom = (
    !state.hideBoardOverlays &&
    prefs.labFeatures?.socraticCoach &&
    state.labSocraticState?.fenKey === curFk &&
    state.labSocraticState?.hint?.highlightFrom
  ) ? state.labSocraticState.hint.highlightFrom : null;
  const refuteStep = state.labRefutationPlayback
    ? state.labRefutationPlayback.steps[state.labRefutationPlayback.stepIdx]
    : null;

  const frag = document.createDocumentFragment();
  for (let rowIdx = 0; rowIdx < 8; rowIdx++) {
    const rank = state.boardFlipped ? rowIdx : (7 - rowIdx);
    const boardRow = 7 - rank; // chess.js board[0] = rank 8
    for (let colIdx = 0; colIdx < 8; colIdx++) {
      const file = state.boardFlipped ? (7 - colIdx) : colIdx;
      const sqName = `${FILES[file]}${rank + 1}`;
      const isDark = ((rank + file) & 1) === 0;
      const cell = board[boardRow][file];

      const sqBtn = document.createElement('button');
      sqBtn.type = 'button';
      sqBtn.className = 'sq';
      if (isDark) sqBtn.classList.add('is-dark');
      if (lastMv && !refuteStep && (lastMv.from === sqName || lastMv.to === sqName)) sqBtn.classList.add('is-last');
      if (refuteStep && (refuteStep.from === sqName || refuteStep.to === sqName)) sqBtn.classList.add('is-refute-ghost');
      if (socraticFrom === sqName) sqBtn.classList.add('is-socratic-from');
      if (xrayMap && xrayMap[sqName]) {
        const xm = xrayMap[sqName];
        if (xm.state === 'white') sqBtn.classList.add('is-xray-white');
        else if (xm.state === 'black') sqBtn.classList.add('is-xray-black');
        else if (xm.state === 'contested') sqBtn.classList.add('is-xray-contested');
        if (xm.hanging) sqBtn.classList.add('is-xray-hanging');
      }
      if (state.hintMove && !state.hideBoardOverlays && (state.hintMove.from === sqName || state.hintMove.to === sqName)) {
        sqBtn.classList.add('is-hint');
      }
      if (state.selectedSquare === sqName) sqBtn.classList.add('is-selected');
      if (checkedKingSq === sqName) sqBtn.classList.add('is-check');
      sqBtn.dataset.sq = sqName;
      const pieceKeyMap = { p: 'pieceP', n: 'pieceN', b: 'pieceB', r: 'pieceR', q: 'pieceQ', k: 'pieceK' };
      sqBtn.setAttribute(
        'aria-label',
        cell ? `${sqName} ${cell.color === 'w' ? tr('white') : tr('black')} ${tr(pieceKeyMap[cell.type] || 'pieceP')}` : sqName
      );

      if (colIdx === 0) {
        const rk = document.createElement('span');
        rk.className = 'coord-rank';
        rk.textContent = String(rank + 1);
        sqBtn.appendChild(rk);
      }
      if (rowIdx === 7) {
        const fl = document.createElement('span');
        fl.className = 'coord-file';
        fl.textContent = FILES[file];
        sqBtn.appendChild(fl);
      }

      if (legalTargets.has(sqName)) {
        const ind = document.createElement('span');
        ind.className = cell ? 'legal-ring' : 'legal-dot';
        sqBtn.appendChild(ind);
      }

      if (cell) {
        const pw = document.createElement('span');
        pw.className = 'piece-wrap';
        pw.innerHTML = getPieceSvg(cell.color, cell.type);
        sqBtn.appendChild(pw);
      }

      frag.appendChild(sqBtn);
    }
  }
  grid.innerHTML = '';
  grid.appendChild(frag);
}

function squareCenterCoords(sqName) {
  const idx = squareIndex(sqName);
  const rank = idx >> 3;
  const file = idx & 7;
  const rowIdx = state.boardFlipped ? rank : (7 - rank);
  const colIdx = state.boardFlipped ? (7 - file) : file;
  return {
    colPct: colIdx * 12.5,
    rowPct: rowIdx * 12.5,
    xPct: (colIdx + 0.5) * 12.5,
    yPct: (rowIdx + 0.5) * 12.5,
    x800: (colIdx + 0.5) * 100,
    y800: (rowIdx + 0.5) * 100,
  };
}

function renderBoardOverlays() {
  const svg = byId('boardArrowsSvg');
  const layer = byId('boardBadgesLayer');

  // 1. Vector Arrows: Hide button hides ONLY engine overlays (Analysis & Hint),
  //    NEVER the user's own Play & Learn pick arrows (1 / 2 / 3)!
  const arrows = [];
  const badges = state.hideBoardOverlays ? [] : getOnBoardBadges();
  if (!state.hideBoardOverlays) {
    if (wantsDualEngineEvals() && badges[0]) {
      arrows.push({ from: badges[0].from, to: badges[0].to, kind: 'analysis' });
    }
    if (state.hintMove) {
      arrows.push({ from: state.hintMove.from, to: state.hintMove.to, kind: 'hint' });
    }
  }
  state.playLearnPicks.forEach((p, idx) => {
    arrows.push({ from: p.from, to: p.to, kind: 'playLearn', num: idx + 1 });
  });

  // RHPi Lab Arrows: Prophylaxis opponent threat (red dashed) & Refutation ghost step
  const curFkOv = fenCacheKey(displayedFen());
  if (
    prefs.labFeatures?.prophylaxisThreat &&
    state.labThreatState.fenKey === curFkOv &&
    state.labThreatState.from &&
    state.labThreatState.to
  ) {
    arrows.push({ from: state.labThreatState.from, to: state.labThreatState.to, kind: 'threat' });
  }
  if (state.labRefutationPlayback?.steps?.length) {
    const rs = state.labRefutationPlayback.steps[state.labRefutationPlayback.stepIdx];
    if (rs?.from && rs?.to) {
      arrows.push({ from: rs.from, to: rs.to, kind: 'refute' });
    }
  }

  const plPalette = ['#2ad598', '#00e5ff', '#f59e0b'];
  const svgParts = [];
  for (const a of arrows) {
    const p1 = squareCenterCoords(a.from);
    const p2 = squareCenterCoords(a.to);
    const dx = p2.x800 - p1.x800;
    const dy = p2.y800 - p1.y800;
    const dist = Math.hypot(dx, dy);
    if (dist < 2) continue;
    const ux = dx / dist;
    const uy = dy / dist;
    const sx = p1.x800 + ux * 18;
    const sy = p1.y800 + uy * 18;
    const tx = p2.x800 - ux * 10;
    const ty = p2.y800 - uy * 10;
    const headLen = 34;
    const headHalfW = 22;
    const shaftEx = tx - ux * headLen * 0.72;
    const shaftEy = ty - uy * headLen * 0.72;
    const lx = tx - ux * headLen - uy * headHalfW;
    const ly = ty - uy * headLen + ux * headHalfW;
    const rx = tx - ux * headLen + uy * headHalfW;
    const ry = ty - uy * headLen - ux * headHalfW;

    let color = '#2ad598';
    let opacity = 0.50;
    let width = 13;
    let dashAttr = '';
    if (a.kind === 'hint') {
      color = '#00e5ff';
      opacity = 0.88;
      width = 15;
    } else if (a.kind === 'playLearn') {
      color = plPalette[(a.num - 1) % plPalette.length];
      opacity = 0.82;
      width = 14;
    } else if (a.kind === 'threat') {
      color = '#ef4444';
      opacity = 0.90;
      width = 15;
      dashAttr = ' stroke-dasharray="18 12"';
    } else if (a.kind === 'refute') {
      color = '#f97316';
      opacity = 0.88;
      width = 15;
    }

    svgParts.push(
      `<line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${shaftEx.toFixed(1)}" y2="${shaftEy.toFixed(1)}" stroke="${color}" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linecap="round"${dashAttr}/>` +
      `<polygon points="${tx.toFixed(1)},${ty.toFixed(1)} ${lx.toFixed(1)},${ly.toFixed(1)} ${rx.toFixed(1)},${ry.toFixed(1)}" fill="${color}" fill-opacity="${Math.min(1, opacity + 0.08)}"/>`
    );

    if (a.num) {
      const bx = p1.x800 + dx * 0.62;
      const by = p1.y800 + dy * 0.62;
      svgParts.push(
        `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="19" fill="${color}" stroke="#ffffff" stroke-width="3"/>` +
        `<text x="${bx.toFixed(1)}" y="${(by + 8).toFixed(1)}" text-anchor="middle" font-family="monospace" font-size="24" font-weight="900" fill="#020409">${a.num}</text>`
      );
    }
  }
  svg.innerHTML = svgParts.join('');

  // 2. On-Board Eval Badges: 8zVC Top-5 ellipses pinned near TOP edge of square,
  //    optional ChessDB (CDB) Top-5 soft pastel rectangles pinned near BOTTOM edge of square,
  //    keeping the entire square center 100% open so chess pieces stay crystal clear!
  layer.innerHTML = '';
  const cdbBadges = getCdbOnBoardBadges();
  if (!badges.length && !cdbBadges.length) return;

  const sqMap = new Map();
  for (const line of badges) {
    sqMap.set(line.to, { eng: line, cdb: null });
  }
  for (const cm of cdbBadges) {
    const existing = sqMap.get(cm.to);
    if (existing) existing.cdb = cm;
    else sqMap.set(cm.to, { eng: null, cdb: cm });
  }

  for (const [sq, pair] of sqMap.entries()) {
    const pos = squareCenterCoords(sq);
    const stack = document.createElement('div');
    stack.className = 'sq-badge-stack';
    stack.dataset.sq = sq;
    stack.style.left = `${pos.colPct}%`;
    stack.style.top = `${pos.rowPct}%`;

    if (pair.eng) {
      const line = pair.eng;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'eval-badge-btn';
      if (line.rank === 1) btn.classList.add('is-rank-1');
      else if (line.rank === 2) btn.classList.add('is-rank-2');
      const baseScore = formatScore(line.scoreCpWhite, prefs.evalFormat);
      btn.textContent = line.rank === 1 ? `${baseScore}★` : baseScore;
      btn.title = `8zVC #${line.rank} ${line.sanMove} (${baseScore})`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        playAnalysisCandidate(line);
      });
      stack.appendChild(btn);
    }

    if (pair.cdb) {
      const cm = pair.cdb;
      const cBtn = document.createElement('button');
      cBtn.type = 'button';
      cBtn.className = `cdb-badge-btn${cm.rank === 1 ? ' is-rank-1' : ''}`;
      const cScore = formatScore(cm.scoreCpWhite, prefs.evalFormat);
      cBtn.textContent = cm.rank === 1 ? `${cScore}★` : cScore;
      cBtn.title = `ChessDB #${cm.rank} ${cm.san} (${cScore})`;
      cBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        playAnalysisCandidate({ uciMove: cm.uci });
      });
      stack.appendChild(cBtn);
    }

    layer.appendChild(stack);
  }
}

function renderNavStrip() {
  byId('btnNavStart').disabled = state.viewingPly === 0;
  byId('btnNavPrev').disabled = state.viewingPly === 0;
  byId('btnNavNext').disabled = state.viewingPly >= state.moveHistory.length;
  byId('btnNavEnd').disabled = state.viewingPly >= state.moveHistory.length;

  const hideBtn = byId('btnToggleOverlays');
  hideBtn.textContent = state.hideBoardOverlays ? tr('showOverlays') : tr('hideOverlays');
  hideBtn.classList.toggle('is-hidden-state', state.hideBoardOverlays);
  hideBtn.setAttribute('aria-pressed', String(state.hideBoardOverlays));

  byId('btnNavStart').title = tr('navStart');
  byId('btnNavStart').setAttribute('aria-label', tr('navStart'));
  byId('btnNavPrev').title = tr('navPrev');
  byId('btnNavPrev').setAttribute('aria-label', tr('navPrev'));
  byId('btnNavNext').title = tr('navNext');
  byId('btnNavNext').setAttribute('aria-label', tr('navNext'));
  byId('btnNavEnd').title = tr('navEnd');
  byId('btnNavEnd').setAttribute('aria-label', tr('navEnd'));
}

function renderQuickModeBar() {
  const plBtn = byId('btnQuickPlayLearn');
  const plLbl = byId('lblQuickPlayLearn');
  const cdbBtn = byId('btnToggleCdb');
  const cdbLbl = byId('lblToggleCdb');
  const eloBtn = byId('quickEloBadge');
  if (!plBtn || !eloBtn) return;

  const plOn = isPlayLearnMode();
  plBtn.classList.toggle('is-active', plOn);
  plBtn.setAttribute('aria-pressed', String(plOn));
  plBtn.title = tr('quickPlayLearnTitle');
  if (plLbl) plLbl.textContent = plOn ? tr('quickPlayLearnOn') : tr('quickPlayLearnOff');

  if (cdbBtn) {
    const locked = isTournamentLocked() || isTournamentRunning();
    const cdbOn = prefs.cdbEvalsEnabled && !locked;
    cdbBtn.disabled = locked;
    cdbBtn.hidden = locked;
    cdbBtn.classList.toggle('is-active', cdbOn);
    cdbBtn.setAttribute('aria-pressed', String(cdbOn));
    cdbBtn.title = tr('cdbBtnTitle');
    if (cdbLbl) cdbLbl.textContent = tr('cdbBtnLabel');
  }

  eloBtn.title = tr('quickEloTitle');
  eloBtn.classList.remove('is-gold', 'is-green');
  const style = activeEloStyle();
  if (style === 'playLearn') {
    eloBtn.classList.add('is-green');
    eloBtn.textContent = livePlayLearnBadgeText();
  } else if (style === 'tournament') {
    const d = styleDerived(eloTracker.store.tournament);
    eloBtn.classList.add('is-gold');
    eloBtn.textContent = eloTracker.store.tournament.evaluatedMoves > 0
      ? `🏆 ELO ${d.roundedElo} · Δ${Math.round(d.avgCpLoss)}cp`
      : `🏆 ELO ${d.roundedElo}`;
  } else if (style === 'freePlay') {
    const d = styleDerived(eloTracker.store.freePlay);
    eloBtn.textContent = eloTracker.store.freePlay.evaluatedMoves > 0
      ? `🧩 ELO ${d.roundedElo} · Δ${Math.round(d.avgCpLoss)}cp`
      : `🧩 ELO ${d.roundedElo}`;
  } else {
    eloBtn.textContent = '📊 ELO';
  }
}

function renderStatus() {
  const left = byId('statusLeft');
  const right = byId('statusRight');
  const actionsRow = byId('statusActionsRow');
  const btnPlayNow = byId('btnPlayNow');
  const btnStopEngine = byId('btnStopEngine');
  const btnResumeEngine = byId('btnResumeEngine');
  const btnPlContinue = byId('btnPlayLearnContinue');
  const btnPlClear = byId('btnPlayLearnClear');
  const btnPlCancel = byId('btnPlayLearnCancel');
  const plBanner = byId('playLearnBanner');
  const summaryBtn = byId('gameSummaryBtn');
  left.innerHTML = '';
  right.innerHTML = '';

  const addSpinner = (cls = '') => {
    const sp = document.createElement('span');
    sp.className = `spinner ${cls}`.trim();
    left.appendChild(sp);
  };
  const addText = (text, cls = '') => {
    const s = document.createElement('span');
    s.className = `status-text ${cls}`.trim();
    s.textContent = text;
    left.appendChild(s);
  };

  let showPlayNow = false;
  let showStopEngine = false;
  let showResumeEngine = false;
  let showPlContinue = false;
  let showPlClear = false;
  let showPlCancel = false;
  let liveUnlimitedBanner = '';

  if (state.isEvaluatingPlayLearnUnlimited) {
    addSpinner('is-green');
    addText(tr('playLearnUnlimitedScanning'), 'is-green');
    showPlayNow = true;
    showPlCancel = true;

    const uSnap = state.playLearnUnlimitedSnapshot;
    if (uSnap && Array.isArray(uSnap.candidates) && uSnap.candidates.length) {
      const side = (state.playLearnUnlimitedCtx?.fen || liveFen()).split(' ')[1] === 'b' ? 'b' : 'w';
      const sign = side === 'b' ? -1 : 1;
      let leader = uSnap.candidates[0];
      for (const c of uSnap.candidates) {
        if ((c.scoreCpWhite * sign) > (leader.scoreCpWhite * sign)) leader = c;
      }
      const maxD = Math.max(uSnap.bestDepth || 1, ...uSnap.candidates.map((c) => c.depth || 1));
      const sumParts = uSnap.candidates
        .filter((c) => c.uciMove !== leader.uciMove)
        .map((c) => `${c.sanMove} (${formatScore(c.scoreCpWhite, prefs.evalFormat)})`);
      const summaryTail = sumParts.length ? sumParts.join(' · ') : formatScore(leader.scoreCpWhite, prefs.evalFormat);
      liveUnlimitedBanner = sumParts.length
        ? tr('playLearnUnlimitedLeading', {
            depth: maxD,
            san: leader.sanMove,
            score: formatScore(leader.scoreCpWhite, prefs.evalFormat),
            summary: summaryTail,
          })
        : `${tr('playLearnUnlimitedLeading', {
            depth: maxD,
            san: leader.sanMove,
            score: formatScore(leader.scoreCpWhite, prefs.evalFormat),
            summary: '',
          }).replace(/\s*·\s*$/, '')}`;
    }
  } else if (state.isEvaluatingPlayLearn) {
    addSpinner('is-gold');
    addText(tr('evaluatingPlayLearn', state.playLearnEvalProgress), 'is-gold');
  } else if (state.isCdbTurnThinking) {
    addSpinner('is-cyan');
    addText(tr('cdbThinking'), 'is-cyan');
  } else if (state.isEngineThinking) {
    addSpinner(state.activeTurnEngine === 'sf19' ? 'is-cyan' : '');
    if (state.activeTurnEngine === 'sf19') {
      if (state.sf19State === 'downloading') {
        addText(tr('sf19Loading', { pct: state.sf19DownloadPct }), 'is-cyan');
      } else {
        const sfLbl = getSf19Label();
        addText(
          isUnlimitedTime() ? tr('sf19ThinkingUnlimited', { label: sfLbl }) : tr('sf19Thinking', { label: sfLbl }),
          'is-cyan'
        );
      }
    } else {
      addText(isUnlimitedTime() ? tr('engineThinkingUnlimited') : tr('engineThinking'), 'is-green');
    }
    showPlayNow = true;
    showStopEngine = true;
  } else if (state.pendingEngineMove && isViewingLive()) {
    const pm = state.pendingEngineMove;
    const topLine = pm.snapshot?.lines?.[0];
    const san = topLine?.sanMove || (pm.bestUci ? uciToSan(pm.fen, pm.bestUci) : '…');
    const score = formatScore(topLine ? topLine.scoreCpWhite : state.evalCpWhite, prefs.evalFormat);
    const d = topLine?.depth || pm.snapshot?.depth || state.inspectorDepth || 1;
    addText(tr('engineReadyPending', { san, score, depth: d }), 'is-green');
    showPlayNow = true;
    if (state.engineTurnPaused || (isEngineVsEngine() && state.isSelfPlayPaused)) {
      showResumeEngine = true;
    }
  } else if (state.isHintSearching) {
    addSpinner('is-cyan');
    addText(tr('hintSearching'), 'is-cyan');
  } else if (isGameOver() && isViewingLive()) {
    let msg = '';
    if (state.loadedGameMeta && state.loadedGameMeta.result && state.loadedGameMeta.result !== '*') {
      const lm = state.loadedGameMeta;
      const tKey = classifyTerminationKey(lm.termination);
      const tMap = {
        resign: 'termFullResign',
        adjDraw: 'termFullAdjDraw',
        checkmate: 'termFullMate',
        threefold: 'termFullThreefold',
        fiftyMove: 'termFullFifty',
        timeout: 'termFullTimeout',
        stalemate: 'termFullStalemate',
        insufficient: 'termFullInsuff',
        other: 'termFullOther',
      };
      const termLabel = tr(tMap[tKey] || 'termFullOther');
      let evalSuffix = '';
      if (lm.finalEvalCpWhite != null && Number.isFinite(Number(lm.finalEvalCpWhite)) && Math.abs(lm.finalEvalCpWhite) < 85000) {
        const pawns = (lm.finalEvalCpWhite / 100).toFixed(2);
        const signed = lm.finalEvalCpWhite > 0 ? `+${pawns}` : pawns;
        const localized = prefs.lang === 'sl' ? signed.replace('.', ',') : signed;
        evalSuffix = ` (${localized})`;
      }
      const roundPrefix = lm.round ? `R${lm.round} · ` : '';
      msg = `${roundPrefix}${lm.result} · ${termLabel}${evalSuffix}`;
    } else if (state.status.type === 'checkmate') {
      msg = tr('checkmate', { winner: state.status.winner === 'w' ? tr('white') : tr('black') });
    } else if (state.status.type === 'timeout') {
      msg = tr('timeout', { winner: state.status.winner === 'w' ? tr('white') : tr('black') });
    } else if (state.status.type === 'adjudicatedResign') {
      msg = tr('adjudicatedResign', { winner: state.status.winner === 'w' ? tr('white') : tr('black') });
    } else {
      msg = tr(state.status.type);
    }
    addText(msg, 'is-gold');
  } else if (state.engineTurnPaused && isViewingLive() && !isHumanTurn() && !isEngineVsEngine()) {
    addText(tr('enginePaused'), 'is-gold');
    showResumeEngine = true;
  } else if (isPlayLearnPickActive()) {
    const pill = document.createElement('span');
    pill.className = 'mini-pill';
    pill.textContent = tr('playLearnPick', {
      picked: state.playLearnPicks.length,
      target: playLearnTargetCount(),
    });
    left.appendChild(pill);
    if (state.playLearnPicks.length >= 1) {
      showPlContinue = true;
      showPlClear = true;
    }
  } else if (!isViewingLive()) {
    addText(tr('reviewingPly', { ply: state.viewingPly, total: state.moveHistory.length }), 'is-cyan');
  } else {
    const g = createChess(displayedFen());
    const sideLabel = g.turn() === 'w' ? tr('white') : tr('black');
    const inCheck = g.in_check();
    addText(tr('toMove', { side: sideLabel }) + (inCheck ? tr('checkSuffix') : ''), inCheck ? 'is-check' : '');
  }

  // Persistent status action buttons (fixed slot height via .is-empty -> 0 px layout shift!)
  const hasSummaryCard = Boolean(summaryBtn && isGameOver() && isViewingLive() && state.lastGameSummary);
  if (actionsRow) {
    btnPlayNow.hidden = !showPlayNow;
    btnPlayNow.textContent = `▶ ${tr('playNow')}`;
    btnPlayNow.title = tr('playNowTitle');

    btnStopEngine.hidden = !showStopEngine;
    btnStopEngine.textContent = `■ ${tr('stop')}`;
    btnStopEngine.title = tr('stopEngineTitle');

    btnResumeEngine.hidden = !showResumeEngine;
    btnResumeEngine.textContent = `▶ ${tr('resume')}`;

    btnPlContinue.hidden = !showPlContinue;
    btnPlContinue.textContent = `▶ ${tr('continueBtn')}`;
    btnPlContinue.title = tr('continueTitle');

    btnPlClear.hidden = !showPlClear;
    btnPlClear.textContent = `✕ ${tr('clear')}`;
    btnPlClear.title = tr('playLearnClearTitle');

    if (btnPlCancel) {
      btnPlCancel.hidden = !showPlCancel;
      btnPlCancel.textContent = `✕ ${tr('cancel')}`;
    }

    const hasAnyAction = showPlayNow || showStopEngine || showResumeEngine || showPlContinue || showPlClear || showPlCancel;
    actionsRow.hidden = hasSummaryCard;
    actionsRow.classList.toggle('is-empty', !hasAnyAction);
  }

  // Right status badges
  if (prefs.tournamentMode) {
    const tPill = document.createElement('span');
    tPill.className = 'mini-pill';
    tPill.textContent = tr('tournamentBadge');
    right.appendChild(tPill);
  }

  if ((state.isEngineThinking || state.isEvaluatingPlayLearnUnlimited) && state.inspectorDepth > 0) {
    const dPill = document.createElement('span');
    dPill.className = 'mini-pill is-green';
    const knps = state.inspectorNps ? ` · ${Math.round(state.inspectorNps / 1000)}${tr('knpsShort')}` : '';
    dPill.textContent = `${tr('depthShort')}${state.inspectorDepth}${knps}`;
    right.appendChild(dPill);
  } else if (isEngineVsEngine() && !isGameOver()) {
    const pBtn = document.createElement('button');
    pBtn.type = 'button';
    pBtn.className = 'mini-pill';
    pBtn.textContent = state.isSelfPlayPaused ? tr('resume') : tr('pause');
    pBtn.addEventListener('click', async () => {
      if (state.tournament && state.tournament.status !== 'completed') {
        await toggleTournamentPauseResume();
        return;
      }
      if (state.isSelfPlayPaused) {
        state.isSelfPlayPaused = false;
        state.viewingPly = state.moveHistory.length;
        if (state.isAnalysisEnabled) {
          state.isAnalysisEnabled = false;
          await stopAnalysisOnly();
        }
        startClockIfNeeded();
        scheduleAutoTurn(100);
      } else {
        syncLiveClock({ forceFreezeAfterSettle: true });
        state.isSelfPlayPaused = true;
        await stopAllSearches();
      }
      renderAll();
    });
    right.appendChild(pBtn);
  } else if (isPlayLearnMode() && state.playLearnTotalMoves > 0) {
    const scoreEl = document.createElement('span');
    scoreEl.className = 'mini-pill is-green';
    scoreEl.textContent = tr('playLearnFirstTry', {
      hits: state.playLearnFirstTryHits,
      total: state.playLearnTotalMoves,
    });
    right.appendChild(scoreEl);
  } else if (state.isAnalysisEnabled) {
    const dur = getAnalysisDurationPreset();
    const aWrap = document.createElement('span');
    aWrap.className = 'mini-pill is-green';
    const knps = state.inspectorNps ? `${Math.round(state.inspectorNps / 1000)}${tr('knpsShort')}` : '…';
    aWrap.textContent = `${tr('depthShort')}${Math.max(1, state.inspectorDepth)} · ${knps} · ${formatElapsed(state.analysisElapsedSec)}/${getDurationLabel(dur)}`;
    right.appendChild(aWrap);
  }

  if (hasSummaryCard) {
    plBanner.hidden = true;
    plBanner.classList.add('is-empty');
  } else if (state.isEvaluatingPlayLearnUnlimited && liveUnlimitedBanner) {
    plBanner.hidden = false;
    plBanner.classList.remove('is-empty');
    plBanner.textContent = liveUnlimitedBanner;
    plBanner.title = liveUnlimitedBanner;
    plBanner.classList.add('is-success');
  } else if (isPlayLearnMode() && state.playLearnBanner) {
    plBanner.hidden = false;
    plBanner.classList.remove('is-empty');
    plBanner.textContent = state.playLearnBanner;
    plBanner.title = state.playLearnBanner;
    plBanner.classList.toggle('is-success', state.playLearnBannerIsSuccess);
  } else if (isCdbMatchMode() && state.cdbTurnNotice) {
    plBanner.hidden = false;
    plBanner.classList.remove('is-empty');
    plBanner.textContent = state.cdbTurnNotice;
    plBanner.title = state.cdbTurnNotice;
    plBanner.classList.toggle('is-success', !state.cdbHandedOver);
  } else if (state.currentOpening && state.currentOpening.name) {
    const opTxt = tr('openingBannerLabel', {
      eco: state.currentOpening.eco || 'UHO',
      name: state.currentOpening.name,
    });
    plBanner.hidden = false;
    plBanner.classList.remove('is-empty');
    plBanner.textContent = opTxt;
    plBanner.title = opTxt;
    plBanner.classList.add('is-success');
  } else {
    plBanner.hidden = false;
    plBanner.classList.add('is-empty');
    plBanner.textContent = '\u00a0';
    plBanner.title = '';
  }

  // End-of-game ELO summary card (1:1 with iOS ContentView)
  if (summaryBtn) {
    if (isGameOver() && isViewingLive() && state.lastGameSummary) {
      const s = state.lastGameSummary;
      const emoji = s.style === 'tournament' ? '🏆' : (s.style === 'playLearn' ? '🎯' : '🧩');
      const deltaStr = s.eloDelta >= 0 ? `+${s.eloDelta}` : `${s.eloDelta}`;
      summaryBtn.innerHTML = '';
      const topRow = document.createElement('div');
      topRow.className = 'game-summary-top';

      const eloEl = document.createElement('span');
      eloEl.className = `game-summary-elo ${s.eloDelta >= 0 ? 'is-up' : 'is-down'}`;
      eloEl.textContent = `${emoji} ELO ${s.newElo} (${deltaStr})`;
      topRow.appendChild(eloEl);

      if (s.perfElo != null) {
        const perfEl = document.createElement('span');
        perfEl.className = 'game-summary-perf';
        perfEl.textContent = `· ${tr('eloSummaryPerf', { val: s.perfElo })}`;
        topRow.appendChild(perfEl);
      }
      if (s.soloElo != null) {
        const soloEl = document.createElement('span');
        soloEl.className = 'game-summary-solo';
        soloEl.textContent = `· ${tr('eloSoloLabel')} ${s.soloElo}`;
        topRow.appendChild(soloEl);
      }

      const subRow = document.createElement('div');
      subRow.className = 'game-summary-sub';
      let subTxt = tr('eloSummaryLine', {
        cp: Math.round(s.avgCpLoss),
        wl: s.avgWinPctLoss.toFixed(1),
        top1: Math.round(s.exactTop1Rate),
      });
      if (s.firstTryRate != null) {
        subTxt += ` ${tr('eloSummaryFirstTry', { rate: Math.round(s.firstTryRate) })}`;
      }
      subRow.textContent = subTxt;

      summaryBtn.append(topRow, subRow);
      summaryBtn.hidden = false;
    } else {
      summaryBtn.hidden = true;
    }
  }
}

function renderActionGrid() {
  byId('lblUndo').textContent = tr('undo');
  byId('lblExport').textContent = tr('exportBtn');
  byId('lblNew').textContent = tr('newGame');
  byId('lblHint').textContent = state.isHintSearching ? tr('stop') : tr('hint');
  byId('lblAnalysis').textContent = tr('analysis');
  byId('lblLoad').textContent = tr('load');
  if (byId('lblMoves')) byId('lblMoves').textContent = tr('moves');
  if (byId('lblThinking')) byId('lblThinking').textContent = tr('thinking');
  if (byId('lblSettings')) byId('lblSettings').textContent = tr('settings');

  byId('btnUndo').disabled = !canUndo();

  const hintBtn = byId('btnHint');
  hintBtn.disabled = !canHint() && !state.isHintSearching;
  hintBtn.classList.remove('is-active-cyan', 'is-active-red');
  if (state.isHintSearching) hintBtn.classList.add('is-active-red');
  else if (!isTournamentLocked() && state.hintMove) hintBtn.classList.add('is-active-cyan');

  const anaBtn = byId('btnAnalysis');
  const tourRunning = isTournamentRunning();
  const anaActive = state.isAnalysisEnabled && !tourRunning;
  anaBtn.disabled = tourRunning;
  anaBtn.classList.toggle('is-active-green', anaActive);
  anaBtn.setAttribute('aria-pressed', String(anaActive));

  byId('btnTabMoves')?.classList.toggle('is-active-cyan', state.activePanelTab === 'moves');
  byId('btnTabThinking')?.classList.toggle('is-active-green', state.activePanelTab === 'thinking');

  // Single unified tab bar inside #inspectorCard (Poteze | Misli | Statistika | Nastavi)
  const iMoves = byId('btnInspTabMoves');
  const iThink = byId('btnInspTabThinking');
  const iStats = byId('btnInspTabStats');
  if (byId('lblInspTabMoves')) byId('lblInspTabMoves').textContent = tr('moves');
  if (byId('lblInspTabThinking')) byId('lblInspTabThinking').textContent = tr('thinking');
  if (byId('lblInspTabStats')) byId('lblInspTabStats').textContent = tr('tournStatsTab');
  if (iMoves) {
    const active = state.activePanelTab === 'moves';
    iMoves.classList.toggle('is-active-cyan', active);
    iMoves.setAttribute('aria-selected', String(active));
  }
  if (iThink) {
    const active = state.activePanelTab === 'thinking';
    iThink.classList.toggle('is-active-green', active);
    iThink.setAttribute('aria-selected', String(active));
  }
  if (iStats) {
    const active = state.activePanelTab === 'stats';
    iStats.classList.toggle('is-active-gold', active);
    iStats.setAttribute('aria-selected', String(active));
  }
}

function renderInspector() {
  const card = byId('inspectorCard');
  const titleEl = byId('inspectorTitle');
  const metricsEl = byId('inspectorMetrics');
  const scrollEl = byId('inspectorScroll');

  const isThinking = state.activePanelTab === 'thinking';
  const isStats = state.activePanelTab === 'stats';
  card.classList.toggle('is-thinking', isThinking);
  card.classList.toggle('is-stats', isStats);
  titleEl.className = isStats ? 'inspector-title-gold' : (isThinking ? 'inspector-title-green' : 'inspector-title-cyan');

  if (isStats) {
    renderTournamentStatsInInspector(scrollEl, titleEl, metricsEl);
    return;
  }

  lastStatsOverlayRenderKey = '';

  if (!isThinking) {
    titleEl.textContent = tr('movesHeading', { ply: state.viewingPly, total: state.moveHistory.length });
    metricsEl.textContent = '';

    const labCards = buildLabInspectorCardsFragment();

    if (!state.moveHistory.length) {
      scrollEl.innerHTML = '';
      scrollEl.appendChild(labCards);
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'inspector-empty';
      emptyDiv.textContent = tr('movesEmpty');
      scrollEl.appendChild(emptyDiv);
      return;
    }

    const list = document.createElement('div');
    list.className = 'moves-list';

    let i = 0;
    while (i < state.moveHistory.length) {
      const rec = state.moveHistory[i];
      const row = document.createElement('div');
      row.className = 'move-row';

      const num = document.createElement('span');
      num.className = 'move-num';
      num.textContent = `${rec.fullmove}.`;
      row.appendChild(num);

      if (rec.color === 'w') {
        const wPly = i + 1;
        row.appendChild(makePlyChip(rec.san, wPly));
        if (i + 1 < state.moveHistory.length && state.moveHistory[i + 1].color === 'b') {
          const bPly = i + 2;
          row.appendChild(makePlyChip(state.moveHistory[i + 1].san, bPly));
          i += 2;
        } else {
          row.appendChild(document.createElement('span'));
          i += 1;
        }
      } else {
        const dots = document.createElement('span');
        dots.className = 'ply-placeholder';
        dots.textContent = '...';
        row.appendChild(dots);
        row.appendChild(makePlyChip(rec.san, i + 1));
        i += 1;
      }
      list.appendChild(row);
    }

    scrollEl.innerHTML = '';
    scrollEl.appendChild(labCards);
    scrollEl.appendChild(list);
    const curBtn = list.querySelector('.ply-chip.is-current');
    if (curBtn) curBtn.scrollIntoView({ block: 'nearest' });
  } else {
    const dur = getAnalysisDurationPreset();
    const rt = state.engineRuntime || engine.getRuntimeInfo();
    titleEl.textContent = state.isAnalysisEnabled
      ? `${getBackendBadgeLabel(rt)} · ${formatElapsed(state.analysisElapsedSec)} / ${getDurationLabel(dur)}`
      : tr('thinkingHeadingIdle', { backend: getBackendBadgeLabel(rt), hash: rt.hashMB });

    const knps = state.inspectorNps ? Math.round(state.inspectorNps / 1000) : 0;
    const wakeTag = wakeLockSentinel ? ` · ${tr('wakeLockActive')}` : '';
    metricsEl.textContent = state.inspectorDepth > 0
      ? `${tr('depthShort')}${state.inspectorDepth} · ${formatScore(state.evalCpWhite, prefs.evalFormat)} · ${knps} ${tr('knpsShort')}${wakeTag}`
      : '';

    const frag = document.createDocumentFragment();
    frag.appendChild(buildLabInspectorCardsFragment());

    if (isPlayLearnMode() && state.playLearnLastSnapshot) {
      const plSnap = state.playLearnLastSnapshot;
      const recap = document.createElement('div');
      recap.className = 'pl-recap';
      const head = document.createElement('div');
      head.className = 'pl-recap-title';
      head.textContent = tr('playLearnBestHeader', {
        san: plSnap.bestSan,
        score: formatScore(plSnap.bestScoreCpWhite, prefs.evalFormat),
      });
      recap.appendChild(head);
      const chips = document.createElement('div');
      chips.className = 'pl-chips';
      for (const c of plSnap.candidates) {
        const ch = document.createElement('span');
        ch.className = `pl-chip ${c.isGood ? 'is-good' : ''}`;
        ch.textContent = `${c.sanMove} ${formatScore(c.scoreCpWhite, prefs.evalFormat)} ${c.isGood ? '✓' : '✗'}`;
        chips.appendChild(ch);
      }
      recap.appendChild(chips);
      frag.appendChild(recap);
    }

    if (!state.inspectorLines.length) {
      const empty = document.createElement('div');
      empty.className = 'inspector-empty';
      if (state.engineState !== 'ready') {
        empty.textContent = tr('thinkingWaiting');
      } else if (state.isEvaluatingPlayLearnUnlimited || state.isEvaluatingPlayLearn) {
        empty.textContent = tr('thinkingDeepeningPicks');
      } else if (state.isEngineThinking || state.isAnalyzing || wantsDualEngineEvals() || state.isHintSearching) {
        empty.textContent = tr('thinkingSearching');
      } else {
        empty.textContent = tr('thinkingEmpty');
      }
      frag.appendChild(empty);
    } else {
      const list = document.createElement('div');
      list.className = 'pv-list';
      for (const line of state.inspectorLines) {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'pv-row';
        if (line.rank === 1) row.classList.add('is-best');
        if (line.isQualityGood) row.classList.add('is-good');

        const rk = document.createElement('span');
        rk.className = 'pv-rank';
        rk.textContent = `#${line.rank}`;

        const sc = document.createElement('span');
        sc.className = 'pv-score';
        sc.textContent = formatScore(line.scoreCpWhite, prefs.evalFormat);

        const mv = document.createElement('span');
        mv.className = 'pv-moves';
        mv.textContent = line.sanPv || line.sanMove;

        row.append(rk, sc, mv);
        row.addEventListener('click', () => playAnalysisCandidate(line));
        list.appendChild(row);
      }
      frag.appendChild(list);
    }

    // ChessDB (Top-5) block directly below 8zVC lines when CDB toggle is ON
    if (prefs.cdbEvalsEnabled && !isTournamentLocked() && !isTournamentRunning()) {
      const cdbPanel = document.createElement('div');
      cdbPanel.className = 'cdb-panel';
      const head = document.createElement('div');
      head.className = 'cdb-panel-head';
      const hTitle = document.createElement('span');
      hTitle.textContent = tr('cdbPanelHeading');
      const hStat = document.createElement('span');
      hStat.className = 'cdb-panel-status';

      const cdbSt = state.cdbEvalState;
      const curKey = cdbFenKey(displayedFen());
      const matchesCur = cdbSt.fenKey === curKey;

      if (!matchesCur || cdbSt.status === 'loading') {
        hStat.textContent = tr('cdbLoading');
        head.append(hTitle, hStat);
        cdbPanel.appendChild(head);
        const note = document.createElement('div');
        note.className = 'cdb-panel-note';
        note.textContent = tr('cdbLoading');
        cdbPanel.appendChild(note);
      } else if (cdbSt.status === 'ok' && cdbSt.top5?.length) {
        hStat.textContent = tr('cdbMovesCount', { n: cdbSt.moves.length });
        head.append(hTitle, hStat);
        cdbPanel.appendChild(head);

        const cList = document.createElement('div');
        cList.className = 'cdb-pv-list';
        for (const cm of cdbSt.top5) {
          const row = document.createElement('button');
          row.type = 'button';
          row.className = `cdb-pv-row${cm.rank === 1 ? ' is-best' : ''}`;

          const rk = document.createElement('span');
          rk.className = 'cdb-pv-rank';
          rk.textContent = `#${cm.rank}`;

          const sc = document.createElement('span');
          sc.className = 'cdb-score-chip';
          sc.textContent = formatScore(cm.scoreCpWhite, prefs.evalFormat);

          const san = document.createElement('span');
          san.className = 'cdb-pv-san';
          san.textContent = cm.san;

          row.append(rk, sc, san);
          if (cm.note || cm.winrate != null) {
            const meta = document.createElement('span');
            meta.className = 'cdb-pv-meta';
            meta.textContent = cm.note || `${cm.winrate.toFixed(1)}%`;
            row.appendChild(meta);
          }
          row.addEventListener('click', () => playAnalysisCandidate({ uciMove: cm.uci }));
          cList.appendChild(row);
        }
        cdbPanel.appendChild(cList);
      } else if (cdbSt.status === 'error') {
        hStat.textContent = '';
        head.append(hTitle, hStat);
        cdbPanel.appendChild(head);
        const note = document.createElement('div');
        note.className = 'cdb-panel-note';
        note.textContent = tr('cdbError');
        cdbPanel.appendChild(note);
      } else {
        hStat.textContent = '';
        head.append(hTitle, hStat);
        cdbPanel.appendChild(head);
        const note = document.createElement('div');
        note.className = 'cdb-panel-note';
        note.textContent = tr('cdbOutOfBook');
        cdbPanel.appendChild(note);
      }
      frag.appendChild(cdbPanel);
    }

    scrollEl.innerHTML = '';
    scrollEl.appendChild(frag);
  }
}

function makePlyChip(san, ply) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ply-chip';
  if (state.viewingPly === ply) btn.classList.add('is-current');
  btn.textContent = san;
  btn.addEventListener('click', () => selectPly(ply));
  return btn;
}

function renderAll() {
  renderHeader();
  renderNnueBanner();
  renderSwUpdateBanner();
  renderTournamentBar();
  renderClocks();
  renderEvalBar();
  renderBoard();
  renderBoardOverlays();
  renderNavStrip();
  renderQuickModeBar();
  renderLabToolsBar();
  syncRightColumnStatsLayout();
  renderStatus();
  renderActionGrid();
  renderInspector();
  syncMutualLinks();
}

// ── Modal: New Game ──
const SINGLE_HUMAN_SIDES = new Set(['white', 'black', 'random', 'twoPlayer']);

function openNewGameModal() {
  if (state.playMode === 'playWhite' || state.playMode === 'playLearnWhite') state.draftSide = 'white';
  else if (state.playMode === 'playBlack' || state.playMode === 'playLearnBlack') state.draftSide = 'black';
  else if (state.playMode === 'twoPlayer') state.draftSide = 'twoPlayer';
  else state.draftSide = 'white'; // Safe fallback to Play White for legacy/engine-match modes
  state.draftPlayLearn = isPlayLearnMode();
  state.draftCdbPolicy = prefs.cdbMovePolicy;
  state.draftTimeControl = prefs.timeControl;
  state.draftStrength = prefs.strength;
  state.draftStartPos = state.currentOpening ? 'tcec' : 'standard';
  renderNewGameModalContent();
  byId('modalNewGame').showModal();
}

function renderNewGameModalContent() {
  const isTournTab = state.draftNewTab === 'tournament';
  byId('newGameTitle').textContent = tr('newGameTitle');
  byId('modalNewGame').querySelector('.modal-close').textContent = tr('cancel');

  const tabSingle = byId('btnNewTabSingle');
  const tabTourn = byId('btnNewTabTournament');
  tabSingle.textContent = tr('newTabSingle');
  tabTourn.textContent = tr('newTabTournament');
  tabSingle.className = `pill-btn ${!isTournTab ? 'is-active-green' : ''}`;
  tabTourn.className = `pill-btn ${isTournTab ? 'is-active-gold' : ''}`;

  byId('newSinglePane').hidden = isTournTab;
  byId('newTournamentPane').hidden = !isTournTab;

  byId('newSecSide').textContent = tr('secSideMode');
  byId('newSecStartPos').textContent = tr('secStartPos');
  byId('btnStartPosStandard').textContent = tr('startPosStandard');
  byId('btnStartPosTcec').textContent = tr('startPosTcec');
  byId('btnStartPosStandard').className = `pill-btn ${state.draftStartPos === 'standard' ? 'is-active-cyan' : ''}`;
  byId('btnStartPosTcec').className = `pill-btn ${state.draftStartPos === 'tcec' ? 'is-active-gold' : ''}`;
  const spHint = byId('newStartPosHint');
  spHint.textContent = tr('startPosTcecHint');
  spHint.hidden = state.draftStartPos !== 'tcec';

  byId('newSecPlayLearn').textContent = tr('secPlayLearn');
  byId('newPlToggleLabel').textContent = tr('playLearnToggleLabel');
  byId('newPlToggleDesc').textContent = tr('playLearnToggleDesc');
  byId('newSecTime').textContent = tr('secTimeControl');
  byId('newSecStrength').textContent = tr('secStrength');
  byId('btnStartNewGame').textContent = isTournTab
    ? tr('tournStartBtn', { n: state.draftTournGames })
    : tr('startGame');

  // Tournament tab controls
  const savedCard = byId('newTournSavedCard');
  if (savedCard) {
    if (state.tournament) {
      const stats = computeTournamentStats(state.tournament);
      savedCard.hidden = false;
      byId('newTournSavedHead').textContent = tr('tournSavedHead', {
        done: stats.completed,
        total: stats.totalGames,
      });
      const mLbl = getTournamentMatchupLabel(state.tournament.matchup);
      byId('newTournSavedStats').textContent = `${mLbl} · +${stats.winsA} =${stats.draws} -${stats.lossesA} · Ptnml [${stats.ptnml.join(',')}] · ΔElo ${stats.eloStr}`;
      const bRes = byId('btnModalTournResume');
      bRes.hidden = state.tournament.status === 'completed';
      bRes.textContent = tr('tournResumeBtn');
      const bExp = byId('btnModalTournExport');
      bExp.disabled = stats.completed === 0;
      bExp.textContent = tr('tournExportBtn');
      const bMd = byId('btnModalTournExportMd');
      if (bMd) {
        bMd.disabled = stats.completed === 0;
        bMd.textContent = tr('tournMdFullBtn');
      }
      byId('btnModalTournClear').textContent = tr('tournClearBtn');
    } else {
      savedCard.hidden = true;
    }
  }

  byId('tournSecMatchup').textContent = tr('tournSecMatchup');
  byId('btnTournMatchCdb').textContent = tr('tournMatch8zvcCdb');
  byId('btnTournMatchSelf').textContent = tr('tournMatch8zvc8zvc');
  if (byId('btnTournMatchSf19')) {
    byId('btnTournMatchSf19').textContent = tr('tournMatch8zvcSf19');
    byId('btnTournMatchSf19').className = `pill-btn ${state.draftTournMatchup === 'z8vcVsSf19' ? 'is-active-gold' : ''}`;
  }
  if (byId('btnTournMatchCdbSf19')) {
    byId('btnTournMatchCdbSf19').textContent = tr('tournMatch8zvcCdbSf19');
    byId('btnTournMatchCdbSf19').className = `pill-btn ${state.draftTournMatchup === 'z8vcVsCdbSf19' ? 'is-active-gold' : ''}`;
  }
  byId('btnTournMatchCdb').className = `pill-btn ${state.draftTournMatchup === 'z8vcVsCdb' ? 'is-active-gold' : ''}`;
  byId('btnTournMatchSelf').className = `pill-btn ${state.draftTournMatchup === 'engineVsEngine' ? 'is-active-gold' : ''}`;

  const tCdbBox = byId('tournCdbPolicyBox');
  if (tCdbBox) {
    tCdbBox.hidden = !isCdbTournamentMatchup(state.draftTournMatchup);
    byId('tournCdbPolicyLabel').textContent = tr('cdbPolicyLabel');
    byId('btnTournCdbBest').textContent = tr('cdbPolicyBest');
    byId('btnTournCdbVariety').textContent = tr('cdbPolicyVariety');
    byId('btnTournCdbBest').className = `pill-btn ${state.draftCdbPolicy === 'best' ? 'is-active-cyan' : ''}`;
    byId('btnTournCdbVariety').className = `pill-btn ${state.draftCdbPolicy === 'variety' ? 'is-active-cyan' : ''}`;
  }

  byId('tournSecGames').textContent = tr('tournSecGames');
  const gWrap = byId('tournGamesChoices');
  gWrap.innerHTML = '';
  for (const n of TOURNAMENT_GAME_COUNTS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.tournGames = String(n);
    b.className = `pill-btn ${state.draftTournGames === n ? 'is-active-green' : ''}`;
    b.textContent = tr('tournGamesOption', { n, pairs: n / 2 });
    b.addEventListener('click', () => {
      state.draftTournGames = n;
      renderNewGameModalContent();
    });
    gWrap.appendChild(b);
  }

  byId('tournSecAdjudicate').textContent = tr('tournSecAdjudicate');
  byId('tournAdjLabel').textContent = tr('tournAdjLabel');
  byId('tournAdjDesc').textContent = tr('tournAdjDesc');
  byId('tournAdjudicateToggle').checked = state.draftTournAdjudicate;

  if (!SINGLE_HUMAN_SIDES.has(state.draftSide)) {
    state.draftSide = 'white';
  }
  const sideWrap = byId('newSideChoices');
  sideWrap.innerHTML = '';
  const sides = [
    { id: 'white', label: tr('modeWhite'), cls: 'is-active-green' },
    { id: 'black', label: tr('modeBlack'), cls: 'is-active-green' },
    { id: 'random', label: tr('modeRandom'), cls: 'is-active-cyan' },
    { id: 'twoPlayer', label: tr('mode2P'), cls: 'is-active-cyan' },
  ];
  for (const s of sides) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.sideId = s.id;
    b.className = `pill-btn ${state.draftSide === s.id ? s.cls : ''}`;
    b.textContent = s.label;
    b.addEventListener('click', () => {
      state.draftSide = s.id;
      if (s.id !== 'white' && s.id !== 'black' && s.id !== 'random') {
        state.draftPlayLearn = false;
      }
      renderNewGameModalContent();
    });
    sideWrap.appendChild(b);
  }

  const cdbPolicyBox = byId('newCdbPolicyBox');
  if (cdbPolicyBox) {
    // Single Game is 100% human play; engine/CDB matchups live exclusively in Internal Tournament.
    cdbPolicyBox.hidden = true;
  }

  const plToggle = byId('newPlayLearnToggle');
  plToggle.checked = state.draftPlayLearn;
  const plPitch = byId('newPlayLearnPitch');
  plPitch.textContent = tr('playLearnPitch');
  plPitch.hidden = !state.draftPlayLearn;

  const tcWrap = byId('newTimeChoices');
  tcWrap.innerHTML = '';
  for (const grp of TIME_CONTROL_GROUPS) {
    const groupEl = document.createElement('div');
    groupEl.className = 'tc-group';
    if (grp.id !== 'unlimited') {
      const lbl = document.createElement('span');
      lbl.className = 'tc-group-label';
      if (grp.id === 'tcec') lbl.classList.add('is-tcec');
      else if (grp.id === 'classical') lbl.classList.add('is-fide');
      lbl.textContent = tr(grp.titleKey);
      groupEl.appendChild(lbl);
    }

    const pills = document.createElement('div');
    pills.className = 'tc-pills';
    for (const tcId of grp.ids) {
      const tc = TIME_CONTROLS[tcId];
      if (!tc) continue;
      const b = document.createElement('button');
      b.type = 'button';
      const activeCls = grp.id === 'tcec' ? 'is-active-cyan' : 'is-active-gold';
      const isInf = tc.id === 'untimed';
      b.className = `pill-btn tc-pill ${isInf ? 'tc-pill-unlimited' : ''} ${state.draftTimeControl === tc.id ? activeCls : ''}`.trim();
      b.dataset.tcId = tc.id;
      if (isInf) {
        const glyph = document.createElement('span');
        glyph.className = 'tc-inf-glyph';
        glyph.textContent = '∞';
        const txt = document.createElement('span');
        txt.textContent = tr('tcGroupUnlimited');
        b.append(glyph, txt);
      } else {
        b.textContent = tc.label;
      }
      b.addEventListener('click', () => {
        state.draftTimeControl = tc.id;
        renderNewGameModalContent();
      });
      pills.appendChild(b);
    }
    groupEl.appendChild(pills);
    tcWrap.appendChild(groupEl);
  }

  const tcNoteEl = byId('newTimeNote');
  if (tcNoteEl) {
    if (isTournTab && state.draftTimeControl === 'untimed') {
      tcNoteEl.textContent = tr('tournNoUnlimitedHint');
      tcNoteEl.classList.remove('is-cyan');
      tcNoteEl.hidden = false;
    } else {
      const activeTc = TIME_CONTROLS[state.draftTimeControl];
      if (activeTc?.noteKey) {
        tcNoteEl.textContent = tr(activeTc.noteKey);
        tcNoteEl.classList.toggle('is-cyan', activeTc.group === 'tcec');
        tcNoteEl.hidden = false;
      } else {
        tcNoteEl.hidden = true;
      }
    }
  }

  const stWrap = byId('newStrengthChoices');
  stWrap.innerHTML = '';
  for (const sid of STRENGTH_ORDER) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `pill-btn ${state.draftStrength === sid ? 'is-active-cyan' : ''}`;
    b.textContent = getStrengthLabel(sid);
    b.addEventListener('click', () => {
      state.draftStrength = sid;
      renderNewGameModalContent();
    });
    stWrap.appendChild(b);
  }
}

// ── Modal: Load Game / Position (Top 20 ChessBest + PGN/FEN/File) ──
function openLoadModal() {
  byId('loadTopError').hidden = true;
  byId('loadCustomError').hidden = true;
  renderLoadModalContent();
  byId('modalLoad').showModal();
}

function renderLoadModalContent() {
  byId('loadTitle').textContent = tr('loadTitle');
  byId('modalLoad').querySelector('.modal-close').textContent = tr('cancel');
  const tabTop = byId('btnLoadTabTop20');
  const tabCust = byId('btnLoadTabCustom');
  const tabImg = byId('btnLoadTabImageFen');
  tabTop.textContent = tr('tabTop20');
  tabCust.textContent = tr('tabCustom');
  if (tabImg) tabImg.textContent = tr('tabImageFen');
  tabTop.className = `pill-btn ${state.loadTab === 'top20' ? 'is-active-gold' : ''}`;
  tabCust.className = `pill-btn ${state.loadTab === 'custom' ? 'is-active-cyan' : ''}`;
  if (tabImg) tabImg.className = `pill-btn ${state.loadTab === 'image' ? 'is-active-green' : ''}`;

  byId('loadPaneTop20').hidden = state.loadTab !== 'top20';
  byId('loadPaneCustom').hidden = state.loadTab !== 'custom';
  const paneImg = byId('loadPaneImageFen');
  if (paneImg) paneImg.hidden = state.loadTab !== 'image';
  byId('topGamesSearch').placeholder = tr('searchPlaceholder');
  byId('loadCustomIntro').textContent = tr('loadCustomIntro');
  byId('btnUploadPgn').textContent = tr('uploadFile');
  byId('btnPastePgn').textContent = tr('pasteClipboard');
  byId('btnSampleMate2').textContent = tr('mateIn2Fen');
  byId('btnClearLoadText').textContent = tr('clear');
  byId('loadTextInput').placeholder = tr('loadPlaceholder');
  byId('btnLoadSubmit').textContent = tr('loadSubmit');

  renderTopGamesList();
  imageToFenController?.render();
}

function renderTopGamesList() {
  const list = byId('topGamesList');
  const q = state.topGamesQuery.trim().toLowerCase();
  const filtered = q
    ? TOP_CHESSBEST_GAMES.filter((g) =>
        g.white.toLowerCase().includes(q) ||
        g.black.toLowerCase().includes(q) ||
        g.event.toLowerCase().includes(q) ||
        g.year.includes(q) ||
        g.eco.toLowerCase().includes(q) ||
        g.subtitleEN.toLowerCase().includes(q) ||
        g.subtitleSL.toLowerCase().includes(q)
      )
    : TOP_CHESSBEST_GAMES;

  list.innerHTML = '';
  if (!filtered.length) {
    list.innerHTML = `<div class="inspector-empty">${tr('noGamesFound')}</div>`;
    return;
  }

  for (const game of filtered) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'game-item';
    btn.dataset.gameId = String(game.id);
    const sub = prefs.lang === 'sl' ? game.subtitleSL : game.subtitleEN;
    btn.innerHTML = `
      <div class="game-item-top">
        <div><span class="game-item-num">#${game.id}</span><span class="game-item-players">${game.white} – ${game.black}</span></div>
        <span class="game-item-res ${game.result === '0-1' ? 'is-black' : ''}">${game.result}</span>
      </div>
      <div class="game-item-meta">${game.event} (${game.year}) · ${game.eco}</div>
      <div class="game-item-sub">${sub}</div>
    `;
    btn.addEventListener('click', async () => {
      const err = await loadPositionOrPgn(game.pgn);
      if (err) {
        const el = byId('loadTopError');
        el.textContent = err;
        el.hidden = false;
      } else {
        byId('modalLoad').close();
      }
    });
    list.appendChild(btn);
  }
}

// ── Modal: Export PGN / FEN ──
function openExportModal() {
  byId('exportTitle').textContent = tr('exportTitle');
  byId('modalExport').querySelector('.modal-close').textContent = tr('close');
  byId('exportPgnLabel').textContent = tr('pgnLabel');
  byId('exportFenLabel').textContent = tr('fenLabel');
  byId('btnCopyPgn').textContent = tr('copyPgn');
  byId('btnDownloadPgn').textContent = tr('downloadPgn');
  byId('btnCopyFen').textContent = tr('copyFen');
  byId('exportPgnText').value = exportPgn();
  byId('exportFenText').value = displayedFen();

  const tournSec = byId('exportTournamentSection');
  if (tournSec) {
    if (state.tournament && state.tournament.games?.length > 0) {
      const stats = computeTournamentStats(state.tournament);
      tournSec.hidden = false;
      byId('exportTournLabel').textContent = tr('tournExportSectionLabel', {
        done: stats.completed,
        total: stats.totalGames,
      });
      byId('exportTournSummary').textContent = `+${stats.winsA} =${stats.draws} -${stats.lossesA} · Ptnml [${stats.ptnml.join(',')}] · ΔElo ${stats.eloStr}`;
      byId('btnCopyTournPgn').textContent = tr('tournCopyBtn');
      byId('btnDownloadTournPgn').textContent = tr('tournExportBtn');
      const btnExpMd = byId('btnDownloadTournMd');
      if (btnExpMd) btnExpMd.textContent = tr('tournMdFullBtn');
    } else {
      tournSec.hidden = true;
    }
  }

  byId('exportToast').hidden = true;
  byId('modalExport').showModal();
}

// ── Modal: Settings & About ──
function openSettingsModal(scrollToElo = false) {
  byId('cacheToast').hidden = true;
  byId('eloResetConfirmBar').hidden = true;
  byId('eloResetToast').hidden = true;
  if (byId('engineEloResetConfirmBar')) byId('engineEloResetConfirmBar').hidden = true;
  if (byId('engineEloToast')) byId('engineEloToast').hidden = true;
  const archDet = byId('archResearchDetails');
  if (archDet && !archDet.dataset.userToggled) {
    archDet.open = window.innerWidth >= 768;
  }
  renderSettingsModalContent();
  byId('modalSettings').showModal();
  if (scrollToElo) {
    byId('eloStatsSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function makeArchItem(titleText, bodyText) {
  const li = document.createElement('li');
  const strong = document.createElement('strong');
  strong.textContent = `${titleText} `;
  li.append(strong, document.createTextNode(bodyText));
  return li;
}

function renderArchResearchBlock() {
  const wLabel = byId('nnueWeightsLabel');
  const wActive = byId('nnueWeightActivePill');
  const wRd = byId('nnueWeightRdPill');
  if (wLabel) wLabel.textContent = tr('nnueWeightsLabel');
  if (wActive) wActive.textContent = `● ${tr('nnueActiveLive')}`;
  if (wRd) wRd.textContent = `◌ ${tr('nnueGen1Status')}`;

  const sumEl = byId('archSummaryTitle');
  const bodyEl = byId('archResearchBody');
  if (!sumEl || !bodyEl) return;
  sumEl.textContent = tr('archTitle');
  bodyEl.innerHTML = '';

  // Card 1: LIVE
  const liveCard = document.createElement('div');
  liveCard.className = 'arch-card is-live';
  const liveHead = document.createElement('div');
  liveHead.className = 'arch-card-head';
  const liveBadge = document.createElement('span');
  liveBadge.className = 'arch-badge is-live';
  liveBadge.textContent = tr('archBadgeLive');
  const liveSub = document.createElement('span');
  liveSub.className = 'arch-card-sub';
  liveSub.textContent = tr('archLiveSub');
  liveHead.append(liveBadge, liveSub);
  const liveList = document.createElement('ul');
  liveList.className = 'arch-list';
  liveList.append(
    makeArchItem(tr('archLiveEngineTitle'), tr('archLiveEngineBody')),
    makeArchItem(tr('archLiveUxTitle'), tr('archLiveUxBody'))
  );
  liveCard.append(liveHead, liveList);

  // Card 2: ARENA · R&D
  const rdCard = document.createElement('div');
  rdCard.className = 'arch-card is-rd';
  const rdHead = document.createElement('div');
  rdHead.className = 'arch-card-head';
  const rdBadge = document.createElement('span');
  rdBadge.className = 'arch-badge is-rd';
  rdBadge.textContent = tr('archBadgeRd');
  const rdSub = document.createElement('span');
  rdSub.className = 'arch-card-sub';
  rdSub.textContent = tr('archRdSub');
  rdHead.append(rdBadge, rdSub);
  const rdList = document.createElement('ul');
  rdList.className = 'arch-list';
  rdList.append(
    makeArchItem(tr('archRdNnueTitle'), tr('archRdNnueBody')),
    makeArchItem(tr('archRdRetroTitle'), tr('archRdRetroBody')),
    makeArchItem(tr('archRdRoseTitle'), tr('archRdRoseBody')),
    makeArchItem(tr('archRdArenaTitle'), tr('archRdArenaBody'))
  );
  rdCard.append(rdHead, rdList);

  // Cross-domain root note
  const crossEl = document.createElement('p');
  crossEl.className = 'arch-cross';
  crossEl.textContent = tr('archCrossDomain');

  // 3 clean links (Viridithas GitHub, ChessBest.org, BD x AI Lab)
  const linksRow = document.createElement('div');
  linksRow.className = 'arch-links';

  const aViri = document.createElement('a');
  aViri.id = 'archLinkViridithas';
  aViri.className = 'arch-link is-gold';
  aViri.href = 'https://github.com/cosmobobak/viridithas';
  aViri.target = '_blank';
  aViri.rel = 'noopener noreferrer';
  aViri.textContent = `${tr('archLinkViridithas')} ↗`;

  const aCb = document.createElement('a');
  aCb.id = 'archLinkChessBest';
  aCb.className = 'arch-link';
  aCb.href = resolveChessBestHref();
  aCb.target = '_blank';
  aCb.rel = 'noopener noreferrer';
  aCb.textContent = `${tr('archLinkChessBest')} ↗`;
  aCb.addEventListener('click', (e) => handleChessBestStandaloneClick(e, aCb, false));

  const aLab = document.createElement('a');
  aLab.id = 'archLinkLab';
  aLab.className = 'arch-link is-green';
  aLab.href = 'https://www.mdlxdcc.org/';
  aLab.textContent = `${tr('archLinkLab')} ↗`;

  linksRow.append(aViri, aCb, aLab);
  bodyEl.append(liveCard, rdCard, crossEl, linksRow);
}

function makeEloChip(label, value, colorCls = '') {
  const chip = document.createElement('div');
  chip.className = 'elo-chip';
  const k = document.createElement('span');
  k.className = 'elo-chip-k';
  k.textContent = label;
  const v = document.createElement('span');
  v.className = `elo-chip-v ${colorCls}`.trim();
  v.textContent = value;
  chip.append(k, v);
  return chip;
}

function renderEloStatsSection() {
  byId('setSecElo').textContent = tr('secEloStats');
  byId('btnEloReset').textContent = `↺ ${tr('eloResetBtn')}`;
  byId('eloResetConfirmMsg').textContent = tr('eloResetConfirmMsg');
  byId('btnEloResetCancel').textContent = tr('cancel');
  byId('btnEloResetConfirm').textContent = tr('eloResetConfirmYes');

  const wrap = byId('eloCardsList');
  wrap.innerHTML = '';
  const store = eloTracker.store;

  const makeStandardCard = (emoji, label, sub, stats, cls, showAssist) => {
    const d = styleDerived(stats);
    const hasMoves = stats.evaluatedMoves > 0;
    const card = document.createElement('div');
    card.className = `elo-card ${cls}`;

    const head = document.createElement('div');
    head.className = 'elo-card-head';
    const title = document.createElement('span');
    title.className = 'elo-card-title';
    title.textContent = `${emoji} ${label}`;
    const badges = document.createElement('div');
    badges.className = 'elo-card-badges';
    const rating = document.createElement('span');
    rating.className = `elo-rating-badge ${cls}`;
    rating.textContent = `ELO ${d.roundedElo}`;
    badges.appendChild(rating);
    head.append(title, badges);

    const subEl = document.createElement('div');
    subEl.className = 'elo-card-sub';
    subEl.textContent = sub;

    const chips = document.createElement('div');
    chips.className = 'elo-chips';
    chips.append(
      makeEloChip(tr('eloChipWdl'), `${stats.wins}/${stats.draws}/${stats.losses}`),
      makeEloChip(tr('eloChipAcpl'), hasMoves ? `${Math.round(d.avgCpLoss)} cp` : '—', 'is-green'),
      makeEloChip(tr('eloChipWinLoss'), hasMoves ? `${d.avgWinPctLoss.toFixed(1)} %` : '—', 'is-cyan'),
      makeEloChip(tr('eloChipTop1'), hasMoves ? `${Math.round(d.exactTop1Rate)} %` : '—', 'is-gold')
    );

    const meta = document.createElement('div');
    meta.className = 'elo-card-meta';
    const metaLeft = document.createElement('span');
    if (stats.lastGamePerfElo != null) {
      const strong = document.createElement('strong');
      strong.textContent = `${tr('eloLastPerf', { val: Math.round(stats.lastGamePerfElo) })} · `;
      metaLeft.appendChild(strong);
    }
    metaLeft.appendChild(document.createTextNode(tr('eloMovesCount', { val: stats.evaluatedMoves })));
    meta.appendChild(metaLeft);

    if (showAssist) {
      const assist = document.createElement('span');
      assist.textContent = tr('eloAssistCounts', {
        undos: d.avgUndosPerGame.toFixed(1),
        hints: d.avgHintsPerGame.toFixed(1),
      });
      meta.appendChild(assist);
    }

    card.append(head, subEl, chips, meta);
    return card;
  };

  // 1. Tournament Card
  wrap.appendChild(makeStandardCard(
    '🏆',
    tr('eloTournamentLabel'),
    tr('eloTournamentSub'),
    store.tournament,
    'is-gold',
    false
  ));

  // 2. Play & Learn Card (dual ELO + 1st-try Solo ELO + exact deviation vs 8zVC #1)
  {
    const stats = store.playLearn;
    const extra = store.playLearnExtra;
    const d = styleDerived(stats);
    const ex = playLearnExtraDerived(extra);
    const card = document.createElement('div');
    card.className = 'elo-card is-green';

    const head = document.createElement('div');
    head.className = 'elo-card-head';
    const title = document.createElement('span');
    title.className = 'elo-card-title';
    title.textContent = `🎯 ${tr('eloPlayLearnLabel')}`;
    const badges = document.createElement('div');
    badges.className = 'elo-card-badges';
    const plBadge = document.createElement('span');
    plBadge.className = 'elo-rating-badge is-green';
    plBadge.textContent = `ELO ${d.roundedElo}`;
    const soloBadge = document.createElement('span');
    soloBadge.className = 'elo-rating-badge is-solo';
    soloBadge.textContent = `${tr('eloSoloLabel')} ${ex.roundedSoloElo}`;
    badges.append(plBadge, soloBadge);
    head.append(title, badges);

    const subEl = document.createElement('div');
    subEl.className = 'elo-card-sub';
    subEl.textContent = tr('eloPlayLearnSub');

    const chips = document.createElement('div');
    chips.className = 'elo-chips';
    chips.append(
      makeEloChip(tr('eloChipPlayedDelta'), stats.evaluatedMoves > 0 ? `${Math.round(d.avgCpLoss)} cp` : '—', 'is-green'),
      makeEloChip(tr('eloChipTop1'), stats.evaluatedMoves > 0 ? `${Math.round(d.exactTop1Rate)} %` : '—', 'is-gold'),
      makeEloChip(tr('eloChipFirstBest'), extra.firstTryEvaluated > 0 ? `${Math.round(ex.firstTryBestAvgCpLoss)} cp` : '—', 'is-cyan'),
      makeEloChip(tr('eloChipAll3'), extra.allPicksCount > 0 ? `${Math.round(ex.allPicksAvgCpLoss)} cp` : '—')
    );

    const meta = document.createElement('div');
    meta.className = 'elo-card-meta';
    const leftMeta = document.createElement('strong');
    const hitStr = extra.completedMoves > 0 ? `${Math.round(ex.firstTryHitRate)} %` : '—';
    const triesStr = extra.completedMoves > 0 ? ex.avgAttemptsPerMove.toFixed(2) : '—';
    leftMeta.textContent = tr('eloPlMeta', { hit: hitStr, tries: triesStr });
    const wdl = document.createElement('span');
    wdl.textContent = `${stats.wins}/${stats.draws}/${stats.losses}`;
    meta.append(leftMeta, wdl);

    card.append(head, subEl, chips, meta);
    wrap.appendChild(card);
  }

  // 3. Free Play Card (with Undo / Hint tracking)
  wrap.appendChild(makeStandardCard(
    '🧩',
    tr('eloFreePlayLabel'),
    tr('eloFreePlaySub'),
    store.freePlay,
    'is-cyan',
    true
  ));
}

function renderEnginePerfSection() {
  const rt = state.engineRuntime || engine.getRuntimeInfo();
  const isOmen = rt.backend === 'omen-native';
  const isFallback = rt.backend === 'wasm-1t';

  byId('setSecEnginePerf').textContent = tr('secEnginePerf');
  byId('setSecEngineSource').textContent = tr('secEngineSource');
  byId('btnSrcAuto').textContent = tr('srcAuto');
  byId('btnSrcWasm').textContent = tr('srcWasmOnly');
  byId('btnSrcAuto').className = `pill-btn ${prefs.engineSource === 'auto' ? 'is-active-green' : ''}`;
  byId('btnSrcWasm').className = `pill-btn ${prefs.engineSource === 'wasm' ? 'is-active-cyan' : ''}`;

  const pill = byId('engineBackendPill');
  pill.className = `engine-backend-pill ${isOmen ? 'is-omen' : (isFallback ? 'is-fallback' : '')}`.trim();
  pill.textContent = `● ${getBackendBadgeLabel(rt)} · ${rt.hashMB} MB`;

  const chkBtn = byId('btnCheckOmen');
  chkBtn.textContent = `↻ ${tr('omenBtnCheck')}`;

  const omenEl = byId('engineOmenStatus');
  omenEl.classList.toggle('is-connected', rt.omenAvailable);
  if (rt.omenAvailable && rt.omenSf19Available) {
    omenEl.textContent = tr('omenStatusConnectedSf19', {
      simd: rt.omenHealth?.simd || 'AVX2',
      maxT: rt.omenHealth?.maxThreads || 24,
    });
  } else if (rt.omenAvailable) {
    omenEl.textContent = tr('omenStatusConnectedNoSf19', {
      simd: rt.omenHealth?.simd || 'AVX2',
      maxT: rt.omenHealth?.maxThreads || 24,
    });
  } else {
    omenEl.textContent = tr('omenStatusOffline');
  }

  // CPU Threads (Lazy SMP — dynamically unlocks up to full detected hardware max!)
  byId('setSecThreads').textContent = tr('secCpuThreads');
  const tWrap = byId('setThreadChoices');
  tWrap.innerHTML = '';
  const threadOpts = buildThreadChoices(rt.maxThreads);
  for (const n of threadOpts) {
    const b = document.createElement('button');
    b.type = 'button';
    const disabled = n > rt.maxThreads;
    const active = rt.threads === n;
    b.className = `pill-btn ${active ? (isOmen ? 'is-active-green' : 'is-active-cyan') : ''}`;
    b.disabled = disabled;
    b.dataset.threads = String(n);
    b.textContent = `${n}T`;
    b.addEventListener('click', async () => {
      if (disabled || rt.threads === n) return;
      const wasAnalysing = state.isAnalysisEnabled && !isGameOver();
      if (state.isAnalyzing || state.isEngineThinking) await stopAllSearches();
      if (isOmen) prefs.omenThreads = n;
      else prefs.wasmThreads = n;
      savePrefs(prefs);
      state.engineRuntime = await engine.configure({ threads: n });
      await Promise.resolve(sf19Engine.configure({ threads: n })).catch(() => {});
      state.sf19Runtime = sf19Engine.getRuntimeInfo();
      renderSettingsModalContent();
      renderHeader();
      renderInspector();
      if (wasAnalysing) {
        state.isAnalysisEnabled = true;
        triggerLiveAnalysis();
      }
    });
    tWrap.appendChild(b);
  }

  const capEl = byId('setThreadsCaption');
  if (isOmen) {
    capEl.textContent = tr('threadsCaptionOmen', {
      simd: rt.simd,
      threads: rt.threads,
      maxT: rt.maxThreads,
      hash: rt.hashMB,
      maxH: rt.maxHashMB,
    });
  } else if (rt.backend === 'wasm-mt') {
    capEl.textContent = tr('threadsCaptionWasmMt', {
      cores: rt.hardwareCores,
      threads: rt.threads,
      maxT: rt.maxThreads,
    });
  } else {
    capEl.textContent = tr('threadsCaptionWasm1t');
  }

  // Hash (TT Memory)
  byId('setSecHash').textContent = tr('secHashMb');
  const hWrap = byId('setHashChoices');
  hWrap.innerHTML = '';
  const hashOpts = isOmen ? HASH_CHOICES_OMEN : HASH_CHOICES_WASM;
  for (const mb of hashOpts) {
    const b = document.createElement('button');
    b.type = 'button';
    const disabled = mb > rt.maxHashMB;
    const active = rt.hashMB === mb;
    b.className = `pill-btn ${active ? (isOmen ? 'is-active-green' : 'is-active-gold') : ''}`;
    b.disabled = disabled;
    b.dataset.hashMb = String(mb);
    b.textContent = `${mb} MB`;
    b.addEventListener('click', async () => {
      if (disabled || rt.hashMB === mb) return;
      const wasAnalysing = state.isAnalysisEnabled && !isGameOver();
      if (state.isAnalyzing || state.isEngineThinking) await stopAllSearches();
      if (isOmen) prefs.omenHashMB = mb;
      else prefs.wasmHashMB = mb;
      savePrefs(prefs);
      state.engineRuntime = await engine.configure({ hashMB: mb });
      await Promise.resolve(sf19Engine.configure({ hashMB: mb })).catch(() => {});
      state.sf19Runtime = sf19Engine.getRuntimeInfo();
      renderSettingsModalContent();
      renderHeader();
      renderInspector();
      if (wasAnalysing) {
        state.isAnalysisEnabled = true;
        triggerLiveAnalysis();
      }
    });
    hWrap.appendChild(b);
  }
}

function recordActiveTournamentIntoEngineElo(tourn = state.tournament) {
  if (!tourn || !Array.isArray(tourn.games) || tourn.games.length < 2) return null;
  const tcObj = TIME_CONTROLS[tourn.timeControlId];
  const tcLabel = tcObj ? (prefs.lang === 'sl' ? (tcObj.labelSl || tcObj.label) : tcObj.label) : (tourn.timeControlId || '—');
  const entry = buildLedgerEntryFromTournament(tourn, {
    timeControlLabel: tcLabel,
    strengthLabel: getStrengthLabel(tourn.strengthId || prefs.strength),
    backendLabel: isSf19TournamentMatchup(tourn.matchup)
      ? `${getBackendBadgeLabel()} vs ${tourn.opponentBackendLabel || getSf19Label()}`
      : getBackendBadgeLabel(),
  });
  if (!entry) return null;
  return engineEloTracker.addEntry(entry);
}

function importEngineEloPgnTexts(rawTexts) {
  const texts = Array.isArray(rawTexts) ? rawTexts : [rawTexts];
  let added = 0;
  let dups = 0;
  for (const txt of texts) {
    const entry = parseTournamentPgnForLedger(txt, {
      parsePositionOrPgn,
      tcecOpenings: TCEC_OPENINGS,
    });
    if (!entry) continue;
    const res = engineEloTracker.addEntry(entry);
    if (res.added) added += 1;
    else if (res.duplicate) dups += 1;
  }
  const toast = byId('engineEloToast');
  if (toast) {
    if (added > 0) toast.textContent = tr('engEloImportAdded', { added });
    else if (dups > 0) toast.textContent = tr('engEloImportDup');
    else toast.textContent = tr('engEloImportErr');
    toast.hidden = false;
  }
  renderEngineEloSection();
  return { added, dups, total: engineEloTracker.entries.length };
}

function downloadEngineEloMd() {
  if (!engineEloTracker.entries.length) return false;
  const agg = engineEloTracker.getAggregate({ matchupFilter: state.engineEloMatchupFilter });
  const md = buildEngineEloMarkdown(agg, engineEloTracker.entries, { lang: prefs.lang });
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `8zVC_ELO_Analytics_${new Date().toISOString().slice(0, 10)}.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

function renderEngineEloSection() {
  if (byId('setSecEngineElo')) byId('setSecEngineElo').textContent = tr('secEngineElo');
  if (byId('btnEngineEloReset')) byId('btnEngineEloReset').textContent = `↺ ${tr('engEloResetBtn')}`;
  if (byId('engineEloResetConfirmMsg')) byId('engineEloResetConfirmMsg').textContent = tr('engEloResetConfirmMsg');
  if (byId('btnEngineEloResetCancel')) byId('btnEngineEloResetCancel').textContent = tr('cancel');
  if (byId('btnEngineEloResetConfirm')) byId('btnEngineEloResetConfirm').textContent = tr('engEloResetConfirmYes');

  const panel = byId('engineEloPanel');
  if (!panel) return;
  renderEngineEloPanel({
    containerEl: panel,
    tracker: engineEloTracker,
    liveTournament: state.tournament,
    matchupFilter: state.engineEloMatchupFilter,
    lang: prefs.lang,
    tr,
    onSelectMatchup: (m) => {
      state.engineEloMatchupFilter = m;
      renderEngineEloSection();
    },
    onImportPgnClick: () => byId('fileInputEngineEloPgn')?.click(),
    onExportMdClick: downloadEngineEloMd,
    onDeleteEntry: (id) => {
      engineEloTracker.deleteEntry(id);
      renderEngineEloSection();
    },
  });
}

function renderSettingsModalContent() {
  byId('settingsTitle').textContent = tr('settingsTitle');
  byId('modalSettings').querySelector('.modal-close').textContent = tr('done');
  byId('setSecLang').textContent = tr('secLanguage');
  renderLabSettingsSection();
  renderEloStatsSection();
  renderEngineEloSection();
  renderEnginePerfSection();
  byId('setSecGameplay').textContent = tr('secGameplay');
  byId('setTournamentLabel').textContent = tr('secTournament');
  byId('setTournamentDesc').textContent = tr('secTournamentDesc');
  byId('setSecEvalFmt').textContent = tr('secEvalFormat');
  byId('btnFmtCp').textContent = tr('fmtCentipawns');
  byId('btnFmtPawns').textContent = tr('fmtPawns');
  byId('setSecAnalysisTime').textContent = tr('secAnalysisTime');
  byId('setAnalysisDesc').textContent = tr('secAnalysisDesc');
  byId('setSecTheme').textContent = tr('secBoardTheme');
  byId('setSecAbout').textContent = tr('secAbout');
  byId('aboutEngineLine').textContent = tr('aboutEngineLine');
  byId('aboutHonestNote').textContent = tr('aboutHonestNote');
  const nnueStat = state.engineState === 'ready'
    ? (state.engineCached ? tr('statusCached') : tr('statusReady'))
    : tr('statusLoading');
  byId('aboutNnueStatus').textContent = tr('aboutNnueStatus', { status: nnueStat });
  byId('btnClearNnueCache').textContent = tr('clearCacheBtn');
  renderArchResearchBlock();
  const aboutViri = byId('aboutViridithas');
  aboutViri.textContent = '';
  aboutViri.appendChild(document.createTextNode(tr('aboutViridithasPrefix')));
  const viriLink = document.createElement('a');
  viriLink.id = 'aboutViridithasLink';
  viriLink.href = 'https://github.com/cosmobobak/viridithas';
  viriLink.target = '_blank';
  viriLink.rel = 'noopener noreferrer';
  viriLink.textContent = 'Viridithas';
  aboutViri.appendChild(viriLink);
  aboutViri.appendChild(document.createTextNode(tr('aboutViridithasSuffix')));
  const aboutSf19 = byId('aboutSf19License');
  if (aboutSf19) aboutSf19.textContent = tr('aboutSf19License');
  byId('aboutHomeLink').textContent = `${tr('backToHome')} ↗`;

  byId('btnLangSl').className = `pill-btn ${prefs.lang === 'sl' ? 'is-active-cyan' : ''}`;
  byId('btnLangEn').className = `pill-btn ${prefs.lang === 'en' ? 'is-active-cyan' : ''}`;

  byId('btnFmtCp').className = `pill-btn ${prefs.evalFormat === 'centipawns' ? 'is-active-cyan' : ''}`;
  byId('btnFmtPawns').className = `pill-btn ${prefs.evalFormat === 'pawns' ? 'is-active-cyan' : ''}`;

  byId('toggleTournament').checked = prefs.tournamentMode;
  byId('setTournamentLabel').classList.toggle('is-gold', prefs.tournamentMode);

  const setCdbLbl = byId('setCdbPolicyLabel');
  if (setCdbLbl) {
    setCdbLbl.textContent = tr('cdbPolicyLabel');
    const sb = byId('btnSetCdbBest');
    const sv = byId('btnSetCdbVariety');
    if (sb) {
      sb.textContent = tr('cdbPolicyBest');
      sb.className = `pill-btn ${prefs.cdbMovePolicy === 'best' ? 'is-active-cyan' : ''}`;
    }
    if (sv) {
      sv.textContent = tr('cdbPolicyVariety');
      sv.className = `pill-btn ${prefs.cdbMovePolicy === 'variety' ? 'is-active-cyan' : ''}`;
    }
  }

  // Strength buttons
  const stWrap = byId('setStrengthChoices');
  stWrap.innerHTML = '';
  for (const sid of STRENGTH_ORDER) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `pill-btn ${prefs.strength === sid ? 'is-active-cyan' : ''}`;
    b.textContent = getStrengthLabel(sid);
    b.addEventListener('click', () => {
      prefs.strength = sid;
      savePrefs(prefs);
      renderSettingsModalContent();
      renderHeader();
      renderClocks();
    });
    stWrap.appendChild(b);
  }

  // Analysis Duration presets (30s, 1m, 5m, 15m, 1h, 4h, 1d / 1 dan)
  const durWrap = byId('setAnalysisDurChoices');
  durWrap.innerHTML = '';
  for (const d of ANALYSIS_DURATIONS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `pill-btn ${prefs.analysisDuration === d.id ? 'is-active-green' : ''}`;
    b.textContent = getDurationLabel(d);
    b.dataset.durId = d.id;
    b.addEventListener('click', () => {
      prefs.analysisDuration = d.id;
      savePrefs(prefs);
      renderSettingsModalContent();
      if (state.isAnalysisEnabled && state.isAnalyzing) {
        triggerLiveAnalysis();
      }
    });
    durWrap.appendChild(b);
  }

  // Board Theme swatches
  const thWrap = byId('setThemeChoices');
  thWrap.innerHTML = '';
  for (const th of BOARD_THEMES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `theme-card ${prefs.boardTheme === th.id ? 'is-active' : ''}`;
    b.innerHTML = `
      <span class="theme-swatch" aria-hidden="true">
        <span class="${th.lCls}"></span><span class="${th.dCls}"></span>
        <span class="${th.dCls}"></span><span class="${th.lCls}"></span>
      </span>
      <span class="theme-label">
        <strong>${tr(th.nameKey)}</strong>
        <small>${tr(th.subKey)}</small>
      </span>
    `;
    b.addEventListener('click', () => {
      prefs.boardTheme = th.id;
      prefs.themeUserChosen = true;
      savePrefs(prefs);
      document.body.dataset.boardTheme = th.id;
      renderSettingsModalContent();
    });
    thWrap.appendChild(b);
  }
}

// ── Event Wiring ──
function wireEvents() {
  // Header
  byId('btnBrandSettings').addEventListener('click', () => openSettingsModal(false));
  byId('btnInfo').addEventListener('click', () => openSettingsModal(false));
  byId('btnQuickPlayLearn').addEventListener('click', toggleQuickPlayLearn);
  byId('btnToggleCdb')?.addEventListener('click', toggleCdbEvals);
  byId('quickEloBadge').addEventListener('click', () => openSettingsModal(true));
  byId('gameSummaryBtn').addEventListener('click', () => openSettingsModal(true));
  byId('btnPlayNow').addEventListener('click', playNow);
  byId('btnStopEngine').addEventListener('click', stopEngineThinking);
  byId('btnResumeEngine').addEventListener('click', resumeEngineThinking);
  byId('btnPlayLearnContinue').addEventListener('click', () => {
    if (isPlayLearnPickActive() && state.playLearnPicks.length >= 1) {
      evaluatePlayLearnPicks();
    }
  });
  byId('btnPlayLearnClear').addEventListener('click', () => {
    if (state.playLearnPicks.length > 0) {
      state.playLearnPicks = [];
      persistAutosave();
      renderAll();
    }
  });
  byId('btnPlayLearnCancel')?.addEventListener('click', cancelPlayLearnUnlimited);
  byId('btnFlip').addEventListener('click', () => {
    state.boardFlipped = !state.boardFlipped;
    persistAutosave();
    renderClocks();
    renderEvalBar();
    renderBoard();
    renderBoardOverlays();
  });

  // Navigation strip
  byId('btnNavStart').addEventListener('click', () => selectPly(0));
  byId('btnNavPrev').addEventListener('click', () => selectPly(state.viewingPly - 1));
  byId('btnNavNext').addEventListener('click', () => selectPly(state.viewingPly + 1));
  byId('btnNavEnd').addEventListener('click', () => selectPly(state.moveHistory.length));
  byId('btnToggleOverlays').addEventListener('click', () => {
    state.hideBoardOverlays = !state.hideBoardOverlays;
    renderNavStrip();
    renderBoard();
    renderBoardOverlays();
  });

  // 3x2 Action Grid + Single Inspector Tab Bar (zero duplicate Poteze/Misli buttons)
  byId('btnUndo').addEventListener('click', undoMove);
  byId('btnExport').addEventListener('click', openExportModal);
  byId('btnNew').addEventListener('click', openNewGameModal);
  byId('btnHint').addEventListener('click', requestOrStopHint);
  byId('btnAnalysis').addEventListener('click', toggleAnalysis);
  byId('btnLoad').addEventListener('click', openLoadModal);
  byId('btnTabMoves')?.addEventListener('click', () => setActivePanelTab('moves'));
  byId('btnTabThinking')?.addEventListener('click', () => setActivePanelTab('thinking'));
  byId('btnInspTabMoves')?.addEventListener('click', () => setActivePanelTab('moves'));
  byId('btnInspTabThinking')?.addEventListener('click', () => setActivePanelTab('thinking'));
  byId('btnInspTabStats')?.addEventListener('click', () => setActivePanelTab('stats'));

  // Zero-interrupt SW update banner controls (triggers atomic 8Z_APPLY_UPDATE skipWaiting)
  byId('btnSwUpdateApply')?.addEventListener('click', applyPendingSwUpdate);
  byId('btnSwUpdateDismiss')?.addEventListener('click', () => {
    state.swUpdateDismissed = true;
    renderSwUpdateBanner();
  });

  // 1-click ChessBest PGN transfer + OMEN standalone opener (falls back to browser tab on non-OMEN)
  for (const id of ['footerChessBestLink', 'aboutChessBestLink']) {
    const el = byId(id);
    if (!el) continue;
    const syncHref = () => refreshChessBestLinkHref(el);
    el.addEventListener('pointerdown', syncHref);
    el.addEventListener('auxclick', syncHref);
    el.addEventListener('focus', syncHref);
    el.addEventListener('click', (e) => handleChessBestStandaloneClick(e, el, true));
  }
  byId('btnSettings').addEventListener('click', () => openSettingsModal(false));

  // ELO Reset inline confirmation (Human 3 profiles ONLY — never deletes 8zVC tournament ELO!)
  byId('btnEloReset').addEventListener('click', () => {
    byId('eloResetToast').hidden = true;
    byId('eloResetConfirmBar').hidden = !byId('eloResetConfirmBar').hidden;
  });
  byId('btnEloResetCancel').addEventListener('click', () => {
    byId('eloResetConfirmBar').hidden = true;
  });
  byId('btnEloResetConfirm').addEventListener('click', () => {
    eloTracker.resetAll();
    state.lastGameSummary = null;
    byId('eloResetConfirmBar').hidden = true;
    const toast = byId('eloResetToast');
    toast.textContent = tr('eloResetDone');
    toast.hidden = false;
    renderSettingsModalContent();
    renderAll();
  });

  // 8zVC Engine Tournament ELO separate reset & PGN import (never touches Human ELO!)
  byId('btnEngineEloReset')?.addEventListener('click', () => {
    if (byId('engineEloToast')) byId('engineEloToast').hidden = true;
    const bar = byId('engineEloResetConfirmBar');
    if (bar) bar.hidden = !bar.hidden;
  });
  byId('btnEngineEloResetCancel')?.addEventListener('click', () => {
    const bar = byId('engineEloResetConfirmBar');
    if (bar) bar.hidden = true;
  });
  byId('btnEngineEloResetConfirm')?.addEventListener('click', () => {
    engineEloTracker.resetAll();
    state.engineEloMatchupFilter = 'all';
    const bar = byId('engineEloResetConfirmBar');
    if (bar) bar.hidden = true;
    const toast = byId('engineEloToast');
    if (toast) {
      toast.textContent = tr('engEloResetDone');
      toast.hidden = false;
    }
    renderEngineEloSection();
  });
  byId('fileInputEngineEloPgn')?.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    try {
      const texts = await Promise.all(files.map((f) => f.text()));
      importEngineEloPgnTexts(texts);
    } catch (_) {
      const toast = byId('engineEloToast');
      if (toast) {
        toast.textContent = tr('engEloImportErr');
        toast.hidden = false;
      }
    }
  });

  // Generic modal close buttons & backdrop click
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = byId(btn.dataset.closeModal);
      if (dlg?.open) dlg.close();
    });
  });
  document.querySelectorAll('dialog.app-modal').forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
  });

  // Tournament Bar Controls
  byId('btnTournToggleStats')?.addEventListener('click', toggleTournamentStatsOverlay);
  byId('btnTournPauseResume')?.addEventListener('click', toggleTournamentPauseResume);
  byId('btnTournExportPgn')?.addEventListener('click', downloadTournamentPgn);
  byId('btnTournExportMd')?.addEventListener('click', downloadTournamentMd);
  byId('btnTournStopClear')?.addEventListener('click', stopOrClearTournament);

  // Esc key cancels Refutation playback first, or returns from Stats tab to Thinking
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !document.querySelector('dialog.app-modal[open]')) {
      if (state.labRefutationPlayback) {
        e.preventDefault();
        stopRefutationPlayback({ rerender: true });
        return;
      }
      if (state.activePanelTab === 'stats') {
        e.preventDefault();
        setActivePanelTab('thinking');
      }
    }
  });

  // 8zChess Lab RHPi quick-tools strip + Mistakes modal + Multi-PGN Merger input
  byId('btnLabThreat')?.addEventListener('click', requestProphylaxisThreat);
  byId('btnLabXray')?.addEventListener('click', () => {
    prefs.labFeatures = normalizeLabFeatures({
      ...prefs.labFeatures,
      chessXray: !prefs.labFeatures?.chessXray,
    });
    savePrefs(prefs);
    renderAll();
    if (byId('modalSettings')?.open) renderLabSettingsSection();
  });
  byId('btnLabMistakes')?.addEventListener('click', openMistakesModal);
  byId('btnLabSpar')?.addEventListener('click', () => sparFromPosition(displayedFen()));
  byId('btnClearMistakes')?.addEventListener('click', () => {
    saveMistakeVault([]);
    renderMistakesModal();
    renderLabToolsBar();
  });
  byId('fileInputMergePgn')?.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    try {
      const texts = await Promise.all(files.map((f) => f.text()));
      mergeTournamentPgnTexts(texts);
    } catch (_) {
      state.labMergeToast = tr('labMergeErr');
      renderInspector();
    }
  });

  // New Game modal controls
  byId('btnNewTabSingle')?.addEventListener('click', () => {
    state.draftNewTab = 'single';
    renderNewGameModalContent();
  });
  byId('btnNewTabTournament')?.addEventListener('click', () => {
    state.draftNewTab = 'tournament';
    if (state.draftTimeControl === 'untimed') {
      state.draftTimeControl = 'blitz3_2';
    }
    renderNewGameModalContent();
  });
  document.querySelectorAll('[data-start-pos]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.draftStartPos = btn.dataset.startPos === 'tcec' ? 'tcec' : 'standard';
      renderNewGameModalContent();
    });
  });
  document.querySelectorAll('[data-tourn-matchup]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.tournMatchup;
      state.draftTournMatchup = TOURNAMENT_MATCHUPS.includes(m) ? m : 'z8vcVsCdb';
      renderNewGameModalContent();
    });
  });
  byId('tournAdjudicateToggle')?.addEventListener('change', (e) => {
    state.draftTournAdjudicate = e.target.checked;
  });
  byId('btnModalTournResume')?.addEventListener('click', async () => {
    byId('modalNewGame').close();
    if (state.tournament && state.tournament.status !== 'running') {
      await toggleTournamentPauseResume();
    }
  });
  byId('btnModalTournExport')?.addEventListener('click', downloadTournamentPgn);
  byId('btnModalTournExportMd')?.addEventListener('click', downloadTournamentMd);
  byId('btnModalTournClear')?.addEventListener('click', async () => {
    await clearTournamentCompletely();
    renderNewGameModalContent();
  });

  byId('newPlayLearnToggle').addEventListener('change', (e) => {
    state.draftPlayLearn = e.target.checked;
    if (state.draftPlayLearn && state.draftSide !== 'white' && state.draftSide !== 'black' && state.draftSide !== 'random') {
      state.draftSide = 'white';
    }
    renderNewGameModalContent();
  });

  document.querySelectorAll('[data-new-cdb-policy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.draftCdbPolicy = btn.dataset.newCdbPolicy === 'variety' ? 'variety' : 'best';
      renderNewGameModalContent();
    });
  });

  document.querySelectorAll('[data-set-cdb-policy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      prefs.cdbMovePolicy = btn.dataset.setCdbPolicy === 'variety' ? 'variety' : 'best';
      savePrefs(prefs);
      persistAutosave();
      renderSettingsModalContent();
    });
  });

  byId('btnStartNewGame').addEventListener('click', () => {
    if (state.draftNewTab === 'tournament') {
      byId('modalNewGame').close();
      startNewTournament();
      return;
    }
    prefs.timeControl = state.draftTimeControl;
    prefs.strength = state.draftStrength;
    savePrefs(prefs);

    let resolvedSide = SINGLE_HUMAN_SIDES.has(state.draftSide) ? state.draftSide : 'white';
    if (resolvedSide === 'random') {
      resolvedSide = Math.random() < 0.5 ? 'white' : 'black';
    }
    if (resolvedSide === 'twoPlayer') {
      state.playMode = 'twoPlayer';
    } else if (state.draftPlayLearn) {
      state.playMode = resolvedSide === 'black' ? 'playLearnBlack' : 'playLearnWhite';
    } else {
      state.playMode = resolvedSide === 'black' ? 'playBlack' : 'playWhite';
    }

    let pickedOpening = null;
    if (state.draftStartPos === 'tcec') {
      pickedOpening = pickRandomTcecOpening(state.recentSingleOpeningIds);
      if (pickedOpening) {
        state.recentSingleOpeningIds.push(pickedOpening.id);
        if (state.recentSingleOpeningIds.length >= TCEC_OPENINGS.length) {
          state.recentSingleOpeningIds = [pickedOpening.id];
        }
      }
    }

    byId('modalNewGame').close();
    resetGame({ opening: pickedOpening, preserveTournament: false });
  });

  // Load modal controls
  byId('btnLoadTabTop20').addEventListener('click', () => {
    state.loadTab = 'top20';
    renderLoadModalContent();
  });
  byId('btnLoadTabCustom').addEventListener('click', () => {
    state.loadTab = 'custom';
    renderLoadModalContent();
  });
  byId('btnLoadTabImageFen')?.addEventListener('click', () => {
    state.loadTab = 'image';
    renderLoadModalContent();
  });
  byId('topGamesSearch').addEventListener('input', (e) => {
    state.topGamesQuery = e.target.value;
    renderTopGamesList();
  });
  byId('btnUploadPgn').addEventListener('click', () => byId('fileInputPgn').click());
  byId('fileInputPgn').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      byId('loadTextInput').value = text;
      byId('loadCustomError').hidden = true;
    } catch (_) {
      const el = byId('loadCustomError');
      el.textContent = tr('errReadFile');
      el.hidden = false;
    }
    e.target.value = '';
  });
  byId('btnPastePgn').addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        byId('loadTextInput').value = text;
        byId('loadCustomError').hidden = true;
      } else {
        throw new Error('empty');
      }
    } catch (_) {
      const el = byId('loadCustomError');
      el.textContent = tr('errEmptyClipboard');
      el.hidden = false;
    }
  });
  byId('btnSampleMate2').addEventListener('click', () => {
    byId('loadTextInput').value = 'r1b2bkr/ppp3pp/2n5/3qp3/2B5/8/PPPP1PPP/RNB1K2R w KQ - 0 9';
    byId('loadCustomError').hidden = true;
  });
  byId('btnClearLoadText').addEventListener('click', () => {
    byId('loadTextInput').value = '';
    byId('loadCustomError').hidden = true;
  });
  byId('btnLoadSubmit').addEventListener('click', async () => {
    const raw = byId('loadTextInput').value.trim();
    const errEl = byId('loadCustomError');
    if (!raw) {
      errEl.textContent = tr('errEmptyInput');
      errEl.hidden = false;
      return;
    }
    const err = await loadPositionOrPgn(raw);
    if (err) {
      errEl.textContent = err;
      errEl.hidden = false;
    } else {
      errEl.hidden = true;
      byId('modalLoad').close();
    }
  });

  // Export modal controls
  const showExportToast = () => {
    const toast = byId('exportToast');
    toast.textContent = tr('copied');
    toast.hidden = false;
    setTimeout(() => { toast.hidden = true; }, 1800);
  };
  byId('btnCopyPgn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(byId('exportPgnText').value);
      showExportToast();
    } catch (_) {}
  });
  byId('btnCopyFen').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(byId('exportFenText').value);
      showExportToast();
    } catch (_) {}
  });
  byId('btnDownloadPgn').addEventListener('click', () => {
    const blob = new Blob([byId('exportPgnText').value], { type: 'application/x-chess-pgn;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `8zChess_${new Date().toISOString().slice(0, 10)}.pgn`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  byId('btnCopyTournPgn')?.addEventListener('click', async () => {
    if (!state.tournament) return;
    const pgn = buildTournamentPgn(state.tournament);
    if (!pgn) return;
    try {
      await navigator.clipboard.writeText(pgn);
      showExportToast();
    } catch (_) {}
  });
  byId('btnDownloadTournPgn')?.addEventListener('click', downloadTournamentPgn);
  byId('btnDownloadTournMd')?.addEventListener('click', downloadTournamentMd);

  // Settings modal controls
  document.querySelectorAll('[data-engine-src]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const next = btn.dataset.engineSrc === 'wasm' ? 'wasm' : 'auto';
      if (prefs.engineSource === next) return;
      const wasAnalysing = state.isAnalysisEnabled && !isGameOver();
      if (state.isAnalyzing || state.isEngineThinking) await stopAllSearches();
      prefs.engineSource = next;
      savePrefs(prefs);
      state.engineRuntime = await engine.setSourceMode(next);
      sf19Engine.syncOmenBridge(state.engineRuntime?.omenAvailable ? state.engineRuntime.omenHealth : null);
      await Promise.resolve(sf19Engine.setSourceMode(next)).catch(() => {});
      state.sf19Runtime = sf19Engine.getRuntimeInfo();
      renderSettingsModalContent();
      renderAll();
      if (wasAnalysing) {
        state.isAnalysisEnabled = true;
        triggerLiveAnalysis();
      }
    });
  });

  byId('btnCheckOmen')?.addEventListener('click', async () => {
    const wasAnalysing = state.isAnalysisEnabled && !isGameOver();
    if (state.isAnalyzing || state.isEngineThinking) await stopAllSearches();
    state.engineRuntime = await engine.probeAndMaybeSwitchOmen();
    sf19Engine.syncOmenBridge(state.engineRuntime?.omenAvailable ? state.engineRuntime.omenHealth : null);
    state.sf19Runtime = sf19Engine.getRuntimeInfo();
    renderSettingsModalContent();
    renderAll();
    if (wasAnalysing) {
      state.isAnalysisEnabled = true;
      triggerLiveAnalysis();
    }
  });

  document.querySelectorAll('[data-set-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      prefs.lang = btn.dataset.setLang === 'sl' ? 'sl' : 'en';
      savePrefs(prefs);
      renderSettingsModalContent();
      renderAll();
    });
  });

  document.querySelectorAll('[data-eval-fmt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      prefs.evalFormat = btn.dataset.evalFmt === 'pawns' ? 'pawns' : 'centipawns';
      savePrefs(prefs);
      renderSettingsModalContent();
      renderAll();
    });
  });

  byId('toggleTournament').addEventListener('change', (e) => {
    prefs.tournamentMode = e.target.checked;
    savePrefs(prefs);
    if (prefs.tournamentMode) {
      if (state.isHintSearching) requestOrStopHint();
      state.hintMove = null;
      clearCdbEvalState();
    } else {
      if (state.status.type === 'timeout') {
        state.status = { type: 'ongoing', winner: null };
        startClockIfNeeded();
      }
      if (prefs.cdbEvalsEnabled) refreshCdbEvalsForCurrentPosition();
    }
    renderSettingsModalContent();
    persistAutosave();
    renderAll();
  });

  byId('btnClearNnueCache').addEventListener('click', async () => {
    await clearNnueCache();
    state.engineCached = await checkNnueCached();
    renderSettingsModalContent();
    const ct = byId('cacheToast');
    ct.textContent = tr('cacheCleared');
    ct.hidden = false;
  });

  byId('archResearchDetails')?.addEventListener('toggle', () => {
    const det = byId('archResearchDetails');
    if (det && byId('modalSettings')?.open) det.dataset.userToggled = '1';
  });

  // Keyboard shortcuts (desktop)
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); selectPly(state.viewingPly - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); selectPly(state.viewingPly + 1); }
    else if (e.key === 'Home') { e.preventDefault(); selectPly(0); }
    else if (e.key === 'End') { e.preventDefault(); selectPly(state.moveHistory.length); }
  });
}

// ── PWA Service Worker Registration (Zero-Mix & Zero-Interrupt Guard: NEVER skipWaiting/reload mid-tournament!) ──
let pendingWaitingSw = null;
let userRequestedSwApply = false;

function isSafeToAutoApplySwUpdate() {
  return !isTournamentRunning() && state.moveHistory.length === 0 && !state.tournament;
}

function applyPendingSwUpdate() {
  userRequestedSwApply = true;
  if (pendingWaitingSw) {
    try {
      pendingWaitingSw.postMessage({ type: '8Z_APPLY_UPDATE' });
    } catch (_) {}
    setTimeout(() => window.location.reload(), 1200);
    return;
  }
  window.location.reload();
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (!/^https?:$/.test(window.location.protocol)) return;
  const hadController = Boolean(navigator.serviceWorker.controller);

  const onWaitingWorker = (worker) => {
    if (!worker) return;
    pendingWaitingSw = worker;
    if (isSafeToAutoApplySwUpdate()) {
      applyPendingSwUpdate();
      return;
    }
    state.swUpdatePending = true;
    state.swUpdateDismissed = false;
    renderSwUpdateBanner();
  };

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    if (!userRequestedSwApply && !isSafeToAutoApplySwUpdate()) {
      state.swUpdatePending = true;
      state.swUpdateDismissed = false;
      renderSwUpdateBanner();
      return;
    }
    try {
      const k = 'z8chess.sw.reloaded.v198';
      if (sessionStorage.getItem(k) && !userRequestedSwApply) return;
      sessionStorage.setItem(k, '1');
    } catch (_) {}
    window.location.reload();
  });

  navigator.serviceWorker
    .register('/8zChess/sw.js', { scope: '/8zChess/', updateViaCache: 'none' })
    .then((reg) => {
      if (reg.waiting) onWaitingWorker(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            onWaitingWorker(nw);
          }
        });
      });
      reg.update().catch(() => {});
    })
    .catch(() => {});
}

function restoreAutosaveOnBoot() {
  try {
    const saved = loadAutosaveSnapshot();
    if (!shouldRestoreAutosave(saved)) return false;
    const rebuilt = reconstructGameFromAutosave(saved, {
      createChess,
      moveToUci,
      parseUci,
      repetitionKey,
      startFen: START_FEN,
    });
    if (!rebuilt) return false;

    if (saved.timeControlId && TIME_CONTROLS[saved.timeControlId]) {
      prefs.timeControl = saved.timeControlId;
    }
    if (saved.strengthId && STRENGTH_CONFIG[saved.strengthId]) {
      prefs.strength = saved.strengthId;
    }
    if (typeof saved.tournamentMode === 'boolean') {
      prefs.tournamentMode = saved.tournamentMode;
    }
    if (typeof saved.cdbEvalsEnabled === 'boolean') {
      prefs.cdbEvalsEnabled = saved.cdbEvalsEnabled;
    }
    if (saved.cdbMovePolicy === 'variety' || saved.cdbMovePolicy === 'best') {
      prefs.cdbMovePolicy = saved.cdbMovePolicy;
    }
    savePrefs(prefs);

    state.startFen = rebuilt.startFen;
    state.customStart = rebuilt.customStart;
    state.currentOpening = rebuilt.opening
      ? { ...rebuilt.opening, fen: rebuilt.startFen }
      : null;
    state.timelineFens = rebuilt.timelineFens;
    state.moveHistory = rebuilt.moveHistory;
    state.viewingPly = rebuilt.viewingPly;
    state.repetitionCounts = rebuilt.repetitionCounts;
    state.playMode = rebuilt.playMode;
    if (
      !state.tournament &&
      state.moveHistory.length === 0 &&
      !['playWhite', 'playBlack', 'playLearnWhite', 'playLearnBlack', 'twoPlayer'].includes(state.playMode)
    ) {
      state.playMode = 'playWhite';
    }
    state.boardFlipped = Boolean(saved.boardFlipped);
    state.isAnalysisEnabled = Boolean(saved.isAnalysisEnabled);
    state.playLearnPicks = rebuilt.playLearnPicks;
    state.playLearnExcludedUcis = rebuilt.playLearnExcludedUcis;
    state.playLearnAttempt = Math.max(1, Math.floor(Number(saved.playLearnAttempt) || 1));
    state.playLearnFirstTryHits = Math.max(0, Math.floor(Number(saved.playLearnFirstTryHits) || 0));
    state.playLearnTotalMoves = Math.max(0, Math.floor(Number(saved.playLearnTotalMoves) || 0));

    const tc = TIME_CONTROLS[prefs.timeControl];
    if (tc.initialSec > 0) {
      state.whiteTimeRemaining = Number.isFinite(Number(saved.whiteTimeMs))
        ? Math.max(0, Number(saved.whiteTimeMs) / 1000)
        : tc.initialSec;
      state.blackTimeRemaining = Number.isFinite(Number(saved.blackTimeMs))
        ? Math.max(0, Number(saved.blackTimeMs) / 1000)
        : tc.initialSec;
    } else {
      state.whiteTimeRemaining = 0;
      state.blackTimeRemaining = 0;
    }
    state.whiteBonusAwarded = Boolean(saved.whiteBonusAwarded);
    state.blackBonusAwarded = Boolean(saved.blackBonusAwarded);

    if (isEngineVsEngine()) {
      state.isSelfPlayPaused = true;
    }

    const finalFen = liveFen();
    evaluateTerminalStatus(finalFen, state.repetitionCounts[repetitionKey(finalFen)] || 1);
    resetLabEvalState(state.timelineFens[0] || START_FEN);
    for (let i = 0; i < state.moveHistory.length; i++) {
      const ply = i + 1;
      const m = state.moveHistory[i];
      if (m?.evalCpWhite != null && Number.isFinite(Number(m.evalCpWhite))) {
        recordLabEvalForPly(ply, Number(m.evalCpWhite), m.source || null);
      } else {
        recordLabEvalForPly(ply, staticEvalWhite(state.timelineFens[ply] || START_FEN), null);
      }
    }
    state.evalCpWhite = staticEvalWhite(displayedFen());
    state.sf19EvalCpWhite = null;
    wallClock.freeze();
    startClockIfNeeded();
    return true;
  } catch (_) {
    return false;
  }
}

function restoreTournamentOnBoot() {
  const saved = loadTournamentStateSync();
  const hadSavedSync = Boolean(saved);
  if (saved) {
    if (saved.status === 'running') saved.status = 'paused';
    state.tournament = saved;
    state.tournamentGameIndex = saved.games.length < saved.totalGames ? saved.games.length : -1;
    if (saved.status === 'completed' && saved.games.length >= 1) {
      state.activePanelTab = 'stats';
    }
  }
  // Reconcile asynchronously with IndexedDB (restores full 100-game PGNs if localStorage trimmed)
  loadTournamentStateWithIdb().then((full) => {
    if (!full) return;
    if (!state.tournament || full.id === state.tournament.id) {
      if (full.status === 'running' && !isTournamentRunning()) full.status = 'paused';
      if (!isTournamentRunning()) {
        state.tournament = full;
        state.tournamentGameIndex = full.games.length < full.totalGames ? full.games.length : -1;
        if (!hadSavedSync && full.status === 'completed' && full.games.length >= 1) {
          state.activePanelTab = 'stats';
        }
        renderTournamentBar();
        renderActionGrid();
        renderInspector();
      }
    }
  }).catch(() => {});
}

// ── Boot ──
const imageToFenController = createImageToFenController({
  tr,
  visionEndpoint: '/.netlify/functions/chess-gemini',
  onApplyFen: async (fen) => {
    const err = await loadPositionOrPgn(fen);
    if (!err) {
      byId('modalLoad').close();
    }
    return err;
  },
  onOpenImageTab: () => {
    state.loadTab = 'image';
    if (!byId('modalLoad').open) {
      openLoadModal();
    } else {
      renderLoadModalContent();
    }
  },
});
syncMutualLinks();
setupBoardPointerEvents();
wireEvents();
const restoredFromAutosave = restoreAutosaveOnBoot();
restoreTournamentOnBoot();
renderAll();
if (prefs.cdbEvalsEnabled && !isTournamentLocked()) {
  refreshCdbEvalsForCurrentPosition();
}
registerServiceWorker();

// Warm up 8zVC immediately in background & safely resume restored Analysis / CDB dual evals / engine turn
engine.init().then(() => {
  if (isGameOver()) return;
  if (!restoredFromAutosave) {
    if (wantsDualEngineEvals() && isHumanTurn()) triggerLiveAnalysis();
    return;
  }
  if (isEngineVsEngine()) {
    if (wantsDualEngineEvals()) triggerLiveAnalysis();
    return;
  }
  if (!isHumanTurn() && isViewingLive()) {
    // Respects ∞ hard manual-commit invariant (never auto-commits in ∞!) and timed play cleanly
    scheduleAutoTurn(150);
  } else if (wantsDualEngineEvals()) {
    triggerLiveAnalysis();
  }
}).catch(() => {});

// Expose clean diagnostic handle for automated QA (read-only)
window.__Z8CHESS__ = {
  appVersion: 'v1.9.8',
  imageToFen: imageToFenController,
  getState: () => ({
    appVersion: 'v1.9.8',
    lang: prefs.lang,
    boardTheme: prefs.boardTheme,
    playMode: state.playMode,
    activeTurnEngine: state.activeTurnEngine,
    sf19State: state.sf19State,
    sf19Backend: (state.sf19Runtime || sf19Engine.getRuntimeInfo()).backend,
    sf19Label: getSf19Label(),
    sf19License: SF19_LICENSE_LABEL,
    omenBridgeUrl: (state.engineRuntime || engine.getRuntimeInfo()).omenBaseUrl || null,
    omenSf19Available: Boolean((state.engineRuntime || engine.getRuntimeInfo()).omenSf19Available),
    activeEloStyle: activeEloStyle(),
    strength: prefs.strength,
    evalFormat: prefs.evalFormat,
    analysisDuration: prefs.analysisDuration,
    tournamentMode: prefs.tournamentMode,
    engineState: state.engineState,
    engineCached: state.engineCached,
    engineBackend: (state.engineRuntime || engine.getRuntimeInfo()).backend,
    engineThreads: (state.engineRuntime || engine.getRuntimeInfo()).threads,
    engineMaxThreads: (state.engineRuntime || engine.getRuntimeInfo()).maxThreads,
    engineHashMB: (state.engineRuntime || engine.getRuntimeInfo()).hashMB,
    engineMaxHashMB: (state.engineRuntime || engine.getRuntimeInfo()).maxHashMB,
    engineSource: prefs.engineSource,
    omenAvailable: (state.engineRuntime || engine.getRuntimeInfo()).omenAvailable,
    crossOriginIsolated: Boolean(window.crossOriginIsolated),
    viewingPly: state.viewingPly,
    totalPlies: state.moveHistory.length,
    evalCpWhite: state.evalCpWhite,
    sf19EvalCpWhite: state.sf19EvalCpWhite,
    isAnalysisEnabled: state.isAnalysisEnabled,
    isAnalyzing: state.isAnalyzing,
    isEngineThinking: state.isEngineThinking,
    hasPendingEngineMove: Boolean(state.pendingEngineMove),
    isEvaluatingPlayLearnUnlimited: state.isEvaluatingPlayLearnUnlimited,
    timeControl: prefs.timeControl,
    whiteTimeRemaining: state.whiteTimeRemaining,
    blackTimeRemaining: state.blackTimeRemaining,
    whiteBonusAwarded: state.whiteBonusAwarded,
    blackBonusAwarded: state.blackBonusAwarded,
    clockAnchorMs: wallClock.getState().anchorMs,
    clockTrackedColor: wallClock.getState().trackedColor,
    clockRunning: isClockRunningNow(),
    lastUciClockParams: lastUciClockParams ? { ...lastUciClockParams } : null,
    hideBoardOverlays: state.hideBoardOverlays,
    playLearnPicksCount: state.playLearnPicks.length,
    inspectorDepth: state.inspectorDepth,
    inspectorNps: state.inspectorNps,
    inspectorLinesCount: state.inspectorLines.length,
    badgesCount: getOnBoardBadges().length,
    cdbEvalsEnabled: prefs.cdbEvalsEnabled,
    cdbMovePolicy: prefs.cdbMovePolicy,
    cdbStatus: state.cdbEvalState.status,
    cdbBadgesCount: getCdbOnBoardBadges().length,
    cdbTop5Count: state.cdbEvalState.top5?.length || 0,
    cdbHandedOver: state.cdbHandedOver,
    cdbTurnNotice: state.cdbTurnNotice,
    isCdbTurnThinking: state.isCdbTurnThinking,
    currentOpening: state.currentOpening,
    tcecOpeningsCount: TCEC_OPENINGS.length,
    tournamentStatus: state.tournament?.status || null,
    tournamentCompleted: state.tournament?.games?.length || 0,
    tournamentTotal: state.tournament?.totalGames || 0,
    tournamentGameIndex: state.tournamentGameIndex,
    activePanelTab: state.activePanelTab,
    inspectedTournamentGameIndex: state.inspectedTournamentGameIndex,
    loadedGameMeta: state.loadedGameMeta ? { ...state.loadedGameMeta, rawPgn: undefined } : null,
    swUpdatePending: state.swUpdatePending,
    tournamentStatsAutoHideSec: getTournamentStatsAutoHideSec(),
    labFeatures: { ...prefs.labFeatures },
    mistakesCount: loadMistakeVault().length,
    hasRefutationOffer: Boolean(state.labRefutationOffer),
    hasRefutationPlayback: Boolean(state.labRefutationPlayback),
    socraticStep: state.labSocraticState?.step || 0,
    threatSan: state.labThreatState?.san || '',
    hintMove: state.hintMove,
    lastGameSummary: state.lastGameSummary,
    fen: displayedFen(),
  }),
  mergePgnTextsForQa: (texts) => mergeTournamentPgnTexts(texts),
  getTournament: () => (state.tournament ? JSON.parse(JSON.stringify(state.tournament)) : null),
  getTournamentStats: () => (state.tournament ? computeTournamentStats(state.tournament) : null),
  getTournamentPgn: () => (state.tournament ? buildTournamentPgn(state.tournament) : ''),
  getTournamentMd: () => getTournamentMarkdownString(),
  getChessBestTransferUrl: () => getChessBestTransferUrl(),
  setStatsAutoHideMs: (ms) => {
    tournamentStatsAutoHideMs = Math.max(200, Math.floor(Number(ms) || 60000));
  },
  showSwUpdateBannerForQa: () => {
    state.swUpdatePending = true;
    state.swUpdateDismissed = false;
    renderSwUpdateBanner();
  },
  getEloStore: () => JSON.parse(JSON.stringify(eloTracker.store)),
  getEngineEloAggregate: (m = 'all') => engineEloTracker.getAggregate({ matchupFilter: m }),
  getEngineEloEntries: () => JSON.parse(JSON.stringify(engineEloTracker.entries)),
  importEngineEloPgnsForQa: (texts) => importEngineEloPgnTexts(texts),
  recordLabEvalForQa: (ply, scoreCpWhite, source = null) => {
    recordLabEvalForPly(ply, scoreCpWhite, source);
    renderInspector();
  },
  getEvalHistoryForQa: () => ({
    combined: { ...state.labEvalHistory },
    bySource: {
      '8zvc': { ...(state.labEvalHistoryBySource?.['8zvc'] || {}) },
      'sf19': { ...(state.labEvalHistoryBySource?.['sf19'] || {}) },
    },
  }),
  getDeepCacheEntry: (fen) => deepEvalCache.inspect(fen || displayedFen()),
};
