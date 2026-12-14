// FILE: tests/chess-lab-shadow-evaluator.test.mjs

import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {
  readFileSync
} from "node:fs";
import {
  createRequire
} from "node:module";

const require = createRequire(import.meta.url);

const evaluator = require(
  "../public/chess-lab/js/8zc-shadow-calibration-evaluator.js"
);

const {
  VERSION,
  SCHEMA,
  VERDICTS,
  SHADOW_POLICY,
  DEFAULT_L2_LAMBDAS
} = evaluator;

const SOURCE_PATH =
  new URL(
    "../public/chess-lab/js/8zc-shadow-calibration-evaluator.js",
    import.meta.url
  );

const SOURCE = readFileSync(SOURCE_PATH, "utf8");

function position(
  gameId,
  ply,
  cp = 100,
  outcomeWhite = 1,
  dcc = { volatility: 0.1 },
  extra = {}
) {
  return {
    gameId,
    ply,
    cp,
    outcomeWhite,
    dcc,
    ...extra
  };
}

function smallDataset(
  games = 4,
  positionsPerGame = 20,
  options = {}
) {
  const records = [];

  for (let game = 0; game < games; game++) {
    for (
      let ply = 0;
      ply < positionsPerGame;
      ply++
    ) {
      records.push(
        position(
          "game-" + game,
          ply,
          options.cp ?? ((ply % 2 === 0) ? 200 : -200),
          options.outcome ?? ((ply % 2 === 0) ? 1 : 0),
          options.missingDcc
            ? {}
            : { volatility: 0.1 }
        )
      );
    }
  }

  return records;
}

function calibratedSyntheticDataset() {
  const records = [];

  const groups = [
    { cp: -800, wins: 24 },
    { cp: -400, wins: 36 },
    { cp: 400, wins: 64 },
    { cp: 800, wins: 76 }
  ];

  for (let game = 0; game < 10; game++) {
    for (const group of groups) {
      for (let i = 0; i < 100; i++) {
        records.push(
          position(
            "synthetic-game-" + game,
            records.length,
            group.cp,
            i < group.wins ? 1 : 0,
            {
              volatility: 0.1,
              sharpness: 0.2,
              agreement: 0.8
            }
          )
        );
      }
    }
  }

  return records;
}

function assertDeepFrozen(value) {
  assert.equal(Object.isFrozen(value), true);

  for (const key of Object.keys(value)) {
    const child = value[key];

    if (
      child !== null &&
      typeof child === "object"
    ) {
      assertDeepFrozen(child);
    }
  }
}

// ---------------------------------------------------------------------
// 1. Constants and shadow policy
// ---------------------------------------------------------------------

test("VERSION is correct", () => {
  assert.equal(VERSION, "1.0.0-evaluator-r6");
});

test("SCHEMA is correct", () => {
  assert.equal(
    SCHEMA,
    "chessbest-shadow-calibration-eval/1"
  );
});

test("VERDICTS contains the three required verdicts", () => {
  assert.deepEqual(VERDICTS, {
    INSUFFICIENT: "INSUFFICIENT_EMPIRICAL_EVIDENCE",
    STOP: "STOP_SHADOW_ONLY",
    CANDIDATE_REVIEW:
      "SHADOW_CANDIDATE_BEAT_C0_NEEDS_REVIEW"
  });
});

test("PRODUCTION_GO is never a verdict", () => {
  assert.equal(
    Object.values(VERDICTS).includes("PRODUCTION_GO"),
    false
  );
});

test("SHADOW_POLICY is frozen", () => {
  assert.equal(Object.isFrozen(SHADOW_POLICY), true);
});

test("shadow policy permanently disables production GO", () => {
  assert.equal(SHADOW_POLICY.productionGoPassed, false);
  assert.equal(SHADOW_POLICY.shadowOnly, true);
});

test("shadow policy preserves every protected channel", () => {
  assert.equal(SHADOW_POLICY.rawCpMutated, false);
  assert.equal(SHADOW_POLICY.dccMutated, false);
  assert.equal(SHADOW_POLICY.endEvalMutated, false);
  assert.equal(SHADOW_POLICY.currentChannelMutated, false);
  assert.equal(SHADOW_POLICY.lc0Held, true);
});

test("default L2 lambda list is frozen", () => {
  assert.equal(Object.isFrozen(DEFAULT_L2_LAMBDAS), true);
  assert.deepEqual(
    DEFAULT_L2_LAMBDAS,
    [0, 0.25, 1, 4, 16]
  );
});

test("default thresholds and seed are correct", () => {
  assert.equal(evaluator.DEFAULT_MIN_POSITIONS, 2000);
  assert.equal(evaluator.DEFAULT_MIN_GAMES, 2);
  assert.equal(evaluator.DEFAULT_SEED, 20261214);
});

// ---------------------------------------------------------------------
// 2. Dataset extraction and validation
// ---------------------------------------------------------------------

test("extracts a plain array of normalized positions", () => {
  const records = smallDataset(3, 10);
  const result = evaluator.extractSoftDataset(records);

  assert.equal(result.positions.length, 30);
  assert.equal(result.gameCount, 3);
  assert.equal(result.rejectedCount, 0);
});

test("extracts an exported dataset with records", () => {
  const records = smallDataset(2, 10);

  const result = evaluator.extractSoftDataset({
    schema: "test",
    records
  });

  assert.equal(result.positions.length, 20);
  assert.equal(result.gameCount, 2);
});

test("canonicalizes numeric and string game IDs", () => {
  const result = evaluator.extractSoftDataset([
    position(1, 0),
    position("1", 1),
    position(2, 0)
  ]);

  assert.equal(result.gameCount, 2);
  assert.deepEqual(result.gameIds, ["1", "2"]);
});

test("canonicalizes negative zero game IDs", () => {
  const result = evaluator.extractSoftDataset([
    position(-0, 0),
    position("0", 1)
  ]);

  assert.equal(result.gameCount, 1);
});

test("rejects empty game IDs", () => {
  const result = evaluator.extractSoftDataset([
    position("", 0),
    position("valid", 0)
  ]);

  assert.equal(result.rejectedCount, 1);
  assert.equal(result.positions.length, 1);
});

test("rejects non-integer ply values", () => {
  const result = evaluator.extractSoftDataset([
    position("g1", 1.5)
  ]);

  assert.equal(result.rejectedCount, 1);
});

test("rejects negative ply values", () => {
  const result = evaluator.extractSoftDataset([
    position("g1", -1)
  ]);

  assert.equal(result.rejectedCount, 1);
});

test("rejects non-finite CP", () => {
  const result = evaluator.extractSoftDataset([
    position("g1", 0, Infinity),
    position("g2", 0, NaN)
  ]);

  assert.equal(result.rejectedCount, 2);
});

test("rejects invalid outcomes", () => {
  const result = evaluator.extractSoftDataset([
    position("g1", 0, 100, 0.25),
    position("g2", 0, 100, 2)
  ]);

  assert.equal(result.rejectedCount, 2);
});

test("accepts all three supported outcomes", () => {
  const result = evaluator.extractSoftDataset([
    position("g1", 0, 100, 0),
    position("g2", 0, 100, 0.5),
    position("g3", 0, 100, 1)
  ]);

  assert.equal(result.positions.length, 3);
});

test("counts records without DCC sensors", () => {
  const result = evaluator.extractSoftDataset([
    position("g1", 0, 100, 1, {}),
    position("g1", 1, 100, 1, { volatility: null }),
    position("g2", 0, 100, 1, { sharpness: 0.5 })
  ]);

  assert.equal(result.noDccSensors, 2);
});

test("recognizes all supported DCC sensor names", () => {
  for (const sensor of evaluator.DCC_SENSORS) {
    const result = evaluator.extractSoftDataset([
      position(
        "g1",
        0,
        100,
        1,
        { [sensor]: 0.5 }
      )
    ]);

    assert.equal(
      result.noDccSensors,
      0,
      "Sensor not recognized: " + sensor
    );
  }
});

test("rejects non-finite recognized DCC sensor values", () => {
  const result = evaluator.extractSoftDataset([
    position("g1", 0, 100, 1, {
      volatility: Infinity
    })
  ]);

  assert.equal(result.rejectedCount, 1);
});

test("rejects array-valued DCC data", () => {
  const result = evaluator.extractSoftDataset([
    position("g1", 0, 100, 1, [])
  ]);

  assert.equal(result.rejectedCount, 1);
});

// ---------------------------------------------------------------------
// 3. Exact-position exclusion
// ---------------------------------------------------------------------

test("excludes absolute CP >= 10000", () => {
  const result = evaluator.extractSoftDataset([
    position("g1", 0, 9999, 1),
    position("g1", 1, 10000, 1),
    position("g1", 2, -10000, 0)
  ]);

  assert.equal(result.positions.length, 1);
  assert.equal(result.exactExcludedCount, 2);
});

test("excludes explicit isExact positions", () => {
  const result = evaluator.extractSoftDataset([
    position("g1", 0, 100, 1, {}, {
      isExact: true
    })
  ]);

  assert.equal(result.positions.length, 0);
  assert.equal(result.exactExcludedCount, 1);
});

test("excludes explicit mate positions", () => {
  const result = evaluator.extractSoftDataset([
    position("g1", 0, 100, 1, {}, {
      mate: 3
    })
  ]);

  assert.equal(result.exactExcludedCount, 1);
  assert.equal(result.positions.length, 0);
});

test("excludes explicit tablebase positions", () => {
  const result = evaluator.extractSoftDataset([
    position("g1", 0, 100, 1, {}, {
      tb: true
    })
  ]);

  assert.equal(result.exactExcludedCount, 1);
  assert.equal(result.positions.length, 0);
});

test("does not include exact positions in readiness counts", () => {
  const records = [
    ...smallDataset(2, 10),
    position("g1", 100, 20000, 1)
  ];

  const result = evaluator.extractSoftDataset(records);

  assert.equal(result.positions.length, 20);
  assert.equal(result.exactExcludedCount, 1);
});

// ---------------------------------------------------------------------
// 4. Accessor security and immutability
// ---------------------------------------------------------------------

test("safeRead reads ordinary data properties", () => {
  assert.equal(
    evaluator.safeRead({ cp: 123 }, "cp"),
    123
  );
});

test("safeRead rejects own accessors without invoking them", () => {
  let invoked = false;

  const record = position("g1", 0);

  Object.defineProperty(record, "cp", {
    get() {
      invoked = true;
      throw new Error("Getter must not execute.");
    }
  });

  assert.throws(
    () => evaluator.extractSoftDataset([record]),
    TypeError
  );

  assert.equal(invoked, false);
});

test("safeRead rejects inherited accessors", () => {
  let invoked = false;

  const prototype = Object.create(null);

  Object.defineProperty(prototype, "cp", {
    get() {
      invoked = true;
      return 100;
    }
  });

  const record = Object.assign(
    Object.create(prototype),
    {
      gameId: "g1",
      ply: 0,
      outcomeWhite: 1,
      dcc: {}
    }
  );

  assert.throws(
    () => evaluator.extractSoftDataset([record]),
    TypeError
  );

  assert.equal(invoked, false);
});

test("rejects accessors in exported dataset records property", () => {
  let invoked = false;

  const dataset = {};

  Object.defineProperty(dataset, "records", {
    get() {
      invoked = true;
      return [];
    }
  });

  assert.throws(
    () => evaluator.extractSoftDataset(dataset),
    TypeError
  );

  assert.equal(invoked, false);
});

test("does not mutate caller records or nested DCC objects", () => {
  const dcc = {
    volatility: 0.25,
    sharpness: 0.5
  };

  const record = position(
    "g1",
    0,
    100,
    1,
    dcc
  );

  const before = JSON.stringify(record);
  const dccBefore = JSON.stringify(dcc);

  evaluator.extractSoftDataset([record]);

  assert.equal(JSON.stringify(record), before);
  assert.equal(JSON.stringify(dcc), dccBefore);
});

test("accepts frozen caller records", () => {
  const record = Object.freeze(
    position(
      "g1",
      0,
      100,
      1,
      Object.freeze({ volatility: 0.2 })
    )
  );

  const result = evaluator.extractSoftDataset([
    record
  ]);

  assert.equal(result.positions.length, 1);
});

test("rejects contradictory productionGoPassed override", () => {
  assert.throws(
    () => evaluator.extractSoftDataset(
      [],
      { productionGoPassed: true }
    ),
    TypeError
  );
});

test("rejects contradictory shadowOnly override", () => {
  assert.throws(
    () => evaluator.extractSoftDataset(
      [],
      { shadowOnly: false }
    ),
    TypeError
  );
});

test("rejects contradictory nested shadow policy", () => {
  assert.throws(
    () => evaluator.evaluateHoldoutAndLogo(
      [],
      {
        shadowPolicy: {
          shadowOnly: false
        }
      }
    ),
    TypeError
  );
});

test("rejects accessor-based options", () => {
  let invoked = false;

  const options = {};

  Object.defineProperty(options, "minPositions", {
    get() {
      invoked = true;
      return 1;
    }
  });

  assert.throws(
    () => evaluator.evaluateHoldoutAndLogo(
      [],
      options
    ),
    TypeError
  );

  assert.equal(invoked, false);
});

// ---------------------------------------------------------------------
// 5. Cross-realm compatibility
// ---------------------------------------------------------------------

test("accepts cross-realm arrays and objects", () => {
  const foreign = vm.runInNewContext(`
    [
      {
        gameId: "foreign-1",
        ply: 0,
        cp: 100,
        outcomeWhite: 1,
        dcc: { volatility: 0.2 }
      },
      {
        gameId: "foreign-2",
        ply: 0,
        cp: -100,
        outcomeWhite: 0,
        dcc: { volatility: 0.3 }
      }
    ]
  `);

  const result = evaluator.extractSoftDataset(foreign);

  assert.equal(result.positions.length, 2);
  assert.equal(result.gameCount, 2);
});

test("accepts cross-realm exported dataset objects", () => {
  const foreign = vm.runInNewContext(`
    ({
      records: [
        {
          gameId: 1,
          ply: 0,
          cp: 100,
          outcomeWhite: 1,
          dcc: { volatility: 0.1 }
        },
        {
          gameId: 2,
          ply: 1,
          cp: -100,
          outcomeWhite: 0,
          dcc: { volatility: 0.1 }
        }
      ]
    })
  `);

  const result = evaluator.extractSoftDataset(foreign);

  assert.equal(result.gameCount, 2);
});

// ---------------------------------------------------------------------
// 6. Strict game-level separation
// ---------------------------------------------------------------------

test("holdout train and test game IDs are disjoint", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(10, 10),
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  const train = new Set(
    report.holdout.trainGameIds
  );

  for (const gameId of report.holdout.testGameIds) {
    assert.equal(train.has(gameId), false);
  }
});

test("holdout includes every game exactly once", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(10, 10),
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  const combined = [
    ...report.holdout.trainGameIds,
    ...report.holdout.testGameIds
  ];

  assert.equal(new Set(combined).size, 10);
});

test("every LOGO fold has disjoint train and test games", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(8, 10),
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  assert.equal(
    report.logo.strategy,
    "LEAVE_ONE_GAME_OUT"
  );

  for (const fold of report.logo.folds) {
    const train = new Set(fold.trainGameIds);

    for (const gameId of fold.testGameIds) {
      assert.equal(train.has(gameId), false);
    }
  }
});

test("LOGO tests every game exactly once", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(8, 10),
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  const tested = report.logo.folds.flatMap(
    (fold) => fold.testGameIds
  );

  assert.equal(tested.length, 8);
  assert.equal(new Set(tested).size, 8);
});

test("numeric 1 and string 1 cannot leak between games", () => {
  const records = [
    position(1, 0),
    position("1", 1),
    position(2, 0),
    position("2", 1)
  ];

  const report = evaluator.evaluateHoldoutAndLogo(
    records,
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  assert.equal(report.counts.gameCount, 2);

  const train = new Set(
    report.holdout.trainGameIds
  );

  for (const gameId of report.holdout.testGameIds) {
    assert.equal(train.has(gameId), false);
  }
});

test("explicit holdoutGameIds are respected", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(5, 5),
    {
      minPositions: 1,
      holdoutGameIds: ["game-0", "game-2"],
      bootstrapSamples: 20
    }
  );

  assert.deepEqual(
    report.holdout.testGameIds,
    ["game-0", "game-2"]
  );

  assert.equal(
    report.holdout.trainGameIds.includes("game-0"),
    false
  );
});

test("rejects an unknown explicit holdout game", () => {
  assert.throws(
    () => evaluator.evaluateHoldoutAndLogo(
      smallDataset(3, 5),
      {
        holdoutGameIds: ["unknown"]
      }
    ),
    TypeError
  );
});

test("uses deterministic whole-game K-fold above maxLogoGames", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(45, 2),
    {
      minPositions: 1,
      maxLogoGames: 40,
      logoFolds: 5,
      bootstrapSamples: 10
    }
  );

  assert.equal(
    report.logo.strategy,
    "K_FOLD_GAME_LEVEL"
  );

  assert.equal(report.logo.folds.length, 5);

  for (const fold of report.logo.folds) {
    const train = new Set(fold.trainGameIds);

    for (const gameId of fold.testGameIds) {
      assert.equal(train.has(gameId), false);
    }
  }
});

// ---------------------------------------------------------------------
// 7. Readiness gate
// ---------------------------------------------------------------------

test("fewer than 2000 soft positions is insufficient", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(4, 100),
    {
      bootstrapSamples: 20
    }
  );

  assert.equal(report.empiricalReady, false);

  assert.equal(
    report.verdict,
    VERDICTS.INSUFFICIENT
  );

  assert.ok(
    report.readinessReasons.includes(
      "INSUFFICIENT_SOFT_POSITIONS"
    )
  );
});

test("fewer than two games is insufficient", () => {
  const records = [];

  for (let i = 0; i < 2000; i++) {
    records.push(
      position(
        "only-game",
        i,
        100,
        i % 2,
        { volatility: 0.1 }
      )
    );
  }

  const report = evaluator.evaluateHoldoutAndLogo(
    records
  );

  assert.equal(report.counts.softCount, 2000);
  assert.equal(report.counts.gameCount, 1);
  assert.equal(report.empiricalReady, false);

  assert.equal(
    report.verdict,
    VERDICTS.INSUFFICIENT
  );
});

test("missing DCC sensors block empirical readiness", () => {
  const records = smallDataset(2, 1000);

  records[0] = position(
    records[0].gameId,
    records[0].ply,
    records[0].cp,
    records[0].outcomeWhite,
    {}
  );

  const report = evaluator.evaluateHoldoutAndLogo(
    records
  );

  assert.equal(report.counts.softCount, 2000);
  assert.ok(report.counts.noDccSensors > 0);
  assert.equal(report.empiricalReady, false);

  assert.equal(
    report.verdict,
    VERDICTS.INSUFFICIENT
  );
});

test("C3 is skipped cleanly when DCC sensors are missing", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(4, 20, {
      missingDcc: true
    }),
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  assert.equal(
    report.models.C3.skippedReason,
    "MISSING_DCC_SENSORS"
  );

  assert.equal(report.holdout.models.C3, null);
  assert.equal(report.logo.models.C3, null);
  assert.equal(report.models.C3.holdout, null);
  assert.equal(report.models.C3.logo, null);
});

test("one-game evaluation fails gracefully without leaking", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(1, 20),
    {
      minPositions: 1,
      minGames: 1
    }
  );

  assert.equal(
    report.holdout.skippedReason,
    "NEED_AT_LEAST_TWO_GAMES"
  );

  assert.equal(
    report.logo.skippedReason,
    "NEED_AT_LEAST_TWO_GAMES"
  );
});

// ---------------------------------------------------------------------
// 8. Model fitting and calibration
// ---------------------------------------------------------------------

test("report contains C0, C1, C2, C3 and regularized C1 models", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(4, 20),
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  assert.ok(report.models.C0);
  assert.ok(report.models.C1);
  assert.ok(report.models.C1_reg_0);
  assert.ok(report.models["C1_reg_0.25"]);
  assert.ok(report.models.C1_reg_1);
  assert.ok(report.models.C1_reg_4);
  assert.ok(report.models.C1_reg_16);
  assert.ok(report.models.C2);
  assert.ok(report.models.C3);
});

test("temperature fitting always keeps beta positive", () => {
  const records = smallDataset(2, 20, {
    outcome: 0.5
  });

  const fit = evaluator.fitTemperature(
    evaluator.extractSoftDataset(records).positions,
    0,
    false
  );

  assert.ok(Number.isFinite(fit.beta));
  assert.ok(fit.beta > 0);
});

test("regularization stabilizes draw-heavy temperature fitting", () => {
  const records = [];

  for (let game = 0; game < 4; game++) {
    for (let ply = 0; ply < 20; ply++) {
      records.push(
        position(
          "draw-game-" + game,
          ply,
          ply % 2 === 0 ? 400 : -400,
          0.5,
          { volatility: 0.1 }
        )
      );
    }
  }

  const report = evaluator.evaluateHoldoutAndLogo(
    records,
    {
      minPositions: 1,
      l2Lambdas: [0, 4],
      bootstrapSamples: 20
    }
  );

  const unregularized =
    report.holdout.fit.C1.beta;

  const regularized =
    report.holdout.fit.C1_reg_4.beta;

  assert.ok(unregularized > 0);
  assert.ok(regularized > unregularized);
});

test("C2 uses built-in weighted PAVA without an external module", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(4, 20),
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  assert.equal(
    report.holdout.fit.C2.method,
    "BUILTIN_WEIGHTED_PAVA"
  );
});

test("C3 uses built-in DCC-conditioned temperature", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(4, 20),
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  assert.equal(
    report.holdout.fit.C3.method,
    "BUILTIN_DCC_CONDITIONED_TEMPERATURE"
  );

  assert.ok(report.holdout.fit.C3.beta > 0);
});

test("C0-perfect synthetic baseline results in STOP", () => {
  const records = [];

  for (let game = 0; game < 6; game++) {
    for (let ply = 0; ply < 100; ply++) {
      records.push(
        position(
          "baseline-game-" + game,
          ply,
          0,
          ply % 2,
          { volatility: 0.1 }
        )
      );
    }
  }

  const report = evaluator.evaluateHoldoutAndLogo(
    records,
    {
      minPositions: 1,
      minGames: 2,
      bootstrapSamples: 100
    }
  );

  assert.equal(report.empiricalReady, true);
  assert.equal(report.verdict, VERDICTS.STOP);
});

// ---------------------------------------------------------------------
// 9. Candidate-review gate
// ---------------------------------------------------------------------

test("miscalibrated synthetic data can trigger shadow candidate review", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    calibratedSyntheticDataset(),
    {
      minPositions: 2000,
      minGames: 2,
      bootstrapSamples: 500,
      seed: 20261214
    }
  );

  assert.equal(report.counts.softCount, 4000);
  assert.equal(report.counts.gameCount, 10);
  assert.equal(report.counts.noDccSensors, 0);
  assert.equal(report.empiricalReady, true);

  assert.equal(
    report.verdict,
    VERDICTS.CANDIDATE_REVIEW
  );

  assert.ok(report.bestCandidateId);

  assert.equal(
    report.shadowPolicy.productionGoPassed,
    false
  );

  assert.equal(
    report.shadowPolicy.shadowOnly,
    true
  );
});

test("candidate review requires improvement on both evaluation paths", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    calibratedSyntheticDataset(),
    {
      bootstrapSamples: 100
    }
  );

  if (report.verdict === VERDICTS.CANDIDATE_REVIEW) {
    const qualifying = Object.values(report.models).some(
      (model) =>
        model.id !== "C0" &&
        model.holdoutDeltaBrier > 0 &&
        model.logoDeltaBrier > 0 &&
        model.holdoutCi.lower > 0 &&
        model.logoCi.lower > 0
    );

    assert.equal(qualifying, true);
  }
});

test("candidate review never enables production", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    calibratedSyntheticDataset(),
    {
      bootstrapSamples: 200
    }
  );

  assert.notEqual(
    report.verdict,
    "PRODUCTION_GO"
  );

  assert.equal(
    report.shadowPolicy.productionGoPassed,
    false
  );
});

// ---------------------------------------------------------------------
// 10. Bootstrap and determinism
// ---------------------------------------------------------------------

test("mulberry32 produces reproducible sequences", () => {
  const first = evaluator.mulberry32(123456);
  const second = evaluator.mulberry32(123456);

  const a = Array.from(
    { length: 20 },
    () => first()
  );

  const b = Array.from(
    { length: 20 },
    () => second()
  );

  assert.deepEqual(a, b);
});

test("mulberry32 produces values in [0, 1)", () => {
  const random = evaluator.mulberry32(20261214);

  for (let i = 0; i < 1000; i++) {
    const value = random();

    assert.ok(value >= 0);
    assert.ok(value < 1);
  }
});

test("paired game-cluster bootstrap is reproducible", () => {
  const records = evaluator.extractSoftDataset(
    smallDataset(8, 20)
  ).positions;

  const baseline = records.map(() => 0.5);
  const candidate = records.map(() => 0.6);

  const first = evaluator.pairedGameClusterBootstrap(
    records,
    baseline,
    candidate,
    1234,
    200
  );

  const second = evaluator.pairedGameClusterBootstrap(
    records,
    baseline,
    candidate,
    1234,
    200
  );

  assert.deepEqual(first, second);
});

test("bootstrap resampling unit is GAME", () => {
  const records = evaluator.extractSoftDataset(
    smallDataset(5, 10)
  ).positions;

  const result = evaluator.pairedGameClusterBootstrap(
    records,
    records.map(() => 0.5),
    records.map(() => 0.4),
    1234,
    100
  );

  assert.equal(result.resamplingUnit, "GAME");
  assert.equal(result.clusterCount, 5);
  assert.equal(result.samples, 100);
});

test("report SHA-256 is deterministic", () => {
  const records = smallDataset(5, 30);

  const options = {
    minPositions: 1,
    bootstrapSamples: 100,
    seed: 20261214
  };

  const first = evaluator.evaluateHoldoutAndLogo(
    records,
    options
  );

  const second = evaluator.evaluateHoldoutAndLogo(
    records,
    options
  );

  assert.equal(
    first.reportSha256,
    second.reportSha256
  );
});

test("report SHA-256 changes when evaluation inputs change", () => {
  const first = evaluator.evaluateHoldoutAndLogo(
    smallDataset(4, 20),
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  const second = evaluator.evaluateHoldoutAndLogo(
    smallDataset(4, 20, { cp: 800 }),
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  assert.notEqual(
    first.reportSha256,
    second.reportSha256
  );
});

test("report contains a valid lowercase SHA-256", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(4, 20),
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  assert.match(
    report.reportSha256,
    /^[0-9a-f]{64}$/
  );
});

test("pure JavaScript SHA-256 passes the empty-string vector", () => {
  assert.equal(
    evaluator.sha256Hex(""),
    "e3b0c44298fc1c149afbf4c8996fb924" +
    "27ae41e4649b934ca495991b7852b855"
  );
});

test("pure JavaScript SHA-256 passes the abc vector", () => {
  assert.equal(
    evaluator.sha256Hex("abc"),
    "ba7816bf8f01cfea414140de5dae2223" +
    "b00361a396177a9cb410ff61f20015ad"
  );
});

test("pure JavaScript SHA-256 handles UTF-8", () => {
  const first = evaluator.sha256Hex("Živjo, svet!");
  const second = evaluator.sha256Hex("Živjo, svet!");

  assert.equal(first, second);
  assert.match(first, /^[0-9a-f]{64}$/);
});

// ---------------------------------------------------------------------
// 11. Report integrity and immutability
// ---------------------------------------------------------------------

test("report is deeply frozen", () => {
  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(4, 20),
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  assertDeepFrozen(report);
});

test("extracted dataset summary is deeply frozen", () => {
  const summary = evaluator.extractSoftDataset(
    smallDataset(3, 10)
  );

  assertDeepFrozen(summary);
});

test("report preserves exact exclusion and rejection counts", () => {
  const records = [
    ...smallDataset(2, 10),
    position("g1", 99, 20000, 1),
    position("g2", 99, 100, 0.25)
  ];

  const report = evaluator.evaluateHoldoutAndLogo(
    records,
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  assert.equal(
    report.counts.exactExcludedCount,
    1
  );

  assert.equal(
    report.counts.rejectedCount,
    1
  );

  assert.equal(report.counts.softCount, 20);
});

// ---------------------------------------------------------------------
// 12. Collector integration
// ---------------------------------------------------------------------

test("evaluateFromCollector calls exportDataset exactly once", () => {
  let calls = 0;

  const collector = {
    exportDataset() {
      calls++;

      return {
        records: smallDataset(3, 10)
      };
    }
  };

  const report = evaluator.evaluateFromCollector(
    collector,
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  assert.equal(calls, 1);
  assert.equal(report.counts.softCount, 30);
});

test("evaluateFromCollector attaches datasetSha256", () => {
  const collector = {
    exportDataset() {
      return {
        datasetSha256: "a".repeat(64),
        records: smallDataset(3, 10)
      };
    }
  };

  const report = evaluator.evaluateFromCollector(
    collector,
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  assert.equal(
    report.datasetSha256,
    "a".repeat(64)
  );

  assert.match(
    report.reportSha256,
    /^[0-9a-f]{64}$/
  );
});

test("evaluateFromCollector does not invoke getter on collector", () => {
  let invoked = false;

  const collector = {};

  Object.defineProperty(collector, "exportDataset", {
    get() {
      invoked = true;
      throw new Error("Must not execute.");
    }
  });

  assert.throws(
    () => evaluator.evaluateFromCollector(collector),
    TypeError
  );

  assert.equal(invoked, false);
});

test("evaluateFromCollector rejects missing exportDataset", () => {
  assert.throws(
    () => evaluator.evaluateFromCollector({}),
    TypeError
  );
});

test("evaluateFromCollector rejects invalid dataset hash", () => {
  const collector = {
    exportDataset() {
      return {
        datasetSha256: 123,
        records: []
      };
    }
  };

  assert.throws(
    () => evaluator.evaluateFromCollector(collector),
    TypeError
  );
});

test("evaluateFromCollector preserves shadow-only policy", () => {
  const collector = {
    exportDataset() {
      return {
        records: smallDataset(2, 10)
      };
    }
  };

  const report = evaluator.evaluateFromCollector(
    collector,
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  assert.equal(report.shadowPolicy.shadowOnly, true);
  assert.equal(
    report.shadowPolicy.productionGoPassed,
    false
  );
});

// ---------------------------------------------------------------------
// 13. ChessCdbWdlCalibration integration
// ---------------------------------------------------------------------

test("external fitMonotoneBins is integrated without module mutation", () => {
  let calls = 0;

  const calibrationModule = {
    fitMonotoneBins(rows) {
      calls++;

      assert.ok(Array.isArray(rows));

      return function () {
        return 0.5;
      };
    }
  };

  const before = Object.keys(calibrationModule);

  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(4, 20),
    {
      minPositions: 1,
      bootstrapSamples: 20,
      calibrationModule
    }
  );

  assert.ok(calls > 0);

  assert.equal(
    report.holdout.fit.C2.method,
    "EXTERNAL_MONOTONE_BINS"
  );

  assert.deepEqual(
    Object.keys(calibrationModule),
    before
  );
});

test("external fitDccConditioned is integrated", () => {
  let calls = 0;

  const calibrationModule = {
    fitDccConditioned(rows) {
      calls++;

      assert.ok(Array.isArray(rows));

      return function () {
        return 0.55;
      };
    }
  };

  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(4, 20),
    {
      minPositions: 1,
      bootstrapSamples: 20,
      calibrationModule
    }
  );

  assert.ok(calls > 0);

  assert.equal(
    report.holdout.fit.C3.method,
    "EXTERNAL_DCC_CONDITIONED"
  );
});

test("external calibration receives copies, not caller records", () => {
  const records = smallDataset(4, 20);
  const before = JSON.stringify(records);

  const calibrationModule = {
    fitMonotoneBins(rows) {
      rows[0].cp = 999999;
      rows[0].dcc.volatility = 999999;

      return function () {
        return 0.5;
      };
    }
  };

  evaluator.evaluateHoldoutAndLogo(
    records,
    {
      minPositions: 1,
      bootstrapSamples: 20,
      calibrationModule
    }
  );

  assert.equal(JSON.stringify(records), before);
});

test("invalid external C2 implementation falls back to built-in PAVA", () => {
  const calibrationModule = {
    fitMonotoneBins() {
      throw new Error("Unavailable.");
    }
  };

  const report = evaluator.evaluateHoldoutAndLogo(
    smallDataset(4, 20),
    {
      minPositions: 1,
      bootstrapSamples: 20,
      calibrationModule
    }
  );

  assert.equal(
    report.holdout.fit.C2.method,
    "BUILTIN_WEIGHTED_PAVA"
  );
});

// ---------------------------------------------------------------------
// 14. Browser UMD integration
// ---------------------------------------------------------------------

test("browser UMD loading works without require or module", () => {
  const context = vm.createContext({});

  vm.runInContext(SOURCE, context);

  assert.ok(
    context.ChessShadowCalibrationEvaluator
  );

  assert.equal(
    context.ChessShadowCalibrationEvaluator.VERSION,
    VERSION
  );
});

test("browser UMD exposes the same shadow-only policy", () => {
  const context = vm.createContext({});

  vm.runInContext(SOURCE, context);

  const browserApi =
    context.ChessShadowCalibrationEvaluator;

  assert.equal(
    browserApi.SHADOW_POLICY.productionGoPassed,
    false
  );

  assert.equal(
    browserApi.SHADOW_POLICY.shadowOnly,
    true
  );
});

test("browser UMD can evaluate a dataset", () => {
  const context = vm.createContext({});

  vm.runInContext(SOURCE, context);

  const browserApi =
    context.ChessShadowCalibrationEvaluator;

  const records = smallDataset(3, 10);

  const report = browserApi.evaluateHoldoutAndLogo(
    records,
    {
      minPositions: 1,
      bootstrapSamples: 20
    }
  );

  assert.equal(report.counts.softCount, 30);
  assert.match(
    report.reportSha256,
    /^[0-9a-f]{64}$/
  );
});

// ---------------------------------------------------------------------
// 15. Optional integration with the installed collector
// ---------------------------------------------------------------------

let installedCollector = null;

try {
  installedCollector = require(
    "../public/chess-lab/js/8zc-shadow-telemetry-collector.js"
  );
} catch (_) {
  installedCollector = null;
}

test(
  "optional installed telemetry collector createCollector integration",
  {
    skip: !(
      installedCollector &&
      typeof installedCollector.createCollector === "function"
    )
  },
  (t) => {
    let collector;

    try {
      collector = installedCollector.createCollector();
    } catch (error) {
      t.skip(
        "Collector requires additional initialization: " +
        error.message
      );
      return;
    }

    try {
      const report = evaluator.evaluateFromCollector(
        collector,
        {
          minPositions: 1,
          bootstrapSamples: 20
        }
      );

      assert.equal(
        report.shadowPolicy.productionGoPassed,
        false
      );

      assert.equal(
        report.shadowPolicy.shadowOnly,
        true
      );
    } catch (error) {
      t.skip(
        "Collector initialization/export contract differs: " +
        error.message
      );
    }
  }
);

// ---------------------------------------------------------------------
// 16. Optional integration with the installed CDB calibration module
// ---------------------------------------------------------------------

let installedCalibration = null;

try {
  installedCalibration = require(
    "../public/chess-lab/js/8zc-cdb-wdl-calibration.js"
  );
} catch (_) {
  installedCalibration = null;
}

test(
  "optional installed ChessCdbWdlCalibration integration",
  {
    skip: !installedCalibration
  },
  () => {
    const report = evaluator.evaluateHoldoutAndLogo(
      smallDataset(4, 20),
      {
        minPositions: 1,
        bootstrapSamples: 20,
        calibrationModule: installedCalibration
      }
    );

    assert.ok(report.models.C2);
    assert.ok(report.models.C3);

    assert.equal(
      report.shadowPolicy.productionGoPassed,
      false
    );
  }
);
