# Zemljevid javnih virov

Pregledano 2026-12-26 iz javnega repozitorija BD-Chess/bd-chessdb. Poti so izhodišča za branje, ne zagotovilo trenutnega stanja objave. Ohrani dejansko velikost črk na GitHub Pages. Pri zrcalni objavi upoštevaj osnovno pot gostitelja.

| Področje | Javni začetni vir | Pri podrobnostih išči |
|---|---|---|
| Prvi obisk & 7 animacij (`1/7–7/7`) | https://www.mdlxdcc.org/ | 7 interaktivnih hero animacij (`1/7` Finski trojček, `2/7` CFH-Muse 3D `[A] Sync`, `3/7` 8zC-AI-H 100 MB, `4/7` 8zAI × RoSE, `5/7` Digital Claustrum, `6/7` Pi by Area, `7/7` 8z Generative Pattern) |
| Živi status celotne hiše (41/86) | https://www.mdlxdcc.org/status/ | verificirane 2026-12-26 rezultate, baseline vs delta |
| CFH-Muse 3D · Prostor misli (`AC0`) | https://www.mdlxdcc.org/cfh-muse/ | 0-Float WASM EEG/fNIRS PWA, otoke `[D] Dih`, `[S] Spanje`, dvignjeni `[A] Sync` (`AC sync`, delovna N=1 raziskovalna oznaka pod `AC0`, 0 surove biometrije, brez medicinskih trditev), `(dwPLI_α, Ψ_8z·MDL, Bitshift-MSE)` |
| CFH-Muse Sleep (OLED PWA) | https://www.mdlxdcc.org/cfh-muse/sleep/ | lokalni minimalistični nočni snemalnik za iPhone/Bluefy |
| 8zC · 6 stebrov kompresije | https://www.mdlxdcc.org/8zC/ | kanonično drevo 6 stebrov (`8zC-C`, `8zC-M`, `8zC-AI`, `8zC-DNA`, `8zC-K`, `8zC-exp`) in WASM preizkus (`/8zC/8zC.html`) |
| 8zC Rezultati & R4 primerjave | https://www.mdlxdcc.org/8zC/results/ | Silesia, Hutter, `8zNAS` SHA-256 meritve in poštene R4 primerjave |
| 8zC-DNA (0 B uteži) | https://www.mdlxdcc.org/8zC/DNA/ | samorastoči 0-Float kodek (`E43F1WX = 38.451.390 B`, pod `zpaq -m5`, `8zNAS PASS`) |
| 8zC-AI-H / Hutter & Silesia | https://www.mdlxdcc.org/8zC/Hutter/ | 100 MB `enwik8` (`S2 = 10.813.431 B`), `8zSilesia-Hybrid V6.1` (`25.243.390 B` S2 kandidat) |
| 8zC-K (100:1 obnova znanja) | https://www.mdlxdcc.org/8zC/K/ | deterministična 100:1 obnova s `page_id` sledjo in 0 halucinacijami |
| 8zTSP Tekma (Finska, Nikaragva, Gaia, Svet) | https://www.mdlxdcc.org/tsp/race | `fi1437195` (108.723,84 km v 1 h WASM), `nu3496` (96.132 v 3,914 s), `gaia2079471`, `world1904711`, `p12_pool4_hgpx2`, `z8tsp_ms_v2`, `/tsp/pi/` |
| 8zAI & Lokalni modeli | https://www.mdlxdcc.org/8zAI/ | `Cvetka-R1-27B`, `AI8-GaMS3-12B`, `RoSE v2.2`, `284B DS4`, `/local-ai/` |
| 8zMind / 8zMMM | https://www.mdlxdcc.org/BDxAI/8zmind/ | neprekinjeno misleči lokalni AI (`WAKE/NREM/Dream`, kratki v0.4 pilot `8/8 PASS`) |
| AI8 & AI8E | https://www.mdlxdcc.org/AI8E/ | evolucijsko sito `F0→F1→F2`, `AI8-SEED`, `/AI8/`, `/8zNAS/`, `/BDxAI/teamwork/` |
| ChessDCC & 8zVC (8zChess) | https://www.mdlxdcc.org/chess/ | šah + DCC, čistosobni 8zVC raziskovalni motor (MIT Viridithas baza, fastchess SPRT, zasebni IP) |
| HAI8 & Zgodba & E-knjiga | https://www.mdlxdcc.org/BD/zgodba/ | `/BD/story/`, `/BD/knjiga/`, `/BDxAI/`, `/hai8/`, `/BDxAI/fleet/` |
| Civilni fizikalni koncepti (`TRL 1–2`) | https://www.mdlxdcc.org/crp/HTH.html | `HTH`, `LIFT-RING CR` (`/crp/Lift_Ring_CR.html`), `LIFT-BELT` (`/crp/Lift_Belt_Propulsor.html`), `3D-WAVe` (`/3d-wave/`), `DGTE` (`/crp/DGTE.html`) — strogo `MODEL_PASS ≠ EXPERIMENT_PASS` |
| Metoda MDL×DCC | https://www.mdlxdcc.org/crp/MDLxDCC.html | definicije, obseg posameznih trditev |
| WF-ToE / AC-WFP & CFH (R&D) | https://www.mdlxdcc.org/crp/ToE.html | `/crp/AC-WFP.html`, `/crp/Physics_CFH_MDLxDCC.html`, `/BD/BD_CCH_Foundations.html` |
| Celoten portfelj | https://www.mdlxdcc.org/index-atlas.html | povezava do konkretnega projekta |
| Trip & Sudoku | https://www.mdlxdcc.org/trip/demo?lang=en | `/crp/AI8_Sudoku_R6.html` |
| Nara, Umetnost, Glasba | https://www.mdlxdcc.org/Nara/ | `/Nara/illuminara-visual-series.html`, `/Art/`, `/AC/`, `/Someone/` |

## 7 hero animacij na vstopni strani (`https://www.mdlxdcc.org/`)

Vstopna stran ima **7 interaktivnih animacij (`1/7`–`7/7`; prej jih je bilo 6, zato se vprašanje o »animaciji 2/6« nanaša na `2/7`):**
1. **`1/7` Finski trojček (`8zTSP`):** 108.723,84 km v 1 h na telefonu v WASM (pod 1h LKH 108.802 km) + `.json.8zc` + `.tsp.8zc`.
2. **`2/7` CFH-Muse 3D · Prostor misli (`[A] Sync`):** 3D fazna kocka `(dwPLI_α, Ψ_8z · MDL, Bitshift-MSE)` s tremi proceduralnimi otoki: **`[D] Dih`** (cian, naravno dihanje), **`[S] Spanje`** (indigo, počitek) in dvignjeni **`[A] Sync`** (`AC sync`, oranžna zgornja raven `ΔY` — delovna raziskovalna oznaka N=1 pod `AC0`, brez medicinskih trditev, 0 B surove biometrije; polna lokalna 0-Float WASM aplikacija na `/cfh-muse/`).
3. **`3/7` 8zC-AI-H · 100 MB `enwik8`:** `#1` med testiranimi `S2 = 10.813.431 B` (`0,8651 bpc`, `SHA-256 PASS`), celoten paket `S = 11.443.503 B`.
4. **`4/7` 8zAI × RoSE:** modularni lokalni LLM (`27B–420B` na enem 24 GB prenosniku) + deterministični 100:1 kristal dejstev `RoSE v2.2 + 8zC-K`.
5. **`5/7` Digital Claustrum:** 3 Lorenzovi sistemi × ena prilagodljiva sklopitev (`8Z OS`).
6. **`6/7` (prej `5/6`) Pi by Area:** `k`-kotnik × `n` zasukov (`A_union/r² → π`) + dodatek mnogovesolje geometrij.
7. **`7/7` (prej `6/6`) 8z Generative Pattern:** rozeta iz ene zamaknjene elipse skozi 48 zasukov.

## Osnovni besednjak

- MDL: Minimum Description Length; pri konkretni izvedbi preveri vključeni model, ostanek, dekoder, izjeme in stroške.
- DCC: Dynamic Complexity Controller. To ime ne pomeni samodejno Digital Claustrum Controller.
- `[A] Sync` (`AC sync`) v CFH-Muse 3D: delovna raziskovalna oznaka N=1 pod `AC0` za dvignjeno zgornjo 3D raven v faznem prostoru `(dwPLI_α, Ψ_8z · MDL, Bitshift-MSE)`; ni medicinska diagnoza in ne uporablja surovih osebnih posnetkov na spletu.
- 8Z: družina pristopov in projektov; natančen pomen preveri v konkretni domeni.
- Nara in Illuminara sta ločeni pripovedni kontinuiteti; preveri konkretno besedilo pred sklepanjem o svetu, spominih in močeh.
- AI8 / AI8-OS je širša arhitektura kontinuitete in raziskovalnega dela; ime modula ni dokaz njegove izvedbe.

## Iskanje novih ali preimenovanih strani

Za področje, ki ga zgornja tabela ne pokrije, najprej preveri `/status/`, atlas ali aktualni javni indeks. Uporabi povezavo, ki je dejansko navedena, namesto zaporedja ugibanih URL-jev.

Javna izhodišča:
- https://www.mdlxdcc.org/status/
- https://www.mdlxdcc.org/llms.txt
- https://www.mdlxdcc.org/site-search-index.json
- https://github.com/BD-Chess/bd-chessdb/tree/main/public

Indeks llms.txt ima lahko starejši datum kot projektne strani. Ne prenašaj njegovega zgodovinskega statusa kot današnje stanje.
