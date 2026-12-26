/* AI8 Status · Clickable cards & friendly layman explanation modal enhancer.
 * Contains ONLY public plain-language dictionaries mirrored from /status/index.html.
 * For BD/O-only items present solely in decrypted RAM (#status-snapshots-json),
 * renders the 3-section friendly explanation dynamically in RAM with zero private data stored here.
 */
(function () {
  "use strict";

  if (window.__bdoLaymanEnhancerLoaded || document.getElementById("explain-modal") || document.getElementById("layman-modal-backdrop")) {
    return;
  }
  window.__bdoLaymanEnhancerLoaded = true;

  const STYLE_CSS = `
    .layman-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      background: linear-gradient(90deg, rgba(56, 189, 248, 0.11), rgba(167, 139, 250, 0.09));
      border: 1px solid rgba(56, 189, 248, 0.3);
      border-radius: var(--radius-sm, 0.5rem);
      padding: 0.58rem 0.9rem;
      margin-bottom: 1rem;
      font-size: 0.84rem;
      color: var(--text, #eef2ff);
    }
    .layman-banner span { color: var(--text-dim, #9db0cc); }
    .clickable-card {
      cursor: pointer;
      transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.14s ease, background 0.16s ease;
    }
    .clickable-card:hover,
    .clickable-card:focus-visible {
      border-color: rgba(56, 189, 248, 0.72);
      box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.25), 0 8px 24px rgba(2, 8, 23, 0.45);
      transform: translateY(-1px);
      outline: none;
    }
    .clickable-sub {
      cursor: pointer;
      transition: border-color 0.14s ease, background 0.14s ease;
    }
    .clickable-sub:hover,
    .clickable-sub:focus-visible {
      border-color: rgba(56, 189, 248, 0.65);
      background: var(--bg-hover, #172440);
      outline: none;
    }
    .clickable-track {
      cursor: pointer;
      transition: border-color 0.14s ease, background 0.14s ease;
    }
    .clickable-track:hover,
    .clickable-track:focus-visible {
      border-color: rgba(56, 189, 248, 0.65);
      background: var(--bg-hover, #172440);
      outline: none;
    }
    tbody tr.clickable-row {
      cursor: pointer;
    }
    tbody tr.clickable-row:focus-visible {
      background: var(--bg-hover, #172440);
      outline: 2px solid rgba(56, 189, 248, 0.65);
      outline-offset: -2px;
    }
    .explain-hint {
      display: inline-flex;
      align-items: center;
      gap: 0.26rem;
      font-size: 0.72rem;
      font-weight: 600;
      color: #7dd3fc;
      background: rgba(56, 189, 248, 0.1);
      border: 1px solid rgba(56, 189, 248, 0.28);
      border-radius: 999px;
      padding: 0.16rem 0.55rem;
      max-width: 100%;
      line-height: 1.3;
      transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
    }
    .explain-hint-sm {
      font-size: 0.68rem;
      padding: 0.1rem 0.44rem;
      margin-top: 0.28rem;
    }
    .clickable-card:hover .explain-hint,
    .clickable-card:focus-visible .explain-hint,
    .clickable-row:hover .explain-hint,
    .clickable-row:focus-visible .explain-hint,
    .clickable-sub:hover .explain-hint,
    .clickable-sub:focus-visible .explain-hint,
    .clickable-track:hover .explain-hint,
    .clickable-track:focus-visible .explain-hint {
      background: rgba(56, 189, 248, 0.22);
      border-color: rgba(56, 189, 248, 0.65);
      color: #e0f2fe;
    }
    .row-expand-btn {
      background: rgba(15, 23, 42, 0.75);
      color: var(--text-dim, #9db0cc);
      border: 1px solid var(--border, #1e2e4d);
      border-radius: 0.45rem;
      min-width: max(2.25rem, 44px);
      min-height: max(2.25rem, 44px);
      padding: 0.15rem 0.35rem;
      font-family: var(--mono, ui-monospace, monospace);
      font-size: 0.9rem;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .row-expand-btn:hover,
    .row-expand-btn:focus-visible {
      border-color: var(--accent, #38bdf8);
      color: var(--text, #eef2ff);
      background: var(--accent-soft, rgba(56, 189, 248, 0.14));
      outline: none;
    }
    .bdo-inline-meta-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.4rem;
    }
    .bdo-badge-hint-group {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.32rem;
    }

    body.modal-open { overflow: hidden; }
    .explain-backdrop {
      position: fixed;
      inset: 0;
      z-index: 900;
      background: rgba(4, 8, 18, 0.8);
      backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: clamp(0.45rem, 2.4vw, 1.1rem);
    }
    .explain-backdrop.hidden { display: none !important; }
    .explain-dialog {
      width: min(44rem, 100%);
      max-width: 100%;
      max-height: calc(100vh - 1.2rem);
      max-height: calc(100dvh - 1.2rem);
      display: flex;
      flex-direction: column;
      background: linear-gradient(180deg, #121d34 0%, #0b1324 100%);
      border: 1px solid var(--border-strong, #2e4570);
      border-radius: 1rem;
      box-shadow: 0 24px 70px rgba(0, 0, 0, 0.68), 0 0 0 1px rgba(56, 189, 248, 0.18);
      overflow: hidden;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .explain-header {
      flex: 0 0 auto;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 0.65rem;
      padding: clamp(0.65rem, 2.4vw, 1.05rem) clamp(0.75rem, 2.8vw, 1.2rem);
      border-bottom: 1px solid var(--border, #1e2e4d);
      background: rgba(13, 21, 38, 0.92);
      min-width: 0;
    }
    .explain-head-text {
      min-width: 0;
      flex: 1 1 auto;
    }
    .explain-meta-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.4rem;
      margin-bottom: 0.35rem;
      min-width: 0;
    }
    .explain-id-pill {
      font-family: var(--mono, ui-monospace, monospace);
      font-size: 0.72rem;
      font-weight: 700;
      color: var(--accent, #38bdf8);
      background: var(--accent-soft, rgba(56, 189, 248, 0.14));
      border: 1px solid rgba(56, 189, 248, 0.32);
      border-radius: 0.4rem;
      padding: 0.14rem 0.48rem;
      max-width: 100%;
    }
    .explain-status-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.28rem;
      font-size: 0.74rem;
      font-weight: 700;
      border-radius: 999px;
      padding: 0.18rem 0.6rem;
      border: 1px solid transparent;
      max-width: 100%;
    }
    .explain-bdo-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      font-family: var(--mono, ui-monospace, monospace);
      font-size: 0.72rem;
      font-weight: 700;
      color: #fde68a;
      background: rgba(251, 191, 36, 0.14);
      border: 1px solid rgba(251, 191, 36, 0.38);
      border-radius: 999px;
      padding: 0.16rem 0.54rem;
      max-width: 100%;
    }
    .explain-title {
      margin: 0;
      font-size: 1.12rem;
      line-height: 1.28;
      color: var(--text, #eef2ff);
      letter-spacing: -0.015em;
    }
    .explain-close-x {
      flex: 0 0 auto;
      min-width: max(2.75rem, 44px);
      min-height: max(2.75rem, 44px);
      border-radius: 0.6rem;
      border: 1px solid var(--border-strong, #2e4570);
      background: var(--bg-card, #111b30);
      color: var(--text, #eef2ff);
      font-size: 1.45rem;
      line-height: 1;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: background 0.14s ease, border-color 0.14s ease;
    }
    .explain-close-x:hover,
    .explain-close-x:focus-visible {
      background: var(--rose-soft, rgba(251, 113, 133, 0.14));
      border-color: rgba(251, 113, 133, 0.6);
      color: #ffe4e6;
      outline: none;
    }
    .explain-body {
      flex: 1 1 auto;
      overflow-y: auto;
      overflow-x: hidden;
      padding: clamp(0.7rem, 2.4vw, 1.1rem) clamp(0.75rem, 2.8vw, 1.2rem);
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      -webkit-overflow-scrolling: touch;
      min-width: 0;
    }
    .explain-sec {
      background: rgba(13, 21, 38, 0.86);
      border: 1px solid var(--border, #1e2e4d);
      border-radius: 0.72rem;
      padding: 0.8rem 0.95rem;
      min-width: 0;
    }
    .explain-sec-what { border-left: 0.24rem solid var(--accent, #38bdf8); }
    .explain-sec-why { border-left: 0.24rem solid var(--emerald, #34d399); }
    .explain-sec-now { border-left: 0.24rem solid var(--violet, #a78bfa); }
    .explain-sec h3 {
      margin: 0 0 0.42rem;
      font-size: 0.88rem;
      color: var(--text, #eef2ff);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.42rem;
    }
    .explain-step {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.35rem;
      height: 1.35rem;
      border-radius: 999px;
      background: var(--accent-soft, rgba(56, 189, 248, 0.14));
      color: #e0f2fe;
      font-family: var(--mono, ui-monospace, monospace);
      font-size: 0.74rem;
      font-weight: 800;
      flex: 0 0 auto;
    }
    .explain-sec-why .explain-step { background: var(--emerald-soft, rgba(52, 211, 153, 0.14)); color: #a7f3d0; }
    .explain-sec-now .explain-step { background: var(--violet-soft, rgba(167, 139, 250, 0.15)); color: #ddd6fe; }
    .explain-sub {
      font-size: 0.74rem;
      font-weight: 600;
      color: var(--text-dim, #9db0cc);
    }
    .explain-sec p {
      margin: 0;
      font-size: 0.94rem;
      line-height: 1.6;
      color: #dbe6fb;
    }
    .explain-honest-note {
      margin-top: 0.6rem;
      padding: 0.55rem 0.72rem;
      border-radius: 0.5rem;
      background: rgba(251, 191, 36, 0.1);
      border: 1px solid rgba(251, 191, 36, 0.32);
      color: #fde68a;
      font-size: 0.82rem;
      line-height: 1.48;
    }
    .explain-honest-note.is-danger {
      background: rgba(251, 113, 133, 0.11);
      border-color: rgba(251, 113, 133, 0.36);
      color: #fecdd3;
    }
    .explain-footer {
      flex: 0 0 auto;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: 0.5rem;
      padding: clamp(0.6rem, 2.2vw, 0.9rem) clamp(0.75rem, 2.8vw, 1.2rem);
      border-top: 1px solid var(--border, #1e2e4d);
      background: rgba(10, 17, 32, 0.94);
      min-width: 0;
    }
    .explain-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.35rem;
      min-height: max(2.75rem, 44px);
      min-width: max(4.5rem, 44px);
      max-width: 100%;
      padding: 0.45rem 0.95rem;
      border-radius: 0.6rem;
      font-size: 0.86rem;
      font-weight: 700;
      line-height: 1.25;
      text-align: center;
      cursor: pointer;
      border: 1px solid var(--border-strong, #2e4570);
      background: var(--bg-card, #111b30);
      color: var(--text, #eef2ff);
      text-decoration: none;
      transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
    }
    .explain-btn:hover,
    .explain-btn:focus-visible {
      background: var(--bg-hover, #172440);
      border-color: var(--accent, #38bdf8);
      color: #fff;
      text-decoration: none;
      outline: none;
    }
    .explain-btn-primary {
      background: linear-gradient(135deg, rgba(14, 165, 233, 0.28), rgba(56, 189, 248, 0.22));
      border-color: rgba(56, 189, 248, 0.72);
      color: #e0f2fe;
    }
    .explain-btn-primary:hover,
    .explain-btn-primary:focus-visible {
      background: rgba(56, 189, 248, 0.36);
      border-color: #7dd3fc;
      color: #fff;
    }
    .explain-btn-secondary {
      background: rgba(52, 211, 153, 0.12);
      border-color: rgba(52, 211, 153, 0.42);
      color: #a7f3d0;
    }
    .explain-btn-secondary:hover,
    .explain-btn-secondary:focus-visible {
      background: rgba(52, 211, 153, 0.24);
      border-color: rgba(52, 211, 153, 0.75);
      color: #ecfdf5;
    }
    @media (max-width: 48rem) {
      .explain-dialog {
        max-height: calc(100vh - 0.8rem);
        max-height: calc(100dvh - 0.8rem);
        border-radius: 0.85rem;
      }
      .explain-title { font-size: 1.02rem; }
      .explain-sec { padding: 0.65rem 0.75rem; }
      .explain-sec p { font-size: 0.9rem; line-height: 1.52; }
      .explain-footer { justify-content: stretch; }
      .explain-btn { flex: 1 1 auto; font-size: 0.84rem; padding: 0.42rem 0.7rem; }
      html[data-font-scale='150'] .sticky-bar,
      html[data-font-scale='160'] .sticky-bar,
      html[data-font-scale='170'] .sticky-bar,
      html[data-font-scale='180'] .sticky-bar,
      html[data-font-scale='190'] .sticky-bar,
      html[data-font-scale='200'] .sticky-bar { position: static; }
      html[data-font-scale='150'] .explain-header,
      html[data-font-scale='160'] .explain-header,
      html[data-font-scale='170'] .explain-header,
      html[data-font-scale='180'] .explain-header,
      html[data-font-scale='190'] .explain-header,
      html[data-font-scale='200'] .explain-header { padding: 0.45rem 0.55rem; }
      html[data-font-scale='150'] .explain-body,
      html[data-font-scale='160'] .explain-body,
      html[data-font-scale='170'] .explain-body,
      html[data-font-scale='180'] .explain-body,
      html[data-font-scale='190'] .explain-body,
      html[data-font-scale='200'] .explain-body { padding: 0.45rem 0.55rem; gap: 0.45rem; }
      html[data-font-scale='150'] .explain-footer,
      html[data-font-scale='160'] .explain-footer,
      html[data-font-scale='170'] .explain-footer,
      html[data-font-scale='180'] .explain-footer,
      html[data-font-scale='190'] .explain-footer,
      html[data-font-scale='200'] .explain-footer { padding: 0.42rem 0.55rem; gap: 0.35rem; }
      html[data-font-scale='150'] .explain-title,
      html[data-font-scale='160'] .explain-title,
      html[data-font-scale='170'] .explain-title,
      html[data-font-scale='180'] .explain-title,
      html[data-font-scale='190'] .explain-title,
      html[data-font-scale='200'] .explain-title { font-size: 0.92rem; line-height: 1.22; }
      html[data-font-scale='150'] .explain-sec,
      html[data-font-scale='160'] .explain-sec,
      html[data-font-scale='170'] .explain-sec,
      html[data-font-scale='180'] .explain-sec,
      html[data-font-scale='190'] .explain-sec,
      html[data-font-scale='200'] .explain-sec { padding: 0.45rem 0.55rem; }
      html[data-font-scale='150'] .explain-sec h3,
      html[data-font-scale='160'] .explain-sec h3,
      html[data-font-scale='170'] .explain-sec h3,
      html[data-font-scale='180'] .explain-sec h3,
      html[data-font-scale='190'] .explain-sec h3,
      html[data-font-scale='200'] .explain-sec h3 { font-size: 0.78rem; margin-bottom: 0.25rem; }
      html[data-font-scale='150'] .explain-sec p,
      html[data-font-scale='160'] .explain-sec p,
      html[data-font-scale='170'] .explain-sec p,
      html[data-font-scale='180'] .explain-sec p,
      html[data-font-scale='190'] .explain-sec p,
      html[data-font-scale='200'] .explain-sec p { font-size: 0.82rem; line-height: 1.42; }
      html[data-font-scale='150'] .explain-btn,
      html[data-font-scale='160'] .explain-btn,
      html[data-font-scale='170'] .explain-btn,
      html[data-font-scale='180'] .explain-btn,
      html[data-font-scale='190'] .explain-btn,
      html[data-font-scale='200'] .explain-btn { font-size: 0.75rem; padding: 0.3rem 0.5rem; min-height: 44px; }
      html[data-font-scale='150'] .explain-close-x,
      html[data-font-scale='160'] .explain-close-x,
      html[data-font-scale='170'] .explain-close-x,
      html[data-font-scale='180'] .explain-close-x,
      html[data-font-scale='190'] .explain-close-x,
      html[data-font-scale='200'] .explain-close-x { min-width: 44px; min-height: 44px; font-size: 1.15rem; }
    }
  `;

  const PLAIN_EXPLAIN = {
    "AI8-TSP-01": {
      what: "Predstavljaj si dostavljavca, ki mora obiskati več sto tisoč naslovov in se vrniti na izhodišče po najkrajši možni poti. Ta projekt je naš glavni računalniški načrtovalec poti, ki računa izključno s celimi števili (brez zaokrožitvenih napak) in zmore ogromne zemljevide reševati zelo hitro ter z malo pomnilnika.",
      why: "Krajše poti pomenijo manj prevoženih kilometrov, manj porabljene energije in hitrejše delo — od dostave in tiskanih vezij do pametnega razvrščanja podatkov v računalniku.",
      now: "Deluje v živo na spletu in je neodvisno preverjeno. Na velikih matematičnih in mrežnih zemljevidih naša nova različica v84 prepričljivo premaga vodilno svetovno orodje (LKH-3) ob precej manjši porabi pomnilnika; pošteno pa priznavamo, da je na klasičnih realnih cestnih zemljevidih iz zbirke TSPLIB svetovno orodje pri enakem številu jeder še vedno spredaj."
    },
    "AI8-TSP-02": {
      what: "Tu naš iskalnik najkrajših poti preizkušamo na enem največjih resničnih zemljevidov na svetu — več kot 1,4 milijona krajev na Finskem — in isto pamet prinašamo naravnost v običajen spletni brskalnik na telefonu ali računalniku ter v vsakdanje orodje za načrtovanje izletov TripOpti.",
      why: "Pokaže, da za načrtovanje ogromnih poti ne potrebuješ dragega superračunalnika ali oblaka — svoj izlet po Sloveniji ali Evropi si lahko v nekaj sekundah zložiš kar v brskalniku in ga odpreš v Google Zemljevidih.",
      now: "Orodje TripOpti in spletni reševalnik že delujeta v živo; enourni izračun v brskalniku na telefonu je neodvisno preverjen, na domačem računalniku pa še vedno teče dolgotrajni maraton za še krajšo pot po Finskem (do absolutnega svetovnega rekorda nam manjka še dobrih 0,2 odstotka)."
    },
    "AI8-TSP-03": {
      what: "Namesto po ravnem cestnem zemljevidu tu iščemo najkrajšo pot skozi tridimenzionalno vesolje — skozi več kot dva milijona pravih zvezd iz evropskega kataloga Gaia — ter preverjamo, ali naš pristop brez sesutja pomnilnika preživi celo 100 milijonov ali 10 milijard točk.",
      why: "Načrtovanje poti v 3D-prostoru je uporabno v robotiki, pri dronih in znanstvenih simulacijah, stresni testi pa pokažejo, da pametna organizacija podatkov na navadnem računalniku obvlada količine, ki običajno zablokirajo pomnilnik.",
      now: "3D-prikazovalnik zvezd že deluje v živo, na računalniku pa teče 48-urni maraton (trenutno dobrega pol odstotka za dve leti dolgim rekordom velikih računalniških gruč, a z zelo malo pomnilnika). Testa za 100 milijonov in 10 milijard točk sta pošteno označena le kot preizkusa vzdržljivosti pomnilnika, ne rekorda kakovosti."
    },
    "AI8-CMP-01": {
      what: "Predstavljaj si super-pametni ZIP ali potovalni kovček, ki oblačila zloži tako na tesno, da zavzamejo veliko manj prostora, ko pa jih vzameš ven, ni izgubljena ali spremenjena niti ena sama črka. To je naša glavna družina povsem na novo napisanih programov za stiskanje besedil, PDF-jev, programskih datotek in mešanih map.",
      why: "Manjše datoteke pomenijo hitrejši prenos prek spleta, več prostora na diskih in cenejše arhiviranje — pri čemer je vsa koda naša in brez zaokrožitvenih napak.",
      now: "Univerzalni arhiver V3 in močni stiskalnik O125 R153 sta neodvisno preverjena (O125 na 100 MB Wikipedije premaga znani arhiver zpaq ob zmernem pomnilniku); novejša različica R167 ta trenutek še stiska 100 MB test. Pošteno pa povemo, da naš univerzalni arhiver še ni tako hiter kot najhitrejši industrijski arhiverji (npr. zstd ali Kanzi)."
    },
    "AI8-CMP-02": {
      what: "Namesto da bi si računalnik zapomnil milijon posameznih številk, poskuša uganiti kratko matematično pravilo, ki te številke ustvari — podobno kot bi namesto tisoč sodih števil zapisal preprosto pravilo »štej po dve«.",
      why: "Pri znanstvenih meritvah, senzorjih in tabelah številk lahko odkritje skritega pravila močno zmanjša velikost zapisa brez izgube podatkov.",
      now: "Projekt je trenutno v mirovanju. Prvi poskus na zvezdnih podatkih je deloval brezhibno in brez napak, drugega pa smo pošteno ustavili, ker proti uveljavljenim zunanjim rešitvam še nimamo jasne prednosti."
    },
    "AI8-CMP-03": {
      what: "Navdihnjeno po naravi in semenu: namesto velikanskega vnaprej naučenega programa ima ta stiskalnik »0 bajtov« predznanja — sproti, med branjem datoteke, sam zraste in se prilagodi vzorcem v njej. Sem spadata tudi arhiver za varno dolgoročno shranjevanje (Cold Storage) in analiza bioloških genomov.",
      why: "Pokaže, da lahko zelo majhen, samostojen program z nizko porabo pomnilnika (pod pol gigabajta) izjemno tesno pospravi velike zbirke dokumentov za dolgoročno hrambo.",
      now: "Prejšnja različica (E39) in 3-načinski Cold Storage sta neodvisno preverjena; izboljšani naslednik E40F pravkar zaključuje zadnjo testno datoteko in že prinaša dodatne prihranke. Za popolno sliko nas čaka še neposreden preizkus v omejenem pomnilniku proti nekaj specializiranim svetovnim arhiverjem."
    },
    "AI8-CMP-04": {
      what: "Tu za stiskanje datotek vprežemo moč grafične kartice — bodisi povsem iz nič brez kakršnega koli predznanja (Tir B), bodisi s pomočjo jezikovnih modelov, ki dobro ugibajo naslednjo besedo v stavku (8zC-AI). Bolje ko program ugane naslednjo črko, manj prostora potrebuje za zapis.",
      why: "Grafične kartice zmorejo tisoče izračunov hkrati, zato obetajo stiskanje, ki je hkrati zelo močno in veliko hitrejše od počasnih klasičnih programov.",
      now: "Različica A-12 (brez predznanja) je prvič prebila mejo 2 MB na 10 MB Wikipedije pri visoki hitrosti, naslednik A-13 pa pravkar teče na 24 GB grafični kartici. Hibridni LLM-stiskalnik V5 je že neodvisno preverjen, a je pošteno dobra dva odstotka za vodilnim javnim projektom te vrste."
    },
    "AI8-CMP-05": {
      what: "Hutterjeva nagrada je svetovno tekmovanje v stiskanju ene milijarde znakov (1 GB) angleške Wikipedije pod strogimi pravili časa in pomnilnika, saj velja zamisel, da skrajno dobro stiskanje besedila zahteva globoko razumevanje. Ta del teče v ločeni odprtokodni karanteni, povsem ločeno od naše lastne kode.",
      why: "Služi kot neizprosen poligon za merjenje proti samemu svetovnemu vrhu kompresije pod enakimi, javno preverljivimi pravili.",
      now: "Po odpravi dveh starih napak in uspešnem uvodnem pregledu (9/9 testov) pravkar teče čist 1-gigabajtni poskus, ki traja približno dva dni. Strogo poudarjamo: dokler se stiskanje in popolno razširjanje do zadnjega znaka ne zaključita, to ŠE NI rekord."
    },
    "AI8-CMP-06": {
      what: "Kot bi pred selitvijo vse knjige na polici najprej razvrstil po sorodnih temah, preden jih pospraviš v škatle: naš načrtovalec poti (8zTSP) najde vrstni red člankov, kjer so si sosednji najbolj podobni, šele nato jih stisne stiskalnik (8zC). Ob odpiranju majhno kazalo vse članke vrne na njihovo pravo mesto.",
      why: "Je lep dokaz, kako lahko dva na videz nepovezana problema — iskanje najkrajše poti in stiskanje datotek — sodelujeta in si med seboj pomagata.",
      now: "Neodvisno preverjeno na celotnem 1 GB Wikipedije, kjer je takšno preurejanje tudi po upoštevanju kazala prihranilo več kot 3 MB prostora. Kako dobro ta trik deluje pred najboljšimi zunanjimi arhiverji, pa bomo šele izmerili."
    },
    "AI8-CMP-07": {
      what: "Namesto da bi hranil celo knjižnico v velikosti 1 GB, program zgradi stokrat manjši, 10-megabajtni pametni indeks. Ko mu postaviš vprašanje, sme odgovoriti le, če najde točen vir in stran; če odgovora nima, to pošteno prizna, namesto da bi si ga izmislil.",
      why: "Velika težava sodobne umetne inteligence je samozavestno izmišljanje neresnic. Takšen majhen, preverljiv indeks deluje na navadnem računalniku in zahteva oprijemljiv vir za vsako trditev.",
      now: "Oba paketa (angleški 1 GB → 9,96 MB in slovenski korpus) sta neodvisno preverjena in na naših testih nista izmišljala odgovorov. Pošteno pa dodajamo, da smo nič izmišljotin dosegli tudi z zadržanostjo (v skoraj polovici težjih vprašanj raje reče »ne vem«) in še nimamo zunanjih mednarodnih meritev."
    },
    "AI8-AI-01": {
      what: "Predstavljaj si učenca, ki zna pred oddajo testa za hip zastati, pokukati v lastne misli in začutiti: »Čakaj, pri tej nalogi nisem prepričan — raje jo še enkrat premislim!« Sistem opazuje notranje signale manjšega modela AI, da prepozna negotovost in vklopi dodatno razmišljanje samo tam, kjer je res potrebno.",
      why: "Umetna inteligenca tako dela manj napak, hkrati pa pri preprostih vprašanjih ne zapravlja časa in elektrike za nepotrebno dolga razglabljanja.",
      now: "Na razvojnih testih (360 nalog) se je točnost močno dvignila brez pokvarjenih že pravilnih odgovorov in s približno tretjino manj porabljenega besedila. Zelo pomembno pa je: to so bili šele razvojni testi — zapečateni slepi trezor 1.440 neznanih nalog še ni bil odklenjen."
    },
    "AI8-AI-02": {
      what: "Večina današnjih klepetalnikov vse pozabi takoj, ko zapreš okno. Tu gradimo digitalni um z dolgotrajnim spominom, ki ga lahko varno uspavaš in spet prebudiš brez izgube toka misli (Hibernate), ter raziskujemo način »sanjanja« (Dream Mode), kjer bi sistem ponoči sam pospravil svoje dnevne izkušnje.",
      why: "Takšen pomočnik se lahko uči iz preteklega dela, ne ponavlja istih napak in ostane zanesljiv tudi po izpadu elektrike ali ponovnem zagonu.",
      now: "Osnovno jedro in hitra obnova iz mirovanja sta neodvisno preverjena na procesorju, raziskava »sanjanja« (POZIV 1) pa je pravkar v aktivnem teku. Pošteno pa povemo, da prvega 24-urnega živega teka na grafični kartici še nismo izvedli."
    },
    "AI8-AI-03": {
      what: "Celotna domača »strojnica« lokalnih modelov umetne inteligence, ki tečejo na naših lastnih računalnikih brez dragih tujih oblakov — vključno z javnim spletnim vodnikom, debatnim studiem več modelov in pametnim knjižničarjem RoSE, ki modelu poda le najbolj uporabne odstavke.",
      why: "Lokalno delovanje pomeni popoln nadzor, zasebnost, nič stalnih stroškov na besedo in možnost, da se različni modeli med seboj preverjajo.",
      now: "Javni AI8 Vodnik že zanesljivo deluje v živo na ločeni 8 GB grafični kartici, Debatni Studio je v produkciji, knjižničar RoSE pa je neodvisno preverjen z velikim prihrankom besedila. Naš domači slovenski model GaMS3-MoE v3 je sicer hiter, a smo ga zaradi še ne povsem gladkega sloga pošteno zadržali pred javno objavo do naslednje različice."
    },
    "AI8-AI-04": {
      what: "Kot bi opazil, da trik, s katerim tesno zložiš prtljago, deluje tudi pri načrtovanju bolnišničnih urnikov ali branju možganskih valov. Ta projekt zbira 24 ključnih principov iz naših obstoječih projektov in sistematično išče, na katerih drugih področjih bi lahko rešili čisto nov problem.",
      why: "Največji preboji se pogosto zgodijo na meji med različnimi področji, ko preverjeno idejo preneseš tja, kjer je še nihče ni poskusil.",
      now: "Katalog 24 prenosljivih principov je že izdelan, pravkar pa v polnem teku poteka lov za 20 najboljšimi prenosi in prvimi 5 preizkusnimi piloti (skupaj z odkritim seznamom neuspelih prenosov). Prvi že dokazani plod takšnega prenosa je samostojna knjižnica Bitshift-MSE."
    },
    "AI8-AI-05": {
      what: "To je naš »recept« za sodelovanje človeka in več modelov umetne inteligence: najprej 11 ločenih glasov neodvisno razmisli o problemu (fRHP), nato 6 sodnikov slepo oceni predloge brez pristranskosti (ZBOR), na koncu pa neizprosen avtomatski revizor (8zNAS) do zadnjega bita preveri, ali rešitev res deluje.",
      why: "En sam klepetalnik se zlahka zmoti ali ti zgolj pritrdi; takšen postopek pa izloči slabe zamisli, prihrani ogromno časa in zahteva oprijemljive dokaze namesto praznih obljub.",
      now: "Interaktivna delavnica HAI8 in revizor 8zNAS že delujeta v praksi in sta neodvisno preverjena, celoten protokol pa uporabljamo vsak dan. Pošteno pa priznavamo, da ga za zdaj uporabljamo le sami in še ni bil preizkušen na skupini neodvisnih zunanjih ljudi."
    },
    "AI8-BIO-01": {
      what: "Podobno kot športna ura meri tvoj srčni utrip, tu z lahkim naglavnim trakom Muse merimo drobne električne valove možganov (EEG) ter jih v živo, brez izgubljenih vzorcev, prikazujemo na zaslonu in pripravljamo za celonočno snemanje spanja.",
      why: "Omogoča čisto, zanesljivo snemanje možganskih valov doma za raziskovalno radovednost — brez dragih zaprtih naročnin in brez pošiljanja osebnih podatkov v tuje oblake.",
      now: "Namizna aplikacija za Windows je končana in čaka v predprostoru na končni pregled zasebnosti pred javno objavo, mobilna različica za 6–8-urno nočno snemanje pa je pravkar v izdelavi. Strogo poudarjamo: to je tehnično merilno orodje za raziskave, ne medicinska naprava."
    },
    "AI8-BIO-02": {
      what: "Ko meriš srčni utrip, možganske valove ali tresenje stroja, želiš izmeriti, kako »živahni« ali »ponavljajoči se« so ti signali (temu strokovno rečejo entropija vzorca ali MSE). Iz našega načrtovalnika poti smo prenesli pameten trik hitrega razvrščanja in ustvarili izjemno hitro računsko knjižnico.",
      why: "Analize, ki so prej trajale več sekund ali minut, se zdaj izvedejo v delčku sekunde brez zaokrožitvenih napak — uporabno v znanosti, tehniki in na manjših napravah.",
      now: "Knjižnica je prestala več kot 25 tisoč testov na Windowsih in Linuxu; pri pošteni primerjavi enega procesorskega jedra proti enemu je od 4,8× do več sto krat hitrejša od klasičnih metod (pri 6 jedrih pa še večkrat). Pošteno opozarjamo, da ima še vedno teoretične najtežje primere, da so vse rabe šele raziskovalne, objava kode pa čaka izbiro licence."
    },
    "AI8-SCI-01": {
      what: "Naše najgloblje teoretično raziskovanje: sprašujemo se, ali lahko zakone fizike, naključje in zgradbo kristalov razumemo skozi zamisel stiskanja informacij in preprostih pravil — podobno kot znani fizik Stephen Wolfram s projektom Ruliad.",
      why: "Takšna velika vprašanja nas silijo v neizprosno iskanje lastnih napak in rojevajo nove računalniške metode, ki jih nato uporabimo tudi drugje.",
      now: "Primerjava z Wolframovim pristopom in spletna zbirka esejev sta že objavljeni, kritični pregled R07 pa je potrdil en ozek računski protiprimer in odkrito popisal 9 velikih nerešenih lukenj. To torej NI dokazana nova fizikalna teorija in 8zMaterials še ni odkril novega resničnega materiala."
    },
    "AI8-SCI-02": {
      what: "Izbruh Vezuva je pred skoraj dva tisoč leti zoglenel cele knjižnice papirusnih zvitkov v Herkulaneju, ki jih ni mogoče odviti brez drobljenja. Tu smo preverili, ali lahko z združevanjem rentgenskih (CT) in infrardečih posnetkov zaznamo skrite sledi starodavnega črnila.",
      why: "Če računalniki uspejo prebrati zoglenele zvitke, lahko človeštvo spet bere izgubljena antična besedila, ki jih ni videl nihče že dve tisočletji.",
      now: "Projekt trenutno miruje na čakanju. Na prvem slepem poskusu enega delčka smo zaznali rahel koristen signal, vendar nismo prebrali niti ene same črke in pošteno močno zaostajamo za zmagovalci svetovnega tekmovanja Vesuvius Challenge."
    },
    "AI8-SCI-03": {
      what: "Zbrali smo pregleden seznam 42 velikih odprtih svetovnih nagradnih izzivov, da bi preverili, kje bi naš način sodelovanja človeka in umetne inteligence sploh imel realne možnosti za pravi preboj.",
      why: "Pomaga ločiti izzive, kjer imamo resnično prednost, od prevelikih ali razpršenih front, ki bi nam le jemale čas za glavne projekte.",
      now: "Projekt je namenoma pavziran in za zdaj nismo rešili nobene od 42 svetovnih nagrad (na testni uganki zlaganja kvadratov smo se sicer zelo približali najboljšemu znanemu rezultatu). Do 27. decembra nas čaka hitra odločitev: prijava na en izbrani izziv (FrontierOR 2027) ali zamrznitev."
    },
    "AI8-PHY-01": {
      what: "Predstavljaj si ladijski propeler brez sredinske osi, skrit v zaščitnem obroču, znotraj katerega se dva niza lopatic vrtita v nasprotni smeri, da se vrtinčenje vode izniči ter je potisk mirnejši in varnejši.",
      why: "Za manjša plovila in podvodne robote bi tak pogon prinesel več varnosti (brez odprtega vijaka, ki se zaplete v vrvi ali alge) in boljši izkoristek pri vleki.",
      now: "Na slepem ocenjevanju naših simulacij je ta zamisel zasedla 1. mesto med desetimi izumi, pripravljene pa imamo tudi tehnične risbe. Zelo pomembno: naprava ŠE NI zgrajena niti preizkušena v pravi vodi — naslednji korak je poceni domača preizkusna klop (~345 €)."
    },
    "AI8-PHY-02": {
      what: "Namesto da bi tovorni dron s seboj v zrak nosil težke motorje za navpični vzlet, ga s tal požene kompakten elektromagnetni katapult, spravljen v običajnem ladijskem zabojniku — podobno kot frača na letalonosilki, le tiha in civilna.",
      why: "Ker ostane vsa težka zagonska oprema na tleh, lahko brezpilotno letalo ponese več tovora, leti dlje in porabi manj elektrike na kilometer.",
      now: "Po popolni prenovi zasnove je zamisel na slepem ocenjevanju simulacij skočila z zadnjega na 2. mesto in dobila največ glasov za akademsko predstavitev. Za zdaj pa obstaja izključno kot simulacija in načrt — potrditi jo mora pomanjšana 1:7 fizična klop (~424 €)."
    },
    "AI8-PHY-03": {
      what: "Hidrokrila so podvodna »krila«, ki čoln pri višji hitrosti dvignejo nad gladino, da skoraj leti nad valovi in porabi veliko manj energije. Naša zamisel je hitro zamenljiva kaseta za avtonomni čoln, ki jo vstaviš ali zamenjaš podobno preprosto kot kartušo v tiskalniku.",
      why: "Približno dve tretjini manjši upor vode bi električnim plovilom omogočil manjše, cenejše baterije in precej daljši doseg.",
      now: "Na slepem ocenjevanju simulacij je zasedla 3. mesto in prestala vse računalniške preizkuse, vendar krila še niso bila zgrajena niti potopljena v vodo. Prvi korak je enostavna »suha« mehanska klop (~132 €)."
    },
    "AI8-PHY-04": {
      what: "Stari pozabljeni fizikalni trik v sodobni obliki: padajoča voda v navpični cevi povleče za sabo zrak globoko pod tlak, ga stisne in odlično raztopi kisik v vodi — povsem brez glasnih mehanskih kompresorjev in gibljivih delov.",
      why: "Čistilne naprave za vpihovanje zraka v vodo porabijo ogromno elektrike; tam, kjer je že padec vode, bi tak sistem lahko krepko pocenil prezračevanje.",
      now: "Na slepem ocenjevanju simulacij je bil 4., a prvi izbor ocenjevalcev za sploh prvo resnično preizkusno klop, ker jo lahko za okoli 185 € sestavimo hitro in dobimo prve realne meritve. Za zdaj gre še vedno samo za računalniški model."
    },
    "AI8-PHY-05": {
      what: "Za ravnim zadnjim delom prikolice tovornjaka nastaja zračni vrtinec, ki tovornjak ves čas vleče nazaj in povečuje porabo goriva. Tu smo preučili zložljiv aerodinamični »rep«, ki se ob vožnji samodejno odpre brez voznikovega posega.",
      why: "Že nekaj odstotkov manjši zračni upor pri tovornjakih na dolgih relacijah pomeni velik prihranek goriva in manj izpustov.",
      now: "Simulacija je pošteno pokazala mešan rezultat: preprosta pasivna izvedba je prestala teste, zapletenejša aktivna veja pa je padla na dveh ključnih testih, zato smo jo opustili. Fizičnega prototipa še ni."
    },
    "AI8-PHY-06": {
      what: "Zamisel preprostega toplotnega stroja z minimalnim številom gibljivih delov, pri katerem posebna enosmerna »toplotna dioda« in para ritmično potiskata tekočino ter iz odpadne toplote proizvajata delo oziroma elektriko.",
      why: "V industriji in toplarnah gre ogromno nizkotemperaturne odpadne toplote v prazno; preprost stroj brez drage turbine bi jo morda lahko izkoristil na manjših mestih.",
      now: "Samo računalniški model (6. mesto na slepem ocenjevanju). Polovica primerjalnih točk v simulaciji ni uspela, pri večjih močeh pa obstoječi industrijski sistemi jasno zmagajo; brez fizične meritve toplotnih izgub ostaja v predprostoru."
    },
    "AI8-PHY-07": {
      what: "Namesto da bi pristaniški valobran zgolj razbijal morske valove, v njem voda v komorah niha gor in dol kot velik bat ter potiska zrak skozi turbino na suhem — brez kakršnih koli gibljivih delov pod vodo, kjer bi jih razjedla sol.",
      why: "Pristanišča že tako morajo graditi valobrane; če isti beton hkrati proizvaja elektriko za zasidrane ladje, se strošek gradnje deli na dvoje.",
      now: "Samo simulacija (7. mesto), ki trenutno IMA odprto konstrukcijsko napako: na testu najhujše nevihte je bila višina komore prekratka za 1,24 metra. Pred kakršno koli objavo zahteva nov izračun, pošteno pa je tudi ugotovljeno, da se v mirnem Jadranu (npr. Koper) ne splača."
    },
    "AI8-PHY-08": {
      what: "Podvodno plovilo brez propelerja, ki se premika z valovanjem prožnih plavuti podobno kot manta ali sipa — zraven pa še preprost prisesni mehanizem (SUCTION-LOCK), s katerim se lahko mirno zasidra na trup ladje ali stebre brez trošenja baterije.",
      why: "V ozkih, motnih ali občutljivih vodah okoli pristanišč in podvodnih cevi je tiho, okretno lebdenje brez nevarnega propelerja veliko bolj uporabno od klasičnega podvodnega drona.",
      now: "Prva spletna kronika že živi na spletu, novejši paket V2.1 pa je na ocenjevanju zdrsnil na 8. mesto, ker smo preveč pomešali bližnje zamisli z daljnimi vizijami. Fizičnega prototipa še ni; najbolj realen prvi korak je ločena 115-evrska klop samo za prisesni del."
    },
    "AI8-PHY-09": {
      what: "Poskus združitve dveh naših drugih idej (toplotnega stroja DGTE in vodnega aeratorja HTH) v eno skupno napravo, v upanju, da bosta skupaj dosegli več kot vsaka posebej.",
      why: "V znanosti in inženirstvu je enako dragoceno pravočasno odkriti, da kombinacija NE deluje bolje, kot pa trmasto zapravljati čas in denar.",
      now: "Projekt je na čakanju (HOLD). Naša lastna kritična analiza je pošteno ovrgla glavno različico, ker je slabša od obstoječih ločenih rešitev in se zanaša na dve še nepreizkušeni napravi — zato ga odkrito hranimo kot primer poštene samo-ovržbe."
    },
    "AI8-PHY-10": {
      what: "Daljnosežna, skoraj znanstvenofantastična zamisel o alternativnem izstreljevanju tovorov v vesolje, ki smo jo preverili z zaprtim fizikalno-toplotnim računalniškim modelom.",
      why: "Takšni miselni poskusi pokažejo trde meje fizike in stroškov ter jasno ločijo domače raziskave od večmilijardnih vesoljskih sistemov.",
      now: "Zasedel je zadnje, 10. mesto in je strogo zaklenjen v karanteni daljnega horizonta: med majhno namizno maketo in pravim izstreljevanjem v orbito zeva večmilijardni prepad, zato ostaja izključno teoretični koncept."
    },
    "AI8-PHY-11": {
      what: "Zamisel o zložljivem, tihem pogonskem traku oziroma krilnem dodatku za brezpilotna letala, ki se skrije v tanko režo in bi bil med letom tišji od klasičnih majhnih hitrih ventilatorjev.",
      why: "Tišji droni in zložljivi pogoni so koristni tam, kjer je hrup moteč in kjer je vsak centimeter prostora v trupu dragocen.",
      now: "Simulacija in risbe so že objavljene na spletu z vso poštenostjo: večja različica za letalo Cessna in eden od stožčastih konceptov sta bila ovržena, preživela izvedba pa ima prednost le v ozki niši — vse skupaj pa ima 0 fizičnih meritev do preprostega nočnega testa hrupa (~285–465 €)."
    },
    "AI8-APP-01": {
      what: "Interaktivna spletna igra, ki te postavi v čevlje izumiteljev iz zgodovine — še preden je izum nastal! Namesto da bi ti umetna inteligenca takoj izdala odgovor, te vodi z namigi kot dober mentor, medtem ko zamisli preizkušaš v malih laboratorijih.",
      why: "Uči samostojnega razmišljanja, spraševanja in izumiteljske radovednosti, ne pa pasivnega prepisovanja gotovih odgovorov od klepetalnika.",
      now: "Igra z 9 dvojezičnimi epizodami in 9 mini-laboratoriji že brezplačno deluje v živo (poganja jo naša lokalna Cvetka brez kvarjenja rešitev). Pošteno pa povemo, da smo jo doslej ocenili le z AI-sodniki, pravega šolskega testa z dijaki pa še nismo opravili."
    },
    "AI8-APP-02": {
      what: "Naša javna spletna šahovska stran za pregled in analizo šahovskih partij z zbirko izbranih vrhunskih iger, poleg tega pa še ločen raziskovalni šahovski motorček (ChessDCC), pri katerem smo preizkušali naše metode odločanja.",
      why: "Šahistom ponuja hiter, pregleden in brezplačen vpogled v analize, laboratoriju pa je bil šah eden prvih poligonov za preizkušanje pametnega iskanja.",
      now: "Spletna stran ChessBest.org brezhibno deluje v živo, medtem ko raziskovalni motor ChessDCC miruje brez veljavnega dokaza moči proti najboljšemu motorju Stockfish 19 — čaka na hiter pošten test 1.000 partij ali formalno upokojitev."
    },
    "AI8-APP-03": {
      what: "Ustvarjalni in pripovedni kotiček našega laboratorija: vsakodnevna dvojezična zgodba NARA, poseben strip z dvojnim kadriranjem za telefon in široki zaslon (DualFrame), filmska ekološka trilogija in vizualna galerija.",
      why: "Pokaže, da tehnologija in umetna inteligenca nista samo hladna matematika, ampak lahko služita tudi zgodbam, stripu in samostojnemu založništvu z minimalnimi stroški.",
      now: "Vse javne zgodbe in galerije delujejo v živo, dnevni tok NARA pa neprekinjeno izhaja že 68 dni zapored. V načrtu je še dodajanje digitalnih žigov izvora (C2PA), da bo vsak obiskovalec videl poreklo vsebin."
    },
    "AI8-APP-04": {
      what: "Strog raziskovalni peskovnik za preverjanje matematičnih pravil na večletnih zgodovinskih podatkih kripto trgov — s trdo varovalko, da se na njem NE uporablja niti en evro pravega denarja.",
      why: "Finančni podatki so polni slepilnih vzorcev, ki na preteklosti izgledajo sijajno, v živo pa prinesejo izgubo; ta okvir služi predvsem odkrivanju takšnih pasti.",
      now: "Projekt je iz varnostnih razlogov strogo blokiran za pravi kapital: forenzični pregled je odkril stare napake in lažen uspeh, trenutno pa nobena strategija ne izpolnjuje strogih pogojev, zato beležimo izključno papirne podatke."
    },
    "AI8-APP-05": {
      what: "Škatla zabavnih manjših spletnih iger (Sudoku, strateška igra Flip4M z obračanjem gravitacije in magneti ter križanke) in nekaj starejših programerskih poskusov, na katerih smo preizkušali svoje ideje.",
      why: "Igre so najbolj prijazen način, da obiskovalec sam na lastni koži preizkusi, kako delujejo omejitve, pametna izbira in iskanje rešitev.",
      now: "Vse tri spletne igre (Sudoku, Flip4M, Križanke) lepo delujejo v živo v brskalniku; stranski raziskovalni poskusi (8zS, 8zCoding, HW-OOD) pa mirujejo in čakajo na odločitev o zamrznitvi, da ohranimo fokus na glavnih projektih."
    },
    "AI8-INF-01": {
      what: "Celotna naša javna »spletna hiša« z več kot 830 stranmi — vključno s to statusno ploščo, interaktivnimi zemljevidi laboratorija in brutalno iskreno primerjavo naših dosežkov proti svetovnemu vrhu (Garage vs. World).",
      why: "Vse raziskave, igre, orodja in tudi odkrite zmote so zbrane na enem preglednem mestu, odprtem vsakomur brez prijav in oglasov.",
      now: "Portal in najnovejše objave (vključno z Garage vs. World, kjer pošteno priznamo, da vodimo le v dveh ozkih nišah) že tečejo v živo. Pravkar poteka velika božična prenova celotne hiše za še boljšo preglednost."
    },
    "AI8-INF-02": {
      what: "Celovita brezplačna elektronska knjiga v slovenščini in angleščini (PDF, EPUB in DOCX), ki kot berljiva zgodba poveže vse naše raziskave, zmage, zmote in pot sodelovanja človeka z umetno inteligenco.",
      why: "Namesto brskanja po stotinah ločenih tehničnih zapiskov lahko celotno sliko laboratorija prebereš na enem mestu — na telefonu, bralniku ali računalniku.",
      now: "Najnovejša božična izdaja R8 je pravkar izšla in je brezhibno dostopna v živo (brez kakršnih koli zasebnih podatkov); naslednjo dopolnitev načrtujemo v januarju 2027."
    },
    "AI8-INF-03": {
      what: "Urejen 8-stranski strokovni povzetek naših najboljših preverjenih rezultatov skupaj s tremi »paketki z enim klikom«, ki jih lahko profesor ali recenzent požene na svojem navadnem prenosniku (brez drage grafične kartice) in sam preveri naše številke.",
      why: "V znanosti šteje le tisto, kar lahko neodvisno ponovi nekdo drug na svojem računalniku — ti paketi to omogočijo v nekaj minutah.",
      now: "Pregled in vsi trije ponovitveni paketi so pripravljeni v predprostoru in delujejo na Linuxu ter Windowsih; pred ročno oddajo v začetku januarja 2027 odpravimo še manjšo potno napako v enem paketu in opravimo zadnji klik-test."
    },
    "AI8-INF-04": {
      what: "Digitalni muzej skoraj tridesetih let ustvarjanja na spletu — od prvih pionirskih strani iz let 1997 in 1998 (EMK '97, Atitud, Iskra-AE, Pixxelpoint) do danes, ohranjenih v izvirnem duhu.",
      why: "Stare spletne strani sčasoma izginejo s spleta; ta arhiv ohranja košček zgodnje slovenske spletne zgodovine in pokaže korenine današnjega laboratorija.",
      now: "Javni del arhiva s skoraj 4.900 obnovljenimi datotekami je zaključen in dostopen v živo (vse zasebne in zaščitene vsebine so iz javnega prikaza popolnoma izločene)."
    },
    "AI8-INF-05": {
      what: "Ozadje naše delavnice: štirje povezani domači računalniki, ki si pametno delijo delo (tako da javni spletni vodnik nikoli ne moti težkih raziskovalnih izračunov), naš nadzorni sistem v pripravi (AI8 Live+) ter radovedni poskusi z majhnim operacijskim sistemom (8Z OS).",
      why: "Dobra razporeditev dela omogoča, da raziskave tečejo zanesljivo dan in noč brez pregrevanja ali sesuvanja, z jasno ločitvijo javnih in raziskovalnih virov.",
      now: "Vsi štirje stroji delujejo zdravo pod rednim 30-minutnim nadzorom, zagonski poskusi 8Z OS so v živo na spletu, nova nadzorna plast AI8 Live+ pa čaka na varen samo-bralni popis pred naslednjim korakom."
    },
    "AI8-NEW-01": {
      what: "Povsem nov, čistosoben šahovski raziskovalni projekt (8zVC / 8zChess), zgrajen na odprtem jedru MIT Viridithas v20.0.0 in prosti nevronski mreži CC0, kjer s strogimi dvoboji (fastchess 1.8.3) preverjamo naše izboljšave upravljanja časa.",
      why: "V šahovskih motorjih šteje le neizprosna meritev Elo moči v stotinah partij — takoj pokaže, ali pametnejše razporejanje časa zares prinese zmage brez upočasnitve.",
      now: "Našli smo vrstično vrzel v upravljanju časa (timemgmt.rs), opravili Gate-0.1 z 0 % upočasnitve in v 1-spremenljivčni ablaciji Gate-0.2 dobili +6,08 ± 15,12 Elo za vejo Collapse-only, medtem ko smo slabšo vejo Sustained-only (−6,08 Elo) takoj pošteno ovrgli in shranili v GRAVEYARD_8ZVC."
    }
  };

  const PLAIN_SUB_EXPLAIN = {
    "AI8-TSP-01.1": { what: "Glavni računski motor našega iskalnika najkrajših poti — kot izkušen vodič, ki hkrati preizkuša več pametnih bližnjic in sproti zavrže slepe ulice, vse brez decimalnega zaokroževanja.", why: "Zmore rešiti ogromne zemljevide z veliko manj pomnilnika kot klasična orodja.", now: "Neodvisno preverjeno; močno zmaguje na matematičnih zemljevidih, na klasičnih realnih TSPLIB pa je svetovno orodje LKH pri 8 jedrih še pred nami." },
    "AI8-TSP-01.2": { what: "Spletna galerija 48 matematičnih zemljevidov in 89 preverjenih poti — podobno kot atletska steza s standardnimi ovirami za pošteno primerjavo programov.", why: "Vsakdo lahko vidi in preveri rezultate na enakih, ponovljivih nalogah.", now: "Že deluje v živo na spletu, vseh 137 preizkusov je neodvisno preverjenih." },
    "AI8-TSP-01.3": { what: "Zgodnja raziskovalna različica našega iskalnika poti, ohranjena kot zgodovinski zapis prvih korakov ideje.", why: "Pokaže, kako se je metoda postopno razvila od prve zamisli do današnje moči.", now: "Objavljeno na spletu kot zgodovinska raziskovalna veja." },
    "AI8-TSP-02.1": { what: "Spletna različica načrtovalnika poti, ki teče kar znotraj tvojega spletnega brskalnika (tudi na telefonu ali tablici) brez pošiljanja podatkov v oblak.", why: "Omogoča takojšen preizkus brez nameščanja programov in z zelo malo pomnilnika.", now: "Neodvisno preverjena različica je že v živo na spletu, novejša V83 pa čaka na promocijo." },
    "AI8-TSP-02.2": { what: "Vztrajnostni tek, pri katerem domači računalnik dneve in tedne brusi pot skozi 1,4 milijona finskih krajev in preverja natančen dokaz na manjšem zemljevidu.", why: "Preizkuša skrajne meje vztrajnosti in kakovosti poti pri zelo dolgih tekih.", now: "Pravkar aktivno teče na domačem računalniku; za zdaj je še dobrih 0,2 % za absolutnim svetovnim rekordom." },
    "AI8-TSP-02.3": { what: "Preprosto vsakdanje spletno orodje: vpišeš seznam krajev ali strank, ki jih želiš obiskati, program pa jih zloži v najkrajši vrstni red in pot z enim klikom odpre v Google Zemljevidih.", why: "Takoj uporaben za družinske izlete, terensko delo ali razvoz po Sloveniji in tujini.", now: "Že deluje v živo na spletu in je brezplačno na voljo vsakomur." },
    "AI8-TSP-03.1": { what: "3D-prikazovalnik v brskalniku in vzporedni maratonski izračun najkrajše poti skozi več kot dva milijona pravih zvezd iz satelitskega kataloga Gaia.", why: "Pokaže, da naš iskalnik deluje tudi v pravem 3D-prostoru in ga lahko v živo vrtiš na zaslonu.", now: "Spletni 3D-prikaz deluje v živo, 12-nitni maraton pa še teče (dobrega pol odstotka za rekordom velikih gruč)." },
    "AI8-TSP-03.2": { what: "Laboratorijska poskusa z drugačnimi pametnimi bližnjicami (8zTSP-M) in pohitritvijo povečave na grafični kartici.", why: "Iščemo nove načine, kako še hitreje najti dobre povezave v ogromnih množicah točk.", now: "Oba sta prestala tehnične teste; pri 8zTSP-M rezultat še ni dal jasnega zmagovalca, zato čaka nov slepi test." },
    "AI8-TSP-03.3": { what: "»Dvigovanje uteži« za računalniški pomnilnik: preizkus, ali program sploh zmore brez sesutja razvrstiti 100 milijonov in celo 10 milijard točk.", why: "Pokaže, da pametno ravnanje s podatki prepreči zamašitev pomnilnika pri ogromnih količinah.", now: "Oba testa sta opravljena in pošteno označena zgolj kot preizkusa vzdržljivosti pomnilnika, ne kakovosti poti." },
    "AI8-CMP-01.1": { what: "Naš najmočnejši klasični stiskalnik besedil, zgrajen brez decimalnega zaokroževanja, da na vsakem računalniku vrne do zadnjega znaka enako datoteko.", why: "Dosega izjemno tesno stiskanje besedil z našo povsem lastno kodo.", now: "Različica R153 je neodvisno preverjena (premaga zpaq na 100 MB Wikipedije); novejša R167 pravkar teče na 100 MB testu." },
    "AI8-CMP-01.2": { what: "Vsakdanji univerzalni arhiver (kot pametnejši ZIP ali 7-Zip), ki stiska cele mape različnih vrst datotek in ima celo lahko različico za brskalnik.", why: "Uporaben za stiskanje mešanih dokumentov, slik, kod in tabel v eno urejeno datoteko.", now: "Neodvisno preverjen (306/306 testov) in na voljo z 1-klik ponovitvenim paketom; po hitrosti pa še zaostaja za najhitrejšimi arhiverji." },
    "AI8-CMP-01.3": { what: "Trije specializirani »krojači«: eden skrči programske datoteke (ELF), drugi PDF-je, tretji pa išče skrita pravila za še manjše zapise.", why: "Vsaka vrsta datoteke ima svoje posebnosti — specializiran pristop iztisne več kot splošni ZIP.", now: "Preverjeni na notranjih testih (ELF že premaga znano orodje UPX za 6,6 KB), čakajo naslednji korak razvoja." },
    "AI8-CMP-01.4": { what: "Zgodnje spletno orodje, ki obstoječe datoteke ZIP še dodatno zategne, ne da bi spremenilo en sam bajt njihove vsebine.", why: "Takoj pokaže, koliko nepotrebnega zraka pogosto ostane v običajnih datotekah ZIP.", now: "Že deluje v živo na spletu kot zgodnja veja naše kompresije." },
    "AI8-CMP-02.1": { what: "Raziskovalni poskus, ki v nizih številk sam išče kratke matematične formule namesto shranjevanja vsake posamezne vrednosti.", why: "Ob obetavnih pravilih bi lahko zelo zmanjšal velikost znanstvenih meritev.", now: "Prvi poskus na zvezdnih podatkih je brezhibno prestal teste brez izgube, za zdaj pa miruje." },
    "AI8-CMP-02.2": { what: "Eksperimentalno igrišče za nove trike predobdelave podatkov pred stiskanjem.", why: "Služi hitremu preverjanju idej, preden jih vgradimo v glavne programe.", now: "Na čakanju — zunanjo vejo smo pošteno ustavili, ko se je izkazalo, da ne prinaša dovolj koristi." },
    "AI8-CMP-03.1": { what: "»Semenski« stiskalnik brez vnaprejšnjih podatkov, ki se sproti uči iz datoteke in porabi manj kot pol gigabajta pomnilnika.", why: "Dokazuje, da zelo majhen, samostojen program doseže močno stiskanje brez velikih slovarjev.", now: "Različica E39 je neodvisno preverjena, izboljšani E40F pa pravkar končuje zadnjo testno datoteko in že prihrani dodatne kilobajte." },
    "AI8-CMP-03.2": { what: "Arhiver za dolgoročno »hladno shranjevanje« velikih zbirk podobnih dokumentov s tremi načini — od največjega stiskanja do hitrega branja posameznih delov.", why: "Prihrani veliko prostora pri varnostnih kopijah in arhivih, ki jih shranjujemo za več let.", now: "Neodvisno preverjen, skupaj z 1-klik paketom za samostojno preverbo na navadnem računalniku." },
    "AI8-CMP-03.3": { what: "Poskusni stiskalnik, ki med branjem datoteke sproti zraste majhno nevronsko mrežo — povsem iz nič, brez vnaprej shranjenih uteži.", why: "Raziskuje, ali lahko drobne sprotne nevronske mreže tekmujejo s klasičnimi stiskalniki.", now: "Prejšnja različica v5.1 je prestala vseh 12 testov, novejša v5.5 še čaka dokončanje razširjanja." },
    "AI8-CMP-03.4": { what: "Preizkus naših metod stiskanja na pravih bioloških zapisih DNK in RNK (50 različnih genomov).", why: "Pomaga odkrivati ponavljajoče se vzorce in skrito urejenost v bioloških zapisih življenja.", now: "Objavljeno in dostopno v živo na spletu." },
    "AI8-CMP-04.1": { what: "Hitri stiskalnik na grafični kartici, ki začne s popolnoma praznim spominom (0 bajtov predznanja) in sproti lovi vzorce v besedilu.", why: "Združuje močno stiskanje in visoko hitrost, ki jo omogoča grafična kartica.", now: "A-12 je prvič prebil mejo 2 MB na 10 MB Wikipedije; močnejši A-13 pravkar teče na 24 GB grafični kartici." },
    "AI8-CMP-04.2": { what: "Stiskanje s pomočjo vnaprej naučenih jezikovnih modelov, ki znajo napovedati naslednjo besedo — strogo ločeno od »praznih« stiskalnikov.", why: "Pokaže skrajne meje stiskanja besedil, ko ima program že predznanje jezika.", now: "Hybrid V5 je neodvisno preverjen (za dobra 2 % za vodilnim javnim projektom te vrste)." },
    "AI8-CMP-05.1": { what: "Dvodnevni čisti poskus stiskanja celotne 1 GB angleške Wikipedije pod strogimi pravili Hutterjeve nagrade in pod 10 GB pomnilnika.", why: "Neposredna, poštena meritev na najbolj znanem svetovnem merilu stiskanja besedil.", now: "Pravkar teče (po opravljenih 9/9 uvodnih testih) — dokler ni končan in preverjen brez napak, to ŠE NI rekord." },
    "AI8-CMP-05.2": { what: "Dva starejša poskusa v tej veji: manjši 10 MB test in ideja z jezikovnim »učiteljem«, ki se v praksi ni obnesla.", why: "Ohranja jasen zapis, kaj je delovalo in katere ideje smo pošteno opustili.", now: "Na čakanju oziroma arhivirano v beležki neuspelih poskusov." },
    "AI8-CMP-06.1": { what: "Programski »most«, ki članke v veliki datoteki najprej zloži po sorodnosti (z našim iskalnikom poti) in jih po razširjanju točno vrne v prvotni vrstni red.", why: "Sorodni članki drug ob drugem omogočijo boljše stiskanje brez ene same izgubljene črke.", now: "Neodvisno preverjeno na 1 GB Wikipedije (neto prihranek čez 3 MB); čaka test še pred zunanjimi arhiverji." },
    "AI8-CMP-07.1": { what: "Dokazni indeks, ki 1 GB gradiva skrči na manj kot 10 MB in odgovarja na vprašanja le takrat, ko ima točen vir; na nastavljenih pasteh si ne izmišlja.", why: "Pokaže, kako zgraditi majhno bazo znanja brez izmišljenih odgovorov umetne inteligence.", now: "Neodvisno preverjeno (0/125 izmišljotin in 25/25 prestanih pasti na notranjem testu, ob visoki previdnosti)." },
    "AI8-CMP-07.2": { what: "Slovenska različica preverljivega znanja (66 dokumentov) skupaj s paketom, ki ga lahko vsakdo z enim klikom preveri na navadnem procesorju.", why: "Dokazuje, da pristop deluje tudi v slovenščini in brez drage grafične kartice.", now: "Neodvisno preverjeno; pred začetkom januarja popravimo še drobno preverjanje poti v skripti." },
    "AI8-AI-01.1": { what: "Razvojni preizkus »samopreverjanja« manjšega modela AI na 360 nalogah, kjer model ob notranjem znaku negotovosti še enkrat premisli odgovor.", why: "Prinaša bolj točne odgovore in hkrati za približno tretjino manj nepotrebnega nakladanja.", now: "Preverjeno izključno na razvojnih nalogah (NE na zapečatenem slepem testu)." },
    "AI8-AI-01.2": { what: "Zaklenjena škatla s 1.440 neznanimi nalogami, ki jih sistem še nikoli ni videl — da bo končna ocena povsem poštena brez učenja na pamet.", why: "Edini zares pošten preizkus, ali metoda deluje tudi na povsem novih vprašanjih.", now: "Še popolnoma zaklenjen (0 odklepov); čaka 5-vrstični popravek kode in zeleno luč za odklep." },
    "AI8-AI-02.1": { what: "Stabilno procesorsko jedro in »hibernacija« za AI, ki po prisilni zaustavitvi obnovi spomin v manj kot dvajsetih sekundah do zadnje številke enako.", why: "Preprečuje izgubo dolgotrajnega dela in zmedo ob izpadu elektrike ali ponovnem zagonu.", now: "Neodvisno preverjeno na procesorju; živega celodnevnega teka na grafični kartici pa še ni bilo." },
    "AI8-AI-02.2": { what: "Božična raziskava, kako bi umetna inteligenca v izmeničnih fazah budnosti in »sanjanja« sama počistila šum ter utrdila pomembne izkušnje.", why: "Dolgotrajni spomin se hitro napolni z navlako; urejanje v mirovanju bi ga ohranilo čistega.", now: "Pravkar v aktivnem teku — teoretična revizija je končana, sledi slepi test v predprostoru." },
    "AI8-AI-03.1": { what: "Javni spletni pomočnik, ki obiskovalcem razlaga projekte laboratorija in teče na ločeni 8 GB domači grafični kartici z vgrajenim varnostnim ščitom.", why: "Obiskovalcem nudi hiter, zaseben in brezplačen pogovor brez motenja glavnih raziskav.", now: "Zanesljivo deluje v živo v produkciji (prestalo vseh 36 varnostnih testov brez uhajanja)." },
    "AI8-AI-03.2": { what: "Spletna aplikacija, v kateri za isto mizo posedeš več lokalnih modelov umetne inteligence in spremljaš, kako razpravljajo o tvojem vprašanju.", why: "Namesto enega samega mnenja dobiš več različnih pogledov in hitreje opaziš pomanjkljivosti.", now: "Že deluje v živo na spletu s 15 lokalnimi modeli." },
    "AI8-AI-03.3": { what: "Pametni »knjižničar«, ki iz velike dokumentacije izlušči le najbolj smiselne odstavke in modelu prihrani skoraj 70 % nepotrebnega branja.", why: "Modeli tako delujejo hitreje, ceneje in z manj zmede zaradi predolgega besedila.", now: "Neodvisno preverjeno z odličnimi notranjimi rezultati; čaka še primerjavo z zunanjim orodjem LLMLingua-2." },
    "AI8-AI-03.4": { what: "Družina domačih prilagojenih in stisnjenih jezikovnih modelov (tudi za slovenščino), da jih lahko poganjamo na domačih grafičnih karticah.", why: "Zmanjšuje odvisnost od tujih oblakov in izboljšuje podporo slovenskemu jeziku.", now: "Cvetka je prestala notranje teste, MoE v3 pa smo zaradi sloga pošteno zadržali na čakanju do naslednje različice v4." },
    "AI8-AI-04.1": { what: "Pregledna »kuharska knjiga« 24 preverjenih trikov in principov našega laboratorija z jasno oznako, kateri so že dokazani in kateri šele v zametku.", why: "Omogoča, da preizkušene ideje hitro uporabimo na novih problemih namesto izumljanja tople vode.", now: "Katalog je končan in preverjen v berljivi ter strojno berljivi obliki." },
    "AI8-AI-04.2": { what: "Božični lov 11 ločenih glasov umetne inteligence po več kot dvanajstih panogah, kje bi naši principi rešili nove težave — skupaj s seznamom neuspelih prenosov.", why: "Sistematično išče resnične preboje med področji in hkrati pošteno beleži slepe ulice.", now: "Pravkar aktivno teče v predprostoru." },
    "AI8-AI-05.1": { what: "Javna interaktivna delavnica našega načina sodelovanja človeka in AI ter strogi avtomatski revizor, ki ne spusti naprej nedokazanih trditev.", why: "Vsakdo lahko v živo preizkusi naš postopek, revizor pa skrbi za trdno kakovost kode.", now: "Oboje deluje v živo in je neodvisno preverjeno." },
    "AI8-AI-05.2": { what: "Protokol, kjer najprej 11 izoliranih glasov predlaga rešitve, nato pa jih 6 sodnikov slepo oceni — brez pristranskosti.", why: "Na slepih preizkusih je soglasno dal boljše in bolj premišljene rešitve kot en sam klepet.", now: "Preverjeno in v redni dnevni uporabi po celotnem laboratoriju." },
    "AI8-AI-05.3": { what: "Izvorni javni dokumenti in zgodba, kako sta se človek in umetna inteligenca sploh naučila delati kot uigran par.", why: "Bralcem brez tehničnega predznanja pokaže filozofijo in začetke laboratorija.", now: "V celoti objavljeno in berljivo v živo na spletu." },
    "AI8-BIO-01.1": { what: "Namizni program za Windows, ki prek Bluetootha zajema možganske valove iz naglavnega traku Muse brez izgubljenih vzorcev in jih prikazuje na štirih preglednih zaslonih.", why: "Nudi zanesljivo lokalno snemanje brez tujih oblakov in z jasnimi izvozi za raziskovanje.", now: "Tehnično dokončano (20/20 testov), vendar še v predprostoru, dokler ne pregledamo zasebnostnih mej pred objavo." },
    "AI8-BIO-01.2": { what: "Spletna in mobilna različica v nastajanju, prilagojena za 6–8-urno celonočno snemanje spanja pri ugasnjenem zaslonu telefona.", why: "Omogoča udobno snemanje nočnega spanja brez prižganega računalnika ob postelji.", now: "Pravkar v aktivnem razvoju v predprostoru (čaka nočni test baterije in pregled)." },
    "AI8-BIO-02.1": { what: "Sama hitra programska knjižnica v jeziku Rust (uporabna tudi iz C in Pythona) za računanje urejenosti oziroma zapletenosti signalov brez zaokrožitvenih napak.", why: "Večkratno pohitri analizo dolgih zapisov srčnega utripa, možganskih valov ali tresljajev.", now: "Neodvisno preverjena z več kot 25 tisoč testi; čaka samo še odločitev o odprtokodni ali dvojni licenci." },
    "AI8-BIO-02.2": { what: "Raziskovalni pregled sedmih področij uporabe naše knjižnice (od signalov telesa do industrijskih strojev), ki ga je kritično pregledalo 5 sodnikov.", why: "Jasno loči, kje pristop res sije in kje so njegove teoretične omejitve.", now: "Zaključeno in usklajeno z vsemi pripombami ocenjevalcev; vse rabe so izrecno raziskovalne." },
    "AI8-SCI-01.1": { what: "Glavni teoretični okvir in kritična primerjava naših idej o stiskanju resničnosti z Wolframovim projektom Ruliad.", why: "Preizkuša meje lastnih zamisli z neizprosnimi protiprimeri in jasnim seznamom odprtih vprašanj.", now: "Primerjava je v živo na spletu; pregled je potrdil en ozek računski protiprimer in pustil 9 velikih vprašanj odprtih." },
    "AI8-SCI-01.2": { what: "Računalniški poskus iskanja zanimivih kristalnih struktur s pomočjo naših pravil stiskanja.", why: "Preverja, ali lahko isti principi pomagajo iskati nove materiale hitreje kot slepo ugibanje.", now: "Objavljeno na spletu kot zgodnja modelna raziskava — brez laboratorijsko potrjenega novega materiala." },
    "AI8-SCI-01.3": { what: "Spletni zemljevidi odprtih znanstvenih idej in filozofski esej Bogastvo obstoja.", why: "Ponujajo širši, človeški pogled na vprašanja znanosti, smisla in ustvarjalnosti.", now: "Objavljeno in prosto berljivo v živo na spletu." },
    "AI8-SCI-02.1": { what: "Prvi slepi poskus zaznavanja starodavnega črnila na enem koščku zoglenelega papirusa iz Herkulaneja z združevanjem CT in IR posnetkov.", why: "Preverja, ali bi lahko naš pristop pomagal pri branju 2.000 let starih zvitkov.", now: "Na čakanju — zaznal je rahel koristen signal, vendar še 0 prebranih črk, močno za svetovnim vrhom." },
    "AI8-SCI-03.1": { what: "Geometrijska uganka, kako čim bolj tesno zložiti deset kvadratov v en večji kvadrat, izračunana z zelo visoko natančnostjo.", why: "Dober preizkus, kako natančno znajo naši postopki optimizirati zahtevne geometrijske oblike.", now: "Preverjen test — prišli smo zelo blizu najboljšemu znanemu rezultatu, a ga nismo presegli." },
    "AI8-SCI-03.2": { what: "Edini izbrani svetovni nagradni izziv s seznama 42, ki ima brezplačno prijavo in dovoljuje 100 % lastne pravice na rešitvi.", why: "Ponuja jasno priložnost za zunanjo primerjavo brez oddaje naše kode.", now: "Na čakanju za nujno odločitev pred rokom 27. decembra." },
    "AI8-PHY-01.1": { what: "Računalniški model, tehnične risbe in načrt 345-evrske preizkusne klopi v bazenu za podvodni pogon brez sredinske osi.", why: "Poceni prvi preizkus bo pokazal, ali obetavna simulacija drži tudi v pravi vodi.", now: "Samo računalniški model (#1 na slepem ocenjevanju); fizične naprave in meritev še ni." },
    "AI8-PHY-02.1": { what: "Izračun, risbe in načrt 424-evrske makete v merilu 1:7 za talni elektromagnetni katapult za drone.", why: "Maketa naj bi potrdila varno zaviranje in natančen sprožilni mehanizem, preden razmišljamo o večji napravi.", now: "Samo računalniški model (#2 na ocenjevanju, 5/6 glasov za akademski izbor); 0 fizičnih meritev." },
    "AI8-PHY-03.1": { what: "Simulacija hitro zamenljive hidrokrilne kasete za avtonomni čoln skupaj z načrtoma za poceni suhi (132 €) in mokri (306 €) preizkus.", why: "Suhi preizkus hitro preveri mehansko trdnost in preprosto menjavo brez velikih stroškov.", now: "Samo računalniški model (#3 na ocenjevanju); fizičnih meritev v vodi še ni." },
    "AI8-PHY-04.1": { what: "Simulaciji vodnega prezračevalnika brez gibljivih delov in načrt najcenejše prve fizične klopi (~185 €).", why: "To je najhitrejša in najcenejša pot do prvih resničnih fizičnih meritev našega laboratorija.", now: "Samo računalniški model (#1 izbor za prvo klop); fizične klopi še nismo sestavili." },
    "AI8-PHY-05.1": { what: "Računalniška primerjava preprostega pasivnega zložljivega repa za tovornjak proti zapletenejši aktivni izvedbi.", why: "Jasno loči smiselno, preprosto rešitev od dražje ideje, ki se ni obnesla.", now: "Samo simulacija — pasivna veja je prestala teste, aktivna je padla, fizičnega prototipa še ni." },
    "AI8-PHY-06.1": { what: "Računalniška simulacija toplotnega stroja z razplinjeno vodo pod tlakom in osnutek klopi za merjenje parazitskih toplotnih izgub.", why: "Brez preverbe toplotnih izgub na pravi klopi ni mogoče vedeti, koliko energije ostane uporabne.", now: "Samo simulacija (#6, polovica referenčnih točk ni uspela); 0 fizičnih meritev." },
    "AI8-PHY-07.1": { what: "Simulacijski paket valobrana za proizvodnjo elektrike iz valov, ki potrebuje popravek višine komore za preživetje hudih neviht.", why: "Varnost ob nevihti je osnovni pogoj, preden sploh razmišljamo o objavi zasnove.", now: "Samo simulacija z odprto napako M8 (−1,24 m premalo višine); čaka preračun V2.2." },
    "AI8-PHY-08.1": { what: "Spletna zgodba in računalniška zasnova 59-kilogramskega podvodnega vozila, ki plava z valovanjem plavuti brez propelerja.", why: "Omogoča tiho in okretno gibanje v občutljivih vodah okoli pristanišč.", now: "Prva kronika je v živo na spletu; novejši paket V2.1 je še v predprostoru in brez fizičnega prototipa." },
    "AI8-PHY-08.2": { what: "Načrt povsem ločene, poceni preizkusne klopi (~115 €) samo za podvodni prisesni mehanizem SUCTION-LOCK.", why: "Zelo poceni in hiter način za preverbo enega konkretnega trika brez zapletenih delov.", now: "Samo načrt klopi; še ni izdelana niti izmerjena." },
    "AI8-PHY-09.1": { what: "Dve računalniški različici združenega stroja DGTE × HTH: prva je bila pošteno ovržena, druga bi delovala le na zelo redkih lokacijah.", why: "Shranjuje pošteno lekcijo, kdaj dveh zamisli ne smemo na silo združevati.", now: "Na čakanju (HOLD) brez načrta za gradnjo." },
    "AI8-PHY-10.1": { what: "Zaprti računalniški simulator orbitalnih in toplotnih obremenitev za daljnosežni koncept vesoljskega izstreljevanja.", why: "Pokaže trde fizikalne meje in realni razpon stroškov takšnih vizij.", now: "Strogo v karanteni daljnega horizonta — le teoretični model brez načrta za gradnjo." },
    "AI8-PHY-11.1": { what: "Računalniška zasnova tihega pogona za dron in načrt nočnega testa hrupa (~285–465 €), ki jasno odloči: ali deluje ali gre v arhiv.", why: "Ponuja pošten binarni test resnice brez dolgotrajnega ugibanja.", now: "Objavljeno kot simulacija; večja različica za Cessno je zavrnjena, 0 fizičnih meritev." },
    "AI8-APP-01.1": { what: "Glavna brezplačna spletna igra z devetimi zgodovinskimi izumiteljskimi zgodbami in devetimi mini-laboratoriji, podprta z našo lokalno AI-mentorico.", why: "Na zabaven način spodbuja razmišljanje, spraševanje in samostojno reševanje problemov.", now: "Že deluje v živo v slovenščini in angleščini; čaka še na pravi šolski preizkus z dijaki." },
    "AI8-APP-01.2": { what: "Posebna letalska epizoda igre, v kateri kot brata Wright v majhni delavnici leta 1903 iščeš rešitev za prvi nadzorovan let.", why: "Pokaže, kako sta brata Wright s preprostimi poskusi rešila uganko, ki je bila pred njima pretežka za vse.", now: "Že deluje v živo na spletu in jo lahko takoj preizkusiš v brskalniku." },
    "AI8-APP-02.1": { what: "Javna spletna šahovska aplikacija za analizo partij skupaj z izbranim katalogom desetih vrhunskih šahovskih iger.", why: "Šahistom ponuja čist, hiter in brezplačen pregled brez motečih oglasov.", now: "Že deluje v živo na spletu (popravljena tudi za temne načine brskalnikov)." },
    "AI8-APP-02.2": { what: "Raziskovalni šahovski motorček, na katerem smo preizkušali naše ideje uravnavanja globine iskanja.", why: "Služil je kot zgodnji testni poligon za odločanje v igrah.", now: "Trenutno na čakanju brez veljavnega dokaza moči proti Stockfishu — čaka hiter test 1.000 partij ali arhiv." },
    "AI8-APP-03.1": { what: "Vsakodnevna avtomatsko objavljena dvojezična zgodba s slikami, ki izhaja vsak dan brez prekinitve.", why: "Preizkuša zanesljivo samostojno spletno založništvo z minimalnimi stroški.", now: "Že 68 zaporednih dnevnih izdaj deluje v živo brez napak." },
    "AI8-APP-03.2": { what: "Eksperimentalni 8-stranski strip, pri katerem je vsak prizor izdelan v dveh ločenih kadrih — posebej za pokončni telefon in posebej za širok zaslon.", why: "Strip je tako udobno berljiv na telefonu brez neprijetnega povečevanja drobnega besedila.", now: "Tehnično preverjeno (39 parov oziroma 78 kompozicij); čaka še uskladitev končne objave." },
    "AI8-APP-03.3": { what: "Spletna vizualna zgodbena trilogija z vzdušjem ekološke napetosti.", why: "Raziskuje filmsko pripovedovanje na spletu kot dopolnilo tehničnim projektom.", now: "Objavljeno in dostopno v živo na spletu." },
    "AI8-APP-03.4": { what: "Vizualna spletna galerija, ki skozi štiri poti razmišlja o vlogi človeka sredi sveta prostora, časa, informacij in vprašanj.", why: "Spomni, da je v središču vse te tehnologije še vedno človekova radovednost in presoja.", now: "Objavljeno in dostopno v živo na glavni strani." },
    "AI8-APP-04.1": { what: "Raziskovalni simulator zgodovinskih trgov brez pravega denarja, ki z neizprosnimi testi lovi skrite napake in lažne dobičke.", why: "Ščiti pred iluzijami finančnih modelov, ki dobro delujejo le na papirju.", now: "Strogo blokirano za pravi kapital; beležijo se le papirni podatki, dokler se ne preveri realni tržni zdrs." },
    "AI8-APP-05.1": { what: "Interaktivna spletna igra Sudoku, ki ti pokaže logične korake sklepanja (podprta z več kot 400 testi).", why: "Prijazna miselna igra in hkrati prikaz, kako program omejuje možne izbire.", now: "Že deluje v živo v brskalniku; raziskovalni Python solver pa ne tekmuje po hitrosti s C++ rekorderji." },
    "AI8-APP-05.2": { what: "Zabavna strateška različica igre Štiri v vrsto, pri kateri lahko med partijo obračaš gravitacijo in uporabljaš magnete.", why: "Svež, takoj razumljiv preobrat klasične družabne igre za kratko razgibavanje možganov.", now: "Že deluje v živo v brskalniku." },
    "AI8-APP-05.3": { what: "Spletna igra križank, ki hkrati služi kot nazoren prikaz, kako računalnik izbira besede z najmanj zapleti.", why: "Skozi znano igro približa zamisel pametne izbire brez zapletenih formul.", now: "Že deluje v živo v brskalniku." },
    "AI8-APP-05.4": { what: "Starejši stranski poskus avtomatskega pisanja kode na klasični šahovski uganki N-kraljic.", why: "Dal je začetne izkušnje pri preverjanju generirane kode, preden smo se usmerili v večje projekte.", now: "V mirovanju in kandidat za formalno zamrznitev." },
    "AI8-APP-05.5": { what: "Komplet petih preverjenih testnih paketov brez uhajanja podatkov za ocenjevanje, kako dobro rešitve delujejo na povsem novih primerih.", why: "Zagotavlja pošteno merjenje brez učenja testnih odgovorov na pamet.", now: "Preverjen in shranjen na čakanju, dokler ne izberemo primernega pilota." },
    "AI8-INF-01.1": { what: "Odkrit pregled, ki ga je pregledalo šest sodnikov in ki naš domači laboratorij brez olepševanja primerja s svetovnim vrhom na 24 področjih.", why: "Bralcu takoj pove resnico — kje smo močni, kje smo enakovredni in kje pošteno zaostajamo.", now: "Že objavljeno in dostopno v živo na spletu." },
    "AI8-INF-01.2": { what: "Velika božična inventura in prenova več kot 830 spletnih strani, da bodo enotne, hitre in lepo berljive na telefonu ter računalniku.", why: "Po mesecih hitre rasti pospravi celotno »spletno hišo« in odpravi zastarele povezave.", now: "Pravkar v aktivnem teku (prvi korak popisa in načrta valov prenove)." },
    "AI8-INF-01.3": { what: "Dve vizualni vstopni strani, ki kot interaktivna zemljevida predstavita celotno zgradbo in projekte našega laboratorija.", why: "Novemu obiskovalcu pomagata hitro najti teme, ki ga najbolj zanimajo.", now: "Že delujeta v živo na spletu." },
    "AI8-INF-01.4": { what: "Prav ta javna nadzorna plošča, ki jo gledaš — z 41 stalnimi skupinami, preprostimi razlagami, evidenco popravkov in pogledom PREJ → POTEM.", why: "Omogoča pregleden, pošten vpogled v stanje celotnega laboratorija iz dneva v dan.", now: "Deluje v živo in je pripravljena na jutrišnjo primerjavo božičnega napredka." },
    "AI8-INF-02.1": { what: "Končna božična izdaja elektronske knjige v slovenščini in angleščini, pripravljena v oblikah PDF, EPUB in DOCX.", why: "Vse ključne zgodbe in spoznanja laboratorija zbrana na enem mestu za mirno branje.", now: "Pravkar objavljena v živo in prestala vse samodejne preverbe." },
    "AI8-INF-03.1": { what: "Zgoščen 8-stranski strokovni dokument za akademske sogovornike, ki strogo loči dokazane rezultate od zgodnjih simulacij.", why: "Profesorjem in raziskovalcem prihrani čas ter ponudi kristalno jasne, preverljive številke.", now: "Pripravljeno v predprostoru; zadnja osvežitev bo 6. januarja, ročna oddaja pa 7. januarja 2027." },
    "AI8-INF-03.2": { what: "Trije samostojni paketi (za arhiver V3, Cold Storage in slovensko preverljivo znanje), ki rezultate ponovijo z enim klikom na običajnem procesorju.", why: "Neodvisni ocenjevalec lahko v nekaj minutah na lastnem prenosniku preveri, da rezultati niso izmišljeni.", now: "Vsi trije paketi delujejo na Linuxu in Windowsih; čaka le še droben popravek poti pred oddajo." },
    "AI8-INF-04.1": { what: "Obnovljeni zgodovinski spletni projekti iz obdobja 1997–2014 (EMK '97, Atitud, Iskra-AE), ki spet delujejo v sodobnem brskalniku.", why: "Ohranja skoraj 30 let digitalnega spomina pred izginotjem s spleta.", now: "Zaključeno in v živo na spletu (skoraj 4.900 datotek)." },
    "AI8-INF-05.1": { what: "Usklajeno delovanje štirih povezanih domačih računalnikov, pri čemer javni spletni vodnik teče na ločeni 8 GB grafični kartici, 24 GB kartica pa je prosta za raziskave.", why: "Zagotavlja stabilno delo dan in noč brez medsebojnega motenja storitev.", now: "Vsi štirje stroji delujejo zdravo pod rednim 30-minutnim nadzorom." },
    "AI8-INF-05.2": { what: "Načrtovana samostojna krmilna plast za pregledno vodenje in usklajevanje domačih agentov.", why: "Zmanjšuje ročno skrb za ponavljajoča se opravila in dviguje zanesljivost.", now: "Trenutno na čakanju za varen samo-bralni popis pred nadaljnjim korakom." },
    "AI8-INF-05.3": { what: "Javni tehnični poskusi raziskovanja, kako zelo majhen operacijski sistem lahko sodeluje z lokalno umetno inteligenco.", why: "Raziskuje temeljne meje, kaj sploh potrebuje računalnik za zagon lokalne pameti.", now: "Zagonski poskusi so objavljeni v živo na spletu." },
    "AI8-TSP-03.4": { what: "Svetovni vztrajnostni izziv World TSP (skoraj 2 milijona mest po vsem svetu), ki teče z našim 5,86× pohitrenim 0-Float motorjem engine_v1_3_fast.", why: "Preizkuša naš iskalnik na enem največjih klasičnih svetovnih zemljevidov z minimalno porabo pomnilnika.", now: "Neodvisno preverjen preklop je v dobrih 6 urah zbil dolžino za 95,2 milijona (na +1,8690 % pri 0 KiB swapa); naslednik v1.4b je že pripravljen." },
    "AI8-BIO-01.3": { what: "Minimalistična nočna spletna aplikacija v povsem črni OLED podobi, zasnovana posebej za tiho celonočno snemanje spanja na telefonu brez pošiljanja podatkov v oblak.", why: "Ne sveti v spalnico, varčuje z baterijo in hrani meritve izključno na tvoji napravi.", now: "Že deluje v živo na /cfh-muse/sleep/ (v1.1) in je prestala prvo uspešno celonočno snemanje na iPhonu." },
    "AI8-INF-04.2": { what: "Dvojezična vstopna stran zgodovinskih spletnih projektov iz obdobja 1996–2007 (NCI.org, EMK 1997, Iskra AE, Atitud in Ciciban).", why: "Poveže najzgodnejše spletne pionirske strani v pregleden in prijazen digitalni sprehod za slovenske in tuje bralce.", now: "Objavljeno in dostopno v živo na /Start/." },
    "AI8-NEW-01.1": { what: "Čisti odprtokodni šahovski temelj (MIT Viridithas v20.0.0 + CC0 mreža + fastchess 1.8.3), na katerem brez pravnih ovir preizkušamo lastne ideje.", why: "Zagotavlja ponovljivo, čistosobno merilno stezo z 0 % upočasnitve in brez sesuvanj.", now: "Preverjeno na Gate-0.1 (−0,87 Elo, 0 % NPS davka, 0 crashov in 0 forfeitov)." },
    "AI8-NEW-01.2": { what: "Natančen primerjalni preizkus dveh različnih zamisli upravljanja šahovskega časa: ena ob nenadnem padcu ocene (Collapse-only), druga pri dolgotrajni stabilnosti (Sustained-only).", why: "Ena sama spremenljivka naenkrat takoj loči resnično izboljšavo od napačne predpostavke.", now: "Collapse-only je povedel za +6,08 ± 15,12 Elo (LOS 78,5 %), Sustained-only (−6,08 Elo) pa smo takoj pošteno ovrgli." }
  };

  const PLAIN_DEC_EXPLAIN = {
    "BD-DEC-01": {
      what: "Odločamo se, ali naj se še pred kratkim rokom (27. december) brezplačno prijavimo na eno veliko svetovno optimizacijsko tekmovanje (FrontierOR 2027), kjer obdržimo vse svoje pravice, ali pa celotno zbirko 42 izzivov raje zamrznemo.",
      why: "Če se prijavimo, imamo jasen zunanji preizkus; če zamrznemo, prihranimo dragocen čas za naše glavne projekte.",
      now: "To je edina časovno nujna odločitev — rok za prijavo poteče 27. decembra ob 23:59 po vzhodnoameriškem času."
    },
    "BD-DEC-02": {
      what: "Vseh deset fizičnih izumov ima končane računalniške modele in tehnične risbe, vendar še nobenega nismo zares zgradili. Zdaj skupaj izbiramo enega ali dva najcenejša (132–424 €), ki ju bomo prvič sestavili in izmerili v resničnem svetu.",
      why: "Brez prve prave preizkusne klopi ostanejo vse te ideje le na zaslonu; prva fizična meritev je ključni preskok od simulacije v resničnost.",
      now: "Vseh 10 paketov je pripravljenih v predprostoru in čaka na skupni pregled ter zeleno luč za prvo klop in akademsko predstavitev."
    },
    "BD-DEC-03": {
      what: "Namizni program za merjenje možganskih valov (CFH-Muse) je tehnično pripravljen, mobilna nočna različica pa v izdelavi — pred javno objavo še enkrat skupaj preverimo vsako besedo in meje zasebnosti.",
      why: "Pri možganskih signalih smo skrajno previdni: nobenih osebnih biometričnih podatkov in nobenih pretiranih medicinskih obljub.",
      now: "Paket je zaklenjen v predprostoru in čaka samo še na končni skupni pregled."
    },
    "BD-DEC-04": {
      what: "Pregled dveh svežih božičnih raziskav — »sanjanja« umetne inteligence (8zMMM) in prenosa idej med področji — ter zelena luč za prvi celodnevni živi test dolgotrajnega spomina na sproščeni grafični kartici.",
      why: "Doslej smo jedro spomina preverili le na procesorju; 24-urni živi tek bo prvič pokazal, kako se obnese v resničnem delu.",
      now: "Obe božični raziskavi sta pravkar v teku; pregled sledi takoj po zaključku paketov v predprostoru."
    },
    "BD-DEC-05": {
      what: "Zadnja preverba strokovnega akademskega pregleda R9 in treh 1-klik ponovitvenih paketov: popravek majhne potne napake, končni klik-test in ročna predaja v začetku januarja.",
      why: "Vse mora delovati brezhibno na tujem prenosniku ob prvem kliku, da recenzent vidi trdne, ponovljive dokaze.",
      now: "Časovnica je jasna: zadnja osvežitev 6. januarja in ročna oddaja 7. januarja 2027."
    },
    "BD-DEC-06": {
      what: "Naša zelo hitra knjižnica Bitshift-MSE za analizo signalov je preverjena, zdaj pa izbiramo, pod kakšno licenco jo objavimo svetu — povsem prosto (MIT/Apache) ali z dvojno oziroma lastniško licenco.",
      why: "Licenca določa, kdo jo sme uporabljati brezplačno v znanosti in pod kakšnimi pogoji v komercialnih izdelkih.",
      now: "Koda je trenutno še zaklenjena za javnost in čaka na to strateško odločitev v januarju 2027."
    },
    "BD-DEC-07": {
      what: "Razvojni testi samopreverjanja modela 8zAI-Mirror so zelo dobri, zdaj pa se odločamo za trenutek resnice: zeleno luč za prvi odklep zapečatenega slepega trezorja s 1.440 neznanimi nalogami.",
      why: "Zapečateni test je mogoče pošteno odkleniti le redko — zato najprej popravimo droben 5-vrstični hrošč, šele nato opravimo prvi pravi preizkus.",
      now: "Trezor je še povsem nedotaknjen (0 porabljenih odklepov) in čaka na popravek v0.5.1 ter izrecno odobritev."
    },
    "BD-DEC-08": {
      what: "Pred novim krogom teoretičnih fizikalnih preizkusov (R08) moramo zakleniti tri poimenovanja in jasne meje med trdnim jedrom ter delovnim peskovnikom.",
      why: "Jasna terminologija prepreči zmedo in poskrbi, da bralec vedno loči preverjen izračun od odprte hipoteze.",
      now: "Vse tri točke so pripravljene v poročilu R07 in čakajo potrditev pred zagonom naslednjega kroga."
    },
    "BD-DEC-09": {
      what: "Ko se zaključi tekoči dvodnevni poskus stiskanja 1 GB Wikipedije, se odločimo, ali še vztrajamo v odprtokodni tekmi za Hutterjevo nagrado ali vso energijo usmerimo v naše povsem lastne stiskalnike (8zC, Tir B, E40F).",
      why: "Pomaga pravočasno usmeriti računalniške ure tja, kjer ustvarjamo največ lastne, trajne vrednosti.",
      now: "Odločitev pride na vrsto takoj po koncu tekočega 1 GB poskusa (predvidoma 26.–27. decembra)."
    },
    "BD-DEC-10": {
      what: "Tri sprotne praktične usmeritve za domačo delavnico: bolj pregledna 2×2 začetna stran na portalu, varen popis krmilne plasti AI8 Live+ in vrstni red nočnih treningov na grafični kartici.",
      why: "Jasna prednostna lista poskrbi, da se najbolj pomembni nočni izračuni ne tepejo za isto grafično kartico.",
      now: "Odprto za sprotni dogovor brez nujnega roka."
    },
    "BD-DEC-11": {
      what: "Čiščenje in ohranjanje fokusa: odločamo se, katere mirujoče stranske projekte (šahovski motorček ChessDCC, starejše uganke, papirus Frag3) še enkrat na hitro preizkusimo ali pa jih pošteno zamrznemo.",
      why: "Manj razpršenih nedokončanih vej pomeni več kakovosti in hitrejši napredek pri najmočnejših projektih.",
      now: "Načrtovano za januarsko čiščenje portfelja (šahovski motorček lahko dobi hiter 24-urni pošten test ali takojšen arhiv)."
    }
  };

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function friendlyStatusForBadges(badges) {
    const list = Array.isArray(badges) ? badges : [String(badges || "")];
    const has = (s) => list.some((b) => String(b).includes(s));
    if (has("BLOKIRANO")) return { text: "⛔ Ustavljeno iz varnostnih razlogov", cls: "b-blocked" };
    if (has("TRL 1–2") || has("MODEL_PASS")) return { text: "🧪 Samo računalniški model (še brez fizične naprave)", cls: "b-trl2" };
    if (has("VERIFICIRANO (DEV)")) return { text: "🔬 Preverjeno na razvojnih testih (čaka slepi test)", cls: "b-verified" };
    if (has("CERTIFIED") && has("PROD") && has("TEKU")) return { text: "✓ Deluje v živo · Preverjeno · Se še nadgrajuje", cls: "b-certified" };
    if (has("CERTIFIED") && has("PROD")) return { text: "✓ Že deluje v živo · Neodvisno preverjeno", cls: "b-certified" };
    if (has("CERTIFIED")) return { text: "✓ Neodvisno preverjeno", cls: "b-certified" };
    if (has("PROD") && has("TEKU")) return { text: "● Deluje v živo · Aktivno v razvoju", cls: "b-running" };
    if (has("PROD") && has("HOLD")) return { text: "● Že deluje v živo (raziskovalna veja počiva)", cls: "b-prod" };
    if (has("PROD")) return { text: "● Že deluje v živo", cls: "b-prod" };
    if (has("TEKU")) return { text: "⚙ V aktivnem razvoju / teku", cls: "b-running" };
    if (has("STAGING")) return { text: "👀 Pripravljeno za pregled pred objavo", cls: "b-staging" };
    if (has("VERIFICIRANO")) return { text: "✓ Preverjeno na testih", cls: "b-verified" };
    return { text: "⏸ Na čakanju / v mirovanju", cls: "b-hold" };
  }

  function friendlyStatusForDecision(priority) {
    if (priority === "NUJNO") return { text: "⏰ Nujna odločitev (kratek rok)", cls: "b-blocked" };
    if (priority === "SKUPNI PREGLED") return { text: "👀 Pripravljeno za skupni pregled", cls: "b-staging" };
    if (String(priority).includes("6. 1.")) return { text: "📅 Časovni rok v začetku januarja", cls: "b-running" };
    if (priority === "STRATEŠKO") return { text: "🧭 Strateška usmeritev", cls: "b-prod" };
    return { text: "🧹 Poenostavitev / zamrznitev portfelja", cls: "b-hold" };
  }

  function honestCalloutFor(type, obj, parentObj) {
    const refId = type === "group" ? obj.id : type === "subproject" ? obj.parent_id : obj.project_id;
    const badges = type === "group" ? obj.badges : type === "subproject" ? [obj.status] : (parentObj ? parentObj.badges : []);
    const has = (s) => (badges || []).some((b) => String(b).includes(s));
    if (has("TRL 1–2") || has("MODEL_PASS")) {
      return { text: "Poštena opomba: to je za zdaj računalniški model in tehnični načrt — prave fizične naprave še nismo zgradili niti izmerili v praksi.", danger: false };
    }
    if (refId === "AI8-AI-01") {
      return { text: "Poštena opomba: prikazane številke veljajo za razvojne teste (360 nalog) — zapečateni slepi trezor 1.440 neznanih nalog še ni bil odklenjen.", danger: false };
    }
    if (refId === "AI8-CMP-05" && type !== "decision") {
      return { text: "Poštena opomba: 1-gigabajtni poskus še teče — dokler se ne zaključi in ne preveri brez ene same napake, to še ni zaključen rekord.", danger: false };
    }
    if (refId === "AI8-APP-04") {
      return { text: "Varnostna varovalka: strogo brez pravega denarja — samo raziskovalno beleženje na papirju.", danger: true };
    }
    if (refId === "AI8-BIO-01") {
      return { text: "Poštena opomba (AC0): gre za lokalno tehnično merilno orodje za raziskave brez oblaka in osebnih posnetkov — ne za medicinsko diagnozo.", danger: false };
    }
    return null;
  }

  function buildBdoRamExplain(type, obj, parentObj) {
    if (type === "group") {
      const bitsWhat = [
        `Projektna skupina „${obj.name}“ spada na področje »${obj.domain || "AI8"}« in je prikazana neposredno iz odklenjenega notranjega zapisa BD/O.`
      ];
      if (obj.done) bitsWhat.push(`Doslej narejeno: ${obj.done}`);
      const why = obj.r4_comparison
        ? `Uporabnost in poštena primerjava: ${obj.r4_comparison}`
        : "Cilj skupine je preveriti, ali rešitev v praksi res deluje zanesljivo, hitro in ponovljivo.";
      const bitsNow = [];
      if (obj.version) bitsNow.push(`Različica: ${obj.version}.`);
      if (obj.verified_result) bitsNow.push(`Zadnje preverjeno stanje: ${obj.verified_result}`);
      if (obj.running && obj.running !== "Zaključeno.") bitsNow.push(`V teku: ${obj.running}`);
      if (obj.next_milestone) bitsNow.push(`Naslednji mejnik: ${obj.next_milestone}`);
      return {
        what: bitsWhat.join(" "),
        why,
        now: bitsNow.join(" ") || "Trenutno stanje je razvidno iz zapisa skupine."
      };
    }
    if (type === "subproject") {
      const parentPlain = parentObj && Object.prototype.hasOwnProperty.call(PLAIN_EXPLAIN, parentObj.id)
        ? PLAIN_EXPLAIN[parentObj.id]
        : null;
      const parentLabel = parentObj ? `${parentObj.id} — ${parentObj.name}` : (obj.parent_id || "BD/O");
      const kindLabel = obj.kind ? ` (${obj.kind})` : "";
      const what = `„${obj.name}“${kindLabel} je interni podprojekt znotraj skupine ${parentLabel}, viden izključno v odklenjenem zaščitenem pogledu BD/O.` +
        (parentPlain ? ` Širši okvir skupine: ${parentPlain.what}` : "");
      const why = parentPlain
        ? `V praksi dopolnjuje skupino ${parentObj.id}: ${parentPlain.why}`
        : "Podpira varno in pregledno delovanje tega notranjega sklopa znotraj zaprtega okolja BD/O brez javne izpostavitve.";
      const nowParts = [`Trenutno stanje (${obj.status || "—"}): ${obj.note || "Podrobnosti v zgornjem zapisu."}`];
      if (parentObj && parentObj.next_milestone) {
        nowParts.push(`Naslednji mejnik skupine: ${parentObj.next_milestone}`);
      }
      return {
        what,
        why,
        now: nowParts.join(" ")
      };
    }
    const parentPlain = parentObj && Object.prototype.hasOwnProperty.call(PLAIN_EXPLAIN, parentObj.id)
      ? PLAIN_EXPLAIN[parentObj.id]
      : null;
    return {
      what: `Odprta odločitev BD za projekt ${obj.project_id}: „${obj.title}“. ${obj.detail || ""}`.trim(),
      why: parentPlain
        ? `Zakaj šteje v okviru projekta ${obj.project_id}: ${parentPlain.why}`
        : "Določa naslednji korak, da čas in vire laboratorija usmerimo tja, kjer prinašajo največ koristi.",
      now: `Prioriteta: ${obj.priority || "—"} · Rok oziroma okno: ${obj.deadline || "—"}.` +
        (parentObj && parentObj.next_milestone ? ` Naslednji mejnik projekta: ${parentObj.next_milestone}` : "")
    };
  }

  function init() {
    const jsonEl = document.getElementById("status-snapshots-json");
    if (!jsonEl) return;

    let SNAPSHOTS = [];
    try {
      SNAPSHOTS = JSON.parse(jsonEl.textContent || "[]");
    } catch (_) {
      return;
    }
    if (!Array.isArray(SNAPSHOTS) || SNAPSHOTS.length === 0) return;

    function getActiveSnap() {
      const activeBtn = document.querySelector("#snapshot-buttons .snap-btn.active[data-snap]");
      const idx = activeBtn ? Number(activeBtn.dataset.snap) : SNAPSHOTS.length - 1;
      return SNAPSHOTS[Number.isFinite(idx) && SNAPSHOTS[idx] ? idx : SNAPSHOTS.length - 1] || SNAPSHOTS[0];
    }

    function findGroup(snap, id) {
      const list = (snap && (snap.projects || snap.groups)) || [];
      return list.find((p) => p.id === id) || null;
    }

    function findSubproject(snap, subId) {
      const list = (snap && (snap.projects || snap.groups)) || [];
      for (const p of list) {
        const found = (p.subprojects || []).find((s) => s.sub_id === subId);
        if (found) {
          return {
            item: Object.assign({}, found, { parent_id: p.id, parent_name: p.name, domain: p.domain }),
            parent: p
          };
        }
      }
      return null;
    }

    function findDecision(snap, decId) {
      const list = (snap && (snap.bd_decisions || snap.decisions)) || [];
      return list.find((d) => d.dec_id === decId) || null;
    }

    // 1. Inject CSS once
    if (!document.getElementById("bdo-layman-style")) {
      const style = document.createElement("style");
      style.id = "bdo-layman-style";
      style.textContent = STYLE_CSS;
      document.head.appendChild(style);
    }

    // 2. Inject layman banner once right after .main-tabs
    const mainTabs = document.querySelector("nav.main-tabs");
    if (mainTabs && !document.getElementById("bdo-layman-banner")) {
      const banner = document.createElement("div");
      banner.id = "bdo-layman-banner";
      banner.className = "layman-banner";
      banner.setAttribute("role", "note");
      banner.innerHTML = '<div><strong>ℹ Preproste razlage brez žargona:</strong> <span>klikni na katero koli kartico, vrstico v tabeli, aktivni tir, podprojekt ali odločitev BD in odprl se bo kratek, razumljiv opis.</span></div>';
      mainTabs.insertAdjacentElement("afterend", banner);
    }

    // 3. Inject modal dialog once into document.body
    let modalBackdrop = document.getElementById("layman-modal-backdrop");
    if (!modalBackdrop) {
      modalBackdrop = document.createElement("div");
      modalBackdrop.id = "layman-modal-backdrop";
      modalBackdrop.className = "explain-backdrop hidden";
      modalBackdrop.setAttribute("role", "dialog");
      modalBackdrop.setAttribute("aria-modal", "true");
      modalBackdrop.setAttribute("aria-labelledby", "explain-modal-title");
      modalBackdrop.setAttribute("aria-describedby", "explain-modal-body");
      modalBackdrop.innerHTML = `
        <div class="explain-dialog" role="document">
          <div class="explain-header">
            <div class="explain-head-text">
              <div class="explain-meta-row" id="explain-modal-meta"></div>
              <h2 class="explain-title" id="explain-modal-title"></h2>
            </div>
            <button type="button" class="explain-close-x" id="explain-close-x" aria-label="Zapri razlago" title="Zapri (Esc)">×</button>
          </div>
          <div class="explain-body" id="explain-modal-body">
            <section class="explain-sec explain-sec-what">
              <h3><span class="explain-step">1</span> Kaj to sploh je? <span class="explain-sub">Preprosto po domače</span></h3>
              <p id="explain-what"></p>
            </section>
            <section class="explain-sec explain-sec-why">
              <h3><span class="explain-step">2</span> <span id="explain-why-heading">Zakaj je to uporabno v praksi?</span></h3>
              <p id="explain-why"></p>
            </section>
            <section class="explain-sec explain-sec-now">
              <h3><span class="explain-step">3</span> <span id="explain-now-heading">Kje smo trenutno?</span></h3>
              <p id="explain-now"></p>
              <div class="explain-honest-note hidden" id="explain-honest"></div>
            </section>
          </div>
          <div class="explain-footer" id="explain-modal-footer"></div>
        </div>
      `;
      document.body.appendChild(modalBackdrop);
    }

    const modalCloseX = document.getElementById("explain-close-x");
    const modalMeta = document.getElementById("explain-modal-meta");
    const modalTitle = document.getElementById("explain-modal-title");
    const modalWhat = document.getElementById("explain-what");
    const modalWhyHeading = document.getElementById("explain-why-heading");
    const modalWhy = document.getElementById("explain-why");
    const modalNowHeading = document.getElementById("explain-now-heading");
    const modalNow = document.getElementById("explain-now");
    const modalHonest = document.getElementById("explain-honest");
    const modalFooter = document.getElementById("explain-modal-footer");
    const modalBody = document.getElementById("explain-modal-body");
    let lastFocusedEl = null;

    function closeExplainModal(skipRestoreFocus) {
      if (modalBackdrop.classList.contains("hidden")) return;
      modalBackdrop.classList.add("hidden");
      document.body.classList.remove("modal-open");
      if (!skipRestoreFocus && lastFocusedEl && document.contains(lastFocusedEl)) {
        try { lastFocusedEl.focus(); } catch (_) {}
      }
      lastFocusedEl = null;
    }

    function showSubprojectsOfGroup(groupId) {
      closeExplainModal(true);
      const tabBtn = document.querySelector('.mtab[data-tab="subprojects"]');
      if (tabBtn) tabBtn.click();
      const allDomBtn = document.querySelector('#sub-domain-pills button[data-sd="Vse"]');
      if (allDomBtn && !allDomBtn.classList.contains("active")) allDomBtn.click();
      const subSearchEl = document.getElementById("sub-search");
      if (subSearchEl) {
        subSearchEl.value = groupId;
        subSearchEl.dispatchEvent(new Event("input", { bubbles: true }));
      }
      const tabEl = document.getElementById("tab-subprojects");
      if (tabEl) tabEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function openExplainModal(type, id, triggerEl) {
      const snap = getActiveSnap();
      if (!snap) return;
      if (!lastFocusedEl) {
        lastFocusedEl = triggerEl || document.activeElement;
      }

      let item = null;
      let parent = null;
      let displayTitle = "";
      let idPill = id;
      let statusObj = { text: "ℹ Pregled", cls: "b-prod" };
      let plain = null;
      let isBdoOnly = false;
      let publicUrl = null;
      let subCount = 0;

      if (type === "group") {
        item = findGroup(snap, id);
        if (!item) return;
        displayTitle = item.name;
        idPill = `${item.id} · ${item.domain}`;
        statusObj = friendlyStatusForBadges(item.badges);
        if (Object.prototype.hasOwnProperty.call(PLAIN_EXPLAIN, item.id)) {
          plain = PLAIN_EXPLAIN[item.id];
        } else {
          plain = buildBdoRamExplain("group", item, null);
          isBdoOnly = true;
        }
        publicUrl = item.public_url || null;
        subCount = (item.subprojects || []).length;
        modalWhyHeading.textContent = "Zakaj je to uporabno v praksi?";
        modalNowHeading.textContent = "Kje smo trenutno?";
      } else if (type === "subproject") {
        const res = findSubproject(snap, id);
        if (!res) return;
        item = res.item;
        parent = res.parent;
        displayTitle = item.name;
        idPill = `${item.sub_id} · ${item.kind}`;
        statusObj = friendlyStatusForBadges([item.status]);
        if (Object.prototype.hasOwnProperty.call(PLAIN_SUB_EXPLAIN, item.sub_id)) {
          plain = PLAIN_SUB_EXPLAIN[item.sub_id];
        } else {
          plain = buildBdoRamExplain("subproject", item, parent);
          isBdoOnly = true;
        }
        publicUrl = item.url || null;
        modalWhyHeading.textContent = "Zakaj je to uporabno v praksi?";
        modalNowHeading.textContent = "Kje smo trenutno?";
      } else if (type === "decision") {
        item = findDecision(snap, id);
        if (!item) return;
        parent = findGroup(snap, item.project_id);
        displayTitle = item.title;
        idPill = `${item.dec_id} · ${item.project_id} · Rok: ${item.deadline}`;
        statusObj = friendlyStatusForDecision(item.priority);
        if (Object.prototype.hasOwnProperty.call(PLAIN_DEC_EXPLAIN, item.dec_id)) {
          plain = PLAIN_DEC_EXPLAIN[item.dec_id];
        } else {
          plain = buildBdoRamExplain("decision", item, parent);
          isBdoOnly = true;
        }
        publicUrl = parent && parent.public_url ? parent.public_url : null;
        modalWhyHeading.textContent = "Zakaj je ta odločitev pomembna?";
        modalNowHeading.textContent = "Kje smo trenutno?";
      } else {
        return;
      }

      modalMeta.innerHTML =
        `<span class="explain-id-pill">${esc(idPill)}</span>` +
        `<span class="explain-status-pill ${esc(statusObj.cls)}">${esc(statusObj.text)}</span>` +
        (isBdoOnly ? `<span class="explain-bdo-pill">🔒 Samo v BD/O</span>` : "");

      modalTitle.textContent = displayTitle;
      modalWhat.textContent = plain.what;
      modalWhy.textContent = plain.why;
      modalNow.textContent = plain.now;

      const honest = honestCalloutFor(type, item, parent);
      if (honest) {
        modalHonest.textContent = honest.text;
        modalHonest.classList.toggle("is-danger", Boolean(honest.danger));
        modalHonest.classList.remove("hidden");
      } else {
        modalHonest.classList.add("hidden");
        modalHonest.textContent = "";
      }

      let footerHtml = "";
      if (publicUrl) {
        footerHtml += `<a class="explain-btn explain-btn-primary" href="${esc(publicUrl)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Odpri projekt ↗</a>`;
      }
      if (type === "group" && subCount > 0) {
        footerHtml += `<button type="button" class="explain-btn explain-btn-secondary" id="explain-btn-subs">Prikaži podprojekte te skupine (${subCount})</button>`;
      } else if (type === "subproject" && parent) {
        footerHtml += `<button type="button" class="explain-btn explain-btn-secondary" id="explain-btn-parent">Razlaga skupine ${esc(parent.id)}</button>`;
      } else if (type === "decision" && parent) {
        footerHtml += `<button type="button" class="explain-btn explain-btn-secondary" id="explain-btn-parent">Razlaga projekta ${esc(parent.id)}</button>`;
      }
      footerHtml += `<button type="button" class="explain-btn" id="explain-btn-close">Zapri</button>`;
      modalFooter.innerHTML = footerHtml;

      const btnSubs = document.getElementById("explain-btn-subs");
      if (btnSubs) btnSubs.addEventListener("click", () => showSubprojectsOfGroup(item.id));
      const btnParent = document.getElementById("explain-btn-parent");
      if (btnParent && parent) btnParent.addEventListener("click", () => openExplainModal("group", parent.id, lastFocusedEl));
      const btnClose = document.getElementById("explain-btn-close");
      if (btnClose) btnClose.addEventListener("click", () => closeExplainModal(false));

      modalBackdrop.classList.remove("hidden");
      document.body.classList.add("modal-open");
      if (modalBody) modalBody.scrollTop = 0;
      modalCloseX.focus();
    }

    modalCloseX.addEventListener("click", () => closeExplainModal(false));
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closeExplainModal(false);
    });

    document.addEventListener("keydown", (e) => {
      if (!modalBackdrop.classList.contains("hidden")) {
        if (e.key === "Escape") {
          e.preventDefault();
          closeExplainModal(false);
          return;
        }
        if (e.key === "Tab") {
          const focusables = Array.from(
            modalBackdrop.querySelectorAll("a[href], button:not(:disabled), [tabindex]:not([tabindex='-1'])")
          ).filter((el) => el.offsetParent !== null);
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
        return;
      }

      const target = e.target;
      if (!target || !target.matches) return;
      if (e.key === "Enter" || e.key === " ") {
        if (target.matches("[data-bdo-modal-id]")) {
          e.preventDefault();
          e.stopPropagation();
          openExplainModal(target.dataset.bdoModalType, target.dataset.bdoModalId, target);
        } else if (target.matches(".top-item[data-jump]")) {
          e.preventDefault();
          target.click();
        }
      }
    });

    document.addEventListener("click", (e) => {
      if (!modalBackdrop.classList.contains("hidden")) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const el = e.target;
      if (!el || !el.closest) return;
      if (el.closest("#layman-modal-backdrop")) return;
      if (el.closest("a[href], button, input, select, textarea, summary, td.expand-icon, .row-expand-btn")) return;

      const trigger = el.closest("[data-bdo-modal-id]");
      if (!trigger) return;

      const sel = window.getSelection && window.getSelection();
      if (sel && sel.toString().trim().length > 0) return;

      e.stopImmediatePropagation();
      e.stopPropagation();
      openExplainModal(trigger.dataset.bdoModalType, trigger.dataset.bdoModalId, trigger);
    }, true);

    function makeHintSpan(label, extraClass) {
      const span = document.createElement("span");
      span.className = "explain-hint" + (extraClass ? " " + extraClass : "");
      span.setAttribute("aria-hidden", "true");
      span.textContent = label;
      return span;
    }

    function enhanceSubItems(root, snap) {
      root.querySelectorAll(".sub-item").forEach((subEl) => {
        const idEl = subEl.querySelector(".proj-id");
        if (!idEl) return;
        const subId = (idEl.textContent || "").trim();
        if (!subId || !findSubproject(snap, subId)) return;

        subEl.classList.add("clickable-sub");
        subEl.dataset.bdoModalType = "subproject";
        subEl.dataset.bdoModalId = subId;
        subEl.setAttribute("tabindex", "0");
        subEl.setAttribute("role", "button");
        const titleEl = subEl.children[1];
        const titleTxt = titleEl ? (titleEl.textContent || "").trim() : subId;
        subEl.setAttribute("aria-label", `Odpri preprosto razlago za ${titleTxt}`);

        if (!subEl.querySelector(".explain-hint")) {
          const topRow = subEl.firstElementChild;
          const badge = topRow && topRow.querySelector(".badge");
          if (badge && topRow) {
            const grp = document.createElement("span");
            grp.className = "bdo-badge-hint-group";
            badge.replaceWith(grp);
            grp.appendChild(badge);
            grp.appendChild(makeHintSpan("ℹ Razlaga", ""));
          } else if (topRow) {
            topRow.appendChild(makeHintSpan("ℹ Razlaga", ""));
          }
        }
      });
    }

    function enhanceDom() {
      const snap = getActiveSnap();
      if (!snap) return;

      document.querySelectorAll("#top-list .top-item[data-jump]").forEach((el) => {
        if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
        if (!el.hasAttribute("role")) el.setAttribute("role", "button");
      });

      document.querySelectorAll("#track-list .track-row").forEach((row) => {
        const idEl = row.querySelector(".track-note .proj-id");
        if (!idEl) return;
        const gid = (idEl.textContent || "").trim();
        const grp = findGroup(snap, gid);
        if (!grp) return;

        row.classList.add("clickable-track");
        row.dataset.bdoModalType = "group";
        row.dataset.bdoModalId = gid;
        row.setAttribute("tabindex", "0");
        row.setAttribute("role", "button");
        row.setAttribute("aria-label", `Odpri preprosto razlago za ${grp.name}`);

        if (!row.querySelector(".explain-hint")) {
          const top = row.querySelector(".track-row-top");
          const badge = top && top.querySelector(".badge");
          if (badge) {
            const wrap = document.createElement("span");
            wrap.className = "bdo-badge-hint-group";
            badge.replaceWith(wrap);
            wrap.appendChild(badge);
            wrap.appendChild(makeHintSpan("ℹ Razlaga", ""));
          } else if (top) {
            top.appendChild(makeHintSpan("ℹ Razlaga", ""));
          }
        }
      });

      document.querySelectorAll("#table-body tr.main-row[data-id]").forEach((tr) => {
        const gid = tr.dataset.id;
        const grp = findGroup(snap, gid);
        if (!grp) return;

        tr.classList.add("clickable-row");
        tr.dataset.bdoModalType = "group";
        tr.dataset.bdoModalId = gid;
        tr.setAttribute("tabindex", "0");
        tr.setAttribute("role", "button");
        tr.setAttribute("aria-label", `Odpri preprosto razlago za ${grp.name}`);

        const firstCell = tr.cells && tr.cells[0];
        if (firstCell && !firstCell.querySelector(".explain-hint")) {
          const d = document.createElement("div");
          d.appendChild(makeHintSpan("ℹ Razlaga", "explain-hint-sm"));
          firstCell.appendChild(d);
        }

        const expandCell = tr.querySelector("td.expand-icon");
        if (expandCell && !expandCell.querySelector(".row-expand-btn")) {
          const sym = (expandCell.textContent || "").trim();
          const isOpen = sym === "▾";
          expandCell.textContent = "";
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "row-expand-btn";
          btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
          btn.setAttribute("aria-label", `Razširi ali skrij tehnične podrobnosti za ${grp.name}`);
          btn.title = "Prikaži/skrij tehnične podrobnosti v vrstici";
          btn.textContent = isOpen ? "▾" : "▸";
          expandCell.appendChild(btn);
        }
      });

      const tbody = document.getElementById("table-body");
      if (tbody) enhanceSubItems(tbody, snap);

      const cardsView = document.getElementById("cards-view");
      if (cardsView) {
        cardsView.querySelectorAll("article.pcard[id^='card-']").forEach((card) => {
          const gid = card.id.slice(5);
          const grp = findGroup(snap, gid);
          if (!grp) return;

          card.classList.add("clickable-card");
          card.dataset.bdoModalType = "group";
          card.dataset.bdoModalId = gid;
          card.setAttribute("tabindex", "0");
          card.setAttribute("role", "button");
          card.setAttribute("aria-label", `Odpri preprosto razlago za ${grp.name}`);

          const badgesCol = card.querySelector(".badges-col");
          if (badgesCol && !badgesCol.querySelector(".explain-hint")) {
            badgesCol.appendChild(makeHintSpan("ℹ Klik za preprosto razlago", ""));
          }
        });
        enhanceSubItems(cardsView, snap);
      }

      document.querySelectorAll("#subprojects-grid article.pcard").forEach((card) => {
        const idEl = card.querySelector(".pcard-head .proj-id");
        if (!idEl) return;
        const subId = (idEl.textContent || "").trim();
        const found = findSubproject(snap, subId);
        if (!found) return;

        card.classList.add("clickable-card");
        card.dataset.bdoModalType = "subproject";
        card.dataset.bdoModalId = subId;
        card.setAttribute("tabindex", "0");
        card.setAttribute("role", "button");
        card.setAttribute("aria-label", `Odpri preprosto razlago za ${found.item.name}`);

        if (!card.querySelector(".explain-hint")) {
          const directDom = Array.from(card.children).find((ch) => ch.classList && ch.classList.contains("proj-domain"));
          if (directDom) {
            const row = document.createElement("div");
            row.className = "bdo-inline-meta-row";
            directDom.replaceWith(row);
            row.appendChild(directDom);
            row.appendChild(makeHintSpan("ℹ Preprosta razlaga", ""));
          } else {
            card.appendChild(makeHintSpan("ℹ Preprosta razlaga", ""));
          }
        }
      });

      document.querySelectorAll("#decisions-grid article.dec-card").forEach((card) => {
        const idEl = card.querySelector(".proj-id");
        if (!idEl) return;
        const decId = (idEl.textContent || "").split("·")[0].trim();
        const dec = findDecision(snap, decId);
        if (!dec) return;

        card.classList.add("clickable-card");
        card.dataset.bdoModalType = "decision";
        card.dataset.bdoModalId = decId;
        card.setAttribute("tabindex", "0");
        card.setAttribute("role", "button");
        card.setAttribute("aria-label", `Odpri preprosto razlago za ${dec.title}`);

        if (!card.querySelector(".explain-hint")) {
          const deadlineEl = card.children[2];
          if (deadlineEl) {
            const row = document.createElement("div");
            row.className = "bdo-inline-meta-row";
            deadlineEl.replaceWith(row);
            row.appendChild(deadlineEl);
            row.appendChild(makeHintSpan("ℹ Preprosta razlaga", ""));
          } else {
            card.appendChild(makeHintSpan("ℹ Preprosta razlaga", ""));
          }
        }
      });
    }

    const observeRoot = document.querySelector(".wrap") || document.body;
    let observer = null;
    let enhanceQueued = false;

    function runEnhanceSafely() {
      if (observer) observer.disconnect();
      try {
        enhanceDom();
      } finally {
        if (observer && observeRoot) {
          observer.observe(observeRoot, { childList: true, subtree: true });
        }
      }
    }

    function scheduleEnhance() {
      if (enhanceQueued) return;
      enhanceQueued = true;
      Promise.resolve().then(() => {
        enhanceQueued = false;
        runEnhanceSafely();
      });
    }

    observer = new MutationObserver(() => {
      scheduleEnhance();
    });

    runEnhanceSafely();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
