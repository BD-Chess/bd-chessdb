(function () {
  'use strict';

  var PIPELINE_STAGES = [
    {
      code: '00 · R4',
      groups: ['all', 'audit'],
      short: { sl: 'Sidro R4 & VAULT', en: 'R4 Anchor & VAULT' },
      title: { sl: '00 · Cilj, R4 javni SOTA & zaklenjeni VAULT / OOD', en: '00 · Goal, R4 Public SOTA & Locked VAULT / OOD' },
      badge: 'PRE-REGISTRATION',
      desc: {
        sl: 'Pred prvim eksperimentom zamrznemo dokazni paket (00_FROZEN_EVIDENCE_PACKAGE.md), izmerimo javni SOTA na istem železu in zaklenemo neodvisni VAULT/OOD preizkus brez uhajanja.',
        en: 'Before the first experiment runs, we freeze the evidence package (00_FROZEN_EVIDENCE_PACKAGE.md), benchmark public SOTA on matched silicon, and lock an independent zero-leakage VAULT/OOD holdout.'
      },
      owners: ['BD (Goal)', '8zNAS (OOD Lock)', 'R4 Public SOTA'],
      gate: {
        sl: 'Javni SOTA izmerjen na istem železu (nikoli surovi BF16 ali gzip); VAULT zaklenjen.',
        en: 'Public SOTA measured on matched hardware (never raw BF16 or gzip); VAULT locked.'
      },
      telemetry: {
        sl: 'HAI8 Kill-Gate Builder zapečati predregistracijo z lokalnim SHA-256 pred prvim tekom.',
        en: 'HAI8 Kill-Gate Builder seals pre-registration with a local SHA-256 before the first run.'
      },
      escalation: {
        sl: 'Brez jasnega R4 merila in Kill-Criteriona se krog ne zažene.',
        en: 'Without an R4 baseline and numerical kill-criterion, the cycle cannot open.'
      }
    },
    {
      code: '01 · R5',
      groups: ['all', 'frhp'],
      short: { sl: 'Seme R5 (BD)', en: 'R5 Seed (BD)' },
      title: { sl: '01 · R5 Analogni prevod & neobremenjeno človeško seme', en: '01 · R5 Analogical Translation & Human Seed' },
      badge: 'HUMAN COMPASS',
      desc: {
        sl: 'AI sleče ozko grlo strokovnega žargona v preprosto fizično analogijo in na glas pove njeno skrito omejitev; BD nato poda sveže neobremenjeno seme, ki samodejno odpre široki fRHP 11+1.',
        en: 'AI strips jargon into a vivid physical analogy and states its hidden constraint out loud; BD provides an unburdened human seed, automatically activating wide fRHP 11+1 exploration.'
      },
      owners: ['BD (Human Compass)', 'HAI8 Open Workshop'],
      gate: {
        sl: 'Izrečena skrita omejitev analogije + človeško seme PRED prvimi AI predlogi.',
        en: 'Hidden analogy limit stated out loud + human seed captured BEFORE AI proposes solutions.'
      },
      telemetry: {
        sl: 'Ustavno pravilo R5: iz semen BD so zrasli 8zC, 8zTSP Bitshift/Void-Bridges in Bitshift-MSE.',
        en: 'Rule R5: human seeds originated 8zC, 8zTSP Bitshift/Void-Bridges, and Bitshift-MSE.'
      },
      escalation: {
        sl: 'Ob PLATO-ju (3× težki / 5× hitri teki) se zanka z obdukcijo vrne prav v Korak 01.',
        en: 'On PLATO (3× heavy / 5× fast runs), the loop returns here with a GRAVEYARD autopsy.'
      }
    },
    {
      code: '02 · fRHP',
      groups: ['all', 'frhp'],
      short: { sl: 'fRHP 11+1 + Dedup', en: 'fRHP 11+1 + Dedup' },
      title: { sl: '02 · 11 izoliranih glasov fRHP + Razer GRAVEYARD Dedup', en: '02 · 11 Isolated fRHP Voices + Razer GRAVEYARD Dedup' },
      badge: 'WIDE EXPLORATION',
      desc: {
        sl: '11 resnično izoliranih strokovnih in kritičnih glasov (V01..V11) neodvisno razdela isto seme brez vpogleda v sosede. Razer RTX 3080 izvede ne-blokirajoči semantični dedup proti GRAVEYARD_<PROJEKT>.md (max 25 vnosov).',
        en: '11 truly isolated specialist and adversarial voices (V01..V11) work on the same frozen evidence with zero cross-contamination. Razer RTX 3080 runs non-blocking semantic dedup against GRAVEYARD_<PROJECT>.md (max 25 entries).'
      },
      owners: ['11× Isolated Voices (V01..V11)', 'Razer RTX 3080 (0 € Dedup)', 'OMEN RTX 5090'],
      gate: {
        sl: '0 navzkrižnega vpogleda med V01..V11; fallback Razer → Linux VM / Jedro 6 brez zastoja.',
        en: 'Zero cross-peek across V01..V11; immediate non-blocking fallback Razer → Linux VM / Core 6.'
      },
      telemetry: {
        sl: 'Epistemično pravilo: seje predlagajo in kritizirajo, brez Arene ostane ideja NEPREIZKUŠENO.',
        en: 'Epistemic rule: sessions propose & critique; without Arena tests a runnable idea stays UNTESTED.'
      },
      escalation: {
        sl: 'Reciklirana slepa ulica iz GRAVEYARD se označi pred dragim tekom (brez blokiranja novih mehanizmov).',
        en: 'Recycled dead ends in GRAVEYARD are flagged before expensive runs without blocking novel variants.'
      }
    },
    {
      code: '03 · MC',
      groups: ['all', 'frhp'],
      short: { sl: '2-Stage Meta-Carbon', en: '2-Stage Meta-Carbon' },
      title: { sl: '03 · Dvostopenjska Meta-Carbon sinteza (S1 + S2 + S3 → MC)', en: '03 · 2-Stage Meta-Carbon Synthesis (S1 + S2 + S3 → MC)' },
      badge: '6/6 UNANIMOUS',
      desc: {
        sl: 'Vseh 11 dobesednih glasov (kosovno <= 20k znakov) vzporedno sintetizirajo tri sveže seje (S1 Carbon, S2 Neon, S3 Helium); nato četrta sveža Meta-Carbon seja združi S1+S2+S3 z ohranjenimi viri [V01]..[V11] in obveznim Razdelkom 5 (Odprta vprašanja).',
        en: 'Three parallel fresh syntheses (S1 Carbon, S2 Neon, S3 Helium) process all 11 verbatim voices; a fourth fresh Meta-Carbon session fuses S1+S2+S3 while preserving [V01]..[V11] citations and mandatory Section 5 Open Questions.'
      },
      owners: ['S1 Carbon', 'S2 Neon', 'S3 Helium', 'Stage-2 Meta-Carbon'],
      gate: {
        sl: 'Dobesedno kosovno branje brez krajšanja + ohranjena sled [V01]..[V11] + Razdelek 5.',
        en: 'Verbatim chunking with zero silent truncation + preserved [V01]..[V11] lineage + Section 5.'
      },
      telemetry: {
        sl: 'Potrjeno na slepem ZBOR6 (2026-12-18): 525/600 (6/6 #1) · 434/500 (5/5 ne-Gemini #1, +6,6 do +10,4 pt).',
        en: 'Verified on blind ZBOR6 (2026-12-18): 525/600 (6/6 #1) · 434/500 (5/5 non-Gemini #1, +6.6 to +10.4 pts).'
      },
      escalation: {
        sl: 'Ob časovnem pritisku enostopenjska rezerva Neon/Carbon; vsak glas ima SHA-256 readback.',
        en: 'Under tight time budget, 1-stage Neon/Carbon fallback; every voice gets SHA-256 readback.'
      }
    },
    {
      code: '04 · ZBOR6',
      groups: ['all', 'frhp'],
      short: { sl: 'Slepi ZBOR6 & Kvorum', en: 'Blind ZBOR6 & Quorum' },
      title: { sl: '04 · 6-članski slepi ZBOR (LEAK_AUDIT = 0) & Spec Kvorum', en: '04 · 6-Judge Blind ZBOR (LEAK_AUDIT = 0) & Spec Quorum' },
      badge: 'LEAK_AUDIT = 0',
      desc: {
        sl: '8zNAS identično odstrani vse oznake modelov/glasov in zapečati slepi ključ. Šest neodvisnih družin modelov oceni kandidate brez samo-ocenjevanja (ločeno poročamo 5 ne-Gemini in vseh 6).',
        en: '8zNAS strips all model and voice markers identically and seals the blind key. Six independent model families score candidates without self-grading bias (5 non-Gemini and all-6 reported separately).'
      },
      owners: ['8zNAS Blind Anonymizer', '6 Independent Model Families'],
      gate: {
        sl: 'LEAK_AUDIT = 0 · >= 2/3 kvorum razpoložljivih (min 3) · 1/6 Dokazani Veto s protiprimerom.',
        en: 'LEAK_AUDIT = 0 · >= 2/3 available quorum (min 3) · 1/6 Proven Veto with counterexample.'
      },
      telemetry: {
        sl: 'Dec 2026: Garaža proti svetu 6/6 soglasno (85,23 ne-Gemini); FINAL_BLIND_ZBOR_V2 Kendall W = 0,8831.',
        en: 'Dec 2026: Garage vs World 6/6 unanimous (85.23 non-Gemini); FINAL_BLIND_ZBOR_V2 Kendall W = 0.8831.'
      },
      escalation: {
        sl: 'Veto brez konkretnega protiprimera na invariantah ne ustavi Mini-Arene.',
        en: 'Any veto lacking an explicit invariant counterexample cannot halt Mini-Arena execution.'
      }
    },
    {
      code: '05 · 8zNAS',
      groups: ['all', 'audit'],
      short: { sl: '7-vratni 8zNAS + Arena', en: '7-Gate 8zNAS + Arena' },
      title: { sl: '05 · Kodiranje, 7-vratna 8zNAS revizija & Bug-Fix (max 2×)', en: '05 · Build, 7-Gate 8zNAS Audit & Bug-Fix (max 2×)' },
      badge: 'DETERMINISTIC',
      desc: {
        sl: 'Kodiranje v Rust / C++ / CUDA z obvezno deterministično 7-vratno revizijo 8zNAS (SHA-256, 0-Unsafe, objdump 0-Float, čisti build, testi, neodvisni dekod/cmp, MaxRSS). Povratna zanka 5 → 4 je omejena na največ 2 popravka.',
        en: 'Implementation in Rust / C++ / CUDA undergoes mandatory 7-gate deterministic 8zNAS auditing (SHA-256, 0-Unsafe, objdump 0-Float, clean build, tests, independent decode/cmp, MaxRSS). The 5 → 4 bug-fix loop is capped at 2 attempts.'
      },
      owners: ['8zNAS Deterministic Auditor', 'OMEN RTX 5090', 'Razer RTX 3080', 'HP PC (Cross-OS QA)'],
      gate: {
        sl: '7/7 determinističnih vrat PASS + 100 % bajtna pariteta (cmp + SHA-256).',
        en: '7/7 deterministic gates PASS + 100% byte-exact parity (cmp + SHA-256).'
      },
      telemetry: {
        sl: 'Dec 2026: O125 R153 (17,08 MB PASS), E40F (24,63 MB PASS), 8zTSP v84 (156/156 PASS), Bitshift-MSE v0.1.1 (25.683/25.683).',
        en: 'Dec 2026: O125 R153 (17.08 MB PASS), E40F (24.63 MB PASS), 8zTSP v84 (156/156 PASS), Bitshift-MSE v0.1.1 (25,683/25,683).'
      },
      escalation: {
        sl: 'Po > 2× neuspešnem popravku kode gre v REVERT → GRAVEYARD kot IMPL_BLOCKED (strogo ločeno od IDEA_FALSIFIED).',
        en: 'After > 2 failed fixes, forced REVERT → GRAVEYARD tagged IMPL_BLOCKED (strictly separate from IDEA_FALSIFIED).'
      }
    },
    {
      code: '06 · DECIDE',
      groups: ['all', 'audit'],
      short: { sl: '4 izhodi & VAULT', en: '4 Exits & VAULT' },
      title: { sl: '06 · Analiza rezultatov, VAULT / OOD & 4 zaprte odločitve', en: '06 · Result Autopsy, VAULT / OOD & 4 Closed Exits' },
      badge: 'CLOSED LOOP',
      desc: {
        sl: 'Meritev v Areni zapre krog po eni od štirih poti: (1) KEEP + 0-časovna diff čistka, (2) REVERT → GRAVEYARD_<PROJEKT>.md, (3) PLATO (3×/5×) → R5 nazaj k BD, ali (4) SOTA → VAULT/OOD PASS → BD GO.',
        en: 'Arena measurements close the loop along one of four paths: (1) KEEP + zero-cost diff cleanup, (2) REVERT → GRAVEYARD_<PROJECT>.md, (3) PLATO (3×/5×) → R5 back to BD, or (4) SOTA → VAULT/OOD PASS → BD GO.'
      },
      owners: ['8zNAS VAULT/OOD', 'Linux VM Leads', 'BD Final GO'],
      gate: {
        sl: 'VAULT PASS ✓ → predaja BD za GO; VAULT FAIL ✗ → REVERT (OVERFIT_REJECTED).',
        en: 'VAULT PASS ✓ → handoff to BD for GO; VAULT FAIL ✗ → REVERT (OVERFIT_REJECTED).'
      },
      telemetry: {
        sl: 'Periodična polna ablacija vsakih 3–5 KEEP krogov; drseči GRAVEYARD max 25 aktivnih vnosov.',
        en: 'Periodic full ablation every 3–5 KEEP rounds; rolling GRAVEYARD capped at 25 active entries.'
      },
      escalation: {
        sl: 'Noben lokalni dobiček ne gre v produkcijo brez neodvisne OOD/VAULT potrditve.',
        en: 'No local gain ships to production without independent OOD/VAULT clearance.'
      }
    }
  ];

  var GATES = [
    { id: 1, short: { sl: '1. SHA-256', en: '1. SHA-256' }, title: { sl: 'Vrata 1 · SHA-256 manifesti', en: 'Gate 1 · SHA-256 Manifests' }, cmd: 'sha256sum -c SHA256SUMS_*.txt && sha256sum binary_sha256.txt' },
    { id: 2, short: { sl: '2. Čistoča', en: '2. Purity' }, title: { sl: 'Vrata 2 · Statična čistoča (0-Unsafe/0-Float)', en: 'Gate 2 · Static Purity (0-Unsafe/0-Float)' }, cmd: '#![forbid(unsafe_code)] + deny(clippy::float_arithmetic) + 0 external weights' },
    { id: 3, short: { sl: '3. objdump', en: '3. objdump' }, title: { sl: 'Vrata 3 · ELF & objdump strojni 0-Float', en: 'Gate 3 · ELF & objdump Hardware 0-Float' }, cmd: 'readelf -d <bin> && objdump -d -C -M intel <bin> | fp_opcodes == 0' },
    { id: 4, short: { sl: '4. Build', en: '4. Build' }, title: { sl: 'Vrata 4 · Izolirana čista gradnja & Clippy', en: 'Gate 4 · Isolated Clean Build & Clippy' }, cmd: 'rustc --edition=2021 -O -D warnings && clippy-driver -D clippy::float_arithmetic' },
    { id: 5, short: { sl: '5. Testi', en: '5. Tests' }, title: { sl: 'Vrata 5 · Enotni in orakeljski testi', en: 'Gate 5 · Unit & Exact Oracle Tests' }, cmd: 'cargo test -- --test-threads=1 / verify_oracle' },
    { id: 6, short: { sl: '6. Dekod', en: '6. Verify' }, title: { sl: 'Vrata 6 · Neodvisni dekod / verify + cmp', en: 'Gate 6 · Independent Decode / Verify + cmp' }, cmd: 'decode -> cmp raw dec && sha256sum / verify_8znas (0-Float EUC_2D)' },
    { id: 7, short: { sl: '7. Meje/OOD', en: '7. Bounds/OOD' }, title: { sl: 'Vrata 7 · MaxRSS / swaps=0 / OOD / VAULT', en: 'Gate 7 · MaxRSS / swaps=0 / OOD / VAULT' }, cmd: '/usr/bin/time -v (MaxRSS <= cap, swaps=0, majpf=0) + unseen OOD holdout' }
  ];

  var ARTIFACTS = [
    {
      name: '8zC O125 R153',
      sub: { sl: '100 MB enwik8 · 7/7 PASS', en: '100 MB enwik8 · 7/7 PASS' },
      kpis: [
        { val: '17,081,302 B', sl: 'enwik8 (1,366504 bpb)', en: 'enwik8 (1.366504 bpb)' },
        { val: '−774,427 B', sl: 'pod zpaq 6.42 (R4)', en: 'below zpaq 6.42 (R4)' },
        { val: '4,578.42 MiB', sl: 'MaxRSS <= 4,50 GiB', en: 'MaxRSS <= 4.50 GiB' },
        { val: '0 FP · 100/100', sl: '3h36m neodvisni dekod', en: '3h36m independent decode' }
      ],
      scope: {
        sl: '8zNAS CERTIFIED (2026-12-25) = notranji bitno ponovljiv audit v razredu 0-Float Clean-Room (brez uteži); težki GPL/nevronski kodeki (cmix/nncp) so ločen razred.',
        en: '8zNAS CERTIFIED (2026-12-25) = bit-exact reproducible audit in the 0-Float Clean-Room zero-weight class; heavy GPL/neural codecs (cmix/nncp) are a separate class.'
      },
      gates: [
        { sl: 'SHA-256 manifesti kode, binarke in 17.081.302 B arhiva: 100 % MATCH.', en: 'SHA-256 manifests for source, binary, and 17,081,302 B archive: 100% MATCH.' },
        { sl: 'forbid(unsafe_code)=3/3, deny(float)=3/3, 0 B zunanjih uteži.', en: 'forbid(unsafe_code)=3/3, deny(float)=3/3, 0 B external weights.' },
        { sl: 'objdump -d -C -M intel: FP_ARITH_OPCODES=0, FP_X87_OPCODES=0.', en: 'objdump -d -C -M intel: FP_ARITH_OPCODES=0, FP_X87_OPCODES=0.' },
        { sl: 'Izolirana čista gradnja rustc -O -D warnings in clippy -D: PASS.', en: 'Isolated clean build rustc -O -D warnings and clippy -D: PASS.' },
        { sl: '100/100 MB paritetne kontrolne točke in deterministični testi: PASS, dcc_resets=0.', en: '100/100 MB parity checkpoints and deterministic tests: PASS, dcc_resets=0.' },
        { sl: 'Neodvisni 8zNAS dekod (3:36:36): 100.000.000 B izhoda, CMP=PASS, SHA-256=MATCH.', en: 'Independent 8zNAS decode (3:36:36): 100,000,000 B output, CMP=PASS, SHA-256=MATCH.' },
        { sl: 'MaxRSS 4.578,42 MiB <= 4,50 GiB, potrjena linija 10 MB enwik7 do R164 (1.874.145 B).', en: 'MaxRSS 4,578.42 MiB <= 4.50 GiB, verified 10 MB enwik7 lineage through R164 (1,874,145 B).' }
      ]
    },
    {
      name: '8zC-DNA Mode::E40F',
      sub: { sl: 'Silesia 6/6 · 7/7 PASS', en: 'Silesia 6/6 · 7/7 PASS' },
      kpis: [
        { val: '24,629,815 B', sl: 'Silesia 6/6 (1,444029 bpb)', en: 'Silesia 6/6 (1.444029 bpb)' },
        { val: '−43,009 B', sl: 'pod E39IND22 (−0,1743 %)', en: 'below E39IND22 (−0.1743%)' },
        { val: '501.25 MiB', sl: 'MaxRSS <= 505 MiB (−7,05 MiB)', en: 'MaxRSS <= 505 MiB (−7.05 MiB)' },
        { val: '0 / 0 / 0', sl: 'FP · swaps · majpf (6/6)', en: 'FP · swaps · majpf (6/6)' }
      ],
      scope: {
        sl: 'Certificirana je 6/6 podmnožica Silesia (2026-12-25). Skupna 12/12 projekcija (39.715.996 B) čaka tek preostalih 6/12 datotek; do zpaq -m5 na 6/6 ostaja +489.901 B.',
        en: 'Certified on the 6/6 Silesia subset (2026-12-25). The 12/12 projection (39,715,996 B) awaits the remaining 6/12 runs; +489,901 B remains vs zpaq -m5 on 6/6.'
      },
      gates: [
        { sl: 'SHA256SUMS_E40 (10/10 OK), binary_sha256 (2/2 OK), r95 osnova (10/10 OK).', en: 'SHA256SUMS_E40 (10/10 OK), binary_sha256 (2/2 OK), r95 baseline (10/10 OK).' },
        { sl: '#![forbid(unsafe_code)], UNSAFE_KW_CLEAN=0, F32_F64_CLEAN=0, 0 B uteži.', en: '#![forbid(unsafe_code)], UNSAFE_KW_CLEAN=0, F32_F64_CLEAN=0, 0 B weights.' },
        { sl: 'objdump nad 181.805 instrukcijami: FP_ARITH_OPCODES=0, FP_X87_OPCODES=0.', en: 'objdump across 181,805 insns: FP_ARITH_OPCODES=0, FP_X87_OPCODES=0.' },
        { sl: 'rustc -O -D warnings (rc=0) + clippy-driver -D clippy::float_arithmetic (rc=0).', en: 'rustc -O -D warnings (rc=0) + clippy-driver -D clippy::float_arithmetic (rc=0).' },
        { sl: 'e25_egm_v2_tests (E400 pariteta + E40 kandidati): 2 passed, 0 failed (19,56 s).', en: 'e25_egm_v2_tests (E400 parity + E40 candidates): 2 passed, 0 failed (19.56 s).' },
        { sl: 'Neodvisni 6/6 dekod (47:05): 136.450.511 B raw, 6/6 CMP=PASS, 6/6 SHA_RT=PASS.', en: 'Independent 6/6 decode (47:05): 136,450,511 B raw, 6/6 CMP=PASS, 6/6 SHA_RT=PASS.' },
        { sl: 'Peak MaxRSS = 501,25 MiB <= 505,00 MiB (3,75 MiB rezerve), 6/6 swaps=0, majpf=0.', en: 'Peak MaxRSS = 501.25 MiB <= 505.00 MiB (3.75 MiB margin), 6/6 swaps=0, majpf=0.' }
      ]
    },
    {
      name: '8zTSP v84 (8T)',
      sub: { sl: '156/156 verify · 7/7 PASS', en: '156/156 verify · 7/7 PASS' },
      kpis: [
        { val: '31W / 0T / 5L', sl: '86,1 % vs 14T LKH-3.0.15', en: '86.1% vs 14T LKH-3.0.15' },
        { val: '12×–24× RAM', sl: '159,8 vs 3.289 MiB (256k)', en: '159.8 vs 3,289 MiB (256k)' },
        { val: '16W / 0T / 0L', sl: 'nevidni OOD vs v82 (7,2×)', en: 'unseen OOD vs v82 (7.2×)' },
        { val: '156 / 156', sl: '0-Float verify_8znas PASS', en: '0-Float verify_8znas PASS' }
      ],
      scope: {
        sl: 'Na 6 realnih TSPLIB mapah (10k–115k) enakojedrni 8T LKH še vodi (0W/12L končno, na 71k–115k le za +0,026..+0,090 pp pri 6,6×–8,3× manj RAM za 8zTSP).',
        en: 'On 6 real TSPLIB maps (10k–115k), matched-core 8T LKH still leads (0W/12L final, within +0.026..+0.090 pp at 71k–115k while 8zTSP uses 6.6×–8.3× less RAM).'
      },
      gates: [
        { sl: 'v84_8znas_cert.json + 11/11 in 15/15 SHA-256 readback manifestov: MATCH.', en: 'v84_8znas_cert.json + 11/11 and 15/15 SHA-256 readback manifests: MATCH.' },
        { sl: '#![forbid(unsafe_code)], 100 % splošna 2D koda, 0 hardkodiranja imen/mrež.', en: '#![forbid(unsafe_code)], 100% general 2D code, zero hardcoding of names/grids.' },
        { sl: 'verify_8znas uporablja 0-Float celoštevilsko EUC_2D metriko brez FP odstopanj.', en: 'verify_8znas uses a 0-Float integer EUC_2D metric with zero FP drift.' },
        { sl: 'Čista release gradnja na Razer Linux (8T), 0 opozoril, 184/184 servisov aktivnih.', en: 'Clean release build on Razer Linux (8T), 0 warnings, 184/184 service checks active.' },
        { sl: '142/142 determinističnih unit testov (MSVB, H-GPX2, DCC-V2, Void-Windows): PASS.', en: '142/142 deterministic unit tests (MSVB, H-GPX2, DCC-V2, Void-Windows): PASS.' },
        { sl: '72 Arena + 48 OOD + 36 TSPLIB = 156/156 veljavnih Hamiltonovih tur 1..N PASS.', en: '72 Arena + 48 OOD + 36 TSPLIB = 156/156 valid 1..N Hamiltonian tours PASS.' },
        { sl: 'OOD 64k/256k: 16W/0T/0L vs v82 (mediana 3,329 % → 0,462 %); 256k MaxRSS 159,8–185,5 MiB.', en: 'OOD 64k/256k: 16W/0T/0L vs v82 (median 3.329% → 0.462%); 256k MaxRSS 159.8–185.5 MiB.' }
      ]
    },
    {
      name: 'Bitshift-MSE v0.1.1',
      sub: { sl: '25.683/25.683 · 7/7 PASS', en: '25,683/25,683 · 7/7 PASS' },
      kpis: [
        { val: '25,683 / 25,683', sl: '23.733 Win + 1.950 Linux orakelj', en: '23,733 Win + 1,950 Linux oracle' },
        { val: '57.3 ms', sl: 'pink_1f N=10^5 (21,7× vs Fenwick)', en: 'pink_1f N=10^5 (21.7× vs Fenwick)' },
        { val: '196×–1,299×', sl: 'm=4 pospešek · N=10^7 v 28,18 s', en: 'm=4 speedup · N=10^7 in 28.18 s' },
        { val: '3 / 3 zaprti', sl: '8zNAS ulovi (BigU 0-Float prag)', en: '8zNAS catches (BigU 0-Float)' }
      ],
      scope: {
        sl: 'Jedro štetja parov je 100 % 0-Float (0 odstopanj proti O(N²) oraklju); končni -ln(A/B) se izračuna šele pri prikazu iz eksaktnih celoštevilskih števcev (A, B).',
        en: 'The pair-counting core is 100% 0-Float (0 mismatches vs O(N²) oracle); final -ln(A/B) is computed only at display time from exact integer counts (A, B).'
      },
      gates: [
        { sl: '30/30 (v0.1.1) + 50/50 (Faza 1) SHA-256 readback manifestov: MATCH.', en: '30/30 (v0.1.1) + 50/50 (Phase 1) SHA-256 readback manifests: MATCH.' },
        { sl: '#[deny(clippy::float_arithmetic)] + BigU threshold_for_scale_rational zapre BMSE-0FLOAT-01.', en: '#[deny(clippy::float_arithmetic)] + BigU threshold_for_scale_rational closes BMSE-0FLOAT-01.' },
        { sl: '0 FP aritmetičnih opkodov v jedru štetja parov pri binarni reviziji.', en: '0 FP arithmetic opcodes in the pair-counting core under binary audit.' },
        { sl: 'Navzkrižna gradnja Windows (OMEN) + Linux (BD-VM) z 0 opozorili in v0.1.1 popravki.', en: 'Cross-OS build on Windows (OMEN) + Linux (BD-VM) with 0 warnings and v0.1.1 fixes.' },
        { sl: '23.733/23.733 (Windows) + 1.950/1.950 (Linux 8zNAS orakelj): 0 odstopanj.', en: '23,733/23,733 (Windows) + 1,950/1,950 (Linux 8zNAS oracle): 0 mismatches.' },
        { sl: 'sine_sync N=10^7 (50 bilijonov parov): 4,26 s pri 0 listnih primerjavah; Incremental 4,4–21,4 µs.', en: 'sine_sync N=10^7 (50 trillion pairs): 4.26 s with 0 leaf comparisons; Incremental 4.4–21.4 µs.' },
        { sl: 'Preverjeni f64 robovi (26 vs 27 in > 2^53) + 100 % Windows/Linux pariteta števcev (A, B).', en: 'Verified f64 cliff edges (26 vs 27 and > 2^53) + 100% Windows/Linux (A, B) count parity.' }
      ]
    }
  ];

  function initTeamworkInteractive() {
    var tlRoot = document.getElementById('tw-interactive-timeline');
    var nasRoot = document.getElementById('tw-nas-explorer');
    if (!tlRoot && !nasRoot) return;

    var docRoot = document.documentElement;
    var filterMode = 'all';
    var activeStage = 3; // highlight Meta-Carbon / fRHP by default
    var activeArt = 0;
    var activeGate = 0;

    function getLang() {
      return docRoot.dataset.lang === 'sl' ? 'sl' : 'en';
    }

    function renderTimeline() {
      if (!tlRoot) return;
      var lang = getLang();
      var st = PIPELINE_STAGES[activeStage];

      var modeBar = '<div class="twx-mode-bar">' +
        '<div class="twx-btn-group" role="group" aria-label="' + (lang === 'sl' ? 'Filter pogleda časovnice' : 'Timeline view filter') + '">' +
        '<button type="button" class="twx-btn" data-tw-mode="all" aria-pressed="' + (filterMode === 'all') + '">' + (lang === 'sl' ? 'Celoten krog (0→6)' : 'Full Cycle (0→6)') + '</button>' +
        '<button type="button" class="twx-btn" data-tw-mode="frhp" aria-pressed="' + (filterMode === 'frhp') + '">' + (lang === 'sl' ? 'fRHP 11+1 + Meta-Carbon + ZBOR6' : 'fRHP 11+1 + Meta-Carbon + ZBOR6') + '</button>' +
        '<button type="button" class="twx-btn" data-tw-mode="audit" aria-pressed="' + (filterMode === 'audit') + '">' + (lang === 'sl' ? '8zNAS, Bug-Fix 5→4 & VAULT' : '8zNAS, Bug-Fix 5→4 & VAULT') + '</button>' +
        '</div></div>';

      var nodes = '<div class="twx-timeline" role="tablist" aria-label="' + (lang === 'sl' ? 'Koraki razvojnega cikla' : 'Development cycle stages') + '">';
      PIPELINE_STAGES.forEach(function (item, idx) {
        var dimmed = filterMode !== 'all' && item.groups.indexOf(filterMode) === -1;
        nodes += '<button type="button" class="twx-node' + (dimmed ? ' is-dimmed' : '') + '" role="tab" data-stage-idx="' + idx + '" aria-selected="' + (idx === activeStage) + '">' +
          '<span class="twx-node-code">' + item.code + '</span>' +
          '<span class="twx-node-label">' + item.short[lang] + '</span>' +
          '</button>';
      });
      nodes += '</div>';

      var chips = st.owners.map(function (o) { return '<span class="twx-chip">' + o + '</span>'; }).join('');
      var panel = '<div class="twx-panel" aria-live="polite">' +
        '<div class="twx-panel-head"><h3>' + st.title[lang] + '</h3><span class="twx-tag-pill">' + st.badge + '</span></div>' +
        '<p class="twx-panel-desc">' + st.desc[lang] + '</p>' +
        '<div class="twx-chips">' + chips + '</div>' +
        '<div class="twx-grid-3">' +
        '<div class="twx-cell"><strong>' + (lang === 'sl' ? 'Trda vrata / Invarianta' : 'Hard Gate / Invariant') + '</strong>' + st.gate[lang] + '</div>' +
        '<div class="twx-cell"><strong>' + (lang === 'sl' ? 'Decembrski dokazi' : 'Dec 2026 Verified Evidence') + '</strong>' + st.telemetry[lang] + '</div>' +
        '<div class="twx-cell"><strong>' + (lang === 'sl' ? 'Pot ob padcu / eskalaciji' : 'Failure / Escalation Path') + '</strong>' + st.escalation[lang] + '</div>' +
        '</div>' +
        '<div class="twx-nav-row">' +
        '<button type="button" class="twx-btn" data-stage-step="-1">← ' + (lang === 'sl' ? 'Prejšnji korak' : 'Previous Stage') + '</button>' +
        '<span style="font:500 0.72rem/1.4 Consolas,monospace; color:var(--muted);">' + (activeStage + 1) + ' / ' + PIPELINE_STAGES.length + '</span>' +
        '<button type="button" class="twx-btn" data-stage-step="1">' + (lang === 'sl' ? 'Naslednji korak' : 'Next Stage') + ' →</button>' +
        '</div></div>';

      tlRoot.innerHTML = modeBar + nodes + panel;
    }

    function renderNasExplorer() {
      if (!nasRoot) return;
      var lang = getLang();
      var art = ARTIFACTS[activeArt];
      var gate = GATES[activeGate];

      var tabs = '<div class="twx-art-tabs" role="tablist" aria-label="' + (lang === 'sl' ? '8zNAS verificirani decembrski primeri' : '8zNAS verified December examples') + '">';
      ARTIFACTS.forEach(function (item, idx) {
        tabs += '<button type="button" class="twx-art-tab" role="tab" data-nas-art="' + idx + '" aria-selected="' + (idx === activeArt) + '">' +
          '<span class="twx-art-title">' + item.name + '</span>' +
          '<span class="twx-art-sub">' + item.sub[lang] + '</span>' +
          '</button>';
      });
      tabs += '</div>';

      var kpis = '<div class="twx-kpis">';
      art.kpis.forEach(function (k) {
        kpis += '<div class="twx-kpi"><span class="twx-kpi-val">' + k.val + '</span><span class="twx-kpi-lbl">' + k[lang] + '</span></div>';
      });
      kpis += '</div>';

      var gateBtns = '<div class="twx-gate-list" role="group" aria-label="' + (lang === 'sl' ? '7 determinističnih vrat' : '7 deterministic gates') + '">';
      GATES.forEach(function (g, gi) {
        gateBtns += '<button type="button" class="twx-gate-btn" data-nas-gate="' + gi + '" aria-pressed="' + (gi === activeGate) + '">' +
          '<span class="twx-gate-id">G' + g.id + ' · PASS</span>' +
          '<span class="twx-gate-name">' + g.short[lang] + '</span>' +
          '</button>';
      });
      gateBtns += '</div>';

      var panel = '<div class="twx-panel" aria-live="polite">' +
        '<div class="twx-panel-head"><h3>' + art.name + ' — ' + gate.title[lang] + '</h3><span class="twx-tag-pill">GATE ' + gate.id + '/7 · PASS ✓</span></div>' +
        kpis +
        '<code class="twx-cmd">' + gate.cmd + '</code>' +
        '<p class="twx-panel-desc" style="color:var(--ink); margin-bottom:10px;">' + art.gates[activeGate][lang] + '</p>' +
        '<div class="twx-scope"><strong>' + (lang === 'sl' ? 'Epistemična in R4 meja: ' : 'Epistemic & R4 Boundary: ') + '</strong>' + art.scope[lang] + '</div>' +
        '<div class="twx-nav-row">' +
        '<button type="button" class="twx-btn" data-nas-step="-1">← ' + (lang === 'sl' ? 'Prejšnja vrata' : 'Previous Gate') + '</button>' +
        '<a class="twx-btn" href="../../8zNAS/#cert-inspector">' + (lang === 'sl' ? 'Odpri polni 8zNAS preglednik ↗' : 'Open full 8zNAS Inspector ↗') + '</a>' +
        '<button type="button" class="twx-btn" data-nas-step="1">' + (lang === 'sl' ? 'Naslednja vrata' : 'Next Gate') + ' →</button>' +
        '</div></div>';

      nasRoot.innerHTML = tabs + gateBtns + panel;
    }

    if (tlRoot) {
      tlRoot.addEventListener('click', function (e) {
        var modeBtn = e.target.closest('[data-tw-mode]');
        if (modeBtn) {
          filterMode = modeBtn.getAttribute('data-tw-mode');
          if (filterMode === 'frhp' && PIPELINE_STAGES[activeStage].groups.indexOf('frhp') === -1) activeStage = 2;
          if (filterMode === 'audit' && PIPELINE_STAGES[activeStage].groups.indexOf('audit') === -1) activeStage = 5;
          renderTimeline();
          return;
        }
        var nodeBtn = e.target.closest('[data-stage-idx]');
        if (nodeBtn) {
          activeStage = Number(nodeBtn.getAttribute('data-stage-idx')) || 0;
          renderTimeline();
          return;
        }
        var stepBtn = e.target.closest('[data-stage-step]');
        if (stepBtn) {
          var d = Number(stepBtn.getAttribute('data-stage-step')) || 0;
          activeStage = (activeStage + d + PIPELINE_STAGES.length) % PIPELINE_STAGES.length;
          renderTimeline();
        }
      });

      tlRoot.addEventListener('keydown', function (e) {
        var tab = e.target.closest('[data-stage-idx]');
        if (tab && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
          e.preventDefault();
          activeStage = (activeStage + (e.key === 'ArrowRight' ? 1 : -1) + PIPELINE_STAGES.length) % PIPELINE_STAGES.length;
          renderTimeline();
          var target = tlRoot.querySelector('[data-stage-idx="' + activeStage + '"]');
          if (target) target.focus();
        }
      });
    }

    if (nasRoot) {
      nasRoot.addEventListener('click', function (e) {
        var artBtn = e.target.closest('[data-nas-art]');
        if (artBtn) {
          activeArt = Number(artBtn.getAttribute('data-nas-art')) || 0;
          renderNasExplorer();
          return;
        }
        var gateBtn = e.target.closest('[data-nas-gate]');
        if (gateBtn) {
          activeGate = Number(gateBtn.getAttribute('data-nas-gate')) || 0;
          renderNasExplorer();
          return;
        }
        var stepBtn = e.target.closest('[data-nas-step]');
        if (stepBtn) {
          var d = Number(stepBtn.getAttribute('data-nas-step')) || 0;
          activeGate = (activeGate + d + GATES.length) % GATES.length;
          renderNasExplorer();
        }
      });
    }

    if (typeof MutationObserver !== 'undefined') {
      var lastLang = getLang();
      new MutationObserver(function () {
        var cur = getLang();
        if (cur !== lastLang) {
          lastLang = cur;
          renderTimeline();
          renderNasExplorer();
        }
      }).observe(docRoot, { attributes: true, attributeFilter: ['data-lang'] });
    }

    renderTimeline();
    renderNasExplorer();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTeamworkInteractive);
  } else {
    initTeamworkInteractive();
  }
})();
