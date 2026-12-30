/* 8zChess — Adaptive Clock-Aware Time Manager (ChessDCC-Style) & UCI Clock Builder
 * - Tier 1 (OMEN Native): passes real UCI wtime/btime/winc/binc/movestogo to 8zVC's native Q10 DCC-TM.
 * - Tier 2/3 (WASM-MT / WASM-1T): phase-aware optMs/maxMs budget + live stability/volatility adaptive stop.
 * - Single legal move: instant <= 150 ms exit.
 * - Never risks flagging (overheadMs reserve + hard safety ceiling).
 * Pure ES module (browser + Node unit-test safe).
 * SPDX-License-Identifier: MIT
 */

export function computeAdaptiveTimeBudget({
  remMs = 60000,
  incMs = 0,
  fullMove = 1,
  legalMoveCount = 20,
  timeControl = null,
  overheadMs = 350,
} = {}) {
  const cleanRem = Math.max(0, Number(remMs) || 0);
  const cleanInc = Math.max(0, Number(incMs) || 0);
  const cleanOh = Math.max(50, Math.round(Number(overheadMs) || 350));
  const safeRemMs = Math.max(200, Math.round(cleanRem - cleanOh));
  const fm = Math.max(1, Math.floor(Number(fullMove) || 1));

  // Single legal move (forced recapture / only reply): instant cap <= 150 ms
  if (Number.isFinite(Number(legalMoveCount)) && Number(legalMoveCount) <= 1) {
    const cap = Math.min(150, Math.max(60, Math.round(safeRemMs * 0.25)));
    return {
      singleLegal: true,
      movesToGo: 1,
      overheadMs: cleanOh,
      safeRemMs,
      optMs: Math.min(120, cap),
      maxMs: cap,
    };
  }

  let movesToGo;
  if (timeControl?.bonusAfterMove > 0 && fm <= timeControl.bonusAfterMove) {
    movesToGo = Math.max(2, (timeControl.bonusAfterMove + 1) - fm);
  } else {
    movesToGo = Math.max(18, Math.min(34, 34 - Math.floor(fm * 0.35)));
  }

  const optRaw = Math.round(safeRemMs / movesToGo + cleanInc * 0.80);
  const optFloor = Math.min(250, Math.round(safeRemMs * 0.25));
  const optCeil = Math.max(optFloor, Math.round(safeRemMs * 0.32));
  const optMs = Math.max(optFloor, Math.min(optCeil, optRaw));

  const maxRaw = Math.round(Math.max(optMs * 2.5, optMs + cleanInc * 1.5));
  const maxCeil = Math.max(optMs, Math.round(safeRemMs * 0.55));
  const maxMs = Math.max(optMs, Math.min(maxCeil, maxRaw));

  return {
    singleLegal: false,
    movesToGo,
    overheadMs: cleanOh,
    safeRemMs,
    optMs,
    maxMs,
  };
}

export function buildUciClockParams({
  whiteTimeRemainingSec = 180,
  blackTimeRemainingSec = 180,
  timeControl = null,
  fullMove = 1,
  overheadMs = 300,
} = {}) {
  const oh = Math.max(50, Math.round(Number(overheadMs) || 300));
  const wtime = Math.max(100, Math.round((Number(whiteTimeRemainingSec) || 0) * 1000) - oh);
  const btime = Math.max(100, Math.round((Number(blackTimeRemainingSec) || 0) * 1000) - oh);
  const incMs = Math.max(0, Math.round((Number(timeControl?.incSec) || 0) * 1000));
  const fm = Math.max(1, Math.floor(Number(fullMove) || 1));
  const movestogo = (timeControl?.bonusAfterMove > 0 && fm <= timeControl.bonusAfterMove)
    ? Math.max(1, (timeControl.bonusAfterMove + 1) - fm)
    : null;

  return {
    wtime,
    btime,
    winc: incMs,
    binc: incMs,
    ...(movestogo != null ? { movestogo } : {}),
  };
}

/**
 * ChessDCC-style live adaptive stop controller for WASM-MT / WASM-1T searches.
 * Evaluates bestmove stability and centipawn swing across completed depths:
 *  - Easy/forced exit (>= 0.45 * optMs): depth >= 12, >= 4 stable depths, |Δeval| <= 12 cp, |eval| >= 600 cp
 *  - Normal stable exit (>= optMs): depth >= 8, >= 2 stable depths, |Δeval| <= 20 cp
 *  - Critical extension (up to maxMs): bestmove change or |Δeval| >= 30 cp extends search cleanly up to maxMs
 */
export function createAdaptiveStopController({ budget }) {
  let lastDepth = 0;
  let lastBestUci = null;
  let lastEvalCp = null;
  let stableCount = 0;
  let lastDeltaCp = 0;
  let volatileExtension = false;
  let stopped = false;

  const evaluateSnapshot = (snap, elapsedMs) => {
    if (stopped || !snap || !snap.lines?.length) return { stop: false };
    const top = snap.lines[0];
    const depth = Number(snap.depth || top.depth || 0);
    const uci = top.uciMove || '';
    const evalCp = Number(top.scoreCpWhite || 0);

    if (elapsedMs >= budget.maxMs) {
      stopped = true;
      return { stop: true, reason: 'max-cap' };
    }

    if (depth > lastDepth) {
      const bestChanged = Boolean(lastBestUci && uci && uci !== lastBestUci);
      const deltaCp = lastEvalCp !== null ? Math.abs(evalCp - lastEvalCp) : 0;
      lastDeltaCp = deltaCp;

      if (!bestChanged && deltaCp <= 20) {
        stableCount += 1;
        volatileExtension = false;
      } else {
        stableCount = 1;
        volatileExtension = bestChanged || deltaCp >= 30;
      }

      lastDepth = depth;
      lastBestUci = uci;
      lastEvalCp = evalCp;
    }

    // Immediate mate already found cleanly at reasonable depth
    if (Math.abs(evalCp) >= 85000 && depth >= 10 && elapsedMs >= Math.min(350, budget.optMs * 0.25)) {
      stopped = true;
      return { stop: true, reason: 'forced-mate' };
    }

    // Easy / decisive early exit
    if (
      elapsedMs >= budget.optMs * 0.45 &&
      lastDepth >= 12 &&
      stableCount >= 4 &&
      lastDeltaCp <= 12 &&
      Math.abs(evalCp) >= 600
    ) {
      stopped = true;
      return { stop: true, reason: 'easy-exit' };
    }

    // Normal optimal exit when stable
    if (
      elapsedMs >= budget.optMs &&
      lastDepth >= 8 &&
      stableCount >= 2 &&
      !volatileExtension &&
      lastDeltaCp <= 20
    ) {
      stopped = true;
      return { stop: true, reason: 'opt-stable' };
    }

    return { stop: false };
  };

  const checkTimer = (elapsedMs) => {
    if (stopped) return { stop: false };
    if (elapsedMs >= budget.maxMs) {
      stopped = true;
      return { stop: true, reason: 'max-cap-timer' };
    }
    // Don't wait 15 extra seconds for depth 31 if optMs has already elapsed and the last completed depth was stable!
    if (
      elapsedMs >= budget.optMs &&
      lastDepth >= 8 &&
      stableCount >= 2 &&
      !volatileExtension &&
      lastDeltaCp <= 20
    ) {
      stopped = true;
      return { stop: true, reason: 'opt-timer' };
    }
    return { stop: false };
  };

  return {
    evaluateSnapshot,
    checkTimer,
    getDebugState: () => ({ lastDepth, lastBestUci, lastEvalCp, stableCount, lastDeltaCp, volatileExtension, stopped }),
  };
}
