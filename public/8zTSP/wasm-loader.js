import {decryptWasm,importWasmKey} from './wasm-crypto.mjs';
const params = new URLSearchParams(globalThis.location?.search ?? '');
const enginePreference = '8ztsp-rd-engine';
export const RD_ACCESS = globalThis.document?.documentElement.dataset.tspAccess === 'rd';
function savedEngine() {
  try { return localStorage.getItem(enginePreference); }
  catch { return null; }
}
const requestedEngine = params.get('r9h');
export const R9H_PREVIEW = requestedEngine === '1' ||
  (RD_ACCESS && requestedEngine !== '0' && savedEngine() !== 'r9f');
if (RD_ACCESS && (requestedEngine === '0' || requestedEngine === '1')) {
  try { localStorage.setItem(enginePreference, R9H_PREVIEW ? 'r9h' : 'r9f'); }
  catch { /* Explicit URL still selects the build in this window. */ }
}
export function selectOtherRdEngine() {
  const url = new URL(location.href);
  url.searchParams.set('r9h', R9H_PREVIEW ? '0' : '1');
  location.assign(url);
}
const modules = new Map();
let contentKey;

const protectedRivals = {
  lkh: './rivals/lkh-wasm/lkh_3_0_14.wasm.enc',
  concorde: './rivals/concorde/concorde.wasm.enc',
};
export async function loadRivalWasm(engine) {
  const path = protectedRivals[engine];
  if (!path) return null;
  if (RD_ACCESS || !contentKey) throw Error('Open the protected laboratory to use this solver');
  const response = await fetch(new URL(path, import.meta.url));
  if (!response.ok) throw Error('Encrypted solver module unavailable');
  return decryptWasm(await response.arrayBuffer(), contentKey);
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
      const response = await fetch('/8zTSP/rd-access.json', { cache: 'no-store' });
      if (response.status === 404) {
        const privatePage = new URL('/8zTSP/private.html', location.href);
        privatePage.search = location.search;
        privatePage.hash = location.hash;
        location.replace(privatePage);
        throw Error('Temporary R&D access is closed');
      }
      if (!response.ok) throw Error('Temporary R&D access unavailable');
      key = await importWasmKey((await response.json()).key);
    } else {
      const block = document.getElementById('tsp8z-wasm-key');
      const encoded = block?.textContent;
      block?.remove();
      if (!encoded || block.type !== 'application/json') throw Error('Content key unavailable');
      key = await importWasmKey(JSON.parse(encoded).keyHex);
    }
    for (const shared of supportsSharedThreads() ? [false,true] : [false]) {
      const root = RD_ACCESS ? `./rd/${R9H_PREVIEW ? 'r9h' : 'r9f'}/` : R9H_PREVIEW ? './r9h/' : './';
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
    if (!RD_ACCESS) contentKey = key;
    for (const [variant,module] of prepared) modules.set(variant,module);
    loaderState.metrics = metrics; loaderState.status = 'ready';
  } catch (error) {loaderState.status = 'failed';throw error;}
}
