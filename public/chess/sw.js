/* Generated from tools/chess-pwa/sw-runtime.js. CURRENT only. */
'use strict';
const RELEASE = "current-4742f845b98ba262";
const PREFIX = "chessbest-chess-current-";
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
  "css/8zc-research.css",
  "css/8zc-review.css",
  "css/8zc-study.css",
  "css/8zc-styles.css",
  "css/8zc-tournament.css",
  "css/app-mobile.css",
  "css/chessboard-1.0.0.min.css",
  "css/engine-storage.css",
  "dcc-visualizer.html",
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
  "js/8zc-analysis-activity.js",
  "js/8zc-analysis-controls.js",
  "js/8zc-analysis-session.js",
  "js/8zc-benchmark.js",
  "js/8zc-cdb-start.js",
  "js/8zc-data-core.js",
  "js/8zc-data-ui.js",
  "js/8zc-data.js",
  "js/8zc-dcc-core.js",
  "js/8zc-dcc-visualizer.js",
  "js/8zc-deep-engine.js",
  "js/8zc-deep-ui.js",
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
  "js/8zc-interface.js",
  "js/8zc-lab-layout.js",
  "js/8zc-lab-storage.js",
  "js/8zc-language.js",
  "js/8zc-new-ui.js",
  "js/8zc-research-ui.js",
  "js/8zc-review-core.js",
  "js/8zc-review-presentation.js",
  "js/8zc-review-registry.js",
  "js/8zc-review-ui.js",
  "js/8zc-sf-provider.js",
  "js/8zc-sha256.js",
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
const ASSET_HASHES = {"8zc-about.html": "3bb9c04c8ee4f494e8298aba8171146aa02a545b1eab7ef08dd40d5f97861b48", "8zc-help.html": "ca76dbe64c9bdf1c22cb93f60e895e2423a9c620f4a2d8d03e43c669a32f1580", "8zc-pgn.html": "b0073ad4c099f042e2a8a33904f001103d74aad7277a4b494693acf4c2330fe2", "8zc-why.html": "da368a1c0779eb7dea943fc55207e0f03494dd7b7a96ae237a64b3103d85c3a1", "Games/AnandV_Selected.pgn": "3a6688eb08b16e83c50b138a3a4ef55fcc02d5721c25f082ee6bd22dc4ea74bf", "Games/AronianL_Selected.pgn": "8a8ec1d78c6fc78145b4c1fbf2b93bafda4ced874b65aad463b102810ebd61ac", "Games/CapablancaJ_Selected.pgn": "42180169831622c35123cd3782668ea3ae4cfa8fafa945755a4ff2c6183fe439", "Games/CarlsenM_Selected.pgn": "e748556297ba1af0baa2b0d9f900a37683f55e9399d36d8d9a8c2ded73cdd65d", "Games/CaruanaF_Selected.pgn": "df8148fc722a3ce3824d24f921e427ca098e089e71be039f1de1d5c2dbe77e5f", "Games/ChessBest_Top_Picks.pgn": "7f8573e21058adaa01c0741ede976d6c9ccc9fa60c2968b53cee481534328fba", "Games/ChessBest_Top_Picks_TCEC.LICENSE.md": "9c26224193da9be6e9d53df8b11836ca542d0ba7344cf558b51486c3784d90dc", "Games/ChessBest_Top_Picks_TCEC.pgn": "7face4c91e721f9582da50106c327038afdb16eebd06e7f7f68076b57ab8a139", "Games/Chess_Openings_Top_Lines.pgn": "24162bf3dabef752996b3a6358da5416f93adc48b5b5e7353242a4771d2e420c", "Games/DingL_Selected.pgn": "852ca478708924472ea34ba0606a04c26248fc634342612e5a99ca791d93ddc3", "Games/FIDE_WCC_2026.pgn": "945d6caa234895ef2a7a78453021d82c5e53f4ef64cd6a6bacd657a0d8e0f1fe", "Games/FirouzjaA_Selected.pgn": "bab6873016bf780905184830a320b3faabdb6e7ee5cd160f9abcd83f015d09fa", "Games/FischerB_Selected.pgn": "5ec54ee3aa4ca6c3ca4c77f5ad46a5e21805e6b38ca07c6c92bcb8c0ecdd4101", "Games/GukeshD_Selected.pgn": "ef04652610f75ca7a5baf721fe22431a79b7eb59b0c5cd2533ade8262bc88781", "Games/KasparovG_Selected.pgn": "96138934231a82c237e3ea4ad0fdbbb5235e059fd96fcdbc90d727262de94286", "Games/KramnikV_Selected.pgn": "53f9b867e25966b69f43d8739ebce8e07242535cc42188e0b4bed05003ff0be5", "Games/LaskerE_Selected.pgn": "91c29c3e0895083720190de778ee66bfd931cfb5f323dba1df77768c4e2d24fd", "Games/NakamuraH_Selected.pgn": "baae91e9a970ef76f3cc443d05eb732f91cd36c782a0941963b8aef298d70cb0", "Games/NepomniachtchiI_Selected.pgn": "153e38f6126025dd11f4e4f87f71969105fa0dc9a0d491cfbe6c309b45c77323", "Games/Openings/8zC-book_dcc.pgn": "99ccd33025ecf30297faaf698c01d9ea9a5b63184987be4aeb127b8d5d128cf9", "Games/Openings/8zC-endeval.pgn": "dac796e9398f0904da69d6a747551a0b967d769c332f061ed21272d88ada637a", "Games/Openings/8zC-raw.pgn": "1717732025a34e76a8a42613168049d366f77f2f02005ec7332ebc5bf10b5876", "Games/PolgarJ_Selected.pgn": "ee9ca803c9378738e1d0749d43e773a2c02a2f46efd5d5cedffc761aafd016a1", "Games/Stockfish_Selected.pgn": "293b4eb862224c47aa3b104451962e8e4743c8e29a6a213bab18665d80c2cf6b", "Games/TCEC/TCEC_Season_27_-_Superfinal_97_clean.pgn": "e67f7ca5e86ab9ef1f367291ce7a258ca5ebc6bf04225fea42a32d84d38a5438", "Games/TCEC/TCEC_Season_27_-_Superfinal_97_opt.pgn": "f010530fcc0f46fa8c90233bb41a28fb4b2ba508b1afc61b66feed7bb7f58b81", "Games/TCEC/TCEC_Season_27_-_Superfinal_97_org.pgn": "5d6c7a601dd6f7c5d7ccb6a586affafacd3bd50d3aefe55db907bd0765d0cb66", "Games/TCEC/TCEC_SuFi_Gane_Collection.pgn": "fd4a5f4ec162fa8dd456e20119cb886e17c293f6e1829214e2b071702c2026a0", "Games/TCEC_Cup14_SF_vs_Lc0_2024.pgn": "7f58b6dc49de7f3e3d1a6c206a5b516e5fcf77ec399fa0520d3507e5466bf00f", "Games/TCEC_Cup14_WhiteWins_2024.pgn": "98059d0bcd201b76c29c5f792064d06cd64862255d120fae7e410d123c7df3ad", "Games/TCEC_Season27_BlackWins_2022.pgn": "ca36e6f0f364c2c4ac8289729d0a9d5beccadcef851f4e24afe4a800cc6e34be", "Games/TCEC_Season27_WhiteWins_2022.pgn": "8ecbf008f1daa6ce5e024c8a876d1464b47ee2532a4687eba15752bb5360a585", "Games/TCEC_SuFi_and_Stockfish.pgn": "033c57f80f04ced02ccc517c48f52b54da092f2c5ca9c614c4083030c3cb6c72", "Games/TopLines/8zC-book_dcc_flat.pgn": "5d00d9dd321d97f720650045b3517dae070eea7b4d64329912b19b290950e42b", "Games/TopLines/8zC-book_endeval_flat.pgn": "66be7991d4c95cd0cf9d745e80441265e6b2daeb68e18bae4842d6dba0b9535f", "Games/TopLines/8zC-book_raw_flat.pgn": "dc49eaf696986df9764a6ac159168df5b44d5aa8e26bf81f02de3ae4877878bb", "Games/TopLines/Nf3_top_26_moves.pgn": "931ac19506bb2bd2300fd1218eccf88164fcebf61dbfef66e4a94160c472fb0e", "Games/TopLines/c4_top_43_moves.pgn": "af0a391cd6675873d599db729967b1d9da1fe86eaa321e787ad43d0a8f833498", "Games/TopLines/d4_top_22_moves.pgn": "22526fc4d3b1ca6a96d71de501a23c73ecd8e4893b390cfb8bbe6ee3e2f9b3eb", "Games/TopLines/d4_top_27_moves.pgn": "b2c23cfb657b4f95ba29c64555fa834e6ae8d7b7be9804d6773cbb4016358c3f", "Games/TopLines/e4_top_62_moves.pgn": "58a433dee6dc5a56600a289336a7e1a96f0c353e8035bd9b8547d4936bad30d7", "Games/Various_Games.pgn": "a3d40bdb9f76ca25ca1f3c83c81761229399ea2edbed17798482f48ab10f270b", "config/bots.json": "ab89125f8decb5cc2dccc884c27d724c901289bf3df8277049a9c32b4bb39d9d", "config/coach.json": "9ffed95cdcc9098db453d76aaa451e14ed202af72b4a12c653e7e9266949e5b9", "config/dreev-kasparov-cdb-trained-20261204.json": "d5936e43d723fae812f5af0f23fa13802dedd6a24ff4694c358a30e29bff27b6", "config/dreev-kasparov-review.json": "31cf4d3f88ceb5713ec87f2d35013014ccbdb9392f6643d83779cf15df5ad1a8", "config/review-capablanca-lasker-havana-1921-45-kf8.json": "6895bb92afe110d07a9814a1e6ed9e0add6e7793796f03de0ff9b7379b7f57ad", "config/review-carlsen-aronian-london-2012-50-g6.json": "590380e2db97c78aa4864708821d4016592801cd7384e6f25de5b1c20f1ce13f", "config/review-carlsen-firouzja-2024-37-nf8.json": "72f0d101aede799755d54553e0ca6335b70fcecbae8553290750cc10d12ad799", "config/review-cup14_1_5_47_qb8.json": "2fb22086c5c21e8517547662a331d2467a94c93e052e388d21cb8bea6a49a264", "config/review-gukesh-carlsen-norway-2025-44-f6.json": "80522b286643d387478dc9ca614a0302f3971f77aa49a6cf8593c8958f847188", "config/review-gukesh-ding-wch-2024-28-qc8.json": "2731f8521f0397dd465698777ccf9a9bb80a4023df38f9043f9c6087b64faade", "config/review-kasparov-svidler-2004-47-kd6.json": "b797dfa4ee98a38bd96a7f28c1009ddd2fdae2393b860c38fe1cf14f1fc914d7", "config/review-leko-kramnik-linares-2004-32-rad7.json": "dd96dab1af7c292ee2e4fa036add1c9fb7fdb85e7378c207e7aed83c402485e4", "config/review-su_fi_97_49_rba1.json": "0a2f4773f30eb91c3846f4fb000ca65de8b3336cafe4e6ddecd1d6a087e6a982", "config/wcc2026-game1-cdb-trained-20261208.json": "955509dec1ffee99b1d44b146124d00a364efd83197bbd8e4f2bf350f3d1bd78", "config/wcc2026-game10-cdb-trained-20261208.json": "8efdf4838a2cdb97cf580e31f777779cdfb904fb2e71ae47328982029fd35715", "config/wcc2026-game11-cdb-trained-20261207.json": "7e21b13f1381a1569f35a4cbc1232f790bff2945815c72d9fb3fd53c4f02b03c", "config/wcc2026-game12-cdb-trained-20261208.json": "8f074c5bcf814a05cb54f304f36aae7a391bd0c48144a9c335a56348bbf2add1", "config/wcc2026-game13-cdb-trained-20261208.json": "67f716b6e27413505575b80b1f3aedcf31795e50ea967d7798a15665861a1cdc", "config/wcc2026-game2-cdb-trained-20261208.json": "4bd826b9ef2b3ce73b0de23355038543ccd08b3c52fe348906a913aa5e7bab2b", "config/wcc2026-game3-cdb-trained-20261208.json": "125f0530d0d12551a7c3c7e1bebb8dde85fcc4b8e5fd3b33c0f944cb18ef29fc", "config/wcc2026-game4-cdb-trained-20261208.json": "cd868afafade72648ac969a4bc58f92c065765fbbf8016a30b8b5d984d830e62", "config/wcc2026-game5-cdb-trained-20261206.json": "af7642f4ad769cd6c10915b143e1db86138b1b79e0bb22d974155f6e5e936101", "config/wcc2026-game6-cdb-trained-20261206.json": "0f12811e0189db60675023d3e69d3cc5c787993433d04a686c3ce00ee5db9855", "config/wcc2026-game7-cdb-trained-20261208.json": "946f125b54b89247892d62d7b5702b08bbbcaa27f58860f2389fb9ae7d5f0156", "config/wcc2026-game8-cdb-trained-20261208.json": "44700ede337c6c84fdd0794a8b68d9106ea3420d35180e74b1cebddca5342a2c", "config/wcc2026-game9-cdb-trained-20261208.json": "55daafbf2160cc7215600207c770b78efd8d7a92c41ad412821fc069ab2d0d2c", "css/8zc-dcc-visualizer.css": "a8ab2f97986d2efa9064e7209740e6ac8db5c9935787b18f0db37af9a1399e40", "css/8zc-deep.css": "d24e6fb54976a72991892fe3ce69e9e19ec1daf991afe382523df93acacb29cf", "css/8zc-research.css": "70e7c79c4e3902f9798f0dfae4ba4705b0ba7123c78b69453fa35a6d6d05d8a0", "css/8zc-review.css": "8a3ea8539b30ba6010914ad29f334d2c726b1be552f90e6147fbd7815585a738", "css/8zc-study.css": "18890368ce72554563764ede772da4c6740b16c651fe8db0a8d0f62f74219665", "css/8zc-styles.css": "07dfc6ae82ee741cee11ac153d6910c9d4156d906b6c1c82fd8bdae960a8935a", "css/8zc-tournament.css": "3c4fdbe53e12509131fa7be072e0255224a135b2b1808ea02b9d10081332f038", "css/app-mobile.css": "2aad2d5ba03622c24e8fd337b49665ad1bcf26d5d7509653fc1115e24a8e8cbb", "css/chessboard-1.0.0.min.css": "8fa68b888d22243f2dcebbcba60708c81ffed3ab38f11661ebd684b81c1226fb", "css/engine-storage.css": "fe4a24c8b285d616023282a75851ec81e8f96afb7c37304a8719a6d6e64f78af", "dcc-visualizer.html": "c1420d580df6545faa1dab515f846379e4274d91ba303ed332c6903dac86e17d", "facts.html": "b393ad19878b79dffbca614cb5176a60d601d247644047d1927edbd1160f68fb", "games-info.html": "78707db79bed4481dbd1f17dd51773bceba55ba6f3439f90d5e6ab9a7d6050b8", "icons/ChessBest.ico": "2d606fada1cfa66d794400b1799aa8fef725fd74082e390a5791579cee997762", "icons/apple-touch-icon.png": "d0f77d969d3424c5414ff9e074d0890847e8f870ed3c27915e197b6cd69e81dd", "icons/icon-192.png": "49d7b9002b9bc51499d875ab00a1597d998f59ad453cf0ace6635edf71475289", "icons/icon-512.png": "2cdfbdf633e491ba01c408bbf754b965d418ad4eadf3df3f8208a54111f4ad40", "img/chesspieces/wikipedia/bB.png": "670d669100cf7cfd08c2729d9bebb01b5a4e42dc376e6cb502afe4f05fb4a600", "img/chesspieces/wikipedia/bK.png": "c3addc101ab6f2165857fcd799a5ac728d78f6823d7004c1c7548cb62b84e05c", "img/chesspieces/wikipedia/bN.png": "bd7f71976cd28a7bc0479b551031cde53ede5b5e454d612222c2a184779dfd9a", "img/chesspieces/wikipedia/bP.png": "a375ca340e6c5ad22245a9da1d2ba99e6d27013c6af06423ee1480fb92f17c49", "img/chesspieces/wikipedia/bQ.png": "4071a8569386152a6286a5597ea79039c10f539808433247b3b7d98425f25712", "img/chesspieces/wikipedia/bR.png": "2f94d399fcd37abfa483e282c93aceddbd56780ea325b07fa66ad9a5ce6268f4", "img/chesspieces/wikipedia/wB.png": "c10edcf5ff649c7e89eb91e31a167c9b37c3febae9634caeec472abddaf89bb9", "img/chesspieces/wikipedia/wK.png": "4cdcdd4680a0d527891fb3c831f214de39eee19f43efa13d0c4c54ccd600ab09", "img/chesspieces/wikipedia/wN.png": "539d3d56e9e6486f9f326e6110f723b83c78a3a41bd468f7155ff124ccb0718b", "img/chesspieces/wikipedia/wP.png": "9bf2286c59507adb7a6045c212a6b92a9defd7e9a5bbae30e82bb83216c43cb1", "img/chesspieces/wikipedia/wQ.png": "05cb6801d02f39363977f6d7ae9a40f605b2aa69866e9086868c08e1df17f875", "img/chesspieces/wikipedia/wR.png": "175ea2252a01052113dff85380e8237246448c762ae303ae2a348d971ba0800b", "index.html": "f09eeadec3bdf4326e1d253a3ed2972e253f34abe2e2ca505370175dad1845ef", "js/8zc-analysis-activity.js": "0ad85eec28f0dae1bab200ec4047cf4288de5d1a23440bf1b04f3b28afbd9695", "js/8zc-analysis-controls.js": "6f38a995b7708aea49c8e2d0b8466f0a337de4ad26c3c187f6c627c1d7a5f585", "js/8zc-analysis-session.js": "8bc68b339806fc16f8964a72a484b496174be396bc4af0bdbd6ca6f019a0453d", "js/8zc-benchmark.js": "4457205209d9ac4ff131dddeadfbd621276bf2aa5c838a868aa0453249242ff2", "js/8zc-cdb-start.js": "b29ba035a17e5e769e7d6735e1bb411de9ddabc33255f089ecae53a7956e18b9", "js/8zc-data-core.js": "414b8e3e332f62cd4fdee67a814cc1a453c2b2ccb549ff0a8210afaa520a8a47", "js/8zc-data-ui.js": "7415f7e3ea95c559a2b015e1f35236b7609cec5ad356d97d61d67ce0eb6f800b", "js/8zc-data.js": "ca2b7cbfa6a74bfcf92d8dfacb5e160b94aee34462241d6547c4a27756c885d5", "js/8zc-dcc-core.js": "21e8e9f1f4a51a5d57f9f1b6e17db1a6016ee649fedfc58101ce9e69e7a42520", "js/8zc-dcc-visualizer.js": "8ac4c37f42b0165f8567ff614ea6e9660f76493fde146f5432caa7609088ddd3", "js/8zc-deep-engine.js": "a90b5755256a81af7534e9596b454000aa58b3dfc1174fe21e58eef16e940252", "js/8zc-deep-ui.js": "466a2e7b74b44908f42bbe7be0a7d3413bf8db042a2c6f30d84772ab6283b606", "js/8zc-engine-assets-manifest.js": "7549b10271bbe05a75f8afff1655952b6da855504515c2528a4bc54e537a4c1a", "js/8zc-engine-assets-sw.js": "e73e36758617aa261d974fb023f3a0631648f0324b3e9d8f5eae3b00cf5b1f52", "js/8zc-engine-assets.js": "93a8c5037c119d88741cb0f5f394661705adbc4c2b047eb00896fdd5d6d14d6e", "js/8zc-engine-cards.js": "0ec11257345da3089a27600e0e603e1bc0655f24ab7b45aba40952209a2bc69d", "js/8zc-engine-memory.js": "ea9913c5ccd5f83fa56169f8d598de7a9eb2c01b42d63b6d4859c3851ab200a7", "js/8zc-engine-registry.js": "3d4745efe65050df81bf091c2c8371ef75e0dbd4e6fd9c1d4a82a95533ea52d8", "js/8zc-engine-storage-ui.js": "29018107f1a497af7debf10fa591e423d9fd18388eced248e15bb396dc541925", "js/8zc-eval-bar.js": "cc6669de067e8ae838f2db5965342671239de9f44e2a843dbb28faf1920f0011", "js/8zc-evidence-mentor.js": "a5c390ce44f453cc8d4dc1f997fcdea9ab96f2c7ba5b19af962c610900bcf4e2", "js/8zc-evidence.js": "f016ffebf1c1fe7f7eaa4bb81b9d92b7d62e53e89ca18b0b66bc5381c85cacd5", "js/8zc-game-stats-evidence.js": "cc1081e91b99a9b17689bfe3fcb2918d11e985fa5fdf04e911a8a37767fd76c0", "js/8zc-game-stats-score.js": "263740fbe156d97c0f8ce23ce0fcd55187b561a556baa874dd04c7e33e559b6a", "js/8zc-game-stats-ui.js": "b626ac5650593e11c58d760af8fb15d03d271363da4384ecf87d47c404ea829c", "js/8zc-gemini.js": "829db9ba6f9e87cc949caad8d0ae0e6f0b0e32c74c201ccbb32015afd3568408", "js/8zc-interface.js": "c696baba382e5017e0cd86fa46e2fd7e6d8702485bef0afae41b8e587b85ec50", "js/8zc-lab-layout.js": "0dbc47dbd6ea998dc7f8dc86dbc5264b283a7fa8bddd93e68bd4aaf2da529cb6", "js/8zc-lab-storage.js": "9ed565e1c2c31848bbb19e28a984ca9bde1b9f59b29ba87b3d9346c5e155d44d", "js/8zc-language.js": "1cede698747383c32b535c58ae52a07d48dfe975da99eb02407d44b18a49efac", "js/8zc-new-ui.js": "89bf3ecc9175632cec9a9a0d8253fa75afcc73cadbb67099bdd119a0ca5f1bfb", "js/8zc-research-ui.js": "e9b1d7149841c56a5128f09a36ccef9c38dd8c0f1e0d7ce2372fbedcf969e276", "js/8zc-review-core.js": "407ed9db922fc49cf4116ccc452e39b4cd1fc1bff5e283c6afd3aa91b650bbe2", "js/8zc-review-presentation.js": "8ad34861cb509ccd223813da8428ce2205fd48225fa46566a83f265394ff9996", "js/8zc-review-registry.js": "a2775ca154a5e5e0934cc3686c36edb8deff69b3bebcc5e9b356221fddada46d", "js/8zc-review-ui.js": "776c6ea7bcc824f55082f120080ceafb084e72b7beceffcbca2d1438451be5dd", "js/8zc-sf-provider.js": "fa7a7aac841bd2a2c5a744a3611652d79d487a8b7f514ce96ed12134a45bd25b", "js/8zc-sha256.js": "7ed35fcf9ba56cb4f8d45cedca1666901c024dbcea8adb5642159e782f3a319c", "js/8zc-sim-core.js": "84ca37cc3066f31ddb0a09a723ae24fbe46e53b525d61046354c450e124dfc5c", "js/8zc-sim-runner.js": "992e9e713dc576d180ceb86e9111f54a922a4b080248fd238f8497ff4ebe938c", "js/8zc-sim-store.js": "20b7ba582c520ac5ef42269de8fd54a04726132953359e7428cdbff8c366f3bc", "js/8zc-study-core.js": "1c457f9242b6ecdccb964e09264655facd203aa141583b11cf82dd944d3db801", "js/8zc-study-store.js": "94d57c13f4ccf00e0b76d19015305e45590c264dd705229e436e179625756497", "js/8zc-study-ui.js": "edd63db3a62dc5ed5fd1624d8b2c1a99153457c6043a4b67f6129d48b6df2c76", "js/8zc-time-core.js": "b60a76a494bb351f6ae28db7595b1fbac64cabeb8631cd6940d816c37acfe9a2", "js/8zc-tournament-core.js": "18209a701425b7271d7775d277057c57f9025c730ba983e1af0fea3fd4265de9", "js/8zc-tournament-ui.js": "c226553011952723853eb948afdabbc82e032613bf37e04aec332c14e4e6d9a7", "js/8zc-utils.js": "1c75486f525cd84ff8b7910d96da957d26f3400893747e297dbf2a0b6f7014e7", "js/8zc-workspace.js": "e0183c71d03d7fae8afcf9cb7ccbbcd192cbe78bf80c5ba1e0e40807909bb9bd", "js/app-mobile.js": "4432ec8c4a7703b020a1b79847d00cba7d1b1112c0556b336ed990f437bf7ec8", "js/boardManager.js": "c7dccb6d4f1beef00ebbd9beeba35d804cfca4924e1cb02822744792f69c1026", "js/chess.min.js": "7aa430df2b9311849040851adef30c4de49f6c8cefdb80645a4262f1f95c445f", "js/chessboard-1.0.0.min.js": "43fcec79e2abf35790f30f4f1207d8157d50493013dcaa97ad631c340bd71fdc", "js/evalOverlay.js": "1eba14113d9fc02b204745dc8541d3937c1bb280009e65566bed9508d5ab6acc", "js/gameLoader.js": "5ece4f51745902472526e5d7401198da92be2d57913310f676a811fe9f615811", "js/init.js": "ccbb667b1d3f19aa3ea3cb6a9d880f1d1e0921ce531c6cca40c12bf15ac80353", "js/jquery-3.6.0.min.js": "ff1523fb7389539c84c65aba19260648793bb4f5e29329d2ee8804bc37a3fe6e", "js/pgnIO.js": "50771cc9c39027ead2614062cae89610d6f6c8e9dc6414266f2c91599173049c", "js/state.js": "338117c443b36586b0d6bb8894316531eb9156f67340cbb463cfd09fbcab3994", "js/uiSettings.js": "51be71b72c628e7b5daeaeaa957753e1a68fea3508d803d0d341ca6e84b6a438", "manifest.webmanifest": "aa1f3cce736d509bbacaced87ac68738bd373f82881fffcf5338a4cf51f6ba86", "pwa.js": "2efc8b74d12c6eaa29fbf486eaf30eb56531d60b43ff99ab86a295c928b10526", "research/benchmark-fixtures.json": "f913bc3558d2649c13ec40bf9530fb76f6a3f2c1cd9278671b5c2a4e00996ecb", "vendor/stockfish/stockfish-18-lite-single.js": "2278005057f381491f1c9bb3e44c9f5920b3a00bef9759e33cc6582769a1f1fe", "vendor/stockfish/stockfish-18-lite-single.wasm": "a8fbc05ec6920b56d7485826dcb02c5ffd2826bcbf751cf973046f237a9096f1"};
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
