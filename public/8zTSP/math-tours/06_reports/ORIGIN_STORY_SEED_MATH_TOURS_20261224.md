# Izvorno seme — 8zTSP Math Tours R1 (`2026-12-23` → `2026-12-24`, BD × GD × AI8 Lab)

- **Datum izvornega semena:** `2026-12-23` (nadgradnja `Tir B Math Worlds & Conway Life`: `2026-12-23 23:41 CET`, popolna izvedba Wave-2 + `8zNAS`: `2026-12-24`)
- **Avtorja semena:** Bojan Dobrečevič (`BD`, *BD × AI Lab / AIM³ Institute*) & `GD`
- **Vloga v AI8 piramidi (`R6`):** Čist vzorčni primer **Nivoja 1** (spontana zamisel BD ↔ odziv AI ↔ zaostrovanje v ZBOR/fRHP → matematični dokazi → popolnoma neodvisna `0-Float` `8zNAS` verifikacija → poštena `R4` Arena).

## Kronologija rasti semena

1. **Seme BD (`2026-12-23`):** Iz π-labirintov je BD zastavil preprosto, globoko vprašanje:
   *»Zakaj samo π? Ali lahko iz drugih matematičnih konstant, celičnih avtomatov in determinističnih pravil ustvarimo še lepše geometrije in še zahtevnejše TSP instance z eksaktno dokazanim globalnim optimumom `L* = 100 × N`?«*
2. **Prvi korak GD (`R0`, read-only referenca):** GD je nemudoma zgradil prvi dve realni matematični turi (ne umetniško ilustracijo!):
   - `e_labyrinth.tsp` (`N = 3.196`, `L* = 319.600`, DFS po števki `e`)
   - `ca90_labyrinth.tsp` (`N = 3.552`, `L* = 355.200`, Rule 90 prostor-časovno drevo)
3. **Prvi val (`Wave-1`, `2026-12-23`):** Reprodukcija `R0` bit-na-bit (`SHA-256` identično) + razširitev na `14` preverjenih svetov (`π, e, φ, √2`, Rule `90/30/110/22`, Thue–Morse, Moore, Sierpiński, Langtonova mravlja, Conway Life, `π × CA110`) in prva poštena enojedrna **Tir A Arena** (`408/408 PASS` čez `8zTSP v82`, `LKH-3`, `NN+2opt`, `Grid-G100`).
4. **Drugi val + Tir B Math Worlds + Bogata družina Conway Life + 3D (`Wave-2`, `2026-12-24`):**
   - ZBOR-utrjena specifikacija `MATH_TOURS_R1_FULL_WAVE2_AND_ARENA_SPEC_20261223.md` (`fRHP` + 3-družinski ZBOR `Claude Sonnet`, `Codex/GPT`, `Gemini Skeptic` + `Meta-Carbon` sinteza).
   - **48 kanoničnih generatorjev** (`59` vstopnih točk) in **75 vizualno različnih verificiranih tur** (`GAL-01..GAL-68` iz Tabele 1.7B + `7` dodatkov Tir B & Conway Life `GAL-69..GAL-75`):
     * **8 konstant** s certificiranim celoštevilskim intervalom (`FRAC_ONLY`, `0-Float`, `.8zmc` cache, `16/16` SHA-256 potrjeno).
     * **12 ECA + 4 2D dinamike** + **posebej bogata družina Conway Life (`CL01..CL10` + `3D Life (x,y,t)`)** — favorit BD & GD.
     * **Tir B večpravilni svetovi (`Makro → Mezo → Mikro`)**: `MW01 (π × CA110 × Life)`, fazno zamaknjeni dvojček `MW01_ODDPHASE` (`τ₂ₓ₂ < 1.0`, zlomi `G100-BlockInverse`), `MW02 (e × CA30 obroč × 4 Langtonove mravlje)`, 5-pravilni `MW03 (π × φ-Sturmian × CA110 × Life × Hilbert)`, `MW04 (3D π × Life × CA110)`, ter `MW05 (Life × π)` in `MW06 (Life kontura × CA110)` — s potrjenim **`15/15` ablacijskim testom geometrije** (vsaka zamenjava makro/mezo/mikro pravila spremeni kanonični `P_lex` SHA-256!).
     * **3D val (`D1`, `D2_MIRROR3_GRAY_V1`, `D3`)**: `D1` z zaklenjenim `Anchor Leaf Pillar`, `D2_MIRROR3_GRAY_V1` s 3-bitno koordinatno zrcalno pariteto (`512/512` konfiguracij potrjenih) in `3D Conway Life (x,y,t)`.
   - **Popolna `8zNAS` `0-Float` neodvisna verifikacija:** samostojni Python (`pure int`) + Rust `u128` (`8znas_verify`, `0` zunanjih paketov, `0` uvozov iz generatorja), **`9/9 NEG FAIL-CLOSED PASS`**, **`0` zero-leak kršitev (`ZL-01..06`)**, **`Win 11 (OMEN) ↔ Linux (BD-VM)` `diff == 0`** na vseh 14 datotekah 4 pilotov (`MT_R1_0100..0103`), **`44` izenačenih `N=4.096 / 16.384` blind instanc** vpisanih v `05_arena/wave2_enrollment.json` ter **5 100 % offline CPU animacij (WebP+GIF)** + **0-VRAM interaktivni 3D & Tour Animator** (`viewer_3d_anim.html`).
