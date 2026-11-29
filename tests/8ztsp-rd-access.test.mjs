import assert from 'node:assert/strict';
import test from 'node:test';
import { installRdRivals, restoreRdRivals, unlockRivalContentKey } from '../public/8zTSP/rivals/rd-access.mjs';

test('requires the original protected site envelope', async () => {
  await assert.rejects(unlockRivalContentKey('<html></html>', 'test', 'www.mdlxdcc.org'), /Missing protected/);
  await assert.rejects(unlockRivalContentKey('<script id="bdhp-page-data">{"v":3,"n":1}</script>',
    'test', 'www.mdlxdcc.org'), /Invalid protected/);
});

test('an arbitrary WebAssembly program cannot be installed as a research solver', async () => {
  const minimalWasm = Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0);
  await assert.rejects(installRdRivals({ lkh: minimalWasm, concorde: minimalWasm }), /Unexpected R&D solver build/);
});

test('the base R&D page stays available without a local solver store', async () => {
  assert.equal(await restoreRdRivals(), null);
});
