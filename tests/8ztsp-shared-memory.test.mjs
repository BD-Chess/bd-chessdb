import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createSharedSolverMemory, ENGINE_BUILD, R9H_BUILD } from '../public/8zTSP/engine-build.mjs';

for (const [variant, path, build] of [
  ['R9f', '../public/8zTSP/pkg-shared/tsp8z_web.js', ENGINE_BUILD],
  ['R9h', '../public/8zTSP/r9h/pkg-shared/tsp8z_web.js', R9H_BUILD],
]) {
  test(`${variant} page-owned shared memory matches the generated WASM import`, async () => {
    const glue = await readFile(new URL(path, import.meta.url), 'utf8');
    const initialPages = Number(glue.match(/new WebAssembly\.Memory\(\{\s*initial:\s*(\d+)\s*,/)?.[1]);
    assert.ok(initialPages > 0);
    const memory = createSharedSolverMemory(build);
    assert.ok(memory.buffer instanceof SharedArrayBuffer);
    assert.equal(memory.buffer.byteLength, initialPages * 65536);
  });
}
