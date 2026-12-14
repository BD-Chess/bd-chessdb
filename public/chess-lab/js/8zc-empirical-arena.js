// FILE: public/chess-lab/js/8zc-empirical-arena.js
/*
 * ChessDCC / BD x AI Lab / MDLxDCC
 * AI8 TEAMWORK R6 — Krog 5
 * Empirical WCC 2026 Calibration & Shadow Arena
 *
 * VERSION: 1.0.0-empirical-r6
 *
 * Standalone UMD. Zero mandatory external dependencies.
 *
 * Integration references inspected on GitHub main:
 *   ChessCdbWdlCalibration 1.0.0-calib-r6
 *   ChessShadowArbitration 1.0.0-shadow-r6
 *   ChessArbitration      1.0.0-p2-r6
 *
 * Design decisions:
 *   - C3 is the predeclared primary comparison, matching Krog 4.
 *   - C1/C2 are reported independently, without test-set selection.
 *   - Bootstrap resamples complete held-out games.
 *   - Brier and ECE measure scalar expected score, not full WDL.
 *   - Exact mate/TB positions are audited separately.
 *   - Synthetic and unverified data cannot unlock empirical GO.
 *   - Source verification is an explicit caller trust boundary.
 *   - GO_EMPIRICAL is an evidence gate, not deployment authority.
 *   - Shadow replay cannot establish counterfactual chess strength.
 *
 * Verification scope:
 *   GitHub dependency interfaces and Drive HOME status inspected.
 *   Real WCC position-level replay evidence not independently verified.
 *   Accompanying Node tests supplied, not executed in this session.
 *   No repository changes, deployment or production activation performed.
 *
 * RECORD CONTRACT:
 *
 * {
 *   gameId: "WCC2026-G01",
 *   ply: 1,
 *   fen: "... complete six-field FEN ...",
 *   cp: 120,                      // root side-to-move perspective
 *   result: "1-0",                 // final White/Black game result
 *   target: 1,                     // optional STM expected-score target
 *   mate: null,                    // optional signed STM mate
 *   tbOutcome: null,               // optional verified -1 / 0 / 1
 *   dccSensors: {
 *     stability: 0.8,
 *     volatility: 12,              // raw centipawns
 *     complexity: 0.4,
 *     tunnel: false
 *   },
 *   legalMoves: ["e2e4", "d2d4"],
 *   playedMove: "e2e4",
 *   primaryCandidates: [
 *     { move: "e2e4", cp: 120 },
 *     { move: "d2d4", cp: 90 }
 *   ],
 *   secondaryCandidates: [
 *     { move: "e2e4", cp: 100 },
 *     { move: "d2d4", cp: 130 }
 *   ],
 *   position: {
 *     phase: "opening",
 *     sfGapCp: 30
 *   },
 *   totalBudgetMs: 1000,
 *   event: "WCC2026",
 *   white: "Player A",
 *   black: "Player B",
 *   provenance: {
 *     kind: "real",
 *     source: "immutable-replay-export.json",
 *     sha256: "<64 hexadecimal characters>"
 *   }
 * }
 *
 * opts.verifiedSources:
 * [
 *   { source: "...", sha256: "..." }
 * ]
 *
 * The caller must independently verify these source hashes,
 * game identities, recorded positions, engine provenance,
 * legality lists and outcome labels before registering them.
 *
 * This module does not read files, verify remote bytes,
 * execute engines, modify EndEval or write application state.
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
    root.ChessEmpiricalArena = factory(root);
  }
}(
  typeof globalThis !== 'undefined' ? globalThis : this,
  function (root) {
    'use strict';

    const VERSION = '1.0.0-empirical-r6';

    const DEFAULT_SEED = 20261214;
    const DEFAULT_TEST_RATIO = 0.30;
    const DEFAULT_BOOTSTRAP_ITERATIONS = 2000;
    const DEFAULT_ECE_BINS = 10;
    const DEFAULT_BUDGET_MS = 1000;

    const K = Math.log(10) / 400;
    const EPS = 1e-9;

    const MODEL_IDS = Object.freeze([
      'C0', 'C1', 'C2', 'C3'
    ]);

    const POLICIES = Object.freeze([
      'A0', 'A2', 'A3'
    ]);

    const PRIMARY_MODEL_ID = 'C3';

    const R4_THRESHOLDS = Object.freeze({
      minGames: 13,
      minPositions: 300,
      minIndependentTestGames: 2,
      maxGameLeakage: 0,
      minDeltaBrier: 0,
      minCi95Low: 0,
      maxInvariantErrors: 0,
      confidenceLevel: 0.95
    });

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

    const clamp = (x, lo, hi) =>
      Math.max(lo, Math.min(hi, x));

    const clamp01 = x => clamp(x, 0, 1);

    const probability = x =>
      finite(x) && x >= 0 && x <= 1;

    const targetValue = x =>
      x === 0 || x === 0.5 || x === 1;

    const ratio = (a, b) =>
      b > 0 ? a / b : null;

    const MOVE_RE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
    const SHA256_RE = /^[a-f0-9]{64}$/i;

    function integer(value, name, min, max) {
      if (
        !Number.isSafeInteger(value) ||
        value < min ||
        value > max
      ) {
        throw new RangeError(name + ' out of range');
      }

      return value;
    }

    function nonemptyString(value, name) {
      if (
        typeof value !== 'string' ||
        value.trim().length === 0
      ) {
        throw new TypeError(name + ' must be nonempty');
      }

      return value.trim();
    }

    function mean(values) {
      if (!values.length) return null;

      let total = 0;

      for (const value of values) {
        if (!finite(value)) {
          throw new TypeError('nonfinite mean input');
        }

        total += value;
      }

      const result = total / values.length;

      if (!finite(result)) {
        throw new RangeError('mean overflow');
      }

      return result;
    }

    /*
     * Strict JSON-compatible detached copies.
     *
     * Unlike JSON.parse(JSON.stringify(...)), this does not
     * silently transform NaN or Infinity into null.
     *
     * Sorted object keys provide canonical comparison.
     * Cycles, accessors and unsupported values are rejected.
     */

    function copyJson(value, ancestors = new Set()) {
      if (
        value === null ||
        typeof value === 'string' ||
        typeof value === 'boolean'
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
        throw new TypeError('unsupported record value');
      }

      if (ancestors.has(value)) {
        throw new TypeError('cyclic record');
      }

      ancestors.add(value);

      try {
        if (Array.isArray(value)) {
          const result = [];

          for (let i = 0; i < value.length; i++) {
            if (!own(value, i)) {
              throw new TypeError('sparse array');
            }

            result.push(copyJson(value[i], ancestors));
          }

          return result;
        }

        const proto = Object.getPrototypeOf(value);

        if (
          proto !== Object.prototype &&
          proto !== null
        ) {
          throw new TypeError('plain record required');
        }

        const result = {};

        for (const key of Object.keys(value).sort(lexical)) {
          const descriptor =
            Object.getOwnPropertyDescriptor(value, key);

          if (!descriptor || !own(descriptor, 'value')) {
            throw new TypeError('record accessor forbidden');
          }

          if (descriptor.value === undefined) {
            continue;
          }

          Object.defineProperty(result, key, {
            value: copyJson(descriptor.value, ancestors),
            enumerable: true,
            configurable: true,
            writable: true
          });
        }

        return result;
      } finally {
        ancestors.delete(value);
      }
    }

    function canonical(value) {
      return JSON.stringify(copyJson(value));
    }

    function mulberry32(seed = DEFAULT_SEED) {
      let state = integer(
        seed, 'seed', 0, 0xffffffff
      ) >>> 0;

      return function () {
        state = (state + 0x6D2B79F5) >>> 0;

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

    function shuffle(values, rng) {
      const result = values.slice();

      for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));

        [result[i], result[j]] =
          [result[j], result[i]];
      }

      return result;
    }

    function quantile(sorted, p) {
      if (!sorted.length) return null;

      const index = clamp01(p) * (sorted.length - 1);
      const lo = Math.floor(index);
      const hi = Math.ceil(index);

      return sorted[lo] +
        (sorted[hi] - sorted[lo]) * (index - lo);
    }

    function normalizeOptions(opts = {}) {
      if (!object(opts)) {
        throw new TypeError('options object required');
      }

      const seed = integer(
        opts.seed ?? DEFAULT_SEED,
        'seed', 0, 0xffffffff
      );

      const testRatio =
        opts.testRatio ?? DEFAULT_TEST_RATIO;

      if (
        !finite(testRatio) ||
        testRatio <= 0 ||
        testRatio >= 1
      ) {
        throw new RangeError('invalid testRatio');
      }

      const bootstrapIterations = integer(
        opts.bootstrapIterations ??
          DEFAULT_BOOTSTRAP_ITERATIONS,
        'bootstrapIterations', 100, 100000
      );

      const eceBins = integer(
        opts.eceBins ?? DEFAULT_ECE_BINS,
        'eceBins', 2, 100
      );

      const minGames = integer(
        opts.minGames ?? R4_THRESHOLDS.minGames,
        'minGames',
        R4_THRESHOLDS.minGames,
        Number.MAX_SAFE_INTEGER
      );

      const minPositions = integer(
        opts.minPositions ?? R4_THRESHOLDS.minPositions,
        'minPositions',
        R4_THRESHOLDS.minPositions,
        Number.MAX_SAFE_INTEGER
      );

      return {
        seed,
        splitSeed: integer(
          opts.splitSeed ?? seed,
          'splitSeed', 0, 0xffffffff
        ),
        testRatio,
        bootstrapIterations,
        eceBins,
        minGames,
        minPositions,
        totalBudgetMs: integer(
          opts.totalBudgetMs ?? DEFAULT_BUDGET_MS,
          'totalBudgetMs', 0, 1000000000
        ),
        verifiedSources: opts.verifiedSources ?? [],
        deps: opts.deps ?? {},
        useGlobals: opts.useGlobals !== false
      };
    }

    /*
     * ==================================================
     * DATASET AND PROVENANCE
     * ==================================================
     */

    function canonicalGameId(value) {
      if (Number.isSafeInteger(value)) {
        return String(value);
      }

      return nonemptyString(value, 'gameId');
    }

    function normalizeFen(value) {
      const fen = nonemptyString(value, 'fen')
        .replace(/\s+/g, ' ');

      const fields = fen.split(' ');

      if (fields.length !== 6) {
        throw new TypeError('FEN must have six fields');
      }

      const [board, turn, castling, ep, half, full] =
        fields;

      const ranks = board.split('/');

      if (ranks.length !== 8) {
        throw new TypeError('invalid FEN ranks');
      }

      let whiteKings = 0;
      let blackKings = 0;

      for (const rank of ranks) {
        let squares = 0;

        for (const ch of rank) {
          if (/^[1-8]$/.test(ch)) {
            squares += Number(ch);
          } else if (/^[prnbqkPRNBQK]$/.test(ch)) {
            squares++;

            if (ch === 'K') whiteKings++;
            if (ch === 'k') blackKings++;
          } else {
            throw new TypeError('invalid FEN piece');
          }
        }

        if (squares !== 8) {
          throw new TypeError('invalid FEN rank width');
        }
      }

      if (whiteKings !== 1 || blackKings !== 1) {
        throw new TypeError('invalid FEN king count');
      }

      if (turn !== 'w' && turn !== 'b') {
        throw new TypeError('invalid FEN turn');
      }

      if (
        castling !== '-' &&
        !/^(?=.+)K?Q?k?q?$/.test(castling)
      ) {
        throw new TypeError('invalid FEN castling');
      }

      if (
        ep !== '-' &&
        !/^[a-h][36]$/.test(ep)
      ) {
        throw new TypeError('invalid FEN en passant');
      }

      if (
        !/^\d+$/.test(half) ||
        !/^\d+$/.test(full)
      ) {
        throw new TypeError('invalid FEN counters');
      }

      integer(
        Number(half),
        'halfmove clock', 0, Number.MAX_SAFE_INTEGER
      );

      integer(
        Number(full),
        'fullmove number', 1, Number.MAX_SAFE_INTEGER
      );

      // Syntax validation only. Not a complete chess-legality
      // or historical-position-reachability proof.

      return [
        board,
        turn,
        castling,
        ep,
        String(Number(half)),
        String(Number(full))
      ].join(' ');
    }

    function whiteScore(result) {
      if (result === '1-0') return 1;
      if (result === '0-1') return 0;
      if (result === '1/2-1/2') return 0.5;

      throw new TypeError('invalid completed game result');
    }

    function resultFromWhiteScore(score) {
      if (score === 1) return '1-0';
      if (score === 0) return '0-1';
      if (score === 0.5) return '1/2-1/2';

      throw new TypeError('invalid White score');
    }

    function normalizeProvenance(value) {
      const supplied = value == null
        ? [{ kind: 'unknown', source: 'unspecified' }]
        : Array.isArray(value)
          ? value
          : [value];

      if (!supplied.length) {
        throw new TypeError('empty provenance');
      }

      const unique = new Map();

      for (const item of supplied) {
        if (!object(item)) {
          throw new TypeError('invalid provenance entry');
        }

        const kind = item.kind ?? 'unknown';

        if (
          !['real', 'synthetic', 'unknown'].includes(kind)
        ) {
          throw new TypeError('invalid provenance kind');
        }

        const source = nonemptyString(
          item.source ?? 'unspecified',
          'provenance source'
        );

        let sha256 = null;

        if (item.sha256 != null) {
          if (
            typeof item.sha256 !== 'string' ||
            !SHA256_RE.test(item.sha256)
          ) {
            throw new TypeError('invalid provenance SHA-256');
          }

          sha256 = item.sha256.toLowerCase();
        }

        const entry = { kind, source, sha256 };

        unique.set(canonical(entry), entry);
      }

      return [...unique.entries()]
        .sort((a, b) => lexical(a[0], b[0]))
        .map(entry => entry[1]);
    }

    function sourceKey(source, sha256) {
      return JSON.stringify([source, sha256]);
    }

    function verifiedSourceRegistry(sources) {
      if (!Array.isArray(sources)) {
        throw new TypeError('verifiedSources must be an array');
      }

      const registry = new Set();

      for (const item of sources) {
        if (
          !object(item) ||
          typeof item.sha256 !== 'string' ||
          !SHA256_RE.test(item.sha256)
        ) {
          throw new TypeError('invalid verified source');
        }

        registry.add(sourceKey(
          nonemptyString(item.source, 'verified source'),
          item.sha256.toLowerCase()
        ));
      }

      return registry;
    }

    function isVerifiedReal(row, registry) {
      return (
        row.provenance.length > 0 &&
        row.provenance.every(entry =>
          entry.kind === 'real' &&
          entry.sha256 !== null &&
          registry.has(sourceKey(
            entry.source,
            entry.sha256
          ))
        )
      );
    }

    function exactScore(row) {
      if (row.tbOutcome != null) {
        if (![-1, 0, 1].includes(row.tbOutcome)) {
          throw new TypeError('invalid TB outcome');
        }

        return (row.tbOutcome + 1) / 2;
      }

      if (row.mate != null && row.mate !== 0) {
        if (!Number.isSafeInteger(row.mate)) {
          throw new TypeError('invalid mate');
        }

        return row.mate > 0 ? 1 : 0;
      }

      if (row.cp >= 10000) return 1;
      if (row.cp <= -10000) return 0;

      return null;
    }

    function normalizeRecord(raw) {
      if (!object(raw)) {
        throw new TypeError('record object required');
      }

      const row = copyJson(raw);

      row.gameId = canonicalGameId(row.gameId);

      row.ply = integer(
        row.ply, 'ply', 0, Number.MAX_SAFE_INTEGER
      );

      row.fen = normalizeFen(row.fen);

      row.sideToMove = row.fen.split(' ')[1];

      if (
        row.perspective !== undefined &&
        row.perspective !== 'stm' &&
        row.perspective !== 'side-to-move'
      ) {
        throw new TypeError(
          'CP and target must use side-to-move perspective'
        );
      }

      row.perspective = 'stm';

      if (!finite(row.cp)) {
        throw new TypeError('finite CP required');
      }

      if (
        row.mate != null &&
        !Number.isSafeInteger(row.mate)
      ) {
        throw new TypeError('invalid mate');
      }

      if (
        row.tbOutcome != null &&
        ![-1, 0, 1].includes(row.tbOutcome)
      ) {
        throw new TypeError('invalid TB outcome');
      }

      if (row.tablebase != null && row.tablebase !== false) {
        const tb = row.tablebase;

        let outcome;

        if ([-1, 0, 1].includes(tb)) {
          outcome = tb;
        } else if (
          object(tb) &&
          tb.verified === true &&
          [-1, 0, 1].includes(tb.outcome)
        ) {
          outcome = tb.outcome;
        } else {
          throw new TypeError('unverified tablebase outcome');
        }

        if (
          row.tbOutcome != null &&
          row.tbOutcome !== outcome
        ) {
          throw new Error('conflicting TB outcomes');
        }

        row.tbOutcome = outcome;
      }

      if (
        row.target !== undefined &&
        !targetValue(row.target)
      ) {
        throw new TypeError('invalid target');
      }

      if (row.result !== undefined) {
        const score = whiteScore(row.result);

        const expectedTarget = row.sideToMove === 'w'
          ? score
          : 1 - score;

        if (
          row.target !== undefined &&
          row.target !== expectedTarget
        ) {
          throw new Error('target/result perspective mismatch');
        }

        row.target = expectedTarget;
      } else if (targetValue(row.target)) {
        const score = row.sideToMove === 'w'
          ? row.target
          : 1 - row.target;

        row.result = resultFromWhiteScore(score);
      } else {
        throw new TypeError('completed result or target required');
      }

      if (
        row.dccSensors != null &&
        !object(row.dccSensors)
      ) {
        throw new TypeError('invalid DCC sensors');
      }

      row.dccSensors = row.dccSensors ?? {};

      row.provenance = normalizeProvenance(
        row.provenance
      );

      row.mate = row.mate ?? null;
      row.tbOutcome = row.tbOutcome ?? null;

      // No source-supplied approval flag is authoritative.

      delete row.verifiedReal;
      delete row.productionGoPassed;

      return row;
    }

    function recordKey(row) {
      return JSON.stringify([
        row.gameId,
        row.ply,
        row.fen
      ]);
    }

    function gamePlyKey(row) {
      return JSON.stringify([
        row.gameId,
        row.ply
      ]);
    }

    function semanticRecord(row) {
      const detached = copyJson(row);

      delete detached.provenance;

      return canonical(detached);
    }

    function rowOrder(a, b) {
      return (
        lexical(a.gameId, b.gameId) ||
        a.ply - b.ply ||
        lexical(a.fen, b.fen)
      );
    }

    function groupByGame(records) {
      const groups = new Map();

      for (const row of records) {
        if (!groups.has(row.gameId)) {
          groups.set(row.gameId, []);
        }

        groups.get(row.gameId).push(row);
      }

      return groups;
    }

    function buildDataset(records, opts = {}) {
      const config = normalizeOptions(opts);

      if (!Array.isArray(records)) {
        throw new TypeError('records must be an array');
      }

      const registry = verifiedSourceRegistry(
        config.verifiedSources
      );

      const errors = [];
      const byKey = new Map();
      const byGamePly = new Map();
      const conflictKeys = new Set();

      let rejectedCount = 0;
      let duplicateCount = 0;

      for (let index = 0; index < records.length; index++) {
        let row;

        try {
          row = normalizeRecord(records[index]);
        } catch (error) {
          rejectedCount++;

          errors.push({
            code: 'INVALID_RECORD',
            index,
            message: String(error.message)
          });

          continue;
        }

        const key = recordKey(row);
        const plyKey = gamePlyKey(row);

        if (
          byGamePly.has(plyKey) &&
          byGamePly.get(plyKey) !== key
        ) {
          conflictKeys.add(byGamePly.get(plyKey));
          conflictKeys.add(key);

          errors.push({
            code: 'CONFLICTING_FEN_AT_GAME_PLY',
            gameId: row.gameId,
            ply: row.ply
          });
        } else {
          byGamePly.set(plyKey, key);
        }

        if (byKey.has(key)) {
          const previous = byKey.get(key);

          duplicateCount++;

          if (
            semanticRecord(previous) !==
            semanticRecord(row)
          ) {
            conflictKeys.add(key);

            errors.push({
              code: 'CONFLICTING_DUPLICATE',
              gameId: row.gameId,
              ply: row.ply
            });
          } else {
            previous.provenance = normalizeProvenance([
              ...previous.provenance,
              ...row.provenance
            ]);
          }

          continue;
        }

        byKey.set(key, row);
      }

      const preliminary = [...byKey.entries()]
        .filter(([key]) => !conflictKeys.has(key))
        .map(([, row]) => row)
        .sort(rowOrder);

      const inconsistentGames = new Set();

      for (const [gameId, rows] of groupByGame(preliminary)) {
        const results = new Set(
          rows.map(row => row.result)
        );

        if (results.size !== 1) {
          inconsistentGames.add(gameId);

          errors.push({
            code: 'INCONSISTENT_GAME_RESULT',
            gameId
          });
        }

        for (const field of ['white', 'black', 'event']) {
          const values = new Set(
            rows
              .filter(row => row[field] != null)
              .map(row => canonical(row[field]))
          );

          if (values.size > 1) {
            inconsistentGames.add(gameId);

            errors.push({
              code: 'INCONSISTENT_GAME_METADATA',
              gameId,
              field
            });
          }
        }
      }

      const accepted = preliminary.filter(
        row => !inconsistentGames.has(row.gameId)
      );

      const real = accepted.filter(
        row => isVerifiedReal(row, registry)
      );

      const groups = groupByGame(accepted);

      const verifiedRealGames = [...groups.values()]
        .filter(rows =>
          rows.every(row => isVerifiedReal(row, registry))
        ).length;

      const provenanceSources = normalizeProvenance(
        accepted.length
          ? accepted.flatMap(row => row.provenance)
          : [{ kind: 'unknown', source: 'empty-dataset' }]
      );

      return {
        version: VERSION,
        records: accepted,
        inputCount: records.length,
        acceptedCount: accepted.length,
        duplicateCount,
        rejectedCount,
        quarantinedCount: byKey.size - accepted.length,
        totalPositions: accepted.length,
        totalGames: groups.size,
        realPositions: real.length,
        realGames: verifiedRealGames,
        syntheticPositions: accepted.filter(row =>
          row.provenance.some(p => p.kind === 'synthetic')
        ).length,
        unverifiedPositions: accepted.length - real.length,
        provenance: {
          sources: accepted.length ? provenanceSources : [],
          verificationMode: 'caller_verified_source_registry',
          allVerifiedReal:
            accepted.length > 0 &&
            real.length === accepted.length,
          verifiedSourceCount: registry.size
        },
        invariantErrors: errors.length,
        errors
      };
    }

    /*
     * ==================================================
     * GAME-LEVEL HOLDOUT
     * ==================================================
     */

    function splitCleanRecords(records, config) {
      const gameIds = [...groupByGame(records).keys()]
        .sort(lexical);

      if (gameIds.length < 2) {
        return {
          train: records.slice(),
          test: [],
          trainGameIds: gameIds,
          testGameIds: [],
          trainGamesCount: gameIds.length,
          testGamesCount: 0,
          trainPositionsCount: records.length,
          testPositionsCount: 0,
          overlapGames: 0,
          leakage: false,
          positionConservation: true,
          valid: false,
          seed: config.splitSeed,
          testRatio: config.testRatio
        };
      }

      const shuffled = shuffle(
        gameIds,
        mulberry32(config.splitSeed)
      );

      const testCount = clamp(
        Math.round(gameIds.length * config.testRatio),
        1,
        gameIds.length - 1
      );

      const testGameIds = shuffled
        .slice(0, testCount)
        .sort(lexical);

      const trainGameIds = shuffled
        .slice(testCount)
        .sort(lexical);

      const trainSet = new Set(trainGameIds);
      const testSet = new Set(testGameIds);

      const train = records.filter(
        row => trainSet.has(row.gameId)
      );

      const test = records.filter(
        row => testSet.has(row.gameId)
      );

      const overlapGames = trainGameIds.filter(
        id => testSet.has(id)
      ).length;

      const positionConservation =
        train.length + test.length === records.length;

      return {
        train,
        test,
        trainGameIds,
        testGameIds,
        trainGamesCount: trainGameIds.length,
        testGamesCount: testGameIds.length,
        trainPositionsCount: train.length,
        testPositionsCount: test.length,
        overlapGames,
        leakage: overlapGames !== 0,
        positionConservation,
        valid:
          overlapGames === 0 &&
          positionConservation &&
          train.length > 0 &&
          test.length > 0,
        seed: config.splitSeed,
        testRatio: config.testRatio
      };
    }

    function splitByGame(records, opts = {}) {
      const config = normalizeOptions(opts);
      const dataset = buildDataset(records, opts);

      return {
        ...splitCleanRecords(dataset.records, config),
        invariantErrors: dataset.invariantErrors,
        errors: dataset.errors
      };
    }

    /*
     * ==================================================
     * DEPENDENCY RESOLUTION
     * ==================================================
     *
     * Explicit null disables an individual dependency.
     * No require(), network lookup or hidden installation.
     */

    function dependency(config, names) {
      if (!object(config.deps)) {
        throw new TypeError('deps must be an object');
      }

      for (const name of names) {
        if (own(config.deps, name)) {
          return config.deps[name];
        }
      }

      if (config.useGlobals && root) {
        for (const name of names) {
          if (root[name] != null) {
            return root[name];
          }
        }
      }

      return null;
    }

    /*
     * ==================================================
     * DETERMINISTIC CALIBRATION FALLBACK
     * ==================================================
     */

    function logistic(z) {
      if (!finite(z)) {
        throw new TypeError('nonfinite logistic argument');
      }

      if (z >= 0) {
        return 1 / (1 + Math.exp(-z));
      }

      const e = Math.exp(z);

      return e / (1 + e);
    }

    function softProbability(z) {
      return clamp(logistic(z), EPS, 1 - EPS);
    }

    function baselineExpectedScore(cp) {
      if (!finite(cp)) {
        throw new TypeError('finite CP required');
      }

      if (cp >= 10000) return 1;
      if (cp <= -10000) return 0;

      return softProbability(K * cp);
    }

    function normalizedCalibrationSensors(sensors) {
      const s = sensors ?? {};

      const stability = finite(s.stability)
        ? clamp01(s.stability)
        : 0.5;

      const volatility = finite(s.volatilityNormalized)
        ? clamp01(s.volatilityNormalized)
        : finite(s.volatility)
          ? clamp01(s.volatility / 40)
          : 0.25;

      const complexity = finite(s.complexity)
        ? clamp01(s.complexity)
        : 0.4;

      const missingCount =
        Number(!finite(s.stability)) +
        Number(
          !finite(s.volatility) &&
          !finite(s.volatilityNormalized)
        ) +
        Number(!finite(s.complexity));

      const risk = clamp01(
        (1 - stability + volatility + complexity) / 3
      );

      return {
        stability,
        volatility,
        complexity,
        missingCount,
        risk,
        bin: Math.min(2, Math.floor(risk * 3))
      };
    }

    /*
     * C1: inverse-temperature fit using convex fractional
     * log loss, matching the Krog 4 model family.
     */

    function fitInverseTemperature(rows) {
      if (!rows.length) {
        throw new RangeError('empty temperature training');
      }

      let lo = 0.005;
      let hi = 4;

      function derivative(beta) {
        let sum = 0;

        for (const row of rows) {
          const x = K * row.cp;

          sum += x * (
            logistic(beta * x) - row.target
          );
        }

        return sum / rows.length;
      }

      if (derivative(lo) >= 0) return lo;
      if (derivative(hi) <= 0) return hi;

      for (let i = 0; i < 48; i++) {
        const mid = (lo + hi) / 2;

        if (derivative(mid) > 0) {
          hi = mid;
        } else {
          lo = mid;
        }
      }

      return (lo + hi) / 2;
    }

    /*
     * C2: 100-CP bins and weighted PAVA.
     *
     * PAVA block means minimize weighted squared error
     * under a nondecreasing score constraint.
     */

    function fitPava(rows) {
      if (!rows.length) {
        throw new RangeError('empty PAVA training');
      }

      const bins = new Map();

      for (const row of rows) {
        const id = Math.floor(row.cp / 100);

        if (!bins.has(id)) {
          bins.set(id, {
            id,
            count: 0,
            cpSum: 0,
            targetSum: 0
          });
        }

        const bin = bins.get(id);

        bin.count++;
        bin.cpSum += row.cp;
        bin.targetSum += row.target;
      }

      const ordered = [...bins.values()]
        .sort((a, b) => a.id - b.id);

      const stack = [];

      for (let i = 0; i < ordered.length; i++) {
        const bin = ordered[i];

        stack.push({
          lo: i,
          hi: i,
          count: bin.count,
          sum: bin.targetSum
        });

        while (stack.length >= 2) {
          const right = stack[stack.length - 1];
          const left = stack[stack.length - 2];

          if (
            left.sum / left.count <=
            right.sum / right.count
          ) {
            break;
          }

          stack.pop();
          stack.pop();

          stack.push({
            lo: left.lo,
            hi: right.hi,
            count: left.count + right.count,
            sum: left.sum + right.sum
          });
        }
      }

      const knots = new Array(ordered.length);

      for (const block of stack) {
        const score = block.sum / block.count;

        for (let i = block.lo; i <= block.hi; i++) {
          knots[i] = {
            cp: ordered[i].cpSum / ordered[i].count,
            score
          };
        }
      }

      return knots;
    }

    function interpolatePava(knots, cp) {
      if (cp <= knots[0].cp) {
        return knots[0].score;
      }

      const last = knots[knots.length - 1];

      if (cp >= last.cp) {
        return last.score;
      }

      let lo = 0;
      let hi = knots.length - 1;

      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);

        if (knots[mid].cp <= cp) {
          lo = mid;
        } else {
          hi = mid;
        }
      }

      const a = knots[lo];
      const b = knots[hi];
      const t = (cp - a.cp) / (b.cp - a.cp);

      return a.score + t * (b.score - a.score);
    }

    /*
     * C3: fixed DCC risk strata.
     *
     * A risk stratum needs at least four distinct training
     * games. Otherwise it uses the global C1 temperature.
     */

    function fitConditioned(rows) {
      const globalBeta = fitInverseTemperature(rows);

      const bins = [[], [], []];

      for (const row of rows) {
        const sensors = normalizedCalibrationSensors(
          row.dccSensors
        );

        if (sensors.missingCount < 3) {
          bins[sensors.bin].push(row);
        }
      }

      return {
        globalBeta,
        bins: bins.map(bucket => {
          const games = groupByGame(bucket).size;

          return {
            games,
            positions: bucket.length,
            inverseTemperature: games >= 4
              ? fitInverseTemperature(bucket)
              : globalBeta,
            fallback: games < 4
          };
        })
      };
    }

    function fitFallbackModels(train) {
      const soft = train.filter(
        row => exactScore(row) === null
      );

      if (!soft.length) {
        throw new Error('no soft training positions');
      }

      return {
        C0: { id: 'C0' },
        C1: {
          id: 'C1',
          inverseTemperature: fitInverseTemperature(soft)
        },
        C2: {
          id: 'C2',
          knots: fitPava(soft)
        },
        C3: {
          id: 'C3',
          ...fitConditioned(soft)
        }
      };
    }

    function predictFallback(row, model) {
      const exact = exactScore(row);

      if (exact !== null) return exact;

      if (model.id === 'C0') {
        return baselineExpectedScore(row.cp);
      }

      if (model.id === 'C1') {
        return softProbability(
          K * row.cp * model.inverseTemperature
        );
      }

      if (model.id === 'C2') {
        const monotone = interpolatePava(
          model.knots,
          row.cp
        );

        const linear = clamp01(
          (row.cp + 10000) / 20000
        );

        return clamp(
          0.999 * monotone + 0.001 * linear,
          EPS,
          1 - EPS
        );
      }

      if (model.id === 'C3') {
        const sensors = normalizedCalibrationSensors(
          row.dccSensors
        );

        const beta = sensors.missingCount === 3
          ? model.globalBeta
          : model.bins[sensors.bin].inverseTemperature;

        return softProbability(K * row.cp * beta);
      }

      throw new Error('unknown calibration model');
    }

    /*
     * Explicitly pass only calibration inputs.
     * No result/target, playedMove or oracle at inference.
     */

    function calibrationInput(row) {
      return {
        gameId: row.gameId,
        cp: row.cp,
        mate: row.mate,
        tbOutcome: row.tbOutcome,
        dccSensors: copyJson(row.dccSensors)
      };
    }

    function fitCalibrationBackend(train, config) {
      const api = dependency(config, [
        'ChessCdbWdlCalibration',
        'calibration'
      ]);

      if (api == null) {
        const models = fitFallbackModels(train);

        return {
          name: 'standalone_fallback',
          version: VERSION,
          models,
          predict(row, id) {
            return predictFallback(row, models[id]);
          }
        };
      }

      const required = [
        'createBaselineModel',
        'fitTemperature',
        'fitMonotoneBins',
        'fitDccConditioned',
        'calibrateScore'
      ];

      if (!required.every(key =>
        typeof api[key] === 'function'
      )) {
        throw new Error('invalid calibration dependency API');
      }

      const trainingRows = () =>
        train.map(row => ({
          ...calibrationInput(row),
          target: row.target
        }));

      // This arena computes its own held-out game-cluster CI.
      // Per-position fitted-score uncertainty is not requested.

      const fitOptions = () => ({
        bootstrapIterations: 0,
        seed: config.seed
      });

      const models = {
        C0: api.createBaselineModel(),
        C1: api.fitTemperature(
          trainingRows(),
          fitOptions()
        ),
        C2: api.fitMonotoneBins(
          trainingRows(),
          fitOptions()
        ),
        C3: api.fitDccConditioned(
          trainingRows(),
          fitOptions()
        )
      };

      for (const id of MODEL_IDS) {
        if (!object(models[id]) || models[id].id !== id) {
          throw new Error('invalid fitted model: ' + id);
        }
      }

      const snapshots = Object.fromEntries(
        MODEL_IDS.map(id => [id, canonical(models[id])])
      );

      return {
        name: 'ChessCdbWdlCalibration',
        version: api.VERSION ?? 'unknown',
        models,
        predict(row, id) {
          const result = api.calibrateScore({
            ...calibrationInput(row),
            model: copyJson(models[id])
          });

          if (
            !object(result) ||
            !probability(result.expectedScore)
          ) {
            throw new Error('invalid calibrated expected score');
          }

          if (
            canonical(models[id]) !== snapshots[id]
          ) {
            throw new Error('fitted model mutation');
          }

          if (
            own(result, 'rawCpPreserved') &&
            result.rawCpPreserved !== row.cp
          ) {
            throw new Error('raw CP preservation failure');
          }

          return result.expectedScore;
        }
      };
    }

    /*
     * ==================================================
     * BRIER, ECE AND PAIRED GAME-CLUSTER BOOTSTRAP
     * ==================================================
     */

    function validateMetricInputs(predictions, targets) {
      if (
        !Array.isArray(predictions) ||
        !Array.isArray(targets) ||
        predictions.length !== targets.length ||
        !predictions.every(probability) ||
        !targets.every(targetValue)
      ) {
        throw new TypeError('invalid metric arrays');
      }
    }

    function brierScore(predictions, targets) {
      validateMetricInputs(predictions, targets);

      return mean(predictions.map(
        (p, i) => (p - targets[i]) ** 2
      ));
    }

    function expectedCalibrationError(
      predictions,
      targets,
      binCount = DEFAULT_ECE_BINS
    ) {
      validateMetricInputs(predictions, targets);

      integer(binCount, 'ECE bins', 2, 100);

      const bins = Array.from(
        { length: binCount },
        (_, index) => ({
          index,
          lower: index / binCount,
          upper: (index + 1) / binCount,
          count: 0,
          predictionSum: 0,
          targetSum: 0
        })
      );

      for (let i = 0; i < predictions.length; i++) {
        const p = predictions[i];

        const index = Math.min(
          binCount - 1,
          Math.floor(p * binCount)
        );

        const bin = bins[index];

        bin.count++;
        bin.predictionSum += p;
        bin.targetSum += targets[i];
      }

      let ece = 0;

      const details = bins.map(bin => {
        const predicted = ratio(
          bin.predictionSum, bin.count
        );

        const observed = ratio(
          bin.targetSum, bin.count
        );

        const gap = bin.count
          ? Math.abs(predicted - observed)
          : null;

        if (gap !== null) {
          ece += (
            bin.count / predictions.length
          ) * gap;
        }

        return {
          index: bin.index,
          lower: bin.lower,
          upper: bin.upper,
          count: bin.count,
          meanPrediction: predicted,
          meanTarget: observed,
          absoluteGap: gap
        };
      });

      return {
        ece: predictions.length ? ece : null,
        binCount,
        bins: details
      };
    }

    function pairedGameBootstrap(
      records,
      baselinePredictions,
      candidatePredictions,
      opts = {}
    ) {
      if (!Array.isArray(records)) {
        throw new TypeError('bootstrap records required');
      }

      const config = normalizeOptions(opts);

      const targets = records.map(row => row.target);

      validateMetricInputs(
        baselinePredictions, targets
      );

      validateMetricInputs(
        candidatePredictions, targets
      );

      const grouped = new Map();

      let originalSum = 0;

      for (let i = 0; i < records.length; i++) {
        const id = canonicalGameId(records[i].gameId);

        const difference =
          (baselinePredictions[i] - targets[i]) ** 2 -
          (candidatePredictions[i] - targets[i]) ** 2;

        if (!grouped.has(id)) {
          grouped.set(id, {
            sum: 0,
            count: 0
          });
        }

        const game = grouped.get(id);

        game.sum += difference;
        game.count++;

        originalSum += difference;
      }

      const gameIds = [...grouped.keys()].sort(lexical);
      const games = gameIds.map(id => grouped.get(id));

      const observed = ratio(
        originalSum, records.length
      );

      if (games.length < 2) {
        return {
          low: null,
          high: null,
          mean: observed,
          valid: false,
          gameCount: games.length,
          iterations: 0,
          confidenceLevel: 0.95,
          method: 'paired_game_cluster_percentile'
        };
      }

      const rng = mulberry32(config.seed);

      const samples = new Array(
        config.bootstrapIterations
      );

      for (let b = 0; b < samples.length; b++) {
        let sum = 0;
        let count = 0;

        for (let g = 0; g < games.length; g++) {
          const chosen = games[
            Math.floor(rng() * games.length)
          ];

          sum += chosen.sum;
          count += chosen.count;
        }

        // Position-weighted estimand, with game-level
        // dependence preserved by complete-cluster sampling.

        samples[b] = sum / count;
      }

      samples.sort((a, b) => a - b);

      return {
        low: quantile(samples, 0.025),
        high: quantile(samples, 0.975),
        mean: observed,
        valid: true,
        gameCount: games.length,
        iterations: samples.length,
        confidenceLevel: 0.95,
        method: 'paired_game_cluster_percentile',
        estimand: 'position_weighted_delta_brier',
        seed: config.seed
      };
    }

    /*
     * ==================================================
     * CALIBRATION EVALUATION
     * ==================================================
     */

    function evaluateCalibrationClean(
      dataset,
      config,
      originalOptions
    ) {
      const split = splitCleanRecords(
        dataset.records,
        config
      );

      const errors = [];

      const trainSoft = split.train.filter(
        row => exactScore(row) === null
      );

      const testSoft = split.test.filter(
        row => exactScore(row) === null
      );

      const testExact = split.test.filter(
        row => exactScore(row) !== null
      );

      const report = {
        version: VERSION,
        primaryModelId: PRIMARY_MODEL_ID,
        backend: null,
        backendVersion: null,
        models: null,
        metrics: Object.fromEntries(
          MODEL_IDS.map(id => [
            id,
            {
              brier: null,
              brierScore: null,
              ece: null,
              deltaBrier: null,
              ci95Low: null,
              ci95High: null,
              pairedCI95: null
            }
          ])
        ),
        ranking: [],
        predictions: [],
        trainGameIds: split.trainGameIds,
        testGameIds: split.testGameIds,
        trainGames: split.trainGamesCount,
        testGames: split.testGamesCount,
        trainPositions: split.trainPositionsCount,
        testPositions: split.testPositionsCount,
        trainSoftPositions: trainSoft.length,
        testSoftPositions: testSoft.length,
        testSoftGames: groupByGame(testSoft).size,
        testExactPositions: testExact.length,
        overlapGames: split.overlapGames,
        leakage: split.leakage,
        positionConservation: split.positionConservation,
        exactProtection: {
          checked: 0,
          preserved: 0,
          failed: 0,
          passed: false
        },
        valid: false,
        productionGoPassed: false,
        errors,
        invariantErrors: 0
      };

      if (
        !split.valid ||
        !trainSoft.length ||
        !testSoft.length
      ) {
        report.unavailableReason =
          'INSUFFICIENT_SOFT_TRAIN_TEST_DATA';

        return report;
      }

      try {
        const backend = fitCalibrationBackend(
          split.train,
          config
        );

        report.backend = backend.name;
        report.backendVersion = backend.version;
        report.models = copyJson(backend.models);

        const predictions = Object.fromEntries(
          MODEL_IDS.map(id => [id, []])
        );

        const targets = testSoft.map(row => row.target);

        for (const row of testSoft) {
          const scores = {};

          for (const id of MODEL_IDS) {
            const p = backend.predict(row, id);

            if (!probability(p)) {
              throw new Error(
                'nonfinite or out-of-range prediction: ' + id
              );
            }

            if (
              id === 'C0' &&
              Math.abs(
                p - baselineExpectedScore(row.cp)
              ) > 1e-10
            ) {
              throw new Error('C0 baseline mismatch');
            }

            predictions[id].push(p);
            scores[id] = p;
          }

          report.predictions.push({
            gameId: row.gameId,
            ply: row.ply,
            fen: row.fen,
            target: row.target,
            scores
          });
        }

        const baseline = brierScore(
          predictions.C0,
          targets
        );

        for (const id of MODEL_IDS) {
          const brier = brierScore(
            predictions[id],
            targets
          );

          const calibration = expectedCalibrationError(
            predictions[id],
            targets,
            config.eceBins
          );

          const ci = pairedGameBootstrap(
            testSoft,
            predictions.C0,
            predictions[id],
            originalOptions
          );

          const deltaBrier = baseline - brier;

          if (
            ci.mean === null ||
            Math.abs(ci.mean - deltaBrier) > 1e-10
          ) {
            throw new Error('paired Brier accounting mismatch');
          }

          report.metrics[id] = {
            brier,
            brierScore: brier,
            ece: calibration.ece,
            eceBins: calibration.bins,
            deltaBrier,
            absoluteBrierImprovementVsC0: deltaBrier,
            relativeBrierImprovementVsC0:
              baseline > 0
                ? deltaBrier / baseline
                : null,
            ci95Low: ci.low,
            ci95High: ci.high,
            pairedCI95: ci,
            positions: testSoft.length,
            games: report.testSoftGames,
            improvementGatePassed:
              id !== 'C0' &&
              deltaBrier > 0 &&
              ci.valid &&
              ci.low > 0
          };
        }

        /*
         * Actual exact positions plus boundary probes.
         *
         * Boundary probes are invariant checks, never
         * training/evaluation observations or evidence counts.
         */

        const probes = [
          { cp: 10000, mate: null, tbOutcome: null },
          { cp: -10000, mate: null, tbOutcome: null },
          { cp: 0, mate: 3, tbOutcome: null },
          { cp: 0, mate: -3, tbOutcome: null },
          { cp: 15000, mate: 2, tbOutcome: 0 },
          { cp: -15000, mate: -2, tbOutcome: 1 },
          { cp: 15000, mate: 2, tbOutcome: -1 }
        ].map((row, i) => ({
          gameId: 'boundary-' + i,
          dccSensors: {},
          ...row
        }));

        for (const row of [...testExact, ...probes]) {
          const expected = exactScore(row);

          for (const id of MODEL_IDS) {
            report.exactProtection.checked++;

            let passed = false;

            try {
              passed =
                backend.predict(row, id) === expected;
            } catch (_) {
              passed = false;
            }

            if (passed) {
              report.exactProtection.preserved++;
            } else {
              report.exactProtection.failed++;

              errors.push({
                code: 'EXACT_OUTCOME_NOT_PRESERVED',
                modelId: id,
                gameId: row.gameId
              });
            }
          }
        }

        report.exactProtection.passed =
          report.exactProtection.failed === 0;

        report.ranking = MODEL_IDS.slice().sort(
          (a, b) =>
            report.metrics[a].brier -
            report.metrics[b].brier ||
            lexical(a, b)
        );

        report.valid = errors.length === 0;
      } catch (error) {
        errors.push({
          code: 'CALIBRATION_EVALUATION_FAILED',
          message: String(error.message)
        });

        report.valid = false;
      }

      report.invariantErrors = errors.length;

      return report;
    }

    function evaluateCalibration(records, opts = {}) {
      const config = normalizeOptions(opts);
      const dataset = buildDataset(records, opts);

      const report = evaluateCalibrationClean(
        dataset,
        config,
        opts
      );

      return {
        ...report,
        valid:
          report.valid &&
          dataset.invariantErrors === 0,
        invariantErrors:
          report.invariantErrors +
          dataset.invariantErrors,
        errors: [
          ...dataset.errors,
          ...report.errors
        ]
      };
    }

    /*
     * ==================================================
     * SHADOW REPLAY
     * ==================================================
     */

    function validateMove(move) {
      if (
        typeof move !== 'string' ||
        !MOVE_RE.test(move) ||
        move.slice(0, 2) === move.slice(2, 4)
      ) {
        throw new TypeError('invalid UCI move');
      }

      return move;
    }

    function candidateScore(candidate) {
      if (candidate.tbOutcome != null) {
        if (![-1, 0, 1].includes(candidate.tbOutcome)) {
          throw new TypeError('invalid candidate TB outcome');
        }

        return {
          score: (candidate.tbOutcome + 1) / 2,
          hard: 'tb'
        };
      }

      if (
        candidate.cp !== undefined &&
        !finite(candidate.cp)
      ) {
        throw new TypeError('invalid candidate CP');
      }

      if (
        finite(candidate.cp) &&
        Math.abs(candidate.cp) >= 10000
      ) {
        return {
          score: candidate.cp > 0 ? 1 : 0,
          hard: 'mate'
        };
      }

      if (candidate.wdl !== undefined) {
        const wdl = Array.isArray(candidate.wdl)
          ? candidate.wdl
          : object(candidate.wdl)
            ? [
                candidate.wdl.win,
                candidate.wdl.draw,
                candidate.wdl.loss
              ]
            : null;

        if (
          !wdl ||
          wdl.length !== 3 ||
          !wdl.every(x => finite(x) && x >= 0)
        ) {
          throw new TypeError('invalid candidate WDL');
        }

        const scale = Math.max(...wdl);

        if (scale === 0) {
          throw new TypeError('empty candidate WDL');
        }

        const [w, d, l] = wdl.map(x => x / scale);

        return {
          score: clamp(
            (w + 0.5 * d) / (w + d + l),
            EPS,
            1 - EPS
          ),
          hard: null
        };
      }

      return {
        score: baselineExpectedScore(candidate.cp),
        hard: null
      };
    }

    function validateCandidates(list, legalSet) {
      if (!Array.isArray(list)) {
        throw new TypeError('candidate list required');
      }

      const seen = new Set();

      return list.map(raw => {
        if (!object(raw)) {
          throw new TypeError('invalid candidate');
        }

        const move = validateMove(raw.move);

        if (!legalSet.has(move)) {
          throw new Error('candidate outside legal whitelist');
        }

        if (seen.has(move)) {
          throw new Error('duplicate candidate move');
        }

        seen.add(move);

        const candidate = { move };

        for (const field of [
          'cp', 'wdl', 'tbOutcome', 'stability'
        ]) {
          if (raw[field] != null) {
            candidate[field] = copyJson(raw[field]);
          }
        }

        if (
          candidate.stability !== undefined &&
          !probability(candidate.stability)
        ) {
          throw new TypeError('invalid candidate stability');
        }

        candidateScore(candidate);

        return candidate;
      });
    }

    function normalizeShadowSensors(sensors) {
      const s = sensors ?? {};

      return {
        stability: finite(s.stability)
          ? clamp01(s.stability)
          : 0.5,
        volatility: finite(s.volatility)
          ? clamp01(s.volatility / 40)
          : 0.25,
        complexity: finite(s.complexity)
          ? clamp01(s.complexity)
          : 0.4,
        tunnel: s.tunnel === true
          ? 1
          : finite(s.tunnel)
            ? clamp01(s.tunnel)
            : 0
      };
    }

    function validateNormalizedSensors(sensors) {
      if (!object(sensors)) {
        throw new Error('invalid normalized sensors');
      }

      for (const key of [
        'stability',
        'volatility',
        'complexity',
        'tunnel'
      ]) {
        if (!probability(sensors[key])) {
          throw new Error(
            'normalized sensor out of range: ' + key
          );
        }
      }

      return {
        stability: sensors.stability,
        volatility: sensors.volatility,
        complexity: sensors.complexity,
        tunnel: sensors.tunnel
      };
    }

    function primaryGap(primary) {
      if (
        primary.length < 2 ||
        !primary.every(c => finite(c.cp))
      ) {
        return null;
      }

      const sorted = primary
        .map(c => clamp(c.cp, -10000, 10000))
        .sort((a, b) => b - a);

      return sorted[0] - sorted[1];
    }

    function engineDisagreement(primary, secondary) {
      const byMove = new Map(
        secondary
          .filter(c => finite(c.cp))
          .map(c => [
            c.move,
            clamp(c.cp, -10000, 10000)
          ])
      );

      let max = null;

      for (const c of primary) {
        if (finite(c.cp) && byMove.has(c.move)) {
          const difference = Math.abs(
            clamp(c.cp, -10000, 10000) -
            byMove.get(c.move)
          );

          max = max === null
            ? difference
            : Math.max(max, difference);
        }
      }

      return max;
    }

    function prepareShadowInput(row, config) {
      if (!Array.isArray(row.legalMoves)) {
        throw new Error('verified legalMoves required');
      }

      const legalMoves = row.legalMoves
        .map(validateMove)
        .sort(lexical);

      const legalSet = new Set(legalMoves);

      if (legalSet.size !== legalMoves.length) {
        throw new Error('duplicate legal move');
      }

      if (!legalMoves.length) {
        throw new Error('no legal moves for shadow replay');
      }

      if (row.playedMove != null) {
        validateMove(row.playedMove);

        if (!legalSet.has(row.playedMove)) {
          throw new Error('played move not in legal whitelist');
        }
      }

      const primary = validateCandidates(
        row.primaryCandidates,
        legalSet
      );

      if (!primary.length) {
        throw new Error('empty primary candidate list');
      }

      const secondary = validateCandidates(
        row.secondaryCandidates ?? [],
        legalSet
      );

      const totalBudgetMs = integer(
        row.totalBudgetMs ?? config.totalBudgetMs,
        'totalBudgetMs',
        0,
        1000000000
      );

      const supplied = row.position ?? {};

      if (!object(supplied)) {
        throw new TypeError('invalid position metadata');
      }

      const position = {
        fen: row.fen,
        legalMoveCount: legalMoves.length,
        sfGapCp:
          supplied.sfGapCp ?? primaryGap(primary),
        engineDisagreementCp:
          supplied.engineDisagreementCp ??
          engineDisagreement(primary, secondary)
      };

      if (
        position.sfGapCp !== null &&
        (
          !finite(position.sfGapCp) ||
          position.sfGapCp < 0
        )
      ) {
        throw new TypeError('invalid SF gap');
      }

      if (
        position.engineDisagreementCp !== null &&
        !finite(position.engineDisagreementCp)
      ) {
        throw new TypeError('invalid engine disagreement');
      }

      if (
        supplied.legalMoveCount != null &&
        supplied.legalMoveCount !== legalMoves.length
      ) {
        throw new Error('legal move count mismatch');
      }

      if (supplied.phase !== undefined) {
        if (
          !['opening', 'middlegame', 'endgame']
            .includes(supplied.phase)
        ) {
          throw new TypeError('invalid game phase');
        }

        position.phase = supplied.phase;
      }

      if (supplied.tablebase !== undefined) {
        if (typeof supplied.tablebase !== 'boolean') {
          throw new TypeError('invalid position TB flag');
        }

        position.tablebase = supplied.tablebase;
      }

      return {
        fen: row.fen,
        position,
        legalMoves,
        primaryCandidates: primary,
        secondaryCandidates: secondary,
        dccSensors: copyJson(row.dccSensors),
        totalBudgetMs
      };
    }

    /*
     * Standalone shadow fallback.
     *
     * Same policy families as P2:
     * A0 = primary only
     * A2 = gap/phase-based allocation
     * A3 = DCC-conditioned allocation
     *
     * This is a conservative replay implementation.
     * The injected production P2 implementation is preferred.
     */

    function classifyFallback(position, sensors) {
      const gapRisk = position.sfGapCp == null
        ? 0.65
        : 1 - clamp01(position.sfGapCp / 180);

      const disagreementRisk = clamp01(
        Math.abs(position.engineDisagreementCp ?? 0) / 180
      );

      const dccRisk =
        0.24 * (1 - sensors.stability) +
        0.22 * sensors.volatility +
        0.18 * sensors.complexity +
        0.20 * sensors.tunnel +
        0.08;

      let risk = clamp01(Math.max(
        0.65 * gapRisk,
        0.82 * disagreementRisk,
        0.25 * gapRisk + 0.85 * dccRisk,
        0.82 * sensors.tunnel
      ));

      let type;

      if (position.tablebase === true) {
        type = 'endgame_tb';
        risk = 0;
      } else if (position.legalMoveCount === 1) {
        type = 'forced';
        risk = 0;
      } else if (sensors.tunnel >= 0.65) {
        type = 'tactical_tunnel';
      } else if (risk >= 0.42) {
        type = 'contested';
      } else {
        type = 'settled';
      }

      return {
        type,
        risk,
        gapRisk,
        dccRisk,
        disagreementRisk
      };
    }

    function fallbackBudget(
      position,
      sensors,
      totalBudgetMs,
      policy
    ) {
      const classification = classifyFallback(
        position,
        sensors
      );

      let share = 0;
      let reserve = 0;

      if (policy === 'A2') {
        if (classification.gapRisk >= 0.55) {
          share = 0.45;
          reserve = 25;
        } else if (
          classification.gapRisk >= 0.20 ||
          (
            position.phase === 'endgame' &&
            classification.gapRisk > 0
          )
        ) {
          share = 0.20;
          reserve = 15;
        }
      }

      if (policy === 'A3') {
        if (
          classification.type === 'tactical_tunnel' ||
          classification.risk >= 0.60
        ) {
          share = 0.65;
          reserve = 40;
        } else if (
          classification.type === 'contested'
        ) {
          share = 0.45;
          reserve = 30;
        } else if (classification.risk >= 0.30) {
          share = 0.20;
          reserve = 15;
        }
      }

      let overheadMs = Math.min(
        reserve,
        Math.floor(totalBudgetMs * 0.10)
      );

      const secondaryMs = Math.floor(
        (totalBudgetMs - overheadMs) * share
      );

      if (secondaryMs === 0) {
        overheadMs = 0;
      }

      return {
        primaryMs:
          totalBudgetMs - overheadMs - secondaryMs,
        secondaryMs,
        overheadMs,
        totalBudgetMs
      };
    }

    function rankedCandidates(candidates) {
      return candidates.map(candidate => ({
        ...candidateScore(candidate),
        move: candidate.move,
        raw: candidate
      })).sort((a, b) =>
        b.score - a.score ||
        lexical(a.move, b.move)
      );
    }

    function fallbackArbitrate(input) {
      const {
        position,
        dccSensors,
        totalBudgetMs,
        policy,
        primary,
        secondary
      } = input;

      if (!POLICIES.includes(policy)) {
        throw new RangeError('unknown shadow policy');
      }

      const allocation = fallbackBudget(
        position,
        dccSensors,
        totalBudgetMs,
        policy
      );

      const classification = classifyFallback(
        position,
        dccSensors
      );

      const pRanked = rankedCandidates(primary);

      const baseline = pRanked[0];

      const activeSecondary =
        allocation.secondaryMs > 0
          ? rankedCandidates(secondary)
          : [];

      const secondaryMap = new Map(
        activeSecondary.map(c => [c.move, c])
      );

      const weight = policy === 'A3'
        ? (
            classification.risk >= 0.60 ||
            classification.type === 'tactical_tunnel'
              ? 0.72
              : classification.risk >= 0.42
                ? 0.55
                : 0.25
          )
        : 0.45;

      const guard = policy === 'A3'
        ? classification.risk >= 0.60
          ? 0.008
          : 0.035
        : 0.015;

      const scores = [];

      for (const p of pRanked) {
        const s = secondaryMap.get(p.move);

        if (
          s &&
          p.hard === 'tb' &&
          s.hard === 'tb' &&
          p.score !== s.score
        ) {
          throw new Error('conflicting verified TB scores');
        }

        const exact =
          p.hard === 'tb' ? p :
          s && s.hard === 'tb' ? s :
          p.hard ? p :
          s && s.hard ? s :
          null;

        let score;
        let hard = null;

        if (exact) {
          score = exact.score;
          hard = exact.hard;
        } else if (s) {
          let bonus = 0;

          if (policy === 'A3') {
            bonus = 0.018 * (
              (p.raw.stability ?? 0.5) +
              (s.raw.stability ?? 0.5) -
              1
            );
          }

          score = clamp(
            (1 - weight) * p.score +
            weight * s.score +
            bonus,
            EPS,
            1 - EPS
          );
        } else {
          score = p.score;
        }

        scores.push({
          move: p.move,
          score,
          hard,
          eligible: true
        });
      }

      const primaryMoves = new Set(
        primary.map(c => c.move)
      );

      for (const s of activeSecondary) {
        if (
          !primaryMoves.has(s.move) &&
          s.hard === 'tb'
        ) {
          scores.push({
            move: s.move,
            score: s.score,
            hard: 'tb',
            eligible: true
          });
        }
      }

      scores.sort((a, b) =>
        b.score - a.score ||
        Number(b.move === baseline.move) -
        Number(a.move === baseline.move) ||
        lexical(a.move, b.move)
      );

      const baselineScore = scores.find(
        row => row.move === baseline.move
      );

      let selected = scores[0];

      let reason = 'primary_retained';

      if (
        selected.move !== baseline.move &&
        !selected.hard &&
        !baselineScore.hard &&
        selected.score - baselineScore.score <= guard
      ) {
        selected = baselineScore;
        reason = 'guard_band';
      } else if (selected.move !== baseline.move) {
        reason = selected.hard || baselineScore.hard
          ? 'mate_tb_protection'
          : 'arbitration_switch';
      } else if (selected.hard) {
        reason = 'mate_tb_protection';
      } else if (!activeSecondary.length) {
        reason = 'primary_only';
      } else if (
        activeSecondary[0].move === baseline.move
      ) {
        reason = 'engine_agreement';
      }

      return {
        selectedMove: selected.move,
        policy,
        budgetAllocation: allocation,
        usedMs: totalBudgetMs,
        reason,
        calibratedScores: scores,
        agreement: activeSecondary.length
          ? activeSecondary[0].move === baseline.move
          : null
      };
    }

    const FALLBACK_ARBITRATION = Object.freeze({
      VERSION,
      classifyPosition: classifyFallback,
      arbitrate: fallbackArbitrate
    });

    function validateArbitrationResult(
      result,
      input,
      policy
    ) {
      if (!object(result)) {
        throw new Error('missing arbitration result');
      }

      if (
        result.policy !== undefined &&
        result.policy !== policy
      ) {
        throw new Error('arbitration policy mismatch');
      }

      const selectedMove = validateMove(
        result.selectedMove
      );

      if (!input.legalMoves.includes(selectedMove)) {
        throw new Error('illegal arbitration selection');
      }

      const budget = result.budgetAllocation;

      if (!object(budget)) {
        throw new Error('missing budget allocation');
      }

      const values = [
        budget.primaryMs,
        budget.secondaryMs,
        budget.overheadMs
      ];

      if (
        !values.every(x =>
          Number.isSafeInteger(x) && x >= 0
        ) ||
        budget.totalBudgetMs !== input.totalBudgetMs ||
        values.reduce((a, b) => a + b, 0) !==
          input.totalBudgetMs
      ) {
        throw new Error('budget conservation failure');
      }

      if (
        !finite(result.usedMs) ||
        result.usedMs < 0 ||
        result.usedMs > input.totalBudgetMs
      ) {
        throw new Error('arbitration usedMs exceeds budget');
      }

      if (
        policy === 'A0' &&
        (
          budget.secondaryMs !== 0 ||
          budget.overheadMs !== 0
        )
      ) {
        throw new Error('A0 budget invariant failure');
      }

      const fromPrimary = input.primaryCandidates.find(
        c => c.move === selectedMove
      );

      const fromSecondary = input.secondaryCandidates.find(
        c => c.move === selectedMove
      );

      if (
        !fromPrimary &&
        !(
          budget.secondaryMs > 0 &&
          fromSecondary &&
          [-1, 0, 1].includes(fromSecondary.tbOutcome)
        )
      ) {
        throw new Error('selection lacks candidate evidence');
      }

      if (policy === 'A0') {
        const primaryBest = rankedCandidates(
          input.primaryCandidates
        )[0];

        if (selectedMove !== primaryBest.move) {
          throw new Error('A0 primary baseline mismatch');
        }
      }

      if (Array.isArray(result.calibratedScores)) {
        for (const candidate of result.calibratedScores) {
          if (
            candidate.eligible === true &&
            !probability(candidate.score)
          ) {
            throw new Error('invalid arbitration score');
          }
        }
      }

      return {
        selectedMove,
        reason: nonemptyString(result.reason, 'reason'),
        usedMs: result.usedMs,
        primaryBudgetMs: budget.primaryMs,
        secondaryBudgetMs: budget.secondaryMs,
        overheadMs: budget.overheadMs
      };
    }

    function checkExactArbitration(
      input,
      selectedMove,
      secondaryBudgetMs
    ) {
      const primary = new Map(
        input.primaryCandidates.map(c => [c.move, c])
      );

      const secondary = new Map(
        (
          secondaryBudgetMs > 0
            ? input.secondaryCandidates
            : []
        ).map(c => [c.move, c])
      );

      const evidence = new Map();

      const moves = new Set([
        ...primary.keys(),
        ...secondary.keys()
      ]);

      for (const move of moves) {
        const p = primary.get(move);
        const s = secondary.get(move);

        const pe = p ? candidateScore(p) : null;
        const se = s ? candidateScore(s) : null;

        if (
          pe &&
          se &&
          pe.hard === 'tb' &&
          se.hard === 'tb' &&
          pe.score !== se.score
        ) {
          throw new Error('conflicting exact arbitration evidence');
        }

        const eligible = Boolean(p) ||
          Boolean(se && se.hard === 'tb');

        if (!eligible) continue;

        const exact =
          pe && pe.hard === 'tb' ? pe :
          se && se.hard === 'tb' ? se :
          pe && pe.hard ? pe :
          se && se.hard ? se :
          null;

        evidence.set(move, exact);
      }

      const selected = evidence.get(selectedMove);

      const winningExact = [...evidence.values()]
        .some(value =>
          value && value.score === 1
        );

      if (
        winningExact &&
        (!selected || selected.score !== 1)
      ) {
        throw new Error('known winning exact move discarded');
      }

      if (selected && selected.score < 1) {
        const betterExact = [...evidence.values()]
          .some(value =>
            value && value.score > selected.score
          );

        if (betterExact) {
          throw new Error('inferior exact outcome selected');
        }
      }
    }

    function evaluateShadowClean(dataset, config) {
      const errors = [];
      const entries = [];

      const policyCounters = Object.fromEntries(
        POLICIES.map(policy => [
          policy,
          {
            count: 0,
            playedMoveMatches: 0,
            playedMoveKnown: 0,
            secondaryTriggers: 0,
            secondaryBudgetSum: 0,
            usedBudgetSum: 0
          }
        ])
      );

      let skipped = 0;
      let attempted = 0;
      let cdbCovered = 0;
      let disagreements = 0;
      let backendName = null;
      let backendVersion = null;
      let observerBackend = null;

      try {
        const injectedArbitration = dependency(config, [
          'ChessArbitration',
          'arbitration'
        ]);

        const arbitration =
          injectedArbitration ?? FALLBACK_ARBITRATION;

        const shadow = dependency(config, [
          'ChessShadowArbitration',
          'shadow'
        ]);

        if (
          typeof arbitration.arbitrate !== 'function' ||
          typeof arbitration.classifyPosition !== 'function'
        ) {
          throw new Error('invalid arbitration API');
        }

        if (
          shadow != null &&
          typeof shadow.normalizeDccSensors !== 'function'
        ) {
          throw new Error('invalid shadow API');
        }

        backendName = injectedArbitration == null
          ? 'standalone_fallback'
          : 'ChessArbitration';

        backendVersion = arbitration.VERSION ?? 'unknown';

        /*
         * Never use or reset the live singleton ring buffer.
         * Only create a private observer when supported.
         */

        const observer =
          shadow &&
          typeof shadow.createObserver === 'function'
            ? shadow.createObserver({
                arbitration,
                maxEntries: 1
              })
            : null;

        observerBackend = observer
          ? 'private_ChessShadowArbitration_observer'
          : 'standalone_shadow_ledger';

        for (const row of dataset.records) {
          if (row.primaryCandidates == null) {
            skipped++;
            continue;
          }

          attempted++;

          try {
            const input = prepareShadowInput(
              row,
              config
            );

            const normalized = validateNormalizedSensors(
              shadow
                ? shadow.normalizeDccSensors(
                    copyJson(input.dccSensors)
                  )
                : normalizeShadowSensors(
                    input.dccSensors
                  )
            );

            const classification =
              arbitration.classifyPosition(
                copyJson(input.position),
                copyJson(normalized)
              );

            if (
              !object(classification) ||
              typeof classification.type !== 'string' ||
              classification.type.length === 0
            ) {
              throw new Error('invalid position classification');
            }

            if (
              classification.risk !== undefined &&
              !probability(classification.risk)
            ) {
              throw new Error('invalid classification risk');
            }

            const results = {};

            for (const policy of POLICIES) {
              const primary = copyJson(
                input.primaryCandidates
              );

              const secondary = copyJson(
                input.secondaryCandidates
              );

              const arbitrationInput = {
                position: copyJson(input.position),
                dccSensors: copyJson(normalized),
                legalMoves: input.legalMoves.slice(),
                primary,
                secondary,
                primaryCandidates: primary,
                secondaryCandidates: secondary,
                totalBudgetMs: input.totalBudgetMs,
                policy
              };

              const before = canonical(arbitrationInput);

              const raw = arbitration.arbitrate(
                arbitrationInput
              );

              if (
                canonical(arbitrationInput) !== before
              ) {
                throw new Error('arbitration input mutation');
              }

              const result = validateArbitrationResult(
                raw,
                input,
                policy
              );

              checkExactArbitration(
                input,
                result.selectedMove,
                result.secondaryBudgetMs
              );

              results[policy] = result;
            }

            if (observer) {
              if (
                typeof observer.observePosition !== 'function'
              ) {
                throw new Error('invalid private observer');
              }

              const observed = observer.observePosition(
                copyJson(input)
              );

              if (!object(observed)) {
                throw new Error('shadow observer rejected replay');
              }

              for (const policy of POLICIES) {
                if (
                  observed[policy + '_move'] !==
                  results[policy].selectedMove
                ) {
                  throw new Error(
                    'shadow/direct policy mismatch: ' + policy
                  );
                }
              }

              if (
                observed.secondaryBudgetMs !==
                results.A3.secondaryBudgetMs
              ) {
                throw new Error('shadow/direct budget mismatch');
              }
            }

            const changed =
              results.A3.selectedMove !==
              results.A0.selectedMove;

            const hasCdbCoverage =
              input.secondaryCandidates.length > 0;

            const entry = {
              gameId: row.gameId,
              ply: row.ply,
              fen: row.fen,
              positionClass: classification.type,
              A0_move: results.A0.selectedMove,
              A2_move: results.A2.selectedMove,
              A3_move: results.A3.selectedMove,
              disagreementA3vsA0: changed,
              secondaryTriggeredA3:
                results.A3.secondaryBudgetMs > 0,
              secondaryBudgetMs:
                results.A3.secondaryBudgetMs,
              hasCdbCoverage,
              reasonA3: results.A3.reason,
              playedMove: row.playedMove ?? null,
              policies: results
            };

            // Commit observation only after all policies
            // and observer consistency checks succeed.

            entries.push(entry);

            disagreements += Number(changed);
            cdbCovered += Number(hasCdbCoverage);

            for (const policy of POLICIES) {
              const counter = policyCounters[policy];
              const result = results[policy];

              counter.count++;

              counter.secondaryTriggers += Number(
                result.secondaryBudgetMs > 0
              );

              counter.secondaryBudgetSum +=
                result.secondaryBudgetMs;

              counter.usedBudgetSum += result.usedMs;

              if (row.playedMove != null) {
                counter.playedMoveKnown++;

                counter.playedMoveMatches += Number(
                  result.selectedMove === row.playedMove
                );
              }
            }
          } catch (error) {
            errors.push({
              code: 'SHADOW_INVARIANT_FAILURE',
              gameId: row.gameId,
              ply: row.ply,
              message: String(error.message)
            });
          }
        }
      } catch (error) {
        errors.push({
          code: 'SHADOW_BACKEND_FAILURE',
          message: String(error.message)
        });
      }

      const metrics = Object.fromEntries(
        POLICIES.map(policy => {
          const c = policyCounters[policy];

          return [
            policy,
            {
              ...c,
              playedMoveAgreementRate: ratio(
                c.playedMoveMatches,
                c.playedMoveKnown
              ),
              secondaryTriggerRate: ratio(
                c.secondaryTriggers,
                c.count
              ),
              meanSecondaryBudgetMs: ratio(
                c.secondaryBudgetSum,
                c.count
              ),
              meanUsedBudgetMs: ratio(
                c.usedBudgetSum,
                c.count
              )
            }
          ];
        })
      );

      return {
        version: VERSION,
        backend: backendName,
        backendVersion,
        observerBackend,
        totalPositions: dataset.records.length,
        attempted,
        observed: entries.length,
        skipped,
        failed: attempted - entries.length,
        observedGames: groupByGame(entries).size,
        entries,
        metrics,
        a3VsA0DisagreementRate: ratio(
          disagreements,
          entries.length
        ),
        cdbCoverageRate: ratio(
          cdbCovered,
          entries.length
        ),
        a3TriggerRate: metrics.A3.secondaryTriggerRate,
        replayCoverageRate: ratio(
          entries.length,
          dataset.records.length
        ),
        invariantErrors: errors.length,
        errors,
        valid: errors.length === 0,
        evidenceAvailable: entries.length > 0,
        counterfactualStrengthVerified: false,
        productionGoPassed: false,
        interpretation:
          'retrospective_shadow_replay_not_equal_compute_benchmark'
      };
    }

    function evaluateShadowArbitration(
      records,
      opts = {}
    ) {
      const config = normalizeOptions(opts);
      const dataset = buildDataset(records, opts);

      const report = evaluateShadowClean(
        dataset,
        config
      );

      return {
        ...report,
        valid:
          report.valid &&
          dataset.invariantErrors === 0,
        invariantErrors:
          report.invariantErrors +
          dataset.invariantErrors,
        errors: [
          ...dataset.errors,
          ...report.errors
        ]
      };
    }

    /*
     * ==================================================
     * R4 EMPIRICAL GATE
     * ==================================================
     */

    function runEmpiricalArena(records, opts = {}) {
      const config = normalizeOptions(opts);

      const dataset = buildDataset(records, opts);

      const calibration = evaluateCalibrationClean(
        dataset,
        config,
        opts
      );

      const shadow = evaluateShadowClean(
        dataset,
        config
      );

      const errors = [
        ...dataset.errors,
        ...calibration.errors,
        ...shadow.errors
      ];

      const primary =
        calibration.metrics[PRIMARY_MODEL_ID];

      const gates = {
        minimumGames:
          dataset.realGames >= config.minGames,

        minimumPositions:
          dataset.realPositions >= config.minPositions,

        verifiedRealProvenance:
          dataset.provenance.allVerifiedReal,

        zeroGameLeakage:
          calibration.overlapGames === 0,

        positionConservation:
          calibration.positionConservation === true,

        independentTestGames:
          calibration.testSoftGames >=
          R4_THRESHOLDS.minIndependentTestGames,

        calibrationAvailable:
          calibration.valid === true,

        nonzeroBaselineBrier:
          finite(calibration.metrics.C0.brier) &&
          calibration.metrics.C0.brier > 0,

        positiveDeltaBrier:
          finite(primary.deltaBrier) &&
          primary.deltaBrier >
            R4_THRESHOLDS.minDeltaBrier,

        positiveCi95Low:
          finite(primary.ci95Low) &&
          primary.ci95Low >
            R4_THRESHOLDS.minCi95Low,

        exactProtection:
          calibration.exactProtection.passed === true,

        zeroInvariantErrors:
          errors.length ===
          R4_THRESHOLDS.maxInvariantErrors
      };

      const goPassed = Object.values(gates)
        .every(value => value === true);

      const blockers = Object.entries(gates)
        .filter(([, passed]) => !passed)
        .map(([name]) => name);

      return {
        version: VERSION,
        arena: 'R6_KROG5_EMPIRICAL_WCC2026',
        seed: config.seed,
        splitSeed: config.splitSeed,
        primaryModelId: PRIMARY_MODEL_ID,

        totalGames: dataset.totalGames,
        totalPositions: dataset.totalPositions,
        realGames: dataset.realGames,
        realPositions: dataset.realPositions,

        overlapGames: calibration.overlapGames,
        leakage: calibration.leakage,

        deltaBrier: primary.deltaBrier,
        ci95Low: primary.ci95Low,
        ci95High: primary.ci95High,

        invariantErrors: errors.length,
        errors,

        thresholds: {
          ...R4_THRESHOLDS,
          minGames: config.minGames,
          minPositions: config.minPositions
        },

        dataset,
        calibration,
        shadow,

        gates,
        blockers,

        goPassed,
        productionGoPassed: goPassed,

        shadowProductionGoPassed: false,
        productionActivationAuthorized: false,

        verdict: goPassed
          ? 'GO_EMPIRICAL'
          : 'STOP',

        evidenceScope: {
          calibration:
            'held_out_game_expected_score_calibration',
          uncertainty:
            'conditional_paired_game_cluster_bootstrap',
          shadow:
            'retrospective_replay_diagnostics_only',
          sourceAuthenticity:
            'caller_verified_registry_not_local_crypto_check'
        }
      };
    }

    /*
     * ==================================================
     * WCC 2026 SUMMARY
     * ==================================================
     *
     * No hardcoded match scores.
     * No assumption that arbitrary input is WCC 2026.
     * Every completed game contributes exactly once.
     */

    function isWcc2026(row) {
      if (typeof row.event === 'string') {
        const event = row.event
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '');

        return [
          'wcc2026',
          'fidewcc2026',
          'worldchesschampionship2026',
          'fideworldchesschampionship2026'
        ].includes(event);
      }

      return /^WCC[-_ ]?2026(?:[-_ :]|$)/i
        .test(row.gameId);
    }

    function summarizeWcc2026(records, opts = {}) {
      const dataset = buildDataset(records, opts);

      const registry = verifiedSourceRegistry(
        opts.verifiedSources ?? []
      );

      const rows = dataset.records.filter(isWcc2026);
      const grouped = groupByGame(rows);

      const games = [];
      const errors = dataset.errors.slice();

      const playerScores = new Map();

      let whiteWins = 0;
      let blackWins = 0;
      let draws = 0;
      let verifiedGames = 0;

      function addPlayer(name, score) {
        if (!playerScores.has(name)) {
          playerScores.set(name, {
            player: name,
            games: 0,
            points: 0,
            wins: 0,
            draws: 0,
            losses: 0
          });
        }

        const player = playerScores.get(name);

        player.games++;
        player.points += score;

        if (score === 1) player.wins++;
        else if (score === 0.5) player.draws++;
        else player.losses++;
      }

      for (const gameId of [...grouped.keys()].sort(lexical)) {
        const gameRows = grouped.get(gameId);

        const first = gameRows[0];

        const white = gameRows.find(
          row => typeof row.white === 'string'
        )?.white ?? null;

        const black = gameRows.find(
          row => typeof row.black === 'string'
        )?.black ?? null;

        const score = whiteScore(first.result);

        const realVerified = gameRows.every(
          row => isVerifiedReal(row, registry)
        );

        if (realVerified) verifiedGames++;

        if (score === 1) whiteWins++;
        else if (score === 0) blackWins++;
        else draws++;

        if (white && black && white !== black) {
          addPlayer(white, score);
          addPlayer(black, 1 - score);
        } else if (white || black) {
          errors.push({
            code: 'INVALID_PLAYER_METADATA',
            gameId
          });
        }

        const soft = gameRows.filter(
          row => exactScore(row) === null
        );

        games.push({
          gameId,
          white,
          black,
          result: first.result,
          positions: gameRows.length,
          softPositions: soft.length,
          exactPositions:
            gameRows.length - soft.length,
          verifiedReal: realVerified,
          baselineBrier: brierScore(
            soft.map(row =>
              baselineExpectedScore(row.cp)
            ),
            soft.map(row => row.target)
          )
        });
      }

      const players = [...playerScores.values()]
        .sort((a, b) =>
          b.points - a.points ||
          lexical(a.player, b.player)
        );

      const complete13GameReplay =
        games.length === 13 &&
        games.every(game => game.positions > 0);

      const winner =
        players.length === 2 &&
        players.every(player =>
          player.games === games.length
        ) &&
        players[0].points > players[1].points
          ? players[0].player
          : null;

      return {
        version: VERSION,
        event: 'WCC2026',
        totalGames: games.length,
        totalPositions: rows.length,
        excludedNonWccPositions:
          dataset.records.length - rows.length,
        realGames: verifiedGames,
        realPositions: rows.filter(
          row => isVerifiedReal(row, registry)
        ).length,
        whiteWins,
        blackWins,
        draws,
        whitePoints: whiteWins + draws * 0.5,
        blackPoints: blackWins + draws * 0.5,
        players,
        winner,
        games,
        complete13GameReplay,
        verified13GameReplay:
          complete13GameReplay &&
          verifiedGames === 13 &&
          errors.length === 0,
        provenanceVerified:
          rows.length > 0 &&
          rows.every(row =>
            isVerifiedReal(row, registry)
          ),
        invariantErrors: errors.length,
        errors,

        // A summary is never an empirical calibration gate.
        productionGoPassed: false
      };
    }

    return Object.freeze({
      VERSION,

      DEFAULT_SEED,
      DEFAULT_TEST_RATIO,
      DEFAULT_BOOTSTRAP_ITERATIONS,
      DEFAULT_ECE_BINS,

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
    });
  }
));