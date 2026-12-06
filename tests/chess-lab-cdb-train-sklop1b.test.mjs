import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { createHandler } = require(path.join(repoRoot, 'functions/cdb-train.js'));

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function makeMemStore() {
  const map = new Map();
  return {
    async get(k) { return map.has(k) ? JSON.parse(JSON.stringify(map.get(k))) : null; },
    async setJSON(k, v) { map.set(k, JSON.parse(JSON.stringify(v))); }
  };
}

function makeEvent(overrides = {}) {
  const now = overrides.nowMs ?? 1764720000000;
  return {
    httpMethod: overrides.httpMethod || 'POST',
    headers: {
      origin: 'https://www.mdlxdcc.org',
      'content-type': 'application/json',
      'x-chesslab-train-key': 'secret-op-key',
      'x-chesslab-request-id': overrides.requestId || 'req-1',
      'x-chesslab-client-scope': overrides.clientScope || 'scope-1',
      'x-chesslab-fence-token': String(overrides.fenceToken ?? 1),
      'x-chesslab-issued-at-ms': String(overrides.issuedAtMs ?? now),
      ...(overrides.headers || {})
    },
    body: overrides.body !== undefined ? overrides.body : JSON.stringify({ action: 'queue', fen: START_FEN })
  };
}

test('Sklop 1B: 503 fail-closed when disabled, missing key, or store unavailable', async () => {
  let upstreamCalls = 0;
  const hDisabled = createHandler({
    getEnv: () => ({ CHESSLAB_TRAIN_ENABLED: '0' }),
    getBlobStore: async () => makeMemStore(),
    fetchFn: async () => { upstreamCalls++; return { ok: true, status: 200, text: async () => 'ok' }; }
  });
  const r1 = await hDisabled(makeEvent());
  assert.equal(r1.statusCode, 503);
  assert.equal(JSON.parse(r1.body).errorCode, 'TRAIN_PROXY_NOT_CONFIGURED');

  const hNoStore = createHandler({
    getEnv: () => ({ CHESSLAB_TRAIN_ENABLED: '1', CHESSLAB_TRAIN_AUTH_MODE: 'S1', CHESSLAB_TRAIN_OPERATOR_KEY: 'secret-op-key' }),
    getBlobStore: async () => { throw new Error('NO_BLOBS'); },
    fetchFn: async () => { upstreamCalls++; return { ok: true, status: 200, text: async () => 'ok' }; }
  });
  const r2 = await hNoStore(makeEvent());
  assert.equal(r2.statusCode, 503);
  assert.equal(upstreamCalls, 0);
});

test('Sklop 1B: open by default without key; 401 when CHESSLAB_REQUIRE_OPERATOR_KEY=1, 403 on disallowed Origin, 204 on allowed OPTIONS', async () => {
  let upstreamCalls = 0;
  const openHandler = createHandler({
    getEnv: () => ({ CHESSLAB_TRAIN_ENABLED: '1' }),
    getBlobStore: async () => makeMemStore(),
    nowFn: () => 1764720000000,
    fetchFn: async () => { upstreamCalls++; return { ok: true, status: 200, text: async () => 'ok' }; }
  });
  const rOpen = await openHandler(makeEvent({ headers: { 'x-chesslab-train-key': '' } }));
  assert.equal(rOpen.statusCode, 200);
  assert.equal(upstreamCalls, 1);

  const keyedHandler = createHandler({
    getEnv: () => ({ CHESSLAB_TRAIN_ENABLED: '1', CHESSLAB_REQUIRE_OPERATOR_KEY: '1', CHESSLAB_TRAIN_OPERATOR_KEY: 'secret-op-key' }),
    getBlobStore: async () => makeMemStore(),
    nowFn: () => 1764720000000,
    fetchFn: async () => { upstreamCalls++; return { ok: true, status: 200, text: async () => 'ok' }; }
  });

  const r401 = await keyedHandler(makeEvent({ headers: { 'x-chesslab-train-key': 'wrong' } }));
  assert.equal(r401.statusCode, 401);

  const r403Post = await keyedHandler(makeEvent({ headers: { origin: 'https://evil.example' } }));
  assert.equal(r403Post.statusCode, 403);
  assert.equal(r403Post.headers['Access-Control-Allow-Origin'], undefined);

  const r403Opt = await keyedHandler(makeEvent({ httpMethod: 'OPTIONS', headers: { origin: 'https://evil.example' } }));
  assert.equal(r403Opt.statusCode, 403);

  const r204Opt = await keyedHandler(makeEvent({ httpMethod: 'OPTIONS' }));
  assert.equal(r204Opt.statusCode, 204);
  assert.equal(r204Opt.headers['Access-Control-Allow-Origin'], 'https://www.mdlxdcc.org');
  assert.equal(r204Opt.headers.Vary, 'Origin');
  assert.equal(upstreamCalls, 1);
});

test('Sklop 1B: 409 on stale clock (>15s) or lower fenceToken, 200 replay on duplicate serverDedupKey', async () => {
  let now = 1764720000000;
  let upstreamCalls = 0;
  const store = makeMemStore();
  const handler = createHandler({
    getEnv: () => ({ CHESSLAB_TRAIN_ENABLED: '1', CHESSLAB_TRAIN_AUTH_MODE: 'S1', CHESSLAB_TRAIN_OPERATOR_KEY: 'secret-op-key' }),
    getBlobStore: async () => store,
    nowFn: () => now,
    fetchFn: async () => { upstreamCalls++; return { ok: true, status: 200, text: async () => 'ok' }; }
  });

  const staleReq = await handler(makeEvent({ issuedAtMs: now - 20000, fenceToken: 5 }));
  assert.equal(staleReq.statusCode, 409);
  assert.equal(JSON.parse(staleReq.body).errorCode, 'STALE_CLIENT_REQUEST');

  const ok1 = await handler(makeEvent({ issuedAtMs: now, fenceToken: 5 }));
  assert.equal(ok1.statusCode, 200);
  assert.equal(JSON.parse(ok1.body).replayed, false);
  assert.equal(upstreamCalls, 1);

  const staleFence = await handler(makeEvent({ issuedAtMs: now, fenceToken: 4 }));
  assert.equal(staleFence.statusCode, 409);
  assert.equal(JSON.parse(staleFence.body).errorCode, 'STALE_FENCE_TOKEN');

  const replay = await handler(makeEvent({ issuedAtMs: now, fenceToken: 6 }));
  assert.equal(replay.statusCode, 200);
  assert.equal(JSON.parse(replay.body).replayed, true);
  assert.equal(upstreamCalls, 1);
});

test('Sklop 1B: enforces 2000ms rate limit and 15/day per-caller cap', async () => {
  let now = 1764720000000;
  let upstreamCalls = 0;
  const store = makeMemStore();
  const handler = createHandler({
    getEnv: () => ({ CHESSLAB_TRAIN_ENABLED: '1', CHESSLAB_TRAIN_AUTH_MODE: 'S1', CHESSLAB_TRAIN_OPERATOR_KEY: 'secret-op-key' }),
    getBlobStore: async () => store,
    nowFn: () => now,
    fetchFn: async () => { upstreamCalls++; return { ok: true, status: 200, text: async () => 'ok' }; }
  });

  const makeFen = n => `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 ${n + 1}`;
  const r1 = await handler(makeEvent({ nowMs: now, fenceToken: 1, body: JSON.stringify({ action: 'queue', fen: makeFen(0) }) }));
  assert.equal(r1.statusCode, 200);

  // < 2000ms -> 429 rate limited
  const rFast = await handler(makeEvent({ nowMs: now, issuedAtMs: now, fenceToken: 2, body: JSON.stringify({ action: 'queue', fen: makeFen(1) }) }));
  assert.equal(rFast.statusCode, 429);
  assert.equal(rFast.headers['Retry-After'], '2');

  for (let i = 1; i < 15; i++) {
    now += 2500;
    const r = await handler(makeEvent({ nowMs: now, issuedAtMs: now, fenceToken: i + 2, body: JSON.stringify({ action: 'queue', fen: makeFen(i) }) }));
    assert.equal(r.statusCode, 200);
  }
  assert.equal(upstreamCalls, 15);

  now += 2500;
  const rCap = await handler(makeEvent({ nowMs: now, issuedAtMs: now, fenceToken: 20, body: JSON.stringify({ action: 'queue', fen: makeFen(15) }) }));
  assert.equal(rCap.statusCode, 429);
  assert.equal(JSON.parse(rCap.body).errorCode, 'SERVER_CALLER_BUDGET_EXCEEDED');
  assert.equal(upstreamCalls, 15);
});
