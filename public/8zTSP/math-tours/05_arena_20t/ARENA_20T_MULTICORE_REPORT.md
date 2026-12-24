# 8zTSP Math Tours R1 · 20T Multi-Core Arena Report (A1 + A2 4k/16k)

- **Generated (UTC):** `2026-12-24T05:13:25Z`
- **Host & Pinning (Strict R4 Parity):** HP OMEN MAX 16 (Intel Core Ultra 9 275HX, WSL2 Ubuntu-24.04), **strictly 20 identical logical CPU cores (`taskset -c 0-19`)** for all 3 engines (`lkh3014_20x` pinned 1-to-1 `taskset -c w` for `w=0..19`, zero cross-core migrations). Core `21` remained 100% exclusive to `Hutter 1 GB ./comp9 (PID 25)`; core `20` + Windows `22..23` remained free for OS/Cvetka/Caddy.
- **Engines & Binary SHA-256:**
  1. **`tsp8z_20t`** (`8zTSP v82 --threads 20 --trace --mem-mb 4096`): `b854d222c01fd83f4055ad197b976b35e59169abfefd3b7e1a31cb747d4b5e5e`
  2. **`lkh3015_t20`** (`LKH-3.0.15-Threads`, `THREADS=20, RUNS=20, FINAL_MERGE=YES, RECOMBINATION=EAX PENALTY, DELAUNAY PURE+QUADRANT, SUBGRADIENT=NO, GREEDY, 0 OPTIMUM`): ELF `4c80498ae62703a91ef9ca8dd8b32c49f9c76ac3ccdd84573aebe326ba2f23c5` (from official `LKH-3.0.15-Threads.tgz` `b913ee7c1b350a4a4735fca1a5ebed6b55efc7931d16b21a8ccb1b5e336ab7c4`)
  3. **`lkh3014_20x`** (`LKH-3.0.14 × 20` independent processes, `seeds=seed*1000+w`, `RUNS=100`, identical candidate settings, 0 `OPTIMUM`, full startup+search+merge wall time & concurrent RSS): `497325cfb3f8742cad3699635b7e573dd3776d6d9d5ee04556f6f1006c922933`
- **Independent Rust `8zNAS` 0-Float Certification:** **`PASS` — `612/612` tours verified** (`exact_opt=287`, `suboptimal_valid=325`, `failures=0`, binary `SHA-256: 5fd9392fa83351e6f785a29d51d25c37c06677be9699c3ec3a9497ca848fbfeb`).
- **Isolation Guarantee:** `05_arena/` (1T results) remained 100% untouched. Separate independent runs were executed for `B = 10 s` and `B = 30 s` across seeds `{1, 2, 3}` in balanced ABBA order.

## 1. Master 20T Scorecard (`B = 10 s` and `B = 30 s`)

| Suite | Budget | Engine | OPT Runs | OPT Strict ≤B | Worlds 3/3 | Med Gap % | Mean Gap % | Med Strict ≤B % | Med TTO | Med Wall | Med Peak RAM | RAM / Worker | 8zNAS |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|:---:|
| A1 (14w) | 10s | **8zTSP v82 (20T)** | 42/42 (100.0%) | 42/42 | 14/14 | 0.0000% | 0.0000% | 0.0000% | 1.46s | 1.99s | 59.8 MiB | 3.0 MiB | PASS |
| A1 (14w) | 10s | **LKH-3.0.15-Threads (20T)** | 26/42 (61.9%) | 26/42 | 7/14 | 0.0000% | 0.0331% | 0.0000% | 8.88s | 8.89s | 90.2 MiB | 4.5 MiB | PASS |
| A1 (14w) | 10s | **LKH-3.0.14 × 20 (Control)** | 10/42 (23.8%) | 10/42 | 3/14 | 0.1227% | 0.1440% | 0.1227% | 0.38s | 10.07s | 619.8 MiB | 31.0 MiB | PASS |
| A1 (14w) | 30s | **8zTSP v82 (20T)** | 42/42 (100.0%) | 42/42 | 14/14 | 0.0000% | 0.0000% | 0.0000% | 1.43s | 1.95s | 59.8 MiB | 3.0 MiB | PASS |
| A1 (14w) | 30s | **LKH-3.0.15-Threads (20T)** | 24/42 (57.1%) | 24/42 | 5/14 | 0.0000% | 0.0368% | 0.0000% | 15.22s | 23.17s | 90.2 MiB | 4.5 MiB | PASS |
| A1 (14w) | 30s | **LKH-3.0.14 × 20 (Control)** | 13/42 (30.9%) | 13/42 | 3/14 | 0.0804% | 0.0888% | 0.0804% | 0.97s | 30.06s | 620.0 MiB | 31.0 MiB | PASS |
| A2 4k (10w) | 10s | **8zTSP v82 (20T)** | 30/30 (100.0%) | 30/30 | 10/10 | 0.0000% | 0.0000% | 0.0000% | 2.07s | 2.60s | 73.3 MiB | 3.7 MiB | PASS |
| A2 4k (10w) | 10s | **LKH-3.0.15-Threads (20T)** | 15/30 (50.0%) | 15/30 | 3/10 | 0.0100% | 0.0366% | 0.0100% | 4.78s | 8.92s | 100.7 MiB | 5.0 MiB | PASS |
| A2 4k (10w) | 10s | **LKH-3.0.14 × 20 (Control)** | 9/30 (30.0%) | 9/30 | 3/10 | 0.1633% | 0.1465% | 0.1633% | 0.72s | 10.07s | 806.6 MiB | 40.3 MiB | PASS |
| A2 4k (10w) | 30s | **8zTSP v82 (20T)** | 30/30 (100.0%) | 30/30 | 10/10 | 0.0000% | 0.0000% | 0.0000% | 2.06s | 2.59s | 73.9 MiB | 3.7 MiB | PASS |
| A2 4k (10w) | 30s | **LKH-3.0.15-Threads (20T)** | 20/30 (66.7%) | 20/30 | 5/10 | 0.0000% | 0.0393% | 0.0000% | 28.57s | 28.61s | 100.9 MiB | 5.0 MiB | PASS |
| A2 4k (10w) | 30s | **LKH-3.0.14 × 20 (Control)** | 10/30 (33.3%) | 10/30 | 3/10 | 0.1001% | 0.1114% | 0.1001% | 0.75s | 30.08s | 806.7 MiB | 40.3 MiB | PASS |
| A2 16k (10w) | 10s | **8zTSP v82 (20T)** | 2/30 (6.7%) | 2/30 | 0/10 | 0.1654% | 0.5793% | 0.1654% | 1.53s | 10.01s | 104.9 MiB | 5.2 MiB | PASS |
| A2 16k (10w) | 10s | **LKH-3.0.15-Threads (20T)** | 2/30 (6.7%) | 2/30 | 0/10 | 0.0623% | 0.1189% | 0.0623% | 5.38s | 6.42s | 320.4 MiB | 16.0 MiB | PASS |
| A2 16k (10w) | 10s | **LKH-3.0.14 × 20 (Control)** | 0/30 (0.0%) | 0/30 | 0/10 | 0.1498% | 0.2845% | 0.1523% | — | 10.32s | 10603.6 MiB | 530.2 MiB | PASS |
| A2 16k (10w) | 30s | **8zTSP v82 (20T)** | 7/30 (23.3%) | 7/30 | 0/10 | 0.0250% | 0.0270% | 0.0250% | 21.53s | 30.01s | 173.3 MiB | 8.7 MiB | PASS |
| A2 16k (10w) | 30s | **LKH-3.0.15-Threads (20T)** | 4/30 (13.3%) | 4/30 | 1/10 | 0.0472% | 0.0760% | 0.0472% | 6.35s | 25.41s | 320.8 MiB | 16.0 MiB | PASS |
| A2 16k (10w) | 30s | **LKH-3.0.14 × 20 (Control)** | 1/30 (3.3%) | 1/30 | 0/10 | 0.0973% | 0.2229% | 0.0973% | 20.37s | 30.33s | 10604.2 MiB | 530.2 MiB | PASS |

## 2. Live `gap(t)` Trajectory (30s Runs) & `FINAL_MERGE` Impact

| Suite | Engine | gap@1s | gap@5s | gap@10s | gap@20s | gap@30s | Over-Budget Runs (>0.05s) | Max Wall | `FINAL_MERGE` Improved / OPT Rescues | Sum-of-Worker-Peaks RAM |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| A1 (14w) | **8zTSP v82 (20T)** | 1.6029% | 0.0000% | 0.0000% | 0.0000% | 0.0000% | 0/42 | 2.85s | — | 58.0 MiB |
| A1 (14w) | **LKH-3.0.15-Threads (20T)** | 0.3089% | 0.2237% | 0.1901% | 0.0868% | 0.0000% | 0/42 | 28.75s | 35/42 (OPT +20) | 87.2 MiB |
| A1 (14w) | **LKH-3.0.14 × 20 (Control)** | 0.2732% | 0.2094% | 0.1341% | 0.0984% | 0.0804% | 29/42 | 30.14s | — | 591.1 MiB |
| A2 4k (10w) | **8zTSP v82 (20T)** | 2.2009% | 0.0000% | 0.0000% | 0.0000% | 0.0000% | 0/30 | 3.01s | — | 72.0 MiB |
| A2 4k (10w) | **LKH-3.0.15-Threads (20T)** | 0.2490% | 0.1672% | 0.1372% | 0.1058% | 0.0000% | 0/30 | 28.77s | 25/30 (OPT +15) | 98.6 MiB |
| A2 4k (10w) | **LKH-3.0.14 × 20 (Control)** | 0.2748% | 0.1703% | 0.1633% | 0.1403% | 0.1001% | 20/30 | 30.14s | — | 777.4 MiB |
| A2 16k (10w) | **8zTSP v82 (20T)** | 0.6999% | 0.2161% | 0.1410% | 0.0358% | 0.0250% | 0/30 | 30.03s | — | 170.2 MiB |
| A2 16k (10w) | **LKH-3.0.15-Threads (20T)** | — | 0.1724% | 0.1464% | 0.1214% | 0.0472% | 0/30 | 29.69s | 25/30 (OPT +4) | 317.5 MiB |
| A2 16k (10w) | **LKH-3.0.14 × 20 (Control)** | — | 0.2010% | 0.1498% | 0.1126% | 0.0973% | 29/30 | 30.82s | — | 10584.3 MiB |

## 3. Scaling Against Frozen `1T` Arena (`1T -> 20T`)

| Suite | Family (`1T -> 20T`) | 1T OPT (10s / 30s) | 20T OPT (10s / 30s) | 1T Med Gap (10s / 30s) | 20T Med Gap (10s / 30s) | Paired TTO (`1T -> 20T`) | TTO Speedup | Scaling Eff. (`sp/20`) | RAM (`1T -> 20T`, ×) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A1 | `tsp8z` -> **tsp8z_20t** | 3/42 / 41/42 | 42/42 / 42/42 | 2.5129% / 0.0000% | 0.0000% / 0.0000% | 17.37s -> 1.42s (n=41) | 12.45× | 62.2% | 21.0 MiB -> 59.8 MiB (2.85×) |
| A1 | `lkh` -> **lkh3015_t20** | 6/42 / 7/42 | 26/42 / 24/42 | 0.3164% / 0.2534% | 0.0000% / 0.0000% | 2.17s -> 0.16s (n=7) | 6.10× | 30.5% | 29.6 MiB -> 90.2 MiB (3.05×) |
| A1 | `lkh` -> **lkh3014_20x** | 6/42 / 7/42 | 10/42 / 13/42 | 0.3164% / 0.2534% | 0.1227% / 0.0804% | 2.17s -> 0.27s (n=7) | 2.23× | 11.1% | 29.6 MiB -> 620.0 MiB (20.94×) |
| A2 4k | `tsp8z` -> **tsp8z_20t** | 3/30 / n/a | 30/30 / 30/30 | 3.0347% / n/a | 0.0000% / 0.0000% | 1.06s -> 0.07s (n=3) | 14.22× | 71.1% | 24.6 MiB -> 73.9 MiB (3.0×) |
| A2 4k | `lkh` -> **lkh3015_t20** | 5/30 / n/a | 15/30 / 20/30 | 0.2561% / n/a | 0.0100% / 0.0000% | 5.50s -> 0.11s (n=5) | 10.97× | 54.9% | 38.9 MiB -> 100.9 MiB (2.6×) |
| A2 4k | `lkh` -> **lkh3014_20x** | 5/30 / n/a | 9/30 / 10/30 | 0.2561% / n/a | 0.1633% / 0.1001% | 5.50s -> 0.21s (n=5) | 4.08× | 20.4% | 38.9 MiB -> 806.7 MiB (20.75×) |
| A2 16k | `tsp8z` -> **tsp8z_20t** | 1/30 / 2/30 | 2/30 / 7/30 | 0.4305% / 0.2729% | 0.1654% / 0.0250% | 9.74s -> 1.44s (n=2) | 6.79× | 34.0% | 13.6 MiB -> 173.3 MiB (12.78×) |
| A2 16k | `lkh` -> **lkh3015_t20** | 0/30 / 0/30 | 2/30 / 4/30 | 0.3365% / 0.3015% | 0.0623% / 0.0472% | 0 paired OPT | — | — | 529.2 MiB -> 320.8 MiB (0.61×) |
| A2 16k | `lkh` -> **lkh3014_20x** | 0/30 / 0/30 | 0/30 / 1/30 | 0.3365% / 0.3015% | 0.1498% / 0.0973% | 0 paired OPT | — | — | 529.2 MiB -> 10604.2 MiB (20.04×) |

## 4.1 Stage A1 — All 14 Wave-1 Blind Worlds

| Blind ID | World | N | deg-2% | 8zTSP 20T (10s / 30s) | LKH-3.0.15 20T (10s / 30s) | LKH-3.0.14 ×20 (10s / 30s) |
|---|---|---:|---:|---:|---:|---:|
| `MT_A1_01` | e · DFS (R0) | 3,196 | 8.3% | OPT(1.42s) / **OPT(1.39s)** | OPT(8.87s) / **0.0000%(2/3)** | 0.1686%(0/3) / **0.1252%(0/3)** |
| `MT_A1_02` | CA 90 · Fraktal (R0) | 3,552 | 13.7% | OPT(1.29s) / **OPT(1.30s)** | 0.1824%(0/3) / **0.1824%(0/3)** | 0.3975%(0/3) / **0.1824%(0/3)** |
| `MT_A1_03` | π · DFS | 3,196 | 8.9% | OPT(1.42s) / **OPT(1.40s)** | 0.0626%(0/3) / **0.0804%(1/3)** | 0.2860%(0/3) / **0.1765%(0/3)** |
| `MT_A1_04` | φ · Growing-Tree | 3,196 | 10.0% | OPT(1.48s) / **OPT(1.47s)** | 0.0882%(0/3) / **0.1317%(0/3)** | 0.2390%(0/3) / **0.1430%(0/3)** |
| `MT_A1_05` | √2 · Kruskal | 3,196 | 10.9% | OPT(1.52s) / **OPT(1.53s)** | OPT(8.85s) / **OPT(14.34s)** | 0.3116%(0/3) / **0.0804%(0/3)** |
| `MT_A1_06` | CA 30 · Kaos | 3,908 | 16.8% | OPT(2.27s) / **OPT(2.26s)** | OPT(8.96s) / **0.0000%(2/3)** | 0.2308%(0/3) / **0.1888%(0/3)** |
| `MT_A1_07` | CA 110 · Turing | 3,704 | 6.6% | OPT(1.97s) / **OPT(1.98s)** | 0.0221%(1/3) / **0.0221%(0/3)** | 0.0221%(0/3) / **0.0221%(1/3)** |
| `MT_A1_08` | CA 22 · Čipka | 3,416 | 15.9% | OPT(1.48s) / **OPT(1.44s)** | OPT(9.03s) / **OPT(28.65s)** | 0.0826%(1/3) / **0.0000%(2/3)** |
| `MT_A1_09` | Thue–Morse · DFS | 3,196 | 9.6% | OPT(1.41s) / **OPT(1.41s)** | 0.0626%(1/3) / **0.0626%(1/3)** | 0.2312%(0/3) / **0.2121%(0/3)** |
| `MT_A1_10` | Moore · Krivulja | 4,096 | 0.1% | OPT(0.08s) / **OPT(0.07s)** | OPT(0.37s) / **OPT(0.36s)** | OPT(0.98s) / **OPT(0.97s)** |
| `MT_A1_11` | Sierpinski · Otoki | 3,324 | 3.9% | OPT(1.36s) / **OPT(1.35s)** | 0.0000%(2/3) / **0.0000%(2/3)** | 0.0848%(0/3) / **0.0773%(0/3)** |
| `MT_A1_12` | Langton · Mravlja | 3,780 | 14.8% | OPT(2.01s) / **OPT(2.00s)** | 0.0217%(1/3) / **0.0217%(1/3)** | 0.0868%(0/3) / **0.0434%(1/3)** |
| `MT_A1_13` | Conway · Life | 3,616 | 3.7% | OPT(1.37s) / **OPT(1.36s)** | OPT(0.13s) / **OPT(0.13s)** | OPT(0.15s) / **OPT(0.15s)** |
| `MT_A1_14` | π × CA110 · Mostovi | 4,096 | 1.8% | OPT(1.50s) / **OPT(1.50s)** | OPT(0.16s) / **OPT(0.16s)** | OPT(0.25s) / **OPT(0.27s)** |

## 4.2 Stage A2 Matched N = 4,096 — All 10 Worlds

| Blind ID | World | N | deg-2% | 8zTSP 20T (10s / 30s) | LKH-3.0.15 20T (10s / 30s) | LKH-3.0.14 ×20 (10s / 30s) |
|---|---|---:|---:|---:|---:|---:|
| `MT_M4K_01` | e · DFS | 4,096 | 8.3% | OPT(2.31s) / **OPT(2.27s)** | 0.0828%(0/3) / **0.0000%(2/3)** | 0.2744%(0/3) / **0.2744%(0/3)** |
| `MT_M4K_02` | π · DFS | 4,096 | 8.9% | OPT(2.32s) / **OPT(2.33s)** | 0.1116%(0/3) / **0.1255%(0/3)** | 0.2832%(0/3) / **0.2432%(0/3)** |
| `MT_M4K_03` | CA 90 · Fraktal | 4,096 | 13.6% | OPT(1.62s) / **OPT(1.62s)** | 0.0000%(2/3) / **0.1582%(1/3)** | 0.3647%(0/3) / **0.1582%(1/3)** |
| `MT_M4K_04` | CA 30 · Kaos | 4,096 | 16.9% | OPT(2.44s) / **OPT(2.43s)** | 0.0400%(0/3) / **0.0000%(2/3)** | 0.2402%(0/3) / **0.2202%(0/3)** |
| `MT_M4K_05` | CA 110 · Turing | 4,096 | 6.4% | OPT(2.40s) / **OPT(2.41s)** | 0.0200%(1/3) / **OPT(28.60s)** | 0.0200%(0/3) / **0.0200%(0/3)** |
| `MT_M4K_06` | Moore · Krivulja | 4,096 | 0.1% | OPT(0.07s) / **OPT(0.07s)** | OPT(0.44s) / **OPT(0.42s)** | OPT(0.78s) / **OPT(0.77s)** |
| `MT_M4K_07` | Sierpinski · Otoki | 4,096 | 3.6% | OPT(1.93s) / **OPT(1.94s)** | 0.0627%(1/3) / **0.0627%(0/3)** | 0.1882%(0/3) / **0.1604%(0/3)** |
| `MT_M4K_08` | Langton · Mravlja | 4,096 | 15.3% | OPT(2.19s) / **OPT(2.18s)** | 0.0000%(2/3) / **OPT(28.63s)** | 0.0801%(0/3) / **0.0801%(0/3)** |
| `MT_M4K_09` | Conway · Life | 4,096 | 3.4% | OPT(1.68s) / **OPT(1.68s)** | OPT(0.11s) / **OPT(0.11s)** | OPT(0.19s) / **OPT(0.19s)** |
| `MT_M4K_10` | π × CA110 · Mostovi | 4,096 | 2.6% | OPT(1.71s) / **OPT(1.68s)** | OPT(4.78s) / **OPT(4.78s)** | OPT(5.11s) / **OPT(5.22s)** |

## 4.3 Stage A2 Matched N = 16,384 — All 10 Worlds

| Blind ID | World | N | deg-2% | 8zTSP 20T (10s / 30s) | LKH-3.0.15 20T (10s / 30s) | LKH-3.0.14 ×20 (10s / 30s) |
|---|---|---:|---:|---:|---:|---:|
| `MT_M16K_01` | e · DFS | 16,384 | 8.8% | 0.1887%(0/3) / **0.0508%(0/3)** | 0.2166%(0/3) / **0.1797%(0/3)** | 0.5551%(0/3) / **0.4292%(0/3)** |
| `MT_M16K_02` | π · DFS | 16,384 | 8.7% | 0.1689%(0/3) / **0.0467%(0/3)** | 0.2045%(0/3) / **0.1745%(0/3)** | 0.5619%(0/3) / **0.4567%(0/3)** |
| `MT_M16K_03` | CA 90 · Fraktal | 16,384 | 13.6% | 1.1973%(0/3) / **0.0366%(1/3)** | 0.4127%(0/3) / **0.1299%(0/3)** | 0.9798%(0/3) / **0.7621%(0/3)** |
| `MT_M16K_04` | CA 30 · Kaos | 16,384 | 15.5% | 0.1852%(0/3) / **0.0000%(2/3)** | 0.1652%(0/3) / **0.1451%(0/3)** | 0.3810%(0/3) / **0.2960%(0/3)** |
| `MT_M16K_05` | CA 110 · Turing | 16,384 | 5.9% | 0.0350%(0/3) / **0.0300%(0/3)** | 0.0450%(0/3) / **0.0450%(0/3)** | 0.0751%(0/3) / **0.0400%(0/3)** |
| `MT_M16K_06` | Moore · Krivulja | 16,384 | 0.0% | 0.0000%(2/3) / **0.0000%(2/3)** | 0.0150%(0/3) / **0.0100%(0/3)** | 0.0200%(0/3) / **0.0100%(0/3)** |
| `MT_M16K_07` | Sierpinski · Otoki | 16,384 | 0.0% | 0.0250%(0/3) / **0.0250%(0/3)** | 0.0250%(0/3) / **0.0150%(0/3)** | 0.0350%(0/3) / **0.0150%(0/3)** |
| `MT_M16K_08` | Langton · Mravlja | 16,384 | 16.2% | 3.0543%(0/3) / **0.0000%(2/3)** | 0.0795%(0/3) / **0.0544%(0/3)** | 0.2277%(0/3) / **0.1677%(0/3)** |
| `MT_M16K_09` | Conway · Life | 16,384 | 6.2% | 0.6447%(0/3) / **0.0200%(0/3)** | 0.0000%(2/3) / **OPT(5.26s)** | 0.0100%(0/3) / **0.0050%(1/3)** |
| `MT_M16K_10` | π × CA110 · Mostovi | 16,384 | 1.2% | 0.0300%(0/3) / **0.0250%(0/3)** | 0.0150%(0/3) / **0.0050%(1/3)** | 0.0350%(0/3) / **0.0200%(0/3)** |

## 5. Honest Head-to-Head Audit (All Cases Where LKH Beats `8zTSP v82 20T`)

| Suite | Budget | `8zTSP 20T` vs `LKH-3.0.15 20T` (W/T/L) | `8zTSP 20T` vs `LKH-3.0.14 ×20` (W/T/L) |
|---|---:|---:|---:|
| A1 | 10s | **16W / 26T / 0L** | **32W / 10T / 0L** |
| A1 | 30s | **18W / 24T / 0L** | **29W / 13T / 0L** |
| A2_N4096 | 10s | **15W / 15T / 0L** | **21W / 9T / 0L** |
| A2_N4096 | 30s | **10W / 20T / 0L** | **20W / 10T / 0L** |
| A2_N16384 | 10s | **13W / 2T / 15L** | **20W / 1T / 9L** |
| A2_N16384 | 30s | **21W / 0T / 9L** | **20W / 1T / 9L** |

- **Total seed-paired runs where `LKH-3.0.15-Threads (20T)` beat `8zTSP v82 (20T)`:** `24`
  - [A2_N16384 10s] MT_M16K_02 (π · DFS) s1: 8z=0.1689% vs LKH3.0.15=0.1638%
  - [A2_N16384 10s] MT_M16K_03 (CA 90 · Fraktal) s1: 8z=1.1973% vs LKH3.0.15=0.2872%
  - [A2_N16384 10s] MT_M16K_03 (CA 90 · Fraktal) s2: 8z=0.7790% vs LKH3.0.15=0.5262%
  - [A2_N16384 10s] MT_M16K_03 (CA 90 · Fraktal) s3: 8z=2.1840% vs LKH3.0.15=0.4127%
  - [A2_N16384 10s] MT_M16K_04 (CA 30 · Kaos) s3: 8z=0.1852% vs LKH3.0.15=0.1652%
  - [A2_N16384 10s] MT_M16K_05 (CA 110 · Turing) s2: 8z=0.0400% vs LKH3.0.15=0.0300%
  - [A2_N16384 10s] MT_M16K_08 (Langton · Mravlja) s1: 8z=3.0543% vs LKH3.0.15=0.0795%
  - [A2_N16384 10s] MT_M16K_08 (Langton · Mravlja) s2: 8z=2.9953% vs LKH3.0.15=0.0745%
  - [A2_N16384 10s] MT_M16K_08 (Langton · Mravlja) s3: 8z=4.0124% vs LKH3.0.15=0.0795%
  - [A2_N16384 10s] MT_M16K_09 (Conway · Life) s1: 8z=0.6518% vs LKH3.0.15=0.0000%
  - [A2_N16384 10s] MT_M16K_09 (Conway · Life) s2: 8z=0.6447% vs LKH3.0.15=0.0000%
  - [A2_N16384 10s] MT_M16K_09 (Conway · Life) s3: 8z=0.0250% vs LKH3.0.15=0.0050%
  - [A2_N16384 10s] MT_M16K_10 (π × CA110 · Mostovi) s1: 8z=0.0300% vs LKH3.0.15=0.0150%
  - [A2_N16384 10s] MT_M16K_10 (π × CA110 · Mostovi) s2: 8z=0.0200% vs LKH3.0.15=0.0150%
  - [A2_N16384 10s] MT_M16K_10 (π × CA110 · Mostovi) s3: 8z=0.0400% vs LKH3.0.15=0.0150%
  - [A2_N16384 30s] MT_M16K_07 (Sierpinski · Otoki) s1: 8z=0.0300% vs LKH3.0.15=0.0150%
  - [A2_N16384 30s] MT_M16K_07 (Sierpinski · Otoki) s2: 8z=0.0200% vs LKH3.0.15=0.0150%
  - [A2_N16384 30s] MT_M16K_07 (Sierpinski · Otoki) s3: 8z=0.0250% vs LKH3.0.15=0.0100%
  - [A2_N16384 30s] MT_M16K_09 (Conway · Life) s1: 8z=0.0150% vs LKH3.0.15=0.0000%
  - [A2_N16384 30s] MT_M16K_09 (Conway · Life) s2: 8z=0.0250% vs LKH3.0.15=0.0000%
  - [A2_N16384 30s] MT_M16K_09 (Conway · Life) s3: 8z=0.0200% vs LKH3.0.15=0.0000%
  - [A2_N16384 30s] MT_M16K_10 (π × CA110 · Mostovi) s1: 8z=0.0250% vs LKH3.0.15=0.0100%
  - [A2_N16384 30s] MT_M16K_10 (π × CA110 · Mostovi) s2: 8z=0.0200% vs LKH3.0.15=0.0050%
  - [A2_N16384 30s] MT_M16K_10 (π × CA110 · Mostovi) s3: 8z=0.0400% vs LKH3.0.15=0.0000%
- **Total seed-paired runs where `LKH-3.0.14 × 20` beat `8zTSP v82 (20T)`:** `18`
  - [A2_N16384 10s] MT_M16K_03 (CA 90 · Fraktal) s1: 8z=1.1973% vs LKH20x=1.0000%
  - [A2_N16384 10s] MT_M16K_03 (CA 90 · Fraktal) s3: 8z=2.1840% vs LKH20x=0.9798%
  - [A2_N16384 10s] MT_M16K_08 (Langton · Mravlja) s1: 8z=3.0543% vs LKH20x=0.2484%
  - [A2_N16384 10s] MT_M16K_08 (Langton · Mravlja) s2: 8z=2.9953% vs LKH20x=0.2146%
  - [A2_N16384 10s] MT_M16K_08 (Langton · Mravlja) s3: 8z=4.0124% vs LKH20x=0.2277%
  - [A2_N16384 10s] MT_M16K_09 (Conway · Life) s1: 8z=0.6518% vs LKH20x=0.0100%
  - [A2_N16384 10s] MT_M16K_09 (Conway · Life) s2: 8z=0.6447% vs LKH20x=0.0100%
  - [A2_N16384 10s] MT_M16K_09 (Conway · Life) s3: 8z=0.0250% vs LKH20x=0.0050%
  - [A2_N16384 10s] MT_M16K_10 (π × CA110 · Mostovi) s3: 8z=0.0400% vs LKH20x=0.0350%
  - [A2_N16384 30s] MT_M16K_07 (Sierpinski · Otoki) s1: 8z=0.0300% vs LKH20x=0.0200%
  - [A2_N16384 30s] MT_M16K_07 (Sierpinski · Otoki) s2: 8z=0.0200% vs LKH20x=0.0150%
  - [A2_N16384 30s] MT_M16K_07 (Sierpinski · Otoki) s3: 8z=0.0250% vs LKH20x=0.0150%
  - [A2_N16384 30s] MT_M16K_09 (Conway · Life) s1: 8z=0.0150% vs LKH20x=0.0050%
  - [A2_N16384 30s] MT_M16K_09 (Conway · Life) s2: 8z=0.0250% vs LKH20x=0.0000%
  - [A2_N16384 30s] MT_M16K_09 (Conway · Life) s3: 8z=0.0200% vs LKH20x=0.0050%
  - [A2_N16384 30s] MT_M16K_10 (π × CA110 · Mostovi) s1: 8z=0.0250% vs LKH20x=0.0200%
  - [A2_N16384 30s] MT_M16K_10 (π × CA110 · Mostovi) s2: 8z=0.0200% vs LKH20x=0.0150%
  - [A2_N16384 30s] MT_M16K_10 (π × CA110 · Mostovi) s3: 8z=0.0400% vs LKH20x=0.0250%

## 6. Hardware Safety & `Hutter 1 GB ./comp9` Non-Interference Proof

- **Block 3b (`A2 N=16,384 lkh3014_20x`, ~10.8 GiB RAM) Windows Commit Guard:** `pre_commit=59.85%`, **`peak_commit=73.27%` (`<= 91%` hard limit)**, `post_commit=68.42%`, `aborted=False`. Cvetka `:18791` was temporarily paused via `ExternalGpuWatchdog` (Lease TTL + heartbeat) during Block 3b only and deterministically restored immediately afterward.

| Checkpoint | UTC Timestamp | PID 25 Alive | Core (`psr`) | `cg_cur` (GiB) | `oom_kill` | `run_1gb.log` Progress |
|---|---|:---:|---:|---:|---:|---|
| `PRE_BLOCK1_A1` | `2026-12-24T02:59:52Z` | YES | 21 | 8.643 | `0` | `progress 2.75 %` |
| `POST_BLOCK1_A1` | `2026-12-24T03:43:45Z` | YES | 21 | 8.558 | `0` | `progress 3.52 %` |
| `PRE_BLOCK2_A2_4K` | `2026-12-24T03:43:54Z` | YES | 21 | 8.558 | `0` | `progress 3.52 %` |
| `POST_BLOCK2_A2_4K` | `2026-12-24T04:15:12Z` | YES | 21 | 8.537 | `0` | `progress 3.85 %` |
| `PRE_BLOCK3A_A2_16K_MT` | `2026-12-24T04:15:22Z` | YES | 21 | 8.537 | `0` | `progress 3.85 %` |
| `POST_BLOCK3A_A2_16K_MT` | `2026-12-24T04:49:10Z` | YES | 21 | 8.554 | `0` | `progress 4.18 %` |
| `PRE_BLOCK3B_A2_16K_LKH20X` | `2026-12-24T04:49:43Z` | YES | 21 | 8.554 | `0` | `progress 4.18 %` |
| `POST_BLOCK3B_A2_16K_LKH20X` | `2026-12-24T05:09:57Z` | YES | 21 | 8.563 | `0` | `progress 4.40 %` |
