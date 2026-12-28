/* 8zChess (8zVC C110_CV) Web Worker Runtime. SPDX-License-Identifier: MIT.
 * Loads compiled WASM-SIMD128 module + chunked CC0 NNUE (.part0/.part1/.part2),
 * verifies full NNUE SHA-256, enforces Hash <= 64 MiB, and speaks both structured
 * ChessBest messages and standard UCI string commands.
 */
const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const DEFAULT_WASM_FILE = "eightzchess_bg.wasm";
const DEFAULT_NNUE_PARTS = [
  "viridithas.nnue.zst.part0",
  "viridithas.nnue.zst.part1",
  "viridithas.nnue.zst.part2",
];
const EXPECTED_NNUE_BYTES = 52442657;
const EXPECTED_NNUE_SHA256 = "066c172e22c25ee3d3b4084ad44ff761426f906a9c536cabd0127d17413d0585";
const MAX_HASH_MB = 64;
const DEFAULT_HASH_MB = 16;

function workerError(message, code = "EIGHTZCHESS_ERROR") {
  const error = new Error(message);
  error.code = code;
  return error;
}

function finitePositive(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
}

function clampHash(value) {
  const n = finitePositive(value) || DEFAULT_HASH_MB;
  return Math.max(1, Math.min(MAX_HASH_MB, n));
}

function normalizeBaseUrl(value) {
  const url = new URL(value || "./", import.meta.url);
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  return url.href;
}

function moduleBaseUrl() {
  return import.meta.url.slice(0, import.meta.url.lastIndexOf("/") + 1);
}

function fenValidationError(fen) {
  if (typeof fen !== "string") return "FEN must be a string";
  const fields = fen.trim().split(/\s+/);
  if (fields.length !== 6) return "FEN must contain six fields";
  const ranks = fields[0].split("/");
  if (ranks.length !== 8) return "FEN board must contain eight ranks";
  let whiteKings = 0;
  let blackKings = 0;
  for (const rank of ranks) {
    let squares = 0;
    for (const token of rank) {
      if (/^[1-8]$/.test(token)) squares += Number(token);
      else if (/^[prnbqkPRNBQK]$/.test(token)) {
        squares += 1;
        if (token === "K") whiteKings += 1;
        if (token === "k") blackKings += 1;
      } else return `Invalid FEN board token: ${token}`;
    }
    if (squares !== 8) return "Every FEN rank must describe eight squares";
  }
  if (whiteKings !== 1 || blackKings !== 1) return "FEN must contain exactly one king per side";
  if (!/^[wb]$/.test(fields[1])) return "Invalid FEN side to move";
  if (!/^-$|^(?!.*(.).*\1)[KQkq]+$/.test(fields[2])) return "Invalid FEN castling rights";
  if (!/^-$|^[a-h][36]$/.test(fields[3])) return "Invalid FEN en-passant square";
  if (!/^\d+$/.test(fields[4])) return "Invalid FEN halfmove clock";
  if (!/^[1-9]\d*$/.test(fields[5])) return "Invalid FEN fullmove number";
  return null;
}

export function parseInfoLine(line) {
  if (typeof line !== "string") return null;
  const tokens = line.trim().split(/\s+/);
  if (tokens[0] !== "info" || tokens[1] === "string") return null;

  const valueAfter = (key) => {
    const index = tokens.indexOf(key);
    return index >= 0 ? tokens[index + 1] : undefined;
  };
  const scoreIndex = tokens.indexOf("score");
  const pvIndex = tokens.indexOf("pv");
  const wdlIndex = tokens.indexOf("wdl");
  let scoreCp = null;
  let mate = null;
  let wdl = null;

  if (scoreIndex >= 0 && tokens[scoreIndex + 1] === "cp") {
    const value = Number(tokens[scoreIndex + 2]);
    if (Number.isFinite(value)) scoreCp = value;
  } else if (scoreIndex >= 0 && tokens[scoreIndex + 1] === "mate") {
    const value = Number(tokens[scoreIndex + 2]);
    if (Number.isFinite(value)) mate = value;
  }
  if (wdlIndex >= 0 && tokens.slice(wdlIndex + 1, wdlIndex + 4).every((v) => /^\d+$/.test(v || ""))) {
    wdl = tokens.slice(wdlIndex + 1, wdlIndex + 4).map(Number);
  }

  return {
    multiPv: finitePositive(valueAfter("multipv")) || 1,
    depth: finitePositive(valueAfter("depth")),
    selDepth: finitePositive(valueAfter("seldepth")),
    scoreCp,
    mate,
    wdl,
    nodes: finitePositive(valueAfter("nodes")),
    nps: finitePositive(valueAfter("nps")),
    timeMs: finitePositive(valueAfter("time")),
    pv: pvIndex >= 0 ? tokens.slice(pvIndex + 1).filter((m) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m)) : [],
    raw: line,
  };
}

export function parseGoCommand(command) {
  const tokens = command.trim().split(/\s+/).slice(1);
  const valueAfter = (key) => {
    const index = tokens.indexOf(key);
    return index >= 0 ? finitePositive(tokens[index + 1]) : 0;
  };
  const smIndex = tokens.indexOf("searchmoves");
  const searchMoves = smIndex >= 0
    ? tokens.slice(smIndex + 1).filter((m) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m))
    : [];
  return {
    movetime: valueAfter("movetime"),
    depth: valueAfter("depth"),
    nodes: valueAfter("nodes"),
    infinite: tokens.includes("infinite"),
    searchMoves,
  };
}

async function sha256Hex(bytes) {
  if (!globalThis.crypto?.subtle) return null;
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function createEightZChessWorkerRuntime(scope, dependencies = {}) {
  const fetchAsset = dependencies.fetch || globalThis.fetch?.bind(globalThis);
  const importModule = dependencies.importModule || ((url) => import(url));
  let engine = null;
  let initPromise = null;
  let configuredBaseUrl = null;
  let hashMB = DEFAULT_HASH_MB;
  let multiPv = 1;
  let dccOpts = { useDcc: true, collapse: true, volatile: true, sustained: false };
  let commandQueue = Promise.resolve();

  const post = (message) => scope.postMessage(message);
  const postUci = (line) => post(String(line));

  function respond(requestId, result) {
    post({ type: "response", requestId, ok: true, result });
  }

  function respondError(requestId, error) {
    post({
      type: "response",
      requestId,
      ok: false,
      error: {
        code: error?.code || "EIGHTZCHESS_ERROR",
        message: error instanceof Error ? error.message : String(error),
      },
    });
  }

  function emitStructuredLine(requestId, line, info = null) {
    post({ type: "output", requestId, line });
    if (info) post({ type: "info", requestId, line, info });
  }

  async function readResponse(response, url, index, progress, requestId) {
    if (!response.ok) {
      throw workerError(`Unable to load 8zChess asset ${url} (${response.status} ${response.statusText})`, "ASSET_LOAD_ERROR");
    }
    const declaredSize = Number(response.headers?.get?.("content-length")) || 0;
    progress.totals[index] = declaredSize;
    const report = () => {
      if (!requestId) return;
      const loaded = progress.loaded.reduce((sum, value) => sum + value, 0);
      const knownTotal = progress.totals.every((value) => value > 0)
        ? progress.totals.reduce((sum, value) => sum + value, 0)
        : null;
      post({ type: "download-progress", requestId, loaded, total: knownTotal, url });
    };
    if (!response.body?.getReader) {
      const buffer = await response.arrayBuffer();
      progress.loaded[index] = buffer.byteLength;
      if (!progress.totals[index]) progress.totals[index] = buffer.byteLength;
      report();
      return new Uint8Array(buffer);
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
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    if (!progress.totals[index]) progress.totals[index] = length;
    report();
    return bytes;
  }

  async function loadAllAssets(config, requestId) {
    if (!fetchAsset) throw workerError("fetch() is unavailable in this worker", "ASSET_LOAD_ERROR");
    const baseUrl = normalizeBaseUrl(config.assetBaseUrl || moduleBaseUrl());
    const wasmName = config.wasmFile || DEFAULT_WASM_FILE;
    const nnueParts = Array.isArray(config.nnueParts) && config.nnueParts.length
      ? config.nnueParts
      : DEFAULT_NNUE_PARTS;
    const allNames = [wasmName, ...nnueParts];
    const urls = allNames.map((name) => new URL(name, baseUrl).href);
    const progress = { loaded: urls.map(() => 0), totals: urls.map(() => 0) };
    const responses = await Promise.all(urls.map((url) => fetchAsset(url)));
    const buffers = await Promise.all(
      responses.map((response, index) => readResponse(response, urls[index], index, progress, requestId)),
    );
    const wasmBytes = buffers[0];
    if (wasmBytes[0] !== 0 || wasmBytes[1] !== 97 || wasmBytes[2] !== 115 || wasmBytes[3] !== 109) {
      throw workerError("Loaded 8zChess asset is not a valid WebAssembly module", "INVALID_WASM");
    }
    const partBuffers = buffers.slice(1);
    const nnueTotal = partBuffers.reduce((sum, part) => sum + part.byteLength, 0);
    if (nnueTotal !== EXPECTED_NNUE_BYTES) {
      throw workerError(`Incomplete 8zChess NNUE network (${nnueTotal} / ${EXPECTED_NNUE_BYTES} bytes)`, "INVALID_NNUE");
    }
    const nnueBytes = new Uint8Array(nnueTotal);
    let offset = 0;
    for (const part of partBuffers) {
      nnueBytes.set(part, offset);
      offset += part.byteLength;
    }
    const digest = await sha256Hex(nnueBytes);
    if (digest && digest !== EXPECTED_NNUE_SHA256) {
      throw workerError("8zChess NNUE SHA-256 verification failed", "INVALID_NNUE");
    }
    return { wasmBytes, nnueBytes, baseUrl };
  }

  async function ensureInitialized(config = {}, requestId = null) {
    if (config.hashMB != null) hashMB = clampHash(config.hashMB);
    if (engine) {
      if (config.assetBaseUrl && normalizeBaseUrl(config.assetBaseUrl) !== configuredBaseUrl) {
        throw workerError("8zChess is already initialized with a different assetBaseUrl", "ALREADY_INITIALIZED");
      }
      engine.set_hash_mb(hashMB);
      return engine;
    }
    if (initPromise) return initPromise;

    initPromise = (async () => {
      const { wasmBytes, nnueBytes, baseUrl } = await loadAllAssets(config, requestId);
      const moduleUrl = new URL(config.glueFile || "eightzchess.js", baseUrl).href;
      let bindings;
      try {
        bindings = await importModule(moduleUrl);
      } catch (error) {
        throw workerError(
          `Unable to import 8zChess bindings from ${moduleUrl}: ${error instanceof Error ? error.message : error}`,
          "ASSET_LOAD_ERROR",
        );
      }
      if (typeof bindings.default !== "function" || typeof bindings.Engine !== "function" || typeof bindings.load_nnue_zst !== "function") {
        throw workerError(`Invalid 8zChess bindings module at ${moduleUrl}`, "INVALID_BINDINGS");
      }
      await bindings.default({ module_or_path: wasmBytes });
      if (!bindings.is_nnue_loaded()) {
        bindings.load_nnue_zst(nnueBytes);
      }
      engine = new bindings.Engine(hashMB);
      engine.set_dcc_options(dccOpts.useDcc, dccOpts.collapse, dccOpts.volatile, dccOpts.sustained);
      configuredBaseUrl = baseUrl;
      return engine;
    })();

    try {
      return await initPromise;
    } catch (error) {
      initPromise = null;
      throw error;
    }
  }

  function setPosition(fen) {
    const validationError = fenValidationError(fen);
    if (validationError) throw workerError(validationError, "INVALID_FEN");
    try {
      return engine.set_position(fen.trim());
    } catch (error) {
      throw workerError(typeof error === "string" ? error : (error?.message || "8zChess rejected FEN"), "INVALID_FEN");
    }
  }

  function makeMove(move) {
    const normalized = String(move || "").trim().toLowerCase();
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(normalized)) {
      throw workerError(`Invalid UCI move: ${normalized || "(empty)"}`, "ILLEGAL_MOVE");
    }
    try {
      const fen = engine.make_move(normalized);
      return { move: normalized, fen };
    } catch (error) {
      throw workerError(typeof error === "string" ? error : (error?.message || `Illegal move: ${normalized}`), "ILLEGAL_MOVE");
    }
  }

  function runSearch(options, onLine) {
    const latestLines = new Map();
    const callback = (line) => {
      const info = parseInfoLine(line);
      if (info) latestLines.set(info.multiPv, info);
      onLine(line, info);
    };
    const requestedMultiPv = Math.min(10, Math.max(1, finitePositive(options.multiPv) || multiPv));
    const movetime = finitePositive(options.movetime);
    const depth = finitePositive(options.depth);
    const nodes = finitePositive(options.nodes);
    const searchMoves = Array.isArray(options.searchMoves) ? options.searchMoves.join(" ") : "";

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

    const bestMove = rawBestMove && rawBestMove !== "(none)" ? rawBestMove : null;
    const lines = [...latestLines.values()].sort((a, b) => a.multiPv - b.multiPv);
    const primary = lines.find((line) => line.multiPv === 1) || null;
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

  function applyPositionCommand(command) {
    const rest = command.slice("position ".length).trim();
    const movesMarker = rest.indexOf(" moves ");
    const positionPart = movesMarker >= 0 ? rest.slice(0, movesMarker) : rest;
    const moves = movesMarker >= 0 ? rest.slice(movesMarker + 7).trim().split(/\s+/).filter(Boolean) : [];
    if (positionPart === "startpos") setPosition(START_FEN);
    else if (positionPart.startsWith("fen ")) setPosition(positionPart.slice(4));
    else throw workerError("position requires startpos or fen", "INVALID_POSITION_COMMAND");
    for (const move of moves) makeMove(move);
  }

  async function handleUci(commandValue) {
    const command = commandValue.trim();
    if (!command) return;
    if (command === "uci") {
      postUci("id name 8zChess 1.0 (8zVC C110_CV)");
      postUci("id author Bojan Dobrečevič & BD x AI Lab (MIT Viridithas foundation)");
      postUci("option name Hash type spin default 16 min 1 max 64");
      postUci("option name MultiPV type spin default 1 min 1 max 10");
      postUci("option name UseDccTm type check default true");
      postUci("option name DccEnableCollapse type check default true");
      postUci("option name DccEnableVolatile type check default true");
      postUci("option name DccEnableSustained type check default false");
      postUci("uciok");
      return;
    }
    if (command === "isready") {
      await ensureInitialized();
      postUci("readyok");
      return;
    }
    if (command === "ucinewgame") {
      await ensureInitialized();
      engine.reset();
      return;
    }
    if (command.startsWith("setoption ")) {
      const m = command.match(/^setoption\s+name\s+(\S+)\s+value\s+(\S+)$/i);
      if (m) {
        const key = m[1].toLowerCase();
        const val = m[2].toLowerCase();
        if (key === "multipv") multiPv = Math.min(10, Math.max(1, Number(val) || 1));
        else if (key === "hash") {
          hashMB = clampHash(val);
          if (engine) engine.set_hash_mb(hashMB);
        } else if (key === "usedcctm") {
          dccOpts.useDcc = val === "true";
          engine?.set_dcc_options(dccOpts.useDcc, dccOpts.collapse, dccOpts.volatile, dccOpts.sustained);
        } else if (key === "dccenablecollapse") {
          dccOpts.collapse = val === "true";
          engine?.set_dcc_options(dccOpts.useDcc, dccOpts.collapse, dccOpts.volatile, dccOpts.sustained);
        } else if (key === "dccenablevolatile") {
          dccOpts.volatile = val === "true";
          engine?.set_dcc_options(dccOpts.useDcc, dccOpts.collapse, dccOpts.volatile, dccOpts.sustained);
        } else if (key === "dccenablesustained") {
          dccOpts.sustained = val === "true";
          engine?.set_dcc_options(dccOpts.useDcc, dccOpts.collapse, dccOpts.volatile, dccOpts.sustained);
        }
      }
      return;
    }
    if (command.startsWith("position ")) {
      await ensureInitialized();
      applyPositionCommand(command);
      return;
    }
    if (command === "go" || command.startsWith("go ")) {
      await ensureInitialized();
      const result = runSearch({ ...parseGoCommand(command), multiPv }, (line) => postUci(line));
      postUci(`bestmove ${result.bestMove || "(none)"}`);
      return;
    }
    if (command === "stop") return;
    if (command === "quit") {
      engine?.free?.();
      scope.close?.();
      return;
    }
    postUci(`info string unsupported command: ${command}`);
  }

  async function handleStructured(message) {
    const requestId = message.requestId;
    if (!requestId) throw workerError("Structured messages require a requestId", "MISSING_REQUEST_ID");

    if (message.type === "init") {
      await ensureInitialized(message, requestId);
      respond(requestId, { name: "8zChess", version: "1.0-8zvc-c110", info: engine.engine_info(), fen: engine.fen() });
      return;
    }

    await ensureInitialized(message, requestId);
    if (message.type === "set-position") {
      respond(requestId, { fen: setPosition(message.fen) });
      return;
    }
    if (message.type === "make-move") {
      respond(requestId, makeMove(message.move));
      return;
    }
    if (message.type === "analyze") {
      if (message.fen) setPosition(message.fen);
      const result = runSearch(message, (line, info) => emitStructuredLine(requestId, line, info));
      emitStructuredLine(requestId, `bestmove ${result.bestMove || "(none)"}`);
      respond(requestId, result);
      return;
    }
    if (message.type === "new-game") {
      engine.reset();
      respond(requestId, { fen: engine.fen() });
      return;
    }
    if (message.type === "get-fen") {
      respond(requestId, { fen: engine.fen() });
      return;
    }
    if (message.type === "stop") {
      respond(requestId, {
        interrupted: false,
        reason: "Synchronous 8zChess WASM searches are cancelled by terminating the worker",
      });
      return;
    }
    if (message.type === "quit") {
      respond(requestId, { closed: true });
      engine?.free?.();
      scope.close?.();
      return;
    }
    throw workerError(`Unsupported structured command: ${message.type}`, "UNSUPPORTED_COMMAND");
  }

  async function handleMessage(data) {
    if (typeof data === "string") return handleUci(data);
    if (data && typeof data === "object") return handleStructured(data);
    throw workerError("Worker messages must be UCI strings or structured objects", "INVALID_MESSAGE");
  }

  function reportError(data, error) {
    if (typeof data === "string") postUci(`info string ${error instanceof Error ? error.message : error}`);
    else respondError(data?.requestId ?? null, error);
  }

  function onMessage(event) {
    const data = event.data;
    commandQueue = commandQueue.then(() => handleMessage(data)).catch((error) => reportError(data, error));
  }

  scope.addEventListener("message", onMessage);
  return {
    handleMessage,
    dispose() {
      scope.removeEventListener?.("message", onMessage);
      engine?.free?.();
      engine = null;
    },
  };
}

if (typeof self !== "undefined" && typeof self.postMessage === "function" && typeof document === "undefined") {
  createEightZChessWorkerRuntime(self);
}
