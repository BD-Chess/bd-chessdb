import { sha256HexBytes } from './common/rival-worker-contract.mjs';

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

export async function readRdRivalBundle(file) {
  if (file.size > 3_000_000) throw Error('Invalid R&D solver file');
  const bundle = JSON.parse(await file.text());
  if (bundle?.schema !== '8ztsp-rd-rivals-v1') throw Error('Invalid R&D solver file');
  const modules = {};
  for (const engine of Object.keys(expected)) {
    const base64 = bundle.modules?.[engine];
    if (typeof base64 !== 'string') throw Error('Missing R&D solver');
    const decoded = atob(base64), bytes = new Uint8Array(decoded.length);
    for (let i = 0; i < decoded.length; i++) bytes[i] = decoded.charCodeAt(i);
    modules[engine] = bytes;
  }
  return check(modules);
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

export async function installRdRivals(file) {
  const modules = await readRdRivalBundle(file);
  try { await storedBundle(modules); }
  catch { return { modules, saved: false }; }
  return { modules, saved: true };
}
