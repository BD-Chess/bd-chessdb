# WF-ToE / AC-WFP · Neodvisna izvedba in revizija izračunov F1–F3

- **Datum:** `2026-12-21` (`03:24 CET`)
- **Avtorji:** `BD × AI Lab` (neodvisna ponovljiva implementacija iz nič v Python/NumPy/SciPy)
- **Kanonični zamrznjeni protokol (shranjen pred zagonom):** `CANONICAL_PROTOCOL_F1_F3_20261221.md`
- **Javni paket:** `run_wf_toe_f1_f3.py`, `audit_f1_f3_independent.py`, `results/wf_toe_f1_f3_results_20261221.json`, `results/wf_toe_f1_f3_independent_audit_20261221.json`.

---

## 1. Ukaz za ponovitev in preverjeni SHA-256 prstni odtisi

```powershell
$env:OMP_NUM_THREADS='2'; $env:OPENBLAS_NUM_THREADS='2'; $env:MKL_NUM_THREADS='2'; $env:NUMEXPR_NUM_THREADS='2'
python -u run_wf_toe_f1_f3.py
python audit_f1_f3_independent.py
```

- **Okolje:** Python `3.12.10`, NumPy, SciPy, Windows 11 (CPU-only, deterministična semena).
- **Skupni čas teka:** `664,8 s` (`F1: 0,93 s`, `F2: 0,45 s`, `F3 Unit + Arms 1–3: 0,6 s`, `F3 Arm 4 eksaktna obnovitvena konvolucija do t=144 za 3×γ × 4 sektorje: 662,76 s`).
- **SHA-256 artefaktov:**
  - `run_wf_toe_f1_f3.py`: `b74c4816a6f0df69b6e3775e648fa6d9623b09eca53f0dce6640eb9230b3c4d8`
  - `wf_toe_f1_f3_results_20261221.json` (`264.077 B`): `2efe178a568a7f5aa336a2544c557af67979af3ba1b42f98f265adc982371e55`
  - `wf_toe_f1_f3_independent_audit_20261221.json`: `3ebdf666caa95352b9657dcd131655f7027755c13e662f5a1594af20c3435abf`

---

## 2. Povzetek statusa vseh rok (F1–F3)

| Sklop / Roka | Status | Ključna meritev | Meja sklepa |
|---|---|---|---|
| **F1** ($\ell_p$-sito + Herschel–Maxwell) | **PASS** *(opomba: skriptna avtomatska kvadr. toleranca `1e-8` za špico $p=1$ je dala `8,96e-8`, neodvisna revizija `p1_MI_rel_err = 9,26e-7` → PASS)* | Pri $p=2$: $\varepsilon_{45^\circ} = 1,11\times 10^{-16}$, $I_{45^\circ} = 1,82\times 10^{-14}$ nat; $90^\circ$ podpisana permutacija: $\le 2,22\times 10^{-16}$ za **vse** $p$; pri vseh $p \neq 2$ sta oba strogo $> 0$ | Zahteva dodatno predpostavko zveznih linearnih izometrij, ki mešajo amplitude čez celoten prostor; neodvisnost osi in rotacijska simetrija sta **skupna** pogoja (ne sopomenki); ne izpelje Bornovega pravila niti $\mathbb{C}$ |
| **F2** (Prostorska difuzija v prvotnih koordinatah) | **PASS** | Kvadrat $k=4$: $\hat{\pi}(120) = 3,141481$, $d_s = 2,0001$; Trikotnik $k=6$ ($A_{\mathrm{cell}}=\sqrt{3}/2$): $\hat{\pi}(120) = 3,141519$ (brez $A_{\mathrm{cell}}$: $3,627513$!); Anizotropna elipsa: $\eta_D = 3,000$, $E_{\mathrm{full}} = 0,00359$, $E_{\mathrm{iso}} = 0,23784$, $\hat{\pi}(120) = 3,125952$; Ekspander $k=4, N=16.384$: $t_{\mathrm{mix}}=34$, pred mešanjem $d_s(2\to 20) = 1,51 \to 4,97$ brez platoja; Lévy $\alpha=1,5$: $d_s \approx 1,58 \neq 1,0$ | Brez $D^{-1/2}$ premerjanja; lokalna limita ni samodejna posledica standardnega CLT (zahteva normalizacijo $A_{\mathrm{cell}}$ in aperiodičnost); v `S8` ne izpelje Lorentzovega stožca `S4`; v `§21.3` ločena geometrijska kontrola (ni enaka `D10`) |
| **F3 · Enota & IR/UV** ($\gamma=0$, DM vs obnova) | **PASS** | Polna matrika gostote proti eksaktni obnovitveni konvoluciji ($t=1..6, \gamma=0,3$): $\max|\Delta P| = 1,94\times 10^{-16}$; zrcalna simetrija $P_-(x,y)=P_+(x,-y)$: $\le 6,94\times 10^{-18}$; vrzel pri $k=0$: `0,0`; mešani člen $k_x k_y$: `0,0`; UV $O(k^4)$ anizotropija: `0,042 %` pri $|k|=0,2$ → `2,303 %` pri $|k|=1,5$ | Kvadrat $[-t,t]^2$ je le meja mikroskopskega dosega (brez robnega ovitja), ne oblika fronte |
| **F3 · Roka 1** (Klasični Markov, $p=1$) | **PASS** | $D = 0,125\,I_2$, $\eta_D = 0$, $\beta = 1,0000$, $\kappa_{\mathrm{exc}}(90) = 0,00370$, $E_{\mathrm{Gauss,iso}}(90) = 0,00120$ | $\ell_1$ normalizira verjetnosti, ne kvantnih amplitud; Gaussov $p_{\mathrm{diff}} = 2$ ne zahteva kvantne $\ell_2$ norme |
| **F3 · Roka 2** (Linearne $\ell_p$-izometrije, $p \neq 2$) | **PASS** | Fazni premik: $\|\cdot\|_p$ napaka $\le 2,22\times 10^{-16}$, premakne $\mu_x: 0,5 \to 5,5$, $\Delta\mathrm{Var} \le 1,11\times 10^{-16}$; lokalni $U_+$ krši $\|\cdot\|_p$ za vsak $p \neq 2$ | Linearne $\ell_p$-izometrije pri $p \neq 2$ lahko stanje premaknejo, ne morejo pa ga razpršiti |
| **F3 · Roka 3a** (Nelinearno normiranje $A \times B$) | **PASS** (`p=2`: ZERO; `p≠2`: MISMATCH) | Pri $t=0$: $\Delta_{\mathrm{W4}} \le 1,67\times 10^{-16}$. Faktorizacija $\Delta_{\mathrm{W4}}^{(M)} \equiv \Delta w \cdot \mathrm{TV}$ drži do $< 10^{-14}$. Pri $p=2$: $\le 8,30\times 10^{-17}$ (`ZERO_PASS`). Pri $p \in \{1,25; 1,5; 3,0; 4,0\}$, $t \in \{1,2,3\}$: $\Delta_{\mathrm{W4}} \in [3,86\times 10^{-3}, 1,40\times 10^{-1}]$ (`MISMATCH_CONFIRMED` za `pos` in `pos+spin`) | Testira **izključno to konkretno nelinearno pravilo** $\Psi \mapsto T\Psi/\|T\Psi\|_p$, ni splošni izrek proti $p \neq 2$ |
| **F3 · Roka 3b** (Linearna kontrakcija + $\perp$) | **PASS** (analitična ničla + izmerjen $P_{\mathrm{surv}}$) | $\Delta_{\mathrm{W4}}^{\mathrm{uncond}} \le 3,47\times 10^{-16}$ in $\Delta_{\mathrm{W4}}^{\mathrm{cond,Bayes}} \le 1,52\times 10^{-16}$ za vse $p$. $P_{\mathrm{surv}}(15)$: pri $p=2$ je `1,0000`; pri $p=1,25/1,5/3/4$ pade na $3,1\times 10^{-6} / 2,0\times 10^{-4} / 1,3\times 10^{-10} / 2,7\times 10^{-20}$ (Riesz–Thorin) oz. $3,7\times 10^{-6} / 2,6\times 10^{-4} / 5,2\times 10^{-10} / 7,7\times 10^{-19}$ (empirična tesna meja) | Analitična ničla drži pri vseh $p$ z vključenim izidom neuspeha $\perp$ in Bayesovim uteževanjem; davek je izmerjeni padec $P_{\mathrm{surv}}(t)$ |
| **F3 · Roka 4a±** (Posamezna sektorja $U_+, U_-$) | **$\gamma=0,1$: INCONCLUSIVE_NONSTATIONARY**; **$\gamma=0,2$ (`[64–144]`) & $\gamma=0,4$ (`[40–90]`, `[64–144]`): ANISOTROPIC + 2D_GAUSS_PASS** | Zrcalna simetrija $P_-(x,y)=P_+(x,-y)$ do $6,94\times 10^{-18}$; sredine $\approx (0,0)$ ($\le 2,6\times 10^{-13}$). Poševnost v stacionarnem režimu ostane neničelna in raste z $\gamma$: pri $\gamma=0,2$ ($t=144$): $\rho_{xy}=0,0523$, $\eta_D=0,1104$, $E_{\mathrm{full}}=0,0114$; pri $\gamma=0,4$ ($t=144$): $\rho_{xy}=0,1983$, $\eta_D=0,4948$, $E_{\mathrm{full}}=0,0030$, $E_{\mathrm{iso}}=0,0663$ | Krožna IR disperzija pri $\gamma=0$ in $D_{xx}=D_{yy}$ ne zagotavljata izotropne difuzije pri $\gamma>0$; sektor ostane nagnjena Gaussova elipsa zaradi zrcalne asimetrije koraka $U_\pm$ (brez pripisovanja Hallovemu učinku!) |
| **F3 · Roka 4b** (50:50 zrcalna mešanica $U_+ \oplus U_-$) | **$\gamma=0,1$: INCONCLUSIVE_NONSTATIONARY**; **$\gamma=0,2$ (`[64–144]`) & $\gamma=0,4$ (`[40–90]`, `[64–144]`): `ISOTROPIC_PASS` za $D$, toda profil (en Gauss vs štirikraka mešanica) = `INCONCLUSIVE_BELOW_GAUGE_RESOLUTION_LIMIT`** | Kovarianca eksaktno izotropna ($\eta_D = 0,0000$, $D_{xy}=0$). Pri $\gamma=0,4$ ($t=144$) pa diagonalna kurtoza $\kappa_{\mathrm{exc}}(45^\circ, 135^\circ) = 0,0442$ (proti $0,0077$ pri $0^\circ$) in $E_{\mathrm{full}}=0,01092$ sledita točni meji štirikrake mešanice $r_*^2 = 0,1983^2 = 0,0393$ in $E_{\mathrm{full}}(K_{\mathrm{cross}}) = 0,00929$ (`3,6×` nad enim sektorjem `4a+` = `0,00300`) | Merilnik z zaklenjenima pragoma ($\kappa_{\mathrm{exc}} \le 0,05 / \ge 0,10$, $E_{\mathrm{full}} \le 0,035 / \ge 0,070$) **ne loči** mešanice pri $r_* \le 0,2236$ ($r_{\mathrm{kurt,fail}} = 0,3162$, $r_{\mathrm{TV,0.035}} = 0,3783$, $r_{\mathrm{TV,0.070}} = 0,5211$). Po protokolu meje ločljivosti je izid profila `NEDOLOČEN`, teoretični odtis $(b/a)^2$ pa jasno viden! |
| **F3 · Roka 4c** (Anizotropna kontrola $\alpha_x=0, \alpha_y=\pi/3$) | **$\gamma=0,1$: INCONCLUSIVE_NONSTATIONARY**; **$\gamma=0,2$ (`[64–144]`) & $\gamma=0,4$: ANISOTROPIC + 2D_GAUSS_PASS + 2D_GAUSS_ISO_FAIL** | Pri $\gamma=0,4$ ($t=144$): $D = \mathrm{diag}(0,9607; 0,1161)$, $\eta_D = 7,2780$, $\kappa_{\mathrm{exc}} = 0,0132$, $E_{\mathrm{full}} = 0,0127$ (`PASS`), $E_{\mathrm{iso}} = 0,3708$ (`FAIL`) | Pri nespremenjenem $p_{\mathrm{amp}}=2$ in ohranjeni pariteti ($D_{xy}=0$) ostane profil 2D Gaussova elipsa, krožna izotropija pa odpove |

---

## 3. Podrobne merilne tabele

### 3.1 Izračun F1 ($\ell_p$-sito in Herschel–Maxwell)

| $p$ | $\|R(45^\circ)e_1\|_p = 2^{1/p-1/2}$ | $\varepsilon_{45^\circ}(p)$ | $\varepsilon_{\max,\text{rot}}(p)$ | Kontrola $P_{90^\circ}$ | $I_{45^\circ}(U;V)$ [nat] |
|---:|---:|---:|---:|---:|---:|
| `1,00` | `1,41421356` | `4,142e-01` | `4,142e-01` | `2,22e-16` | `9,6800e-02` *(exact quad: `9,67998e-02`)* |
| `1,25` | `1,23114441` | `2,311e-01` | `2,311e-01` | `2,22e-16` | `4,1830e-02` |
| `1,50` | `1,12246205` | `1,225e-01` | `1,225e-01` | `2,22e-16` | `1,4728e-02` |
| `1,75` | `1,05075664` | `5,076e-02` | `5,076e-02` | `2,22e-16` | `2,9861e-03` |
| `1,95` | `1,00892610` | `8,926e-03` | `8,926e-03` | `2,22e-16` | `1,0241e-04` |
| **`2,00`** | **`1,00000000`** | **`1,110e-16`** | **`2,220e-16`** | **`0,00e+00`** | **`1,8208e-14`** |
| `2,05` | `0,99158261` | `8,417e-03` | `8,489e-03` | `1,11e-16` | `9,5204e-05` |
| `2,50` | `0,93303299` | `6,697e-02` | `7,177e-02` | `2,22e-16` | `7,0512e-03` |
| `3,00` | `0,89089872` | `1,091e-01` | `1,225e-01` | `2,22e-16` | `2,1115e-02` |
| `4,00` | `0,84089642` | `1,591e-01` | `1,892e-01` | `1,11e-16` | `5,2345e-02` |

### 3.2 Izračun F2 (Prostorska difuzija pri $t = 120$ v prvotnih koordinatah + ekspander pred mešanjem)

| Graf ($N = 16.384$, leni korak $p_0=1/2$) | $D$ v prvotnih koordinatah | $\eta_D$ | $\kappa_{\mathrm{exc}}$ | $E_{\mathrm{Gauss,full}}$ | $E_{\mathrm{Gauss,iso}}$ | $A_{\mathrm{cell}}$ | $\hat{\pi}(120)$ | $d_s$ |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Kvadratna izotropna ($k=4$) | $\mathrm{diag}(0,125; 0,125)$ | `0,0000` | `0,00278` | `0,00089` | `0,00089` | `1,0000` | **`3,141481`** | `2,0001` |
| Trikotna izotropna ($k=6$) | $\mathrm{diag}(0,125; 0,125)$ | `0,0000` | `0,00000` | `0,00001` | `0,00001` | `0,8660` ($\sqrt{3}/2$) | **`3,141519`** *(brez $A_{\mathrm{cell}}$: `3,627513`)* | `2,0001` |
| Kvadratna anizotropna elipsa ($k=4$) | $\mathrm{diag}(0,200; 0,050)$ | **`3,0000`** | `0,01944` | `0,00359` | **`0,23784`** | `1,0000` | **`3,125952`** | `2,0107` |
| Ekspander ($k=4$, pred mešanjem $t_{\mathrm{mix}}=34$, $\lambda_2(W)=0,8655$) | *ni evklidskih koordinat* | — | — | — | — | — | *brez platoja* | $1,51\to 4,97$ ($t=2..20$, narašča) |
| Lévy negativna kontrola (1D, $\alpha=1,5$) | *$\mathrm{Var}=\infty$* | — | — | — | — | — | *ni Gaussa* | `1,575` ($t=40..60$, teorija $4/3$, Gauss $=1,0$) |

### 3.3 Izračun F3 · Roka 3a (faktorizacija TV za `pos+spin` in `pos` pri $t = 1, 2, 3$)

| $p$ | $t$ | $\Delta w$ | $\mathrm{TV}_{\mathrm{pos+spin}}$ | $\Delta_{\mathrm{W4}}^{\mathrm{pos+spin}}$ | $\mathrm{TV}_{\mathrm{pos}}$ | $\Delta_{\mathrm{W4}}^{\mathrm{pos}}$ | Status |
|---:|---:|---:|---:|---:|---:|---:|---|
| `1,25` | `1 / 2 / 3` | `0,09465 / 0,07039 / 0,06611` | `0,3695 / 0,3124 / 0,2963` | `0,03497 / 0,02199 / 0,01959` | `0,3520 / 0,2423 / 0,2210` | `0,03332 / 0,01705 / 0,01461` | `MISMATCH_CONFIRMED` |
| `1,50` | `1 / 2 / 3` | `0,06571 / 0,04441 / 0,04191` | `0,4022 / 0,3510 / 0,3361` | `0,02643 / 0,01559 / 0,01409` | `0,3795 / 0,2429 / 0,2342` | `0,02494 / 0,01079 / 0,00982` | `MISMATCH_CONFIRMED` |
| **`2,00`** | `1 / 2 / 3` | **`5,55e-17 / 1,67e-16 / 1,67e-16`** | `0,4498 / 0,4218 / 0,4061` | **`4,25e-17 / 7,17e-17 / 8,30e-17`** | `0,4185 / 0,2097 / 0,2414` | **`1,99e-17 / 7,91e-17 / 5,17e-17`** | **`ZERO_PASS`** |
| `3,00` | `1 / 2 / 3` | `0,14474 / 0,03747 / 0,04907` | `0,4967 / 0,5170 / 0,4973` | `0,07189 / 0,01937 / 0,02440` | `0,4819 / 0,1941 / 0,2808` | `0,06974 / 0,00727 / 0,01378` | `MISMATCH_CONFIRMED` |
| `4,00` | `1 / 2 / 3` | `0,27481 / 0,02980 / 0,06673` | `0,5108 / 0,5404 / 0,5345` | `0,14037 / 0,01610 / 0,03567` | `0,5045 / 0,1297 / 0,2989` | `0,13865 / 0,00386 / 0,01994` | `MISMATCH_CONFIRMED` |

### 3.4 Izračun F3 · Roka 4 — Umeritev merilnika (`K_iso`, `K_ell`, `K_cross`) in meja ločljivosti

| Sintetična kontrola ($\bar{\sigma}^2 = 50$, fiksni $2\times 2$ filter) | $\eta_D$ | $\kappa_{\mathrm{exc}}(45^\circ)$ | $E_{\mathrm{Gauss,full}}$ | $E_{\mathrm{Gauss,iso}}$ | Razvrstitev po zaklenjenih pragih |
|---|---:|---:|---:|---:|---|
| `K_iso` ($\Sigma = a I_2$) | `0,0000` | `0,0000` | `0,00000` | `0,00000` | `ISOTROPIC_PASS`, `KURTOSIS_PASS`, `2D_GAUSS_PASS` |
| `K_ell` ($b/a = 0,35$) | `1,0769` | `0,0000` | `0,00001` | `0,11936` | `ANISOTROPIC`, `KURTOSIS_PASS`, `E_full PASS`, `E_iso FAIL` |
| `K_cross` ($b/a = 0,35$) | `0,0000` | **`0,1225`** | `0,02974` | `0,02974` | `ISOTROPIC_PASS`, **`KURTOSIS_FAIL`**, `E_full PASS` *(TV < 0,035 še pri 0,35!)* |
| `K_cross` ($r_* = 0,1983$, dejanski `4a` pri $\gamma=0,4, t=144$) | `0,0000` | `0,0393` | `0,00929` | `0,00929` | **`KURTOSIS_PASS` & `2D_GAUSS_PASS` → POD MEJO LOČLJIVOSTI!** |
| **Izračunana meja ločljivosti merilnika ($r = |b/a|$)** | — | $\le 0,05$: **$r \le 0,2236$**; $\ge 0,10$: **$r \ge 0,3162$** | $\le 0,035$: **$r \le 0,3783$**; $\ge 0,070$: **$r \ge 0,5211$** | — | Zaklenjeni pragovi ločijo `K_cross` od enega Gaussa šele pri $r \ge 0,3162$ (kurtoza) oz. $r \ge 0,5211$ (2D TV) |

### 3.5 Izračun F3 · Roka 4 (`4a+`, `4a-`, `4b`, `4c` v prvotnih koordinatah)

| $\gamma$ | Okno | Roka | $D_{xx}=D_{yy}$ oz. $(D_{xx}, D_{yy})$ | $D_{xy}$ | $\rho_{xy}$ | $\eta_D$ | $\beta_{W_2}$ | $\frac{\|\Delta D\|_F}{\|D\|_F}$ | $\kappa_{\mathrm{exc}}$ ($0^\circ / 45^\circ / 135^\circ$) | $E_{\mathrm{full}}$ | $E_{\mathrm{iso}}$ | Končni status |
|---:|---|---|---|---:|---:|---:|---:|---:|---|---:|---:|---|
| `0,1` | `[40–90]` | `4a+` / `4b` | `1,1919` | `-0,0173 / 0` | `0,0145 / 0` | `0,0294 / 0` | `1,1426` | `0,0562` | `4b: 0,137 / 0,086 / 0,086` | `0,0420` | `0,0420` | `INCONCLUSIVE_NONSTATIONARY` |
| `0,1` | `[64–144]` | `4a+` / `4b` | `1,2424` | `-0,0167 / 0` | `0,0134 / 0` | `0,0272 / 0` | `1,0850` | `0,0339` | `4b: 0,097 / 0,062 / 0,062` | `0,0276` | `0,0276` | `INCONCLUSIVE_NONSTATIONARY` |
| `0,2` | `[40–90]` | `4a+` / `4b` | `0,6371` | `-0,0345 / 0` | `0,0541 / 0` | `0,1145 / 0` | `1,0553` | `0,0222` | `4b: 0,063 / 0,043 / 0,043` | `0,0180` | `0,0180` | `INCONCLUSIVE_NONSTATIONARY` |
| `0,2` | `[64–144]` | `4a+` | `0,6477` | `-0,0339` | `0,0523` | `0,1104` | `1,0339` | `0,0136` | `+0,041 / +0,034 / +0,021` | `0,0114` | `0,0216` | `STATIONARY PASS`, **`ANISOTROPIC`**, `2D_GAUSS_PASS` |
| `0,2` | `[64–144]` | `4b` | `0,6477` | `0,0000` | `0,0000` | `0,0000` | `1,0339` | `0,0136` | `+0,041 / +0,029 / +0,029` | `0,0116` | `0,0116` | $D$: `ISOTROPIC_PASS`; profil: **`INCONCLUSIVE_BELOW_GAUGE_RESOLUTION_LIMIT`** |
| `0,4` | `[40–90]` | `4a+` | `0,3710` | `-0,0744` | `0,2006` | `0,5019` | `1,0128` | `0,0054` | `+0,012 / +0,023 / +0,000` | `0,0048` | `0,0680` | `STATIONARY PASS`, **`ANISOTROPIC`**, `2D_GAUSS_PASS` |
| `0,4` | `[40–90]` | `4b` | `0,3710` | `0,0000` | `0,0000` | `0,0000` | `1,0128` | `0,0052` | `+0,012 / +0,048 / +0,048` | `0,0122` | `0,0122` | $D$: `ISOTROPIC_PASS`; profil: **`INCONCLUSIVE_BELOW_GAUGE_RESOLUTION_LIMIT`** *(plato $45^\circ$ tik nad $r_*^2=0,0402$)* |
| `0,4` | `[64–144]` | `4a+` | `0,3725` | `-0,0739` | **`0,1983`** | **`0,4948`** | `1,0080` | `0,0034` | `+0,008 / +0,015 / +0,000` | `0,0030` | `0,0663` | `STATIONARY PASS`, **`ANISOTROPIC`**, `2D_GAUSS_PASS` |
| `0,4` | `[64–144]` | `4a-` | `0,3725` | **`+0,0739`** | **`0,1983`** | **`0,4948`** | `1,0080` | `0,0034` | `+0,008 / +0,000 / +0,015` | `0,0030` | `0,0663` | Zrcalna slika `4a+` ($\max|\Delta P| = 6,94\times 10^{-18}$) |
| `0,4` | `[64–144]` | `4b` | `0,3725` | `0,0000` | `0,0000` | `0,0000` | `1,0080` | `0,0032` | `+0,008 / +0,044 / +0,044` | `0,0109` | `0,0109` | $D$: `ISOTROPIC_PASS`; profil: **`INCONCLUSIVE_BELOW_GAUGE_RESOLUTION_LIMIT`** *(plato $45^\circ=0,0442$ tik nad $r_*^2=0,0393$)* |
| `0,2` | `[64–144]` | `4c` | `(1,9039; 0,1833)` | `0,0000` | `0,0000` | **`9,3852`** | `1,0363` | `0,0148` | `max = 0,0469` | `0,0118` | **`0,4125`** | `STATIONARY PASS`, **`ANISOTROPIC`**, `E_full PASS`, `E_iso FAIL` |
| `0,4` | `[64–144]` | `4c` | `(0,9607; 0,1161)` | `0,0000` | `0,0000` | **`7,2780`** | `1,0118` | `0,0050` | `max = 0,0132` | `0,0127` | **`0,3708`** | `STATIONARY PASS`, **`ANISOTROPIC`**, `E_full PASS`, `E_iso FAIL` |

---

## 4. Meje sklepa in pripis klasične matematike

1. **Klasična matematika (ni prispevek BD × AI):** karakterizacija Gaussa (Herschel 1850; Maxwell 1860), projekcija visokodimenzionalne sfere (Borel 1906; Poincaré 1912), togost linearnih $\ell_p$-izometrij (Banach 1932; Lamperti 1958), normirane ravnine (Gołąb 1932), maksimalna entropija Gaussa (Shannon 1948), kvantna teorija in $p=2$ (Gleason 1957; Hardy 2001; Aaronson 2004; Chiribella–D’Ariano–Perinotti 2011), lokalni CLT in ekspanderski grafi.
2. **Naša raziskovalna povezava (`WF-ToE / AC-WFP`):** združitev teh omejitev na štiri odprte točke programa (`Stage I`, `S8`, `§21.3`, `§23`) ter izvedba štirirokega dinamičnega preizkusa `F3`, ki neposredno meri, kdaj se amplitudni eksponent $p_{\mathrm{amp}}$ in difuzijski eksponent $p_{\mathrm{diff}}$ ujameta in kdaj se razideta.
3. **Kaj `F1–F3` NE dokažejo:**
   - Ne izpeljejo Bornovega pravila niti izbire kompleksnih amplitud $\mathbb{C}$ (zahteva ločeno načelo `W5`).
   - Ne dokažejo splošnega izreka proti vsem možnim dinamikam pri $p \neq 2$ (Roka `3a` ovrže konkretno globalno nelinearno normiranje; Roka `3b` ohrani analitično ničlo ob ceni padca $P_{\mathrm{surv}}$).
   - Ne izpeljejo Lorentzovega vzročnega stožca `S4` (difuzija je parabolična in prostorsko pozitivno-definitna).
   - Ne enačijo ekspanderske difuzijske kontrole v `§21.3` s kognitivno-organizacijskim testom `D10`.
   - Ne dokažejo enotnega globljega mehanizma, ki bi hkrati prisilil $p_{\mathrm{amp}} = p_{\mathrm{diff}} = 2$, niti ne izračunajo antropičnega faktorja $V_{\mathrm{RC}}$ v `§23`: ujemanje $p_{\mathrm{amp}}$ in $p_{\mathrm{diff}}$ ostaja preizkušena možnost pod navedenimi pogoji (vključno z zrcalno simetrijo, enakopravnostjo osi in končno varianco).
