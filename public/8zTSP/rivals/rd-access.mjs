import { sha256HexBytes } from './common/rival-worker-contract.mjs';
import { importWasmKey } from '../wasm-crypto.mjs';

const expected = {
  lkh: 'a195c67a866dc239f2b03345600b1e4ce3aa24594c9ac4c2dd713489b4b26c9f',
  concorde: 'abc7f62e9d46ad4752b26bd3c7bbc3eea4094df21fcb1acda3126b925e7f5b49',
};

async function check(modules) {
  for (const [engine, sha] of Object.entries(expected)) {
    const bytes = modules?.[engine];
    if (!(bytes instanceof Uint8Array) || await sha256HexBytes(bytes) !== sha) {
      throw Error('Unexpected R&D solver build');
    }
  }
  return modules;
}

const encoder = new TextEncoder(), decoder = new TextDecoder('utf-8', { fatal: true });
const base64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const digest = bytes => crypto.subtle.digest('SHA-256', bytes);
const concat = parts => new Blob(parts).arrayBuffer();

export async function unlockRivalContentKey(html, password, hostname) {
  const json = html.match(/<script\b[^>]*\bid="bdhp-page-data"[^>]*>([\s\S]*?)<\/script>/i)?.[1];
  if (!json) throw Error('Missing protected 8zTSP data');
  const envelope = JSON.parse(json);
  const { v, n, k, p, d } = envelope;
  if (v !== 3 || !Number.isInteger(n) || n < 100_000 || n > 5_000_000 ||
      !Array.isArray(k) || k.length < 1 || k.length > 8 || typeof d?.x !== 'string' || (d.z !== 0 && d.z !== 1)) {
    throw Error('Invalid protected 8zTSP data');
  }
  // The same host-bound BD HTML Protector v3 envelope used by the main site.
  const binding = await digest(encoder.encode(hostname.trim().toLowerCase().replace(/\.+$/, '')));
  const prefix = label => [encoder.encode('BDHP3\0' + label + '\0'), base64(p), new Uint8Array(1)];
  const wrapAad = await digest(await concat([...prefix('wrap'), binding]));
  const material = await crypto.subtle.importKey('raw',
    await concat([encoder.encode(password), new Uint8Array(1), binding]), 'PBKDF2', false, ['deriveKey']);
  let payloadKey;
  for (const slot of k) {
    try {
      const key = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: base64(slot.s), iterations: n, hash: 'SHA-256' },
        material, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      const bytes = new Uint8Array(await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: base64(slot.i), additionalData: wrapAad }, key, base64(slot.c)));
      try { payloadKey = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['decrypt']); }
      finally { bytes.fill(0); }
      break;
    } catch { /* Try the next existing password slot. */ }
  }
  if (!payloadKey) throw Error('Incorrect password');
  const aad = await digest(await concat([...prefix('data'), encoder.encode(d.x), new Uint8Array(1), binding]));
  const bytes = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64(d.i), additionalData: aad }, payloadKey, base64(d.c));
  const data = d.z
    ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    : bytes;
  const keyJson = decoder.decode(data).match(/<script\b[^>]*\bid="tsp8z-wasm-key"[^>]*>([\s\S]*?)<\/script>/i)?.[1];
  new Uint8Array(bytes).fill(0);
  new Uint8Array(data).fill(0);
  if (!keyJson) throw Error('Missing solver content key');
  return importWasmKey(JSON.parse(keyJson).keyHex);
}

async function storedBundle(modules) {
  const db = await new Promise((resolve, reject) => {
    const open = indexedDB.open('8ztsp-rd-solvers', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('modules');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('modules', modules ? 'readwrite' : 'readonly');
      const store = tx.objectStore('modules');
      const request = modules ? store.put(modules, 'current') : store.get('current');
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function restoreRdRivals() {
  try { return await check(await storedBundle()); }
  catch { return null; }
}

export async function installRdRivals(modules) {
  await check(modules);
  try { await storedBundle(modules); }
  catch { return { modules, saved: false }; }
  return { modules, saved: true };
}
