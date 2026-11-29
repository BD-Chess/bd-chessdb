import assert from 'node:assert/strict';
import test from 'node:test';
import { buildLkhParText, lkhPrecisionForEuclideanMap } from '../public/8zTSP/rivals/lkh-wasm/lkh-profiles.mjs';

test('both LKH profiles bound internal costs on the Finland 2 cm grid', () => {
  const map = { xs: [0, 32_165_500], ys: [0, 56_970_400] };
  const precision = lkhPrecisionForEuclideanMap(map);
  assert.equal(precision, 16);
  // A real edge from the Finland map whose scaled cost wraps at precision 100.
  const edge = 58_587_105;
  assert.notEqual(Math.imul(edge, 100) % 100, 0);
  assert.equal(Math.imul(edge, precision) / precision, edge);
  for (const profile of ['default', 'competition']) {
    const { parameters, parText } = buildLkhParText({ profile, precision });
    assert.equal(parameters.PRECISION, '16');
    assert.match(parText, /^PRECISION = 16$/m);
    assert.equal(parameters.CANDIDATE_SET_TYPE, profile === 'competition' ? 'DELAUNAY PURE' : undefined);
  }
});

test('small maps keep precision 100 and unrepresentable edges fail before WASM', () => {
  assert.equal(lkhPrecisionForEuclideanMap({ xs: [-1000, 2000], ys: [10, 3000] }), 100);
  assert.equal(lkhPrecisionForEuclideanMap({ xs: [0, 0x3fffffff], ys: [0, 0] }), 1);
  assert.throws(() => lkhPrecisionForEuclideanMap({ xs: [0, 0x40000000], ys: [0, 0] }), /integer limits/);
});
