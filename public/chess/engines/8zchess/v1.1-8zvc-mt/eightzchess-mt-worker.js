/* 8zChess (8zVC C110_CV) Multi-Threaded WASM-SIMD128 + SharedArrayBuffer Coordinator Worker.
 * Reuses CC0 NNUE parts from ../v1.0-8zvc-c110/ (zero 52.4 MB duplication), verifies SHA-256,
 * supports Lazy SMP (1..8 threads), Hash 1..256 MiB, and <2 ms zero-teardown atomic stop().
 * SPDX-License-Identifier: MIT
 */
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const DEFAULT_WASM_FILE = 'eightzchess_mt_bg.wasm';
const DEFAULT_GLUE_FILE = 'eightzchess_mt.js';
const DEFAULT_NNUE_PARTS = [
  'viridithas.nnue.zst.part0',
  'viridithas.nnue.zst.part1',
  'viridithas.nnue.zst.part2',
];
const EXPECTED_NNUE_BYTES = 52442657;
const EXPECTED_NNUE_SHA256 = '066c172e22c25ee3d3b4084ad44ff761426f906a9c536cabd0127d17413d0585';
const MAX_HASH_MB = 256;
const DEFAULT_HASH_MB = 64;
const MAX_THREADS = 32;

function workerError(message, code = 'EIGHTZCHESS_MT_ERROR') {
  const error = new Error(message);
  error.code = code;
  return error;
}

function finitePositive(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

function clampHash(value) {
  const n = finitePositive(value) || DEFAULT_HASH_MB;
  return Math.max(1, Math.min(MAX_HASH_MB, n));
}

function clampThreads(value) {
  const n = finitePositive(value) || 1;
  return Math.max(1, Math.min(MAX_THREADS, n));
}

function moduleBaseUrl() {
  return import.meta.url.slice(0, import.meta.url.lastIndexOf('/') + 1);
}

function normalizeBaseUrl(value, fallback) {
  const url = new URL(value || fallback || './', import.meta.url);
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url.href;
}

function parseInfoLine(line) {
  if (typeof line !== 'string') return null;
  const tokens = line.trim().split(/\s+/);
  if (tokens[0] !== 'info' || tokens[1] === 'string') return null;

  const valueAfter = (key) => {
    const idx = tokens.indexOf(key);
    return idx >= 0 ? tokens[idx + 1] : undefined;
  };
  const scoreIndex = tokens.indexOf('score');
  const pvIndex = tokens.indexOf('pv');
  const wdlIndex = tokens.indexOf('wdl');
  let scoreCp = null;
  let mate = null;
  let wdl = null;

  if (scoreIndex >= 0 && tokens[scoreIndex + 1] === 'cp') {
    const v = Number(tokens[scoreIndex + 2]);
    if (Number.isFinite(v)) scoreCp = v;
  } else if (scoreIndex >= 0 && tokens[scoreIndex + 1] === 'mate') {
    const v = Number(tokens[scoreIndex + 2]);
    if (Number.isFinite(v)) mate = v;
  }
  if (wdlIndex >= 0 && tokens.slice(wdlIndex + 1, wdlIndex + 4).every((v) => /^\d+$/.test(v || ''))) {
    wdl = tokens.slice(wdlIndex + 1, wdlIndex + 4).map(Number);
  }

  return {
    multiPv: finitePositive(valueAfter('multipv')) || 1,
    depth: finitePositive(valueAfter('depth')),
    selDepth: finitePositive(valueAfter('seldepth')),
    scoreCp,
    mate,
    wdl,
    nodes: finitePositive(valueAfter('nodes')),
    nps: finitePositive(valueAfter('nps')),
    timeMs: finitePositive(valueAfter('time')),
    pv: pvIndex >= 0 ? tokens.slice(pvIndex + 1).filter((m) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m)) : [],
    raw: line,
  };
}

async function sha256Hex(bytes) {
  if (!globalThis.crypto?.subtle) return null;
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

let bindings = null;
let engine = null;
let initPromise = null;
let wasmModule = null;
let sharedMemory = null;
let stopFlagPtr = 0;
let hashMB = DEFAULT_HASH_MB;
let threads = 1;
let multiPv = 1;
let dccOpts = { useDcc: true, collapse: true, volatile: true, sustained: false };
let commandQueue = Promise.resolve();
const helperWorkers = [];

function post(msg) {
  self.postMessage(msg);
}

function respond(requestId, result) {
  post({ type: 'response', requestId, ok: true, result });
}

function respondError(requestId, error) {
  post({
    type: 'response',
    requestId,
    ok: false,
    error: {
      code: error?.code || 'EIGHTZCHESS_MT_ERROR',
      message: error instanceof Error ? error.message : String(error),
    },
  });
}

async function readResponse(response, url, index, progress, requestId) {
  if (!response.ok) {
    throw workerError(`Unable to load 8zChess MT asset ${url} (${response.status})`, 'ASSET_LOAD_ERROR');
  }
  const declared = Number(response.headers?.get?.('content-length')) || 0;
  progress.totals[index] = declared;
  const report = () => {
    if (!requestId) return;
    const loaded = progress.loaded.reduce((s, v) => s + v, 0);
    const total = progress.totals.every((v) => v > 0)
      ? progress.totals.reduce((s, v) => s + v, 0)
      : null;
    post({ type: 'download-progress', requestId, loaded, total, url });
  };
  if (!response.body?.getReader) {
    const buf = await response.arrayBuffer();
    progress.loaded[index] = buf.byteLength;
    if (!progress.totals[index]) progress.totals[index] = buf.byteLength;
    report();
    return new Uint8Array(buf);
  }
  const reader = response.body.getReader();
  const chunks = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    length += value.byteLength;
    progress.loaded[index] = length;
    report();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const ch of chunks) {
    bytes.set(ch, offset);
    offset += ch.byteLength;
  }
  if (!progress.totals[index]) progress.totals[index] = length;
  report();
  return bytes;
}

async function loadAssets(config, requestId) {
  const baseUrl = normalizeBaseUrl(config.assetBaseUrl, moduleBaseUrl());
  const nnueBaseUrl = normalizeBaseUrl(config.nnueBaseUrl, new URL('../v1.0-8zvc-c110/', baseUrl).href);
  const wasmUrl = new URL(config.wasmFile || DEFAULT_WASM_FILE, baseUrl).href;
  const parts = Array.isArray(config.nnueParts) && config.nnueParts.length ? config.nnueParts : DEFAULT_NNUE_PARTS;
  const urls = [wasmUrl, ...parts.map((p) => new URL(p, nnueBaseUrl).href)];
  const progress = { loaded: urls.map(() => 0), totals: urls.map(() => 0) };
  const responses = await Promise.all(urls.map((u) => fetch(u)));
  const buffers = await Promise.all(responses.map((r, i) => readResponse(r, urls[i], i, progress, requestId)));

  const wasmBytes = buffers[0];
  if (wasmBytes[0] !== 0 || wasmBytes[1] !== 97 || wasmBytes[2] !== 115 || wasmBytes[3] !== 109) {
    throw workerError('Invalid 8zChess MT WebAssembly binary', 'INVALID_WASM');
  }
  const partBufs = buffers.slice(1);
  const nnueTotal = partBufs.reduce((s, b) => s + b.byteLength, 0);
  if (nnueTotal !== EXPECTED_NNUE_BYTES) {
    throw workerError(`Incomplete NNUE network (${nnueTotal} / ${EXPECTED_NNUE_BYTES} bytes)`, 'INVALID_NNUE');
  }
  const nnueBytes = new Uint8Array(nnueTotal);
  let offset = 0;
  for (const p of partBufs) {
    nnueBytes.set(p, offset);
    offset += p.byteLength;
  }
  const digest = await sha256Hex(nnueBytes);
  if (digest && digest !== EXPECTED_NNUE_SHA256) {
    throw workerError('8zChess NNUE SHA-256 verification failed', 'INVALID_NNUE');
  }
  return { wasmBytes, nnueBytes, baseUrl };
}

async function ensureHelpers(totalThreads, baseUrl) {
  const needed = Math.max(0, Math.min(MAX_THREADS - 1, totalThreads - 1));
  const helperUrl = new URL('eightzchess-mt-helper.js', baseUrl || moduleBaseUrl()).href;
  while (helperWorkers.length < needed) {
    const idx = helperWorkers.length;
    const w = new Worker(helperUrl, { type: 'module', name: `8zvc-mt-helper-${idx + 1}` });
    w.onerror = (ev) => {
      post({ type: 'output', line: `info string helper-${idx + 1} error: ${ev?.message || 'unknown'}` });
    };
    helperWorkers.push(w);
    w.postMessage({ module: wasmModule, memory: sharedMemory, helperIdx: idx });
  }
  if (needed > 0 && bindings?.wasm_mt_ready_mask) {
    const mask = needed >= 31 ? 0x7fffffff : (((1 << needed) - 1) >>> 0);
    const t0 = performance.now();
    while ((((bindings.wasm_mt_ready_mask() >>> 0) & mask) >>> 0) !== mask) {
      if (performance.now() - t0 > 12000) {
        throw workerError(`Helper workers timed out (readyMask=${bindings.wasm_mt_ready_mask()})`, 'HELPER_TIMEOUT');
      }
      await new Promise((r) => setTimeout(r, 5));
    }
  }
}

async function ensureInitialized(config = {}, requestId = null) {
  if (config.hashMB != null) hashMB = clampHash(config.hashMB);
  if (config.threads != null) threads = clampThreads(config.threads);
  if (engine) {
    engine.set_hash_mb(hashMB);
    engine.set_threads(threads);
    await ensureHelpers(threads, config.assetBaseUrl);
    return engine;
  }
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (typeof SharedArrayBuffer !== 'function' || !self.crossOriginIsolated) {
      throw workerError('SharedArrayBuffer / crossOriginIsolated unavailable in worker', 'SAB_UNAVAILABLE');
    }
    const { wasmBytes, nnueBytes, baseUrl } = await loadAssets(config, requestId);
    const glueUrl = new URL(config.glueFile || DEFAULT_GLUE_FILE, baseUrl).href;
    bindings = await import(glueUrl);
    if (typeof bindings.default !== 'function' || typeof bindings.Engine !== 'function') {
      throw workerError(`Invalid 8zChess MT bindings at ${glueUrl}`, 'INVALID_BINDINGS');
    }
    wasmModule = await WebAssembly.compile(wasmBytes);
    sharedMemory = new WebAssembly.Memory({ initial: 513, maximum: 16384, shared: true });
    await bindings.default({ module_or_path: wasmModule, memory: sharedMemory });
    if (!bindings.is_nnue_loaded()) {
      bindings.load_nnue_zst(nnueBytes);
    }
    engine = new bindings.Engine(hashMB, threads);
    engine.set_dcc_options(dccOpts.useDcc, dccOpts.collapse, dccOpts.volatile, dccOpts.sustained);
    stopFlagPtr = engine.stop_flag_ptr();
    await ensureHelpers(threads, baseUrl);
    // Expose shared memory + stopFlagPtr once to main thread for <2 ms atomic stop()!
    post({ type: 'shared-stop', memory: sharedMemory, stopFlagPtr });
    return engine;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

function runSearch(options, requestId) {
  const latestLines = new Map();
  const callback = (line) => {
    const info = parseInfoLine(line);
    if (info) latestLines.set(info.multiPv, info);
    post({ type: 'output', requestId, line });
    if (info) post({ type: 'info', requestId, line, info });
  };
  const requestedMultiPv = Math.min(10, Math.max(1, finitePositive(options.multiPv) || multiPv));
  const movetime = finitePositive(options.movetime);
  const depth = finitePositive(options.depth);
  const nodes = finitePositive(options.nodes);
  const searchMoves = Array.isArray(options.searchMoves) ? options.searchMoves.join(' ') : '';

  let rawBestMove;
  if (options.infinite) {
    rawBestMove = engine.go_search(0, 0n, 0, requestedMultiPv, searchMoves, callback);
  } else if (nodes > 0) {
    rawBestMove = engine.go_search(0, BigInt(nodes), 0, requestedMultiPv, searchMoves, callback);
  } else if (depth > 0) {
    rawBestMove = engine.go_search(depth, 0n, 0, requestedMultiPv, searchMoves, callback);
  } else {
    rawBestMove = engine.go_search(0, 0n, movetime || 1000, requestedMultiPv, searchMoves, callback);
  }

  const bestMove = rawBestMove && rawBestMove !== '(none)' ? rawBestMove : null;
  const lines = [...latestLines.values()].sort((a, b) => a.multiPv - b.multiPv);
  const primary = lines.find((l) => l.multiPv === 1) || null;
  post({ type: 'output', requestId, line: `bestmove ${bestMove || '(none)'}` });
  return {
    bestMove,
    scoreCp: primary?.scoreCp ?? null,
    mate: primary?.mate ?? null,
    depth: primary?.depth || Math.max(0, Number(engine.last_depth()) || 0),
    nodes: Math.max(primary?.nodes || 0, Number(engine.last_nodes()) || 0),
    lines,
    fen: engine.fen(),
  };
}

async function handleMessage(msg) {
  if (!msg || typeof msg !== 'object') return;
  const requestId = msg.requestId;
  if (!requestId) return;

  if (msg.type === 'init') {
    await ensureInitialized(msg, requestId);
    respond(requestId, {
      name: '8zChess MT',
      version: '1.1-8zvc-mt',
      threads,
      hashMB,
      info: engine.engine_info(),
      fen: engine.fen(),
    });
    return;
  }

  await ensureInitialized(msg, requestId);

  if (msg.type === 'configure') {
    if (msg.hashMB != null) {
      hashMB = clampHash(msg.hashMB);
      engine.set_hash_mb(hashMB);
    }
    if (msg.threads != null) {
      threads = clampThreads(msg.threads);
      engine.set_threads(threads);
      await ensureHelpers(threads, msg.assetBaseUrl);
    }
    respond(requestId, { threads, hashMB, info: engine.engine_info() });
    return;
  }

  if (msg.type === 'set-position') {
    const fen = engine.set_position(String(msg.fen || START_FEN).trim());
    respond(requestId, { fen });
    return;
  }

  if (msg.type === 'make-move') {
    const m = String(msg.move || '').trim().toLowerCase();
    const fen = engine.make_move(m);
    respond(requestId, { move: m, fen });
    return;
  }

  if (msg.type === 'analyze') {
    if (msg.fen) engine.set_position(String(msg.fen).trim());
    const result = runSearch(msg, requestId);
    respond(requestId, result);
    return;
  }

  if (msg.type === 'new-game') {
    engine.reset();
    respond(requestId, { fen: engine.fen() });
    return;
  }

  if (msg.type === 'get-fen') {
    respond(requestId, { fen: engine.fen() });
    return;
  }

  if (msg.type === 'quit') {
    try { bindings?.wasm_mt_shutdown?.(); } catch (_) {}
    for (const h of helperWorkers) {
      try { h.terminate(); } catch (_) {}
    }
    helperWorkers.length = 0;
    try { engine?.free?.(); } catch (_) {}
    engine = null;
    respond(requestId, { closed: true });
    self.close?.();
    return;
  }

  throw workerError(`Unsupported MT command: ${msg.type}`, 'UNSUPPORTED_COMMAND');
}

self.addEventListener('message', (event) => {
  const data = event.data;
  commandQueue = commandQueue
    .then(() => handleMessage(data))
    .catch((err) => respondError(data?.requestId ?? null, err));
});
