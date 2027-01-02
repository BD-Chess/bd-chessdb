/* Clean-Room Deterministic Chessboard Image -> FEN Core Engine (BD x AI Lab, LAB/STAGE)
 * Stage 1 of the two-stage Image -> FEN pipeline:
 *   1) Fast integral-image 8x8 checkerboard & parity detector + full-res 56-edge phase snap
 *   2) 4-corner 2D projective homography warp onto canonical 512x512 (64x64/square)
 *   3) Overlay-immune (eval badges, move arrows, last-move highlights, legal dots, coords)
 *      exterior flood-fill + multi-family Staunton template & geometric classifier
 *   4) Per-square confidence calibration (low-confidence squares flagged for orange border)
 *   5) Exact FEN builder, 180-deg orientation flip, castling inference & legality validator
 * Zero external dependencies, 0% GPU, < 15 MiB transient RAM, Node & Browser compatible.
 * SPDX-License-Identifier: MIT
 */

export const LOW_CONFIDENCE_THRESHOLD = 0.80;

export const PIECE_TEMPLATES = [
  { family: '8zchess', type: 'p', relH: 0.6719, relW: 0.4844, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIABAADgBwAA4AcAAPAPAADwDwAA4AcAAOAHAADwDwAA8A8AAOAHAADgBwAA4AcAAOAHAADgBwAA4AcAAPAPAAD4HwAA/D8AAP5/AAD+fwAA//8AAP5/AAAAAAAAAAAAAAAAAAAAAAA=', bb24: 'AH4AAP8AgP8BwP8DwP8DwP8DgP8BwP8DwP8DgP8BAP8AAP8AAP8AgP8BgP8BgP8BwP8DwP8D8P8P/P8//v9/////////////' },
  { family: 'wikipedia', type: 'p', relH: 0.725, relW: 0.55, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMADAADgBwAA8AcAAPAHAADwBwAA8AcAAPgPAAD4HwAA/B8AAPwfAAD4HwAA+A8AAPgPAAD8HwAA/j8AAP5/AAD/fwAA//8AgP//AID//wCA//8AgP//AID//wAAAAAAAAAAAAAAAAA=', bb24: 'ADwAAP4AAP8AgP8BAP8AgP8BwP8DwP8D4P8H4P8H4P8H4P8HwP8DwP8D8P8P+P8f/P8//P8//v9//v9/////////////////' },
  { family: 'wikipedia_pad', type: 'p', relH: 0.61, relW: 0.48, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAQAA4AMAAOADAADgBwAA4AcAAPAHAADwDwAA+A8AAPgPAAD4DwAA8AcAAPAPAAD4HwAA/D8AAP4/AAD+fwAA/n8AAP9/AAD/fwAA/38AAAAAAAAAAAAAAAAAAAAAAAAAAAA=', bb24: 'AH4AAP8AAP8AgP8BAP8AgP8BwP8DwP8D4P8H4P8H4P8HwP8DwP8DwP8D4P8P+P8f+P8f/P8//v9//v9//v9/////////////' },
  { family: '8zchess', type: 'n', relH: 0.6875, relW: 0.5625, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADACAADwAwAA8AMAAPgPAAD4HwAA/D8AAP5/AAD+/wAA//8AgP//AID//wGA//8BAOf/AQDw/wEA+P8BAPj/AQD8/wAA/v8AAP//AAD//wCA//8BAP//AAAAAAAAAAAAAAAAAAAAAAA=', bb24: 'wEEAgHcAgH8AwP8AwP8D4P8P8P8f+P8//P8//v9///9/////////fv//gP//wP//4P//4P9/8P9/+P8//v9//v9/////////' },
  { family: '8zchess_flip', type: 'n', relH: 0.6875, relW: 0.5625, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAMAADADwAAwA8AAPAfAAD4HwAA/D8AAP5/AAD/fwAA//8AAP//AYD//wGA//8BgP/nAID/DwCA/x8AgP8fAAD/PwAA/38AAP//AAD//wCA//8BAP//AAAAAAAAAAAAAAAAAAAAAAA=', bb24: 'AIIDAO4BAP4BAP8DwP8D8P8H+P8P/P8f/P8//v9//v////////////9+//8B//8D//8H/v8H/v8P/P8f/v9//v9/////////' },
  { family: 'wikipedia', type: 'n', relH: 0.75, relW: 0.75, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAxgAAAP4AAAD+DwAA/j8AAP9/AAD//wCA//8BwP//AcD//wPg//8D4P//A/D//wfwf/8H8J//B/CP/wfwx/8H4OP/BwDx/w8A8P8PAPj/DwD8/w8A/P8PAPz/DwAAAAAAAAAAAAAAAAAAAAA=', bb24: 'QAwA4AwAwD8AwP8B4P8H8P8P8P8f+P8f+P8//P8//P9//v9///9///N///H///j/fvz/PP7/AP//AP//gP//gP//gP//gP//' },
  { family: 'wikipedia_pad', type: 'n', relH: 0.64, relW: 0.64, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMQAAADsAAAA/AcAAPwfAAD+PwAA/n8AAP//AID//wCA//8BwP//AcD//wHAf/8B4J//A8CP/wPAx/8DAOL/AwDw/wMA+P8DAPj/AwD4/wMA8P8BAAAAAAAAAAAAAAAAAAAAAAAAAAA=', bb24: 'QAwA4AwA4D8A4P8B4P8H8P8P8P8f+P8f/P8//P8//v9//v9///9///N///H///j/f/z/PP7/AP7/AP//gP//gP//gP//wP//' },
  { family: 'wikipedia_flip', type: 'n', relH: 0.75, relW: 0.75, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAGMAAAB/AADwfwAA/H8AAP7/AAD//wCA//8BgP//A8D//wPA//8HwP//B+D//w/g//4P4P/5D+D/8Q/g/+MP4P/HB/D/jwDw/w8A8P8fAPD/PwDw/z8A8P8/AAAAAAAAAAAAAAAAAAAAAAA=', bb24: 'ADACADAHAPwDgP8D4P8H8P8P+P8P+P8f/P8f/P8//v8//v9//v///s///4///x///z9+/388//8A//8A//8B//8B//8B//8B' },
  { family: '8zchess', type: 'b', relH: 0.7344, relW: 0.5781, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAgAEAAMADAADAAwAAwAMAAOAHAADwDwAA+B8AAPgfAAD8PwAA/D8AAPw/AAD8PwAA/D8AAPgfAAD4HwAA8A8AAPAPAAD4HwAA+B8AAPAPAAD4HwCA//8BgA/wAQAAAAAAAAAAAAAAAAAAAAA=', bb24: 'ADwAADwAAH4AADwAAH4AgP8BwP8DwP8D4P8H4P8H4P8H4P8H4P8H4P8H4P8HwP8DgP8BwP8D4P8H4P8HAH4A+P8f////HgB4' },
  { family: 'wikipedia', type: 'b', relH: 0.775, relW: 0.775, sq32: 'AAAAAAAAAAAAAAAAAIABAADAAwAAwAMAAMADAADAAwAA4AcAAPAPAAD4HwAA/D8AAPw/AAD+fwAA/n8AAP5/AAD8PwAA/D8AAPgfAAD4HwAA/D8AAPw/AAD8PwAA+B8AAPAPAOD//wfw//8P8H/+DwAAAAAAAAAAAAAAAAAAAAA=', bb24: 'ABgAADwAADwAADwAADwAAP8AgP8BgP8BwP8DwP8D4P8H4P8HwP8DwP8DgP8BgP8BgP8BwP8DwP8DgP8BAP8A/P8/////////' },
  { family: 'wikipedia_pad', type: 'b', relH: 0.67, relW: 0.66, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAgAEAAMADAADAAwAAwAMAAOAHAADwDwAA+B8AAPgfAAD8PwAA/D8AAPw/AAD8PwAA+B8AAPAPAAD4HwAA+B8AAPgfAADwDwAA+B8AwP//A8D//wMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=', bb24: 'ABgAADwAADwAADwAADwAAP8AgP8BwP8DwP8D4P8H4P8H4P8HwP8DwP8DgP8BgP8BwP8DwP8DwP8DgP8BgP8B/v9//////8P/' },
  { family: '8zchess', type: 'r', relH: 0.6484, relW: 0.5469, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADP8wAAz/MAAP//AAD//wAA//8AAP5/AAD8PwAA/D8AAPw/AAD8PwAA/D8AAPw/AAD8PwAA/D8AAPw/AAD8PwAA/n8AgP//AYD//wGA//8BAP//AAAAAAAAAAAAAAAAAAAAAAA=', bb24: 'PH48Pn58/v9//v9//v9//P8/+P8f8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P+P8f+P8f/v9/////////////////' },
  { family: 'wikipedia', type: 'r', relH: 0.7125, relW: 0.65, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgMfjAYD//wGA//8BgP//AQD//wAA/n8AAP5/AAD+fwAA/n8AAP5/AAD+fwAA/n8AAP5/AAD+fwAA/n8AAP5/AAD//wAA//8AAP//AMD//wPA//8DwP//AwAAAAAAAAAAAAAAAAAAAAA=', bb24: 'PDw8fH4+/P8//P8//P8/+P8f8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P+P8f+P8f+P8f/v9/////////////' },
  { family: 'wikipedia_pad', type: 'r', relH: 0.61, relW: 0.56, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADOcwAA//8AAP//AAD//wAA/n8AAPw/AAD8PwAA/D8AAPw/AAD8PwAA/D8AAPw/AAD8PwAA/D8AAP5/AAD+fwAA/n8AgP//AYD//wEA//8AAAAAAAAAAAAAAAAAAAAAAAAAAAA=', bb24: 'PDw8fH4+/P8//P8//P8/+P8f8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P8P+P8f+P8f+P8f/P8/////////////' },
  { family: '8zchess', type: 'q', relH: 0.7188, relW: 0.7344, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAgAEAAMwzAADeewBgnnkG8IwxD/CIEQ/gnDkHwJw5A4DduwGA/b8BgP//AYD//wEA//8AAP//AAD//wAA//8AAP//AAD//wAA//8AAP//AQD//wEA//8AAPw/AAAAAAAAAAAAAAAAAAAAAAA=', bb24: 'ABgA4DwH4L0H5pln7xj3zxjzzxjzzplzzLkz2P0b2P8b+P8f+P8f8P8P8P8P8P8P8P8P8P8P8P8P8P8f8P8f8P8f8P8PwP8D' },
  { family: 'wikipedia', type: 'q', relH: 0.7875, relW: 0.85, sq32: 'AAAAAAAAAAAAAAAAAIABAADGQwAAz/MAAM/zADiG8Rw8hmE8OIZhHDCOcQxgznMGYN5zBuDeewfg//8H4P//B8D//wPA//8DwP//A8D//wOA//8BAP//AAD//wAA//8AgP//AYD//wGA//8BgP//AQAAAAAAAAAAAAAAAAAAAAA=', bb24: 'ABgA4DwD4DwH4hhHxxjjxxjjxxjjxBgjzJkz3L073P87+P8f+P8f+P8f+P8f+P8f8P8P4P8H4P8H4P8H8P8P8P8P8P8P4P8H' },
  { family: 'wikipedia_pad', type: 'q', relH: 0.68, relW: 0.74, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAgAEAAM4zAADOcwBgjHEG8IwxD2CMMQbAjDEDwJw5A8DduwOA//8BgP//AYD//wGA//8BgP//AQD//wAA/n8AAP5/AAD+fwAA/38AAP//AAD//wAA+B8AAAAAAAAAAAAAAAAAAAAAAAAAAAA=', bb24: 'ABgA4DwD4DwH5hhnxxjjxxjjxhhjzJkzzJkz3L07+P8f+P8f+P8f+P8f+P8f+P8f8P8P4P8H4P8H4P8H8P8P8P8P8P8PwP8D' },
  { family: '8zchess', type: 'k', relH: 0.7188, relW: 0.625, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAMADAADAAwAAgAEAAMADAADAAwAA//8AgP//AcD//wPA//8DwP//A8D//wPA//8DwP//A4D//wGA//8BgP//AQD//wAA//8AAP//AAD//wAA//8AAPw/AAAAAAAAAAAAAAAAAAAAAAA=', bb24: 'ABgAADwAAH4AABgAADwAAH4A+H4f/v9//v9//////////////////////////v9//v9//P8//P8//P8//P8//P8/+P8f8P8P' },
  { family: 'wikipedia', type: 'k', relH: 0.7875, relW: 0.775, sq32: 'AAAAAAAAAAAAAAAAAAAAAACAAQAAwAMAAIABAACAAQAAgAEAAMADAADgBwDA7/cD4P//B/D//w/w//8P8P//D/D//w/w//8P8P//B+D//wfA//8BgP//AAD//wAA//8AAP//AAD//wAA/38AAP4/AADgAwAAAAAAAAAAAAAAAAA=', bb24: 'AAAAABgAABgAABgAABgAADwAAH4A/H4f/v9//////////////////////v9//P8/+P8f8P8H8P8H8P8H8P8H8P8H4P8DgP8A' },
  { family: 'wikipedia_pad', type: 'k', relH: 0.67, relW: 0.66, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIABAACAAQAAgAEAAIABAADAAwAAwAMAgP//AcD//wPA//8D4P//B+D//wfA//8DwP//AYD//wEA/38AAP5/AAD+fwAA/n8AAP5/AAD+PwAA8AcAAAAAAAAAAAAAAAAAAAAAAAAAAAA=', bb24: 'AAAAADwAABgAABgAABgAADwAAH4A/H4f/v9//////////////////////v9//P8/+P8f8P8P8P8H8P8H8P8H8P8H4P8HgP8A' },
  { family: '8zchess_browser', type: 'p', relH: 0.7344, relW: 0.5156, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIABAADABwAA4A8AAPAPAADwDwAA+B8AAPgfAADwHwAA8B8AAPAfAADwDwAA8A8AAPAPAADwDwAA8A8AAPAPAAD4HwAA/D8AAP5/AAD//wAA//8AAP//AQD//wEA//8AAAAAAAAAAAA=', bb24: 'AH4AAP8AgP8BwP8D4P8D4P8D4P8DwP8DwP8D4P8DwP8DwP8BwP8BwP8DwP8DwP8D8P8H+P8f/P8//v9/////////////////' },
  { family: '8zchess_browser', type: 'n', relH: 0.75, relW: 0.5938, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADACAAD4BwAA+AcAAPgPAAD8HwAA/D8AAP5/AAD//wCA//8AgP//AMD//wHA//8BwP//AcD//wGA//8BAPz/AQD8/wEA/v8BAP//AYD//wHA//8BwP//AYD//wGA//8AAAAAAAAAAAA=', bb24: 'gGMAgP8AwP8AwP8B4P8H4P8P8P8f+P8//P9//v9//v///v///////v///P//4P//8P//8P///P9//v9//v9//v///v///v9/' },
  { family: '8zchess_browser_flip', type: 'n', relH: 0.75, relW: 0.5938, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAMAADgHwAA4B8AAPAfAAD4PwAA/D8AAP5/AAD//wAA//8BAP//AYD//wOA//8DgP//A4D//wOA//8BgP8/AID/PwCA/38AgP//AID//wGA//8DgP//A4D//wEA//8BAAAAAAAAAAA=', bb24: 'AMYBAP8BAP8DgP8D4P8H8P8H+P8P/P8f/v8//v9///9///9///////9///8///8H//8P//8P/v8//v9//v9///9///9//v9/' },
  { family: '8zchess_browser', type: 'b', relH: 0.7812, relW: 0.5938, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAgAEAAMADAADgAwAA4AcAAOAHAADwDwAA+B8AAPwfAAD8PwAA/D8AAP4/AAD+PwAA/j8AAP4/AAD8PwAA/B8AAPwfAAD4HwAA/B8AAPw/AAD8PwCA//8BwP//AYD//wGAP/gAAAAAAAAAAAA=', bb24: 'ADwAAD4AAH4AAH4AAP8AwP8DwP8D4P8H8P8H8P8P8P8P8P8P8P8P8P8P8P8H4P8H4P8D4P8H8P8H4P8H//9//////////oN/' },
  { family: '8zchess_browser', type: 'r', relH: 0.7188, relW: 0.6094, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADHcwCA//8AgP//AID//wCA//8AgP//AID//wAA/38AAP8/AAD/fwAA/38AAP9/AAD/fwAA/38AAP9/AAD/fwAA/38AgP//AMD//wHA//8BwP//AcD//wGA/38AAAAAAAAAAAA=', bb24: 'fHw+/P9+/P9//P9//P9//P9//P9/+P8/8P8f8P8f8P8f8P8f8P8f8P8f8P8f8P8f8P8f/P8//v9//v///////////v///P8/' },
  { family: '8zchess_browser', type: 'q', relH: 0.7812, relW: 0.7656, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAgAEAAMwjAADefwBA//8A4P//D/D//w/w//8P8P//D+D//wfA//8HwP//A4D//wOA//8DgP//A4D//wOA//8BAP//AYD//wGA//8BgP//AYD//wOA//8BAP//AQD//wAA/H8AAAAAAAAAAAA=', bb24: 'ABgAwDwD4L8H9P8v//////////////9//v9//P8//P8/+P8/+P8f+P8f+P8f+P8f+P8P+P8P+P8f+P8f+P8f+P8f8P8P4P8H' },
  { family: '8zchess_browser', type: 'k', relH: 0.7969, relW: 0.7031, sq32: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAgAEAAMADAADgBwAA4AcAAOAHAADgBwAA//8AgP//AcD//wPA//8D4P//B+D//wfg//8H4P//B+D//wfA//8HwP//A8D//wOA//8DgP//A4D//wOA//8DgP//AQD//wEA/n8AAAAAAAAAAAA=', bb24: 'ABgAABgAAH4AAH4AAH4AAD4A8P8P/P8//v8//v9///9///9///9///////9//v9//v8//P8//P8//P8//P8//P8/+P8f8P8H' },
];

function decodeB64Mask(b64, totalBits) {
  let bytes;
  if (typeof atob === 'function') {
    const bin = atob(b64);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } else {
    bytes = Uint8Array.from(Buffer.from(b64, 'base64'));
  }
  const mask = new Uint8Array(totalBits);
  let ones = 0;
  for (let i = 0; i < totalBits; i++) {
    const v = (bytes[i >> 3] >> (i & 7)) & 1;
    mask[i] = v;
    ones += v;
  }
  return { mask, ones };
}

let DECODED_TEMPLATES = null;
function getDecodedTemplates() {
  if (DECODED_TEMPLATES) return DECODED_TEMPLATES;
  DECODED_TEMPLATES = PIECE_TEMPLATES.map((t) => {
    const sq = decodeB64Mask(t.sq32, 32 * 32);
    const bb = decodeB64Mask(t.bb24, 24 * 24);
    return {
      ...t,
      sqMask: sq.mask,
      sqOnes: sq.ones,
      bbMask: bb.mask,
      bbOnes: bb.ones,
    };
  });
  return DECODED_TEMPLATES;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lum(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function rgbDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function medianNum(arr) {
  if (!arr.length) return 0;
  const copy = Float64Array.from(arr);
  copy.sort();
  const mid = copy.length >> 1;
  return (copy.length & 1) ? copy[mid] : 0.5 * (copy[mid - 1] + copy[mid]);
}

function medianRgb(list) {
  if (!list.length) return [128, 128, 128];
  const rs = new Array(list.length);
  const gs = new Array(list.length);
  const bs = new Array(list.length);
  for (let i = 0; i < list.length; i++) {
    rs[i] = list[i][0];
    gs[i] = list[i][1];
    bs[i] = list[i][2];
  }
  return [medianNum(rs), medianNum(gs), medianNum(bs)];
}

/**
 * Box-filter downsample RGBA image so max(width, height) <= maxSide.
 */
export function downsampleImage(img, maxSide = 320) {
  const { width, height, data } = img;
  const maxDim = Math.max(width, height);
  if (maxDim <= maxSide) {
    return { width, height, data, scaleX: 1, scaleY: 1 };
  }
  const scale = maxDim / maxSide;
  const outW = Math.max(16, Math.round(width / scale));
  const outH = Math.max(16, Math.round(height / scale));
  const out = new Uint8ClampedArray(outW * outH * 4);
  const sx = width / outW;
  const sy = height / outH;

  for (let y = 0; y < outH; y++) {
    const y0 = Math.floor(y * sy);
    const y1 = Math.min(height, Math.max(y0 + 1, Math.ceil((y + 1) * sy)));
    for (let x = 0; x < outW; x++) {
      const x0 = Math.floor(x * sx);
      const x1 = Math.min(width, Math.max(x0 + 1, Math.ceil((x + 1) * sx)));
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let cnt = 0;
      for (let yy = y0; yy < y1; yy++) {
        let idx = (yy * width + x0) * 4;
        for (let xx = x0; xx < x1; xx++) {
          sr += data[idx];
          sg += data[idx + 1];
          sb += data[idx + 2];
          cnt++;
          idx += 4;
        }
      }
      const oIdx = (y * outW + x) * 4;
      out[oIdx] = Math.round(sr / cnt);
      out[oIdx + 1] = Math.round(sg / cnt);
      out[oIdx + 2] = Math.round(sb / cnt);
      out[oIdx + 3] = 255;
    }
  }
  return { width: outW, height: outH, data: out, scaleX: width / outW, scaleY: height / outH };
}

function buildIntegralRgb(img) {
  const { width, height, data } = img;
  const stride = width + 1;
  const n = stride * (height + 1);
  const iR = new Float64Array(n);
  const iG = new Float64Array(n);
  const iB = new Float64Array(n);
  for (let y = 1; y <= height; y++) {
    let rowR = 0;
    let rowG = 0;
    let rowB = 0;
    let pIdx = (y - 1) * width * 4;
    const curRow = y * stride;
    const prevRow = (y - 1) * stride;
    for (let x = 1; x <= width; x++) {
      rowR += data[pIdx];
      rowG += data[pIdx + 1];
      rowB += data[pIdx + 2];
      iR[curRow + x] = iR[prevRow + x] + rowR;
      iG[curRow + x] = iG[prevRow + x] + rowG;
      iB[curRow + x] = iB[prevRow + x] + rowB;
      pIdx += 4;
    }
  }
  return { width, height, stride, iR, iG, iB };
}

function rectSum(integ, x0, y0, x1, y1) {
  const { width, height, stride, iR, iG, iB } = integ;
  const ax0 = clamp(Math.round(x0), 0, width);
  const ay0 = clamp(Math.round(y0), 0, height);
  const ax1 = clamp(Math.round(x1), 0, width);
  const ay1 = clamp(Math.round(y1), 0, height);
  if (ax1 <= ax0 || ay1 <= ay0) return [0, 0, 0, 0];
  const A = ay0 * stride + ax0;
  const B = ay0 * stride + ax1;
  const C = ay1 * stride + ax0;
  const D = ay1 * stride + ax1;
  const area = (ax1 - ax0) * (ay1 - ay0);
  return [
    iR[D] - iR[B] - iR[C] + iR[A],
    iG[D] - iG[B] - iG[C] + iG[A],
    iB[D] - iB[B] - iB[C] + iB[A],
    area,
  ];
}

function cellRingRgb(integ, cx, cy, cw, ch) {
  const outer = rectSum(integ, cx + cw * 0.05, cy + ch * 0.05, cx + cw * 0.95, cy + ch * 0.95);
  const inner = rectSum(integ, cx + cw * 0.20, cy + ch * 0.14, cx + cw * 0.80, cy + ch * 0.88);
  const area = outer[3] - inner[3];
  if (area <= 0) {
    if (outer[3] <= 0) return [128, 128, 128];
    return [outer[0] / outer[3], outer[1] / outer[3], outer[2] / outer[3]];
  }
  return [
    (outer[0] - inner[0]) / area,
    (outer[1] - inner[1]) / area,
    (outer[2] - inner[2]) / area,
  ];
}

function scoreCheckerboardCandidate(integ, x0, y0, wB, hB) {
  const cw = wB / 8;
  const ch = hB / 8;
  if (cw < 4 || ch < 4) return null;

  const cells = new Array(64);
  const even = [];
  const odd = [];

  for (let r = 0; r < 8; r++) {
    const cy = y0 + r * ch;
    for (let c = 0; c < 8; c++) {
      const rgb = cellRingRgb(integ, x0 + c * cw, cy, cw, ch);
      cells[r * 8 + c] = rgb;
      if (((r + c) & 1) === 0) even.push(rgb);
      else odd.push(rgb);
    }
  }

  const mL = medianRgb(even);
  const mD = medianRgb(odd);
  const lumDiff = lum(mL[0], mL[1], mL[2]) - lum(mD[0], mD[1], mD[2]);
  // Chessboard parity invariant: top-left square (a8 or h1) is ALWAYS light!
  if (lumDiff < 10) return null;

  const sep = rgbDist(mL[0], mL[1], mL[2], mD[0], mD[1], mD[2]);
  if (sep < 18) return null;

  let inliers = 0;
  let tightInliers = 0;
  let marginSum = 0;
  const lums = new Float64Array(64);

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const idx = r * 8 + c;
      const rgb = cells[idx];
      lums[idx] = lum(rgb[0], rgb[1], rgb[2]);
      const dL = rgbDist(rgb[0], rgb[1], rgb[2], mL[0], mL[1], mL[2]);
      const dD = rgbDist(rgb[0], rgb[1], rgb[2], mD[0], mD[1], mD[2]);
      const m = (((r + c) & 1) === 0 ? (dD - dL) : (dL - dD)) / sep;
      marginSum += clamp(m, -1.2, 1.0);
      if (m > 0.28) inliers++;
      if (m > 0.58) tightInliers++;
    }
  }

  if (inliers < 48) return null;

  // Check 112 adjacent pairs for checkerboard polarity alternation
  let adjHits = 0;
  const minStep = Math.max(4, 0.22 * lumDiff);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 7; c++) {
      const s = ((r + c) & 1) === 0 ? 1 : -1;
      if (s * (lums[r * 8 + c] - lums[r * 8 + c + 1]) > minStep) adjHits++;
    }
  }
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 8; c++) {
      const s = ((r + c) & 1) === 0 ? 1 : -1;
      if (s * (lums[r * 8 + c] - lums[(r + 1) * 8 + c]) > minStep) adjHits++;
    }
  }

  // Outer boundary continuation penalty: reject sub-grids (e.g. 6x6 or shifted inside larger checkerboard)
  let continuationPenalty = 0;
  // Top strip r = -1
  if (y0 - ch >= 0) {
    let cont = 0;
    for (let c = 0; c < 8; c++) {
      const rgb = cellRingRgb(integ, x0 + c * cw, y0 - ch, cw, ch);
      const dL = rgbDist(rgb[0], rgb[1], rgb[2], mL[0], mL[1], mL[2]);
      const dD = rgbDist(rgb[0], rgb[1], rgb[2], mD[0], mD[1], mD[2]);
      const expectLight = ((-1 + c) & 1) === 0;
      if ((expectLight ? (dD - dL) : (dL - dD)) / sep > 0.48) cont++;
    }
    if (cont >= 6) continuationPenalty += 0.45;
  }
  // Bottom strip r = 8
  if (y0 + hB + ch <= integ.height) {
    let cont = 0;
    for (let c = 0; c < 8; c++) {
      const rgb = cellRingRgb(integ, x0 + c * cw, y0 + hB, cw, ch);
      const dL = rgbDist(rgb[0], rgb[1], rgb[2], mL[0], mL[1], mL[2]);
      const dD = rgbDist(rgb[0], rgb[1], rgb[2], mD[0], mD[1], mD[2]);
      const expectLight = ((8 + c) & 1) === 0;
      if ((expectLight ? (dD - dL) : (dL - dD)) / sep > 0.48) cont++;
    }
    if (cont >= 6) continuationPenalty += 0.45;
  }
  // Left strip c = -1
  if (x0 - cw >= 0) {
    let cont = 0;
    for (let r = 0; r < 8; r++) {
      const rgb = cellRingRgb(integ, x0 - cw, y0 + r * ch, cw, ch);
      const dL = rgbDist(rgb[0], rgb[1], rgb[2], mL[0], mL[1], mL[2]);
      const dD = rgbDist(rgb[0], rgb[1], rgb[2], mD[0], mD[1], mD[2]);
      const expectLight = ((r - 1) & 1) === 0;
      if ((expectLight ? (dD - dL) : (dL - dD)) / sep > 0.48) cont++;
    }
    if (cont >= 6) continuationPenalty += 0.45;
  }
  // Right strip c = 8
  if (x0 + wB + cw <= integ.width) {
    let cont = 0;
    for (let r = 0; r < 8; r++) {
      const rgb = cellRingRgb(integ, x0 + wB, y0 + r * ch, cw, ch);
      const dL = rgbDist(rgb[0], rgb[1], rgb[2], mL[0], mL[1], mL[2]);
      const dD = rgbDist(rgb[0], rgb[1], rgb[2], mD[0], mD[1], mD[2]);
      const expectLight = ((r + 8) & 1) === 0;
      if ((expectLight ? (dD - dL) : (dL - dD)) / sep > 0.48) cont++;
    }
    if (cont >= 6) continuationPenalty += 0.45;
  }

  const sizeFactor = Math.min(wB, hB) / Math.min(integ.width, integ.height);
  const contrastFactor = clamp(sep / 85, 0.35, 1.25);
  const score =
    (marginSum / 64) * 1.15 +
    (inliers / 64) * 0.70 +
    (tightInliers / 64) * 0.55 +
    (adjHits / 112) * 0.95 +
    0.16 * sizeFactor +
    0.12 * contrastFactor -
    continuationPenalty;

  return { score, mL, mD, sep, lumDiff, inliers, tightInliers, adjHits };
}

function refineBoardBoxFullRes(img, approxBox, padPx) {
  const { width, height, data } = img;
  let { x: X0, y: Y0, width: WB, height: HB } = approxBox;
  const pad = Math.max(6, Math.round(padPx));

  // 1) Refine X0 and X1 = X0 + WB using 7x8 = 56 vertical internal boundaries + outer border jumps
  const xScanMin = clamp(Math.floor(X0 - pad - 4), 0, width - 1);
  const xScanMax = clamp(Math.ceil(X0 + WB + pad + 4), 0, width - 1);
  const xSpan = xScanMax - xScanMin + 1;
  const rowProfiles = Array.from({ length: 8 }, () => new Float32Array(xSpan));
  const chApprox = HB / 8;

  for (let r = 0; r < 8; r++) {
    const ry = Y0 + r * chApprox;
    const bands = [
      [clamp(Math.round(ry + chApprox * 0.06), 0, height - 1), clamp(Math.round(ry + chApprox * 0.14), 0, height - 1)],
      [clamp(Math.round(ry + chApprox * 0.86), 0, height - 1), clamp(Math.round(ry + chApprox * 0.93), 0, height - 1)],
    ];
    const prof = rowProfiles[r];
    for (let x = xScanMin; x <= xScanMax; x++) {
      let sum = 0;
      let cnt = 0;
      // Avoid bottom-right file labels on r=7 slightly by weighting top band when r=7
      const maxBand = r === 7 ? 1 : 2;
      for (let b = 0; b < maxBand; b++) {
        for (let y = bands[b][0]; y <= bands[b][1]; y++) {
          const idx = (y * width + x) * 4;
          sum += 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          cnt++;
        }
      }
      prof[x - xScanMin] = cnt > 0 ? sum / cnt : 128;
    }
  }

  let bestXScore = -1e9;
  let bestXL = Math.round(X0);
  let bestXR = Math.round(X0 + WB);
  const xLMin = clamp(Math.round(X0 - pad), 0, width - 16);
  const xLMax = clamp(Math.round(X0 + pad), 0, width - 16);
  const xRMin = clamp(Math.round(X0 + WB - pad), 16, width);
  const xRMax = clamp(Math.round(X0 + WB + pad), 16, width);

  for (let xL = xLMin; xL <= xLMax; xL++) {
    for (let xR = xRMin; xR <= xRMax; xR++) {
      const span = xR - xL;
      if (span < 32) continue;
      let internal = 0;
      for (let k = 1; k <= 7; k++) {
        const bx = Math.round(xL + (span * k) / 8);
        const iL1 = clamp(bx - 2, xScanMin, xScanMax) - xScanMin;
        const iL0 = clamp(bx - 1, xScanMin, xScanMax) - xScanMin;
        const iR0 = clamp(bx, xScanMin, xScanMax) - xScanMin;
        const iR1 = clamp(bx + 1, xScanMin, xScanMax) - xScanMin;
        for (let r = 0; r < 8; r++) {
          const sign = ((r + k - 1) & 1) === 0 ? 1 : -1;
          const leftVal = 0.5 * (rowProfiles[r][iL1] + rowProfiles[r][iL0]);
          const rightVal = 0.5 * (rowProfiles[r][iR0] + rowProfiles[r][iR1]);
          internal += sign * (leftVal - rightVal);
        }
      }
      // Sharp 1-pixel outer border step at exact xL and xR
      let outer = 0;
      const oLiOut = clamp(xL - 1, xScanMin, xScanMax) - xScanMin;
      const oLiIn = clamp(xL, xScanMin, xScanMax) - xScanMin;
      const oRiIn = clamp(xR - 1, xScanMin, xScanMax) - xScanMin;
      const oRiOut = clamp(xR, xScanMin, xScanMax) - xScanMin;
      for (let r = 0; r < 8; r++) {
        if (xL > 1) outer += Math.abs(rowProfiles[r][oLiIn] - rowProfiles[r][oLiOut]);
        if (xR < width - 1) outer += Math.abs(rowProfiles[r][oRiIn] - rowProfiles[r][oRiOut]);
      }
      const total = internal + 0.38 * outer;
      if (total > bestXScore) {
        bestXScore = total;
        bestXL = xL;
        bestXR = xR;
      }
    }
  }

  // 2) Symmetrically refine Y0 and Y1 = Y0 + HB using 7x8 = 56 horizontal internal boundaries + outer jumps
  const yScanMin = clamp(Math.floor(Y0 - pad - 4), 0, height - 1);
  const yScanMax = clamp(Math.ceil(Y0 + HB + pad + 4), 0, height - 1);
  const ySpan = yScanMax - yScanMin + 1;
  const colProfiles = Array.from({ length: 8 }, () => new Float32Array(ySpan));
  const cwRefined = (bestXR - bestXL) / 8;

  for (let c = 0; c < 8; c++) {
    const cx = bestXL + c * cwRefined;
    // On c=0 avoid top-left rank digits by using right band
    const bands = c === 0
      ? [[clamp(Math.round(cx + cwRefined * 0.85), 0, width - 1), clamp(Math.round(cx + cwRefined * 0.94), 0, width - 1)]]
      : [
          [clamp(Math.round(cx + cwRefined * 0.06), 0, width - 1), clamp(Math.round(cx + cwRefined * 0.14), 0, width - 1)],
          [clamp(Math.round(cx + cwRefined * 0.86), 0, width - 1), clamp(Math.round(cx + cwRefined * 0.94), 0, width - 1)],
        ];
    const prof = colProfiles[c];
    for (let y = yScanMin; y <= yScanMax; y++) {
      let sum = 0;
      let cnt = 0;
      for (let b = 0; b < bands.length; b++) {
        for (let x = bands[b][0]; x <= bands[b][1]; x++) {
          const idx = (y * width + x) * 4;
          sum += 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          cnt++;
        }
      }
      prof[y - yScanMin] = cnt > 0 ? sum / cnt : 128;
    }
  }

  let bestYScore = -1e9;
  let bestYT = Math.round(Y0);
  let bestYB = Math.round(Y0 + HB);
  const yTMin = clamp(Math.round(Y0 - pad), 0, height - 16);
  const yTMax = clamp(Math.round(Y0 + pad), 0, height - 16);
  const yBMin = clamp(Math.round(Y0 + HB - pad), 16, height);
  const yBMax = clamp(Math.round(Y0 + HB + pad), 16, height);
  const targetSpan = bestXR - bestXL;

  for (let yT = yTMin; yT <= yTMax; yT++) {
    for (let yB = yBMin; yB <= yBMax; yB++) {
      const span = yB - yT;
      if (span < 32) continue;
      // Boards are square within ~4% aspect tolerance
      const aspectDiff = Math.abs(span - targetSpan) / Math.max(1, targetSpan);
      if (aspectDiff > 0.06) continue;
      let internal = 0;
      for (let k = 1; k <= 7; k++) {
        const by = Math.round(yT + (span * k) / 8);
        const iT1 = clamp(by - 2, yScanMin, yScanMax) - yScanMin;
        const iT0 = clamp(by - 1, yScanMin, yScanMax) - yScanMin;
        const iB0 = clamp(by, yScanMin, yScanMax) - yScanMin;
        const iB1 = clamp(by + 1, yScanMin, yScanMax) - yScanMin;
        for (let c = 0; c < 8; c++) {
          const sign = ((k - 1 + c) & 1) === 0 ? 1 : -1;
          const topVal = 0.5 * (colProfiles[c][iT1] + colProfiles[c][iT0]);
          const botVal = 0.5 * (colProfiles[c][iB0] + colProfiles[c][iB1]);
          internal += sign * (topVal - botVal);
        }
      }
      let outer = 0;
      const oTiOut = clamp(yT - 1, yScanMin, yScanMax) - yScanMin;
      const oTiIn = clamp(yT, yScanMin, yScanMax) - yScanMin;
      const oBiIn = clamp(yB - 1, yScanMin, yScanMax) - yScanMin;
      const oBiOut = clamp(yB, yScanMin, yScanMax) - yScanMin;
      for (let c = 0; c < 8; c++) {
        if (yT > 1) outer += Math.abs(colProfiles[c][oTiIn] - colProfiles[c][oTiOut]);
        if (yB < height - 1) outer += Math.abs(colProfiles[c][oBiIn] - colProfiles[c][oBiOut]);
      }
      const squareBonus = -aspectDiff * 120;
      const total = internal + 0.38 * outer + squareBonus;
      if (total > bestYScore) {
        bestYScore = total;
        bestYT = yT;
        bestYB = yB;
      }
    }
  }

  return {
    x: bestXL,
    y: bestYT,
    width: bestXR - bestXL,
    height: bestYB - bestYT,
  };
}

/**
 * Automatically detects the 8x8 chessboard corners [TL, TR, BR, BL] inside any image or full UI screenshot.
 */
export function detectChessboardCorners(img) {
  const ds = downsampleImage(img, 320);
  const integ = buildIntegralRgb(ds);
  const minDim = Math.min(ds.width, ds.height);

  let best = null;

  // Quick check: full image (with 0..7% uniform border margin) in case it's already a cropped board
  if (Math.abs(ds.width - ds.height) / Math.max(ds.width, ds.height) <= 0.10) {
    for (let mPct = 0; mPct <= 0.075; mPct += 0.015) {
      const mx = ds.width * mPct;
      const my = ds.height * mPct;
      const wB = ds.width - 2 * mx;
      const hB = ds.height - 2 * my;
      const res = scoreCheckerboardCandidate(integ, mx, my, wB, hB);
      if (res && (!best || res.score > best.score)) {
        best = { ...res, x0: mx, y0: my, wB, hB };
      }
    }
  }

  // Multi-scale coarse search across the entire image
  const minS = Math.max(48, Math.round(minDim * 0.28));
  const maxS = minDim;
  const sStep = Math.max(2, Math.round(minDim * 0.025));

  for (let S = maxS; S >= minS; S -= sStep) {
    const step = Math.max(2, Math.round(S / 24));
    for (let y0 = 0; y0 <= ds.height - S; y0 += step) {
      for (let x0 = 0; x0 <= ds.width - S; x0 += step) {
        const res = scoreCheckerboardCandidate(integ, x0, y0, S, S);
        if (res && (!best || res.score > best.score)) {
          best = { ...res, x0, y0, wB: S, hB: S };
        }
      }
    }
  }

  if (!best) {
    // Fallback to centered 88% square so user can still adjust the 4 corner handles
    const side = Math.round(Math.min(img.width, img.height) * 0.88);
    const fx = Math.round((img.width - side) / 2);
    const fy = Math.round((img.height - side) / 2);
    return {
      detected: false,
      confidence: 0.25,
      box: { x: fx, y: fy, width: side, height: side },
      corners: [
        { x: fx, y: fy },
        { x: fx + side, y: fy },
        { x: fx + side, y: fy + side },
        { x: fx, y: fy + side },
      ],
    };
  }

  // Medium 1-px local search on downsampled image around best coarse box
  const searchR = Math.max(4, Math.round(best.wB / 16));
  const baseBest = { ...best };
  for (let dw = -searchR; dw <= searchR; dw += 2) {
    const wB = clamp(baseBest.wB + dw, 32, ds.width);
    const hB = clamp(baseBest.hB + dw, 32, ds.height);
    for (let dy = -searchR; dy <= searchR; dy += 1) {
      const y0 = clamp(baseBest.y0 + dy, 0, ds.height - hB);
      for (let dx = -searchR; dx <= searchR; dx += 1) {
        const x0 = clamp(baseBest.x0 + dx, 0, ds.width - wB);
        const res = scoreCheckerboardCandidate(integ, x0, y0, wB, hB);
        if (res && res.score > best.score) {
          best = { ...res, x0, y0, wB, hB };
        }
      }
    }
  }

  const approxFull = {
    x: best.x0 * ds.scaleX,
    y: best.y0 * ds.scaleY,
    width: best.wB * ds.scaleX,
    height: best.hB * ds.scaleY,
  };

  const refined = refineBoardBoxFullRes(img, approxFull, Math.max(ds.scaleX, ds.scaleY) * 2.8 + 4);
  const detConf = clamp((best.inliers / 64) * 0.55 + (best.adjHits / 112) * 0.45, 0.30, 0.99);

  return {
    detected: true,
    confidence: Number(detConf.toFixed(3)),
    score: Number(best.score.toFixed(4)),
    inliers: best.inliers,
    adjHits: best.adjHits,
    lightRgb: best.mL.map((v) => Math.round(v)),
    darkRgb: best.mD.map((v) => Math.round(v)),
    box: refined,
    corners: [
      { x: refined.x, y: refined.y },
      { x: refined.x + refined.width, y: refined.y },
      { x: refined.x + refined.width, y: refined.y + refined.height },
      { x: refined.x, y: refined.y + refined.height },
    ],
  };
}

/**
 * Solves 8x8 linear system A * h = b via Gaussian elimination with partial pivoting
 * for 2D projective homography mapping [0, outSize]^2 -> quad [TL, TR, BR, BL].
 */
function solveHomography(outSize, corners) {
  const src = [
    [0, 0],
    [outSize, 0],
    [outSize, outSize],
    [0, outSize],
  ];
  const A = Array.from({ length: 8 }, () => new Float64Array(9));
  for (let i = 0; i < 4; i++) {
    const u = src[i][0];
    const v = src[i][1];
    const x = corners[i].x;
    const y = corners[i].y;
    const r0 = i * 2;
    const r1 = r0 + 1;
    A[r0][0] = u;
    A[r0][1] = v;
    A[r0][2] = 1;
    A[r0][6] = -u * x;
    A[r0][7] = -v * x;
    A[r0][8] = x;

    A[r1][3] = u;
    A[r1][4] = v;
    A[r1][5] = 1;
    A[r1][6] = -u * y;
    A[r1][7] = -v * y;
    A[r1][8] = y;
  }

  for (let col = 0; col < 8; col++) {
    let pivot = col;
    let maxAbs = Math.abs(A[col][col]);
    for (let row = col + 1; row < 8; row++) {
      const a = Math.abs(A[row][col]);
      if (a > maxAbs) {
        maxAbs = a;
        pivot = row;
      }
    }
    if (pivot !== col) {
      const tmp = A[col];
      A[col] = A[pivot];
      A[pivot] = tmp;
    }
    const div = A[col][col] || 1e-12;
    for (let j = col; j <= 8; j++) A[col][j] /= div;
    for (let row = 0; row < 8; row++) {
      if (row === col) continue;
      const factor = A[row][col];
      if (factor === 0) continue;
      for (let j = col; j <= 8; j++) A[row][j] -= factor * A[col][j];
    }
  }

  return [
    A[0][8], A[1][8], A[2][8],
    A[3][8], A[4][8], A[5][8],
    A[6][8], A[7][8], 1,
  ];
}

/**
 * Warps arbitrary 4-corner quadrilateral [TL, TR, BR, BL] into a canonical outSize x outSize RGBA buffer.
 */
export function warpBoardPerspective(img, corners, outSize = 512) {
  const { width, height, data } = img;
  const H = solveHomography(outSize, corners);
  const out = new Uint8ClampedArray(outSize * outSize * 4);
  const maxX = width - 1;
  const maxY = height - 1;

  for (let y = 0; y < outSize; y++) {
    const v = y + 0.5;
    for (let x = 0; x < outSize; x++) {
      const u = x + 0.5;
      const denom = H[6] * u + H[7] * v + 1;
      const sx = clamp((H[0] * u + H[1] * v + H[2]) / denom - 0.5, 0, maxX);
      const sy = clamp((H[3] * u + H[4] * v + H[5]) / denom - 0.5, 0, maxY);

      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const x1 = Math.min(maxX, x0 + 1);
      const y1 = Math.min(maxY, y0 + 1);
      const fx = sx - x0;
      const fy = sy - y0;
      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      const i00 = (y0 * width + x0) * 4;
      const i10 = (y0 * width + x1) * 4;
      const i01 = (y1 * width + x0) * 4;
      const i11 = (y1 * width + x1) * 4;

      const o = (y * outSize + x) * 4;
      out[o] = Math.round(data[i00] * w00 + data[i10] * w10 + data[i01] * w01 + data[i11] * w11);
      out[o + 1] = Math.round(data[i00 + 1] * w00 + data[i10 + 1] * w10 + data[i01 + 1] * w01 + data[i11 + 1] * w11);
      out[o + 2] = Math.round(data[i00 + 2] * w00 + data[i10 + 2] * w10 + data[i01 + 2] * w01 + data[i11 + 2] * w11);
      out[o + 3] = 255;
    }
  }
  return { width: outSize, height: outSize, data: out };
}

/**
 * Checks whether an RGB pixel is a chromatic UI overlay (green/cyan/blue eval badge, move arrow, red threat arrow)
 * that is distinct from the local square background and from achromatic/warm-wood Staunton pieces.
 */
function isChromaticOverlayPixel(r, g, b, bgR, bgG, bgB) {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const chroma = maxC - minC;
  if (chroma < 32) return false;
  // If close to the square's own background color (e.g. blue/green dark square or olive highlight), it's background, not overlay
  if (rgbDist(r, g, b, bgR, bgG, bgB) < 28) return false;
  // Preserve dark piece outline strokes underneath semi-transparent arrows on light squares!
  if (lum(r, g, b) < 96 && lum(bgR, bgG, bgB) > 135) return false;

  // Green / teal / cyan arrows & eval badges (+31099*, best-move arrows)
  if (g - r > 18 && g >= b - 24) return true;
  // Bright blue badges (+1-*)
  if (b - r > 28 && chroma > 42) return true;
  // Bright red/crimson check or threat arrows/badges
  if (r - g > 55 && r - b > 55) return true;
  // Gold/orange star inside badge
  if (r > 195 && g > 115 && b < 70 && r - b > 130) return true;
  return false;
}

/**
 * Flood-fills exterior background from the 64x64 square boundary so white interiors on white/light squares
 * and black detail lines inside closed piece outlines form solid silhouettes.
 */
function fillEnclosedSilhouette(rawMask, size = 64) {
  const n = size * size;
  const exterior = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;

  const pushIfBg = (idx) => {
    if (!exterior[idx] && !rawMask[idx]) {
      exterior[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let i = 0; i < size; i++) {
    pushIfBg(i); // top row
    pushIfBg((size - 1) * size + i); // bottom row
    pushIfBg(i * size); // left col
    pushIfBg(i * size + (size - 1)); // right col
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % size;
    const y = (idx / size) | 0;
    if (x > 0) pushIfBg(idx - 1);
    if (x < size - 1) pushIfBg(idx + 1);
    if (y > 0) pushIfBg(idx - size);
    if (y < size - 1) pushIfBg(idx + size);
  }

  const solid = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    solid[i] = exterior[i] ? 0 : 1;
  }
  return solid;
}

/**
 * Keeps only connected components of foreground pixels that overlap the central piece anchor zone,
 * stripping disconnected corner rank numbers (8..1), file letters (a..h), or floating top badges (0-).
 */
function keepPieceConnectedComponents(mask, size = 64) {
  const n = size * size;
  const visited = new Uint8Array(n);
  const clean = new Uint8Array(n);
  const queue = new Int32Array(n);
  const deferredParts = [];
  let hasMainBody = false;

  for (let start = 0; start < n; start++) {
    if (!mask[start] || visited[start]) continue;
    let head = 0;
    let tail = 0;
    visited[start] = 1;
    queue[tail++] = start;

    let minX = size;
    let maxX = 0;
    let minY = size;
    let maxY = 0;
    let touchesBaseZone = false;
    let touchesMidZone = false;

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % size;
      const y = (idx / size) | 0;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x >= 13 && x <= 50 && y >= 43 && y <= 59) touchesBaseZone = true;
      if (x >= 14 && x <= 49 && y >= 18 && y <= 46) touchesMidZone = true;

      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= size) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= size) continue;
          const nIdx = ny * size + nx;
          if (mask[nIdx] && !visited[nIdx]) {
            visited[nIdx] = 1;
            queue[tail++] = nIdx;
          }
        }
      }
    }

    const compArea = tail;
    const isCornerGlyph =
      (maxX <= 16 && maxY <= 19) ||
      (minX >= 46 && minY >= 44) ||
      (maxX <= 16 && minY >= 44) ||
      (minX >= 46 && maxY <= 19);
    if (isCornerGlyph) continue;

    if (touchesBaseZone && touchesMidZone && compArea >= 60) {
      hasMainBody = true;
      for (let i = 0; i < tail; i++) clean[queue[i]] = 1;
    } else {
      // Top finial ball/cross OR detached bottom Staunton ribbon/pedestal (e.g. 8zChess Bishop ribbon)
      const isTopFinial = compArea >= 4 && minX >= 17 && maxX <= 46 && minY >= 3 && maxY <= 23;
      const isDetachedPedestal = compArea >= 16 && minX >= 7 && maxX <= 56 && minY >= 44 && maxY <= 61 && (maxX - minX) >= 14;
      if (isTopFinial || isDetachedPedestal) {
        deferredParts.push(Int32Array.from(queue.subarray(0, tail)));
      }
    }
  }

  if (hasMainBody) {
    for (const pixels of deferredParts) {
      for (let i = 0; i < pixels.length; i++) clean[pixels[i]] = 1;
    }
  }
  return clean;
}

function resampleMask(mask, srcW, srcH, x0, y0, boxW, boxH, dstW, dstH) {
  const out = new Uint8Array(dstW * dstH);
  let ones = 0;
  for (let dy = 0; dy < dstH; dy++) {
    const sy0 = y0 + (dy * boxH) / dstH;
    const sy1 = y0 + ((dy + 1) * boxH) / dstH;
    const iy0 = clamp(Math.floor(sy0), 0, srcH - 1);
    const iy1 = clamp(Math.max(iy0 + 1, Math.ceil(sy1)), 1, srcH);
    for (let dx = 0; dx < dstW; dx++) {
      const sx0 = x0 + (dx * boxW) / dstW;
      const sx1 = x0 + ((dx + 1) * boxW) / dstW;
      const ix0 = clamp(Math.floor(sx0), 0, srcW - 1);
      const ix1 = clamp(Math.max(ix0 + 1, Math.ceil(sx1)), 1, srcW);
      let sum = 0;
      let cnt = 0;
      for (let yy = iy0; yy < iy1; yy++) {
        const row = yy * srcW;
        for (let xx = ix0; xx < ix1; xx++) {
          sum += mask[row + xx];
          cnt++;
        }
      }
      const v = cnt > 0 && sum * 2 >= cnt ? 1 : 0;
      out[dy * dstW + dx] = v;
      ones += v;
    }
  }
  return { mask: out, ones };
}

function diceSimilarity(mA, onesA, mB, onesB) {
  if (onesA + onesB === 0) return 0;
  let inter = 0;
  const len = mA.length;
  for (let i = 0; i < len; i++) {
    inter += mA[i] & mB[i];
  }
  return (2 * inter) / (onesA + onesB);
}

function computeShapeGeometry(bb24Mask, bb24Ones, relH, relW) {
  // Asymmetry across vertical midline + horizontal center-of-mass shift from 11.5 (exact Knight invariant!)
  let asymDiff = 0;
  let sumX = 0;
  for (let y = 0; y < 24; y++) {
    const row = y * 24;
    for (let x = 0; x < 24; x++) {
      if (bb24Mask[row + x]) sumX += x;
      if (bb24Mask[row + x] !== bb24Mask[row + (23 - x)]) asymDiff++;
    }
  }
  const asym = bb24Ones > 0 ? asymDiff / (2 * bb24Ones) : 0;
  const centroidOffset = bb24Ones > 0 ? Math.abs(sumX / bb24Ones - 11.5) : 0;

  // Row widths & horizontal runs in top crown rows 1..7 (Queen spikes vs Rook battlements vs King cross vs Pawn/Bishop ball)
  const rowWidths = new Uint8Array(24);
  const rowRuns = new Uint8Array(24);
  for (let y = 0; y < 24; y++) {
    const row = y * 24;
    let first = -1;
    let last = -1;
    let runs = 0;
    let prev = 0;
    for (let x = 0; x < 24; x++) {
      const v = bb24Mask[row + x];
      if (v) {
        if (first < 0) first = x;
        last = x;
        if (!prev) runs++;
      }
      prev = v;
    }
    rowWidths[y] = first >= 0 ? last - first + 1 : 0;
    rowRuns[y] = runs;
  }

  const maxMultiRunCrown = Math.max(rowRuns[1], rowRuns[2], rowRuns[3], rowRuns[4], rowRuns[5], rowRuns[6]);
  const topWidth = (rowWidths[0] + rowWidths[1] + rowWidths[2]) / 3;
  const crossNeckWidth = Math.min(rowWidths[2], rowWidths[3], rowWidths[4]);
  const upperMidWidth = (rowWidths[7] + rowWidths[8] + rowWidths[9] + rowWidths[10]) / 4;
  const kingCrossFlare = upperMidWidth - crossNeckWidth;
  const neckWidth = Math.min(rowWidths[7], rowWidths[8], rowWidths[9], rowWidths[10], rowWidths[11]);

  // Full-profile coherent flank shift across rows 3..19 (both upper-snout recess & lower-jaw recess share the same sign on Knights!)
  let flankShiftSum = 0;
  let flankCount = 0;
  for (let y = 3; y <= 19; y++) {
    const row = y * 24;
    let first = -1;
    let last = -1;
    for (let x = 0; x < 24; x++) {
      if (bb24Mask[row + x]) {
        if (first < 0) first = x;
        last = x;
      }
    }
    if (first >= 0) {
      flankShiftSum += first - (23 - last);
      flankCount++;
    }
  }
  const jawFlankAsym = flankCount > 0 ? Math.abs(flankShiftSum) / flankCount : 0;
  const shaftStd = (() => {
    const vals = [rowWidths[8], rowWidths[10], rowWidths[12], rowWidths[14], rowWidths[16]];
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    return Math.sqrt(vals.reduce((s, v) => s + (v - mean) * (v - mean), 0) / vals.length);
  })();

  return {
    asym,
    centroidOffset,
    jawFlankAsym,
    kingCrossFlare,
    maxMultiRunCrown,
    topWidth,
    upperMidWidth,
    neckWidth,
    shaftStd,
    relH,
    relW,
  };
}

function classifySingleSquare(warpedImg, r, c, globalLight, globalDark) {
  const { width, data } = warpedImg;
  const S = 64;
  const ox = c * S;
  const oy = r * S;
  const isLightSq = ((r + c) & 1) === 0;
  const globalBg = isLightSq ? globalLight : globalDark;

  // 1) Measure local square background from clean margin ring (handles olive/yellow last-move highlights!)
  const ringPixels = [];
  for (let y = 2; y < 62; y++) {
    for (let x = 2; x < 62; x++) {
      const inCore = x >= 10 && x <= 53 && y >= 7 && y <= 58;
      if (inCore) continue;
      // Exclude corner coordinate glyph zones
      if (x < 17 && y < 19) continue;
      if (x > 45 && y > 44) continue;
      const idx = ((oy + y) * width + (ox + x)) * 4;
      const pr = data[idx];
      const pg = data[idx + 1];
      const pb = data[idx + 2];
      // Skip chromatic arrow shaft crossing the ring
      if (isChromaticOverlayPixel(pr, pg, pb, globalBg[0], globalBg[1], globalBg[2])) {
        // Still could be a highlighted square (olive f4/g4): olive has low G-R (~4), so isChromaticOverlayPixel is FALSE for olive!
        continue;
      }
      ringPixels.push([pr, pg, pb]);
    }
  }

  const localBg = ringPixels.length >= 40 ? medianRgb(ringPixels) : globalBg;
  const ringDists = ringPixels.map((p) => rgbDist(p[0], p[1], p[2], localBg[0], localBg[1], localBg[2]));
  const ringNoise = medianNum(ringDists);
  const bgThreshold = clamp(Math.max(13.5, ringNoise * 3.6 + 9.0), 13.5, 27.0);

  const oppositeBg = isLightSq ? globalDark : globalLight;

  // 2) Extract raw non-overlay foreground mask (strictly inside [6..57] x [5..59] to exclude 1-4px outer board frame bleed)
  const rawMask = new Uint8Array(S * S);
  for (let y = 5; y < 60; y++) {
    for (let x = 6; x < 58; x++) {
      // Mask out corner rank digits (col 0 top-left) and file letters (row 7 bottom-right)
      if (c === 0 && x <= 18 && y <= 23) {
        const cIdx = ((oy + y) * width + (ox + x)) * 4;
        if (x <= 13 || rgbDist(data[cIdx], data[cIdx + 1], data[cIdx + 2], oppositeBg[0], oppositeBg[1], oppositeBg[2]) < 52) {
          continue;
        }
      }
      if (r === 7 && x >= 53 && y >= 48) {
        const fIdx = ((oy + y) * width + (ox + x)) * 4;
        const fl = lum(data[fIdx], data[fIdx + 1], data[fIdx + 2]);
        if (x >= 55 || (fl >= 50 && rgbDist(data[fIdx], data[fIdx + 1], data[fIdx + 2], oppositeBg[0], oppositeBg[1], oppositeBg[2]) < 36)) {
          continue;
        }
      }
      const idx = ((oy + y) * width + (ox + x)) * 4;
      const pr = data[idx];
      const pg = data[idx + 1];
      const pb = data[idx + 2];
      if (isChromaticOverlayPixel(pr, pg, pb, localBg[0], localBg[1], localBg[2])) continue;
      if (rgbDist(pr, pg, pb, localBg[0], localBg[1], localBg[2]) > bgThreshold) {
        rawMask[y * S + x] = 1;
      }
    }
  }

  // Slight 3x3 morphological bridge for 1-px JPEG gaps in thin dark outline on bright light squares
  const bridged = new Uint8Array(S * S);
  for (let y = 1; y < 63; y++) {
    for (let x = 1; x < 63; x++) {
      const i = y * S + x;
      if (rawMask[i]) {
        bridged[i] = 1;
      } else if (
        (rawMask[i - 1] && rawMask[i + 1]) ||
        (rawMask[i - S] && rawMask[i + S])
      ) {
        bridged[i] = 1;
      }
    }
  }

  const solid = fillEnclosedSilhouette(bridged, S);
  const mask = keepPieceConnectedComponents(solid, S);

  // 3) Check pedestal base & mid-body occupancy (eliminates eval badges 0-, +1-*, +31099*, legal dots, arrows)
  let totalFg = 0;
  let baseFg = 0;
  let midFg = 0;
  let minX = S;
  let maxX = -1;
  let minY = S;
  let maxY = -1;

  for (let y = 0; y < S; y++) {
    const row = y * S;
    for (let x = 0; x < S; x++) {
      if (!mask[row + x]) continue;
      totalFg++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x >= 14 && x <= 49 && y >= 46 && y <= 58) baseFg++;
      if (x >= 14 && x <= 49 && y >= 22 && y <= 45) midFg++;
    }
  }

  const baseOcc = baseFg / (36 * 13);
  const midOcc = midFg / (36 * 24);
  const boxW = maxX >= minX ? maxX - minX + 1 : 0;
  const boxH = maxY >= minY ? maxY - minY + 1 : 0;
  const relH = boxH / S;
  const relW = boxW / S;

  if (totalFg < 180 || baseOcc < 0.14 || midOcc < 0.11 || relH < 0.42 || relW < 0.30) {
    // Empty square! Confidence is higher the cleaner the square is
    const noiseRatio = clamp(totalFg / 220, 0, 1);
    const emptyConf = clamp(0.99 - 0.24 * noiseRatio, 0.72, 0.99);
    return {
      piece: '.',
      confidence: Number(emptyConf.toFixed(3)),
      candidates: ['.', 'P', 'p'],
    };
  }

  // 4) Determine piece color (White 'w' vs Black 'b') from interior eroded silhouette luminance
  const interiorLums = [];
  const allFgLums = [];
  for (let y = minY; y <= maxY; y++) {
    const row = y * S;
    for (let x = minX; x <= maxX; x++) {
      const i = row + x;
      if (!mask[i]) continue;
      const idx = ((oy + y) * width + (ox + x)) * 4;
      const pr = data[idx];
      const pg = data[idx + 1];
      const pb = data[idx + 2];
      // Skip green/blue translucent arrow pixels overlapping a piece when measuring piece brightness
      if (isChromaticOverlayPixel(pr, pg, pb, localBg[0], localBg[1], localBg[2])) continue;
      const l = lum(pr, pg, pb);
      allFgLums.push(l);
      // 2-px erosion to sample interior fill rather than dark outer stroke
      if (
        x >= 2 && x < S - 2 && y >= 2 && y < S - 2 &&
        mask[i - 1] && mask[i + 1] && mask[i - S] && mask[i + S] &&
        mask[i - 2] && mask[i + 2]
      ) {
        interiorLums.push(l);
      }
    }
  }

  const sampleLums = interiorLums.length >= 20 ? interiorLums : allFgLums;
  sampleLums.sort((a, b) => a - b);
  const p72 = sampleLums.length ? sampleLums[Math.min(sampleLums.length - 1, Math.floor(sampleLums.length * 0.72))] : 128;
  const p55 = sampleLums.length ? sampleLums[Math.min(sampleLums.length - 1, Math.floor(sampleLums.length * 0.55))] : 128;
  const colorIndicator = 0.60 * p72 + 0.40 * p55;
  const isWhitePiece = colorIndicator >= 132;
  const colorConf = clamp(Math.abs(colorIndicator - 132) / 75 + 0.55, 0.55, 1.0);

  // 5) Classify piece type (p, n, b, r, q, k) via dual-scale template Dice + geometric invariants
  const sq32 = resampleMask(mask, S, S, 0, 0, S, S, 32, 32);
  const bb24 = resampleMask(mask, S, S, minX, minY, boxW, boxH, 24, 24);
  const geom = computeShapeGeometry(bb24.mask, bb24.ones, relH, relW);
  const templates = getDecodedTemplates();

  const bestByType = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };

  for (let i = 0; i < templates.length; i++) {
    const t = templates[i];
    const dSq = diceSimilarity(sq32.mask, sq32.ones, t.sqMask, t.sqOnes);
    const dBb = diceSimilarity(bb24.mask, bb24.ones, t.bbMask, t.bbOnes);
    const sizeDiff = Math.abs(relH - t.relH) * 0.55 + Math.abs(relW - t.relW) * 0.45;
    const score = 0.44 * dSq + 0.56 * dBb - 0.20 * sizeDiff;
    if (score > bestByType[t.type]) {
      bestByType[t.type] = score;
    }
  }

  // Geometric Staunton tie-breakers / structural priors
  // Gentle, strictly-gated Staunton tie-breakers (never override strong template matches!)
  if ((geom.asym >= 0.22 || geom.centroidOffset >= 0.42) && geom.upperMidWidth >= 17.0) {
    bestByType.n += 0.030;
  } else if (geom.asym < 0.04 && geom.centroidOffset < 0.12 && relW >= 0.64) {
    bestByType.n -= 0.025;
  }

  if (geom.maxMultiRunCrown >= 4) bestByType.q += 0.035;
  else if (geom.maxMultiRunCrown === 3 && relW > 0.66) bestByType.q += 0.020;

  if (relW >= 0.63 && geom.topWidth > 0 && geom.topWidth <= 6.5 && geom.kingCrossFlare >= 10.0 && geom.maxMultiRunCrown <= 2) {
    bestByType.k += 0.030;
  } else if (geom.topWidth >= 9.0) {
    bestByType.k -= 0.035;
  }

  if (geom.asym < 0.10 && geom.maxMultiRunCrown === 1 && relH < 0.69 && relW < 0.55 && geom.neckWidth <= 9) {
    bestByType.p += 0.025;
  }

  if (geom.topWidth >= 14.0 && geom.shaftStd < 2.0 && relH < 0.74) {
    bestByType.r += 0.025;
  }

  const ranked = Object.entries(bestByType).sort((a, b) => b[1] - a[1]);
  const [bestType, bestScore] = ranked[0];
  const secondScore = ranked[1][1];
  const margin = Math.max(0, bestScore - secondScore);

  // Calibrated confidence combining absolute template match, runner-up margin, and color certainty
  const rawConf = clamp((bestScore - 0.58) * 1.65 + margin * 1.85, 0.35, 0.99) * colorConf;
  const finalConf = Number(clamp(rawConf, 0.35, 0.99).toFixed(3));
  const formatPiece = (pt, white) => (white ? pt.toUpperCase() : pt.toLowerCase());

  const candidates = [
    formatPiece(ranked[0][0], isWhitePiece),
    formatPiece(ranked[1][0], isWhitePiece),
    formatPiece(ranked[2][0], isWhitePiece),
    '.',
  ];

  return {
    piece: formatPiece(bestType, isWhitePiece),
    confidence: finalConf,
    score: Number(bestScore.toFixed(4)),
    margin: Number(margin.toFixed(4)),
    candidates,
  };
}

/**
 * Rotates an 8x8 matrix (and optional confidences) by 180 degrees when toggling White-bottom <-> Black-bottom.
 */
export function flipMatrix180(matrix) {
  return Array.from({ length: 8 }, (_, r) =>
    Array.from({ length: 8 }, (__, c) => matrix[7 - r][7 - c])
  );
}

/**
 * Classifies all 64 squares of a canonical 512x512 warped board image.
 */
export function classifyWarpedBoard(warpedImg, { orientation = 'white', confidenceThreshold = LOW_CONFIDENCE_THRESHOLD } = {}) {
  if (warpedImg.width !== 512 || warpedImg.height !== 512) {
    throw new Error(`Expected 512x512 warped board, got ${warpedImg.width}x${warpedImg.height}`);
  }

  // Estimate global Light & Dark square RGB medians across the 64 square margin rings
  const evenRings = [];
  const oddRings = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const ox = c * 64;
      const oy = r * 64;
      const samples = [];
      for (let y = 4; y < 60; y += 3) {
        for (let x = 4; x < 60; x += 3) {
          if (x >= 10 && x <= 53 && y >= 8 && y <= 57) continue;
          if (x < 17 && y < 19) continue;
          if (x > 45 && y > 44) continue;
          const idx = ((oy + y) * 512 + (ox + x)) * 4;
          samples.push([warpedImg.data[idx], warpedImg.data[idx + 1], warpedImg.data[idx + 2]]);
        }
      }
      const med = medianRgb(samples);
      if (((r + c) & 1) === 0) evenRings.push(med);
      else oddRings.push(med);
    }
  }
  const globalLight = medianRgb(evenRings);
  const globalDark = medianRgb(oddRings);

  const visualMatrix = Array.from({ length: 8 }, () => new Array(8).fill('.'));
  const visualConf = Array.from({ length: 8 }, () => new Array(8).fill(0.99));
  const visualCandidates = Array.from({ length: 8 }, () => new Array(8).fill(null));

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const res = classifySingleSquare(warpedImg, r, c, globalLight, globalDark);
      visualMatrix[r][c] = res.piece;
      visualConf[r][c] = res.confidence;
      visualCandidates[r][c] = res.candidates;
    }
  }

  // Heuristic auto-orientation hint (only used when caller sets orientation === 'auto')
  let resolvedOrientation = orientation;
  if (orientation === 'auto') {
    let whiteBottomScore = 0;
    for (let c = 0; c < 8; c++) {
      if (visualMatrix[6][c] === 'P') whiteBottomScore += 2;
      if (visualMatrix[1][c] === 'p') whiteBottomScore += 2;
      if (visualMatrix[7][c] === 'K' || visualMatrix[7][c] === 'R') whiteBottomScore += 1.5;
      if (visualMatrix[0][c] === 'k' || visualMatrix[0][c] === 'r') whiteBottomScore += 1.5;

      if (visualMatrix[1][c] === 'P') whiteBottomScore -= 2;
      if (visualMatrix[6][c] === 'p') whiteBottomScore -= 2;
      if (visualMatrix[0][c] === 'K' || visualMatrix[0][c] === 'R') whiteBottomScore -= 1.5;
      if (visualMatrix[7][c] === 'k' || visualMatrix[7][c] === 'r') whiteBottomScore -= 1.5;
    }
    resolvedOrientation = whiteBottomScore < -2 ? 'black' : 'white';
  }

  const matrix = resolvedOrientation === 'black' ? flipMatrix180(visualMatrix) : visualMatrix;
  const confidences = resolvedOrientation === 'black' ? flipMatrix180(visualConf) : visualConf;
  const candidates = resolvedOrientation === 'black' ? flipMatrix180(visualCandidates) : visualCandidates;

  const lowConfidenceSquares = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (confidences[r][c] < confidenceThreshold) {
        const sq = `${String.fromCharCode(97 + c)}${8 - r}`;
        lowConfidenceSquares.push({ row: r, col: c, square: sq, piece: matrix[r][c], confidence: confidences[r][c] });
      }
    }
  }

  return {
    matrix,
    confidences,
    candidates,
    visualMatrix,
    orientation: resolvedOrientation,
    lowConfidenceSquares,
    lightRgb: globalLight.map((v) => Math.round(v)),
    darkRgb: globalDark.map((v) => Math.round(v)),
  };
}

/**
 * Infers sensible default castling rights based on King and Rook home-square presence.
 */
export function inferDefaultCastling(matrix) {
  let rights = '';
  if (matrix[7]?.[4] === 'K') {
    if (matrix[7][7] === 'R') rights += 'K';
    if (matrix[7][0] === 'R') rights += 'Q';
  }
  if (matrix[0]?.[4] === 'k') {
    if (matrix[0][7] === 'r') rights += 'k';
    if (matrix[0][0] === 'r') rights += 'q';
  }
  return rights || '-';
}

/**
 * Converts an 8x8 standard-oriented matrix (row 0 = rank 8 .. row 7 = rank 1) to FEN piece placement.
 */
export function matrixToPlacement(matrix) {
  const ranks = [];
  for (let r = 0; r < 8; r++) {
    let rankStr = '';
    let emptyRun = 0;
    for (let c = 0; c < 8; c++) {
      const p = matrix[r]?.[c] || '.';
      if (!p || p === '.') {
        emptyRun++;
      } else {
        if (emptyRun > 0) {
          rankStr += String(emptyRun);
          emptyRun = 0;
        }
        rankStr += p;
      }
    }
    if (emptyRun > 0) rankStr += String(emptyRun);
    ranks.push(rankStr);
  }
  return ranks.join('/');
}

/**
 * Builds a complete 6-field canonical FEN string.
 */
export function buildFen({
  matrix,
  turn = 'w',
  castling = null,
  ep = '-',
  halfmove = 0,
  fullmove = 1,
} = {}) {
  const placement = matrixToPlacement(matrix);
  const side = turn === 'b' ? 'b' : 'w';
  let castleStr = castling == null ? inferDefaultCastling(matrix) : String(castling).trim();
  castleStr = ['K', 'Q', 'k', 'q'].filter((ch) => castleStr.includes(ch)).join('') || '-';
  const epClean = /^[a-h][36]$/.test(String(ep || '').trim()) ? String(ep).trim() : '-';
  const hm = Math.max(0, Math.floor(Number(halfmove) || 0));
  const fm = Math.max(1, Math.floor(Number(fullmove) || 1));
  return `${placement} ${side} ${castleStr} ${epClean} ${hm} ${fm}`;
}

/**
 * Parses a FEN string (either 6-field FEN or bare placement) back into { matrix, turn, castling, ep, halfmove, fullmove }.
 */
export function parseFenToState(fenStr) {
  const parts = String(fenStr || '').trim().split(/\s+/);
  if (!parts[0]) return null;
  const rows = parts[0].split('/');
  if (rows.length !== 8) return null;
  const matrix = [];
  for (let r = 0; r < 8; r++) {
    const row = [];
    for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '8') {
        const count = Number(ch);
        for (let k = 0; k < count; k++) row.push('.');
      } else if (/^[PNBRQKpnbrqk]$/.test(ch)) {
        row.push(ch);
      } else {
        return null;
      }
    }
    if (row.length !== 8) return null;
    matrix.push(row);
  }
  const turn = parts[1] === 'b' ? 'b' : 'w';
  const castling = parts[2] ? (['K', 'Q', 'k', 'q'].filter((c) => parts[2].includes(c)).join('') || '-') : inferDefaultCastling(matrix);
  const ep = /^[a-h][36]$/.test(parts[3] || '') ? parts[3] : '-';
  const halfmove = Math.max(0, Math.floor(Number(parts[4]) || 0));
  const fullmove = Math.max(1, Math.floor(Number(parts[5]) || 1));
  return { matrix, turn, castling, ep, halfmove, fullmove };
}

function isSquareAttackedBy(matrix, targetR, targetC, attackerColor) {
  const isWhite = attackerColor === 'w';
  const P = isWhite ? 'P' : 'p';
  const N = isWhite ? 'N' : 'n';
  const B = isWhite ? 'B' : 'b';
  const R = isWhite ? 'R' : 'r';
  const Q = isWhite ? 'Q' : 'q';
  const K = isWhite ? 'K' : 'k';

  // Pawn attacks
  const pawnRow = isWhite ? targetR + 1 : targetR - 1;
  if (pawnRow >= 0 && pawnRow < 8) {
    if (targetC > 0 && matrix[pawnRow][targetC - 1] === P) return true;
    if (targetC < 7 && matrix[pawnRow][targetC + 1] === P) return true;
  }

  // Knight attacks
  const kOffsets = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  for (const [dr, dc] of kOffsets) {
    const rr = targetR + dr;
    const cc = targetC + dc;
    if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && matrix[rr][cc] === N) return true;
  }

  // King adjacency
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const rr = targetR + dr;
      const cc = targetC + dc;
      if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && matrix[rr][cc] === K) return true;
    }
  }

  // Sliding orthogonal (R, Q)
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    let rr = targetR + dr;
    let cc = targetC + dc;
    while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
      const p = matrix[rr][cc];
      if (p !== '.') {
        if (p === R || p === Q) return true;
        break;
      }
      rr += dr;
      cc += dc;
    }
  }

  // Sliding diagonal (B, Q)
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    let rr = targetR + dr;
    let cc = targetC + dc;
    while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
      const p = matrix[rr][cc];
      if (p !== '.') {
        if (p === B || p === Q) return true;
        break;
      }
      rr += dr;
      cc += dc;
    }
  }

  return false;
}

/**
 * Validates chess legality of an 8x8 position matrix + side to move.
 */
export function validateChessPosition(matrix, turn = 'w') {
  const errors = [];
  const warnings = [];
  let wk = null;
  let bk = null;
  let wkCount = 0;
  let bkCount = 0;
  let wpCount = 0;
  let bpCount = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = matrix[r]?.[c] || '.';
      if (p === 'K') {
        wkCount++;
        wk = [r, c];
      } else if (p === 'k') {
        bkCount++;
        bk = [r, c];
      } else if (p === 'P') {
        wpCount++;
        if (r === 0 || r === 7) errors.push('pawn_on_back_rank');
      } else if (p === 'p') {
        bpCount++;
        if (r === 0 || r === 7) errors.push('pawn_on_back_rank');
      }
    }
  }

  if (wkCount !== 1) errors.push(wkCount === 0 ? 'missing_white_king' : 'multiple_white_kings');
  if (bkCount !== 1) errors.push(bkCount === 0 ? 'missing_black_king' : 'multiple_black_kings');
  if (wpCount > 8 || bpCount > 8) warnings.push('more_than_8_pawns');

  if (wk && bk) {
    if (Math.abs(wk[0] - bk[0]) <= 1 && Math.abs(wk[1] - bk[1]) <= 1) {
      errors.push('kings_adjacent');
    }
    // Side NOT to move cannot currently be in check
    if (turn === 'w' && isSquareAttackedBy(matrix, bk[0], bk[1], 'w')) {
      errors.push('opponent_king_in_check');
    } else if (turn === 'b' && isSquareAttackedBy(matrix, wk[0], wk[1], 'b')) {
      errors.push('opponent_king_in_check');
    }
  }

  return {
    valid: errors.length === 0,
    errors: [...new Set(errors)],
    warnings: [...new Set(warnings)],
  };
}

/**
 * Full Stage-1 convenience pipeline: detect 4 corners -> warp 512x512 -> classify 64 squares -> build FEN.
 */
export function recognizeChessboardImage(img, options = {}) {
  const detection = options.corners
    ? { detected: true, confidence: 1, corners: options.corners }
    : detectChessboardCorners(img);
  const warped = warpBoardPerspective(img, detection.corners, 512);
  const classified = classifyWarpedBoard(warped, {
    orientation: options.orientation || 'white',
    confidenceThreshold: options.confidenceThreshold ?? LOW_CONFIDENCE_THRESHOLD,
  });
  const turn = options.turn === 'b' ? 'b' : 'w';
  const castling = options.castling != null ? options.castling : inferDefaultCastling(classified.matrix);
  const fen = buildFen({
    matrix: classified.matrix,
    turn,
    castling,
    ep: options.ep || '-',
    halfmove: options.halfmove ?? 0,
    fullmove: options.fullmove ?? 1,
  });
  const validation = validateChessPosition(classified.matrix, turn);
  return {
    fen,
    placement: matrixToPlacement(classified.matrix),
    detection,
    warped,
    ...classified,
    turn,
    castling,
    validation,
  };
}
