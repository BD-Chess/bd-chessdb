/* 8zChess Web PWA — Continuous Auto-Save & Auto-Restore (z8chess_autosave_v1)
 * Persists full game PGN, move history, clocks (incl. FIDE 90/40+30 bonus state),
 * Play & Learn partial picks & stats, Analysis toggle, and board orientation across F5 / crash / reboot.
 * Pure ES module (browser + Node test safe).
 * SPDX-License-Identifier: MIT
 */

export const AUTOSAVE_KEY = '8zchess_lab_autosave_v1';
export const AUTOSAVE_SCHEMA = '8zchess.lab.autosave.v1';

const VALID_MODES = new Set([
  'playWhite',
  'playBlack',
  'twoPlayer',
  'engineVsEngine',
  'playLearnWhite',
  'playLearnBlack',
  'humanVsCdbWhite',
  'z8vcVsCdb',
  'cdbVsZ8vc',
  'z8vcVsSf19',
  'sf19VsZ8vc',
  'z8vcVsCdbSf19',
  'cdbSf19VsZ8vc',
]);
const VALID_MOVE_SOURCES = new Set(['cdb', 'sf19', '8zvc']);

export function buildAutosaveSnapshot({ state, prefs, pgn, playerColor = null }) {
  const whiteMovesCount = (state.moveHistory || []).filter((m) => m.color === 'w').length;
  const blackMovesCount = (state.moveHistory || []).filter((m) => m.color === 'b').length;
  const playLearnEnabled =
    state.playMode === 'playLearnWhite' || state.playMode === 'playLearnBlack';

  return {
    schema: AUTOSAVE_SCHEMA,
    savedAt: Date.now(),
    pgn: String(pgn || ''),
    customStart: Boolean(state.customStart),
    initialFen: String(state.startFen || ''),
    opening: state.currentOpening
      ? {
          id: String(state.currentOpening.id || ''),
          eco: String(state.currentOpening.eco || ''),
          name: String(state.currentOpening.name || ''),
        }
      : null,
    viewingPly: Math.max(0, Math.floor(Number(state.viewingPly) || 0)),
    moveHistory: (state.moveHistory || []).map((m) => ({
      uci: String(m.uci || ''),
      san: String(m.san || ''),
      ...(VALID_MOVE_SOURCES.has(m.source) ? { source: m.source } : {}),
      ...(m.evalCpWhite != null && Number.isFinite(Number(m.evalCpWhite))
        ? { evalCpWhite: Math.round(Number(m.evalCpWhite)) }
        : {}),
    })),
    gameMode: VALID_MODES.has(state.playMode) ? state.playMode : 'playWhite',
    playerColor: playerColor === 'w' || playerColor === 'b' ? playerColor : null,
    strengthId: String(prefs.strength || 'max'),
    timeControlId: String(prefs.timeControl || 'blitz5_0'),
    whiteTimeMs: Math.max(0, Math.round((Number(state.whiteTimeRemaining) || 0) * 1000)),
    blackTimeMs: Math.max(0, Math.round((Number(state.blackTimeRemaining) || 0) * 1000)),
    whiteMovesCount,
    blackMovesCount,
    whiteBonusAwarded: Boolean(state.whiteBonusAwarded),
    blackBonusAwarded: Boolean(state.blackBonusAwarded),
    playLearnEnabled,
    playLearnPicks: (state.playLearnPicks || []).map((p) => ({
      from: String(p.from || ''),
      to: String(p.to || ''),
      promotion: p.promotion || null,
      uci: String(p.uci || ''),
    })),
    playLearnExcludedUcis: Array.from(state.playLearnExcludedUcis || []),
    playLearnAttempt: Math.max(1, Math.floor(Number(state.playLearnAttempt) || 1)),
    playLearnFirstTryHits: Math.max(0, Math.floor(Number(state.playLearnFirstTryHits) || 0)),
    playLearnTotalMoves: Math.max(0, Math.floor(Number(state.playLearnTotalMoves) || 0)),
    isAnalysisEnabled: Boolean(state.isAnalysisEnabled),
    cdbEvalsEnabled: Boolean(prefs.cdbEvalsEnabled),
    cdbMovePolicy: prefs.cdbMovePolicy === 'variety' ? 'variety' : 'best',
    boardFlipped: Boolean(state.boardFlipped),
    tournamentMode: Boolean(prefs.tournamentMode),
  };
}

export function saveAutosaveSnapshot(snapshot, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage || !snapshot) return false;
  try {
    storage.setItem(AUTOSAVE_KEY, JSON.stringify(snapshot));
    return true;
  } catch (_) {
    return false;
  }
}

export function loadAutosaveSnapshot(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.schema !== AUTOSAVE_SCHEMA) return null;
    if (!Array.isArray(parsed.moveHistory)) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

export function shouldRestoreAutosave(saved) {
  if (!saved || saved.schema !== AUTOSAVE_SCHEMA) return false;
  return Boolean(
    (Array.isArray(saved.moveHistory) && saved.moveHistory.length > 0) ||
    saved.customStart ||
    (Array.isArray(saved.playLearnPicks) && saved.playLearnPicks.length > 0) ||
    saved.playLearnEnabled ||
    saved.isAnalysisEnabled ||
    saved.cdbEvalsEnabled ||
    saved.boardFlipped ||
    (saved.gameMode && saved.gameMode !== 'playWhite') ||
    (saved.timeControlId && saved.timeControlId !== 'blitz5_0')
  );
}

/**
 * Replays saved UCI moves from initialFen to reconstruct verified timelineFens,
 * moveHistory, repetitionCounts, and legal partial Play & Learn picks.
 * Returns null if saved position/moves are corrupted or illegal.
 */
export function reconstructGameFromAutosave(
  saved,
  { createChess, moveToUci, parseUci, repetitionKey, startFen }
) {
  if (!saved || saved.schema !== AUTOSAVE_SCHEMA) return null;
  try {
    const initialFen = (typeof saved.initialFen === 'string' && saved.initialFen.trim().split(/\s+/).length === 6)
      ? saved.initialFen.trim()
      : startFen;
    const g = createChess(initialFen);
    const verifiedStartFen = g.fen();
    const timelineFens = [verifiedStartFen];
    const moveHistory = [];
    const repetitionCounts = { [repetitionKey(verifiedStartFen)]: 1 };

    for (const item of saved.moveHistory) {
      const uci = typeof item === 'string' ? item : String(item?.uci || '');
      const parsed = parseUci(uci);
      if (!parsed) return null;
      const curFen = g.fen();
      const mover = g.turn();
      const fullmove = Number(curFen.split(' ')[5]) || 1;
      const played = g.move({ from: parsed.from, to: parsed.to, promotion: parsed.promotion });
      if (!played) return null;
      const fenAfter = g.fen();
      timelineFens.push(fenAfter);
      moveHistory.push({
        from: played.from,
        to: played.to,
        promotion: played.promotion || null,
        san: played.san,
        uci: moveToUci(played),
        color: mover,
        fullmove,
        fenAfter,
        ...(item && typeof item === 'object' && VALID_MOVE_SOURCES.has(item.source) ? { source: item.source } : {}),
        ...(item && typeof item === 'object' && item.evalCpWhite != null && Number.isFinite(Number(item.evalCpWhite))
          ? { evalCpWhite: Math.round(Number(item.evalCpWhite)) }
          : {}),
      });
      const rk = repetitionKey(fenAfter);
      repetitionCounts[rk] = (repetitionCounts[rk] || 0) + 1;
    }

    const viewingPly = Math.max(
      0,
      Math.min(
        moveHistory.length,
        Number.isFinite(Number(saved.viewingPly)) ? Math.floor(Number(saved.viewingPly)) : moveHistory.length
      )
    );

    // Validate partial Play & Learn picks against legal moves of the reconstructed live position
    const legalUcis = new Set(g.moves({ verbose: true }).map((m) => moveToUci(m)));
    const seenPicks = new Set();
    const playLearnPicks = [];
    for (const p of Array.isArray(saved.playLearnPicks) ? saved.playLearnPicks : []) {
      const uci = String(p?.uci || '').toLowerCase();
      if (!uci || !legalUcis.has(uci) || seenPicks.has(uci)) continue;
      const parsed = parseUci(uci);
      if (!parsed) continue;
      seenPicks.add(uci);
      playLearnPicks.push({
        from: parsed.from,
        to: parsed.to,
        promotion: parsed.promotion || null,
        uci,
      });
    }

    const playLearnExcludedUcis = new Set(
      (Array.isArray(saved.playLearnExcludedUcis) ? saved.playLearnExcludedUcis : [])
        .map((u) => String(u || '').toLowerCase())
        .filter((u) => legalUcis.has(u))
    );

    return {
      startFen: verifiedStartFen,
      customStart: Boolean(saved.customStart),
      opening: saved.opening && typeof saved.opening === 'object' ? saved.opening : null,
      timelineFens,
      moveHistory,
      viewingPly,
      repetitionCounts,
      playLearnPicks,
      playLearnExcludedUcis,
      playMode: VALID_MODES.has(saved.gameMode) ? saved.gameMode : 'playWhite',
    };
  } catch (_) {
    return null;
  }
}
