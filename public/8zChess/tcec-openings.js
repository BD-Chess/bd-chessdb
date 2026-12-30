/* 8zChess Web PWA — 200 Built-In Balanced 50/50 TCEC Openings (100 W+ / 100 B+)
 * Sourced exclusively from TCEC_TRAIN disjoint split (0% overlap with TCEC_SEALED_EVAL).
 * 100 White-advantage (+65..+125 cp) + 100 Black-advantage (-125..-65 cp) openings.
 * Every position verified legal via chess.js (not in check, >= 10 legal moves; supports both w and b to move).
 * Pure ES module (zero external dependencies, 100% offline).
 * SPDX-License-Identifier: CC0-1.0
 */

export const TCEC_OPENINGS_META = {
  source: 'TCEC_TRAIN disjoint 50/50 (100 W+ / 100 B+)',
  count: 200,
  whiteAdvCount: 100,
  blackAdvCount: 100,
  sealedOverlap: 0,
};

export const TCEC_OPENINGS = [
  {"id":"TCEC-W-001","eco":"B32","name":"Sicilian defence (TCEC S21)","adv":"white","cp":95,"fen":"r1b1k2r/pp2bppp/1qnppn2/8/4P3/1NNB4/PPP2PPP/R1BQ1RK1 w kq - 0 9"},
  {"id":"TCEC-B-001","eco":"D00","name":"Blackmar-Diemer (TCEC S21)","adv":"black","cp":-84,"fen":"rnbqkb1r/ppp2ppp/4pn2/8/3P4/2N2N2/PPP3PP/R1BQKB1R w KQkq - 0 6"},
  {"id":"TCEC-W-002","eco":"D37","name":"QGD (TCEC S26)","adv":"white","cp":117,"fen":"r1bqk2r/1ppnbppp/p3pn2/3p4/2PP1B2/2N1PN2/PP3PPP/R2QKB1R w KQkq - 0 7"},
  {"id":"TCEC-B-002","eco":"B29","name":"Sicilian (TCEC S26)","adv":"black","cp":-106,"fen":"r1b1kb1r/pp1p1ppp/4p3/q1P1P3/1n2N2P/P2p4/1P1P1PP1/R1BQKB1R w KQkq - 0 11"},
  {"id":"TCEC-W-003","eco":"C55","name":"Two knights defence (Modern bishop's opening) (TCEC S25)","adv":"white","cp":102,"fen":"r2qk2r/ppp1bppp/2np1n2/4p2b/2B1P3/2NPBN1P/PPP2PP1/R2QK2R w KQkq - 0 8"},
  {"id":"TCEC-B-003","eco":"A00","name":"Mieses opening (TCEC S26)","adv":"black","cp":-91,"fen":"rnbqkbnr/4pppp/8/pppp4/5B2/2NP4/PPPQPPPP/2KR1BNR b kq - 0 5"},
  {"id":"TCEC-W-004","eco":"A42","name":"Modern defence (TCEC S24)","adv":"white","cp":88,"fen":"r1bqk1nr/ppp1n1bp/3p2p1/2PPpp2/4P3/2N1B3/PP3PPP/R2QKBNR w KQkq - 0 8"},
  {"id":"TCEC-B-004","eco":"A04","name":"Reti opening (TCEC S26)","adv":"black","cp":-90,"fen":"rnbqkbnr/2ppp2p/1p4p1/p4p1Q/4P3/8/PPPPBPPP/RNB1K1NR b KQkq - 0 5"},
  {"id":"TCEC-W-005","eco":"B40","name":"Sicilian defence (TCEC S22)","adv":"white","cp":123,"fen":"rnb1kbnr/pp1p1ppp/1q2p3/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - 0 5"},
  {"id":"TCEC-B-005","eco":"A40","name":"Queen's pawn (TCEC S26)","adv":"black","cp":-116,"fen":"r1b1kbnr/pppp1ppp/8/3Pp3/2PP2P1/7P/PP2NP2/RNBQKB1q b Qkq - 0 8"},
  {"id":"TCEC-W-006","eco":"B17","name":"Caro-Kann (TCEC S26)","adv":"white","cp":92,"fen":"r1bqkb1r/pp1n1pp1/2p1pn1p/6N1/3P4/3B1N2/PPP2PPP/R1BQK2R w KQkq - 0 8"},
  {"id":"TCEC-B-006","eco":"A00","name":"Grob's attack (TCEC S26)","adv":"black","cp":-100,"fen":"rnbqkbnr/pppppppp/8/8/6P1/8/PPPPPP1P/RNBQKBNR b Kk - 0 5"},
  {"id":"TCEC-W-007","eco":"B01","name":"Scandinavian (centre counter) defence (TCEC S21)","adv":"white","cp":68,"fen":"r3kb1r/ppp1pppp/2n2n2/q7/2BP2b1/2N2N2/PPP2PPP/R1BQ1RK1 b kq - 0 7"},
  {"id":"TCEC-B-007","eco":"A01","name":"Nimzovich-Larsen attack (TCEC S25)","adv":"black","cp":-75,"fen":"r1bqkb1r/pp2pppp/2n2n2/2pp4/8/1PN3P1/PBPPPPBP/R2QK1NR b KQkq - 0 5"},
  {"id":"TCEC-W-008","eco":"A09","name":"Reti accepted (TCEC S21)","adv":"white","cp":107,"fen":"rnbqkbnr/p1p1pp1p/6p1/1p6/2N5/5N2/PP1PPPPP/R1BQKB1R w KQkq - 0 5"},
  {"id":"TCEC-B-008","eco":"A02","name":"Bird's opening (TCEC S25)","adv":"black","cp":-107,"fen":"r1bq1rk1/pp2npb1/2np2pp/2p1p3/5P2/2PPPN2/PPN1B1PP/R1B1QRK1 b - - 0 10"},
  {"id":"TCEC-W-009","eco":"B12","name":"Caro-Kann (TCEC S21)","adv":"white","cp":66,"fen":"rn1qkbnr/pp2pppp/2p5/3pPb2/3P2P1/8/PPP2P1P/RNBQKBNR b KQkq - 0 4"},
  {"id":"TCEC-B-009","eco":"D10","name":"QGD Slav (TCEC S24)","adv":"black","cp":-81,"fen":"r1bqkbnr/p2n2pp/8/1p1NP3/Q3p3/8/PP2PPPP/R1B1KB1R w KQkq - 0 10"},
  {"id":"TCEC-W-010","eco":"B03","name":"Alekhine's defence (TCEC S21)","adv":"white","cp":101,"fen":"2kr1b1r/pppq1ppp/1nn1p3/4Pb2/2PP4/2N1BN2/PP2B1PP/R2Q1RK1 b - - 0 11"},
  {"id":"TCEC-B-010","eco":"A08","name":"Reti (TCEC S22)","adv":"black","cp":-123,"fen":"r1bqkbnr/pp3ppp/2n5/3pp3/8/5NP1/PPP1PPBP/RNBQK2R b KQkq - 0 6"},
  {"id":"TCEC-W-011","eco":"A90","name":"Dutch defence (TCEC S20)","adv":"white","cp":104,"fen":"rnbqkb1r/ppp3pp/4pn2/3p1p2/2PP4/6P1/PP2PPBP/RNBQK1NR w KQkq - 0 5"},
  {"id":"TCEC-B-011","eco":"A10","name":"English opening (TCEC S22)","adv":"black","cp":-99,"fen":"rnbqk1nr/pp1pppbp/6p1/8/2Pp4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - 0 5"},
  {"id":"TCEC-W-012","eco":"D31","name":"QGD (TCEC S17)","adv":"white","cp":95,"fen":"rnbqk2r/pp4pp/2pbpn2/3p1p2/2PP4/2NBPN2/PP3PPP/R1BQK2R w KQkq - 0 7"},
  {"id":"TCEC-B-012","eco":"B09","name":"Pirc (TCEC S22)","adv":"black","cp":-83,"fen":"rnbq1rk1/pp3pbp/3p1np1/2pP4/5P2/2N2N2/PPP1B1PP/R1BQ1RK1 b - - 0 9"},
  {"id":"TCEC-W-013","eco":"E33","name":"Nimzo-Indian (TCEC S15)","adv":"white","cp":75,"fen":"r1bqk2r/pppp1ppp/2n1pn2/8/1bPP4/2N5/PPQ1PPPP/R1B1KBNR w KQkq - 0 5"},
  {"id":"TCEC-B-013","eco":"C21","name":"Centre game (TCEC S21)","adv":"black","cp":-92,"fen":"rnbqk1nr/pppp1ppp/8/8/1b2P3/2P2N2/P4PPP/RNBQKB1R b KQkq - 0 5"},
  {"id":"TCEC-W-014","eco":"B73","name":"Sicilian (TCEC S14)","adv":"white","cp":98,"fen":"r1bqkb1r/pp2pp1p/2np1np1/8/3NP3/2N5/PPP1BPPP/R1BQK2R w KQkq - 0 7"},
  {"id":"TCEC-B-014","eco":"D90","name":"Gruenfeld (TCEC S21)","adv":"black","cp":-67,"fen":"rnbqk2r/pp2ppbp/2p2np1/8/Q1pP1B2/2N2N2/PP2PPPP/R3KB1R w KQkq - 0 7"},
  {"id":"TCEC-W-015","eco":"D20","name":"QGA (TCEC S11)","adv":"white","cp":90,"fen":"r2qkb1r/ppp2ppp/1nn1p3/4Pb2/3P4/1BN5/PP2NPPP/R1BQK2R w KQkq - 0 9"},
  {"id":"TCEC-B-015","eco":"D00","name":"Queen's pawn (TCEC S21)","adv":"black","cp":-80,"fen":"r1bq1rk1/1p1nbppp/p3pn2/2ppN3/3P1B1P/2N1P3/PPP1BPP1/R2QK2R w KQ - 0 9"},
  {"id":"TCEC-W-016","eco":"B72","name":"Sicilian (TCEC S21)","adv":"white","cp":67,"fen":"r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1B2P/PPPQ1PP1/R3KB1R w KQ - 0 9"},
  {"id":"TCEC-B-016","eco":"C29","name":"Vienna gambit (TCEC S21)","adv":"black","cp":-90,"fen":"rnbqkb1r/pp3ppp/8/2ppP3/8/2nB1N2/PPPP2PP/R1BQK2R w KQkq - 0 7"},
  {"id":"TCEC-W-017","eco":"E32","name":"Nimzo-Indian (TCEC S17)","adv":"white","cp":77,"fen":"rn1q1rk1/p1p2ppp/bp1ppn2/6B1/2PP4/P1Q1P3/1P3PPP/R3KBNR w KQ - 0 9"},
  {"id":"TCEC-B-017","eco":"A57","name":"Benko gambit (TCEC S19)","adv":"black","cp":-68,"fen":"rnbqkb1r/p2ppp1p/5np1/2pP4/2p5/5N2/PPQ1PPPP/RNB1KB1R w KQkq - 0 6"},
  {"id":"TCEC-W-018","eco":"E11","name":"Bogo-Indian defence (TCEC S16)","adv":"white","cp":70,"fen":"rn1q1rk1/pbp2ppp/1p1ppn2/8/2PP4/5NP1/PP1QPPBP/RN3RK1 w - - 0 9"},
  {"id":"TCEC-B-018","eco":"D15","name":"QGD Slav (TCEC S19)","adv":"black","cp":-110,"fen":"rnbqkb1r/p4ppp/2p1p3/1p1nP3/P1pP4/2N2N2/1P3PPP/R1BQKB1R w KQkq - 0 8"},
  {"id":"TCEC-W-019","eco":"C12","name":"French (TCEC S9)","adv":"white","cp":82,"fen":"rnbqk2r/p1p1bp1p/1p2pp2/8/3PN3/P7/1PP1NPPP/R2QKB1R w KQkq - 0 9"},
  {"id":"TCEC-B-019","eco":"A48","name":"King's Indian (TCEC S17)","adv":"black","cp":-85,"fen":"r1bqr1k1/pppn1pbp/5np1/3pp1B1/1P1P4/2P1PN2/P2NBPPP/R2QK2R w KQ - 0 9"},
  {"id":"TCEC-W-020","eco":"A58","name":"Benko gambit (TCEC S4)","adv":"white","cp":104,"fen":"rn1qk2r/4ppbp/b2p1np1/2pP4/8/2N2NP1/PP2PP1P/R1BQKB1R w KQkq - 0 9"},
  {"id":"TCEC-B-020","eco":"C51","name":"Evans gambit (TCEC S16)","adv":"black","cp":-117,"fen":"r1bqk1nr/ppppbppp/2n5/4p3/2B1P3/2P2N2/P2P1PPP/RNBQK2R w KQkq - 0 6"},
  {"id":"TCEC-W-021","eco":"B12","name":"Caro-Kann (TCEC S26)","adv":"white","cp":102,"fen":"r3kb1r/ppqnnpp1/2p1p2p/P2pPb2/3P4/5N2/1PP1BPPP/RNBQ1RK1 w kq - 0 9"},
  {"id":"TCEC-B-021","eco":"A04","name":"Reti opening (TCEC S16)","adv":"black","cp":-70,"fen":"r1bqkb1r/ppp1npp1/2n5/4p2p/3pP2P/5NN1/PPPP1PP1/R1BQKB1R w KQkq - 0 7"},
  {"id":"TCEC-W-022","eco":"B23","name":"Sicilian (TCEC S26)","adv":"white","cp":113,"fen":"r1bqkb1r/p4ppp/2p1pn2/2p5/3pPP2/5N2/PPPPN1PP/R1BQK2R w KQkq - 0 8"},
  {"id":"TCEC-B-022","eco":"B40","name":"Sicilian defence (TCEC S16)","adv":"black","cp":-71,"fen":"r1bqk2r/pp1pbppp/2n1pn2/8/3PP3/p1PB1N2/5PPP/RNBQ1RK1 b kq - 0 8"},
  {"id":"TCEC-W-023","eco":"B08","name":"Pirc (TCEC S26)","adv":"white","cp":105,"fen":"rn1q1rk1/pp2ppbp/2pp1npB/8/3PP1b1/2N2N2/PPPQ1PPP/R3KB1R w KQ - 0 8"},
  {"id":"TCEC-B-023","eco":"C11","name":"French (TCEC S7)","adv":"black","cp":-91,"fen":"r1bqk2r/pp1n2pp/2n1pp2/2bpP3/5B2/2NB1N2/PPP2PPP/R2QK2R w KQkq - 0 9"},
  {"id":"TCEC-W-024","eco":"A56","name":"Benoni defence (TCEC S26)","adv":"white","cp":90,"fen":"rnbq1rk1/1p2ppbp/p2p1np1/2pP4/2P1P3/2N2N1P/PP3PP1/R1BQKB1R w KQ - 0 8"},
  {"id":"TCEC-B-024","eco":"A45","name":"Trompovsky attack (Ruth, Opovcensky opening) (TCEC S6)","adv":"black","cp":-80,"fen":"rnb1kb1r/pp1p1ppp/1q3n2/2pp4/4P3/2P2P2/PP4PP/RNBQKBNR w KQkq - 0 9"},
  {"id":"TCEC-W-025","eco":"A42","name":"Modern defence (TCEC S26)","adv":"white","cp":101,"fen":"rn1q1rk1/ppp1npbp/3p2p1/3Pp3/2P1P1b1/2N2N2/PP2BPPP/R1BQK2R w KQ - 0 8"},
  {"id":"TCEC-B-025","eco":"E46","name":"Nimzo-Indian (TCEC S2)","adv":"black","cp":-71,"fen":"r1bq1rk1/ppn1bppp/2p2n2/3p4/3P4/P1N1P1P1/1P1BNPBP/R2QK2R w KQ - 0 11"},
  {"id":"TCEC-W-026","eco":"A41","name":"Old Indian (TCEC S26)","adv":"white","cp":112,"fen":"1r1qkb1r/pp1n1ppp/2pp1n2/4p3/2PP2b1/1Q2BNP1/PP2PPBP/RN2K2R w KQk - 0 8"},
  {"id":"TCEC-B-026","eco":"E04","name":"Catalan (TCEC S2)","adv":"black","cp":-71,"fen":"r1bqk2r/p1p2ppp/2n1p3/1p1n4/2pP4/P4NP1/1P2PPBP/RN1QK2R w KQkq - 0 11"},
  {"id":"TCEC-W-027","eco":"E61","name":"King's Indian defence, 3.Nc3 (TCEC S26)","adv":"white","cp":101,"fen":"r1bqnrk1/pp1nppbp/2pp2p1/8/2PP1B2/2N1PN1P/PP2BPP1/R2QK2R w KQ - 0 9"},
  {"id":"TCEC-B-027","eco":"E10","name":"Blumenfeld counter-gambit, Dus-Chotimursky variation (TCEC S2)","adv":"black","cp":-112,"fen":"rnbqk2r/4bpp1/3ppn1p/pN1P4/1pP4B/8/1P2PPPP/RN1QKB1R w KQkq - 0 11"},
  {"id":"TCEC-W-028","eco":"A45","name":"Trompovsky attack (Ruth, Opovcensky opening) (TCEC S26)","adv":"white","cp":96,"fen":"rnbq1rk1/pp1pppbp/5np1/2pP4/4PB2/2N2P2/PPP3PP/R2QKBNR w KQ - 0 8"},
  {"id":"TCEC-B-028","eco":"E12","name":"Queen's Indian (TCEC S1)","adv":"black","cp":-71,"fen":"2rqk2r/pb1nbppp/1p2p3/8/3PPB2/PQ3N2/5PPP/R3KB1R w KQk - 0 13"},
  {"id":"TCEC-W-029","eco":"B00","name":"King's pawn opening (TCEC S26)","adv":"white","cp":119,"fen":"rnbqkb1r/pppn1ppp/4p3/3pP3/3P1P2/8/PPP3PP/RNBQKBNR w KQkq - 0 6"},
  {"id":"TCEC-B-029","eco":"A15","name":"English opening (TCEC S1)","adv":"black","cp":-69,"fen":"r2qk2r/p1pnbp1p/1p2p1p1/4p3/2PP4/2NB1PP1/PPQ2P2/R3K2R w KQkq - 0 13"},
  {"id":"TCEC-W-030","eco":"B01","name":"Scandinavian (centre counter) defence (TCEC S26)","adv":"white","cp":92,"fen":"r3kb1r/ppp1pppp/2n2n2/q6b/8/2N3PP/PPPPNPB1/R1BQK2R w KQkq - 0 8"},
  {"id":"TCEC-B-030","eco":"B40","name":"Sicilian (TCEC S21)","adv":"black","cp":-115,"fen":"rnbqk2r/pp1p1ppp/4p3/1N6/1b2n3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 7"},
  {"id":"TCEC-W-031","eco":"A56","name":"Czech Benoni defence (TCEC S26)","adv":"white","cp":101,"fen":"rnbq1rk1/pp3ppp/3p4/2pPp1bn/2P1P3/2NBB3/PP2NPPP/R2QK2R w KQ - 0 9"},
  {"id":"TCEC-B-031","eco":"B45","name":"Sicilian (TCEC S18)","adv":"black","cp":-86,"fen":"r1bqkbnr/pp1p1ppp/2n1p3/8/3pP3/2N5/PPP1NPPP/R1BQKB1R w KQkq - 0 5"},
  {"id":"TCEC-W-032","eco":"A15","name":"English opening (TCEC S26)","adv":"white","cp":102,"fen":"rnbqk2r/ppp1ppbp/1n4p1/8/4P3/2N2N1P/PP1P1PP1/R1BQKB1R w KQkq - 0 7"},
  {"id":"TCEC-B-032","eco":"D53","name":"QGD (TCEC S16)","adv":"black","cp":-68,"fen":"r2q1rk1/pbpnbppp/1p2pn2/3p2B1/2PP4/2N1PP2/PP1Q2PP/2KR1BNR w - - 0 9"},
  {"id":"TCEC-W-033","eco":"B90","name":"Sicilian (TCEC S26)","adv":"white","cp":120,"fen":"r1bqk2r/1p2ppbp/p1np1np1/8/3NP3/2N1BP2/PPPQ2PP/R3KB1R w KQkq - 0 9"},
  {"id":"TCEC-B-033","eco":"D61","name":"QGD (TCEC S7)","adv":"black","cp":-106,"fen":"r1bq1rk1/pp1nbppp/4pn2/3p2B1/2Pp4/2N1PN2/PPQ2PPP/3RKB1R w K - 0 9"},
  {"id":"TCEC-W-034","eco":"E60","name":"King's Indian, 3.Nf3 (TCEC S26)","adv":"white","cp":105,"fen":"r2qkb1r/pppb1p1p/2np1np1/4p3/2PPP3/2N2N2/PP3PPP/R1BQKB1R w KQkq - 0 8"},
  {"id":"TCEC-B-034","eco":"C43","name":"Petrov (TCEC S7)","adv":"black","cp":-86,"fen":"r1b1kb1r/ppp1qppp/8/4n3/3PpB2/8/PPP1QPPP/RN2K2R w KQkq - 0 9"},
  {"id":"TCEC-W-035","eco":"E61","name":"King's Indian defence, 3.Nc3 (TCEC S26)","adv":"white","cp":114,"fen":"r1bq1rk1/pp1pppbp/5np1/n1pP4/2P5/2N1PN2/PP2BPPP/R1BQK2R w KQ - 0 8"},
  {"id":"TCEC-B-035","eco":"B13","name":"Caro-Kann (TCEC S6)","adv":"black","cp":-96,"fen":"r1bq1rk1/pp2bppp/2n1pn2/1BPp2B1/3P4/2N5/PP3PPP/R2QK1NR w KQ - 0 9"},
  {"id":"TCEC-W-036","eco":"A77","name":"Benoni (TCEC S26)","adv":"white","cp":71,"fen":"rnbqr1k1/1p3pbp/p2p1np1/2pP4/4P3/2N5/PP1NBPPP/R1BQ1RK1 w - - 0 11"},
  {"id":"TCEC-B-036","eco":"B96","name":"Sicilian (TCEC S6)","adv":"black","cp":-77,"fen":"rnbqkb1r/5ppp/p3pn2/1p2p1B1/3N1P2/2N5/PPP3PP/R2QKB1R w KQkq - 0 9"},
  {"id":"TCEC-W-037","eco":"B13","name":"Caro-Kann (TCEC S26)","adv":"white","cp":106,"fen":"rnq1kb1r/pp2pppp/5n2/3p4/3P2b1/1QPB4/PP3PPP/RNB1K1NR w KQkq - 0 7"},
  {"id":"TCEC-B-037","eco":"C12","name":"French (TCEC S5)","adv":"black","cp":-101,"fen":"rnbqk2r/ppp2pp1/4p2p/3pP3/1b1Pn3/2N5/PPP2PPP/R1BQKBNR w KQkq - 0 7"},
  {"id":"TCEC-W-038","eco":"B06","name":"Robatsch (modern) defence (TCEC S26)","adv":"white","cp":101,"fen":"r1bqk1nr/ppp1npbp/3p2p1/3Pp3/2P1P3/2N5/PP2NPPP/R1BQKB1R w KQkq - 0 7"},
  {"id":"TCEC-B-038","eco":"A22","name":"English (TCEC S5)","adv":"black","cp":-84,"fen":"r1bqk2r/pppp1ppp/2n2n2/8/2P1p3/2b3P1/PPNPPP1P/R1BQKB1R w KQkq - 0 7"},
  {"id":"TCEC-W-039","eco":"C16","name":"French (TCEC S26)","adv":"white","cp":110,"fen":"rnb1kbnr/3q1ppp/1pp1p3/p2pP3/B2P4/P1N5/1PPB1PPP/R2QK1NR w KQkq - 0 9"},
  {"id":"TCEC-B-039","eco":"E54","name":"Nimzo-Indian (TCEC S5)","adv":"black","cp":-69,"fen":"rnbqk2r/pp3ppp/4pn2/2p5/1bpP4/2NBPN2/PP3PPP/R1BQK2R w KQkq - 0 7"},
  {"id":"TCEC-W-040","eco":"B00","name":"Owen defence (TCEC S26)","adv":"white","cp":71,"fen":"rn1qkb1r/pb1p1ppp/1p2pn2/8/3pP3/2PB1N2/PP2QPPP/RNB1K2R w KQkq - 0 7"},
  {"id":"TCEC-B-040","eco":"E60","name":"King's Indian, 3.Nf3 (TCEC S5)","adv":"black","cp":-77,"fen":"rnbq1rk1/pp2ppbp/5np1/2pp4/2PP4/5NP1/PP1NPPBP/R1BQK2R w KQ - 0 7"},
  {"id":"TCEC-W-041","eco":"B06","name":"Robatsch (modern) defence (TCEC S26)","adv":"white","cp":94,"fen":"r1bq1rk1/ppp1ppbp/2np1np1/8/3PP3/2N1BP2/PPP1N1PP/R2QKB1R w KQ - 0 7"},
  {"id":"TCEC-B-041","eco":"E60","name":"King's Indian defence (TCEC S4)","adv":"black","cp":-85,"fen":"r1bq1rk1/p2nppbp/3p1np1/1ppP4/2P1P3/4BP2/PP1QN1PP/RN2KB1R w KQ - 0 9"},
  {"id":"TCEC-W-042","eco":"E73","name":"King's Indian (TCEC S26)","adv":"white","cp":84,"fen":"r1bq1rk1/pppn1pbp/3p1np1/4p1B1/2PPP3/2N5/PP1QBPPP/R3K1NR w KQ - 0 8"},
  {"id":"TCEC-B-042","eco":"A36","name":"English (TCEC S4)","adv":"black","cp":-87,"fen":"r2qk2r/pb1pnpbp/1pn1p1p1/2p5/2P2N2/2NP2P1/PP1QPPBP/R1B1K2R w KQkq - 0 9"},
  {"id":"TCEC-W-043","eco":"B07","name":"Pirc (TCEC S26)","adv":"white","cp":118,"fen":"r1bqk2r/ppp1ppb1/5np1/3Pp2p/4P2P/2N5/PPP1BPP1/R1BQK2R w KQkq - 0 9"},
  {"id":"TCEC-B-043","eco":"E32","name":"Nimzo-Indian (TCEC S4)","adv":"black","cp":-114,"fen":"r1bq1rk1/pp1p1pp1/2n1pn1p/8/1bPP3B/2N5/PPQ2PPP/R3KBNR w KQ - 0 9"},
  {"id":"TCEC-W-044","eco":"A43","name":"Old Benoni defence (TCEC S26)","adv":"white","cp":123,"fen":"rn2kb1r/1b1p1ppp/pq3p2/1ppP4/P7/4PN2/1PP2PPP/RN1QKB1R w KQkq - 0 8"},
  {"id":"TCEC-B-044","eco":"C77","name":"Ruy Lopez (TCEC S4)","adv":"black","cp":-120,"fen":"r1bqk2r/2pnbppp/p1np4/1p2p1P1/4P3/1B1P1N2/PPP2P1P/RNBQK2R w KQkq - 0 9"},
  {"id":"TCEC-W-045","eco":"B51","name":"Sicilian (TCEC S26)","adv":"white","cp":92,"fen":"r1bqkb1r/pp1npp1p/3p1np1/1B6/3QP3/2N2N2/PPP2PPP/R1B1K2R w KQkq - 0 7"},
  {"id":"TCEC-B-045","eco":"B93","name":"Sicilian (TCEC S4)","adv":"black","cp":-80,"fen":"r1bqkb1r/1p1n1ppp/p4n2/4p3/3NP3/2N5/PPP1B1PP/R1BQK2R w KQkq - 0 9"},
  {"id":"TCEC-W-046","eco":"E38","name":"Nimzo-Indian (TCEC S26)","adv":"white","cp":118,"fen":"rnb1k2r/pp2bppp/1q1ppn2/8/2P5/P1N1PN2/1PQ2PPP/R1B1KB1R w KQkq - 0 9"},
  {"id":"TCEC-B-046","eco":"E35","name":"Nimzo-Indian (TCEC S4)","adv":"black","cp":-65,"fen":"rnbq1rk1/pp3pp1/5n1p/2pp4/1b1P3B/2N2N2/PPQ1PPPP/R3KB1R w KQ - 0 9"},
  {"id":"TCEC-W-047","eco":"C11","name":"French (TCEC S26)","adv":"white","cp":104,"fen":"r1b1k2r/1p1n1pbp/pqn1p3/3pP3/3N1B2/2P2N2/PP4PP/R1Q1KB1R w KQkq - 0 13"},
  {"id":"TCEC-B-047","eco":"A30","name":"English (TCEC S3)","adv":"black","cp":-66,"fen":"r1b2knr/pp2ppbp/1q4p1/1NpP4/3pPB2/8/PP3PPP/R2QKB1R w KQ - 0 11"},
  {"id":"TCEC-W-048","eco":"E73","name":"King's Indian (TCEC S26)","adv":"white","cp":97,"fen":"r1bq1rk1/pp3pbp/2pp1np1/2nPp3/2P1P1P1/2N1BP2/PP2B2P/R2QK1NR w KQ - 0 10"},
  {"id":"TCEC-B-048","eco":"B94","name":"Sicilian (TCEC S3)","adv":"black","cp":-72,"fen":"r1b1kb1r/1pq2pp1/p2p1n1p/4pN2/4PP2/2N5/PPP1Q1PP/R3KB1R w KQkq - 0 11"},
  {"id":"TCEC-W-049","eco":"B07","name":"Pirc (TCEC S26)","adv":"white","cp":66,"fen":"rnbqk2r/pp2ppb1/2pp1npp/8/3PP2B/2N5/PPPQ1PPP/R3KBNR w KQkq - 0 7"},
  {"id":"TCEC-B-049","eco":"A05","name":"Reti (TCEC S3)","adv":"black","cp":-92,"fen":"r2qr1k1/pp1nppbp/2p2np1/3p4/2P5/1P1P1bPP/PB1NPPB1/R2Q1RK1 w - - 0 11"},
  {"id":"TCEC-W-050","eco":"E87","name":"King's Indian (TCEC S26)","adv":"white","cp":122,"fen":"rnbq1rk1/pp3pbp/3p2p1/2pPp2n/2P1P3/2NBBP2/PP4PP/R2QK1NR w KQ - 0 9"},
  {"id":"TCEC-B-050","eco":"B50","name":"Sicilian (TCEC S3)","adv":"black","cp":-75,"fen":"r2qk2r/pp2bppp/2n1pnb1/2pp4/4P1P1/2PP1N1P/PPBNQP2/R1B1K2R w KQkq - 0 11"},
  {"id":"TCEC-W-051","eco":"A21","name":"English opening (TCEC S26)","adv":"white","cp":99,"fen":"rn1qkb1r/pp4pp/2ppbn2/4pp2/2P2P2/2NP2P1/PP2P1BP/R1BQK1NR w KQkq - 0 7"},
  {"id":"TCEC-B-051","eco":"E47","name":"Nimzo-Indian (TCEC S20)","adv":"black","cp":-114,"fen":"rn1q1rk1/pbp2p1p/1p2pPp1/6B1/1bpP2Q1/2N5/PPB2P1P/2KR2N1 w - - 0 13"},
  {"id":"TCEC-W-052","eco":"E71","name":"King's Indian (TCEC S26)","adv":"white","cp":87,"fen":"r2q1rk1/1p3pbp/n1bp1np1/p3p1P1/2P1P3/2N1B1NP/PP3P2/R2QKB1R b KQ - 0 12"},
  {"id":"TCEC-B-052","eco":"C37","name":"KGA (TCEC S24)","adv":"black","cp":-108,"fen":"r1bqkbnr/pppp1p1p/2n5/6p1/2B1Pp2/5N2/PPPP2PP/RNBQK2R w KQkq - 0 5"},
  {"id":"TCEC-W-053","eco":"A53","name":"Old Indian defence (TCEC S26)","adv":"white","cp":102,"fen":"r1bqkb1r/pppn1p1p/3p1np1/4p3/2PPP3/2N5/PP2NPPP/R1BQKB1R w KQkq - 0 6"},
  {"id":"TCEC-B-053","eco":"A03","name":"Bird's opening (TCEC S17)","adv":"black","cp":-83,"fen":"r1bq1rk1/pp2ppbp/2n2np1/2p5/3p1P2/2PP1NP1/PP2P1BP/RNB1QRK1 w - - 0 9"},
  {"id":"TCEC-W-054","eco":"A02","name":"Bird's opening (TCEC S26)","adv":"white","cp":107,"fen":"rnbq1rk1/ppppp2n/8/b4ppp/B4PPP/8/PPPPP2N/RNBQ1RK1 w - - 0 11"},
  {"id":"TCEC-B-054","eco":"B20","name":"Sicilian (TCEC S17)","adv":"black","cp":-99,"fen":"rnb1kbnr/pp2pppp/8/3q4/1p6/P7/2PP1PPP/RNBQKBNR w KQkq - 0 5"},
  {"id":"TCEC-W-055","eco":"A00","name":"Gedult's opening (TCEC S26)","adv":"white","cp":70,"fen":"rn1q2nr/ppp1p1bp/3p1pbk/6p1/6P1/3P1PBK/PPP1P1BP/RN1Q2NR w - - 0 10"},
  {"id":"TCEC-B-055","eco":"C51","name":"Evans gambit (TCEC S12)","adv":"black","cp":-65,"fen":"r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/2P2N2/P2P1PPP/RNBQK2R w KQkq - 0 6"},
  {"id":"TCEC-W-056","eco":"E91","name":"King's Indian (TCEC S26)","adv":"white","cp":67,"fen":"r1bq1rk1/pp2ppbp/2np1np1/2p5/2PPP3/2N2N2/PP2BPPP/R1BQ1RK1 w - - 0 8"},
  {"id":"TCEC-B-056","eco":"E76","name":"King's Indian (TCEC S23)","adv":"black","cp":-108,"fen":"rnbq1rk1/pp4bp/3ppnp1/2p5/2P1PPP1/2N5/PP2B2P/R1BQK1NR b KQ - 0 9"},
  {"id":"TCEC-W-057","eco":"E60","name":"King's Indian defence (TCEC S25)","adv":"white","cp":79,"fen":"r1bq1rk1/pp1pppbp/n4np1/2P5/2P1P3/2N2P2/PP4PP/R1BQKBNR w KQ - 0 7"},
  {"id":"TCEC-B-057","eco":"C37","name":"KGA (TCEC S21)","adv":"black","cp":-65,"fen":"rnbqkbnr/pppp1p1p/8/8/2B1Ppp1/5N2/PPPP2PP/RNBQ1RK1 b kq - 0 5"},
  {"id":"TCEC-W-058","eco":"B08","name":"Pirc (TCEC S25)","adv":"white","cp":106,"fen":"rn1q1rk1/1bp1ppbp/p2p1npB/1p6/3PP3/2NB1N2/PPPQ1PPP/R3K2R w KQ - 0 9"},
  {"id":"TCEC-B-058","eco":"C65","name":"Ruy Lopez (TCEC S20)","adv":"black","cp":-116,"fen":"r2qk2r/ppp2ppp/2p5/2b1p3/4P1b1/3P1N2/PPP2P2/RNBQ1RK1 w kq - 0 10"},
  {"id":"TCEC-W-059","eco":"B93","name":"Sicilian (TCEC S25)","adv":"white","cp":72,"fen":"rnb2rk1/2q1ppbp/pp1p1np1/8/P2NPP2/2N5/1PP1B1PP/R1BQ1R1K w - - 0 11"},
  {"id":"TCEC-B-059","eco":"C29","name":"Vienna gambit, Steinitz variation (TCEC S25)","adv":"black","cp":-105,"fen":"rnbqkb1r/ppp2ppp/5n2/3pp3/4PP2/2NP4/PPP3PP/R1BQKBNR b KQkq - 0 4"},
  {"id":"TCEC-W-060","eco":"E63","name":"King's Indian (TCEC S25)","adv":"white","cp":76,"fen":"1r1q1rk1/1pp1ppbp/p1np1np1/5b2/2PP4/2N1PNP1/PP2QPBP/R1B2RK1 w - - 0 10"},
  {"id":"TCEC-B-060","eco":"C15","name":"French (TCEC S25)","adv":"black","cp":-113,"fen":"rnbqk1nr/ppp2ppp/4p3/8/3Pp3/P1P2P2/2P3PP/R1BQKBNR b KQkq - 0 6"},
  {"id":"TCEC-W-061","eco":"A37","name":"English (TCEC S25)","adv":"white","cp":84,"fen":"r4rk1/p2qppbp/1pnp1np1/2p2b2/1PP5/P1NP1NP1/4PPBP/1RBQ1RK1 w - - 0 11"},
  {"id":"TCEC-B-061","eco":"C42","name":"Petrov's defence (TCEC S25)","adv":"black","cp":-83,"fen":"r1bqkb1r/ppp2ppp/2n2n2/4p3/4P3/5NP1/PPPN1P1P/R1BQKB1R b KQkq - 0 6"},
  {"id":"TCEC-W-062","eco":"E71","name":"King's Indian (TCEC S25)","adv":"white","cp":105,"fen":"r1bqr1k1/ppp2pbp/n2ppnp1/3P4/2P1P3/P1NBBN1P/1P3PP1/R2QK2R w KQ - 0 11"},
  {"id":"TCEC-B-062","eco":"D80","name":"Gruenfeld (TCEC S25)","adv":"black","cp":-89,"fen":"rnbqkb1r/ppp1pp1p/5np1/3p4/2PP2P1/2N5/PP2PP1P/R1BQKBNR b KQkq - 0 4"},
  {"id":"TCEC-W-063","eco":"C96","name":"Ruy Lopez (TCEC S25)","adv":"white","cp":124,"fen":"r4rk1/1bq1bppp/p2p1n2/nppPp3/4P3/2P2N1P/PPB2PP1/RNBQR1K1 w - - 0 13"},
  {"id":"TCEC-B-063","eco":"C53","name":"Giuoco Piano (TCEC S15)","adv":"black","cp":-100,"fen":"r1bqk2r/ppp2ppp/2n2n2/2bpP3/2Bp4/2P2N2/PP3PPP/RNBQK2R w KQkq d6 0 7"},
  {"id":"TCEC-W-064","eco":"C33","name":"KGA (TCEC S25)","adv":"white","cp":96,"fen":"rnbq1rk1/ppp2ppp/3b4/3N4/4Pp2/5N2/PPPP2PP/R1BQ1RK1 w - - 0 9"},
  {"id":"TCEC-B-064","eco":"B22","name":"Sicilian (TCEC S14)","adv":"black","cp":-70,"fen":"r1bqkb1r/pp1ppppp/1nn5/4P3/2Bp4/2P2N2/PP3PPP/RNBQK2R w KQkq - 0 7"},
  {"id":"TCEC-W-065","eco":"B22","name":"Sicilian (TCEC S25)","adv":"white","cp":71,"fen":"r1b1kb1r/pp2pppp/1nnq4/8/8/1BPp1N2/PP3PPP/RNBQ1RK1 w kq - 0 10"},
  {"id":"TCEC-B-065","eco":"B23","name":"Sicilian (TCEC S26)","adv":"black","cp":-88,"fen":"r1bqk2r/pp2npbp/2nPp1p1/2p5/2B2P2/2N2N2/PPPP2PP/R1BQ1RK1 b kq - 0 8"},
  {"id":"TCEC-W-066","eco":"A60","name":"Benoni defence (TCEC S25)","adv":"white","cp":66,"fen":"rnbqkb1r/pp1p1ppp/4pn2/2pP4/2P5/8/PP2PPPP/RNBQKBNR w - - 0 6"},
  {"id":"TCEC-B-066","eco":"C23","name":"Bishop's opening (TCEC S21)","adv":"black","cp":-82,"fen":"rnbqk1nr/pppp1ppp/8/8/2BPP2b/5N2/P1P4p/RNBQ1R1K b kq - 0 9"},
  {"id":"TCEC-W-067","eco":"B15","name":"Caro-Kann defence (TCEC S25)","adv":"white","cp":111,"fen":"rnbqkbnr/pp2ppp1/2p4p/8/4N3/3B1N2/PPP2PPP/R1BQK2R w KQkq - 0 7"},
  {"id":"TCEC-B-067","eco":"C46","name":"Four knights game (TCEC S16)","adv":"black","cp":-68,"fen":"r3kb1r/pppbqppp/2n5/8/3ppP1N/6P1/PPPP3P/RNBQKB1R w KQkq - 0 10"},
  {"id":"TCEC-W-068","eco":"D90","name":"Gruenfeld (TCEC S25)","adv":"white","cp":100,"fen":"rnbqk2r/ppp1ppb1/1n4pp/6B1/3P4/2N1PN2/PP3PPP/R2QKB1R w KQkq - 0 8"},
  {"id":"TCEC-B-068","eco":"A02","name":"Bird (TCEC S16)","adv":"black","cp":-108,"fen":"rnb1kb1r/ppp1qp1p/3p3n/4P3/2B1P3/5Q2/PPPP2PP/RNB2RK1 w kq - 0 8"},
  {"id":"TCEC-W-069","eco":"A47","name":"Queen's Indian defence (TCEC S25)","adv":"white","cp":112,"fen":"rn1q1rk1/pbpp1pbp/1p2pnp1/8/2PPP3/P1N2N2/1PQ2PPP/R1B1KB1R w KQ - 0 8"},
  {"id":"TCEC-B-069","eco":"C46","name":"Four knights (TCEC S16)","adv":"black","cp":-90,"fen":"r1bqkb1r/pppp1ppp/5n2/4n3/4P3/2N5/PPPP1PPP/R1BQKB1R w KQkq - 0 5"},
  {"id":"TCEC-W-070","eco":"E83","name":"King's Indian (TCEC S25)","adv":"white","cp":87,"fen":"1rbqr1k1/2p1ppbp/p1np1np1/1p6/2PPP1P1/2N1BP2/PP1QN2P/2KR1B1R w - - 0 11"},
  {"id":"TCEC-B-070","eco":"A80","name":"Dutch (TCEC S16)","adv":"black","cp":-119,"fen":"rnbq1rk1/pp2b1pp/4pn2/3pNpB1/2pP4/2N1P3/PPPQ1PPP/2KR1B1R w - - 0 9"},
  {"id":"TCEC-W-071","eco":"A05","name":"Reti opening (TCEC S25)","adv":"white","cp":69,"fen":"rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQq - 0 5"},
  {"id":"TCEC-B-071","eco":"A09","name":"Reti (TCEC S26)","adv":"black","cp":-103,"fen":"rnbqk1nr/ppp1ppbp/8/8/1PPp2p1/3P4/PB1NPPPP/RN1QKB1R b KQkq - 0 6"},
  {"id":"TCEC-W-072","eco":"C98","name":"Ruy Lopez (TCEC S25)","adv":"white","cp":68,"fen":"r1b2rk1/2q1bppp/p1np1n2/1pp1p3/3PP3/2P2N1P/PPBN1PP1/R1BQR1K1 w - - 0 13"},
  {"id":"TCEC-B-072","eco":"C26","name":"Vienna (TCEC S26)","adv":"black","cp":-116,"fen":"rnbqk2r/pppp1ppp/8/2b1p3/2B1P1n1/P1N2N2/1PPPK1PP/R1BQ3R w kq - 0 7"},
  {"id":"TCEC-W-073","eco":"E01","name":"Catalan (TCEC S25)","adv":"white","cp":119,"fen":"rn1q1rk1/p4ppp/bpp1pn2/3p4/2PP4/5NP1/PPQNPPBP/R4RK1 w - - 0 10"},
  {"id":"TCEC-B-073","eco":"C33","name":"KGA (TCEC S25)","adv":"black","cp":-120,"fen":"rn2kbnr/ppp2ppp/3pb3/8/2B1Pp1q/2N5/PPPPQ1PP/R1B2KNR b kq - 0 6"},
  {"id":"TCEC-W-074","eco":"C43","name":"Petrov (TCEC S24)","adv":"white","cp":109,"fen":"r1bqkb1r/pppp1ppp/2n5/4P3/4n3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 5"},
  {"id":"TCEC-B-074","eco":"A05","name":"Reti opening (TCEC S26)","adv":"black","cp":-94,"fen":"rnbq1rk1/pppp1ppp/5n2/2b1p3/2B1P3/2NP4/PPP2PP1/R1BQK1NR w KQ - 0 11"},
  {"id":"TCEC-W-075","eco":"B04","name":"Alekhine's defence (TCEC S24)","adv":"white","cp":99,"fen":"rnbqkb1r/ppp2ppp/3pp3/3nP3/3P4/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 5"},
  {"id":"TCEC-B-075","eco":"C34","name":"KGA (TCEC S25)","adv":"black","cp":-116,"fen":"rnbqkbnr/ppp2p2/3p3p/6p1/2BPPp2/5NP1/PPP4P/RNBQK2R b KQkq - 0 6"},
  {"id":"TCEC-W-076","eco":"B80","name":"Sicilian (TCEC S24)","adv":"white","cp":80,"fen":"rnbqk2r/1p2bppp/p2ppn2/8/3NP3/2N1BQ2/PPP2PPP/R3KB1R w KQkq - 0 8"},
  {"id":"TCEC-B-076","eco":"C30","name":"KGD (TCEC S25)","adv":"black","cp":-83,"fen":"r1bqk2r/ppp2ppp/2np1n2/2b1p3/2B1PP2/2PP1N2/PP4PP/RNBQK2R b KQkq - 0 6"},
  {"id":"TCEC-W-077","eco":"C22","name":"Centre game (TCEC S24)","adv":"white","cp":108,"fen":"r1bqk1nr/p1pp1ppp/1pn5/2b5/4P3/2N1Q3/PPP2PPP/R1B1KBNR w KQkq - 0 6"},
  {"id":"TCEC-B-077","eco":"B23","name":"Sicilian (TCEC S25)","adv":"black","cp":-99,"fen":"r1bqkb1r/pp2nppp/2n1p3/2ppP3/5P2/2N2NP1/PPPP3P/R1BQKB1R b KQkq - 0 6"},
  {"id":"TCEC-W-078","eco":"C02","name":"French (TCEC S24)","adv":"white","cp":76,"fen":"r2qkbnr/pp1b1ppp/4p3/3pP3/1n1P4/3B1N2/PP3PPP/RNBQK2R w KQkq - 0 8"},
  {"id":"TCEC-B-078","eco":"B12","name":"Caro-Kann (TCEC S24)","adv":"black","cp":-115,"fen":"rn2kbnr/pp2ppp1/2p5/3pPbBp/6qP/2NB1N2/PPP2PP1/R2QK2R b KQkq - 0 8"},
  {"id":"TCEC-W-079","eco":"A54","name":"Old Indian (TCEC S24)","adv":"white","cp":114,"fen":"r1bqkb1r/ppp1nppp/3p1n2/3Pp3/2P5/2N1P3/PP3PPP/R1BQKBNR w KQkq - 0 6"},
  {"id":"TCEC-B-079","eco":"C38","name":"KGA (TCEC S24)","adv":"black","cp":-80,"fen":"rnbqk1nr/pppp1pbp/8/6p1/2B1Pp1P/5N2/PPPP2P1/RNBQK2R b KQkq - 0 5"},
  {"id":"TCEC-W-080","eco":"C44","name":"Scotch gambit (TCEC S24)","adv":"white","cp":83,"fen":"r1bqk1nr/pppp1pp1/2n4p/2b5/2BpP3/5N2/PPP2PPP/RNBQ1RK1 w kq - 0 6"},
  {"id":"TCEC-B-080","eco":"C53","name":"Giuoco Piano (TCEC S23)","adv":"black","cp":-100,"fen":"r1bqk2r/pppp1ppp/8/2b1P3/2Bn2n1/5N2/PP3PPP/RNBQK2R w KQkq - 0 8"},
  {"id":"TCEC-W-081","eco":"B40","name":"Sicilian defence (TCEC S24)","adv":"white","cp":79,"fen":"rnb1kb1r/pp1p1ppp/1q2pn2/8/4P3/1N6/PPP2PPP/RNBQKB1R w KQkq - 0 6"},
  {"id":"TCEC-B-081","eco":"D37","name":"QGD (TCEC S23)","adv":"black","cp":-84,"fen":"r1br2k1/pp3ppp/2n1pn2/qNbp4/2P2B2/P3PN2/1PQ2PPP/2KR1B1R b - - 0 11"},
  {"id":"TCEC-W-082","eco":"E81","name":"King's Indian (TCEC S24)","adv":"white","cp":89,"fen":"rnbq1rk1/pp3pbp/2pp1np1/4p1B1/2PPP3/2N2P2/PP1Q2PP/R3KBNR w KQ - 0 8"},
  {"id":"TCEC-B-082","eco":"C38","name":"KGA (TCEC S22)","adv":"black","cp":-119,"fen":"rnbqk1nr/pppp1pbp/8/6p1/2B1Pp2/5N2/PPPP2PP/RNBQK2R w KQkq - 0 5"},
  {"id":"TCEC-W-083","eco":"C03","name":"French (TCEC S24)","adv":"white","cp":123,"fen":"rnbqk2r/pp1nbppp/4p3/2ppP3/3P4/2PB4/PP1N1PPP/R1BQK1NR w KQkq - 0 7"},
  {"id":"TCEC-B-083","eco":"A06","name":"Reti (TCEC S21)","adv":"black","cp":-122,"fen":"rn1qkb1r/ppp1pppp/5n2/3p4/8/1P3b1P/PBPPPPP1/RN1QKB1R w KQkq - 0 5"},
  {"id":"TCEC-W-084","eco":"A88","name":"Dutch (TCEC S24)","adv":"white","cp":103,"fen":"rnb2rk1/pp4bp/2pp1np1/q3pp2/2PP4/1PN2NP1/PB2PPBP/R2Q1RK1 w - - 0 10"},
  {"id":"TCEC-B-084","eco":"C39","name":"KGA (TCEC S21)","adv":"black","cp":-124,"fen":"rnbqkb1r/pppp1p1p/5n2/6N1/4PppP/8/PPPP2P1/RNBQKB1R w KQkq - 0 6"},
  {"id":"TCEC-W-085","eco":"C15","name":"French (TCEC S24)","adv":"white","cp":81,"fen":"rnbqk2r/ppp2ppp/4p3/3pP3/1b1Pn3/2N5/PPP1NPPP/R1BQKB1R w KQkq - 0 6"},
  {"id":"TCEC-B-085","eco":"D00","name":"Queen's pawn (TCEC S24)","adv":"black","cp":-74,"fen":"r1bqkb1r/pp2pppp/2n2n2/2pp4/3P1P2/2PBP3/PP4PP/RNBQK1NR b KQkq - 0 5"},
  {"id":"TCEC-W-086","eco":"C20","name":"King's pawn game (TCEC S24)","adv":"white","cp":125,"fen":"rnb2b1r/pppp1p1p/4kq1n/4p1p1/4P1P1/7K/PPPP1P1P/RNBQ1BNR w - - 0 7"},
  {"id":"TCEC-B-086","eco":"C33","name":"KGA (TCEC S19)","adv":"black","cp":-70,"fen":"rnb1kbnr/pppp1ppp/8/6q1/4P3/2N5/PPPP3R/R1BQ1BNK b kq - 0 9"},
  {"id":"TCEC-W-087","eco":"B82","name":"Sicilian (TCEC S23)","adv":"white","cp":104,"fen":"r1bqk2r/pp2bppp/2nppn2/8/3NPP2/2N1BQ2/PPP3PP/R3KB1R b KQkq - 0 8"},
  {"id":"TCEC-B-087","eco":"A45","name":"Trompovsky attack (Ruth, Opovcensky opening) (TCEC S19)","adv":"black","cp":-71,"fen":"r1b1kb1r/pp1n1pp1/1q1p1n1p/2pPpP2/4P1P1/2N5/P1PB3P/R2QKBNR w KQkq - 0 10"},
  {"id":"TCEC-W-088","eco":"B81","name":"Sicilian (TCEC S23)","adv":"white","cp":123,"fen":"r1bqkb1r/pp3pp1/2nppn2/7p/3NP1PP/2N5/PPP2P2/R1BQKBR1 w Qkq - 0 9"},
  {"id":"TCEC-B-088","eco":"D20","name":"QGA (TCEC S18)","adv":"black","cp":-88,"fen":"rnbqkbnr/pp3ppp/8/2pp4/2p1P3/2N5/PP3PPP/R1BQKBNR w KQkq - 0 6"},
  {"id":"TCEC-W-089","eco":"E94","name":"King's Indian (TCEC S22)","adv":"white","cp":117,"fen":"rnbqkb1r/pp2pp1p/2pp1np1/8/2PPP3/2N5/PP3PPP/R1BQKBNR w KQkq - 0 5"},
  {"id":"TCEC-B-089","eco":"D24","name":"QGA, Bogolyubov variation (TCEC S17)","adv":"black","cp":-112,"fen":"rnbqkb1r/2p1pppp/p7/1p1nP3/2pP4/2N2N2/PP3PPP/R1BQKB1R w KQkq - 0 7"},
  {"id":"TCEC-W-090","eco":"A43","name":"Old Benoni defence (TCEC S22)","adv":"white","cp":84,"fen":"rnbqkb1r/pp2pp1p/3p1np1/2pP4/4P3/2N5/PPP2PPP/R1BQKBNR w KQkq - 0 5"},
  {"id":"TCEC-B-090","eco":"B21","name":"Sicilian (TCEC S17)","adv":"black","cp":-111,"fen":"r1bqkb1r/pp3pp1/2n1p3/2p1Pn1p/3p1P2/2PP1N2/PPN3PP/R1BQKB1R w KQkq - 0 9"},
  {"id":"TCEC-W-091","eco":"B45","name":"Sicilian (TCEC S22)","adv":"white","cp":78,"fen":"r1bqk1nr/pp1p1ppp/2n1p3/8/1b1NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6"},
  {"id":"TCEC-B-091","eco":"B09","name":"Pirc (TCEC S16)","adv":"black","cp":-119,"fen":"rnbq1rk1/ppp1ppbp/5np1/4p3/3P1P2/2N2N2/PPP3PP/R1BQKB1R w KQ - 0 7"},
  {"id":"TCEC-W-092","eco":"B09","name":"Pirc (TCEC S22)","adv":"white","cp":83,"fen":"rnbqk1nr/ppp1ppbp/3p2p1/8/3PPP2/2N5/PPP3PP/R1BQKBNR b KQkq - 0 4"},
  {"id":"TCEC-B-092","eco":"C00","name":"French (TCEC S16)","adv":"black","cp":-115,"fen":"r2qk2r/p3npbp/bpn1p1p1/2p5/4PP1N/6P1/PPPN2BP/R1BQ1RK1 w kq - 0 11"},
  {"id":"TCEC-W-093","eco":"A56","name":"Benoni defence (TCEC S22)","adv":"white","cp":113,"fen":"rnbqkb1r/3ppppp/p4n2/1ppP4/2P5/2N5/PP2PPPP/R1BQKBNR w KQkq - 0 5"},
  {"id":"TCEC-B-093","eco":"A24","name":"English (TCEC S15)","adv":"black","cp":-93,"fen":"r1bq1rk1/pp1n1pbp/2pp1np1/4p1B1/2P5/2NP2P1/PP1QPPBP/2KR2NR w - - 0 9"},
  {"id":"TCEC-W-094","eco":"B90","name":"Sicilian (TCEC S22)","adv":"white","cp":105,"fen":"2rqkb1r/1p1bpppp/p1np1n2/8/3NP3/2N1BP2/PPPQ2PP/R3KB1R w KQk - 0 9"},
  {"id":"TCEC-B-094","eco":"C24","name":"Bishop's opening (TCEC S11)","adv":"black","cp":-115,"fen":"rnbqk2r/pp2bppp/2p2n2/3p2B1/2BQ4/2N2N2/PPP2PPP/2KR3R w kq - 0 9"},
  {"id":"TCEC-W-095","eco":"E90","name":"King's Indian (TCEC S22)","adv":"white","cp":101,"fen":"rnbqk2r/pp2ppbp/2pp1np1/8/2PPP3/2N2N2/PP3PPP/R1BQKB1R w KQkq - 0 6"},
  {"id":"TCEC-B-095","eco":"C34","name":"KGA (TCEC S11)","adv":"black","cp":-85,"fen":"rnbqkbnr/ppp2p1p/3p4/6p1/3PPp2/5NP1/PPP4P/RNBQKB1R b KQkq - 0 5"},
  {"id":"TCEC-W-096","eco":"C10","name":"French (TCEC S22)","adv":"white","cp":120,"fen":"r1bqkb1r/ppp2ppp/2n1pn2/8/3PN3/5N2/PPP2PPP/R1BQKB1R w KQkq - 0 6"},
  {"id":"TCEC-B-096","eco":"B12","name":"Caro-Kann (TCEC S6)","adv":"black","cp":-80,"fen":"rn1qkb1r/pp2npp1/2p3b1/3pPp1p/3P2P1/2N5/PPP1N2P/R1BQKB1R w KQkq - 0 9"},
  {"id":"TCEC-W-097","eco":"D20","name":"Queen's gambit accepted (TCEC S22)","adv":"white","cp":111,"fen":"r1bqkbnr/ppp1pppp/8/3Pn3/2p5/2N5/PP2PPPP/R1BQKBNR w KQkq - 0 5"},
  {"id":"TCEC-B-097","eco":"A35","name":"English (TCEC S5)","adv":"black","cp":-82,"fen":"r1bqkb1r/pp2pp1p/2np1np1/8/2Pp4/2N2NP1/PP2PPBP/R1BQK2R w KQkq - 0 7"},
  {"id":"TCEC-W-098","eco":"C44","name":"Scotch opening (TCEC S22)","adv":"white","cp":119,"fen":"rnbqkbnr/ppp2ppp/3p4/3Pp3/4P3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 5"},
  {"id":"TCEC-B-098","eco":"E71","name":"King's Indian (TCEC S5)","adv":"black","cp":-84,"fen":"rnbq1rk1/pp2ppbp/3p1np1/2p3B1/2PPP3/2N4P/PP3PP1/R2QKBNR w KQ - 0 7"},
  {"id":"TCEC-W-099","eco":"C26","name":"Vienna (TCEC S22)","adv":"white","cp":116,"fen":"r1bqkb1r/ppp2ppp/2np1n2/8/3PPp2/2N2N2/PPP3PP/R1BQKB1R w KQkq - 0 6"},
  {"id":"TCEC-B-099","eco":"C67","name":"Ruy Lopez (TCEC S5)","adv":"black","cp":-91,"fen":"r1bqkb1r/ppp2ppp/2pn4/4p3/3P4/5N2/PPP2PPP/RNBQ1RK1 w kq - 0 7"},
  {"id":"TCEC-W-100","eco":"E40","name":"Nimzo-Indian (TCEC S22)","adv":"white","cp":92,"fen":"r1bqk2r/pppp1ppp/2n1pn2/8/1bPP4/2N1P3/PP3PPP/R1BQKBNR w KQkq - 0 5"},
  {"id":"TCEC-B-100","eco":"A09","name":"Reti (TCEC S4)","adv":"black","cp":-93,"fen":"rnbqkb1r/1p2n1pp/2p2p2/2P1p3/1pBp4/4PN2/P2P1PPP/RNBQ1RK1 w kq - 0 9"},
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

function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const r = Math.max(0, Math.min(0.999999, Number(rng()) || 0));
    const j = Math.floor(r * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a strict 50/50 interleaved sequence of `pairCount` distinct TCEC openings
 * (W+, B+, W+, B+, ...) for a paired tournament (each opening played twice with swapped colors).
 * Every even pairCount (4, 20, 40, 60, 100, 200 games) has an exact 50% White+ / 50% Black+ balance.
 */
export function pickTcecOpeningSequence(pairCount, rng = Math.random) {
  const n = Math.max(1, Math.min(TCEC_OPENINGS.length, Math.floor(Number(pairCount) || 1)));
  const whitePool = shuffleInPlace(TCEC_OPENINGS.filter((o) => o.adv === 'white'), rng);
  const blackPool = shuffleInPlace(TCEC_OPENINGS.filter((o) => o.adv === 'black'), rng);
  const out = [];
  let wi = 0;
  let bi = 0;
  for (let k = 0; k < n; k++) {
    const wantWhite = (k % 2 === 0);
    if (wantWhite && wi < whitePool.length) {
      out.push(whitePool[wi++]);
    } else if (!wantWhite && bi < blackPool.length) {
      out.push(blackPool[bi++]);
    } else if (wi < whitePool.length) {
      out.push(whitePool[wi++]);
    } else if (bi < blackPool.length) {
      out.push(blackPool[bi++]);
    }
  }
  return out;
}
