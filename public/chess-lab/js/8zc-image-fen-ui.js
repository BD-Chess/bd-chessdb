/* ChessBest Lab — Interactive Two-Stage Chessboard Image -> FEN Studio (LAB/STAGE)
 * Stage 1: Instant deterministic Canvas-CV (< 40 ms, 0% GPU, 100% offline capable)
 *          with interactive 4-corner homography handles, orientation, turn, KQkq castling,
 *          and click-to-edit 8x8 board highlighting low-confidence squares in bright orange.
 * Stage 2: Optional high-accuracy Gemini Vision cross-check via /.netlify/functions/chess-lab-gemini
 *          (server-side GEMINI_API_CHESS only, zero secrets in client code) with clean offline fallback.
 * SPDX-License-Identifier: MIT
 */
(function (root) {
  'use strict';

  const STRINGS = {
    en: {
      dialogTitle: '📷 Image → Exact FEN',
      close: 'Close',
      pickFile: '📷 Choose image (PNG / JPG / WebP)',
      pasteImg: '📋 Paste image (Ctrl+V)',
      dropHint: 'Drop a chessboard screenshot or photo here, choose a file, or press Ctrl+V.',
      cornerHead: '1 · BOARD 8×8 GRID & 4 CORNERS',
      autoCorners: '↺ Auto-detect',
      fullCorners: '⊡ Full image',
      cornerHelp: 'Drag any of the 4 cyan handles (TL, TR, BR, BL) to adjust the board corners.',
      editorHead: '2 · DETECTED POSITION EDITOR (CLICK SQUARE TO EDIT)',
      resetImg: '↺ Re-read',
      clearBoard: '⌫ Clear',
      toolCycle: '↻ Cycle',
      toolCycleHint: 'Click a square to cycle top candidates; right-click clears square',
      toolEmpty: 'Empty',
      lowConfHint: 'low confidence — click to confirm or fix',
      lowConfBanner: '⚠ {n} square(s) with lower confidence (orange border) — click a square to verify or fix.',
      highConfBanner: '✓ All 64 squares detected with high confidence.',
      modeIdle: 'Ready · Local deterministic CV + optional Vision OCR',
      badgeLocalCv: '● Local deterministic CV (0% GPU · offline ready)',
      badgeVisionExact: '✦ Gemini Vision + CV: 64/64 squares matched ✓',
      badgeVisionMerged: '✦ Gemini Vision merged ({n} difference(s) highlighted in orange)',
      badgeVisionFallback: '● Local deterministic CV active (Vision server unavailable / offline)',
      visionBtn: '✦ Verify with Vision AI',
      visionRunning: '✦ Vision AI reading…',
      orientLabel: 'BOARD ORIENTATION',
      orientWhite: '⬇ White at bottom',
      orientBlack: '⬆ Black at bottom',
      turnLabel: 'SIDE TO MOVE',
      turnWhite: '○ White (w)',
      turnBlack: '● Black (b)',
      castlingLabel: 'CASTLING RIGHTS (KQkq)',
      castleK: 'White O-O (K)',
      castleQ: 'White O-O-O (Q)',
      castlek: 'Black O-O (k)',
      castleq: 'Black O-O-O (q)',
      fenLabel: 'EXACT FEN',
      copyFen: 'Copy FEN',
      copied: 'Copied!',
      valOk: '✓ Legal chess position — ready for analysis',
      valMissingWK: 'Missing White King',
      valMissingBK: 'Missing Black King',
      valMultiWK: 'More than 1 White King',
      valMultiBK: 'More than 1 Black King',
      valKingsAdj: 'Kings cannot touch',
      valPawnRank: 'Pawn on 1st or 8th rank',
      valOppInCheck: 'Side not to move cannot already be in check',
      applyBtn: '✓ Load FEN for Analysis',
      errInvalidImage: 'Could not decode image file. Use PNG, JPG, or WebP.',
      errClipboardNoImg: 'No image found on clipboard. Copy a screenshot and press Ctrl+V.',
    },
    sl: {
      dialogTitle: '📷 Slika → Točen FEN',
      close: 'Zapri',
      pickFile: '📷 Izberi sliko (PNG / JPG / WebP)',
      pasteImg: '📋 Prilepi sliko (Ctrl+V)',
      dropHint: 'Povleci posnetek ali fotografijo šahovnice sem, izberi datoteko ali pritisni Ctrl+V.',
      cornerHead: '1 · MREŽA 8×8 IN 4 VOGALI ŠAHOVNICE',
      autoCorners: '↺ Samodejno zaznaj',
      fullCorners: '⊡ Celotna slika',
      cornerHelp: 'Povleci kateregakoli od 4 modrih ročajev (TL, TR, BR, BL) za poravnavo vogalov.',
      editorHead: '2 · UREJEVALNIK ZAZNANEGA POLOŽAJA (KLIK POPRAVI)',
      resetImg: '↺ Ponovno preberi',
      clearBoard: '⌫ Izprazni',
      toolCycle: '↻ Cikel',
      toolCycleHint: 'Klik na polje kroži med najverjetnejšimi figurami; desni klik izprazni polje',
      toolEmpty: 'Prazno',
      lowConfHint: 'nižja gotovost — klikni za potrditev ali popravek',
      lowConfBanner: '⚠ {n} polj z nižjo gotovostjo (oranžni rob) — klikni polje za potrditev ali popravek.',
      highConfBanner: '✓ Vseh 64 polj zaznanih z visoko gotovostjo.',
      modeIdle: 'Pripravljeno · Lokalni deterministični CV + izbirni Vision OCR',
      badgeLocalCv: '● Lokalni deterministični CV (0 % GPU · deluje brez povezave)',
      badgeVisionExact: '✦ Gemini Vision + CV: 64/64 polj potrjeno ✓',
      badgeVisionMerged: '✦ Gemini Vision združen ({n} razhajanj označenih z oranžnim robom)',
      badgeVisionFallback: '● Lokalni deterministični CV aktiven (Vision strežnik ni dosegljiv / brez povezave)',
      visionBtn: '✦ Preveri z Vision AI',
      visionRunning: '✦ Vision AI bere…',
      orientLabel: 'ORIENTACIJA ŠAHOVNICE',
      orientWhite: '⬇ Beli spodaj',
      orientBlack: '⬆ Črni spodaj',
      turnLabel: 'NA POTEZI',
      turnWhite: '○ Beli (w)',
      turnBlack: '● Črni (b)',
      castlingLabel: 'ROŠADE (KQkq)',
      castleK: 'Beli O-O (K)',
      castleQ: 'Beli O-O-O (Q)',
      castlek: 'Črni O-O (k)',
      castleq: 'Črni O-O-O (q)',
      fenLabel: 'TOČEN FEN ZAPIS',
      copyFen: 'Kopiraj FEN',
      copied: 'Kopirano!',
      valOk: '✓ Veljaven šahovski položaj — pripravljen za analizo',
      valMissingWK: 'Manjka beli kralj',
      valMissingBK: 'Manjka črni kralj',
      valMultiWK: 'Več kot 1 beli kralj',
      valMultiBK: 'Več kot 1 črni kralj',
      valKingsAdj: 'Kralja se ne smeta dotikati',
      valPawnRank: 'Kmet na 1. ali 8. vrsti',
      valOppInCheck: 'Kralj strani, ki ni na potezi, ne sme biti v šahu',
      applyBtn: '✓ Naloži FEN v analizo',
      errInvalidImage: 'Slike ni bilo mogoče prebrati. Uporabi PNG, JPG ali WebP.',
      errClipboardNoImg: 'V odložišču ni slike. Kopiraj posnetek zaslona in pritisni Ctrl+V.',
    },
  };

  const PALETTE_ITEMS = [
    { id: 'cycle', piece: null },
    { id: 'empty', piece: '.' },
    { id: 'wK', piece: 'K' },
    { id: 'wQ', piece: 'Q' },
    { id: 'wR', piece: 'R' },
    { id: 'wB', piece: 'B' },
    { id: 'wN', piece: 'N' },
    { id: 'wP', piece: 'P' },
    { id: 'bK', piece: 'k' },
    { id: 'bQ', piece: 'q' },
    { id: 'bR', piece: 'r' },
    { id: 'bB', piece: 'b' },
    { id: 'bN', piece: 'n' },
    { id: 'bP', piece: 'p' },
  ];

  const ALL_CYCLE_ORDER = ['.', 'P', 'N', 'B', 'R', 'Q', 'K', 'p', 'n', 'b', 'r', 'q', 'k'];

  function pieceImgSrc(piece) {
    const color = piece === piece.toUpperCase() ? 'w' : 'b';
    return `img/chesspieces/wikipedia/${color}${piece.toUpperCase()}.png`;
  }

  function solveGridPoint(corners, uNorm, vNorm) {
    const [tl, tr, br, bl] = corners;
    const topX = tl.x + (tr.x - tl.x) * uNorm, topY = tl.y + (tr.y - tl.y) * uNorm;
    const botX = bl.x + (br.x - bl.x) * uNorm, botY = bl.y + (br.y - bl.y) * uNorm;
    return { x: topX + (botX - topX) * vNorm, y: topY + (botY - topY) * vNorm };
  }

  function init() {
    const core = root.ChessImageFenCore;
    const doc = root.document;
    if (!core || !doc?.body) return;
    const byId = (id) => doc.getElementById(id);

    const getLang = () => (root.ChessLanguage?.getLanguage() === 'sl' || doc.documentElement.lang === 'sl' ? 'sl' : 'en');
    const tr = (key, vars) => {
      const dict = STRINGS[getLang()] || STRINGS.en;
      let s = dict[key] || STRINGS.en[key] || key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
      return s;
    };

    const dlg = doc.createElement('dialog');
    dlg.id = 'imageFenDialog';
    dlg.className = 'cb-ocr-dialog';
    dlg.setAttribute('data-no-i18n', '1');
    dlg.setAttribute('translate', 'no');
    dlg.setAttribute('aria-labelledby', 'cbOcrTitle');
    dlg.innerHTML = `
      <div class="cb-ocr-header">
        <h2 id="cbOcrTitle">📷 Image → Exact FEN</h2>
        <button type="button" id="cbOcrClose" class="cb-ocr-close">Close</button>
      </div>
      <div class="cb-ocr-body">
        <div id="cbOcrDropZone" class="cb-ocr-dropzone">
          <div class="cb-ocr-row2">
            <button type="button" id="cbOcrPickFile" class="cb-ocr-btn is-primary">📷 Choose image</button>
            <button type="button" id="cbOcrPasteImg" class="cb-ocr-btn is-gold">📋 Paste image (Ctrl+V)</button>
          </div>
          <input type="file" id="cbOcrFileInput" accept="image/png,image/jpeg,image/webp" hidden>
          <div class="cb-ocr-statusbar">
            <span id="cbOcrEngineStatus" class="cb-ocr-pill is-muted"></span>
            <button type="button" id="cbOcrVisionBtn" class="cb-ocr-btn is-vision" disabled>✦ Verify with Vision AI</button>
          </div>
          <div id="cbOcrConfBanner" class="cb-ocr-banner is-muted"></div>
          <div id="cbOcrError" class="cb-ocr-err" hidden></div>
        </div>

        <div class="cb-ocr-workgrid">
          <div id="cbOcrCanvasCard" class="cb-ocr-card" hidden>
            <div class="cb-ocr-cardhead">
              <span id="cbOcrCornerHead" class="cb-ocr-kicker"></span>
              <div class="cb-ocr-mini-btns">
                <button type="button" id="cbOcrAutoCorners" class="cb-ocr-mini"></button>
                <button type="button" id="cbOcrFullCorners" class="cb-ocr-mini"></button>
              </div>
            </div>
            <div class="cb-ocr-canvaswrap">
              <canvas id="cbOcrSourceCanvas" class="cb-ocr-canvas"></canvas>
            </div>
            <small id="cbOcrCornerHelp" class="cb-ocr-help"></small>
          </div>

          <div class="cb-ocr-card">
            <div class="cb-ocr-cardhead">
              <span id="cbOcrEditorHead" class="cb-ocr-kicker is-green"></span>
              <div class="cb-ocr-mini-btns">
                <button type="button" id="cbOcrResetImg" class="cb-ocr-mini"></button>
                <button type="button" id="cbOcrClearBoard" class="cb-ocr-mini"></button>
              </div>
            </div>
            <div id="cbOcrPalette" class="cb-ocr-palette" role="toolbar"></div>
            <div id="cbOcrEditorGrid" class="cb-ocr-grid" role="grid"></div>
          </div>
        </div>

        <div class="cb-ocr-metagrid">
          <div class="cb-ocr-card">
            <span id="cbOcrOrientLabel" class="cb-ocr-kicker"></span>
            <div class="cb-ocr-row2">
              <button type="button" id="cbOcrOrientW" class="cb-ocr-btn is-active"></button>
              <button type="button" id="cbOcrOrientB" class="cb-ocr-btn"></button>
            </div>
          </div>
          <div class="cb-ocr-card">
            <span id="cbOcrTurnLabel" class="cb-ocr-kicker is-green"></span>
            <div class="cb-ocr-row2">
              <button type="button" id="cbOcrTurnW" class="cb-ocr-btn is-active"></button>
              <button type="button" id="cbOcrTurnB" class="cb-ocr-btn"></button>
            </div>
          </div>
        </div>

        <div class="cb-ocr-card">
          <span id="cbOcrCastlingLabel" class="cb-ocr-kicker is-gold"></span>
          <div class="cb-ocr-row4">
            <button type="button" id="cbOcrCastle_K" class="cb-ocr-btn"></button>
            <button type="button" id="cbOcrCastle_Q" class="cb-ocr-btn"></button>
            <button type="button" id="cbOcrCastle_k" class="cb-ocr-btn"></button>
            <button type="button" id="cbOcrCastle_q" class="cb-ocr-btn"></button>
          </div>
        </div>

        <div class="cb-ocr-card">
          <span id="cbOcrFenLabel" class="cb-ocr-kicker"></span>
          <div class="cb-ocr-fenrow">
            <input type="text" id="cbOcrFenOutput" class="cb-ocr-feninput" spellcheck="false" autocomplete="off">
            <button type="button" id="cbOcrCopyFen" class="cb-ocr-btn is-gold"></button>
          </div>
          <div id="cbOcrValStatus" class="cb-ocr-val is-ok"></div>
        </div>

        <button type="button" id="cbOcrApplyBtn" class="cb-ocr-cta"></button>
      </div>
    `;
    (doc.querySelector('.app-preview-screen') || doc.body).appendChild(dlg);

    const ocr = {
      sourceImgEl: null,
      sourcePixels: null,
      warpedPixels: null,
      corners: null,
      draggingCorner: -1,
      orientation: 'white',
      turn: 'w',
      castling: '-',
      fullmove: 1,
      matrix: Array.from({ length: 8 }, () => new Array(8).fill('.')),
      confidences: Array.from({ length: 8 }, () => new Array(8).fill(1)),
      candidates: Array.from({ length: 8 }, () => new Array(8).fill(null)),
      activeTool: 'cycle',
      badgeKey: 'modeIdle',
      badgeVars: null,
      badgeTone: 'muted',
      visionBusy: false,
      castlingTouched: false,
    };

    function openDialog() {
      root.ChessLabLayout?.closeTools?.({ restoreFocus: false });
      renderAll();
      if (!dlg.open) dlg.showModal();
    }

    function closeDialog() {
      if (dlg.open) dlg.close();
    }

    function decodeBlob(blob) {
      return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode_failed')); };
        img.src = url;
      });
    }

    function extractPixels(imgEl) {
      const maxDim = 1600;
      let w = imgEl.naturalWidth || imgEl.width, h = imgEl.naturalHeight || imgEl.height;
      if (Math.max(w, h) > maxDim) {
        const s = maxDim / Math.max(w, h);
        w = Math.max(64, Math.round(w * s));
        h = Math.max(64, Math.round(h * s));
      }
      const c = doc.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(imgEl, 0, 0, w, h);
      return { width: w, height: h, data: ctx.getImageData(0, 0, w, h).data, canvas: c };
    }

    function runStage1() {
      if (!ocr.sourcePixels || !ocr.corners) return;
      ocr.warpedPixels = core.warpBoardPerspective(ocr.sourcePixels, ocr.corners, 512);
      const res = core.classifyWarpedBoard(ocr.warpedPixels, {
        orientation: ocr.orientation,
        confidenceThreshold: core.LOW_CONFIDENCE_THRESHOLD,
      });
      ocr.matrix = res.matrix;
      ocr.confidences = res.confidences;
      ocr.candidates = res.candidates;
      if (!ocr.castlingTouched) ocr.castling = core.inferDefaultCastling(ocr.matrix);
      ocr.badgeKey = 'badgeLocalCv';
      ocr.badgeTone = res.lowConfidenceSquares.length === 0 ? 'green' : 'amber';
      renderAll();
    }

    async function ingestImageBlob(blob) {
      const errEl = byId('cbOcrError');
      if (errEl) errEl.hidden = true;
      try {
        const imgEl = await decodeBlob(blob);
        const ex = extractPixels(imgEl);
        ocr.sourceImgEl = ex.canvas;
        ocr.sourcePixels = { width: ex.width, height: ex.height, data: ex.data };
        ocr.castlingTouched = false;
        const det = core.detectChessboardCorners(ocr.sourcePixels);
        ocr.corners = det.corners.map((p) => ({ x: p.x, y: p.y }));
        runStage1();
      } catch (_) {
        if (errEl) { errEl.textContent = tr('errInvalidImage'); errEl.hidden = false; }
      }
    }

    function drawSourceCanvas() {
      const canvas = byId('cbOcrSourceCanvas');
      if (!canvas || !ocr.sourceImgEl || !ocr.sourcePixels || !ocr.corners) return;
      const ctx = canvas.getContext('2d');
      const srcW = ocr.sourcePixels.width, srcH = ocr.sourcePixels.height;
      const scale = Math.min(1, 460 / Math.max(srcW, srcH));
      const cw = Math.max(120, Math.round(srcW * scale)), ch = Math.max(120, Math.round(srcH * scale));
      canvas.width = cw; canvas.height = ch;
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(ocr.sourceImgEl, 0, 0, cw, ch);

      const pts = ocr.corners.map((p) => ({ x: p.x * scale, y: p.y * scale }));
      ctx.save();
      ctx.fillStyle = 'rgba(4, 12, 8, 0.44)';
      ctx.beginPath();
      ctx.rect(0, 0, cw, ch);
      ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y); ctx.lineTo(pts[3].x, pts[3].y);
      ctx.closePath();
      ctx.fill('evenodd');
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = 'rgba(110, 245, 175, 0.62)';
      ctx.lineWidth = 1;
      for (let k = 1; k <= 7; k++) {
        const t = k / 8;
        const vT = solveGridPoint(pts, t, 0), vB = solveGridPoint(pts, t, 1);
        ctx.beginPath(); ctx.moveTo(vT.x, vT.y); ctx.lineTo(vB.x, vB.y); ctx.stroke();
        const hL = solveGridPoint(pts, 0, t), hR = solveGridPoint(pts, 1, t);
        ctx.beginPath(); ctx.moveTo(hL.x, hL.y); ctx.lineTo(hR.x, hR.y); ctx.stroke();
      }
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y); ctx.lineTo(pts[3].x, pts[3].y);
      ctx.closePath();
      ctx.stroke();

      ['TL', 'TR', 'BR', 'BL'].forEach((lbl, idx) => {
        const pt = pts[idx], active = ocr.draggingCorner === idx;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, active ? 9 : 7, 0, Math.PI * 2);
        ctx.fillStyle = active ? '#ff8c00' : '#4ade80';
        ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#071710'; ctx.stroke();
        ctx.fillStyle = '#071710';
        ctx.font = 'bold 8px ui-monospace, monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(lbl, pt.x, pt.y);
      });
      ctx.restore();
    }

    function handleSquareEdit(stdRow, stdCol, forceClear = false) {
      if (forceClear || ocr.activeTool === 'empty') {
        ocr.matrix[stdRow][stdCol] = '.';
      } else if (ocr.activeTool !== 'cycle') {
        const chosen = PALETTE_ITEMS.find((x) => x.id === ocr.activeTool)?.piece || '.';
        ocr.matrix[stdRow][stdCol] = ocr.matrix[stdRow][stdCol] === chosen ? '.' : chosen;
      } else {
        const cur = ocr.matrix[stdRow][stdCol] || '.';
        const cands = Array.isArray(ocr.candidates[stdRow]?.[stdCol]) ? ocr.candidates[stdRow][stdCol] : [];
        const order = [...new Set([...cands, ...ALL_CYCLE_ORDER])];
        ocr.matrix[stdRow][stdCol] = order[(order.indexOf(cur) + 1) % order.length];
      }
      ocr.confidences[stdRow][stdCol] = 1;
      if (!ocr.castlingTouched) ocr.castling = core.inferDefaultCastling(ocr.matrix);
      renderControlsAndBoard();
    }

    function renderPalette() {
      const box = byId('cbOcrPalette');
      if (!box) return;
      box.replaceChildren();
      for (const item of PALETTE_ITEMS) {
        const btn = doc.createElement('button');
        btn.type = 'button';
        btn.className = `cb-ocr-palbtn ${ocr.activeTool === item.id ? 'is-active' : ''}`;
        if (item.id === 'cycle') {
          btn.textContent = tr('toolCycle');
          btn.title = tr('toolCycleHint');
        } else if (item.id === 'empty') {
          btn.textContent = `⌫ ${tr('toolEmpty')}`;
          btn.title = tr('toolEmpty');
        } else {
          const img = doc.createElement('img');
          img.src = pieceImgSrc(item.piece);
          img.alt = item.piece;
          img.width = 24; img.height = 24;
          btn.appendChild(img);
          btn.title = item.piece;
        }
        btn.addEventListener('click', () => { ocr.activeTool = item.id; renderPalette(); });
        box.appendChild(btn);
      }
    }

    function renderBoard() {
      const grid = byId('cbOcrEditorGrid');
      if (!grid) return;
      grid.replaceChildren();
      for (let vr = 0; vr < 8; vr++) {
        for (let vc = 0; vc < 8; vc++) {
          const stdRow = ocr.orientation === 'black' ? 7 - vr : vr;
          const stdCol = ocr.orientation === 'black' ? 7 - vc : vc;
          const piece = ocr.matrix[stdRow]?.[stdCol] || '.';
          const conf = ocr.confidences[stdRow]?.[stdCol] ?? 1;
          const isLow = conf < core.LOW_CONFIDENCE_THRESHOLD;
          const isDark = ((stdRow + stdCol) & 1) === 1;
          const alg = `${String.fromCharCode(97 + stdCol)}${8 - stdRow}`;

          const cell = doc.createElement('button');
          cell.type = 'button';
          cell.className = `cb-ocr-sq ${isDark ? 'is-dark' : 'is-light'} ${isLow ? 'is-low-conf' : ''}`;
          cell.dataset.square = alg;
          cell.title = isLow
            ? `${alg}: ${piece === '.' ? tr('toolEmpty') : piece} (${Math.round(conf * 100)}% — ${tr('lowConfHint')})`
            : `${alg}: ${piece === '.' ? tr('toolEmpty') : piece} (${Math.round(conf * 100)}%)`;

          if (vc === 0) {
            const rl = doc.createElement('span');
            rl.className = 'cb-ocr-rank';
            rl.textContent = String(8 - stdRow);
            cell.appendChild(rl);
          }
          if (vr === 7) {
            const fl = doc.createElement('span');
            fl.className = 'cb-ocr-file';
            fl.textContent = String.fromCharCode(97 + stdCol);
            cell.appendChild(fl);
          }
          if (piece !== '.') {
            const img = doc.createElement('img');
            img.src = pieceImgSrc(piece);
            img.alt = piece;
            img.className = 'cb-ocr-piece';
            cell.appendChild(img);
          }
          if (isLow) {
            const b = doc.createElement('span');
            b.className = 'cb-ocr-lowbadge';
            b.textContent = `${Math.round(conf * 100)}%`;
            cell.appendChild(b);
          }
          cell.addEventListener('click', () => handleSquareEdit(stdRow, stdCol, false));
          cell.addEventListener('contextmenu', (e) => { e.preventDefault(); handleSquareEdit(stdRow, stdCol, true); });
          grid.appendChild(cell);
        }
      }
    }

    function valMsg(code) {
      return ({
        missing_white_king: tr('valMissingWK'),
        missing_black_king: tr('valMissingBK'),
        multiple_white_kings: tr('valMultiWK'),
        multiple_black_kings: tr('valMultiBK'),
        kings_adjacent: tr('valKingsAdj'),
        pawn_on_back_rank: tr('valPawnRank'),
        opponent_king_in_check: tr('valOppInCheck'),
      })[code] || code;
    }

    function renderControlsAndBoard() {
      renderPalette();
      renderBoard();
      const hasImage = Boolean(ocr.sourcePixels);
      byId('cbOcrCanvasCard').hidden = !hasImage;
      byId('cbOcrOrientW').classList.toggle('is-active', ocr.orientation === 'white');
      byId('cbOcrOrientB').classList.toggle('is-active', ocr.orientation === 'black');
      byId('cbOcrTurnW').classList.toggle('is-active', ocr.turn === 'w');
      byId('cbOcrTurnB').classList.toggle('is-active', ocr.turn === 'b');
      for (const f of ['K', 'Q', 'k', 'q']) {
        byId(`cbOcrCastle_${f}`)?.classList.toggle('is-active', ocr.castling.includes(f));
      }

      let lowCount = 0;
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((ocr.confidences[r]?.[c] ?? 1) < core.LOW_CONFIDENCE_THRESHOLD) lowCount++;

      const banner = byId('cbOcrConfBanner');
      if (!hasImage) {
        banner.className = 'cb-ocr-banner is-muted';
        banner.textContent = tr('dropHint');
      } else if (lowCount > 0) {
        banner.className = 'cb-ocr-banner is-orange';
        banner.textContent = tr('lowConfBanner', { n: lowCount });
      } else {
        banner.className = 'cb-ocr-banner is-green';
        banner.textContent = tr('highConfBanner');
      }

      const pill = byId('cbOcrEngineStatus');
      pill.className = `cb-ocr-pill is-${ocr.badgeTone}`;
      pill.textContent = tr(ocr.badgeKey, ocr.badgeVars);

      const vBtn = byId('cbOcrVisionBtn');
      vBtn.disabled = !hasImage || ocr.visionBusy;
      vBtn.textContent = ocr.visionBusy ? tr('visionRunning') : tr('visionBtn');

      const fen = core.buildFen({ matrix: ocr.matrix, turn: ocr.turn, castling: ocr.castling, ep: '-', halfmove: 0, fullmove: ocr.fullmove });
      const fenIn = byId('cbOcrFenOutput');
      if (doc.activeElement !== fenIn) fenIn.value = fen;

      const val = core.validateChessPosition(ocr.matrix, ocr.turn);
      const valEl = byId('cbOcrValStatus');
      if (val.valid) {
        valEl.className = 'cb-ocr-val is-ok';
        valEl.textContent = tr('valOk');
      } else {
        valEl.className = 'cb-ocr-val is-err';
        valEl.textContent = `⚠ ${val.errors.map(valMsg).join(' · ')}`;
      }
      byId('cbOcrApplyBtn').disabled = !val.valid;
    }

    function renderLabels() {
      byId('cbOcrTitle').textContent = tr('dialogTitle');
      byId('cbOcrClose').textContent = tr('close');
      byId('cbOcrPickFile').textContent = tr('pickFile');
      byId('cbOcrPasteImg').textContent = tr('pasteImg');
      byId('cbOcrCornerHead').textContent = tr('cornerHead');
      byId('cbOcrAutoCorners').textContent = tr('autoCorners');
      byId('cbOcrFullCorners').textContent = tr('fullCorners');
      byId('cbOcrCornerHelp').textContent = tr('cornerHelp');
      byId('cbOcrEditorHead').textContent = tr('editorHead');
      byId('cbOcrResetImg').textContent = tr('resetImg');
      byId('cbOcrClearBoard').textContent = tr('clearBoard');
      byId('cbOcrOrientLabel').textContent = tr('orientLabel');
      byId('cbOcrOrientW').textContent = tr('orientWhite');
      byId('cbOcrOrientB').textContent = tr('orientBlack');
      byId('cbOcrTurnLabel').textContent = tr('turnLabel');
      byId('cbOcrTurnW').textContent = tr('turnWhite');
      byId('cbOcrTurnB').textContent = tr('turnBlack');
      byId('cbOcrCastlingLabel').textContent = tr('castlingLabel');
      byId('cbOcrCastle_K').textContent = tr('castleK');
      byId('cbOcrCastle_Q').textContent = tr('castleQ');
      byId('cbOcrCastle_k').textContent = tr('castlek');
      byId('cbOcrCastle_q').textContent = tr('castleq');
      byId('cbOcrFenLabel').textContent = tr('fenLabel');
      byId('cbOcrCopyFen').textContent = tr('copyFen');
      byId('cbOcrApplyBtn').textContent = tr('applyBtn');
    }

    function renderAll() {
      renderLabels();
      drawSourceCanvas();
      renderControlsAndBoard();
    }

    async function runVisionBoost() {
      if (!ocr.warpedPixels || ocr.visionBusy) return;
      const c = doc.createElement('canvas');
      c.width = 512; c.height = 512;
      c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(ocr.warpedPixels.data), 512, 512), 0, 0);
      const b64 = c.toDataURL('image/jpeg', 0.90).replace(/^data:image\/jpeg;base64,/, '');
      ocr.visionBusy = true;
      renderControlsAndBoard();

      const endpoint = root.__CHESS_VISION_ENDPOINT__ || '/.netlify/functions/chess-lab-gemini';
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'vision_fen', mimeType: 'image/jpeg', imageBase64: b64, orientation: ocr.orientation }),
        });
        const payload = await res.json().catch(() => null);
        if (!res.ok || !payload?.ok || !Array.isArray(payload.visualMatrix)) {
          ocr.badgeKey = 'badgeVisionFallback';
          ocr.badgeTone = 'amber';
          return;
        }
        const vMat = ocr.orientation === 'black' ? core.flipMatrix180(payload.visualMatrix) : payload.visualMatrix;
        const unc = new Set((payload.uncertainCells || []).map(([vr, vc]) => `${ocr.orientation === 'black' ? 7 - vr : vr},${ocr.orientation === 'black' ? 7 - vc : vc}`));
        let diffs = 0;
        for (let r = 0; r < 8; r++) {
          for (let c2 = 0; c2 < 8; c2++) {
            const vp = vMat[r]?.[c2] || '.', cp = ocr.matrix[r]?.[c2] || '.';
            if (vp === cp) {
              ocr.confidences[r][c2] = unc.has(`${r},${c2}`) ? 0.72 : 0.99;
            } else {
              diffs++;
              ocr.matrix[r][c2] = vp;
              ocr.confidences[r][c2] = 0.68;
              ocr.candidates[r][c2] = [...new Set([vp, cp, ...(ocr.candidates[r][c2] || [])])];
            }
          }
        }
        if (!ocr.castlingTouched) ocr.castling = core.inferDefaultCastling(ocr.matrix);
        if (diffs === 0) { ocr.badgeKey = 'badgeVisionExact'; ocr.badgeTone = 'cyan'; }
        else { ocr.badgeKey = 'badgeVisionMerged'; ocr.badgeVars = { n: diffs }; ocr.badgeTone = 'amber'; }
      } catch (_) {
        ocr.badgeKey = 'badgeVisionFallback';
        ocr.badgeTone = 'amber';
      } finally {
        ocr.visionBusy = false;
        renderControlsAndBoard();
      }
    }

    // Wire triggers & events
    for (const triggerId of ['btnImageFen', 'btnBoardImageFen']) {
      byId(triggerId)?.addEventListener('click', openDialog);
    }
    byId('cbOcrClose').addEventListener('click', closeDialog);
    dlg.addEventListener('click', (e) => {
      if (e.target !== dlg) return;
      const r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDialog();
    });

    byId('cbOcrPickFile').addEventListener('click', () => byId('cbOcrFileInput').click());
    byId('cbOcrFileInput').addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) ingestImageBlob(f);
      e.target.value = '';
    });

    const dz = byId('cbOcrDropZone');
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('is-dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('is-dragover'));
    dz.addEventListener('drop', (e) => {
      e.preventDefault(); dz.classList.remove('is-dragover');
      const f = [...(e.dataTransfer?.files || [])].find((x) => x.type.startsWith('image/'));
      if (f) ingestImageBlob(f);
    });

    byId('cbOcrPasteImg').addEventListener('click', async () => {
      const errEl = byId('cbOcrError');
      errEl.hidden = true;
      try {
        if (!navigator.clipboard?.read) throw new Error('no_api');
        const items = await navigator.clipboard.read();
        for (const it of items) {
          const tp = it.types.find((x) => x.startsWith('image/'));
          if (tp) { await ingestImageBlob(await it.getType(tp)); return; }
        }
        throw new Error('empty');
      } catch (_) {
        errEl.textContent = tr('errClipboardNoImg');
        errEl.hidden = false;
      }
    });

    root.addEventListener('paste', (e) => {
      const imgItem = [...(e.clipboardData?.items || [])].find((it) => it.kind === 'file' && it.type.startsWith('image/'));
      if (!imgItem) return;
      const tag = doc.activeElement?.tagName || '';
      const inOtherInput = (tag === 'INPUT' || tag === 'TEXTAREA') && doc.activeElement?.id !== 'cbOcrFenOutput';
      if (!dlg.open && inOtherInput) return;
      const blob = imgItem.getAsFile();
      if (!blob) return;
      e.preventDefault();
      openDialog();
      ingestImageBlob(blob);
    });

    const canvas = byId('cbOcrSourceCanvas');
    const getPt = (evt) => {
      if (!ocr.sourcePixels) return null;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        x: Math.max(0, Math.min(ocr.sourcePixels.width, (evt.clientX - rect.left) * (ocr.sourcePixels.width / rect.width))),
        y: Math.max(0, Math.min(ocr.sourcePixels.height, (evt.clientY - rect.top) * (ocr.sourcePixels.height / rect.height))),
        hit: Math.max(ocr.sourcePixels.width, ocr.sourcePixels.height) * 0.06,
      };
    };
    canvas.addEventListener('pointerdown', (evt) => {
      if (!ocr.corners) return;
      const pt = getPt(evt); if (!pt) return;
      let best = -1, bestD = pt.hit;
      ocr.corners.forEach((c, i) => { const d = Math.hypot(c.x - pt.x, c.y - pt.y); if (d <= bestD) { bestD = d; best = i; } });
      if (best >= 0) { ocr.draggingCorner = best; canvas.setPointerCapture?.(evt.pointerId); evt.preventDefault(); drawSourceCanvas(); }
    });
    canvas.addEventListener('pointermove', (evt) => {
      if (ocr.draggingCorner < 0 || !ocr.corners) return;
      const pt = getPt(evt); if (!pt) return;
      ocr.corners[ocr.draggingCorner] = { x: Math.round(pt.x), y: Math.round(pt.y) };
      drawSourceCanvas();
    });
    const endDrag = (evt) => {
      if (ocr.draggingCorner < 0) return;
      ocr.draggingCorner = -1;
      try { canvas.releasePointerCapture?.(evt.pointerId); } catch (_) {}
      runStage1();
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    byId('cbOcrAutoCorners').addEventListener('click', () => {
      if (!ocr.sourcePixels) return;
      ocr.corners = core.detectChessboardCorners(ocr.sourcePixels).corners.map((p) => ({ x: p.x, y: p.y }));
      runStage1();
    });
    byId('cbOcrFullCorners').addEventListener('click', () => {
      if (!ocr.sourcePixels) return;
      const w = ocr.sourcePixels.width, h = ocr.sourcePixels.height;
      ocr.corners = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }];
      runStage1();
    });

    byId('cbOcrOrientW').addEventListener('click', () => {
      if (ocr.orientation === 'white') return;
      ocr.orientation = 'white';
      ocr.matrix = core.flipMatrix180(ocr.matrix);
      ocr.confidences = core.flipMatrix180(ocr.confidences);
      ocr.candidates = core.flipMatrix180(ocr.candidates);
      if (!ocr.castlingTouched) ocr.castling = core.inferDefaultCastling(ocr.matrix);
      renderControlsAndBoard();
    });
    byId('cbOcrOrientB').addEventListener('click', () => {
      if (ocr.orientation === 'black') return;
      ocr.orientation = 'black';
      ocr.matrix = core.flipMatrix180(ocr.matrix);
      ocr.confidences = core.flipMatrix180(ocr.confidences);
      ocr.candidates = core.flipMatrix180(ocr.candidates);
      if (!ocr.castlingTouched) ocr.castling = core.inferDefaultCastling(ocr.matrix);
      renderControlsAndBoard();
    });
    byId('cbOcrTurnW').addEventListener('click', () => { ocr.turn = 'w'; renderControlsAndBoard(); });
    byId('cbOcrTurnB').addEventListener('click', () => { ocr.turn = 'b'; renderControlsAndBoard(); });
    for (const f of ['K', 'Q', 'k', 'q']) {
      byId(`cbOcrCastle_${f}`).addEventListener('click', () => {
        ocr.castlingTouched = true;
        const set = new Set(ocr.castling === '-' ? [] : ocr.castling.split(''));
        if (set.has(f)) set.delete(f); else set.add(f);
        ocr.castling = ['K', 'Q', 'k', 'q'].filter((c) => set.has(c)).join('') || '-';
        renderControlsAndBoard();
      });
    }
    byId('cbOcrResetImg').addEventListener('click', () => { if (ocr.sourcePixels && ocr.corners) { ocr.castlingTouched = false; runStage1(); } });
    byId('cbOcrClearBoard').addEventListener('click', () => {
      ocr.matrix = Array.from({ length: 8 }, () => new Array(8).fill('.'));
      ocr.confidences = Array.from({ length: 8 }, () => new Array(8).fill(1));
      if (!ocr.castlingTouched) ocr.castling = '-';
      renderControlsAndBoard();
    });
    byId('cbOcrVisionBtn').addEventListener('click', runVisionBoost);
    byId('cbOcrFenOutput').addEventListener('input', (e) => {
      const p = core.parseFenToState(e.target.value);
      if (!p) return;
      ocr.matrix = p.matrix;
      ocr.confidences = Array.from({ length: 8 }, () => new Array(8).fill(1));
      ocr.turn = p.turn; ocr.castling = p.castling; ocr.fullmove = p.fullmove;
      renderControlsAndBoard();
    });
    byId('cbOcrCopyFen').addEventListener('click', async () => {
      const val = byId('cbOcrFenOutput').value;
      if (!val) return;
      try {
        await navigator.clipboard.writeText(val);
        byId('cbOcrCopyFen').textContent = tr('copied');
        setTimeout(() => { byId('cbOcrCopyFen').textContent = tr('copyFen'); }, 1400);
      } catch (_) {}
    });
    byId('cbOcrApplyBtn').addEventListener('click', () => {
      const fen = core.buildFen({ matrix: ocr.matrix, turn: ocr.turn, castling: ocr.castling, ep: '-', halfmove: 0, fullmove: ocr.fullmove });
      const errEl = byId('cbOcrError');
      try {
        if (root.ChessLabHost?.loadFenPosition) {
          root.ChessLabHost.loadFenPosition(fen);
        } else {
          throw new Error('ChessLabHost unavailable');
        }
        errEl.hidden = true;
        closeDialog();
        // Switch mobile/app view to board so user sees the loaded position immediately
        doc.querySelector('#appTabs [data-app-tab="board"]')?.click();
      } catch (err) {
        errEl.textContent = err?.message || 'Invalid FEN';
        errEl.hidden = false;
      }
    });

    doc.addEventListener('chess:language', () => { if (dlg.open) renderAll(); });

    root.ChessImageFenUI = Object.freeze({ open: openDialog, close: closeDialog, ingestImageBlob, getState: () => ocr });
  }

  if (root.document?.readyState === 'loading') {
    root.document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
