/* Generated from tools/chess-pwa/sw-runtime.js. LAB only. */
'use strict';
const RELEASE = "lab-ed277b9a50c69b8d";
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
const ASSET_HASHES = {"8zc-about.html": "e835c019f920efee40c11f8785be9d10cf6a73c039e08b05614c37d92d821479", "8zc-help.html": "1a7ccf1c778b98f6747edbbe57af8c2dbbbd974f90b47ce3c5e2c2195b9cb0b4", "8zc-pgn.html": "b75843e8cc2dba94482424d10d6d9428b36b550db82dc9d274891486236d5be8", "8zc-why.html": "899823edbf2ca3036365db2df329b891a5f6c74b7bfd5a1e115eec86d45b6b2b", "Games/AnandV_Selected.pgn": "db99f79cf5986cf69852225c36acec70b1f0c184a3086e35a8a8ad7683431e43", "Games/AronianL_Selected.pgn": "8a123a09714c01e8bea39fa58f00fe98ef3012e7128269bb659c2e4247cb6fd3", "Games/CapablancaJ_Selected.pgn": "71ca0005106845dcf14aa38342bbbd3df018cada9936624afee3d5ec6f1da500", "Games/CarlsenM_Selected.pgn": "3055e5891cdc42faab0e6155dfdfa63f31dfdefc3cfd9aa499c4566b2a8483a7", "Games/CaruanaF_Selected.pgn": "5ca055a0699d0544e170d8f469be6de386aed7aac442e10a42c7b311d21aed6f", "Games/ChessBest_Top_Picks.pgn": "d8a7d0bedbe64d28fddc68d45c722d3cfd6209457068a4d81c44f3a97f58349a", "Games/ChessBest_Top_Picks_TCEC.LICENSE.md": "43fb6ecf2e40dfbb385ec1379f7229cfd6c2f30e76ce18ee46d2d9ab7dcd2c31", "Games/ChessBest_Top_Picks_TCEC.pgn": "603a6903dac624558c410b5e07369cac2ccb2a6167d2cece1cfba9980dd0212b", "Games/Chess_Openings_Top_Lines.pgn": "e2daa792e639121544c910f71e49609c765bef021c4fe7e29b0a3ab8bd92ee95", "Games/DingL_Selected.pgn": "cf9f252014af61285523f0328f92f6e29e119cbc74c1d9f97581ceb434d584ce", "Games/FIDE_WCC_2026.pgn": "a73ecefa18cc0b00bfb02fd42b865f50081553b1bf751391892763d5fb91565e", "Games/FirouzjaA_Selected.pgn": "796aa73db0a0c1836f5d629b86c7a567c54ad8929b15d68bc78b4f6d97f47f18", "Games/FischerB_Selected.pgn": "5adcf078609520110c3ea7a12e0e15d3e1b024429f68e7c5d35e9db7926965fe", "Games/GukeshD_Selected.pgn": "5863c69447ccb730257bd321a0c7a54f03cc190a7cf0654140f26762a98c31e4", "Games/KasparovG_Selected.pgn": "6f2e764f22cac9572ad0e8133e352d563efa7d5d69481f825adb491d5cc3ba20", "Games/KramnikV_Selected.pgn": "c3437cd89608c72e80e54b2322042c7d44af4e31951d13731d94963af6cf51b4", "Games/LaskerE_Selected.pgn": "b8bf99ad4cab0078b5778305a6d9f60ee7938d5cdecd42cfeeabb274137688e2", "Games/NakamuraH_Selected.pgn": "4dbe950e2ae1202d64dde8fda2792cc62f590abbd2476772956b7dabfdb8f3a1", "Games/NepomniachtchiI_Selected.pgn": "7f66197e76df0c382235876f5a7a5b1464ebdc8644175ebf74cef97ce7ae0aaa", "Games/Openings/8zC-book_dcc.pgn": "7cd6fa72c56798f688bcfbe684efb5e96df14c535f5fee214d29c5a9e7dfc153", "Games/Openings/8zC-endeval.pgn": "757edbb53479543d67d652d6c7167d838eed1ed4ef34d777f37ed32649325982", "Games/Openings/8zC-raw.pgn": "044b84424ff573fd021d42558abbeddbe086a7809dbd8290cf121ae9ad9f17a3", "Games/PolgarJ_Selected.pgn": "0018d095e999be2643acd7f08e75642082a5652383fc10ba86bf8ee07e3b4523", "Games/Stockfish_Selected.pgn": "7bfad8e923bafad091522919a6f86fd4f4790f98ff7e095dd0e4440f85eb1731", "Games/TCEC/TCEC_Season_27_-_Superfinal_97_clean.pgn": "e67f7ca5e86ab9ef1f367291ce7a258ca5ebc6bf04225fea42a32d84d38a5438", "Games/TCEC/TCEC_Season_27_-_Superfinal_97_opt.pgn": "1dcdb9fe85288c6f099ef7ae4d3ed22687b7a034276e16dccc3782b8d2705a14", "Games/TCEC/TCEC_Season_27_-_Superfinal_97_org.pgn": "68ee6910661350ca9c6f3f4301c6153de0ab40155c8f7c4f4b5b65ebdb6f13b5", "Games/TCEC/TCEC_SuFi_Gane_Collection.pgn": "fd4a5f4ec162fa8dd456e20119cb886e17c293f6e1829214e2b071702c2026a0", "Games/TCEC_Cup14_SF_vs_Lc0_2024.pgn": "24e48a1b04997f3d0713af42e1a75253239d2aa5e2a55ac416766ca47b2fff7d", "Games/TCEC_Cup14_WhiteWins_2024.pgn": "2dfeb968d09a114a24c98deb8cf8f8420797bce2959030a0a788b3123108de48", "Games/TCEC_Season27_BlackWins_2022.pgn": "fc905033cda02444bbf614022acb31602755333be6f5aa068410c5452adcd93f", "Games/TCEC_Season27_WhiteWins_2022.pgn": "5aef3187e143a28aa45cd97b1e3d6a7f46ad3f69a9bc9a680f6758915ea4f954", "Games/TCEC_SuFi_and_Stockfish.pgn": "6dae870b05487052514d17ec949163ae2ee7edfbeb760e4d9a231341ac120bf9", "Games/TopLines/8zC-book_dcc_flat.pgn": "7d4d67c9a8ca8b3456c586e74744ad6397725154be724dc98adec306981cb809", "Games/TopLines/8zC-book_endeval_flat.pgn": "ee403ce3c14f33e922dbc6ae371fb37298141b75f729da9f60afda5e1760adf7", "Games/TopLines/8zC-book_raw_flat.pgn": "b1234b40d51c5ecad354b22d01092a439ae101f0d70f7ee6a0adc7fd2cfb5d24", "Games/TopLines/Nf3_top_26_moves.pgn": "931ac19506bb2bd2300fd1218eccf88164fcebf61dbfef66e4a94160c472fb0e", "Games/TopLines/c4_top_43_moves.pgn": "af0a391cd6675873d599db729967b1d9da1fe86eaa321e787ad43d0a8f833498", "Games/TopLines/d4_top_22_moves.pgn": "22526fc4d3b1ca6a96d71de501a23c73ecd8e4893b390cfb8bbe6ee3e2f9b3eb", "Games/TopLines/d4_top_27_moves.pgn": "b2c23cfb657b4f95ba29c64555fa834e6ae8d7b7be9804d6773cbb4016358c3f", "Games/TopLines/e4_top_62_moves.pgn": "58a433dee6dc5a56600a289336a7e1a96f0c353e8035bd9b8547d4936bad30d7", "Games/Various_Games.pgn": "308dd8077bf8feeede4e379af0d78234ddcb43eb1901afd6a3dbbceb608b8eea", "config/bots.json": "fe7e18a0530e1ae67cb01e780e265559d126e733620ab30a504076b792a1672a", "config/coach.json": "1a26ad35ae208873b5407e0069c30f6f60616a52a266e94c8fbfb152aa72f628", "config/dreev-kasparov-cdb-trained-20261204.json": "cbd765d619d6229be515eb36c1a9886c3a43f5e22210ddb233ceeb248dee18a8", "config/dreev-kasparov-review.json": "04b2fe0034fe5c31763af3f87f2e972f3cd33cc084b10bd32542228cf0613f05", "config/review-capablanca-lasker-havana-1921-45-kf8.json": "46fc045812ebc9c3f59929aa52db025a338d1a41f390743078100938bff2e9f2", "config/review-carlsen-aronian-london-2012-50-g6.json": "b8884a817cb191d78e880bf518ac8bcfbe51bc5cc9fb731e8942d8f49b5a26f4", "config/review-carlsen-firouzja-2024-37-nf8.json": "9d4ec1174134d20ac009c5077023696d444ef61a77c07e45e8379dd36262a96f", "config/review-cup14_1_5_47_qb8.json": "21eeb15dbf0c75075f670892d1d0e7d8bfd78f82399fccf6df4882d774e26323", "config/review-gukesh-carlsen-norway-2025-44-f6.json": "510706a7348eda21340af8c8435ebd46cf631aec9ef5056a0d31f8254d045107", "config/review-gukesh-ding-wch-2024-28-qc8.json": "54162eb85f67368bf484f630a11ddd693951c104a2f5585168e05891478346a9", "config/review-kasparov-svidler-2004-47-kd6.json": "34b89311b6e2614447ff60e476de6c0d5ff68945f507cba263116bff3bf60722", "config/review-leko-kramnik-linares-2004-32-rad7.json": "5234553e99f1cb6d8fccc5976fa5f521053c81cad3350d48c49361f2e58ac734", "config/review-su_fi_97_49_rba1.json": "08fc8ea16b3795b2091227e0fa450bdf58938980adc27cc85fb1d750d6b76563", "config/wcc2026-game1-cdb-trained-20261208.json": "1767b811dbb292847425199f3fd452ee4e9b14f5764ffb108c68338cea3403ae", "config/wcc2026-game10-cdb-trained-20261208.json": "4d5e4c248381eb8d9886a35e3f080652c60bb4ffa4327fa7e2b486cc6433c60e", "config/wcc2026-game11-cdb-trained-20261207.json": "b42ebad16202ffcdc1a6f22d07d23bf800a34c20e1cf494b81b7cd709ba42a85", "config/wcc2026-game12-cdb-trained-20261208.json": "b61bbb57962f3f284a1d02a26192d4ddeddd2832d2342695973badfbb54dd02b", "config/wcc2026-game13-cdb-trained-20261208.json": "21e370a031a62bf5f38024155d76d6e30a26c8d1382ab61f749c12438b7e3026", "config/wcc2026-game2-cdb-trained-20261208.json": "0601e41d6ca8b9017f115b82a24f27bc8beaeb5dc55186edf81cf991f9e117bb", "config/wcc2026-game3-cdb-trained-20261208.json": "3d6ee27f65983824545927f38d99b3a64598f3e74bb97fd758642a1b92f83b34", "config/wcc2026-game4-cdb-trained-20261208.json": "dd3e2627c13ad8bd830a77efbcb70a541cfcd08fcb13588fb274445b91ceb714", "config/wcc2026-game5-cdb-trained-20261206.json": "363b5bd91a5c1d728aa50517e3314b16629041b81c9c9761ffc2232d8e1bb53c", "config/wcc2026-game6-cdb-trained-20261206.json": "7c8450da2ddb752aff02a6717ebe20136933cc7cd35f2a9e35b31886bdf366eb", "config/wcc2026-game7-cdb-trained-20261208.json": "7a2342566a120325876a2a5d65867d5b5e68308ea47a02e2285d9dee3eb10f7e", "config/wcc2026-game8-cdb-trained-20261208.json": "ccdc00d41822bfd7c35e6e6d455615ddf81e160b1f66b7df95b8099bc204fba7", "config/wcc2026-game9-cdb-trained-20261208.json": "4a2af7c343deae268c0281aedbc300da2f3bd71a73b9f08c04459927ca135753", "css/8zc-dcc-visualizer.css": "cd740737ea4279a4f8e9828c396bc13b169c419214b569751d648c1b1eed9ed1", "css/8zc-deep.css": "93bd27e253a031120c33e8a699e5cc24988d78079c7fb8461cf68abdc1af067f", "css/8zc-research.css": "6b100b1a9a41f90cd48054befbdef929d6909405846c598796cd229b88073a57", "css/8zc-review.css": "9b725532bdfa5b931f2cf2da2b0fb65854412a21ea7b0db879a6a74485748413", "css/8zc-study.css": "e8ce4db7d46ed202e23ec84f625993ebfef45671bc7fa3d6a95349fef5f867c8", "css/8zc-styles.css": "400106f47268640de7b60b2acaad37568271e6f94c1d3fe3ee0cf644b4cdb4e2", "css/8zc-tournament.css": "b474c5f3fb41b896284f23b49f2a8c66ba0735d5f864e45832d2c5663dcf2534", "css/app-mobile.css": "d8875925dce9b9df5369e54958c27118bed35eb932dc3f404b23cb1518139f9d", "css/chessboard-1.0.0.min.css": "88ddbac0e6052c3749f3ab764fc7737b9cdb243f535c0c972919211f02427e0a", "css/engine-storage.css": "9fb737593da70b41c69d7c5eb08bee728a40f9d2daa7299dbda39df4a3d70dba", "facts.html": "b9de203ac58c56e7492a8b9ebfc906feaee47eaffa54f130d17f3204a613d2a5", "games-info.html": "71e386393bdd298072f9d69f01cd4d0ed2b6b62d3de1845045ac45e741e2aa0b", "icons/ChessBest.ico": "2d606fada1cfa66d794400b1799aa8fef725fd74082e390a5791579cee997762", "icons/apple-touch-icon.png": "d0f77d969d3424c5414ff9e074d0890847e8f870ed3c27915e197b6cd69e81dd", "icons/icon-192.png": "49d7b9002b9bc51499d875ab00a1597d998f59ad453cf0ace6635edf71475289", "icons/icon-512.png": "2cdfbdf633e491ba01c408bbf754b965d418ad4eadf3df3f8208a54111f4ad40", "img/chesspieces/wikipedia/bB.png": "670d669100cf7cfd08c2729d9bebb01b5a4e42dc376e6cb502afe4f05fb4a600", "img/chesspieces/wikipedia/bK.png": "c3addc101ab6f2165857fcd799a5ac728d78f6823d7004c1c7548cb62b84e05c", "img/chesspieces/wikipedia/bN.png": "bd7f71976cd28a7bc0479b551031cde53ede5b5e454d612222c2a184779dfd9a", "img/chesspieces/wikipedia/bP.png": "a375ca340e6c5ad22245a9da1d2ba99e6d27013c6af06423ee1480fb92f17c49", "img/chesspieces/wikipedia/bQ.png": "4071a8569386152a6286a5597ea79039c10f539808433247b3b7d98425f25712", "img/chesspieces/wikipedia/bR.png": "2f94d399fcd37abfa483e282c93aceddbd56780ea325b07fa66ad9a5ce6268f4", "img/chesspieces/wikipedia/wB.png": "c10edcf5ff649c7e89eb91e31a167c9b37c3febae9634caeec472abddaf89bb9", "img/chesspieces/wikipedia/wK.png": "4cdcdd4680a0d527891fb3c831f214de39eee19f43efa13d0c4c54ccd600ab09", "img/chesspieces/wikipedia/wN.png": "539d3d56e9e6486f9f326e6110f723b83c78a3a41bd468f7155ff124ccb0718b", "img/chesspieces/wikipedia/wP.png": "9bf2286c59507adb7a6045c212a6b92a9defd7e9a5bbae30e82bb83216c43cb1", "img/chesspieces/wikipedia/wQ.png": "05cb6801d02f39363977f6d7ae9a40f605b2aa69866e9086868c08e1df17f875", "img/chesspieces/wikipedia/wR.png": "175ea2252a01052113dff85380e8237246448c762ae303ae2a348d971ba0800b", "index.html": "e59ec1a6f8e050d912c069841f58bc360d7aee23831ff7bd9fe4e8555c4e5463", "js/8zc-adaptive-arbitration.js": "576fc282e7f3f82425458decfd00cb3e07abcbfa10fa4c549e6b2ca81df4a97b", "js/8zc-analysis-activity.js": "b08c5d96ce13be8daa3b3b0515b90b08b8e3dff5c0441edc9ad36957ab84c25e", "js/8zc-analysis-controls.js": "bffe1a490ba2f28dce16338b555620a2ca0be926c943a7284825ad862326ae73", "js/8zc-analysis-session.js": "1407d5e9849df70f6ae3c8fa84db8ba0193456b08775c03a39f2406c7da84873", "js/8zc-benchmark.js": "6018ec79eb0b5768768484c93e5f6148b46434ccd4a49c4d66e355cbc78ba177", "js/8zc-cdb-start.js": "b10f716c4f64d5fe803754d8a231b8705b69bbea2aeb68628adf5fcb2d706c04", "js/8zc-cdb-wdl-calibration.js": "d3d4b3c255c00cad8cc76001d334b67170935381d8c148813cbb2f66b7ae8289", "js/8zc-data-core.js": "233e2bfd83c0689e97645a2134de7df63cb8df30638d920879f0f5587c84666a", "js/8zc-data-ui.js": "3d62f3d5edf56012177e3ca43d721e9b10e69885ad7161fb41848180461396c8", "js/8zc-data.js": "94d92fb7be4b86540d3b73c0354b567f7645c64776e6c4a86c2d576b51adc850", "js/8zc-dcc-core.js": "44377d9f0e6d512bd757c5bc3e57872aeebf2cee1b1035da46168aea03bfdd2e", "js/8zc-dcc-visualizer.js": "c5dfa0cfd2a4e8f742f6905c575765a85b0d8237a9a41a6c0668358c7aac790a", "js/8zc-deep-engine.js": "997e76995f8cc8c19dff2b83f7280af4b1833963117088b2a52a03744b2a1bbc", "js/8zc-deep-ui.js": "74d5f2f28ab5acad22b0282922a8d83a73cc6fd6ccbaf5d2247b72ec67902b79", "js/8zc-empirical-arena.js": "965a82f73ac4baf6861d74d8adb410dbaaef38653c9043b57edf2fedaff96fee", "js/8zc-engine-assets-manifest.js": "c3dd1c51520145e74a160bc63df7bc138206b6c92eaa1b9bd3d322b117e3a8b2", "js/8zc-engine-assets-sw.js": "a7c07fb81a6c020c9b37a228242547e60cba9f75bf6dbaba4e94850339f1d5fa", "js/8zc-engine-assets.js": "0d0ea6c61f880aba76e57ea138939d526474f975e5d36ddde7ec2329718e7660", "js/8zc-engine-cards.js": "d7e42585277aa015a76a052e953cecb92fd86bd5f7dc8e5901103da8d608f26f", "js/8zc-engine-memory.js": "3f31afe7652b435583a279926cbc779df0600232a2518f894bd0ef44dc0a363a", "js/8zc-engine-registry.js": "ba912eb872a817ac7827f047928210d6813ab30d97a63aeb2a0b0f482e32f8e5", "js/8zc-engine-storage-ui.js": "dc6f060334c0469701bade7cd6aef77d0f4d08386f53e1a33836cd02b9659a9a", "js/8zc-eval-bar.js": "ce040fdc132b0a56173bb1d7691a48cc98170f03f6d89a15834339ec4a68a326", "js/8zc-evidence-mentor.js": "72db4ca9af0a740d5858c99f186c37adeaf3522355badb3f5a102b7a31b5b95f", "js/8zc-evidence.js": "a7d71c743e00a496149bd110e742969831aa6a4506caf2d023f5e0d798bc26ab", "js/8zc-game-stats-evidence.js": "191178f9b26b5773f5a88476dfbad735a9f00351d281def52f6ff7025eddadce", "js/8zc-game-stats-score.js": "70e5e018f9669a91c4b6ad0fe07cd576f7d579bd8f39171c5a48bbec4d767620", "js/8zc-game-stats-ui.js": "50acb59640b1f3d6c01c879eca8f19dfe97efadaeab2a5fee22e040ae6183ebc", "js/8zc-gemini.js": "28fd7611550ff8c1559bedf873cb5d585d6fd54968bb90c30e6bb13d702fc953", "js/8zc-interface.js": "368a578d321ae4011bf6f66171e81c482965859052b1303116d7f8f1074d44f4", "js/8zc-lab-layout.js": "7f9d60459d8ea48a2e5188923122c140be4ebefa35cdc65241c8d8f1dafcd49a", "js/8zc-lab-shadow-drawer.js": "1694f6a8b3a94828202b76d038d9bca68d9db848d8a125f4cd24e637b0cda5f2", "js/8zc-lab-storage.js": "d6ffe72d65397db35b3c86462e8a2b53a59059110edaa2b9f9b5fe41f9adfeb8", "js/8zc-language.js": "a7a0febbaf2802c36916779a2b7b6308865aa7cd6ca33af6b04e74c67c087314", "js/8zc-mentor-arbitration-bridge.js": "20b61dd1eb76a889fbaf73644134153f8b6b1c68e37d6862dad39423192c5db9", "js/8zc-mentor-calibration-fusion.js": "697d53231e7908e6ba1ae71a46290c6e76a3c5298c2a3abeaea0e3c231148d59", "js/8zc-new-ui.js": "e81dec9a513b9a9e8fb2174bba5638f9397fd8568f9351b50aa399126c8cdbd4", "js/8zc-regression-gate.js": "85c4ca6b57ed117b9e7d4b77a22e1cc2f9e014bb506dda69f2d6a402f365b8b0", "js/8zc-research-ui.js": "896b8bc6f60cd03fe98bd4aea1878f229b271baf0d8b39c089bfa201438bea93", "js/8zc-review-core.js": "9e47282d71a13542abdb0e709edb37827577e4078f274ce9d9c0a8be722c88d3", "js/8zc-review-presentation.js": "7866cafec53e28079a6af7da8d94050c9bef1e7d8382ad4c30398ed0f0114782", "js/8zc-review-registry.js": "dc0cf3c90dcd86f4fd35cea047cfc28542938029caf992fe5857d5c7aabb5eb6", "js/8zc-review-ui.js": "912ef84671b61cf4362e3921e4fcb7357bc644339021bb89c97e8975be6e11dc", "js/8zc-sf-provider.js": "8c43519cbb5f1ad92680029bf7ae2dcb1a34c9d0a70b2e1beab385a40e116e06", "js/8zc-sha256.js": "17f8de683f1d4de6333b6504fc5ff18daffe9fb59250dfff85b97e778292b080", "js/8zc-shadow-arbitration.js": "e8b3caf306cd8c914c50787c77ae658fa36d85c03b0161a3242ec381b1364f8d", "js/8zc-shadow-calibration-evaluator.js": "d2b3161a1e204561f12b6178a93ada0522f1e04787d70d35b4b60e9353dde4a7", "js/8zc-shadow-session-orchestrator.js": "bb3313ece16be7e25d5345dd46ce8de37d8deea301d66fb641154ff883a9e85a", "js/8zc-shadow-telemetry-collector.js": "71017b58d21fe5fe4b9b681a14ba8b65e069e9aed73fefa347f1c3e2464d3b12", "js/8zc-sim-core.js": "628e942eea458a77a8182ed221f1b268c608a1f9d1fc8edb2dae1a5bd5f6e4a5", "js/8zc-sim-runner.js": "1ead056b169225774bb7781af0bc490c7e7e1ef449b8a1c21845a9a06f2b98de", "js/8zc-sim-store.js": "0a075f2a8d88fb87d39972841e9c9448af92a061c0db37b2f2f4997d18b8b274", "js/8zc-study-core.js": "84ffc72786db3a9b3255aaec13cdc3f960b283d2db3a3c062688bc5742f9e585", "js/8zc-study-store.js": "495fc57197aa803b4d1d3e4515542309ac17ca2ef521abe5e49ff3645b70a800", "js/8zc-study-ui.js": "6e5f439ef99ae8dadba652540f619a09758411d8ef5220263e3240ed2af8c1e2", "js/8zc-time-core.js": "b84b347b95cf53b9fb5626b87c2a1bcb13c7ef7a86263e3612fa523b0d3462ec", "js/8zc-tournament-core.js": "532a3f665a77a7b34bb28a464e00cbb18ce8b6134675b1ac1671a7344df643fe", "js/8zc-tournament-ui.js": "dd38cc1ebea2af36e1415e0ef9429f2ea7eef06ccdf282773addb4dd4cb1082c", "js/8zc-utils.js": "ea9236c0eff91086cd3d76caabc1838fea2e39f0dc538068092992479eed06f9", "js/8zc-workspace.js": "3c019c3f783af8e90f3ad39c4d638626c2a13e44f381ea047cf89e62a43be1b1", "js/app-mobile.js": "e4dcdc05d0541251c3af5eab4c07bf39aadc49f97a3ca5d7eb3594a0c590cdd5", "js/boardManager.js": "36600c3fb3456d9bd12a7754dd75e8d0a3060374eec8f5e87471c0b3d91c290f", "js/chess.min.js": "7aa430df2b9311849040851adef30c4de49f6c8cefdb80645a4262f1f95c445f", "js/chessboard-1.0.0.min.js": "43fcec79e2abf35790f30f4f1207d8157d50493013dcaa97ad631c340bd71fdc", "js/evalOverlay.js": "1eba14113d9fc02b204745dc8541d3937c1bb280009e65566bed9508d5ab6acc", "js/gameLoader.js": "22545278e11b1563fc102000d03618e964d7beb7c860555f10ad72d053ee0aeb", "js/init.js": "ccbb667b1d3f19aa3ea3cb6a9d880f1d1e0921ce531c6cca40c12bf15ac80353", "js/jquery-3.6.0.min.js": "ce9d07500ad91ec2b524c270764ec4c9a33e78320d8d374ec400ede488f6251b", "js/pgnIO.js": "50771cc9c39027ead2614062cae89610d6f6c8e9dc6414266f2c91599173049c", "js/state.js": "a538eabcf5b8e6374400cfe0058ccfebc92047b76fd26027cbaf4fdac65e39bc", "js/uiSettings.js": "51be71b72c628e7b5daeaeaa957753e1a68fea3508d803d0d341ca6e84b6a438", "manifest.webmanifest": "0d62b045f424402b5f598c9bb46fd027bdaff986287d9e9d27e83ec905738a23", "pwa.js": "e3abfd881da0b82480de520c9fba6f972c02cfc8643e42517fa79b5de7c58a4e", "research/benchmark-fixtures.json": "75ff872c836818d50c51065a2200a9e3e3a05eee64035850fa238da655ff78d5", "vendor/stockfish/stockfish-18-lite-single.js": "2c02445abf3a13af1c5cb5a2be80ef0d62c3b3e1903823a10b7d6ddb87a94a15", "vendor/stockfish/stockfish-18-lite-single.wasm": "a8fbc05ec6920b56d7485826dcb02c5ffd2826bcbf751cf973046f237a9096f1"};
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
