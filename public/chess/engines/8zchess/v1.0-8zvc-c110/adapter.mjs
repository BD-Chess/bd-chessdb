/* ChessBest 8zChess (8zVC C110_CV) adapter. SPDX-License-Identifier: MIT.
 * MIT Viridithas v20.0.0 foundation + BD x AI Lab 0-Float Q10 DCC-TM (C110_CV)
 * + CC0-1.0 viridithas.nnue.zst network. Zero GPL/AGPL contamination.
 * The worker is loaded only by prepare/analyze, after the visitor requests analysis.
 */
import { EightZChessEngine } from './eightzchess-engine.js';

export const ENGINE = Object.freeze({
  id: '8zchess-1.0-8zvc-c110-wasm-simd-single',
  name: '8zChess (8zVC)',
  version: '1.0-8zvc-c110',
  backend: 'wasm-simd',
  maxThreads: 1,
  source: new URL('./NOTICE.md', import.meta.url).href,
  variant: 'single-thread-simd128',
  license: 'MIT + CC0-1.0',
  wasmSHA256: '5555482c07424a833f3d62fcf57afe3d6873cb069b5f7af4ff3340c4184cf800',
  network: 'viridithas.nnue.zst',
  networkSHA256: '066c172e22c25ee3d3b4084ad44ff761426f906a9c536cabd0127d17413d0585',
});

const MOVE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const now = () => globalThis.performance?.now?.() ?? Date.now();
const clone = (value) => JSON.parse(JSON.stringify(value));
function getNativeBridge(config) {
  if (config?.workerFactory) return null;
  const bridge = config?.nativeBridge || globalThis.__CHESSBEST_NATIVE_8ZVC__;
  if (bridge && bridge.available === true && typeof bridge.analyze === 'function') {
    return bridge;
  }
  return null;
}
function aborted(message = '8zChess analysis cancelled') {
  const e = new Error(message);
  e.name = 'AbortError';
  return e;
}
function positive(value, fallback, max = 0xffffffff) {
  if (value == null) return fallback;
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1 || n > max) throw new Error('Invalid 8zChess search limit');
  return n;
}

function limitsFor(options, Chess) {
  const shared = globalThis.ChessDeepEngine;
  let limits;
  if (shared?.limitsFor) limits = shared.limitsFor(options, Chess);
  else {
    const fen = String(options.fen || '').trim();
    if (fen.split(/\s+/).length !== 6 || /[\r\n]/.test(fen)) throw new Error('Invalid FEN');
    if (Chess && new Chess().load(fen) === false) throw new Error('Invalid chess position');
    const movetime = positive(options.movetime, null);
    const nodes = positive(options.nodes, null);
    const depth = positive(options.depth, options.infinite || movetime || nodes ? null : 14, 128);
    if (options.infinite ? movetime || nodes || depth : ![movetime, nodes, depth].some((v) => v != null) || (nodes != null && depth != null)) {
      throw new Error('Choose exactly one engine limit');
    }
    const searchMoves = Array.isArray(options.searchMoves)
      ? [...new Set(options.searchMoves.filter((m) => typeof m === 'string' && MOVE.test(m)))]
      : [];
    limits = {
      fen,
      movetime,
      nodes,
      depth,
      multiPV: positive(options.multiPV, 3, 10),
      infinite: !!options.infinite,
      deadline: options.deadline ?? null,
      history: options.history || null,
      searchMoves,
    };
    if (limits.history) {
      if (!Chess || !Array.isArray(limits.history.moves)) throw new Error('Valid coordinate history and Chess are required');
      const game = new Chess(limits.history.startFen);
      for (const move of limits.history.moves) {
        if (!MOVE.test(move) || !game.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] })) {
          throw new Error('Illegal move in engine history');
        }
      }
      if (game.fen() !== fen) throw new Error('Engine history does not reach the pinned position');
    }
  }
  if (limits.multiPV > 10) throw new Error('8zChess supports at most 10 principal variations');
  if (limits.nodes > 0xffffffff) throw new Error('8zChess node limit exceeds the browser API range');
  return limits;
}

function lineFor(info, fen) {
  const sign = fen.split(' ')[1] === 'b' ? -1 : 1;
  const value = info.mate != null ? info.mate : info.scoreCp;
  const type = info.mate != null ? 'mate' : 'cp';
  const bound = /\blowerbound\b/.test(info.raw || '') ? 'lower' : /\bupperbound\b/.test(info.raw || '') ? 'upper' : 'exact';
  const whiteWdl = Array.isArray(info.wdl) && info.wdl.length === 3
    ? (sign < 0 ? [...info.wdl].reverse() : [...info.wdl])
    : undefined;
  return {
    multipv: info.multiPv ?? 1,
    depth: info.depth,
    seldepth: info.selDepth,
    nodes: info.nodes,
    nps: info.nps,
    time: info.timeMs,
    pv: Array.isArray(info.pv) ? info.pv.slice() : [],
    wdl: info.wdl || undefined,
    whiteWdl,
    raw: info.raw || '',
    score: value == null
      ? null
      : {
          type,
          value,
          root: value,
          white: sign * value || 0,
          bound,
          whiteBound: sign < 0 && bound !== 'exact' ? (bound === 'lower' ? 'upper' : 'lower') : bound,
          unit: type === 'cp' ? 'centipawns' : 'moves',
        },
  };
}

export function create(config = {}) {
  const Chess = config.Chess || globalThis.Chess;
  const hashMB = Math.max(1, Math.min(64, Number(config.hashMB) || 16));
  const descriptor = Object.freeze({ ...ENGINE, ...(config.engine || {}), hashMB, threads: 1, threadsEffective: 1 });
  let engine = null;
  let preparing = null;
  let active = null;
  let destroyed = false;
  let nativeFailed = false;

  function activeNativeBridge() {
    return nativeFailed ? null : getNativeBridge(config);
  }

  function currentDescriptor() {
    const nb = activeNativeBridge();
    if (!nb) return descriptor;
    const t = Math.max(1, Number(nb.threads) || 1);
    const maxT = Math.max(t, Number(nb.maxThreads) || t);
    const h = Math.max(1, Math.min(64, Number(nb.hashMB) || hashMB));
    return Object.freeze({
      ...ENGINE,
      ...(config.engine || {}),
      id: '8zchess-1.0-8zvc-c110-ios-native-arm64',
      name: nb.engineName || '8zVC ARM64 NEON',
      backend: nb.backend || 'ios-native-arm64',
      variant: 'ios-native-arm64-neon',
      maxThreads: maxT,
      threads: t,
      threadsEffective: t,
      hashMB: h,
      native: true,
    });
  }

  function canUseNativeFor(limits) {
    const nb = activeNativeBridge();
    if (!nb) return null;
    if (limits.multiPV > 5) return null;
    if (limits.nodes != null) return null;
    if (limits.searchMoves && limits.searchMoves.length > 0) return null;
    if (limits.history && limits.history.moves?.length && limits.history.startFen !== START_FEN) return null;
    return nb;
  }

  function getEngine() {
    if (!engine) {
      engine = new EightZChessEngine({
        assetBaseUrl: new URL('./', import.meta.url).href,
        hashMB,
        ...(config.assetBaseUrl ? { assetBaseUrl: config.assetBaseUrl } : {}),
        ...(config.workerFactory ? { workerFactory: config.workerFactory } : {}),
      });
    }
    return engine;
  }

  function discard() {
    const old = engine;
    engine = null;
    preparing = null;
    old?.terminate();
  }

  function prepareWasm({ signal, onProgress } = {}) {
    if (destroyed) return Promise.reject(new Error('Engine has been destroyed'));
    if (signal?.aborted) return Promise.reject(aborted());
    const instance = getEngine();
    const offProgress = typeof onProgress === 'function' ? instance.onDownloadProgress(onProgress) : null;
    if (!preparing) {
      preparing = instance.init().catch((error) => {
        if (engine === instance) preparing = null;
        throw error;
      });
    }
    return new Promise((resolve, reject) => {
      let finished = false;
      const complete = (error) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        signal?.removeEventListener('abort', cancel);
        offProgress?.();
        error ? reject(error) : resolve();
      };
      const cancel = () => {
        if (engine === instance) discard();
        complete(aborted());
      };
      const timer = setTimeout(() => {
        if (engine === instance) discard();
        complete(new Error('8zChess download or initialization timed out'));
      }, config.readyTimeoutMs || 180000);
      signal?.addEventListener('abort', cancel, { once: true });
      preparing.then(() => complete(), complete);
    });
  }

  function prepare({ signal, onProgress } = {}) {
    if (destroyed) return Promise.reject(new Error('Engine has been destroyed'));
    if (signal?.aborted) return Promise.reject(aborted());
    const nb = activeNativeBridge();
    if (!nb) return prepareWasm({ signal, onProgress });
    if (typeof nb.prepare !== 'function') return Promise.resolve();
    return new Promise((resolve, reject) => {
      let finished = false;
      const complete = (error) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        signal?.removeEventListener('abort', cancel);
        error ? reject(error) : resolve();
      };
      const cancel = () => complete(aborted());
      const timer = setTimeout(() => {
        nativeFailed = true;
        prepareWasm({ signal, onProgress }).then(() => complete(), complete);
      }, config.readyTimeoutMs || 180000);
      signal?.addEventListener('abort', cancel, { once: true });
      Promise.resolve(nb.prepare()).then(
        () => complete(),
        (err) => {
          if (finished) return;
          if (signal?.aborted || err?.name === 'AbortError') {
            complete(aborted());
            return;
          }
          nativeFailed = true;
          clearTimeout(timer);
          signal?.removeEventListener('abort', cancel);
          prepareWasm({ signal, onProgress }).then(
            () => { if (!finished) { finished = true; resolve(); } },
            (wasmErr) => { if (!finished) { finished = true; reject(wasmErr); } },
          );
        },
      );
    });
  }

  function snapshot(job) {
    const latest = [...job.lines.values()].sort((a, b) => a.multipv - b.multipv);
    const chosen = job.completeLines || latest;
    const first = chosen.find((l) => l.multipv === 1)?.pv?.[0] || null;
    const consistent = job.bestMove && first ? job.bestMove === first : null;
    const complete = !!job.completeLines && consistent !== false;
    const status = job.terminal
      ? 'terminal'
      : !Chess
        ? 'unvalidated'
        : job.completeLines && consistent === false
          ? 'bestmove-mismatch'
          : complete
            ? 'complete'
            : 'partial';
    return clone({
      fen: job.limits.fen,
      engine: job.native ? currentDescriptor() : descriptor,
      limits: job.limits,
      lines: chosen,
      completeMultiPV: complete,
      retainedCompleteMultiPV: !!job.completeLines,
      linesDepth: job.completeDepth ?? null,
      expectedLines: job.expectedLines,
      partialLines: job.completeLines && job.sequence !== job.completeSequence ? latest : [],
      nativeLines: job.nativeLines,
      terminal: !!job.terminal,
      coverage: {
        status,
        expected: job.expectedLines,
        verified: job.completeLines?.length || 0,
        depth: job.completeDepth ?? null,
        latestDepth: job.iterationDepth ?? null,
        partial: latest.length,
        legalityValidated: !!Chess,
      },
      nodes: job.nodes,
      depth: job.depth,
      bestMove: first || job.legalBestMove || null,
      nativeBestMove: job.bestMove ?? null,
      bestMoveConsistent: consistent,
      bestMoveSource: first ? (job.completeLines ? 'verified-lines' : 'partial-lines') : job.legalBestMove ? 'native-bestmove' : 'none',
      stopped: job.stopped,
      stopReason: job.stopReason || null,
      forcedStop: !!job.forcedStop,
      partial: !!job.forcedStop || (!complete && !job.terminal),
      startedAt: job.startedAt,
      elapsedMs: now() - job.started,
      searchElapsedMs: job.searchStarted == null ? 0 : now() - job.searchStarted,
      initializationMs: (job.searchStarted ?? now()) - job.started,
      positionHistory: job.limits.history
        ? 'Validated history supplied from startFen'
        : 'FEN only; repetition history before this position is unavailable',
      coldHash: true,
      perspective: 'root scores are for the side to move; white scores are for White',
    });
  }

  function validatePV(job, pv) {
    if (!Chess) return { legal: false, reason: 'Chess validator unavailable' };
    const key = JSON.stringify(pv);
    if (job.pvCache.has(key)) return job.pvCache.get(key);
    let reason = null;
    let played = 0;
    try {
      if (!pv.length) reason = 'Empty principal variation';
      else {
        for (const move of pv) {
          if (typeof move !== 'string' || !MOVE.test(move)) {
            reason = 'Invalid coordinate token';
            break;
          }
          if (!job.validator.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] })) {
            reason = 'Illegal principal variation';
            break;
          }
          played++;
        }
      }
    } catch (_) {
      reason = 'Illegal principal variation';
    } finally {
      while (played-- > 0) job.validator.undo();
    }
    const result = { legal: !reason, reason };
    job.pvCache.set(key, result);
    if (job.pvCache.size > 512) job.pvCache.delete(job.pvCache.keys().next().value);
    return result;
  }

  function receive(job, info) {
    const line = lineFor(info, job.limits.fen);
    const rank = line.multipv;
    const depth = line.depth;
    const validation = validatePV(job, line.pv);
    const native = { ...line, validation };
    job.nativeLines.push(native);
    if (job.nativeLines.length > 10) job.nativeLines.shift();
    if (!Number.isInteger(rank) || rank < 1 || rank > job.expectedLines || !Number.isInteger(depth) || depth < 1 || depth < (job.iterationDepth ?? 0)) {
      return line;
    }
    if (depth !== job.iterationDepth || rank === 1) {
      job.lines = new Map();
      job.iterationDepth = depth;
      job.sequence++;
      job.sweepStarted = rank === 1;
    }
    const scored = line.score && Number.isFinite(line.score.root) && Number.isFinite(line.score.white);
    if (validation.legal && scored) job.lines.set(rank, line);
    else job.lines.delete(rank);
    const rows = [...job.lines.values()].sort((a, b) => a.multipv - b.multipv);
    if (
      job.sweepStarted &&
      job.expectedLines &&
      rows.length === job.expectedLines &&
      rows.every((row, i) => row.multipv === i + 1 && row.score.bound === 'exact') &&
      new Set(rows.map((row) => row.pv[0])).size === job.expectedLines
    ) {
      job.completeLines = rows;
      job.completeDepth = depth;
      job.completeSequence = job.sequence;
    }
    return line;
  }

  function finish(job, error) {
    if (active !== job) return;
    active = null;
    clearTimeout(job.timer);
    job.signal?.removeEventListener('abort', job.abort);
    job.offInfo?.();
    error ? job.reject(error) : job.resolve(snapshot(job));
  }

  function stop() {
    const job = active;
    if (!job) return;
    job.stopped = true;
    job.forcedStop = true;
    job.stopReason = 'user';
    if (job.nativeBridge) {
      try { job.nativeBridge.stop?.(job.nativeRequestId); } catch (_) {}
    } else {
      discard();
    }
    finish(job);
  }

  function analyze(options = {}) {
    if (destroyed) return Promise.reject(new Error('Engine has been destroyed'));
    if (options.signal?.aborted) return Promise.reject(aborted());
    let limits;
    try {
      limits = limitsFor(options, Chess);
    } catch (error) {
      return Promise.reject(error);
    }
    if (active) {
      const previous = active;
      if (previous.nativeBridge) {
        try { previous.nativeBridge.stop?.(previous.nativeRequestId); } catch (_) {}
      } else {
        discard();
      }
      finish(previous, aborted('Superseded by a new analysis'));
    }
    return new Promise((resolve, reject) => {
      let validator;
      if (Chess) {
        validator = new Chess(limits.history?.startFen || limits.fen);
        for (const move of limits.history?.moves || []) {
          validator.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] });
        }
      }
      const rootCount = limits.searchMoves?.length || (validator ? validator.moves().length : limits.multiPV);
      const expectedLines = Math.min(limits.multiPV, rootCount);
      const job = {
        limits,
        resolve,
        reject,
        signal: options.signal,
        started: now(),
        startedAt: new Date().toISOString(),
        searchStarted: null,
        lines: new Map(),
        nativeLines: [],
        sequence: 0,
        validator,
        pvCache: new Map(),
        nodes: 0,
        depth: 0,
        expectedLines,
        stopped: false,
      };
      active = job;
      if (validator && !expectedLines) {
        job.terminal = true;
        job.stopReason = 'terminal-position';
        finish(job);
        return;
      }
      job.abort = () => {
        if (active === job) {
          if (job.nativeBridge) {
            try { job.nativeBridge.stop?.(job.nativeRequestId); } catch (_) {}
          } else {
            discard();
          }
          finish(job, aborted());
        }
      };
      job.signal?.addEventListener('abort', job.abort, { once: true });
      (async () => {
        const nativeCandidate = canUseNativeFor(limits);
        if (nativeCandidate) {
          try {
            await prepare({ signal: job.signal, onProgress: options.onProgress });
            if (active !== job) throw aborted();
            const liveBridge = activeNativeBridge();
            if (liveBridge) {
              const remainingNative = limits.deadline == null ? limits.movetime : Math.floor(limits.deadline - now());
              if (remainingNative != null && remainingNative <= 0) {
                const error = new Error('Search deadline reached before search');
                error.name = 'DeadlineError';
                throw error;
              }
              job.native = true;
              job.nativeBridge = liveBridge;
              job.searchStarted = now();
              try {
                options.onSearchStarted?.({ engine: currentDescriptor(), timestamp: job.searchStarted, startedMs: job.searchStarted, fen: limits.fen });
              } catch (_) {}
              if (remainingNative != null && limits.depth != null) {
                job.timer = setTimeout(() => {
                  if (active === job) {
                    job.stopReason = 'time';
                    job.forcedStop = true;
                    try { liveBridge.stop?.(job.nativeRequestId); } catch (_) {}
                    finish(job);
                  }
                }, remainingNative);
              }
              const nativePromise = liveBridge.analyze(
                {
                  fen: limits.fen,
                  history: limits.history,
                  depth: limits.depth,
                  movetime: remainingNative,
                  nodes: limits.nodes,
                  multiPV: limits.multiPV,
                  infinite: limits.infinite,
                  searchMoves: limits.searchMoves || [],
                },
                (info) => {
                  if (active !== job) return;
                  const line = receive(job, info);
                  job.nodes = Math.max(job.nodes, info.nodes || 0);
                  job.depth = Math.max(job.depth, info.depth || 0);
                  try {
                    options.onInfo?.(clone(line), snapshot(job));
                  } catch (_) {
                    /* rendering cannot break search */
                  }
                },
              );
              job.nativeRequestId = nativePromise?.requestId || null;
              const result = await nativePromise;
              if (active !== job) return;
              if (result?.stopped) {
                job.stopped = true;
                job.stopReason = result.stopReason || 'user';
                finish(job);
                return;
              }
              job.bestMove = result?.bestMove || null;
              if (Chess && typeof result?.bestMove === 'string' && validatePV(job, [result.bestMove]).legal) {
                job.legalBestMove = result.bestMove;
              }
              job.nodes = Math.max(job.nodes, result?.nodes || 0);
              job.depth = Math.max(job.depth, result?.depth || 0);
              job.stopReason = limits.depth != null
                ? 'depth'
                : limits.movetime != null
                  ? 'time'
                  : 'search-complete';
              finish(job);
              return;
            }
          } catch (nativeErr) {
            if (active !== job || nativeErr?.name === 'AbortError' || nativeErr?.name === 'DeadlineError') {
              throw nativeErr;
            }
            // Seamless automatic fallback to WASM if native bridge fails
            nativeFailed = true;
            clearTimeout(job.timer);
            job.timer = null;
            job.native = false;
            job.nativeBridge = null;
            job.nativeRequestId = null;
            job.lines = new Map();
            job.completeLines = null;
            job.completeDepth = null;
            job.completeSequence = undefined;
            job.iterationDepth = undefined;
            job.sequence = 0;
            job.nativeLines = [];
            job.nodes = 0;
            job.depth = 0;
          }
        }
        await prepareWasm({ signal: job.signal, onProgress: options.onProgress });
        if (active !== job) throw aborted();
        const instance = getEngine();
        await instance.newGame();
        if (limits.history) {
          await instance.setPosition(limits.history.startFen);
          for (const move of limits.history.moves) {
            if (active !== job) throw aborted();
            await instance.makeMove(move);
          }
        } else {
          await instance.setPosition(limits.fen);
        }
        if (active !== job) throw aborted();
        const remaining = limits.deadline == null ? limits.movetime : Math.floor(limits.deadline - now());
        if (remaining != null && remaining <= 0) {
          const error = new Error('Search deadline reached before search');
          error.name = 'DeadlineError';
          throw error;
        }
        job.offInfo = instance.onInfo((info) => {
          if (active !== job) return;
          const line = receive(job, info);
          job.nodes = Math.max(job.nodes, info.nodes || 0);
          job.depth = Math.max(job.depth, info.depth || 0);
          try {
            options.onInfo?.(clone(line), snapshot(job));
          } catch (_) {
            /* rendering cannot break search */
          }
        });
        job.searchStarted = now();
        try {
          options.onSearchStarted?.({ engine: descriptor, timestamp: job.searchStarted, startedMs: job.searchStarted, fen: limits.fen });
        } catch (_) {}
        if (remaining != null && (limits.depth != null || limits.nodes != null)) {
          job.timer = setTimeout(() => {
            if (active === job) {
              job.stopReason = 'time';
              job.forcedStop = true;
              discard();
              finish(job);
            }
          }, remaining);
        }
        const search = { multiPv: limits.multiPV, searchMoves: limits.searchMoves || [] };
        if (limits.nodes != null) search.nodes = limits.nodes;
        else if (limits.infinite) search.infinite = true;
        else if (limits.depth != null) search.depth = limits.depth;
        else search.movetime = remaining;
        const result = await instance.analyze(search);
        if (active !== job) return;
        job.bestMove = result.bestMove;
        if (Chess && typeof result.bestMove === 'string' && validatePV(job, [result.bestMove]).legal) {
          job.legalBestMove = result.bestMove;
        }
        job.nodes = Math.max(job.nodes, result.nodes || 0);
        job.depth = Math.max(job.depth, result.depth || 0);
        job.stopReason = limits.depth != null
          ? 'depth'
          : limits.nodes != null
            ? 'nodes'
            : limits.movetime != null
              ? 'time'
              : 'search-complete';
        finish(job);
      })().catch((error) => {
        if (active === job) {
          discard();
          finish(job, error);
        }
      });
    });
  }

  return {
    prepare,
    analyze,
    stop,
    get engine() {
      return currentDescriptor();
    },
    isRunning: () => !!active,
    destroy() {
      destroyed = true;
      const job = active;
      if (job?.nativeBridge) {
        try { job.nativeBridge.stop?.(job.nativeRequestId); } catch (_) {}
      }
      discard();
      if (job) finish(job, aborted('Engine closed'));
    },
  };
}
