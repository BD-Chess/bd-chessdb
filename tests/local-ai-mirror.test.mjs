import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createLocalAiMirror, MIRRORS } from '../functions/lib/local-ai-mirror.mjs';

function memStore() {
  const m = new Map();
  return {
    async get(key) { return m.has(key) ? structuredClone(m.get(key)) : null; },
    async setJSON(key, val) { m.set(key, structuredClone(val)); },
  };
}

test('redirects publicly up to daily limit, then raises alarm and switches to password gate', async () => {
  const store = memStore();
  const readToken = 'test-read-token-1234567890abcdef';
  const readTokenSha256 = createHash('sha256').update(readToken, 'utf8').digest('hex');
  const handler = createLocalAiMirror({
    store,
    verifyOwner: async (pw) => pw === 'owner-secret',
    readTokenSha256,
    dailyLimit: 2,
    now: () => Date.UTC(2026, 11, 5, 12, 30, 0),
  });

  // 1st and 2nd requests redirect openly
  const r1 = await handler(new Request('https://www.mdlxdcc.org/api/local-ai-mirror?mirror=onedrive'));
  assert.equal(r1.status, 302);
  assert.equal(r1.headers.get('location'), MIRRORS.onedrive);

  const r2 = await handler(new Request('https://www.mdlxdcc.org/api/local-ai-mirror?mirror=onedrive'));
  assert.equal(r2.status, 302);
  assert.equal(r2.headers.get('location'), MIRRORS.onedrive);

  // 3rd request hits daily limit -> HTML password gate + alarm active
  const r3 = await handler(new Request('https://www.mdlxdcc.org/api/local-ai-mirror?mirror=onedrive'));
  assert.equal(r3.status, 200);
  const html = await r3.text();
  assert.match(html, /Daily Open Limit Reached/);
  assert.match(html, /Unlock mirror/);
  assert.ok(!html.includes(MIRRORS.onedrive), 'must not leak raw mirror URL on locked page');

  // Public status shows locked+alarm without exposing raw counts
  const sPub = await handler(new Request('https://www.mdlxdcc.org/api/local-ai-mirror?status=1'));
  const dPub = await sPub.json();
  assert.equal(dPub.locked.onedrive, true);
  assert.equal(dPub.locked.gdrive, false);
  assert.equal(dPub.alarm, true);
  assert.equal(dPub.counts, undefined);

  // Authorized status returns full counts + alarmAt
  const sAuth = await handler(new Request('https://www.mdlxdcc.org/api/local-ai-mirror?status=1', {
    headers: { Authorization: `Bearer ${readToken}` },
  }));
  const dAuth = await sAuth.json();
  assert.equal(dAuth.counts.onedrive, 2);
  assert.equal(dAuth.counts.gdrive, 0);
  assert.equal(dAuth.alarm, true);
  assert.ok(dAuth.alarmAt);

  // Wrong password rejected; owner password unlocks mirror URL
  const bad = await handler(new Request('https://www.mdlxdcc.org/api/local-ai-mirror', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://www.mdlxdcc.org' },
    body: JSON.stringify({ mirror: 'onedrive', password: 'wrong' }),
  }));
  assert.equal(bad.status, 401);

  const good = await handler(new Request('https://www.mdlxdcc.org/api/local-ai-mirror', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://www.mdlxdcc.org' },
    body: JSON.stringify({ mirror: 'onedrive', password: 'owner-secret' }),
  }));
  assert.equal(good.status, 200);
  const gJson = await good.json();
  assert.equal(gJson.ok, true);
  assert.equal(gJson.url, MIRRORS.onedrive);
});
