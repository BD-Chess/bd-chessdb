import test from 'node:test';
import assert from 'node:assert/strict';

import {
  TIME_CONTROLS,
  monotonicNowMs,
  shouldRunClock,
  createWallClockTracker,
} from '../public/8zChess-lab/time-controls.js';
import { buildUciClockParams } from '../public/8zChess-lab/time-manager.js';
import { classifyTerminationKey } from '../public/8zChess-lab/tournament.js';
import {
  TIME_CONTROLS as PROD_TIME_CONTROLS,
  monotonicNowMs as prodMonotonicNowMs,
  shouldRunClock as prodShouldRunClock,
  createWallClockTracker as prodCreateWallClockTracker,
} from '../public/8zChess/time-controls.js';
import { buildUciClockParams as prodBuildUciClockParams } from '../public/8zChess/time-manager.js';
import { classifyTerminationKey as prodClassifyTerminationKey } from '../public/8zChess/tournament.js';

const TC_3_2 = TIME_CONTROLS.blitz3_2;

test('3+2 normal 200ms foreground ticking tracks exact monotonic wall time', () => {
  let nowMs = 10_000;
  const tracker = createWallClockTracker({ nowFn: () => nowMs });
  let white = TC_3_2.initialSec;
  let black = TC_3_2.initialSec;

  // Prime anchor
  let res = tracker.sync({
    activeColor: 'w',
    running: true,
    whiteTimeRemaining: white,
    blackTimeRemaining: black,
    enforceFlag: true,
  });
  assert.equal(res.elapsedSec, 0);
  assert.equal(res.whiteTimeRemaining, 180);

  // 25 normal 200ms ticks = 5.000s
  for (let i = 0; i < 25; i += 1) {
    nowMs += 200;
    res = tracker.sync({
      activeColor: 'w',
      running: true,
      whiteTimeRemaining: white,
      blackTimeRemaining: black,
      enforceFlag: true,
    });
    white = res.whiteTimeRemaining;
    black = res.blackTimeRemaining;
  }

  assert.ok(Math.abs(white - 175.0) < 1e-9, `Expected 175.0s, got ${white}`);
  assert.equal(black, 180);
  assert.equal(res.flaggedColor, null);
});

test('3+2 heavily throttled background tab (1000ms and 15000ms intervals) deducts exact wall-clock time', () => {
  let nowMs = 25_000;
  const tracker = createWallClockTracker({ nowFn: () => nowMs });
  let white = TC_3_2.initialSec;
  let black = TC_3_2.initialSec;

  tracker.sync({
    activeColor: 'w',
    running: true,
    whiteTimeRemaining: white,
    blackTimeRemaining: black,
    enforceFlag: true,
  });

  // 5 throttled 1000ms ticks = 5.000s
  for (let i = 0; i < 5; i += 1) {
    nowMs += 1_000;
    const r = tracker.sync({
      activeColor: 'w',
      running: true,
      whiteTimeRemaining: white,
      blackTimeRemaining: black,
      enforceFlag: true,
    });
    white = r.whiteTimeRemaining;
  }
  assert.ok(Math.abs(white - 175.0) < 1e-9);

  // Deep background sleep: single 15000ms jump (visibilitychange return)
  const tStart = nowMs;
  const wBefore = white;
  nowMs += 15_000;
  const afterBg = tracker.sync({
    activeColor: 'w',
    running: true,
    whiteTimeRemaining: white,
    blackTimeRemaining: black,
    enforceFlag: true,
  });
  white = afterBg.whiteTimeRemaining;

  const ratio = (wBefore - white) / ((nowMs - tStart) / 1000);
  assert.ok(Math.abs(ratio - 1.0) <= 1e-9, `Expected 1.00 ratio, got ${ratio}`);
  assert.ok(Math.abs(white - 160.0) < 1e-9);

  // UCI wtime/btime built immediately after background sync reflects exact wall-clock deduction
  const uci = buildUciClockParams({
    whiteTimeRemainingSec: white,
    blackTimeRemainingSec: black,
    timeControl: TC_3_2,
    fullMove: 10,
    overheadMs: 300,
  });
  assert.equal(uci.wtime, 159_700);
  assert.equal(uci.btime, 179_700);
  assert.equal(uci.winc, 2_000);
  assert.equal(uci.binc, 2_000);
});

test('pause and resume lose 0.000s during pause and preserve exact pre-pause elapsed time', () => {
  let nowMs = 50_000;
  const tracker = createWallClockTracker({ nowFn: () => nowMs });
  let white = 180;
  let black = 180;

  tracker.sync({ activeColor: 'w', running: true, whiteTimeRemaining: white, blackTimeRemaining: black });

  // Active for 2.35s before pause
  nowMs += 2_350;
  const prePause = tracker.sync({ activeColor: 'w', running: true, whiteTimeRemaining: white, blackTimeRemaining: black });
  white = prePause.whiteTimeRemaining;
  tracker.freeze();
  assert.ok(Math.abs(white - 177.65) < 1e-9);

  // Paused for 60s -> 0s deducted
  nowMs += 60_000;
  const duringPause = tracker.sync({ activeColor: 'w', running: false, whiteTimeRemaining: white, blackTimeRemaining: black });
  assert.ok(Math.abs(duringPause.whiteTimeRemaining - 177.65) < 1e-9);
  assert.equal(duringPause.anchorMs, null);

  // Resume -> fresh anchor, 0s jump
  const onResume = tracker.sync({ activeColor: 'w', running: true, whiteTimeRemaining: white, blackTimeRemaining: black });
  assert.equal(onResume.elapsedSec, 0);
  assert.ok(Math.abs(onResume.whiteTimeRemaining - 177.65) < 1e-9);

  // 1.65s more thinking -> 176.00s
  nowMs += 1_650;
  const afterResume = tracker.sync({ activeColor: 'w', running: true, whiteTimeRemaining: white, blackTimeRemaining: black });
  assert.ok(Math.abs(afterResume.whiteTimeRemaining - 176.0) < 1e-9);
});

test('3+2 increment (+2s) and customStart ply-0 symmetry across both sides', () => {
  // Tournament / EvE at ply 0 (customStart opening) runs immediately
  assert.equal(
    shouldRunClock({
      tc: TC_3_2,
      isGameOver: false,
      moveCount: 0,
      isEngineVsEngine: true,
      isTournamentRunning: true,
      isSelfPlayPaused: false,
      engineTurnPaused: false,
      isHumanTurn: false,
    }),
    true
  );
  // EvE paused at ply 0 does NOT run
  assert.equal(
    shouldRunClock({
      tc: TC_3_2,
      isGameOver: false,
      moveCount: 0,
      isEngineVsEngine: true,
      isTournamentRunning: false,
      isSelfPlayPaused: true,
      engineTurnPaused: false,
      isHumanTurn: false,
    }),
    false
  );
  // Human on ply 0 (standard or customStart) waits until first move
  assert.equal(
    shouldRunClock({
      tc: TC_3_2,
      isGameOver: false,
      moveCount: 0,
      isEngineVsEngine: false,
      isTournamentRunning: false,
      isSelfPlayPaused: false,
      engineTurnPaused: false,
      isHumanTurn: true,
    }),
    false
  );
  // Human vs Engine with engineTurnPaused freezes clock
  assert.equal(
    shouldRunClock({
      tc: TC_3_2,
      isGameOver: false,
      moveCount: 4,
      isEngineVsEngine: false,
      isTournamentRunning: false,
      isSelfPlayPaused: false,
      engineTurnPaused: true,
      isHumanTurn: false,
    }),
    false
  );

  // Symmetric wall-clock + increment on ply 0 (White) and ply 1 (Black)
  let nowMs = 1_000;
  const tracker = createWallClockTracker({ nowFn: () => nowMs });
  let white = 180;
  let black = 180;

  tracker.sync({ activeColor: 'w', running: true, whiteTimeRemaining: white, blackTimeRemaining: black, enforceFlag: true });
  nowMs += 4_200;
  const m1 = tracker.commitMoveAndIncrement({
    mover: 'w',
    tc: TC_3_2,
    moverCompletedMoves: 1,
    runningBeforeMove: true,
    runningAfterMove: true,
    whiteTimeRemaining: white,
    blackTimeRemaining: black,
    enforceFlag: true,
  });
  white = m1.whiteTimeRemaining;
  black = m1.blackTimeRemaining;
  assert.equal(m1.flaggedColor, null);
  assert.ok(Math.abs(white - 177.8) < 1e-9);
  assert.equal(black, 180);

  nowMs += 4_200;
  const m2 = tracker.commitMoveAndIncrement({
    mover: 'b',
    tc: TC_3_2,
    moverCompletedMoves: 1,
    runningBeforeMove: true,
    runningAfterMove: true,
    whiteTimeRemaining: white,
    blackTimeRemaining: black,
    enforceFlag: true,
  });
  assert.equal(m2.flaggedColor, null);
  assert.ok(Math.abs(m2.whiteTimeRemaining - 177.8) < 1e-9);
  assert.ok(Math.abs(m2.blackTimeRemaining - 177.8) < 1e-9);
});

test('flag triggers at <= 0 on tick and BEFORE +2s increment when expired in throttled tab', () => {
  let nowMs = 80_000;
  const tracker = createWallClockTracker({ nowFn: () => nowMs });

  // Case 1: flag on sync tick
  tracker.sync({ activeColor: 'w', running: true, whiteTimeRemaining: 2.5, blackTimeRemaining: 60, enforceFlag: true });
  nowMs += 2_600;
  const tickFlag = tracker.sync({ activeColor: 'w', running: true, whiteTimeRemaining: 2.5, blackTimeRemaining: 60, enforceFlag: true });
  assert.equal(tickFlag.flaggedColor, 'w');
  assert.equal(tickFlag.whiteTimeRemaining, 0);

  // Case 2: flag on commitMoveAndIncrement BEFORE +2s rescue
  tracker.freeze();
  tracker.sync({ activeColor: 'b', running: true, whiteTimeRemaining: 45, blackTimeRemaining: 1.2, enforceFlag: true });
  nowMs += 1_500;
  const moveFlag = tracker.commitMoveAndIncrement({
    mover: 'b',
    tc: TC_3_2,
    moverCompletedMoves: 25,
    runningBeforeMove: true,
    runningAfterMove: true,
    whiteTimeRemaining: 45,
    blackTimeRemaining: 1.2,
    enforceFlag: true,
  });
  assert.equal(moveFlag.flaggedColor, 'b');
  assert.equal(moveFlag.blackTimeRemaining, 0);
  assert.equal(moveFlag.anchorMs, null);
});

test('monotonicNowMs returns finite monotonic number', () => {
  const a = monotonicNowMs();
  const b = monotonicNowMs();
  assert.equal(typeof a, 'number');
  assert.ok(Number.isFinite(a) && Number.isFinite(b));
  assert.ok(b >= a);
});

test('classifyTerminationKey classifies insufficient, stalemate, checkmate, and other outcomes accurately', () => {
  assert.equal(classifyTerminationKey('Insufficient material'), 'insufficient');
  assert.equal(classifyTerminationKey('Draw by insufficient mating material'), 'insufficient');
  assert.equal(classifyTerminationKey('Stalemate'), 'stalemate');
  assert.equal(classifyTerminationKey('Draw by stalemate.'), 'stalemate');
  assert.equal(classifyTerminationKey('normal'), 'checkmate');
  assert.equal(classifyTerminationKey('checkmate'), 'checkmate');
  assert.equal(classifyTerminationKey('White wins by checkmate.'), 'checkmate');
  assert.equal(classifyTerminationKey('Draw - automated adjudication'), 'adjDraw');
  assert.equal(classifyTerminationKey('Black wins on time.'), 'timeout');
  assert.equal(classifyTerminationKey('Draw by threefold repetition.'), 'threefold');
  assert.equal(classifyTerminationKey('Draw by 50-move rule.'), 'fiftyMove');
  assert.equal(classifyTerminationKey('White resigns'), 'resign');
});

test('PROD public/8zChess: 3+2 monotonic wall-clock, throttled background tab, pause/resume, ply-0 symmetry, flag-before-inc, and classifyTerminationKey', () => {
  const prodTc = PROD_TIME_CONTROLS.blitz3_2;
  assert.equal(prodTc.initialSec, 180);
  assert.equal(prodTc.incSec, 2);
  assert.ok(Number.isFinite(prodMonotonicNowMs()));

  // customStart ply-0 tournament symmetry
  assert.equal(
    prodShouldRunClock({
      tc: prodTc,
      isGameOver: false,
      moveCount: 0,
      isEngineVsEngine: true,
      isTournamentRunning: true,
      isSelfPlayPaused: false,
      engineTurnPaused: false,
      isHumanTurn: false,
    }),
    true
  );
  assert.equal(
    prodShouldRunClock({
      tc: prodTc,
      isGameOver: false,
      moveCount: 0,
      isEngineVsEngine: false,
      isTournamentRunning: false,
      isSelfPlayPaused: false,
      engineTurnPaused: false,
      isHumanTurn: true,
    }),
    false
  );

  // Foreground + 15s throttled background tab + UCI wtime/btime + pause/resume
  let nowMs = 30_000;
  const tracker = prodCreateWallClockTracker({ nowFn: () => nowMs });
  let w = 180;
  let b = 180;

  tracker.sync({ activeColor: 'w', running: true, whiteTimeRemaining: w, blackTimeRemaining: b, enforceFlag: true });
  nowMs += 15_000;
  const bg = tracker.sync({ activeColor: 'w', running: true, whiteTimeRemaining: w, blackTimeRemaining: b, enforceFlag: true });
  w = bg.whiteTimeRemaining;
  assert.ok(Math.abs(w - 165.0) < 1e-9);

  const uci = prodBuildUciClockParams({ whiteTimeRemainingSec: w, blackTimeRemainingSec: b, timeControl: prodTc, fullMove: 12, overheadMs: 300 });
  assert.equal(uci.wtime, 164_700);
  assert.equal(uci.btime, 179_700);
  assert.equal(uci.winc, 2_000);
  assert.equal(uci.binc, 2_000);

  // Freeze during 45s pause -> 0.000s loss
  tracker.freeze();
  nowMs += 45_000;
  const paused = tracker.sync({ activeColor: 'w', running: false, whiteTimeRemaining: w, blackTimeRemaining: b, enforceFlag: true });
  assert.ok(Math.abs(paused.whiteTimeRemaining - 165.0) < 1e-9);
  assert.equal(paused.anchorMs, null);

  // Flag before +2s increment on expired move
  tracker.sync({ activeColor: 'b', running: true, whiteTimeRemaining: 50, blackTimeRemaining: 1.0, enforceFlag: true });
  nowMs += 1_400;
  const expired = tracker.commitMoveAndIncrement({
    mover: 'b',
    tc: prodTc,
    moverCompletedMoves: 20,
    runningBeforeMove: true,
    runningAfterMove: true,
    whiteTimeRemaining: 50,
    blackTimeRemaining: 1.0,
    enforceFlag: true,
  });
  assert.equal(expired.flaggedColor, 'b');
  assert.equal(expired.blackTimeRemaining, 0);

  // PROD classifyTerminationKey fix
  assert.equal(prodClassifyTerminationKey('Insufficient material'), 'insufficient');
  assert.equal(prodClassifyTerminationKey('Stalemate'), 'stalemate');
  assert.equal(prodClassifyTerminationKey('normal'), 'checkmate');
  assert.equal(prodClassifyTerminationKey('White wins by checkmate.'), 'checkmate');
  assert.equal(prodClassifyTerminationKey('Black wins on time.'), 'timeout');
});
