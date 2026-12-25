import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { makeHandler } from '../functions/game-guide.mjs';
import { stepTexts } from '../functions/lib/game-guide/content.mjs';

const SECRET = 'synthetic-test-session-secret-'.repeat(3);
const SYNTHETIC_PASS = 'synthetic-cloud-unlock-test-only';
const SYNTHETIC_HASH = createHash('sha256').update(SYNTHETIC_PASS, 'utf8').digest('hex');

const daytonManifest = JSON.parse(await readFile(new URL('../public/game/dayton1903/game.json', import.meta.url), 'utf8'));
const daytonHtml = await readFile(new URL('../public/game/dayton1903/index.html', import.meta.url), 'utf8');
const daytonGame = stepTexts(daytonHtml, daytonManifest);

const noLog = { start: async () => null, append: async () => {} };
const readEvents = async res => (await res.text()).split('\n\n').filter(Boolean).map(line => JSON.parse(line.slice(6)));

function makeReq(body, { method = 'POST', cookie = '', extraHeaders = {} } = {}) {
  return new Request('https://www.mdlxdcc.org/.netlify/functions/game-guide', {
    method,
    headers: {
      ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { cookie } : {}),
      ...extraHeaders,
    },
    ...(method === 'POST' ? { body: JSON.stringify(body) } : {}),
  });
}

test('public passwordless AI8-Cvetka: GET defaults to cvetka and POST plays Dayton 1903 without spoilers', async () => {
  const upstreamCalls = [];
  const handler = makeHandler({
    accessFactory: async () => { throw Object.assign(Error('AUTH_REQUIRED'), { code: 'AUTH_REQUIRED' }); },
    configured: { cvetka: true, claude: true, gpt: true },
    continuationSecret: () => SECRET,
    cloudUnlockHash: () => SYNTHETIC_HASH,
    gameFactory: async () => structuredClone(daytonGame),
    logStore: noLog,
    cvetkaUpstream: () => 'https://mock-omen.invalid/public-gams-guide',
    cvetkaFetcher: async (url, opts) => {
      upstreamCalls.push({ url, body: JSON.parse(opts.body), headers: opts.headers });
      return Response.json({
        ok: true,
        model: 'AI8-Cvetka-R1-27B-R2',
        answer: 'Dobrodošel v Daytonu! Preberi izziv na desni: kako bi pilot uravnaval nagib letala v vetru brez premikanja svojega telesa?',
      });
    },
  });

  const getRes = await handler(makeReq(null, { method: 'GET' }));
  assert.equal(getRes.status, 200);
  const getData = await getRes.json();
  assert.equal(getData.ok, true);
  assert.equal(getData.default_provider, 'cvetka');
  assert.equal(getData.public_cvetka, true);
  assert.equal(getData.cloud_unlocked, false);
  assert.equal(getData.providers.cvetka.available, true);

  const postRes = await handler(makeReq({
    slug: 'dayton1903',
    provider: 'cvetka',
    mode: 'IZUMLJAJ',
    protocol: 'game-guide-tools-v1',
    opened: ['s1'],
    message: 'Pozdravljena, začniva Dayton 1903. Kateri je prvi izziv?',
    history: [],
  }));
  assert.equal(postRes.status, 200);
  const events = await readEvents(postRes);
  assert.equal(events.find(e => e.type === 'action')?.id, 's2');
  const deltaText = events.filter(e => e.type === 'delta').map(e => e.text).join('');
  assert.match(deltaText, /Daytonu/);
  assert.doesNotMatch(deltaText, /8zTSP|8zC|NARA/i);
  assert.equal(events.at(-1).type, 'done');
  assert.equal(events.at(-1).provider, 'cvetka');
  assert.equal(upstreamCalls.length, 1);
  assert.equal(upstreamCalls[0].body.mode, 'game_guide');
  assert.equal(upstreamCalls[0].body.game_slug, 'dayton1903');
  assert.match(upstreamCalls[0].body.game_system, /Dayton 1903/);
});

test('public AI8-Cvetka intercepts and repairs a sealed spoiler leak before reveal', async () => {
  let callNum = 0;
  const handler = makeHandler({
    accessFactory: async () => { throw Object.assign(Error('AUTH_REQUIRED'), { code: 'AUTH_REQUIRED' }); },
    configured: { cvetka: true },
    continuationSecret: () => SECRET,
    gameFactory: async () => structuredClone(daytonGame),
    logStore: noLog,
    cvetkaUpstream: () => 'https://mock-omen.invalid/public-gams-guide',
    cvetkaFetcher: async () => {
      callNum += 1;
      if (callNum === 1) {
        return Response.json({ ok: true, model: 'AI8-Cvetka-R1-27B-R2', answer: 'Rešitev je zvijanje kril na dvokrilniku!' });
      }
      return Response.json({ ok: true, model: 'AI8-Cvetka-R1-27B-R2', answer: 'Dobra zamisel! Kaj pa bi se zgodilo, če bi spremenil obliko konic kril?' });
    },
  });

  const res = await handler(makeReq({
    slug: 'dayton1903',
    provider: 'cvetka',
    mode: 'IZUMLJAJ',
    protocol: 'game-guide-tools-v1',
    opened: ['s1', 's2'],
    message: 'Kaj če bi dal utež na konec krila?',
    history: [],
  }));
  const events = await readEvents(res);
  const deltaText = events.filter(e => e.type === 'delta').map(e => e.text).join('');
  assert.equal(callNum, 2);
  assert.doesNotMatch(deltaText, /zvijanje kril/i);
  assert.match(deltaText, /konic kril/i);
});

test('public AI8-Cvetka surfaces OWNER_TAKEOVER cleanly on upstream 423', async () => {
  const handler = makeHandler({
    accessFactory: async () => { throw Object.assign(Error('AUTH_REQUIRED'), { code: 'AUTH_REQUIRED' }); },
    configured: { cvetka: true },
    continuationSecret: () => SECRET,
    gameFactory: async () => structuredClone(daytonGame),
    logStore: noLog,
    cvetkaUpstream: () => 'https://mock-omen.invalid/public-gams-guide',
    cvetkaFetcher: async () => Response.json({ ok: false, owner_takeover: true }, { status: 423 }),
  });

  const res = await handler(makeReq({
    slug: 'dayton1903',
    provider: 'cvetka',
    mode: 'IZUMLJAJ',
    protocol: 'game-guide-tools-v1',
    opened: ['s1'],
    message: 'Začniva',
  }));
  const events = await readEvents(res);
  assert.equal(events.at(-1).type, 'error');
  assert.equal(events.at(-1).code, 'OWNER_TAKEOVER');
});

test('GAME_CLOUD_UNLOCK_SHA256 unlocks single Claude/GPT with HttpOnly cookie; wrong password returns 401', async () => {
  let claudeRounds = 0;
  const handler = makeHandler({
    accessFactory: async () => { throw Object.assign(Error('AUTH_REQUIRED'), { code: 'AUTH_REQUIRED' }); },
    configured: { cvetka: true, claude: true, gpt: true },
    continuationSecret: () => SECRET,
    cloudUnlockHash: () => SYNTHETIC_HASH,
    gameFactory: async () => structuredClone(daytonGame),
    clientFactory: async () => ({}),
    round: async () => {
      claudeRounds += 1;
      return { text: 'Kaj meniš o obeh straneh krila?', calls: [], response: { content: [{ type: 'text', text: 'Kaj meniš o obeh straneh krila?' }] } };
    },
    logStore: noLog,
  });

  // 1. Locked cloud request fails with 401 CLOUD_LOCKED.
  const locked = await handler(makeReq({
    slug: 'dayton1903', provider: 'claude', mode: 'IZUMLJAJ', protocol: 'game-guide-tools-v1', opened: ['s1', 's2'], message: 'Poskus.',
  }));
  assert.equal(locked.status, 401);
  assert.equal((await locked.json()).error.code, 'CLOUD_LOCKED');

  // 2. Wrong password returns 401 INVALID_PASSWORD and no cookie.
  const wrong = await handler(makeReq({ operation: 'cloud_unlock', password: 'wrong-password' }));
  assert.equal(wrong.status, 401);
  assert.equal((await wrong.json()).error.code, 'INVALID_PASSWORD');
  assert.equal(wrong.headers.get('set-cookie'), null);

  // 3. Valid password returns 200 and signed HttpOnly; Secure; SameSite=Strict cookie.
  const ok = await handler(makeReq({ operation: 'cloud_unlock', password: SYNTHETIC_PASS }));
  assert.equal(ok.status, 200);
  const setCookie = ok.headers.get('set-cookie') || '';
  assert.match(setCookie, /^__Host-game-cloud-unlock=/);
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /Secure/);
  assert.match(setCookie, /SameSite=Strict/);
  const cookiePair = setCookie.split(';')[0];

  // 4. GET with cookie shows cloud_unlocked=true, owner=false.
  const getUnlocked = await handler(makeReq(null, { method: 'GET', cookie: cookiePair }));
  const gd = await getUnlocked.json();
  assert.equal(gd.cloud_unlocked, true);
  assert.equal(gd.owner, false);

  // 5. Unlocked Claude works, while development=true stays owner-only (403).
  const devDenied = await handler(makeReq({
    slug: 'dayton1903', provider: 'claude', development: true, protocol: 'game-guide-tools-v1', opened: ['s1', 's2'], message: 'Poskus.',
  }, { cookie: cookiePair }));
  assert.equal(devDenied.status, 403);
  assert.equal((await devDenied.json()).error.code, 'DEVELOPMENT_OWNER_ONLY');

  const claudeRes = await handler(makeReq({
    slug: 'dayton1903', provider: 'claude', mode: 'IZUMLJAJ', protocol: 'game-guide-tools-v1', opened: ['s1', 's2'], message: 'Premikam krila.',
  }, { cookie: cookiePair }));
  assert.equal(claudeRes.status, 200);
  const events = await readEvents(claudeRes);
  assert.equal(claudeRounds, 1);
  assert.equal(events.at(-1).type, 'done');
  assert.equal(events.at(-1).provider, 'claude');

  // 6. Tampered cookie is rejected.
  const tampered = await handler(makeReq({
    slug: 'dayton1903', provider: 'claude', mode: 'IZUMLJAJ', protocol: 'game-guide-tools-v1', opened: ['s1', 's2'], message: 'Poskus.',
  }, { cookie: cookiePair + 'x' }));
  assert.equal(tampered.status, 401);

  // 7. v2_chat works publicly for cvetka and with cookie for gpt/claude.
  const v2Locked = await handler(makeReq({
    operation: 'v2_chat', provider: 'gpt', slug: 'turing1936', language: 'sl', system: 'Socratic guide.', message: 'Ideja.', history: [],
  }));
  assert.equal(v2Locked.status, 401);
  const v2Unlocked = await handler(makeReq({
    operation: 'v2_chat', provider: 'claude', slug: 'turing1936', language: 'sl', system: 'Socratic guide.', message: 'Ideja.', history: [],
  }, { cookie: cookiePair }));
  assert.equal(v2Unlocked.status, 200);
  assert.equal((await v2Unlocked.json()).provider, 'claude');
});

test('client files contain zero hardcoded OMEN IP or 127.0.0.1 and use same-origin Prevzemi GPU proxy', async () => {
  const files = [
    '../public/assets/game-guide/game-guide.js',
    '../public/game/js/cvetka-adapter.js',
    '../public/game/js/play-app.js',
    '../public/game/play.html',
    '../public/game/index.html',
  ];
  for (const rel of files) {
    const content = await readFile(new URL(rel, import.meta.url), 'utf8');
    assert.doesNotMatch(content, /193\.77\.159\.220/, `${rel} must not contain raw OMEN IP`);
    assert.doesNotMatch(content, /127\.0\.0\.1/, `${rel} must not contain localhost endpoint`);
  }
  const ggJs = await readFile(new URL('../public/assets/game-guide/game-guide.js', import.meta.url), 'utf8');
  assert.match(ggJs, /\/api\/ai8-studio/);
  assert.match(ggJs, /\/api\/ai8-guide\/health/);
  assert.match(ggJs, /Prevzemi GPU/);
  assert.match(ggJs, /Vrni GPU/);
  assert.doesNotMatch(ggJs, /Dvoboj|ZBOR-4|8zMM/);
  const hubHtml = await readFile(new URL('../public/game/index.html', import.meta.url), 'utf8');
  for (const slug of ['dayton1903', 'faraday1831', 'navierstokes1845', 'tesla1888']) {
    assert.match(hubHtml, new RegExp(`/game/${slug}/`), `hub must link to /game/${slug}/`);
  }
});

test('owner permanent key always unlocks Claude/GPT alongside revocable guest demo key', async () => {
  const OWNER_PASS = 'synthetic-owner-master-test-only';
  const OWNER_HASH = createHash('sha256').update(OWNER_PASS, 'utf8').digest('hex');

  // Both owner key and guest demo key work when both are configured.
  const handlerBoth = makeHandler({
    accessFactory: async () => { throw Object.assign(Error('AUTH_REQUIRED'), { code: 'AUTH_REQUIRED' }); },
    configured: { cvetka: true, claude: true, gpt: true },
    continuationSecret: () => SECRET,
    cloudUnlockHash: () => SYNTHETIC_HASH,
    ownerUnlockHash: () => OWNER_HASH,
    gameFactory: async () => structuredClone(daytonGame),
    logStore: noLog,
  });
  const okOwner = await handlerBoth(makeReq({ operation: 'cloud_unlock', password: OWNER_PASS }));
  assert.equal(okOwner.status, 200);
  const okGuest = await handlerBoth(makeReq({ operation: 'cloud_unlock', password: SYNTHETIC_PASS }));
  assert.equal(okGuest.status, 200);

  // Even when the revocable guest key is removed/cleared, the owner permanent key still unlocks.
  const handlerOwnerOnly = makeHandler({
    accessFactory: async () => { throw Object.assign(Error('AUTH_REQUIRED'), { code: 'AUTH_REQUIRED' }); },
    configured: { cvetka: true, claude: true, gpt: true },
    continuationSecret: () => SECRET,
    cloudUnlockHash: () => '',
    ownerUnlockHash: () => OWNER_HASH,
    gameFactory: async () => structuredClone(daytonGame),
    logStore: noLog,
  });
  const stillOkOwner = await handlerOwnerOnly(makeReq({ operation: 'cloud_unlock', password: OWNER_PASS }));
  assert.equal(stillOkOwner.status, 200);
  const revokedGuest = await handlerOwnerOnly(makeReq({ operation: 'cloud_unlock', password: SYNTHETIC_PASS }));
  assert.equal(revokedGuest.status, 401);
});

test('separate revocable UL FRI guest key unlocks Claude/GPT alongside owner & existing guest keys and revokes independently', async () => {
  const OWNER_PASS = 'synthetic-owner-master-test-only';
  const OWNER_HASH = createHash('sha256').update(OWNER_PASS, 'utf8').digest('hex');
  const ULFRI_PASS = 'synthetic-ulfri-guest-test-only';
  const ULFRI_HASH = createHash('sha256').update(ULFRI_PASS, 'utf8').digest('hex');

  const handlerAllThree = makeHandler({
    accessFactory: async () => { throw Object.assign(Error('AUTH_REQUIRED'), { code: 'AUTH_REQUIRED' }); },
    configured: { cvetka: true, claude: true, gpt: true },
    continuationSecret: () => SECRET,
    cloudUnlockHash: () => SYNTHETIC_HASH,
    ownerUnlockHash: () => OWNER_HASH,
    ulfriUnlockHash: () => ULFRI_HASH,
    gameFactory: async () => structuredClone(daytonGame),
    logStore: noLog,
  });

  const okOwner = await handlerAllThree(makeReq({ operation: 'cloud_unlock', password: OWNER_PASS }));
  assert.equal(okOwner.status, 200);
  const okDemoGuest = await handlerAllThree(makeReq({ operation: 'cloud_unlock', password: SYNTHETIC_PASS }));
  assert.equal(okDemoGuest.status, 200);
  const okUlfriGuest = await handlerAllThree(makeReq({ operation: 'cloud_unlock', password: ULFRI_PASS }));
  assert.equal(okUlfriGuest.status, 200);
  assert.match(okUlfriGuest.headers.get('set-cookie') || '', /^__Host-game-cloud-unlock=/);
  const badPw = await handlerAllThree(makeReq({ operation: 'cloud_unlock', password: 'wrong-password-xyz' }));
  assert.equal(badPw.status, 401);
  assert.equal(badPw.headers.get('set-cookie'), null);

  // Revoking ONLY GAME_ULFRI_UNLOCK_SHA256 rejects UL FRI guest while owner & existing guest remain active.
  const handlerUlfriRevoked = makeHandler({
    accessFactory: async () => { throw Object.assign(Error('AUTH_REQUIRED'), { code: 'AUTH_REQUIRED' }); },
    configured: { cvetka: true, claude: true, gpt: true },
    continuationSecret: () => SECRET,
    cloudUnlockHash: () => SYNTHETIC_HASH,
    ownerUnlockHash: () => OWNER_HASH,
    ulfriUnlockHash: () => '',
    gameFactory: async () => structuredClone(daytonGame),
    logStore: noLog,
  });
  assert.equal((await handlerUlfriRevoked(makeReq({ operation: 'cloud_unlock', password: ULFRI_PASS }))).status, 401);
  assert.equal((await handlerUlfriRevoked(makeReq({ operation: 'cloud_unlock', password: OWNER_PASS }))).status, 200);
  assert.equal((await handlerUlfriRevoked(makeReq({ operation: 'cloud_unlock', password: SYNTHETIC_PASS }))).status, 200);
});

test('free_mode + web_search: unlocked Claude/GPT stream directly with webSearch=true and zero lecturing; unauthenticated web_search stays blocked', async () => {
  const OWNER_PASS = 'synthetic-owner-master-test-only';
  const OWNER_HASH = createHash('sha256').update(OWNER_PASS, 'utf8').digest('hex');
  const roundCalls = [];
  let webFetchCount = 0;

  const handler = makeHandler({
    accessFactory: async () => { throw Object.assign(Error('AUTH_REQUIRED'), { code: 'AUTH_REQUIRED' }); },
    configured: { cvetka: true, claude: true, gpt: true },
    continuationSecret: () => SECRET,
    ownerUnlockHash: () => OWNER_HASH,
    gameFactory: async () => structuredClone(daytonGame),
    logStore: noLog,
    clientFactory: async () => ({ mock: true }),
    cvetkaUpstream: () => 'https://mock-omen.invalid/public-gams-guide',
    cvetkaFetcher: async (_url, opts) => {
      const parsed = JSON.parse(opts.body);
      return Response.json({
        ok: true,
        model: 'AI8-Cvetka-R1-27B-R2',
        answer: `Odgovor: ${parsed.game_system.includes('SVEŽI SPLETNI VIRI') ? 'WEB_OK' : 'NO_WEB'}`,
      });
    },
    webFetcher: async (url) => {
      webFetchCount += 1;
      if (String(url).includes('wikipedia.org')) {
        return Response.json({ query: { search: [{ title: 'Wright Flyer', snippet: '1903 wing-warping biplane' }] } });
      }
      return new Response('', { status: 404 });
    },
    round: async (args) => {
      roundCalls.push(args);
      args.onText?.('Neposreden fizikalni odgovor z internetnimi viri.');
      return { response: { status: 'completed', usage: { input_tokens: 10, output_tokens: 10 } }, text: 'Neposreden fizikalni odgovor z internetnimi viri.', calls: [] };
    },
  });

  // 1) Unauthenticated Cvetka request with web_search=true MUST NOT invoke webFetcher
  const pubRes = await handler(makeReq({
    slug: 'dayton1903', provider: 'cvetka', mode: 'IZUMLJAJ', protocol: 'game-guide-tools-v1',
    opened: ['s1'], message: 'Izračunaj vzgon krila', history: [], free_mode: true, web_search: true,
  }));
  assert.equal(pubRes.status, 200);
  const pubEvents = await readEvents(pubRes);
  assert.equal(webFetchCount, 0);
  assert.match(pubEvents.filter(e => e.type === 'delta').map(e => e.text).join(''), /NO_WEB/);

  // 2) Unlock with owner key -> cookie enables web_search for both Cvetka and Claude/GPT
  const unlockRes = await handler(makeReq({ operation: 'cloud_unlock', password: OWNER_PASS }));
  assert.equal(unlockRes.status, 200);
  const cookie = unlockRes.headers.get('set-cookie').split(';')[0];

  const cvetkaWebRes = await handler(makeReq({
    slug: 'dayton1903', provider: 'cvetka', mode: 'IZUMLJAJ', protocol: 'game-guide-tools-v1',
    opened: ['s1'], message: 'Preveri Wright Flyer podatke', history: [], free_mode: true, web_search: true,
  }, { cookie }));
  const cvetkaWebEvents = await readEvents(cvetkaWebRes);
  assert.ok(webFetchCount > 0, 'unlocked Cvetka with web_search=true must fetch web context');
  assert.match(cvetkaWebEvents.filter(e => e.type === 'delta').map(e => e.text).join(''), /WEB_OK/);

  const claudeFreeRes = await handler(makeReq({
    slug: 'dayton1903', provider: 'claude', mode: 'IZUMLJAJ', protocol: 'game-guide-tools-v1',
    opened: ['s1'], message: 'Poišči na internetu sodobne aeroprofile in primerjaj z 1903.', history: [], free_mode: true, web_search: true,
  }, { cookie }));
  assert.equal(claudeFreeRes.status, 200);
  const claudeEvents = await readEvents(claudeFreeRes);
  assert.equal(roundCalls.length, 1);
  assert.equal(roundCalls[0].webSearch, true);
  assert.equal(roundCalls[0].tourComment, true);
  assert.equal(roundCalls[0].maxTokens, 2400);
  assert.equal(roundCalls[0].input.at(-1).content, 'Poišči na internetu sodobne aeroprofile in primerjaj z 1903.');
  assert.match(claudeEvents.filter(e => e.type === 'delta').map(e => e.text).join(''), /Neposreden fizikalni odgovor/);
  assert.equal(claudeEvents.at(-1).free_mode, true);
  assert.equal(claudeEvents.at(-1).web_search, true);
});
