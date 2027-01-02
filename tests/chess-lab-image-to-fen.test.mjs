import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import * as esmCore from '../public/8zChess-lab/image-to-fen-core.js';
import { createImageToFenController } from '../public/8zChess-lab/image-to-fen-ui.js';
import { t as tr8z } from '../public/8zChess-lab/i18n.js';
import geminiEndpoint, { parseVisionBoardResponse, quotaInfo } from '../functions/chess-lab-gemini.mjs';
import * as prodCore from '../public/8zChess/image-to-fen-core.js';
import { createImageToFenController as createProdImageToFenController } from '../public/8zChess/image-to-fen-ui.js';
import { t as tr8zProd } from '../public/8zChess/i18n.js';
import prodGeminiEndpoint, { parseVisionBoardResponse as parseProdVisionBoardResponse } from '../functions/chess-gemini.mjs';

const require = createRequire(import.meta.url);
const cjsCore = require('../public/chess-lab/js/8zc-image-fen-core.js');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

const REAL_IMAGES = [
  {
    name: '8zChess Desktop Screenshot (uploaded_media_1798835462671.jpg — arrow f5->e5, +31099* badge on e5, olive f4/g4)',
    path: 'C:/Users/iemcc/.gemini/antigravity-cli/brain/b1404c09-db5e-42fb-81c3-190d70889f68/.user_uploaded/uploaded_media_1798835462671.jpg',
    expectedPlacement: '3r4/1P2p3/7p/2K2Q2/6p1/6k1/8/8',
    expectedFen: '3r4/1P2p3/7p/2K2Q2/6p1/6k1/8/8 w - - 0 77',
    turn: 'w',
    fullmove: 77,
  },
  {
    name: '8zChess Mobile Screenshot (8zchess-1.webp — all 12 piece types)',
    path: 'C:/8Z/staging_g22_apps_20270102/apps/assets/screens/8zchess-1.webp',
    expectedPlacement: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR',
    expectedFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    turn: 'w',
    fullmove: 1,
  },
  {
    name: 'ChessBest Mobile Screenshot (chessbest-1.webp — Wikipedia pieces + 5 on-board eval badges 0- / +1-*)',
    path: 'C:/8Z/staging_g22_apps_20270102/apps/assets/screens/chessbest-1.webp',
    expectedPlacement: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR',
    expectedFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    turn: 'w',
    fullmove: 1,
  },
];

function decodeImageViaPillow(imgPath) {
  const py = [
    'import ctypes, os, sys, struct',
    'from PIL import Image',
    'if os.name == "nt": ctypes.windll.kernel32.SetProcessAffinityMask(ctypes.windll.kernel32.GetCurrentProcess(), ctypes.c_size_t(0xF00))',
    'im = Image.open(sys.argv[1]).convert("RGBA")',
    'w, h = im.size',
    'if max(w, h) > 1600:',
    '    s = 1600.0 / max(w, h)',
    '    w, h = round(w * s), round(h * s)',
    '    im = im.resize((w, h), Image.Resampling.BILINEAR)',
    'sys.stdout.buffer.write(struct.pack("<II", w, h))',
    'sys.stdout.buffer.write(im.tobytes())',
  ].join('\n');
  const buf = execFileSync('python', ['-c', py, imgPath], { maxBuffer: 32 * 1024 * 1024 });
  const width = buf.readUInt32LE(0);
  const height = buf.readUInt32LE(4);
  const data = new Uint8ClampedArray(buf.buffer, buf.byteOffset + 8, width * height * 4);
  return { width, height, data };
}

function renderSyntheticBoardViaPillow({ fen, orientation = 'white', light = [238, 238, 210], dark = [118, 150, 86], skew = false }) {
  const wikiDir = path.join(REPO_ROOT, 'public/chess-lab/img/chesspieces/wikipedia').replace(/\\/g, '/');
  const py = `
import ctypes, os, sys, struct
from PIL import Image
if os.name == "nt":
    ctypes.windll.kernel32.SetProcessAffinityMask(ctypes.windll.kernel32.GetCurrentProcess(), ctypes.c_size_t(0xF00))
fen = sys.argv[1].split()[0]
orient = sys.argv[2]
light = tuple(map(int, sys.argv[3].split(",")))
dark = tuple(map(int, sys.argv[4].split(",")))
skew = sys.argv[5] == "1"
wiki = sys.argv[6]

rows = []
for r_str in fen.split("/"):
    row = []
    for ch in r_str:
        if ch.isdigit(): row.extend(["."] * int(ch))
        else: row.append(ch)
    rows.append(row)

if orient == "black":
    rows = [list(reversed(r)) for r in reversed(rows)]

S = 72
B = S * 8
board = Image.new("RGBA", (B, B), (0, 0, 0, 255))
for r in range(8):
    for c in range(8):
        bg = light if ((r + c) % 2 == 0) else dark
        sq = Image.new("RGBA", (S, S), bg + (255,))
        p = rows[r][c]
        if p != ".":
            prefix = "w" if p.isupper() else "b"
            p_im = Image.open(f"{wiki}/{prefix}{p.upper()}.png").convert("RGBA").resize((int(S*0.88), int(S*0.88)), Image.Resampling.BILINEAR)
            off = (S - p_im.size[0]) // 2
            sq.alpha_composite(p_im, (off, off))
        board.paste(sq, (c * S, r * S))

canvas = Image.new("RGBA", (760, 720), (18, 24, 32, 255))
ox, oy = 92, 72
if not skew:
    canvas.paste(board, (ox, oy))
    corners = [(ox, oy), (ox + B, oy), (ox + B, oy + B), (ox, oy + B)]
else:
    # True 2D projective camera homography via PIL Image.Transform.PERSPECTIVE (pinhole-free!)
    corners = [(108, 66), (656, 80), (674, 650), (84, 636)]
    # Solve 8x8 homography mapping destination canvas (x, y) -> source board (u, v)
    src_pts = [(0.0, 0.0), (float(B), 0.0), (float(B), float(B)), (0.0, float(B))]
    A = []
    for (dx, dy), (sx, sy) in zip(corners, src_pts):
        A.append([dx, dy, 1.0, 0.0, 0.0, 0.0, -dx*sx, -dy*sx, sx])
        A.append([0.0, 0.0, 0.0, dx, dy, 1.0, -dx*sy, -dy*sy, sy])
    for col in range(8):
        piv = max(range(col, 8), key=lambda r: abs(A[r][col]))
        A[col], A[piv] = A[piv], A[col]
        div = A[col][col]
        for j in range(col, 9): A[col][j] /= div
        for r in range(8):
            if r != col and A[r][col] != 0:
                f = A[r][col]
                for j in range(col, 9): A[r][j] -= f * A[col][j]
    coeffs = [A[i][8] for i in range(8)]
    warped_layer = board.transform((760, 720), Image.Transform.PERSPECTIVE, coeffs, Image.Resampling.BILINEAR)
    mask_layer = Image.new("L", (B, B), 255).transform((760, 720), Image.Transform.PERSPECTIVE, coeffs, Image.Resampling.BILINEAR)
    canvas.paste(warped_layer, (0, 0), mask_layer)

w, h = canvas.size
flat_c = [coord for pt in corners for coord in pt]
sys.stdout.buffer.write(struct.pack("<IIIIIIIIII", w, h, *flat_c))
sys.stdout.buffer.write(canvas.tobytes())
`;
  const buf = execFileSync(
    'python',
    ['-c', py, fen, orientation, light.join(','), dark.join(','), skew ? '1' : '0', wikiDir],
    { maxBuffer: 24 * 1024 * 1024 }
  );
  const width = buf.readUInt32LE(0);
  const height = buf.readUInt32LE(4);
  const corners = [
    { x: buf.readUInt32LE(8), y: buf.readUInt32LE(12) },
    { x: buf.readUInt32LE(16), y: buf.readUInt32LE(20) },
    { x: buf.readUInt32LE(24), y: buf.readUInt32LE(28) },
    { x: buf.readUInt32LE(32), y: buf.readUInt32LE(36) },
  ];
  const data = new Uint8ClampedArray(buf.buffer, buf.byteOffset + 40, width * height * 4);
  return { img: { width, height, data }, corners };
}

function squareAccuracy(matrixA, matrixB) {
  let hits = 0;
  const mismatches = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (matrixA[r][c] === matrixB[r][c]) hits++;
      else mismatches.push(`${String.fromCharCode(97 + c)}${8 - r}: got=${matrixA[r][c]} exp=${matrixB[r][c]}`);
    }
  }
  return { hits, total: 64, pct: (hits / 64) * 100, mismatches };
}

// Zero-dependency lightweight DOM mock for running both 8zChess Lab and ChessBest Lab UI controllers in Node
function createMiniDom(initialIds = []) {
  const byIdMap = new Map();

  class MiniClassList {
    constructor(el) { this.el = el; }
    _set() { return new Set(String(this.el.className || '').split(/\s+/).filter(Boolean)); }
    _commit(s) { this.el.className = [...s].join(' '); }
    add(...names) { const s = this._set(); names.forEach((n) => s.add(n)); this._commit(s); }
    remove(...names) { const s = this._set(); names.forEach((n) => s.delete(n)); this._commit(s); }
    contains(name) { return this._set().has(name); }
    toggle(name, force) {
      const s = this._set();
      const shouldHave = force === undefined ? !s.has(name) : Boolean(force);
      if (shouldHave) s.add(name); else s.delete(name);
      this._commit(s);
      return shouldHave;
    }
  }

  class MiniElement {
    constructor(tag = 'div', doc = null) {
      this.tagName = String(tag).toUpperCase();
      this.ownerDocument = doc;
      this._id = '';
      this.className = '';
      this.classList = new MiniClassList(this);
      this.dataset = {};
      this.attributes = new Map();
      this.children = [];
      this.parentElement = null;
      this.listeners = new Map();
      this.textContent = '';
      this._innerHTML = '';
      this.value = '';
      this.hidden = false;
      this.disabled = false;
      this.open = false;
      this.title = '';
      this.width = 360;
      this.height = 360;
    }
    get id() { return this._id; }
    set id(v) {
      this._id = String(v || '');
      if (this._id && this.ownerDocument) byIdMap.set(this._id, this);
    }
    get innerHTML() { return this._innerHTML; }
    set innerHTML(html) {
      this._innerHTML = String(html || '');
      this.children = [];
      // Register any id="..." elements inside injected dialog template
      const re = /<([a-z0-9]+)\b([^>]*)>/gi;
      let m;
      while ((m = re.exec(this._innerHTML)) !== null) {
        const attrs = m[2];
        const idMatch = attrs.match(/\bid="([^"]+)"/);
        if (idMatch) {
          const child = new MiniElement(m[1], this.ownerDocument);
          const clsMatch = attrs.match(/\bclass="([^"]+)"/);
          if (clsMatch) child.className = clsMatch[1];
          if (/\bhidden\b/.test(attrs)) child.hidden = true;
          if (/\bdisabled\b/.test(attrs)) child.disabled = true;
          child.id = idMatch[1];
          this.appendChild(child);
        }
      }
    }
    setAttribute(k, v) { this.attributes.set(k, String(v)); if (k === 'id') this.id = v; }
    getAttribute(k) { return this.attributes.get(k) ?? null; }
    appendChild(child) {
      child.parentElement = this;
      this.children.push(child);
      if (child.id && this.ownerDocument) byIdMap.set(child.id, child);
      return child;
    }
    replaceChildren(...nodes) {
      this.children = [];
      nodes.forEach((n) => this.appendChild(n));
    }
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(fn);
    }
    dispatchEvent(evt) {
      const e = Object.assign({ preventDefault() {}, stopPropagation() {}, target: this }, evt);
      for (const fn of this.listeners.get(e.type) || []) fn(e);
    }
    click() {
      if (this.disabled) return;
      this.dispatchEvent({ type: 'click' });
    }
    showModal() { this.open = true; }
    close() { this.open = false; }
    getBoundingClientRect() { return { left: 0, top: 0, right: 360, bottom: 360, width: 360, height: 360 }; }
    getContext() {
      return {
        fillRect() {}, clearRect() {}, drawImage() {}, save() {}, restore() {},
        beginPath() {}, rect() {}, moveTo() {}, lineTo() {}, closePath() {},
        fill() {}, stroke() {}, arc() {}, fillText() {}, putImageData() {},
        getImageData: (_x, _y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      };
    }
    toDataURL() { return 'data:image/jpeg;base64,' + Buffer.alloc(96, 0x55).toString('base64'); }
    querySelectorAll(sel) {
      const out = [];
      const visit = (node) => {
        for (const ch of node.children) {
          if (sel.startsWith('.') && ch.classList.contains(sel.slice(1))) out.push(ch);
          const sqM = sel.match(/^\[data-square="([^"]+)"\]$/);
          if (sqM && ch.dataset.square === sqM[1]) out.push(ch);
          visit(ch);
        }
      };
      visit(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }

  const document = {
    readyState: 'complete',
    documentElement: { lang: 'sl' },
    activeElement: null,
    listeners: new Map(),
    body: null,
    createElement(tag) { return new MiniElement(tag, document); },
    getElementById(id) { return byIdMap.get(id) || null; },
    querySelector() { return null; },
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(fn);
    },
    dispatchEvent(evt) {
      for (const fn of this.listeners.get(evt.type) || []) fn(evt);
    },
  };
  document.body = new MiniElement('body', document);
  for (const id of initialIds) {
    const el = new MiniElement(id.includes('Canvas') ? 'canvas' : 'div', document);
    el.id = id;
    document.body.appendChild(el);
  }
  return { document, byIdMap };
}

test('Real screenshots on disk: 8x8 grid detector + deterministic Stage-1 classifier achieve 64/64 exact FEN', () => {
  for (const item of REAL_IMAGES) {
    assert.ok(fs.existsSync(item.path), `Expected real test screenshot at ${item.path}`);
    const img = decodeImageViaPillow(item.path);
    const resEsm = esmCore.recognizeChessboardImage(img, { turn: item.turn, fullmove: item.fullmove });
    const resCjs = cjsCore.recognizeChessboardImage(img, { turn: item.turn, fullmove: item.fullmove });

    assert.equal(resEsm.detection.detected, true, `${item.name}: board should be detected`);
    assert.equal(resEsm.fen, resCjs.fen, `${item.name}: 8zChess ESM and ChessBest CJS cores must be bit-identical`);

    const expectedState = esmCore.parseFenToState(item.expectedFen);
    const acc = squareAccuracy(resEsm.matrix, expectedState.matrix);
    assert.equal(
      acc.hits,
      64,
      `${item.name}: expected 64/64 squares, got ${acc.hits}/64 (${acc.pct.toFixed(1)}%) — mismatches: ${acc.mismatches.join(', ')}`
    );
    assert.equal(resEsm.placement, item.expectedPlacement, `${item.name}: placement mismatch`);
    assert.equal(resEsm.fen, item.expectedFen, `${item.name}: full FEN mismatch`);
    assert.equal(resEsm.validation.valid, true, `${item.name}: position must validate as legal`);
  }
});

test('Multi-theme (Chess.com green & Lichess wood), flipped Black-at-bottom, and 4-corner perspective homography recover 64/64 exact FEN', () => {
  const targetFen = 'r1bq1rk1/pp2ppbp/2np1np1/8/2BNP3/2N1BP2/PPPQ2PP/R3K2R b KQ - 0 9';
  const expected = esmCore.parseFenToState(targetFen);

  // 1) Chess.com green/cream theme, Black at bottom
  const greenFlip = renderSyntheticBoardViaPillow({
    fen: targetFen,
    orientation: 'black',
    light: [238, 238, 210],
    dark: [118, 150, 86],
  });
  const resFlip = esmCore.recognizeChessboardImage(greenFlip.img, {
    orientation: 'black',
    turn: 'b',
    castling: 'KQ',
    fullmove: 9,
  });
  assert.equal(squareAccuracy(resFlip.matrix, expected.matrix).hits, 64);
  assert.equal(resFlip.fen, targetFen);

  // 2) Lichess wood/tan theme (#f0d9b5 / #b58863) with 4-corner projective perspective trapezoid skew!
  const woodSkew = renderSyntheticBoardViaPillow({
    fen: targetFen,
    orientation: 'white',
    light: [240, 217, 181],
    dark: [181, 136, 99],
    skew: true,
  });
  const resSkew = esmCore.recognizeChessboardImage(woodSkew.img, {
    corners: woodSkew.corners,
    orientation: 'white',
    turn: 'b',
    castling: 'KQ',
    fullmove: 9,
  });
  const skewAcc = squareAccuracy(resSkew.matrix, expected.matrix);
  assert.equal(skewAcc.hits, 64, `woodSkew mismatches: ${skewAcc.mismatches.join(', ')}`);
  assert.equal(resSkew.fen, targetFen);
});

test('Low-confidence squares are flagged below threshold and legality validator catches missing/illegal kings', () => {
  const warped = { width: 512, height: 512, data: new Uint8ClampedArray(512 * 512 * 4) };
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const isLight = (((y >> 6) + (x >> 6)) & 1) === 0;
      const rgb = isLight ? [230, 238, 245] : [93, 132, 168];
      const i = (y * 512 + x) * 4;
      warped.data[i] = rgb[0];
      warped.data[i + 1] = rgb[1];
      warped.data[i + 2] = rgb[2];
      warped.data[i + 3] = 255;
    }
  }
  for (let y = 4 * 64 + 14; y < 4 * 64 + 57; y++) {
    for (let x = 4 * 64 + 18; x < 4 * 64 + 46; x++) {
      const i = (y * 512 + x) * 4;
      warped.data[i] = 132;
      warped.data[i + 1] = 132;
      warped.data[i + 2] = 132;
    }
  }
  const classified = esmCore.classifyWarpedBoard(warped);
  assert.ok(classified.lowConfidenceSquares.some((sq) => sq.square === 'e4'));

  const invalidVal = esmCore.validateChessPosition(classified.matrix, 'w');
  assert.equal(invalidVal.valid, false);
  assert.ok(invalidVal.errors.includes('missing_white_king'));
  assert.ok(invalidVal.errors.includes('missing_black_king'));

  // Opponent king already in check (White to move, Black king on g3 attacked by White Queen on e5)
  const illegalCheck = esmCore.parseFenToState('3r4/1P2p3/7p/2K1Q3/6p1/6k1/8/8 w - - 0 77');
  const valCheck = esmCore.validateChessPosition(illegalCheck.matrix, 'w');
  assert.equal(valCheck.valid, false);
  assert.ok(valCheck.errors.includes('opponent_king_in_check'));
});

test('LAB Gemini Vision endpoint supports vision_fen without leaking secrets and preserves chat compatibility', async () => {
  const parsed = parseVisionBoardResponse('```json\n{"visualRows":["...r....",".P..p...",".......p","..K..Q..","......p.","......k.","........","........"],"uncertainCells":[[3,5]],"detectedOrientation":"white"}\n```');
  assert.ok(parsed);
  assert.equal(esmCore.matrixToPlacement(parsed.visualMatrix), '3r4/1P2p3/7p/2K2Q2/6p1/6k1/8/8');
  assert.deepEqual(parsed.uncertainCells, [[3, 5]]);

  const realFetch = globalThis.fetch;
  const realNetlify = globalThis.Netlify;
  const envReads = [];
  globalThis.Netlify = {
    env: {
      get: (name) => {
        envReads.push(name);
        return name === 'GEMINI_API_CHESS' ? 'unit-test-secret-key' : undefined;
      },
    },
  };

  let upstreamBody = null;
  globalThis.fetch = async (_url, opts) => {
    upstreamBody = JSON.parse(opts.body);
    return Response.json({
      modelVersion: 'gemini-3.5-flash-lite',
      candidates: [{
        finishReason: 'STOP',
        content: {
          parts: [{
            text: JSON.stringify({
              visualRows: ['...r....', '.P..p...', '.......p', '..K..Q..', '......p.', '......k.', '........', '........'],
              uncertainCells: [],
              detectedOrientation: 'white',
            }),
          }],
        },
      }],
    });
  };

  try {
    const healthRes = await geminiEndpoint(new Request('https://www.mdlxdcc.org/.netlify/functions/chess-lab-gemini'));
    const healthJson = await healthRes.json();
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.visionSupported, true);
    assert.doesNotMatch(JSON.stringify(healthJson), /unit-test-secret-key/);

    const fakeImgB64 = Buffer.alloc(120, 0x42).toString('base64');
    const visionReq = new Request('https://www.mdlxdcc.org/.netlify/functions/chess-lab-gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://www.chessbest.org' },
      body: JSON.stringify({ mode: 'vision_fen', mimeType: 'image/jpeg', imageBase64: fakeImgB64, orientation: 'white' }),
    });
    const visionRes = await geminiEndpoint(visionReq);
    const visionData = await visionRes.json();
    assert.equal(visionRes.status, 200);
    assert.equal(visionData.ok, true);
    assert.equal(esmCore.matrixToPlacement(visionData.visualMatrix), '3r4/1P2p3/7p/2K2Q2/6p1/6k1/8/8');
    assert.equal(upstreamBody.contents[0].parts[0].inline_data.mime_type, 'image/jpeg');
    assert.equal(envReads.includes('GEMINI_API_KEY'), false, 'Must use GEMINI_API_CHESS only');
    assert.equal(quotaInfo({ message: 'limit: 0' }).kind, 'unavailable');
  } finally {
    globalThis.fetch = realFetch;
    globalThis.Netlify = realNetlify;
  }
});

test('8zChess Lab Image->FEN UI controller highlights low-confidence squares with orange border, supports click-to-edit & orientation flip, and applies FEN', async () => {
  const html8z = fs.readFileSync(path.join(REPO_ROOT, 'public/8zChess-lab/index.html'), 'utf8');
  const css8z = fs.readFileSync(path.join(REPO_ROOT, 'public/8zChess-lab/styles.css'), 'utf8');
  assert.match(html8z, /id="btnLoadTabImageFen"/);
  assert.match(css8z, /\.ocr-sq\.is-low-conf\s*\{[\s\S]*?#ff8c00/);

  const ids = [
    'modalLoad', 'btnOcrPickFile', 'fileInputOcrImg', 'ocrDropZone', 'btnOcrPasteImg',
    'ocrErrorMsg', 'ocrEngineStatus', 'btnOcrVisionBoost', 'ocrConfidenceBanner',
    'ocrWorkspace', 'ocrCanvasCard', 'ocrCornerHeading', 'btnOcrAutoCorners',
    'btnOcrFullCorners', 'ocrSourceCanvas', 'ocrCornerHelp', 'ocrEditorHeading',
    'btnOcrResetFromImg', 'btnOcrClearBoard', 'ocrPalette', 'ocrEditorGrid',
    'ocrOrientLabel', 'btnOcrOrientWhite', 'btnOcrOrientBlack', 'ocrTurnLabel',
    'btnOcrTurnW', 'btnOcrTurnB', 'ocrCastlingLabel', 'btnOcrCastle_K', 'btnOcrCastle_Q',
    'btnOcrCastle_k', 'btnOcrCastle_q', 'ocrFenLabel', 'ocrFenOutput', 'btnOcrCopyFen',
    'ocrValidationStatus', 'btnOcrApplyFen',
  ];
  const { document } = createMiniDom(ids);
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  globalThis.document = document;
  globalThis.window = { addEventListener() {} };

  try {
    let appliedFen = null;
    const ctrl = createImageToFenController({
      tr: (k, vars) => tr8z('sl', k, vars),
      onApplyFen: async (fen) => { appliedFen = fen; return null; },
      onOpenImageTab: () => {},
    });
    const st = ctrl.getState();
    const parsed = esmCore.parseFenToState('3r4/1P2p3/7p/2K2Q2/6p1/6k1/8/8 w - - 0 77');
    st.matrix = parsed.matrix;
    st.fullmove = 77;
    st.sourcePixels = { width: 512, height: 512, data: new Uint8ClampedArray(16) };
    st.confidences[3][5] = 0.62; // f5 low confidence (< 0.80)
    ctrl.render();

    const grid = document.getElementById('ocrEditorGrid');
    const f5Cell = grid.children.find((el) => el.dataset.square === 'f5');
    assert.ok(f5Cell.classList.contains('is-low-conf'), 'f5 must have .is-low-conf orange border');
    assert.match(document.getElementById('ocrConfidenceBanner').textContent, /oranžni rob/);

    // Select White Queen tool and click f5 twice (clear -> confirm Q) to clear low-confidence border
    const wqBtn = document.getElementById('ocrPalette').children.find((b) => b.dataset.toolId === 'wQ');
    wqBtn.click();
    f5Cell.click(); // clears Q -> '.'
    document.getElementById('ocrEditorGrid').children.find((el) => el.dataset.square === 'f5').click(); // sets '.' -> 'Q'
    const f5After = document.getElementById('ocrEditorGrid').children.find((el) => el.dataset.square === 'f5');
    assert.equal(f5After.classList.contains('is-low-conf'), false, 'Human edit clears orange border');

    // Orientation flip 180° + back
    document.getElementById('btnOcrOrientBlack').click();
    assert.equal(ctrl.getState().orientation, 'black');
    document.getElementById('btnOcrOrientWhite').click();
    assert.equal(ctrl.getState().orientation, 'white');

    document.getElementById('btnOcrApplyFen').click();
    await new Promise((r) => setImmediate(r));
    assert.equal(appliedFen, '3r4/1P2p3/7p/2K2Q2/6p1/6k1/8/8 w - - 0 77');
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
  }
});

test('ChessBest Lab Image->FEN UI mounts dialog, enforces orange low-confidence border, loads FEN via ChessLabHost, and passes PWA release SHA-256 check', () => {
  const htmlCb = fs.readFileSync(path.join(REPO_ROOT, 'public/chess-lab/index.html'), 'utf8');
  const cssCb = fs.readFileSync(path.join(REPO_ROOT, 'public/chess-lab/css/8zc-image-fen.css'), 'utf8');
  assert.match(htmlCb, /id="btnBoardImageFen"/);
  assert.match(htmlCb, /id="btnImageFen"/);
  assert.match(cssCb, /\.cb-ocr-sq\.is-low-conf\s*\{[\s\S]*?#ff8c00/);

  // Verify public/chess-lab/release.json includes the 3 new assets and every SHA-256 matches on disk
  const release = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/chess-lab/release.json'), 'utf8'));
  for (const requiredAsset of ['css/8zc-image-fen.css', 'js/8zc-image-fen-core.js', 'js/8zc-image-fen-ui.js']) {
    assert.ok(release.assets_sha256[requiredAsset], `release.json must list ${requiredAsset}`);
    const actualSha = crypto.createHash('sha256').update(fs.readFileSync(path.join(REPO_ROOT, 'public/chess-lab', requiredAsset))).digest('hex');
    assert.equal(actualSha, release.assets_sha256[requiredAsset], `${requiredAsset} SHA-256 must match release.json`);
  }
  const swSha = crypto.createHash('sha256').update(fs.readFileSync(path.join(REPO_ROOT, 'public/chess-lab/sw.js'))).digest('hex');
  assert.equal(swSha, release.worker_sha256, 'public/chess-lab/sw.js SHA-256 must match release.json');

  // Execute 8zc-image-fen-ui.js inside lightweight VM window context
  const { document } = createMiniDom(['btnBoardImageFen', 'btnImageFen']);
  let loadedFen = null;
  const win = {
    document,
    ChessImageFenCore: cjsCore,
    ChessLanguage: { getLanguage: () => 'sl' },
    ChessLabHost: { loadFenPosition: (fen) => { loadedFen = fen; return fen; } },
    addEventListener() {},
  };
  win.globalThis = win;
  win.window = win;
  const uiCode = fs.readFileSync(path.join(REPO_ROOT, 'public/chess-lab/js/8zc-image-fen-ui.js'), 'utf8');
  vm.runInNewContext(uiCode, win);

  assert.ok(win.ChessImageFenUI, 'ChessImageFenUI must attach to window');
  document.getElementById('btnBoardImageFen').click();
  const dlg = document.getElementById('imageFenDialog');
  assert.equal(dlg.open, true);

  const st = win.ChessImageFenUI.getState();
  const parsed = cjsCore.parseFenToState('3r4/1P2p3/7p/2K2Q2/6p1/6k1/8/8 w - - 0 77');
  st.matrix = parsed.matrix;
  st.fullmove = 77;
  st.sourcePixels = { width: 512, height: 512, data: new Uint8ClampedArray(16) };
  st.confidences[3][5] = 0.64; // f5 low confidence
  win.ChessImageFenUI.open();

  const f5Btn = document.getElementById('cbOcrEditorGrid').children.find((el) => el.dataset.square === 'f5');
  assert.ok(f5Btn.classList.contains('is-low-conf'), 'ChessBest Lab f5 must have .is-low-conf orange border');

  const wqTool = document.getElementById('cbOcrPalette').children.find((b) => b.title === 'Q');
  wqTool.click();
  f5Btn.click();
  document.getElementById('cbOcrEditorGrid').children.find((el) => el.dataset.square === 'f5').click();
  const f5Edited = document.getElementById('cbOcrEditorGrid').children.find((el) => el.dataset.square === 'f5');
  assert.equal(f5Edited.classList.contains('is-low-conf'), false);

  document.getElementById('cbOcrApplyBtn').click();
  assert.equal(loadedFen, '3r4/1P2p3/7p/2K2Q2/6p1/6k1/8/8 w - - 0 77');
});

test('8zChess PROD (v1.9.8) Image->FEN OCR, functions/chess-gemini.mjs vision_fen, PROD identity invariants, and ChessBest PROD 0-byte diff guard', async () => {
  // 1) ChessBest PROD (public/chess) must remain 100% untouched
  const chessBestProdDiff = execFileSync(
    'git',
    ['diff', '--name-only', 'HEAD', '--', 'public/chess'],
    { cwd: REPO_ROOT, encoding: 'utf8' }
  ).trim();
  assert.equal(chessBestProdDiff, '', `public/chess (ChessBest PROD) must remain 100% untouched, found diff in: ${chessBestProdDiff}`);

  // 2) Strict 8zChess PROD (public/8zChess) identity audit: :18845 only, /8zChess/ only, /.netlify/functions/chess-gemini only, v1.9.8
  const prodDir = path.join(REPO_ROOT, 'public/8zChess');
  for (const entry of fs.readdirSync(prodDir)) {
    const full = path.join(prodDir, entry);
    if (fs.statSync(full).isDirectory()) continue;
    const txt = fs.readFileSync(full, 'utf8');
    assert.doesNotMatch(txt, /18846/, `PROD ${entry} must NEVER reference port 18846`);
    assert.doesNotMatch(txt, /8zChess-lab|8zchess-lab/, `PROD ${entry} must NEVER reference /8zChess-lab`);
    assert.doesNotMatch(txt, /chess-lab-gemini/, `PROD ${entry} must NEVER reference chess-lab-gemini`);
    assert.doesNotMatch(txt, /8zchess_lab/, `PROD ${entry} must NEVER use LAB storage keys`);
  }

  const prodHtml = fs.readFileSync(path.join(prodDir, 'index.html'), 'utf8');
  const prodApp = fs.readFileSync(path.join(prodDir, 'app.js'), 'utf8');
  const prodSw = fs.readFileSync(path.join(prodDir, 'sw.js'), 'utf8');
  assert.doesNotMatch(prodHtml, /brand-lab-badge/, 'PROD index.html must NOT render LAB header badge');
  assert.match(prodHtml, /8zChess v1\.9\.8/);
  assert.match(prodHtml, /id="btnLoadTabImageFen"/);
  assert.match(prodApp, /appVersion:\s*'v1\.9\.8'/);
  assert.match(prodApp, /visionEndpoint:\s*'\/\.netlify\/functions\/chess-gemini'/);
  assert.match(prodApp, /http:\/\/127\.0\.0\.1:18845/);
  assert.match(prodSw, /const SHELL_CACHE = '8zchess-v1\.9\.8';/);
  assert.match(prodSw, /\/8zChess\/image-to-fen-core\.js/);
  assert.doesNotMatch(prodSw, /await self\.skipWaiting\(\)/, 'PROD sw.js must keep zero-mix tournament guard');

  // 3) PROD core parity
  assert.deepEqual(
    prodCore.parseFenToState('3r4/1P2p3/7p/2K2Q2/6p1/6k1/8/8 w - - 0 77'),
    esmCore.parseFenToState('3r4/1P2p3/7p/2K2Q2/6p1/6k1/8/8 w - - 0 77')
  );

  // 4) PROD functions/chess-gemini.mjs vision_fen + coaching knowledgeVersion check
  const parsedProd = parseProdVisionBoardResponse(JSON.stringify({
    visualRows: ['...r....', '.P..p...', '.......p', '..K..Q..', '......p.', '......k.', '........', '........'],
    uncertainCells: [],
    detectedOrientation: 'white',
  }));
  assert.equal(prodCore.matrixToPlacement(parsedProd.visualMatrix), '3r4/1P2p3/7p/2K2Q2/6p1/6k1/8/8');

  const realFetch = globalThis.fetch;
  const realNetlify = globalThis.Netlify;
  const envReads = [];
  globalThis.Netlify = {
    env: {
      get(name) {
        envReads.push(name);
        return name === 'GEMINI_API_CHESS' ? 'prod-unit-test-key' : undefined;
      },
    },
  };
  let calledUrls = [];
  globalThis.fetch = async (url, _opts) => {
    calledUrls.push(String(url));
    if (String(url).includes('/.netlify/functions/chess-gemini')) {
      return prodGeminiEndpoint(new Request('https://www.mdlxdcc.org/.netlify/functions/chess-gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://www.mdlxdcc.org' },
        body: _opts.body,
      }));
    }
    return Response.json({
      modelVersion: 'gemini-3.5-flash-lite',
      candidates: [{
        finishReason: 'STOP',
        content: {
          parts: [{
            text: JSON.stringify({
              visualRows: ['...r....', '.P..p...', '.......p', '..K..Q..', '......p.', '......k.', '........', '........'],
              uncertainCells: [],
              detectedOrientation: 'white',
            }),
          }],
        },
      }],
    });
  };

  try {
    const health = await (await prodGeminiEndpoint(new Request('https://www.mdlxdcc.org/.netlify/functions/chess-gemini'))).json();
    assert.equal(health.ok, true);
    assert.equal(health.visionSupported, true);
    assert.equal(health.knowledgeVersion, 'chess-coach-20260912-v1');
    assert.doesNotMatch(JSON.stringify(health), /prod-unit-test-key/);

    const fakeImgB64 = Buffer.alloc(120, 0x33).toString('base64');
    const vRes = await prodGeminiEndpoint(new Request('https://www.mdlxdcc.org/.netlify/functions/chess-gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://www.mdlxdcc.org' },
      body: JSON.stringify({ mode: 'vision_fen', mimeType: 'image/png', imageBase64: fakeImgB64, orientation: 'white' }),
    }));
    const vJson = await vRes.json();
    assert.equal(vRes.status, 200);
    assert.equal(vJson.ok, true);
    assert.equal(prodCore.matrixToPlacement(vJson.visualMatrix), '3r4/1P2p3/7p/2K2Q2/6p1/6k1/8/8');
    assert.equal(envReads.includes('GEMINI_API_KEY'), false);

    // 5) PROD UI controller default endpoint test (/.netlify/functions/chess-gemini)
    const ids = [
      'modalLoad', 'btnOcrPickFile', 'fileInputOcrImg', 'ocrDropZone', 'btnOcrPasteImg',
      'ocrErrorMsg', 'ocrEngineStatus', 'btnOcrVisionBoost', 'ocrConfidenceBanner',
      'ocrWorkspace', 'ocrCanvasCard', 'ocrCornerHeading', 'btnOcrAutoCorners',
      'btnOcrFullCorners', 'ocrSourceCanvas', 'ocrCornerHelp', 'ocrEditorHeading',
      'btnOcrResetFromImg', 'btnOcrClearBoard', 'ocrPalette', 'ocrEditorGrid',
      'ocrOrientLabel', 'btnOcrOrientWhite', 'btnOcrOrientBlack', 'ocrTurnLabel',
      'btnOcrTurnW', 'btnOcrTurnB', 'ocrCastlingLabel', 'btnOcrCastle_K', 'btnOcrCastle_Q',
      'btnOcrCastle_k', 'btnOcrCastle_q', 'ocrFenLabel', 'ocrFenOutput', 'btnOcrCopyFen',
      'ocrValidationStatus', 'btnOcrApplyFen',
    ];
    const { document } = createMiniDom(ids);
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;
    globalThis.document = document;
    globalThis.window = { addEventListener() {} };
    try {
      const prodCtrl = createProdImageToFenController({
        tr: (k, vars) => tr8zProd('sl', k, vars),
        onApplyFen: async () => null,
        onOpenImageTab: () => {},
      });
      assert.ok(prodCtrl.getState());
    } finally {
      globalThis.document = prevDoc;
      globalThis.window = prevWin;
    }
  } finally {
    globalThis.fetch = realFetch;
    globalThis.Netlify = realNetlify;
  }
});
