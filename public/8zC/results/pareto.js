"use strict";

(() => {
  const mount = document.getElementById("r4-pareto-app");
  if (!mount) return;

  const SVG_NS = "http://www.w3.org/2000/svg";
  const root = document.documentElement;

  const CORPORA = {
    enwik8: {
      id: "enwik8",
      label_sl: "enwik8 (100 MB)",
      label_en: "enwik8 (100 MB)",
      rawBytes: 100000000,
      note_sl:
        "100 MB Wikipedia XML (100.000.000 B). Strogo ločeni 100 % Clean-Room 0-Float motorji (O125 R181, certificirani R153, V2.19) od samostojne ~25 GiB GPL-3.0 raziskovalne arene (8zC-AI-H v2.83) in ločene kategorije External-LLM (8zC-GPU-LLM = 8.315.960 B, 0,6653 bpb, 12,0251×, 20/20 hladni dec PASS).",
      note_en:
        "100 MB Wikipedia XML (100,000,000 B). Strictly separates 100% Clean-Room 0-Float cores (O125 R181, certified R153, V2.19) from the self-contained ~25 GiB GPL-3.0 research arena (8zC-AI-H v2.83) and the separate External-LLM category (8zC-GPU-LLM = 8,315,960 B, 0.6653 bpb, 12.0251×, 20/20 cold dec PASS).",
      entries: [
        {
          id: "o125-r177",
          name: "8zC O125 R181",
          group: "clean",
          bytes: 17079198,
          bpb: 1.366336,
          encMbps: 100 / 13720.6,
          decMbps: 100 / 13674.7,
          ramMiB: 4577.84,
          verify: "8zNAS CERTIFIED PASS (2026-12-27 14:13)",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 0 B uteži",
          ip_en: "100% Clean-Room Rust · 0-Float · 0 B weights",
          detail_sl: "−710 B pod R177 (17.079.908 B), −776.531 B pod zpaq 6.42 (17.855.729 B); 5,8551×, 0-Float, 0 B uteži, 100 % Clean-Room.",
          detail_en: "−710 B below R177 (17,079,908 B), −776,531 B below zpaq 6.42 (17,855,729 B); 5.8551×, 0-Float, 0 B weights, 100% Clean-Room.",
        },
        {
          id: "o125-r153",
          name: "8zC O125 R153",
          group: "clean",
          bytes: 17081302,
          bpb: 1.366504,
          encMbps: null,
          decMbps: 100 / 12996,
          ramMiB: 4578,
          verify: "8zNAS CERTIFIED PASS (2026-12-25)",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 0 B uteži",
          ip_en: "100% Clean-Room Rust · 0-Float · 0 B weights",
          detail_sl: "−774.427 B pod zpaq 6.42 (17.855.729 B); neodvisni dekod 3:36:36 (12.996 s), MaxRSS 4.578 MiB, 0 FP opkodov na 348.325 ukazih.",
          detail_en: "−774,427 B below zpaq 6.42 (17,855,729 B); independent decode 3:36:36 (12,996 s), MaxRSS 4,578 MiB, 0 FP opcodes across 348,325 instructions.",
        },
        {
          id: "8zc-v219-e8",
          name: "8zC-C V2.19",
          group: "clean",
          bytes: 22293541,
          bpb: 1.783483,
          encMbps: 100 / 283.88,
          decMbps: 100 / 14.39,
          ramMiB: 512,
          verify: "SHA-256 == PASS",
          ip_sl: "100 % Clean-Room Rust · 0-Float · --chunk-mb 16",
          ip_en: "100% Clean-Room Rust · 0-Float · --chunk-mb 16",
          detail_sl: "Praktični brskalniško-združljivi profil: obnova 100 MB v 14,39 s (6,95 MB/s), −2,54 MB pod xz -9e.",
          detail_en: "Practical browser-compatible profile: restores 100 MB in 14.39 s (6.95 MB/s), −2.54 MB below xz -9e.",
        },
        {
          id: "8zc-ai-h-v283",
          name: "8zC-AI-H v2.83 (S2)",
          group: "ai",
          bytes: 10813431,
          bpb: 0.865074,
          encMbps: 100 / 38117.6,
          decMbps: 100 / 39112.43,
          ramMiB: 25068,
          verify: "SHA-256 == PASS (raw enwik8)",
          ip_sl: "GPL-3.0 Hutter arena · S2=10,81 MB / Total S1+S2=11,44 MB",
          ip_en: "GPL-3.0 Hutter arena · S2=10.81 MB / Total S1+S2=11.44 MB",
          detail_sl: "Ločena GPL-3.0 nevronska arena na surovem enwik8: S2 = 10.813.431 B + S1 = 630.072 B = 11.443.503 B (MaxRSS 24,48 GiB).",
          detail_en: "Separated GPL-3.0 neural arena on raw enwik8: S2 = 10,813,431 B + S1 = 630,072 B = 11,443,503 B (MaxRSS 24.48 GiB).",
        },
        {
          id: "paq8px-8-e8",
          name: "paq8px -8",
          group: "ext",
          bytes: 16379368,
          bpb: 1.310349,
          encMbps: 100 / 23240.04,
          decMbps: 100 / 21129.06,
          ramMiB: 1650,
          verify: "Public SOTA Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (kontekstni mešalnik)",
          ip_en: "External public reference (context mixer)",
          detail_sl: "Močan kontekstni mešalnik (S_tot z binarko = 17.517.960 B); O125 R177 je +700.540 B za surovim paq8px -8 S2.",
          detail_en: "Heavy context mixer (S_tot incl. binary = 17,517,960 B); O125 R177 sits +700,540 B above raw paq8px -8 S2.",
        },
        {
          id: "zpaq-642-e8",
          name: "zpaq 6.42 (-m5)",
          group: "ext",
          bytes: 17855729,
          bpb: 1.428458,
          encMbps: null,
          decMbps: null,
          ramMiB: 880,
          verify: "Public SOTA Ref (Mahoney)",
          ip_sl: "Zunanja javna referenca (klasični CM)",
          ip_en: "External public reference (classical CM)",
          detail_sl: "Uradna javna referenca zpaq 6.42 na 100 MB enwik8 (čas ni ponovno merjen po pravilu NO-WASTE BASELINE).",
          detail_en: "Official public zpaq 6.42 reference on 100 MB enwik8 (runtime not re-benchmarked per NO-WASTE BASELINE policy).",
        },
        {
          id: "xz-9e-e8",
          name: "xz -9e",
          group: "ext",
          bytes: 24831648,
          bpb: 1.986532,
          encMbps: 100 / 101.8,
          decMbps: 100 / 2.45,
          ramMiB: 674,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (LZMA2)",
          ip_en: "External public reference (LZMA2)",
          detail_sl: "Standardni LZMA2 arhiver: hitra obnova 40,8 MB/s.",
          detail_en: "Standard LZMA2 archiver: fast 40.8 MB/s decode.",
        },
        {
          id: "zstd-22-e8",
          name: "zstd -22",
          group: "ext",
          bytes: 25269896,
          bpb: 2.021592,
          encMbps: 100 / 104.83,
          decMbps: 100 / 0.95,
          ramMiB: 128,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (Zstandard)",
          ip_en: "External public reference (Zstandard)",
          detail_sl: "Izjemno hitro dekodiranje (105,3 MB/s) pri nizkem pomnilniku (128 MiB).",
          detail_en: "Ultra-fast decode (105.3 MB/s) with low 128 MiB RAM footprint.",
        },
        {
          id: "zip-9-e8",
          name: "zip -9 (Deflate)",
          group: "ext",
          bytes: 36475896,
          bpb: 2.918072,
          encMbps: 100 / 6.77,
          decMbps: 100 / 0.52,
          ramMiB: 4,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (Deflate)",
          ip_en: "External public reference (Deflate)",
          detail_sl: "Najhitrejša obnova (192,3 MB/s) in minimalen RAM (~4 MiB), a 2,14× večji arhiv od O125 R177.",
          detail_en: "Fastest decode (192.3 MB/s) and minimal RAM (~4 MiB), but 2.14× larger archive than O125 R177.",
        },
      ],
    },
    enwik7: {
      id: "enwik7",
      label_sl: "enwik7 (10 MB)",
      label_en: "enwik7 (10 MB)",
      rawBytes: 10000000,
      note_sl:
        "10 MB Wikipedia XML (10.000.000 B). Vključuje rekorde O125 R177 (1.873.603 B), O125 R167 (1.874.125 B) in Tir B 8zC-GPU-Zero A-12 (1.977.031 B, ≤40 µs/B, 0 B uteži, 0 FP).",
      note_en:
        "10 MB Wikipedia XML (10,000,000 B). Includes O125 R177 (1,873,603 B), O125 R167 (1,874,125 B), and Track B 8zC-GPU-Zero A-12 (1,977,031 B, ≤40 µs/B, 0 B weights, 0 FP).",
      entries: [
        {
          id: "o125-r177-e7",
          name: "8zC O125 R177",
          group: "clean",
          bytes: 1873603,
          bpb: 1.498882,
          encMbps: null,
          decMbps: null,
          ramMiB: 4363,
          verify: "CMP + SHA-256 PASS (2026-12-26)",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 0 B uteži",
          ip_en: "100% Clean-Room Rust · 0-Float · 0 B weights",
          detail_sl: "Dirichlet α-uglasitev + ETA_LUT (−522 B pod R167, −217.755 B pod zpaq -m5, 0 B dodatnega RAM).",
          detail_en: "Dirichlet α tuning + ETA_LUT (−522 B below R167, −217,755 B below zpaq -m5, 0 B extra RAM).",
        },
        {
          id: "o125-r167",
          name: "8zC O125 R167",
          group: "clean",
          bytes: 1874125,
          bpb: 1.4993,
          encMbps: 10 / 1300.36,
          decMbps: 10 / 1266.67,
          ramMiB: 4363,
          verify: "CMP + SHA-256 PASS (2026-12-25)",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 0 B uteži",
          ip_en: "100% Clean-Room Rust · 0-Float · 0 B weights",
          detail_sl: "Odpravljena -1 LSB asimetrija stretch LUT (−20 B pod R164, −2.543 B pod R145, −217.233 B pod zpaq -m5, 0 B dodatnega RAM).",
          detail_en: "Fixed -1 LSB stretch LUT asymmetry (−20 B below R164, −2,543 B below R145, −217,233 B below zpaq -m5, 0 B extra RAM).",
        },
        {
          id: "o125-r164",
          name: "8zC O125 R164",
          group: "clean",
          bytes: 1874145,
          bpb: 1.499316,
          encMbps: null,
          decMbps: null,
          ramMiB: 4500,
          verify: "CMP + SHA-256 PASS (2026-12-25)",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 0 B uteži",
          ip_en: "100% Clean-Room Rust · 0-Float · 0 B weights",
          detail_sl: "9. zaporedni rekord na enwik7 (−25 B pod R163, −2.523 B pod R145, −217.213 B pod zpaq -m5).",
          detail_en: "9th consecutive enwik7 record (−25 B below R163, −2,523 B below R145, −217,213 B below zpaq -m5).",
        },
        {
          id: "o125-r163",
          name: "8zC O125 R163",
          group: "clean",
          bytes: 1874170,
          bpb: 1.499336,
          encMbps: null,
          decMbps: null,
          ramMiB: 4500,
          verify: "CMP + SHA-256 PASS (2026-12-25)",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 0 B uteži",
          ip_en: "100% Clean-Room Rust · 0-Float · 0 B weights",
          detail_sl: "Val E potrjeni mejnik (−2.498 B pod R145, −217.188 B pod zpaq -m5).",
          detail_en: "Val E certified milestone (−2,498 B below R145, −217,188 B below zpaq -m5).",
        },
        {
          id: "gpu-zero-a12",
          name: "8zC-GPU-Zero A-12 (Tir B)",
          group: "clean",
          bytes: 1977031,
          bpb: 1.581625,
          encMbps: 10 / 371.9,
          decMbps: 10 / 369.3,
          ramMiB: 1848,
          verify: "DET-0..DET-2b == 100% PASS (2026-12-25)",
          ip_sl: "100 % Clean-Room · CAT-1 · 0 B uteži · 0 FP (RTX 5090)",
          ip_en: "100% Clean-Room · CAT-1 · 0 B weights · 0 FP (RTX 5090)",
          detail_sl: "Prvič pod 2,00 MB pri ≤40 µs/B (37,19/36,93 µs/B): −13,92 % pod 7z-PPMd o16; poštena R4 vrzel +102.620 B za O125 in nad paq8px -8 (2,67× počasnejši).",
          detail_en: "First sub-2.00 MB run under ≤40 µs/B (37.19/36.93 µs/B): −13.92% vs 7z-PPMd o16; honest R4 gap +102,620 B behind O125 and above paq8px -8 (2.67× slower).",
        },
        {
          id: "8zc-v266-e7",
          name: "8zC-C V2.66",
          group: "clean",
          bytes: 2078842,
          bpb: 1.663074,
          encMbps: null,
          decMbps: null,
          ramMiB: 1536,
          verify: "SHA-256 == PASS",
          ip_sl: "100 % Clean-Room Rust · 0-Float · --chunk-mb 16",
          ip_en: "100% Clean-Room Rust · 0-Float · --chunk-mb 16",
          detail_sl: "Klasični produkcijski motor (−12.516 B pod zpaq -m5).",
          detail_en: "Classical production engine (−12,516 B below zpaq -m5).",
        },
        {
          id: "8zc-ai-h-v273-e7",
          name: "8zC-AI-H v2.73 (S2)",
          group: "ai",
          bytes: 1133174,
          bpb: 0.906539,
          encMbps: 10 / 3445.25,
          decMbps: 10 / 4026.67,
          ramMiB: 25000,
          verify: "SHA-256 == PASS",
          ip_sl: "GPL-3.0 Hutter arena · WRT+TF + S4 TSP (S2 samo)",
          ip_en: "GPL-3.0 Hutter arena · WRT+TF + S4 TSP (S2 only)",
          detail_sl: "−21.876 B v S2 pod Ex-Girlfriend 2.0 (ločeno od čistih 0 B utežnih jeder).",
          detail_en: "−21,876 B in S2 below Ex-Girlfriend 2.0 (separated from 0 B weight clean-room cores).",
        },
        {
          id: "exgf-20-e7",
          name: "Ex-Girlfriend 2.0 (S2)",
          group: "ext",
          bytes: 1155050,
          bpb: 0.92404,
          encMbps: 10 / 3143.6,
          decMbps: 10 / 2660.9,
          ramMiB: 25000,
          verify: "Public Hutter Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (WRT+TF, S_tot=6,07 MB)",
          ip_en: "External public reference (WRT+TF, S_tot=6.07 MB)",
          detail_sl: "Zunanja Hutterjeva referenca z zunanjim slovarjem in utežmi.",
          detail_en: "External Hutter reference including external dictionary and pretrained weights.",
        },
        {
          id: "cmix-v21-e7",
          name: "cmix v21 (WRT)",
          group: "ext",
          bytes: 1624096,
          bpb: 1.299277,
          encMbps: 10 / 12317.56,
          decMbps: 10 / 12686.94,
          ramMiB: 30000,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (cmix WRT)",
          ip_en: "External public reference (cmix WRT)",
          detail_sl: "Izredno počasen kontekstni mešalnik (~3,5 h na 10 MB, ~30 GiB RAM).",
          detail_en: "Extreme-slow context mixer (~3.5 h on 10 MB, ~30 GiB RAM).",
        },
        {
          id: "paq8px-8-e7",
          name: "paq8px -8",
          group: "ext",
          bytes: 1775324,
          bpb: 1.420259,
          encMbps: 10 / 1945.13,
          decMbps: 10 / 1886.71,
          ramMiB: 1650,
          verify: "Public SOTA Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (PAQ8PX)",
          ip_en: "External public reference (PAQ8PX)",
          detail_sl: "1.775.324 B v ~32 min (~5,3 KB/s dekodiranje).",
          detail_en: "1,775,324 B in ~32 min (~5.3 KB/s decode).",
        },
        {
          id: "zpaq-m5-e7",
          name: "zpaq -m5",
          group: "ext",
          bytes: 2091358,
          bpb: 1.673086,
          encMbps: 10 / 29.97,
          decMbps: 10 / 30.38,
          ramMiB: 880,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (klasični CM)",
          ip_en: "External public reference (classical CM)",
          detail_sl: "2.091.358 B v ~30 s (~0,33 MB/s).",
          detail_en: "2,091,358 B in ~30 s (~0.33 MB/s).",
        },
        {
          id: "7z-ppmd-e7",
          name: "7z-PPMd o16",
          group: "ext",
          bytes: 2296690,
          bpb: 1.837352,
          encMbps: 10 / 2.57,
          decMbps: 10 / 2.62,
          ramMiB: 256,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (PPMd)",
          ip_en: "External public reference (PPMd)",
          detail_sl: "Hiter klasični PPMd (~3,8 MB/s); Tir B A-12 ga premaga za −13,92 %.",
          detail_en: "Fast classical PPMd (~3.8 MB/s); Track B A-12 beats it by −13.92%.",
        },
        {
          id: "xz-9e-e7",
          name: "xz -9e",
          group: "ext",
          bytes: 2720264,
          bpb: 2.176211,
          encMbps: 10 / 5.96,
          decMbps: 10 / 0.1,
          ramMiB: 674,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (LZMA2)",
          ip_en: "External public reference (LZMA2)",
          detail_sl: "100 MB/s obnova, a 1,45× večji arhiv od O125 R164.",
          detail_en: "100 MB/s decode, but 1.45× larger archive than O125 R164.",
        },
        {
          id: "zstd-22-e7",
          name: "zstd -22",
          group: "ext",
          bytes: 2793408,
          bpb: 2.234726,
          encMbps: 10 / 6.07,
          decMbps: 10 / 0.03,
          ramMiB: 128,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (Zstandard)",
          ip_en: "External public reference (Zstandard)",
          detail_sl: "333 MB/s obnova, 128 MiB RAM.",
          detail_en: "333 MB/s decode, 128 MiB RAM.",
        },
      ],
    },
    silesia12: {
      id: "silesia12",
      label_sl: "Silesia 12/12 (211,9 MB)",
      label_en: "Silesia 12/12 (211.9 MB)",
      rawBytes: 211938580,
      note_sl:
        "Celotni korpus Silesia 12/12 (211.938.580 B). Vključuje 8zNAS-certificirani Clean-Room 0 B preboj 8zC-DNA Mode::E47SRELR = 35.984.534 B (< 36,0 MB, 1,3583 bpb, 5,8897×, −3,13 MB pod zpaq -m5 pri 504,67 MiB RAM; R4 vrzel za javnimi ne-LLM ref. Mahoney 24. 12. 2026: fp8_v4 -8 = 35,46 MB, paq8l -8 = 35,34 MB, paq8pxd_v16 -s9 = 34,52 MB, gleipnir 1.2.0 -9 -t1 = 34,43 MB) ter strogo ločeno ne-Clean-Room GPL/meta-areno 8zSilesia-Hybrid V6.2 = 24.594.540 B S2 (#1 na S2; S1+S2 = 29.921.592 B stripped < 30 MB; flz ~11 min proti večurnemu hibridu; prijava Mahoney odprta).",
      note_en:
        "Full Silesia 12/12 corpus (211,938,580 B). Includes 8zNAS-certified Clean-Room 0 B breakthrough 8zC-DNA Mode::E47SRELR = 35,984,534 B (< 36.0 MB, 1.3583 bpb, 5.8897×, −3.13 MB below zpaq -m5 at 504.67 MiB RAM; R4 gap vs public non-LLM Mahoney 24 Dec 2026 refs: fp8_v4 -8 = 35.46 MB, paq8l -8 = 35.34 MB, paq8pxd_v16 -s9 = 34.52 MB, gleipnir 1.2.0 -9 -t1 = 34.43 MB) and strictly separated non-Clean-Room GPL/meta-arena 8zSilesia-Hybrid V6.2 = 24,594,540 B S2 (#1 on S2; S1+S2 = 29,921,592 B stripped < 30 MB; flz ~11 min vs multi-hour hybrid; Mahoney submission open).",
      entries: [
        {
          id: "8zc-arena-sil",
          name: "8zC Arena (V2.73+O124)",
          group: "clean",
          bytes: 36854327,
          bpb: 1.391134,
          encMbps: null,
          decMbps: null,
          ramMiB: 4608,
          verify: "12/12 SHA-256 == PASS",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 0 B uteži",
          ip_en: "100% Clean-Room Rust · 0-Float · 0 B weights",
          detail_sl: "Deterministični izbor min(8zC-C 4.5g, 8zC-L O124): −2.258.754 B pod zpaq -m5.",
          detail_en: "Deterministic min(8zC-C 4.5g, 8zC-L O124) per file: −2,258,754 B below zpaq -m5.",
        },
        {
          id: "8zc-v2732-sil",
          name: "8zC-C V2.73.2",
          group: "clean",
          bytes: 37420142,
          bpb: 1.41249,
          encMbps: null,
          decMbps: null,
          ramMiB: 4608,
          verify: "12/12 SHA-256 == PASS",
          ip_sl: "100 % Clean-Room Rust · 0-Float · #![forbid(unsafe_code)]",
          ip_en: "100% Clean-Room Rust · 0-Float · #![forbid(unsafe_code)]",
          detail_sl: "−1.692.939 B pod zpaq -m5 na celotni Silesii 12/12.",
          detail_en: "−1,692,939 B below zpaq -m5 on full Silesia 12/12.",
        },
        {
          id: "8zc-v3-15g-sil",
          name: "8zC-C V3 (--profile 1.5g)",
          group: "clean",
          bytes: 37473605,
          bpb: 1.414508,
          encMbps: 211.94 / 60660,
          decMbps: null,
          ramMiB: 1640,
          verify: "12/12 SHA-256 == PASS",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 1.425/1.601 GiB RSS",
          ip_en: "100% Clean-Room Rust · 0-Float · 1.425/1.601 GiB RSS",
          detail_sl: "Nizkopomnilniški profil (1,60 GiB dec RSS), še vedno −1,64 MB pod zpaq -m5.",
          detail_en: "Low-RAM profile (1.60 GiB dec RSS), still −1.64 MB below zpaq -m5.",
        },
        {
          id: "8zc-v266-sil",
          name: "8zC-C V2.66",
          group: "clean",
          bytes: 38077488,
          bpb: 1.437303,
          encMbps: 211.94 / 14216,
          decMbps: 211.94 / 10048,
          ramMiB: 2048,
          verify: "12/12 SHA-256 == PASS",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 0 B uteži",
          ip_en: "100% Clean-Room Rust · 0-Float · 0 B weights",
          detail_sl: "−1.035.593 B (−2,65 %) pod zpaq -m5; wall clock 2h 16m na več jedrih.",
          detail_en: "−1,035,593 B (−2.65%) below zpaq -m5; multi-core wall clock 2h 16m.",
        },
        {
          id: "8zc-dna-e47srelr-sil",
          name: "8zC-DNA Mode::E47SRELR (0 B)",
          group: "clean",
          bytes: 35984534,
          bpb: 1.3583,
          encMbps: null,
          decMbps: null,
          ramMiB: 504.67,
          verify: "8zNAS CERTIFIED PASS (2026-12-27 17:09 · < 36 MB)",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 0 B uteži · Peak RSS 504,67 MiB",
          ip_en: "100% Clean-Room Rust · 0-Float · 0 B weights · Peak RSS 504.67 MiB",
          detail_sl: "Prvič pod 36,0 MB (5,8897×): 12/0/0 nad E46ALL (−406.152 B), −3,13 MB (−3.128.055 B, 12/12) pod zpaq -m5 (39.112.589 B) pri 504,67 MiB RAM; R4 vrzel za javnimi ne-LLM CM/PAQ ref. (Mahoney 24. 12. 2026): +526.773 B za fp8_v4 -8, +647.697 B za paq8l -8, +1.461.221 B za paq8pxd_v16 -s9, +1.558.096 B za gleipnir 1.2.0 -9 -t1.",
          detail_en: "First under 36.0 MB (5.8897×): 12/0/0 over E46ALL (−406,152 B), −3.13 MB (−3,128,055 B, 12/12) below zpaq -m5 (39,112,589 B) at 504.67 MiB RAM; R4 gap vs public non-LLM CM/PAQ refs (Mahoney 24 Dec 2026): +526,773 B behind fp8_v4 -8, +647,697 B behind paq8l -8, +1,461,221 B behind paq8pxd_v16 -s9, +1,558,096 B behind gleipnir 1.2.0 -9 -t1.",
        },
        {
          id: "8zc-dna-e40f-sil",
          name: "8zC-DNA Mode::E40F (0 B)",
          group: "clean",
          bytes: 39704603,
          bpb: 1.498721,
          encMbps: 211.93858 / 4297.2,
          decMbps: 211.93858 / 4322.35,
          ramMiB: 501.25,
          verify: "8zNAS CERTIFIED PASS (2026-12-25 · <1.500 bpb)",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 0 B uteži · Peak RSS 501,25 MiB",
          ip_en: "100% Clean-Room Rust · 0-Float · 0 B weights · Peak RSS 501.25 MiB",
          detail_sl: "Prvič pod 1,500 bpb (−33.881 B pod mejo): −58.559 B vs E38IND21, −18,06 % vs xz -9e, +1,51 % vs zpaq -m5 pri skoraj 2× manj RAM (zmaga 3/12: xml, sao, samba), FP_ARITH_OPCODES=0.",
          detail_en: "First under 1.500 bpb (−33,881 B under mark): −58,559 B vs E38IND21, −18.06% vs xz -9e, +1.51% vs zpaq -m5 at nearly 2× less RAM (wins 3/12: xml, sao, samba), FP_ARITH_OPCODES=0.",
        },
        {
          id: "8zc-dna-e25-sil",
          name: "8zC-DNA E25 (0 B)",
          group: "clean",
          bytes: 40799419,
          bpb: 1.540047,
          encMbps: null,
          decMbps: null,
          ramMiB: 481,
          verify: "8zNAS CERTIFIED PASS (15/15 SHA-256)",
          ip_sl: "100 % Clean-Room Rust · 0-Float · Peak RSS 480,7 MiB",
          ip_en: "100% Clean-Room Rust · 0-Float · Peak RSS 480.7 MiB",
          detail_sl: "Samorastoči 0 B DNA kodek: −15,80 % pod xz -9e pri le 480,7 MiB RAM (1,83× manj RAM od zpaq -m5; +4,31 % nad zpaq -m5).",
          detail_en: "Self-growing 0 B DNA codec: −15.80% below xz -9e at just 480.7 MiB RAM (1.83× less RAM than zpaq -m5; +4.31% above zpaq -m5).",
        },
        {
          id: "8z-hybrid-v62-sil",
          name: "8zSilesia-Hybrid V6.2 (S2 · GPL/meta)",
          group: "ai",
          bytes: 24594540,
          bpb: 0.928365,
          encMbps: null,
          decMbps: null,
          ramMiB: 9445,
          verify: "8zNAS CERTIFIED PASS (2026-12-27 15:30 · 12/12 prod + 4/12 8zNAS)",
          ip_sl: "GPL/meta-arena (ni Clean-Room, brez globalne 0-Float trditve) · S1+S2=29,92 MB (<30 MB)",
          ip_en: "GPL/meta-arena (non-Clean-Room, no global 0-Float claim) · S1+S2=29.92 MB (<30 MB)",
          detail_sl: "#1 na S2 proti celotni javni lestvici (−944.753 B pod Mahoney #1 flz 2.0 -smax, −938.500 B pod flz 2.1, −983.851 B pod v3; 0 B slovarjev/uteži); S1+S2 = 29.921.592 B stripped (< 30 MB); poštena opomba: flz ~11 min proti večurnemu hibridu; 12/12 proizv. hladni dec + 4/12 8zNAS + 8/12 manifest/CRC; prijava Mahoney odprta.",
          detail_en: "#1 on S2 across the entire public leaderboard (−944,753 B below Mahoney #1 flz 2.0 -smax, −938,500 B below flz 2.1, −983,851 B below v3; 0 B dicts/weights); S1+S2 = 29,921,592 B stripped (< 30 MB); honest note: flz ~11 min vs multi-hour hybrid; 12/12 producer cold dec + 4/12 8zNAS + 8/12 manifest/CRC; Mahoney submission open.",
        },
        {
          id: "flz-21-smax-sil",
          name: "flz 2.1 -smax (Ref)",
          group: "ext",
          bytes: 25533040,
          bpb: 0.96379,
          encMbps: null,
          decMbps: null,
          ramMiB: null,
          verify: "Public SOTA Ref (kznsq/flz 2026-12-23)",
          ip_sl: "Zunanja javna referenca (MIT C++20 · 105 KB vgrajenega slovarja)",
          ip_en: "External public reference (MIT C++20 · 105 KB built-in dictionary)",
          detail_sl: "Avtorjeva objava flz 2.1 -smax na GitHub (SILESIA.md); ~10 min celotno dekodiranje 12/12.",
          detail_en: "Author's flz 2.1 -smax GitHub result (SILESIA.md); ~10 min full 12/12 decode.",
        },
        {
          id: "flz-20-smax-sil",
          name: "flz 2.0 -smax (Mahoney #1)",
          group: "ext",
          bytes: 25539293,
          bpb: 0.964026,
          encMbps: null,
          decMbps: null,
          ramMiB: null,
          verify: "Public SOTA Ref (Mahoney #1 · 2026-12-24)",
          ip_sl: "Zunanja javna referenca (uradni #1 na mattmahoney.net)",
          ip_en: "External public reference (official #1 on mattmahoney.net)",
          detail_sl: "Uradni #1 na Mahoneyjevi lestvici Silesia (24. 12. 2026); ~11 min celotna Silesia.",
          detail_en: "Official #1 on Matt Mahoney's Silesia leaderboard (24 Dec 2026); ~11 min full Silesia.",
        },
        {
          id: "silesia-hybrid-v3",
          name: "silesia-hybrid v3 (Ref)",
          group: "ext",
          bytes: 25578391,
          bpb: 0.965502,
          encMbps: null,
          decMbps: null,
          ramMiB: null,
          verify: "Public SOTA Ref (Mahoney #2 · 2026-12-24)",
          ip_sl: "Zunanja javna hibridna referenca (uglašena na Silesia)",
          ip_en: "External public hybrid reference (Silesia-tuned)",
          detail_sl: "Mahoney #2 Silesia S2 (6 metod + paq8px -9 + namenski model za zvezdni katalog sao).",
          detail_en: "Mahoney #2 Silesia S2 (6 methods + paq8px -9 + specialized sao star-catalog model).",
        },
        {
          id: "paq8px-v218-sil",
          name: "paq8px v218 -12L",
          group: "ext",
          bytes: 27541219,
          bpb: 1.039592,
          encMbps: null,
          decMbps: null,
          ramMiB: 8192,
          verify: "Public SOTA Ref (Mahoney 2026-12-17)",
          ip_sl: "Zunanja javna referenca (PAQ8PX -12L)",
          ip_en: "External public reference (PAQ8PX -12L)",
          detail_sl: "Najmočnejši splošni PAQ8PX na Silesii (~8 GiB RAM).",
          detail_en: "Strongest general-purpose PAQ8PX on Silesia (~8 GiB RAM).",
        },
        {
          id: "paq8px-v217-sil",
          name: "paq8px v217 -8",
          group: "ext",
          bytes: 28632600,
          bpb: 1.080789,
          encMbps: 211.94 / 62025.7,
          decMbps: 211.94 / 56141.5,
          ramMiB: 1650,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (PAQ8PX -8)",
          ip_en: "External public reference (PAQ8PX -8)",
          detail_sl: "15,6 h dekodiranja na 211,9 MB (~3,8 KB/s).",
          detail_en: "15.6 h decode for 211.9 MB (~3.8 KB/s).",
        },
        {
          id: "gleipnir-120-sil",
          name: "gleipnir 1.2.0 -9 -t1",
          group: "ext",
          bytes: 34426438,
          bpb: 1.299487,
          encMbps: null,
          decMbps: null,
          ramMiB: null,
          verify: "Public Ref (Mahoney 2026-12-24)",
          ip_sl: "Zunanja javna referenca (CM · 27 podmodelov, ne-LLM)",
          ip_en: "External public reference (CM · 27 sub-models, non-LLM)",
          detail_sl: "Javna referenca na mattmahoney.net/dc/silesia.html (24. 12. 2026): 6,16× (−1.558.096 B pod 8zC-DNA E47SRELR).",
          detail_en: "Public reference on mattmahoney.net/dc/silesia.html (24 Dec 2026): 6.16× (−1,558,096 B below 8zC-DNA E47SRELR).",
        },
        {
          id: "paq8pxd-v16-sil",
          name: "paq8pxd_v16 -s9",
          group: "ext",
          bytes: 34523313,
          bpb: 1.303144,
          encMbps: null,
          decMbps: null,
          ramMiB: null,
          verify: "Public Ref (Mahoney 2026-12-24)",
          ip_sl: "Zunanja javna referenca (PAQ8 nevronski CM, ne-LLM)",
          ip_en: "External public reference (PAQ8 neural CM, non-LLM)",
          detail_sl: "Javna referenca na mattmahoney.net/dc/silesia.html (24. 12. 2026): 6,14× (−1.461.221 B pod 8zC-DNA E47SRELR).",
          detail_en: "Public reference on mattmahoney.net/dc/silesia.html (24 Dec 2026): 6.14× (−1,461,221 B below 8zC-DNA E47SRELR).",
        },
        {
          id: "paq8l-8-sil",
          name: "paq8l -8",
          group: "ext",
          bytes: 35336837,
          bpb: 1.333852,
          encMbps: null,
          decMbps: null,
          ramMiB: null,
          verify: "Public Ref (Mahoney 2026-12-24)",
          ip_sl: "Zunanja javna referenca (PAQ8 nevronski CM, ne-LLM)",
          ip_en: "External public reference (PAQ8 neural CM, non-LLM)",
          detail_sl: "Javna referenca na mattmahoney.net/dc/silesia.html (24. 12. 2026): 6,00× (−647.697 B pod 8zC-DNA E47SRELR).",
          detail_en: "Public reference on mattmahoney.net/dc/silesia.html (24 Dec 2026): 6.00× (−647,697 B below 8zC-DNA E47SRELR).",
        },
        {
          id: "fp8-v4-8-sil",
          name: "fp8_v4 -8",
          group: "ext",
          bytes: 35457761,
          bpb: 1.338416,
          encMbps: null,
          decMbps: null,
          ramMiB: null,
          verify: "Public Ref (Mahoney 2026-12-24)",
          ip_sl: "Zunanja javna referenca (Fast PAQ8 nevronski CM, ne-LLM)",
          ip_en: "External public reference (Fast PAQ8 neural CM, non-LLM)",
          detail_sl: "Javna referenca na mattmahoney.net/dc/silesia.html (24. 12. 2026): 5,98× (−526.773 B pod 8zC-DNA E47SRELR).",
          detail_en: "Public reference on mattmahoney.net/dc/silesia.html (24 Dec 2026): 5.98× (−526,773 B below 8zC-DNA E47SRELR).",
        },
        {
          id: "zpaq-m5-sil",
          name: "zpaq -m5",
          group: "ext",
          bytes: 39112613,
          bpb: 1.476375,
          encMbps: 211.94 / 904.65,
          decMbps: 211.94 / 815.66,
          ramMiB: 880,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (klasični CM · Mahoney 39.112.589 B)",
          ip_en: "External public reference (classical CM · Mahoney 39,112,589 B)",
          detail_sl: "8zC-DNA Mode::E47SRELR ga premaga za −3,13 MB (−3.128.055 B, 12/12 pri 504,67 MiB RAM), 8zC Arena za −2,26 MB, 8zC-C V2.73.2 za −1,69 MB.",
          detail_en: "8zC-DNA Mode::E47SRELR beats it by −3.13 MB (−3,128,055 B, 12/12 at 504.67 MiB RAM), 8zC Arena by −2.26 MB, and 8zC-C V2.73.2 by −1.69 MB.",
        },
        {
          id: "7z-ppmd-sil",
          name: "7z PPMd",
          group: "ext",
          bytes: 47136992,
          bpb: 1.77927,
          encMbps: 211.94 / 25.4,
          decMbps: 211.94 / 26.82,
          ramMiB: 256,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (+ 8z-Pre MDL)",
          ip_en: "External public reference (+ 8z-Pre MDL)",
          detail_sl: "7,90 MB/s dekodiranje, 256 MiB RAM.",
          detail_en: "7.90 MB/s decode, 256 MiB RAM.",
        },
        {
          id: "xz-9e-sil",
          name: "xz -9e",
          group: "ext",
          bytes: 47686540,
          bpb: 1.800014,
          encMbps: 211.94 / 112.24,
          decMbps: 211.94 / 4.23,
          ramMiB: 674,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (LZMA2)",
          ip_en: "External public reference (LZMA2)",
          detail_sl: "50,1 MB/s dekodiranje, 674 MiB RAM.",
          detail_en: "50.1 MB/s decode, 674 MiB RAM.",
        },
        {
          id: "brotli-11-sil",
          name: "brotli -q11",
          group: "ext",
          bytes: 49483873,
          bpb: 1.867857,
          encMbps: 211.94 / 396.67,
          decMbps: 211.94 / 2.25,
          ramMiB: 256,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (Brotli)",
          ip_en: "External public reference (Brotli)",
          detail_sl: "94,2 MB/s dekodiranje, 256 MiB RAM.",
          detail_en: "94.2 MB/s decode, 256 MiB RAM.",
        },
        {
          id: "zstd-22-sil",
          name: "zstd -22",
          group: "ext",
          bytes: 51839317,
          bpb: 1.956767,
          encMbps: 211.94 / 190.4,
          decMbps: 211.94 / 2.13,
          ramMiB: 128,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (Zstandard)",
          ip_en: "External public reference (Zstandard)",
          detail_sl: "99,5 MB/s dekodiranje, 128 MiB RAM.",
          detail_en: "99.5 MB/s decode, 128 MiB RAM.",
        },
        {
          id: "zip-9-sil",
          name: "zip -9",
          group: "ext",
          bytes: 68255753,
          bpb: 2.576435,
          encMbps: 211.94 / 15.05,
          decMbps: 211.94 / 2.02,
          ramMiB: 4,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (Deflate)",
          ip_en: "External public reference (Deflate)",
          detail_sl: "104,9 MB/s dekodiranje, ~4 MiB RAM.",
          detail_en: "104.9 MB/s decode, ~4 MiB RAM.",
        },
      ],
    },
    silesia6: {
      id: "silesia6",
      label_sl: "Silesia 6/6 · DNA E40F (136,4 MB)",
      label_en: "Silesia 6/6 · DNA E40F (136.4 MB)",
      rawBytes: 136446251,
      note_sl:
        "6-datotečni podnabor Silesia (strogo ločen od 12/12!) za hitro primerjavo samorastočega 0-Float 0 B kodeka 8zC-DNA Mode::E40F (24.629.815 B, −43.009 B pod E39IND22, 8zNAS CERTIFIED PASS 2026-12-25).",
      note_en:
        "6-file Silesia subset (kept strictly separate from 12/12!) for tracking the self-growing 0-Float 0 B codec 8zC-DNA Mode::E40F (24,629,815 B, −43,009 B below E39IND22, 8zNAS CERTIFIED PASS 2026-12-25).",
      entries: [
        {
          id: "dna-e40f-6",
          name: "8zC-DNA Mode::E40F (6/6)",
          group: "clean",
          bytes: 24629815,
          bpb: 1.444029,
          encMbps: null,
          decMbps: 136.45 / 2825.09,
          ramMiB: 501.25,
          verify: "8zNAS CERTIFIED PASS (2026-12-25 · 6/6)",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 0 B uteži",
          ip_en: "100% Clean-Room Rust · 0-Float · 0 B weights",
          detail_sl: "−43.009 B pod E39IND22, −47.166 B pod E38IND21, MaxRSS 501,25 MiB (−7,05 MiB manj RAM od E39IND22), 0 FP opkodov, 6/6 CMP=PASS.",
          detail_en: "−43,009 B below E39IND22, −47,166 B below E38IND21, MaxRSS 501.25 MiB (−7.05 MiB less RAM than E39IND22), 0 FP opcodes, 6/6 CMP=PASS.",
        },
        {
          id: "dna-e39ind22",
          name: "8zC-DNA Mode::E39IND22",
          group: "clean",
          bytes: 24672824,
          bpb: 1.446551,
          encMbps: null,
          decMbps: null,
          ramMiB: 508.3,
          verify: "8zNAS CERTIFIED PASS (2026-12-25 · 6/6)",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 0 B uteži",
          ip_en: "100% Clean-Room Rust · 0-Float · 0 B weights",
          detail_sl: "6/6 zmag, −4.157 B pod E38IND21, MaxRSS 508,30 MiB, 0 FP opkodov, 6/6 CMP=PASS.",
          detail_en: "6/6 wins, −4,157 B below E38IND21, MaxRSS 508.30 MiB, 0 FP opcodes, 6/6 CMP=PASS.",
        },
        {
          id: "dna-e38ind21",
          name: "8zC-DNA Mode::E38IND21",
          group: "clean",
          bytes: 24676981,
          bpb: 1.446795,
          encMbps: null,
          decMbps: null,
          ramMiB: 508,
          verify: "6/6 CMP + SHA-256 PASS",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 0 B uteži",
          ip_en: "100% Clean-Room Rust · 0-Float · 0 B weights",
          detail_sl: "Predhodni certificirani korak pred E39IND22.",
          detail_en: "Prior certified milestone before E39IND22.",
        },
      ],
    },
    pdf: {
      id: "pdf",
      label_sl: "PDF (UL FRI 2,02 MB)",
      label_en: "PDF (UL FRI 2.02 MB)",
      rawBytes: 2024096,
      note_sl:
        "UL FRI Tehnični pregled PDF (2.024.096 B). CleanPDF v11 (čisti Rust, 0 floatov, 0 C FFI) lupi Flate + JPEG DCT + TrueType/OpenType pisave, v11.2 pa deluje kot 263 KB WASM neposredno v brskalniku.",
      note_en:
        "UL FRI Technical Brief PDF (2,024,096 B). CleanPDF v11 (pure Rust, 0 floats, 0 C FFI) peels Flate + JPEG DCT + TrueType/OpenType fonts, and v11.2 ships as a 263 KB WASM directly in the browser.",
      entries: [
        {
          id: "cleanpdf-v11",
          name: "8zC-PDF CleanPDF v11 (CLI)",
          group: "clean",
          bytes: 916318,
          bpb: 3.621638,
          encMbps: 2.024 / 387.84,
          decMbps: 2.024 / 111.48,
          ramMiB: 256,
          verify: "8zNAS CERTIFIED PASS (4/5 CLI)",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 0 C FFI",
          ip_en: "100% Clean-Room Rust · 0-Float · 0 C FFI",
          detail_sl: "−54,73 % na UL FRI PDF (−681 KB pod zpaq -m5 in −695 KB pod zstd -19 / xz -9e).",
          detail_en: "−54.73% on UL FRI PDF (−681 KB below zpaq -m5 and −695 KB below zstd -19 / xz -9e).",
        },
        {
          id: "cleanpdf-v112-wasm",
          name: "8zC-PDF v11.2 (263 KB WASM)",
          group: "clean",
          bytes: 1047791,
          bpb: 4.14127,
          encMbps: 2.024 / 22.41,
          decMbps: 2.024 / 9.05,
          ramMiB: 64,
          verify: "5/5 PDF SHA-256 == PASS (x86_64==wasm32)",
          ip_sl: "100 % Clean-Room Rust WASM · 0-Float · 263 KB binarka",
          ip_en: "100% Clean-Room Rust WASM · 0-Float · 263 KB binary",
          detail_sl: "−48,23 % v brskalniku (enc 22,4 s / dec 9,05 s, le ~64 MiB RAM), 17× hitrejša obnova od paq8px -5.",
          detail_en: "−48.23% in browser (enc 22.4 s / dec 9.05 s, ~64 MiB RAM), 66× faster decode than paq8px -5.",
        },
        {
          id: "paq8px-5-pdf",
          name: "paq8px v217 -5",
          group: "ext",
          bytes: 742768,
          bpb: 2.935703,
          encMbps: 2.024 / 600,
          decMbps: 2.024 / 600,
          ramMiB: 1260,
          verify: "Public SOTA Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (PAQ8PX -5)",
          ip_en: "External public reference (PAQ8PX -5)",
          detail_sl: "−63,3 %, vendar porabi ~1,23 GB RAM in ~10+ min za 2 MB PDF.",
          detail_en: "−63.3%, but uses ~1.23 GB RAM and ~10+ min on a 2 MB PDF.",
        },
        {
          id: "zpaq-m5-pdf",
          name: "zpaq -m5",
          group: "ext",
          bytes: 1597736,
          bpb: 6.314863,
          encMbps: null,
          decMbps: null,
          ramMiB: 880,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca",
          ip_en: "External public reference",
          detail_sl: "Brez strukturnega lupljenja PDF tokov (−21,1 %).",
          detail_en: "Without structural PDF container peeling (−21.1%).",
        },
        {
          id: "zstd-19-pdf",
          name: "zstd -19",
          group: "ext",
          bytes: 1611617,
          bpb: 6.369726,
          encMbps: null,
          decMbps: 120,
          ramMiB: 128,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (Zstandard)",
          ip_en: "External public reference (Zstandard)",
          detail_sl: "Hiter splošni kodek, a ne vidi znotraj Flate/JPEG/TTF tokov PDF (−20,4 %).",
          detail_en: "Fast general codec, but cannot see inside PDF Flate/JPEG/TTF streams (−20.4%).",
        },
        {
          id: "xz-9e-pdf",
          name: "xz -9e",
          group: "ext",
          bytes: 1613236,
          bpb: 6.376125,
          encMbps: null,
          decMbps: 40,
          ramMiB: 674,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (LZMA2)",
          ip_en: "External public reference (LZMA2)",
          detail_sl: "−20,3 % na UL FRI PDF.",
          detail_en: "−20.3% on UL FRI PDF.",
        },
        {
          id: "gzip-9-pdf",
          name: "gzip -9",
          group: "ext",
          bytes: 1634056,
          bpb: 6.458413,
          encMbps: null,
          decMbps: 180,
          ramMiB: 4,
          verify: "Public Ref · SHA-256 PASS",
          ip_sl: "Zunanja javna referenca (Deflate)",
          ip_en: "External public reference (Deflate)",
          detail_sl: "−19,3 % na UL FRI PDF.",
          detail_en: "−19.3% on UL FRI PDF.",
        },
      ],
    },
    cold8zcc: {
      id: "cold8zcc",
      label_sl: "Cold Storage .8zcc (52,3 MiB)",
      label_en: "Cold Storage .8zcc (52.3 MiB)",
      rawBytes: 54843615,
      note_sl:
        "5-Gen Cohort (240 datotek, 54.843.615 B). Trije strogo ločeni načini .8zcc (8zNAS WAVE13–16 CERTIFIED PASS, 0-Float): največja gostota solid-max (71,73×) proti naključnemu dostopu 32 ms RA (38,62×).",
      note_en:
        "5-Gen Cohort (240 files, 54,843,615 B). Three strictly separated .8zcc modes (8zNAS WAVE13–16 CERTIFIED PASS, 0-Float): max-density solid-max (71.73×) vs. 32 ms single-file random access (38.62×).",
      entries: [
        {
          id: "8zcc-solid-max",
          name: "8zC .8zcc solid-max (dna-e19 8T)",
          group: "clean",
          bytes: 764619,
          bpb: 0.111535,
          encMbps: null,
          decMbps: null,
          ramMiB: 506.7,
          verify: "8zNAS CERTIFIED PASS · brez RA",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 71,73×",
          ip_en: "100% Clean-Room Rust · 0-Float · 71.73×",
          detail_sl: "−42,88 % pod solid tar.xz -9e (1.338.668 B), brez posameznega naključnega dostopa (RA), Peak RSS 506,7 MiB.",
          detail_en: "−42.88% below solid tar.xz -9e (1,338,668 B), no single-file random access (RA), Peak RSS 506.7 MiB.",
        },
        {
          id: "8zcc-ra-e19",
          name: "8zC .8zcc random-access (dna-e19 8T)",
          group: "clean",
          bytes: 1057417,
          bpb: 0.154245,
          encMbps: null,
          decMbps: 54.84 / 1.662,
          ramMiB: 2348.7,
          verify: "8zNAS CERTIFIED PASS · 1.662 ms RA",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 51,87×",
          ip_en: "100% Clean-Room Rust · 0-Float · 51.87×",
          detail_sl: "−21,01 % pod solid tar.xz -9e ob podpori posameznega izvleka datoteke v 1.662 ms.",
          detail_en: "−21.01% below solid tar.xz -9e while supporting single-file random access in 1,662 ms.",
        },
        {
          id: "8zcc-ra-asym-32ms",
          name: "8zC .8zcc random-access (asym 12T · 32 ms)",
          group: "clean",
          bytes: 1420264,
          bpb: 0.207173,
          encMbps: 54.84 / 17.084,
          decMbps: 54.84 / 0.032,
          ramMiB: 278.6,
          verify: "8zNAS CERTIFIED PASS · 32 ms RA",
          ip_sl: "100 % Clean-Room Rust · 0-Float · 38,62× · 278,6 MiB RSS",
          ip_en: "100% Clean-Room Rust · 0-Float · 38.62× · 278.6 MiB RSS",
          detail_sl: "Izvlek posamezne datoteke v 32 ms (7,47× hitrejši prirastni append v 2.286 ms); +6,10 % nad ne-RA solid tar.xz, a 4,66× manjši od 5× tar.xz.",
          detail_en: "32 ms single-file random extract (7.47× faster incremental append in 2,286 ms); +6.10% above non-RA solid tar.xz, yet 4.66× smaller than 5× tar.xz.",
        },
        {
          id: "solid-tar-xz",
          name: "solid tar.xz -9e",
          group: "ext",
          bytes: 1338668,
          bpb: 0.195271,
          encMbps: null,
          decMbps: null,
          ramMiB: 674,
          verify: "Public Ref · brez RA",
          ip_sl: "Zunanja javna referenca (solid, brez RA)",
          ip_en: "External public reference (solid, no RA)",
          detail_sl: "40,97× razmerje, zahteva zaporedno branje celega arhiva brez naključnega dostopa.",
          detail_en: "40.97× ratio, requires sequential scan of the entire archive without random access.",
        },
        {
          id: "5x-tar-xz",
          name: "5× tar.xz -9e (per-gen)",
          group: "ext",
          bytes: 6617548,
          bpb: 0.965297,
          encMbps: null,
          decMbps: null,
          ramMiB: 674,
          verify: "Public Ref · per-gen",
          ip_sl: "Zunanja javna referenca (5 ločenih arhivov)",
          ip_en: "External public reference (5 separate archives)",
          detail_sl: "8,29× skupno razmerje pri ločenem arhiviranju generacij.",
          detail_en: "8.29× combined ratio when archiving generations separately.",
        },
      ],
    },
    multiformat33: {
      id: "multiformat33",
      label_sl: "33 Datotek (15,1 MB) & 8zC-ELF",
      label_en: "33 Files (15.1 MB) & 8zC-ELF",
      rawBytes: 15103702,
      note_sl:
        "33-datotečni večformatni korpus (6 družin: ELF, PE64, WASM, CSV/JSONL, WAV, BMP/F32 · 15.103.702 B, 0 B razlike CLI == WASM). Ločeni binarni pakirnik 8zC-ELF dosega 308.374 B (−6.606 B pod UPX, 27/27 PASS).",
      note_en:
        "33-file multi-format corpus (6 families: ELF, PE64, WASM, CSV/JSONL, WAV, BMP/F32 · 15,103,702 B, 0 B CLI == WASM delta). Separate 8zC-ELF binary packer reaches 308,374 B (−6,606 B vs UPX, 27/27 PASS).",
      entries: [
        {
          id: "8zc-v190-cohort",
          name: "8zC v1.9.0 Ultra (.8zcc)",
          group: "clean",
          bytes: 1679375,
          bpb: 0.889517,
          encMbps: null,
          decMbps: 15.1037 / 2.17,
          ramMiB: 215,
          verify: "33/33 O(1) SHA-256 PASS · CLI==WASM",
          ip_sl: "100 % Clean-Room Rust · 0-Float · Kohortni DAG",
          ip_en: "100% Clean-Room Rust · 0-Float · Cohort DAG",
          detail_sl: "1.679.375 B (8,99×), celotna obnova v 2,17 s (6,96 MB/s), 15/33 zmag/izenačenj proti paq8px v217 -8.",
          detail_en: "1,679,375 B (8.99×), full restore in 2.17 s (6.96 MB/s), 15/33 wins/ties vs paq8px v217 -8.",
        },
        {
          id: "8zc-v190-ultra",
          name: "8zC v1.9.0 Ultra (.8zc)",
          group: "clean",
          bytes: 1698885,
          bpb: 0.899851,
          encMbps: null,
          decMbps: 15.1037 / 2.43,
          ramMiB: 215,
          verify: "33/33 SHA-256 PASS · 0-Float",
          ip_sl: "100 % Clean-Room Rust · 0-Float · posamični arhivi",
          ip_en: "100% Clean-Room Rust · 0-Float · individual archives",
          detail_sl: "−74,47 % proti ZIP in −59,29 % proti 7-Zip LZMA Ultra (33/33 zmag).",
          detail_en: "−74.47% vs ZIP and −59.29% vs 7-Zip LZMA Ultra (33/33 wins).",
        },
        {
          id: "8zc-v15-max",
          name: "8zC v1.5 Max (.8zc)",
          group: "clean",
          bytes: 2019500,
          bpb: 1.069671,
          encMbps: null,
          decMbps: 15.1037 / 1.15,
          ramMiB: 128,
          verify: "33/33 SHA-256 PASS · 0-Float",
          ip_sl: "100 % Clean-Room Rust · 0-Float · Max profil",
          ip_en: "100% Clean-Room Rust · 0-Float · Max profile",
          detail_sl: "13,1 MB/s obnova, 128 MiB RAM.",
          detail_en: "13.1 MB/s decode, 128 MiB RAM.",
        },
        {
          id: "8zc-fast-33",
          name: "8zC Fast (.8zc)",
          group: "clean",
          bytes: 2166820,
          bpb: 1.147703,
          encMbps: null,
          decMbps: 15.1037 / 0.53,
          ramMiB: 64,
          verify: "33/33 SHA-256 PASS · 0-Float",
          ip_sl: "100 % Clean-Room Rust · 0-Float · Hitro (Fast)",
          ip_en: "100% Clean-Room Rust · 0-Float · Fast profile",
          detail_sl: "Celotna obnova vseh 33 datotek v 0,53 s (28,5 MB/s) in še vedno −48,1 % pod 7-Zip LZMA!",
          detail_en: "Full restore of all 33 files in 0.53 s (28.5 MB/s) while still −48.1% below 7-Zip LZMA!",
        },
        {
          id: "7z-bcj2-33",
          name: "7-Zip BCJ2 (-mx=9)",
          group: "ext",
          bytes: 3959644,
          bpb: 2.097317,
          encMbps: null,
          decMbps: 35,
          ramMiB: 512,
          verify: "Public Ref · 33/33 PASS",
          ip_sl: "Zunanja javna referenca (7-Zip BCJ2)",
          ip_en: "External public reference (7-Zip BCJ2)",
          detail_sl: "8zC v1.9.0 Ultra ga premaga za −57,09 % (33/33 zmag).",
          detail_en: "8zC v1.9.0 Ultra beats it by −57.09% (33/33 wins).",
        },
        {
          id: "7z-lzma-33",
          name: "7-Zip LZMA (-mx=9)",
          group: "ext",
          bytes: 4172680,
          bpb: 2.21015,
          encMbps: null,
          decMbps: 35,
          ramMiB: 512,
          verify: "Public Ref · 33/33 PASS",
          ip_sl: "Zunanja javna referenca (7-Zip LZMA)",
          ip_en: "External public reference (7-Zip LZMA)",
          detail_sl: "8zC v1.9.0 Ultra ga premaga za −59,29 % (33/33 zmag).",
          detail_en: "8zC v1.9.0 Ultra beats it by −59.29% (33/33 wins).",
        },
        {
          id: "zip-direct-33",
          name: "Direct ZIP (-9)",
          group: "ext",
          bytes: 6653404,
          bpb: 3.524145,
          encMbps: null,
          decMbps: 160,
          ramMiB: 4,
          verify: "Public Ref · 33/33 PASS",
          ip_sl: "Zunanja javna referenca (Deflate)",
          ip_en: "External public reference (Deflate)",
          detail_sl: "8zC v1.9.0 Ultra ga premaga za −74,47 % (33/33 zmag).",
          detail_en: "8zC v1.9.0 Ultra beats it by −74.47% (33/33 wins).",
        },
      ],
    },
  };

  const state = {
    corpusId: "enwik8",
    xAxis: "ramMiB", // 'ramMiB' | 'decMbps' | 'encMbps'
    yMetric: "bpb", // 'bpb' | 'ratio'
    groups: { clean: true, ai: true, ext: true },
    maxRamMiB: 32768,
    workloadMB: 1000,
    selectedId: "o125-r177",
  };

  const lang = () => (root.dataset.language === "en" ? "en" : "sl");
  const tr = (sl, en) => (lang() === "en" ? en : sl);
  const fmtInt = (n) => Math.round(n).toLocaleString(lang() === "en" ? "en-US" : "sl-SI");
  const fmtDec = (n, digits = 2) => {
    const s = Number(n).toFixed(digits);
    return lang() === "en" ? s : s.replace(".", ",");
  };

  function fmtSizeMB(mb) {
    if (mb >= 1024) return fmtDec(mb / 1024, 2) + " GiB";
    if (mb >= 10) return fmtDec(mb, 1) + " MB";
    return fmtDec(mb, 2) + " MB";
  }

  function fmtRam(mib) {
    if (mib == null) return "—";
    if (mib >= 1024) return fmtDec(mib / 1024, 2) + " GiB";
    return fmtDec(mib, mib < 10 ? 0 : 0) + " MiB";
  }

  function fmtSpeed(mbps) {
    if (mbps == null) return "—";
    if (mbps >= 10) return fmtDec(mbps, 1) + " MB/s";
    if (mbps >= 0.1) return fmtDec(mbps, 2) + " MB/s";
    return fmtDec(mbps * 1024, 1) + " KB/s";
  }

  function fmtTimeSec(sec) {
    if (!Number.isFinite(sec) || sec <= 0) return "—";
    if (sec < 1) return Math.max(1, Math.round(sec * 1000)) + " ms";
    if (sec < 60) return fmtDec(sec, 1) + " s";
    if (sec < 3600) return fmtDec(sec / 60, 1) + " min";
    return fmtDec(sec / 3600, 1) + " h";
  }

  function getFilteredEntries() {
    const corpus = CORPORA[state.corpusId];
    return corpus.entries.filter((e) => {
      if (!state.groups[e.group]) return false;
      if (state.maxRamMiB < 32768 && e.ramMiB != null && e.ramMiB > state.maxRamMiB) return false;
      return true;
    });
  }

  function computeParetoIds(entries, xAxis) {
    const plotted = entries.filter((e) => typeof e[xAxis] === "number" && e[xAxis] > 0);
    const higherXBetter = xAxis === "decMbps" || xAxis === "encMbps";
    const pareto = new Set();
    for (const a of plotted) {
      let dominated = false;
      for (const b of plotted) {
        if (a === b) continue;
        const bBetterOrEqY = b.bpb <= a.bpb;
        const bBetterOrEqX = higherXBetter ? b[xAxis] >= a[xAxis] : b[xAxis] <= a[xAxis];
        const strictlyBetter = b.bpb < a.bpb || (higherXBetter ? b[xAxis] > a[xAxis] : b[xAxis] < a[xAxis]);
        if (bBetterOrEqY && bBetterOrEqX && strictlyBetter) {
          dominated = true;
          break;
        }
      }
      if (!dominated) pareto.add(a.id);
    }
    return pareto;
  }

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function buildShell() {
    mount.textContent = "";
    const wrap = document.createElement("div");
    wrap.className = "pareto-shell";

    // Corpus Tabs
    const tabRow = document.createElement("div");
    tabRow.className = "pareto-tabs";
    tabRow.setAttribute("role", "tablist");
    tabRow.setAttribute("aria-label", tr("Izberi korpus za R4 Pareto analizo", "Select benchmark corpus for R4 Pareto analysis"));
    for (const c of Object.values(CORPORA)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pareto-tab";
      btn.dataset.corpus = c.id;
      btn.setAttribute("role", "tab");
      btn.addEventListener("click", () => {
        state.corpusId = c.id;
        const first = CORPORA[c.id].entries[0];
        state.selectedId = first ? first.id : null;
        render();
      });
      tabRow.appendChild(btn);
    }
    wrap.appendChild(tabRow);

    // Controls Grid
    const controls = document.createElement("div");
    controls.className = "pareto-controls";

    // X-Axis + Y-Metric
    const axisGroup = document.createElement("div");
    axisGroup.className = "pareto-ctrl-box";
    const axisLabel = document.createElement("span");
    axisLabel.className = "pareto-ctrl-label";
    axisLabel.id = "pareto-xaxis-label";
    axisGroup.appendChild(axisLabel);

    const axisBtns = document.createElement("div");
    axisBtns.className = "pareto-pill-row";
    for (const axis of [
      { id: "ramMiB", sl: "Vrh RAM (MiB · log)", en: "Peak RAM (MiB · log)" },
      { id: "decMbps", sl: "Hitrost dekoda (MB/s · log)", en: "Decode speed (MB/s · log)" },
      { id: "encMbps", sl: "Hitrost stiska (MB/s · log)", en: "Encode speed (MB/s · log)" },
    ]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pareto-pill-btn";
      b.dataset.xaxis = axis.id;
      b.dataset.sl = axis.sl;
      b.dataset.en = axis.en;
      b.addEventListener("click", () => {
        state.xAxis = axis.id;
        render();
      });
      axisBtns.appendChild(b);
    }
    axisGroup.appendChild(axisBtns);
    controls.appendChild(axisGroup);

    // Category Checkboxes
    const catGroup = document.createElement("div");
    catGroup.className = "pareto-ctrl-box";
    const catLabel = document.createElement("span");
    catLabel.className = "pareto-ctrl-label";
    catLabel.id = "pareto-cat-label";
    catGroup.appendChild(catLabel);

    const catRow = document.createElement("div");
    catRow.className = "pareto-check-row";
    for (const g of [
      { id: "clean", cls: "dot-clean", sl: "8zC Clean-Room (0-Float)", en: "8zC Clean-Room (0-Float)" },
      { id: "ai", cls: "dot-ai", sl: "8zC AI / Hibrid / GPL-3.0", en: "8zC AI / Hybrid / GPL-3.0" },
      { id: "ext", cls: "dot-ext", sl: "Javne reference SOTA", en: "External Public SOTA" },
    ]) {
      const lbl = document.createElement("label");
      lbl.className = "pareto-check";
      const inp = document.createElement("input");
      inp.type = "checkbox";
      inp.checked = true;
      inp.dataset.group = g.id;
      inp.addEventListener("change", () => {
        state.groups[g.id] = inp.checked;
        render();
      });
      const dot = document.createElement("span");
      dot.className = "pareto-dot " + g.cls;
      dot.setAttribute("aria-hidden", "true");
      const txt = document.createElement("span");
      txt.dataset.groupText = g.id;
      txt.dataset.sl = g.sl;
      txt.dataset.en = g.en;
      lbl.appendChild(inp);
      lbl.appendChild(dot);
      lbl.appendChild(txt);
      catRow.appendChild(lbl);
    }
    catGroup.appendChild(catRow);
    controls.appendChild(catGroup);

    // Budget / Workload Calculator Inputs
    const calcGroup = document.createElement("div");
    calcGroup.className = "pareto-ctrl-box pareto-calc-box";
    const calcLabel = document.createElement("span");
    calcLabel.className = "pareto-ctrl-label";
    calcLabel.id = "pareto-calc-label";
    calcGroup.appendChild(calcLabel);

    const calcRow = document.createElement("div");
    calcRow.className = "pareto-inputs-row";

    const ramWrap = document.createElement("label");
    ramWrap.className = "pareto-field";
    const ramSpan = document.createElement("span");
    ramSpan.id = "pareto-ram-label";
    const ramSel = document.createElement("select");
    ramSel.id = "pareto-ram-select";
    for (const opt of [
      { v: 32768, sl: "Brez omejitve (<= 32 GiB)", en: "No cap (<= 32 GiB)" },
      { v: 5120, sl: "<= 5 GiB (prenosnik / strežnik)", en: "<= 5 GiB (laptop / server)" },
      { v: 2048, sl: "<= 2 GiB (zmerno)", en: "<= 2 GiB (moderate)" },
      { v: 600, sl: "<= 600 MiB (nizki RAM / DNA)", en: "<= 600 MiB (low RAM / DNA)" },
      { v: 256, sl: "<= 256 MiB (WASM / robna naprava)", en: "<= 256 MiB (WASM / edge)" },
    ]) {
      const o = document.createElement("option");
      o.value = String(opt.v);
      o.dataset.sl = opt.sl;
      o.dataset.en = opt.en;
      ramSel.appendChild(o);
    }
    ramSel.addEventListener("change", () => {
      state.maxRamMiB = Number(ramSel.value);
      render();
    });
    ramWrap.appendChild(ramSpan);
    ramWrap.appendChild(ramSel);
    calcRow.appendChild(ramWrap);

    const sizeWrap = document.createElement("label");
    sizeWrap.className = "pareto-field";
    const sizeSpan = document.createElement("span");
    sizeSpan.id = "pareto-size-label";
    const sizeSel = document.createElement("select");
    sizeSel.id = "pareto-size-select";
    for (const mb of [10, 100, 1000, 10000, 100000]) {
      const o = document.createElement("option");
      o.value = String(mb);
      o.textContent = mb >= 1000 ? `${mb / 1000} GB` : `${mb} MB`;
      if (mb === 1000) o.selected = true;
      sizeSel.appendChild(o);
    }
    sizeSel.addEventListener("change", () => {
      state.workloadMB = Number(sizeSel.value);
      render();
    });
    sizeWrap.appendChild(sizeSpan);
    sizeWrap.appendChild(sizeSel);
    calcRow.appendChild(sizeWrap);

    calcGroup.appendChild(calcRow);
    controls.appendChild(calcGroup);
    wrap.appendChild(controls);

    // Corpus honesty note
    const noteEl = document.createElement("p");
    noteEl.id = "pareto-corpus-note";
    noteEl.className = "pareto-note";
    wrap.appendChild(noteEl);

    // Winner KPI strip
    const kpiStrip = document.createElement("div");
    kpiStrip.id = "pareto-kpi-strip";
    kpiStrip.className = "pareto-kpi-strip";
    kpiStrip.setAttribute("aria-live", "polite");
    wrap.appendChild(kpiStrip);

    // Main visual grid: SVG chart + Inspector card
    const stage = document.createElement("div");
    stage.className = "pareto-stage";

    const chartCard = document.createElement("div");
    chartCard.className = "pareto-chart-card";
    const chartSvgWrap = document.createElement("div");
    chartSvgWrap.id = "pareto-svg-wrap";
    chartSvgWrap.className = "pareto-svg-wrap";
    chartCard.appendChild(chartSvgWrap);
    const unplottedEl = document.createElement("p");
    unplottedEl.id = "pareto-unplotted";
    unplottedEl.className = "pareto-unplotted";
    chartCard.appendChild(unplottedEl);
    stage.appendChild(chartCard);

    const inspector = document.createElement("aside");
    inspector.id = "pareto-inspector";
    inspector.className = "pareto-inspector";
    inspector.setAttribute("aria-live", "polite");
    stage.appendChild(inspector);
    wrap.appendChild(stage);

    // Synchronized data table
    const tableWrap = document.createElement("div");
    tableWrap.className = "pareto-table-wrap";
    const table = document.createElement("table");
    table.className = "pareto-table";
    const thead = document.createElement("thead");
    const trH = document.createElement("tr");
    for (const h of [
      { id: "pth-name", sl: "Kodek", en: "Codec" },
      { id: "pth-class", sl: "Razred", en: "Class" },
      { id: "pth-bytes", sl: "Velikost (B)", en: "Size (B)" },
      { id: "pth-bpb", sl: "bpb / razmerje", en: "bpb / ratio" },
      { id: "pth-dec", sl: "Dekod (MB/s)", en: "Decode (MB/s)" },
      { id: "pth-ram", sl: "Vrh RAM", en: "Peak RAM" },
      { id: "pth-proj", sl: "Projekcija", en: "Projected" },
      { id: "pth-ver", sl: "Verifikacija", en: "Verification" },
    ]) {
      const th = document.createElement("th");
      th.scope = "col";
      th.id = h.id;
      th.dataset.sl = h.sl;
      th.dataset.en = h.en;
      trH.appendChild(th);
    }
    thead.appendChild(trH);
    table.appendChild(thead);
    const tbody = document.createElement("tbody");
    tbody.id = "pareto-tbody";
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    wrap.appendChild(tableWrap);

    mount.appendChild(wrap);
  }

  function renderChart(entries, paretoIds) {
    const container = document.getElementById("pareto-svg-wrap");
    const unplottedEl = document.getElementById("pareto-unplotted");
    if (!container || !unplottedEl) return;
    container.textContent = "";

    const xKey = state.xAxis;
    const plotted = entries.filter((e) => typeof e[xKey] === "number" && e[xKey] > 0);
    const missing = entries.filter((e) => !(typeof e[xKey] === "number" && e[xKey] > 0));

    if (missing.length) {
      unplottedEl.textContent =
        tr(
          "Ni izrisano na tej osi (neizmerjena metrika, glej tabelo spodaj): ",
          "Not plotted on this axis (unmeasured metric, see table below): "
        ) + missing.map((m) => m.name).join(" · ");
      unplottedEl.hidden = false;
    } else {
      unplottedEl.textContent = "";
      unplottedEl.hidden = true;
    }

    const W = 680;
    const H = 370;
    const pad = { top: 26, right: 28, bottom: 52, left: 64 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const svg = svgEl("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "pareto-svg",
      role: "img",
      "aria-label": tr(
        "Interaktivni R4 Pareto graf: gostota stiskanja (bpb) proti hitrosti ali pomnilniku",
        "Interactive R4 Pareto chart: compression density (bpb) vs. speed or RAM"
      ),
    });

    if (!plotted.length) {
      const msg = svgEl("text", {
        x: W / 2,
        y: H / 2,
        "text-anchor": "middle",
        class: "pareto-empty-svg",
      });
      msg.textContent = tr(
        "Za izbrano os in filter ni izmerjenih točk — zamenjaj os (npr. Vrh RAM) ali filter.",
        "No measured points for this axis & filter — switch axis (e.g. Peak RAM) or filter."
      );
      svg.appendChild(msg);
      container.appendChild(svg);
      return;
    }

    const logVals = plotted.map((e) => Math.log10(e[xKey]));
    let minLx = Math.min(...logVals);
    let maxLx = Math.max(...logVals);
    if (maxLx - minLx < 0.6) {
      minLx -= 0.4;
      maxLx += 0.4;
    } else {
      const span = maxLx - minLx;
      minLx -= span * 0.1;
      maxLx += span * 0.12;
    }

    const bpbVals = plotted.map((e) => e.bpb);
    let minY = Math.min(...bpbVals);
    let maxY = Math.max(...bpbVals);
    if (maxY - minY < 0.15) {
      minY = Math.max(0, minY - 0.12);
      maxY += 0.12;
    } else {
      const ySpan = maxY - minY;
      minY = Math.max(0, minY - ySpan * 0.12);
      maxY += ySpan * 0.14;
    }

    const xToPx = (val) => pad.left + ((Math.log10(val) - minLx) / (maxLx - minLx)) * plotW;
    const yToPx = (bpb) => pad.top + ((bpb - minY) / (maxY - minY)) * plotH;

    // Gridlines Y (bpb: lower = better, closer to top!)
    for (let i = 0; i <= 5; i++) {
      const yv = minY + ((maxY - minY) * i) / 5;
      const py = yToPx(yv);
      svg.appendChild(svgEl("line", { x1: pad.left, y1: py, x2: W - pad.right, y2: py, class: "pareto-grid" }));
      const lbl = svgEl("text", { x: pad.left - 8, y: py + 4, "text-anchor": "end", class: "pareto-tick" });
      lbl.textContent = fmtDec(yv, 2);
      svg.appendChild(lbl);
    }

    // Gridlines X (powers of 10)
    const pMin = Math.ceil(minLx);
    const pMax = Math.floor(maxLx);
    const xTicks = [];
    for (let p = pMin; p <= pMax; p++) xTicks.push(Math.pow(10, p));
    if (xTicks.length < 3) {
      for (let i = 0; i <= 4; i++) xTicks.push(Math.pow(10, minLx + ((maxLx - minLx) * i) / 4));
    }
    for (const xv of xTicks) {
      const px = xToPx(xv);
      if (px < pad.left - 2 || px > W - pad.right + 2) continue;
      svg.appendChild(svgEl("line", { x1: px, y1: pad.top, x2: px, y2: H - pad.bottom, class: "pareto-grid" }));
      const lbl = svgEl("text", { x: px, y: H - pad.bottom + 18, "text-anchor": "middle", class: "pareto-tick" });
      lbl.textContent = xKey === "ramMiB" ? fmtRam(xv) : fmtSpeed(xv);
      svg.appendChild(lbl);
    }

    // Axes lines
    svg.appendChild(svgEl("line", { x1: pad.left, y1: pad.top, x2: pad.left, y2: H - pad.bottom, class: "pareto-axis" }));
    svg.appendChild(svgEl("line", { x1: pad.left, y1: H - pad.bottom, x2: W - pad.right, y2: H - pad.bottom, class: "pareto-axis" }));

    // Axis titles
    const yTitle = svgEl("text", {
      x: 16,
      y: pad.top + plotH / 2,
      transform: `rotate(-90 16 ${pad.top + plotH / 2})`,
      "text-anchor": "middle",
      class: "pareto-axis-title",
    });
    yTitle.textContent = tr("bpb (nižje = bolje ↑)", "bpb (lower = better ↑)");
    svg.appendChild(yTitle);

    const xTitle = svgEl("text", {
      x: pad.left + plotW / 2,
      y: H - 10,
      "text-anchor": "middle",
      class: "pareto-axis-title",
    });
    xTitle.textContent =
      xKey === "ramMiB"
        ? tr("Vrh RAM (MiB, log · levo = manj RAM ←)", "Peak RAM (MiB, log · left = less RAM ←)")
        : xKey === "decMbps"
        ? tr("Hitrost dekodiranja (MB/s, log · desno = hitreje →)", "Decode speed (MB/s, log · right = faster →)")
        : tr("Hitrost stiskanja (MB/s, log · desno = hitreje →)", "Encode speed (MB/s, log · right = faster →)");
    svg.appendChild(xTitle);

    // Pareto frontier polyline
    const frontierPts = plotted
      .filter((e) => paretoIds.has(e.id))
      .sort((a, b) => a[xKey] - b[xKey]);
    if (frontierPts.length >= 2) {
      const ptsStr = frontierPts.map((p) => `${xToPx(p[xKey]).toFixed(1)},${yToPx(p.bpb).toFixed(1)}`).join(" ");
      svg.appendChild(svgEl("polyline", { points: ptsStr, class: "pareto-frontier-line", fill: "none" }));
    }

    // Plot points
    for (const e of plotted) {
      const cx = xToPx(e[xKey]);
      const cy = yToPx(e.bpb);
      const isPareto = paretoIds.has(e.id);
      const isSelected = e.id === state.selectedId;

      const g = svgEl("g", {
        class: `pareto-point group-${e.group}` + (isPareto ? " is-pareto" : "") + (isSelected ? " is-selected" : ""),
        tabindex: "0",
        role: "button",
        "aria-label": `${e.name}: ${fmtDec(e.bpb, 4)} bpb, ${xKey === "ramMiB" ? fmtRam(e.ramMiB) : fmtSpeed(e[xKey])}`,
      });

      if (isPareto) {
        g.appendChild(svgEl("circle", { cx, cy, r: isSelected ? 12 : 9.5, class: "pareto-halo" }));
      }
      if (e.group === "clean") {
        // Diamond for 8zC Clean-Room 0-Float
        const r = isSelected ? 7.5 : 6;
        g.appendChild(
          svgEl("polygon", {
            points: `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`,
            class: "pareto-marker",
          })
        );
      } else if (e.group === "ai") {
        // Square for 8zC AI / Hybrid / GPL-3.0
        const r = isSelected ? 6.5 : 5;
        g.appendChild(svgEl("rect", { x: cx - r, y: cy - r, width: r * 2, height: r * 2, rx: 1.5, class: "pareto-marker" }));
      } else {
        // Circle for External Public SOTA
        g.appendChild(svgEl("circle", { cx, cy, r: isSelected ? 6.5 : 5, class: "pareto-marker" }));
      }

      // Concise label for Pareto or selected point
      if (isPareto || isSelected || plotted.length <= 7) {
        const rightSide = cx < W - pad.right - 125;
        const lbl = svgEl("text", {
          x: rightSide ? cx + 10 : cx - 10,
          y: cy + 4,
          "text-anchor": rightSide ? "start" : "end",
          class: "pareto-pt-label" + (isSelected ? " is-selected" : ""),
        });
        lbl.textContent = e.name;
        g.appendChild(lbl);
      }

      const selectThis = () => {
        state.selectedId = e.id;
        render();
      };
      g.addEventListener("click", selectThis);
      g.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          selectThis();
        }
      });

      svg.appendChild(g);
    }

    container.appendChild(svg);
  }

  function renderInspector(corpus, entries, paretoIds) {
    const box = document.getElementById("pareto-inspector");
    if (!box) return;
    box.textContent = "";

    let item = entries.find((e) => e.id === state.selectedId) || entries[0];
    if (item && state.selectedId !== item.id) state.selectedId = item.id;

    if (!item) {
      const p = document.createElement("p");
      p.textContent = tr("Noben kodek ne ustreza izbranim filtrom.", "No codec matches the active filters.");
      box.appendChild(p);
      return;
    }

    const head = document.createElement("div");
    head.className = "insp-head";
    const badge = document.createElement("span");
    badge.className = "pareto-class-pill class-" + item.group;
    badge.textContent =
      item.group === "clean"
        ? tr("8zC Clean-Room (0-Float)", "8zC Clean-Room (0-Float)")
        : item.group === "ai"
        ? tr("8zC AI / Hibrid / GPL-3.0", "8zC AI / Hybrid / GPL-3.0")
        : tr("Javna referenca SOTA", "External Public SOTA");
    head.appendChild(badge);
    if (paretoIds.has(item.id)) {
      const star = document.createElement("span");
      star.className = "pareto-star-pill";
      star.textContent = tr("★ Na Pareto meji", "★ Pareto Optimal");
      head.appendChild(star);
    }
    box.appendChild(head);

    const title = document.createElement("h3");
    title.className = "insp-title";
    title.textContent = item.name;
    box.appendChild(title);

    const ip = document.createElement("p");
    ip.className = "insp-ip";
    ip.textContent = lang() === "en" ? item.ip_en : item.ip_sl;
    box.appendChild(ip);

    const ratio = corpus.rawBytes / item.bytes;
    const projOutMB = state.workloadMB * (item.bpb / 8);
    const projSavedMB = state.workloadMB - projOutMB;
    const projDecSec = item.decMbps ? state.workloadMB / item.decMbps : null;

    const dl = document.createElement("dl");
    dl.className = "insp-metrics";
    const addMetric = (k, v) => {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = v;
      dl.appendChild(dt);
      dl.appendChild(dd);
    };
    addMetric(tr("Velikost na korpusu", "Corpus archive size"), `${fmtInt(item.bytes)} B`);
    addMetric(tr("Gostota / razmerje", "Density / ratio"), `${fmtDec(item.bpb, 4)} bpb · ${fmtDec(ratio, 2)}×`);
    addMetric(tr("Vrh pomnilnika RAM", "Peak RAM"), fmtRam(item.ramMiB));
    addMetric(tr("Hitrost dekodiranja", "Decode speed"), fmtSpeed(item.decMbps));
    addMetric(tr("Hitrost stiskanja", "Encode speed"), fmtSpeed(item.encMbps));
    addMetric(
      tr(`Projekcija za ${state.workloadMB >= 1000 ? state.workloadMB / 1000 + " GB" : state.workloadMB + " MB"}`, `Projected for ${state.workloadMB >= 1000 ? state.workloadMB / 1000 + " GB" : state.workloadMB + " MB"}`),
      `${fmtSizeMB(projOutMB)} (−${fmtSizeMB(projSavedMB)})${projDecSec ? " · dec ~" + fmtTimeSec(projDecSec) : ""}`
    );
    addMetric(tr("Verifikacija", "Verification"), item.verify);
    box.appendChild(dl);

    const note = document.createElement("p");
    note.className = "insp-detail";
    note.textContent = lang() === "en" ? item.detail_en : item.detail_sl;
    box.appendChild(note);
  }

  function renderKpis(corpus, entries) {
    const strip = document.getElementById("pareto-kpi-strip");
    if (!strip) return;
    strip.textContent = "";

    const sorted = [...entries].sort((a, b) => a.bpb - b.bpb);
    const bestClean = sorted.find((e) => e.group === "clean");
    const bestExt = sorted.find((e) => e.group === "ext");
    const fastest = [...entries].filter((e) => e.decMbps != null).sort((a, b) => b.decMbps - a.decMbps)[0];

    const addCard = (label, val, sub, accent = false) => {
      const c = document.createElement("div");
      c.className = "pareto-kpi" + (accent ? " pareto-kpi-accent" : "");
      const l = document.createElement("span");
      l.className = "pk-label";
      l.textContent = label;
      const v = document.createElement("strong");
      v.className = "pk-val";
      v.textContent = val;
      const s = document.createElement("span");
      s.className = "pk-sub";
      s.textContent = sub;
      c.appendChild(l);
      c.appendChild(v);
      c.appendChild(s);
      strip.appendChild(c);
    };

    if (bestClean) {
      const outMB = state.workloadMB * (bestClean.bpb / 8);
      addCard(
        tr("Najboljši 8zC Clean-Room (v proračunu)", "Best 8zC Clean-Room (in budget)"),
        `${bestClean.name} · ${fmtDec(bestClean.bpb, 4)} bpb`,
        `${fmtInt(bestClean.bytes)} B · ${tr("projekcija", "projected")}: ${fmtSizeMB(outMB)}`,
        true
      );
    }
    if (bestExt) {
      const diffPct = bestClean ? ((bestClean.bpb - bestExt.bpb) / bestExt.bpb) * 100 : null;
      const deltaStr =
        diffPct == null
          ? ""
          : diffPct <= 0
          ? tr(` · 8zC Clean-Room ${fmtDec(diffPct, 2)} % manjši`, ` · 8zC Clean-Room ${fmtDec(diffPct, 2)}% smaller`)
          : tr(` · 8zC Clean-Room +${fmtDec(diffPct, 2)} % nad ref.`, ` · 8zC Clean-Room +${fmtDec(diffPct, 2)}% vs ref.`);
      addCard(
        tr("Najboljša javna referenca SOTA (R4)", "Best External Public SOTA (R4)"),
        `${bestExt.name} · ${fmtDec(bestExt.bpb, 4)} bpb`,
        `${fmtInt(bestExt.bytes)} B${deltaStr}`
      );
    }
    if (fastest) {
      addCard(
        tr("Najhitrejše dekodiranje (v filtru)", "Fastest decode (in filter)"),
        `${fastest.name} · ${fmtSpeed(fastest.decMbps)}`,
        `${fmtDec(fastest.bpb, 3)} bpb · RAM ${fmtRam(fastest.ramMiB)}`
      );
    }
  }

  function renderTable(corpus, entries, paretoIds) {
    const tbody = document.getElementById("pareto-tbody");
    if (!tbody) return;
    tbody.textContent = "";

    const sorted = [...entries].sort((a, b) => a.bpb - b.bpb);
    for (const e of sorted) {
      const trEl = document.createElement("tr");
      trEl.className = "pareto-row" + (e.id === state.selectedId ? " is-selected" : "");
      trEl.tabIndex = 0;
      const selectThis = () => {
        state.selectedId = e.id;
        render();
      };
      trEl.addEventListener("click", selectThis);
      trEl.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          selectThis();
        }
      });

      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = e.name + (paretoIds.has(e.id) ? " ★" : "");
      trEl.appendChild(th);

      const tdClass = document.createElement("td");
      const pill = document.createElement("span");
      pill.className = "pareto-class-pill class-" + e.group;
      pill.textContent =
        e.group === "clean" ? "Clean-Room" : e.group === "ai" ? "AI / GPL" : "Ext. SOTA";
      tdClass.appendChild(pill);
      trEl.appendChild(tdClass);

      const tdBytes = document.createElement("td");
      tdBytes.textContent = fmtInt(e.bytes);
      trEl.appendChild(tdBytes);

      const tdBpb = document.createElement("td");
      tdBpb.textContent = `${fmtDec(e.bpb, 4)} · ${fmtDec(corpus.rawBytes / e.bytes, 2)}×`;
      trEl.appendChild(tdBpb);

      const tdDec = document.createElement("td");
      tdDec.textContent = fmtSpeed(e.decMbps);
      trEl.appendChild(tdDec);

      const tdRam = document.createElement("td");
      tdRam.textContent = fmtRam(e.ramMiB);
      trEl.appendChild(tdRam);

      const tdProj = document.createElement("td");
      const projMB = state.workloadMB * (e.bpb / 8);
      tdProj.textContent = fmtSizeMB(projMB);
      trEl.appendChild(tdProj);

      const tdVer = document.createElement("td");
      tdVer.textContent = e.verify;
      trEl.appendChild(tdVer);

      tbody.appendChild(trEl);
    }

    if (!sorted.length) {
      const trEmpty = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 8;
      td.textContent = tr("Noben kodek ne ustreza izbranim filtrom.", "No codec matches the active filters.");
      trEmpty.appendChild(td);
      tbody.appendChild(trEmpty);
    }
  }

  function syncLabels() {
    for (const btn of mount.querySelectorAll(".pareto-tab")) {
      const c = CORPORA[btn.dataset.corpus];
      btn.textContent = lang() === "en" ? c.label_en : c.label_sl;
      btn.setAttribute("aria-selected", String(c.id === state.corpusId));
    }
    const xLbl = document.getElementById("pareto-xaxis-label");
    if (xLbl) xLbl.textContent = tr("Vodoravna os X (logaritemska):", "Horizontal X-axis (logarithmic):");
    for (const btn of mount.querySelectorAll(".pareto-pill-btn")) {
      btn.textContent = lang() === "en" ? btn.dataset.en : btn.dataset.sl;
      btn.setAttribute("aria-pressed", String(btn.dataset.xaxis === state.xAxis));
    }
    const cLbl = document.getElementById("pareto-cat-label");
    if (cLbl) cLbl.textContent = tr("Kategorije kodekov (IP ločnica):", "Codec categories (IP firewall):");
    for (const sp of mount.querySelectorAll("[data-group-text]")) {
      sp.textContent = lang() === "en" ? sp.dataset.en : sp.dataset.sl;
    }
    const calcLbl = document.getElementById("pareto-calc-label");
    if (calcLbl) calcLbl.textContent = tr("Proračun & projekcija prihranka:", "Budget & storage projector:");
    const ramLbl = document.getElementById("pareto-ram-label");
    if (ramLbl) ramLbl.textContent = tr("Omejitev RAM", "RAM cap");
    const sizeLbl = document.getElementById("pareto-size-label");
    if (sizeLbl) sizeLbl.textContent = tr("Velikost podatkov", "Dataset size");
    const ramSel = document.getElementById("pareto-ram-select");
    if (ramSel) {
      for (const opt of ramSel.options) {
        opt.textContent = lang() === "en" ? opt.dataset.en : opt.dataset.sl;
      }
    }
    for (const th of mount.querySelectorAll("thead th")) {
      th.textContent = lang() === "en" ? th.dataset.en : th.dataset.sl;
    }
  }

  function render() {
    syncLabels();
    const corpus = CORPORA[state.corpusId];
    const entries = getFilteredEntries();
    const paretoIds = computeParetoIds(entries, state.xAxis);

    const noteEl = document.getElementById("pareto-corpus-note");
    if (noteEl) noteEl.textContent = lang() === "en" ? corpus.note_en : corpus.note_sl;

    renderKpis(corpus, entries);
    renderChart(entries, paretoIds);
    renderInspector(corpus, entries, paretoIds);
    renderTable(corpus, entries, paretoIds);
  }

  buildShell();
  render();

  // Keep synchronized when user toggles SL/EN in masthead
  const obs = new MutationObserver(() => render());
  obs.observe(root, { attributes: true, attributeFilter: ["data-language", "lang"] });
})();
