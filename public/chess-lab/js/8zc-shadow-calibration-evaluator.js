// FILE: public/chess-lab/js/8zc-shadow-calibration-evaluator.js
(function (root, factory) {
  "use strict";

  const api = factory(root);

  if (typeof module === "object" && module && module.exports) {
    module.exports = api;
  }

  if (root) {
    root.ChessShadowCalibrationEvaluator = api;
  }
})(
  typeof globalThis !== "undefined"
    ? globalThis
    : typeof self !== "undefined"
      ? self
      : this,
  function (root) {
    "use strict";

    const VERSION = "1.0.0-evaluator-r6";
    const SCHEMA = "chessbest-shadow-calibration-eval/1";

    const SHADOW_POLICY = Object.freeze({
      shadowOnly: true,
      productionGoPassed: false,
      rawCpMutated: false,
      dccMutated: false,
      endEvalMutated: false,
      currentChannelMutated: false,
      lc0Held: true
    });

    const VERDICTS = Object.freeze({
      INSUFFICIENT: "INSUFFICIENT_EMPIRICAL_EVIDENCE",
      STOP: "STOP_SHADOW_ONLY",
      CANDIDATE_REVIEW: "SHADOW_CANDIDATE_BEAT_C0_NEEDS_REVIEW"
    });

    const DEFAULT_MIN_POSITIONS = 2000;
    const DEFAULT_MIN_GAMES = 2;
    const DEFAULT_SEED = 20261214;
    const DEFAULT_L2_LAMBDAS = Object.freeze([0, 0.25, 1, 4, 16]);
    const DEFAULT_MAX_LOGO_GAMES = 40;
    const DEFAULT_BOOTSTRAP_SAMPLES = 1000;

    const LN10 = Math.LN10;
    const LOGIT_SCALE = LN10 / 400;
    const EPSILON = 1e-15;

    const DCC_SENSORS = Object.freeze([
      "vol",
      "volatility",
      "volatilityCp",
      "sharpness",
      "spread",
      "complexity",
      "agreement",
      "tension",
      "entropy",
      "disagreement"
    ]);

    class InvalidRecord extends Error {
      constructor(message) {
        super(message);
        this.name = "InvalidRecord";
      }
    }

    /*
     * Accessor-safe property access.
     *
     * Searches the complete prototype chain using descriptors.
     * Getters and setters are never invoked.
     */
    function safeRead(object, key) {
      if (
        object === null ||
        (typeof object !== "object" && typeof object !== "function")
      ) {
        return undefined;
      }

      let current = object;
      let depth = 0;

      while (current !== null) {
        if (++depth > 1024) {
          throw new TypeError("Maximum prototype-chain depth exceeded.");
        }

        let descriptor;

        try {
          descriptor = Object.getOwnPropertyDescriptor(current, key);
        } catch (_) {
          throw new TypeError(
            "Cannot safely inspect property: " + String(key)
          );
        }

        if (descriptor) {
          if (!Object.prototype.hasOwnProperty.call(descriptor, "value")) {
            throw new TypeError(
              "Accessor properties are not accepted: " + String(key)
            );
          }

          return descriptor.value;
        }

        try {
          current = Object.getPrototypeOf(current);
        } catch (_) {
          throw new TypeError(
            "Cannot safely inspect prototype for: " + String(key)
          );
        }
      }

      return undefined;
    }

    function isObject(value) {
      return value !== null && typeof value === "object";
    }

    function isPlainRecord(value) {
      return isObject(value) && !Array.isArray(value);
    }

    function deepFreeze(value, seen) {
      if (
        value === null ||
        (typeof value !== "object" && typeof value !== "function")
      ) {
        return value;
      }

      const visited = seen || new WeakSet();

      if (visited.has(value)) {
        return value;
      }

      visited.add(value);

      for (const key of Object.keys(value)) {
        const child = safeRead(value, key);
        deepFreeze(child, visited);
      }

      return Object.freeze(value);
    }

    function assertShadowPolicy(options) {
      if (options === undefined || options === null) {
        return;
      }

      if (!isPlainRecord(options)) {
        throw new TypeError("Options must be an object.");
      }

      const productionGoPassed = safeRead(options, "productionGoPassed");
      const shadowOnly = safeRead(options, "shadowOnly");

      if (
        productionGoPassed !== undefined &&
        productionGoPassed !== false
      ) {
        throw new TypeError(
          "Contradictory productionGoPassed override rejected."
        );
      }

      if (shadowOnly !== undefined && shadowOnly !== true) {
        throw new TypeError("Contradictory shadowOnly override rejected.");
      }

      const policy = safeRead(options, "shadowPolicy");

      if (policy !== undefined && policy !== null) {
        if (!isPlainRecord(policy)) {
          throw new TypeError("shadowPolicy must be an object.");
        }

        const nestedProduction = safeRead(policy, "productionGoPassed");
        const nestedShadow = safeRead(policy, "shadowOnly");

        if (
          nestedProduction !== undefined &&
          nestedProduction !== false
        ) {
          throw new TypeError(
            "Contradictory nested productionGoPassed override rejected."
          );
        }

        if (nestedShadow !== undefined && nestedShadow !== true) {
          throw new TypeError(
            "Contradictory nested shadowOnly override rejected."
          );
        }
      }
    }

    function readArray(array, name) {
      let valid;

      try {
        valid = Array.isArray(array);
      } catch (_) {
        throw new TypeError(name + " is not a readable array.");
      }

      if (!valid) {
        throw new TypeError(name + " must be an array.");
      }

      const length = safeRead(array, "length");

      if (
        !Number.isSafeInteger(length) ||
        length < 0 ||
        length > 100000000
      ) {
        throw new TypeError(name + " has an invalid length.");
      }

      const result = [];

      for (let i = 0; i < length; i++) {
        result.push(safeRead(array, String(i)));
      }

      return result;
    }

    function canonicalGameId(value) {
      if (typeof value === "number") {
        if (!Number.isSafeInteger(value)) {
          return null;
        }

        return String(value === 0 ? 0 : value);
      }

      if (typeof value === "string") {
        const normalized = value.trim();
        return normalized.length > 0 ? normalized : null;
      }

      return null;
    }

    function validOptionalMarker(value, name) {
      if (value === undefined || value === null) {
        return true;
      }

      if (typeof value === "boolean") {
        return true;
      }

      if (typeof value === "number") {
        return Number.isFinite(value);
      }

      if (typeof value === "string") {
        return true;
      }

      throw new InvalidRecord("Invalid optional marker: " + name);
    }

    function markerIsExact(value) {
      return (
        value !== undefined &&
        value !== null &&
        value !== false
      );
    }

    function normalizeRecord(record) {
      if (!isPlainRecord(record)) {
        return null;
      }

      const gameId = canonicalGameId(safeRead(record, "gameId"));
      const ply = safeRead(record, "ply");
      const cp = safeRead(record, "cp");
      const outcomeWhite = safeRead(record, "outcomeWhite");

      if (gameId === null) {
        return null;
      }

      if (
        typeof ply !== "number" ||
        !Number.isSafeInteger(ply) ||
        ply < 0
      ) {
        return null;
      }

      if (typeof cp !== "number" || !Number.isFinite(cp)) {
        return null;
      }

      if (
        outcomeWhite !== 0 &&
        outcomeWhite !== 0.5 &&
        outcomeWhite !== 1
      ) {
        return null;
      }

      const isExact = safeRead(record, "isExact");
      const mate = safeRead(record, "mate");
      const tb = safeRead(record, "tb");

      if (
        isExact !== undefined &&
        isExact !== null &&
        typeof isExact !== "boolean"
      ) {
        return null;
      }

      try {
        validOptionalMarker(mate, "mate");
        validOptionalMarker(tb, "tb");
      } catch (_) {
        return null;
      }

      const dccInput = safeRead(record, "dcc");
      const dcc = Object.create(null);

      if (dccInput !== undefined && dccInput !== null) {
        if (!isPlainRecord(dccInput)) {
          return null;
        }

        for (const sensor of DCC_SENSORS) {
          const value = safeRead(dccInput, sensor);

          if (value === undefined || value === null) {
            continue;
          }

          if (
            typeof value !== "number" ||
            !Number.isFinite(value)
          ) {
            return null;
          }

          dcc[sensor] = value;
        }
      }

      const exact =
        Math.abs(cp) >= 10000 ||
        isExact === true ||
        markerIsExact(mate) ||
        markerIsExact(tb);

      const hasDccSensors = Object.keys(dcc).length > 0;

      return {
        record: {
          gameId,
          ply,
          cp,
          outcomeWhite,
          dcc: deepFreeze(dcc),
          hasDccSensors
        },
        exact,
        hasDccSensors
      };
    }

    /*
     * Extract and validate a soft-only dataset.
     *
     * Exact mate/TB positions are counted but never included in
     * the calibration positions.
     */
    function extractSoftDataset(input, options) {
      assertShadowPolicy(options);

      let records;

      if (Array.isArray(input)) {
        records = input;
      } else if (isPlainRecord(input)) {
        records = safeRead(input, "records");
      }

      if (!Array.isArray(records)) {
        throw new TypeError(
          "Input must be a normalized position array or an exported dataset with records."
        );
      }

      const sourceRecords = readArray(records, "records");

      const positions = [];
      const games = new Set();

      let noDccSensors = 0;
      let exactExcludedCount = 0;
      let rejectedCount = 0;

      for (const source of sourceRecords) {
        const normalized = normalizeRecord(source);

        if (!normalized) {
          rejectedCount++;
          continue;
        }

        if (normalized.exact) {
          exactExcludedCount++;
          continue;
        }

        positions.push(normalized.record);
        games.add(normalized.record.gameId);

        if (!normalized.hasDccSensors) {
          noDccSensors++;
        }
      }

      const gameIds = Array.from(games).sort();

      return deepFreeze({
        positions,
        gameCount: gameIds.length,
        gameIds,
        noDccSensors,
        exactExcludedCount,
        rejectedCount
      });
    }

    function positiveSafeInteger(value, name, fallback) {
      if (value === undefined) {
        return fallback;
      }

      if (
        typeof value !== "number" ||
        !Number.isSafeInteger(value) ||
        value <= 0
      ) {
        throw new TypeError(name + " must be a positive safe integer.");
      }

      return value;
    }

    function finiteNumber(value, name, fallback) {
      if (value === undefined) {
        return fallback;
      }

      if (typeof value !== "number" || !Number.isFinite(value)) {
        throw new TypeError(name + " must be finite.");
      }

      return value;
    }

    function resolveSettings(options) {
      assertShadowPolicy(options);

      const opts = options || Object.create(null);

      const minPositions = positiveSafeInteger(
        safeRead(opts, "minPositions"),
        "minPositions",
        DEFAULT_MIN_POSITIONS
      );

      const minGames = positiveSafeInteger(
        safeRead(opts, "minGames"),
        "minGames",
        DEFAULT_MIN_GAMES
      );

      const maxLogoGames = positiveSafeInteger(
        safeRead(opts, "maxLogoGames"),
        "maxLogoGames",
        DEFAULT_MAX_LOGO_GAMES
      );

      const bootstrapSamples = positiveSafeInteger(
        safeRead(opts, "bootstrapSamples"),
        "bootstrapSamples",
        DEFAULT_BOOTSTRAP_SAMPLES
      );

      if (bootstrapSamples > 100000) {
        throw new TypeError("bootstrapSamples cannot exceed 100000.");
      }

      const seed = safeRead(opts, "seed");

      const resolvedSeed =
        seed === undefined ? DEFAULT_SEED : seed;

      if (!Number.isSafeInteger(resolvedSeed)) {
        throw new TypeError("seed must be a safe integer.");
      }

      const holdoutFraction = finiteNumber(
        safeRead(opts, "holdoutFraction"),
        "holdoutFraction",
        0.3
      );

      if (
        holdoutFraction <= 0 ||
        holdoutFraction >= 1
      ) {
        throw new TypeError(
          "holdoutFraction must be strictly between zero and one."
        );
      }

      const lambdasInput = safeRead(opts, "l2Lambdas");

      const lambdas = lambdasInput === undefined
        ? DEFAULT_L2_LAMBDAS.slice()
        : readArray(lambdasInput, "l2Lambdas");

      if (lambdas.length === 0) {
        throw new TypeError("l2Lambdas cannot be empty.");
      }

      for (const lambda of lambdas) {
        if (
          typeof lambda !== "number" ||
          !Number.isFinite(lambda) ||
          lambda < 0
        ) {
          throw new TypeError(
            "Every L2 lambda must be finite and nonnegative."
          );
        }
      }

      const uniqueLambdas = Array.from(new Set(lambdas));

      const logoFolds = positiveSafeInteger(
        safeRead(opts, "logoFolds"),
        "logoFolds",
        0
      );

      const holdoutInput = safeRead(opts, "holdoutGameIds");

      let holdoutGameIds = null;

      if (holdoutInput !== undefined && holdoutInput !== null) {
        const values = readArray(
          holdoutInput,
          "holdoutGameIds"
        );

        holdoutGameIds = [];

        for (const value of values) {
          const id = canonicalGameId(value);

          if (id === null) {
            throw new TypeError(
              "Invalid holdoutGameIds entry."
            );
          }

          if (!holdoutGameIds.includes(id)) {
            holdoutGameIds.push(id);
          }
        }
      }

      let calibrationModule = safeRead(
        opts,
        "calibrationModule"
      );

      if (calibrationModule === undefined) {
        calibrationModule = safeRead(
          opts,
          "ChessCdbWdlCalibration"
        );
      }

      if (calibrationModule === undefined && root) {
        try {
          calibrationModule = safeRead(
            root,
            "ChessCdbWdlCalibration"
          );
        } catch (_) {
          calibrationModule = null;
        }
      }

      if (
        calibrationModule !== undefined &&
        calibrationModule !== null &&
        typeof calibrationModule !== "object" &&
        typeof calibrationModule !== "function"
      ) {
        throw new TypeError(
          "calibrationModule must be an object."
        );
      }

      return {
        minPositions,
        minGames,
        maxLogoGames,
        bootstrapSamples,
        seed: resolvedSeed >>> 0,
        holdoutFraction,
        lambdas: uniqueLambdas,
        logoFolds,
        holdoutGameIds,
        calibrationModule
      };
    }

    function logistic(value) {
      if (value >= 0) {
        return 1 / (1 + Math.exp(-Math.min(value, 745)));
      }

      const expValue = Math.exp(Math.max(value, -745));
      return expValue / (1 + expValue);
    }

    function clampProbability(value) {
      if (
        typeof value !== "number" ||
        !Number.isFinite(value)
      ) {
        return null;
      }

      return Math.max(
        EPSILON,
        Math.min(1 - EPSILON, value)
      );
    }

    function rowLoss(probability, outcome) {
      const p = Math.max(
        EPSILON,
        Math.min(1 - EPSILON, probability)
      );

      return (
        -outcome * Math.log(p) -
        (1 - outcome) * Math.log(1 - p)
      );
    }

    function dccSeverity(record) {
      const values = [];

      for (const sensor of DCC_SENSORS) {
        const value = safeRead(record.dcc, sensor);

        if (
          typeof value === "number" &&
          Number.isFinite(value)
        ) {
          const absolute = Math.abs(value);
          values.push(absolute / (1 + absolute));
        }
      }

      if (values.length === 0) {
        return 0;
      }

      let total = 0;

      for (const value of values) {
        total += value;
      }

      return total / values.length;
    }

    function dccScale(record) {
      return Math.max(
        0.65,
        1 - 0.35 * dccSeverity(record)
      );
    }

    /*
     * Deterministic one-dimensional temperature fitting.
     *
     * The optimization variable is log(beta), so beta is always
     * strictly positive.
     */
    function fitTemperature(rows, lambda, conditioned) {
      const data = rows.map((row) => ({
        z: row.cp *
          LOGIT_SCALE *
          (conditioned ? dccScale(row) : 1),
        y: row.outcomeWhite
      }));

      if (data.length === 0) {
        return {
          beta: 1,
          lambda,
          objective: null
        };
      }

      function objective(logBeta) {
        const beta = Math.exp(logBeta);
        let loss = 0;

        for (const row of data) {
          loss += rowLoss(
            logistic(row.z * beta),
            row.y
          );
        }

        loss /= data.length;

        return loss + lambda * logBeta * logBeta;
      }

      let low = -8;
      let high = 8;

      const ratio = (Math.sqrt(5) - 1) / 2;

      let x1 = high - ratio * (high - low);
      let x2 = low + ratio * (high - low);

      let f1 = objective(x1);
      let f2 = objective(x2);

      for (let iteration = 0; iteration < 120; iteration++) {
        if (f1 <= f2) {
          high = x2;
          x2 = x1;
          f2 = f1;

          x1 = high - ratio * (high - low);
          f1 = objective(x1);
        } else {
          low = x1;
          x1 = x2;
          f1 = f2;

          x2 = low + ratio * (high - low);
          f2 = objective(x2);
        }
      }

      const logBeta = (low + high) / 2;
      const beta = Math.exp(logBeta);

      return {
        beta,
        lambda,
        objective: objective(logBeta)
      };
    }

    function temperaturePredictor(fit, conditioned) {
      return function (record) {
        const scale = conditioned ? dccScale(record) : 1;

        return logistic(
          record.cp * LOGIT_SCALE * fit.beta * scale
        );
      };
    }

    /*
     * Built-in weighted PAVA.
     *
     * Equal CP values are aggregated before isotonic regression.
     * Predictions use monotone linear interpolation between
     * fitted block centres.
     */
    function fitPava(rows) {
      const sorted = rows.slice().sort((a, b) => {
        if (a.cp !== b.cp) {
          return a.cp - b.cp;
        }

        if (a.outcomeWhite !== b.outcomeWhite) {
          return a.outcomeWhite - b.outcomeWhite;
        }

        return a.gameId.localeCompare(b.gameId);
      });

      const groups = [];

      for (const row of sorted) {
        const last = groups[groups.length - 1];

        if (last && last.cp === row.cp) {
          last.weight++;
          last.sum += row.outcomeWhite;
        } else {
          groups.push({
            cp: row.cp,
            weight: 1,
            sum: row.outcomeWhite
          });
        }
      }

      const blocks = [];

      for (const group of groups) {
        blocks.push({
          sum: group.sum,
          weight: group.weight,
          weightedCp: group.cp * group.weight
        });

        while (blocks.length >= 2) {
          const right = blocks[blocks.length - 1];
          const left = blocks[blocks.length - 2];

          const leftMean = left.sum / left.weight;
          const rightMean = right.sum / right.weight;

          if (leftMean <= rightMean) {
            break;
          }

          blocks.pop();
          blocks.pop();

          blocks.push({
            sum: left.sum + right.sum,
            weight: left.weight + right.weight,
            weightedCp:
              left.weightedCp + right.weightedCp
          });
        }
      }

      const bins = blocks.map((block) => ({
        cp: block.weightedCp / block.weight,
        probability: clampProbability(
          block.sum / block.weight
        )
      }));

      return makeBinsPredictor(bins);
    }

    function makeBinsPredictor(binsInput) {
      const bins = binsInput.slice().sort(
        (a, b) => a.cp - b.cp
      );

      if (bins.length === 0) {
        return function () {
          return 0.5;
        };
      }

      return function (record) {
        const cp = record.cp;

        if (cp <= bins[0].cp) {
          return bins[0].probability;
        }

        const last = bins[bins.length - 1];

        if (cp >= last.cp) {
          return last.probability;
        }

        let low = 0;
        let high = bins.length - 1;

        while (high - low > 1) {
          const middle = (low + high) >>> 1;

          if (bins[middle].cp <= cp) {
            low = middle;
          } else {
            high = middle;
          }
        }

        const left = bins[low];
        const right = bins[high];

        if (right.cp === left.cp) {
          return left.probability;
        }

        const fraction =
          (cp - left.cp) / (right.cp - left.cp);

        return clampProbability(
          left.probability +
          fraction *
          (right.probability - left.probability)
        );
      };
    }

    function externalBins(result) {
      try {
        const bins = Array.isArray(result)
          ? result
          : safeRead(result, "bins");

        if (!Array.isArray(bins) || bins.length === 0) {
          return null;
        }

        const source = readArray(bins, "external bins");
        const normalized = [];

        for (const bin of source) {
          if (!isPlainRecord(bin)) {
            return null;
          }

          let cp = safeRead(bin, "centerCp");

          if (cp === undefined) {
            cp = safeRead(bin, "cp");
          }

          if (cp === undefined) {
            const minimum = safeRead(bin, "minCp");
            const maximum = safeRead(bin, "maxCp");

            if (
              typeof minimum === "number" &&
              Number.isFinite(minimum) &&
              typeof maximum === "number" &&
              Number.isFinite(maximum)
            ) {
              cp = (minimum + maximum) / 2;
            }
          }

          let probability = safeRead(bin, "probability");

          if (probability === undefined) {
            probability = safeRead(bin, "mean");
          }

          if (probability === undefined) {
            probability = safeRead(bin, "value");
          }

          if (
            typeof cp !== "number" ||
            !Number.isFinite(cp) ||
            typeof probability !== "number" ||
            !Number.isFinite(probability) ||
            probability < 0 ||
            probability > 1
          ) {
            return null;
          }

          normalized.push({
            cp,
            probability: clampProbability(probability)
          });
        }

        return normalized;
      } catch (_) {
        return null;
      }
    }

    function adaptExternalPredictor(result) {
      if (typeof result === "function") {
        return function (record) {
          try {
            const value = Reflect.apply(
              result,
              undefined,
              [record.cp, record.dcc, record]
            );

            return clampProbability(value);
          } catch (_) {
            return null;
          }
        };
      }

      if (isPlainRecord(result)) {
        for (const methodName of [
          "predictProbability",
          "predict",
          "probabilityForCp"
        ]) {
          let method;

          try {
            method = safeRead(result, methodName);
          } catch (_) {
            continue;
          }

          if (typeof method !== "function") {
            continue;
          }

          return function (record) {
            try {
              return clampProbability(
                Reflect.apply(
                  method,
                  result,
                  [record.cp, record.dcc, record]
                )
              );
            } catch (_) {
              return null;
            }
          };
        }
      }

      const bins = externalBins(result);

      if (bins) {
        return makeBinsPredictor(bins);
      }

      return null;
    }

    function cloneTrainingRows(rows) {
      return rows.map((row) => ({
        gameId: row.gameId,
        ply: row.ply,
        cp: row.cp,
        outcomeWhite: row.outcomeWhite,
        outcome: row.outcomeWhite,
        dcc: Object.assign({}, row.dcc)
      }));
    }

    /*
     * External calibration methods receive copies, never the
     * original dataset or calibration module.
     *
     * An unusable external result falls back to the built-in
     * deterministic implementation.
     */
    function tryExternalFit(moduleObject, methodName, rows) {
      if (!moduleObject) {
        return null;
      }

      try {
        const method = safeRead(moduleObject, methodName);

        if (typeof method !== "function") {
          return null;
        }

        const copiedRows = cloneTrainingRows(rows);

        const result = Reflect.apply(
          method,
          moduleObject,
          [
            copiedRows,
            {
              schema: SCHEMA,
              shadowOnly: true,
              productionGoPassed: false
            }
          ]
        );

        const predictor = adaptExternalPredictor(result);

        if (!predictor) {
          return null;
        }

        return {
          predictor,
          method: "EXTERNAL"
        };
      } catch (_) {
        return null;
      }
    }

    function buildModelIds(settings) {
      const ids = ["C0", "C1"];

      for (const lambda of settings.lambdas) {
        ids.push("C1_reg_" + String(lambda));
      }

      ids.push("C2", "C3");

      return ids;
    }

    function fitAndPredict(trainRows, testRows, settings, hasAllDcc) {
      const predictions = Object.create(null);
      const fitInfo = Object.create(null);

      predictions.C0 = testRows.map((row) =>
        logistic(row.cp * LOGIT_SCALE)
      );

      fitInfo.C0 = {
        method: "FIXED_LOGISTIC",
        beta: 1
      };

      const c1Fit = fitTemperature(trainRows, 0, false);

      predictions.C1 = testRows.map((row) =>
        temperaturePredictor(c1Fit, false)(row)
      );

      fitInfo.C1 = {
        method: "UNREGULARIZED_TEMPERATURE",
        beta: c1Fit.beta
      };

      for (const lambda of settings.lambdas) {
        const id = "C1_reg_" + String(lambda);
        const fit = fitTemperature(
          trainRows,
          lambda,
          false
        );

        const predictor = temperaturePredictor(
          fit,
          false
        );

        predictions[id] = testRows.map(predictor);

        fitInfo[id] = {
          method: "L2_REGULARIZED_TEMPERATURE",
          beta: fit.beta,
          lambda,
          objective: fit.objective
        };
      }

      const externalC2 = tryExternalFit(
        settings.calibrationModule,
        "fitMonotoneBins",
        trainRows
      );

      const builtinC2 = fitPava(trainRows);

      const c2Predictor = externalC2
        ? externalC2.predictor
        : builtinC2;

      predictions.C2 = testRows.map((row) => {
        const externalValue = externalC2
          ? externalC2.predictor(row)
          : null;

        return externalValue === null
          ? builtinC2(row)
          : externalValue;
      });

      fitInfo.C2 = {
        method: externalC2
          ? "EXTERNAL_MONOTONE_BINS"
          : "BUILTIN_WEIGHTED_PAVA"
      };

      if (!hasAllDcc) {
        predictions.C3 = null;

        fitInfo.C3 = {
          skippedReason: "MISSING_DCC_SENSORS"
        };
      } else {
        const externalC3 = tryExternalFit(
          settings.calibrationModule,
          "fitDccConditioned",
          trainRows
        );

        const builtinFit = fitTemperature(
          trainRows,
          0,
          true
        );

        const builtinC3 = temperaturePredictor(
          builtinFit,
          true
        );

        predictions.C3 = testRows.map((row) => {
          if (externalC3) {
            const externalValue =
              externalC3.predictor(row);

            if (externalValue !== null) {
              return externalValue;
            }
          }

          return builtinC3(row);
        });

        fitInfo.C3 = {
          method: externalC3
            ? "EXTERNAL_DCC_CONDITIONED"
            : "BUILTIN_DCC_CONDITIONED_TEMPERATURE",
          beta: builtinFit.beta
        };
      }

      return {
        predictions,
        fitInfo
      };
    }

    function calculateMetrics(rows, predictions) {
      if (
        !Array.isArray(predictions) ||
        predictions.length !== rows.length ||
        rows.length === 0
      ) {
        return null;
      }

      let brierTotal = 0;
      let logLossTotal = 0;

      let drawTotal = 0;
      let drawCount = 0;

      let nonDrawTotal = 0;
      let nonDrawCount = 0;

      for (let i = 0; i < rows.length; i++) {
        const prediction = clampProbability(
          predictions[i]
        );

        if (prediction === null) {
          return null;
        }

        const outcome = rows[i].outcomeWhite;
        const error = prediction - outcome;
        const squared = error * error;

        brierTotal += squared;
        logLossTotal += rowLoss(
          prediction,
          outcome
        );

        if (outcome === 0.5) {
          drawTotal += squared;
          drawCount++;
        } else {
          nonDrawTotal += squared;
          nonDrawCount++;
        }
      }

      return {
        count: rows.length,
        brier: brierTotal / rows.length,
        logLoss: logLossTotal / rows.length,
        drawBrier: drawCount
          ? drawTotal / drawCount
          : null,
        nonDrawBrier: nonDrawCount
          ? nonDrawTotal / nonDrawCount
          : null,
        drawCount,
        nonDrawCount
      };
    }

    function mulberry32(seed) {
      let state = seed >>> 0;

      return function () {
        state = (state + 0x6D2B79F5) | 0;

        let value = state;

        value = Math.imul(
          value ^ (value >>> 15),
          value | 1
        );

        value ^= value + Math.imul(
          value ^ (value >>> 7),
          value | 61
        );

        return (
          (value ^ (value >>> 14)) >>> 0
        ) / 4294967296;
      };
    }

    function hashSeed(seed, label) {
      let hash = (2166136261 ^ seed) >>> 0;

      for (let i = 0; i < label.length; i++) {
        hash ^= label.charCodeAt(i);
        hash = Math.imul(hash, 16777619) >>> 0;
      }

      return hash >>> 0;
    }

    /*
     * Paired cluster bootstrap.
     *
     * A game is the resampling unit. Positions belonging to
     * the same game are always sampled together.
     */
    function pairedGameClusterBootstrap(
      rows,
      baselinePredictions,
      candidatePredictions,
      seed,
      samples
    ) {
      if (
        !Array.isArray(rows) ||
        !Array.isArray(baselinePredictions) ||
        !Array.isArray(candidatePredictions) ||
        rows.length === 0 ||
        rows.length !== baselinePredictions.length ||
        rows.length !== candidatePredictions.length
      ) {
        return null;
      }

      const clusters = new Map();

      for (let i = 0; i < rows.length; i++) {
        const baseline = clampProbability(
          baselinePredictions[i]
        );

        const candidate = clampProbability(
          candidatePredictions[i]
        );

        if (baseline === null || candidate === null) {
          return null;
        }

        const outcome = rows[i].outcomeWhite;

        const difference =
          (baseline - outcome) ** 2 -
          (candidate - outcome) ** 2;

        const gameId = rows[i].gameId;

        let cluster = clusters.get(gameId);

        if (!cluster) {
          cluster = {
            sum: 0,
            count: 0
          };

          clusters.set(gameId, cluster);
        }

        cluster.sum += difference;
        cluster.count++;
      }

      const clusterValues = Array.from(
        clusters.values()
      );

      if (clusterValues.length === 0) {
        return null;
      }

      let totalDifference = 0;

      for (const cluster of clusterValues) {
        totalDifference += cluster.sum;
      }

      const meanDifference =
        totalDifference / rows.length;

      const random = mulberry32(seed);
      const bootstrapValues = [];

      for (let iteration = 0; iteration < samples; iteration++) {
        let sum = 0;
        let count = 0;

        for (
          let draw = 0;
          draw < clusterValues.length;
          draw++
        ) {
          const selected = Math.floor(
            random() * clusterValues.length
          );

          const cluster = clusterValues[selected];

          sum += cluster.sum;
          count += cluster.count;
        }

        bootstrapValues.push(
          count > 0 ? sum / count : 0
        );
      }

      bootstrapValues.sort((a, b) => a - b);

      function percentile(probability) {
        const position =
          probability * (bootstrapValues.length - 1);

        const lower = Math.floor(position);
        const upper = Math.ceil(position);

        if (lower === upper) {
          return bootstrapValues[lower];
        }

        const fraction = position - lower;

        return (
          bootstrapValues[lower] * (1 - fraction) +
          bootstrapValues[upper] * fraction
        );
      }

      return {
        mean: meanDifference,
        lower: percentile(0.025),
        upper: percentile(0.975),
        confidenceLevel: 0.95,
        samples,
        clusterCount: clusterValues.length,
        resamplingUnit: "GAME"
      };
    }

    function buildHoldoutGameSplit(gameIds, settings) {
      const count = gameIds.length;

      if (count < 2) {
        return null;
      }

      let testIds;

      if (settings.holdoutGameIds !== null) {
        testIds = settings.holdoutGameIds.slice();

        if (testIds.length === 0 || testIds.length >= count) {
          throw new TypeError(
            "holdoutGameIds must select at least one but not all games."
          );
        }

        const known = new Set(gameIds);

        for (const id of testIds) {
          if (!known.has(id)) {
            throw new TypeError(
              "Unknown holdout gameId: " + id
            );
          }
        }
      } else {
        const testCount = Math.max(
          1,
          Math.min(
            count - 1,
            Math.ceil(count * settings.holdoutFraction)
          )
        );

        testIds = gameIds.slice(count - testCount);
      }

      const testSet = new Set(testIds);

      const trainIds = gameIds.filter(
        (id) => !testSet.has(id)
      );

      if (trainIds.length === 0 || testIds.length === 0) {
        throw new TypeError(
          "Game-level holdout requires nonempty train and test sets."
        );
      }

      return {
        trainGameIds: trainIds,
        testGameIds: testIds.slice().sort()
      };
    }

    function buildLogoFolds(gameIds, settings) {
      const count = gameIds.length;

      if (count < 2) {
        return {
          strategy: "UNAVAILABLE",
          folds: []
        };
      }

      if (count <= settings.maxLogoGames) {
        return {
          strategy: "LEAVE_ONE_GAME_OUT",
          folds: gameIds.map((testGameId) => ({
            trainGameIds: gameIds.filter(
              (id) => id !== testGameId
            ),
            testGameIds: [testGameId]
          }))
        };
      }

      let k = settings.logoFolds;

      if (k === 0) {
        k = Math.min(
          10,
          Math.max(2, Math.ceil(Math.sqrt(count)))
        );
      }

      k = Math.min(count, k);

      const buckets = Array.from(
        { length: k },
        () => []
      );

      for (let i = 0; i < count; i++) {
        buckets[i % k].push(gameIds[i]);
      }

      const folds = buckets.map((testGameIds) => {
        const testSet = new Set(testGameIds);

        return {
          trainGameIds: gameIds.filter(
            (id) => !testSet.has(id)
          ),
          testGameIds: testGameIds.slice().sort()
        };
      });

      return {
        strategy: "K_FOLD_GAME_LEVEL",
        folds
      };
    }

    function selectIndicesByGames(rows, gameIds) {
      const selected = new Set(gameIds);
      const indices = [];

      for (let i = 0; i < rows.length; i++) {
        if (selected.has(rows[i].gameId)) {
          indices.push(i);
        }
      }

      return indices;
    }

    function selectRows(rows, indices) {
      return indices.map((index) => rows[index]);
    }

    function metricsForPredictionMap(
      rows,
      predictions,
      modelIds,
      settings,
      splitLabel
    ) {
      const modelMetrics = Object.create(null);
      const pairedBootstrap = Object.create(null);

      for (const id of modelIds) {
        const prediction = predictions[id];

        if (prediction === null || prediction === undefined) {
          modelMetrics[id] = null;
          pairedBootstrap[id] = null;
          continue;
        }

        modelMetrics[id] = calculateMetrics(
          rows,
          prediction
        );
      }

      const baseline = predictions.C0;

      for (const id of modelIds) {
        if (id === "C0") {
          pairedBootstrap[id] = {
            mean: 0,
            lower: 0,
            upper: 0,
            confidenceLevel: 0.95,
            samples: settings.bootstrapSamples,
            clusterCount: new Set(
              rows.map((row) => row.gameId)
            ).size,
            resamplingUnit: "GAME"
          };

          continue;
        }

        const candidate = predictions[id];

        if (!candidate || !baseline) {
          pairedBootstrap[id] = null;
          continue;
        }

        pairedBootstrap[id] =
          pairedGameClusterBootstrap(
            rows,
            baseline,
            candidate,
            hashSeed(
              settings.seed,
              splitLabel + ":" + id
            ),
            settings.bootstrapSamples
          );
      }

      return {
        models: modelMetrics,
        pairedBootstrap
      };
    }

    function emptyModelMap(modelIds, reason) {
      const result = Object.create(null);

      for (const id of modelIds) {
        result[id] = reason
          ? { skippedReason: reason }
          : null;
      }

      return result;
    }

    function evaluateHoldout(
      rows,
      gameIds,
      settings,
      modelIds,
      hasAllDcc
    ) {
      const split = buildHoldoutGameSplit(
        gameIds,
        settings
      );

      if (!split) {
        return {
          strategy: "GAME_LEVEL_HOLDOUT",
          skippedReason: "NEED_AT_LEAST_TWO_GAMES",
          trainGameIds: [],
          testGameIds: [],
          trainPositionCount: 0,
          testPositionCount: 0,
          fit: {},
          models: emptyModelMap(
            modelIds,
            hasAllDcc ? null : "MISSING_DCC_SENSORS"
          ),
          pairedBootstrap: emptyModelMap(modelIds)
        };
      }

      const trainIndices = selectIndicesByGames(
        rows,
        split.trainGameIds
      );

      const testIndices = selectIndicesByGames(
        rows,
        split.testGameIds
      );

      const trainRows = selectRows(rows, trainIndices);
      const testRows = selectRows(rows, testIndices);

      const fitted = fitAndPredict(
        trainRows,
        testRows,
        settings,
        hasAllDcc
      );

      const metrics = metricsForPredictionMap(
        testRows,
        fitted.predictions,
        modelIds,
        settings,
        "HOLDOUT"
      );

      return {
        strategy: "GAME_LEVEL_HOLDOUT",
        skippedReason: null,
        trainGameIds: split.trainGameIds,
        testGameIds: split.testGameIds,
        trainPositionCount: trainRows.length,
        testPositionCount: testRows.length,
        fit: fitted.fitInfo,
        models: metrics.models,
        pairedBootstrap: metrics.pairedBootstrap
      };
    }

    function evaluateLogo(
      rows,
      gameIds,
      settings,
      modelIds,
      hasAllDcc
    ) {
      const configuration = buildLogoFolds(
        gameIds,
        settings
      );

      if (configuration.folds.length === 0) {
        return {
          strategy: "UNAVAILABLE",
          skippedReason: "NEED_AT_LEAST_TWO_GAMES",
          folds: [],
          positionCount: 0,
          models: emptyModelMap(
            modelIds,
            hasAllDcc ? null : "MISSING_DCC_SENSORS"
          ),
          pairedBootstrap: emptyModelMap(modelIds)
        };
      }

      const outOfFold = Object.create(null);

      for (const id of modelIds) {
        outOfFold[id] = id === "C3" && !hasAllDcc
          ? null
          : new Array(rows.length).fill(null);
      }

      const foldReports = [];

      for (
        let foldIndex = 0;
        foldIndex < configuration.folds.length;
        foldIndex++
      ) {
        const fold = configuration.folds[foldIndex];

        const trainIndices = selectIndicesByGames(
          rows,
          fold.trainGameIds
        );

        const testIndices = selectIndicesByGames(
          rows,
          fold.testGameIds
        );

        const trainRows = selectRows(rows, trainIndices);
        const testRows = selectRows(rows, testIndices);

        const fitted = fitAndPredict(
          trainRows,
          testRows,
          settings,
          hasAllDcc
        );

        for (const id of modelIds) {
          if (outOfFold[id] === null) {
            continue;
          }

          const prediction = fitted.predictions[id];

          if (!prediction) {
            continue;
          }

          for (let i = 0; i < testIndices.length; i++) {
            outOfFold[id][testIndices[i]] =
              prediction[i];
          }
        }

        foldReports.push({
          fold: foldIndex + 1,
          trainGameIds: fold.trainGameIds,
          testGameIds: fold.testGameIds,
          trainPositionCount: trainRows.length,
          testPositionCount: testRows.length
        });
      }

      const predictions = Object.create(null);

      for (const id of modelIds) {
        predictions[id] = outOfFold[id];

        if (
          predictions[id] &&
          predictions[id].some(
            (value) => value === null
          )
        ) {
          predictions[id] = null;
        }
      }

      const metrics = metricsForPredictionMap(
        rows,
        predictions,
        modelIds,
        settings,
        "LOGO"
      );

      return {
        strategy: configuration.strategy,
        skippedReason: null,
        folds: foldReports,
        positionCount: rows.length,
        models: metrics.models,
        pairedBootstrap: metrics.pairedBootstrap
      };
    }

    function buildTopLevelModels(
      modelIds,
      holdout,
      logo
    ) {
      const result = Object.create(null);

      const baselineHoldout = holdout.models.C0;
      const baselineLogo = logo.models.C0;

      for (const id of modelIds) {
        const holdoutMetrics = holdout.models[id];
        const logoMetrics = logo.models[id];

        const holdoutDelta =
          holdoutMetrics &&
          baselineHoldout &&
          typeof holdoutMetrics.brier === "number"
            ? baselineHoldout.brier -
              holdoutMetrics.brier
            : null;

        const logoDelta =
          logoMetrics &&
          baselineLogo &&
          typeof logoMetrics.brier === "number"
            ? baselineLogo.brier -
              logoMetrics.brier
            : null;

        result[id] = {
          id,
          holdout: holdoutMetrics,
          logo: logoMetrics,
          holdoutDeltaBrier: holdoutDelta,
          logoDeltaBrier: logoDelta,
          holdoutCi:
            holdout.pairedBootstrap[id] || null,
          logoCi:
            logo.pairedBootstrap[id] || null,
          skippedReason:
            id === "C3" &&
            holdoutMetrics === null &&
            logoMetrics === null
              ? "MISSING_DCC_SENSORS"
              : null
        };
      }

      return result;
    }

    function evaluateHoldoutAndLogo(input, options) {
      const settings = resolveSettings(options);

      const extracted = extractSoftDataset(
        input,
        options
      );

      const rows = extracted.positions;
      const gameIds = extracted.gameIds;

      const modelIds = buildModelIds(settings);

      const hasAllDcc =
        extracted.noDccSensors === 0 &&
        rows.length > 0;

      const holdout = evaluateHoldout(
        rows,
        gameIds,
        settings,
        modelIds,
        hasAllDcc
      );

      const logo = evaluateLogo(
        rows,
        gameIds,
        settings,
        modelIds,
        hasAllDcc
      );

      const models = buildTopLevelModels(
        modelIds,
        holdout,
        logo
      );

      const readinessReasons = [];

      if (rows.length < settings.minPositions) {
        readinessReasons.push(
          "INSUFFICIENT_SOFT_POSITIONS"
        );
      }

      if (extracted.gameCount < settings.minGames) {
        readinessReasons.push(
          "INSUFFICIENT_GAMES"
        );
      }

      if (extracted.noDccSensors > 0) {
        readinessReasons.push(
          "MISSING_DCC_SENSORS"
        );
      }

      const empiricalReady =
        rows.length >= settings.minPositions &&
        extracted.gameCount >= settings.minGames &&
        extracted.noDccSensors === 0;

      let bestCandidateId = null;
      let bestScore = Infinity;

      let candidateNeedsReview = false;

      for (const id of modelIds) {
        if (id === "C0") {
          continue;
        }

        const model = models[id];

        if (
          !model ||
          typeof model.holdoutDeltaBrier !== "number" ||
          typeof model.logoDeltaBrier !== "number"
        ) {
          continue;
        }

        const score =
          model.holdout.brier +
          model.logo.brier;

        if (score < bestScore) {
          bestScore = score;
          bestCandidateId = id;
        }

        const beatsBoth =
          model.holdoutDeltaBrier > 0 &&
          model.logoDeltaBrier > 0;

        const holdoutSignificant =
          model.holdoutCi !== null &&
          model.holdoutCi.lower > 0;

        const logoSignificant =
          model.logoCi !== null &&
          model.logoCi.lower > 0;

        if (
          beatsBoth &&
          holdoutSignificant &&
          logoSignificant
        ) {
          candidateNeedsReview = true;
        }
      }

      let verdict;

      if (!empiricalReady) {
        verdict = VERDICTS.INSUFFICIENT;
      } else if (candidateNeedsReview) {
        verdict = VERDICTS.CANDIDATE_REVIEW;
      } else {
        verdict = VERDICTS.STOP;
      }

      const report = {
        schema: SCHEMA,
        version: VERSION,
        shadowPolicy: {
          shadowOnly: true,
          productionGoPassed: false,
          rawCpMutated: false,
          dccMutated: false,
          endEvalMutated: false,
          currentChannelMutated: false,
          lc0Held: true
        },
        empiricalReady,
        readinessReasons,
        counts: {
          softCount: rows.length,
          gameCount: extracted.gameCount,
          gameIds: gameIds.slice(),
          noDccSensors: extracted.noDccSensors,
          exactExcludedCount: extracted.exactExcludedCount,
          rejectedCount: extracted.rejectedCount
        },
        holdout,
        logo,
        models,
        bestCandidateId,
        verdict
      };

      report.reportSha256 = sha256Hex(
        canonicalJson(report)
      );

      return deepFreeze(report);
    }

    function evaluateFromCollector(collector, options) {
      if (!isObject(collector)) {
        throw new TypeError("collector must be an object.");
      }

      assertShadowPolicy(options);

      const exportFunction = safeRead(
        collector,
        "exportDataset"
      );

      if (typeof exportFunction !== "function") {
        throw new TypeError(
          "collector.exportDataset must be a data-property function."
        );
      }

      const dataset = Reflect.apply(
        exportFunction,
        collector,
        []
      );

      if (!isObject(dataset)) {
        throw new TypeError(
          "collector.exportDataset() returned an invalid dataset."
        );
      }

      const datasetSha256 = safeRead(
        dataset,
        "datasetSha256"
      );

      const report = evaluateHoldoutAndLogo(
        dataset,
        options
      );

      if (
        datasetSha256 === undefined ||
        datasetSha256 === null
      ) {
        return report;
      }

      if (
        typeof datasetSha256 !== "string" ||
        datasetSha256.trim().length === 0
      ) {
        throw new TypeError(
          "datasetSha256 must be a nonempty string."
        );
      }

      const extended = Object.create(null);

      for (const key of Object.keys(report)) {
        if (key !== "reportSha256") {
          extended[key] = safeRead(report, key);
        }
      }

      extended.datasetSha256 = datasetSha256;

      extended.reportSha256 = sha256Hex(
        canonicalJson(extended)
      );

      return deepFreeze(extended);
    }

    function canonicalJson(value) {
      if (value === null) {
        return "null";
      }

      if (typeof value === "string") {
        return JSON.stringify(value);
      }

      if (typeof value === "boolean") {
        return value ? "true" : "false";
      }

      if (typeof value === "number") {
        if (!Number.isFinite(value)) {
          throw new TypeError(
            "Canonical JSON does not accept non-finite numbers."
          );
        }

        return JSON.stringify(
          Object.is(value, -0) ? 0 : value
        );
      }

      if (Array.isArray(value)) {
        const elements = readArray(
          value,
          "canonical JSON array"
        );

        return (
          "[" +
          elements.map((item) =>
            canonicalJson(item === undefined ? null : item)
          ).join(",") +
          "]"
        );
      }

      if (isObject(value)) {
        const keys = Object.keys(value).sort();
        const fields = [];

        for (const key of keys) {
          const item = safeRead(value, key);

          if (item === undefined) {
            continue;
          }

          fields.push(
            JSON.stringify(key) +
            ":" +
            canonicalJson(item)
          );
        }

        return "{" + fields.join(",") + "}";
      }

      throw new TypeError(
        "Unsupported canonical JSON value."
      );
    }

    /*
     * Pure JavaScript SHA-256 (FIPS 180-4).
     * No crypto module or browser-specific dependency.
     */
    function utf8Bytes(input) {
      const string = String(input);

      if (typeof TextEncoder === "function") {
        return Array.from(
          new TextEncoder().encode(string)
        );
      }

      const bytes = [];

      for (let i = 0; i < string.length; i++) {
        let code = string.charCodeAt(i);

        if (
          code >= 0xD800 &&
          code <= 0xDBFF &&
          i + 1 < string.length
        ) {
          const next = string.charCodeAt(i + 1);

          if (next >= 0xDC00 && next <= 0xDFFF) {
            code =
              0x10000 +
              ((code - 0xD800) << 10) +
              (next - 0xDC00);

            i++;
          }
        }

        if (code <= 0x7F) {
          bytes.push(code);
        } else if (code <= 0x7FF) {
          bytes.push(
            0xC0 | (code >>> 6),
            0x80 | (code & 0x3F)
          );
        } else if (code <= 0xFFFF) {
          bytes.push(
            0xE0 | (code >>> 12),
            0x80 | ((code >>> 6) & 0x3F),
            0x80 | (code & 0x3F)
          );
        } else {
          bytes.push(
            0xF0 | (code >>> 18),
            0x80 | ((code >>> 12) & 0x3F),
            0x80 | ((code >>> 6) & 0x3F),
            0x80 | (code & 0x3F)
          );
        }
      }

      return bytes;
    }

    const SHA256_K = Object.freeze([
      0x428a2f98, 0x71374491, 0xb5c0fbcf,
      0xe9b5dba5, 0x3956c25b, 0x59f111f1,
      0x923f82a4, 0xab1c5ed5, 0xd807aa98,
      0x12835b01, 0x243185be, 0x550c7dc3,
      0x72be5d74, 0x80deb1fe, 0x9bdc06a7,
      0xc19bf174, 0xe49b69c1, 0xefbe4786,
      0x0fc19dc6, 0x240ca1cc, 0x2de92c6f,
      0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8,
      0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
      0x06ca6351, 0x14292967, 0x27b70a85,
      0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
      0x650a7354, 0x766a0abb, 0x81c2c92e,
      0x92722c85, 0xa2bfe8a1, 0xa81a664b,
      0xc24b8b70, 0xc76c51a3, 0xd192e819,
      0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c,
      0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
      0x5b9cca4f, 0x682e6ff3, 0x748f82ee,
      0x78a5636f, 0x84c87814, 0x8cc70208,
      0x90befffa, 0xa4506ceb, 0xbef9a3f7,
      0xc67178f2
    ]);

    function rotateRight(value, amount) {
      return (
        (value >>> amount) |
        (value << (32 - amount))
      ) >>> 0;
    }

    function sha256Hex(input) {
      const bytes = utf8Bytes(input);
      const originalLength = bytes.length;
      const bitLength = originalLength * 8;

      const paddedLength =
        Math.ceil((originalLength + 9) / 64) * 64;

      const message = new Uint8Array(paddedLength);

      for (let i = 0; i < originalLength; i++) {
        message[i] = bytes[i];
      }

      message[originalLength] = 0x80;

      const highBits = Math.floor(
        bitLength / 4294967296
      );

      const lowBits = bitLength >>> 0;

      const lengthOffset = paddedLength - 8;

      message[lengthOffset] =
        (highBits >>> 24) & 0xFF;

      message[lengthOffset + 1] =
        (highBits >>> 16) & 0xFF;

      message[lengthOffset + 2] =
        (highBits >>> 8) & 0xFF;

      message[lengthOffset + 3] =
        highBits & 0xFF;

      message[lengthOffset + 4] =
        (lowBits >>> 24) & 0xFF;

      message[lengthOffset + 5] =
        (lowBits >>> 16) & 0xFF;

      message[lengthOffset + 6] =
        (lowBits >>> 8) & 0xFF;

      message[lengthOffset + 7] =
        lowBits & 0xFF;

      let h0 = 0x6a09e667;
      let h1 = 0xbb67ae85;
      let h2 = 0x3c6ef372;
      let h3 = 0xa54ff53a;
      let h4 = 0x510e527f;
      let h5 = 0x9b05688c;
      let h6 = 0x1f83d9ab;
      let h7 = 0x5be0cd19;

      const words = new Uint32Array(64);

      for (
        let offset = 0;
        offset < paddedLength;
        offset += 64
      ) {
        for (let i = 0; i < 16; i++) {
          const index = offset + i * 4;

          words[i] = (
            (message[index] << 24) |
            (message[index + 1] << 16) |
            (message[index + 2] << 8) |
            message[index + 3]
          ) >>> 0;
        }

        for (let i = 16; i < 64; i++) {
          const x = words[i - 15];
          const y = words[i - 2];

          const sigma0 =
            rotateRight(x, 7) ^
            rotateRight(x, 18) ^
            (x >>> 3);

          const sigma1 =
            rotateRight(y, 17) ^
            rotateRight(y, 19) ^
            (y >>> 10);

          words[i] = (
            words[i - 16] +
            sigma0 +
            words[i - 7] +
            sigma1
          ) >>> 0;
        }

        let a = h0;
        let b = h1;
        let c = h2;
        let d = h3;
        let e = h4;
        let f = h5;
        let g = h6;
        let h = h7;

        for (let i = 0; i < 64; i++) {
          const sum1 =
            rotateRight(e, 6) ^
            rotateRight(e, 11) ^
            rotateRight(e, 25);

          const choice =
            (e & f) ^ (~e & g);

          const temp1 = (
            h +
            sum1 +
            choice +
            SHA256_K[i] +
            words[i]
          ) >>> 0;

          const sum0 =
            rotateRight(a, 2) ^
            rotateRight(a, 13) ^
            rotateRight(a, 22);

          const majority =
            (a & b) ^
            (a & c) ^
            (b & c);

          const temp2 = (
            sum0 + majority
          ) >>> 0;

          h = g;
          g = f;
          f = e;
          e = (d + temp1) >>> 0;
          d = c;
          c = b;
          b = a;
          a = (temp1 + temp2) >>> 0;
        }

        h0 = (h0 + a) >>> 0;
        h1 = (h1 + b) >>> 0;
        h2 = (h2 + c) >>> 0;
        h3 = (h3 + d) >>> 0;
        h4 = (h4 + e) >>> 0;
        h5 = (h5 + f) >>> 0;
        h6 = (h6 + g) >>> 0;
        h7 = (h7 + h) >>> 0;
      }

      return [
        h0, h1, h2, h3,
        h4, h5, h6, h7
      ].map((value) =>
        value.toString(16).padStart(8, "0")
      ).join("");
    }

    return Object.freeze({
      VERSION,
      SCHEMA,
      SHADOW_POLICY,
      VERDICTS,
      DEFAULT_MIN_POSITIONS,
      DEFAULT_MIN_GAMES,
      DEFAULT_SEED,
      DEFAULT_L2_LAMBDAS,
      DEFAULT_MAX_LOGO_GAMES,
      DEFAULT_BOOTSTRAP_SAMPLES,
      DCC_SENSORS,

      safeRead,
      deepFreeze,
      canonicalGameId,
      canonicalJson,
      sha256Hex,
      mulberry32,

      extractSoftDataset,
      evaluateHoldoutAndLogo,
      evaluateFromCollector,

      // Deterministic diagnostic primitives.
      fitTemperature,
      fitPava,
      pairedGameClusterBootstrap
    });
  }
);
