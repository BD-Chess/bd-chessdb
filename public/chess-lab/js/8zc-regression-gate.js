// FILE: public/chess-lab/js/8zc-regression-gate.js
/*
 * ChessDCC / BD × AI Lab / MDL×DCC
 * AI8 TEAMWORK R6 — Krog 6 — K4
 * Multi-game Drift & Brier Regression Gate
 *
 * VERSION: 1.0.0-gate-r6
 * SCOPE: LAB_ONLY
 *
 * Verified integration references: GitHub main
 *   8zc-empirical-arena.js
 *     6266ed1b624877b2fa55a417743e41cbe1433320
 *   8zc-cdb-wdl-calibration.js
 *     5402d373248cc949a37b0cc87bc341ac9aa21
 *   8zc-shadow-arbitration.js
 *     d8a3d72f8f0423d5b865ab204829a2b424a24540
 *
 * No external dependencies.
 * No network, storage, engine, DOM or timer side effects.
 * No modification of CURRENT, Lc0 HELD, Raw CP, DCC or EndEval.
 * No automatic model fitting or model selection.
 * No automatic production activation.
 *
 * Statistical contract:
 *   p = expectedScore = P(win) + 0.5 * P(draw)
 *   y = actual game result from the same perspective.
 *   Brier = mean((p - y)^2), excluding theoretical exact rows.
 *   ECE = fixed equal-width expected-score calibration error.
 *
 * Positive candidate-minus-baseline delta means regression.
 * EmpiricalArena's deltaBrier has the opposite convention:
 * improvement relative to C0. It is reported separately.
 *
 * Krog 4 reports without ECE cannot independently establish
 * an ECE regression result. Missing metrics are never zero-filled.
 *
 * Threshold decisions for this implementation:
 *   Brier regression: 0.005 absolute
 *   ECE regression:   0.020 absolute
 *   PSI warning:      0.100
 *   PSI failure:      0.250
 *   Exact loss:       zero tolerance
 *   Minimum sample:   300 soft positions per population
 *   Minimum stratum:  20 soft positions and two games
 *
 * These numerical thresholds are proposed conservative R6 defaults,
 * not thresholds independently confirmed by a new empirical study.
 *
 * Evidence scope:
 * Existing integration API contracts inspected on GitHub main.
 * Drive/SharePoint/project mirrors were not independently reconciled.
 * The accompanying test suite has not been executed in this session.
 *
 * Snapshot signatures are deterministic noncryptographic fingerprints.
 * They are not substitutes for externally verified SHA-256 receipts.
 */

(function (root, factory) {
  'use strict';

  if (
    typeof module === 'object' &&
    module &&
    module.exports
  ) {
    module.exports = factory(root);
  } else {
    root.ChessRegressionGate = factory(root);
  }
}(
  typeof globalThis !== 'undefined' ? globalThis : this,
  function (root) {
    'use strict';

    const VERSION = '1.0.0-gate-r6';
    const SCOPE = 'LAB_ONLY';

    const SNAPSHOT_SCHEMA = 'chessdcc.regression.snapshot.v1';
    const METRIC_DEFINITION = 'scalar_expected_score_soft_v1';

    const EPS = 1e-12;
    const PSI_EPS = 1e-6;
    const DEFAULT_ECE_BINS = 10;

    const MIN_STRATUM_POSITIONS = 20;
    const MIN_STRATUM_GAMES = 2;
    const MIN_EMPIRICAL_GAMES = 13;

    const PSI_WARNING_THRESHOLD = 0.10;
    const EXACT_CP_THRESHOLD = 10000;

    const GATE_THRESHOLDS = Object.freeze({
      maxDeltaBrierRegression: 0.005,
      maxEceDrift: 0.020,
      maxExactLossCount: 0,
      maxPsiDrift: 0.250,
      minBaselinePositions: 300,
      minCandidatePositions: 300
    });

    const PHASES = Object.freeze([
      'opening',
      'middlegame',
      'endgame',
      'unknown'
    ]);

    const SHARPNESS = Object.freeze([
      'sharp',
      'quiet',
      'unknown'
    ]);

    const CP_EDGES = Object.freeze([
      -10000,
      -300,
      -100,
      -30,
      30,
      100,
      300,
      10000
    ]);

    const CP_LABELS = Object.freeze([
      'exact-negative',
      'lt-minus-300',
      'minus-300-to-minus-100',
      'minus-100-to-minus-30',
      'balanced',
      '30-to-100',
      '100-to-300',
      '300-plus',
      'exact-positive'
    ]);

    const SCORE_EDGES = Object.freeze([
      0.10,
      0.25,
      0.40,
      0.60,
      0.75,
      0.90
    ]);

    const SCORE_LABELS = Object.freeze([
      '0-0.10',
      '0.10-0.25',
      '0.25-0.40',
      '0.40-0.60',
      '0.60-0.75',
      '0.75-0.90',
      '0.90-1'
    ]);

    const MODEL_IDS = Object.freeze([
      'C0', 'C1', 'C2', 'C3'
    ]);

    const PREDICTION_SOURCES = Object.freeze([
      'explicit',
      'reported',
      'explicit-model',
      'fallback'
    ]);

    const EMPIRICAL_GATE_NAMES = Object.freeze([
      'minimumGames',
      'minimumPositions',
      'verifiedRealProvenance',
      'zeroGameLeakage',
      'positionConservation',
      'independentTestGames',
      'calibrationAvailable',
      'nonzeroBaselineBrier',
      'positiveDeltaBrier',
      'positiveCi95Low',
      'exactProtection',
      'zeroInvariantErrors'
    ]);

    const SHA256_RE = /^[a-f0-9]{64}$/i;

    const finite = value =>
      typeof value === 'number' &&
      Number.isFinite(value);

    const object = value =>
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value);

    const own = (value, key) =>
      Object.prototype.hasOwnProperty.call(value, key);

    const lexical = (a, b) =>
      a < b ? -1 : a > b ? 1 : 0;

    const clamp01 = value =>
      Math.max(0, Math.min(1, value));

    function cleanZero(value) {
      return Math.abs(value) <= EPS ? 0 : value;
    }

    function probability(value, name) {
      if (!finite(value) || value < 0 || value > 1) {
        throw new RangeError(name + ' must be in [0,1]');
      }

      return value;
    }

    function integer(value, name, minimum = 0) {
      if (
        !Number.isSafeInteger(value) ||
        value < minimum
      ) {
        throw new RangeError(name + ' must be a safe integer');
      }

      return value;
    }

    function identifier(value, name) {
      if (Number.isSafeInteger(value)) {
        return String(value);
      }

      if (
        typeof value === 'string' &&
        value.trim().length > 0
      ) {
        return value.trim();
      }

      throw new TypeError(name + ' required');
    }

    function optionalIdentifier(value, name) {
      return value == null
        ? null
        : identifier(value, name);
    }

    function validTarget(value) {
      return value === 0 ||
        value === 0.5 ||
        value === 1;
    }

    function validateOptions(opts) {
      if (!object(opts)) {
        throw new TypeError('options must be an object');
      }

      if (
        opts.deps !== undefined &&
        !object(opts.deps)
      ) {
        throw new TypeError('deps must be an object');
      }

      if (opts.thresholds !== undefined) {
        throw new Error(
          'R6 regression thresholds are immutable'
        );
      }

      return opts;
    }

    function getEceBins(opts) {
      const count = opts.eceBins ?? DEFAULT_ECE_BINS;

      if (
        !Number.isSafeInteger(count) ||
        count < 2 ||
        count > 100
      ) {
        throw new RangeError('eceBins must be in [2,100]');
      }

      return count;
    }

    /*
     * Detached JSON-compatible copy with strict finite guards.
     * Rejects functions, cyclic objects and unsupported values.
     * Object keys are sorted for deterministic serialization.
     */
    function copyJson(value, seen = new Set()) {
      if (
        value === null ||
        typeof value === 'boolean' ||
        typeof value === 'string'
      ) {
        return value;
      }

      if (typeof value === 'number') {
        if (!finite(value)) {
          throw new TypeError('nonfinite numeric value');
        }

        return value === 0 ? 0 : value;
      }

      if (typeof value !== 'object') {
        throw new TypeError('unsupported JSON value');
      }

      if (seen.has(value)) {
        throw new TypeError('cyclic input');
      }

      seen.add(value);

      let result;

      if (Array.isArray(value)) {
        result = [];

        for (let i = 0; i < value.length; i++) {
          if (!own(value, i)) {
            throw new TypeError('sparse input array');
          }

          result.push(copyJson(value[i], seen));
        }
      } else {
        const prototype = Object.getPrototypeOf(value);

        if (
          prototype !== Object.prototype &&
          prototype !== null
        ) {
          throw new TypeError('plain JSON object required');
        }

        result = Object.create(null);

        for (const key of Object.keys(value).sort(lexical)) {
          if (value[key] !== undefined) {
            result[key] = copyJson(value[key], seen);
          }
        }
      }

      seen.delete(value);

      return result;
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

    function canonical(value) {
      return JSON.stringify(copyJson(value));
    }

    /*
     * FNV-1a 64-bit over UTF-16LE code units.
     * Reproducible across Node and modern browsers.
     * Noncryptographic fingerprint, not source authentication.
     */
    function fingerprint(value) {
      const text = canonical(value);

      let hash = 0xcbf29ce484222325n;

      const prime = 0x100000001b3n;
      const mask = 0xffffffffffffffffn;

      for (let i = 0; i < text.length; i++) {
        const code = text.charCodeAt(i);

        hash ^= BigInt(code & 255);
        hash = (hash * prime) & mask;

        hash ^= BigInt(code >>> 8);
        hash = (hash * prime) & mask;
      }

      return hash.toString(16).padStart(16, '0');
    }

    /*
     * Explicit null disables an individual dependency.
     * Dependencies are resolved lazily.
     */
    function dependency(opts, name) {
      const aliases = {
        ChessEmpiricalArena: 'empirical',
        ChessCdbWdlCalibration: 'calibration',
        ChessShadowArbitration: 'shadow'
      };

      if (opts.deps) {
        if (own(opts.deps, name)) {
          return opts.deps[name];
        }

        const alias = aliases[name];

        if (own(opts.deps, alias)) {
          return opts.deps[alias];
        }
      }

      if (opts.useGlobals !== false && root) {
        return root[name] ?? null;
      }

      return null;
    }

    function logistic(cp) {
      const z = cp * Math.log(10) / 400;

      const p = z >= 0
        ? 1 / (1 + Math.exp(-z))
        : Math.exp(z) / (1 + Math.exp(z));

      return Math.max(1e-9, Math.min(1 - 1e-9, p));
    }

    /*
     * EXACT PROTECTION
     *
     * Verified TB > explicit mate > signed CP sentinel.
     * The actual played-game outcome is not substituted for
     * the theoretical exact outcome.
     */
    function parseTablebase(row) {
      let result = null;

      function merge(value) {
        if (![-1, 0, 1].includes(value)) {
          throw new TypeError('invalid tablebase outcome');
        }

        if (result !== null && result !== value) {
          throw new Error('conflicting tablebase outcomes');
        }

        result = value;
      }

      if (row.tbOutcome != null) {
        merge(row.tbOutcome);
      }

      const tb = row.tablebase;

      if (tb == null || tb === false) {
        return result;
      }

      if ([-1, 0, 1].includes(tb)) {
        merge(tb);
      } else if (tb === 'win') {
        merge(1);
      } else if (tb === 'draw') {
        merge(0);
      } else if (tb === 'loss') {
        merge(-1);
      } else if (
        object(tb) &&
        tb.verified === true
      ) {
        merge(tb.outcome);
      } else {
        throw new TypeError(
          'tablebase requires a verified explicit outcome'
        );
      }

      return result;
    }

    function parseMate(value) {
      if (
        value == null ||
        value === false ||
        value === 0
      ) {
        return null;
      }

      if (!Number.isSafeInteger(value)) {
        throw new TypeError('mate must be a signed integer');
      }

      return value;
    }

    function exactOutcome(cp, mate, tbOutcome) {
      if (tbOutcome !== null) {
        return {
          score: (tbOutcome + 1) / 2,
          source: 'tablebase'
        };
      }

      if (mate !== null) {
        return {
          score: mate > 0 ? 1 : 0,
          source: 'mate'
        };
      }

      if (cp >= EXACT_CP_THRESHOLD) {
        return {
          score: 1,
          source: 'cp_sentinel'
        };
      }

      if (cp <= -EXACT_CP_THRESHOLD) {
        return {
          score: 0,
          source: 'cp_sentinel'
        };
      }

      return null;
    }

    function baselineExpectedScore(cp, exact, opts) {
      if (exact) {
        return exact.score;
      }

      const fallback = logistic(cp);

      const arena = dependency(
        opts,
        'ChessEmpiricalArena'
      );

      const calibration = dependency(
        opts,
        'ChessCdbWdlCalibration'
      );

      for (const api of [arena, calibration]) {
        if (
          api &&
          typeof api.baselineExpectedScore === 'function'
        ) {
          const result = probability(
            api.baselineExpectedScore(cp),
            'dependency baseline score'
          );

          if (Math.abs(result - fallback) > EPS) {
            throw new Error(
              'C0 baseline dependency contract mismatch'
            );
          }
        }
      }

      return fallback;
    }

    /*
     * FEN handling is metadata normalization, not
     * independent chess legality or reachability validation.
     */
    function normalizeFen(value) {
      if (value == null) {
        return null;
      }

      if (typeof value !== 'string') {
        throw new TypeError('FEN must be a string');
      }

      const fields = value.trim().split(/\s+/);

      if (
        fields.length !== 6 ||
        !['w', 'b'].includes(fields[1])
      ) {
        throw new TypeError('invalid FEN metadata');
      }

      const ranks = fields[0].split('/');

      if (ranks.length !== 8) {
        throw new TypeError('invalid FEN board');
      }

      for (const rank of ranks) {
        let squares = 0;

        for (const symbol of rank) {
          if (/[1-8]/.test(symbol)) {
            squares += Number(symbol);
          } else if (/[prnbqkPRNBQK]/.test(symbol)) {
            squares++;
          } else {
            throw new TypeError('invalid FEN symbol');
          }
        }

        if (squares !== 8) {
          throw new TypeError('invalid FEN rank width');
        }
      }

      if (
        !/^(?:-|K?Q?k?q?)$/.test(fields[2]) ||
        !/^(?:-|[a-h][36])$/.test(fields[3]) ||
        !/^\d+$/.test(fields[4]) ||
        !/^\d+$/.test(fields[5])
      ) {
        throw new TypeError('invalid FEN metadata');
      }

      fields[4] = String(
        integer(Number(fields[4]), 'FEN halfmove')
      );

      fields[5] = String(
        integer(Number(fields[5]), 'FEN fullmove', 1)
      );

      return fields.join(' ');
    }

    function phaseOf(row, fen, ply) {
      if (row.phase != null) {
        const aliases = {
          middle: 'middlegame',
          'middle-game': 'middlegame',
          'end-game': 'endgame'
        };

        const phase = String(row.phase).toLowerCase();

        const normalized = own(aliases, phase)
          ? aliases[phase]
          : phase;

        if (!PHASES.includes(normalized)) {
          throw new TypeError('invalid phase');
        }

        return normalized;
      }

      /*
       * Material phase heuristic:
       * queen=4, rook=2, bishop/knight=1.
       * Initial non-pawn material phase weight = 24.
       */
      if (fen !== null) {
        let material = 0;

        const board = fen.split(' ')[0];

        for (const piece of board.toLowerCase()) {
          if (piece === 'q') material += 4;
          else if (piece === 'r') material += 2;
          else if (piece === 'b' || piece === 'n') {
            material++;
          }
        }

        if (material <= 6) {
          return 'endgame';
        }

        if (
          ply !== null &&
          ply < 20 &&
          material >= 18
        ) {
          return 'opening';
        }

        return 'middlegame';
      }

      if (ply === null) {
        return 'unknown';
      }

      if (ply < 20) return 'opening';
      if (ply >= 80) return 'endgame';

      return 'middlegame';
    }

    function sharpnessOf(row, opts) {
      if (row.sharpness != null) {
        if (!SHARPNESS.includes(row.sharpness)) {
          throw new TypeError('invalid sharpness');
        }

        return row.sharpness;
      }

      if (row.sharp != null) {
        if (typeof row.sharp !== 'boolean') {
          throw new TypeError('sharp must be boolean');
        }

        return row.sharp ? 'sharp' : 'quiet';
      }

      const sensors = row.dccSensors;

      if (sensors == null) {
        return 'unknown';
      }

      if (!object(sensors)) {
        throw new TypeError('invalid DCC sensors');
      }

      for (const key of [
        'stability',
        'volatility',
        'volatilityNormalized',
        'complexity'
      ]) {
        if (
          sensors[key] != null &&
          !finite(sensors[key])
        ) {
          throw new TypeError(
            'invalid DCC sensor: ' + key
          );
        }
      }

      const hasData = [
        sensors.stability,
        sensors.volatility,
        sensors.volatilityNormalized,
        sensors.complexity
      ].some(finite) || typeof sensors.tunnel === 'boolean';

      if (!hasData) {
        return 'unknown';
      }

      const stability = finite(sensors.stability)
        ? clamp01(sensors.stability)
        : 0.5;

      const rawVolatility = finite(sensors.volatility)
        ? clamp01(sensors.volatility / 40)
        : 0.25;

      const complexity = finite(sensors.complexity)
        ? clamp01(sensors.complexity)
        : 0.4;

      const shadow = dependency(
        opts,
        'ChessShadowArbitration'
      );

      /*
       * Only pure normalization may be called.
       * Never call observePosition(), reset() or any ledger API.
       */
      if (
        shadow &&
        typeof shadow.normalizeDccSensors === 'function'
      ) {
        const normalized = shadow.normalizeDccSensors(
          copyJson(sensors)
        );

        if (
          !object(normalized) ||
          !finite(normalized.stability) ||
          !finite(normalized.volatility) ||
          !finite(normalized.complexity) ||
          Math.abs(normalized.stability - stability) > EPS ||
          Math.abs(normalized.volatility - rawVolatility) > EPS ||
          Math.abs(normalized.complexity - complexity) > EPS
        ) {
          throw new Error(
            'shadow sensor normalization contract mismatch'
          );
        }
      }

      const volatility = finite(
        sensors.volatilityNormalized
      )
        ? clamp01(sensors.volatilityNormalized)
        : rawVolatility;

      const risk = (
        1 - stability +
        volatility +
        complexity
      ) / 3;

      return risk >= 0.5 || sensors.tunnel === true
        ? 'sharp'
        : 'quiet';
    }

    function parseWdl(value) {
      if (value == null) {
        return null;
      }

      let win;
      let draw;
      let loss;

      if (
        Array.isArray(value) &&
        value.length === 3
      ) {
        [win, draw, loss] = value;
      } else if (object(value)) {
        win = value.win ?? value.w;
        draw = value.draw ?? value.d;
        loss = value.loss ?? value.l;
      } else {
        throw new TypeError('invalid WDL distribution');
      }

      probability(win, 'WDL win');
      probability(draw, 'WDL draw');
      probability(loss, 'WDL loss');

      if (
        Math.abs(win + draw + loss - 1) > 1e-8
      ) {
        throw new RangeError('WDL probabilities must sum to 1');
      }

      return clamp01(win + 0.5 * draw);
    }

    function resolvePrediction(
      row,
      cp,
      mate,
      tbOutcome,
      exact,
      opts
    ) {
      const supplied = [];

      for (const key of [
        'expectedScore',
        'prediction',
        'calibratedScore'
      ]) {
        if (row[key] != null) {
          supplied.push(
            probability(row[key], key)
          );
        }
      }

      const wdl = parseWdl(row.wdl);

      if (wdl !== null) {
        supplied.push(wdl);
      }

      if (supplied.length) {
        const score = supplied[0];

        if (
          supplied.some(p => Math.abs(p - score) > EPS)
        ) {
          throw new Error('conflicting prediction fields');
        }

        const source = row.predictionSource ?? 'explicit';

        if (!PREDICTION_SOURCES.includes(source)) {
          throw new TypeError('invalid prediction source');
        }

        /*
         * Do not override a supplied incorrect exact prediction.
         * The gate must detect, not repair, exact regression.
         */
        return {
          score,
          source
        };
      }

      if (opts.model != null) {
        const calibration = dependency(
          opts,
          'ChessCdbWdlCalibration'
        );

        if (
          !calibration ||
          typeof calibration.calibrateScore !== 'function'
        ) {
          if (
            opts.model === 'C0' ||
            opts.model.id === 'C0'
          ) {
            return {
              score: baselineExpectedScore(
                cp, exact, opts
              ),
              source: 'explicit-model'
            };
          }

          throw new Error(
            'explicit calibrated model requires calibration API'
          );
        }

        const prediction = calibration.calibrateScore({
          cp,
          mate,
          tbOutcome,
          dccSensors: copyJson(row.dccSensors ?? {}),
          model: copyJson(opts.model)
        });

        if (!object(prediction)) {
          throw new TypeError('invalid calibration response');
        }

        return {
          score: probability(
            prediction.expectedScore,
            'calibrated expected score'
          ),
          source: 'explicit-model'
        };
      }

      return {
        score: baselineExpectedScore(cp, exact, opts),
        source: 'fallback'
      };
    }

    function normalizeProvenance(value) {
      if (value == null) {
        return [];
      }

      const entries = Array.isArray(value)
        ? value
        : [value];

      const result = new Map();

      for (const entry of entries) {
        if (!object(entry)) {
          throw new TypeError('invalid provenance entry');
        }

        const kind = entry.kind ?? 'unknown';

        if (!['real', 'synthetic', 'unknown'].includes(kind)) {
          throw new TypeError('invalid provenance kind');
        }

        const source = identifier(
          entry.source,
          'provenance source'
        );

        let sha256 = null;

        if (entry.sha256 != null) {
          if (
            typeof entry.sha256 !== 'string' ||
            !SHA256_RE.test(entry.sha256)
          ) {
            throw new TypeError('invalid provenance SHA-256');
          }

          sha256 = entry.sha256.toLowerCase();
        }

        const normalized = {
          kind,
          source,
          sha256
        };

        result.set(
          canonical(normalized),
          normalized
        );
      }

      return [...result.entries()]
        .sort((a, b) => lexical(a[0], b[0]))
        .map(entry => entry[1]);
    }

    function normalizePopulationRow(raw, opts) {
      if (!object(raw)) {
        throw new TypeError('record object required');
      }

      const row = copyJson(raw);

      if (!finite(row.cp)) {
        throw new TypeError('finite CP required');
      }

      if (
        row.perspective != null &&
        !['stm', 'side-to-move'].includes(row.perspective)
      ) {
        throw new Error(
          'side-to-move perspective required'
        );
      }

      const fen = normalizeFen(row.fen);

      const ply = row.ply == null
        ? null
        : integer(row.ply, 'ply');

      const mate = parseMate(row.mate);
      const tbOutcome = parseTablebase(row);

      const exact = exactOutcome(
        row.cp,
        mate,
        tbOutcome
      );

      const prediction = resolvePrediction(
        row,
        row.cp,
        mate,
        tbOutcome,
        exact,
        opts
      );

      return {
        cp: row.cp,
        fen,
        ply,
        mate,
        tbOutcome,
        expectedScore: prediction.score,
        predictionSource: prediction.source,
        exactExpected: exact ? exact.score : null,
        exactSource: exact ? exact.source : null,
        phase: phaseOf(row, fen, ply),
        sharpness: sharpnessOf(row, opts)
      };
    }

    function targetOf(row, sideToMove) {
      let target = row.target;

      if (target != null && !validTarget(target)) {
        throw new TypeError('invalid game target');
      }

      if (row.result != null) {
        const results = {
          '1-0': 1,
          '0-1': 0,
          '1/2-1/2': 0.5
        };

        if (!own(results, row.result)) {
          throw new TypeError('invalid completed game result');
        }

        if (sideToMove === null) {
          throw new Error(
            'result conversion requires side to move'
          );
        }

        const whiteScore = results[row.result];

        const expected = sideToMove === 'w'
          ? whiteScore
          : 1 - whiteScore;

        if (target != null && target !== expected) {
          throw new Error(
            'target/result perspective mismatch'
          );
        }

        target = expected;
      }

      if (!validTarget(target)) {
        throw new TypeError('completed target required');
      }

      return target;
    }

    function normalizeRecord(raw, opts) {
      const row = normalizePopulationRow(raw, opts);

      const gameId = identifier(
        raw.gameId,
        'gameId'
      );

      const positionId = optionalIdentifier(
        raw.positionId,
        'positionId'
      );

      if (row.ply === null && positionId === null) {
        throw new TypeError(
          'ply or positionId required'
        );
      }

      const fenSide = row.fen === null
        ? null
        : row.fen.split(' ')[1];

      const suppliedSide = raw.sideToMove ?? null;

      if (
        suppliedSide !== null &&
        !['w', 'b'].includes(suppliedSide)
      ) {
        throw new TypeError('invalid sideToMove');
      }

      if (
        fenSide !== null &&
        suppliedSide !== null &&
        fenSide !== suppliedSide
      ) {
        throw new Error('FEN side-to-move mismatch');
      }

      const sideToMove = fenSide ?? suppliedSide;

      const inferredPlayer = sideToMove === 'w'
        ? raw.white
        : sideToMove === 'b'
          ? raw.black
          : null;

      const explicitPlayer = optionalIdentifier(
        raw.player,
        'player'
      );

      const sidePlayer = optionalIdentifier(
        inferredPlayer,
        'side-to-move player'
      );

      if (
        explicitPlayer !== null &&
        sidePlayer !== null &&
        explicitPlayer !== sidePlayer
      ) {
        throw new Error('player perspective mismatch');
      }

      const target = targetOf(raw, sideToMove);

      return {
        gameId,
        positionId,
        ply: row.ply,
        fen: row.fen,
        sideToMove,
        perspective: 'stm',
        player: explicitPlayer ?? sidePlayer,
        phase: row.phase,
        sharpness: row.sharpness,
        cp: row.cp,
        target,
        mate: row.mate,
        tbOutcome: row.tbOutcome,
        expectedScore: row.expectedScore,
        predictionSource: row.predictionSource,
        exactExpected: row.exactExpected,
        exactSource: row.exactSource,
        provenance: normalizeProvenance(raw.provenance)
      };
    }

    function positionKey(row) {
      return JSON.stringify([
        row.gameId,
        row.ply !== null ? 'ply' : 'positionId',
        row.ply !== null
          ? row.ply
          : row.positionId
      ]);
    }

    function normalizeRecords(records, opts) {
      if (!Array.isArray(records)) {
        throw new TypeError('records must be an array');
      }

      const result = [];
      const seen = new Set();
      const gameResults = new Map();

      for (let i = 0; i < records.length; i++) {
        if (!own(records, i)) {
          throw new TypeError('sparse records array');
        }

        const row = normalizeRecord(
          records[i],
          opts
        );

        const key = positionKey(row);

        if (seen.has(key)) {
          throw new Error(
            'duplicate game position: ' + key
          );
        }

        seen.add(key);

        if (row.sideToMove !== null) {
          const whiteResult = row.sideToMove === 'w'
            ? row.target
            : 1 - row.target;

          if (
            gameResults.has(row.gameId) &&
            gameResults.get(row.gameId) !== whiteResult
          ) {
            throw new Error(
              'inconsistent result within game: ' +
              row.gameId
            );
          }

          gameResults.set(
            row.gameId,
            whiteResult
          );
        }

        result.push(row);
      }

      return result.sort(
        (a, b) =>
          lexical(a.gameId, b.gameId) ||
          lexical(positionKey(a), positionKey(b))
      );
    }

    /*
     * POPULATION DRIFT
     *
     * PSI = sum((q_i - p_i) * ln(q_i / p_i))
     *
     * Zero bins receive a fixed probability floor, followed
     * by renormalization. Smoothing is sample-size independent.
     * Identical proportions therefore produce exactly zero PSI.
     */

    function bucket(value, edges) {
      for (let i = 0; i < edges.length; i++) {
        if (value < edges[i]) {
          return i;
        }
      }

      return edges.length;
    }

    function cpBucket(cp) {
      if (cp <= -EXACT_CP_THRESHOLD) {
        return 0;
      }

      if (cp >= EXACT_CP_THRESHOLD) {
        return CP_LABELS.length - 1;
      }

      return bucket(cp, CP_EDGES);
    }

    function histogram(rows, labels, classify) {
      const counts = Array(labels.length).fill(0);

      for (const row of rows) {
        const index = classify(row);

        if (
          !Number.isSafeInteger(index) ||
          index < 0 ||
          index >= counts.length
        ) {
          throw new Error('invalid histogram bucket');
        }

        counts[index]++;
      }

      return counts;
    }

    function driftVerdict(psi) {
      if (psi === null) {
        return 'STOP_INSUFFICIENT';
      }

      if (
        psi >
        GATE_THRESHOLDS.maxPsiDrift + EPS
      ) {
        return 'FAIL';
      }

      if (psi >= PSI_WARNING_THRESHOLD - EPS) {
        return 'WARN';
      }

      return 'PASS';
    }

    function populationMetric(
      baseline,
      candidate,
      labels,
      classify
    ) {
      const bc = histogram(
        baseline,
        labels,
        classify
      );

      const cc = histogram(
        candidate,
        labels,
        classify
      );

      if (!baseline.length || !candidate.length) {
        return {
          psi: null,
          totalVariation: null,
          verdict: 'STOP_INSUFFICIENT',
          bins: labels.map((label, index) => ({
            label,
            baselineCount: bc[index],
            candidateCount: cc[index],
            baselineFraction: baseline.length
              ? bc[index] / baseline.length
              : null,
            candidateFraction: candidate.length
              ? cc[index] / candidate.length
              : null,
            contribution: null
          }))
        };
      }

      const pRaw = bc.map(
        n => n / baseline.length
      );

      const qRaw = cc.map(
        n => n / candidate.length
      );

      const pFloored = pRaw.map(
        p => Math.max(PSI_EPS, p)
      );

      const qFloored = qRaw.map(
        q => Math.max(PSI_EPS, q)
      );

      const pTotal = pFloored.reduce(
        (sum, p) => sum + p, 0
      );

      const qTotal = qFloored.reduce(
        (sum, q) => sum + q, 0
      );

      let psi = 0;
      let totalVariation = 0;

      const bins = labels.map((label, index) => {
        const p = pFloored[index] / pTotal;
        const q = qFloored[index] / qTotal;

        const contribution = cleanZero(
          (q - p) * Math.log(q / p)
        );

        psi += contribution;

        totalVariation += Math.abs(
          qRaw[index] - pRaw[index]
        ) / 2;

        return {
          label,
          baselineCount: bc[index],
          candidateCount: cc[index],
          baselineFraction: pRaw[index],
          candidateFraction: qRaw[index],
          contribution
        };
      });

      psi = Math.max(0, cleanZero(psi));

      return {
        psi,
        totalVariation: cleanZero(totalVariation),
        verdict: driftVerdict(psi),
        bins
      };
    }

    function computePopulationDrift(
      baselineRecords,
      candidateRecords,
      opts = {}
    ) {
      validateOptions(opts);

      if (
        !Array.isArray(baselineRecords) ||
        !Array.isArray(candidateRecords)
      ) {
        throw new TypeError('population arrays required');
      }

      const baseline = Array.from(
        baselineRecords,
        row => normalizePopulationRow(row, opts)
      );

      const candidate = Array.from(
        candidateRecords,
        row => normalizePopulationRow(row, opts)
      );

      const metrics = {
        phase: populationMetric(
          baseline,
          candidate,
          PHASES,
          row => PHASES.indexOf(row.phase)
        ),

        sharpness: populationMetric(
          baseline,
          candidate,
          SHARPNESS,
          row => SHARPNESS.indexOf(row.sharpness)
        ),

        cp: populationMetric(
          baseline,
          candidate,
          CP_LABELS,
          row => cpBucket(row.cp)
        ),

        wdl: populationMetric(
          baseline,
          candidate,
          SCORE_LABELS,
          row => bucket(
            row.expectedScore,
            SCORE_EDGES
          )
        )
      };

      const values = Object.values(metrics);

      const available = values.every(
        metric => finite(metric.psi)
      );

      const maxPsi = available
        ? Math.max(...values.map(metric => metric.psi))
        : null;

      return deepFreeze({
        version: VERSION,
        scope: SCOPE,
        baselinePositions: baseline.length,
        candidatePositions: candidate.length,
        metricDefinition: METRIC_DEFINITION,
        smoothing: PSI_EPS,
        wdlDefinition: 'expected_score_not_multiclass_wdl',
        metrics,
        maxPsi,
        verdict: driftVerdict(maxPsi),
        warningThreshold: PSI_WARNING_THRESHOLD,
        failureThreshold: GATE_THRESHOLDS.maxPsiDrift
      });
    }

    /*
     * CALIBRATION METRICS
     *
     * All statistics are deterministic and position-weighted.
     * Distinct game counts are always exposed.
     */

    function countGames(rows) {
      return new Set(
        rows.map(row => row.gameId)
      ).size;
    }

    function calibrationMetrics(rows, opts) {
      const soft = rows.filter(
        row => row.exactExpected === null
      );

      const binCount = getEceBins(opts);

      const bins = Array.from(
        { length: binCount },
        (_, index) => ({
          index,
          count: 0,
          predictionSum: 0,
          targetSum: 0
        })
      );

      let squaredError = 0;
      let exactChecked = 0;
      let exactLossCount = 0;
      let exactFallbackCount = 0;

      for (const row of rows) {
        if (row.exactExpected !== null) {
          exactChecked++;

          if (
            row.expectedScore !== row.exactExpected
          ) {
            exactLossCount++;
          }

          if (row.predictionSource === 'fallback') {
            exactFallbackCount++;
          }
        }
      }

      for (const row of soft) {
        const p = row.expectedScore;
        const y = row.target;

        squaredError += (p - y) * (p - y);

        const index = Math.min(
          binCount - 1,
          Math.floor(p * binCount)
        );

        bins[index].count++;
        bins[index].predictionSum += p;
        bins[index].targetSum += y;
      }

      let ece = soft.length ? 0 : null;

      const eceDetails = bins.map(bin => {
        const meanPrediction = bin.count
          ? bin.predictionSum / bin.count
          : null;

        const meanTarget = bin.count
          ? bin.targetSum / bin.count
          : null;

        const absoluteGap = bin.count
          ? Math.abs(meanPrediction - meanTarget)
          : null;

        if (bin.count) {
          ece += (
            bin.count / soft.length
          ) * absoluteGap;
        }

        return {
          index: bin.index,
          lower: bin.index / binCount,
          upper: (bin.index + 1) / binCount,
          count: bin.count,
          meanPrediction,
          meanTarget,
          absoluteGap
        };
      });

      const brier = soft.length
        ? squaredError / soft.length
        : null;

      /*
       * Optional cross-check against the actual Krog 5 metrics.
       * Local values remain authoritative for deterministic output.
       */
      const arena = dependency(
        opts,
        'ChessEmpiricalArena'
      );

      if (soft.length && arena) {
        const predictions = soft.map(
          row => row.expectedScore
        );

        const targets = soft.map(
          row => row.target
        );

        if (typeof arena.brierScore === 'function') {
          const reference = arena.brierScore(
            predictions.slice(),
            targets.slice()
          );

          if (
            !finite(reference) ||
            Math.abs(reference - brier) > EPS
          ) {
            throw new Error(
              'empirical Brier contract mismatch'
            );
          }
        }

        if (
          typeof arena.expectedCalibrationError === 'function'
        ) {
          const reference =
            arena.expectedCalibrationError(
              predictions.slice(),
              targets.slice(),
              binCount
            );

          if (
            !reference ||
            !finite(reference.ece) ||
            Math.abs(reference.ece - ece) > EPS
          ) {
            throw new Error(
              'empirical ECE contract mismatch'
            );
          }
        }
      }

      return {
        metricDefinition: METRIC_DEFINITION,
        positions: rows.length,
        games: countGames(rows),
        softPositions: soft.length,
        softGames: countGames(soft),
        brier,
        brierScore: brier,
        ece,
        eceBinCount: binCount,
        eceBins: eceDetails,

        exactProtection: {
          checked: exactChecked,
          preserved: exactChecked - exactLossCount,
          failed: exactLossCount,
          fallbackCount: exactFallbackCount,
          passed: exactChecked > 0 &&
            exactLossCount === 0
        },

        fallbackPredictions: rows.filter(
          row => row.predictionSource === 'fallback'
        ).length
      };
    }

    function delta(candidate, baseline) {
      return finite(candidate) && finite(baseline)
        ? cleanZero(candidate - baseline)
        : null;
    }

    function qualityComparison(baseline, candidate) {
      const deltaBrier = delta(
        candidate.brier,
        baseline.brier
      );

      const deltaEce = delta(
        candidate.ece,
        baseline.ece
      );

      const complete =
        deltaBrier !== null &&
        deltaEce !== null;

      const brierRegression = deltaBrier === null
        ? null
        : Math.max(0, deltaBrier);

      const eceRegression = deltaEce === null
        ? null
        : Math.max(0, deltaEce);

      const hardRegression =
        (
          brierRegression !== null &&
          brierRegression >
            GATE_THRESHOLDS.maxDeltaBrierRegression + EPS
        ) ||
        (
          eceRegression !== null &&
          eceRegression >
            GATE_THRESHOLDS.maxEceDrift + EPS
        );

      return {
        deltaBrier,
        deltaEce,
        absoluteEceDrift: deltaEce === null
          ? null
          : Math.abs(deltaEce),
        brierRegression,
        eceRegression,
        complete,
        hardRegression,
        regression: complete
          ? Math.max(brierRegression, eceRegression)
          : null
      };
    }

    /*
     * REPORT ADAPTER
     *
     * Krog 5 empirical metrics exclude exact rows.
     * Krog 4 brierScore includes exact rows; softBrierScore
     * must be used instead.
     *
     * Direct report comparison is descriptive unless the
     * observations can also be matched by position identity.
     */

    function unwrapReport(report) {
      if (!object(report)) {
        throw new TypeError('calibration report required');
      }

      return object(report.calibration)
        ? report.calibration
        : report;
    }

    function exactReport(exact) {
      if (exact == null) {
        return null;
      }

      if (!object(exact)) {
        throw new TypeError('invalid exact protection report');
      }

      const checked = integer(
        exact.checked,
        'exact checked'
      );

      const preserved = integer(
        exact.preserved,
        'exact preserved'
      );

      const failed = integer(
        exact.failed ?? checked - preserved,
        'exact failed'
      );

      if (
        preserved > checked ||
        preserved + failed !== checked
      ) {
        throw new Error('exact protection count mismatch');
      }

      if (
        exact.passed !== undefined &&
        exact.passed !== (
          checked > 0 && failed === 0
        )
      ) {
        throw new Error('exact protection status mismatch');
      }

      return {
        checked,
        preserved,
        failed,
        passed: checked > 0 && failed === 0
      };
    }

    function readReport(reportInput, modelId, opts) {
      const report = unwrapReport(reportInput);

      const selectedModelId =
        modelId ??
        report.primaryModelId ??
        null;

      let metric = report;

      if (object(report.metrics)) {
        if (
          selectedModelId === null ||
          !own(report.metrics, selectedModelId)
        ) {
          throw new Error('report model unavailable');
        }

        metric = report.metrics[selectedModelId];
      }

      if (!object(metric)) {
        throw new TypeError('invalid report metric');
      }

      const isKrog4 =
        report.version === '1.0.0-calib-r6';

      const isKrog5 =
        report.version === '1.0.0-empirical-r6';

      const definition =
        metric.metricDefinition ??
        report.metricDefinition ??
        METRIC_DEFINITION;

      if (definition !== METRIC_DEFINITION) {
        throw new Error(
          'incompatible metric definition: ' +
          definition
        );
      }

      if (
        report.perspective != null &&
        !['stm', 'side-to-move'].includes(
          report.perspective
        )
      ) {
        throw new Error(
          'incompatible report perspective'
        );
      }

      const rawBrier = isKrog4
        ? metric.softBrierScore
        : metric.brier ?? metric.brierScore;

      const rawEce = isKrog4
        ? metric.softEce
        : metric.ece;

      const brier = rawBrier == null
        ? null
        : probability(rawBrier, 'report Brier');

      const ece = rawEce == null
        ? null
        : probability(rawEce, 'report ECE');

      const binCount =
        metric.eceBinCount ??
        report.eceBinCount ??
        (
          Array.isArray(metric.eceBins)
            ? metric.eceBins.length
            : null
        );

      if (binCount !== null) {
        if (
          !Number.isSafeInteger(binCount) ||
          binCount < 2 ||
          binCount > 100
        ) {
          throw new Error('invalid report ECE bin count');
        }

        if (binCount !== getEceBins(opts)) {
          throw new Error('incompatible ECE bin count');
        }
      }

      /*
       * deltaBrier here is a reported improvement over C0.
       * Krog 4 reports its improvement over all test rows,
       * so it must not be mixed with Krog 5 soft-only delta.
       */
      const rawImprovement = isKrog4
        ? metric.softAbsoluteBrierImprovementVsC0
        : metric.deltaBrier ??
          metric.absoluteBrierImprovementVsC0;

      let improvementVsC0 = null;

      if (rawImprovement != null) {
        if (
          !finite(rawImprovement) ||
          rawImprovement < -1 ||
          rawImprovement > 1
        ) {
          throw new TypeError(
            'invalid reported C0 improvement'
          );
        }

        improvementVsC0 = rawImprovement;
      }

      return {
        version: optionalIdentifier(
          report.version,
          'report version'
        ),

        modelId: selectedModelId,
        metricDefinition: definition,

        reportType: isKrog4
          ? 'KROG4_CALIBRATION'
          : isKrog5
            ? 'KROG5_EMPIRICAL'
            : 'GENERIC',

        brier,
        ece,
        eceBinCount: binCount,

        improvementVsC0,

        exactProtection: exactReport(
          report.exactProtection
        ),

        valid: report.valid !== false &&
          report.leakage !== true &&
          (
            report.overlapGames == null ||
            report.overlapGames === 0
          ),

        predictions: Array.isArray(report.predictions)
          ? report.predictions
          : null
      };
    }

    function reportPredictionMap(report, modelId) {
      const result = new Map();

      if (!Array.isArray(report.predictions)) {
        return result;
      }

      for (const item of report.predictions) {
        if (!object(item)) {
          throw new TypeError('invalid report prediction');
        }

        const gameId = identifier(
          item.gameId,
          'prediction gameId'
        );

        const ply = integer(
          item.ply,
          'prediction ply'
        );

        const fen = normalizeFen(item.fen);

        const score = probability(
          item.scores?.[modelId] ??
          item.expectedScore,
          'reported prediction'
        );

        if (!validTarget(item.target)) {
          throw new TypeError(
            'invalid prediction target'
          );
        }

        const key = JSON.stringify([
          gameId, 'ply', ply
        ]);

        if (result.has(key)) {
          throw new Error(
            'duplicate report prediction'
          );
        }

        result.set(key, {
          gameId,
          ply,
          fen,
          target: item.target,
          score
        });
      }

      return result;
    }

    function compareReportPredictions(
      baseline,
      candidate
    ) {
      const result = {
        matchedPositions: 0,
        matchedGames: 0,
        fullCoverage: false,
        deltaBrier: null,
        mode: 'unpaired'
      };

      if (
        !baseline.predictions ||
        !candidate.predictions
      ) {
        return result;
      }

      const bm = reportPredictionMap(
        baseline,
        baseline.modelId
      );

      const cm = reportPredictionMap(
        candidate,
        candidate.modelId
      );

      let lossDelta = 0;
      const games = new Set();

      for (const key of [...bm.keys()].sort(lexical)) {
        if (!cm.has(key)) continue;

        const b = bm.get(key);
        const c = cm.get(key);

        if (
          b.fen !== c.fen ||
          b.target !== c.target
        ) {
          throw new Error(
            'paired report observation mismatch'
          );
        }

        lossDelta +=
          (c.score - c.target) ** 2 -
          (b.score - b.target) ** 2;

        result.matchedPositions++;
        games.add(b.gameId);
      }

      result.matchedGames = games.size;

      if (result.matchedPositions) {
        result.deltaBrier = cleanZero(
          lossDelta / result.matchedPositions
        );

        result.fullCoverage =
          result.matchedPositions === bm.size &&
          result.matchedPositions === cm.size;

        result.mode = result.fullCoverage
          ? 'fully_paired'
          : 'partially_paired';
      }

      return result;
    }

    function compareCalibrationBaselines(
      baselineReport,
      candidateReport,
      opts = {}
    ) {
      try {
        validateOptions(opts);

        const b = readReport(
          baselineReport,
          opts.baselineModelId ?? opts.modelId,
          opts
        );

        const c = readReport(
          candidateReport,
          opts.candidateModelId ?? opts.modelId,
          opts
        );

        const quality = qualityComparison(b, c);

        const blockers = [];
        const warnings = [];

        const paired = compareReportPredictions(
          b, c
        );

        let hardFailure = quality.hardRegression;

        if (
          b.exactProtection?.failed > 0 ||
          c.exactProtection?.failed >
            GATE_THRESHOLDS.maxExactLossCount
        ) {
          hardFailure = true;

          blockers.push(
            'EXACT_PROTECTION_REGRESSION'
          );
        }

        if (quality.hardRegression) {
          blockers.push(
            'CALIBRATION_REGRESSION_THRESHOLD_EXCEEDED'
          );
        }

        if (
          paired.deltaBrier !== null &&
          paired.deltaBrier >
            GATE_THRESHOLDS.maxDeltaBrierRegression + EPS
        ) {
          hardFailure = true;

          blockers.push(
            'PAIRED_BRIER_REGRESSION'
          );
        }

        if (!quality.complete) {
          blockers.push(
            'MISSING_COMPARABLE_BRIER_OR_ECE'
          );
        }

        if (!b.valid || !c.valid) {
          blockers.push(
            'INVALID_CALIBRATION_REPORT'
          );
        }

        if (
          quality.regression > 0 ||
          paired.deltaBrier > 0
        ) {
          warnings.push(
            'POSITIVE_CALIBRATION_REGRESSION'
          );
        }

        if (!paired.fullCoverage) {
          warnings.push(
            'REPORTS_NOT_FULLY_PAIRED'
          );
        }

        if (
          !b.exactProtection?.passed ||
          !c.exactProtection?.passed
        ) {
          warnings.push(
            'COMPLETE_EXACT_AUDIT_UNAVAILABLE'
          );
        }

        const verdict = hardFailure
          ? 'FAIL_REGRESSION'
          : blockers.length
            ? 'STOP_INSUFFICIENT'
            : warnings.length
              ? 'WARN'
              : 'PASS';

        /*
         * Remove raw prediction arrays from public summaries.
         */
        const {
          predictions: ignoredBaseline,
          ...baselineSummary
        } = b;

        const {
          predictions: ignoredCandidate,
          ...candidateSummary
        } = c;

        return deepFreeze({
          version: VERSION,
          scope: SCOPE,
          verdict,
          blockers,
          warnings,
          baseline: baselineSummary,
          candidate: candidateSummary,
          ...quality,
          paired,
          pairedDelta: paired.deltaBrier,

          deltaImprovementVsC0: delta(
            c.improvementVsC0,
            b.improvementVsC0
          ),

          productionGoPassed: false
        });
      } catch (error) {
        return deepFreeze({
          version: VERSION,
          scope: SCOPE,
          verdict: 'STOP_INSUFFICIENT',
          blockers: [
            'INCOMPATIBLE_OR_INVALID_REPORT'
          ],
          warnings: [],
          error: String(error.message),
          deltaBrier: null,
          deltaEce: null,
          pairedDelta: null,
          regression: null,
          productionGoPassed: false
        });
      }
    }

    /*
     * POSITION PAIRING
     *
     * Identity = gameId + ply, or explicit positionId.
     * FEN, target, phase and player are consistency guards.
     * CP and predictions may differ and are never overwritten.
     */

    function pairRecords(baseline, candidate, opts) {
      const cm = new Map(
        candidate.map(row => [
          positionKey(row), row
        ])
      );

      const baselineMatched = [];
      const candidateMatched = [];

      const mismatches = [];
      const exactLosses = [];

      for (const b of baseline) {
        const key = positionKey(b);

        if (!cm.has(key)) {
          continue;
        }

        const c = cm.get(key);

        if (
          b.fen !== c.fen ||
          b.sideToMove !== c.sideToMove ||
          b.target !== c.target ||
          b.phase !== c.phase ||
          b.player !== c.player
        ) {
          mismatches.push({
            key,
            code: 'PAIRED_OBSERVATION_MISMATCH'
          });

          continue;
        }

        if (
          b.exactExpected !== null &&
          (
            c.exactExpected !== b.exactExpected ||
            c.expectedScore !== b.exactExpected
          )
        ) {
          exactLosses.push({
            key,
            expected: b.exactExpected,
            actual: c.expectedScore,
            candidateExactExpected: c.exactExpected
          });
        }

        baselineMatched.push(b);
        candidateMatched.push(c);
      }

      /*
       * Calibration deltas must use exactly the same soft
       * observations on both sides.
       */
      const bs = [];
      const cs = [];

      for (let i = 0; i < baselineMatched.length; i++) {
        if (
          baselineMatched[i].exactExpected === null &&
          candidateMatched[i].exactExpected === null
        ) {
          bs.push(baselineMatched[i]);
          cs.push(candidateMatched[i]);
        }
      }

      const baselineMetrics = calibrationMetrics(
        bs, opts
      );

      const candidateMetrics = calibrationMetrics(
        cs, opts
      );

      const quality = qualityComparison(
        baselineMetrics,
        candidateMetrics
      );

      const fullCoverage =
        baseline.length > 0 &&
        baselineMatched.length === baseline.length &&
        baselineMatched.length === candidate.length &&
        mismatches.length === 0;

      return {
        matchedPositions: baselineMatched.length,
        matchedSoftPositions: bs.length,
        matchedGames: countGames(baselineMatched),
        matchedSoftGames: countGames(bs),

        baselineUnmatched:
          baseline.length - baselineMatched.length,

        candidateUnmatched:
          candidate.length - candidateMatched.length,

        fullCoverage,

        mode: fullCoverage
          ? 'fully_paired'
          : baselineMatched.length
            ? 'partially_paired'
            : 'unpaired',

        mismatches,
        exactLosses,
        baseline: baselineMetrics,
        candidate: candidateMetrics,
        ...quality
      };
    }

    /*
     * STRATIFIED REGRESSION
     *
     * Evaluate phase, player and phase × player independently.
     * Sparse or disappearing strata cannot silently establish GO.
     *
     * Both population-level and paired quality are inspected.
     * This prevents a favorable population mixture from masking
     * a local or matched-position deterioration.
     */

    function groupRows(rows, classify) {
      const groups = new Map();

      for (const row of rows) {
        const key = classify(row);

        if (!groups.has(key)) {
          groups.set(key, []);
        }

        groups.get(key).push(row);
      }

      return groups;
    }

    function evaluateStratum(
      dimension,
      key,
      baseline,
      candidate,
      opts
    ) {
      const b = calibrationMetrics(
        baseline, opts
      );

      const c = calibrationMetrics(
        candidate, opts
      );

      const quality = qualityComparison(b, c);

      const paired = pairRecords(
        baseline, candidate, opts
      );

      const sufficient =
        b.softPositions >= MIN_STRATUM_POSITIONS &&
        c.softPositions >= MIN_STRATUM_POSITIONS &&
        b.softGames >= MIN_STRATUM_GAMES &&
        c.softGames >= MIN_STRATUM_GAMES;

      const pairedSufficient =
        paired.matchedSoftPositions >=
          MIN_STRATUM_POSITIONS &&
        paired.matchedSoftGames >=
          MIN_STRATUM_GAMES;

      const exactFailure =
        b.exactProtection.failed > 0 ||
        c.exactProtection.failed > 0 ||
        paired.exactLosses.length > 0;

      const hardFailure =
        exactFailure ||
        (
          sufficient &&
          quality.hardRegression
        ) ||
        (
          pairedSufficient &&
          paired.hardRegression
        );

      const regression = Math.max(
        quality.regression ?? 0,
        paired.regression ?? 0
      );

      const exactOnly =
        b.positions > 0 &&
        c.positions > 0 &&
        b.softPositions === 0 &&
        c.softPositions === 0;

      const warnings = [];

      if (
        !sufficient &&
        !exactOnly
      ) {
        warnings.push('SPARSE_OR_MISSING_STRATUM');
      }

      if (regression > 0) {
        warnings.push('LOCAL_POSITIVE_REGRESSION');
      }

      if (paired.mismatches.length) {
        warnings.push('PAIRED_STRATUM_MISMATCH');
      }

      const verdict = hardFailure
        ? 'FAIL_REGRESSION'
        : warnings.length
          ? 'WARN'
          : 'PASS';

      return {
        dimension,
        key,
        verdict,
        sufficient,
        pairedSufficient,
        exactOnly,
        exactFailure,
        baseline: b,
        candidate: c,
        ...quality,
        paired,
        worstRegression: regression,
        warnings
      };
    }

    function stratifiedNormalized(
      baseline,
      candidate,
      opts
    ) {
      const dimensions = [
        [
          'phase',
          row => row.phase
        ],
        [
          'player',
          row => JSON.stringify([row.player])
        ],
        [
          'phasePlayer',
          row => JSON.stringify([
            row.phase,
            row.player
          ])
        ]
      ];

      const result = {
        phase: [],
        player: [],
        phasePlayer: []
      };

      for (const [dimension, classify] of dimensions) {
        const bg = groupRows(
          baseline, classify
        );

        const cg = groupRows(
          candidate, classify
        );

        const keys = [...new Set([
          ...bg.keys(),
          ...cg.keys()
        ])].sort(lexical);

        for (const key of keys) {
          result[dimension].push(
            evaluateStratum(
              dimension,
              key,
              bg.get(key) ?? [],
              cg.get(key) ?? [],
              opts
            )
          );
        }
      }

      const strata = [
        ...result.phase,
        ...result.player,
        ...result.phasePlayer
      ];

      const aggregate = qualityComparison(
        calibrationMetrics(baseline, opts),
        calibrationMetrics(candidate, opts)
      );

      const hardFailures = strata.filter(
        stratum =>
          stratum.verdict === 'FAIL_REGRESSION'
      );

      const warningStrata = strata.filter(
        stratum =>
          stratum.verdict === 'WARN'
      );

      const hiddenRegression = strata.some(
        stratum =>
          stratum.worstRegression > 0 &&
          (
            stratum.sufficient ||
            stratum.pairedSufficient
          ) &&
          aggregate.deltaBrier !== null &&
          aggregate.deltaBrier <= 0 &&
          (
            stratum.deltaBrier > 0 ||
            stratum.paired.deltaBrier > 0
          )
      );

      const verdict = hardFailures.length
        ? 'FAIL_REGRESSION'
        : !baseline.length || !candidate.length
          ? 'STOP_INSUFFICIENT'
          : warningStrata.length
            ? 'WARN'
            : 'PASS';

      return {
        version: VERSION,
        scope: SCOPE,
        verdict,
        aggregate,
        ...result,

        strataCount: strata.length,
        hardFailureCount: hardFailures.length,
        warningCount: warningStrata.length,

        worstRegression: strata.length
          ? Math.max(
              0,
              ...strata.map(
                stratum => stratum.worstRegression
              )
            )
          : null,

        hiddenRegression,
        simpsonParadoxRisk: hiddenRegression,

        failingStrata: hardFailures.map(
          stratum => ({
            dimension: stratum.dimension,
            key: stratum.key
          })
        )
      };
    }

    function evaluatePhaseStratifiedRegression(
      baselineRecords,
      candidateRecords,
      opts = {}
    ) {
      validateOptions(opts);

      return deepFreeze(
        stratifiedNormalized(
          normalizeRecords(baselineRecords, opts),
          normalizeRecords(candidateRecords, opts),
          opts
        )
      );
    }

    /*
     * IMMUTABLE BASELINE SNAPSHOT
     *
     * Snapshot schema versions are compatibility boundaries.
     * Model versions may differ intentionally between runs.
     * Input order, object key order and time do not affect
     * the fingerprint.
     */

    function normalizeGameIds(value, name) {
      if (value == null) {
        return [];
      }

      if (!Array.isArray(value)) {
        throw new TypeError(name + ' must be an array');
      }

      return [...new Set(
        value.map(id => identifier(id, name))
      )].sort(lexical);
    }

    function buildBaselineSnapshot(
      records,
      opts = {}
    ) {
      validateOptions(opts);

      const normalized = normalizeRecords(
        records,
        opts
      );

      const metadata = {
        collectionId: optionalIdentifier(
          opts.collectionId,
          'collectionId'
        ),

        modelVersion: optionalIdentifier(
          opts.modelVersion,
          'modelVersion'
        ),

        trainGameIds: normalizeGameIds(
          opts.trainGameIds,
          'trainGameIds'
        ),

        eceBins: getEceBins(opts)
      };

      const payload = {
        schema: SNAPSHOT_SCHEMA,
        version: VERSION,
        scope: SCOPE,
        metricDefinition: METRIC_DEFINITION,
        metadata,
        records: normalized
      };

      return deepFreeze({
        ...payload,
        signatureAlgorithm: 'fnv1a64-utf16le',
        signature: fingerprint(payload),
        metrics: calibrationMetrics(
          normalized,
          opts
        ),
        productionGoPassed: false
      });
    }

    function restoreSnapshot(snapshot, opts) {
      if (
        snapshot.schema !== SNAPSHOT_SCHEMA ||
        snapshot.version !== VERSION ||
        snapshot.scope !== SCOPE ||
        snapshot.metricDefinition !== METRIC_DEFINITION ||
        snapshot.signatureAlgorithm !== 'fnv1a64-utf16le'
      ) {
        throw new Error(
          'incompatible baseline snapshot version'
        );
      }

      if (
        !object(snapshot.metadata) ||
        snapshot.metadata.eceBins !== getEceBins(opts)
      ) {
        throw new Error(
          'incompatible baseline snapshot metric settings'
        );
      }

      const payload = {
        schema: snapshot.schema,
        version: snapshot.version,
        scope: snapshot.scope,
        metricDefinition: snapshot.metricDefinition,
        metadata: snapshot.metadata,
        records: snapshot.records
      };

      if (fingerprint(payload) !== snapshot.signature) {
        throw new Error(
          'baseline snapshot signature mismatch'
        );
      }

      const records = normalizeRecords(
        snapshot.records,
        opts
      );

      return {
        records,
        report: null,
        metadata: copyJson(snapshot.metadata)
      };
    }

    /*
     * INPUT ADAPTER
     *
     * Supported forms:
     *
     * 1. Array of position records.
     *
     * 2. Immutable baseline snapshot.
     *
     * 3. {
     *      records: [...held-out records],
     *      report: empiricalArenaReport,
     *      modelVersion: "...",
     *      collectionId: "..."
     *    }
     *
     * 4. Full ChessEmpiricalArena.runEmpiricalArena report.
     *    Dataset rows are filtered to its held-out games.
     *    Soft predictions are joined using gameId + ply.
     *
     * A Krog 4 aggregate-only report cannot establish
     * phase/player regression without position records.
     */

    function prepareInput(input, opts, role) {
      if (
        object(input) &&
        own(input, 'schema')
      ) {
        return restoreSnapshot(input, opts);
      }

      if (Array.isArray(input)) {
        return {
          records: normalizeRecords(input, opts),
          report: null,
          metadata: {
            collectionId: null,
            modelVersion: null,
            trainGameIds: []
          }
        };
      }

      if (!object(input)) {
        throw new TypeError(
          role + ' input must contain records'
        );
      }

      const report = input.report ??
        (
          object(input.calibration) &&
          object(input.dataset)
            ? input
            : null
        );

      const calibration = report
        ? unwrapReport(report)
        : null;

      const modelId =
        opts.modelId ??
        calibration?.primaryModelId ??
        'C3';

      if (!MODEL_IDS.includes(modelId)) {
        throw new Error(
          'unsupported calibration model'
        );
      }

      let sourceRecords = input.records;

      if (
        !Array.isArray(sourceRecords) &&
        Array.isArray(report?.dataset?.records)
      ) {
        const testIds = new Set(
          normalizeGameIds(
            calibration?.testGameIds,
            'testGameIds'
          )
        );

        if (!testIds.size) {
          throw new Error(
            'empirical report lacks held-out game IDs'
          );
        }

        sourceRecords = report.dataset.records.filter(
          row => testIds.has(
            identifier(row.gameId, 'gameId')
          )
        );
      }

      if (!Array.isArray(sourceRecords)) {
        throw new TypeError(
          role + ' position records unavailable'
        );
      }

      const predictions = calibration
        ? reportPredictionMap(calibration, modelId)
        : new Map();

      const consumed = new Set();

      const joined = sourceRecords.map(raw => {
        const row = copyJson(raw);

        const gameId = identifier(
          row.gameId,
          'gameId'
        );

        const key = row.ply == null
          ? null
          : JSON.stringify([
              gameId,
              'ply',
              integer(row.ply, 'ply')
            ]);

        if (
          key !== null &&
          predictions.has(key)
        ) {
          const prediction = predictions.get(key);

          if (
            normalizeFen(row.fen) !== prediction.fen
          ) {
            throw new Error(
              'reported prediction FEN mismatch'
            );
          }

          if (
            row.target != null &&
            row.target !== prediction.target
          ) {
            throw new Error(
              'reported prediction target mismatch'
            );
          }

          for (const field of [
            'expectedScore',
            'prediction',
            'calibratedScore'
          ]) {
            if (
              row[field] != null &&
              Math.abs(
                probability(row[field], field) -
                prediction.score
              ) > EPS
            ) {
              throw new Error(
                'record/report prediction mismatch'
              );
            }
          }

          row.target = prediction.target;
          row.expectedScore = prediction.score;
          row.predictionSource = 'reported';

          consumed.add(key);
        }

        return row;
      });

      if (consumed.size !== predictions.size) {
        throw new Error(
          'unmatched held-out report predictions'
        );
      }

      return {
        records: normalizeRecords(joined, opts),
        report,
        metadata: {
          collectionId: optionalIdentifier(
            input.collectionId,
            'collectionId'
          ),

          modelVersion: optionalIdentifier(
            input.modelVersion ??
            calibration?.backendVersion ??
            calibration?.version,
            'modelVersion'
          ),

          modelId,

          trainGameIds: normalizeGameIds(
            input.trainGameIds ??
            calibration?.trainGameIds,
            'trainGameIds'
          )
        }
      };
    }

    /*
     * EMPIRICAL EVIDENCE
     *
     * The caller supplies verified source SHA-256 receipts.
     * This module does not independently fetch or hash PGN files.
     *
     * Production GO is an informational quality predicate,
     * never authorization to modify CURRENT or activate Lc0.
     */

    function verifiedSourceRegistry(opts) {
      const entries = opts.verifiedSources ?? [];

      if (!Array.isArray(entries)) {
        throw new TypeError(
          'verifiedSources must be an array'
        );
      }

      const result = new Set();

      for (const entry of entries) {
        if (
          !object(entry) ||
          typeof entry.sha256 !== 'string' ||
          !SHA256_RE.test(entry.sha256)
        ) {
          throw new TypeError(
            'invalid verified source receipt'
          );
        }

        result.add(JSON.stringify([
          identifier(entry.source, 'verified source'),
          entry.sha256.toLowerCase()
        ]));
      }

      return result;
    }

    function hasVerifiedProvenance(row, registry) {
      return row.provenance.length > 0 &&
        row.provenance.every(entry =>
          entry.kind === 'real' &&
          entry.sha256 !== null &&
          registry.has(JSON.stringify([
            entry.source,
            entry.sha256
          ]))
        );
    }

    function checkEmpiricalEvidence(
      prepared,
      metrics,
      opts
    ) {
      const blockers = [];
      const report = prepared.report;

      const registry = verifiedSourceRegistry(opts);

      if (
        !prepared.records.length ||
        !prepared.records.every(
          row => hasVerifiedProvenance(
            row,
            registry
          )
        )
      ) {
        blockers.push(
          'VERIFIED_REAL_PROVENANCE_REQUIRED'
        );
      }

      if (metrics.fallbackPredictions > 0) {
        blockers.push(
          'FALLBACK_PREDICTIONS_NOT_EMPIRICAL'
        );
      }

      if (
        prepared.records.some(row =>
          row.fen === null ||
          row.ply === null ||
          row.sideToMove === null ||
          row.player === null ||
          row.phase === 'unknown' ||
          row.sharpness === 'unknown'
        )
      ) {
        blockers.push(
          'INCOMPLETE_EMPIRICAL_POSITION_METADATA'
        );
      }

      const trainIds = new Set(
        prepared.metadata.trainGameIds ?? []
      );

      if (
        prepared.records.some(
          row => trainIds.has(row.gameId)
        )
      ) {
        blockers.push('TRAIN_TEST_GAME_LEAKAGE');
      }

      if (!report || !object(report.calibration)) {
        blockers.push(
          'EMPIRICAL_ARENA_GO_REPORT_REQUIRED'
        );

        return {
          passed: false,
          blockers
        };
      }

      const c = report.calibration;

      if (
        report.version !== '1.0.0-empirical-r6' ||
        report.verdict !== 'GO_EMPIRICAL' ||
        report.productionGoPassed !== true ||
        report.goPassed !== true ||
        report.invariantErrors !== 0 ||
        !Number.isSafeInteger(report.realGames) ||
        report.realGames < MIN_EMPIRICAL_GAMES ||
        !Number.isSafeInteger(report.realPositions) ||
        report.realPositions <
          GATE_THRESHOLDS.minCandidatePositions ||
        report.overlapGames !== 0 ||
        report.leakage !== false ||
        !object(report.gates) ||
        !EMPIRICAL_GATE_NAMES.every(
          name => report.gates[name] === true
        )
      ) {
        blockers.push(
          'EMPIRICAL_ARENA_GO_NOT_ESTABLISHED'
        );
      }

      if (
        c.valid !== true ||
        c.overlapGames !== 0 ||
        c.leakage !== false ||
        c.invariantErrors !== 0 ||
        !finite(c.testSoftGames) ||
        c.testSoftGames < MIN_STRATUM_GAMES ||
        c.positionConservation !== true
      ) {
        blockers.push(
          'INVALID_EMPIRICAL_CALIBRATION'
        );
      }

      if (
        prepared.metadata.modelId !==
        c.primaryModelId
      ) {
        blockers.push(
          'NON_PRIMARY_EMPIRICAL_MODEL'
        );
      }

      const expectedTestIds = normalizeGameIds(
        c.testGameIds,
        'testGameIds'
      );

      const expectedTrainIds = normalizeGameIds(
        c.trainGameIds,
        'trainGameIds'
      );

      const actualTestIds = [
        ...new Set(
          prepared.records.map(row => row.gameId)
        )
      ].sort(lexical);

      if (
        !expectedTrainIds.length ||
        !expectedTestIds.length ||
        canonical(expectedTestIds) !==
          canonical(actualTestIds) ||
        canonical(expectedTrainIds) !==
          canonical(
            prepared.metadata.trainGameIds
          ) ||
        expectedTrainIds.some(
          id => expectedTestIds.includes(id)
        )
      ) {
        blockers.push(
          'EMPIRICAL_HOLDOUT_IDENTITY_MISMATCH'
        );
      }

      if (
        c.testSoftPositions !== metrics.softPositions ||
        c.testExactPositions !==
          metrics.exactProtection.checked ||
        c.testPositions !== metrics.positions
      ) {
        blockers.push(
          'EMPIRICAL_HOLDOUT_COUNT_MISMATCH'
        );
      }

      const reportedMetric = c.metrics?.[
        c.primaryModelId
      ];

      if (
        !reportedMetric ||
        !finite(reportedMetric.brier) ||
        !finite(reportedMetric.ece) ||
        !finite(reportedMetric.deltaBrier) ||
        reportedMetric.deltaBrier <= 0 ||
        !finite(reportedMetric.ci95Low) ||
        reportedMetric.ci95Low <= 0 ||
        metrics.brier === null ||
        metrics.ece === null ||
        Math.abs(
          reportedMetric.brier - metrics.brier
        ) > EPS ||
        Math.abs(
          reportedMetric.ece - metrics.ece
        ) > EPS
      ) {
        blockers.push(
          'EMPIRICAL_METRIC_RECEIPT_MISMATCH'
        );
      }

      const exact = exactReport(
        c.exactProtection
      );

      if (
        !exact?.passed ||
        exact.failed !== 0 ||
        metrics.exactProtection.failed !== 0 ||
        metrics.exactProtection.fallbackCount !== 0
      ) {
        blockers.push(
          'EMPIRICAL_EXACT_PROTECTION_NOT_ESTABLISHED'
        );
      }

      return {
        passed: blockers.length === 0,
        blockers
      };
    }

    /*
     * FINAL R4 REGRESSION GATE
     *
     * Verdict precedence:
     *
     * 1. Observed hard regression / exact loss.
     * 2. Insufficient or incompatible comparison evidence.
     * 3. Warning: drift, sparse strata, partial pairing,
     *    missing prediction coverage, positive subthreshold delta.
     * 4. PASS.
     *
     * PASS is a LAB regression result, not production GO.
     */

    function runRegressionGate(
      baselineInput,
      candidateInput,
      opts = {}
    ) {
      try {
        validateOptions(opts);

        const baselineOptions = {
          ...opts,
          model: opts.baselineModel ?? opts.model,
          modelId: opts.baselineModelId ?? opts.modelId
        };

        const candidateOptions = {
          ...opts,
          model: opts.candidateModel ?? opts.model,
          modelId: opts.candidateModelId ?? opts.modelId
        };

        const baseline = prepareInput(
          baselineInput,
          baselineOptions,
          'baseline'
        );

        const candidate = prepareInput(
          candidateInput,
          candidateOptions,
          'candidate'
        );

        const b = calibrationMetrics(
          baseline.records,
          opts
        );

        const c = calibrationMetrics(
          candidate.records,
          opts
        );

        const quality = qualityComparison(
          b, c
        );

        const paired = pairRecords(
          baseline.records,
          candidate.records,
          opts
        );

        const driftMetrics = computePopulationDrift(
          baseline.records,
          candidate.records,
          opts
        );

        const phaseBreakdown = stratifiedNormalized(
          baseline.records,
          candidate.records,
          opts
        );

        const blockers = new Set();
        const warnings = new Set();

        let hardFailure = false;
        let insufficient = false;

        function fail(code) {
          hardFailure = true;
          blockers.add(code);
        }

        function stop(code) {
          insufficient = true;
          blockers.add(code);
        }

        function warn(code) {
          warnings.add(code);
        }

        if (
          b.softPositions <
          GATE_THRESHOLDS.minBaselinePositions
        ) {
          stop('MIN_BASELINE_POSITIONS_NOT_MET');
        }

        if (
          c.softPositions <
          GATE_THRESHOLDS.minCandidatePositions
        ) {
          stop('MIN_CANDIDATE_POSITIONS_NOT_MET');
        }

        if (
          b.softGames < MIN_STRATUM_GAMES ||
          c.softGames < MIN_STRATUM_GAMES
        ) {
          stop('INSUFFICIENT_INDEPENDENT_GAMES');
        }

        if (!quality.complete) {
          stop('CALIBRATION_METRICS_UNAVAILABLE');
        }

        const candidateExactLossCount =
          c.exactProtection.failed;

        const lostBaselineExactCount =
          paired.exactLosses.length;

        if (b.exactProtection.failed > 0) {
          fail('BASELINE_EXACT_PROTECTION_INVALID');
        }

        if (
          candidateExactLossCount >
            GATE_THRESHOLDS.maxExactLossCount ||
          lostBaselineExactCount >
            GATE_THRESHOLDS.maxExactLossCount
        ) {
          fail('EXACT_MATE_TB_REGRESSION');
        }

        if (quality.hardRegression) {
          fail('GLOBAL_CALIBRATION_REGRESSION');
        }

        if (
          paired.matchedSoftPositions >=
            MIN_STRATUM_POSITIONS &&
          paired.matchedSoftGames >=
            MIN_STRATUM_GAMES &&
          paired.hardRegression
        ) {
          fail('PAIRED_CALIBRATION_REGRESSION');
        }

        if (phaseBreakdown.hardFailureCount > 0) {
          fail('STRATIFIED_CALIBRATION_REGRESSION');
        }

        if (phaseBreakdown.hiddenRegression) {
          warn('HIDDEN_LOCAL_REGRESSION');
        }

        if (
          driftMetrics.verdict === 'FAIL'
        ) {
          fail('SEVERE_POPULATION_DRIFT');
        } else if (
          driftMetrics.verdict === 'WARN'
        ) {
          warn('MODERATE_POPULATION_DRIFT');
        } else if (
          driftMetrics.verdict === 'STOP_INSUFFICIENT'
        ) {
          stop('POPULATION_DRIFT_UNAVAILABLE');
        }

        if (paired.mismatches.length > 0) {
          stop('PAIRED_OBSERVATION_MISMATCH');
        }

        if (!paired.fullCoverage) {
          warn('COMPARISON_NOT_FULLY_PAIRED');
        }

        if (phaseBreakdown.warningCount > 0) {
          warn('STRATIFIED_COVERAGE_OR_QUALITY_WARNING');
        }

        if (
          b.fallbackPredictions > 0 ||
          c.fallbackPredictions > 0
        ) {
          warn('FALLBACK_PREDICTIONS_PRESENT');
        }

        if (
          [...baseline.records, ...candidate.records]
            .some(row =>
              row.player === null ||
              row.phase === 'unknown' ||
              row.sharpness === 'unknown'
            )
        ) {
          warn('INCOMPLETE_STRATIFICATION_METADATA');
        }

        const regression = quality.complete
          ? Math.max(
              quality.regression,
              paired.regression ?? 0,
              phaseBreakdown.worstRegression ?? 0
            )
          : null;

        if (regression !== null && regression > 0) {
          warn('POSITIVE_REGRESSION');
        }

        /*
         * Reject train/test leakage even for LAB-only runs
         * when train game identities have been supplied.
         */
        for (const prepared of [baseline, candidate]) {
          const trainSet = new Set(
            prepared.metadata.trainGameIds ?? []
          );

          if (
            prepared.records.some(
              row => trainSet.has(row.gameId)
            )
          ) {
            stop('TRAIN_TEST_GAME_LEAKAGE');
          }
        }

        let reportComparison = null;

        if (baseline.report && candidate.report) {
          reportComparison = compareCalibrationBaselines(
            baseline.report,
            candidate.report,
            opts
          );

          if (
            reportComparison.verdict ===
            'FAIL_REGRESSION'
          ) {
            fail('CALIBRATION_REPORT_REGRESSION');
          }

          if (
            reportComparison.verdict ===
            'STOP_INSUFFICIENT'
          ) {
            stop('INCOMPATIBLE_CALIBRATION_REPORTS');
          }

          if (
            reportComparison.verdict === 'WARN'
          ) {
            warn('CALIBRATION_REPORT_WARNING');
          }
        }

        const baselineEvidence = checkEmpiricalEvidence(
          baseline,
          b,
          opts
        );

        const candidateEvidence = checkEmpiricalEvidence(
          candidate,
          c,
          opts
        );

        const verdict = hardFailure
          ? 'FAIL_REGRESSION'
          : insufficient
            ? 'STOP_INSUFFICIENT'
            : warnings.size
              ? 'WARN'
              : 'PASS';

        const productionBlockers = new Set();

        if (verdict !== 'PASS') {
          productionBlockers.add(
            'LAB_REGRESSION_GATE_NOT_PASS'
          );
        }

        if (regression !== 0) {
          productionBlockers.add(
            'ZERO_REGRESSION_REQUIRED'
          );
        }

        if (!paired.fullCoverage) {
          productionBlockers.add(
            'FULLY_PAIRED_REPLAY_REQUIRED'
          );
        }

        if (
          !baselineEvidence.passed ||
          !candidateEvidence.passed
        ) {
          productionBlockers.add(
            'EMPIRICAL_EVIDENCE_INCOMPLETE'
          );
        }

        for (const blocker of baselineEvidence.blockers) {
          productionBlockers.add(
            'BASELINE_' + blocker
          );
        }

        for (const blocker of candidateEvidence.blockers) {
          productionBlockers.add(
            'CANDIDATE_' + blocker
          );
        }

        /*
         * Different model versions are expected.
         * Missing identities cannot establish production GO.
         */
        if (
          !baseline.metadata.modelVersion ||
          !candidate.metadata.modelVersion
        ) {
          productionBlockers.add(
            'MODEL_VERSION_IDENTITY_REQUIRED'
          );
        }

        const productionGoPassed =
          verdict === 'PASS' &&
          regression === 0 &&
          paired.fullCoverage &&
          baselineEvidence.passed &&
          candidateEvidence.passed &&
          productionBlockers.size === 0;

        return deepFreeze({
          version: VERSION,
          scope: SCOPE,
          metricDefinition: METRIC_DEFINITION,

          verdict,
          blockers: [...blockers].sort(lexical),
          warnings: [...warnings].sort(lexical),

          thresholds: GATE_THRESHOLDS,

          baseline: {
            ...b,
            metadata: baseline.metadata
          },

          candidate: {
            ...c,
            metadata: candidate.metadata
          },

          deltaBrier: quality.deltaBrier,
          deltaEce: quality.deltaEce,

          pairedDelta: paired.deltaBrier,
          paired,

          regression,

          exactProtection: {
            baseline: b.exactProtection,
            candidate: c.exactProtection,
            candidateExactLossCount,
            lostBaselineExactCount,
            lostBaselineExactPositions:
              paired.exactLosses,
            passed:
              b.exactProtection.failed === 0 &&
              candidateExactLossCount === 0 &&
              lostBaselineExactCount === 0
          },

          driftMetrics,
          phaseBreakdown,
          reportComparison,

          empiricalEvidence: {
            baseline: baselineEvidence,
            candidate: candidateEvidence
          },

          productionBlockers: [
            ...productionBlockers
          ].sort(lexical),

          productionGoPassed,

          /*
           * Absolute scope boundaries.
           * Even a successful empirical gate cannot activate
           * production or modify another subsystem.
           */
          productionActivationAuthorized: false,
          currentModified: false,
          lc0HeldUnchanged: true,
          rawCpModified: false,
          dccSensorsModified: false,
          endEvalModified: false
        });
      } catch (error) {
        return deepFreeze({
          version: VERSION,
          scope: SCOPE,
          metricDefinition: METRIC_DEFINITION,
          verdict: 'STOP_INSUFFICIENT',

          blockers: [
            'INVALID_OR_INCOMPATIBLE_INPUT'
          ],

          warnings: [],
          error: String(error.message),

          thresholds: GATE_THRESHOLDS,

          baseline: null,
          candidate: null,
          deltaBrier: null,
          deltaEce: null,
          pairedDelta: null,
          paired: null,
          regression: null,

          exactProtection: null,
          driftMetrics: null,
          phaseBreakdown: null,
          reportComparison: null,
          empiricalEvidence: null,

          productionBlockers: [
            'INVALID_OR_INCOMPATIBLE_INPUT'
          ],

          productionGoPassed: false,
          productionActivationAuthorized: false,

          currentModified: false,
          lc0HeldUnchanged: true,
          rawCpModified: false,
          dccSensorsModified: false,
          endEvalModified: false
        });
      }
    }

    return Object.freeze({
      VERSION,
      SCOPE,

      SNAPSHOT_SCHEMA,
      METRIC_DEFINITION,

      DEFAULT_ECE_BINS,

      GATE_THRESHOLDS,
      PSI_WARNING_THRESHOLD,
      MIN_STRATUM_POSITIONS,
      MIN_STRATUM_GAMES,

      computePopulationDrift,
      compareCalibrationBaselines,
      evaluatePhaseStratifiedRegression,
      runRegressionGate,
      buildBaselineSnapshot
    });
  }
));