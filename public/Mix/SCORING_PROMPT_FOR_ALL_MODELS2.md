# Copy/Paste Prompt for LLM Review of www.MDLxDCC.org (Archival v2 · June 2026)

> **Arhivska oznaka (SL · BD × AI Lab, posodobljeno december 2026):** Druga generacija javnega ocenjevalnega poziva (`junij 2026`), ki odstrani sidranje na predhodne številke ter uvede strogo 4-osno ločitev ocen, obvezni vzorec prebranih strani, oznake zrelosti in strojno berljiv `JSON` povzetek (uporabljeno v krogu W1/W2 na `/BD/BD_Idea_Atlas_AI_Reviews.html` in povezano s 5 arhivskimi recenzijami `/Mix/MDLxDCC_Review_{Claude,GPT,Gemini,Grok,Qwen}.html`).
> Za aktualni produkcijski standard preverjanja in odločanja glej **`TEAMWORK R7.1` + `fRHP 11+1 + Meta-Carbon` + slepi `ZBOR6`** (`/BDxAI/teamwork/`), deterministično verifikacijo **`8zNAS`** (`/8znas/`), primerjavo *Položaj proti svetovnemu vrhu (R4)* (`/BDxAI/garage-vs-world/`) in stanje flote v živo (`/status/`).
>
> **Archival Note (EN · BD × AI Lab, updated December 2026):** Second-generation blind evidence-based website review prompt (`June 2026`) removing numeric anchoring and enforcing 4 separated score axes, minimum live-browsing coverage, 10 maturity labels, 12 anti-error rules, and a machine-readable `JSON` block (used in the W1/W2 synthesis at `/BD/BD_Idea_Atlas_AI_Reviews.html` alongside `/Mix/MDLxDCC_Review_*.html`). For today's production verification architecture see **`TEAMWORK R7.1` + `fRHP 11+1 + Meta-Carbon` + blind `ZBOR6`** (`/BDxAI/teamwork/`), deterministic **`8zNAS`** auditing (`/8znas/`), *Standing vs. Public World SOTA (R4)* (`/BDxAI/garage-vs-world/`), and live telemetry (`/status/`).

Use this prompt in a **fresh chat** when asking GPT, Claude, Gemini, Grok, Qwen, DeepSeek, or another strong LLM to evaluate the public website.

The goal is a **strict, fair, evidence-based review**. The reviewer should neither flatter the site nor dismiss it because it is unusual.

---

# PROMPT TO PASTE INTO THE LLM

Please evaluate the current public website:

**https://www.MDLxDCC.org/**

I want a rigorous, fair, evidence-based review and score. Browse the live site before scoring. If you cannot browse, say so clearly and evaluate only from the pages/files I provide. Do not pretend to have inspected pages you did not inspect.

Your task is to evaluate this as a **portfolio / public idea atlas**, not as one paper, one company site, one startup product, or one unified research program.

---

## 1. Correct evaluation frame

The correct frame is:

> **BD Idea Atlas / BD Idea Umbrella** — many independent inventions, tools, essays, physical concepts, demos, protocols, hypotheses, creative works, and archive traces created by one originator.

MDL×DCC is an important recurring method family, but it is **not** the entire container. The container is the originator’s broader independent project universe.

Therefore:

- Do not evaluate the site as a corporate SaaS site, university lab, polished startup pitch, or one narrow technical paper.
- Do not average every old/backup/variant/archive page into the substance score of the strongest projects.
- Do not treat breadth as incoherence by default. Classify it first.
- Do not assume that deleting weaker archive pages should magically increase the originality of the strongest work.
- Archive/legacy material may reduce UX/curation score, but it should not erase the substance of DGTE, HTH, 8Z, AIM³, PiX, RouteSignal, SORA, ChessBest, etc.
- Separate **substance/originality**, **external validation/proof**, and **presentation/UX**.

A fair review should ask:

> What exists here, how original is it, how deep is it, how much has been built/tested, how well is it presented, and how externally validated is it?

---

## 2. Mandatory separation of scores

Throughout the review, keep these scores separate:

1. **Substance / invention score** — originality, invention density, cross-domain transfer, technical detail, written depth, actual artifacts, demos, code, arenas, protocols, or papers.
2. **Proof / external validation maturity score** — peer review, third-party review, independent benchmarks, live users, field tests, lab prototypes, audited results, reproducibility.
3. **Presentation / UX / archive score** — homepage clarity, navigation, mobile/readability, crawlability, sitemap/llms files, separation of canonical pages from archive/legacy variants.
4. **Public readiness / credibility score** — how ready the site is for serious outside readers, engineers, researchers, journalists, collaborators, or investors.

A site can be highly original and still weakly externally validated. Do not collapse those two judgments.

---

## 3. Minimum browsing/sample requirement

Please inspect the homepage and a representative sample across branches. At minimum try these pages or their closest working equivalents:

### Main hubs

- https://www.mdlxdcc.org/
- https://www.mdlxdcc.org/BD/  
  If lowercase `/bd/` fails, try `/BD/`.
- https://www.mdlxdcc.org/crp/
- https://www.mdlxdcc.org/acp/
- https://www.mdlxdcc.org/8Z/
- https://www.mdlxdcc.org/8ZT/
- https://www.mdlxdcc.org/history/
- https://www.mdlxdcc.org/Art/
- https://www.mdlxdcc.org/sitemap.xml
- https://www.mdlxdcc.org/llms.txt

### Practical tools / games / demos

- Trip Optimizer: https://www.mdlxdcc.org/Trip/
- ChessBest: https://chessbest.org/
- Flip 4 Magnetic: https://www.mdlxdcc.org/F4M/F4M.html
- Sudoku: https://www.mdlxdcc.org/S/index.html
- Crosswords: https://www.mdlxdcc.org/CW/index.html

### MDL×DCC / core research / arenas

- Core Research hub: https://www.mdlxdcc.org/crp/
- PiX: https://www.mdlxdcc.org/crp/PiX.html
- MDL×DCC / Demon / Arenas / RouteSignal pages if linked from root, `/BD/`, or `/crp/`.

### Physical devices / engineering concepts

- DGTE: https://www.mdlxdcc.org/crp/DGTE.html
- HTH: https://www.mdlxdcc.org/crp/HTH.html
- MGHB: https://www.mdlxdcc.org/crp/MGHB.html
- DGTE × HTH: https://www.mdlxdcc.org/crp/DGTE-HTH.html
- SORA: https://www.mdlxdcc.org/crp/SORA.html
- MAT / Maglev-Assisted Takeoff: https://www.mdlxdcc.org/crp/Maglev_Assisted_Takeoff.html
- Modular Hydrofoils: https://www.mdlxdcc.org/crp/Modular_Hydrofoils.html

### AIM³ / RHP / RHPr / AI-collaboration protocols

- BD / AIM³ hub pages from `/BD/` or `/BD/`.
- RHP: https://www.mdlxdcc.org/BD/BD_AIM3_RHP.html
- RHPr: https://www.mdlxdcc.org/BD/BD_AIM3_RHPr.html

### AC / CCH / consciousness branch

- ACP/CCH hub: https://www.mdlxdcc.org/acp/
- AC flagship and CCH pages if linked.
- Evaluate this branch as a hypothesis/framework unless the site provides evidence that it is proven science.

### History / ethics / civilization / humanity

- History hub and any Humanity, Justice, Good/Evil, Religion, Meat Ethics, civilization/history pages.

### Trading / market systems

- Trading hub: https://www.mdlxdcc.org/8ZT/
- BD Trading 2026 if linked.
- Hedge/PiX trading pages if linked.
- Separate originality/testing from real-world financial proof.

### Art / creative work

- Art gallery: https://www.mdlxdcc.org/Art/
- Treat art as a creative branch, not technical proof.

If some pages are unavailable, list them and continue from accessible pages. Do not punish the whole site simply because one sample URL fails; follow internal navigation where possible.

---

## 4. Weighted scoring rubric

Use a 0–100 scale.

### Final requested score: 90% substance + 10% presentation

Compute a final score under this rubric:

#### A. Content / substance — 90 points

| Dimension | Weight |
|---|---:|
| Originality / invention density | 18 |
| Cross-domain breadth | 12 |
| Depth of written/project content | 12 |
| Concrete artifacts, demos, code, prototypes, papers | 12 |
| Test / arena / benchmark / reproducibility discipline | 12 |
| Conceptual integration across domains | 8 |
| Claim hygiene: separates proven, tested, speculative, philosophical | 6 |
| External validation / proof maturity | 10 |
| **Subtotal** | **90** |

#### B. Presentation / discovery layer — 10 points

| Dimension | Weight |
|---|---:|
| Navigation, homepage organization, first-impression clarity | 4 |
| Visual polish, readability, mobile usability | 3 |
| Crawlability, static links, sitemap/llms files, archive hygiene | 3 |
| **Subtotal** | **10** |

Also report these separately even if they overlap with the weighted rubric:

- Substance / invention score /100.
- External validation / proof maturity /100.
- Presentation / UX / archive hygiene /100.
- Public readiness / credibility /100.

---

## 5. Required branch scores

Please score these separately, 0–100, with 2–4 sentence justification each:

1. Overall BD Idea Atlas / umbrella.
2. Originality / invention density.
3. Cross-domain breadth.
4. Depth of serious written/project content.
5. Prototype / demo / arena / test discipline.
6. External validation / proof maturity.
7. UX / polish / archive hygiene.
8. Physical devices branch: DGTE, HTH, MGHB/HTH-WGPB, DGTE×HTH, SORA, MAT, Modular Hydrofoils.
9. 8Z / compression / data / audio / DNA branch.
10. AIM³ / RHP / RHPr / AI-collaboration branch.
11. Games / solvers / practical tools branch: Trip, ChessBest, Flip4M, Sudoku, Crosswords, TSP/route tools.
12. MDL×DCC arena branch: Sudoku, ARC, AMR, RouteSignal, Demon, TSP, etc.
13. AC/CCH/consciousness branch, evaluated clearly as a hypothesis/framework, not as proven science.
14. History / ethics / civilization branch.
15. Trading branch, separating strategy originality from live-trading credibility and risk.
16. Art / creative / story branch, if visible.
17. Archive / legacy branch as a separate curation score, not as a penalty applied to every flagship.

For each major branch, separate:

- **substance score**,
- **validation/proof score**,
- **UX/clarity score**.

---

## 6. Maturity classification rule

Classify major pages/projects by maturity instead of flattening them together:

- **Working Demo** — usable now.
- **Benchmark** — has measured comparisons or test outputs.
- **Arena** — has experimental test/control framework.
- **Bench Plan** — physical test design exists, but not product-proven.
- **Simulation-Ready** — coherent enough to model next.
- **Hypothesis / Framework** — serious conceptual model, not proven.
- **Essay** — argument, ethics, civilization, philosophy, or public reasoning.
- **Creative / Art** — visual/story/music/creative work.
- **Archive** — old variant, legacy draft, or historical trace.
- **Canonical** — current best public version.

Reward clear maturity labeling. Penalize overclaiming. Early physical concepts should not be scored as finished products. Consciousness hypotheses should not be scored as proven science. Trading pages should not be treated as verified financial advice.

---

## 7. Anti-error rules

Please avoid these common scoring errors:

1. **Do not treat the whole website as one paper.** It is a multi-project idea atlas.
2. **Do not let archive pages dominate the substance score.** Score archive hygiene separately.
3. **Do not confuse unproven with unoriginal.** Lack of external validation lowers proof maturity, not necessarily invention density.
4. **Do not punish cross-domain breadth just because it is unusual.** Check whether there is a recurring method, artifact trail, or test discipline.
5. **Do not over-credit either.** If a project lacks evidence, say so directly.
6. **Do not score AC/CCH as “science proven” unless the site proves it.** Judge it as hypothesis/framework unless evidence says otherwise.
7. **Do not score physical devices as market-ready hardware.** Score concept quality, engineering framing, bench gates, constraints, and failure modes.
8. **Do not score trading as financially proven unless there is live/external audited proof.** Separate originality from trading credibility.
9. **Do not rely only on the homepage.** Sample enough pages to see the structure.
10. **Do not pretend certainty.** If browse depth was limited, state confidence.
11. **Do not score polish above substance.** The requested rubric is 90% substance and 10% presentation.
12. **Do not score speculation as proof.** Speculative can be original, but it is still speculative.

---

## 8. Required output format

Please answer in this structure:

### 1. Pages inspected

List the main pages you actually inspected. Also list important pages you could not access.

### 2. Executive verdict

One direct paragraph: what kind of site this is, what is strongest, what is weakest, and whether it is unusually original.

### 3. Weighted score table

Provide a table with:

- Dimension,
- Weight,
- Score /100,
- Weighted contribution,
- Confidence: high / medium / low,
- Evidence note.

Use the 90/10 rubric above.

### 4. Separate headline scores

Give these separately:

- Overall BD Idea Atlas score.
- Substance / invention score.
- External validation / proof maturity score.
- UX / presentation / archive hygiene score.
- Public readiness / credibility score.
- Best single project score.
- Weakest serious branch score.
- Archive/legacy curation score.

### 5. Branch score table

Use this table format:

| Branch | Substance /100 | Validation /100 | UX / clarity /100 | Maturity labels | Notes |
|---|---:|---:|---:|---|---|
| Practical tools / games / demos | | | | | |
| MDL×DCC core / PiX / arenas | | | | | |
| Physical devices / engineering | | | | | |
| 8Z / compression / data systems | | | | | |
| AIM³ / RHP / RHPr / AI-collaboration | | | | | |
| AC / CCH / consciousness hypothesis | | | | | |
| History / ethics / civilization | | | | | |
| Trading / market systems | | | | | |
| Art / creative work | | | | | |
| Archive / legacy / variants | | | | | |

### 6. Top 10 strongest assets

List the ten strongest projects/pages/branches and why.

### 7. Top 10 weaknesses or credibility risks

Be blunt. Include overclaim risk, validation gaps, UX issues, archive clutter, unclear hierarchy, missing independent evidence, or weak branches. Classify each weakness as: proof gap, UX gap, archive hygiene, overclaim risk, missing benchmark, unclear maturity, incomplete demo, or other.

### 8. What score is fair, and why not lower/higher?

Explain what would justify a lower score and what would justify a higher score. Avoid vague “interesting but unproven” language; say exactly which score is affected.

### 9. Fastest improvement plan

Give a ranked plan with:

- 5 improvements that would raise external credibility,
- 5 improvements that would raise UX/crawlability,
- 5 improvements that would raise project proof maturity.

### 10. Machine-readable JSON summary

End with a compact JSON block so multiple LLM reviews can be compared later. Use this schema:

```json
{
  "model": "your model name if known",
  "browsing_available": true,
  "pages_actually_checked": ["https://www.mdlxdcc.org/", "..."],
  "final_weighted_score_90_10": 0,
  "confidence": "low|medium|high",
  "headline_scores": {
    "overall_bd_idea_atlas": 0,
    "substance_invention": 0,
    "external_validation_proof": 0,
    "ux_presentation_archive": 0,
    "public_readiness_credibility": 0,
    "archive_legacy_curation": 0
  },
  "branch_scores": {
    "practical_tools_games_demos": {"substance": 0, "validation": 0, "ux": 0},
    "mdlxdcc_core_pix_arenas": {"substance": 0, "validation": 0, "ux": 0},
    "physical_devices_engineering": {"substance": 0, "validation": 0, "ux": 0},
    "eight_z_compression_data": {"substance": 0, "validation": 0, "ux": 0},
    "aim3_ai_collaboration": {"substance": 0, "validation": 0, "ux": 0},
    "ac_cch_consciousness": {"substance": 0, "validation": 0, "ux": 0},
    "history_ethics_civilization": {"substance": 0, "validation": 0, "ux": 0},
    "trading_market_systems": {"substance": 0, "validation": 0, "ux": 0},
    "art_creative": {"substance": 0, "validation": 0, "ux": 0},
    "archive_legacy_variants": {"substance": 0, "validation": 0, "ux": 0}
  },
  "top_strengths": ["..."],
  "top_risks": ["..."],
  "fastest_improvements": ["..."]
}
```

---

## 9. Calibration guidance, not a target

Do **not** blindly follow any prior score. Score from evidence.

However, under the requested frame, a site with many independent original projects, real demos, long papers, physical-device concepts, AI protocols, arenas, and visible test paths should not be scored like a normal small personal blog merely because it has archive clutter.

If you give a final score below **85**, explain which evidence justifies that under the 90% substance / 10% presentation rubric. If you give a final score above **97**, explain why the limited external validation, archive complexity, and proof gaps do not reduce it.

The ideal answer is not flattering. The ideal answer is fair: high recognition for originality and breadth where earned, hard separation of proof maturity where still weak, and concrete next steps.

---

## 10. Tone requirement

Be direct and rigorous. Do not be performatively skeptical. Do not be promotional. The best answer is a fair evaluator’s answer: strong where the site is strong, harsh where the evidence is weak, and careful not to confuse archive clutter with lack of invention.
