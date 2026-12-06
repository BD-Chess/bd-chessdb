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

test('FIDE World Championship 2026 collection is wired into chess-lab Game library and PWA manifest', () => {
  const utilsSrc = fs.readFileSync(path.join(LAB, 'js/8zc-utils.js'), 'utf8');
  assert.match(utilsSrc, /\{\s*name:\s*'FIDE World Championship 2026',\s*file:\s*'FIDE_WCC_2026\.pgn'\s*\}/);

  const langSrc = fs.readFileSync(path.join(LAB, 'js/8zc-language.js'), 'utf8');
  assert.match(langSrc, /"FIDE World Championship 2026":\s*"Svetovno prvenstvo FIDE 2026"/);

  const release = JSON.parse(fs.readFileSync(path.join(LAB, 'release.json'), 'utf8'));
  assert.ok(release.assets_sha256['Games/FIDE_WCC_2026.pgn'], 'Games/FIDE_WCC_2026.pgn must be in LAB release.json');
});

test('All FIDE WCC 2026 PGN games split cleanly and validate through ChessStudy and ReviewCore', () => {
  const pgnPath = path.join(LAB, 'Games/FIDE_WCC_2026.pgn');
  const raw = fs.readFileSync(pgnPath, 'utf8').trim();
  const games = raw.split(/\n\s*\n(?=\[Event)/);
  assert.ok(games.length >= 10, `Expected at least 10 WCC 2026 games, found ${games.length}`);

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
