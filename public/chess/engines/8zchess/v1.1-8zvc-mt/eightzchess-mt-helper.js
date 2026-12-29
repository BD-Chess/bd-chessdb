/* 8zChess (8zVC C110_CV) Multi-Threaded WASM-SIMD128 Helper Worker.
 * Attaches to the shared WebAssembly.Memory (SharedArrayBuffer) with a 4 MiB thread stack
 * and parks in native WASM memory.atomic.wait32 (0% idle CPU) until Coordinator dispatches Lazy SMP search.
 * SPDX-License-Identifier: MIT
 */
import { initSync, wasm_mt_helper_loop } from './eightzchess_mt.js';

const HELPER_STACK_BYTES = 4 * 1024 * 1024;

self.onmessage = (event) => {
  const { module, memory, helperIdx } = event.data || {};
  try {
    initSync({ module, memory, thread_stack_size: HELPER_STACK_BYTES });
    self.postMessage({ type: 'helper-started', helperIdx });
    wasm_mt_helper_loop(helperIdx);
  } catch (err) {
    self.postMessage({
      type: 'helper-error',
      helperIdx,
      message: err instanceof Error ? err.message : String(err),
    });
  }
};
