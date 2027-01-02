import test from 'node:test';
import assert from 'node:assert/strict';

import { whiteEvalRatio } from '../public/8zChess-lab/chess-logic.js';
import { buildEvalGraphModel, buildMonotoneCubicPath } from '../public/8zChess-lab/lab-features.js';
import { buildAutosaveSnapshot } from '../public/8zChess-lab/autosave.js';
import {
  MISTAKE_VAULT_KEY as PROD_MISTAKE_VAULT_KEY,
  buildEvalGraphModel as prodBuildEvalGraphModel,
  buildMonotoneCubicPath as prodBuildMonotoneCubicPath,
} from '../public/8zChess/lab-features.js';
import {
  AUTOSAVE_KEY as PROD_AUTOSAVE_KEY,
  AUTOSAVE_SCHEMA as PROD_AUTOSAVE_SCHEMA,
  buildAutosaveSnapshot as prodBuildAutosaveSnapshot,
} from '../public/8zChess/autosave.js';

function extractPathNumbers(d) {
  return (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
}

test('buildEvalGraphModel: reference heights +5 / 0 / -5 are exact and symmetric at H=104, padY=6', () => {
  const model = buildEvalGraphModel({
    totalPlies: 4,
    viewingPly: 2,
    labEvalHistory: { 0: 0, 1: 40, 2: 15, 3: 80, 4: 50 },
    evalRatioFn: whiteEvalRatio,
    width: 1000,
    height: 104,
    padY: 6,
  });

  assert.equal(model.refs.zero.y, 52);
  assert.equal(model.refs.zero.yPct, 50);

  const expectedPlus5 = (1 - whiteEvalRatio(500)) * (104 - 12) + 6;
  const expectedMinus5 = (1 - whiteEvalRatio(-500)) * (104 - 12) + 6;

  assert.ok(Math.abs(model.refs.plus5.y - expectedPlus5) < 1e-9);
  assert.ok(Math.abs(model.refs.minus5.y - expectedMinus5) < 1e-9);
  assert.ok(model.refs.plus5.y < 52 && model.refs.minus5.y > 52);
  assert.ok(Math.abs(model.refs.plus5.y + model.refs.minus5.y - 104) < 1e-9);
});

test('buildEvalGraphModel: single-engine/human game builds one smooth green curve with zero overshoot', () => {
  const model = buildEvalGraphModel({
    totalPlies: 4,
    viewingPly: 3,
    labEvalHistory: { 0: 0, 1: 0, 2: 600, 3: 600, 4: 600 },
    labEvalHistoryBySource: { '8zvc': { 2: 600, 4: 600 }, 'sf19': {} },
    evalRatioFn: whiteEvalRatio,
  });

  assert.equal(model.isDualEngine, false);
  assert.equal(model.series.length, 1);
  assert.equal(model.series[0].id, 'combined');
  assert.equal(model.series[0].color, '#34d399');
  assert.ok(model.series[0].linePath.includes(' C '));
  assert.ok(model.series[0].areaPath.endsWith('Z'));
  assert.equal(model.cursor.ply, 3);
  assert.equal(model.cursor.xPct, 75);

  const coords = extractPathNumbers(model.series[0].linePath);
  const ys = coords.filter((_, idx) => idx % 2 === 1);
  const minNodeY = Math.min(...model.series[0].points.map((p) => p.y));
  const maxNodeY = Math.max(...model.series[0].points.map((p) => p.y));
  for (const y of ys) {
    assert.ok(y >= minNodeY - 1e-2 && y <= maxNodeY + 1e-2);
  }
});

test('buildEvalGraphModel: dual-engine (8zVC vs SF19) eliminates mixed sawtooth into two separate smooth curves', () => {
  const model = buildEvalGraphModel({
    totalPlies: 6,
    viewingPly: 4,
    labEvalHistory: { 0: 0, 1: 180, 2: -70, 3: 190, 4: -60, 5: 210, 6: -50 },
    labEvalHistoryBySource: {
      '8zvc': { 1: 180, 3: 190, 5: 210 },
      'sf19': { 2: -70, 4: -60, 6: -50 },
    },
    evalRatioFn: whiteEvalRatio,
  });

  assert.equal(model.isDualEngine, true);
  assert.equal(model.series.length, 2);

  const [s8z, sSf] = model.series;
  assert.equal(s8z.id, '8zvc');
  assert.equal(s8z.color, '#34d399');
  assert.deepEqual(s8z.points.map((p) => p.ply), [1, 3, 5]);

  assert.equal(sSf.id, 'sf19');
  assert.equal(sSf.color, '#38bdf8');
  assert.deepEqual(sSf.points.map((p) => p.ply), [2, 4, 6]);

  const ys8z = extractPathNumbers(s8z.linePath).filter((_, i) => i % 2 === 1);
  const ysSf = extractPathNumbers(sSf.linePath).filter((_, i) => i % 2 === 1);
  assert.ok(ys8z.every((y) => y < 52));
  assert.ok(ysSf.every((y) => y > 52));

  assert.equal(model.cursor.ply, 4);
  assert.equal(model.cursor.source, 'sf19');
  assert.equal(model.cursor.cp, -60);
});

test('buildEvalGraphModel: single-point per engine edge case produces zero NaN', () => {
  const model = buildEvalGraphModel({
    totalPlies: 2,
    viewingPly: 1,
    labEvalHistory: { 0: 0, 1: 85, 2: 10 },
    labEvalHistoryBySource: {
      '8zvc': { 1: 85 },
      'sf19': { 2: 10 },
    },
    evalRatioFn: whiteEvalRatio,
  });

  assert.equal(model.isDualEngine, true);
  for (const s of model.series) {
    assert.equal(s.isSinglePoint, true);
    assert.equal(s.points.length, 1);
    assert.ok(s.linePath.startsWith('M ') && s.linePath.includes(' L '));
    assert.ok(!s.linePath.includes('NaN'));
    assert.equal(s.areaPath, '');
  }

  const serialized = JSON.stringify(model);
  assert.ok(!serialized.includes('NaN'));
  assert.ok(!serialized.includes('Infinity'));
});

test('buildMonotoneCubicPath & buildEvalGraphModel: resilient to NaN and duplicate X', () => {
  const path = buildMonotoneCubicPath([
    { x: 100, y: 52 },
    { x: 100, y: 40 },
    { x: NaN, y: 20 },
    { x: 500, y: 30 },
  ]);
  assert.ok(!path.includes('NaN'));

  const zeroPlyModel = buildEvalGraphModel({
    totalPlies: 0,
    viewingPly: 5,
    labEvalHistory: { 0: NaN },
    fallbackEvalAtPly: () => NaN,
    evalRatioFn: whiteEvalRatio,
  });
  assert.ok(!JSON.stringify(zeroPlyModel).includes('NaN'));
  assert.equal(zeroPlyModel.cursor.y, 52);
});

test('autosave snapshot preserves optional evalCpWhite and source while remaining backward-compatible', () => {
  const snap = buildAutosaveSnapshot({
    state: {
      startFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      customStart: false,
      viewingPly: 2,
      playMode: 'z8vcVsSf19',
      whiteTimeRemaining: 175,
      blackTimeRemaining: 176,
      moveHistory: [
        { uci: 'e2e4', san: 'e4', color: 'w', source: '8zvc', evalCpWhite: 42 },
        { uci: 'e7e5', san: 'e5', color: 'b', source: 'sf19', evalCpWhite: -15 },
        { uci: 'g1f3', san: 'Nf3', color: 'w' },
      ],
    },
    prefs: { strength: 'max', timeControl: 'blitz3_2' },
    pgn: '',
  });

  assert.equal(snap.moveHistory[0].source, '8zvc');
  assert.equal(snap.moveHistory[0].evalCpWhite, 42);
  assert.equal(snap.moveHistory[1].source, 'sf19');
  assert.equal(snap.moveHistory[1].evalCpWhite, -15);
  assert.equal('evalCpWhite' in snap.moveHistory[2], false);
});

test('PROD public/8zChess v1.9.8: 104px dual-engine Eval Graph model & autosave evalCpWhite parity with preserved PROD storage keys', () => {
  assert.equal(PROD_MISTAKE_VAULT_KEY, 'z8chess_mistakes_v1');
  assert.equal(PROD_AUTOSAVE_KEY, 'z8chess_autosave_v1');
  assert.equal(PROD_AUTOSAVE_SCHEMA, 'z8chess.autosave.v1');

  const model = prodBuildEvalGraphModel({
    totalPlies: 4,
    viewingPly: 3,
    labEvalHistory: { 0: 0, 1: 120, 2: -40, 3: 150, 4: -30 },
    labEvalHistoryBySource: {
      '8zvc': { 1: 120, 3: 150 },
      'sf19': { 2: -40, 4: -30 },
    },
    evalRatioFn: whiteEvalRatio,
  });
  assert.equal(model.height, 104);
  assert.equal(model.isDualEngine, true);
  assert.equal(model.series.length, 2);
  assert.ok(prodBuildMonotoneCubicPath(model.series[0].points).startsWith('M '));

  const prodSnap = prodBuildAutosaveSnapshot({
    state: {
      startFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      customStart: false,
      viewingPly: 2,
      playMode: 'z8vcVsSf19',
      whiteTimeRemaining: 175,
      blackTimeRemaining: 176,
      moveHistory: [
        { uci: 'e2e4', san: 'e4', color: 'w', source: '8zvc', evalCpWhite: 42 },
        { uci: 'e7e5', san: 'e5', color: 'b', source: 'sf19', evalCpWhite: -15 },
      ],
    },
    prefs: { strength: 'max', timeControl: 'blitz3_2' },
    pgn: '',
  });
  assert.equal(prodSnap.schema, 'z8chess.autosave.v1');
  assert.equal(prodSnap.moveHistory[0].evalCpWhite, 42);
  assert.equal(prodSnap.moveHistory[1].evalCpWhite, -15);
});
