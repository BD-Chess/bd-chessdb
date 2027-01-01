/* 8zChess Web PWA — Standard, FIDE (2-Phase 90/40+30), and TCEC Time Controls (v1.4.1)
 * Pure ES module (browser + Node test safe). Preserves legacy IDs for localStorage compatibility.
 * SPDX-License-Identifier: MIT
 */

export const TIME_CONTROLS = {
  // Unlimited (∞) — hard manual-commit mode (8zVC always waits for Play Now / Odigraj)
  untimed: {
    id: 'untimed',
    group: 'unlimited',
    label: '∞',
    initialSec: 0,
    incSec: 0,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '-',
    noteKey: 'tcNoteUnlimited',
  },

  // Bullet / Blitz
  bullet1_0: {
    id: 'bullet1_0',
    group: 'bulletBlitz',
    label: '1+0',
    initialSec: 60,
    incSec: 0,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '60+0',
  },
  bullet2_1: {
    id: 'bullet2_1',
    group: 'bulletBlitz',
    label: '2+1',
    initialSec: 120,
    incSec: 1,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '120+1',
  },
  blitz3_0: {
    id: 'blitz3_0',
    group: 'bulletBlitz',
    label: '3+0',
    initialSec: 180,
    incSec: 0,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '180+0',
  },
  blitz3_2: {
    id: 'blitz3_2',
    group: 'bulletBlitz',
    label: '3+2',
    initialSec: 180,
    incSec: 2,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '180+2',
  },
  blitz5_0: {
    id: 'blitz5_0',
    group: 'bulletBlitz',
    label: '5+0',
    initialSec: 300,
    incSec: 0,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '300+0',
  },
  blitz5_3: {
    id: 'blitz5_3',
    group: 'bulletBlitz',
    label: '5+3',
    initialSec: 300,
    incSec: 3,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '300+3',
  },

  // Rapid
  rapid10_0: {
    id: 'rapid10_0',
    group: 'rapid',
    label: '10+0',
    initialSec: 600,
    incSec: 0,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '600+0',
  },
  rapid10_5: {
    id: 'rapid10_5',
    group: 'rapid',
    label: '10+5',
    initialSec: 600,
    incSec: 5,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '600+5',
  },
  rapid15_10: {
    id: 'rapid15_10',
    group: 'rapid',
    label: '15+10',
    initialSec: 900,
    incSec: 10,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '900+10',
  },

  // Classical (FIDE)
  classical30_0: {
    id: 'classical30_0',
    group: 'classical',
    label: '30+0',
    initialSec: 1800,
    incSec: 0,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '1800+0',
  },
  classical30_20: {
    id: 'classical30_20',
    group: 'classical',
    label: '30+20',
    initialSec: 1800,
    incSec: 20,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '1800+20',
  },
  classical60_30: {
    id: 'classical60_30',
    group: 'classical',
    label: '60+30',
    initialSec: 3600,
    incSec: 30,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '3600+30',
  },
  classical90_30: {
    id: 'classical90_30',
    group: 'classical',
    label: '90+30',
    initialSec: 5400,
    incSec: 30,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '5400+30',
  },
  fide90_40_30: {
    id: 'fide90_40_30',
    group: 'classical',
    label: '90/40+30',
    initialSec: 5400,
    incSec: 30,
    bonusAfterMove: 40,
    bonusSec: 1800,
    pgn: '40/5400+30:1800+30',
    noteKey: 'tcNoteFide40',
  },

  // TCEC Official Formats
  tcec30_5: {
    id: 'tcec30_5',
    group: 'tcec',
    label: '30+5',
    initialSec: 1800,
    incSec: 5,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '1800+5',
    noteKey: 'tcNoteTcecCup',
  },
  tcec60_10: {
    id: 'tcec60_10',
    group: 'tcec',
    label: '60+10',
    initialSec: 3600,
    incSec: 10,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '3600+10',
    noteKey: 'tcNoteTcecPremier',
  },
  tcec120_10: {
    id: 'tcec120_10',
    group: 'tcec',
    label: '120+10',
    initialSec: 7200,
    incSec: 10,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '7200+10',
    noteKey: 'tcNoteTcecSuperfinal',
  },
};

export const TIME_CONTROL_GROUPS = [
  { id: 'unlimited', titleKey: 'tcGroupUnlimited', ids: ['untimed'] },
  {
    id: 'bulletBlitz',
    titleKey: 'tcGroupBulletBlitz',
    ids: ['bullet1_0', 'bullet2_1', 'blitz3_0', 'blitz3_2', 'blitz5_0', 'blitz5_3'],
  },
  { id: 'rapid', titleKey: 'tcGroupRapid', ids: ['rapid10_0', 'rapid10_5', 'rapid15_10'] },
  {
    id: 'classical',
    titleKey: 'tcGroupClassical',
    ids: ['classical30_0', 'classical30_20', 'classical60_30', 'classical90_30', 'fide90_40_30'],
  },
  { id: 'tcec', titleKey: 'tcGroupTcec', ids: ['tcec30_5', 'tcec60_10', 'tcec120_10'] },
];

export function getTimeControl(id) {
  return TIME_CONTROLS[id] || TIME_CONTROLS.blitz5_0;
}

/**
 * Formats remaining clock seconds:
 * - Untimed -> '∞'
 * - >= 3600s -> 'H:MM:SS' (e.g. '1:30:00' for 90+30, '2:00:00' for 120+10)
 * - < 3600s  -> 'M:SS'    (e.g. '30:00', '5:00', '0:09')
 */
export function formatClockSeconds(sec, tc) {
  if (!tc || Number(tc.initialSec) <= 0) return '∞';
  const s = Math.max(0, Math.ceil(Number(sec) || 0));
  if (s >= 3600) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

/**
 * Applies post-move Fischer increment and 2-phase FIDE move-40 bonus (+30 min = +1800s)
 * independently per player, guaranteed awarded at most once per side.
 */
export function applyMoveClockIncrement({
  remainingSec,
  tc,
  moverCompletedMoves,
  alreadyAwardedBonus = false,
}) {
  if (!tc || Number(tc.initialSec) <= 0) {
    return { remainingSec: 0, bonusAwarded: Boolean(alreadyAwardedBonus), justAwardedBonus: false };
  }
  let next = Math.max(0, Number(remainingSec) || 0);
  if (tc.incSec > 0) {
    next += tc.incSec;
  }
  let bonusAwarded = Boolean(alreadyAwardedBonus);
  let justAwardedBonus = false;
  if (
    !bonusAwarded &&
    tc.bonusAfterMove > 0 &&
    tc.bonusSec > 0 &&
    Number(moverCompletedMoves) === tc.bonusAfterMove
  ) {
    next += tc.bonusSec;
    bonusAwarded = true;
    justAwardedBonus = true;
  }
  return { remainingSec: next, bonusAwarded, justAwardedBonus };
}

export function formatPgnTimeControl(tc) {
  return tc?.pgn || '-';
}

/**
 * Monotonic wall-clock timestamp in milliseconds.
 * Exclusively prefers performance.now() so system clock / NTP jumps never distort elapsed time.
 */
export function monotonicNowMs() {
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.performance &&
    typeof globalThis.performance.now === 'function'
  ) {
    return globalThis.performance.now();
  }
  return Date.now();
}

/**
 * Pure predicate deciding whether the active side's clock must tick right now.
 * - EvE / Tournament: runs symmetrically from ply 0 (including customStart TCEC openings) unless paused or game over.
 * - Human vs Engine / 2P: waits at ply 0 while Human is to move; ticks immediately if Engine is to move at ply 0 (unless engineTurnPaused).
 */
export function shouldRunClock({
  tc,
  isGameOver = false,
  moveCount = 0,
  isEngineVsEngine = false,
  isTournamentRunning = false,
  isSelfPlayPaused = false,
  engineTurnPaused = false,
  isHumanTurn = true,
} = {}) {
  if (!tc || !(Number(tc.initialSec) > 0)) return false;
  if (isGameOver) return false;

  if (isEngineVsEngine || isTournamentRunning) {
    return !isSelfPlayPaused;
  }

  if (!isHumanTurn && engineTurnPaused) {
    return false;
  }

  if (moveCount === 0 && isHumanTurn) {
    return false;
  }

  return true;
}

/**
 * Deterministic monotonic wall-clock tracker resistant to background tab throttling & timer drift.
 */
export function createWallClockTracker({ nowFn = monotonicNowMs } = {}) {
  let anchorMs = null;
  let trackedColor = null;

  function resolveNow(explicitNowMs) {
    return Number.isFinite(explicitNowMs) ? explicitNowMs : nowFn();
  }

  function freeze() {
    anchorMs = null;
    trackedColor = null;
  }

  function resetAnchor(explicitNowMs = null, color = null) {
    if (explicitNowMs === null && color === null) {
      freeze();
      return null;
    }
    anchorMs = resolveNow(explicitNowMs);
    trackedColor = color === 'w' || color === 'b' ? color : trackedColor;
    return anchorMs;
  }

  function getState() {
    return { anchorMs, trackedColor };
  }

  /**
   * Settles elapsed monotonic wall-clock seconds for activeColor when running,
   * or cleanly freezes the anchor when !running.
   */
  function sync({
    activeColor,
    running,
    whiteTimeRemaining,
    blackTimeRemaining,
    enforceFlag = false,
    nowMs,
  }) {
    const currentNow = resolveNow(nowMs);
    let nextWhite = Math.max(0, Number(whiteTimeRemaining) || 0);
    let nextBlack = Math.max(0, Number(blackTimeRemaining) || 0);
    let elapsedSec = 0;
    let flaggedColor = null;

    if (!running || (activeColor !== 'w' && activeColor !== 'b')) {
      freeze();
      return {
        whiteTimeRemaining: nextWhite,
        blackTimeRemaining: nextBlack,
        elapsedSec: 0,
        flaggedColor: null,
        anchorMs: null,
      };
    }

    if (anchorMs === null || trackedColor !== activeColor) {
      anchorMs = currentNow;
      trackedColor = activeColor;
      return {
        whiteTimeRemaining: nextWhite,
        blackTimeRemaining: nextBlack,
        elapsedSec: 0,
        flaggedColor: null,
        anchorMs,
      };
    }

    elapsedSec = Math.max(0, (currentNow - anchorMs) / 1000);
    anchorMs = currentNow;
    trackedColor = activeColor;

    if (activeColor === 'w') {
      nextWhite = Math.max(0, nextWhite - elapsedSec);
      if (enforceFlag && nextWhite <= 0) {
        flaggedColor = 'w';
      }
    } else {
      nextBlack = Math.max(0, nextBlack - elapsedSec);
      if (enforceFlag && nextBlack <= 0) {
        flaggedColor = 'b';
      }
    }

    return {
      whiteTimeRemaining: nextWhite,
      blackTimeRemaining: nextBlack,
      elapsedSec,
      flaggedColor,
      anchorMs,
    };
  }

  /**
   * Atomically settles mover's elapsed monotonic wall time up to nowMs, checks pre-increment flag,
   * applies Fischer increment / FIDE move-40 bonus if not flagged, and re-anchors immediately
   * for the opponent (or freezes if runningAfterMove === false).
   */
  function commitMoveAndIncrement({
    mover,
    tc,
    moverCompletedMoves = 1,
    alreadyAwardedBonus = false,
    runningBeforeMove = true,
    runningAfterMove = true,
    whiteTimeRemaining,
    blackTimeRemaining,
    enforceFlag = false,
    nowMs,
  }) {
    const currentNow = resolveNow(nowMs);
    let nextWhite = Math.max(0, Number(whiteTimeRemaining) || 0);
    let nextBlack = Math.max(0, Number(blackTimeRemaining) || 0);
    let elapsedSec = 0;

    if (runningBeforeMove && anchorMs !== null && trackedColor === mover) {
      elapsedSec = Math.max(0, (currentNow - anchorMs) / 1000);
      if (mover === 'w') {
        nextWhite = Math.max(0, nextWhite - elapsedSec);
      } else if (mover === 'b') {
        nextBlack = Math.max(0, nextBlack - elapsedSec);
      }
    }

    const moverRemainingBeforeInc = mover === 'w' ? nextWhite : nextBlack;
    if (enforceFlag && runningBeforeMove && moverRemainingBeforeInc <= 0) {
      freeze();
      return {
        whiteTimeRemaining: nextWhite,
        blackTimeRemaining: nextBlack,
        elapsedSec,
        flaggedColor: mover,
        bonusAwarded: Boolean(alreadyAwardedBonus),
        justAwardedBonus: false,
        anchorMs: null,
      };
    }

    let bonusAwarded = Boolean(alreadyAwardedBonus);
    let justAwardedBonus = false;
    if (tc && Number(tc.initialSec) > 0) {
      const upd = applyMoveClockIncrement({
        remainingSec: moverRemainingBeforeInc,
        tc,
        moverCompletedMoves,
        alreadyAwardedBonus,
      });
      if (mover === 'w') {
        nextWhite = upd.remainingSec;
      } else if (mover === 'b') {
        nextBlack = upd.remainingSec;
      }
      bonusAwarded = upd.bonusAwarded;
      justAwardedBonus = upd.justAwardedBonus;
    }

    const nextColor = mover === 'w' ? 'b' : 'w';
    if (runningAfterMove && tc && Number(tc.initialSec) > 0) {
      anchorMs = currentNow;
      trackedColor = nextColor;
    } else {
      freeze();
    }

    return {
      whiteTimeRemaining: nextWhite,
      blackTimeRemaining: nextBlack,
      elapsedSec,
      flaggedColor: null,
      bonusAwarded,
      justAwardedBonus,
      anchorMs,
    };
  }

  return {
    shouldRunClock,
    sync,
    freeze,
    resetAnchor,
    getState,
    commitMoveAndIncrement,
  };
}
