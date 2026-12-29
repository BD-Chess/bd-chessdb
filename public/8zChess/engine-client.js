/* 8zChess Web PWA — High-Level 8zVC (C110_CV) Engine Controller
 * Reuses shared /chess/engines/8zchess/v1.0-8zvc-c110/ (with automatic fallback to
 * /engines/8zchess/v1.0-8zvc-c110/ on chessbest.org). Hash 64 MB, DCC-TM C110_CV.
 * Supports single-move play, MultiPV-5 live analysis, fast Hint, and 3-candidate Play & Learn.
 * SPDX-License-Identifier: MIT
 */

import {
  START_FEN,
  uciInfoToScoreWhite,
  smartQualityMask,
  formatPvAsSan,
  uciToSan,
  parseUci,
  squareIndex,
} from './chess-logic.js';

export const ENGINE_CACHE_NAME = '8zchess-nnue-v1.0-8zvc-c110';
const ENGINE_BASES = [
  '/chess/engines/8zchess/v1.0-8zvc-c110/',
  '/engines/8zchess/v1.0-8zvc-c110/',
];

const ASSET_NAMES = [
  'eightzchess_bg.wasm',
  'viridithas.nnue.zst.part0',
  'viridithas.nnue.zst.part1',
  'viridithas.nnue.zst.part2',
];

export const STRENGTH_CONFIG = {
  casual: { id: 'casual', depth: 2, movetimeMs: 250, hashMB: 64 },
  club: { id: 'club', depth: 6, movetimeMs: 500, hashMB: 64 },
  strong: { id: 'strong', depth: 0, movetimeMs: 1800, hashMB: 64 },
  max: { id: 'max', depth: 0, movetimeMs: 5000, hashMB: 64 },
};

let resolvedBase = null;
let resolvedEngineCtor = null;

async function resolveEngineRuntime() {
  if (resolvedBase && resolvedEngineCtor) {
    return { assetBaseUrl: resolvedBase, EightZChessEngine: resolvedEngineCtor };
  }
  let lastErr = null;
  for (const base of ENGINE_BASES) {
    try {
      const mod = await import(`${base}eightzchess-engine.js`);
      if (typeof mod?.EightZChessEngine === 'function') {
        resolvedBase = base;
        resolvedEngineCtor = mod.EightZChessEngine;
        return { assetBaseUrl: resolvedBase, EightZChessEngine: resolvedEngineCtor };
      }
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Could not load shared 8zVC engine module');
}

export async function checkNnueCached() {
  if (typeof caches === 'undefined') return false;
  try {
    const cache = await caches.open(ENGINE_CACHE_NAME);
    const origin = window.location.origin;
    for (const base of ENGINE_BASES) {
      const checks = await Promise.all(
        ASSET_NAMES.map((name) => cache.match(`${origin}${base}${name}`))
      );
      if (checks.every((r) => Boolean(r && r.ok))) return true;
    }
    return false;
  } catch (_) {
    return false;
  }
}

export async function clearNnueCache() {
  if (typeof caches === 'undefined') return;
  try {
    await caches.delete(ENGINE_CACHE_NAME);
  } catch (_) {}
}

export class Z8ChessEngineController {
  constructor(callbacks = {}) {
    this.onStatus = callbacks.onStatus || (() => {});
    this.onProgress = callbacks.onProgress || (() => {});
    this.workerUrl = new URL('./engine-worker.js', import.meta.url).href;
    this.engine = null;
    this.ready = false;
    this.cached = false;
    this.initPromise = null;
    this._searching = false;
    this.opSeq = 0;
  }

  async _ensureInstance() {
    if (!this.engine) {
      const { assetBaseUrl, EightZChessEngine } = await resolveEngineRuntime();
      this.engine = new EightZChessEngine({
        assetBaseUrl,
        workerUrl: this.workerUrl,
        hashMB: 64,
      });
      this.engine.onDownloadProgress((p) => {
        this.onProgress({
          loaded: p.loaded || 0,
          total: p.total || 55411218,
          cached: this.cached,
        });
      });
    }
    return this.engine;
  }

  async init() {
    if (this.ready && this.engine) return true;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      this.cached = await checkNnueCached();
      this.onStatus({ state: this.cached ? 'loading-cache' : 'downloading', cached: this.cached });
      const eng = await this._ensureInstance();
      await eng.init();
      this.ready = true;
      this.cached = await checkNnueCached();
      this.onStatus({ state: 'ready', cached: this.cached });
      return true;
    })().catch((err) => {
      this.initPromise = null;
      this.ready = false;
      this.onStatus({ state: 'error', error: err?.message || String(err), cached: this.cached });
      throw err;
    });

    return this.initPromise;
  }

  async stop() {
    this.opSeq++;
    if (!this.engine || !this._searching) return;
    this._searching = false;
    try {
      await this.engine.stop();
      this.ready = true;
    } catch (_) {
      this.ready = false;
      this.initPromise = null;
    }
  }

  async newGame() {
    this.opSeq++;
    if (!this.engine || !this.ready) return;
    try {
      await this.engine.newGame();
    } catch (_) {}
  }

  async _syncPosition(fen, historyUci, customStart) {
    const eng = await this._ensureInstance();
    if (!customStart && Array.isArray(historyUci) && historyUci.length > 0 && historyUci.length <= 160) {
      await eng.setPosition(START_FEN);
      for (const uci of historyUci) {
        await eng.makeMove(uci);
      }
    } else {
      await eng.setPosition(fen);
    }
  }

  _buildSnapshot(fen, lineMap, depth, nodes, nps, elapsedMs) {
    const sideToMove = fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const rawLines = [...lineMap.values()].sort((a, b) => a.multiPv - b.multiPv);
    if (!rawLines.length) return null;

    const scoresWhite = rawLines.map((info) => uciInfoToScoreWhite(info, sideToMove));
    const mask = smartQualityMask(scoresWhite, sideToMove);

    const lines = [];
    for (let i = 0; i < rawLines.length; i++) {
      const info = rawLines[i];
      const pv = Array.isArray(info.pv) ? info.pv : [];
      const uci = pv[0] || '';
      const parsed = parseUci(uci);
      if (!parsed) continue;
      lines.push({
        rank: info.multiPv || (i + 1),
        uciMove: uci,
        from: parsed.from,
        to: parsed.to,
        fromSq: squareIndex(parsed.from),
        toSq: squareIndex(parsed.to),
        promotion: parsed.promotion || null,
        scoreCpWhite: scoresWhite[i],
        depth: info.depth || depth || 1,
        pvUci: pv,
        sanMove: uciToSan(fen, uci),
        sanPv: formatPvAsSan(fen, pv, 8),
        isQualityGood: mask[i] ?? (i === 0),
      });
    }
    if (!lines.length) return null;
    return {
      depth: depth || lines[0].depth || 1,
      nodes: nodes || 0,
      nps: nps || (elapsedMs > 5 ? Math.round((nodes * 1000) / elapsedMs) : 0),
      elapsedMs,
      lines,
    };
  }

  async search({
    fen,
    historyUci = [],
    customStart = false,
    multiPv = 1,
    movetime = 1500,
    depth = 0,
    infinite = false,
    searchMoves = [],
    onSnapshot = null,
  }) {
    const mySeq = ++this.opSeq;
    await this.init();
    if (mySeq !== this.opSeq) return { aborted: true };

    const eng = await this._ensureInstance();
    if (this._searching) {
      this._searching = false;
      await eng.stop();
    }
    if (mySeq !== this.opSeq) return { aborted: true };

    await this._syncPosition(fen, historyUci, customStart);
    if (mySeq !== this.opSeq) return { aborted: true };

    const t0 = performance.now();
    const lineMap = new Map();
    let bestDepth = 0;
    let bestNodes = 0;
    let bestNps = 0;

    const offInfo = eng.onInfo((info) => {
      if (mySeq !== this.opSeq) return;
      if (!info || !info.pv || !info.pv.length) return;
      const pvRank = info.multiPv || 1;
      if (pvRank > multiPv) return;
      if (info.depth > bestDepth && pvRank === 1) {
        bestDepth = info.depth;
      }
      bestNodes = Math.max(bestNodes, info.nodes || 0);
      if (info.nps) bestNps = info.nps;
      lineMap.set(pvRank, info);
      if (onSnapshot) {
        const snap = this._buildSnapshot(
          fen,
          lineMap,
          Math.max(bestDepth, info.depth || 0),
          bestNodes,
          bestNps,
          performance.now() - t0
        );
        if (snap) onSnapshot(snap);
      }
    });

    try {
      const searchOpts = { multiPv, searchMoves };
      if (infinite) searchOpts.infinite = true;
      else if (depth > 0) searchOpts.depth = depth;
      else searchOpts.movetime = Math.max(50, movetime);

      this._searching = true;
      const res = await eng.analyze(searchOpts);
      this._searching = false;
      if (mySeq !== this.opSeq) return { aborted: true };

      const elapsedMs = performance.now() - t0;
      const finalDepth = Math.max(bestDepth, res.depth || 0);
      const finalNodes = Math.max(bestNodes, res.nodes || 0);

      if (Array.isArray(res.lines) && res.lines.length) {
        for (const l of res.lines) {
          if (l.pv && l.pv.length && (l.multiPv || 1) <= multiPv) {
            lineMap.set(l.multiPv || 1, l);
          }
        }
      }

      let snap = this._buildSnapshot(fen, lineMap, finalDepth, finalNodes, bestNps, elapsedMs);
      if (!snap && res.bestMove) {
        const sideToMove = fen.split(' ')[1] === 'b' ? 'b' : 'w';
        const scoreW = uciInfoToScoreWhite({ scoreCp: res.scoreCp, mate: res.mate }, sideToMove);
        const parsed = parseUci(res.bestMove);
        if (parsed) {
          const san = uciToSan(fen, res.bestMove);
          snap = {
            depth: finalDepth || 1,
            nodes: finalNodes,
            nps: bestNps || (elapsedMs > 5 ? Math.round((finalNodes * 1000) / elapsedMs) : 0),
            elapsedMs,
            lines: [{
              rank: 1,
              uciMove: res.bestMove,
              from: parsed.from,
              to: parsed.to,
              fromSq: squareIndex(parsed.from),
              toSq: squareIndex(parsed.to),
              promotion: parsed.promotion || null,
              scoreCpWhite: scoreW,
              depth: finalDepth || 1,
              pvUci: [res.bestMove],
              sanMove: san,
              sanPv: san,
              isQualityGood: true,
            }],
          };
        }
      }

      return {
        aborted: false,
        bestMove: res.bestMove || snap?.lines?.[0]?.uciMove || null,
        snapshot: snap,
      };
    } catch (err) {
      if (err?.name === 'AbortError' || err?.code === 'ABORTED' || mySeq !== this.opSeq) {
        return { aborted: true };
      }
      throw err;
    } finally {
      if (mySeq === this.opSeq) this._searching = false;
      offInfo();
    }
  }

  async evaluateCandidates({
    fen,
    historyUci = [],
    customStart = false,
    candidateUcis = [],
    onStep = null,
  }) {
    const mySeq = ++this.opSeq;
    await this.init();
    if (mySeq !== this.opSeq) return null;

    const eng = await this._ensureInstance();
    if (this._searching) {
      this._searching = false;
      await eng.stop();
    }
    if (mySeq !== this.opSeq) return null;

    await this._syncPosition(fen, historyUci, customStart);
    if (mySeq !== this.opSeq) return null;

    const sideToMove = fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const sideSign = sideToMove === 'b' ? -1 : 1;

    try {
      if (onStep) onStep(0, candidateUcis.length);
      this._searching = true;
      const bestRes = await eng.analyze({ multiPv: 1, movetime: 450 });
      this._searching = false;
      if (mySeq !== this.opSeq) return null;

      const bestUci = bestRes.bestMove || bestRes.lines?.[0]?.pv?.[0] || candidateUcis[0];
      const bestScoreW = uciInfoToScoreWhite(
        bestRes.lines?.[0] || { scoreCp: bestRes.scoreCp, mate: bestRes.mate },
        sideToMove
      );
      const bestStm = bestScoreW * sideSign;
      const bestDepth = bestRes.depth || 1;
      const bestSan = uciToSan(fen, bestUci);

      const candidates = [];
      let winningIndex = -1;
      let winningStm = -Infinity;

      for (let i = 0; i < candidateUcis.length; i++) {
        const uci = candidateUcis[i];
        if (mySeq !== this.opSeq) return null;
        if (onStep) onStep(i + 1, candidateUcis.length);

        let scoreW;
        let depth;
        if (uci === bestUci) {
          scoreW = bestScoreW;
          depth = bestDepth;
        } else {
          this._searching = true;
          const res = await eng.analyze({ multiPv: 1, movetime: 260, searchMoves: [uci] });
          this._searching = false;
          if (mySeq !== this.opSeq) return null;
          scoreW = uciInfoToScoreWhite(
            res.lines?.[0] || { scoreCp: res.scoreCp, mate: res.mate },
            sideToMove
          );
          depth = res.depth || 1;
        }

        const candStm = scoreW * sideSign;
        const cpLoss = uci === bestUci ? 0 : Math.max(0, bestStm - candStm);
        let isGood;
        if (uci === bestUci) {
          isGood = true;
        } else if (bestStm >= 85000) {
          isGood = candStm >= 85000 || candStm >= 500;
        } else {
          isGood = cpLoss <= 60;
        }

        const idx = candidates.length;
        candidates.push({
          uciMove: uci,
          sanMove: uciToSan(fen, uci),
          scoreCpWhite: scoreW,
          cpLossVsBest: cpLoss,
          isGood,
          depth,
        });

        if (isGood && (winningIndex < 0 || candStm > winningStm)) {
          winningIndex = idx;
          winningStm = candStm;
        }
      }

      return {
        bestUci,
        bestSan,
        bestScoreCpWhite: bestScoreW,
        bestDepth,
        winningIndex,
        candidates,
      };
    } finally {
      if (mySeq === this.opSeq) this._searching = false;
    }
  }

  /**
   * Targeted Play & Learn evaluator (v1.4): evaluates ONLY missing/shallow candidates
   * (and optionally the global best move when no deep cached reference exists).
   * Returns { aborted, freshBest, freshCandidates } for monotonic merge into DeepEvalCache.
   */
  async evaluateMissingCandidates({
    fen,
    historyUci = [],
    customStart = false,
    needGlobalBest = true,
    missingUcis = [],
    bestMovetimeMs = 480,
    candidateMovetimeMs = 320,
    onStep = null,
  }) {
    const mySeq = ++this.opSeq;
    await this.init();
    if (mySeq !== this.opSeq) return { aborted: true };

    const eng = await this._ensureInstance();
    if (this._searching) {
      this._searching = false;
      await eng.stop();
    }
    if (mySeq !== this.opSeq) return { aborted: true };

    await this._syncPosition(fen, historyUci, customStart);
    if (mySeq !== this.opSeq) return { aborted: true };

    const sideToMove = fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const totalSteps = (needGlobalBest ? 1 : 0) + missingUcis.length;
    let step = 0;
    let freshBest = null;
    const freshCandidates = [];

    try {
      if (needGlobalBest) {
        if (onStep) onStep(step, totalSteps);
        this._searching = true;
        const bestRes = await eng.analyze({ multiPv: 1, movetime: Math.max(150, bestMovetimeMs) });
        this._searching = false;
        if (mySeq !== this.opSeq) return { aborted: true };

        const bestLine = bestRes.lines?.[0] || { scoreCp: bestRes.scoreCp, mate: bestRes.mate };
        const bestUci = bestRes.bestMove || bestLine?.pv?.[0] || missingUcis[0] || '';
        if (bestUci) {
          freshBest = {
            uci: bestUci,
            san: uciToSan(fen, bestUci),
            scoreCpWhite: uciInfoToScoreWhite(bestLine, sideToMove),
            depth: bestRes.depth || bestLine?.depth || 1,
            nodes: bestRes.nodes || bestLine?.nodes || 0,
            pvUci: Array.isArray(bestLine?.pv) && bestLine.pv.length ? bestLine.pv : [bestUci],
          };
        }
        step += 1;
      }

      for (let i = 0; i < missingUcis.length; i++) {
        const uci = missingUcis[i];
        if (mySeq !== this.opSeq) return { aborted: true };
        if (onStep) onStep(step, totalSteps);

        if (freshBest && freshBest.uci === uci) {
          freshCandidates.push({ ...freshBest });
          step += 1;
          continue;
        }

        this._searching = true;
        const res = await eng.analyze({
          multiPv: 1,
          movetime: Math.max(150, candidateMovetimeMs),
          searchMoves: [uci],
        });
        this._searching = false;
        if (mySeq !== this.opSeq) return { aborted: true };

        const line = res.lines?.[0] || { scoreCp: res.scoreCp, mate: res.mate };
        freshCandidates.push({
          uci,
          san: uciToSan(fen, uci),
          scoreCpWhite: uciInfoToScoreWhite(line, sideToMove),
          depth: res.depth || line?.depth || 1,
          nodes: res.nodes || line?.nodes || 0,
          pvUci: Array.isArray(line?.pv) && line.pv.length ? line.pv : [uci],
        });
        step += 1;
      }

      if (onStep) onStep(totalSteps, totalSteps);
      return { aborted: false, freshBest, freshCandidates };
    } catch (err) {
      if (err?.name === 'AbortError' || err?.code === 'ABORTED' || mySeq !== this.opSeq) {
        return { aborted: true };
      }
      throw err;
    } finally {
      if (mySeq === this.opSeq) this._searching = false;
    }
  }
}
