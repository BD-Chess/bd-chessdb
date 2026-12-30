/* 8zChess â€” Persistent 8zVC Engine Tournament ELO & Analytics Ledger (100% R4-Honest)
 * Strictly separated from Human ELO (stored in z8chess_lab.engineElo.v1).
 * Tracks cumulative Pentanomial, Î”Elo Â± 95% CI, LOS %, per-side ACPL / CAPS2 Accuracy %,
 * Inacc/Mistake/Blunder per 100 moves, Avg/Median Depth, kN/s, Timeouts, CDB exit ply & share,
 * Time Control / Color / [B+]/[ÄŒ+] / Backend / Termination / ECO breakdowns, SVG trend series,
 * multi-PGN import with deterministic deduplication, and cumulative Markdown report export.
 * Pure ES module (browser + Node unit-test safe).
 * SPDX-License-Identifier: MIT
 */

import {
  classifyTerminationKey,
  isCdbTournamentMatchup,
  isSf19TournamentMatchup,
} from './tournament.js?v=20261230-v195lab';

export const ENGINE_ELO_STORAGE_KEY = 'z8chess_lab.engineElo.v1';
export const ENGINE_ELO_SCHEMA = 'z8chess_lab.engineElo.v1';

// â”€â”€ Math Helpers (Exact Pentanomial & Lichess/CAPS2 Accuracy) â”€â”€
function erfApprox(x) {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly = (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  return sign * (1 - poly * Math.exp(-ax * ax));
}

export function winPercentFromCp(cp) {
  const c = Math.max(-2000, Math.min(2000, Number(cp) || 0));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1);
}

export function clampedCpLossStm(beforeStm, afterStm) {
  const b = Number(beforeStm);
  const a = Number(afterStm);
  if (!Number.isFinite(b) || !Number.isFinite(a)) return 0;
  // Mate-safe clamping
  const bC = Math.abs(b) >= 85000 ? (b > 0 ? 1500 : -1500) : Math.max(-1500, Math.min(1500, b));
  const aC = Math.abs(a) >= 85000 ? (a > 0 ? 1500 : -1500) : Math.max(-1500, Math.min(1500, a));
  return Math.max(0, Math.min(1000, bC - aC));
}

export function accuracyPctFromAvgWinLoss(avgWinPctLoss) {
  if (!Number.isFinite(Number(avgWinPctLoss))) return null;
  const raw = 103.1668 * Math.exp(-0.04354 * Math.max(0, Number(avgWinPctLoss))) - 3.1669;
  return Math.max(0, Math.min(100, raw));
}

export function computePentanomialElo(ptnml, scoreA, completedGames) {
  const p = Array.isArray(ptnml) && ptnml.length === 5 ? ptnml.map((n) => Math.max(0, Number(n) || 0)) : [0, 0, 0, 0, 0];
  const nPairs = p[0] + p[1] + p[2] + p[3] + p[4];
  const pctA = completedGames > 0 ? scoreA / completedGames : 0.5;

  let eloDiff = 0;
  if (completedGames > 0) {
    if (pctA <= 0.0001) eloDiff = -400;
    else if (pctA >= 0.9999) eloDiff = 400;
    else eloDiff = -400 * Math.log10((1 / pctA) - 1);
  }

  let eloCi95 = null;
  let losPct = null;
  if (nPairs >= 2) {
    const xs = [0.0, 0.25, 0.5, 0.75, 1.0];
    const mean = xs.reduce((acc, x, i) => acc + x * p[i], 0) / nPairs;
    const variance = xs.reduce((acc, x, i) => acc + p[i] * ((x - mean) ** 2), 0) / nPairs;
    const se = Math.sqrt(Math.max(0, variance) / nPairs);
    if (se > 1e-9) {
      const mClamped = Math.max(0.01, Math.min(0.99, mean));
      const dEloDp = 400 / (Math.LN10 * mClamped * (1 - mClamped));
      eloCi95 = 1.95996 * dEloDp * se;
      const z = (mean - 0.5) / se;
      losPct = 100 * 0.5 * (1 + erfApprox(z / Math.SQRT2));
    } else if (mean > 0.5) {
      losPct = 100;
    } else if (mean < 0.5) {
      losPct = 0;
    } else {
      losPct = 50;
    }
  }

  return { nPairs, pctA, eloDiff, eloCi95, losPct };
}

function medianOf(nums) {
  if (!Array.isArray(nums) || !nums.length) return null;
  const s = nums.slice().sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function fnv1aHex(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (c + i) & 0xff;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function formatTimeControlHeaderToShort(rawTc) {
  const s = String(rawTc || '').trim();
  if (!s || s === '-' || s === '?') return 'â€”';
  // Already short like "3+2" or "30+5"
  if (/^\d+\+\d+$/.test(s)) {
    const [a, b] = s.split('+').map(Number);
    if (a >= 60 && a % 60 === 0) return `${a / 60}+${b}`;
    return `${a}+${b}`;
  }
  const m = s.match(/^(\d+)(?:\+(\d+))?$/);
  if (m) {
    const sec = Number(m[1]);
    const inc = Number(m[2] || 0);
    if (sec >= 60 && sec % 60 === 0) return `${sec / 60}+${inc}`;
    return `${sec}s+${inc}`;
  }
  return s;
}

export function emptySideTelemetry() {
  return {
    evalMoves: 0,
    totalCpLoss: 0,
    totalWinPctLoss: 0,
    inacc: 0,
    mistake: 0,
    blunder: 0,
    depths: [],
    npsSum: 0,
    npsCount: 0,
    timeouts: 0,
  };
}

function mergeSideTelemetry(dst, src) {
  if (!src) return;
  dst.evalMoves += Number(src.evalMoves) || 0;
  dst.totalCpLoss += Number(src.totalCpLoss) || 0;
  dst.totalWinPctLoss += Number(src.totalWinPctLoss) || 0;
  dst.inacc += Number(src.inacc) || 0;
  dst.mistake += Number(src.mistake) || 0;
  dst.blunder += Number(src.blunder) || 0;
  if (Array.isArray(src.depths)) {
    for (const d of src.depths) {
      if (Number.isFinite(Number(d)) && Number(d) > 0) dst.depths.push(Number(d));
    }
  }
  dst.npsSum += Number(src.npsSum) || 0;
  dst.npsCount += Number(src.npsCount) || 0;
  dst.timeouts += Number(src.timeouts) || 0;
}

export function summarizeSideTelemetry(raw) {
  const t = raw || emptySideTelemetry();
  const hasEval = t.evalMoves > 0;
  const acpl = hasEval ? (t.totalCpLoss / t.evalMoves) : null;
  const avgWinLoss = hasEval ? (t.totalWinPctLoss / t.evalMoves) : null;
  const accuracyPct = hasEval ? accuracyPctFromAvgWinLoss(avgWinLoss) : null;
  const per100 = (n) => (hasEval ? (n * 100) / t.evalMoves : null);
  const depths = Array.isArray(t.depths) ? t.depths : [];
  const avgDepth = depths.length ? depths.reduce((a, b) => a + b, 0) / depths.length : null;
  const medDepth = depths.length ? medianOf(depths) : null;
  const avgKnps = t.npsCount > 0 ? (t.npsSum / t.npsCount) / 1000 : null;
  return {
    evalMoves: t.evalMoves,
    acpl,
    accuracyPct,
    inaccPer100: per100(t.inacc),
    mistakePer100: per100(t.mistake),
    blunderPer100: per100(t.blunder),
    avgDepth,
    medDepth,
    avgKnps,
    timeouts: t.timeouts || 0,
  };
}

/**
 * Computes per-game telemetry for Side A and Side B from an array of move records:
 * move = { color: 'w'|'b', evalCpWhite?: number|null, depth?: number|null, nps?: number|null, source?: 'cdb'|'8zvc' }
 */
export function computeGameTelemetryFromMoves(moves, { whiteSide = 'A', startEvalCpWhite = null, result = '*', termination = '' } = {}) {
  const sideA = emptySideTelemetry();
  const sideB = emptySideTelemetry();
  const list = Array.isArray(moves) ? moves : [];

  let prevEvalWhite = Number.isFinite(Number(startEvalCpWhite)) ? Number(startEvalCpWhite) : null;
  let cdbMoves = 0;
  let cdbOpponentMoves = 0;
  let cdbExitPly = null;
  let sawCdb = false;
  const cdbSide = 'B'; // Side B is always CDB+8zVC in z8vcVsCdb matches (regardless of White/Black color!)

  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    const side = m.color === 'w' ? whiteSide : (whiteSide === 'A' ? 'B' : 'A');
    const bucket = side === 'A' ? sideA : sideB;

    if (side === cdbSide) {
      cdbOpponentMoves += 1;
      if (m.source === 'cdb') {
        cdbMoves += 1;
        sawCdb = true;
      } else if (sawCdb && cdbExitPly === null) {
        cdbExitPly = i + 1;
      }
    }

    if (Number.isFinite(Number(m.depth)) && Number(m.depth) > 0) {
      bucket.depths.push(Math.round(Number(m.depth)));
    }
    if (Number.isFinite(Number(m.nps)) && Number(m.nps) > 0) {
      bucket.npsSum += Number(m.nps);
      bucket.npsCount += 1;
    }

    const curEval = Number.isFinite(Number(m.evalCpWhite)) ? Number(m.evalCpWhite) : null;
    if (curEval !== null && prevEvalWhite !== null) {
      const sign = m.color === 'w' ? 1 : -1;
      const beforeStm = prevEvalWhite * sign;
      const afterStm = curEval * sign;
      const loss = clampedCpLossStm(beforeStm, afterStm);
      const wpBefore = winPercentFromCp(beforeStm);
      const wpAfter = winPercentFromCp(afterStm);
      const wpLoss = Math.max(0, wpBefore - wpAfter);

      bucket.evalMoves += 1;
      bucket.totalCpLoss += loss;
      bucket.totalWinPctLoss += wpLoss;
      if (loss >= 200) bucket.blunder += 1;
      else if (loss >= 100) bucket.mistake += 1;
      else if (loss >= 50) bucket.inacc += 1;
    }
    if (curEval !== null) prevEvalWhite = curEval;
  }

  // Flag / timeout attribution to the losing side
  if (classifyTerminationKey(termination) === 'timeout') {
    const loserColor = result === '1-0' ? 'b' : (result === '0-1' ? 'w' : null);
    if (loserColor) {
      const loserSide = loserColor === 'w' ? whiteSide : (whiteSide === 'A' ? 'B' : 'A');
      if (loserSide === 'A') sideA.timeouts += 1;
      else sideB.timeouts += 1;
    }
  }

  if (sawCdb && cdbExitPly === null) {
    cdbExitPly = list.length;
  }

  return { sideA, sideB, cdbMoves, cdbOpponentMoves, cdbExitPly };
}

/**
 * Extracts optional per-move `{[+0.42/22]}`, `{+0.42/22}`, `{[+0.35/cdb]}`, or `{[%eval 0.42]}`
 * eval & depth comments from a single PGN chunk (100% honest: returns empty evals if comments absent).
 */
export function extractMoveTelemetryFromPgnChunk(pgnChunk, startFen = '') {
  const clean = String(pgnChunk || '').replace(/^\[[^\]]*\]\s*$/gm, ' ').trim();
  if (!clean) return [];
  const startTurn = String(startFen || '').trim().split(/\s+/)[1] === 'b' ? 'b' : 'w';
  let turn = startTurn;
  const out = [];

  // Tokenize SAN moves and optional {...} comment immediately after a move
  const tokenRe = /\{([^}]*)\}|([NBRQK]?[a-h]?[1-8]?x?[a-h][1-8](?:=[NBRQ])?[+#]?|O-O-O[+#]?|O-O[+#]?)/g;
  let match;
  while ((match = tokenRe.exec(clean)) !== null) {
    if (match[2]) {
      out.push({ color: turn, evalCpWhite: null, depth: null, nps: null, source: null });
      turn = turn === 'w' ? 'b' : 'w';
    } else if (match[1] && out.length > 0) {
      const cmt = match[1].trim();
      const last = out[out.length - 1];
      // Match {[+0.42/22]}, {[+0.42/cdb]}, {+0.42/22}, {[M3/18]}, {[%eval +0.42]}
      const m1 = cmt.match(/\[?\s*([+-]?(?:\d+(?:\.\d+)?|M\d+|#\d+))\s*\/\s*(\d+|cdb)\s*\]?/i);
      const m2 = !m1 ? cmt.match(/\[%eval\s+([+-]?(?:\d+(?:\.\d+)?|#\d+))\]/i) : null;
      const rawScore = m1 ? m1[1] : (m2 ? m2[1] : null);
      if (rawScore) {
        if (/^[+-]?[M#]/i.test(rawScore)) {
          const isNeg = rawScore.startsWith('-');
          last.evalCpWhite = isNeg ? -90000 : 90000;
        } else {
          const val = Number(rawScore);
          if (Number.isFinite(val)) {
            last.evalCpWhite = Math.round(val * 100);
          }
        }
      }
      if (m1 && m1[2]) {
        if (m1[2].toLowerCase() === 'cdb') {
          last.source = 'cdb';
        } else {
          const d = Number(m1[2]);
          if (Number.isFinite(d) && d > 0) last.depth = d;
        }
      }
      const mNps = cmt.match(/nps=(\d+)/i);
      if (mNps) last.nps = Number(mNps[1]);
    }
  }
  return out;
}

function buildEntryFromGames({
  id,
  status,
  source,
  recordedAt,
  date,
  matchup,
  playerALabel,
  playerBLabel,
  timeControlLabel,
  strengthLabel,
  backendLabel,
  totalGames,
  openings,
  games,
}) {
  const validGames = (Array.isArray(games) ? games : []).filter((g) => ['1-0', '0-1', '1/2-1/2'].includes(g.result));
  if (validGames.length < 2) return null;

  // Deterministic fingerprint over sorted game signatures so double-import / re-record is impossible!
  const fpSeed = validGames
    .map((g) => {
      const f4 = String(g.startFen || '').trim().split(/\s+/).slice(0, 4).join(' ');
      return `${g.round || ''}|${g.whiteName || ''}|${g.blackName || ''}|${g.result}|${f4}|${g.plies || 0}`;
    })
    .sort()
    .join('\n');
  const fingerprint = `fp_${fnv1aHex(fpSeed)}`;

  const ptnml = [0, 0, 0, 0, 0];
  let ptnmlDD = 0;
  let ptnmlWL = 0;
  let winsA = 0;
  let draws = 0;
  let lossesA = 0;
  let scoreA = 0;

  const byColor = {
    aWhite: { wins: 0, draws: 0, losses: 0 },
    aBlack: { wins: 0, draws: 0, losses: 0 },
    overall: { whiteWins: 0, draws: 0, blackWins: 0 },
  };
  const byAdv = {
    whiteAdv: { wins: 0, draws: 0, losses: 0 },
    blackAdv: { wins: 0, draws: 0, losses: 0 },
  };
  const terminations = {
    resign: 0, adjDraw: 0, checkmate: 0, threefold: 0,
    fiftyMove: 0, timeout: 0, stalemate: 0, insufficient: 0, other: 0,
  };
  const pliesList = [];
  const cdb = { trackedGames: 0, totalMoves: 0, totalOpponentMoves: 0, exitPlies: [] };
  const sideA = emptySideTelemetry();
  const sideB = emptySideTelemetry();
  const openingsByEco = {};

  const pairMap = new Map();
  for (const g of validGames) {
    const sA = Number.isFinite(Number(g.scoreForA))
      ? Number(g.scoreForA)
      : (g.result === '1/2-1/2' ? 0.5 : ((g.result === '1-0' && g.whiteSide === 'A') || (g.result === '0-1' && g.blackSide === 'A') ? 1 : 0));

    scoreA += sA;
    if (sA === 1) winsA += 1;
    else if (sA === 0.5) draws += 1;
    else lossesA += 1;

    const cBucket = g.whiteSide === 'A' ? byColor.aWhite : byColor.aBlack;
    if (sA === 1) cBucket.wins += 1;
    else if (sA === 0.5) cBucket.draws += 1;
    else cBucket.losses += 1;

    if (g.result === '1-0') byColor.overall.whiteWins += 1;
    else if (g.result === '0-1') byColor.overall.blackWins += 1;
    else byColor.overall.draws += 1;

    const opAdv = g.openingAdv || openings?.[g.pairIndex]?.adv || null;
    if (opAdv === 'white' || opAdv === 'black') {
      const aB = opAdv === 'white' ? byAdv.whiteAdv : byAdv.blackAdv;
      if (sA === 1) aB.wins += 1;
      else if (sA === 0.5) aB.draws += 1;
      else aB.losses += 1;
    }

    const tKey = classifyTerminationKey(g.termination);
    terminations[tKey] = (terminations[tKey] || 0) + 1;

    if (Number.isFinite(Number(g.plies)) && Number(g.plies) > 0) {
      pliesList.push(Math.round(Number(g.plies)));
    }

    if (g.telemetry) {
      mergeSideTelemetry(sideA, g.telemetry.sideA);
      mergeSideTelemetry(sideB, g.telemetry.sideB);
      if (g.telemetry.cdbOpponentMoves > 0 && isCdbTournamentMatchup(matchup)) {
        cdb.trackedGames += 1;
        cdb.totalMoves += Number(g.telemetry.cdbMoves) || 0;
        cdb.totalOpponentMoves += Number(g.telemetry.cdbOpponentMoves) || 0;
        if (Number.isFinite(Number(g.telemetry.cdbExitPly))) {
          cdb.exitPlies.push(Number(g.telemetry.cdbExitPly));
        }
      }
    } else if (Number.isFinite(Number(g.cdbMoves)) && Number(g.cdbMoves) >= 0 && isCdbTournamentMatchup(matchup)) {
      cdb.trackedGames += 1;
      cdb.totalMoves += Number(g.cdbMoves);
      cdb.totalOpponentMoves += Math.max(Number(g.cdbMoves), Math.ceil((Number(g.plies) || 0) / 2));
    }

    // Group ECO stats
    const eco = String(g.openingEco || 'UHO').trim().toUpperCase() || 'UHO';
    if (!openingsByEco[eco]) {
      openingsByEco[eco] = { eco, name: g.openingName || eco, games: 0, winsA: 0, draws: 0, lossesA: 0 };
    }
    openingsByEco[eco].games += 1;
    if (sA === 1) openingsByEco[eco].winsA += 1;
    else if (sA === 0.5) openingsByEco[eco].draws += 1;
    else openingsByEco[eco].lossesA += 1;

    const pIdx = Number.isInteger(g.pairIndex) ? g.pairIndex : Math.floor((g.index || 0) / 2);
    if (!pairMap.has(pIdx)) pairMap.set(pIdx, []);
    pairMap.get(pIdx).push(sA);
  }

  let completedPairs = 0;
  for (const pairScores of pairMap.values()) {
    if (pairScores.length < 2) continue;
    completedPairs += 1;
    const sum = pairScores[0] + pairScores[1];
    const bucketIdx = Math.max(0, Math.min(4, Math.round(sum * 2)));
    ptnml[bucketIdx] += 1;
    if (bucketIdx === 2) {
      if (pairScores[0] === 0.5 && pairScores[1] === 0.5) ptnmlDD += 1;
      else ptnmlWL += 1;
    }
  }

  const completedGames = validGames.length;
  const scoreB = completedGames - scoreA;
  const pe = computePentanomialElo(ptnml, scoreA, completedGames);

  return {
    id: id || fingerprint,
    fingerprint,
    status: status === 'completed' ? 'completed' : 'partial',
    source: source === 'pgn' ? 'pgn' : 'live',
    recordedAt: recordedAt || Date.now(),
    date: date || new Date(recordedAt || Date.now()).toISOString().slice(0, 10),
    matchup,
    playerALabel,
    playerBLabel,
    timeControlLabel: timeControlLabel || 'â€”',
    strengthLabel: strengthLabel || 'â€”',
    backendLabel: backendLabel || 'â€”',
    totalGames: Math.max(completedGames, Number(totalGames) || completedGames),
    completedGames,
    completedPairs,
    winsA,
    draws,
    lossesA,
    scoreA,
    scoreB,
    ptnml,
    ptnmlDD,
    ptnmlWL,
    eloDiff: pe.eloDiff,
    eloCi95: pe.eloCi95,
    losPct: pe.losPct,
    byColor,
    byAdv,
    terminations,
    pliesList,
    cdb,
    telemetry: { sideA, sideB },
    openingsByEco,
  };
}

export function buildLedgerEntryFromTournament(tourn, { timeControlLabel = 'â€”', strengthLabel = 'â€”', backendLabel = 'â€”' } = {}) {
  if (!tourn || !Array.isArray(tourn.games) || tourn.games.length < 2) return null;
  const isCompleted = tourn.status === 'completed' && tourn.games.length >= tourn.totalGames;
  const date = new Date(tourn.updatedAt || tourn.createdAt || Date.now()).toISOString().slice(0, 10);

  const enrichedGames = tourn.games.map((g) => {
    const op = tourn.openings?.[g.pairIndex];
    let tel = g.telemetry || null;
    if (!tel && g.pgn) {
      const mvs = extractMoveTelemetryFromPgnChunk(g.pgn, op?.fen || '');
      if (mvs.some((m) => m.evalCpWhite !== null || m.depth !== null)) {
        tel = computeGameTelemetryFromMoves(mvs, { whiteSide: g.whiteSide, result: g.result, termination: g.termination });
      }
    }
    return {
      ...g,
      startFen: op?.fen || '',
      openingAdv: g.openingAdv || op?.adv || null,
      telemetry: tel,
    };
  });

  return buildEntryFromGames({
    id: tourn.id,
    status: isCompleted ? 'completed' : 'partial',
    source: 'live',
    recordedAt: tourn.updatedAt || Date.now(),
    date,
    matchup: tourn.matchup || 'z8vcVsCdb',
    playerALabel: tourn.playerALabel || '8zVC',
    playerBLabel: tourn.playerBLabel || 'CDB+8zVC',
    timeControlLabel,
    strengthLabel,
    backendLabel,
    totalGames: tourn.totalGames,
    openings: tourn.openings,
    games: enrichedGames,
  });
}

export function parseTournamentPgnForLedger(
  rawPgnText,
  { parsePositionOrPgn, tcecOpenings = [], now = Date.now() } = {}
) {
  const clean = String(rawPgnText || '').trim();
  if (!clean) return null;
  const chunks = clean
    .split(/\r?\n\s*\r?\n(?=\[Event\s)/)
    .map((s) => s.trim())
    .filter((s) => s.startsWith('['));
  if (chunks.length < 2) return null;

  const opByFen4 = new Map();
  for (const o of (Array.isArray(tcecOpenings) ? tcecOpenings : [])) {
    const f4 = String(o.fen || '').trim().split(/\s+/).slice(0, 4).join(' ');
    if (f4) opByFen4.set(f4, o);
  }

  const parsedGames = [];
  let dateStr = '';
  let tcLabel = '';
  let backendLabel = '';

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const parsed = parsePositionOrPgn(chunk);
    if (!parsed) continue;
    const h = parsed.headers || {};
    const res = h.Result || '*';
    if (!['1-0', '0-1', '1/2-1/2'].includes(res)) continue;
    if (!dateStr && h.Date) dateStr = String(h.Date).replace(/\./g, '-');
    if (!tcLabel && h.TimeControl) tcLabel = formatTimeControlHeaderToShort(h.TimeControl);
    if (!backendLabel && h.EngineBackend) {
      backendLabel = h.OpponentEngine
        ? `${String(h.EngineBackend).trim()} vs ${String(h.OpponentEngine).trim()}`
        : String(h.EngineBackend).trim();
    }

    const f4 = String(parsed.startFen || '').trim().split(/\s+/).slice(0, 4).join(' ');
    const knownOp = opByFen4.get(f4) || null;
    let adv = knownOp?.adv || null;
    if (!adv && h.Opening) {
      if (/\[B\+\]|\[W\+\]/i.test(h.Opening)) adv = 'white';
      else if (/\[ÄŒ\+\]|\[B-\]/i.test(h.Opening)) adv = 'black';
    }

    parsedGames.push({
      chunk,
      headers: h,
      startFen: parsed.startFen,
      plies: parsed.moves.length,
      result: res,
      termination: h.Termination || 'normal',
      round: h.Round || `${Math.floor(i / 2) + 1}.${(i % 2) + 1}`,
      whiteName: h.White || 'Player A',
      blackName: h.Black || 'Player B',
      openingEco: h.ECO || knownOp?.eco || 'UHO',
      openingName: h.Opening || knownOp?.name || 'Opening',
      openingAdv: adv,
    });
  }
  if (parsedGames.length < 2) return null;

  // Identify matchup & Side A (always canonicalize 8zVC as Side A against CDB/SF19 opponents!)
  const allNames = parsedGames.slice(0, 2).map((g) => `${g.whiteName} ${g.blackName}`).join(' ');
  const isCdbMatch = /cdb|chessdb/i.test(allNames);
  const isSf19Match = /stockfish|\bsf19\b/i.test(allNames);
  let matchup = 'engineVsEngine';
  let playerALabel = parsedGames[0].whiteName.replace(/\s*\([^)]*\)\s*$/, '') || '8zVC (A)';
  let playerBLabel = parsedGames[0].blackName.replace(/\s*\([^)]*\)\s*$/, '') || '8zVC (B)';
  if (isSf19Match && isCdbMatch) {
    matchup = 'z8vcVsCdbSf19';
    playerALabel = '8zVC';
    playerBLabel = 'CDB+SF19';
  } else if (isSf19Match) {
    matchup = 'z8vcVsSf19';
    playerALabel = '8zVC';
    playerBLabel = 'SF19';
  } else if (isCdbMatch) {
    matchup = 'z8vcVsCdb';
    playerALabel = '8zVC';
    playerBLabel = 'CDB+8zVC';
  }

  const normalizedGames = parsedGames.map((g, idx) => {
    const pairIndex = Math.floor(idx / 2);
    let whiteSide;
    if (isSf19Match || isCdbMatch) {
      const whiteIsOpp = isSf19Match
        ? /stockfish|\bsf19\b|cdb|chessdb/i.test(g.whiteName)
        : /cdb|chessdb/i.test(g.whiteName);
      whiteSide = whiteIsOpp ? 'B' : 'A';
    } else {
      whiteSide = idx % 2 === 0 ? 'A' : 'B';
    }
    const blackSide = whiteSide === 'A' ? 'B' : 'A';
    const scoreForA = g.result === '1/2-1/2'
      ? 0.5
      : ((g.result === '1-0' && whiteSide === 'A') || (g.result === '0-1' && blackSide === 'A') ? 1 : 0);

    const moveComments = extractMoveTelemetryFromPgnChunk(g.chunk, g.startFen);
    const hasComments = moveComments.some((m) => m.evalCpWhite !== null || m.depth !== null || m.source === 'cdb');
    const telemetry = hasComments
      ? computeGameTelemetryFromMoves(moveComments, { whiteSide, result: g.result, termination: g.termination })
      : null;

    return {
      index: idx,
      pairIndex,
      round: g.round,
      startFen: g.startFen,
      whiteName: g.whiteName,
      blackName: g.blackName,
      whiteSide,
      blackSide,
      result: g.result,
      scoreForA,
      termination: g.termination,
      plies: g.plies,
      openingEco: g.openingEco,
      openingName: g.openingName,
      openingAdv: g.openingAdv,
      telemetry,
    };
  });

  return buildEntryFromGames({
    id: null,
    status: normalizedGames.length % 2 === 0 ? 'completed' : 'partial',
    source: 'pgn',
    recordedAt: now,
    date: dateStr || new Date(now).toISOString().slice(0, 10),
    matchup,
    playerALabel,
    playerBLabel,
    timeControlLabel: tcLabel || 'â€”',
    strengthLabel: 'Max',
    backendLabel: backendLabel || 'PGN',
    totalGames: normalizedGames.length,
    openings: [],
    games: normalizedGames,
  });
}

// â”€â”€ Cumulative Multi-Tournament Analytics Aggregator â”€â”€
export function computeEngineEloAggregate(entries, { matchupFilter = 'all' } = {}) {
  const all = Array.isArray(entries) ? entries : [];
  const matchupsAvailable = [...new Set(all.map((e) => `${e.playerALabel} vs ${e.playerBLabel}`))];
  const filtered = matchupFilter === 'all'
    ? all
    : all.filter((e) => `${e.playerALabel} vs ${e.playerBLabel}` === matchupFilter);

  // Sort chronologically for trend chart
  const ordered = filtered.slice().sort((a, b) => (a.recordedAt || 0) - (b.recordedAt || 0));

  const ptnml = [0, 0, 0, 0, 0];
  let ptnmlDD = 0;
  let ptnmlWL = 0;
  let winsA = 0;
  let draws = 0;
  let lossesA = 0;
  let scoreA = 0;
  let completedGames = 0;
  let completedPairs = 0;

  const byColor = {
    aWhite: { wins: 0, draws: 0, losses: 0 },
    aBlack: { wins: 0, draws: 0, losses: 0 },
    overall: { whiteWins: 0, draws: 0, blackWins: 0 },
  };
  const byAdv = {
    whiteAdv: { wins: 0, draws: 0, losses: 0 },
    blackAdv: { wins: 0, draws: 0, losses: 0 },
  };
  const terminations = {
    resign: 0, adjDraw: 0, checkmate: 0, threefold: 0,
    fiftyMove: 0, timeout: 0, stalemate: 0, insufficient: 0, other: 0,
  };
  const byTimeControl = {};
  const byBackend = {};
  const byEco = {};
  const allPlies = [];
  const cdb = { trackedGames: 0, totalMoves: 0, totalOpponentMoves: 0, exitPlies: [] };
  const sideA = emptySideTelemetry();
  const sideB = emptySideTelemetry();
  const trendPoints = [];

  for (let idx = 0; idx < ordered.length; idx++) {
    const e = ordered[idx];
    for (let i = 0; i < 5; i++) ptnml[i] += Number(e.ptnml?.[i]) || 0;
    ptnmlDD += Number(e.ptnmlDD) || 0;
    ptnmlWL += Number(e.ptnmlWL) || 0;
    winsA += Number(e.winsA) || 0;
    draws += Number(e.draws) || 0;
    lossesA += Number(e.lossesA) || 0;
    scoreA += Number(e.scoreA) || 0;
    completedGames += Number(e.completedGames) || 0;
    completedPairs += Number(e.completedPairs) || 0;

    for (const k of ['aWhite', 'aBlack']) {
      if (e.byColor?.[k]) {
        byColor[k].wins += Number(e.byColor[k].wins) || 0;
        byColor[k].draws += Number(e.byColor[k].draws) || 0;
        byColor[k].losses += Number(e.byColor[k].losses) || 0;
      }
    }
    if (e.byColor?.overall) {
      byColor.overall.whiteWins += Number(e.byColor.overall.whiteWins) || 0;
      byColor.overall.draws += Number(e.byColor.overall.draws) || 0;
      byColor.overall.blackWins += Number(e.byColor.overall.blackWins) || 0;
    }
    for (const k of ['whiteAdv', 'blackAdv']) {
      if (e.byAdv?.[k]) {
        byAdv[k].wins += Number(e.byAdv[k].wins) || 0;
        byAdv[k].draws += Number(e.byAdv[k].draws) || 0;
        byAdv[k].losses += Number(e.byAdv[k].losses) || 0;
      }
    }
    if (e.terminations) {
      for (const [tk, tv] of Object.entries(e.terminations)) {
        terminations[tk] = (terminations[tk] || 0) + (Number(tv) || 0);
      }
    }
    if (Array.isArray(e.pliesList)) {
      for (const pl of e.pliesList) allPlies.push(pl);
    }
    if (e.cdb) {
      cdb.trackedGames += Number(e.cdb.trackedGames) || 0;
      cdb.totalMoves += Number(e.cdb.totalMoves) || 0;
      cdb.totalOpponentMoves += Number(e.cdb.totalOpponentMoves) || 0;
      if (Array.isArray(e.cdb.exitPlies)) {
        for (const ep of e.cdb.exitPlies) cdb.exitPlies.push(ep);
      }
    }
    if (e.telemetry) {
      mergeSideTelemetry(sideA, e.telemetry.sideA);
      mergeSideTelemetry(sideB, e.telemetry.sideB);
    }

    // Group by TimeControl
    const tcKey = e.timeControlLabel || 'â€”';
    if (!byTimeControl[tcKey]) byTimeControl[tcKey] = { label: tcKey, games: 0, scoreA: 0, winsA: 0, draws: 0, lossesA: 0, ptnml: [0, 0, 0, 0, 0] };
    byTimeControl[tcKey].games += e.completedGames || 0;
    byTimeControl[tcKey].scoreA += e.scoreA || 0;
    byTimeControl[tcKey].winsA += e.winsA || 0;
    byTimeControl[tcKey].draws += e.draws || 0;
    byTimeControl[tcKey].lossesA += e.lossesA || 0;
    for (let i = 0; i < 5; i++) byTimeControl[tcKey].ptnml[i] += Number(e.ptnml?.[i]) || 0;

    // Group by Backend
    const bkKey = e.backendLabel || 'â€”';
    if (!byBackend[bkKey]) byBackend[bkKey] = { label: bkKey, games: 0, scoreA: 0, winsA: 0, draws: 0, lossesA: 0, ptnml: [0, 0, 0, 0, 0] };
    byBackend[bkKey].games += e.completedGames || 0;
    byBackend[bkKey].scoreA += e.scoreA || 0;
    byBackend[bkKey].winsA += e.winsA || 0;
    byBackend[bkKey].draws += e.draws || 0;
    byBackend[bkKey].lossesA += e.lossesA || 0;
    for (let i = 0; i < 5; i++) byBackend[bkKey].ptnml[i] += Number(e.ptnml?.[i]) || 0;

    // Group by ECO
    if (e.openingsByEco) {
      for (const [eco, rec] of Object.entries(e.openingsByEco)) {
        if (!byEco[eco]) byEco[eco] = { eco, name: rec.name || eco, games: 0, winsA: 0, draws: 0, lossesA: 0 };
        byEco[eco].games += Number(rec.games) || 0;
        byEco[eco].winsA += Number(rec.winsA) || 0;
        byEco[eco].draws += Number(rec.draws) || 0;
        byEco[eco].lossesA += Number(rec.lossesA) || 0;
      }
    }

    const cumPe = computePentanomialElo(ptnml, scoreA, completedGames);
    trendPoints.push({
      idx: idx + 1,
      date: e.date,
      games: completedGames,
      eloDiff: cumPe.eloDiff,
      eloCi95: cumPe.eloCi95,
      losPct: cumPe.losPct,
    });
  }

  const scoreB = completedGames - scoreA;
  const pe = computePentanomialElo(ptnml, scoreA, completedGames);
  const drawRatePct = completedGames > 0 ? (draws * 100) / completedGames : null;
  const decisivePairs = ptnml[0] + ptnml[1] + ptnml[3] + ptnml[4];
  const decisivePairRatePct = completedPairs > 0 ? (decisivePairs * 100) / completedPairs : null;

  const movesList = allPlies.map((pl) => Math.ceil(pl / 2));
  const length = movesList.length
    ? {
        count: movesList.length,
        avgMoves: movesList.reduce((a, b) => a + b, 0) / movesList.length,
        medianMoves: medianOf(movesList),
        minMoves: Math.min(...movesList),
        maxMoves: Math.max(...movesList),
      }
    : { count: 0, avgMoves: null, medianMoves: null, minMoves: null, maxMoves: null };

  const finalizeGroup = (mapObj) =>
    Object.values(mapObj)
      .map((g) => {
        const gp = computePentanomialElo(g.ptnml, g.scoreA, g.games);
        return { ...g, pctA: gp.pctA, eloDiff: gp.eloDiff, eloCi95: gp.eloCi95, losPct: gp.losPct };
      })
      .sort((a, b) => b.games - a.games);

  const topEcos = Object.values(byEco)
    .filter((o) => o.games >= 2)
    .map((o) => {
      const sA = o.winsA + 0.5 * o.draws;
      const pct = o.games > 0 ? sA / o.games : 0.5;
      const elo = pct <= 0.001 ? -400 : (pct >= 0.999 ? 400 : -400 * Math.log10((1 / pct) - 1));
      return { ...o, scoreA: sA, pctA: pct, eloDiff: elo };
    })
    .sort((a, b) => (b.games - a.games) || (b.pctA - a.pctA))
    .slice(0, 12);

  const cdbSummary = {
    trackedGames: cdb.trackedGames,
    avgMovesPerGame: cdb.trackedGames > 0 ? cdb.totalMoves / cdb.trackedGames : null,
    moveSharePct: cdb.totalOpponentMoves > 0 ? (cdb.totalMoves * 100) / cdb.totalOpponentMoves : null,
    avgExitPly: cdb.exitPlies.length ? cdb.exitPlies.reduce((a, b) => a + b, 0) / cdb.exitPlies.length : null,
  };

  return {
    tournamentsCount: ordered.length,
    matchupsAvailable,
    activeMatchup: matchupFilter === 'all' ? (matchupsAvailable[0] || '8zVC vs CDB+8zVC') : matchupFilter,
    completedGames,
    completedPairs,
    winsA,
    draws,
    lossesA,
    scoreA,
    scoreB,
    pctA: pe.pctA,
    ptnml,
    ptnmlDD,
    ptnmlWL,
    eloDiff: pe.eloDiff,
    eloCi95: pe.eloCi95,
    losPct: pe.losPct,
    drawRatePct,
    decisivePairRatePct,
    byColor,
    byAdv,
    terminations,
    length,
    cdb: cdbSummary,
    telemetry: {
      sideA: summarizeSideTelemetry(sideA),
      sideB: summarizeSideTelemetry(sideB),
    },
    byTimeControl: finalizeGroup(byTimeControl),
    byBackend: finalizeGroup(byBackend),
    topEcos,
    trendPoints,
  };
}

// â”€â”€ Persistent Engine ELO Ledger Class â”€â”€
export class EngineEloTracker {
  constructor({ storageKey = ENGINE_ELO_STORAGE_KEY, storage = typeof localStorage !== 'undefined' ? localStorage : null } = {}) {
    this.storageKey = storageKey;
    this.storage = storage;
    this.entries = this.load();
  }

  load() {
    if (!this.storage) return [];
    try {
      const parsed = JSON.parse(this.storage.getItem(this.storageKey) || 'null');
      if (parsed && Array.isArray(parsed.entries)) return parsed.entries;
    } catch (_) {}
    return [];
  }

  save() {
    if (!this.storage) return false;
    try {
      this.storage.setItem(this.storageKey, JSON.stringify({
        schema: ENGINE_ELO_SCHEMA,
        updatedAt: Date.now(),
        entries: this.entries.slice(0, 200),
      }));
      return true;
    } catch (_) {
      return false;
    }
  }

  addEntry(entry) {
    if (!entry || !entry.fingerprint) return { added: false, duplicate: false, reason: 'invalid' };
    const dupIdx = this.entries.findIndex(
      (x) => x.fingerprint === entry.fingerprint || (entry.id && x.id === entry.id)
    );
    if (dupIdx >= 0) {
      // Allow updating an earlier partial snapshot of the SAME live tournament if more games completed
      if (entry.source === 'live' && entry.id === this.entries[dupIdx].id && entry.completedGames > this.entries[dupIdx].completedGames) {
        this.entries[dupIdx] = entry;
        this.save();
        return { added: true, updated: true, duplicate: false, entry };
      }
      return { added: false, duplicate: true, entry: this.entries[dupIdx] };
    }
    this.entries.unshift(entry);
    this.save();
    return { added: true, duplicate: false, entry };
  }

  deleteEntry(idOrFp) {
    const before = this.entries.length;
    this.entries = this.entries.filter((x) => x.id !== idOrFp && x.fingerprint !== idOrFp);
    if (this.entries.length !== before) {
      this.save();
      return true;
    }
    return false;
  }

  resetAll() {
    this.entries = [];
    this.save();
  }

  getAggregate(opts = {}) {
    return computeEngineEloAggregate(this.entries, opts);
  }
}

// â”€â”€ Cumulative Markdown Analytics Report Exporter â”€â”€
export function buildEngineEloMarkdown(agg, entries, { lang = 'sl' } = {}) {
  const isSl = lang === 'sl';
  const fmt = (n, d = 1) => {
    if (n === null || n === undefined || !Number.isFinite(Number(n))) return 'â€”';
    const s = Number(n).toFixed(d);
    return isSl ? s.replace('.', ',') : s;
  };
  const eloStr = `${agg.eloDiff >= 0 ? '+' : ''}${fmt(agg.eloDiff, 1)}${agg.eloCi95 != null ? ` Â± ${fmt(agg.eloCi95, 1)}` : ''}`;
  const pctSuffix = isSl ? ' %' : '%';
  const lines = [];

  lines.push(isSl
    ? `# ðŸ¤– 8zVC ELO & Analitika turnirjev (${agg.activeMatchup})`
    : `# ðŸ¤– 8zVC Tournament ELO & Analytics (${agg.activeMatchup})`);
  lines.push('');
  lines.push(isSl
    ? `> ReferenÄna osnova (R4-poÅ¡teno): **8zVC (C110_CV)** = \`0,0 Î”Elo\` (potrjena Gate-0.3 pariteta \`+0,87 Â± 7,05 Elo\` proti osnovnemu Viridithas v20.0.0; brez izmiÅ¡ljenih CCRL/FIDE ocen).`
    : `> Honest R4 Reference Baseline: **8zVC (C110_CV)** = \`0.0 Î”Elo\` (certified Gate-0.3 parity \`+0.87 Â± 7.05 Elo\` vs base Viridithas v20.0.0; no fabricated CCRL/FIDE ratings).`);
  lines.push('');

  lines.push(isSl ? '## 1. Kumulativni izid' : '## 1. Cumulative Result');
  lines.push(`- **${isSl ? 'Turnirji / Partije / Pari' : 'Tournaments / Games / Pairs'}:** ${agg.tournamentsCount} / ${agg.completedGames} / ${agg.completedPairs}`);
  lines.push(`- **${isSl ? 'ToÄke' : 'Score'}:** ${fmt(agg.scoreA, 1)} â€“ ${fmt(agg.scoreB, 1)} (${fmt(agg.pctA * 100, 1)}${pctSuffix}) Â· \`+${agg.winsA} =${agg.draws} -${agg.lossesA}\``);
  lines.push(`- **Pentanomial \`[LL, LD, WL+DD, WD, WW]\`:** \`[${agg.ptnml.join(', ')}]\` (DD: ${agg.ptnmlDD}, WL: ${agg.ptnmlWL})`);
  lines.push(`- **Î”Elo (Â± 95 % CI):** **${eloStr}**`);
  lines.push(`- **LOS:** ${agg.losPct != null ? `${fmt(agg.losPct, 1)}${pctSuffix}` : 'â€”'}`);
  lines.push(`- **${isSl ? 'DeleÅ¾ remijev / OdloÄilni pari' : 'Draw Rate / Decisive Pairs'}:** ${fmt(agg.drawRatePct, 1)}${pctSuffix} / ${fmt(agg.decisivePairRatePct, 1)}${pctSuffix}`);
  lines.push(`- **${isSl ? 'DolÅ¾ina partij' : 'Game Length'}:** ${agg.length.count ? `${isSl ? 'Povp.' : 'Avg'} ${fmt(agg.length.avgMoves, 1)} Â· ${isSl ? 'Med.' : 'Med'} ${fmt(agg.length.medianMoves, 1)} Â· ${agg.length.minMoves}â€“${agg.length.maxMoves}` : 'â€”'}`);
  lines.push('');

  const tA = agg.telemetry.sideA;
  const tB = agg.telemetry.sideB;
  lines.push(isSl ? '## 2. Telemetrija kakovosti in motorja (ACPL Â· CAPS2 Â· Globina)' : '## 2. Quality & Engine Telemetry (ACPL Â· CAPS2 Â· Depth)');
  lines.push(`| ${isSl ? 'Metrika' : 'Metric'} | Side A (8zVC) | Side B |`);
  lines.push('| :--- | :---: | :---: |');
  lines.push(`| ACPL (0â€“1000 cp) | ${fmt(tA.acpl, 1)} | ${fmt(tB.acpl, 1)} |`);
  lines.push(`| ${isSl ? 'NatanÄnost (CAPS2 %)' : 'Accuracy (CAPS2 %)'} | ${tA.accuracyPct != null ? `${fmt(tA.accuracyPct, 1)}${pctSuffix}` : 'â€”'} | ${tB.accuracyPct != null ? `${fmt(tB.accuracyPct, 1)}${pctSuffix}` : 'â€”'} |`);
  lines.push(`| ${isSl ? 'NetoÄnosti / Napake / Spodrsljaji (/100)' : 'Inacc / Mistake / Blunder (/100)'} | ${tA.evalMoves ? `${fmt(tA.inaccPer100, 1)} / ${fmt(tA.mistakePer100, 1)} / ${fmt(tA.blunderPer100, 1)}` : 'â€”'} | ${tB.evalMoves ? `${fmt(tB.inaccPer100, 1)} / ${fmt(tB.mistakePer100, 1)} / ${fmt(tB.blunderPer100, 1)}` : 'â€”'} |`);
  lines.push(`| ${isSl ? 'Globina (povp. / med.)' : 'Depth (avg / med)'} | ${tA.avgDepth != null ? `${fmt(tA.avgDepth, 1)} / ${fmt(tA.medDepth, 1)}` : 'â€”'} | ${tB.avgDepth != null ? `${fmt(tB.avgDepth, 1)} / ${fmt(tB.medDepth, 1)}` : 'â€”'} |`);
  lines.push(`| kN/s | ${fmt(tA.avgKnps, 0)} | ${fmt(tB.avgKnps, 0)} |`);
  lines.push(`| ${isSl ? 'PrekoraÄitve Äasa' : 'Timeouts'} | ${tA.timeouts} | ${tB.timeouts} |`);
  if (agg.cdb.trackedGames > 0) {
    lines.push(`- **CDB:** ${isSl ? 'Povp.' : 'Avg'} ${fmt(agg.cdb.avgMovesPerGame, 1)} ${isSl ? 'potez/partijo' : 'moves/game'} Â· ${isSl ? 'DeleÅ¾' : 'Share'} ${fmt(agg.cdb.moveSharePct, 1)}${pctSuffix} Â· ${isSl ? 'Izhod iz knjige (ply)' : 'Book exit ply'} ${fmt(agg.cdb.avgExitPly, 1)}`);
  }
  lines.push('');

  if (agg.byTimeControl.length) {
    lines.push(isSl ? '## 3. Po Äasovnem formatu' : '## 3. By Time Control');
    lines.push(`| TC | ${isSl ? 'Partije' : 'Games'} | +W =D -L | Î”Elo | LOS |`);
    lines.push('| :--- | :---: | :---: | :---: | :---: |');
    for (const tc of agg.byTimeControl) {
      lines.push(`| ${tc.label} | ${tc.games} | +${tc.winsA} =${tc.draws} -${tc.lossesA} | ${tc.eloDiff >= 0 ? '+' : ''}${fmt(tc.eloDiff, 1)} | ${tc.losPct != null ? `${fmt(tc.losPct, 1)}${pctSuffix}` : 'â€”'} |`);
    }
    lines.push('');
  }

  if (agg.topEcos.length) {
    lines.push(isSl ? '## 4. NajpogostejÅ¡e otvoritve (ECO, â‰¥ 2 partiji)' : '## 4. Top Openings (ECO, â‰¥ 2 games)');
    lines.push(`| ECO | ${isSl ? 'Partije' : 'Games'} | +W =D -L | % | Î”Elo |`);
    lines.push('| :--- | :---: | :---: | :---: | :---: |');
    for (const o of agg.topEcos) {
      lines.push(`| ${o.eco} | ${o.games} | +${o.winsA} =${o.draws} -${o.lossesA} | ${fmt(o.pctA * 100, 1)}${pctSuffix} | ${o.eloDiff >= 0 ? '+' : ''}${fmt(o.eloDiff, 1)} |`);
    }
    lines.push('');
  }

  lines.push(isSl ? '## 5. Zgodovina zabeleÅ¾enih turnirjev' : '## 5. Recorded Tournaments History');
  lines.push(`| ${isSl ? 'Datum' : 'Date'} | ${isSl ? 'Dvoboj' : 'Matchup'} | TC | ${isSl ? 'Partije' : 'Games'} | ${isSl ? 'Izid' : 'Score'} | Î”Elo Â± CI | LOS |`);
  lines.push('| :--- | :--- | :---: | :---: | :---: | :---: | :---: |');
  for (const e of entries) {
    const eStr = `${e.eloDiff >= 0 ? '+' : ''}${fmt(e.eloDiff, 1)}${e.eloCi95 != null ? ` Â± ${fmt(e.eloCi95, 1)}` : ''}`;
    lines.push(`| ${e.date} | ${e.playerALabel} vs ${e.playerBLabel} | ${e.timeControlLabel} | ${e.completedGames} (${e.status}) | ${fmt(e.scoreA, 1)}â€“${fmt(e.scoreB, 1)} | ${eStr} | ${e.losPct != null ? `${fmt(e.losPct, 1)}${pctSuffix}` : 'â€”'} |`);
  }
  lines.push('');
  return lines.join('\n');
}
