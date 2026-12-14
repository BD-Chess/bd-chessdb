// FILE: tests/chess-lab-shadow-orchestrator.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);

const orchestratorPath = fileURLToPath(
  new URL(
    "../public/chess-lab/js/8zc-shadow-session-orchestrator.js",
    import.meta.url
  )
);

const collectorPath = fileURLToPath(
  new URL(
    "../public/chess-lab/js/8zc-shadow-telemetry-collector.js",
    import.meta.url
  )
);

const evaluatorPath = fileURLToPath(
  new URL(
    "../public/chess-lab/js/8zc-shadow-calibration-evaluator.js",
    import.meta.url
  )
);

const O = require(orchestratorPath);

const realCollectorModule = require(collectorPath);
const realEvaluatorModule = require(evaluatorPath);

function makeRecord(gameId = "game-1", ply = 1, extra = {}) {
  return {
    gameId,
    ply,
    cp: 35,
    fen: "8/8/8/8/8/8/4K3/7k w - - 0 1",
    played: "e2e3",
    dcc: {
      score: 0.25,
      drift: 0.1
    },
    ...extra
  };
}

function makeSession(options = {}) {
  return O.createSession({
    autoEvaluate: false,
    ...options
  });
}

function accepted(session, gameId = "game-1", ply = 1, extra = {}) {
  const result = session.observePosition(
    makeRecord(gameId, ply, extra)
  );

  assert.equal(result.accepted, true);
  assert.equal(result.reason, null);

  return result;
}

// -----------------------------------------------------------------------------
// 1. Version, schema and immutable shadow policy
// -----------------------------------------------------------------------------

test("01 - VERSION is correct", () => {
  assert.equal(O.VERSION, "1.0.0-orchestrator-r6");
});

test("02 - SCHEMA is correct", () => {
  assert.equal(
    O.SCHEMA,
    "chessbest-shadow-session-orchestrator/1"
  );
});

test("03 - SHADOW_POLICY is frozen", () => {
  assert.equal(Object.isFrozen(O.SHADOW_POLICY), true);
});

test("04 - shadowOnly is permanently true", () => {
  assert.equal(O.SHADOW_POLICY.shadowOnly, true);
});

test("05 - productionGoPassed is permanently false", () => {
  assert.equal(O.SHADOW_POLICY.productionGoPassed, false);
});

test("06 - all protected channels remain immutable", () => {
  assert.equal(O.SHADOW_POLICY.rawCpMutated, false);
  assert.equal(O.SHADOW_POLICY.dccMutated, false);
  assert.equal(O.SHADOW_POLICY.endEvalMutated, false);
  assert.equal(O.SHADOW_POLICY.currentChannelMutated, false);
  assert.equal(O.SHADOW_POLICY.lc0Held, true);
});

test("07 - default capacities are correct", () => {
  assert.equal(O.DEFAULT_MIN_POSITIONS, 2000);
  assert.equal(O.DEFAULT_MIN_GAMES, 2);
  assert.equal(O.DEFAULT_MAX_POSITIONS, 10000);
  assert.equal(O.DEFAULT_MAX_GAMES, 500);
  assert.equal(O.DEFAULT_EVAL_INTERVAL, 25);
});

// -----------------------------------------------------------------------------
// 2. Shadow-policy override rejection and safeRead
// -----------------------------------------------------------------------------

test("08 - productionGoPassed=true is rejected", () => {
  assert.throws(
    () => O.createSession({ productionGoPassed: true }),
    TypeError
  );
});

test("09 - shadowOnly=false is rejected", () => {
  assert.throws(
    () => O.createSession({ shadowOnly: false }),
    TypeError
  );
});

test("10 - contradictory nested shadowPolicy is rejected", () => {
  assert.throws(
    () => O.createSession({
      shadowPolicy: {
        shadowOnly: true,
        productionGoPassed: true
      }
    }),
    TypeError
  );
});

test("11 - nested shadowOnly=false is rejected", () => {
  assert.throws(
    () => O.createSession({
      shadowPolicy: {
        shadowOnly: false,
        productionGoPassed: false
      }
    }),
    TypeError
  );
});

test("12 - options accessor is rejected without invocation", () => {
  let invoked = false;

  const options = {};

  Object.defineProperty(options, "maxPositions", {
    enumerable: true,
    get() {
      invoked = true;
      return 10;
    }
  });

  assert.throws(() => O.createSession(options), TypeError);
  assert.equal(invoked, false);
});

test("13 - safeRead rejects an own accessor", () => {
  let invoked = false;

  const object = {};

  Object.defineProperty(object, "value", {
    get() {
      invoked = true;
      return 42;
    }
  });

  assert.throws(
    () => O.safeRead(object, "value"),
    /ACCESSOR_PROPERTY_REJECTED/
  );

  assert.equal(invoked, false);
});

test("14 - safeRead rejects an inherited accessor", () => {
  let invoked = false;

  const prototype = {};

  Object.defineProperty(prototype, "value", {
    get() {
      invoked = true;
      return 42;
    }
  });

  const object = Object.create(prototype);

  assert.throws(
    () => O.safeRead(object, "value"),
    /ACCESSOR_PROPERTY_REJECTED/
  );

  assert.equal(invoked, false);
});

test("15 - safeRead supports inherited data properties", () => {
  const prototype = { value: 42 };
  const object = Object.create(prototype);

  assert.equal(O.safeRead(object, "value"), 42);
});

test("16 - safeRead supports cross-realm objects", () => {
  const object = vm.runInNewContext(
    "({ gameId: 'cross-realm', ply: 4 })"
  );

  assert.equal(O.safeRead(object, "gameId"), "cross-realm");
  assert.equal(O.safeRead(object, "ply"), 4);
});

// -----------------------------------------------------------------------------
// 3. Record and injected-module security
// -----------------------------------------------------------------------------

test("17 - record accessor is rejected without invocation", () => {
  let invoked = false;

  const record = {
    gameId: "getter-game",
    ply: 1
  };

  Object.defineProperty(record, "cp", {
    enumerable: true,
    get() {
      invoked = true;
      return 20;
    }
  });

  const session = makeSession();
  const result = session.observePosition(record);

  assert.equal(result.accepted, false);
  assert.equal(result.reason, "ACCESSOR_REJECTED");
  assert.equal(invoked, false);
});

test("18 - nested DCC accessor is rejected", () => {
  let invoked = false;

  const dcc = {};

  Object.defineProperty(dcc, "score", {
    enumerable: true,
    get() {
      invoked = true;
      return 0.5;
    }
  });

  const session = makeSession();

  const result = session.observePosition({
    gameId: "nested-getter",
    ply: 1,
    cp: 10,
    dcc
  });

  assert.equal(result.accepted, false);
  assert.equal(result.reason, "ACCESSOR_REJECTED");
  assert.equal(invoked, false);
});

test("19 - injected module accessors are rejected", () => {
  let invoked = false;

  const evaluator = {};

  Object.defineProperty(evaluator, "evaluateHoldoutAndLogo", {
    enumerable: true,
    get() {
      invoked = true;
      return () => ({});
    }
  });

  assert.throws(
    () => makeSession({ evaluatorModule: evaluator }),
    TypeError
  );

  assert.equal(invoked, false);
});

test("20 - caller record and nested DCC are never mutated", () => {
  const record = makeRecord("immutable", 3);
  const before = JSON.stringify(record);

  const session = makeSession();

  assert.equal(session.observePosition(record).accepted, true);
  assert.equal(JSON.stringify(record), before);

  record.dcc.score = 999;

  const bundle = session.exportBundle();
  const stored = bundle.dataset.records[0];

  assert.equal(stored.dcc.score, 0.25);
  assert.equal(stored.gameId, "immutable");
});

test("21 - injected evaluator module is never mutated", () => {
  const evaluator = Object.freeze({
    marker: "unchanged",
    evaluateHoldoutAndLogo() {
      return {
        verdict: "SHADOW_ONLY"
      };
    }
  });

  const before = Reflect.ownKeys(evaluator);

  const session = makeSession({
    evaluatorModule: evaluator,
    minPositions: 1,
    minGames: 1
  });

  accepted(session);

  session.evaluateNow();

  assert.deepEqual(Reflect.ownKeys(evaluator), before);
  assert.equal(evaluator.marker, "unchanged");
  assert.equal(Object.isFrozen(evaluator), true);
});

// -----------------------------------------------------------------------------
// 4. Position validation, deduplication and exact-position exclusion
// -----------------------------------------------------------------------------

test("22 - a valid soft position is accepted", () => {
  const session = makeSession();

  const result = session.observePosition(
    makeRecord("valid", 1)
  );

  assert.equal(result.accepted, true);
  assert.equal(result.softCount, 1);
  assert.equal(result.gameCount, 1);
});

test("23 - deduplication uses canonical gameId::ply", () => {
  const session = makeSession();

  assert.equal(
    session.observePosition(makeRecord("same", 7)).accepted,
    true
  );

  const duplicate = session.observePosition(
    makeRecord("same", 7)
  );

  assert.equal(duplicate.accepted, false);
  assert.equal(duplicate.reason, "DUPLICATE_GAME_PLY");
  assert.equal(duplicate.softCount, 1);
});

test("24 - numeric and string game IDs canonicalize consistently", () => {
  const session = makeSession();

  assert.equal(
    session.observePosition(makeRecord(12, 4)).accepted,
    true
  );

  const duplicate = session.observePosition(
    makeRecord("12", 4)
  );

  assert.equal(duplicate.accepted, false);
  assert.equal(duplicate.reason, "DUPLICATE_GAME_PLY");
});

test("25 - missing gameId is rejected", () => {
  const session = makeSession();

  const result = session.observePosition({
    ply: 1,
    cp: 10
  });

  assert.equal(result.accepted, false);
  assert.equal(result.reason, "INVALID_GAME_ID");
});

test("26 - invalid ply is rejected", () => {
  const session = makeSession();

  const result = session.observePosition({
    gameId: "invalid-ply",
    ply: -1,
    cp: 10
  });

  assert.equal(result.accepted, false);
  assert.equal(result.reason, "INVALID_PLY");
});

test("27 - non-record input is rejected without throwing", () => {
  const session = makeSession();

  assert.equal(session.observePosition(null).accepted, false);
  assert.equal(session.observePosition(undefined).accepted, false);
  assert.equal(session.observePosition("invalid").accepted, false);
  assert.equal(session.observePosition(123).accepted, false);
  assert.equal(session.observePosition([]).accepted, false);
});

test("28 - cp >= 10000 is excluded from softCount", () => {
  const session = makeSession();

  const result = session.observePosition(
    makeRecord("exact-cp", 1, { cp: 10000 })
  );

  assert.equal(result.accepted, true);
  assert.equal(result.softCount, 0);
  assert.equal(session.getStatusSnapshot().collectorStats.exactCount, 1);
});

test("29 - cp <= -10000 is excluded from softCount", () => {
  const session = makeSession();

  const result = session.observePosition(
    makeRecord("exact-negative", 1, { cp: -10000 })
  );

  assert.equal(result.accepted, true);
  assert.equal(result.softCount, 0);
});

test("30 - mate positions are excluded from softCount", () => {
  const session = makeSession();

  const result = session.observePosition(
    makeRecord("mate", 1, { mate: 3 })
  );

  assert.equal(result.accepted, true);
  assert.equal(result.softCount, 0);
});

test("31 - tablebase positions are excluded from softCount", () => {
  const session = makeSession();

  const result = session.observePosition(
    makeRecord("tablebase", 1, {
      tb: {
        wdl: 1
      }
    })
  );

  assert.equal(result.accepted, true);
  assert.equal(result.softCount, 0);
});

test("32 - explicit isExact positions are excluded from softCount", () => {
  const session = makeSession();

  const result = session.observePosition(
    makeRecord("is-exact", 1, { isExact: true })
  );

  assert.equal(result.accepted, true);
  assert.equal(result.softCount, 0);
});

// -----------------------------------------------------------------------------
// 5. DCC sensor counting
// -----------------------------------------------------------------------------

test("33 - DCC sensors are counted", () => {
  const session = makeSession();

  session.observePosition(
    makeRecord("dcc-present", 1, {
      dcc: {
        sensorA: 0.1,
        sensorB: 0.2,
        sensorC: null
      }
    })
  );

  const stats = session.getStatusSnapshot().collectorStats;

  assert.equal(stats.dccSensorPositions, 1);
  assert.equal(stats.dccSensorCount, 2);
  assert.equal(stats.noDccSensors, 0);
});

test("34 - missing DCC sensors increment noDccSensors", () => {
  const session = makeSession();

  session.observePosition({
    gameId: "no-dcc",
    ply: 1,
    cp: 20
  });

  const stats = session.getStatusSnapshot().collectorStats;

  assert.equal(stats.noDccSensors, 1);
  assert.equal(stats.dccSensorPositions, 0);
});

// -----------------------------------------------------------------------------
// 6. Batch handling and cross-realm arrays
// -----------------------------------------------------------------------------

test("35 - observeBatch accepts valid records", () => {
  const session = makeSession();

  const result = session.observeBatch([
    makeRecord("batch-a", 1),
    makeRecord("batch-a", 2),
    makeRecord("batch-b", 1)
  ]);

  assert.equal(result.total, 3);
  assert.equal(result.accepted, 3);
  assert.equal(result.rejected, 0);
  assert.equal(result.evaluated, false);
});

test("36 - observeBatch rejects non-arrays", () => {
  const session = makeSession();

  assert.throws(
    () => session.observeBatch({ records: [] }),
    TypeError
  );

  assert.throws(
    () => session.observeBatch("not-an-array"),
    TypeError
  );
});

test("37 - sparse arrays are handled without throwing", () => {
  const session = makeSession();

  const batch = new Array(3);

  batch[1] = makeRecord("sparse", 1);
  batch[2] = makeRecord("sparse", 2);

  const result = session.observeBatch(batch);

  assert.equal(result.total, 3);
  assert.equal(result.accepted, 2);
  assert.equal(result.rejected, 1);
});

test("38 - batch accessor indices are rejected without invocation", () => {
  let invoked = false;

  const batch = [];

  Object.defineProperty(batch, "0", {
    enumerable: true,
    configurable: true,
    get() {
      invoked = true;
      return makeRecord("getter-batch", 1);
    }
  });

  batch.length = 1;

  const session = makeSession();
  const result = session.observeBatch(batch);

  assert.equal(result.accepted, 0);
  assert.equal(result.rejected, 1);
  assert.equal(invoked, false);
});

test("39 - invalid individual records do not abort the batch", () => {
  const session = makeSession();

  const result = session.observeBatch([
    makeRecord("valid-a", 1),
    null,
    { gameId: "invalid", ply: -1 },
    makeRecord("valid-b", 1)
  ]);

  assert.equal(result.total, 4);
  assert.equal(result.accepted, 2);
  assert.equal(result.rejected, 2);
});

test("40 - cross-realm batch arrays are accepted", () => {
  const session = makeSession();

  const batch = vm.runInNewContext(`
    [
      { gameId: "realm-a", ply: 1, cp: 20, dcc: { x: 1 } },
      { gameId: "realm-a", ply: 2, cp: 30, dcc: { x: 2 } }
    ]
  `);

  const result = session.observeBatch(batch);

  assert.equal(result.accepted, 2);
  assert.equal(result.rejected, 0);
});

// -----------------------------------------------------------------------------
// 7. FIFO capacity enforcement
// -----------------------------------------------------------------------------

test("41 - maxPositions enforces FIFO position eviction", () => {
  const session = makeSession({
    maxPositions: 2,
    maxGames: 10
  });

  accepted(session, "fifo", 1);
  accepted(session, "fifo", 2);
  accepted(session, "fifo", 3);

  const bundle = session.exportBundle();

  assert.equal(bundle.dataset.records.length, 2);
  assert.deepEqual(
    bundle.dataset.records.map(record => record.ply),
    [2, 3]
  );
});

test("42 - maxGames evicts the oldest complete game", () => {
  const session = makeSession({
    maxPositions: 100,
    maxGames: 2
  });

  accepted(session, "game-a", 1);
  accepted(session, "game-a", 2);
  accepted(session, "game-b", 1);
  accepted(session, "game-c", 1);

  const bundle = session.exportBundle();

  assert.equal(bundle.dataset.records.length, 2);
  assert.deepEqual(
    bundle.dataset.records.map(record => record.gameId),
    ["game-b", "game-c"]
  );

  assert.equal(
    session.getStatusSnapshot().readiness.gameCount,
    2
  );
});

test("43 - duplicate detection works after FIFO eviction", () => {
  const session = makeSession({
    maxPositions: 2
  });

  accepted(session, "fifo", 1);
  accepted(session, "fifo", 2);
  accepted(session, "fifo", 3);

  const result = session.observePosition(
    makeRecord("fifo", 1)
  );

  assert.equal(result.accepted, true);
});

// -----------------------------------------------------------------------------
// 8. Evaluation interval and explicit evaluation
// -----------------------------------------------------------------------------

test("44 - evaluation runs at the configured interval", () => {
  const session = makeSession({
    autoEvaluate: true,
    evalInterval: 2,
    minPositions: 100,
    minGames: 1
  });

  const result = session.observeBatch([
    makeRecord("interval", 1),
    makeRecord("interval", 2)
  ]);

  assert.equal(result.evaluated, true);
  assert.ok(result.snapshot);
  assert.equal(result.snapshot.verdict, "INSUFFICIENT_EMPIRICAL_EVIDENCE");
});

test("45 - autoEvaluate=false suppresses interval evaluation", () => {
  const session = makeSession({
    evalInterval: 2,
    autoEvaluate: false
  });

  const result = session.observeBatch([
    makeRecord("manual", 1),
    makeRecord("manual", 2)
  ]);

  assert.equal(result.evaluated, false);
  assert.equal(result.snapshot, null);
});

test("46 - evaluateNow executes explicitly", () => {
  const session = makeSession({
    minPositions: 10,
    minGames: 1
  });

  accepted(session, "explicit", 1);

  const evaluation = session.evaluateNow();

  assert.equal(
    evaluation.verdict,
    "INSUFFICIENT_EMPIRICAL_EVIDENCE"
  );

  assert.equal(evaluation.productionGoPassed, false);
  assert.equal(evaluation.shadowOnly, true);
});

test("47 - evaluation snapshots are deeply frozen", () => {
  const session = makeSession();

  accepted(session);

  const evaluation = session.evaluateNow();

  assert.equal(Object.isFrozen(evaluation), true);
  assert.equal(Object.isFrozen(evaluation.readiness), true);
  assert.equal(Object.isFrozen(evaluation.shadowPolicy), true);
});

test("48 - malicious evaluator cannot enable production", () => {
  const evaluator = Object.freeze({
    evaluateHoldoutAndLogo() {
      return {
        verdict: "GO",
        productionGoPassed: true,
        shadowOnly: false,
        nested: {
          productionGoPassed: true,
          shadowOnly: false
        }
      };
    }
  });

  const session = makeSession({
    evaluatorModule: evaluator,
    minPositions: 1,
    minGames: 1
  });

  accepted(session);

  const evaluation = session.evaluateNow();

  assert.equal(evaluation.productionGoPassed, false);
  assert.equal(evaluation.shadowOnly, true);
  assert.equal(evaluation.nested.productionGoPassed, false);
  assert.equal(evaluation.nested.shadowOnly, true);
  assert.equal(evaluation.shadowPolicy.productionGoPassed, false);
  assert.equal(evaluation.shadowPolicy.shadowOnly, true);
});

test("49 - evaluator failure falls back without aborting session", () => {
  const evaluator = Object.freeze({
    evaluateHoldoutAndLogo() {
      throw new Error("TEST_EVALUATOR_FAILURE");
    }
  });

  const session = makeSession({
    evaluatorModule: evaluator
  });

  accepted(session);

  const evaluation = session.evaluateNow();
  const status = session.getStatusSnapshot();

  assert.equal(evaluation.productionGoPassed, false);
  assert.equal(evaluation.shadowOnly, true);
  assert.equal(evaluation.verdict, "INSUFFICIENT_EMPIRICAL_EVIDENCE");

  assert.equal(status.moduleHealth.evaluator.healthy, false);
  assert.match(
    status.moduleHealth.evaluator.error,
    /TEST_EVALUATOR_FAILURE/
  );
});

// -----------------------------------------------------------------------------
// 9. Optional fusion and gate isolation
// -----------------------------------------------------------------------------

test("50 - failing fusion module is isolated", () => {
  const fusion = Object.freeze({
    fuse() {
      throw new Error("FUSION_FAILURE");
    }
  });

  const session = makeSession({
    fusionModule: fusion
  });

  accepted(session);

  assert.doesNotThrow(() => session.evaluateNow());

  const status = session.getStatusSnapshot();

  assert.equal(status.moduleHealth.fusion.available, true);
  assert.equal(status.moduleHealth.fusion.invoked, true);
  assert.equal(status.moduleHealth.fusion.healthy, false);
  assert.match(status.moduleHealth.fusion.error, /FUSION_FAILURE/);
});

test("51 - failing gate module is isolated", () => {
  const gate = Object.freeze({
    evaluate() {
      throw new Error("GATE_FAILURE");
    }
  });

  const session = makeSession({
    gateModule: gate
  });

  accepted(session);

  assert.doesNotThrow(() => session.evaluateNow());

  const status = session.getStatusSnapshot();

  assert.equal(status.moduleHealth.gate.available, true);
  assert.equal(status.moduleHealth.gate.invoked, true);
  assert.equal(status.moduleHealth.gate.healthy, false);
  assert.match(status.moduleHealth.gate.error, /GATE_FAILURE/);
});

test("52 - successful optional fusion output is retained", () => {
  const fusion = Object.freeze({
    fuse(evaluation) {
      return {
        fusionVerdict: evaluation.verdict,
        productionGoPassed: true
      };
    }
  });

  const session = makeSession({
    fusionModule: fusion
  });

  accepted(session);

  const evaluation = session.evaluateNow();

  assert.ok(evaluation.fusion);
  assert.equal(evaluation.fusion.productionGoPassed, false);
  assert.equal(session.getStatusSnapshot().moduleHealth.fusion.healthy, true);
});

test("53 - optional modules cannot change session shadow policy", () => {
  const gate = Object.freeze({
    evaluate() {
      return {
        productionGoPassed: true,
        shadowOnly: false
      };
    }
  });

  const session = makeSession({
    gateModule: gate
  });

  accepted(session);

  const evaluation = session.evaluateNow();

  assert.equal(evaluation.productionGoPassed, false);
  assert.equal(evaluation.shadowOnly, true);
  assert.equal(evaluation.gate.productionGoPassed, false);
  assert.equal(evaluation.gate.shadowOnly, true);
});

// -----------------------------------------------------------------------------
// 10. Readiness, status snapshots and bundle integrity
// -----------------------------------------------------------------------------

test("54 - readiness percentage is calculated correctly", () => {
  const session = makeSession({
    minPositions: 4,
    minGames: 2
  });

  accepted(session, "readiness-a", 1);
  accepted(session, "readiness-a", 2);

  const status = session.getStatusSnapshot();

  assert.equal(status.readiness.softCount, 2);
  assert.equal(status.readiness.gameCount, 1);
  assert.equal(status.readiness.progressPct, 50);
  assert.equal(status.readiness.empiricalReady, false);
});

test("55 - empiricalReady requires both thresholds", () => {
  const session = makeSession({
    minPositions: 2,
    minGames: 2
  });

  accepted(session, "threshold-a", 1);
  accepted(session, "threshold-a", 2);

  assert.equal(
    session.getStatusSnapshot().readiness.empiricalReady,
    false
  );

  accepted(session, "threshold-b", 1);

  assert.equal(
    session.getStatusSnapshot().readiness.empiricalReady,
    true
  );
});

test("56 - status snapshot contains the required schema", () => {
  const session = makeSession();

  const status = session.getStatusSnapshot();

  assert.equal(status.schema, O.SCHEMA);
  assert.equal(status.version, O.VERSION);

  assert.ok(status.shadowPolicy);
  assert.ok(status.readiness);
  assert.ok(status.collectorStats);
  assert.ok(status.moduleHealth);
  assert.equal(status.latestEvaluationSummary, null);
  assert.equal(typeof status.snapshotSha256, "string");
  assert.equal(status.snapshotSha256.length, 64);
});

test("57 - status snapshot hash is deterministic", () => {
  const first = makeSession({
    seed: 42,
    minPositions: 1,
    minGames: 1
  });

  const second = makeSession({
    seed: 42,
    minPositions: 1,
    minGames: 1
  });

  accepted(first, "hash-game", 1);
  accepted(second, "hash-game", 1);

  assert.equal(
    first.getStatusSnapshot().snapshotSha256,
    second.getStatusSnapshot().snapshotSha256
  );
});

test("58 - exportBundle contains the required fields", () => {
  const session = makeSession();

  accepted(session);

  const bundle = session.exportBundle();

  assert.equal(bundle.schema, O.SCHEMA);
  assert.equal(bundle.version, O.VERSION);
  assert.ok(bundle.shadowPolicy);
  assert.ok(bundle.dataset);
  assert.equal(bundle.evaluation, null);
  assert.ok(bundle.statusSnapshot);
  assert.equal(typeof bundle.bundleSha256, "string");
  assert.equal(bundle.bundleSha256.length, 64);
});

test("59 - bundle SHA-256 is deterministic", () => {
  const first = makeSession({
    seed: 77
  });

  const second = makeSession({
    seed: 77
  });

  accepted(first, "bundle-game", 1);
  accepted(first, "bundle-game", 2);

  accepted(second, "bundle-game", 1);
  accepted(second, "bundle-game", 2);

  assert.equal(
    first.exportBundle().bundleSha256,
    second.exportBundle().bundleSha256
  );
});

test("60 - bundle and dataset are deeply frozen", () => {
  const session = makeSession();

  accepted(session);

  const bundle = session.exportBundle();

  assert.equal(Object.isFrozen(bundle), true);
  assert.equal(Object.isFrozen(bundle.dataset), true);
  assert.equal(Object.isFrozen(bundle.dataset.records), true);
  assert.equal(Object.isFrozen(bundle.statusSnapshot), true);
});

test("61 - latestEvaluationSummary reports shadow-only status", () => {
  const session = makeSession();

  accepted(session);
  session.evaluateNow();

  const summary =
    session.getStatusSnapshot().latestEvaluationSummary;

  assert.equal(summary.productionGoPassed, false);
  assert.equal(
    summary.verdict,
    "INSUFFICIENT_EMPIRICAL_EVIDENCE"
  );
});

// -----------------------------------------------------------------------------
// 11. Reset and configuration validation
// -----------------------------------------------------------------------------

test("62 - reset clears positions and games", () => {
  const session = makeSession();

  accepted(session, "reset-a", 1);
  accepted(session, "reset-b", 1);

  session.evaluateNow();

  const status = session.reset();

  assert.equal(status.collectorStats.totalPositions, 0);
  assert.equal(status.collectorStats.softCount, 0);
  assert.equal(status.collectorStats.exactCount, 0);
  assert.equal(status.collectorStats.gameCount, 0);
  assert.equal(status.collectorStats.noDccSensors, 0);
  assert.equal(status.collectorStats.dccSensorCount, 0);
  assert.equal(status.collectorStats.evaluationCount, 0);
  assert.equal(status.latestEvaluationSummary, null);
});

test("63 - reset permits a previously observed position again", () => {
  const session = makeSession();

  assert.equal(
    session.observePosition(makeRecord("reset-dedup", 1)).accepted,
    true
  );

  session.reset();

  assert.equal(
    session.observePosition(makeRecord("reset-dedup", 1)).accepted,
    true
  );
});

test("64 - reset clears cached evaluation", () => {
  const session = makeSession();

  accepted(session);
  session.evaluateNow();

  assert.ok(session.exportBundle().evaluation);

  session.reset();

  assert.equal(session.exportBundle().evaluation, null);
});

test("65 - invalid capacities are rejected", () => {
  assert.throws(
    () => makeSession({ maxPositions: 0 }),
    TypeError
  );

  assert.throws(
    () => makeSession({ maxGames: -1 }),
    TypeError
  );

  assert.throws(
    () => makeSession({ minPositions: 1.5 }),
    TypeError
  );

  assert.throws(
    () => makeSession({ evalInterval: 0 }),
    TypeError
  );
});

test("66 - invalid seed is rejected", () => {
  assert.throws(
    () => makeSession({ seed: {} }),
    TypeError
  );
});

test("67 - invalid autoEvaluate type is rejected", () => {
  assert.throws(
    () => makeSession({ autoEvaluate: 1 }),
    TypeError
  );
});

// -----------------------------------------------------------------------------
// 12. SHA-256 and canonical JSON
// -----------------------------------------------------------------------------

test("68 - pure JavaScript SHA-256 passes the empty-string vector", () => {
  assert.equal(
    O.sha256Hex(""),
    "e3b0c44298fc1c149afbf4c8996fb924" +
    "27ae41e4649b934ca495991b7852b855"
  );
});

test("69 - pure JavaScript SHA-256 passes the abc vector", () => {
  assert.equal(
    O.sha256Hex("abc"),
    "ba7816bf8f01cfea414140de5dae2223" +
    "b00361a396177a9cb410ff61f20015ad"
  );
});

test("70 - SHA-256 handles UTF-8", () => {
  assert.equal(
    O.sha256Hex("ž"),
    "4b6877a9d48058e5c23046bd3cd92f4c7604f0c1f8509d42b9112e057023b872",
    "UTF-8 hash is deterministic"
  );
});

test("71 - canonical JSON sorts object keys", () => {
  assert.equal(
    O.canonicalStringify({
      z: 1,
      a: 2,
      m: 3
    }),
    '{"a":2,"m":3,"z":1}'
  );
});

test("72 - canonical JSON does not invoke accessors", () => {
  let invoked = false;

  const value = {};

  Object.defineProperty(value, "x", {
    enumerable: true,
    get() {
      invoked = true;
      return 1;
    }
  });

  assert.throws(
    () => O.canonicalStringify(value),
    TypeError
  );

  assert.equal(invoked, false);
});

// -----------------------------------------------------------------------------
// 13. Real collector + real evaluator integration
// -----------------------------------------------------------------------------

test("73 - real installed collector and evaluator run end-to-end", () => {
  assert.equal(
    typeof realCollectorModule.createCollector,
    "function"
  );

  assert.equal(
    typeof realEvaluatorModule.evaluateHoldoutAndLogo,
    "function"
  );

  const session = O.createSession({
    collectorModule: realCollectorModule,
    evaluatorModule: realEvaluatorModule,
    minPositions: 2000,
    minGames: 2,
    evalInterval: 10000,
    autoEvaluate: false,
    seed: 20261214
  });

  const records = [];

  for (let i = 0; i < 12; i++) {
    records.push({
      gameId: "integration-game-" + (i < 6 ? "A" : "B"),
      ply: i + 1,
      cp: 20 + i,
      fen: "8/8/8/8/8/8/4K3/7k w - - 0 1",
      played: "e2e3",
      dcc: {
        score: 0.1 + i / 100,
        drift: 0.02
      },
      cdb: {
        status: "ok",
        wdl: {
          win: 0.3,
          draw: 0.4,
          loss: 0.3
        }
      }
    });
  }

  const batch = session.observeBatch(records);

  assert.equal(batch.accepted, 12);
  assert.equal(batch.rejected, 0);

  const evaluation = session.evaluateNow();

  assert.ok(evaluation);
  assert.equal(evaluation.shadowOnly, true);
  assert.equal(evaluation.productionGoPassed, false);

  assert.equal(
    evaluation.verdict,
    "INSUFFICIENT_EMPIRICAL_EVIDENCE"
  );

  const status = session.getStatusSnapshot();

  assert.equal(status.readiness.softCount, 12);
  assert.equal(status.readiness.empiricalReady, false);
  assert.equal(status.moduleHealth.collector.available, true);
  assert.equal(status.moduleHealth.evaluator.available, true);
  assert.equal(status.moduleHealth.evaluator.invoked, true);

  const bundle = session.exportBundle();

  assert.ok(bundle.dataset);
  assert.ok(bundle.evaluation);
  assert.equal(bundle.shadowPolicy.productionGoPassed, false);
  assert.equal(bundle.evaluation.productionGoPassed, false);
  assert.equal(bundle.evaluation.shadowOnly, true);
});

test("74 - real-module integration never permits production GO", () => {
  const session = O.createSession({
    collectorModule: realCollectorModule,
    evaluatorModule: realEvaluatorModule,
    minPositions: 2000,
    minGames: 2,
    autoEvaluate: false
  });

  accepted(session, "real-module-policy", 1);

  const evaluation = session.evaluateNow();
  const bundle = session.exportBundle();

  assert.equal(evaluation.productionGoPassed, false);
  assert.equal(evaluation.shadowOnly, true);

  assert.equal(
    bundle.statusSnapshot.latestEvaluationSummary.productionGoPassed,
    false
  );

  assert.equal(
    bundle.shadowPolicy.productionGoPassed,
    false
  );
});

// -----------------------------------------------------------------------------
// 14. Browser UMD loading
// -----------------------------------------------------------------------------

test("75 - browser UMD loads without require or module", () => {
  const source = readFileSync(orchestratorPath, "utf8");

  const sandbox = {};

  assert.equal("require" in sandbox, false);
  assert.equal("module" in sandbox, false);

  vm.runInNewContext(source, sandbox, {
    filename: "8zc-shadow-session-orchestrator.js"
  });

  const browserAPI =
    sandbox.ChessShadowSessionOrchestrator;

  assert.ok(browserAPI);
  assert.equal(
    browserAPI.VERSION,
    "1.0.0-orchestrator-r6"
  );

  assert.equal(
    browserAPI.SCHEMA,
    "chessbest-shadow-session-orchestrator/1"
  );

  assert.equal(
    typeof browserAPI.createSession,
    "function"
  );

  const session = browserAPI.createSession({
    autoEvaluate: false
  });

  const result = session.observePosition({
    gameId: "browser-umd",
    ply: 1,
    cp: 25,
    dcc: {
      sensor: 0.5
    }
  });

  assert.equal(result.accepted, true);
  assert.equal(result.softCount, 1);
});

// -----------------------------------------------------------------------------
// 15. Browser global module discovery
// -----------------------------------------------------------------------------

test("76 - browser UMD safely discovers global modules", () => {
  const source = readFileSync(orchestratorPath, "utf8");

  const collector = Object.freeze({
    createCollector() {
      const records = [];

      return {
        addPosition(record) {
          records.push(record);
        },
        exportDataset() {
          return {
            schema: "test-dataset",
            records
          };
        },
        reset() {
          records.length = 0;
        }
      };
    }
  });

  const evaluator = Object.freeze({
    evaluateHoldoutAndLogo() {
      return {
        verdict: "INSUFFICIENT_EMPIRICAL_EVIDENCE"
      };
    }
  });

  const sandbox = {
    ChessShadowTelemetryCollector: collector,
    ChessShadowCalibrationEvaluator: evaluator
  };

  vm.runInNewContext(source, sandbox);

  const session =
    sandbox.ChessShadowSessionOrchestrator.createSession({
      autoEvaluate: false
    });

  accepted(session, "browser-global", 1);

  const evaluation = session.evaluateNow();

  assert.equal(evaluation.shadowOnly, true);
  assert.equal(evaluation.productionGoPassed, false);

  const status = session.getStatusSnapshot();

  assert.equal(status.moduleHealth.collector.available, true);
  assert.equal(status.moduleHealth.evaluator.available, true);
});
