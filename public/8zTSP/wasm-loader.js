import {decryptWasm,importWasmKey} from './wasm-crypto.mjs';
import {installRdRivals,restoreRdRivals,unlockRivalContentKey} from './rivals/rd-access.mjs';
export const RD_ACCESS = globalThis.document?.documentElement.dataset.tspAccess === 'rd';
export const R9H_PREVIEW = true;
const modules = new Map();
let contentKey;
let rdRivals;

const protectedRivals = {
  lkh: './rivals/lkh-wasm/lkh_3_0_14.wasm.enc',
  concorde: './rivals/concorde/concorde.wasm.enc',
};
export function rivalWasmAvailable(engine) {
  return !RD_ACCESS || !Object.hasOwn(protectedRivals, engine) || !!rdRivals;
}
async function loadProtectedRival(engine, key) {
  const response = await fetch(new URL(protectedRivals[engine], import.meta.url));
  if (!response.ok) throw Error('Encrypted solver module unavailable');
  return decryptWasm(await response.arrayBuffer(), key);
}
export async function activateRdRivals(password) {
  if (!RD_ACCESS) throw Error('R&D is unavailable');
  const response = await fetch('/8zTSP/', { cache: 'no-store' });
  if (!response.ok) throw Error('Protected 8zTSP data unavailable');
  const key = await unlockRivalContentKey(await response.text(), password, location.hostname);
  const modules = Object.fromEntries(await Promise.all(Object.keys(protectedRivals).map(async engine =>
    [engine, await loadProtectedRival(engine, key)])));
  const { saved } = await installRdRivals(modules);
  rdRivals = modules;
  return saved;
}
export async function loadRivalWasm(engine) {
  if (!Object.hasOwn(protectedRivals, engine)) return null;
  if (RD_ACCESS) {
    if (!rdRivals) throw Error('Activate LKH and Concorde on this device first');
    return rdRivals[engine].slice();
  }
  if (!contentKey) throw Error('Solver unavailable');
  return loadProtectedRival(engine, contentKey);
}
export const loaderState = {status:'loading',metrics:null};
export function supportsSharedThreads() {
  if (!crossOriginIsolated || typeof SharedArrayBuffer === 'undefined') return false;
  try {return new WebAssembly.Memory({initial:1,maximum:1,shared:true}).buffer instanceof SharedArrayBuffer;}
  catch {return false;}
}
export function solverModule(shared = false) {
  if (loaderState.status !== 'ready' || !modules.has(shared)) throw Error('Solver unavailable');
  return modules.get(shared);
}
export async function initializeWasm() {
  const prepared = new Map(),metrics = {};
  // Page inserts this block BEFORE BD HTML Protector encrypts the HTML.
  // Remove it immediately; no key or plaintext is persisted in browser storage.
  try {
    if (!crypto.subtle) throw Error('Web Crypto unavailable');
    let key;
    if (RD_ACCESS) {
      const attributes = document.documentElement.dataset;
      const encoded = attributes.tspRdKey;
      delete attributes.tspRdKey;
      if (!encoded) throw Error('Temporary R&D access unavailable');
      key = await importWasmKey(encoded);
    } else {
      const block = document.getElementById('tsp8z-wasm-key');
      const encoded = block?.textContent;
      block?.remove();
      if (!encoded || block.type !== 'application/json') throw Error('Content key unavailable');
      key = await importWasmKey(JSON.parse(encoded).keyHex);
    }
    for (const shared of supportsSharedThreads() ? [false,true] : [false]) {
      const root = RD_ACCESS ? './rd/r9h/' : './r9h/';
      const path = `${root}${shared ? 'pkg-shared' : 'pkg'}/tsp8z_web_bg.wasm.enc`;
      const response = await fetch(new URL(path,import.meta.url));
      if (!response.ok) throw Error('Encrypted module unavailable');
      const began = performance.now();
      const plaintext = await decryptWasm(await response.arrayBuffer(),key);
      try {
        const hash = await crypto.subtle.digest('SHA-256',plaintext);
        const module = await WebAssembly.compile(plaintext);
        prepared.set(shared,module);
        metrics[shared ? 'shared' : 'serial'] = {decryptCompileMilliseconds:performance.now()-began,
          sha256:Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')};
      } finally {plaintext.fill(0);}
    }
    if (RD_ACCESS) rdRivals = await restoreRdRivals();
    else contentKey = key;
    for (const [variant,module] of prepared) modules.set(variant,module);
    loaderState.metrics = metrics; loaderState.status = 'ready';
  } catch (error) {loaderState.status = 'failed';throw error;}
}
