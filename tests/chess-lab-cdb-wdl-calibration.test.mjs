/* tests/chess-lab-cdb-wdl-calibration.test.mjs
 *
 * ChessDCC / BD × AI Lab / MDL×DCC
 * R6 — Krog 4 — CDB-to-WDL Calibration Arena
 *
 * Run:
 *
 * node --test tests/chess-lab-cdb-wdl-calibration.test.mjs
 *
 * No external dependencies.
 * No network, engines, filesystem writes or deployment.
 *
 * The synthetic R4 GO test must fail if the required
 * improvement or paired confidence interval is absent.
 *
 * No synthetic GO may authorize production activation.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const require = createRequire(import.meta.url);

const Calibration = require(
  '../public/chess-lab/js/8zc-cdb-wdl-calibration.js'
);

const DEFAULT_SEED = 20261214;

const K = Math.log(10) / 400;

const EXPECTED_MODEL_IDS = [
  'C0',
  'C1',
  'C2',
  'C3'
];

const FAST_FIT_OPTIONS = {
  bootstrapIterations: 0,
  seed: DEFAULT_SEED
};

function approximatelyEqual(
  actual,
  expected,
  tolerance = 1e-10
) {
  assert.ok(
    Number.isFinite(actual),
    'actual value must be finite'
  );

  assert.ok(
    Number.isFinite(expected),
    'expected value must be finite'
  );

  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `Expected ${actual} to equal ${expected} ` +
    `within tolerance ${tolerance}`
  );
}

function assertProbability(
  value,
  message = 'invalid probability'
) {
  assert.ok(
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1,
    message
  );
}

function deepFreeze(value) {
  if (
    value &&
    typeof value === 'object' &&
    !Object.isFrozen(value)
  ) {
    Object.freeze(value);

    for (const key of Object.keys(value)) {
      deepFreeze(value[key]);
    }
  }

  return value;
}

function cloneJson(value) {
  return JSON.parse(
    JSON.stringify(value)
  );
}

function makeTrainingData() {
  const rows = [];

  /*
   * Each game has one coherent result.
   *
   * Deliberately varied sensor regimes and evaluations.
   * Draws use target=0.5 rather than a binary label.
   */

  for (
    let game = 0;
    game < 18;
    game++
  ) {
    const target =
      game % 3 === 0
        ? 0
        : game % 3 === 1
          ? 0.5
          : 1;

    const cpCenter =
      600 * (target - 0.5);

    for (
      let position = 0;
      position < 12;
      position++
    ) {
      const cp =
        cpCenter +
        (position - 6) * 35;

      const regime =
        position % 3;

      const dccSensors =
        regime === 0
          ? {
              stability: 0.95,
              volatility: 2,
              complexity: 0.05
            }
          : regime === 1
            ? {
                stability: 0.5,
                volatility: 20,
                complexity: 0.5
              }
            : {
                stability: 0.05,
                volatility: 38,
                complexity: 0.95
              };

      rows.push({
        gameId: `train-game-${game}`,
        ply: position,
        cp,
        target,
        dccSensors,
        raw: {
          cp
        },
        endEval: {
          cp,
          source: 'test'
        }
      });
    }
  }

  return rows;
}

function fitAllModels(
  trainData,
  options = FAST_FIT_OPTIONS
) {
  return {
    C0: Calibration.createBaselineModel(),

    C1: Calibration.fitTemperature(
      trainData,
      options
    ),

    C2: Calibration.fitMonotoneBins(
      trainData,
      options
    ),

    C3: Calibration.fitDccConditioned(
      trainData,
      options
    )
  };
}

function assertCalibrationResult(
  result,
  cp
) {
  assertProbability(
    result.expectedScore
  );

  assertProbability(
    result.uncertaintyLow
  );

  assertProbability(
    result.uncertaintyHigh
  );

  assert.ok(
    result.uncertaintyLow <=
    result.expectedScore
  );

  assert.ok(
    result.expectedScore <=
    result.uncertaintyHigh
  );

  assert.equal(
    result.ciLow,
    result.uncertaintyLow
  );

  assert.equal(
    result.ciHigh,
    result.uncertaintyHigh
  );

  assert.ok(
    Object.is(
      result.rawCpPreserved,
      cp
    ),
    'raw CP must be preserved exactly'
  );
}

function assertExactResult(
  result,
  cp,
  expected
) {
  assertCalibrationResult(
    result,
    cp
  );

  assert.equal(
    result.isExactMateOrTb,
    true
  );

  assert.equal(
    result.expectedScore,
    expected
  );

  assert.equal(
    result.uncertaintyLow,
    expected
  );

  assert.equal(
    result.uncertaintyHigh,
    expected
  );

  assert.equal(
    result.ciLow,
    expected
  );

  assert.equal(
    result.ciHigh,
    expected
  );
}

test(
  'R6 module exports correct version and complete API',
  () => {
    assert.equal(
      Calibration.VERSION,
      '1.0.0-calib-r6'
    );

    assert.deepEqual(
      Calibration.MODEL_IDS,
      EXPECTED_MODEL_IDS
    );

    assert.equal(
      Calibration.PRIMARY_MODEL_ID,
      'C3'
    );

    const requiredFunctions = [
      'gameLevelSplit',
      'fitTemperature',
      'fitMonotoneBins',
      'fitDccConditioned',
      'calibrateScore',
      'brierScore',
      'logLoss',
      'pairedBootstrapCI',
      'runCalibrationArena'
    ];

    for (const name of requiredFunctions) {
      assert.equal(
        typeof Calibration[name],
        'function',
        `${name} is missing`
      );
    }

    assert.ok(
      Object.isFrozen(Calibration)
    );
  }
);

test(
  'UMD browser build exposes ChessCdbWdlCalibration',
  () => {
    const source = readFileSync(
      new URL(
        '../public/chess-lab/js/8zc-cdb-wdl-calibration.js',
        import.meta.url
      ),
      'utf8'
    );

    const sandbox = vm.createContext({});

    vm.runInContext(
      source,
      sandbox,
      {
        filename:
          '8zc-cdb-wdl-calibration.js',
        timeout: 5000
      }
    );

    const browserApi =
      sandbox.ChessCdbWdlCalibration;

    assert.ok(browserApi);

    assert.equal(
      browserApi.VERSION,
      Calibration.VERSION
    );

    const result =
      browserApi.calibrateScore({
        cp: 0
      });

    assert.equal(
      result.expectedScore,
      0.5
    );

    assert.equal(
      result.rawCpPreserved,
      0
    );
  }
);

test(
  'gameLevelSplit: zero game overlap and exact position conservation',
  () => {
    const positions =
      Calibration.generateSyntheticGames(
        60,
        40,
        DEFAULT_SEED
      );

    const split =
      Calibration.gameLevelSplit(
        positions,
        0.30,
        DEFAULT_SEED
      );

    assert.equal(
      positions.length,
      2400
    );

    assert.equal(
      split.totalGames,
      60
    );

    assert.equal(
      split.trainGamesCount,
      42
    );

    assert.equal(
      split.testGamesCount,
      18
    );

    assert.equal(
      split.train.length,
      1680
    );

    assert.equal(
      split.test.length,
      720
    );

    assert.equal(
      split.overlapGames,
      0
    );

    assert.equal(
      split.train.length +
      split.test.length,
      positions.length
    );

    const trainIds = new Set(
      split.train.map(
        row => String(row.gameId)
      )
    );

    const testIds = new Set(
      split.test.map(
        row => String(row.gameId)
      )
    );

    for (const id of trainIds) {
      assert.equal(
        testIds.has(id),
        false,
        `game leaked across partitions: ${id}`
      );
    }

    const sourceRows = new Set(
      positions
    );

    const returnedRows = new Set(
      split.train.concat(
        split.test
      )
    );

    assert.equal(
      returnedRows.size,
      sourceRows.size
    );

    for (const row of sourceRows) {
      assert.ok(
        returnedRows.has(row),
        'position lost during split'
      );
    }
  }
);

test(
  'gameLevelSplit: deterministic and independent of input game order',
  () => {
    const positions =
      Calibration.generateSyntheticGames(
        20,
        10,
        DEFAULT_SEED
      );

    const a =
      Calibration.gameLevelSplit(
        positions,
        0.30,
        DEFAULT_SEED
      );

    const b =
      Calibration.gameLevelSplit(
        positions,
        0.30,
        DEFAULT_SEED
      );

    assert.deepEqual(a, b);

    const reversed =
      positions.slice().reverse();

    const c =
      Calibration.gameLevelSplit(
        reversed,
        0.30,
        DEFAULT_SEED
      );

    assert.deepEqual(
      a.trainGameIds,
      c.trainGameIds
    );

    assert.deepEqual(
      a.testGameIds,
      c.testGameIds
    );

    assert.equal(
      c.overlapGames,
      0
    );
  }
);

test(
  'gameLevelSplit: canonical numeric and string game IDs cannot leak',
  () => {
    const rows = [
      {
        gameId: 42,
        cp: 10,
        target: 0.5
      },
      {
        gameId: '42',
        cp: 20,
        target: 0.5
      },
      {
        gameId: ' 42 ',
        cp: 30,
        target: 0.5
      },
      {
        gameId: 'other-game',
        cp: -10,
        target: 0
      }
    ];

    const split =
      Calibration.gameLevelSplit(
        rows,
        0.5,
        DEFAULT_SEED
      );

    const train42 =
      split.train.filter(
        row =>
          String(row.gameId).trim() ===
          '42'
      ).length;

    const test42 =
      split.test.filter(
        row =>
          String(row.gameId).trim() ===
          '42'
      ).length;

    assert.ok(
      (
        train42 === 3 &&
        test42 === 0
      ) ||
      (
        train42 === 0 &&
        test42 === 3
      )
    );

    assert.equal(
      split.totalGames,
      2
    );

    assert.equal(
      split.overlapGames,
      0
    );
  }
);

test(
  'gameLevelSplit: rejects invalid or indivisible datasets',
  () => {
    assert.throws(
      () =>
        Calibration.gameLevelSplit(
          [],
          0.3
        ),
      /at least two/
    );

    assert.throws(
      () =>
        Calibration.gameLevelSplit([
          { gameId: 'same' },
          { gameId: 'same' }
        ]),
      /at least two/
    );

    assert.throws(
      () =>
        Calibration.gameLevelSplit([
          { gameId: null },
          { gameId: 'valid' }
        ]),
      /gameId/
    );

    assert.throws(
      () =>
        Calibration.gameLevelSplit(
          [
            { gameId: 'a' },
            { gameId: 'b' }
          ],
          0
        ),
      /testRatio/
    );

    assert.throws(
      () =>
        Calibration.gameLevelSplit(
          [
            { gameId: 'a' },
            { gameId: 'b' }
          ],
          1
        ),
      /testRatio/
    );
  }
);

test(
  'C0 preserves existing logistic expected-score function',
  () => {
    const cpValues = [
      -1000,
      -400,
      -200,
      -100,
      0,
      100,
      200,
      400,
      1000
    ];

    for (const cp of cpValues) {
      const result =
        Calibration.calibrateScore({
          cp,
          model: 'C0'
        });

      const expected = 1 / (
        1 + Math.exp(-cp * K)
      );

      approximatelyEqual(
        result.expectedScore,
        expected,
        1e-12
      );

      assertCalibrationResult(
        result,
        cp
      );

      assert.equal(
        result.isExactMateOrTb,
        false
      );

      assert.equal(
        result.uncertaintyLow,
        0
      );

      assert.equal(
        result.uncertaintyHigh,
        1
      );
    }
  }
);

test(
  'C1 temperature fitting is deterministic and strictly positive',
  () => {
    const trainData =
      makeTrainingData();

    const a =
      Calibration.fitTemperature(
        trainData,
        FAST_FIT_OPTIONS
      );

    const b =
      Calibration.fitTemperature(
        trainData,
        FAST_FIT_OPTIONS
      );

    assert.deepEqual(a, b);

    assert.equal(
      a.id,
      'C1'
    );

    assert.equal(
      a.fitted,
      true
    );

    assert.ok(
      Number.isFinite(a.temperature)
    );

    assert.ok(
      a.temperature > 0
    );

    assert.ok(
      a.inverseTemperature > 0
    );

    approximatelyEqual(
      a.temperature *
      a.inverseTemperature,
      1
    );

    assert.equal(
      a.trainGamesCount,
      18
    );

    assert.equal(
      a.trainPositionsCount,
      trainData.length
    );

    const negative =
      Calibration.calibrateScore({
        cp: -200,
        model: a
      });

    const neutral =
      Calibration.calibrateScore({
        cp: 0,
        model: a
      });

    const positive =
      Calibration.calibrateScore({
        cp: 200,
        model: a
      });

    assert.ok(
      negative.expectedScore <
      neutral.expectedScore
    );

    assert.equal(
      neutral.expectedScore,
      0.5
    );

    assert.ok(
      neutral.expectedScore <
      positive.expectedScore
    );

    approximatelyEqual(
      negative.expectedScore +
      positive.expectedScore,
      1
    );
  }
);

test(
  'C1 reduces training log loss on overconfident draw-only data',
  () => {
    const rows = [];

    for (
      let game = 0;
      game < 12;
      game++
    ) {
      for (
        let i = 0;
        i < 10;
        i++
      ) {
        rows.push({
          gameId: `draw-${game}`,
          cp:
            i % 2 === 0
              ? 1500
              : -1500,
          target: 0.5
        });
      }
    }

    const model =
      Calibration.fitTemperature(
        rows,
        FAST_FIT_OPTIONS
      );

    const targets = rows.map(
      row => row.target
    );

    const baseline = rows.map(
      row =>
        Calibration.calibrateScore({
          cp: row.cp,
          model: 'C0'
        }).expectedScore
    );

    const fitted = rows.map(
      row =>
        Calibration.calibrateScore({
          cp: row.cp,
          model
        }).expectedScore
    );

    assert.ok(
      model.temperature > 1
    );

    assert.ok(
      Calibration.logLoss(
        fitted,
        targets
      ) <
      Calibration.logLoss(
        baseline,
        targets
      )
    );

    assert.ok(
      Calibration.brierScore(
        fitted,
        targets
      ) <
      Calibration.brierScore(
        baseline,
        targets
      )
    );
  }
);

test(
  'C2 weighted PAVA pools adjacent monotonicity violations',
  () => {
    const rows = [
      {
        gameId: 'g0',
        cp: -250,
        target: 0
      },
      {
        gameId: 'g1',
        cp: -150,
        target: 1
      },
      {
        gameId: 'g2',
        cp: -150,
        target: 1
      },
      {
        gameId: 'g3',
        cp: -50,
        target: 0
      },
      {
        gameId: 'g4',
        cp: 50,
        target: 1
      }
    ];

    const model =
      Calibration.fitMonotoneBins(
        rows,
        FAST_FIT_OPTIONS
      );

    assert.equal(
      model.knots.length,
      4
    );

    approximatelyEqual(
      model.knots[0].probability,
      0
    );

    approximatelyEqual(
      model.knots[1].probability,
      2 / 3
    );

    approximatelyEqual(
      model.knots[2].probability,
      2 / 3
    );

    approximatelyEqual(
      model.knots[3].probability,
      1
    );

    assert.equal(
      model.knots[1].weight,
      2
    );

    assert.equal(
      model.knots[2].weight,
      1
    );
  }
);

test(
  'C2 final calibration is strictly monotone over all integer soft CP',
  () => {
    const trainData =
      makeTrainingData();

    const model =
      Calibration.fitMonotoneBins(
        trainData,
        FAST_FIT_OPTIONS
      );

    assert.equal(
      model.id,
      'C2'
    );

    assert.equal(
      model.fitted,
      true
    );

    for (
      let i = 1;
      i < model.knots.length;
      i++
    ) {
      assert.ok(
        model.knots[i].cp >
        model.knots[i - 1].cp
      );

      assert.ok(
        model.knots[i].probability >=
        model.knots[i - 1].probability
      );
    }

    let previous = -Infinity;

    /*
     * Exhaustive integer sweep across the complete
     * non-sentinel CP domain, including extrapolation.
     */

    for (
      let cp = -9999;
      cp <= 9999;
      cp++
    ) {
      const result =
        Calibration.calibrateScore({
          cp,
          model
        });

      assertCalibrationResult(
        result,
        cp
      );

      assert.equal(
        result.isExactMateOrTb,
        false
      );

      assert.ok(
        result.expectedScore >
        previous,
        `C2 strict monotonicity violation at CP=${cp}`
      );

      previous =
        result.expectedScore;
    }
  }
);

test(
  'C2 remains strictly monotone even with one constant PAVA bin',
  () => {
    const rows = [
      {
        gameId: 'a',
        cp: 0,
        target: 0.5
      },
      {
        gameId: 'b',
        cp: 0,
        target: 0.5
      },
      {
        gameId: 'c',
        cp: 0,
        target: 0.5
      }
    ];

    const model =
      Calibration.fitMonotoneBins(
        rows,
        FAST_FIT_OPTIONS
      );

    assert.equal(
      model.knots.length,
      1
    );

    const a =
      Calibration.calibrateScore({
        cp: -1,
        model
      });

    const b =
      Calibration.calibrateScore({
        cp: 0,
        model
      });

    const c =
      Calibration.calibrateScore({
        cp: 1,
        model
      });

    assert.ok(
      a.expectedScore <
      b.expectedScore
    );

    assert.ok(
      b.expectedScore <
      c.expectedScore
    );
  }
);

test(
  'DCC normalization matches raw volatility CP contract',
  () => {
    const raw = {
      stability: 0.8,
      volatility: 20,
      complexity: 0.3,
      tunnel: true,
      recovery: 120,
      floor: -40
    };

    const before = cloneJson(raw);

    deepFreeze(raw);

    const normalized =
      Calibration.normalizeDccSensors(
        raw
      );

    approximatelyEqual(
      normalized.stability,
      0.8
    );

    approximatelyEqual(
      normalized.volatility,
      0.5
    );

    approximatelyEqual(
      normalized.complexity,
      0.3
    );

    approximatelyEqual(
      normalized.risk,
      (
        0.2 + 0.5 + 0.3
      ) / 3
    );

    assert.equal(
      normalized.missingCount,
      0
    );

    assert.deepEqual(
      raw,
      before
    );

    assert.notEqual(
      raw,
      normalized
    );

    const explicitNormalized =
      Calibration.normalizeDccSensors({
        stability: 0.8,
        volatilityNormalized: 0.5,
        complexity: 0.3
      });

    approximatelyEqual(
      explicitNormalized.risk,
      normalized.risk
    );
  }
);

test(
  'DCC normalization handles missing and out-of-range values without mutation',
  () => {
    const defaults =
      Calibration.normalizeDccSensors(
        null
      );

    assert.equal(
      defaults.stability,
      0.5
    );

    assert.equal(
      defaults.volatility,
      0.25
    );

    assert.equal(
      defaults.complexity,
      0.4
    );

    assert.equal(
      defaults.missingCount,
      3
    );

    const extreme =
      Calibration.normalizeDccSensors({
        stability: -5,
        volatility: 400,
        complexity: 10
      });

    assert.equal(
      extreme.stability,
      0
    );

    assert.equal(
      extreme.volatility,
      1
    );

    assert.equal(
      extreme.complexity,
      1
    );

    assert.equal(
      extreme.risk,
      1
    );
  }
);

test(
  'C3 learns context-dependent temperatures from training data',
  () => {
    const rows = [];

    const lowRisk = {
      stability: 1,
      volatility: 0,
      complexity: 0
    };

    const highRisk = {
      stability: 0,
      volatility: 40,
      complexity: 1
    };

    /*
     * Low-risk positions strongly support CP sign.
     * High-risk positions are draw-dominated despite
     * large absolute CP.
     *
     * Distinct games are used for independent regimes.
     */

    for (
      let game = 0;
      game < 18;
      game++
    ) {
      const sign =
        game % 2 === 0 ? 1 : -1;

      for (
        let i = 0;
        i < 8;
        i++
      ) {
        rows.push({
          gameId: `low-${game}`,
          cp: sign * (600 + i * 10),
          target:
            sign > 0 ? 1 : 0,
          dccSensors: lowRisk
        });

        rows.push({
          gameId: `high-${game}`,
          cp: sign * (600 + i * 10),
          target: 0.5,
          dccSensors: highRisk
        });
      }
    }

    const model =
      Calibration.fitDccConditioned(
        rows,
        {
          bootstrapIterations: 64,
          seed: DEFAULT_SEED
        }
      );

    assert.equal(
      model.id,
      'C3'
    );

    assert.equal(
      model.bins.length,
      3
    );

    assert.equal(
      model.bins[0].fallbackToGlobal,
      false
    );

    assert.equal(
      model.bins[1].fallbackToGlobal,
      true
    );

    assert.equal(
      model.bins[2].fallbackToGlobal,
      false
    );

    assert.ok(
      model.bins[2].temperature >
      model.bins[0].temperature
    );

    const low =
      Calibration.calibrateScore({
        cp: 600,
        dccSensors: lowRisk,
        model
      });

    const high =
      Calibration.calibrateScore({
        cp: 600,
        dccSensors: highRisk,
        model
      });

    assertCalibrationResult(
      low,
      600
    );

    assertCalibrationResult(
      high,
      600
    );

    assert.ok(
      low.expectedScore >
      high.expectedScore
    );

    assert.ok(
      high.expectedScore > 0.5
    );

    assert.ok(
      high.expectedScore < 0.55
    );

    assert.equal(
      model.bootstrapSamples.length,
      64
    );
  }
);

test(
  'C3 missing all sensors falls back to global temperature and conservative uncertainty',
  () => {
    const model =
      Calibration.fitDccConditioned(
        makeTrainingData(),
        {
          bootstrapIterations: 32,
          seed: DEFAULT_SEED
        }
      );

    const cp = 150;

    const result =
      Calibration.calibrateScore({
        cp,
        dccSensors: {},
        model
      });

    const expected = 1 / (
      1 + Math.exp(
        -K * cp *
        model.globalInverseTemperature
      )
    );

    approximatelyEqual(
      result.expectedScore,
      expected
    );

    assert.equal(
      result.uncertaintyLow,
      0
    );

    assert.equal(
      result.uncertaintyHigh,
      1
    );

    assertCalibrationResult(
      result,
      cp
    );
  }
);

test(
  'C1/C2/C3 uncertainty fits are deterministic training-game bootstraps',
  () => {
    const rows =
      makeTrainingData();

    const options = {
      bootstrapIterations: 32,
      seed: DEFAULT_SEED
    };

    const a = fitAllModels(
      rows,
      options
    );

    const b = fitAllModels(
      rows,
      options
    );

    for (const id of ['C1', 'C2', 'C3']) {
      assert.deepEqual(
        a[id],
        b[id]
      );

      assert.equal(
        a[id].bootstrapSamples.length,
        32
      );

      const result =
        Calibration.calibrateScore({
          cp: 175,
          dccSensors: {
            stability: 0.6,
            volatility: 15,
            complexity: 0.5
          },
          model: a[id]
        });

      assertCalibrationResult(
        result,
        175
      );

      assert.equal(
        result.isExactMateOrTb,
        false
      );
    }
  }
);

test(
  'Mate/TB CP sentinel protection is exact for every model',
  () => {
    const models = fitAllModels(
      makeTrainingData()
    );

    const positive = [
      10000,
      10001,
      11000,
      20000,
      32000,
      999999
    ];

    const negative = positive.map(
      cp => -cp
    );

    let checked = 0;
    let preserved = 0;

    for (const id of EXPECTED_MODEL_IDS) {
      const model = models[id];

      for (const cp of positive) {
        checked++;

        const result =
          Calibration.calibrateScore({
            cp,
            model,
            dccSensors: {
              stability: 0,
              volatility: 400,
              complexity: 1
            }
          });

        assertExactResult(
          result,
          cp,
          1
        );

        preserved++;
      }

      for (const cp of negative) {
        checked++;

        const result =
          Calibration.calibrateScore({
            cp,
            model,
            dccSensors: {
              stability: 0,
              volatility: 400,
              complexity: 1
            }
          });

        assertExactResult(
          result,
          cp,
          0
        );

        preserved++;
      }
    }

    assert.equal(
      checked,
      48
    );

    assert.equal(
      preserved,
      checked
    );

    assert.equal(
      preserved / checked,
      1
    );
  }
);

test(
  'Explicit signed mate and tablebase win/draw/loss bypass all calibration',
  () => {
    const models = fitAllModels(
      makeTrainingData()
    );

    const fixtures = [
      {
        input: {
          cp: 50,
          mate: 5
        },
        expected: 1
      },
      {
        input: {
          cp: -50,
          mate: -5
        },
        expected: 0
      },
      {
        input: {
          cp: 0,
          tablebase: 0
        },
        expected: 0.5
      },
      {
        input: {
          cp: 200,
          tablebase: 1
        },
        expected: 1
      },
      {
        input: {
          cp: -200,
          tablebase: -1
        },
        expected: 0
      },
      {
        input: {
          cp: null,
          tablebase: {
            verified: true,
            outcome: 0
          }
        },
        expected: 0.5
      },
      {
        input: {
          cp: undefined,
          mate: 7
        },
        expected: 1
      },
      {
        input: {
          cp: 10000,
          tablebase: {
            verified: true,
            outcome: 0
          }
        },
        expected: 0.5
      },
      {
        input: {
          cp: -10000,
          mate: -3,
          tablebase: {
            verified: true,
            outcome: 1
          }
        },
        expected: 1
      },
      {
        input: {
          cp: 10000,
          mate: 3,
          tbOutcome: -1
        },
        expected: 0
      }
    ];

    for (const id of EXPECTED_MODEL_IDS) {
      for (const fixture of fixtures) {
        const input = {
          cp: fixture.input.cp,
          mate: fixture.input.mate,
          tablebase:
            fixture.input.tablebase,
          tbOutcome:
            fixture.input.tbOutcome,
          model: models[id]
        };

        const result =
          Calibration.calibrateScore(
            input
          );

        assertExactResult(
          result,
          input.cp,
          fixture.expected
        );
      }
    }
  }
);

test(
  'Exact outcome protection is independent of model availability',
  () => {
    const positive =
      Calibration.calibrateScore({
        cp: 10000,
        model: {
          id: 'invalid-model'
        }
      });

    const draw =
      Calibration.calibrateScore({
        cp: -10000,
        tablebase: 0,
        model: {
          id: 'invalid-model'
        }
      });

    assertExactResult(
      positive,
      10000,
      1
    );

    assertExactResult(
      draw,
      -10000,
      0.5
    );

    assert.throws(
      () =>
        Calibration.calibrateScore({
          cp: 100,
          model: {
            id: 'invalid-model'
          }
        }),
      /valid calibration model/
    );
  }
);

test(
  'Soft CP immediately below exact sentinel remains soft',
  () => {
    const models = fitAllModels(
      makeTrainingData()
    );

    for (const id of EXPECTED_MODEL_IDS) {
      for (const cp of [-9999, 9999]) {
        const result =
          Calibration.calibrateScore({
            cp,
            model: models[id]
          });

        assertCalibrationResult(
          result,
          cp
        );

        assert.equal(
          result.isExactMateOrTb,
          false
        );

        assert.ok(
          result.expectedScore > 0
        );

        assert.ok(
          result.expectedScore < 1
        );
      }
    }
  }
);

test(
  'Unverified or contradictory explicit tablebase information fails closed',
  () => {
    assert.throws(
      () =>
        Calibration.calibrateScore({
          cp: 20,
          tablebase: true
        }),
      /verified explicit outcome/
    );

    assert.throws(
      () =>
        Calibration.calibrateScore({
          cp: 20,
          tablebase: {
            verified: false,
            outcome: 1
          }
        }),
      /verified explicit outcome/
    );

    assert.throws(
      () =>
        Calibration.calibrateScore({
          cp: 20,
          tablebase: {
            verified: true,
            outcome: 2
          }
        }),
      /invalid verified tablebase/
    );

    assert.throws(
      () =>
        Calibration.calibrateScore({
          cp: 20,
          tablebase: 1,
          tbOutcome: -1
        }),
      /conflicting tablebase/
    );
  }
);

test(
  'Exact positions are excluded from all empirical soft fits',
  () => {
    const rows =
      makeTrainingData();

    rows.push({
      gameId: 'exact-win',
      cp: 10000,

      // A theoretical win can differ from
      // the realized played-game outcome.
      target: 0
    });

    rows.push({
      gameId: 'exact-loss',
      cp: -10000,
      target: 1
    });

    rows.push({
      gameId: 'exact-draw',
      cp: 0,
      target: 1,
      tablebase: 0
    });

    const models = fitAllModels(rows);

    for (const id of ['C1', 'C2', 'C3']) {
      assert.equal(
        models[id].excludedExactPositions,
        3
      );

      assert.equal(
        models[id].trainPositionsCount,
        rows.length - 3
      );

      assert.equal(
        models[id].trainGamesCount,
        18
      );
    }
  }
);

test(
  'Raw/DCC/EndEval remain deeply unchanged during fitting and inference',
  () => {
    const trainData =
      makeTrainingData();

    const trainBefore =
      cloneJson(trainData);

    deepFreeze(trainData);

    const models =
      fitAllModels(trainData);

    assert.deepEqual(
      trainData,
      trainBefore
    );

    const raw = {
      cp: 147,
      mate: null,
      engine: 'test-engine',
      depth: 24,
      pv: ['e2e4', 'e7e5']
    };

    const dccSensors = {
      stability: 0.82,
      volatility: 13,
      complexity: 0.44,
      tunnel: false,
      recovery: 31,
      floor: -72
    };

    const endEval = {
      cp: 139,
      result: null,
      method: 'EndEval'
    };

    const input = {
      cp: raw.cp,
      raw,
      dccSensors,
      endEval
    };

    const before = cloneJson(input);

    deepFreeze(input);

    for (const id of EXPECTED_MODEL_IDS) {
      const model = models[id];

      const modelBefore =
        cloneJson(model);

      deepFreeze(model);

      const request = Object.assign(
        {},
        input,
        { model }
      );

      deepFreeze(request);

      const result =
        Calibration.calibrateScore(
          request
        );

      assertCalibrationResult(
        result,
        raw.cp
      );

      assert.equal(
        result.rawCpPreserved,
        147
      );

      assert.deepEqual(
        input,
        before
      );

      assert.deepEqual(
        raw,
        before.raw
      );

      assert.deepEqual(
        dccSensors,
        before.dccSensors
      );

      assert.deepEqual(
        endEval,
        before.endEval
      );

      assert.deepEqual(
        model,
        modelBefore
      );
    }
  }
);

test(
  'Calibration preserves signed negative zero in raw CP',
  () => {
    const result =
      Calibration.calibrateScore({
        cp: -0
      });

    assert.equal(
      result.expectedScore,
      0.5
    );

    assert.ok(
      Object.is(
        result.rawCpPreserved,
        -0
      )
    );
  }
);

test(
  'Metric implementations match analytical Brier and log-loss examples',
  () => {
    approximatelyEqual(
      Calibration.brierScore(
        [0, 0.5, 1],
        [0, 0.5, 1]
      ),
      0
    );

    approximatelyEqual(
      Calibration.brierScore(
        [1, 0, 0.5],
        [0, 1, 0.5]
      ),
      2 / 3
    );

    approximatelyEqual(
      Calibration.brierScore(
        [0.25, 0.75],
        [0, 1]
      ),
      0.0625
    );

    approximatelyEqual(
      Calibration.logLoss(
        [0.5, 0.5, 0.5],
        [0, 0.5, 1]
      ),
      Math.log(2)
    );

    approximatelyEqual(
      Calibration.logLoss(
        [0, 1],
        [0, 1]
      ),
      0
    );

    const wrongExactLoss =
      Calibration.logLoss(
        [0, 1],
        [1, 0]
      );

    assert.ok(
      Number.isFinite(wrongExactLoss)
    );

    assert.ok(
      wrongExactLoss > 20
    );
  }
);

test(
  'Metric implementations reject malformed arrays and targets',
  () => {
    for (
      const metric of [
        Calibration.brierScore,
        Calibration.logLoss
      ]
    ) {
      assert.throws(
        () => metric([], []),
        /equal nonempty/
      );

      assert.throws(
        () =>
          metric(
            [0.5],
            [0, 1]
          ),
        /equal nonempty/
      );

      assert.throws(
        () =>
          metric(
            [1.01],
            [1]
          ),
        /prediction/
      );

      assert.throws(
        () =>
          metric(
            [NaN],
            [0]
          ),
        /prediction/
      );

      assert.throws(
        () =>
          metric(
            [0.5],
            [0.25]
          ),
        /target/
      );
    }
  }
);

test(
  'pairedBootstrapCI is deterministic under identical seed',
  () => {
    const diffs = [
      0.02,
      0.04,
      0.03,
      0.01,
      0.08,
      0.05,
      0.03,
      0.07,
      0.02,
      0.06
    ];

    const before = diffs.slice();

    deepFreeze(diffs);

    const a =
      Calibration.pairedBootstrapCI(
        diffs,
        1000,
        DEFAULT_SEED
      );

    const b =
      Calibration.pairedBootstrapCI(
        diffs,
        1000,
        DEFAULT_SEED
      );

    assert.deepEqual(a, b);

    assert.deepEqual(
      diffs,
      before
    );

    assert.ok(
      a.low > 0
    );

    assert.ok(
      a.high >= a.low
    );

    approximatelyEqual(
      a.mean,
      diffs.reduce(
        (sum, x) => sum + x,
        0
      ) / diffs.length
    );

    assert.equal(
      a.iterations,
      1000
    );

    assert.equal(
      a.confidenceLevel,
      0.95
    );

    assert.equal(
      a.samplingUnits,
      diffs.length
    );
  }
);

test(
  'pairedBootstrapCI yields exact zero interval under paired null',
  () => {
    const ci =
      Calibration.pairedBootstrapCI(
        new Array(20).fill(0),
        1000,
        DEFAULT_SEED
      );

    assert.equal(ci.low, 0);
    assert.equal(ci.high, 0);
    assert.equal(ci.mean, 0);
  }
);

test(
  'pairedBootstrapCI keeps negative improvement correctly negative',
  () => {
    const ci =
      Calibration.pairedBootstrapCI(
        [
          -0.02,
          -0.04,
          -0.03,
          -0.01,
          -0.08
        ],
        1000,
        DEFAULT_SEED
      );

    assert.ok(
      ci.high < 0
    );

    assert.ok(
      ci.low <= ci.high
    );

    assert.ok(
      ci.mean < 0
    );
  }
);

test(
  'pairedBootstrapCI handles unequal game lengths using weighted complete-game clusters',
  () => {
    const gameDiffs = [
      {
        sum: 0.5,
        count: 5
      },
      {
        sum: 3.0,
        count: 20
      },
      {
        sum: -0.2,
        count: 10
      },
      {
        sum: 1.2,
        count: 15
      }
    ];

    const before =
      cloneJson(gameDiffs);

    deepFreeze(gameDiffs);

    const a =
      Calibration.pairedBootstrapCI(
        gameDiffs,
        1000,
        DEFAULT_SEED
      );

    const b =
      Calibration.pairedBootstrapCI(
        gameDiffs,
        1000,
        DEFAULT_SEED
      );

    assert.deepEqual(a, b);

    assert.deepEqual(
      gameDiffs,
      before
    );

    approximatelyEqual(
      a.mean,
      (
        0.5 + 3.0 - 0.2 + 1.2
      ) / (
        5 + 20 + 10 + 15
      )
    );

    assert.equal(
      a.samplingMode,
      'game_cluster_weighted'
    );

    assert.equal(
      a.samplingUnits,
      4
    );

    assert.equal(
      a.observations,
      50
    );

    assert.ok(
      a.low <= a.high
    );
  }
);

test(
  'Synthetic fixture generation is deterministic and game outcomes are coherent',
  () => {
    const a =
      Calibration.generateSyntheticGames(
        60,
        40,
        DEFAULT_SEED
      );

    const b =
      Calibration.generateSyntheticGames(
        60,
        40,
        DEFAULT_SEED
      );

    assert.deepEqual(a, b);

    assert.equal(
      a.length,
      2400
    );

    const whiteResults = new Map();

    const gameCounts = new Map();

    for (const row of a) {
      const whiteTarget =
        row.sideToMove === 'white'
          ? row.target
          : 1 - row.target;

      if (
        whiteResults.has(row.gameId)
      ) {
        assert.equal(
          whiteResults.get(
            row.gameId
          ),
          whiteTarget,
          'incoherent result within synthetic game'
        );
      } else {
        whiteResults.set(
          row.gameId,
          whiteTarget
        );
      }

      gameCounts.set(
        row.gameId,
        (
          gameCounts.get(
            row.gameId
          ) || 0
        ) + 1
      );
    }

    assert.equal(
      whiteResults.size,
      60
    );

    for (
      const count of gameCounts.values()
    ) {
      assert.equal(count, 40);
    }
  }
);

test(
  'Fitted models remain independent of changes to held-out test labels',
  () => {
    const positions =
      Calibration.generateSyntheticGames(
        30,
        20,
        DEFAULT_SEED
      );

    const split =
      Calibration.gameLevelSplit(
        positions,
        0.30,
        DEFAULT_SEED
      );

    const beforeModels =
      fitAllModels(
        split.train,
        {
          bootstrapIterations: 24,
          seed: DEFAULT_SEED
        }
      );

    for (const row of split.test) {
      row.target =
        row.target === 0.5
          ? 1
          : 1 - row.target;
    }

    const afterModels =
      fitAllModels(
        split.train,
        {
          bootstrapIterations: 24,
          seed: DEFAULT_SEED
        }
      );

    assert.deepEqual(
      beforeModels,
      afterModels
    );
  }
);

test(
  'Invalid soft CP and missing outcome labels are rejected',
  () => {
    for (
      const cp of [
        NaN,
        Infinity,
        -Infinity,
        null,
        undefined,
        '100'
      ]
    ) {
      assert.throws(
        () =>
          Calibration.calibrateScore({
            cp
          }),
        /finite CP/
      );
    }

    assert.throws(
      () =>
        Calibration.fitTemperature([
          {
            gameId: 'a',
            cp: 100
          }
        ]),
      /target/
    );

    assert.throws(
      () =>
        Calibration.fitMonotoneBins([
          {
            cp: 100,
            target: 1
          }
        ]),
      /gameId/
    );

    assert.throws(
      () =>
        Calibration.fitDccConditioned([
          {
            gameId: 'a',
            cp: 10000,
            target: 1
          }
        ]),
      /no soft training/
    );
  }
);

/*
 * ------------------------------------------------------
 * FULL DEFAULT R4 ACCEPTANCE ARENA
 * ------------------------------------------------------
 *
 * Share one deterministic arena result between related
 * tests to avoid unnecessarily repeating bootstrap fits.
 *
 * The result is not mocked and no threshold is bypassed.
 */

let defaultArenaResult;

function getDefaultArenaResult() {
  if (defaultArenaResult === undefined) {
    defaultArenaResult =
      Calibration.runCalibrationArena({
        gamesCount: 60,
        positionsPerGame: 40,
        seed: DEFAULT_SEED
      });
  }

  return defaultArenaResult;
}

test(
  'R4 Arena: 2400 positions, 60 games, zero game-level leakage',
  () => {
    const result =
      getDefaultArenaResult();

    assert.equal(
      result.version,
      '1.0.0-calib-r6'
    );

    assert.equal(
      result.totalPositions,
      2400
    );

    assert.equal(
      result.totalGames,
      60
    );

    assert.equal(
      result.trainGames,
      42
    );

    assert.equal(
      result.testGames,
      18
    );

    assert.equal(
      result.trainPositions,
      1680
    );

    assert.equal(
      result.testPositions,
      720
    );

    assert.equal(
      result.testSoftPositions,
      684
    );

    assert.equal(
      result.testExactPositions,
      36
    );

    assert.equal(
      result.overlapGames,
      0
    );

    assert.equal(
      result.trainPositions +
      result.testPositions,
      result.totalPositions
    );

    const trainIds = new Set(
      result.trainGameIds
    );

    for (const id of result.testGameIds) {
      assert.equal(
        trainIds.has(id),
        false
      );
    }

    assert.equal(
      result.datasetType,
      'synthetic_stress_fixture'
    );

    assert.equal(
      result.synthetic,
      true
    );

    assert.equal(
      result.bootstrapMethod,
      'paired_complete_game_cluster_percentile'
    );
  }
);

test(
  'R4 Arena: all four models have complete finite held-out metrics',
  () => {
    const result =
      getDefaultArenaResult();

    assert.deepEqual(
      Object.keys(result.metrics).sort(),
      EXPECTED_MODEL_IDS
    );

    assert.equal(
      result.ranking.length,
      4
    );

    for (const id of EXPECTED_MODEL_IDS) {
      const metrics =
        result.metrics[id];

      assert.equal(
        metrics.modelId,
        id
      );

      assertProbability(
        metrics.brierScore
      );

      assert.ok(
        Number.isFinite(
          metrics.logLoss
        )
      );

      assert.ok(
        metrics.logLoss >= 0
      );

      assertProbability(
        metrics.softBrierScore
      );

      assert.ok(
        Number.isFinite(
          metrics.softLogLoss
        )
      );

      assert.equal(
        metrics.testPositionsCount,
        720
      );

      assert.equal(
        metrics.testGamesCount,
        18
      );

      assertProbability(
        metrics.meanUncertaintyWidth
      );

      assertProbability(
        metrics.meanSoftUncertaintyWidth
      );

      assert.ok(
        Number.isFinite(
          metrics.relativeBrierImprovementVsC0
        )
      );

      assert.ok(
        Number.isFinite(
          metrics.pairedCI95.low
        )
      );

      assert.ok(
        Number.isFinite(
          metrics.pairedCI95.high
        )
      );

      assert.equal(
        metrics.pairedCI95.iterations,
        1000
      );

      assert.equal(
        metrics.pairedCI95.samplingUnits,
        18
      );

      assert.equal(
        metrics.pairedCI95.observations,
        720
      );

      assert.equal(
        metrics.pairedCI95.samplingMode,
        'game_cluster_weighted'
      );

      approximatelyEqual(
        metrics.pairedCI95.mean,
        result.metrics.C0.brierScore -
        metrics.brierScore
      );
    }

    assert.equal(
      result.metrics.C0
        .relativeBrierImprovementVsC0,
      0
    );

    assert.equal(
      result.metrics.C0.pairedCI95.low,
      0
    );

    assert.equal(
      result.metrics.C0.pairedCI95.high,
      0
    );

    for (
      let i = 1;
      i < result.ranking.length;
      i++
    ) {
      const previous =
        result.metrics[
          result.ranking[i - 1]
        ];

      const current =
        result.metrics[
          result.ranking[i]
        ];

      assert.ok(
        previous.brierScore <=
        current.brierScore
      );
    }
  }
);

test(
  'R4 Arena: C1/C2/C3 fitted only on soft training positions',
  () => {
    const result =
      getDefaultArenaResult();

    for (const id of ['C1', 'C2', 'C3']) {
      const model =
        result.models[id];

      assert.equal(
        model.trainGamesCount,
        42
      );

      assert.equal(
        model.excludedExactPositions,
        84
      );

      assert.equal(
        model.trainPositionsCount,
        1596
      );

      assert.equal(
        model.trainPositionsCount +
        model.excludedExactPositions,
        result.trainPositions
      );

      assert.equal(
        model.bootstrapSamples.length,
        result.fitBootstrapIterations
      );
    }
  }
);

test(
  'R4 Arena: exact mate/TB preservation is 100 percent',
  () => {
    const result =
      getDefaultArenaResult();

    assert.ok(
      result.exactProtection.checked > 0
    );

    /*
     * 120 exact dataset positions and
     * 15 independent boundary fixtures,
     * checked against all four models.
     */

    assert.equal(
      result.exactProtection.checked,
      (120 + 15) * 4
    );

    assert.equal(
      result.exactProtection.failed,
      0
    );

    assert.deepEqual(
      result.exactProtection.failures,
      []
    );

    assert.equal(
      result.exactProtection.preserved,
      result.exactProtection.checked
    );

    assert.equal(
      result.mateTbPreservationRate,
      1
    );

    assert.equal(
      result.mateTbPreservationPercent,
      100
    );

    assert.equal(
      result.exactProtection.passed,
      true
    );

    assert.equal(
      result.gates
        .exactMateTablebasePreservation,
      true
    );
  }
);

test(
  'R4 Arena GO: predeclared C3 improves Brier by at least 5% with positive paired 95% CI',
  t => {
    const result =
      getDefaultArenaResult();

    const baseline =
      result.metrics.C0;

    const candidate =
      result.metrics.C3;

    const measuredRelativeImprovement = (
      baseline.brierScore -
      candidate.brierScore
    ) / baseline.brierScore;

    approximatelyEqual(
      measuredRelativeImprovement,
      candidate
        .relativeBrierImprovementVsC0
    );

    assert.equal(
      result.primaryModelId,
      'C3'
    );

    assert.ok(
      result.totalPositions >= 2000,
      'R4 minimum position count not met'
    );

    assert.equal(
      result.overlapGames,
      0,
      'R4 game-level leakage gate failed'
    );

    assert.ok(
      candidate.brierScore <
      baseline.brierScore,
      'C3 did not improve Brier score'
    );

    assert.ok(
      measuredRelativeImprovement >=
      0.05,
      'R4 relative improvement below 5%: ' +
      (
        100 *
        measuredRelativeImprovement
      ).toFixed(6) +
      '%'
    );

    assert.ok(
      candidate.pairedCI95.low > 0,
      'R4 paired CI is not strictly positive: ' +
      JSON.stringify(
        candidate.pairedCI95
      )
    );

    assert.equal(
      candidate.improvementGatePassed,
      true
    );

    assert.equal(
      result.mateTbPreservationPercent,
      100
    );

    assert.equal(
      result.rawDccEndEvalUnchanged,
      true
    );

    for (
      const [gate, passed] of
      Object.entries(result.gates)
    ) {
      assert.equal(
        passed,
        true,
        `R4 gate failed: ${gate}`
      );
    }

    assert.equal(
      result.goPassed,
      true,
      JSON.stringify(
        result.gates
      )
    );

    assert.equal(
      result.verdict,
      'GO_MECHANISM_TEST_ONLY'
    );

    t.diagnostic(
      'Dataset: ' +
      result.datasetType
    );

    t.diagnostic(
      'Train/test games: ' +
      result.trainGames +
      '/' +
      result.testGames
    );

    for (const id of EXPECTED_MODEL_IDS) {
      const metrics =
        result.metrics[id];

      t.diagnostic(
        id +
        ' | Brier=' +
        metrics.brierScore.toFixed(8) +
        ' | LogLoss=' +
        metrics.logLoss.toFixed(8) +
        ' | Relative improvement=' +
        metrics
          .relativeBrierImprovementPercent
          .toFixed(4) +
        '% | Paired95%CI=[' +
        metrics.pairedCI95.low.toFixed(8) +
        ', ' +
        metrics.pairedCI95.high.toFixed(8) +
        ']'
      );
    }

    t.diagnostic(
      'Exact preservation: ' +
      result.exactProtection.preserved +
      '/' +
      result.exactProtection.checked
    );

    t.diagnostic(
      'Synthetic GO only; production GO remains false.'
    );
  }
);

test(
  'R4 Arena: complete report is deterministic with the same seed',
  () => {
    const a =
      getDefaultArenaResult();

    const b =
      Calibration.runCalibrationArena({
        gamesCount: 60,
        positionsPerGame: 40,
        seed: DEFAULT_SEED
      });

    assert.deepEqual(
      a,
      b
    );
  }
);

test(
  'R4 Arena STOP: fewer than 2000 positions cannot pass',
  () => {
    const result =
      Calibration.runCalibrationArena({
        gamesCount: 10,
        positionsPerGame: 20,
        seed: DEFAULT_SEED,
        fitBootstrapIterations: 0
      });

    assert.equal(
      result.totalPositions,
      200
    );

    assert.equal(
      result.gates.minimumPositions,
      false
    );

    assert.equal(
      result.goPassed,
      false
    );

    assert.equal(
      result.verdict,
      'STOP'
    );

    assert.equal(
      result.productionGoPassed,
      false
    );
  }
);

test(
  'R4 Arena STOP: zero baseline Brier cannot fabricate relative improvement',
  () => {
    const positions = [];

    for (
      let game = 0;
      game < 60;
      game++
    ) {
      for (
        let ply = 0;
        ply < 40;
        ply++
      ) {
        positions.push({
          gameId: `null-game-${game}`,
          ply,
          cp: 0,
          target: 0.5,
          dccSensors: {
            stability: 0.5,
            volatility: 20,
            complexity: 0.5
          },
          raw: {
            cp: 0
          },
          endEval: {
            cp: 0
          }
        });
      }
    }

    deepFreeze(positions);

    const result =
      Calibration.runCalibrationArena({
        positions,
        seed: DEFAULT_SEED,
        fitBootstrapIterations: 0
      });

    assert.equal(
      result.totalPositions,
      2400
    );

    assert.equal(
      result.synthetic,
      false
    );

    assert.equal(
      result.datasetType,
      'externally_supplied_unverified'
    );

    assert.equal(
      result.metrics.C0.brierScore,
      0
    );

    assert.equal(
      result.metrics.C3.brierScore,
      0
    );

    assert.equal(
      result.metrics.C3
        .relativeBrierImprovementVsC0,
      0
    );

    assert.equal(
      result.metrics.C3.pairedCI95.low,
      0
    );

    assert.equal(
      result.gates.nonzeroBaselineBrier,
      false
    );

    assert.equal(
      result.gates
        .minimumRelativeBrierImprovement,
      false
    );

    assert.equal(
      result.gates.positivePaired95CI,
      false
    );

    assert.equal(
      result.rawDccEndEvalUnchanged,
      true
    );

    assert.equal(
      result.goPassed,
      false
    );

    assert.equal(
      result.productionGoPassed,
      false
    );
  }
);

test(
  'Arena does not mutate externally supplied Raw/DCC/EndEval evidence',
  () => {
    const positions =
      Calibration.generateSyntheticGames(
        12,
        12,
        DEFAULT_SEED
      );

    const before =
      cloneJson(positions);

    deepFreeze(positions);

    const result =
      Calibration.runCalibrationArena({
        positions,
        seed: DEFAULT_SEED,
        fitBootstrapIterations: 0
      });

    assert.deepEqual(
      positions,
      before
    );

    assert.equal(
      result.rawDccEndEvalUnchanged,
      true
    );

    assert.equal(
      result.gates
        .rawDccEndEvalUnchanged,
      true
    );

    assert.equal(
      result.productionGoPassed,
      false
    );
  }
);

test(
  'Production safety: synthetic GO never activates production calibration',
  () => {
    const result =
      getDefaultArenaResult();

    assert.equal(
      result.goPassed,
      true
    );

    assert.equal(
      result.productionGoPassed,
      false
    );

    assert.ok(
      result.productionBlockers.includes(
        'REAL_GAME_DATA_PROVENANCE_REQUIRED'
      )
    );

    assert.ok(
      result.productionBlockers.includes(
        'INDEPENDENT_REAL_GAME_VALIDATION_REQUIRED'
      )
    );

    assert.ok(
      result.productionBlockers.includes(
        'UNCERTAINTY_COVERAGE_VALIDATION_REQUIRED'
      )
    );

    assert.ok(
      result.productionBlockers.includes(
        'PRODUCTION_AUTHORIZATION_REQUIRED'
      )
    );

    assert.equal(
      result.synthetic,
      true
    );

    assert.equal(
      result.verdict,
      'GO_MECHANISM_TEST_ONLY'
    );
  }
);
