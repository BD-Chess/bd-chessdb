/* 100% Clean-Room Vector Staunton Chess Pieces (45x45 canonical SVG viewBox).
 * 1:1 port of iOS 8zChess ChessPieceVectorView — crisp at any DPR, zero Unicode emoji artifacts.
 * SPDX-License-Identifier: MIT
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function pieceMarkup(color, type) {
  const isWhite = color === 'w';
  const fill = isWhite ? '#fefeff' : '#1c232d';
  const stroke = isWhite ? '#161c24' : '#0b0f14';
  const detail = isWhite ? '#161c24' : '#e6eef5';
  const shadow = isWhite ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.30)';
  const sw = 1.5;

  const baseAttrs = `fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`;
  const detAttrs = `fill="none" stroke="${detail}" stroke-linecap="round" stroke-linejoin="round"`;

  let inner = '';
  switch (type) {
    case 'p':
      inner = `
        <path ${baseAttrs} d="M11 40 L34 40 C34 35.8 31.2 33.8 28.2 32.5 C26.8 28.8 25.8 24.5 25.6 20.8 C27.6 20.2 28.4 18.9 27.2 17.8 L17.8 17.8 C16.6 18.9 17.4 20.2 19.4 20.8 C19.2 24.5 18.2 28.8 16.8 32.5 C13.8 33.8 11 35.8 11 40 Z"/>
        <circle cx="22.5" cy="13.1" r="4.95" ${baseAttrs}/>
        ${isWhite
          ? `<path ${detAttrs} stroke-width="1.0" d="M17.2 32.8 L27.8 32.8 M12.4 37.5 L32.6 37.5"/>`
          : `<path ${detAttrs} stroke-width="1.1" d="M18.5 19.6 L26.5 19.6 M15.8 33.2 C19.5 32.3 25.5 32.3 29.2 33.2 M13 37.3 L32 37.3"/>`
        }`;
      break;

    case 'r':
      inner = `
        <path ${baseAttrs} d="M9.5 40 L35.5 40 L35.5 36.8 L32.5 34 L31.2 32 L31.2 17.5 L34.2 15 L34.2 9.5 L29.8 9.5 L29.8 12.5 L25.2 12.5 L25.2 9.5 L19.8 9.5 L19.8 12.5 L15.2 12.5 L15.2 9.5 L10.8 9.5 L10.8 15 L13.8 17.5 L13.8 32 L12.5 34 L9.5 36.8 Z"/>
        <path ${detAttrs} stroke-width="1.1" d="M11.4 15 L33.6 15 M14.2 17.5 L30.8 17.5 M14.2 32 L30.8 32 M12.6 34.2 L32.4 34.2 M10.6 37 L34.4 37"/>`;
      break;

    case 'n':
      inner = `
        <path ${baseAttrs} d="M9.5 40 L35.5 40 C35.5 36.6 33.5 35 31 34.5 L14 34.5 C11.5 35 9.5 36.6 9.5 40 Z"/>
        <path ${baseAttrs} d="M14.2 34.5 C14.2 29.8 18.8 27 21.8 22.8 C19 23.6 16 25.8 13.4 26.2 C11.2 26.5 9.4 25 9.6 22.8 C9.8 21 12 18.5 14.2 15.8 C15.5 14.2 16.6 12.2 17.5 10.6 L17 7.2 C19.2 7.8 21 9.2 21.8 10.2 C22.8 9 24.2 7.8 25.4 7.6 C25.2 9.2 24.8 10.4 24.5 11 C30.8 12.5 35.4 18.8 35.4 27.5 C35.4 30.8 34.2 33.2 32.5 34.5 Z"/>
        <circle cx="17.5" cy="15.6" r="1.25" fill="${detail}"/>
        <circle cx="11.9" cy="23.2" r="0.85" fill="${detail}"/>
        <path ${detAttrs} stroke-width="1.15" d="M24.2 12.4 C29.2 14.5 32.6 19.6 32.5 27.4 C32.4 29.8 31.6 31.8 30.5 33"/>
        ${!isWhite ? `<path ${detAttrs} stroke-width="1.08" d="M14.8 34.5 L31.5 34.5 M12 37.3 L33 37.3"/>` : ''}`;
      break;

    case 'b':
      inner = `
        <path ${baseAttrs} d="M9 39.2 C12.5 37.8 18 38.2 22.5 36.2 C27 38.2 32.5 37.8 36 39.2 L35 41 C31.2 39.6 26.5 40 22.5 38.4 C18.5 40 13.8 39.6 10 41 Z"/>
        <path ${baseAttrs} d="M15 34.8 L30 34.8 C30 32.2 28.2 31 27 30 C30.8 27.2 32.2 22.4 30 17.5 C28.4 14 25.4 11.4 22.5 10.2 C19.6 11.4 16.6 14 15 17.5 C12.8 22.4 14.2 27.2 18 30 C16.8 31 15 32.2 15 34.8 Z"/>
        <circle cx="22.5" cy="8.2" r="2.3" ${baseAttrs}/>
        <path ${detAttrs} stroke-width="1.4" d="M22.5 15.8 L22.5 22.8 M19.2 19.2 L25.8 19.2"/>
        <path ${detAttrs} stroke-width="1.14" d="M17.6 29.8 C20.5 28.8 24.5 28.8 27.4 29.8 M15.6 33 C19.5 32 25.5 32 29.4 33"/>`;
      break;

    case 'q':
      inner = `
        <path ${baseAttrs} d="M10 38.8 C16.5 40.6 28.5 40.6 35 38.8 L35 35.2 C35 33.2 33.4 32 33.4 32 L37.5 14.8 L31 25.2 L30.2 11.4 L25.4 24.2 L22.5 9.8 L19.6 24.2 L14.8 11.4 L14 25.2 L7.5 14.8 L11.6 32 C11.6 32 10 33.2 10 35.2 Z"/>
        ${[[7.2, 13.4], [14.4, 10.0], [22.5, 8.4], [30.6, 10.0], [37.8, 13.4]].map(([x, y]) => `
          <circle cx="${x}" cy="${y}" r="2.25" ${baseAttrs}/>
          ${!isWhite ? `<circle cx="${x}" cy="${y}" r="0.72" fill="${detail}" fill-opacity="0.72"/>` : ''}
        `).join('')}
        <path ${detAttrs} stroke-width="1.15" d="M11.8 32 C18 30.2 27 30.2 33.2 32 M11 35.2 C18 33.6 27 33.6 34 35.2 M11.2 37.8 C18 36.4 27 36.4 33.8 37.8"/>`;
      break;

    case 'k':
      inner = `
        <path fill="none" stroke="${stroke}" stroke-width="2.35" stroke-linecap="round" d="M22.5 5.4 L22.5 12.8 M19.2 8.4 L25.8 8.4"/>
        ${!isWhite ? `<path ${detAttrs} stroke-width="0.75" d="M22.5 5.9 L22.5 12 M19.7 8.4 L25.3 8.4"/>` : ''}
        <path ${baseAttrs} d="M22.5 25.5 C22.5 25.5 27 18 25.5 14.5 C25.5 14.5 24.5 12 22.5 12 C20.5 12 19.5 14.5 19.5 14.5 C18 18 22.5 25.5 22.5 25.5 Z"/>
        <path ${baseAttrs} d="M10.5 38.8 C16.5 41 28.5 41 34.5 38.8 L34.5 31.8 C34.5 31.8 38.8 25.4 37.2 19.8 C35.8 15 30.8 14 27.2 16.6 C24.8 18.4 23.4 21.6 22.5 24.8 C21.6 21.6 20.2 18.4 17.8 16.6 C14.2 14 9.2 15 7.8 19.8 C6.2 25.4 10.5 31.8 10.5 31.8 Z"/>
        <path ${detAttrs} stroke-width="1.15" d="M22.5 24.8 L22.5 31.5 M11.2 31.8 C17.5 29.8 27.5 29.8 33.8 31.8 M11.2 35.2 C17.5 33.4 27.5 33.4 33.8 35.2 M11.2 38.2 C17.5 36.6 27.5 36.6 33.8 38.2"/>`;
      break;
  }

  return `<svg xmlns="${SVG_NS}" viewBox="0 0 45 45" class="piece-svg" aria-hidden="true" focusable="false"><g class="piece-g">${inner}</g></svg>`;
}

const CACHE = new Map();

export function getPieceSvg(color, type) {
  const key = `${color}${type}`;
  if (!CACHE.has(key)) {
    CACHE.set(key, pieceMarkup(color, type));
  }
  return CACHE.get(key);
}
