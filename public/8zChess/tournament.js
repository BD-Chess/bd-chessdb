/* 8zChess Web PWA — Paired TCEC Internal Tournament Engine, Adjudication & Persistence
 * Supports paired color-swapped tournaments (8zVC vs CDB+8zVC & 8zVC vs 8zVC) over built-in
 * CC0-1.0 UHO 4060 v4 DEV openings, smart endgame draw/resign adjudication, Pentanomial/ΔElo
 * scoreboard, continuous full-PGN saving (localStorage z8chess_tournament_v1 + IndexedDB),
 * and full F5/reboot resume & 1-click tournament PGN export.
 * Pure ES module (browser + Node unit-test safe).
 * SPDX-License-Identifier: MIT
 */

export const TOURNAMENT_KEY = 'z8chess_tournament_v1';
export const TOURNAMENT_SCHEMA = 'z8chess.tournament.v1';
export const TOURNAMENT_GAME_COUNTS = [2, 4, 10, 20, 40, 60, 100];

const IDB_NAME = 'z8chess_tournaments_db';
const IDB_STORE = 'tournaments';
const IDB_VERSION = 1;

export function createTournament({
  matchup = 'z8vcVsCdb',
  totalGames = 10,
  timeControlId = 'blitz3_2',
  strengthId = 'max',
  cdbMovePolicy = 'best',
  adjudicate = true,
  openings = [],
  now = Date.now(),
} = {}) {
  const validMatchup = matchup === 'engineVsEngine' ? 'engineVsEngine' : 'z8vcVsCdb';
  const count = TOURNAMENT_GAME_COUNTS.includes(Number(totalGames))
    ? Number(totalGames)
    : Math.max(2, Math.min(100, Math.floor((Number(totalGames) || 2) / 2) * 2));
  const pairCount = Math.max(1, count / 2);
  const seq = (Array.isArray(openings) ? openings : []).slice(0, pairCount).map((o, idx) => ({
    id: String(o.id || `UHO-${String(idx + 1).padStart(3, '0')}`),
    eco: String(o.eco || 'UHO'),
    name: String(o.name || `TCEC Opening #${idx + 1}`),
    fen: String(o.fen || ''),
  }));

  return {
    schema: TOURNAMENT_SCHEMA,
    id: `tourn_${now}_${Math.floor(Math.random() * 10000)}`,
    createdAt: now,
    updatedAt: now,
    matchup: validMatchup,
    playerALabel: validMatchup === 'engineVsEngine' ? '8zVC (A)' : '8zVC',
    playerBLabel: validMatchup === 'engineVsEngine' ? '8zVC (B)' : 'CDB+8zVC',
    totalGames: seq.length * 2,
    pairCount: seq.length,
    timeControlId: String(timeControlId || 'blitz3_2'),
    strengthId: String(strengthId || 'max'),
    cdbMovePolicy: cdbMovePolicy === 'variety' ? 'variety' : 'best',
    adjudicate: adjudicate !== false,
    openings: seq,
    games: [],
    currentGameIndex: 0,
    status: 'running', // 'running' | 'paused' | 'completed'
    pgnsInIdb: false,
  };
}

/**
 * Returns the exact paired game spec for 0-based `index`:
 *  - leg 0 (Round P.1): Player A plays White, Player B plays Black
 *  - leg 1 (Round P.2): Player B plays White, Player A plays Black (exact same TCEC opening!)
 */
export function getGameSpecForIndex(tourn, index) {
  if (!tourn || !Array.isArray(tourn.openings) || !tourn.openings.length) return null;
  const idx = Math.floor(Number(index) || 0);
  if (idx < 0 || idx >= tourn.totalGames) return null;
  const pairIndex = Math.floor(idx / 2);
  const leg = idx % 2;
  const opening = tourn.openings[pairIndex];
  if (!opening) return null;

  const isSwap = leg === 1;
  let playMode;
  if (tourn.matchup === 'engineVsEngine') {
    playMode = 'engineVsEngine';
  } else {
    playMode = isSwap ? 'cdbVsZ8vc' : 'z8vcVsCdb';
  }

  return {
    index: idx,
    gameNumber: idx + 1,
    totalGames: tourn.totalGames,
    pairIndex,
    leg,
    round: `${pairIndex + 1}.${leg + 1}`,
    opening,
    playMode,
    whiteSide: isSwap ? 'B' : 'A',
    blackSide: isSwap ? 'A' : 'B',
    whiteLabel: isSwap ? tourn.playerBLabel : tourn.playerALabel,
    blackLabel: isSwap ? tourn.playerALabel : tourn.playerBLabel,
  };
}

// ── Smart Endgame Adjudication (Draw & Resign, Zero False Mate Triggers) ──
export function createAdjudicationTracker() {
  return {
    drawStreak: 0,
    resignSide: null, // 'w' | 'b' | null
    resignStreak: 0,
  };
}

/**
 * Evaluates smart endgame adjudication after a move with a verified engine score:
 *  - Draw: |eval| <= 12 cp for 10 consecutive plies after move 40 with 0 captures/pawn pushes (halfmoveClock >= 10)
 *  - Resign: 1000 <= |eval| < 85000 cp (non-mate decisive score) for 6 consecutive plies for the same side
 *    (forced mates >= 85000 play out to true checkmate -> 0 false mate triggers!)
 */
export function stepAdjudicationTracker(
  tracker,
  { fullmove = 1, halfmoveClock = 0, scoreCpWhite = 0, isCaptureOrPawn = false, isEngineEvaluated = true } = {}
) {
  if (!tracker) return { adjudicated: false };
  if (!isEngineEvaluated || !Number.isFinite(Number(scoreCpWhite))) {
    return { adjudicated: false };
  }

  const cp = Math.round(Number(scoreCpWhite));
  const absCp = Math.abs(cp);

  // Forced mate scores (>= 85000): never false-resign/draw — let engine deliver actual checkmate!
  if (absCp >= 85000) {
    tracker.drawStreak = 0;
    tracker.resignSide = null;
    tracker.resignStreak = 0;
    return { adjudicated: false };
  }

  // Draw streak check
  if (isCaptureOrPawn || halfmoveClock <= 0 || absCp > 12) {
    tracker.drawStreak = 0;
  } else if (fullmove >= 40) {
    tracker.drawStreak += 1;
  } else {
    tracker.drawStreak = 0;
  }

  if (tracker.drawStreak >= 10 && fullmove >= 40 && halfmoveClock >= 10) {
    return {
      adjudicated: true,
      type: 'adjudicatedDraw',
      winner: null,
      result: '1/2-1/2',
      termination: 'adjudication (draw)',
    };
  }

  // Resign streak check
  if (cp >= 1000) {
    if (tracker.resignSide === 'w') tracker.resignStreak += 1;
    else {
      tracker.resignSide = 'w';
      tracker.resignStreak = 1;
    }
  } else if (cp <= -1000) {
    if (tracker.resignSide === 'b') tracker.resignStreak += 1;
    else {
      tracker.resignSide = 'b';
      tracker.resignStreak = 1;
    }
  } else {
    tracker.resignSide = null;
    tracker.resignStreak = 0;
  }

  if (tracker.resignStreak >= 6 && tracker.resignSide) {
    return {
      adjudicated: true,
      type: 'adjudicatedResign',
      winner: tracker.resignSide,
      result: tracker.resignSide === 'w' ? '1-0' : '0-1',
      termination: 'adjudication (resign)',
    };
  }

  return { adjudicated: false };
}

export function scoreForPlayerA(result, whiteSide) {
  if (result === '1/2-1/2') return 0.5;
  if (result === '1-0') return whiteSide === 'A' ? 1.0 : 0.0;
  if (result === '0-1') return whiteSide === 'B' ? 1.0 : 0.0;
  return 0.5;
}

export function recordTournamentGame(tourn, {
  index,
  result,
  termination = 'normal',
  plies = 0,
  pgn = '',
  whiteName = '',
  blackName = '',
  finishedAt = Date.now(),
}) {
  if (!tourn) return null;
  const spec = getGameSpecForIndex(tourn, index);
  if (!spec) return null;

  const scoreA = scoreForPlayerA(result, spec.whiteSide);
  const rec = {
    index: spec.index,
    round: spec.round,
    pairIndex: spec.pairIndex,
    leg: spec.leg,
    openingId: spec.opening.id,
    openingEco: spec.opening.eco,
    openingName: spec.opening.name,
    openingFen: spec.opening.fen,
    whiteSide: spec.whiteSide,
    blackSide: spec.blackSide,
    whiteName: whiteName || spec.whiteLabel,
    blackName: blackName || spec.blackLabel,
    result,
    scoreForA: scoreA,
    termination: String(termination || 'normal'),
    plies: Math.max(0, Math.floor(Number(plies) || 0)),
    pgn: String(pgn || ''),
    finishedAt,
  };

  const existingPos = tourn.games.findIndex((g) => g.index === spec.index);
  if (existingPos >= 0) {
    tourn.games[existingPos] = rec;
  } else {
    tourn.games.push(rec);
    tourn.games.sort((a, b) => a.index - b.index);
  }

  tourn.currentGameIndex = tourn.games.length;
  tourn.updatedAt = finishedAt;
  if (tourn.games.length >= tourn.totalGames) {
    tourn.status = 'completed';
  }
  return rec;
}

/**
 * Computes W/D/L, Pentanomial [LL, LD, DD+WL, WD, WW], and ΔElo for Player A.
 */
export function computeTournamentStats(tourn) {
  const games = Array.isArray(tourn?.games) ? tourn.games : [];
  let winsA = 0;
  let draws = 0;
  let lossesA = 0;
  let scoreA = 0;

  const byPair = new Map();
  for (const g of games) {
    const s = Number(g.scoreForA);
    scoreA += s;
    if (s === 1) winsA += 1;
    else if (s === 0) lossesA += 1;
    else draws += 1;
    const arr = byPair.get(g.pairIndex) || [];
    arr.push(s);
    byPair.set(g.pairIndex, arr);
  }

  // Pentanomial buckets for completed pairs (sum of 2 game scores: 0, 0.5, 1.0, 1.5, 2.0)
  const ptnml = [0, 0, 0, 0, 0];
  let completedPairs = 0;
  for (const pairScores of byPair.values()) {
    if (pairScores.length === 2) {
      completedPairs += 1;
      const sum = pairScores[0] + pairScores[1];
      const bucket = Math.max(0, Math.min(4, Math.round(sum * 2)));
      ptnml[bucket] += 1;
    }
  }

  const completed = games.length;
  const pctA = completed > 0 ? (scoreA / completed) : 0.5;
  let eloDiff = null;
  let eloStr = '—';
  if (completed > 0) {
    if (scoreA === completed) {
      eloDiff = 400;
      eloStr = '+∞';
    } else if (scoreA === 0) {
      eloDiff = -400;
      eloStr = '-∞';
    } else {
      eloDiff = Math.round(-400 * Math.log10(1 / pctA - 1));
      eloStr = eloDiff > 0 ? `+${eloDiff}` : `${eloDiff}`;
    }
  }

  return {
    completed,
    totalGames: Number(tourn?.totalGames) || 0,
    winsA,
    draws,
    lossesA,
    scoreA,
    pctA,
    completedPairs,
    ptnml,
    eloDiff,
    eloStr,
  };
}

export function buildTournamentPgn(tourn) {
  if (!tourn || !Array.isArray(tourn.games) || !tourn.games.length) return '';
  return tourn.games
    .slice()
    .sort((a, b) => a.index - b.index)
    .map((g) => String(g.pgn || '').trim())
    .filter(Boolean)
    .join('\n\n') + '\n';
}

// ── Dual Persistence: localStorage (z8chess_tournament_v1) + IndexedDB Fallback ──
function openTournamentDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

async function idbPutTournament(key, value) {
  try {
    const db = await openTournamentDb();
    if (!db) return false;
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => { db.close(); resolve(false); };
    });
  } catch (_) {
    return false;
  }
}

async function idbGetTournament(key) {
  try {
    const db = await openTournamentDb();
    if (!db) return null;
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => { db.close(); resolve(req.result || null); };
      req.onerror = () => { db.close(); resolve(null); };
    });
  } catch (_) {
    return null;
  }
}

async function idbDeleteTournament(key) {
  try {
    const db = await openTournamentDb();
    if (!db) return false;
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => { db.close(); resolve(false); };
    });
  } catch (_) {
    return false;
  }
}

export function saveTournamentState(tourn, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!tourn || tourn.schema !== TOURNAMENT_SCHEMA) return false;
  // Always persist full object (incl. all 100 PGNs) into IndexedDB in background
  idbPutTournament('active', tourn).catch(() => {});
  if (tourn.id) {
    idbPutTournament(tourn.id, tourn).catch(() => {});
  }

  if (!storage) return true;
  try {
    const copy = { ...tourn, pgnsInIdb: false };
    storage.setItem(TOURNAMENT_KEY, JSON.stringify(copy));
    return true;
  } catch (_) {
    // Quota fallback: keep compact metadata + recent games in localStorage, full PGNs live in IndexedDB
    try {
      const slim = {
        ...tourn,
        pgnsInIdb: true,
        games: (tourn.games || []).map((g) => ({ ...g, pgn: '' })),
      };
      storage.setItem(TOURNAMENT_KEY, JSON.stringify(slim));
      return true;
    } catch (_) {
      return false;
    }
  }
}

export function loadTournamentStateSync(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(TOURNAMENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.schema !== TOURNAMENT_SCHEMA || !Array.isArray(parsed.openings)) return null;
    if (!Array.isArray(parsed.games)) parsed.games = [];
    return parsed;
  } catch (_) {
    return null;
  }
}

export async function loadTournamentStateWithIdb(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const local = loadTournamentStateSync(storage);
  const idb = await idbGetTournament('active');
  if (idb && idb.schema === TOURNAMENT_SCHEMA) {
    if (!local) return idb;
    if (local.pgnsInIdb && idb.id === local.id) return idb;
    if ((idb.updatedAt || 0) > (local.updatedAt || 0)) return idb;
    if ((idb.games?.length || 0) > (local.games?.length || 0) && idb.id === local.id) return idb;
  }
  return local;
}

export function clearTournamentState(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (storage) {
    try { storage.removeItem(TOURNAMENT_KEY); } catch (_) {}
  }
  idbDeleteTournament('active').catch(() => {});
}
