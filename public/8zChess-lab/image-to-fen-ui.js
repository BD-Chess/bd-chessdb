/* 8zChess Lab — Interactive Two-Stage Chessboard Image -> FEN Controller (LAB/STAGE)
 * Stage 1: Instant deterministic Canvas-CV (< 40 ms, 0% GPU, 100% offline capable)
 *          with interactive 4-corner homography handles, orientation, turn, KQkq castling,
 *          and click-to-edit 8x8 board highlighting low-confidence squares in bright orange.
 * Stage 2: Optional high-accuracy Gemini Vision cross-check via /.netlify/functions/chess-lab-gemini
 *          (server-side GEMINI_API_CHESS only, zero secrets in client code) with clean offline fallback.
 * SPDX-License-Identifier: MIT
 */

import {
  LOW_CONFIDENCE_THRESHOLD,
  detectChessboardCorners,
  warpBoardPerspective,
  classifyWarpedBoard,
  flipMatrix180,
  inferDefaultCastling,
  buildFen,
  parseFenToState,
  validateChessPosition,
} from './image-to-fen-core.js';
import { getPieceSvg } from './pieces.js';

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

function solveGridPoint(corners, uNorm, vNorm) {
  // Bilinear / projective interpolation on 4 corners [TL, TR, BR, BL] for preview overlay
  const [tl, tr, br, bl] = corners;
  const topX = tl.x + (tr.x - tl.x) * uNorm;
  const topY = tl.y + (tr.y - tl.y) * uNorm;
  const botX = bl.x + (br.x - bl.x) * uNorm;
  const botY = bl.y + (br.y - bl.y) * uNorm;
  return {
    x: topX + (botX - topX) * vNorm,
    y: topY + (botY - topY) * vNorm,
  };
}

export function createImageToFenController({
  tr,
  onApplyFen,
  onOpenImageTab,
  visionEndpoint = '/.netlify/functions/chess-lab-gemini',
}) {
  const byId = (id) => document.getElementById(id);

  const ocr = {
    sourceImgEl: null,
    sourcePixels: null, // { width, height, data }
    warpedPixels: null, // { width: 512, height: 512, data }
    corners: null, // [{x,y} x 4]
    draggingCorner: -1,
    orientation: 'white', // 'white' (White at bottom) | 'black' (Black at bottom)
    turn: 'w',
    castling: '-',
    fullmove: 1,
    matrix: Array.from({ length: 8 }, () => new Array(8).fill('.')),
    confidences: Array.from({ length: 8 }, () => new Array(8).fill(1)),
    candidates: Array.from({ length: 8 }, () => new Array(8).fill(null)),
    activeTool: 'cycle',
    engineBadgeKey: 'ocrModeIdle',
    engineBadgeVars: null,
    engineBadgeTone: 'muted', // 'muted' | 'green' | 'amber' | 'cyan'
    visionBusy: false,
    castlingTouchedByUser: false,
  };

  function getWarpedDataUrl(quality = 0.90) {
    if (!ocr.warpedPixels) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const imgData = new ImageData(new Uint8ClampedArray(ocr.warpedPixels.data), 512, 512);
    ctx.putImageData(imgData, 0, 0);
    return c.toDataURL('image/jpeg', quality);
  }

  function decodeFileOrBlobToImage(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('image_decode_failed'));
      };
      img.src = url;
    });
  }

  function extractImagePixels(imgEl) {
    // Cap working source image at max 1600 px side (< 10 MB RGBA) for zero RAM spikes
    const maxDim = 1600;
    let w = imgEl.naturalWidth || imgEl.width;
    let h = imgEl.naturalHeight || imgEl.height;
    if (Math.max(w, h) > maxDim) {
      const s = maxDim / Math.max(w, h);
      w = Math.max(64, Math.round(w * s));
      h = Math.max(64, Math.round(h * s));
    }
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(imgEl, 0, 0, w, h);
    const id = ctx.getImageData(0, 0, w, h);
    return { width: w, height: h, data: id.data, canvas: c };
  }

  function runStage1FromCorners() {
    if (!ocr.sourcePixels || !ocr.corners) return;
    ocr.warpedPixels = warpBoardPerspective(ocr.sourcePixels, ocr.corners, 512);
    const res = classifyWarpedBoard(ocr.warpedPixels, {
      orientation: ocr.orientation,
      confidenceThreshold: LOW_CONFIDENCE_THRESHOLD,
    });
    ocr.matrix = res.matrix;
    ocr.confidences = res.confidences;
    ocr.candidates = res.candidates;
    if (!ocr.castlingTouchedByUser) {
      ocr.castling = inferDefaultCastling(ocr.matrix);
    }
    ocr.engineBadgeKey = 'ocrBadgeLocalCv';
    ocr.engineBadgeTone = res.lowConfidenceSquares.length === 0 ? 'green' : 'amber';
    renderOcrWorkspace();
  }

  async function ingestImageBlob(blob) {
    const errEl = byId('ocrErrorMsg');
    if (errEl) errEl.hidden = true;
    try {
      const imgEl = await decodeFileOrBlobToImage(blob);
      const extracted = extractImagePixels(imgEl);
      ocr.sourceImgEl = extracted.canvas;
      ocr.sourcePixels = { width: extracted.width, height: extracted.height, data: extracted.data };
      ocr.castlingTouchedByUser = false;
      const det = detectChessboardCorners(ocr.sourcePixels);
      ocr.corners = det.corners.map((p) => ({ x: p.x, y: p.y }));
      runStage1FromCorners();
    } catch (_) {
      if (errEl) {
        errEl.textContent = tr('ocrErrInvalidImage');
        errEl.hidden = false;
      }
    }
  }

  function drawSourceCanvas() {
    const canvas = byId('ocrSourceCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ocr.sourceImgEl || !ocr.sourcePixels || !ocr.corners) {
      canvas.width = 360;
      canvas.height = 240;
      ctx.fillStyle = '#070d19';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const srcW = ocr.sourcePixels.width;
    const srcH = ocr.sourcePixels.height;
    const maxDisplay = 480;
    const scale = Math.min(1, maxDisplay / Math.max(srcW, srcH));
    const cw = Math.max(120, Math.round(srcW * scale));
    const ch = Math.max(120, Math.round(srcH * scale));
    canvas.width = cw;
    canvas.height = ch;

    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(ocr.sourceImgEl, 0, 0, cw, ch);

    // Dim exterior outside the 4-corner quad slightly so detected board pops visually
    const pts = ocr.corners.map((p) => ({ x: p.x * scale, y: p.y * scale }));
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 16, 0.44)';
    ctx.beginPath();
    ctx.rect(0, 0, cw, ch);
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.closePath();
    ctx.fill('evenodd');
    ctx.restore();

    // Draw internal 8x8 perspective grid lines
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.58)';
    ctx.lineWidth = 1;
    for (let k = 1; k <= 7; k++) {
      const t = k / 8;
      const vTop = solveGridPoint(pts, t, 0);
      const vBot = solveGridPoint(pts, t, 1);
      ctx.beginPath();
      ctx.moveTo(vTop.x, vTop.y);
      ctx.lineTo(vBot.x, vBot.y);
      ctx.stroke();

      const hLeft = solveGridPoint(pts, 0, t);
      const hRight = solveGridPoint(pts, 1, t);
      ctx.beginPath();
      ctx.moveTo(hLeft.x, hLeft.y);
      ctx.lineTo(hRight.x, hRight.y);
      ctx.stroke();
    }

    // Outer quad border
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.closePath();
    ctx.stroke();

    // 4 draggable corner handles
    const labels = ['TL', 'TR', 'BR', 'BL'];
    pts.forEach((pt, idx) => {
      const active = ocr.draggingCorner === idx;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, active ? 9 : 7, 0, Math.PI * 2);
      ctx.fillStyle = active ? '#f59e0b' : '#00e5ff';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#020409';
      ctx.stroke();

      ctx.fillStyle = '#020409';
      ctx.font = 'bold 8px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labels[idx], pt.x, pt.y);
    });
    ctx.restore();
  }

  function countLowConfidence() {
    let count = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if ((ocr.confidences[r]?.[c] ?? 1) < LOW_CONFIDENCE_THRESHOLD) count++;
      }
    }
    return count;
  }

  function renderPalette() {
    const container = byId('ocrPalette');
    if (!container) return;
    container.innerHTML = '';
    for (const item of PALETTE_ITEMS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ocr-pal-btn ${ocr.activeTool === item.id ? 'is-active' : ''}`;
      btn.dataset.toolId = item.id;
      if (item.id === 'cycle') {
        btn.textContent = tr('ocrToolCycle');
        btn.title = tr('ocrToolCycleHint');
      } else if (item.id === 'empty') {
        btn.textContent = `⌫ ${tr('ocrToolEmpty')}`;
        btn.title = tr('ocrToolEmpty');
      } else {
        const color = item.piece === item.piece.toUpperCase() ? 'w' : 'b';
        const type = item.piece.toLowerCase();
        btn.innerHTML = getPieceSvg(color, type);
        btn.title = item.piece;
      }
      btn.addEventListener('click', () => {
        ocr.activeTool = item.id;
        renderPalette();
      });
      container.appendChild(btn);
    }
  }

  function handleSquareEdit(stdRow, stdCol, forceClear = false) {
    if (forceClear) {
      ocr.matrix[stdRow][stdCol] = '.';
      ocr.confidences[stdRow][stdCol] = 1;
    } else if (ocr.activeTool === 'empty') {
      ocr.matrix[stdRow][stdCol] = '.';
      ocr.confidences[stdRow][stdCol] = 1;
    } else if (ocr.activeTool !== 'cycle') {
      const chosen = PALETTE_ITEMS.find((x) => x.id === ocr.activeTool)?.piece || '.';
      ocr.matrix[stdRow][stdCol] = ocr.matrix[stdRow][stdCol] === chosen ? '.' : chosen;
      ocr.confidences[stdRow][stdCol] = 1;
    } else {
      // Smart cycle: prioritize classifier's top candidates for fast 1-click correction!
      const cur = ocr.matrix[stdRow][stdCol] || '.';
      const cands = Array.isArray(ocr.candidates[stdRow]?.[stdCol]) ? ocr.candidates[stdRow][stdCol] : [];
      const order = [...new Set([...cands, ...ALL_CYCLE_ORDER])];
      const nextIdx = (order.indexOf(cur) + 1) % order.length;
      ocr.matrix[stdRow][stdCol] = order[nextIdx];
      ocr.confidences[stdRow][stdCol] = 1;
    }
    if (!ocr.castlingTouchedByUser) {
      ocr.castling = inferDefaultCastling(ocr.matrix);
    }
    renderEditorBoardAndControls();
  }

  function renderEditorGrid() {
    const grid = byId('ocrEditorGrid');
    if (!grid) return;
    grid.innerHTML = '';

    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const stdRow = ocr.orientation === 'black' ? 7 - vr : vr;
        const stdCol = ocr.orientation === 'black' ? 7 - vc : vc;
        const piece = ocr.matrix[stdRow]?.[stdCol] || '.';
        const conf = ocr.confidences[stdRow]?.[stdCol] ?? 1;
        const isLow = conf < LOW_CONFIDENCE_THRESHOLD;
        const isDark = ((stdRow + stdCol) & 1) === 1;
        const alg = `${String.fromCharCode(97 + stdCol)}${8 - stdRow}`;

        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = `ocr-sq ${isDark ? 'is-dark' : 'is-light'} ${isLow ? 'is-low-conf' : ''}`;
        cell.dataset.square = alg;
        cell.title = isLow
          ? `${alg}: ${piece === '.' ? tr('ocrToolEmpty') : piece} (${Math.round(conf * 100)} % — ${tr('ocrLowConfClickHint')})`
          : `${alg}: ${piece === '.' ? tr('ocrToolEmpty') : piece} (${Math.round(conf * 100)} %)`;

        if (vc === 0) {
          const rLbl = document.createElement('span');
          rLbl.className = 'ocr-coord-rank';
          rLbl.textContent = String(8 - stdRow);
          cell.appendChild(rLbl);
        }
        if (vr === 7) {
          const fLbl = document.createElement('span');
          fLbl.className = 'ocr-coord-file';
          fLbl.textContent = String.fromCharCode(97 + stdCol);
          cell.appendChild(fLbl);
        }

        if (piece !== '.') {
          const wrap = document.createElement('span');
          wrap.className = 'ocr-piece-wrap';
          const color = piece === piece.toUpperCase() ? 'w' : 'b';
          wrap.innerHTML = getPieceSvg(color, piece.toLowerCase());
          cell.appendChild(wrap);
        }

        if (isLow) {
          const badge = document.createElement('span');
          badge.className = 'ocr-low-badge';
          badge.textContent = `${Math.round(conf * 100)}%`;
          cell.appendChild(badge);
        }

        cell.addEventListener('click', () => handleSquareEdit(stdRow, stdCol, false));
        cell.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          handleSquareEdit(stdRow, stdCol, true);
        });
        grid.appendChild(cell);
      }
    }
  }

  function formatValidationError(code) {
    switch (code) {
      case 'missing_white_king': return tr('ocrValMissingWK');
      case 'missing_black_king': return tr('ocrValMissingBK');
      case 'multiple_white_kings': return tr('ocrValMultiWK');
      case 'multiple_black_kings': return tr('ocrValMultiBK');
      case 'kings_adjacent': return tr('ocrValKingsAdj');
      case 'pawn_on_back_rank': return tr('ocrValPawnRank');
      case 'opponent_king_in_check': return tr('ocrValOppInCheck');
      default: return code;
    }
  }

  function renderEditorBoardAndControls() {
    renderPalette();
    renderEditorGrid();

    const hasImage = Boolean(ocr.sourcePixels);
    const workArea = byId('ocrWorkspace');
    if (workArea) workArea.hidden = false;

    const canvasWrap = byId('ocrCanvasCard');
    if (canvasWrap) canvasWrap.hidden = !hasImage;

    // Orientation buttons
    byId('btnOcrOrientWhite')?.classList.toggle('is-active-cyan', ocr.orientation === 'white');
    byId('btnOcrOrientBlack')?.classList.toggle('is-active-cyan', ocr.orientation === 'black');

    // Turn buttons
    byId('btnOcrTurnW')?.classList.toggle('is-active-green', ocr.turn === 'w');
    byId('btnOcrTurnB')?.classList.toggle('is-active-green', ocr.turn === 'b');

    // Castling pills
    for (const flag of ['K', 'Q', 'k', 'q']) {
      const btn = byId(`btnOcrCastle_${flag}`);
      if (btn) btn.classList.toggle('is-active-gold', ocr.castling.includes(flag));
    }

    // Confidence summary banner
    const lowCount = countLowConfidence();
    const confBar = byId('ocrConfidenceBanner');
    if (confBar) {
      if (!hasImage) {
        confBar.className = 'ocr-conf-banner is-muted';
        confBar.textContent = tr('ocrDropHint');
      } else if (lowCount > 0) {
        confBar.className = 'ocr-conf-banner is-orange';
        confBar.textContent = tr('ocrLowConfBanner', { n: lowCount });
      } else {
        confBar.className = 'ocr-conf-banner is-green';
        confBar.textContent = tr('ocrHighConfBanner');
      }
    }

    // Engine / Vision status pill
    const engBadge = byId('ocrEngineStatus');
    if (engBadge) {
      engBadge.className = `ocr-engine-pill is-${ocr.engineBadgeTone}`;
      engBadge.textContent = tr(ocr.engineBadgeKey, ocr.engineBadgeVars);
    }

    const visionBtn = byId('btnOcrVisionBoost');
    if (visionBtn) {
      visionBtn.disabled = !hasImage || ocr.visionBusy;
      visionBtn.textContent = ocr.visionBusy ? tr('ocrVisionRunning') : tr('ocrVisionBtn');
    }

    // Build FEN & validate chess position
    const fen = buildFen({
      matrix: ocr.matrix,
      turn: ocr.turn,
      castling: ocr.castling,
      ep: '-',
      halfmove: 0,
      fullmove: ocr.fullmove,
    });
    const fenInput = byId('ocrFenOutput');
    if (fenInput && document.activeElement !== fenInput) {
      fenInput.value = fen;
    }

    const val = validateChessPosition(ocr.matrix, ocr.turn);
    const valEl = byId('ocrValidationStatus');
    const applyBtn = byId('btnOcrApplyFen');
    if (valEl) {
      if (val.valid) {
        valEl.className = 'ocr-val-msg is-ok';
        valEl.textContent = tr('ocrValOk');
      } else {
        valEl.className = 'ocr-val-msg is-err';
        valEl.textContent = `⚠ ${val.errors.map(formatValidationError).join(' · ')}`;
      }
    }
    if (applyBtn) {
      applyBtn.disabled = !val.valid;
    }
  }

  function renderStaticTexts() {
    const map = [
      ['btnOcrPickFile', 'ocrPickFileBtn'],
      ['btnOcrPasteImg', 'ocrPasteImgBtn'],
      ['ocrCornerHeading', 'ocrCornerHeading'],
      ['btnOcrAutoCorners', 'ocrAutoCornersBtn'],
      ['btnOcrFullCorners', 'ocrFullCornersBtn'],
      ['ocrCornerHelp', 'ocrCornerHelp'],
      ['ocrEditorHeading', 'ocrEditorHeading'],
      ['btnOcrResetFromImg', 'ocrResetFromImgBtn'],
      ['btnOcrClearBoard', 'ocrClearBoardBtn'],
      ['ocrOrientLabel', 'ocrOrientLabel'],
      ['btnOcrOrientWhite', 'ocrOrientWhite'],
      ['btnOcrOrientBlack', 'ocrOrientBlack'],
      ['ocrTurnLabel', 'ocrTurnLabel'],
      ['btnOcrTurnW', 'ocrTurnWhite'],
      ['btnOcrTurnB', 'ocrTurnBlack'],
      ['ocrCastlingLabel', 'ocrCastlingLabel'],
      ['ocrFenLabel', 'ocrFenLabel'],
      ['btnOcrCopyFen', 'copyFen'],
      ['btnOcrApplyFen', 'ocrApplyBtn'],
    ];
    for (const [id, key] of map) {
      const el = byId(id);
      if (el) el.textContent = tr(key);
    }
  }

  function renderOcrWorkspace() {
    renderStaticTexts();
    drawSourceCanvas();
    renderEditorBoardAndControls();
  }

  async function runVisionBoost() {
    if (!ocr.warpedPixels || ocr.visionBusy) return;
    const dataUrl = getWarpedDataUrl(0.90);
    if (!dataUrl) return;
    ocr.visionBusy = true;
    renderEditorBoardAndControls();

    const customEndpoint = globalThis.__CHESS_VISION_ENDPOINT__ || visionEndpoint;
    try {
      const res = await fetch(customEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'vision_fen',
          mimeType: 'image/jpeg',
          imageBase64: dataUrl.replace(/^data:image\/jpeg;base64,/, ''),
          orientation: ocr.orientation,
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.ok || !Array.isArray(payload.visualMatrix)) {
        ocr.engineBadgeKey = 'ocrBadgeVisionFallback';
        ocr.engineBadgeTone = 'amber';
        return;
      }

      const visionMatrix = ocr.orientation === 'black'
        ? flipMatrix180(payload.visualMatrix)
        : payload.visualMatrix;

      const uncertainSet = new Set(
        (payload.uncertainCells || []).map(([vr, vc]) => {
          const r = ocr.orientation === 'black' ? 7 - vr : vr;
          const c = ocr.orientation === 'black' ? 7 - vc : vc;
          return `${r},${c}`;
        })
      );

      let diffs = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const vp = visionMatrix[r]?.[c] || '.';
          const cp = ocr.matrix[r]?.[c] || '.';
          const isUncertain = uncertainSet.has(`${r},${c}`);
          if (vp === cp) {
            ocr.confidences[r][c] = isUncertain ? 0.72 : 0.99;
          } else {
            diffs++;
            // Adopt Vision reading, but mark contested square with orange border (0.68 < 0.80) so user confirms!
            ocr.matrix[r][c] = vp;
            ocr.confidences[r][c] = 0.68;
            const prevCands = ocr.candidates[r][c] || [];
            ocr.candidates[r][c] = [...new Set([vp, cp, ...prevCands])];
          }
        }
      }
      if (!ocr.castlingTouchedByUser) {
        ocr.castling = inferDefaultCastling(ocr.matrix);
      }
      if (diffs === 0) {
        ocr.engineBadgeKey = 'ocrBadgeVisionExact';
        ocr.engineBadgeTone = 'cyan';
      } else {
        ocr.engineBadgeKey = 'ocrBadgeVisionMerged';
        ocr.engineBadgeVars = { n: diffs };
        ocr.engineBadgeTone = 'amber';
      }
    } catch (_) {
      ocr.engineBadgeKey = 'ocrBadgeVisionFallback';
      ocr.engineBadgeTone = 'amber';
    } finally {
      ocr.visionBusy = false;
      renderEditorBoardAndControls();
    }
  }

  function bindCanvasCornerDrag() {
    const canvas = byId('ocrSourceCanvas');
    if (!canvas) return;

    const getImgCoords = (evt) => {
      if (!ocr.sourcePixels) return null;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const scaleX = ocr.sourcePixels.width / rect.width;
      const scaleY = ocr.sourcePixels.height / rect.height;
      return {
        x: Math.max(0, Math.min(ocr.sourcePixels.width, (evt.clientX - rect.left) * scaleX)),
        y: Math.max(0, Math.min(ocr.sourcePixels.height, (evt.clientY - rect.top) * scaleY)),
        hitRadius: Math.max(ocr.sourcePixels.width, ocr.sourcePixels.height) * 0.06,
      };
    };

    canvas.addEventListener('pointerdown', (evt) => {
      if (!ocr.corners || !ocr.sourcePixels) return;
      const pt = getImgCoords(evt);
      if (!pt) return;
      let bestIdx = -1;
      let bestDist = pt.hitRadius;
      ocr.corners.forEach((c, idx) => {
        const d = Math.hypot(c.x - pt.x, c.y - pt.y);
        if (d <= bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });
      if (bestIdx >= 0) {
        ocr.draggingCorner = bestIdx;
        canvas.setPointerCapture?.(evt.pointerId);
        evt.preventDefault();
        drawSourceCanvas();
      }
    });

    canvas.addEventListener('pointermove', (evt) => {
      if (ocr.draggingCorner < 0 || !ocr.corners) return;
      const pt = getImgCoords(evt);
      if (!pt) return;
      ocr.corners[ocr.draggingCorner] = { x: Math.round(pt.x), y: Math.round(pt.y) };
      drawSourceCanvas();
    });

    const finishDrag = (evt) => {
      if (ocr.draggingCorner < 0) return;
      ocr.draggingCorner = -1;
      try { canvas.releasePointerCapture?.(evt.pointerId); } catch (_) {}
      runStage1FromCorners();
    };
    canvas.addEventListener('pointerup', finishDrag);
    canvas.addEventListener('pointercancel', finishDrag);
  }

  function initEvents() {
    byId('btnOcrPickFile')?.addEventListener('click', () => byId('fileInputOcrImg')?.click());
    byId('fileInputOcrImg')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) ingestImageBlob(file);
      e.target.value = '';
    });

    const dropZone = byId('ocrDropZone');
    if (dropZone) {
      dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('is-dragover');
      });
      dropZone.addEventListener('dragleave', () => dropZone.classList.remove('is-dragover'));
      dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('is-dragover');
        const file = [...(e.dataTransfer?.files || [])].find((f) => f.type.startsWith('image/'));
        if (file) ingestImageBlob(file);
      });
    }

    byId('btnOcrPasteImg')?.addEventListener('click', async () => {
      const errEl = byId('ocrErrorMsg');
      if (errEl) errEl.hidden = true;
      try {
        if (!navigator.clipboard?.read) throw new Error('unsupported');
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imgType = item.types.find((tp) => tp.startsWith('image/'));
          if (imgType) {
            const blob = await item.getType(imgType);
            await ingestImageBlob(blob);
            return;
          }
        }
        throw new Error('no_image');
      } catch (_) {
        if (errEl) {
          errEl.textContent = tr('ocrErrClipboardNoImg');
          errEl.hidden = false;
        }
      }
    });

    // Global Ctrl+V clipboard image paste support!
    window.addEventListener('paste', (e) => {
      const items = [...(e.clipboardData?.items || [])];
      const imgItem = items.find((it) => it.kind === 'file' && it.type.startsWith('image/'));
      if (!imgItem) return;
      const activeTag = document.activeElement?.tagName || '';
      const inOtherTextInput = (activeTag === 'INPUT' || activeTag === 'TEXTAREA') && document.activeElement?.id !== 'ocrFenOutput';
      const modalOpen = byId('modalLoad')?.open;
      if (!modalOpen && inOtherTextInput) return;
      const blob = imgItem.getAsFile();
      if (!blob) return;
      e.preventDefault();
      onOpenImageTab?.();
      ingestImageBlob(blob);
    });

    byId('btnOcrAutoCorners')?.addEventListener('click', () => {
      if (!ocr.sourcePixels) return;
      const det = detectChessboardCorners(ocr.sourcePixels);
      ocr.corners = det.corners.map((p) => ({ x: p.x, y: p.y }));
      runStage1FromCorners();
    });

    byId('btnOcrFullCorners')?.addEventListener('click', () => {
      if (!ocr.sourcePixels) return;
      const w = ocr.sourcePixels.width;
      const h = ocr.sourcePixels.height;
      ocr.corners = [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: h },
        { x: 0, y: h },
      ];
      runStage1FromCorners();
    });

    byId('btnOcrOrientWhite')?.addEventListener('click', () => {
      if (ocr.orientation === 'white') return;
      ocr.orientation = 'white';
      ocr.matrix = flipMatrix180(ocr.matrix);
      ocr.confidences = flipMatrix180(ocr.confidences);
      ocr.candidates = flipMatrix180(ocr.candidates);
      if (!ocr.castlingTouchedByUser) ocr.castling = inferDefaultCastling(ocr.matrix);
      renderEditorBoardAndControls();
    });

    byId('btnOcrOrientBlack')?.addEventListener('click', () => {
      if (ocr.orientation === 'black') return;
      ocr.orientation = 'black';
      ocr.matrix = flipMatrix180(ocr.matrix);
      ocr.confidences = flipMatrix180(ocr.confidences);
      ocr.candidates = flipMatrix180(ocr.candidates);
      if (!ocr.castlingTouchedByUser) ocr.castling = inferDefaultCastling(ocr.matrix);
      renderEditorBoardAndControls();
    });

    byId('btnOcrTurnW')?.addEventListener('click', () => {
      ocr.turn = 'w';
      renderEditorBoardAndControls();
    });
    byId('btnOcrTurnB')?.addEventListener('click', () => {
      ocr.turn = 'b';
      renderEditorBoardAndControls();
    });

    for (const flag of ['K', 'Q', 'k', 'q']) {
      byId(`btnOcrCastle_${flag}`)?.addEventListener('click', () => {
        ocr.castlingTouchedByUser = true;
        const set = new Set(ocr.castling === '-' ? [] : ocr.castling.split(''));
        if (set.has(flag)) set.delete(flag);
        else set.add(flag);
        ocr.castling = ['K', 'Q', 'k', 'q'].filter((ch) => set.has(ch)).join('') || '-';
        renderEditorBoardAndControls();
      });
    }

    byId('btnOcrResetFromImg')?.addEventListener('click', () => {
      if (ocr.sourcePixels && ocr.corners) {
        ocr.castlingTouchedByUser = false;
        runStage1FromCorners();
      }
    });

    byId('btnOcrClearBoard')?.addEventListener('click', () => {
      ocr.matrix = Array.from({ length: 8 }, () => new Array(8).fill('.'));
      ocr.confidences = Array.from({ length: 8 }, () => new Array(8).fill(1));
      if (!ocr.castlingTouchedByUser) ocr.castling = '-';
      renderEditorBoardAndControls();
    });

    byId('btnOcrVisionBoost')?.addEventListener('click', runVisionBoost);

    byId('ocrFenOutput')?.addEventListener('input', (e) => {
      const parsed = parseFenToState(e.target.value);
      if (!parsed) return;
      ocr.matrix = parsed.matrix;
      ocr.confidences = Array.from({ length: 8 }, () => new Array(8).fill(1));
      ocr.turn = parsed.turn;
      ocr.castling = parsed.castling;
      ocr.fullmove = parsed.fullmove;
      renderEditorBoardAndControls();
    });

    byId('btnOcrCopyFen')?.addEventListener('click', async () => {
      const val = byId('ocrFenOutput')?.value || '';
      if (!val) return;
      try {
        await navigator.clipboard.writeText(val);
        const btn = byId('btnOcrCopyFen');
        if (btn) {
          btn.textContent = tr('copied');
          setTimeout(() => { btn.textContent = tr('copyFen'); }, 1400);
        }
      } catch (_) {}
    });

    byId('btnOcrApplyFen')?.addEventListener('click', async () => {
      const fen = buildFen({
        matrix: ocr.matrix,
        turn: ocr.turn,
        castling: ocr.castling,
        ep: '-',
        halfmove: 0,
        fullmove: ocr.fullmove,
      });
      const err = await onApplyFen(fen);
      const errEl = byId('ocrErrorMsg');
      if (err && errEl) {
        errEl.textContent = err;
        errEl.hidden = false;
      } else if (errEl) {
        errEl.hidden = true;
      }
    });

    bindCanvasCornerDrag();
  }

  initEvents();

  return {
    render: renderOcrWorkspace,
    ingestImageBlob,
    getState: () => ocr,
  };
}
