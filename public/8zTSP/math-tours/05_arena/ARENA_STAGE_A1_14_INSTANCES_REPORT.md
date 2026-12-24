# 8zTSP Math Tours R1 · Arena Stage A1 Report (All 14 Wave-1 Blind Worlds)

- **Host & Isolation:** OMEN WSL2 (`Ubuntu-24.04`), strictly pinned single core `taskset -c 18 nice -n 10`, `0 % GPU`, sequential ABBA Latin-square order (1 solver at a time).
- **Solvers (4 native Linux x86-64 ELFs):** `8zTSP v82` (`--threads 1 --trace`), `LKH-3.0.14` (`DELAUNAY PURE + QUADRANT, SUBGRADIENT=NO, GREEDY, 0 OPTIMUM`), `NN+2opt` (`C -O3`), `Grid-G100` (`C -O3`, blind `d^2==10000` forced-chain + Warnsdorff + 2-opt/Or-opt/DB-ILS).
- **Protocol:** 100% blind `.tsp` (`0` `COMMENT` lines, opaque `NAME: MT_A1_01..14`, shuffled coordinates, no `L*` or generator leak). `3` seeds (`1, 2, 3`), live `gap(t)` at `0.1, 0.25, 0.5, 1, 2, 5, 10, 30 s`, seamless `30 s` extension whenever `L*` not reached by `10 s`.
- **Independent Verification:** 100% of `.tour` outputs verified with 0-Float exact integer TSPLIB `EUC_2D` (`math.isqrt`); every `L == L*` tour independently confirmed `PASS` via standalone `verify_math_tour.py --blind`.

## 1. Solver Scorecard (All 14 Worlds × 3 Seeds = 42 Runs per Solver)

| Solver | OPT @ 1s | OPT @ 10s | OPT @ 30s (Final) | Worlds 3/3 OPT | Worlds >=1 OPT | Median Final Gap | Mean Final Gap | Median Peak RSS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **8zTSP v82** | 0/42 | 3/42 | **41/42** | 13/14 | 14/14 | 0.0000% | 0.0010% | 21,510 KiB |
| **LKH-3.0.14** | 3/42 | 6/42 | **7/42** | 1/14 | 3/14 | 0.2534% | 0.2551% | 30,316 KiB |
| **NN+2opt** | 0/42 | 0/42 | **0/42** | 0/14 | 0/14 | 10.7739% | 9.3892% | 2,742 KiB |
| **Grid-G100** | 21/42 | 21/42 | **22/42** | 7/14 | 8/14 | 0.0000% | 0.5358% | 2,952 KiB |

## 2. Combined Empirical Hardness Ranking (Hardest -> Easiest across All 4 Engines)

| Rank | World | N | deg-2% | Defeats G100? | 8zTSP v82 (30s) | LKH-3.0.14 (30s) | NN+2opt (30s) | Grid-G100 (30s) | Mean Rank (All 4) |
|---:|---|---:|---:|:---:|---:|---:|---:|---:|---:|
| **#1** | CA 22 · Čipka (`CA022_GEOM_N3416_s000`) | 3,416 | 15.9% | **YES** | OPT (16.02s) | 0.3334% (0/3) | 12.0454% (0/3) | 4.0840% (0/3) | 4.25 |
| **#2** | CA 30 · Kaos (`CA030_GEOM_N3908_s000`) | 3,908 | 16.8% | **YES** | 0.0000% (2/3) | 0.2308% (0/3) | 9.9414% (0/3) | 0.5251% (0/3) | 5.25 |
| **#3** | √2 · Kruskal (`SQRT2_KRUSKAL_N3196_s000`) | 3,196 | 10.9% | no | OPT (18.91s) | 0.3116% (0/3) | 12.1496% (0/3) | OPT (0.01s) | 5.25 |
| **#4** | CA 90 · Fraktal (R0) (`CA090_GEOM_R0_N3552_s000`) | 3,552 | 13.7% | no | OPT (13.78s) | 0.5799% (0/3) | 12.6906% (0/3) | OPT (0.01s) | 5.75 |
| **#5** | φ · Growing-Tree (`PHI_GROWING_N3196_s000`) | 3,196 | 10.0% | no | OPT (18.37s) | 0.3629% (0/3) | 11.6759% (0/3) | OPT (0.01s) | 5.75 |
| **#6** | Langton · Mravlja (`LANGTON_ANT_N3780_s000`) | 3,780 | 14.8% | **YES** | OPT (26.31s) | 0.0868% (0/3) | 9.4548% (0/3) | 1.2606% (0/3) | 6.00 |
| **#7** | e · DFS (R0) (`E_DFS_R0_N3196_s000`) | 3,196 | 8.3% | no | OPT (16.09s) | 0.3742% (0/3) | 11.4853% (0/3) | OPT (0.01s) | 6.50 |
| **#8** | Thue–Morse · DFS (`THUE_MORSE_DFS_N3196_s000`) | 3,196 | 9.6% | no | OPT (16.42s) | 0.3899% (0/3) | 11.6517% (0/3) | OPT (0.01s) | 7.00 |
| **#9** | π · DFS (`PI_DFS_N3196_s000`) | 3,196 | 8.9% | no | OPT (16.66s) | 0.3116% (0/3) | 11.7121% (0/3) | OPT (0.01s) | 7.25 |
| **#10** | Sierpinski · Otoki (`SIERPINSKI_CARPET_N3324_s000`) | 3,324 | 3.9% | **YES** | OPT (16.94s) | 0.2223% (0/3) | 8.8712% (0/3) | 0.8463% (0/3) | 8.25 |
| **#11** | CA 110 · Turing (`CA110_GEOM_N3704_s000`) | 3,704 | 6.6% | **YES** | OPT (26.05s) | 0.0443% (0/3) | 7.6191% (0/3) | 0.4206% (0/3) | 9.25 |
| **#12** | π × CA110 · Mostovi (`PI_X_CA110_BRIDGES_N4096_s000`) | 4,096 | 1.8% | **YES** | OPT (20.41s) | 0.0000% (2/3) | 4.4031% (0/3) | 0.0400% (0/3) | 10.50 |
| **#13** | Conway · Life (`CONWAY_LIFE_N3616_s000`) | 3,616 | 3.6% | **YES** | OPT (19.16s) | OPT (0.28s) | 4.3291% (0/3) | 0.0227% (1/3) | 11.75 |
| **#14** | Moore · Krivulja (`HILBERT_MOORE_N4096_s000`) | 4,096 | 0.1% | no | OPT (1.10s) | 0.0000% (2/3) | 3.0156% (0/3) | OPT (0.04s) | 12.25 |

## 3. Per-Engine Hardness Rankings (Top-5 Hardest & Top-3 Easiest per Solver)

### 8zTSP v82

| Rank | World | N | deg-2% | Solved (30s) | Gap @ 1s | Gap @ 10s | Gap @ 30s | Med TTO | Med Defects |
|---:|---|---:|---:|:---:|---:|---:|---:|---:|---:|
| 1 | CA 30 · Kaos | 3,908 | 16.8% | 2/3 | 7.2065% | 3.6482% | 0.0000% | 28.180s | 0 |
| 2 | √2 · Kruskal | 3,196 | 10.9% | 3/3 | 10.0588% | 3.4287% | 0.0000% | 18.914s | 0 |
| 3 | Langton · Mravlja | 3,780 | 14.8% | 3/3 | 7.7720% | 3.3762% | 0.0000% | 26.311s | 0 |
| 4 | φ · Growing-Tree | 3,196 | 10.0% | 3/3 | 9.2994% | 3.2904% | 0.0000% | 18.371s | 0 |
| 5 | π · DFS | 3,196 | 8.9% | 3/3 | 8.8351% | 2.7513% | 0.0000% | 16.658s | 0 |
| 6 | Thue–Morse · DFS | 3,196 | 9.6% | 3/3 | 9.4162% | 2.7406% | 0.0000% | 16.421s | 0 |
| 7 | e · DFS (R0) | 3,196 | 8.3% | 3/3 | 9.1808% | 2.6486% | 0.0000% | 16.092s | 0 |
| 8 | CA 22 · Čipka | 3,416 | 15.9% | 3/3 | 13.0264% | 2.2693% | 0.0000% | 16.021s | 0 |
| 9 | CA 90 · Fraktal (R0) | 3,552 | 13.7% | 3/3 | 9.3953% | 1.7928% | 0.0000% | 13.780s | 0 |
| 10 | CA 110 · Turing | 3,704 | 6.6% | 3/3 | 4.0580% | 1.3396% | 0.0000% | 26.054s | 0 |
| 11 | Sierpinski · Otoki | 3,324 | 3.9% | 3/3 | 6.2524% | 1.1769% | 0.0000% | 16.938s | 0 |
| 12 | π × CA110 · Mostovi | 4,096 | 1.8% | 3/3 | 3.4458% | 0.6233% | 0.0000% | 20.405s | 0 |
| 13 | Conway · Life | 3,616 | 3.6% | 3/3 | 1.7832% | 0.4535% | 0.0000% | 19.156s | 0 |
| 14 | Moore · Krivulja | 4,096 | 0.1% | 3/3 | 1.5137% | 0.0000% | 0.0000% | 1.097s | 0 |

### LKH-3.0.14

| Rank | World | N | deg-2% | Solved (30s) | Gap @ 1s | Gap @ 10s | Gap @ 30s | Med TTO | Med Defects |
|---:|---|---:|---:|:---:|---:|---:|---:|---:|---:|
| 1 | CA 90 · Fraktal (R0) | 3,552 | 13.7% | 0/3 | 1.1329% | 0.9966% | 0.5799% | — | 9 |
| 2 | Thue–Morse · DFS | 3,196 | 9.6% | 0/3 | 0.6680% | 0.5172% | 0.3899% | — | 11 |
| 3 | e · DFS (R0) | 3,196 | 8.3% | 0/3 | 0.6233% | 0.4268% | 0.3742% | — | 10 |
| 4 | φ · Growing-Tree | 3,196 | 10.0% | 0/3 | 0.8658% | 0.4725% | 0.3629% | — | 12 |
| 5 | CA 22 · Čipka | 3,416 | 15.9% | 0/3 | 1.5691% | 0.3501% | 0.3334% | — | 5 |
| 6 | √2 · Kruskal | 3,196 | 10.9% | 0/3 | 0.7528% | 0.3999% | 0.3116% | — | 11 |
| 7 | π · DFS | 3,196 | 8.9% | 0/3 | 0.5729% | 0.3642% | 0.3116% | — | 8 |
| 8 | CA 30 · Kaos | 3,908 | 16.8% | 0/3 | 0.3869% | 0.2938% | 0.2308% | — | 22 |
| 9 | Sierpinski · Otoki | 3,324 | 3.9% | 0/3 | 0.4338% | 0.2578% | 0.2223% | — | 6 |
| 10 | Langton · Mravlja | 3,780 | 14.8% | 0/3 | 0.3963% | 0.1302% | 0.0868% | — | 8 |
| 11 | CA 110 · Turing | 3,704 | 6.6% | 0/3 | 0.1107% | 0.0443% | 0.0443% | — | 4 |
| 12 | π × CA110 · Mostovi | 4,096 | 1.8% | 2/3 | 0.0200% | 0.0200% | 0.0000% | 3.069s | 0 |
| 13 | Moore · Krivulja | 4,096 | 0.1% | 2/3 | 0.0400% | 0.0000% | 0.0000% | 2.168s | 0 |
| 14 | Conway · Life | 3,616 | 3.6% | 3/3 | 0.0000% | 0.0000% | 0.0000% | 0.276s | 0 |

### NN+2opt

| Rank | World | N | deg-2% | Solved (30s) | Gap @ 1s | Gap @ 10s | Gap @ 30s | Med TTO | Med Defects |
|---:|---|---:|---:|:---:|---:|---:|---:|---:|---:|
| 1 | CA 90 · Fraktal (R0) | 3,552 | 13.7% | 0/3 | 14.4243% | 13.5349% | 12.6906% | — | 362 |
| 2 | √2 · Kruskal | 3,196 | 10.9% | 0/3 | 13.1430% | 12.1564% | 12.1496% | — | 323 |
| 3 | CA 22 · Čipka | 3,416 | 15.9% | 0/3 | 13.5369% | 12.4523% | 12.0454% | — | 375 |
| 4 | π · DFS | 3,196 | 8.9% | 0/3 | 12.1893% | 11.9262% | 11.7121% | — | 300 |
| 5 | φ · Growing-Tree | 3,196 | 10.0% | 0/3 | 12.3748% | 12.1677% | 11.6759% | — | 310 |
| 6 | Thue–Morse · DFS | 3,196 | 9.6% | 0/3 | 12.1236% | 11.9656% | 11.6517% | — | 299 |
| 7 | e · DFS (R0) | 3,196 | 8.3% | 0/3 | 11.9017% | 11.4853% | 11.4853% | — | 304 |
| 8 | CA 30 · Kaos | 3,908 | 16.8% | 0/3 | 10.7838% | 10.5847% | 9.9414% | — | 476 |
| 9 | Langton · Mravlja | 3,780 | 14.8% | 0/3 | 10.5188% | 9.7947% | 9.4548% | — | 429 |
| 10 | Sierpinski · Otoki | 3,324 | 3.9% | 0/3 | 9.9907% | 9.1495% | 8.8712% | — | 306 |
| 11 | CA 110 · Turing | 3,704 | 6.6% | 0/3 | 8.2200% | 7.8607% | 7.6191% | — | 376 |
| 12 | π × CA110 · Mostovi | 4,096 | 1.8% | 0/3 | 5.1668% | 4.5940% | 4.4031% | — | 325 |
| 13 | Conway · Life | 3,616 | 3.6% | 0/3 | 5.1717% | 4.3291% | 4.3291% | — | 284 |
| 14 | Moore · Krivulja | 4,096 | 0.1% | 0/3 | 3.6973% | 3.0156% | 3.0156% | — | 279 |

### Grid-G100

| Rank | World | N | deg-2% | Solved (30s) | Gap @ 1s | Gap @ 10s | Gap @ 30s | Med TTO | Med Defects |
|---:|---|---:|---:|:---:|---:|---:|---:|---:|---:|
| 1 | CA 22 · Čipka | 3,416 | 15.9% | 0/3 | 6.5372% | 5.5624% | 4.0840% | — | 94 |
| 2 | Langton · Mravlja | 3,780 | 14.8% | 0/3 | 2.7341% | 1.8566% | 1.2606% | — | 70 |
| 3 | Sierpinski · Otoki | 3,324 | 3.9% | 0/3 | 2.7485% | 1.5192% | 0.8463% | — | 24 |
| 4 | CA 30 · Kaos | 3,908 | 16.8% | 0/3 | 1.4322% | 0.8508% | 0.5251% | — | 28 |
| 5 | CA 110 · Turing | 3,704 | 6.6% | 0/3 | 1.7748% | 1.0637% | 0.4206% | — | 38 |
| 6 | π × CA110 · Mostovi | 4,096 | 1.8% | 0/3 | 0.2002% | 0.1001% | 0.0400% | — | 4 |
| 7 | Conway · Life | 3,616 | 3.6% | 1/3 | 0.1587% | 0.0227% | 0.0227% | 25.523s | 2 |
| 8 | Moore · Krivulja | 4,096 | 0.1% | 3/3 | 0.0000% | 0.0000% | 0.0000% | 0.043s | 0 |
| 9 | e · DFS (R0) | 3,196 | 8.3% | 3/3 | 0.0000% | 0.0000% | 0.0000% | 0.013s | 0 |
| 10 | φ · Growing-Tree | 3,196 | 10.0% | 3/3 | 0.0000% | 0.0000% | 0.0000% | 0.012s | 0 |
| 11 | √2 · Kruskal | 3,196 | 10.9% | 3/3 | 0.0000% | 0.0000% | 0.0000% | 0.012s | 0 |
| 12 | CA 90 · Fraktal (R0) | 3,552 | 13.7% | 3/3 | 0.0000% | 0.0000% | 0.0000% | 0.012s | 0 |
| 13 | π · DFS | 3,196 | 8.9% | 3/3 | 0.0000% | 0.0000% | 0.0000% | 0.012s | 0 |
| 14 | Thue–Morse · DFS | 3,196 | 9.6% | 3/3 | 0.0000% | 0.0000% | 0.0000% | 0.011s | 0 |

## 4. Stall-Site Forensics (Where & Why Solvers Stall)

| World | Solver | Med Defects | Med Excess | Med Clusters | Void-Crossing Edges | Dominant Defect Contexts |
|---|---|---:|---:|---:|---:|---|
| CA 22 · Čipka | LKH-3.0.14 | 5.0 | +1139 | 5.0 | 3.0 | `void_crossing_jump:11, diagonal_corner_interior:5` |
| CA 22 · Čipka | Grid-G100 | 94.0 | +13951 | 45.0 | 37.0 | `diagonal_corner_interior:187, void_crossing_jump:98, short_2step_seam:19` |
| CA 30 · Kaos | LKH-3.0.14 | 22.0 | +902 | 18.0 | 10.0 | `diagonal_corner_interior:35, diagonal_corner_void:33` |
| CA 30 · Kaos | Grid-G100 | 28.0 | +2052 | 15.0 | 15.0 | `diagonal_corner_interior:53, diagonal_corner_void:26, void_crossing_jump:17` |
| √2 · Kruskal | LKH-3.0.14 | 11.0 | +996 | 10.0 | 3.0 | `diagonal_corner_interior:23, void_crossing_jump:10` |
| CA 90 · Fraktal (R0) | LKH-3.0.14 | 9.0 | +2060 | 9.0 | 3.0 | `diagonal_corner_interior:19, void_crossing_jump:10` |
| φ · Growing-Tree | LKH-3.0.14 | 12.0 | +1160 | 11.0 | 4.0 | `diagonal_corner_interior:19, void_crossing_jump:11` |
| Langton · Mravlja | LKH-3.0.14 | 8.0 | +328 | 8.0 | 6.0 | `diagonal_corner_void:21, diagonal_corner_interior:11` |
| Langton · Mravlja | Grid-G100 | 70.0 | +4765 | 28.0 | 27.0 | `diagonal_corner_interior:141, diagonal_corner_void:47, void_crossing_jump:33` |
| e · DFS (R0) | LKH-3.0.14 | 10.0 | +1196 | 10.0 | 5.0 | `diagonal_corner_interior:16, void_crossing_jump:14` |
| Thue–Morse · DFS | LKH-3.0.14 | 11.0 | +1246 | 10.0 | 5.0 | `void_crossing_jump:17, diagonal_corner_interior:15` |
| π · DFS | LKH-3.0.14 | 8.0 | +996 | 7.0 | 4.0 | `void_crossing_jump:13, diagonal_corner_interior:9` |
| Sierpinski · Otoki | LKH-3.0.14 | 6.0 | +739 | 6.0 | 3.0 | `void_crossing_jump:10, diagonal_corner_interior:5` |
| Sierpinski · Otoki | Grid-G100 | 24.0 | +2813 | 20.0 | 11.0 | `diagonal_corner_interior:42, void_crossing_jump:38` |
| CA 110 · Turing | LKH-3.0.14 | 4.0 | +164 | 4.0 | 0.0 | `diagonal_corner_interior:14` |
| CA 110 · Turing | Grid-G100 | 38.0 | +1558 | 24.0 | 1.0 | `diagonal_corner_interior:108, void_crossing_jump:4, short_2step_seam:1` |
| π × CA110 · Mostovi | Grid-G100 | 4.0 | +164 | 4.0 | 0.0 | `diagonal_corner_interior:16` |
| Conway · Life | Grid-G100 | 2.0 | +82 | 2.0 | 0.0 | `diagonal_corner_interior:3, diagonal_corner_void:1` |
