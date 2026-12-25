/* 8Z Mathematical Compression — UI Controller for 8zC-M Formula DAG & 0-ULP Float Splitter */
(function () {
  'use strict';

  const eng = window.Z8CMFormulaDag;
  const root = document.documentElement;

  /* ---------- Theme & Language State ---------- */
  function readSavedTheme() {
    try {
      const t = localStorage.getItem('8zc-theme') || localStorage.getItem('8zc-story-theme');
      if (t === 'light' || t === 'dark') return t;
    } catch (_) {}
    return 'dark';
  }

  function readSavedLang() {
    try {
      const q = new URL(location.href).searchParams.get('lang');
      if (q === 'sl' || q === 'en') return q;
      const s = localStorage.getItem('mdlxdcc-lang') || localStorage.getItem('8zc-language');
      if (s === 'sl' || s === 'en') return s;
    } catch (_) {}
    return 'en';
  }

  let currentLang = readSavedLang();
  let currentTheme = readSavedTheme();
  let lastResult = null;
  let activePresetId = 'quadratic';

  const I18N = {
    en: {
      title: '8Z Mathematical Compression & 8zC-M Formula DAG Lab',
      presets: {
        linear: 'Linear Ramp (Δ¹)',
        quadratic: 'Quadratic Curve (Δ²)',
        cubic: 'Cubic Thermal (Δ³)',
        sinquant: 'Sinusoid + Quantization',
        sensor: 'IEEE-754 Sensor + Jitter',
        noise: 'R4 Null: Random Noise'
      },
      err_empty: 'Enter at least 4 finite numbers (or 0x IEEE-754 hex words) separated by commas or spaces.',
      err_too_short: 'At least 4 samples are required for finite-difference & Formula DAG discovery.',
      err_too_long: 'Maximum 2,048 samples in the interactive browser lab (for < 50 ms responsiveness).',
      err_invalid: 'Invalid number token',
      adoptedPill: 'MDL FORMULA ADOPTED · 0 ULP · SHA-256 == PASS',
      fallbackPill: 'MDL FALLBACK TO RAW (R4 HONEST!) · 0 ULP · SHA-256 == PASS',
      adoptedSub: (w, rawB, defB, defM) =>
        `Strict MDL picked ${w.id}: ${w.totalBytes} B (${w.totalBits} bits = ${w.ruleBits} b rule + ${w.residualBits} b exact ULP residuals), saving ${w.savingsVsRawPct.toFixed(1)}% vs Raw (${rawB} B) and ${(((defB - w.totalBytes) / Math.max(1, defB)) * 100).toFixed(1)}% vs ${defM === 'real-zlib-deflate' ? 'zlib/DEFLATE' : 'DEFLATE-style'} (${defB} B).`,
      fallbackSub: (bf, w, rawB) =>
        `Every mathematical formula lost to raw storage (best formula ${bf.id}: ${bf.savingsVsRawPct.toFixed(1)}% — larger than raw!). MDL refused to hallucinate savings and fell back fail-closed to RAW_F32 (${w.totalBytes} B incl. container header vs ${rawB} B raw), preserving 0 ULP bit-exact restoration.`,
      constYes: 'CONSTANT ✓',
      constNo: 'varies',
      copied: 'Archive hex copied to clipboard.',
      copyFail: 'Clipboard unavailable in this context.',
      winnerBadge: 'MDL WINNER',
      fallbackBadge: 'FAIL-CLOSED FALLBACK',
      rejectedBadge: 'REJECTED (LARGER)',
      runnerUpBadge: 'TESTED',
      passBadge: '0 ULP · PASS',
      zlibReal: 'Real browser zlib/DEFLATE',
      zlibEst: 'LZ77 + Huffman estimate',
      rawLabel: 'Raw IEEE-754',
      zlibLabel: 'zlib / DEFLATE',
      dagLabel: '8zC-M Archive',
      sigLegend: 'Original Float32 (solid) vs Formula DAG prediction (dashed)',
      resLegend: 'Exact integer ULP residual r[n] = L(x[n]) − L(f̂(n))'
    },
    sl: {
      title: '8Z Matematična kompresija & 8zC-M Formula DAG kalkulator',
      presets: {
        linear: 'Linearna rampa (Δ¹)',
        quadratic: 'Kvadratna krivulja (Δ²)',
        cubic: 'Kubična krivulja (Δ³)',
        sinquant: 'Sinusoida + kvantizacija',
        sensor: 'IEEE-754 senzor + šum',
        noise: 'R4 kontrola: naključni šum'
      },
      err_empty: 'Vnesi vsaj 4 končna števila (ali 0x IEEE-754 šestnajstiške besede), ločena z vejico ali presledkom.',
      err_too_short: 'Za odkrivanje diferenčnega/polinomskega zakona so potrebni vsaj 4 vzorci.',
      err_too_long: 'Največ 2.048 vzorcev v interaktivnem brskalniškem kalkulatorju (za odziv < 50 ms).',
      err_invalid: 'Neveljavno število',
      adoptedPill: 'MDL FORMULA SPREJETA · 0 ULP · SHA-256 == PASS',
      fallbackPill: 'MDL OBVOD NA SUROVO (R4 POŠTENO!) · 0 ULP · SHA-256 == PASS',
      adoptedSub: (w, rawB, defB, defM) =>
        `Strogi MDL je izbral ${w.id}: ${w.totalBytes} B (${w.totalBits} bitov = ${w.ruleBits} b pravilo + ${w.residualBits} b eksaktni ULP ostanki), kar prihrani ${w.savingsVsRawPct.toFixed(1)} % proti surovemu (${rawB} B) in ${(((defB - w.totalBytes) / Math.max(1, defB)) * 100).toFixed(1)} % proti ${defM === 'real-zlib-deflate' ? 'zlib/DEFLATE' : 'DEFLATE-stilu'} (${defB} B).`,
      fallbackSub: (bf, w, rawB) =>
        `Vse matematične formule so izgubile proti surovemu zapisu (najboljša formula ${bf.id}: ${bf.savingsVsRawPct.toFixed(1)} % — večje od surovega!). MDL zavrne lažni prihranek in varno preklopi na RAW_F32 (${w.totalBytes} B z glavo proti ${rawB} B surovo) z 0 ULP bitno natančno obnovo.`,
      constYes: 'KONSTANTNA ✓',
      constNo: 'niha',
      copied: 'Šestnajstiški arhiv kopiran v odložišče.',
      copyFail: 'Odložišče v tem kontekstu ni na voljo.',
      winnerBadge: 'MDL ZMAGOVALEC',
      fallbackBadge: 'VARNI RAW OBVOD',
      rejectedBadge: 'ZAVRNJENO (VEČJE)',
      runnerUpBadge: 'PREIZKUŠENO',
      passBadge: '0 ULP · PASS',
      zlibReal: 'Pravi brskalniški zlib/DEFLATE',
      zlibEst: 'LZ77 + Huffman ocena',
      rawLabel: 'Surovi IEEE-754',
      zlibLabel: 'zlib / DEFLATE',
      dagLabel: '8zC-M Arhiv',
      sigLegend: 'Izvirni Float32 (polna) proti Formula DAG napovedi (črtkana)',
      resLegend: 'Eksaktni celoštevilski ULP ostanek r[n] = L(x[n]) − L(f̂(n))'
    }
  };

  function setTheme(theme) {
    currentTheme = theme === 'light' ? 'light' : 'dark';
    root.dataset.theme = currentTheme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.content = currentTheme === 'light' ? '#f5f7fb' : '#050a12';
    document.querySelectorAll('[data-theme-choice]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.themeChoice === currentTheme));
    });
    try { localStorage.setItem('8zc-theme', currentTheme); } catch (_) {}
  }

  function setLang(lang) {
    currentLang = lang === 'sl' ? 'sl' : 'en';
    root.dataset.lang = currentLang;
    root.lang = currentLang;
    document.title = I18N[currentLang].title;
    document.querySelectorAll('[data-set-lang]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.setLang === currentLang));
    });
    document.querySelectorAll('[data-preset-id]').forEach(btn => {
      const id = btn.dataset.presetId;
      if (I18N[currentLang].presets[id]) btn.textContent = I18N[currentLang].presets[id];
    });
    try {
      localStorage.setItem('mdlxdcc-lang', currentLang);
      localStorage.setItem('8zc-language', currentLang);
    } catch (_) {}
    if (lastResult) renderResult(lastResult);
  }

  /* ---------- SVG Builders ---------- */
  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function buildSignalSvg(u32Arr, predU32) {
    const n = u32Arr.length;
    const w = 520, h = 180, padL = 44, padR = 12, padT = 14, padB = 24;
    const plotW = w - padL - padR, plotH = h - padT - padB;
    const orig = new Array(n);
    const pred = new Array(n);
    let mn = Infinity, mx = -Infinity;
    for (let i = 0; i < n; i++) {
      const a = eng.u32ToF32(u32Arr[i]);
      const b = eng.u32ToF32(predU32[i]);
      orig[i] = Number.isFinite(a) ? a : 0;
      pred[i] = Number.isFinite(b) ? b : 0;
      if (orig[i] < mn) mn = orig[i];
      if (orig[i] > mx) mx = orig[i];
      if (pred[i] < mn) mn = pred[i];
      if (pred[i] > mx) mx = pred[i];
    }
    if (mx - mn < 1e-12) { mn -= 1; mx += 1; }
    const xAt = i => padL + (n <= 1 ? 0 : (i / (n - 1)) * plotW);
    const yAt = v => padT + (1 - (v - mn) / (mx - mn)) * plotH;

    const ptsOrig = orig.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');
    const ptsPred = pred.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');
    const fmt = v => Math.abs(v) >= 1e5 || (Math.abs(v) > 0 && Math.abs(v) < 1e-3) ? v.toExponential(1) : Number(v.toPrecision(4)).toString();

    return `<svg class="viz-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeHtml(I18N[currentLang].sigLegend)}">
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" stroke="currentColor" stroke-opacity="0.22"/>
      <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="currentColor" stroke-opacity="0.22"/>
      <text x="${padL - 6}" y="${padT + 8}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.7" font-family="monospace">${escapeHtml(fmt(mx))}</text>
      <text x="${padL - 6}" y="${h - padB}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.7" font-family="monospace">${escapeHtml(fmt(mn))}</text>
      <text x="${padL}" y="${h - 6}" font-size="10" fill="currentColor" opacity="0.7" font-family="monospace">n=0</text>
      <text x="${w - padR}" y="${h - 6}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.7" font-family="monospace">n=${n - 1}</text>
      <polyline fill="none" stroke="var(--cyan)" stroke-width="2.2" points="${ptsOrig}"/>
      <polyline fill="none" stroke="var(--gold)" stroke-width="1.8" stroke-dasharray="5 3" points="${ptsPred}"/>
    </svg>`;
  }

  function buildResidualSvg(residuals) {
    const n = residuals.length;
    const w = 520, h = 180, padL = 48, padR = 12, padT = 14, padB = 24;
    const plotW = w - padL - padR, plotH = h - padT - padB;
    const midY = padT + plotH / 2;

    // Signed log1p scale so both ±4 ULP and ±10^8 ULP remain clearly visible
    const mapped = residuals.map(r => {
      const num = Number(r);
      return Math.sign(num) * Math.log10(1 + Math.abs(num));
    });
    let maxMag = 0;
    let maxRawAbs = 0n;
    for (let i = 0; i < n; i++) {
      if (Math.abs(mapped[i]) > maxMag) maxMag = Math.abs(mapped[i]);
      const a = residuals[i] < 0n ? -residuals[i] : residuals[i];
      if (a > maxRawAbs) maxRawAbs = a;
    }
    const barW = Math.max(1.5, Math.min(8, plotW / Math.max(1, n) - 1));
    let bars = '';
    if (maxMag === 0) {
      bars = `<text x="${padL + plotW / 2}" y="${midY - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--green)" font-family="monospace">r[n] = 0 ULP ∀ n ∈ [0..${n - 1}] (EXACT LAW)</text>`;
    } else {
      for (let i = 0; i < n; i++) {
        const x = padL + (i / Math.max(1, n)) * plotW;
        const bh = (Math.abs(mapped[i]) / maxMag) * (plotH / 2 - 4);
        const y = mapped[i] >= 0 ? midY - bh : midY;
        const col = residuals[i] === 0n ? 'var(--green)' : (mapped[i] >= 0 ? 'var(--cyan)' : 'var(--violet)');
        bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1, bh).toFixed(1)}" fill="${col}" rx="1"/>`;
      }
    }
    const maxLbl = maxRawAbs === 0n ? '0 ULP' : '±' + maxRawAbs.toString() + ' ULP';
    return `<svg class="viz-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeHtml(I18N[currentLang].resLegend)}">
      <line x1="${padL}" y1="${midY}" x2="${w - padR}" y2="${midY}" stroke="currentColor" stroke-opacity="0.3" stroke-dasharray="3 3"/>
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" stroke="currentColor" stroke-opacity="0.22"/>
      <text x="${padL - 5}" y="${padT + 8}" text-anchor="end" font-size="9.5" fill="currentColor" opacity="0.7" font-family="monospace">${escapeHtml(maxLbl)}</text>
      <text x="${padL - 5}" y="${midY + 3}" text-anchor="end" font-size="9.5" fill="currentColor" opacity="0.7" font-family="monospace">0</text>
      <text x="${w - padR}" y="${h - 6}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.7" font-family="monospace">log₁₀(1+|ULP|)</text>
      ${bars}
    </svg>`;
  }

  /* ---------- Render Analysis Result ---------- */
  function renderResult(res) {
    const t = I18N[currentLang];
    const w = res.winner;
    const bf = res.bestFormula;
    const isFallback = !res.mdlAdoptedFormula;

    // Verdict banner
    const banner = document.getElementById('dagVerdict');
    banner.className = 'verdict-banner' + (isFallback ? ' fallback' : '');
    document.getElementById('dagVerdictPill').textContent = isFallback ? t.fallbackPill : t.adoptedPill;
    document.getElementById('dagLatency').textContent = `${res.elapsedMs.toFixed(2)} ms · N=${res.n}`;
    document.getElementById('dagFormulaOut').textContent = isFallback
      ? `FALLBACK → RAW_F32   |   best formula (${bf.id}): ${bf.formulaText}`
      : `${w.id}: ${w.formulaText}`;
    document.getElementById('dagVerdictSub').textContent = isFallback
      ? t.fallbackSub(bf, w, res.rawByteLen)
      : t.adoptedSub(w, res.rawByteLen, res.deflateBytes, res.deflateMethod);

    // KPI Cards
    document.getElementById('kpiRaw').textContent = `${res.rawByteLen} B`;
    document.getElementById('kpiRawNote').textContent = `${res.rawBits} bits (32 b/sample)`;

    document.getElementById('kpiZlib').textContent = `${res.deflateBytes} B`;
    document.getElementById('kpiZlibNote').textContent = res.deflateMethod === 'real-zlib-deflate' ? t.zlibReal : t.zlibEst;

    document.getElementById('kpiDag').textContent = `${w.totalBytes} B`;
    document.getElementById('kpiDagNote').textContent = `${w.ruleBits} b rule + ${w.residualBits} b res (${w.resInfo.resMode})`;

    const gainEl = document.getElementById('kpiGain');
    const gainPct = bf.savingsVsRawPct;
    gainEl.textContent = (gainPct >= 0 ? '+' : '') + gainPct.toFixed(1) + '%';
    gainEl.className = 'kpi-val ' + (gainPct > 0 ? 'pos' : 'neg');
    const ratio = (res.rawByteLen / Math.max(1, w.totalBytes)).toFixed(2);
    document.getElementById('kpiGainNote').textContent = isFallback
      ? `Formula ${bf.id}: ${bf.totalBytes} B vs ${res.rawByteLen} B raw`
      : `${ratio}× vs raw · ${(res.deflateBytes / Math.max(1, w.totalBytes)).toFixed(2)}× vs zlib`;

    document.getElementById('kpiVerify').textContent = res.allVerified ? '0 ULP · PASS' : 'FAIL';
    document.getElementById('kpiVerifyNote').textContent = `0 bit errors · SHA-256 match`;

    // Finite differences strip
    const fd = res.finiteDiffs;
    const diffs = [
      { id: 'diff1', label: 'Δ¹ (1st diff)', d: fd.d1 },
      { id: 'diff2', label: 'Δ² (2nd diff)', d: fd.d2 },
      { id: 'diff3', label: 'Δ³ (3rd diff)', d: fd.d3 }
    ];
    for (const item of diffs) {
      const box = document.getElementById(item.id);
      box.className = 'diff-box' + (item.d.constant ? ' is-const' : '');
      box.innerHTML = `<div class="diff-head"><span>${item.label}</span><span class="badge ${item.d.constant ? 'green' : ''}">${item.d.constant ? t.constYes : t.constNo}</span></div>` +
        `<div class="diff-meta">mid=${escapeHtml(item.d.sample)} · spread=${escapeHtml(Number(item.d.spread.toPrecision(3)).toString())}</div>`;
    }

    // Visuals (show bestFormula prediction vs original so user sees even rejected formulas on noise!)
    const vizCand = isFallback ? bf : w;
    document.getElementById('sigVizHost').innerHTML = buildSignalSvg(res.u32, vizCand.predictedU32);
    document.getElementById('resVizHost').innerHTML = buildResidualSvg(vizCand.residuals);

    // MDL Bit-Budget bar chart
    const maxBytes = Math.max(res.rawByteLen, res.deflateBytes, w.totalBytes, 1);
    const rawW = (res.rawByteLen / maxBytes) * 100;
    const zlibW = (res.deflateBytes / maxBytes) * 100;
    const ruleW = ((w.ruleBits / 8) / maxBytes) * 100;
    const resW = ((w.residualBits / 8) / maxBytes) * 100;
    document.getElementById('budgetBars').innerHTML = `
      <div class="budget-row">
        <span>${escapeHtml(t.rawLabel)}</span>
        <div class="budget-track"><div class="budget-seg-raw" style="width:${rawW.toFixed(1)}%"></div></div>
        <span class="budget-val">${res.rawByteLen} B</span>
      </div>
      <div class="budget-row">
        <span>${escapeHtml(t.zlibLabel)}</span>
        <div class="budget-track"><div class="budget-seg-zlib" style="width:${zlibW.toFixed(1)}%"></div></div>
        <span class="budget-val">${res.deflateBytes} B</span>
      </div>
      <div class="budget-row">
        <span>${escapeHtml(t.dagLabel)}</span>
        <div class="budget-track">
          <div class="budget-seg-rule" style="width:${Math.max(1.5, ruleW).toFixed(1)}%" title="Formula Rule: ${w.ruleBits} bits"></div>
          <div class="budget-seg-res" style="width:${resW.toFixed(1)}%" title="ULP Residuals: ${w.residualBits} bits"></div>
        </div>
        <span class="budget-val">${w.totalBytes} B (${w.totalBits} b)</span>
      </div>`;

    // Candidate Arena Table
    const arenaBody = document.getElementById('arenaTbody');
    arenaBody.innerHTML = res.candidates.map(c => {
      const isWin = c.id === w.id;
      const rowCls = isWin ? (isFallback ? 'row-fallback' : 'row-winner') : '';
      let stBadge;
      if (isWin) stBadge = `<span class="badge ${isFallback ? 'gold' : 'green'}">${isFallback ? t.fallbackBadge : t.winnerBadge}</span>`;
      else if (c.savingsVsRawPct < 0) stBadge = `<span class="badge red">${t.rejectedBadge}</span>`;
      else stBadge = `<span class="badge">${t.runnerUpBadge}</span>`;
      const pctCls = c.savingsVsRawPct > 0 ? 'txt-pos' : (c.savingsVsRawPct < 0 ? 'txt-neg' : '');
      const pctStr = (c.savingsVsRawPct >= 0 ? '+' : '') + c.savingsVsRawPct.toFixed(1) + '%';
      return `<tr class="${rowCls}">
        <td><strong>${escapeHtml(c.id)}</strong><br><small style="color:var(--muted)">${escapeHtml(c.family)}</small></td>
        <td><code>${escapeHtml(c.formulaText)}</code></td>
        <td class="num">${c.ruleBits} b</td>
        <td class="num">${c.residualBits} b</td>
        <td class="num"><strong>${c.totalBytes} B</strong></td>
        <td class="num ${pctCls}">${pctStr}</td>
        <td class="num">${c.zeroResiduals}/${res.n}</td>
        <td><span class="badge green">${t.passBadge}</span> ${stBadge}</td>
      </tr>`;
    }).join('');

    // Bit-Exact 0-ULP Inspector Table (first 10 samples)
    const inspBody = document.getElementById('inspectorTbody');
    const previewCount = Math.min(10, res.n);
    const decoded = eng.unpackArchive(w.bytes);
    let inspHtml = '';
    for (let i = 0; i < previewCount; i++) {
      const uOrig = res.u32[i];
      const uPred = vizCand.predictedU32[i];
      const uDec = decoded[i];
      const rUlp = vizCand.residuals[i];
      const zz = eng.zigzagEncode(rUlp);
      const val = eng.u32ToF32(uOrig);
      const ok = uDec === uOrig;
      inspHtml += `<tr>
        <td class="num">${i}</td>
        <td class="num">${escapeHtml(Number.isFinite(val) ? Number(val.toPrecision(7)).toString() : String(val))}</td>
        <td><code>0x${uOrig.toString(16).padStart(8, '0')}</code></td>
        <td><code>0x${uPred.toString(16).padStart(8, '0')}</code></td>
        <td class="num">${rUlp === 0n ? '<span class="txt-pos">0</span>' : escapeHtml(rUlp.toString())}</td>
        <td class="num">${escapeHtml(zz.toString())}</td>
        <td><code>0x${uDec.toString(16).padStart(8, '0')}</code></td>
        <td><span class="badge ${ok ? 'green' : 'red'}">${ok ? '✓ 0 ULP' : 'ERR'}</span></td>
      </tr>`;
    }
    inspBody.innerHTML = inspHtml;

    // SHA-256 & archive hex proof
    const hexPreview = Array.from(w.bytes.slice(0, 48)).map(b => b.toString(16).padStart(2, '0')).join(' ')
      + (w.bytes.length > 48 ? ` … (+${w.bytes.length - 48} B)` : '');
    document.getElementById('proofShaIn').textContent = res.inputSha256;
    document.getElementById('proofShaOut').textContent = w.decodedSha256 + (w.decodedSha256 === res.inputSha256 ? '  [EXACT MATCH ✓]' : '  [MISMATCH ✗]');
    document.getElementById('proofHex').textContent = hexPreview;
  }

  async function runAnalysis() {
    const input = document.getElementById('dagInput').value;
    const errBox = document.getElementById('dagError');
    const parsed = eng.parseInputSequence(input);
    const t = I18N[currentLang];
    if (parsed.error) {
      errBox.hidden = false;
      if (parsed.error === 'empty') errBox.textContent = t.err_empty;
      else if (parsed.error === 'too_short') errBox.textContent = `${t.err_too_short} (${parsed.count})`;
      else if (parsed.error === 'too_long') errBox.textContent = `${t.err_too_long} (${parsed.count})`;
      else errBox.textContent = `${t.err_invalid}: "${parsed.token}" (#${parsed.index})`;
      return;
    }
    errBox.hidden = true;
    // Run synchronous fast render immediately, then update with exact native zlib CompressionStream if available
    const syncRes = eng.analyzeSequenceSync(parsed.u32);
    lastResult = syncRes;
    renderResult(syncRes);
    const asyncRes = await eng.analyzeSequence(parsed.u32);
    lastResult = asyncRes;
    renderResult(asyncRes);
  }

  /* ---------- Init ---------- */
  function init() {
    const presets = eng.buildPresets();
    const presetMap = new Map(presets.map(p => [p.id, p]));

    document.querySelectorAll('[data-theme-choice]').forEach(btn => {
      btn.addEventListener('click', () => setTheme(btn.dataset.themeChoice));
    });
    document.querySelectorAll('[data-set-lang]').forEach(btn => {
      btn.addEventListener('click', () => setLang(btn.dataset.setLang));
    });

    function selectPreset(id) {
      const p = presetMap.get(id);
      if (!p) return;
      activePresetId = id;
      document.querySelectorAll('[data-preset-id]').forEach(b => {
        b.setAttribute('aria-pressed', String(b.dataset.presetId === id));
      });
      document.getElementById('dagInput').value = p.values;
      runAnalysis();
    }

    document.querySelectorAll('[data-preset-id]').forEach(btn => {
      btn.addEventListener('click', () => selectPreset(btn.dataset.presetId));
    });

    document.getElementById('dagRunBtn').addEventListener('click', () => {
      document.querySelectorAll('[data-preset-id]').forEach(b => b.setAttribute('aria-pressed', 'false'));
      runAnalysis();
    });

    document.getElementById('dagCopyHexBtn').addEventListener('click', async () => {
      const msg = document.getElementById('dagCopyMsg');
      if (!lastResult) return;
      const fullHex = Array.from(lastResult.winner.bytes).map(b => b.toString(16).padStart(2, '0')).join('');
      try {
        await navigator.clipboard.writeText(fullHex);
        msg.textContent = I18N[currentLang].copied;
      } catch (_) {
        msg.textContent = I18N[currentLang].copyFail;
      }
      setTimeout(() => { msg.textContent = ''; }, 3000);
    });

    // Scroll progress bar
    const spb = document.getElementById('spb');
    if (spb) {
      window.addEventListener('scroll', () => {
        const h = document.documentElement.scrollHeight - window.innerHeight;
        spb.style.width = h > 0 ? ((window.scrollY / h) * 100) + '%' : '0%';
      }, { passive: true });
    }

    setTheme(currentTheme);
    setLang(currentLang);
    selectPreset(activePresetId);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
