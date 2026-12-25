/* Humanity History — Filterable Bilingual Glossary (< 50 ms instant client search, WH-54) */
(function () {
  'use strict';

  var ERAS = [
    { id: 'all',        en: 'All eras',                  sl: 'Vsa obdobja' },
    { id: 'method',     en: 'Method & AI8/DCC',          sl: 'Metoda & AI8/DCC' },
    { id: 'prehistory', en: '01–03 Prehistory & Farming',sl: '01–03 Prazgodovina & kmetijstvo' },
    { id: 'classical',  en: '04–06 Ancient–Medieval',    sl: '04–06 Stari–Srednji vek' },
    { id: 'modern',     en: '07–09 Early Modern–Machine',sl: '07–09 Novi vek–Stroji' },
    { id: 'digital',    en: '10–11 Digital-AI & Scenario',sl: '10–11 Digitalna/AI & scenarij' }
  ];

  var TERMS = [
    /* --- Core 17 original terms (preserved + enriched with bilingual SL, era tags, deep chapter links) --- */
    { id: 'adaptive-resolution', era: 'method', en: 'Adaptive resolution', sl: 'Prilagodljiva ločljivost',
      defEn: 'The rule that time slices become smaller as evidence and social change accelerate. One fixed century rhythm would lie about deep time.',
      defSl: 'Pravilo, da postajajo časovni rezi krajši, ko se zgostita dokazna baza in hitrost družbenih sprememb. En sam fiksni stoletni ritem bi popačil globoki čas.',
      link: 'methodology.html', linkEn: 'Methodology', linkSl: 'Metodologija' },
    { id: 'a4-card', era: 'method', en: 'A4 card', sl: 'Kartica A4',
      defEn: 'One printable narrative unit: range, state, story, good, bad, deep pattern, bridge, and source anchors.',
      defSl: 'Ena natisljiva pripovedna enota: časovni razpon, stanje, zgodba, dobro, slabo, globoki vzorec, most in sidra virov.',
      link: 'index.html#method', linkEn: 'Method', linkSl: 'Metoda' },
    { id: 'deep-pattern', era: 'method', en: 'Deep pattern', sl: 'Globoki vzorec',
      defEn: 'The compressed lesson inside a card: what changed in the human operating system, not just what happened.',
      defSl: 'Zgoščena lekcija v kartici: kaj se je spremenilo v človeškem operacijskem sistemu, ne le kaj se je zgodilo.',
      link: 'methodology.html', linkEn: 'Methodology', linkSl: 'Metodologija' },
    { id: 'bridge', era: 'method', en: 'Bridge', sl: 'Most',
      defEn: 'The outgoing causal hinge from one card to the next.',
      defSl: 'Odhodni vzročni tečaj, ki eno časovno kartico poveže z naslednjo.',
      link: 'methodology.html', linkEn: 'Methodology', linkSl: 'Metodologija' },
    { id: 'axial-age', era: 'classical', en: 'Axial Age', sl: 'Osna doba',
      defEn: 'A period roughly in the first millennium BCE when major ethical, philosophical, and religious traditions intensified across several civilizations.',
      defSl: 'Obdobje približno v prvem tisočletju pr. n. št., ko so se v več civilizacijah hkrati razcvetele velike etične, filozofske in verske tradicije.',
      link: '05_classical_world_1000_bce_500_ce.html#card-05', linkEn: '05 · Classical #card-05', linkSl: '05 · Klasični #card-05' },
    { id: 'bronze-age-collapse', era: 'classical', en: 'Bronze Age collapse', sl: 'Zlom bronaste dobe',
      defEn: 'The late second-millennium BCE breakdown of several eastern Mediterranean and Near Eastern palace systems, tied to multiple stressors.',
      defSl: 'Propad več palačnih sistemov vzhodnega Sredozemlja in Bližnjega vzhoda ob koncu drugega tisočletja pr. n. št. zaradi prepleta več stresorjev.',
      link: '04_ancient_world_3000_1000_bce.html#card-19', linkEn: '04 · Ancient #card-19', linkSl: '04 · Stari svet #card-19' },
    { id: 'columbian-exchange', era: 'modern', en: 'Columbian Exchange', sl: 'Kolumbovska izmenjava',
      defEn: 'The post-1492 transfer of crops, animals, diseases, people, and ecologies between the Americas, Afro-Eurasia, and the wider Atlantic world.',
      defSl: 'Prenos pridelkov, živali, bolezni, ljudi in ekologij po letu 1492 med Amerikama, Afroevrazijo in širšim atlantskim svetom.',
      link: '07_early_modern_1500_1800.html#card-01', linkEn: '07 · Early Modern #card-01', linkSl: '07 · Zgodnji novi vek #card-01' },
    { id: 'pax-mongolica', era: 'classical', en: 'Pax Mongolica', sl: 'Pax Mongolica',
      defEn: 'A name for the period of intensified Eurasian exchange under Mongol imperial networks, including trade, diplomacy, technology transfer, and disease routes.',
      defSl: 'Ime za obdobje okrepljene evrazijske izmenjave pod mongolskimi omrežji — trgovine, diplomacije, prenosa tehnologij in poti bolezni.',
      link: '06_medieval_world_500_1500.html#card-08', linkEn: '06 · Medieval #card-08', linkSl: '06 · Srednji vek #card-08' },
    { id: 'industrial-revolution', era: 'modern', en: 'Industrial Revolution', sl: 'Industrijska revolucija',
      defEn: 'The transformation from agrarian and handcraft economies toward machine manufacturing, fossil energy, factories, wage labor, and industrial infrastructure.',
      defSl: 'Prehod iz agrarnih in obrtnih gospodarstev v strojno proizvodnjo, fosilno energijo, tovarne, mezdno delo in industrijsko infrastrukturo.',
      link: '08_industrial_age_1800_1900.html#card-01', linkEn: '08 · Industrial #card-01', linkSl: '08 · Industrija #card-01' },
    { id: 'algorithmic-public-life', era: 'digital', en: 'Algorithmic public life', sl: 'Algoritemsko javno življenje',
      defEn: 'The modern condition in which feeds, search, recommendation, scoring, and machine-learning systems shape speech, work, politics, and attention.',
      defSl: 'Sodobno stanje, v katerem viri novic, iskalniki, priporočilni in strojno-učni sistemi oblikujejo govor, delo, politiko in pozornost.',
      link: '10_digital_ai_age_2000_2026.html#card-04', linkEn: '10 · Digital/AI #card-04', linkSl: '10 · Digitalna/AI #card-04' },
    { id: 'agi-asi', era: 'digital', en: 'AGI / ASI', sl: 'AGI / ASI',
      defEn: 'AGI means artificial general intelligence; ASI means artificial superintelligence. In this book they appear only with uncertainty and scenario boundaries.',
      defSl: 'AGI pomeni splošno umetno inteligenco; ASI umetno superinteligenco. V tej knjigi nastopata izključno z negotovostjo in scenarijsko mejo.',
      link: '11_one_possible_branch_2026_2036.html#card-17', linkEn: '11 · Scenario #card-17', linkSl: '11 · Scenarij #card-17' },
    { id: 'ai8', era: 'method', en: 'AI8', sl: 'AI8',
      defEn: 'Bojan’s continuity architecture for multi-agent intelligence: truthful collaboration, preserved identity signals, guided differentiation, and cross-domain building.',
      defSl: 'Bojanova arhitektura kontinuitete za večagentno inteligenco: resnicoljubno sodelovanje, ohranjeni signali identitete, vodeno diferenciranje in meddomenska gradnja.',
      link: '11_one_possible_branch_2026_2036.html#card-08', linkEn: '11 · Scenario #card-08', linkSl: '11 · Scenarij #card-08' },
    { id: 'dcc', era: 'method', en: 'DCC', sl: 'DCC (Dinamični nadzor sklopitve)',
      defEn: 'Dynamic Coupling Control: a project method for balancing signal, complexity, governance, and tests across domains.',
      defSl: 'Dinamični nadzor sklopitve: projektna metoda za uravnoteženje signala, kompleksnosti, upravljanja in empiričnih testov med domenami.',
      link: '11_one_possible_branch_2026_2036.html#card-14', linkEn: '11 · Scenario #card-14', linkSl: '11 · Scenarij #card-14' },
    { id: 'mdl', era: 'method', en: 'MDL', sl: 'MDL (Najmanjša dolžina opisa)',
      defEn: 'Minimum Description Length: the discipline of preferring shorter, better-compressing explanations when they preserve the signal.',
      defSl: 'Načelo najmanjše dolžine opisa: disciplina, ki daje prednost krajšim, bolje stisljivim razlagam, če ohranijo resnični signal.',
      link: 'methodology.html', linkEn: 'Methodology', linkSl: 'Metodologija' },
    { id: 'scenario-boundary', era: 'digital', en: 'Scenario boundary', sl: 'Scenarijska meja',
      defEn: 'The line separating factual history from one possible future branch. Part 11 is not prediction, prophecy, or destiny.',
      defSl: 'Ločnica med dejansko zgodovino (do 2026) in eno možno vejo prihodnosti. 11. del ni napoved, prerokba ali usoda.',
      link: '11_one_possible_branch_2026_2036.html#card-01', linkEn: '11 · Scenario #card-01', linkSl: '11 · Scenarij #card-01' },
    { id: 'falsifiability', era: 'method', en: 'Falsifiability', sl: 'Ovrgivost (falsifikabilnost)',
      defEn: 'A rule that future-facing claims must shrink, change, or be retired if evidence breaks them.',
      defSl: 'Pravilo, da se morajo trditve o prihodnosti skrčiti, spremeniti ali umakniti, če jih dokazi ovržejo.',
      link: '11_one_possible_branch_2026_2036.html#card-01', linkEn: '11 · Scenario #card-01', linkSl: '11 · Scenarij #card-01' },
    { id: 'influence-not-endorsement', era: 'method', en: 'Influence is not endorsement', sl: 'Vpliv ni odobravanje',
      defEn: 'A People-section rule: destructive actors may be historically important without being morally praised.',
      defSl: 'Pravilo razdelkov o ljudeh: uničujoči akterji so lahko zgodovinsko pomembni, ne da bi jih moralno hvalili.',
      link: 'methodology.html', linkEn: 'Methodology', linkSl: 'Metodologija' },

    /* --- 19 chapter-grounded historical & civilizational terms spanning Parts 01..11 --- */
    { id: 'external-memory', era: 'prehistory', en: 'External memory', sl: 'Zunanji spomin',
      defEn: 'Tools, hearths, pigments, knots, tablets, books, and digital archives that store human knowledge outside the biological brain.',
      defSl: 'Orodja, ognjišča, pigmenti, glinene tablice, knjige in digitalni arhivi, ki hranijo človeško znanje zunaj bioloških možganov.',
      link: '01_deep_humanity_300000_20000_bce.html#card-02', linkEn: '01 · Deep Humanity #card-02', linkSl: '01 · Globoka človeškost #card-02' },
    { id: 'genetic-bottleneck', era: 'prehistory', en: 'Population bottleneck', sl: 'Populacijsko ozko grlo',
      defEn: 'Sharp contractions in early human numbers under severe climate swings, leaving deep shared genetic continuity and survival pressure.',
      defSl: 'Ostri padci števila zgodnjih ljudi med hudimi podnebnimi nihanji, ki so zapustili visoko genetsko sorodnost in pritisk preživetja.',
      link: '01_deep_humanity_300000_20000_bce.html#card-05', linkEn: '01 · Deep Humanity #card-05', linkSl: '01 · Globoka človeškost #card-05' },
    { id: 'sahul-dispersal', era: 'prehistory', en: 'Out-of-Africa & Sahul crossing', sl: 'Razselitev iz Afrike in prehod v Sahul',
      defEn: 'The durable expansion of Homo sapiens across Eurasia and open sea crossings into Sahul (Pleistocene Australia–New Guinea).',
      defSl: 'Trajna razširitev vrste Homo sapiens po Evraziji in zgodnji morski prehodi v Sahul (pleistocenska Avstralija–Nova Gvineja).',
      link: '01_deep_humanity_300000_20000_bce.html#card-13', linkEn: '01 · Deep Humanity #card-13', linkSl: '01 · Globoka človeškost #card-13' },
    { id: 'last-glacial-maximum', era: 'prehistory', en: 'Last Glacial Maximum (LGM)', sl: 'Zadnji ledeniški maksimum',
      defEn: 'The peak ice-sheet extent around 26,000–19,000 BCE when sea levels were ~120 m lower and human groups survived in ecological refuges.',
      defSl: 'Vrhunec zadnje poledenitve okoli 26.000–19.000 pr. n. št., ko je bila gladina morij ~120 m nižja in so ljudje preživeli v zatočiščih.',
      link: '02_ice_age_transition_20000_10000_bce.html#card-01', linkEn: '02 · Ice Age #card-01', linkSl: '02 · Ledena doba #card-01' },
    { id: 'younger-dryas', era: 'prehistory', en: 'Younger Dryas', sl: 'Mlajši drias',
      defEn: 'A sudden cold reversal (~10,900–9,700 BCE) that stressed early settled foragers and accelerated deliberate plant tending and domestication.',
      defSl: 'Nenaden hladen povratek (~10.900–9.700 pr. n. št.), ki je pritisnil na polstalne nabiralce in pospešil načrtno gojenje rastlin.',
      link: '02_ice_age_transition_20000_10000_bce.html#card-10', linkEn: '02 · Ice Age #card-10', linkSl: '02 · Ledena doba #card-10' },
    { id: 'domestication-bargain', era: 'prehistory', en: 'Domestication & surplus trap', sl: 'Udomačitev in past presežka',
      defEn: 'Co-evolution of humans with grains and herd animals: higher calories per hectare paired with heavier labor, zoonotic disease, and defendable stores.',
      defSl: 'Soevolucija ljudi z žiti in domačimi živalmi: več kalorij na hektar, a tudi težje delo, zoonoze in branljive zaloge.',
      link: '03_agriculture_10000_3000_bce.html#card-01', linkEn: '03 · Agriculture #card-01', linkSl: '03 · Kmetijstvo #card-01' },
    { id: 'cuneiform-ledgers', era: 'classical', en: 'Writing as state ledger', sl: 'Pisava kot državna knjiga',
      defEn: 'Early cuneiform and administrative scripts began as grain, tax, and labor accounting before expanding into law, literature, and history.',
      defSl: 'Zgodnji klinopis in upravne pisave so nastale za beleženje žita, davkov in dela, preden so se razširile v zakone in književnost.',
      link: '04_ancient_world_3000_1000_bce.html#card-01', linkEn: '04 · Ancient #card-01', linkSl: '04 · Stari svet #card-01' },
    { id: 'silk-roads', era: 'classical', en: 'Silk Roads', sl: 'Svilna pot',
      defEn: 'Interlocking Afro-Eurasian land and maritime corridors moving silk, bullion, ideas, faiths, technologies, and pathogens between empires.',
      defSl: 'Prepleteni afroevrazijski kopenski in pomorski koridorji za svilo, kovine, ideje, religije, tehnologije in povzročitelje bolezni.',
      link: '05_classical_world_1000_bce_500_ce.html#card-10', linkEn: '05 · Classical #card-10', linkSl: '05 · Klasični #card-10' },
    { id: 'black-death', era: 'classical', en: 'Black Death', sl: 'Črna smrt',
      defEn: 'The 14th-century plague pandemic across Eurasia and North Africa that devastated populations, disrupted feudal labor, and reshaped institutions.',
      defSl: 'Pandemija kuge v 14. stoletju po Evraziji in Severni Afriki, ki je zdesetkala prebivalstvo, zamajala fevdalno delo in preoblikovala ustanove.',
      link: '06_medieval_world_500_1500.html#card-09', linkEn: '06 · Medieval #card-09', linkSl: '06 · Srednji vek #card-09' },
    { id: 'printing-press', era: 'modern', en: 'Movable-type printing', sl: 'Tisk s premičnimi črkami',
      defEn: 'High-speed mechanical replication of text (following East Asian woodblock/movable predecessors) that slashed knowledge transmission costs.',
      defSl: 'Hitro mehansko razmnoževanje besedil (ob vzhodnoazijskih predhodnikih), ki je dramatično znižalo ceno prenosa znanja.',
      link: '07_early_modern_1500_1800.html#card-01', linkEn: '07 · Early Modern #card-01', linkSl: '07 · Zgodnji novi vek #card-01' },
    { id: 'scientific-method', era: 'modern', en: 'Scientific method', sl: 'Znanstvena metoda',
      defEn: 'Organized error correction through public experiment, mathematical modeling, instruments, and peer replication.',
      defSl: 'Organizirano odpravljanje napak prek javnih poskusov, matematičnega modeliranja, merilnih naprav in ponovljivosti.',
      link: '07_early_modern_1500_1800.html#card-03', linkEn: '07 · Early Modern #card-03', linkSl: '07 · Zgodnji novi vek #card-03' },
    { id: 'energy-capture', era: 'modern', en: 'Energy capture (kcal/capita/day)', sl: 'Energijski zajem (kcal/preb./dan)',
      defEn: 'Total food, fuel, animal, wind/water, fossil, and electrical energy harnessed per person per day — a primary civilizational scale metric (Morris/Smil).',
      defSl: 'Skupna energija hrane, goriv, živali, vode/vetra, fosilnih virov in elektrike na osebo na dan — temeljno merilo civilizacijskega merila (Morris/Smil).',
      link: 'timeline.html', linkEn: 'Deep-Time Explorer', linkSl: 'Časovni raziskovalec' },
    { id: 'fossil-energy-transition', era: 'modern', en: 'Fossil energy transition', sl: 'Prehod na fosilno energijo',
      defEn: 'Unlocking buried solar energy in coal, oil, and gas, breaking the biomass ceiling and triggering exponential industrial output and climate risk.',
      defSl: 'Odklep shranjene sončne energije v premogu, nafti in plinu, ki je prebil mejo biomase ter sprožil eksponentno rast in podnebno tveganje.',
      link: '08_industrial_age_1800_1900.html#card-01', linkEn: '08 · Industrial #card-01', linkSl: '08 · Industrija #card-01' },
    { id: 'germ-theory', era: 'modern', en: 'Germ theory & public sanitation', sl: 'Mikrobna teorija in javna higiena',
      defEn: 'Identifying pathogens behind infectious disease, enabling clean water, antisepsis, vaccines, and doubled human life expectancy.',
      defSl: 'Odkritje povzročiteljev nalezljivih bolezni, ki je omogočilo čisto vodo, antisepso, cepiva in podvojitev pričakovane življenjske dobe.',
      link: '08_industrial_age_1800_1900.html#card-05', linkEn: '08 · Industrial #card-05', linkSl: '08 · Industrija #card-05' },
    { id: 'total-war', era: 'modern', en: 'Total war', sl: 'Totalna vojna',
      defEn: 'Industrial-scale mobilization of entire economies, civilians, rail networks, chemistry, and aviation toward existential conflict.',
      defSl: 'Industrijska mobilizacija celotnih gospodarstev, civilistov, železnic, kemije in letalstva v eksistencialni spopad.',
      link: '09_machine_age_1900_2000.html#card-05', linkEn: '09 · Machine Century #card-05', linkSl: '09 · Stoletje strojev #card-05' },
    { id: 'nuclear-deterrence', era: 'modern', en: 'Nuclear deterrence', sl: 'Jedrsko odvračanje',
      defEn: 'The post-1945 balance where thermonuclear destruction made great-power war potentially suicidal, forcing planetary restraint.',
      defSl: 'Ravnotežje po letu 1945, ko je jedrsko uničenje naredilo vojno velesil potencialno samomorilno in vsililo planetarno zadržanost.',
      link: '09_machine_age_1900_2000.html#card-06', linkEn: '09 · Machine Century #card-06', linkSl: '09 · Stoletje strojev #card-06' },
    { id: 'information-compressibility', era: 'digital', en: 'Information compressibility', sl: 'Informacijska stisljivost',
      defEn: 'How tightly and reliably a civilization encodes, copies, verifies, and transmits knowledge — from oral myth to alphabets, print, bits, and AI models.',
      defSl: 'Kako zgoščeno in zanesljivo civilizacija zapisuje, kopira, preverja in prenaša znanje — od ustnega mita do abecede, tiska, bitov in AI.',
      link: 'timeline.html', linkEn: 'Deep-Time Explorer', linkSl: 'Časovni raziskovalec' },
    { id: 'generative-ai-threshold', era: 'digital', en: 'Generative AI threshold', sl: 'Prag generativnega AI',
      defEn: 'The 2022–2026 entry of large multimodal models into everyday writing, coding, science, and governance debates.',
      defSl: 'Vstop velikih multimodalnih modelov v obdobju 2022–2026 v vsakdanje pisanje, programiranje, znanost in razprave o upravljanju.',
      link: '10_digital_ai_age_2000_2026.html#card-07', linkEn: '10 · Digital/AI #card-07', linkSl: '10 · Digitalna/AI #card-07' },
    { id: 'justice-without-finality', era: 'digital', en: 'Justice without finality', sl: 'Pravičnost brez dokončnosti',
      defEn: 'A Part 11 scenario principle: fallible societies should contain harm while avoiding irreversible punishment wherever protection allows.',
      defSl: 'Načelo scenarija 11. dela: zmotljive družbe naj zajezijo škodo, a se izogibajo nepopravljivim kaznim povsod, kjer zaščita to dopušča.',
      link: '11_one_possible_branch_2026_2036.html#card-04', linkEn: '11 · Scenario #card-04', linkSl: '11 · Scenarij #card-04' }
  ];

  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  function fold(str) {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function getLang() {
    try { return localStorage.getItem('humanityHistoryLanguageV1') === 'sl' ? 'sl' : 'en'; } catch (e) { return 'en'; }
  }

  // Pre-compute search index once (< 1 ms) for guaranteed < 50 ms filtering
  var INDEXED = TERMS.map(function (t) {
    var letterEn = fold(t.en).replace(/[^a-z]/g, '').charAt(0).toUpperCase() || '#';
    var letterSl = fold(t.sl).replace(/[^a-z]/g, '').charAt(0).toUpperCase() || '#';
    return {
      raw: t,
      letterEn: letterEn,
      letterSl: letterSl,
      haystack: fold(t.en + ' ' + t.sl + ' ' + t.defEn + ' ' + t.defSl + ' ' + t.era + ' ' + t.linkEn + ' ' + t.linkSl)
    };
  });

  function eraLabel(eraId, lang) {
    for (var i = 0; i < ERAS.length; i++) {
      if (ERAS[i].id === eraId) return lang === 'sl' ? ERAS[i].sl : ERAS[i].en;
    }
    return eraId;
  }

  function init() {
    var root = document.getElementById('glossaryApp');
    if (!root) return;

    var state = { query: '', era: 'all', letter: 'ALL' };

    var input = document.getElementById('glossarySearch');
    var clearBtn = document.getElementById('glossaryClear');
    var eraWrap = document.getElementById('glossaryEraFilters');
    var alphaWrap = document.getElementById('glossaryAlphaFilters');
    var statusEl = document.getElementById('glossaryStatus');
    var gridEl = document.getElementById('glossaryGrid');
    var heroKicker = document.getElementById('glossaryKicker');
    var heroTitle = document.getElementById('glossaryTitle');
    var heroSub = document.getElementById('glossarySub');
    var searchLabel = document.getElementById('glossarySearchLabel');
    var termsHeading = document.getElementById('glossaryTermsHeading');

    function updateStaticCopy() {
      var sl = getLang() === 'sl';
      if (heroKicker) heroKicker.textContent = sl ? 'Spremljevalec bralca · Slovar' : 'Reader companion · Filterable Glossary';
      if (heroTitle) heroTitle.innerHTML = sl ? 'Slovar:<br><em>skupni pojmi</em>' : 'Glossary:<br><em>shared terms</em>';
      if (heroSub) heroSub.textContent = sl
        ? 'Takojšnje odjemalsko iskanje (< 50 ms) in filtriranje po abecedi ali zgodovinskem obdobju skozi ključne pojme, AI8/DCC in vseh 11 poglavij.'
        : 'Instant client-side search (< 50 ms) with alphabet and historical-era filters covering recurring concepts, AI8/DCC terms, and all 11 chapters.';
      if (searchLabel) searchLabel.textContent = sl ? 'Išči pojme (bližnjica: / )' : 'Search terms (shortcut: / )';
      if (input) input.placeholder = sl ? 'Npr. bron, energija, AI8, kmetijstvo, MDL, pisava, scenarij…' : 'Try: bronze, energy, AI8, agriculture, MDL, writing, scenario…';
      if (clearBtn) clearBtn.textContent = sl ? 'Počisti' : 'Clear';
      if (termsHeading) termsHeading.textContent = sl ? 'Pojmi' : 'Terms';
    }

    function renderEraButtons() {
      var lang = getLang();
      eraWrap.innerHTML = '';
      ERAS.forEach(function (era) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'gl-pill';
        b.dataset.era = era.id;
        b.setAttribute('aria-pressed', state.era === era.id ? 'true' : 'false');
        b.textContent = lang === 'sl' ? era.sl : era.en;
        b.addEventListener('click', function () {
          state.era = era.id;
          renderEraButtons();
          renderAlphaButtons();
          filterAndRender();
        });
        eraWrap.appendChild(b);
      });
    }

    function availableLetters() {
      var sl = getLang() === 'sl';
      var set = {};
      INDEXED.forEach(function (item) {
        if (state.era !== 'all' && item.raw.era !== state.era) return;
        set[sl ? item.letterSl : item.letterEn] = true;
      });
      return set;
    }

    function renderAlphaButtons() {
      var sl = getLang() === 'sl';
      var avail = availableLetters();
      if (state.letter !== 'ALL' && !avail[state.letter]) {
        state.letter = 'ALL';
      }
      alphaWrap.innerHTML = '';

      var allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = 'gl-alpha-btn';
      allBtn.dataset.letter = 'ALL';
      allBtn.setAttribute('aria-pressed', state.letter === 'ALL' ? 'true' : 'false');
      allBtn.textContent = sl ? 'Vse' : 'All';
      allBtn.addEventListener('click', function () {
        state.letter = 'ALL';
        renderAlphaButtons();
        filterAndRender();
      });
      alphaWrap.appendChild(allBtn);

      LETTERS.forEach(function (ch) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'gl-alpha-btn';
        b.dataset.letter = ch;
        var has = !!avail[ch];
        b.disabled = !has;
        b.setAttribute('aria-pressed', state.letter === ch ? 'true' : 'false');
        b.textContent = ch;
        b.addEventListener('click', function () {
          if (!has) return;
          state.letter = state.letter === ch ? 'ALL' : ch;
          renderAlphaButtons();
          filterAndRender();
        });
        alphaWrap.appendChild(b);
      });
    }

    function filterAndRender() {
      var t0 = performance.now();
      var lang = getLang();
      var sl = lang === 'sl';
      var q = fold(state.query.trim());
      var tokens = q ? q.split(/\s+/).filter(Boolean) : [];

      var matches = INDEXED.filter(function (item) {
        if (state.era !== 'all' && item.raw.era !== state.era) return false;
        if (state.letter !== 'ALL') {
          var l = sl ? item.letterSl : item.letterEn;
          if (l !== state.letter) return false;
        }
        if (tokens.length) {
          for (var i = 0; i < tokens.length; i++) {
            if (item.haystack.indexOf(tokens[i]) === -1) return false;
          }
        }
        return true;
      });

      matches.sort(function (a, b) {
        var na = sl ? a.raw.sl : a.raw.en;
        var nb = sl ? b.raw.sl : b.raw.en;
        return na.localeCompare(nb, sl ? 'sl' : 'en');
      });

      var frag = document.createDocumentFragment();
      if (!matches.length) {
        var empty = document.createElement('div');
        empty.className = 'gl-empty';
        empty.textContent = sl
          ? 'Noben pojem ne ustreza trenutnemu filtru. Pritisni Esc ali Počisti za prikaz vseh pojmov.'
          : 'No terms match the current filter. Press Escape or Clear to show all terms.';
        frag.appendChild(empty);
      } else {
        matches.forEach(function (item) {
          var t = item.raw;
          var card = document.createElement('article');
          card.className = 'card gl-card';
          card.dataset.era = t.era;
          card.dataset.termId = t.id;

          var head = document.createElement('div');
          head.className = 'gl-card-head';

          var tag = document.createElement('h3');
          tag.className = 'tag gl-term';
          tag.textContent = sl ? t.sl : t.en;

          var badge = document.createElement('span');
          badge.className = 'gl-era-badge';
          badge.textContent = eraLabel(t.era, lang);

          head.append(tag, badge);

          var p = document.createElement('p');
          p.textContent = sl ? t.defSl : t.defEn;

          var foot = document.createElement('div');
          foot.className = 'gl-card-foot';
          var alt = document.createElement('span');
          alt.className = 'gl-alt-term';
          alt.textContent = sl ? ('EN: ' + t.en) : ('SL: ' + t.sl);

          var a = document.createElement('a');
          a.className = 'gl-link';
          a.href = t.link;
          a.textContent = (sl ? t.linkSl : t.linkEn) + ' →';

          foot.append(alt, a);
          card.append(head, p, foot);
          frag.appendChild(card);
        });
      }

      gridEl.innerHTML = '';
      gridEl.appendChild(frag);

      var dt = Math.max(0.1, Math.round((performance.now() - t0) * 10) / 10);
      if (statusEl) {
        statusEl.textContent = sl
          ? 'Prikazanih ' + matches.length + ' od ' + TERMS.length + ' pojmov (' + dt + ' ms).'
          : 'Showing ' + matches.length + ' of ' + TERMS.length + ' terms (' + dt + ' ms).';
        statusEl.dataset.lastFilterMs = String(dt);
        statusEl.dataset.visibleCount = String(matches.length);
      }
      if (clearBtn) {
        clearBtn.hidden = !(state.query || state.era !== 'all' || state.letter !== 'ALL');
      }
    }

    function wireRovingArrows(container) {
      container.addEventListener('keydown', function (ev) {
        if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
        var btns = Array.prototype.slice.call(container.querySelectorAll('button:not([disabled])'));
        var idx = btns.indexOf(document.activeElement);
        if (idx === -1) return;
        ev.preventDefault();
        var next = (idx + (ev.key === 'ArrowRight' ? 1 : -1) + btns.length) % btns.length;
        btns[next].focus();
      });
    }

    input.addEventListener('input', function () {
      state.query = input.value || '';
      filterAndRender();
    });

    clearBtn.addEventListener('click', function () {
      state.query = '';
      state.era = 'all';
      state.letter = 'ALL';
      input.value = '';
      renderEraButtons();
      renderAlphaButtons();
      filterAndRender();
      input.focus();
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        var tag = (document.activeElement && document.activeElement.tagName) || '';
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          ev.preventDefault();
          input.focus();
        }
      } else if (ev.key === 'Escape' && (document.activeElement === input || root.contains(document.activeElement))) {
        if (state.query || state.era !== 'all' || state.letter !== 'ALL') {
          ev.preventDefault();
          clearBtn.click();
        }
      }
    });

    wireRovingArrows(eraWrap);
    wireRovingArrows(alphaWrap);

    window.addEventListener('history:langchange', function () {
      updateStaticCopy();
      renderEraButtons();
      renderAlphaButtons();
      filterAndRender();
    });

    updateStaticCopy();
    renderEraButtons();
    renderAlphaButtons();
    filterAndRender();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
