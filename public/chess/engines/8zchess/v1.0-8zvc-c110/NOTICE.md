# 8zChess (`8zVC` v1.0-c110) — Browser WebAssembly Engine Notice

**8zChess (`8zVC`)** is BD × AI Lab's clean-room chess engine compiled to WebAssembly (`wasm32-unknown-unknown`, `simd128`, single-thread worker). All search and NNUE evaluation run locally in the visitor's browser — zero server inference, zero API keys, zero `SharedArrayBuffer` requirement.

## Engine & Architecture

- **Engine:** `8zChess 1.0 (8zVC C110_CV)` — Phase-1 $K_8$ winner (`UseDccTm=true`, `DccEnableCollapse=true`, `DccEnableVolatile=true`, `DccEnableSustained=false`), pure `0-Float Q10` DCC Time Management (`ADSR` + `75/25 Non-Cannibal`) + MultiPV (`1–10`) + `searchmoves`.
- **Foundation (R5 attribution):** Built on the clean **MIT-licensed** [`cosmobobak/viridithas` v20.0.0](https://github.com/cosmobobak/viridithas) Rust engine (`commit 0631113e2215714c54d397cce9a8caebc5e6f8ee`) by Cosmo Bobak.
- **NNUE Network:** `viridithas.nnue.zst` (`v109`, `52,442,657` bytes, `SHA-256: 066c172e22c25ee3d3b4084ad44ff761426f906a9c536cabd0127d17413d0585`), distributed as three `< 20 MB` chunks (`viridithas.nnue.zst.part0/.part1/.part2`) and decompressed in-browser via pure-Rust `ruzstd`.
- **Browser Memory Cap:** Transposition table `Hash` is strictly capped to `<= 64 MiB` (default `16 MiB`) for desktop and mobile browser stability.
- **Determinism Verification:** Canonical 50-position `bench 14` in browser `wasm32-simd128`: **`3,749,873` nodes** (100% bit-exact match to native x86-64 AVX-512 and AVX2 builds).

## Licenses (Zero GPL / AGPL Contamination)

- **Engine Code License:** [MIT License](./LICENSE) (Viridithas v20.0.0 foundation © Cosmo Bobak; 8zChess / 8zVC modifications © Bojan Dobrečevič & BD × AI Lab).
- **NNUE Network License:** [CC0 1.0 Universal (Public Domain Dedication)](./NETWORK_LICENSE_CC0.txt).
- **File Integrity Manifest:** [manifest.json](./manifest.json).
