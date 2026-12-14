/* tests/chess-lab-shadow-arbitration.test.mjs
 *
 * ChessDCC / BD × AI Lab / MDL×DCC
 * R6 — Krog 2 — P2 Live Shadow Arbitration
 *
 * Execute from repository root:
 *
 * node --test tests/chess-lab-shadow-arbitration.test.mjs
 *
 * Integration regression:
 *
 * node --test tests/chess-lab-adaptive-arbitration.test.mjs tests/chess-lab-shadow-arbitration.test.mjs
 *
 * All integration tests use the actual ChessArbitration
 * implementation from R6 Krog 1.
 *
 * SF/CDB fixtures use real chess FENs, legal UCI moves,
 * realistic centipawn scores and the production API schema.
 *
 * Fixture evaluations are controlled test data, not
 * independently measured live SF/CDB evaluations.
 *
 * Verification status:
 * Existing main API inspected and compatibility checked.
 * This new test suite has not been executed in this session.
 * Local Node.js execution is required for acceptance.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

import Arbitration from
  '../public/chess-lab/js/8zc-adaptive-arbitration.js';

import Shadow from
  '../public/chess-lab/js/8zc-shadow-arbitration.js';

const {
  VERSION,
  DEFAULT_MAX_ENTRIES,
  DEFAULT_BUDGET_MS,
  RECENT_ENTRIES_LIMIT,
  normalizeDccSensors,
  createObserver
} = Shadow;

const QUIET_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/*
 * Two Knights Defence:
 * 1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6
 *
 * White may legally play Ng5 or d3.
 */
const SHARP_FEN =
  'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';

/*
 * Endgame fixture.
 * Used to verify explicit tablebase classification.
 */
const ENDGAME_FEN =
  '8/8/8/8/8/4k3/8/3RK3 w - - 0 1';

const quietSensors = Object.freeze({
  stability: 0.95,
  volatility: 2,
  complexity: 0.1,
  tunnel: false,
  recovery: 4,
  floor: 12
});

const sharpSensors = Object.freeze({
  stability: 0.15,
  volatility: 38,
  complexity: 0.95,
  tunnel: true,
  recovery: 120,
  floor: -180
});

const clone = value =>
  JSON.parse(JSON.stringify(value));

function deepFreeze(value) {
  if (
    value &&
    typeof value === 'object' &&
    !Object.isFrozen(value)
  ) {
    Object.freeze(value);

    for (const child of Object.values(value)) {
      deepFreeze(child);
    }
  }

  return value;
}

function close(actual, expected, tolerance = 1e-12) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} != ${expected}`
  );
}

function newObserver(maxEntries = 200) {
  return createObserver({
    arbitration: Arbitration,
    maxEntries
  });
}

function quietInput(overrides = {}) {
  return Object.assign({
    fen: QUIET_FEN,

    primaryCandidates: [
      {
        move: 'e2e4',
        cp: 220
      },
      {
        move: 'd2d4',
        cp: 0
      }
    ],

    secondaryCandidates: [
      {
        move: 'e2e4',
        cp: 215
      },
      {
        move: 'd2d4',
        cp: 5
      }
    ],

    dccSensors: quietSensors,

    totalBudgetMs: 1000
  }, overrides);
}

function sharpInput(overrides = {}) {
  return Object.assign({
    fen: SHARP_FEN,

    primaryCandidates: [
      {
        move: 'f3g5',
        cp: 80
      },
      {
        move: 'd2d3',
        cp: -80
      }
    ],

    secondaryCandidates: [
      {
        move: 'f3g5',
        cp: -120
      },
      {
        move: 'd2d3',
        cp: 180
      }
    ],

    dccSensors: sharpSensors,

    totalBudgetMs: 1000
  }, overrides);
}

/*
 * =====================================================
 * 1. VERSION / COMMONJS / PUBLIC API
 * =====================================================
 */
test(
  'version, constants and default observer API',
  () => {
    assert.equal(
      VERSION,
      '1.0.0-shadow-r6'
    );

    assert.equal(DEFAULT_MAX_ENTRIES, 200);
    assert.equal(DEFAULT_BUDGET_MS, 1000);
    assert.equal(RECENT_ENTRIES_LIMIT, 10);

    assert.deepEqual(
      Shadow.POLICIES,
      ['A0', 'A2', 'A3']
    );

    for (const name of [
      'normalizeDccSensors',
      'createObserver',
      'observePosition',
      'getSummary',
      'exportLedger',
      'reset'
    ]) {
      assert.equal(
        typeof Shadow[name],
        'function',
        name
      );
    }

    assert.ok(Shadow.defaultObserver);

    assert.equal(
      Shadow.defaultObserver.observePosition,
      Shadow.observePosition
    );

    assert.equal(
      Shadow.defaultObserver.getSummary,
      Shadow.getSummary
    );

    assert.equal(
      Shadow.defaultObserver.exportLedger,
      Shadow.exportLedger
    );

    assert.equal(
      Shadow.defaultObserver.reset,
      Shadow.reset
    );

    assert.ok(Object.isFrozen(Shadow));
    assert.ok(Object.isFrozen(Shadow.POLICIES));
  }
);

/*
 * =====================================================
 * 2. NORMALIZATION — BOOLEAN TUNNEL
 * =====================================================
 */
test(
  'normalizeDccSensors converts boolean tunnel to 0 or 1',
  () => {
    assert.equal(
      normalizeDccSensors({
        tunnel: true
      }).tunnel,
      1
    );

    assert.equal(
      normalizeDccSensors({
        tunnel: false
      }).tunnel,
      0
    );

    assert.equal(
      normalizeDccSensors({
        tunnel: 0.75
      }).tunnel,
      0.75
    );

    assert.equal(
      normalizeDccSensors({
        tunnel: '0.8'
      }).tunnel,
      0.8
    );

    assert.equal(
      normalizeDccSensors({
        tunnel: 5
      }).tunnel,
      1
    );

    assert.equal(
      normalizeDccSensors({
        tunnel: -2
      }).tunnel,
      0
    );

    assert.equal(
      normalizeDccSensors({
        tunnel: NaN
      }).tunnel,
      0
    );

    assert.equal(
      normalizeDccSensors({
        tunnel: 'invalid'
      }).tunnel,
      0
    );

    assert.equal(
      normalizeDccSensors({
        tunnel: Infinity
      }).tunnel,
      1
    );

    assert.equal(
      normalizeDccSensors({
        tunnel: -Infinity
      }).tunnel,
      0
    );

    assert.equal(
      normalizeDccSensors({
        tunnel: Symbol('invalid')
      }).tunnel,
      0
    );
  }
);

/*
 * =====================================================
 * 3. NORMALIZATION — RAW CP VOLATILITY
 * =====================================================
 */
test(
  'raw centipawn volatility is normalized by 40 cp',
  () => {
    const cases = [
      [0, 0],
      [2, 0.05],
      [10, 0.25],
      [20, 0.5],
      [38, 0.95],
      [40, 1],
      [80, 1],
      [1000, 1],
      [-40, 0]
    ];

    for (const [raw, expected] of cases) {
      close(
        normalizeDccSensors({
          volatility: raw
        }).volatility,
        expected
      );
    }
  }
);

/*
 * =====================================================
 * 4. NORMALIZATION — NULL / MISSING / NONFINITE
 * =====================================================
 */
test(
  'missing and invalid sensors receive deterministic defaults',
  () => {
    const expected = {
      stability: 0.5,
      volatility: 0.25,
      complexity: 0.4,
      tunnel: 0
    };

    for (const input of [
      undefined,
      null,
      {},
      false,
      0,
      'invalid'
    ]) {
      assert.deepEqual(
        normalizeDccSensors(input),
        expected
      );
    }

    assert.deepEqual(
      normalizeDccSensors({
        stability: null,
        volatility: null,
        complexity: null,
        tunnel: null
      }),
      expected
    );

    assert.deepEqual(
      normalizeDccSensors({
        stability: NaN,
        volatility: Infinity,
        complexity: -Infinity,
        tunnel: undefined
      }),
      expected
    );

    assert.deepEqual(
      normalizeDccSensors({
        stability: '0.9',
        volatility: '20',
        complexity: '0.8'
      }),
      expected
    );
  }
);

/*
 * =====================================================
 * 5. NORMALIZATION — CLAMPING AND RAW AUXILIARIES
 * =====================================================
 */
test(
  'normalization clamps values and excludes raw recovery/floor cp',
  () => {
    assert.deepEqual(
      normalizeDccSensors({
        stability: -10,
        volatility: 80,
        complexity: 9,
        tunnel: true,
        recovery: 120,
        floor: -300
      }),
      {
        stability: 0,
        volatility: 1,
        complexity: 1,
        tunnel: 1
      }
    );

    assert.deepEqual(
      normalizeDccSensors({
        stability: 1.8,
        volatility: -20,
        complexity: -0.5,
        tunnel: false
      }),
      {
        stability: 1,
        volatility: 0,
        complexity: 0,
        tunnel: 0
      }
    );

    assert.deepEqual(
      normalizeDccSensors({
        stability: 0,
        volatility: 0,
        complexity: 0,
        tunnel: false
      }),
      {
        stability: 0,
        volatility: 0,
        complexity: 0,
        tunnel: 0
      }
    );

    const normalized = normalizeDccSensors(sharpSensors);

    assert.equal(
      Object.hasOwn(normalized, 'recovery'),
      false
    );

    assert.equal(
      Object.hasOwn(normalized, 'floor'),
      false
    );

    assert.doesNotThrow(() => {
      Arbitration.classifyPosition(
        {
          sfGapCp: 160
        },
        normalized
      );
    });
  }
);

/*
 * =====================================================
 * 6. REAL ARBITRATION API — QUIET POSITION
 * =====================================================
 */
test(
  'quiet SF/CDB position retains the primary move under all policies',
  () => {
    const observer = newObserver();

    const entry = observer.observePosition(
      quietInput()
    );

    assert.ok(entry);

    assert.deepEqual(
      entry,
      {
        fen: QUIET_FEN,

        positionClass: 'settled',

        A0_move: 'e2e4',

        A2_move: 'e2e4',

        A3_move: 'e2e4',

        disagreementA3vsA0: false,

        secondaryTriggeredA3: false,

        secondaryBudgetMs: 0,

        hasCdbCoverage: true,

        reasonA3: 'primary_only'
      }
    );

    assert.equal(
      observer.getSummary().count,
      1
    );

    assert.deepEqual(
      observer.exportLedger(),
      [entry]
    );
  }
);

/*
 * =====================================================
 * 7. REAL ARBITRATION API — TACTICAL DISAGREEMENT
 * =====================================================
 */
test(
  'sharp position activates A3 and produces genuine A3/A0 disagreement',
  () => {
    const observer = newObserver();

    const entry = observer.observePosition(
      sharpInput()
    );

    assert.ok(entry);

    assert.equal(
      entry.positionClass,
      'tactical_tunnel'
    );

    assert.equal(
      entry.A0_move,
      'f3g5'
    );

    /*
     * SF gap = 160 cp.
     *
     * A2 only sees the SF gap and therefore allocates
     * no secondary budget.
     */
    assert.equal(
      entry.A2_move,
      'f3g5'
    );

    /*
     * A3 sees the tactical tunnel and matched-move
     * SF/CDB disagreement.
     */
    assert.equal(
      entry.A3_move,
      'd2d3'
    );

    assert.equal(
      entry.disagreementA3vsA0,
      true
    );

    assert.equal(
      entry.secondaryTriggeredA3,
      true
    );

    /*
     * Existing A3 high-risk allocation:
     *
     * overhead = 40 ms
     * remaining = 960 ms
     * secondary = floor(960 * 0.65) = 624 ms
     */
    assert.equal(
      entry.secondaryBudgetMs,
      624
    );

    assert.equal(
      entry.hasCdbCoverage,
      true
    );

    assert.equal(
      entry.reasonA3,
      'arbitration_switch'
    );
  }
);

/*
 * =====================================================
 * 8. DIRECT PARITY AGAINST CHESSARBITRATION
 * =====================================================
 */
test(
  'shadow moves and secondary allocation match direct A0/A2/A3 calls',
  () => {
    const observer = newObserver();
    const input = sharpInput();

    const entry = observer.observePosition(input);

    assert.ok(entry);

    /*
     * SF gap:
     *   80 - (-80) = 160 cp.
     *
     * Matched-move disagreements:
     *   Ng5: abs(80 - (-120)) = 200 cp.
     *   d3:  abs(-80 - 180) = 260 cp.
     *
     * Maximum disagreement = 260 cp.
     */
    const position = {
      fen: SHARP_FEN,
      sfGapCp: 160,
      engineDisagreementCp: 260
    };

    for (const policy of ['A0', 'A2', 'A3']) {
      const direct = Arbitration.arbitrate({
        position,

        dccSensors:
          normalizeDccSensors(input.dccSensors),

        primary:
          input.primaryCandidates,

        secondary:
          input.secondaryCandidates,

        totalBudgetMs:
          input.totalBudgetMs,

        policy
      });

      assert.equal(
        entry[`${policy}_move`],
        direct.selectedMove
      );

      if (policy === 'A3') {
        assert.equal(
          entry.secondaryBudgetMs,
          direct.budgetAllocation.secondaryMs
        );

        assert.equal(
          entry.reasonA3,
          direct.reason
        );
      }
    }
  }
);

/*
 * =====================================================
 * 9. MISSING CDB COVERAGE
 * =====================================================
 */
test(
  'A3 may request a hypothetical secondary budget without CDB coverage',
  () => {
    const observer = newObserver();

    const entry = observer.observePosition(
      sharpInput({
        secondaryCandidates: []
      })
    );

    assert.ok(entry);

    assert.equal(
      entry.positionClass,
      'tactical_tunnel'
    );

    assert.equal(
      entry.hasCdbCoverage,
      false
    );

    assert.equal(
      entry.secondaryTriggeredA3,
      true
    );

    assert.equal(
      entry.secondaryBudgetMs,
      624
    );

    assert.equal(
      entry.A0_move,
      'f3g5'
    );

    assert.equal(
      entry.A3_move,
      entry.A0_move
    );

    assert.equal(
      entry.disagreementA3vsA0,
      false
    );

    assert.equal(
      entry.reasonA3,
      'primary_only'
    );

    const summary = observer.getSummary();

    assert.equal(summary.count, 1);
    assert.equal(summary.a3TriggerRate, 1);
    assert.equal(summary.a3VsA0DisagreementRate, 0);
    assert.equal(summary.cdbCoverageRate, 0);
  }
);

/*
 * =====================================================
 * 10. NO SECONDARY CANDIDATE OVERLAP
 * =====================================================
 */
test(
  'unmatched secondary candidates do not invent comparable SF/CDB scores',
  () => {
    const captured = [];

    const adapter = {
      classifyPosition(position, sensors) {
        captured.push(clone(position));

        return Arbitration.classifyPosition(
          position,
          sensors
        );
      },

      arbitrate(input) {
        return Arbitration.arbitrate(input);
      }
    };

    const observer = createObserver({
      arbitration: adapter
    });

    const entry = observer.observePosition(
      sharpInput({
        secondaryCandidates: [
          {
            move: 'b1c3',
            cp: 300
          }
        ]
      })
    );

    assert.ok(entry);

    assert.equal(
      captured[0].engineDisagreementCp,
      null
    );

    assert.equal(
      entry.hasCdbCoverage,
      true
    );

    assert.equal(
      entry.A3_move,
      entry.A0_move
    );

    assert.equal(
      entry.disagreementA3vsA0,
      false
    );
  }
);

/*
 * =====================================================
 * 11. FORCED / TABLEBASE METADATA
 * =====================================================
 */
test(
  'explicit forced and tablebase metadata overrides tactical classification',
  () => {
    const observer = newObserver();

    const forced = observer.observePosition(
      sharpInput({
        primaryCandidates: [
          {
            move: 'f3g5',
            cp: 80
          }
        ],

        secondaryCandidates: [],

        position: {
          legalMoveCount: 1
        }
      })
    );

    assert.ok(forced);

    assert.equal(
      forced.positionClass,
      'forced'
    );

    assert.equal(
      forced.secondaryTriggeredA3,
      false
    );

    assert.equal(
      forced.secondaryBudgetMs,
      0
    );

    /*
     * Explicit metadata and TB outcomes are controlled
     * upstream contract fixtures, not independently
     * queried tablebase evidence.
     */
    const tablebase = observer.observePosition({
      fen: ENDGAME_FEN,

      primaryCandidates: [
        {
          move: 'd1d2',
          cp: 500,
          tbOutcome: 1
        },
        {
          move: 'd1a1',
          cp: 0,
          tbOutcome: 0
        }
      ],

      secondaryCandidates: [],

      dccSensors: sharpSensors,

      position: {
        tablebase: true,
        phase: 'endgame'
      }
    });

    assert.ok(tablebase);

    assert.equal(
      tablebase.positionClass,
      'endgame_tb'
    );

    assert.equal(
      tablebase.secondaryTriggeredA3,
      false
    );

    assert.equal(
      tablebase.secondaryBudgetMs,
      0
    );

    assert.equal(
      tablebase.A3_move,
      'd1d2'
    );
  }
);

/*
 * =====================================================
 * 12. SINGLE CANDIDATE IS NOT NECESSARILY FORCED
 * =====================================================
 */
test(
  'one sampled SF candidate does not imply one legal move',
  () => {
    const observer = newObserver();

    const entry = observer.observePosition(
      quietInput({
        primaryCandidates: [
          {
            move: 'e2e4',
            cp: 40
          }
        ],

        secondaryCandidates: []
      })
    );

    assert.ok(entry);

    assert.notEqual(
      entry.positionClass,
      'forced'
    );
  }
);

/*
 * =====================================================
 * 13. LEGALITY WHITELIST
 * =====================================================
 */
test(
  'optional root legality whitelist filters both SF and CDB candidates',
  () => {
    const observer = newObserver();

    const entry = observer.observePosition(
      quietInput({
        primaryCandidates: [
          {
            move: 'illegal',
            cp: 10000
          },
          {
            move: 'e2e4',
            cp: 220
          },
          {
            move: 'd2d4',
            cp: 0
          }
        ],

        secondaryCandidates: [
          {
            move: 'illegal',
            cp: 10000
          }
        ],

        legalMoves: [
          'e2e4',
          'd2d4'
        ]
      })
    );

    assert.ok(entry);

    assert.equal(entry.A0_move, 'e2e4');
    assert.equal(entry.A2_move, 'e2e4');
    assert.equal(entry.A3_move, 'e2e4');

    assert.equal(
      entry.hasCdbCoverage,
      false
    );
  }
);

/*
 * =====================================================
 * 14. ROOT INPUT IMMUTABILITY
 * =====================================================
 */
test(
  'observer never modifies user selection, candidates or raw DCC sensors',
  () => {
    const observer = newObserver();

    const input = sharpInput({
      selectedMove: 'f3g5',

      primaryCandidates: [
        {
          move: 'f3g5',
          cp: 80,
          wdl: [350, 500, 150],
          stability: 0.8
        },
        {
          move: 'd2d3',
          cp: -80,
          wdl: [150, 500, 350],
          stability: 0.7
        }
      ],

      legalMoves: [
        'f3g5',
        'd2d3'
      ],

      position: {
        sfGapCp: 160,
        phase: 'middlegame'
      }
    });

    const before = clone(input);

    deepFreeze(input);

    const result = observer.observePosition(input);

    assert.ok(result);

    assert.deepEqual(
      input,
      before
    );

    assert.equal(
      input.selectedMove,
      'f3g5'
    );

    assert.equal(
      Object.hasOwn(result, 'selectedMove'),
      false
    );
  }
);

/*
 * =====================================================
 * 15. POLICY ISOLATION AND API ALIASES
 * =====================================================
 */
test(
  'each policy receives independent copies and both candidate API aliases',
  () => {
    const calls = [];

    const adapter = {
      classifyPosition(position, sensors) {
        return Arbitration.classifyPosition(
          position,
          sensors
        );
      },

      arbitrate(input) {
        calls.push({
          policy: input.policy,
          primaryCp: input.primary[0].cp,
          tunnel: input.dccSensors.tunnel,
          budget: input.totalBudgetMs
        });

        assert.equal(
          input.primary,
          input.primaryCandidates
        );

        assert.equal(
          input.secondary,
          input.secondaryCandidates
        );

        const result = Arbitration.arbitrate(input);

        /*
         * Deliberately mutate this policy's private copy.
         *
         * A subsequent policy must not observe the
         * mutation.
         */
        input.primary[0].cp = -9999;
        input.dccSensors.tunnel = 0;
        input.position.sfGapCp = 0;

        return result;
      }
    };

    const observer = createObserver({
      arbitration: adapter
    });

    const input = sharpInput();
    const original = clone(input);

    const entry = observer.observePosition(input);

    assert.ok(entry);

    assert.deepEqual(
      calls.map(call => call.policy),
      ['A0', 'A2', 'A3']
    );

    for (const call of calls) {
      assert.equal(call.primaryCp, 80);
      assert.equal(call.tunnel, 1);
      assert.equal(call.budget, 1000);
    }

    assert.deepEqual(input, original);

    assert.equal(
      entry.A3_move,
      'd2d3'
    );
  }
);

/*
 * =====================================================
 * 16. DETERMINISM
 * =====================================================
 */
test(
  'identical observations produce identical ledger entries',
  () => {
    const observer = newObserver();

    const input = sharpInput();

    const first = observer.observePosition(input);
    const second = observer.observePosition(input);
    const third = observer.observePosition(
      clone(input)
    );

    assert.ok(first);

    assert.deepEqual(first, second);
    assert.deepEqual(second, third);

    assert.deepEqual(
      observer.exportLedger(),
      [first, first, first]
    );
  }
);

/*
 * =====================================================
 * 17. DEFAULT RING BUFFER LIMIT — 200
 * =====================================================
 */
test(
  'default ring buffer retains exactly the latest 200 observations',
  () => {
    const observer = createObserver({
      arbitration: Arbitration
    });

    assert.equal(
      observer.getSummary().maxEntries,
      200
    );

    /*
     * Unique fullmove counters permit verification
     * of insertion order without changing board layout.
     */
    function fenFor(index) {
      return QUIET_FEN.replace(
        / 1$/,
        ` ${index + 1}`
      );
    }

    for (let i = 0; i < 205; i++) {
      const entry = observer.observePosition(
        quietInput({
          fen: fenFor(i)
        })
      );

      assert.ok(entry);

      assert.equal(
        observer.getSummary().count,
        Math.min(i + 1, 200)
      );
    }

    const ledger = observer.exportLedger();

    assert.equal(ledger.length, 200);

    assert.equal(
      ledger[0].fen,
      fenFor(5)
    );

    assert.equal(
      ledger[199].fen,
      fenFor(204)
    );

    for (let i = 0; i < ledger.length; i++) {
      assert.equal(
        ledger[i].fen,
        fenFor(i + 5)
      );
    }

    const summary = observer.getSummary();

    assert.deepEqual(
      summary.classHistogram,
      {
        settled: 200
      }
    );

    assert.equal(
      summary.recentEntries.length,
      RECENT_ENTRIES_LIMIT
    );

    assert.deepEqual(
      summary.recentEntries,
      ledger.slice(-RECENT_ENTRIES_LIMIT)
    );
  }
);

/*
 * =====================================================
 * 18. CUSTOM RING BUFFER / MULTIPLE WRAPAROUNDS
 * =====================================================
 */
test(
  'custom ring capacity preserves chronological order after repeated wraparound',
  () => {
    const observer = newObserver(3);

    const expected = [];

    for (let i = 0; i < 17; i++) {
      const fen = QUIET_FEN.replace(
        / 1$/,
        ` ${i + 1}`
      );

      const entry = observer.observePosition(
        quietInput({ fen })
      );

      assert.ok(entry);

      expected.push(entry);

      if (expected.length > 3) {
        expected.shift();
      }

      assert.deepEqual(
        observer.exportLedger(),
        expected
      );
    }

    assert.equal(
      observer.getSummary().count,
      3
    );

    assert.equal(
      observer.getSummary().maxEntries,
      3
    );
  }
);

/*
 * =====================================================
 * 19. GETSUMMARY — EXACT STATISTICS
 * =====================================================
 */
test(
  'summary computes class histogram and all rates correctly',
  () => {
    const observer = newObserver();

    /*
     * Observation 1:
     * settled, not triggered, no disagreement, CDB present
     */
    assert.ok(
      observer.observePosition(
        quietInput()
      )
    );

    /*
     * Observation 2:
     * tactical, triggered, disagreement, CDB present
     */
    assert.ok(
      observer.observePosition(
        sharpInput()
      )
    );

    /*
     * Observation 3:
     * tactical, triggered, no disagreement, no CDB
     */
    assert.ok(
      observer.observePosition(
        sharpInput({
          secondaryCandidates: []
        })
      )
    );

    /*
     * Observation 4:
     * settled, not triggered, no disagreement, no CDB
     */
    assert.ok(
      observer.observePosition(
        quietInput({
          secondaryCandidates: []
        })
      )
    );

    const summary = observer.getSummary();

    assert.equal(summary.count, 4);
    assert.equal(summary.maxEntries, 200);

    assert.deepEqual(
      summary.classHistogram,
      {
        settled: 2,
        tactical_tunnel: 2
      }
    );

    close(summary.a3TriggerRate, 0.5);

    close(
      summary.a3VsA0DisagreementRate,
      0.25
    );

    close(summary.cdbCoverageRate, 0.5);

    assert.deepEqual(
      summary.recentEntries,
      observer.exportLedger()
    );
  }
);

/*
 * =====================================================
 * 20. STATISTICS AFTER EVICTION
 * =====================================================
 */
test(
  'summary excludes evicted observations from every statistic',
  () => {
    const observer = newObserver(2);

    assert.ok(
      observer.observePosition(sharpInput())
    );

    assert.ok(
      observer.observePosition(quietInput())
    );

    assert.ok(
      observer.observePosition(
        quietInput({
          secondaryCandidates: []
        })
      )
    );

    const summary = observer.getSummary();

    assert.equal(summary.count, 2);

    assert.deepEqual(
      summary.classHistogram,
      {
        settled: 2
      }
    );

    assert.equal(
      summary.a3TriggerRate,
      0
    );

    assert.equal(
      summary.a3VsA0DisagreementRate,
      0
    );

    assert.equal(
      summary.cdbCoverageRate,
      0.5
    );
  }
);

/*
 * =====================================================
 * 21. EXPORT SNAPSHOT ISOLATION
 * =====================================================
 */
test(
  'exportLedger, observation results and summary are detached snapshots',
  () => {
    const observer = newObserver();

    const entry = observer.observePosition(
      sharpInput()
    );

    assert.ok(entry);

    const original = clone(entry);

    /*
     * Mutate returned observation.
     */
    entry.A3_move = 'modified';
    entry.reasonA3 = 'modified';

    /*
     * Mutate exported ledger.
     */
    const exported = observer.exportLedger();

    exported[0].fen = 'modified';
    exported[0].secondaryBudgetMs = -1;
    exported.push({
      fake: true
    });

    /*
     * Mutate summary.
     */
    const summary = observer.getSummary();

    summary.classHistogram.tactical_tunnel = 9999;

    summary.recentEntries[0].A0_move =
      'modified';

    summary.recentEntries.length = 0;

    /*
     * Internal observer state must remain unchanged.
     */
    assert.deepEqual(
      observer.exportLedger(),
      [original]
    );

    assert.equal(
      observer.getSummary().count,
      1
    );

    assert.equal(
      observer.getSummary()
        .classHistogram.tactical_tunnel,
      1
    );

    assert.deepEqual(
      observer.getSummary().recentEntries,
      [original]
    );

    /*
     * Ledger must survive ordinary JSON serialization.
     */
    assert.deepEqual(
      JSON.parse(
        JSON.stringify(observer.exportLedger())
      ),
      [original]
    );
  }
);

/*
 * =====================================================
 * 22. RESET / EMPTY SUMMARY
 * =====================================================
 */
test(
  'reset clears the ring and statistics and permits clean reuse',
  () => {
    const observer = newObserver(3);

    for (let i = 0; i < 8; i++) {
      assert.ok(
        observer.observePosition(
          sharpInput()
        )
      );
    }

    assert.equal(
      observer.getSummary().count,
      3
    );

    const savedSnapshot =
      observer.exportLedger();

    observer.reset();

    assert.deepEqual(
      observer.exportLedger(),
      []
    );

    assert.deepEqual(
      observer.getSummary(),
      {
        count: 0,
        maxEntries: 3,
        classHistogram: {},
        a3TriggerRate: 0,
        a3VsA0DisagreementRate: 0,
        cdbCoverageRate: 0,
        recentEntries: []
      }
    );

    assert.equal(
      savedSnapshot.length,
      3
    );

    observer.reset();

    const entry = observer.observePosition(
      quietInput()
    );

    assert.ok(entry);

    assert.deepEqual(
      observer.exportLedger(),
      [entry]
    );

    assert.equal(
      observer.getSummary().count,
      1
    );

    assert.deepEqual(
      observer.getSummary().classHistogram,
      {
        settled: 1
      }
    );
  }
);

/*
 * =====================================================
 * 23. INDEPENDENT OBSERVERS / DEFAULT SINGLETON
 * =====================================================
 */
test(
  'observer instances and default singleton never share ledgers',
  () => {
    const observerA = newObserver(2);
    const observerB = newObserver(5);

    Shadow.reset();

    try {
      assert.ok(
        observerA.observePosition(
          quietInput()
        )
      );

      assert.ok(
        observerB.observePosition(
          sharpInput()
        )
      );

      /*
       * Exercise default CommonJS dependency resolution,
       * without injecting Arbitration explicitly.
       */
      assert.ok(
        Shadow.observePosition(
          sharpInput()
        )
      );

      assert.equal(
        observerA.getSummary().count,
        1
      );

      assert.equal(
        observerB.getSummary().count,
        1
      );

      assert.equal(
        Shadow.getSummary().count,
        1
      );

      assert.equal(
        observerA.exportLedger()[0].positionClass,
        'settled'
      );

      assert.equal(
        observerB.exportLedger()[0].positionClass,
        'tactical_tunnel'
      );

      observerA.reset();

      assert.equal(
        observerA.getSummary().count,
        0
      );

      assert.equal(
        observerB.getSummary().count,
        1
      );

      assert.equal(
        Shadow.getSummary().count,
        1
      );

      Shadow.reset();

      assert.equal(
        Shadow.defaultObserver.getSummary().count,
        0
      );

      assert.equal(
        observerB.getSummary().count,
        1
      );
    } finally {
      Shadow.reset();
    }
  }
);

/*
 * =====================================================
 * 24. INVALID CONFIGURATION / OBSERVATIONS
 * =====================================================
 */
test(
  'invalid observer capacity is rejected',
  () => {
    for (const maxEntries of [
      0,
      -1,
      1.5,
      Infinity,
      NaN,
      '200',
      null,
      Number.MAX_SAFE_INTEGER
    ]) {
      assert.throws(
        () => createObserver({
          arbitration: Arbitration,
          maxEntries
        }),
        RangeError
      );
    }

    const observer = newObserver(1);

    assert.ok(
      observer.observePosition(
        quietInput()
      )
    );

    assert.ok(
      observer.observePosition(
        sharpInput()
      )
    );

    assert.equal(
      observer.exportLedger().length,
      1
    );

    assert.equal(
      observer.exportLedger()[0].positionClass,
      'tactical_tunnel'
    );
  }
);

test(
  'malformed shadow observations return null without contaminating the ledger',
  () => {
    const observer = newObserver();

    const valid = observer.observePosition(
      quietInput()
    );

    assert.ok(valid);

    const invalidInputs = [
      undefined,
      null,
      {},
      quietInput({
        fen: ''
      }),
      quietInput({
        fen: '   '
      }),
      quietInput({
        fen: null
      }),
      quietInput({
        primaryCandidates: []
      }),
      quietInput({
        primaryCandidates: null
      }),
      quietInput({
        primaryCandidates: [null]
      }),
      quietInput({
        primaryCandidates: [
          {
            move: 'e2e4',
            cp: NaN
          }
        ]
      }),
      quietInput({
        primaryCandidates: [
          {
            move: 'e2e4',
            cp: 10
          },
          {
            move: 'e2e4',
            cp: 20
          }
        ]
      }),
      quietInput({
        secondaryCandidates: 'invalid'
      }),
      quietInput({
        legalMoves: 'invalid'
      }),
      quietInput({
        legalMoves: []
      }),
      quietInput({
        totalBudgetMs: -1
      }),
      quietInput({
        totalBudgetMs: 10.5
      }),
      quietInput({
        totalBudgetMs: Infinity
      }),
      quietInput({
        totalBudgetMs: null
      })
    ];

    for (const input of invalidInputs) {
      assert.equal(
        observer.observePosition(input),
        null
      );
    }

    assert.deepEqual(
      observer.exportLedger(),
      [valid]
    );
  }
);

/*
 * =====================================================
 * 25. FAIL-SAFE / ATOMIC SHADOW OBSERVATION
 * =====================================================
 */
test(
  'arbitration failure never produces a partial ledger entry',
  () => {
    const policies = [];

    const brokenArbitration = {
      classifyPosition(position, sensors) {
        return Arbitration.classifyPosition(
          position,
          sensors
        );
      },

      arbitrate(input) {
        policies.push(input.policy);

        if (input.policy === 'A3') {
          throw new Error(
            'simulated secondary arbitration failure'
          );
        }

        return Arbitration.arbitrate(input);
      }
    };

    const observer = createObserver({
      arbitration: brokenArbitration
    });

    assert.equal(
      observer.observePosition(sharpInput()),
      null
    );

    assert.deepEqual(
      policies,
      ['A0', 'A2', 'A3']
    );

    assert.equal(
      observer.getSummary().count,
      0
    );

    assert.deepEqual(
      observer.exportLedger(),
      []
    );
  }
);

test(
  'missing or malformed dependency remains nonfatal',
  () => {
    const observer = createObserver({
      arbitration: {}
    });

    assert.equal(
      observer.observePosition(
        sharpInput()
      ),
      null
    );

    assert.equal(
      observer.getSummary().count,
      0
    );
  }
);

/*
 * =====================================================
 * 26. DEFAULT BUDGET / ZERO BUDGET / MISSING SENSORS
 * =====================================================
 */
test(
  'omitted budget defaults to 1000 ms',
  () => {
    const observer = newObserver();

    const input = sharpInput();

    delete input.totalBudgetMs;

    const implicit = observer.observePosition(input);

    const explicit = observer.observePosition(
      sharpInput({
        totalBudgetMs: 1000
      })
    );

    assert.ok(implicit);

    assert.deepEqual(
      implicit,
      explicit
    );

    assert.equal(
      implicit.secondaryBudgetMs,
      624
    );
  }
);

test(
  'zero budget prevents hypothetical secondary activation',
  () => {
    const observer = newObserver();

    const entry = observer.observePosition(
      sharpInput({
        totalBudgetMs: 0
      })
    );

    assert.ok(entry);

    assert.equal(
      entry.positionClass,
      'tactical_tunnel'
    );

    assert.equal(
      entry.secondaryBudgetMs,
      0
    );

    assert.equal(
      entry.secondaryTriggeredA3,
      false
    );

    assert.equal(
      entry.A3_move,
      entry.A0_move
    );
  }
);

test(
  'minimal input without CDB or DCC sensors remains observable',
  () => {
    const observer = newObserver();

    const entry = observer.observePosition({
      fen: QUIET_FEN,

      primaryCandidates: [
        {
          move: 'e2e4',
          cp: 40
        },
        {
          move: 'd2d4',
          cp: 20
        }
      ]
    });

    assert.ok(entry);

    assert.equal(entry.A0_move, 'e2e4');
    assert.equal(entry.A2_move, 'e2e4');
    assert.equal(entry.A3_move, 'e2e4');

    assert.equal(
      entry.hasCdbCoverage,
      false
    );
  }
);

/*
 * =====================================================
 * 27. BROWSER UMD / LAZY GLOBAL RESOLUTION
 * =====================================================
 */
test(
  'browser UMD global works without require, module, network or storage',
  () => {
    const arbitrationSource = readFileSync(
      new URL(
        '../public/chess-lab/js/8zc-adaptive-arbitration.js',
        import.meta.url
      ),
      'utf8'
    );

    const shadowSource = readFileSync(
      new URL(
        '../public/chess-lab/js/8zc-shadow-arbitration.js',
        import.meta.url
      ),
      'utf8'
    );

    const context = {
      fetch() {
        throw new Error(
          'network access forbidden in shadow mode'
        );
      },

      setTimeout() {
        throw new Error(
          'timers forbidden in shadow mode'
        );
      },

      setInterval() {
        throw new Error(
          'timers forbidden in shadow mode'
        );
      },

      localStorage: {
        setItem() {
          throw new Error(
            'persistent writes forbidden in shadow mode'
          );
        },

        getItem() {
          throw new Error(
            'persistent reads forbidden in shadow mode'
          );
        }
      }
    };

    /*
     * Load shadow before ChessArbitration.
     */
    runInNewContext(
      shadowSource,
      context
    );

    const browserShadow =
      context.ChessShadowArbitration;

    assert.ok(browserShadow);

    assert.equal(
      browserShadow.VERSION,
      VERSION
    );

    assert.equal(
      browserShadow.observePosition(
        sharpInput()
      ),
      null
    );

    assert.equal(
      browserShadow.getSummary().count,
      0
    );

    /*
     * Load the existing arbitration module later.
     *
     * The same default observer must now work.
     */
    runInNewContext(
      arbitrationSource,
      context
    );

    assert.ok(context.ChessArbitration);

    const browserEntry =
      browserShadow.observePosition(
        sharpInput()
      );

    assert.ok(browserEntry);

    assert.equal(
      browserEntry.A0_move,
      'f3g5'
    );

    assert.equal(
      browserEntry.A3_move,
      'd2d3'
    );

    assert.equal(
      browserEntry.secondaryBudgetMs,
      624
    );

    /*
     * Convert cross-realm objects into local objects
     * before strict structural equality.
     */
    const nodeObserver = newObserver();

    const nodeEntry = nodeObserver.observePosition(
      sharpInput()
    );

    assert.deepEqual(
      clone(browserEntry),
      nodeEntry
    );

    assert.deepEqual(
      clone(browserShadow.getSummary()),
      nodeObserver.getSummary()
    );

    browserShadow.reset();

    assert.equal(
      browserShadow.getSummary().count,
      0
    );
  }
);
