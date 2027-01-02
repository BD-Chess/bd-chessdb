/* Generated from tools/chess-pwa/sw-runtime.js. LAB only. */
'use strict';
const RELEASE = "lab-d024d911b3a1c858";
const PREFIX = "chessbest-chess-lab-";
const ASSETS = [
  "8zc-about.html",
  "8zc-help.html",
  "8zc-pgn.html",
  "8zc-why.html",
  "Games/AnandV_Selected.pgn",
  "Games/AronianL_Selected.pgn",
  "Games/CapablancaJ_Selected.pgn",
  "Games/CarlsenM_Selected.pgn",
  "Games/CaruanaF_Selected.pgn",
  "Games/ChessBest_Top_Picks.pgn",
  "Games/ChessBest_Top_Picks_TCEC.LICENSE.md",
  "Games/ChessBest_Top_Picks_TCEC.pgn",
  "Games/Chess_Openings_Top_Lines.pgn",
  "Games/DingL_Selected.pgn",
  "Games/FIDE_WCC_2026.pgn",
  "Games/FirouzjaA_Selected.pgn",
  "Games/FischerB_Selected.pgn",
  "Games/GukeshD_Selected.pgn",
  "Games/KasparovG_Selected.pgn",
  "Games/KramnikV_Selected.pgn",
  "Games/LaskerE_Selected.pgn",
  "Games/NakamuraH_Selected.pgn",
  "Games/NepomniachtchiI_Selected.pgn",
  "Games/Openings/8zC-book_dcc.pgn",
  "Games/Openings/8zC-endeval.pgn",
  "Games/Openings/8zC-raw.pgn",
  "Games/PolgarJ_Selected.pgn",
  "Games/Stockfish_Selected.pgn",
  "Games/TCEC/TCEC_Season_27_-_Superfinal_97_clean.pgn",
  "Games/TCEC/TCEC_Season_27_-_Superfinal_97_opt.pgn",
  "Games/TCEC/TCEC_Season_27_-_Superfinal_97_org.pgn",
  "Games/TCEC/TCEC_SuFi_Gane_Collection.pgn",
  "Games/TCEC_Cup14_SF_vs_Lc0_2024.pgn",
  "Games/TCEC_Cup14_WhiteWins_2024.pgn",
  "Games/TCEC_Season27_BlackWins_2022.pgn",
  "Games/TCEC_Season27_WhiteWins_2022.pgn",
  "Games/TCEC_SuFi_and_Stockfish.pgn",
  "Games/TopLines/8zC-book_dcc_flat.pgn",
  "Games/TopLines/8zC-book_endeval_flat.pgn",
  "Games/TopLines/8zC-book_raw_flat.pgn",
  "Games/TopLines/Nf3_top_26_moves.pgn",
  "Games/TopLines/c4_top_43_moves.pgn",
  "Games/TopLines/d4_top_22_moves.pgn",
  "Games/TopLines/d4_top_27_moves.pgn",
  "Games/TopLines/e4_top_62_moves.pgn",
  "Games/Various_Games.pgn",
  "config/bots.json",
  "config/coach.json",
  "config/dreev-kasparov-cdb-trained-20261204.json",
  "config/dreev-kasparov-review.json",
  "config/review-capablanca-lasker-havana-1921-45-kf8.json",
  "config/review-carlsen-aronian-london-2012-50-g6.json",
  "config/review-carlsen-firouzja-2024-37-nf8.json",
  "config/review-cup14_1_5_47_qb8.json",
  "config/review-gukesh-carlsen-norway-2025-44-f6.json",
  "config/review-gukesh-ding-wch-2024-28-qc8.json",
  "config/review-kasparov-svidler-2004-47-kd6.json",
  "config/review-leko-kramnik-linares-2004-32-rad7.json",
  "config/review-su_fi_97_49_rba1.json",
  "config/wcc2026-game1-cdb-trained-20261208.json",
  "config/wcc2026-game10-cdb-trained-20261208.json",
  "config/wcc2026-game11-cdb-trained-20261207.json",
  "config/wcc2026-game12-cdb-trained-20261208.json",
  "config/wcc2026-game13-cdb-trained-20261208.json",
  "config/wcc2026-game2-cdb-trained-20261208.json",
  "config/wcc2026-game3-cdb-trained-20261208.json",
  "config/wcc2026-game4-cdb-trained-20261208.json",
  "config/wcc2026-game5-cdb-trained-20261206.json",
  "config/wcc2026-game6-cdb-trained-20261206.json",
  "config/wcc2026-game7-cdb-trained-20261208.json",
  "config/wcc2026-game8-cdb-trained-20261208.json",
  "config/wcc2026-game9-cdb-trained-20261208.json",
  "css/8zc-dcc-visualizer.css",
  "css/8zc-deep.css",
  "css/8zc-image-fen.css",
  "css/8zc-research.css",
  "css/8zc-review.css",
  "css/8zc-study.css",
  "css/8zc-styles.css",
  "css/8zc-tournament.css",
  "css/app-mobile.css",
  "css/chessboard-1.0.0.min.css",
  "css/engine-storage.css",
  "facts.html",
  "games-info.html",
  "icons/ChessBest.ico",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "img/chesspieces/wikipedia/bB.png",
  "img/chesspieces/wikipedia/bK.png",
  "img/chesspieces/wikipedia/bN.png",
  "img/chesspieces/wikipedia/bP.png",
  "img/chesspieces/wikipedia/bQ.png",
  "img/chesspieces/wikipedia/bR.png",
  "img/chesspieces/wikipedia/wB.png",
  "img/chesspieces/wikipedia/wK.png",
  "img/chesspieces/wikipedia/wN.png",
  "img/chesspieces/wikipedia/wP.png",
  "img/chesspieces/wikipedia/wQ.png",
  "img/chesspieces/wikipedia/wR.png",
  "index.html",
  "js/8zc-adaptive-arbitration.js",
  "js/8zc-analysis-activity.js",
  "js/8zc-analysis-controls.js",
  "js/8zc-analysis-session.js",
  "js/8zc-benchmark.js",
  "js/8zc-cdb-start.js",
  "js/8zc-cdb-wdl-calibration.js",
  "js/8zc-data-core.js",
  "js/8zc-data-ui.js",
  "js/8zc-data.js",
  "js/8zc-dcc-core.js",
  "js/8zc-dcc-visualizer.js",
  "js/8zc-deep-engine.js",
  "js/8zc-deep-ui.js",
  "js/8zc-empirical-arena.js",
  "js/8zc-engine-assets-manifest.js",
  "js/8zc-engine-assets-sw.js",
  "js/8zc-engine-assets.js",
  "js/8zc-engine-cards.js",
  "js/8zc-engine-memory.js",
  "js/8zc-engine-registry.js",
  "js/8zc-engine-storage-ui.js",
  "js/8zc-eval-bar.js",
  "js/8zc-evidence-mentor.js",
  "js/8zc-evidence.js",
  "js/8zc-game-stats-evidence.js",
  "js/8zc-game-stats-score.js",
  "js/8zc-game-stats-ui.js",
  "js/8zc-gemini.js",
  "js/8zc-image-fen-core.js",
  "js/8zc-image-fen-ui.js",
  "js/8zc-interface.js",
  "js/8zc-lab-layout.js",
  "js/8zc-lab-shadow-drawer.js",
  "js/8zc-lab-storage.js",
  "js/8zc-language.js",
  "js/8zc-mentor-arbitration-bridge.js",
  "js/8zc-mentor-calibration-fusion.js",
  "js/8zc-new-ui.js",
  "js/8zc-regression-gate.js",
  "js/8zc-research-ui.js",
  "js/8zc-review-core.js",
  "js/8zc-review-presentation.js",
  "js/8zc-review-registry.js",
  "js/8zc-review-ui.js",
  "js/8zc-sf-provider.js",
  "js/8zc-sha256.js",
  "js/8zc-shadow-arbitration.js",
  "js/8zc-shadow-calibration-evaluator.js",
  "js/8zc-shadow-session-orchestrator.js",
  "js/8zc-shadow-telemetry-collector.js",
  "js/8zc-sim-core.js",
  "js/8zc-sim-runner.js",
  "js/8zc-sim-store.js",
  "js/8zc-study-core.js",
  "js/8zc-study-store.js",
  "js/8zc-study-ui.js",
  "js/8zc-time-core.js",
  "js/8zc-tournament-core.js",
  "js/8zc-tournament-ui.js",
  "js/8zc-utils.js",
  "js/8zc-workspace.js",
  "js/app-mobile.js",
  "js/boardManager.js",
  "js/chess.min.js",
  "js/chessboard-1.0.0.min.js",
  "js/evalOverlay.js",
  "js/gameLoader.js",
  "js/init.js",
  "js/jquery-3.6.0.min.js",
  "js/pgnIO.js",
  "js/state.js",
  "js/uiSettings.js",
  "manifest.webmanifest",
  "pwa.js",
  "research/benchmark-fixtures.json",
  "vendor/stockfish/stockfish-18-lite-single.js",
  "vendor/stockfish/stockfish-18-lite-single.wasm"
];
const ASSET_HASHES = {"8zc-about.html": "f2b6dedf07df942e727c173c6ca9e3b6ff0f7420c913e68f3825c02f363cf1b6", "8zc-help.html": "5a344b2314bf222e841d73feb0da1b0449874f8810781c907f62016fbe04e240", "8zc-pgn.html": "e1e70e06b2d2d895edb0688ac67e279b1e31f74942298419a031db29ae61f531", "8zc-why.html": "7f516ab26f1a9c3d42e6d082670c64a0202131da273fa604b73feedcaf247702", "Games/AnandV_Selected.pgn": "3a6688eb08b16e83c50b138a3a4ef55fcc02d5721c25f082ee6bd22dc4ea74bf", "Games/AronianL_Selected.pgn": "8a8ec1d78c6fc78145b4c1fbf2b93bafda4ced874b65aad463b102810ebd61ac", "Games/CapablancaJ_Selected.pgn": "42180169831622c35123cd3782668ea3ae4cfa8fafa945755a4ff2c6183fe439", "Games/CarlsenM_Selected.pgn": "e748556297ba1af0baa2b0d9f900a37683f55e9399d36d8d9a8c2ded73cdd65d", "Games/CaruanaF_Selected.pgn": "df8148fc722a3ce3824d24f921e427ca098e089e71be039f1de1d5c2dbe77e5f", "Games/ChessBest_Top_Picks.pgn": "7f8573e21058adaa01c0741ede976d6c9ccc9fa60c2968b53cee481534328fba", "Games/ChessBest_Top_Picks_TCEC.LICENSE.md": "9c26224193da9be6e9d53df8b11836ca542d0ba7344cf558b51486c3784d90dc", "Games/ChessBest_Top_Picks_TCEC.pgn": "7face4c91e721f9582da50106c327038afdb16eebd06e7f7f68076b57ab8a139", "Games/Chess_Openings_Top_Lines.pgn": "24162bf3dabef752996b3a6358da5416f93adc48b5b5e7353242a4771d2e420c", "Games/DingL_Selected.pgn": "852ca478708924472ea34ba0606a04c26248fc634342612e5a99ca791d93ddc3", "Games/FIDE_WCC_2026.pgn": "945d6caa234895ef2a7a78453021d82c5e53f4ef64cd6a6bacd657a0d8e0f1fe", "Games/FirouzjaA_Selected.pgn": "bab6873016bf780905184830a320b3faabdb6e7ee5cd160f9abcd83f015d09fa", "Games/FischerB_Selected.pgn": "5ec54ee3aa4ca6c3ca4c77f5ad46a5e21805e6b38ca07c6c92bcb8c0ecdd4101", "Games/GukeshD_Selected.pgn": "ef04652610f75ca7a5baf721fe22431a79b7eb59b0c5cd2533ade8262bc88781", "Games/KasparovG_Selected.pgn": "96138934231a82c237e3ea4ad0fdbbb5235e059fd96fcdbc90d727262de94286", "Games/KramnikV_Selected.pgn": "53f9b867e25966b69f43d8739ebce8e07242535cc42188e0b4bed05003ff0be5", "Games/LaskerE_Selected.pgn": "91c29c3e0895083720190de778ee66bfd931cfb5f323dba1df77768c4e2d24fd", "Games/NakamuraH_Selected.pgn": "baae91e9a970ef76f3cc443d05eb732f91cd36c782a0941963b8aef298d70cb0", "Games/NepomniachtchiI_Selected.pgn": "153e38f6126025dd11f4e4f87f71969105fa0dc9a0d491cfbe6c309b45c77323", "Games/Openings/8zC-book_dcc.pgn": "99ccd33025ecf30297faaf698c01d9ea9a5b63184987be4aeb127b8d5d128cf9", "Games/Openings/8zC-endeval.pgn": "dac796e9398f0904da69d6a747551a0b967d769c332f061ed21272d88ada637a", "Games/Openings/8zC-raw.pgn": "1717732025a34e76a8a42613168049d366f77f2f02005ec7332ebc5bf10b5876", "Games/PolgarJ_Selected.pgn": "ee9ca803c9378738e1d0749d43e773a2c02a2f46efd5d5cedffc761aafd016a1", "Games/Stockfish_Selected.pgn": "293b4eb862224c47aa3b104451962e8e4743c8e29a6a213bab18665d80c2cf6b", "Games/TCEC/TCEC_Season_27_-_Superfinal_97_clean.pgn": "e67f7ca5e86ab9ef1f367291ce7a258ca5ebc6bf04225fea42a32d84d38a5438", "Games/TCEC/TCEC_Season_27_-_Superfinal_97_opt.pgn": "f010530fcc0f46fa8c90233bb41a28fb4b2ba508b1afc61b66feed7bb7f58b81", "Games/TCEC/TCEC_Season_27_-_Superfinal_97_org.pgn": "5d6c7a601dd6f7c5d7ccb6a586affafacd3bd50d3aefe55db907bd0765d0cb66", "Games/TCEC/TCEC_SuFi_Gane_Collection.pgn": "fd4a5f4ec162fa8dd456e20119cb886e17c293f6e1829214e2b071702c2026a0", "Games/TCEC_Cup14_SF_vs_Lc0_2024.pgn": "7f58b6dc49de7f3e3d1a6c206a5b516e5fcf77ec399fa0520d3507e5466bf00f", "Games/TCEC_Cup14_WhiteWins_2024.pgn": "98059d0bcd201b76c29c5f792064d06cd64862255d120fae7e410d123c7df3ad", "Games/TCEC_Season27_BlackWins_2022.pgn": "ca36e6f0f364c2c4ac8289729d0a9d5beccadcef851f4e24afe4a800cc6e34be", "Games/TCEC_Season27_WhiteWins_2022.pgn": "8ecbf008f1daa6ce5e024c8a876d1464b47ee2532a4687eba15752bb5360a585", "Games/TCEC_SuFi_and_Stockfish.pgn": "033c57f80f04ced02ccc517c48f52b54da092f2c5ca9c614c4083030c3cb6c72", "Games/TopLines/8zC-book_dcc_flat.pgn": "5d00d9dd321d97f720650045b3517dae070eea7b4d64329912b19b290950e42b", "Games/TopLines/8zC-book_endeval_flat.pgn": "66be7991d4c95cd0cf9d745e80441265e6b2daeb68e18bae4842d6dba0b9535f", "Games/TopLines/8zC-book_raw_flat.pgn": "dc49eaf696986df9764a6ac159168df5b44d5aa8e26bf81f02de3ae4877878bb", "Games/TopLines/Nf3_top_26_moves.pgn": "931ac19506bb2bd2300fd1218eccf88164fcebf61dbfef66e4a94160c472fb0e", "Games/TopLines/c4_top_43_moves.pgn": "af0a391cd6675873d599db729967b1d9da1fe86eaa321e787ad43d0a8f833498", "Games/TopLines/d4_top_22_moves.pgn": "22526fc4d3b1ca6a96d71de501a23c73ecd8e4893b390cfb8bbe6ee3e2f9b3eb", "Games/TopLines/d4_top_27_moves.pgn": "b2c23cfb657b4f95ba29c64555fa834e6ae8d7b7be9804d6773cbb4016358c3f", "Games/TopLines/e4_top_62_moves.pgn": "58a433dee6dc5a56600a289336a7e1a96f0c353e8035bd9b8547d4936bad30d7", "Games/Various_Games.pgn": "a3d40bdb9f76ca25ca1f3c83c81761229399ea2edbed17798482f48ab10f270b", "config/bots.json": "ab89125f8decb5cc2dccc884c27d724c901289bf3df8277049a9c32b4bb39d9d", "config/coach.json": "9ffed95cdcc9098db453d76aaa451e14ed202af72b4a12c653e7e9266949e5b9", "config/dreev-kasparov-cdb-trained-20261204.json": "d5936e43d723fae812f5af0f23fa13802dedd6a24ff4694c358a30e29bff27b6", "config/dreev-kasparov-review.json": "31cf4d3f88ceb5713ec87f2d35013014ccbdb9392f6643d83779cf15df5ad1a8", "config/review-capablanca-lasker-havana-1921-45-kf8.json": "6895bb92afe110d07a9814a1e6ed9e0add6e7793796f03de0ff9b7379b7f57ad", "config/review-carlsen-aronian-london-2012-50-g6.json": "590380e2db97c78aa4864708821d4016592801cd7384e6f25de5b1c20f1ce13f", "config/review-carlsen-firouzja-2024-37-nf8.json": "72f0d101aede799755d54553e0ca6335b70fcecbae8553290750cc10d12ad799", "config/review-cup14_1_5_47_qb8.json": "2fb22086c5c21e8517547662a331d2467a94c93e052e388d21cb8bea6a49a264", "config/review-gukesh-carlsen-norway-2025-44-f6.json": "80522b286643d387478dc9ca614a0302f3971f77aa49a6cf8593c8958f847188", "config/review-gukesh-ding-wch-2024-28-qc8.json": "2731f8521f0397dd465698777ccf9a9bb80a4023df38f9043f9c6087b64faade", "config/review-kasparov-svidler-2004-47-kd6.json": "b797dfa4ee98a38bd96a7f28c1009ddd2fdae2393b860c38fe1cf14f1fc914d7", "config/review-leko-kramnik-linares-2004-32-rad7.json": "dd96dab1af7c292ee2e4fa036add1c9fb7fdb85e7378c207e7aed83c402485e4", "config/review-su_fi_97_49_rba1.json": "0a2f4773f30eb91c3846f4fb000ca65de8b3336cafe4e6ddecd1d6a087e6a982", "config/wcc2026-game1-cdb-trained-20261208.json": "955509dec1ffee99b1d44b146124d00a364efd83197bbd8e4f2bf350f3d1bd78", "config/wcc2026-game10-cdb-trained-20261208.json": "8efdf4838a2cdb97cf580e31f777779cdfb904fb2e71ae47328982029fd35715", "config/wcc2026-game11-cdb-trained-20261207.json": "7e21b13f1381a1569f35a4cbc1232f790bff2945815c72d9fb3fd53c4f02b03c", "config/wcc2026-game12-cdb-trained-20261208.json": "8f074c5bcf814a05cb54f304f36aae7a391bd0c48144a9c335a56348bbf2add1", "config/wcc2026-game13-cdb-trained-20261208.json": "67f716b6e27413505575b80b1f3aedcf31795e50ea967d7798a15665861a1cdc", "config/wcc2026-game2-cdb-trained-20261208.json": "4bd826b9ef2b3ce73b0de23355038543ccd08b3c52fe348906a913aa5e7bab2b", "config/wcc2026-game3-cdb-trained-20261208.json": "125f0530d0d12551a7c3c7e1bebb8dde85fcc4b8e5fd3b33c0f944cb18ef29fc", "config/wcc2026-game4-cdb-trained-20261208.json": "cd868afafade72648ac969a4bc58f92c065765fbbf8016a30b8b5d984d830e62", "config/wcc2026-game5-cdb-trained-20261206.json": "af7642f4ad769cd6c10915b143e1db86138b1b79e0bb22d974155f6e5e936101", "config/wcc2026-game6-cdb-trained-20261206.json": "0f12811e0189db60675023d3e69d3cc5c787993433d04a686c3ce00ee5db9855", "config/wcc2026-game7-cdb-trained-20261208.json": "946f125b54b89247892d62d7b5702b08bbbcaa27f58860f2389fb9ae7d5f0156", "config/wcc2026-game8-cdb-trained-20261208.json": "44700ede337c6c84fdd0794a8b68d9106ea3420d35180e74b1cebddca5342a2c", "config/wcc2026-game9-cdb-trained-20261208.json": "55daafbf2160cc7215600207c770b78efd8d7a92c41ad412821fc069ab2d0d2c", "css/8zc-dcc-visualizer.css": "a8ab2f97986d2efa9064e7209740e6ac8db5c9935787b18f0db37af9a1399e40", "css/8zc-deep.css": "0070cf427ac55fade8ec02db799b2b8fee746008d5944a65d250223d7d063b3b", "css/8zc-image-fen.css": "a540562edc13e3bfb9647d0ce88094ff5a3dd8f03225f047e4fc5118986e0a90", "css/8zc-research.css": "70e7c79c4e3902f9798f0dfae4ba4705b0ba7123c78b69453fa35a6d6d05d8a0", "css/8zc-review.css": "8a3ea8539b30ba6010914ad29f334d2c726b1be552f90e6147fbd7815585a738", "css/8zc-study.css": "18890368ce72554563764ede772da4c6740b16c651fe8db0a8d0f62f74219665", "css/8zc-styles.css": "07dfc6ae82ee741cee11ac153d6910c9d4156d906b6c1c82fd8bdae960a8935a", "css/8zc-tournament.css": "3c4fdbe53e12509131fa7be072e0255224a135b2b1808ea02b9d10081332f038", "css/app-mobile.css": "bb121f09e576abcf41852f1a285102480ead0bb9f7e731775e0b01afd6550f03", "css/chessboard-1.0.0.min.css": "8fa68b888d22243f2dcebbcba60708c81ffed3ab38f11661ebd684b81c1226fb", "css/engine-storage.css": "fe4a24c8b285d616023282a75851ec81e8f96afb7c37304a8719a6d6e64f78af", "facts.html": "bf29480d3461fb21d30b27cc9159fd500237d9f7ef4783875c5c775c88a4a7ce", "games-info.html": "fc7d2bab0ef239ea418c3ad4d6df61fb7c8a73e2ef51dfc541e409ddfb2550e9", "icons/ChessBest.ico": "2d606fada1cfa66d794400b1799aa8fef725fd74082e390a5791579cee997762", "icons/apple-touch-icon.png": "d0f77d969d3424c5414ff9e074d0890847e8f870ed3c27915e197b6cd69e81dd", "icons/icon-192.png": "49d7b9002b9bc51499d875ab00a1597d998f59ad453cf0ace6635edf71475289", "icons/icon-512.png": "2cdfbdf633e491ba01c408bbf754b965d418ad4eadf3df3f8208a54111f4ad40", "img/chesspieces/wikipedia/bB.png": "670d669100cf7cfd08c2729d9bebb01b5a4e42dc376e6cb502afe4f05fb4a600", "img/chesspieces/wikipedia/bK.png": "c3addc101ab6f2165857fcd799a5ac728d78f6823d7004c1c7548cb62b84e05c", "img/chesspieces/wikipedia/bN.png": "bd7f71976cd28a7bc0479b551031cde53ede5b5e454d612222c2a184779dfd9a", "img/chesspieces/wikipedia/bP.png": "a375ca340e6c5ad22245a9da1d2ba99e6d27013c6af06423ee1480fb92f17c49", "img/chesspieces/wikipedia/bQ.png": "4071a8569386152a6286a5597ea79039c10f539808433247b3b7d98425f25712", "img/chesspieces/wikipedia/bR.png": "2f94d399fcd37abfa483e282c93aceddbd56780ea325b07fa66ad9a5ce6268f4", "img/chesspieces/wikipedia/wB.png": "c10edcf5ff649c7e89eb91e31a167c9b37c3febae9634caeec472abddaf89bb9", "img/chesspieces/wikipedia/wK.png": "4cdcdd4680a0d527891fb3c831f214de39eee19f43efa13d0c4c54ccd600ab09", "img/chesspieces/wikipedia/wN.png": "539d3d56e9e6486f9f326e6110f723b83c78a3a41bd468f7155ff124ccb0718b", "img/chesspieces/wikipedia/wP.png": "9bf2286c59507adb7a6045c212a6b92a9defd7e9a5bbae30e82bb83216c43cb1", "img/chesspieces/wikipedia/wQ.png": "05cb6801d02f39363977f6d7ae9a40f605b2aa69866e9086868c08e1df17f875", "img/chesspieces/wikipedia/wR.png": "175ea2252a01052113dff85380e8237246448c762ae303ae2a348d971ba0800b", "index.html": "47399c5417bb600897d0c710336b21906798a5b0f3140e6e62d9e16cf3b6e5f5", "js/8zc-adaptive-arbitration.js": "41fee518bcf4c139f714e95fcd2f13a1834ddec653a6c0f2f3fcd6d7b4c6e8ff", "js/8zc-analysis-activity.js": "80a2762156cc1c71333cf402ae31fbd0f7d5002f3207b9ccb37de43a7df27d41", "js/8zc-analysis-controls.js": "5309f0b184ff1d68a692dd9c36f1ff3dbc8962060395a630d3f5c1eb9b1455df", "js/8zc-analysis-session.js": "49e898c0d9a8544d473ae72f070998ff1b58f8cb8f44053dc3908cf0762de8f2", "js/8zc-benchmark.js": "4457205209d9ac4ff131dddeadfbd621276bf2aa5c838a868aa0453249242ff2", "js/8zc-cdb-start.js": "b29ba035a17e5e769e7d6735e1bb411de9ddabc33255f089ecae53a7956e18b9", "js/8zc-cdb-wdl-calibration.js": "819e3c53508810606168a1135564cc9928724be1f8b114ea78f678509032d22c", "js/8zc-data-core.js": "eb99d071bd2303fe15708944fcefe6ae1bedbdb06414188eccfc39093a8a1a35", "js/8zc-data-ui.js": "077a09d1cb63a2195246e9cae978b15f25533c1952af52af03d841aab396aee3", "js/8zc-data.js": "e2dc3852a93ea1e4d2ade415a249dbbc52fd42b5c74a22927ec052a572646cb0", "js/8zc-dcc-core.js": "21e8e9f1f4a51a5d57f9f1b6e17db1a6016ee649fedfc58101ce9e69e7a42520", "js/8zc-dcc-visualizer.js": "8ac4c37f42b0165f8567ff614ea6e9660f76493fde146f5432caa7609088ddd3", "js/8zc-deep-engine.js": "d20ed63582ad1ecf5ead27d27e6cdcda16721be69aea75c3c9221580ed2b8d65", "js/8zc-deep-ui.js": "600ad18db4801fee6959c91a88bb6b8f47dc6c2ee4522dbdc6c358c9b82d44d4", "js/8zc-empirical-arena.js": "bd3fb829095f39bbee72ab8943436d067bc767d8743d825540a985f0b64d5607", "js/8zc-engine-assets-manifest.js": "b11db333ffa012193fc0635b0b42f7e874d46ee5491c4e5941025420c2e9fcce", "js/8zc-engine-assets-sw.js": "e73e36758617aa261d974fb023f3a0631648f0324b3e9d8f5eae3b00cf5b1f52", "js/8zc-engine-assets.js": "c84d6bf3e39837f0048cd35e2c038a050cdd4fcbf84e7b06af200bf1069d7f95", "js/8zc-engine-cards.js": "688a42dfd27946c07d796c0ac1881ac5af118a376b0cee2919ddaf11e855f879", "js/8zc-engine-memory.js": "ea9913c5ccd5f83fa56169f8d598de7a9eb2c01b42d63b6d4859c3851ab200a7", "js/8zc-engine-registry.js": "6c8e426075aae81aab03c36a4ea1d0b223818cd37887c727d56be881bec5c962", "js/8zc-engine-storage-ui.js": "a604ce3250591a244ec14c859630a90db30f73eb8169cf0a16b1b439b85f89ab", "js/8zc-eval-bar.js": "14f1414896720bc9fe87dd2af5403f362ba3b7241e578f8a4313572831e8e3d7", "js/8zc-evidence-mentor.js": "6ec430d14604c2e35949b67d5241cc238b01a1fa9b5ccbdce34d782f4ca50c95", "js/8zc-evidence.js": "aed9ada12c09a870f6dab6444026a281c905a5073ea8fbd7db508c515c7f4ea4", "js/8zc-game-stats-evidence.js": "3c3f4b4f568f8d7f3b136f2d8be94c1a060840a89cdded3e046891f8881be55f", "js/8zc-game-stats-score.js": "263740fbe156d97c0f8ce23ce0fcd55187b561a556baa874dd04c7e33e559b6a", "js/8zc-game-stats-ui.js": "fe11af4b11a3d3eeab4edff7fabf6b7fbfc3e3e582748f9c69fb09f65900a12f", "js/8zc-gemini.js": "c537cbcf2d645e20e8d27cf6d39edf752b6f142dd96b2a9a15833ce8a189d97a", "js/8zc-image-fen-core.js": "51576e0a3d464918e9176c66ceca2ab9eca71626532872b7eebe54acc946f9c3", "js/8zc-image-fen-ui.js": "f38b4cca07ce180a17dbed8dca4efa9f5da422ccc87e64150c7a7f9fab2ecb2f", "js/8zc-interface.js": "83a0bbf9e5177124948d84660486635cd56146fd2d359ea3c08182aa0c0aa1b5", "js/8zc-lab-layout.js": "6a1c580691bd1c9a06dc1667936bd5ce1692ffb0c28975f83244b0918fcdf97c", "js/8zc-lab-shadow-drawer.js": "e72eb6855b7114b05fad4823ce0890f410561cc0688c06652ba453065c5e331d", "js/8zc-lab-storage.js": "4328e8702000f79f1e9faf32b92b2757cdabf64d28561ee04508ce52c44c1a99", "js/8zc-language.js": "f131b31a50f69fdaed82cf222151bb5e1983fc71420e4fa754077950151b4fca", "js/8zc-mentor-arbitration-bridge.js": "805aceed72cdfe5db70716a824463c3742b26bfeca1c974e138b3eabc932cd80", "js/8zc-mentor-calibration-fusion.js": "f9f36b7926c097fd00f14061918608818669cde8e405ab27f0a4a852ddf2f438", "js/8zc-new-ui.js": "89bf3ecc9175632cec9a9a0d8253fa75afcc73cadbb67099bdd119a0ca5f1bfb", "js/8zc-regression-gate.js": "9fde138fa421eb0a0e70d04d986424727913e14d937150c873bd4ddaece3437d", "js/8zc-research-ui.js": "e9b1d7149841c56a5128f09a36ccef9c38dd8c0f1e0d7ce2372fbedcf969e276", "js/8zc-review-core.js": "407ed9db922fc49cf4116ccc452e39b4cd1fc1bff5e283c6afd3aa91b650bbe2", "js/8zc-review-presentation.js": "8ad34861cb509ccd223813da8428ce2205fd48225fa46566a83f265394ff9996", "js/8zc-review-registry.js": "a2775ca154a5e5e0934cc3686c36edb8deff69b3bebcc5e9b356221fddada46d", "js/8zc-review-ui.js": "776c6ea7bcc824f55082f120080ceafb084e72b7beceffcbca2d1438451be5dd", "js/8zc-sf-provider.js": "fa7a7aac841bd2a2c5a744a3611652d79d487a8b7f514ce96ed12134a45bd25b", "js/8zc-sha256.js": "7ed35fcf9ba56cb4f8d45cedca1666901c024dbcea8adb5642159e782f3a319c", "js/8zc-shadow-arbitration.js": "3ee2b616a5ec7582460a766490fbe549a59e2dc4401ed8bbb8ed4e7ffb13f215", "js/8zc-shadow-calibration-evaluator.js": "2b993700029b8b9a4ef7bdf6758dd307543b1b9d994b31e1e9eba364979d07f6", "js/8zc-shadow-session-orchestrator.js": "8bf29a81ea4ed1e7c07213fc394ce4fb89726a0c3afb60ffe36faeaf2316e503", "js/8zc-shadow-telemetry-collector.js": "06329cf0b1a12a1df9b84d047e023ed82baef3a40db49f1266739a3355a8cc3e", "js/8zc-sim-core.js": "a532d851941e76f6b21d959cf2fd465fe18d77f350fe3179de8a794e6d5404ca", "js/8zc-sim-runner.js": "34115c49ebc141dcfbf609354fc043f487461710835c58c9ff1c37433d2c58c4", "js/8zc-sim-store.js": "02930bc48e1b8c5bb6268bb9d75979a7ac525c5f847042178952ae172d7c2596", "js/8zc-study-core.js": "1c457f9242b6ecdccb964e09264655facd203aa141583b11cf82dd944d3db801", "js/8zc-study-store.js": "2e636d5ab2eb1976f78261edc5d563ca033317d8adecbda4994fec35333fcbd5", "js/8zc-study-ui.js": "9b0e4f6765f5536a249ee7d1f2a8edd3b1dfdfa14a5807b1d9d4148bff3b4e7b", "js/8zc-time-core.js": "b60a76a494bb351f6ae28db7595b1fbac64cabeb8631cd6940d816c37acfe9a2", "js/8zc-tournament-core.js": "366ed4c81a6f46b4edee30aa28e9427911d0225cb00a86efa8a7b9817dfbb183", "js/8zc-tournament-ui.js": "28400ed25709a7b3d03986c7c9d2eb09f7a15d9be97cab1cba16a653dbc2b8ad", "js/8zc-utils.js": "59b6caf2191a7ccd370b1d32cc04c74c9d09e09e83557a2970f154a1743cd751", "js/8zc-workspace.js": "2f145651dc3b6c4483f926603805fa7cd754201b91194e349987ec238ad4220f", "js/app-mobile.js": "f2936e30073875cc2076948e44dd8baf196a95c2d9ae7ddef9b596cc059e8359", "js/boardManager.js": "36600c3fb3456d9bd12a7754dd75e8d0a3060374eec8f5e87471c0b3d91c290f", "js/chess.min.js": "7aa430df2b9311849040851adef30c4de49f6c8cefdb80645a4262f1f95c445f", "js/chessboard-1.0.0.min.js": "43fcec79e2abf35790f30f4f1207d8157d50493013dcaa97ad631c340bd71fdc", "js/evalOverlay.js": "1eba14113d9fc02b204745dc8541d3937c1bb280009e65566bed9508d5ab6acc", "js/gameLoader.js": "5ece4f51745902472526e5d7401198da92be2d57913310f676a811fe9f615811", "js/init.js": "ccbb667b1d3f19aa3ea3cb6a9d880f1d1e0921ce531c6cca40c12bf15ac80353", "js/jquery-3.6.0.min.js": "ff1523fb7389539c84c65aba19260648793bb4f5e29329d2ee8804bc37a3fe6e", "js/pgnIO.js": "50771cc9c39027ead2614062cae89610d6f6c8e9dc6414266f2c91599173049c", "js/state.js": "a538eabcf5b8e6374400cfe0058ccfebc92047b76fd26027cbaf4fdac65e39bc", "js/uiSettings.js": "51be71b72c628e7b5daeaeaa957753e1a68fea3508d803d0d341ca6e84b6a438", "manifest.webmanifest": "0d62b045f424402b5f598c9bb46fd027bdaff986287d9e9d27e83ec905738a23", "pwa.js": "97b4e2f5e4e97c776ac040ec3f7056f4f26ae81d6ccbeb7f3c4f3b6bce0f15a5", "research/benchmark-fixtures.json": "f913bc3558d2649c13ec40bf9530fb76f6a3f2c1cd9278671b5c2a4e00996ecb", "vendor/stockfish/stockfish-18-lite-single.js": "2278005057f381491f1c9bb3e44c9f5920b3a00bef9759e33cc6582769a1f1fe", "vendor/stockfish/stockfish-18-lite-single.wasm": "a8fbc05ec6920b56d7485826dcb02c5ffd2826bcbf751cf973046f237a9096f1"};
// Precache metadata above is generated by build-chess-channel-pwas.py.
const ROOT = new URL('./', self.location.href);
const CACHE_NAME = PREFIX + RELEASE;
const CACHEABLE = new Set(ASSETS.map(path => new URL(path, ROOT).pathname));
CACHEABLE.add(ROOT.pathname);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Install atomically: a failed asset fetch never activates the new worker.
    await cache.addAll(ASSETS.map(path => new Request(new URL(path, ROOT), { cache: 'reload' })));
    // Do not replace the active release while a game or study is open.
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name !== CACHE_NAME && name.startsWith(PREFIX)) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // CURRENT has a broad /chess/ scope. Never intercept LAB, PREVIOUS, archives,
  // APIs, tokens, or files outside the exact active-channel asset allowlist.
  if (url.origin !== ROOT.origin || !CACHEABLE.has(url.pathname)) return;
  const path = url.pathname === ROOT.pathname ? 'index.html' : url.pathname.slice(ROOT.pathname.length);
  const cacheKey = new URL(path, ROOT);
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Versioned asset queries resolve to the same installed release.
    return await cache.match(cacheKey) || fetch(request);
  })());
});
