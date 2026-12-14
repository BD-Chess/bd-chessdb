// FILE: tests/chess-lab-regression-gate.test.mjs
/*
 * ChessDCC / BD × AI Lab / MDL×DCC
 * AI8 TEAMWORK R6 — Krog 6
 * Multi-game Drift & Brier Regression Gate
 *
 * Execute:
 *   node --test tests/chess-lab-regression-gate.test.mjs
 *
 * Dependencies:
 *   Node.js standard library
 *   Actual existing ChessDCC modules for integration tests
 *
 * All generated chess fixtures are synthetic test data.
 * No network, external PGN or engine execution is required.
 *
 * Empirical receipt fixtures test gate mechanics only.
 * They do not establish real-world empirical quality or GO.
 *
 * Tests are supplied for execution in the target repository.
 * No PASS count is claimed before actual execution.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);

const Gate = require(
  '../public/chess-lab/js/8zc-regression-gate.js'
);

const Empirical = require(
  '../public/chess-lab/js/8zc-empirical-arena.js'
);

const Calibration = require(
  '../public/chess-lab/js/8zc-cdb-wdl-calibration.js'
);

const Shadow = require(
  '../public/chess-lab/js/8zc-shadow-arbitration.js'
);

const SOURCE_URL = new URL(
  '../public/chess-lab/js/8zc-regression-gate.js',
  import.meta.url
);

const FEN_WHITE =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const FEN_BLACK =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1';

const SYNTHETIC_PROVENANCE = Object.freeze({
  kind: 'synthetic',
  source: 'r6-regression-test-fixture'
});

const NO_DEPS = Object.freeze({
  useGlobals: false
});

const REAL_DEPS = Object.freeze({
  useGlobals: false,

  deps: Object.freeze({
    ChessEmpiricalArena: Empirical,
    ChessCdbWdlCalibration: Calibration,
    ChessShadowArbitration: Shadow
  })
});

function close(actual, expected, tolerance = 1e-10) {
  assert.ok(
    Number.isFinite(actual),
    'expected a finite number'
  );

  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} != ${expected}`
  );
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function freezeDeep(value) {
  if (
    value &&
    typeof value === 'object' &&
    !Object.isFrozen(value)
  ) {
    Object.values(value).forEach(freezeDeep);
    Object.freeze(value);
  }

  return value;
}

function assertFiniteTree(value, path = 'root') {
  if (typeof value === 'number') {
    assert.ok(
      Number.isFinite(value),
      `nonfinite number at ${path}`
    );

    return;
  }

  if (
    value !== null &&
    typeof value === 'object'
  ) {
    for (const [key, child] of Object.entries(value)) {
      assertFiniteTree(
        child,
        `${path}.${key}`
      );
    }
  }
}

function assertFrozenTree(value, path = 'root') {
  if (
    value !== null &&
    typeof value === 'object'
  ) {
    assert.equal(
      Object.isFrozen(value),
      true,
      `${path} must be frozen`
    );

    for (const [key, child] of Object.entries(value)) {
      assertFrozenTree(
        child,
        `${path}.${key}`
      );
    }
  }
}

function row(
  gameId,
  ply,
  overrides = {}
) {
  return {
    gameId,
    ply,

    fen: FEN_WHITE,
    sideToMove: 'w',
    perspective: 'stm',

    white: 'Player A',
    black: 'Player B',
    player: 'Player A',

    phase: 'middlegame',
    sharpness: 'quiet',

    cp: 0,
    target: 0.5,
    expectedScore: 0.5,

    mate: null,
    tbOutcome: null,

    dccSensors: {
      stability: 0.8,
      volatility: 8,
      complexity: 0.3
    },

    provenance: [
      clone(SYNTHETIC_PROVENANCE)
    ],

    ...overrides
  };
}

/*
 * 360 positions:
 *   6 distinct games
 *   60 positions per game
 *   3 phases, 120 positions each
 *   2 players, 180 positions each
 *   6 phase × player strata, 60 positions each
 *
 * All targets are draws. Therefore targets remain
 * consistent even when side to move changes.
 */

function corpus(overrides = {}) {
  const result = [];

  for (let g = 0; g < 6; g++) {
    for (let ply = 0; ply < 60; ply++) {
      const blackToMove = ply % 2 === 1;

      const phase = ply < 20
        ? 'opening'
        : ply < 40
          ? 'middlegame'
          : 'endgame';

      result.push(
        row(
          `game-${g}`,
          ply,
          {
            fen: blackToMove
              ? FEN_BLACK
              : FEN_WHITE,

            sideToMove: blackToMove
              ? 'b'
              : 'w',

            player: blackToMove
              ? 'Player B'
              : 'Player A',

            phase,

            sharpness: ply % 4 < 2
              ? 'quiet'
              : 'sharp',

            ...overrides
          }
        )
      );
    }
  }

  return result;
}

function population(
  openingCount,
  total = 100
) {
  return Array.from(
    { length: total },
    (_, index) => ({
      phase: index < openingCount
        ? 'opening'
        : 'middlegame',

      sharpness: 'quiet',
      cp: 0,
      expectedScore: 0.5
    })
  );
}

function simpleReport(overrides = {}) {
  return {
    version: 'test-report-v1',

    metricDefinition:
      Gate.METRIC_DEFINITION,

    brier: 0.10,
    ece: 0.05,
    eceBinCount: 10,

    exactProtection: {
      checked: 5,
      preserved: 5,
      failed: 0,
      passed: true
    },

    ...overrides
  };
}

/*
 * =====================================================
 * 01–08: MODULE, UMD AND FIXED CONTRACT
 * =====================================================
 */

test('01 CommonJS exports correct VERSION and LAB_ONLY scope', () => {
  assert.equal(
    Gate.VERSION,
    '1.0.0-gate-r6'
  );

  assert.equal(
    Gate.SCOPE,
    'LAB_ONLY'
  );

  assert.equal(
    Object.isFrozen(Gate),
    true
  );
});

test('02 browser UMD exports ChessRegressionGate', () => {
  const code = readFileSync(
    SOURCE_URL,
    'utf8'
  );

  const sandbox = {};

  runInNewContext(code, sandbox);

  assert.equal(
    sandbox.ChessRegressionGate.VERSION,
    Gate.VERSION
  );

  assert.equal(
    typeof sandbox.ChessRegressionGate.runRegressionGate,
    'function'
  );
});

test('03 all six public API functions are exported', () => {
  const methods = [
    'computePopulationDrift',
    'compareCalibrationBaselines',
    'evaluatePhaseStratifiedRegression',
    'runRegressionGate',
    'buildBaselineSnapshot'
  ];

  for (const name of methods) {
    assert.equal(
      typeof Gate[name],
      'function'
    );
  }

  assert.equal(
    typeof Gate.GATE_THRESHOLDS,
    'object'
  );
});

test('04 thresholds contain all required fields', () => {
  assert.deepEqual(
    Object.keys(Gate.GATE_THRESHOLDS).sort(),
    [
      'maxDeltaBrierRegression',
      'maxEceDrift',
      'maxExactLossCount',
      'maxPsiDrift',
      'minBaselinePositions',
      'minCandidatePositions'
    ].sort()
  );
});

test('05 GATE_THRESHOLDS is immutable', () => {
  assert.ok(
    Object.isFrozen(Gate.GATE_THRESHOLDS)
  );

  assert.throws(() => {
    Gate.GATE_THRESHOLDS.maxExactLossCount = 100;
  }, TypeError);

  assert.equal(
    Gate.GATE_THRESHOLDS.maxExactLossCount,
    0
  );
});

test('06 threshold overrides cannot weaken the gate', () => {
  const records = corpus();

  const result = Gate.runRegressionGate(
    records,
    records,
    {
      ...NO_DEPS,
      thresholds: {
        minBaselinePositions: 0
      }
    }
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );

  assert.match(
    result.error,
    /immutable/i
  );
});

test('07 actual integration modules expose verified APIs', () => {
  assert.equal(
    typeof Empirical.brierScore,
    'function'
  );

  assert.equal(
    typeof Empirical.expectedCalibrationError,
    'function'
  );

  assert.equal(
    typeof Empirical.buildDataset,
    'function'
  );

  assert.equal(
    typeof Calibration.calibrateScore,
    'function'
  );

  assert.equal(
    typeof Shadow.normalizeDccSensors,
    'function'
  );
});

test('08 module import does not modify global state in CommonJS', () => {
  const before = globalThis.ChessRegressionGate;

  require(
    '../public/chess-lab/js/8zc-regression-gate.js'
  );

  assert.equal(
    globalThis.ChessRegressionGate,
    before
  );
});

/*
 * =====================================================
 * 09–18: POPULATION STABILITY INDEX
 * =====================================================
 */

test('09 identical populations produce exactly zero PSI', () => {
  const records = population(50);

  const result = Gate.computePopulationDrift(
    records,
    records,
    NO_DEPS
  );

  assert.equal(result.maxPsi, 0);
  assert.equal(result.verdict, 'PASS');

  for (const metric of Object.values(result.metrics)) {
    assert.equal(metric.psi, 0);
    assert.equal(metric.totalVariation, 0);
  }
});

test('10 identical proportions with different sample sizes yield zero PSI', () => {
  const result = Gate.computePopulationDrift(
    population(50, 100),
    population(100, 200),
    NO_DEPS
  );

  assert.equal(result.maxPsi, 0);
});

test('11 moderate phase drift produces WARN', () => {
  const result = Gate.computePopulationDrift(
    population(50),
    population(67),
    NO_DEPS
  );

  assert.equal(result.verdict, 'WARN');

  assert.ok(
    result.metrics.phase.psi >=
      Gate.PSI_WARNING_THRESHOLD
  );

  assert.ok(
    result.metrics.phase.psi <=
      Gate.GATE_THRESHOLDS.maxPsiDrift
  );

  assert.equal(result.metrics.cp.psi, 0);
});

test('12 severe phase drift produces FAIL', () => {
  const result = Gate.computePopulationDrift(
    population(50),
    population(85),
    NO_DEPS
  );

  assert.equal(result.verdict, 'FAIL');

  assert.ok(
    result.metrics.phase.psi >
      Gate.GATE_THRESHOLDS.maxPsiDrift
  );
});

test('13 complete support shift remains finite', () => {
  const result = Gate.computePopulationDrift(
    population(100),
    population(0),
    NO_DEPS
  );

  assert.equal(result.verdict, 'FAIL');

  assert.ok(
    result.metrics.phase.psi > 1
  );

  close(
    result.metrics.phase.totalVariation,
    1
  );

  assertFiniteTree(result);
});

test('14 PSI is symmetric under population exchange', () => {
  const a = population(25);
  const b = population(65);

  const ab = Gate.computePopulationDrift(
    a, b, NO_DEPS
  );

  const ba = Gate.computePopulationDrift(
    b, a, NO_DEPS
  );

  close(ab.maxPsi, ba.maxPsi);
});

test('15 CP drift is detected independently of phase', () => {
  const baseline = population(50);

  const candidate = baseline.map(record => ({
    ...record,
    cp: 400
  }));

  const result = Gate.computePopulationDrift(
    baseline,
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.metrics.phase.psi,
    0
  );

  assert.ok(
    result.metrics.cp.psi >
      Gate.GATE_THRESHOLDS.maxPsiDrift
  );
});

test('16 expected-score WDL drift is detected independently of CP', () => {
  const baseline = population(50);

  const candidate = baseline.map(record => ({
    ...record,
    expectedScore: 0.95
  }));

  const result = Gate.computePopulationDrift(
    baseline,
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.metrics.cp.psi,
    0
  );

  assert.ok(
    result.metrics.wdl.psi >
      Gate.GATE_THRESHOLDS.maxPsiDrift
  );
});

test('17 sharpness drift is detected', () => {
  const baseline = population(50);

  const candidate = baseline.map(record => ({
    ...record,
    sharpness: 'sharp'
  }));

  const result = Gate.computePopulationDrift(
    baseline,
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.metrics.sharpness.verdict,
    'FAIL'
  );
});

test('18 empty population is unavailable, not zero drift', () => {
  const result = Gate.computePopulationDrift(
    [],
    population(50),
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );

  assert.equal(result.maxPsi, null);

  for (const metric of Object.values(result.metrics)) {
    assert.equal(metric.psi, null);
  }

  assertFiniteTree(result);
});

/*
 * =====================================================
 * 19–29: BRIER, ECE AND REPORT COMPATIBILITY
 * =====================================================
 */

test('19 positive Brier delta has regression direction', () => {
  const result = Gate.compareCalibrationBaselines(
    simpleReport(),
    simpleReport({ brier: 0.12 }),
    NO_DEPS
  );

  close(result.deltaBrier, 0.02);

  assert.equal(
    result.verdict,
    'FAIL_REGRESSION'
  );
});

test('20 Brier improvement is not classified as regression', () => {
  const result = Gate.compareCalibrationBaselines(
    simpleReport(),
    simpleReport({ brier: 0.08 }),
    NO_DEPS
  );

  close(result.deltaBrier, -0.02);

  assert.equal(
    result.brierRegression,
    0
  );

  assert.notEqual(
    result.verdict,
    'FAIL_REGRESSION'
  );
});

test('21 excessive ECE regression hard-fails', () => {
  const result = Gate.compareCalibrationBaselines(
    simpleReport(),
    simpleReport({ ece: 0.09 }),
    NO_DEPS
  );

  close(result.deltaEce, 0.04);

  assert.equal(
    result.verdict,
    'FAIL_REGRESSION'
  );
});

test('22 ECE improvement does not trigger quality failure', () => {
  const result = Gate.compareCalibrationBaselines(
    simpleReport(),
    simpleReport({ ece: 0.01 }),
    NO_DEPS
  );

  close(result.deltaEce, -0.04);
  close(result.absoluteEceDrift, 0.04);

  assert.equal(result.eceRegression, 0);

  assert.notEqual(
    result.verdict,
    'FAIL_REGRESSION'
  );
});

test('23 subthreshold positive regression produces WARN', () => {
  const result = Gate.compareCalibrationBaselines(
    simpleReport(),
    simpleReport({
      brier: 0.101,
      ece: 0.051
    }),
    NO_DEPS
  );

  assert.equal(result.verdict, 'WARN');

  assert.ok(result.regression > 0);
});

test('24 missing ECE cannot establish calibration PASS', () => {
  const result = Gate.compareCalibrationBaselines(
    simpleReport(),
    simpleReport({ ece: null }),
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );

  assert.ok(
    result.blockers.includes(
      'MISSING_COMPARABLE_BRIER_OR_ECE'
    )
  );
});

test('25 mismatched metric definitions are rejected', () => {
  const result = Gate.compareCalibrationBaselines(
    simpleReport(),
    simpleReport({
      metricDefinition: 'multiclass_wdl_brier'
    }),
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );
});

test('26 mismatched ECE bin settings are rejected', () => {
  const result = Gate.compareCalibrationBaselines(
    simpleReport(),
    simpleReport({
      eceBinCount: 20
    }),
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );

  assert.match(
    result.error,
    /ECE bin count/
  );
});

test('27 different model versions may be compared', () => {
  const result = Gate.compareCalibrationBaselines(
    simpleReport({ version: 'model-v1' }),
    simpleReport({ version: 'model-v2' }),
    NO_DEPS
  );

  assert.equal(result.deltaBrier, 0);
  assert.equal(result.deltaEce, 0);

  assert.notEqual(
    result.verdict,
    'STOP_INSUFFICIENT'
  );
});

test('28 Krog 4 all-position Brier is not substituted for soft Brier', () => {
  const report = {
    version: '1.0.0-calib-r6',
    primaryModelId: 'C3',

    metrics: {
      C3: {
        brierScore: 0.01,
        softBrierScore: 0.20
      }
    },

    exactProtection: {
      checked: 5,
      preserved: 5,
      failed: 0,
      passed: true
    }
  };

  const result = Gate.compareCalibrationBaselines(
    report,
    report,
    NO_DEPS
  );

  assert.equal(
    result.baseline.brier,
    0.20
  );

  assert.equal(
    result.baseline.ece,
    null
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );
});

test('29 paired report delta is distinct from improvement versus C0', () => {
  const baseline = {
    version: '1.0.0-empirical-r6',
    primaryModelId: 'C3',

    metrics: {
      C3: {
        brier: 0,
        ece: 0,
        deltaBrier: 0.1
      }
    },

    predictions: [{
      gameId: 'g1',
      ply: 1,
      fen: FEN_WHITE,
      target: 0.5,
      scores: { C3: 0.5 }
    }],

    exactProtection: {
      checked: 7,
      preserved: 7,
      failed: 0,
      passed: true
    }
  };

  const candidate = clone(baseline);

  candidate.metrics.C3.brier = 0.01;
  candidate.metrics.C3.ece = 0.1;
  candidate.metrics.C3.deltaBrier = 0.09;

  candidate.predictions[0].scores.C3 = 0.6;

  const result = Gate.compareCalibrationBaselines(
    baseline,
    candidate,
    NO_DEPS
  );

  close(result.pairedDelta, 0.01);

  close(
    result.deltaImprovementVsC0,
    -0.01
  );

  assert.equal(
    result.paired.fullCoverage,
    true
  );

  assert.equal(
    result.verdict,
    'FAIL_REGRESSION'
  );
});

/*
 * =====================================================
 * 30–37: EXACT MATE / TABLEBASE PROTECTION
 * =====================================================
 */

test('30 exact mate positive outcome is preserved', () => {
  const baseline = corpus();

  baseline.push(
    row('mate-game', 1, {
      mate: 3,
      cp: 700,
      expectedScore: 1,
      target: 0
    })
  );

  const result = Gate.runRegressionGate(
    baseline,
    clone(baseline),
    NO_DEPS
  );

  assert.equal(
    result.exactProtection.candidate.failed,
    0
  );

  assert.equal(
    result.candidate.softPositions,
    360
  );

  assert.equal(
    result.candidate.exactProtection.checked,
    1
  );
});

test('31 exact positive mate regression hard-fails', () => {
  const baseline = corpus();

  baseline.push(
    row('mate-game', 1, {
      mate: 3,
      expectedScore: 1
    })
  );

  const candidate = clone(baseline);

  candidate.at(-1).expectedScore = 0.99;

  const result = Gate.runRegressionGate(
    baseline,
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'FAIL_REGRESSION'
  );

  assert.ok(
    result.blockers.includes(
      'EXACT_MATE_TB_REGRESSION'
    )
  );
});

test('32 exact negative mate regression hard-fails', () => {
  const baseline = corpus();

  baseline.push(
    row('negative-mate', 1, {
      mate: -4,
      expectedScore: 0
    })
  );

  const candidate = clone(baseline);

  candidate.at(-1).expectedScore = 0.01;

  const result = Gate.runRegressionGate(
    baseline,
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'FAIL_REGRESSION'
  );

  assert.equal(
    result.exactProtection.candidate.failed,
    1
  );
});

test('33 exact tablebase draw regression hard-fails', () => {
  const baseline = corpus();

  baseline.push(
    row('tb-draw', 1, {
      tbOutcome: 0,
      expectedScore: 0.5
    })
  );

  const candidate = clone(baseline);

  candidate.at(-1).expectedScore = 0.51;

  const result = Gate.runRegressionGate(
    baseline,
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'FAIL_REGRESSION'
  );
});

test('34 verified tablebase overrides conflicting mate and CP sentinel', () => {
  const records = [
    row('tb-precedence', 1, {
      cp: 15000,
      mate: 4,

      tablebase: {
        verified: true,
        outcome: -1
      },

      expectedScore: 0
    })
  ];

  const snapshot = Gate.buildBaselineSnapshot(
    records,
    NO_DEPS
  );

  assert.equal(
    snapshot.records[0].exactSource,
    'tablebase'
  );

  assert.equal(
    snapshot.records[0].exactExpected,
    0
  );

  assert.equal(
    snapshot.metrics.exactProtection.failed,
    0
  );
});

test('35 removing exact metadata from paired position is detected', () => {
  const baseline = corpus();

  baseline.push(
    row('lost-exact', 1, {
      mate: 3,
      expectedScore: 1
    })
  );

  const candidate = clone(baseline);

  candidate.at(-1).mate = null;
  candidate.at(-1).cp = 800;

  const result = Gate.runRegressionGate(
    baseline,
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'FAIL_REGRESSION'
  );

  assert.equal(
    result.exactProtection.lostBaselineExactCount,
    1
  );
});

test('36 exact report failure hard-fails even when Brier improves', () => {
  const candidate = simpleReport({
    brier: 0.01,

    exactProtection: {
      checked: 5,
      preserved: 4,
      failed: 1,
      passed: false
    }
  });

  const result = Gate.compareCalibrationBaselines(
    simpleReport(),
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'FAIL_REGRESSION'
  );

  assert.ok(
    result.blockers.includes(
      'EXACT_PROTECTION_REGRESSION'
    )
  );
});

test('37 exact failures override insufficient sample size', () => {
  const baseline = [
    row('exact-small', 1, {
      mate: -2,
      expectedScore: 0
    })
  ];

  const candidate = [{
    ...baseline[0],
    expectedScore: 0.5
  }];

  const result = Gate.runRegressionGate(
    baseline,
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'FAIL_REGRESSION'
  );
});

/*
 * =====================================================
 * 38–46: STRATIFIED AND SIMPSON-PARADOX PROTECTION
 * =====================================================
 */

test('38 all three phases and both players are independently reported', () => {
  const records = corpus();

  const result =
    Gate.evaluatePhaseStratifiedRegression(
      records,
      records,
      NO_DEPS
    );

  assert.equal(result.phase.length, 3);
  assert.equal(result.player.length, 2);
  assert.equal(result.phasePlayer.length, 6);
  assert.equal(result.strataCount, 11);

  assert.equal(result.verdict, 'PASS');
});

test('39 local endgame regression cannot hide behind aggregate improvement', () => {
  const baseline = corpus().map(record => ({
    ...record,
    expectedScore: record.phase === 'endgame'
      ? 0.5
      : 0.2
  }));

  const candidate = baseline.map(record => ({
    ...record,
    expectedScore: record.phase === 'endgame'
      ? 0.7
      : 0.5
  }));

  const result =
    Gate.evaluatePhaseStratifiedRegression(
      baseline,
      candidate,
      NO_DEPS
    );

  assert.ok(
    result.aggregate.deltaBrier < 0
  );

  const endgame = result.phase.find(
    stratum => stratum.key === 'endgame'
  );

  assert.ok(endgame.deltaBrier > 0);

  assert.equal(
    endgame.verdict,
    'FAIL_REGRESSION'
  );

  assert.equal(
    result.hiddenRegression,
    true
  );

  assert.equal(
    result.verdict,
    'FAIL_REGRESSION'
  );
});

test('40 classical Simpson paradox is detected across changing phase mixtures', () => {
  function makePopulation(
    prefix,
    openingCount,
    endgameCount,
    openingPrediction,
    endgamePrediction
  ) {
    const records = [];

    for (let i = 0; i < openingCount; i++) {
      records.push(
        row(`${prefix}-${i % 5}`, i, {
          phase: 'opening',
          expectedScore: openingPrediction
        })
      );
    }

    for (let i = 0; i < endgameCount; i++) {
      records.push(
        row(`${prefix}-${i % 5}`, i + 10000, {
          phase: 'endgame',
          expectedScore: endgamePrediction
        })
      );
    }

    return records;
  }

  const baseline = makePopulation(
    'baseline',
    100,
    900,
    0.55,
    0.90
  );

  const candidate = makePopulation(
    'candidate',
    900,
    100,
    0.60,
    0.95
  );

  const result =
    Gate.evaluatePhaseStratifiedRegression(
      baseline,
      candidate,
      NO_DEPS
    );

  assert.ok(
    result.aggregate.deltaBrier < 0
  );

  assert.ok(
    result.phase.every(
      stratum => stratum.deltaBrier > 0
    )
  );

  assert.equal(
    result.simpsonParadoxRisk,
    true
  );

  assert.equal(
    result.verdict,
    'FAIL_REGRESSION'
  );
});

test('41 player regression is detected despite improvement for other player', () => {
  const baseline = corpus().map(record => ({
    ...record,

    expectedScore: record.player === 'Player A'
      ? 0.5
      : 0.1
  }));

  const candidate = baseline.map(record => ({
    ...record,

    expectedScore: record.player === 'Player A'
      ? 0.75
      : 0.5
  }));

  const result =
    Gate.evaluatePhaseStratifiedRegression(
      baseline,
      candidate,
      NO_DEPS
    );

  const playerA = result.player.find(
    stratum =>
      JSON.parse(stratum.key)[0] === 'Player A'
  );

  assert.ok(
    result.aggregate.deltaBrier < 0
  );

  assert.equal(
    playerA.verdict,
    'FAIL_REGRESSION'
  );
});

test('42 phase-player intersection detects narrower local regression', () => {
  const baseline = corpus({
    expectedScore: 0.4
  });

  const candidate = baseline.map(record => ({
    ...record,

    expectedScore:
      record.phase === 'endgame' &&
      record.player === 'Player A'
        ? 0.75
        : 0.5
  }));

  const result =
    Gate.evaluatePhaseStratifiedRegression(
      baseline,
      candidate,
      NO_DEPS
    );

  const stratum = result.phasePlayer.find(
    entry => {
      const [phase, player] = JSON.parse(entry.key);

      return phase === 'endgame' &&
        player === 'Player A';
    }
  );

  assert.ok(stratum);
  assert.equal(stratum.sufficient, true);

  assert.equal(
    stratum.verdict,
    'FAIL_REGRESSION'
  );
});

test('43 sparse stratum cannot establish a clean PASS', () => {
  const baseline = [
    row('sparse-g1', 1),
    row('sparse-g2', 1)
  ];

  const candidate = baseline.map(record => ({
    ...record,
    expectedScore: 0.55
  }));

  const result =
    Gate.evaluatePhaseStratifiedRegression(
      baseline,
      candidate,
      NO_DEPS
    );

  assert.equal(result.verdict, 'WARN');

  assert.equal(
    result.phase[0].sufficient,
    false
  );
});

test('44 disappearing phase remains explicitly represented', () => {
  const baseline = corpus();

  const candidate = baseline.filter(
    record => record.phase !== 'endgame'
  );

  const result =
    Gate.evaluatePhaseStratifiedRegression(
      baseline,
      candidate,
      NO_DEPS
    );

  const endgame = result.phase.find(
    stratum => stratum.key === 'endgame'
  );

  assert.ok(endgame);

  assert.equal(
    endgame.candidate.positions,
    0
  );

  assert.equal(
    endgame.deltaBrier,
    null
  );

  assert.equal(
    endgame.verdict,
    'WARN'
  );
});

test('45 paired target mismatch prevents valid replay comparison', () => {
  const baseline = corpus();

  const candidate = baseline.map(record => ({
    ...record,
    target: 1
  }));

  /*
   * Keep each game's White outcome internally consistent.
   */
  for (const record of candidate) {
    record.target =
      record.sideToMove === 'w' ? 1 : 0;
  }

  const result = Gate.runRegressionGate(
    baseline,
    candidate,
    NO_DEPS
  );

  assert.ok(
    result.blockers.includes(
      'PAIRED_OBSERVATION_MISMATCH'
    )
  );

  assert.equal(
    result.productionGoPassed,
    false
  );
});

test('46 paired FEN mismatch cannot be silently ignored', () => {
  const baseline = corpus();

  const candidate = clone(baseline);

  candidate[0].fen =
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 1 1';

  const result = Gate.runRegressionGate(
    baseline,
    candidate,
    NO_DEPS
  );

  assert.ok(
    result.blockers.includes(
      'PAIRED_OBSERVATION_MISMATCH'
    )
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );
});

/*
 * =====================================================
 * 47–57: SNAPSHOT, DETERMINISM AND IMMUTABILITY
 * =====================================================
 */

test('47 snapshot has required schema, version and signature', () => {
  const result = Gate.buildBaselineSnapshot(
    corpus(),
    NO_DEPS
  );

  assert.equal(
    result.schema,
    Gate.SNAPSHOT_SCHEMA
  );

  assert.equal(
    result.version,
    Gate.VERSION
  );

  assert.match(
    result.signature,
    /^[a-f0-9]{16}$/
  );

  assert.equal(
    result.signatureAlgorithm,
    'fnv1a64-utf16le'
  );
});

test('48 snapshot is deeply immutable', () => {
  const snapshot = Gate.buildBaselineSnapshot(
    corpus(),
    NO_DEPS
  );

  assertFrozenTree(snapshot);

  assert.throws(() => {
    snapshot.records[0].cp = 100;
  }, TypeError);

  assert.throws(() => {
    snapshot.records.push({});
  }, TypeError);
});

test('49 snapshot is detached from source records', () => {
  const records = corpus();

  const snapshot = Gate.buildBaselineSnapshot(
    records,
    NO_DEPS
  );

  records[0].cp = 300;

  records[0].provenance[0].source =
    'mutated-source';

  assert.equal(
    snapshot.records[0].cp,
    0
  );

  assert.equal(
    snapshot.records[0].provenance[0].source,
    SYNTHETIC_PROVENANCE.source
  );
});

test('50 identical inputs yield identical snapshots', () => {
  const records = corpus();

  const a = Gate.buildBaselineSnapshot(
    records,
    NO_DEPS
  );

  const b = Gate.buildBaselineSnapshot(
    clone(records),
    NO_DEPS
  );

  assert.deepEqual(a, b);
});

test('51 input order does not change snapshot signature', () => {
  const records = corpus();

  const a = Gate.buildBaselineSnapshot(
    records,
    NO_DEPS
  );

  const b = Gate.buildBaselineSnapshot(
    clone(records).reverse(),
    NO_DEPS
  );

  assert.equal(
    a.signature,
    b.signature
  );

  assert.deepEqual(a, b);
});

test('52 object key order does not change snapshot fingerprint', () => {
  const records = corpus();

  const reordered = records.map(record =>
    Object.fromEntries(
      Object.entries(record).reverse()
    )
  );

  const a = Gate.buildBaselineSnapshot(
    records,
    NO_DEPS
  );

  const b = Gate.buildBaselineSnapshot(
    reordered,
    NO_DEPS
  );

  assert.equal(a.signature, b.signature);
});

test('53 changed prediction changes snapshot fingerprint', () => {
  const records = corpus();

  const changed = clone(records);

  changed[0].expectedScore = 0.6;

  const a = Gate.buildBaselineSnapshot(
    records,
    NO_DEPS
  );

  const b = Gate.buildBaselineSnapshot(
    changed,
    NO_DEPS
  );

  assert.notEqual(a.signature, b.signature);
});

test('54 serialized baseline snapshot can be replayed', () => {
  const records = corpus();

  const snapshot = clone(
    Gate.buildBaselineSnapshot(
      records,
      NO_DEPS
    )
  );

  const result = Gate.runRegressionGate(
    snapshot,
    records,
    NO_DEPS
  );

  assert.equal(result.verdict, 'PASS');

  assert.equal(
    result.paired.fullCoverage,
    true
  );

  assert.equal(result.regression, 0);
});

test('55 modified snapshot payload fails signature verification', () => {
  const snapshot = clone(
    Gate.buildBaselineSnapshot(
      corpus(),
      NO_DEPS
    )
  );

  snapshot.records[0].expectedScore = 0.75;

  const result = Gate.runRegressionGate(
    snapshot,
    corpus(),
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );

  assert.match(
    result.error,
    /signature mismatch/
  );
});

test('56 incompatible snapshot version is rejected', () => {
  const snapshot = clone(
    Gate.buildBaselineSnapshot(
      corpus(),
      NO_DEPS
    )
  );

  snapshot.version = '99.0.0';

  const result = Gate.runRegressionGate(
    snapshot,
    corpus(),
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );

  assert.match(
    result.error,
    /snapshot version/
  );
});

test('57 repeated full regression evaluation is deterministic', () => {
  const baseline = corpus();

  const candidate = corpus({
    expectedScore: 0.55
  });

  const a = Gate.runRegressionGate(
    baseline,
    candidate,
    NO_DEPS
  );

  const b = Gate.runRegressionGate(
    clone(baseline).reverse(),
    clone(candidate).reverse(),
    NO_DEPS
  );

  assert.deepEqual(a, b);
});

/*
 * =====================================================
 * 58–72: INVALID INPUT, FINITE GUARDS, CONSERVATION
 * =====================================================
 */

test('58 empty baseline and candidate STOP', () => {
  const result = Gate.runRegressionGate(
    [],
    [],
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );

  assert.equal(
    result.productionGoPassed,
    false
  );

  assertFiniteTree(result);
});

test('59 insufficient baseline position count STOP', () => {
  const baseline = corpus().slice(0, 100);

  const result = Gate.runRegressionGate(
    baseline,
    corpus(),
    NO_DEPS
  );

  assert.ok(
    result.blockers.includes(
      'MIN_BASELINE_POSITIONS_NOT_MET'
    )
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );
});

test('60 insufficient candidate position count STOP', () => {
  const result = Gate.runRegressionGate(
    corpus(),
    corpus().slice(0, 100),
    NO_DEPS
  );

  assert.ok(
    result.blockers.includes(
      'MIN_CANDIDATE_POSITIONS_NOT_MET'
    )
  );
});

test('61 NaN CP is rejected', () => {
  const candidate = corpus();

  candidate[0].cp = NaN;

  const result = Gate.runRegressionGate(
    corpus(),
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );

  assertFiniteTree(result);
});

test('62 Infinity prediction is rejected', () => {
  const candidate = corpus();

  candidate[0].expectedScore = Infinity;

  const result = Gate.runRegressionGate(
    corpus(),
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );

  assertFiniteTree(result);
});

test('63 negative Infinity in nested DCC sensors is rejected', () => {
  const candidate = corpus();

  candidate[0].dccSensors.volatility =
    -Infinity;

  const result = Gate.runRegressionGate(
    corpus(),
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );
});

test('64 invalid probability outside [0,1] is rejected', () => {
  const candidate = corpus();

  candidate[0].expectedScore = 1.001;

  const result = Gate.runRegressionGate(
    corpus(),
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );
});

test('65 illegal game target is rejected', () => {
  const candidate = corpus();

  candidate[0].target = 0.7;

  const result = Gate.runRegressionGate(
    corpus(),
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );
});

test('66 duplicate positions cannot inflate minimum sample counts', () => {
  const candidate = corpus();

  candidate.push(
    clone(candidate[0])
  );

  const result = Gate.runRegressionGate(
    corpus(),
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );

  assert.match(
    result.error,
    /duplicate game position/
  );
});

test('67 many positions from one game do not establish multi-game evidence', () => {
  const records = Array.from(
    { length: 400 },
    (_, i) => row('only-one-game', i)
  );

  const result = Gate.runRegressionGate(
    records,
    records,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );

  assert.ok(
    result.blockers.includes(
      'INSUFFICIENT_INDEPENDENT_GAMES'
    )
  );
});

test('68 invalid or conflicting tablebase metadata is rejected', () => {
  const records = corpus();

  records[0].tbOutcome = 1;

  records[0].tablebase = {
    verified: true,
    outcome: -1
  };

  const result = Gate.runRegressionGate(
    corpus(),
    records,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );
});

test('69 unverified tablebase object is rejected', () => {
  const records = corpus();

  records[0].tablebase = {
    verified: false,
    outcome: 1
  };

  const result = Gate.runRegressionGate(
    corpus(),
    records,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );
});

test('70 conflicting scalar score and WDL distribution are rejected', () => {
  const records = corpus();

  records[0].wdl = {
    win: 1,
    draw: 0,
    loss: 0
  };

  const result = Gate.runRegressionGate(
    corpus(),
    records,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );
});

test('71 valid full WDL distribution maps to scalar expected score', () => {
  const records = [
    row('wdl-game', 1, {
      expectedScore: 0.7,

      wdl: {
        win: 0.6,
        draw: 0.2,
        loss: 0.2
      }
    })
  ];

  const snapshot = Gate.buildBaselineSnapshot(
    records,
    NO_DEPS
  );

  close(
    snapshot.records[0].expectedScore,
    0.7
  );
});

test('72 frozen source inputs remain unchanged', () => {
  const baseline = freezeDeep(corpus());

  const candidate = freezeDeep(
    corpus({
      expectedScore: 0.55
    })
  );

  const beforeBaseline = JSON.stringify(
    baseline
  );

  const beforeCandidate = JSON.stringify(
    candidate
  );

  Gate.runRegressionGate(
    baseline,
    candidate,
    NO_DEPS
  );

  assert.equal(
    JSON.stringify(baseline),
    beforeBaseline
  );

  assert.equal(
    JSON.stringify(candidate),
    beforeCandidate
  );
});

/*
 * =====================================================
 * 73–85: FINAL GATE, PRODUCTION SAFETY, REAL INTEGRATION
 * =====================================================
 */

test('73 identical adequate synthetic populations PASS only in LAB', () => {
  const records = corpus();

  const result = Gate.runRegressionGate(
    records,
    clone(records),
    NO_DEPS
  );

  assert.equal(result.verdict, 'PASS');

  assert.equal(result.deltaBrier, 0);
  assert.equal(result.deltaEce, 0);
  assert.equal(result.regression, 0);

  assert.equal(
    result.productionGoPassed,
    false
  );

  assert.equal(
    result.productionActivationAuthorized,
    false
  );

  assert.equal(result.scope, 'LAB_ONLY');
});

test('74 global Brier regression produces final FAIL_REGRESSION', () => {
  const baseline = corpus();

  const candidate = corpus({
    expectedScore: 0.8
  });

  const result = Gate.runRegressionGate(
    baseline,
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'FAIL_REGRESSION'
  );

  assert.ok(
    result.blockers.includes(
      'GLOBAL_CALIBRATION_REGRESSION'
    )
  );
});

test('75 small positive regression prevents production GO', () => {
  const result = Gate.runRegressionGate(
    corpus(),
    corpus({
      expectedScore: 0.51
    }),
    NO_DEPS
  );

  assert.equal(result.verdict, 'WARN');
  assert.ok(result.regression > 0);

  assert.equal(
    result.productionGoPassed,
    false
  );
});

test('76 severe population drift hard-fails despite identical quality', () => {
  const baseline = corpus();

  const candidate = baseline.map(record => ({
    ...record,
    cp: 500
  }));

  const result = Gate.runRegressionGate(
    baseline,
    candidate,
    NO_DEPS
  );

  assert.equal(result.deltaBrier, 0);

  assert.equal(
    result.verdict,
    'FAIL_REGRESSION'
  );

  assert.ok(
    result.blockers.includes(
      'SEVERE_POPULATION_DRIFT'
    )
  );
});

test('77 unrelated collections are unpaired and cannot establish GO', () => {
  const baseline = corpus();

  const candidate = baseline.map(record => ({
    ...record,
    gameId: 'other-' + record.gameId
  }));

  const result = Gate.runRegressionGate(
    baseline,
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.paired.mode,
    'unpaired'
  );

  assert.equal(
    result.pairedDelta,
    null
  );

  assert.equal(
    result.verdict,
    'WARN'
  );

  assert.equal(
    result.productionGoPassed,
    false
  );
});

test('78 implicit C0 fallback cannot hide missing candidate predictions', () => {
  const baseline = corpus();

  const candidate = baseline.map(record => {
    const copy = clone(record);

    delete copy.expectedScore;

    return copy;
  });

  const result = Gate.runRegressionGate(
    baseline,
    candidate,
    NO_DEPS
  );

  assert.equal(
    result.candidate.fallbackPredictions,
    360
  );

  assert.equal(
    result.verdict,
    'WARN'
  );

  assert.ok(
    result.warnings.includes(
      'FALLBACK_PREDICTIONS_PRESENT'
    )
  );
});

test('79 supplied production flags cannot bypass empirical evidence', () => {
  const records = corpus().map(record => ({
    ...record,
    verifiedReal: true,
    productionGoPassed: true
  }));

  const result = Gate.runRegressionGate(
    {
      records,
      productionGoPassed: true
    },
    {
      records,
      productionGoPassed: true
    },
    NO_DEPS
  );

  assert.equal(
    result.productionGoPassed,
    false
  );

  assert.ok(
    result.productionBlockers.includes(
      'EMPIRICAL_EVIDENCE_INCOMPLETE'
    )
  );
});

test('80 training-game leakage prevents regression PASS', () => {
  const records = corpus();

  const result = Gate.runRegressionGate(
    {
      records,
      trainGameIds: ['game-0']
    },
    records,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );

  assert.ok(
    result.blockers.includes(
      'TRAIN_TEST_GAME_LEAKAGE'
    )
  );
});

test('81 actual ChessEmpiricalArena dataset integrates with the gate', () => {
  const records = corpus();

  const dataset = Empirical.buildDataset(
    records,
    {
      useGlobals: false
    }
  );

  assert.equal(
    dataset.acceptedCount,
    records.length
  );

  assert.equal(
    dataset.invariantErrors,
    0
  );

  const result = Gate.runRegressionGate(
    dataset.records,
    dataset.records,
    REAL_DEPS
  );

  assert.equal(result.verdict, 'PASS');

  assert.equal(
    result.baseline.positions,
    dataset.totalPositions
  );

  assert.equal(
    result.productionGoPassed,
    false
  );
});

test('82 actual EmpiricalArena Brier and ECE equal gate metrics', () => {
  const records = corpus().map((record, index) => ({
    ...record,

    expectedScore:
      [0.2, 0.4, 0.6, 0.8][index % 4]
  }));

  const snapshot = Gate.buildBaselineSnapshot(
    records,
    REAL_DEPS
  );

  const predictions = records.map(
    record => record.expectedScore
  );

  const targets = records.map(
    record => record.target
  );

  const referenceBrier = Empirical.brierScore(
    predictions,
    targets
  );

  const referenceEce =
    Empirical.expectedCalibrationError(
      predictions,
      targets,
      Gate.DEFAULT_ECE_BINS
    ).ece;

  close(
    snapshot.metrics.brier,
    referenceBrier
  );

  close(
    snapshot.metrics.ece,
    referenceEce
  );
});

test('83 actual Calibration C0 model agrees with deterministic fallback', () => {
  const records = [
    row('calibration-g1', 1, { cp: -300 }),
    row('calibration-g2', 1, { cp: 0 }),
    row('calibration-g3', 1, { cp: 300 })
  ].map(record => {
    const result = clone(record);

    delete result.expectedScore;

    return result;
  });

  const model = Calibration.createBaselineModel();

  const snapshot = Gate.buildBaselineSnapshot(
    records,
    {
      ...REAL_DEPS,
      model
    }
  );

  const fallback = Gate.buildBaselineSnapshot(
    records,
    NO_DEPS
  );

  for (let i = 0; i < records.length; i++) {
    close(
      snapshot.records[i].expectedScore,
      fallback.records[i].expectedScore
    );

    assert.equal(
      snapshot.records[i].predictionSource,
      'explicit-model'
    );
  }
});

test('84 actual Calibration preserves exact mate and TB outcomes', () => {
  const model = Calibration.createBaselineModel();

  const fixtures = [
    {
      cp: 10000,
      expected: 1
    },
    {
      cp: -10000,
      expected: 0
    },
    {
      cp: 0,
      mate: 3,
      expected: 1
    },
    {
      cp: 0,
      mate: -3,
      expected: 0
    },
    {
      cp: 15000,
      mate: 3,
      tbOutcome: 0,
      expected: 0.5
    },
    {
      cp: -15000,
      mate: -3,
      tbOutcome: 1,
      expected: 1
    }
  ];

  const records = fixtures.map((fixture, index) => {
    const prediction = Calibration.calibrateScore({
      cp: fixture.cp,
      mate: fixture.mate ?? null,
      tbOutcome: fixture.tbOutcome ?? null,
      model
    });

    assert.equal(
      prediction.expectedScore,
      fixture.expected
    );

    return row(`exact-${index}`, 1, {
      cp: fixture.cp,
      mate: fixture.mate ?? null,
      tbOutcome: fixture.tbOutcome ?? null,
      expectedScore: prediction.expectedScore
    });
  });

  const snapshot = Gate.buildBaselineSnapshot(
    records,
    REAL_DEPS
  );

  assert.equal(
    snapshot.metrics.exactProtection.checked,
    fixtures.length
  );

  assert.equal(
    snapshot.metrics.exactProtection.failed,
    0
  );
});

test('85 real Shadow dependency does not modify its ledger', () => {
  const before = JSON.stringify(
    Shadow.exportLedger()
  );

  const records = corpus().map(record => {
    const result = clone(record);

    delete result.sharpness;

    return result;
  });

  Gate.runRegressionGate(
    records,
    records,
    REAL_DEPS
  );

  const after = JSON.stringify(
    Shadow.exportLedger()
  );

  assert.equal(after, before);
});

/*
 * =====================================================
 * 86–95: ACTUAL EMPIRICAL REPORT ADAPTER AND HARDENING
 * =====================================================
 */

function empiricalTrainingFixture() {
  const records = [];

  /*
   * Synthetic draw-heavy fixture.
   *
   * Complete game-level split remains independent.
   * CP exaggeration exercises the existing calibration models.
   * Each game has a consistent draw result.
   */
  for (let game = 0; game < 20; game++) {
    for (let ply = 0; ply < 40; ply++) {
      const blackToMove = ply % 2 === 1;

      const record = row(
        `empirical-fixture-${game}`,
        ply,
        {
          fen: blackToMove
            ? FEN_BLACK
            : FEN_WHITE,

          sideToMove: blackToMove
            ? 'b'
            : 'w',

          player: blackToMove
            ? 'Player B'
            : 'Player A',

          target: 0.5,

          cp: (
            (game + ply) % 2 === 0
              ? 1
              : -1
          ) * (
            100 + (ply % 5) * 40
          ),

          phase: ply < 12
            ? 'opening'
            : ply < 28
              ? 'middlegame'
              : 'endgame'
        }
      );

      delete record.expectedScore;

      records.push(record);
    }
  }

  return records;
}

test('86 actual EmpiricalArena calibration report can be compared', () => {
  const records = empiricalTrainingFixture();

  const report = Empirical.evaluateCalibration(
    records,
    {
      useGlobals: false,
      testRatio: 0.5,
      seed: 20261214,
      splitSeed: 20261214,
      eceBins: 10,
      bootstrapIterations: 128,
      fitBootstrapIterations: 0,

      deps: {
        ChessCdbWdlCalibration: Calibration
      }
    }
  );

  assert.equal(
    report.valid,
    true,
    JSON.stringify(report.errors)
  );

  const result = Gate.compareCalibrationBaselines(
    report,
    report,
    REAL_DEPS
  );

  assert.equal(result.deltaBrier, 0);
  assert.equal(result.deltaEce, 0);
  assert.equal(result.pairedDelta, 0);

  assert.equal(
    result.paired.fullCoverage,
    true
  );

  assert.equal(
    result.verdict,
    'PASS'
  );

  assert.equal(
    result.productionGoPassed,
    false
  );
});

test('87 actual held-out predictions join to actual empirical dataset records', () => {
  const records = empiricalTrainingFixture();

  const dataset = Empirical.buildDataset(
    records,
    {
      useGlobals: false
    }
  );

  const calibration = Empirical.evaluateCalibration(
    records,
    {
      useGlobals: false,
      testRatio: 0.5,
      seed: 20261214,
      splitSeed: 20261214,
      eceBins: 10,
      bootstrapIterations: 128,
      fitBootstrapIterations: 0,

      deps: {
        ChessCdbWdlCalibration: Calibration
      }
    }
  );

  assert.equal(
    calibration.valid,
    true
  );

  /*
   * This wrapper deliberately has no empirical GO receipt.
   * It exercises the real dataset/prediction adapter only.
   */
  const input = {
    version: Empirical.VERSION,
    dataset,
    calibration
  };

  const result = Gate.runRegressionGate(
    input,
    input,
    REAL_DEPS
  );

  assert.equal(
    result.baseline.positions,
    calibration.testPositions
  );

  assert.equal(
    result.baseline.fallbackPredictions,
    0
  );

  assert.equal(
    result.paired.fullCoverage,
    true
  );

  close(
    result.baseline.brier,
    calibration.metrics[
      calibration.primaryModelId
    ].brier
  );

  assert.equal(
    result.productionGoPassed,
    false
  );
});

test('88 explicit null dependency selection retains fallback behavior', () => {
  const records = corpus();

  const result = Gate.runRegressionGate(
    records,
    records,
    {
      useGlobals: true,

      deps: {
        ChessEmpiricalArena: null,
        ChessCdbWdlCalibration: null,
        ChessShadowArbitration: null
      }
    }
  );

  assert.equal(
    result.verdict,
    'PASS'
  );
});

test('89 actual dependencies and pure fallback agree on explicit predictions', () => {
  const baseline = corpus();

  const candidate = corpus({
    expectedScore: 0.52
  });

  const a = Gate.runRegressionGate(
    baseline,
    candidate,
    NO_DEPS
  );

  const b = Gate.runRegressionGate(
    baseline,
    candidate,
    REAL_DEPS
  );

  assert.deepEqual(a, b);
});

test('90 incompatible dependency metric cannot silently corrupt result', () => {
  const result = Gate.runRegressionGate(
    corpus(),
    corpus(),
    {
      useGlobals: false,

      deps: {
        ChessEmpiricalArena: {
          brierScore() {
            return 0.9;
          }
        }
      }
    }
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );

  assert.match(
    result.error,
    /Brier contract mismatch/
  );
});

test('91 nonfinite aggregate report metrics are rejected', () => {
  const result = Gate.compareCalibrationBaselines(
    simpleReport(),
    simpleReport({ brier: NaN }),
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );

  assertFiniteTree(result);
});

test('92 exact CP boundaries are classified consistently', () => {
  const records = [
    row('exact-negative', 1, {
      cp: -10000,
      expectedScore: 0
    }),

    row('soft-negative', 1, {
      cp: -9999,
      expectedScore: 0.01
    }),

    row('soft-positive', 1, {
      cp: 9999,
      expectedScore: 0.99
    }),

    row('exact-positive', 1, {
      cp: 10000,
      expectedScore: 1
    })
  ];

  const snapshot = Gate.buildBaselineSnapshot(
    records,
    NO_DEPS
  );

  assert.equal(
    snapshot.metrics.softPositions,
    2
  );

  assert.equal(
    snapshot.metrics.exactProtection.checked,
    2
  );

  assert.equal(
    snapshot.metrics.exactProtection.failed,
    0
  );
});

test('93 all-exact populations cannot establish soft calibration quality', () => {
  const records = corpus({
    mate: 3,
    expectedScore: 1
  });

  const result = Gate.runRegressionGate(
    records,
    records,
    NO_DEPS
  );

  assert.equal(
    result.verdict,
    'STOP_INSUFFICIENT'
  );

  assert.equal(
    result.baseline.brier,
    null
  );

  assert.equal(
    result.baseline.ece,
    null
  );

  assert.equal(
    result.baseline.exactProtection.failed,
    0
  );
});

test('94 complete output is deeply frozen and finite', () => {
  const result = Gate.runRegressionGate(
    corpus(),
    corpus({
      expectedScore: 0.6
    }),
    REAL_DEPS
  );

  assertFrozenTree(result);
  assertFiniteTree(result);
});

test('95 LAB boundary and all untouched subsystems are preserved', () => {
  const baseline = corpus();

  const candidate = baseline.map(record => ({
    ...record,

    EndEval: {
      score: 123,
      source: 'unchanged'
    },

    dccSensors: {
      ...record.dccSensors
    }
  }));

  const before = JSON.stringify(candidate);

  const result = Gate.runRegressionGate(
    baseline,
    candidate,
    REAL_DEPS
  );

  assert.equal(result.scope, 'LAB_ONLY');
  assert.equal(result.currentModified, false);
  assert.equal(result.lc0HeldUnchanged, true);
  assert.equal(result.rawCpModified, false);
  assert.equal(result.dccSensorsModified, false);
  assert.equal(result.endEvalModified, false);

  assert.equal(
    result.productionActivationAuthorized,
    false
  );

  assert.equal(
    JSON.stringify(candidate),
    before
  );
});

/*
 * =====================================================
 * 96–104: EMPIRICAL GO PREDICATE AND RECEIPT GUARDS
 *
 * These tests use explicitly constructed receipt fixtures.
 * They exercise the conditional GO mechanism without making
 * a claim that the fixtures are genuine external chess data.
 * =====================================================
 */

const RECEIPT_SHA = 'a'.repeat(64);

const RECEIPT_SOURCE =
  'test-only-empirical-receipt';

const RECEIPT_OPTIONS = {
  ...NO_DEPS,

  verifiedSources: [{
    source: RECEIPT_SOURCE,
    sha256: RECEIPT_SHA
  }]
};

function empiricalReceiptFixture() {
  const records = corpus().map(record => ({
    ...record,

    provenance: [{
      kind: 'real',
      source: RECEIPT_SOURCE,
      sha256: RECEIPT_SHA
    }]
  }));

  const snapshot = Gate.buildBaselineSnapshot(
    records,
    NO_DEPS
  );

  const testGameIds = [
    ...new Set(
      records.map(record => record.gameId)
    )
  ].sort();

  const trainGameIds = Array.from(
    { length: 13 },
    (_, i) => `training-game-${i}`
  );

  const metrics = snapshot.metrics;

  const report = {
    version: '1.0.0-empirical-r6',

    verdict: 'GO_EMPIRICAL',
    goPassed: true,
    productionGoPassed: true,

    totalGames:
      trainGameIds.length + testGameIds.length,

    realGames:
      trainGameIds.length + testGameIds.length,

    totalPositions: 1000,
    realPositions: 1000,

    overlapGames: 0,
    leakage: false,
    invariantErrors: 0,

    gates: {
      minimumGames: true,
      minimumPositions: true,
      verifiedRealProvenance: true,
      zeroGameLeakage: true,
      positionConservation: true,
      independentTestGames: true,
      calibrationAvailable: true,
      nonzeroBaselineBrier: true,
      positiveDeltaBrier: true,
      positiveCi95Low: true,
      exactProtection: true,
      zeroInvariantErrors: true
    },

    calibration: {
      version: '1.0.0-empirical-r6',

      backendVersion: 'fixture-calibration-v1',

      primaryModelId: 'C3',

      valid: true,
      overlapGames: 0,
      leakage: false,
      invariantErrors: 0,
      positionConservation: true,

      trainGameIds,
      testGameIds,

      testPositions: metrics.positions,
      testSoftPositions: metrics.softPositions,
      testExactPositions: 0,
      testSoftGames: metrics.softGames,

      exactProtection: {
        checked: 28,
        preserved: 28,
        failed: 0,
        passed: true
      },

      metrics: {
        C0: {
          brier: 0.10,
          ece: 0.20,
          deltaBrier: 0
        },

        C3: {
          brier: metrics.brier,
          ece: metrics.ece,
          eceBins: metrics.eceBins,
          deltaBrier: 0.10,
          ci95Low: 0.05,
          ci95High: 0.15
        }
      },

      predictions: records.map(record => ({
        gameId: record.gameId,
        ply: record.ply,
        fen: record.fen,
        target: record.target,

        scores: {
          C3: record.expectedScore
        }
      }))
    }
  };

  return {
    records,
    report,
    modelVersion: 'fixture-model-v1',
    collectionId: 'fixture-collection'
  };
}

test('96 complete receipt fixture exercises conditional zero-regression GO', () => {
  const input = empiricalReceiptFixture();

  const result = Gate.runRegressionGate(
    input,
    clone(input),
    RECEIPT_OPTIONS
  );

  assert.equal(
    result.verdict,
    'PASS'
  );

  assert.equal(
    result.regression,
    0
  );

  assert.equal(
    result.empiricalEvidence.baseline.passed,
    true,
    JSON.stringify(result.productionBlockers)
  );

  assert.equal(
    result.empiricalEvidence.candidate.passed,
    true
  );

  assert.equal(
    result.productionGoPassed,
    true
  );

  assert.equal(
    result.productionActivationAuthorized,
    false
  );

  assert.equal(
    result.scope,
    'LAB_ONLY'
  );
});

test('97 missing independently supplied source registry prevents GO', () => {
  const input = empiricalReceiptFixture();

  const result = Gate.runRegressionGate(
    input,
    clone(input),
    NO_DEPS
  );

  assert.equal(
    result.productionGoPassed,
    false
  );

  assert.ok(
    result.productionBlockers.includes(
      'BASELINE_VERIFIED_REAL_PROVENANCE_REQUIRED'
    )
  );
});

test('98 wrong source SHA-256 receipt prevents GO', () => {
  const input = empiricalReceiptFixture();

  const result = Gate.runRegressionGate(
    input,
    input,
    {
      ...NO_DEPS,

      verifiedSources: [{
        source: RECEIPT_SOURCE,
        sha256: 'b'.repeat(64)
      }]
    }
  );

  assert.equal(
    result.productionGoPassed,
    false
  );
});

test('99 incomplete empirical gate map cannot establish GO', () => {
  const input = empiricalReceiptFixture();

  delete input.report.gates.positiveCi95Low;

  const result = Gate.runRegressionGate(
    input,
    input,
    RECEIPT_OPTIONS
  );

  assert.equal(
    result.productionGoPassed,
    false
  );

  assert.ok(
    result.productionBlockers.includes(
      'BASELINE_EMPIRICAL_ARENA_GO_NOT_ESTABLISHED'
    )
  );
});

test('100 report with nonpositive paired confidence bound prevents GO', () => {
  const input = empiricalReceiptFixture();

  input.report.calibration.metrics.C3.ci95Low =
    -0.01;

  const result = Gate.runRegressionGate(
    input,
    input,
    RECEIPT_OPTIONS
  );

  assert.equal(
    result.productionGoPassed,
    false
  );

  assert.ok(
    result.productionBlockers.includes(
      'BASELINE_EMPIRICAL_METRIC_RECEIPT_MISMATCH'
    )
  );
});

test('101 report Brier receipt inconsistent with records prevents GO', () => {
  const input = empiricalReceiptFixture();

  input.report.calibration.metrics.C3.brier =
    0.01;

  const result = Gate.runRegressionGate(
    input,
    input,
    RECEIPT_OPTIONS
  );

  assert.equal(
    result.productionGoPassed,
    false
  );

  assert.ok(
    result.productionBlockers.includes(
      'BASELINE_EMPIRICAL_METRIC_RECEIPT_MISMATCH'
    )
  );
});

test('102 mismatched held-out position count prevents GO', () => {
  const input = empiricalReceiptFixture();

  input.report.calibration.testSoftPositions++;

  const result = Gate.runRegressionGate(
    input,
    input,
    RECEIPT_OPTIONS
  );

  assert.equal(
    result.productionGoPassed,
    false
  );

  assert.ok(
    result.productionBlockers.includes(
      'BASELINE_EMPIRICAL_HOLDOUT_COUNT_MISMATCH'
    )
  );
});

test('103 synthetic provenance cannot be promoted by empirical flags', () => {
  const input = empiricalReceiptFixture();

  for (const record of input.records) {
    record.provenance[0].kind = 'synthetic';
  }

  const result = Gate.runRegressionGate(
    input,
    input,
    RECEIPT_OPTIONS
  );

  assert.equal(
    result.productionGoPassed,
    false
  );
});

test('104 informational empirical GO never authorizes CURRENT or Lc0 changes', () => {
  const input = empiricalReceiptFixture();

  const result = Gate.runRegressionGate(
    input,
    input,
    RECEIPT_OPTIONS
  );

  assert.equal(
    result.productionGoPassed,
    true
  );

  assert.equal(
    result.productionActivationAuthorized,
    false
  );

  assert.equal(
    result.currentModified,
    false
  );

  assert.equal(
    result.lc0HeldUnchanged,
    true
  );

  assert.equal(
    result.scope,
    'LAB_ONLY'
  );
});