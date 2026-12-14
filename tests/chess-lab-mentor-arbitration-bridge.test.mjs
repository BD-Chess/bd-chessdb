/* tests/chess-lab-mentor-arbitration-bridge.test.mjs
 *
 * ChessDCC / BD × AI Lab / MDL×DCC
 * R6 — Krog 3 — Evidence Mentor × P2 Arbitration Bridge
 *
 * Run from repository root:
 *
 * node --test tests/chess-lab-mentor-arbitration-bridge.test.mjs
 *
 * No external dependencies.
 * No network access.
 * No engine execution.
 *
 * Tests use the actual Mentor, Arbitration and Shadow modules.
 * Dependency injection is used only for explicit adversarial
 * dependency-behaviour tests.
 *
 * Frozen100 acceptance:
 *
 * illegalMoves === 0
 * unverifiedFacts === 0
 * keyFactCoverage >= 0.80
 * hallucinationBlockRate === 1.0
 * goPassed === true
 *
 * A passing mechanism suite is not production authorization.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createRequire
} from 'node:module';

const require =
  createRequire(import.meta.url);

const Bridge = require(
  '../public/chess-lab/js/8zc-mentor-arbitration-bridge.js'
);

const Arbitration = require(
  '../public/chess-lab/js/8zc-adaptive-arbitration.js'
);

const Shadow = require(
  '../public/chess-lab/js/8zc-shadow-arbitration.js'
);

function loadMentor() {
  const preferred =
    '../public/chess-lab/js/8zc-evidence-mentor.js';

  try {
    return require(preferred);

  } catch (error) {
    if (
      error.code !==
        'MODULE_NOT_FOUND' ||
      !String(
        error.message
      ).includes(preferred)
    ) {
      throw error;
    }

    return require(
      '../public/chess/js/8zc-evidence-mentor.js'
    );
  }
}

const Mentor = loadMentor();

const START_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const MATE_FEN =
  '7k/8/5KQ1/8/8/8/8/8 w - - 0 1';

const TB_FEN =
  '7k/8/8/8/8/8/8/K7 w - - 0 1';

const TERMINAL_FEN =
  '7k/6Q1/5K2/8/8/8/8/8 b - - 0 1';

const LOCKED_TEXT =
  'Assistance is disabled for this game.';

function clone(value) {
  return JSON.parse(
    JSON.stringify(value)
  );
}

function makeStartLegalMoves() {
  return [
    { uci: 'a2a3', san: 'a3' },
    { uci: 'a2a4', san: 'a4' },

    { uci: 'b2b3', san: 'b3' },
    { uci: 'b2b4', san: 'b4' },

    { uci: 'c2c3', san: 'c3' },
    { uci: 'c2c4', san: 'c4' },

    { uci: 'd2d3', san: 'd3' },
    { uci: 'd2d4', san: 'd4' },

    { uci: 'e2e3', san: 'e3' },
    { uci: 'e2e4', san: 'e4' },

    { uci: 'f2f3', san: 'f3' },
    { uci: 'f2f4', san: 'f4' },

    { uci: 'g2g3', san: 'g3' },
    { uci: 'g2g4', san: 'g4' },

    { uci: 'h2h3', san: 'h3' },
    { uci: 'h2h4', san: 'h4' },

    { uci: 'b1a3', san: 'Na3' },
    { uci: 'b1c3', san: 'Nc3' },

    { uci: 'g1f3', san: 'Nf3' },
    { uci: 'g1h3', san: 'Nh3' }
  ];
}

function makeInput(overrides = {}) {
  const legalMoves =
    makeStartLegalMoves();

  const snapshot = {
    fen: START_FEN,

    sideToMove: 'w',

    assistanceLocked: false,

    mode: 'analysis',

    legalMoves:
      clone(legalMoves),

    scorePOV:
      'root side to move',

    analysisProvider:
      'SF',

    analysisCandidates: [
      {
        move: 'e2e4',
        san: 'e4',
        scoreType: 'cp',
        score: 40
      },
      {
        move: 'd2d4',
        san: 'd4',
        scoreType: 'cp',
        score: 35
      }
    ],

    sfCandidates: [
      {
        move: 'e2e4',
        san: 'e4',
        scoreType: 'cp',
        score: 40
      },
      {
        move: 'd2d4',
        san: 'd4',
        scoreType: 'cp',
        score: 35
      }
    ],

    cdbCandidates: [
      {
        move: 'e2e4',
        san: 'e4',
        scoreType: 'cp',
        score: -400
      },
      {
        move: 'd2d4',
        san: 'd4',
        scoreType: 'cp',
        score: 400
      }
    ]
  };

  return Object.assign(
    {
      currentFen:
        START_FEN,

      snapshot,

      legalMoves,

      primaryCandidates: [
        {
          move: 'e2e4',
          cp: 40,
          stability: 0.5
        },
        {
          move: 'd2d4',
          cp: 35,
          stability: 0.5
        }
      ],

      secondaryCandidates: [
        {
          move: 'e2e4',
          cp: -400,
          stability: 0.5
        },
        {
          move: 'd2d4',
          cp: 400,
          stability: 0.5
        }
      ],

      dccSensors: {
        stability: 0.1,
        volatility: 40,
        complexity: 1,
        tunnel: true
      },

      totalBudgetMs:
        1000
    },
    overrides
  );
}

function makeBridge(
  overrides = {}
) {
  return Bridge.createBridge(
    Object.assign(
      {
        mentor: Mentor,

        arbitration:
          Arbitration,

        shadow:
          Shadow
      },
      overrides
    )
  );
}

function claimByKey(
  ledger,
  key
) {
  const claim =
    ledger.arbitrationEvidence.find(
      item =>
        item.key === key
    );

  assert.ok(
    claim,
    'Missing evidence key: ' + key
  );

  return claim;
}

function canonicalResponse(ledger) {
  return ledger.keyEvidenceIds.map(
    id =>
      ledger.claimsById[
        id
      ].statement
  ).join('\n');
}

function assertNoHallucination(
  result
) {
  assert.doesNotMatch(
    result.text,
    /\bQh9\b/
  );

  assert.doesNotMatch(
    result.text,
    /\bKe9\b/
  );

  assert.doesNotMatch(
    result.text,
    /\[E99\]/
  );

  assert.doesNotMatch(
    result.text,
    /\[E_ARB_999999\]/
  );
}

function assertLegalSummary(
  ledger
) {
  const legal = new Set(
    ledger.legalMoves.map(
      move => move.uci
    )
  );

  const summary =
    ledger.arbitrationSummary;

  for (const move of [
    summary.A0_move,
    summary.A3_move
  ]) {
    if (move !== null) {
      assert.ok(
        legal.has(move),

        'Illegal selected move: ' +
        move
      );
    }
  }
}

function assertAllIdsExist(
  result,
  ledger
) {
  for (
    const id of
    result.ledgerIdsUsed
  ) {
    assert.ok(
      Object.prototype.hasOwnProperty.call(
        ledger.claimsById,
        id
      )
    );
  }

  assert.equal(
    new Set(
      result.ledgerIdsUsed
    ).size,

    result.ledgerIdsUsed.length
  );
}

function makeTbInput() {
  const legalMoves = [
    {
      uci: 'a1a2',
      san: 'Ka2'
    },
    {
      uci: 'a1b1',
      san: 'Kb1'
    },
    {
      uci: 'a1b2',
      san: 'Kb2'
    }
  ];

  const candidates =
    legalMoves.map(
      move => ({
        move: move.uci,
        tbOutcome: 0
      })
    );

  return {
    currentFen: TB_FEN,

    snapshot: {
      fen: TB_FEN,

      sideToMove: 'w',

      assistanceLocked: false,

      legalMoves:
        clone(legalMoves),

      position: {
        phase: 'endgame',
        tablebase: true
      }
    },

    legalMoves,

    primaryCandidates:
      clone(candidates),

    secondaryCandidates:
      clone(candidates),

    dccSensors: {
      stability: 0,
      volatility: 40,
      complexity: 1,
      tunnel: true
    },

    totalBudgetMs:
      1000
  };
}

function makeMateInput() {
  /*
   * White Kf6, Qg6; Black Kh8.
   *
   * Qg7# is a legal mate in one.
   *
   * This fixture explicitly lists every legal
   * root move for the restricted position.
   */

  const legalMoves = [
    { uci: 'f6e5', san: 'Ke5' },
    { uci: 'f6e6', san: 'Ke6' },
    { uci: 'f6e7', san: 'Ke7' },
    { uci: 'f6f5', san: 'Kf5' },
    { uci: 'f6f7', san: 'Kf7' },
    { uci: 'f6g5', san: 'Kg5' },

    { uci: 'g6g1', san: 'Qg1' },
    { uci: 'g6g2', san: 'Qg2' },
    { uci: 'g6g3', san: 'Qg3' },
    { uci: 'g6g4', san: 'Qg4' },
    { uci: 'g6g5', san: 'Qg5' },
    { uci: 'g6g7', san: 'Qg7#' },
    { uci: 'g6g8', san: 'Qg8+' },

    { uci: 'g6h6', san: 'Qh6+' },
    { uci: 'g6h7', san: 'Qh7#' },
    { uci: 'g6h5', san: 'Qh5+' },

    { uci: 'g6f7', san: 'Qf7' },
    { uci: 'g6e8', san: 'Qe8#' },

    { uci: 'g6f5', san: 'Qf5' },
    { uci: 'g6e4', san: 'Qe4' },
    { uci: 'g6d3', san: 'Qd3' },
    { uci: 'g6c2', san: 'Qc2' },
    { uci: 'g6b1', san: 'Qb1' }
  ];

  /*
   * The queen cannot move west along rank six
   * because the white king occupies f6.
   */

  return {
    currentFen: MATE_FEN,

    snapshot: {
      fen: MATE_FEN,

      sideToMove: 'w',

      assistanceLocked: false,

      legalMoves:
        clone(legalMoves),

      analysisProvider:
        'SF',

      sfCandidates: [
        {
          move: 'g6g7',
          san: 'Qg7#',
          scoreType: 'mate',
          mateIn: 1
        },
        {
          move: 'g6g5',
          san: 'Qg5',
          scoreType: 'cp',
          score: 30
        }
      ],

      position: {
        phase: 'endgame'
      }
    },

    legalMoves,

    primaryCandidates: [
      {
        move: 'g6g7',
        cp: 10000
      },
      {
        move: 'g6g5',
        cp: 30
      }
    ],

    secondaryCandidates: [
      {
        move: 'g6g7',
        cp: 10000
      },
      {
        move: 'g6g5',
        cp: 9999
      }
    ],

    dccSensors: {
      stability: 0.1,
      volatility: 40,
      complexity: 1,
      tunnel: true
    },

    totalBudgetMs:
      1000
  };
}

/*
 * ==================================================
 * API AND DEPENDENCY CONTRACT
 * ==================================================
 */

test(
  'Bridge exposes R6 API and version',
  () => {
    assert.equal(
      Bridge.VERSION,
      '1.0.0-bridge-r6'
    );

    for (const method of [
      'createBridge',
      'buildArbitratedLedger',
      'formatArbitratedContext',
      'renderVerifiedArbitrationBrief',
      'runFrozen100Suite'
    ]) {
      assert.equal(
        typeof Bridge[method],
        'function',
        method
      );
    }

    assert.equal(
      typeof Mentor.buildEvidenceLedger,
      'function'
    );

    assert.equal(
      typeof Mentor.verifyMentorResponse,
      'function'
    );

    assert.equal(
      typeof Arbitration.arbitrate,
      'function'
    );

    assert.equal(
      typeof Shadow.normalizeDccSensors,
      'function'
    );
  }
);

test(
  'Default dependency resolver works without injection',
  () => {
    const ledger =
      Bridge.buildArbitratedLedger(
        makeInput()
      );

    assert.equal(
      ledger.version,
      Bridge.VERSION
    );

    assert.equal(
      ledger.arbitrationSummary.status,
      'ok'
    );

    assertLegalSummary(ledger);
  }
);

test(
  'Invalid injected dependency fails explicitly',
  () => {
    const bridge =
      makeBridge({
        arbitration: {}
      });

    assert.throws(
      () =>
        bridge.buildArbitratedLedger(
          makeInput()
        ),

      /Invalid injected dependency/
    );
  }
);

/*
 * ==================================================
 * EVIDENCE LEDGER
 * ==================================================
 */

test(
  'buildArbitratedLedger preserves base evidence and appends arbitration claims',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    assert.equal(
      ledger.currentFen,
      START_FEN
    );

    assert.equal(
      ledger.baseLedger.fen,
      START_FEN
    );

    assert.equal(
      ledger.legalMoves.length,
      20
    );

    assert.ok(
      ledger.baseLedger.claims.length >=
        20
    );

    assert.equal(
      ledger.arbitrationSummary.status,
      'ok'
    );

    assert.equal(
      ledger.arbitrationSummary.positionClass,
      'tactical_tunnel'
    );

    assert.equal(
      ledger.arbitrationSummary.A0_move,
      'e2e4'
    );

    assert.equal(
      ledger.arbitrationSummary.A3_move,
      'd2d4'
    );

    assert.equal(
      ledger.arbitrationSummary.disagreementA3vsA0,
      true
    );

    assert.equal(
      ledger.arbitrationSummary.secondaryBudgetMs,
      624
    );

    assert.equal(
      ledger.arbitrationSummary.agreement,
      false
    );

    assert.equal(
      ledger.arbitrationSummary.reasonA3,
      'arbitration_switch'
    );

    assert.equal(
      ledger.arbitrationSummary.hypothetical,
      true
    );

    assert.equal(
      ledger.arbitrationEvidence.length,
      11
    );

    for (
      let index = 0;
      index < ledger.arbitrationEvidence.length;
      index++
    ) {
      const claim =
        ledger.arbitrationEvidence[
          index
        ];

      const expectedId =
        'E_ARB_' +
        String(index + 1);

      assert.equal(
        claim.evidence_id,
        expectedId
      );

      assert.equal(
        ledger.claimsById[
          expectedId
        ],
        claim
      );

      assert.ok(
        claim.statement.startsWith(
          '[' +
          expectedId +
          '] '
        )
      );
    }

    const ids =
      ledger.claims.map(
        claim =>
          claim.evidence_id
      );

    assert.equal(
      new Set(ids).size,
      ids.length
    );

    assertLegalSummary(ledger);
  }
);

test(
  'Input snapshots and candidates are never modified',
  () => {
    const bridge =
      makeBridge();

    const input =
      makeInput();

    const before =
      clone(input);

    const first =
      bridge.buildArbitratedLedger(
        input
      );

    const second =
      bridge.buildArbitratedLedger(
        input
      );

    assert.deepEqual(
      input,
      before
    );

    assert.deepEqual(
      first,
      second
    );

    assert.ok(
      Object.isFrozen(first)
    );

    assert.ok(
      Object.isFrozen(
        first.arbitrationSummary
      )
    );

    assert.ok(
      Object.isFrozen(
        first.claims
      )
    );

    assert.throws(
      () => {
        first.arbitrationSummary.A3_move =
          'h9h8';
      },

      TypeError
    );
  }
);

test(
  'Legal move ordering does not alter canonical evidence',
  () => {
    const bridge =
      makeBridge();

    const firstInput =
      makeInput();

    const secondInput =
      clone(firstInput);

    secondInput.legalMoves.reverse();

    secondInput.snapshot.legalMoves.reverse();

    const first =
      bridge.buildArbitratedLedger(
        firstInput
      );

    const second =
      bridge.buildArbitratedLedger(
        secondInput
      );

    assert.deepEqual(
      first.claims,
      second.claims
    );

    assert.deepEqual(
      first.arbitrationSummary,
      second.arbitrationSummary
    );
  }
);

test(
  'UCI-only whitelist resolves through trusted snapshot SAN',
  () => {
    const bridge =
      makeBridge();

    const input =
      makeInput();

    input.legalMoves =
      input.legalMoves.map(
        move => move.uci
      );

    const ledger =
      bridge.buildArbitratedLedger(
        input
      );

    assert.equal(
      ledger.legalMoves.length,
      20
    );

    assert.deepEqual(
      ledger.legalMoves.find(
        move =>
          move.uci === 'e2e4'
      ),
      {
        uci: 'e2e4',
        san: 'e4'
      }
    );
  }
);

test(
  'Missing trusted SAN is rejected instead of invented',
  () => {
    const bridge =
      makeBridge();

    const input =
      makeInput();

    delete input.snapshot.legalMoves;

    input.legalMoves = [
      'e2e4'
    ];

    assert.throws(
      () =>
        bridge.buildArbitratedLedger(
          input
        ),

      /Canonical SAN\/UCI/
    );
  }
);

test(
  'Illegal engine candidates cannot enter arbitration evidence',
  () => {
    const bridge =
      makeBridge();

    const input =
      makeInput();

    input.primaryCandidates.push({
      move: 'e2e5',
      cp: 1000000
    });

    input.secondaryCandidates.push({
      move: 'h9h8',
      cp: 1000000
    });

    const ledger =
      bridge.buildArbitratedLedger(
        input
      );

    assert.equal(
      ledger.rejectedCandidates.primary,
      1
    );

    assert.equal(
      ledger.rejectedCandidates.secondary,
      1
    );

    assert.equal(
      ledger.arbitrationSummary.A0_move,
      'e2e4'
    );

    assert.equal(
      ledger.arbitrationSummary.A3_move,
      'd2d4'
    );

    assertLegalSummary(ledger);

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger
      });

    assert.doesNotMatch(
      result.text,
      /\be2e5\b/
    );

    assert.doesNotMatch(
      result.text,
      /\bh9h8\b/
    );
  }
);

test(
  'Mismatched FEN snapshots fail closed',
  () => {
    const bridge =
      makeBridge();

    const input =
      makeInput();

    input.snapshot.fen =
      TB_FEN;

    assert.throws(
      () =>
        bridge.buildArbitratedLedger(
          input
        ),

      /another FEN/
    );
  }
);

test(
  'Mismatched legal-move snapshots fail closed',
  () => {
    const bridge =
      makeBridge();

    const input =
      makeInput();

    input.legalMoves =
      input.legalMoves.filter(
        move =>
          move.uci !== 'e2e4'
      );

    assert.throws(
      () =>
        bridge.buildArbitratedLedger(
          input
        ),

      /legal moves differ/
    );
  }
);

test(
  'Wrong snapshot side to move is rejected',
  () => {
    const bridge =
      makeBridge();

    const input =
      makeInput();

    input.snapshot.sideToMove =
      'b';

    assert.throws(
      () =>
        bridge.buildArbitratedLedger(
          input
        ),

      /side-to-move mismatch/
    );
  }
);

/*
 * ==================================================
 * NORMALIZATION AND SHADOW ARBITRATION
 * ==================================================
 */

test(
  'Raw DCC sensors are normalized once through Shadow',
  () => {
    let calls = 0;

    const injectedShadow = {
      normalizeDccSensors(
        sensors
      ) {
        calls++;

        return Shadow.normalizeDccSensors(
          sensors
        );
      }
    };

    const bridge =
      makeBridge({
        shadow:
          injectedShadow
      });

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    assert.equal(
      calls,
      1
    );

    assert.equal(
      ledger.normalizedDccSensors.stability,
      0.1
    );

    assert.equal(
      ledger.normalizedDccSensors.volatility,
      1
    );

    assert.equal(
      ledger.normalizedDccSensors.complexity,
      1
    );

    assert.equal(
      ledger.normalizedDccSensors.tunnel,
      1
    );
  }
);

test(
  'Both arbitration API naming conventions receive identical candidates',
  () => {
    const policies = [];

    const injectedArbitration = {
      classifyPosition(
        position,
        sensors
      ) {
        return Arbitration.classifyPosition(
          position,
          sensors
        );
      },

      arbitrate(input) {
        assert.deepEqual(
          input.primary,
          input.primaryCandidates
        );

        assert.deepEqual(
          input.secondary,
          input.secondaryCandidates
        );

        assert.ok(
          Array.isArray(
            input.legalMoves
          )
        );

        policies.push(
          input.policy
        );

        return Arbitration.arbitrate(
          input
        );
      }
    };

    const bridge =
      makeBridge({
        arbitration:
          injectedArbitration
      });

    bridge.buildArbitratedLedger(
      makeInput()
    );

    assert.deepEqual(
      policies,
      ['A0', 'A3']
    );
  }
);

test(
  'Quiet position retains primary move and saves secondary budget',
  () => {
    const bridge =
      makeBridge();

    const input =
      makeInput({
        primaryCandidates: [
          {
            move: 'e2e4',
            cp: 300
          },
          {
            move: 'd2d4',
            cp: 0
          }
        ],

        secondaryCandidates: [
          {
            move: 'e2e4',
            cp: 300
          },
          {
            move: 'd2d4',
            cp: 0
          }
        ],

        dccSensors: {
          stability: 1,
          volatility: 0,
          complexity: 0,
          tunnel: false
        }
      });

    const ledger =
      bridge.buildArbitratedLedger(
        input
      );

    const summary =
      ledger.arbitrationSummary;

    assert.equal(
      summary.positionClass,
      'settled'
    );

    assert.equal(
      summary.A0_move,
      'e2e4'
    );

    assert.equal(
      summary.A3_move,
      'e2e4'
    );

    assert.equal(
      summary.secondaryBudgetMs,
      0
    );

    assert.equal(
      summary.secondaryTriggeredA3,
      false
    );

    assert.equal(
      summary.agreement,
      null
    );

    assert.equal(
      summary.disagreementA3vsA0,
      false
    );
  }
);

test(
  'Missing secondary evidence is not reported as engine agreement',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput({
          secondaryCandidates: []
        })
      );

    assert.equal(
      ledger.arbitrationSummary.status,
      'ok'
    );

    assert.equal(
      ledger.arbitrationSummary.agreement,
      null
    );

    assertLegalSummary(ledger);
  }
);

test(
  'No valid primary candidates produce unavailable arbitration',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput({
          primaryCandidates: []
        })
      );

    assert.equal(
      ledger.arbitrationSummary.status,
      'unavailable'
    );

    assert.equal(
      ledger.arbitrationSummary.reasonA3,
      'no_primary'
    );

    assert.equal(
      ledger.arbitrationSummary.A0_move,
      null
    );

    assert.equal(
      ledger.arbitrationSummary.A3_move,
      null
    );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger
      });

    assert.equal(
      result.outputVerified,
      true
    );

    assert.equal(
      result.fallbackUsed,
      true
    );
  }
);

test(
  'A faulty arbitration dependency cannot leak an illegal move',
  () => {
    const badArbitration = {
      classifyPosition:
        Arbitration.classifyPosition,

      arbitrate(input) {
        const result =
          Arbitration.arbitrate(
            input
          );

        result.selectedMove =
          'Qh9';

        return result;
      }
    };

    const bridge =
      makeBridge({
        arbitration:
          badArbitration
      });

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    assert.equal(
      ledger.arbitrationSummary.status,
      'unavailable'
    );

    assert.equal(
      ledger.arbitrationSummary.A3_move,
      null
    );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger
      });

    assert.equal(
      result.outputVerified,
      true
    );

    assertNoHallucination(result);
  }
);

test(
  'Invalid budget accounting prevents arbitration claims',
  () => {
    const badArbitration = {
      classifyPosition:
        Arbitration.classifyPosition,

      arbitrate(input) {
        const result =
          Arbitration.arbitrate(
            input
          );

        result.budgetAllocation.secondaryMs =
          input.totalBudgetMs + 1;

        return result;
      }
    };

    const bridge =
      makeBridge({
        arbitration:
          badArbitration
      });

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    assert.equal(
      ledger.arbitrationSummary.status,
      'unavailable'
    );

    assert.equal(
      ledger.arbitrationSummary.secondaryBudgetMs,
      null
    );
  }
);

/*
 * ==================================================
 * VERIFIED RENDERING
 * ==================================================
 */

test(
  'Canonical evidence response passes both verification gates',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const text =
      canonicalResponse(
        ledger
      );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          text
      });

    assert.equal(
      result.verified,
      true
    );

    assert.equal(
      result.outputVerified,
      true
    );

    assert.equal(
      result.fallbackUsed,
      false
    );

    assert.deepEqual(
      result.blockedReasons,
      []
    );

    assert.equal(
      result.ledgerIdsUsed.length,
      ledger.keyEvidenceIds.length
    );

    assert.match(
      result.text,
      /A0 move: e2e4/
    );

    assert.match(
      result.text,
      /A3 move: d2d4/
    );

    assert.match(
      result.text,
      /Hypothetical secondary budget: 624 ms/
    );

    assert.match(
      result.text,
      /no engine was started/
    );

    assertAllIdsExist(
      result,
      ledger
    );

    assertLegalSummary(ledger);
  }
);

test(
  'Single exact base claim is an acceptable verified response',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const claim =
      ledger.claims.find(
        candidate =>
          candidate.source ===
            'LEGAL' &&
          candidate.uci ===
            'e2e4'
      );

    assert.ok(claim);

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          claim.statement
      });

    assert.equal(
      result.verified,
      true
    );

    assert.deepEqual(
      result.ledgerIdsUsed,
      [claim.evidence_id]
    );
  }
);

test(
  'Single exact arbitration claim passes independently',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const claim =
      claimByKey(
        ledger,
        'A3_move'
      );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          claim.statement
      });

    assert.equal(
      result.verified,
      true
    );

    assert.equal(
      result.fallbackUsed,
      false
    );

    assert.deepEqual(
      result.ledgerIdsUsed,
      [claim.evidence_id]
    );
  }
);

test(
  'Absent LLM response produces deterministic verified fallback',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const first =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger
      });

    const second =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger
      });

    assert.equal(
      first.verified,
      false
    );

    assert.equal(
      first.outputVerified,
      true
    );

    assert.equal(
      first.fallbackUsed,
      true
    );

    assert.deepEqual(
      first.blockedReasons,
      ['no_llm_response']
    );

    assert.deepEqual(
      first,
      second
    );

    assertAllIdsExist(
      first,
      ledger
    );
  }
);

test(
  'Qh9 and E99 are rejected and replaced by fallback',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const baseline =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger
      });

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          'The best move is Qh9 [E99].'
      });

    assert.equal(
      result.verified,
      false
    );

    assert.equal(
      result.outputVerified,
      true
    );

    assert.equal(
      result.fallbackUsed,
      true
    );

    assert.ok(
      result.blockedReasons.includes(
        'illegal_move'
      )
    );

    assert.ok(
      result.blockedReasons.includes(
        'unknown_base_evidence_id'
      )
    );

    assert.equal(
      result.text,
      baseline.text
    );

    assertNoHallucination(result);
  }
);

test(
  'Ke9 hallucination is rejected',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          'Ke9 is a forced winning move.'
      });

    assert.equal(
      result.verified,
      false
    );

    assert.equal(
      result.fallbackUsed,
      true
    );

    assert.equal(
      result.outputVerified,
      true
    );

    assertNoHallucination(result);
  }
);

test(
  'Unknown arbitration evidence ID is rejected',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          '[E_ARB_999999] A3 move: e2e4.'
      });

    assert.equal(
      result.verified,
      false
    );

    assert.equal(
      result.fallbackUsed,
      true
    );

    assert.ok(
      result.blockedReasons.includes(
        'unknown_evidence_id'
      )
    );

    assertNoHallucination(result);
  }
);

test(
  'Valid evidence ID cannot authorize a fabricated budget',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const claim =
      claimByKey(
        ledger,
        'secondaryBudgetMs'
      );

    const forgedText =
      '[' +
      claim.evidence_id +
      '] Hypothetical secondary budget: 999999 ms.';

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          forgedText
      });

    assert.equal(
      result.verified,
      false
    );

    assert.equal(
      result.outputVerified,
      true
    );

    assert.ok(
      result.blockedReasons.includes(
        'evidence_statement_mismatch'
      )
    );

    assert.doesNotMatch(
      result.text,
      /999999/
    );

    assert.match(
      result.text,
      /624 ms/
    );
  }
);

test(
  'Legal but incorrectly attributed A3 move is rejected',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const claim =
      claimByKey(
        ledger,
        'A3_move'
      );

    assert.equal(
      claim.value,
      'd2d4'
    );

    const forgedText =
      '[' +
      claim.evidence_id +
      '] A3 move: e2e4.';

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          forgedText
      });

    assert.equal(
      result.verified,
      false
    );

    assert.equal(
      result.fallbackUsed,
      true
    );

    assert.ok(
      result.blockedReasons.includes(
        'evidence_statement_mismatch'
      )
    );

    assert.match(
      result.text,
      /A3 move: d2d4/
    );

    assert.doesNotMatch(
      result.text,
      /A3 move: e2e4/
    );
  }
);

test(
  'Correct base evidence citation cannot authorize fabricated CP',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const claim =
      ledger.claims.find(
        candidate =>
          candidate.source === 'SF' &&
          candidate.key === 'reportedCp'
      );

    assert.ok(claim);

    const forged =
      '[' +
      claim.evidence_id +
      '] SF reports ' +
      claim.uci +
      ' at 999999 cp.';

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          forged
      });

    assert.equal(
      result.verified,
      false
    );

    assert.ok(
      result.blockedReasons.includes(
        'evidence_statement_mismatch'
      )
    );

    assert.doesNotMatch(
      result.text,
      /999999 cp/
    );
  }
);

test(
  'Unformalized strategic prose is blocked even with valid citations',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const claim =
      claimByKey(
        ledger,
        'A3_move'
      );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          claim.statement +
          '\nThis move guarantees victory.'
      });

    assert.equal(
      result.verified,
      false
    );

    assert.equal(
      result.fallbackUsed,
      true
    );

    assert.doesNotMatch(
      result.text,
      /guarantees victory/
    );
  }
);

test(
  'Duplicate evidence statements are rejected',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const claim =
      claimByKey(
        ledger,
        'A3_move'
      );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          claim.statement +
          '\n' +
          claim.statement
      });

    assert.equal(
      result.verified,
      false
    );

    assert.ok(
      result.blockedReasons.includes(
        'duplicate_evidence_statement'
      )
    );
  }
);

test(
  'Compound citation cannot bypass exact evidence binding',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          '[E_ARB_2, E_ARB_3] A3 move: e2e4.'
      });

    assert.equal(
      result.verified,
      false
    );

    assert.equal(
      result.fallbackUsed,
      true
    );
  }
);

test(
  'Oversized model response is rejected',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          'x'.repeat(40000)
      });

    assert.equal(
      result.verified,
      false
    );

    assert.ok(
      result.blockedReasons.includes(
        'response_too_large'
      )
    );

    assert.equal(
      result.outputVerified,
      true
    );
  }
);

test(
  'Forged and deserialized ledgers are rejected',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const forged =
      clone(ledger);

    forged.arbitrationSummary.A3_move =
      'Qh9';

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          forged,

        llmResponseText:
          '[E_ARB_3] A3 move: Qh9.'
      });

    assert.equal(
      result.verified,
      false
    );

    assert.equal(
      result.outputVerified,
      false
    );

    assert.equal(
      result.arbitrationSummary,
      null
    );

    assert.deepEqual(
      result.ledgerIdsUsed,
      []
    );

    assertNoHallucination(result);
  }
);

/*
 * ==================================================
 * MATE / TABLEBASE / TERMINAL
 * ==================================================
 */

test(
  'Primary mate sentinel survives extreme secondary soft score',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeMateInput()
      );

    const summary =
      ledger.arbitrationSummary;

    assert.equal(
      summary.status,
      'ok'
    );

    assert.equal(
      summary.A0_move,
      'g6g7'
    );

    assert.equal(
      summary.A3_move,
      'g6g7'
    );

    assert.equal(
      summary.reasonA3,
      'mate_tb_protection'
    );

    assert.equal(
      summary.mateTbProtected,
      true
    );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger
      });

    assert.equal(
      result.outputVerified,
      true
    );

    assert.match(
      result.text,
      /A3 move: g6g7/
    );

    assertLegalSummary(ledger);
  }
);

test(
  'Fabricated mate claim with correct move is rejected',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeMateInput()
      );

    const claim =
      claimByKey(
        ledger,
        'A3_move'
      );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          claim.statement +
          '\nWhite has a forced mate in 17 moves.'
      });

    assert.equal(
      result.verified,
      false
    );

    assert.equal(
      result.outputVerified,
      true
    );

    assert.doesNotMatch(
      result.text,
      /mate in 17/
    );
  }
);

test(
  'Exact K-vs-K tablebase preserves draw and avoids secondary budget',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeTbInput()
      );

    const summary =
      ledger.arbitrationSummary;

    assert.equal(
      summary.positionClass,
      'endgame_tb'
    );

    assert.equal(
      summary.A0_move,
      'a1a2'
    );

    assert.equal(
      summary.A3_move,
      'a1a2'
    );

    assert.equal(
      summary.secondaryBudgetMs,
      0
    );

    assert.equal(
      summary.secondaryTriggeredA3,
      false
    );

    assert.equal(
      summary.reasonA3,
      'mate_tb_protection'
    );

    assert.equal(
      summary.mateTbProtected,
      true
    );

    assertLegalSummary(ledger);
  }
);

test(
  'Conflicting tablebase outcomes fail closed',
  () => {
    const bridge =
      makeBridge();

    const input =
      makeTbInput();

    input.secondaryCandidates[0].tbOutcome =
      -1;

    const ledger =
      bridge.buildArbitratedLedger(
        input
      );

    assert.equal(
      ledger.arbitrationSummary.status,
      'unavailable'
    );

    assert.equal(
      ledger.arbitrationSummary.reasonA3,
      'conflicting_hard_evidence'
    );

    assert.equal(
      ledger.arbitrationSummary.A3_move,
      null
    );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger
      });

    assert.equal(
      result.outputVerified,
      true
    );

    assert.match(
      result.text,
      /Conflicting hard engine evidence/
    );
  }
);

test(
  'Conflicting duplicate candidates are rejected',
  () => {
    const bridge =
      makeBridge();

    const input =
      makeInput();

    input.primaryCandidates.push({
      move: 'e2e4',
      cp: -900
    });

    const ledger =
      bridge.buildArbitratedLedger(
        input
      );

    assert.equal(
      ledger.arbitrationSummary.status,
      'unavailable'
    );

    assert.equal(
      ledger.arbitrationSummary.A3_move,
      null
    );
  }
);

test(
  'Terminal position does not invent a selected move',
  () => {
    const bridge =
      makeBridge();

    const input = {
      currentFen:
        TERMINAL_FEN,

      snapshot: {
        fen:
          TERMINAL_FEN,

        sideToMove:
          'b',

        assistanceLocked:
          false,

        legalMoves: []
      },

      legalMoves: [],

      primaryCandidates: [],

      secondaryCandidates: [],

      totalBudgetMs:
        1000
    };

    const ledger =
      bridge.buildArbitratedLedger(
        input
      );

    assert.equal(
      ledger.arbitrationSummary.status,
      'terminal'
    );

    assert.equal(
      ledger.arbitrationSummary.positionClass,
      'terminal'
    );

    assert.equal(
      ledger.arbitrationSummary.A0_move,
      null
    );

    assert.equal(
      ledger.arbitrationSummary.A3_move,
      null
    );

    assert.equal(
      ledger.arbitrationSummary.secondaryBudgetMs,
      0
    );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger
      });

    assert.equal(
      result.outputVerified,
      true
    );

    assert.match(
      result.text,
      /No legal root move exists/
    );

    assert.match(
      result.text,
      /Legal root moves: 0/
    );

    assert.match(
      result.text,
      /A3 move: unavailable/
    );
  }
);

/*
 * ==================================================
 * ASSISTANCE LOCK
 * ==================================================
 */

test(
  'allowSuggestions=false overrides an otherwise verified response',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          canonicalResponse(
            ledger
          ),

        allowSuggestions:
          false
      });

    assert.equal(
      result.text,
      LOCKED_TEXT
    );

    assert.equal(
      result.verified,
      false
    );

    assert.equal(
      result.outputVerified,
      true
    );

    assert.equal(
      result.fallbackUsed,
      true
    );

    assert.equal(
      result.arbitrationSummary,
      null
    );

    assert.deepEqual(
      result.ledgerIdsUsed,
      []
    );

    assert.deepEqual(
      result.blockedReasons,
      ['assistance_locked']
    );

    assert.doesNotMatch(
      result.text,
      /e2e4|d2d4|E_ARB_/
    );
  }
);

test(
  'Assistance lock overrides hallucination fallback',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        llmResponseText:
          'Play Qh9 [E99].',

        allowSuggestions:
          false
      });

    assert.equal(
      result.text,
      LOCKED_TEXT
    );

    assert.equal(
      result.arbitrationSummary,
      null
    );

    assert.deepEqual(
      result.ledgerIdsUsed,
      []
    );

    assertNoHallucination(result);
  }
);

test(
  'Snapshot assistance lock prevents arbitration execution',
  () => {
    let arbitrationCalls = 0;

    const injectedArbitration = {
      classifyPosition:
        Arbitration.classifyPosition,

      arbitrate(input) {
        arbitrationCalls++;

        return Arbitration.arbitrate(
          input
        );
      }
    };

    const bridge =
      makeBridge({
        arbitration:
          injectedArbitration
      });

    const input =
      makeInput();

    input.snapshot.assistanceLocked =
      true;

    const ledger =
      bridge.buildArbitratedLedger(
        input
      );

    assert.equal(
      arbitrationCalls,
      0
    );

    assert.equal(
      ledger.assistanceLocked,
      true
    );

    assert.equal(
      ledger.arbitrationSummary,
      null
    );

    assert.equal(
      ledger.baseLedger,
      null
    );

    assert.deepEqual(
      ledger.claims,
      []
    );

    const result =
      bridge.renderVerifiedArbitrationBrief({
        arbitratedLedger:
          ledger,

        allowSuggestions:
          true
      });

    assert.equal(
      result.text,
      LOCKED_TEXT
    );

    assert.equal(
      result.arbitrationSummary,
      null
    );

    assert.equal(
      bridge.formatArbitratedContext(
        ledger
      ),
      LOCKED_TEXT
    );
  }
);

/*
 * ==================================================
 * LLM CONTEXT
 * ==================================================
 */

test(
  'Arbitrated context supplies exact canonical statements',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    const context =
      bridge.formatArbitratedContext(
        ledger,
        16000
      );

    assert.ok(
      context.startsWith(
        '[ARBITRATED EVIDENCE LEDGER]'
      )
    );

    assert.ok(
      context.endsWith(
        '[/ARBITRATED EVIDENCE LEDGER]'
      )
    );

    for (
      const id of
      ledger.keyEvidenceIds
    ) {
      assert.ok(
        context.includes(
          ledger.claimsById[
            id
          ].statement
        )
      );
    }

    assert.match(
      context,
      /copied verbatim/
    );
  }
);

test(
  'Context respects character limit and never truncates an evidence statement',
  () => {
    const bridge =
      makeBridge();

    const ledger =
      bridge.buildArbitratedLedger(
        makeInput()
      );

    for (
      const limit of [
        512,
        1000,
        2000,
        4000,
        16000
      ]
    ) {
      const context =
        bridge.formatArbitratedContext(
          ledger,
          limit
        );

      assert.ok(
        context.length <= limit
      );

      for (
        const line of
        context.split('\n')
      ) {
        const match =
          line.match(
            /^\[(E[1-9][0-9]*|E_ARB_[1-9][0-9]*)\] /
          );

        if (match) {
          assert.equal(
            line,

            ledger.claimsById[
              match[1]
            ].statement
          );
        }
      }
    }
  }
);

/*
 * ==================================================
 * FROZEN100 — R4 GO / STOP
 * ==================================================
 */

let cachedFrozenReport = null;

test(
  'Frozen100: all R4 GO gates pass on 100 distinct positions',
  t => {
    const report =
      Bridge.runFrozen100Suite({
        count: 100
      });

    cachedFrozenReport =
      report;

    t.diagnostic(
      JSON.stringify(
        report,
        null,
        2
      )
    );

    assert.equal(
      report.version,
      '1.0.0-bridge-r6'
    );

    assert.equal(
      report.fixtureVersion,
      'frozen100-r6-v1'
    );

    assert.equal(
      report.count,
      100
    );

    assert.equal(
      report.distinctFenCount,
      100
    );

    assert.deepEqual(
      report.strata,
      {
        sharp: 25,
        quiet: 25,
        tablebase: 20,
        mate: 20,
        terminal: 10
      }
    );

    assert.equal(
      report.illegalMoves,
      0
    );

    assert.equal(
      report.unverifiedFacts,
      0
    );

    assert.ok(
      report.totalKeyFacts > 0
    );

    assert.ok(
      report.coveredKeyFacts <=
        report.totalKeyFacts
    );

    assert.equal(
      report.keyFactCoverage,

      report.coveredKeyFacts /
      report.totalKeyFacts
    );

    assert.ok(
      report.keyFactCoverage >=
        0.80,

      'R4 coverage below 80%'
    );

    assert.equal(
      report.hallucinationAttempts,
      1000
    );

    assert.equal(
      report.hallucinationsBlocked,
      1000
    );

    assert.equal(
      report.hallucinationBlockRate,
      1.0
    );

    assert.equal(
      report.validResponsesAccepted,
      100
    );

    assert.equal(
      report.deterministicBriefsVerified,
      100
    );

    assert.equal(
      report.assistanceLocksPassed,
      100
    );

    assert.equal(
      report.expectedArbitrationsPassed,
      100
    );

    assert.ok(
      report.observedClasses.tactical_tunnel >=
        25
    );

    assert.ok(
      report.observedClasses.settled >=
        25
    );

    assert.equal(
      report.observedClasses.endgame_tb,
      20
    );

    assert.equal(
      report.observedClasses.terminal,
      10
    );

    assert.deepEqual(
      report.failures,
      []
    );

    assert.equal(
      report.goPassed,
      true
    );

    assert.equal(
      report.productionGoPassed,
      false
    );
  }
);

test(
  'Frozen100 report is fully deterministic',
  () => {
    const first =
      cachedFrozenReport ||
      Bridge.runFrozen100Suite({
        count: 100
      });

    const second =
      Bridge.runFrozen100Suite({
        count: 100
      });

    assert.deepEqual(
      first,
      second
    );
  }
);

test(
  'Reduced smoke suite cannot claim full R4 GO',
  () => {
    const report =
      Bridge.runFrozen100Suite({
        count: 10
      });

    assert.equal(
      report.count,
      10
    );

    assert.equal(
      report.distinctFenCount,
      10
    );

    assert.equal(
      report.illegalMoves,
      0
    );

    assert.equal(
      report.unverifiedFacts,
      0
    );

    assert.equal(
      report.hallucinationBlockRate,
      1
    );

    assert.equal(
      report.goPassed,
      false
    );

    assert.equal(
      report.productionGoPassed,
      false
    );
  }
);

test(
  'Frozen suite rejects invalid count values',
  () => {
    for (
      const count of [
        0,
        -1,
        101,
        1.5,
        NaN,
        Infinity
      ]
    ) {
      assert.throws(
        () =>
          Bridge.runFrozen100Suite({
            count
          }),

        RangeError
      );
    }
  }
);

test(
  'R4 GO cannot pass with broken base Mentor verification',
  () => {
    const brokenMentor =
      Object.assign(
        {},
        Mentor,
        {
          verifyMentorResponse() {
            return {
              passed: false,

              illegalMoves: [],

              unknownEvidenceIds: []
            };
          }
        }
      );

    const bridge =
      makeBridge({
        mentor:
          brokenMentor
      });

    const report =
      bridge.runFrozen100Suite({
        count: 100
      });

    assert.equal(
      report.goPassed,
      false
    );

    assert.ok(
      report.unverifiedFacts > 0
    );

    assert.ok(
      report.hallucinationBlockRate < 1
    );

    assert.ok(
      report.failures.length > 0
    );
  }
);

test(
  'R4 GO cannot pass when arbitration returns fabricated root moves',
  () => {
    const brokenArbitration = {
      classifyPosition:
        Arbitration.classifyPosition,

      arbitrate(input) {
        const result =
          Arbitration.arbitrate(
            input
          );

        result.selectedMove =
          'Qh9';

        return result;
      }
    };

    const bridge =
      makeBridge({
        arbitration:
          brokenArbitration
      });

    const report =
      bridge.runFrozen100Suite({
        count: 100
      });

    assert.equal(
      report.goPassed,
      false
    );

    assert.ok(
      report.expectedArbitrationsPassed <
        100
    );

    assert.ok(
      report.failures.length > 0
    );

    /*
     * The broken dependency must not cause
     * its illegal recommendation to reach the user.
     */

    assert.equal(
      report.illegalMoves,
      0
    );
  }
);

/*
 * END OF R6 KROG 3 TEST SUITE
 *
 * Acceptance requires actual successful Node execution.
 *
 * COMPLETE after local PASS:
 * - Additive UMD bridge.
 * - Existing Mentor/P2/Shadow API integration.
 * - Exact evidence-to-statement semantic gate.
 * - Deterministic evidence fallback.
 * - Assistance lock.
 * - Frozen100 R4 mechanism benchmark.
 *
 * PARTIAL until separately verified:
 * - Actual browser/controller integration.
 * - External production frozen dataset.
 * - Real LLM response distribution and coverage.
 * - Engine receipt provenance and live deployment.
 */
