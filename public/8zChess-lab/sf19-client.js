/* 8zChess LAB v1.9.5-lab — Unified 2-Tier Stockfish 19 Opponent Controller
 * Tier 1: OMEN LAB Native SF19 via http://127.0.0.1:18846/sf19 (isolated external UCI child process)
 * Tier 2: Browser WASM SF19 reusing existing /chess/vendor/stockfish-full/v19.0.1/ (0 B duplication!)
 * Strictly separated license boundary: 0 B of GPL code in 8zVC; Stockfish 19 runs externally under GPL-3.0-only.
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
import {
  OMEN_LAB_BRIDGE_URL,
  probeOmenBridge,
  OmenNativeEngine,
} from './omen-native-client.js?v=20261230-v195lab';
import { createAdaptiveStopController } from './time-manager.js?v=20261230-v192lab';

export const SF19_LICENSE_LABEL = 'Stockfish 19 external UCI · GPL-3.0';

const WASM_PRIMARY_BASE = '/chess/vendor/stockfish-full/v19.0.1/';
const WASM_FALLBACK_BASE = '/vendor/stockfish-full/v19.0.1/';
const SF19_MT_SCRIPT = 'stockfish-19.js?v=20261013-r9';
const SF19_ST_SCRIPT = 'stockfish-19-single.js?v=20261013-r9';
const WASM_TOTAL_BYTES = 99076105;
const INIT_TIMEOUT_MS = 45000;
const READY_SYNC_TIMEOUT_MS = 2500;
const MAX_MULTIPV = 10;
const UCI_MOVE_RE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

function clampInt(v, lo, hi) {
  const n = Math.trunc(Number(v));
  if (!Number.isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}

function getHardwareCores() {
  try {
    const c = Number(navigator?.hardwareConcurrency);
    if (Number.isFinite(c) && c >= 1) return Math.floor(c);
  } catch (_) {}
  return 2;
}

function isWasmMtSupported() {
  try {
    return Boolean(
      typeof window !== 'undefined' &&
      window.crossOriginIsolated === true &&
      typeof SharedArrayBuffer === 'function'
    );
  } catch (_) {
    return false;
  }
}

function createAbortError(message = 'Stockfish 19 search aborted') {
  const err = new Error(message);
  err.name = 'AbortError';
  err.code = 'ABORTED';
  return err;
}

export function formatSf19BackendLabel(rt) {
  if (rt?.backend === 'sf19-native') return `Stockfish 19 · Native ${rt.threads}T`;
  if (rt?.backend === 'sf19-wasm-mt') return `Stockfish 19 · WASM ${rt.threads}T`;
  if (rt?.backend === 'sf19-wasm-1t') return 'Stockfish 19 · WASM';
  if (rt?.omenSf19Available && rt?.sourceMode !== 'wasm') {
    return `Stockfish 19 · Native ${rt.threads || 8}T`;
  }
  if (rt?.crossOriginIsolated) {
    return `Stockfish 19 · WASM ${Math.min(8, rt.threads || 1)}T`;
  }
  return 'Stockfish 19 · WASM';
}

function parseSf19InfoLine(line) {
  if (typeof line !== 'string' || !line.startsWith('info ')) return null;
  const toks = line.trim().split(/\s+/);
  if (toks.length < 2 || toks[1] === 'string') return null;

  let depth = null;
  let selDepth = null;
  let multiPv = 1;
  let scoreCp = null;
  let mate = null;
  let bound = 'exact';
  let nodes = null;
  let nps = null;
  let timeMs = null;
  let pv = [];

  for (let i = 1; i < toks.length; ) {
    const t = toks[i];
    if (t === 'depth' && i + 1 < toks.length) {
      const v = parseInt(toks[i + 1], 10);
      if (Number.isFinite(v)) depth = v;
      i += 2;
    } else if (t === 'seldepth' && i + 1 < toks.length) {
      const v = parseInt(toks[i + 1], 10);
      if (Number.isFinite(v)) selDepth = v;
      i += 2;
    } else if (t === 'multipv' && i + 1 < toks.length) {
      const v = parseInt(toks[i + 1], 10);
      if (Number.isFinite(v) && v >= 1) multiPv = v;
      i += 2;
    } else if (t === 'score' && i + 2 < toks.length) {
      const kind = toks[i + 1];
      const v = parseInt(toks[i + 2], 10);
      if (Number.isFinite(v)) {
        if (kind === 'cp') { scoreCp = v; mate = null; }
        else if (kind === 'mate') { mate = v; scoreCp = null; }
      }
      i += 3;
      if (i < toks.length && (toks[i] === 'lowerbound' || toks[i] === 'upperbound')) {
        bound = toks[i] === 'lowerbound' ? 'lower' : 'upper';
        i += 1;
      }
    } else if (t === 'nodes' && i + 1 < toks.length) {
      const v = parseInt(toks[i + 1], 10);
      if (Number.isFinite(v)) nodes = v;
      i += 2;
    } else if (t === 'nps' && i + 1 < toks.length) {
      const v = parseInt(toks[i + 1], 10);
      if (Number.isFinite(v)) nps = v;
      i += 2;
    } else if (t === 'time' && i + 1 < toks.length) {
      const v = parseInt(toks[i + 1], 10);
      if (Number.isFinite(v)) timeMs = v;
      i += 2;
    } else if (t === 'pv') {
      pv = toks.slice(i + 1).filter((m) => UCI_MOVE_RE.test(m));
      break;
    } else {
      i += 1;
    }
  }

  if (depth === null && !pv.length && scoreCp === null && mate === null) return null;
  return {
    multiPv,
    depth: depth || 0,
    selDepth: selDepth || 0,
    scoreCp,
    mate,
    bound,
    nodes: nodes || 0,
    nps: nps || 0,
    timeMs: timeMs || 0,
    pv,
    raw: line.trim(),
  };
}

export class Sf19WasmEngine {
  constructor({ threads = 1, hashMB = 64, onProgress = null } = {}) {
    this.worker = null;
    this.mt = false;
    this.scriptUrl = null;
    this.threads = Math.max(1, Number(threads) || 1);
    this.hashMB = Math.max(16, Number(hashMB) || 64);
    this.ready = false;

    this._pos = { fen: START_FEN, historyUci: [], customStart: false };
    this._lastMultiPv = 1;
    this._waiters = [];
    this._infoCbs = new Set();
    this._progressCbs = new Set();
    if (typeof onProgress === 'function') this._progressCbs.add(onProgress);

    this._searchSeq = 0;
    this._active = null;
  }

  onInfo(cb) {
    if (typeof cb !== 'function') return () => {};
    this._infoCbs.add(cb);
    return () => this._infoCbs.delete(cb);
  }

  onDownloadProgress(cb) {
    if (typeof cb !== 'function') return () => {};
    this._progressCbs.add(cb);
    return () => this._progressCbs.delete(cb);
  }

  _emitProgress(loaded, total = WASM_TOTAL_BYTES) {
    const p = { loaded: Number(loaded) || 0, total: Number(total) || WASM_TOTAL_BYTES };
    for (const cb of this._progressCbs) {
      try { cb(p); } catch (_) {}
    }
  }

  _spawnWorker(url, mt) {
    const worker = new Worker(url);
    this.worker = worker;
    this.mt = mt;
    this.scriptUrl = url;
    this._waiters = [];
    this._active = null;

    worker.addEventListener('message', (ev) => {
      const d = ev.data;
      if (d && typeof d === 'object' && d.type === 'chessbest-engine-progress') {
        this._emitProgress(d.loaded, WASM_TOTAL_BYTES);
        return;
      }
      if (typeof d === 'string') this._onLine(d);
    });

    worker.addEventListener('error', (ev) => {
      const err = new Error(ev?.message || 'SF19 WASM worker error');
      err.name = 'WorkerError';
      const waiters = this._waiters.splice(0);
      for (const w of waiters) {
        clearTimeout(w.timer);
        w.reject(err);
      }
      if (this._active) {
        const act = this._active;
        this._active = null;
        act.reject(err);
      }
    });

    if (typeof MessageChannel === 'function') {
      try {
        const ch = new MessageChannel();
        ch.port1.onmessage = (ev) => {
          const d = ev.data;
          if (!d || typeof d !== 'object') return;
          if (d.loaded != null) {
            this._emitProgress(d.loaded, d.total || WASM_TOTAL_BYTES);
          } else if (d.type === 'chessbest-engine-progress') {
            this._emitProgress(d.loaded, WASM_TOTAL_BYTES);
          }
        };
        worker.postMessage({ progressPort: ch.port2 }, [ch.port2]);
      } catch (_) {}
    }
  }

  _killWorker() {
    if (this.worker) {
      try { this.worker.terminate(); } catch (_) {}
    }
    this.worker = null;
    this.ready = false;
    const waiters = this._waiters.splice(0);
    for (const w of waiters) {
      clearTimeout(w.timer);
      w.reject(new Error('SF19 worker terminated'));
    }
    if (this._active) {
      const act = this._active;
      this._active = null;
      act.reject(createAbortError());
    }
  }

  _send(cmd) {
    if (!this.worker) throw new Error('SF19 WASM worker not initialized');
    this.worker.postMessage(String(cmd));
  }

  _waitLine(pred, timeoutMs) {
    return new Promise((resolve, reject) => {
      const entry = { pred, resolve, reject, timer: null };
      entry.timer = setTimeout(() => {
        const idx = this._waiters.indexOf(entry);
        if (idx >= 0) this._waiters.splice(idx, 1);
        reject(new Error(`SF19 UCI wait timeout (${timeoutMs} ms)`));
      }, timeoutMs);
      this._waiters.push(entry);
    });
  }

  _onLine(rawLine) {
    const line = String(rawLine || '').trim();
    if (!line) return;

    for (let i = this._waiters.length - 1; i >= 0; i--) {
      const w = this._waiters[i];
      if (w.pred(line)) {
        clearTimeout(w.timer);
        this._waiters.splice(i, 1);
        w.resolve(line);
      }
    }

    if (line.startsWith('info ')) {
      const info = parseSf19InfoLine(line);
      if (info) {
        if (this._active && info.pv.length) {
          this._active.lines.set(info.multiPv || 1, info);
          if (info.depth > this._active.maxDepth) this._active.maxDepth = info.depth;
          if (info.nodes > this._active.maxNodes) this._active.maxNodes = info.nodes;
        }
        for (const cb of this._infoCbs) {
          try { cb(info); } catch (_) {}
        }
      }
      return;
    }

    if (line.startsWith('bestmove ')) {
      const toks = line.split(/\s+/);
      const bestMove = toks[1] && toks[1] !== '(none)' ? toks[1] : null;
      const act = this._active;
      if (act && act.seq === this._searchSeq) {
        this._active = null;
        const lines = [...act.lines.values()].sort((a, b) => a.multiPv - b.multiPv);
        const primary = lines.find((l) => l.multiPv === 1) || null;
        act.resolve({
          bestMove: bestMove || primary?.pv?.[0] || null,
          scoreCp: primary?.scoreCp ?? null,
          mate: primary?.mate ?? null,
          depth: primary?.depth || act.maxDepth,
          nodes: Math.max(primary?.nodes || 0, act.maxNodes),
          lines,
          fen: this._pos.fen,
        });
      }
    }
  }

  async init() {
    if (this.ready && this.worker) return this;
    const canMt = isWasmMtSupported();
    const candidates = canMt
      ? [
          { url: WASM_PRIMARY_BASE + SF19_MT_SCRIPT, mt: true },
          { url: WASM_PRIMARY_BASE + SF19_ST_SCRIPT, mt: false },
          { url: WASM_FALLBACK_BASE + SF19_MT_SCRIPT, mt: true },
          { url: WASM_FALLBACK_BASE + SF19_ST_SCRIPT, mt: false },
        ]
      : [
          { url: WASM_PRIMARY_BASE + SF19_ST_SCRIPT, mt: false },
          { url: WASM_FALLBACK_BASE + SF19_ST_SCRIPT, mt: false },
        ];

    let lastErr = null;
    for (const cand of candidates) {
      try {
        this._killWorker();
        this._spawnWorker(cand.url, cand.mt);
        this._send('uci');
        await this._waitLine((l) => l === 'uciok', INIT_TIMEOUT_MS);
        this.mt = cand.mt;
        const hw = getHardwareCores();
        const maxT = this.mt ? Math.min(8, hw) : 1;
        const maxH = this.mt ? 256 : 64;
        this.threads = clampInt(this.threads, 1, maxT);
        this.hashMB = clampInt(this.hashMB, 16, maxH);
        if (this.mt) this._send(`setoption name Threads value ${this.threads}`);
        this._send(`setoption name Hash value ${this.hashMB}`);
        this._send('isready');
        await this._waitLine((l) => l === 'readyok', INIT_TIMEOUT_MS);
        this.ready = true;
        return this;
      } catch (err) {
        lastErr = err;
        this._killWorker();
      }
    }
    throw lastErr || new Error('Stockfish 19 WASM initialization failed');
  }

  async configure({ threads, hashMB } = {}) {
    const hw = getHardwareCores();
    const maxT = this.mt ? Math.min(8, hw) : 1;
    const maxH = this.mt ? 256 : 64;
    if (threads != null) this.threads = clampInt(threads, 1, maxT);
    if (hashMB != null) this.hashMB = clampInt(hashMB, 16, maxH);
    if (!this.ready || !this.worker) return;
    if (this.mt) this._send(`setoption name Threads value ${this.threads}`);
    this._send(`setoption name Hash value ${this.hashMB}`);
    await this._syncReady();
  }

  setPositionContext({ fen = START_FEN, historyUci = [], customStart = false } = {}) {
    this._pos = {
      fen: String(fen || START_FEN).trim(),
      historyUci: Array.isArray(historyUci) ? historyUci.slice() : [],
      customStart: Boolean(customStart),
    };
  }

  _positionCommand() {
    const ctx = this._pos || { fen: START_FEN, historyUci: [], customStart: false };
    if (!ctx.customStart && Array.isArray(ctx.historyUci) && ctx.historyUci.length > 0 && ctx.historyUci.length <= 240) {
      return `position startpos moves ${ctx.historyUci.join(' ')}`;
    }
    if (!ctx.customStart && (!ctx.fen || ctx.fen === START_FEN)) {
      return 'position startpos';
    }
    return `position fen ${ctx.fen}`;
  }

  _buildGo(options = {}) {
    const parts = ['go'];
    if (options.infinite) {
      parts.push('infinite');
    } else if (options.nodes > 0) {
      parts.push('nodes', String(Math.floor(options.nodes)));
    } else if (options.depth > 0) {
      parts.push('depth', String(Math.floor(options.depth)));
    } else if (options.wtime != null || options.btime != null) {
      if (options.wtime != null) parts.push('wtime', String(Math.max(100, Math.floor(options.wtime))));
      if (options.btime != null) parts.push('btime', String(Math.max(100, Math.floor(options.btime))));
      if (options.winc != null) parts.push('winc', String(Math.max(0, Math.floor(options.winc))));
      if (options.binc != null) parts.push('binc', String(Math.max(0, Math.floor(options.binc))));
      if (options.movestogo != null) parts.push('movestogo', String(Math.max(1, Math.floor(options.movestogo))));
    } else {
      parts.push('movetime', String(Math.max(50, Math.floor(options.movetime || 1000))));
    }
    const sm = options.searchMoves || options.searchmoves;
    if (Array.isArray(sm) && sm.length) {
      const clean = sm.map((m) => String(m).trim().toLowerCase()).filter((m) => UCI_MOVE_RE.test(m));
      if (clean.length) parts.push('searchmoves', ...clean);
    }
    return parts.join(' ');
  }

  async _syncReady() {
    if (!this.worker) return;
    try {
      this._send('isready');
      await this._waitLine((l) => l === 'readyok', READY_SYNC_TIMEOUT_MS);
    } catch (_) {}
  }

  async newGame() {
    if (!this.ready || !this.worker) return;
    await this.stop();
    this._pos = { fen: START_FEN, historyUci: [], customStart: false };
    this._send('ucinewgame');
    await this._syncReady();
  }

  async stop() {
    this._searchSeq++;
    const act = this._active;
    this._active = null;
    if (this.worker) {
      try { this._send('stop'); } catch (_) {}
    }
    if (act) {
      act.reject(createAbortError());
    }
  }

  async analyze(options = {}) {
    if (!this.ready) await this.init();
    if (this._active) await this.stop();
    await this._syncReady();

    const mySeq = ++this._searchSeq;
    const multiPv = clampInt(options.multiPv || 1, 1, MAX_MULTIPV);
    if (multiPv !== this._lastMultiPv) {
      this._send(`setoption name MultiPV value ${multiPv}`);
      this._lastMultiPv = multiPv;
    }

    this._send(this._positionCommand());
    const goCmd = this._buildGo(options);

    return new Promise((resolve, reject) => {
      this._active = {
        seq: mySeq,
        resolve,
        reject,
        lines: new Map(),
        maxDepth: 0,
        maxNodes: 0,
      };
      this._send(goCmd);
    });
  }

  terminate() {
    this._killWorker();
  }
}

export class Sf19EngineController {
  constructor({
    onStatus,
    onProgress,
    sourceMode = 'auto',
    wasmThreads = null,
    wasmHashMB = 64,
    omenThreads = 8,
    omenHashMB = 256,
    initialLabHealth = null,
  } = {}) {
    this.onStatus = typeof onStatus === 'function' ? onStatus : () => {};
    this.onProgress = typeof onProgress === 'function' ? onProgress : () => {};

    this.sourceMode = sourceMode === 'wasm' ? 'wasm' : 'auto';
    const hw = getHardwareCores();
    this.wasmThreads = wasmThreads != null
      ? clampInt(wasmThreads, 1, Math.min(8, hw))
      : (isWasmMtSupported() ? Math.max(1, Math.min(4, Math.floor(hw / 2))) : 1);
    this.wasmHashMB = clampInt(wasmHashMB, 16, 256);
    this.omenThreads = clampInt(omenThreads, 1, 64);
    this.omenHashMB = clampInt(omenHashMB, 16, 1024);

    this.labHealth = initialLabHealth || null;
    this.omenSf19Available = Boolean(initialLabHealth?.labBridge && initialLabHealth?.sf19Available);

    this.backend = null; // 'sf19-native' | 'sf19-wasm-mt' | 'sf19-wasm-1t'
    this.engine = null;
    this.ready = false;
    this.threads = this.omenSf19Available && this.sourceMode !== 'wasm' ? this.omenThreads : this.wasmThreads;
    this.hashMB = this.omenSf19Available && this.sourceMode !== 'wasm' ? this.omenHashMB : this.wasmHashMB;

    this.initPromise = null;
    this.opSeq = 0;
    this._searching = false;
  }

  getRuntimeInfo() {
    const coi = isWasmMtSupported();
    const hw = getHardwareCores();
    if (this.backend === 'sf19-native') {
      return {
        backend: 'sf19-native',
        simd: 'AVX2/Universal',
        threads: this.omenThreads,
        maxThreads: Math.max(1, Math.min(64, Number(this.labHealth?.maxThreads) || 24)),
        hashMB: this.omenHashMB,
        maxHashMB: Math.max(16, Math.min(4096, Number(this.labHealth?.maxHashMB) || 1024)),
        crossOriginIsolated: coi,
        omenSf19Available: this.omenSf19Available,
        sourceMode: this.sourceMode,
        license: SF19_LICENSE_LABEL,
      };
    }
    if (this.backend === 'sf19-wasm-mt') {
      const maxT = Math.min(8, hw);
      return {
        backend: 'sf19-wasm-mt',
        simd: 'WASM-SIMD128',
        threads: clampInt(this.wasmThreads, 1, maxT),
        maxThreads: maxT,
        hashMB: clampInt(this.wasmHashMB, 16, 256),
        maxHashMB: 256,
        crossOriginIsolated: coi,
        omenSf19Available: this.omenSf19Available,
        sourceMode: this.sourceMode,
        license: SF19_LICENSE_LABEL,
      };
    }
    if (this.backend === 'sf19-wasm-1t') {
      return {
        backend: 'sf19-wasm-1t',
        simd: 'WASM',
        threads: 1,
        maxThreads: 1,
        hashMB: clampInt(this.wasmHashMB, 16, 64),
        maxHashMB: 64,
        crossOriginIsolated: coi,
        omenSf19Available: this.omenSf19Available,
        sourceMode: this.sourceMode,
        license: SF19_LICENSE_LABEL,
      };
    }
    const preferNative = this.sourceMode !== 'wasm' && this.omenSf19Available;
    return {
      backend: null,
      simd: preferNative ? 'AVX2/Universal' : 'WASM',
      threads: preferNative ? this.omenThreads : (coi ? Math.min(8, this.wasmThreads) : 1),
      maxThreads: preferNative ? Math.max(1, Math.min(64, Number(this.labHealth?.maxThreads) || 24)) : (coi ? Math.min(8, hw) : 1),
      hashMB: preferNative ? this.omenHashMB : clampInt(this.wasmHashMB, 16, coi ? 256 : 64),
      maxHashMB: preferNative ? 1024 : (coi ? 256 : 64),
      crossOriginIsolated: coi,
      omenSf19Available: this.omenSf19Available,
      sourceMode: this.sourceMode,
      license: SF19_LICENSE_LABEL,
    };
  }

  _emitStatus(stateName, extra = {}) {
    this.onStatus({
      state: stateName,
      ready: stateName === 'ready',
      runtime: this.getRuntimeInfo(),
      ...extra,
    });
  }

  syncLabBridge(labHealth) {
    this.labHealth = labHealth && labHealth.labBridge ? labHealth : null;
    this.omenSf19Available = Boolean(this.labHealth?.sf19Available);
    if (!this.ready) {
      this.threads = this.omenSf19Available && this.sourceMode !== 'wasm' ? this.omenThreads : this.wasmThreads;
      this.hashMB = this.omenSf19Available && this.sourceMode !== 'wasm' ? this.omenHashMB : this.wasmHashMB;
    }
    return this.omenSf19Available;
  }

  async _createNativeEngine(labHealth) {
    const maxT = Math.max(1, Math.min(64, Number(labHealth?.maxThreads) || 24));
    const maxH = Math.max(16, Math.min(4096, Number(labHealth?.maxHashMB) || 1024));
    const t = clampInt(this.omenThreads, 1, maxT);
    const h = clampInt(this.omenHashMB, 16, maxH);
    const eng = new OmenNativeEngine({
      baseUrl: `${OMEN_LAB_BRIDGE_URL}/sf19`,
      engineId: 'sf19',
      initialHealth: labHealth,
      threads: t,
      hashMB: h,
    });
    await eng.init();
    this.backend = 'sf19-native';
    this.omenSf19Available = true;
    this.omenThreads = eng.threads;
    this.omenHashMB = eng.hashMB;
    this.threads = eng.threads;
    this.hashMB = eng.hashMB;
    return eng;
  }

  async _createWasmEngine() {
    this._emitStatus('downloading');
    const hw = getHardwareCores();
    const t = isWasmMtSupported() ? clampInt(this.wasmThreads, 1, Math.min(8, hw)) : 1;
    const h = clampInt(this.wasmHashMB, 16, isWasmMtSupported() ? 256 : 64);
    const eng = new Sf19WasmEngine({
      threads: t,
      hashMB: h,
      onProgress: (p) => this.onProgress(p),
    });
    await eng.init();
    this.backend = eng.mt ? 'sf19-wasm-mt' : 'sf19-wasm-1t';
    this.wasmThreads = eng.threads;
    this.wasmHashMB = eng.hashMB;
    this.threads = eng.threads;
    this.hashMB = eng.hashMB;
    return eng;
  }

  async init() {
    if (this.ready && this.engine) return this.engine;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        if (this.sourceMode !== 'wasm') {
          let health = this.labHealth;
          if (!health) {
            health = await probeOmenBridge({ baseUrl: OMEN_LAB_BRIDGE_URL, timeoutMs: 700 });
            if (health?.labBridge) this.labHealth = health;
          }
          this.omenSf19Available = Boolean(health?.labBridge && health?.sf19Available);
          if (this.omenSf19Available) {
            try {
              this.engine = await this._createNativeEngine(health);
              this.ready = true;
              this._emitStatus('ready');
              return this.engine;
            } catch (_) {
              this.omenSf19Available = false;
            }
          }
        }

        this.engine = await this._createWasmEngine();
        this.ready = true;
        this._emitStatus('ready');
        return this.engine;
      } catch (err) {
        this.ready = false;
        this.initPromise = null;
        this._emitStatus('error', { error: err?.message || String(err) });
        throw err;
      }
    })();

    return this.initPromise;
  }

  async _disposeCurrent() {
    this.opSeq++;
    this._searching = false;
    const old = this.engine;
    this.engine = null;
    this.backend = null;
    this.ready = false;
    this.initPromise = null;
    if (old) {
      try { await old.stop(); } catch (_) {}
      try { old.terminate(); } catch (_) {}
    }
  }

  async setSourceMode(mode) {
    const next = mode === 'wasm' ? 'wasm' : 'auto';
    if (this.sourceMode === next) return this.getRuntimeInfo();
    this.sourceMode = next;
    if (this.ready || this.engine) {
      await this._disposeCurrent();
    }
    return this.getRuntimeInfo();
  }

  async configure({ threads, hashMB } = {}) {
    if (this.backend === 'sf19-native' || (!this.backend && this.omenSf19Available && this.sourceMode !== 'wasm')) {
      const maxT = Math.max(1, Math.min(64, Number(this.labHealth?.maxThreads) || 24));
      const maxH = Math.max(16, Math.min(4096, Number(this.labHealth?.maxHashMB) || 1024));
      if (threads != null) this.omenThreads = clampInt(threads, 1, maxT);
      if (hashMB != null) this.omenHashMB = clampInt(hashMB, 16, maxH);
      this.threads = this.omenThreads;
      this.hashMB = this.omenHashMB;
      if (this.engine && this.ready) {
        await this.stop();
        await this.engine.configure({ threads: this.omenThreads, hashMB: this.omenHashMB });
      }
    } else {
      const hw = getHardwareCores();
      const maxT = isWasmMtSupported() ? Math.min(8, hw) : 1;
      const maxH = isWasmMtSupported() ? 256 : 64;
      if (threads != null) this.wasmThreads = clampInt(threads, 1, maxT);
      if (hashMB != null) this.wasmHashMB = clampInt(hashMB, 16, maxH);
      this.threads = this.wasmThreads;
      this.hashMB = this.wasmHashMB;
      if (this.engine && this.ready) {
        await this.stop();
        await this.engine.configure({ threads: this.wasmThreads, hashMB: this.wasmHashMB });
      }
    }
    return this.getRuntimeInfo();
  }

  async stop() {
    this.opSeq++;
    if (!this.engine || !this._searching) return;
    this._searching = false;
    try {
      await this.engine.stop();
    } catch (_) {}
  }

  async newGame() {
    this.opSeq++;
    if (!this.engine || !this.ready) return;
    try {
      await this.engine.newGame();
    } catch (_) {}
  }

  terminate() {
    this._disposeCurrent().catch(() => {});
  }

  _buildSnapshot(fen, lineMap, depth, nodes, nps, elapsedMs) {
    const sideToMove = fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const rawLines = [...lineMap.values()].sort((a, b) => (a.multiPv || 1) - (b.multiPv || 1));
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
    wtime = null,
    btime = null,
    winc = null,
    binc = null,
    movestogo = null,
    adaptiveBudget = null,
    searchMoves = [],
    onSnapshot = null,
  }) {
    const mySeq = ++this.opSeq;
    const eng = await this.init();
    if (mySeq !== this.opSeq) return { aborted: true };

    if (this._searching) {
      this._searching = false;
      await eng.stop();
    }
    if (mySeq !== this.opSeq) return { aborted: true };

    eng.setPositionContext({ fen, historyUci, customStart });

    const t0 = performance.now();
    const lineMap = new Map();
    let bestDepth = 0;
    let bestNodes = 0;
    let bestNps = 0;
    let latestSnap = null;

    const useUciClock = !infinite && !(depth > 0) && (wtime != null || btime != null);
    const useAdaptive = !useUciClock && !infinite && !(depth > 0) && Boolean(adaptiveBudget && adaptiveBudget.maxMs > 0);
    const stopCtrl = useAdaptive ? createAdaptiveStopController({ budget: adaptiveBudget }) : null;

    let stoppedByGuard = false;
    let guardTimer = null;
    let adaptiveInterval = null;

    const triggerGracefulStop = () => {
      if (stoppedByGuard || mySeq !== this.opSeq) return;
      stoppedByGuard = true;
      if (adaptiveInterval) { clearInterval(adaptiveInterval); adaptiveInterval = null; }
      if (guardTimer) { clearTimeout(guardTimer); guardTimer = null; }
      try { eng.stop(); } catch (_) {}
    };

    const offInfo = eng.onInfo((info) => {
      if (mySeq !== this.opSeq) return;
      if (!info || !Array.isArray(info.pv) || !info.pv.length) return;
      const pvRank = info.multiPv || 1;
      if (pvRank > multiPv) return;
      if (info.depth > bestDepth && pvRank === 1) bestDepth = info.depth;
      bestNodes = Math.max(bestNodes, info.nodes || 0);
      if (info.nps) bestNps = info.nps;
      lineMap.set(pvRank, info);
      const elapsedMs = performance.now() - t0;
      const snap = this._buildSnapshot(
        fen,
        lineMap,
        Math.max(bestDepth, info.depth || 0),
        bestNodes,
        bestNps,
        elapsedMs
      );
      if (snap) {
        latestSnap = snap;
        if (onSnapshot) onSnapshot(snap);
        if (stopCtrl && !stoppedByGuard) {
          const dec = stopCtrl.evaluateSnapshot(snap, elapsedMs);
          if (dec.stop) triggerGracefulStop();
        }
      }
    });

    try {
      const searchOpts = { fen, multiPv, searchMoves };
      if (infinite) {
        searchOpts.infinite = true;
      } else if (depth > 0) {
        searchOpts.depth = depth;
      } else if (useUciClock) {
        if (wtime != null) searchOpts.wtime = wtime;
        if (btime != null) searchOpts.btime = btime;
        if (winc != null) searchOpts.winc = winc;
        if (binc != null) searchOpts.binc = binc;
        if (movestogo != null) searchOpts.movestogo = movestogo;
        const stm = fen.split(' ')[1] === 'b' ? 'b' : 'w';
        const remForStm = stm === 'w' ? (wtime ?? 60000) : (btime ?? 60000);
        const hardGuardMs = Math.max(800, Math.round(remForStm - 250));
        guardTimer = setTimeout(triggerGracefulStop, hardGuardMs);
      } else if (useAdaptive) {
        searchOpts.movetime = Math.max(60, Math.round(adaptiveBudget.maxMs));
        adaptiveInterval = setInterval(() => {
          if (mySeq !== this.opSeq || stoppedByGuard) {
            clearInterval(adaptiveInterval);
            adaptiveInterval = null;
            return;
          }
          const dec = stopCtrl.checkTimer(performance.now() - t0);
          if (dec.stop) triggerGracefulStop();
        }, 120);
      } else {
        searchOpts.movetime = Math.max(50, movetime);
      }

      this._searching = true;
      const res = await eng.analyze(searchOpts);
      this._searching = false;
      if (adaptiveInterval) { clearInterval(adaptiveInterval); adaptiveInterval = null; }
      if (guardTimer) { clearTimeout(guardTimer); guardTimer = null; }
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

      let snap = this._buildSnapshot(fen, lineMap, finalDepth, finalNodes, bestNps, elapsedMs) || latestSnap;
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
      if (adaptiveInterval) { clearInterval(adaptiveInterval); adaptiveInterval = null; }
      if (guardTimer) { clearTimeout(guardTimer); guardTimer = null; }
      if (stoppedByGuard && mySeq === this.opSeq) {
        this._searching = false;
        return {
          aborted: false,
          bestMove: latestSnap?.lines?.[0]?.uciMove || null,
          snapshot: latestSnap,
        };
      }
      if (err?.name === 'AbortError' || err?.code === 'ABORTED' || mySeq !== this.opSeq) {
        return { aborted: true };
      }
      if (this.backend === 'sf19-native') {
        this.omenSf19Available = false;
        await this._disposeCurrent();
        this.engine = await this._createWasmEngine();
        this.ready = true;
        this._emitStatus('ready');
        return this.search({
          fen,
          historyUci,
          customStart,
          multiPv,
          movetime,
          depth,
          infinite,
          wtime,
          btime,
          winc,
          binc,
          movestogo,
          adaptiveBudget,
          searchMoves,
          onSnapshot,
        });
      }
      throw err;
    } finally {
      if (adaptiveInterval) { clearInterval(adaptiveInterval); adaptiveInterval = null; }
      if (guardTimer) { clearTimeout(guardTimer); guardTimer = null; }
      if (mySeq === this.opSeq) this._searching = false;
      offInfo();
    }
  }
}
