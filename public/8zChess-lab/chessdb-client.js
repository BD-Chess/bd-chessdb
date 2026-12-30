/* 8zChess Web PWA — Same-Origin ChessDB Client (/.netlify/functions/queryall)
 * Queries ChessDB via our same-origin Netlify Function (zero COEP/CORP issues on both
 * mdlxdcc.org and chessbest.org), caches up to 500 FENs in memory, normalizes scores
 * strictly to White's POV (matching 8zVC's scoreCpWhite & mate encoding), and supports
 * Best (#1) or Variety (<= 10 cp) opponent move selection.
 * Pure ES module (browser + Node unit-test safe).
 * SPDX-License-Identifier: MIT
 */

import { createChess, parseUci, moveToUci } from './chess-logic.js';

export const CHESSDB_ENDPOINT = '/.netlify/functions/queryall';
const MAX_CACHE_ENTRIES = 500;
const MATE_RAW_THRESHOLD = 25000;
const MATE_RAW_BASE = 30000;

export function cdbFenKey(fen) {
  return String(fen || '').trim().split(/\s+/).slice(0, 4).join(' ');
}

/**
 * Converts ChessDB side-to-move score into unified White-perspective scoreCpWhite,
 * matching 8zVC / chess-logic.js formatScore() encoding (+/-(90000 - (mateMoves*2 - 1))).
 */
export function cdbScoreToWhiteCp(scoreRaw, sideToMove) {
  const raw = Math.round(Number(scoreRaw) || 0);
  const stmSign = sideToMove === 'b' ? -1 : 1;
  if (Math.abs(raw) >= MATE_RAW_THRESHOLD) {
    const plies = Math.max(1, MATE_RAW_BASE - Math.abs(raw));
    const mateMoves = Math.max(1, Math.ceil(plies / 2));
    const whiteSign = stmSign * (raw > 0 ? 1 : -1);
    const mag = 90000 - (mateMoves * 2 - 1);
    return whiteSign > 0 ? mag : -mag;
  }
  const val = Math.round(stmSign * raw);
  return val === 0 ? 0 : val;
}

/**
 * Parses one or more raw ChessDB queryall pipe-delimited text payloads (e.g. [learn=1, learn=0]).
 * Later texts override earlier ones when both carry a numeric score (matching ChessBest's
 * verified-over-cloud merge contract). Filters out unknown ("??") and unverified-loss noise.
 */
export function parseChessDbPayloads(texts, fen, { createChessFn = null } = {}) {
  const sideToMove = String(fen || '').trim().split(/\s+/)[1] === 'b' ? 'b' : 'w';
  const moveMap = new Map();
  let orderCounter = 0;

  for (const rawText of texts) {
    const text = String(rawText || '').trim();
    if (!text) continue;
    if (/^(unknown|invalid|nobestmove|checkmate|stalemate)/i.test(text)) continue;

    for (const part of text.split('|')) {
      const m = part.match(/move:([a-h][1-8][a-h][1-8][qrbn]?),score:(-?\d+),rank:(\d+)/i);
      if (!m) continue;
      const uci = m[1].toLowerCase();
      const scoreRaw = Number(m[2]);
      const rank = Number(m[3]);
      if (!Number.isFinite(scoreRaw)) continue;
      // Preserve real mate scores (<= -25000), filter unverified low-rank loss noise matching ChessBest
      if (scoreRaw <= -999 && scoreRaw > -MATE_RAW_THRESHOLD && rank < 2) continue;

      const noteMatch = part.match(/note:([^,|]+)/i);
      const winMatch = part.match(/winrate:([0-9.]+)/i);
      const prev = moveMap.get(uci);
      moveMap.set(uci, {
        uci,
        scoreRaw,
        rank,
        note: noteMatch ? noteMatch[1].trim() : (prev?.note || ''),
        winrate: winMatch ? Number(winMatch[1]) : (prev?.winrate ?? null),
        sourceOrder: prev ? prev.sourceOrder : orderCounter++,
      });
    }
  }

  // Build legal move lookup map if Chess library is available
  let legalByUci = null;
  const chessFactory = createChessFn || (typeof globalThis.Chess === 'function' ? createChess : null);
  if (chessFactory && fen) {
    try {
      const g = chessFactory(fen);
      legalByUci = new Map();
      for (const lm of g.moves({ verbose: true })) {
        legalByUci.set(moveToUci(lm).toLowerCase(), lm);
      }
    } catch (_) {
      legalByUci = null;
    }
  }

  const parsedMoves = [];
  for (const item of moveMap.values()) {
    const parsedUci = parseUci(item.uci);
    if (!parsedUci) continue;
    let san = item.uci;
    if (legalByUci) {
      const lm = legalByUci.get(item.uci);
      if (!lm) continue; // Ignore illegal / stale moves
      san = lm.san;
    }
    parsedMoves.push({
      uci: item.uci,
      san,
      from: parsedUci.from,
      to: parsedUci.to,
      promotion: parsedUci.promotion || null,
      scoreRaw: item.scoreRaw,
      scoreCpWhite: cdbScoreToWhiteCp(item.scoreRaw, sideToMove),
      rank: item.rank,
      winrate: item.winrate,
      note: item.note,
      sourceOrder: item.sourceOrder,
    });
  }

  parsedMoves.sort((a, b) => {
    if (b.scoreRaw !== a.scoreRaw) return b.scoreRaw - a.scoreRaw;
    if (b.rank !== a.rank) return b.rank - a.rank;
    return a.sourceOrder - b.sourceOrder;
  });

  const normalized = parsedMoves.map((m, idx) => ({
    uci: m.uci,
    san: m.san,
    from: m.from,
    to: m.to,
    promotion: m.promotion,
    scoreCpWhite: m.scoreCpWhite,
    scoreRaw: m.scoreRaw,
    rank: idx + 1,
    cdbRank: m.rank,
    winrate: m.winrate,
    note: m.note,
  }));

  return normalized;
}

/**
 * Selects an opponent move from sorted ChessDB moves according to policy:
 *  - 'best' (default): always returns #1 move
 *  - 'variety': randomly selects among legal CDB moves within <= 10 cp of #1
 */
export function pickChessDbMove(moves, policy = 'best', rng = Math.random) {
  if (!Array.isArray(moves) || !moves.length) return null;
  if (policy !== 'variety' || moves.length === 1) return moves[0];

  const bestRaw = moves[0].scoreRaw;
  const isMateBest = Math.abs(bestRaw) >= MATE_RAW_THRESHOLD;
  const pool = moves.filter((m) => {
    if (isMateBest) return m.scoreRaw === bestRaw;
    return bestRaw - m.scoreRaw <= 10;
  });
  if (!pool.length) return moves[0];
  const r = Math.max(0, Math.min(0.999999, Number(rng()) || 0));
  return pool[Math.floor(r * pool.length)];
}

export class ChessDbClient {
  constructor({
    endpoint = CHESSDB_ENDPOINT,
    maxCache = MAX_CACHE_ENTRIES,
    timeoutMs = 7000,
    fetchImpl = null,
    createChessFn = null,
  } = {}) {
    this.endpoint = endpoint;
    this.maxCache = Math.max(16, Number(maxCache) || MAX_CACHE_ENTRIES);
    this.timeoutMs = Math.max(1000, Number(timeoutMs) || 7000);
    this._fetch = fetchImpl;
    this._createChessFn = createChessFn;
    this._cache = new Map();
    this._inflight = new Map();
  }

  getCached(fen) {
    const key = cdbFenKey(fen);
    if (!this._cache.has(key)) return null;
    const hit = this._cache.get(key);
    // Refresh LRU position
    this._cache.delete(key);
    this._cache.set(key, hit);
    return { ...hit, cached: true };
  }

  clearCache() {
    this._cache.clear();
  }

  _putCache(key, entry) {
    if (this._cache.has(key)) this._cache.delete(key);
    this._cache.set(key, entry);
    while (this._cache.size > this.maxCache) {
      const oldest = this._cache.keys().next().value;
      if (oldest === undefined) break;
      this._cache.delete(oldest);
    }
  }

  async _fetchOne(fen, learn, signal) {
    const f = this._fetch || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    if (!f) throw new Error('fetch unavailable');
    const url = `${this.endpoint}?board=${encodeURIComponent(fen)}&learn=${learn}&showall=1`;
    const ctrl = new AbortController();
    const onExternalAbort = () => ctrl.abort();
    if (signal) {
      if (signal.aborted) ctrl.abort();
      else signal.addEventListener('abort', onExternalAbort, { once: true });
    }
    const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);
    try {
      const res = await f(url, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        signal: ctrl.signal,
      });
      if (res.status === 404) {
        return { ok: true, notFound: true, text: '' };
      }
      if (!res.ok) {
        return { ok: false, notFound: false, status: res.status, text: '' };
      }
      const text = await res.text();
      return { ok: true, notFound: false, text };
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onExternalAbort);
    }
  }

  /**
   * Queries ChessDB for `fen`. Returns:
   * { status: 'ok' | 'out_of_book' | 'error', fen, fenKey, moves, top5, cached }
   */
  async queryPosition(fen, { signal = null } = {}) {
    const cleanFen = String(fen || '').trim();
    const key = cdbFenKey(cleanFen);
    if (!key) {
      return { status: 'out_of_book', fen: cleanFen, fenKey: key, moves: [], top5: [], cached: false };
    }

    const cached = this.getCached(cleanFen);
    if (cached) return cached;

    if (this._inflight.has(key)) {
      const shared = await this._inflight.get(key);
      if (signal?.aborted) {
        const err = new Error('ChessDB query aborted');
        err.name = 'AbortError';
        throw err;
      }
      return shared;
    }

    const job = (async () => {
      try {
        // Query learn=1 (full Top-5 candidate coverage on openings/startpos) and learn=0 (verified scores) in parallel
        const [rCloud, rVerified] = await Promise.allSettled([
          this._fetchOne(cleanFen, 1, null),
          this._fetchOne(cleanFen, 0, null),
        ]);

        const cloudOk = rCloud.status === 'fulfilled' && rCloud.value.ok;
        const verifiedOk = rVerified.status === 'fulfilled' && rVerified.value.ok;
        if (!cloudOk && !verifiedOk) {
          return {
            status: 'error',
            fen: cleanFen,
            fenKey: key,
            moves: [],
            top5: [],
            cached: false,
          };
        }

        const texts = [
          cloudOk ? rCloud.value.text : '',
          verifiedOk ? rVerified.value.text : '',
        ];
        const moves = parseChessDbPayloads(texts, cleanFen, {
          createChessFn: this._createChessFn,
        });

        const result = {
          status: moves.length > 0 ? 'ok' : 'out_of_book',
          fen: cleanFen,
          fenKey: key,
          moves,
          top5: moves.slice(0, 5),
          cached: false,
        };
        this._putCache(key, result);
        return result;
      } catch (_) {
        return {
          status: 'error',
          fen: cleanFen,
          fenKey: key,
          moves: [],
          top5: [],
          cached: false,
        };
      } finally {
        this._inflight.delete(key);
      }
    })();

    this._inflight.set(key, job);
    const out = await job;
    if (signal?.aborted) {
      const err = new Error('ChessDB query aborted');
      err.name = 'AbortError';
      throw err;
    }
    return out;
  }
}
