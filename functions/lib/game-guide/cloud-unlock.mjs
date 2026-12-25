import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../mdlxdcc-guide/access.mjs';

const COOKIE_NAME = '__Host-game-cloud-unlock';
const SCOPE = 'game-cloud-unlock-v1';
const LIFETIME_SEC = 8 * 3600;

function sessionSecret(secretOverride) {
  const secret = secretOverride ?? env('MDLXDCC_GUIDE_SESSION_SECRET');
  if (typeof secret !== 'string' || secret.length < 48) return null;
  return secret;
}

function isValidSha256Hex(value) {
  return typeof value === 'string' && /^[a-f0-9]{64}$/i.test(value.trim());
}

function collectSha256Candidates(...values) {
  const out = [];
  for (const value of values) {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (isValidSha256Hex(item)) out.push(item.trim().toLowerCase());
      }
      continue;
    }
    if (typeof value !== 'string') continue;
    for (const part of value.split(/[\s,;]+/)) {
      if (isValidSha256Hex(part)) out.push(part.trim().toLowerCase());
    }
  }
  return out;
}

export function cloudUnlockConfigured(
  expectedHex = env('GAME_CLOUD_UNLOCK_SHA256'),
  secretOverride,
  ownerHex = env('GAME_OWNER_UNLOCK_SHA256'),
  extraHex = env('GAME_ULFRI_UNLOCK_SHA256')
) {
  return Boolean(
    collectSha256Candidates(ownerHex, expectedHex, extraHex).length > 0 &&
    sessionSecret(secretOverride)
  );
}

export function verifyCloudUnlockPassword(
  password,
  expectedHex = env('GAME_CLOUD_UNLOCK_SHA256'),
  ownerHex = env('GAME_OWNER_UNLOCK_SHA256'),
  extraHex = env('GAME_ULFRI_UNLOCK_SHA256')
) {
  if (typeof password !== 'string' || password.length < 1 || password.length > 256) return false;
  const candidates = collectSha256Candidates(ownerHex, expectedHex, extraHex);
  if (candidates.length === 0) return false;
  const actual = createHash('sha256').update(password, 'utf8').digest();
  let ok = false;
  for (const hex of candidates) {
    const expected = Buffer.from(hex, 'hex');
    if (actual.length === expected.length && timingSafeEqual(actual, expected)) ok = true;
  }
  actual.fill(0);
  return ok;
}

export function cloudUnlockCookie(secretOverride, now = Date.now()) {
  const secret = sessionSecret(secretOverride);
  if (!secret) throw Object.assign(Error('AUTH_UNAVAILABLE'), { code: 'AUTH_UNAVAILABLE', status: 503 });
  const payload = Buffer.from(
    JSON.stringify({ scope: SCOPE, exp: Math.floor(now / 1000) + LIFETIME_SEC })
  ).toString('base64url');
  const sig = createHmac('sha256', secret).update(`${SCOPE}:${payload}`).digest('base64url');
  return `${COOKIE_NAME}=${payload}.${sig}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${LIFETIME_SEC}`;
}

export function cloudUnlockLogoutCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

export function hasCloudUnlock(req, secretOverride, now = Date.now()) {
  const secret = sessionSecret(secretOverride);
  if (!secret) return false;
  const rawCookie = req.headers
    .get('cookie')
    ?.split(';')
    .map(part => part.trim())
    .find(part => part.startsWith(`${COOKIE_NAME}=`))
    ?.slice(COOKIE_NAME.length + 1);
  if (!rawCookie || rawCookie.length > 1000) return false;
  try {
    const [payload, signature, extra] = rawCookie.split('.');
    if (!payload || !signature || extra) return false;
    const expected = createHmac('sha256', secret).update(`${SCOPE}:${payload}`).digest();
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(expected, actual)) return false;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (data?.scope !== SCOPE) return false;
    const nowSec = now / 1000;
    return Number.isFinite(data.exp) && data.exp > nowSec && data.exp <= nowSec + LIFETIME_SEC + 5;
  } catch {
    return false;
  }
}
