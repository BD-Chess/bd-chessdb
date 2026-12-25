/* Deep-Time Canvas Explorer v1 (WH-54 · 300,000 BCE – 2036 CE)
 * 60 FPS Logarithmic / Linear Interactive Atlas
 * Curves: Energy capture (kcal/day), Largest community/city, Information compressibility/throughput
 * Sources: Morris (2013), Smil (2017), Chandler/Modelski urban estimates, Shannon compression regimes
 */
(function () {
  'use strict';

  var MIN_YEAR = -300000;
  var MAX_YEAR = 2036;
  var LOG_REF = 2046; // Keeps Part 11 (2026-2036) cleanly proportional (~6.7% width) on log axis
  var LOG_MAX = Math.log10(LOG_REF - MIN_YEAR); // ~5.48007
  var LOG_MIN = Math.log10(LOG_REF - MAX_YEAR); // 1.00000

  var ERAS = [
    { num: '01', start: -300000, end: -20000, cards: 14, file: '01_deep_humanity_300000_20000_bce.html', darkColor: '#69d7ff', lightColor: '#0284c7',
      en: 'Deep Humanity', sl: 'Globoka človeškost',
      summaryEn: 'Foraging bands, controlled fire, symbolic art, and global dispersal.',
      summarySl: 'Nabiralniške skupine, nadzorovan ogenj, simbolna umetnost in razselitev po svetu.' },
    { num: '02', start: -20000, end: -10000, cards: 10, file: '02_ice_age_transition_20000_10000_bce.html', darkColor: '#57e39f', lightColor: '#059669',
      en: 'Ice Age Transition', sl: 'Prehod iz ledene dobe',
      summaryEn: 'Retreating glaciers, drowned coasts, Natufian settlements, Younger Dryas.',
      summarySl: 'Umik ledenikov, potopljene obale, natufijska naselja, mlajši drias.' },
    { num: '03', start: -10000, end: -3000, cards: 7, file: '03_agriculture_10000_3000_bce.html', darkColor: '#f3c95b', lightColor: '#d97706',
      en: 'Agriculture', sl: 'Kmetijstvo in vasi',
      summaryEn: 'Domestication of crops & animals, storage, villages, copper, proto-cities.',
      summarySl: 'Udomačitev rastlin in živali, zaloge, vasi, baker in prva mesta.' },
    { num: '04', start: -3000, end: -1000, cards: 20, file: '04_ancient_world_3000_1000_bce.html', darkColor: '#ffb36b', lightColor: '#ea580c',
      en: 'Ancient World', sl: 'Stari svet',
      summaryEn: 'Writing, taxation, bronze trade webs, palace empires, Bronze Age collapse.',
      summarySl: 'Pisava, davki, bronaste trgovske mreže, palačni imperiji in bronasti zlom.' },
    { num: '05', start: -1000, end: 500, cards: 15, file: '05_classical_world_1000_bce_500_ce.html', darkColor: '#b69cff', lightColor: '#7c3aed',
      en: 'Classical / Axial', sl: 'Klasični / osni svet',
      summaryEn: 'Iron, alphabets, Axial ethics, Rome & Han million-scale metropolises.',
      summarySl: 'Železo, abeceda, osna etika, Rim in Han kot milijonski metropoli.' },
    { num: '06', start: 500, end: 1500, cards: 10, file: '06_medieval_world_500_1500.html', darkColor: '#69d7ff', lightColor: '#0369a1',
      en: 'Medieval Worlds', sl: 'Srednjeveški svetovi',
      summaryEn: 'Paper, universities, Caliphates & Song science, Pax Mongolica, Black Death.',
      summarySl: 'Papir, univerze, kalifati in dinastija Song, Pax Mongolica, črna smrt.' },
    { num: '07', start: 1500, end: 1800, cards: 6, file: '07_early_modern_1500_1800.html', darkColor: '#f3c95b', lightColor: '#b45309',
      en: 'Early Modern', sl: 'Zgodnji novi vek',
      summaryEn: 'Movable type, oceanic empires, Columbian Exchange, scientific method.',
      summarySl: 'Tisk s premičnimi črkami, oceanski imperiji, kolumbovska izmenjava, znanost.' },
    { num: '08', start: 1800, end: 1900, cards: 5, file: '08_industrial_age_1800_1900.html', darkColor: '#ff6f91', lightColor: '#e11d48',
      en: 'Industrial Fire', sl: 'Industrijski ogenj',
      summaryEn: 'Coal, steam railways, steel, telegraph, electricity, fossil energy surge.',
      summarySl: 'Premog, železnice, jeklo, telegraf, elektrika in skok fosilne energije.' },
    { num: '09', start: 1900, end: 2000, cards: 10, file: '09_machine_age_1900_2000.html', darkColor: '#57e39f', lightColor: '#047857',
      en: 'Machine Century', sl: 'Stoletje strojev',
      summaryEn: 'Aviation, antibiotics, total war, nuclear fire, microprocessors, the Web.',
      summarySl: 'Letalstvo, antibiotiki, totalna vojna, jedrska doba, mikroprocesorji, splet.' },
    { num: '10', start: 2000, end: 2026, cards: 11, file: '10_digital_ai_age_2000_2026.html', darkColor: '#b69cff', lightColor: '#6d28d9',
      en: 'Digital / AI Age', sl: 'Digitalna / AI doba',
      summaryEn: 'Smartphones, cloud society, genomics, generative AI & global nervous system.',
      summarySl: 'Pametni telefoni, oblak, genomika, generativni AI in planetarni živčni sistem.' },
    { num: '11', start: 2026, end: 2036, cards: 18, file: '11_one_possible_branch_2026_2036.html', darkColor: '#ff6f91', lightColor: '#be123c', scenario: true,
      en: 'Possible Branch (Scenario)', sl: 'Možna veja (scenarij)',
      summaryEn: 'Scenario only (not prediction): AI8/DCC governance, justice & human-AI path.',
      summarySl: 'Samo scenarij (ne napoved): AI8/DCC upravljanje, pravičnost in sobivanje z AI.' }
  ];

  // Civilizational series anchors:
  // energy: kcal/capita/day (leading-core upper envelope, Morris 2013 & Smil 2017)
  // city: largest urban settlement / community size (Chandler, Modelski, Morris)
  // info: normalized log-scale knowledge compressibility & throughput index 0..100
  var ANCHORS = [
    { y: -300000, energy: 2800,   city: 40,       info: 4,   regEn: 'Oral & hearth memory',            regSl: 'Ustni spomin in ognjišče' },
    { y: -150000, energy: 3200,   city: 60,       info: 7,   regEn: 'Oral craft & regional maps',      regSl: 'Ustno znanje in obalni zemljevidi' },
    { y: -80000,  energy: 3600,   city: 90,       info: 10,  regEn: 'Symbolic pigments & beads',       regSl: 'Simbolni pigmenti in okras' },
    { y: -35000,  energy: 4000,   city: 140,      info: 14,  regEn: 'Cave art & lunar tallies',        regSl: 'Jamska umetnost in zareze' },
    { y: -20000,  energy: 4200,   city: 180,      info: 15,  regEn: 'Ice-age visual storytelling',     regSl: 'Ledenodobno vizualno pripovedovanje' },
    { y: -10000,  energy: 5200,   city: 450,      info: 18,  regEn: 'Ritual sites & settled oral',     regSl: 'Obredni centri in stalni ustni spomin' },
    { y: -6000,   energy: 7500,   city: 6000,     info: 22,  regEn: 'Clay tokens & village storage',   regSl: 'Glineni žetoni in vaške zaloge' },
    { y: -3000,   energy: 12000,  city: 50000,    info: 29,  regEn: 'Writing: cuneiform & ledgers',    regSl: 'Pisava: klinopis in državni zapisi' },
    { y: -1500,   energy: 18000,  city: 80000,    info: 34,  regEn: 'Palace archives & treaties',      regSl: 'Palačni arhivi in diplomacija' },
    { y: -800,    energy: 20500,  city: 120000,   info: 40,  regEn: 'Alphabetic compression',          regSl: 'Abecedna stisljivost govora' },
    { y: -400,    energy: 24000,  city: 250000,   info: 43,  regEn: 'Scrolls, logic & axial canon',    regSl: 'Zvitki, logika in osni kanoni' },
    { y: 100,     energy: 31000,  city: 1000000,  info: 47,  regEn: 'Libraries & imperial roads',      regSl: 'Knjižnice in cesarske ceste' },
    { y: 500,     energy: 26000,  city: 500000,   info: 46,  regEn: 'Codex preservation networks',     regSl: 'Kodeksi in ohranjanje znanja' },
    { y: 1100,    energy: 29500,  city: 1000000,  info: 53,  regEn: 'Paper, woodblock & universities', regSl: 'Papir, lesorezni tisk in univerze' },
    { y: 1400,    energy: 27500,  city: 500000,   info: 55,  regEn: 'Manuscript guilds & algebra',     regSl: 'Rokopisne delavnice in algebra' },
    { y: 1500,    energy: 30000,  city: 670000,   info: 61,  regEn: 'Movable-type printing press',     regSl: 'Tiskarski stroj s premičnimi črkami' },
    { y: 1700,    energy: 33000,  city: 750000,   info: 67,  regEn: 'Scientific journals & maps',      regSl: 'Znanstvene revije in kartografija' },
    { y: 1800,    energy: 38000,  city: 1100000,  info: 71,  regEn: 'Mass print & steam presses',      regSl: 'Množični tisk in parni stroji' },
    { y: 1850,    energy: 56000,  city: 2300000,  info: 77,  regEn: 'Electricity: telegraph wires',    regSl: 'Elektrika: telegraf in hitra pošta' },
    { y: 1900,    energy: 92000,  city: 6500000,  info: 82,  regEn: 'Telephone, radio & cinema',       regSl: 'Telefon, radio in film' },
    { y: 1950,    energy: 175000, city: 12300000, info: 87,  regEn: 'Computers & Shannon bits',        regSl: 'Računalniki in Shannonovi biti' },
    { y: 1990,    energy: 222000, city: 32500000, info: 91,  regEn: 'Personal computing & networks',   regSl: 'Osebni računalniki in omrežja' },
    { y: 2000,    energy: 230000, city: 34400000, info: 93,  regEn: 'Global Web & lossless digital',   regSl: 'Svetovni splet in digitalni arhiv' },
    { y: 2026,    energy: 242000, city: 37500000, info: 97,  regEn: 'Digital / AI synthesis',          regSl: 'Digitalno / AI sinteza znanja' },
    { y: 2036,    energy: 280000, city: 42000000, info: 100, regEn: 'Scenario: verified human-AI',     regSl: 'Scenarij: preverjeno sodelovanje z AI' }
  ];

  var MILESTONES = [
    { y: -280000, file: '01_deep_humanity_300000_20000_bce.html', card: 'card-02', en: 'Stone & fire memory', sl: 'Kamen in ogenj' },
    { y: -35000,  file: '01_deep_humanity_300000_20000_bce.html', card: 'card-14', en: 'Ice-age cave art', sl: 'Jamska umetnost' },
    { y: -11000,  file: '02_ice_age_transition_20000_10000_bce.html', card: 'card-10', en: 'Younger Dryas hinge', sl: 'Mlajši drias' },
    { y: -9500,   file: '03_agriculture_10000_3000_bce.html', card: 'card-01', en: 'First farming bargains', sl: 'Začetek kmetijstva' },
    { y: -3000,   file: '04_ancient_world_3000_1000_bce.html', card: 'card-01', en: 'Writing & Uruk state', sl: 'Pisava in Uruk' },
    { y: -1177,   file: '04_ancient_world_3000_1000_bce.html', card: 'card-19', en: 'Bronze Age collapse', sl: 'Bronasti zlom' },
    { y: -550,    file: '05_classical_world_1000_bce_500_ce.html', card: 'card-05', en: 'Axial opening', sl: 'Osno odprtje' },
    { y: 100,     file: '05_classical_world_1000_bce_500_ce.html', card: 'card-12', en: 'Rome & Han 1M peak', sl: 'Rim in Han (1M)' },
    { y: 1348,    file: '06_medieval_world_500_1500.html', card: 'card-09', en: 'Black Death shock', sl: 'Črna smrt' },
    { y: 1500,    file: '07_early_modern_1500_1800.html', card: 'card-01', en: 'Print & world-ocean', sl: 'Tisk in oceani' },
    { y: 1825,    file: '08_industrial_age_1800_1900.html', card: 'card-02', en: 'Railways & coal surge', sl: 'Železnice in premog' },
    { y: 1945,    file: '09_machine_age_1900_2000.html', card: 'card-05', en: 'Nuclear threshold', sl: 'Jedrski prag' },
    { y: 1991,    file: '09_machine_age_1900_2000.html', card: 'card-10', en: 'The Web opens', sl: 'Odprtje spleta' },
    { y: 2022,    file: '10_digital_ai_age_2000_2026.html', card: 'card-07', en: 'Generative AI threshold', sl: 'Prag generativnega AI' },
    { y: 2031,    file: '11_one_possible_branch_2026_2036.html', card: 'card-14', en: 'Scenario: DCC-7 hinge', sl: 'Scenarij: prelom DCC-7' }
  ];

  var COPY = {
    en: {
      kicker: 'Interactive 60 FPS Deep-Time Atlas · 300,000 BCE – 2036 CE',
      title: 'Deep-Time Civilization Explorer',
      subtitle: 'Compare logarithmic deep time against linear reality. Scrub, zoom, and inspect three civilizational curves across all 11 chapters.',
      logBtn: 'Logarithmic',
      linBtn: 'Linear',
      play: 'Play',
      pause: 'Pause',
      reset: '1× Reset',
      energyBtn: 'Energy (kcal/day)',
      cityBtn: 'Max City Size',
      infoBtn: 'Knowledge Throughput',
      energyLabel: 'Energy Capture / Capita',
      cityLabel: 'Largest Community / City',
      infoLabel: 'Information Compressibility',
      eraLabel: 'Selected Era & Chapter',
      openChapter: 'Open chapter',
      openMilestone: 'Jump to milestone',
      zoomEra: 'Zoom to era',
      scenarioBadge: 'SCENARIO MODE (2026–2036)',
      factualBadge: 'FACTUAL HISTORY',
      scrubberAria: 'Scrub historical year from 300,000 BCE to 2036 CE',
      canvasAria: 'Interactive Deep-Time Canvas showing energy capture, largest city size, and information compressibility from 300,000 BCE to 2036 CE. Use Left/Right arrows to scrub time, Shift+Arrows for eras, L to toggle log or linear scale, plus/minus to zoom, Enter to open chapter.',
      methodHtml: '<strong>Methodological note & sources:</strong> Energy capture per capita [kcal/day] and largest settlement size follow leading-core historical upper-envelope reconstructions by <strong>Ian Morris</strong> (<em>The Measure of Civilization</em>, 2013), <strong>Vaclav Smil</strong> (<em>Energy and Civilization</em>, 2017), and <strong>Tertius Chandler / George Modelski</strong> (global averages sit lower than leading-core peaks). Information compressibility / knowledge throughput tracks major externalization regimes (<em>oral → writing → print → electricity → digital/AI</em>) on a normalized 0–100 log-scale index. All three curves are log-normalized vertically so multi-order jumps stay legible together. The dashed <strong>2026–2036</strong> band is strictly scenario mode, not prediction.'
    },
    sl: {
      kicker: 'Interaktivni 60 FPS raziskovalec globokega časa · 300.000 pr. n. št. – 2036',
      title: 'Raziskovalec globokega časa civilizacije',
      subtitle: 'Primerjaj logaritemsko in linearno časovno os. Premikaj drsnik, približaj obdobja in spremljaj tri civilizacijske krivulje skozi vseh 11 poglavij.',
      logBtn: 'Logaritemska',
      linBtn: 'Linearna',
      play: 'Predvajaj',
      pause: 'Pavza',
      reset: '1× Ponastavi',
      energyBtn: 'Energija (kcal/dan)',
      cityBtn: 'Največje mesto',
      infoBtn: 'Informacijska prepustnost',
      energyLabel: 'Energijski zajem / prebivalca',
      cityLabel: 'Največja skupnost / mesto',
      infoLabel: 'Informacijska stisljivost',
      eraLabel: 'Izbrano obdobje in poglavje',
      openChapter: 'Odpri poglavje',
      openMilestone: 'Skok na mejnik',
      zoomEra: 'Približaj obdobje',
      scenarioBadge: 'SCENARIJSKI NAČIN (2026–2036)',
      factualBadge: 'DEJANSKA ZGODOVINA',
      scrubberAria: 'Drsnik zgodovinskega leta od 300.000 pr. n. št. do 2036',
      canvasAria: 'Interaktivno platno globokega časa s krivuljami energijskega zajema, velikosti skupnosti in informacijske stisljivosti od 300.000 pr. n. št. do 2036. Uporabi puščici levo/desno za premik, Shift+puščice za obdobja, L za preklop osi, +/- za povečavo, Enter za odprtje poglavja.',
      methodHtml: '<strong>Metodološka opomba in viri:</strong> Energijski zajem na prebivalca [kcal/dan] in največja velikost skupnosti/mesta temeljita na zgodovinskih ocenah vodilnih civilizacijskih jeder po <strong>Ianu Morrisu</strong> (<em>The Measure of Civilization</em>, 2013), <strong>Vaclavu Smilu</strong> (<em>Energy and Civilization</em>, 2017) ter <strong>Chandlerju / Modelskem</strong> (svetovno povprečje je nižje od vrhov jeder). Informacijska stisljivost / prepustnost znanja prikazuje glavne režime zunanjega spomina (<em>ustno → pisava → tisk → elektrika → digitalno/AI</em>) na normirani logaritemski lestvici 0–100. Vse tri krivulje so navpično log-normirane za jasen sočasen pregled čez več redov velikosti. Črtkano območje <strong>2026–2036</strong> je izključno scenarij, ne napoved.'
    }
  };

  function getLang() {
    try { return localStorage.getItem('humanityHistoryLanguageV1') === 'sl' ? 'sl' : 'en'; } catch (e) { return 'en'; }
  }
  function isLight() {
    return document.documentElement.getAttribute('data-theme') === 'light';
  }
  function reducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function uLog(year) {
    var clamped = Math.max(MIN_YEAR, Math.min(MAX_YEAR, year));
    var lg = Math.log10(LOG_REF - clamped);
    return (LOG_MAX - lg) / (LOG_MAX - LOG_MIN);
  }
  function uLin(year) {
    var clamped = Math.max(MIN_YEAR, Math.min(MAX_YEAR, year));
    return (clamped - MIN_YEAR) / (MAX_YEAR - MIN_YEAR);
  }
  function yearToU(year, alpha) {
    return (1 - alpha) * uLog(year) + alpha * uLin(year);
  }
  function uToYear(u, alpha) {
    var target = Math.max(0, Math.min(1, u));
    var lo = MIN_YEAR, hi = MAX_YEAR;
    for (var i = 0; i < 30; i++) {
      var mid = 0.5 * (lo + hi);
      if (yearToU(mid, alpha) < target) lo = mid;
      else hi = mid;
    }
    return Math.round(0.5 * (lo + hi));
  }

  function formatYear(y, lang) {
    var yr = Math.round(y);
    var sl = lang === 'sl';
    if (yr < 0) {
      var abs = Math.abs(yr);
      var numStr = abs >= 10000
        ? (sl ? Math.round(abs / 1000) + '.000' : Math.round(abs / 1000) + ',000')
        : (sl ? abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') : abs.toLocaleString('en-US'));
      return numStr + (sl ? ' pr. n. št.' : ' BCE');
    }
    if (yr === 0) return sl ? '1 n. št.' : '1 CE';
    return yr + (yr < 1000 ? (sl ? ' n. št.' : ' CE') : '');
  }

  function formatShortTick(y, lang) {
    var sl = lang === 'sl';
    if (y <= -10000) return Math.round(Math.abs(y) / 1000) + 'k' + (sl ? ' pr.' : ' BCE');
    if (y < 0) return Math.abs(y) + (sl ? ' pr.' : ' BCE');
    if (y === 1) return sl ? '1 n. št.' : '1 CE';
    return String(y);
  }

  function formatNumber(n, lang) {
    var sl = lang === 'sl';
    if (n >= 1000000) {
      var m = (n / 1000000).toFixed(n >= 10000000 ? 1 : 2);
      return (sl ? m.replace('.', ',') : m) + ' M';
    }
    if (n >= 10000) {
      var k = Math.round(n / 100) * 100;
      return sl ? k.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') : k.toLocaleString('en-US');
    }
    var r = Math.round(n);
    return sl ? r.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') : r.toLocaleString('en-US');
  }

  function sampleMetrics(year) {
    var y = Math.max(MIN_YEAR, Math.min(MAX_YEAR, year));
    if (y <= ANCHORS[0].y) return ANCHORS[0];
    var last = ANCHORS[ANCHORS.length - 1];
    if (y >= last.y) return last;
    for (var i = 0; i < ANCHORS.length - 1; i++) {
      var a = ANCHORS[i], b = ANCHORS[i + 1];
      if (y >= a.y && y <= b.y) {
        var t = (y - a.y) / Math.max(1, b.y - a.y);
        // Log-linear interpolation for multi-order physical/urban quantities
        var energy = Math.exp(Math.log(a.energy) * (1 - t) + Math.log(b.energy) * t);
        var city = Math.exp(Math.log(a.city) * (1 - t) + Math.log(b.city) * t);
        var info = a.info * (1 - t) + b.info * t;
        var regNode = t < 0.5 ? a : b;
        return { y: y, energy: energy, city: city, info: info, regEn: regNode.regEn, regSl: regNode.regSl };
      }
    }
    return last;
  }

  function normEnergy(v) {
    var lo = Math.log10(2000), hi = Math.log10(320000);
    return Math.max(0, Math.min(1, (Math.log10(Math.max(2000, v)) - lo) / (hi - lo)));
  }
  function normCity(v) {
    var lo = Math.log10(30), hi = Math.log10(55000000);
    return Math.max(0, Math.min(1, (Math.log10(Math.max(30, v)) - lo) / (hi - lo)));
  }
  function normInfo(v) {
    return Math.max(0, Math.min(1, v / 100));
  }

  function eraForYear(y) {
    for (var i = 0; i < ERAS.length; i++) {
      if (y >= ERAS[i].start && y <= ERAS[i].end) return ERAS[i];
    }
    return ERAS[ERAS.length - 1];
  }

  function mountExplorer(host) {
    if (!host || host.dataset.dteMounted === '1') return;
    host.dataset.dteMounted = '1';

    var state = {
      mode: 'log',          // 'log' | 'linear'
      alpha: 0,             // 0 = log, 1 = linear
      targetAlpha: 0,
      morphStartAlpha: 0,
      morphStartTs: 0,
      zoom: 1,              // 1..64
      viewStart: 0,         // [0, 1 - 1/zoom]
      selectedYear: 1850,   // initial engaging modern/industrial hinge
      hoverYear: null,
      activeMilestone: null,
      playing: false,
      lastFrameTs: 0,
      curves: { energy: true, city: true, info: true },
      rafId: 0,
      dragging: false,
      dragStartX: 0,
      dragStartView: 0,
      dragMoved: false
    };

    host.innerHTML =
      '<div class="dte-shell" data-dte-root>' +
        '<div class="dte-header">' +
          '<div>' +
            '<div class="dte-kicker" data-dte-kicker></div>' +
            '<h2 class="dte-title" data-dte-title></h2>' +
            '<p class="dte-subtitle" data-dte-subtitle></p>' +
          '</div>' +
        '</div>' +
        '<div class="dte-toolbar" role="toolbar" aria-label="Deep-Time Explorer controls">' +
          '<div class="dte-seg" role="group" aria-label="Time axis scale">' +
            '<button type="button" class="dte-btn" data-dte-mode="log" aria-pressed="true">Logarithmic</button>' +
            '<button type="button" class="dte-btn" data-dte-mode="linear" aria-pressed="false">Linear</button>' +
          '</div>' +
          '<button type="button" class="dte-btn dte-curve-btn" data-curve="energy" aria-pressed="true"><span class="dte-swatch" style="background:var(--gold,#f3c95b)"></span><span data-dte-energy-btn></span></button>' +
          '<button type="button" class="dte-btn dte-curve-btn" data-curve="city" aria-pressed="true"><span class="dte-swatch" style="background:var(--cyan,#69d7ff)"></span><span data-dte-city-btn></span></button>' +
          '<button type="button" class="dte-btn dte-curve-btn" data-curve="info" aria-pressed="true"><span class="dte-swatch" style="background:var(--green,#57e39f)"></span><span data-dte-info-btn></span></button>' +
          '<div class="dte-zoom-group" role="group" aria-label="Zoom and playback">' +
            '<button type="button" class="dte-btn" data-dte-play aria-pressed="false">▶ Play</button>' +
            '<button type="button" class="dte-btn" data-dte-zoom-out aria-label="Zoom out">−</button>' +
            '<span class="dte-zoom-readout" data-dte-zoom-val>1×</span>' +
            '<button type="button" class="dte-btn" data-dte-zoom-in aria-label="Zoom in">+</button>' +
            '<button type="button" class="dte-btn" data-dte-zoom-reset>1×</button>' +
          '</div>' +
        '</div>' +
        '<div class="dte-canvas-wrap" tabindex="0" role="region" data-dte-canvas-wrap>' +
          '<canvas class="dte-canvas" data-dte-canvas></canvas>' +
        '</div>' +
        '<div class="dte-scrubber-row">' +
          '<label class="dte-scrubber-label" for="dteScrubber-' + Math.random().toString(36).slice(2, 7) + '" data-dte-year-readout></label>' +
          '<input class="dte-scrubber" type="range" min="0" max="1000" value="720" data-dte-scrubber />' +
        '</div>' +
        '<div class="dte-hud" aria-live="polite">' +
          '<div class="dte-hud-card dte-hud-era" data-dte-hud-era>' +
            '<div>' +
              '<div class="dte-hud-label" data-dte-era-kicker></div>' +
              '<div class="dte-hud-val" data-dte-era-title></div>' +
              '<div class="dte-hud-sub" data-dte-era-desc></div>' +
            '</div>' +
            '<div class="dte-era-actions">' +
              '<a class="dte-open-btn" data-dte-open-chapter href="08_industrial_age_1800_1900.html"></a>' +
              '<button type="button" class="dte-btn" data-dte-zoom-era></button>' +
            '</div>' +
          '</div>' +
          '<div class="dte-hud-card">' +
            '<div class="dte-hud-label" data-dte-hud-energy-lbl></div>' +
            '<div class="dte-hud-val energy" data-dte-hud-energy-val></div>' +
            '<div class="dte-hud-sub" data-dte-hud-energy-sub></div>' +
          '</div>' +
          '<div class="dte-hud-card">' +
            '<div class="dte-hud-label" data-dte-hud-city-lbl></div>' +
            '<div class="dte-hud-val city" data-dte-hud-city-val></div>' +
            '<div class="dte-hud-sub" data-dte-hud-city-sub></div>' +
          '</div>' +
          '<div class="dte-hud-card">' +
            '<div class="dte-hud-label" data-dte-hud-info-lbl></div>' +
            '<div class="dte-hud-val info" data-dte-hud-info-val></div>' +
            '<div class="dte-hud-sub" data-dte-hud-info-sub></div>' +
          '</div>' +
        '</div>' +
        '<div class="dte-era-strip" data-dte-era-strip role="list"></div>' +
        '<div class="dte-method-note" data-dte-method></div>' +
      '</div>';

    var scrubber = host.querySelector('[data-dte-scrubber]');
    var yearLabel = host.querySelector('[data-dte-year-readout]');
    scrubber.id = yearLabel.getAttribute('for');
    var canvasWrap = host.querySelector('[data-dte-canvas-wrap]');
    var canvas = host.querySelector('[data-dte-canvas]');
    var ctx = canvas.getContext('2d');
    var eraStrip = host.querySelector('[data-dte-era-strip]');

    var pad = { left: 48, right: 20, top: 34, bottom: 68 };
    var cssW = 800, cssH = 360, dpr = 1;

    function clampView() {
      var span = 1 / state.zoom;
      if (state.viewStart < 0) state.viewStart = 0;
      if (state.viewStart > 1 - span) state.viewStart = 1 - span;
    }

    function uToX(u) {
      var span = 1 / state.zoom;
      var frac = (u - state.viewStart) / span;
      return pad.left + frac * (cssW - pad.left - pad.right);
    }

    function xToU(x) {
      var plotW = Math.max(1, cssW - pad.left - pad.right);
      var frac = (x - pad.left) / plotW;
      return Math.max(0, Math.min(1, state.viewStart + frac / state.zoom));
    }

    function setZoom(nextZoom, anchorU) {
      var clamped = Math.max(1, Math.min(64, nextZoom));
      var focusU = typeof anchorU === 'number' ? anchorU : yearToU(state.selectedYear, state.alpha);
      var oldSpan = 1 / state.zoom;
      var rel = Math.max(0, Math.min(1, (focusU - state.viewStart) / oldSpan));
      state.zoom = clamped;
      state.viewStart = focusU - rel * (1 / state.zoom);
      clampView();
      syncZoomUi();
      scheduleDraw();
    }

    function syncZoomUi() {
      var zEl = host.querySelector('[data-dte-zoom-val]');
      if (zEl) zEl.textContent = (state.zoom >= 10 ? Math.round(state.zoom) : Math.round(state.zoom * 10) / 10) + '×';
    }

    function syncScrubberFromYear() {
      var u = yearToU(state.selectedYear, state.alpha);
      scrubber.value = String(Math.round(u * 1000));
    }

    function applyCopy() {
      var lang = getLang();
      var c = COPY[lang];
      host.querySelector('[data-dte-kicker]').textContent = c.kicker;
      host.querySelector('[data-dte-title]').textContent = c.title;
      host.querySelector('[data-dte-subtitle]').textContent = c.subtitle;
      host.querySelector('[data-dte-mode="log"]').textContent = c.logBtn;
      host.querySelector('[data-dte-mode="linear"]').textContent = c.linBtn;
      host.querySelector('[data-dte-energy-btn]').textContent = c.energyBtn;
      host.querySelector('[data-dte-city-btn]').textContent = c.cityBtn;
      host.querySelector('[data-dte-info-btn]').textContent = c.infoBtn;
      host.querySelector('[data-dte-zoom-reset]').textContent = c.reset;
      host.querySelector('[data-dte-zoom-era]').textContent = c.zoomEra;
      host.querySelector('[data-dte-hud-energy-lbl]').textContent = c.energyLabel;
      host.querySelector('[data-dte-hud-city-lbl]').textContent = c.cityLabel;
      host.querySelector('[data-dte-hud-info-lbl]').textContent = c.infoLabel;
      host.querySelector('[data-dte-method]').innerHTML = c.methodHtml;
      scrubber.setAttribute('aria-label', c.scrubberAria);
      canvasWrap.setAttribute('aria-label', c.canvasAria);
      syncPlayBtn();
      renderEraStrip();
      updateHud();
    }

    function syncPlayBtn() {
      var lang = getLang();
      var c = COPY[lang];
      var btn = host.querySelector('[data-dte-play]');
      btn.setAttribute('aria-pressed', state.playing ? 'true' : 'false');
      btn.textContent = state.playing ? ('⏸ ' + c.pause) : ('▶ ' + c.play);
    }

    function renderEraStrip() {
      var lang = getLang();
      var sl = lang === 'sl';
      var progress = window.HistoryProgress ? window.HistoryProgress.load() : { visited: {} };
      var visited = progress.visited || {};
      var activeEra = eraForYear(state.hoverYear !== null ? state.hoverYear : state.selectedYear);

      eraStrip.innerHTML = '';
      ERAS.forEach(function (era) {
        var chip = document.createElement('div');
        chip.className = 'dte-era-chip' + (era.num === activeEra.num ? ' is-active' : '') + (era.scenario ? ' is-scenario' : '');
        chip.setAttribute('role', 'listitem');
        chip.dataset.eraNum = era.num;

        var selBtn = document.createElement('button');
        selBtn.type = 'button';
        selBtn.className = 'dte-era-select';
        var col = isLight() ? era.lightColor : era.darkColor;
        var visMark = visited[era.num] ? '<span class="dte-era-visit" title="' + (sl ? 'Brano' : 'Visited') + '">✓ ' + (visited[era.num].maxPct || 0) + '%</span>' : '';
        selBtn.innerHTML =
          '<span class="dte-era-num" style="color:' + col + '">' + era.num + visMark + '</span>' +
          '<span class="dte-era-name">' + (sl ? era.sl : era.en) + '</span>';
        selBtn.addEventListener('click', function () {
          state.playing = false;
          syncPlayBtn();
          state.activeMilestone = null;
          state.selectedYear = Math.round((era.start + era.end) * 0.5);
          if (era.num === '01') state.selectedYear = -120000;
          syncScrubberFromYear();
          ensureYearVisible(state.selectedYear);
          updateHud();
          highlightEraChip(era.num);
          scheduleDraw();
        });

        var goLink = document.createElement('a');
        goLink.className = 'dte-era-go';
        goLink.href = era.file;
        goLink.textContent = '→';
        goLink.setAttribute('aria-label', (sl ? 'Odpri poglavje ' : 'Open chapter ') + era.num + ': ' + (sl ? era.sl : era.en));

        chip.append(selBtn, goLink);
        eraStrip.appendChild(chip);
      });
    }

    function highlightEraChip(eraNum) {
      eraStrip.querySelectorAll('.dte-era-chip').forEach(function (el) {
        el.classList.toggle('is-active', el.dataset.eraNum === eraNum);
      });
    }

    function ensureYearVisible(year) {
      var u = yearToU(year, state.alpha);
      var span = 1 / state.zoom;
      if (u < state.viewStart + span * 0.05 || u > state.viewStart + span * 0.95) {
        state.viewStart = u - span * 0.5;
        clampView();
      }
    }

    function updateHud() {
      var lang = getLang();
      var sl = lang === 'sl';
      var c = COPY[lang];
      var activeY = state.hoverYear !== null ? state.hoverYear : state.selectedYear;
      var m = sampleMetrics(activeY);
      var era = eraForYear(activeY);

      yearLabel.textContent = formatYear(activeY, lang);

      var eraKicker = host.querySelector('[data-dte-era-kicker]');
      var eraTitle = host.querySelector('[data-dte-era-title]');
      var eraDesc = host.querySelector('[data-dte-era-desc]');
      var openBtn = host.querySelector('[data-dte-open-chapter]');
      var eraCard = host.querySelector('[data-dte-hud-era]');

      var eraColor = isLight() ? era.lightColor : era.darkColor;
      eraCard.style.borderLeftColor = eraColor;
      eraKicker.textContent = (era.scenario ? c.scenarioBadge : c.factualBadge) + ' · ' + (sl ? 'DEL ' : 'PART ') + era.num + ' (' + era.cards + (sl ? ' kartic)' : ' cards)');
      eraTitle.textContent = (sl ? era.sl : era.en) + ' · ' + formatYear(activeY, lang);

      var ms = state.activeMilestone;
      if (ms && Math.abs(yearToU(ms.y, state.alpha) - yearToU(activeY, state.alpha)) < 0.03) {
        eraDesc.textContent = (sl ? 'Mejnik: ' + ms.sl + ' — ' + era.summarySl : 'Milestone: ' + ms.en + ' — ' + era.summaryEn);
        openBtn.href = ms.file + '#' + ms.card;
        openBtn.textContent = c.openMilestone + ' (' + era.num + ') →';
      } else {
        eraDesc.textContent = sl ? era.summarySl : era.summaryEn;
        openBtn.href = era.file;
        openBtn.textContent = c.openChapter + ' ' + era.num + ' →';
      }

      host.querySelector('[data-dte-hud-energy-val]').textContent = formatNumber(m.energy, lang) + (sl ? ' kcal/dan' : ' kcal/day');
      host.querySelector('[data-dte-hud-energy-sub]').textContent = activeY > 2026
        ? (sl ? 'Scenarijski razpon vodilnega jedra' : 'Leading-core scenario envelope')
        : (sl ? 'Morris/Smil ocena vodilnega jedra' : 'Morris/Smil leading-core estimate');

      host.querySelector('[data-dte-hud-city-val]').textContent = formatNumber(m.city, lang) + (sl ? ' preb.' : ' people');
      host.querySelector('[data-dte-hud-city-sub]').textContent = m.city >= 1000000
        ? (sl ? 'Milijonska metropola / megamesto' : 'Million-scale metropolis / megacity')
        : (m.city >= 10000 ? (sl ? 'Zgodnja mesta in cesarske prestolnice' : 'Early cities & capitals') : (sl ? 'Skupine, tabori in vasi' : 'Foraging bands & villages'));

      host.querySelector('[data-dte-hud-info-val]').textContent = Math.round(m.info) + ' / 100';
      host.querySelector('[data-dte-hud-info-sub]').textContent = sl ? m.regSl : m.regEn;

      highlightEraChip(era.num);
    }

    function resizeCanvas() {
      var rect = canvasWrap.getBoundingClientRect();
      cssW = Math.max(260, Math.floor(rect.width));
      cssH = window.innerWidth <= 700 ? 290 : 360;
      pad.left = cssW < 460 ? 34 : 48;
      pad.right = cssW < 460 ? 12 : 20;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.height = cssH + 'px';
      scheduleDraw();
    }

    function palette() {
      if (isLight()) {
        return {
          bg: '#f8fafc',
          plotBg: '#ffffff',
          grid: 'rgba(15, 23, 42, .09)',
          axis: '#94a3b8',
          text: '#0f172a',
          muted: '#475569',
          scenarioBg: 'rgba(190, 18, 60, .07)',
          scenarioLine: '#be123c',
          energy: '#b45309',
          energyFill: 'rgba(180, 83, 9, .10)',
          city: '#0369a1',
          cityFill: 'rgba(3, 105, 161, .10)',
          info: '#047857',
          infoFill: 'rgba(4, 120, 87, .10)',
          cursor: '#0f172a',
          pinBg: '#ffffff',
          pinBorder: '#0369a1'
        };
      }
      return {
        bg: '#040710',
        plotBg: '#070c1a',
        grid: 'rgba(105, 215, 255, .10)',
        axis: 'rgba(148, 163, 184, .45)',
        text: '#e7eaf2',
        muted: '#9ca8c6',
        scenarioBg: 'rgba(255, 111, 145, .10)',
        scenarioLine: '#ff6f91',
        energy: '#f3c95b',
        energyFill: 'rgba(243, 201, 91, .11)',
        city: '#69d7ff',
        cityFill: 'rgba(105, 215, 255, .11)',
        info: '#57e39f',
        infoFill: 'rgba(87, 227, 159, .11)',
        cursor: '#ffffff',
        pinBg: '#0d1324',
        pinBorder: '#69d7ff'
      };
    }

    function drawFrame(now) {
      state.rafId = 0;
      var needMore = false;

      // Smooth time-based Log <-> Linear morph animation (380ms cubic ease-in-out)
      if (Math.abs(state.alpha - state.targetAlpha) > 0.0005) {
        if (reducedMotion()) {
          state.alpha = state.targetAlpha;
          state.morphStartTs = 0;
        } else {
          if (!state.morphStartTs) {
            state.morphStartTs = now;
            state.morphStartAlpha = state.alpha;
          }
          var p = Math.min(1, (now - state.morphStartTs) / 380);
          var ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
          state.alpha = state.morphStartAlpha + (state.targetAlpha - state.morphStartAlpha) * ease;
          if (p >= 1) {
            state.alpha = state.targetAlpha;
            state.morphStartTs = 0;
          } else {
            needMore = true;
          }
        }
        syncScrubberFromYear();
      }

      // 60 FPS Play sweep across timeline
      if (state.playing) {
        var dt = state.lastFrameTs ? Math.min(0.05, (now - state.lastFrameTs) / 1000) : 0.016;
        var curU = yearToU(state.selectedYear, state.alpha);
        var nextU = curU + dt * 0.065;
        if (nextU >= 1) {
          nextU = 1;
          state.playing = false;
          syncPlayBtn();
        } else {
          needMore = true;
        }
        state.selectedYear = uToYear(nextU, state.alpha);
        syncScrubberFromYear();
        ensureYearVisible(state.selectedYear);
        updateHud();
      }
      state.lastFrameTs = now;

      renderCanvas();

      if (needMore) {
        state.rafId = requestAnimationFrame(drawFrame);
      } else {
        state.lastFrameTs = 0;
      }
    }

    function scheduleDraw() {
      if (!state.rafId) {
        state.rafId = requestAnimationFrame(drawFrame);
      }
    }

    function renderCanvas() {
      var pal = palette();
      var lang = getLang();
      var light = isLight();
      var plotX = pad.left;
      var plotY = pad.top;
      var plotW = Math.max(10, cssW - pad.left - pad.right);
      var plotH = Math.max(40, cssH - pad.top - pad.bottom);

      ctx.save();
      ctx.scale(dpr, dpr);

      // Background
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, cssW, cssH);

      // Plot area
      ctx.fillStyle = pal.plotBg;
      ctx.fillRect(plotX, plotY, plotW, plotH);

      // Clip inside plot area for bands, grid, curves
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotX, plotY, plotW, plotH);
      ctx.clip();

      // Horizontal log-normalized gridlines (0%, 25%, 50%, 75%, 100%)
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (var g = 0; g <= 4; g++) {
        var gy = plotY + plotH - (g / 4) * plotH;
        ctx.beginPath();
        ctx.moveTo(plotX, gy);
        ctx.lineTo(plotX + plotW, gy);
        ctx.stroke();
      }

      // Scenario zone shading (2026 -> 2036)
      var x2026 = uToX(yearToU(2026, state.alpha));
      var x2036 = uToX(yearToU(2036, state.alpha));
      if (x2036 > plotX && x2026 < plotX + plotW) {
        ctx.fillStyle = pal.scenarioBg;
        ctx.fillRect(Math.max(plotX, x2026), plotY, Math.max(2, x2036 - Math.max(plotX, x2026)), plotH);
        ctx.save();
        ctx.strokeStyle = pal.scenarioLine;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x2026, plotY);
        ctx.lineTo(x2026, plotY + plotH);
        ctx.stroke();
        ctx.restore();
      }

      // Draw 3 curves (solid up to 2026, dashed 2026..2036)
      var samples = Math.min(340, Math.max(140, Math.floor(plotW / 2.2)));
      var span = 1 / state.zoom;
      var u0 = state.viewStart;
      var u1 = Math.min(1, state.viewStart + span);

      var seriesDefs = [
        { key: 'energy', stroke: pal.energy, fill: pal.energyFill, norm: function (m) { return normEnergy(m.energy); } },
        { key: 'city',   stroke: pal.city,   fill: pal.cityFill,   norm: function (m) { return normCity(m.city); } },
        { key: 'info',   stroke: pal.info,   fill: pal.infoFill,   norm: function (m) { return normInfo(m.info); } }
      ];

      // Precompute sample points along visible U range
      var pts = [];
      for (var s = 0; s <= samples; s++) {
        var u = u0 + (s / samples) * (u1 - u0);
        var yr = uToYear(u, state.alpha);
        pts.push({ x: uToX(u), y: yr, m: sampleMetrics(yr) });
      }

      seriesDefs.forEach(function (sd) {
        if (!state.curves[sd.key]) return;
        // Subtle area fill
        ctx.beginPath();
        for (var i = 0; i < pts.length; i++) {
          var py = plotY + plotH - sd.norm(pts[i].m) * (plotH - 12) - 6;
          if (i === 0) ctx.moveTo(pts[i].x, py);
          else ctx.lineTo(pts[i].x, py);
        }
        ctx.lineTo(pts[pts.length - 1].x, plotY + plotH);
        ctx.lineTo(pts[0].x, plotY + plotH);
        ctx.closePath();
        ctx.fillStyle = sd.fill;
        ctx.fill();

        // Factual solid stroke (<= 2026)
        ctx.beginPath();
        var started = false;
        for (var j = 0; j < pts.length; j++) {
          if (pts[j].y > 2026) break;
          var fy = plotY + plotH - sd.norm(pts[j].m) * (plotH - 12) - 6;
          if (!started) { ctx.moveTo(pts[j].x, fy); started = true; }
          else ctx.lineTo(pts[j].x, fy);
        }
        ctx.strokeStyle = sd.stroke;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([]);
        ctx.stroke();

        // Scenario dashed stroke (> 2026)
        ctx.beginPath();
        var sStarted = false;
        for (var k = 0; k < pts.length; k++) {
          if (pts[k].y < 2025) continue;
          var sy = plotY + plotH - sd.norm(pts[k].m) * (plotH - 12) - 6;
          if (!sStarted) { ctx.moveTo(pts[k].x, sy); sStarted = true; }
          else ctx.lineTo(pts[k].x, sy);
        }
        if (sStarted) {
          ctx.save();
          ctx.strokeStyle = sd.stroke;
          ctx.lineWidth = 2.2;
          ctx.setLineDash([5, 4]);
          ctx.stroke();
          ctx.restore();
        }
      });

      // Milestone pins along top inside plot
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      var lastPinX = -999;
      MILESTONES.forEach(function (ms) {
        var mx = uToX(yearToU(ms.y, state.alpha));
        if (mx < plotX - 4 || mx > plotX + plotW + 4) return;
        var active = state.activeMilestone === ms;
        ctx.strokeStyle = active ? pal.cursor : 'rgba(148,163,184,0.28)';
        ctx.lineWidth = active ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(mx, plotY + 12);
        ctx.lineTo(mx, plotY + plotH);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(mx, plotY + 12, active ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = active ? pal.cursor : pal.pinBorder;
        ctx.fill();

        if ((mx - lastPinX > 76 || active) && cssW >= 480) {
          ctx.fillStyle = active ? pal.text : pal.muted;
          ctx.textAlign = 'center';
          var label = (lang === 'sl' ? ms.sl : ms.en);
          if (mx > plotX + 38 && mx < plotX + plotW - 38) {
            ctx.fillText(label, mx, plotY + 26);
            lastPinX = mx;
          }
        }
      });

      // Active crosshair & glowing dots
      var activeY = state.hoverYear !== null ? state.hoverYear : state.selectedYear;
      var cx = uToX(yearToU(activeY, state.alpha));
      if (cx >= plotX && cx <= plotX + plotW) {
        ctx.strokeStyle = pal.cursor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, plotY);
        ctx.lineTo(cx, plotY + plotH);
        ctx.stroke();

        var curM = sampleMetrics(activeY);
        seriesDefs.forEach(function (sd) {
          if (!state.curves[sd.key]) return;
          var dy = plotY + plotH - sd.norm(curM) * (plotH - 12) - 6;
          ctx.beginPath();
          ctx.arc(cx, dy, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = sd.stroke;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = pal.plotBg;
          ctx.stroke();
        });
      }

      ctx.restore(); // end plot clip

      // Left Y-axis percentage / log-scale guide labels
      ctx.fillStyle = pal.muted;
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'right';
      ['0%', '50%', '100%'].forEach(function (lbl, idx) {
        var frac = idx * 0.5;
        var ly = plotY + plotH - frac * plotH + 3;
        ctx.fillText(lbl, plotX - 6, ly);
      });

      // Top header readout inside canvas
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.muted;
      ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      var modeTag = state.alpha < 0.5
        ? (lang === 'sl' ? 'OS: LOGARITEMSKA (300k pr. n. št. → 2036)' : 'AXIS: LOGARITHMIC (300k BCE → 2036)')
        : (lang === 'sl' ? 'OS: LINEARNA (302.036 let v resničnem razmerju)' : 'AXIS: LINEAR (302,036 yrs true ratio)');
      ctx.fillText(modeTag, plotX, 20);

      if (x2026 < plotX + plotW - 40 && x2036 > plotX + 40) {
        ctx.textAlign = 'right';
        ctx.fillStyle = pal.scenarioLine;
        ctx.fillText(lang === 'sl' ? '2026–2036 SCENARIJ' : '2026–2036 SCENARIO', plotX + plotW, 20);
      }

      // Era clickable band bar below plot
      var bandY = plotY + plotH + 8;
      var bandH = 26;
      var activeEra = eraForYear(activeY);

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotX, bandY, plotW, bandH);
      ctx.clip();
      ERAS.forEach(function (era) {
        var bx0 = uToX(yearToU(era.start, state.alpha));
        var bx1 = uToX(yearToU(era.end, state.alpha));
        var w = Math.max(1.5, bx1 - bx0);
        var col = light ? era.lightColor : era.darkColor;
        ctx.fillStyle = col;
        ctx.globalAlpha = era.num === activeEra.num ? 0.95 : 0.52;
        ctx.fillRect(bx0, bandY, w - 1, bandH);
        ctx.globalAlpha = 1;
        if (w >= 24) {
          ctx.fillStyle = light ? '#ffffff' : '#05070d';
          ctx.font = '800 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(era.num, bx0 + w * 0.5, bandY + 17);
        }
      });
      ctx.restore();

      // Time axis ticks below era band
      var tickYears = [-300000, -200000, -100000, -20000, -10000, -3000, -1000, 1, 1000, 1500, 1800, 1900, 2000, 2026, 2036];
      var tickY = bandY + bandH + 6;
      ctx.strokeStyle = pal.axis;
      ctx.fillStyle = pal.muted;
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      var lastTickX = -999;
      tickYears.forEach(function (ty) {
        var tx = uToX(yearToU(ty, state.alpha));
        if (tx < plotX || tx > plotX + plotW) return;
        if (tx - lastTickX < (cssW < 480 ? 58 : 66)) return;
        ctx.beginPath();
        ctx.moveTo(tx, tickY - 3);
        ctx.lineTo(tx, tickY + 3);
        ctx.stroke();
        var clampedTx = Math.max(plotX + 24, Math.min(plotX + plotW - 22, tx));
        ctx.fillText(formatShortTick(ty, lang), clampedTx, tickY + 15);
        lastTickX = tx;
      });

      ctx.restore();
    }

    /* --- Event Wiring --- */
    host.querySelectorAll('[data-dte-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mode = btn.getAttribute('data-dte-mode');
        state.mode = mode;
        state.targetAlpha = mode === 'linear' ? 1 : 0;
        state.morphStartTs = 0;
        state.morphStartAlpha = state.alpha;
        host.querySelectorAll('[data-dte-mode]').forEach(function (b) {
          b.setAttribute('aria-pressed', b.getAttribute('data-dte-mode') === mode ? 'true' : 'false');
        });
        // Reset zoom cleanly when switching modes so user sees full Log vs Linear contrast
        state.zoom = 1;
        state.viewStart = 0;
        syncZoomUi();
        scheduleDraw();
      });
    });

    host.querySelectorAll('[data-curve]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-curve');
        var next = !state.curves[key];
        // Keep at least one curve active
        var activeCount = (state.curves.energy ? 1 : 0) + (state.curves.city ? 1 : 0) + (state.curves.info ? 1 : 0);
        if (!next && activeCount <= 1) return;
        state.curves[key] = next;
        btn.setAttribute('aria-pressed', next ? 'true' : 'false');
        scheduleDraw();
      });
    });

    host.querySelector('[data-dte-play]').addEventListener('click', function () {
      state.playing = !state.playing;
      if (state.playing && state.selectedYear >= MAX_YEAR - 2) {
        state.selectedYear = MIN_YEAR;
      }
      state.lastFrameTs = 0;
      syncPlayBtn();
      scheduleDraw();
    });

    host.querySelector('[data-dte-zoom-in]').addEventListener('click', function () { setZoom(state.zoom * 2); });
    host.querySelector('[data-dte-zoom-out]').addEventListener('click', function () { setZoom(state.zoom / 2); });
    host.querySelector('[data-dte-zoom-reset]').addEventListener('click', function () {
      state.zoom = 1;
      state.viewStart = 0;
      syncZoomUi();
      scheduleDraw();
    });

    host.querySelector('[data-dte-zoom-era]').addEventListener('click', function () {
      var era = eraForYear(state.selectedYear);
      var uA = yearToU(era.start, state.alpha);
      var uB = yearToU(era.end, state.alpha);
      var span = Math.max(0.015, (uB - uA) * 1.18);
      state.zoom = Math.max(1, Math.min(64, 1 / span));
      state.viewStart = (uA + uB) * 0.5 - 0.5 / state.zoom;
      clampView();
      syncZoomUi();
      scheduleDraw();
    });

    scrubber.addEventListener('input', function () {
      state.playing = false;
      syncPlayBtn();
      var u = parseInt(scrubber.value, 10) / 1000;
      state.selectedYear = uToYear(u, state.alpha);
      state.activeMilestone = findNearestMilestone(u);
      ensureYearVisible(state.selectedYear);
      updateHud();
      scheduleDraw();
    });

    function findNearestMilestone(u) {
      var best = null, bestDist = 0.018 / Math.sqrt(state.zoom);
      for (var i = 0; i < MILESTONES.length; i++) {
        var d = Math.abs(yearToU(MILESTONES[i].y, state.alpha) - u);
        if (d < bestDist) { bestDist = d; best = MILESTONES[i]; }
      }
      return best;
    }

    function pointerPos(ev) {
      var rect = canvas.getBoundingClientRect();
      return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
    }

    canvas.addEventListener('pointerdown', function (ev) {
      var p = pointerPos(ev);
      state.dragging = true;
      state.dragStartX = p.x;
      state.dragStartView = state.viewStart;
      state.dragMoved = false;
      canvas.setPointerCapture(ev.pointerId);
    });

    canvas.addEventListener('pointermove', function (ev) {
      var p = pointerPos(ev);
      if (state.dragging && state.zoom > 1) {
        var dx = p.x - state.dragStartX;
        if (Math.abs(dx) > 4) state.dragMoved = true;
        var plotW = Math.max(1, cssW - pad.left - pad.right);
        state.viewStart = state.dragStartView - (dx / plotW) / state.zoom;
        clampView();
        scheduleDraw();
        return;
      }
      if (p.x >= pad.left && p.x <= cssW - pad.right) {
        var u = xToU(p.x);
        state.hoverYear = uToYear(u, state.alpha);
        if (state.dragging) {
          state.selectedYear = state.hoverYear;
          state.activeMilestone = findNearestMilestone(u);
          syncScrubberFromYear();
        }
        updateHud();
        scheduleDraw();
      }
    });

    canvas.addEventListener('pointerup', function (ev) {
      var p = pointerPos(ev);
      var wasDrag = state.dragMoved;
      state.dragging = false;
      if (canvas.hasPointerCapture(ev.pointerId)) canvas.releasePointerCapture(ev.pointerId);
      if (!wasDrag && p.x >= pad.left && p.x <= cssW - pad.right) {
        state.playing = false;
        syncPlayBtn();
        var u = xToU(p.x);
        state.selectedYear = uToYear(u, state.alpha);
        state.hoverYear = null;
        state.activeMilestone = findNearestMilestone(u);
        syncScrubberFromYear();
        updateHud();
        scheduleDraw();
      }
    });

    canvas.addEventListener('pointerleave', function () {
      if (!state.dragging) {
        state.hoverYear = null;
        updateHud();
        scheduleDraw();
      }
    });

    canvas.addEventListener('dblclick', function (ev) {
      var p = pointerPos(ev);
      var u = xToU(p.x);
      var yr = uToYear(u, state.alpha);
      var ms = findNearestMilestone(u);
      var era = eraForYear(yr);
      location.href = ms ? (ms.file + '#' + ms.card) : era.file;
    });

    canvasWrap.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
        ev.preventDefault();
        state.playing = false;
        syncPlayBtn();
        if (ev.shiftKey) {
          var curIdx = ERAS.indexOf(eraForYear(state.selectedYear));
          var nextIdx = Math.max(0, Math.min(ERAS.length - 1, curIdx + (ev.key === 'ArrowRight' ? 1 : -1)));
          var e = ERAS[nextIdx];
          state.selectedYear = e.num === '01' ? -120000 : Math.round((e.start + e.end) * 0.5);
        } else {
          var delta = (ev.key === 'ArrowRight' ? 0.02 : -0.02) / Math.sqrt(state.zoom);
          state.selectedYear = uToYear(yearToU(state.selectedYear, state.alpha) + delta, state.alpha);
        }
        syncScrubberFromYear();
        ensureYearVisible(state.selectedYear);
        updateHud();
        scheduleDraw();
      } else if (ev.key === 'l' || ev.key === 'L') {
        var nextMode = state.mode === 'log' ? 'linear' : 'log';
        host.querySelector('[data-dte-mode="' + nextMode + '"]').click();
      } else if (ev.key === '+' || ev.key === '=') {
        setZoom(state.zoom * 2);
      } else if (ev.key === '-' || ev.key === '_') {
        setZoom(state.zoom / 2);
      } else if (ev.key === ' ') {
        ev.preventDefault();
        host.querySelector('[data-dte-play]').click();
      } else if (ev.key === 'Enter') {
        var openA = host.querySelector('[data-dte-open-chapter]');
        if (openA && openA.href) location.href = openA.href;
      }
    });

    window.addEventListener('history:langchange', function () {
      applyCopy();
      scheduleDraw();
    });
    window.addEventListener('history:themechange', function () {
      renderEraStrip();
      updateHud();
      scheduleDraw();
    });
    window.addEventListener('history:progresschange', function () {
      renderEraStrip();
    });

    if (window.ResizeObserver) {
      var ro = new ResizeObserver(resizeCanvas);
      ro.observe(canvasWrap);
    } else {
      window.addEventListener('resize', resizeCanvas);
    }

    syncScrubberFromYear();
    syncZoomUi();
    applyCopy();
    resizeCanvas();

    // Expose tiny test/inspection handle for clean E2E verification
    host._dteApi = {
      getState: function () { return { mode: state.mode, alpha: state.alpha, zoom: state.zoom, selectedYear: state.selectedYear, curves: state.curves }; },
      setYear: function (y) {
        state.selectedYear = Math.max(MIN_YEAR, Math.min(MAX_YEAR, y));
        syncScrubberFromYear();
        updateHud();
        scheduleDraw();
      }
    };
  }

  function boot() {
    document.querySelectorAll('[data-deep-time-explorer]').forEach(mountExplorer);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
