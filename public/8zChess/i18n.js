/* 8zChess Web PWA — Bilingual SL / EN Dictionary & Persistence (BD x AI Lab) */

export const I18N = {
  en: {
    appSubtitleReady: '{strength} · {tc} · 8zVC WASM-SIMD128',
    appSubtitleLoading: 'Loading 8zVC NNUE ({pct}%) · {mb} / 52.4 MB',
    appSubtitleCache: 'Initializing 8zVC NNUE from cache...',
    appSubtitleError: 'Engine error — click Settings',
    nnueDownloading: 'One-time NNUE download: {loaded} / {total} MB ({pct}%) — cached offline afterwards',
    nnueDecompressing: 'Verifying SHA-256 & decompressing 8zVC NNUE into WASM...',
    nnueReadyFresh: '8zVC (C110_CV) WASM-SIMD128 ready · Hash 64 MB · NNUE cached offline',
    nnueReadyCached: '8zVC (C110_CV) ready from offline cache · Hash 64 MB',

    // Header & nav
    flipBoard: 'Flip board',
    settingsAbout: 'Settings & About',
    hideOverlays: 'Hide',
    showOverlays: 'Show',
    navStart: 'First move',
    navPrev: 'Previous move',
    navNext: 'Next move',
    navEnd: 'Latest move',

    // 3x3 Grid
    undo: 'Undo',
    exportBtn: 'Export',
    newGame: 'New',
    hint: 'Hint',
    stop: 'Stop',
    analysis: 'Analysis',
    load: 'Load',
    moves: 'Moves',
    thinking: 'Thinking',
    settings: 'Settings',

    // Sides & Modes
    white: 'White',
    black: 'Black',
    random: 'Random',
    human: 'Human',
    you: 'You',
    twoPlayers: '2 Players',
    engineVsEngine: '8zVC vs 8zVC',
    modeWhite: 'White vs 8zVC',
    modeBlack: 'Black vs 8zVC',
    modeRandom: 'Random vs 8zVC',
    mode2P: '2 Players',
    modeEvE: '8zVC vs 8zVC',
    modePlayLearnWhite: 'Play & Learn (White)',
    modePlayLearnBlack: 'Play & Learn (Black)',

    // Strengths
    strCasual: 'Casual',
    strClub: 'Club',
    strStrong: 'Strong',
    strMax: 'Max Power',
    strMaxFull: 'Max Power 8zVC',

    // Status strip
    toMove: '{side} to move',
    checkSuffix: ' · CHECK!',
    engineThinking: '8zVC thinking...',
    hintSearching: 'Finding best hint...',
    evaluatingPlayLearn: 'Evaluating your candidates ({done}/{total})...',
    reviewingPly: 'Reviewing ply {ply}/{total}',
    tournamentBadge: 'Tournament',
    pause: 'Pause',
    resume: 'Resume',
    playLearnPick: 'Play & Learn · Pick {picked}/{target}',
    playLearnFirstTry: '1st: {hits}/{total}',
    playLearnAlreadyTried: 'Already tried that move — pick a new one!',
    playLearnPlayed: 'Played {san} ★ ({score}) · {summary}',
    playLearnNoneGood: 'None of those {n} is good enough — pick {next} other moves! (Try #{attempt})',
    playLearnPitch: "Play your top three moves and I'll play your top one. If none is good I'll tell you to pick three other ones, and we'll repeat it until you get at least one good move ;)",
    playLearnBestHeader: 'PLAY & LEARN · BEST: {san} ({score})',
    wakeLockActive: 'Wake Lock ON',

    // Terminal statuses
    checkmate: 'Checkmate — {winner} wins',
    stalemate: 'Draw — Stalemate',
    drawThreefold: 'Draw — Threefold repetition',
    drawFiftyMove: 'Draw — 50-move rule',
    drawInsufficient: 'Draw — Insufficient material',
    timeout: 'Time out — {winner} wins',

    // Panels
    movesHeading: 'MOVES ({ply}/{total})',
    movesEmpty: 'No moves yet. Tap or drag a piece to play, or turn on Analysis for live Top-5 evals.',
    thinkingEmpty: 'Tap Analysis for live MultiPV-5 lines & on-board badges, or Hint for the best move.',
    thinkingWaiting: 'Waiting for 8zVC (C110_CV) WASM-SIMD128 to finish loading...',

    // Modals
    cancel: 'Cancel',
    done: 'Done',
    close: 'Close',

    // New Game modal
    newGameTitle: 'New Game',
    secSideMode: 'SIDE & GAME MODE',
    secPlayLearn: 'PLAY & LEARN (3-MOVE TRAINER)',
    playLearnToggleLabel: 'Play & Learn mode',
    playLearnToggleDesc: 'Pick 3 candidate moves each turn; 8zVC evaluates all 3 and plays your best good move (≤ 60 cp loss).',
    secTimeControl: 'TIME CONTROL',
    secStrength: 'STRENGTH · 8zVC (C110_CV · HASH 64 MB)',
    startGame: 'Start Game',

    // Load modal
    loadTitle: 'Load Game / Position',
    tabTop20: 'Top 20 · ChessBest.org',
    tabCustom: 'PGN / FEN / File',
    searchPlaceholder: 'Search player, event, year, ECO...',
    loadCustomIntro: 'Import a chess game (PGN) or board position (FEN) from a file, clipboard, or direct text.',
    uploadFile: 'Load .pgn / .fen file',
    pasteClipboard: 'Paste',
    mateIn2Fen: 'Mate-in-2 FEN',
    clear: 'Clear',
    loadPlaceholder: 'Paste PGN moves or a FEN string here...',
    loadSubmit: 'Load Position / Game',
    errEmptyInput: 'Input is empty.',
    errEmptyClipboard: 'Clipboard is empty or blocked by browser.',
    errReadFile: 'Could not read selected file.',
    errParsePgnFen: 'Could not parse valid FEN or PGN. Check syntax and legal moves.',
    noGamesFound: 'No matching games found.',

    // Export modal
    exportTitle: 'Export PGN / FEN',
    pgnLabel: 'GAME PGN',
    fenLabel: 'CURRENT FEN',
    copyPgn: 'Copy PGN',
    downloadPgn: 'Download .pgn',
    copyFen: 'Copy FEN',
    copied: 'Copied!',

    // Promotion modal
    promoteTitle: 'Promote Pawn',
    queen: 'Queen (Q)',
    rook: 'Rook (R)',
    bishop: 'Bishop (B)',
    knight: 'Knight (N)',

    // Settings & About modal
    settingsTitle: 'Settings & About',
    secLanguage: 'LANGUAGE',
    secGameplay: 'GAMEPLAY & ENGINE',
    secTournament: 'Tournament Rules',
    secTournamentDesc: 'OFF (default): 0:00 turns red as visual guide only and play continues. ON: 0:00 forfeits the game, and Undo/Hint are locked during play.',
    secEvalFormat: 'EVAL FORMAT',
    fmtCentipawns: 'Centipawns (+45)',
    fmtPawns: 'Pawns (+0.45)',
    secAnalysisTime: 'ANALYSIS TIME (MULTIPV 5)',
    secAnalysisDesc: 'Continuously deepens MultiPV-5 on-board badges & lines up to the selected target (Hint stays fast). Uses Screen Wake Lock when supported.',
    secBoardTheme: 'BOARD THEME',
    themeBlue: 'Blue',
    themeBlueSub: 'Default',
    themeGreen: 'Green',
    themeGreenSub: 'ChessBest',
    themeWood: 'Wood',
    themeWoodSub: 'Classic',
    themeSlate: 'Slate',
    themeSlateSub: 'Monochrome',
    secAbout: 'ABOUT & ENGINE ARCHITECTURE',
    aboutEngineLine: '8zVC (C110_CV) · NNUE v109 · WASM-SIMD128 · Hash 64 MB · 0-Float Q10 DCC-TM',
    aboutHonestNote: 'Browser WASM-SIMD128 runs single-threaded (~217k nps, Hash 64 MB, bit-exact bench 14 = 3,749,873, MIT + CC0-1.0). For multi-threaded native speed on Apple Silicon / iPhone / iPad, the native iOS 8zChess app is available.',
    aboutNnueStatus: 'NNUE v109 (52.44 MB · SHA-256 066c172e... · CC0-1.0): {status}',
    statusReady: 'READY',
    statusCached: 'CACHED OFFLINE',
    statusLoading: 'LOADING',
    clearCacheBtn: 'Clear offline NNUE cache',
    cacheCleared: 'Offline NNUE cache cleared.',
    aboutViridithasPrefix: 'Built on open-source ',
    aboutViridithasSuffix: ' v20.0.0 (Cosmo Bobak · MIT · NNUE CC0-1.0, commit 0631113e). Extended by BD × AI Lab with 8zVC C110_CV 0-Float Q10 DCC-TM, MultiPV-5 Smart Quality Filter, and Play & Learn. Zero GPL code, 100% self-hosted.',
    footerBuiltOn: 'Built on',
    backToHome: 'MDL×DCC.org Home',
    day1Label: '1d',
  },

  sl: {
    appSubtitleReady: '{strength} · {tc} · 8zVC WASM-SIMD128',
    appSubtitleLoading: 'Nalagam 8zVC NNUE ({pct} %) · {mb} / 52,4 MB',
    appSubtitleCache: 'Zaganjam 8zVC NNUE iz predpomnilnika...',
    appSubtitleError: 'Napaka motorja — odpri Nastavi',
    nnueDownloading: 'Enkratni prenos NNUE: {loaded} / {total} MB ({pct} %) — nato shranjeno za offline zagon',
    nnueDecompressing: 'Preverjam SHA-256 in razpakiram 8zVC NNUE v WASM...',
    nnueReadyFresh: '8zVC (C110_CV) WASM-SIMD128 pripravljen · Hash 64 MB · NNUE v predpomnilniku',
    nnueReadyCached: '8zVC (C110_CV) pripravljen iz predpomnilnika · Hash 64 MB',

    // Header & nav
    flipBoard: 'Obrni šahovnico',
    settingsAbout: 'Nastavi in o programu',
    hideOverlays: 'Skrij',
    showOverlays: 'Prikaži',
    navStart: 'Začetek partije',
    navPrev: 'Prejšnja poteza',
    navNext: 'Naslednja poteza',
    navEnd: 'Zadnja poteza',

    // 3x3 Grid
    undo: 'Razveljavi',
    exportBtn: 'Izvozi',
    newGame: 'Nova',
    hint: 'Namig',
    stop: 'Ustavi',
    analysis: 'Analiza',
    load: 'Naloži',
    moves: 'Poteze',
    thinking: 'Misli',
    settings: 'Nastavi',

    // Sides & Modes
    white: 'Beli',
    black: 'Črni',
    random: 'Naključno',
    human: 'Človek',
    you: 'Ti',
    twoPlayers: '2 igralca',
    engineVsEngine: '8zVC vs 8zVC',
    modeWhite: 'Beli proti 8zVC',
    modeBlack: 'Črni proti 8zVC',
    modeRandom: 'Naključno proti 8zVC',
    mode2P: '2 igralca',
    modeEvE: '8zVC vs 8zVC',
    modePlayLearnWhite: 'Igraj in se uči (Beli)',
    modePlayLearnBlack: 'Igraj in se uči (Črni)',

    // Strengths
    strCasual: 'Casual',
    strClub: 'Club',
    strStrong: 'Strong',
    strMax: 'Max Power',
    strMaxFull: 'Max Power 8zVC',

    // Status strip
    toMove: '{side} na potezi',
    checkSuffix: ' · ŠAH!',
    engineThinking: '8zVC razmišlja...',
    hintSearching: 'Iščem najboljši namig...',
    evaluatingPlayLearn: 'Ocenjujem tvoje poteze ({done}/{total})...',
    reviewingPly: 'Pregled poteze {ply}/{total}',
    tournamentBadge: 'Turnir',
    pause: 'Premor',
    resume: 'Nadaljuj',
    playLearnPick: 'Igraj in se uči · Izbira {picked}/{target}',
    playLearnFirstTry: '1. poskus: {hits}/{total}',
    playLearnAlreadyTried: 'Ta poteza je že bila preizkušena — izberi drugo!',
    playLearnPlayed: 'Odigrano {san} ★ ({score}) · {summary}',
    playLearnNoneGood: 'Nobena od teh {n} ni dovolj dobra — izberi {next} druge! (Poskus #{attempt})',
    playLearnPitch: 'Predlagaj svoje 3 najboljše poteze, jaz pa odigram tvojo najboljšo. Če nobena ni dobra, ti povem, da izbereš 3 druge — ponavljava, dokler ne najdeš vsaj ene dobre poteze ;)',
    playLearnBestHeader: 'IGRAJ IN SE UČI · NAJBOLJŠA: {san} ({score})',
    wakeLockActive: 'Zaslon buden',

    // Terminal statuses
    checkmate: 'Šah-mat — zmaga {winner}',
    stalemate: 'Remi — Pat',
    drawThreefold: 'Remi — 3× ponovitev pozicije',
    drawFiftyMove: 'Remi — pravilo 50 potez',
    drawInsufficient: 'Remi — premalo materiala',
    timeout: 'Čas je potekel — zmaga {winner}',

    // Panels
    movesHeading: 'POTEZE ({ply}/{total})',
    movesEmpty: 'Še ni potez. Klikni ali povleci figuro za igro, ali vklopi Analizo za žive Top-5 ocene.',
    thinkingEmpty: 'Vklopi Analizo za žive MultiPV-5 linije in ocene na poljih ali Namig za najboljšo potezo.',
    thinkingWaiting: 'Čakam, da se 8zVC (C110_CV) WASM-SIMD128 naloži...',

    // Modals
    cancel: 'Prekliči',
    done: 'Končano',
    close: 'Zapri',

    // New Game modal
    newGameTitle: 'Nova igra',
    secSideMode: 'STRAN IN NAČIN IGRE',
    secPlayLearn: 'IGRAJ IN SE UČI (3-POTEZNI TRENER)',
    playLearnToggleLabel: 'Igraj in se uči',
    playLearnToggleDesc: 'Vsako potezo predlagaj 3 kandidate; 8zVC oceni vse 3 in odigra tvojo najboljšo dobro potezo (≤ 60 cp izgube).',
    secTimeControl: 'ČAS IGRANJA',
    secStrength: 'JAKOST · 8zVC (C110_CV · HASH 64 MB)',
    startGame: 'Začni igro',

    // Load modal
    loadTitle: 'Naloži partijo / pozicijo',
    tabTop20: 'Top 20 · ChessBest.org',
    tabCustom: 'PGN / FEN / Datoteka',
    searchPlaceholder: 'Išči igralca, turnir, leto, ECO...',
    loadCustomIntro: 'Uvozi šahovsko partijo (PGN) ali pozicijo (FEN) iz datoteke, odložišča ali neposrednega besedila.',
    uploadFile: 'Naloži .pgn / .fen',
    pasteClipboard: 'Prilepi',
    mateIn2Fen: 'Mat v 2 FEN',
    clear: 'Počisti',
    loadPlaceholder: 'Tukaj prilepi PGN poteze ali FEN zapis...',
    loadSubmit: 'Naloži pozicijo / partijo',
    errEmptyInput: 'Vnos je prazen.',
    errEmptyClipboard: 'Odložišče je prazno ali blokirano v brskalniku.',
    errReadFile: 'Izbrane datoteke ni bilo mogoče prebrati.',
    errParsePgnFen: 'Ni mogoče prebrati veljavnega FEN ali PGN zapisa. Preveri sintakso in legalnost potez.',
    noGamesFound: 'Nobena partija ne ustreza iskanju.',

    // Export modal
    exportTitle: 'Izvozi PGN / FEN',
    pgnLabel: 'PARTIJA PGN',
    fenLabel: 'TRENUTNI FEN',
    copyPgn: 'Kopiraj PGN',
    downloadPgn: 'Prenesi .pgn',
    copyFen: 'Kopiraj FEN',
    copied: 'Kopirano!',

    // Promotion modal
    promoteTitle: 'Promocija kmeta',
    queen: 'Dama (Q)',
    rook: 'Trdnjava (R)',
    bishop: 'Lovec (B)',
    knight: 'Skakač (N)',

    // Settings & About modal
    settingsTitle: 'Nastavi in o programu',
    secLanguage: 'JEZIK',
    secGameplay: 'IGRANJE IN MOTOR',
    secTournament: 'Turnirska pravila',
    secTournamentDesc: 'IZKLOPLJENO (privzeto): ura 0:00 se le rdeče obarva kot orientacija, igra teče naprej brez blokade. VKLOPLJENO: 0:00 zaključi partijo, Razveljavi in Namig sta med igro zaklenjena.',
    secEvalFormat: 'ZAPIS OCENE',
    fmtCentipawns: 'Stotinke (+45)',
    fmtPawns: 'Kmeti (+0.45)',
    secAnalysisTime: 'ČAS ANALIZE (MULTIPV 5)',
    secAnalysisDesc: 'Neprekinjeno poglablja MultiPV-5 ocene na šahovnici in linije do izbranega časa (Namig ostane hiter). Uporablja Screen Wake Lock, če ga brskalnik podpira.',
    secBoardTheme: 'BARVA ŠAHOVNICE',
    themeBlue: 'Modra',
    themeBlueSub: 'Privzeta',
    themeGreen: 'Zelenkasta',
    themeGreenSub: 'ChessBest',
    themeWood: 'Rjavkasta',
    themeWoodSub: 'Klasična',
    themeSlate: 'Siva',
    themeSlateSub: 'Monokrom',
    secAbout: 'O PROGRAMU IN LICENCE',
    aboutEngineLine: '8zVC (C110_CV) · NNUE v109 · WASM-SIMD128 · Hash 64 MB · 0-Float Q10 DCC-TM',
    aboutHonestNote: 'Brskalniški WASM-SIMD128 teče eno-nitno (~217k nps, Hash 64 MB, bit-exact bench 14 = 3.749.873, MIT + CC0-1.0). Za večnitno nativno hitrost na Apple Silicon / iPhone / iPad je na voljo nativna iOS aplikacija 8zChess.',
    aboutNnueStatus: 'NNUE v109 (52,44 MB · SHA-256 066c172e... · CC0-1.0): {status}',
    statusReady: 'PRIPRAVLJEN',
    statusCached: 'V PREDPOMNILNIKU',
    statusLoading: 'NALAGANJE',
    clearCacheBtn: 'Počisti offline NNUE predpomnilnik',
    cacheCleared: 'Offline NNUE predpomnilnik je počiščen.',
    aboutViridithasPrefix: 'Osnovano na odprtokodnem motorju ',
    aboutViridithasSuffix: ' v20.0.0 (Cosmo Bobak · MIT · NNUE CC0-1.0, commit 0631113e). Nadgradil BD × AI Lab z 8zVC C110_CV 0-Float Q10 DCC-TM, pametnim filtrom Top-5 ocen in načinom Igraj in se uči. Brez GPL kode, 100 % samostojno.',
    footerBuiltOn: 'Osnovano na motorju',
    backToHome: 'Domov na MDL×DCC.org',
    day1Label: '1 dan',
  },
};

export function detectInitialLanguage(savedLang) {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'sl' || q === 'en') return q;
  } catch (_) {}
  if (savedLang === 'sl' || savedLang === 'en') return savedLang;
  try {
    const siteLang = localStorage.getItem('mdlxdcc-lang');
    if (siteLang === 'sl' || siteLang === 'en') return siteLang;
  } catch (_) {}
  const nav = (navigator.language || '').toLowerCase();
  return nav.startsWith('sl') ? 'sl' : 'en';
}

export function t(lang, key, vars = null) {
  const dict = I18N[lang] || I18N.en;
  let text = dict[key] ?? I18N.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}
