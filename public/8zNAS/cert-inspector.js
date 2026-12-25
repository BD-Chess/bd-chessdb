(function () {
  'use strict';

  var GATES = [
    {
      id: 1,
      short: { sl: '1. SHA-256', en: '1. SHA-256' },
      title: { sl: 'Vrata 1 · SHA-256 manifesti in provenienca artefaktov', en: 'Gate 1 · SHA-256 Manifests & Artifact Provenance' },
      cmd: 'sha256sum -c SHA256SUMS_*.txt && sha256sum binary_sha256.txt'
    },
    {
      id: 2,
      short: { sl: '2. Čistoča', en: '2. Purity' },
      title: { sl: 'Vrata 2 · Statična čistoča kode (0-Unsafe, 0-Float, 0-Net)', en: 'Gate 2 · Static Code Purity (0-Unsafe, 0-Float, 0-Net)' },
      cmd: 'grep #![forbid(unsafe_code)] && deny(clippy::float_arithmetic) && 0 external weights'
    },
    {
      id: 3,
      short: { sl: '3. objdump', en: '3. objdump' },
      title: { sl: 'Vrata 3 · ELF & objdump strojna 0-Float revizija', en: 'Gate 3 · ELF & objdump Hardware 0-Float Audit' },
      cmd: 'readelf -d <bin> && objdump -d -C -M intel <bin> | count_fp_arith_and_x87'
    },
    {
      id: 4,
      short: { sl: '4. Build', en: '4. Build' },
      title: { sl: 'Vrata 4 · Izolirana čista gradnja & clippy-driver -D', en: 'Gate 4 · Isolated Clean Build & clippy-driver -D' },
      cmd: 'rustc --edition=2021 -O -D warnings && clippy-driver -D clippy::float_arithmetic -D clippy::float_cmp'
    },
    {
      id: 5,
      short: { sl: '5. Testi', en: '5. Tests' },
      title: { sl: 'Vrata 5 · Deterministični enotni in orakeljski testi', en: 'Gate 5 · Deterministic Unit & Oracle Tests' },
      cmd: 'cargo test -- --test-threads=1 / bitshift_mse_8znas_oracle.py'
    },
    {
      id: 6,
      short: { sl: '6. Dekod', en: '6. Verify' },
      title: { sl: 'Vrata 6 · Neodvisni dekod / verifikacija + bajtni cmp', en: 'Gate 6 · Independent Decode / Verify + Byte-Exact cmp' },
      cmd: 'decode -> cmp raw.bin dec.bin && sha256sum / verify_8znas (0-Float EUC_2D)'
    },
    {
      id: 7,
      short: { sl: '7. Meje/OOD', en: '7. Bounds/OOD' },
      title: { sl: 'Vrata 7 · Trde meje MaxRSS / swaps=0 / OOD / VAULT', en: 'Gate 7 · Hard MaxRSS / swaps=0 / OOD / VAULT Bounds' },
      cmd: '/usr/bin/time -v (MaxRSS <= cap, swaps=0, majpf=0) + unseen OOD holdout'
    }
  ];

  var ARTIFACTS = [
    {
      key: 'o125-r153',
      name: '8zC O125 R153',
      date: '2026-12-25',
      domain: { sl: '100 MB enwik8 · Clean-Room Rust', en: '100 MB enwik8 · Clean-Room Rust' },
      verdict: 'CERTIFIED PASS · 7/7',
      desc: {
        sl: 'Samostojni 100 % Clean-Room deterministični kompresor na celotnem 100 MB enwik8 z 0 B zunanjih uteži in 0 float operacijami.',
        en: 'Standalone 100% Clean-Room deterministic compressor on full 100 MB enwik8 with 0 B external weights and zero floating-point operations.'
      },
      kpis: [
        { val: '17,081,302 B', sl: 'enwik8 (1,366504 bpb · 5,8544×)', en: 'enwik8 (1.366504 bpb · 5.8544×)' },
        { val: '−774,427 B', sl: 'pod javnim SOTA zpaq 6.42', en: 'below public SOTA zpaq 6.42' },
        { val: '4,578.42 MiB', sl: 'MaxRSS <= 4,50 GiB · 0 FP', en: 'MaxRSS <= 4.50 GiB · 0 FP' },
        { val: '100 / 100 MB', sl: 'neodvisni dekod 3h36m CMP=PASS', en: 'independent decode 3h36m CMP=PASS' }
      ],
      scope: {
        sl: 'R4 meja: premaga zpaq 6.42 (−774 KB) in prejšnji R145 (−7.752 B) v razredu Clean-Room 0-Float brez zunanjih uteži; težki nevronski/GPL kodeki (nncp/cmix) ostajajo ločen razred.',
        en: 'R4 boundary: beats zpaq 6.42 (−774 KB) and prior R145 (−7,752 B) in the 0-Float Clean-Room zero-weight class; heavy neural/GPL codecs (nncp/cmix) remain a separate class.'
      },
      gates: [
        { sl: 'SHA-256 manifesti izvorne kode, zamrznjene binarke in 17.081.302 B arhiva: 100 % MATCH.', en: 'SHA-256 manifests of source code, frozen binary, and 17,081,302 B archive: 100% MATCH.' },
        { sl: 'forbid(unsafe_code)=3/3, deny(float)=3/3, 0 zunanjih uteži, 0 mrežnih klicev.', en: 'forbid(unsafe_code)=3/3, deny(float)=3/3, 0 external weights, 0 network calls.' },
        { sl: 'objdump -d -C -M intel: FP_ARITH_OPCODES=0 in FP_X87_OPCODES=0.', en: 'objdump -d -C -M intel: FP_ARITH_OPCODES=0 and FP_X87_OPCODES=0.' },
        { sl: 'Izolirana čista gradnja rustc -O -D warnings in clippy -D float_arithmetic: PASS (0 opozoril).', en: 'Isolated clean build rustc -O -D warnings and clippy -D float_arithmetic: PASS (0 warnings).' },
        { sl: '100/100 MB paritetni kontrolni bloki in deterministični unit testi: 100 % PASS, dcc_resets=0.', en: '100/100 MB parity checkpoints and deterministic unit tests: 100% PASS, dcc_resets=0.' },
        { sl: 'Neodvisni 8zNAS dekod na Linux VM (3:36:36): 100.000.000 B izhoda, CMP=PASS, SHA-256=MATCH.', en: 'Independent 8zNAS decode on Linux VM (3:36:36): 100,000,000 B output, CMP=PASS, SHA-256=MATCH.' },
        { sl: 'Peak MaxRSS = 4.578,42 MiB <= 4,50 GiB, 0 napak pomnilnika, preverjena 10 MB enwik7 linija do R164 (1.874.145 B).', en: 'Peak MaxRSS = 4,578.42 MiB <= 4.50 GiB, zero memory faults, verified 10 MB enwik7 lineage through R164 (1,874,145 B).' }
      ]
    },
    {
      key: 'dna-e40f',
      name: '8zC-DNA Mode::E40F',
      date: '2026-12-25',
      domain: { sl: 'Silesia 6/6 · b"8ZDNA121" r96', en: 'Silesia 6/6 · b"8ZDNA121" r96' },
      verdict: 'CERTIFIED PASS · 7/7',
      desc: {
        sl: 'Samorastoči epigenetski kodek z 0 B uteži in strogo mejo <= 505 MiB RAM: odprava dvojne alokacije (E40-0) + gosti RoSE-Gate/Prose FSM.',
        en: 'Zero-weight self-growing epigenetic codec under a hard <= 505 MiB RAM ceiling: double-allocation fix (E40-0) + dense RoSE-Gate/Prose FSM.'
      },
      kpis: [
        { val: '24,629,815 B', sl: 'Silesia 6/6 (1,444029 bpb)', en: 'Silesia 6/6 (1.444029 bpb)' },
        { val: '−43,009 B', sl: 'pod E39IND22 (−47.166 B pod E38)', en: 'below E39IND22 (−47,166 B vs E38)' },
        { val: '501.25 MiB', sl: 'Peak MaxRSS <= 505 MiB (−7,05 MiB!)', en: 'Peak MaxRSS <= 505 MiB (−7.05 MiB!)' },
        { val: '0 / 0 / 0', sl: 'FP opkodi · swaps · majpf (6/6)', en: 'FP opcodes · swaps · majpf (6/6)' }
      ],
      scope: {
        sl: 'Poštena razmejitev obsega: certificirana je 6/6 podmnožica Silesia (xml, reymont, dickens, samba, webster, mozilla). Skupna projekcija 12/12 = 39.715.996 B (1,499151 bpb) čaka zaključek neodvisnega teka preostalih 6/12 datotek; za zpaq -m5 na 6/6 še zaostaja +489.901 B.',
        en: 'Honest scope boundary: the 6/6 Silesia subset (xml, reymont, dickens, samba, webster, mozilla) is certified. The 12/12 projection (39,715,996 B / 1.499151 bpb) awaits independent runs on the remaining 6/12 files; gap to zpaq -m5 on 6/6 remains +489,901 B.'
      },
      gates: [
        { sl: 'SHA256SUMS_E40_20261225.txt (10/10 OK), binary_sha256.txt (2/2 OK) in zamrznjeni r95 manifest (10/10 OK).', en: 'SHA256SUMS_E40_20261225.txt (10/10 OK), binary_sha256.txt (2/2 OK), and frozen r95 manifest (10/10 OK).' },
        { sl: 'LINE1=#![forbid(unsafe_code)], UNSAFE_KW_CLEAN=0, F32_F64_CLEAN=0, EXTERN_KW=0, STD_NET=0, INCLUDE_BYTES=0 (opomba: #![deny(clippy::float_arithmetic)] dodajamo v r97).', en: 'LINE1=#![forbid(unsafe_code)], UNSAFE_KW_CLEAN=0, F32_F64_CLEAN=0, EXTERN_KW=0, STD_NET=0, INCLUDE_BYTES=0 (note: #![deny(clippy::float_arithmetic)] slated for r97 header).' },
        { sl: 'readelf DT_NEEDED le libc/libgcc/ld-linux; objdump nad 181.805 instrukcijami: FP_ARITH_OPCODES=0, FP_X87_OPCODES=0.', en: 'readelf DT_NEEDED only libc/libgcc/ld-linux; objdump across 181,805 insns: FP_ARITH_OPCODES=0, FP_X87_OPCODES=0.' },
        { sl: 'rustc --edition=2021 -O -D warnings (rc=0, 0 opozoril) + clippy-driver -D clippy::float_arithmetic -D clippy::float_cmp (rc=0, 0 FP napak).', en: 'rustc --edition=2021 -O -D warnings (rc=0, 0 warnings) + clippy-driver -D clippy::float_arithmetic -D clippy::float_cmp (rc=0, 0 FP errors).' },
        { sl: 'e25_egm_v2_tests (e400_bit_identical_to_e39ind22, e40_candidates_unit): 2 passed, 0 failed (19,56 s, MaxRSS 338,80 MiB).', en: 'e25_egm_v2_tests (e400_bit_identical_to_e39ind22, e40_candidates_unit): 2 passed, 0 failed (19.56 s, MaxRSS 338.80 MiB).' },
        { sl: 'Neodvisni 6/6 dekod (47:05.09, 47,17 KiB/s): 136.450.511 B raw, 6/6 magic=8ZDNA121, 6/6 CMP=PASS, 6/6 SHA_RT=PASS, mozilla payload bitno identičen E39IND22.', en: 'Independent 6/6 decode (47:05.09, 47.17 KiB/s): 136,450,511 B raw, 6/6 magic=8ZDNA121, 6/6 CMP=PASS, 6/6 SHA_RT=PASS, mozilla payload bit-identical to E39IND22.' },
        { sl: 'Peak MaxRSS = 513.280 KiB (501,25 MiB <= 505,00 MiB na webster, 3,75 MiB rezerve), 6/6 swaps=0, 6/6 majpf=0, min MemAvailable 24,86 GiB.', en: 'Peak MaxRSS = 513,280 KiB (501.25 MiB <= 505.00 MiB on webster, 3.75 MiB margin), 6/6 swaps=0, 6/6 majpf=0, min MemAvailable 24.86 GiB.' }
      ]
    },
    {
      key: 'tsp-v84',
      name: '8zTSP v84 (8T)',
      date: '2026-12-25',
      domain: { sl: '2D MSVB + H-GPX2 + Void-Windows', en: '2D MSVB + H-GPX2 + Void-Windows' },
      verdict: 'CERTIFIED PASS · 7/7',
      desc: {
        sl: '100 % splošni 2D TSP reševalnik (0 hardkodiranja) z večskalnimi void-mostovi, H-GPX2 križanjem in DCC-V2/P-GLS regulacijo.',
        en: '100% general 2D TSP solver (zero hardcoding) with multi-scale void bridges, H-GPX2 recombination, and DCC-V2/P-GLS penalties.'
      },
      kpis: [
        { val: '31W / 0T / 5L', sl: '86,1 % vs 14T LKH-3.0.15 (64k–256k)', en: '86.1% vs 14T LKH-3.0.15 (64k–256k)' },
        { val: '12×–24× manj RAM', sl: '159,8 vs 3.289,0 MiB (256k/120s)', en: '159.8 vs 3,289.0 MiB (256k/120s)' },
        { val: '16W / 0T / 0L', sl: 'nevidni OOD vs v82 (7,2× nižji gap)', en: 'unseen OOD vs v82 (7.2× lower gap)' },
        { val: '156 / 156 PASS', sl: '72 Arena + 48 OOD + 36 TSPLIB verify', en: '72 Arena + 48 OOD + 36 TSPLIB verify' }
      ],
      scope: {
        sl: 'Poštena R4 razmejitev: na 4 nevidnih OOD svetovih (256k@120s) izenači 2W/2L proti 8T LKH pri 11,7× manj RAM; na 6 realnih TSPLIB mapah (10k–115k) 8T LKH še vodi (0W/12L končno, a na 71k–115k le za +0,026..+0,090 pp pri 6,6×–8,3× manj RAM za 8zTSP).',
        en: 'Honest R4 boundary: ties 8T LKH 2W/2L on unseen 256k@120s OOD worlds at 11.7× less RAM; on 6 real TSPLIB maps (10k–115k) 8T LKH still leads (0W/12L final, within +0.026..+0.090 pp at 71k–115k while 8zTSP uses 6.6×–8.3× less RAM).'
      },
      gates: [
        { sl: 'v84_8znas_cert.json in 11/11 + 15/15 SHA-256 readback manifestov na arhivu: 100 % MATCH.', en: 'v84_8znas_cert.json plus 11/11 and 15/15 SHA-256 readback manifests: 100% MATCH.' },
        { sl: '#![forbid(unsafe_code)], 100 % splošna 2D koda brez prepoznavanja imen ali mrežnih generatorjev.', en: '#![forbid(unsafe_code)], 100% general 2D code with zero instance-name or generator hardcoding.' },
        { sl: 'Verifikator tur verify_8znas uporablja 0-Float celoštevilsko EUC_2D metriko brez zaokrožitvenih razlik.', en: 'Tour auditor verify_8znas uses a 0-Float integer EUC_2D metric with zero rounding drift.' },
        { sl: 'Čista Rust release gradnja na Razer Linux (8T fiksno), brez opozoril in brez motenja javnega vodnika (184/184 active).', en: 'Clean Rust release build on Razer Linux (8T pinned), zero warnings and zero service disruption (184/184 active).' },
        { sl: '142/142 determinističnih enotnih testov PASS (vključno z GPX2, DCC-V2 in Void-Windows).', en: '142/142 deterministic unit tests PASS (including GPX2, DCC-V2, and Void-Windows).' },
        { sl: '72/72 (Arena) + 48/48 (OOD) + 36/36 (TSPLIB) = 156/156 tur neodvisno potrjenih kot veljavne Hamiltonove permutacije 1..N.', en: '72/72 (Arena) + 48/48 (OOD) + 36/36 (TSPLIB) = 156/156 tours independently verified as valid 1..N Hamiltonian permutations.' },
        { sl: 'Nevidni OOD 64k/256k: 16W/0T/0L vs v82 (mediana gap 3,329 % → 0,462 % = 7,2×), 256k MaxRSS 159,8–185,5 MiB (do 20,6× manj od LKH).', en: 'Unseen OOD 64k/256k: 16W/0T/0L vs v82 (median gap 3.329% → 0.462% = 7.2×), 256k MaxRSS 159.8–185.5 MiB (up to 20.6× less than LKH).' }
      ]
    },
    {
      key: 'bitshift-mse',
      name: 'Bitshift-MSE v0.1.1',
      date: '2026-12-25',
      domain: { sl: 'Eksaktna SampEn · 0-Float BigU', en: 'Exact SampEn · 0-Float BigU' },
      verdict: 'CERTIFIED PASS · 7/7',
      desc: {
        sl: 'Eksaktna večskalna vzorčna entropija (m=2..4) s celoštevilskim bitshift sitom in racionalnim BigU pragom brez FP napak.',
        en: 'Exact multiscale Sample Entropy (m=2..4) with integer bitshift sieve and exact rational BigU threshold free of FP drift.'
      },
      kpis: [
        { val: '23,733 / 23,733', sl: 'Windows + 1.950/1.950 Linux orakelj', en: 'Windows + 1,950/1,950 Linux oracle' },
        { val: '57.3 ms', sl: 'pink_1f N=10^5 (21,7× vs Fenwick)', en: 'pink_1f N=10^5 (21.7× vs Fenwick)' },
        { val: '196×–1,299×', sl: 'pospešek pri m=4 · N=10^7 v 28,18 s', en: 'speedup at m=4 · N=10^7 in 28.18 s' },
        { val: '3 / 3 zaprti', sl: '8zNAS v0.1.0 ulovi (BigU 0-Float)', en: '8zNAS v0.1.0 catches (BigU 0-Float)' }
      ],
      scope: {
        sl: 'R4/R6 opomba: jedro štetja parov je 100 % 0-Float in bitno eksaktno proti O(N²) oraklju (0 odstopanj); končni -ln(A/B) se izračuna šele ob končnem prikazu iz eksaktnih celoštevilskih števcev (A, B).',
        en: 'R4/R6 note: the pair-counting core is 100% 0-Float and bit-exact against the O(N²) oracle (0 mismatches); the final -ln(A/B) is evaluated only at display time from exact integer counts (A, B).'
      },
      gates: [
        { sl: '30/30 (v0.1.1) in 50/50 (Faza 1) SHA-256 readback manifestov arhiviranih brez odstopanj.', en: '30/30 (v0.1.1) and 50/50 (Phase 1) SHA-256 readback manifests archived with zero mismatches.' },
        { sl: '#[deny(clippy::float_arithmetic)] v celotnem jedru štetja; BigU threshold_for_scale_rational zapira BMSE-0FLOAT-01.', en: '#[deny(clippy::float_arithmetic)] across the counting core; BigU threshold_for_scale_rational closes BMSE-0FLOAT-01.' },
        { sl: '0 FP aritmetičnih opkodov v jedru štetja pri strojni reviziji binarke.', en: '0 FP arithmetic opcodes in the counting core under binary disassembly audit.' },
        { sl: 'Čista navzkrižna gradnja Windows (OMEN) + Linux (BD-VM) z 0 opozorili in vključeno v0.1.1 zaščito BMSE-STATS-02 / BMSE-INC-DIM-03.', en: 'Clean cross-OS build on Windows (OMEN) + Linux (BD-VM) with 0 warnings and v0.1.1 fixes BMSE-STATS-02 / BMSE-INC-DIM-03.' },
        { sl: '23.733/23.733 (Windows) + 1.950/1.950 (neodvisni Linux 8zNAS orakelj bitshift_mse_8znas_oracle.py): 0 odstopanj.', en: '23,733/23,733 (Windows) + 1,950/1,950 (independent Linux 8zNAS oracle bitshift_mse_8znas_oracle.py): 0 discrepancies.' },
        { sl: 'Na sine_sync N=10^7 (50 bilijonov parov): 4,26 s pri 0 listnih primerjavah; pretočni IncrementalSampEn: 4,4–21,4 µs/vzorec (105×–537×).', en: 'On sine_sync N=10^7 (50 trillion pairs): 4.26 s with 0 leaf comparisons; streaming IncrementalSampEn: 4.4–21.4 µs/sample (105×–537×).' },
        { sl: 'Preverjeni robni f64 klifi (26 vs 27 in > 2^53) in navzkrižna Windows/Linux bitna pariteta števcev (A, B) na vseh skalah.', en: 'Verified edge f64 cliffs (26 vs 27 and > 2^53) plus cross-OS Windows/Linux exact (A, B) count parity across all scales.' }
      ]
    }
  ];

  var TW_STAGES = [
    {
      idx: '00',
      nas: true,
      mode: 'core',
      short: { sl: 'Sidro R4', en: 'R4 Anchor' },
      title: { sl: 'Korak 0 · Cilj, R4 Public SOTA & zaklenjeni VAULT/OOD', en: 'Step 0 · Goal, R4 Public SOTA & Locked VAULT/OOD' },
      owners: ['BD', '8zNAS', 'Cloud Core 6'],
      gate: { sl: '00_FROZEN_EVIDENCE_PACKAGE.md + R4 tabela + zaklenjen VAULT', en: '00_FROZEN_EVIDENCE_PACKAGE.md + R4 table + locked VAULT' },
      telemetry: { sl: 'Vsak projekt najprej meri javni SOTA na istem železu (zpaq, LKH-3, Sweep+Fenwick).', en: 'Every project benchmarks public SOTA first on matched silicon (zpaq, LKH-3, Sweep+Fenwick).' },
      failure: { sl: 'Brez R4 osnove ali zaklenjenega OOD holdouta se razvojni krog sploh ne odpre.', en: 'Without an R4 baseline or locked OOD holdout, the cycle does not open.' }
    },
    {
      idx: '01',
      nas: false,
      mode: 'frhp',
      short: { sl: 'Seme R5', en: 'R5 Seed' },
      title: { sl: 'Korak 1 · R5 Analogni prevod & človeško seme (HAI8)', en: 'Step 1 · R5 Analogical Translation & Human Seed (HAI8)' },
      owners: ['BD (Human Compass)', 'HAI8 Workshop'],
      gate: { sl: 'Analogija + izrečena skrita omejitev + neobremenjeno seme', en: 'Analogy + stated hidden limit + unburdened human seed' },
      telemetry: { sl: 'R5 seme samodejno vklopi široko raziskovanje fRHP 11+1.', en: 'A fresh R5 seed automatically triggers wide fRHP 11+1 exploration.' },
      failure: { sl: 'Če AI predlaga rešitev prezgodaj (pred Korakom 3 HAI8), je protokol kršen.', en: 'If AI proposes solutions prematurely (before HAI8 Step 3), the protocol is violated.' }
    },
    {
      idx: '02',
      nas: false,
      mode: 'frhp',
      short: { sl: 'fRHP 11+1', en: 'fRHP 11+1' },
      title: { sl: 'Korak 2 · 11 izoliranih glasov fRHP + GRAVEYARD Dedup', en: 'Step 2 · 11 Isolated fRHP Voices + GRAVEYARD Dedup' },
      owners: ['11× Isolated Voices (V01..V11)', 'Razer RTX 3080 Dedup', 'OMEN RTX 5090'],
      gate: { sl: '0 navzkrižnega vpogleda med V01..V11 + Razer GRAVEYARD dedup (max 25)', en: 'Zero cross-peek across V01..V11 + Razer GRAVEYARD dedup (max 25)' },
      telemetry: { sl: 'Ne-blokirajoči Razer dedup z 0 € stroška + takojšen fallback na Linux VM / Jedro 6.', en: 'Non-blocking €0 Razer dedup with immediate fallback to Linux VM / Core 6.' },
      failure: { sl: 'Epistemično pravilo: seje predlagajo in kritizirajo, a nikoli ne izločijo izvedljive ideje brez Arene.', en: 'Epistemic rule: sessions propose & critique, never bury a runnable idea without the Arena.' }
    },
    {
      idx: '03',
      nas: false,
      mode: 'frhp',
      short: { sl: 'Meta-Carbon', en: 'Meta-Carbon' },
      title: { sl: 'Korak 3 · Dvostopenjska Meta-Carbon sinteza (S1+S2+S3 → MC)', en: 'Step 3 · 2-Stage Meta-Carbon Synthesis (S1+S2+S3 → MC)' },
      owners: ['S1 Carbon', 'S2 Neon', 'S3 Helium', 'Stage-2 Meta-Carbon'],
      gate: { sl: 'Dobesedno kosovno branje V01..V11 + ohranjene sledi [V01]..[V11]', en: 'Verbatim chunking of V01..V11 + preserved [V01]..[V11] provenance' },
      telemetry: { sl: 'Zmagovalec slepega ZBOR6: 6/6 soglasno (525/600 skupaj · 434/500 5 ne-Gemini sodnikov).', en: 'Unanimous 6/6 blind ZBOR6 winner (525/600 all-6 · 434/500 across 5 non-Gemini judges).' },
      failure: { sl: 'Pri časovni omejitvi enostopenjska rezerva Neon/Carbon; vedno vključi Razdelek 5 (Odprta vprašanja).', en: 'Under tight time cap, 1-stage Neon/Carbon fallback; mandatory Section 5 Open Questions.' }
    },
    {
      idx: '04',
      nas: true,
      mode: 'frhp',
      short: { sl: 'ZBOR6 + Spec', en: 'ZBOR6 + Spec' },
      title: { sl: 'Korak 4 · 6-članski slepi ZBOR (LEAK_AUDIT=0) & kvorum', en: 'Step 4 · 6-Judge Blind ZBOR (LEAK_AUDIT=0) & Quorum' },
      owners: ['8zNAS Blind Key', '6 Independent Model Families'],
      gate: { sl: 'LEAK_AUDIT = 0 · >= 2/3 kvorum (min 3) · 1/6 Dokazani Veto', en: 'LEAK_AUDIT = 0 · >= 2/3 quorum (min 3) · 1/6 Proven Veto' },
      telemetry: { sl: 'FINAL_BLIND_ZBOR_V2: Kendall W = 0,8831, 100 % ujemanje vrstnega reda 5 ne-Gemini vs 6J.', en: 'FINAL_BLIND_ZBOR_V2: Kendall W = 0.8831, 100% rank agreement between 5 non-Gemini and all 6.' },
      failure: { sl: 'Pavšalni dvom brez dokaza ali protiprimera NE blokira prehoda v Mini-Areno.', en: 'Unproven doubt without a counterexample NEVER blocks Mini-Arena execution.' }
    },
    {
      idx: '05',
      nas: true,
      mode: 'core',
      short: { sl: '8zNAS + Arena', en: '8zNAS + Arena' },
      title: { sl: 'Korak 5 · 7-vratna 8zNAS certifikacija & 5→4 Bug-Fix (max 2×)', en: 'Step 5 · 7-Gate 8zNAS Certification & 5→4 Bug-Fix (max 2×)' },
      owners: ['8zNAS Deterministic Auditor', 'OMEN / Razer / HP PC Arenas'],
      gate: { sl: 'rustc + clippy -D + objdump 0-Float + cmp + SHA-256 + MaxRSS', en: 'rustc + clippy -D + objdump 0-Float + cmp + SHA-256 + MaxRSS' },
      telemetry: { sl: 'Dec 2026: O125 R153 (7/7), Mode::E40F (7/7), 8zTSP v84 (156/156), Bitshift-MSE v0.1.1 (25.683/25.683).', en: 'Dec 2026: O125 R153 (7/7), Mode::E40F (7/7), 8zTSP v84 (156/156), Bitshift-MSE v0.1.1 (25,683/25,683).' },
      failure: { sl: 'Po > 2× neuspešnem popravku determinizma sledi takojšen REVERT → GRAVEYARD kot IMPL_BLOCKED.', en: 'After > 2 failed repair attempts, immediate REVERT → GRAVEYARD tagged IMPL_BLOCKED.' }
    },
    {
      idx: '06',
      nas: true,
      mode: 'core',
      short: { sl: 'Odločitev', en: 'Decide' },
      title: { sl: 'Korak 6 · 4 zaprte izhodne poti (KEEP / REVERT / PLATO / VAULT)', en: 'Step 6 · 4 Closed Decision Paths (KEEP / REVERT / PLATO / VAULT)' },
      owners: ['8zNAS OOD/VAULT', 'Project Lead', 'BD Final GO'],
      gate: { sl: 'VAULT/OOD PASS → BD GO · VAULT FAIL → OVERFIT_REJECTED', en: 'VAULT/OOD PASS → BD GO · VAULT FAIL → OVERFIT_REJECTED' },
      telemetry: { sl: 'Vsak KEEP dobi 0-časovno diff čistko; PLATO (3× težki / 5× hitri) sproži R5 vrnitev k BD.', en: 'Every KEEP gets zero-cost diff cleanup; PLATO (3× heavy / 5× fast) triggers R5 handback to BD.' },
      failure: { sl: 'Poraz v Areni gre v GRAVEYARD_<PROJEKT>.md (IDEA_FALSIFIED) — negativni spomin prepreči ponavljanje.', en: 'Arena defeat enters GRAVEYARD_<PROJECT>.md (IDEA_FALSIFIED) so dead ends are never repeated.' }
    }
  ];

  function init8zNasInteractive() {
    var certRoot = document.getElementById('cert-inspector-app');
    var twRoot = document.getElementById('tw-mini-app');
    if (!certRoot && !twRoot) return;

    var docRoot = document.documentElement;
    var activeArtIdx = 0;
    var activeGateIdx = 0;
    var viewMode = 'stepper'; // 'stepper' | 'all7' | 'compare'
    var activeTwIdx = 5; // highlight Step 5 (8zNAS) by default

    function getLang() {
      return docRoot.dataset.language === 'en' ? 'en' : 'sl';
    }

    function renderCertInspector() {
      if (!certRoot) return;
      var lang = getLang();
      var art = ARTIFACTS[activeArtIdx];
      var gate = GATES[activeGateIdx];

      var tabsHtml = '<div class="nas-artifact-tabs" role="tablist" aria-label="' +
        (lang === 'en' ? 'Verified December 2026 artifacts' : 'Verificirani decembrski artefakti 2026') + '">';
      ARTIFACTS.forEach(function (item, idx) {
        var sel = idx === activeArtIdx;
        tabsHtml += '<button type="button" class="nas-art-tab" role="tab" data-art-idx="' + idx + '" aria-selected="' + sel + '">' +
          '<span class="nas-art-name">' + item.name + '</span>' +
          '<span class="nas-art-meta">' + item.domain[lang] + '</span>' +
          '<span class="nas-art-badge">' + item.verdict + '</span>' +
          '</button>';
      });
      tabsHtml += '</div>';

      var kpisHtml = '<div class="nas-kpi-row">';
      art.kpis.forEach(function (k) {
        kpisHtml += '<div class="nas-kpi"><span class="nas-kpi-val">' + k.val + '</span><span class="nas-kpi-lbl">' + k[lang] + '</span></div>';
      });
      kpisHtml += '</div>';

      var summaryHtml = '<div class="nas-summary">' +
        '<div class="nas-summary-top">' +
        '<h3 class="nas-summary-title">' + art.name + ' · ' + art.domain[lang] + '</h3>' +
        '<span class="nas-summary-stamp">' + art.date + ' · ' + art.verdict + '</span>' +
        '</div>' +
        '<p class="nas-summary-desc">' + art.desc[lang] + '</p>' +
        kpisHtml +
        '<div class="nas-scope-note"><strong>' + (lang === 'en' ? 'Epistemic & R4 Scope: ' : 'Epistemična in R4 meja: ') + '</strong>' + art.scope[lang] + '</div>' +
        '</div>';

      var barHtml = '<div class="nas-gates-bar">' +
        '<span class="eyebrow" style="margin:0;">' + (lang === 'en' ? '7 DETERMINISTIC CERTIFICATION GATES' : '7 DETERMINISTIČNIH VRAT CERTIFIKACIJE') + '</span>' +
        '<div class="nas-view-btns" role="group" aria-label="' + (lang === 'en' ? 'Inspector view' : 'Pogled preglednika') + '">' +
        '<button type="button" class="nas-btn" data-nas-view="stepper" aria-pressed="' + (viewMode === 'stepper') + '">' + (lang === 'en' ? 'Gate-by-Gate' : 'Vrata po vratih') + '</button>' +
        '<button type="button" class="nas-btn" data-nas-view="all7" aria-pressed="' + (viewMode === 'all7') + '">' + (lang === 'en' ? 'All 7 Gates' : 'Vseh 7 vrat') + '</button>' +
        '<button type="button" class="nas-btn" data-nas-view="compare" aria-pressed="' + (viewMode === 'compare') + '">' + (lang === 'en' ? 'Compare 4 Artifacts' : 'Primerjaj vse 4') + '</button>' +
        '</div></div>';

      var bodyHtml = '';
      if (viewMode === 'stepper') {
        bodyHtml += '<div class="nas-gate-strip" role="group" aria-label="' + (lang === 'en' ? 'Select gate 1 to 7' : 'Izberi vrata 1 do 7') + '">';
        GATES.forEach(function (g, gi) {
          bodyHtml += '<button type="button" class="nas-gate-btn" data-gate-idx="' + gi + '" aria-pressed="' + (gi === activeGateIdx) + '">' +
            '<span class="nas-gate-num">G' + g.id + ' · PASS</span>' +
            '<span class="nas-gate-short">' + g.short[lang] + '</span>' +
            '</button>';
        });
        bodyHtml += '</div>';

        bodyHtml += '<div class="nas-gate-detail" aria-live="polite">' +
          '<div class="nas-gate-detail-head">' +
          '<h4>' + gate.title[lang] + '</h4>' +
          '<span class="nas-art-badge">GATE ' + gate.id + '/7 · PASS ✓</span>' +
          '</div>' +
          '<code class="nas-cmd-pill">' + gate.cmd + '</code>' +
          '<p class="nas-gate-evidence"><strong>' + art.name + ':</strong> ' + art.gates[activeGateIdx][lang] + '</p>' +
          '<div class="nas-gate-nav">' +
          '<button type="button" class="nas-btn" data-gate-step="-1">← ' + (lang === 'en' ? 'Previous Gate' : 'Prejšnja vrata') + '</button>' +
          '<button type="button" class="nas-btn" data-gate-step="1">' + (lang === 'en' ? 'Next Gate' : 'Naslednja vrata') + ' →</button>' +
          '</div></div>';
      } else if (viewMode === 'all7') {
        bodyHtml += '<div class="nas-all-gates">';
        GATES.forEach(function (g, gi) {
          bodyHtml += '<div class="nas-all-row">' +
            '<div class="nas-all-row-head"><span>' + g.title[lang] + '</span><span class="nas-art-badge">PASS ✓</span></div>' +
            '<p>' + art.gates[gi][lang] + '</p>' +
            '</div>';
        });
        bodyHtml += '</div>';
      } else {
        bodyHtml += '<div class="table-scroll"><table>' +
          '<thead><tr><th>' + (lang === 'en' ? 'Artifact (Dec 2026)' : 'Artefakt (Dec 2026)') + '</th>' +
          '<th>' + (lang === 'en' ? 'Primary Metric' : 'Glavna metrika') + '</th>' +
          '<th>' + (lang === 'en' ? 'R4 Comparison' : 'Primerjava R4') + '</th>' +
          '<th>' + (lang === 'en' ? 'Purity & Bounds' : 'Čistoča & Meje') + '</th>' +
          '<th>' + (lang === 'en' ? '8zNAS Verdict' : '8zNAS Sodba') + '</th></tr></thead><tbody>';
        ARTIFACTS.forEach(function (item) {
          bodyHtml += '<tr><th scope="row">' + item.name + '</th>' +
            '<td>' + item.kpis[0].val + '</td>' +
            '<td>' + item.kpis[1].val + '</td>' +
            '<td>' + item.kpis[2].val + '</td>' +
            '<td><b>' + item.verdict + '</b></td></tr>';
        });
        bodyHtml += '</tbody></table></div>';
      }

      certRoot.innerHTML = tabsHtml + summaryHtml + barHtml + bodyHtml;
    }

    function renderTwTimeline() {
      if (!twRoot) return;
      var lang = getLang();
      var st = TW_STAGES[activeTwIdx];

      var stripHtml = '<div class="tw-stage-strip" role="group" aria-label="' + (lang === 'en' ? 'TEAMWORK R7.1 + fRHP stages' : 'Koraki TEAMWORK R7.1 + fRHP') + '">';
      TW_STAGES.forEach(function (item, idx) {
        stripHtml += '<button type="button" class="tw-stage-btn" data-tw-idx="' + idx + '" data-nas-owned="' + item.nas + '" aria-pressed="' + (idx === activeTwIdx) + '">' +
          '<span class="tw-st-idx">' + item.idx + (item.nas ? ' · 8zNAS' : '') + '</span>' +
          '<span class="tw-st-lbl">' + item.short[lang] + '</span>' +
          '</button>';
      });
      stripHtml += '</div>';

      var chipsHtml = st.owners.map(function (o) { return '<span class="tw-chip">' + o + '</span>'; }).join('');
      var detailHtml = '<div class="tw-detail-card" aria-live="polite">' +
        '<h4>' + st.title[lang] + '</h4>' +
        '<div class="tw-detail-meta">' + chipsHtml + '</div>' +
        '<div class="tw-detail-grid">' +
        '<div class="tw-detail-cell"><strong>' + (lang === 'en' ? 'Hard Gate / Invariant' : 'Trda vrata / Invarianta') + '</strong>' + st.gate[lang] + '</div>' +
        '<div class="tw-detail-cell"><strong>' + (lang === 'en' ? 'Verified Dec 2026 Telemetry' : 'Preverjena decembrska telemetrija') + '</strong>' + st.telemetry[lang] + '</div>' +
        '</div>' +
        '<div class="tw-detail-cell" style="margin-top:10px;"><strong>' + (lang === 'en' ? 'Failure / Escalation Path' : 'Pot ob padcu / eskalaciji') + '</strong>' + st.failure[lang] + '</div>' +
        '<div class="nas-gate-nav">' +
        '<button type="button" class="nas-btn" data-tw-step="-1">← ' + (lang === 'en' ? 'Previous Stage' : 'Prejšnji korak') + '</button>' +
        '<button type="button" class="nas-btn" data-tw-step="1">' + (lang === 'en' ? 'Next Stage' : 'Naslednji korak') + ' →</button>' +
        '</div></div>';

      twRoot.innerHTML = stripHtml + detailHtml;
    }

    if (certRoot) {
      certRoot.addEventListener('click', function (e) {
        var artBtn = e.target.closest('[data-art-idx]');
        if (artBtn) {
          activeArtIdx = Number(artBtn.getAttribute('data-art-idx')) || 0;
          renderCertInspector();
          return;
        }
        var viewBtn = e.target.closest('[data-nas-view]');
        if (viewBtn) {
          viewMode = viewBtn.getAttribute('data-nas-view');
          renderCertInspector();
          return;
        }
        var gateBtn = e.target.closest('[data-gate-idx]');
        if (gateBtn) {
          activeGateIdx = Number(gateBtn.getAttribute('data-gate-idx')) || 0;
          renderCertInspector();
          return;
        }
        var stepBtn = e.target.closest('[data-gate-step]');
        if (stepBtn) {
          var delta = Number(stepBtn.getAttribute('data-gate-step')) || 0;
          activeGateIdx = (activeGateIdx + delta + GATES.length) % GATES.length;
          renderCertInspector();
        }
      });

      certRoot.addEventListener('keydown', function (e) {
        var tab = e.target.closest('[data-art-idx]');
        if (tab && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
          e.preventDefault();
          activeArtIdx = (activeArtIdx + (e.key === 'ArrowRight' ? 1 : -1) + ARTIFACTS.length) % ARTIFACTS.length;
          renderCertInspector();
          var nextTab = certRoot.querySelector('[data-art-idx="' + activeArtIdx + '"]');
          if (nextTab) nextTab.focus();
        }
      });
    }

    if (twRoot) {
      twRoot.addEventListener('click', function (e) {
        var stBtn = e.target.closest('[data-tw-idx]');
        if (stBtn) {
          activeTwIdx = Number(stBtn.getAttribute('data-tw-idx')) || 0;
          renderTwTimeline();
          return;
        }
        var stepBtn = e.target.closest('[data-tw-step]');
        if (stepBtn) {
          var delta = Number(stepBtn.getAttribute('data-tw-step')) || 0;
          activeTwIdx = (activeTwIdx + delta + TW_STAGES.length) % TW_STAGES.length;
          renderTwTimeline();
        }
      });
    }

    if (typeof MutationObserver !== 'undefined') {
      var lastLang = getLang();
      new MutationObserver(function () {
        var cur = getLang();
        if (cur !== lastLang) {
          lastLang = cur;
          renderCertInspector();
          renderTwTimeline();
        }
      }).observe(docRoot, { attributes: true, attributeFilter: ['data-language'] });
    }

    renderCertInspector();
    renderTwTimeline();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init8zNasInteractive);
  } else {
    init8zNasInteractive();
  }
})();
