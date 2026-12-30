/* 8zChess LAB Web PWA — Optional Local OMEN Native Turbo Bridge Client (LAB :18846 -> PROD :18845)
 * Speaks exact SSE POST /search, POST /configure, POST /newgame, POST /stop, GET /health contract.
 * Supports isolated external UCI Stockfish 19 via LAB bridge (:18846/sf19) with clean fallback to :18845 + WASM.
 * Silent 450ms probe with zero console errors when offline; cleanly falls back to browser WASM.
 * SPDX-License-Identifier: MIT
 */

export const OMEN_LAB_BRIDGE_URL = 'http://127.0.0.1:18846';
export const OMEN_PROD_BRIDGE_URL = 'http://127.0.0.1:18845';
export const OMEN_BRIDGE_URL = OMEN_LAB_BRIDGE_URL;
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function createAbortError(message = 'OMEN Native search aborted') {
  const err = new Error(message);
  err.name = 'AbortError';
  err.code = 'ABORTED';
  return err;
}

/**
 * Silently probes http://127.0.0.1:18845/health within timeoutMs (default 400 ms).
 * Returns health JSON object if ready, or null if unreachable / offline.
 */
export async function probeOmenBridge({
  baseUrl = OMEN_BRIDGE_URL,
  timeoutMs = 400,
  fetchImpl = typeof fetch === 'function' ? fetch : null,
} = {}) {
  if (!fetchImpl) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), Math.max(100, timeoutMs));
  try {
    const res = await fetchImpl(`${baseUrl}/health`, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || data.ok !== true || data.nnueLoaded === false) return null;
    return data;
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Silently probes LAB bridge (127.0.0.1:18846, 8zVC + SF19) first,
 * falling back to PROD bridge (127.0.0.1:18845, 8zVC only).
 * Returns { baseUrl, health } or null if neither is reachable.
 */
export async function probeBestOmenBridge({
  timeoutMs = 450,
  fetchImpl = typeof fetch === 'function' ? fetch : null,
} = {}) {
  const labHealth = await probeOmenBridge({
    baseUrl: OMEN_LAB_BRIDGE_URL,
    timeoutMs,
    fetchImpl,
  });
  if (labHealth) {
    return { baseUrl: OMEN_LAB_BRIDGE_URL, health: labHealth };
  }
  const prodHealth = await probeOmenBridge({
    baseUrl: OMEN_PROD_BRIDGE_URL,
    timeoutMs,
    fetchImpl,
  });
  if (prodHealth) {
    return { baseUrl: OMEN_PROD_BRIDGE_URL, health: prodHealth };
  }
  return null;
}

/**
 * Parses a single SSE event block (`event: ...\ndata: ...`) into { event, data }.
 */
export function parseSseBlock(block) {
  let eventType = 'message';
  const dataLines = [];
  for (const rawLine of block.split(/\r?\n/)) {
    if (!rawLine || rawLine.startsWith(':')) continue;
    if (rawLine.startsWith('event:')) {
      eventType = rawLine.slice(6).trim();
    } else if (rawLine.startsWith('data:')) {
      dataLines.push(rawLine.slice(5).trimStart());
    }
  }
  if (!dataLines.length) return null;
  const rawData = dataLines.join('\n');
  try {
    return { event: eventType, data: JSON.parse(rawData) };
  } catch (_) {
    return null;
  }
}

export class OmenNativeEngine {
  constructor(options = {}) {
    this.baseUrl = (options.baseUrl || OMEN_BRIDGE_URL).replace(/\/+$/, '');
    this.engineId = options.engineId === 'sf19' || options.engineId === '8zvc' ? options.engineId : null;
    this.fetchImpl = options.fetchImpl || ((...a) => fetch(...a));
    this.health = options.initialHealth || null;
    this.threads = Math.max(1, Math.min(this.maxThreads, Number(options.threads) || 8));
    this.hashMB = Math.max(16, Math.min(this.maxHashMB, Number(options.hashMB) || 256));

    this._positionCtx = { fen: START_FEN, startpos: true, moves: [] };
    this._activeAbort = null;
    this._searchSeq = 0;
    this._infoCallbacks = new Set();
    this._outputCallbacks = new Set();
    this._progressCallbacks = new Set();
  }

  _withEngine(body) {
    return this.engineId ? { ...body, engine: this.engineId } : body;
  }

  get maxThreads() {
    return Math.max(1, Math.min(64, Number(this.health?.maxThreads) || 12));
  }

  get maxHashMB() {
    return Math.max(16, Math.min(4096, Number(this.health?.maxHashMB) || 1024));
  }

  async init() {
    if (!this.health) {
      this.health = await probeOmenBridge({
        baseUrl: this.baseUrl,
        timeoutMs: 800,
        fetchImpl: this.fetchImpl,
      });
    }
    if (!this.health) {
      throw new Error('OMEN Native Turbo bridge not reachable');
    }
    await this.configure({ threads: this.threads, hashMB: this.hashMB });
    return this;
  }

  async configure({ threads, hashMB, clearHash = false } = {}) {
    if (threads != null) this.threads = Math.max(1, Math.min(this.maxThreads, Number(threads) || 1));
    if (hashMB != null) this.hashMB = Math.max(16, Math.min(this.maxHashMB, Number(hashMB) || 256));
    const res = await this.fetchImpl(`${this.baseUrl}/configure`, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(this._withEngine({
        threads: this.threads,
        hashMB: this.hashMB,
        clearHash: Boolean(clearHash),
      })),
    });
    if (!res.ok) throw new Error(`OMEN /configure failed (${res.status})`);
    const data = await res.json();
    if (data && typeof data === 'object') {
      this.health = data;
      if (data.threads) this.threads = data.threads;
      if (data.hashMB) this.hashMB = data.hashMB;
    }
    return data;
  }

  setPositionContext({ fen = START_FEN, historyUci = [], customStart = false } = {}) {
    if (!customStart && Array.isArray(historyUci) && historyUci.length > 0 && historyUci.length <= 240) {
      this._positionCtx = { fen, startpos: true, moves: historyUci.slice() };
    } else if (!customStart && fen === START_FEN) {
      this._positionCtx = { fen: START_FEN, startpos: true, moves: [] };
    } else {
      this._positionCtx = { fen, startpos: false, moves: [] };
    }
  }

  async setPosition(fen) {
    this._positionCtx = { fen: String(fen || START_FEN).trim(), startpos: false, moves: [] };
    return this._positionCtx.fen;
  }

  async makeMove(uciMove) {
    const m = String(uciMove || '').trim().toLowerCase();
    if (m) this._positionCtx.moves = [...(this._positionCtx.moves || []), m];
    return { move: m, fen: this._positionCtx.fen };
  }

  async newGame() {
    await this.stop();
    this._positionCtx = { fen: START_FEN, startpos: true, moves: [] };
    try {
      const res = await this.fetchImpl(`${this.baseUrl}/newgame`, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this._withEngine({})),
      });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object') this.health = data;
      }
    } catch (_) {}
    return START_FEN;
  }

  async stop() {
    this._searchSeq++;
    const ctrl = this._activeAbort;
    this._activeAbort = null;
    if (ctrl) {
      try { ctrl.abort(); } catch (_) {}
    }
    try {
      const stopCtrl = new AbortController();
      const timer = setTimeout(() => stopCtrl.abort(), 1500);
      await this.fetchImpl(`${this.baseUrl}/stop`, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this._withEngine({ wait: false })),
        signal: stopCtrl.signal,
      });
      clearTimeout(timer);
    } catch (_) {}
  }

  async analyze(options = {}) {
    const mySeq = ++this._searchSeq;
    if (this._activeAbort) {
      try { this._activeAbort.abort(); } catch (_) {}
      this._activeAbort = null;
    }

    const ctrl = new AbortController();
    this._activeAbort = ctrl;

    const payload = this._withEngine({
      threads: this.threads,
      hashMB: this.hashMB,
      multiPV: Math.min(10, Math.max(1, Number(options.multiPv) || 1)),
    });
    if (this._positionCtx.startpos) {
      payload.startpos = true;
      if (this._positionCtx.moves?.length) payload.moves = this._positionCtx.moves;
    } else {
      payload.fen = options.fen || this._positionCtx.fen || START_FEN;
    }

    if (options.infinite) {
      payload.infinite = true;
    } else if (options.nodes > 0) {
      payload.nodes = Math.floor(options.nodes);
    } else if (options.depth > 0) {
      payload.depth = Math.floor(options.depth);
    } else if (options.wtime != null || options.btime != null) {
      // CRITICAL: Omit payload.movetime so omen_8zvc_bridge.py enters native UCI wtime/btime Q10 DCC-TM!
      if (options.wtime != null) payload.wtime = Math.max(100, Math.floor(options.wtime));
      if (options.btime != null) payload.btime = Math.max(100, Math.floor(options.btime));
      if (options.winc != null) payload.winc = Math.max(0, Math.floor(options.winc));
      if (options.binc != null) payload.binc = Math.max(0, Math.floor(options.binc));
      if (options.movestogo != null) payload.movestogo = Math.max(1, Math.floor(options.movestogo));
    } else {
      payload.movetime = Math.max(50, Math.floor(options.movetime || 1000));
    }
    if (Array.isArray(options.searchMoves) && options.searchMoves.length) {
      payload.searchMoves = options.searchMoves;
    }

    const latestLines = new Map();
    let bestMove = null;
    let maxDepth = 0;
    let maxNodes = 0;

    try {
      const res = await this.fetchImpl(`${this.baseUrl}/search`, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`OMEN /search failed (${res.status})`);
      if (!res.body?.getReader) throw new Error('ReadableStream unavailable for OMEN SSE');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const processBlock = (block) => {
        const parsed = parseSseBlock(block);
        if (!parsed || !parsed.data) return false;
        const ev = parsed.data;
        if (ev.type === 'info' || parsed.event === 'info') {
          const info = {
            multiPv: Number(ev.multiPv) || 1,
            depth: Number(ev.depth) || 0,
            selDepth: Number(ev.selDepth) || 0,
            scoreCp: ev.scoreCp != null ? Number(ev.scoreCp) : null,
            mate: ev.mate != null ? Number(ev.mate) : null,
            nodes: Number(ev.nodes) || 0,
            nps: Number(ev.nps) || 0,
            timeMs: Number(ev.timeMs) || 0,
            pv: Array.isArray(ev.pv) ? ev.pv : [],
            raw: ev.raw || '',
          };
          if (info.depth > maxDepth) maxDepth = info.depth;
          if (info.nodes > maxNodes) maxNodes = info.nodes;
          if (info.pv.length) latestLines.set(info.multiPv, info);
          for (const cb of this._infoCallbacks) {
            try { cb(info); } catch (_) {}
          }
          if (info.raw) {
            for (const cb of this._outputCallbacks) {
              try { cb(info.raw); } catch (_) {}
            }
          }
          return false;
        }
        if (ev.type === 'bestmove' || parsed.event === 'bestmove') {
          bestMove = ev.bestmove && ev.bestmove !== '(none)' ? ev.bestmove : null;
          return true;
        }
        return false;
      };

      let gotBestMove = false;
      while (!gotBestMove) {
        const { done, value } = await reader.read();
        if (mySeq !== this._searchSeq) {
          try { await reader.cancel(); } catch (_) {}
          throw createAbortError();
        }
        if (value) {
          buffer += decoder.decode(value, { stream: !done });
          let idx;
          while ((idx = buffer.search(/\r?\n\r?\n/)) >= 0) {
            const sepLen = buffer[idx] === '\r' ? 4 : 2;
            const block = buffer.slice(0, idx);
            buffer = buffer.slice(idx + sepLen);
            if (processBlock(block)) {
              gotBestMove = true;
              break;
            }
          }
        }
        if (done) {
          if (buffer.trim()) processBlock(buffer);
          break;
        }
      }

      if (mySeq !== this._searchSeq) throw createAbortError();

      const lines = [...latestLines.values()].sort((a, b) => a.multiPv - b.multiPv);
      const primary = lines.find((l) => l.multiPv === 1) || null;
      return {
        bestMove: bestMove || primary?.pv?.[0] || null,
        scoreCp: primary?.scoreCp ?? null,
        mate: primary?.mate ?? null,
        depth: primary?.depth || maxDepth,
        nodes: Math.max(primary?.nodes || 0, maxNodes),
        lines,
        fen: this._positionCtx.fen,
      };
    } catch (err) {
      if (err?.name === 'AbortError' || err?.code === 'ABORTED' || mySeq !== this._searchSeq) {
        throw createAbortError();
      }
      throw err;
    } finally {
      if (this._activeAbort === ctrl) this._activeAbort = null;
    }
  }

  terminate() {
    this.stop().catch(() => {});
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
}
