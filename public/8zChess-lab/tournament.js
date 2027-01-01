/* 8zChess Web PWA — Paired TCEC Internal Tournament Engine, Adjudication & Persistence
 * Supports paired color-swapped tournaments (8zVC vs CDB+8zVC & 8zVC vs 8zVC) over built-in
 * CC0-1.0 UHO 4060 v4 DEV openings, smart endgame draw/resign adjudication, Pentanomial/ΔElo
 * scoreboard, continuous full-PGN saving (localStorage z8chess_tournament_v1 + IndexedDB),
 * and full F5/reboot resume & 1-click tournament PGN export.
 * Pure ES module (browser + Node unit-test safe).
 * SPDX-License-Identifier: MIT
 */

export const TOURNAMENT_KEY = '8zchess_lab_tournament_v1';
export const TOURNAMENT_SCHEMA = '8zchess.lab.tournament.v1';
export const TOURNAMENT_GAME_COUNTS = [2, 4, 10, 20, 40, 60, 100, 200];
export const TOURNAMENT_MATCHUPS = ['z8vcVsCdb', 'engineVsEngine', 'z8vcVsSf19', 'z8vcVsCdbSf19'];

export function isCdbTournamentMatchup(matchup) {
  return matchup === 'z8vcVsCdb' || matchup === 'cdbVsZ8vc' || matchup === 'z8vcVsCdbSf19' || matchup === 'cdbSf19VsZ8vc';
}

export function isSf19TournamentMatchup(matchup) {
  return matchup === 'z8vcVsSf19' || matchup === 'sf19VsZ8vc' || matchup === 'z8vcVsCdbSf19' || matchup === 'cdbSf19VsZ8vc';
}

export function resolveMatchupLabels(matchup) {
  if (matchup === 'engineVsEngine') return { playerALabel: '8zVC (A)', playerBLabel: '8zVC (B)' };
  if (matchup === 'z8vcVsSf19' || matchup === 'sf19VsZ8vc') return { playerALabel: '8zVC', playerBLabel: 'SF19' };
  if (matchup === 'z8vcVsCdbSf19' || matchup === 'cdbSf19VsZ8vc') return { playerALabel: '8zVC', playerBLabel: 'CDB+SF19' };
  return { playerALabel: '8zVC', playerBLabel: 'CDB+8zVC' };
}

const IDB_NAME = '8zchess_lab_tournaments_db';
const IDB_STORE = 'tournaments';
const IDB_VERSION = 1;

export function createTournament({
  matchup = 'z8vcVsCdb',
  totalGames = 10,
  timeControlId = 'blitz3_2',
  strengthId = 'max',
  cdbMovePolicy = 'best',
  adjudicate = true,
  opponentBackendLabel = '',
  openings = [],
  now = Date.now(),
} = {}) {
  const validMatchup = TOURNAMENT_MATCHUPS.includes(matchup) ? matchup : 'z8vcVsCdb';
  const labels = resolveMatchupLabels(validMatchup);
  const count = TOURNAMENT_GAME_COUNTS.includes(Number(totalGames))
    ? Number(totalGames)
    : Math.max(2, Math.min(200, Math.floor((Number(totalGames) || 2) / 2) * 2));
  const pairCount = Math.max(1, count / 2);
  const seq = (Array.isArray(openings) ? openings : []).slice(0, pairCount).map((o, idx) => ({
    id: String(o.id || `TCEC-${String(idx + 1).padStart(3, '0')}`),
    eco: String(o.eco || 'UHO'),
    name: String(o.name || `TCEC Opening #${idx + 1}`),
    adv: o.adv === 'black' ? 'black' : (o.adv === 'white' ? 'white' : null),
    cp: Number.isFinite(Number(o.cp)) ? Math.round(Number(o.cp)) : null,
    fen: String(o.fen || ''),
  }));

  return {
    schema: TOURNAMENT_SCHEMA,
    id: `tourn_${now}_${Math.floor(Math.random() * 10000)}`,
    createdAt: now,
    updatedAt: now,
    matchup: validMatchup,
    playerALabel: labels.playerALabel,
    playerBLabel: labels.playerBLabel,
    opponentBackendLabel: String(opponentBackendLabel || ''),
    totalGames: seq.length * 2,
    pairCount: seq.length,
    timeControlId: String(timeControlId || 'blitz3_2'),
    strengthId: String(strengthId || 'max'),
    cdbMovePolicy: cdbMovePolicy === 'variety' ? 'variety' : 'best',
    adjudicate: adjudicate !== false,
    openings: seq,
    games: [],
    currentGameIndex: 0,
    status: 'running', // 'running' | 'paused' | 'completed'
    pgnsInIdb: false,
  };
}

/**
 * Returns the exact paired game spec for 0-based `index`:
 *  - leg 0 (Round P.1): Player A plays White, Player B plays Black
 *  - leg 1 (Round P.2): Player B plays White, Player A plays Black (exact same TCEC opening!)
 */
export function getGameSpecForIndex(tourn, index) {
  if (!tourn || !Array.isArray(tourn.openings) || !tourn.openings.length) return null;
  const idx = Math.floor(Number(index) || 0);
  if (idx < 0 || idx >= tourn.totalGames) return null;
  const pairIndex = Math.floor(idx / 2);
  const leg = idx % 2;
  const opening = tourn.openings[pairIndex];
  if (!opening) return null;

  const isSwap = leg === 1;
  let playMode;
  if (tourn.matchup === 'engineVsEngine') {
    playMode = 'engineVsEngine';
  } else if (tourn.matchup === 'z8vcVsSf19') {
    playMode = isSwap ? 'sf19VsZ8vc' : 'z8vcVsSf19';
  } else if (tourn.matchup === 'z8vcVsCdbSf19') {
    playMode = isSwap ? 'cdbSf19VsZ8vc' : 'z8vcVsCdbSf19';
  } else {
    playMode = isSwap ? 'cdbVsZ8vc' : 'z8vcVsCdb';
  }

  const firstTurn = String(opening.fen || '').trim().split(/\s+/)[1] === 'b' ? 'b' : 'w';
  return {
    index: idx,
    gameNumber: idx + 1,
    totalGames: tourn.totalGames,
    pairIndex,
    leg,
    round: `${pairIndex + 1}.${leg + 1}`,
    opening,
    openingAdv: opening.adv === 'black' ? 'black' : (opening.adv === 'white' ? 'white' : null),
    openingCp: Number.isFinite(Number(opening.cp)) ? Math.round(Number(opening.cp)) : null,
    firstTurn,
    playMode,
    whiteSide: isSwap ? 'B' : 'A',
    blackSide: isSwap ? 'A' : 'B',
    whiteLabel: isSwap ? tourn.playerBLabel : tourn.playerALabel,
    blackLabel: isSwap ? tourn.playerALabel : tourn.playerBLabel,
  };
}

// ── Smart Endgame Adjudication (Draw & Resign, Zero False Mate Triggers) ──
export function createAdjudicationTracker() {
  return {
    drawStreak: 0,
    resignSide: null, // 'w' | 'b' | null
    resignStreak: 0,
  };
}

/**
 * Evaluates smart endgame adjudication after a move with a verified engine score:
 *  - Draw: |eval| <= 12 cp for 10 consecutive plies after move 40 with 0 captures/pawn pushes (halfmoveClock >= 10)
 *  - Resign: 1000 <= |eval| < 85000 cp (non-mate decisive score) for 6 consecutive plies for the same side
 *    (forced mates >= 85000 play out to true checkmate -> 0 false mate triggers!)
 */
export function stepAdjudicationTracker(
  tracker,
  { fullmove = 1, halfmoveClock = 0, scoreCpWhite = 0, isCaptureOrPawn = false, isEngineEvaluated = true } = {}
) {
  if (!tracker) return { adjudicated: false };
  if (!isEngineEvaluated || !Number.isFinite(Number(scoreCpWhite))) {
    return { adjudicated: false };
  }

  const cp = Math.round(Number(scoreCpWhite));
  const absCp = Math.abs(cp);

  // Forced mate scores (>= 85000): never false-resign/draw — let engine deliver actual checkmate!
  if (absCp >= 85000) {
    tracker.drawStreak = 0;
    tracker.resignSide = null;
    tracker.resignStreak = 0;
    return { adjudicated: false };
  }

  // Draw streak check
  if (isCaptureOrPawn || halfmoveClock <= 0 || absCp > 12) {
    tracker.drawStreak = 0;
  } else if (fullmove >= 40) {
    tracker.drawStreak += 1;
  } else {
    tracker.drawStreak = 0;
  }

  if (tracker.drawStreak >= 10 && fullmove >= 40 && halfmoveClock >= 10) {
    return {
      adjudicated: true,
      type: 'adjudicatedDraw',
      winner: null,
      result: '1/2-1/2',
      termination: 'adjudication (draw)',
    };
  }

  // Resign streak check
  if (cp >= 1000) {
    if (tracker.resignSide === 'w') tracker.resignStreak += 1;
    else {
      tracker.resignSide = 'w';
      tracker.resignStreak = 1;
    }
  } else if (cp <= -1000) {
    if (tracker.resignSide === 'b') tracker.resignStreak += 1;
    else {
      tracker.resignSide = 'b';
      tracker.resignStreak = 1;
    }
  } else {
    tracker.resignSide = null;
    tracker.resignStreak = 0;
  }

  if (tracker.resignStreak >= 6 && tracker.resignSide) {
    return {
      adjudicated: true,
      type: 'adjudicatedResign',
      winner: tracker.resignSide,
      result: tracker.resignSide === 'w' ? '1-0' : '0-1',
      termination: 'adjudication (resign)',
    };
  }

  return { adjudicated: false };
}

export function scoreForPlayerA(result, whiteSide) {
  if (result === '1/2-1/2') return 0.5;
  if (result === '1-0') return whiteSide === 'A' ? 1.0 : 0.0;
  if (result === '0-1') return whiteSide === 'B' ? 1.0 : 0.0;
  return 0.5;
}

export function recordTournamentGame(tourn, {
  index,
  result,
  termination = 'normal',
  plies = 0,
  cdbMoves = null,
  finalEvalCpWhite = null,
  telemetry = null,
  pgn = '',
  whiteName = '',
  blackName = '',
  finishedAt = Date.now(),
}) {
  if (!tourn) return null;
  const spec = getGameSpecForIndex(tourn, index);
  if (!spec) return null;

  const scoreA = scoreForPlayerA(result, spec.whiteSide);
  const parsedCdb = (cdbMoves !== null && cdbMoves !== undefined && Number.isFinite(Number(cdbMoves)))
    ? Math.max(0, Math.floor(Number(cdbMoves)))
    : null;
  const parsedEval = (finalEvalCpWhite !== null && finalEvalCpWhite !== undefined && Number.isFinite(Number(finalEvalCpWhite)))
    ? Math.round(Number(finalEvalCpWhite))
    : null;
  const rec = {
    index: spec.index,
    round: spec.round,
    pairIndex: spec.pairIndex,
    leg: spec.leg,
    openingId: spec.opening.id,
    openingEco: spec.opening.eco,
    openingName: spec.opening.name,
    openingAdv: spec.opening.adv === 'black' ? 'black' : (spec.opening.adv === 'white' ? 'white' : null),
    openingCp: Number.isFinite(Number(spec.opening.cp)) ? Math.round(Number(spec.opening.cp)) : null,
    openingFen: spec.opening.fen,
    whiteSide: spec.whiteSide,
    blackSide: spec.blackSide,
    whiteName: whiteName || spec.whiteLabel,
    blackName: blackName || spec.blackLabel,
    result,
    scoreForA: scoreA,
    termination: String(termination || 'normal'),
    plies: Math.max(0, Math.floor(Number(plies) || 0)),
    cdbMoves: parsedCdb,
    finalEvalCpWhite: parsedEval,
    ...(telemetry ? { telemetry } : {}),
    pgn: String(pgn || ''),
    finishedAt,
  };

  const existingPos = tourn.games.findIndex((g) => g.index === spec.index);
  if (existingPos >= 0) {
    tourn.games[existingPos] = rec;
  } else {
    tourn.games.push(rec);
    tourn.games.sort((a, b) => a.index - b.index);
  }

  tourn.currentGameIndex = tourn.games.length;
  tourn.updatedAt = finishedAt;
  if (tourn.games.length >= tourn.totalGames) {
    tourn.status = 'completed';
  }
  return rec;
}

// Pure-JS Abramowitz & Stegun 7.1.26 error function approximation (max |err| < 1.5e-7)
function erfApprox(x) {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly = (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  return sign * (1 - poly * Math.exp(-ax * ax));
}

function normalCdf(z) {
  return 0.5 * (1 + erfApprox(z / Math.SQRT2));
}

function logisticElo(scoreFrac) {
  return -400 * Math.log10(1 / scoreFrac - 1);
}

export function classifyTerminationKey(termination) {
  const raw = String(termination || '').trim().toLowerCase();
  if (raw.includes('resign')) return 'resign';
  if (raw.includes('adjudication') && raw.includes('draw')) return 'adjDraw';
  if (raw.includes('stalemate')) return 'stalemate';
  if (raw.includes('insufficient')) return 'insufficient';
  if (raw === 'normal' || raw === 'checkmate' || raw.includes('checkmate')) return 'checkmate';
  if (raw.includes('threefold') || raw.includes('repetition')) return 'threefold';
  if (raw.includes('50-move') || raw.includes('fifty')) return 'fiftyMove';
  if (raw.includes('time')) return 'timeout';
  return 'other';
}

function computeMedian(sortedNums) {
  const n = sortedNums.length;
  if (!n) return 0;
  const mid = Math.floor(n / 2);
  return n % 2 === 1 ? sortedNums[mid] : (sortedNums[mid - 1] + sortedNums[mid]) / 2;
}

/**
 * Computes full tournament statistics: W/D/L, Pentanomial [LL, LD, WL+DD, WD, WW] with separate
 * DD & WL, ΔElo + 95% CI + LOS % (from pentanomial pairs), color breakdown, termination breakdown,
 * game length (mean/median/min/max), ChessDB moves per game, and paired opening outcomes.
 */
export function computeTournamentStats(tourn) {
  const games = (Array.isArray(tourn?.games) ? tourn.games : [])
    .slice()
    .sort((a, b) => (Number(a.index) || 0) - (Number(b.index) || 0));

  let winsA = 0;
  let draws = 0;
  let lossesA = 0;
  let scoreA = 0;

  const aWhite = { games: 0, wins: 0, draws: 0, losses: 0, score: 0, pct: 0.5 };
  const aBlack = { games: 0, wins: 0, draws: 0, losses: 0, score: 0, pct: 0.5 };
  const overall = { whiteWins: 0, draws: 0, blackWins: 0, total: games.length };
  const whiteAdv = { pairs: 0, games: 0, wins: 0, draws: 0, losses: 0, score: 0, pct: 0.5 };
  const blackAdv = { pairs: 0, games: 0, wins: 0, draws: 0, losses: 0, score: 0, pct: 0.5 };

  const terminations = {
    resign: 0,
    adjDraw: 0,
    checkmate: 0,
    threefold: 0,
    fiftyMove: 0,
    timeout: 0,
    stalemate: 0,
    insufficient: 0,
    other: 0,
  };

  const pliesList = [];
  const cdbCounts = [];
  const byPair = new Map();

  for (const g of games) {
    const s = Number.isFinite(Number(g.scoreForA)) ? Number(g.scoreForA) : scoreForPlayerA(g.result, g.whiteSide);
    scoreA += s;
    if (s === 1) winsA += 1;
    else if (s === 0) lossesA += 1;
    else draws += 1;

    // Color split for Side A
    const colorBucket = g.whiteSide === 'A' ? aWhite : aBlack;
    colorBucket.games += 1;
    colorBucket.score += s;
    if (s === 1) colorBucket.wins += 1;
    else if (s === 0) colorBucket.losses += 1;
    else colorBucket.draws += 1;

    // Overall board color result
    if (g.result === '1-0') overall.whiteWins += 1;
    else if (g.result === '0-1') overall.blackWins += 1;
    else overall.draws += 1;

    // Termination breakdown
    const tKey = classifyTerminationKey(g.termination);
    terminations[tKey] += 1;

    // Game length (plies played after opening)
    const p = Math.max(0, Math.floor(Number(g.plies) || 0));
    pliesList.push(p);

    // Tracked actual ChessDB moves played in this game
    if (g.cdbMoves !== null && g.cdbMoves !== undefined && Number.isFinite(Number(g.cdbMoves))) {
      cdbCounts.push(Math.max(0, Math.floor(Number(g.cdbMoves))));
    }

    const pIdx = Number.isFinite(Number(g.pairIndex)) ? Number(g.pairIndex) : Math.floor((Number(g.index) || 0) / 2);
    const opMeta = Array.isArray(tourn?.openings) ? tourn.openings[pIdx] : null;
    const resolvedAdv = g.openingAdv === 'black' || opMeta?.adv === 'black'
      ? 'black'
      : ((g.openingAdv === 'white' || opMeta?.adv === 'white') ? 'white' : null);
    const resolvedCp = Number.isFinite(Number(g.openingCp))
      ? Math.round(Number(g.openingCp))
      : (Number.isFinite(Number(opMeta?.cp)) ? Math.round(Number(opMeta.cp)) : null);

    if (resolvedAdv === 'white' || resolvedAdv === 'black') {
      const advBucket = resolvedAdv === 'white' ? whiteAdv : blackAdv;
      advBucket.games += 1;
      advBucket.score += s;
      if (s === 1) advBucket.wins += 1;
      else if (s === 0) advBucket.losses += 1;
      else advBucket.draws += 1;
    }

    let pairEntry = byPair.get(pIdx);
    if (!pairEntry) {
      pairEntry = {
        pairIndex: pIdx,
        pairNumber: pIdx + 1,
        openingId: String(g.openingId || ''),
        openingEco: String(g.openingEco || ''),
        openingName: String(g.openingName || `Opening #${pIdx + 1}`),
        openingAdv: resolvedAdv,
        openingCp: resolvedCp,
        game1: null,
        game2: null,
      };
      byPair.set(pIdx, pairEntry);
    }
    const leg = g.leg === 1 || (Number(g.index) % 2 === 1) ? 1 : 0;
    if (leg === 0) pairEntry.game1 = g;
    else pairEntry.game2 = g;
  }

  aWhite.pct = aWhite.games > 0 ? aWhite.score / aWhite.games : 0.5;
  aBlack.pct = aBlack.games > 0 ? aBlack.score / aBlack.games : 0.5;
  whiteAdv.pct = whiteAdv.games > 0 ? whiteAdv.score / whiteAdv.games : 0.5;
  blackAdv.pct = blackAdv.games > 0 ? blackAdv.score / blackAdv.games : 0.5;

  // Pentanomial buckets for completed pairs [LL, LD, WL+DD, WD, WW] + separate DD & WL
  const ptnml = [0, 0, 0, 0, 0];
  let ptnmlDD = 0;
  let ptnmlWL = 0;
  let completedPairs = 0;

  const pairs = Array.from(byPair.values())
    .sort((a, b) => a.pairIndex - b.pairIndex)
    .map((entry) => {
      const complete = Boolean(entry.game1 && entry.game2);
      let pairScoreA = null;
      let outcome = '…';
      let isDecisive = false;
      if (complete) {
        completedPairs += 1;
        if (entry.openingAdv === 'white') whiteAdv.pairs += 1;
        else if (entry.openingAdv === 'black') blackAdv.pairs += 1;
        const s1 = Number(entry.game1.scoreForA);
        const s2 = Number(entry.game2.scoreForA);
        pairScoreA = s1 + s2;
        const bucket = Math.max(0, Math.min(4, Math.round(pairScoreA * 2)));
        ptnml[bucket] += 1;
        if (bucket === 0) { outcome = 'LL'; isDecisive = true; }
        else if (bucket === 1) { outcome = 'LD'; isDecisive = true; }
        else if (bucket === 2) {
          if (s1 === 0.5 && s2 === 0.5) {
            ptnmlDD += 1;
            outcome = 'DD';
          } else {
            ptnmlWL += 1;
            outcome = 'WL';
          }
        }
        else if (bucket === 3) { outcome = 'WD'; isDecisive = true; }
        else { outcome = 'WW'; isDecisive = true; }
      }
      return {
        ...entry,
        complete,
        scoreA: pairScoreA,
        outcome,
        isDecisive,
      };
    });

  const decisivePairs = pairs.filter((p) => p.isDecisive);

  const completed = games.length;
  const scoreB = Math.max(0, completed - scoreA);
  const pctA = completed > 0 ? (scoreA / completed) : 0.5;
  const pctB = 1 - pctA;

  let eloDiff = null;
  let eloStr = '—';
  let eloExactStr = '—';
  if (completed > 0) {
    if (scoreA === completed) {
      eloDiff = 400;
      eloStr = '+∞';
      eloExactStr = '+∞';
    } else if (scoreA === 0) {
      eloDiff = -400;
      eloStr = '-∞';
      eloExactStr = '-∞';
    } else {
      const rawElo = logisticElo(pctA);
      eloDiff = Math.round(rawElo * 10) / 10;
      const roundedInt = Math.round(rawElo);
      eloStr = roundedInt > 0 ? `+${roundedInt}` : `${roundedInt}`;
      eloExactStr = eloDiff > 0 ? `+${eloDiff.toFixed(1)}` : eloDiff.toFixed(1);
    }
  }

  // Pentanomial-based 95% CI and LOS (Fishtest / fastchess standard)
  let eloCi95 = null;
  let losPct = null;
  if (completedPairs >= 1) {
    const N = completedPairs;
    const vals = [0, 0.25, 0.5, 0.75, 1.0];
    let mu = 0;
    for (let k = 0; k < 5; k++) mu += (ptnml[k] / N) * vals[k];
    let variance = 0;
    for (let k = 0; k < 5; k++) {
      const d = vals[k] - mu;
      variance += (ptnml[k] / N) * d * d;
    }
    const se = Math.sqrt(variance / N);

    if (se > 1e-12) {
      const z = (mu - 0.5) / se;
      losPct = Math.round(normalCdf(z) * 1000) / 10;
      const z95 = 1.959963984540054;
      const sLo = mu - z95 * se;
      const sHi = mu + z95 * se;
      if (sLo > 0 && sHi < 1) {
        const halfWidth = (logisticElo(sHi) - logisticElo(sLo)) / 2;
        eloCi95 = Math.round(halfWidth * 10) / 10;
      } else if (mu > 0 && mu < 1) {
        const deriv = 400 / (Math.LN10 * mu * (1 - mu));
        eloCi95 = Math.round(deriv * z95 * se * 10) / 10;
      }
    } else {
      if (mu > 0.5) losPct = 100.0;
      else if (mu < 0.5) losPct = 0.0;
      else losPct = 50.0;
      eloCi95 = completedPairs >= 2 ? 0.0 : null;
    }
  }

  // Game length stats (moves = plies / 2 for avg/median, ceil(plies / 2) for integer min/max)
  const sortedPlies = pliesList.slice().sort((a, b) => a - b);
  const sumPlies = sortedPlies.reduce((acc, v) => acc + v, 0);
  const avgPlies = sortedPlies.length ? sumPlies / sortedPlies.length : 0;
  const medianPlies = computeMedian(sortedPlies);
  const minPlies = sortedPlies.length ? sortedPlies[0] : 0;
  const maxPlies = sortedPlies.length ? sortedPlies[sortedPlies.length - 1] : 0;

  const length = {
    count: sortedPlies.length,
    avgPlies: Math.round(avgPlies * 10) / 10,
    medianPlies: Math.round(medianPlies * 10) / 10,
    minPlies,
    maxPlies,
    avgMoves: Math.round((avgPlies / 2) * 10) / 10,
    medianMoves: Math.round((medianPlies / 2) * 10) / 10,
    minMoves: Math.ceil(minPlies / 2),
    maxMoves: Math.ceil(maxPlies / 2),
  };

  // Actual ChessDB moves stats
  const totalCdb = cdbCounts.reduce((acc, v) => acc + v, 0);
  const cdb = {
    trackedGames: cdbCounts.length,
    totalMoves: totalCdb,
    avgMoves: cdbCounts.length ? Math.round((totalCdb / cdbCounts.length) * 10) / 10 : null,
    minMoves: cdbCounts.length ? Math.min(...cdbCounts) : null,
    maxMoves: cdbCounts.length ? Math.max(...cdbCounts) : null,
  };

  return {
    completed,
    totalGames: Number(tourn?.totalGames) || 0,
    pairCount: Number(tourn?.pairCount) || Math.floor((Number(tourn?.totalGames) || 0) / 2),
    playerALabel: String(tourn?.playerALabel || '8zVC'),
    playerBLabel: String(tourn?.playerBLabel || 'CDB+8zVC'),
    winsA,
    draws,
    lossesA,
    scoreA,
    scoreB,
    pctA,
    pctB,
    completedPairs,
    ptnml,
    ptnmlDD,
    ptnmlWL,
    eloDiff,
    eloStr,
    eloExactStr,
    eloCi95,
    losPct,
    byColor: { aWhite, aBlack, overall },
    byAdv: { whiteAdv, blackAdv },
    terminations,
    length,
    cdb,
    pairs,
    decisivePairs,
  };
}

export function getTournamentExportBaseName(tourn, now = Date.now()) {
  const done = Array.isArray(tourn?.games) ? tourn.games.length : 0;
  const total = Number(tourn?.totalGames) || done;
  const d = new Date(now);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `8zChess_TCEC_Tournament_${done}of${total}_${yyyy}-${mm}-${dd}`;
}

function fmtNum(val, decimals = 1, lang = 'sl') {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  const s = Number(val).toFixed(decimals);
  return lang === 'sl' ? s.replace('.', ',') : s;
}

function fmtScoreHalf(val, lang = 'sl') {
  const n = Number(val) || 0;
  const s = Number.isInteger(n) ? `${n}.0` : n.toFixed(1);
  return lang === 'sl' ? s.replace('.', ',') : s;
}

function mdEsc(str) {
  return String(str ?? '').replaceAll('|', '\\|').replace(/\r?\n/g, ' ').trim();
}

export function buildTournamentMarkdownReport(
  tourn,
  { lang = 'sl', timeControlLabel = '', strengthLabel = '', now = Date.now() } = {}
) {
  if (!tourn) return '';
  const isSl = lang === 'sl';
  const st = computeTournamentStats(tourn);
  const d = new Date(now);
  const dateIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const pctSep = isSl ? ' %' : '%';
  const sideA = st.playerALabel;
  const sideB = st.playerBLabel;

  const eloLine = st.eloExactStr === '—'
    ? '—'
    : `${isSl ? st.eloExactStr.replace('.', ',') : st.eloExactStr}${st.eloCi95 != null ? ` ± ${fmtNum(st.eloCi95, 1, lang)}` : ''}`;
  const losLine = st.losPct != null ? `${fmtNum(st.losPct, 1, lang)}${pctSep}` : '—';

  const statusText = tourn.status === 'completed'
    ? (isSl ? 'Zaključen' : 'Completed')
    : (tourn.status === 'paused' ? (isSl ? 'Premor' : 'Paused') : (isSl ? 'V teku' : 'Running'));

  const termLabels = isSl
    ? {
        resign: 'Predaja (razsodba)',
        adjDraw: 'Remi (razsodba)',
        checkmate: 'Šah-mat',
        threefold: '3× ponovitev pozicije',
        fiftyMove: 'Pravilo 50 potez',
        timeout: 'Čas je potekel',
        stalemate: 'Pat',
        insufficient: 'Premalo materiala',
        other: 'Ostalo',
      }
    : {
        resign: 'Resign adjudication',
        adjDraw: 'Draw adjudication',
        checkmate: 'Checkmate',
        threefold: 'Threefold repetition',
        fiftyMove: '50-move rule',
        timeout: 'Time forfeit',
        stalemate: 'Stalemate',
        insufficient: 'Insufficient material',
        other: 'Other',
      };

  const lines = [];
  lines.push(`# 8zChess TCEC ${isSl ? 'Poročilo turnirja' : 'Tournament Report'} — ${sideA} vs ${sideB}`);
  lines.push('');
  lines.push(`- **${isSl ? 'Datum' : 'Date'}:** ${dateIso}`);
  lines.push(`- **${isSl ? 'Dvoboj' : 'Matchup'}:** ${sideA} vs ${sideB}`);
  lines.push(`- **${isSl ? 'Stanje' : 'Status'}:** ${statusText} (${st.completed}/${st.totalGames} ${isSl ? 'partij' : 'games'} · ${st.completedPairs}/${st.pairCount} ${isSl ? 'parov' : 'pairs'})`);
  if (timeControlLabel || tourn.timeControlId) {
    lines.push(`- **${isSl ? 'Časovni format' : 'Time Control'}:** ${timeControlLabel || tourn.timeControlId}`);
  }
  if (strengthLabel || tourn.strengthId) {
    lines.push(`- **${isSl ? 'Jakost' : 'Strength'}:** ${strengthLabel || tourn.strengthId}`);
  }
  if (isSf19TournamentMatchup(tourn.matchup)) {
    const oppLbl = tourn.opponentBackendLabel || 'Stockfish 19';
    lines.push(`- **${isSl ? 'Pogon nasprotnika' : 'Opponent Engine'}:** ${oppLbl} (GPL-3.0-only external UCI)`);
  }
  if (isCdbTournamentMatchup(tourn.matchup)) {
    lines.push(`- **${isSl ? 'Izbira potez ChessDB' : 'ChessDB Policy'}:** ${tourn.cdbMovePolicy === 'variety' ? (isSl ? 'Raznolika (≤ 10 cp)' : 'Variety (≤ 10 cp)') : (isSl ? 'Najboljša (#1)' : 'Best (#1)')}`);
  }
  lines.push(`- **${isSl ? 'Pametna razsodba končnic' : 'Smart Endgame Adjudication'}:** ${tourn.adjudicate !== false ? (isSl ? 'VKLOPLJENA' : 'ON') : (isSl ? 'IZKLOPLJENA' : 'OFF')}`);
  lines.push('');

  // Main Result
  lines.push(`## 1. ${isSl ? 'Glavni izid in statistika' : 'Main Result & Statistics'}`);
  lines.push('');
  lines.push(`| ${isSl ? 'Kazalnik' : 'Metric'} | ${isSl ? 'Vrednost' : 'Value'} |`);
  lines.push('| :--- | :--- |');
  lines.push(`| **${sideA} vs ${sideB}** | **${fmtScoreHalf(st.scoreA, lang)} – ${fmtScoreHalf(st.scoreB, lang)} (${fmtNum(st.pctA * 100, 1, lang)}${pctSep})** |`);
  lines.push(`| **+W =D -L (${sideA})** | **+${st.winsA} =${st.draws} -${st.lossesA}** |`);
  lines.push(`| **ΔElo (95${pctSep} CI)** | **${eloLine}** |`);
  lines.push(`| **LOS** | **${losLine}** |`);
  lines.push(`| **Pentanomial [LL, LD, WL+DD, WD, WW]** | **[${st.ptnml.join(', ')}]** (DD: ${st.ptnmlDD}, WL: ${st.ptnmlWL}) |`);
  lines.push('');

  // Color Breakdown
  lines.push(`## 2. ${isSl ? 'Rezultat po barvah' : 'Score by Color'}`);
  lines.push('');
  lines.push(`| ${isSl ? 'Kategorija' : 'Category'} | ${isSl ? 'Partije' : 'Games'} | +W =D -L | ${isSl ? 'Točke' : 'Score'} | % |`);
  lines.push('| :--- | :---: | :---: | :---: | :---: |');
  const wA = st.byColor.aWhite;
  const bA = st.byColor.aBlack;
  const ov = st.byColor.overall;
  lines.push(`| ${sideA} (${isSl ? 'Beli' : 'White'}) | ${wA.games} | +${wA.wins} =${wA.draws} -${wA.losses} | ${fmtScoreHalf(wA.score, lang)}/${wA.games} | ${fmtNum(wA.pct * 100, 1, lang)}${pctSep} |`);
  lines.push(`| ${sideA} (${isSl ? 'Črni' : 'Black'}) | ${bA.games} | +${bA.wins} =${bA.draws} -${bA.losses} | ${fmtScoreHalf(bA.score, lang)}/${bA.games} | ${fmtNum(bA.pct * 100, 1, lang)}${pctSep} |`);
  if (st.byAdv.whiteAdv.games > 0 || st.byAdv.blackAdv.games > 0) {
    const wa = st.byAdv.whiteAdv;
    const ba = st.byAdv.blackAdv;
    lines.push(`| ${sideA} (${isSl ? 'B+ otvoritve' : 'W+ openings'}) | ${wa.games} | +${wa.wins} =${wa.draws} -${wa.losses} | ${fmtScoreHalf(wa.score, lang)}/${wa.games} | ${wa.games ? fmtNum(wa.pct * 100, 1, lang) : '—'}${wa.games ? pctSep : ''} |`);
    lines.push(`| ${sideA} (${isSl ? 'Č+ otvoritve' : 'B+ openings'}) | ${ba.games} | +${ba.wins} =${ba.draws} -${ba.losses} | ${fmtScoreHalf(ba.score, lang)}/${ba.games} | ${ba.games ? fmtNum(ba.pct * 100, 1, lang) : '—'}${ba.games ? pctSep : ''} |`);
  }
  lines.push(`| ${isSl ? 'Skupno (Beli / Remi / Črni)' : 'Overall (White / Draw / Black)'} | ${ov.total} | ${ov.whiteWins} / ${ov.draws} / ${ov.blackWins} | — | ${ov.total ? fmtNum((ov.whiteWins / ov.total) * 100, 1, lang) : '0,0'}${pctSep} / ${ov.total ? fmtNum((ov.draws / ov.total) * 100, 1, lang) : '0,0'}${pctSep} / ${ov.total ? fmtNum((ov.blackWins / ov.total) * 100, 1, lang) : '0,0'}${pctSep} |`);
  lines.push('');

  // Terminations
  lines.push(`## 3. ${isSl ? 'Razčlenitev zaključkov' : 'Termination Breakdown'}`);
  lines.push('');
  lines.push(`| ${isSl ? 'Zaključek' : 'Termination'} | ${isSl ? 'Št. partij' : 'Games'} | ${isSl ? 'Delež' : 'Share'} |`);
  lines.push('| :--- | :---: | :---: |');
  for (const [k, label] of Object.entries(termLabels)) {
    const cnt = st.terminations[k] || 0;
    if (cnt > 0) {
      const share = st.completed > 0 ? `${fmtNum((cnt / st.completed) * 100, 1, lang)}${pctSep}` : '—';
      lines.push(`| ${label} | ${cnt} | ${share} |`);
    }
  }
  lines.push('');

  // Length & CDB Moves
  lines.push(`## 4. ${isSl ? 'Dolžina partij in ChessDB (CDB) poteze' : 'Game Length & ChessDB (CDB) Moves'}`);
  lines.push('');
  lines.push(`- **${isSl ? 'Povprečje' : 'Mean'}:** ${fmtNum(st.length.avgMoves, 1, lang)} ${isSl ? 'potez' : 'moves'} (${fmtNum(st.length.avgPlies, 1, lang)} ${isSl ? 'polpotez' : 'plies'})`);
  lines.push(`- **${isSl ? 'Mediana' : 'Median'}:** ${fmtNum(st.length.medianMoves, 1, lang)} ${isSl ? 'potez' : 'moves'} (${fmtNum(st.length.medianPlies, 1, lang)} ${isSl ? 'polpotez' : 'plies'})`);
  lines.push(`- **${isSl ? 'Najkrajša / najdaljša' : 'Min / Max'}:** ${st.length.minMoves} / ${st.length.maxMoves} ${isSl ? 'potez' : 'moves'} (${st.length.minPlies} / ${st.length.maxPlies} ${isSl ? 'polpotez' : 'plies'})`);
  if (st.cdb.trackedGames > 0) {
    lines.push(`- **${isSl ? 'Dejanske CDB poteze / partijo' : 'Actual CDB moves / game'}:** ${fmtNum(st.cdb.avgMoves, 1, lang)} (${isSl ? 'skupno' : 'total'} ${st.cdb.totalMoves} ${isSl ? 'v' : 'across'} ${st.cdb.trackedGames} ${isSl ? 'partijah' : 'games'} · min ${st.cdb.minMoves} / max ${st.cdb.maxMoves})`);
  } else {
    lines.push(`- **${isSl ? 'Dejanske CDB poteze / partijo' : 'Actual CDB moves / game'}:** —`);
  }
  lines.push('');

  const advTag = (adv) => adv === 'white' ? (isSl ? 'B+' : 'W+') : (adv === 'black' ? (isSl ? 'Č+' : 'B+') : '—');
  // Decisive Pairs
  lines.push(`## 5. ${isSl ? 'Odločilni pari' : 'Decisive Pairs'} (WW / WD / LD / LL) — ${st.decisivePairs.length}`);
  lines.push('');
  if (st.decisivePairs.length > 0) {
    lines.push(`| ${isSl ? 'Par' : 'Pair'} | ${isSl ? 'Predn.' : 'Adv'} | ECO | ${isSl ? 'Otvoritev' : 'Opening'} | ${sideA} (${isSl ? 'Beli' : 'W'}) | ${sideA} (${isSl ? 'Črni' : 'B'}) | ${isSl ? 'Par' : 'Pair'} | ${isSl ? 'Točke' : 'Score'} ${sideA} |`);
    lines.push('| :---: | :---: | :---: | :--- | :---: | :---: | :---: | :---: |');
    for (const p of st.decisivePairs) {
      lines.push(`| #${p.pairNumber} | ${advTag(p.openingAdv)} | ${mdEsc(p.openingEco || 'UHO')} | ${mdEsc(p.openingName)} | ${p.game1?.result || '—'} | ${p.game2?.result || '—'} | **${p.outcome}** | ${fmtScoreHalf(p.scoreA, lang)}/2 |`);
    }
  } else {
    lines.push(isSl ? '_Brez odločilnih parov._' : '_No decisive pairs._');
  }
  lines.push('');

  // All Games Table
  lines.push(`## 6. ${isSl ? 'Vse odigrane partije' : 'All Played Games'} (${st.completed}/${st.totalGames})`);
  lines.push('');
  lines.push(`| # | ${isSl ? 'Krog' : 'Round'} | ${isSl ? 'Predn.' : 'Adv'} | ECO | ${isSl ? 'Otvoritev' : 'Opening'} | ${isSl ? 'Beli' : 'White'} | ${isSl ? 'Črni' : 'Black'} | ${isSl ? 'Izid' : 'Result'} | ${sideA} | ${isSl ? 'Potez' : 'Moves'} | CDB | ${isSl ? 'Zaključek' : 'Termination'} |`);
  lines.push('| :---: | :---: | :---: | :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |');
  const sortedGames = (Array.isArray(tourn.games) ? tourn.games : [])
    .slice()
    .sort((a, b) => (Number(a.index) || 0) - (Number(b.index) || 0));
  for (const g of sortedGames) {
    const mv = Math.ceil((Number(g.plies) || 0) / 2);
    const cdbCell = (g.cdbMoves !== null && g.cdbMoves !== undefined && Number.isFinite(Number(g.cdbMoves)))
      ? String(g.cdbMoves)
      : '—';
    const tKey = classifyTerminationKey(g.termination);
    const tLbl = termLabels[tKey] || mdEsc(g.termination);
    const sA = g.scoreForA === 1 ? '1' : (g.scoreForA === 0 ? '0' : '½');
    const pIdx = Number.isFinite(Number(g.pairIndex)) ? Number(g.pairIndex) : Math.floor((Number(g.index) || 0) / 2);
    const gAdv = g.openingAdv || tourn.openings?.[pIdx]?.adv || null;
    lines.push(`| ${Number(g.index) + 1} | ${mdEsc(g.round)} | ${advTag(gAdv)} | ${mdEsc(g.openingEco || 'UHO')} | ${mdEsc(g.openingName)} | ${mdEsc(g.whiteName)} | ${mdEsc(g.blackName)} | ${mdEsc(g.result)} | ${sA} | ${mv} | ${cdbCell} | ${mdEsc(tLbl)} |`);
  }
  lines.push('');
  return lines.join('\n');
}

export function buildTournamentPgn(tourn) {
  if (!tourn || !Array.isArray(tourn.games) || !tourn.games.length) return '';
  return tourn.games
    .slice()
    .sort((a, b) => a.index - b.index)
    .map((g) => String(g.pgn || '').trim())
    .filter(Boolean)
    .join('\n\n') + '\n';
}

// ── Dual Persistence: localStorage (z8chess_tournament_v1) + IndexedDB Fallback ──
function openTournamentDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

async function idbPutTournament(key, value) {
  try {
    const db = await openTournamentDb();
    if (!db) return false;
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => { db.close(); resolve(false); };
    });
  } catch (_) {
    return false;
  }
}

async function idbGetTournament(key) {
  try {
    const db = await openTournamentDb();
    if (!db) return null;
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => { db.close(); resolve(req.result || null); };
      req.onerror = () => { db.close(); resolve(null); };
    });
  } catch (_) {
    return null;
  }
}

async function idbDeleteTournament(key) {
  try {
    const db = await openTournamentDb();
    if (!db) return false;
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => { db.close(); resolve(false); };
    });
  } catch (_) {
    return false;
  }
}

export function saveTournamentState(tourn, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!tourn || tourn.schema !== TOURNAMENT_SCHEMA) return false;
  // Always persist full object (incl. all 100 PGNs) into IndexedDB in background
  idbPutTournament('active', tourn).catch(() => {});
  if (tourn.id) {
    idbPutTournament(tourn.id, tourn).catch(() => {});
  }

  if (!storage) return true;
  try {
    const copy = { ...tourn, pgnsInIdb: false };
    storage.setItem(TOURNAMENT_KEY, JSON.stringify(copy));
    return true;
  } catch (_) {
    // Quota fallback: keep compact metadata + recent games in localStorage, full PGNs live in IndexedDB
    try {
      const slim = {
        ...tourn,
        pgnsInIdb: true,
        games: (tourn.games || []).map((g) => ({ ...g, pgn: '' })),
      };
      storage.setItem(TOURNAMENT_KEY, JSON.stringify(slim));
      return true;
    } catch (_) {
      return false;
    }
  }
}

export function loadTournamentStateSync(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(TOURNAMENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.schema !== TOURNAMENT_SCHEMA || !Array.isArray(parsed.openings)) return null;
    if (!Array.isArray(parsed.games)) parsed.games = [];
    return parsed;
  } catch (_) {
    return null;
  }
}

export async function loadTournamentStateWithIdb(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const local = loadTournamentStateSync(storage);
  const idb = await idbGetTournament('active');
  if (idb && idb.schema === TOURNAMENT_SCHEMA) {
    if (!local) return idb;
    if (local.pgnsInIdb && idb.id === local.id) return idb;
    if ((idb.updatedAt || 0) > (local.updatedAt || 0)) return idb;
    if ((idb.games?.length || 0) > (local.games?.length || 0) && idb.id === local.id) return idb;
  }
  return local;
}

export function clearTournamentState(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (storage) {
    try { storage.removeItem(TOURNAMENT_KEY); } catch (_) {}
  }
  idbDeleteTournament('active').catch(() => {});
}
