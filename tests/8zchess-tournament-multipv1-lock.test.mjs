import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const CHANNELS = [
  { name: 'PROD (public/8zChess/app.js)', relPath: 'public/8zChess/app.js' },
  { name: 'STAGE (public/8zChess-lab/app.js)', relPath: 'public/8zChess-lab/app.js' },
];

function extractFunctionSource(source, fnName) {
  const asyncNeedle = `async function ${fnName}(`;
  const syncNeedle = `function ${fnName}(`;
  let start = source.indexOf(asyncNeedle);
  if (start === -1) start = source.indexOf(syncNeedle);
  assert.notEqual(start, -1, `Missing function ${fnName} in app.js`);

  const openBrace = source.indexOf('{', start);
  assert.notEqual(openBrace, -1, `Missing '{' for function ${fnName}`);

  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = openBrace; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];
    const prev = source[i - 1];

    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (prev === '*' && ch === '/') inBlockComment = false;
      continue;
    }
    if (inSingle) {
      if (ch === "'" && prev !== '\\') inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '"' && prev !== '\\') inDouble = false;
      continue;
    }
    if (inTemplate) {
      if (ch === '`' && prev !== '\\') inTemplate = false;
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i += 1;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === '`') {
      inTemplate = true;
      continue;
    }

    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return source.slice(start, i + 1);
      }
    }
  }

  assert.fail(`Unterminated body for function ${fnName}`);
}

function buildHarness(source) {
  const fnNames = [
    'isTournamentRunning',
    'wantsDualEngineEvals',
    'getCdbOnBoardBadges',
    'refreshCdbEvalsForCurrentPosition',
    'toggleCdbEvals',
    'toggleAnalysis',
  ];

  const extracted = fnNames.map((fn) => extractFunctionSource(source, fn)).join('\n\n');

  const ctx = {
    state: {
      isAnalysisEnabled: true,
      hideBoardOverlays: false,
      analysisSnapshot: { scoreCp: 42 },
      analysisSnapshotFen: 'startpos',
      cdbEvalState: { fenKey: 'k1', status: 'ok', moves: [{ to: 'e4' }], top5: [{ to: 'e4' }] },
      tournament: { status: 'running' },
      activeTurnEngine: '8zvc',
      activePanelTab: 'thinking',
    },
    prefs: {
      cdbEvalsEnabled: true,
    },
    cdbEvalSeq: 0,
    cdbEvalAbort: null,
    cdbQueries: 0,
    clearedCdbCount: 0,
    tournamentLocked: false,
    engineVsEngine: true,
    AbortController,
    isTournamentLocked() {
      return ctx.tournamentLocked;
    },
    isEngineVsEngine() {
      return ctx.engineVsEngine;
    },
    clearCdbEvalState() {
      ctx.clearedCdbCount += 1;
      ctx.cdbEvalSeq += 1;
      ctx.state.cdbEvalState = { fenKey: '', status: 'idle', moves: [], top5: [] };
    },
    liveFen() {
      return 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
    },
    displayedFen() {
      return ctx.liveFen();
    },
    createChess() {
      return { moves: () => ['e5', 'c5'] };
    },
    cdbFenKey(fen) {
      return fen.split(' ').slice(0, 4).join(' ');
    },
    savePrefs() {},
    persistAutosave() {},
    renderAll() {},
    renderBoard() {},
    renderBoardOverlays() {},
    renderInspector() {},
    renderActionGrid() {},
    renderQuickModeBar() {},
    renderEvalPanel() {},
    triggerLiveAnalysis() {},
    stopAnalysisOnly() {},
    chessDb: {
      getCached() {
        return null;
      },
      async queryPosition() {
        ctx.cdbQueries += 1;
        return { status: 'ok', moves: [{ to: 'e5' }], top5: [{ to: 'e5' }] };
      },
    },
  };

  const helperRuntime = `
    ${extracted}

    function computeWantMultiPv5() {
      const isSf19Turn = state.activeTurnEngine === 'sf19';
      return !isSf19Turn && !isTournamentRunning() && wantsDualEngineEvals();
    }

    function computeMultiPv() {
      return computeWantMultiPv5() ? 5 : 1;
    }

    function computePacedDelay(delayMs) {
      return (isEngineVsEngine() && prefs.cdbEvalsEnabled && !isTournamentRunning())
        ? Math.max(delayMs, 420)
        : delayMs;
    }
  `;

  vm.createContext(ctx);
  vm.runInContext(helperRuntime, ctx);
  return ctx;
}

for (const channel of CHANNELS) {
  test(`${channel.name} — static verification of MultiPV=1 & CDB/UI tournament lock`, () => {
    const absPath = path.resolve(process.cwd(), channel.relPath);
    assert.ok(fs.existsSync(absPath), `Missing file: ${absPath}`);
    const src = fs.readFileSync(absPath, 'utf8');

    const wantsFn = extractFunctionSource(src, 'wantsDualEngineEvals');
    assert.match(wantsFn, /!isTournamentLocked\(\)/);
    assert.match(wantsFn, /!isTournamentRunning\(\)/);

    const schedEngineFn = extractFunctionSource(src, 'scheduleEngineMove');
    assert.match(
      schedEngineFn,
      /const\s+wantMultiPv5\s*=\s*!isSf19Turn\s*&&\s*!isTournamentRunning\(\)\s*&&\s*wantsDualEngineEvals\(\)\s*;/
    );
    assert.match(
      schedEngineFn,
      /prefs\.cdbEvalsEnabled\s*&&\s*!isTournamentLocked\(\)\s*&&\s*!isTournamentRunning\(\)/
    );
    assert.match(schedEngineFn, /multiPv\s*:\s*wantMultiPv5\s*\?\s*5\s*:\s*1/);

    const refreshCdbFn = extractFunctionSource(src, 'refreshCdbEvalsForCurrentPosition');
    const runningChecksInRefresh = refreshCdbFn.match(/isTournamentRunning\(\)/g) || [];
    assert.ok(runningChecksInRefresh.length >= 2);

    const badgesFn = extractFunctionSource(src, 'getCdbOnBoardBadges');
    assert.match(badgesFn, /\|\|\s*isTournamentRunning\(\)/);

    const schedCdbFn = extractFunctionSource(src, 'scheduleChessDbMove');
    assert.match(
      schedCdbFn,
      /isEngineVsEngine\(\)\s*&&\s*prefs\.cdbEvalsEnabled\s*&&\s*!isTournamentRunning\(\)/
    );
    assert.match(schedCdbFn, /chessDb\./);

    const toggleCdbFn = extractFunctionSource(src, 'toggleCdbEvals');
    assert.match(toggleCdbFn, /isTournamentLocked\(\)\s*\|\|\s*isTournamentRunning\(\)/);

    const toggleAnaFn = extractFunctionSource(src, 'toggleAnalysis');
    assert.match(toggleAnaFn, /if\s*\(\s*isTournamentRunning\(\)\s*\)\s*return\s*;/);

    const quickBarFn = extractFunctionSource(src, 'renderQuickModeBar');
    assert.match(quickBarFn, /isTournamentLocked\(\)\s*\|\|\s*isTournamentRunning\(\)/);

    const actionGridFn = extractFunctionSource(src, 'renderActionGrid');
    assert.match(actionGridFn, /anaBtn\.disabled\s*=/);
    assert.match(actionGridFn, /isTournamentRunning\(\)/);

    for (const tourFnName of ['startNewTournament', 'launchTournamentGame', 'toggleTournamentPauseResume']) {
      const tourFn = extractFunctionSource(src, tourFnName);
      assert.match(tourFn, /clearTransientEvalOverlaysForTournament\(\)/);
      assert.doesNotMatch(tourFn, /prefs\.cdbEvalsEnabled\s*=\s*false/);
    }
  });

  test(`${channel.name} — runtime verification of MultiPV=1 lock during running tournament & normal CDB restore when paused/idle`, async () => {
    const absPath = path.resolve(process.cwd(), channel.relPath);
    const src = fs.readFileSync(absPath, 'utf8');
    const ctx = buildHarness(src);

    // Running tournament with CDB + Analysis ON
    assert.equal(ctx.isTournamentRunning(), true);
    assert.equal(ctx.wantsDualEngineEvals(), false);

    ctx.state.activeTurnEngine = '8zvc';
    assert.equal(ctx.computeMultiPv(), 1);

    ctx.state.activeTurnEngine = 'sf19';
    assert.equal(ctx.computeMultiPv(), 1);

    assert.equal(ctx.computePacedDelay(40), 40);
    assert.deepEqual(Array.from(ctx.getCdbOnBoardBadges()), []);

    await ctx.refreshCdbEvalsForCurrentPosition();
    assert.equal(ctx.cdbQueries, 0);

    // UI toggles locked during running tournament without erasing user preferences
    await ctx.toggleCdbEvals();
    await ctx.toggleAnalysis();
    assert.equal(ctx.prefs.cdbEvalsEnabled, true);
    assert.equal(ctx.state.isAnalysisEnabled, true);

    // Paused tournament -> CDB & MultiPV=5 restored cleanly
    ctx.state.tournament.status = 'paused';
    assert.equal(ctx.isTournamentRunning(), false);
    assert.equal(ctx.wantsDualEngineEvals(), true);
    ctx.state.activeTurnEngine = '8zvc';
    assert.equal(ctx.computeMultiPv(), 5);
    ctx.state.activeTurnEngine = 'sf19';
    assert.equal(ctx.computeMultiPv(), 1);
    assert.equal(ctx.computePacedDelay(40), 420);

    await ctx.refreshCdbEvalsForCurrentPosition();
    assert.equal(ctx.cdbQueries, 1);

    // Single game (8zVC vs ChessDB, tournament === null) -> CDB & MultiPV=5 work normally
    ctx.state.tournament = null;
    ctx.state.activeTurnEngine = '8zvc';
    assert.equal(ctx.isTournamentRunning(), false);
    assert.equal(ctx.wantsDualEngineEvals(), true);
    assert.equal(ctx.computeMultiPv(), 5);
  });
}
