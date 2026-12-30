/* 8zChess Web PWA — Persistent Monotonic Deep Evaluation Cache & Play & Learn Merger (v1.4)
 * Keyed by the first 4 FEN fields (board side castling ep), bounded to LRU 64 positions.
 * Invariant: A shallower search NEVER overwrites a deeper cached evaluation for any move or bestMove.
 * SPDX-License-Identifier: MIT
 */

export const MAX_DEEP_CACHE_POSITIONS = 64;
export const DEFAULT_GOOD_CP_THRESHOLD = 60;
export const DEEP_REF_MIN_DEPTH = 12;

export function fenCacheKey(fen) {
  return String(fen || '').trim().split(/\s+/).slice(0, 4).join(' ');
}

export function isDeeperOrEqual(cand, prev) {
  if (!cand || typeof cand.scoreCpWhite !== 'number' || !Number.isFinite(cand.scoreCpWhite)) {
    return false;
  }
  if (!prev) return true;
  const cd = Math.max(0, Number(cand.depth) || 0);
  const pd = Math.max(0, Number(prev.depth) || 0);
  if (cd > pd) return true;
  if (cd < pd) return false;
  const cn = Math.max(0, Number(cand.nodes) || 0);
  const pn = Math.max(0, Number(prev.nodes) || 0);
  return cn >= pn;
}

function normalizeMoveRecord(rec) {
  if (!rec) return null;
  const uci = String(rec.uci || rec.uciMove || '').trim().toLowerCase();
  if (uci.length < 4) return null;
  const scoreCpWhite = Math.round(Number(rec.scoreCpWhite) || 0);
  const depth = Math.max(1, Math.floor(Number(rec.depth) || 1));
  const nodes = Math.max(0, Math.floor(Number(rec.nodes) || 0));
  const san = rec.san || rec.sanMove || uci;
  const pvUci = Array.isArray(rec.pvUci) && rec.pvUci.length ? rec.pvUci.slice() : [uci];
  return { uci, san, scoreCpWhite, depth, nodes, pvUci };
}

export class DeepEvalCache {
  constructor(maxEntries = MAX_DEEP_CACHE_POSITIONS) {
    this.maxEntries = Math.max(8, maxEntries);
    this._map = new Map();
  }

  size() {
    return this._map.size;
  }

  clear() {
    this._map.clear();
  }

  _touch(key) {
    let entry = this._map.get(key);
    if (entry) {
      // Refresh LRU recency
      this._map.delete(key);
      this._map.set(key, entry);
      return entry;
    }
    entry = { fenKey: key, moves: new Map(), bestMove: null };
    this._map.set(key, entry);
    while (this._map.size > this.maxEntries) {
      const oldestKey = this._map.keys().next().value;
      this._map.delete(oldestKey);
    }
    return entry;
  }

  getEntry(fen) {
    const key = fenCacheKey(fen);
    if (!key) return null;
    const entry = this._map.get(key);
    if (!entry) return null;
    this._map.delete(key);
    this._map.set(key, entry);
    return entry;
  }

  /**
   * Monotonically records a single evaluated move into the cache.
   * Only overwrites if newDepth > oldDepth or (newDepth === oldDepth && newNodes >= oldNodes).
   */
  recordMove(fen, rawRec, { isGlobalBest = false } = {}) {
    const key = fenCacheKey(fen);
    const rec = normalizeMoveRecord(rawRec);
    if (!key || !rec) return false;
    const entry = this._touch(key);

    let updated = false;
    const prevMove = entry.moves.get(rec.uci);
    if (isDeeperOrEqual(rec, prevMove)) {
      entry.moves.set(rec.uci, rec);
      updated = true;
    }

    if (isGlobalBest && isDeeperOrEqual(rec, entry.bestMove)) {
      entry.bestMove = rec;
      updated = true;
    }
    return updated;
  }

  /**
   * Monotonically records a MultiPV / Hint / Analysis snapshot for `fen`.
   * When `isGlobalSearch` is true, updates `bestMove` from the highest-scoring line at snapshot depth.
   */
  recordSnapshot(fen, snapshot, { isGlobalSearch = true } = {}) {
    const key = fenCacheKey(fen);
    if (!key || !snapshot || !Array.isArray(snapshot.lines) || !snapshot.lines.length) return false;
    const side = key.split(' ')[1] === 'b' ? 'b' : 'w';
    const sign = side === 'b' ? -1 : 1;

    let anyUpdated = false;
    let bestInSnap = null;

    for (const line of snapshot.lines) {
      const rec = normalizeMoveRecord({
        uci: line.uciMove || line.uci,
        san: line.sanMove || line.san,
        scoreCpWhite: line.scoreCpWhite,
        depth: line.depth || snapshot.depth || 1,
        nodes: line.nodes ?? snapshot.nodes ?? 0,
        pvUci: line.pvUci,
      });
      if (!rec) continue;
      if (this.recordMove(fen, rec, { isGlobalBest: false })) {
        anyUpdated = true;
      }
      if (!bestInSnap) {
        bestInSnap = rec;
      } else {
        const curStm = rec.scoreCpWhite * sign;
        const bestStm = bestInSnap.scoreCpWhite * sign;
        if (rec.depth > bestInSnap.depth || (rec.depth === bestInSnap.depth && curStm > bestStm)) {
          bestInSnap = rec;
        }
      }
    }

    if (isGlobalSearch && bestInSnap) {
      const entry = this._touch(key);
      if (isDeeperOrEqual(bestInSnap, entry.bestMove)) {
        entry.bestMove = bestInSnap;
        anyUpdated = true;
      }
    }

    return anyUpdated;
  }

  /**
   * Syncs any active Analysis snapshot first, then splits `candidateUcis` into deeply-cached
   * vs missing/shallow moves and decides between Case A (0 ms instant reuse) and Case B (targeted fill).
   */
  planPlayLearnEvaluation(fen, candidateUcis, { activeSnapshot = null } = {}) {
    if (activeSnapshot) {
      this.recordSnapshot(fen, activeSnapshot, { isGlobalSearch: true });
    }
    const entry = this.getEntry(fen);
    const cachedRefDepth = entry?.bestMove?.depth || 0;
    const minAcceptableDepth = Math.max(DEEP_REF_MIN_DEPTH, cachedRefDepth - 2);

    const activeLineUcis = new Set();
    const activeDepth = activeSnapshot?.depth || 0;
    if (activeSnapshot && Array.isArray(activeSnapshot.lines) && activeDepth >= 10) {
      for (const l of activeSnapshot.lines) {
        const u = String(l.uciMove || l.uci || '').toLowerCase();
        const ld = l.depth || activeDepth;
        if (u && ld >= Math.max(10, activeDepth - 2)) activeLineUcis.add(u);
      }
    }

    const deepCachedUcis = [];
    const missingOrShallowUcis = [];

    for (const rawUci of candidateUcis) {
      const uci = String(rawUci || '').toLowerCase();
      const cachedMove = entry?.moves.get(uci);
      const isDeepEnough = Boolean(
        cachedMove && (cachedMove.depth >= minAcceptableDepth || activeLineUcis.has(uci))
      );
      if (isDeepEnough) deepCachedUcis.push(uci);
      else missingOrShallowUcis.push(uci);
    }

    const needGlobalBest = !entry?.bestMove || cachedRefDepth < DEEP_REF_MIN_DEPTH;
    const isCaseA = !needGlobalBest && missingOrShallowUcis.length === 0;

    // Fair depth/time budget for Case B missing candidates when comparing against deep cached analysis
    const hasDeepContext = cachedRefDepth >= 14;
    const candidateMovetimeMs = hasDeepContext ? 2500 : 320;
    const bestMovetimeMs = hasDeepContext ? 2500 : 480;

    return {
      fenKey: fenCacheKey(fen),
      cachedRefDepth,
      minAcceptableDepth,
      deepCachedUcis,
      missingOrShallowUcis,
      needGlobalBest,
      isCaseA,
      candidateMovetimeMs,
      bestMovetimeMs,
    };
  }

  /**
   * Merges any newly searched `freshBest` / `freshCandidates` strictly monotonically into the cache,
   * then builds the unified `CandidatesEvalSnapshot` ALWAYS using the deepest known eval per move!
   */
  buildMergedPlayLearnSnapshot({
    fen,
    candidateUcis,
    freshBest = null,
    freshCandidates = [],
    uciToSanFn = null,
    goodCpThreshold = DEFAULT_GOOD_CP_THRESHOLD,
  }) {
    const key = fenCacheKey(fen);
    const side = key.split(' ')[1] === 'b' ? 'b' : 'w';
    const sign = side === 'b' ? -1 : 1;

    if (freshBest) {
      this.recordMove(fen, freshBest, { isGlobalBest: true });
    }
    if (Array.isArray(freshCandidates)) {
      for (const fc of freshCandidates) {
        this.recordMove(fen, fc, { isGlobalBest: false });
      }
    }

    const entry = this.getEntry(fen);
    const resolvedSan = (uci, existingSan) => {
      if (existingSan && existingSan !== uci) return existingSan;
      return typeof uciToSanFn === 'function' ? uciToSanFn(fen, uci) : uci;
    };

    // Gather deepest known record for each selected user candidate
    const candRecords = candidateUcis.map((rawUci) => {
      const uci = String(rawUci || '').toLowerCase();
      const cached = entry?.moves.get(uci);
      if (cached) {
        return {
          ...cached,
          san: resolvedSan(uci, cached.san),
        };
      }
      return {
        uci,
        san: resolvedSan(uci, null),
        scoreCpWhite: 0,
        depth: 1,
        nodes: 0,
        pvUci: [uci],
      };
    });

    // Global reference best = max(entry.bestMove, all candidate records) from side-to-move perspective
    let bestRec = entry?.bestMove
      ? { ...entry.bestMove, san: resolvedSan(entry.bestMove.uci, entry.bestMove.san) }
      : null;

    for (const cr of candRecords) {
      if (!bestRec) {
        bestRec = cr;
      } else {
        const crStm = cr.scoreCpWhite * sign;
        const bestStm = bestRec.scoreCpWhite * sign;
        // Promote candidate as overall best if it scores strictly higher at comparable-or-deeper depth,
        // or equals bestMove uci with deeper info
        if (cr.uci === bestRec.uci && cr.depth >= bestRec.depth) {
          bestRec = cr;
        } else if (crStm > bestStm && cr.depth >= Math.max(1, bestRec.depth - 2)) {
          bestRec = cr;
        }
      }
    }

    const bestUci = bestRec?.uci || candRecords[0]?.uci || '';
    const bestSan = resolvedSan(bestUci, bestRec?.san);
    const bestScoreCpWhite = bestRec ? bestRec.scoreCpWhite : 0;
    const bestStm = bestScoreCpWhite * sign;
    const bestDepth = bestRec ? bestRec.depth : 1;

    const candidates = [];
    let winningIndex = -1;
    let winningStm = -Infinity;
    let winningDepth = -1;

    for (let i = 0; i < candRecords.length; i++) {
      const rec = candRecords[i];
      const candStm = rec.scoreCpWhite * sign;
      const cpLoss = rec.uci === bestUci ? 0 : Math.max(0, bestStm - candStm);
      let isGood;
      if (rec.uci === bestUci) {
        isGood = true;
      } else if (bestStm >= 85000) {
        isGood = candStm >= 85000 || candStm >= 500;
      } else {
        isGood = cpLoss <= goodCpThreshold;
      }

      candidates.push({
        uciMove: rec.uci,
        sanMove: rec.san,
        scoreCpWhite: rec.scoreCpWhite,
        cpLossVsBest: cpLoss,
        isGood,
        depth: rec.depth,
      });

      if (
        isGood &&
        (winningIndex < 0 ||
          candStm > winningStm ||
          (candStm === winningStm && rec.depth > winningDepth))
      ) {
        winningIndex = i;
        winningStm = candStm;
        winningDepth = rec.depth;
      }
    }

    return {
      bestUci,
      bestSan,
      bestScoreCpWhite,
      bestDepth,
      winningIndex,
      candidates,
    };
  }

  /** Read-only summary snapshot for diagnostics / QA. */
  inspect(fen) {
    const entry = this.getEntry(fen);
    if (!entry) return null;
    const movesObj = {};
    for (const [uci, rec] of entry.moves.entries()) {
      movesObj[uci] = { ...rec };
    }
    return {
      fenKey: entry.fenKey,
      bestMove: entry.bestMove ? { ...entry.bestMove } : null,
      moves: movesObj,
    };
  }
}

/**
 * Pure Unlimited-Time (∞) Manual-Commit Gate (v1.4.1):
 * In Unlimited time (initialSec <= 0), 8zVC NEVER auto-commits a move on engine turn OR
 * in Play & Learn — it ALWAYS waits for an explicit "Play Now / Odigraj" confirmation.
 */
export function isUnlimitedManualTimeControl(timeControl) {
  return !timeControl || Number(timeControl.initialSec) <= 0;
}

export function resolveEngineTurnDisposition({ timeControl, searchFinishedResult }) {
  if (isUnlimitedManualTimeControl(timeControl)) {
    return {
      autoCommit: false,
      pendingEngineMove: searchFinishedResult,
    };
  }
  return {
    autoCommit: true,
    pendingEngineMove: null,
  };
}

export function resolvePlayLearnSubmissionMode({ timeControl }) {
  return isUnlimitedManualTimeControl(timeControl) ? 'manual-unlimited' : 'auto-timed';
}
