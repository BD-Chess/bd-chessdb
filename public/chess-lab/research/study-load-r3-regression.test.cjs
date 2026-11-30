const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('./source-context-integration.test.cjs');
const { Chess } = require('../js/chess.min.js');
const C = require('../js/8zc-study-core.js');
const S = require('../js/8zc-study-store.js');

const KEY = 'ChessBest:LAB:v2:studies';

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

// The Study parser accepts multiple tag pairs on one line; header values must remain byte-faithful.
test('Load PGN R3 preserves Unicode in consecutive same-line header tags', { timeout: 10000 }, async t => {
  const h = await boot(t, { skipReady: true });
  // The second tag follows ']' on the same line; preserve U+200B in its quoted value.
  const raw = '[Event "test"] [White "Alpha\u200BBeta"] [Black "Gamma"]\n\n1. e4 *';
  const input = attachPGNFile(h, makePGNFile('same-line-headers.pgn', raw));
  await input.onchange({ target: input });
  const context = h.w.ChessLabHost.getContext();
  assert.equal(context.headers.White, 'Alpha\u200BBeta');
  assert.equal(context.headers.Black, 'Gamma');
  assert.equal(context.moves.length, 1);
  assert.ok(h.w.localStorage.getItem(KEY).includes('Alpha\u200BBeta'));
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


test('zero-move workspace envelope survives cold restore and remains saveable', { timeout: 10000 }, async t => {
  const fen = new Chess().fen();
  const record = {
    schema: 'chessbest-game/1',
    pgn: '',
    topPick: null,
    resume: { cursor: 0, totalPlies: 0, pgnLength: 0, fen }
  };
  const h = await boot(t, {
    skipReady: true,
    initialStorage: { 'ChessBest:LAB:v2:game': JSON.stringify(record) }
  });
  const host = h.w.ChessLabHost;
  assert.equal(host.getContext().fen, fen);
  assert.equal(host.getContext().moves.length, 0);
  assert.equal(host.getReviewGame().lineValid, true);
  assert.equal(host.saveBeforeUpdate(), true, 'valid empty workspace is not marked corrupt');
  const persisted = JSON.parse(h.w.localStorage.getItem('ChessBest:LAB:v2:game'));
  assert.equal(persisted.schema, 'chessbest-game/1');
  assert.equal(persisted.resume.cursor, 0);
  assert.equal(persisted.resume.totalPlies, 0);
  assert.equal(persisted.resume.pgnLength, persisted.pgn.length,
    'resume metadata measures the serialized PGN, including a neutral Result tag');
  assert.equal(host.getContext().moves.length, 0);
  assert.equal(h.errors.length, 0, h.errors.join('\n'));
});
