# 8zChess (`8zVC` v1.1-8zvc-mt) — Multi-Threaded Browser WebAssembly Engine Notice

**8zChess (`8zVC` v1.1-mt)** is BD × AI Lab's clean-room chess engine compiled to multi-threaded WebAssembly (`wasm32-unknown-unknown`, `+simd128,+atomics,+bulk-memory,+mutable-globals`, `SharedArrayBuffer` Lazy SMP `1..32` threads, `Hash 1..256 MiB`, zero-teardown `< 2 ms` atomic `stop()`).

## Engine & Architecture

- **Engine:** `8zChess 1.1 (8zVC C110_CV)` — Phase-1 $K_8$ winner (`UseDccTm=true`, `DccEnableCollapse=true`, `DccEnableVolatile=true`, `DccEnableSustained=false`), pure `0-Float Q10` DCC Time Management + Lazy SMP (`1..32` threads) + MultiPV (`1–10`) + `searchmoves`.
- **Foundation (R5 attribution):** Built on the MIT-licensed [`cosmobobak/viridithas` v20.0.0](https://github.com/cosmobobak/viridithas) Rust engine (`commit 0631113e2215714c54d397cce9a8caebc5e6f8ee`) by Cosmo Bobak.
- **NNUE Network (Zero Duplication):** Reuses the existing CC0-1.0 `viridithas.nnue.zst.part0..2` (`v109`, `52,442,657` bytes, `SHA-256: 066c172e22c25ee3d3b4084ad44ff761426f906a9c536cabd0127d17413d0585`) from `../v1.0-8zvc-c110/`.
- **Determinism Verification:** Canonical 50-position `bench 14` (`1T`): **`3,749,873` nodes** (100% bit-exact match to native x86-64 AVX-512/AVX2, ARM64 NEON, and `v1.0-8zvc-c110`).
- **Safe Fallback:** Automatically falls back to single-threaded `v1.0-8zvc-c110` when `crossOriginIsolated` / `SharedArrayBuffer` is unavailable.

## Licenses (Zero GPL / AGPL Contamination)

- **Engine Code License:** [MIT License](./LICENSE) (Viridithas v20.0.0 foundation © Cosmo Bobak; 8zChess / 8zVC modifications © Bojan Dobrečevič & BD × AI Lab).
- **NNUE Network License:** [CC0 1.0 Universal (Public Domain Dedication)](./NETWORK_LICENSE_CC0.txt).
