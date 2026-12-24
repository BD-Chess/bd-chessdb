# 8zTSP Math Tours R1 · Wave-2 & Tir B Neodvisni `8zNAS` Verifikacijski Certifikat (`2026-12-24`)

- **Verdict:** **`PASS` (`137/137` verificiranih instanc: `75/75` Wave-2 galerija + `44/44` Wave-2 Arena-Ready + `4/4` Win↔Linux piloti + `14/14` Wave-1)**
- **Časovni žig (UTC):** `2026-12-24T01:29:47Z`
- **Neodvisna `0-Float` verifikatorja (`0` uvozov iz generatorja):**
  - Python (`verify_math_tour_8znas.py`): `SHA-256 = f3c18d655c2fc77ba2eaad3a7b95673637a001c5748b8906753e87a38f81880f`
  - Rust `u128` (`8znas_verify/src/main.rs`): `SHA-256 = f56d0ce5a3357fb2da1f8b697ce848f58dc18e6ca5e1dc2131c449fb1bb4ece0`
  - Windows binary (`8znas_verify.exe`): `SHA-256 = 5fd9392fa83351e6f785a29d51d25c37c06677be9699c3ec3a9497ca848fbfeb`
- **Negativne kontrole & varovalke:** `9/9 NEG FAIL-CLOSED PASS`, `TV-01..03 PASS`, `ZL-01..06` = **`0` kršitev**, `0-Float AST/SRC PASS`.
- **3D `D2_MIRROR3_GRAY_V1`:** **`512/512 PASS`** (vseh `8` 3-bitnih paritet × `64` sosedskih mask).
- **Tir B Ablacijski test geometrije:** **`15/15 PASS`** (`MW01, MW01_ODDPHASE, MW02, MW03, MW04` × `macro/meso/micro` — vsaka zamenjava spremeni kanonični `P_lex` SHA-256!).
- **Cross-Platform Win 11 (OMEN) ↔ Linux (`BD-VM`):** **`4/4 pilots (14/14 files) Win11 <-> Linux diff == 0 PASS`** (`MT_R1_0100` `e×DFS`, `MT_R1_0101` `MW01 Math World`, `MT_R1_0102` `3D D2`, `MT_R1_0103` `Rule 110`).
- **OddPhase `τ₂ₓ₂` (zlom `G100-BlockInverse`):** galerija `{'GAL-54_C21_ODDPHASE_4QUAD': 501953, 'GAL-69_MW01_ODDPHASE_2D': 761718}`, Arena-ready `{'GEN-C22_ODDPHASE_4QUAD_N16384': 500488, 'MW01_ODDPHASE_N16384': 770996, 'MW01_ODDPHASE_N4096': 761718, 'GEN-C22_ODDPHASE_4QUAD_N4096': 501953}`.

## Povzetek ključnih manifestov (`SHA-256`)

| Artefakt | SHA-256 |
| :--- | :--- |
| `wave2_arena_ready_blind_manifest` | `b730782ec439ac1b73b4787ddce920e10eb92bd0652b11e6d2fcd8d8cd4f66b7` |
| `wave2_arena_ready_oracle_manifest` | `0bef59ae908528039eea33e3681a276094da2ebd99f1f756d1982553d6307326` |
| `wave2_blind_manifest` | `06829fcdd596575635c60ce1c2b30091ed2fdfde989509d5de7fddfd6c72bf33` |
| `wave2_enrollment` | `0b86d5f6007bb60db917f20a1d13df7d2bd887b50e7f9402cf5642dc5cc6ebd4` |
| `wave2_gallery_oracle_manifest` | `3e1497707b63f9e0f94d69c8bf3f01cf496cb06256d3372a4b7adb97f22fc2c1` |
| `wave2_render_manifest` | `d0150caaa50f4d6b90365f5e11ee5c054bb9643e07e70331bbfaf509aea51d30` |

## Cross-Platform Pilot Bit-Exact Matrix (`Win 11 OMEN == Linux BD-VM`, `diff == 0`)

| Datoteka | SHA-256 (identičen na Win & Linux) |
| :--- | :--- |
| `blind/MT_R1_0100.tsp` | `d264a1c9aeae6dda0a53d1d2f54cf347205616c9484e70c073de59e92d0a1b76` |
| `blind/MT_R1_0101.tsp` | `dc79133982676cc6bb1599204845ce12be545e1c248b59207577dc805ebd12ac` |
| `blind/MT_R1_0102.tsp` | `fad5991ffe111012ca04d0b026fd66a60fe42988d4bae7ef4f154fc174de92e0` |
| `blind/MT_R1_0103.tsp` | `e5327fde401362e23c02c0df73ed0f53c5712bd132e3355e453445afe7a64368` |
| `blind/blind_manifest.json` | `815cca5841f8b0ab93d32ca9f00ba2335e97a27eec7d2030525c38796ad86afd` |
| `oracle/MT_R1_0100.generator_meta.json` | `7a1677aaf72cef1688ca0d6ddc4ed50d4edc9d7e07e0493d428859a41d069584` |
| `oracle/MT_R1_0100.opt.tour` | `6dbd113e2961b08361f7b7494e1e9850e19a2258021b9571f9822d398ed13ab6` |
| `oracle/MT_R1_0101.generator_meta.json` | `e6bfd0bbced374cab357feb5b543452628cb2e7e5acb68abf29b801fa4c4ef53` |
| `oracle/MT_R1_0101.opt.tour` | `8ebc1f8b6cdc1fc7610b00a8c17ae7b484e3d409ee7ae85d81a65d086946c385` |
| `oracle/MT_R1_0102.generator_meta.json` | `a2706544eaa166ba2f81157b77796270811072f9be473e8b3edccbb8fe3fda38` |
| `oracle/MT_R1_0102.opt.tour` | `305bcd0d32edf47fc3bb6620f07a7300ce004d6bc887b6a8ba1bfac1e8f15a33` |
| `oracle/MT_R1_0103.generator_meta.json` | `95cc014e3c08ecea4eced281046f16bd013a5ae363eab0b13ca518aae4b73465` |
| `oracle/MT_R1_0103.opt.tour` | `4b2b1810baa5941cdd18a93926161c07d38069863abaea07081d2c5b329b2e93` |
| `oracle/pilots_oracle_manifest.json` | `6ebe75636d7b2500d2a757e3abf95d60524cfd3a5a03602bb50106005d559609` |
