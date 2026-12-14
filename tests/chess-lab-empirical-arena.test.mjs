// FILE: tests/chess-lab-empirical-arena.test.mjs
/*
 * ChessDCC / BD x AI Lab / MDLxDCC
 * AI8 TEAMWORK R6 — Krog 5
 *
 * Deterministic acceptance suite.
 *
 * Run from repository root:
 *
 * node --test tests/chess-lab-empirical-arena.test.mjs
 *
 * No external packages, network calls or live engine execution.
 *
 * IMPORTANT:
 * The 13-game replay fixture below is synthetic.
 * It tests WCC-shaped replay, deduplication, perspective,
 * statistical accounting and production gate mechanics.
 *
 * MOCK_VERIFIED_SOURCE deliberately exercises the explicit
 * caller-verification boundary. It is not genuine WCC evidence.
 * Passing these tests does not establish empirical chess strength.
 *
 * Test execution status at delivery: NOT RUN.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);

const MODULE_PATH =
  '../public/chess-lab/js/8zc-empirical-arena.js';

const Arena = require(MODULE_PATH);

const SOURCE = readFileSync(
  new URL(MODULE_PATH, import.meta.url),
  'utf8'
);

const {
  VERSION,
  R4_THRESHOLDS,
  MODEL_IDS,
  POLICIES,
  PRIMARY_MODEL_ID,

  mulberry32,
  baselineExpectedScore,
  brierScore,
  expectedCalibrationError,
  pairedGameBootstrap,

  buildDataset,
  splitByGame,
  evaluateCalibration,
  evaluateShadowArbitration,
  runEmpiricalArena,
  summarizeWcc2026
} = Arena;

const SEED = 20261214;

const OPTIONS = Object.freeze({
  seed: SEED,
  bootstrapIterations: 400,
  useGlobals: false
});

const INITIAL_BOARD =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';

const MOCK_SHA256 = 'a'.repeat(64);

const MOCK_VERIFIED_SOURCE = Object.freeze({
  source: 'mock-verification-boundary.json',
  sha256: MOCK_SHA256
});

const MOCK_VERIFIED_OPTIONS = Object.freeze({
  ...OPTIONS,
  verifiedSources: [MOCK_VERIFIED_SOURCE]
});

const SYNTHETIC_PROVENANCE = Object.freeze({
  kind: 'synthetic',
  source: 'deterministic-unit-test-fixture'
});

function close(actual, expected, tolerance = 1e-10) {
  assert.ok(
    Number.isFinite(actual),
    'actual value must be finite'
  );

  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} != ${expected} (tol=${tolerance})`
  );
}

function jsonCopy(value) {
  return JSON.parse(JSON.stringify(value));
}

function deepFreeze(value) {
  if (
    value &&
    typeof value === 'object' &&
    !Object.isFrozen(value)
  ) {
    for (const key of Object.keys(value)) {
      deepFreeze(value[key]);
    }

    Object.freeze(value);
  }

  return value;
}

function resultToWhiteScore(result) {
  if (result === '1-0') return 1;
  if (result === '0-1') return 0;

  return 0.5;
}

function fixtureFen(ply) {
  const turn = ply % 2 === 0 ? 'w' : 'b';

  return [
    INITIAL_BOARD,
    turn,
    'KQkq',
    '-',
    '0',
    String(Math.floor(ply / 2) + 1)
  ].join(' ');
}

function makeRecord(overrides = {}) {
  return {
    gameId: 'game-001',
    ply: 0,
    fen: fixtureFen(0),
    cp: 120,
    result: '1-0',
    provenance: { ...SYNTHETIC_PROVENANCE },
    dccSensors: {
      stability: 0.8,
      volatility: 10,
      complexity: 0.4,
      tunnel: false
    },
    ...overrides
  };
}

function makeShadowRecord(overrides = {}) {
  return makeRecord({
    primaryCandidates: [
      { move: 'e2e4', cp: 100 },
      { move: 'd2d4', cp: 80 }
    ],
    secondaryCandidates: [
      { move: 'e2e4', cp: -80 },
      { move: 'd2d4', cp: 300 }
    ],
    legalMoves: ['e2e4', 'd2d4'],
    playedMove: 'e2e4',
    totalBudgetMs: 1000,
    position: {
      sfGapCp: 20,
      phase: 'opening'
    },
    dccSensors: {
      stability: 0.1,
      volatility: 40,
      complexity: 1,
      tunnel: true
    },
    ...overrides
  });
}

/*
 * Draw-heavy, deliberately overconfident CP fixture.
 *
 * Every game has independent synthetic rows and the same
 * underlying expected-score calibration defect.
 *
 * This guarantees a controlled positive-improvement case
 * without encoding held-out outcomes in a fitted predictor.
 */

function makeCalibrationFixture({
  games = 13,
  positionsPerGame = 26,
  mockVerified = false,
  cpMagnitude = 650,
  result = '1/2-1/2',
  shadow = false
} = {}) {
  const records = [];

  for (let game = 0; game < games; game++) {
    for (let ply = 0; ply < positionsPerGame; ply++) {
      const whiteToMove = ply % 2 === 0;

      const cp =
        ply % 4 < 2
          ? cpMagnitude + game
          : -cpMagnitude - game;

      const row = makeRecord({
        gameId:
          'WCC2026-G' +
          String(game + 1).padStart(2, '0'),
        event: 'WCC2026',
        ply,
        fen: fixtureFen(ply),
        cp,
        result,
        white: game % 2 === 0
          ? 'Fixture Player A'
          : 'Fixture Player B',
        black: game % 2 === 0
          ? 'Fixture Player B'
          : 'Fixture Player A',
        dccSensors: {
          stability: (game % 3) / 2,
          volatility: 5 + (ply % 4) * 10,
          complexity: (ply % 5) / 4,
          tunnel: ply % 5 === 0
        },
        provenance: mockVerified
          ? {
              kind: 'real',
              ...MOCK_VERIFIED_SOURCE
            }
          : { ...SYNTHETIC_PROVENANCE }
      });

      if (shadow) {
        const moves = whiteToMove
          ? ['e2e4', 'd2d4']
          : ['e7e5', 'd7d5'];

        row.legalMoves = moves.slice();
        row.playedMove = moves[0];

        row.primaryCandidates = [
          { move: moves[0], cp: 120 },
          { move: moves[1], cp: 100 }
        ];

        row.secondaryCandidates = [
          { move: moves[0], cp: 80 },
          { move: moves[1], cp: 160 }
        ];

        row.totalBudgetMs = 1000;
      }

      records.push(row);
    }
  }

  return records;
}

/*
 * 13-game match-shaped replay.
 *
 * The fixture score is intentionally synthetic:
 * A wins four games, B wins two, seven draws.
 * Final score A 7.5 : 5.5 B.
 *
 * It is NOT a claimed reconstruction of actual WCC games.
 */

function makeWccReplayFixture() {
  const outcomesForA = [
    1, 0.5, 0, 0.5, 1,
    0.5, 1, 0.5, 0, 0.5,
    1, 0.5, 0.5
  ];

  const rows = makeCalibrationFixture({
    games: 13,
    positionsPerGame: 26,
    shadow: true
  });

  for (const row of rows) {
    const index = Number(
      row.gameId.split('G').at(-1)
    ) - 1;

    const aIsWhite = index % 2 === 0;

    const whiteResult = aIsWhite
      ? outcomesForA[index]
      : 1 - outcomesForA[index];

    row.result =
      whiteResult === 1
        ? '1-0'
        : whiteResult === 0
          ? '0-1'
          : '1/2-1/2';
  }

  return rows;
}

function mockArbitration(transform = x => x) {
  return {
    VERSION: 'test-mock-arbitration',

    classifyPosition() {
      return {
        type: 'contested',
        risk: 0.5
      };
    },

    arbitrate(input) {
      const budget = input.totalBudgetMs;

      const secondaryMs = input.policy === 'A0'
        ? 0
        : Math.floor(budget / 2);

      const result = {
        selectedMove: input.primary[0].move,
        policy: input.policy,
        reason: 'mock_primary_retained',
        budgetAllocation: {
          primaryMs: budget - secondaryMs,
          secondaryMs,
          overheadMs: 0,
          totalBudgetMs: budget
        },
        usedMs: budget,
        calibratedScores: [
          {
            move: input.primary[0].move,
            score: 0.6,
            eligible: true
          }
        ],
        agreement: true
      };

      return transform(result, input);
    }
  };
}

function mockCalibration(hooks = {}) {
  function fitted(id, rows, options) {
    hooks.onFit?.(id, rows, options);

    return { id };
  }

  return {
    VERSION: 'test-mock-calibration',

    createBaselineModel() {
      return { id: 'C0' };
    },

    fitTemperature(rows, options) {
      return fitted('C1', rows, options);
    },

    fitMonotoneBins(rows, options) {
      return fitted('C2', rows, options);
    },

    fitDccConditioned(rows, options) {
      return fitted('C3', rows, options);
    },

    calibrateScore(input) {
      hooks.onPredict?.(input);

      let expectedScore;

      if (input.tbOutcome != null) {
        expectedScore = (input.tbOutcome + 1) / 2;
      } else if (input.mate) {
        expectedScore = input.mate > 0 ? 1 : 0;
      } else if (Math.abs(input.cp) >= 10000) {
        expectedScore = input.cp > 0 ? 1 : 0;
      } else if (input.model.id === 'C0') {
        expectedScore = baselineExpectedScore(input.cp);
      } else {
        expectedScore = 0.5;
      }

      const output = {
        expectedScore,
        rawCpPreserved: input.cp
      };

      return hooks.transform
        ? hooks.transform(output, input)
        : output;
    }
  };
}

/*
 * ==================================================
 * UMD, VERSION AND DETERMINISM
 * ==================================================
 */

test('01: CommonJS API exports exact version', () => {
  assert.equal(VERSION, '1.0.0-empirical-r6');
  assert.equal(Object.isFrozen(Arena), true);
});

test('02: explicit API surface is complete', () => {
  for (const name of [
    'buildDataset',
    'splitByGame',
    'evaluateCalibration',
    'evaluateShadowArbitration',
    'runEmpiricalArena',
    'summarizeWcc2026'
  ]) {
    assert.equal(typeof Arena[name], 'function');
  }

  assert.deepEqual(
    MODEL_IDS,
    ['C0', 'C1', 'C2', 'C3']
  );

  assert.deepEqual(
    POLICIES,
    ['A0', 'A2', 'A3']
  );

  assert.equal(PRIMARY_MODEL_ID, 'C3');
});

test('03: browser UMD works without CommonJS or dependencies', () => {
  const context = {};

  runInNewContext(SOURCE, context);

  assert.equal(
    context.ChessEmpiricalArena.VERSION,
    VERSION
  );

  const report =
    context.ChessEmpiricalArena.runEmpiricalArena([]);

  assert.equal(report.verdict, 'STOP');
  assert.equal(report.productionGoPassed, false);
});

test('04: R4 thresholds are immutable and correctly locked', () => {
  assert.equal(Object.isFrozen(R4_THRESHOLDS), true);
  assert.equal(R4_THRESHOLDS.minGames, 13);
  assert.equal(R4_THRESHOLDS.minPositions, 300);
  assert.equal(R4_THRESHOLDS.maxGameLeakage, 0);
  assert.equal(R4_THRESHOLDS.maxInvariantErrors, 0);
  assert.equal(R4_THRESHOLDS.minDeltaBrier, 0);
  assert.equal(R4_THRESHOLDS.minCi95Low, 0);
  assert.equal(R4_THRESHOLDS.confidenceLevel, 0.95);
});

test('05: Mulberry32 is deterministic and bounded', () => {
  const a = mulberry32(SEED);
  const b = mulberry32(SEED);

  const first = Array.from({ length: 256 }, () => a());
  const second = Array.from({ length: 256 }, () => b());

  assert.deepEqual(first, second);

  assert.ok(first.every(x => x >= 0 && x < 1));

  assert.ok(new Set(first).size > 250);
});

test('06: different PRNG seeds produce different sequences', () => {
  const a = mulberry32(1);
  const b = mulberry32(2);

  assert.notDeepEqual(
    Array.from({ length: 16 }, () => a()),
    Array.from({ length: 16 }, () => b())
  );

  assert.throws(() => mulberry32(-1), RangeError);
  assert.throws(() => mulberry32(Infinity), RangeError);
});

/*
 * ==================================================
 * DATASET AND PROVENANCE
 * ==================================================
 */

test('07: empty dataset has finite accounting and no real evidence', () => {
  const dataset = buildDataset([], OPTIONS);

  assert.equal(dataset.totalGames, 0);
  assert.equal(dataset.totalPositions, 0);
  assert.equal(dataset.realGames, 0);
  assert.equal(dataset.realPositions, 0);
  assert.equal(dataset.invariantErrors, 0);
  assert.equal(dataset.provenance.allVerifiedReal, false);
});

test('08: duplicate record is counted once', () => {
  const row = makeRecord();

  const dataset = buildDataset(
    [row, jsonCopy(row), jsonCopy(row)],
    OPTIONS
  );

  assert.equal(dataset.inputCount, 3);
  assert.equal(dataset.acceptedCount, 1);
  assert.equal(dataset.duplicateCount, 2);
  assert.equal(dataset.invariantErrors, 0);
});

test('09: duplicate provenance sources are merged', () => {
  const first = makeRecord();

  const second = makeRecord({
    provenance: {
      kind: 'synthetic',
      source: 'second-fixture-export'
    }
  });

  const dataset = buildDataset(
    [first, second],
    OPTIONS
  );

  assert.equal(dataset.acceptedCount, 1);
  assert.equal(dataset.duplicateCount, 1);
  assert.equal(dataset.records[0].provenance.length, 2);
  assert.equal(dataset.provenance.sources.length, 2);
});

test('10: conflicting duplicate is quarantined', () => {
  const first = makeRecord({ cp: 100 });
  const second = makeRecord({ cp: 200 });

  const dataset = buildDataset(
    [first, second],
    OPTIONS
  );

  assert.equal(dataset.acceptedCount, 0);
  assert.equal(dataset.duplicateCount, 1);
  assert.equal(dataset.quarantinedCount, 1);

  assert.ok(dataset.errors.some(error =>
    error.code === 'CONFLICTING_DUPLICATE'
  ));
});

test('11: conflicting FEN at identical game/ply is quarantined', () => {
  const first = makeRecord();

  const second = makeRecord({
    fen: first.fen.replace(
      'KQkq - 0 1',
      'KQkq - 1 1'
    )
  });

  const dataset = buildDataset(
    [first, second],
    OPTIONS
  );

  assert.equal(dataset.acceptedCount, 0);
  assert.equal(dataset.quarantinedCount, 2);

  assert.ok(dataset.errors.some(error =>
    error.code === 'CONFLICTING_FEN_AT_GAME_PLY'
  ));
});

test('12: numeric and string game IDs canonicalize identically', () => {
  const rows = [
    makeRecord({ gameId: 42 }),
    makeRecord({ gameId: '42' })
  ];

  const dataset = buildDataset(rows, OPTIONS);

  assert.equal(dataset.totalGames, 1);
  assert.equal(dataset.acceptedCount, 1);
  assert.equal(dataset.duplicateCount, 1);
  assert.equal(dataset.records[0].gameId, '42');
});

test('13: identical FENs in different games remain independent', () => {
  const dataset = buildDataset([
    makeRecord({ gameId: 'game-a' }),
    makeRecord({ gameId: 'game-b' })
  ], OPTIONS);

  assert.equal(dataset.totalGames, 2);
  assert.equal(dataset.totalPositions, 2);
  assert.equal(dataset.duplicateCount, 0);
});

test('14: White win is converted correctly to STM targets', () => {
  const dataset = buildDataset([
    makeRecord({
      ply: 0,
      fen: fixtureFen(0),
      result: '1-0'
    }),
    makeRecord({
      ply: 1,
      fen: fixtureFen(1),
      result: '1-0'
    })
  ], OPTIONS);

  assert.equal(dataset.records[0].target, 1);
  assert.equal(dataset.records[1].target, 0);
});

test('15: Black win is converted correctly to STM targets', () => {
  const dataset = buildDataset([
    makeRecord({
      ply: 0,
      fen: fixtureFen(0),
      result: '0-1'
    }),
    makeRecord({
      ply: 1,
      fen: fixtureFen(1),
      result: '0-1'
    })
  ], OPTIONS);

  assert.equal(dataset.records[0].target, 0);
  assert.equal(dataset.records[1].target, 1);
});

test('16: draw target remains 0.5 on both sides', () => {
  const dataset = buildDataset([
    makeRecord({
      ply: 0,
      fen: fixtureFen(0),
      result: '1/2-1/2'
    }),
    makeRecord({
      ply: 1,
      fen: fixtureFen(1),
      result: '1/2-1/2'
    })
  ], OPTIONS);

  assert.ok(
    dataset.records.every(row => row.target === 0.5)
  );
});

test('17: contradictory target/result perspective is rejected', () => {
  const dataset = buildDataset([
    makeRecord({
      fen: fixtureFen(1),
      result: '1-0',
      target: 1
    })
  ], OPTIONS);

  assert.equal(dataset.acceptedCount, 0);
  assert.equal(dataset.invariantErrors, 1);
});

test('18: inconsistent game outcomes quarantine the complete game', () => {
  const dataset = buildDataset([
    makeRecord({
      ply: 0,
      fen: fixtureFen(0),
      result: '1-0'
    }),
    makeRecord({
      ply: 1,
      fen: fixtureFen(1),
      result: '0-1'
    })
  ], OPTIONS);

  assert.equal(dataset.acceptedCount, 0);

  assert.ok(dataset.errors.some(error =>
    error.code === 'INCONSISTENT_GAME_RESULT'
  ));
});

test('19: unknown provenance cannot count as verified real', () => {
  const row = makeRecord();

  delete row.provenance;

  const dataset = buildDataset([row], OPTIONS);

  assert.equal(dataset.acceptedCount, 1);
  assert.equal(dataset.realPositions, 0);
  assert.equal(dataset.provenance.allVerifiedReal, false);

  assert.equal(
    dataset.records[0].provenance[0].kind,
    'unknown'
  );
});

test('20: declared real provenance alone is insufficient', () => {
  const row = makeRecord({
    provenance: {
      kind: 'real',
      ...MOCK_VERIFIED_SOURCE
    },
    verifiedReal: true,
    productionGoPassed: true
  });

  const dataset = buildDataset([row], OPTIONS);

  assert.equal(dataset.realPositions, 0);

  assert.equal(
    dataset.records[0].productionGoPassed,
    undefined
  );
});

test('21: matching caller-verified source unlocks trust boundary', () => {
  const row = makeRecord({
    provenance: {
      kind: 'real',
      ...MOCK_VERIFIED_SOURCE
    }
  });

  const dataset = buildDataset(
    [row],
    MOCK_VERIFIED_OPTIONS
  );

  assert.equal(dataset.realPositions, 1);
  assert.equal(dataset.realGames, 1);
  assert.equal(dataset.provenance.allVerifiedReal, true);
});

test('22: source hash mismatch does not unlock verification', () => {
  const row = makeRecord({
    provenance: {
      kind: 'real',
      source: MOCK_VERIFIED_SOURCE.source,
      sha256: 'b'.repeat(64)
    }
  });

  const dataset = buildDataset(
    [row],
    MOCK_VERIFIED_OPTIONS
  );

  assert.equal(dataset.realPositions, 0);
  assert.equal(dataset.provenance.allVerifiedReal, false);
});

test('23: synthetic provenance remains synthetic despite matching hash', () => {
  const row = makeRecord({
    provenance: {
      kind: 'synthetic',
      ...MOCK_VERIFIED_SOURCE
    }
  });

  const dataset = buildDataset(
    [row],
    MOCK_VERIFIED_OPTIONS
  );

  assert.equal(dataset.realPositions, 0);
  assert.equal(dataset.syntheticPositions, 1);
});

test('24: mixed duplicate provenance cannot elevate synthetic evidence', () => {
  const first = makeRecord({
    provenance: {
      kind: 'real',
      ...MOCK_VERIFIED_SOURCE
    }
  });

  const second = makeRecord();

  const dataset = buildDataset(
    [first, second],
    MOCK_VERIFIED_OPTIONS
  );

  assert.equal(dataset.totalPositions, 1);
  assert.equal(dataset.realPositions, 0);
  assert.equal(dataset.syntheticPositions, 1);
});

test('25: NaN and Infinity CP values are rejected', () => {
  const dataset = buildDataset([
    makeRecord({ cp: NaN }),
    makeRecord({ cp: Infinity }),
    makeRecord({ cp: -Infinity })
  ], OPTIONS);

  assert.equal(dataset.acceptedCount, 0);
  assert.equal(dataset.rejectedCount, 3);
  assert.equal(dataset.invariantErrors, 3);
});

test('26: nested nonfinite numbers are not silently coerced', () => {
  const dataset = buildDataset([
    makeRecord({
      dccSensors: { stability: NaN }
    }),
    makeRecord({
      endEval: { value: Infinity }
    })
  ], OPTIONS);

  assert.equal(dataset.acceptedCount, 0);
  assert.equal(dataset.invariantErrors, 2);
});

test('27: malformed FEN, invalid ply and invalid game ID are rejected', () => {
  const dataset = buildDataset([
    makeRecord({ fen: 'not-a-fen' }),
    makeRecord({ ply: -1 }),
    makeRecord({ gameId: '' })
  ], OPTIONS);

  assert.equal(dataset.rejectedCount, 3);
  assert.equal(dataset.acceptedCount, 0);
});

test('28: cyclic input is safely rejected', () => {
  const row = makeRecord();

  row.circular = row;

  const dataset = buildDataset([row], OPTIONS);

  assert.equal(dataset.rejectedCount, 1);
  assert.equal(dataset.invariantErrors, 1);
});

test('29: raw CP, DCC sensors and EndEval remain unchanged', () => {
  const records = [
    makeRecord({
      endEval: {
        score: 92.4,
        raw: [120, -40, 35]
      }
    })
  ];

  const before = jsonCopy(records);

  deepFreeze(records);

  const dataset = buildDataset(records, OPTIONS);

  assert.deepEqual(records, before);

  dataset.records[0].dccSensors.stability = 0;

  assert.deepEqual(records, before);
});

/*
 * ==================================================
 * GAME-LEVEL SPLIT
 * ==================================================
 */

test('30: 13-game split has zero game-level leakage', () => {
  const records = makeCalibrationFixture();

  const split = splitByGame(records, OPTIONS);

  assert.equal(split.valid, true);
  assert.equal(split.overlapGames, 0);
  assert.equal(split.leakage, false);

  assert.equal(
    split.trainGamesCount + split.testGamesCount,
    13
  );

  assert.equal(
    split.train.length + split.test.length,
    records.length
  );

  const trainGames = new Set(
    split.train.map(row => row.gameId)
  );

  for (const row of split.test) {
    assert.equal(trainGames.has(row.gameId), false);
  }
});

test('31: complete games are indivisible', () => {
  const records = makeCalibrationFixture();

  const split = splitByGame(records, OPTIONS);

  for (const id of split.trainGameIds) {
    assert.equal(
      split.train.filter(row => row.gameId === id).length,
      26
    );
  }

  for (const id of split.testGameIds) {
    assert.equal(
      split.test.filter(row => row.gameId === id).length,
      26
    );
  }
});

test('32: split is invariant to input ordering', () => {
  const records = makeCalibrationFixture();

  const a = splitByGame(records, OPTIONS);

  const b = splitByGame(
    records.slice().reverse(),
    OPTIONS
  );

  assert.deepEqual(a, b);
});

test('33: one-game input cannot manufacture a valid holdout', () => {
  const records = makeCalibrationFixture({
    games: 1
  });

  const split = splitByGame(records, OPTIONS);

  assert.equal(split.valid, false);
  assert.equal(split.test.length, 0);
  assert.equal(split.overlapGames, 0);
});

test('34: empty split is invalid without throwing', () => {
  const split = splitByGame([], OPTIONS);

  assert.equal(split.valid, false);
  assert.equal(split.train.length, 0);
  assert.equal(split.test.length, 0);
  assert.equal(split.overlapGames, 0);
});

test('35: invalid split configuration fails explicitly', () => {
  assert.throws(
    () => splitByGame([], {
      ...OPTIONS,
      testRatio: 0
    }),
    RangeError
  );

  assert.throws(
    () => splitByGame([], {
      ...OPTIONS,
      testRatio: 1
    }),
    RangeError
  );

  assert.throws(
    () => splitByGame([], {
      ...OPTIONS,
      testRatio: NaN
    }),
    RangeError
  );
});

/*
 * ==================================================
 * BRIER AND EXPECTED CALIBRATION ERROR
 * ==================================================
 */

test('36: C0 logistic has correct midpoint and symmetry', () => {
  close(baselineExpectedScore(0), 0.5);

  for (const cp of [1, 20, 100, 400, 900]) {
    close(
      baselineExpectedScore(cp) +
      baselineExpectedScore(-cp),
      1
    );
  }

  close(
    baselineExpectedScore(400),
    10 / 11
  );
});

test('37: C0 preserves exact CP sentinels', () => {
  assert.equal(baselineExpectedScore(10000), 1);
  assert.equal(baselineExpectedScore(-10000), 0);
  assert.equal(baselineExpectedScore(20000), 1);
  assert.equal(baselineExpectedScore(-20000), 0);

  assert.throws(
    () => baselineExpectedScore(Infinity),
    TypeError
  );
});

test('38: scalar Brier score matches hand calculation', () => {
  close(
    brierScore(
      [0.8, 0.2, 0.5],
      [1, 0, 0.5]
    ),
    0.08 / 3
  );

  assert.equal(
    brierScore([1, 0, 0.5], [1, 0, 0.5]),
    0
  );

  assert.equal(brierScore([], []), null);
});

test('39: Brier rejects mismatched and invalid input arrays', () => {
  assert.throws(
    () => brierScore([0.5], []),
    TypeError
  );

  assert.throws(
    () => brierScore([NaN], [1]),
    TypeError
  );

  assert.throws(
    () => brierScore([1.1], [1]),
    TypeError
  );

  assert.throws(
    () => brierScore([0.5], [0.25]),
    TypeError
  );
});

test('40: ECE matches hand calculation', () => {
  const result = expectedCalibrationError(
    [0.1, 0.2, 0.8, 0.9],
    [0, 0, 1, 1],
    10
  );

  close(result.ece, 0.15);

  assert.equal(
    result.bins.reduce((sum, bin) => sum + bin.count, 0),
    4
  );
});

test('41: ECE includes predictions exactly equal to one', () => {
  const result = expectedCalibrationError(
    [0, 0.5, 1],
    [0, 0.5, 1],
    10
  );

  assert.equal(result.ece, 0);
  assert.equal(result.bins[0].count, 1);
  assert.equal(result.bins[5].count, 1);
  assert.equal(result.bins[9].count, 1);
});

test('42: empty ECE bins use null, never NaN', () => {
  const result = expectedCalibrationError([], [], 10);

  assert.equal(result.ece, null);

  for (const bin of result.bins) {
    assert.equal(bin.count, 0);
    assert.equal(bin.meanPrediction, null);
    assert.equal(bin.meanTarget, null);
    assert.equal(bin.absoluteGap, null);
  }
});

/*
 * ==================================================
 * PAIRED GAME-CLUSTER BOOTSTRAP
 * ==================================================
 */

test('43: constant paired improvement produces exact positive CI', () => {
  const rows = [
    { gameId: 'a', target: 0.5 },
    { gameId: 'b', target: 0.5 },
    { gameId: 'c', target: 0.5 }
  ];

  const ci = pairedGameBootstrap(
    rows,
    [1, 1, 1],
    [0.5, 0.5, 0.5],
    OPTIONS
  );

  assert.equal(ci.valid, true);
  assert.equal(ci.gameCount, 3);

  close(ci.mean, 0.25);
  close(ci.low, 0.25);
  close(ci.high, 0.25);
});

test('44: bootstrap is deterministic with a fixed seed', () => {
  const rows = [
    { gameId: 'a', target: 1 },
    { gameId: 'a', target: 0 },
    { gameId: 'b', target: 0.5 },
    { gameId: 'c', target: 1 }
  ];

  const baseline = [0.7, 0.4, 0.9, 0.1];
  const candidate = [0.8, 0.2, 0.6, 0.9];

  const a = pairedGameBootstrap(
    rows, baseline, candidate, OPTIONS
  );

  const b = pairedGameBootstrap(
    rows, baseline, candidate, OPTIONS
  );

  assert.deepEqual(a, b);

  close(
    a.mean,
    brierScore(
      baseline,
      rows.map(row => row.target)
    ) -
    brierScore(
      candidate,
      rows.map(row => row.target)
    )
  );
});

test('45: one game cannot produce a valid game-cluster CI', () => {
  const rows = Array.from(
    { length: 100 },
    () => ({
      gameId: 'same-game',
      target: 0.5
    })
  );

  const ci = pairedGameBootstrap(
    rows,
    Array(100).fill(1),
    Array(100).fill(0.5),
    OPTIONS
  );

  assert.equal(ci.valid, false);
  assert.equal(ci.gameCount, 1);
  assert.equal(ci.low, null);
  assert.equal(ci.high, null);
});

test('46: bootstrap preserves dependence within complete games', () => {
  const rows = [
    ...Array.from(
      { length: 40 },
      () => ({ gameId: 'a', target: 0.5 })
    ),
    ...Array.from(
      { length: 40 },
      () => ({ gameId: 'b', target: 0.5 })
    )
  ];

  const baseline = [
    ...Array(40).fill(1),
    ...Array(40).fill(0.5)
  ];

  const candidate = [
    ...Array(40).fill(0.5),
    ...Array(40).fill(1)
  ];

  const ci = pairedGameBootstrap(
    rows,
    baseline,
    candidate,
    OPTIONS
  );

  close(ci.mean, 0);
  close(ci.low, -0.25);
  close(ci.high, 0.25);
});

test('47: unequal game lengths retain position-weighted estimand', () => {
  const rows = [
    ...Array.from(
      { length: 9 },
      () => ({ gameId: 'long', target: 0.5 })
    ),
    { gameId: 'short', target: 0.5 }
  ];

  const ci = pairedGameBootstrap(
    rows,
    [...Array(9).fill(1), 0.5],
    [...Array(9).fill(0.5), 1],
    OPTIONS
  );

  close(ci.mean, 0.2);

  assert.equal(
    ci.estimand,
    'position_weighted_delta_brier'
  );
});

test('48: bootstrap sign is C0 minus challenger', () => {
  const rows = [
    { gameId: 'a', target: 0 },
    { gameId: 'b', target: 0 }
  ];

  const ci = pairedGameBootstrap(
    rows,
    [0, 0],
    [0.5, 0.5],
    OPTIONS
  );

  close(ci.mean, -0.25);
  close(ci.low, -0.25);
  close(ci.high, -0.25);
});

/*
 * ==================================================
 * C0 / C1 / C2 / C3 EVALUATION
 * ==================================================
 */

test('49: all four models return finite Brier and ECE', () => {
  const report = evaluateCalibration(
    makeCalibrationFixture(),
    OPTIONS
  );

  assert.equal(report.valid, true);
  assert.equal(report.invariantErrors, 0);
  assert.equal(report.backend, 'standalone_fallback');
  assert.equal(report.overlapGames, 0);

  for (const id of MODEL_IDS) {
    const metric = report.metrics[id];

    assert.ok(
      Number.isFinite(metric.brier) &&
      metric.brier >= 0 &&
      metric.brier <= 1
    );

    assert.ok(
      Number.isFinite(metric.ece) &&
      metric.ece >= 0 &&
      metric.ece <= 1
    );
  }
});

test('50: all challengers improve draw-heavy stress fixture', () => {
  const report = evaluateCalibration(
    makeCalibrationFixture(),
    OPTIONS
  );

  for (const id of ['C1', 'C2', 'C3']) {
    assert.ok(
      report.metrics[id].brier <
      report.metrics.C0.brier
    );

    assert.ok(
      report.metrics[id].ece <
      report.metrics.C0.ece
    );

    assert.ok(report.metrics[id].deltaBrier > 0);
    assert.ok(report.metrics[id].ci95Low > 0);
  }
});

test('51: C0 compared with itself has zero delta and CI', () => {
  const report = evaluateCalibration(
    makeCalibrationFixture(),
    OPTIONS
  );

  close(report.metrics.C0.deltaBrier, 0);
  close(report.metrics.C0.ci95Low, 0);
  close(report.metrics.C0.ci95High, 0);

  assert.equal(
    report.metrics.C0.improvementGatePassed,
    false
  );
});

test('52: C2 fitted knots are monotonically nondecreasing', () => {
  const records = makeWccReplayFixture();

  const report = evaluateCalibration(
    records,
    OPTIONS
  );

  assert.equal(report.valid, true);

  const knots = report.models.C2.knots;

  assert.ok(knots.length > 0);

  for (let i = 1; i < knots.length; i++) {
    assert.ok(knots[i].cp > knots[i - 1].cp);

    assert.ok(
      knots[i].score >= knots[i - 1].score
    );
  }
});

test('53: fitted C3 strata fall back when independently sparse', () => {
  const records = makeCalibrationFixture({
    games: 3
  });

  const report = evaluateCalibration(
    records,
    OPTIONS
  );

  assert.equal(report.valid, true);

  for (const bin of report.models.C3.bins) {
    assert.equal(bin.fallback, true);

    close(
      bin.inverseTemperature,
      report.models.C3.globalBeta
    );
  }
});

test('54: calibration preserves all exact boundary probes', () => {
  const report = evaluateCalibration(
    makeCalibrationFixture(),
    OPTIONS
  );

  assert.ok(report.exactProtection.checked >= 28);

  assert.equal(
    report.exactProtection.checked,
    report.exactProtection.preserved
  );

  assert.equal(report.exactProtection.failed, 0);
  assert.equal(report.exactProtection.passed, true);
});

test('55: exact positions do not enter soft calibration metrics', () => {
  const records = makeCalibrationFixture();

  for (const row of records) {
    if (row.ply === 0) {
      row.cp = 10000;
      row.tbOutcome = 1;
    }
  }

  const report = evaluateCalibration(
    records,
    OPTIONS
  );

  assert.equal(report.valid, true);

  assert.equal(
    report.testExactPositions,
    report.testGames
  );

  assert.equal(
    report.testSoftPositions +
    report.testExactPositions,
    report.testPositions
  );

  assert.equal(
    report.predictions.length,
    report.testSoftPositions
  );
});

test('56: all-exact data stops soft calibration cleanly', () => {
  const records = makeCalibrationFixture();

  for (const row of records) {
    row.cp = 10000;
  }

  const report = evaluateCalibration(
    records,
    OPTIONS
  );

  assert.equal(report.valid, false);

  assert.equal(
    report.unavailableReason,
    'INSUFFICIENT_SOFT_TRAIN_TEST_DATA'
  );

  assert.equal(report.productionGoPassed, false);
});

test('57: injected Krog 4 calibration receives training games only', () => {
  const records = makeCalibrationFixture();

  const split = splitByGame(records, OPTIONS);

  const heldOut = new Set(split.testGameIds);
  const observedFits = [];

  const calibration = mockCalibration({
    onFit(id, rows, options) {
      observedFits.push(id);

      assert.equal(options.bootstrapIterations, 0);

      for (const row of rows) {
        assert.equal(heldOut.has(row.gameId), false);

        assert.ok(
          [0, 0.5, 1].includes(row.target)
        );
      }
    },

    onPredict(input) {
      assert.equal('target' in input, false);
      assert.equal('result' in input, false);
      assert.equal('playedMove' in input, false);
      assert.equal('endEval' in input, false);
    }
  });

  const report = evaluateCalibration(records, {
    ...OPTIONS,
    deps: { ChessCdbWdlCalibration: calibration }
  });

  assert.equal(report.valid, true);

  assert.equal(
    report.backend,
    'ChessCdbWdlCalibration'
  );

  assert.deepEqual(
    observedFits,
    ['C1', 'C2', 'C3']
  );
});

test('58: invalid calibration dependency fails closed', () => {
  const report = evaluateCalibration(
    makeCalibrationFixture(),
    {
      ...OPTIONS,
      deps: {
        ChessCdbWdlCalibration: {
          VERSION: 'broken'
        }
      }
    }
  );

  assert.equal(report.valid, false);
  assert.ok(report.invariantErrors > 0);
});

test('59: nonfinite calibrated predictions fail closed', () => {
  const calibration = mockCalibration({
    transform(output, input) {
      if (input.model.id === 'C3') {
        return {
          ...output,
          expectedScore: NaN
        };
      }

      return output;
    }
  });

  const report = evaluateCalibration(
    makeCalibrationFixture(),
    {
      ...OPTIONS,
      deps: { calibration }
    }
  );

  assert.equal(report.valid, false);
  assert.ok(report.invariantErrors > 0);
});

test('60: injected calibration cannot redefine C0 baseline', () => {
  const calibration = mockCalibration({
    transform(output, input) {
      if (input.model.id === 'C0') {
        return {
          ...output,
          expectedScore: 0.5
        };
      }

      return output;
    }
  });

  const report = evaluateCalibration(
    makeCalibrationFixture(),
    {
      ...OPTIONS,
      deps: { calibration }
    }
  );

  assert.equal(report.valid, false);
  assert.ok(report.invariantErrors > 0);
});

test('61: injected model must preserve exact mate and TB outcomes', () => {
  const calibration = mockCalibration({
    transform(output, input) {
      if (
        input.model.id === 'C3' &&
        input.tbOutcome === 1
      ) {
        return {
          ...output,
          expectedScore: 0.5
        };
      }

      return output;
    }
  });

  const report = evaluateCalibration(
    makeCalibrationFixture(),
    {
      ...OPTIONS,
      deps: { calibration }
    }
  );

  assert.equal(report.valid, false);

  assert.ok(
    report.exactProtection.failed > 0
  );

  assert.equal(
    report.exactProtection.passed,
    false
  );
});

test('62: calibration report is reproducible and leaves inputs untouched', () => {
  const records = makeCalibrationFixture();
  const before = jsonCopy(records);

  deepFreeze(records);

  const a = evaluateCalibration(records, OPTIONS);
  const b = evaluateCalibration(records, OPTIONS);

  assert.deepEqual(a, b);
  assert.deepEqual(records, before);
});

/*
 * ==================================================
 * SHADOW ARBITRATION INVARIANTS
 * ==================================================
 */

test('63: standalone shadow replay observes all three policies', () => {
  const report = evaluateShadowArbitration(
    [makeShadowRecord()],
    OPTIONS
  );

  assert.equal(report.valid, true);
  assert.equal(report.observed, 1);
  assert.equal(report.attempted, 1);
  assert.equal(report.invariantErrors, 0);

  const entry = report.entries[0];

  for (const policy of POLICIES) {
    assert.ok(
      ['e2e4', 'd2d4'].includes(
        entry.policies[policy].selectedMove
      )
    );
  }

  assert.equal(entry.A0_move, 'e2e4');
});

test('64: A3 can switch on complementary secondary evidence', () => {
  const report = evaluateShadowArbitration(
    [makeShadowRecord()],
    OPTIONS
  );

  const entry = report.entries[0];

  assert.equal(entry.A0_move, 'e2e4');
  assert.equal(entry.A3_move, 'd2d4');

  assert.equal(entry.disagreementA3vsA0, true);

  close(report.a3VsA0DisagreementRate, 1);
});

test('65: every policy conserves total replay budget', () => {
  const report = evaluateShadowArbitration(
    [makeShadowRecord()],
    OPTIONS
  );

  for (const policy of POLICIES) {
    const result = report.entries[0].policies[policy];

    assert.equal(
      result.primaryBudgetMs +
      result.secondaryBudgetMs +
      result.overheadMs,
      1000
    );

    assert.ok(result.usedMs <= 1000);
  }

  assert.equal(
    report.entries[0].policies.A0.secondaryBudgetMs,
    0
  );
});

test('66: zero budget is valid and disables secondary allocation', () => {
  const report = evaluateShadowArbitration([
    makeShadowRecord({ totalBudgetMs: 0 })
  ], OPTIONS);

  assert.equal(report.valid, true);

  for (const policy of POLICIES) {
    const result = report.entries[0].policies[policy];

    assert.equal(result.usedMs, 0);
    assert.equal(result.primaryBudgetMs, 0);
    assert.equal(result.secondaryBudgetMs, 0);
    assert.equal(result.overheadMs, 0);
  }
});

test('67: missing secondary coverage is reported honestly', () => {
  const report = evaluateShadowArbitration([
    makeShadowRecord({
      secondaryCandidates: []
    })
  ], OPTIONS);

  assert.equal(report.valid, true);

  const entry = report.entries[0];

  assert.equal(entry.hasCdbCoverage, false);
  assert.equal(entry.A3_move, entry.A0_move);
  assert.equal(report.cdbCoverageRate, 0);
});

test('68: missing replay candidates are counted as skipped', () => {
  const report = evaluateShadowArbitration(
    [makeRecord()],
    OPTIONS
  );

  assert.equal(report.attempted, 0);
  assert.equal(report.observed, 0);
  assert.equal(report.skipped, 1);
  assert.equal(report.evidenceAvailable, false);
  assert.equal(report.a3TriggerRate, null);

  assert.equal(
    report.counterfactualStrengthVerified,
    false
  );
});

test('69: illegal candidate evidence fails closed', () => {
  const report = evaluateShadowArbitration([
    makeShadowRecord({
      secondaryCandidates: [
        { move: 'a2a4', cp: 9999 }
      ]
    })
  ], OPTIONS);

  assert.equal(report.observed, 0);
  assert.equal(report.failed, 1);
  assert.ok(report.invariantErrors > 0);
});

test('70: duplicate candidate moves fail closed', () => {
  const report = evaluateShadowArbitration([
    makeShadowRecord({
      primaryCandidates: [
        { move: 'e2e4', cp: 120 },
        { move: 'e2e4', cp: 130 }
      ]
    })
  ], OPTIONS);

  assert.equal(report.valid, false);
  assert.equal(report.observed, 0);
});

test('71: missing legal-move whitelist prevents replay', () => {
  const row = makeShadowRecord();

  delete row.legalMoves;

  const report = evaluateShadowArbitration(
    [row],
    OPTIONS
  );

  assert.equal(report.observed, 0);
  assert.equal(report.valid, false);
});

test('72: injected arbitration receives both candidate aliases', () => {
  let calls = 0;

  const arbitration = mockArbitration((result, input) => {
    calls++;

    assert.equal(
      input.primary,
      input.primaryCandidates
    );

    assert.equal(
      input.secondary,
      input.secondaryCandidates
    );

    assert.equal('target' in input, false);
    assert.equal('result' in input, false);
    assert.equal('playedMove' in input, false);

    return result;
  });

  const report = evaluateShadowArbitration(
    [makeShadowRecord()],
    {
      ...OPTIONS,
      deps: { ChessArbitration: arbitration }
    }
  );

  assert.equal(report.valid, true);
  assert.equal(calls, 3);
  assert.equal(report.backend, 'ChessArbitration');
});

test('73: injected illegal selection blocks observation', () => {
  const arbitration = mockArbitration(result => ({
    ...result,
    selectedMove: 'a2a4'
  }));

  const report = evaluateShadowArbitration(
    [makeShadowRecord()],
    {
      ...OPTIONS,
      deps: { arbitration }
    }
  );

  assert.equal(report.observed, 0);
  assert.ok(report.invariantErrors > 0);
});

test('74: injected budget overflow blocks observation', () => {
  const arbitration = mockArbitration(result => ({
    ...result,
    usedMs: 1001
  }));

  const report = evaluateShadowArbitration(
    [makeShadowRecord()],
    {
      ...OPTIONS,
      deps: { arbitration }
    }
  );

  assert.equal(report.observed, 0);
  assert.equal(report.valid, false);
});

test('75: broken budget conservation is rejected', () => {
  const arbitration = mockArbitration(result => ({
    ...result,
    budgetAllocation: {
      ...result.budgetAllocation,
      primaryMs:
        result.budgetAllocation.primaryMs + 1
    }
  }));

  const report = evaluateShadowArbitration(
    [makeShadowRecord()],
    {
      ...OPTIONS,
      deps: { arbitration }
    }
  );

  assert.equal(report.observed, 0);
  assert.ok(report.invariantErrors > 0);
});

test('76: arbitration input mutation is detected', () => {
  const arbitration = mockArbitration((result, input) => {
    input.primary[0].cp = -9999;

    return result;
  });

  const row = makeShadowRecord();

  const before = jsonCopy(row);

  const report = evaluateShadowArbitration(
    [row],
    {
      ...OPTIONS,
      deps: { arbitration }
    }
  );

  assert.equal(report.observed, 0);
  assert.ok(report.invariantErrors > 0);
  assert.deepEqual(row, before);
});

test('77: winning exact mate cannot be discarded', () => {
  const row = makeShadowRecord({
    primaryCandidates: [
      { move: 'e2e4', cp: 10000 },
      { move: 'd2d4', cp: 9000 }
    ]
  });

  const report = evaluateShadowArbitration(
    [row],
    OPTIONS
  );

  assert.equal(report.valid, true);

  for (const policy of POLICIES) {
    assert.equal(
      report.entries[0].policies[policy].selectedMove,
      'e2e4'
    );
  }
});

test('78: conflicting verified tablebase evidence fails closed', () => {
  const row = makeShadowRecord({
    primaryCandidates: [
      { move: 'e2e4', cp: 100, tbOutcome: 1 },
      { move: 'd2d4', cp: 80 }
    ],
    secondaryCandidates: [
      { move: 'e2e4', cp: 100, tbOutcome: -1 },
      { move: 'd2d4', cp: 300 }
    ]
  });

  const report = evaluateShadowArbitration(
    [row],
    OPTIONS
  );

  assert.equal(report.valid, false);
  assert.equal(report.observed, 0);
  assert.ok(report.invariantErrors > 0);
});

test('79: private observer does not touch live singleton', () => {
  let singletonCalls = 0;
  let privateCalls = 0;

  const arbitration = mockArbitration();

  const shadow = {
    VERSION: 'test-private-shadow',

    normalizeDccSensors() {
      return {
        stability: 0.5,
        volatility: 0.5,
        complexity: 0.5,
        tunnel: 0
      };
    },

    observePosition() {
      singletonCalls++;

      throw new Error('live singleton must not be used');
    },

    createObserver(deps) {
      assert.equal(deps.arbitration, arbitration);
      assert.equal(deps.maxEntries, 1);

      return {
        observePosition() {
          privateCalls++;

          return {
            A0_move: 'e2e4',
            A2_move: 'e2e4',
            A3_move: 'e2e4',
            secondaryBudgetMs: 500
          };
        }
      };
    }
  };

  const report = evaluateShadowArbitration(
    [makeShadowRecord()],
    {
      ...OPTIONS,
      deps: {
        ChessArbitration: arbitration,
        ChessShadowArbitration: shadow
      }
    }
  );

  assert.equal(report.valid, true);
  assert.equal(privateCalls, 1);
  assert.equal(singletonCalls, 0);

  assert.equal(
    report.observerBackend,
    'private_ChessShadowArbitration_observer'
  );
});

test('80: disagreement between private observer and direct policy is rejected', () => {
  const shadow = {
    normalizeDccSensors() {
      return {
        stability: 0.5,
        volatility: 0.5,
        complexity: 0.5,
        tunnel: 0
      };
    },

    createObserver() {
      return {
        observePosition() {
          return {
            A0_move: 'e2e4',
            A2_move: 'e2e4',
            A3_move: 'd2d4',
            secondaryBudgetMs: 500
          };
        }
      };
    }
  };

  const report = evaluateShadowArbitration(
    [makeShadowRecord()],
    {
      ...OPTIONS,
      deps: {
        arbitration: mockArbitration(),
        shadow
      }
    }
  );

  assert.equal(report.observed, 0);
  assert.equal(report.valid, false);
});

/*
 * ==================================================
 * WCC 2026 — 13-GAME REPLAY FIXTURE
 * ==================================================
 */

test('81: WCC-shaped fixture contains exactly 13 games and 338 positions', () => {
  const records = makeWccReplayFixture();

  const summary = summarizeWcc2026(
    records,
    OPTIONS
  );

  assert.equal(summary.totalGames, 13);
  assert.equal(summary.totalPositions, 338);

  assert.equal(
    summary.complete13GameReplay,
    true
  );

  assert.equal(
    summary.verified13GameReplay,
    false
  );

  assert.equal(summary.invariantErrors, 0);
});

test('82: WCC summary counts game outcomes once, not once per ply', () => {
  const records = makeWccReplayFixture();

  const summary = summarizeWcc2026(
    records,
    OPTIONS
  );

  assert.equal(
    summary.whiteWins +
    summary.blackWins +
    summary.draws,
    13
  );

  assert.equal(summary.draws, 7);

  close(
    summary.whitePoints + summary.blackPoints,
    13
  );

  assert.equal(summary.players.length, 2);

  assert.equal(
    summary.players[0].player,
    'Fixture Player A'
  );

  close(summary.players[0].points, 7.5);
  close(summary.players[1].points, 5.5);

  assert.equal(
    summary.winner,
    'Fixture Player A'
  );
});

test('83: WCC replay derives STM target from actual side to move', () => {
  const records = makeWccReplayFixture();

  const dataset = buildDataset(records, OPTIONS);

  for (const row of dataset.records) {
    const score = resultToWhiteScore(row.result);

    const expected = row.sideToMove === 'w'
      ? score
      : 1 - score;

    assert.equal(row.target, expected);
  }
});

test('84: duplicate WCC rows cannot inflate match score', () => {
  const records = makeWccReplayFixture();

  const a = summarizeWcc2026(records, OPTIONS);

  const b = summarizeWcc2026(
    [...records, ...records.map(jsonCopy)],
    OPTIONS
  );

  assert.deepEqual(a, b);
});

test('85: non-WCC records are excluded from WCC summary', () => {
  const records = makeWccReplayFixture();

  records.push(
    makeRecord({
      gameId: 'other-game',
      event: 'Other Tournament'
    })
  );

  const summary = summarizeWcc2026(
    records,
    OPTIONS
  );

  assert.equal(summary.totalGames, 13);
  assert.equal(summary.totalPositions, 338);
  assert.equal(summary.excludedNonWccPositions, 1);
});

test('86: WCC shadow fixture replays 338 rows without invariant errors', () => {
  const report = evaluateShadowArbitration(
    makeWccReplayFixture(),
    OPTIONS
  );

  assert.equal(report.observed, 338);
  assert.equal(report.observedGames, 13);
  assert.equal(report.invariantErrors, 0);
  assert.equal(report.failed, 0);

  close(report.replayCoverageRate, 1);
  close(report.cdbCoverageRate, 1);
});

/*
 * ==================================================
 * R4 STOP / GO_EMPIRICAL GATES
 * ==================================================
 */

test('87: empty empirical arena returns STOP', () => {
  const report = runEmpiricalArena([], OPTIONS);

  assert.equal(report.verdict, 'STOP');
  assert.equal(report.productionGoPassed, false);
  assert.equal(report.goPassed, false);
  assert.equal(report.deltaBrier, null);
  assert.equal(report.ci95Low, null);
});

test('88: synthetic success cannot unlock empirical production gate', () => {
  const report = runEmpiricalArena(
    makeCalibrationFixture(),
    OPTIONS
  );

  assert.equal(report.totalGames, 13);
  assert.equal(report.totalPositions, 338);

  assert.ok(report.deltaBrier > 0);
  assert.ok(report.ci95Low > 0);

  assert.equal(report.realGames, 0);
  assert.equal(report.realPositions, 0);

  assert.equal(report.verdict, 'STOP');
  assert.equal(report.productionGoPassed, false);

  assert.equal(
    report.gates.verifiedRealProvenance,
    false
  );
});

test('89: declared real records without registry remain STOP', () => {
  const report = runEmpiricalArena(
    makeCalibrationFixture({
      mockVerified: true
    }),
    OPTIONS
  );

  assert.ok(report.deltaBrier > 0);
  assert.equal(report.realGames, 0);
  assert.equal(report.verdict, 'STOP');
});

test('90: mock-verified positive control exercises GO_EMPIRICAL', () => {
  const records = makeCalibrationFixture({
    mockVerified: true,
    shadow: true
  });

  const report = runEmpiricalArena(
    records,
    MOCK_VERIFIED_OPTIONS
  );

  assert.equal(report.realGames, 13);
  assert.equal(report.realPositions, 338);
  assert.equal(report.overlapGames, 0);
  assert.equal(report.invariantErrors, 0);

  assert.ok(report.deltaBrier > 0);
  assert.ok(report.ci95Low > 0);

  assert.equal(report.primaryModelId, 'C3');

  assert.equal(report.verdict, 'GO_EMPIRICAL');
  assert.equal(report.productionGoPassed, true);
  assert.equal(report.goPassed, true);

  assert.deepEqual(report.blockers, []);

  assert.ok(
    Object.values(report.gates).every(Boolean)
  );

  assert.equal(
    report.productionActivationAuthorized,
    false
  );

  assert.equal(
    report.shadowProductionGoPassed,
    false
  );
});

test('91: fewer than 13 verified games forces STOP', () => {
  const records = makeCalibrationFixture({
    games: 12,
    positionsPerGame: 30,
    mockVerified: true
  });

  const report = runEmpiricalArena(
    records,
    MOCK_VERIFIED_OPTIONS
  );

  assert.equal(report.realPositions, 360);
  assert.equal(report.realGames, 12);

  assert.equal(report.gates.minimumPositions, true);
  assert.equal(report.gates.minimumGames, false);

  assert.equal(report.verdict, 'STOP');
});

test('92: fewer than 300 verified positions forces STOP', () => {
  const records = makeCalibrationFixture({
    games: 13,
    positionsPerGame: 20,
    mockVerified: true
  });

  const report = runEmpiricalArena(
    records,
    MOCK_VERIFIED_OPTIONS
  );

  assert.equal(report.realGames, 13);
  assert.equal(report.realPositions, 260);
  assert.equal(report.gates.minimumGames, true);
  assert.equal(report.gates.minimumPositions, false);
  assert.equal(report.verdict, 'STOP');
});

test('93: duplicates cannot inflate minimum empirical position count', () => {
  const records = makeCalibrationFixture({
    games: 13,
    positionsPerGame: 20,
    mockVerified: true
  });

  const report = runEmpiricalArena(
    [...records, ...records.map(jsonCopy)],
    MOCK_VERIFIED_OPTIONS
  );

  assert.equal(report.dataset.inputCount, 520);
  assert.equal(report.totalPositions, 260);
  assert.equal(report.dataset.duplicateCount, 260);
  assert.equal(report.verdict, 'STOP');
});

test('94: zero baseline Brier cannot produce positive empirical GO', () => {
  const records = makeCalibrationFixture({
    mockVerified: true,
    cpMagnitude: 0
  });

  for (const row of records) {
    row.cp = 0;
  }

  const report = runEmpiricalArena(
    records,
    MOCK_VERIFIED_OPTIONS
  );

  assert.equal(report.calibration.metrics.C0.brier, 0);
  assert.equal(report.gates.nonzeroBaselineBrier, false);

  assert.equal(report.gates.positiveDeltaBrier, false);
  assert.equal(report.verdict, 'STOP');
});

test('95: mixed unverified evidence blocks otherwise positive GO', () => {
  const records = makeCalibrationFixture({
    mockVerified: true
  });

  records[0].provenance = {
    ...SYNTHETIC_PROVENANCE
  };

  const report = runEmpiricalArena(
    records,
    MOCK_VERIFIED_OPTIONS
  );

  assert.equal(report.realPositions, 337);

  assert.equal(
    report.gates.verifiedRealProvenance,
    false
  );

  assert.equal(report.productionGoPassed, false);
});

test('96: one invalid record blocks otherwise positive empirical GO', () => {
  const records = makeCalibrationFixture({
    mockVerified: true
  });

  records.push(
    makeRecord({ cp: NaN })
  );

  const report = runEmpiricalArena(
    records,
    MOCK_VERIFIED_OPTIONS
  );

  assert.ok(report.deltaBrier > 0);
  assert.ok(report.invariantErrors > 0);

  assert.equal(
    report.gates.zeroInvariantErrors,
    false
  );

  assert.equal(report.verdict, 'STOP');
});

test('97: one shadow invariant error blocks empirical GO', () => {
  const records = makeCalibrationFixture({
    mockVerified: true,
    shadow: true
  });

  records[0].secondaryCandidates.push({
    move: 'a2a4',
    cp: 100
  });

  const report = runEmpiricalArena(
    records,
    MOCK_VERIFIED_OPTIONS
  );

  assert.ok(report.deltaBrier > 0);
  assert.ok(report.shadow.invariantErrors > 0);

  assert.equal(report.productionGoPassed, false);
  assert.equal(report.verdict, 'STOP');
});

test('98: caller cannot lower locked minimum thresholds', () => {
  assert.throws(
    () => runEmpiricalArena([], {
      ...OPTIONS,
      minGames: 12
    }),
    RangeError
  );

  assert.throws(
    () => runEmpiricalArena([], {
      ...OPTIONS,
      minPositions: 299
    }),
    RangeError
  );
});

test('99: caller may raise empirical thresholds', () => {
  const report = runEmpiricalArena(
    makeCalibrationFixture({
      mockVerified: true
    }),
    {
      ...MOCK_VERIFIED_OPTIONS,
      minGames: 20,
      minPositions: 500
    }
  );

  assert.equal(report.thresholds.minGames, 20);
  assert.equal(report.thresholds.minPositions, 500);
  assert.equal(report.verdict, 'STOP');
});

test('100: descriptive winner cannot replace predeclared C3 gate', () => {
  const calibration = mockCalibration({
    transform(output, input) {
      if (
        input.model.id === 'C3' &&
        input.tbOutcome == null &&
        !input.mate &&
        Math.abs(input.cp) < 10000
      ) {
        return {
          ...output,
          expectedScore: baselineExpectedScore(input.cp)
        };
      }

      return output;
    }
  });

  const report = runEmpiricalArena(
    makeCalibrationFixture({
      mockVerified: true
    }),
    {
      ...MOCK_VERIFIED_OPTIONS,
      deps: { calibration }
    }
  );

  assert.ok(
    report.calibration.metrics.C1.deltaBrier > 0
  );

  assert.ok(
    report.calibration.metrics.C2.deltaBrier > 0
  );

  close(
    report.calibration.metrics.C3.deltaBrier,
    0
  );

  assert.equal(report.primaryModelId, 'C3');
  assert.equal(report.verdict, 'STOP');
});

test('101: one independent test game cannot unlock empirical CI gate', () => {
  const report = runEmpiricalArena(
    makeCalibrationFixture({
      mockVerified: true
    }),
    {
      ...MOCK_VERIFIED_OPTIONS,
      testRatio: 0.05
    }
  );

  assert.equal(report.calibration.testGames, 1);
  assert.equal(report.ci95Low, null);

  assert.equal(
    report.gates.independentTestGames,
    false
  );

  assert.equal(report.verdict, 'STOP');
});

test('102: full empirical arena report is deterministic', () => {
  const records = makeCalibrationFixture({
    mockVerified: true,
    shadow: true
  });

  const before = jsonCopy(records);

  deepFreeze(records);

  const a = runEmpiricalArena(
    records,
    MOCK_VERIFIED_OPTIONS
  );

  const b = runEmpiricalArena(
    records,
    MOCK_VERIFIED_OPTIONS
  );

  assert.deepEqual(a, b);
  assert.deepEqual(records, before);
});

test('103: complete report contains no nonfinite numeric values', () => {
  const report = runEmpiricalArena(
    makeCalibrationFixture({
      mockVerified: true,
      shadow: true
    }),
    MOCK_VERIFIED_OPTIONS
  );

  function inspect(value) {
    if (typeof value === 'number') {
      assert.equal(Number.isFinite(value), true);
    } else if (
      value !== null &&
      typeof value === 'object'
    ) {
      for (const child of Object.values(value)) {
        inspect(child);
      }
    }
  }

  inspect(report);

  assert.deepEqual(
    JSON.parse(JSON.stringify(report)),
    report
  );
});

test('104: subreports never independently authorize production', () => {
  const records = makeCalibrationFixture({
    mockVerified: true,
    shadow: true
  });

  const calibration = evaluateCalibration(
    records,
    MOCK_VERIFIED_OPTIONS
  );

  const shadow = evaluateShadowArbitration(
    records,
    MOCK_VERIFIED_OPTIONS
  );

  const wcc = summarizeWcc2026(
    records,
    MOCK_VERIFIED_OPTIONS
  );

  assert.equal(calibration.productionGoPassed, false);
  assert.equal(shadow.productionGoPassed, false);
  assert.equal(wcc.productionGoPassed, false);
});

/*
 * ==================================================
 * REAL REPOSITORY DEPENDENCY INTEGRATION
 * ==================================================
 *
 * These modules are expected to exist in ChessDCC main
 * after TEAMWORK R6 Krogi 1–4.
 *
 * No silent skip: missing dependencies fail integration
 * tests while the standalone tests remain independent.
 */

test('105: actual Krog 4 calibration integrates successfully', () => {
  const calibration = require(
    '../public/chess-lab/js/8zc-cdb-wdl-calibration.js'
  );

  assert.equal(
    calibration.VERSION,
    '1.0.0-calib-r6'
  );

  const report = evaluateCalibration(
    makeCalibrationFixture(),
    {
      ...OPTIONS,
      deps: {
        ChessCdbWdlCalibration: calibration
      }
    }
  );

  assert.equal(
    report.backend,
    'ChessCdbWdlCalibration'
  );

  assert.equal(report.valid, true);
  assert.equal(report.overlapGames, 0);
  assert.equal(report.invariantErrors, 0);
  assert.equal(report.exactProtection.passed, true);

  for (const id of MODEL_IDS) {
    assert.ok(Number.isFinite(report.metrics[id].brier));
    assert.ok(Number.isFinite(report.metrics[id].ece));
  }
});

test('106: actual P2 arbitration integrates successfully', () => {
  const arbitration = require(
    '../public/chess-lab/js/8zc-adaptive-arbitration.js'
  );

  assert.equal(
    arbitration.VERSION,
    '1.0.0-p2-r6'
  );

  const report = evaluateShadowArbitration(
    [makeShadowRecord()],
    {
      ...OPTIONS,
      deps: {
        ChessArbitration: arbitration
      }
    }
  );

  assert.equal(report.backend, 'ChessArbitration');
  assert.equal(report.valid, true);
  assert.equal(report.observed, 1);
  assert.equal(report.invariantErrors, 0);
});

test('107: actual shadow module uses isolated observer and agrees with P2', () => {
  const arbitration = require(
    '../public/chess-lab/js/8zc-adaptive-arbitration.js'
  );

  const shadow = require(
    '../public/chess-lab/js/8zc-shadow-arbitration.js'
  );

  assert.equal(
    shadow.VERSION,
    '1.0.0-shadow-r6'
  );

  const ledgerBefore = shadow.exportLedger();

  const report = evaluateShadowArbitration(
    [makeShadowRecord()],
    {
      ...OPTIONS,
      deps: {
        ChessArbitration: arbitration,
        ChessShadowArbitration: shadow
      }
    }
  );

  assert.equal(report.valid, true);
  assert.equal(report.observed, 1);
  assert.equal(report.invariantErrors, 0);

  assert.deepEqual(
    shadow.exportLedger(),
    ledgerBefore
  );
});

test('108: actual Krog 1/2/4 modules support full synthetic R6 replay', t => {
  const calibration = require(
    '../public/chess-lab/js/8zc-cdb-wdl-calibration.js'
  );

  const arbitration = require(
    '../public/chess-lab/js/8zc-adaptive-arbitration.js'
  );

  const shadow = require(
    '../public/chess-lab/js/8zc-shadow-arbitration.js'
  );

  const records = makeCalibrationFixture({
    shadow: true
  });

  const before = jsonCopy(records);
  const ledgerBefore = shadow.exportLedger();

  const options = {
    ...OPTIONS,
    deps: {
      ChessCdbWdlCalibration: calibration,
      ChessArbitration: arbitration,
      ChessShadowArbitration: shadow
    }
  };

  const report = runEmpiricalArena(
    records,
    options
  );

  assert.equal(report.totalGames, 13);
  assert.equal(report.totalPositions, 338);
  assert.equal(report.overlapGames, 0);
  assert.equal(report.invariantErrors, 0);

  assert.equal(report.calibration.valid, true);
  assert.equal(report.shadow.observed, 338);

  assert.ok(report.deltaBrier > 0);
  assert.ok(report.ci95Low > 0);

  // The actual modules do not elevate synthetic evidence.

  assert.equal(report.verdict, 'STOP');
  assert.equal(report.productionGoPassed, false);

  assert.deepEqual(records, before);

  assert.deepEqual(
    shadow.exportLedger(),
    ledgerBefore
  );

  assert.deepEqual(
    report,
    runEmpiricalArena(records, options)
  );

  t.diagnostic(JSON.stringify({
    version: report.version,
    arena: report.arena,
    fixtureType: 'synthetic_13_game_replay',
    games: report.totalGames,
    positions: report.totalPositions,
    realGames: report.realGames,
    overlapGames: report.overlapGames,
    invariantErrors: report.invariantErrors,
    calibrationBackend: report.calibration.backend,
    shadowBackend: report.shadow.backend,
    shadowObserved: report.shadow.observed,
    primaryModelId: report.primaryModelId,

    metrics: Object.fromEntries(
      MODEL_IDS.map(id => [
        id,
        {
          brier: report.calibration.metrics[id].brier,
          ece: report.calibration.metrics[id].ece,
          deltaBrier:
            report.calibration.metrics[id].deltaBrier,
          ci95Low:
            report.calibration.metrics[id].ci95Low,
          ci95High:
            report.calibration.metrics[id].ci95High
        }
      ])
    ),

    exactProtection:
      report.calibration.exactProtection,

    gates: report.gates,
    blockers: report.blockers,
    verdict: report.verdict,
    productionGoPassed: report.productionGoPassed
  }, null, 2));
});

/*
 * ==================================================
 * END OF ACCEPTANCE SUITE
 * ==================================================
 *
 * 108 explicitly registered deterministic tests.
 *
 * Acceptance requires actual Node execution:
 *
 *   node --test tests/chess-lab-empirical-arena.test.mjs
 *
 * Scientific empirical acceptance additionally requires:
 *
 *   1. Authentic position-level WCC replay export.
 *   2. Independently verified source SHA-256.
 *   3. Verified game identities and legal-move whitelists.
 *   4. Correct STM evaluation and final-result orientation.
 *   5. Locked seed, holdout and primary model C3.
 *   6. At least 13 verified games and 300 verified positions.
 *   7. Zero leakage and invariant errors.
 *   8. Positive held-out delta Brier and lower CI95 bound.
 *
 * LIMITATIONS:
 *   A 13-game match is a small, correlated empirical sample.
 *   The bootstrap CI is conditional on the fitted models and
 *   selected holdout, not a population-wide guarantee.
 *
 *   FEN syntax and replay whitelists are checked here.
 *   Historical legal-position reconstruction is upstream.
 *
 *   Shadow replay verifies diagnostic invariants, not
 *   counterfactual game outcomes or equal-compute Elo gains.
 *
 *   No actual WCC replay measurements or successful Node
 *   execution are claimed by delivery of this source.
 */