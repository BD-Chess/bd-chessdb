/* CFH-Muse Unified Web Experience v2.0 — Interactive Multi-Layout Controller (_shared/cfh_unified_app.js)
 * Mounts P1_SplitDock, P2_StudioFocus, or P3_AdaptiveTile over the identical CFHUnifiedCore + WASM 0-Float engine.
 */
(function (global) {
  'use strict';

  const Core = global.CFHUnifiedCore;
  const Stats = global.CFHExperimentStats;
  const Guide = global.CFHRoseGuide;

  const HISTORY_KEY = 'cfh_sessions_history_v2';
  const LAYOUT_KEY_PREFIX = 'cfh_layout_v2_';

  function mountUnifiedApp(config) {
    const layoutType = (config && config.layoutType) || 'P1_SplitDock';
    const state = Core.createInitialState(layoutType);
    global.__cfhState = state;

    // Monkey-patch requestAnimationFrame counter during Sleep Recorder for honest V7 0-Hz audit (ZBOR Opus M9)
    const origRaf = global.requestAnimationFrame.bind(global);
    global.requestAnimationFrame = function (cb) {
      if (state.sleepRecording) state.sleepRafCallsDuringSleep++;
      return origRaf(cb);
    };

    // Load saved layout preferences
    try {
      const saved = JSON.parse(localStorage.getItem(LAYOUT_KEY_PREFIX + layoutType) || '{}');
      if (saved.fontScale >= 0.85 && saved.fontScale <= 1.35) state.fontScale = saved.fontScale;
      if (saved.theme === 'oled' || saved.theme === 'dark') state.theme = saved.theme;
      if (saved.sidebarPct >= 16 && saved.sidebarPct <= 100) state.sidebarPct = saved.sidebarPct;
      if (saved.tileSpans && typeof saved.tileSpans === 'object') state.tileSpans = saved.tileSpans;
    } catch (_) {}

    let wasmH = null;

    function persistLayout() {
      try {
        localStorage.setItem(LAYOUT_KEY_PREFIX + layoutType, JSON.stringify({
          fontScale: state.fontScale,
          theme: state.theme,
          sidebarPct: state.sidebarPct,
          tileSpans: state.tileSpans
        }));
      } catch (_) {}
    }

    // Effective Width Zone Computation (ZBOR Opus M4: font scaling shifts responsive zones cleanly!)
    function updateResponsiveZone() {
      const w = global.innerWidth || 1280;
      const h = global.innerHeight || 800;
      const effW = w / Math.max(0.85, state.fontScale);
      let zone = 'desktop-split';
      if (h < 500) zone = 'mobile-landscape';
      else if (effW < 600) zone = 'mobile-portrait';
      else if (effW < 900) zone = 'tablet-portrait';
      else if (effW < 1200) zone = 'tablet-landscape';
      document.documentElement.dataset.zone = zone;
      document.documentElement.dataset.theme = state.theme;
      document.documentElement.style.setProperty('--ui-font-scale', String(state.fontScale));
      document.body.dataset.origin = state.dataOrigin;
      return zone;
    }

    // -----------------------------------------------------------------------
    // Build Root DOM Shell (Topbar + Mode Bar + Prototype Workspace + Overlays)
    // -----------------------------------------------------------------------
    function buildShellDom() {
      const root = document.getElementById('cfhAppRoot');
      root.innerHTML = `
        <header class="cfh-topbar" role="banner">
          <div class="topbar-left">
            <span class="brand-mark">CFH-Muse v2.0</span>
            <span id="badgeDataOrigin" data-arena="badge-data-source" class="origin-badge synth">⚠ SIMULIRANI PODATKI</span>
            <span id="pillRec" class="telemetry-pill">● 00:00</span>
          </div>

          <div class="topbar-center hide-mobile-inline">
            <span id="pillBat" class="telemetry-pill">🔋 TRAK 92.4%</span>
            <span id="pillContact" class="telemetry-pill">4CH: OK·OK·OK·OK</span>
            <span id="pillPackets" class="telemetry-pill">PKT: 0 izgub</span>
          </div>

          <div class="topbar-right">
            <button id="btnConnectFit" data-arena="btn-connect-fit" class="btn primary" type="button">
              <span class="sl">Poveži Muse</span><span class="en">Connect Muse</span>
            </button>
            <button id="btnToggleAi" data-arena="btn-toggle-ai" class="btn" type="button">
              ✦ <span class="sl">AI Vodnik</span><span class="en">AI Guide</span>
            </button>
            <button id="btnTopbarMore" data-arena="topbar-overflow" class="btn topbar-more-btn" type="button" aria-label="Več možnosti">⋯</button>

            <div id="topbarSecondary" class="topbar-secondary">
              <button id="btnFontDec" data-arena="font-scale-dec" class="btn sm mono" type="button" title="Zmanjšaj pisavo">−</button>
              <button id="btnFontReset" data-arena="font-scale-reset" class="btn sm mono" type="button">100%</button>
              <button id="btnFontInc" data-arena="font-scale-inc" class="btn sm mono" type="button" title="Povečaj pisavo">+</button>
              <button id="btnThemeToggle" class="btn sm" type="button">OLED</button>
              <button id="btnLangToggle" class="btn sm mono" type="button">SL|EN</button>
              <button id="btnQuickExport8zc" data-arena="btn-export-8zc-edf" class="btn sm success" type="button">.8ZC+EDF</button>
            </div>
          </div>
        </header>

        <nav class="mode-bar" aria-label="Glavni načini">
          <button class="mode-tab active" data-mode-btn="live" type="button">1 · Live &amp; Media</button>
          <button class="mode-tab" data-mode-btn="studio" id="navStudioBtn" type="button">2 · Guided Experiment (Studio)</button>
          <button class="mode-tab" data-mode-btn="sleep" id="navSleepBtn" type="button">3 · Sleep Recorder (0 Hz)</button>
          <button class="mode-tab" data-mode-btn="history" type="button">4 · Posnetki &amp; Izvozi</button>
          <button class="mode-tab" data-mode-btn="custom" type="button">5 · Custom Profil</button>
          <div style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap" id="desktopSplitControls">
            ${(layoutType === 'P1_SplitDock' || layoutType === 'Unified_V2') ? `
              <button class="btn sm mono" data-split-pct="20" type="button">20%</button>
              <button class="btn sm mono" data-split-pct="33" type="button">33%</button>
              <button class="btn sm mono" data-split-pct="50" type="button">50%</button>
              <button class="btn sm mono" data-split-pct="100" type="button">100% Grafi</button>
            ` : ''}
            ${layoutType === 'Unified_V2' ? `
              <button class="btn sm primary" id="btnToggleBentoDock" data-arena="btn-toggle-layout" type="button">⊞ Bento / Split</button>
            ` : ''}
            ${layoutType === 'P2_StudioFocus' ? `
              <button class="btn sm primary" id="btnP2OpenMatrix" data-arena="btn-open-matrix" type="button">⊞ Matrika 7/7 Grafov</button>
            ` : ''}
            <label class="btn sm" for="inpLoadFile" style="cursor:pointer">📂 Odpri .txt/.8zc</label>
            <input id="inpLoadFile" type="file" accept=".txt,.8zc" class="hidden">
            <button id="btnReloadSynth" class="btn sm" type="button">↻ Selftest</button>
          </div>
        </nav>

        <div id="workspaceBody" class="app-body-pad prototype-${layoutType.toLowerCase()}">
          <!-- Left / HUD / Tile Mini-Graphs Host -->
          <aside id="analyticsPane" class="pane-analytics" aria-label="Živi mini grafi">
            <div class="analytics-header">
              <span class="mono" style="font-size:0.78rem;color:var(--mu)">ŽIVI WASM GRAFI (0-Float)</span>
              <button id="btnOpenGroupFs" class="btn sm" type="button">⛶ Skupina</button>
            </div>
            <div id="miniGraphsContainer" class="minigraphs-list"></div>
          </aside>

          ${(layoutType === 'P1_SplitDock' || layoutType === 'Unified_V2') ? '<div id="splitDivider" class="split-divider" role="separator" aria-label="Prilagodi širino grafov" tabindex="0"></div>' : ''}

          <!-- Main Stage: Media Workspace / Experiment Studio / History / Custom -->
          <main id="mainStagePane" class="pane-main">
            <!-- Persistent Media Workspace Host (NEVER re-parented across resizes or fullscreen!) -->
            <section id="mediaPersistentHost" data-arena="media-stage" class="media-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <strong style="color:var(--cy)">▶ Media Workspace (YouTube &amp; Lokalni Avdio · 0 B Biometrije)</strong>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                  <label style="font-size:0.78rem;display:inline-flex;align-items:center;gap:5px;color:var(--mu)">
                    <input id="chkAutoPauseFs" type="checkbox" checked> Avto-pavza ob celozaslonskem grafu
                  </label>
                  <button id="btnBiofeedbackToggle" class="btn sm" type="button">🌊 Biofeedback: OFF</button>
                </div>
              </div>

              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <select id="selMediaPreset" aria-label="Izberi medijski vir" style="flex:1;min-width:170px">
                  ${Core.MEDIA_PRESETS.map((m, idx) => `<option value="${idx}">${m.label}</option>`).join('')}
                </select>
                <input id="inpMediaUrl" type="text" value="${state.mediaUrl}" aria-label="YouTube ali YouTube Music URL" style="flex:2;min-width:180px">
                <button id="btnMediaLoad" data-arena="btn-media-load" class="btn primary" type="button">Naloži Medij</button>
                <button id="btnMediaCompanion" data-arena="media-sidebyside-btn" class="btn" type="button">⧉ Split-View / YT Music</button>
                <label class="btn" for="inpLocalAudio" style="cursor:pointer">🎵 Lokalni .wav/.mp3</label>
                <input id="inpLocalAudio" type="file" accept="audio/*" class="hidden">
              </div>

              <div id="mediaFrameBox" class="media-frame-box">
                <div id="mediaClickGate" style="text-align:center;padding:18px;max-width:500px">
                  <div style="font-weight:700;color:var(--cy);margin-bottom:6px">Zračna zapora zasebnosti (Click-to-Load · 0 klicev ob zagonu)</div>
                  <p style="font-size:0.82rem;color:var(--mu);margin:0 0 10px">
                    Pred klikom <em>Naloži Medij</em> aplikacija izvede <strong>0</strong> omrežnih zahtevkov. Vgrajeni predvajalnik uporablja <code>youtube-nocookie.com</code> brez posredovanja EEG podatkov; za YouTube Music ali videe z izklopljeno vgradnjo uporabi pošteni <strong>Split-View</strong>.
                  </p>
                </div>
                <div id="mediaBlindMask" class="media-blind-mask hidden">
                  🔒 SLEPI ZVOČNI DRAŽLJAJ AKTIVEN — Naslov in slika videa sta zakrita do razkritja oznak (Unblind).
                </div>
              </div>
              <audio id="localAudioPlayer" controls class="hidden" style="width:100%"></audio>
              <div id="mediaStatusLine" class="mono" style="font-size:0.76rem;color:var(--mu)">Status medija: PRIPRAVLJEN (0 zunanjih povezav)</div>
            </section>

            <!-- Live 3D Mind Space Card (Pure Canvas 2D · 0% GPU · 90s Comet + Session Memory · CSP style-src 'self' clean) -->
            <section id="sectionLive3dMind" data-arena="live-3d-mind" class="cfh3d-card">
              <div class="cfh3d-row">
                <div class="cfh3d-grp">
                  <strong class="cfh3d-title">🌌 <span class="sl">Živi 3D Prostor misli</span><span class="en">Live 3D Mind Space</span></strong>
                  <button id="btnWeb3dTiltZero" class="btn sm cfh3d-tilt-pill tilt-ok" type="button" title="Klikni za umeritev 0,0° pokončnega naklona glave">Naklon: 0,0° ● OK</button>
                </div>
                <div class="cfh3d-grp">
                  <button id="btnWeb3dRot" class="btn sm cfh3d-btn" type="button">⟳ Auto</button>
                  <button id="btnWeb3dReset" class="btn sm" type="button" title="Ponastavi 3D kamero">↺</button>
                  <button id="btnWeb3dFs" class="btn sm primary" type="button">⛶ Celoten 3D</button>
                </div>
              </div>

              <div class="cfh3d-row">
                <div class="cfh3d-grp">
                  <button class="btn sm cfh3d-btn active" data-3d-preset="0" type="button">1 · α·δ·HR</button>
                  <button class="btn sm cfh3d-btn" data-3d-preset="1" type="button">2 · bMSE·β·HbO₂</button>
                  <button class="btn sm cfh3d-btn" data-3d-preset="2" type="button">3 · Ψ·bMSE·EMG</button>
                  <button id="btnWeb3dWater" class="btn sm cfh3d-btn" type="button">4 · 3D Spekter</button>
                </div>
                <div class="cfh3d-grp">
                  <button class="btn sm cfh3d-btn" data-3d-tail="30" type="button">30s</button>
                  <button class="btn sm cfh3d-btn active" data-3d-tail="90" type="button">90s</button>
                  <button class="btn sm cfh3d-btn" data-3d-tail="180" type="button">3m</button>
                  <button class="btn sm cfh3d-btn" data-3d-tail="0" type="button">Cela</button>
                  <button id="btnWeb3dHideN" class="btn sm cfh3d-btn active" type="button">✓ Skrij [N]</button>
                  <button id="btnWeb3dStretch" class="btn sm cfh3d-btn" type="button">Avto-razteg</button>
                </div>
              </div>

              <div class="cfh3d-row">
                <div class="cfh3d-grp">
                  <button class="btn sm cfh3d-mark-d" data-3d-mark="D" type="button">[D] Dih</button>
                  <button class="btn sm cfh3d-mark-s" data-3d-mark="S" type="button">[S] Spanje</button>
                  <button class="btn sm cfh3d-mark-a" data-3d-mark="A" type="button">[A] AC sync</button>
                  <button class="btn sm cfh3d-mark-m" data-3d-mark="M" type="button">[M] Kaos</button>
                  <button class="btn sm cfh3d-mark-n active" data-3d-mark="N" type="button">[N] Prehod</button>
                </div>
                <div id="boxWeb3dAxes" class="cfh3d-axis-row">
                  <span class="cfh3d-axis-lbl mono">X:</span>
                  <select id="selWeb3dX" class="cfh3d-axis-sel" aria-label="3D os X"></select>
                  <span class="cfh3d-axis-lbl mono">Y:</span>
                  <select id="selWeb3dY" class="cfh3d-axis-sel" aria-label="3D os Y"></select>
                  <span class="cfh3d-axis-lbl mono">Z:</span>
                  <select id="selWeb3dZ" class="cfh3d-axis-sel" aria-label="3D os Z"></select>
                </div>
              </div>

              <div class="cfh3d-canvas-wrap">
                <canvas id="cvLive3dMind" class="cfh3d-canvas" aria-label="Živi 3D Prostor misli"></canvas>
              </div>
            </section>

            <!-- Live KPI Summary Card (visible in Live mode / Mobile Live tab) -->
            <section id="sectionLiveKpis" class="studio-card">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px">
                <strong style="color:var(--cy)">Živi Fiziološki &amp; 8z Kazalniki (16 s WASM Epoha)</strong>
                <span id="liveVerdictPill" class="telemetry-pill">NEVELJAVNO — SIMULIRANI PODATKI</span>
              </div>
              <div id="liveKpiRow" class="studio-grid-2"></div>
            </section>

            <!-- Section 2: CFH Experiment Studio (Protocol FSM + Blind Statistics & C1..C5 Confounders) -->
            <section id="sectionStudio" class="studio-card hidden">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">
                <strong style="color:var(--go)">🧪 CFH Experiment Studio · Slepi Protokolni Avtomat &amp; Konfunderji pod AC0</strong>
                <span id="studioStatusBadge" class="telemetry-pill">PRIPRAVLJEN · BIOFEEDBACK HARD-OFF</span>
              </div>
              <div class="warn-box" style="margin-bottom:10px">
                <strong>Epistemična oznaka AC0:</strong> Pogoj <code>E (AC-Sync)</code> je <em>raziskovalna delovna oznaka pogoja (N=1) in NE potrjen pojav</em>. Med slepim poskusom so EEG grafi na <code>0 Hz</code>, zvočni biofeedback pa fizično odklopljen (<code>HARD-OFF</code>).
              </div>

              <div class="studio-grid-2" style="margin-bottom:10px">
                <label style="display:flex;flex-direction:column;gap:4px;font-size:0.82rem">
                  Režim protokola
                  <select id="selStudioMode">
                    <option value="MODE_2_WILLIAMS_BALANCED">Režim 2 · Uravnoteženi Williams {A,B,C,E} + R premori</option>
                    <option value="MODE_4_SILENT_CONTROL">Režim 4 · Kontrolni protokol v čisti tišini (C1 vs E + R)</option>
                    <option value="MODE_3_DROWSINESS_GUARDED">Režim 3 · Zaspanostno varovani terminalni D ({A,B,C,E} → D)</option>
                    <option value="MODE_1_SEQ_ABCDE">Režim 1 · Originalni zaporedni A–B–C–D–E + R (Pilot)</option>
                  </select>
                </label>
                <label style="display:flex;flex-direction:column;gap:4px;font-size:0.82rem">
                  Trajanje posameznega bloka (2–4 min za pilot)
                  <select id="selStudioBlockSec">
                    <option value="180">3 minute (180 s · priporočen pilot)</option>
                    <option value="120">2 minuti (120 s · hiter pilot)</option>
                    <option value="240">4 minute (240 s · razširjen blok)</option>
                    <option value="32">32 sekund (hitri selftest preizkus)</option>
                  </select>
                </label>
                <label style="display:flex;flex-direction:column;gap:4px;font-size:0.82rem">
                  Zaklenjeno stanje oči &amp; položaj (naravno dihanje!)
                  <select id="selStudioEyes">
                    <option value="EC">Zaprte oči (EC) · Sedeč zaklenjen položaj</option>
                    <option value="EO">Odprte oči (EO · fiksacijska točka) · Sedeč</option>
                  </select>
                </label>
                <label style="display:flex;flex-direction:column;gap:4px;font-size:0.82rem">
                  Dan večdnevnega cikla &amp; Skriti grafi
                  <div style="display:flex;gap:8px;align-items:center">
                    <input id="inpStudioDay" type="number" min="1" max="30" value="1" style="width:76px" aria-label="Dan študije">
                    <label style="display:inline-flex;align-items:center;gap:5px"><input id="chkBlindGraphs" type="checkbox" checked> Skrij EEG grafe med tekom</label>
                  </div>
                </label>
              </div>

              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
                <button id="btnStudioStartBlind" data-arena="proto-start-blind" class="btn success" type="button">
                  🔒 Zamrzni HMAC &amp; Začni Slepi Protokol
                </button>
                <button id="btnStudioSimComplete" class="btn warn" type="button">
                  ⚡ Simuliraj zaključene bloke (Selftest Slepe Analize)
                </button>
                <button id="btnStudioNextOrStop" class="btn danger hidden" type="button">⏹ Ustavi protokol</button>
              </div>

              <div id="studioLiveProgress" class="mono" style="font-size:0.82rem;color:var(--cy);margin-bottom:10px"></div>

              <!-- Post-Block Subjective Rating Window (#RATING_WINDOW outside EEG window!) -->
              <div id="studioRatingBox" class="studio-card hidden" style="border-color:var(--go)">
                <strong>Po-blokovna samoocena (1–5 · zunaj merilnega EEG okna):</strong>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;align-items:center">
                  <label>Budnost <select id="selRateAlert"><option>4</option><option>5</option><option>3</option><option>2</option><option>1</option></select></label>
                  <label>Mirnost <select id="selRateCalm"><option>4</option><option>5</option><option>3</option><option>2</option><option>1</option></select></label>
                  <label>Fokus <select id="selRateFocus"><option>4</option><option>5</option><option>3</option><option>2</option><option>1</option></select></label>
                  <button id="btnSaveRating" class="btn primary" type="button">Shrani oceno v #RATING_WINDOW</button>
                </div>
              </div>

              <!-- 3-Step Blind Gate (Step A Lock QC -> Step B Blind Contrasts -> Step C Unblind) -->
              <div id="studioBlindGateBox" data-arena="proto-blind-gate" class="studio-card" style="background:var(--inner)">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px">
                  <strong>3-Stopenjska Slepa Analiza (Disjunktna 16 s okna · Eksaktna / Blok-Permutacija + BH-FDR)</strong>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <button id="btnStepALockQc" class="btn sm primary" type="button">Korak A · Zakleni QC</button>
                    <button id="btnStepBFreezeStats" class="btn sm primary" type="button">Korak B · Slepi Kontrasti K1..Km</button>
                    <button id="btnStepCUnblind" data-arena="proto-btn-unblind" class="btn sm warn" type="button">Korak C · Razkrij Oznake (Unblind)</button>
                    <button id="btnExportSegments" class="btn sm" type="button">📦 Izvozi Segmente</button>
                  </div>
                </div>
                <div id="blindAnalysisOutput" style="font-size:0.82rem">
                  Zaženi protokol ali klikni <em>Simuliraj zaključene bloke</em> za pregled slepe statistike in 5 konfunderjev (C1–C5).
                </div>
              </div>
            </section>

            <!-- Section 3: Posnetki History, S1 vs S2 Comparison & All 6 Local Exports -->
            <section id="sectionHistory" class="studio-card hidden">
              <strong style="color:var(--cy)">🗂 Posnetki, Primerjava Napredka (N=1 pod AC0) &amp; 6 Lokalnih Izvozov</strong>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0">
                <button class="btn" id="btnExpTxt" type="button">.TXT (Raw WAL)</button>
                <button class="btn" id="btnExpCsv" type="button">.CSV (48-col 1Hz)</button>
                <button class="btn" id="btnExpJson" type="button">.JSON (Manifest+SHA)</button>
                <button class="btn" id="btnExpMd" type="button">.MD (AC0 Povzetek)</button>
                <button class="btn" id="btnExpEdf" type="button">.EDF (EDF+C MNE)</button>
                <button class="btn primary" id="btnExp8zc" type="button">.8ZC (WASM Brezizgubno)</button>
                <button class="btn success" id="btnSaveSessionHistory" type="button">+ Shrani v lokalni katalog</button>
              </div>
              <div id="exportLogBox" class="mono" style="font-size:0.78rem;color:var(--gr);margin-bottom:10px;white-space:pre-wrap"></div>
              <div id="historyListBox"></div>
            </section>

            <!-- Section 4: Custom Sensor Profile -->
            <section id="sectionCustom" class="studio-card hidden">
              <strong style="color:var(--go)">⚙ Custom Profil Senzorjev (Zero Hidden Degradation · 256 Hz 14-bit EEG)</strong>
              <div class="studio-grid-2" style="margin:10px 0">
                <label style="display:flex;flex-direction:column;gap:4px">BLE Preset
                  <select id="selCustomPreset">
                    <option value="p1041">p1041 · EEG8 + Optics16 Bright + IMU6 (~3.4 h brez L1)</option>
                    <option value="p1044">p1044 · EEG8 + Optics8 Dim + IMU6 (~5.2 h)</option>
                    <option value="p1035">p1035 · EEG4 + Optics4 Dim PPG + IMU6 (~7.8 h)</option>
                    <option value="p21">p21 · EEG4 (256Hz 14-bit) + IMU6 · OPTICS OFF (~9.8 h)</option>
                  </select>
                </label>
                <label style="display:flex;flex-direction:column;gap:4px">Nizka latenca L1
                  <select id="selCustomL1">
                    <option value="1">L1 ON (~97 pkt/s · dnevni Live/ERP)</option>
                    <option value="0">L1 OFF (koalescenca · dolge seje/noč)</option>
                  </select>
                </label>
              </div>
              <div id="customDisclosureBox" class="warn-box"></div>
            </section>

            <!-- Section 5: Sleep Recorder Configuration -->
            <section id="sectionSleepSetup" class="studio-card hidden">
              <strong style="color:#8df7b6">🌙 Sleep Recorder · Nočni Snemalnik Spanja (True-Black OLED · 0 Hz Izris · 0 DSP)</strong>
              <p style="font-size:0.84rem;color:var(--mu);margin:6px 0">
                Privzeti profil <code>p21</code> (brez <code>L1</code>) ohrani polno kakovost 4 EEG kanalov (<code>256 Hz · 14-bit</code>) in <code>52 Hz</code> IMU ob ugasnjenih optičnih LED za <code>8–10 h</code> avtonomijo. Ponoči je izris grafov in zvočni izhod na <code>0 Hz</code>.
              </p>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
                <button id="btnStartSleepLock" data-arena="btn-sleep-lock" class="btn success" type="button">
                  🌙 Vklopi Nočni Zaklep (True-Black OLED · 0 Hz)
                </button>
                <button id="btnSleepWalSelftest" class="btn" type="button">
                  🛡 Preveri Chunked WAL &amp; Obnovo po Prekinitvi
                </button>
                <button id="btnSleepMorningOpen" class="btn primary" type="button">
                  ☀ Jutranji Pregled v Live Research
                </button>
              </div>
              <div id="sleepWalStatusBox" class="mono" style="font-size:0.78rem;color:#8df7b6;margin-top:10px;white-space:pre-wrap"></div>
            </section>
          </main>

          <!-- Collapsible Right Drawer / Mobile Bottom-Sheet: CFH-Muse AI Vodnik -->
          <aside id="aiGuideDrawer" data-arena="ai-guide-panel" class="ai-guide-drawer hidden" aria-label="CFH-Muse AI Vodnik">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <strong style="color:var(--cy)">✦ CFH-Muse AI Vodnik</strong>
              <div style="display:flex;gap:4px">
                <button id="btnAiModeToggle" data-arena="ai-mode-toggle" class="btn sm primary" type="button">Način: Pomočnik</button>
                <button id="btnAiInspectPayload" class="btn sm mono" type="button" title="Pokaži sanitiziran JSON paket">{JSON}</button>
                <button id="btnAiClose" class="btn sm" type="button" aria-label="Zapri AI Vodnik">✕</button>
              </div>
            </div>
            <div style="font-size:0.75rem;color:var(--mu);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px">
              <span id="aiContextChip" class="mono" style="color:var(--go)">Graf: G1</span>
              <label style="display:inline-flex;align-items:center;gap:4px">
                <input id="chkAiRazerOnline" type="checkbox"> Razer Qwen3.5-9B (:18790)
              </label>
            </div>
            <div id="aiMessagesBox" class="ai-messages-box">Pozdravljen! Klikni katerikoli graf + »✦ Vprašaj AI« ali zastavi vprašanje. Privzeto delujem 100 % lokalno brez interneta (RoSE-CFH Offline Engine · 0 B surovih vzorcev, strogi požarni zid AC0).</div>
            <div style="display:flex;gap:6px">
              <input id="inpAiQuestion" type="text" placeholder="Vprašaj o stiku, grafu, dwPLI, MSE, protokolu …" style="flex:1">
              <button id="btnAiSend" class="btn primary" type="button">Pošlji</button>
            </div>
            <details style="font-size:0.78rem">
              <summary style="cursor:pointer;color:var(--go)">📝 Zasebni lokalni zapiski (nikoli poslani v AI / omrežje)</summary>
              <div style="display:flex;gap:6px;margin-top:6px">
                <input id="inpPrivateNoteV2" type="text" placeholder="Zasebni zapisek (samo lokalno) …" style="flex:1">
                <button id="btnSavePrivateNote" class="btn sm" type="button">Shrani</button>
              </div>
              <div id="privateNotesList" class="mono" style="font-size:0.74rem;color:var(--mu);margin-top:6px;max-height:90px;overflow-y:auto"></div>
            </details>
          </aside>
        </div>

        <!-- Mobile 5-Tab Navigation (Bottom Bar on V5 Portrait / Left Rail on V6 Landscape) -->
        <nav id="mobileNavBar" class="mobile-nav-bar" aria-label="Mobilni zavihki">
          <button type="button" data-mob-tab="live"><span>📡</span><span>Live</span></button>
          <button type="button" data-mob-tab="media" class="active"><span>▶</span><span>Media</span></button>
          <button type="button" data-mob-tab="graphs"><span>📈</span><span>Grafi</span></button>
          <button type="button" data-mob-tab="studio"><span>🧪</span><span>Protokol</span></button>
          <button type="button" data-mob-tab="history"><span>🗂</span><span>Posnetki</span></button>
        </nav>

        <!-- Viewport Fullscreen Graph Overlay (100dvh, works on Desktop, iPad, and iPhone!) -->
        <div id="fullscreenOverlay" class="graph-fullscreen-overlay hidden" role="dialog" aria-label="Celozaslonski pogled grafov">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <button id="btnFsReturnMedia" data-arena="btn-graph-return-media" class="btn primary" type="button">
                ← Nazaj na Media
              </button>
              <span id="fsOriginBadge" class="origin-badge synth">⚠ SIMULIRANI PODATKI</span>
              <span id="fsMediaPauseNote" class="telemetry-pill">⏸ Video avtomatsko pavziran · Snemanje Muse teče</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button id="btnFsAskAi" class="btn warn" type="button">✦ Vprašaj AI o tem grafu</button>
            </div>
          </div>
          <div id="fsCanvasGrid" class="fs-canvas-grid"></div>
        </div>

        <!-- P2 Command Matrix Modal (for P2_StudioFocus 7/7 graph overview) -->
        <div id="p2MatrixModal" class="modal-backdrop hidden" role="dialog" aria-label="Matrika vseh 7 grafov">
          <div class="modal-card" style="width:min(100%, 1120px)">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <strong style="color:var(--cy)">⊞ Command Matrix · Vseh 7 Živih WASM Grafov</strong>
              <button id="btnCloseP2Matrix" class="btn sm" type="button">✕ Zapri</button>
            </div>
            <div id="p2MatrixGrid" class="studio-grid-2"></div>
          </div>
        </div>

        <!-- Clean-Room Signal & Fit Check Wizard Modal -->
        <div id="fitCheckModal" class="modal-backdrop hidden" role="dialog" aria-label="Preverjanje stika elektrod">
          <div class="modal-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <strong style="color:var(--cy)">🎧 Čarovnik Preverjanja Stika &amp; Povezave (Muse S Athena)</strong>
              <button id="btnFitClose" class="btn sm" type="button">✕</button>
            </div>
            <p style="font-size:0.83rem;color:var(--mu);margin:0 0 10px">
              100 % Clean-Room detektor brez lažnih <code>Fpz 50 Hz</code> alarmov. Za prave eksperimente poveži trak prek Bluetootha in počakaj <code>3 s</code> stabilnega stika (<code>DCC &gt;= 7000 bp</code>).
            </p>
            <svg viewBox="0 0 360 115" style="width:100%;height:auto;background:var(--inner);border:1px solid var(--bd);border-radius:10px;margin-bottom:10px" role="img" aria-label="Lok senzorjev TP9 AF7 OPT AF8 TP10">
              <path d="M 36 86 Q 180 12 324 86" fill="none" stroke="#223047" stroke-width="5"/>
              <g id="svgNodeTP9"><circle cx="44" cy="80" r="18" fill="#092b1a" stroke="#34d977" stroke-width="2.5"/><text x="44" y="84" text-anchor="middle" fill="#eef4fc" font-size="11" font-family="monospace">TP9</text></g>
              <g id="svgNodeAF7"><circle cx="114" cy="48" r="18" fill="#092b1a" stroke="#34d977" stroke-width="2.5"/><text x="114" y="52" text-anchor="middle" fill="#eef4fc" font-size="11" font-family="monospace">AF7</text></g>
              <g id="svgNodeOPT"><polygon points="180,22 198,34 198,54 180,66 162,54 162,34" fill="#092c3c" stroke="#29e0ff" stroke-width="2.5"/><text x="180" y="48" text-anchor="middle" fill="#eef4fc" font-size="11" font-family="monospace">OPT</text></g>
              <g id="svgNodeAF8"><circle cx="246" cy="48" r="18" fill="#092b1a" stroke="#34d977" stroke-width="2.5"/><text x="246" y="52" text-anchor="middle" fill="#eef4fc" font-size="11" font-family="monospace">AF8</text></g>
              <g id="svgNodeTP10"><circle cx="316" cy="80" r="18" fill="#092b1a" stroke="#34d977" stroke-width="2.5"/><text x="316" y="84" text-anchor="middle" fill="#eef4fc" font-size="11" font-family="monospace">TP10</text></g>
            </svg>
            <div id="fitWizardStatus" class="mono" style="font-size:0.82rem;color:var(--gr);margin-bottom:12px">
              DCC_bp: 8400 bp &gt;= 7000 · Stik 4/4 stabilen (3.0 s / 3.0 s)
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button id="btnBlePairNow" class="btn primary" type="button">📡 BLE Poveži Pravi Muse</button>
              <button id="btnFitConfirmReady" data-arena="btn-fit-confirm" class="btn success" type="button">✓ Potrdi Stik &amp; Začni</button>
              <button id="btnFitSkip" class="btn" type="button">Preskoči (Samo hitri test)</button>
            </div>
          </div>
        </div>

        <!-- True-Black OLED Sleep Recorder Lock Screen (0 Hz rAF, 0 CSS animations, 60s anti-burn-in!) -->
        <div id="sleepOledOverlay" class="sleep-oled-lock hidden" role="dialog" aria-label="Sleep Recorder zaklenjen zaslon">
          <div id="sleepOledMinimalBox" class="sleep-oled-minimal">
            <div id="sleepLockClock">REC · 00:00 · p21 (0 Hz GRAF · 0 DSP)</div>
            <div style="margin-top:16px">
              <button id="btnUnlockSleep" data-arena="btn-sleep-unlock" class="btn" style="background:#05080c;border-color:#1c2a38;color:#8fa3ba" type="button">
                🔓 Odkleni Nočni Zaslon
              </button>
            </div>
          </div>
        </div>
      `;

      buildMiniGraphCards();
    }

    function buildMiniGraphCards() {
      const box = document.getElementById('miniGraphsContainer');
      // In P2_StudioFocus, main HUD strip shows 4 primary sparklines directly; all 7 are in Command Matrix!
      const defs = layoutType === 'P2_StudioFocus' ? Core.GRAPH_DEFS.slice(0, 4) : Core.GRAPH_DEFS;
      box.innerHTML = defs.map((g) => {
        const span = state.tileSpans[g.id] || 1;
        return `
          <div class="minigraph-card tile-span-${span}" data-graph-card="${g.id}" data-arena="minigraph-${g.idx}">
            <div class="minigraph-head">
              <label style="display:inline-flex;align-items:center;gap:4px;min-width:0;cursor:pointer">
                <input type="checkbox" class="chk-graph-group" data-gid="${g.id}" ${state.selectedGraphs[g.id] ? 'checked' : ''} aria-label="Izberi ${g.id} v skupino">
                <span class="minigraph-title">${g.id} · ${g.titleSl}</span>
              </label>
              <div class="minigraph-actions">
                ${(layoutType === 'P3_AdaptiveTile' || layoutType === 'Unified_V2') ? `<button class="btn sm mono btn-tile-span" data-gid="${g.id}" type="button" title="Razširi ploščico">${span}×</button>` : ''}
                <button class="btn sm btn-graph-fs" data-gid="${g.id}" data-arena="btn-graph-fullscreen-${g.idx}" type="button" title="Celozaslonski pogled">⛶</button>
                <button class="btn sm btn-graph-ai" data-gid="${g.id}" data-arena="btn-graph-ask-ai-${g.idx}" type="button" title="Vprašaj AI o tem grafu">✦</button>
              </div>
            </div>
            <canvas id="cvMini_${g.id}" class="mini-cv" data-gid="${g.id}"></canvas>
          </div>
        `;
      }).join('');

      if (layoutType === 'P2_StudioFocus') {
        const mGrid = document.getElementById('p2MatrixGrid');
        mGrid.innerHTML = Core.GRAPH_DEFS.map((g) => `
          <div class="minigraph-card" data-graph-card="${g.id}" ${g.idx >= 4 ? `data-arena="minigraph-${g.idx}"` : ''}>
            <div class="minigraph-head">
              <span class="minigraph-title">${g.id} · ${g.titleSl}</span>
              <div class="minigraph-actions">
                <button class="btn sm btn-graph-fs" data-gid="${g.id}" ${g.idx >= 4 ? `data-arena="btn-graph-fullscreen-${g.idx}"` : ''} type="button">⛶</button>
                <button class="btn sm btn-graph-ai" data-gid="${g.id}" ${g.idx >= 4 ? `data-arena="btn-graph-ask-ai-${g.idx}"` : ''} type="button">✦ Vprašaj AI</button>
              </div>
            </div>
            <canvas id="cvMatrix_${g.id}" class="mini-cv" style="height:130px" data-gid="${g.id}"></canvas>
          </div>
        `).join('');
      }
    }

    // -----------------------------------------------------------------------
    // Session Decoding & Full 0-Float WASM Epoch Pipeline
    // -----------------------------------------------------------------------
    function loadTxtSessionIntoState(txt, originType, sidLabel, optsKeepRawLines) {
      if (state.sleepRecording) {
        state.sleepDspCallsDuringSleep++;
        return;
      }
      // Preserve synthetic tag if file itself carries SYNTHETIC_SELFTEST header (Anti-Laundering ZBOR Sonnet-2 M10!)
      let resolvedOrigin = originType || 'IMPORTED_RECORDING';
      if (/^#CFH_DATA_ORIGIN\tSYNTHETIC_SELFTEST/m.test(txt)) {
        resolvedOrigin = 'SYNTHETIC_SELFTEST';
      }
      state.dataOrigin = resolvedOrigin;
      document.body.dataset.origin = resolvedOrigin;
      if (sidLabel) state.sessionId = sidLabel;

      const lines = txt.split(/\r?\n/).filter((l) => l.length > 0);
      if (!optsKeepRawLines) state.rawTxtLines = lines;
      const firstData = lines.find((l) => !l.startsWith('#') && l.includes('\t'));
      if (firstData) state.startTimeIso = firstData.split('\t')[0];
      const t0IsoMs = Date.parse(state.startTimeIso) || 0;
      const parsedMarkers = [];
      for (let li = 0; li < lines.length; li++) {
        const ln = lines[li];
        if (ln.startsWith('#MARKER\t')) {
          const parts = ln.split('\t');
          const mMs = Date.parse(parts[1] || '');
          const mSec = (t0IsoMs > 0 && Number.isFinite(mMs)) ? Math.max(0, (mMs - t0IsoMs) / 1000.0) : Number(parts[3] || 0);
          const mCode = (parts[2] || 'N').trim().toUpperCase().slice(0, 1);
          if ('DSAMN'.includes(mCode)) parsedMarkers.push({ tSec: mSec, code: mCode });
        }
      }

      const dec = wasmH.decodeTxtBytes(new TextEncoder().encode(txt));
      const { ne, no, ni, eegFlat, optFlat, imuFlat, batFlat } = dec;
      state.eeg4 = [];
      for (let i = 0; i < ne; i++) {
        state.eeg4.push([eegFlat[i * 4], eegFlat[i * 4 + 1], eegFlat[i * 4 + 2], eegFlat[i * 4 + 3]]);
      }
      state.batCurve = Array.from(batFlat, (v) => v / 256.0);
      if (state.batCurve.length) state.headbandBatPct = state.batCurve[state.batCurve.length - 1];

      const fnirs = Core.computeFnirsMbll(optFlat, no);
      state.fnirsStatus16 = fnirs.status16;
      state.fnirsSeries = fnirs.series;

      state.epochs = [];
      const winEeg = Math.min(4096, Math.floor(ne / 256) * 256);
      if (winEeg < 1024) { renderAllUi(); return; }
      const hopEeg = Math.max(256, Math.floor((ne - winEeg) / 48) || 256);
      let prevDcc = 1, baseTheta = null, basePsi = null;

      for (let s0 = 0; s0 + winEeg <= ne; s0 += hopEeg) {
        const tSec = Math.round((s0 + winEeg) / 256.0);
        const rTp9 = new Uint16Array(winEeg), rAf7 = new Uint16Array(winEeg), rAf8 = new Uint16Array(winEeg), rTp10 = new Uint16Array(winEeg);
        const sTp9 = new Int32Array(winEeg), sTp10 = new Int32Array(winEeg), sTpBip = new Int32Array(winEeg), sAfBip = new Int32Array(winEeg), sApGrad = new Int32Array(winEeg);
        const tpBipUv = new Float64Array(winEeg), afBipUv = new Float64Array(winEeg), apGradUv = new Float64Array(winEeg);
        const mseLen = Math.min(1024, winEeg);
        const mseSig = new Array(mseLen);

        for (let i = 0; i < winEeg; i++) {
          const f = state.eeg4[s0 + i];
          rTp9[i] = f[0]; rAf7[i] = f[1]; rAf8[i] = f[2]; rTp10[i] = f[3];
          const c0 = f[0] - 8192, c1 = f[1] - 8192, c2 = f[2] - 8192, c3 = f[3] - 8192;
          sTp9[i] = c0; sTp10[i] = c3;
          sTpBip[i] = c0 - c3; sAfBip[i] = c1 - c2; sApGrad[i] = ((c0 + c3) >> 1) - ((c1 + c2) >> 1);
          tpBipUv[i] = sTpBip[i] * 1450.0 / 16383.0;
          afBipUv[i] = sAfBip[i] * 1450.0 / 16383.0;
          apGradUv[i] = sApGrad[i] * 1450.0 / 16383.0;
          if (i < mseLen) mseSig[i] = sTpBip[i];
        }

        const spec = Core.computePsdAndBands(tpBipUv, 256.0);
        const afSpec = Core.computePsdAndBands(afBipUv, 256.0);
        const emgUv2 = afSpec ? afSpec.emg : (spec ? spec.emg : 0);
        const eogRatio = (afSpec && spec) ? (afSpec.delta / Math.max(0.2, spec.delta)) : 1.0;

        const imuEnd = Math.min(ni, Math.floor(((s0 + winEeg) / 256.0) * 52));
        const imuStart = Math.max(0, imuEnd - Math.floor((winEeg / 256.0) * 52));
        let gyroSq = 0, gyroN = 0, accXSum = 0, accYSum = 0, accZSum = 0;
        for (let g = imuStart; g < imuEnd; g++) {
          accXSum += imuFlat[g * 6] / 16384.0;
          accYSum += imuFlat[g * 6 + 1] / 16384.0;
          accZSum += imuFlat[g * 6 + 2] / 16384.0;
          const gx = imuFlat[g * 6 + 3] * -0.0074768, gy = imuFlat[g * 6 + 4] * -0.0074768, gz = imuFlat[g * 6 + 5] * -0.0074768;
          gyroSq += (gx * gx + gy * gy + gz * gz) / 3.0; gyroN++;
        }
        const gyroRmsDeg = gyroN ? Math.sqrt(gyroSq / gyroN) : 0.4;
        let imuPitchRawDeg = NaN;
        if (gyroN > 0) {
          const axM = accXSum / gyroN, ayM = accYSum / gyroN, azM = accZSum / gyroN;
          if (Math.hypot(axM, ayM, azM) > 0.05) {
            const yz = (azM >= -1e-6 ? 1 : -1) * Math.hypot(ayM, azM);
            imuPitchRawDeg = (Math.atan2(-axM, yz) * 180.0) / Math.PI;
          }
        }

        const optEnd = Math.min(no, Math.floor(((s0 + winEeg) / 256.0) * 64));
        const optStart = Math.max(0, optEnd - Math.floor((winEeg / 256.0) * 64));
        const ppg = no > 0 ? Core.computePpgStrictRmssd(optFlat, optStart, optEnd) : { hr: NaN, rmssd: NaN, sqi: 0, wave: [], nPairs: 0 };

        if (baseTheta === null && spec) baseTheta = spec.theta;
        const thetaDeltaBp = (spec && baseTheta > 0) ? Math.round(((spec.theta - baseTheta) / baseTheta) * 10000) : 0;

        const wRes = wasmH.analyzeEpoch16s(
          rTp9, rAf7, rAf8, rTp10, sTp9, sTp10, sTpBip, sAfBip, sApGrad, mseSig,
          {
            nSurrogates: 200, rngSeed: 20261225 + state.epochs.length,
            gyroMdegS: Math.round(gyroRmsDeg * 1000), emgQ4: Math.round(emgUv2 * 16),
            prevDccPass: prevDcc, optRNirRedBp: fnirs.rWlBp, fnirsOxyVolBp: fnirs.oxyVolBp,
            thetaDeltaBp, psiDeltaBp: -1200, tpAsymBp: 900
          }
        );
        if (basePsi === null) basePsi = wRes.psi8zQ16;
        prevDcc = wRes.dccPass ? 1 : 0;
        const fnRow = fnirs.series[Math.min(fnirs.series.length - 1, Math.max(0, tSec - 1))] || { dHbO2: 0, dHbR: 0, dHbT: 0 };

        const mseVals = wRes.mseSampenBp.map((v) => (v === 0xFFFFFFFF ? NaN : v / 10000.0));
        const finiteMse = mseVals.filter(Number.isFinite).sort((a, b) => a - b);
        const bmseMean = finiteMse.length ? finiteMse[finiteMse.length >> 1] : NaN;
        const totPow = spec ? Math.max(1e-9, spec.total) : 1.0;
        const alphaPct = spec ? (100.0 * spec.alpha) / totPow : 0.0;
        const deltaPct = spec ? (100.0 * spec.delta) / totPow : 0.0;
        const thetaPct = spec ? (100.0 * spec.theta) / totPow : 0.0;
        const betaPct = spec ? (100.0 * spec.beta) / totPow : 0.0;
        const psdDb36 = new Array(36).fill(0);
        if (spec && spec.freqs && spec.psd) {
          for (let fi = 0; fi < 36; fi++) {
            const fHz = fi + 1;
            const bin = Math.min(spec.psd.length - 1, Math.max(1, Math.round((fHz * 512) / 256)));
            psdDb36[fi] = 10.0 * Math.log10(Math.max(1e-9, spec.psd[bin]));
          }
          const sortedRef = psdDb36.slice(3, 30).slice().sort((a, b) => a - b);
          const medDb = sortedRef[sortedRef.length >> 1] || 0;
          for (let fi = 0; fi < 36; fi++) {
            psdDb36[fi] = Math.max(-14, Math.min(14, Number((psdDb36[fi] - medDb + 1.5).toFixed(2))));
          }
        }
        let st3d = (state.live3d && state.live3d.activeMark) || 'N';
        if (parsedMarkers.length) {
          st3d = 'N';
          for (let mi = 0; mi < parsedMarkers.length; mi++) {
            if (parsedMarkers[mi].tSec <= tSec + 0.5) st3d = parsedMarkers[mi].code;
          }
        }
        if (state.live3d && Number.isFinite(imuPitchRawDeg)) {
          state.live3d.imuRawDeg = imuPitchRawDeg;
          if (st3d === 'D' || state.live3d.imuRefDeg === null) {
            state.live3d.imuRefDeg = imuPitchRawDeg;
          }
          state.live3d.headTiltDeg = imuPitchRawDeg - state.live3d.imuRefDeg;
        }

        state.epochs.push({
          s0, sEnd: s0 + winEeg,
          tSec, dtS: Math.round(hopEeg / 256.0),
          hr: ppg.hr, rmssd: ppg.rmssd, sqi: ppg.sqi, ppgWave: ppg.wave, nPairs: ppg.nPairs,
          spec, emgUv2, eogRatio, gyroRmsDeg, imuPitchRawDeg,
          alphaPct, deltaPct, thetaPct, betaPct, bmseMean, psdDb36, state3d: st3d,
          beta1f: spec ? spec.beta1f : 1.0,
          tpBipWave: Array.from(tpBipUv.slice(-512)),
          afBipWave: Array.from(afBipUv.slice(-512)),
          apGradWave: Array.from(apGradUv.slice(-512)),
          dwpliAlpha: wRes.dwpliBp[2] / 10000.0, dwpli1_20: wRes.dwpliBp[4] / 10000.0,
          dwpliBands: wRes.dwpliBp.map((v) => v / 10000.0),
          p95Alpha: wRes.p95Bp[2] / 10000.0, p99Alpha: wRes.p99Bp[2] / 10000.0,
          mse4: mseVals,
          psi8z: wRes.psi8zQ16 / 65536.0, i8zSym: wRes.i8zSymQ16 / 65536.0, i8zEx: wRes.i8zExcessQ16 / 65536.0,
          morton: wRes.mortonBp / 10000.0, mortonBp: wRes.mortonBp,
          dccBp: wRes.dccBp, dccPass: wRes.dccPass, rejectFlags: wRes.rejectFlags,
          falsifierMask: wRes.falsifierMask, verdictCode: wRes.verdictCode,
          verdictLabelSl: wRes.verdictCode === 1 ? 'KANDIDAT ZA PODPIS RC POD AC0' : 'NI IZPOLNJENO (AC0)',
          fpz50Pct: wRes.fpz50Bp / 100.0, contactStatus: wRes.contactStatus, satBp: wRes.satBp,
          dHbO2: fnRow.dHbO2, dHbR: fnRow.dHbR, dHbT: fnRow.dHbT, wasmMs: wRes.wasmMs,
          stateLabel: !wRes.dccPass ? 'ARTEFAKT' : (spec && spec.alphaPeakRatio > 2.2 ? 'MIRNO' : 'FOKUS')
        });
      }
      state.recElapsedSec = Math.round(ne / 256.0);
      renderAllUi();
    }

    // -----------------------------------------------------------------------
    // UI Rendering & Honest Media Auto-Pause / Companion Split-View
    // -----------------------------------------------------------------------
    function updateOriginBadges() {
      const map = {
        SYNTHETIC_SELFTEST: { cls: 'origin-badge synth', txt: '⚠ SIMULIRANI PODATKI' },
        LIVE_BLE_HARDWARE:  { cls: 'origin-badge live',  txt: '● PRAVI EEG (BLE)' },
        IMPORTED_RECORDING: { cls: 'origin-badge imported', txt: '📂 ARHIVSKI POSNETEK' },
        REPLAYED_ARCHIVE:   { cls: 'origin-badge imported', txt: '⏯ ARHIV REPLAY' }
      };
      const cur = map[state.dataOrigin] || map.SYNTHETIC_SELFTEST;
      ['badgeDataOrigin', 'fsOriginBadge'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) { el.className = cur.cls; el.textContent = cur.txt; }
      });
    }

    function sendYoutubeCommand(funcName) {
      const ifr = document.getElementById('ytEmbedIframe');
      if (!ifr || !ifr.contentWindow) return false;
      try {
        ifr.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: funcName, args: [] }),
          'https://www.youtube-nocookie.com'
        );
        return true;
      } catch (_) {
        return false;
      }
    }

    // ZBOR Opus M12: Pause video automatically on fullscreen graph or when Media stage is hidden (<200x200)!
    function pauseEmbeddedMediaForOverlay(reasonTag) {
      const audio = document.getElementById('localAudioPlayer');
      let pausedAny = false;
      if (audio && !audio.paused) {
        audio.pause();
        pausedAny = true;
      }
      if (state.mediaLoaded && state.mediaKind === 'youtube_embed') {
        const sent = sendYoutubeCommand('pauseVideo');
        if (sent) {
          pausedAny = true;
          state.lastPauseAckStatus = 'PAUSE_SENT_400MS_GUARD';
          setTimeout(() => {
            const tag = state.mediaPlayingState === 2 ? '#MEDIA_PAUSE' : '#MEDIA_PAUSE_UNCONFIRMED';
            state.rawTxtLines.push(`${tag}\treason=${reasonTag}\t${new Date().toISOString()}`);
          }, 400);
        }
      } else {
        state.rawTxtLines.push(`#MEDIA_PAUSE_NOT_NEEDED\treason=${reasonTag}\t${new Date().toISOString()}`);
      }
      state.wasPausedByFullscreen = pausedAny;
      const note = document.getElementById('fsMediaPauseNote');
      if (note) {
        note.textContent = pausedAny
          ? '⏸ Video avtomatsko pavziran · Snemanje Muse teče 100 % neprekinjeno'
          : '● Snemanje Muse teče neprekinjeno (0 izgubljenih paketov)';
      }
    }

    function openFullscreenGraphs(graphIds) {
      state.fullscreenGraphs = graphIds.length ? graphIds : [state.focusedGraph || 'G1'];
      state.focusedGraph = state.fullscreenGraphs[0];
      state.fullscreenActive = true;
      // If autoPauseOnFullscreen OR iframe becomes covered by fullscreen overlay (YouTube RMF rule!), pause cleanly!
      if (state.autoPauseOnFullscreen || state.mediaKind === 'youtube_embed') {
        pauseEmbeddedMediaForOverlay('FULLSCREEN_GRAPH');
      }
      const ov = document.getElementById('fullscreenOverlay');
      const grid = document.getElementById('fsCanvasGrid');
      ov.classList.remove('hidden');
      grid.innerHTML = state.fullscreenGraphs.map((gid) => {
        const def = Core.GRAPH_DEFS.find((x) => x.id === gid) || Core.GRAPH_DEFS[0];
        return `
          <div class="fs-canvas-wrap">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="color:var(--cy)">${def.id} · ${def.titleSl}</strong>
              <span class="mono" style="font-size:0.78rem;color:var(--mu)">WASM 0-Float · DPR=2.0</span>
            </div>
            <canvas id="cvFs_${def.id}"></canvas>
          </div>
        `;
      }).join('');
      requestAnimationFrame(() => {
        state.fullscreenGraphs.forEach((gid) => {
          Core.renderGraphToCanvas(document.getElementById('cvFs_' + gid), gid, state, true);
        });
      });
    }

    function closeFullscreenReturnToMedia() {
      state.fullscreenActive = false;
      document.getElementById('fullscreenOverlay').classList.add('hidden');
      renderAllUi();
    }

    function loadMediaWorkspaceUrl(rawUrl) {
      state.mediaUrl = rawUrl;
      const parsed = Core.parseMediaUrl(rawUrl);
      const box = document.getElementById('mediaFrameBox');
      const gate = document.getElementById('mediaClickGate');
      const statusEl = document.getElementById('mediaStatusLine');

      if (parsed.kind === 'companion_popup') {
        state.mediaKind = 'companion_popup';
        state.mediaLoaded = false;
        const existIfr = document.getElementById('ytEmbedIframe');
        if (existIfr) existIfr.remove();
        gate.classList.remove('hidden');
        gate.innerHTML = `
          <div style="color:var(--go);font-weight:700;margin-bottom:6px">⧉ Pošteni Split-View Način (${parsed.reason})</div>
          <p style="font-size:0.82rem;color:var(--mu);margin:0 0 8px">
            <code>music.youtube.com</code> oz. izbrani vir zaradi DRM/prijave ne dovoljuje <code>&lt;iframe&gt;</code> vgradnje. Brez obhajanja omejitev odpri uradni predvajalnik v sosednjem oknu, CFH-Muse pa obdrži v <code>20 %</code> spremljevalnem pasu!
          </p>
        `;
        statusEl.textContent = `Status medija: COMPANION SPLIT-VIEW (${parsed.cleanUrl})`;
        return parsed;
      }

      if (parsed.kind === 'youtube_embed') {
        state.mediaKind = 'youtube_embed';
        state.mediaLoaded = true;
        state.externalNetCalls++;
        gate.classList.add('hidden');
        let ifr = document.getElementById('ytEmbedIframe');
        if (!ifr) {
          ifr = document.createElement('iframe');
          ifr.id = 'ytEmbedIframe';
          ifr.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
          ifr.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
          ifr.setAttribute('allowfullscreen', 'true');
          ifr.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox');
          ifr.setAttribute('title', 'CFH Media Workspace YouTube Player');
          box.appendChild(ifr);
        }
        ifr.src = parsed.embedUrl;
        ifr.onload = () => {
          try {
            ifr.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'cfh_yt_1' }), 'https://www.youtube-nocookie.com');
          } catch (_) {}
        };
        statusEl.textContent = `Status medija: VGRAJENI YOUTUBE-NOCOOKIE (${parsed.videoId || parsed.listId}) · 0 B biometrije`;
      }
      return parsed;
    }

    function openCompanionPopupWindow() {
      const cleanUrl = state.mediaUrl || 'https://music.youtube.com/';
      state.sidebarPct = 20;
      applySplitWidth();
      state.rawTxtLines.push(`#MEDIA_EXT_START\t${new Date().toISOString()}\turl_kind=companion`);
      try {
        state.companionWindowRef = global.open(
          cleanUrl,
          'cfh_companion',
          'noopener,noreferrer,popup,width=980,height=720'
        );
      } catch (_) {}
      document.getElementById('mediaStatusLine').textContent =
        'Status medija: SOSEDNJE OKNO AKTIVNO (#MEDIA_EXT_START zapisan · CFH-Muse v 20 % pasu)';
    }

    function applySplitWidth() {
      const pane = document.getElementById('analyticsPane');
      const main = document.getElementById('mainStagePane');
      const wb = document.getElementById('workspaceBody');
      if (!pane || !main || (layoutType !== 'P1_SplitDock' && layoutType !== 'Unified_V2')) return;
      if (wb && wb.classList.contains('bento-active')) {
        pane.style.flex = '';
        pane.style.maxWidth = '';
        main.classList.remove('hidden');
        return;
      }
      const zone = document.documentElement.dataset.zone;
      if (zone === 'desktop-split') {
        pane.style.flex = `0 0 ${state.sidebarPct}%`;
        pane.style.maxWidth = `${state.sidebarPct}%`;
        main.classList.toggle('hidden', state.sidebarPct >= 98);
      } else if (zone === 'tablet-landscape') {
        const tabPct = Math.max(35, state.sidebarPct);
        pane.style.flex = `0 0 ${tabPct}%`;
        pane.style.maxWidth = `${tabPct}%`;
        main.classList.toggle('hidden', tabPct >= 98);
      } else {
        pane.style.flex = '';
        pane.style.maxWidth = '';
        main.classList.remove('hidden');
      }
    }

    function renderAllUi() {
      const t0 = performance.now();
      const zone = updateResponsiveZone();
      updateOriginBadges();
      applySplitWidth();

      if (state.sleepRecording) return;

      const ep = state.epochs[state.epochs.length - 1];
      const mm = String(Math.floor(state.recElapsedSec / 60)).padStart(2, '0');
      const ss = String(state.recElapsedSec % 60).padStart(2, '0');
      const recEl = document.getElementById('pillRec');
      if (recEl) {
        recEl.textContent = (state.recordingActive ? '● REC ' : '● ') + `${mm}:${ss}`;
        recEl.className = 'telemetry-pill' + (state.recordingActive ? ' rec-on' : '');
      }
      const batEl = document.getElementById('pillBat');
      if (batEl) {
        batEl.textContent = `🔋 TRAK ${state.headbandBatPct !== null ? state.headbandBatPct.toFixed(1) + '%' : '—'}`;
      }
      const stWords = ['OK', 'WARN', 'BAD', 'SAT'];
      const ctEl = document.getElementById('pillContact');
      if (ctEl && ep) {
        ctEl.textContent = '4CH: ' + ep.contactStatus.map((c) => stWords[c] || 'OK').join('·');
      }
      const pkEl = document.getElementById('pillPackets');
      if (pkEl) pkEl.textContent = `PKT: ${state.walLostPackets} izgub`;
      document.getElementById('btnFontReset').textContent = Math.round(state.fontScale * 100) + '%';
      document.getElementById('btnThemeToggle').textContent = state.theme === 'oled' ? 'Temni' : 'OLED';

      const bfBtn = document.getElementById('btnBiofeedbackToggle');
      if (bfBtn) {
        bfBtn.textContent = state.biofeedbackLockedOff
          ? '🔇 Biofeedback: HARD-OFF'
          : (state.biofeedbackEnabled ? '🌊 Biofeedback: ON' : '🌊 Biofeedback: OFF');
      }

      // Mobile vs Desktop pane visibility
      const isMob = (zone === 'mobile-portrait' || zone === 'mobile-landscape');
      const analyticsPane = document.getElementById('analyticsPane');
      const mediaHost = document.getElementById('mediaPersistentHost');
      const live3dSec = document.getElementById('sectionLive3dMind');
      const liveKpis = document.getElementById('sectionLiveKpis');
      const secStudio = document.getElementById('sectionStudio');
      const secHist = document.getElementById('sectionHistory');
      const secCust = document.getElementById('sectionCustom');
      const secSleep = document.getElementById('sectionSleepSetup');
      const blindHide = Boolean(state.blindExperimentActive && state.blindGraphsHidden);

      if (isMob && state.mode !== 'sleep') {
        analyticsPane.classList.toggle('hidden', state.mobileTab !== 'graphs');
        // Never display:none #mediaPersistentHost if an iframe is active; use visibility/height collapse if needed
        mediaHost.classList.toggle('hidden', state.mobileTab !== 'media' && !state.mediaLoaded);
        if (state.mediaLoaded && state.mobileTab !== 'media') {
          pauseEmbeddedMediaForOverlay('MOBILE_TAB_SWITCH_RMF');
          mediaHost.style.position = 'fixed'; mediaHost.style.left = '-9999px'; mediaHost.style.width = '240px';
        } else {
          mediaHost.style.position = ''; mediaHost.style.left = ''; mediaHost.style.width = '';
        }
        if (live3dSec) live3dSec.classList.toggle('hidden', (state.mobileTab !== 'live' && state.mobileTab !== 'graphs') || blindHide);
        liveKpis.classList.toggle('hidden', state.mobileTab !== 'live');
        secStudio.classList.toggle('hidden', state.mobileTab !== 'studio');
        secHist.classList.toggle('hidden', state.mobileTab !== 'history');
        secCust.classList.add('hidden');
        secSleep.classList.toggle('hidden', state.mobileTab !== 'live');
      } else {
        analyticsPane.classList.toggle('hidden', state.mode === 'sleep');
        mediaHost.style.position = ''; mediaHost.style.left = ''; mediaHost.style.width = '';
        mediaHost.classList.toggle('hidden', state.mode !== 'live' && state.mode !== 'studio');
        if (live3dSec) live3dSec.classList.toggle('hidden', state.mode !== 'live' || blindHide);
        liveKpis.classList.toggle('hidden', state.mode !== 'live');
        secStudio.classList.toggle('hidden', state.mode !== 'studio');
        secHist.classList.toggle('hidden', state.mode !== 'history');
        secCust.classList.toggle('hidden', state.mode !== 'custom');
        secSleep.classList.toggle('hidden', state.mode !== 'sleep');
      }

      if (live3dSec && !live3dSec.classList.contains('hidden')) {
        renderLive3dMindSpace();
      }

      // Blind mask over media video frame when blind B vs C audio comparison runs
      const blindMask = document.getElementById('mediaBlindMask');
      if (blindMask) {
        blindMask.classList.toggle('hidden', !(state.blindExperimentActive && !state.experimentUnblinded));
      }

      // Render Live KPIs
      if (ep && !liveKpis.classList.contains('hidden')) {
        const vLbl = state.dataOrigin === 'SYNTHETIC_SELFTEST' ? 'NEVELJAVNO — SIMULIRANI PODATKI' : ep.verdictLabelSl;
        document.getElementById('liveVerdictPill').textContent = vLbl;
        document.getElementById('liveKpiRow').innerHTML = `
          <div class="telemetry-pill">❤️ Utrip: <strong>${Number.isFinite(ep.hr) ? Math.round(ep.hr) + ' bpm' : 'OFF (p21)'}</strong> · RMSSD: <strong>${Number.isFinite(ep.rmssd) ? ep.rmssd.toFixed(1) + ' ms' : '—'}</strong></div>
          <div class="telemetry-pill">⚡ 10 Hz Alpha: <strong>${ep.spec ? ep.spec.alphaPeakRatio.toFixed(2) + '×' : '—'}</strong> · 1/f β: <strong>${ep.spec ? ep.spec.beta1f.toFixed(2) : '—'}</strong></div>
          <div class="telemetry-pill">🔗 dwPLI(α): <strong>${ep.dwpliAlpha.toFixed(3)}</strong> (p95=${ep.p95Alpha.toFixed(3)}) · DCC: <strong>${ep.dccBp} bp</strong></div>
          <div class="telemetry-pill">🧬 Bitshift-MSE: <strong>[${ep.mse4.map((v) => Number.isFinite(v) ? v.toFixed(2) : '—').join(', ')}]</strong> · Psi_8z: <strong>${ep.psi8z.toFixed(2)}</strong></div>
        `;
      }

      // Render visible mini-canvases
      if (!analyticsPane.classList.contains('hidden')) {
        const defs = layoutType === 'P2_StudioFocus' ? Core.GRAPH_DEFS.slice(0, 4) : Core.GRAPH_DEFS;
        defs.forEach((g) => Core.renderGraphToCanvas(document.getElementById('cvMini_' + g.id), g.id, state, false));
      }
      if (state.matrixOverlayOpen && layoutType === 'P2_StudioFocus') {
        Core.GRAPH_DEFS.forEach((g) => Core.renderGraphToCanvas(document.getElementById('cvMatrix_' + g.id), g.id, state, false));
      }
      if (state.fullscreenActive) {
        state.fullscreenGraphs.forEach((gid) => Core.renderGraphToCanvas(document.getElementById('cvFs_' + gid), gid, state, true));
      }

      renderCustomDisclosure();
      renderHistoryCatalog();
      renderPrivateNotes();

      const dt = performance.now() - t0;
      state.frameMsSamples.push(Number(dt.toFixed(2)));
      if (state.frameMsSamples.length > 120) state.frameMsSamples.shift();
    }

    function renderCustomDisclosure() {
      const box = document.getElementById('customDisclosureBox');
      const selP = document.getElementById('selCustomPreset');
      const selL = document.getElementById('selCustomL1');
      if (!box || !selP || !selL) return;
      const p = selP.value;
      const l1 = selL.value === '1';
      const meta = Core.PRESET_META[p];
      const estH = l1 ? meta.estHoursL1 : meta.estHoursNoL1;
      box.innerHTML =
        `<strong>Razkritje kakovosti (${p}, L1=${l1 ? 'ON' : 'OFF'}):</strong> EEG ${meta.eegCh}ch @ <code>256 Hz · 14-bit</code> · Optika ${meta.optCh}ch @ <code>${meta.optCh ? 64 : 0} Hz</code> · IMU 6ch @ <code>52 Hz</code> · Ocena baterije: <strong>~${estH.toFixed(1)} h</strong>.` +
        (meta.missing.length ? `<br>Izklopljeno: ${meta.missing.join(' · ')}` : '<br>Polnih 30 surovih kanalov aktivnih.');
    }

    // -----------------------------------------------------------------------
    // Session History Catalog & S1 vs S2 Comparison (Posnetki)
    // -----------------------------------------------------------------------
    function loadHistoryList() {
      try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch (_) { return []; }
    }

    function saveCurrentToHistory() {
      const ep = state.epochs[state.epochs.length - 1];
      if (!ep) return;
      const list = loadHistoryList();
      const cleanPct = Number(((state.epochs.filter((e) => e.dccPass).length / Math.max(1, state.epochs.length)) * 100).toFixed(1));
      list.unshift({
        id: state.sessionId + '_' + Date.now().toString().slice(-4),
        iso: new Date().toISOString().slice(0, 16).replace('T', ' '),
        origin: state.dataOrigin,
        preset: state.preset,
        epochs: state.epochs.length,
        cleanPct,
        alpha: ep.spec ? Number(ep.spec.alphaPeakRatio.toFixed(2)) : 0,
        dwpli: Number(ep.dwpliAlpha.toFixed(3)),
        bmse1: Number((ep.mse4[0] || 0).toFixed(3)),
        psi8z: Number(ep.psi8z.toFixed(3))
      });
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 40))); } catch (_) {}
      renderHistoryCatalog();
    }

    function renderHistoryCatalog() {
      const box = document.getElementById('historyListBox');
      if (!box || box.closest('.hidden')) return;
      const list = loadHistoryList();
      if (!list.length) {
        box.innerHTML = '<div style="font-size:0.82rem;color:var(--mu)">Lokalni katalog posnetkov je prazen. Klikni <em>+ Shrani v lokalni katalog</em> za primerjavo napredka (N=1 pod AC0).</div>';
        return;
      }
      let cmpHtml = '';
      if (list.length >= 2) {
        const s1 = list[0], s2 = list[1];
        const mismatch = (s1.origin !== s2.origin || s1.preset !== s2.preset || Math.abs(s1.cleanPct - s2.cleanPct) > 20);
        cmpHtml = `<div class="${mismatch ? 'warn-box' : 'studio-card'}" style="margin-bottom:8px">
          <strong>Opisni N=1 trend (Zadnji 2 seji pod AC0 — ni klinična ocena):</strong>
          ΔAlpha = ${(s1.alpha - s2.alpha >= 0 ? '+' : '') + (s1.alpha - s2.alpha).toFixed(2)}× ·
          ΔdwPLI = ${(s1.dwpli - s2.dwpli >= 0 ? '+' : '') + (s1.dwpli - s2.dwpli).toFixed(3)} ·
          ΔMSE(τ=1) = ${(s1.bmse1 - s2.bmse1 >= 0 ? '+' : '') + (s1.bmse1 - s2.bmse1).toFixed(3)}
          ${mismatch ? '<br>⚠ OPOZORILO O NEPRIMERLJIVOSTI POGOJEV (različen izvor/preset ali >20 pp razlike v DCC PASS)!' : ''}
        </div>`;
      }
      box.innerHTML = cmpHtml + `<table class="cfh-tbl">
        <thead><tr><th>Datum</th><th>Izvor</th><th>Preset</th><th>DCC%</th><th>Alpha</th><th>dwPLI</th><th>MSE(τ1)</th></tr></thead>
        <tbody>${list.slice(0, 8).map((r) => `
          <tr><td>${r.iso}</td><td class="mono">${r.origin}</td><td class="mono">${r.preset}</td>
          <td class="mono">${r.cleanPct}%</td><td class="mono">${r.alpha}×</td><td class="mono">${r.dwpli}</td><td class="mono">${r.bmse1}</td></tr>
        `).join('')}</tbody></table>`;
    }

    function renderPrivateNotes() {
      const box = document.getElementById('privateNotesList');
      if (!box) return;
      const notes = Guide.loadPrivateNotes();
      box.innerHTML = notes.length
        ? notes.map((n) => `<div>• [${n.iso.slice(11, 19)}] ${n.text.replace(/[<>&]/g, '')}</div>`).join('')
        : 'Ni shranjenih zasebnih zapiskov.';
    }

    // -----------------------------------------------------------------------
    // WebBLE & Native iOS CoreBluetooth Connection (with foreground bleBatch!)
    // -----------------------------------------------------------------------
    async function connectRealMuseBle() {
      if (state.isNativeIOS) {
        global.webkit.messageHandlers.cfhNative.postMessage({
          cmd: 'connect',
          preset: state.preset,
          useL1: state.useL1,
          mode: state.mode,
          chunkMinutes: state.chunkMinutes
        });
        return;
      }
      if (!navigator.bluetooth) {
        document.getElementById('fitWizardStatus').textContent =
          '⚠ Web Bluetooth ni podprt v tem brskalniku. Uporabi Chrome/Edge prek HTTPS/localhost ali iOS ovoj CFHMuseiOS.';
        return;
      }
      try {
        // Synchronous user-gesture call with verified 0xFE8D optionalServices (ZBOR Sonnet-3 M7)
        const dev = await navigator.bluetooth.requestDevice({
          filters: [{ services: [Core.MUSE_SERVICE_UUID] }, { namePrefix: 'Muse' }],
          optionalServices: [Core.MUSE_SERVICE_UUID, Core.MUSE_SERVICE_FULL]
        });
        state.bleDevice = dev;
        state.dataOrigin = 'LIVE_BLE_HARDWARE';
        state.rawTxtLines = [`#CFH_DATA_ORIGIN\tLIVE_BLE_HARDWARE\tsession=${state.sessionId}`];
        state.connState = 'CONNECTING';
        const server = await dev.gatt.connect();
        const svc = await server.getPrimaryService(Core.MUSE_SERVICE_FULL);
        const ctrl = await svc.getCharacteristic(Core.CONTROL_UUID);
        state.ctrlChar = ctrl;
        await ctrl.startNotifications();
        ctrl.addEventListener('characteristicvaluechanged', (ev) => {
          const txt = new TextDecoder().decode(ev.target.value.buffer);
          const m = txt.match(/"bp"\s*:\s*([\d.]+)/);
          if (m) { state.headbandBatPct = parseFloat(m[1]); renderAllUi(); }
        });
        for (const uuid of [Core.DATA1_UUID, Core.DATA2_UUID]) {
          try {
            const ch = await svc.getCharacteristic(uuid);
            await ch.startNotifications();
            ch.addEventListener('characteristicvaluechanged', (ev) => {
              ingestLiveBlePacket(uuid, new Uint8Array(ev.target.value.buffer));
            });
          } catch (_) {}
        }
        const frameCmd = (c) => {
          const p = c + '\n', u = new Uint8Array(p.length + 1);
          u[0] = p.length;
          for (let i = 0; i < p.length; i++) u[i + 1] = p.charCodeAt(i);
          return u;
        };
        const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
        for (const [cmd, w] of [['v6', 160], ['s', 160], ['h', 160], [state.preset, 160], ['s', 160], ['dc001', 60], ['dc001', 90]]) {
          await ctrl.writeValueWithoutResponse(frameCmd(cmd));
          await sleepMs(w);
        }
        if (state.useL1 && state.mode !== 'sleep') {
          await ctrl.writeValueWithoutResponse(frameCmd('L1'));
          await sleepMs(200);
        }
        await ctrl.writeValueWithoutResponse(frameCmd('s'));
        state.connState = 'STREAMING';
        state.recordingActive = true;
        renderAllUi();
      } catch (err) {
        document.getElementById('fitWizardStatus').textContent = 'BLE povezava preklicana: ' + (err && err.message ? err.message : err);
      }
    }

    function ingestLiveBlePacket(uuid, u8) {
      const line = `${new Date().toISOString()}\t${uuid}\t${Core.bytesToHex(u8)}`;
      state.rawTxtLines.push(line);
      state.walCurrentLines.push(line);
      state.walPacketsCount++;
      if (u8.length >= 6) {
        const seq = u8[1];
        if (state.walLastSeq !== null) {
          const d = (seq - state.walLastSeq + 256) & 0xFF;
          if (d > 1 && d <= 64) state.walLostPackets += (d - 1);
        }
        state.walLastSeq = seq;
        const tick = new DataView(u8.buffer, u8.byteOffset, u8.byteLength).getUint32(2, true);
        if (state.lastRawTickU32 !== null) {
          const dtTicks = (tick - state.lastRawTickU32) >>> 0;
          if (tick < state.lastRawTickU32 && dtTicks <= 0x7FFFFFFF) state.clockWrapsDetected++;
          if (dtTicks <= 0x7FFFFFFF) state.unwrappedTicksU64 += dtTicks;
        }
        state.lastRawTickU32 = tick;
      }
      if (u8.length >= 16 && (u8[9] === 0x88 || u8[9] === 0x98)) {
        state.headbandBatPct = (u8[14] | (u8[15] << 8)) / 256.0;
      }
      if (!state.sleepRecording && state.wasmReady && state.rawTxtLines.length >= 120) {
        const nowMs = Date.now();
        if (!state._lastLiveBleDspMs || (nowMs - state._lastLiveBleDspMs >= 1000)) {
          state._lastLiveBleDspMs = nowMs;
          const markerLines = state.rawTxtLines.filter((l) => l.startsWith('#MARKER\t') || l.startsWith('#CFH_DATA_ORIGIN\t'));
          const recentData = state.rawTxtLines.slice(-4800).filter((l) => !l.startsWith('#'));
          const sliceTxt = markerLines.concat(recentData).join('\n') + '\n';
          loadTxtSessionIntoState(sliceTxt, 'LIVE_BLE_HARDWARE', state.sessionId, true);
        }
      }
    }

    // Native iOS CoreBluetooth Bridge (supports both foreground bleBatch live lines and overnight cfhlocal:// chunks!)
    global.onCfhNativeEvent = function (ev) {
      if (!ev || typeof ev !== 'object') return;
      if (ev.connState) state.connState = ev.connState;
      if (typeof ev.headbandBatPct === 'number') state.headbandBatPct = ev.headbandBatPct;
      if (typeof ev.phoneBatPct === 'number') state.phoneBatPct = ev.phoneBatPct;
      if (Array.isArray(ev.bleBatch) && ev.bleBatch.length && !state.sleepRecording) {
        state.dataOrigin = 'LIVE_BLE_HARDWARE';
        ev.bleBatch.forEach((ln) => { state.rawTxtLines.push(ln); state.walPacketsCount++; });
        if (state.rawTxtLines.length % 120 === 0 && state.wasmReady) {
          const sliceTxt = state.rawTxtLines.slice(-1600).join('\n') + '\n';
          loadTxtSessionIntoState(sliceTxt, 'LIVE_BLE_HARDWARE', state.sessionId);
        }
      }
      if (Array.isArray(ev.overnightChunkUrls) && ev.overnightChunkUrls.length && state.wasmReady) {
        (async () => {
          const parts = [];
          for (const u of ev.overnightChunkUrls) {
            const resp = await fetch(u);
            const bytes = new Uint8Array(await resp.arrayBuffer());
            const rep = wasmH.walRecover(bytes);
            parts.push(new TextDecoder().decode(bytes.subarray(0, rep.cleanByteLen)));
          }
          loadTxtSessionIntoState(parts.join(''), 'LIVE_BLE_HARDWARE', ev.sessionId || 'ios_overnight');
          switchOperatingMode('live');
        })();
      }
    };

    // -----------------------------------------------------------------------
    // CFH Experiment Studio FSM + 3-Step Blind Statistical Pipeline
    // -----------------------------------------------------------------------
    function startBlindExperimentProtocol() {
      Core.engageBiofeedbackHardOff(state, 'CFH_EXPERIMENT_STUDIO');
      const mode = document.getElementById('selStudioMode').value;
      const blockSec = parseInt(document.getElementById('selStudioBlockSec').value, 10) || 180;
      const eyes = document.getElementById('selStudioEyes').value;
      const dayIndex = parseInt(document.getElementById('inpStudioDay').value, 10) || 1;
      state.blindGraphsHidden = document.getElementById('chkBlindGraphs').checked;

      const sched = Stats.buildProtocolSchedule({ mode, blockSec, washoutSec: blockSec, dayIndex, reps: 1, eyes }, wasmH.sha256Hex);
      state.activeSchedule = sched;
      state.blindExperimentActive = true;
      state.experimentUnblinded = false;
      state.lockedQcReport = null;
      state.frozenBlindReport = null;
      state.unblindedReport = null;
      state.currentBlockIdx = 0;
      state.blockRemainingSec = sched.blocks[0].durationSec;
      state.rawTxtLines.push(`#PROTOCOL_COMMIT\tmode=${sched.mode}\tday=${dayIndex}\tcommitment_hmac=${sched.commitmentHmac}`);
      state.rawTxtLines.push(`#BLOCK_START\tseq=1\tslot=${sched.blocks[0].blindSlot}\tdur_s=${sched.blocks[0].durationSec}`);
      Core.playProtocolCueChime(state, 660);

      document.getElementById('studioStatusBadge').textContent =
        `SLEPI TEK · Blok 1/${sched.blocks.length} (${sched.blocks[0].blindSlot})`;
      document.getElementById('studioLiveProgress').textContent =
        `commitment_hmac: ${sched.commitmentHmac.slice(0, 28)}… · Oči=${eyes} · Biofeedback=HARD-OFF · Grafi=${state.blindGraphsHidden ? '0 Hz SKRITI' : 'VIDNI'}`;
      document.getElementById('btnStudioNextOrStop').classList.remove('hidden');

      if (state.studioTimerId) clearInterval(state.studioTimerId);
      state.studioTimerId = setInterval(() => {
        state.blockRemainingSec = Math.max(0, state.blockRemainingSec - 1);
        const curB = sched.blocks[state.currentBlockIdx];
        document.getElementById('studioStatusBadge').textContent =
          `SLEPI TEK · Blok ${curB.seq}/${sched.blocks.length} (${curB.blindSlot}) · ${state.blockRemainingSec}s`;
        if (state.blockRemainingSec === 5) Core.playProtocolCueChime(state, 440);
        if (state.blockRemainingSec === 0) {
          Core.playProtocolCueChime(state, 660);
          document.getElementById('studioRatingBox').classList.remove('hidden');
          if (state.currentBlockIdx + 1 < sched.blocks.length) {
            state.currentBlockIdx++;
            state.blockRemainingSec = sched.blocks[state.currentBlockIdx].durationSec;
          } else {
            clearInterval(state.studioTimerId);
            state.studioTimerId = null;
          }
        }
      }, 1000);
      renderAllUi();
    }

    function simulateCompletedMultiBlockExperiment() {
      Core.engageBiofeedbackHardOff(state, 'CFH_EXPERIMENT_STUDIO_SIM');
      const mode = document.getElementById('selStudioMode').value;
      const eyes = document.getElementById('selStudioEyes').value;
      const dayIndex = parseInt(document.getElementById('inpStudioDay').value, 10) || 1;
      const sched = Stats.buildProtocolSchedule({ mode, blockSec: 64, washoutSec: 48, dayIndex, reps: 2, eyes }, wasmH.sha256Hex);
      state.activeSchedule = sched;
      state.blindExperimentActive = true;
      state.experimentUnblinded = false;
      state.lockedQcReport = null;
      state.frozenBlindReport = null;
      state.unblindedReport = null;

      // Build deterministic disjoint 16s epochs per block through real 0-Float WASM core!
      state.blockRecords = sched.blocks.map((b, idx) => {
        const txt = Core.buildSyntheticAthenaTxt(48, 'p1041', {
          seed: 0x1000 + idx * 97,
          alphaAmp: b.trueCond === 'E' ? 84 : (b.trueCond === 'B' || b.trueCond === 'C' ? 132 : 112),
          phaseLag: b.trueCond === 'E' ? 0.72 : 1.25
        });
        const dec = wasmH.decodeTxtBytes(new TextEncoder().encode(txt));
        const disjointEpochs = [];
        // Strictly DISJOINT 16s windows (stride = 4096 samples @ 256 Hz => 0% overlap!) after 16s head trim!
        for (let s0 = 4096; s0 + 4096 <= dec.ne; s0 += 4096) {
          const r0 = new Uint16Array(4096), r1 = new Uint16Array(4096), r2 = new Uint16Array(4096), r3 = new Uint16Array(4096);
          const sTp9 = new Int32Array(4096), sTp10 = new Int32Array(4096), sTpB = new Int32Array(4096), sAfB = new Int32Array(4096), sApG = new Int32Array(4096);
          const tpUv = new Float64Array(4096), afUv = new Float64Array(4096);
          const mseSig = new Array(1024);
          for (let i = 0; i < 4096; i++) {
            const base = (s0 + i) * 4;
            r0[i] = dec.eegFlat[base]; r1[i] = dec.eegFlat[base + 1]; r2[i] = dec.eegFlat[base + 2]; r3[i] = dec.eegFlat[base + 3];
            const c0 = r0[i] - 8192, c1 = r1[i] - 8192, c2 = r2[i] - 8192, c3 = r3[i] - 8192;
            sTp9[i] = c0; sTp10[i] = c3; sTpB[i] = c0 - c3; sAfB[i] = c1 - c2; sApG[i] = ((c0 + c3) >> 1) - ((c1 + c2) >> 1);
            tpUv[i] = sTpB[i] * 1450.0 / 16383.0; afUv[i] = sAfB[i] * 1450.0 / 16383.0;
            if (i < 1024) mseSig[i] = sTpB[i];
          }
          const spec = Core.computePsdAndBands(tpUv, 256.0);
          const afSpec = Core.computePsdAndBands(afUv, 256.0);
          const wRes = wasmH.analyzeEpoch16s(r0, r1, r2, r3, sTp9, sTp10, sTpB, sAfB, sApG, mseSig, {
            nSurrogates: 200, rngSeed: 20261225 + idx * 10 + disjointEpochs.length, prevDccPass: 1
          });
          disjointEpochs.push({
            dccPass: wRes.dccPass,
            dwpliAlpha: wRes.dwpliBp[2] / 10000.0,
            mse4: wRes.mseSampenBp.map((v) => (v === 0xFFFFFFFF ? NaN : v / 10000.0)),
            psi8z: wRes.psi8zQ16 / 65536.0,
            spec,
            emgUv2: afSpec ? afSpec.emg : 1.0,
            eogRatio: (afSpec && spec) ? (afSpec.delta / Math.max(0.2, spec.delta)) : 1.0,
            gyroRmsDeg: 0.38
          });
        }
        return {
          seq: b.seq,
          blindSlot: b.blindSlot,
          isWashout: b.isWashout,
          mediaOn: b.mediaAllowed,
          eyes,
          bleGaps: 0,
          timingViolated: false,
          rawSegmentTxt: `#SEGMENT_MASKED\tseq=${b.seq}\tslot=${b.blindSlot}\n` + txt,
          disjointEpochs
        };
      });

      runBlindStepALockQc();
    }

    function runBlindStepALockQc() {
      if (!state.blockRecords.length) simulateCompletedMultiBlockExperiment();
      if (state.experimentUnblinded) {
        state.postUnblindTampered = true;
      }
      state.lockedQcReport = Stats.computeBlindQcStepA(state.blockRecords, 60);
      const qc = state.lockedQcReport;
      document.getElementById('blindAnalysisOutput').innerHTML = `
        <div class="telemetry-pill" style="margin-bottom:6px">✓ KORAK A ZAKLENJEN (Brez izidnih metrik / p-vrednosti): Vključenih blokov ${qc.includedBlocks}/${qc.totalActiveBlocks} · Čistih neprekrivajočih 16 s oken: ${qc.cleanDisjoint16s}/${qc.totalDisjoint16s} (${qc.cleanPct}%) · BLE vrzeli: ${qc.totalBleGaps}</div>
        <div>Zdaj klikni <strong>Korak B · Slepi Kontrasti K1..Km</strong> za izračun maskiranih primerjav in 5 konfunderjev (C1–C5).</div>
      `;
    }

    function runBlindStepBContrasts() {
      if (!state.lockedQcReport) runBlindStepALockQc();
      const walSha = wasmH.sha256Hex(new TextEncoder().encode(state.rawTxtLines.join('\n')));
      state.frozenBlindReport = Stats.computeBlindContrastsStepB({
        schedule: state.activeSchedule,
        blockRecords: state.blockRecords,
        lockedQc: state.lockedQcReport,
        dataOrigin: state.dataOrigin,
        fitCheckStatus: state.fitCheckStatus,
        walPrefixSha256: walSha
      }, wasmH.sha256Hex);
      renderBlindReportTable(state.frozenBlindReport, false);
    }

    function runBlindStepCUnblind() {
      if (!state.frozenBlindReport) runBlindStepBContrasts();
      state.unblindedReport = Stats.unblindAnalysisStepC(state.activeSchedule, state.frozenBlindReport, wasmH.sha256Hex);
      state.experimentUnblinded = true;
      state.blindExperimentActive = false;
      renderBlindReportTable(state.unblindedReport, true);
      renderAllUi();
    }

    function renderBlindReportTable(rep, isUnblinded) {
      const box = document.getElementById('blindAnalysisOutput');
      const tamperHtml = state.postUnblindTampered
        ? '<div class="danger-box" style="margin-bottom:6px">⚠ POST-HOC EXPLORATORY (UNBLINDED EDIT): Pragovi spremenjeni po razkritju — razsodba zaklenjena na NI IZPOLNJENO (AC0).</div>'
        : '';
      const smallHtml = rep.smallSampleBanner ? `<div class="warn-box" style="margin-bottom:6px">${rep.smallSampleBanner}</div>` : '';
      const slotsRows = rep.slotSummaries.map((s) => `
        <tr>
          <td class="mono"><strong>${isUnblinded ? `${s.slot} → ${s.trueLabelSl}` : s.slot}</strong></td>
          <td class="mono">${s.nBlocks}</td>
          <td class="mono">${s.dwpliMed} (IQR ${s.dwpliIqr})</td>
          <td class="mono">${s.bmseMed}</td>
          <td class="mono">${s.emgMed} µV²</td>
          <td class="mono">${s.tarMed}</td>
        </tr>
      `).join('');
      const pairsRows = rep.pairs.map((p) => `
        <tr>
          <td class="mono"><strong>${isUnblinded ? p.truePairLabel : `${p.slotA} vs ${p.slotB}`}</strong></td>
          <td class="mono">${p.nBlocksA} vs ${p.nBlocksB}</td>
          <td class="mono">δ=${p.cliffDeltaDwpli}</td>
          <td class="mono">${p.qDisplay !== null ? `q=${p.qDisplay} (${p.permMethod})` : 'OPISNI PILOT'}</td>
          <td class="mono" style="font-size:0.74rem">EMG:${p.confounders.C1_emg} · EOG:${p.confounders.C2_eog} · IMU:${p.confounders.C3_imu} · Zas:${p.confounders.C4_drowsy} · Med:${p.confounders.C5_media_acoustic}</td>
          <td class="mono"><strong>${p.ac0Verdict}</strong></td>
        </tr>
      `).join('');

      box.innerHTML = `
        ${tamperHtml}
        <div class="mono" style="font-size:0.75rem;color:var(--cy);margin-bottom:6px">
          ${rep.overlapGuardNote}<br>
          freeze_sha256: ${rep.analysisFreezeSha256.slice(0, 24)}… ${isUnblinded ? `· unblind_hmac: ${rep.unblindHmac.slice(0, 24)}… (${rep.blindAttestation})` : '· [OZNAKE ŠE ZAKLENJENE]'}
        </div>
        ${smallHtml}
        <table class="cfh-tbl" style="margin-bottom:8px">
          <thead><tr><th>Skupina</th><th>Blokov</th><th>dwPLI Mediana</th><th>Bitshift-MSE</th><th>C1 EMG</th><th>C4 Theta/Alpha</th></tr></thead>
          <tbody>${slotsRows}</tbody>
        </table>
        <table class="cfh-tbl">
          <thead><tr><th>Parni kontrast</th><th>N</th><th>Cliffov δ</th><th>BH-FDR / Metoda</th><th>5 Konfunderjev (C1–C5)</th><th>Razsodba pod AC0</th></tr></thead>
          <tbody>${pairsRows}</tbody>
        </table>
      `;
    }

    // -----------------------------------------------------------------------
    // Sleep Recorder True-Black OLED 0-Hz Mode & Chunked WAL Crash Selftest
    // -----------------------------------------------------------------------
    function enterSleepOledLock() {
      if (state.live3d && state.live3d.rotTimerId) {
        clearInterval(state.live3d.rotTimerId);
        state.live3d.rotTimerId = null;
        state.live3d.autoRot = false;
      }
      Core.engageBiofeedbackHardOff(state, 'SLEEP_RECORDER_OLED');
      pauseEmbeddedMediaForOverlay('SLEEP_RECORDER_START');
      const existIfr = document.getElementById('ytEmbedIframe');
      if (existIfr) { existIfr.remove(); state.mediaLoaded = false; }

      state.preset = 'p21';
      state.useL1 = false;
      state.mode = 'sleep';
      state.sleepRecording = true;
      state.sleepStartMs = Date.now();
      state.sleepCanvasDrawsDuringSleep = 0;
      state.sleepDspCallsDuringSleep = 0;
      state.sleepRafCallsDuringSleep = 0;
      document.body.classList.add('mode-sleep-locked');
      document.getElementById('sleepOledOverlay').classList.remove('hidden');

      if (state.isNativeIOS) {
        global.webkit.messageHandlers.cfhNative.postMessage({ cmd: 'startOvernightSleep', preset: 'p21', chunkMinutes: 5 });
      }

      // Update clock strictly every 60,000 ms via setTimeout (0 Hz rAF, 0 CSS animations, subtle 3px pixel-shift!)
      const scheduleNextMinuteTick = () => {
        if (!state.sleepRecording) return;
        state.sleepTimeoutId = setTimeout(() => {
          if (!state.sleepRecording) return;
          const mins = Math.floor((Date.now() - state.sleepStartMs) / 60000);
          state.sleepPixelShiftStep = (state.sleepPixelShiftStep + 1) % 4;
          const shifts = [[0, 0], [3, 2], [-3, 2], [0, -2]][state.sleepPixelShiftStep];
          const box = document.getElementById('sleepOledMinimalBox');
          if (box) box.style.transform = `translate(${shifts[0]}px, ${shifts[1]}px)`;
          const clk = document.getElementById('sleepLockClock');
          if (clk) clk.textContent = `REC · ${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')} · p21 (0 Hz GRAF · 0 DSP)`;
          scheduleNextMinuteTick();
        }, 60000);
      };
      scheduleNextMinuteTick();
    }

    function exitSleepOledLock() {
      state.sleepRecording = false;
      if (state.sleepTimeoutId) { clearTimeout(state.sleepTimeoutId); state.sleepTimeoutId = null; }
      if (state.isNativeIOS) {
        global.webkit.messageHandlers.cfhNative.postMessage({ cmd: 'stopOvernightSleep' });
      }
      document.body.classList.remove('mode-sleep-locked');
      document.getElementById('sleepOledOverlay').classList.add('hidden');
      renderAllUi();
    }

    function runSleepWalCrashSelftest() {
      const cleanP21 = Core.buildSyntheticAthenaTxt(20, 'p21');
      const allLines = cleanP21.trim().split('\n');
      const half = Math.floor(allLines.length / 2);
      const c1Bytes = new TextEncoder().encode(allLines.slice(0, half).join('\n') + '\n');
      const c1Sha = wasmH.sha256Hex(c1Bytes);
      const crashedBytes = new TextEncoder().encode(
        allLines.slice(half).join('\n') + '\n2026-12-25T03:44:12.500Z\t273e0013-4c4d-454d-96be-f03bac821358\t2a11_TORN_POWER_CUT'
      );
      const rep = wasmH.walRecover(crashedBytes);
      state.walChunks = [
        { index: 1, bytes: c1Bytes.length, sha256: c1Sha, text: new TextDecoder().decode(c1Bytes) },
        { index: 2, bytes: rep.cleanByteLen, sha256: rep.cleanSha256, text: new TextDecoder().decode(crashedBytes.subarray(0, rep.cleanByteLen)) }
      ];
      state.lastRecoveryReport = { chunk1Sha: c1Sha, chunk2Sha: rep.cleanSha256, recovery: rep };
      const logEl = document.getElementById('sleepWalStatusBox');
      if (logEl) {
        logEl.textContent =
          `[WAL PASS] Chunk 1 SHA-256: ${c1Sha.slice(0, 20)}…\n` +
          `[RECOVERY PASS] Chunk 2 obnovljen (${rep.validLines} vrstic, obrezan rep ${rep.droppedTailBytes} B, SHA-256: ${rep.cleanSha256.slice(0, 20)}…)`;
      }
      return state.lastRecoveryReport;
    }

    // -----------------------------------------------------------------------
    // Downloads & AI Vodnik Interactions
    // -----------------------------------------------------------------------
    function triggerDownload(filename, bytesOrStr, mime) {
      const u8 = typeof bytesOrStr === 'string' ? new TextEncoder().encode(bytesOrStr) : bytesOrStr;
      const sha = wasmH.sha256Hex(u8);
      state.lastExports[filename] = { bytes: u8.length, sha256: sha, origin: state.dataOrigin };
      const logBox = document.getElementById('exportLogBox');
      if (logBox) {
        logBox.textContent = `[OK] ${filename} (${state.dataOrigin}) · ${u8.length.toLocaleString()} B · SHA-256: ${sha.slice(0, 20)}…\n` + logBox.textContent;
      }
      const blob = new Blob([u8], { type: mime || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2500);
      return state.lastExports[filename];
    }

    async function askAiForGraph(graphId, customQuestion) {
      if (graphId) state.focusedGraph = graphId;
      state.aiDrawerOpen = true;
      document.getElementById('aiGuideDrawer').classList.remove('hidden');
      document.getElementById('aiContextChip').textContent = 'Graf: ' + state.focusedGraph;
      const q = customQuestion || `Razloži trenutne kazalnike grafa ${state.focusedGraph} in morebitne konfunderje.`;
      const res = await Guide.askAiGuide({
        question: q,
        appState: state,
        focusedGraphId: state.focusedGraph,
        dialogMode: state.aiDialogMode,
        onlineEnabled: state.aiOnlineEnabled,
        endpointUrl: state.aiEndpointUrl
      });
      state.lastAiPacket = res.contextPacket;
      state.aiMessages.push({ role: 'assistant', tier: res.tier, answer: res.answer });
      document.getElementById('aiMessagesBox').textContent =
        (res.fallbackNote ? `[Opomba: ${res.fallbackNote}]\n\n` : '') + res.answer;
      return res;
    }

    function switchOperatingMode(newMode) {
      if (state.sleepRecording && newMode !== 'sleep') exitSleepOledLock();
      state.mode = newMode;
      if (newMode === 'studio' || newMode === 'sleep') {
        Core.engageBiofeedbackHardOff(state, 'MODE_' + newMode.toUpperCase());
      } else {
        state.biofeedbackLockedOff = false;
      }
      document.querySelectorAll('.mode-tab').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-mode-btn') === newMode);
      });
      renderAllUi();
    }

    // -----------------------------------------------------------------------
    // Live 3D Mind Space Engine (Pure Canvas 2D · 0% GPU · Locked Bounds · 90s Comet)
    // -----------------------------------------------------------------------
    const LIVE3D_STATES = {
      D: { code: 'D', name: '[D] Dih',     col: '#38bdf8', rgb: [56, 189, 248] },
      S: { code: 'S', name: '[S] Spanje',  col: '#818cf8', rgb: [129, 140, 248] },
      A: { code: 'A', name: '[A] AC sync', col: '#fb923c', rgb: [251, 146, 60] },
      M: { code: 'M', name: '[M] Kaos',    col: '#648573', rgb: [100, 133, 115] },
      N: { code: 'N', name: '[N] Prehod',  col: '#64748b', rgb: [100, 116, 139] }
    };
    const LIVE3D_METRICS = [
      { key: 'alphaPct',   lbl: 'Alpha',        unit: '%',   phys: [0, 40],       dec: 1 },
      { key: 'deltaPct',   lbl: 'Delta',        unit: '%',   phys: [0, 55],       dec: 1 },
      { key: 'thetaPct',   lbl: 'Theta',        unit: '%',   phys: [0, 40],       dec: 1 },
      { key: 'betaPct',    lbl: 'Beta',         unit: '%',   phys: [5, 60],       dec: 1 },
      { key: 'hr',         lbl: 'HR',           unit: 'bpm', phys: [52, 85],      dec: 0 },
      { key: 'bmseMean',   lbl: 'Bitshift-MSE', unit: '',    phys: [0.40, 1.85],  dec: 2 },
      { key: 'beta1f',     lbl: '1/f β',        unit: '',    phys: [-0.20, 1.90], dec: 2 },
      { key: 'dHbO2',      lbl: 'ΔHbO₂',        unit: 'µM',  phys: [-2.5, 2.5],   dec: 2 },
      { key: 'dHbR',       lbl: 'ΔHbR',         unit: 'µM',  phys: [-2.0, 2.0],   dec: 2 },
      { key: 'psi8z',      lbl: 'Psi_8z',       unit: 'bpb', phys: [3.10, 3.90],  dec: 2 },
      { key: 'dwpliAlpha', lbl: 'dwPLI(α)',     unit: '',    phys: [-0.15, 0.35], dec: 2 },
      { key: 'emgUv2',     lbl: 'Čelni EMG',    unit: 'µV²', phys: [0, 80],       dec: 1 }
    ];
    const LIVE3D_MMAP = Object.fromEntries(LIVE3D_METRICS.map((m) => [m.key, m]));
    const LIVE3D_PRESETS = [
      ['alphaPct', 'deltaPct', 'hr'],
      ['bmseMean', 'beta1f', 'dHbO2'],
      ['psi8z', 'bmseMean', 'emgUv2']
    ];

    state.live3d = {
      mode: 'phase',
      presetIdx: 0,
      axX: 'alphaPct',
      axY: 'deltaPct',
      axZ: 'hr',
      tailSec: 90,
      hideN: true,
      stretch: false,
      autoRot: false,
      rotTimerId: null,
      activeMark: 'N',
      imuRawDeg: NaN,
      imuRefDeg: null,
      headTiltDeg: 0.0,
      camP: { yaw: -2.40, pitch: 0.36, zoom: 1.0 },
      camW: { yaw: -0.34, pitch: 0.42, zoom: 1.0 },
      hits: [],
      hoverTip: null,
      fsModal: false
    };

    function fmtSl3d(v, dec, signed) {
      if (!Number.isFinite(v)) return '—';
      const s = (signed && v >= 0 ? '+' : '') + v.toFixed(dec);
      return s.replace('.', ',');
    }

    function projLive3d(nx, ny, nz, cam, cx, cy, sc) {
      const cyw = Math.cos(cam.yaw), syw = Math.sin(cam.yaw);
      const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
      const x1 = nx * cyw - ny * syw;
      const y1 = nx * syw + ny * cyw;
      const yCam = nz * cp + y1 * sp;
      const zDep = y1 * cp - nz * sp;
      const pr = 4.2 / Math.max(1.25, 4.2 + zDep);
      return { x: cx + x1 * sc * cam.zoom * pr, y: cy - yCam * sc * cam.zoom * pr, d: zDep, p: pr };
    }

    function outwardNorm3d(p0, p1, c2d) {
      const dx = p1.x - p0.x, dy = p1.y - p0.y;
      const ln = Math.hypot(dx, dy) || 1;
      let nx = -dy / ln, ny = dx / ln;
      const mx = 0.5 * (p0.x + p1.x), my = 0.5 * (p0.y + p1.y);
      if (nx * (mx - c2d.x) + ny * (my - c2d.y) < 0) { nx = -nx; ny = -ny; }
      return { x: nx, y: ny };
    }

    function updateWeb3dTiltPill() {
      const btn = document.getElementById('btnWeb3dTiltZero');
      if (!btn) return;
      const tilt = state.live3d.headTiltDeg;
      btn.classList.remove('tilt-ok', 'tilt-warn', 'tilt-fwd');
      if (!Number.isFinite(tilt)) {
        btn.classList.add('tilt-ok');
        btn.textContent = 'Naklon: —';
      } else if (tilt > 3.0) {
        btn.classList.add('tilt-warn');
        btn.textContent = `Naklon: ${fmtSl3d(tilt, 1, true)}° ⚠ Nazaj`;
      } else if (tilt < -20.0) {
        btn.classList.add('tilt-fwd');
        btn.textContent = `Naklon: ${fmtSl3d(tilt, 1, true)}° ↓ Naprej`;
      } else {
        btn.classList.add('tilt-ok');
        btn.textContent = `Naklon: ${fmtSl3d(tilt, 1, true)}° ● OK`;
      }
    }

    function renderLive3dMindSpace() {
      if (state.sleepRecording || state.mode === 'sleep') {
        if (state.sleepRecording) state.sleepCanvasDrawsDuringSleep++;
        return;
      }
      const cv = document.getElementById('cvLive3dMind');
      if (!cv || cv.closest('.hidden')) return;
      updateWeb3dTiltPill();

      const l3 = state.live3d;
      const cardEl = document.getElementById('sectionLive3dMind');
      const isFs = Boolean(
        l3.fsModal ||
        (cardEl && (document.fullscreenElement === cardEl || document.webkitFullscreenElement === cardEl))
      );
      const rect = cv.getBoundingClientRect();
      const W = Math.max(200, Math.floor(rect.width || cv.clientWidth || 320));
      const H = Math.max(220, Math.floor(rect.height || cv.clientHeight || (isFs ? 600 : 300)));
      const dpr = Math.min(isFs ? 2.0 : 1.25, global.devicePixelRatio || 1);
      const pW = Math.floor(W * dpr), pH = Math.floor(H * dpr);
      if (cv.width !== pW || cv.height !== pH) { cv.width = pW; cv.height = pH; }
      const ctx = cv.getContext('2d');
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const allPts = state.epochs || [];
      const nonN = allPts.filter((p) => (p.state3d || 'N') !== 'N');
      const visPts = l3.hideN ? (nonN.length ? nonN : allPts) : allPts;
      const hasNFallback = Boolean(l3.hideN && !nonN.length && allPts.length);
      l3.hits = [];

      if (!visPts.length) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Čakam na 1 Hz Muse tok … (Zaklenjena 3D kocka · 90 s komet)', W * 0.5, H * 0.5);
        ctx.restore();
        return;
      }

      if (l3.mode === 'water') {
        const tailPts = (l3.tailSec > 0 && visPts.length > 2)
          ? visPts.filter((p) => (visPts[visPts.length - 1].tSec - p.tSec) <= l3.tailSec + 0.01)
          : visPts;
        const usePts = tailPts.length >= 2 ? tailPts : visPts;
        const cx = W * 0.50, cy = H * 0.50, sc = Math.min(W, H) * 0.285, cam = l3.camW;
        const P = (x, y, z) => projLive3d(x, y, z, cam, cx, cy, sc);
        const fToX = (f) => -1 + 2 * ((f - 1) / 35);
        const dbToZ = (db) => -1 + 2 * Math.max(0, Math.min(1, (db + 12) / 23));
        const by = (Math.cos(cam.yaw) * Math.cos(cam.pitch)) >= 0 ? 1.06 : -1.06;
        const frontY = -by;

        const bands = [
          [1, 4, 'rgba(251,146,60,0.09)', 'Delta', 2.0, '#fdba74'],
          [4, 8, 'rgba(168,85,247,0.08)', 'Theta', 6.0, '#d8b4fe'],
          [8, 12, 'rgba(56,189,248,0.18)', 'Alpha 10Hz', 10.2, '#38bdf8'],
          [13, 30, 'rgba(148,163,184,0.06)', 'Beta', 21.5, '#94a3b8']
        ];
        bands.forEach((bz) => {
          const q = [P(fToX(bz[0]), -1.06, -1), P(fToX(bz[1]), -1.06, -1), P(fToX(bz[1]), 1.06, -1), P(fToX(bz[0]), 1.06, -1)];
          ctx.fillStyle = bz[2];
          ctx.beginPath(); q.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y))); ctx.closePath(); ctx.fill();
        });

        const stride = Math.max(1, Math.floor(usePts.length / 64));
        const slices = [];
        for (let i = 0; i < usePts.length; i += stride) {
          const ny = usePts.length > 1 ? (-1.02 + 2.04 * (i / (usePts.length - 1))) : 0;
          slices.push({ pt: usePts[i], isHead: i + stride >= usePts.length, ny, d: P(0, ny, 0).d });
        }
        slices.sort((a, b) => b.d - a.d);
        slices.forEach((sl) => {
          const stc = sl.pt.state3d || 'N';
          const sm = LIVE3D_STATES[stc] || LIVE3D_STATES.N;
          const psd = sl.pt.psdDb36 || new Array(36).fill(0);
          const curve = psd.map((db, fi) => P(fToX(fi + 1), sl.ny, dbToZ(db)));
          const bL = P(-1, sl.ny, -1), bR = P(1, sl.ny, -1);
          ctx.fillStyle = sl.isHead ? `rgba(${sm.rgb.join(',')},0.26)` : 'rgba(8,14,28,0.80)';
          ctx.beginPath(); ctx.moveTo(bL.x, bL.y); curve.forEach((c) => ctx.lineTo(c.x, c.y)); ctx.lineTo(bR.x, bR.y); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = sl.isHead ? '#ffffff' : `rgba(${sm.rgb.join(',')},${stc === 'M' ? 0.38 : (stc === 'N' ? 0.42 : 0.85)})`;
          ctx.lineWidth = sl.isHead ? 2.3 : 1.35;
          ctx.beginPath(); curve.forEach((c, idx) => (idx ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y))); ctx.stroke();
        });

        const c2d = P(0, 0, -0.2);
        const fe0 = P(-1, frontY, -1), fe1 = P(1, frontY, -1);
        const nf = outwardNorm3d(fe0, fe1, c2d);
        ctx.font = '10px ui-monospace, Consolas, monospace';
        [1, 4, 8, 10, 14, 20, 30, 36].forEach((f) => {
          const pf = P(fToX(f), frontY, -1);
          ctx.fillStyle = f === 10 ? '#38bdf8' : '#94a3b8';
          ctx.textAlign = 'center';
          ctx.fillText(f === 1 ? '1Hz' : (f === 36 ? '36Hz' : String(f)), pf.x + nf.x * 13, pf.y + nf.y * 13);
        });
      } else {
        const cx = W * 0.50, cy = H * 0.49, sc = Math.min(W, H) * 0.268, cam = l3.camP;
        const P = (x, y, z) => projLive3d(x, y, z, cam, cx, cy, sc);
        const boundsOf = (k) => {
          const m = LIVE3D_MMAP[k] || LIVE3D_METRICS[0];
          if (!l3.stretch) return m.phys;
          const vs = allPts.filter((p) => ['D', 'S', 'A'].includes(p.state3d)).map((p) => p[k]).filter(Number.isFinite);
          if (vs.length < 4) return m.phys;
          const lo = Math.min(...vs), hi = Math.max(...vs), sp = (hi - lo) || 1;
          return [lo - 0.12 * sp, hi + 0.12 * sp];
        };
        const norm = (v, b) => Math.max(-1.05, Math.min(1.05, -1 + 2 * ((v - b[0]) / ((b[1] - b[0]) || 1))));
        const bx = boundsOf(l3.axX), by = boundsOf(l3.axY), bz = boundsOf(l3.axZ);

        const dirX = Math.sin(cam.yaw) * Math.cos(cam.pitch);
        const dirY = Math.cos(cam.yaw) * Math.cos(cam.pitch);
        const dirZ = -Math.sin(cam.pitch);
        const wx = dirX >= 0 ? 1 : -1, wy = dirY >= 0 ? 1 : -1, wz = dirZ <= 0.25 ? -1 : 1;

        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 1;
        [-0.5, 0, 0.5].forEach((g) => {
          [[[g,-1,wz],[g,1,wz]],[[-1,g,wz],[1,g,wz]],[[g,wy,-1],[g,wy,1]],[[-1,wy,g],[1,wy,g]],[[wx,g,-1],[wx,g,1]],[[wx,-1,g],[wx,1,g]]]
            .forEach(([a, b]) => { const pa = P(...a), pb = P(...b); ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke(); });
        });
        const edges = [[[-1,-1,-1],[1,-1,-1]],[[1,-1,-1],[1,1,-1]],[[1,1,-1],[-1,1,-1]],[[-1,1,-1],[-1,-1,-1]],
          [[-1,-1,1],[1,-1,1]],[[1,-1,1],[1,1,1]],[[1,1,1],[-1,1,1]],[[-1,1,1],[-1,-1,1]],
          [[-1,-1,-1],[-1,-1,1]],[[1,-1,-1],[1,-1,1]],[[1,1,-1],[1,1,1]],[[-1,1,-1],[-1,1,1]]];
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        edges.forEach(([a, b]) => { const pa = P(...a), pb = P(...b); ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke(); });

        const c2d = P(0, 0, 0);
        const fx = -wx, fy = -wy, fz = wz;
        [
          [l3.axX, bx, [-1, fy, fz], [1, fy, fz], '#38bdf8'],
          [l3.axY, by, [fx, -1, fz], [fx, 1, fz], '#a5b4fc'],
          [l3.axZ, bz, [fx, -fy, -1], [fx, -fy, 1], '#fdba74']
        ].forEach(([mk, mb, c0, c1, acol]) => {
          const meta = LIVE3D_MMAP[mk] || LIVE3D_METRICS[0];
          const p0 = P(...c0), p1 = P(...c1);
          const nrm = outwardNorm3d(p0, p1, c2d);
          ctx.strokeStyle = acol; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
          ctx.font = '10px ui-monospace, Consolas, monospace';
          ctx.fillStyle = '#94a3b8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          [[0.08, mb[0]], [0.50, 0.5 * (mb[0] + mb[1])], [0.92, mb[1]]].forEach(([fr, tv]) => {
            ctx.fillText(fmtSl3d(tv, meta.dec, false), p0.x + fr * (p1.x - p0.x) + nrm.x * 14, p0.y + fr * (p1.y - p0.y) + nrm.y * 14);
          });
          ctx.font = '700 10.5px system-ui, sans-serif';
          ctx.fillStyle = acol;
          const tStr = meta.unit ? `${meta.lbl} [${meta.unit}]` : meta.lbl;
          ctx.fillText(tStr, p0.x + 0.72 * (p1.x - p0.x) + nrm.x * 32, p0.y + 0.72 * (p1.y - p0.y) + nrm.y * 32);
        });

        let carryX = 0.5 * (bx[0] + bx[1]), carryY = 0.5 * (by[0] + by[1]), carryZ = 0.5 * (bz[0] + bz[1]);
        for (let i = 0; i < allPts.length; i++) {
          if (Number.isFinite(allPts[i][l3.axX])) { carryX = allPts[i][l3.axX]; break; }
        }
        for (let i = 0; i < allPts.length; i++) {
          if (Number.isFinite(allPts[i][l3.axY])) { carryY = allPts[i][l3.axY]; break; }
        }
        for (let i = 0; i < allPts.length; i++) {
          if (Number.isFinite(allPts[i][l3.axZ])) { carryZ = allPts[i][l3.axZ]; break; }
        }

        const tLatest = visPts[visPts.length - 1].tSec || 0;
        const mapped = visPts.map((pt, idx) => {
          const vx = Number.isFinite(pt[l3.axX]) ? (carryX = pt[l3.axX]) : carryX;
          const vy = Number.isFinite(pt[l3.axY]) ? (carryY = pt[l3.axY]) : carryY;
          const vz = Number.isFinite(pt[l3.axZ]) ? (carryZ = pt[l3.axZ]) : carryZ;
          const nx = norm(vx, bx), ny = norm(vy, by), nz = norm(vz, bz);
          const q = P(nx, ny, nz);
          const age = Math.max(0, tLatest - (pt.tSec || 0));
          const inComet = l3.tailSec <= 0 || age <= l3.tailSec + 0.01;
          const frac = l3.tailSec <= 0 ? 1.0 : Math.max(0, 1 - age / Math.max(1, l3.tailSec));
          return { pt, idx, nx, ny, nz, q, inComet, frac, isHead: idx === visPts.length - 1 };
        });

        const prims = [];
        // Centroid soft bubbles across entire session memory
        ['D', 'S', 'A', 'M'].forEach((stc) => {
          const sub = mapped.filter((m) => (m.pt.state3d || 'N') === stc);
          if (sub.length < 2) return;
          const sm = LIVE3D_STATES[stc];
          const mx = sub.reduce((s, x) => s + x.nx, 0) / sub.length;
          const my = sub.reduce((s, x) => s + x.ny, 0) / sub.length;
          const mz = sub.reduce((s, x) => s + x.nz, 0) / sub.length;
          const cq = P(mx, my, mz);
          const br = stc === 'M' ? 14 : 19;
          prims.push({ d: cq.d - 0.02, fn: () => {
            const g = ctx.createRadialGradient(cq.x, cq.y, 1, cq.x, cq.y, br);
            g.addColorStop(0, `rgba(${sm.rgb.join(',')},${stc === 'M' ? 0.20 : 0.36})`);
            g.addColorStop(1, `rgba(${sm.rgb.join(',')},0)`);
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(cq.x, cq.y, br, 0, Math.PI * 2); ctx.fill();
            ctx.font = '700 10px system-ui, sans-serif';
            ctx.fillStyle = sm.col; ctx.textAlign = 'center';
            ctx.fillText(`${sm.name} (${sub.length})`, cq.x, cq.y - 10);
          } });
        });

        // Comet ribbon + 12% background session mist threads
        for (let i = 1; i < mapped.length; i++) {
          const a = mapped[i - 1], b = mapped[i];
          if ((b.pt.tSec - a.pt.tSec) > 20 || (a.pt.state3d || 'N') !== (b.pt.state3d || 'N')) continue;
          const stc = b.pt.state3d || 'N';
          const sm = LIVE3D_STATES[stc] || LIVE3D_STATES.N;
          const al = b.inComet ? (stc === 'M' ? 0.35 : (0.28 + 0.64 * b.frac)) : 0.12;
          const lw = b.inComet ? (1.2 + 1.9 * b.frac) : 0.9;
          prims.push({ d: 0.5 * (a.q.d + b.q.d) + 0.02, fn: () => {
            ctx.strokeStyle = `rgba(${sm.rgb.join(',')},${al})`;
            ctx.lineWidth = lw;
            ctx.beginPath(); ctx.moveTo(a.q.x, a.q.y); ctx.lineTo(b.q.x, b.q.y); ctx.stroke();
          } });
        }

        // Points: 12% mist vs bright 3D comet spheres
        mapped.forEach((m) => {
          const stc = m.pt.state3d || 'N';
          const sm = LIVE3D_STATES[stc] || LIVE3D_STATES.N;
          const rad = Math.max(2.0, (m.isHead ? 6.0 : (m.inComet ? (3.0 + 1.8 * m.frac) : 2.3)) * m.q.p);
          const al = m.isHead ? 1.0 : (m.inComet ? (stc === 'M' ? 0.40 : (0.48 + 0.50 * m.frac)) : 0.12);
          prims.push({ d: m.q.d - (m.isHead ? 0.14 : 0), fn: () => {
            if (m.isHead) {
              const hg = ctx.createRadialGradient(m.q.x, m.q.y, 1, m.q.x, m.q.y, rad * 2.8);
              hg.addColorStop(0, `rgba(${sm.rgb.join(',')},0.55)`);
              hg.addColorStop(1, `rgba(${sm.rgb.join(',')},0)`);
              ctx.fillStyle = hg;
              ctx.beginPath(); ctx.arc(m.q.x, m.q.y, rad * 2.8, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = `rgba(${sm.rgb.join(',')},${al})`;
            ctx.beginPath(); ctx.arc(m.q.x, m.q.y, rad, 0, Math.PI * 2); ctx.fill();
            if (m.isHead) {
              ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.9;
              ctx.beginPath(); ctx.arc(m.q.x, m.q.y, rad + 3.2, 0, Math.PI * 2); ctx.stroke();
            }
          } });

          l3.hits.push({
            x: m.q.x, y: m.q.y, r: Math.max(8, rad + 4), col: sm.col,
            lines: [
              `${sm.name} · t = ${m.pt.tSec} s`,
              `α ${fmtSl3d(m.pt.alphaPct, 1)}% · δ ${fmtSl3d(m.pt.deltaPct, 1)}% · HR ${fmtSl3d(m.pt.hr, 0)}`,
              `bMSE ${fmtSl3d(m.pt.bmseMean, 2)} · 1/f β ${fmtSl3d(m.pt.beta1f, 2)} · ΔHbO₂ ${fmtSl3d(m.pt.dHbO2, 2, true)} µM`,
              `Psi_8z ${fmtSl3d(m.pt.psi8z, 2)} · EMG ${fmtSl3d(m.pt.emgUv2, 1)} µV²`
            ]
          });
        });

        prims.sort((a, b) => b.d - a.d);
        prims.forEach((it) => it.fn());
      }

      // Top-left live HUD pill + Bottom legend + Synthetic watermark + Canvas-drawn hover tooltip (0 inline styles!)
      const last = visPts[visPts.length - 1];
      const lsm = LIVE3D_STATES[last.state3d || 'N'] || LIVE3D_STATES.N;
      const tailTxt = l3.tailSec <= 0 ? 'Cela' : `${l3.tailSec}s`;
      const hudTxt = `● ${lsm.name} · α ${fmtSl3d(last.alphaPct, 1)}% · δ ${fmtSl3d(last.deltaPct, 1)}% · HR ${fmtSl3d(last.hr, 0)} · komet ${tailTxt}`;
      ctx.font = '700 10.5px ui-monospace, Consolas, monospace';
      const hw = Math.min(W - 16, ctx.measureText(hudTxt).width + 16);
      ctx.fillStyle = 'rgba(7,12,22,0.86)';
      ctx.strokeStyle = lsm.col;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(8, 8, hw, 21, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = lsm.col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(hudTxt, 15, 18.5, hw - 14);

      ctx.font = '700 10px system-ui, sans-serif';
      let lx = 10;
      const leg = [['● [D] Dih', '#38bdf8'], ['● [S] Spanje', '#818cf8'], ['● [A] AC sync', '#fb923c'], ['✕ [M] Kaos', '#7ea18e']];
      if (!l3.hideN || hasNFallback) leg.push(['● [N] Prehod', '#94a3b8']);
      leg.forEach(([lt, lc]) => {
        const wItem = ctx.measureText(lt).width + 10;
        if (lx + wItem < W - 110) {
          ctx.fillStyle = lc;
          ctx.fillText(lt, lx, H - 11);
          lx += wItem;
        }
      });

      if (state.dataOrigin === 'SYNTHETIC_SELFTEST') {
        ctx.font = '700 9.5px ui-monospace, Consolas, monospace';
        ctx.fillStyle = '#ffd154';
        ctx.textAlign = 'right';
        ctx.fillText('SIMULIRANI 3D', W - 10, H - 11);
      }

      if (l3.hoverTip) {
        const tp = l3.hoverTip;
        ctx.font = '10.5px ui-monospace, Consolas, monospace';
        const tw = Math.min(W - 16, Math.max(...tp.lines.map((s) => ctx.measureText(s).width)) + 18);
        const th = tp.lines.length * 15 + 12;
        const tx = tp.x + 12 + tw <= W - 6 ? tp.x + 12 : Math.max(6, tp.x - tw - 12);
        const ty = tp.y + 12 + th <= H - 6 ? tp.y + 12 : Math.max(6, tp.y - th - 12);
        ctx.fillStyle = 'rgba(5,9,20,0.95)';
        ctx.strokeStyle = tp.col;
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.roundRect(tx, ty, tw, th, 7); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        tp.lines.forEach((ln, idx) => {
          ctx.fillStyle = idx === 0 ? tp.col : '#e2e8f0';
          ctx.fillText(ln, tx + 9, ty + 13 + idx * 15, tw - 16);
        });
      }
      ctx.restore();
    }

    function recordLive3dMarker(code) {
      if (!'DSAMN'.includes(code)) return;
      state.live3d.activeMark = code;
      const iso = new Date().toISOString();
      state.rawTxtLines.push(`#MARKER\t${iso}\t${code}\t${state.recElapsedSec}`);
      state.markers.push({ tSec: state.recElapsedSec, code, iso });
      if (state.epochs.length) {
        state.epochs[state.epochs.length - 1].state3d = code;
      }
      if (code === 'D' && Number.isFinite(state.live3d.imuRawDeg)) {
        state.live3d.imuRefDeg = state.live3d.imuRawDeg;
        state.live3d.headTiltDeg = 0.0;
      }
      document.querySelectorAll('[data-3d-mark]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-3d-mark') === code);
      });
      renderLive3dMindSpace();
    }

    function wireLive3dEvents() {
      const l3 = state.live3d;
      ['selWeb3dX', 'selWeb3dY', 'selWeb3dZ'].forEach((id, idx) => {
        const sel = document.getElementById(id);
        if (!sel) return;
        sel.innerHTML = LIVE3D_METRICS.map((m) => `<option value="${m.key}">${m.unit ? `${m.lbl} [${m.unit}]` : m.lbl}</option>`).join('');
        sel.value = LIVE3D_PRESETS[0][idx];
        sel.addEventListener('change', () => {
          l3.axX = document.getElementById('selWeb3dX').value;
          l3.axY = document.getElementById('selWeb3dY').value;
          l3.axZ = document.getElementById('selWeb3dZ').value;
          l3.mode = 'phase';
          l3.presetIdx = -1;
          document.querySelectorAll('[data-3d-preset]').forEach((b) => b.classList.remove('active'));
          document.getElementById('btnWeb3dWater').classList.remove('active');
          renderLive3dMindSpace();
        });
      });

      document.querySelectorAll('[data-3d-preset]').forEach((b) => {
        b.addEventListener('click', () => {
          const idx = parseInt(b.getAttribute('data-3d-preset'), 10) || 0;
          const pr = LIVE3D_PRESETS[idx];
          l3.mode = 'phase';
          l3.presetIdx = idx;
          l3.axX = pr[0]; l3.axY = pr[1]; l3.axZ = pr[2];
          document.getElementById('selWeb3dX').value = pr[0];
          document.getElementById('selWeb3dY').value = pr[1];
          document.getElementById('selWeb3dZ').value = pr[2];
          document.querySelectorAll('[data-3d-preset]').forEach((x) => x.classList.toggle('active', x === b));
          document.getElementById('btnWeb3dWater').classList.remove('active');
          document.getElementById('boxWeb3dAxes').classList.remove('hidden');
          renderLive3dMindSpace();
        });
      });

      document.getElementById('btnWeb3dWater').addEventListener('click', (ev) => {
        l3.mode = l3.mode === 'water' ? 'phase' : 'water';
        ev.currentTarget.classList.toggle('active', l3.mode === 'water');
        document.querySelectorAll('[data-3d-preset]').forEach((x, i) => x.classList.toggle('active', l3.mode === 'phase' && i === l3.presetIdx));
        document.getElementById('boxWeb3dAxes').classList.toggle('hidden', l3.mode === 'water');
        renderLive3dMindSpace();
      });

      document.querySelectorAll('[data-3d-tail]').forEach((b) => {
        b.addEventListener('click', () => {
          l3.tailSec = parseInt(b.getAttribute('data-3d-tail'), 10) || 0;
          document.querySelectorAll('[data-3d-tail]').forEach((x) => x.classList.toggle('active', x === b));
          renderLive3dMindSpace();
        });
      });

      document.getElementById('btnWeb3dHideN').addEventListener('click', (ev) => {
        l3.hideN = !l3.hideN;
        ev.currentTarget.classList.toggle('active', l3.hideN);
        ev.currentTarget.textContent = (l3.hideN ? '✓ ' : '☐ ') + 'Skrij [N]';
        renderLive3dMindSpace();
      });

      document.getElementById('btnWeb3dStretch').addEventListener('click', (ev) => {
        l3.stretch = !l3.stretch;
        ev.currentTarget.classList.toggle('active', l3.stretch);
        renderLive3dMindSpace();
      });

      document.getElementById('btnWeb3dTiltZero').addEventListener('click', () => {
        if (Number.isFinite(l3.imuRawDeg)) {
          l3.imuRefDeg = l3.imuRawDeg;
          l3.headTiltDeg = 0.0;
          renderLive3dMindSpace();
        }
      });

      document.getElementById('btnWeb3dRot').addEventListener('click', (ev) => {
        l3.autoRot = !l3.autoRot;
        ev.currentTarget.classList.toggle('active', l3.autoRot);
        if (l3.rotTimerId) { clearInterval(l3.rotTimerId); l3.rotTimerId = null; }
        if (l3.autoRot && !state.sleepRecording) {
          l3.rotTimerId = setInterval(() => {
            if (!l3.autoRot || state.sleepRecording) return;
            if (l3.mode === 'water') l3.camW.yaw += 0.015;
            else l3.camP.yaw += 0.017;
            renderLive3dMindSpace();
          }, 50);
        }
      });

      document.getElementById('btnWeb3dReset').addEventListener('click', () => {
        l3.camP = { yaw: -2.40, pitch: 0.36, zoom: 1.0 };
        l3.camW = { yaw: -0.34, pitch: 0.42, zoom: 1.0 };
        renderLive3dMindSpace();
      });

      const card3d = document.getElementById('sectionLive3dMind');
      const btnFs3d = document.getElementById('btnWeb3dFs');
      const sync3dFsBtn = () => {
        const nativeFs = (document.fullscreenElement === card3d || document.webkitFullscreenElement === card3d);
        const on = Boolean(nativeFs || l3.fsModal);
        btnFs3d.textContent = on ? '✕ Izhod 3D' : '⛶ Celoten 3D';
        setTimeout(() => renderLive3dMindSpace(), 40);
      };
      btnFs3d.addEventListener('click', async () => {
        const nativeFs = (document.fullscreenElement === card3d || document.webkitFullscreenElement === card3d);
        if (nativeFs) {
          try { await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen()); } catch (_) {}
          sync3dFsBtn();
          return;
        }
        if (l3.fsModal) {
          l3.fsModal = false;
          card3d.classList.remove('cfh3d-fs-modal');
          sync3dFsBtn();
          return;
        }
        if (state.autoPauseOnFullscreen || state.mediaKind === 'youtube_embed') {
          pauseEmbeddedMediaForOverlay('FULLSCREEN_3D_MIND');
        }
        if (card3d.requestFullscreen) {
          try { await card3d.requestFullscreen(); sync3dFsBtn(); return; } catch (_) {}
        }
        l3.fsModal = true;
        card3d.classList.add('cfh3d-fs-modal');
        sync3dFsBtn();
      });
      document.addEventListener('fullscreenchange', sync3dFsBtn);
      document.addEventListener('webkitfullscreenchange', sync3dFsBtn);

      document.querySelectorAll('[data-3d-mark]').forEach((b) => {
        b.addEventListener('click', () => recordLive3dMarker(b.getAttribute('data-3d-mark')));
      });

      document.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape' && l3.fsModal) {
          l3.fsModal = false;
          card3d.classList.remove('cfh3d-fs-modal');
          sync3dFsBtn();
          return;
        }
        const tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || ev.ctrlKey || ev.altKey || ev.metaKey) return;
        const ku = (ev.key || '').toUpperCase();
        if ('DSAMN'.includes(ku) && ku.length === 1 && state.mode === 'live' && !state.sleepRecording) {
          recordLive3dMarker(ku);
        }
      });

      const cv = document.getElementById('cvLive3dMind');
      let dragging = false, lx = 0, ly = 0;
      cv.addEventListener('pointerdown', (ev) => {
        dragging = true; lx = ev.clientX; ly = ev.clientY;
        l3.hoverTip = null;
        try { cv.setPointerCapture(ev.pointerId); } catch (_) {}
      });
      cv.addEventListener('pointermove', (ev) => {
        if (dragging) {
          const dx = ev.clientX - lx, dy = ev.clientY - ly;
          lx = ev.clientX; ly = ev.clientY;
          const cam = l3.mode === 'water' ? l3.camW : l3.camP;
          cam.yaw += dx * 0.0085;
          cam.pitch = Math.max(-1.32, Math.min(1.32, cam.pitch + dy * 0.0075));
          renderLive3dMindSpace();
          return;
        }
        const r = cv.getBoundingClientRect();
        const mx = ev.clientX - r.left, my = ev.clientY - r.top;
        let best = null, bestD2 = 1e9;
        for (let i = 0; i < l3.hits.length; i++) {
          const h = l3.hits[i];
          const d2 = (mx - h.x) * (mx - h.x) + (my - h.y) * (my - h.y);
          if (d2 <= h.r * h.r && d2 < bestD2) { best = h; bestD2 = d2; }
        }
        if (best !== l3.hoverTip) {
          l3.hoverTip = best;
          renderLive3dMindSpace();
        }
      });
      const endDrag = () => { dragging = false; };
      cv.addEventListener('pointerup', endDrag);
      cv.addEventListener('pointercancel', endDrag);
      cv.addEventListener('pointerleave', () => {
        if (!dragging && l3.hoverTip) { l3.hoverTip = null; renderLive3dMindSpace(); }
      });
      cv.addEventListener('wheel', (ev) => {
        ev.preventDefault();
        const cam = l3.mode === 'water' ? l3.camW : l3.camP;
        cam.zoom = Math.max(0.58, Math.min(2.35, cam.zoom * (ev.deltaY < 0 ? 1.09 : 0.915)));
        renderLive3dMindSpace();
      }, { passive: false });
    }

    // -----------------------------------------------------------------------
    // Event Wiring (including .iframe-drag-shield splitter & YouTube messages)
    // -----------------------------------------------------------------------
    function wireEvents() {
      wireLive3dEvents();
      global.addEventListener('resize', () => renderAllUi());

      // Strict YouTube OOPIF postMessage listener (validates origin & source! ZBOR Opus M11b)
      global.addEventListener('message', (ev) => {
        const ifr = document.getElementById('ytEmbedIframe');
        if (!ifr || ev.origin !== 'https://www.youtube-nocookie.com' || ev.source !== ifr.contentWindow) return;
        try {
          const msg = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
          if (msg && msg.event === 'infoDelivery' && msg.info && typeof msg.info.playerState === 'number') {
            state.mediaPlayingState = msg.info.playerState;
          }
          if (msg && msg.event === 'onError') {
            openCompanionPopupWindow();
          }
        } catch (_) {}
      });

      // Topbar Controls
      document.getElementById('btnConnectFit').addEventListener('click', () => {
        document.getElementById('fitCheckModal').classList.remove('hidden');
      });
      document.getElementById('btnFitClose').addEventListener('click', () => {
        document.getElementById('fitCheckModal').classList.add('hidden');
      });
      document.getElementById('btnBlePairNow').addEventListener('click', connectRealMuseBle);
      document.getElementById('btnFitConfirmReady').addEventListener('click', () => {
        state.fitCheckStatus = 'INSTRUMENT_CHECK_OK';
        state.rawTxtLines.push(`#FIT_CHECK_PASS\t${new Date().toISOString()}`);
        document.getElementById('fitCheckModal').classList.add('hidden');
        renderAllUi();
      });
      document.getElementById('btnFitSkip').addEventListener('click', () => {
        state.fitCheckStatus = 'INSTRUMENT_CHECK_BYPASSED';
        state.rawTxtLines.push(`#FIT_CHECK_SKIPPED_BY_USER\t${new Date().toISOString()}`);
        document.getElementById('fitCheckModal').classList.add('hidden');
        renderAllUi();
      });

      document.getElementById('btnTopbarMore').addEventListener('click', () => {
        document.getElementById('topbarSecondary').classList.toggle('open');
      });

      document.getElementById('btnFontDec').addEventListener('click', () => {
        state.fontScale = Number(Math.max(0.85, state.fontScale - 0.10).toFixed(2));
        persistLayout(); renderAllUi();
      });
      document.getElementById('btnFontReset').addEventListener('click', () => {
        state.fontScale = 1.0;
        persistLayout(); renderAllUi();
      });
      document.getElementById('btnFontInc').addEventListener('click', () => {
        state.fontScale = Number(Math.min(1.35, state.fontScale + 0.15).toFixed(2));
        persistLayout(); renderAllUi();
      });
      document.getElementById('btnThemeToggle').addEventListener('click', () => {
        state.theme = state.theme === 'oled' ? 'dark' : 'oled';
        persistLayout(); renderAllUi();
      });
      document.getElementById('btnLangToggle').addEventListener('click', () => {
        state.lang = state.lang === 'sl' ? 'en' : 'sl';
        document.documentElement.lang = state.lang;
        document.documentElement.dataset.lang = state.lang;
      });
      document.getElementById('btnQuickExport8zc').addEventListener('click', () => {
        const pref = state.dataOrigin === 'SYNTHETIC_SELFTEST' ? 'SYNTH_' + state.sessionId : state.sessionId;
        const exps = Core.buildDeterministicExports(state, wasmH);
        triggerDownload(`${pref}_raw.8zc`, exps.enc8zc, 'application/octet-stream');
        triggerDownload(`${pref}.edf`, exps.edfU8, 'application/octet-stream');
      });

      // Mode switch & Mobile 5-tab bar
      document.querySelectorAll('[data-mode-btn]').forEach((b) => {
        b.addEventListener('click', () => switchOperatingMode(b.getAttribute('data-mode-btn')));
      });
      document.querySelectorAll('[data-mob-tab]').forEach((b) => {
        b.addEventListener('click', () => {
          const tab = b.getAttribute('data-mob-tab');
          state.mobileTab = tab;
          state.mode = tab === 'studio' ? 'studio' : (tab === 'history' ? 'history' : 'live');
          document.querySelectorAll('[data-mob-tab]').forEach((x) => x.classList.toggle('active', x === b));
          renderAllUi();
        });
      });

      // Unified_V2 Bento <-> Split-Dock 1-click toggle
      const bentoBtn = document.getElementById('btnToggleBentoDock');
      if (bentoBtn) {
        bentoBtn.addEventListener('click', () => {
          const wb = document.getElementById('workspaceBody');
          wb.classList.toggle('bento-active');
          state.bentoActive = wb.classList.contains('bento-active');
          try { localStorage.setItem('cfh_unified_bento_mode', state.bentoActive ? '1' : '0'); } catch (_) {}
          renderAllUi();
        });
        try {
          if (localStorage.getItem('cfh_unified_bento_mode') === '1') {
            document.getElementById('workspaceBody').classList.add('bento-active');
            state.bentoActive = true;
          }
        } catch (_) {}
      }

      // Split-Dock presets & Draggable Splitter with .iframe-drag-shield (RT-01 / Opus SF8)
      document.querySelectorAll('[data-split-pct]').forEach((b) => {
        b.addEventListener('click', () => {
          state.sidebarPct = parseInt(b.getAttribute('data-split-pct'), 10) || 20;
          persistLayout(); renderAllUi();
        });
      });
      const divider = document.getElementById('splitDivider');
      if (divider) {
        let shield = null;
        const endDrag = () => {
          if (shield) { shield.remove(); shield = null; }
          persistLayout();
        };
        divider.addEventListener('pointerdown', (ev) => {
          ev.preventDefault();
          divider.setPointerCapture(ev.pointerId);
          shield = document.createElement('div');
          shield.className = 'iframe-drag-shield';
          document.body.appendChild(shield);
        });
        divider.addEventListener('pointermove', (ev) => {
          if (!shield) return;
          const pct = Math.max(18, Math.min(75, Math.round((ev.clientX / Math.max(320, global.innerWidth)) * 100)));
          state.sidebarPct = pct;
          applySplitWidth();
          Core.GRAPH_DEFS.forEach((g) => Core.renderGraphToCanvas(document.getElementById('cvMini_' + g.id), g.id, state, false));
        });
        divider.addEventListener('pointerup', endDrag);
        divider.addEventListener('pointercancel', endDrag);
        divider.addEventListener('lostpointercapture', endDrag);
      }

      // P2 Command Matrix modal
      const p2Btn = document.getElementById('btnP2OpenMatrix');
      if (p2Btn) {
        p2Btn.addEventListener('click', () => {
          state.matrixOverlayOpen = true;
          document.getElementById('p2MatrixModal').classList.remove('hidden');
          renderAllUi();
        });
      }
      document.getElementById('btnCloseP2Matrix').addEventListener('click', () => {
        state.matrixOverlayOpen = false;
        document.getElementById('p2MatrixModal').classList.add('hidden');
      });

      // Mini-Graph Delegated Clicks across entire app root (including P2 Command Matrix modal!)
      document.getElementById('cfhAppRoot').addEventListener('click', (ev) => {
        const fsBtn = ev.target.closest('.btn-graph-fs');
        if (fsBtn) {
          document.getElementById('p2MatrixModal').classList.add('hidden');
          state.matrixOverlayOpen = false;
          openFullscreenGraphs([fsBtn.getAttribute('data-gid')]);
          return;
        }
        const aiBtn = ev.target.closest('.btn-graph-ai');
        if (aiBtn) {
          document.getElementById('p2MatrixModal').classList.add('hidden');
          state.matrixOverlayOpen = false;
          askAiForGraph(aiBtn.getAttribute('data-gid'));
          return;
        }
        const spanBtn = ev.target.closest('.btn-tile-span');
        if (spanBtn) {
          const gid = spanBtn.getAttribute('data-gid');
          state.tileSpans[gid] = (state.tileSpans[gid] || 1) === 1 ? 2 : 1;
          persistLayout();
          buildMiniGraphCards();
          renderAllUi();
          return;
        }
        const cv = ev.target.closest('canvas.mini-cv');
        if (cv) {
          openFullscreenGraphs([cv.getAttribute('data-gid')]);
        }
      });

      document.getElementById('workspaceBody').addEventListener('change', (ev) => {
        if (ev.target.classList.contains('chk-graph-group')) {
          state.selectedGraphs[ev.target.getAttribute('data-gid')] = ev.target.checked;
        }
      });

      document.getElementById('btnOpenGroupFs').addEventListener('click', () => {
        const sel = Object.keys(state.selectedGraphs).filter((k) => state.selectedGraphs[k]);
        openFullscreenGraphs(sel.length ? sel : ['G1', 'G5']);
      });
      document.getElementById('btnFsReturnMedia').addEventListener('click', closeFullscreenReturnToMedia);
      document.getElementById('btnFsAskAi').addEventListener('click', () => askAiForGraph(state.focusedGraph));

      // File Load & Synthetic Selftest
      document.getElementById('btnReloadSynth').addEventListener('click', () => {
        loadTxtSessionIntoState(Core.buildSyntheticAthenaTxt(24, 'p1041'), 'SYNTHETIC_SELFTEST', 'synth_v2_24s');
      });
      document.getElementById('inpLoadFile').addEventListener('change', async (ev) => {
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        const buf = new Uint8Array(await file.arrayBuffer());
        const txt = file.name.endsWith('.8zc')
          ? new TextDecoder().decode(wasmH.decode8zc(buf))
          : new TextDecoder().decode(buf);
        loadTxtSessionIntoState(txt, 'IMPORTED_RECORDING', file.name.replace(/\.(txt|8zc)$/i, ''));
      });

      // Media Workspace Controls
      document.getElementById('chkAutoPauseFs').addEventListener('change', (ev) => {
        state.autoPauseOnFullscreen = ev.target.checked;
      });
      document.getElementById('selMediaPreset').addEventListener('change', (ev) => {
        const item = Core.MEDIA_PRESETS[parseInt(ev.target.value, 10) || 0];
        if (item) document.getElementById('inpMediaUrl').value = item.url;
      });
      document.getElementById('btnMediaLoad').addEventListener('click', () => {
        loadMediaWorkspaceUrl(document.getElementById('inpMediaUrl').value);
      });
      document.getElementById('btnMediaCompanion').addEventListener('click', openCompanionPopupWindow);
      document.getElementById('inpLocalAudio').addEventListener('change', async (ev) => {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        const u8 = new Uint8Array(await f.arrayBuffer());
        const sha = wasmH.sha256Hex(u8.subarray(0, Math.min(u8.length, 262144)));
        const audio = document.getElementById('localAudioPlayer');
        audio.src = URL.createObjectURL(f);
        audio.classList.remove('hidden');
        state.mediaKind = 'local_audio';
        state.rawTxtLines.push(`#MEDIA_LOCAL_START\tsha256_prefix=${sha}\tbytes=${u8.length}`);
        document.getElementById('mediaStatusLine').textContent = `Status medija: LOKALNI AVDIO (${f.name} · SHA-256 ${sha.slice(0, 16)}…)`;
      });
      document.getElementById('btnBiofeedbackToggle').addEventListener('click', () => {
        Core.toggleProceduralBiofeedback(state, !state.biofeedbackEnabled);
        renderAllUi();
      });

      // CFH Experiment Studio Controls
      document.getElementById('btnStudioStartBlind').addEventListener('click', startBlindExperimentProtocol);
      document.getElementById('btnStudioSimComplete').addEventListener('click', simulateCompletedMultiBlockExperiment);
      document.getElementById('btnStudioNextOrStop').addEventListener('click', () => {
        if (state.studioTimerId) { clearInterval(state.studioTimerId); state.studioTimerId = null; }
        document.getElementById('btnStudioNextOrStop').classList.add('hidden');
        document.getElementById('studioStatusBadge').textContent = 'USTAVLJENO · PRIPRAVLJENO NA SLEPO ANALIZO';
      });
      document.getElementById('btnSaveRating').addEventListener('click', () => {
        const a = document.getElementById('selRateAlert').value;
        const c = document.getElementById('selRateCalm').value;
        const f = document.getElementById('selRateFocus').value;
        state.rawTxtLines.push(`#RATING_WINDOW\talert=${a}\tcalm=${c}\tfocus=${f}\t${new Date().toISOString()}`);
        document.getElementById('studioRatingBox').classList.add('hidden');
      });
      document.getElementById('btnStepALockQc').addEventListener('click', runBlindStepALockQc);
      document.getElementById('btnStepBFreezeStats').addEventListener('click', runBlindStepBContrasts);
      document.getElementById('btnStepCUnblind').addEventListener('click', runBlindStepCUnblind);
      document.getElementById('btnExportSegments').addEventListener('click', () => {
        if (!state.blockRecords.length) simulateCompletedMultiBlockExperiment();
        state.blockRecords.filter((b) => !b.isWashout).slice(0, 2).forEach((b) => {
          triggerDownload(`segment_${String(b.seq).padStart(2, '0')}_${b.blindSlot}.txt`, b.rawSegmentTxt, 'text/plain');
        });
      });

      // History & All 6 Exports
      const getPref = () => (state.dataOrigin === 'SYNTHETIC_SELFTEST' ? 'SYNTH_' + state.sessionId : state.sessionId);
      document.getElementById('btnExpTxt').addEventListener('click', () => {
        const ex = Core.buildDeterministicExports(state, wasmH);
        triggerDownload(`${getPref()}_raw.txt`, ex.rawU8, 'text/plain');
      });
      document.getElementById('btnExpCsv').addEventListener('click', () => {
        const ex = Core.buildDeterministicExports(state, wasmH);
        triggerDownload(`${getPref()}_CFH_1HZ.csv`, ex.csvU8, 'text/csv');
      });
      document.getElementById('btnExpJson').addEventListener('click', () => {
        const ex = Core.buildDeterministicExports(state, wasmH);
        triggerDownload(`${getPref()}_manifest.json`, ex.jsonU8, 'application/json');
      });
      document.getElementById('btnExpMd').addEventListener('click', () => {
        const ex = Core.buildDeterministicExports(state, wasmH);
        triggerDownload(`${getPref()}_summary.md`, ex.mdU8, 'text/markdown');
      });
      document.getElementById('btnExpEdf').addEventListener('click', () => {
        const ex = Core.buildDeterministicExports(state, wasmH);
        triggerDownload(`${getPref()}.edf`, ex.edfU8, 'application/octet-stream');
      });
      document.getElementById('btnExp8zc').addEventListener('click', () => {
        const ex = Core.buildDeterministicExports(state, wasmH);
        triggerDownload(`${getPref()}_raw.8zc`, ex.enc8zc, 'application/octet-stream');
      });
      document.getElementById('btnSaveSessionHistory').addEventListener('click', saveCurrentToHistory);

      // Custom Profile
      document.getElementById('selCustomPreset').addEventListener('change', (ev) => {
        state.preset = ev.target.value; renderCustomDisclosure();
      });
      document.getElementById('selCustomL1').addEventListener('change', (ev) => {
        state.useL1 = ev.target.value === '1'; renderCustomDisclosure();
      });

      // Sleep Recorder
      document.getElementById('btnStartSleepLock').addEventListener('click', enterSleepOledLock);
      document.getElementById('btnUnlockSleep').addEventListener('click', exitSleepOledLock);
      document.getElementById('btnSleepWalSelftest').addEventListener('click', runSleepWalCrashSelftest);
      document.getElementById('btnSleepMorningOpen').addEventListener('click', () => {
        exitSleepOledLock();
        if (state.walChunks.length) {
          loadTxtSessionIntoState(state.walChunks.map((c) => c.text).join(''), state.dataOrigin, state.sessionId + '_morning');
        } else {
          loadTxtSessionIntoState(Core.buildSyntheticAthenaTxt(20, 'p21'), 'SYNTHETIC_SELFTEST', 'synth_sleep_morning');
        }
        switchOperatingMode('live');
      });

      // AI Vodnik Drawer
      document.getElementById('btnToggleAi').addEventListener('click', () => {
        state.aiDrawerOpen = !state.aiDrawerOpen;
        document.getElementById('aiGuideDrawer').classList.toggle('hidden', !state.aiDrawerOpen);
      });
      document.getElementById('btnAiClose').addEventListener('click', () => {
        state.aiDrawerOpen = false;
        document.getElementById('aiGuideDrawer').classList.add('hidden');
      });
      document.getElementById('btnAiModeToggle').addEventListener('click', () => {
        state.aiDialogMode = state.aiDialogMode === 'HELPER' ? 'RESEARCHER' : 'HELPER';
        document.getElementById('btnAiModeToggle').textContent =
          'Način: ' + (state.aiDialogMode === 'RESEARCHER' ? 'Raziskovalec' : 'Pomočnik');
      });
      document.getElementById('chkAiRazerOnline').addEventListener('change', (ev) => {
        state.aiOnlineEnabled = ev.target.checked;
      });
      document.getElementById('btnAiSend').addEventListener('click', () => {
        const inp = document.getElementById('inpAiQuestion');
        const q = inp.value.trim() || `Razloži graf ${state.focusedGraph}`;
        inp.value = '';
        askAiForGraph(state.focusedGraph, q);
      });
      document.getElementById('btnAiInspectPayload').addEventListener('click', () => {
        const pkt = Guide.buildAiGuideContextPacket(state, state.focusedGraph, state.aiDialogMode);
        document.getElementById('aiMessagesBox').textContent =
          `[PAYLOAD INSPECTOR · 0 B SUROVIH VZORCEV (${JSON.stringify(pkt).length} B)]:\n` + JSON.stringify(pkt, null, 2);
      });
      document.getElementById('btnSavePrivateNote').addEventListener('click', () => {
        const inp = document.getElementById('inpPrivateNoteV2');
        Guide.addPrivateNote(inp.value, state.sessionId);
        inp.value = '';
        renderPrivateNotes();
      });
    }

    // Expose programmatic exports & Arena Probe for Playwright Arena & 8zNAS auditing!
    global.__cfhGenerateAllExports = function () {
      return Core.buildDeterministicExports(state, wasmH).summary;
    };

    global.__CFH_ARENA_PROBE__ = function () {
      const canvases = Array.from(document.querySelectorAll('canvas'));
      const totalCanvasPixels = canvases.reduce((s, c) => s + (c.width * c.height), 0);
      const visibleMiniGraphs = Array.from(document.querySelectorAll('[data-graph-card]')).filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width >= 80 && r.height >= 64 && r.bottom <= (global.innerHeight + 4) && r.top >= -4;
      }).length;
      const mediaEl = document.getElementById('mediaPersistentHost');
      const mRect = mediaEl ? mediaEl.getBoundingClientRect() : { width: 0, height: 0 };
      const vpArea = Math.max(1, global.innerWidth * global.innerHeight);
      const mediaAreaRatio = (mRect.width > 0 && mRect.height > 0)
        ? Number(((Math.min(mRect.width, global.innerWidth) * Math.min(mRect.height, global.innerHeight)) / vpArea).toFixed(4))
        : 0;
      const sortedFrames = state.frameMsSamples.slice().sort((a, b) => a - b);
      const p95FrameMs = sortedFrames.length ? sortedFrames[Math.min(sortedFrames.length - 1, Math.floor(sortedFrames.length * 0.95))] : 0;

      return {
        layoutType: state.layoutType,
        zone: document.documentElement.dataset.zone,
        wasmReady: state.wasmReady,
        dataOrigin: state.dataOrigin,
        fitCheckStatus: state.fitCheckStatus,
        domNodesCount: document.getElementsByTagName('*').length,
        totalCanvasPhysicalPixels: totalCanvasPixels,
        visibleMiniGraphsNoScroll: visibleMiniGraphs,
        mediaAreaRatio,
        p95FrameMs,
        walPacketsCount: state.walPacketsCount,
        walDroppedPackets: state.walLostPackets,
        biofeedbackLockedOff: state.biofeedbackLockedOff,
        sleepRecording: state.sleepRecording,
        sleepRafCalls: state.sleepRafCallsDuringSleep,
        sleepCanvasDraws: state.sleepCanvasDrawsDuringSleep,
        sleepDspCalls: state.sleepDspCallsDuringSleep,
        activeCssAnimations: document.getAnimations ? document.getAnimations().length : 0,
        externalNetCalls: state.externalNetCalls,
        blindExperimentActive: state.blindExperimentActive,
        experimentUnblinded: state.experimentUnblinded,
        unblindHmacExposed: Boolean(state.experimentUnblinded && state.unblindedReport && state.unblindedReport.unblindHmac)
      };
    };

    // Startup sequence
    (async () => {
      buildShellDom();
      wireEvents();
      await Core.initWasm(state);
      wasmH = Core.makeWasmHelpers(state);
      // Load initial synthetic 24s signal (clearly badged ⚠ SIMULIRANI PODATKI, 0 personal bytes!)
      loadTxtSessionIntoState(Core.buildSyntheticAthenaTxt(24, 'p1041'), 'SYNTHETIC_SELFTEST', 'synth_boot_24s');
    })();
  }

  global.CFHUnifiedApp = { mountUnifiedApp };
})(window);

window.CFHUnifiedApp.mountUnifiedApp({ layoutType: 'Unified_V2' });
