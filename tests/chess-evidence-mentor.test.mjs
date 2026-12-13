import test from 'node:test';
import assert from 'node:assert/strict';

import '../public/chess/js/8zc-evidence-mentor.js';

const Mentor = globalThis.ChessEvidenceMentor;

const START_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function makeSnapshot(overrides = {}) {
  const snapshot = {
    capturedAt: '2026-12-13T10:45:00.000Z',
    fen: START_FEN,
    sideToMove: 'w',
    assistanceLocked: false,
    mode: 'analysis',

    historySAN: [],
    headers: {},

    legalMoves: [
      { san: 'a3', uci: 'a2a3' },
      { san: 'a4', uci: 'a2a4' },
      { san: 'b3', uci: 'b2b3' },
      { san: 'b4', uci: 'b2b4' },
      { san: 'c3', uci: 'c2c3' },
      { san: 'c4', uci: 'c2c4' },
      { san: 'd3', uci: 'd2d3' },
      { san: 'd4', uci: 'd2d4' },
      { san: 'e3', uci: 'e2e3' },
      { san: 'e4', uci: 'e2e4' },
      { san: 'f3', uci: 'f2f3' },
      { san: 'f4', uci: 'f2f4' },
      { san: 'g3', uci: 'g2g3' },
      { san: 'g4', uci: 'g2g4' },
      { san: 'h3', uci: 'h2h3' },
      { san: 'h4', uci: 'h2h4' },
      { san: 'Na3', uci: 'b1a3' },
      { san: 'Nc3', uci: 'b1c3' },
      { san: 'Nf3', uci: 'g1f3' },
      { san: 'Nh3', uci: 'g1h3' }
    ],

    scorePOV:
      'root player to move; cp, mate or native neural Q',

    analysisProvider: 'CDB',

    dccConfig: {
      enabled: true
    },

    analysisCandidates: [
      {
        move: 'e2e4',
        san: 'e4',
        scoreType: 'cp',
        score: 34
      }
    ],

    cdbCandidates: [
      {
        move: 'e2e4',
        san: 'e4',
        scoreType: 'cp',
        score: 34
      },
      {
        move: 'd2d4',
        san: 'd4',
        scoreType: 'cp',
        score: 28
      }
    ],

    sfCandidates: [
      {
        move: 'g1f3',
        san: 'Nf3',
        scoreType: 'cp',
        score: 31
      },
      {
        move: 'e2e4',
        san: 'e4',
        scoreType: 'cp',
        score: 29
      }
    ],

    lc0Candidates: [
      {
        move: 'd2d4',
        san: 'd4',
        scoreType: 'q',
        score: null,
        nativeQ: 0.18,
        wdl: [0.35, 0.48, 0.17],
        visits: 1500
      }
    ],

    berserkCandidates: [
      {
        move: 'e2e4',
        san: 'e4',
        scoreType: 'cp',
        score: 30
      }
    ],

    recklessCandidates: [
      {
        move: 'c2c4',
        san: 'c4',
        scoreType: 'cp',
        score: 26
      }
    ],

    sourceReceipts: {
      CDB: { provider: 'CDB' },
      SF: { provider: 'SF' },
      DCC: { provider: 'DCC' }
    },

    dccReceipt: {
      status: 'complete'
    },

    dccCandidates: [
      {
        move: 'd2d4',
        san: 'd4',
        rawCp: 28,
        dccRankScore: 0.91,
        endCp: 34,
        stability: 0.88,
        shape: 'ADSR',
        status: 'complete',
        observedPlies: 40,
        targetPlies: 40,
        chosen: true,
        samples: [28, 30, 29, 34]
      },
      {
        move: 'e2e4',
        san: 'e4',
        rawCp: 34,
        dccRankScore: 0.86,
        endCp: 32,
        stability: 0.79,
        shape: 'ASR',
        status: 'complete',
        observedPlies: 40,
        targetPlies: 40,
        chosen: false,
        samples: [34, 31, 35, 32]
      }
    ],

    previousMoveReview: null,
    timers: {}
  };

  return {
    ...snapshot,
    ...overrides
  };
}

function getClaim(ledger, source, uci) {
  return ledger.claims.find(claim =>
    claim.source === source &&
    claim.uci === uci
  );
}

function verify(text, overrides = {}) {
  const snapshot = makeSnapshot(overrides);

  const ledger = Mentor.buildEvidenceLedger(snapshot);

  return Mentor.verifyMentorResponse(
    text,
    ledger,
    snapshot
  );
}

test('ChessEvidenceMentor exposes the required API', () => {
  assert.ok(Mentor);

  assert.equal(
    typeof Mentor.buildEvidenceLedger,
    'function'
  );

  assert.equal(
    typeof Mentor.formatLedgerContext,
    'function'
  );

  assert.equal(
    typeof Mentor.verifyMentorResponse,
    'function'
  );

  assert.equal(
    typeof Mentor.buildDeterministicBrief,
    'function'
  );
});

test('buildEvidenceLedger includes legal moves and all engines', () => {
  const snapshot = makeSnapshot();

  const ledger = Mentor.buildEvidenceLedger(snapshot);

  assert.equal(ledger.fen, snapshot.fen);

  assert.equal(ledger.legalMovesAvailable, true);

  assert.equal(ledger.legalMoves.length, 20);

  assert.ok(ledger.claims.length > 20);

  assert.ok(ledger.claimsById.E1);

  for (const source of [
    'LEGAL',
    'DCC',
    'CDB',
    'SF',
    'LC0',
    'BER',
    'RLE'
  ]) {
    assert.ok(
      ledger.claims.some(claim => claim.source === source),
      'Missing source: ' + source
    );
  }
});

test('ledger IDs are sequential, unique and correctly indexed', () => {
  const ledger = Mentor.buildEvidenceLedger(makeSnapshot());

  const ids = ledger.claims.map(
    claim => claim.evidence_id
  );

  assert.equal(new Set(ids).size, ids.length);

  ids.forEach((id, index) => {
    assert.equal(id, 'E' + (index + 1));

    assert.equal(
      ledger.claimsById[id],
      ledger.claims[index]
    );
  });
});

test('ledger construction is deterministic', () => {
  const first = Mentor.buildEvidenceLedger(makeSnapshot());
  const second = Mentor.buildEvidenceLedger(makeSnapshot());

  assert.deepEqual(first, second);

  assert.equal(
    Mentor.formatLedgerContext(first),
    Mentor.formatLedgerContext(second)
  );
});

test('legal move ordering does not change evidence IDs', () => {
  const snapshot = makeSnapshot();

  const first = Mentor.buildEvidenceLedger(snapshot);

  const reordered = {
    ...snapshot,
    legalMoves: snapshot.legalMoves.slice().reverse()
  };

  const second = Mentor.buildEvidenceLedger(reordered);

  assert.deepEqual(first, second);
});

test('ledger does not mutate the input snapshot', () => {
  const snapshot = makeSnapshot();

  const before = JSON.stringify(snapshot);

  Mentor.buildEvidenceLedger(snapshot);

  assert.equal(JSON.stringify(snapshot), before);
});

test('DCC evidence preserves stability, choice and coverage', () => {
  const ledger = Mentor.buildEvidenceLedger(makeSnapshot());

  const claim = getClaim(ledger, 'DCC', 'd2d4');

  assert.ok(claim);

  assert.equal(claim.san, 'd4');
  assert.equal(claim.scoreType, 'dcc');
  assert.equal(claim.score, 0.91);
  assert.equal(claim.dccRankScore, 0.91);
  assert.equal(claim.stability, 0.88);
  assert.equal(claim.shape, 'ADSR');
  assert.equal(claim.chosen, true);
  assert.equal(claim.rawCp, 28);
  assert.equal(claim.endCp, 34);
  assert.equal(claim.observedPlies, 40);
  assert.equal(claim.targetPlies, 40);
});

test('CDB and Stockfish retain separate evaluations', () => {
  const ledger = Mentor.buildEvidenceLedger(makeSnapshot());

  const cdb = getClaim(ledger, 'CDB', 'e2e4');

  const sf = getClaim(ledger, 'SF', 'e2e4');

  assert.ok(cdb);
  assert.ok(sf);

  assert.equal(cdb.scoreType, 'cp');
  assert.equal(cdb.score, 34);
  assert.equal(sf.score, 29);

  assert.notEqual(
    cdb.evidence_id,
    sf.evidence_id
  );
});

test('Lc0 native Q and WDL are not converted into centipawns', () => {
  const ledger = Mentor.buildEvidenceLedger(makeSnapshot());

  const claim = getClaim(ledger, 'LC0', 'd2d4');

  assert.ok(claim);

  assert.equal(claim.scoreType, 'q');
  assert.equal(claim.score, null);
  assert.equal(claim.nativeQ, 0.18);

  assert.deepEqual(
    claim.wdl,
    [0.35, 0.48, 0.17]
  );

  assert.equal(claim.visits, 1500);
});

test('duplicate selected-provider evidence is not added twice', () => {
  const ledger = Mentor.buildEvidenceLedger(makeSnapshot());

  const matches = ledger.claims.filter(claim =>
    claim.source === 'CDB' &&
    claim.uci === 'e2e4'
  );

  assert.equal(matches.length, 1);
});

test('illegal engine candidates are excluded from evidence', () => {
  const snapshot = makeSnapshot({
    sfCandidates: [
      {
        move: 'e2e5',
        san: 'e5',
        scoreType: 'cp',
        score: 999
      },
      {
        move: 'e2e4',
        san: 'e4',
        scoreType: 'cp',
        score: 30
      }
    ]
  });

  const ledger = Mentor.buildEvidenceLedger(snapshot);

  assert.equal(
    getClaim(ledger, 'SF', 'e2e5'),
    undefined
  );

  assert.ok(
    getClaim(ledger, 'SF', 'e2e4')
  );

  assert.equal(
    ledger.rejectedCandidates.length,
    1
  );
});

test('canonical SAN from legalMoves overrides incorrect engine SAN', () => {
  const snapshot = makeSnapshot({
    sfCandidates: [
      {
        move: 'g1f3',
        san: 'Qh9',
        scoreType: 'cp',
        score: 31
      }
    ]
  });

  const ledger = Mentor.buildEvidenceLedger(snapshot);

  const claim = getClaim(ledger, 'SF', 'g1f3');

  assert.equal(claim.san, 'Nf3');
});

test('previous move review is historical evidence only', () => {
  const snapshot = makeSnapshot({
    previousMoveReview: {
      afterFen: START_FEN,
      moveUci: 'e7e5',
      moveSan: 'e5',
      classification: 'good'
    }
  });

  const ledger = Mentor.buildEvidenceLedger(snapshot);

  const previous = ledger.claims.find(
    claim => claim.source === 'PREVIOUS'
  );

  assert.ok(previous);

  assert.equal(previous.scope, 'historical');
  assert.equal(previous.uci, 'e7e5');
  assert.equal(previous.san, 'e5');

  const gate = Mentor.verifyMentorResponse(
    `Play e7e5 [${previous.evidence_id}].`,
    ledger,
    snapshot
  );

  assert.equal(gate.passed, false);

  assert.ok(
    gate.illegalMoves.includes('e7e5')
  );
});

test('previous review from a different position is excluded', () => {
  const snapshot = makeSnapshot({
    previousMoveReview: {
      afterFen: 'another-position',
      moveUci: 'e7e5',
      moveSan: 'e5'
    }
  });

  const ledger = Mentor.buildEvidenceLedger(snapshot);

  assert.equal(
    ledger.claims.some(
      claim => claim.source === 'PREVIOUS'
    ),
    false
  );
});

test('formatLedgerContext includes instructions and evidence IDs', () => {
  const ledger = Mentor.buildEvidenceLedger(makeSnapshot());

  const context = Mentor.formatLedgerContext(ledger);

  assert.ok(context.startsWith('[EVIDENCE LEDGER]'));

  assert.ok(context.endsWith('[/EVIDENCE LEDGER]'));

  assert.match(context, /\[E[0-9]+\]/);

  assert.match(
    context,
    /current-root legal SAN\/UCI moves/
  );

  assert.match(
    context,
    /Never invent moves/
  );
});

test('formatLedgerContext respects the character budget', () => {
  const ledger = Mentor.buildEvidenceLedger(makeSnapshot());

  for (const limit of [1000, 1500, 2000, 2800, 3900]) {
    const context = Mentor.formatLedgerContext(
      ledger,
      limit
    );

    assert.ok(
      context.length <= limit,
      `Context exceeded ${limit} characters`
    );

    assert.ok(
      context.endsWith('[/EVIDENCE LEDGER]')
    );
  }
});

test('valid SAN moves and valid E1 citation pass the gate', () => {
  const gate = verify(
    'I recommend Nf3 or e4. A practical plan is development. [E1]'
  );

  assert.equal(gate.passed, true);
  assert.equal(gate.status, 'verified');
  assert.equal(gate.illegalMoves.length, 0);
  assert.equal(gate.unknownEvidenceIds.length, 0);

  assert.ok(
    gate.verifiedMoves.some(move => move.uci === 'g1f3')
  );

  assert.ok(
    gate.verifiedClaims.some(
      claim => claim.evidence_id === 'E1'
    )
  );

  assert.match(gate.safeText, /Nf3/);
});

test('valid UCI notation passes the gate', () => {
  const gate = verify(
    'Consider g1f3 or e2e4 [E1].'
  );

  assert.equal(gate.passed, true);
  assert.equal(gate.illegalMoves.length, 0);

  assert.equal(gate.verifiedMoves.length, 2);
});

test('SAN and UCI aliases are deduplicated', () => {
  const gate = verify(
    'Nf3 (g1f3) is a practical alternative [E1].'
  );

  assert.equal(gate.passed, true);
  assert.equal(gate.verifiedMoves.length, 1);

  assert.equal(gate.verifiedMoves[0].uci, 'g1f3');
});

test('ordinary Slovenian and English words are not move tokens', () => {
  const gate = verify(
    'I think a good plan is development. ' +
    'Na tej poziciji je pomemben razvoj figur in nadzor centra.'
  );

  assert.equal(gate.passed, true);
  assert.equal(gate.illegalMoves.length, 0);
  assert.equal(gate.verifiedMoves.length, 0);
});

test('malformed rank Qh9 is rejected', () => {
  const gate = verify(
    'The best move is Qh9 [E1].'
  );

  assert.equal(gate.passed, false);
  assert.equal(gate.status, 'flagged');

  assert.ok(
    gate.illegalMoves.includes('Qh9')
  );

  assert.match(
    gate.safeText,
    /Board-Truth: FLAGGED/
  );

  assert.ok(
    !gate.safeText.includes('The best move is Qh9')
  );
});

test('malformed rank Ke9 is rejected', () => {
  const gate = verify(
    'Play Ke9 immediately.'
  );

  assert.equal(gate.passed, false);

  assert.ok(
    gate.illegalMoves.includes('Ke9')
  );
});

test('syntactically valid but illegal UCI is rejected', () => {
  const gate = verify(
    'The strongest move is e2e5 [E1].'
  );

  assert.equal(gate.passed, false);

  assert.ok(
    gate.illegalMoves.includes('e2e5')
  );
});

test('legal-format SAN not legal at the current root is rejected', () => {
  const gate = verify(
    'Play Qh5.'
  );

  assert.equal(gate.passed, false);

  assert.ok(
    gate.illegalMoves.includes('Qh5')
  );
});

test('invented evidence E99 is rejected', () => {
  const gate = verify(
    'Nf3 is a good move [E99].'
  );

  assert.equal(gate.passed, false);

  assert.equal(gate.illegalMoves.length, 0);

  assert.deepEqual(
    gate.unknownEvidenceIds,
    ['E99']
  );

  assert.match(gate.safeText, /E99/);
});

test('compound citations validate each referenced evidence ID', () => {
  const gate = verify(
    'Consider Nf3 [E1, E99].'
  );

  assert.equal(gate.passed, false);

  assert.deepEqual(
    gate.unknownEvidenceIds,
    ['E99']
  );

  assert.ok(
    gate.verifiedClaims.some(
      claim => claim.evidence_id === 'E1'
    )
  );
});

test('mixed legal and illegal moves cannot pass silently', () => {
  const gate = verify(
    'Nf3, e4 and Qh9 are candidates [E1].'
  );

  assert.equal(gate.passed, false);
  assert.equal(gate.verifiedMoves.length, 2);

  assert.deepEqual(
    gate.illegalMoves,
    ['Qh9']
  );
});

test('duplicate invalid tokens and evidence IDs are deduplicated', () => {
  const gate = verify(
    'Qh9 Qh9 [E99] [E99].'
  );

  assert.equal(gate.passed, false);

  assert.deepEqual(gate.illegalMoves, ['Qh9']);

  assert.deepEqual(
    gate.unknownEvidenceIds,
    ['E99']
  );
});

test('legal SAN with annotation punctuation is accepted', () => {
  const gate = verify(
    'Nf3! and e4!? are possible [E1].'
  );

  assert.equal(gate.passed, true);
  assert.equal(gate.illegalMoves.length, 0);
});

test('invented check and mate suffixes are rejected', () => {
  const gate = verify(
    'Nf3# wins immediately.'
  );

  assert.equal(gate.passed, false);

  assert.ok(
    gate.illegalMoves.includes('Nf3#')
  );
});

test('castling notation and zero-based alias are accepted', () => {
  const gate = verify(
    'O-O or 0-0-0 are legal alternatives.',
    {
      fen:
        'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',

      legalMoves: [
        { san: 'O-O', uci: 'e1g1' },
        { san: 'O-O-O', uci: 'e1c1' }
      ],

      analysisCandidates: [],
      dccCandidates: [],
      cdbCandidates: [],
      sfCandidates: [],
      lc0Candidates: [],
      berserkCandidates: [],
      recklessCandidates: []
    }
  );

  assert.equal(gate.passed, true);
  assert.equal(gate.verifiedMoves.length, 2);
});

test('castling unavailable in the starting position is rejected', () => {
  const gate = verify(
    'Play O-O.'
  );

  assert.equal(gate.passed, false);

  assert.ok(
    gate.illegalMoves.includes('O-O')
  );
});

test('promotion SAN and UCI notation are accepted', () => {
  const gate = verify(
    'Play e8=Q+ (e7e8q).',
    {
      fen:
        'k7/4P3/8/8/8/8/8/7K w - - 0 1',

      legalMoves: [
        { san: 'e8=Q+', uci: 'e7e8q' },
        { san: 'e8=R+', uci: 'e7e8r' },
        { san: 'e8=B', uci: 'e7e8b' },
        { san: 'e8=N', uci: 'e7e8n' }
      ],

      analysisCandidates: [],
      dccCandidates: [],
      cdbCandidates: [],
      sfCandidates: [],
      lc0Candidates: [],
      berserkCandidates: [],
      recklessCandidates: []
    }
  );

  assert.equal(gate.passed, true);
  assert.equal(gate.illegalMoves.length, 0);
  assert.equal(gate.verifiedMoves.length, 1);
});

test('capture and check notation are accepted when present', () => {
  const gate = verify(
    'Qxd5+ is available.',
    {
      fen:
        '3k4/8/8/3p4/8/8/8/3Q3K w - - 0 1',

      legalMoves: [
        { san: 'Qxd5+', uci: 'd1d5' }
      ],

      analysisCandidates: [],
      dccCandidates: [],
      cdbCandidates: [],
      sfCandidates: [],
      lc0Candidates: [],
      berserkCandidates: [],
      recklessCandidates: []
    }
  );

  assert.equal(gate.passed, true);
  assert.equal(gate.illegalMoves.length, 0);
});

test('missing legal-move evidence fails closed', () => {
  const snapshot = makeSnapshot({
    legalMoves: null
  });

  const ledger = Mentor.buildEvidenceLedger(snapshot);

  const gate = Mentor.verifyMentorResponse(
    'A practical plan is development.',
    ledger,
    snapshot
  );

  assert.equal(ledger.legalMovesAvailable, false);

  assert.equal(gate.passed, false);

  assert.match(
    gate.gateNote,
    /unavailable/
  );
});

test('missing ledger fails closed', () => {
  const snapshot = makeSnapshot();

  const gate = Mentor.verifyMentorResponse(
    'Nf3 is possible.',
    null,
    snapshot
  );

  assert.equal(gate.passed, false);
  assert.equal(gate.status, 'flagged');
});

test('ledger from another FEN cannot verify a response', () => {
  const snapshot = makeSnapshot();

  const ledger = Mentor.buildEvidenceLedger(snapshot);

  const differentSnapshot = {
    ...snapshot,
    fen: '8/8/8/8/8/8/4k3/6K1 w - - 0 1'
  };

  const gate = Mentor.verifyMentorResponse(
    'Nf3 [E1].',
    ledger,
    differentSnapshot
  );

  assert.equal(gate.passed, false);

  assert.match(
    gate.gateNote,
    /another position/
  );
});

test('same FEN but different legal-move set fails verification', () => {
  const snapshot = makeSnapshot();

  const ledger = Mentor.buildEvidenceLedger(snapshot);

  const changed = {
    ...snapshot,
    legalMoves: snapshot.legalMoves.filter(
      move => move.uci !== 'g1f3'
    )
  };

  const gate = Mentor.verifyMentorResponse(
    'Develop the pieces.',
    ledger,
    changed
  );

  assert.equal(gate.passed, false);

  assert.match(
    gate.gateNote,
    /legal-move sets differ/
  );
});

test('empty model response fails verification', () => {
  const gate = verify('   ');

  assert.equal(gate.passed, false);

  assert.match(
    gate.gateNote,
    /Empty mentor response/
  );
});

test('verified status does not claim arbitrary prose is proven', () => {
  const gate = verify(
    'Nf3 is legal [E1].'
  );

  assert.equal(gate.passed, true);

  assert.match(
    gate.gateNote,
    /not independently proven/
  );
});

test('buildDeterministicBrief includes top source candidates', () => {
  const snapshot = makeSnapshot();

  const ledger = Mentor.buildEvidenceLedger(snapshot);

  const brief = Mentor.buildDeterministicBrief(
    ledger,
    snapshot
  );

  assert.match(brief, /Deterministic ChessDCC brief/);
  assert.match(brief, /White to move/);
  assert.match(brief, /Legal moves: 20/);
  assert.match(brief, /ChessDCC:/);
  assert.match(brief, /ChessDB:/);
  assert.match(brief, /Stockfish:/);
  assert.match(brief, /Leela Chess Zero:/);
  assert.match(brief, /Berserk:/);
  assert.match(brief, /Reckless:/);
  assert.match(brief, /d4/);
  assert.match(brief, /e4/);
  assert.match(brief, /Nf3/);
  assert.match(brief, /DCC choice/);
  assert.match(brief, /native Q 0.18/);
  assert.match(brief, /no LLM inference used/);
});

test('deterministic brief retains source-native score semantics', () => {
  const snapshot = makeSnapshot();

  const ledger = Mentor.buildEvidenceLedger(snapshot);

  const brief = Mentor.buildDeterministicBrief(
    ledger,
    snapshot
  );

  assert.match(
    brief,
    /Different score types are not averaged/
  );
});

test('deterministic brief works without engine results', () => {
  const snapshot = makeSnapshot({
    analysisCandidates: [],
    dccCandidates: [],
    cdbCandidates: [],
    sfCandidates: [],
    lc0Candidates: [],
    berserkCandidates: [],
    recklessCandidates: []
  });

  const ledger = Mentor.buildEvidenceLedger(snapshot);

  const brief = Mentor.buildDeterministicBrief(
    ledger,
    snapshot
  );

  assert.match(
    brief,
    /No current engine evaluation is available/
  );

  assert.match(
    brief,
    /Legal alternatives, not ranked/
  );
});

test('terminal snapshot does not invent a checkmate diagnosis', () => {
  const snapshot = makeSnapshot({
    fen:
      '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',

    sideToMove: 'b',
    legalMoves: [],

    analysisCandidates: [],
    dccCandidates: [],
    cdbCandidates: [],
    sfCandidates: [],
    lc0Candidates: [],
    berserkCandidates: [],
    recklessCandidates: []
  });

  const ledger = Mentor.buildEvidenceLedger(snapshot);

  const brief = Mentor.buildDeterministicBrief(
    ledger,
    snapshot
  );

  assert.match(
    brief,
    /No legal moves are available/
  );

  const gate = Mentor.verifyMentorResponse(
    'Black should play Kh7.',
    ledger,
    snapshot
  );

  assert.equal(gate.passed, false);

  assert.ok(
    gate.illegalMoves.includes('Kh7')
  );
});

test('assistance lock prevents deterministic move suggestions', () => {
  const snapshot = makeSnapshot({
    assistanceLocked: true
  });

  const ledger = Mentor.buildEvidenceLedger(snapshot);

  const brief = Mentor.buildDeterministicBrief(
    ledger,
    snapshot
  );

  assert.equal(
    brief,
    'Assistance is disabled for this game.'
  );

  const gate = Mentor.verifyMentorResponse(
    'Play Nf3.',
    ledger,
    snapshot
  );

  assert.equal(gate.passed, false);

  assert.match(
    gate.gateNote,
    /Assistance is disabled/
  );
});

test('flagged output is replaced with deterministic evidence', () => {
  const snapshot = makeSnapshot();

  const ledger = Mentor.buildEvidenceLedger(snapshot);

  const modelText =
    'The secret winning move is Qh9, as proven by [E99].';

  const gate = Mentor.verifyMentorResponse(
    modelText,
    ledger,
    snapshot
  );

  assert.equal(gate.passed, false);

  assert.match(
    gate.safeText,
    /Board-Truth: FLAGGED/
  );

  assert.match(
    gate.safeText,
    /Deterministic ChessDCC brief/
  );

  assert.ok(
    !gate.safeText.includes(modelText)
  );
});

/*
 * Local acceptance:
 *
 * node --test tests/chess-evidence-mentor.test.mjs
 *
 * These tests cover the pure evidence module.
 *
 * Browser integration, provider connectivity, service-worker
 * precaching, physical-device acceptance and production
 * deployment require their separate release checks.
 *
 * No test execution or production PASS is claimed merely
 * because this test file exists.
 */
