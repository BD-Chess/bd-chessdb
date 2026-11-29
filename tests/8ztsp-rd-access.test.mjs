import assert from 'node:assert/strict';
import test from 'node:test';
import { readRdRivalBundle, restoreRdRivals } from '../public/8zTSP/rivals/rd-access.mjs';

test('rejects oversized or unrelated device activation files', async () => {
  await assert.rejects(readRdRivalBundle({ size: 3_000_001 }), /Invalid R&D solver file/);
  await assert.rejects(readRdRivalBundle(new Blob(['{}'])), /Invalid R&D solver file/);
  await assert.rejects(readRdRivalBundle(new Blob(['{"schema":"8ztsp-rd-rivals-v1"}'])), /Missing R&D solver/);
});

test('an arbitrary WebAssembly program cannot be installed as a research solver', async () => {
  const minimalWasm = 'AGFzbQEAAAA=';
  const contents = JSON.stringify({ schema: '8ztsp-rd-rivals-v1', modules: { lkh: minimalWasm, concorde: minimalWasm } });
  await assert.rejects(readRdRivalBundle(new Blob([contents])), /Unexpected R&D solver build/);
});

test('the base R&D page stays available without a local solver store', async () => {
  assert.equal(await restoreRdRivals(), null);
});
