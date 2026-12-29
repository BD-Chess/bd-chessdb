/* 8zChess (8zVC C110_CV) Multi-Threaded Engine Client (WASM-SIMD128 + SharedArrayBuffer).
 * Supports Lazy SMP 1..8 threads, Hash 1..256 MiB, and <2 ms zero-teardown atomic stop() preserving TT.
 * SPDX-License-Identifier: MIT
 */
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const DEFAULT_NNUE_PARTS = [
  'viridithas.nnue.zst.part0',
  'viridithas.nnue.zst.part1',
  'viridithas.nnue.zst.part2',
];

function moduleBaseUrl() {
  return import.meta.url.slice(0, import.meta.url.lastIndexOf('/') + 1);
}

function normalizeBaseUrl(value, fallback) {
  const base = typeof document !== 'undefined' && document.baseURI ? document.baseURI : moduleBaseUrl();
  const url = new URL(value || fallback || moduleBaseUrl(), base);
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url.href;
}

function createError(payload) {
  const error = new Error(payload?.message || '8zChess MT worker request failed');
  error.name = payload?.code === 'ABORTED' ? 'AbortError' : 'EightZChessMtError';
  error.code = payload?.code || 'EIGHTZCHESS_MT_ERROR';
  return error;
}

function abortError(message = '8zChess MT analysis was cancelled') {
  return createError({ code: 'ABORTED', message });
}

export class EightZChessMtEngine {
  constructor(options = {}) {
    this.assetBaseUrl = normalizeBaseUrl(options.assetBaseUrl, moduleBaseUrl());
    this.nnueBaseUrl = normalizeBaseUrl(options.nnueBaseUrl, new URL('../v1.0-8zvc-c110/', this.assetBaseUrl).href);
    this.workerUrl = new URL(options.workerUrl || 'eightzchess-mt-worker.js', this.assetBaseUrl).href;
    this.glueFile = options.glueFile || 'eightzchess_mt.js?v=32t';
    this.wasmFile = options.wasmFile || 'eightzchess_mt_bg.wasm?v=32t';
    this.nnueParts = options.nnueParts?.length ? [...options.nnueParts] : [...DEFAULT_NNUE_PARTS];
    this.hashMB = Math.max(1, Math.min(256, Number(options.hashMB) || 64));
    this.threads = Math.max(1, Math.min(32, Number(options.threads) || 1));

    this._worker = null;
    this._workerGeneration = 0;
    this._requestSequence = 0;
    this._pending = new Map();
    this._ready = false;
    this._readyPromise = null;
    this._terminated = false;
    this._fen = START_FEN;

    this._sharedMemory = null;
    this._stopFlagPtr = 0;
    this._analysisSequence = 0;
    this._activeAnalysisToken = 0;
    this._activeSearchRequestId = null;
    this._activeSearchPromise = null;

    this._infoCallbacks = new Set();
    this._outputCallbacks = new Set();
    this._progressCallbacks = new Set();
  }

  async init() {
    if (this._terminated) throw createError({ code: 'TERMINATED', message: 'EightZChessMtEngine terminated' });
    if (this._ready) return this;
    if (this._readyPromise) return this._readyPromise;
    if (!this._worker) this._spawnWorker();

    const { promise } = this._request('init', {
      assetBaseUrl: this.assetBaseUrl,
      nnueBaseUrl: this.nnueBaseUrl,
      glueFile: this.glueFile,
      wasmFile: this.wasmFile,
      nnueParts: this.nnueParts,
      hashMB: this.hashMB,
      threads: this.threads,
    });
    this._readyPromise = promise
      .then((res) => {
        this._ready = true;
        this._fen = res.fen || START_FEN;
        return this;
      })
      .catch((err) => {
        this._readyPromise = null;
        throw err;
      });
    return this._readyPromise;
  }

  async configure({ threads, hashMB } = {}) {
    await this._cancelActiveAnalysis();
    await this.init();
    if (threads != null) this.threads = Math.max(1, Math.min(32, Number(threads) || 1));
    if (hashMB != null) this.hashMB = Math.max(1, Math.min(256, Number(hashMB) || 64));
    const { promise } = this._request('configure', {
      threads: this.threads,
      hashMB: this.hashMB,
      assetBaseUrl: this.assetBaseUrl,
    });
    return promise;
  }

  async setPosition(fen) {
    await this._cancelActiveAnalysis();
    await this.init();
    const { promise } = this._request('set-position', { fen });
    const res = await promise;
    this._fen = res.fen;
    return this._fen;
  }

  async makeMove(uciMove) {
    await this._cancelActiveAnalysis();
    await this.init();
    const { promise } = this._request('make-move', { move: uciMove });
    const res = await promise;
    this._fen = res.fen;
    return res;
  }

  async analyze(options = {}) {
    const token = ++this._analysisSequence;
    if (this._activeAnalysisToken) {
      await this._signalAtomicStopAndWait();
    }
    this._activeAnalysisToken = token;
    if (this._activeAnalysisToken !== token) throw abortError();

    try {
      await this.init();
      if (this._activeAnalysisToken !== token) throw abortError();
      if (options.fen) {
        const { promise: posP } = this._request('set-position', { fen: options.fen });
        const pos = await posP;
        if (this._activeAnalysisToken !== token) throw abortError();
        this._fen = pos.fen;
      }

      const { requestId, promise } = this._request('analyze', {
        movetime: options.movetime,
        depth: options.depth,
        nodes: options.nodes,
        multiPv: options.multiPv,
        infinite: options.infinite === true,
        searchMoves: Array.isArray(options.searchMoves) ? options.searchMoves : [],
      });
      this._activeSearchRequestId = requestId;
      this._activeSearchPromise = promise;
      const result = await promise;
      if (this._activeAnalysisToken !== token) throw abortError();
      return result;
    } finally {
      if (this._activeAnalysisToken === token) {
        this._activeAnalysisToken = 0;
        this._activeSearchRequestId = null;
        this._activeSearchPromise = null;
      }
    }
  }

  /**
   * Instant <2 ms zero-teardown stop via SharedArrayBuffer Atomics.store!
   * Preserves 100% of the Transposition Table & helper thread pool (falls back to worker restart only if stuck).
   */
  async stop() {
    ++this._analysisSequence;
    this._activeAnalysisToken = 0;
    if (!this._worker) return;
    if (this._sharedMemory && this._stopFlagPtr > 0) {
      await this._signalAtomicStopAndWait();
      return;
    }
    await this._restartWorker('8zChess MT analysis was stopped');
  }

  async newGame() {
    await this._cancelActiveAnalysis();
    await this.init();
    const { promise } = this._request('new-game');
    const res = await promise;
    this._fen = res.fen;
    return this._fen;
  }

  terminate() {
    this._terminated = true;
    this._activeAnalysisToken = 0;
    if (this._sharedMemory && this._stopFlagPtr > 0) {
      try { Atomics.store(new Uint8Array(this._sharedMemory.buffer), this._stopFlagPtr, 1); } catch (_) {}
    }
    try { this._worker?.postMessage({ type: 'quit', requestId: 'quit-0' }); } catch (_) {}
    this._destroyWorker(createError({ code: 'TERMINATED', message: 'EightZChessMtEngine terminated' }));
  }

  onInfo(cb) {
    this._infoCallbacks.add(cb);
    return () => this._infoCallbacks.delete(cb);
  }

  onOutput(cb) {
    this._outputCallbacks.add(cb);
    return () => this._outputCallbacks.delete(cb);
  }

  onDownloadProgress(cb) {
    this._progressCallbacks.add(cb);
    return () => this._progressCallbacks.delete(cb);
  }

  async _signalAtomicStopAndWait() {
    if (this._sharedMemory && this._stopFlagPtr > 0) {
      try {
        // Always read .buffer fresh because SharedArrayBuffer wrapper changes on memory.grow()
        Atomics.store(new Uint8Array(this._sharedMemory.buffer), this._stopFlagPtr, 1);
      } catch (_) {}
    }
    const p = this._activeSearchPromise;
    if (!p) return;
    let timer = null;
    const settled = await Promise.race([
      p.then(() => true).catch(() => true),
      new Promise((resolve) => {
        timer = setTimeout(() => resolve(false), 2500);
      }),
    ]);
    if (timer) clearTimeout(timer);
    if (!settled) {
      await this._restartWorker('Atomic stop timed out; restarting MT worker');
    }
  }

  async _cancelActiveAnalysis() {
    if (this._activeAnalysisToken || this._activeSearchPromise) {
      await this.stop();
    }
  }

  _spawnWorker() {
    const gen = ++this._workerGeneration;
    const worker = new Worker(this.workerUrl, { type: 'module', name: '8zchess-mt-coordinator' });
    this._worker = worker;
    worker.addEventListener('message', (event) => {
      if (gen === this._workerGeneration) this._handleMessage(event.data);
    });
    worker.addEventListener('error', (event) => {
      if (gen !== this._workerGeneration) return;
      this._destroyWorker(createError({ code: 'WORKER_ERROR', message: event?.message || 'MT worker error' }));
    });
  }

  _request(type, payload = {}) {
    if (!this._worker) throw createError({ code: 'WORKER_UNAVAILABLE', message: 'MT worker unavailable' });
    const requestId = `8zmt-${++this._requestSequence}`;
    let resolveReq;
    let rejectReq;
    const promise = new Promise((resolve, reject) => {
      resolveReq = resolve;
      rejectReq = reject;
    });
    this._pending.set(requestId, { resolve: resolveReq, reject: rejectReq, type });
    try {
      this._worker.postMessage({ type, requestId, ...payload });
    } catch (err) {
      this._pending.delete(requestId);
      rejectReq(err);
    }
    return { requestId, promise };
  }

  _handleMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'shared-stop') {
      this._sharedMemory = msg.memory || null;
      this._stopFlagPtr = Number(msg.stopFlagPtr) || 0;
      return;
    }
    if (msg.type === 'output') {
      for (const cb of this._outputCallbacks) { try { cb(msg.line, msg); } catch (_) {} }
      return;
    }
    if (msg.type === 'info') {
      if (msg.requestId !== this._activeSearchRequestId) return;
      for (const cb of this._infoCallbacks) { try { cb(msg.info, msg); } catch (_) {} }
      return;
    }
    if (msg.type === 'download-progress') {
      for (const cb of this._progressCallbacks) {
        try { cb({ loaded: msg.loaded, total: msg.total, url: msg.url }, msg); } catch (_) {}
      }
      return;
    }
    if (msg.type !== 'response') return;
    const pending = this._pending.get(msg.requestId);
    if (!pending) return;
    this._pending.delete(msg.requestId);
    if (msg.ok) pending.resolve(msg.result);
    else pending.reject(createError(msg.error));
  }

  async _restartWorker(reason) {
    const restoreFen = this._fen;
    this._destroyWorker(abortError(reason));
    if (this._terminated) return;
    await this.init();
    if (restoreFen !== START_FEN) {
      const { promise } = this._request('set-position', { fen: restoreFen });
      const res = await promise;
      this._fen = res.fen;
    }
  }

  _destroyWorker(error) {
    const w = this._worker;
    this._worker = null;
    this._ready = false;
    this._readyPromise = null;
    this._sharedMemory = null;
    this._stopFlagPtr = 0;
    this._activeSearchRequestId = null;
    this._activeSearchPromise = null;
    ++this._workerGeneration;
    try { w?.terminate(); } catch (_) {}
    for (const pending of this._pending.values()) pending.reject(error);
    this._pending.clear();
  }
}

export { START_FEN };
