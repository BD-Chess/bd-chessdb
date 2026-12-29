/* 8zChess Web PWA — Three Strictly Separated Persistent ELO Profiles & 8zVC #1 Deviation Stats
 * 1:1 port of iOS 8zChess v1.3.3 ChessEloTracker.swift:
 *   - Lichess logistic Win% + CAPS2 accuracy + mate-safe ACPL (cap 1000 cp) + Perf ELO [800..2800]
 *   - 3 strictly separated profiles in localStorage ('z8chess.eloTracker.v1'):
 *       1) tournament (🏆 Turnir / Tournament)
 *       2) playLearn  (🎯 Igraj in se uči / Play & Learn — dual Play & Learn ELO + 1st-try Solo ELO)
 *       3) freePlay   (🧩 Prosta igra / Free Play — tracks Undo & Hint usage)
 * SPDX-License-Identifier: MIT
 */

export const ELO_STORAGE_KEY = 'z8chess.eloTracker.v1';

export const STRENGTH_ESTIMATED_ELO = {
  casual: 1300,
  club: 1750,
  strong: 2250,
  max: 2850,
};

export const ChessEloMath = {
  INITIAL_ELO: 1500.0,
  MIN_ELO: 800.0,
  MAX_ELO: 2850.0,
  MATE_THRESHOLD: 85000,

  /** Lichess logistic win probability [0..100] from side-to-move perspective. */
  winPct(cpStm) {
    const v = Number(cpStm);
    if (!Number.isFinite(v)) return 50.0;
    if (v >= this.MATE_THRESHOLD) return 100.0;
    if (v <= -this.MATE_THRESHOLD) return 0.0;
    const clamped = Math.max(-1500, Math.min(1500, v));
    const raw = 50.0 + 50.0 * (2.0 / (1.0 + Math.exp(-0.00368208 * clamped)) - 1.0);
    return Number.isFinite(raw) ? Math.max(0.0, Math.min(100.0, raw)) : 50.0;
  },

  /** Mate-safe, clamped centipawn loss in [0..1000] from side-to-move perspective. */
  clampedCpLoss(beforeStm, afterStm) {
    const b = Math.round(Number(beforeStm) || 0);
    const a = Math.round(Number(afterStm) || 0);
    const beforeWinMate = b >= this.MATE_THRESHOLD;
    const beforeLoseMate = b <= -this.MATE_THRESHOLD;
    const afterWinMate = a >= this.MATE_THRESHOLD;
    const afterLoseMate = a <= -this.MATE_THRESHOLD;

    if (beforeWinMate && afterWinMate) return 0;
    if (beforeLoseMate && afterLoseMate) return 0;
    if (beforeLoseMate && !afterLoseMate) return 0; // Escaped mate!

    const bCap = beforeWinMate ? 1000 : (beforeLoseMate ? -1000 : Math.max(-1000, Math.min(1000, b)));
    const aCap = afterWinMate ? 1000 : (afterLoseMate ? -1000 : Math.max(-1000, Math.min(1000, a)));
    return Math.max(0, Math.min(1000, bCap - aCap));
  },

  /** Clamped single-move centipawn loss when already given raw cpLossVsBest. */
  clampRawCpLoss(rawCpLoss) {
    const v = Math.round(Number(rawCpLoss) || 0);
    return Math.max(0, Math.min(1000, v));
  },

  /** Win% loss in [0..100] from side-to-move perspective. */
  winPctLoss(beforeStm, afterStm) {
    const loss = this.winPct(beforeStm) - this.winPct(afterStm);
    return Number.isFinite(loss) ? Math.max(0.0, Math.min(100.0, loss)) : 0.0;
  },

  /** Lichess / CAPS2 move accuracy [0..100] from average Win% loss. */
  accuracyPct(avgWinPctLoss) {
    const wl = Number.isFinite(avgWinPctLoss) ? Math.max(0.0, Math.min(100.0, avgWinPctLoss)) : 0.0;
    const raw = 103.1668 * Math.exp(-0.04354 * wl) - 3.1669;
    return Number.isFinite(raw) ? Math.max(0.0, Math.min(100.0, raw)) : 50.0;
  },

  /** Calibrated move-quality performance ELO in [800..2800] combining Win%-loss CAPS2 & ACPL. */
  movePerfElo(avgWinPctLoss, avgCpLoss) {
    const safeWl = Number.isFinite(avgWinPctLoss) ? Math.max(0.0, Math.min(100.0, avgWinPctLoss)) : 10.0;
    const safeCp = Number.isFinite(avgCpLoss) ? Math.max(0.0, Math.min(1000.0, avgCpLoss)) : 80.0;
    const acc = this.accuracyPct(safeWl);
    const accElo = 600.0 + 22.0 * acc;
    const acplElo = 800.0 + 2000.0 * Math.exp(-0.0115 * safeCp);
    const blended = 0.65 * accElo + 0.35 * acplElo;
    return Number.isFinite(blended) ? Math.max(800.0, Math.min(2800.0, blended)) : this.INITIAL_ELO;
  },

  /** Standard ELO expected score against opponentElo. */
  expectedScore(playerElo, opponentElo) {
    const diff = Math.max(-1600.0, Math.min(1600.0, opponentElo - playerElo));
    const res = 1.0 / (1.0 + Math.pow(10.0, diff / 400.0));
    return Number.isFinite(res) ? Math.max(0.001, Math.min(0.999, res)) : 0.5;
  },

  /** Updates a style ELO using both game outcome vs engine tier and move-quality performance ELO. */
  updatedElo({ currentElo, gamesBefore, opponentElo, outcomeScore, perfElo, evaluatedMovesInGame }) {
    const expScore = this.expectedScore(currentElo, opponentElo);
    const kOutcome = gamesBefore < 10 ? 32.0 : 20.0;
    const outcomeDelta = kOutcome * (outcomeScore - expScore);

    let next;
    if (perfElo != null && Number.isFinite(perfElo) && evaluatedMovesInGame >= 3) {
      const kPerf = gamesBefore < 10 ? 0.28 : 0.16;
      const perfStep = Math.max(-75.0, Math.min(75.0, kPerf * (perfElo - currentElo)));
      next = currentElo + 0.55 * outcomeDelta + perfStep;
    } else {
      next = currentElo + outcomeDelta;
    }
    return Number.isFinite(next) ? Math.max(this.MIN_ELO, Math.min(this.MAX_ELO, next)) : currentElo;
  },
};

function createEmptyStyleStats() {
  return {
    elo: ChessEloMath.INITIAL_ELO,
    lastGamePerfElo: null,
    gamesPlayed: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    evaluatedMoves: 0,
    totalCpLoss: 0.0,
    totalWinPctLoss: 0.0,
    exactTop1Hits: 0,
    totalUndosUsed: 0,
    totalHintsUsed: 0,
  };
}

function createEmptyPlayLearnExtra() {
  return {
    soloElo: ChessEloMath.INITIAL_ELO,
    lastGameSoloPerfElo: null,
    completedMoves: 0,
    firstTryHits: 0,
    totalAttempts: 0,
    firstTryEvaluated: 0,
    firstTryBestTotalCpLoss: 0.0,
    firstTryBestTotalWinPctLoss: 0.0,
    allPicksCount: 0,
    allPicksTotalCpLoss: 0.0,
  };
}

function createEmptyStore() {
  return {
    tournament: createEmptyStyleStats(),
    playLearn: createEmptyStyleStats(),
    playLearnExtra: createEmptyPlayLearnExtra(),
    freePlay: createEmptyStyleStats(),
  };
}

function sanitizeStyleStats(raw) {
  const base = createEmptyStyleStats();
  if (!raw || typeof raw !== 'object') return base;
  const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
  const int = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : fallback);
  base.elo = Math.max(ChessEloMath.MIN_ELO, Math.min(ChessEloMath.MAX_ELO, num(raw.elo, base.elo)));
  base.lastGamePerfElo = (typeof raw.lastGamePerfElo === 'number' && Number.isFinite(raw.lastGamePerfElo))
    ? Math.max(800.0, Math.min(2800.0, raw.lastGamePerfElo))
    : null;
  base.gamesPlayed = int(raw.gamesPlayed, 0);
  base.wins = int(raw.wins, 0);
  base.draws = int(raw.draws, 0);
  base.losses = int(raw.losses, 0);
  base.evaluatedMoves = int(raw.evaluatedMoves, 0);
  base.totalCpLoss = Math.max(0, num(raw.totalCpLoss, 0));
  base.totalWinPctLoss = Math.max(0, num(raw.totalWinPctLoss, 0));
  base.exactTop1Hits = int(raw.exactTop1Hits, 0);
  base.totalUndosUsed = int(raw.totalUndosUsed, 0);
  base.totalHintsUsed = int(raw.totalHintsUsed, 0);
  return base;
}

function sanitizePlayLearnExtra(raw) {
  const base = createEmptyPlayLearnExtra();
  if (!raw || typeof raw !== 'object') return base;
  const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
  const int = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : fallback);
  base.soloElo = Math.max(ChessEloMath.MIN_ELO, Math.min(ChessEloMath.MAX_ELO, num(raw.soloElo, base.soloElo)));
  base.lastGameSoloPerfElo = (typeof raw.lastGameSoloPerfElo === 'number' && Number.isFinite(raw.lastGameSoloPerfElo))
    ? Math.max(800.0, Math.min(2800.0, raw.lastGameSoloPerfElo))
    : null;
  base.completedMoves = int(raw.completedMoves, 0);
  base.firstTryHits = int(raw.firstTryHits, 0);
  base.totalAttempts = int(raw.totalAttempts, 0);
  base.firstTryEvaluated = int(raw.firstTryEvaluated, 0);
  base.firstTryBestTotalCpLoss = Math.max(0, num(raw.firstTryBestTotalCpLoss, 0));
  base.firstTryBestTotalWinPctLoss = Math.max(0, num(raw.firstTryBestTotalWinPctLoss, 0));
  base.allPicksCount = int(raw.allPicksCount, 0);
  base.allPicksTotalCpLoss = Math.max(0, num(raw.allPicksTotalCpLoss, 0));
  return base;
}

export function createCurrentGameMetrics() {
  return {
    evaluatedMoves: 0,
    totalCpLoss: 0.0,
    totalWinPctLoss: 0.0,
    exactTop1Hits: 0,
    undosUsed: 0,
    hintsUsed: 0,

    plCompletedMoves: 0,
    plFirstTryHits: 0,
    plTotalAttempts: 0,
    plFirstTryEvaluated: 0,
    plFirstTryBestTotalCpLoss: 0.0,
    plFirstTryBestTotalWinPctLoss: 0.0,
    plAllPicksCount: 0,
    plAllPicksTotalCpLoss: 0.0,
  };
}

export function styleDerived(stats) {
  const m = stats.evaluatedMoves || 0;
  const g = stats.gamesPlayed || 0;
  return {
    roundedElo: Math.round(stats.elo),
    avgCpLoss: m > 0 ? stats.totalCpLoss / m : 0,
    avgWinPctLoss: m > 0 ? stats.totalWinPctLoss / m : 0,
    exactTop1Rate: m > 0 ? (100.0 * stats.exactTop1Hits) / m : 0,
    avgUndosPerGame: g > 0 ? stats.totalUndosUsed / g : stats.totalUndosUsed,
    avgHintsPerGame: g > 0 ? stats.totalHintsUsed / g : stats.totalHintsUsed,
  };
}

export function playLearnExtraDerived(extra) {
  const cm = extra.completedMoves || 0;
  const fe = extra.firstTryEvaluated || 0;
  const ap = extra.allPicksCount || 0;
  return {
    roundedSoloElo: Math.round(extra.soloElo),
    firstTryHitRate: cm > 0 ? (100.0 * extra.firstTryHits) / cm : 0,
    avgAttemptsPerMove: cm > 0 ? extra.totalAttempts / cm : 0,
    firstTryBestAvgCpLoss: fe > 0 ? extra.firstTryBestTotalCpLoss / fe : 0,
    allPicksAvgCpLoss: ap > 0 ? extra.allPicksTotalCpLoss / ap : 0,
  };
}

export class ChessEloTracker {
  constructor() {
    this.store = this._load();
  }

  _load() {
    try {
      const raw = JSON.parse(localStorage.getItem(ELO_STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          tournament: sanitizeStyleStats(raw.tournament),
          playLearn: sanitizeStyleStats(raw.playLearn),
          playLearnExtra: sanitizePlayLearnExtra(raw.playLearnExtra),
          freePlay: sanitizeStyleStats(raw.freePlay),
        };
      }
    } catch (_) {}
    return createEmptyStore();
  }

  _persist() {
    try {
      localStorage.setItem(ELO_STORAGE_KEY, JSON.stringify(this.store));
    } catch (_) {}
  }

  resetAll() {
    this.store = createEmptyStore();
    try {
      localStorage.removeItem(ELO_STORAGE_KEY);
    } catch (_) {}
    return this.store;
  }

  /** Records a single evaluated human move for 'tournament' or 'freePlay' (0 ms extra search overhead). */
  recordStandardMove({ style, beforeStm, afterStm, exactTop1, gameMetrics }) {
    if (style !== 'tournament' && style !== 'freePlay') return;
    const cpLoss = ChessEloMath.clampedCpLoss(beforeStm, afterStm);
    const winLoss = ChessEloMath.winPctLoss(beforeStm, afterStm);

    gameMetrics.evaluatedMoves += 1;
    gameMetrics.totalCpLoss += cpLoss;
    gameMetrics.totalWinPctLoss += winLoss;
    if (exactTop1) gameMetrics.exactTop1Hits += 1;

    const bucket = style === 'tournament' ? this.store.tournament : this.store.freePlay;
    bucket.evaluatedMoves += 1;
    bucket.totalCpLoss += cpLoss;
    bucket.totalWinPctLoss += winLoss;
    if (exactTop1) bucket.exactTop1Hits += 1;

    this._persist();
  }

  /** Records a Play & Learn 3-candidate evaluation batch (both failed 1st-try rounds and winning rounds). */
  recordPlayLearnRound({ snapshot, userColor, attemptNumber, gameMetrics }) {
    const sign = userColor === 'w' ? 1 : -1;
    const bestStm = snapshot.bestScoreCpWhite * sign;
    const candidates = Array.isArray(snapshot.candidates) ? snapshot.candidates : [];

    // 1. All candidates vs 8zVC #1
    for (const cand of candidates) {
      const loss = ChessEloMath.clampRawCpLoss(cand.cpLossVsBest);
      gameMetrics.plAllPicksCount += 1;
      gameMetrics.plAllPicksTotalCpLoss += loss;
      this.store.playLearnExtra.allPicksCount += 1;
      this.store.playLearnExtra.allPicksTotalCpLoss += loss;
    }

    // 2. On Attempt #1, record user's BEST of the 3 candidates vs 8zVC #1 (even if rejected!)
    if (attemptNumber === 1 && candidates.length > 0) {
      let bestPick = candidates[0];
      for (let i = 1; i < candidates.length; i++) {
        if (candidates[i].cpLossVsBest < bestPick.cpLossVsBest) bestPick = candidates[i];
      }
      const bestPickStm = bestPick.scoreCpWhite * sign;
      const cpLoss1 = ChessEloMath.clampRawCpLoss(bestPick.cpLossVsBest);
      const winLoss1 = ChessEloMath.winPctLoss(bestStm, bestPickStm);

      gameMetrics.plFirstTryEvaluated += 1;
      gameMetrics.plFirstTryBestTotalCpLoss += cpLoss1;
      gameMetrics.plFirstTryBestTotalWinPctLoss += winLoss1;

      this.store.playLearnExtra.firstTryEvaluated += 1;
      this.store.playLearnExtra.firstTryBestTotalCpLoss += cpLoss1;
      this.store.playLearnExtra.firstTryBestTotalWinPctLoss += winLoss1;

      // Gentle live Solo ELO nudge on every 1st-try evaluation
      const soloSamplePerf = ChessEloMath.movePerfElo(winLoss1, cpLoss1);
      const soloStep = Math.max(-14.0, Math.min(14.0, 0.045 * (soloSamplePerf - this.store.playLearnExtra.soloElo)));
      this.store.playLearnExtra.soloElo = Math.max(
        ChessEloMath.MIN_ELO,
        Math.min(ChessEloMath.MAX_ELO, this.store.playLearnExtra.soloElo + soloStep)
      );
    }

    // 3. If a GOOD candidate was found and played, record played move & live Play & Learn ELO
    if (snapshot.winningIndex >= 0 && snapshot.winningIndex < candidates.length) {
      const winner = candidates[snapshot.winningIndex];
      const winnerStm = winner.scoreCpWhite * sign;
      const playedCpLoss = ChessEloMath.clampRawCpLoss(winner.cpLossVsBest);
      const playedWinLoss = ChessEloMath.winPctLoss(bestStm, winnerStm);
      const exactTop1 = (winner.uciMove === snapshot.bestUci || winner.cpLossVsBest === 0);

      gameMetrics.evaluatedMoves += 1;
      gameMetrics.totalCpLoss += playedCpLoss;
      gameMetrics.totalWinPctLoss += playedWinLoss;
      if (exactTop1) gameMetrics.exactTop1Hits += 1;

      gameMetrics.plCompletedMoves += 1;
      gameMetrics.plTotalAttempts += attemptNumber;
      if (attemptNumber === 1) gameMetrics.plFirstTryHits += 1;

      this.store.playLearn.evaluatedMoves += 1;
      this.store.playLearn.totalCpLoss += playedCpLoss;
      this.store.playLearn.totalWinPctLoss += playedWinLoss;
      if (exactTop1) this.store.playLearn.exactTop1Hits += 1;

      this.store.playLearnExtra.completedMoves += 1;
      this.store.playLearnExtra.totalAttempts += attemptNumber;
      if (attemptNumber === 1) this.store.playLearnExtra.firstTryHits += 1;

      // Gentle live per-move nudge for Play & Learn ELO
      const playedSamplePerf = ChessEloMath.movePerfElo(playedWinLoss, playedCpLoss);
      const plStep = Math.max(-14.0, Math.min(14.0, 0.045 * (playedSamplePerf - this.store.playLearn.elo)));
      this.store.playLearn.elo = Math.max(
        ChessEloMath.MIN_ELO,
        Math.min(ChessEloMath.MAX_ELO, this.store.playLearn.elo + plStep)
      );
    }

    this._persist();
  }

  /** Finalizes a finished game vs 8zVC, updating style ELO, W/D/L, Perf ELO & Free-Play Undo/Hint counts. */
  finalizeGame({ style, outcomeScore, strengthId, gameMetrics }) {
    const oppElo = STRENGTH_ESTIMATED_ELO[strengthId] ?? 2850;
    const avgCp = gameMetrics.evaluatedMoves > 0 ? gameMetrics.totalCpLoss / gameMetrics.evaluatedMoves : 0;
    const avgWl = gameMetrics.evaluatedMoves > 0 ? gameMetrics.totalWinPctLoss / gameMetrics.evaluatedMoves : 0;
    const exactTop1Rate = gameMetrics.evaluatedMoves > 0 ? (100.0 * gameMetrics.exactTop1Hits) / gameMetrics.evaluatedMoves : 0;
    const perfElo = gameMetrics.evaluatedMoves >= 1
      ? ChessEloMath.movePerfElo(avgWl, avgCp)
      : null;

    let oldElo;
    let newElo;
    let soloNewInt = null;
    let soloDeltaInt = null;

    if (style === 'tournament') {
      oldElo = this.store.tournament.elo;
      newElo = ChessEloMath.updatedElo({
        currentElo: oldElo,
        gamesBefore: this.store.tournament.gamesPlayed,
        opponentElo: oppElo,
        outcomeScore,
        perfElo,
        evaluatedMovesInGame: gameMetrics.evaluatedMoves,
      });
      this.store.tournament.elo = newElo;
      this.store.tournament.lastGamePerfElo = perfElo;
      this.store.tournament.gamesPlayed += 1;
      if (outcomeScore > 0.75) this.store.tournament.wins += 1;
      else if (outcomeScore < 0.25) this.store.tournament.losses += 1;
      else this.store.tournament.draws += 1;
    } else if (style === 'playLearn') {
      oldElo = this.store.playLearn.elo;
      newElo = ChessEloMath.updatedElo({
        currentElo: oldElo,
        gamesBefore: this.store.playLearn.gamesPlayed,
        opponentElo: oppElo,
        outcomeScore,
        perfElo,
        evaluatedMovesInGame: gameMetrics.evaluatedMoves,
      });
      this.store.playLearn.elo = newElo;
      this.store.playLearn.lastGamePerfElo = perfElo;
      this.store.playLearn.gamesPlayed += 1;
      if (outcomeScore > 0.75) this.store.playLearn.wins += 1;
      else if (outcomeScore < 0.25) this.store.playLearn.losses += 1;
      else this.store.playLearn.draws += 1;

      const oldSolo = this.store.playLearnExtra.soloElo;
      let soloPerf;
      if (gameMetrics.plFirstTryEvaluated >= 1) {
        const plAvgAttempts = gameMetrics.plCompletedMoves > 0
          ? gameMetrics.plTotalAttempts / gameMetrics.plCompletedMoves
          : 1.0;
        const extraTries = Math.max(0.0, plAvgAttempts - 1.0);
        const firstTryBestAvgCp = gameMetrics.plFirstTryBestTotalCpLoss / gameMetrics.plFirstTryEvaluated;
        const firstTryBestAvgWl = gameMetrics.plFirstTryBestTotalWinPctLoss / gameMetrics.plFirstTryEvaluated;
        const adjustedCp = Math.min(1000.0, firstTryBestAvgCp + extraTries * 45.0);
        const adjustedWl = Math.min(100.0, firstTryBestAvgWl + extraTries * 5.0);
        soloPerf = ChessEloMath.movePerfElo(adjustedWl, adjustedCp);
      } else {
        soloPerf = perfElo;
      }
      const newSolo = ChessEloMath.updatedElo({
        currentElo: oldSolo,
        gamesBefore: Math.max(0, this.store.playLearn.gamesPlayed - 1),
        opponentElo: oppElo,
        outcomeScore,
        perfElo: soloPerf,
        evaluatedMovesInGame: gameMetrics.plFirstTryEvaluated,
      });
      this.store.playLearnExtra.soloElo = newSolo;
      this.store.playLearnExtra.lastGameSoloPerfElo = soloPerf;
      soloNewInt = Math.round(newSolo);
      soloDeltaInt = Math.round(newSolo) - Math.round(oldSolo);
    } else {
      oldElo = this.store.freePlay.elo;
      newElo = ChessEloMath.updatedElo({
        currentElo: oldElo,
        gamesBefore: this.store.freePlay.gamesPlayed,
        opponentElo: oppElo,
        outcomeScore,
        perfElo,
        evaluatedMovesInGame: gameMetrics.evaluatedMoves,
      });
      this.store.freePlay.elo = newElo;
      this.store.freePlay.lastGamePerfElo = perfElo;
      this.store.freePlay.gamesPlayed += 1;
      this.store.freePlay.totalUndosUsed += gameMetrics.undosUsed;
      this.store.freePlay.totalHintsUsed += gameMetrics.hintsUsed;
      if (outcomeScore > 0.75) this.store.freePlay.wins += 1;
      else if (outcomeScore < 0.25) this.store.freePlay.losses += 1;
      else this.store.freePlay.draws += 1;
    }

    this._persist();

    const roundedNew = Math.round(newElo);
    const roundedOld = Math.round(oldElo);
    const firstTryRate = style === 'playLearn' && gameMetrics.plCompletedMoves > 0
      ? (100.0 * gameMetrics.plFirstTryHits) / gameMetrics.plCompletedMoves
      : null;
    const avgAttempts = style === 'playLearn' && gameMetrics.plCompletedMoves > 0
      ? gameMetrics.plTotalAttempts / gameMetrics.plCompletedMoves
      : null;

    return {
      style,
      outcomeScore,
      newElo: roundedNew,
      eloDelta: roundedNew - roundedOld,
      perfElo: perfElo != null ? Math.round(perfElo) : null,
      evaluatedMoves: gameMetrics.evaluatedMoves,
      avgCpLoss: avgCp,
      avgWinPctLoss: avgWl,
      exactTop1Rate,
      soloElo: soloNewInt,
      soloEloDelta: soloDeltaInt,
      firstTryRate,
      avgAttempts,
      undosUsed: gameMetrics.undosUsed,
      hintsUsed: gameMetrics.hintsUsed,
    };
  }
}
