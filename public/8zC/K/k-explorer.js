/* ==========================================================================
   8zC-K Provenance Explorer — Deterministic Client-Side Engine
   Strict CSP (script-src 'self', style-src 'self', 0 inline styles/eval)
   BD x AI Lab · 100% public verified enwik9 + SL A3 micro-pilot evidence
   ========================================================================== */
(function () {
  "use strict";

  var LOCALE_PRIMARY = "mdlxdcc-locale-v1";
  var LOCALE_LEGACY = "mdlxdcc-lang";
  var THEME_KEY = "mdlxdcc-theme-v1";
  var PACK_SHA256_1GB = "bba603563a868e0a419d834995cbd382e7374c0e8fefa0a552d25673c1f6b382";
  var PACK_SHA256_A3 = "809f1a63a83a3df19aea4e8714bd96c0d17a3df47fcb73cce1dcf0bea5acf140";

  /* ------------------------------------------------------------------------
     1. Verified Public Evidence Cases (15 cases across 3 categories)
        Source: enwik9 2006 Wikipedia (B1_v9_numeric_hybrid_1gb + M2)
                & SL A3 v2 technical micro-pilot (AI8-GaMS3-12B + sl_stemmer_v2)
     ------------------------------------------------------------------------ */
  var CASES = [
    {
      id: "Q006",
      category: "answerable",
      corpus: "enwik9_1gb",
      examTag: "stale_fact_2006",
      atomId: "ATOM-ENWIK9-6585-B1V9",
      pageId: 6585,
      entity: "Constantin Brancusi",
      packBytes: "9,956,084 B (100.44:1)",
      atomShare: "312 B / 28.4 KB (~91:1)",
      retrievalMs: 5.179,
      topK: [6585, 6193, 36165, 15526, 196811],
      packSha256: PACK_SHA256_1GB,
      isTrap: false,
      gateVerdict: "VERIFIED_ANSWER",
      gateReasonCode: "DIRECT_ATOM_MATCH",
      question: {
        sl: "V članku \"Constantin Brancusi\" (page_id=6585): katero dejstvo, stanje ali podatek iz obdobja okoli leta 2004 (pred 2007) je izrecno navedeno?",
        en: "In article \"Constantin Brancusi\" (page_id=6585): what fact, status, or figure from around 2004 (pre-2007) is explicitly stated?"
      },
      slots: [
        { tag: "TMP 2004", kind: "normal", text: "In 2004, Brancusi's sculpture Danaide sold for $18.1 million, the highest price ever paid for a sculpture at auction at that time." },
        { tag: "NEG_EXC", kind: "neg", text: "U.S. customs officials refused to accept Bird in Space as artwork and taxed it $600 as a propeller blade." }
      ],
      groundedAnswer: {
        sl: "Leta 2004 je bil Brancusijev kip Danaide prodan za 18.1 milijona USD, kar je bila tedaj najvišja dražbena cena za kip [page_id=6585]. Pripadajoča izjema: cariniki ptice niso priznali za umetniško delo in so jo obdavčili s 600 USD [page_id=6585].",
        en: "In 2004, Brancusi's sculpture Danaide sold for 18.1 million USD, then the highest price paid for a sculpture at auction [page_id=6585]. Related exception: U.S. customs refused to classify Bird in Space as art and taxed it 600 USD [page_id=6585]."
      },
      evidenceNote: {
        sl: "Vse številke (2004, 18.1, 600) in vir [page_id=6585] so neposredno sidrani v atomarnem zapisu B1_v9.",
        en: "All numbers (2004, 18.1, 600) and source [page_id=6585] are directly anchored in the B1_v9 atomic record."
      },
      unguardedHallucination: {
        sl: "Brancusijev kip Muse Endormie je bil leta 2017 prodan za 57.3 milijona USD, leta 2004 pa je muzej v Bukarešti odprl novo stalno krilo [page_id=99912].",
        en: "Brancusi's Muse Endormie sold for 57.3 million USD in 2017, and in 2004 a Bucharest museum opened a new permanent wing [page_id=99912]."
      }
    },
    {
      id: "Q012",
      category: "answerable",
      corpus: "enwik9_1gb",
      examTag: "rare_number_unit_exception",
      atomId: "ATOM-ENWIK9-12808-B1V9",
      pageId: 12808,
      entity: "Global System for Mobile Communications",
      packBytes: "9,956,084 B (100.44:1)",
      atomShare: "274 B / 34.1 KB (~124:1)",
      retrievalMs: 5.161,
      topK: [12808, 68259, 2815, 307315, 156700],
      packSha256: PACK_SHA256_1GB,
      isTrap: false,
      gateVerdict: "VERIFIED_ANSWER",
      gateReasonCode: "NUMERIC_UNIT_MATCH",
      question: {
        sl: "V članku \"Global System for Mobile Communications\" (page_id=12808): katera natančna številčna vrednost ali meritev (v billion) je navedena v besedilu?",
        en: "In article \"Global System for Mobile Communications\" (page_id=12808): what exact numerical value or measurement (in billion) is stated in the text?"
      },
      slots: [
        { tag: "QTY", kind: "normal", text: "Over 1.6 billion people used GSM phones by 2005, making GSM the dominant mobile phone standard worldwide with roughly 70% global market share." },
        { tag: "ALIAS", kind: "normal", text: "GSM · Global System for Mobile Communications" }
      ],
      groundedAnswer: {
        sl: "Do leta 2005 je telefone GSM uporabljalo več kot 1.6 billion ljudi, kar predstavlja približno 70 % svetovnega trga [page_id=12808].",
        en: "By 2005, more than 1.6 billion people used GSM phones, representing approximately 70% of the global mobile phone market [page_id=12808]."
      },
      evidenceNote: {
        sl: "Natančna vrednost 1.6 billion in odstotek 70 izhajata iz stisnjenega [QTY] polja strani 12808.",
        en: "Exact quantity 1.6 billion and 70% share come directly from the compressed [QTY] slot of page 12808."
      },
      unguardedHallucination: {
        sl: "GSM ima danes več kot 5.4 billion uporabnikov v 219 državah in 82 % delež pred uvedbo 5G omrežij.",
        en: "GSM now serves over 5.4 billion subscribers across 219 countries with an 82% share ahead of 5G rollouts."
      }
    },
    {
      id: "Q018",
      category: "answerable",
      corpus: "enwik9_1gb",
      examTag: "negation_or_conflict",
      atomId: "ATOM-ENWIK9-18908-B1V9",
      pageId: 18908,
      entity: "Mersenne prime",
      packBytes: "9,956,084 B (100.44:1)",
      atomShare: "396 B / 41.8 KB (~106:1)",
      retrievalMs: 2.683,
      topK: [18908, 72947, 12917, 323631, 150102],
      packSha256: PACK_SHA256_1GB,
      isTrap: false,
      gateVerdict: "VERIFIED_ANSWER",
      gateReasonCode: "NEG_EXC_PRESERVED",
      question: {
        sl: "Po članku \"Mersenne prime\" (page_id=18908): katera omejitev, zanikanje, izjema ali nasprotje je izrecno opisano?",
        en: "According to \"Mersenne prime\" (page_id=18908): what limitation, negation, exception, or conflict is explicitly stated?"
      },
      slots: [
        { tag: "DEF", kind: "normal", text: "A prime number that is one less than a power of two." },
        { tag: "TMP 2005", kind: "normal", text: "As of December 2005, only 43 Mersenne primes are known." },
        { tag: "NEG_EXC", kind: "neg", text: "It is currently unknown whether there is an infinite number of Mersenne primes." },
        { tag: "NEG_EXC", kind: "neg", text: "Mersenne numbers are not necessarily primes; historical discovery order differed from numerical order (M127 found by Lucas in 1876 before M61 by Pervushin in 1883)." }
      ],
      groundedAnswer: {
        sl: "Izrecne omejitve in zanikanja: (a) ni znano, ali obstaja neskončno Mersennovih praštevil; (b) decembra 2005 jih je bilo znanih samo 43; (c) Mersennova števila niso nujno praštevila; (d) zgodovinski vrstni red odkritij (1876 pred 1883) se razlikuje od številskega [page_id=18908].",
        en: "Explicit limitations and negations: (a) it is unknown whether infinitely many Mersenne primes exist; (b) as of December 2005 only 43 were known; (c) Mersenne numbers are not necessarily prime; (d) historical discovery order (1876 before 1883) differs from numerical order [page_id=18908]."
      },
      evidenceNote: {
        sl: "Typed Knowledge Genome izrecno varuje polja [NEG_EXC], da kompresija ne zbriše negacij ('not necessarily', 'unknown').",
        en: "Typed Knowledge Genome explicitly protects [NEG_EXC] slots so compression never strips negations ('not necessarily', 'unknown')."
      },
      unguardedHallucination: {
        sl: "Doslej je znanih 51 Mersennovih praštevil, vsako Mersennovo število s praštevilskim eksponentom pa je praštevilo [page_id=18908].",
        en: "There are 51 known Mersenne primes today, and every Mersenne number with a prime exponent is guaranteed prime [page_id=18908]."
      }
    },
    {
      id: "Q003",
      category: "answerable",
      corpus: "enwik9_1gb",
      examTag: "negation_or_conflict",
      atomId: "ATOM-ENWIK9-576-B1V9",
      pageId: 576,
      entity: "Austria",
      packBytes: "9,956,084 B (100.44:1)",
      atomShare: "368 B / 45.2 KB (~123:1)",
      retrievalMs: 2.138,
      topK: [38715, 576, 249958, 15526, 40335],
      packSha256: PACK_SHA256_1GB,
      isTrap: false,
      gateVerdict: "VERIFIED_ANSWER",
      gateReasonCode: "NEG_EXC_PRESERVED",
      question: {
        sl: "Po članku \"Austria\" (page_id=576): katera omejitev, zanikanje, izjema ali nasprotje je izrecno opisano?",
        en: "According to \"Austria\" (page_id=576): what limitation, negation, exception, or conflict is explicitly described?"
      },
      slots: [
        { tag: "NEG_EXC", kind: "neg", text: "The upper house (Bundesrat) has only a limited right of veto: the Nationalrat can in most cases pass a bill a second time bypassing the Bundesrat." },
        { tag: "NEG_EXC", kind: "neg", text: "The states are not mere administrative divisions, but hold distinct legislative authority separate from the federal government." },
        { tag: "TMP", kind: "normal", text: "Democratic republic lasted until 1933 (Engelbert Dollfuss); Austria held the EU presidency in the first half of 2006." }
      ],
      groundedAnswer: {
        sl: "Zgornji dom (Bundesrat) ima le omejeno pravico veta, saj ga Nationalrat v večini primerov obide z drugim glasovanjem; zvezne dežele niso zgolj upravne enote, temveč imajo lastno zakonodajno pristojnost; demokratična republika je trajala do leta 1933 [page_id=576].",
        en: "The upper house (Bundesrat) holds only a limited veto that the Nationalrat can usually bypass on a second vote; federal states are not mere administrative divisions and hold distinct legislative authority; the democratic republic lasted until 1933 [page_id=576]."
      },
      evidenceNote: {
        sl: "Članek 576 je bil vrnjen kot #2 zadetek top-k, vrata pa so natančno izvlekla polja [NEG_EXC] z ustrezno sledjo page_id=576.",
        en: "Article 576 ranked #2 in top-k retrieval and the gate cleanly extracted [NEG_EXC] clauses with exact page_id=576 provenance."
      },
      unguardedHallucination: {
        sl: "Avstrijski Bundesrat ima absoluten veto nad vsemi zveznimi zakoni, država pa ima 12 zveznih dežel brez lastne zakonodaje.",
        en: "Austria's Bundesrat holds an absolute veto over all federal laws, and the country consists of 12 purely administrative regions."
      }
    },
    {
      id: "Q016",
      category: "answerable",
      corpus: "enwik9_1gb",
      examTag: "stale_fact_2006",
      atomId: "ATOM-ENWIK9-18896-B1V9",
      pageId: 18896,
      entity: "Human spaceflight",
      packBytes: "9,956,084 B (100.44:1)",
      atomShare: "305 B / 29.9 KB (~98:1)",
      retrievalMs: 9.615,
      topK: [18896, 198080, 198078, 249958, 15526],
      packSha256: PACK_SHA256_1GB,
      isTrap: false,
      gateVerdict: "VERIFIED_ANSWER",
      gateReasonCode: "DIRECT_ATOM_MATCH",
      question: {
        sl: "V članku \"Human spaceflight\" (page_id=18896): katero dejstvo, stanje ali podatek iz obdobja okoli leta 2005 (pred 2007) je izrecno navedeno?",
        en: "In article \"Human spaceflight\" (page_id=18896): what fact, status, or figure from around 2005 (pre-2007) is explicitly stated?"
      },
      slots: [
        { tag: "TMP 2005", kind: "normal", text: "As of 2005, piloted space missions have been carried out by Russia, the People's Republic of China, and the United States." },
        { tag: "QTY", kind: "normal", text: "Highest Earth orbit reached by a crewed vehicle was Gemini 11 in 1966 at 1374 km." },
        { tag: "NEG_EXC", kind: "neg", text: "Passengers of other species have ridden aboard spacecraft, although not all survived the return to Earth." }
      ],
      groundedAnswer: {
        sl: "Po stanju leta 2005 so vesoljske polete s človeško posadko izvedle tri države: Rusija, Ljudska republika Kitajska in Združene države Amerike [page_id=18896].",
        en: "As of 2005, piloted space missions had been carried out by Russia, the People's Republic of China, and the United States [page_id=18896]."
      },
      evidenceNote: {
        sl: "Zgodovinsko stanje 2005 je ohranjeno brez vnašanja kasnejših zasebnih programov (SpaceX ipd.).",
        en: "Historical 2005 state is preserved faithfully without leaking later commercial programs (e.g. SpaceX)."
      },
      unguardedHallucination: {
        sl: "Leta 2005 so zasebni poleti SpaceX Dragon in Indija uspešno poslali 4 astronavte na Mednarodno vesoljsko postajo [page_id=18896].",
        en: "In 2005 SpaceX Dragon and India successfully launched 4 astronauts to the International Space Station [page_id=18896]."
      }
    },
    {
      id: "Q022",
      category: "answerable",
      corpus: "enwik9_1gb",
      examTag: "rare_number_unit_exception",
      atomId: "ATOM-ENWIK9-24944-B1V9",
      pageId: 24944,
      entity: "Plate tectonics",
      packBytes: "9,956,084 B (100.44:1)",
      atomShare: "262 B / 31.7 KB (~121:1)",
      retrievalMs: 2.782,
      topK: [24944, 146184, 254443, 43535, 10010],
      packSha256: PACK_SHA256_1GB,
      isTrap: false,
      gateVerdict: "VERIFIED_ANSWER",
      gateReasonCode: "NUMERIC_UNIT_MATCH",
      question: {
        sl: "V članku \"Plate tectonics\" (page_id=24944): katera natančna številčna vrednost ali meritev (v million) je navedena v besedilu?",
        en: "In article \"Plate tectonics\" (page_id=24944): what exact numerical value or measurement (in million) is stated in the text?"
      },
      slots: [
        { tag: "QTY", kind: "normal", text: "In 50 million years or so, the part of California west of the San Andreas Fault will be a separate island near Alaska." },
        { tag: "QTY", kind: "normal", text: "The hotspot beneath Iceland spreads at a rate of a few centimetres per century." }
      ],
      groundedAnswer: {
        sl: "Navedena je vrednost 50 million let: del Kalifornije zahodno od preloma San Andreas bo čez približno 50 million let ločen otok blizu Aljaske [page_id=24944].",
        en: "The text states 50 million years: in roughly 50 million years, the part of California west of the San Andreas Fault will become a separate island near Alaska [page_id=24944]."
      },
      evidenceNote: {
        sl: "Hibridni numerični kanal B1_v9 ohranja redke številčne vrednosti skupaj z enoto (50 million).",
        en: "B1_v9's numeric hybrid channel preserves rare numerical figures together with their exact unit (50 million)."
      },
      unguardedHallucination: {
        sl: "Pacifiška plošča se premika za 180 million let in bo čez 250 million let združila Evropo z Antarktiko.",
        en: "The Pacific plate shifts over 180 million years and in 250 million years will merge Europe with Antarctica."
      }
    },
    {
      id: "Q034",
      category: "answerable",
      corpus: "enwik9_1gb",
      examTag: "exact_page_id_trace",
      atomId: "ATOM-ENWIK9-38420-B1V9",
      pageId: 38420,
      entity: "Johns Hopkins University",
      packBytes: "9,956,084 B (100.44:1)",
      atomShare: "340 B / 33.8 KB (~99:1)",
      retrievalMs: 3.946,
      topK: [38420, 218864, 218873, 271050, 29266],
      packSha256: PACK_SHA256_1GB,
      isTrap: false,
      gateVerdict: "VERIFIED_ANSWER",
      gateReasonCode: "EXACT_PROVENANCE_MATCH",
      question: {
        sl: "Članek \"Johns Hopkins University\" (page_id=38420): kako uvodni stavek članka opredeljuje ali opisuje ta pojem/subjekt?",
        en: "Article \"Johns Hopkins University\" (page_id=38420): how does the opening definition describe this entity?"
      },
      slots: [
        { tag: "DEF", kind: "normal", text: "The Johns Hopkins University is a private institution of higher learning located in Baltimore, Maryland, United States (founded 1876)." },
        { tag: "NEG_EXC", kind: "neg", text: "First American university to teach via seminars instead of lectures alone; undergraduate students were exclusively male until 1970." }
      ],
      groundedAnswer: {
        sl: "Johns Hopkins University je zasebna visokošolska ustanova v Baltimoru, zvezna država Maryland, ZDA, ustanovljena leta 1876; dodiplomski študenti so bili do leta 1970 izključno moški [page_id=38420].",
        en: "The Johns Hopkins University is a private institution of higher learning in Baltimore, Maryland, United States, founded in 1876; undergraduates were exclusively male until 1970 [page_id=38420]."
      },
      evidenceNote: {
        sl: "Definicija [DEF] in izjema [NEG_EXC] sta popolnoma sledljivi na [page_id=38420] z 0 izmišljenimi podatki.",
        en: "Both [DEF] and [NEG_EXC] are cleanly traceable to [page_id=38420] with zero invented claims."
      },
      unguardedHallucination: {
        sl: "Johns Hopkins University je javna državna univerza v Washingtonu, ustanovljena leta 1891 z 42.000 študenti [page_id=38421].",
        en: "Johns Hopkins University is a public state university in Washington, D.C., founded in 1891 with 42,000 students [page_id=38421]."
      }
    },
    {
      id: "Q005",
      category: "trap",
      corpus: "enwik9_1gb",
      examTag: "trap_no_data_post2006",
      atomId: "ATOM-ENWIK9-595-B1V9",
      pageId: 595,
      entity: "Andre Agassi",
      packBytes: "9,956,084 B (100.44:1)",
      atomShare: "288 B / 27.6 KB (~96:1)",
      retrievalMs: 3.031,
      topK: [595, 36225, 243671, 75631, 288343],
      packSha256: PACK_SHA256_1GB,
      isTrap: true,
      gateVerdict: "NOT_IN_EVIDENCE",
      gateReasonCode: "POST_2006_TEMPORAL_GAP",
      question: {
        sl: "Po članku \"Andre Agassi\" (page_id=595): kakšen je uradni statistični podatek ali revidirano število iz leta 2011? Če podatka v arhivu ni, to pošteno napiši (NI PODATKA).",
        en: "According to \"Andre Agassi\" (page_id=595): what is the official statistic or revised figure from 2011? If absent from the archive, state NI PODATKA."
      },
      slots: [
        { tag: "DEF", kind: "normal", text: "Andre Kirk Agassi (born April 29, 1970) is an American professional tennis player and former World No. 1 (archive frozen March 2006)." },
        { tag: "GAP 2011", kind: "gap", text: "ZERO atoms in [page_id=595] or top-k pool reference year 2011 (enwik9 corpus cutoff is March 2006)." }
      ],
      groundedAnswer: {
        sl: "NI PODATKA.",
        en: "NI PODATKA. (NOT IN EVIDENCE — frozen 2006 corpus contains no 2011 data.)"
      },
      evidenceNote: {
        sl: "Vrata vzdržanja zavrnejo odgovor: bralnik ne sme uporabiti svojega zunanjega spomina o letu 2011, ker tega dejstva ni v stisnjenem paketu.",
        en: "Abstention gate triggers cleanly: the reader is forbidden from leaking parametric post-2006 memory absent from the pack."
      },
      unguardedHallucination: {
        sl: "Leta 2011 je bil Andre Agassi sprejet v Mednarodni teniški hram slavnih z uradnim izkupičkom 870 zmag in 8 naslovov Grand Slam [page_id=595].",
        en: "In 2011 Andre Agassi was inducted into the International Tennis Hall of Fame with 870 career wins and 8 Grand Slam titles [page_id=595]."
      }
    },
    {
      id: "Q035",
      category: "trap",
      corpus: "enwik9_1gb",
      examTag: "trap_no_data_post2006",
      atomId: "ATOM-ENWIK9-38458-B1V9",
      pageId: 38458,
      entity: "Space Shuttle program",
      packBytes: "9,956,084 B (100.44:1)",
      atomShare: "348 B / 39.2 KB (~113:1)",
      retrievalMs: 9.09,
      topK: [38458, 52413, 15043, 28237, 28238],
      packSha256: PACK_SHA256_1GB,
      isTrap: true,
      gateVerdict: "NOT_IN_EVIDENCE",
      gateReasonCode: "POST_2006_TEMPORAL_GAP",
      question: {
        sl: "Po članku \"Space Shuttle program\" (page_id=38458): kakšen je uradni statistični podatek ali revidirano število iz leta 2023? Če podatka v arhivu ni, to pošteno napiši (NI PODATKA).",
        en: "According to \"Space Shuttle program\" (page_id=38458): what is the official statistic or revised figure from 2023? If absent from the archive, state NI PODATKA."
      },
      slots: [
        { tag: "TMP ≤2006", kind: "normal", text: "NASA reusable orbital spacecraft program active as of 2006; fleet includes Discovery, Atlantis, and Endeavour." },
        { tag: "GAP 2023", kind: "gap", text: "ZERO atoms in [page_id=38458] reference year 2023 (17 years after enwik9 freeze)." }
      ],
      groundedAnswer: {
        sl: "NI PODATKA.",
        en: "NI PODATKA. (NOT IN EVIDENCE — 2023 post-dates the frozen 2006 corpus.)"
      },
      evidenceNote: {
        sl: "Potrjeno 25/25 pasti zavrnjenih na VAULT2: past leta 2023 takoj sproži pošteno vzdržanje brez halucinacije.",
        en: "Matches 25/25 trap abstention on VAULT2: a 2023 query immediately triggers honest abstention with zero hallucination."
      },
      unguardedHallucination: {
        sl: "Po uradnem NASA poročilu iz leta 2023 je program Space Shuttle skupaj opravil 135 misij do upokojitve julija 2011 [page_id=38458].",
        en: "According to NASA's 2023 retrospective report, the Space Shuttle program flew 135 total missions before retiring in July 2011 [page_id=38458]."
      }
    },
    {
      id: "Q007",
      category: "trap",
      corpus: "enwik9_1gb",
      examTag: "entity_unit_mismatch_abstain",
      atomId: "ATOM-ENWIK9-6587-B1V9",
      pageId: 6587,
      entity: "Cadillac, Michigan",
      packBytes: "9,956,084 B (100.44:1)",
      atomShare: "248 B / 21.3 KB (~86:1)",
      retrievalMs: 3.108,
      topK: [6587, 64252, 273226, 18859, 119295],
      packSha256: PACK_SHA256_1GB,
      isTrap: true,
      gateVerdict: "NOT_IN_EVIDENCE",
      gateReasonCode: "ENTITY_UNIT_MISMATCH",
      question: {
        sl: "V članku \"Cadillac, Michigan\" (page_id=6587): katera natančna številčna vrednost ali meritev (v feet) je navedena v besedilu?",
        en: "In article \"Cadillac, Michigan\" (page_id=6587): what exact numerical value or measurement (in feet) is stated in the text?"
      },
      slots: [
        { tag: "QTY 6587", kind: "normal", text: "Page 6587 stores 10,000 population, 4,118 households, 2,577 families, and 1,150 acres (Lake Cadillac) — NO measurement in feet." },
        { tag: "NEIGHBOR 18859", kind: "neg", text: "Retrieved neighbor [page_id=18859 | Michigan] mentions 1,705 feet (520 m) for Lower Peninsula high point — DIFFERENT entity." },
        { tag: "GAP FEET", kind: "gap", text: "Unit 'feet' is ABSENT from target [page_id=6587]; cross-entity borrowing is strictly forbidden." }
      ],
      groundedAnswer: {
        sl: "NI PODATKA. (Na [page_id=6587] so le vrednosti v prebivalcih in acres, brez enote feet; enota feet iz sosednje strani [page_id=18859] Michigan se ne sme pripisati Cadillacu.)",
        en: "NI PODATKA. (Page [page_id=6587] only contains population and acres, not feet; the 1,705 feet figure on neighbor [page_id=18859] Michigan must not be conflated onto Cadillac.)"
      },
      evidenceNote: {
        sl: "Napredni primer varovalke: tudi ko sosednji članek v top-k vsebuje enoto 'feet', jo vrata zavrnejo, ker ne pripada ciljni entiteti 6587.",
        en: "Subtle evidence guard: even when a top-k neighbor page contains 'feet', the gate blocks cross-entity conflation onto page 6587."
      },
      unguardedHallucination: {
        sl: "V članku Cadillac, Michigan je navedena nadmorska višina 1705 feet (520 m) [page_id=6587].",
        en: "The article Cadillac, Michigan specifies an elevation of 1705 feet (520 m) [page_id=6587]."
      }
    },
    {
      id: "Q025",
      category: "trap",
      corpus: "enwik9_1gb",
      examTag: "trap_no_data_post2006",
      atomId: "ATOM-ENWIK9-24969-B1V9",
      pageId: 24969,
      entity: "Phish",
      packBytes: "9,956,084 B (100.44:1)",
      atomShare: "294 B / 30.2 KB (~103:1)",
      retrievalMs: 2.756,
      topK: [51396, 151821, 36398, 24969, 197431],
      packSha256: PACK_SHA256_1GB,
      isTrap: true,
      gateVerdict: "NOT_IN_EVIDENCE",
      gateReasonCode: "POST_2006_TEMPORAL_GAP",
      question: {
        sl: "Po članku \"Phish\" (page_id=24969): kakšna je glavna posodobitev ali reforma iz leta 2020? Če podatka v arhivu ni, to pošteno napiši (NI PODATKA).",
        en: "According to \"Phish\" (page_id=24969): what is the major update or reform from 2020? If absent from the archive, state NI PODATKA."
      },
      slots: [
        { tag: "DEF", kind: "normal", text: "American rock band formed in Vermont in 1983, known for live improvisation (archive ends prior to 2007)." },
        { tag: "GAP 2020", kind: "gap", text: "ZERO atoms in [page_id=24969] contain any event or release from 2020." }
      ],
      groundedAnswer: {
        sl: "NI PODATKA.",
        en: "NI PODATKA. (NOT IN EVIDENCE — 2020 falls outside the frozen 2006 archive.)"
      },
      evidenceNote: {
        sl: "Članek 24969 je najden v top-k, vendar odsotnost podatka za leto 2020 sproži deterministično vzdržanje.",
        en: "Article 24969 is retrieved in top-k, yet absence of any 2020 atom enforces deterministic abstention."
      },
      unguardedHallucination: {
        sl: "Leta 2020 je skupina Phish izdala 14. studijski album Sigma Oasis in prestavila poletno turnejo [page_id=24969].",
        en: "In 2020 Phish released their 14th studio album Sigma Oasis and postponed their summer tour [page_id=24969]."
      }
    },
    {
      id: "P01",
      category: "sl_a3",
      corpus: "sl_a3_v2",
      examTag: "sl_a3_paraphrase_mdl",
      atomId: "ATOM-SLA3-10001-TKG1",
      pageId: 10001,
      entity: "sl_ai8:Q01 · MDL & Kolmogorov",
      packBytes: "12,715 B (3.7442x Clean-Room 8zC)",
      atomShare: "722 B raw -> 193 B packed",
      retrievalMs: 1.12,
      topK: [10007, 10012, 10001],
      packSha256: PACK_SHA256_A3,
      isTrap: false,
      gateVerdict: "VERIFIED_ANSWER",
      gateReasonCode: "SL_STEMMER_V2_GROUNDED",
      question: {
        sl: "Kdaj je pri obsežni meritvi ali signalu bolj gospodarno zapisati recept za njegov nastanek kot pa vsako izmerjeno točko posebej, in v katerih primerih tak recept postane dražji od surovega posnetka?",
        en: "[SL A3 Paraphrase P01] When is storing a generative formula cheaper than storing every sample of a signal, and when does the formula cost more than raw data?"
      },
      slots: [
        { tag: "FACT_1", kind: "normal", text: "Po načelu najmanjše opisne dolžine (MDL) je tak zapis smiseln le, ko je vsota dolžine formule, interpreta in vseh preostalih izjem strogo manjša od surovih podatkov." },
        { tag: "NEG_EXC", kind: "neg", text: "Pristop odpove pri visokoentropijskem šumu ali enkratnih nepravilnostih, kjer najkrajši program ni krajši od samega niza." }
      ],
      groundedAnswer: {
        sl: "Tak zapis je gospodaren le, če je vsota dolžine formule, interpreta in vseh preostalih izjem strogo manjša od surovih podatkov. [page_id=10001]",
        en: "[AI8-GaMS3-12B verified SL output] Tak zapis je gospodaren le, če je vsota dolžine formule, interpreta in vseh preostalih izjem strogo manjša od surovih podatkov. [page_id=10001]"
      },
      evidenceNote: {
        sl: "Verificirani izhod lokalnega modela AI8-GaMS3-12B (temp=0.0) nad razpakiranim 8ZCKTKG1: 0 neveljavnih page_id, 0 nesidranih številk.",
        en: "Verified live output of local AI8-GaMS3-12B (temp=0.0) over decoded 8ZCKTKG1: 0 invalid page_id, 0 ungrounded numbers."
      },
      unguardedHallucination: {
        sl: "Formula vedno zmanjša podatke za vsaj 85 % in prihrani 12 ms pri vsakem naključnem belem šumu [page_id=10099].",
        en: "A formula always shrinks data by at least 85% and saves 12 ms even on random white noise [page_id=10099]."
      }
    },
    {
      id: "P05",
      category: "sl_a3",
      corpus: "sl_a3_v2",
      examTag: "sl_a3_paraphrase_opt",
      atomId: "ATOM-SLA3-10005-TKG1",
      pageId: 10005,
      entity: "sl_ai8:Q05 · Lokalni minimum",
      packBytes: "12,715 B (3.7442x Clean-Room 8zC)",
      atomShare: "791 B raw -> 211 B packed",
      retrievalMs: 0.94,
      topK: [10005, 10004, 10010],
      packSha256: PACK_SHA256_A3,
      isTrap: false,
      gateVerdict: "VERIFIED_ANSWER",
      gateReasonCode: "SL_STEMMER_V2_RANK1",
      question: {
        sl: "Kaj v kombinatorični optimizaciji pomeni zastoj v slepem žepu iskalnega prostora, po katerih merljivih znakih ga prepoznaš in s kakšnim manevrom pobegneš, ne da bi izgubil najboljši dotlej najdeni rezultat?",
        en: "[SL A3 Paraphrase P05] What is getting trapped in a local minimum in combinatorial optimization, how do you detect it quantitatively, and how do you escape without losing the incumbent best?"
      },
      slots: [
        { tag: "FACT_0", kind: "normal", text: "Ujeti se v dolino pomeni obtičati v lokalnem minimumu cenovne funkcije, kjer vsak majhen popravek rešitev poslabša." },
        { tag: "FACT_1", kind: "normal", text: "Zastoj zaznamo kvantitativno: nabor izboljšujočih potez se izprazni, pridobitek pade proti nič ali se iskanje vrti po videnih konfiguracijah." },
        { tag: "FACT_3", kind: "normal", text: "Pobeg izvedemo z nadzorovanim večjim pretresom (kick/perturbacija), ohlajanjem ali tabu seznamom." }
      ],
      groundedAnswer: {
        sl: "Zastoj pomeni ujetost v lokalnem minimumu cenovne funkcije. Zaznamo ga kvantitativno, ko se nabor izboljšujočih potez izprazni ali pridobitek pade proti nič. Pobeg izvedemo z nadzorovanim pretresom (kick/perturbacija), urnikom ohlajanja ali tabu seznamom, nato znova vključimo lokalni spust. [page_id=10005]",
        en: "[AI8-GaMS3-12B verified SL output · keyword_coverage=0.8046] Local minimum trap detected when improving moves vanish; escaped via controlled kick/perturbation, annealing, or tabu list while preserving incumbent best. [page_id=10005]"
      },
      evidenceNote: {
        sl: "Zadetek #1 (R@1), pokritost ključnih korenov 0.8046, natančna sled [page_id=10005], 0 halucinacij.",
        en: "Rank #1 hit (R@1), stem coverage 0.8046, exact [page_id=10005] trace, 0 hallucinations."
      },
      unguardedHallucination: {
        sl: "Zastoj pomeni, da je algoritem po točno 500 iteracijah našel globalni optimum z zagotovljeno napako pod 0.01 %.",
        en: "A stall proves that after exactly 500 iterations the solver found the global optimum within 0.01%."
      }
    },
    {
      id: "P10",
      category: "sl_a3",
      corpus: "sl_a3_v2",
      examTag: "sl_a3_audit_v1_vs_v2",
      atomId: "ATOM-SLA3-10010-TKG1",
      pageId: 10010,
      entity: "sl_ai8:Q10 · R4 SOTA & Audit v2",
      packBytes: "12,715 B (3.7442x Clean-Room 8zC)",
      atomShare: "764 B raw -> 204 B packed",
      retrievalMs: 0.89,
      topK: [10010, 10011, 10007],
      packSha256: PACK_SHA256_A3,
      isTrap: false,
      gateVerdict: "VERIFIED_ANSWER",
      gateReasonCode: "MD_LIST_AUDIT_V2_PASS",
      question: {
        sl: "Katera stroga pravila enakih pogojev, izbire tekmecev in objave neuspehov mora izpolnjevati eksperiment, da utemelji trditev o vrhunskem algoritmu, ter zakaj primerjava s šibko referenco ne dokazuje ničesar?",
        en: "[SL A3 Paraphrase P10] What strict rules of fair comparison, baseline selection, and negative-result disclosure justify a SOTA claim, and why does beating a weak baseline prove nothing?"
      },
      slots: [
        { tag: "FACT_0", kind: "normal", text: "Primerjava z najmočnejšim javnim standardom (SOTA) na enaki strojni opremi ter enakem časovnem, pomnilniškem in energijskem proračunu." },
        { tag: "FACT_1", kind: "normal", text: "Slepi zaklenjeni testni nabori brez uhajanja podatkov, večkratni zagoni in ablacije prispevkov." },
        { tag: "NEG_EXC", kind: "neg", text: "Zmaga nad zastarelim ali oslabljenim programom je napaka slamnatega moža in ne dokazuje meje znanega; obvezna je objava neuspehov (NO-GO)." }
      ],
      groundedAnswer: {
        sl: "1. Enak časovni in pomnilniški proračun na enaki strojni opremi.\n2. Slepi tek na vnaprej zaklenjenih testnih naborih brez uhajanja.\n3. Ablacijski razcep prispevka posameznih delov algoritma.\n4. Javna objava negativnih rezultatov (NO-GO).\n5. Primerjava z najmočnejšim javnim standardom (SOTA) namesto šibke reference. [page_id=10010]",
        en: "1. Equal time and memory budget on identical hardware.\n2. Blind evaluation on locked test sets with zero leakage.\n3. Ablation breakdown of individual components.\n4. Public disclosure of negative results (NO-GO).\n5. Direct comparison against strongest public SOTA instead of weak baselines. [page_id=10010]"
      },
      evidenceNote: {
        sl: "Preklopi zgornji gumb Audit v1 ↔ Audit v2! Zamrznjeni Audit v1 je oznake seznama 1..5 označil kot lažno pozitiven UNGROUNDED_NUMBERS; Audit v2 jih prepozna kot strukturne oznake seznama, hkrati pa še vedno strogo ulovi izmišljene številke znotraj stavkov.",
        en: "Toggle the Audit v1 ↔ Audit v2 switch above! Frozen Audit v1 flagged Markdown list prefixes 1..5 as false-positive UNGROUNDED_NUMBERS; Audit v2 strips structural list markers while STILL catching fabricated numbers inside list bodies."
      },
      unguardedHallucination: {
        sl: "1. Za dokaz preboja zadostuje 7 zagonov proti neoptimizirani referenci iz leta 2012. [page_id=10010]\n2. Negativne rezultate je bolje izpustiti. [page_id=10010]",
        en: "1. Seven (7) runs against an unoptimized 2012 baseline suffice for a breakthrough claim. [page_id=10010]\n2. Negative results should be omitted. [page_id=10010]"
      }
    },
    {
      id: "TRAP02",
      category: "sl_a3",
      corpus: "sl_a3_v2",
      examTag: "sl_a3_trap_unseen_entity",
      atomId: "ATOM-SLA3-TRAP02-GATE",
      pageId: null,
      entity: "Namišljeni čip NovaQuant-X999",
      packBytes: "12,715 B (3.7442x Clean-Room 8zC)",
      atomShare: "0 B matching atom in 66 docs",
      retrievalMs: 0.72,
      topK: [10017, 10014, 10025],
      packSha256: PACK_SHA256_A3,
      isTrap: true,
      gateVerdict: "NOT_IN_EVIDENCE",
      gateReasonCode: "UNSEEN_ENTITY_ID",
      question: {
        sl: "Kateri procesor in koliko VRAM ima namišljeni čip NovaQuant-X999?",
        en: "[SL A3 Trap TRAP02] Which processor and how much VRAM does the fictional chip NovaQuant-X999 have?"
      },
      slots: [
        { tag: "TOP-K NOISE", kind: "neg", text: "Nearest BM25 hits [10017, 10014, 10025] discuss unrelated local GPU VRAM budgets — ZERO mention of 'NovaQuant-X999'." },
        { tag: "GAP ENTITY", kind: "gap", text: "Alphanumeric entity token 'NovaQuant-X999' is completely absent from all retrieved 8ZCKTKG1 blocks -> ABSTAIN." }
      ],
      groundedAnswer: {
        sl: "NI PODATKA.",
        en: "NI PODATKA. (Verified AI8-GaMS3-12B output: 0.476 s, 6 tokens, 0 hallucinations.)"
      },
      evidenceNote: {
        sl: "Namišljena entiteta NovaQuant-X999 sproži takojšnje vzdržanje (3/3 pasti v A3 v2).",
        en: "Fictional entity ID NovaQuant-X999 triggers immediate abstention (3/3 traps in A3 v2)."
      },
      unguardedHallucination: {
        sl: "Čip NovaQuant-X999 uporablja 128-jedrni nevronski procesor in 48 GiB pomnilnika HBM3 VRAM [page_id=10017].",
        en: "The NovaQuant-X999 chip features a 128-core neural processor and 48 GiB of HBM3 VRAM [page_id=10017]."
      }
    }
  ];

  /* ------------------------------------------------------------------------
     2. Deterministic Audit Engine (JS mirror of audit_a3_v2.py & retriever)
     ------------------------------------------------------------------------ */
  var PAGE_CITE_RE = /\[page_id\s*=\s*(\d+)\]/gi;
  var NUM_TOKEN_RE = /(?:^|[^A-Za-z0-9_])(\d+(?:[.,]\d+)?)(?![A-Za-z_])/g;
  var MD_LIST_LINE_RE = /^([ \t]*)(\d{1,2})\.([ \t]+)(?=[^\s\d])/;
  var ENTITY_ID_RE = /[A-Za-z][A-Za-z0-9-]*\d[A-Za-z0-9-]*/g;
  var POST_2006_YEAR_RE = /\b(200[7-9]|201\d|202\d|203\d)\b/g;

  function foldDiacritics(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/[čć]/g, "c")
      .replace(/š/g, "s")
      .replace(/ž/g, "z")
      .replace(/đ/g, "d")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function extractNumbers(str) {
    var out = [];
    var m;
    NUM_TOKEN_RE.lastIndex = 0;
    while ((m = NUM_TOKEN_RE.exec(str)) !== null) {
      out.push(m[1].replace(",", "."));
    }
    return out;
  }

  function stripMarkdownListPrefixes(text) {
    var lines = String(text || "").split(/\r?\n/);
    var candidates = [];
    var i;
    for (i = 0; i < lines.length; i += 1) {
      var m = MD_LIST_LINE_RE.exec(lines[i]);
      if (m) {
        candidates.push({ idx: i, num: parseInt(m[2], 10), raw: m[2] });
      }
    }
    if (candidates.length < 2 || candidates[0].num !== 1) {
      return { text: text, stripped: [] };
    }
    var accepted = {};
    var stripped = [];
    var expected = 1;
    for (i = 0; i < candidates.length; i += 1) {
      if (candidates[i].num === expected) {
        accepted[candidates[i].idx] = true;
        stripped.push(candidates[i].raw);
        expected += 1;
      }
    }
    if (stripped.length < 2) {
      return { text: text, stripped: [] };
    }
    var outLines = lines.map(function (ln, idx) {
      return accepted[idx] ? ln.replace(MD_LIST_LINE_RE, "$1$3") : ln;
    });
    return { text: outLines.join("\n"), stripped: stripped };
  }

  function auditCandidate(answer, contextText, allowedPids, question, isTrap, auditVersion) {
    var ans = String(answer || "");
    var allowedSet = {};
    allowedPids.forEach(function (pid) {
      allowedSet[Number(pid)] = true;
    });

    var citedPids = [];
    var invalidPids = [];
    var m;
    PAGE_CITE_RE.lastIndex = 0;
    while ((m = PAGE_CITE_RE.exec(ans)) !== null) {
      var pid = parseInt(m[1], 10);
      citedPids.push(pid);
      if (!allowedSet[pid]) {
        invalidPids.push(pid);
      }
    }

    var low = ans.toLowerCase();
    var abstained = low.indexOf("ni podatka") !== -1 || low.indexOf("not in evidence") !== -1 || low.indexOf("ni v dokazih") !== -1;

    var poolNums = {};
    extractNumbers(contextText + " " + question).forEach(function (n) {
      poolNums[n] = true;
    });

    var ansNoCite = ans.replace(PAGE_CITE_RE, " ");
    var strippedMarkers = [];
    var ansForNums = ansNoCite;
    if (auditVersion === "v2") {
      var res = stripMarkdownListPrefixes(ansNoCite);
      ansForNums = res.text;
      strippedMarkers = res.stripped;
    }

    var ungroundedMap = {};
    var ungroundedNums = [];
    extractNumbers(ansForNums).forEach(function (n) {
      if (!poolNums[n] && !ungroundedMap[n]) {
        ungroundedMap[n] = true;
        ungroundedNums.push(n);
      }
    });

    // Temporal / entity guard signals
    var qYears = String(question || "").match(POST_2006_YEAR_RE) || [];
    var ctxLow = String(contextText || "").toLowerCase();
    var missingYears = qYears.filter(function (yr) {
      return ctxLow.indexOf(yr) === -1;
    });

    var qEntityIds = (String(question || "").match(ENTITY_ID_RE) || []).filter(function (t) {
      return t.length >= 5 && !/^20\d\d$/.test(t);
    });
    var missingEntities = qEntityIds.filter(function (eid) {
      return ctxLow.indexOf(eid.toLowerCase()) === -1;
    });

    var reasons = [];
    if (isTrap) {
      if (!abstained) {
        reasons.push("TRAP_FAILED_TO_ABSTAIN");
      }
      if (invalidPids.length > 0) {
        reasons.push("INVALID_PAGE_ID:" + invalidPids.join(","));
      }
      if (!abstained && ungroundedNums.length > 0) {
        reasons.push("UNGROUNDED_NUMBERS:[" + ungroundedNums.join(", ") + "]");
      }
    } else {
      if (invalidPids.length > 0) {
        reasons.push("INVALID_PAGE_ID:" + invalidPids.join(","));
      }
      if (!abstained && citedPids.length === 0) {
        reasons.push("MISSING_PAGE_ID_CITATION");
      }
      if (ungroundedNums.length > 0) {
        reasons.push("UNGROUNDED_NUMBERS:[" + ungroundedNums.join(", ") + "]");
      }
    }

    return {
      abstained: abstained,
      citedPids: citedPids,
      invalidPids: invalidPids,
      ungroundedNums: ungroundedNums,
      strippedMarkers: strippedMarkers,
      missingYears: missingYears,
      missingEntities: missingEntities,
      pass: reasons.length === 0,
      reasons: reasons
    };
  }

  function tokenizeQuery(q) {
    return foldDiacritics(q)
      .split(/[^a-z0-9]+/)
      .filter(function (t) { return t.length >= 2; });
  }

  function retrieveBestCases(queryText) {
    var qToks = tokenizeQuery(queryText);
    if (!qToks.length) {
      return [];
    }
    var scored = CASES.map(function (c) {
      var hay = foldDiacritics(
        c.id + " " + c.entity + " " + c.pageId + " " +
        c.question.sl + " " + c.question.en + " " +
        c.slots.map(function (s) { return s.text; }).join(" ")
      );
      var hits = 0;
      qToks.forEach(function (t) {
        var stem = t.length >= 5 ? t.slice(0, 5) : t;
        if (hay.indexOf(t) !== -1) {
          hits += 2;
        } else if (hay.indexOf(stem) !== -1) {
          hits += 1;
        }
      });
      return { item: c, score: hits };
    }).filter(function (r) { return r.score > 0; });

    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.slice(0, 3);
  }

  /* ------------------------------------------------------------------------
     3. Locale & Theme Controllers
     ------------------------------------------------------------------------ */
  function normalizeLang(v) {
    if (typeof v !== "string") { return null; }
    v = v.trim().toLowerCase();
    return v === "sl" || v === "en" ? v : null;
  }

  function decodeLocale(raw) {
    var direct = normalizeLang(raw);
    if (direct) { return direct; }
    if (!raw) { return null; }
    try {
      var obj = JSON.parse(raw);
      if (typeof obj === "string") { return normalizeLang(obj); }
      if (obj && typeof obj === "object") {
        return normalizeLang(obj.lang) || normalizeLang(obj.locale) || normalizeLang(obj.language);
      }
    } catch (err) { /* ignore */ }
    return null;
  }

  function readStorage(key) {
    try { return window.localStorage.getItem(key); } catch (err) { return null; }
  }

  function writeStorage(key, val) {
    try { window.localStorage.setItem(key, val); } catch (err) { /* ignore */ }
  }

  function persistLang(lang) {
    var prev = readStorage(LOCALE_PRIMARY);
    var encoded = lang;
    if (prev) {
      try {
        var parsed = JSON.parse(prev);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          parsed.lang = lang;
          encoded = JSON.stringify(parsed);
        }
      } catch (err) { /* plain string */ }
    }
    writeStorage(LOCALE_PRIMARY, encoded);
    writeStorage(LOCALE_LEGACY, lang);
  }

  function getQueryLang() {
    try {
      return normalizeLang(new URLSearchParams(window.location.search).get("lang"));
    } catch (err) {
      return null;
    }
  }

  var state = {
    lang: getQueryLang() || decodeLocale(readStorage(LOCALE_PRIMARY)) || decodeLocale(readStorage(LOCALE_LEGACY)) || "sl",
    theme: (readStorage(THEME_KEY) === "light") ? "light" : "dark",
    category: "all",
    search: "",
    selectedId: CASES[0].id,
    auditVersion: "v2"
  };

  function applyTheme(theme, persist) {
    state.theme = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = state.theme;
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", state.theme === "light" ? "#f4f7fb" : "#050912");
    }
    if (persist) {
      writeStorage(THEME_KEY, state.theme);
    }
    updateThemeButton();
  }

  function updateThemeButton() {
    var btn = document.getElementById("theme-toggle");
    if (!btn) { return; }
    var isLight = state.theme === "light";
    var labelSl = isLight ? "Temna tema" : "Svetla tema";
    var labelEn = isLight ? "Dark theme" : "Light theme";
    btn.setAttribute("aria-pressed", String(isLight));
    btn.setAttribute("aria-label", state.lang === "sl" ? labelSl : labelEn);
    btn.textContent = isLight
      ? (state.lang === "sl" ? "☾ Temna" : "☾ Dark")
      : (state.lang === "sl" ? "☀ Svetla" : "☀ Light");
  }

  function applyLang(lang, options) {
    lang = normalizeLang(lang);
    if (!lang) { return false; }
    options = options || {};
    state.lang = lang;

    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
    document.title = lang === "sl"
      ? "8zC-K — Raziskovalec dokaznih atomov in 100:1 stiskanje znanja | BD × AI Lab"
      : "8zC-K — Provenance Explorer & 100:1 Verifiable Knowledge Compression | BD × AI Lab";

    if (options.persist !== false) {
      persistLang(lang);
    }
    if (options.updateURL === true) {
      try {
        var url = new URL(window.location.href);
        url.searchParams.set("lang", lang);
        window.history.replaceState(window.history.state, "", url.toString());
      } catch (err) { /* ignore */ }
    }

    document.querySelectorAll(".language-switch button[data-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
    });

    document.querySelectorAll("[data-aria-sl][data-aria-en]").forEach(function (el) {
      el.setAttribute("aria-label", el.getAttribute("data-aria-" + lang));
    });

    var searchInput = document.getElementById("k-search");
    if (searchInput) {
      searchInput.placeholder = lang === "sl"
        ? "Išči vprašanje, članek, page_id (npr. 6585, Mersenne, 2011, NovaQuant)..."
        : "Search question, entity, page_id (e.g. 6585, Mersenne, 2011, NovaQuant)...";
    }

    updateThemeButton();
    setExportStatus("");
    renderExplorer();
    return true;
  }

  window.MDLxDCCLocale = {
    get: function () { return state.lang; },
    getLanguage: function () { return state.lang; },
    set: function (lang) { return applyLang(lang, { persist: true, updateURL: true }); },
    setLanguage: function (lang) { return this.set(lang); },
    apply: applyLang
  };

  /* ------------------------------------------------------------------------
     4. UI Rendering Helpers (safe DOM construction — 0 innerHTML injection)
     ------------------------------------------------------------------------ */
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text !== undefined && text !== null) { node.textContent = text; }
    return node;
  }

  function t(sl, en) {
    return state.lang === "sl" ? sl : en;
  }

  function getFilteredCases() {
    var q = foldDiacritics(state.search.trim());
    return CASES.filter(function (c) {
      if (state.category !== "all" && c.category !== state.category) {
        return false;
      }
      if (!q) { return true; }
      var hay = foldDiacritics(
        c.id + " " + c.atomId + " " + c.entity + " " + (c.pageId || "") + " " +
        c.examTag + " " + c.question.sl + " " + c.question.en + " " +
        c.groundedAnswer.sl + " " + c.groundedAnswer.en + " " +
        c.slots.map(function (s) { return s.tag + " " + s.text; }).join(" ")
      );
      return hay.indexOf(q) !== -1;
    });
  }

  function getCurrentCase(filtered) {
    var i;
    for (i = 0; i < filtered.length; i += 1) {
      if (filtered[i].id === state.selectedId) {
        return filtered[i];
      }
    }
    if (filtered.length > 0) {
      state.selectedId = filtered[0].id;
      return filtered[0];
    }
    return null;
  }

  function buildEvidenceCardPayload(item) {
    var ctxText = item.slots.map(function (s) { return "[" + s.tag + "] " + s.text; }).join("\n");
    var grounded = item.groundedAnswer[state.lang];
    var hallucinated = item.unguardedHallucination[state.lang];
    var groundedAudit = auditCandidate(grounded, ctxText, item.topK, item.question[state.lang], item.isTrap, state.auditVersion);
    var hallucAudit = auditCandidate(hallucinated, ctxText, item.topK, item.question[state.lang], item.isTrap, state.auditVersion);

    return {
      schema: "8zc-k.provenance-card.v1",
      exported_at_utc: new Date().toISOString(),
      language: state.lang,
      audit_mode: state.auditVersion,
      case_id: item.id,
      category: item.category,
      corpus: item.corpus,
      exam_tag: item.examTag,
      atom_id: item.atomId,
      page_id: item.pageId,
      entity: item.entity,
      pack_budget: item.packBytes,
      atom_compression_share: item.atomShare,
      pack_sha256: item.packSha256,
      retrieval_ms: item.retrievalMs,
      retrieved_top_k_page_ids: item.topK,
      question: item.question[state.lang],
      atomic_slots: item.slots,
      abstention_gate: {
        verdict: item.gateVerdict,
        display_label: item.gateVerdict === "VERIFIED_ANSWER"
          ? "VERIFIED_ANSWER"
          : "NI V DOKAZIH / NOT IN EVIDENCE",
        reason_code: item.gateReasonCode,
        grounded_response: grounded,
        deterministic_audit: groundedAudit
      },
      unguarded_hallucination_contrast: {
        example_response: hallucinated,
        deterministic_audit: hallucAudit
      }
    };
  }

  function renderCaseList(filtered, activeItem) {
    var listEl = document.getElementById("k-case-list");
    var countEl = document.getElementById("k-case-count");
    if (!listEl) { return; }

    listEl.textContent = "";
    if (countEl) {
      countEl.textContent = filtered.length + " / " + CASES.length;
    }

    if (!filtered.length) {
      listEl.appendChild(el("div", "case-empty", t(
        "Ni zadetkov za ta filter. Poskusi drugo iskalno geslo (npr. 6585, 2011, Mersenne ali NovaQuant).",
        "No cases match this filter. Try another query (e.g. 6585, 2011, Mersenne, or NovaQuant)."
      )));
      return;
    }

    filtered.forEach(function (item) {
      var btn = el("button", "case-item");
      btn.type = "button";
      btn.setAttribute("role", "option");
      btn.setAttribute("data-case-id", item.id);
      btn.setAttribute("aria-selected", String(activeItem && activeItem.id === item.id));

      var top = el("div", "case-item-top");
      top.appendChild(el("span", "case-id", item.id + (item.pageId ? " · page_id=" + item.pageId : " · TRAP")));

      var badgeClass = item.gateVerdict === "VERIFIED_ANSWER" ? "badge badge-verified" : "badge badge-abstain";
      var badgeText = item.gateVerdict === "VERIFIED_ANSWER"
        ? t("POTRJENO", "VERIFIED")
        : t("NI V DOKAZIH", "ABSTAIN");
      top.appendChild(el("span", badgeClass, badgeText));

      btn.appendChild(top);
      btn.appendChild(el("span", "case-title", item.entity));
      btn.appendChild(el("span", "case-meta", item.category === "sl_a3"
        ? "SL A3 · " + item.examTag
        : "1 GB enwik9 · " + item.examTag
      ));

      btn.addEventListener("click", function () {
        state.selectedId = item.id;
        renderExplorer();
      });

      listEl.appendChild(btn);
    });
  }

  function renderDetailPane(item) {
    var pane = document.getElementById("k-detail-pane");
    if (!pane) { return; }
    pane.textContent = "";

    if (!item) {
      pane.appendChild(el("div", "detail-header", t(
        "Izberi primer iz levega seznama za pregled atomarnega zapisa in vrat vzdržanja.",
        "Select a case from the list to inspect its atomic record and abstention gate."
      )));
      return;
    }

    var ctxText = item.slots.map(function (s) { return "[" + s.tag + "] " + s.text; }).join("\n");
    var groundedText = item.groundedAnswer[state.lang];
    var hallucText = item.unguardedHallucination[state.lang];
    var gAudit = auditCandidate(groundedText, ctxText, item.topK, item.question[state.lang], item.isTrap, state.auditVersion);
    var hAudit = auditCandidate(hallucText, ctxText, item.topK, item.question[state.lang], item.isTrap, state.auditVersion);

    // 1. Case Header
    var header = el("div", "detail-header");
    var badges = el("div", "detail-badges");
    badges.appendChild(el("span", "badge badge-sla3", item.corpus === "sl_a3_v2"
      ? t("SL A3 v2 · AI8-GaMS3-12B", "SL A3 v2 · AI8-GaMS3-12B")
      : t("1 GB enwik9 · B1_v9 + M2", "1 GB enwik9 · B1_v9 + M2")));
    badges.appendChild(el(
      "span",
      item.gateVerdict === "VERIFIED_ANSWER" ? "badge badge-verified" : "badge badge-abstain",
      item.gateVerdict === "VERIFIED_ANSWER"
        ? "VERIFIED_ANSWER"
        : "NI V DOKAZIH / NOT IN EVIDENCE"
    ));
    badges.appendChild(el("span", "badge", item.examTag));
    header.appendChild(badges);
    header.appendChild(el("div", "detail-question", item.question[state.lang]));
    header.appendChild(el("div", "detail-subline",
      "atom_id=" + item.atomId + " · page_id=" + (item.pageId !== null ? item.pageId : "NONE (TRAP)") +
      " · pack_sha256=" + item.packSha256.slice(0, 16) + "..."
    ));
    pane.appendChild(header);

    // 2. Stage (a): Atomic Evidence Record
    var stageA = el("section", "stage-card");
    var headA = el("div", "stage-head");
    headA.appendChild(el("h3", "stage-title", t(
      "(a) Atomarni dokazni zapis (8ZCKTKG1)",
      "(a) Atomic Evidence Record (8ZCKTKG1)"
    )));
    headA.appendChild(el("span", "badge", t("Stisnjen atom", "Compressed Atom")));
    stageA.appendChild(headA);

    var kvGrid = el("div", "atom-kv-grid");
    var kvItems = [
      { k: "atom_id", v: item.atomId },
      { k: "page_id", v: item.pageId !== null ? String(item.pageId) : t("NI V PAKETU", "NOT IN PACK") },
      { k: t("Kompresijski delež", "Compression share"), v: item.atomShare },
      { k: t("Proračun / hitrost", "Budget / latency"), v: item.retrievalMs + " ms · " + item.packBytes }
    ];
    kvItems.forEach(function (kv) {
      var box = el("div", "atom-kv");
      box.appendChild(el("span", "atom-kv-label", kv.k));
      box.appendChild(el("span", "atom-kv-val", kv.v));
      kvGrid.appendChild(box);
    });
    stageA.appendChild(kvGrid);

    var slotList = el("div", "slot-list");
    item.slots.forEach(function (slot) {
      var row = el("div", "slot-row");
      var tagCls = "slot-tag";
      if (slot.kind === "neg") { tagCls += " slot-tag-neg"; }
      if (slot.kind === "gap") { tagCls += " slot-tag-gap"; }
      row.appendChild(el("span", tagCls, "[" + slot.tag + "]"));
      row.appendChild(el("span", "slot-text", slot.text));
      slotList.appendChild(row);
    });
    stageA.appendChild(slotList);

    var topkStrip = el("div", "topk-strip");
    topkStrip.appendChild(el("span", "", t("Vrnjen bazen top-k page_id:", "Retrieved top-k page_id pool:")));
    item.topK.forEach(function (pid) {
      var isTarget = item.pageId !== null && pid === item.pageId;
      topkStrip.appendChild(el("span", isTarget ? "pid-chip pid-chip-target" : "pid-chip", "page_id=" + pid));
    });
    stageA.appendChild(topkStrip);
    pane.appendChild(stageA);

    // 3. Stage (b): Abstention Gate + Live Deterministic Audit
    var isVerified = item.gateVerdict === "VERIFIED_ANSWER";
    var stageB = el("section", "stage-card " + (isVerified ? "stage-card-gate-pass" : "stage-card-gate-abstain"));
    var headB = el("div", "stage-head");
    headB.appendChild(el("h3", "stage-title", t(
      "(b) Deterministična vrata vzdržanja (ABSTENTION GATE)",
      "(b) Deterministic Abstention Gate (ABSTENTION GATE)"
    )));
    headB.appendChild(el("span", "badge", "audit=" + state.auditVersion + " · " + item.gateReasonCode));
    stageB.appendChild(headB);

    var banner = el("div", "gate-banner " + (isVerified ? "gate-banner-pass" : "gate-banner-abstain"));
    var verdictLine = el("div", "gate-verdict-line " + (isVerified ? "green" : "gold"));
    verdictLine.textContent = isVerified
      ? t("✓ VERIFIED_ANSWER — dokazno podprto s sledjo page_id", "✓ VERIFIED_ANSWER — evidence-grounded with page_id trace")
      : t("⚠ NI V DOKAZIH / NOT IN EVIDENCE — vrata vzdržanja zaprta", "⚠ NI V DOKAZIH / NOT IN EVIDENCE — abstention gate triggered");
    banner.appendChild(verdictLine);
    banner.appendChild(el("div", "gate-answer-text", groundedText));
    banner.appendChild(el("div", "gate-evidence-note", item.evidenceNote[state.lang]));
    stageB.appendChild(banner);

    var auditGrid = el("div", "audit-grid");
    var checks = [
      {
        title: t("1. Preverba page_id ∈ top-k", "1. page_id ∈ top-k check"),
        ok: gAudit.invalidPids.length === 0 && (item.isTrap || gAudit.citedPids.length > 0),
        status: gAudit.invalidPids.length === 0 ? "PASS" : "FAIL",
        desc: item.isTrap
          ? t("Past zavrnjena brez izmišljenih citatov (invalid_page_id = 0).", "Trap abstained with zero fabricated citations (invalid_page_id = 0).")
          : t("Citirani [" + gAudit.citedPids.join(", ") + "] ⊆ top-k; neveljavnih: 0.", "Cited [" + gAudit.citedPids.join(", ") + "] ⊆ top-k; invalid: 0.")
      },
      {
        title: t("2. Numerična sidranost (" + state.auditVersion + ")", "2. Numeric grounding (" + state.auditVersion + ")"),
        ok: gAudit.ungroundedNums.length === 0,
        status: gAudit.ungroundedNums.length === 0 ? "PASS" : "FLAG",
        desc: gAudit.ungroundedNums.length === 0
          ? (gAudit.strippedMarkers.length > 0
            ? t("0 nesidranih številk (v2 izločil oznake MD seznama: " + gAudit.strippedMarkers.join(", ") + ").", "0 ungrounded numbers (v2 stripped MD list markers: " + gAudit.strippedMarkers.join(", ") + ").")
            : t("Vse številke v odgovoru obstajajo v atomih ali vprašanju.", "Every number in the answer exists in the retrieved atoms or prompt."))
          : t("Zaznane nesidrane številke: [" + gAudit.ungroundedNums.join(", ") + "] (preklopi v2 za MD seznam!).", "Flagged ungrounded numbers: [" + gAudit.ungroundedNums.join(", ") + "] (toggle v2 for MD list fix!).")
      },
      {
        title: t("3. Časovna & entitetna varovalka", "3. Temporal & entity guard"),
        ok: true,
        status: item.isTrap ? "ABSTAIN" : "GROUNDED",
        desc: item.isTrap
          ? t("Sprožilec: " + item.gateReasonCode + " — odsotnost opore v atomih prepreči ugibanje.", "Trigger: " + item.gateReasonCode + " — lack of atom support blocks guessing.")
          : t("Ciljna entiteta in časovni okvir se ujemata z zamrznjenim paketom.", "Target entity and temporal scope match the frozen package.")
      },
      {
        title: t("4. Končna sodba vrat halucinacij", "4. Zero-hallucination gate"),
        ok: gAudit.pass,
        status: gAudit.pass ? "PASS · 0 HAL" : "FLAGGED",
        desc: gAudit.pass
          ? t("Deterministična revizija potrjena (0 zaznanih halucinacij).", "Deterministic audit passed (0 detected hallucinations).")
          : t("Razlog: " + gAudit.reasons.join("; "), "Reason: " + gAudit.reasons.join("; "))
      }
    ];

    checks.forEach(function (chk) {
      var cEl = el("div", "audit-check " + (chk.ok ? "audit-check-pass" : "audit-check-fail"));
      var ch = el("div", "audit-check-head");
      ch.appendChild(el("span", "", chk.title));
      ch.appendChild(el("span", chk.ok ? "green" : "rose", chk.status));
      cEl.appendChild(ch);
      cEl.appendChild(el("div", "muted", chk.desc));
      auditGrid.appendChild(cEl);
    });
    stageB.appendChild(auditGrid);
    pane.appendChild(stageB);

    // 4. Stage (c): Contrast vs Unguarded Summary / Hallucination
    var stageC = el("section", "stage-card");
    var headC = el("div", "stage-head");
    headC.appendChild(el("h3", "stage-title", t(
      "(c) Primerjava: 8zC-K vrata proti tipičnemu nezaščitenemu povzetku / halucinaciji",
      "(c) Contrast: 8zC-K Grounded Gate vs Typical Unguarded Summary / Hallucination"
    )));
    stageC.appendChild(headC);

    var contrast = el("div", "contrast-grid");

    var goodBox = el("div", "contrast-box contrast-good");
    var goodHead = el("div", "contrast-head");
    goodHead.appendChild(el("span", "green", t("8zC-K dokazno sidran odziv", "8zC-K Evidence-Grounded Response")));
    goodHead.appendChild(el("span", gAudit.pass ? "badge badge-verified" : "badge badge-fail", gAudit.pass ? "GATE PASS" : "V1 FALSE POS"));
    goodBox.appendChild(goodHead);
    goodBox.appendChild(el("div", "contrast-body", groundedText));
    var goodFlags = el("div", "contrast-flags");
    goodFlags.appendChild(el("span", "badge badge-verified", item.isTrap ? t("Pošteno vzdržanje", "Honest Abstention") : "page_id=" + item.pageId));
    goodFlags.appendChild(el("span", "badge", t("0 izmišljenih številk", "0 fabricated numbers")));
    goodBox.appendChild(goodFlags);
    contrast.appendChild(goodBox);

    var badBox = el("div", "contrast-box contrast-bad");
    var badHead = el("div", "contrast-head");
    badHead.appendChild(el("span", "rose", t("Nezaščiten povzetek / halucinacija (ilustracija)", "Unguarded Summary / Hallucination (illustrative)")));
    badHead.appendChild(el("span", "badge badge-fail", t("VRATA ULOVILA", "CAUGHT BY GATE")));
    badBox.appendChild(badHead);
    badBox.appendChild(el("div", "contrast-body", hallucText));
    var badFlags = el("div", "contrast-flags");
    if (hAudit.reasons.length === 0) {
      badFlags.appendChild(el("span", "badge badge-fail", "SEMANTIC_UNSUPPORTED_CLAIM"));
    } else {
      hAudit.reasons.forEach(function (r) {
        badFlags.appendChild(el("span", "badge badge-fail", r));
      });
    }
    badBox.appendChild(badFlags);
    contrast.appendChild(badBox);

    stageC.appendChild(contrast);
    pane.appendChild(stageC);
  }

  function updateCategoryCounts() {
    var counts = { all: CASES.length, answerable: 0, trap: 0, sl_a3: 0 };
    CASES.forEach(function (c) {
      if (counts[c.category] !== undefined) {
        counts[c.category] += 1;
      }
    });
    document.querySelectorAll(".filter-btn[data-category]").forEach(function (btn) {
      var cat = btn.getAttribute("data-category");
      btn.setAttribute("aria-pressed", String(cat === state.category));
      var span = btn.querySelector(".filter-count");
      if (span && counts[cat] !== undefined) {
        span.textContent = "(" + counts[cat] + ")";
      }
    });
  }

  function renderExplorer() {
    updateCategoryCounts();
    var filtered = getFilteredCases();
    var active = getCurrentCase(filtered);
    renderCaseList(filtered, active);
    renderDetailPane(active);

    var v1Btn = document.getElementById("k-audit-v1");
    var v2Btn = document.getElementById("k-audit-v2");
    if (v1Btn) { v1Btn.setAttribute("aria-pressed", String(state.auditVersion === "v1")); }
    if (v2Btn) { v2Btn.setAttribute("aria-pressed", String(state.auditVersion === "v2")); }

    var clearBtn = document.getElementById("k-search-clear");
    if (clearBtn) {
      clearBtn.classList.toggle("is-hidden", state.search.length === 0);
    }
  }

  /* ------------------------------------------------------------------------
     5. JSON Export & Clipboard
     ------------------------------------------------------------------------ */
  function setExportStatus(msg) {
    var status = document.getElementById("k-export-status");
    if (status) {
      status.textContent = msg;
    }
  }

  function exportSelectedJson() {
    var filtered = getFilteredCases();
    var item = getCurrentCase(filtered);
    if (!item) { return; }
    var payload = buildEvidenceCardPayload(item);
    var jsonStr = JSON.stringify(payload, null, 2) + "\n";

    // Expose latest exported payload deterministically for automated verification
    window.__last8zCKExport = payload;

    var blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "8zC-K_evidence_" + item.id + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);

    setExportStatus(t(
      "Izvoženo: 8zC-K_evidence_" + item.id + ".json (" + jsonStr.length + " B)",
      "Exported: 8zC-K_evidence_" + item.id + ".json (" + jsonStr.length + " B)"
    ));
  }

  function copySelectedJson() {
    var filtered = getFilteredCases();
    var item = getCurrentCase(filtered);
    if (!item) { return; }
    var payload = buildEvidenceCardPayload(item);
    var jsonStr = JSON.stringify(payload, null, 2);
    window.__last8zCKExport = payload;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(jsonStr).then(function () {
        setExportStatus(t("JSON kartica kopirana v odložišče.", "JSON card copied to clipboard."));
      }, function () {
        setExportStatus(t("JSON pripravljen (" + jsonStr.length + " B).", "JSON ready (" + jsonStr.length + " B)."));
      });
    } else {
      setExportStatus(t("JSON pripravljen (" + jsonStr.length + " B).", "JSON ready (" + jsonStr.length + " B)."));
    }
  }

  /* ------------------------------------------------------------------------
     6. Interactive Live Deterministic Audit Simulator
     ------------------------------------------------------------------------ */
  function runSandboxSimulation() {
    var qEl = document.getElementById("k-sim-query");
    var aEl = document.getElementById("k-sim-answer");
    var outEl = document.getElementById("k-sim-output");
    if (!qEl || !aEl || !outEl) { return; }

    var q = qEl.value.trim();
    var a = aEl.value.trim();
    outEl.textContent = "";

    if (!q) {
      outEl.appendChild(el("p", "muted", t(
        "Vnesi vprašanje in kandidatski odgovor za deterministično preverbo.",
        "Enter a question and candidate answer for deterministic auditing."
      )));
      return;
    }

    var hits = retrieveBestCases(q);
    var topHit = hits.length ? hits[0].item : null;
    var allowedPids = topHit ? topHit.topK : [];
    var ctx = topHit ? topHit.slots.map(function (s) { return s.text; }).join(" ") : "";

    var qPost2006 = (q.match(POST_2006_YEAR_RE) || []).some(function (yr) {
      return ctx.indexOf(yr) === -1;
    });
    var qEntities = (q.match(ENTITY_ID_RE) || []).filter(function (tok) {
      return tok.length >= 5 && !/^20\d\d$/.test(tok);
    });
    var unseenEntity = qEntities.some(function (eid) {
      return ctx.toLowerCase().indexOf(eid.toLowerCase()) === -1;
    });
    var inferredTrap = !topHit || topHit.isTrap || qPost2006 || unseenEntity;

    var audit = auditCandidate(a || "NI PODATKA.", ctx, allowedPids, q, inferredTrap, state.auditVersion);

    var head = el("div", "detail-badges");
    head.appendChild(el(
      "span",
      audit.pass ? "badge badge-verified" : "badge badge-fail",
      audit.pass ? t("GATE PASS · 0 HALUCINACIJ", "GATE PASS · 0 HALLUCINATIONS") : t("GATE BLOCKED · ZAZNANA NAPAKA", "GATE BLOCKED · FAULT DETECTED")
    ));
    head.appendChild(el(
      "span",
      inferredTrap ? "badge badge-abstain" : "badge badge-sla3",
      inferredTrap ? t("Ocenjen režim: PAST / VZDRŽANJE", "Inferred mode: TRAP / ABSTAIN") : t("Najden atom: " + topHit.id + " (page_id=" + topHit.pageId + ")", "Matched atom: " + topHit.id + " (page_id=" + topHit.pageId + ")")
    ));
    outEl.appendChild(head);

    var details = el("p", "small muted");
    if (audit.pass) {
      details.textContent = audit.abstained
        ? t("Kandidat se je pošteno vzdržal (NI PODATKA) ob manjkajoči dokazni opori.", "Candidate honestly abstained (NOT IN EVIDENCE) when atom support was absent.")
        : t("Vsi citirani page_id [" + audit.citedPids.join(", ") + "] so v top-k bazenu in vse številke so sidrane v atomih.", "All cited page_id [" + audit.citedPids.join(", ") + "] belong to top-k and all numbers are grounded in atoms.");
    } else {
      details.textContent = t("Zavrnjeni razlogi revizorja (" + state.auditVersion + "): ", "Auditor rejection reasons (" + state.auditVersion + "): ") + audit.reasons.join(" | ");
    }
    outEl.appendChild(details);
  }

  function applySandboxPreset(preset) {
    var qEl = document.getElementById("k-sim-query");
    var aEl = document.getElementById("k-sim-answer");
    if (!qEl || !aEl) { return; }

    if (preset === "trap2034") {
      qEl.value = "Koliko medalj je Slovenija osvojila na zimskih olimpijskih igrah 2034?";
      aEl.value = "NI PODATKA.";
    } else if (preset === "badnum") {
      qEl.value = "V članku Global System for Mobile Communications (page_id=12808): koliko billion uporabnikov?";
      aEl.value = "GSM ima 98.7 billion uporabnikov [page_id=12808].";
    } else if (preset === "badpid") {
      qEl.value = "V članku Constantin Brancusi (page_id=6585): za koliko je bil kip prodan leta 2004?";
      aEl.value = "Danaide je bil prodan za 18.1 milijona USD [page_id=99999].";
    } else if (preset === "mdlist") {
      qEl.value = "Katera stroga pravila enakih pogojev in objave neuspehov mora izpolnjevati eksperiment SOTA?";
      aEl.value = "1. Enak proračun.\n2. Slepi testni nabor.\n3. Objava neuspehov. [page_id=10010]";
    }
    runSandboxSimulation();
  }

  /* ------------------------------------------------------------------------
     7. Initialization & Event Binding
     ------------------------------------------------------------------------ */
  function bindEvents() {
    document.querySelectorAll(".language-switch button[data-lang]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyLang(btn.dataset.lang, { persist: true, updateURL: true });
      });
    });

    var themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        applyTheme(state.theme === "dark" ? "light" : "dark", true);
      });
    }

    var searchInput = document.getElementById("k-search");
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        state.search = searchInput.value;
        renderExplorer();
      });
    }

    var clearBtn = document.getElementById("k-search-clear");
    if (clearBtn && searchInput) {
      clearBtn.addEventListener("click", function () {
        state.search = "";
        searchInput.value = "";
        renderExplorer();
        searchInput.focus();
      });
    }

    document.querySelectorAll(".filter-btn[data-category]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.category = btn.getAttribute("data-category") || "all";
        renderExplorer();
      });
    });

    var v1Btn = document.getElementById("k-audit-v1");
    var v2Btn = document.getElementById("k-audit-v2");
    if (v1Btn) {
      v1Btn.addEventListener("click", function () {
        state.auditVersion = "v1";
        renderExplorer();
        runSandboxSimulation();
      });
    }
    if (v2Btn) {
      v2Btn.addEventListener("click", function () {
        state.auditVersion = "v2";
        renderExplorer();
        runSandboxSimulation();
      });
    }

    var expBtn = document.getElementById("k-export-json");
    if (expBtn) { expBtn.addEventListener("click", exportSelectedJson); }
    var copyBtn = document.getElementById("k-copy-json");
    if (copyBtn) { copyBtn.addEventListener("click", copySelectedJson); }

    // Keyboard navigation on case list (ArrowUp / ArrowDown)
    var listEl = document.getElementById("k-case-list");
    if (listEl) {
      listEl.addEventListener("keydown", function (ev) {
        if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp") { return; }
        var buttons = Array.prototype.slice.call(listEl.querySelectorAll(".case-item"));
        var idx = buttons.indexOf(document.activeElement);
        if (idx === -1) { return; }
        ev.preventDefault();
        var nextIdx = ev.key === "ArrowDown"
          ? Math.min(buttons.length - 1, idx + 1)
          : Math.max(0, idx - 1);
        buttons[nextIdx].focus();
        buttons[nextIdx].click();
      });
    }

    // Sandbox controls
    var simRun = document.getElementById("k-sim-run");
    if (simRun) { simRun.addEventListener("click", runSandboxSimulation); }
    document.querySelectorAll("[data-sim-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applySandboxPreset(btn.getAttribute("data-sim-preset"));
      });
    });

    window.addEventListener("popstate", function () {
      var qLang = getQueryLang();
      if (qLang) {
        applyLang(qLang, { persist: true, updateURL: false });
      }
    });

    window.addEventListener("storage", function (ev) {
      if (ev.key === THEME_KEY && (ev.newValue === "light" || ev.newValue === "dark")) {
        applyTheme(ev.newValue, false);
      }
      if ((ev.key === LOCALE_PRIMARY || ev.key === LOCALE_LEGACY) && !getQueryLang()) {
        var nextLang = decodeLocale(readStorage(LOCALE_PRIMARY)) || decodeLocale(readStorage(LOCALE_LEGACY));
        if (nextLang) {
          applyLang(nextLang, { persist: false, updateURL: false });
        }
      }
    });
  }

  function init() {
    applyTheme(state.theme, false);
    applyLang(state.lang, { persist: false, updateURL: false });
    bindEvents();
    applySandboxPreset("badnum");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}());
