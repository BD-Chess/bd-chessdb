/* 8zChess Lab (v1.9.0-lab) — Pure Modular RHPi Features Engine (0 External APIs, < 1 ms)
 * 1. refuteExplainSL (7-step deterministic tactical/positional refutation + Counterfactual Witness Gate)
 * 2. Socratic Coach (3-stage progressive conceptual hints)
 * 3. 10-Second Intuition Compass (Calm vs Critical calibration vs #1-#2 gap)
 * 4. Prophylaxis / Opponent Threat Null-Move FEN builder
 * 5. Chess X-Ray (64-square attack/defense tension & hanging-piece heatmap)
 * 6. Personal Mistake Vault (localStorage 8zchess_lab_mistakes)
 * 7. Multi-PGN Tournament Merger (60+60=120 paired pentanomial aggregation)
 * 8. Eval Graph & Split-Brain Diff (8zVC vs CDB divergence analyzer)
 * Pure ES module (browser + Node unit-test safe).
 * SPDX-License-Identifier: MIT
 */

export const MISTAKE_VAULT_KEY = '8zchess_lab_mistakes';
export const INTUITION_STATS_KEY = '8zchess_lab_intuition_v1';

export const DEFAULT_LAB_FEATURES = Object.freeze({
  refuteExplain: true,
  socraticCoach: true,
  intuitionCompass: true,
  prophylaxisThreat: true,
  chessXray: false,
  mistakeVault: true,
  sparFromHere: true,
  analysisCockpit: true,
});

export function normalizeLabFeatures(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const [k, defVal] of Object.entries(DEFAULT_LAB_FEATURES)) {
    out[k] = typeof src[k] === 'boolean' ? src[k] : defVal;
  }
  return out;
}

const PIECE_VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

function pieceName(type, lang = 'sl') {
  const map = lang === 'sl'
    ? { p: 'kmeta', n: 'skakača', b: 'lovca', r: 'trdnjavo', q: 'damo', k: 'kralja' }
    : { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  return map[type] || (lang === 'sl' ? 'figuro' : 'piece');
}

function pieceNom(type, lang = 'sl') {
  const map = lang === 'sl'
    ? { p: 'kmet', n: 'skakač', b: 'lovec', r: 'trdnjava', q: 'dama', k: 'kralj' }
    : { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  return map[type] || (lang === 'sl' ? 'figura' : 'piece');
}

function materialBalanceWhite(g) {
  const b = g.board();
  let s = 0;
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const c = b[r][f];
      if (!c) continue;
      s += (c.color === 'w' ? 1 : -1) * (PIECE_VAL[c.type] || 0);
    }
  }
  return s;
}

function parseUciBasic(uci) {
  const s = String(uci || '').trim().toLowerCase();
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(s)) return null;
  return { from: s.slice(0, 2), to: s.slice(2, 4), promotion: s.length === 5 ? s[4] : undefined };
}

function sqCoords(sq) {
  return { f: sq.charCodeAt(0) - 97, r: 8 - Number(sq[1]) };
}

function coordsToSq(f, r) {
  if (f < 0 || f > 7 || r < 0 || r > 7) return null;
  return `${FILES[f]}${8 - r}`;
}

// ── 5. Chess X-Ray: Pure 64-square Attack/Defense Tension Heatmap (< 0.5 ms) ──
function computeAttacksByColor(board) {
  const wAtk = Array.from({ length: 8 }, () => new Uint8Array(8));
  const bAtk = Array.from({ length: 8 }, () => new Uint8Array(8));

  const addSlide = (grid, f, r, dirs) => {
    for (const [df, dr] of dirs) {
      let cf = f + df;
      let cr = r + dr;
      while (cf >= 0 && cf < 8 && cr >= 0 && cr < 8) {
        grid[cr][cf] += 1;
        if (board[cr][cf]) break;
        cf += df;
        cr += dr;
      }
    }
  };

  const KNIGHT_D = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  const KING_D = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  const BISHOP_D = [[-1,-1],[-1,1],[1,-1],[1,1]];
  const ROOK_D = [[-1,0],[1,0],[0,-1],[0,1]];
  const QUEEN_D = [...BISHOP_D, ...ROOK_D];

  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const cell = board[r][f];
      if (!cell) continue;
      const grid = cell.color === 'w' ? wAtk : bAtk;
      if (cell.type === 'p') {
        const dr = cell.color === 'w' ? -1 : 1;
        const nr = r + dr;
        if (nr >= 0 && nr < 8) {
          if (f - 1 >= 0) grid[nr][f - 1] += 1;
          if (f + 1 < 8) grid[nr][f + 1] += 1;
        }
      } else if (cell.type === 'n') {
        for (const [df, dr] of KNIGHT_D) {
          const nf = f + df, nr = r + dr;
          if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) grid[nr][nf] += 1;
        }
      } else if (cell.type === 'k') {
        for (const [df, dr] of KING_D) {
          const nf = f + df, nr = r + dr;
          if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) grid[nr][nf] += 1;
        }
      } else if (cell.type === 'b') {
        addSlide(grid, f, r, BISHOP_D);
      } else if (cell.type === 'r') {
        addSlide(grid, f, r, ROOK_D);
      } else if (cell.type === 'q') {
        addSlide(grid, f, r, QUEEN_D);
      }
    }
  }
  return { wAtk, bAtk };
}

export function computeXrayTensionMap(fen, createChess) {
  const out = {};
  try {
    const g = createChess(fen);
    const board = g.board();
    const { wAtk, bAtk } = computeAttacksByColor(board);
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const sq = coordsToSq(f, r);
        const w = wAtk[r][f];
        const b = bAtk[r][f];
        const cell = board[r][f];
        let state = 'neutral';
        let hanging = false;
        if (cell && cell.type !== 'k') {
          const own = cell.color === 'w' ? w : b;
          const opp = cell.color === 'w' ? b : w;
          if (opp > own) hanging = true;
        }
        if (w > 0 && b > 0) state = 'contested';
        else if (w > b) state = 'white';
        else if (b > w) state = 'black';
        out[sq] = {
          sq,
          wAtk: w,
          bAtk: b,
          tension: w + b,
          state,
          hanging,
          piece: cell ? `${cell.color}${cell.type}` : null,
        };
      }
    }
  } catch (_) {}
  return out;
}

function getPieceTargetsFromSquare(board, sq, color) {
  const { f, r } = sqCoords(sq);
  const cell = board[r]?.[f];
  if (!cell || cell.color !== color) return [];
  const targets = [];
  const addIfOpp = (nf, nr) => {
    if (nf < 0 || nf > 7 || nr < 0 || nr > 7) return false;
    const t = board[nr][nf];
    if (t) {
      if (t.color !== color) targets.push({ sq: coordsToSq(nf, nr), type: t.type, val: PIECE_VAL[t.type] || 0 });
      return true;
    }
    return false;
  };
  if (cell.type === 'p') {
    const dr = color === 'w' ? -1 : 1;
    addIfOpp(f - 1, r + dr);
    addIfOpp(f + 1, r + dr);
  } else if (cell.type === 'n') {
    for (const [df, dr] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) addIfOpp(f + df, r + dr);
  } else if (cell.type === 'k') {
    for (const [df, dr] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) addIfOpp(f + df, r + dr);
  } else {
    const dirs = cell.type === 'b'
      ? [[-1,-1],[-1,1],[1,-1],[1,1]]
      : (cell.type === 'r' ? [[-1,0],[1,0],[0,-1],[0,1]] : [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]]);
    for (const [df, dr] of dirs) {
      let cf = f + df, cr = r + dr;
      while (cf >= 0 && cf < 8 && cr >= 0 && cr < 8) {
        if (addIfOpp(cf, cr)) break;
        cf += df;
        cr += dr;
      }
    }
  }
  return targets;
}

// ── 1. "Zakaj NE ta poteza?" (refuteExplainSL + Counterfactual Witness Gate) ──
export function classifyRefutation({
  fenBefore,
  badMoveUci,
  refutationPvUcis = [],
  evalLossCp = 0,
  finalScoreWhite = null,
  lang = 'sl',
  createChess,
} = {}) {
  const isSl = lang === 'sl';
  const lossCp = Math.max(0, Math.round(Number(evalLossCp) || 0));
  const lossPawns = (lossCp / 100).toFixed(2);
  const lossStr = isSl ? `−${lossPawns.replace('.', ',')}` : `-${lossPawns}`;

  const g = createChess(fenBefore);
  const mover = g.turn();
  const opp = mover === 'w' ? 'b' : 'w';
  const mat0 = materialBalanceWhite(g) * (mover === 'w' ? 1 : -1);

  const parsedBad = parseUciBasic(badMoveUci);
  if (!parsedBad) return null;
  const badPlayed = g.move({ from: parsedBad.from, to: parsedBad.to, promotion: parsedBad.promotion });
  if (!badPlayed) return null;

  const pvSteps = [{
    fen: g.fen(),
    from: badPlayed.from,
    to: badPlayed.to,
    san: badPlayed.san,
    color: mover,
    isBadMove: true,
  }];

  const oppPv = [];
  for (const rawUci of (Array.isArray(refutationPvUcis) ? refutationPvUcis : []).slice(0, 4)) {
    const p = parseUciBasic(rawUci);
    if (!p) break;
    const c = g.turn();
    const mv = g.move({ from: p.from, to: p.to, promotion: p.promotion });
    if (!mv) break;
    const step = {
      fen: g.fen(),
      from: mv.from,
      to: mv.to,
      san: mv.san,
      color: c,
      captured: mv.captured || null,
      inCheck: g.in_check(),
      inMate: g.in_checkmate(),
    };
    pvSteps.push(step);
    oppPv.push(step);
    if (step.inMate) break;
  }

  const matEnd = materialBalanceWhite(g) * (mover === 'w' ? 1 : -1);
  const netMatLoss = mat0 - matEnd;
  const pvSan = oppPv.map((s) => s.san).join(' ');
  const m1 = oppPv[0];

  // Check mate witness
  const mateWitness = oppPv.some((s) => s.inMate) || (finalScoreWhite != null && Math.abs(finalScoreWhite) >= 85000);
  if (mateWitness) {
    return {
      category: 'mate',
      hasTacticalWitness: true,
      title: isSl ? 'Prisilen mat / smrtonosen napad' : 'Forced mate / decisive mating attack',
      explanation: isSl
        ? `${badPlayed.san} dovoli neposreden matni napad (${pvSan || 'prisiljen mat'}).`
        : `${badPlayed.san} allows a decisive mating attack (${pvSan || 'forced mate'}).`,
      pvSan,
      pvSteps,
    };
  }

  // Check immediate capture of undefended/hanging piece on S2
  if (m1 && m1.captured && netMatLoss >= 250) {
    const pLbl = pieceName(m1.captured, lang);
    return {
      category: 'hanging',
      hasTacticalWitness: true,
      title: isSl ? 'Podarjena / nebranjena figura' : 'Hanging / undefended piece',
      explanation: isSl
        ? `${badPlayed.san} pusti ${pLbl} na ${m1.to} brez zadostne obrambe — sledi ${pvSan} (${lossStr}).`
        : `${badPlayed.san} leaves the ${pLbl} on ${m1.to} undefended — ${pvSan} wins material (${lossStr}).`,
      pvSan,
      pvSteps,
    };
  }

  // Check fork / double attack on S2
  if (m1) {
    const gAfterM1 = createChess(m1.fen);
    const targets = getPieceTargetsFromSquare(gAfterM1.board(), m1.to, opp);
    const highTargets = targets.filter((t) => t.type === 'k' || t.val >= 300);
    if (highTargets.length >= 2 && (netMatLoss >= 150 || lossCp >= 150)) {
      const t1 = highTargets[0].sq;
      const t2 = highTargets[1].sq;
      return {
        category: 'fork',
        hasTacticalWitness: true,
        title: isSl ? 'Vilice / dvojni napad' : 'Fork / double attack',
        explanation: isSl
          ? `${badPlayed.san} dovoli vilice z ${m1.san} na ${t1} in ${t2} (${pvSan}).`
          : `${badPlayed.san} allows a double attack with ${m1.san} on ${t1} and ${t2} (${pvSan}).`,
        pvSan,
        pvSteps,
      };
    }
  }

  // Check tactical material win by S4 (exchange / piece)
  if (netMatLoss >= 180) {
    const pawnsLost = (netMatLoss / 100).toFixed(1);
    return {
      category: 'tactical_material',
      hasTacticalWitness: true,
      title: isSl ? 'Taktična izguba materiala' : 'Tactical material loss',
      explanation: isSl
        ? `${badPlayed.san} vodi v taktično izgubo materiala (−${pawnsLost.replace('.', ',')} kmeta) po ${pvSan}.`
        : `${badPlayed.san} loses material (-${pawnsLost} pawns) after ${pvSan}.`,
      pvSan,
      pvSteps,
    };
  }

  // Check pawn loss by S4
  if (netMatLoss >= 80) {
    return {
      category: 'pawn_loss',
      hasTacticalWitness: true,
      title: isSl ? 'Izguba kmeta' : 'Pawn loss',
      explanation: isSl
        ? `${badPlayed.san} izgubi kmeta po ${pvSan} (${lossStr}).`
        : `${badPlayed.san} drops a pawn after ${pvSan} (${lossStr}).`,
      pvSan,
      pvSteps,
    };
  }

  // Check disruptive check / king safety hit
  if (m1 && m1.inCheck && lossCp >= 120) {
    return {
      category: 'king_safety',
      hasTacticalWitness: true,
      title: isSl ? 'Oslabljen kralj / siljen šah' : 'Weakened king / forcing check',
      explanation: isSl
        ? `${badPlayed.san} oslabi položaj kralja in dovoli močan šah ${pvSan} (${lossStr}).`
        : `${badPlayed.san} weakens king safety and permits forcing check ${pvSan} (${lossStr}).`,
      pvSan,
      pvSteps,
    };
  }

  // Counterfactual Witness Gate honest fallback (ZERO hallucination!)
  return {
    category: 'positional',
    hasTacticalWitness: false,
    title: isSl ? 'Dolgoročna pozicijska prednost' : 'Long-term positional advantage',
    explanation: isSl
      ? `Dolgoročna pozicijska prednost (${lossStr}) brez neposredne taktične prisile${pvSan ? ` · ${pvSan}` : ''}.`
      : `Long-term positional advantage (${lossStr}) without immediate tactical force${pvSan ? ` · ${pvSan}` : ''}.`,
    pvSan,
    pvSteps,
  };
}

// ── 2. Socratic Coach (3-Stage Progressive Hints) ──
export function buildSocraticHint({ fen, topLines = [], step = 1, lang = 'sl', createChess } = {}) {
  const isSl = lang === 'sl';
  if (!Array.isArray(topLines) || !topLines.length) return null;
  const best = topLines[0];
  const second = topLines[1] || null;
  const g = createChess(fen);
  const parsed1 = parseUciBasic(best.uciMove);
  if (!parsed1) return null;
  const piece = g.get(parsed1.from);
  const gap = second ? Math.abs((best.scoreCpWhite || 0) - (second.scoreCpWhite || 0)) : 200;

  const isSharp = gap >= 100 || Math.abs(best.scoreCpWhite || 0) >= 85000;
  const isCapture = String(best.sanMove || '').includes('x');
  const isCheck = String(best.sanMove || '').includes('+') || String(best.sanMove || '').includes('#');

  const fileIdx = parsed1.to.charCodeAt(0) - 97;
  const region = fileIdx <= 2
    ? (isSl ? 'damino krilo (a–c)' : 'queenside (a–c)')
    : (fileIdx >= 5 ? (isSl ? 'kraljevo krilo (f–h)' : 'kingside (f–h)') : (isSl ? 'središče (d–e)' : 'center (d–e)'));

  const clampedStep = Math.max(1, Math.min(3, Math.floor(Number(step) || 1)));

  if (clampedStep === 1) {
    let text;
    if (isCheck || (isSharp && isCapture)) {
      text = isSl
        ? 'Pozicija je taktično ostra — obstaja siljena rešitev (preveri šahe in jemanja)!'
        : 'Tactically sharp position — there is a forcing solution (check checks and captures)!';
    } else if (isSharp) {
      text = isSl
        ? 'Kritična pozicija (na rezilu noža): ena poteza izstopa — išči natančen aktiven odgovor.'
        : 'Critical knife-edge position: one move clearly stands out — look for a precise active idea.';
    } else {
      text = isSl
        ? 'Mirna strateška pozicija — izboljšaj najslabšo figuro ali ohrani nadzor nad središčem.'
        : 'Calm strategic position — improve your least active piece or strengthen central control.';
    }
    return {
      step: 1,
      totalSteps: 3,
      badge: isSl ? '🦉 Namig 1/3 · Motiv' : '🦉 Hint 1/3 · Motive',
      text,
      highlightFrom: null,
      candidates: [],
    };
  }

  if (clampedStep === 2) {
    const pNom = piece ? pieceNom(piece.type, lang) : (isSl ? 'figura' : 'piece');
    return {
      step: 2,
      totalSteps: 3,
      badge: isSl ? '🦉 Namig 2/3 · Figura' : '🦉 Hint 2/3 · Piece',
      text: isSl
        ? `Poglej, kaj lahko stori tvoj ${pNom} (${parsed1.from}) v smeri proti ${region}.`
        : `Look at what your ${pNom} on ${parsed1.from} can achieve toward the ${region}.`,
      highlightFrom: parsed1.from,
      candidates: [],
    };
  }

  // Step 3: 2-candidate Socratic duel (deterministic pseudo-order so #1 isn't always first!)
  const candList = [best.sanMove || best.uciMove];
  if (second && (second.sanMove || second.uciMove)) {
    const alt = second.sanMove || second.uciMove;
    const swap = (parsed1.from.charCodeAt(0) + parsed1.to.charCodeAt(1)) % 2 === 1;
    if (swap) candList.unshift(alt);
    else candList.push(alt);
  }
  return {
    step: 3,
    totalSteps: 3,
    badge: isSl ? '🦉 Namig 3/3 · Dvoboj' : '🦉 Hint 3/3 · Duel',
    text: candList.length === 2
      ? (isSl
          ? `Primerjaj dve kandidatki: ${candList[0]} vs ${candList[1]} — katera bolje zdrži nasprotnikov odgovor?`
          : `Compare two candidates: ${candList[0]} vs ${candList[1]} — which stands up better to the reply?`)
      : (isSl
          ? `Ključna poteza je ${candList[0]} — preveri, zakaj deluje!`
          : `Key move is ${candList[0]} — verify why it works!`),
    highlightFrom: parsed1.from,
    candidates: candList,
  };
}

// ── 3. 10-Second Intuition Compass ──
export function evaluateIntuitionCompass({ guess, topLines = [] } = {}) {
  const cleanGuess = guess === 'critical' ? 'critical' : 'calm';
  let gapCp = 0;
  if (Array.isArray(topLines) && topLines.length >= 2) {
    gapCp = Math.abs((topLines[0].scoreCpWhite || 0) - (topLines[1].scoreCpWhite || 0));
  } else if (Array.isArray(topLines) && topLines.length === 1) {
    gapCp = 120;
  }
  const actual = gapCp >= 80 ? 'critical' : 'calm';
  return {
    guess: cleanGuess,
    actual,
    gapCp: Math.round(gapCp),
    hit: cleanGuess === actual,
  };
}

export function loadIntuitionStats(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return { total: 0, hits: 0 };
  try {
    const p = JSON.parse(storage.getItem(INTUITION_STATS_KEY) || 'null');
    if (p && Number.isFinite(Number(p.total)) && Number.isFinite(Number(p.hits))) {
      return { total: Math.max(0, Math.floor(Number(p.total))), hits: Math.max(0, Math.floor(Number(p.hits))) };
    }
  } catch (_) {}
  return { total: 0, hits: 0 };
}

export function recordIntuitionResult(hit, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const cur = loadIntuitionStats(storage);
  cur.total += 1;
  if (hit) cur.hits += 1;
  if (storage) {
    try { storage.setItem(INTUITION_STATS_KEY, JSON.stringify(cur)); } catch (_) {}
  }
  return cur;
}

// ── 4. Prophylaxis / Opponent Threat Null-Move FEN Builder ──
export function buildNullMoveFen(fen, createChess) {
  try {
    const g = createChess(fen);
    if (g.in_check() || g.game_over()) {
      return { ok: false, reason: g.in_check() ? 'in_check' : 'game_over' };
    }
    const parts = g.fen().split(/\s+/);
    if (parts.length < 6) return { ok: false, reason: 'invalid_fen' };
    const threatColor = parts[1] === 'w' ? 'b' : 'w';
    parts[1] = threatColor;
    parts[3] = '-'; // Clear en-passant square after null move
    const nullFen = parts.join(' ');
    const probe = createChess(nullFen);
    if (!probe || probe.moves().length === 0) {
      return { ok: false, reason: 'no_moves' };
    }
    return { ok: true, fen: probe.fen(), threatColor };
  } catch (_) {
    return { ok: false, reason: 'error' };
  }
}

// ── 6. Personal Mistake Vault (localStorage 8zchess_lab_mistakes) ──
export function loadMistakeVault(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return [];
  try {
    const arr = JSON.parse(storage.getItem(MISTAKE_VAULT_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch (_) {
    return [];
  }
}

export function saveMistakeVault(items, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return false;
  try {
    storage.setItem(MISTAKE_VAULT_KEY, JSON.stringify(Array.isArray(items) ? items.slice(0, 100) : []));
    return true;
  } catch (_) {
    return false;
  }
}

export function addMistakeEntry(
  { fen, playedUci, playedSan = '', bestUci = '', bestSan = '', evalLossCp = 0, reason = '', createdAt = Date.now() },
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  const cleanFen = String(fen || '').trim();
  const cleanPlayed = String(playedUci || '').trim().toLowerCase();
  const loss = Math.max(0, Math.round(Number(evalLossCp) || 0));
  if (!cleanFen || !cleanPlayed || loss < 120) return null;

  const list = loadMistakeVault(storage);
  const fen4 = cleanFen.split(/\s+/).slice(0, 4).join(' ');
  const existingIdx = list.findIndex(
    (item) => String(item.fen || '').split(/\s+/).slice(0, 4).join(' ') === fen4 && item.playedUci === cleanPlayed
  );
  const entry = {
    id: existingIdx >= 0 ? list[existingIdx].id : `mv_${createdAt}_${Math.floor(Math.random() * 10000)}`,
    fen: cleanFen,
    playedUci: cleanPlayed,
    playedSan: String(playedSan || cleanPlayed),
    bestUci: String(bestUci || ''),
    bestSan: String(bestSan || bestUci || ''),
    evalLossCp: loss,
    reason: String(reason || ''),
    solved: false,
    attempts: existingIdx >= 0 ? (Number(list[existingIdx].attempts) || 0) + 1 : 1,
    createdAt,
  };

  if (existingIdx >= 0) list.splice(existingIdx, 1);
  list.unshift(entry);
  saveMistakeVault(list.slice(0, 100), storage);
  return entry;
}

export function setMistakeSolved(id, solved, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const list = loadMistakeVault(storage);
  const item = list.find((x) => x.id === id);
  if (!item) return false;
  item.solved = Boolean(solved);
  saveMistakeVault(list, storage);
  return true;
}

export function deleteMistakeEntry(id, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const list = loadMistakeVault(storage).filter((x) => x.id !== id);
  saveMistakeVault(list, storage);
  return list;
}

// ── 8A. Split-Brain Diff (8zVC vs ChessDB Divergence Detector) ──
export function computeSplitBrainDiff({ engineLines = [], cdbTop5 = [] } = {}) {
  if (!Array.isArray(engineLines) || !engineLines.length || !Array.isArray(cdbTop5) || !cdbTop5.length) {
    return null;
  }
  const eTop = engineLines[0];
  const cTop = cdbTop5[0];
  if (!eTop || !cTop) return null;
  const evalDiffCp = Math.round((Number(eTop.scoreCpWhite) || 0) - (Number(cTop.scoreCpWhite) || 0));
  const sameBest = String(eTop.uciMove || '').toLowerCase() === String(cTop.uci || '').toLowerCase();
  return {
    engineSan: eTop.sanMove || eTop.uciMove,
    engineCp: Math.round(Number(eTop.scoreCpWhite) || 0),
    cdbSan: cTop.san || cTop.uci,
    cdbCp: Math.round(Number(cTop.scoreCpWhite) || 0),
    evalDiffCp,
    absDiffCp: Math.abs(evalDiffCp),
    sameBest,
    diverged: !sameBest || Math.abs(evalDiffCp) >= 40,
  };
}

// ── 8B. Multi-PGN Tournament Merger (e.g. 60 + 60 = 120 games, 60 pentanomial pairs!) ──
export function splitPgnDatabase(rawPgnText) {
  const clean = String(rawPgnText || '').trim();
  if (!clean) return [];
  return clean
    .split(/\r?\n\s*\r?\n(?=\[Event\s)/)
    .map((s) => s.trim())
    .filter((s) => s.startsWith('['));
}

export function mergeTournamentPgns(
  pgnFileTexts,
  { parsePositionOrPgn, tcecOpenings = [], createTournament, recordTournamentGame, now = Date.now() } = {}
) {
  const texts = Array.isArray(pgnFileTexts) ? pgnFileTexts : [pgnFileTexts];
  const rawChunks = [];
  for (const txt of texts) {
    for (const chunk of splitPgnDatabase(txt)) rawChunks.push(chunk);
  }
  if (!rawChunks.length) return null;

  // Lookup map from 4-field FEN -> TCEC opening metadata (adv / cp)
  const opByFen4 = new Map();
  for (const o of (Array.isArray(tcecOpenings) ? tcecOpenings : [])) {
    const f4 = String(o.fen || '').trim().split(/\s+/).slice(0, 4).join(' ');
    if (f4) opByFen4.set(f4, o);
  }

  const parsedEntries = [];
  for (const chunk of rawChunks) {
    const parsed = parsePositionOrPgn(chunk);
    if (!parsed) continue;
    const h = parsed.headers || {};
    const res = h.Result || '*';
    if (!['1-0', '0-1', '1/2-1/2'].includes(res)) continue;
    const f4 = String(parsed.startFen || '').trim().split(/\s+/).slice(0, 4).join(' ');
    const knownOp = opByFen4.get(f4) || null;
    parsedEntries.push({
      chunk,
      headers: h,
      startFen: parsed.startFen,
      plies: parsed.moves.length,
      result: res,
      termination: h.Termination || 'normal',
      white: h.White || 'Player A',
      black: h.Black || 'Player B',
      eco: h.ECO || knownOp?.eco || 'UHO',
      openingName: h.Opening || knownOp?.name || 'Merged Opening',
      adv: knownOp?.adv || null,
      cp: knownOp?.cp ?? null,
    });
  }
  if (!parsedEntries.length) return null;

  // Infer canonical Side A & Side B from Game 1 (White = Side A, Black = Side B)
  const sideAName = parsedEntries[0].white;
  const sideBName = parsedEntries[0].black;
  const isCdbMatch = /cdb|chessdb/i.test(`${sideAName} ${sideBName}`);

  // Group into sequential pairs (consecutive 2 games sharing the same opening/pair slot)
  const openings = [];
  const pairGames = [];
  for (let i = 0; i < parsedEntries.length; i += 2) {
    const g1 = parsedEntries[i];
    const g2 = parsedEntries[i + 1] || null;
    const pairIdx = openings.length;
    openings.push({
      id: `MERGED-${String(pairIdx + 1).padStart(3, '0')}`,
      eco: g1.eco,
      name: g1.openingName,
      adv: g1.adv,
      cp: g1.cp,
      fen: g1.startFen,
    });
    pairGames.push([g1, g2]);
  }

  const totalGames = openings.length * 2;
  const merged = createTournament({
    matchup: isCdbMatch ? 'z8vcVsCdb' : 'engineVsEngine',
    totalGames,
    timeControlId: 'blitz3_2',
    strengthId: 'max',
    adjudicate: true,
    openings,
    now,
  });
  merged.playerALabel = isCdbMatch ? (/cdb|chessdb/i.test(sideAName) ? 'CDB+8zVC' : '8zVC') : sideAName;
  merged.playerBLabel = isCdbMatch ? (/cdb|chessdb/i.test(sideBName) ? 'CDB+8zVC' : '8zVC') : sideBName;

  for (let p = 0; p < pairGames.length; p++) {
    const [g1, g2] = pairGames[p];
    if (g1) {
      recordTournamentGame(merged, {
        index: p * 2,
        result: g1.result,
        termination: g1.termination,
        plies: g1.plies,
        pgn: g1.chunk,
        whiteName: g1.white,
        blackName: g1.black,
        finishedAt: now + p * 2000,
      });
    }
    if (g2) {
      recordTournamentGame(merged, {
        index: p * 2 + 1,
        result: g2.result,
        termination: g2.termination,
        plies: g2.plies,
        pgn: g2.chunk,
        whiteName: g2.white,
        blackName: g2.black,
        finishedAt: now + p * 2000 + 1000,
      });
    }
  }
  merged.status = 'completed';
  merged.mergedFilesCount = texts.length;
  return merged;
}

// ── Eval Graph Model (v1.9.9-lab: Full-width 104px, Fritsch-Butland Monotone Spline, Dual-Engine 8zVC/SF19) ──
function defaultWhiteEvalRatio(scoreCpWhite) {
  const clamped = Math.max(-1500, Math.min(1500, Number(scoreCpWhite) || 0));
  return 1.0 / (1.0 + Math.exp(-0.00368208 * clamped));
}

function fmtCoord(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '0.00';
  return (Math.round(v * 100) / 100).toFixed(2);
}

/**
 * Fritsch-Butland monotone cubic Hermite spline -> SVG cubic Bezier path (zero overshoot).
 * Accepts points [{ x, y }, ...] sorted by increasing x.
 */
export function buildMonotoneCubicPath(points) {
  if (!Array.isArray(points) || points.length === 0) return '';

  const pts = [];
  for (const raw of points) {
    const x = Number(raw?.x);
    const y = Number(raw?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (pts.length > 0 && Math.abs(x - pts[pts.length - 1].x) < 1e-9) {
      pts[pts.length - 1] = { x, y };
    } else {
      pts.push({ x, y });
    }
  }

  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) {
    return `M ${fmtCoord(pts[0].x)},${fmtCoord(pts[0].y)}`;
  }
  if (n === 2) {
    return `M ${fmtCoord(pts[0].x)},${fmtCoord(pts[0].y)} L ${fmtCoord(pts[1].x)},${fmtCoord(pts[1].y)}`;
  }

  const h = new Array(n - 1);
  const delta = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    h[i] = pts[i + 1].x - pts[i].x;
    delta[i] = (pts[i + 1].y - pts[i].y) / h[i];
  }

  const m = new Array(n);
  for (let i = 1; i < n - 1; i++) {
    const d0 = delta[i - 1];
    const d1 = delta[i];
    if (d0 * d1 <= 0) {
      m[i] = 0;
    } else {
      const w1 = 2 * h[i] + h[i - 1];
      const w2 = h[i] + 2 * h[i - 1];
      m[i] = (w1 + w2) / (w1 / d0 + w2 / d1);
    }
  }

  let m0 = ((2 * h[0] + h[1]) * delta[0] - h[0] * delta[1]) / (h[0] + h[1]);
  if (Math.sign(m0) !== Math.sign(delta[0])) m0 = 0;
  else if (Math.sign(delta[0]) !== Math.sign(delta[1]) && Math.abs(m0) > Math.abs(3 * delta[0])) {
    m0 = 3 * delta[0];
  }
  m[0] = Number.isFinite(m0) ? m0 : 0;

  const last = n - 2;
  let mn = ((2 * h[last] + h[last - 1]) * delta[last] - h[last] * delta[last - 1]) / (h[last] + h[last - 1]);
  if (Math.sign(mn) !== Math.sign(delta[last])) mn = 0;
  else if (Math.sign(delta[last]) !== Math.sign(delta[last - 1]) && Math.abs(mn) > Math.abs(3 * delta[last])) {
    mn = 3 * delta[last];
  }
  m[n - 1] = Number.isFinite(mn) ? mn : 0;

  const cmds = [`M ${fmtCoord(pts[0].x)},${fmtCoord(pts[0].y)}`];
  for (let i = 0; i < n - 1; i++) {
    const dx = h[i] / 3;
    const cp1x = pts[i].x + dx;
    const cp1y = pts[i].y + m[i] * dx;
    const cp2x = pts[i + 1].x - dx;
    const cp2y = pts[i + 1].y - m[i + 1] * dx;
    cmds.push(
      `C ${fmtCoord(cp1x)},${fmtCoord(cp1y)} ${fmtCoord(cp2x)},${fmtCoord(cp2y)} ${fmtCoord(pts[i + 1].x)},${fmtCoord(pts[i + 1].y)}`
    );
  }
  return cmds.join(' ');
}

function buildClosedAreaPath(linePath, firstX, lastX, yBase) {
  if (!linePath) return '';
  return `${linePath} L ${fmtCoord(lastX)},${fmtCoord(yBase)} L ${fmtCoord(firstX)},${fmtCoord(yBase)} Z`;
}

export function buildEvalGraphModel({
  totalPlies,
  viewingPly,
  labEvalHistory = {},
  labEvalHistoryBySource = null,
  fallbackEvalAtPly = null,
  evalRatioFn = defaultWhiteEvalRatio,
  width = 1000,
  height = 104,
  padY = 6,
} = {}) {
  const W = Number.isFinite(Number(width)) && Number(width) > 0 ? Number(width) : 1000;
  const H = Number.isFinite(Number(height)) && Number(height) > 0 ? Number(height) : 104;
  const pad = Number.isFinite(Number(padY)) && Number(padY) >= 0 ? Math.min(Number(padY), H / 2 - 1) : 6;
  const nPlies = Math.max(0, Math.floor(Number(totalPlies) || 0));
  const vPly = Math.max(0, Math.min(nPlies, Math.floor(Number(viewingPly) || 0)));
  const ratioFn = typeof evalRatioFn === 'function' ? evalRatioFn : defaultWhiteEvalRatio;
  const usableH = H - 2 * pad;

  const plyToX = (p) => (nPlies > 0 ? (p / nPlies) * W : 0);
  const plyToXPct = (p) => (nPlies > 0 ? (p / nPlies) * 100 : 0);
  const cpToY = (cp) => {
    const r = Number(ratioFn(cp));
    const clampedRatio = Number.isFinite(r) ? Math.max(0, Math.min(1, r)) : 0.5;
    return (1 - clampedRatio) * usableH + pad;
  };
  const yToPct = (y) => (y / H) * 100;

  const yZero = cpToY(0);
  const yPlus5 = cpToY(500);
  const yMinus5 = cpToY(-500);

  const extractSourcePoints = (srcMap) => {
    if (!srcMap || typeof srcMap !== 'object') return [];
    const out = [];
    for (let p = 0; p <= nPlies; p++) {
      const raw = srcMap[p];
      if (raw == null || raw === '') continue;
      const cp = Number(raw);
      if (!Number.isFinite(cp)) continue;
      const x = plyToX(p);
      const y = cpToY(cp);
      out.push({ ply: p, cp, x, y, xPct: plyToXPct(p), yPct: yToPct(y) });
    }
    return out;
  };

  const buildSeries = (id, label, color, pts) => {
    if (pts.length >= 2) {
      const linePath = buildMonotoneCubicPath(pts);
      const areaPath = buildClosedAreaPath(linePath, pts[0].x, pts[pts.length - 1].x, yZero);
      return { id, label, color, points: pts, linePath, areaPath, isSinglePoint: false };
    }
    if (pts.length === 1) {
      const pt = pts[0];
      const halfSpan = Math.min(12, Math.max(4, W * 0.008));
      const x1 = Math.max(0, pt.x - halfSpan);
      const x2 = Math.min(W, pt.x + halfSpan);
      const linePath = `M ${fmtCoord(x1)},${fmtCoord(pt.y)} L ${fmtCoord(x2)},${fmtCoord(pt.y)}`;
      return { id, label, color, points: pts, linePath, areaPath: '', isSinglePoint: true };
    }
    return { id, label, color, points: [], linePath: '', areaPath: '', isSinglePoint: false };
  };

  const resolveCombinedCpAtPly = (p) => {
    const raw = labEvalHistory?.[p];
    if (raw != null && raw !== '' && Number.isFinite(Number(raw))) {
      return Number(raw);
    }
    if (typeof fallbackEvalAtPly === 'function') {
      const fb = Number(fallbackEvalAtPly(p));
      if (Number.isFinite(fb)) return fb;
    }
    return 0;
  };

  const pts8z = extractSourcePoints(labEvalHistoryBySource?.['8zvc']);
  const ptsSf = extractSourcePoints(labEvalHistoryBySource?.['sf19']);
  const isDualEngine = pts8z.length >= 1 && ptsSf.length >= 1;

  let series;
  let cursor;

  if (isDualEngine) {
    series = [
      buildSeries('8zvc', '8zVC', '#34d399', pts8z),
      buildSeries('sf19', 'SF19', '#38bdf8', ptsSf),
    ];

    const pt8 = pts8z.find((pt) => pt.ply === vPly);
    const ptS = ptsSf.find((pt) => pt.ply === vPly);
    const histRaw = labEvalHistory?.[vPly];
    const histCp = histRaw != null && Number.isFinite(Number(histRaw)) ? Number(histRaw) : null;

    if (pt8 && (!ptS || histCp === pt8.cp)) {
      cursor = { ...pt8, source: '8zvc' };
    } else if (ptS) {
      cursor = { ...ptS, source: 'sf19' };
    } else {
      const cp = resolveCombinedCpAtPly(vPly);
      const x = plyToX(vPly);
      const y = cpToY(cp);
      cursor = { ply: vPly, cp, x, y, xPct: plyToXPct(vPly), yPct: yToPct(y), source: 'combined' };
    }
  } else {
    const combinedPts = [];
    for (let p = 0; p <= nPlies; p++) {
      const cp = resolveCombinedCpAtPly(p);
      const x = plyToX(p);
      const y = cpToY(cp);
      combinedPts.push({ ply: p, cp, x, y, xPct: plyToXPct(p), yPct: yToPct(y) });
    }
    series = [buildSeries('combined', 'Eval', '#34d399', combinedPts)];
    const curPt = combinedPts[vPly] || {
      ply: 0,
      cp: 0,
      x: 0,
      y: yZero,
      xPct: 0,
      yPct: yToPct(yZero),
    };
    cursor = { ...curPt, source: 'combined' };
  }

  return {
    width: W,
    height: H,
    padY: pad,
    totalPlies: nPlies,
    viewingPly: vPly,
    isDualEngine,
    refs: {
      zero: { cp: 0, y: yZero, yPct: yToPct(yZero), label: '0.00' },
      plus5: { cp: 500, y: yPlus5, yPct: yToPct(yPlus5), label: '+5' },
      minus5: { cp: -500, y: yMinus5, yPct: yToPct(yMinus5), label: '-5' },
    },
    series,
    cursor,
  };
}
