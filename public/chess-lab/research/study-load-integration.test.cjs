const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { boot } = require('./source-context-integration.test.cjs');
const { Chess } = require('../js/chess.min.js');
const C = require('../js/8zc-study-core.js');
const S = require('../js/8zc-study-store.js');
const KEY = 'ChessBest:LAB:v2:studies';
const topPicks = fs.readFileSync(path.resolve(__dirname, '../Games/ChessBest_Top_Picks.pgn'), 'utf8');
const tcecPicks = fs.readFileSync(path.resolve(__dirname, '../Games/ChessBest_Top_Picks_TCEC.pgn'), 'utf8');

function seed(count) {
  const state = S.empty();
  for (let i = 0; i < count; i++) state.studies.push(C.create(Chess, { id: 'existing-' + i, title: 'Existing ' + i }));
  state.activeId = state.studies.at(-1)?.id || null;
  return JSON.stringify(state);
}
const studies = h => JSON.parse(h.w.localStorage.getItem(KEY));
const button = (h, text) => {
  const found = [...h.w.document.querySelectorAll('button')].find(node => node.textContent === text);
  assert.ok(found, text); return found;
};
async function pick(h) {
  const select = h.el('popularGamesPanel').querySelector('.library-native-selects select');
  await h.until(() => select.options.length > 1, 'Top Picks populated from the actual curated PGN');
  const value = select.options[1].value, study = h.w.ChessStudy.parsePGN(h.w.Chess, value);
  const ply = Number(study.headers.ChessBestAnchorPly);
  assert.ok(ply > 0);
  let node = study.nodes.root;
  for (let i = 0; i < ply; i++) node = study.nodes[node.children[0]];
  h.el('btnGames').click();
  select.value = value; select.dispatchEvent(new h.w.Event('change'));
  return { pgn: value, fen: node.fen, ply, title: study.headers.ChessBestTitle, headers: study.headers };
}
async function anchored(h, expected) {
  await h.until(() => h.w.ChessLabHost.getContext().fen === expected.fen, 'saved Top Pick opens at its curated anchor');
  const context = h.w.ChessLabHost.getContext();
  assert.equal(context.moves.length, expected.ply);
  assert.equal(context.headers.White, expected.headers.White);
  assert.equal(context.headers.Black, expected.headers.Black);
  assert.match(h.el('boardGameTitle').textContent, /Gukesh/);
  const marker = JSON.parse(h.w.localStorage.getItem('ChessBest:LAB:v2:top-pick'));
  assert.equal(marker.cursor, expected.ply);
  assert.equal(h.w.localStorage.getItem('ChessBest:LAB:v2:game'), expected.pgn, 'whole curated PGN is retained alongside cursor');
  assert.equal(h.el('popularGamesPanel').classList.contains('open'), false);
}

test('Top Pick is durably saved before its real loader opens the curated position', { timeout: 10000 }, async t => {
  const h = await boot(t, { libraryPGN: topPicks });
  const expected = await pick(h);
  await anchored(h, expected);
  const saved = studies(h).studies.filter(study => study.headers.ChessBestTitle === expected.title);
  assert.equal(saved.length, 1, 'one saved record backs the loaded Top Pick');
  assert.equal(saved[0].headers.White, expected.headers.White);
  assert.equal(h.errors.length, 0, h.errors.join('\n'));
});

test('Review retains the complete annotated Top Pick through history navigation and one deliberate jump', { timeout: 10000 }, async t => {
  const h = await boot(t, { libraryPGN: topPicks });
  const expected = await pick(h);
  await anchored(h, expected);
  const host = h.w.ChessLabHost;
  const review = host.getReviewGame();
  assert.equal(review.cursor, expected.ply);
  assert.ok(review.totalPly > review.cursor);
  assert.equal(review.sourcePGN, expected.pgn, 'source comment remains available at an intermediate cursor');
  assert.equal(review.sourceIsOriginal, true);
  assert.equal(review.moves[expected.ply].san, 'f6');
  const savedBeforeNavigation = studies(h).studies.length;
  host.navigateReview(expected.ply + 1);
  assert.equal(host.getReviewGame().cursor, expected.ply + 1);
  host.navigateReview(expected.ply);
  assert.equal(host.getContext().fen, expected.fen);
  assert.equal(studies(h).studies.length, savedBeforeNavigation, 'jumping among loaded moves does not create more studies');
  assert.equal(h.errors.length, 0, h.errors.join('\n'));
});

test('Review keeps TCEC adjudication only on its verified original line', { timeout: 10000 }, async t => {
  const h = await boot(t, { libraryPGN: tcecPicks });
  const expected = await pick(h);
  await h.until(() => h.w.ChessLabHost.getContext().fen === expected.fen, 'TCEC anchored at its source position');
  const host = h.w.ChessLabHost;
  const review = host.getReviewGame();
  assert.equal(review.cursor, 96);
  assert.equal(review.totalPly, 124);
  assert.equal(review.moves[96].san, 'Rba1');
  assert.equal(review.headers.Termination, 'adjudication');
  assert.equal(review.sourcePGN, expected.pgn);
  host.navigateReview(95);
  assert.equal(host.getReviewGame().cursor, 95);
  host.navigateReview(96);
  assert.equal(host.getContext().fen, expected.fen);
  assert.equal(h.errors.length, 0, h.errors.join('\n'));
});

test('Review labels an explored line without inheriting the original curated decision', { timeout: 10000 }, async t => {
  const h = await boot(t, { libraryPGN: topPicks });
  const expected = await pick(h);
  await h.until(() => h.w.ChessLabHost.getContext().fen === expected.fen, 'original curated anchor loaded');
  assert.equal(h.w.ChessLabHost.getReviewGame().sourceIsOriginal, true);
  h.drop('b8', 'h8'); // Explore 44...Rh8 instead of the recorded 44...f6.
  const explored = h.w.ChessLabHost.getReviewGame();
  assert.equal(explored.lineChanged, true);
  assert.equal(explored.sourceIsOriginal, false);
  assert.equal(explored.moves.at(-1).san, 'Rh8');
  assert.equal(explored.headers.ChessBestAnchorPly, undefined);
  assert.equal(explored.headers.ChessBestTeaser, undefined);
  assert.equal(explored.headers.Result, undefined);
  assert.doesNotMatch(explored.sourcePGN, /Critical moment:/);
  assert.equal(h.errors.length, 0, h.errors.join('\n'));
});

test('Top Pick at 20 Studies keeps the board until explicit removal and resumes the original anchored load once', { timeout: 10000 }, async t => {
  const h = await boot(t, { initialStudies: seed(20), libraryPGN: topPicks });
  const before = h.w.ChessLabHost.getContext().fen, expected = await pick(h);
  await h.until(() => h.w.document.querySelector('.chess-study-dialog h2')?.textContent === 'Studies full — 20 / 20', 'capacity manager opened');
  assert.equal(h.w.ChessLabHost.getContext().fen, before);
  assert.equal(studies(h).studies.length, 20);
  const check = h.w.document.querySelector('.chess-capacity-row input');
  check.checked = true; check.dispatchEvent(new h.w.Event('change'));
  button(h, 'Remove selected Studies').click(); button(h, 'Confirm removal').click();
  await h.until(() => studies(h).studies.length === 19, 'selected record removed durably');
  button(h, 'Continue pending action').click();
  await anchored(h, expected);
  assert.equal(studies(h).studies.length, 20);
  assert.equal(studies(h).studies.filter(study => study.headers.ChessBestTitle === expected.title).length, 1);
  assert.equal(h.errors.length, 0, h.errors.join('\n'));
});

test('failed Top Pick persistence retains the original board, game and selected game identity', { timeout: 10000 }, async t => {
  const h = await boot(t, { libraryPGN: topPicks });
  const before = h.w.ChessLabHost.getContext(), originalStudies = h.w.localStorage.getItem(KEY);
  const title = h.el('boardGameTitle').textContent, game = h.w.localStorage.getItem('ChessBest:LAB:v2:game');
  h.failStudyWrites(true);
  await pick(h);
  await h.until(() => /QUOTA/.test(h.w.document.querySelector('.chess-study-status')?.textContent || ''), 'quota failure is shown');
  assert.equal(h.w.ChessLabHost.getContext().fen, before.fen);
  assert.equal(h.el('boardGameTitle').textContent, title);
  assert.equal(h.w.localStorage.getItem('ChessBest:LAB:v2:game'), game);
  assert.equal(h.w.localStorage.getItem(KEY), originalStudies);
  assert.equal(h.w.localStorage.getItem('ChessBest:LAB:v2:top-pick'), null);
  assert.equal(h.errors.length, 0, h.errors.join('\n'));
});


function attachPGNFile(h, file) {
  const input = h.el('filePGN');
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  return input;
}
function makePGNFile(name, text) {
  return { name, size: Buffer.byteLength(text, 'utf8'), text: async () => text };
}
const loadPgnR3Text = '[Event "Load PGN R3"]\n[Site "test"]\n[White "Alpha\u200BBeta"]\n[Black "Gamma"]\n[Result "1-0"]\n\n1. e4 {note\u200B stays} e5 2. Nf3 Nc6 1-0';

test('Load PGN R3 normalizes BOM, CRLF and movetext U+200B while preserving header/comment Unicode and same-file retry', { timeout: 10000 }, async t => {
  const h = await boot(t, { skipReady: true });
  const raw = '\uFEFF' + loadPgnR3Text.replace(/\n/g, '\r\n').replace('2. Nf3', '2. \u200BNf3');
  const file = makePGNFile('load-pgn-r3.pgn', raw);
  const input = attachPGNFile(h, file);
  await input.onchange({ target: input });
  let context = h.w.ChessLabHost.getContext();
  assert.equal(context.moves.length, 4);
  assert.equal(context.moves[2], 'g1f3', 'host context exposes normalized UCI history');
  assert.equal(context.headers.White, 'Alpha\u200BBeta');
  assert.ok(h.w.localStorage.getItem(KEY).includes('note\u200B stays'), 'comment U+200B remains intact');
  assert.equal(input.value, '');

  await input.onchange({ target: input });
  context = h.w.ChessLabHost.getContext();
  assert.equal(context.moves.length, 4, 'the same file can be selected and loaded again');
  assert.equal(input.value, '');
  assert.equal(h.errors.length, 0, h.errors.join('\n'));
});

test('headers-only PGN is rejected before persistence and preserves the active board', { timeout: 10000 }, async t => {
  const h = await boot(t, { skipReady: true });
  const before = h.w.ChessLabHost.getContext();
  const beforeStore = h.w.localStorage.getItem(KEY);
  const file = makePGNFile('headers-only.pgn', '[Event "Empty"]\n[White "A"]\n[Black "B"]\n[Result "*"]\n\n*');
  const input = attachPGNFile(h, file);
  await input.onchange({ target: input });
  const status = () => h.w.document.querySelector('.chess-study-status')?.textContent || '';
  await h.until(() => /PGN contains no chess moves/.test(status()), 'headers-only PGN receives a specific error');
  const after = h.w.ChessLabHost.getContext();
  assert.equal(after.fen, before.fen);
  assert.equal(JSON.stringify(after.moves), JSON.stringify(before.moves));
  assert.equal(h.w.localStorage.getItem(KEY), beforeStore, 'invalid input never changes Study storage');
  assert.equal(input.value, '');
  assert.equal(h.errors.length, 0, h.errors.join('\n'));
});

test('Load PGN R3 uses FileReader fallback, handles read error/abort, and rejects oversize before reading', { timeout: 10000 }, async t => {
  const h = await boot(t, { skipReady: true });
  const raw = '[Event "Reader fallback"]\n[White "A"]\n[Black "B"]\n[Result "*"]\n\n1. d4 d5 *';
  const fallbackFile = new h.w.File([raw], 'fallback.pgn', { type: 'text/plain' });
  Object.defineProperty(fallbackFile, 'text', { configurable: true, value: undefined });
  const fallbackInput = attachPGNFile(h, fallbackFile);
  await fallbackInput.onchange({ target: fallbackInput });
  assert.equal(h.w.ChessLabHost.getContext().moves.length, 2);
  assert.equal(fallbackInput.value, '');

  const before = h.w.ChessLabHost.getContext();
  const beforeStore = h.w.localStorage.getItem(KEY);
  const OriginalFileReader = h.w.FileReader;
  try {
    for (const [eventName, expected] of [['onerror', 'Could not read'], ['onabort', 'cancelled']]) {
      h.w.FileReader = class {
        readAsText() { this[eventName]?.({ target: this }); }
      };
      const failedInput = attachPGNFile(h, { name: 'reader-failure.pgn', size: 20 });
      await failedInput.onchange({ target: failedInput });
      const status = h.w.document.querySelector('.chess-study-status')?.textContent || '';
      assert.ok(status.includes(expected), status);
      assert.equal(h.w.ChessLabHost.getContext().fen, before.fen);
      assert.equal(h.w.localStorage.getItem(KEY), beforeStore);
      assert.equal(failedInput.value, '');
    }
  } finally {
    h.w.FileReader = OriginalFileReader;
  }

  let readCalls = 0;
  const oversized = { name: 'oversized.pgn', size: 2000001, text: async () => { readCalls++; return raw; } };
  const oversizedInput = attachPGNFile(h, oversized);
  await oversizedInput.onchange({ target: oversizedInput });
  const status = h.w.document.querySelector('.chess-study-status')?.textContent || '';
  assert.match(status, /too large/i);
  assert.equal(readCalls, 0, 'file size is checked before reading');
  assert.equal(h.w.ChessLabHost.getContext().fen, before.fen);
  assert.equal(oversizedInput.value, '');
  assert.equal(h.errors.length, 0, h.errors.join('\n'));
});

test('Load PGN capacity keeps the prior board, exposes one recovery message, and resumes the pending import', { timeout: 10000 }, async t => {
  const h = await boot(t, { initialStudies: seed(20), skipReady: true });
  const beforeFen = h.w.ChessLabHost.getContext().fen;
  const pgn = '[Event "Capacity"]\n[White "A"]\n[Black "B"]\n[Result "*"]\n\n1. d4 d5 *';
  const input = attachPGNFile(h, makePGNFile('capacity.pgn', pgn));
  await input.onchange({ target: input });
  await h.until(() => h.w.document.querySelector('.chess-study-dialog h2')?.textContent === 'Studies full — 20 / 20', 'capacity opens Study Manager');
  const status = h.w.document.querySelector('.chess-study-status')?.textContent || '';
  assert.match(status, /^CAPACITY: Studies full — 20 \/ 20$/, 'Study UI reports its retained capacity action once');
  assert.doesNotMatch(status, /Game could not be loaded/, 'already handled Study UI error is not duplicated');
  assert.equal(h.w.ChessLabHost.getContext().fen, beforeFen);
  assert.equal(studies(h).studies.length, 20);

  const check = h.w.document.querySelector('.chess-capacity-row input');
  assert.ok(check, 'a Study can be selected for recovery');
  check.checked = true; check.dispatchEvent(new h.w.Event('change'));
  button(h, 'Remove selected Studies').click();
  button(h, 'Confirm removal').click();
  await h.until(() => studies(h).studies.length === 19, 'one Study is removed to free capacity');
  await h.until(() => [...h.w.document.querySelectorAll('button')].some(node => node.textContent === 'Continue pending action'), 'pending import is available to resume');
  button(h, 'Continue pending action').click();
  await h.until(() => h.w.ChessLabHost.getContext().moves.length === 2, 'pending PGN import resumes and opens the board');
  assert.equal(studies(h).studies.length, 20);
  assert.equal(h.errors.length, 0, h.errors.join('\n'));
});
