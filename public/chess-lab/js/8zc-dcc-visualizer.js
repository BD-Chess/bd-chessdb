/* ChessBest · DCC Move-Survival & Fragility Visualizer (WH-28)
 * Pure client-side deterministic JS/SVG analyzer for PGN trajectories, regime breaks,
 * and candidate move-survival / branching over any FEN or PGN — zero server required.
 *
 * R4 Boundary:
 *  - MEASURED: PGN {DCC:...} / [%eval ...] records, legal move counts, and optional
 *    local Stockfish 18 Lite WASM MultiPV depth traces.
 *  - EXPERIMENTAL HEURISTIC: DCC rank, ADSR waveform shapes, LZ76 positional complexity,
 *    and client-side 2-ply tactical survival / fragility indices explain stability &
 *    fragility over engine scores; they do NOT claim stronger play than Stockfish/LCZero.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ChessDCCVisualizer = api;
})(typeof window === 'object' ? window : globalThis, function (root) {
  'use strict';

  const SCHEMA = 'chessbest-dcc-fragility/1';
  const PIECE_CP = Object.freeze({ p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 });
  const PIECE_GLYPH = Object.freeze({
    wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
    bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
  });
  const DEPTH_PALETTE = ['#5eead4', '#60a5fa', '#fbbf24', '#c084fc', '#f87171'];

  // Canonical measured PGNs from repository root:
  // public/0-1_LCZero-Stockfish_DCC_eval_LA10.pgn & public/0-1_LCZero-Stockfish_DCC_eval.pgn
  const PRESET_PGN_LA10 = `[Event "TCEC Season 27 - Superfinal"]
[Date "2025.01.02"]
[Round "97.1"]
[White "LCZero 0.31 (BT4-it332)"]
[Black "Stockfish dev 2024-12-08"]
[Result "0-1"]
[WhiteElo "3652"]
[BlackElo "3683"]
[ECO "B02"]
[Opening "Alekhine's defence"]
[Variation "Maroczy variation"]
[PlyCount "124"]
[Termination "adjudication"]
[TerminationDetails "SyzygyTB"]
[DCC_Version "0.6.1"]
[DCC_Depth "10"]
[DCC_TopCandidates "5"]
[DCC_WhiteAccuracy "60%"]
[DCC_BlackAccuracy "81%"]

1. e4 {DCC: raw=+1 dcc=+18 stab=0.60 ADSR=sustained → DCC#1=yes} Nf6
2. d3 c5 {DCC: raw=0 dcc=+16 stab=0.60 ADSR=sustained → DCC#1=yes}
3. c4 {DCC: raw=0 DCC#1=NO} Nc6 {DCC: raw=0 dcc=+16 stab=0.60 ADSR=sustained → mom=0 DCC#1=NO}
4. Nc3 {DCC: raw=0 dcc=+17 stab=0.60 ADSR=sustained → mom=+0 DCC#1=yes} e6 {DCC: raw=0 dcc=+16 stab=0.60 ADSR=sustained → DCC#1=NO}
5. f4 {DCC: raw=-1 dcc=+15 stab=0.60 ADSR=sustained → DCC#1=NO} d5 {DCC: raw=+2 dcc=+18 stab=0.60 ADSR=sustained → DCC#1=yes}
6. e5 {DCC: raw=-2 dcc=+15 stab=0.60 ADSR=sustained → mom=+1 DCC#1=yes} d4 {DCC: raw=+2 dcc=+19 stab=0.60 ADSR=sustained → DCC#1=yes}
7. Ne4 Nxe4 {DCC: raw=+47 dcc=+59 stab=0.33 ADSR=sustained → mom=+1 DCC#1=yes}
8. dxe4 {DCC: raw=-47 dcc=-51 stab=0.33 ADSR=mixed → mom=-8 DCC#1=yes} g5
9. Nf3 g4 {DCC: raw=+91 dcc=+107 stab=0.60 ADSR=sustained → DCC#1=yes}
10. Ng1 {DCC: raw=-88 dcc=-71 stab=0.60 ADSR=sustained → mom=+1 DCC#1=yes} h5 {DCC: raw=+88 dcc=+104 stab=0.60 ADSR=sustained → mom=0 DCC#1=yes}
11. a3 Bd7 {DCC: raw=+90 dcc=+106 stab=0.60 ADSR=sustained → DCC#1=yes}
12. Bd3 {DCC: raw=-90 dcc=-74 stab=0.60 ADSR=sustained → DCC#1=yes} a5 {DCC: raw=+90 dcc=+107 stab=0.60 ADSR=sustained → DCC#1=yes}
13. Bd2 {DCC: raw=-90 dcc=-73 stab=0.60 ADSR=sustained → DCC#1=yes} a4 {DCC: raw=+90 dcc=+107 stab=0.60 ADSR=sustained → DCC#1=yes}
14. h3 {DCC: raw=-90 dcc=-73 stab=0.60 ADSR=sustained → mom=0 DCC#1=yes} Qh4+ {DCC: raw=+90 dcc=+107 stab=0.60 ADSR=sustained → DCC#1=yes}
15. Kf1 {DCC: raw=-90 dcc=-88 stab=0.60 ADSR=mixed ↓ mom=-10 DCC#1=yes} Rg8 {DCC: raw=+90 dcc=+105 stab=0.50 ADSR=sustained → DCC#1=yes}
16. Be1 {DCC: raw=-90 dcc=-90 stab=0.50 ADSR=mixed ↓ mom=-13 DCC#1=yes} g3 {DCC: raw=+90 dcc=+102 stab=0.33 ADSR=sustained → DCC#1=yes}
17. Nf3 {DCC: raw=-90 dcc=-93 stab=0.33 ADSR=mixed ↓ mom=-19 DCC#1=yes} Qd8 {DCC: raw=+90 dcc=+95 stab=0.00 ADSR=sustained → DCC#1=yes}
18. h4 {DCC: raw=-90 dcc=-120 stab=0.00 ADSR=collapse ↓ mom=-39 DCC#1=yes} Rg4 {DCC: raw=+90 dcc=+105 stab=0.50 ADSR=sustained → DCC#1=yes}
19. Kg1 Rxf4 {DCC: raw=+111 dcc=+126 stab=0.50 ADSR=sustained → DCC#1=yes}
20. Bxg3 {DCC: raw=-111 dcc=-96 stab=0.50 ADSR=sustained → DCC#1=yes} Rg4 {DCC: raw=+111 dcc=+123 stab=0.33 ADSR=sustained → DCC#1=yes}
21. Rh3 {DCC: raw=-111 dcc=-100 stab=0.33 ADSR=sustained → DCC#1=yes} Qc7 {DCC: raw=+111 dcc=+115 stab=0.00 ADSR=sustained → DCC#1=yes}
22. Nh2 {DCC: raw=-111 dcc=-106 stab=0.00 ADSR=sustained → DCC#1=yes} Rxg3 {DCC: raw=+111 dcc=+125 stab=0.50 ADSR=sustained → DCC#1=yes}
23. Rxg3 {DCC: raw=-111 dcc=-96 stab=0.50 ADSR=sustained → DCC#1=yes} Nxe5 {DCC: raw=+119 dcc=+135 stab=0.60 ADSR=sustained → DCC#1=yes}
24. Qxh5 {DCC: raw=-119 dcc=-103 stab=0.60 ADSR=sustained → DCC#1=yes} O-O-O {DCC: raw=+119 dcc=+135 stab=0.60 ADSR=sustained → DCC#1=yes}
25. Rh3 Ng6 {DCC: raw=+120 dcc=+134 stab=0.50 ADSR=sustained → DCC#1=yes}
26. Qg5 Be7 {DCC: raw=+148 dcc=+162 stab=0.50 ADSR=sustained → DCC#1=yes}
27. Qh6 {DCC: raw=-148 dcc=-138 stab=0.33 ADSR=sustained → DCC#1=yes} Qf4 {DCC: raw=+148 dcc=+158 stab=0.33 ADSR=sustained → DCC#1=yes}
28. Qxf4 {DCC: raw=-148 dcc=-144 stab=0.00 ADSR=sustained → DCC#1=yes} Nxf4 {DCC: raw=+148 dcc=+152 stab=0.00 ADSR=sustained → DCC#1=yes}
29. Rf3 {DCC: raw=-148 dcc=-134 stab=0.50 ADSR=sustained → DCC#1=yes} Nxd3
30. Rxd3 {DCC: raw=-128 dcc=-124 stab=0.00 ADSR=sustained → DCC#1=yes} Bxh4 {DCC: raw=+128 dcc=+142 stab=0.50 ADSR=sustained → DCC#1=yes}
31. Nf3 {DCC: raw=-128 dcc=-114 stab=0.50 ADSR=sustained → DCC#1=yes} Bf6 {DCC: raw=+136 dcc=+140 stab=0.50 ADSR=unknown → DCC#1=yes}
32. e5 Be7 {DCC: raw=+140 dcc=+154 stab=0.50 ADSR=sustained → DCC#1=yes}
33. Nd2 {DCC: raw=-140 dcc=-125 stab=0.50 ADSR=sustained → DCC#1=yes} b5 {DCC: raw=+140 dcc=+144 stab=0.50 ADSR=unknown → DCC#1=yes}
34. cxb5 Bxb5 {DCC: raw=+168 dcc=+182 stab=0.50 ADSR=sustained → DCC#1=yes}
35. Rf3 {DCC: raw=-168 dcc=-154 stab=0.50 ADSR=sustained → DCC#1=yes} Rf8 {DCC: raw=+168 dcc=+172 stab=0.50 ADSR=unknown → DCC#1=yes}
36. b4 cxb4 {DCC: raw=+189 dcc=+190 stab=0.60 ADSR=mixed ↓ mom=-6 DCC#1=yes}
37. axb4 {DCC: raw=-189 dcc=-175 stab=0.50 ADSR=sustained → DCC#1=yes} Kc7 {DCC: raw=+189 dcc=+188 stab=0.50 ADSR=mixed ↓ mom=-8 DCC#1=yes}
38. Ne4 {DCC: raw=-189 dcc=-178 stab=0.33 ADSR=sustained → DCC#1=yes} Kb6 {DCC: raw=+189 dcc=+185 stab=0.33 ADSR=mixed ↓ mom=-11 DCC#1=yes}
39. Rf2 d3 {DCC: raw=+207 dcc=+211 stab=0.50 ADSR=unknown → DCC#1=yes}
40. Rb2 Rc8 {DCC: raw=+303 dcc=+317 stab=0.50 ADSR=sustained → DCC#1=yes}
41. Kf2 {DCC: raw=-303 dcc=-289 stab=0.50 ADSR=sustained → DCC#1=yes} Bf8 {DCC: raw=+303 dcc=+308 stab=0.50 ADSR=unknown → DCC#1=yes}
42. Nc5 Rxc5 {DCC: raw=+342 dcc=+358 stab=0.60 ADSR=sustained → DCC#1=yes}
43. bxc5+ {DCC: raw=-342 dcc=-325 stab=0.60 ADSR=sustained → DCC#1=yes} Bxc5+ {DCC: raw=+342 dcc=+358 stab=0.60 ADSR=sustained → DCC#1=yes}
44. Ke1 {DCC: raw=-342 dcc=-326 stab=0.60 ADSR=sustained → DCC#1=yes} Bd4 {DCC: raw=+342 dcc=+358 stab=0.60 ADSR=sustained → DCC#1=yes}
45. Rbb1 {DCC: raw=-342 dcc=-326 stab=0.60 ADSR=sustained → DCC#1=yes} Bc3+ {DCC: raw=+342 dcc=+358 stab=0.60 ADSR=sustained → DCC#1=yes}
46. Kd1 {DCC: raw=-342 dcc=-326 stab=0.60 ADSR=sustained → DCC#1=yes} Ka5 {DCC: raw=+342 dcc=+358 stab=0.60 ADSR=sustained → DCC#1=yes}
47. Ra3 {DCC: raw=-342 dcc=-326 stab=0.60 ADSR=sustained → DCC#1=yes} Bb4 {DCC: raw=+342 dcc=+356 stab=0.50 ADSR=sustained → DCC#1=yes}
48. Ra2 {DCC: raw=-342 dcc=-328 stab=0.50 ADSR=sustained → DCC#1=yes} a3 {DCC: raw=+342 dcc=+353 stab=0.33 ADSR=sustained → DCC#1=yes}
49. Rba1 Ba4+
50. Kc1 {DCC: raw=-543 dcc=-529 stab=0.50 ADSR=sustained → DCC#1=yes} Kb5 {DCC: raw=+543 dcc=+547 stab=0.50 ADSR=unknown → DCC#1=yes}
51. g4 Kc4 {DCC: raw=+640 dcc=+654 stab=0.50 ADSR=sustained → DCC#1=yes}
52. Rf2 {DCC: raw=-640 dcc=-636 stab=0.50 ADSR=unknown → DCC#1=yes} Bb3
53. g5 Kc3 {DCC: raw=+742 dcc=+756 stab=0.50 ADSR=sustained → DCC#1=yes}
54. Rf3 a2 {DCC: raw=+1154 dcc=+1158 stab=0.50 ADSR=unknown → DCC#1=yes}
55. Rxa2 Bxa2 {DCC: raw=+1204 dcc=+1208 stab=0.50 ADSR=unknown → DCC#1=yes}
56. Rg3 Be7
57. Kd1 Bxg5
58. Rh3 Bd5
59. Ke1 {DCC: raw=-29964 dcc=-29960 stab=0.00 ADSR=sustained → DCC#1=yes} Bf4
60. Kf2 Bxe5 {DCC: raw=+29967 dcc=+29971 stab=0.50 ADSR=unknown → DCC#1=yes}
61. Kf1 Kc2 {DCC: raw=+29977 dcc=+29981 stab=0.50 ADSR=unknown → DCC#1=yes}
62. Rxd3 {DCC: raw=-29978 dcc=-29949 stab=0.50 ADSR=unknown → DCC#1=yes} Kxd3 {DCC: raw=+24998 DCC#1=NO}
0-1`;

  const PRESET_PGN_LA5 = `[Event "TCEC Season 27 - Superfinal"]
[Date "2025.01.02"]
[Round "97.1"]
[White "LCZero 0.31 (BT4-it332)"]
[Black "Stockfish dev 2024-12-08"]
[Result "0-1"]
[WhiteElo "3652"]
[BlackElo "3683"]
[ECO "B02"]
[Opening "Alekhine's defence"]
[Variation "Maroczy variation"]
[PlyCount "124"]
[Termination "adjudication"]
[TerminationDetails "SyzygyTB"]
[DCC_Version "0.6.1"]
[DCC_Depth "5"]
[DCC_TopCandidates "3"]
[DCC_WhiteAccuracy "58%"]
[DCC_BlackAccuracy "81%"]

1. e4 {DCC: raw=+1 dcc=+6 stab=0.00 ADSR=sustained → DCC#1=NO} Nf6
2. d3 c5 {DCC: raw=0 dcc=+2 stab=0.00 ADSR=sustained → mom=-2 DCC#1=NO}
3. c4 {DCC: raw=0 DCC#1=NO} Nc6 {DCC: raw=0 dcc=+3 stab=0.00 ADSR=sustained → mom=-1 DCC#1=NO}
4. Nc3 {DCC: raw=0 dcc=+6 stab=0.00 ADSR=sustained → mom=+2 DCC#1=yes} e6 {DCC: raw=0 dcc=+6 stab=0.00 ADSR=sustained → mom=+2 DCC#1=yes}
5. f4 {DCC: raw=-1 dcc=+3 stab=0.00 ADSR=sustained → DCC#1=NO} d5 {DCC: raw=+2 dcc=+6 stab=0.00 ADSR=sustained → DCC#1=yes}
6. e5 {DCC: raw=-2 dcc=+3 stab=0.00 ADSR=sustained → mom=+1 DCC#1=yes} d4 {DCC: raw=+2 dcc=+8 stab=0.00 ADSR=sustained → mom=+1 DCC#1=yes}
7. Ne4 Nxe4 {DCC: raw=+47 dcc=+52 stab=0.00 ADSR=sustained → mom=+1 DCC#1=yes}
8. dxe4 {DCC: raw=-47 dcc=-43 stab=0.00 ADSR=sustained → DCC#1=yes} g5
9. Nf3 g4 {DCC: raw=+91 dcc=+95 stab=0.00 ADSR=sustained → DCC#1=yes}
10. Ng1 {DCC: raw=-88 dcc=-84 stab=0.00 ADSR=sustained → DCC#1=yes} h5 {DCC: raw=+88 dcc=+92 stab=0.00 ADSR=sustained → DCC#1=yes}
11. a3 Bd7 {DCC: raw=+90 dcc=+94 stab=0.00 ADSR=sustained → DCC#1=yes}
12. Bd3 {DCC: raw=-90 dcc=-86 stab=0.00 ADSR=sustained → DCC#1=yes} a5 {DCC: raw=+90 dcc=+95 stab=0.00 ADSR=sustained → DCC#1=yes}
13. Bd2 {DCC: raw=-90 dcc=-83 stab=0.00 ADSR=sustained → mom=+2 DCC#1=yes} a4 {DCC: raw=+90 dcc=+93 stab=0.00 ADSR=sustained → mom=-2 DCC#1=yes}
14. h3 {DCC: raw=-90 dcc=-87 stab=0.00 ADSR=sustained → mom=-2 DCC#1=yes} Qh4+ {DCC: raw=+90 dcc=+95 stab=0.00 ADSR=sustained → DCC#1=yes}
15. Kf1 {DCC: raw=-90 dcc=-85 stab=0.00 ADSR=sustained → DCC#1=yes} Rg8 {DCC: raw=+90 dcc=+95 stab=0.00 ADSR=sustained → DCC#1=yes}
16. Be1 {DCC: raw=-90 dcc=-85 stab=0.00 ADSR=sustained → DCC#1=yes} g3 {DCC: raw=+90 dcc=+95 stab=0.00 ADSR=sustained → DCC#1=yes}
17. Nf3 {DCC: raw=-90 dcc=-85 stab=0.00 ADSR=sustained → DCC#1=yes} Qd8 {DCC: raw=+90 dcc=+95 stab=0.00 ADSR=sustained → DCC#1=yes}
18. h4 {DCC: raw=-90 dcc=-120 stab=0.00 ADSR=collapse ↓ mom=-39 DCC#1=yes} Rg4 {DCC: raw=+90 dcc=+105 stab=0.50 ADSR=sustained → DCC#1=yes}
19. Kg1 Rxf4 {DCC: raw=+111 dcc=+116 stab=0.00 ADSR=sustained → DCC#1=yes}
20. Bxg3 {DCC: raw=-111 dcc=-106 stab=0.00 ADSR=sustained → DCC#1=yes} Rg4 {DCC: raw=+111 dcc=+116 stab=0.00 ADSR=sustained → DCC#1=yes}
21. Rh3 {DCC: raw=-111 dcc=-106 stab=0.00 ADSR=sustained → DCC#1=yes} Qc7 {DCC: raw=+111 dcc=+115 stab=0.00 ADSR=sustained → DCC#1=yes}
22. Nh2 {DCC: raw=-111 dcc=-106 stab=0.00 ADSR=sustained → DCC#1=yes} Rxg3 {DCC: raw=+111 dcc=+125 stab=0.50 ADSR=sustained → DCC#1=yes}
23. Rxg3 {DCC: raw=-111 dcc=-96 stab=0.50 ADSR=sustained → DCC#1=yes} Nxe5 {DCC: raw=+119 dcc=+123 stab=0.00 ADSR=sustained → DCC#1=yes}
24. Qxh5 {DCC: raw=-119 dcc=-115 stab=0.00 ADSR=sustained → DCC#1=yes} O-O-O {DCC: raw=+119 dcc=+123 stab=0.00 ADSR=sustained → DCC#1=yes}
25. Rh3 Ng6 {DCC: raw=+120 dcc=+134 stab=0.50 ADSR=sustained → DCC#1=yes}
26. Qg5 Be7 {DCC: raw=+148 dcc=+152 stab=0.00 ADSR=sustained → DCC#1=yes}
27. Qh6 {DCC: raw=-148 dcc=-144 stab=0.00 ADSR=sustained → DCC#1=yes} Qf4 {DCC: raw=+148 dcc=+152 stab=0.00 ADSR=sustained → DCC#1=yes}
28. Qxf4 {DCC: raw=-148 dcc=-144 stab=0.00 ADSR=sustained → DCC#1=yes} Nxf4 {DCC: raw=+148 dcc=+152 stab=0.00 ADSR=sustained → DCC#1=yes}
29. Rf3 {DCC: raw=-148 dcc=-134 stab=0.50 ADSR=sustained → DCC#1=yes} Nxd3
30. Rxd3 {DCC: raw=-128 dcc=-124 stab=0.00 ADSR=sustained → DCC#1=yes} Bxh4 {DCC: raw=+128 dcc=+142 stab=0.50 ADSR=sustained → DCC#1=yes}
31. Nf3 {DCC: raw=-128 dcc=-114 stab=0.50 ADSR=sustained → DCC#1=yes} Bf6 {DCC: raw=+136 dcc=+140 stab=0.50 ADSR=unknown → DCC#1=yes}
32. e5 Be7 {DCC: raw=+140 dcc=+154 stab=0.50 ADSR=sustained → DCC#1=yes}
33. Nd2 {DCC: raw=-140 dcc=-125 stab=0.50 ADSR=sustained → DCC#1=yes} b5 {DCC: raw=+140 dcc=+144 stab=0.50 ADSR=unknown → DCC#1=yes}
34. cxb5 Bxb5 {DCC: raw=+168 dcc=+182 stab=0.50 ADSR=sustained → DCC#1=yes}
35. Rf3 {DCC: raw=-168 dcc=-154 stab=0.50 ADSR=sustained → DCC#1=yes} Rf8 {DCC: raw=+168 dcc=+172 stab=0.50 ADSR=unknown → DCC#1=yes}
36. b4 cxb4 {DCC: raw=+189 dcc=+193 stab=0.00 ADSR=sustained → DCC#1=yes}
37. axb4 {DCC: raw=-189 dcc=-185 stab=0.00 ADSR=sustained → DCC#1=yes} Kc7 {DCC: raw=+189 dcc=+193 stab=0.00 ADSR=sustained → DCC#1=yes}
38. Ne4 {DCC: raw=-189 dcc=-185 stab=0.00 ADSR=sustained → DCC#1=yes} Kb6 {DCC: raw=+189 dcc=+193 stab=0.00 ADSR=sustained → DCC#1=yes}
39. Rf2 d3 {DCC: raw=+207 dcc=+211 stab=0.50 ADSR=unknown → DCC#1=yes}
40. Rb2 Rc8 {DCC: raw=+303 dcc=+317 stab=0.50 ADSR=sustained → DCC#1=yes}
41. Kf2 {DCC: raw=-303 dcc=-289 stab=0.50 ADSR=sustained → DCC#1=yes} Bf8 {DCC: raw=+303 dcc=+308 stab=0.50 ADSR=unknown → DCC#1=yes}
42. Nc5 Rxc5 {DCC: raw=+342 dcc=+346 stab=0.00 ADSR=sustained → DCC#1=yes}
43. bxc5+ {DCC: raw=-342 dcc=-337 stab=0.00 ADSR=sustained → DCC#1=yes} Bxc5+ {DCC: raw=+342 dcc=+346 stab=0.00 ADSR=sustained → DCC#1=yes}
44. Ke1 {DCC: raw=-342 dcc=-338 stab=0.00 ADSR=sustained → DCC#1=yes} Bd4 {DCC: raw=+342 dcc=+346 stab=0.00 ADSR=sustained → DCC#1=yes}
45. Rbb1 {DCC: raw=-342 dcc=-338 stab=0.00 ADSR=sustained → DCC#1=yes} Bc3+ {DCC: raw=+342 dcc=+346 stab=0.00 ADSR=sustained → DCC#1=yes}
46. Kd1 {DCC: raw=-342 dcc=-338 stab=0.00 ADSR=sustained → DCC#1=yes} Ka5 {DCC: raw=+342 dcc=+346 stab=0.00 ADSR=sustained → DCC#1=yes}
47. Ra3 {DCC: raw=-342 dcc=-338 stab=0.00 ADSR=sustained → DCC#1=yes} Bb4 {DCC: raw=+342 dcc=+346 stab=0.00 ADSR=sustained → DCC#1=yes}
48. Ra2 {DCC: raw=-342 dcc=-338 stab=0.00 ADSR=sustained → DCC#1=yes} a3 {DCC: raw=+342 dcc=+346 stab=0.00 ADSR=sustained → DCC#1=yes}
49. Rba1 Ba4+
50. Kc1 {DCC: raw=-543 dcc=-529 stab=0.50 ADSR=sustained → DCC#1=yes} Kb5 {DCC: raw=+543 dcc=+547 stab=0.50 ADSR=unknown → DCC#1=yes}
51. g4 Kc4 {DCC: raw=+640 dcc=+654 stab=0.50 ADSR=sustained → DCC#1=yes}
52. Rf2 {DCC: raw=-640 dcc=-636 stab=0.50 ADSR=unknown → DCC#1=yes} Bb3
53. g5 Kc3 {DCC: raw=+742 dcc=+756 stab=0.50 ADSR=sustained → DCC#1=yes}
54. Rf3 a2 {DCC: raw=+1154 dcc=+1158 stab=0.50 ADSR=unknown → DCC#1=yes}
55. Rxa2 Bxa2 {DCC: raw=+1204 dcc=+1208 stab=0.50 ADSR=unknown → DCC#1=yes}
56. Rg3 Be7
57. Kd1 Bxg5
58. Rh3 Bd5
59. Ke1 {DCC: raw=-29964 dcc=-29960 stab=0.00 ADSR=sustained → DCC#1=yes} Bf4
60. Kf2 Bxe5 {DCC: raw=+29967 dcc=+29971 stab=0.50 ADSR=unknown → DCC#1=yes}
61. Kf1 Kc2 {DCC: raw=+29977 dcc=+29981 stab=0.50 ADSR=unknown → DCC#1=yes}
62. Rxd3 {DCC: raw=-29978 dcc=-29949 stab=0.50 ADSR=unknown → DCC#1=yes} Kxd3 {DCC: raw=+24998 DCC#1=NO}
0-1`;

  // Sharp tactical sample FEN (Fried Liver / Italian attack — sharp branching & fragile pieces)
  const PRESET_SHARP_FEN = 'r1bqkb1r/ppp2ppp/2n2n2/3pp1N1/2B1P3/8/PPPP1PPP/RNBQK2R w KQkq - 0 5';

  const STRINGS = {
    en: {
      kicker: '8Z · MDL×DCC · CLIENT-SIDE DETERMINISTIC LAB',
      title: 'DCC Move-Survival & Fragility Visualizer',
      subtitle: 'Zero-server SVG analysis of move survival, fragility breakpoints & branching over LCZero–Stockfish or any PGN/FEN.',
      r4Measured: 'MEASURED',
      r4Heuristic: 'EXPERIMENTAL HEURISTIC',
      r4Text: 'PGN {DCC}/[%eval] records, legal branching counts and local Stockfish WASM runs are measured. DCC rank, ADSR waveform, LZ76 complexity and 2-ply fragility are explanatory heuristics — never a claim of playing stronger than Stockfish or LCZero.',
      tabTrajectory: 'Game Trajectory & Regime Breaks',
      tabCandidates: 'Candidate Survival & Branching',
      tabMethod: 'R4 Boundary & Formula',
      presetLabel: 'Dataset / Preset',
      presetLA10Diff: 'LCZero–Stockfish (LA10 + LA5 Diff)',
      presetLA10: 'LCZero–Stockfish (LA10 · Depth 10)',
      presetLA5: 'LCZero–Stockfish (LA5 · Depth 5)',
      presetBefore18: 'Critical FEN: Before 18. h4 Collapse',
      presetSharp: 'Sharp Tactical FEN (Fork / Survival Test)',
      loadBoard: 'Load Board Game / FEN',
      inputSummary: 'Paste custom PGN or FEN (with or without {DCC}/[%eval] tags)',
      inputPlaceholder: 'Paste a full PGN (with optional {DCC:...} or [%eval ...]) or a single FEN string…',
      analyzeInput: 'Analyze PGN / FEN',
      exportJson: 'Export JSON',
      copySummary: 'Copy Summary',
      close: 'Close',
      backToBoard: '← Back to Board',
      themeToggle: 'Theme',
      whiteLabel: 'White',
      blackLabel: 'Black',
      collapseFound: 'Collapse Breakpoint',
      earlyWarnings: 'LA10 Early Warnings',
      peakFragility: 'Peak Fragility',
      branchingAvg: 'Avg Legal Branching',
      evalChartTitle: 'Measured Evaluation & DCC Trajectory (White POV, capped ±8.0)',
      fragChartTitle: 'Fragility Index (0–100) & Legal Branching Timeline',
      breaksHeading: 'Detected Regime Breaks (click to inspect)',
      noBreaks: 'No major regime break crossed the deterministic threshold.',
      inspectorTitle: 'Selected Ply & Position Structure',
      jumpToBoard: 'Sync Move to Main Board',
      inspectCandidatesBtn: 'Inspect Candidate Survival Here →',
      moveLabel: 'Move',
      rawEval: 'Measured Raw',
      dccEval: 'DCC Score',
      stability: 'Stability',
      adsr: 'ADSR / Mom',
      fragility: 'Fragility',
      branching: 'Legal / Forcing',
      hanging: 'Hanging / Overloaded',
      kingExp: 'King Pressure',
      lz76: 'LZ76 Structure',
      candTitle: 'Deterministic 2-Ply Move-Survival & Branching Probe',
      candSub: 'Pure client-side tactical survival check (<15 ms) across sharp opponent replies + optional Stockfish 18 Lite WASM MultiPV depth curve.',
      runSfBtn: 'Verify with Stockfish WASM (d2→d10)',
      stopSfBtn: 'Stop Stockfish',
      sfIdle: 'Optional: click to run local Stockfish 18 Lite WebWorker (non-blocking MultiPV=5) and plot true eval survival across depth.',
      sfRunning: 'Stockfish 18 Lite WASM running in WebWorker…',
      sfDone: 'Stockfish 18 Lite WASM MultiPV depth trace complete (Measured).',
      sfUnavailable: 'Local Stockfish WASM worker unavailable on this page.',
      sfChartTitle: 'Measured Stockfish MultiPV Eval Survival Across Depth (d=2..10)',
      candChartTitle: 'Candidate Survival (%) vs Structural Fragility (0–100)',
      colMove: 'Move',
      colSurvival: 'Survival',
      colFloor: 'Worst Reply',
      colBranch: 'Opp Moves',
      colFrag: 'Fragility',
      colRisk: 'Profile',
      onlyMoveNote: 'Root survival summary',
      laCompareTitle: 'Measured Depth Comparison: LA5 vs LA10 (TCEC S27 Superfinal G97)',
      la5Summary: 'LA5 (Depth 5, Top 3): LCZero 58% vs Stockfish 81% DCC accuracy. Moves 15–17 appear sustained; collapse triggers at 18. h4 (mom=-39, raw=-90 → dcc=-120).',
      la10Summary: 'LA10 (Depth 10, Top 5): LCZero 60% vs Stockfish 81%. Early warning emerges 3 full moves earlier: 15.Kf1 (mixed ↓ mom=-10) → 16.Be1 (-13) → 17.Nf3 (-19) → 18.h4 collapse (-39) while raw stays flat at -90 cp.',
      copiedMsg: 'Summary copied to clipboard.',
      exportedMsg: 'Deterministic JSON report downloaded.',
      loadedBoardMsg: 'Loaded current workspace position/game.',
      invalidInput: 'Could not parse input as valid FEN or PGN.',
      plyPrefix: 'Ply',
      startPos: 'Start position',
      sideToMove: 'Side to move',
      solidCandidates: 'Solid survivors',
      sourceMeasured: 'Measured PGN',
      sourceHeuristic: 'Structural Heuristic (no engine tags)',
      methodIntro: 'Transparent R4 separation between measured signals and deterministic client-side heuristics.',
      methodCols: ['Layer', 'Status', 'Exact Deterministic Definition', 'What It Does NOT Claim'],
      methodRows: [
        ['PGN {DCC} & [%eval]', 'MEASURED', 'Parsed verbatim from PGN comments and headers (e.g. LA5 / LA10 TCEC G97). Scores normalized to White POV for the trajectory chart and mover POV for DCC deltas.', 'One TCEC game (N=1) is a case study, not statistical proof of Elo gain.'],
        ['Stockfish 18 Lite WASM', 'MEASURED', 'Optional non-blocking WebWorker MultiPV=5 search up to depth 10 recording per-depth centipawn curves.', 'Browser lite depth-10 search does not replace server depth-50 ChessDB or full TCEC hardware.'],
        ['ADSR & Regime Breaks', 'HEURISTIC', 'Flags ADSR=collapse, LA10 mixed↓ early warnings (mom <= -8), eval shocks (>= 55 cp) or structural fragility spikes (>= 62, Δ >= 18).', 'Descriptive instability markers; does not prove a move is objectively losing without engine verification.'],
        ['2-Ply Survival & Fragility', 'HEURISTIC', 'Deterministic integer evaluation of legal branching (B), forcing ratio (F), hanging pieces, overloaded defenders, king-ring attacks, LZ76(FEN) and sharpest reply material floor.', 'Fast tactical sanity probe (<15 ms), not a full minimax search engine.']
      ]
    },
    sl: {
      kicker: '8Z · MDL×DCC · ODJEMALSKI DETERMINISTIČNI LAB',
      title: 'DCC Vizualizator preživetja potez in krhkosti',
      subtitle: 'Čisti odjemalski SVG/JS pregled preživetja potez, točk preloma in razvejitve nad partijo LCZero–Stockfish ali poljubnim PGN/FEN.',
      r4Measured: 'IZMERJENO',
      r4Heuristic: 'EKSPERIMENTALNI KAZALNIK',
      r4Text: 'PGN {DCC}/[%eval] zapisi, štetje legalnih potez in opcijski lokalni Stockfish WASM so izmerjeni podatki. DCC rang, ADSR oblike, LZ76 kompleksnost in 2-ply indeks krhkosti so razlagalni kazalniki stabilnosti — NE trdijo močnejšega igranja od Stockfisha ali LCZero.',
      tabTrajectory: 'Trajektorija & Prelomi režima',
      tabCandidates: 'Preživetje kandidatov & Razvejitev',
      tabMethod: 'R4 Razmejitev & Formule',
      presetLabel: 'Nabor / Primer',
      presetLA10Diff: 'LCZero–Stockfish (LA10 + LA5 primerjava)',
      presetLA10: 'LCZero–Stockfish (LA10 · Globina 10)',
      presetLA5: 'LCZero–Stockfish (LA5 · Globina 5)',
      presetBefore18: 'Kritični FEN: pred zlomom 18. h4',
      presetSharp: 'Ostri taktični FEN (test preživetja)',
      loadBoard: 'Naloži trenutno šahovnico',
      inputSummary: 'Prilepi lasten PGN ali FEN (z ali brez {DCC}/[%eval] oznak)',
      inputPlaceholder: 'Prilepi poln PGN (opcijsko z {DCC:...} ali [%eval ...]) ali en FEN zapis…',
      analyzeInput: 'Analiziraj PGN / FEN',
      exportJson: 'Izvozi JSON',
      copySummary: 'Kopiraj povzetek',
      close: 'Zapri',
      backToBoard: '← Nazaj na šahovnico',
      themeToggle: 'Tema',
      whiteLabel: 'Beli',
      blackLabel: 'Črni',
      collapseFound: 'Točka zloma (Collapse)',
      earlyWarnings: 'LA10 zgodnja opozorila',
      peakFragility: 'Najvišja krhkost',
      branchingAvg: 'Povpr. razvejitev (B)',
      evalChartTitle: 'Izmerjena ocena & DCC trajektorija (perspektiva Belega, meja ±8.0)',
      fragChartTitle: 'Indeks krhkosti (0–100) & časovnica legalne razvejitve',
      breaksHeading: 'Zaznane točke preloma režima (klikni za pregled)',
      noBreaks: 'Nobena poteza ni presegla determinističnega praga preloma.',
      inspectorTitle: 'Izbrana polpoteza & struktura pozicije',
      jumpToBoard: 'Sinhroniziraj na glavno šahovnico',
      inspectCandidatesBtn: 'Preveri preživetje kandidatov tukaj →',
      moveLabel: 'Poteza',
      rawEval: 'Izmerjeni Raw',
      dccEval: 'DCC ocena',
      stability: 'Stabilnost',
      adsr: 'ADSR / Mom',
      fragility: 'Krhkost',
      branching: 'Legalne / Prisilne',
      hanging: 'Viseče / Preobremenjene',
      kingExp: 'Pritisk na kralja',
      lz76: 'LZ76 struktura',
      candTitle: 'Deterministični 2-ply pregled preživetja kandidatov in razvejitve',
      candSub: 'Čisti odjemalski taktični preizkus (<15 ms) čez najostrejše odgovore nasprotnika + opcijska živa krivulja Stockfish 18 Lite WASM MultiPV.',
      runSfBtn: 'Preveri s Stockfish WASM (d2→d10)',
      stopSfBtn: 'Ustavi Stockfish',
      sfIdle: 'Opcijsko: klikni za lokalni Stockfish 18 Lite WebWorker (ne blokira UI, MultiPV=5) in izris dejanskega preživetja ocen čez globino.',
      sfRunning: 'Stockfish 18 Lite WASM računa v WebWorkerju…',
      sfDone: 'Stockfish 18 Lite WASM MultiPV sled po globini zaključena (Izmerjeno).',
      sfUnavailable: 'Lokalni Stockfish WASM na tej strani ni na voljo.',
      sfChartTitle: 'Izmerjeno preživetje ocen Stockfish MultiPV čez globino (d=2..10)',
      candChartTitle: 'Preživetje kandidatov (%) proti strukturni krhkosti (0–100)',
      colMove: 'Poteza',
      colSurvival: 'Preživetje',
      colFloor: 'Najostrejši odgovor',
      colBranch: 'Odgovori naspr.',
      colFrag: 'Krhkost',
      colRisk: 'Profil',
      onlyMoveNote: 'Povzetek preživetja v korenu',
      laCompareTitle: 'Izmerjena primerjava globine: LA5 proti LA10 (TCEC S27 Superfinal G97)',
      la5Summary: 'LA5 (Globina 5, Top 3): LCZero 58 % proti Stockfish 81 % DCC točnosti. Poteze 15–17 so videti sustained; zlom se sproži pri 18. h4 (mom=-39, raw=-90 → dcc=-120).',
      la10Summary: 'LA10 (Globina 10, Top 5): LCZero 60 % proti Stockfish 81 %. Zgodnje opozorilo se pojavi 3 polne poteze prej: 15.Kf1 (mixed ↓ mom=-10) → 16.Be1 (-13) → 17.Nf3 (-19) → 18.h4 zlom (-39), čeprav surova ocena stoji na -90 cp.',
      copiedMsg: 'Povzetek kopiran v odložišče.',
      exportedMsg: 'Deterministično JSON poročilo preneseno.',
      loadedBoardMsg: 'Naložena trenutna partija / pozicija s šahovnice.',
      invalidInput: 'Vnosa ni mogoče razčleniti kot veljaven FEN ali PGN.',
      plyPrefix: 'Polpoteza',
      startPos: 'Začetni položaj',
      sideToMove: 'Na potezi',
      solidCandidates: 'Trdni preživeli',
      sourceMeasured: 'Izmerjeni PGN',
      sourceHeuristic: 'Strukturna hevristika (brez ocen motorja)',
      methodIntro: 'Pregledna R4 ločitev med izmerjenimi signali in determinističnimi odjemalskimi hevristikami.',
      methodCols: ['Sloj', 'Status', 'Natančna deterministična definicija', 'Česa NE trdi'],
      methodRows: [
        ['PGN {DCC} & [%eval]', 'IZMERJENO', 'Dobesedno razčlenjeno iz PGN komentarjev in glav (npr. LA5 / LA10 TCEC G97). Ocene normalizirane na perspektivo Belega za graf in poteznika za DCC odmik.', 'Ena TCEC partija (N=1) je močan ilustrativni primer, ne statistični dokaz Elo dobička.'],
        ['Stockfish 18 Lite WASM', 'IZMERJENO', 'Opcijsko ne-blokirajoče WebWorker iskanje MultiPV=5 do globine 10 s sprotnim beleženjem centipionov po globini.', 'Lokalna brskalniška globina 10 ne nadomesti strežniškega ChessDB d50 ali TCEC strojne opreme.'],
        ['ADSR & Prelomi režima', 'HEVRISTIKA', 'Označi ADSR=collapse, zgodnja LA10 opozorila mixed↓ (mom <= -8), ocenitvene šoke (>= 55 cp) ali skoke strukturne krhkosti (>= 62, Δ >= 18).', 'Opisna oznaka nestabilnosti; ne dokazuje objektivno izgubljene poteze brez motorja.'],
        ['2-ply preživetje & krhkost', 'HEVRISTIKA', 'Deterministični celoštevilski izračun razvejitve (B), prisilnega razmerja (F), visečih figur, preobremenjenih branilcev, pritiska na kraljev obroč, LZ76(FEN) in dna po najostrejšem odgovoru.', 'Hitro odjemalsko taktično sito (<15 ms), ne polni minimax šahovski motor.']
      ]
    }
  };

  function getLang() {
    const l = root.ChessLanguage?.getLanguage?.() || document.documentElement.lang || 'en';
    return String(l).toLowerCase().startsWith('sl') ? 'sl' : 'en';
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function lz76Count(str) {
    if (!str) return 0;
    let count = 0, cursor = 0;
    while (cursor < str.length) {
      let length = 1;
      while (cursor + length <= str.length && str.slice(0, cursor).includes(str.slice(cursor, cursor + length))) length++;
      cursor += length;
      count++;
    }
    return count;
  }

  function lz76Milli(fen) {
    const board = String(fen || '').split(' ')[0];
    if (!board) return 0;
    return Math.round((lz76Count(board) * 1000) / board.length);
  }

  // Deterministic geometric attack/defense graph + king-ring exposure + material balance (integer cp)
  function analyzeStructure(Chess, fen) {
    const board = new Chess(fen);
    const pieces = [];
    let materialWhiteCp = 0;
    let whiteKing = null, blackKing = null;
    for (let r = 1; r <= 8; r++) {
      for (let f = 0; f < 8; f++) {
        const sq = 'abcdefgh'[f] + r;
        const p = board.get(sq);
        if (!p) continue;
        const node = { square: sq, type: p.type, color: p.color, file: f, rank: r, attackers: [], defenders: [] };
        pieces.push(node);
        if (p.type === 'k') {
          if (p.color === 'w') whiteKing = node; else blackKing = node;
        } else {
          materialWhiteCp += (p.color === 'w' ? 1 : -1) * (PIECE_CP[p.type] || 0);
        }
      }
    }
    function attacksSquare(a, tf, tr) {
      const dx = tf - a.file, dy = tr - a.rank, ax = Math.abs(dx), ay = Math.abs(dy);
      if (ax === 0 && ay === 0) return false;
      if (a.type === 'p') return ax === 1 && dy === (a.color === 'w' ? 1 : -1);
      if (a.type === 'n') return ax * ay === 2;
      if (a.type === 'k') return Math.max(ax, ay) === 1;
      const diag = ax === ay, straight = dx === 0 || dy === 0;
      if (!(a.type === 'q' && (diag || straight) || a.type === 'b' && diag || a.type === 'r' && straight)) return false;
      const sx = Math.sign(dx), sy = Math.sign(dy);
      for (let x = a.file + sx, y = a.rank + sy; x !== tf || y !== tr; x += sx, y += sy) {
        if (board.get('abcdefgh'[x] + y)) return false;
      }
      return true;
    }
    for (const target of pieces) {
      for (const src of pieces) {
        if (src === target) continue;
        if (attacksSquare(src, target.file, target.rank)) {
          if (src.color === target.color) target.defenders.push(src);
          else target.attackers.push(src);
        }
      }
    }
    const hangingSquares = { w: [], b: [] };
    const overloadedSquares = { w: [], b: [] };
    const duties = { w: new Map(), b: new Map() };

    for (const p of pieces) {
      if (p.type === 'k' || !p.attackers.length) continue;
      const minAttackerVal = Math.min(...p.attackers.map(a => PIECE_CP[a.type] || 900));
      const selfVal = PIECE_CP[p.type] || 100;
      // Undefended attacked piece OR attacked by strictly cheaper piece
      if (p.defenders.length === 0 || (minAttackerVal < selfVal && p.attackers.length >= p.defenders.length)) {
        hangingSquares[p.color].push(p.square);
      }
      if (p.defenders.length === 1) {
        const dSq = p.defenders[0].square;
        const map = duties[p.color];
        map.set(dSq, (map.get(dSq) || 0) + 1);
      }
    }
    for (const side of ['w', 'b']) {
      for (const [sq, count] of duties[side]) {
        if (count >= 2) overloadedSquares[side].push(sq);
      }
    }
    function kingRingPressure(king) {
      if (!king) return 0;
      let pressure = 0;
      for (let df = -1; df <= 1; df++) {
        for (let dr = -1; dr <= 1; dr++) {
          const tf = king.file + df, tr = king.rank + dr;
          if (tf < 0 || tf > 7 || tr < 1 || tr > 8) continue;
          for (const src of pieces) {
            if (src.color === king.color) continue;
            if (attacksSquare(src, tf, tr)) pressure += (df === 0 && dr === 0) ? 2 : 1;
          }
        }
      }
      return pressure;
    }

    const verboseMoves = board.moves({ verbose: true });
    const legalCount = verboseMoves.length;
    let forcingCount = 0;
    for (const m of verboseMoves) {
      if (m.captured || m.promotion || m.san.includes('+') || m.san.includes('#')) forcingCount++;
    }
    const forcingRatioMilli = legalCount > 0 ? Math.round((forcingCount * 1000) / legalCount) : 0;
    const turn = board.turn();
    return {
      turn,
      inCheck: board.in_check(),
      materialWhiteCp,
      legalCount,
      forcingCount,
      forcingRatioMilli,
      lz76Milli: lz76Milli(fen),
      hangingSquares,
      overloadedSquares,
      kingPressure: { w: kingRingPressure(whiteKing), b: kingRingPressure(blackKing) }
    };
  }

  function parseDccComment(comment) {
    if (!comment) return null;
    const out = { evalSource: 'none', rawMoverCp: null, dccMoverCp: null, stabilityMilli: null, adsr: null, momentum: null, dcc1: null };
    if (/DCC:/i.test(comment)) {
      out.evalSource = 'dcc-pgn';
      const rawM = comment.match(/raw=([+-]?\d+)/i);
      const dccM = comment.match(/dcc=([+-]?\d+)/i);
      const stabM = comment.match(/stab=(\d+(?:\.\d+)?)/i);
      const adsrM = comment.match(/ADSR=([a-z]+)/i);
      const momM = comment.match(/mom=([+-]?\d+)/i);
      const d1M = comment.match(/DCC#1=(yes|no)/i);
      if (rawM) out.rawMoverCp = parseInt(rawM[1], 10);
      if (dccM) out.dccMoverCp = parseInt(dccM[1], 10);
      if (stabM) out.stabilityMilli = clamp(Math.round(parseFloat(stabM[1]) * 1000), 0, 1000);
      if (adsrM) out.adsr = adsrM[1].toLowerCase();
      if (momM) out.momentum = parseInt(momM[1], 10);
      if (d1M) out.dcc1 = d1M[1].toLowerCase() === 'yes';
      return out;
    }
    const evM = comment.match(/\[%eval\s+(#?)([+-]?\d+(?:\.\d+)?)\]/i);
    if (evM) {
      out.evalSource = 'pgn-eval';
      if (evM[1] === '#') {
        const mate = parseInt(evM[2], 10);
        out.rawWhiteFromTag = mate >= 0 ? 29900 : -29900;
      } else {
        out.rawWhiteFromTag = Math.round(parseFloat(evM[2]) * 100);
      }
      return out;
    }
    return null;
  }

  function computePlyFragility(measured, struct, movedSide) {
    // Deterministic integer 0..100 fragility index with explicit component breakdown
    let structuralPts = 0;
    const ownHang = struct.hangingSquares[movedSide].length;
    const oppHang = struct.hangingSquares[movedSide === 'w' ? 'b' : 'w'].length;
    const ownOver = struct.overloadedSquares[movedSide].length;
    const ownKingP = struct.kingPressure[movedSide];
    structuralPts += Math.min(26, ownHang * 11 + oppHang * 3);
    structuralPts += Math.min(14, ownOver * 7);
    structuralPts += Math.min(18, ownKingP * 2);
    structuralPts += Math.min(16, Math.round(struct.forcingRatioMilli / 45));
    if (struct.inCheck) structuralPts += 10;
    if (struct.legalCount > 0 && struct.legalCount <= 6) structuralPts += 12;
    structuralPts += Math.max(0, Math.round((struct.lz76Milli - 520) / 16));
    structuralPts = clamp(structuralPts, 0, 100);

    if (!measured || measured.evalSource !== 'dcc-pgn') {
      return { total: structuralPts, structuralPts, dccPts: 0, mode: 'structural' };
    }
    let dccPts = 0;
    if (measured.adsr === 'collapse') dccPts += 48;
    else if (measured.adsr === 'spike' || measured.adsr === 'volatile') dccPts += 28;
    else if (measured.adsr === 'mixed') dccPts += 18;
    else if (measured.adsr === 'unknown') dccPts += 8;
    if (measured.momentum != null && measured.momentum < 0) {
      dccPts += Math.min(34, Math.abs(measured.momentum));
    }
    if (measured.stabilityMilli != null) {
      dccPts += Math.round(((1000 - measured.stabilityMilli) * 14) / 1000);
    }
    if (measured.rawMoverCp != null && measured.dccMoverCp != null) {
      const drop = measured.rawMoverCp - measured.dccMoverCp;
      if (drop > 0) dccPts += Math.min(24, Math.round(drop * 0.7));
    }
    dccPts = clamp(dccPts, 0, 100);
    // Blend 65% measured DCC dynamics + 35% structural board tension
    const total = clamp(Math.round((dccPts * 65 + structuralPts * 35) / 100), 0, 100);
    return { total, structuralPts, dccPts, mode: 'dcc+structural' };
  }

  function parsePgnGame(pgnText, Chess) {
    const headers = {};
    const text = String(pgnText || '').trim();
    if (!text) return null;
    const headerRegex = /^\s*\[([A-Za-z0-9_]+)\s+"([^"]*)"\]\s*$/gm;
    let m;
    while ((m = headerRegex.exec(text)) !== null) {
      headers[m[1]] = m[2];
    }
    // Strip headers
    let body = text.replace(/^\s*\[[^\]]*\]\s*$/gm, ' ');
    // Strip nested RAV variations (...) iteratively so mainline stays clean
    let prevBody = '';
    while (body !== prevBody) {
      prevBody = body;
      body = body.replace(/\([^()]*\)/g, ' ');
    }
    // Tokenize mainline SAN moves and comments { ... }
    const tokens = [];
    const tokRe = /\{([^}]*)\}|([^\s{}]+)/g;
    while ((m = tokRe.exec(body)) !== null) {
      if (m[1] !== undefined) tokens.push({ type: 'comment', value: m[1].trim() });
      else tokens.push({ type: 'word', value: m[2] });
    }

    const startFen = headers.FEN && headers.SetUp === '1' ? headers.FEN : undefined;
    const board = startFen ? new Chess(startFen) : new Chess();
    if (startFen && board.fen().split(' ')[0] !== startFen.split(' ')[0]) return null;

    const plies = [];
    const startStruct = analyzeStructure(Chess, board.fen());
    plies.push({
      ply: 0,
      moveNumber: 0,
      side: null,
      san: null,
      uci: null,
      fenBefore: board.fen(),
      fenAfter: board.fen(),
      measured: null,
      rawWhiteCp: 0,
      dccWhiteCp: 0,
      struct: startStruct,
      fragility: computePlyFragility(null, startStruct, board.turn()),
      comment: ''
    });

    let plyIdx = 0;
    for (const tok of tokens) {
      if (tok.type === 'comment') {
        if (plies.length > 1) {
          const last = plies[plies.length - 1];
          last.comment = last.comment ? (last.comment + ' ' + tok.value) : tok.value;
          const parsed = parseDccComment(last.comment);
          if (parsed) {
            last.measured = parsed;
            const sign = last.side === 'w' ? 1 : -1;
            if (parsed.rawMoverCp != null) last.rawWhiteCp = sign * parsed.rawMoverCp;
            else if (parsed.rawWhiteFromTag != null) last.rawWhiteCp = parsed.rawWhiteFromTag;
            if (parsed.dccMoverCp != null) last.dccWhiteCp = sign * parsed.dccMoverCp;
            last.fragility = computePlyFragility(parsed, last.struct, last.side);
          }
        }
        continue;
      }
      const w = tok.value;
      if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(w)) break;
      if (/^\d+\.+$/.test(w) || /^\$\d+$/.test(w)) continue;
      const cleanSan = w.replace(/^\d+\.+/, '').replace(/[!?]+$/, '');
      if (!cleanSan) continue;
      const fenBefore = board.fen();
      const side = board.turn();
      const moved = board.move(cleanSan, { sloppy: true });
      if (!moved) continue;
      plyIdx++;
      const fenAfter = board.fen();
      const struct = analyzeStructure(Chess, fenAfter);
      const plyObj = {
        ply: plyIdx,
        moveNumber: Math.ceil(plyIdx / 2),
        side,
        san: moved.san,
        uci: moved.from + moved.to + (moved.promotion || ''),
        from: moved.from,
        to: moved.to,
        fenBefore,
        fenAfter,
        measured: null,
        rawWhiteCp: null,
        dccWhiteCp: null,
        struct,
        fragility: computePlyFragility(null, struct, side),
        comment: ''
      };
      plies.push(plyObj);
    }

    if (plies.length <= 1) return null;

    // Detect deterministic regime breaks
    const regimeBreaks = [];
    let lastKnownRaw = null;
    for (let i = 1; i < plies.length; i++) {
      const p = plies[i];
      const prev = plies[i - 1];
      const meas = p.measured;
      const label = `${p.moveNumber}${p.side === 'w' ? '.' : '...'} ${p.san}`;
      if (meas && meas.adsr === 'collapse') {
        regimeBreaks.push({
          ply: p.ply, kind: 'COLLAPSE', severity: 3, label,
          detail: `ADSR=collapse · mom=${meas.momentum ?? '—'} · raw=${meas.rawMoverCp ?? '—'} → dcc=${meas.dccMoverCp ?? '—'}`
        });
      } else if (meas && meas.adsr === 'mixed' && meas.momentum != null && meas.momentum <= -8) {
        regimeBreaks.push({
          ply: p.ply, kind: 'EARLY_WARNING', severity: 2, label,
          detail: `ADSR=mixed ↓ · mom=${meas.momentum} · stab=${meas.stabilityMilli != null ? (meas.stabilityMilli / 1000).toFixed(2) : '—'}`
        });
      } else if (p.rawWhiteCp != null && lastKnownRaw != null && Math.abs(p.rawWhiteCp) < 10000 && Math.abs(lastKnownRaw) < 10000) {
        const swing = Math.abs(p.rawWhiteCp - lastKnownRaw);
        if (swing >= 55) {
          regimeBreaks.push({
            ply: p.ply, kind: 'EVAL_SHOCK', severity: 2, label,
            detail: `Δeval=${swing} cp (${formatCpWhite(lastKnownRaw)} → ${formatCpWhite(p.rawWhiteCp)})`
          });
        }
      } else if (!meas && p.fragility.total >= 62 && (p.fragility.total - prev.fragility.total) >= 16) {
        regimeBreaks.push({
          ply: p.ply, kind: 'STRUCTURAL_SPIKE', severity: 1, label,
          detail: `Structural fragility ${prev.fragility.total} → ${p.fragility.total} (B=${p.struct.legalCount})`
        });
      }
      if (p.rawWhiteCp != null) lastKnownRaw = p.rawWhiteCp;
    }

    // Aggregate measured & structural statistics per side
    const stats = { w: { count: 0, dcc1Yes: 0, dcc1Total: 0, stabSum: 0, stabN: 0, collapse: 0, mixedDown: 0, fragSum: 0, branchSum: 0 },
                    b: { count: 0, dcc1Yes: 0, dcc1Total: 0, stabSum: 0, stabN: 0, collapse: 0, mixedDown: 0, fragSum: 0, branchSum: 0 } };
    let peakFrag = plies[0];
    let hasMeasured = false;
    for (let i = 1; i < plies.length; i++) {
      const p = plies[i];
      const s = stats[p.side];
      s.count++;
      s.fragSum += p.fragility.total;
      s.branchSum += p.struct.legalCount;
      if (p.fragility.total > peakFrag.fragility.total) peakFrag = p;
      if (p.measured) {
        hasMeasured = true;
        if (p.measured.dcc1 !== null) { s.dcc1Total++; if (p.measured.dcc1) s.dcc1Yes++; }
        if (p.measured.stabilityMilli !== null) { s.stabSum += p.measured.stabilityMilli; s.stabN++; }
        if (p.measured.adsr === 'collapse') s.collapse++;
        if (p.measured.adsr === 'mixed' && (p.measured.momentum || 0) <= -8) s.mixedDown++;
      }
    }

    return { headers, plies, regimeBreaks, stats, peakFrag, hasMeasured };
  }

  function formatCpWhite(cp) {
    if (cp == null || !Number.isFinite(cp)) return '—';
    if (Math.abs(cp) >= 20000) return cp > 0 ? '+TB/M' : '-TB/M';
    const sign = cp > 0 ? '+' : '';
    return sign + (cp / 100).toFixed(2);
  }

  function formatCpRaw(cp) {
    if (cp == null || !Number.isFinite(cp)) return '—';
    if (Math.abs(cp) >= 20000) return (cp > 0 ? '+' : '') + cp + ' (TB)';
    return (cp > 0 ? '+' : '') + cp + ' cp';
  }

  // Deterministic 2-ply client-side Candidate Move-Survival & Branching Probe (<15 ms)
  function analyzeFenCandidates(fen, Chess, opts = {}) {
    const board = new Chess();
    if (!board.load(fen)) return null;
    const rootSide = board.turn();
    const rootSign = rootSide === 'w' ? 1 : -1;
    const rootStruct = analyzeStructure(Chess, fen);
    const rootMat = rootStruct.materialWhiteCp * rootSign;
    const legal = board.moves({ verbose: true });
    const maxCandidates = opts.maxCandidates || 12;

    // Score legal moves deterministically to pick top pool if branching > maxCandidates
    const preScored = legal.map(m => {
      let prio = 0;
      if (m.san.includes('#')) prio += 10000;
      if (m.captured) prio += (PIECE_CP[m.captured] || 100) * 4 - (PIECE_CP[m.piece] || 100);
      if (m.promotion) prio += 800;
      if (m.san.includes('+')) prio += 250;
      if ('de'.includes(m.to[0]) && '45'.includes(m.to[1])) prio += 45;
      if (m.flags && (m.flags.includes('k') || m.flags.includes('q'))) prio += 60;
      return { m, prio };
    }).sort((a, b) => b.prio - a.prio || a.m.san.localeCompare(b.m.san));

    const pool = preScored.slice(0, legal.length <= 14 ? legal.length : maxCandidates).map(x => x.m);
    if (opts.includeUci) {
      const want = legal.find(m => (m.from + m.to + (m.promotion || '')) === opts.includeUci);
      if (want && !pool.some(m => m.from === want.from && m.to === want.to && m.promotion === want.promotion)) {
        pool.push(want);
      }
    }
    const candidates = [];

    for (const mv of pool) {
      const b1 = new Chess(fen);
      b1.move(mv);
      const uci = mv.from + mv.to + (mv.promotion || '');
      const fenAfter = b1.fen();

      if (b1.in_checkmate()) {
        candidates.push({
          san: mv.san, uci, from: mv.from, to: mv.to, fenAfter,
          survivalPct: 100, floorDeltaCp: 20000, worstReplySan: '—', worstReplyUci: null,
          oppBranching: 0, oppForcing: 0, fragility: 0, lz76Milli: lz76Milli(fenAfter),
          hangingOwn: 0, overloadedOwn: 0, kingPressureOwn: 0, riskTag: 'MATE', testedReplies: 0
        });
        continue;
      }

      const afterStruct = analyzeStructure(Chess, fenAfter);
      const replies = b1.moves({ verbose: true });
      const oppBranching = replies.length;
      const sharpReplies = replies.map(r => {
        let s = 0;
        if (r.san.includes('#')) s += 50000;
        if (r.captured) s += (PIECE_CP[r.captured] || 100) * 5 - (PIECE_CP[r.piece] || 100);
        if (r.promotion) s += 900;
        if (r.san.includes('+')) s += 300;
        if (afterStruct.hangingSquares[rootSide].includes(r.to)) s += 350;
        return { r, s };
      }).sort((a, b) => b.s - a.s || a.r.san.localeCompare(b.r.san));

      const tested = sharpReplies.slice(0, Math.min(6, sharpReplies.length));
      let survived = 0;
      let worstFloor = 999999;
      let worstReplySan = tested[0]?.r.san || '—';
      let worstReplyUci = tested[0] ? (tested[0].r.from + tested[0].r.to) : null;

      for (const item of tested) {
        const b2 = new Chess(fenAfter);
        b2.move(item.r);
        let netDelta;
        if (b2.in_checkmate()) {
          netDelta = -20000;
        } else {
          // 1-ply recapture check on destination square or highest capture back
          const b2Mat = quickMaterialWhite(b2) * rootSign;
          const recaps = b2.moves({ verbose: true }).filter(x => x.captured);
          let bestRecapGain = 0;
          for (const rc of recaps) {
            const gain = (PIECE_CP[rc.captured] || 0);
            if (rc.to === item.r.to && gain > bestRecapGain) bestRecapGain = gain;
            else if (gain > bestRecapGain) bestRecapGain = Math.round(gain * 0.75);
          }
          // Penalize if our piece still hangs without capture
          netDelta = (b2Mat + Math.min(bestRecapGain, PIECE_CP[item.r.piece] || 900)) - rootMat;
        }
        if (netDelta < worstFloor) {
          worstFloor = netDelta;
          worstReplySan = item.r.san;
          worstReplyUci = item.r.from + item.r.to + (item.r.promotion || '');
        }
        if (netDelta > -150) survived++;
      }

      if (tested.length === 0) { worstFloor = 0; survived = 1; }
      const survivalPct = tested.length ? Math.round((survived * 100) / tested.length) : 100;
      const hangingOwn = afterStruct.hangingSquares[rootSide].length;
      const overloadedOwn = afterStruct.overloadedSquares[rootSide].length;
      const kingPressureOwn = afterStruct.kingPressure[rootSide];

      let fragility = 0;
      fragility += Math.round(((100 - survivalPct) * 45) / 100);
      fragility += Math.min(24, hangingOwn * 10);
      fragility += Math.min(12, overloadedOwn * 6);
      fragility += Math.min(14, kingPressureOwn * 2);
      fragility += Math.min(10, Math.round(afterStruct.forcingRatioMilli / 80));
      if (worstFloor <= -250) fragility += 15;
      fragility = clamp(fragility, 0, 100);

      let riskTag = 'SOLID';
      if (worstFloor <= -300 || survivalPct < 55) riskTag = 'BLUNDER-RISK';
      else if (fragility >= 52 || survivalPct < 78) riskTag = 'FRAGILE';
      else if (afterStruct.forcingCount >= 5 || fragility >= 32) riskTag = 'SHARP';

      candidates.push({
        san: mv.san, uci, from: mv.from, to: mv.to, fenAfter,
        isPlayed: !!opts.includeUci && uci === opts.includeUci,
        survivalPct, floorDeltaCp: worstFloor, worstReplySan, worstReplyUci,
        oppBranching, oppForcing: afterStruct.forcingCount,
        fragility, lz76Milli: afterStruct.lz76Milli,
        hangingOwn, overloadedOwn, kingPressureOwn, riskTag,
        testedReplies: tested.length
      });
    }

    candidates.sort((a, b) =>
      b.survivalPct - a.survivalPct ||
      b.floorDeltaCp - a.floorDeltaCp ||
      a.fragility - b.fragility ||
      a.uci.localeCompare(b.uci)
    );

    const solidCount = candidates.filter(c => c.riskTag === 'SOLID' || c.riskTag === 'MATE').length;
    return {
      fen,
      sideToMove: rootSide,
      totalLegal: legal.length,
      inspectedCount: candidates.length,
      solidCount,
      rootStruct,
      candidates
    };
  }

  function quickMaterialWhite(chessInst) {
    const b = chessInst.board();
    let sum = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = b[r][c];
        if (sq && sq.type !== 'k') sum += (sq.color === 'w' ? 1 : -1) * (PIECE_CP[sq.type] || 0);
      }
    }
    return sum;
  }

  // Pure SVG Mini Chessboard with candidate/played arrow, threat arrow & hanging-piece rings
  function renderMiniBoardSvg(Chess, fen, opts = {}) {
    const b = new Chess();
    if (!b.load(fen)) return '';
    const grid = b.board();
    const size = 320, sq = 40;
    const files = 'abcdefgh';
    const sqCenter = name => {
      const f = files.indexOf(name[0]);
      const r = 8 - parseInt(name[1], 10);
      return [f * sq + sq / 2, r * sq + sq / 2];
    };
    const parts = [
      `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Chess board position for ${escHtml(fen)}">`,
      `<defs>
        <marker id="dccvArrowMove" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="#14b8a6"/>
        </marker>
        <marker id="dccvArrowThreat" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="#ef4444"/>
        </marker>
      </defs>`
    ];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const light = (r + c) % 2 === 0;
        const fill = light ? '#e8e7d2' : '#6c8d74';
        const sqName = files[c] + (8 - r);
        const hi = sqName === opts.from || sqName === opts.to;
        parts.push(`<rect x="${c * sq}" y="${r * sq}" width="${sq}" height="${sq}" fill="${fill}"/>`);
        if (hi) parts.push(`<rect x="${c * sq}" y="${r * sq}" width="${sq}" height="${sq}" fill="rgba(20,184,166,0.34)"/>`);
        if (opts.hanging && opts.hanging.includes(sqName)) {
          parts.push(`<circle cx="${c * sq + 20}" cy="${r * sq + 20}" r="17" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-dasharray="4 2"/>`);
        }
        if (c === 0) parts.push(`<text x="2" y="${r * sq + 10}" font-size="9" font-weight="700" fill="${light ? '#4d6655' : '#f4f1dc'}">${8 - r}</text>`);
        if (r === 7) parts.push(`<text x="${c * sq + 31}" y="${size - 3}" font-size="9" font-weight="700" fill="${light ? '#4d6655' : '#f4f1dc'}">${files[c]}</text>`);
        const piece = grid[r][c];
        if (piece) {
          const key = piece.color + piece.type.toUpperCase();
          const glyph = PIECE_GLYPH[key] || '';
          const txtFill = piece.color === 'w' ? '#ffffff' : '#111614';
          const stroke = piece.color === 'w' ? '#14221c' : '#f3f7f4';
          parts.push(`<text x="${c * sq + 20}" y="${r * sq + 29}" text-anchor="middle" font-size="28" fill="${txtFill}" stroke="${stroke}" stroke-width="0.9" paint-order="stroke">${glyph}</text>`);
        }
      }
    }
    if (opts.from && opts.to && opts.from !== opts.to) {
      const [x1, y1] = sqCenter(opts.from), [x2, y2] = sqCenter(opts.to);
      parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#14b8a6" stroke-width="4.5" stroke-linecap="round" stroke-opacity="0.88" marker-end="url(#dccvArrowMove)"/>`);
    }
    if (opts.threatFrom && opts.threatTo && opts.threatFrom !== opts.threatTo) {
      const [x1, y1] = sqCenter(opts.threatFrom), [x2, y2] = sqCenter(opts.threatTo);
      parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ef4444" stroke-width="3.2" stroke-dasharray="5 3" stroke-linecap="round" stroke-opacity="0.9" marker-end="url(#dccvArrowThreat)"/>`);
    }
    parts.push('</svg>');
    return parts.join('');
  }

  // SVG 1: Trajectory & Regime-Break Chart
  function renderTrajectorySvg(gameData, selectedPly, overlayData) {
    const W = 840, H = 250, padL = 48, padR = 16, padT = 18, padB = 28;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const plies = gameData.plies;
    const maxPly = Math.max(1, plies.length - 1);
    const xOf = ply => padL + (ply / maxPly) * plotW;
    const CAP = 800;
    const yOfCp = cp => {
      const clamped = clamp(cp, -CAP, CAP);
      return padT + ((CAP - clamped) / (2 * CAP)) * plotH;
    };

    const parts = [
      `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evaluation and DCC trajectory chart across ${maxPly} plies" data-dccv-chart="trajectory">`
    ];
    // Grid lines
    for (const cp of [800, 400, 200, 0, -200, -400, -800]) {
      const y = yOfCp(cp);
      const isZero = cp === 0;
      parts.push(`<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="${isZero ? 'var(--dccv-muted)' : 'var(--dccv-grid)'}" stroke-width="${isZero ? 1.4 : 1}" ${isZero ? 'stroke-dasharray="4 3"' : ''}/>`);
      parts.push(`<text x="${padL - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--dccv-muted)">${cp === 0 ? '0.0' : (cp > 0 ? '+' : '') + (cp / 100).toFixed(0)}</text>`);
    }
    // Move number ticks
    const step = maxPly > 80 ? 20 : maxPly > 40 ? 10 : 4;
    for (let ply = 0; ply <= maxPly; ply += step) {
      const x = xOf(ply);
      parts.push(`<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${H - padB}" stroke="var(--dccv-grid)" stroke-width="1"/>`);
      parts.push(`<text x="${x.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="var(--dccv-muted)">${ply === 0 ? '0' : Math.ceil(ply / 2)}</text>`);
    }

    // Regime break bands
    for (const br of gameData.regimeBreaks) {
      const x = xOf(br.ply);
      const col = br.kind === 'COLLAPSE' ? 'var(--dccv-danger)' : br.kind === 'EARLY_WARNING' ? 'var(--dccv-warn)' : 'var(--dccv-purple)';
      parts.push(`<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${H - padB}" stroke="${col}" stroke-width="${br.kind === 'COLLAPSE' ? 2.4 : 1.4}" stroke-dasharray="${br.kind === 'COLLAPSE' ? '' : '3 3'}" opacity="0.85"/>`);
      if (br.kind === 'COLLAPSE') {
        parts.push(`<text x="${Math.min(W - 85, x + 5).toFixed(1)}" y="${padT + 13}" font-size="10.5" font-weight="700" fill="var(--dccv-danger)">▼ ${escHtml(br.label)}</text>`);
      }
    }

    function buildPath(arr, getter) {
      let d = '', open = false;
      for (const p of arr) {
        const val = getter(p);
        if (val == null || !Number.isFinite(val)) { open = false; continue; }
        const cmd = open ? 'L' : 'M';
        d += `${cmd}${xOf(p.ply).toFixed(1)},${yOfCp(val).toFixed(1)} `;
        open = true;
      }
      return d.trim();
    }

    const rawPath = buildPath(plies, p => p.rawWhiteCp);
    const dccPath = buildPath(plies, p => p.dccWhiteCp);
    const matPath = buildPath(plies, p => p.struct.materialWhiteCp);

    // Always draw faint material balance if no measured scores exist
    if (!gameData.hasMeasured && matPath) {
      parts.push(`<path d="${matPath}" fill="none" stroke="var(--dccv-info)" stroke-width="2.2"/>`);
    }
    if (overlayData) {
      const ovPath = buildPath(overlayData.plies, p => p.dccWhiteCp);
      if (ovPath) parts.push(`<path d="${ovPath}" fill="none" stroke="var(--dccv-warn)" stroke-width="1.8" stroke-dasharray="5 3" opacity="0.85"/>`);
    }
    if (rawPath) parts.push(`<path d="${rawPath}" fill="none" stroke="var(--dccv-info)" stroke-width="2" opacity="0.85"/>`);
    if (dccPath) parts.push(`<path d="${dccPath}" fill="none" stroke="var(--dccv-accent)" stroke-width="2.6"/>`);

    // Highlight break points
    for (const br of gameData.regimeBreaks) {
      const p = plies[br.ply];
      const yVal = p?.dccWhiteCp ?? p?.rawWhiteCp ?? p?.struct.materialWhiteCp ?? 0;
      const col = br.kind === 'COLLAPSE' ? 'var(--dccv-danger)' : br.kind === 'EARLY_WARNING' ? 'var(--dccv-warn)' : 'var(--dccv-purple)';
      parts.push(`<circle cx="${xOf(br.ply).toFixed(1)}" cy="${yOfCp(yVal).toFixed(1)}" r="${br.kind === 'COLLAPSE' ? 5.5 : 4}" fill="${col}" stroke="var(--dccv-bg)" stroke-width="1.5"/>`);
    }

    // Selected ply cursor
    const sel = plies[clamp(selectedPly, 0, maxPly)];
    const selX = xOf(sel.ply);
    const selVal = sel.dccWhiteCp ?? sel.rawWhiteCp ?? sel.struct.materialWhiteCp ?? 0;
    parts.push(`<line x1="${selX.toFixed(1)}" y1="${padT}" x2="${selX.toFixed(1)}" y2="${H - padB}" stroke="var(--dccv-text)" stroke-width="1.4" opacity="0.7"/>`);
    parts.push(`<circle cx="${selX.toFixed(1)}" cy="${yOfCp(selVal).toFixed(1)}" r="5" fill="var(--dccv-accent)" stroke="var(--dccv-text)" stroke-width="1.8"/>`);

    // Transparent clickable hit-overlay
    parts.push(`<rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="transparent" style="cursor:pointer" data-hit-max="${maxPly}" data-hit-padl="${padL}" data-hit-plotw="${plotW}"/>`);
    parts.push('</svg>');
    return parts.join('');
  }

  // SVG 2: Fragility & Branching Timeline
  function renderFragilityStripSvg(gameData, selectedPly) {
    const W = 840, H = 128, padL = 48, padR = 16, padT = 14, padB = 24;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const plies = gameData.plies;
    const maxPly = Math.max(1, plies.length - 1);
    const xOf = ply => padL + (ply / maxPly) * plotW;
    const barW = Math.max(2, Math.min(12, plotW / (maxPly + 2)));
    const maxB = Math.max(30, ...plies.map(p => p.struct.legalCount));

    const parts = [
      `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Fragility index and legal branching chart across ${maxPly} plies" data-dccv-chart="fragility">`
    ];
    for (const v of [100, 50, 0]) {
      const y = padT + ((100 - v) / 100) * plotH;
      parts.push(`<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--dccv-grid)" stroke-width="1"/>`);
      parts.push(`<text x="${padL - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--dccv-muted)">${v}</text>`);
    }
    for (let i = 1; i < plies.length; i++) {
      const p = plies[i];
      const f = p.fragility.total;
      const h = (f / 100) * plotH;
      const x = xOf(p.ply) - barW / 2;
      const y = padT + plotH - h;
      let fill = 'var(--dccv-accent)';
      if (p.measured?.adsr === 'collapse' || f >= 68) fill = 'var(--dccv-danger)';
      else if (p.measured?.adsr === 'mixed' && (p.measured.momentum || 0) <= -8 || f >= 46) fill = 'var(--dccv-warn)';
      parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="1" fill="${fill}" opacity="${i === selectedPly ? 1 : 0.72}"/>`);
    }
    // Branching line
    let bPath = '';
    for (let i = 1; i < plies.length; i++) {
      const p = plies[i];
      const x = xOf(p.ply);
      const y = padT + plotH - (p.struct.legalCount / maxB) * plotH;
      bPath += `${i === 1 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)} `;
    }
    if (bPath) parts.push(`<path d="${bPath.trim()}" fill="none" stroke="var(--dccv-purple)" stroke-width="1.8" opacity="0.9"/>`);
    const selX = xOf(clamp(selectedPly, 0, maxPly));
    parts.push(`<line x1="${selX.toFixed(1)}" y1="${padT}" x2="${selX.toFixed(1)}" y2="${H - padB}" stroke="var(--dccv-text)" stroke-width="1.4" opacity="0.8"/>`);
    parts.push(`<rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="transparent" style="cursor:pointer" data-hit-max="${maxPly}" data-hit-padl="${padL}" data-hit-plotw="${plotW}"/>`);
    parts.push('</svg>');
    return parts.join('');
  }

  // SVG 3: Candidate Survival vs Fragility Horizontal Bar Chart
  function renderCandidateChartSvg(candData, selectedUci) {
    const list = candData.candidates.slice(0, 10);
    const W = 840, rowH = 26, padL = 78, padR = 96, padT = 22, padB = 14;
    const H = padT + Math.max(1, list.length) * rowH + padB;
    const barMax = (W - padL - padR) / 2 - 18;
    const midX = padL + barMax + 18;
    const parts = [
      `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Candidate move survival and fragility bars">`
    ];
    parts.push(`<text x="${padL + barMax / 2}" y="14" text-anchor="middle" font-size="11" font-weight="700" fill="var(--dccv-ok)">Survival % (0–100)</text>`);
    parts.push(`<text x="${midX + 14 + barMax / 2}" y="14" text-anchor="middle" font-size="11" font-weight="700" fill="var(--dccv-warn)">Fragility (0–100)</text>`);
    list.forEach((c, idx) => {
      const y = padT + idx * rowH;
      const isSel = c.uci === selectedUci;
      if (isSel) parts.push(`<rect x="2" y="${y}" width="${W - 4}" height="${rowH - 2}" rx="4" fill="rgba(94,234,212,0.12)"/>`);
      parts.push(`<text x="${padL - 8}" y="${y + 17}" text-anchor="end" font-size="12" font-weight="700" fill="var(--dccv-text)">${escHtml(c.san)}</text>`);
      const sw = (c.survivalPct / 100) * barMax;
      const sCol = c.survivalPct >= 80 ? 'var(--dccv-ok)' : c.survivalPct >= 55 ? 'var(--dccv-warn)' : 'var(--dccv-danger)';
      parts.push(`<rect x="${padL}" y="${y + 5}" width="${barMax}" height="14" rx="3" fill="var(--dccv-grid)"/>`);
      parts.push(`<rect x="${padL}" y="${y + 5}" width="${sw.toFixed(1)}" height="14" rx="3" fill="${sCol}"/>`);
      parts.push(`<text x="${(padL + Math.min(barMax - 28, sw + 4)).toFixed(1)}" y="${y + 16}" font-size="10.5" font-weight="700" fill="var(--dccv-text)">${c.survivalPct}%</text>`);

      const fx = midX + 14;
      const fw = (c.fragility / 100) * barMax;
      const fCol = c.fragility >= 60 ? 'var(--dccv-danger)' : c.fragility >= 35 ? 'var(--dccv-warn)' : 'var(--dccv-accent)';
      parts.push(`<rect x="${fx}" y="${y + 5}" width="${barMax}" height="14" rx="3" fill="var(--dccv-grid)"/>`);
      parts.push(`<rect x="${fx}" y="${y + 5}" width="${fw.toFixed(1)}" height="14" rx="3" fill="${fCol}"/>`);
      parts.push(`<text x="${(fx + barMax + 8).toFixed(1)}" y="${y + 16}" font-size="10.5" font-weight="700" fill="var(--dccv-muted)">${c.fragility} · B=${c.oppBranching}</text>`);
      parts.push(`<rect x="0" y="${y}" width="${W}" height="${rowH}" fill="transparent" style="cursor:pointer" data-cand-uci="${escHtml(c.uci)}"/>`);
    });
    parts.push('</svg>');
    return parts.join('');
  }

  // SVG 4: Stockfish MultiPV Depth-Survival Chart
  function renderSfDepthSvg(depthHistory, fen, Chess) {
    const W = 840, H = 220, padL = 52, padR = 110, padT = 18, padB = 28;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const moves = [...depthHistory.keys()].slice(0, 5);
    const depths = [];
    for (const map of depthHistory.values()) for (const d of map.keys()) depths.push(d);
    const minD = depths.length ? Math.min(...depths) : 1;
    const maxD = Math.max(minD + 1, depths.length ? Math.max(...depths) : 10);
    const allScores = [];
    for (const map of depthHistory.values()) for (const v of map.values()) allScores.push(clamp(v, -600, 600));
    const lo = allScores.length ? Math.floor((Math.min(...allScores) - 40) / 50) * 50 : -200;
    const hi = allScores.length ? Math.ceil((Math.max(...allScores) + 40) / 50) * 50 : 200;
    const span = Math.max(100, hi - lo);
    const xOf = d => padL + ((d - minD) / (maxD - minD)) * plotW;
    const yOf = cp => padT + ((hi - clamp(cp, lo, hi)) / span) * plotH;

    const uciToSanLocal = uci => {
      try {
        const b = new Chess(fen);
        const mv = b.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
        return mv ? mv.san : uci;
      } catch (_) { return uci; }
    };

    const parts = [`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Stockfish MultiPV evaluation survival across search depth">`];
    for (let i = 0; i <= 4; i++) {
      const val = lo + (span * i) / 4;
      const y = yOf(val);
      parts.push(`<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--dccv-grid)" stroke-width="1"/>`);
      parts.push(`<text x="${padL - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--dccv-muted)">${(val / 100).toFixed(1)}</text>`);
    }
    for (let d = minD; d <= maxD; d++) {
      const x = xOf(d);
      parts.push(`<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${H - padB}" stroke="var(--dccv-grid)" stroke-width="1"/>`);
      parts.push(`<text x="${x.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="var(--dccv-muted)">d${d}</text>`);
    }
    moves.forEach((uci, idx) => {
      const col = DEPTH_PALETTE[idx % DEPTH_PALETTE.length];
      const pts = [...depthHistory.get(uci).entries()].sort((a, b) => a[0] - b[0]);
      const dStr = pts.map(([d, cp], i) => `${i === 0 ? 'M' : 'L'}${xOf(d).toFixed(1)},${yOf(cp).toFixed(1)}`).join(' ');
      if (dStr) parts.push(`<path d="${dStr}" fill="none" stroke="${col}" stroke-width="2.4"/>`);
      for (const [d, cp] of pts) {
        parts.push(`<circle cx="${xOf(d).toFixed(1)}" cy="${yOf(cp).toFixed(1)}" r="3.2" fill="${col}"/>`);
      }
      const last = pts[pts.length - 1];
      if (last) {
        const san = uciToSanLocal(uci);
        const ly = padT + 16 + idx * 20;
        parts.push(`<rect x="${W - padR + 10}" y="${ly - 9}" width="10" height="10" rx="2" fill="${col}"/>`);
        parts.push(`<text x="${W - padR + 24}" y="${ly}" font-size="11.5" font-weight="700" fill="var(--dccv-text)">${escHtml(san)} ${formatCpWhite(last[1])}</text>`);
      }
    });
    parts.push('</svg>');
    return parts.join('');
  }

  // Controller / UI mount (works both inside <dialog> and standalone dcc-visualizer.html)
  function mount(container, options = {}) {
    const Chess = options.Chess || root.Chess;
    if (!container || !Chess) return null;
    container.setAttribute('data-no-i18n', '');

    const parsedLA10 = parsePgnGame(PRESET_PGN_LA10, Chess);
    const parsedLA5 = parsePgnGame(PRESET_PGN_LA5, Chess);
    const criticalBefore18Fen = parsedLA10?.plies?.[34]?.fenAfter || 'r2q2r1/1ppbbk2/2n1p3/p3Pp1p/p1PpPP2/P2B1NpP/1P1B1K2/RN1Q3R w - - 2 18';

    const state = {
      lang: getLang(),
      tab: options.initialTab || 'trajectory',
      preset: 'la10-diff',
      gameData: parsedLA10,
      overlayData: parsedLA5,
      selectedPly: 35, // 18. h4 collapse highlight by default!
      candData: null,
      selectedCandUci: null,
      sfRunning: false,
      sfEngine: null,
      sfHistory: new Map(),
      sfStatus: '',
      sfDepthReached: 0,
      statusMsg: '',
      standalone: !!options.standalone,
      onClose: options.onClose || null
    };
    state.candData = analyzeFenCandidates(criticalBefore18Fen, Chess, { includeUci: 'h3h4' });
    state.selectedCandUci = state.candData?.candidates?.find(c => c.isPlayed)?.uci || state.candData?.candidates?.[0]?.uci || null;

    function t() { return STRINGS[state.lang] || STRINGS.en; }

    function stopSf() {
      if (state.sfEngine) {
        try { state.sfEngine.stop('user-stop'); state.sfEngine.destroy(); } catch (_) {}
        state.sfEngine = null;
      }
      state.sfRunning = false;
    }

    function selectPreset(id) {
      stopSf();
      state.sfHistory.clear();
      state.sfStatus = '';
      state.preset = id;
      if (id === 'la10-diff') {
        state.gameData = parsedLA10;
        state.overlayData = parsedLA5;
        state.selectedPly = Math.min(35, parsedLA10.plies.length - 1);
        state.tab = 'trajectory';
      } else if (id === 'la10') {
        state.gameData = parsedLA10;
        state.overlayData = null;
        state.selectedPly = Math.min(35, parsedLA10.plies.length - 1);
        state.tab = 'trajectory';
      } else if (id === 'la5') {
        state.gameData = parsedLA5;
        state.overlayData = null;
        state.selectedPly = Math.min(35, parsedLA5.plies.length - 1);
        state.tab = 'trajectory';
      } else if (id === 'before18') {
        state.candData = analyzeFenCandidates(criticalBefore18Fen, Chess, { includeUci: 'h3h4' });
        state.selectedCandUci = state.candData?.candidates?.find(c => c.isPlayed)?.uci || state.candData?.candidates?.[0]?.uci || null;
        state.tab = 'candidates';
      } else if (id === 'sharp') {
        state.candData = analyzeFenCandidates(PRESET_SHARP_FEN, Chess);
        state.selectedCandUci = state.candData?.candidates?.[0]?.uci || null;
        state.tab = 'candidates';
      }
      render();
    }

    function loadCustomText(raw) {
      const txt = String(raw || '').trim();
      if (!txt) return false;
      stopSf();
      state.sfHistory.clear();
      state.sfStatus = '';
      // Try FEN first (6 space-separated fields, 7 slashes)
      const looksFen = !txt.includes('\n') && txt.split(/\s+/).length >= 4 && (txt.split(' ')[0].match(/\//g) || []).length === 7;
      if (looksFen) {
        const res = analyzeFenCandidates(txt, Chess);
        if (res) {
          state.candData = res;
          state.selectedCandUci = res.candidates[0]?.uci || null;
          state.tab = 'candidates';
          state.statusMsg = '';
          render();
          return true;
        }
      }
      const parsed = parsePgnGame(txt, Chess);
      if (parsed) {
        state.gameData = parsed;
        state.overlayData = null;
        state.preset = 'custom';
        state.selectedPly = parsed.regimeBreaks[0]?.ply || parsed.plies.length - 1;
        state.tab = 'trajectory';
        state.statusMsg = '';
        render();
        return true;
      }
      // Fallback: maybe single FEN with extra whitespace
      const fallbackFen = analyzeFenCandidates(txt.replace(/\s+/g, ' '), Chess);
      if (fallbackFen) {
        state.candData = fallbackFen;
        state.selectedCandUci = fallbackFen.candidates[0]?.uci || null;
        state.tab = 'candidates';
        state.statusMsg = '';
        render();
        return true;
      }
      state.statusMsg = t().invalidInput;
      render();
      return false;
    }

    function loadFromHostBoard() {
      const host = root.ChessLabHost;
      if (!host?.getContext) return false;
      const ctx = host.getContext();
      if (!ctx) return false;
      if (ctx.pgn && ctx.history && ctx.history.length >= 2) {
        const ok = loadCustomText(ctx.pgn);
        if (ok) {
          state.selectedPly = Math.min(ctx.history.length, state.gameData.plies.length - 1);
          state.statusMsg = t().loadedBoardMsg;
          render();
          return true;
        }
      }
      if (ctx.fen) {
        const ok = loadCustomText(ctx.fen);
        if (ok) {
          state.statusMsg = t().loadedBoardMsg;
          render();
          return true;
        }
      }
      return false;
    }

    async function runStockfishCheck() {
      if (!root.ChessDeepEngine?.create || !state.candData?.fen) {
        state.sfStatus = t().sfUnavailable;
        render();
        return;
      }
      stopSf();
      state.sfHistory.clear();
      state.sfRunning = true;
      state.sfDepthReached = 0;
      state.sfStatus = t().sfRunning;
      render();
      try {
        const eng = root.ChessDeepEngine.create({ Chess, threads: 1, hashMB: 16 });
        state.sfEngine = eng;
        const fen = state.candData.fen;
        const result = await eng.analyze({
          fen,
          multiPV: Math.min(5, Math.max(1, state.candData.totalLegal)),
          depth: 10,
          onUpdate(snap) {
            if (!state.sfRunning) return;
            const d = snap.linesDepth || snap.depth || 0;
            if (d > state.sfDepthReached) state.sfDepthReached = d;
            for (const line of snap.lines || []) {
              const uci = line.pv?.[0];
              if (!uci || !line.score) continue;
              const cp = line.score.type === 'mate'
                ? (line.score.white >= 0 ? 600 : -600)
                : line.score.white;
              const ld = line.depth || d;
              if (!ld) continue;
              if (!state.sfHistory.has(uci)) state.sfHistory.set(uci, new Map());
              state.sfHistory.get(uci).set(ld, cp);
            }
            const chartEl = container.querySelector('#dccvSfChartMount');
            const stEl = container.querySelector('#dccvSfStatus');
            if (chartEl) chartEl.innerHTML = renderSfDepthSvg(state.sfHistory, fen, Chess);
            if (stEl) stEl.textContent = `${t().sfRunning} (d${state.sfDepthReached}/10)`;
          }
        });
        for (const line of result.lines || []) {
          const uci = line.pv?.[0];
          if (!uci || !line.score) continue;
          const cp = line.score.type === 'mate' ? (line.score.white >= 0 ? 600 : -600) : line.score.white;
          const ld = line.depth || result.depth || 10;
          if (!state.sfHistory.has(uci)) state.sfHistory.set(uci, new Map());
          state.sfHistory.get(uci).set(ld, cp);
        }
        state.sfDepthReached = result.depth || state.sfDepthReached;
        state.sfRunning = false;
        state.sfStatus = `${t().sfDone} d${state.sfDepthReached} · ${(result.nodes || 0).toLocaleString()} nodes · ${Math.round(result.elapsedMs || 0)} ms`;
      } catch (err) {
        state.sfRunning = false;
        state.sfStatus = err?.name === 'AbortError' ? '' : String(err?.message || err);
      } finally {
        if (state.sfEngine) { try { state.sfEngine.destroy(); } catch (_) {} state.sfEngine = null; }
        render();
      }
    }

    function exportJsonReport() {
      const payload = {
        schema: SCHEMA,
        generatedUtc: new Date().toISOString(),
        r4Boundary: 'Measured PGN/Stockfish records are strictly separated from experimental DCC/structural heuristics.',
        mode: state.tab,
        game: state.gameData ? {
          headers: state.gameData.headers,
          pliesCount: state.gameData.plies.length - 1,
          hasMeasured: state.gameData.hasMeasured,
          regimeBreaks: state.gameData.regimeBreaks,
          selectedPly: state.selectedPly
        } : null,
        candidates: state.candData ? {
          fen: state.candData.fen,
          sideToMove: state.candData.sideToMove,
          totalLegal: state.candData.totalLegal,
          solidCount: state.candData.solidCount,
          top: state.candData.candidates
        } : null
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'chessbest-dcc-fragility-report.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      state.statusMsg = t().exportedMsg;
      renderStatus();
    }

    function copySummaryText() {
      const lines = [];
      if (state.tab === 'trajectory' && state.gameData) {
        const h = state.gameData.headers;
        const p = state.gameData.plies[state.selectedPly];
        lines.push(`# ChessBest DCC Fragility Summary`);
        lines.push(`Game: ${h.White || 'White'} vs ${h.Black || 'Black'} (${h.Result || '*'})`);
        lines.push(`Selected: Ply ${p.ply} (${p.san || 'Start'}) · Raw=${formatCpRaw(p.measured?.rawMoverCp)} · DCC=${formatCpRaw(p.measured?.dccMoverCp)} · ADSR=${p.measured?.adsr || 'n/a'} · Fragility=${p.fragility.total}/100 · B=${p.struct.legalCount}`);
        lines.push(`Regime breaks (${state.gameData.regimeBreaks.length}): ${state.gameData.regimeBreaks.slice(0, 6).map(b => `${b.label} [${b.kind}]`).join(', ')}`);
      } else if (state.candData) {
        lines.push(`# ChessBest Candidate Move-Survival Summary`);
        lines.push(`FEN: ${state.candData.fen}`);
        lines.push(`Legal: ${state.candData.totalLegal} · Solid survivors: ${state.candData.solidCount}`);
        for (const c of state.candData.candidates.slice(0, 5)) {
          lines.push(`- ${c.san}: survival=${c.survivalPct}%, floor=${c.floorDeltaCp}cp (vs ${c.worstReplySan}), oppB=${c.oppBranching}, fragility=${c.fragility}/100 [${c.riskTag}]`);
        }
      }
      lines.push(`R4 note: DCC/fragility heuristics explain stability; they do not claim stronger play than Stockfish/LCZero.`);
      const text = lines.join('\n');
      if (root.navigator?.clipboard?.writeText) {
        root.navigator.clipboard.writeText(text).catch(() => {});
      }
      state.statusMsg = t().copiedMsg;
      renderStatus();
    }

    function renderStatus() {
      const el = container.querySelector('#dccvStatusLive');
      if (el) el.textContent = state.statusMsg;
    }

    function render() {
      const s = t();
      const hasHost = !!root.ChessLabHost?.getContext;
      const g = state.gameData;
      const ply = g ? g.plies[clamp(state.selectedPly, 0, g.plies.length - 1)] : null;
      const cand = state.candData;
      const selCand = cand?.candidates.find(c => c.uci === state.selectedCandUci) || cand?.candidates[0] || null;

      let bodyHtml = '';

      if (state.tab === 'trajectory' && g && ply) {
        const wSt = g.stats.w, bSt = g.stats.b;
        const wAcc = g.headers.DCC_WhiteAccuracy || (wSt.dcc1Total ? `${Math.round((wSt.dcc1Yes * 100) / wSt.dcc1Total)}%` : '—');
        const bAcc = g.headers.DCC_BlackAccuracy || (bSt.dcc1Total ? `${Math.round((bSt.dcc1Yes * 100) / bSt.dcc1Total)}%` : '—');
        const collapseBr = g.regimeBreaks.find(b => b.kind === 'COLLAPSE');
        const earlyCount = g.regimeBreaks.filter(b => b.kind === 'EARLY_WARNING').length;
        const avgBranch = Math.round((wSt.branchSum + bSt.branchSum) / Math.max(1, wSt.count + bSt.count));
        const moveText = ply.ply === 0 ? s.startPos : `${ply.moveNumber}${ply.side === 'w' ? '.' : '...'} ${ply.san}`;
        const allHanging = [...ply.struct.hangingSquares.w, ...ply.struct.hangingSquares.b];

        bodyHtml = `
          <div class="dccv-kpi-grid">
            <div class="dccv-kpi">
              <span class="dccv-kpi-label">${escHtml(g.headers.White || s.whiteLabel)} vs ${escHtml(g.headers.Black || s.blackLabel)}</span>
              <span class="dccv-kpi-val">${escHtml(wAcc)} / ${escHtml(bAcc)}</span>
              <span class="dccv-kpi-sub"><span class="dccv-badge ${g.hasMeasured ? 'dccv-badge--measured' : 'dccv-badge--heuristic'}">${escHtml(g.hasMeasured ? s.sourceMeasured : s.sourceHeuristic)}</span></span>
            </div>
            <div class="dccv-kpi">
              <span class="dccv-kpi-label">${escHtml(s.collapseFound)}</span>
              <span class="dccv-kpi-val" style="color:${collapseBr ? 'var(--dccv-danger)' : 'var(--dccv-ok)'}">${collapseBr ? escHtml(collapseBr.label) : '0'}</span>
              <span class="dccv-kpi-sub">${collapseBr ? escHtml(collapseBr.detail) : `${g.regimeBreaks.length} breaks total`}</span>
            </div>
            <div class="dccv-kpi">
              <span class="dccv-kpi-label">${escHtml(s.earlyWarnings)}</span>
              <span class="dccv-kpi-val" style="color:var(--dccv-warn)">${earlyCount}</span>
              <span class="dccv-kpi-sub">${escHtml(s.peakFragility)}: ${g.peakFrag.fragility.total}/100 (${g.peakFrag.san || '0'})</span>
            </div>
            <div class="dccv-kpi">
              <span class="dccv-kpi-label">${escHtml(s.branchingAvg)}</span>
              <span class="dccv-kpi-val">${avgBranch}</span>
              <span class="dccv-kpi-sub">${g.plies.length - 1} ${escHtml(s.plyPrefix.toLowerCase())}</span>
            </div>
          </div>

          <div class="dccv-grid">
            <div class="dccv-card">
              <div class="dccv-card-head">
                <h3>${escHtml(s.evalChartTitle)}</h3>
                <span class="dccv-badge dccv-badge--measured">${escHtml(s.r4Measured)}</span>
              </div>
              <div class="dccv-svg-wrap" tabindex="0" id="dccvTrajWrap" aria-label="${escHtml(s.evalChartTitle)}">
                ${renderTrajectorySvg(g, state.selectedPly, state.overlayData)}
              </div>
              <div class="dccv-legend">
                <span class="dccv-legend-item"><i class="dccv-dot" style="background:var(--dccv-info)"></i> Raw eval (White POV)</span>
                <span class="dccv-legend-item"><i class="dccv-dot" style="background:var(--dccv-accent)"></i> DCC trajectory (${escHtml(g.headers.DCC_Depth ? 'LA' + g.headers.DCC_Depth : 'active')})</span>
                ${state.overlayData ? '<span class="dccv-legend-item"><i class="dccv-dot" style="background:var(--dccv-warn)"></i> LA5 overlay</span>' : ''}
                <span class="dccv-legend-item"><i class="dccv-dot" style="background:var(--dccv-danger)"></i> ADSR Collapse</span>
                <span class="dccv-legend-item"><i class="dccv-dot" style="background:var(--dccv-warn)"></i> Early Warning (mixed ↓)</span>
              </div>

              <div class="dccv-card-head" style="margin-top:12px">
                <h3>${escHtml(s.fragChartTitle)}</h3>
                <span class="dccv-badge dccv-badge--heuristic">${escHtml(s.r4Heuristic)}</span>
              </div>
              <div class="dccv-svg-wrap" id="dccvFragWrap">
                ${renderFragilityStripSvg(g, state.selectedPly)}
              </div>
              <div class="dccv-legend">
                <span class="dccv-legend-item"><i class="dccv-dot" style="background:var(--dccv-danger)"></i> High fragility / collapse</span>
                <span class="dccv-legend-item"><i class="dccv-dot" style="background:var(--dccv-warn)"></i> Elevated tension</span>
                <span class="dccv-legend-item"><i class="dccv-dot" style="background:var(--dccv-purple)"></i> Legal branching factor (B)</span>
              </div>

              <div class="dccv-ply-nav" aria-label="Ply navigation">
                <button type="button" class="dccv-btn dccv-btn--sm" data-ply-nav="first" aria-label="First ply">|&lt;</button>
                <button type="button" class="dccv-btn dccv-btn--sm" data-ply-nav="prev" aria-label="Previous ply">←</button>
                <input type="range" id="dccvPlySlider" class="dccv-ply-slider" min="0" max="${g.plies.length - 1}" value="${state.selectedPly}" aria-label="Select ply">
                <button type="button" class="dccv-btn dccv-btn--sm" data-ply-nav="next" aria-label="Next ply">→</button>
                <button type="button" class="dccv-btn dccv-btn--sm" data-ply-nav="last" aria-label="Last ply">&gt;|</button>
                <strong style="min-width:86px;text-align:right;font-variant-numeric:tabular-nums">${escHtml(moveText)}</strong>
              </div>

              <div style="margin-top:10px">
                <strong style="font-size:12px;color:var(--dccv-muted)">${escHtml(s.breaksHeading)}</strong>
                <div class="dccv-breaks-list">
                  ${g.regimeBreaks.length ? g.regimeBreaks.slice(0, 14).map(br => `
                    <button type="button" class="dccv-break-chip ${br.kind === 'COLLAPSE' ? 'dccv-break-chip--collapse' : br.kind === 'EARLY_WARNING' ? 'dccv-break-chip--warn' : ''}" data-jump-ply="${br.ply}" aria-pressed="${br.ply === state.selectedPly}" title="${escHtml(br.detail)}">
                      ${br.kind === 'COLLAPSE' ? '▼ ' : br.kind === 'EARLY_WARNING' ? '⚠ ' : '⚡ '}${escHtml(br.label)}
                    </button>`).join('') : `<span class="dccv-note">${escHtml(s.noBreaks)}</span>`}
                </div>
              </div>
            </div>

            <div class="dccv-card dccv-board-box">
              <div class="dccv-card-head">
                <h3>${escHtml(s.inspectorTitle)}</h3>
                <span class="dccv-badge dccv-badge--info">${escHtml(s.plyPrefix)} ${ply.ply}</span>
              </div>
              <div class="dccv-miniboard">
                ${renderMiniBoardSvg(Chess, ply.fenAfter, { from: ply.from, to: ply.to, hanging: allHanging })}
              </div>
              <dl class="dccv-metrics-list">
                <div><dt>${escHtml(s.moveLabel)}</dt><dd>${escHtml(moveText)}</dd></div>
                <div><dt>${escHtml(s.rawEval)}</dt><dd>${escHtml(formatCpRaw(ply.measured?.rawMoverCp))}</dd></div>
                <div><dt>${escHtml(s.dccEval)}</dt><dd>${escHtml(formatCpRaw(ply.measured?.dccMoverCp))}</dd></div>
                <div><dt>${escHtml(s.stability)}</dt><dd>${ply.measured?.stabilityMilli != null ? (ply.measured.stabilityMilli / 1000).toFixed(2) : '—'}</dd></div>
                <div><dt>${escHtml(s.adsr)}</dt><dd>${escHtml(ply.measured?.adsr || '—')}${ply.measured?.momentum != null ? ` (${ply.measured.momentum > 0 ? '+' : ''}${ply.measured.momentum})` : ''}</dd></div>
                <div><dt>${escHtml(s.fragility)}</dt><dd>${ply.fragility.total} / 100</dd></div>
                <div><dt>${escHtml(s.branching)}</dt><dd>${ply.struct.legalCount} / ${ply.struct.forcingCount}</dd></div>
                <div><dt>${escHtml(s.hanging)}</dt><dd>${allHanging.length} / ${ply.struct.overloadedSquares.w.length + ply.struct.overloadedSquares.b.length}</dd></div>
                <div><dt>${escHtml(s.kingExp)}</dt><dd>W:${ply.struct.kingPressure.w} · B:${ply.struct.kingPressure.b}</dd></div>
                <div><dt>${escHtml(s.lz76)}</dt><dd>${(ply.struct.lz76Milli / 1000).toFixed(3)}</dd></div>
              </dl>
              <button type="button" class="dccv-btn dccv-btn--primary" id="dccvInspectHereBtn">${escHtml(s.inspectCandidatesBtn)}</button>
            </div>
          </div>

          ${(state.preset === 'la10-diff' || state.preset === 'la10' || state.preset === 'la5') ? `
          <div class="dccv-card">
            <div class="dccv-card-head">
              <h3>${escHtml(s.laCompareTitle)}</h3>
              <span class="dccv-badge dccv-badge--measured">${escHtml(s.r4Measured)}</span>
            </div>
            <div class="dccv-compare-grid">
              <div class="dccv-compare-box">
                <h4>LA5 · Depth 5 · Top 3</h4>
                <p>${escHtml(s.la5Summary)}</p>
              </div>
              <div class="dccv-compare-box">
                <h4>LA10 · Depth 10 · Top 5</h4>
                <p>${escHtml(s.la10Summary)}</p>
              </div>
            </div>
          </div>` : ''}
        `;
      } else if (state.tab === 'candidates' && cand) {
        const threatFrom = selCand?.worstReplyUci ? selCand.worstReplyUci.slice(0, 2) : null;
        const threatTo = selCand?.worstReplyUci ? selCand.worstReplyUci.slice(2, 4) : null;
        const boardFen = selCand ? selCand.fenAfter : cand.fen;
        const afterHang = selCand ? analyzeStructure(Chess, selCand.fenAfter).hangingSquares[cand.sideToMove] : [];
        bodyHtml = `
          <div class="dccv-kpi-grid">
            <div class="dccv-kpi">
              <span class="dccv-kpi-label">${escHtml(s.sideToMove)}</span>
              <span class="dccv-kpi-val">${cand.sideToMove === 'w' ? escHtml(s.whiteLabel) : escHtml(s.blackLabel)}</span>
              <span class="dccv-kpi-sub">${cand.rootStruct.inCheck ? 'In check' : 'Normal turn'}</span>
            </div>
            <div class="dccv-kpi">
              <span class="dccv-kpi-label">${escHtml(s.branching)}</span>
              <span class="dccv-kpi-val">${cand.totalLegal} / ${cand.rootStruct.forcingCount}</span>
              <span class="dccv-kpi-sub">Inspected top ${cand.inspectedCount}</span>
            </div>
            <div class="dccv-kpi">
              <span class="dccv-kpi-label">${escHtml(s.solidCandidates)}</span>
              <span class="dccv-kpi-val" style="color:${cand.solidCount <= 1 ? 'var(--dccv-danger)' : 'var(--dccv-ok)'}">${cand.solidCount} / ${cand.inspectedCount}</span>
              <span class="dccv-kpi-sub">${cand.solidCount <= 1 ? 'Narrow / only-move bottleneck' : 'Multiple stable paths'}</span>
            </div>
            <div class="dccv-kpi">
              <span class="dccv-kpi-label">${escHtml(s.lz76)}</span>
              <span class="dccv-kpi-val">${(cand.rootStruct.lz76Milli / 1000).toFixed(3)}</span>
              <span class="dccv-kpi-sub">King P: W:${cand.rootStruct.kingPressure.w} B:${cand.rootStruct.kingPressure.b}</span>
            </div>
          </div>

          <div class="dccv-grid">
            <div class="dccv-card">
              <div class="dccv-card-head">
                <h3>${escHtml(s.candChartTitle)}</h3>
                <span class="dccv-badge dccv-badge--heuristic">${escHtml(s.r4Heuristic)}</span>
              </div>
              <p class="dccv-note" style="margin:0 0 8px">${escHtml(s.candSub)}</p>
              <div class="dccv-svg-wrap" id="dccvCandChartWrap">
                ${renderCandidateChartSvg(cand, selCand?.uci)}
              </div>
              <div class="dccv-table-wrap" style="margin-top:10px">
                <table class="dccv-table">
                  <thead>
                    <tr>
                      <th>${escHtml(s.colMove)}</th>
                      <th>${escHtml(s.colSurvival)}</th>
                      <th>${escHtml(s.colFloor)}</th>
                      <th>${escHtml(s.colBranch)}</th>
                      <th>${escHtml(s.colFrag)}</th>
                      <th>${escHtml(s.colRisk)}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${cand.candidates.map(c => `
                      <tr class="${selCand && c.uci === selCand.uci ? 'is-selected' : ''}" data-cand-uci="${escHtml(c.uci)}" tabindex="0">
                        <td><strong>${escHtml(c.san)}</strong>${c.isPlayed ? ' <span class="dccv-badge dccv-badge--info">Played</span>' : ''}</td>
                        <td>${c.survivalPct}%</td>
                        <td>${escHtml(c.worstReplySan)} (${c.floorDeltaCp >= 0 ? '+' : ''}${c.floorDeltaCp} cp)</td>
                        <td>${c.oppBranching} (${c.oppForcing}!)</td>
                        <td>${c.fragility} / 100</td>
                        <td><span class="dccv-badge ${c.riskTag === 'SOLID' || c.riskTag === 'MATE' ? 'dccv-badge--measured' : c.riskTag === 'BLUNDER-RISK' ? 'dccv-badge--danger' : 'dccv-badge--heuristic'}">${escHtml(c.riskTag)}</span></td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>

            <div class="dccv-card dccv-board-box">
              <div class="dccv-card-head">
                <h3>${selCand ? `${escHtml(selCand.san)} → ${escHtml(selCand.worstReplySan)}` : escHtml(s.inspectorTitle)}</h3>
                <span class="dccv-badge dccv-badge--info">2-ply</span>
              </div>
              <div class="dccv-miniboard">
                ${renderMiniBoardSvg(Chess, boardFen, { from: selCand?.from, to: selCand?.to, threatFrom, threatTo, hanging: afterHang })}
              </div>
              <div class="dccv-legend" style="margin-top:0">
                <span class="dccv-legend-item"><i class="dccv-dot" style="background:#14b8a6"></i> Candidate move</span>
                <span class="dccv-legend-item"><i class="dccv-dot" style="background:#ef4444"></i> Sharpest reply / hanging</span>
              </div>
              <code style="display:block;padding:6px 8px;border-radius:7px;background:var(--dccv-inset);border:1px solid var(--dccv-border);font-size:11px;word-break:break-all">${escHtml(cand.fen)}</code>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                ${state.sfRunning
                  ? `<button type="button" class="dccv-btn dccv-btn--danger" id="dccvSfStopBtn">${escHtml(s.stopSfBtn)}</button>`
                  : `<button type="button" class="dccv-btn dccv-btn--primary" id="dccvSfRunBtn">${escHtml(s.runSfBtn)}</button>`}
              </div>
              <div id="dccvSfStatus" class="dccv-note" role="status" aria-live="polite">${escHtml(state.sfStatus || s.sfIdle)}</div>
            </div>
          </div>

          <div class="dccv-card">
            <div class="dccv-card-head">
              <h3>${escHtml(s.sfChartTitle)}</h3>
              <span class="dccv-badge dccv-badge--measured">${escHtml(s.r4Measured)}</span>
            </div>
            <div class="dccv-svg-wrap" id="dccvSfChartMount">
              ${state.sfHistory.size ? renderSfDepthSvg(state.sfHistory, cand.fen, Chess) : `<p class="dccv-note" style="padding:12px">${escHtml(s.sfIdle)}</p>`}
            </div>
          </div>
        `;
      } else {
        bodyHtml = `
          <div class="dccv-card">
            <div class="dccv-card-head">
              <h3>${escHtml(s.tabMethod)}</h3>
              <span class="dccv-badge dccv-badge--measured">R4 · Honesty First</span>
            </div>
            <p class="dccv-note" style="margin:0 0 12px">${escHtml(s.methodIntro)}</p>
            <div class="dccv-table-wrap">
              <table class="dccv-table" style="white-space:normal">
                <thead>
                  <tr>${s.methodCols.map(c => `<th>${escHtml(c)}</th>`).join('')}</tr>
                </thead>
                <tbody>
                  ${s.methodRows.map(row => `
                    <tr>
                      <td><strong>${escHtml(row[0])}</strong></td>
                      <td><span class="dccv-badge ${row[1] === 'MEASURED' || row[1] === 'IZMERJENO' ? 'dccv-badge--measured' : 'dccv-badge--heuristic'}">${escHtml(row[1])}</span></td>
                      <td style="white-space:normal;min-width:220px">${escHtml(row[2])}</td>
                      <td style="white-space:normal;min-width:200px">${escHtml(row[3])}</td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }

      container.innerHTML = `
        <div class="dccv-shell">
          <header class="dccv-header">
            <div class="dccv-title-wrap">
              <div class="dccv-kicker">${escHtml(s.kicker)}</div>
              ${state.standalone ? `<h1>${escHtml(s.title)}</h1>` : `<h2 id="dccVisualizerTitle">${escHtml(s.title)}</h2>`}
              <p class="dccv-subtitle">${escHtml(s.subtitle)}</p>
            </div>
            <div class="dccv-header-actions">
              ${state.standalone ? `<a class="dccv-btn dccv-btn--sm" href="./">${escHtml(s.backToBoard)}</a>` : ''}
              <button type="button" class="dccv-btn dccv-btn--sm" id="dccvLangBtn" aria-label="Switch language EN / SL">${state.lang === 'sl' ? 'EN' : 'SL'}</button>
              ${state.standalone ? `<button type="button" class="dccv-btn dccv-btn--sm" id="dccvThemeBtn" aria-label="Toggle light or dark theme">☀/☾ ${escHtml(s.themeToggle)}</button>` : ''}
              <button type="button" class="dccv-btn dccv-btn--sm" id="dccvExportBtn">${escHtml(s.exportJson)}</button>
              <button type="button" class="dccv-btn dccv-btn--sm" id="dccvCopyBtn">${escHtml(s.copySummary)}</button>
              ${state.onClose ? `<button type="button" class="dccv-btn dccv-btn--sm" id="dccvCloseBtn" aria-label="${escHtml(s.close)}">× ${escHtml(s.close)}</button>` : ''}
            </div>
          </header>

          <div class="dccv-r4-banner" role="note">
            <span class="dccv-badge dccv-badge--measured">${escHtml(s.r4Measured)}</span>
            <span class="dccv-badge dccv-badge--heuristic">${escHtml(s.r4Heuristic)}</span>
            <span>${escHtml(s.r4Text)}</span>
          </div>

          <div class="dccv-toolbar">
            <div class="dccv-tabs" role="tablist" aria-label="Visualizer views">
              <button type="button" class="dccv-tab" role="tab" data-dccv-tab="trajectory" aria-selected="${state.tab === 'trajectory'}">${escHtml(s.tabTrajectory)}</button>
              <button type="button" class="dccv-tab" role="tab" data-dccv-tab="candidates" aria-selected="${state.tab === 'candidates'}">${escHtml(s.tabCandidates)}</button>
              <button type="button" class="dccv-tab" role="tab" data-dccv-tab="method" aria-selected="${state.tab === 'method'}">${escHtml(s.tabMethod)}</button>
            </div>
            <div class="dccv-presets">
              <label for="dccvPresetSelect" class="sr-only">${escHtml(s.presetLabel)}</label>
              <select id="dccvPresetSelect" class="dccv-select" aria-label="${escHtml(s.presetLabel)}">
                <option value="la10-diff" ${state.preset === 'la10-diff' ? 'selected' : ''}>${escHtml(s.presetLA10Diff)}</option>
                <option value="la10" ${state.preset === 'la10' ? 'selected' : ''}>${escHtml(s.presetLA10)}</option>
                <option value="la5" ${state.preset === 'la5' ? 'selected' : ''}>${escHtml(s.presetLA5)}</option>
                <option value="before18" ${state.preset === 'before18' ? 'selected' : ''}>${escHtml(s.presetBefore18)}</option>
                <option value="sharp" ${state.preset === 'sharp' ? 'selected' : ''}>${escHtml(s.presetSharp)}</option>
                ${state.preset === 'custom' ? '<option value="custom" selected>Custom PGN / FEN</option>' : ''}
              </select>
              ${hasHost ? `<button type="button" class="dccv-btn dccv-btn--sm" id="dccvLoadBoardBtn">${escHtml(s.loadBoard)}</button>` : ''}
            </div>
          </div>

          <details class="dccv-input-panel">
            <summary>▸ ${escHtml(s.inputSummary)}</summary>
            <textarea id="dccvCustomInput" class="dccv-textarea" placeholder="${escHtml(s.inputPlaceholder)}" aria-label="${escHtml(s.inputSummary)}"></textarea>
            <div class="dccv-input-actions">
              <button type="button" class="dccv-btn dccv-btn--primary dccv-btn--sm" id="dccvAnalyzeInputBtn">${escHtml(s.analyzeInput)}</button>
            </div>
          </details>

          <div id="dccvStatusLive" class="dccv-status" role="status" aria-live="polite">${escHtml(state.statusMsg)}</div>

          ${bodyHtml}
        </div>
      `;

      bindEvents();
    }

    function bindEvents() {
      container.querySelector('#dccvCloseBtn')?.addEventListener('click', () => { stopSf(); state.onClose?.(); });
      container.querySelector('#dccvLangBtn')?.addEventListener('click', () => {
        state.lang = state.lang === 'sl' ? 'en' : 'sl';
        if (state.standalone) document.documentElement.lang = state.lang;
        render();
      });
      container.querySelector('#dccvThemeBtn')?.addEventListener('click', () => {
        document.body.classList.toggle('light-theme');
      });
      container.querySelector('#dccvExportBtn')?.addEventListener('click', exportJsonReport);
      container.querySelector('#dccvCopyBtn')?.addEventListener('click', copySummaryText);
      container.querySelector('#dccvLoadBoardBtn')?.addEventListener('click', loadFromHostBoard);
      container.querySelector('#dccvPresetSelect')?.addEventListener('change', e => selectPreset(e.target.value));
      container.querySelector('#dccvAnalyzeInputBtn')?.addEventListener('click', () => {
        const val = container.querySelector('#dccvCustomInput')?.value;
        loadCustomText(val);
      });
      for (const tabBtn of container.querySelectorAll('[data-dccv-tab]')) {
        tabBtn.addEventListener('click', () => {
          state.tab = tabBtn.dataset.dccvTab;
          render();
        });
      }
      // Ply navigation
      const setPly = next => {
        if (!state.gameData) return;
        state.selectedPly = clamp(next, 0, state.gameData.plies.length - 1);
        render();
      };
      container.querySelector('#dccvPlySlider')?.addEventListener('input', e => setPly(parseInt(e.target.value, 10)));
      for (const btn of container.querySelectorAll('[data-ply-nav]')) {
        btn.addEventListener('click', () => {
          const act = btn.dataset.plyNav;
          const maxP = (state.gameData?.plies.length || 1) - 1;
          if (act === 'first') setPly(0);
          else if (act === 'prev') setPly(state.selectedPly - 1);
          else if (act === 'next') setPly(state.selectedPly + 1);
          else if (act === 'last') setPly(maxP);
        });
      }
      for (const chip of container.querySelectorAll('[data-jump-ply]')) {
        chip.addEventListener('click', () => setPly(parseInt(chip.dataset.jumpPly, 10)));
      }
      // Click on SVG trajectory or fragility strip
      for (const hit of container.querySelectorAll('rect[data-hit-max]')) {
        hit.addEventListener('click', e => {
          const svg = hit.closest('svg');
          const rect = svg.getBoundingClientRect();
          const vbW = 840;
          const relX = ((e.clientX - rect.left) / rect.width) * vbW;
          const padL = Number(hit.dataset.hitPadl), plotW = Number(hit.dataset.hitPlotw), maxP = Number(hit.dataset.hitMax);
          const ply = Math.round(((relX - padL) / plotW) * maxP);
          setPly(ply);
        });
      }
      // Keyboard arrow support on trajectory chart wrapper
      container.querySelector('#dccvTrajWrap')?.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); setPly(state.selectedPly - 1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); setPly(state.selectedPly + 1); }
        else if (e.key === 'Home') { e.preventDefault(); setPly(0); }
        else if (e.key === 'End') { e.preventDefault(); setPly((state.gameData?.plies.length || 1) - 1); }
      });
      // Inspect candidates at selected ply's position
      container.querySelector('#dccvInspectHereBtn')?.addEventListener('click', () => {
        const p = state.gameData?.plies?.[state.selectedPly];
        if (!p) return;
        stopSf();
        state.sfHistory.clear();
        state.sfStatus = '';
        // Analyze position before the move if ply > 0 so user sees alternatives to the played move!
        const targetFen = p.ply > 0 ? p.fenBefore : p.fenAfter;
        state.candData = analyzeFenCandidates(targetFen, Chess, { includeUci: p.uci || null });
        state.selectedCandUci = p.uci && state.candData.candidates.some(c => c.uci === p.uci)
          ? p.uci : (state.candData.candidates[0]?.uci || null);
        state.tab = 'candidates';
        render();
      });
      // Candidate row / SVG bar selection
      for (const el of container.querySelectorAll('[data-cand-uci]')) {
        const pick = () => { state.selectedCandUci = el.dataset.candUci; render(); };
        el.addEventListener('click', pick);
        if (el.tagName === 'TR') {
          el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
        }
      }
      container.querySelector('#dccvSfRunBtn')?.addEventListener('click', runStockfishCheck);
      container.querySelector('#dccvSfStopBtn')?.addEventListener('click', () => { stopSf(); render(); });
    }

    document.addEventListener('chess:language', e => {
      if (e.detail?.lang) { state.lang = e.detail.lang === 'sl' ? 'sl' : 'en'; render(); }
    });

    render();
    return {
      selectPreset,
      loadCustomText,
      loadFromHostBoard,
      setTab(tab) { state.tab = tab; render(); },
      stop: stopSf,
      getState: () => ({ tab: state.tab, preset: state.preset, selectedPly: state.selectedPly, breaksCount: state.gameData?.regimeBreaks.length || 0, candidatesCount: state.candData?.candidates.length || 0 })
    };
  }

  // Auto-wire inside main /chess/ and /chess-lab/ workspace
  function initWorkspaceIntegration() {
    if (document.body?.classList.contains('dccv-standalone')) return;
    let dialog = document.getElementById('dccVisualizerDialog');
    let controller = null;
    let returnFocus = null;

    function openVisualizer(opts = {}) {
      returnFocus = document.activeElement;
      if (!dialog) {
        dialog = document.createElement('dialog');
        dialog.id = 'dccVisualizerDialog';
        dialog.className = 'dccv-dialog';
        dialog.setAttribute('aria-labelledby', 'dccVisualizerTitle');
        document.body.appendChild(dialog);
        dialog.addEventListener('close', () => {
          controller?.stop();
          if (returnFocus?.isConnected && returnFocus.getClientRects().length) {
            returnFocus.focus({ preventScroll: true });
          }
        });
        dialog.addEventListener('click', e => {
          if (e.target !== dialog) return;
          const r = dialog.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
        });
      }
      if (!controller) {
        controller = mount(dialog, { Chess: root.Chess, onClose: () => dialog.close() });
      }
      if (opts.fromBoard) controller?.loadFromHostBoard();
      if (!dialog.open) dialog.showModal();
    }

    document.addEventListener('click', e => {
      const btn = e.target.closest('[data-open-dcc-visualizer]');
      if (!btn) return;
      e.preventDefault();
      openVisualizer({ fromBoard: btn.dataset.openDccVisualizer === 'board' });
    });

    // Inject non-intrusive CTA banner inside #dccAnalysisPanel whenever DCC view renders
    const dccPanel = document.getElementById('dccAnalysisPanel');
    if (dccPanel && root.MutationObserver) {
      const ensureCta = () => {
        if (dccPanel.style.display === 'none' || dccPanel.querySelector('.dccv-panel-cta')) return;
        const bar = document.createElement('div');
        bar.className = 'dccv-panel-cta';
        bar.innerHTML = '<span><strong>DCC Move-Survival &amp; Fragility</strong> · LCZero–Stockfish LA5/LA10 &amp; live FEN</span><button type="button" class="dccv-trigger-inline" data-open-dcc-visualizer="open">Open Visualizer ↗</button>';
        dccPanel.prepend(bar);
      };
      new MutationObserver(ensureCta).observe(dccPanel, { childList: true, attributes: true, attributeFilter: ['style'] });
    }

    root.openChessDccVisualizer = openVisualizer;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initWorkspaceIntegration, { once: true });
    else initWorkspaceIntegration();
  }

  return {
    SCHEMA,
    PRESET_PGN_LA10,
    PRESET_PGN_LA5,
    PRESET_SHARP_FEN,
    lz76Count,
    lz76Milli,
    analyzeStructure,
    parsePgnGame,
    analyzeFenCandidates,
    mount
  };
});
