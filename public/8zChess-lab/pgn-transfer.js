/* 8zChess Lab — Pure UTF-8 Base64URL PGN Hash Handoff Helper (Browser + Node safe)
 * Encodes current game PGN into a compact local URL hash (#pgn=<base64url>) for 1-click
 * transfer to ChessBest LAB without ever sending data over the network.
 * SPDX-License-Identifier: MIT
 */

export const MAX_TRANSFER_PGN_BYTES = 131072; // 128 KiB safe URL hash cap

export function encodeUtf8Base64Url(text) {
  const str = String(text ?? '');
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  const b64 = typeof btoa === 'function'
    ? btoa(bin)
    : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeUtf8Base64Url(encoded) {
  const clean = String(encoded ?? '').trim();
  if (!clean || !/^[A-Za-z0-9_-]+$/.test(clean)) return '';
  let b64 = clean.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  let bytes;
  if (typeof atob === 'function') {
    const bin = atob(b64);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } else {
    bytes = new Uint8Array(Buffer.from(b64, 'base64'));
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

export function buildChessBestTransferHref(baseHref, pgnText) {
  const cleanBase = String(baseHref || '/chess-lab/').split('#')[0];
  const trimmed = String(pgnText ?? '').trim();
  if (!trimmed) return cleanBase;
  const byteLen = new TextEncoder().encode(trimmed).length;
  if (byteLen > MAX_TRANSFER_PGN_BYTES) return cleanBase;
  return `${cleanBase}#pgn=${encodeUtf8Base64Url(trimmed)}`;
}

export function extractPgnFromHash(hashStr) {
  const raw = String(hashStr ?? '');
  const m = raw.match(/(?:^#|&)pgn=([A-Za-z0-9_-]+)/);
  if (!m || !m[1] || m[1].length > 262144) return '';
  return decodeUtf8Base64Url(m[1]).trim();
}
