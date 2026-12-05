/* Chess Lab — Sklop 1A: Versioned CDB stats decoder (cdb-stats-score/3) and CDB-Weighted Game Accuracy calculator.
   Zero network calls; pure deterministic computation from single-source evidence snapshots. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ChessGameStatsScore = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';

  const DECODER_VERSION = 'cdb-stats-score/3';
  const WIN_PCT_K = 0.00368208;
  const TIE_BAND_CP = 5;
  const TIE_BAND_DWIN = 0.5;
  const WEIBULL_POWER = 1.25;
  const TERMINAL_BODIES = new Set(['unknown', 'invalid board', 'nobestmove', 'checkmate', 'stalemate', '']);

  function winPctFromCp(cp) {
    if (!Number.isFinite(cp)) return 50;
    return 100 / (1 + Math.exp(-WIN_PCT_K * cp));
  }

  function rankLambda(rEff) {
    if (rEff <= 1) return 0.032;
    if (rEff === 2) return 0.038;
    if (rEff === 3) return 0.046;
    if (rEff === 4) return 0.053;
    return 0.060 + Math.min(0.012, (rEff - 5) * 0.003);
  }

  function formatComparableEntry(moveLabel, entry) {
    if (!entry || entry.category !== 'COMPARABLE') {
      return `${moveLabel} · ${entry?.category || 'UNKNOWN'}`;
    }
    const rankText = entry.rawRelativeRank && entry.rawRelativeRank !== entry.relativeRank
      ? `#${entry.relativeRank} (CDB #${entry.rawRelativeRank})`
      : `#${entry.relativeRank}`;
    const dWinText = Number.isFinite(entry.dWin) ? ` (−${entry.dWin.toFixed(1)}% Win)` : '';
    const pts = Number.isFinite(entry.points)
      ? (Math.abs(entry.points - Math.round(entry.points)) < 0.05 ? String(Math.round(entry.points)) : entry.points.toFixed(1))
      : '0';
    return `${moveLabel} · ${rankText} · −${entry.lossCp} cp${dWinText} · ${pts}/100`;
  }

  function classifyRootBody(rawBody) {
    const s = String(rawBody == null ? '' : rawBody).trim().toLowerCase();
    if (s === 'checkmate' || s === 'stalemate') return 'CAPTURED_TERMINAL';
    if (s === 'invalid board') return 'CAPTURED_ERROR';
    if (s === 'unknown' || s === 'nobestmove' || s === '') return 'CAPTURED_UNKNOWN';
    return null;
  }

  /**
   * Decode a raw CDB score into a typed scoreKind for Game Statistics & Accuracy.
   * Preserves valid CP scores such as -87, -89, -1050 while excluding mate/egtb/special/bound/unknown.
   */
  function decodeCdbScoreForStats(rawScore, rawMeta = {}) {
    const meta = rawMeta && typeof rawMeta === 'object' ? rawMeta : {};
    if (rawScore === null || rawScore === undefined) return { scoreKind: 'unknown', raw: rawScore, decoderVersion: DECODER_VERSION };
    if (typeof rawScore === 'object') {
      if (rawScore.bound === 'lower' || rawScore.bound === 'upper') {
        return { scoreKind: 'bound', bound: rawScore.bound, raw: rawScore.cp ?? rawScore.raw, decoderVersion: DECODER_VERSION };
      }
      if (rawScore.type === 'cp' && Number.isFinite(rawScore.cp)) {
        return decodeCdbScoreForStats(rawScore.cp, meta);
      }
      if (rawScore.type === 'mate') {
        const pliesToMate = Number.isInteger(rawScore.plies) ? rawScore.plies : (Number.isInteger(rawScore.moves) ? rawScore.moves * 2 : 0);
        return {
          scoreKind: 'mate',
          raw: rawScore.raw ?? (rawScore.sign < 0 ? -30000 + pliesToMate : 30000 - pliesToMate),
          sign: rawScore.sign < 0 ? -1 : 1,
          pliesToMate,
          movesToMate: rawScore.moves ?? Math.ceil(pliesToMate / 2),
          decoderVersion: DECODER_VERSION
        };
      }
      if (rawScore.type === 'special') {
        return { scoreKind: 'special', raw: rawScore.raw, decoderVersion: DECODER_VERSION };
      }
      return { scoreKind: 'unknown', raw: rawScore, decoderVersion: DECODER_VERSION };
    }
    if (typeof rawScore === 'string') {
      const trimmed = rawScore.trim();
      if (!trimmed || trimmed === '??' || TERMINAL_BODIES.has(trimmed.toLowerCase())) {
        return { scoreKind: 'unknown', raw: rawScore, decoderVersion: DECODER_VERSION };
      }
      if (!/^-?\d+$/.test(trimmed)) {
        return { scoreKind: 'unknown', raw: rawScore, decoderVersion: DECODER_VERSION };
      }
      rawScore = Number(trimmed);
    }
    if (!Number.isFinite(rawScore) || !Number.isInteger(rawScore)) {
      return { scoreKind: 'unknown', raw: rawScore, decoderVersion: DECODER_VERSION };
    }

    const noteStr = String(meta.note || '');
    const bound = meta.bound === 'lower' || meta.bound === 'upper' ? meta.bound
      : /lowerbound/i.test(noteStr) ? 'lower'
      : /upperbound/i.test(noteStr) ? 'upper' : null;
    if (bound) {
      return { scoreKind: 'bound', bound, raw: rawScore, decoderVersion: DECODER_VERSION };
    }

    const abs = Math.abs(rawScore);
    if (abs >= 29000 && abs <= 30000) {
      const pliesToMate = 30000 - abs;
      return {
        scoreKind: 'mate',
        raw: rawScore,
        sign: rawScore > 0 ? 1 : -1,
        pliesToMate,
        movesToMate: Math.ceil(pliesToMate / 2),
        decoderVersion: DECODER_VERSION
      };
    }

    if (meta.egtbMetric || /\begtb\b/i.test(noteStr) || (abs >= 15000 && abs < 29000)) {
      return { scoreKind: 'egtb', raw: rawScore, decoderVersion: DECODER_VERSION };
    }

    if (meta.scoreKind === 'special' || (abs >= 10000 && abs < 15000) || abs > 30000) {
      return { scoreKind: 'special', raw: rawScore, decoderVersion: DECODER_VERSION };
    }

    return { scoreKind: 'cp', cp: rawScore, raw: rawScore, decoderVersion: DECODER_VERSION };
  }

  function computePositionStats(plyRecord, opts = {}) {
    const legacyV2 = opts && opts.scoringMode === 'legacy_cp_v2';
    const candidates = Array.isArray(plyRecord?.parsedCandidates) ? plyRecord.parsedCandidates : [];
    const legalMovesCount = Number.isFinite(plyRecord?.legalMovesCount) ? plyRecord.legalMovesCount : candidates.length;
    const decodedCandidates = candidates.map(c => {
      const d = decodeCdbScoreForStats(c.score, { bound: c.bound, note: c.note, egtbMetric: c.egtbMetric, scoreKind: c.scoreKind });
      return { ...c, decoded: d };
    });

    const cpCandidates = decodedCandidates.filter(c => c.decoded.scoreKind === 'cp');
    const ratedCandidatesCount = decodedCandidates.filter(c => c.decoded.scoreKind !== 'unknown').length;
    const hasNonCpBest = decodedCandidates.some(c => ['mate', 'egtb', 'special'].includes(c.decoded.scoreKind));

    let playedCand = decodedCandidates.find(c => c.uci === plyRecord?.playedUci) || null;
    let playedDecoded = playedCand ? playedCand.decoded : null;
    if ((!playedDecoded || playedDecoded.scoreKind === 'unknown') && plyRecord?.childQueryscoreFallback?.moverPovScore !== undefined) {
      playedDecoded = decodeCdbScoreForStats(plyRecord.childQueryscoreFallback.moverPovScore, {});
    }

    if (!plyRecord || plyRecord.status === 'NOT_CAPTURED') {
      return { category: 'NOT_CAPTURED', ratedCandidatesCount, legalMovesCount };
    }
    if (plyRecord.status === 'CAPTURED_ERROR') {
      return { category: 'CAPTURED_ERROR', ratedCandidatesCount, legalMovesCount };
    }
    if (plyRecord.status === 'CAPTURED_TERMINAL' || (playedDecoded && ['mate', 'egtb', 'special'].includes(playedDecoded.scoreKind))) {
      return { category: 'MATE_EGTB_SPECIAL', ratedCandidatesCount, legalMovesCount };
    }
    if (!playedDecoded || playedDecoded.scoreKind === 'unknown' || playedDecoded.scoreKind === 'bound') {
      return {
        category: plyRecord.status === 'CAPTURED_UNKNOWN' ? 'CAPTURED_UNKNOWN' : 'UNRATED',
        ratedCandidatesCount,
        legalMovesCount
      };
    }

    // Comparable move: played is cp, >= 1 other cp candidate exists, and best observed is not mate/egtb/special.
    const bestCp = cpCandidates.length ? Math.max(...cpCandidates.map(c => c.decoded.cp)) : null;
    const otherCpCandidates = cpCandidates.filter(c => c.uci !== plyRecord.playedUci);
    if (hasNonCpBest || bestCp === null || otherCpCandidates.length < 1) {
      return {
        category: 'NO_COMPARISON',
        relativeRank: 1,
        rawRelativeRank: 1,
        playedCp: playedDecoded.cp,
        ratedCandidatesCount,
        legalMovesCount
      };
    }

    const playedCp = playedDecoded.cp;
    const rawHigherCount = cpCandidates.filter(c => c.decoded.cp > playedCp).length;
    const rawRelativeRank = 1 + rawHigherCount;
    const lossCp = Math.max(0, bestCp - playedCp);
    const bestWinPct = winPctFromCp(bestCp);
    const playedWinPct = winPctFromCp(playedCp);
    const dWin = Math.max(0, bestWinPct - playedWinPct);

    if (legacyV2) {
      const points = Math.max(0, 100 - lossCp);
      return {
        category: 'COMPARABLE',
        relativeRank: rawRelativeRank,
        rawRelativeRank,
        playedCp,
        bestCp,
        lossCp,
        dWin,
        points,
        ratedCandidatesCount,
        legalMovesCount
      };
    }

    const meaningfullyBetterCount = cpCandidates.filter(
      c => (c.decoded.cp - playedCp) > TIE_BAND_CP && (winPctFromCp(c.decoded.cp) - playedWinPct) > TIE_BAND_DWIN
    ).length;
    const relativeRank = 1 + meaningfullyBetterCount;
    const inTieBand = lossCp <= TIE_BAND_CP || dWin <= TIE_BAND_DWIN;
    const dWinEff = Math.max(0, dWin - TIE_BAND_DWIN);
    const points = inTieBand
      ? 100
      : 100 * Math.exp(-rankLambda(relativeRank) * Math.pow(dWinEff, WEIBULL_POWER));

    return {
      category: 'COMPARABLE',
      relativeRank,
      rawRelativeRank,
      playedCp,
      bestCp,
      lossCp,
      dWin,
      inTieBand,
      points,
      ratedCandidatesCount,
      legalMovesCount
    };
  }

  function computeGameStatistics(snapshot, opts = {}) {
    const positions = Array.isArray(snapshot?.positions) ? snapshot.positions : [];
    const totalPlies = positions.length;
    const maxOpeningPly = Number.isInteger(opts.maxOpeningPly) ? opts.maxOpeningPly : 16;
    const scoringMode = opts.scoringMode === 'legacy_cp_v2' ? 'legacy_cp_v2' : 'cdb_weighted_v3';
    let comparableCount = 0;
    let comparableNoOpeningCount = 0;
    let noComparisonCount = 0;
    let unratedCount = 0;
    let mateEgtbSpecialCount = 0;
    let notCapturedCount = 0;
    let capturedUnknownCount = 0;
    let capturedErrorCount = 0;
    let ratedCandidatesSum = 0;
    let legalMovesSum = 0;

    const white = { comparable: 0, pointsSum: 0, opening: 0, noOpeningComparable: 0, noOpeningPointsSum: 0, ranks: [0, 0, 0, 0, 0], outOfTop5: 0 };
    const black = { comparable: 0, pointsSum: 0, opening: 0, noOpeningComparable: 0, noOpeningPointsSum: 0, ranks: [0, 0, 0, 0, 0], outOfTop5: 0 };
    const perPly = [];
    let inOpening = true;
    let openingEndPly = -1;
    let lastComparablePly = -1;
    let lastCapturedPly = -1;

    for (let i = 0; i < totalPlies; i++) {
      const rec = positions[i];
      const st = computePositionStats(rec, { scoringMode });
      const isBlack = rec?.sideToMove === 'b' || (rec?.preMoveFen && rec.preMoveFen.split(' ')[1] === 'b') || (i % 2 === 1);
      const ply = Number.isInteger(rec?.ply) ? rec.ply : i;
      if (ply >= maxOpeningPly || (st.category === 'COMPARABLE' && st.lossCp > 25)) {
        inOpening = false;
      }
      const isOpening = inOpening && ply < maxOpeningPly;
      if (isOpening) openingEndPly = ply;
      if (st.category !== 'NOT_CAPTURED' && st.category !== 'UNRATED' && st.category !== 'CAPTURED_UNKNOWN' && st.category !== 'CAPTURED_ERROR') {
        lastCapturedPly = ply;
      }
      if (st.category === 'COMPARABLE') {
        lastComparablePly = ply;
      }

      perPly.push({
        ...st,
        ply,
        playedUci: rec?.playedUci || '',
        side: isBlack ? 'b' : 'w',
        isOpening
      });
      ratedCandidatesSum += st.ratedCandidatesCount || 0;
      legalMovesSum += st.legalMovesCount || 0;

      const side = isBlack ? black : white;

      if (st.category === 'NOT_CAPTURED') notCapturedCount++;
      else if (st.category === 'CAPTURED_ERROR') capturedErrorCount++;
      else if (st.category === 'CAPTURED_UNKNOWN') { capturedUnknownCount++; unratedCount++; }
      else if (st.category === 'UNRATED') unratedCount++;
      else if (st.category === 'MATE_EGTB_SPECIAL') mateEgtbSpecialCount++;
      else if (st.category === 'NO_COMPARISON') noComparisonCount++;
      else if (st.category === 'COMPARABLE') {
        comparableCount++;
        side.comparable++;
        side.pointsSum += st.points;
        if (isOpening) {
          side.opening++;
        } else {
          comparableNoOpeningCount++;
          side.noOpeningComparable++;
          side.noOpeningPointsSum += st.points;
          if (st.relativeRank >= 1 && st.relativeRank <= 5) side.ranks[st.relativeRank - 1]++;
          else side.outOfTop5++;
        }
      }
    }

    const overallPointsSum = white.pointsSum + black.pointsSum;
    const whiteAccuracy = white.comparable > 0 ? white.pointsSum / white.comparable : null;
    const blackAccuracy = black.comparable > 0 ? black.pointsSum / black.comparable : null;
    const overallAccuracy = comparableCount > 0 ? overallPointsSum / comparableCount : null;

    const noOpeningPointsSum = white.noOpeningPointsSum + black.noOpeningPointsSum;
    const whiteAccuracyNoOpening = white.noOpeningComparable > 0 ? white.noOpeningPointsSum / white.noOpeningComparable : null;
    const blackAccuracyNoOpening = black.noOpeningComparable > 0 ? black.noOpeningPointsSum / black.noOpeningComparable : null;
    const overallAccuracyNoOpening = comparableNoOpeningCount > 0 ? noOpeningPointsSum / comparableNoOpeningCount : null;

    const candidateCoveragePct = legalMovesSum > 0 ? (ratedCandidatesSum / legalMovesSum) * 100 : 0;

    const formatAccuracy = (acc, comp, total) => acc === null
      ? `— (0/${total})`
      : `${acc.toFixed(2)}% · ${comp} primerljivih potez od ${total}`;

    return {
      decoderVersion: DECODER_VERSION,
      scoringMode,
      source: snapshot?.source || null,
      sourceDatasetId: snapshot?.sourceDatasetId || null,
      learnMode: snapshot?.learnMode || null,
      totalPlies,
      openingEndPly,
      lastComparablePly,
      lastCapturedPly,
      comparableCount,
      comparableNoOpeningCount,
      openingCount: white.opening + black.opening,
      noComparisonCount,
      unratedCount,
      mateEgtbSpecialCount,
      notCapturedCount,
      capturedUnknownCount,
      capturedErrorCount,
      ratedCandidatesSum,
      legalMovesSum,
      candidateCoveragePct,
      lowCoverageWarning: candidateCoveragePct < 25,
      whiteAccuracy,
      blackAccuracy,
      overallAccuracy,
      whiteAccuracyNoOpening,
      blackAccuracyNoOpening,
      overallAccuracyNoOpening,
      white,
      black,
      perPly,
      formattedOverall: formatAccuracy(overallAccuracy, comparableCount, totalPlies),
      formattedNoOpening: formatAccuracy(overallAccuracyNoOpening, comparableNoOpeningCount, totalPlies)
    };
  }

  function getMovesForRankBucket(stats, side, bucket) {
    const list = Array.isArray(stats?.perPly) ? stats.perPly : [];
    return list.filter(entry => {
      if (entry.category !== 'COMPARABLE') return false;
      if (side && entry.side !== side) return false;
      if (bucket === 'opening') return Boolean(entry.isOpening);
      if (entry.isOpening) return false;
      if (bucket === 'outOfTop5') return entry.relativeRank > 5;
      return entry.relativeRank === bucket;
    });
  }

  return {
    DECODER_VERSION,
    WIN_PCT_K,
    TIE_BAND_CP,
    TIE_BAND_DWIN,
    WEIBULL_POWER,
    winPctFromCp,
    rankLambda,
    formatComparableEntry,
    classifyRootBody,
    decodeCdbScoreForStats,
    computePositionStats,
    computeGameStatistics,
    getMovesForRankBucket
  };
});
