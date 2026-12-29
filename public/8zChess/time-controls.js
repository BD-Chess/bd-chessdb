/* 8zChess Web PWA — Standard, FIDE (2-Phase 90/40+30), and TCEC Time Controls (v1.4.1)
 * Pure ES module (browser + Node test safe). Preserves legacy IDs for localStorage compatibility.
 * SPDX-License-Identifier: MIT
 */

export const TIME_CONTROLS = {
  // Unlimited (∞) — hard manual-commit mode (8zVC always waits for Play Now / Odigraj)
  untimed: {
    id: 'untimed',
    group: 'unlimited',
    label: '∞',
    initialSec: 0,
    incSec: 0,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '-',
    noteKey: 'tcNoteUnlimited',
  },

  // Bullet / Blitz
  bullet1_0: {
    id: 'bullet1_0',
    group: 'bulletBlitz',
    label: '1+0',
    initialSec: 60,
    incSec: 0,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '60+0',
  },
  bullet2_1: {
    id: 'bullet2_1',
    group: 'bulletBlitz',
    label: '2+1',
    initialSec: 120,
    incSec: 1,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '120+1',
  },
  blitz3_0: {
    id: 'blitz3_0',
    group: 'bulletBlitz',
    label: '3+0',
    initialSec: 180,
    incSec: 0,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '180+0',
  },
  blitz3_2: {
    id: 'blitz3_2',
    group: 'bulletBlitz',
    label: '3+2',
    initialSec: 180,
    incSec: 2,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '180+2',
  },
  blitz5_0: {
    id: 'blitz5_0',
    group: 'bulletBlitz',
    label: '5+0',
    initialSec: 300,
    incSec: 0,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '300+0',
  },
  blitz5_3: {
    id: 'blitz5_3',
    group: 'bulletBlitz',
    label: '5+3',
    initialSec: 300,
    incSec: 3,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '300+3',
  },

  // Rapid
  rapid10_0: {
    id: 'rapid10_0',
    group: 'rapid',
    label: '10+0',
    initialSec: 600,
    incSec: 0,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '600+0',
  },
  rapid10_5: {
    id: 'rapid10_5',
    group: 'rapid',
    label: '10+5',
    initialSec: 600,
    incSec: 5,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '600+5',
  },
  rapid15_10: {
    id: 'rapid15_10',
    group: 'rapid',
    label: '15+10',
    initialSec: 900,
    incSec: 10,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '900+10',
  },

  // Classical (FIDE)
  classical30_0: {
    id: 'classical30_0',
    group: 'classical',
    label: '30+0',
    initialSec: 1800,
    incSec: 0,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '1800+0',
  },
  classical30_20: {
    id: 'classical30_20',
    group: 'classical',
    label: '30+20',
    initialSec: 1800,
    incSec: 20,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '1800+20',
  },
  classical60_30: {
    id: 'classical60_30',
    group: 'classical',
    label: '60+30',
    initialSec: 3600,
    incSec: 30,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '3600+30',
  },
  classical90_30: {
    id: 'classical90_30',
    group: 'classical',
    label: '90+30',
    initialSec: 5400,
    incSec: 30,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '5400+30',
  },
  fide90_40_30: {
    id: 'fide90_40_30',
    group: 'classical',
    label: '90/40+30',
    initialSec: 5400,
    incSec: 30,
    bonusAfterMove: 40,
    bonusSec: 1800,
    pgn: '40/5400+30:1800+30',
    noteKey: 'tcNoteFide40',
  },

  // TCEC Official Formats
  tcec30_5: {
    id: 'tcec30_5',
    group: 'tcec',
    label: '30+5',
    initialSec: 1800,
    incSec: 5,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '1800+5',
    noteKey: 'tcNoteTcecCup',
  },
  tcec60_10: {
    id: 'tcec60_10',
    group: 'tcec',
    label: '60+10',
    initialSec: 3600,
    incSec: 10,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '3600+10',
    noteKey: 'tcNoteTcecPremier',
  },
  tcec120_10: {
    id: 'tcec120_10',
    group: 'tcec',
    label: '120+10',
    initialSec: 7200,
    incSec: 10,
    bonusAfterMove: 0,
    bonusSec: 0,
    pgn: '7200+10',
    noteKey: 'tcNoteTcecSuperfinal',
  },
};

export const TIME_CONTROL_GROUPS = [
  { id: 'unlimited', titleKey: 'tcGroupUnlimited', ids: ['untimed'] },
  {
    id: 'bulletBlitz',
    titleKey: 'tcGroupBulletBlitz',
    ids: ['bullet1_0', 'bullet2_1', 'blitz3_0', 'blitz3_2', 'blitz5_0', 'blitz5_3'],
  },
  { id: 'rapid', titleKey: 'tcGroupRapid', ids: ['rapid10_0', 'rapid10_5', 'rapid15_10'] },
  {
    id: 'classical',
    titleKey: 'tcGroupClassical',
    ids: ['classical30_0', 'classical30_20', 'classical60_30', 'classical90_30', 'fide90_40_30'],
  },
  { id: 'tcec', titleKey: 'tcGroupTcec', ids: ['tcec30_5', 'tcec60_10', 'tcec120_10'] },
];

export function getTimeControl(id) {
  return TIME_CONTROLS[id] || TIME_CONTROLS.blitz5_0;
}

/**
 * Formats remaining clock seconds:
 * - Untimed -> '∞'
 * - >= 3600s -> 'H:MM:SS' (e.g. '1:30:00' for 90+30, '2:00:00' for 120+10)
 * - < 3600s  -> 'M:SS'    (e.g. '30:00', '5:00', '0:09')
 */
export function formatClockSeconds(sec, tc) {
  if (!tc || Number(tc.initialSec) <= 0) return '∞';
  const s = Math.max(0, Math.ceil(Number(sec) || 0));
  if (s >= 3600) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

/**
 * Applies post-move Fischer increment and 2-phase FIDE move-40 bonus (+30 min = +1800s)
 * independently per player, guaranteed awarded at most once per side.
 */
export function applyMoveClockIncrement({
  remainingSec,
  tc,
  moverCompletedMoves,
  alreadyAwardedBonus = false,
}) {
  if (!tc || Number(tc.initialSec) <= 0) {
    return { remainingSec: 0, bonusAwarded: Boolean(alreadyAwardedBonus), justAwardedBonus: false };
  }
  let next = Math.max(0, Number(remainingSec) || 0);
  if (tc.incSec > 0) {
    next += tc.incSec;
  }
  let bonusAwarded = Boolean(alreadyAwardedBonus);
  let justAwardedBonus = false;
  if (
    !bonusAwarded &&
    tc.bonusAfterMove > 0 &&
    tc.bonusSec > 0 &&
    Number(moverCompletedMoves) === tc.bonusAfterMove
  ) {
    next += tc.bonusSec;
    bonusAwarded = true;
    justAwardedBonus = true;
  }
  return { remainingSec: next, bonusAwarded, justAwardedBonus };
}

export function formatPgnTimeControl(tc) {
  return tc?.pgn || '-';
}
