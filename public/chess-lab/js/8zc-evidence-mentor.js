(function (root) {
  'use strict';

  /**
   * ChessDCC Evidence Mentor v1.0.0
   *
   * Evidence Ledger + Hard Board-Truth Gate
   *
   * Verification scope:
   * - Root-position SAN/UCI move legality.
   * - Existence of referenced evidence IDs.
   * - Ledger/snapshot position consistency.
   *
   * Arbitrary strategic prose and numerical statements are not
   * formally proven by this gate.
   *
   * Unverified responses are withheld and replaced by a
   * deterministic evidence-based brief.
   */

  const VERSION = '1.0.0';

  const SOURCES = Object.freeze([
    ['DCC', 'dccCandidates'],
    ['CDB', 'cdbCandidates'],
    ['8ZC', 'eightZChessCandidates'],
    ['SF', 'sfCandidates'],
    ['LC0', 'lc0Candidates'],
    ['BER', 'berserkCandidates'],
    ['RLE', 'recklessCandidates']
  ]);

  const SOURCE_LABELS = Object.freeze({
    LEGAL: 'Legal move',
    DCC: 'ChessDCC',
    CDB: 'ChessDB',
    '8ZC': '8zChess',
    SF: 'Stockfish',
    LC0: 'Leela Chess Zero',
    BER: 'Berserk',
    RLE: 'Reckless',
    ANALYSIS: 'Selected analysis',
    PREVIOUS: 'Previous move review'
  });

  const VALID_UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

  function array(value) {
    return Array.isArray(value) ? value : [];
  }

  function string(value) {
    return typeof value === 'string' ? value : '';
  }

  function number(value) {
    return typeof value === 'number' && Number.isFinite(value)
      ? value
      : null;
  }

  function shortString(value, maxLength = 100) {
    return typeof value === 'string'
      ? value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLength)
      : null;
  }

  function normalizeUci(value) {
    const result = string(value).trim().toLowerCase();
    return VALID_UCI.test(result) ? result : '';
  }

  function normalizeSan(value) {
    return string(value)
      .normalize('NFKC')
      .trim()
      .replace(/[–—−]/g, '-')
      .replace(/0-0-0/g, 'O-O-O')
      .replace(/0-0/g, 'O-O')
      .replace(/[!?]+$/g, '')
      .replace(/\+\+$/, '+')
      .replace(/([a-h][18])([QRBN])(?=[+#]?$)/, '$1=$2');
  }

  function sanWithoutCheck(value) {
    return normalizeSan(value).replace(/[+#]$/, '');
  }

  function own(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key);
  }

  function printableNumber(value, digits = 3) {
    const n = number(value);

    if (n === null) {
      return 'unknown';
    }

    return String(Number(n.toFixed(digits)));
  }

  function signedNumber(value, digits = 2) {
    const n = number(value);

    if (n === null) {
      return 'unknown';
    }

    return (n > 0 ? '+' : '') + printableNumber(n, digits);
  }

  function normalizeWdl(value) {
    if (Array.isArray(value) && value.length === 3) {
      const result = value.map(number);

      return result.every(v => v !== null && v >= 0)
        ? Object.freeze(result)
        : null;
    }

    if (value && typeof value === 'object') {
      const result = [
        number(value.win ?? value.w ?? value.W),
        number(value.draw ?? value.d ?? value.D),
        number(value.loss ?? value.l ?? value.L)
      ];

      return result.every(v => v !== null && v >= 0)
        ? Object.freeze(result)
        : null;
    }

    return null;
  }

  function moveRecord(move) {
    if (!move || typeof move !== 'object') {
      return null;
    }

    const uci = normalizeUci(move.uci ?? move.move);
    const san = normalizeSan(move.san);

    if (!uci || !san) {
      return null;
    }

    return Object.freeze({ uci, san });
  }

  function buildLegalIndex(snapshot) {
    const byUci = Object.create(null);
    const bySan = Object.create(null);
    const moves = [];

    for (const rawMove of array(snapshot?.legalMoves)) {
      const move = moveRecord(rawMove);

      if (!move || own(byUci, move.uci)) {
        continue;
      }

      byUci[move.uci] = move;

      const key = sanWithoutCheck(move.san);

      if (!own(bySan, key)) {
        bySan[key] = [];
      }

      bySan[key].push(move);
      moves.push(move);
    }

    moves.sort((a, b) => {
      if (a.uci < b.uci) return -1;
      if (a.uci > b.uci) return 1;
      return 0;
    });

    return {
      moves,
      byUci,
      bySan,
      available:
        Array.isArray(snapshot?.legalMoves) &&
        snapshot.legalMoves.every(move => moveRecord(move) !== null)
    };
  }

  function resolveLegalMove(candidate, legalIndex) {
    if (!candidate || typeof candidate !== 'object') {
      return null;
    }

    const uci = normalizeUci(candidate.uci ?? candidate.move);

    if (uci) {
      return legalIndex.byUci[uci] || null;
    }

    const san = sanWithoutCheck(candidate.san);
    const matches = legalIndex.bySan[san] || [];

    return matches.length === 1 ? matches[0] : null;
  }

  function createClaim(evidenceId, source, move, extra = {}) {
    return {
      evidence_id: evidenceId,
      source,
      scope: extra.scope || 'current-position',
      uci: move?.uci || null,
      san: move?.san || null,
      scoreType: extra.scoreType || null,
      score: number(extra.score),
      mateIn: number(extra.mateIn),
      stability: number(extra.stability),
      shape: shortString(extra.shape, 48),
      chosen: extra.chosen === true,
      nativeQ: number(extra.nativeQ),
      wdl: normalizeWdl(extra.wdl),
      visits: number(extra.visits),
      rawCp: number(extra.rawCp),
      endCp: number(extra.endCp),
      dccRankScore: number(extra.dccRankScore),
      status: shortString(extra.status, 48),
      observedPlies: number(extra.observedPlies),
      targetPlies: number(extra.targetPlies),
      rank: number(extra.rank),
      summary: ''
    };
  }

  function summarizeClaim(claim) {
    if (claim.source === 'PREVIOUS') {
      const fields = ['Historical review only'];

      if (claim.san) {
        fields.push('played=' + claim.san);
      }

      if (claim.uci) {
        fields.push('UCI=' + claim.uci);
      }

      if (claim.score !== null) {
        fields.push(
          (claim.scoreType || 'score') +
          '=' + printableNumber(claim.score)
        );
      }

      if (claim.status) {
        fields.push('status=' + claim.status);
      }

      fields.push('Not a recommendation for the current root.');

      return fields.join('; ');
    }

    const fields = [
      SOURCE_LABELS[claim.source] || claim.source,
      claim.san || claim.uci || 'unknown move'
    ];

    if (claim.uci) {
      fields.push('UCI=' + claim.uci);
    }

    if (claim.scoreType === 'cp' && claim.score !== null) {
      fields.push('cp=' + signedNumber(claim.score, 0));
    } else if (claim.scoreType === 'mate') {
      fields.push('mate=' + printableNumber(claim.mateIn, 0));
    } else if (claim.scoreType === 'q') {
      fields.push('nativeQ=' + printableNumber(claim.nativeQ));
    } else if (claim.score !== null) {
      fields.push(
        (claim.scoreType || 'score') +
        '=' + printableNumber(claim.score)
      );
    }

    if (claim.scoreType !== 'q' && claim.nativeQ !== null) {
      fields.push('nativeQ=' + printableNumber(claim.nativeQ));
    }

    if (claim.wdl) {
      fields.push('WDL=' + claim.wdl.join('/'));
    }

    if (claim.visits !== null) {
      fields.push('visits=' + claim.visits);
    }

    if (claim.rawCp !== null) {
      fields.push('rawCp=' + signedNumber(claim.rawCp, 0));
    }

    if (claim.endCp !== null) {
      fields.push('endCp=' + signedNumber(claim.endCp, 0));
    }

    if (claim.dccRankScore !== null) {
      fields.push('DCC=' + printableNumber(claim.dccRankScore));
    }

    if (claim.stability !== null) {
      fields.push('stability=' + printableNumber(claim.stability));
    }

    if (claim.shape) {
      fields.push('shape=' + claim.shape);
    }

    if (claim.chosen) {
      fields.push('chosen=true');
    }

    if (claim.status) {
      fields.push('status=' + claim.status);
    }

    if (claim.observedPlies !== null) {
      fields.push(
        'coverage=' + claim.observedPlies +
        '/' + (claim.targetPlies ?? '?') + ' plies'
      );
    }

    return fields.join('; ');
  }

  function buildEvidenceLedger(snapshot) {
    snapshot = snapshot && typeof snapshot === 'object'
      ? snapshot
      : {};

    const legalIndex = buildLegalIndex(snapshot);
    const claims = [];
    const claimsById = Object.create(null);
    const bySource = Object.create(null);
    const rejectedCandidates = [];
    const seen = new Set();

    function addClaim(source, move, extra = {}) {
      const claim = createClaim(
        'E' + (claims.length + 1),
        source,
        move,
        extra
      );

      claim.summary = summarizeClaim(claim);

      Object.freeze(claim);

      claims.push(claim);
      claimsById[claim.evidence_id] = claim;

      if (!own(bySource, source)) {
        bySource[source] = [];
      }

      bySource[source].push(claim);

      return claim;
    }

    function addCandidates(source, candidates) {
      array(candidates).forEach((candidate, index) => {
        if (!candidate || typeof candidate !== 'object') {
          return;
        }

        const move = resolveLegalMove(candidate, legalIndex);

        if (!move) {
          rejectedCandidates.push(Object.freeze({
            source,
            move: shortString(
              candidate.uci ?? candidate.move ?? candidate.san
            ),
            reason: 'not-in-current-legal-moves'
          }));

          return;
        }

        const key = source + ':' + move.uci;

        if (seen.has(key)) {
          return;
        }

        seen.add(key);

        const rank = index + 1;

        if (source === 'DCC') {
          addClaim(source, move, {
            scoreType: 'dcc',
            score: candidate.dccRankScore,
            dccRankScore: candidate.dccRankScore,
            rawCp: candidate.rawCp,
            endCp: candidate.endCp,
            stability: candidate.stability,
            shape: candidate.shape,
            chosen: candidate.chosen === true,
            status: candidate.status,
            observedPlies: candidate.observedPlies,
            targetPlies: candidate.targetPlies,
            rank
          });

          return;
        }

        const scoreType = ['cp', 'mate', 'q'].includes(
          candidate.scoreType
        )
          ? candidate.scoreType
          : 'unknown';

        addClaim(source, move, {
          scoreType,
          score: scoreType === 'cp'
            ? candidate.score
            : null,
          mateIn: scoreType === 'mate'
            ? candidate.mateIn
            : null,
          nativeQ: candidate.nativeQ,
          wdl: candidate.wdl,
          visits: candidate.visits,
          rank
        });
      });
    }

    /*
     * Stable IDs:
     * 1. Legal moves sorted by UCI.
     * 2. Analysis sources in fixed order.
     * 3. Selected provider candidates not already represented.
     * 4. Historical previous-move review.
     */

    for (const move of legalIndex.moves) {
      addClaim('LEGAL', move);
    }

    for (const [source, field] of SOURCES) {
      addCandidates(source, snapshot[field]);
    }

    const providerAliases = {
      DCC: 'DCC',
      CDB: 'CDB',
      CHESSDB: 'CDB',
      '8ZC': '8ZC',
      '8ZCHESS': '8ZC',
      '8ZVC': '8ZC',
      SF: 'SF',
      STOCKFISH: 'SF',
      LC0: 'LC0',
      LEELA: 'LC0',
      BER: 'BER',
      BERSERK: 'BER',
      RLE: 'RLE',
      RECKLESS: 'RLE'
    };

    const provider = string(snapshot.analysisProvider)
      .trim()
      .toUpperCase();

    const selectedSource = own(providerAliases, provider)
      ? providerAliases[provider]
      : 'ANALYSIS';

    addCandidates(selectedSource, snapshot.analysisCandidates);

    const previous = snapshot.previousMoveReview;

    if (
      previous &&
      typeof previous === 'object' &&
      (!previous.afterFen || previous.afterFen === snapshot.fen)
    ) {
      const rawMove = previous.move;

      const uci = normalizeUci(
        previous.uci ??
        previous.moveUci ??
        previous.playedUci ??
        (
          typeof rawMove === 'object'
            ? rawMove?.uci
            : rawMove
        )
      );

      const san = normalizeSan(
        previous.san ??
        previous.moveSAN ??
        previous.moveSan ??
        previous.playedSAN ??
        previous.playedSan ??
        rawMove?.san
      );

      addClaim(
        'PREVIOUS',
        {
          uci: uci || null,
          san: san || null
        },
        {
          scope: 'historical',
          scoreType: shortString(previous.scoreType, 24),
          score: number(previous.score),
          status:
            shortString(previous.classification, 48) ||
            shortString(previous.status, 48) ||
            'historical'
        }
      );
    }

    for (const source of Object.keys(bySource)) {
      Object.freeze(bySource[source]);
    }

    return Object.freeze({
      version: VERSION,
      fen: string(snapshot.fen),
      capturedAt: string(snapshot.capturedAt),
      sideToMove: string(snapshot.sideToMove),
      scorePOV: string(snapshot.scorePOV),
      legalMovesAvailable: legalIndex.available,
      legalMoves: Object.freeze(legalIndex.moves.slice()),
      claims: Object.freeze(claims),
      claimsById: Object.freeze(claimsById),
      bySource: Object.freeze(bySource),
      rejectedCandidates: Object.freeze(rejectedCandidates)
    });
  }

  function compactClaim(claim) {
    const parts = [
      '[' + claim.evidence_id + ']',
      claim.source
    ];

    if (claim.san) parts.push(claim.san);
    if (claim.uci) parts.push(claim.uci);

    if (claim.source === 'PREVIOUS') {
      parts.push('historical-only');
      return parts.join(' ');
    }

    if (claim.scoreType === 'cp' && claim.score !== null) {
      parts.push('cp=' + signedNumber(claim.score, 0));
    }

    if (claim.scoreType === 'mate') {
      parts.push('mate=' + printableNumber(claim.mateIn, 0));
    }

    if (claim.nativeQ !== null) {
      parts.push('Q=' + printableNumber(claim.nativeQ));
    }

    if (claim.wdl) {
      parts.push('WDL=' + claim.wdl.join('/'));
    }

    if (claim.source === 'DCC') {
      if (claim.dccRankScore !== null) {
        parts.push('dcc=' + printableNumber(claim.dccRankScore));
      }

      if (claim.rawCp !== null) {
        parts.push('raw=' + printableNumber(claim.rawCp, 0));
      }

      if (claim.stability !== null) {
        parts.push('stab=' + printableNumber(claim.stability));
      }

      if (claim.endCp !== null) {
        parts.push('end=' + printableNumber(claim.endCp, 0));
      }

      if (claim.shape) {
        parts.push('shape=' + claim.shape);
      }

      if (claim.chosen) {
        parts.push('CHOSEN');
      }

      if (claim.observedPlies !== null) {
        parts.push(
          'coverage=' + claim.observedPlies +
          '/' + (claim.targetPlies ?? '?')
        );
      }
    }

    return parts.join(' ');
  }

  function formatLedgerContext(ledger, maxChars = 2800) {
    if (!ledger || !Array.isArray(ledger.claims)) {
      return '';
    }

    const limit = Math.max(
      0,
      Math.min(3900, Math.floor(Number(maxChars) || 0))
    );

    const header = [
      '[EVIDENCE LEDGER]',
      'Use only current-root legal SAN/UCI moves.',
      'Cite supplied [E#] IDs for factual claims.',
      'Never invent moves, scores, evidence IDs or variations.',
      'Do not write later-ply moves or historical move notation.',
      'Use prose without square notation when describing plans.',
      'Keep cp, mate, native Q, WDL and DCC scores distinct.',
      'Do not claim unavailable analysis is known.',
      'Label strategic interpretations as hypotheses.',
      'Previous review is historical, not a current legal move.',
      'Earlier chat evidence IDs are not valid for this ledger.'
    ].join('\n');

    const footer = '\n[/EVIDENCE LEDGER]';

    const omittedNote =
      '\nAdditional evidence omitted from compact context. ' +
      'Do not invent it. Consult snapshot.legalMoves.';

    if (header.length + footer.length > limit) {
      return '';
    }

    const lines = [header];

    const legalClaims = ledger.claims.filter(
      claim => claim.source === 'LEGAL'
    );

    const analysisClaims = ledger.claims.filter(
      claim => claim.source !== 'LEGAL'
    );

    const prioritized = [];

    /*
     * Include the strongest available claim for each source
     * before spending context on lower-ranked candidates.
     */

    for (const [source] of SOURCES) {
      const entries = analysisClaims.filter(
        claim => claim.source === source
      );

      const best = entries.find(claim => claim.chosen) ||
        entries[0];

      if (best) {
        prioritized.push(best);
      }
    }

    const priorityIds = new Set(
      prioritized.map(claim => claim.evidence_id)
    );

    const remaining = analysisClaims.filter(
      claim => !priorityIds.has(claim.evidence_id)
    );

    const ordered = [
      ...prioritized,
      ...legalClaims,
      ...remaining
    ];

    let used = header.length + footer.length;
    let omitted = false;

    for (const claim of ordered) {
      const line = compactClaim(claim);

      if (
        used + line.length + 1 + omittedNote.length >
        limit
      ) {
        omitted = true;
        continue;
      }

      lines.push(line);
      used += line.length + 1;
    }

    return lines.join('\n') +
      (omitted ? omittedNote : '') +
      footer;
  }

  /*
   * Deliberately recognize malformed ranks such as Qh9,
   * Ke9 and e2e9 instead of silently ignoring them.
   *
   * Ordinary words and isolated letters are not moves.
   * Bare squares such as e4 are treated as pawn move
   * notation under the root-only mentor contract.
   */

  const MOVE_PATTERN =
    /(?<![\p{L}\p{N}_])(?:[a-h][0-9][a-h][0-9][qrbnQRBN]?|(?:[O0](?:-[O0]){1,2})|[KQRBN][a-h]?[0-9]?x?[a-h][0-9](?:=[QRBN])?|[a-h]x[a-h][0-9](?:=?[QRBN])?|[a-h][0-9](?:=?[QRBN])?)(?:\+\+|[+#])?[!?]*(?![\p{L}\p{N}_])/gu;

  function extractMoveTokens(text) {
    const input = string(text)
      .normalize('NFKC')
      .replace(/[–—−]/g, '-');

    MOVE_PATTERN.lastIndex = 0;

    const matches = [];

    for (const match of input.matchAll(MOVE_PATTERN)) {
      matches.push(match[0]);
    }

    return matches;
  }

  function verifyMoveToken(token, legalIndex) {
    const normalized = normalizeSan(token);

    const coordinate = normalized
      .replace(/[+#]$/, '')
      .toLowerCase();

    if (VALID_UCI.test(coordinate)) {
      const move = legalIndex.byUci[coordinate];

      if (!move) {
        return null;
      }

      const suffix = normalized.match(/[+#]$/)?.[0];

      if (suffix && !normalizeSan(move.san).endsWith(suffix)) {
        return null;
      }

      return move;
    }

    const key = sanWithoutCheck(normalized);
    const matches = legalIndex.bySan[key] || [];

    if (matches.length !== 1) {
      return null;
    }

    const move = matches[0];
    const suffix = normalized.match(/[+#]$/)?.[0];

    /*
     * Allow an omitted check suffix, but do not allow
     * the model to invent check or checkmate.
     */

    if (suffix && !normalizeSan(move.san).endsWith(suffix)) {
      return null;
    }

    return move;
  }

  function verifyMentorResponse(text, ledger, snapshot) {
    const response = string(text).trim();
    const legalIndex = buildLegalIndex(snapshot);

    const illegalMoves = [];
    const unknownEvidenceIds = [];
    const verifiedMoves = [];
    const verifiedClaims = [];

    const illegalSeen = new Set();
    const verifiedMoveSeen = new Set();
    const unknownIdSeen = new Set();
    const verifiedIdSeen = new Set();

    const problems = [];

    const usableLedger =
      ledger &&
      typeof ledger.claimsById === 'object' &&
      ledger.claimsById !== null &&
      typeof snapshot?.fen === 'string' &&
      snapshot.fen.length > 0 &&
      ledger.fen === snapshot.fen &&
      ledger.legalMovesAvailable === true &&
      legalIndex.available;

    if (!response) {
      problems.push('Empty mentor response.');
    }

    if (!usableLedger) {
      problems.push(
        'Evidence ledger or legal-move snapshot is unavailable ' +
        'or belongs to another position.'
      );
    }

    if (usableLedger) {
      const ledgerUci = array(ledger.legalMoves)
        .map(move => move.uci + ':' + normalizeSan(move.san))
        .sort()
        .join('|');

      const snapshotUci = legalIndex.moves
        .map(move => move.uci + ':' + normalizeSan(move.san))
        .sort()
        .join('|');

      if (ledgerUci !== snapshotUci) {
        problems.push(
          'Ledger and snapshot legal-move sets differ.'
        );
      }
    }

    if (snapshot?.assistanceLocked) {
      problems.push('Assistance is disabled for this game.');
    }

    for (const token of extractMoveTokens(response)) {
      const move = verifyMoveToken(token, legalIndex);

      if (!move) {
        const key = normalizeSan(token);

        if (!illegalSeen.has(key)) {
          illegalSeen.add(key);
          illegalMoves.push(token);
        }

        continue;
      }

      if (!verifiedMoveSeen.has(move.uci)) {
        verifiedMoveSeen.add(move.uci);

        verifiedMoves.push({
          token,
          uci: move.uci,
          san: move.san
        });
      }
    }

    /*
     * Recognize references such as [E1], [E99],
     * [E1, E2] and [E1–E4].
     * Compound citations are checked ID by ID.
     */

    const referenceGroups =
      response.matchAll(/\[([^\]\r\n]{1,120})\]/g);

    for (const group of referenceGroups) {
      const content = group[1];

      const references = Array.from(
        content.matchAll(/\bE[0-9]+\b/gi),
        match => match[0].toUpperCase()
      );

      for (const id of references) {
        const exists =
          usableLedger &&
          own(ledger.claimsById, id);

        if (!exists) {
          if (!unknownIdSeen.has(id)) {
            unknownIdSeen.add(id);
            unknownEvidenceIds.push(id);
          }

          continue;
        }

        if (!verifiedIdSeen.has(id)) {
          verifiedIdSeen.add(id);
          verifiedClaims.push(ledger.claimsById[id]);
        }
      }
    }

    if (illegalMoves.length) {
      problems.push(
        'Illegal or non-root move notation: ' +
        illegalMoves.join(', ') + '.'
      );
    }

    if (unknownEvidenceIds.length) {
      problems.push(
        'Unknown evidence IDs: ' +
        unknownEvidenceIds.join(', ') + '.'
      );
    }

    const passed = problems.length === 0;
    const status = passed ? 'verified' : 'flagged';

    const gateNote = passed
      ? (
        'Recognized root moves and evidence references passed. ' +
        'Strategic prose and numerical claim meanings are not ' +
        'independently proven.'
      )
      : problems.join(' ');

    /*
     * Fail closed for flagged model output.
     * The raw model response is not included in safeText.
     */

    const safeText = passed
      ? response
      : [
        '⚠ Board-Truth: FLAGGED',
        gateNote,
        'The unverified AI answer has been withheld.',
        '',
        buildDeterministicBrief(ledger, snapshot)
      ].join('\n');

    return {
      passed,
      status,
      illegalMoves,
      unknownEvidenceIds,
      verifiedMoves,
      verifiedClaims,
      gateNote,
      safeText
    };
  }

  function describeCandidate(claim) {
    const parts = [
      '[' + claim.evidence_id + ']',
      claim.san || claim.uci
    ];

    if (claim.scoreType === 'cp' && claim.score !== null) {
      parts.push(
        'evaluation ' + signedNumber(claim.score, 0) + ' cp'
      );
    }

    if (claim.scoreType === 'mate' && claim.mateIn !== null) {
      parts.push('mate ' + signedNumber(claim.mateIn, 0));
    }

    if (claim.nativeQ !== null) {
      parts.push('native Q ' + printableNumber(claim.nativeQ));
    }

    if (claim.wdl) {
      parts.push('W/D/L ' + claim.wdl.join('/'));
    }

    if (claim.dccRankScore !== null) {
      parts.push('DCC ' + printableNumber(claim.dccRankScore));
    }

    if (claim.rawCp !== null) {
      parts.push('raw ' + signedNumber(claim.rawCp, 0) + ' cp');
    }

    if (claim.endCp !== null) {
      parts.push(
        'end ' + signedNumber(claim.endCp, 0) + ' cp'
      );
    }

    if (claim.stability !== null) {
      parts.push(
        'stability ' + printableNumber(claim.stability)
      );
    }

    if (claim.shape) {
      parts.push('shape ' + claim.shape);
    }

    if (claim.chosen) {
      parts.push('DCC choice');
    }

    if (claim.status) {
      parts.push('status ' + claim.status);
    }

    if (claim.observedPlies !== null) {
      parts.push(
        'coverage ' + claim.observedPlies +
        '/' + (claim.targetPlies ?? '?') + ' plies'
      );
    }

    return parts.join(' · ');
  }

  function buildDeterministicBrief(ledger, snapshot) {
    if (snapshot?.assistanceLocked) {
      return 'Assistance is disabled for this game.';
    }

    const currentLedger =
      ledger &&
      ledger.fen === string(snapshot?.fen) &&
      Array.isArray(ledger.claims)
        ? ledger
        : buildEvidenceLedger(snapshot);

    const legalIndex = buildLegalIndex(snapshot);

    if (!legalIndex.available) {
      return (
        'Deterministic mentor unavailable: ' +
        'the current legal-move snapshot is missing.'
      );
    }

    const side = snapshot?.sideToMove === 'w'
      ? 'White'
      : snapshot?.sideToMove === 'b'
        ? 'Black'
        : 'Unknown side';

    const lines = [
      'Deterministic ChessDCC brief',
      side + ' to move.',
      'Legal moves: ' + legalIndex.moves.length + '.'
    ];

    if (legalIndex.moves.length === 0) {
      lines.push(
        'No legal moves are available. ' +
        'The snapshot alone does not distinguish checkmate ' +
        'from stalemate.'
      );

      return lines.join('\n');
    }

    let availableSources = 0;

    for (const [source] of SOURCES) {
      const candidates = currentLedger.claims.filter(claim =>
        claim.source === source &&
        claim.scope === 'current-position' &&
        claim.uci &&
        own(legalIndex.byUci, claim.uci)
      );

      if (!candidates.length) {
        continue;
      }

      availableSources++;

      const ordered = candidates.slice();

      if (source === 'DCC') {
        ordered.sort((a, b) =>
          Number(b.chosen) - Number(a.chosen) ||
          (a.rank ?? Infinity) - (b.rank ?? Infinity)
        );
      } else {
        ordered.sort((a, b) =>
          (a.rank ?? Infinity) - (b.rank ?? Infinity)
        );
      }

      lines.push('');
      lines.push(SOURCE_LABELS[source] + ':');

      for (const candidate of ordered.slice(0, 3)) {
        lines.push('• ' + describeCandidate(candidate));
      }
    }

    if (availableSources === 0) {
      lines.push('');
      lines.push('No current engine evaluation is available.');
      lines.push(
        'Legal alternatives, not ranked: ' +
        legalIndex.moves.slice(0, 12)
          .map(move => move.san)
          .join(', ') +
        (legalIndex.moves.length > 12 ? ', …' : '')
      );
    } else {
      lines.push('');
      lines.push(
        'Candidates retain their source ranking. ' +
        'Different score types are not averaged or treated ' +
        'as directly comparable.'
      );
    }

    if (currentLedger.rejectedCandidates?.length) {
      lines.push(
        'Excluded candidates not legal at this root: ' +
        currentLedger.rejectedCandidates.length + '.'
      );
    }

    lines.push(
      'Generated locally from captured evidence; ' +
      'no LLM inference used.'
    );

    return lines.join('\n');
  }

  const api = Object.freeze({
    VERSION,
    buildEvidenceLedger,
    formatLedgerContext,
    verifyMentorResponse,
    buildDeterministicBrief
  });

  root.ChessEvidenceMentor = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

})(typeof window !== 'undefined' ? window : globalThis);
