/**
 * 3D-WAVe Interactive Upgrade Module (WH-32):
 *  1) Interactive Mission Comparator (2 of 12 Models vs. R4 Torpedo AUV Baseline)
 *     + JSON / Markdown Export & Clipboard Copy
 *  2) Upgraded ISO-128 Technical Drawing Viewer (T0..T4 Lightbox + Zoom/Pan + Pinch
 *     + Keyboard Esc / +/- / 0 / Arrows + SL/EN Toggle + Vector SVG/WebP Toggle)
 *
 * Zero external dependencies. Requires window.WAVePhysics (wave-physics.js).
 */
(function (root) {
  'use strict';

  var P = root.WAVePhysics;
  if (!P) return;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getLang() {
    return (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('en') === 0 ? 'en' : 'sl';
  }

  function fmt(n, d) {
    if (n == null || !Number.isFinite(n)) return 'N/A';
    var s = n.toFixed(d);
    return getLang() === 'en' ? s : s.replace('.', ',');
  }

  function fmtInt(n) {
    if (n == null || !Number.isFinite(n)) return 'N/A';
    var r = Math.round(n);
    var s = String(r);
    var sep = getLang() === 'en' ? ',' : '.';
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  }

  /* =========================================================================
     A. INJECT STYLES FOR MISSION COMPARATOR, LIGHTBOX ZOOM/PAN, A11Y & MOBILE
     ========================================================================= */
  function injectUpgradeStyles() {
    if (document.getElementById('wh32UpgradeStyles')) return;
    var style = document.createElement('style');
    style.id = 'wh32UpgradeStyles';
    style.textContent = [
      /* ── Focus-visible & Reduced Motion (a11y) ── */
      ':focus-visible { outline: 2px solid var(--acc-cyan); outline-offset: 2px; }',
      '@media (prefers-reduced-motion: reduce) {',
      '  html { scroll-behavior: auto !important; }',
      '  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }',
      '}',

      /* ── Light-theme contrast fixes for legacy hard-coded dark blocks ── */
      'html[data-theme="light"] .layer3-fold { background: var(--bg-card) !important; border-color: var(--border-col) !important; color: var(--text-main) !important; }',
      'html[data-theme="light"] .layer3-fold > summary { color: var(--text-main) !important; }',
      'html[data-theme="light"] .layer3-fold-body { color: var(--text-muted) !important; }',
      'html[data-theme="light"] .df-fold-bar { background: var(--bg-elev) !important; color: var(--text-main) !important; }',
      'html[data-theme="light"] .df-fold-bar > summary { color: var(--text-main) !important; }',
      'html[data-theme="light"] .df-art-disclaimer { background: rgba(181,124,0,0.08) !important; }',
      'html[data-theme="light"] .df-art-disclaimer-text { color: var(--text-main) !important; }',
      'html[data-theme="light"] .df-pillar-card,',
      'html[data-theme="light"] .df-cad-card,',
      'html[data-theme="light"] .df-photo-card,',
      'html[data-theme="light"] .df-v4-card { background: var(--bg-card-alt) !important; }',
      'html[data-theme="light"] .df-t0-hero { background: linear-gradient(145deg, rgba(0,119,182,0.06), var(--bg-card-alt)) !important; }',
      'html[data-theme="light"] .df-title, html[data-theme="light"] .df-t0-title,',
      'html[data-theme="light"] .df-cad-card h4, html[data-theme="light"] .df-photo-title,',
      'html[data-theme="light"] .df-pillar-head { color: var(--text-main) !important; }',
      'html[data-theme="light"] .df-lead, html[data-theme="light"] .df-t0-desc,',
      'html[data-theme="light"] .df-cad-card p, html[data-theme="light"] .df-photo-desc,',
      'html[data-theme="light"] .df-pillar-desc { color: var(--text-muted) !important; }',
      'html[data-theme="light"] .lb-body { background: #e8eef5 !important; }',

      /* ── Mobile (390x844) Zero-Overflow & >=44px Touch Targets ── */
      '@media (max-width: 767px) {',
      '  .btn-action, .mc-preset-btn, .mc-select, .lb-ctrl-btn { min-height: 44px; padding-left: 0.75rem; padding-right: 0.75rem; }',
      '  .nav-pill { min-height: 40px; display: inline-flex; align-items: center; }',
      '  input[type="range"] { height: 10px; margin: 12px 0; }',
      '  input[type="range"]::-webkit-slider-thumb { width: 26px; height: 26px; }',
      '  .topbar { position: sticky; top: 0; }',
      '  .topbar .w-44 { width: 100% !important; max-width: 100%; }',
      '  .lb-overlay { padding: 0.4rem; }',
      '  .lb-box { max-height: 96vh; border-radius: 0.75rem; }',
      '}',

      /* ── Mission Comparator Styles ── */
      '#missionComparator {',
      '  margin-top: 1.5rem;',
      '  padding: 1.25rem;',
      '  border-radius: 0.95rem;',
      '  border: 1px solid var(--acc-cyan);',
      '  background: var(--bg-card-alt);',
      '  min-width: 0;',
      '}',
      '@media (max-width: 639px) { #missionComparator { padding: 0.9rem; } }',
      '.mc-header { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 0.75rem; margin-bottom: 0.85rem; }',
      '.mc-trl-bar { padding: 0.65rem 0.9rem; border-radius: 0.65rem; border-left: 4px solid var(--acc-gold); background: var(--bg-elev); font-size: 0.78rem; color: var(--text-muted); margin-bottom: 1rem; }',
      '.mc-presets { display: flex; flex-wrap: wrap; gap: 0.45rem; margin-bottom: 1rem; }',
      '.mc-preset-btn { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.42rem 0.72rem; border-radius: 0.55rem; font-size: 0.75rem; font-weight: 700; cursor: pointer; border: 1px solid var(--border-strong); background: var(--bg-card); color: var(--text-main); transition: border-color 0.16s ease, background 0.16s ease; }',
      '.mc-preset-btn:hover { border-color: var(--acc-cyan); }',
      '.mc-preset-btn.active { background: rgba(56,200,255,0.16); border-color: var(--acc-cyan); color: var(--acc-cyan); }',
      'html[data-theme="light"] .mc-preset-btn.active { background: rgba(0,119,182,0.12); color: var(--acc-cyan); }',

      '.mc-selectors { display: grid; grid-template-columns: 1fr; gap: 0.75rem; margin-bottom: 1rem; align-items: end; }',
      '@media (min-width: 768px) { .mc-selectors { grid-template-columns: 1fr auto 1fr auto; } }',
      '.mc-field { display: flex; flex-direction: column; gap: 0.3rem; min-width: 0; }',
      '.mc-label { font-size: 0.74rem; font-weight: 700; color: var(--text-muted); }',
      '.mc-select { width: 100%; padding: 0.5rem 0.65rem; border-radius: 0.55rem; border: 1px solid var(--border-strong); background: var(--bg-card); color: var(--text-main); font-size: 0.82rem; font-weight: 600; cursor: pointer; }',

      '.mc-sliders { display: grid; grid-template-columns: 1fr; gap: 0.75rem; margin-bottom: 1rem; padding: 0.9rem; border-radius: 0.75rem; background: var(--bg-card); border: 1px solid var(--border-col); }',
      '@media (min-width: 640px) { .mc-sliders { grid-template-columns: repeat(2, minmax(0, 1fr)); } }',
      '@media (min-width: 1024px) { .mc-sliders { grid-template-columns: repeat(5, minmax(0, 1fr)); } }',
      '.mc-slider-item { min-width: 0; }',
      '.mc-slider-top { display: flex; justify-content: space-between; align-items: baseline; gap: 0.35rem; font-size: 0.73rem; margin-bottom: 0.2rem; }',

      '.mc-verdict { padding: 0.85rem 1rem; border-radius: 0.75rem; border: 1px solid var(--border-strong); background: var(--bg-elev); margin-bottom: 1rem; font-size: 0.82rem; line-height: 1.5; }',
      '.mc-verdict.v-wave { border-left: 4px solid var(--acc-green); }',
      '.mc-verdict.v-torp { border-left: 4px solid var(--acc-orange); }',
      '.mc-verdict.v-air { border-left: 4px solid var(--acc-purple); }',

      '.mc-cards { display: grid; grid-template-columns: 1fr; gap: 0.9rem; }',
      '@media (min-width: 1024px) { .mc-cards { grid-template-columns: repeat(3, minmax(0, 1fr)); } }',
      '.mc-card { padding: 1rem; border-radius: 0.8rem; background: var(--bg-card); border: 1px solid var(--border-col); display: flex; flex-direction: column; gap: 0.55rem; min-width: 0; }',
      '.mc-card.is-winner { border-color: var(--acc-green); box-shadow: 0 0 0 1px rgba(84,212,138,0.28); }',
      '.mc-card.is-ref { border-color: var(--acc-gold); }',
      '.mc-row { display: flex; justify-content: space-between; align-items: baseline; gap: 0.5rem; font-size: 0.76rem; border-bottom: 1px dashed var(--border-col); padding-bottom: 0.28rem; }',
      '.mc-row:last-child { border-bottom: none; padding-bottom: 0; }',
      '.mc-row span { color: var(--text-muted); }',
      '.mc-row strong { text-align: right; color: var(--text-main); }',

      '.mc-bar-wrap { height: 12px; width: 100%; border-radius: 999px; overflow: hidden; background: var(--bg-elev); display: flex; border: 1px solid var(--border-col); }',
      '.mc-bar-transit { background: var(--acc-cyan); height: 100%; }',
      '.mc-bar-station { background: var(--acc-orange); height: 100%; }',
      '.mc-bar-legend { display: flex; flex-wrap: wrap; gap: 0.65rem; font-size: 0.7rem; color: var(--text-soft); }',

      '.mc-export-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.65rem; margin-top: 1rem; padding-top: 0.85rem; border-top: 1px solid var(--border-col); }',
      '.mc-toast { font-size: 0.74rem; color: var(--acc-green); font-weight: 700; min-height: 1.2em; }',

      /* ── Upgraded Zoom/Pan ISO-128 Lightbox ── */
      '#visLightbox .lb-box { max-width: 1280px; width: 100%; height: min(92vh, 900px); }',
      '#visLightbox .lb-stage { position: relative; flex: 1 1 auto; overflow: hidden; display: flex; align-items: center; justify-content: center; background: #040812; user-select: none; touch-action: none; }',
      'html[data-theme="light"] #visLightbox .lb-stage { background: #dfe7f1; }',
      '#visLightbox.is-cad .lb-stage { background: #eef3f9; }',
      '#visLightbox .lb-stage.can-pan { cursor: grab; }',
      '#visLightbox .lb-stage.is-panning { cursor: grabbing; }',
      '#visLightbox #visLbImg { max-width: 96%; max-height: 96%; width: auto; height: auto; transform-origin: center center; transition: transform 0.08s ease-out; pointer-events: none; will-change: transform; }',
      '#visLightbox .lb-stage.is-panning #visLbImg { transition: none; }',
      '#visLightbox .lb-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.5rem 1rem; border-top: 1px solid var(--border-col); font-size: 0.72rem; color: var(--text-soft); background: var(--bg-card); }',
      '#visLightbox .lb-zoom-val { min-width: 3.2rem; text-align: center; font-weight: 700; color: var(--acc-cyan); }'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* =========================================================================
     B. INTERACTIVE MISSION COMPARATOR (2 OF 12 MODELS vs R4 TORPEDO AUV)
     ========================================================================= */
  var PRESETS = {
    dam_wreck: {
      sl: '⚓ Inšpekcija jezu / razbitine (20 m · 8 h)',
      en: '⚓ Dam / Wreck Inspection (20 m · 8 h)',
      modelA: 'wv56', modelB: 'wv120',
      depth_m: 20, current_mps: 1.0, transit_km: 1.5, speed_mps: 1.3, station_h: 8.0, use_suction_lock: true
    },
    straight_transit: {
      sl: '🌊 Dolgi ravni tranzit (R4 test 3,77×)',
      en: '🌊 Long Straight Transit (R4 3.77× Test)',
      modelA: 'wv56', modelB: 'wv120',
      depth_m: 30, current_mps: 0.2, transit_km: 18.0, speed_mps: 1.5, station_h: 0.0, use_suction_lock: true
    },
    hull_perch: {
      sl: '🚢 Bočni priklop na trup ladje (12 m · 10 h)',
      en: '🚢 Ship-Hull Perch Survey (12 m · 10 h)',
      modelA: 'wv56', modelB: 'wv30',
      depth_m: 12, current_mps: 1.1, transit_km: 0.8, speed_mps: 1.2, station_h: 10.0, use_suction_lock: true
    },
    deep_500m: {
      sl: '🌑 Globoka razbitina 500 m (ASME VIII-2)',
      en: '🌑 Deep Wreck 500 m (ASME VIII-2)',
      modelA: 'wv120', modelB: 'wv163',
      depth_m: 500, current_mps: 0.5, transit_km: 3.0, speed_mps: 1.4, station_h: 6.0, use_suction_lock: true
    }
  };

  var mcState = {
    preset: 'dam_wreck',
    modelA: 'wv56',
    modelB: 'wv120',
    depth_m: 20,
    current_mps: 1.0,
    transit_km: 1.5,
    speed_mps: 1.3,
    station_h: 8.0,
    use_suction_lock: true,
    lastComparison: null
  };

  function statusBadgeHtml(status, lang) {
    var en = lang === 'en';
    var map = {
      PASS_MODEL_TARGET: { cls: 'b-sito', sl: 'OK (model)', en: 'OK (model)' },
      ABOVE_RATED_TARGET: { cls: 'b-hipoteza', sl: 'Nad ciljno globino', en: 'Above rated target' },
      BELOW_TARGET_SF: { cls: 'b-hipoteza', sl: 'Nizek SF (<tarča)', en: 'Low SF (<target)' },
      COLLAPSE_RISK: { cls: 'b-nogo', sl: 'NEVARNOST PORUŠITVE', en: 'COLLAPSE RISK' },
      AERIAL_ENVELOPE: { cls: 'b-numericni', sl: 'Zračna ovojnica', en: 'Aerial envelope' },
      SUCTION_HOLD_OK: { cls: 'b-sito', sl: 'PRIJEM OK (SF≥3)', en: 'HOLD OK (SF≥3)' },
      SHEAR_EXCEEDED_ACTIVE_ASSIST: { cls: 'b-nogo', sl: 'ZDRS → AKTIVNI POGON', en: 'SLIP → ACTIVE THRUST' },
      NO_SUCTION_MODULE: { cls: 'b-hipoteza', sl: 'Brez priseska', en: 'No suction pad' },
      CAVITATION_FREE_MODEL: { cls: 'b-sito', sl: 'Brez kavitacije (model)', en: 'Cavitation-free (model)' },
      CAVITATION_CAUTION: { cls: 'b-hipoteza', sl: 'Pozor: blizu kavitacije', en: 'Caution: near cavitation' },
      CAVITATION_RISK: { cls: 'b-nogo', sl: 'TVEGANJE KAVITACIJE', en: 'CAVITATION RISK' },
      IDLE: { cls: 'b-izpeljava', sl: 'Mirovanje', en: 'Idle' },
      N_A_AIR: { cls: 'b-numericni', sl: 'Zrak (N/A)', en: 'Air (N/A)' }
    };
    var item = map[status] || { cls: 'b-hipoteza', sl: status, en: status };
    return '<span class="badge ' + item.cls + '">' + esc(en ? item.en : item.sl) + '</span>';
  }

  function renderMissionComparator() {
    var host = document.getElementById('missionComparator');
    if (!host) return;
    var lang = getLang();
    var en = lang === 'en';
    var comp = P.compareMission(mcState.modelA, mcState.modelB, {
      depth_m: mcState.depth_m,
      current_mps: mcState.current_mps,
      transit_km: mcState.transit_km,
      speed_mps: mcState.speed_mps,
      station_h: mcState.station_h,
      use_suction_lock: mcState.use_suction_lock
    });
    mcState.lastComparison = comp;

    var a = comp.modelA;
    var b = comp.modelB;
    var t = comp.torpedoRef;

    // Update header & static labels for current language
    var hTitle = document.getElementById('mcTitle');
    if (hTitle) hTitle.textContent = en
      ? 'Mission Comparator · 12-Model 3D-WAVe Family vs. R4 Torpedo AUV Baseline'
      : 'Primerjalnik misij · 12-modelna družina 3D-WAVe proti R4 referenčnemu torpednemu AUV';

    var trlBar = document.getElementById('mcTrlBar');
    if (trlBar) {
      trlBar.innerHTML = en
        ? '<strong>Epistemic Status (' + esc(P.TRL_STATUS) + '):</strong> Coupled 1D BEMT + ASME VIII-2 + hydrostatic model compared honestly against an equal-displacement streamlined torpedo AUV (<strong>' + fmt(P.SPHERE_TORPEDO_DRAG_TAX, 2) + '×</strong> spherical transit drag tax). <code>0 W</code> SUCTION-LOCK applies strictly during closed check-valve passive hold; <code>0.003–0.14 W</code> reflects periodic re-prime cycles.'
        : '<strong>Epistemični status (' + esc(P.TRL_STATUS) + '):</strong> Sklopljeni 1D BEMT + ASME VIII-2 + hidrostatični model v pošteni R4 primerjavi proti torpednemu AUV enakega izpodriva (<strong>' + fmt(P.SPHERE_TORPEDO_DRAG_TAX, 2) + '×</strong> sferni tranzitni davek). <code>0 W</code> pri SUCTION-LOCK velja izključno med pasivnim držanjem zaprtega ventila; <code>0,003–0,14 W</code> je povprečje periodičnega dopolnjevanja.';
    }

    // Update preset buttons
    document.querySelectorAll('.mc-preset-btn').forEach(function (btn) {
      var pid = btn.getAttribute('data-preset');
      if (PRESETS[pid]) btn.textContent = en ? PRESETS[pid].en : PRESETS[pid].sl;
      btn.classList.toggle('active', pid === mcState.preset);
      btn.setAttribute('aria-pressed', pid === mcState.preset ? 'true' : 'false');
    });

    // Update select options labels for language
    ['mcModelA', 'mcModelB'].forEach(function (selId, idx) {
      var sel = document.getElementById(selId);
      if (!sel) return;
      var curVal = idx === 0 ? mcState.modelA : mcState.modelB;
      if (sel.options.length !== P.MODEL_SPECS.length || sel.dataset.lang !== lang) {
        sel.innerHTML = P.MODEL_SPECS.map(function (m) {
          var medTag = m.medium === 'water' ? (en ? 'Water' : 'Voda')
            : (m.medium === 'air' ? (en ? 'Air' : 'Zrak') : (en ? 'Dual' : 'Dvomedijski'));
          return '<option value="' + esc(m.id) + '">' + esc(m.code + ' — ' + (en ? m.name_en : m.name_sl) + ' [' + medTag + ']') + '</option>';
        }).join('');
        sel.dataset.lang = lang;
      }
      sel.value = curVal;
    });

    // Update labels & readouts
    var lblMap = en ? {
      mcLblA: 'Model A (Primary vs. R4 Torpedo)',
      mcLblB: 'Model B (Second 3D-WAVe Unit)',
      mcLblDepth: 'Depth:',
      mcLblCurr: 'Current / Wind:',
      mcLblDist: 'Transit Distance:',
      mcLblSpd: 'Cruise Speed:',
      mcLblHold: 'Station-Keep / Perch:',
      mcSwapBtn: '⇄ Swap',
      mcExportJson: '⬇ Export JSON',
      mcExportMd: '⬇ Export Markdown',
      mcCopyMd: '📋 Copy Markdown'
    } : {
      mcLblA: 'Model A (glavni proti R4 torpedu)',
      mcLblB: 'Model B (drugi 3D-WAVe model)',
      mcLblDepth: 'Globina:',
      mcLblCurr: 'Tok / veter:',
      mcLblDist: 'Razdalja tranzita:',
      mcLblSpd: 'Hitrost plovbe:',
      mcLblHold: 'Trajanje postanka:',
      mcSwapBtn: '⇄ Zamenjaj',
      mcExportJson: '⬇ Izvozi JSON',
      mcExportMd: '⬇ Izvozi Markdown',
      mcCopyMd: '📋 Kopiraj Markdown'
    };
    Object.keys(lblMap).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = lblMap[id];
    });

    var slBtn = document.getElementById('mcSuctionToggle');
    if (slBtn) {
      slBtn.classList.toggle('btn-active', mcState.use_suction_lock);
      slBtn.setAttribute('aria-pressed', mcState.use_suction_lock ? 'true' : 'false');
      slBtn.textContent = en
        ? ('SUCTION-LOCK: ' + (mcState.use_suction_lock ? 'ON (0.003–0.14 W)' : 'OFF (Active Hover)'))
        : ('SUCTION-LOCK: ' + (mcState.use_suction_lock ? 'VKLOPLJEN (0,003–0,14 W)' : 'IZKLOPLJEN (Aktivno lebdenje)'));
    }

    var setTxt = function (id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; };
    setTxt('mcValDepth', fmt(mcState.depth_m, 0) + ' m');
    setTxt('mcValCurr', fmt(mcState.current_mps, 2) + ' m/s');
    setTxt('mcValDist', fmt(mcState.transit_km, 1) + ' km');
    setTxt('mcValSpd', fmt(mcState.speed_mps, 2) + ' m/s');
    setTxt('mcValHold', fmt(mcState.station_h, 1) + ' h');

    // Honest R4 Verdict banner
    var verdictEl = document.getElementById('mcVerdict');
    if (verdictEl) {
      verdictEl.className = 'mc-verdict';
      var beTxt = comp.breakeven_station_h_A_vs_torpedo != null
        ? (fmt(comp.breakeven_station_h_A_vs_torpedo, 2) + ' h')
        : (en ? 'N/A (no station power advantage)' : 'N/A (brez prednosti pri postanku)');
      if (comp.verdict === 'WAVe_A_WINS_VIA_SUCTION_LOCK') {
        verdictEl.classList.add('v-wave');
        verdictEl.innerHTML = en
          ? '<strong style="color:var(--acc-green);">R4 Verdict: ' + esc(a.spec.code) + ' wins total mission energy via SUCTION-LOCK!</strong> Despite paying the honest <strong>' + fmt(a.drag_tax_vs_torpedo, 2) + '×</strong> spherical transit drag tax, passive anchoring (' + fmt(a.P_station_prop_W, 3) + ' W avg vs. ' + fmt(a.P_station_active_prop_W, 1) + ' W active hover) saves <strong>' + fmt(a.E_suction_saved_Wh, 0) + ' Wh</strong> and beats the R4 Torpedo AUV after <strong>' + beTxt + '</strong> of perching (' + fmt(a.E_total_Wh, 0) + ' Wh vs. ' + fmt(t.E_total_Wh, 0) + ' Wh).'
          : '<strong style="color:var(--acc-green);">R4 presoja: ' + esc(a.spec.code) + ' zmaga po skupni energiji misije zaradi SUCTION-LOCK!</strong> Kljub poštenemu <strong>' + fmt(a.drag_tax_vs_torpedo, 2) + '×</strong> sfernemu tranzitnemu davku pasivno sidranje (' + fmt(a.P_station_prop_W, 3) + ' W povp. proti ' + fmt(a.P_station_active_prop_W, 1) + ' W aktivnega lebdenja) prihrani <strong>' + fmt(a.E_suction_saved_Wh, 0) + ' Wh</strong> in prehiti R4 torpedni AUV po <strong>' + beTxt + '</strong> postanka (' + fmt(a.E_total_Wh, 0) + ' Wh proti ' + fmt(t.E_total_Wh, 0) + ' Wh).';
      } else if (comp.verdict === 'AERIAL_DOMAIN_NOT_SUBSEA_TORPEDO') {
        verdictEl.classList.add('v-air');
        verdictEl.innerHTML = en
          ? '<strong style="color:var(--acc-purple);">Cross-Domain Note:</strong> Model A (' + esc(a.spec.code) + ') operates in air, while the R4 reference column shows a subsea equal-volume torpedo AUV. Select a 3D-WV water model in slot A for a direct hydrodynamic head-to-head.'
          : '<strong style="color:var(--acc-purple);">Opomba o mediju:</strong> Model A (' + esc(a.spec.code) + ') deluje v zraku, medtem ko R4 referenčni stolpec prikazuje podvodni torpedni AUV. Za neposredni hidrodinamični dvoboj izberi vodni model 3D-WV na mestu A.';
      } else {
        verdictEl.classList.add('v-torp');
        verdictEl.innerHTML = en
          ? '<strong style="color:var(--acc-orange);">R4 Honest Verdict: Reference Torpedo AUV wins this mission!</strong> On straight transit or short stops, the sphere pays an unavoidable <strong>' + fmt(a.drag_tax_vs_torpedo, 2) + '×</strong> volumetric drag penalty (' + fmt(a.E_total_Wh, 0) + ' Wh vs. Torpedo ' + fmt(t.E_total_Wh, 0) + ' Wh). Break-even perched time required for SUCTION-LOCK payback: <strong>' + beTxt + '</strong>.'
          : '<strong style="color:var(--acc-orange);">Poštena R4 presoja: Referenčni torpedni AUV zmaga na tej misiji!</strong> Pri dolgem ravnem tranzitu ali kratkih postankih krogla plača neizogiben <strong>' + fmt(a.drag_tax_vs_torpedo, 2) + '×</strong> volumetrični davek upora (' + fmt(a.E_total_Wh, 0) + ' Wh proti torpedu ' + fmt(t.E_total_Wh, 0) + ' Wh). Točka preloma za povrnitev davka s SUCTION-LOCK: <strong>' + beTxt + '</strong>.';
      }
    }

    // Build 3 comparison cards
    var cardsEl = document.getElementById('mcCards');
    if (cardsEl) {
      function energyBarHtml(eTransit, eStation) {
        var tot = Math.max(1e-6, eTransit + eStation);
        var pT = Math.min(100, Math.max(0, (eTransit / tot) * 100));
        var pS = 100 - pT;
        return '<div class="mc-bar-wrap" role="img" aria-label="' + (en ? 'Energy split: transit vs station' : 'Razdelitev energije: tranzit proti postanku') + '">' +
          '<div class="mc-bar-transit" style="width:' + pT.toFixed(1) + '%;"></div>' +
          '<div class="mc-bar-station" style="width:' + pS.toFixed(1) + '%;"></div>' +
        '</div>' +
        '<div class="mc-bar-legend mono">' +
          '<span><span style="color:var(--acc-cyan);">■</span> ' + (en ? 'Transit' : 'Tranzit') + ': ' + fmt(eTransit, 0) + ' Wh</span>' +
          '<span><span style="color:var(--acc-orange);">■</span> ' + (en ? 'Station' : 'Postanek') + ': ' + fmt(eStation, 0) + ' Wh</span>' +
        '</div>';
      }

      function renderWaveCard(res, slotLabel, isWinner) {
        var sp = res.spec;
        var hullSf = res.hull.applicable
          ? (res.hull.sf_hull >= 100 ? '>99×' : fmt(res.hull.sf_hull, 2) + '×')
          : 'N/A';
        var socColor = res.soc_remaining_pct < 15 ? 'var(--acc-red)' : (res.soc_remaining_pct < 35 ? 'var(--acc-orange)' : 'var(--acc-green)');
        var slDetail = res.suction_engaged
          ? (fmt(res.suction.avg_reprime_W, 3) + ' W (0 W ' + (en ? 'valve shut' : 'zaprt ventil') + ')')
          : (fmt(res.P_station_prop_W, 1) + ' W (' + (en ? 'active' : 'aktivno') + ')');

        return '<article class="mc-card' + (isWinner ? ' is-winner' : '') + '">' +
          '<div class="flex flex-wrap items-center justify-between gap-1">' +
            '<span class="mono text-xs font-extrabold" style="color:var(--acc-cyan);">' + esc(slotLabel + ' · ' + sp.code) + '</span>' +
            '<span class="badge b-hipoteza">' + esc(en ? 'TRL 1–2 (Model)' : 'TRL 1–2 (Model)') + '</span>' +
          '</div>' +
          '<div class="text-xs" style="color:var(--text-muted);">' + esc(en ? sp.name_en : sp.name_sl) + ' · Ø ' + fmt(sp.D_m, 2) + ' m · ' + fmt(sp.battery_kWh, 2) + ' kWh</div>' +
          energyBarHtml(res.E_transit_Wh, res.E_station_Wh) +
          '<div class="space-y-1 mono">' +
            '<div class="mc-row"><span>' + (en ? 'Total Mission Energy' : 'Skupna energija misije') + '</span><strong>' + fmt(res.E_total_Wh, 0) + ' Wh</strong></div>' +
            '<div class="mc-row"><span>' + (en ? 'Battery Remaining (SoC)' : 'Preostanek baterije (SoC)') + '</span><strong style="color:' + socColor + ';">' + fmt(res.soc_remaining_pct, 1) + ' %</strong></div>' +
            '<div class="mc-row"><span>' + (en ? 'Transit Drag Tax vs Torpedo' : 'Tranzitni davek proti torpedu') + '</span><strong style="color:var(--acc-orange);">' + fmt(res.drag_tax_vs_torpedo, 2) + '×</strong></div>' +
            '<div class="mc-row"><span>' + (en ? 'Transit Power (1D BEMT+Hotel)' : 'Moč tranzita (1D BEMT+sist.)') + '</span><strong>' + fmt(res.P_transit_total_W, 1) + ' W</strong></div>' +
            '<div class="mc-row"><span>' + (en ? 'Station Prop (vs Active Hover)' : 'Postanek pogon (vs lebdenje)') + '</span><strong>' + esc(slDetail) + ' / ' + fmt(res.P_station_active_prop_W, 1) + ' W</strong></div>' +
            '<div class="mc-row"><span>' + (en ? 'SUCTION-LOCK Saved / Status' : 'Prihranek SUCTION-LOCK / Status') + '</span><strong>' + fmt(res.E_suction_saved_Wh, 0) + ' Wh ' + statusBadgeHtml(res.suction.status, lang) + '</strong></div>' +
            '<div class="mc-row"><span>' + (en ? 'Max Cruise Range' : 'Največji domet') + '</span><strong>' + fmt(res.range_km, 1) + ' km</strong></div>' +
            '<div class="mc-row"><span>' + (en ? 'ASME VIII-2 Hull SF' : 'Varnostni faktor ASME VIII-2') + '</span><strong>' + esc(hullSf) + ' ' + statusBadgeHtml(res.hull.status, lang) + '</strong></div>' +
            '<div class="mc-row"><span>' + (en ? 'Cavitation σ_cav / Re' : 'Kavitacija σ_cav / Re') + '</span><strong>' + (res.bemtTransit.sigma_cav != null ? fmt(res.bemtTransit.sigma_cav, 2) : 'N/A') + ' · Re ' + fmtInt(res.reynolds) + '</strong></div>' +
          '</div>' +
        '</article>';
      }

      var torpWins = comp.verdict === 'TORPEDO_R4_WINS_TRANSIT';
      var torpSf = t.hull.sf_hull >= 100 ? '>99×' : fmt(t.hull.sf_hull, 2) + '×';
      var torpSocColor = t.soc_remaining_pct < 15 ? 'var(--acc-red)' : (t.soc_remaining_pct < 35 ? 'var(--acc-orange)' : 'var(--acc-green)');
      var torpCardHtml = '<article class="mc-card is-ref' + (torpWins ? ' is-winner' : '') + '">' +
        '<div class="flex flex-wrap items-center justify-between gap-1">' +
          '<span class="mono text-xs font-extrabold" style="color:var(--acc-gold);">R4 · ' + (en ? 'Ref. Torpedo AUV' : 'Ref. torpedni AUV') + '</span>' +
          '<span class="badge b-sito">TRL 9 (SOTA)</span>' +
        '</div>' +
        '<div class="text-xs" style="color:var(--text-muted);">' + (en ? 'Equal displacement to Model A' : 'Enak izpodriv kot Model A') + ' · Ø ' + fmt(t.D_torp_m, 2) + ' × ' + fmt(t.L_torp_m, 2) + ' m</div>' +
        energyBarHtml(t.E_transit_Wh, t.E_station_Wh) +
        '<div class="space-y-1 mono">' +
          '<div class="mc-row"><span>' + (en ? 'Total Mission Energy' : 'Skupna energija misije') + '</span><strong>' + fmt(t.E_total_Wh, 0) + ' Wh</strong></div>' +
          '<div class="mc-row"><span>' + (en ? 'Battery Remaining (SoC)' : 'Preostanek baterije (SoC)') + '</span><strong style="color:' + torpSocColor + ';">' + fmt(t.soc_remaining_pct, 1) + ' %</strong></div>' +
          '<div class="mc-row"><span>' + (en ? 'Volumetric Drag Baseline' : 'Volumetrični upor (osnova)') + '</span><strong style="color:var(--acc-green);">1,00× (C_D,V = 0,135)</strong></div>' +
          '<div class="mc-row"><span>' + (en ? 'Transit Power (Total)' : 'Moč tranzita (skupaj)') + '</span><strong>' + fmt(t.P_transit_total_W, 1) + ' W</strong></div>' +
          '<div class="mc-row"><span>' + (en ? 'Station Loiter Prop Power' : 'Pogonska moč kroženja/postanka') + '</span><strong>' + fmt(t.P_station_prop_W, 1) + ' W (' + (en ? 'no perch' : 'brez priseska') + ')</strong></div>' +
          '<div class="mc-row"><span>' + (en ? 'SUCTION-LOCK Capability' : 'Pasivni SUCTION-LOCK') + '</span><strong>' + (en ? 'None (0 Wh saved)' : 'Nima (0 Wh prihranka)') + '</strong></div>' +
          '<div class="mc-row"><span>' + (en ? 'Max Cruise Range' : 'Največji domet') + '</span><strong style="color:var(--acc-green);">' + fmt(t.range_km, 1) + ' km</strong></div>' +
          '<div class="mc-row"><span>' + (en ? 'ASME VIII-2 Hull SF' : 'Varnostni faktor ASME VIII-2') + '</span><strong>' + esc(torpSf) + ' ' + statusBadgeHtml(t.hull.status, lang) + '</strong></div>' +
          '<div class="mc-row"><span>' + (en ? 'R4 Comparison Role' : 'Vloga v R4 primerjavi') + '</span><strong>' + (en ? 'Honest Streamlined Benchmark' : 'Poštena hidrodinamična osnova') + '</strong></div>' +
        '</div>' +
      '</article>';

      cardsEl.innerHTML =
        renderWaveCard(a, 'A', comp.verdict === 'WAVe_A_WINS_VIA_SUCTION_LOCK') +
        renderWaveCard(b, 'B', comp.verdict === 'WAVe_B_WINS_VIA_SUCTION_LOCK') +
        torpCardHtml;
    }
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  }

  function showToast(msg) {
    var t = document.getElementById('mcToast');
    if (!t) return;
    t.textContent = msg;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () { t.textContent = ''; }, 3500);
  }

  function applyPreset(pid) {
    var pr = PRESETS[pid];
    if (!pr) return;
    mcState.preset = pid;
    mcState.modelA = pr.modelA;
    mcState.modelB = pr.modelB;
    mcState.depth_m = pr.depth_m;
    mcState.current_mps = pr.current_mps;
    mcState.transit_km = pr.transit_km;
    mcState.speed_mps = pr.speed_mps;
    mcState.station_h = pr.station_h;
    mcState.use_suction_lock = pr.use_suction_lock;

    var syncSlider = function (id, v) { var el = document.getElementById(id); if (el) el.value = String(v); };
    syncSlider('mcSlDepth', pr.depth_m);
    syncSlider('mcSlCurr', pr.current_mps);
    syncSlider('mcSlDist', pr.transit_km);
    syncSlider('mcSlSpd', pr.speed_mps);
    syncSlider('mcSlHold', pr.station_h);
    renderMissionComparator();
  }

  function mountMissionComparator() {
    var ch05 = document.getElementById('ch05');
    if (!ch05 || document.getElementById('missionComparator')) return;
    var fold = ch05.querySelector('details.chapter-fold');
    var container = document.createElement('div');
    container.id = 'missionComparator';
    container.setAttribute('role', 'region');
    container.setAttribute('aria-labelledby', 'mcTitle');
    container.innerHTML =
      '<div class="mc-header">' +
        '<div>' +
          '<div class="flex flex-wrap items-center gap-1.5 mb-1">' +
            '<span class="badge b-numericni">R4 MISSION COMPARATOR · 1D BEMT + ASME VIII-2</span>' +
            '<span class="badge b-hipoteza">' + esc(P.TRL_STATUS) + '</span>' +
          '</div>' +
          '<h3 id="mcTitle" class="text-base sm:text-lg font-extrabold m-0"></h3>' +
        '</div>' +
      '</div>' +
      '<div id="mcTrlBar" class="mc-trl-bar"></div>' +
      '<div class="mc-presets" role="group" aria-label="Mission presets">' +
        '<button type="button" class="mc-preset-btn" data-preset="dam_wreck"></button>' +
        '<button type="button" class="mc-preset-btn" data-preset="straight_transit"></button>' +
        '<button type="button" class="mc-preset-btn" data-preset="hull_perch"></button>' +
        '<button type="button" class="mc-preset-btn" data-preset="deep_500m"></button>' +
      '</div>' +
      '<div class="mc-selectors">' +
        '<div class="mc-field"><label id="mcLblA" for="mcModelA" class="mc-label"></label><select id="mcModelA" class="mc-select"></select></div>' +
        '<button type="button" id="mcSwapBtn" class="btn-action mono text-xs" style="justify-content:center;"></button>' +
        '<div class="mc-field"><label id="mcLblB" for="mcModelB" class="mc-label"></label><select id="mcModelB" class="mc-select"></select></div>' +
        '<button type="button" id="mcSuctionToggle" class="btn-action btn-active mono text-xs" style="justify-content:center;"></button>' +
      '</div>' +
      '<div class="mc-sliders">' +
        '<div class="mc-slider-item"><div class="mc-slider-top mono"><label id="mcLblDepth" for="mcSlDepth"></label><strong id="mcValDepth" style="color:var(--acc-cyan);"></strong></div><input id="mcSlDepth" type="range" min="0" max="600" step="5" value="20" /></div>' +
        '<div class="mc-slider-item"><div class="mc-slider-top mono"><label id="mcLblCurr" for="mcSlCurr"></label><strong id="mcValCurr" style="color:var(--acc-teal);"></strong></div><input id="mcSlCurr" type="range" min="0" max="2.0" step="0.05" value="1.0" /></div>' +
        '<div class="mc-slider-item"><div class="mc-slider-top mono"><label id="mcLblDist" for="mcSlDist"></label><strong id="mcValDist" style="color:var(--acc-gold);"></strong></div><input id="mcSlDist" type="range" min="0" max="40" step="0.5" value="1.5" /></div>' +
        '<div class="mc-slider-item"><div class="mc-slider-top mono"><label id="mcLblSpd" for="mcSlSpd"></label><strong id="mcValSpd" style="color:var(--acc-purple);"></strong></div><input id="mcSlSpd" type="range" min="0.4" max="2.5" step="0.05" value="1.3" /></div>' +
        '<div class="mc-slider-item"><div class="mc-slider-top mono"><label id="mcLblHold" for="mcSlHold"></label><strong id="mcValHold" style="color:var(--acc-green);"></strong></div><input id="mcSlHold" type="range" min="0" max="24" step="0.5" value="8" /></div>' +
      '</div>' +
      '<div id="mcVerdict" class="mc-verdict" aria-live="polite"></div>' +
      '<div id="mcCards" class="mc-cards"></div>' +
      '<div class="mc-export-bar">' +
        '<div class="flex flex-wrap gap-2">' +
          '<button type="button" id="mcExportJson" class="btn-action mono text-xs"></button>' +
          '<button type="button" id="mcExportMd" class="btn-action mono text-xs"></button>' +
          '<button type="button" id="mcCopyMd" class="btn-action mono text-xs"></button>' +
        '</div>' +
        '<span id="mcToast" class="mc-toast mono" aria-live="polite"></span>' +
      '</div>';

    if (fold) fold.appendChild(container);
    else ch05.appendChild(container);

    // Wire events
    container.querySelectorAll('.mc-preset-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyPreset(btn.getAttribute('data-preset'));
      });
    });

    var bindSel = function (id, key) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', function () {
        mcState[key] = el.value;
        mcState.preset = 'custom';
        renderMissionComparator();
      });
    };
    bindSel('mcModelA', 'modelA');
    bindSel('mcModelB', 'modelB');

    var swapBtn = document.getElementById('mcSwapBtn');
    if (swapBtn) {
      swapBtn.addEventListener('click', function () {
        var tmp = mcState.modelA;
        mcState.modelA = mcState.modelB;
        mcState.modelB = tmp;
        renderMissionComparator();
      });
    }

    var slToggle = document.getElementById('mcSuctionToggle');
    if (slToggle) {
      slToggle.addEventListener('click', function () {
        mcState.use_suction_lock = !mcState.use_suction_lock;
        renderMissionComparator();
      });
    }

    var bindRange = function (id, key) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', function () {
        mcState[key] = parseFloat(el.value);
        mcState.preset = 'custom';
        renderMissionComparator();
      });
    };
    bindRange('mcSlDepth', 'depth_m');
    bindRange('mcSlCurr', 'current_mps');
    bindRange('mcSlDist', 'transit_km');
    bindRange('mcSlSpd', 'speed_mps');
    bindRange('mcSlHold', 'station_h');

    var btnJson = document.getElementById('mcExportJson');
    if (btnJson) {
      btnJson.addEventListener('click', function () {
        if (!mcState.lastComparison) return;
        downloadFile('3dwave_mission_comparison.json', JSON.stringify(mcState.lastComparison, null, 2), 'application/json');
        showToast(getLang() === 'en' ? 'JSON exported ✓' : 'JSON izvožen ✓');
      });
    }

    var btnMd = document.getElementById('mcExportMd');
    if (btnMd) {
      btnMd.addEventListener('click', function () {
        if (!mcState.lastComparison) return;
        var md = P.formatComparisonMarkdown(mcState.lastComparison, getLang());
        downloadFile('3dwave_mission_comparison.md', md, 'text/markdown;charset=utf-8');
        showToast(getLang() === 'en' ? 'Markdown exported ✓' : 'Markdown izvožen ✓');
      });
    }

    var btnCopy = document.getElementById('mcCopyMd');
    if (btnCopy) {
      btnCopy.addEventListener('click', function () {
        if (!mcState.lastComparison) return;
        var md = P.formatComparisonMarkdown(mcState.lastComparison, getLang());
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(md).then(function () {
            showToast(getLang() === 'en' ? 'Markdown copied ✓' : 'Markdown kopiran ✓');
          }, function () {
            showToast(getLang() === 'en' ? 'Markdown ready (use Export)' : 'Markdown pripravljen (uporabi Izvoz)');
          });
        } else {
          showToast(getLang() === 'en' ? 'Markdown ready (use Export)' : 'Markdown pripravljen (uporabi Izvoz)');
        }
      });
    }

    renderMissionComparator();
  }

  /* =========================================================================
     C. UPGRADED ISO-128 TECHNICAL DRAWING VIEWER (LIGHTBOX + ZOOM/PAN + SL/EN)
     ========================================================================= */
  var lbState = {
    open: false,
    items: [],
    idx: 0,
    cadLang: 'sl',
    cadFormat: 'webp', // 'webp' | 'svg'
    zoom: 1.0,
    panX: 0,
    panY: 0,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    panStartX: 0,
    panStartY: 0,
    pinchStartDist: 0,
    pinchStartZoom: 1.0,
    lastTapTime: 0,
    triggerEl: null
  };

  function buildUnifiedGalleryItems() {
    var lang = getLang();
    var cadSheets = Array.isArray(root.CAD_SHEETS_5) ? root.CAD_SHEETS_5 : [];
    var items = [];
    cadSheets.forEach(function (c) {
      items.push({ kind: 'cad', sheet: c });
    });

    // V4 Exploded Schematic
    var tData = (root.__DF_BUNDLE__ && root.__DF_BUNDLE__.TECH_SECTION && root.__DF_BUNDLE__.TECH_SECTION[lang]) || {};
    items.push({
      kind: 'photo',
      src: './img/V4_LIFT_RING_CAD_Exploded.webp',
      code: tData.v4_code || 'V4 · LIFT-RING CR',
      title: tData.v4_title || 'LIFT-RING CR Exploded Cutaway',
      desc: tData.v4_desc || ''
    });

    // 6 Photorealistic renders
    var pBlock = (root.__DF_BUNDLE__ && root.__DF_BUNDLE__.PHOTOREAL_6 && root.__DF_BUNDLE__.PHOTOREAL_6[lang]) || {};
    var photos = Array.isArray(pBlock.items) ? pBlock.items : [];
    photos.forEach(function (p) {
      items.push({
        kind: 'photo',
        src: p.src,
        code: [p.code, p.type].filter(Boolean).join(' · '),
        title: p.title || '',
        desc: p.desc || ''
      });
    });
    return items;
  }

  function applyLbTransform() {
    var img = document.getElementById('visLbImg');
    var stage = document.getElementById('visLbStage');
    var zLabel = document.getElementById('visLbZoomVal');
    if (lbState.zoom <= 1.001) {
      lbState.zoom = 1.0;
      lbState.panX = 0;
      lbState.panY = 0;
    } else {
      var maxPan = 420 * lbState.zoom;
      lbState.panX = P.clampFinite(lbState.panX, -maxPan, maxPan, 0);
      lbState.panY = P.clampFinite(lbState.panY, -maxPan, maxPan, 0);
    }
    if (img) {
      img.style.transform = 'translate3d(' + lbState.panX.toFixed(1) + 'px, ' + lbState.panY.toFixed(1) + 'px, 0) scale(' + lbState.zoom.toFixed(3) + ')';
    }
    if (stage) {
      stage.classList.toggle('can-pan', lbState.zoom > 1.01);
      stage.classList.toggle('is-panning', lbState.dragging);
    }
    if (zLabel) {
      zLabel.textContent = Math.round(lbState.zoom * 100) + '%';
    }
  }

  function setLbZoom(nextZoom, resetPanIfUnit) {
    lbState.zoom = P.clampFinite(nextZoom, 1.0, 4.0, 1.0);
    if (resetPanIfUnit && lbState.zoom <= 1.01) {
      lbState.panX = 0;
      lbState.panY = 0;
    }
    applyLbTransform();
  }

  function resetLbView() {
    lbState.zoom = 1.0;
    lbState.panX = 0;
    lbState.panY = 0;
    applyLbTransform();
  }

  function renderLightboxItem() {
    var lb = document.getElementById('visLightbox');
    if (!lb || !lbState.items.length) return;
    var total = lbState.items.length;
    lbState.idx = ((lbState.idx % total) + total) % total;
    var item = lbState.items[lbState.idx];
    var en = getLang() === 'en';

    var lbImg = document.getElementById('visLbImg');
    var lbCode = document.getElementById('visLbCode');
    var lbTitle = document.getElementById('visLbTitle');
    var lbCounter = document.getElementById('visLbCounter');
    var lbRaw = document.getElementById('visLbRaw');
    var lbSvgDl = document.getElementById('visLbSvgDl');
    var lbCadLang = document.getElementById('visLbCadLangGroup');
    var lbFmtBtn = document.getElementById('visLbFmtToggle');
    var lbClose = document.getElementById('visLbClose');
    var lbHint = document.getElementById('visLbHint');

    if (lbCounter) lbCounter.textContent = (lbState.idx + 1) + ' / ' + total;
    if (lbClose) lbClose.textContent = en ? '✕ Close' : '✕ Zapri';
    if (lbHint) {
      lbHint.textContent = en
        ? 'Shortcuts: Esc close · +/- zoom · 0 reset · ←/→ switch sheet · Drag / Pinch to pan & zoom'
        : 'Bližnjice: Esc zapri · +/- povečava · 0 ponastavi · ←/→ naslednji list · Povleci / ščipni za premik in povečavo';
    }

    if (item.kind === 'cad') {
      var c = item.sheet;
      var sfx = lbState.cadLang === 'en' ? 'EN' : 'SL';
      var isCadEn = sfx === 'EN';
      var webpUrl = './img/' + c.base + '_' + sfx + '.webp';
      var svgUrl = './img/' + c.base + '_' + sfx + '.svg';
      var svgFile = c.base + '_' + sfx + '.svg';
      var activeSrc = lbState.cadFormat === 'svg' ? svgUrl : webpUrl;
      var titleTxt = isCadEn ? c.title_en : c.title_sl;
      var typeTxt = isCadEn ? c.type_en : c.type_sl;

      lb.classList.add('is-cad');
      if (lbImg) { lbImg.src = activeSrc; lbImg.alt = titleTxt; }
      if (lbCode) lbCode.textContent = 'ISO-128 · ' + c.id + ' · ' + typeTxt + ' · [' + sfx + ' · ' + lbState.cadFormat.toUpperCase() + ']';
      if (lbTitle) lbTitle.textContent = titleTxt;
      if (lbCadLang) {
        lbCadLang.classList.remove('lb-hidden');
        lbCadLang.querySelectorAll('[data-lb-cad-lang]').forEach(function (b) {
          var match = b.getAttribute('data-lb-cad-lang') === lbState.cadLang;
          b.classList.toggle('btn-active', match);
          b.setAttribute('aria-pressed', match ? 'true' : 'false');
        });
      }
      if (lbFmtBtn) {
        lbFmtBtn.classList.remove('lb-hidden');
        lbFmtBtn.textContent = lbState.cadFormat === 'svg'
          ? (en ? 'Mode: Vector SVG' : 'Prikaz: Vektor SVG')
          : (en ? 'Mode: Fast WebP → SVG' : 'Prikaz: WebP → SVG');
        lbFmtBtn.classList.toggle('btn-active', lbState.cadFormat === 'svg');
        lbFmtBtn.setAttribute('aria-pressed', lbState.cadFormat === 'svg' ? 'true' : 'false');
      }
      if (lbSvgDl) {
        lbSvgDl.classList.remove('lb-hidden');
        lbSvgDl.href = svgUrl;
        lbSvgDl.setAttribute('download', svgFile);
        lbSvgDl.textContent = (en ? '⬇ .SVG (' : '⬇ .SVG (') + sfx + ')';
      }
      if (lbRaw) {
        lbRaw.href = activeSrc;
        lbRaw.textContent = (en ? 'Open raw ↗' : 'Odpri izvirnik ↗');
      }
    } else {
      lb.classList.remove('is-cad');
      if (lbImg) { lbImg.src = item.src; lbImg.alt = item.title; }
      if (lbCode) lbCode.textContent = item.code;
      if (lbTitle) lbTitle.textContent = item.title;
      if (lbCadLang) lbCadLang.classList.add('lb-hidden');
      if (lbFmtBtn) lbFmtBtn.classList.add('lb-hidden');
      if (lbSvgDl) lbSvgDl.classList.add('lb-hidden');
      if (lbRaw) {
        lbRaw.href = item.src;
        lbRaw.textContent = en ? 'Open WebP ↗' : 'Odpri WebP ↗';
      }
    }
    applyLbTransform();
  }

  function openLightboxByIndex(idx, triggerEl) {
    lbState.items = buildUnifiedGalleryItems();
    lbState.idx = idx;
    lbState.cadLang = (root.__cadLangOverride || getLang()) === 'en' ? 'en' : 'sl';
    lbState.open = true;
    lbState.triggerEl = triggerEl || document.activeElement;
    resetLbView();
    renderLightboxItem();
    var lb = document.getElementById('visLightbox');
    if (lb) {
      lb.classList.add('open');
      var closeBtn = document.getElementById('visLbClose');
      if (closeBtn) closeBtn.focus();
    }
  }

  function openLightboxBySrc(src, triggerEl) {
    lbState.items = buildUnifiedGalleryItems();
    var foundIdx = 0;
    var norm = String(src || '');
    for (var i = 0; i < lbState.items.length; i++) {
      var it = lbState.items[i];
      if (it.kind === 'cad' && norm.indexOf(it.sheet.base) !== -1) {
        foundIdx = i;
        break;
      }
      if (it.kind === 'photo' && it.src === norm) {
        foundIdx = i;
        break;
      }
    }
    openLightboxByIndex(foundIdx, triggerEl);
  }

  function closeLightbox() {
    var lb = document.getElementById('visLightbox');
    lbState.open = false;
    lbState.dragging = false;
    if (lb) lb.classList.remove('open');
    if (lbState.triggerEl && typeof lbState.triggerEl.focus === 'function') {
      try { lbState.triggerEl.focus(); } catch (e) {}
    }
  }

  function upgradeLightboxDom() {
    var lb = document.getElementById('visLightbox');
    if (!lb || lb.dataset.wh32Upgraded === '1') return;
    lb.dataset.wh32Upgraded = '1';

    // Replace Lightbox inner shell cleanly so no legacy stale handlers conflict
    lb.innerHTML =
      '<div class="lb-box">' +
        '<div class="lb-head">' +
          '<div class="lb-meta">' +
            '<div id="visLbCode" class="mono text-xs font-extrabold" style="color:var(--acc-cyan);"></div>' +
            '<div id="visLbTitle" class="text-sm font-bold"></div>' +
          '</div>' +
          '<div class="lb-controls">' +
            '<div class="flex items-center gap-1" role="group" aria-label="Sheet navigation">' +
              '<button id="visLbPrev" type="button" class="btn-action lb-ctrl-btn mono text-xs" aria-label="Previous sheet">◀</button>' +
              '<span id="visLbCounter" class="mono text-xs" style="color:var(--text-soft);min-width:3.2rem;text-align:center;"></span>' +
              '<button id="visLbNext" type="button" class="btn-action lb-ctrl-btn mono text-xs" aria-label="Next sheet">▶</button>' +
            '</div>' +
            '<div class="flex items-center gap-1" role="group" aria-label="Zoom controls">' +
              '<button id="visLbZoomOut" type="button" class="btn-action lb-ctrl-btn mono text-xs" aria-label="Zoom out">−</button>' +
              '<span id="visLbZoomVal" class="mono text-xs lb-zoom-val">100%</span>' +
              '<button id="visLbZoomIn" type="button" class="btn-action lb-ctrl-btn mono text-xs" aria-label="Zoom in">+</button>' +
              '<button id="visLbZoomReset" type="button" class="btn-action lb-ctrl-btn mono text-xs" aria-label="Reset zoom">1:1</button>' +
            '</div>' +
            '<div id="visLbCadLangGroup" class="flex items-center gap-1 lb-hidden" role="group" aria-label="ISO-128 drawing language">' +
              '<button type="button" data-lb-cad-lang="sl" class="btn-action lb-ctrl-btn btn-active mono text-xs" aria-pressed="true">SL</button>' +
              '<button type="button" data-lb-cad-lang="en" class="btn-action lb-ctrl-btn mono text-xs" aria-pressed="false">EN</button>' +
            '</div>' +
            '<button id="visLbFmtToggle" type="button" class="btn-action lb-ctrl-btn mono text-xs lb-hidden" aria-pressed="false"></button>' +
            '<a id="visLbSvgDl" href="#" download class="btn-action lb-ctrl-btn mono text-xs lb-hidden">⬇ .SVG</a>' +
            '<a id="visLbRaw" href="#" target="_blank" rel="noopener" class="btn-action lb-ctrl-btn mono text-xs">↗</a>' +
            '<button id="visLbClose" type="button" class="btn-action lb-ctrl-btn mono text-xs">✕</button>' +
          '</div>' +
        '</div>' +
        '<div id="visLbStage" class="lb-stage">' +
          '<img id="visLbImg" src="" alt="" draggable="false" />' +
        '</div>' +
        '<div class="lb-foot mono">' +
          '<span id="visLbHint"></span>' +
          '<span>' + esc(P.TRL_STATUS) + '</span>' +
        '</div>' +
      '</div>';

    // Button listeners
    document.getElementById('visLbClose').addEventListener('click', closeLightbox);
    document.getElementById('visLbPrev').addEventListener('click', function () {
      lbState.idx--;
      resetLbView();
      renderLightboxItem();
    });
    document.getElementById('visLbNext').addEventListener('click', function () {
      lbState.idx++;
      resetLbView();
      renderLightboxItem();
    });
    document.getElementById('visLbZoomIn').addEventListener('click', function () {
      setLbZoom(lbState.zoom + 0.35, false);
    });
    document.getElementById('visLbZoomOut').addEventListener('click', function () {
      setLbZoom(lbState.zoom - 0.35, true);
    });
    document.getElementById('visLbZoomReset').addEventListener('click', resetLbView);

    document.getElementById('visLbFmtToggle').addEventListener('click', function () {
      lbState.cadFormat = lbState.cadFormat === 'svg' ? 'webp' : 'svg';
      renderLightboxItem();
    });

    lb.querySelectorAll('[data-lb-cad-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        lbState.cadLang = btn.getAttribute('data-lb-cad-lang') === 'en' ? 'en' : 'sl';
        root.__cadLangOverride = lbState.cadLang;
        // Also sync page CAD language bar buttons
        document.querySelectorAll('[data-cad-lang]').forEach(function (b) {
          var m = b.getAttribute('data-cad-lang') === lbState.cadLang;
          b.classList.toggle('btn-active', m);
          b.setAttribute('aria-pressed', m ? 'true' : 'false');
        });
        renderLightboxItem();
      });
    });

    lb.addEventListener('click', function (e) {
      if (e.target === lb) closeLightbox();
    });

    // Stage wheel, mouse drag, double-click, and touch pinch/pan
    var stage = document.getElementById('visLbStage');
    stage.addEventListener('wheel', function (e) {
      if (!lbState.open) return;
      e.preventDefault();
      var delta = e.deltaY < 0 ? 0.25 : -0.25;
      setLbZoom(lbState.zoom + delta, true);
    }, { passive: false });

    stage.addEventListener('dblclick', function () {
      if (lbState.zoom > 1.1) resetLbView();
      else setLbZoom(2.2, false);
    });

    stage.addEventListener('mousedown', function (e) {
      if (lbState.zoom <= 1.01) return;
      e.preventDefault();
      lbState.dragging = true;
      lbState.dragStartX = e.clientX;
      lbState.dragStartY = e.clientY;
      lbState.panStartX = lbState.panX;
      lbState.panStartY = lbState.panY;
      applyLbTransform();
    });
    window.addEventListener('mousemove', function (e) {
      if (!lbState.dragging) return;
      lbState.panX = lbState.panStartX + (e.clientX - lbState.dragStartX);
      lbState.panY = lbState.panStartY + (e.clientY - lbState.dragStartY);
      applyLbTransform();
    });
    window.addEventListener('mouseup', function () {
      if (!lbState.dragging) return;
      lbState.dragging = false;
      applyLbTransform();
    });

    // Touch pinch-to-zoom & 1-finger pan
    function touchDist(t1, t2) {
      return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    }
    stage.addEventListener('touchstart', function (e) {
      if (!lbState.open) return;
      if (e.touches.length === 2) {
        lbState.dragging = false;
        lbState.pinchStartDist = touchDist(e.touches[0], e.touches[1]);
        lbState.pinchStartZoom = lbState.zoom;
      } else if (e.touches.length === 1) {
        var now = Date.now();
        if (now - lbState.lastTapTime < 280) {
          if (lbState.zoom > 1.1) resetLbView();
          else setLbZoom(2.2, false);
          lbState.lastTapTime = 0;
          return;
        }
        lbState.lastTapTime = now;
        if (lbState.zoom > 1.01) {
          lbState.dragging = true;
          lbState.dragStartX = e.touches[0].clientX;
          lbState.dragStartY = e.touches[0].clientY;
          lbState.panStartX = lbState.panX;
          lbState.panStartY = lbState.panY;
        }
      }
    }, { passive: true });

    stage.addEventListener('touchmove', function (e) {
      if (!lbState.open) return;
      if (e.touches.length === 2 && lbState.pinchStartDist > 0) {
        e.preventDefault();
        var ratio = touchDist(e.touches[0], e.touches[1]) / lbState.pinchStartDist;
        setLbZoom(lbState.pinchStartZoom * ratio, true);
      } else if (e.touches.length === 1 && lbState.dragging) {
        e.preventDefault();
        lbState.panX = lbState.panStartX + (e.touches[0].clientX - lbState.dragStartX);
        lbState.panY = lbState.panStartY + (e.touches[0].clientY - lbState.dragStartY);
        applyLbTransform();
      }
    }, { passive: false });

    stage.addEventListener('touchend', function () {
      lbState.dragging = false;
      lbState.pinchStartDist = 0;
      applyLbTransform();
    });

    // Unified capture-phase keyboard listener (takes precedence cleanly when open)
    document.addEventListener('keydown', function (e) {
      if (!lbState.open) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeLightbox();
      } else if (e.key === '+' || e.key === '=' || e.key === 'Add') {
        e.preventDefault();
        setLbZoom(lbState.zoom + 0.35, false);
      } else if (e.key === '-' || e.key === '_' || e.key === 'Subtract') {
        e.preventDefault();
        setLbZoom(lbState.zoom - 0.35, true);
      } else if (e.key === '0') {
        e.preventDefault();
        resetLbView();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.shiftKey && lbState.zoom > 1.01) {
          lbState.panX += 60;
          applyLbTransform();
        } else {
          lbState.idx--;
          resetLbView();
          renderLightboxItem();
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.shiftKey && lbState.zoom > 1.01) {
          lbState.panX -= 60;
          applyLbTransform();
        } else {
          lbState.idx++;
          resetLbView();
          renderLightboxItem();
        }
      } else if (e.key === 'ArrowUp' && e.shiftKey && lbState.zoom > 1.01) {
        e.preventDefault();
        lbState.panY += 60;
        applyLbTransform();
      } else if (e.key === 'ArrowDown' && e.shiftKey && lbState.zoom > 1.01) {
        e.preventDefault();
        lbState.panY -= 60;
        applyLbTransform();
      }
    }, true);

    // Delegate capture-phase clicks on ANY [data-lb-src] thumbnail / lightbox button!
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-lb-src]') : null;
      if (!btn) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      openLightboxBySrc(btn.getAttribute('data-lb-src'), btn);
    }, true);
  }

  /* =========================================================================
     D. NAV LINK FOR MISSION COMPARATOR & LANG-CHANGE SYNC
     ========================================================================= */
  function syncComparatorNavPill() {
    var nav = document.querySelector('.topbar nav');
    if (!nav) return;
    var existing = nav.querySelector('a[href="#missionComparator"]');
    var en = getLang() === 'en';
    var lbl = en ? '⚖ Mission Comparator' : '⚖ Primerjalnik misij';
    if (!existing) {
      var a = document.createElement('a');
      a.href = '#missionComparator';
      a.className = 'nav-pill';
      a.style.color = 'var(--acc-cyan)';
      a.textContent = lbl;
      var simLink = nav.querySelector('a[href="#ch05"]');
      if (simLink && simLink.nextSibling) nav.insertBefore(a, simLink.nextSibling);
      else nav.appendChild(a);
    } else {
      existing.textContent = lbl;
    }
  }

  function syncAllUpgrades() {
    injectUpgradeStyles();
    mountMissionComparator();
    upgradeLightboxDom();
    syncComparatorNavPill();
    renderMissionComparator();
    if (lbState.open) renderLightboxItem();
  }

  // Expose public hooks for index.html language switcher & E2E inspection
  root.WAVeUpgrade = {
    sync: syncAllUpgrades,
    renderMissionComparator: renderMissionComparator,
    applyPreset: applyPreset,
    openLightboxBySrc: openLightboxBySrc,
    openLightboxByIndex: openLightboxByIndex,
    closeLightbox: closeLightbox,
    getLightboxState: function () {
      return {
        open: lbState.open,
        idx: lbState.idx,
        total: lbState.items.length,
        cadLang: lbState.cadLang,
        cadFormat: lbState.cadFormat,
        zoom: lbState.zoom,
        panX: lbState.panX,
        panY: lbState.panY
      };
    }
  };

  function boot() {
    syncAllUpgrades();
    // Hook into language switchers after legacy scripts settle
    document.querySelectorAll('[data-page-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setTimeout(syncAllUpgrades, 40);
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
}(typeof self !== 'undefined' ? self : this));
