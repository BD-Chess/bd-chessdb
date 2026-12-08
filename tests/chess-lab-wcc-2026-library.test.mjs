import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const LAB = path.join(ROOT, 'public/chess-lab');

const { Chess } = require(path.join(LAB, 'js/chess.min.js'));
const Study = require(path.join(LAB, 'js/8zc-study-core.js'));
const ReviewCore = require(path.join(LAB, 'js/8zc-review-core.js'));
const Score = require(path.join(LAB, 'js/8zc-game-stats-score.js'));
const Evidence = require(path.join(LAB, 'js/8zc-game-stats-evidence.js'));

test('FIDE World Championship 2026 collection is wired into chess-lab Game library and PWA manifest', () => {
  const utilsSrc = fs.readFileSync(path.join(LAB, 'js/8zc-utils.js'), 'utf8');
  assert.match(utilsSrc, /\{\s*name:\s*'FIDE World Championship 2026',\s*file:\s*'FIDE_WCC_2026\.pgn'\s*\}/);

  const langSrc = fs.readFileSync(path.join(LAB, 'js/8zc-language.js'), 'utf8');
  assert.match(langSrc, /"FIDE World Championship 2026":\s*"Svetovno prvenstvo FIDE 2026"/);

  const release = JSON.parse(fs.readFileSync(path.join(LAB, 'release.json'), 'utf8'));
  assert.ok(release.assets_sha256['Games/FIDE_WCC_2026.pgn'], 'Games/FIDE_WCC_2026.pgn must be in LAB release.json');
  for (let n = 1; n <= 12; n++) {
    const dt = (n === 5 || n === 6) ? '20261206' : (n === 11 ? '20261207' : '20261208');
    const key = `config/wcc2026-game${n}-cdb-trained-${dt}.json`;
    assert.ok(release.assets_sha256[key], `Trained WCC 2026 Game ${n} snapshot (${key}) must be in LAB release.json`);
  }
});

test('All 12 trained WCC 2026 games have 0 unrated moves and calibrated cdb-stats-score/3 accuracy', () => {
  for (let n = 1; n <= 12; n++) {
    const dt = (n === 5 || n === 6) ? '20261206' : (n === 11 ? '20261207' : '20261208');
    const g = JSON.parse(fs.readFileSync(path.join(LAB, `config/wcc2026-game${n}-cdb-trained-${dt}.json`), 'utf8'));
    const s = Score.computeGameStatistics(Evidence.normalizeReviewEvidence({ moves: g.moves, evidence: g }, g.mainline_sha256));
    assert.equal(s.unratedCount, 0, `Game ${n} must have 0 unrated moves`);
    assert.ok(s.comparableNoOpeningCount > 0, `Game ${n} must have comparable moves`);
    assert.ok(s.whiteAccuracyNoOpening > 80 && s.blackAccuracyNoOpening > 80, `Game ${n} accuracy sanity check`);
  }

  const g5 = JSON.parse(fs.readFileSync(path.join(LAB, 'config/wcc2026-game5-cdb-trained-20261206.json'), 'utf8'));
  const s5 = Score.computeGameStatistics(Evidence.normalizeReviewEvidence({ moves: g5.moves, evidence: g5 }, g5.mainline_sha256));
  assert.equal(s5.totalPlies, 93);
  assert.equal(s5.unratedCount, 0);
  assert.equal(s5.comparableCount, 87);
  assert.ok(s5.whiteAccuracyNoOpening > 98 && s5.blackAccuracyNoOpening > 94);

  const g6 = JSON.parse(fs.readFileSync(path.join(LAB, 'config/wcc2026-game6-cdb-trained-20261206.json'), 'utf8'));
  const s6 = Score.computeGameStatistics(Evidence.normalizeReviewEvidence({ moves: g6.moves, evidence: g6 }, g6.mainline_sha256));
  assert.equal(s6.totalPlies, 50);
  assert.equal(s6.unratedCount, 0);
  assert.equal(s6.comparableCount, 50);
  assert.ok(s6.blackAccuracyNoOpening > s6.whiteAccuracyNoOpening);

  const g11 = JSON.parse(fs.readFileSync(path.join(LAB, 'config/wcc2026-game11-cdb-trained-20261207.json'), 'utf8'));
  const s11 = Score.computeGameStatistics(Evidence.normalizeReviewEvidence({ moves: g11.moves, evidence: g11 }, g11.mainline_sha256));
  assert.equal(s11.totalPlies, 136);
  assert.equal(s11.unratedCount, 0);
  assert.equal(s11.comparableCount, 101);
  assert.ok(s11.blackAccuracyNoOpening > s11.whiteAccuracyNoOpening);
});

test('All FIDE WCC 2026 PGN games split cleanly and validate through ChessStudy and ReviewCore', () => {
  const pgnPath = path.join(LAB, 'Games/FIDE_WCC_2026.pgn');
  const raw = fs.readFileSync(pgnPath, 'utf8').trim();
  const games = raw.split(/\n\s*\n(?=\[Event)/);
  assert.ok(games.length >= 11, `Expected at least 11 WCC 2026 games, found ${games.length}`);

  const expectedFirst10 = [
    { round: '1', date: '2026.11.24', white: 'Javokhir Sindarov', black: 'Dommaraju Gukesh', result: '1/2-1/2', plies: 76 },
    { round: '2', date: '2026.11.25', white: 'Dommaraju Gukesh', black: 'Javokhir Sindarov', result: '1/2-1/2', plies: 40 },
    { round: '3', date: '2026.11.26', white: 'Javokhir Sindarov', black: 'Dommaraju Gukesh', result: '1/2-1/2', plies: 120 },
    { round: '4', date: '2026.11.28', white: 'Dommaraju Gukesh', black: 'Javokhir Sindarov', result: '1/2-1/2', plies: 67 },
    { round: '5', date: '2026.11.29', white: 'Javokhir Sindarov', black: 'Dommaraju Gukesh', result: '1-0', plies: 93 },
    { round: '6', date: '2026.11.30', white: 'Dommaraju Gukesh', black: 'Javokhir Sindarov', result: '0-1', plies: 50 },
    { round: '7', date: '2026.12.02', white: 'Javokhir Sindarov', black: 'Dommaraju Gukesh', result: '1/2-1/2', plies: 96 },
    { round: '8', date: '2026.12.03', white: 'Dommaraju Gukesh', black: 'Javokhir Sindarov', result: '1/2-1/2', plies: 81 },
    { round: '9', date: '2026.12.04', white: 'Javokhir Sindarov', black: 'Dommaraju Gukesh', result: '1/2-1/2', plies: 81 },
    { round: '10', date: '2026.12.06', white: 'Dommaraju Gukesh', black: 'Javokhir Sindarov', result: '1/2-1/2', plies: 85 },
  ];

  games.forEach((gt, idx) => {
    const parsed = Study.parsePGN(Chess, gt);
    let node = parsed.nodes.root;
    let plies = 0;
    while (node.children.length) {
      node = parsed.nodes[node.children[0]];
      plies += 1;
    }
    assert.ok(plies > 0, `Game ${idx + 1} must contain moves`);
    const clean = Study.pathPGN(Chess, parsed, node.id);
    const probe = new Chess(parsed.rootFen);
    assert.equal(probe.load_pgn(clean), true, `Game ${idx + 1} must load strictly into Chess`);
    assert.equal(probe.history().length, plies);

    const review = ReviewCore.build({ Chess, ChessStudy: Study, pgn: gt });
    assert.equal(review.totalPly, plies);
    assert.equal(review.sourceStatus, 'PGN main line verified');

    if (idx < expectedFirst10.length) {
      const exp = expectedFirst10[idx];
      assert.equal(review.headers.Round, exp.round);
      assert.equal(review.headers.Date, exp.date);
      assert.equal(review.headers.White, exp.white);
      assert.equal(review.headers.Black, exp.black);
      assert.equal(review.headers.Result, exp.result);
      assert.equal(review.totalPly, exp.plies);
    }
  });
});
