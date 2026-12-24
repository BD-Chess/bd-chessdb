# 8zTSP Math Tours R1 · Stage A3 Report — Wave-2 Tir B Blind Arena

- **Host & Isolation:** OMEN WSL2 (`Ubuntu-24.04`), `taskset -c 18 nice -n 10`, `0 % GPU`, ABBA interleaved order, strictly blind `wave2_arena_ready/MT_R1_*.tsp` (oracle manifest joined strictly post-Arena).
- **Independent Rust 8zNAS Certification (`8znas_verify.exe --mode solver-tour --json`):** **226/226 PASS** (`optimal=63`, `UNSUPPORTED_3D=30`, `failures=0`).

## 1. OddPhase Causal Ablation (`MW01` 2×2 vs `MW01_ODDPHASE` vs `GEN-C22_ODDPHASE_4QUAD`)

| Scale | World | Mode | `tau_2x2` | deg-2% | 8zTSP v82 (30s) | LKH-3.0.14 (30s) | Grid-G100 (30s) | NN+2opt (30s) |
|---:|---|---|---:|---:|---:|---:|---:|---:|
| N=4,096 | **MW01** (`MT_R1_1036`) | `2x2` | 1.000 | 9.9% | **OPT (28.86s)** | 0.1215% (10 def) | 1.5474% (76 def) | 9.2578% (426 def) |
| N=4,096 | **MW01_ODDPHASE** (`MT_R1_1013`) | `odd_phase` | 0.762 | 7.1% | **OPT (26.76s)** | 1/2 OPT (0.0919%) | 0.4198% (28 def) | 7.0604% (413 def) |
| N=4,096 | **GEN-C22_ODDPHASE_4QUAD** (`MT_R1_1017`) | `odd_phase` | 0.502 | 8.5% | **OPT (28.89s)** | 0.4326% (16 def) | **OPT (0.02s)** | 12.0002% (386 def) |
| N=16,384 | **MW01** (`MT_R1_1008`) | `2x2` | 1.000 | 9.9% | 0.2516% (32 def) | 0.3570% (74 def) | 3.2685% (452 def) | 10.8044% (1756 def) |
| N=16,384 | **MW01_ODDPHASE** (`MT_R1_1007`) | `odd_phase` | 0.771 | 6.8% | 0.5611% (26 def) | 0.1071% (29 def) | 1.7986% (266 def) | 7.9748% (1724 def) |
| N=16,384 | **GEN-C22_ODDPHASE_4QUAD** (`MT_R1_1002`) | `odd_phase` | 0.500 | 9.1% | 0.3102% (28 def) | 0.6635% (86 def) | **OPT (0.06s)** | 13.3000% (1702 def) |

## 2. Stage A3 `EUC_2D` @ `N = 4,096` (All 17 Wave-2 Families × 4 Solvers × 2 Seeds, 30 s)

| Rank | Family | Group | `blind_id` | deg-2% | Beats G100? | 8zTSP v82 (30s) | LKH-3.0.14 (30s) | Grid-G100 (30s) | NN+2opt (30s) |
|---:|---|---|---|---:|:---:|---:|---:|---:|---:|
| **#1** | **CL07** | ConwayLife_2D | `MT_R1_1004` | 10.9% | **YES** | 1/2 OPT (0.1637%) | 0.6100% (18 def) | 2.1261% (73 def) | 11.4517% (384 def) |
| **#2** | **MW02** | MathWorld_2D | `MT_R1_1023` | 8.4% | **YES** | 1/2 OPT (0.0200%) | 0.8762% (16 def) | 0.2889% (8 def) | 11.9177% (376 def) |
| **#3** | **CL06** | ConwayLife_2D | `MT_R1_1010` | 8.9% | **YES** | 1/2 OPT (0.2048%) | 1/2 OPT (0.2048%) | 3.3789% (92 def) | 9.7114% (312 def) |
| **#4** | **CL05** | ConwayLife_2D | `MT_R1_1034` | 11.7% | **YES** | **OPT (20.46s)** | 1/2 OPT (0.2073%) | 3.9351% (113 def) | 10.4330% (427 def) |
| **#5** | **MW06** | MathWorld_2D | `MT_R1_1000` | 9.1% | **YES** | **OPT (27.18s)** | 0.0928% (5 def) | 1.4102% (66 def) | 10.6312% (408 def) |
| **#6** | **MW01** | MathWorld_2D | `MT_R1_1036` | 9.9% | **YES** | **OPT (28.86s)** | 0.1215% (10 def) | 1.5474% (76 def) | 9.2578% (426 def) |
| **#7** | **MW05** | MathWorld_2D | `MT_R1_1032` | 10.7% | **YES** | **OPT (25.11s)** | 0.1289% (8 def) | 2.0679% (93 def) | 9.0297% (424 def) |
| **#8** | **GEN-C22_ODDPHASE_4QUAD** | OddPhase_2D | `MT_R1_1017` | 8.5% | no | **OPT (28.89s)** | 0.4326% (16 def) | **OPT (0.02s)** | 12.0002% (386 def) |
| **#9** | **CL01** | ConwayLife_2D | `MT_R1_1024` | 3.2% | **YES** | **OPT (20.49s)** | **OPT (6.44s)** | 1.4974% (36 def) | 7.3563% (350 def) |
| **#10** | **MW01_ODDPHASE** | OddPhase_2D | `MT_R1_1013` | 7.1% | **YES** | **OPT (26.76s)** | 1/2 OPT (0.0919%) | 0.4198% (28 def) | 7.0604% (413 def) |
| **#11** | **MW03** | MathWorld_2D | `MT_R1_1021` | 4.9% | **YES** | **OPT (21.41s)** | **OPT (13.92s)** | 1.3224% (68 def) | 7.1095% (387 def) |
| **#12** | **CL10** | ConwayLife_2D | `MT_R1_1026` | 4.9% | **YES** | **OPT (28.09s)** | **OPT (5.58s)** | 1/2 OPT (0.0200%) | 5.4364% (358 def) |
| **#13** | **CL09** | ConwayLife_2D | `MT_R1_1042` | 6.6% | **YES** | **OPT (22.07s)** | **OPT (16.37s)** | 0.1101% (11 def) | 5.0005% (400 def) |
| **#14** | **CL03** | ConwayLife_2D | `MT_R1_1014` | 5.0% | **YES** | **OPT (27.90s)** | **OPT (2.43s)** | 0.1101% (11 def) | 5.3293% (346 def) |
| **#15** | **CL02** | ConwayLife_2D | `MT_R1_1037` | 3.5% | no | **OPT (22.93s)** | **OPT (12.85s)** | **OPT (9.62s)** | 4.3699% (339 def) |
| **#16** | **CL08** | ConwayLife_2D | `MT_R1_1038` | 4.4% | **YES** | **OPT (24.40s)** | **OPT (0.64s)** | 1/2 OPT (0.0100%) | 4.9963% (362 def) |
| **#17** | **CL04** | ConwayLife_2D | `MT_R1_1003` | 3.0% | no | **OPT (24.97s)** | **OPT (2.50s)** | **OPT (1.80s)** | 4.3803% (331 def) |

## 3. Stage A3 `EUC_3D` @ `N = 4,096` (All 5 3D Families, 30 s, 2 Seeds)

- Native `EUC_3D` support check: **`LKH-3.0.14` (`POPMUSIC, MAX_CANDIDATES=6, SUBGRADIENT=NO, GREEDY`)** natively supports `EUC_3D`; **`8zTSP v82`**, **`Grid-G100`**, and **`NN+2opt`** are 2D-only (`UNSUPPORTED_3D`, no source edits).

| Rank | 3D Family | `blind_id` | Mode | deg-2% | LKH-3.0.14 (30s) | LKH Med RSS | 8zTSP / G100 / NN |
|---:|---|---|---|---:|---:|---:|---|
| **#1** | **MW04** | `MT_R1_1027` | `D2` | 0.0% | 0.1056% (4 def) | 39,652 KiB | `UNSUPPORTED_3D` |
| **#2** | **GEN-D02_PI_3D_TREE** | `MT_R1_1031` | `D2` | 0.0% | 0.0946% (8 def) | 39,796 KiB | `UNSUPPORTED_3D` |
| **#3** | **GEN-D04_GOL_3D** | `MT_R1_1040` | `D2` | 0.0% | 0.0300% (3 def) | 39,876 KiB | `UNSUPPORTED_3D` |
| **#4** | **GEN-D01_STACKED** | `MT_R1_1018` | `D1` | 12.3% | 1/2 OPT (0.0100%) | 39,800 KiB | `UNSUPPORTED_3D` |
| **#5** | **GEN-D03_MENGER** | `MT_R1_1035` | `D2` | 0.0% | **OPT (6.25s)** | 39,608 KiB | `UNSUPPORTED_3D` |

## 4. Stage A3 `EUC_2D` @ `N = 16,384` (Top-10 Wave-2 Families × 4 Solvers × 2 Seeds, 30 s)

| Rank | Family | Group | `blind_id` | deg-2% | 8zTSP v82 (30s) | LKH-3.0.14 (30s) | Grid-G100 (30s) | NN+2opt (30s) | Peak RSS (8z/LKH) |
|---:|---|---|---|---:|---:|---:|---:|---:|---:|
| **#1** | **CL05** | ConwayLife_2D | `MT_R1_1015` | 10.9% | 5.3072% (106 def) | 2.9985% (121 def) | 9.2827% (487 def) | 17.5176% (1570 def) | 12M / 529M |
| **#2** | **CL06** | ConwayLife_2D | `MT_R1_1043` | 8.6% | 7.1928% (22 def) | 1.5560% (65 def) | 7.1666% (342 def) | 11.7029% (1634 def) | 12M / 529M |
| **#3** | **MW03** | MathWorld_2D | `MT_R1_1025` | 4.5% | 2.2232% (16 def) | 1.2966% (52 def) | 4.9621% (278 def) | 12.1804% (1414 def) | 11M / 529M |
| **#4** | **MW06** | MathWorld_2D | `MT_R1_1011` | 6.7% | 0.5418% (40 def) | 1.1016% (87 def) | 4.5329% (320 def) | 14.5077% (1518 def) | 13M / 529M |
| **#5** | **CL07** | ConwayLife_2D | `MT_R1_1006` | 12.2% | 0.7479% (58 def) | 0.6891% (94 def) | 4.2335% (408 def) | 12.5165% (1868 def) | 10M / 529M |
| **#6** | **GEN-C22_ODDPHASE_4QUAD** | OddPhase_2D | `MT_R1_1002` | 9.1% | 0.3102% (28 def) | 0.6635% (86 def) | **OPT (0.06s)** | 13.3000% (1702 def) | 10M / 529M |
| **#7** | **MW01** | MathWorld_2D | `MT_R1_1008` | 9.9% | 0.2516% (32 def) | 0.3570% (74 def) | 3.2685% (452 def) | 10.8044% (1756 def) | 13M / 529M |
| **#8** | **MW02** | MathWorld_2D | `MT_R1_1022` | 6.9% | 0.2115% (37 def) | 0.5089% (58 def) | 2.8229% (294 def) | 9.9021% (1710 def) | 10M / 529M |
| **#9** | **MW01_ODDPHASE** | OddPhase_2D | `MT_R1_1007` | 6.8% | 0.5611% (26 def) | 0.1071% (29 def) | 1.7986% (266 def) | 7.9748% (1724 def) | 11M / 529M |
| **#10** | **MW05** | MathWorld_2D | `MT_R1_1020` | 6.9% | 0.1496% (30 def) | 0.1280% (43 def) | 1.4290% (250 def) | 7.9371% (1718 def) | 13M / 529M |

## 5. Grand Unified Arena Leaderboard (Stage A1 + A2 + A3 Combined)

### 5a. Top-10 Hardest 2D Worlds @ `N <= 4,096` (30 s, out of 31 Wave-1 + Wave-2 worlds)

| Grand Rank | Stage | World | N | deg-2% | Unsolved Engines | 8zTSP v82 | LKH-3.0.14 | Grid-G100 | NN+2opt |
|---:|---|---|---:|---:|:---:|---:|---:|---:|---:|
| **#1** | A3 (Wave-2) | **CL06** | 4,096 | 8.9% | **4/4** | 0.2048% | 0.2048% | 3.3789% | 9.711% |
| **#2** | A3 (Wave-2) | **CL07** | 4,096 | 10.9% | **4/4** | 0.1637% | 0.6100% | 2.1261% | 11.452% |
| **#3** | A3 (Wave-2) | **MW02** | 4,096 | 8.4% | **4/4** | 0.0200% | 0.8762% | 0.2889% | 11.918% |
| **#4** | A1 (Wave-1) | **CA 30 · Kaos** | 3,908 | 16.8% | **4/4** | 0.0000% | 0.2308% | 0.5251% | 9.941% |
| **#5** | A1 (Wave-1) | **CA 22 · Čipka** | 3,416 | 15.9% | **3/4** | 0.0000% | 0.3334% | 4.0840% | 12.045% |
| **#6** | A3 (Wave-2) | **CL05** | 4,096 | 11.7% | **3/4** | 0.0000% | 0.2073% | 3.9351% | 10.433% |
| **#7** | A3 (Wave-2) | **MW05** | 4,096 | 10.7% | **3/4** | 0.0000% | 0.1289% | 2.0679% | 9.030% |
| **#8** | A3 (Wave-2) | **MW01** | 4,096 | 9.9% | **3/4** | 0.0000% | 0.1215% | 1.5474% | 9.258% |
| **#9** | A3 (Wave-2) | **MW06** | 4,096 | 9.1% | **3/4** | 0.0000% | 0.0928% | 1.4102% | 10.631% |
| **#10** | A1 (Wave-1) | **Langton · Mravlja** | 3,780 | 14.8% | **3/4** | 0.0000% | 0.0868% | 1.2606% | 9.455% |

### 5b. Top-10 Hardest 2D Worlds @ Matched `N = 16,384` (30 s, out of 20 Wave-1 + Wave-2 worlds)

| Grand Rank | Stage | World | deg-2% | Unsolved Engines | 8zTSP v82 | LKH-3.0.14 | Grid-G100 | NN+2opt |
|---:|---|---|---:|:---:|---:|---:|---:|---:|
| **#1** | A3 (Wave-2) | **CL05** | 10.9% | **4/4** | 5.3072% | 2.9985% | 9.2827% | 17.518% |
| **#2** | A3 (Wave-2) | **CL06** | 8.6% | **4/4** | 7.1928% | 1.5560% | 7.1666% | 11.703% |
| **#3** | A3 (Wave-2) | **MW03** | 4.5% | **4/4** | 2.2232% | 1.2966% | 4.9621% | 12.180% |
| **#4** | A2 (Wave-1) | **Langton · Mravlja** | 16.2% | **4/4** | 3.1219% | 0.2134% | 3.1856% | 11.628% |
| **#5** | A3 (Wave-2) | **MW06** | 6.7% | **4/4** | 0.5418% | 1.1016% | 4.5329% | 14.508% |
| **#6** | A3 (Wave-2) | **CL07** | 12.2% | **4/4** | 0.7479% | 0.6891% | 4.2335% | 12.516% |
| **#7** | A3 (Wave-2) | **MW01** | 9.9% | **4/4** | 0.2516% | 0.3570% | 3.2685% | 10.804% |
| **#8** | A3 (Wave-2) | **MW02** | 6.9% | **4/4** | 0.2115% | 0.5089% | 2.8229% | 9.902% |
| **#9** | A2 (Wave-1) | **Conway · Life** | 6.2% | **4/4** | 0.6547% | 0.3345% | 2.1036% | 6.302% |
| **#10** | A3 (Wave-2) | **MW01_ODDPHASE** | 6.8% | **4/4** | 0.5611% | 0.1071% | 1.7986% | 7.975% |
