# WF-ToE / AC-WFP · Kanonični zamrznjeni protokol za neodvisne izračune F1–F3

- **Datum zamrznitve:** `2026-12-21 03:02 CET` (pred prvim zagonom simulacij)
- **Avtorji:** `BD × AI Lab` (predregistrirani zamrznjeni protokol za neodvisno izvedbo v Python/NumPy/SciPy)
- **Javni izvršljivi artefakti:** `run_wf_toe_f1_f3.py` (glavna simulacija) in `audit_f1_f3_independent.py` (neodvisni preverjalnik enačb, kontrol in meje ločljivosti merilnika).

---

## 1. Izračun F1 — $\ell_p$-sito in Herschel–Maxwellova Gaussova karakterizacija

- **Mreža eksponentov:** $p \in \{1.0, 1.1, 1.25, 1.5, 1.75, 1.9, 1.95, 2.0, 2.05, 2.1, 2.25, 2.5, 3.0, 3.5, 4.0\}$.
- **Del F1a (Normno sito pod linearnimi transformacijami):**
  - Glavni test: $45^\circ$ zasuk $R(\pi/4) = \frac{1}{\sqrt{2}}\begin{pmatrix}1 & -1\\ 1 & 1\end{pmatrix}$ na $v = (1,0)^\top$, kjer je eksaktno razmerje norm $\|R(\pi/4)v\|_p / \|v\|_p = 2^{1/p - 1/2}$ in odklon $\varepsilon_{45^\circ}(p) = |2^{1/p - 1/2} - 1|$; dodatno numerični maksimum $\varepsilon_{\max}(p) = \max_{\theta, \|v\|_p=1} |\|R(\theta)v\|_p - 1|$.
  - Kontrola: $90^\circ$ podpisana permutacija $P_{90} = \begin{pmatrix}0 & -1\\ 1 & 0\end{pmatrix}$ (Banach–Lamperti), kjer je $\|P_{90} v\|_p / \|v\|_p \equiv 1$ za vsak $p > 0$.
- **Del F1b (Herschel–Maxwellova karakterizacija):**
  - Dve neodvisni spremenljivki $X, Y \sim \text{i.i.d. } p_p(x) = \frac{p}{2\Gamma(1/p)} e^{-|x|^p}$.
  - Zasuk $(U, V) = R(\pi/4)(X, Y)^\top$: medsebojna informacija $I_p(U; V) = 2 H(U) - 2 H(X)$ (z eksaktnim $H(X) = \ln\!\frac{2\Gamma(1/p)}{p} + \frac{1}{p}$ in numerično konvolucijo $f_U(u) = \sqrt{2}(p_p * p_p)(\sqrt{2}u)$), neodvisno navzkrižno preverjeno z 2D kvadraturo $\iint p(u,v)\ln\frac{p(u,v)}{p(u)p(v)}\,du\,dv$.
  - Kontrola: pri $90^\circ$ zasuku je $I_p(X_{90^\circ}; Y_{90^\circ}) \equiv 0$ za vsak $p > 0$.
- **Merilo izida:** pri $p = 2.0$ obe krivulji $\varepsilon_{45^\circ}(2) \le 10^{-14}$ in $I_2(U; V) \le 10^{-10}$; pri vsakem $p \neq 2$ sta obe strogo pozitivni.
- **Meje sklepa (Stage I):** zahteva dodatno predpostavko zveznih linearnih izometrij, ki mešajo amplitude na celotnem prostoru (čez podpisane permutacije); neodvisnost osi in polna rotacijska simetrija sta *skupna* pogoja Gaussove karakterizacije, ne sopomenki; F1 **ne** izpelje Bornovega pravila niti izbire $\mathbb{C}$ nad $\mathbb{R}, \mathbb{H}$.

---

## 2. Izračun F2 — Prostorska difuzija v prvotnih koordinatah (brez premerjanja z $D^{-1/2}$)

- **Skupni zakon prehoda (leni naključni sprehod, $p_0 = 1/2$, brez bipartitnih nihanj):** $P = \frac{1}{2}I + \frac{1}{2}W$, kjer je $\sum_j W_{ij} = 1$. Vsi prostorski rezultati so v **prvotnih koordinatah** (brez $D^{-1/2}$).
- **Štirje primerjani grafi (+ negativna Lévy kontrola):**
  1. **Izotropna 2D kvadratna mreža ($k = 4$):** $N = 128 \times 128 = 16.384$ (in eksaktni odprti nosilec $[-t,t]^2$ za $t \le 120$), $A_{\mathrm{cell}} = 1$, sosedi $(\pm 1,0),(0,\pm 1)$ z utežjo $1/8$ vsak ($D = \frac{1}{8}I_2$).
  2. **Izotropna 2D trikotna mreža ($k = 6$):** $N = 128 \times 128 = 16.384$ (in odprti nosilec), bazna vektorja $\mathbf{e}_1=(1,0), \mathbf{e}_2=(\frac{1}{2}, \frac{\sqrt{3}}{2})$, **površina Voronoi celice $A_{\mathrm{cell}} = \frac{\sqrt{3}}{2}$**, 6 najbližjih sosedov na razdalji $1$ z utežjo $1/12$ vsak ($D = \frac{1}{8}I_2$).
  3. **Anizotropna utežena 2D kvadratna mreža ($k = 4$, Gaussova elipsa):** $N = 128 \times 128$, $A_{\mathrm{cell}} = 1$, $p_0 = 0.5$, $p_{\pm x} = 0.20$, $p_{\pm y} = 0.05$ ($D = \mathrm{diag}(0.20, 0.05)$, $\lambda_{\max}/\lambda_{\min} = 4.0$, $\eta_D = 3.0$).
  4. **Primerljivi naključni $k = 4$-regularni ekspander-graf enake velikosti ($N = 16.384$):** deterministično seme (`seed=20261221`, enostaven 4-regularni graf), izmerjena spektralna vrzel $1 - \lambda_2$, primerjan izrecno **pred mešanjem** ($t < t_{\mathrm{mix}}$, kjer $P_t(0,0) \gg 1/N$).
  5. **Dodatna negativna kontrola (1D/2D težkorepa Lévyjeva hoja, $\alpha = 1.5 < 2$, na odprtem nosilcu):** pokaže, da brez končne variance Gauss–$\pi$ atraktor odpove.
- **Ločeno poročane metrike:**
  - Celotni tenzor $D(t) = \frac{1}{2t}\mathrm{Cov}(X_t, Y_t)$ in $\eta_D(t) = \lambda_{\max}/\lambda_{\min} - 1$ v prvotnih koordinatah;
  - Oblika profila: $E_{\mathrm{Gauss,full}}(t)$, $E_{\mathrm{Gauss,iso}}(t)$ in centrirana presežna kurtoza $\kappa_{\mathrm{exc}}(t)$;
  - Lokalni povratek z izrecno normalizacijo na površino celice: $\hat{\pi}(t) = \frac{A_{\mathrm{cell}}}{4 t \sqrt{\det D(t)}\, P_t(0,0)}$ in spektralna dimenzija $d_s(t) = -2\frac{\ln(P_{t+1}(0,0)/P_{t-1}(0,0))}{\ln((t+1)/(t-1))}$.
- **Meje sklepa:** iz standardnega CLT ne sklepamo samodejno na lokalno limito; v `S8` ne razglašamo izpeljave Lorentzovega stožca `S4`; v `§21.3` ekspanderske kontrole ne enačimo z `D10`.

---

## 3. Izračun F3 — Štiri roke dinamične poravnave ($p_{\mathrm{amp}}$ proti $p_{\mathrm{diff}}$)

### 3.1 Roka 1 — Klasični Markov (`p = 1` na verjetnostih)
- 2D kvadratna lena Markovska hoja ($p_0 = 1/2, p_{\pm x} = p_{\pm y} = 1/8$) na eksaktnem odprtem nosilcu $[-t, t]^2$ za $t \in [1, 90]$.
- Poročamo $D(t)$, $\eta_D(t)$, $\beta$, $\kappa_{\mathrm{exc}}(t)$, $E_{\mathrm{Gauss,full}}(t)$, $E_{\mathrm{Gauss,iso}}(t)$ in strogo ločimo končni mikroskopski doseg $[-t, t]^2$ od zvezne difuzijske limite.

### 3.2 Roka 2 — Linearne $\ell_p$-izometrije pri $p \neq 2$
- Preverimo izrek Banach–Lamperti na $\ell_p(\mathbb{Z}^2) \otimes \mathbb{C}^2$:
  - (a) Podpisani/fazni premik $T_{\mathrm{shift}}|\mathbf{x}, s\rangle = e^{i\phi_s}|\mathbf{x}+\hat{e}_x, s\rangle$ ohrani $\|\cdot\|_p$ natančno za vse $p$, premakne težišče $\mu_x(t) = t$, a ohrani velikost nosilca in prostorsko varianco $\mathrm{Var}(X_t) \equiv \mathrm{Var}(X_0)$ (**premakne, ne razprši**).
  - (b) Lokalni razpršujoči korak $U_+(\pi/6, \pi/6)$ za $p \in \{1.25, 1.5, 2.0, 3.0, 4.0\}$ na bazi in mešanih stanjih ohrani $\|\cdot\|_p$ izključno pri $p = 2$.

### 3.3 Roka 3 — Test `A × B` na $T_B = U_+(\pi/6, \pi/6)$ za $p \in \{1.25, 1.5, 2.0, 3.0, 4.0\}$ in $t \in \{1, 2, 3\}$
- Začetno stanje: $\Psi_{AB}(0) = 2^{-1/p}|0\rangle_A\otimes\psi^{(+)}_B + 2^{-1/p}|1\rangle_A\otimes\psi^{(-)}_B$, kjer $\psi^{(+)}_B = |(0,0),\uparrow\rangle$ in $\psi^{(-)}_B = 2^{-1/p}(|(0,0),\uparrow\rangle + |(0,0),\downarrow\rangle)$.
- Kontrola pri $t = 0$: $\Delta_{\mathrm{W4}}(p, 0) \le 10^{-15}$ za $\mathcal{P}_Z$ proti $\mathcal{P}_I$.
- **`(3a)` Globalno proti vejnemu nelinearnemu normiranju:**
  - Poročamo $s_\pm = \|T_B^t \psi^{(\pm)}_B\|_p^p$, premik uteži vej $\Delta w = \frac{|s_+ - s_-|}{2(s_+ + s_-)}$, ter ločeno za **kraj (`pos`)** in **kraj + spin (`pos+spin`)**: $\mathrm{TV}(q_+^{(M)}, q_-^{(M)})$, produkt $\Delta w \cdot \mathrm{TV}$ in neposredno izmerjeno $\Delta_{\mathrm{W4}}^{(M)}$.
  - Tolerance: $\le 10^{-13}$ = `ZERO_PASS`, $\ge 10^{-4}$ = `MISMATCH_CONFIRMED` (za to konkretno pravilo, ne splošni izrek proti $p \neq 2$), vmes = `INCONCLUSIVE`.
- **`(3b)` Linearna kontrakcija $\widetilde{T}_B = c\,T_B$ s postselekcijo ($\perp$):**
  - Uporabimo strogo dokazano Riesz–Thorinovo zgornjo mejo $M_p \ge \|T_B\|_{p\to p}$ ($c = M_p^{-1}$) IN dodatno ocenimo spodnjo mejo empirične norme za primerjavo.
  - Preverimo: (i) nepogojno analitično ničlo $\Delta_{\mathrm{W4}}^{\mathrm{uncond}} \le 10^{-13}$ z vključenim izidom neuspeha $\perp$, (ii) pogojno analitično ničlo $\Delta_{\mathrm{W4}}^{\mathrm{cond,Bayes}} \le 10^{-13}$ ob pravilnem Bayesovem uteževanju $w_\pm = \frac{\tilde{s}_\pm}{\tilde{s}_+ + \tilde{s}_-}$, in (iii) ločeno poročamo delež preživetja $P_{\mathrm{surv}}(t) = \frac{1}{2}(\|\widetilde{T}_B^t \psi^{(+)}_B\|_p^p + \|\widetilde{T}_B^t \psi^{(-)}_B\|_p^p)$ za $t = 1..15$.

### 3.4 Roka 4 — Split-step $SU(2)$ sprehod + dekoherenčni kanal $\mathcal{E}_\gamma$ (`4a`, `4b`, `4c`)
- **Operatorja sektorjev:**
  $$W_\mu(\alpha_\mu, \pm\sigma_\mu) = R_z(-\tfrac{\alpha_\mu}{2})\, S_{+\mu}^{(\pm)}\, R_z(\alpha_\mu)\, S_{-\mu}^{(\pm)}\, R_z(-\tfrac{\alpha_\mu}{2}),$$
  kjer $P_{+\mu}^{(\pm)} = \frac{1}{2}(I \pm \sigma_\mu)$, $P_{-\mu}^{(\pm)} = \frac{1}{2}(I \mp \sigma_\mu)$, $S_{+\mu}^{(\pm)} = T_{+\mu} P_{+\mu}^{(\pm)} + I P_{-\mu}^{(\pm)}$, $S_{-\mu}^{(\pm)} = I P_{+\mu}^{(\pm)} + T_{-\mu} P_{-\mu}^{(\pm)}$.
  - Sektor **`4a+`**: $U_+ = W_y(\alpha_y, +\sigma_y) W_x(\alpha_x, +\sigma_x)$ ($\alpha_x = \alpha_y = \pi/6$).
  - Zrcalni sektor **`4a-`**: $U_- = W_y(\alpha_y, -\sigma_y) W_x(\alpha_x, +\sigma_x)$ ($\alpha_x = \alpha_y = \pi/6$) — obvezna preverba $P_-(x, y, t) = P_+(x, -y, t)$ do $\le 10^{-13}$!
  - Mešanica **`4b`**: 50:50 nesklopljena mešanica $U_+ \oplus U_-$ ($\alpha_x = \alpha_y = \pi/6$), t. j. $P_{4b}(x, y, t) = \frac{1}{2}(P_+(x,y,t) + P_-(x,y,t))$.
  - Anizotropna kontrola **`4c`**: $U_+ \oplus U_-$ pri $\alpha_x = 0, \alpha_y = \pi/3$ ($v_x = 1, v_y = 0.5$).
- **Začetno stanje:** nepolarizirano $\rho_0 = |(0,0)\rangle\langle(0,0)| \otimes \frac{1}{2} I_2$ v vsakem sektorju.
- **Dekoherenčni kanal:** $\mathcal{E}_\gamma(\rho) = (1-\gamma)\rho + \gamma\,\mathrm{diag}_{x,s}(\rho)$, $\rho_{t+1} = \mathcal{E}_\gamma(U \rho_t U^\dagger)$.
  - **Eksaktna metoda izračuna:** eksaktna obnovitvena konvolucija $P_{t+1} = (1-\gamma)^t G_{t+1} * P_0 + \sum_{k=1}^t \gamma(1-\gamma)^{t-k} G_{t+1-k} * P_k$ na nepoviti mreži (brez robnega ovitja!), **predhodno neodvisno potrjena proti polni matriki gostote $\rho_t$ do $\le 10^{-14}$ za $t = 1..6$** (in preverba kratkočasovne točke $t = 3, \gamma = 0.3$).
- **Tri ločene faze meritev v Roki 4:**
  1. **IR disperzija in mrežni odkloni ($\gamma = 0$):** $\omega(k_x, k_y)$ iz $\cos\omega = \frac{1}{2}\mathrm{Tr}\,\hat{U}(k_x, k_y)$ pri $\varepsilon = 10^{-5}$ (preverba ničelne vrzeli, ničelnega mešanega člena $k_x k_y$, kroga $v=\sqrt{3}/2$ pri $\pi/6$ in elipse $\sqrt{\cos^2\phi + 0.25\sin^2\phi}$ pri $(0, \pi/3)$) ter UV odklon $O(k^4)$ pri večjih $|k| \in \{0.2, 0.5, 1.0, 1.5\}$.
  2. **Sintetična umeritev merilnika (OBVEZNO PRED fizikalnimi teki!):**
     Na fiksni pol-celični mreži po $2\times 2$ celičnem filtru $\widetilde{P}(x+\tfrac{1}{2}, y+\tfrac{1}{2}) = \frac{1}{4}\sum_{\delta\in\{0,1\}^2} P(x+\delta_x, y+\delta_y)$ pri isti $\bar{\sigma}^2 \approx \mathrm{Var}(t_{\mathrm{end}})$:
     - `K_iso` ($\Sigma = a I_2$),
     - `K_ell` ($\Sigma = \begin{pmatrix}a & b\\ b & a\end{pmatrix}$, $b/a = 0.35$),
     - `K_cross` (50:50 mešanica $\pm b$ pri $b/a = 0.35$, IN naknadno še pri dejanski empirični poševnosti $r_* = |\rho_{xy}(t_{\mathrm{end}})|$ sektorja `4a` za določitev meje ločljivosti!).
  3. **Pozni difuzijski režim ($\gamma \in \{0.1, 0.2, 0.4\}$):**
     - Primarni pozni okni: $W_1 = [40, 60]$, $W_2 = [60, 90]$ ($t_{\max} = 90$). Če katerikoli $\gamma$ ne opravi vrat stacionarnosti pri $t_{\max} = 90$, dodatno zaženemo vnaprej določeno razširjeno okno $W_1' = [64, 96]$, $W_2' = [96, 144]$ ($t_{\max} = 144$) in jasno poročamo oba.
     - V prvotnih koordinatah poročamo: sredine $(\mu_x, \mu_y)$ za $U_+, U_-, U_+\oplus U_-$, celotni $D(t)$ ($D_{xx}, D_{yy}, D_{xy}, \rho_{xy}, \eta_D$), $\beta(W_1\to W_2)$, $\|\Delta D\|_F/\|D\|_F$, centrirano $\kappa_{\mathrm{exc}}(t) = \max_{\phi\in\{0^\circ, 45^\circ, 90^\circ, 135^\circ\}}|\frac{\mathbb{E}[(X_\phi-\mu_\phi)^4]}{3\mathrm{Var}(X_\phi)^2}-1|$, ter po fiksnem $2\times 2$ filtru $E_{\mathrm{Gauss,full}}(t)$ in $E_{\mathrm{Gauss,iso}}(t)$.
     - **Zaklenjeni pragovi:**
       - Stacionarnost: $|\beta(W_1\to W_2) - 1.0| \le 0.05$ IN $\|D(t_{\mathrm{end}}) - D(t_{\mathrm{mid}})\|_F / \|D(t_{\mathrm{end}})\|_F \le 0.05$ (sicer `NEDOLOČENO`).
       - 2D Gaussovost: `2D-GAUSS PASS` $\le 0.035$, `2D-GAUSS FAIL` $\ge 0.070$, vmes `NEDOLOČENO`.
       - Kurtoza: `KURTOSIS PASS` če $\max_{t\in W_1\cup W_2} \kappa_{\mathrm{exc}}(t) \le 0.05$ ALI ($\kappa_{\mathrm{exc}}(t_{\mathrm{end}}) \le 0.08$ in $\overline{\kappa}_{\mathrm{exc}}(W_2) < \overline{\kappa}_{\mathrm{exc}}(W_1)$); `KURTOSIS FAIL` če $\kappa_{\mathrm{exc}}(t_{\mathrm{end}}) \ge 0.10$ stabilno čez $W_1$ in $W_2$; vmes `NEDOLOČENO`.
       - Tenzorska izotropija: `ISOTROPIC PASS` če $\eta_D(t_{\mathrm{end}}) \le 0.02$; `ANISOTROPIC` če $\eta_D(t_{\mathrm{end}}) \ge 0.10$ stabilno čez $W_1, W_2$; vmes `NEDOLOČENO`.
     - **Stroga objava tudi ne-Gaussovega / nedoločenega izida:** če merilnik pri dejanski poševnosti $r_*$ ne loči mešanice `K_cross(r_*)` od enega Gaussa, zapišemo mejo ločljivosti in označimo kot `NEDOLOČENO`. Če dobimo izotropno kovarianco ($\eta_D \approx 0$), a ne-Gaussov štirikraki profil ($\kappa_{\mathrm{exc}}(45^\circ) \approx r_*^2 > 0$), ga objavimo kot rezultat brez glajenja ali dodajanja sklopitve. Kratkočasovne poševnosti **nikoli** ne pripisujemo Hallovemu učinku.
