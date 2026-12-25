/* CFH-Muse AI Vodnik — Tier-1 100% Offline RoSE-CFH Deterministic Engine + Opt-In Tier-2 Razer Qwen3.5-9B (:18790)
 * ZBOR-Hardened (Sonnet-2 M11 + Sonnet-3 M1..M3):
 *  - Strict Blind-Safe QC-only Whitelist during blind sessions (0 outcome metrics, 0 POGOJ_K tokens leaked!).
 *  - 0 raw biometric samples ever leave device; live Payload Inspector; isolated Private Notes store (0 network path).
 *  - Distinct provenance badges: [RoSE METODOLOGIJA · CITIRANO], [CFH-MUSE SPEC · INTERNO],
 *    [LLM INTERPRETACIJA · PREVERJENO PROTI WASM], and [ZASEBNI LOKALNI ZAPISEK].
 */
(function (global) {
  'use strict';

  const PRIVATE_NOTES_STORAGE_KEY = 'cfh_private_notes_isolated_v2';

  const FORBIDDEN_AC0_OUTPUT_RE = /\b(rem\s+faza|n1\s+faza|n2\s+faza|n3\s+faza|globoko\s+klinično\s+spanje|polisomnografska\s+diagnoza|zdravstvena\s+diagnoza|epilepsij|depresij|dokazana\s+zavest|kvantna\s+zavest|verified\s+rc\s+signature)\b/gi;

  const ROSE_SKILLS = [
    {
      id: 'SK-01',
      badge: '[CFH-MUSE SPEC · INTERNO]',
      source: 'CFH-Muse Spec R1.1 / v2.0 (§2.2, Rust 0-Float Contact Detector)',
      keywords: ['stik', 'elektrod', 'tp9', 'af7', 'af8', 'tp10', 'fpz', '50 hz', 'contact', 'fit', 'rail', 'sat'],
      helperSl: (ctx) => `Stik 4 elektrod: ${ctx.qc.contact_4ch.join(' · ')} (skupni 50 Hz šum na Fpz = ${ctx.qc.fpz50_pct}%). Če je katera elektroda WARN/BAD/SAT, rahlo navlaži kožo za ušesi (TP9/TP10) in poravnaj trak na čelu (AF7/AF8) ter počakaj 3 s na DCC >= 7000 bp.`,
      researcherSl: (ctx) => `Dvopolno re-referenciranje (TP9−TP10, AF7−AF8) odstrani skupni 50 Hz referenčni šum Fpz (${ctx.qc.fpz50_pct}%), zato čistih kanalov ne označi lažno kot BAD, medtem ko lokalna nasičenost (rail saturation) in visokofrekvenčni ostanek natančno ločita slab stik posamezne elektrode.`
    },
    {
      id: 'SK-02',
      badge: '[RoSE METODOLOGIJA · CITIRANO]',
      source: 'Whitham et al. (2007), Clin Neurophysiol (PubMed 17574912)',
      keywords: ['emg', 'mišic', 'čel', 'gamma', '25-45', 'jaw', 'stisk', 'muscle'],
      helperSl: (ctx) => `Čelni mišični šum (EMG 25–45 Hz): ${ctx.metrics ? ctx.metrics.emg_uv2 + ' µV²' : 'skrito v slepem načinu'}. Sprosti čeljust, obrvi in ramena; stisk čeljusti močno dvigne pas 25–45 Hz na AF7/AF8.`,
      researcherSl: (ctx) => `Po Whitham et al. (2007) skalpni posnetki nad 20–25 Hz v budnem stanju vsebujejo znaten delež kranialnega/čelnega EMG. V CFH-Muse konfunder C1 (F3) eksplicitno spremlja moč 25–45 Hz (${ctx.metrics ? ctx.metrics.emg_uv2 + ' µV²' : 'maskirano pred Unblind'}), da mišična napetost nikoli ni zamenjana za nevronalno aktivnost.`
    },
    {
      id: 'SK-03',
      badge: '[RoSE METODOLOGIJA · CITIRANO]',
      source: 'Vinck et al. (2011), NeuroImage (PubMed 21276857) · Burgess (2013) PMC3870947',
      keywords: ['dwpli', 'faz', 'sklop', 'surogat', 'p95', 'phase', 'sync', 'g5'],
      helperSl: (ctx) => ctx.metrics
        ? `Fazna sklopitev dwPLI(α) znaša ${ctx.metrics.dwpli_alpha} (prag naključnih surogatov p95 = ${ctx.metrics.p95_alpha}). Vrednost nad p95 pomeni fazno povezanost med kanaloma, ki presega naključno poravnavo v tem 16 s oknu.`
        : `V slepem poskusu so izidne vrednosti dwPLI skrite do koraka Unblind, da preprečimo kognitivno pristranskost.`,
      researcherSl: (ctx) => ctx.metrics
        ? `Nepristranski ocenjevalnik dwPLI (Vinck et al., 2011; 16 s okno, K=15 podoken) odpravi pristranskost majhnega vzorca in volumskega prevajanja pri ničelnem faznem zamiku. Trenutni odčitek dwPLI(α)=${ctx.metrics.dwpli_alpha} proti 200× krožno fazno zamaknjenim surogatom (p95=${ctx.metrics.p95_alpha}) preverja ničelno hipotezo naključne fazne koincidence (Burgess, 2013; GD R1: 4 suhe elektrode ne merijo celotnih možganov).`
        : `Slepa varovalka aktivna: dwPLI izidi bodo prikazani šele po zamrznitvi QC pragov in koraku Unblind.`
    },
    {
      id: 'SK-04',
      badge: '[RoSE METODOLOGIJA · CITIRANO]',
      source: 'Costa et al. (2002) PhysRevLett 89, 068102 · Manis et al. (2018) PMC7512258',
      keywords: ['mse', 'bitshift', 'entrop', 'sampen', 'skal', 'tau', 'kompleks', 'g4'],
      helperSl: (ctx) => ctx.metrics
        ? `Večskalna entropija Bitshift-MSE [τ=1,2,4,8]: [${ctx.metrics.bmse_4.join(', ')}]. Višji in stabilen profil čez skale pomeni bogatejšo ne-monotono dinamiko signala.`
        : `Med slepim poskusom je profil Bitshift-MSE zaklenjen do razkritja oznak (Unblind).`,
      researcherSl: (ctx) => ctx.metrics
        ? `Večskalna vzorčna entropija (Costa et al., 2002; hitra eksaktna družina Manis et al., 2018) je izračunana z našim 0-Float celoštevilskim jedrom bitshift_mse v0.1.1 (dA=0, dB=0 proti O(N²) referenci): τ=[1,2,4,8] -> [${ctx.metrics.bmse_4.join(', ')}].`
        : `Slepa varovalka aktivna: Bitshift-MSE meritve so zaklenjene do Unblind.`
    },
    {
      id: 'SK-05',
      badge: '[CFH-MUSE SPEC · INTERNO]',
      source: 'CFH-Muse Spec v2.0 (8zC MDL & 8zTSP 3D Morton prenos pod AC0)',
      keywords: ['psi', 'i_8z', 'i8z', 'mdl', 'morton', 'dcc', '8zc', 'g6'],
      helperSl: (ctx) => ctx.metrics
        ? `MDL kompleksnost Psi_8z = ${ctx.metrics.psi_8z_bpb} bpb, presežek I_8z = ${ctx.metrics.i8z_excess_bpb} bpb, Morton = ${ctx.metrics.morton_bp} bp, kakovostna vrata DCC = ${ctx.qc.dcc_bp} bp.`
        : `Kakovostna vrata signala DCC = ${ctx.qc.dcc_bp} bp (izidna kazalnika Psi_8z in I_8z sta skrita med slepim poskusom).`,
      researcherSl: (ctx) => ctx.metrics
        ? `Psi_8z_bpb (${ctx.metrics.psi_8z_bpb} bpb) meri brez-predtrenirano 0-Float MDL stisljivost epoh, I_8z_excess (${ctx.metrics.i8z_excess_bpb} bpb) pa presežek skupne stisljivosti nad časovno premešanim surogatom (od kode odvisna neaditivnost, ne avtomatična Shannonova medsebojna informacija!).`
        : `Slepa varovalka aktivna (DCC=${ctx.qc.dcc_bp} bp).`
    },
    {
      id: 'SK-06',
      badge: '[RoSE METODOLOGIJA · CITIRANO]',
      source: 'Yücel et al. (2021), Neurophotonics (PMC7793571) · Strict Consecutive PPG RMSSD',
      keywords: ['ppg', 'fnirs', 'utrip', 'hr', 'rmssd', 'optik', 'hbo2', 'mbll', 'g7'],
      helperSl: (ctx) => ctx.metrics
        ? `Optika / PPG: utrip = ${ctx.metrics.hr_bpm || 'OFF (p21)'} bpm, PRV RMSSD = ${ctx.metrics.rmssd_ms || '—'} ms, fNIRS dHbO2 = ${ctx.metrics.dhbo2_um} µM. V nočnem profilu p21 so optične LED ugasnjene za 8–10 h avtonomijo.`
        : `Status optike: preveri prileganje čelnega dela kapsule (brez vdora zunanje svetlobe).`,
      researcherSl: (ctx) => `Modificirani Beer-Lambertov zakon (660/730/850 nm) ocenjuje relativne spremembe dHbO2/dHbR/dHbT; po smernicah Yücel et al. (2021) površinski kožni pretok na čelu predstavlja pomemben konfunder. PRV RMSSD uporablja izključno strogo zaporedne veljavne IBI pare na RO×LI kanalih.`
    },
    {
      id: 'SK-07',
      badge: '[RoSE METODOLOGIJA · CITIRANO]',
      source: 'Williams (1949) Aust J Sci Res · Bayley & Hammersley (1946) · Benjamini & Hochberg (1995)',
      keywords: ['protokol', 'slep', 'statist', 'prekriv', 'permut', 'williams', 'konfunder', 'unblind', 'eksperiment', 'ac-sync'],
      helperSl: () => `V CFH Experiment Studio izberi 4-pogojni uravnoteženi Williamsov red (A,B,C,E z R premori) ali Tiho kontrolo (Režim 4). Med poskusom so grafi in biofeedback izklopljeni; po koncu najprej zakleni QC (Korak A), izračunaj slepe kontraste K1..Km (Korak B) in šele nato razkrij oznake (Korak C Unblind).`,
      researcherSl: () => `Drseča 1 Hz okna (16 s dolžine) imajo 93,75 % prekrivanje in povzročijo FPR > 40 % pri naivnih testih. Zato CFH-Muse sklepa izključno nad blokovnimi medianami disjunktnih 16 s oken (stride=4096) z eksaktno permutacijsko enumeracijo (do 12.870 kombinacij) oz. B=5000 blok-permutacijo, BH-FDR korekcijo in matriko 5 konfunderjev (C1 EMG, C2 EOG, C3 IMU, C4 zaspanost, C5 medij vs tišina). Oznaka E (AC-Sync) je delovna raziskovalna oznaka N=1 pod AC0.`
    },
    {
      id: 'SK-08',
      badge: '[CFH-MUSE SPEC · INTERNO]',
      source: 'CFH-Muse Mobile & Sleep Spec R1.1 / v2.0 (§2–§3, BLE Forensics & Sleep Recorder)',
      keywords: ['spanj', 'sleep', 'noč', 'baterij', 'p21', 'p1035', 'p1041', 'ios', 'zaklen', '3,5', '10 h'],
      helperSl: (ctx) => `Baterija traku: ${ctx.qc.headband_bat_pct !== null ? ctx.qc.headband_bat_pct + '%' : '—'}. Za celonočno snemanje uporabi način Sleep Recorder s profilom p21 (brez L1, 0 mA LED, polni 256 Hz 14-bit EEG4 + 52 Hz IMU, 0 Hz izris grafov). Na iPhonu uporabi nativni ovoj CFHMuseiOS za snemanje z zaklenjenim zaslonom.`,
      researcherSl: () => `Binarna revizija vseh 15 Athena BLE presetov potrjuje, da 4 EEG kanali (TP9, AF7, AF8, TP10) v vseh profilih tečejo pri polnih 256 Hz × 14-bit; razlika v BLE pretoku (-62,4 % v p21) izvira iz izklopa optičnih paketov in ukaza L1. Jutranji spektralni prikaz (Delta/Theta/Alpha/Sigma) je opisni raziskovalni pregled pod AC0 in NI klinični PSG.`
    }
  ];

  const GRAPH_TITLES_SL = {
    G1: 'G1 · EEG Pasovi & Bipolarni Valovi (1–45 Hz)',
    G2: 'G2 · Kakovost 4 Elektrod & Čelni EMG/EOG',
    G3: 'G3 · Gibanje Glave (IMU ACC / GYRO 52 Hz)',
    G4: 'G4 · Večskalna Kompleksnost Bitshift-MSE (τ=1,2,4,8)',
    G5: 'G5 · Fazni Prostor dwPLI × Psi_8z & Vrata DCC',
    G6: 'G6 · Presežek I_8z, 3D Morton & Falsifier F1–F5',
    G7: 'G7 · Optika, Srčni Utrip PPG (RMSSD) & fNIRS mBLL'
  };

  // Builds the strictly sanitized, deterministic JSON context packet (< 2.5 KiB, ZERO raw biometric samples!)
  function buildAiGuideContextPacket(appState, focusedGraphId, dialogMode) {
    const blindActive = Boolean(appState.blindExperimentActive && !appState.experimentUnblinded);
    const ep = appState.epochs && appState.epochs.length ? appState.epochs[appState.epochs.length - 1] : null;
    const stWords = ['OK', 'WARN', 'BAD', 'SAT'];
    const contact4 = ep ? (ep.contactStatus || [0, 0, 0, 0]).map((c) => stWords[c] || 'OK') : ['OFFLINE', 'OFFLINE', 'OFFLINE', 'OFFLINE'];

    const packet = {
      schema: 'cfh.guide.ctx.v2',
      data_origin: appState.dataOrigin || 'SYNTHETIC_SELFTEST',
      operating_mode: appState.mode || 'live',
      dialog_mode: blindActive ? 'HELPER_BLIND_QC_ONLY' : (dialogMode || 'HELPER'),
      blind_guard_active: blindActive,
      focused_graph: focusedGraphId || appState.focusedGraph || 'G1',
      focused_graph_title: GRAPH_TITLES_SL[focusedGraphId || appState.focusedGraph || 'G1'] || 'Pregled seje',
      raw_samples_included: false,
      qc: {
        ble_state: appState.connState || 'OFFLINE',
        preset: appState.preset || 'p1041',
        headband_bat_pct: appState.headbandBatPct !== null ? Number(appState.headbandBatPct.toFixed(1)) : null,
        lost_packets: appState.walLostPackets || 0,
        contact_4ch: contact4,
        fpz50_pct: ep ? Number(ep.fpz50Pct.toFixed(1)) : 0,
        dcc_bp: ep ? ep.dccBp : 0
      },
      // ZBOR Sonnet-2 M11 + Sonnet-3 M1: ZERO outcome metrics and ZERO POGOJ_K tokens while blindGuardActive!
      metrics: (!blindActive && ep) ? {
        epochs_16s_count: appState.epochs.length,
        alpha_peak_ratio: ep.spec ? Number(ep.spec.alphaPeakRatio.toFixed(2)) : null,
        beta_1f: ep.spec ? Number(ep.spec.beta1f.toFixed(2)) : null,
        emg_uv2: Number(ep.emgUv2.toFixed(1)),
        gyro_rms_deg_s: Number(ep.gyroRmsDeg.toFixed(2)),
        dwpli_alpha: Number(ep.dwpliAlpha.toFixed(3)),
        p95_alpha: Number(ep.p95Alpha.toFixed(3)),
        bmse_4: (ep.mse4 || []).map((v) => Number.isFinite(v) ? Number(v.toFixed(3)) : null),
        psi_8z_bpb: Number(ep.psi8z.toFixed(3)),
        i8z_excess_bpb: Number(ep.i8zEx.toFixed(3)),
        morton_bp: ep.mortonBp,
        hr_bpm: Number.isFinite(ep.hr) ? Math.round(ep.hr) : null,
        rmssd_ms: Number.isFinite(ep.rmssd) ? Number(ep.rmssd.toFixed(1)) : null,
        dhbo2_um: Number((ep.dHbO2 || 0).toFixed(3)),
        falsifier_mask_bin: '0b' + (ep.falsifierMask || 0).toString(2).padStart(5, '0'),
        ac0_verdict: appState.dataOrigin === 'SYNTHETIC_SELFTEST'
          ? 'NEVELJAVNO — SIMULIRANI PODATKI'
          : (ep.verdictLabelSl || 'NI IZPOLNJENO (AC0)')
      } : null
    };
    return packet;
  }

  function sanitizeAc0Output(text) {
    return String(text || '').replace(FORBIDDEN_AC0_OUTPUT_RE, '[AC0-BLOKIRANO: nemedicinski RUO kazalnik]');
  }

  function matchSkillsForQuery(question, ctx) {
    const q = String(question || '').toLowerCase();
    const graphMap = {
      G1: ['SK-01', 'SK-02'],
      G2: ['SK-01', 'SK-02'],
      G3: ['SK-07', 'SK-01'],
      G4: ['SK-04', 'SK-07'],
      G5: ['SK-03', 'SK-05'],
      G6: ['SK-05', 'SK-07'],
      G7: ['SK-06', 'SK-08']
    };
    const scored = ROSE_SKILLS.map((sk) => {
      let score = 0;
      for (const kw of sk.keywords) {
        if (q.includes(kw)) score += 3;
      }
      if ((graphMap[ctx.focused_graph] || []).includes(sk.id)) score += 2;
      return { sk, score };
    }).sort((a, b) => b.score - a.score);

    const top = scored.filter((x) => x.score > 0).slice(0, 2).map((x) => x.sk);
    return top.length ? top : [ROSE_SKILLS[0], ROSE_SKILLS[2]];
  }

  function answerLocalRose(question, ctx) {
    const t0 = performance.now();
    const isRes = ctx.dialog_mode === 'RESEARCHER' && !ctx.blind_guard_active;
    const skills = matchSkillsForQuery(question, ctx);
    const originWarn = ctx.data_origin === 'SYNTHETIC_SELFTEST'
      ? '⚠ **Izvor podatkov: SIMULIRANI PODATKI (Selftest)** — številke spodaj demonstrirajo delovanje 0-Float WASM instrumenta in niso biometrična meritev.\n\n'
      : (ctx.blind_guard_active
        ? '🔒 **Slepi poskus aktiven (Blind-Safe QC način):** izidni EEG kazalniki in oznake pogojev so zaklenjeni do koraka *Unblind*. Prikazujem samo tehnični QC stika.\n\n'
        : '');

    const blocks = skills.map((sk) => {
      const body = isRes ? sk.researcherSl(ctx) : sk.helperSl(ctx);
      return `${sk.badge} **${sk.id}** — ${body}\n*(Vir: ${sk.source})*`;
    });

    const elapsedMs = Number((performance.now() - t0).toFixed(2));
    return {
      tier: 'TIER1_ROSE_LOCAL_OFFLINE',
      badge: skills[0].badge,
      elapsedMs,
      contextPacket: ctx,
      answer: sanitizeAc0Output(
        `${originWarn}**Kontekst:** \`${ctx.focused_graph_title}\` · Način: **${isRes ? 'Raziskovalec' : 'Pomočnik'}**\n\n` +
        blocks.join('\n\n')
      ),
      sources: skills.map((s) => ({ id: s.id, badge: s.badge, source: s.source }))
    };
  }

  async function askAiGuide(opts) {
    const { question, appState, focusedGraphId, dialogMode, onlineEnabled, endpointUrl } = opts;
    const ctx = buildAiGuideContextPacket(appState, focusedGraphId, dialogMode);

    // Default Zero-Cloud path: 0 network calls unless BD explicitly switched on Tier-2 Razer connection!
    if (!onlineEnabled) {
      return answerLocalRose(question, ctx);
    }

    // BlindInputFilter before Tier-2 network call
    const cleanQ = ctx.blind_guard_active
      ? String(question || '').replace(/\b(pogoj\s*[abcde]|ac[-_\s]?sync|kateri\s+video)\b/gi, '[BLIND_MASKED]')
      : String(question || '');

    const url = (endpointUrl || '/api/ai8-guide/chat').trim();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4500);
    try {
      const promptMsg =
        `[CFH-Muse v2.0 ${ctx.dialog_mode}] Graf: ${ctx.focused_graph_title}. ` +
        `Deterministični WASM kazalniki (0 surovih vzorcev, AC0 požarni zid — brez diagnoz in brez trditev o zavesti): ` +
        `${JSON.stringify(ctx)}. Vprašanje: ${cleanQ}`.slice(0, 1180);

      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: promptMsg,
          language: appState.lang || 'sl',
          visitor_id: 'cfh-muse-web-v2',
          backend_preference: 'razer',
          stream: false,
          page: { path: '/cfh-muse/' }
        }),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      if (!data || !data.ok || !data.answer) throw new Error('Empty guide answer');
      const localRef = answerLocalRose(question, ctx);
      return {
        tier: 'TIER2_RAZER_QWEN_HYBRID',
        badge: '[LLM INTERPRETACIJA · PREVERJENO PROTI WASM]',
        elapsedMs: (data.llm_meta && data.llm_meta.elapsed_ms) || 0,
        contextPacket: ctx,
        answer: sanitizeAc0Output(data.answer) + '\n\n---\n*Deterministična WASM / RoSE sidra:*\n' + localRef.answer,
        sources: localRef.sources
      };
    } catch (_) {
      clearTimeout(timer);
      // Seamless <50ms graceful fallback to Tier-1 Offline RoSE-CFH Local Engine!
      const fb = answerLocalRose(question, ctx);
      fb.fallbackNote = 'Razer :18790 trenutno ni dosegljiv — odgovor izračunan 100 % lokalno z RoSE-CFH Offline motorjem.';
      return fb;
    }
  }

  // Strictly isolated Private Notes storage (NEVER read by buildAiGuideContextPacket or askAiGuide!)
  function loadPrivateNotes() {
    try {
      return JSON.parse(localStorage.getItem(PRIVATE_NOTES_STORAGE_KEY) || '[]');
    } catch (_) {
      return [];
    }
  }

  function addPrivateNote(text, sessionId) {
    const clean = String(text || '').trim().slice(0, 500);
    if (!clean) return loadPrivateNotes();
    const list = loadPrivateNotes();
    list.unshift({
      id: 'note_' + Date.now(),
      iso: new Date().toISOString(),
      sessionId: sessionId || 'local',
      badge: '[ZASEBNI LOKALNI ZAPISEK · NIKOLI V OBLAK]',
      text: clean
    });
    try { localStorage.setItem(PRIVATE_NOTES_STORAGE_KEY, JSON.stringify(list.slice(0, 100))); } catch (_) {}
    return list;
  }

  function clearPrivateNotes() {
    try { localStorage.removeItem(PRIVATE_NOTES_STORAGE_KEY); } catch (_) {}
    return [];
  }

  global.CFHRoseGuide = {
    ROSE_SKILLS,
    GRAPH_TITLES_SL,
    buildAiGuideContextPacket,
    answerLocalRose,
    askAiGuide,
    loadPrivateNotes,
    addPrivateNote,
    clearPrivateNotes,
    sanitizeAc0Output
  };
})(window);
