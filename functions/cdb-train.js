'use strict';

const crypto = require('node:crypto');

const SERVER_GLOBAL_DAILY_WRITE_CAP = 100;
const SERVER_CALLER_DAILY_CAP = 15;
const SERVER_RATE_LIMIT_MS = 2000;
const MAX_REQUEST_SKEW_MS = 15000;
const MAX_BODY_BYTES = 512;
const ALLOWED_ACTIONS = new Set(['store', 'queue', 'queryscore']);
const UCI_RE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
const PROD_ORIGINS = new Set(['https://www.mdlxdcc.org', 'https://mdlxdcc.org']);

function isOriginAllowed(origin, env) {
  if (!origin) return false;
  if (PROD_ORIGINS.has(origin)) return true;
  if (env.CHESSLAB_ALLOW_LOCALHOST_ORIGIN === '1') {
    return /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin);
  }
  return false;
}

function corsHeaders(origin, allowed) {
  const base = { Vary: 'Origin', 'Content-Type': 'application/json' };
  if (!allowed || !origin) return base;
  return {
    ...base,
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-ChessLab-Request-Id, X-ChessLab-Train-Key, X-ChessLab-Train-Token, X-ChessLab-Client-Scope, X-ChessLab-Fence-Token, X-ChessLab-Issued-At-Ms',
    'Access-Control-Max-Age': '600'
  };
}

function jsonResp(statusCode, body, headers = {}) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
    body: JSON.stringify(body)
  };
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a || ''), 'utf8');
  const bb = Buffer.from(String(b || ''), 'utf8');
  if (ba.length === 0 || ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function sha256Hex(text) {
  return crypto.createHash('sha256').update(String(text)).digest('hex');
}

function isValid6FieldFen(fen) {
  if (typeof fen !== 'string' || fen.length === 0 || fen.length > 128) return false;
  const parts = fen.trim().split(/\s+/);
  if (parts.length !== 6) return false;
  const [board, turn, castling, ep, half, full] = parts;
  if (board.split('/').length !== 8) return false;
  if (turn !== 'w' && turn !== 'b') return false;
  if (!/^(?:-|K?Q?k?q?)$/.test(castling)) return false;
  if (!/^(?:-|[a-h][36])$/.test(ep)) return false;
  if (!/^\d+$/.test(half) || !/^[1-9]\d*$/.test(full)) return false;
  return true;
}

function getHeader(headers, name) {
  if (!headers) return '';
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) return String(v || '');
  }
  return '';
}

async function defaultGetStore(event) {
  const { connectLambda, getStore } = await import('@netlify/blobs');
  if (event && typeof connectLambda === 'function') {
    try { connectLambda(event); } catch (_) {}
  }
  return getStore('chesslab-cdb-train', { consistency: 'strong' });
}

function createHandler(deps = {}) {
  const getBlobStore = deps.getBlobStore || defaultGetStore;
  const fetchFn = deps.fetchFn || globalThis.fetch;
  const nowFn = deps.nowFn || (() => Date.now());
  const getEnv = deps.getEnv || (() => process.env);

  return async function handler(event) {
    const env = getEnv();
    const method = String(event.httpMethod || 'GET').toUpperCase();
    const origin = getHeader(event.headers, 'origin');
    const originAllowed = isOriginAllowed(origin, env);

    if (origin && !originAllowed) {
      return jsonResp(403, { ok: false, errorCode: 'ORIGIN_NOT_ALLOWED' }, { Vary: 'Origin' });
    }

    if (method === 'OPTIONS') {
      if (!originAllowed) {
        return jsonResp(403, { ok: false, errorCode: 'ORIGIN_NOT_ALLOWED' }, { Vary: 'Origin' });
      }
      return {
        statusCode: 204,
        headers: corsHeaders(origin, true),
        body: ''
      };
    }

    const respHeaders = corsHeaders(origin, originAllowed);

    if (method !== 'POST') {
      return jsonResp(405, { ok: false, errorCode: 'METHOD_NOT_ALLOWED' }, respHeaders);
    }

    const requireOperatorKey = env.CHESSLAB_REQUIRE_OPERATOR_KEY === '1';
    const operatorKey = env.CHESSLAB_TRAIN_OPERATOR_KEY || '';
    if (env.CHESSLAB_TRAIN_ENABLED === '0' || (requireOperatorKey && !operatorKey)) {
      return jsonResp(503, { ok: false, errorCode: 'TRAIN_PROXY_NOT_CONFIGURED' }, respHeaders);
    }

    let store;
    try {
      store = await getBlobStore(event);
      if (!store) throw new Error('NO_STORE');
    } catch (_) {
      return jsonResp(503, { ok: false, errorCode: 'TRAIN_PROXY_NOT_CONFIGURED' }, respHeaders);
    }

    // Optional server authorization (only when CHESSLAB_REQUIRE_OPERATOR_KEY=1 is explicitly enabled)
    const providedKey = getHeader(event.headers, 'x-chesslab-train-key');
    if (requireOperatorKey && !safeEqual(providedKey, operatorKey)) {
      return jsonResp(401, { ok: false, errorCode: 'UNAUTHORIZED' }, respHeaders);
    }

    // Body size & JSON validation
    const rawBody = String(event.body || '');
    if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
      return jsonResp(413, { ok: false, errorCode: 'PAYLOAD_TOO_LARGE' }, respHeaders);
    }
    const contentType = getHeader(event.headers, 'content-type').toLowerCase();
    if (!contentType.includes('application/json')) {
      return jsonResp(400, { ok: false, errorCode: 'INVALID_CONTENT_TYPE' }, respHeaders);
    }

    let payload;
    try {
      payload = JSON.parse(rawBody);
    } catch (_) {
      return jsonResp(400, { ok: false, errorCode: 'INVALID_JSON' }, respHeaders);
    }

    const action = String(payload?.action || '');
    const fen = String(payload?.fen || '').trim();
    const uci = payload?.uci ? String(payload.uci).trim() : '';
    if (!ALLOWED_ACTIONS.has(action)) {
      return jsonResp(400, { ok: false, errorCode: 'INVALID_ACTION' }, respHeaders);
    }
    if (!isValid6FieldFen(fen)) {
      return jsonResp(400, { ok: false, errorCode: 'INVALID_FEN' }, respHeaders);
    }
    if (action === 'store' && !UCI_RE.test(uci)) {
      return jsonResp(400, { ok: false, errorCode: 'INVALID_UCI' }, respHeaders);
    }
    if (uci && !UCI_RE.test(uci)) {
      return jsonResp(400, { ok: false, errorCode: 'INVALID_UCI' }, respHeaders);
    }

    // Authoritative client boundary checks (R4-3)
    const requestId = getHeader(event.headers, 'x-chesslab-request-id');
    const clientScope = getHeader(event.headers, 'x-chesslab-client-scope') || 'default';
    const fenceTokenRaw = getHeader(event.headers, 'x-chesslab-fence-token');
    const issuedAtRaw = getHeader(event.headers, 'x-chesslab-issued-at-ms');
    const fenceToken = Number(fenceTokenRaw);
    const issuedAtMs = Number(issuedAtRaw);
    const nowMs = nowFn();

    if (!requestId || !Number.isFinite(issuedAtMs) || !Number.isFinite(fenceToken)) {
      return jsonResp(400, { ok: false, errorCode: 'MISSING_BOUNDARY_HEADERS' }, respHeaders);
    }
    if (Math.abs(nowMs - issuedAtMs) > MAX_REQUEST_SKEW_MS) {
      return jsonResp(409, { ok: false, errorCode: 'STALE_CLIENT_REQUEST' }, respHeaders);
    }

    const fenceKey = `fence/${sha256Hex(clientScope)}`;
    const prevFence = (await store.get(fenceKey, { type: 'json' }).catch(() => null)) || { highestSeen: 0 };
    if (fenceToken < (prevFence.highestSeen || 0)) {
      return jsonResp(409, { ok: false, errorCode: 'STALE_FENCE_TOKEN' }, respHeaders);
    }
    await store.setJSON(fenceKey, { highestSeen: Math.max(prevFence.highestSeen || 0, fenceToken) });

    // Persistent quota, rate-limit, and server-side atomic dedup (R4-2)
    const utcDay = new Date(nowMs).toISOString().slice(0, 10);
    const callerIp = getHeader(event.headers, 'x-nf-client-connection-ip') || getHeader(event.headers, 'x-forwarded-for') || 'unknown';
    const callerId = sha256Hex(`${providedKey}|${callerIp}`);
    const serverDedupKey = sha256Hex(`${action}|${fen}|${uci}|${utcDay}`);
    const dedupBlobKey = `dedup/${serverDedupKey}`;

    const existingDedup = await store.get(dedupBlobKey, { type: 'json' }).catch(() => null);
    if (existingDedup) {
      if (existingDedup.status === 'IN_FLIGHT') {
        return jsonResp(409, { ok: false, errorCode: 'DUPLICATE_IN_FLIGHT' }, respHeaders);
      }
      if (existingDedup.status === 'COMPLETED') {
        return jsonResp(200, { ...existingDedup.result, deduplicated: true, replayed: true }, respHeaders);
      }
      if (existingDedup.status === 'AMBIGUOUS') {
        return jsonResp(409, { ok: false, errorCode: 'PREVIOUS_ATTEMPT_AMBIGUOUS' }, respHeaders);
      }
    }

    const isWriteAction = action === 'store' || action === 'queue';
    const globalKey = `quota/global/${utcDay}`;
    const callerKey = `quota/caller/${utcDay}/${callerId}`;
    const globalQuota = (await store.get(globalKey, { type: 'json' }).catch(() => null)) || { count: 0 };
    const callerQuota = (await store.get(callerKey, { type: 'json' }).catch(() => null)) || { count: 0, lastAtMs: 0 };

    if (isWriteAction) {
      if (globalQuota.count >= SERVER_GLOBAL_DAILY_WRITE_CAP) {
        return jsonResp(429, { ok: false, errorCode: 'SERVER_GLOBAL_BUDGET_EXCEEDED' }, respHeaders);
      }
      if (callerQuota.count >= SERVER_CALLER_DAILY_CAP) {
        return jsonResp(429, { ok: false, errorCode: 'SERVER_CALLER_BUDGET_EXCEEDED' }, respHeaders);
      }
      if (callerQuota.lastAtMs && (nowMs - callerQuota.lastAtMs) < SERVER_RATE_LIMIT_MS) {
        return jsonResp(429, { ok: false, errorCode: 'SERVER_RATE_LIMITED' }, { ...respHeaders, 'Retry-After': '2' });
      }
    }

    // Reserve IN_FLIGHT and increment quota before upstream call
    await store.setJSON(dedupBlobKey, { status: 'IN_FLIGHT', requestId, startedAtMs: nowMs });
    if (isWriteAction) {
      await store.setJSON(globalKey, { count: globalQuota.count + 1 });
      await store.setJSON(callerKey, { count: callerQuota.count + 1, lastAtMs: nowMs });
    }

    const cdbUrl = action === 'queryscore'
      ? `https://www.chessdb.cn/cdb.php?action=queryscore&learn=0&json=1&board=${encodeURIComponent(fen)}`
      : action === 'store'
        ? `https://www.chessdb.cn/cdb.php?action=store&board=${encodeURIComponent(fen)}&move=${encodeURIComponent(uci)}`
        : `https://www.chessdb.cn/cdb.php?action=queue&board=${encodeURIComponent(fen)}`;

    try {
      const upstream = await fetchFn(cdbUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(8000)
      });
      const text = await upstream.text();
      if (!upstream.ok) {
        await store.setJSON(dedupBlobKey, { status: 'AMBIGUOUS', requestId, httpStatus: upstream.status, atMs: nowFn() });
        return jsonResp(502, { ok: false, errorCode: 'UPSTREAM_ERROR', httpStatus: upstream.status }, respHeaders);
      }
      const result = {
        ok: true,
        action,
        fen,
        uci: uci || null,
        httpStatus: upstream.status,
        rawResponse: text,
        rawSha256: sha256Hex(text),
        deduplicated: false,
        replayed: false,
        remainingCallerDaily: isWriteAction ? Math.max(0, SERVER_CALLER_DAILY_CAP - (callerQuota.count + 1)) : SERVER_CALLER_DAILY_CAP
      };
      await store.setJSON(dedupBlobKey, { status: 'COMPLETED', requestId, result, atMs: nowFn() });
      return jsonResp(200, result, respHeaders);
    } catch (err) {
      await store.setJSON(dedupBlobKey, { status: 'AMBIGUOUS', requestId, error: err?.message || 'TIMEOUT', atMs: nowFn() });
      return jsonResp(504, { ok: false, errorCode: 'UPSTREAM_TIMEOUT_OR_ABORT' }, respHeaders);
    }
  };
}

exports.handler = createHandler();
exports.createHandler = createHandler;
exports.SERVER_GLOBAL_DAILY_WRITE_CAP = SERVER_GLOBAL_DAILY_WRITE_CAP;
exports.SERVER_CALLER_DAILY_CAP = SERVER_CALLER_DAILY_CAP;
exports.SERVER_RATE_LIMIT_MS = SERVER_RATE_LIMIT_MS;
exports.MAX_REQUEST_SKEW_MS = MAX_REQUEST_SKEW_MS;
