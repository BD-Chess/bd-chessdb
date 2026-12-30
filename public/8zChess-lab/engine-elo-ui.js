/* 8zChess — Scannable UI Renderer for 🤖 8zVC Tournament ELO & Analytics Card
 * Renders strictly separated from human ELO profiles inside #engineEloSection.
 * Zero inline HTML injection of untrusted strings (uses textContent / safe SVG numeric attrs).
 * SPDX-License-Identifier: MIT
 */

import { computeTournamentStats } from './tournament.js?v=20261230-v196lab';

function fmtN(val, d = 1, lang = 'sl') {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  const s = Number(val).toFixed(d);
  return lang === 'sl' ? s.replace('.', ',') : s;
}

function fmtSigned(val, d = 1, lang = 'sl') {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  const n = Number(val);
  const s = `${n >= 0 ? '+' : ''}${n.toFixed(d)}`;
  return lang === 'sl' ? s.replace('.', ',') : s;
}

function buildTrendSvg(points, lang = 'sl') {
  if (!Array.isArray(points) || !points.length) return null;
  const W = 320;
  const H = 86;
  const padL = 34;
  const padR = 10;
  const padT = 10;
  const padB = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  let minY = -30;
  let maxY = 30;
  for (const p of points) {
    const ci = p.eloCi95 != null ? p.eloCi95 : 15;
    minY = Math.min(minY, p.eloDiff - ci - 10);
    maxY = Math.max(maxY, p.eloDiff + ci + 10);
  }
  const absMax = Math.min(420, Math.max(40, Math.ceil(Math.max(Math.abs(minY), Math.abs(maxY)) / 20) * 20));
  const yScale = (v) => padT + ((absMax - Math.max(-absMax, Math.min(absMax, v))) / (2 * absMax)) * plotH;
  const xScale = (i) => (points.length === 1 ? padL + plotW * 0.5 : padL + (i / (points.length - 1)) * plotW);

  const yZero = yScale(0);
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('class', 'eng-elo-trend-svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', lang === 'sl' ? 'Trend kumulativnega ΔElo s 95 % pasom zaupanja' : 'Cumulative ΔElo trend with 95% CI band');

  const parts = [];
  // Zero reference line & bounds
  parts.push(`<line x1="${padL}" y1="${yZero.toFixed(1)}" x2="${W - padR}" y2="${yZero.toFixed(1)}" stroke="rgba(148,163,184,0.45)" stroke-dasharray="4 3" stroke-width="1"/>`);
  parts.push(`<text x="2" y="${(padT + 8).toFixed(1)}" font-family="monospace" font-size="8.5" fill="#94a3b8">+${absMax}</text>`);
  parts.push(`<text x="2" y="${(yZero + 3).toFixed(1)}" font-family="monospace" font-size="8.5" fill="#cbd5e1">0</text>`);
  parts.push(`<text x="2" y="${(H - padB).toFixed(1)}" font-family="monospace" font-size="8.5" fill="#94a3b8">-${absMax}</text>`);

  if (points.length >= 2) {
    // Shaded ±95% CI polygon
    const upper = points.map((p, i) => `${xScale(i).toFixed(1)},${yScale(p.eloDiff + (p.eloCi95 || 0)).toFixed(1)}`);
    const lower = points.slice().reverse().map((p, ri) => {
      const i = points.length - 1 - ri;
      return `${xScale(i).toFixed(1)},${yScale(p.eloDiff - (p.eloCi95 || 0)).toFixed(1)}`;
    });
    parts.push(`<polygon points="${upper.concat(lower).join(' ')}" fill="rgba(0, 229, 255, 0.14)"/>`);

    const linePts = points.map((p, i) => `${xScale(i).toFixed(1)},${yScale(p.eloDiff).toFixed(1)}`).join(' ');
    parts.push(`<polyline fill="none" stroke="#34d399" stroke-width="2" points="${linePts}"/>`);
  }

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const x = xScale(i);
    const y = yScale(p.eloDiff);
    if (p.eloCi95 != null) {
      const yHi = yScale(p.eloDiff + p.eloCi95);
      const yLo = yScale(p.eloDiff - p.eloCi95);
      parts.push(`<line x1="${x.toFixed(1)}" y1="${yHi.toFixed(1)}" x2="${x.toFixed(1)}" y2="${yLo.toFixed(1)}" stroke="rgba(0,229,255,0.65)" stroke-width="1.5"/>`);
      parts.push(`<line x1="${(x - 4).toFixed(1)}" y1="${yHi.toFixed(1)}" x2="${(x + 4).toFixed(1)}" y2="${yHi.toFixed(1)}" stroke="rgba(0,229,255,0.65)" stroke-width="1.2"/>`);
      parts.push(`<line x1="${(x - 4).toFixed(1)}" y1="${yLo.toFixed(1)}" x2="${(x + 4).toFixed(1)}" y2="${yLo.toFixed(1)}" stroke="rgba(0,229,255,0.65)" stroke-width="1.2"/>`);
    }
    const dotCol = p.eloDiff >= 0 ? '#34d399' : '#f87171';
    parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="${dotCol}" stroke="#020409" stroke-width="1.2"/>`);
    parts.push(`<text x="${x.toFixed(1)}" y="${(H - 4).toFixed(1)}" text-anchor="middle" font-family="monospace" font-size="8" fill="#94a3b8">${p.games}g</text>`);
  }

  svg.innerHTML = parts.join('');
  return svg;
}

export function renderEngineEloPanel({
  containerEl,
  tracker,
  liveTournament,
  matchupFilter = 'all',
  lang = 'sl',
  tr,
  onSelectMatchup,
  onImportPgnClick,
  onExportMdClick,
  onDeleteEntry,
}) {
  if (!containerEl || !tracker) return;
  const isSl = lang === 'sl';
  const pctSuf = isSl ? ' %' : '%';
  const entries = tracker.entries || [];
  const agg = tracker.getAggregate({ matchupFilter });

  containerEl.innerHTML = '';

  // 1. Live Running Tournament Preview Strip (does not pollute saved archive!)
  if (liveTournament && liveTournament.status !== 'completed' && (liveTournament.games?.length || 0) >= 1) {
    const ls = computeTournamentStats(liveTournament);
    const liveBox = document.createElement('div');
    liveBox.className = 'eng-elo-live-preview';
    const dot = document.createElement('span');
    dot.className = 'ts-live-dot';
    const txt = document.createElement('span');
    const eloMain = isSl ? ls.eloExactStr.replace('.', ',') : ls.eloExactStr;
    txt.textContent = tr('engEloLivePreview', {
      done: ls.completed,
      total: ls.totalGames,
      scoreA: fmtN(ls.scoreA, 1, lang),
      scoreB: fmtN(ls.scoreB, 1, lang),
      elo: `${eloMain}${ls.eloCi95 != null ? ` ± ${fmtN(ls.eloCi95, 1, lang)}` : ''}`,
    });
    liveBox.append(dot, txt);
    containerEl.appendChild(liveBox);
  }

  // 2. Top Action Row: Import PGN + Export .md + Matchup Filter Pills
  const actionsRow = document.createElement('div');
  actionsRow.className = 'eng-elo-actions';

  const btnImp = document.createElement('button');
  btnImp.type = 'button';
  btnImp.id = 'btnEngEloImportPgn';
  btnImp.className = 'pill-btn is-active-cyan';
  btnImp.textContent = tr('engEloImportPgnBtn');
  btnImp.addEventListener('click', onImportPgnClick);

  const btnMd = document.createElement('button');
  btnMd.type = 'button';
  btnMd.id = 'btnEngEloExportMd';
  btnMd.className = 'pill-btn is-active-gold';
  btnMd.textContent = tr('engEloExportMdBtn');
  btnMd.disabled = entries.length === 0;
  btnMd.addEventListener('click', onExportMdClick);

  actionsRow.append(btnImp, btnMd);
  containerEl.appendChild(actionsRow);

  // Honest R4 Baseline Reference Note
  const note = document.createElement('div');
  note.className = 'eng-elo-r4-note';
  note.textContent = tr('engEloR4BaselineNote');
  containerEl.appendChild(note);

  if (!entries.length) {
    const empty = document.createElement('div');
    empty.className = 'inspector-empty';
    empty.textContent = tr('engEloEmpty');
    containerEl.appendChild(empty);
    return;
  }

  // Matchup filter pills if > 1 matchup recorded
  if (agg.matchupsAvailable.length > 1) {
    const mBar = document.createElement('div');
    mBar.className = 'choice-row';
    const opts = ['all', ...agg.matchupsAvailable];
    for (const opt of opts) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `pill-btn ${matchupFilter === opt ? 'is-active-green' : ''}`;
      b.textContent = opt === 'all' ? tr('engEloFilterAll') : opt;
      b.addEventListener('click', () => onSelectMatchup(opt));
      mBar.appendChild(b);
    }
    containerEl.appendChild(mBar);
  }

  // 3. Hero Cumulative Card (ΔElo ± 95% CI, LOS, Score, Pentanomial, Draw/Decisive rates)
  const hero = document.createElement('div');
  hero.className = 'eng-elo-hero';

  const heroHead = document.createElement('div');
  heroHead.className = 'eng-elo-hero-head';
  const mTitle = document.createElement('span');
  mTitle.className = 'eng-elo-matchup-title';
  mTitle.textContent = `${agg.activeMatchup} · ${tr('engEloCountsLine', {
    t: agg.tournamentsCount,
    g: agg.completedGames,
    p: agg.completedPairs,
  })}`;
  const eloBadge = document.createElement('span');
  const eloTone = agg.eloDiff > 0 ? 'is-pos' : (agg.eloDiff < 0 ? 'is-neg' : '');
  eloBadge.className = `eng-elo-big-badge ${eloTone}`.trim();
  eloBadge.textContent = `ΔElo ${fmtSigned(agg.eloDiff, 1, lang)}${agg.eloCi95 != null ? ` ± ${fmtN(agg.eloCi95, 1, lang)}` : ''}`;
  heroHead.append(mTitle, eloBadge);

  const pills = document.createElement('div');
  pills.className = 'ts-hero-pills';

  const mkPill = (text, cls = '') => {
    const sp = document.createElement('span');
    sp.className = `ts-pill ${cls}`.trim();
    sp.textContent = text;
    return sp;
  };
  pills.append(
    mkPill(`${fmtN(agg.scoreA, 1, lang)}–${fmtN(agg.scoreB, 1, lang)} (${fmtN(agg.pctA * 100, 1, lang)}${pctSuf})`),
    mkPill(`+${agg.winsA} =${agg.draws} -${agg.lossesA}`),
    mkPill(
      `LOS ${agg.losPct != null ? `${fmtN(agg.losPct, 1, lang)}${pctSuf}` : '—'}`,
      agg.losPct != null ? (agg.losPct >= 60 ? 'is-pos' : (agg.losPct <= 40 ? 'is-neg' : 'is-cyan')) : ''
    ),
    mkPill(`Ptnml [${agg.ptnml.join(',')}]`, 'is-cyan'),
    mkPill(`${tr('engEloDrawRate')} ${fmtN(agg.drawRatePct, 1, lang)}${pctSuf}`),
    mkPill(`${tr('engEloDecisiveRate')} ${fmtN(agg.decisivePairRatePct, 1, lang)}${pctSuf}`)
  );

  hero.append(heroHead, pills);
  containerEl.appendChild(hero);

  // 4. Compact SVG Trend Chart (Cumulative ΔElo ± 95% CI)
  const trendCard = document.createElement('div');
  trendCard.className = 'eng-elo-subcard';
  const trendK = document.createElement('span');
  trendK.className = 'ts-kicker';
  trendK.textContent = tr('engEloTrendHead');
  trendCard.appendChild(trendK);
  const svg = buildTrendSvg(agg.trendPoints, lang);
  if (svg) trendCard.appendChild(svg);
  containerEl.appendChild(trendCard);

  // 5. Quality & Engine Telemetry Table (ACPL, CAPS2 Accuracy %, Inacc/Mistake/Blunder, Depth, kN/s, Timeouts, CDB)
  const telCard = document.createElement('div');
  telCard.className = 'eng-elo-subcard';
  const telK = document.createElement('span');
  telK.className = 'ts-kicker';
  telK.textContent = tr('engEloTelemetryHead');
  telCard.appendChild(telK);

  const tA = agg.telemetry.sideA;
  const tB = agg.telemetry.sideB;
  const tbl = document.createElement('table');
  tbl.className = 'ts-table eng-elo-tel-table';
  const thead = document.createElement('thead');
  const hr = document.createElement('tr');
  const oppCol = String(agg.activeMatchup || '').includes(' vs ')
    ? `${String(agg.activeMatchup).split(' vs ')[1].trim()} (B)`
    : (isSl ? 'Nasprotnik (B)' : 'Opponent (B)');
  for (const h of [tr('engEloMetricCol'), '8zVC (A)', oppCol]) {
    const th = document.createElement('th');
    th.textContent = h;
    hr.appendChild(th);
  }
  thead.appendChild(hr);
  tbl.appendChild(thead);

  const tbody = document.createElement('tbody');
  const addTelRow = (label, vA, vB) => {
    const trEl = document.createElement('tr');
    for (const v of [label, vA, vB]) {
      const td = document.createElement('td');
      td.textContent = v;
      trEl.appendChild(td);
    }
    tbody.appendChild(trEl);
  };
  addTelRow(
    'ACPL (0–1000 cp)',
    tA.acpl != null ? fmtN(tA.acpl, 1, lang) : '—',
    tB.acpl != null ? fmtN(tB.acpl, 1, lang) : '—'
  );
  addTelRow(
    tr('engEloAccuracyRow'),
    tA.accuracyPct != null ? `${fmtN(tA.accuracyPct, 1, lang)}${pctSuf}` : '—',
    tB.accuracyPct != null ? `${fmtN(tB.accuracyPct, 1, lang)}${pctSuf}` : '—'
  );
  addTelRow(
    tr('engEloErrorsRow'),
    tA.evalMoves > 0 ? `${fmtN(tA.inaccPer100, 1, lang)} / ${fmtN(tA.mistakePer100, 1, lang)} / ${fmtN(tA.blunderPer100, 1, lang)}` : '—',
    tB.evalMoves > 0 ? `${fmtN(tB.inaccPer100, 1, lang)} / ${fmtN(tB.mistakePer100, 1, lang)} / ${fmtN(tB.blunderPer100, 1, lang)}` : '—'
  );
  addTelRow(
    tr('engEloDepthRow'),
    tA.avgDepth != null ? `${fmtN(tA.avgDepth, 1, lang)} / ${fmtN(tA.medDepth, 1, lang)}` : '—',
    tB.avgDepth != null ? `${fmtN(tB.avgDepth, 1, lang)} / ${fmtN(tB.medDepth, 1, lang)}` : '—'
  );
  addTelRow(
    'kN/s · ⏱ Flag',
    `${tA.avgKnps != null ? fmtN(tA.avgKnps, 0, lang) : '—'} · ${tA.timeouts}`,
    `${tB.avgKnps != null ? fmtN(tB.avgKnps, 0, lang) : '—'} · ${tB.timeouts}`
  );
  tbl.appendChild(tbody);
  telCard.appendChild(tbl);

  if (agg.cdb.trackedGames > 0) {
    const cdbLine = document.createElement('div');
    cdbLine.className = 'eng-elo-cdb-line';
    cdbLine.textContent = tr('engEloCdbSummary', {
      avg: fmtN(agg.cdb.avgMovesPerGame, 1, lang),
      share: agg.cdb.moveSharePct != null ? `${fmtN(agg.cdb.moveSharePct, 1, lang)}${pctSuf}` : '—',
      exit: agg.cdb.avgExitPly != null ? fmtN(agg.cdb.avgExitPly, 1, lang) : '—',
    });
    telCard.appendChild(cdbLine);
  } else if (tA.evalMoves === 0 && tB.evalMoves === 0) {
    const hNote = document.createElement('div');
    hNote.className = 'eng-elo-cdb-line';
    hNote.textContent = tr('engEloNoMoveCommentsHint');
    telCard.appendChild(hNote);
  }
  containerEl.appendChild(telCard);

  // 6. Collapsible Deep Breakdowns (Time Control, Backend, Color & B+/Č+, Length/Terminations, Top ECO)
  const detBreak = document.createElement('details');
  detBreak.className = 'eng-elo-details';
  const sumBreak = document.createElement('summary');
  sumBreak.className = 'eng-elo-summary';
  sumBreak.textContent = tr('engEloBreakdownsSummary');
  detBreak.appendChild(sumBreak);

  const bBody = document.createElement('div');
  bBody.className = 'eng-elo-details-body';

  const makeKv = (k, v) => {
    const row = document.createElement('div');
    row.className = 'ts-kv-row';
    const ke = document.createElement('span');
    ke.className = 'ts-kv-key';
    ke.textContent = k;
    const ve = document.createElement('span');
    ve.className = 'ts-kv-val';
    ve.textContent = v;
    row.append(ke, ve);
    return row;
  };

  // Time Controls & Backends
  const tcBox = document.createElement('div');
  tcBox.className = 'eng-elo-subcard';
  const tcHead = document.createElement('span');
  tcHead.className = 'ts-kicker';
  tcHead.textContent = tr('engEloByTcBackendHead');
  tcBox.appendChild(tcHead);
  for (const g of agg.byTimeControl) {
    tcBox.appendChild(makeKv(
      `⏱ ${g.label} (${g.games}g)`,
      `+${g.winsA}=${g.draws}-${g.lossesA} · ${fmtSigned(g.eloDiff, 1, lang)}`
    ));
  }
  for (const g of agg.byBackend) {
    tcBox.appendChild(makeKv(
      `⚙ ${g.label} (${g.games}g)`,
      `+${g.winsA}=${g.draws}-${g.lossesA} · ${fmtSigned(g.eloDiff, 1, lang)}`
    ));
  }
  bBody.appendChild(tcBox);

  // Color, B+/Č+ & Length/Terminations
  const colBox = document.createElement('div');
  colBox.className = 'eng-elo-subcard';
  const colHead = document.createElement('span');
  colHead.className = 'ts-kicker';
  colHead.textContent = tr('engEloColorLenHead');
  colBox.appendChild(colHead);
  const fmtWdl = (b) => {
    const tot = b.wins + b.draws + b.losses;
    if (!tot) return '—';
    const pct = ((b.wins + 0.5 * b.draws) * 100) / tot;
    return `+${b.wins}=${b.draws}-${b.losses} (${fmtN(pct, 1, lang)}${pctSuf})`;
  };
  colBox.append(
    makeKv(tr('tournStatsWhiteA', { side: '8zVC' }), fmtWdl(agg.byColor.aWhite)),
    makeKv(tr('tournStatsBlackA', { side: '8zVC' }), fmtWdl(agg.byColor.aBlack)),
    makeKv(tr('tournStatsWhiteAdvPairs'), fmtWdl(agg.byAdv.whiteAdv)),
    makeKv(tr('tournStatsBlackAdvPairs'), fmtWdl(agg.byAdv.blackAdv)),
    makeKv(
      isSl ? 'Dolžina (povp./med./min–maks)' : 'Length (avg/med/min–max)',
      agg.length.count
        ? `${fmtN(agg.length.avgMoves, 1, lang)} / ${fmtN(agg.length.medianMoves, 1, lang)} · ${agg.length.minMoves}–${agg.length.maxMoves}`
        : '—'
    )
  );
  // Terminations chips
  const tWrap = document.createElement('div');
  tWrap.className = 'ts-chips-wrap';
  const tLabels = [
    ['resign', tr('tournTermResign')],
    ['adjDraw', tr('tournTermAdjDraw')],
    ['checkmate', tr('tournTermMate')],
    ['threefold', tr('tournTermThreefold')],
    ['fiftyMove', tr('tournTermFifty')],
    ['timeout', tr('tournTermTimeout')],
    ['stalemate', tr('tournTermStalemate')],
    ['insufficient', tr('tournTermInsuff')],
    ['other', tr('tournTermOther')],
  ];
  for (const [k, lbl] of tLabels) {
    const c = agg.terminations[k] || 0;
    if (!c) continue;
    const ch = document.createElement('span');
    ch.className = 'ts-term-chip';
    ch.textContent = `${lbl}: ${c}`;
    tWrap.appendChild(ch);
  }
  if (tWrap.children.length) colBox.appendChild(tWrap);
  bBody.appendChild(colBox);

  // Top ECO Openings (>= 2 games)
  if (agg.topEcos.length) {
    const ecoBox = document.createElement('div');
    ecoBox.className = 'eng-elo-subcard';
    const ecoHead = document.createElement('span');
    ecoHead.className = 'ts-kicker';
    ecoHead.textContent = tr('engEloTopEcoHead');
    ecoBox.appendChild(ecoHead);
    for (const o of agg.topEcos) {
      ecoBox.appendChild(makeKv(
        `${o.eco} (${o.games}g)`,
        `+${o.winsA}=${o.draws}-${o.lossesA} · ${fmtN(o.pctA * 100, 1, lang)}${pctSuf} · ${fmtSigned(o.eloDiff, 0, lang)}`
      ));
    }
    bBody.appendChild(ecoBox);
  }

  detBreak.appendChild(bBody);
  containerEl.appendChild(detBreak);

  // 7. Recorded Tournaments History List (with per-entry delete ×)
  const histBox = document.createElement('div');
  histBox.className = 'eng-elo-subcard';
  const histK = document.createElement('span');
  histK.className = 'ts-kicker';
  histK.textContent = tr('engEloHistoryHead', { n: entries.length });
  histBox.appendChild(histK);

  const histList = document.createElement('div');
  histList.className = 'eng-elo-history-list';
  for (const e of entries) {
    const row = document.createElement('div');
    row.className = 'eng-elo-history-row';

    const info = document.createElement('div');
    info.className = 'eng-elo-history-info';
    const topL = document.createElement('div');
    topL.className = 'eng-elo-history-top';
    const tagTxt = e.status === 'partial' ? ` [${tr('engEloPartialTag')}]` : '';
    const srcTxt = e.source === 'pgn' ? ' · PGN' : '';
    topL.textContent = `${e.date} · ${e.playerALabel} vs ${e.playerBLabel} (${e.timeControlLabel})${tagTxt}${srcTxt}`;

    const subL = document.createElement('div');
    subL.className = 'eng-elo-history-sub';
    const eStr = `${fmtSigned(e.eloDiff, 1, lang)}${e.eloCi95 != null ? ` ± ${fmtN(e.eloCi95, 1, lang)}` : ''}`;
    const losStr = e.losPct != null ? `${fmtN(e.losPct, 1, lang)}${pctSuf}` : '—';
    subL.textContent = `${e.completedGames}g (${e.completedPairs}p) · ${fmtN(e.scoreA, 1, lang)}–${fmtN(e.scoreB, 1, lang)} · ΔElo ${eStr} · LOS ${losStr}`;
    info.append(topL, subL);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'tourn-btn is-red';
    delBtn.textContent = '×';
    delBtn.title = tr('engEloDeleteEntryTitle');
    delBtn.addEventListener('click', () => onDeleteEntry(e.id || e.fingerprint));

    row.append(info, delBtn);
    histList.appendChild(row);
  }
  histBox.appendChild(histList);
  containerEl.appendChild(histBox);
}
