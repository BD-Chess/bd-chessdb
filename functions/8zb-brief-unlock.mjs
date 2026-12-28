import {createHash, timingSafeEqual} from 'node:crypto';
import {getStore} from '@netlify/blobs';
import {verifyOwner} from './lib/mdlxdcc-guide/access.mjs';

const BRIEF_STORE = '8zb-private-brief';
const BRIEF_KEY = 'brief/v1';

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function sha256Buf(text) {
  return createHash('sha256').update(String(text), 'utf8').digest();
}

function constantTimePasswordMatch(candidate, secret) {
  if (typeof candidate !== 'string' || typeof secret !== 'string') return false;
  if (!candidate.length || !secret.length) return false;
  // Digest both sides so buffer lengths always match (32 B) and timing reveals no secret length.
  return timingSafeEqual(sha256Buf(candidate), sha256Buf(secret));
}

function readEnv(key) {
  return globalThis.Netlify?.env?.get(key) ?? '';
}

export function makeHandler({
  ownerVerifier = verifyOwner,
  envGet = readEnv,
  storeFactory = name => getStore(name, {consistency: 'strong'}),
} = {}) {
  return async function unlock(req) {
    if (req.method === 'GET') {
      const guestActive = Boolean(String(envGet('BD_GUEST_8ZB_PASS') || '').trim().length >= 8);
      return json({
        schema: '8zBBriefUnlockHealthV1',
        configured: true,
        policy: 'owner-permanent+revocable-guest-env',
        guestPassConfigured: guestActive,
        store: BRIEF_STORE,
      }, 200);
    }
    if (req.method !== 'POST') return json({error: 'method'}, 405);

    const origin = req.headers.get('origin');
    if (!origin || origin !== new URL(req.url).origin) return json({error: 'origin'}, 403);
    if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
      return json({error: 'input'}, 400);
    }

    try {
      const reader = req.body?.getReader();
      if (!reader) return json({error: 'input'}, 400);
      let size = 0;
      const parts = [];
      while (true) {
        const {value, done} = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 4096) {
          await reader.cancel();
          return json({error: 'input'}, 413);
        }
        parts.push(value);
      }
      const body = JSON.parse(Buffer.concat(parts).toString('utf8'));
      if (
        body?.schema !== '8zBBriefUnlockV1' ||
        typeof body.password !== 'string' ||
        !body.password.length ||
        body.password.length > 1024
      ) {
        return json({error: 'input'}, 400);
      }

      const candidate = body.password;
      body.password = '';

      let accessClass = null;
      let owner = false;
      let ownerUnavailable = false;
      try {
        owner = Boolean(await ownerVerifier(candidate));
      } catch (_) {
        ownerUnavailable = true;
      }

      if (owner) {
        accessClass = 'owner';
      } else {
        const guestPass = String(envGet('BD_GUEST_8ZB_PASS') || '');
        if (guestPass.length >= 8 && constantTimePasswordMatch(candidate, guestPass)) {
          accessClass = 'guest';
        } else {
          return json({error: ownerUnavailable ? 'unavailable' : 'unauthorized'}, ownerUnavailable ? 503 : 401);
        }
      }

      const store = storeFactory(BRIEF_STORE);
      const brief = await store.get(BRIEF_KEY, {type: 'json'});
      if (!brief || brief.schema !== '8zBPrivateBriefV1') {
        return json({error: 'brief_unavailable'}, 503);
      }

      return json({
        schema: '8zBBriefUnlockV1',
        accessClass,
        brief,
      }, 200);
    } catch (_) {
      return json({error: 'unlock'}, 400);
    }
  };
}

export default makeHandler();

export const config = {
  path: '/api/8zb-brief-unlock',
  rateLimit: {windowLimit: 8, windowSize: 60, aggregateBy: ['ip', 'domain']},
};
