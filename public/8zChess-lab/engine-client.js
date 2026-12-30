/* 8zChess Web PWA — Unified 3-Tier 8zVC (C110_CV) Engine Controller (v1.5)
 * Tier 1: Optional local OMEN Native Turbo (http://127.0.0.1:18845, AVX2/AVX-512, 1..12T, 16..1024 MiB Hash)
 * Tier 2: Multi-Threaded Browser WASM-SIMD128 + SharedArrayBuffer Lazy SMP (v1.1-8zvc-mt, 1..8T, 16..256 MiB Hash)
 * Tier 3: Safe Single-Thread Fallback WASM-SIMD128 (v1.0-8zvc-c110, 1T, 16..64 MiB Hash)
 * Dual-domain asset resolution (/chess/engines/8zchess/* -> /engines/8zchess/*), zero 52.4 MB NNUE duplication.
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
  OMEN_PROD_BRIDGE_URL,
  OMEN_BRIDGE_URL,
  probeOmenBridge,
  probeBestOmenBridge,
  OmenNativeEngine,
} from './omen-native-client.js?v=20261230-v195lab';
import { createAdaptiveStopController } from './time-manager.js?v=20261230-v192lab';

export const ENGINE_CACHE_NAME = '8zchess-nnue-v1.0-8zvc-c110';

const MT_ENGINE_BASES = [
  { mt: '/chess/engines/8zchess/v1.1-8zvc-mt/', nnue: '/chess/engines/8zchess/v1.0-8zvc-c110/' },
  { mt: '/engines/8zchess/v1.1-8zvc-mt/', nnue: '/engines/8zchess/v1.0-8zvc-c110/' },
];

const ST_ENGINE_BASES = [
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

export function getHardwareCores() {
  try {
    const c = Number(navigator?.hardwareConcurrency);
    if (Number.isFinite(c) && c >= 1) return Math.floor(c);
  } catch (_) {}
  return 2;
}

export function isWasmMtSupported() {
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

export function defaultWasmThreads() {
  if (!isWasmMtSupported()) return 1;
  const hw = getHardwareCores();
  return Math.max(1, Math.min(4, Math.floor(hw / 2)));
}

let cachedMtRuntime = null;
let cachedStRuntime = null;

async function resolveMtRuntime() {
  if (cachedMtRuntime) return cachedMtRuntime;
  let lastErr = null;
  for (const pair of MT_ENGINE_BASES) {
    try {
      const mod = await import(`${pair.mt}eightzchess-mt-engine.js`);
      if (typeof mod?.EightZChessMtEngine === 'function') {
        cachedMtRuntime = {
          assetBaseUrl: pair.mt,
          nnueBaseUrl: pair.nnue,
          Ctor: mod.EightZChessMtEngine,
        };
        return cachedMtRuntime;
      }
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Could not load 8zVC MT engine module');
}

async function resolveStRuntime() {
  if (cachedStRuntime) return cachedStRuntime;
  let lastErr = null;
  for (const base of ST_ENGINE_BASES) {
    try {
      const mod = await import(`${base}eightzchess-engine.js`);
      if (typeof mod?.EightZChessEngine === 'function') {
        cachedStRuntime = { assetBaseUrl: base, Ctor: mod.EightZChessEngine };
        return cachedStRuntime;
      }
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Could not load 8zVC 1T engine module');
}

export async function checkNnueCached() {
  if (typeof caches === 'undefined') return false;
  try {
    const cache = await caches.open(ENGINE_CACHE_NAME);
    const origin = window.location.origin;
    for (const base of ST_ENGINE_BASES) {
      const nnueOnly = ASSET_NAMES.slice(1);
      const checks = await Promise.all(nnueOnly.map((n) => cache.match(`${origin}${base}${n}`)));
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
  constructor({
    onStatus,
    onProgress,
    sourceMode = 'auto',
    wasmThreads = null,
    wasmHashMB = 64,
    omenThreads = 8,
    omenHashMB = 256,
  } = {}) {
    this.onStatus = onStatus || (() => {});
    this.onProgress = onProgress || (() => {});

    this.sourceMode = sourceMode === 'wasm' ? 'wasm' : 'auto';
    this.wasmThreads = wasmThreads != null ? Math.max(1, Math.min(32, Number(wasmThreads) || 1)) : defaultWasmThreads();
    this.wasmHashMB = Math.max(16, Math.min(256, Number(wasmHashMB) || 64));
    this.omenThreads = Math.max(1, Math.min(64, Number(omenThreads) || 8));
    this.omenHashMB = Math.max(16, Math.min(1024, Number(omenHashMB) || 256));

    this.backend = 'wasm-1t'; // 'omen-native' | 'wasm-mt' | 'wasm-1t'
    this.omenAvailable = false;
    this.omenHealth = null;
    this.omenBaseUrl = null;

    this.engine = null;
    this.ready = false;
    this.initPromise = null;
    this.opSeq = 0;
    this._searching = false;
  }

  getRuntimeInfo() {
    const hw = getHardwareCores();
    const coi = isWasmMtSupported();
    if (this.backend === 'omen-native') {
      const maxT = Math.max(1, Math.min(64, Number(this.omenHealth?.maxThreads) || 24));
      const maxH = Math.max(16, Math.min(4096, Number(this.omenHealth?.maxHashMB) || 1024));
      const effT = Math.max(1, Math.min(maxT, this.omenThreads));
      const effH = Math.max(16, Math.min(maxH, this.omenHashMB));
      return {
        backend: 'omen-native',
        simd: this.omenHealth?.simd || 'AVX2',
        threads: effT,
        maxThreads: maxT,
        hashMB: effH,
        maxHashMB: maxH,
        hardwareCores: hw,
        crossOriginIsolated: coi,
        omenAvailable: this.omenAvailable,
        omenHealth: this.omenHealth,
        omenBaseUrl: this.omenBaseUrl,
        omenPort: this.omenBaseUrl === OMEN_LAB_BRIDGE_URL ? 18846 : (this.omenBaseUrl === OMEN_PROD_BRIDGE_URL ? 18845 : null),
        omenLabBridge: Boolean(this.omenHealth?.labBridge && this.omenBaseUrl === OMEN_LAB_BRIDGE_URL),
        omenSf19Available: Boolean(this.omenHealth?.sf19Available && this.omenBaseUrl === OMEN_LAB_BRIDGE_URL),
        sourceMode: this.sourceMode,
      };
    }
    if (this.backend === 'wasm-mt') {
      const maxT = Math.max(1, Math.min(32, hw));
      const effT = Math.max(1, Math.min(maxT, this.wasmThreads));
      const effH = Math.max(16, Math.min(256, this.wasmHashMB));
      return {
        backend: 'wasm-mt',
        simd: 'WASM-SIMD128',
        threads: effT,
        maxThreads: maxT,
        hashMB: effH,
        maxHashMB: 256,
        hardwareCores: hw,
        crossOriginIsolated: coi,
        omenAvailable: this.omenAvailable,
        omenHealth: this.omenHealth,
        omenBaseUrl: this.omenBaseUrl,
        omenPort: this.omenBaseUrl === OMEN_LAB_BRIDGE_URL ? 18846 : (this.omenBaseUrl === OMEN_PROD_BRIDGE_URL ? 18845 : null),
        omenLabBridge: Boolean(this.omenHealth?.labBridge && this.omenBaseUrl === OMEN_LAB_BRIDGE_URL),
        omenSf19Available: Boolean(this.omenHealth?.sf19Available && this.omenBaseUrl === OMEN_LAB_BRIDGE_URL),
        sourceMode: this.sourceMode,
      };
    }
    return {
      backend: 'wasm-1t',
      simd: 'WASM-SIMD128',
      threads: 1,
      maxThreads: 1,
      hashMB: Math.max(16, Math.min(64, this.wasmHashMB)),
      maxHashMB: 64,
      hardwareCores: hw,
      crossOriginIsolated: coi,
      omenAvailable: this.omenAvailable,
      omenHealth: this.omenHealth,
      sourceMode: this.sourceMode,
    };
  }

  _emitStatus(stateName, extra = {}) {
    this.onStatus({
      state: stateName,
      runtime: this.getRuntimeInfo(),
      ...extra,
    });
  }

  async _createOmenEngine(health, baseUrl = OMEN_LAB_BRIDGE_URL) {
    const maxT = Math.max(1, Math.min(64, Number(health?.maxThreads) || 24));
    const maxH = Math.max(16, Math.min(4096, Number(health?.maxHashMB) || 1024));
    const t = Math.max(1, Math.min(maxT, this.omenThreads));
    const h = Math.max(16, Math.min(maxH, this.omenHashMB));
    const eng = new OmenNativeEngine({
      baseUrl: baseUrl || OMEN_BRIDGE_URL,
      initialHealth: health,
      threads: t,
      hashMB: h,
    });
    await eng.init();
    this.backend = 'omen-native';
    this.omenAvailable = true;
    this.omenBaseUrl = eng.baseUrl;
    this.omenHealth = eng.health || health;
    this.omenThreads = eng.threads;
    this.omenHashMB = eng.hashMB;
    return eng;
  }

  async _createWasmEngine() {
    const cached = await checkNnueCached();
    this._emitStatus(cached ? 'loading-cache' : 'downloading', { cached });

    if (isWasmMtSupported()) {
      try {
        const { assetBaseUrl, nnueBaseUrl, Ctor } = await resolveMtRuntime();
        const maxT = Math.max(1, Math.min(32, getHardwareCores()));
        const t = Math.max(1, Math.min(maxT, this.wasmThreads));
        const h = Math.max(16, Math.min(256, this.wasmHashMB));
        const eng = new Ctor({ assetBaseUrl, nnueBaseUrl, hashMB: h, threads: t });
        eng.onDownloadProgress((p) => {
          this.onProgress({
            loaded: p.loaded || 0,
            total: p.total || 55486737,
            url: p.url || '',
          });
        });
        await eng.init();
        this.backend = 'wasm-mt';
        this.wasmThreads = t;
        this.wasmHashMB = h;
        return eng;
      } catch (_) {
        // Safe automatic fallback to single-threaded v1.0-8zvc-c110
      }
    }

    const { assetBaseUrl, Ctor } = await resolveStRuntime();
    const h = Math.max(16, Math.min(64, this.wasmHashMB));
    const eng = new Ctor({ assetBaseUrl, hashMB: h });
    eng.onDownloadProgress((p) => {
      this.onProgress({
        loaded: p.loaded || 0,
        total: p.total || 55411218,
        url: p.url || '',
      });
    });
    await eng.init();
    this.backend = 'wasm-1t';
    return eng;
  }

  async init() {
    if (this.ready && this.engine) return this.engine;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        // Silent 700 ms dual-port probe: LAB bridge (:18846, 8zVC + SF19) first, PROD (:18845) fallback
        const found = await probeBestOmenBridge({ timeoutMs: 700 });
        this.omenAvailable = Boolean(found?.health);
        this.omenHealth = found?.health || null;
        this.omenBaseUrl = found?.baseUrl || null;

        if (this.sourceMode === 'auto' && found?.health) {
          try {
            this.engine = await this._createOmenEngine(found.health, found.baseUrl);
            this.ready = true;
            this._emitStatus('ready', { cached: true });
            return this.engine;
          } catch (_) {
            this.omenAvailable = false;
            this.omenHealth = null;
            this.omenBaseUrl = null;
          }
        }

        this.engine = await this._createWasmEngine();
        this.ready = true;
        const cached = await checkNnueCached();
        this._emitStatus('ready', { cached });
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

  /**
   * Re-probes OMEN Native bridge (on user button click) and switches seamlessly if sourceMode === 'auto'.
   */
  async probeAndMaybeSwitchOmen() {
    const found = await probeBestOmenBridge({ timeoutMs: 700 });
    this.omenAvailable = Boolean(found?.health);
    this.omenHealth = found?.health || null;
    this.omenBaseUrl = found?.baseUrl || null;

    if (this.sourceMode === 'auto' && found?.health && (this.backend !== 'omen-native' || this.engine?.baseUrl !== found.baseUrl)) {
      await this.switchBackend('omen-native', found);
    } else if (!found?.health && this.backend === 'omen-native') {
      await this.switchBackend('wasm');
    } else {
      this._emitStatus(this.ready ? 'ready' : 'downloading', { cached: true });
    }
    return this.getRuntimeInfo();
  }

  async switchBackend(target, preFetched = null) {
    this.opSeq++;
    this._searching = false;
    const oldEng = this.engine;
    this.engine = null;
    this.ready = false;
    this.initPromise = null;
    if (oldEng) {
      try { await oldEng.stop(); } catch (_) {}
      try { oldEng.terminate(); } catch (_) {}
    }

    if (target === 'omen-native') {
      const found = (preFetched && preFetched.health && preFetched.baseUrl)
        ? preFetched
        : await probeBestOmenBridge({ timeoutMs: 700 });
      this.omenAvailable = Boolean(found?.health);
      this.omenHealth = found?.health || null;
      this.omenBaseUrl = found?.baseUrl || null;
      if (found?.health) {
        this.engine = await this._createOmenEngine(found.health, found.baseUrl);
        this.ready = true;
        this._emitStatus('ready', { cached: true });
        return this.getRuntimeInfo();
      }
    }

    this.engine = await this._createWasmEngine();
    this.ready = true;
    const cached = await checkNnueCached();
    this._emitStatus('ready', { cached });
    return this.getRuntimeInfo();
  }

  async setSourceMode(mode) {
    const next = mode === 'wasm' ? 'wasm' : 'auto';
    this.sourceMode = next;
    if (next === 'wasm' && this.backend === 'omen-native') {
      return this.switchBackend('wasm');
    }
    if (next === 'auto' && this.backend !== 'omen-native') {
      return this.probeAndMaybeSwitchOmen();
    }
    this._emitStatus(this.ready ? 'ready' : 'downloading', { cached: true });
    return this.getRuntimeInfo();
  }

  async configure({ threads, hashMB } = {}) {
    if (this.backend === 'omen-native') {
      const maxT = Math.max(1, Math.min(64, Number(this.omenHealth?.maxThreads) || 24));
      const maxH = Math.max(16, Math.min(4096, Number(this.omenHealth?.maxHashMB) || 1024));
      if (threads != null) this.omenThreads = Math.max(1, Math.min(maxT, Number(threads) || 1));
      if (hashMB != null) this.omenHashMB = Math.max(16, Math.min(maxH, Number(hashMB) || 256));
      if (this.engine && this.ready) {
        await this.stop();
        await this.engine.configure({ threads: this.omenThreads, hashMB: this.omenHashMB });
        this.omenHealth = this.engine.health || this.omenHealth;
      }
    } else if (this.backend === 'wasm-mt') {
      const maxT = Math.max(1, Math.min(32, getHardwareCores()));
      if (threads != null) this.wasmThreads = Math.max(1, Math.min(maxT, Number(threads) || 1));
      if (hashMB != null) this.wasmHashMB = Math.max(16, Math.min(256, Number(hashMB) || 64));
      if (this.engine && this.ready) {
        await this.stop();
        await this.engine.configure({ threads: this.wasmThreads, hashMB: this.wasmHashMB });
      }
    } else {
      if (hashMB != null) this.wasmHashMB = Math.max(16, Math.min(64, Number(hashMB) || 64));
      // 1T fallback: recreate/restart cleanly on hash change if needed
      if (this.engine && this.ready && this.engine.hashMB !== this.wasmHashMB) {
        await this.switchBackend('wasm');
      }
    }
    this._emitStatus(this.ready ? 'ready' : 'downloading', { cached: true });
    return this.getRuntimeInfo();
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

  async _syncPosition(eng, fen, historyUci, customStart) {
    if (this.backend === 'omen-native' && typeof eng.setPositionContext === 'function') {
      eng.setPositionContext({ fen, historyUci, customStart });
      return;
    }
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

    await this._syncPosition(eng, fen, historyUci, customStart);
    if (mySeq !== this.opSeq) return { aborted: true };

    const t0 = performance.now();
    const lineMap = new Map();
    let bestDepth = 0;
    let bestNodes = 0;
    let bestNps = 0;
    let latestSnap = null;

    const useNativeClock =
      this.backend === 'omen-native' &&
      !infinite &&
      !(depth > 0) &&
      (wtime != null || btime != null);

    const useAdaptiveWasm =
      !useNativeClock &&
      !infinite &&
      !(depth > 0) &&
      Boolean(adaptiveBudget && adaptiveBudget.maxMs > 0);

    const stopCtrl = useAdaptiveWasm ? createAdaptiveStopController({ budget: adaptiveBudget }) : null;
    let adaptiveStopped = false;
    let guardTimer = null;
    let adaptiveInterval = null;

    const triggerGracefulStop = () => {
      if (adaptiveStopped || mySeq !== this.opSeq) return;
      adaptiveStopped = true;
      if (adaptiveInterval) { clearInterval(adaptiveInterval); adaptiveInterval = null; }
      if (guardTimer) { clearTimeout(guardTimer); guardTimer = null; }
      try { eng.stop(); } catch (_) {}
    };

    const offInfo = eng.onInfo((info) => {
      if (mySeq !== this.opSeq) return;
      if (!info || !info.pv || !info.pv.length) return;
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
        if (stopCtrl && !adaptiveStopped) {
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
      } else if (useNativeClock) {
        if (wtime != null) searchOpts.wtime = wtime;
        if (btime != null) searchOpts.btime = btime;
        if (winc != null) searchOpts.winc = winc;
        if (binc != null) searchOpts.binc = binc;
        if (movestogo != null) searchOpts.movestogo = movestogo;
        // Client-side anti-stall guard: never allow a stalled search to flag the clock!
        const stm = fen.split(' ')[1] === 'b' ? 'b' : 'w';
        const remForStm = stm === 'w' ? (wtime ?? 60000) : (btime ?? 60000);
        const hardGuardMs = Math.max(800, Math.round(remForStm - 250));
        guardTimer = setTimeout(triggerGracefulStop, hardGuardMs);
      } else if (useAdaptiveWasm) {
        searchOpts.movetime = Math.max(60, Math.round(adaptiveBudget.maxMs));
        adaptiveInterval = setInterval(() => {
          if (mySeq !== this.opSeq || adaptiveStopped) {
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
      if (adaptiveStopped && mySeq === this.opSeq) {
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
      // If local OMEN bridge died mid-session, cleanly fall back to browser WASM!
      if (this.backend === 'omen-native') {
        this.omenAvailable = false;
        this.omenHealth = null;
        await this.switchBackend('wasm');
        return this.search({
          fen,
          historyUci,
          customStart,
          multiPv,
          movetime: adaptiveBudget?.maxMs || movetime,
          depth,
          infinite,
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

  /**
   * Targeted Play & Learn evaluator (v1.4/v1.5): evaluates ONLY missing/shallow candidates
   * (and optionally global best move when no deep cached reference exists).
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
    const eng = await this.init();
    if (mySeq !== this.opSeq) return { aborted: true };

    if (this._searching) {
      this._searching = false;
      await eng.stop();
    }
    if (mySeq !== this.opSeq) return { aborted: true };

    await this._syncPosition(eng, fen, historyUci, customStart);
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
        const bestRes = await eng.analyze({ fen, multiPv: 1, movetime: Math.max(150, bestMovetimeMs) });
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
          fen,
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
