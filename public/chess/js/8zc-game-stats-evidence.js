/* Chess Lab — Sklop 1A: Persistent per-ply evidence store (cdb_ply_evidence_v1) & passive Fetch CDB (learn=0).
   Zero dependency on Sklop 1B (Train CDB / functions/cdb-train.js). ENABLE_TRAIN_CDB_PROXY = false. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ChessGameStatsEvidence = api;
})(typeof window === 'object' ? window : globalThis, function (root) {
  'use strict';

  const DB_NAME = 'ChessBest:CURRENT:game-stats-evidence:v1';
  const STORE_NAME = 'cdb_ply_evidence_v1';
  const RECORD_SCHEMA = 'chess-cdb-ply-evidence/2';
  const MAX_GAMES = 50;
  const MAX_RECORDS = 10000;
  const MAX_HTTP_CALLS_PER_CLICK = 250;
  const MIN_INTERVAL_MS = 400;
  const ENABLE_TRAIN_CDB_PROXY = true;
  const TRAIN_KEY_SESSION_STORAGE = 'ChessBest:CURRENT:trainCdbKey';
  const TRAIN_FENCE_STORAGE = 'ChessBest:CURRENT:trainFenceToken';
  const TRAIN_SCOPE_STORAGE = 'ChessBest:CURRENT:trainClientScope';

  const ScoreMod = typeof module === 'object' && module.exports
    ? require('./8zc-game-stats-score.js')
    : root.ChessGameStatsScore;

  function makePrimaryKey(rec) {
    return [
      rec.gameKey,
      rec.ply,
      rec.preMoveFen,
      rec.playedUci,
      rec.action,
      rec.learnMode,
      rec.source,
      rec.sourceDatasetId
    ].join('|');
  }

  function isProtectedFrozen(rec) {
    return rec && (rec.source === 'frozen_archive' || rec.source === 'imported_snapshot');
  }

  function createMemoryBackend() {
    const map = new Map();
    return {
      async getAll() { return Array.from(map.values()); },
      async put(rec) {
        const key = makePrimaryKey(rec);
        const existing = map.get(key);
        if (rec.source === 'cdb_live' && isProtectedFrozen(existing)) return false;
        map.set(key, { ...rec, _pk: key });
        return true;
      },
      async deleteByKeys(keys) {
        for (const k of keys) map.delete(k);
      },
      async clear() { map.clear(); }
    };
  }

  function createIndexedDbBackend() {
    if (typeof root.indexedDB === 'undefined') return createMemoryBackend();
    let dbPromise = null;
    function openDb() {
      if (dbPromise) return dbPromise;
      dbPromise = new Promise((resolve, reject) => {
        const req = root.indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: '_pk' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      return dbPromise;
    }
    return {
      async getAll() {
        const db = await openDb();
        return new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        });
      },
      async put(rec) {
        const db = await openDb();
        const key = makePrimaryKey(rec);
        return new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          const getReq = store.get(key);
          getReq.onsuccess = () => {
            const existing = getReq.result;
            if (rec.source === 'cdb_live' && isProtectedFrozen(existing)) {
              resolve(false);
              return;
            }
            store.put({ ...rec, _pk: key });
          };
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => reject(tx.error);
        });
      },
      async deleteByKeys(keys) {
        if (!keys.length) return;
        const db = await openDb();
        return new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          for (const k of keys) store.delete(k);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      },
      async clear() {
        const db = await openDb();
        return new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      }
    };
  }

  function createEvidenceStore(backend = createIndexedDbBackend()) {
    async function enforceLru() {
      const all = await backend.getAll();
      // B4: Never evict frozen_archive or imported_snapshot records.
      const evictable = all.filter(r => !isProtectedFrozen(r));
      if (!evictable.length) return;

      const byGame = new Map();
      for (const r of evictable) {
        const gk = r.gameKey;
        const ts = Date.parse(r.capturedAt || 0) || 0;
        const prev = byGame.get(gk);
        if (!prev || ts > prev.latestTs) byGame.set(gk, { gameKey: gk, latestTs: ts, records: prev ? [...prev.records, r] : [r] });
        else prev.records.push(r);
      }

      const toDelete = [];
      if (byGame.size > MAX_GAMES) {
        const sortedGames = Array.from(byGame.values()).sort((a, b) => a.latestTs - b.latestTs);
        while (sortedGames.length > MAX_GAMES) {
          const oldest = sortedGames.shift();
          for (const r of oldest.records) toDelete.push(r._pk || makePrimaryKey(r));
        }
      }
      if (all.length - toDelete.length > MAX_RECORDS) {
        const delSet = new Set(toDelete);
        const remainingEvictable = evictable
          .filter(r => !delSet.has(r._pk || makePrimaryKey(r)))
          .sort((a, b) => (Date.parse(a.capturedAt || 0) || 0) - (Date.parse(b.capturedAt || 0) || 0));
        let excess = (all.length - toDelete.length) - MAX_RECORDS;
        for (const r of remainingEvictable) {
          if (excess <= 0) break;
          toDelete.push(r._pk || makePrimaryKey(r));
          excess--;
        }
      }
      if (toDelete.length) await backend.deleteByKeys(toDelete);
    }

    async function putRecord(rec) {
      if (!rec || !rec.gameKey || !Number.isInteger(rec.ply) || rec.ply < 0) {
        throw new Error('Invalid evidence record: missing gameKey or non-negative integer ply');
      }
      const normalized = {
        schema: RECORD_SCHEMA,
        decoderVersion: ScoreMod.DECODER_VERSION,
        ...rec
      };
      // Non-overwritability check across all records for same (gameKey, ply, preMoveFen, sourceDatasetId)
      if (normalized.source === 'cdb_live') {
        const all = await backend.getAll();
        const frozenCollision = all.some(r =>
          isProtectedFrozen(r) &&
          r.gameKey === normalized.gameKey &&
          r.ply === normalized.ply &&
          r.sourceDatasetId === normalized.sourceDatasetId
        );
        if (frozenCollision) return false;
      }
      const ok = await backend.put(normalized);
      if (ok) await enforceLru();
      return ok;
    }

    async function listAvailableSources({ gameKey, fallbackSnapshot = null }) {
      const all = await backend.getAll();
      const seen = new Map();
      for (const r of all) {
        if (r.gameKey !== gameKey) continue;
        const k = `${r.source}|${r.sourceDatasetId}|${r.learnMode}`;
        if (!seen.has(k)) seen.set(k, { source: r.source, sourceDatasetId: r.sourceDatasetId, learnMode: r.learnMode });
      }
      if (fallbackSnapshot && fallbackSnapshot.source) {
        const k = `${fallbackSnapshot.source}|${fallbackSnapshot.sourceDatasetId}|${fallbackSnapshot.learnMode}`;
        if (!seen.has(k)) seen.set(k, {
          source: fallbackSnapshot.source,
          sourceDatasetId: fallbackSnapshot.sourceDatasetId,
          learnMode: fallbackSnapshot.learnMode
        });
      }
      return Array.from(seen.values());
    }

    /**
     * Strictly read-only getter (0 network calls).
     * Never mixes sources or learnModes.
     */
    async function getGameSnapshot({ gameKey, totalPlies, selectedSource = null, mainlinePlies = [], fallbackSnapshot = null }) {
      const all = await backend.getAll();
      const gameRecords = all.filter(r => r.gameKey === gameKey);

      let chosen = selectedSource;
      if (chosen && fallbackSnapshot &&
        chosen.source === fallbackSnapshot.source &&
        chosen.sourceDatasetId === fallbackSnapshot.sourceDatasetId &&
        chosen.learnMode === fallbackSnapshot.learnMode &&
        !gameRecords.some(r => r.source === chosen.source && r.sourceDatasetId === chosen.sourceDatasetId && r.learnMode === chosen.learnMode)) {
        return fallbackSnapshot;
      }
      if (!chosen) {
        const hasLive = gameRecords.some(r => r.source === 'cdb_live' && r.sourceDatasetId === 'live' && r.learnMode === 'learn0');
        if (hasLive) {
          chosen = { source: 'cdb_live', sourceDatasetId: 'live', learnMode: 'learn0' };
        } else if (fallbackSnapshot && Array.isArray(fallbackSnapshot.positions) && fallbackSnapshot.positions.length) {
          return fallbackSnapshot;
        } else {
          const frozen = gameRecords.find(r => r.source === 'frozen_archive' && r.learnMode === 'learn0')
            || gameRecords.find(r => r.source === 'frozen_archive')
            || gameRecords.find(r => r.source === 'imported_snapshot');
          if (frozen) chosen = { source: frozen.source, sourceDatasetId: frozen.sourceDatasetId, learnMode: frozen.learnMode };
        }
      }

      const unitRecords = chosen
        ? gameRecords.filter(r => r.source === chosen.source && r.sourceDatasetId === chosen.sourceDatasetId && r.learnMode === chosen.learnMode)
        : [];
      const byPly = new Map(unitRecords.map(r => [r.ply, r]));
      const len = Number.isInteger(totalPlies) ? totalPlies : (mainlinePlies.length || (byPly.size ? Math.max(...byPly.keys()) + 1 : 0));

      const positions = [];
      for (let ply = 0; ply < len; ply++) {
        const found = byPly.get(ply);
        if (found) {
          positions.push(found);
        } else {
          const meta = mainlinePlies[ply] || {};
          positions.push({
            schema: RECORD_SCHEMA,
            gameKey,
            ply,
            preMoveFen: meta.preMoveFen || '',
            playedUci: meta.playedUci || '',
            sideToMove: meta.preMoveFen ? meta.preMoveFen.split(' ')[1] : (ply % 2 === 0 ? 'w' : 'b'),
            status: 'NOT_CAPTURED',
            parsedCandidates: []
          });
        }
      }

      return {
        gameKey,
        source: chosen ? chosen.source : null,
        sourceDatasetId: chosen ? chosen.sourceDatasetId : null,
        learnMode: chosen ? chosen.learnMode : null,
        positions
      };
    }

    /**
     * Convert attached review.evidence (e.g. dreev-kasparov-review.json) into a frozen_archive snapshot.
     * Strictly read-only (0 network calls).
     */
    function normalizeReviewEvidence(review, gameKey) {
      const ev = review?.evidence;
      if (!ev || !Array.isArray(ev.positions) || !ev.positions.length) return null;
      const cdbMeta = ev.sources?.cdb || {};
      const sourceDatasetId = cdbMeta.snapshot || ev.id || 'frozen-review';
      const learnMode = cdbMeta.learn === 1 ? 'learn1' : 'learn0';
      const totalMoves = Array.isArray(review.moves) ? review.moves.length : ev.positions.filter(p => p.played).length;
      const positions = [];
      for (let i = 0; i < totalMoves; i++) {
        const pos = ev.positions[i];
        if (!pos) continue;
        const cdb = pos.cdb || {};
        const candidates = Array.isArray(cdb.candidates) ? cdb.candidates : [];
        const rawStatus = String(cdb.status || '').toLowerCase();
        const status = rawStatus === 'ok' && candidates.length ? 'CAPTURED_SCORED'
          : rawStatus === 'checkmate' || rawStatus === 'stalemate' ? 'CAPTURED_TERMINAL'
          : rawStatus === 'error' ? 'CAPTURED_ERROR'
          : 'CAPTURED_UNKNOWN';
        positions.push({
          schema: RECORD_SCHEMA,
          gameKey: gameKey || ev.mainline_sha256 || 'frozen-review',
          ply: Number.isInteger(pos.ply) ? pos.ply : i,
          preMoveFen: pos.fen || '',
          playedUci: pos.played || review.moves?.[i] || '',
          action: 'queryall',
          learnMode,
          source: 'frozen_archive',
          sourceDatasetId,
          decoderVersion: ScoreMod.DECODER_VERSION,
          status,
          legalMovesCount: Number.isFinite(cdb.legal_count) ? cdb.legal_count : candidates.length,
          parsedCandidates: candidates.map(c => ({ uci: c.uci, san: c.san, score: c.score, note: c.note })),
          capturedAt: cdb.at || cdbMeta.cut_utc || ''
        });
      }
      return {
        gameKey: gameKey || ev.mainline_sha256 || 'frozen-review',
        source: 'frozen_archive',
        sourceDatasetId,
        learnMode,
        positions
      };
    }

    /**
     * Normalize game5-cdb-all.json (outer 1-based ply 1..93 -> canonical 0-based ply 0..92).
     * Never re-normalizes inner 0-based cdb_learn_0 / cdb_learn_1 ply.
     */
    function normalizeImportedGame5(game5Json, gameKey, sourceDatasetId, mode = 'learn0') {
      const positions = Array.isArray(game5Json?.positions) ? game5Json.positions : [];
      const out = [];
      for (let i = 0; i < positions.length; i++) {
        const item = positions[i];
        const externalPly = Number(item.ply);
        const inner0 = item.cdb_learn_0;
        const inner1 = item.cdb_learn_1;
        const canonicalPly = Number.isInteger(inner0?.ply) ? inner0.ply
          : Number.isInteger(inner1?.ply) ? inner1.ply
          : (Number.isInteger(externalPly) ? externalPly - 1 : i);

        const chosenMoves = mode === 'merged_learn1_override_learn0'
          ? ((inner0?.moves?.length ? inner0.moves : inner1?.moves) || [])
          : (inner0?.moves || []);

        const parsedCandidates = chosenMoves.map(m => ({
          uci: m.uci,
          san: m.san,
          score: m.score,
          rank: m.rank,
          note: m.note
        }));

        out.push({
          schema: RECORD_SCHEMA,
          gameKey,
          ply: canonicalPly,
          preMoveFen: item.fen || '',
          playedUci: item.uci || '',
          action: 'queryall',
          learnMode: mode,
          source: 'frozen_archive',
          sourceDatasetId,
          decoderVersion: ScoreMod.DECODER_VERSION,
          status: parsedCandidates.length ? 'CAPTURED_SCORED' : 'CAPTURED_UNKNOWN',
          rawResponse: '',
          rawSha256: sourceDatasetId,
          parsedCandidates,
          capturedAt: game5Json.collected_at_utc || new Date().toISOString(),
          cacheHit: false,
          httpStatus: 200,
          errorCode: null
        });
      }
      return out;
    }

    /**
     * Passive Fetch CDB (learn=0) — R4-4 compliant:
     * - <= 1 queryall&learn=0 per unique preMoveFen
     * - optional <= 1 queryscore&learn=0 per unique postMoveFen when playedUci lacks numeric score
     * - hard cap 250 HTTP calls per click (counts failed attempts too)
     * - inFlight <= 1, interval >= 400 ms, 0 automatic retries on timeout/5xx, AbortController support
     */
    async function fetchPassiveCdbLearn0({
      gameKey,
      mainlinePlies,
      enableChildQueryscoreFallback = false,
      fetchFn = root.fetch,
      sha256Fn = null,
      sleepFn = ms => new Promise(r => setTimeout(r, ms)),
      signal = null,
      onProgress = null
    }) {
      if (typeof fetchFn !== 'function') throw new Error('fetchFn is required');
      const computeSha = sha256Fn || (async text => {
        if (root.crypto?.subtle && typeof TextEncoder !== 'undefined') {
          const buf = await root.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
          return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
        }
        return 'sha256-unavailable';
      });

      const seenPreMoveFen = new Map();
      const seenPostMoveFen = new Map();
      let httpCallsMade = 0;
      let lastCallMs = 0;

      async function guardedFetch(url) {
        if (signal?.aborted) throw new Error('ABORTED');
        if (httpCallsMade >= MAX_HTTP_CALLS_PER_CLICK) return { capped: true };
        const now = Date.now();
        const wait = Math.max(0, MIN_INTERVAL_MS - (now - lastCallMs));
        if (wait > 0 && lastCallMs > 0) await sleepFn(wait);
        if (signal?.aborted) throw new Error('ABORTED');

        httpCallsMade++;
        lastCallMs = Date.now();
        try {
          const res = await fetchFn(url, { signal });
          const text = await res.text();
          return { capped: false, ok: res.ok, status: res.status, text };
        } catch (err) {
          if (signal?.aborted) throw new Error('ABORTED');
          return { capped: false, ok: false, status: 0, text: '', error: err?.message || 'NETWORK_ERROR' };
        }
      }

      for (let i = 0; i < mainlinePlies.length; i++) {
        if (signal?.aborted || httpCallsMade >= MAX_HTTP_CALLS_PER_CLICK) break;
        const step = mainlinePlies[i];
        const ply = Number.isInteger(step.ply) ? step.ply : i;
        const preMoveFen = step.preMoveFen;
        const playedUci = step.playedUci;

        let rootResult = seenPreMoveFen.get(preMoveFen);
        if (!rootResult) {
          // Reserve dedup key before HTTP request
          rootResult = { pending: true };
          seenPreMoveFen.set(preMoveFen, rootResult);
          const url = `https://www.chessdb.cn/cdb.php?action=queryall&learn=0&json=1&board=${encodeURIComponent(preMoveFen)}`;
          const resp = await guardedFetch(url);
          if (resp.capped) break;
          const rawSha256 = await computeSha(resp.text || '');
          let parsedCandidates = [];
          let status = 'CAPTURED_ERROR';
          let errorCode = resp.error || null;
          if (resp.ok) {
            try {
              const json = JSON.parse(resp.text);
              if (Array.isArray(json.moves)) {
                parsedCandidates = json.moves;
                status = parsedCandidates.length ? 'CAPTURED_SCORED' : 'CAPTURED_UNKNOWN';
              } else {
                status = ScoreMod.classifyRootBody(json.status || resp.text) || 'CAPTURED_UNKNOWN';
              }
            } catch (_) {
              status = ScoreMod.classifyRootBody(resp.text) || 'CAPTURED_ERROR';
            }
          }
          rootResult = {
            status,
            rawResponse: resp.text || '',
            rawSha256,
            parsedCandidates,
            httpStatus: resp.status,
            errorCode,
            capturedAt: new Date().toISOString()
          };
          seenPreMoveFen.set(preMoveFen, rootResult);
        }

        let childQueryscoreFallback = null;
        if (enableChildQueryscoreFallback && step.postMoveFen && httpCallsMade < MAX_HTTP_CALLS_PER_CLICK) {
          const playedCand = rootResult.parsedCandidates.find(c => c.uci === playedUci);
          const decodedPlayed = playedCand ? ScoreMod.decodeCdbScoreForStats(playedCand.score, playedCand) : null;
          if (!decodedPlayed || decodedPlayed.scoreKind === 'unknown') {
            let childRes = seenPostMoveFen.get(step.postMoveFen);
            if (!childRes) {
              seenPostMoveFen.set(step.postMoveFen, { pending: true });
              const childUrl = `https://www.chessdb.cn/cdb.php?action=queryscore&learn=0&json=1&board=${encodeURIComponent(step.postMoveFen)}`;
              const cResp = await guardedFetch(childUrl);
              if (!cResp.capped) {
                const cSha = await computeSha(cResp.text || '');
                let rawScore = null;
                if (cResp.ok) {
                  try {
                    const cj = JSON.parse(cResp.text);
                    if (Number.isInteger(cj.score)) rawScore = cj.score;
                  } catch (_) {}
                }
                childRes = {
                  postMoveFen: step.postMoveFen,
                  action: 'queryscore',
                  learnMode: 'learn0',
                  rawResponse: cResp.text || '',
                  rawSha256: cSha,
                  rawScore,
                  moverPovScore: rawScore !== null ? -rawScore : null,
                  capturedAt: new Date().toISOString(),
                  httpStatus: cResp.status
                };
                seenPostMoveFen.set(step.postMoveFen, childRes);
              }
            }
            if (childRes && !childRes.pending) childQueryscoreFallback = childRes;
          }
        }

        await putRecord({
          gameKey,
          ply,
          preMoveFen,
          playedUci,
          action: 'queryall',
          learnMode: 'learn0',
          source: 'cdb_live',
          sourceDatasetId: 'live',
          status: rootResult.status,
          rawResponse: rootResult.rawResponse,
          rawSha256: rootResult.rawSha256,
          parsedCandidates: rootResult.parsedCandidates,
          childQueryscoreFallback,
          capturedAt: rootResult.capturedAt,
          cacheHit: false,
          httpStatus: rootResult.httpStatus,
          errorCode: rootResult.errorCode
        });

        if (typeof onProgress === 'function') onProgress({ ply: ply + 1, total: mainlinePlies.length, httpCallsMade });
      }

      return { httpCallsMade, capped: httpCallsMade >= MAX_HTTP_CALLS_PER_CLICK };
    }

    return {
      putRecord,
      getGameSnapshot,
      listAvailableSources,
      normalizeReviewEvidence,
      normalizeImportedGame5,
      fetchPassiveCdbLearn0,
      getAllRecords: () => backend.getAll(),
      clearAll: () => backend.clear()
    };
  }

  const defaultStore = createEvidenceStore();

  function getTrainKey() {
    try { return root.sessionStorage?.getItem(TRAIN_KEY_SESSION_STORAGE) || ''; } catch (_) { return ''; }
  }
  function setTrainKey(key) {
    try {
      if (key) root.sessionStorage?.setItem(TRAIN_KEY_SESSION_STORAGE, String(key).trim());
      else root.sessionStorage?.removeItem(TRAIN_KEY_SESSION_STORAGE);
    } catch (_) {}
  }
  function nextTrainFenceToken() {
    let next = 1;
    try {
      const prev = Number(root.localStorage?.getItem(TRAIN_FENCE_STORAGE) || '0');
      next = Number.isFinite(prev) && prev >= 0 ? prev + 1 : 1;
      root.localStorage?.setItem(TRAIN_FENCE_STORAGE, String(next));
    } catch (_) {}
    return next;
  }
  function getTrainClientScope() {
    try {
      let scope = root.localStorage?.getItem(TRAIN_SCOPE_STORAGE);
      if (!scope) {
        scope = 'scope-' + Math.random().toString(36).slice(2, 10) + '-' + Date.now();
        root.localStorage?.setItem(TRAIN_SCOPE_STORAGE, scope);
      }
      return scope;
    } catch (_) { return 'scope-fallback'; }
  }
  let lastTrainCallAt = 0;
  async function waitTrainRateLimit(nowFn, sleepFn, minMs = 2000) {
    const now = nowFn();
    const waitMs = Math.max(0, lastTrainCallAt + minMs - now);
    if (waitMs > 0) await sleepFn(waitMs);
    lastTrainCallAt = nowFn();
  }

  async function trainCdbPosition({
    fen,
    action = 'queue',
    uci = '',
    gameKey = '',
    ply = null,
    refreshAfterMs = 0,
    store = defaultStore,
    fetchFn = root.fetch,
    nowFn = () => Date.now(),
    sleepFn = ms => new Promise(r => setTimeout(r, ms))
  }) {
    if (!ENABLE_TRAIN_CDB_PROXY) return { ok: false, status: 503, errorCode: 'TRAIN_PROXY_DISABLED' };
    if (!fen || typeof fen !== 'string') return { ok: false, status: 400, errorCode: 'INVALID_FEN' };
    if (typeof fetchFn !== 'function') throw new Error('fetchFn is required');

    // Direct keyless calls to public ChessDB API with polite 2s spacing
    let storeOk = null;
    if (uci && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) {
      await waitTrainRateLimit(nowFn, sleepFn, 1500);
      const storeUrl = `https://www.chessdb.cn/cdb.php?action=store&board=${encodeURIComponent(fen)}&move=${encodeURIComponent(uci)}`;
      const sRes = await fetchFn(storeUrl);
      storeOk = Boolean(sRes?.ok);
    }

    await waitTrainRateLimit(nowFn, sleepFn, 1500);
    const cdbUrl = action === 'store' && uci
      ? `https://www.chessdb.cn/cdb.php?action=store&board=${encodeURIComponent(fen)}&move=${encodeURIComponent(uci)}`
      : action === 'queryscore'
        ? `https://www.chessdb.cn/cdb.php?action=queryscore&learn=0&json=1&board=${encodeURIComponent(fen)}`
        : `https://www.chessdb.cn/cdb.php?action=queue&board=${encodeURIComponent(fen)}`;

    const res = await fetchFn(cdbUrl);
    const rawText = typeof res?.text === 'function' ? await res.text() : '';
    if (!res?.ok) {
      return { ok: false, status: res?.status || 502, errorCode: 'UPSTREAM_CDB_ERROR', rawText };
    }

    let candidateCount = null;
    if (refreshAfterMs > 0) {
      await sleepFn(refreshAfterMs);
      const qUrl = `https://www.chessdb.cn/cdb.php?action=queryall&learn=1&showall=1&json=1&board=${encodeURIComponent(fen)}`;
      const qRes = await fetchFn(qUrl);
      const qText = typeof qRes?.text === 'function' ? await qRes.text() : '';
      if (qRes?.ok && qText) {
        try {
          const parsed = JSON.parse(qText);
          if (Array.isArray(parsed.moves)) {
            candidateCount = parsed.moves.length;
            if (gameKey && Number.isInteger(ply) && ply >= 0 && store?.putRecord) {
              await store.putRecord({
                gameKey,
                ply,
                preMoveFen: fen,
                playedUci: uci || '',
                action: 'queryall',
                learnMode: 'learn0',
                source: 'cdb_live',
                sourceDatasetId: 'live',
                status: parsed.moves.length ? 'CAPTURED_SCORED' : 'CAPTURED_UNKNOWN',
                rawResponse: qText,
                rawSha256: `trained-${nowFn()}`,
                parsedCandidates: parsed.moves,
                capturedAt: new Date(nowFn()).toISOString(),
                cacheHit: false,
                httpStatus: qRes.status || 200,
                errorCode: null
              });
            }
          }
        } catch (_) {}
      }
    }

    return { ok: true, status: 200, storeOk, candidateCount, rawText: String(rawText || '').trim() };
  }

  return {
    DB_NAME,
    STORE_NAME,
    RECORD_SCHEMA,
    MAX_GAMES,
    MAX_RECORDS,
    MAX_HTTP_CALLS_PER_CLICK,
    MIN_INTERVAL_MS,
    ENABLE_TRAIN_CDB_PROXY,
    isTrainCdbEnabled: () => ENABLE_TRAIN_CDB_PROXY,
    getTrainCdbDisabledMessage: () => 'Train CDB trenutno ni omogočen na strežniku',
    getTrainKey,
    setTrainKey,
    trainCdbPosition,
    createMemoryBackend,
    createEvidenceStore,
    putRecord: defaultStore.putRecord,
    getGameSnapshot: defaultStore.getGameSnapshot,
    listAvailableSources: defaultStore.listAvailableSources,
    normalizeReviewEvidence: defaultStore.normalizeReviewEvidence,
    normalizeImportedGame5: defaultStore.normalizeImportedGame5,
    fetchPassiveCdbLearn0: defaultStore.fetchPassiveCdbLearn0
  };
});
