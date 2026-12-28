/* 8zChess Web PWA — Chess Logic, Eval Formatting, Smart Quality Filter & PGN/FEN Parser
 * Wraps the self-hosted global Chess (from /chess/js/chess.min.js) with zero external CDNs.
 */

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const FILES = 'abcdefgh';

export function createChess(fen) {
  const ChessCtor = globalThis.Chess;
  if (typeof ChessCtor !== 'function') {
    throw new Error('Self-hosted Chess library failed to load');
  }
  return fen ? new ChessCtor(fen) : new ChessCtor();
}

export function squareName(sqIdx) {
  const f = sqIdx & 7;
  const r = (sqIdx >> 3) + 1;
  return `${FILES[f]}${r}`;
}

export function squareIndex(name) {
  if (typeof name !== 'string' || name.length !== 2) return -1;
  const f = FILES.indexOf(name[0].toLowerCase());
  const r = Number(name[1]) - 1;
  if (f < 0 || r < 0 || r > 7 || !Number.isInteger(r)) return -1;
  return r * 8 + f;
}

export function moveToUci(m) {
  if (!m) return '';
  return `${m.from}${m.to}${m.promotion || ''}`;
}

export function parseUci(uci) {
  if (typeof uci !== 'string' || uci.length < 4) return null;
  const from = uci.slice(0, 2).toLowerCase();
  const to = uci.slice(2, 4).toLowerCase();
  const promotion = uci.length >= 5 ? uci[4].toLowerCase() : undefined;
  if (squareIndex(from) < 0 || squareIndex(to) < 0) return null;
  return { from, to, promotion };
}

/**
 * Converts UCI side-to-move score (cp or mate) into unified White-perspective centipawns,
 * where mates map to +/-(90000 - (mateMoves*2 - 1)) — matching iOS 8zChess exactly.
 */
export function uciInfoToScoreWhite(info, sideToMove) {
  const sign = sideToMove === 'b' ? -1 : 1;
  if (info.mate != null && Number.isFinite(info.mate)) {
    const m = info.mate;
    if (m === 0) return 0;
    const whiteMate = sign * m;
    const moves = Math.max(1, Math.abs(whiteMate));
    const mag = 90000 - (moves * 2 - 1);
    return whiteMate > 0 ? mag : -mag;
  }
  if (info.scoreCp != null && Number.isFinite(info.scoreCp)) {
    return Math.round(sign * info.scoreCp);
  }
  return 0;
}

/**
 * Formats White-perspective scoreCpWhite:
 *  - 'centipawns' (default): '+45', '-11', '0', '+M2', '-M3'
 *  - 'pawns': '+0.45', '-0.11', '0.00', '+M2', '-M3'
 */
export function formatScore(scoreCpWhite, format = 'centipawns') {
  const v = Math.round(Number(scoreCpWhite) || 0);
  if (Math.abs(v) >= 85000) {
    const ply = Math.max(1, 90000 - Math.abs(v));
    const mateMoves = Math.floor((ply + 1) / 2);
    return v > 0 ? `+M${mateMoves}` : `-M${mateMoves}`;
  }
  if (format === 'pawns') {
    if (v === 0) return '0.00';
    const pawns = (v / 100).toFixed(2);
    return v > 0 ? `+${pawns}` : pawns;
  }
  if (v === 0) return '0';
  return v > 0 ? `+${v}` : `${v}`;
}

export function formatElapsed(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${m}:${String(rem).padStart(2, '0')}`;
}

/**
 * White winning ratio [0..1] for smooth vertical eval bar (exact iOS logistic curve).
 */
export function whiteEvalRatio(scoreCpWhite) {
  const clamped = Math.max(-1500, Math.min(1500, Number(scoreCpWhite) || 0));
  return 1.0 / (1.0 + Math.exp(-0.00368208 * clamped));
}

/**
 * Smart Quality Filter for Analysis Top-5 On-Board Eval Badges (1:1 iOS ChessPosition.smartQualityMask):
 * Always shows #1 (★); shows #2..#5 ONLY if genuinely good (<= 80 cp loss or mate rule).
 */
export function smartQualityMask(scoresCpWhite, sideToMove) {
  if (!scoresCpWhite || !scoresCpWhite.length) return [];
  const sign = sideToMove === 'b' ? -1 : 1;
  const stmScores = scoresCpWhite.map((s) => s * sign);
  const best = stmScores[0];
  const bestIsMate = best >= 85000;
  const hasOtherMate = bestIsMate && stmScores.slice(1).some((s) => s >= 85000);

  const mask = [true];
  for (let i = 1; i < stmScores.length; i++) {
    const sc = stmScores[i];
    if (bestIsMate) {
      mask.push(hasOtherMate ? sc >= 85000 : sc >= 500);
    } else {
      mask.push(best - sc <= 80);
    }
  }
  return mask;
}

/**
 * Converts UCI PV moves starting from `fen` into clean algebraic SAN notation.
 */
export function formatPvAsSan(fen, uciMoves, maxPlies = 8) {
  if (!uciMoves || !uciMoves.length) return '';
  let game;
  try {
    game = createChess(fen);
  } catch (_) {
    return uciMoves.slice(0, maxPlies).join(' ');
  }
  const parts = [];
  const slice = uciMoves.slice(0, maxPlies);
  for (let i = 0; i < slice.length; i++) {
    const parsed = parseUci(slice[i]);
    if (!parsed) {
      parts.push(slice[i]);
      break;
    }
    const turn = game.turn();
    const fullmove = Number(game.fen().split(' ')[5]) || 1;
    const played = game.move({ from: parsed.from, to: parsed.to, promotion: parsed.promotion });
    if (!played) {
      parts.push(slice[i]);
      break;
    }
    if (turn === 'w') {
      parts.push(`${fullmove}. ${played.san}`);
    } else if (i === 0) {
      parts.push(`${fullmove}... ${played.san}`);
    } else {
      parts.push(played.san);
    }
  }
  return parts.join(' ');
}

export function uciToSan(fen, uci) {
  const parsed = parseUci(uci);
  if (!parsed) return uci;
  try {
    const g = createChess(fen);
    const m = g.move({ from: parsed.from, to: parsed.to, promotion: parsed.promotion });
    return m ? m.san : uci;
  } catch (_) {
    return uci;
  }
}

/**
 * Lightweight material + central bonus fallback eval (White perspective, centipawns)
 * used only when engine has not evaluated a reviewed ply yet.
 */
export function staticEvalWhite(fen) {
  try {
    const g = createChess(fen);
    const b = g.board();
    const vals = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
    let score = 0;
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = b[r][f];
        if (!cell) continue;
        const centerBonus = (r >= 2 && r <= 5 && f >= 2 && f <= 5) ? 10 : 0;
        const v = (vals[cell.type] || 0) + (cell.type !== 'k' ? centerBonus : 0);
        score += cell.color === 'w' ? v : -v;
      }
    }
    return score;
  } catch (_) {
    return 0;
  }
}

export function repetitionKey(fen) {
  return fen.split(/\s+/).slice(0, 4).join(' ');
}

export function findKingSquare(fen, color) {
  const g = createChess(fen);
  const b = g.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const cell = b[r][f];
      if (cell && cell.type === 'k' && cell.color === color) {
        return `${FILES[f]}${8 - r}`;
      }
    }
  }
  return null;
}

/**
 * Robust FEN or PGN parser (supports direct FEN, PGN with [FEN "..."], comments, RAVs, NAGs).
 * Returns { startFen, customStart, moves: [{ from, to, promotion, san, uci, color, fullmove, fenAfter }], headers } or null.
 */
export function parsePositionOrPgn(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return null;

  const lines = trimmed.split(/\r?\n/);
  const firstLine = lines[0].trim();

  // Direct FEN check
  if (!trimmed.includes('[') && (firstLine.match(/\//g) || []).length === 7) {
    const probe = createChess();
    if (probe.validate_fen(firstLine).valid && probe.load(firstLine)) {
      return {
        startFen: probe.fen(),
        customStart: probe.fen() !== START_FEN,
        moves: [],
        headers: {},
      };
    }
  }

  // Parse PGN headers and movetext
  const headers = {};
  const moveLines = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    const hm = line.match(/^\[([A-Za-z0-9_]+)\s+"(.*)"\]$/);
    if (hm) {
      headers[hm[1]] = hm[2];
    } else if (line) {
      moveLines.push(line);
    }
  }

  let startFen = START_FEN;
  let customStart = false;
  if (headers.FEN) {
    const probe = createChess();
    if (!probe.validate_fen(headers.FEN).valid || !probe.load(headers.FEN)) {
      return null;
    }
    startFen = probe.fen();
    customStart = startFen !== START_FEN;
  }

  // Strip {comments}, ; line comments, and nested (RAV variations)
  const rawMoves = moveLines.join('\n');
  let cleaned = '';
  let braceDepth = 0;
  let parenDepth = 0;
  let inLineComment = false;
  for (let i = 0; i < rawMoves.length; i++) {
    const ch = rawMoves[i];
    if (ch === '\n') {
      inLineComment = false;
      cleaned += ' ';
      continue;
    }
    if (inLineComment) continue;
    if (ch === '{') { braceDepth++; cleaned += ' '; continue; }
    if (ch === '}') { braceDepth = Math.max(0, braceDepth - 1); cleaned += ' '; continue; }
    if (braceDepth > 0) continue;
    if (ch === ';') { inLineComment = true; cleaned += ' '; continue; }
    if (ch === '(') { parenDepth++; cleaned += ' '; continue; }
    if (ch === ')') { parenDepth = Math.max(0, parenDepth - 1); cleaned += ' '; continue; }
    if (parenDepth > 0) continue;
    cleaned += ch;
  }

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  const resultSet = new Set(['1-0', '0-1', '1/2-1/2', '*']);
  const game = createChess(startFen);
  const moves = [];

  for (let tok of tokens) {
    if (resultSet.has(tok)) break;
    if (tok.startsWith('$')) continue;
    // Strip leading move numbers like "1.", "12.", "12...", "1.e4"
    const dotIdx = tok.lastIndexOf('.');
    if (dotIdx >= 0 && /^[0-9.]+$/.test(tok.slice(0, dotIdx + 1))) {
      tok = tok.slice(dotIdx + 1);
    }
    if (!tok || /^[0-9.]+$/.test(tok)) continue;
    if (resultSet.has(tok)) break;
    // Strip annotation glyphs like ! ? !! !?
    const cleanTok = tok.replace(/[!?]+$/, '');
    const turn = game.turn();
    const fullmove = Number(game.fen().split(' ')[5]) || 1;
    let played = game.move(cleanTok, { sloppy: true });
    if (!played && /^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(cleanTok)) {
      const p = parseUci(cleanTok);
      if (p) played = game.move({ from: p.from, to: p.to, promotion: p.promotion });
    }
    if (!played) return null;
    moves.push({
      from: played.from,
      to: played.to,
      promotion: played.promotion || null,
      san: played.san,
      uci: moveToUci(played),
      color: turn,
      fullmove,
      fenAfter: game.fen(),
      captured: played.captured || null,
    });
  }

  if (moves.length === 0 && !headers.FEN) {
    // Fallback scan for any valid FEN line
    for (const rawLine of lines) {
      const l = rawLine.trim();
      if ((l.match(/\//g) || []).length === 7) {
        const probe = createChess();
        if (probe.validate_fen(l).valid && probe.load(l)) {
          return {
            startFen: probe.fen(),
            customStart: probe.fen() !== START_FEN,
            moves: [],
            headers: {},
          };
        }
      }
    }
    return null;
  }

  return { startFen, customStart, moves, headers };
}
