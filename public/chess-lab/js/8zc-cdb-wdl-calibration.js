/* public/chess-lab/js/8zc-cdb-wdl-calibration.js
 *
 * ChessDCC / BD × AI Lab / MDL×DCC
 * R6 — Krog 4 — CDB-to-WDL Calibration Arena
 *
 * VERSION: 1.0.0-calib-r6
 *
 * Additive, deterministic, dependency-free UMD module.
 *
 * Integration references checked against GitHub main:
 *   8zc-adaptive-arbitration.js
 *   Blob: c1d4ac50bb0c02f46c3d88695577bd7bdf448fea
 *
 *   8zc-shadow-arbitration.js
 *   Blob: d8a3d72f8f0423d5b865ab204829a2b424a24540
 *
 * INVARIANTS:
 * - Raw CP is never modified.
 * - DCC sensors are never modified.
 * - EndEval is never modified or used as an outcome label.
 * - No engine calls, network, storage or UI side effects.
 * - All fitted parameters originate exclusively from training games.
 * - Evaluation bootstrap resamples complete games.
 * - Exact mate/tablebase evaluations bypass calibration.
 * - Production activation is explicitly disabled.
 *
 * STATISTICAL CONTRACT:
 * expectedScore = P(win) + 0.5 * P(draw).
 * This is not a win-only probability or a complete WDL distribution.
 *
 * Training row:
 * {
 *   gameId: "game-001",
 *   cp: 120,
 *   target: 1 | 0.5 | 0,
 *   mate: null,
 *   tablebase: null,
 *   dccSensors: {
 *     stability: 0.8,
 *     volatility: 12,  // RAW centipawns
 *     complexity: 0.4
 *   }
 * }
 *
 * CP, target, mate and tablebase must share the same perspective.
 * For side-to-move CP, convert the game result to side-to-move
 * before supplying the row.
 *
 * Sensor normalization follows the verified shadow module:
 * volatility / 40, clipped to [0,1].
 *
 * For explicitly normalized volatility, supply:
 * dccSensors.volatilityNormalized = value in [0,1].
 *
 * C1/C2/C3 uncertainty intervals are approximate percentile
 * bootstrap confidence intervals for the fitted expected score.
 * They are NOT guaranteed prediction intervals for game outcomes.
 *
 * C0 has no fitted empirical uncertainty model: [0,1] is returned.
 *
 * The default arena uses synthetic draw-heavy, overconfident-CP
 * stress fixtures. Its GO establishes a mechanism-test result,
 * not empirical ChessDCC calibration on real chess games.
 *
 * Real positions may be supplied through options.positions.
 *
 * Verification scope:
 * Existing arbitration and sensor-normalization contracts checked.
 * Synthetic temperature/GO mechanism separately sanity-checked.
 * Full module and accompanying Node test suite require execution.
 * No repository write, live deployment or production GO performed.
 */
(function (root, factory) {
  'use strict';

  if (
    typeof module === 'object' &&
    module &&
    module.exports
  ) {
    module.exports = factory();
  } else {
    root.ChessCdbWdlCalibration = factory();
  }
}(
  typeof globalThis !== 'undefined' ? globalThis : this,
  function () {
    'use strict';

    const VERSION = '1.0.0-calib-r6';

    const DEFAULT_SEED = 20261214;
    const DEFAULT_TEST_RATIO = 0.30;
    const DEFAULT_BOOTSTRAP_ITERATIONS = 1000;

    const FIT_BOOTSTRAP_ITERATIONS = 128;

    const K = Math.log(10) / 400;
    const EPS = 1e-9;

    const EXACT_CP_THRESHOLD = 10000;
    const MIN_ARENA_POSITIONS = 2000;
    const MIN_RELATIVE_BRIER_IMPROVEMENT = 0.05;

    const MIN_INVERSE_TEMPERATURE = 0.005;
    const MAX_INVERSE_TEMPERATURE = 4.0;

    const TEMPERATURE_FIT_STEPS = 40;

    const MONOTONE_BIN_WIDTH_CP = 100;
    const STRICT_MONOTONE_BLEND = 0.001;

    const DCC_RISK_BINS = 3;
    const MIN_CONDITIONED_GAMES = 4;

    const MODEL_IDS = Object.freeze([
      'C0',
      'C1',
      'C2',
      'C3'
    ]);

    // C3 is the predeclared primary comparison.
    // C1/C2 are reported as secondary comparisons.
    // No test-set winner selection is used for the GO gate.
    const PRIMARY_MODEL_ID = 'C3';

    const clamp = (x, lo, hi) =>
      Math.max(lo, Math.min(hi, x));

    const clamp01 = x =>
      clamp(x, 0, 1);

    const finite = x =>
      typeof x === 'number' &&
      Number.isFinite(x);

    const lexical = (a, b) =>
      a < b ? -1 : a > b ? 1 : 0;

    function integer(
      value,
      name,
      min,
      max = Number.MAX_SAFE_INTEGER
    ) {
      if (
        !Number.isSafeInteger(value) ||
        value < min ||
        value > max
      ) {
        throw new RangeError(
          name + ' out of range'
        );
      }

      return value;
    }

    function mean(values) {
      if (!values.length) {
        throw new RangeError(
          'cannot calculate mean of empty array'
        );
      }

      let sum = 0;

      for (const value of values) {
        sum += value;
      }

      return sum / values.length;
    }

    function mulberry32(seed = DEFAULT_SEED) {
      let state = integer(
        seed,
        'seed',
        0,
        0xffffffff
      ) >>> 0;

      return function () {
        state = (
          state + 0x6D2B79F5
        ) >>> 0;

        let t = Math.imul(
          state ^ (state >>> 15),
          state | 1
        );

        t ^= t + Math.imul(
          t ^ (t >>> 7),
          t | 61
        );

        return (
          (t ^ (t >>> 14)) >>> 0
        ) / 4294967296;
      };
    }

    function shuffleInPlace(values, rng) {
      for (
        let i = values.length - 1;
        i > 0;
        i--
      ) {
        const j = Math.floor(
          rng() * (i + 1)
        );

        const temp = values[i];

        values[i] = values[j];
        values[j] = temp;
      }

      return values;
    }

    function quantileSorted(values, probability) {
      if (!values.length) {
        throw new RangeError(
          'empty quantile sample'
        );
      }

      const index = clamp01(
        probability
      ) * (values.length - 1);

      const lo = Math.floor(index);
      const hi = Math.ceil(index);

      return values[lo] +
        (values[hi] - values[lo]) *
        (index - lo);
    }

    function logistic(z) {
      if (!finite(z)) {
        throw new TypeError(
          'finite logistic argument required'
        );
      }

      if (z >= 0) {
        return 1 / (
          1 + Math.exp(-z)
        );
      }

      const ez = Math.exp(z);

      return ez / (1 + ez);
    }

    function softProbability(z) {
      return clamp(
        logistic(z),
        EPS,
        1 - EPS
      );
    }

    function validateProbability(value, name) {
      if (
        !finite(value) ||
        value < 0 ||
        value > 1
      ) {
        throw new RangeError(
          name + ' must be in [0,1]'
        );
      }

      return value;
    }

    function validateTarget(target) {
      if (
        target !== 0 &&
        target !== 0.5 &&
        target !== 1
      ) {
        throw new RangeError(
          'target must be 0, 0.5 or 1'
        );
      }

      return target;
    }

    function getTarget(row) {
      if (
        !row ||
        typeof row !== 'object'
      ) {
        throw new TypeError(
          'invalid training row'
        );
      }

      return validateTarget(row.target);
    }

    function canonicalGameId(gameId) {
      if (
        typeof gameId === 'string' &&
        gameId.trim().length > 0
      ) {
        return gameId.trim();
      }

      if (Number.isSafeInteger(gameId)) {
        return String(gameId);
      }

      throw new TypeError(
        'nonempty gameId required'
      );
    }

    function groupByGame(positions) {
      if (!Array.isArray(positions)) {
        throw new TypeError(
          'positions must be an array'
        );
      }

      const groups = new Map();

      for (const row of positions) {
        if (
          !row ||
          typeof row !== 'object'
        ) {
          throw new TypeError(
            'invalid position'
          );
        }

        const id = canonicalGameId(
          row.gameId
        );

        if (!groups.has(id)) {
          groups.set(id, []);
        }

        groups.get(id).push(row);
      }

      return groups;
    }

    /*
     * --------------------------------------------------
     * GAME-LEVEL TRAIN / TEST SPLIT
     * --------------------------------------------------
     *
     * A game is indivisible.
     * IDs are canonicalized so numeric 42 and string "42"
     * cannot accidentally enter different subsets.
     *
     * Sorting IDs before the seeded shuffle makes game
     * assignment independent of input row ordering.
     */

    function gameLevelSplit(
      positions,
      testRatio = DEFAULT_TEST_RATIO,
      seed = DEFAULT_SEED
    ) {
      if (
        !finite(testRatio) ||
        testRatio <= 0 ||
        testRatio >= 1
      ) {
        throw new RangeError(
          'testRatio must be strictly between 0 and 1'
        );
      }

      const groups = groupByGame(
        positions
      );

      const gameIds = Array.from(
        groups.keys()
      ).sort(lexical);

      if (gameIds.length < 2) {
        throw new RangeError(
          'at least two distinct games required'
        );
      }

      const rng = mulberry32(seed);

      shuffleInPlace(gameIds, rng);

      const testGamesCount = clamp(
        Math.round(
          gameIds.length * testRatio
        ),
        1,
        gameIds.length - 1
      );

      const testGameIds = gameIds.slice(
        0,
        testGamesCount
      );

      const trainGameIds = gameIds.slice(
        testGamesCount
      );

      const trainSet = new Set(
        trainGameIds
      );

      const testSet = new Set(
        testGameIds
      );

      const train = [];
      const test = [];

      for (const row of positions) {
        const id = canonicalGameId(
          row.gameId
        );

        if (testSet.has(id)) {
          test.push(row);
        } else if (trainSet.has(id)) {
          train.push(row);
        } else {
          throw new Error(
            'unassigned game'
          );
        }
      }

      let overlapGames = 0;

      for (const id of trainSet) {
        if (testSet.has(id)) {
          overlapGames++;
        }
      }

      if (overlapGames !== 0) {
        throw new Error(
          'game-level leakage detected'
        );
      }

      if (
        train.length + test.length !==
        positions.length
      ) {
        throw new Error(
          'split position conservation failed'
        );
      }

      return {
        train,
        test,
        trainGameIds,
        testGameIds,
        overlapGames,
        totalGames: gameIds.length,
        trainGamesCount: trainGameIds.length,
        testGamesCount: testGameIds.length,
        trainPositionsCount: train.length,
        testPositionsCount: test.length,
        requestedTestRatio: testRatio,
        actualGameTestRatio:
          testGameIds.length / gameIds.length,
        seed
      };
    }

    /*
     * --------------------------------------------------
     * EXACT MATE / TABLEBASE PROTECTION
     * --------------------------------------------------
     *
     * Precedence matches existing arbitration:
     *
     *   verified tablebase
     *   explicit mate
     *   signed CP sentinel
     *   calibrated soft evaluation
     *
     * Numeric tablebase outcome: -1 / 0 / +1.
     * Numeric input is assumed verified by the caller.
     *
     * Object tablebase outcome:
     *   { verified: true, outcome: -1 | 0 | 1 }
     *
     * Explicit mate:
     *   signed nonzero integer, same perspective as CP.
     *
     * mate=0 is treated as absent for compatibility with
     * callers using zero as their no-mate sentinel.
     * Terminal UCI "mate 0" must be converted by the caller
     * to the correct signed CP sentinel or exact outcome.
     */

    function parseTablebaseOutcome(input) {
      const tablebase = input.tablebase;

      if (
        input.tbOutcome !== undefined &&
        input.tbOutcome !== null
      ) {
        if (
          ![-1, 0, 1].includes(
            input.tbOutcome
          )
        ) {
          throw new RangeError(
            'invalid tbOutcome'
          );
        }

        if (
          tablebase !== undefined &&
          tablebase !== null &&
          tablebase !== false &&
          tablebase !== true
        ) {
          const second = parseTablebaseOutcome({
            tablebase
          });

          if (
            second !== null &&
            second !== input.tbOutcome
          ) {
            throw new Error(
              'conflicting tablebase outcomes'
            );
          }
        }

        return input.tbOutcome;
      }

      if (
        tablebase === undefined ||
        tablebase === null ||
        tablebase === false
      ) {
        return null;
      }

      if ([-1, 0, 1].includes(tablebase)) {
        return tablebase;
      }

      if (tablebase === 'win') return 1;
      if (tablebase === 'draw') return 0;
      if (tablebase === 'loss') return -1;

      if (
        typeof tablebase === 'object' &&
        tablebase.verified === true
      ) {
        if (
          ![-1, 0, 1].includes(
            tablebase.outcome
          )
        ) {
          throw new RangeError(
            'invalid verified tablebase outcome'
          );
        }

        return tablebase.outcome;
      }

      throw new TypeError(
        'tablebase requires a verified explicit outcome'
      );
    }

    function exactOutcome(input) {
      if (
        !input ||
        typeof input !== 'object'
      ) {
        throw new TypeError(
          'calibration input required'
        );
      }

      const tb = parseTablebaseOutcome(
        input
      );

      if (tb !== null) {
        return {
          score: (tb + 1) / 2,
          source: 'tablebase'
        };
      }

      const mate = input.mate;

      if (
        mate !== undefined &&
        mate !== null &&
        mate !== false &&
        mate !== 0
      ) {
        if (
          !Number.isSafeInteger(mate)
        ) {
          throw new TypeError(
            'mate must be a signed integer'
          );
        }

        return {
          score: mate > 0 ? 1 : 0,
          source: 'mate'
        };
      }

      if (finite(input.cp)) {
        if (
          input.cp >= EXACT_CP_THRESHOLD
        ) {
          return {
            score: 1,
            source: 'cp_sentinel'
          };
        }

        if (
          input.cp <= -EXACT_CP_THRESHOLD
        ) {
          return {
            score: 0,
            source: 'cp_sentinel'
          };
        }
      }

      return null;
    }

    /*
     * --------------------------------------------------
     * DCC SENSOR ADAPTER
     * --------------------------------------------------
     *
     * This function creates a fresh derived object.
     * Original DCC values are never overwritten.
     *
     * Missing sensor defaults follow the shadow module.
     *
     * risk = mean(
     *   1 - stability,
     *   normalized volatility,
     *   complexity
     * )
     */

    function normalizeDccSensors(dccSensors) {
      const source =
        dccSensors &&
        typeof dccSensors === 'object'
          ? dccSensors
          : {};

      const stability = finite(
        source.stability
      )
        ? clamp01(source.stability)
        : 0.5;

      const volatility = finite(
        source.volatilityNormalized
      )
        ? clamp01(
            source.volatilityNormalized
          )
        : finite(source.volatility)
          ? clamp01(
              source.volatility / 40
            )
          : 0.25;

      const complexity = finite(
        source.complexity
      )
        ? clamp01(source.complexity)
        : 0.4;

      const missingCount =
        Number(!finite(source.stability)) +
        Number(
          !finite(source.volatility) &&
          !finite(source.volatilityNormalized)
        ) +
        Number(!finite(source.complexity));

      const risk = clamp01(
        (
          1 - stability +
          volatility +
          complexity
        ) / 3
      );

      return {
        stability,
        volatility,
        complexity,
        risk,
        missingCount
      };
    }

    function riskBin(risk) {
      return Math.min(
        DCC_RISK_BINS - 1,
        Math.floor(
          clamp01(risk) * DCC_RISK_BINS
        )
      );
    }

    /*
     * --------------------------------------------------
     * TRAINING DATA PREPARATION
     * --------------------------------------------------
     *
     * Exact theoretical evaluations are excluded from
     * fitting the soft calibration models.
     *
     * Actual played-game outcomes need not equal a
     * theoretical tablebase or mate outcome.
     * The exact-evaluation contract has priority.
     */

    function prepareTrainingData(trainData) {
      if (
        !Array.isArray(trainData) ||
        trainData.length === 0
      ) {
        throw new TypeError(
          'nonempty training array required'
        );
      }

      const rows = [];

      let excludedExactPositions = 0;

      for (const row of trainData) {
        const target = getTarget(row);

        const gameId = canonicalGameId(
          row.gameId
        );

        if (exactOutcome(row)) {
          excludedExactPositions++;
          continue;
        }

        if (!finite(row.cp)) {
          throw new TypeError(
            'finite CP required for soft training row'
          );
        }

        const sensors = normalizeDccSensors(
          row.dccSensors
        );

        rows.push({
          gameId,
          cp: row.cp,
          x: K * row.cp,
          target,
          risk: sensors.risk,
          riskBin: riskBin(sensors.risk),
          missingCount: sensors.missingCount
        });
      }

      if (!rows.length) {
        throw new RangeError(
          'no soft training positions'
        );
      }

      return {
        rows,
        excludedExactPositions,
        sourcePositionsCount:
          trainData.length
      };
    }

    function countGames(rows) {
      const ids = new Set();

      for (const row of rows) {
        ids.add(row.gameId);
      }

      return ids.size;
    }

    /*
     * --------------------------------------------------
     * FITTING UNCERTAINTY
     * --------------------------------------------------
     *
     * Bootstrap only complete training games.
     * The test partition is never accepted by this
     * function unless the caller explicitly violates
     * the external training-data contract.
     *
     * Duplicate sampled games remain duplicate clusters
     * in the resampled training dataset.
     */

    function bootstrapFits(
      rows,
      fitFunction,
      iterations,
      seed
    ) {
      integer(
        iterations,
        'fit bootstrap iterations',
        0,
        10000
      );

      const rng = mulberry32(seed);

      const grouped = groupByGame(rows);

      const ids = Array.from(
        grouped.keys()
      ).sort(lexical);

      if (
        iterations === 0 ||
        ids.length < 2
      ) {
        return [];
      }

      const groups = ids.map(
        id => grouped.get(id)
      );

      const results = [];

      for (
        let b = 0;
        b < iterations;
        b++
      ) {
        const sample = [];

        for (
          let g = 0;
          g < groups.length;
          g++
        ) {
          const chosen = groups[
            Math.floor(
              rng() * groups.length
            )
          ];

          for (const row of chosen) {
            sample.push(row);
          }
        }

        results.push(
          fitFunction(sample)
        );
      }

      return results;
    }

    /*
     * --------------------------------------------------
     * C0 — FIXED LOGISTIC BASELINE
     * --------------------------------------------------
     *
     * P = 1 / (1 + exp(-cp * ln(10) / 400))
     *
     * EPS clipping matches current ChessArbitration.
     */

    function baselineExpectedScore(cp) {
      if (!finite(cp)) {
        throw new TypeError(
          'finite CP required'
        );
      }

      if (cp >= EXACT_CP_THRESHOLD) {
        return 1;
      }

      if (cp <= -EXACT_CP_THRESHOLD) {
        return 0;
      }

      return softProbability(
        K * cp
      );
    }

    function createBaselineModel() {
      return {
        id: 'C0',
        type: 'fixed_logistic',
        version: VERSION,
        temperature: 1,
        inverseTemperature: 1,
        fitted: false,
        bootstrapSamples: [],
        uncertaintyMethod:
          'unavailable_without_empirical_fit'
      };
    }

    /*
     * --------------------------------------------------
     * C1 — TEMPERATURE LOGISTIC CALIBRATION
     * --------------------------------------------------
     *
     * P = sigmoid(K * CP * beta)
     * beta = 1 / T
     *
     * beta > 0 preserves monotonicity.
     *
     * Minimize fractional-target Bernoulli log loss:
     *
     * L(beta) =
     *   mean(-y*log(p) - (1-y)*log(1-p))
     *
     * dL/dbeta =
     *   mean(x * (sigmoid(x*beta) - y))
     *
     * This objective is convex in beta.
     * Deterministic bounded bisection is sufficient.
     */

    function fitInverseTemperature(rows) {
      if (!rows.length) {
        throw new RangeError(
          'empty temperature training data'
        );
      }

      let information = 0;

      for (const row of rows) {
        information += row.x * row.x;
      }

      if (information === 0) {
        return 1;
      }

      function derivative(beta) {
        let sum = 0;

        for (const row of rows) {
          sum += row.x * (
            logistic(row.x * beta) -
            row.target
          );
        }

        return sum / rows.length;
      }

      let low = MIN_INVERSE_TEMPERATURE;
      let high = MAX_INVERSE_TEMPERATURE;

      if (derivative(low) >= 0) {
        return low;
      }

      if (derivative(high) <= 0) {
        return high;
      }

      for (
        let i = 0;
        i < TEMPERATURE_FIT_STEPS;
        i++
      ) {
        const mid = (
          low + high
        ) / 2;

        const gradient = derivative(mid);

        if (gradient > 0) {
          high = mid;
        } else {
          low = mid;
        }
      }

      return (low + high) / 2;
    }

    function fitTemperature(
      trainData,
      options = {}
    ) {
      const {
        bootstrapIterations =
          FIT_BOOTSTRAP_ITERATIONS,
        seed = DEFAULT_SEED
      } = options;

      const prepared = prepareTrainingData(
        trainData
      );

      const rows = prepared.rows;

      const inverseTemperature =
        fitInverseTemperature(rows);

      const bootstrapSamples =
        bootstrapFits(
          rows,
          fitInverseTemperature,
          bootstrapIterations,
          seed
        );

      return {
        id: 'C1',
        type: 'temperature_logistic',
        version: VERSION,
        fitted: true,
        inverseTemperature,
        temperature:
          1 / inverseTemperature,
        trainPositionsCount: rows.length,
        trainGamesCount: countGames(rows),
        excludedExactPositions:
          prepared.excludedExactPositions,
        bootstrapSamples,
        uncertaintyMethod:
          'training_game_cluster_percentile_bootstrap'
      };
    }

    /*
     * --------------------------------------------------
     * C2 — MONOTONE BINNED PAVA
     * --------------------------------------------------
     *
     * 1. Aggregate observations into fixed 100 CP bins.
     * 2. Compute weighted empirical target means.
     * 3. Apply weighted Pool Adjacent Violators Algorithm.
     * 4. Interpolate between monotone knots.
     * 5. Blend with a small strictly increasing linear
     *    component to remove flat PAVA plateaus.
     *
     * PAVA itself is nondecreasing. The final blend is
     * strictly increasing over the soft CP domain.
     *
     * Mate/tablebase sentinels remain outside the fit.
     */

    function fitPavaKnots(rows) {
      if (!rows.length) {
        throw new RangeError(
          'empty PAVA training data'
        );
      }

      const bins = new Map();

      for (const row of rows) {
        const binId = Math.floor(
          row.cp / MONOTONE_BIN_WIDTH_CP
        );

        let bin = bins.get(binId);

        if (!bin) {
          bin = {
            binId,
            weight: 0,
            sumCp: 0,
            sumTarget: 0
          };

          bins.set(binId, bin);
        }

        bin.weight++;
        bin.sumCp += row.cp;
        bin.sumTarget += row.target;
      }

      const sorted = Array.from(
        bins.values()
      ).sort(
        (a, b) => a.binId - b.binId
      );

      const points = sorted.map(bin => ({
        cp: bin.sumCp / bin.weight,
        weight: bin.weight,
        targetMean:
          bin.sumTarget / bin.weight
      }));

      const blocks = [];

      for (
        let i = 0;
        i < points.length;
        i++
      ) {
        const point = points[i];

        blocks.push({
          start: i,
          end: i,
          weight: point.weight,
          sum:
            point.targetMean *
            point.weight,
          value: point.targetMean
        });

        while (blocks.length >= 2) {
          const right =
            blocks[blocks.length - 1];

          const left =
            blocks[blocks.length - 2];

          if (left.value <= right.value) {
            break;
          }

          blocks.pop();
          blocks.pop();

          const weight =
            left.weight + right.weight;

          const sum =
            left.sum + right.sum;

          blocks.push({
            start: left.start,
            end: right.end,
            weight,
            sum,
            value: sum / weight
          });
        }
      }

      const knots = new Array(
        points.length
      );

      for (const block of blocks) {
        for (
          let i = block.start;
          i <= block.end;
          i++
        ) {
          knots[i] = {
            cp: points[i].cp,
            probability:
              clamp01(block.value),
            weight: points[i].weight
          };
        }
      }

      return knots;
    }

    function interpolateMonotone(
      cp,
      knots
    ) {
      if (
        !Array.isArray(knots) ||
        knots.length === 0
      ) {
        throw new TypeError(
          'nonempty PAVA knots required'
        );
      }

      if (cp <= knots[0].cp) {
        return knots[0].probability;
      }

      const last = knots.length - 1;

      if (cp >= knots[last].cp) {
        return knots[last].probability;
      }

      let low = 0;
      let high = last;

      while (high - low > 1) {
        const mid = Math.floor(
          (low + high) / 2
        );

        if (knots[mid].cp <= cp) {
          low = mid;
        } else {
          high = mid;
        }
      }

      const left = knots[low];
      const right = knots[high];

      const distance =
        right.cp - left.cp;

      if (!(distance > 0)) {
        throw new Error(
          'non-increasing PAVA knot coordinates'
        );
      }

      const fraction = (
        cp - left.cp
      ) / distance;

      return left.probability +
        fraction * (
          right.probability -
          left.probability
        );
    }

    function strictMonotonePrediction(
      cp,
      knots
    ) {
      const isotonic =
        interpolateMonotone(
          cp,
          knots
        );

      const strictlyIncreasing = (
        cp + EXACT_CP_THRESHOLD
      ) / (
        2 * EXACT_CP_THRESHOLD
      );

      return (
        1 - STRICT_MONOTONE_BLEND
      ) * isotonic +
        STRICT_MONOTONE_BLEND *
        strictlyIncreasing;
    }

    function fitMonotoneBins(
      trainData,
      options = {}
    ) {
      const {
        bootstrapIterations =
          FIT_BOOTSTRAP_ITERATIONS,
        seed = DEFAULT_SEED
      } = options;

      const prepared = prepareTrainingData(
        trainData
      );

      const rows = prepared.rows;

      const knots = fitPavaKnots(rows);

      const bootstrapSamples =
        bootstrapFits(
          rows,
          fitPavaKnots,
          bootstrapIterations,
          seed
        );

      return {
        id: 'C2',
        type: 'strict_monotone_binned_pava',
        version: VERSION,
        fitted: true,
        binWidthCp:
          MONOTONE_BIN_WIDTH_CP,
        strictMonotoneBlend:
          STRICT_MONOTONE_BLEND,
        knots,
        trainPositionsCount:
          rows.length,
        trainGamesCount:
          countGames(rows),
        excludedExactPositions:
          prepared.excludedExactPositions,
        bootstrapSamples,
        uncertaintyMethod:
          'training_game_cluster_percentile_bootstrap'
      };
    }

    /*
     * --------------------------------------------------
     * C3 — DCC-CONDITIONED TEMPERATURE CALIBRATION
     * --------------------------------------------------
     *
     * Fixed, predeclared risk intervals:
     *
     * low:    [0, 1/3)
     * medium: [1/3, 2/3)
     * high:   [2/3, 1]
     *
     * Each interval gets its own fitted temperature.
     * Sparse intervals fall back to the global fit.
     *
     * Missing all three sensors also uses the global fit.
     *
     * The learned temperature is not forced to increase
     * with risk: the observed training data determines
     * the relationship.
     *
     * This prevents a predetermined DCC effect from
     * being misrepresented as empirical evidence.
     */

    function fitConditionedParameters(rows) {
      const globalInverseTemperature =
        fitInverseTemperature(rows);

      const buckets = Array.from(
        { length: DCC_RISK_BINS },
        () => []
      );

      for (const row of rows) {
        if (row.missingCount < 3) {
          buckets[row.riskBin].push(row);
        }
      }

      const conditionedBins =
        buckets.map((bucket, index) => {
          const games = countGames(
            bucket
          );

          const supported =
            games >= MIN_CONDITIONED_GAMES;

          const inverseTemperature =
            supported
              ? fitInverseTemperature(
                  bucket
                )
              : globalInverseTemperature;

          return {
            index,
            riskLow:
              index / DCC_RISK_BINS,
            riskHigh:
              (index + 1) /
              DCC_RISK_BINS,
            positionsCount:
              bucket.length,
            gamesCount: games,
            fallbackToGlobal:
              !supported,
            inverseTemperature,
            temperature:
              1 / inverseTemperature
          };
        });

      return {
        globalInverseTemperature,
        globalTemperature:
          1 / globalInverseTemperature,
        bins: conditionedBins
      };
    }

    function fitDccConditioned(
      trainData,
      options = {}
    ) {
      const {
        bootstrapIterations =
          FIT_BOOTSTRAP_ITERATIONS,
        seed = DEFAULT_SEED
      } = options;

      const prepared = prepareTrainingData(
        trainData
      );

      const rows = prepared.rows;

      const parameters =
        fitConditionedParameters(rows);

      const bootstrapSamples =
        bootstrapFits(
          rows,
          fitConditionedParameters,
          bootstrapIterations,
          seed
        );

      return {
        id: 'C3',
        type: 'dcc_conditioned_temperature',
        version: VERSION,
        fitted: true,
        globalInverseTemperature:
          parameters.globalInverseTemperature,
        globalTemperature:
          parameters.globalTemperature,
        bins: parameters.bins,
        riskBinCount: DCC_RISK_BINS,
        minConditionedGames:
          MIN_CONDITIONED_GAMES,
        trainPositionsCount:
          rows.length,
        trainGamesCount:
          countGames(rows),
        excludedExactPositions:
          prepared.excludedExactPositions,
        bootstrapSamples,
        uncertaintyMethod:
          'dcc_conditioned_training_game_cluster_bootstrap'
      };
    }

    function conditionedInverseTemperature(
      parameters,
      sensors
    ) {
      if (sensors.missingCount === 3) {
        return parameters
          .globalInverseTemperature;
      }

      const bin = parameters.bins[
        riskBin(sensors.risk)
      ];

      if (!bin) {
        throw new Error(
          'missing conditioned temperature bin'
        );
      }

      return bin.inverseTemperature;
    }

    /*
     * --------------------------------------------------
     * CALIBRATION INFERENCE
     * --------------------------------------------------
     */

    function resolveModel(model) {
      if (
        model === undefined ||
        model === null ||
        model === 'C0'
      ) {
        return createBaselineModel();
      }

      if (
        !model ||
        typeof model !== 'object' ||
        !MODEL_IDS.includes(model.id)
      ) {
        throw new TypeError(
          'valid calibration model required'
        );
      }

      if (
        model.id !== 'C0' &&
        model.fitted !== true
      ) {
        throw new Error(
          'calibration model has not been fitted'
        );
      }

      return model;
    }

    function predictSoft(
      cp,
      sensors,
      model
    ) {
      switch (model.id) {
        case 'C0':
          return baselineExpectedScore(
            cp
          );

        case 'C1':
          return softProbability(
            K * cp *
            model.inverseTemperature
          );

        case 'C2':
          return strictMonotonePrediction(
            cp,
            model.knots
          );

        case 'C3':
          return softProbability(
            K * cp *
            conditionedInverseTemperature(
              model,
              sensors
            )
          );

        default:
          throw new RangeError(
            'unknown calibration model'
          );
      }
    }

    function predictBootstrapSample(
      cp,
      sensors,
      modelId,
      sample
    ) {
      switch (modelId) {
        case 'C1':
          return softProbability(
            K * cp * sample
          );

        case 'C2':
          return strictMonotonePrediction(
            cp,
            sample
          );

        case 'C3':
          return softProbability(
            K * cp *
            conditionedInverseTemperature(
              sample,
              sensors
            )
          );

        default:
          throw new RangeError(
            'model has no bootstrap fit'
          );
      }
    }

    function scoreUncertainty(
      cp,
      sensors,
      model,
      expectedScore
    ) {
      const samples =
        model.bootstrapSamples;

      if (
        model.id === 'C0' ||
        !Array.isArray(samples) ||
        samples.length < 20
      ) {
        return {
          low: 0,
          high: 1,
          method:
            'insufficient_empirical_uncertainty'
        };
      }

      const predictions = samples.map(
        sample =>
          predictBootstrapSample(
            cp,
            sensors,
            model.id,
            sample
          )
      );

      predictions.sort(
        (a, b) => a - b
      );

      let low = quantileSorted(
        predictions,
        0.025
      );

      let high = quantileSorted(
        predictions,
        0.975
      );

      /*
       * Return a band containing the full-data fitted
       * point estimate even under bootstrap skew.
       */

      low = Math.min(
        low,
        expectedScore
      );

      high = Math.max(
        high,
        expectedScore
      );

      /*
       * Missing sensors broaden the C3 band toward
       * the conservative [0,1] envelope.
       *
       * This is a declared conservative adjustment,
       * not an empirically validated coverage guarantee.
       */

      if (
        model.id === 'C3' &&
        sensors.missingCount > 0
      ) {
        const fraction =
          sensors.missingCount / 3;

        low *= 1 - fraction;

        high += (
          1 - high
        ) * fraction;
      }

      return {
        low: clamp01(low),
        high: clamp01(high),
        method:
          model.uncertaintyMethod
      };
    }

    function calibrateScore(input) {
      if (
        !input ||
        typeof input !== 'object'
      ) {
        throw new TypeError(
          'calibration input required'
        );
      }

      const cp = input.cp;

      /*
       * Exact outcomes bypass all fitted parameters,
       * model validation and DCC normalization.
       */

      const exact = exactOutcome(
        input
      );

      if (exact) {
        return {
          expectedScore: exact.score,
          uncertaintyLow: exact.score,
          uncertaintyHigh: exact.score,
          ciLow: exact.score,
          ciHigh: exact.score,
          isExactMateOrTb: true,
          exactSource: exact.source,
          rawCpPreserved: cp,
          uncertaintyMethod:
            'exact_outcome'
        };
      }

      if (!finite(cp)) {
        throw new TypeError(
          'finite CP required for soft calibration'
        );
      }

      const model = resolveModel(
        input.model
      );

      const sensors = normalizeDccSensors(
        input.dccSensors
      );

      const expectedScore =
        predictSoft(
          cp,
          sensors,
          model
        );

      validateProbability(
        expectedScore,
        'expectedScore'
      );

      const interval = scoreUncertainty(
        cp,
        sensors,
        model,
        expectedScore
      );

      return {
        expectedScore,
        uncertaintyLow:
          interval.low,
        uncertaintyHigh:
          interval.high,
        ciLow: interval.low,
        ciHigh: interval.high,
        isExactMateOrTb: false,
        exactSource: null,
        rawCpPreserved: cp,
        modelId: model.id,
        uncertaintyMethod:
          interval.method
      };
    }

    /*
     * --------------------------------------------------
     * EVALUATION METRICS
     * --------------------------------------------------
     *
     * Brier score here is squared error of expected score:
     *
     *   mean((prediction - target)^2)
     *
     * Fractional-target log loss:
     *
     *   mean(-y*ln(p) - (1-y)*ln(1-p))
     *
     * These are scalar expected-score metrics, not
     * multiclass WDL Brier or categorical log loss.
     */

    function validateMetricInputs(
      preds,
      targets
    ) {
      if (
        !Array.isArray(preds) ||
        !Array.isArray(targets) ||
        preds.length === 0 ||
        preds.length !== targets.length
      ) {
        throw new TypeError(
          'equal nonempty prediction and target arrays required'
        );
      }

      for (
        let i = 0;
        i < preds.length;
        i++
      ) {
        validateProbability(
          preds[i],
          'prediction'
        );

        validateTarget(
          targets[i]
        );
      }
    }

    function brierScore(preds, targets) {
      validateMetricInputs(
        preds,
        targets
      );

      let sum = 0;

      for (
        let i = 0;
        i < preds.length;
        i++
      ) {
        const error =
          preds[i] - targets[i];

        sum += error * error;
      }

      return sum / preds.length;
    }

    function logLoss(preds, targets) {
      validateMetricInputs(
        preds,
        targets
      );

      let sum = 0;

      for (
        let i = 0;
        i < preds.length;
        i++
      ) {
        const rawP = preds[i];
        const target = targets[i];

        if (
          (rawP === 1 && target === 1) ||
          (rawP === 0 && target === 0)
        ) {
          continue;
        }

        const p = clamp(
          rawP,
          EPS,
          1 - EPS
        );

        sum -=
          target * Math.log(p) +
          (1 - target) *
          Math.log1p(-p);
      }

      return sum / preds.length;
    }

    /*
     * --------------------------------------------------
     * PAIRED 95% BOOTSTRAP CONFIDENCE INTERVAL
     * --------------------------------------------------
     *
     * Difference orientation:
     *
     *   baselineLoss - candidateLoss
     *
     * Positive values favor the candidate.
     *
     * Input modes:
     *
     *   number[]
     *     One independent difference per sampling unit.
     *
     *   { sum, count }[]
     *     One aggregate per complete game.
     *
     * The weighted form handles unequal game lengths
     * without breaking within-game dependence.
     */

    function pairedBootstrapCI(
      diffs,
      iterations =
        DEFAULT_BOOTSTRAP_ITERATIONS,
      seed = DEFAULT_SEED
    ) {
      if (
        !Array.isArray(diffs) ||
        diffs.length === 0
      ) {
        throw new TypeError(
          'nonempty paired differences required'
        );
      }

      integer(
        iterations,
        'iterations',
        1,
        1000000
      );

      const numericMode =
        typeof diffs[0] === 'number';

      const units = diffs.map(
        value => {
          if (numericMode) {
            if (!finite(value)) {
              throw new TypeError(
                'finite differences required'
              );
            }

            return {
              sum: value,
              count: 1
            };
          }

          if (
            !value ||
            typeof value !== 'object' ||
            !finite(value.sum) ||
            !Number.isSafeInteger(value.count) ||
            value.count <= 0
          ) {
            throw new TypeError(
              'invalid game bootstrap aggregate'
            );
          }

          return {
            sum: value.sum,
            count: value.count
          };
        }
      );

      const rng = mulberry32(seed);

      let observedSum = 0;
      let observedCount = 0;

      for (const unit of units) {
        observedSum += unit.sum;
        observedCount += unit.count;
      }

      const samples = new Array(
        iterations
      );

      for (
        let b = 0;
        b < iterations;
        b++
      ) {
        let sum = 0;
        let count = 0;

        for (
          let i = 0;
          i < units.length;
          i++
        ) {
          const unit = units[
            Math.floor(
              rng() * units.length
            )
          ];

          sum += unit.sum;
          count += unit.count;
        }

        samples[b] = sum / count;
      }

      samples.sort(
        (a, b) => a - b
      );

      return {
        low: quantileSorted(
          samples,
          0.025
        ),
        high: quantileSorted(
          samples,
          0.975
        ),
        mean:
          observedSum /
          observedCount,
        confidenceLevel: 0.95,
        iterations,
        seed,
        samplingUnits:
          units.length,
        observations:
          observedCount,
        samplingMode: numericMode
          ? 'independent_units'
          : 'game_cluster_weighted'
      };
    }

    function aggregatePairedGameDiffs(
      rows,
      baselinePredictions,
      candidatePredictions,
      targets
    ) {
      if (
        rows.length !==
          baselinePredictions.length ||
        rows.length !==
          candidatePredictions.length ||
        rows.length !== targets.length
      ) {
        throw new Error(
          'paired evaluation length mismatch'
        );
      }

      const grouped = new Map();

      for (
        let i = 0;
        i < rows.length;
        i++
      ) {
        const id = canonicalGameId(
          rows[i].gameId
        );

        let aggregate = grouped.get(id);

        if (!aggregate) {
          aggregate = {
            sum: 0,
            count: 0
          };

          grouped.set(
            id,
            aggregate
          );
        }

        const y = targets[i];

        const e0 =
          baselinePredictions[i] - y;

        const e1 =
          candidatePredictions[i] - y;

        aggregate.sum +=
          e0 * e0 - e1 * e1;

        aggregate.count++;
      }

      const ids = Array.from(
        grouped.keys()
      ).sort(lexical);

      return ids.map(
        id => grouped.get(id)
      );
    }

    /*
     * --------------------------------------------------
     * SYNTHETIC STRESS FIXTURE GENERATOR
     * --------------------------------------------------
     *
     * Intentionally difficult calibration regime:
     *
     * - One coherent realized result per complete game.
     * - 80% conditional draw probability.
     * - Latent expected White score in [0.41, 0.59].
     * - Excessively confident CP evaluations.
     * - CP distortion depends on DCC risk.
     * - Sensor noise and CP noise are independent draws.
     * - Alternating side-to-move perspective.
     * - Explicit exact-outcome fixtures near game end.
     *
     * The generator represents a mechanism stress test,
     * not the empirical distribution of real ChessDCC CP.
     *
     * Parameters are fixed constants, not fitted on
     * training or test data.
     *
     * No retry, reseeding or automatic parameter change
     * is permitted if the synthetic GO gate fails.
     */

    function generateSyntheticGames(
      gamesCount = 60,
      positionsPerGame = 40,
      seed = DEFAULT_SEED
    ) {
      integer(
        gamesCount,
        'gamesCount',
        2,
        100000
      );

      integer(
        positionsPerGame,
        'positionsPerGame',
        3,
        100000
      );

      if (
        gamesCount * positionsPerGame >
        1000000
      ) {
        throw new RangeError(
          'synthetic arena exceeds position limit'
        );
      }

      const rng = mulberry32(seed);

      const positions = [];

      for (
        let g = 0;
        g < gamesCount;
        g++
      ) {
        const gameId =
          'synthetic-game-' +
          String(g).padStart(6, '0');

        const latentWhiteScore =
          0.5 + 0.09 * (
            2 * rng() - 1
          );

        const drawProbability = 0.80;

        const winProbability =
          latentWhiteScore -
          drawProbability / 2;

        const resultDraw = rng();

        let whiteTarget;

        if (
          resultDraw < winProbability
        ) {
          whiteTarget = 1;
        } else if (
          resultDraw <
          winProbability +
          drawProbability
        ) {
          whiteTarget = 0.5;
        } else {
          whiteTarget = 0;
        }

        const latentWhiteCp =
          Math.log(
            latentWhiteScore /
            (1 - latentWhiteScore)
          ) / K;

        for (
          let ply = 0;
          ply < positionsPerGame;
          ply++
        ) {
          const stability = rng();

          const volatilityNormalized =
            rng();

          const complexity = rng();

          const volatility =
            volatilityNormalized * 40;

          const risk = (
            1 - stability +
            volatilityNormalized +
            complexity
          ) / 3;

          const distortionTemperature =
            12 + 28 * risk;

          const cpNoise =
            (rng() - 0.5) * 140;

          const whitePerspective =
            ply % 2 === 0;

          const sign =
            whitePerspective ? 1 : -1;

          const target =
            whitePerspective
              ? whiteTarget
              : 1 - whiteTarget;

          const softCp = clamp(
            Math.round(
              sign * (
                latentWhiteCp *
                distortionTemperature +
                cpNoise
              )
            ),
            -9999,
            9999
          );

          const row = {
            gameId,
            ply,
            perspective:
              'side_to_move',
            sideToMove:
              whitePerspective
                ? 'white'
                : 'black',
            cp: softCp,
            target,
            mate: null,
            tablebase: null,
            dccSensors: {
              stability,
              volatility,
              complexity
            },
            raw: {
              cp: softCp
            },
            endEval: {
              cp: softCp,
              source:
                'synthetic_fixture'
            }
          };

          /*
           * Add exact fixtures only in the final two
           * synthetic positions.
           *
           * Their consistency with the realized result
           * is a fixture property, not an assumption
           * made about real chess game outcomes.
           */

          if (
            ply === positionsPerGame - 2
          ) {
            const outcome =
              2 * target - 1;

            row.tablebase = {
              verified: true,
              outcome
            };

            row.cp =
              outcome * 10000;

            row.raw.cp = row.cp;
            row.endEval.cp = row.cp;
          }

          if (
            ply === positionsPerGame - 1
          ) {
            if (target === 0.5) {
              row.tablebase = {
                verified: true,
                outcome: 0
              };

              row.cp = 0;
            } else {
              row.cp =
                target === 1
                  ? 10001
                  : -10001;

              row.mate =
                target === 1
                  ? 1
                  : -1;
            }

            row.raw.cp = row.cp;
            row.endEval.cp = row.cp;
          }

          positions.push(row);
        }
      }

      return positions;
    }

    /*
     * --------------------------------------------------
     * EXACT-OUTCOME AUDIT
     * --------------------------------------------------
     *
     * Fixed independently specified expected results.
     * Includes exact boundaries, explicit mate,
     * tablebase draws and tablebase precedence.
     */

    function exactBoundaryFixtures() {
      return [
        {
          input: { cp: 10000 },
          expected: 1
        },
        {
          input: { cp: -10000 },
          expected: 0
        },
        {
          input: { cp: 10001 },
          expected: 1
        },
        {
          input: { cp: -10001 },
          expected: 0
        },
        {
          input: { cp: 999999 },
          expected: 1
        },
        {
          input: { cp: -999999 },
          expected: 0
        },
        {
          input: { cp: 42, mate: 3 },
          expected: 1
        },
        {
          input: { cp: -42, mate: -3 },
          expected: 0
        },
        {
          input: {
            cp: 10000,
            tablebase: 1
          },
          expected: 1
        },
        {
          input: {
            cp: -10000,
            tablebase: -1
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
            mate: -4,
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
            mate: 4,
            tbOutcome: -1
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
        }
      ];
    }

    function exactResultPreserved(
      result,
      input,
      expected
    ) {
      return (
        result.isExactMateOrTb === true &&
        result.expectedScore === expected &&
        result.uncertaintyLow === expected &&
        result.uncertaintyHigh === expected &&
        result.ciLow === expected &&
        result.ciHigh === expected &&
        Object.is(
          result.rawCpPreserved,
          input.cp
        )
      );
    }

    function auditExactProtection(
      positions,
      models
    ) {
      let checked = 0;
      let preserved = 0;

      const failures = [];

      const boundaryFixtures =
        exactBoundaryFixtures();

      for (const modelId of MODEL_IDS) {
        const model = models[modelId];

        for (
          let i = 0;
          i < boundaryFixtures.length;
          i++
        ) {
          const fixture =
            boundaryFixtures[i];

          const input = {
            cp: fixture.input.cp,
            mate: fixture.input.mate,
            tablebase:
              fixture.input.tablebase,
            tbOutcome:
              fixture.input.tbOutcome,
            dccSensors: {
              stability: 0,
              volatility: 400,
              complexity: 1
            },
            model
          };

          const result = calibrateScore(
            input
          );

          checked++;

          if (
            exactResultPreserved(
              result,
              input,
              fixture.expected
            )
          ) {
            preserved++;
          } else {
            failures.push({
              modelId,
              source: 'boundary_fixture',
              fixtureIndex: i,
              expected: fixture.expected,
              actual: result.expectedScore
            });
          }
        }

        /*
         * Evaluate exact positions throughout the
         * complete dataset, not just the test subset.
         */

        for (const row of positions) {
          const exact = exactOutcome(row);

          if (!exact) {
            continue;
          }

          const input = {
            cp: row.cp,
            mate: row.mate,
            tablebase: row.tablebase,
            tbOutcome: row.tbOutcome,
            dccSensors:
              row.dccSensors,
            model
          };

          const result = calibrateScore(
            input
          );

          checked++;

          if (
            exactResultPreserved(
              result,
              input,
              exact.score
            )
          ) {
            preserved++;
          } else {
            failures.push({
              modelId,
              source: 'dataset',
              gameId: row.gameId,
              ply: row.ply,
              expected: exact.score,
              actual: result.expectedScore
            });
          }
        }
      }

      return {
        checked,
        preserved,
        failed: checked - preserved,
        preservationRate:
          checked > 0
            ? preserved / checked
            : 0,
        preservationPercent:
          checked > 0
            ? 100 * preserved / checked
            : 0,
        passed:
          checked > 0 &&
          preserved === checked,
        failures
      };
    }

    /*
     * --------------------------------------------------
     * FULL CALIBRATION ARENA
     * --------------------------------------------------
     *
     * Default:
     *
     *   60 games × 40 positions = 2400 positions.
     *   42 training games.
     *   18 held-out test games.
     *
     * All four models use exactly the same test rows.
     *
     * R4 GO:
     *   >= 2000 total positions
     *   zero overlapping game IDs
     *   >= 5% relative Brier improvement for C3
     *   paired game-cluster bootstrap CI.low > 0
     *   100% exact mate/TB preservation
     *   Raw/DCC/EndEval unchanged
     *
     * C3 is predeclared as the primary model.
     * C1/C2 may independently pass their comparison
     * gates without silently replacing C3.
     *
     * A separate real-game validation and production
     * authorization procedure is mandatory.
     */

    function runCalibrationArena(
      options = {}
    ) {
      const {
        gamesCount = 60,
        positionsPerGame = 40,
        seed = DEFAULT_SEED,
        testRatio =
          DEFAULT_TEST_RATIO,
        bootstrapIterations =
          DEFAULT_BOOTSTRAP_ITERATIONS,
        fitBootstrapIterations =
          FIT_BOOTSTRAP_ITERATIONS,
        positions:
          suppliedPositions
      } = options;

      integer(
        seed,
        'seed',
        0,
        0xffffffff
      );

      integer(
        bootstrapIterations,
        'bootstrapIterations',
        1000,
        1000000
      );

      integer(
        fitBootstrapIterations,
        'fitBootstrapIterations',
        0,
        10000
      );

      if (
        suppliedPositions !== undefined &&
        !Array.isArray(suppliedPositions)
      ) {
        throw new TypeError(
          'options.positions must be an array'
        );
      }

      const synthetic =
        suppliedPositions === undefined;

      const positions = synthetic
        ? generateSyntheticGames(
            gamesCount,
            positionsPerGame,
            seed
          )
        : suppliedPositions;

      /*
       * Arena rows are expected to be JSON-compatible
       * evidence records. The before/after snapshot
       * provides a runtime non-mutation audit.
       */

      const beforeSnapshot =
        JSON.stringify(positions);

      for (const row of positions) {
        getTarget(row);

        canonicalGameId(row.gameId);

        if (
          !exactOutcome(row) &&
          !finite(row.cp)
        ) {
          throw new TypeError(
            'soft arena row requires finite CP'
          );
        }
      }

      const splitSeed = (
        seed ^ 0x9E3779B9
      ) >>> 0;

      const split = gameLevelSplit(
        positions,
        testRatio,
        splitSeed
      );

      const fitOptions = {
        bootstrapIterations:
          fitBootstrapIterations,
        seed: (
          seed ^ 0xA341316C
        ) >>> 0
      };

      const models = {
        C0: createBaselineModel(),

        C1: fitTemperature(
          split.train,
          fitOptions
        ),

        C2: fitMonotoneBins(
          split.train,
          fitOptions
        ),

        C3: fitDccConditioned(
          split.train,
          fitOptions
        )
      };

      const targets = split.test.map(
        getTarget
      );

      const predictions = {};

      const metrics = {};

      const testSoftIndices = [];

      const testExactIndices = [];

      for (
        let i = 0;
        i < split.test.length;
        i++
      ) {
        if (exactOutcome(split.test[i])) {
          testExactIndices.push(i);
        } else {
          testSoftIndices.push(i);
        }
      }

      for (const id of MODEL_IDS) {
        const model = models[id];

        const preds = [];

        let uncertaintyWidthSum = 0;

        let softUncertaintyWidthSum = 0;

        let softCount = 0;

        for (const row of split.test) {
          const result = calibrateScore({
            cp: row.cp,
            mate: row.mate,
            tablebase: row.tablebase,
            tbOutcome: row.tbOutcome,
            dccSensors: row.dccSensors,
            model
          });

          preds.push(
            result.expectedScore
          );

          const width =
            result.uncertaintyHigh -
            result.uncertaintyLow;

          uncertaintyWidthSum += width;

          if (!result.isExactMateOrTb) {
            softUncertaintyWidthSum +=
              width;

            softCount++;
          }

          if (
            !Object.is(
              result.rawCpPreserved,
              row.cp
            )
          ) {
            throw new Error(
              'raw CP preservation invariant failed'
            );
          }
        }

        predictions[id] = preds;

        const softPredictions =
          testSoftIndices.map(
            i => preds[i]
          );

        const softTargets =
          testSoftIndices.map(
            i => targets[i]
          );

        metrics[id] = {
          modelId: id,

          brierScore: brierScore(
            preds,
            targets
          ),

          logLoss: logLoss(
            preds,
            targets
          ),

          softBrierScore:
            softPredictions.length > 0
              ? brierScore(
                  softPredictions,
                  softTargets
                )
              : null,

          softLogLoss:
            softPredictions.length > 0
              ? logLoss(
                  softPredictions,
                  softTargets
                )
              : null,

          testPositionsCount:
            preds.length,

          testGamesCount:
            split.testGamesCount,

          meanUncertaintyWidth:
            uncertaintyWidthSum /
            preds.length,

          meanSoftUncertaintyWidth:
            softCount > 0
              ? softUncertaintyWidthSum /
                softCount
              : null,

          relativeBrierImprovementVsC0: 0,

          relativeBrierImprovementPercent: 0,

          absoluteBrierImprovementVsC0: 0,

          pairedCI95: null,

          improvementGatePassed: false
        };
      }

      const baseline =
        metrics.C0.brierScore;

      for (const id of MODEL_IDS) {
        const candidate = metrics[id];

        const absoluteImprovement =
          baseline -
          candidate.brierScore;

        const relativeImprovement =
          baseline > 0
            ? absoluteImprovement /
              baseline
            : 0;

        const pairedGameDiffs =
          aggregatePairedGameDiffs(
            split.test,
            predictions.C0,
            predictions[id],
            targets
          );

        const ci = pairedBootstrapCI(
          pairedGameDiffs,
          bootstrapIterations,
          seed
        );

        candidate
          .absoluteBrierImprovementVsC0 =
            absoluteImprovement;

        candidate
          .relativeBrierImprovementVsC0 =
            relativeImprovement;

        candidate
          .relativeBrierImprovementPercent =
            100 * relativeImprovement;

        candidate.pairedCI95 = ci;

        candidate.improvementGatePassed =
          id !== 'C0' &&
          baseline > 0 &&
          relativeImprovement >=
            MIN_RELATIVE_BRIER_IMPROVEMENT &&
          ci.low > 0 &&
          split.testGamesCount >= 2;

        if (
          Math.abs(
            ci.mean -
            absoluteImprovement
          ) > 1e-10
        ) {
          throw new Error(
            'paired loss accounting mismatch'
          );
        }
      }

      const exactProtection =
        auditExactProtection(
          positions,
          models
        );

      const afterSnapshot =
        JSON.stringify(positions);

      const inputsUnchanged =
        beforeSnapshot ===
        afterSnapshot;

      const eligibleComparisons =
        MODEL_IDS.filter(
          id =>
            id !== 'C0' &&
            metrics[id]
              .improvementGatePassed
        );

      const ranking = MODEL_IDS
        .slice()
        .sort(
          (a, b) =>
            metrics[a].brierScore -
            metrics[b].brierScore ||
            lexical(a, b)
        );

      const primary =
        metrics[PRIMARY_MODEL_ID];

      const gates = {
        minimumPositions:
          positions.length >=
          MIN_ARENA_POSITIONS,

        zeroGameLeakage:
          split.overlapGames === 0,

        positionConservation:
          split.train.length +
          split.test.length ===
          positions.length,

        nonemptySoftTest:
          testSoftIndices.length > 0,

        minimumIndependentTestGames:
          split.testGamesCount >= 2,

        nonzeroBaselineBrier:
          baseline > 0,

        minimumRelativeBrierImprovement:
          primary
            .relativeBrierImprovementVsC0 >=
          MIN_RELATIVE_BRIER_IMPROVEMENT,

        positivePaired95CI:
          primary.pairedCI95.low > 0,

        exactMateTablebasePreservation:
          exactProtection.passed,

        rawDccEndEvalUnchanged:
          inputsUnchanged
      };

      const goPassed = Object.values(
        gates
      ).every(Boolean);

      return {
        version: VERSION,

        arena:
          'R6_KROG4_CDB_TO_WDL',

        seed,

        splitSeed,

        datasetType: synthetic
          ? 'synthetic_stress_fixture'
          : 'externally_supplied_unverified',

        synthetic,

        totalPositions:
          positions.length,

        totalGames:
          split.totalGames,

        gamesCount:
          split.totalGames,

        positionsPerGame: synthetic
          ? positionsPerGame
          : null,

        trainPositions:
          split.train.length,

        testPositions:
          split.test.length,

        trainGames:
          split.trainGamesCount,

        testGames:
          split.testGamesCount,

        trainGameIds:
          split.trainGameIds.slice(),

        testGameIds:
          split.testGameIds.slice(),

        overlapGames:
          split.overlapGames,

        testSoftPositions:
          testSoftIndices.length,

        testExactPositions:
          testExactIndices.length,

        models,

        metrics,

        ranking,

        primaryModelId:
          PRIMARY_MODEL_ID,

        descriptiveBestModelId:
          ranking[0],

        eligibleComparisons,

        exactProtection,

        mateTbPreservationRate:
          exactProtection.preservationRate,

        mateTbPreservationPercent:
          exactProtection.preservationPercent,

        rawDccEndEvalUnchanged:
          inputsUnchanged,

        bootstrapMethod:
          'paired_complete_game_cluster_percentile',

        bootstrapIterations,

        fitBootstrapIterations,

        gates,

        thresholds: {
          minimumPositions:
            MIN_ARENA_POSITIONS,

          relativeBrierImprovement:
            MIN_RELATIVE_BRIER_IMPROVEMENT,

          pairedConfidenceLevel: 0.95,

          requiredExactPreservation: 1,

          requiredGameOverlap: 0
        },

        goPassed,

        productionGoPassed: false,

        verdict: goPassed
          ? 'GO_MECHANISM_TEST_ONLY'
          : 'STOP',

        productionBlockers: [
          'REAL_GAME_DATA_PROVENANCE_REQUIRED',
          'INDEPENDENT_REAL_GAME_VALIDATION_REQUIRED',
          'UNCERTAINTY_COVERAGE_VALIDATION_REQUIRED',
          'PRODUCTION_INTEGRATION_REVIEW_REQUIRED',
          'PRODUCTION_AUTHORIZATION_REQUIRED'
        ]
      };
    }

    return Object.freeze({
      VERSION,

      DEFAULT_SEED,

      MODEL_IDS,

      PRIMARY_MODEL_ID,

      EXACT_CP_THRESHOLD,

      MIN_ARENA_POSITIONS,

      MIN_RELATIVE_BRIER_IMPROVEMENT,

      mulberry32,

      normalizeDccSensors,

      gameLevelSplit,

      createBaselineModel,

      baselineExpectedScore,

      fitTemperature,

      fitMonotoneBins,

      fitDccConditioned,

      calibrateScore,

      brierScore,

      logLoss,

      pairedBootstrapCI,

      generateSyntheticGames,

      runCalibrationArena
    });
  }
));
