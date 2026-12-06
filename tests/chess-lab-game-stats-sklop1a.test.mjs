import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const Score = require(path.join(repoRoot, 'public/chess-lab/js/8zc-game-stats-score.js'));
const Evidence = require(path.join(repoRoot, 'public/chess-lab/js/8zc-game-stats-evidence.js'));

test('Train CDB client works openly without operator key and refreshes local evidence', async () => {
  assert.equal(Evidence.ENABLE_TRAIN_CDB_PROXY, true);
  assert.equal(Evidence.isTrainCdbEnabled(), true);
  const urls = [];
  const memStore = Evidence.createEvidenceStore(Evidence.createMemoryBackend());
  const res = await Evidence.trainCdbPosition({
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    uci: 'e2e4',
    gameKey: 'test-open-train',
    ply: 0,
    refreshAfterMs: 10,
    store: memStore,
    sleepFn: async () => {},
    fetchFn: async url => {
      urls.push(url);
      if (url.includes('action=queryall')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ status: 'ok', moves: [{ uci: 'e2e4', score: 20 }, { uci: 'd2d4', score: 18 }] })
        };
      }
      return { ok: true, status: 200, text: async () => 'ok' };
    }
  });
  assert.equal(res.ok, true);
  assert.equal(res.status, 200);
  assert.equal(res.candidateCount, 2);
  assert.equal(urls.length, 3);
  assert.match(urls[0], /action=store.*move=e2e4/);
  assert.match(urls[1], /action=queue/);
  assert.match(urls[2], /action=queryall/);
  const snap = await memStore.getGameSnapshot({ gameKey: 'test-open-train', totalPlies: 1 });
  assert.equal(snap.positions[0].parsedCandidates.length, 2);
});

test('cdb-stats-score/3: decodes -87, -89, -1050 as cp; ??, 29973, egtb, special, bound correctly', () => {
  assert.equal(Score.DECODER_VERSION, 'cdb-stats-score/3');
  assert.deepEqual(Score.decodeCdbScoreForStats(-87), { scoreKind: 'cp', cp: -87, raw: -87, decoderVersion: 'cdb-stats-score/3' });
  assert.deepEqual(Score.decodeCdbScoreForStats(-89), { scoreKind: 'cp', cp: -89, raw: -89, decoderVersion: 'cdb-stats-score/3' });
  assert.deepEqual(Score.decodeCdbScoreForStats(-1050, { rank: 0 }), { scoreKind: 'cp', cp: -1050, raw: -1050, decoderVersion: 'cdb-stats-score/3' });

  assert.equal(Score.decodeCdbScoreForStats('??').scoreKind, 'unknown');
  assert.equal(Score.decodeCdbScoreForStats(null).scoreKind, 'unknown');
  assert.equal(Score.decodeCdbScoreForStats('unknown').scoreKind, 'unknown');

  const mate = Score.decodeCdbScoreForStats(29973);
  assert.equal(mate.scoreKind, 'mate');
  assert.equal(mate.pliesToMate, 27);
  assert.equal(mate.movesToMate, 14);

  assert.equal(Score.decodeCdbScoreForStats(18000).scoreKind, 'egtb');
  assert.equal(Score.decodeCdbScoreForStats(12000).scoreKind, 'special');
  assert.equal(Score.decodeCdbScoreForStats(32767).scoreKind, 'special');
  assert.equal(Score.decodeCdbScoreForStats(100, { bound: 'lower' }).scoreKind, 'bound');
});

test('Zero-comparison game displays — (0/N) and -1050 rank=0 enters CP accuracy with Win% saturation & legacy_cp_v2 support', () => {
  const snap = {
    source: 'cdb_live',
    sourceDatasetId: 'live',
    learnMode: 'learn0',
    positions: [
      { ply: 0, status: 'NOT_CAPTURED', playedUci: 'e2e4', parsedCandidates: [] },
      {
        ply: 1, status: 'CAPTURED_SCORED', playedUci: 'e7e5',
        parsedCandidates: [
          { uci: 'c7c5', score: -1000, rank: 2 },
          { uci: 'e7e5', score: -1050, rank: 0 }
        ]
      }
    ]
  };
  const stats = Score.computeGameStatistics(snap);
  assert.equal(stats.notCapturedCount, 1);
  assert.equal(stats.comparableCount, 1);
  assert.equal(stats.perPly[1].lossCp, 50);
  assert.equal(stats.perPly[1].rawRelativeRank, 2);
  assert.equal(stats.perPly[1].relativeRank, 1);
  assert.equal(stats.perPly[1].points, 100);

  const legacyStats = Score.computeGameStatistics(snap, { scoringMode: 'legacy_cp_v2' });
  assert.equal(legacyStats.perPly[1].points, 50);

  const emptyStats = Score.computeGameStatistics({
    positions: [{ ply: 0, status: 'NOT_CAPTURED', parsedCandidates: [] }]
  });
  assert.equal(emptyStats.overallAccuracy, null);
  assert.equal(emptyStats.formattedOverall, '— (0/1)');
});

test('cdb-stats-score/3: tie-band, effective CDB rank modulation, and #2 blunder quality gate', () => {
  const tieSt = Score.computePositionStats({
    ply: 20,
    status: 'CAPTURED_SCORED',
    playedUci: 'd2d4',
    parsedCandidates: [
      { uci: 'e2e4', score: 22 },
      { uci: 'c2c4', score: 21 },
      { uci: 'g1f3', score: 21 },
      { uci: 'd2d4', score: 20 }
    ]
  });
  assert.equal(tieSt.rawRelativeRank, 4);
  assert.equal(tieSt.relativeRank, 1);
  assert.equal(tieSt.inTieBand, true);
  assert.equal(tieSt.points, 100);
  assert.match(Score.formatComparableEntry('11. d4', tieSt), /#1 \(CDB #4\).*100\/100/);

  const rank2St = Score.computePositionStats({
    ply: 24,
    status: 'CAPTURED_SCORED',
    playedUci: 'b1c3',
    parsedCandidates: [
      { uci: 'e2e4', score: 120 },
      { uci: 'b1c3', score: 10 },
      { uci: 'a2a3', score: -40 }
    ]
  });
  const rank6St = Score.computePositionStats({
    ply: 24,
    status: 'CAPTURED_SCORED',
    playedUci: 'b1c3',
    parsedCandidates: [
      { uci: 'e2e4', score: 120 },
      { uci: 'd2d4', score: 115 },
      { uci: 'c2c4', score: 110 },
      { uci: 'g1f3', score: 105 },
      { uci: 'f2f4', score: 100 },
      { uci: 'b1c3', score: 10 }
    ]
  });
  assert.equal(rank2St.relativeRank, 2);
  assert.equal(rank6St.relativeRank, 6);
  assert.equal(rank2St.dWin.toFixed(4), rank6St.dWin.toFixed(4));
  assert.ok(rank2St.points > rank6St.points + 12, 'Rank #2 gets gentler weight than rank #6 at equal ΔWin%');

  const blunderRank2 = Score.computePositionStats({
    ply: 67,
    status: 'CAPTURED_SCORED',
    playedUci: 'b7b5',
    parsedCandidates: [
      { uci: 'a7a5', score: 365 },
      { uci: 'b7b5', score: 19 },
      { uci: 'g8h8', score: -50 }
    ]
  });
  assert.equal(blunderRank2.relativeRank, 2);
  assert.ok(blunderRank2.points < 10, `Expected #2 blunder < 10 pts, got ${blunderRank2.points}`);
});

test('B2 & §5: game5-cdb-all.json normalizes externalPly 4/20/49 -> canonicalPly 3/19/48 and reproduces v3 & legacy §5', async () => {
  const game5Path = path.resolve(repoRoot, '../chess-game5-cdb-20261129/game5-cdb-all.json');
  if (!fs.existsSync(game5Path)) return;
  const game5 = JSON.parse(fs.readFileSync(game5Path, 'utf8'));

  const store = Evidence.createEvidenceStore(Evidence.createMemoryBackend());
  const learn0Records = store.normalizeImportedGame5(game5, 'game5-key', 'game5-cdb-all-20635bb3980d1c59', 'learn0');
  assert.equal(learn0Records.length, 93);
  assert.equal(learn0Records[3].ply, 3);
  assert.equal(learn0Records[19].ply, 19);
  assert.equal(learn0Records[48].ply, 48);

  for (const r of learn0Records) await store.putRecord(r);
  const snap0 = await store.getGameSnapshot({ gameKey: 'game5-key', totalPlies: 93 });
  const stats0 = Score.computeGameStatistics(snap0);
  assert.equal(stats0.comparableCount, 30);
  assert.equal(stats0.noComparisonCount, 41);
  assert.equal(stats0.unratedCount, 22);
  assert.equal(stats0.overallAccuracy.toFixed(2), '100.00');
  assert.equal(stats0.formattedOverall, '100.00% · 30 primerljivih potez od 93');

  const stats0Legacy = Score.computeGameStatistics(snap0, { scoringMode: 'legacy_cp_v2' });
  assert.equal(stats0Legacy.overallAccuracy.toFixed(2), '99.90');
});

test('B3 & §5: dreev-kasparov-review.json has 100 positions, 99 moves, and reproduces v3 & legacy §5 via normalizeReviewEvidence', async () => {
  const dk = JSON.parse(fs.readFileSync(path.join(repoRoot, 'public/chess-lab/config/dreev-kasparov-review.json'), 'utf8'));
  assert.equal(dk.positions.length, 100);
  assert.equal(dk.moves.length, 99);

  const store = Evidence.createEvidenceStore(Evidence.createMemoryBackend());
  const fallback = store.normalizeReviewEvidence({ moves: dk.moves, evidence: dk }, dk.mainline_sha256);
  const snap = await store.getGameSnapshot({ gameKey: dk.mainline_sha256, totalPlies: 99, fallbackSnapshot: fallback });
  const stats = Score.computeGameStatistics(snap);
  assert.equal(stats.comparableCount, 29);
  assert.equal(stats.noComparisonCount, 27);
  assert.equal(stats.mateEgtbSpecialCount, 2);
  assert.equal(stats.unratedCount, 41);
  assert.equal(stats.ratedCandidatesSum, 186);
  assert.equal(stats.legalMovesSum, 3731);
  assert.equal(stats.candidateCoveragePct.toFixed(2), '4.99');
  assert.equal(stats.lowCoverageWarning, true);
  assert.equal(stats.overallAccuracy.toFixed(2), '100.00');
  assert.equal(stats.formattedOverall, '100.00% · 29 primerljivih potez od 99');

  const legacyStats = Score.computeGameStatistics(snap, { scoringMode: 'legacy_cp_v2' });
  assert.equal(legacyStats.overallAccuracy.toFixed(2), '99.76');

  const openW = Score.getMovesForRankBucket(stats, 'w', 'opening').length;
  const openB = Score.getMovesForRankBucket(stats, 'b', 'opening').length;
  assert.ok(openW + openB > 0, 'Otvoritve row captures opening moves');
  assert.equal(openW + Score.getMovesForRankBucket(stats, 'w', 1).length + Score.getMovesForRankBucket(stats, 'w', 2).length, 11);
  assert.equal(openB + Score.getMovesForRankBucket(stats, 'b', 1).length + Score.getMovesForRankBucket(stats, 'b', 2).length, 18);
  assert.equal(stats.openingEndPly, 15);
  assert.equal(stats.lastComparablePly, 69);
  assert.ok(stats.lastCapturedPly >= 69);
  const sources = await store.listAvailableSources({ gameKey: dk.mainline_sha256, fallbackSnapshot: fallback });
  assert.equal(sources.length, 1);
  assert.equal(sources[0].source, 'frozen_archive');
});

test('Full trained Dreev-Kasparov CDB dataset has 0 unrated, 92/99 comparable moves, and calibrated cdb-stats-score/3 accuracy', async () => {
  const dkTrained = JSON.parse(fs.readFileSync(path.join(repoRoot, 'public/chess-lab/config/dreev-kasparov-cdb-trained-20261204.json'), 'utf8'));
  const store = Evidence.createEvidenceStore(Evidence.createMemoryBackend());
  const fb = store.normalizeReviewEvidence({ moves: dkTrained.moves, evidence: dkTrained }, dkTrained.mainline_sha256);
  const stats = Score.computeGameStatistics(fb);
  assert.equal(stats.unratedCount, 0);
  assert.equal(stats.comparableCount, 92);
  assert.equal(stats.comparableNoOpeningCount, 76);
  assert.equal(stats.lastComparablePly, 98);
  assert.equal(stats.overallAccuracyNoOpening.toFixed(2), '83.97');
  assert.equal(stats.whiteAccuracyNoOpening.toFixed(2), '80.85');
  assert.equal(stats.blackAccuracyNoOpening.toFixed(2), '87.10');
  assert.deepEqual(stats.white.ranks, [21, 2, 4, 3, 1]);
  assert.equal(stats.white.outOfTop5, 7);
  assert.deepEqual(stats.black.ranks, [25, 6, 3, 0, 0]);
  assert.equal(stats.black.outOfTop5, 4);

  const legacy = Score.computeGameStatistics(fb, { scoringMode: 'legacy_cp_v2' });
  assert.equal(legacy.overallAccuracyNoOpening.toFixed(2), '67.59');
  assert.equal(legacy.whiteAccuracyNoOpening.toFixed(2), '62.21');
  assert.equal(legacy.blackAccuracyNoOpening.toFixed(2), '72.97');
});

test('B4 & non-overwritability: cdb_live never overwrites frozen_archive; LRU preserves frozen records', async () => {
  const store = Evidence.createEvidenceStore(Evidence.createMemoryBackend());
  await store.putRecord({
    gameKey: 'frozen-game',
    ply: 0,
    preMoveFen: 'fen0',
    playedUci: 'e2e4',
    action: 'queryall',
    learnMode: 'learn0',
    source: 'frozen_archive',
    sourceDatasetId: 'frozen-id',
    status: 'CAPTURED_SCORED',
    parsedCandidates: [{ uci: 'e2e4', score: 25 }],
    capturedAt: '2026-11-29T00:00:00Z'
  });

  const wroteCollision = await store.putRecord({
    gameKey: 'frozen-game',
    ply: 0,
    preMoveFen: 'fen0',
    playedUci: 'e2e4',
    action: 'queryall',
    learnMode: 'learn0',
    source: 'cdb_live',
    sourceDatasetId: 'frozen-id',
    status: 'CAPTURED_ERROR',
    parsedCandidates: [],
    capturedAt: '2026-12-02T00:00:00Z'
  });
  assert.equal(wroteCollision, false);

  for (let g = 0; g < 55; g++) {
    await store.putRecord({
      gameKey: `live-game-${g}`,
      ply: 0,
      preMoveFen: `fen-${g}`,
      playedUci: 'e2e4',
      action: 'queryall',
      learnMode: 'learn0',
      source: 'cdb_live',
      sourceDatasetId: 'live',
      status: 'CAPTURED_SCORED',
      parsedCandidates: [{ uci: 'e2e4', score: 10 }],
      capturedAt: new Date(1700000000000 + g * 1000).toISOString()
    });
  }
  const all = await store.getAllRecords();
  assert.ok(all.some(r => r.gameKey === 'frozen-game' && r.source === 'frozen_archive'));
  assert.equal(all.filter(r => r.source === 'cdb_live').length, 50);
});

test('R4-4: Passive Fetch CDB deduplicates preMoveFen/postMoveFen, negates queryscore, enforces 250 cap & 0 retries', async () => {
  const store = Evidence.createEvidenceStore(Evidence.createMemoryBackend());
  const calls = [];
  let inFlight = 0;
  let maxInFlight = 0;

  const mockFetch = async url => {
    inFlight++;
    maxInFlight = Math.max(maxInFlight, inFlight);
    calls.push(url);
    try {
      assert.ok(!url.includes('learn=1'));
      assert.ok(!url.includes('action=store'));
      assert.ok(!url.includes('action=queue'));
      if (url.includes('action=queryall')) {
        return { ok: true, status: 200, async text() { return JSON.stringify({ moves: [{ uci: 'c2c4', score: 20 }] }); } };
      }
      return { ok: true, status: 200, async text() { return JSON.stringify({ score: -35 }); } };
    } finally {
      inFlight--;
    }
  };

  const plies = [
    { ply: 0, preMoveFen: 'fenA', playedUci: 'e2e4', postMoveFen: 'postA' },
    { ply: 1, preMoveFen: 'fenA', playedUci: 'e2e4', postMoveFen: 'postA' }
  ];

  const res = await store.fetchPassiveCdbLearn0({
    gameKey: 'g1',
    mainlinePlies: plies,
    enableChildQueryscoreFallback: true,
    fetchFn: mockFetch,
    sha256Fn: async s => `sha-${s.length}`,
    sleepFn: async () => {}
  });

  assert.equal(maxInFlight, 1);
  assert.equal(res.httpCallsMade, 2);
  assert.equal(calls.filter(u => u.includes('queryall')).length, 1);
  assert.equal(calls.filter(u => u.includes('queryscore')).length, 1);

  const snap = await store.getGameSnapshot({ gameKey: 'g1', totalPlies: 2 });
  // wait: default store vs local store: fetchPassiveCdbLearn0 wrote to `store`
  const snapLocal = await store.getGameSnapshot({ gameKey: 'g1', totalPlies: 2 });
  assert.equal(snapLocal.positions[0].childQueryscoreFallback.moverPovScore, 35);

  // 250 cap + 0 retries on 500
  const storeCap = Evidence.createEvidenceStore(Evidence.createMemoryBackend());
  let capCalls = 0;
  const manyPlies = Array.from({ length: 260 }, (_, i) => ({ ply: i, preMoveFen: `f-${i}`, playedUci: 'e2e4' }));
  const capRes = await storeCap.fetchPassiveCdbLearn0({
    gameKey: 'g-cap',
    mainlinePlies: manyPlies,
    fetchFn: async () => { capCalls++; return { ok: false, status: 500, async text() { return 'err'; } }; },
    sha256Fn: async () => 'h',
    sleepFn: async () => {}
  });
  assert.equal(capCalls, 250);
  assert.equal(capRes.httpCallsMade, 250);
  assert.equal(capRes.capped, true);
});

test('UI & HTML invariants: top-level gameAccuracyDialog and non-nested Moves buttons', () => {
  const html = fs.readFileSync(path.join(repoRoot, 'public/chess-lab/index.html'), 'utf8');
  assert.match(html, /<dialog id="gameAccuracyDialog"/);
  assert.match(html, /27\.Qe3/);
  assert.match(html, /31\.\.\.Qd2/);
  assert.match(html, /8zc-game-stats-score\.js/);
  assert.match(html, /8zc-game-stats-evidence\.js/);
  assert.match(html, /8zc-game-stats-ui\.js/);

  const utils = fs.readFileSync(path.join(repoRoot, 'public/chess-lab/js/8zc-utils.js'), 'utf8');
  assert.match(utils, /move-jump-btn/);
  assert.match(utils, /move-review-info-btn/);
  assert.match(utils, /td\.append\(jumpBtn, infoBtn\)/);
});
