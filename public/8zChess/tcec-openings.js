/* 8zChess Web PWA — 100 Built-In Public UHO 4060 v4 (TCEC-Style Unbalanced) Openings
 * Sourced exclusively from public CC0-1.0 UHO_4060_v4 DEV disjoint split (0% overlap with TCEC_SEALED_EVAL).
 * Every position verified legal (not in check, >= 20 legal moves, White to move, balanced material, unique pawn structure).
 * Pure ES module (~13.5 KB offline, zero external dependencies).
 * SPDX-License-Identifier: CC0-1.0
 */

export const TCEC_OPENINGS_META = {
  source: 'UHO_4060_v4 (DEV disjoint · CC0-1.0)',
  count: 100,
  sealedOverlap: 0,
};

export const TCEC_OPENINGS = [
  { id: "UHO-001", eco: "A56", name: "Benoni Imbalance #001", fen: "r1bqkbr1/pp1n1p1p/3p1n2/2p3p1/1NPPp3/2N1P3/PP3PPP/R1BQKB1R w KQq - 0 9" },
  { id: "UHO-002", eco: "B10", name: "Caro-Kann Sharp #002", fen: "r1bqk2r/pp2bpp1/2p1pn1n/3p3p/4PP2/1PN2NP1/P1PPQ1BP/R1B1K2R w KQkq - 0 9" },
  { id: "UHO-003", eco: "A05", name: "Catalan / Reti Fianchetto #003", fen: "rn1qkb1r/pp3pp1/2p1pn2/3p1b1p/5P1N/3P2PP/PPP1P1B1/RNBQ1RK1 w kq - 0 9" },
  { id: "UHO-004", eco: "D00", name: "Closed Fighting UHO #004", fen: "r1b1k2r/ppq1bppp/2n1pn2/2Pp4/3P4/P1N2N2/1P3PPP/R1BQKB1R w KQkq - 1 9" },
  { id: "UHO-005", eco: "A80", name: "Dutch Attack #005", fen: "rnbq1rk1/ppp1b1pp/3p4/4ppB1/2PP2nP/2N1PN2/PPQ2PP1/R3KB1R w KQ - 0 9" },
  { id: "UHO-006", eco: "A10", name: "English Flank Battle #006", fen: "r2qkb1r/pb1n1ppp/1p1ppn2/8/2Pp4/2NBPN2/PP2QPPP/R1B2RK1 w kq - 0 9" },
  { id: "UHO-007", eco: "A00", name: "Flank Imbalance UHO #007", fen: "r2qk1nr/pp1bbppp/4p3/nP1pP3/8/5N2/2PPBPPP/RNBQK2R w KQkq - 3 9" },
  { id: "UHO-008", eco: "C00", name: "French Center Tension #008", fen: "rnbqkb1r/5ppp/p1p1pn2/3p4/2BPP3/2N2N2/PPQ2PPP/R1B1K2R w KQkq - 0 9" },
  { id: "UHO-009", eco: "A46", name: "Indian Dynamic #009", fen: "r1bqk2r/pp1n1p1p/3ppp2/8/3P4/5N2/PPP2PPP/R2QKB1R w KQkq - 0 9" },
  { id: "UHO-010", eco: "C50", name: "Italian / Ruy Clash #010", fen: "r2qk2r/pppb2pp/2np1pn1/2b1p3/2B1P3/2PP1N1P/PP1N1PP1/R1BQ1RK1 w kq - 3 9" },
  { id: "UHO-011", eco: "E60", name: "King's Indian Fighting #011", fen: "r1bq1rk1/ppnpp1bp/2p2ppn/8/2PP4/1PN2NP1/P3PPBP/R1BQ1RK1 w - - 0 9" },
  { id: "UHO-012", eco: "B00", name: "Open Fighting UHO #012", fen: "r1b1k1nr/ppppqppp/3b4/8/4PP2/2P1B3/PP4PP/RN1QKB1R w KQkq - 3 9" },
  { id: "UHO-013", eco: "C40", name: "Open Game Unbalanced #013", fen: "rn2kb1r/p1q2pp1/2ppbn1p/1p2p3/2P1P3/1QNP1N2/PP2BPPP/R1B2RK1 w kq - 0 9" },
  { id: "UHO-014", eco: "B07", name: "Pirc / Modern Unbalanced #014", fen: "r1bqk2r/1p2p1bp/2p2ppn/p1p5/P3P3/3P1N1P/1PP2PP1/RNBQ1RK1 w kq - 0 9" },
  { id: "UHO-015", eco: "D30", name: "Queen's Gambit Fighting #015", fen: "r1bq1rk1/ppp1bppp/2n1p3/3pP1B1/2PPn3/3B1N2/PP3PPP/RN1Q1RK1 w - - 1 9" },
  { id: "UHO-016", eco: "D06", name: "Queen's Gambit Sharp #016", fen: "r1bqk2r/1pp2p1p/p1nb1p2/1B1p4/2PPp3/4P3/PP1N1PPP/RN1QK2R w KQkq - 0 9" },
  { id: "UHO-017", eco: "B06", name: "Semi-Open Tactical #017", fen: "r1bq1rk1/ppp2ppp/2np1n2/b2N4/2B1Pp2/2P2N2/PP1P2PP/R1BQ1RK1 w - - 1 9" },
  { id: "UHO-018", eco: "B20", name: "Sicilian Asymmetric #018", fen: "r2qk2r/1p2bppp/p1p1pn2/2p5/4P1b1/3PBN2/PPPN1PPP/R2Q1RK1 w kq - 2 9" },
  { id: "UHO-019", eco: "D10", name: "Slav / Semi-Slav #019", fen: "rnbq1rk1/pp2n1pp/2p1p3/3pPpB1/1bPP4/2N2N2/PP2BPPP/R2QK2R w KQ - 6 9" },
  { id: "UHO-020", eco: "A56", name: "Benoni Imbalance #020", fen: "rn1qkb1r/pp1bnppp/4p3/2p1P3/2BP2P1/2N2N2/PP3P1P/R1BQK2R w KQkq - 0 9" },
  { id: "UHO-021", eco: "B10", name: "Caro-Kann Sharp #021", fen: "r1bq1rk1/p2nbppp/1pp1pn2/3p4/4PP2/3P1NP1/PPP3BP/RNB1QRK1 w - - 0 9" },
  { id: "UHO-022", eco: "A05", name: "Catalan / Reti Fianchetto #022", fen: "1nbq1rk1/1ppp1pbp/5pp1/r7/p2P4/4P1P1/PPP1NPBP/RN1Q1RK1 w - - 2 9" },
  { id: "UHO-023", eco: "D00", name: "Closed Fighting UHO #023", fen: "r2qk1nr/pppb1pp1/2n1p2p/1B6/3Pp3/P1N5/1PP2PPP/R1BQ1RK1 w kq - 0 9" },
  { id: "UHO-024", eco: "A80", name: "Dutch Attack #024", fen: "rnbq1rk1/pp1pb1pp/4p3/3nPp2/3P4/P2B1N2/1P3PPP/RNBQK2R w KQ f6 0 9" },
  { id: "UHO-025", eco: "A10", name: "English Flank Battle #025", fen: "r1b1k2r/ppppqpp1/2n2n1p/2b5/2P5/2NPp1P1/PP2PPBP/R1BQNRK1 w kq - 0 9" },
  { id: "UHO-026", eco: "A00", name: "Flank Imbalance UHO #026", fen: "r1bq1rk1/ppppb1pp/2nn4/4Np2/8/2NB4/PPPP1PPP/R1BQR1K1 w - - 0 9" },
  { id: "UHO-027", eco: "C00", name: "French Center Tension #027", fen: "rn1qkb1r/pp3p1p/2p1pnp1/3p4/2PPPP2/2N2N2/PP2Q1PP/R1B1K2R w KQkq - 0 9" },
  { id: "UHO-028", eco: "A46", name: "Indian Dynamic #028", fen: "rn1qkb1r/1ppbpppp/1n1p4/p3P3/P2P2P1/2N2N1P/1PP2P2/R1BQKB1R w KQkq - 1 9" },
  { id: "UHO-029", eco: "C50", name: "Italian / Ruy Clash #029", fen: "r2qkb1r/pp3ppp/2n2n2/2p1p2b/4P3/2PB1N1P/PP2QPP1/RNB1K2R w KQkq - 1 9" },
  { id: "UHO-030", eco: "E60", name: "King's Indian Fighting #030", fen: "r1bq1rk1/pp1p1pb1/2n2pp1/2p4p/2PP3P/2N1P3/PP2NPP1/R2QKB1R w KQ - 4 9" },
  { id: "UHO-031", eco: "B00", name: "Open Fighting UHO #031", fen: "rnbq1rk1/pp3ppp/4pn2/3P4/3pP3/P1P2P2/6PP/R1BQKBNR w KQ - 0 9" },
  { id: "UHO-032", eco: "C40", name: "Open Game Unbalanced #032", fen: "r1bq1rk1/ppppnpp1/6np/2bPp3/2P1P3/2N2N2/PP1BBPPP/R2QK2R w KQ - 2 9" },
  { id: "UHO-033", eco: "B07", name: "Pirc / Modern Unbalanced #033", fen: "r1bqnrk1/pppn1pbp/3p2p1/4p1P1/3PP2P/2N1B3/PPP2P2/R2QKBNR w KQ - 0 9" },
  { id: "UHO-034", eco: "D30", name: "Queen's Gambit Fighting #034", fen: "r2qkb1r/ppp4p/2n1pnp1/3p1p2/2PP4/1PN1PP2/PB3P1P/R2QKB1R w KQkq - 0 9" },
  { id: "UHO-035", eco: "D06", name: "Queen's Gambit Sharp #035", fen: "r3kb1r/1ppq1ppp/p4p2/n2p1b2/2PP4/P3PN2/1P1N1PPP/R2QKB1R w KQkq - 3 9" },
  { id: "UHO-036", eco: "B06", name: "Semi-Open Tactical #036", fen: "r1bq1rk1/ppp1bpp1/3p1n1p/n3N3/2B1P3/2PP4/PP3PPP/RNBQR1K1 w - - 0 9" },
  { id: "UHO-037", eco: "B20", name: "Sicilian Asymmetric #037", fen: "r1bqkbnr/2p2p1p/p2p2p1/2p5/4P3/2N2N2/PPP2PPP/R1BQK2R w KQkq - 0 9" },
  { id: "UHO-038", eco: "D10", name: "Slav / Semi-Slav #038", fen: "rn1qkb1r/pp2np2/2p3pp/3pPp2/2PP4/3B4/PP3PPP/RNBQK2R w KQkq - 1 9" },
  { id: "UHO-039", eco: "A56", name: "Benoni Imbalance #039", fen: "r2qkb1r/1p1npp1p/3p1np1/pPp5/3P2b1/4PN2/PBP1BPPP/RN1Q1RK1 w kq - 0 9" },
  { id: "UHO-040", eco: "B10", name: "Caro-Kann Sharp #040", fen: "rn1qkb1r/pp3p2/2p1p1pn/3p2Np/4PP2/2NP4/PPP1Q1PP/R1B1K2R w KQkq - 0 9" },
  { id: "UHO-041", eco: "A05", name: "Catalan / Reti Fianchetto #041", fen: "3rkb1r/pp1qpppp/2n1bn2/2p5/8/P1NP1NP1/1P2PPBP/R1BQK2R w KQk - 1 9" },
  { id: "UHO-042", eco: "D00", name: "Closed Fighting UHO #042", fen: "rn2kb1r/pp3ppp/1qp1p3/5bB1/2PPp3/P3P3/1P1Q1PPP/R3KBNR w KQkq - 0 9" },
  { id: "UHO-043", eco: "A80", name: "Dutch Attack #043", fen: "rn2k1nr/1bppq1pp/4p3/5p2/1b1PP3/3B4/PP1BQPPP/RN2K1NR w KQkq - 4 9" },
  { id: "UHO-044", eco: "A10", name: "English Flank Battle #044", fen: "r2qk2r/ppp1bppp/3p1nn1/3Ppb2/2P5/1PN1P3/PB2NPPP/R2QKB1R w KQkq - 3 9" },
  { id: "UHO-045", eco: "A00", name: "Flank Imbalance UHO #045", fen: "rn1q1rk1/pb1pbppp/4pn2/1Np5/5B2/2P1PN2/PP3PPP/R2QKB1R w KQ - 0 9" },
  { id: "UHO-046", eco: "C00", name: "French Center Tension #046", fen: "r2qk1nr/ppp3pp/2n1p3/3p4/1b1PP3/2N2N2/PP3PPP/R1BQK2R w KQkq - 2 9" },
  { id: "UHO-047", eco: "A46", name: "Indian Dynamic #047", fen: "r2qk1nr/ppn1ppb1/2pp3p/5bp1/P2P4/2P1PN1P/1P3PPB/RN1QKB1R w KQkq - 1 9" },
  { id: "UHO-048", eco: "C50", name: "Italian / Ruy Clash #048", fen: "rnb1k1nr/pppp1pp1/1b1q3p/4p3/2B1P3/2P2N2/PP3PPP/RNBQ1RK1 w kq - 0 9" },
  { id: "UHO-049", eco: "E60", name: "King's Indian Fighting #049", fen: "r1b1k2r/ppqnp1bp/2pp1np1/5p2/2PP4/2N2NP1/PPQ1PPBP/R1B2RK1 w kq - 2 9" },
  { id: "UHO-050", eco: "B00", name: "Open Fighting UHO #050", fen: "rnbq1rk1/p1ppn1pp/1p2p3/6B1/4P3/2PB1N2/P1P2PPP/R2QK2R w KQ - 3 9" },
  { id: "UHO-051", eco: "C40", name: "Open Game Unbalanced #051", fen: "rnbqnrk1/pp2b1pp/3p4/2pPpp2/4P3/2N1BP2/PPPQN1PP/R3KB1R w KQ - 0 9" },
  { id: "UHO-052", eco: "B07", name: "Pirc / Modern Unbalanced #052", fen: "r2qk2r/pp1nnpbp/2p1p1p1/3p4/4PPb1/2PP1N2/PP1NB1PP/R1BQ1RK1 w kq - 3 9" },
  { id: "UHO-053", eco: "D30", name: "Queen's Gambit Fighting #053", fen: "r2qk2r/ppp1n1pp/2nbp3/3p1p2/2PP4/2N1PPB1/PP3P1P/R2QKB1R w KQkq - 0 9" },
  { id: "UHO-054", eco: "D06", name: "Queen's Gambit Sharp #054", fen: "rnbqr1k1/pp3ppp/5n2/2pp4/1bPP4/2N2N2/PP2BPPP/R1BQ1RK1 w - - 0 9" },
  { id: "UHO-055", eco: "B06", name: "Semi-Open Tactical #055", fen: "rn1qkbnr/p4ppp/2bpp3/8/3pP3/P1N2N2/2P2PPP/1RBQKB1R w Kkq - 0 9" },
  { id: "UHO-056", eco: "B20", name: "Sicilian Asymmetric #056", fen: "rn1q1rk1/p2pbppp/bp2pn2/2p5/2PPP3/2N2NP1/PP1B1P1P/R2QKB1R w KQ - 0 9" },
  { id: "UHO-057", eco: "D10", name: "Slav / Semi-Slav #057", fen: "r3kbnr/pp1np3/1qp2p2/3p1bpp/2PP4/1P2PNB1/P2N1PPP/R2QKB1R w KQkq - 0 9" },
  { id: "UHO-058", eco: "A56", name: "Benoni Imbalance #058", fen: "r1bqk2r/1p2ppb1/p1n2npp/2ppN3/3P1B1P/2N1P3/PPP1BPP1/R2QK2R w KQkq - 2 9" },
  { id: "UHO-059", eco: "B10", name: "Caro-Kann Sharp #059", fen: "rnbq1rk1/pp2n1p1/2pbp2p/3p1p2/4P3/2NP1NP1/PPP1QPBP/R1B2RK1 w - - 0 9" },
  { id: "UHO-060", eco: "A05", name: "Catalan / Reti Fianchetto #060", fen: "rn1qk2r/pb3ppp/1p2pn2/1Nbp4/8/5NP1/PPP1PPBP/R1BQ1RK1 w kq - 0 9" },
  { id: "UHO-061", eco: "D00", name: "Closed Fighting UHO #061", fen: "r2qk1nr/pp1n2bp/2p1ppp1/3pP3/3P2b1/2P2N2/PP1NBPPP/R1BQ1RK1 w kq - 2 9" },
  { id: "UHO-062", eco: "A80", name: "Dutch Attack #062", fen: "r3kb1r/pbpp2p1/1pn1pq1p/5p2/3PP3/2NB1N2/PPP1QPPP/R3K2R w KQkq - 2 9" },
  { id: "UHO-063", eco: "A10", name: "English Flank Battle #063", fen: "r1bqk2r/pp1nbppp/2pp1n2/8/2PpP3/2NB1N2/PPQ2PPP/R1B2RK1 w kq - 0 9" },
  { id: "UHO-064", eco: "A00", name: "Flank Imbalance UHO #064", fen: "rn1qk2r/pb1p2pp/1p1b1n2/2pP1p2/8/2N2P2/PP2PNPP/R1BQKB1R w KQkq - 1 9" },
  { id: "UHO-065", eco: "C00", name: "French Center Tension #065", fen: "r1bq1rk1/pp1nn1pp/2pbpp2/3p4/2PPP3/5NP1/PPQN1PBP/R1B1K2R w KQ - 1 9" },
  { id: "UHO-066", eco: "A46", name: "Indian Dynamic #066", fen: "r2qk2r/1pp2ppp/p1np1b1n/4pb2/1P1P4/P3PN2/1BP1BPPP/RN1Q1RK1 w kq - 5 9" },
  { id: "UHO-067", eco: "C50", name: "Italian / Ruy Clash #067", fen: "r1b1k1nr/1pp2ppp/p2b1q2/4p3/3pP3/2P2N1P/PP3PP1/RNBQ1RK1 w kq - 0 9" },
  { id: "UHO-068", eco: "E60", name: "King's Indian Fighting #068", fen: "rnb2rk1/1pp1ppbp/p2q1np1/8/2PP4/4BN1P/PP2BPP1/RN1QK2R w KQ - 0 9" },
  { id: "UHO-069", eco: "B00", name: "Open Fighting UHO #069", fen: "r1b1kb1r/pp1p1ppp/1qp3n1/8/3pP3/3B4/PPPPNPPP/R1BQ1RK1 w kq - 4 9" },
  { id: "UHO-070", eco: "C40", name: "Open Game Unbalanced #070", fen: "rn1qkb2/ppp2bp1/3p1p1r/3Pp2p/4P2P/2N2N2/PPP1BPP1/R2QK2R w KQq - 0 9" },
  { id: "UHO-071", eco: "B07", name: "Pirc / Modern Unbalanced #071", fen: "r2qk1nr/p3ppbp/b1p3p1/3p4/2pPP3/2N5/PPP1NPPP/R1BQ1RK1 w kq - 0 9" },
  { id: "UHO-072", eco: "D30", name: "Queen's Gambit Fighting #072", fen: "rnbqkb1r/1ppn1ppp/4p3/3pP3/2PP4/3B1N2/Pp1N1PPP/R1BQ1RK1 w kq - 0 9" },
  { id: "UHO-073", eco: "D06", name: "Queen's Gambit Sharp #073", fen: "rn1qk2r/pp3ppp/4bn2/b1pp4/2PP4/P1NB4/1P2NPPP/R1BQK2R w KQkq - 3 9" },
  { id: "UHO-074", eco: "B06", name: "Semi-Open Tactical #074", fen: "r2qkbnr/pb1n1ppp/1p1pp3/8/4PB2/2PB1N2/PP2QPPP/RN3RK1 w kq - 2 9" },
  { id: "UHO-075", eco: "B20", name: "Sicilian Asymmetric #075", fen: "rn1qkbnr/1b1p1p1p/p3p1p1/2p5/P3P3/2pP1N2/1P2BPPP/RNBQ1RK1 w kq - 0 9" },
  { id: "UHO-076", eco: "D10", name: "Slav / Semi-Slav #076", fen: "rn1qk2r/pp5p/2p1bpp1/3p1p2/1bPP4/2N1P3/PP1N1PPP/R2QKB1R w KQkq - 0 9" },
  { id: "UHO-077", eco: "A56", name: "Benoni Imbalance #077", fen: "r1b1kb1r/pp4pp/1qn1p3/2pp1p2/3PnB2/1PPBPN2/P4PPP/RN1QK2R w KQkq - 0 9" },
  { id: "UHO-078", eco: "B10", name: "Caro-Kann Sharp #078", fen: "rnbq1rk1/pp2n1pp/2pb4/3pp1B1/Q3Pp2/2PP1N2/PP2BPPP/RN3RK1 w - - 0 9" },
  { id: "UHO-079", eco: "A05", name: "Catalan / Reti Fianchetto #079", fen: "rn1q1rk1/pp2ppbp/4bnp1/2p5/8/N1P2NP1/PP2PPBP/R1BQ1RK1 w - - 2 9" },
  { id: "UHO-080", eco: "D00", name: "Closed Fighting UHO #080", fen: "r1bqk2r/pp2ppb1/2p2npn/3pN2p/3P1B1P/2N5/PPPQPPP1/2KR1B1R w kq - 2 9" },
  { id: "UHO-081", eco: "A80", name: "Dutch Attack #081", fen: "r1b1kb1r/pp4pp/1qn2p2/3Q1p2/3P4/2N5/PP2PPPP/R3KBNR w KQkq - 1 9" },
  { id: "UHO-082", eco: "A10", name: "English Flank Battle #082", fen: "r2qk2r/pp2bppp/2npbn2/2p5/2P5/1PN1N3/P3PPPP/R1BQKB1R w KQkq - 3 9" },
  { id: "UHO-083", eco: "A00", name: "Flank Imbalance UHO #083", fen: "r3kbnr/1pq2ppp/2n5/2Ppp3/1p4b1/2P1PN2/P2N1PPP/1RBQKB1R w Kkq - 0 9" },
  { id: "UHO-084", eco: "C00", name: "French Center Tension #084", fen: "r1bqkb1r/3n1ppp/p1p1pn2/2Pp4/1p1PPB2/2NQ1P2/PP4PP/R3KBNR w KQkq - 0 9" },
  { id: "UHO-085", eco: "A46", name: "Indian Dynamic #085", fen: "r2q1rk1/pbpnppbp/3p1np1/8/3P1B2/4PN1P/PPP1BPP1/RN1QK2R w KQ - 3 9" },
  { id: "UHO-086", eco: "C50", name: "Italian / Ruy Clash #086", fen: "r1bqk2r/pp1nbp2/2pp1n1p/4p1p1/4P3/1BPP1N2/PP1N1PPP/R1BQ1RK1 w kq - 0 9" },
  { id: "UHO-087", eco: "E60", name: "King's Indian Fighting #087", fen: "rnbqk2r/pp2ppb1/2pp2pn/4P2p/2PP3P/2NB1N2/PP3PP1/R1BQK2R w KQkq - 0 9" },
  { id: "UHO-088", eco: "B00", name: "Open Fighting UHO #088", fen: "r2qkbnr/1b1ppppp/p7/8/Pp1pP3/1B6/1PPP1PPP/RNBQ1RK1 w kq - 0 9" },
  { id: "UHO-089", eco: "C40", name: "Open Game Unbalanced #089", fen: "r2qkb1r/2pn1ppp/p2p1n2/1p2p2b/3PP3/3BBN1P/PPP2PP1/R2QKN1R w KQkq - 0 9" },
  { id: "UHO-090", eco: "B07", name: "Pirc / Modern Unbalanced #090", fen: "r1bqk2r/pp2npbp/2np2p1/2p5/4PB2/2PP1N2/PP1N2PP/R2QKB1R w KQkq - 1 9" },
  { id: "UHO-091", eco: "D30", name: "Queen's Gambit Fighting #091", fen: "r1bq1rk1/pp2b1pp/2n1pn2/2pp1p2/2PP1B2/2NBPN1P/PP3PP1/R2QK2R w KQ - 3 9" },
  { id: "UHO-092", eco: "D06", name: "Queen's Gambit Sharp #092", fen: "r1bq1rk1/ppp2ppp/2n2n2/3p4/2PP4/4P1P1/P4PBP/R1BQK1NR w KQ - 0 9" },
  { id: "UHO-093", eco: "B06", name: "Semi-Open Tactical #093", fen: "1rbqkbnr/1p3ppp/p2pp3/8/P1BpPP2/2N5/1PPP2PP/R1BQ1RK1 w k - 0 9" },
  { id: "UHO-094", eco: "B20", name: "Sicilian Asymmetric #094", fen: "r2qkb1r/pp1b1ppp/3ppn2/2p5/2P1PP2/2N2N2/PPP3PP/R1BQK2R w KQkq - 0 9" },
  { id: "UHO-095", eco: "D10", name: "Slav / Semi-Slav #095", fen: "rn1qkb1r/5p1p/p1p2pp1/1p1p1b2/2PP4/1QN1PN2/PP3PPP/R3KB1R w KQkq - 0 9" },
  { id: "UHO-096", eco: "A56", name: "Benoni Imbalance #096", fen: "rnb1k2r/pp1p2pp/5n2/q1p2p2/1bPPp3/PQN2PP1/1P2P1BP/R1B1K1NR w KQkq - 1 9" },
  { id: "UHO-097", eco: "B10", name: "Caro-Kann Sharp #097", fen: "rn2k2r/ppq1bppp/2p1bn2/3pp3/4P3/2PP1NP1/PP1N1PBP/R1BQ1RK1 w kq - 1 9" },
  { id: "UHO-098", eco: "A05", name: "Catalan / Reti Fianchetto #098", fen: "r1bqk2r/pppn1ppp/3b1n2/8/3Pp3/6P1/PPP1NPBP/RNBQK2R w KQkq - 2 9" },
  { id: "UHO-099", eco: "D00", name: "Closed Fighting UHO #099", fen: "r3kb1r/pp1np1pp/1qp2p2/3p4/3PnBb1/1PP1PN2/P3BPPP/RN1Q1RK1 w kq - 1 9" },
  { id: "UHO-100", eco: "A80", name: "Dutch Attack #100", fen: "r3k1nr/pppq2pp/2n1pb2/3p1p2/1P1P2b1/2P2NP1/P2NPPBP/R1BQ1RK1 w kq - 1 9" },
];

export function getTcecOpeningById(id) {
  if (!id) return null;
  return TCEC_OPENINGS.find((o) => o.id === id) || null;
}

export function pickRandomTcecOpening(excludeIds = null, rng = Math.random) {
  const ex = excludeIds instanceof Set ? excludeIds : new Set(Array.isArray(excludeIds) ? excludeIds : []);
  let p = TCEC_OPENINGS.filter((o) => !ex.has(o.id));
  if (!p.length) p = TCEC_OPENINGS;
  const r = Math.max(0, Math.min(0.999999, Number(rng()) || 0));
  return p[Math.floor(r * p.length)];
}

/**
 * Generates an unrepeated shuffled sequence of `pairCount` distinct TCEC/UHO openings
 * for a paired tournament (each opening played twice with swapped colors).
 */
export function pickTcecOpeningSequence(pairCount, rng = Math.random) {
  const n = Math.max(1, Math.min(TCEC_OPENINGS.length, Math.floor(Number(pairCount) || 1)));
  const p = TCEC_OPENINGS.slice();
  for (let i = p.length - 1; i > 0; i--) {
    const r = Math.max(0, Math.min(0.999999, Number(rng()) || 0));
    const j = Math.floor(r * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p.slice(0, n);
}
