// Web Worker wrapper for 0-Float O(N) TSPLIB + .tour verification (keeps main thread at 60 FPS).
import { verifyTourZeroFloat } from './tsp-verifier-core.mjs';

self.onmessage = async (event) => {
  const { id, payload } = event.data || {};
  try {
    const result = await verifyTourZeroFloat(payload);
    const transfer = [];
    if (result.display && result.display.points && result.display.points.buffer) {
      transfer.push(result.display.points.buffer);
    }
    if (result.order && result.order.buffer) {
      transfer.push(result.order.buffer);
    }
    self.postMessage({ id, ok: true, result }, transfer);
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
