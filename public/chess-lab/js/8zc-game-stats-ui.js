/* Chess Lab — Sklop 1A: Game Statistics section, Game Accuracy ⓘ dialog, and passive Fetch CDB UI.
   Strictly 0 network calls on render/hover/dialog; Train CDB remains disabled (ENABLE_TRAIN_CDB_PROXY = false). */
(function (root) {
  'use strict';

  const L = (en, sl) => root.ChessLanguage?.getLanguage() === 'sl' ? sl : en;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = String(text);
    return node;
  }

  function openAccuracyDialog(opener) {
    const dialog = document.getElementById('gameAccuracyDialog');
    if (!dialog) return;
    const closeBtn = dialog.querySelector('#gameAccuracyClose');
    const onClose = () => {
      dialog.removeEventListener('close', onClose);
      opener?.focus?.({ preventScroll: true });
    };
    dialog.addEventListener('close', onClose);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    closeBtn?.focus?.({ preventScroll: true });
  }

  function initAccuracyDialog() {
    const dialog = document.getElementById('gameAccuracyDialog');
    if (!dialog || dialog.dataset.bound === '1') return;
    dialog.dataset.bound = '1';
    const closeBtn = dialog.querySelector('#gameAccuracyClose');
    closeBtn?.addEventListener('click', () => {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    });
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      }
    });
  }

  function renderGameStatisticsSection(ctx) {
    const { review, body } = ctx;
    const Score = root.ChessGameStatsScore;
    const Evidence = root.ChessGameStatsEvidence;
    if (!Score || !Evidence || !review) return null;

    initAccuracyDialog();

    const section = el('section', 'game-review-stats');
    section.id = 'gameStatisticsSection';
    const headingRow = el('div', 'game-stats-heading-row');
    headingRow.append(el('h3', '', L('Game statistics', 'Statistika partije')));
    const infoBtn = el('button', 'btn game-accuracy-info-btn', 'ⓘ');
    infoBtn.type = 'button';
    infoBtn.id = 'btnGameAccuracyInfo';
    infoBtn.setAttribute('aria-label', L('How Game Accuracy is calculated', 'Kako se izračuna Game Accuracy'));
    infoBtn.addEventListener('click', () => openAccuracyDialog(infoBtn));
    headingRow.append(infoBtn);
    section.append(headingRow);

    const statusLine = el('p', 'game-review-subtitle game-stats-source-line', L('Loading evidence…', 'Nalagam evidenco…'));
    const sourceRow = el('div', 'game-stats-source-row');
    const sourceSelect = el('select', 'game-stats-source-select');
    sourceSelect.id = 'selGameStatsSource';
    sourceSelect.setAttribute('aria-label', L('Select evidence source', 'Izberi vir dokazov'));
    sourceSelect.hidden = true;
    const exportBtn = el('button', 'btn', L('Export JSON', 'Izvozi JSON'));
    exportBtn.type = 'button';
    exportBtn.id = 'btnExportStatsJson';
    exportBtn.hidden = true;
    sourceRow.append(sourceSelect, exportBtn);

    const accuracyLine = el('p', 'game-stats-accuracy-line', '');
    const coverageLine = el('p', 'game-stats-coverage-line', '');
    const tableWrap = el('div', 'game-stats-table-wrap');
    const spanNote = el('p', 'game-stats-span-note', '');
    spanNote.id = 'gameStatsSpanNote';
    const rankListWrap = el('div', 'game-stats-rank-list');
    rankListWrap.id = 'gameStatsRankList';
    rankListWrap.hidden = true;
    const actionsRow = el('div', 'game-stats-actions');

    const fetchBtn = el('button', 'btn', L('Fetch CDB (learn=0)', 'Pridobi CDB (learn=0)'));
    fetchBtn.type = 'button';
    fetchBtn.id = 'btnFetchPassiveCdb';

    const fallbackLabel = el('label', 'game-stats-fallback-label');
    const fallbackChk = el('input');
    fallbackChk.type = 'checkbox';
    fallbackChk.id = 'chkPassiveQueryscoreFallback';
    fallbackChk.checked = false;
    fallbackLabel.append(fallbackChk, el('span', '', L('Include queryscore&learn=0 for missing played moves', 'Vključi queryscore&learn=0 za manjkajoče odigrane poteze')));

    const stopBtn = el('button', 'btn', L('Stop', 'Ustavi'));
    stopBtn.type = 'button';
    stopBtn.id = 'btnStopPassiveCdb';
    stopBtn.hidden = true;

    const trainBtn = el('button', 'btn', L('Train CDB for this position', 'Train CDB za ta položaj'));
    trainBtn.type = 'button';
    trainBtn.id = 'btnTrainCdbDisabled';
    trainBtn.disabled = !Evidence.isTrainCdbEnabled();

    const trainStatus = el('p', 'game-stats-train-status',
      Evidence.isTrainCdbEnabled()
        ? ''
        : Evidence.getTrainCdbDisabledMessage());
    trainStatus.hidden = !trainStatus.textContent;

    trainBtn.addEventListener('click', () => {
      const cursorPly = Math.min(Math.max(ctx.snapshot?.cursor || 0, 0), (review.positions || []).length - 1);
      const posFen = review.positions?.[cursorPly]?.fen;
      const playedUci = review.moves?.[cursorPly] || '';
      if (!posFen) return;
      trainBtn.disabled = true;
      trainStatus.hidden = false;
      trainStatus.textContent = L('Training position on ChessDB…', 'Treniram položaj v ChessDB…');
      Evidence.trainCdbPosition({
        fen: posFen,
        action: 'queue',
        uci: playedUci,
        gameKey,
        ply: cursorPly < mainlinePlies.length ? cursorPly : null,
        refreshAfterMs: 3000
      }).then(res => {
        if (res.ok) {
          trainStatus.textContent = Number.isInteger(res.candidateCount)
            ? L(`Train CDB complete (${res.candidateCount} moves in CDB)`, `Train CDB končan (${res.candidateCount} potez v CDB)`)
            : L('Train CDB queued on ChessDB', 'Train CDB poslan v ChessDB');
          refreshFromStore();
        } else {
          trainStatus.textContent = `Train CDB (${res.status}): ${res.errorCode || 'ERROR'}`;
        }
      }).catch(err => {
        trainStatus.textContent = `Train CDB error: ${err?.message || 'NETWORK'}`;
      }).finally(() => {
        trainBtn.disabled = !Evidence.isTrainCdbEnabled();
      });
    });

    actionsRow.append(fetchBtn, stopBtn, fallbackLabel, trainBtn, trainStatus);
    section.append(statusLine, sourceRow, accuracyLine, coverageLine, tableWrap, spanNote, rankListWrap, actionsRow);

    const mainlinePlies = (review.positions || []).slice(0, -1).map((pos, idx) => ({
      ply: idx,
      preMoveFen: pos.fen,
      playedUci: review.moves?.[idx] || '',
      postMoveFen: review.positions?.[idx + 1]?.fen || ''
    }));

    const trainedSnapshots = [];
    const TRAINED_CDB_CONFIGS = new Map([
      ['aeb4b932828c6c4a1ae70c9abc60650bbd8673e96d1d9126ed713159655cb2b2', { url: 'config/dreev-kasparov-cdb-trained-20261204.json', datasetId: 'cdb-trained-20261204' }],
      ['76fed3efd224988324e980fa7ea61a2c03abe05b4baf59d670a9d5cd28691f0d', { url: 'config/wcc2026-game1-cdb-trained-20261208.json', datasetId: 'cdb-trained-20261208' }],
      ['c2b16f32e7a6439cbcd3c1db911b402b40b1bf3b4b53298e188174f7ac50104b', { url: 'config/wcc2026-game2-cdb-trained-20261208.json', datasetId: 'cdb-trained-20261208' }],
      ['131f99367f9832e116e3ac620ed4694c0cb3d974f66f203801bf7110980d30c4', { url: 'config/wcc2026-game3-cdb-trained-20261208.json', datasetId: 'cdb-trained-20261208' }],
      ['6307641107136fa78cf61aeb133842085766240b04a2407a03389ef5fad336a0', { url: 'config/wcc2026-game4-cdb-trained-20261208.json', datasetId: 'cdb-trained-20261208' }],
      ['6cb686f5082f39ea4533ffe48b1f003605ded9de6aab0310b44a0a91a8818582', { url: 'config/wcc2026-game5-cdb-trained-20261206.json', datasetId: 'cdb-trained-20261206' }],
      ['2cd64c951ce13a9d949d05c5121d19812128e7a4552d4b141e94e7cc644a5ca6', { url: 'config/wcc2026-game6-cdb-trained-20261206.json', datasetId: 'cdb-trained-20261206' }],
      ['1d61055ead4a9daf5552f20b52eae0fc57217726acf2b56d499d98a076226c5a', { url: 'config/wcc2026-game7-cdb-trained-20261208.json', datasetId: 'cdb-trained-20261208' }],
      ['37c283d727716567e24fc6862158f5083c1e92b13a59b336d919d56e374d883d', { url: 'config/wcc2026-game8-cdb-trained-20261208.json', datasetId: 'cdb-trained-20261208' }],
      ['a8bc6de324a92b3e193050c95a6a47aa842ac4d1a775059f9a6aca08290f0ae8', { url: 'config/wcc2026-game9-cdb-trained-20261208.json', datasetId: 'cdb-trained-20261208' }],
      ['3d553b497fc6370c469ca3809598960cc93fc8443e7ea342acff1c7ea07b0e41', { url: 'config/wcc2026-game10-cdb-trained-20261208.json', datasetId: 'cdb-trained-20261208' }],
      ['59e53145ad82e4c591401c9363ba948aca7a165a986828e519ed2127cb8d1ac7', { url: 'config/wcc2026-game11-cdb-trained-20261207.json', datasetId: 'cdb-trained-20261207' }],
      ['3a6e52a45e18b2613dfd4700c6f88b3bcab03f4b3ce6dd030402bd05b1e09cb8', { url: 'config/wcc2026-game12-cdb-trained-20261208.json', datasetId: 'cdb-trained-20261208' }],
      ['8bc2273c8251724df3f32859031733648fa5164d7d5da0203368d35ec4c256c3', { url: 'config/wcc2026-game13-cdb-trained-20261208.json', datasetId: 'cdb-trained-20261208' }]
    ]);
    let currentSnapshot = null;
    let selectedSource = null;

    function showRankMoves(stats, side, bucket, label) {
      const entries = Score.getMovesForRankBucket(stats, side, bucket);
      if (!entries.length) {
        rankListWrap.hidden = true;
        rankListWrap.replaceChildren();
        return;
      }
      rankListWrap.hidden = false;
      const head = el('div', 'game-stats-rank-head');
      head.append(el('strong', '', label));
      const closeList = el('button', 'btn game-stats-rank-close', '×');
      closeList.type = 'button';
      closeList.setAttribute('aria-label', L('Close move list', 'Zapri seznam potez'));
      closeList.addEventListener('click', () => { rankListWrap.hidden = true; });
      head.append(closeList);

      const ul = el('ul', 'game-stats-rank-ul');
      for (const entry of entries) {
        const li = el('li');
        const moveLabel = review.positions?.[entry.ply + 1]?.moveLabel || `Ply ${entry.ply + 1} (${entry.playedUci})`;
        const labelText = Score.formatComparableEntry
          ? Score.formatComparableEntry(moveLabel, entry)
          : `${moveLabel} · #${entry.relativeRank} · −${entry.lossCp} cp · ${entry.points}/100`;
        const btn = el('button', 'btn game-stats-rank-move-btn', labelText);
        btn.type = 'button';
        btn.addEventListener('click', () => root.ChessReviewUI?.openAt?.(entry.ply));
        li.append(btn);
        ul.append(li);
      }
      rankListWrap.replaceChildren(head, ul);
    }

    function paintStats(stats) {
      const sourceText = stats.source
        ? `${stats.source} · ${stats.sourceDatasetId || 'live'} · ${stats.learnMode || 'learn0'}`
        : L('No captured evidence (NOT_CAPTURED)', 'Ni zajetih dokazov (NOT_CAPTURED)');
      statusLine.textContent = L('Source: ', 'Vir: ') + sourceText;

      const wAccNoOp = stats.whiteAccuracyNoOpening === null ? `— (0/${Math.ceil(stats.totalPlies / 2)})` : `${stats.whiteAccuracyNoOpening.toFixed(1)}% · ${stats.white.noOpeningComparable}`;
      const bAccNoOp = stats.blackAccuracyNoOpening === null ? `— (0/${Math.floor(stats.totalPlies / 2)})` : `${stats.blackAccuracyNoOpening.toFixed(1)}% · ${stats.black.noOpeningComparable}`;
      accuracyLine.textContent = `${L('Game Accuracy (after opening)', 'Game Accuracy (po otvoritvi)')}: ${stats.formattedNoOpening} · White ${wAccNoOp} · Black ${bAccNoOp} · (${L('Full game', 'Celotna')}: ${stats.formattedOverall})`;

      const covPct = stats.candidateCoveragePct.toFixed(2);
      coverageLine.textContent = `Primerljive poteze: ${stats.comparableCount}/${stats.totalPlies} · Ocenjeni kandidati: ${stats.ratedCandidatesSum}/${stats.legalMovesSum} (${covPct} %) · Brez primerjave: ${stats.noComparisonCount} · Neocenjene: ${stats.unratedCount} · Mat/EGTB/posebne: ${stats.mateEgtbSpecialCount} · Izven top 5: ${stats.white.outOfTop5 + stats.black.outOfTop5}` +
        (stats.lowCoverageWarning ? L(' ⚠ Low candidate coverage (< 25%)', ' ⚠ Nizka pokritost kandidatov (< 25 %)') : '');

      const tbl = el('table', 'game-stats-table');
      const thead = el('thead');
      const hr = el('tr');
      for (const h of ['#', L('White', 'Beli'), L('Black', 'Črni')]) hr.append(el('th', '', h));
      thead.append(hr);
      const tbody = el('tbody');
      const makeCountCell = (count, side, bucket, title) => {
        const td = el('td');
        if (count > 0) {
          const b = el('button', 'btn game-stats-count-btn', String(count));
          b.type = 'button';
          b.title = title;
          b.addEventListener('click', () => showRankMoves(stats, side, bucket, title));
          td.append(b);
        } else {
          td.textContent = '0';
        }
        return td;
      };
      const trOpen = el('tr', 'game-stats-opening-row');
      trOpen.append(
        el('td', '', L('Openings', 'Otvoritve')),
        makeCountCell(stats.white.opening, 'w', 'opening', `${L('White Openings', 'Beli · Otvoritve')}`),
        makeCountCell(stats.black.opening, 'b', 'opening', `${L('Black Openings', 'Črni · Otvoritve')}`)
      );
      tbody.append(trOpen);
      for (let r = 0; r < 5; r++) {
        const tr = el('tr');
        tr.append(
          el('td', '', String(r + 1)),
          makeCountCell(stats.white.ranks[r], 'w', r + 1, `${L('White', 'Beli')} #${r + 1}`),
          makeCountCell(stats.black.ranks[r], 'b', r + 1, `${L('Black', 'Črni')} #${r + 1}`)
        );
        tbody.append(tr);
      }
      if (stats.white.outOfTop5 > 0 || stats.black.outOfTop5 > 0) {
        const trOut = el('tr');
        trOut.append(
          el('td', '', '>5'),
          makeCountCell(stats.white.outOfTop5, 'w', 'outOfTop5', `${L('White', 'Beli')} > #5`),
          makeCountCell(stats.black.outOfTop5, 'b', 'outOfTop5', `${L('Black', 'Črni')} > #5`)
        );
        tbody.append(trOut);
      }
      tbl.append(thead, tbody);
      tableWrap.replaceChildren(tbl);

      const totalMoveNum = Math.ceil(stats.totalPlies / 2);
      const compLabel = stats.lastComparablePly >= 0
        ? (review.positions?.[stats.lastComparablePly + 1]?.moveLabel || `${Math.floor(stats.lastComparablePly / 2) + 1}.`)
        : null;
      const capLabel = stats.lastCapturedPly >= 0
        ? (review.positions?.[stats.lastCapturedPly + 1]?.moveLabel || `${Math.floor(stats.lastCapturedPly / 2) + 1}.`)
        : null;
      const openMoveNum = stats.openingEndPly >= 0 ? Math.floor(stats.openingEndPly / 2) + 1 : 0;
      spanNote.textContent = compLabel
        ? L(
            `Calculated up to move ${totalMoveNum} (${stats.totalPlies} plies) · last comparable: ${compLabel} · last captured: ${capLabel || compLabel} · opening: moves 1–${openMoveNum}`,
            `Izračunano do ${totalMoveNum}. poteze (${stats.totalPlies} polpotez) · zadnja primerljiva: ${compLabel} · zadnja zajeta: ${capLabel || compLabel} · otvoritev: 1.–${openMoveNum}. poteza`
          )
        : L(
            `Calculated up to move ${totalMoveNum} (${stats.totalPlies} plies) · no comparable moves captured yet`,
            `Izračunano do ${totalMoveNum}. poteze (${stats.totalPlies} polpotez) · ni še zajetih primerljivih potez`
          );
    }

    const gameKey = review.evidence?.mainline_sha256 || review.gameKey ||
      (root.ChessGameReview?.hashText ? root.ChessGameReview.hashText((review.moves || []).join(' ')) : null) ||
      (root.ChessSha256?.sha256 ? root.ChessSha256.sha256((review.moves || []).join(' ')) : null) ||
      `game:${review.rootFen || ''}:${(review.moves || []).join(' ')}`;

    const fallbackSnapshot = Evidence.normalizeReviewEvidence?.(review, gameKey) || null;

    sourceSelect.addEventListener('change', () => {
      const parts = sourceSelect.value.split('|');
      selectedSource = parts.length === 3 ? { source: parts[0], sourceDatasetId: parts[1], learnMode: parts[2] } : null;
      rankListWrap.hidden = true;
      refreshFromStore();
    });

    exportBtn.addEventListener('click', () => {
      if (!currentSnapshot) return;
      const blob = new Blob([JSON.stringify(currentSnapshot, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `chess-lab-evidence-${gameKey.slice(0, 12)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    let abortController = null;
    let trainedLoaded = false;
    function ensureTrainedLoaded() {
      const cfg = TRAINED_CDB_CONFIGS.get(gameKey);
      if (trainedLoaded || !cfg || typeof root.fetch !== 'function') return Promise.resolve();
      trainedLoaded = true;
      return root.fetch(cfg.url)
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (!data) return;
          const norm = Evidence.normalizeReviewEvidence?.({ moves: review.moves, evidence: data }, gameKey);
          if (norm) {
            norm.sourceDatasetId = cfg.datasetId;
            norm.learnMode = 'learn1';
            trainedSnapshots.push(norm);
            if (!selectedSource) selectedSource = { source: norm.source, sourceDatasetId: norm.sourceDatasetId, learnMode: norm.learnMode };
          }
        }).catch(() => {});
    }

    function refreshFromStore() {
      ensureTrainedLoaded().then(() => {
        const activeFallback = (selectedSource && trainedSnapshots.find(s =>
          s.source === selectedSource.source && s.sourceDatasetId === selectedSource.sourceDatasetId && s.learnMode === selectedSource.learnMode)) || fallbackSnapshot;
        return Promise.all([
          Evidence.listAvailableSources ? Evidence.listAvailableSources({ gameKey, fallbackSnapshot }) : Promise.resolve([]),
          Evidence.getGameSnapshot({
            gameKey,
            totalPlies: mainlinePlies.length,
            selectedSource,
            mainlinePlies,
            fallbackSnapshot: activeFallback
          })
        ]).then(([baseSources, snap]) => {
          const sources = [...baseSources];
          for (const ts of trainedSnapshots) {
            if (!sources.some(s => s.source === ts.source && s.sourceDatasetId === ts.sourceDatasetId && s.learnMode === ts.learnMode)) {
              sources.unshift({ source: ts.source, sourceDatasetId: ts.sourceDatasetId, learnMode: ts.learnMode });
            }
          }
          currentSnapshot = snap;
          exportBtn.hidden = !snap?.source;
          if (sources.length > 1) {
            sourceSelect.hidden = false;
            sourceSelect.replaceChildren(...sources.map(s => {
              const opt = document.createElement('option');
              opt.value = `${s.source}|${s.sourceDatasetId}|${s.learnMode}`;
              opt.textContent = `${s.source} · ${s.sourceDatasetId} · ${s.learnMode}`;
              opt.selected = snap.source === s.source && snap.sourceDatasetId === s.sourceDatasetId && snap.learnMode === s.learnMode;
              return opt;
            }));
          } else {
            sourceSelect.hidden = true;
          }
          paintStats(Score.computeGameStatistics(snap));
        });
      }).catch(() => {});
    }

    fetchBtn.addEventListener('click', () => {
      if (abortController) return;
      abortController = new AbortController();
      fetchBtn.disabled = true;
      stopBtn.hidden = false;
      Evidence.fetchPassiveCdbLearn0({
        gameKey,
        mainlinePlies,
        enableChildQueryscoreFallback: fallbackChk.checked,
        signal: abortController.signal,
        onProgress: ({ ply, total }) => {
          statusLine.textContent = L(`Fetching CDB (learn=0): ${ply}/${total}…`, `Pridobivam CDB (learn=0): ${ply}/${total}…`);
        }
      }).finally(() => {
        abortController = null;
        fetchBtn.disabled = false;
        stopBtn.hidden = true;
        refreshFromStore();
      });
    });

    stopBtn.addEventListener('click', () => {
      abortController?.abort();
    });

    refreshFromStore();
    body.append(section);
    return section;
  }

  root.ChessGameStatsUI = {
    renderGameStatisticsSection,
    openAccuracyDialog,
    initAccuracyDialog
  };
})(window);
