(function () {
  'use strict';

  var STORAGE_KEY = 'hai8-killgate-worksheet-v1';

  /* Pure-JS synchronous FIPS 180-4 SHA-256 (zero external libs, works on http:// and file://) */
  function sha256Hex(str) {
    var bytes;
    if (typeof TextEncoder !== 'undefined') {
      bytes = new TextEncoder().encode(str);
    } else {
      var utf8 = unescape(encodeURIComponent(str));
      bytes = new Uint8Array(utf8.length);
      for (var i = 0; i < utf8.length; i++) bytes[i] = utf8.charCodeAt(i);
    }

    var K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];

    var H = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ];

    var bitLen = bytes.length * 8;
    var paddedLen = (((bytes.length + 9 + 63) >> 6) << 6);
    var msg = new Uint8Array(paddedLen);
    msg.set(bytes);
    msg[bytes.length] = 0x80;

    var hiBits = Math.floor(bitLen / 0x100000000);
    var loBits = bitLen >>> 0;
    msg[paddedLen - 8] = (hiBits >>> 24) & 0xff;
    msg[paddedLen - 7] = (hiBits >>> 16) & 0xff;
    msg[paddedLen - 6] = (hiBits >>> 8) & 0xff;
    msg[paddedLen - 5] = hiBits & 0xff;
    msg[paddedLen - 4] = (loBits >>> 24) & 0xff;
    msg[paddedLen - 3] = (loBits >>> 16) & 0xff;
    msg[paddedLen - 2] = (loBits >>> 8) & 0xff;
    msg[paddedLen - 1] = loBits & 0xff;

    var W = new Int32Array(64);
    for (var offset = 0; offset < paddedLen; offset += 64) {
      for (var t = 0; t < 16; t++) {
        var j = offset + t * 4;
        W[t] = ((msg[j] << 24) | (msg[j + 1] << 16) | (msg[j + 2] << 8) | msg[j + 3]) | 0;
      }
      for (t = 16; t < 64; t++) {
        var s0 = ((W[t - 15] >>> 7) | (W[t - 15] << 25)) ^ ((W[t - 15] >>> 18) | (W[t - 15] << 14)) ^ (W[t - 15] >>> 3);
        var s1 = ((W[t - 2] >>> 17) | (W[t - 2] << 15)) ^ ((W[t - 2] >>> 19) | (W[t - 2] << 13)) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
      }

      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ ((~e) & g);
        var temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + temp1) | 0;
        d = c; c = b; b = a; a = (temp1 + temp2) | 0;
      }

      H[0] = (H[0] + a) | 0;
      H[1] = (H[1] + b) | 0;
      H[2] = (H[2] + c) | 0;
      H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0;
      H[5] = (H[5] + f) | 0;
      H[6] = (H[6] + g) | 0;
      H[7] = (H[7] + h) | 0;
    }

    var out = '';
    for (var k = 0; k < 8; k++) {
      out += ((H[k] >>> 0).toString(16)).padStart(8, '0');
    }
    return out;
  }

  /* 3 Verified Bilingual Templates */
  var TEMPLATES = {
    compression: {
      sl: {
        title: '8zC-DNA Mode::E40F — Epigenetsko vklapljanje kontekstov pod 505 MiB RAM',
        r5_problem: 'Znižati velikost arhiva na korpusu Silesia pod 1,45 bpb z 0 B zunanjih uteži in trdo omejitvijo Peak MaxRSS <= 505 MiB.',
        r5_analogy: 'Knjiga z bralnimi očali za različne pisave: bralec ne nosi 10 slovarjev v rokah hkrati, temveč pri prehodu iz proze v XML ali kodo preklopi le tanke leče (epigenetska stikala) nad istim osnovnim bralnim spominom.',
        r5_hidden_limit: 'Analogija skrije strošek napačnega preklopa (histereza na kratkih prehodih) in tveganje dvojne alokacije delovnih tabel pri najdaljših datotekah (webster, mozilla).',
        r5_seed: 'Uvedimo enotno brez-kopirno alokacijo (E40-0) in gosti epigenetski prag RoSE-Gate za prozo in XML oznake brez povečanja RAM-a in z 0 float operacijami.',
        r4_baseline: 'zpaq -m5 (javni SOTA istega razreda) in predhodni 8zNAS-certificirani 8zC-DNA E39IND22 (Silesia 6/6 = 24.672.824 B, 508,30 MiB MaxRSS).',
        r4_hardware: 'Linux VM (1 nit, taskset -c 3 nice -n 15, Peak MaxRSS <= 505,00 MiB, swaps=0, majpf=0).',
        r4_metric: 'Skupni bajti na Silesia 6/6 (bpb) + bitno identičen dekod (cmp + SHA-256) + Peak MaxRSS.',
        ab_control: 'A (Kontrola): zamrznjeni 8zc_dna_r95 (Mode::E39IND22, 24.672.824 B, 508,30 MiB).',
        ab_variant: 'B (1-spremenljivčna varianta): 8zc_dna_r96 Mode::E40F (odprava dvojne alokacije + gosti RoSE-Gate/Prose FSM).',
        ab_budget: 'Enak nabor 6/6 datotek Silesia (136.450.511 B), 1 nit, neodvisni dekod prek 8zNAS brez deljenega predpomnilnika.',
        nas_gates: { zeroFloat: true, sha256: true, oodVault: true, resourceCap: true },
        nas_invariants: '#![forbid(unsafe_code)], clippy-driver -D clippy::float_arithmetic rc=0, objdump FP_ARITH_OPCODES=0, 6/6 CMP=PASS, Peak MaxRSS <= 505,00 MiB, swaps=0.',
        kill_metric: 'Skupni prihranek ΔB na Silesia 6/6, Peak MaxRSS in regresijska pariteta na mozilla.',
        kill_threshold: 'IDEA_FALSIFIED če ΔB >= 0 B ali če katera datoteka regresira > 0 B brez neto dobička; OVERFIT_REJECTED če pade na preostalih 6/12 datotekah; IMPL_BLOCKED če po 2× Bug-Fixu pade CMP/SHA-256 ali MaxRSS > 505 MiB.',
        kill_status_map: 'IDEA_FALSIFIED | IMPL_BLOCKED | OVERFIT_REJECTED → GRAVEYARD_8ZC.md (max 25 vnosov)'
      },
      en: {
        title: '8zC-DNA Mode::E40F — Epigenetic Context Gating under 505 MiB RAM',
        r5_problem: 'Reduce Silesia archive size below 1.45 bpb with 0 B external weights and a hard Peak MaxRSS <= 505 MiB ceiling.',
        r5_analogy: 'Reading a multilingual book with snap-on lenses: instead of holding ten heavy dictionaries open at once, the reader flips lightweight epigenetic lenses (prose, XML tags, code) over one shared base memory.',
        r5_hidden_limit: 'The analogy hides switching lag on short transitions and the risk of double-allocating working tables on the largest files (webster, mozilla).',
        r5_seed: 'Remove double table allocation (E40-0) and enable dense RoSE-Gate / Prose FSM switches with 0 B extra RAM and zero floating-point instructions.',
        r4_baseline: 'zpaq -m5 (same-class public SOTA) and prior 8zNAS-certified 8zC-DNA E39IND22 (Silesia 6/6 = 24,672,824 B, 508.30 MiB MaxRSS).',
        r4_hardware: 'Linux VM (1 thread, taskset -c 3 nice -n 15, Peak MaxRSS <= 505.00 MiB, swaps=0, majpf=0).',
        r4_metric: 'Total compressed bytes on Silesia 6/6 (bpb) + bit-exact decode (cmp + SHA-256) + Peak MaxRSS.',
        ab_control: 'A (Control): frozen 8zc_dna_r95 (Mode::E39IND22, 24,672,824 B, 508.30 MiB).',
        ab_variant: 'B (1-variable variant): 8zc_dna_r96 Mode::E40F (zero-copy allocation fix + dense RoSE-Gate/Prose FSM).',
        ab_budget: 'Identical Silesia 6/6 suite (136,450,511 B), single thread, independent 8zNAS decode verification.',
        nas_gates: { zeroFloat: true, sha256: true, oodVault: true, resourceCap: true },
        nas_invariants: '#![forbid(unsafe_code)], clippy-driver -D clippy::float_arithmetic rc=0, objdump FP_ARITH_OPCODES=0, 6/6 CMP=PASS, Peak MaxRSS <= 505.00 MiB, swaps=0.',
        kill_metric: 'Net Δbytes on Silesia 6/6, Peak MaxRSS, and bit-parity on mozilla.',
        kill_threshold: 'IDEA_FALSIFIED if ΔB >= 0 B; OVERFIT_REJECTED if gain fails to generalize on the remaining 6/12 Silesia files; IMPL_BLOCKED if CMP/SHA-256 fails or MaxRSS > 505 MiB after 2 bug-fix attempts.',
        kill_status_map: 'IDEA_FALSIFIED | IMPL_BLOCKED | OVERFIT_REJECTED → GRAVEYARD_8ZC.md (max 25 entries)'
      }
    },
    tsp: {
      sl: {
        title: '8zTSP v84 — Večskalni mostovi čez praznine (MSVB + Void-Windows)',
        r5_problem: 'Odpraviti drage skoke čez velike praznine v 2D mestnih grozdih (N = 64k–256k) brez povečanja RAM-a nad ~200 MiB.',
        r5_analogy: 'Oddaljevanje zemljevida (Google Maps): ko se odmakneš, reke in puščave med otoki mest vidiš kot nekaj jasnih mostov — šele ko izbereš prave mostove, se približaš v ulice.',
        r5_hidden_limit: 'Grobo oddaljevanje lahko spregleda ozke koridorje na robu praznine in na gladkih ne-mrežnih TSPLIB mapah ustvari nepotreben časovni davek pri majhnem N <= 25k.',
        r5_seed: 'Združimo večskalne void-mostove (MSVB) z lokalnim H-GPX2 križanjem in DCC-V2 vodeno kaznijo robov v 100 % splošni 2D Rust kodi brez trdo kodiranih pravil.',
        r4_baseline: 'LKH-3.0.15-Threads (14T / 8T) na enakem CPU proračunu in predhodna različica 8zTSP v82/v83.',
        r4_hardware: 'Razer CPU (8T fiksno, časovni proračuni 30s / 120s / 300s, RAM merjen z MaxRSS).',
        r4_metric: 'Mediana in povprečje odstotnega odmika (gap %) od najboljše znane ture + poraba RAM (MiB).',
        ab_control: 'A (Kontrola): 8zTSP v82 / v83 (8T) in LKH-3.0.15-Threads pod enakimi semeni in časovnimi rezi.',
        ab_variant: 'B (1-spremenljivčna varianta): 8zTSP v84 (MSVB + H-GPX2 + DCC-V2/P-GLS + Void-Windows).',
        ab_budget: 'Parjeni ABBA protokol (72 tekov na razvojni areni + 48 nevidnih OOD svetov + 36 realnih TSPLIB instanc).',
        nas_gates: { zeroFloat: true, sha256: true, oodVault: true, resourceCap: true },
        nas_invariants: '#![forbid(unsafe_code)], 142/142 unit testov PASS, 100 % 0-Float EUC_2D verify_8znas neodvisna potrditev ture (veljavna permutacija 1..N + eksaktna dolžina).',
        kill_metric: 'Zmage/porazi (W/T/L) proti v82 na nevidnih OOD svetovih in RAM razmerje proti LKH-3.0.15.',
        kill_threshold: 'OVERFIT_REJECTED če v84 izgubi po mediani proti v82 na 4 nevidnih OOD svetovih (64k/256k); IDEA_FALSIFIED če ne zniža prazninskih napak >= 2×; IMPL_BLOCKED če 1 sam verify_8znas pade.',
        kill_status_map: 'IDEA_FALSIFIED | IMPL_BLOCKED | OVERFIT_REJECTED → GRAVEYARD_8ZTSP.md (max 25 vnosov)'
      },
      en: {
        title: '8zTSP v84 — Multi-Scale Void Bridges (MSVB + Void-Windows)',
        r5_problem: 'Eliminate costly jumps across large empty voids in 2D city clusters (N = 64k–256k) while keeping RAM under ~200 MiB.',
        r5_analogy: 'Zooming out on Google Maps: from high altitude, oceans and deserts between islands collapse into a handful of obvious bridges — pick the bridges first, then zoom into local streets.',
        r5_hidden_limit: 'Coarse zooming can miss narrow corridors along void borders and add overhead on smooth non-grid TSPLIB maps at small N <= 25k.',
        r5_seed: 'Combine multi-scale void bridges (MSVB) with H-GPX2 recombination and DCC-V2/P-GLS penalties in 100% general 2D Rust with zero domain hardcoding.',
        r4_baseline: 'LKH-3.0.15-Threads (14T / 8T) under identical wall-clock budgets and prior 8zTSP v82/v83.',
        r4_hardware: 'Razer CPU (8T fixed, 30s / 120s / 300s budgets, MaxRSS memory tracked).',
        r4_metric: 'Median and mean tour gap (%) vs best-known tour + peak RAM (MiB).',
        ab_control: 'A (Control): 8zTSP v82 / v83 (8T) and LKH-3.0.15-Threads with matched seeds and wall-clock budgets.',
        ab_variant: 'B (1-variable variant): 8zTSP v84 (MSVB + H-GPX2 + DCC-V2/P-GLS + Void-Windows).',
        ab_budget: 'Paired ABBA arena (72 benchmark runs + 48 unseen OOD worlds + 36 real TSPLIB instances).',
        nas_gates: { zeroFloat: true, sha256: true, oodVault: true, resourceCap: true },
        nas_invariants: '#![forbid(unsafe_code)], 142/142 unit tests PASS, 100% 0-Float EUC_2D verify_8znas independent tour audit (valid 1..N permutation + exact integer length).',
        kill_metric: 'Win/Tie/Loss vs v82 on unseen OOD worlds and RAM ratio vs LKH-3.0.15.',
        kill_threshold: 'OVERFIT_REJECTED if v84 loses median gap to v82 on 4 unseen OOD worlds; IDEA_FALSIFIED if void gap fails to drop >= 2×; IMPL_BLOCKED on any single verify_8znas failure.',
        kill_status_map: 'IDEA_FALSIFIED | IMPL_BLOCKED | OVERFIT_REJECTED → GRAVEYARD_8ZTSP.md (max 25 entries)'
      }
    },
    science: {
      sl: {
        title: 'Bitshift-MSE v0.1.1 — Eksaktna večskalna vzorčna entropija brez floatov',
        r5_problem: 'Izračunati eksaktno večskalno vzorčno entropijo (Sample Entropy, m=2..4) za dolge časovne vrste (EEG / 1/f šum, N = 10^5–10^7) brez O(N²) eksplozije in brez napak plavajoče vejice.',
        r5_analogy: 'Koncentrična sita z binarnimi predalčki: namesto da vsako zrno primerjaš z vsemi milijoni drugih, zrna najprej streseš skozi grobo sito (bitni premik) in natančno meriš samo sosednje predalčke.',
        r5_hidden_limit: 'Mejne vrednosti praga r·σ lahko pri IEEE-754 plavajoči vejici povzročijo robne premike (npr. f64 klif pri velikih N > 2^53), kjer en sam napačen par pokvari bitno enakost.',
        r5_seed: 'Nadomestimo float prag v štetnem jedru z eksaktnim racionalnim BigU pragom (threshold_for_scale_rational) in celoštevilskim bitshift sitom z nič FP opkodi.',
        r4_baseline: 'Javni hitri algoritmi za eksaktno SampEn: Sweep+Fenwick, Lightweight SampEn, KD-Tree in Bucket metoda.',
        r4_hardware: 'OMEN CPU (1T / 6T) + neodvisna Linux VM 8zNAS verifikacija (0 % GPU).',
        r4_metric: 'Čas izvajanja (ms / s), pospešek proti Sweep+Fenwick in 100 % eksaktno ujemanje števcev (A, B) proti O(N²) oraklju.',
        ab_control: 'A (Kontrola): Sweep+Fenwick / KD-Tree / naivni O(N²) eksaktni orakelj na enakih signalih.',
        ab_variant: 'B (1-spremenljivčna varianta): bitshift_mse v0.1.1 (celoštevilsko BigU racionalno jedro + #[deny(clippy::float_arithmetic)]).',
        ab_budget: '23.733 testnih primerov (Windows) + 1.950 neodvisnih Linux 8zNAS orakeljskih testov + signali pink_1f in sine_sync (N = 10^5..10^7).',
        nas_gates: { zeroFloat: true, sha256: true, oodVault: true, resourceCap: true },
        nas_invariants: '#[deny(clippy::float_arithmetic)] v štetnem jedru, 0 FP opkodov v objdump štetja, 0 odstopanj (exact match == 0 diff) na vseh robnih primerih (vklj. BMSE-0FLOAT-01).',
        kill_metric: 'Število odstopanj od eksaktnega oraklja in pospešek na pink_1f (N = 10^5, m = 2..4).',
        kill_threshold: 'IMPL_BLOCKED ob enem samem odstopanju števca (diff != 0) proti oraklju; IDEA_FALSIFIED če je pospešek < 2× proti Sweep+Fenwick pri N = 10^5.',
        kill_status_map: 'IDEA_FALSIFIED | IMPL_BLOCKED | OVERFIT_REJECTED → GRAVEYARD_BITSHIFT_MSE.md'
      },
      en: {
        title: 'Bitshift-MSE v0.1.1 — Exact Zero-Float Multiscale Sample Entropy',
        r5_problem: 'Compute exact multiscale Sample Entropy (m=2..4) on long physiological/physical time series (EEG / 1/f noise, N = 10^5–10^7) without O(N²) blowup or floating-point drift.',
        r5_analogy: 'Concentric binary sieves: instead of comparing every grain against millions of others, shake grains through coarse power-of-two bins (bitshifts) and only compare neighboring buckets.',
        r5_hidden_limit: 'IEEE-754 threshold boundaries r·σ can flip edge comparisons (e.g., f64 cliffs near > 2^53), breaking exact bit-for-bit oracle parity.',
        r5_seed: 'Replace floating-point thresholds in the counting core with exact rational BigU bounds (threshold_for_scale_rational) and an integer bitshift sieve with zero FP opcodes.',
        r4_baseline: 'Published exact SampEn accelerators: Sweep+Fenwick, Lightweight SampEn, KD-Tree, and Bucket methods.',
        r4_hardware: 'OMEN CPU (1T / 6T) + independent Linux VM 8zNAS oracle verification (0% GPU).',
        r4_metric: 'Wall-clock latency (ms / s), speedup vs Sweep+Fenwick, and 100% exact (A, B) count agreement with the O(N²) oracle.',
        ab_control: 'A (Control): Sweep+Fenwick / KD-Tree / exact O(N²) reference oracle on identical time series.',
        ab_variant: 'B (1-variable variant): bitshift_mse v0.1.1 (exact BigU rational core + #[deny(clippy::float_arithmetic)]).',
        ab_budget: '23,733 test cases (Windows) + 1,950 independent Linux 8zNAS oracle runs + pink_1f and sine_sync benchmarks (N = 10^5..10^7).',
        nas_gates: { zeroFloat: true, sha256: true, oodVault: true, resourceCap: true },
        nas_invariants: '#[deny(clippy::float_arithmetic)] in counting core, 0 FP opcodes in core disassembly, 0 count mismatches across all edge cases (incl. BMSE-0FLOAT-01).',
        kill_metric: 'Oracle mismatch count and speedup on pink_1f (N = 10^5, m = 2..4).',
        kill_threshold: 'IMPL_BLOCKED on any single count discrepancy (diff != 0) against the exact oracle; IDEA_FALSIFIED if speedup < 2× vs Sweep+Fenwick at N = 10^5.',
        kill_status_map: 'IDEA_FALSIFIED | IMPL_BLOCKED | OVERFIT_REJECTED → GRAVEYARD_BITSHIFT_MSE.md'
      }
    }
  };

  var REQUIRED_FIELDS = [
    { id: 'kg-title', key: 'title', sl: 'Naslov hipoteze / poskusa', en: 'Hypothesis / experiment title' },
    { id: 'kg-r5-problem', key: 'r5_problem', sl: 'Korak 1: Problem in omejitve', en: 'Step 1: Problem & constraints' },
    { id: 'kg-r5-analogy', key: 'r5_analogy', sl: 'Korak 1: R5 fizična analogija', en: 'Step 1: R5 physical analogy' },
    { id: 'kg-r5-limit', key: 'r5_hidden_limit', sl: 'Korak 1: Skrita omejitev analogije', en: 'Step 1: Hidden constraint of analogy' },
    { id: 'kg-r5-seed', key: 'r5_seed', sl: 'Korak 1: Človeško seme', en: 'Step 1: Human seed idea' },
    { id: 'kg-r4-baseline', key: 'r4_baseline', sl: 'Korak 2: R4 javni SOTA baseline', en: 'Step 2: R4 public SOTA baseline' },
    { id: 'kg-r4-hardware', key: 'r4_hardware', sl: 'Korak 2: Isto železo in proračun', en: 'Step 2: Same hardware & budget' },
    { id: 'kg-r4-metric', key: 'r4_metric', sl: 'Korak 2: Glavna merilna metrika', en: 'Step 2: Primary metric' },
    { id: 'kg-ab-control', key: 'ab_control', sl: 'Korak 3: Kontrola A', en: 'Step 3: Control A' },
    { id: 'kg-ab-variant', key: 'ab_variant', sl: 'Korak 3: 1-spremenljivčna varianta B', en: 'Step 3: 1-variable variant B' },
    { id: 'kg-ab-budget', key: 'ab_budget', sl: 'Korak 3: Vzorec / protokol parjenja', en: 'Step 3: Sample / paired protocol' },
    { id: 'kg-nas-invariants', key: 'nas_invariants', sl: 'Korak 4: 8zNAS trde invariante', en: 'Step 4: 8zNAS hard invariants' },
    { id: 'kg-kill-metric', key: 'kill_metric', sl: 'Korak 5: Odločitvena metrika pokopa', en: 'Step 5: Kill decision metric' },
    { id: 'kg-kill-threshold', key: 'kill_threshold', sl: 'Korak 5: Numerični Kill-Criterion', en: 'Step 5: Numerical kill criterion' }
  ];

  function initKillGateBuilder() {
    var rootEl = document.getElementById('killgate-builder');
    if (!rootEl) return;

    var docRoot = document.documentElement;
    var activeTab = 'md';
    var state = {
      template: '',
      sealed: false,
      sealedAt: '',
      sha256: '',
      savedAt: '',
      fields: {
        title: '',
        r5_problem: '',
        r5_analogy: '',
        r5_hidden_limit: '',
        r5_seed: '',
        r4_baseline: '',
        r4_hardware: '',
        r4_metric: '',
        ab_control: '',
        ab_variant: '',
        ab_budget: '',
        nas_invariants: '',
        kill_metric: '',
        kill_threshold: '',
        kill_status_map: 'IDEA_FALSIFIED | IMPL_BLOCKED | OVERFIT_REJECTED → GRAVEYARD_<PROJECT>.md'
      },
      nas_gates: {
        zeroFloat: true,
        sha256: true,
        oodVault: true,
        resourceCap: true
      }
    };

    var el = {
      progressFill: document.getElementById('kg-progress-fill'),
      progressText: document.getElementById('kg-progress-text'),
      draftBadge: document.getElementById('kg-draft-badge'),
      alertBox: document.getElementById('kg-alert'),
      sealPanel: document.getElementById('kg-seal-panel'),
      fpStatus: document.getElementById('kg-fp-status'),
      fpHash: document.getElementById('kg-fp-hash'),
      fpTime: document.getElementById('kg-fp-time'),
      feedback: document.getElementById('kg-feedback'),
      outputPre: document.getElementById('kg-output-pre'),
      tabMd: document.getElementById('kg-tab-md'),
      tabJson: document.getElementById('kg-tab-json'),
      btnSeal: document.getElementById('kg-btn-seal'),
      btnCopyMd: document.getElementById('kg-btn-copy-md'),
      btnDlMd: document.getElementById('kg-btn-dl-md'),
      btnCopyJson: document.getElementById('kg-btn-copy-json'),
      btnDlJson: document.getElementById('kg-btn-dl-json')
    };

    function getLang() {
      return docRoot.getAttribute('data-lang') === 'en' ? 'en' : 'sl';
    }

    function slugify(s) {
      return (s || 'hai8-protocol')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 42) || 'hai8-protocol';
    }

    function getFieldEl(id) {
      return document.getElementById(id);
    }

    function readFormIntoState() {
      REQUIRED_FIELDS.forEach(function (f) {
        var node = getFieldEl(f.id);
        if (node) state.fields[f.key] = node.value;
      });
      var mapNode = getFieldEl('kg-kill-status');
      if (mapNode) state.fields.kill_status_map = mapNode.value;

      state.nas_gates = {
        zeroFloat: !!getFieldEl('kg-gate-0float').checked,
        sha256: !!getFieldEl('kg-gate-sha256').checked,
        oodVault: !!getFieldEl('kg-gate-ood').checked,
        resourceCap: !!getFieldEl('kg-gate-cap').checked
      };
    }

    function writeStateToForm() {
      REQUIRED_FIELDS.forEach(function (f) {
        var node = getFieldEl(f.id);
        if (node) node.value = state.fields[f.key] || '';
      });
      var mapNode = getFieldEl('kg-kill-status');
      if (mapNode) mapNode.value = state.fields.kill_status_map || '';

      getFieldEl('kg-gate-0float').checked = !!state.nas_gates.zeroFloat;
      getFieldEl('kg-gate-sha256').checked = !!state.nas_gates.sha256;
      getFieldEl('kg-gate-ood').checked = !!state.nas_gates.oodVault;
      getFieldEl('kg-gate-cap').checked = !!state.nas_gates.resourceCap;
    }

    function buildCanonicalPayload() {
      return {
        schema: 'hai8.preregistered_kill_gate.v1',
        language: getLang(),
        title: (state.fields.title || '').trim(),
        step_1_r5_analog_seed: {
          problem_and_constraints: (state.fields.r5_problem || '').trim(),
          physical_analogy: (state.fields.r5_analogy || '').trim(),
          hidden_analogy_limit: (state.fields.r5_hidden_limit || '').trim(),
          human_seed: (state.fields.r5_seed || '').trim()
        },
        step_2_r4_public_sota: {
          public_sota_baseline: (state.fields.r4_baseline || '').trim(),
          matched_hardware_and_budget: (state.fields.r4_hardware || '').trim(),
          primary_metric: (state.fields.r4_metric || '').trim()
        },
        step_3_single_var_ab: {
          control_a: (state.fields.ab_control || '').trim(),
          single_var_b: (state.fields.ab_variant || '').trim(),
          paired_protocol_and_budget: (state.fields.ab_budget || '').trim()
        },
        step_4_8znas_deterministic_gates: {
          zero_float_purity: !!state.nas_gates.zeroFloat,
          sha256_cmp_roundtrip: !!state.nas_gates.sha256,
          ood_vault_holdout: !!state.nas_gates.oodVault,
          maxrss_vram_latency_cap: !!state.nas_gates.resourceCap,
          hard_invariants: (state.fields.nas_invariants || '').trim()
        },
        step_5_graveyard_kill_gate: {
          decision_metric: (state.fields.kill_metric || '').trim(),
          numerical_kill_criterion: (state.fields.kill_threshold || '').trim(),
          graveyard_status_routing: (state.fields.kill_status_map || '').trim()
        }
      };
    }

    function computeLiveDigest() {
      var payload = buildCanonicalPayload();
      return sha256Hex(JSON.stringify(payload));
    }

    function buildExportObject() {
      var payload = buildCanonicalPayload();
      var digest = state.sealed && state.sha256 ? state.sha256 : sha256Hex(JSON.stringify(payload));
      return {
        protocol: 'HAI8 Pre-Registered Kill-Gate & Seed Worksheet',
        source_url: 'https://www.mdlxdcc.org/hai8/#killgate-builder',
        seal_status: state.sealed ? 'SEALED_PREREGISTRATION' : 'UNSEALED_DRAFT',
        sealed_utc: state.sealedAt || null,
        canonical_sha256: digest,
        worksheet: payload
      };
    }

    function buildMarkdown() {
      var lang = getLang();
      var exp = buildExportObject();
      var w = exp.worksheet;
      var g = w.step_4_8znas_deterministic_gates;
      var chk = function (v) { return v ? '[x]' : '[ ]'; };
      var today = (exp.sealed_utc || new Date().toISOString()).slice(0, 10);

      if (lang === 'en') {
        return [
          '# HAI8 Pre-Registered Kill-Gate & Seed Protocol',
          '',
          '- **Title:** ' + (w.title || '_[Untitled]_'),
          '- **Seal Status:** `' + exp.seal_status + '`',
          '- **Sealed UTC:** `' + (exp.sealed_utc || 'DRAFT — not yet sealed') + '`',
          '- **Canonical SHA-256:** `' + exp.canonical_sha256 + '`',
          '- **Source:** https://www.mdlxdcc.org/hai8/#killgate-builder',
          '',
          '## 1. R5 Analogical Translation & Physical Seed',
          '- **Problem & hard constraints:** ' + (w.step_1_r5_analog_seed.problem_and_constraints || '—'),
          '- **Physical analogy:** ' + (w.step_1_r5_analog_seed.physical_analogy || '—'),
          '- **Hidden constraint of analogy:** ' + (w.step_1_r5_analog_seed.hidden_analogy_limit || '—'),
          '- **Unburdened human seed:** ' + (w.step_1_r5_analog_seed.human_seed || '—'),
          '',
          '## 2. R4 Public SOTA Baseline (Same Silicon & Time)',
          '- **Public SOTA baseline:** ' + (w.step_2_r4_public_sota.public_sota_baseline || '—'),
          '- **Matched hardware & budget:** ' + (w.step_2_r4_public_sota.matched_hardware_and_budget || '—'),
          '- **Primary metric:** ' + (w.step_2_r4_public_sota.primary_metric || '—'),
          '',
          '## 3. Single-Variable Falsification Test (A/B)',
          '- **Control A:** ' + (w.step_3_single_var_ab.control_a || '—'),
          '- **Single-variable Variant B:** ' + (w.step_3_single_var_ab.single_var_b || '—'),
          '- **Paired sample / budget:** ' + (w.step_3_single_var_ab.paired_protocol_and_budget || '—'),
          '',
          '## 4. Hard 8zNAS Deterministic Verification Gates',
          '- ' + chk(g.zero_float_purity) + ' `0-Float` / bit-exact arithmetic (`objdump` / `clippy::float_arithmetic`)',
          '- ' + chk(g.sha256_cmp_roundtrip) + ' `SHA-256` manifest + byte-exact `cmp` round-trip',
          '- ' + chk(g.ood_vault_holdout) + ' Locked `OOD / VAULT` holdout (zero leakage)',
          '- ' + chk(g.maxrss_vram_latency_cap) + ' Hard `MaxRSS / VRAM / Latency` ceiling (`swaps=0`)',
          '- **Hard invariants:** ' + (g.hard_invariants || '—'),
          '',
          '## 5. GRAVEYARD Pre-Registered Kill-Criterion',
          '- **Decision metric:** ' + (w.step_5_graveyard_kill_gate.decision_metric || '—'),
          '- **Numerical kill threshold:** ' + (w.step_5_graveyard_kill_gate.numerical_kill_criterion || '—'),
          '- **Status routing:** `' + (w.step_5_graveyard_kill_gate.graveyard_status_routing || 'IDEA_FALSIFIED | IMPL_BLOCKED | OVERFIT_REJECTED') + '`',
          '',
          '---',
          '### Ready-to-Paste `GRAVEYARD_<PROJECT>.md` Entry (If Killed)',
          '```markdown',
          '### [ROUND #__ | ' + today + '] ' + (w.title || 'Hypothesis') + ' — STATUS: IDEA_FALSIFIED | IMPL_BLOCKED | OVERFIT_REJECTED',
          '- **Pre-Reg SHA-256:** `' + exp.canonical_sha256 + '`',
          '- **Mechanism (1 sentence):** ' + (w.step_3_single_var_ab.single_var_b || '—'),
          '- **Arena / Vault Result:** Δ vs ' + (w.step_2_r4_public_sota.public_sota_baseline || 'R4 baseline') + ' = [fill measured value]',
          '- **Autopsy (Why killed):** [Triggered kill-criterion: ' + (w.step_5_graveyard_kill_gate.numerical_kill_criterion || '—') + ']',
          '- **Guardrail for future rounds:** Do not repeat without a new structural mechanism.',
          '```'
        ].join('\n');
      }

      return [
        '# HAI8 Predregistrirani Kill-Gate & Semenski Protokol',
        '',
        '- **Naslov:** ' + (w.title || '_[Brez naslova]_'),
        '- **Status pečata:** `' + exp.seal_status + '`',
        '- **Čas zapečatenja (UTC):** `' + (exp.sealed_utc || 'OSNUTEK — še ni zapečateno') + '`',
        '- **Kanonični SHA-256:** `' + exp.canonical_sha256 + '`',
        '- **Vir:** https://www.mdlxdcc.org/hai8/#killgate-builder',
        '',
        '## 1. R5 Analogni prevod & fizikalno seme',
        '- **Problem in trde omejitve:** ' + (w.step_1_r5_analog_seed.problem_and_constraints || '—'),
        '- **Fizična analogija:** ' + (w.step_1_r5_analog_seed.physical_analogy || '—'),
        '- **Skrita omejitev analogije:** ' + (w.step_1_r5_analog_seed.hidden_analogy_limit || '—'),
        '- **Neobremenjeno človeško seme:** ' + (w.step_1_r5_analog_seed.human_seed || '—'),
        '',
        '## 2. R4 Javni SOTA Baseline (isto železo / čas)',
        '- **Javni SOTA baseline:** ' + (w.step_2_r4_public_sota.public_sota_baseline || '—'),
        '- **Enaka strojna oprema in proračun:** ' + (w.step_2_r4_public_sota.matched_hardware_and_budget || '—'),
        '- **Glavna metrika:** ' + (w.step_2_r4_public_sota.primary_metric || '—'),
        '',
        '## 3. 1-spremenljivčni ovržbeni test (A/B)',
        '- **Kontrola A:** ' + (w.step_3_single_var_ab.control_a || '—'),
        '- **1-spremenljivčna varianta B:** ' + (w.step_3_single_var_ab.single_var_b || '—'),
        '- **Parjeni vzorec / proračun:** ' + (w.step_3_single_var_ab.paired_protocol_and_budget || '—'),
        '',
        '## 4. Trda 8zNAS deterministična vrata',
        '- ' + chk(g.zero_float_purity) + ' `0-Float` / bitno eksaktna aritmetika (`objdump` / `clippy::float_arithmetic`)',
        '- ' + chk(g.sha256_cmp_roundtrip) + ' `SHA-256` manifest + bajtno identičen `cmp` round-trip',
        '- ' + chk(g.ood_vault_holdout) + ' Zaklenjen `OOD / VAULT` holdout (ničelno uhajanje)',
        '- ' + chk(g.maxrss_vram_latency_cap) + ' Trda meja `MaxRSS / VRAM / Latenca` (`swaps=0`)',
        '- **Trde invariante:** ' + (g.hard_invariants || '—'),
        '',
        '## 5. GRAVEYARD Predregistrirani Kill-Criterion',
        '- **Odločitvena metrika:** ' + (w.step_5_graveyard_kill_gate.decision_metric || '—'),
        '- **Numerični prag pokopa:** ' + (w.step_5_graveyard_kill_gate.numerical_kill_criterion || '—'),
        '- **Razvrstitev statusa:** `' + (w.step_5_graveyard_kill_gate.graveyard_status_routing || 'IDEA_FALSIFIED | IMPL_BLOCKED | OVERFIT_REJECTED') + '`',
        '',
        '---',
        '### Pripravljen vnos za `GRAVEYARD_<PROJEKT>.md` (ob padcu testa)',
        '```markdown',
        '### [KROG #__ | ' + today + '] ' + (w.title || 'Hipoteza') + ' — STATUS: IDEA_FALSIFIED | IMPL_BLOCKED | OVERFIT_REJECTED',
        '- **Predregistracija SHA-256:** `' + exp.canonical_sha256 + '`',
        '- **Mehanizem (1 stavek):** ' + (w.step_3_single_var_ab.single_var_b || '—'),
        '- **Meritev (Arena / Vault):** Δ proti ' + (w.step_2_r4_public_sota.public_sota_baseline || 'R4 osnovi') + ' = [vpiši izmerjeno vrednost]',
        '- **Vzrok (Obdukcija):** [Sprožen Kill-Criterion: ' + (w.step_5_graveyard_kill_gate.numerical_kill_criterion || '—') + ']',
        '- **Varovalka za naprej:** Ne ponavljati brez novega strukturnega mehanizma.',
        '```'
      ].join('\n');
    }

    function validateFields(showErrors) {
      var missing = [];
      var lang = getLang();

      REQUIRED_FIELDS.forEach(function (f) {
        var node = getFieldEl(f.id);
        var errEl = document.getElementById(f.id + '-err');
        var val = node ? node.value.trim() : '';
        var isEmpty = val.length === 0;
        if (isEmpty) missing.push({ field: f, node: node });
        if (showErrors && node) {
          node.setAttribute('aria-invalid', isEmpty ? 'true' : 'false');
          if (errEl) {
            errEl.textContent = isEmpty
              ? (lang === 'en' ? 'Required before sealing.' : 'Obvezno polje pred zapečatenjem.')
              : '';
          }
        } else if (!isEmpty && node) {
          node.setAttribute('aria-invalid', 'false');
          if (errEl) errEl.textContent = '';
        }
      });

      var anyGate = state.nas_gates.zeroFloat || state.nas_gates.sha256 || state.nas_gates.oodVault || state.nas_gates.resourceCap;
      if (!anyGate) {
        missing.push({
          field: { sl: 'Korak 4: Vsaj 1 obkljukano 8zNAS deterministično pravilo', en: 'Step 4: Select at least 1 deterministic 8zNAS gate' },
          node: getFieldEl('kg-gate-0float')
        });
      }

      if (showErrors) {
        if (missing.length > 0) {
          var header = lang === 'en'
            ? 'Cannot seal yet — complete ' + missing.length + ' required item(s):'
            : 'Še ni mogoče zapečatiti — dopolni manjkajoča polja (' + missing.length + '):';
          var itemsHtml = missing.slice(0, 6).map(function (m) {
            return '<li>' + m.field[lang] + '</li>';
          }).join('');
          if (missing.length > 6) {
            itemsHtml += '<li>' + (lang === 'en' ? '…and ' + (missing.length - 6) + ' more.' : '…in še ' + (missing.length - 6) + '.') + '</li>';
          }
          el.alertBox.innerHTML = '<strong>' + header + '</strong><ul>' + itemsHtml + '</ul>';
          el.alertBox.hidden = false;
        } else {
          el.alertBox.hidden = true;
          el.alertBox.innerHTML = '';
        }
      } else if (missing.length === 0) {
        el.alertBox.hidden = true;
        el.alertBox.innerHTML = '';
      }

      return missing;
    }

    function updateStepStatus() {
      var stepChecks = [
        ['kg-step-1', ['title', 'r5_problem', 'r5_analogy', 'r5_hidden_limit', 'r5_seed']],
        ['kg-step-2', ['r4_baseline', 'r4_hardware', 'r4_metric']],
        ['kg-step-3', ['ab_control', 'ab_variant', 'ab_budget']],
        ['kg-step-4', ['nas_invariants']],
        ['kg-step-5', ['kill_metric', 'kill_threshold']]
      ];

      var completedSteps = 0;
      stepChecks.forEach(function (pair, idx) {
        var box = document.getElementById(pair[0]);
        if (!box) return;
        var ok = pair[1].every(function (k) { return (state.fields[k] || '').trim().length > 0; });
        if (idx === 3) {
          ok = ok && (state.nas_gates.zeroFloat || state.nas_gates.sha256 || state.nas_gates.oodVault || state.nas_gates.resourceCap);
        }
        box.setAttribute('data-complete', ok ? 'true' : 'false');
        var pill = box.querySelector('.kg-step-pill');
        if (pill) {
          var lang = getLang();
          pill.textContent = ok
            ? (lang === 'en' ? 'READY ✓' : 'PRIPRAVLJENO ✓')
            : (lang === 'en' ? 'INCOMPLETE' : 'NEDOKONČANO');
        }
        if (ok) completedSteps++;
      });

      var pct = Math.round((completedSteps / 5) * 100);
      el.progressFill.style.width = pct + '%';
      var lang = getLang();
      el.progressText.textContent = lang === 'en'
        ? completedSteps + ' / 5 steps complete (' + pct + '%)'
        : completedSteps + ' / 5 korakov izpolnjenih (' + pct + ' %)';
    }

    function renderOutputAndFingerprint() {
      var lang = getLang();
      var digest = computeLiveDigest();
      var matchesSeal = state.sealed && state.sha256 === digest;

      if (state.sealed && !matchesSeal) {
        state.sealed = false;
      }

      el.sealPanel.setAttribute('data-sealed', state.sealed ? 'true' : 'false');
      if (state.sealed) {
        el.fpStatus.textContent = lang === 'en' ? 'SEALED · PRE-REGISTERED ✓' : 'ZAPEČATENO · PREDREGISTRIRANO ✓';
        el.fpHash.textContent = state.sha256;
        el.fpTime.textContent = state.sealedAt;
      } else {
        el.fpStatus.textContent = lang === 'en' ? 'LIVE DRAFT (UNSEALED)' : 'ŽIVI OSNUTEK (NEZAPEČATENO)';
        el.fpHash.textContent = digest;
        el.fpTime.textContent = lang === 'en' ? 'Click “Seal Pre-Registration” to lock UTC timestamp' : 'Klikni »Zapečati predregistracijo« za zaklep UTC žiga';
      }

      if (activeTab === 'json') {
        el.outputPre.textContent = JSON.stringify(buildExportObject(), null, 2);
      } else {
        el.outputPre.textContent = buildMarkdown();
      }
    }

    function saveToLocalStorage() {
      try {
        state.savedAt = new Date().toISOString();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        updateDraftBadge();
      } catch (_) {}
    }

    function updateDraftBadge() {
      var lang = getLang();
      if (!el.draftBadge) return;
      if (state.savedAt) {
        var hhmm = state.savedAt.slice(11, 19) + ' UTC';
        el.draftBadge.textContent = lang === 'en'
          ? 'Saved locally (' + hhmm + ')'
          : 'Shranjeno lokalno (' + hhmm + ')';
      } else {
        el.draftBadge.textContent = lang === 'en' ? 'Local auto-save ready' : 'Lokalno samodejno shranjevanje';
      }
    }

    function loadFromLocalStorage() {
      try {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return false;
        var parsed = JSON.parse(raw);
        if (parsed && parsed.fields) {
          Object.keys(state.fields).forEach(function (k) {
            if (typeof parsed.fields[k] === 'string') state.fields[k] = parsed.fields[k];
          });
          if (parsed.nas_gates) {
            state.nas_gates = {
              zeroFloat: !!parsed.nas_gates.zeroFloat,
              sha256: !!parsed.nas_gates.sha256,
              oodVault: !!parsed.nas_gates.oodVault,
              resourceCap: !!parsed.nas_gates.resourceCap
            };
          }
          state.template = parsed.template || '';
          state.sealed = !!parsed.sealed;
          state.sealedAt = parsed.sealedAt || '';
          state.sha256 = parsed.sha256 || '';
          state.savedAt = parsed.savedAt || '';
          return true;
        }
      } catch (_) {}
      return false;
    }

    function showFeedback(msg) {
      el.feedback.textContent = msg;
      setTimeout(function () {
        if (el.feedback.textContent === msg) el.feedback.textContent = '';
      }, 5000);
    }

    function copyText(text, msg) {
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (_) {}
        document.body.removeChild(ta);
        showFeedback(msg);
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(function () { showFeedback(msg); }, fallback);
      } else {
        fallback();
      }
    }

    function downloadFile(filename, content, mime) {
      try {
        var blob = new Blob([content], { type: mime });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      } catch (_) {}
    }

    function updateTemplateButtons() {
      rootEl.querySelectorAll('[data-kg-tpl]').forEach(function (btn) {
        var key = btn.getAttribute('data-kg-tpl');
        btn.setAttribute('aria-pressed', String(key === state.template));
      });
    }

    function applyTemplate(tplKey) {
      var lang = getLang();
      if (tplKey === 'clear') {
        Object.keys(state.fields).forEach(function (k) {
          state.fields[k] = k === 'kill_status_map'
            ? 'IDEA_FALSIFIED | IMPL_BLOCKED | OVERFIT_REJECTED → GRAVEYARD_<PROJECT>.md'
            : '';
        });
        state.nas_gates = { zeroFloat: true, sha256: true, oodVault: true, resourceCap: true };
        state.template = '';
        state.sealed = false;
        state.sealedAt = '';
        state.sha256 = '';
      } else if (TEMPLATES[tplKey]) {
        var src = TEMPLATES[tplKey][lang];
        Object.keys(state.fields).forEach(function (k) {
          state.fields[k] = src[k] || '';
        });
        state.nas_gates = {
          zeroFloat: !!src.nas_gates.zeroFloat,
          sha256: !!src.nas_gates.sha256,
          oodVault: !!src.nas_gates.oodVault,
          resourceCap: !!src.nas_gates.resourceCap
        };
        state.template = tplKey;
        state.sealed = false;
        state.sealedAt = '';
        state.sha256 = '';
      }
      writeStateToForm();
      validateFields(false);
      updateStepStatus();
      renderOutputAndFingerprint();
      updateTemplateButtons();
      saveToLocalStorage();
      showFeedback(
        tplKey === 'clear'
          ? (lang === 'en' ? 'Worksheet cleared.' : 'Obrazec počiščen.')
          : (lang === 'en' ? '✓ Template loaded — customize and seal SHA-256.' : '✓ Predloga naložena — prilagodi in zapečati SHA-256.')
      );
    }

    function syncPlaceholders() {
      var lang = getLang();
      rootEl.querySelectorAll('[data-ph-sl][data-ph-en]').forEach(function (node) {
        node.setAttribute('placeholder', node.getAttribute(lang === 'en' ? 'data-ph-en' : 'data-ph-sl') || '');
      });
      updateStepStatus();
      renderOutputAndFingerprint();
      updateDraftBadge();
    }

    /* Wire up inputs */
    rootEl.addEventListener('input', function (e) {
      if (e.target.matches('input, textarea, select')) {
        readFormIntoState();
        state.template = '';
        updateTemplateButtons();
        validateFields(false);
        updateStepStatus();
        renderOutputAndFingerprint();
        saveToLocalStorage();
      }
    });

    rootEl.addEventListener('change', function (e) {
      if (e.target.matches('input[type="checkbox"]')) {
        readFormIntoState();
        validateFields(false);
        updateStepStatus();
        renderOutputAndFingerprint();
        saveToLocalStorage();
      }
    });

    /* Template buttons */
    rootEl.querySelectorAll('[data-kg-tpl]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyTemplate(btn.getAttribute('data-kg-tpl'));
      });
    });

    /* Seal SHA-256 */
    el.btnSeal.addEventListener('click', function () {
      readFormIntoState();
      var missing = validateFields(true);
      if (missing.length > 0) {
        if (missing[0].node && typeof missing[0].node.focus === 'function') {
          missing[0].node.focus();
        }
        return;
      }
      state.sha256 = computeLiveDigest();
      state.sealedAt = new Date().toISOString();
      state.sealed = true;
      renderOutputAndFingerprint();
      saveToLocalStorage();
      var lang = getLang();
      showFeedback(
        lang === 'en'
          ? '✓ Pre-registration sealed! SHA-256: ' + state.sha256.slice(0, 16) + '…'
          : '✓ Predregistracija zapečatena! SHA-256: ' + state.sha256.slice(0, 16) + '…'
      );
    });

    /* Output tabs */
    function setTab(tab) {
      activeTab = tab === 'json' ? 'json' : 'md';
      el.tabMd.setAttribute('aria-selected', String(activeTab === 'md'));
      el.tabJson.setAttribute('aria-selected', String(activeTab === 'json'));
      renderOutputAndFingerprint();
    }
    el.tabMd.addEventListener('click', function () { setTab('md'); });
    el.tabJson.addEventListener('click', function () { setTab('json'); });

    /* Export buttons */
    el.btnCopyMd.addEventListener('click', function () {
      var lang = getLang();
      copyText(buildMarkdown(), lang === 'en' ? '✓ Markdown (.md) copied to clipboard.' : '✓ Markdown (.md) kopiran v odložišče.');
    });

    el.btnDlMd.addEventListener('click', function () {
      var lang = getLang();
      var md = buildMarkdown();
      var hash8 = (state.sha256 || computeLiveDigest()).slice(0, 8);
      var fname = 'hai8-prereg-' + slugify(state.fields.title) + '-' + hash8 + '.md';
      downloadFile(fname, md, 'text/markdown;charset=utf-8');
      showFeedback(lang === 'en' ? '✓ Downloaded ' + fname : '✓ Preneseno: ' + fname);
    });

    el.btnCopyJson.addEventListener('click', function () {
      var lang = getLang();
      var json = JSON.stringify(buildExportObject(), null, 2);
      copyText(json, lang === 'en' ? '✓ JSON protocol copied to clipboard.' : '✓ JSON protokol kopiran v odložišče.');
    });

    el.btnDlJson.addEventListener('click', function () {
      var lang = getLang();
      var json = JSON.stringify(buildExportObject(), null, 2);
      var hash8 = (state.sha256 || computeLiveDigest()).slice(0, 8);
      var fname = 'hai8-prereg-' + slugify(state.fields.title) + '-' + hash8 + '.json';
      downloadFile(fname, json, 'application/json;charset=utf-8');
      showFeedback(lang === 'en' ? '✓ Downloaded ' + fname : '✓ Preneseno: ' + fname);
    });

    /* Observe language toggle on <html data-lang> */
    if (typeof MutationObserver !== 'undefined') {
      var lastLang = getLang();
      var mo = new MutationObserver(function () {
        var cur = getLang();
        if (cur !== lastLang) {
          lastLang = cur;
          if (state.template && TEMPLATES[state.template]) {
            var src = TEMPLATES[state.template][cur];
            Object.keys(state.fields).forEach(function (k) { state.fields[k] = src[k] || ''; });
            writeStateToForm();
            saveToLocalStorage();
          }
          syncPlaceholders();
        }
      });
      mo.observe(docRoot, { attributes: true, attributeFilter: ['data-lang'] });
    }

    /* Initial hydration */
    var restored = loadFromLocalStorage();
    if (restored) {
      writeStateToForm();
    }
    updateTemplateButtons();
    syncPlaceholders();

    /* Expose pure SHA-256 self-check for automated testing */
    window.__HAI8_SHA256 = sha256Hex;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initKillGateBuilder);
  } else {
    initKillGateBuilder();
  }
})();
