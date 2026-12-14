import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

import Arbitration from
  '../public/chess-lab/js/8zc-adaptive-arbitration.js';

const {
  VERSION,
  POLICIES,
  cpToExpectedScore,
  wdlToExpectedScore,
  classifyPosition,
  allocateBudget,
  arbitrate,
  pairedBootstrapCI,
  runBenchmarkSuite
} = Arbitration;

const close = (a, b) => assert.ok(
  Math.abs(a - b) < 1e-12,
  `${a} != ${b}`
);

const quiet = {
  stability: 0.95,
  volatility: 0.05,
  complexity: 0.1,
  tunnel: 0,
  recovery: 0.95,
  floor: 0.95
};

const sharp = {
  stability: 0.15,
  volatility: 0.95,
  complexity: 0.95,
  tunnel: 0.95,
  recovery: 0.2,
  floor: 0.2
};

const position = {
  sfGapCp: 160,
  phase: 'middlegame',
  legalMoveCount: 2
};

const primary = [
  { move: 'e2e4', cp: 80 },
  { move: 'd2d4', cp: 0 }
];

const secondary = [
  { move: 'e2e4', cp: -120 },
  { move: 'd2d4', cp: 180 }
];

const input = {
  position,
  primary,
  secondary,
  legalMoves: ['e2e4', 'd2d4']
};


/*
 * ==================================================
 * TEST 1: UMD / VERSION / BROWSER COMPATIBILITY
 * ==================================================
 */

test(
  'UMD CommonJS and browser global, pinned version',
  () => {
    assert.equal(
      VERSION,
      '1.0.0-p2-r6'
    );

    const context = {};

    runInNewContext(
      readFileSync(
        new URL(
          '../public/chess-lab/js/8zc-adaptive-arbitration.js',
          import.meta.url
        ),
        'utf8'
      ),
      context
    );

    assert.equal(
      context.ChessArbitration.VERSION,
      VERSION
    );

    close(
      context.ChessArbitration.cpToExpectedScore(100),
      cpToExpectedScore(100)
    );
  }
);


/*
 * ==================================================
 * TEST 2: LOGISTIC / NATIVE WDL CALIBRATION
 * ==================================================
 */

test(
  'logistic and native WDL expected score',
  () => {
    close(
      cpToExpectedScore(0),
      0.5
    );

    close(
      cpToExpectedScore(400),
      10 / 11
    );

    close(
      cpToExpectedScore(100) +
      cpToExpectedScore(-100),
      1
    );

    assert.ok(
      cpToExpectedScore(101) >
      cpToExpectedScore(100)
    );

    close(
      wdlToExpectedScore([300, 400, 300]),
      0.5
    );

    close(
      wdlToExpectedScore({
        win: 600,
        draw: 300,
        loss: 100
      }),
      0.75
    );

    assert.throws(
      () => cpToExpectedScore(NaN),
      TypeError
    );

    assert.throws(
      () => wdlToExpectedScore([0, 0, 0]),
      RangeError
    );
  }
);


/*
 * ==================================================
 * TEST 3: MATE / TABLEBASE PROTECTION
 * ==================================================
 */

test(
  'mate and tablebase protection, conflicting exact TB rejected',
  () => {
    assert.equal(
      cpToExpectedScore(10000),
      1
    );

    assert.equal(
      cpToExpectedScore(-10000),
      0
    );

    assert.ok(
      cpToExpectedScore(9999) < 1
    );

    assert.ok(
      cpToExpectedScore(-9999) > 0
    );

    // A primary forced mate must not be erased by
    // incompatible secondary soft/hard evaluations.

    const r = arbitrate({
      ...input,
      policy: 'A1',

      primary: [
        {
          move: 'e2e4',
          cp: 10000,
          wdl: [0, 0, 1]
        },
        {
          move: 'd2d4',
          cp: 600
        }
      ],

      secondary: [
        {
          move: 'e2e4',
          cp: -10000
        },
        {
          move: 'd2d4',
          cp: 9999
        }
      ]
    });

    assert.equal(
      r.selectedMove,
      'e2e4'
    );

    assert.equal(
      r.calibratedScores.find(
        x => x.move === 'e2e4'
      ).score,
      1
    );

    // A verified draw must be selected over a verified
    // loss regardless of the conflicting cp estimates.

    const tb = arbitrate({
      ...input,
      policy: 'A0',

      primary: [
        {
          move: 'e2e4',
          cp: 300,
          tbOutcome: -1
        },
        {
          move: 'd2d4',
          cp: -100,
          tbOutcome: 0
        }
      ]
    });

    assert.equal(
      tb.selectedMove,
      'd2d4'
    );

    assert.equal(
      tb.calibratedScores.find(
        x => x.move === 'd2d4'
      ).score,
      0.5
    );

    // Inconsistent verified TB evidence must fail
    // closed instead of silently averaging outcomes.

    assert.throws(
      () => arbitrate({
        ...input,
        policy: 'A1',

        primary: [
          {
            move: 'e2e4',
            tbOutcome: 1
          }
        ],

        secondary: [
          {
            move: 'e2e4',
            tbOutcome: -1
          }
        ]
      }),
      /conflicting/
    );
  }
);


/*
 * ==================================================
 * TEST 4: POSITION CLASSIFICATION / DCC SENSORS
 * ==================================================
 */

test(
  'all position classes and sensor semantics',
  () => {
    assert.equal(
      classifyPosition(
        position,
        quiet
      ).type,
      'settled'
    );

    assert.equal(
      classifyPosition(
        position,
        sharp
      ).type,
      'tactical_tunnel'
    );

    assert.equal(
      classifyPosition(
        {
          ...position,
          sfGapCp: 15
        },
        quiet
      ).type,
      'contested'
    );

    assert.equal(
      classifyPosition(
        {
          ...position,
          legalMoveCount: 1
        },
        sharp
      ).type,
      'forced'
    );

    assert.equal(
      classifyPosition(
        {
          ...position,
          tablebase: true
        },
        sharp
      ).type,
      'endgame_tb'
    );

    assert.equal(
      classifyPosition(
        {
          ...position,
          engineDisagreementCp: 200
        },
        quiet
      ).type,
      'contested'
    );

    assert.ok(
      classifyPosition(position, sharp).risk >
      classifyPosition(position, quiet).risk
    );

    assert.ok(
      classifyPosition(
        position,
        {
          ...quiet,
          recovery: 0,
          floor: 0
        }
      ).risk >
      classifyPosition(position, quiet).risk
    );

    assert.throws(
      () => classifyPosition(
        position,
        { tunnel: 2 }
      ),
      RangeError
    );
  }
);


/*
 * ==================================================
 * TEST 5: BUDGET ACCOUNTING AND POLICY ABLATION
 * ==================================================
 */

test(
  'integer budget accounting and A0/A1/A2/A3 ablation',
  () => {
    for (
      const budget of [
        0,
        1,
        2,
        17,
        100,
        999,
        1000,
        1001
      ]
    ) {
      for (const policy of POLICIES) {
        for (const sensors of [quiet, sharp]) {
          const a = allocateBudget(
            position,
            sensors,
            budget,
            policy
          );

          assert.equal(
            a.primaryMs +
            a.secondaryMs +
            a.overheadMs,
            budget
          );

          assert.ok(
            [
              a.primaryMs,
              a.secondaryMs,
              a.overheadMs
            ].every(
              x => Number.isInteger(x) && x >= 0
            )
          );
        }
      }
    }

    // A0 must allocate its entire budget to SF.

    assert.deepEqual(
      allocateBudget(
        position,
        sharp,
        1000,
        'A0'
      ),
      {
        primaryMs: 1000,
        secondaryMs: 0,
        overheadMs: 0,
        totalBudgetMs: 1000
      }
    );

    // A1 must split the engine budget equally.

    const a1 = allocateBudget(
      position,
      sharp,
      1000,
      'A1'
    );

    assert.equal(
      a1.primaryMs,
      a1.secondaryMs
    );

    // A2 must be completely independent of DCC
    // sensors and engine disagreement.

    const a2 = allocateBudget(
      position,
      quiet,
      1000,
      'A2'
    );

    assert.deepEqual(
      a2,
      allocateBudget(
        {
          ...position,
          engineDisagreementCp: 900
        },
        sharp,
        1000,
        'A2'
      )
    );

    assert.ok(
      allocateBudget(
        {
          ...position,
          sfGapCp: 10
        },
        quiet,
        1000,
        'A2'
      ).secondaryMs > a2.secondaryMs
    );

    assert.ok(
      allocateBudget(
        {
          ...position,
          phase: 'endgame'
        },
        quiet,
        1000,
        'A2'
      ).secondaryMs > a2.secondaryMs
    );

    // A3 must react to DCC risk even if the primary
    // engine top-two gap remains unchanged.

    assert.ok(
      allocateBudget(
        position,
        sharp,
        1000,
        'A3'
      ).secondaryMs >
      allocateBudget(
        position,
        quiet,
        1000,
        'A3'
      ).secondaryMs
    );

    // No unnecessary secondary search on a verified
    // tablebase position.

    assert.equal(
      allocateBudget(
        {
          ...position,
          tablebase: true
        },
        sharp,
        1000,
        'A3'
      ).secondaryMs,
      0
    );

    assert.throws(
      () => allocateBudget(
        position,
        quiet,
        -1
      ),
      RangeError
    );

    assert.throws(
      () => allocateBudget(
        position,
        quiet,
        1000,
        'A4'
      ),
      RangeError
    );
  }
);


/*
 * ==================================================
 * TEST 6: ARBITRATION / GUARD / LEGALITY / TIMING
 * ==================================================
 */

test(
  'arbitration, guard, whitelist, coverage, timing, deterministic result',
  () => {
    const a0 = arbitrate({
      ...input,
      dccSensors: sharp,
      policy: 'A0'
    });

    assert.equal(
      a0.selectedMove,
      'e2e4'
    );

    assert.equal(
      a0.agreement,
      null
    );

    const a3 = arbitrate({
      ...input,
      dccSensors: sharp,
      policy: 'A3'
    });

    assert.equal(
      a3.selectedMove,
      'd2d4'
    );

    assert.equal(
      a3.agreement,
      false
    );

    assert.equal(
      a3.reason,
      'arbitration_switch'
    );

    assert.equal(
      a3.usedMs,
      1000
    );

    assert.deepEqual(
      a3,
      arbitrate({
        ...input,
        dccSensors: sharp,
        policy: 'A3'
      })
    );

    // Verify A2 ablation at the arbitration level,
    // not merely the allocation level.

    const a2input = {
      ...input,
      position: {
        ...position,
        sfGapCp: 10
      },
      policy: 'A2'
    };

    assert.deepEqual(
      arbitrate({
        ...a2input,
        dccSensors: quiet
      }),
      arbitrate({
        ...a2input,
        dccSensors: sharp
      })
    );

    // A negligible calibrated improvement must not
    // trigger an unnecessary engine switch.

    const guarded = arbitrate({
      ...a2input,

      primary: [
        { move: 'e2e4', cp: 1 },
        { move: 'd2d4', cp: 0 }
      ],

      secondary: [
        { move: 'e2e4', cp: 0 },
        { move: 'd2d4', cp: 4 }
      ]
    });

    assert.equal(
      guarded.reason,
      'guard_band'
    );

    assert.equal(
      guarded.selectedMove,
      'e2e4'
    );

    // An unsupported secondary-only candidate must
    // not override comparable primary candidates.

    const incomplete = arbitrate({
      ...input,
      policy: 'A1',

      secondary: [
        { move: 'h2h4', cp: 10000 },
        { move: 'd2d4', cp: 10 }
      ],

      legalMoves: [
        'e2e4',
        'd2d4',
        'h2h4'
      ]
    });

    assert.equal(
      incomplete.calibratedScores.find(
        x => x.move === 'h2h4'
      ).eligible,
      false
    );

    // An illegal candidate with a forced-mate score
    // must not bypass the root legality whitelist.

    const filtered = arbitrate({
      ...input,
      policy: 'A0',

      primary: [
        ...primary,
        {
          move: 'illegal',
          cp: 10000
        }
      ]
    });

    assert.equal(
      filtered.selectedMove,
      'e2e4'
    );

    assert.ok(
      !filtered.calibratedScores.some(
        x => x.move === 'illegal'
      )
    );

    // Reported stage durations must remain within
    // the allocated budget.

    assert.throws(
      () => arbitrate({
        ...input,
        policy: 'A0',

        actualMs: {
          primaryMs: 1001,
          secondaryMs: 0,
          overheadMs: 0
        }
      }),
      /budget exceeded/
    );

    assert.equal(
      arbitrate({
        ...input,
        policy: 'A0',

        actualMs: {
          primaryMs: 700,
          secondaryMs: 0,
          overheadMs: 0
        }
      }).usedMs,
      700
    );

    assert.throws(
      () => arbitrate({
        ...input,
        primary: []
      }),
      /no valid/
    );
  }
);


/*
 * ==================================================
 * TEST 7: DETERMINISTIC PAIRED BOOTSTRAP
 * ==================================================
 */

test(
  'paired bootstrap is deterministic and signed A0 minus A3',
  () => {
    const diffs = [
      -0.1,
      0.2,
      0.3,
      0,
      0.5
    ];

    const a = pairedBootstrapCI(
      diffs,
      1000,
      20261214
    );

    assert.deepEqual(
      a,
      pairedBootstrapCI(
        diffs,
        1000,
        20261214
      )
    );

    close(
      a.mean,
      0.18
    );

    assert.ok(
      a.low <= a.mean &&
      a.mean <= a.high
    );

    const constant = pairedBootstrapCI(
      [0.25, 0.25, 0.25],
      100,
      7
    );

    assert.deepEqual(
      constant,
      {
        low: 0.25,
        high: 0.25,
        mean: 0.25
      }
    );

    assert.throws(
      () => pairedBootstrapCI([]),
      TypeError
    );
  }
);


/*
 * ==================================================
 * TEST 8: P2 R6 — 500-POSITION SYNTHETIC ARENA
 * ==================================================
 *
 * Locked default:
 *
 * count:        500
 * sharp:        250
 * quiet:        250
 * seed:         20261214
 * budget:       1000 ms
 * bootstrap:    1000 iterations
 * severe loss:  >= 0.15 expected score
 *
 * All policies use the same frozen latent fixtures.
 *
 * GO:
 *
 * 1. A3 relative severe-blunder reduction >= 10%.
 * 2. Paired 95% CI lower bound > 0.
 * 3. A3 mean loss <= A0 mean loss.
 * 4. Every policy stays inside the same time budget.
 * 5. A3 must outperform naive A1.
 *
 * A successful synthetic test does not authorize
 * production deployment or establish chess Elo gains.
 */

test(
  'P2 Arena: frozen 500 synthetic fixtures, equal budgets and GO gates',
  t => {
    const report = runBenchmarkSuite({
      count: 500
    });

    const {
      metrics: m,
      paired95CI_A3_vs_A0: ci
    } = report;

    assert.equal(
      report.benchmarkType,
      'synthetic'
    );

    assert.equal(
      report.productionGoPassed,
      false
    );

    assert.deepEqual(
      report.strata,
      {
        sharp: 250,
        quiet: 250
      }
    );

    assert.equal(
      report.count,
      500
    );

    assert.equal(
      report.totalBudgetMs,
      1000
    );

    for (const policy of POLICIES) {
      assert.ok(
        m[policy].avgExpectedLoss >= 0 &&
        m[policy].avgExpectedLoss <= 1
      );

      assert.ok(
        m[policy].avgLatencyMs <= 1000 &&
        m[policy].maxLatencyMs <= 1000
      );

      assert.equal(
        m[policy].avgLatencyMs,
        1000
      );

      assert.ok(
        m[policy].arbitrationRate >= 0 &&
        m[policy].arbitrationRate <= 100
      );
    }

    assert.equal(
      m.A0.arbitrationRate,
      0
    );

    assert.equal(
      m.A1.arbitrationRate,
      100
    );

    assert.ok(
      m.A0.severeBlunders > 0
    );

    // P2 GO GATE 1:
    // At least 10% relative reduction in severe
    // blunders compared with the A0 baseline.

    assert.ok(
      m.A3.relativeSevereReduction >= 0.10
    );

    // P2 GO GATE 2:
    // Positive paired 95% bootstrap lower bound.

    assert.ok(
      ci.low > 0
    );

    close(
      ci.mean,
      m.A0.avgExpectedLoss -
      m.A3.avgExpectedLoss
    );

    // P2 GO GATE 3:
    // No degradation in average expected quality.

    assert.ok(
      m.A3.avgExpectedLoss <=
      m.A0.avgExpectedLoss
    );

    // P2 GO GATE 5:
    // Adaptive DCC must outperform the naive
    // equal-budget multi-engine strategy.

    assert.ok(
      m.A3.avgExpectedLoss <
      m.A1.avgExpectedLoss
    );

    assert.ok(
      m.A3.severeBlunders <
      m.A1.severeBlunders
    );

    assert.equal(
      report.goPassed,
      true
    );

    // Full benchmark reproducibility, including
    // metrics, confidence interval and GO verdict.

    assert.deepEqual(
      report,
      runBenchmarkSuite({
        count: 500
      })
    );

    // Machine-readable benchmark report in TAP
    // diagnostics. Available in ordinary Node CI.

    t.diagnostic(
      JSON.stringify(
        report,
        null,
        2
      )
    );
  }
);
