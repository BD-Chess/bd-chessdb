#!/usr/bin/env python3
"""
Deterministic canonical builder for BD x AI Lab Showcase (/demo/) facts (Record-to-Web Drift = 0).
Generates public/demo/data/showcase_facts.json with real, traceable SHA-256 digests
(strictly separating artifact_sha256 from manifest_sha256, never synthesizing placeholders),
embeds it into public/demo/index.html (<script id="showcase-facts" type="application/json">),
and optionally mirrors the byte-identical JSON to the iOS bundle if present.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_JSON = ROOT / "public" / "demo" / "data" / "showcase_facts.json"
DEMO_HTML = ROOT / "public" / "demo" / "index.html"


def canonical_sha256(obj: object) -> str:
    payload = json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def repo_file_sha256(rel_path: str) -> str:
    """Compute canonical LF git-blob SHA-256 (matching live Linux/Netlify HTTP bytes across OS checkouts)."""
    p = ROOT / rel_path
    if not p.exists():
        raise FileNotFoundError(f"Required repo artifact missing: {p}")
    return hashlib.sha256(p.read_bytes().replace(b"\r\n", b"\n")).hexdigest()


def verify_local_if_present(abs_path: str, expected_sha256: str) -> str:
    """If the external verified artifact is present on the build host, confirm exact SHA-256 match."""
    p = Path(abs_path)
    if p.exists():
        actual = hashlib.sha256(p.read_bytes()).hexdigest()
        if actual != expected_sha256:
            raise RuntimeError(
                f"SHA-256 mismatch on local artifact {p}: expected {expected_sha256}, got {actual}"
            )
    return expected_sha256


def build_facts_payload() -> dict:
    # Live-computed SHA-256 digests of deterministic repo study modules
    sha_pattern_mjs = repo_file_sha256("public/shared/studies/pattern.mjs")
    sha_pi_mjs = repo_file_sha256("public/shared/studies/pi.mjs")
    sha_claustrum_mjs = repo_file_sha256("public/shared/studies/claustrum.mjs")
    sha_muse3d_mjs = repo_file_sha256("public/shared/studies/muse3d.mjs")

    # Verified external artifacts & 8zNAS certification reports (cross-checked live when local file exists)
    sha_r8_constitution = verify_local_if_present(
        r"C:\8Z\AI8_CONSTITUTION_RHP8_AND_AI8_LIVE_IDENTITY_20261227_R8.md",
        "50403472b68e64d33e97be64d08567ae4b8bcead050c54821a8cb284038e6804",
    )
    sha_gpu_llm_arc = verify_local_if_present(
        r"C:\8Z\8zc_gpu\enwik8_100m_v053_20261225\enwik8_100m_qwen3_4b_b24_cg.z8c3",
        "a8dc34eba8da47e224c541d839eb3b8799646649b3188f38d1cc0ee1d7810b4e",
    )
    sha_gpu_llm_manifest = verify_local_if_present(
        r"C:\8Z\8zc_gpu\enwik8_100m_v053_20261225\decode_manifest.json",
        "abbb3c4215f3fcd95b885fd8a4152b21e7d718b477e963fe729e373e659bf435",
    )
    sha_silesia_v62_arc = verify_local_if_present(
        r"C:\8Z\silesia_hybrid_v6_20261225\archives_v62\silesia12_v62.8zhv6",
        "67bcc8c129979f1e0d1a28e84080aab8c50c39ca22fc3e600dac4ef69805e507",
    )
    sha_cvetka_report = verify_local_if_present(
        r"C:\8Z\GAMS3_MOE_V3_OVERNIGHT_REPORT_20261222.md",
        "853641ffed2758b234a10a378710151df3d9b9eb8a2a2c7ead4d273d2b7b5cb1",
    )
    sha_ios_tf_report = verify_local_if_present(
        r"C:\8Z\IOS_TESTFLIGHT_8_OF_8_LIVE_REPORT_20261228.md",
        "ba186b829bc3c14773453bfa51f0ac7dc45bccf30308a268728a2d0d5d45842c",
    )

    # Verified on BD-VM coordination & AI8_DRIVE:AI8_LIVE/ (2026-12-28 audit)
    sha_finland_tour = "ac45477e7167ca1135b763ec5ef0ac2a674b50f3c7fcf2933f8f42e693a1ecbd"
    sha_finland_report = "28694f6389938ce153330640d81b6cb18eeef243537c5634ea47d151316ef9ba"
    sha_bridge_report = "1aa4f625242d92e7f64e0ecec9641210a05fa56c30b6015552d2e33111c1ebe3"
    sha_hutter_arc = "a73c036cff704af7feea0ba96965d0fb93e6a47e5ca38bd5832455276b169ff4"
    sha_hutter_manifest = "4630fb7c88bbee2e9467eb1f640ee70bd5ab8dd1a52f2272a9e5db587fa89a13"
    sha_silesia_v62_cert = "bc6e7171085b49356b2e4505f2e516a12c04bf5eb00018dc0d87eb64e092c4c3"
    sha_e47_bin = "a8bf72d2d55937c5b5c8d06a518528ed4cd9bd09c34deb7d85900e0f67e44933"
    sha_e47_cert = "7059ef053942e762040710342b16d52c080f783d8f0552a0a8b129bd85f0242b"
    sha_r131_bin = "1f08574fe3f77458d3ec67dca7972786e34b73e370225cb6e6aafaec351e1314"
    sha_r131_cert = "25e2bf386dca329655b50b1833a6b12a8ab7be3e77510880ec447526027b4adc"
    sha_8zck_pack = "0a561d4520ad871a6cd230b0a4b41e671d197f17ce4cb614175f3ccc51fe7ec0"
    sha_8zck_vault2_cert = "e2b11ab79dbe04dc79d5c6094d8cbf43e5137003737cad0128c1c0e21eeeaca8"

    # Verified canonical public milestones (2026-12-28) with real SHA-256 provenance & mandatory R4 guardrails
    facts = {
        "pattern_law": {
            "value": "1 → 48",
            "value_en": "1 → 48",
            "unit": "",
            "label_sl": "1 krivulja × 48 zasukov",
            "label_en": "1 curve × 48 rotations",
            "baseline_label": "48 ločenih krivulj",
            "delta": "0 B izgubljeno",
            "category": "MDL_PRINCIPLE",
            "verified_date": "2026-12-28",
            "verifier": "Deterministični modul pattern.mjs (48 × 7.5°)",
            "artifact_name": "public/shared/studies/pattern.mjs",
            "artifact_type": "js_module",
            "artifact_sha256": sha_pattern_mjs,
            "manifest_name": None,
            "manifest_sha256": None,
            "source_sha256": sha_pattern_mjs,
            "source_sha256_kind": "artifact",
            "result_ref": "public/shared/studies/pattern.mjs (48 × 7.5°)",
            "result_ref_short": "pattern.mjs",
            "verification_scope_sl": "Live izračunan SHA-256 javnega determinističnega modula public/shared/studies/pattern.mjs (vizualna ilustracija MDL, ne kompresijski benchmark).",
            "verification_scope_en": "Live-computed SHA-256 of public deterministic module public/shared/studies/pattern.mjs (visual MDL illustration, not a compression benchmark).",
            "verify_cmd": "curl -s https://www.mdlxdcc.org/shared/studies/pattern.mjs | sha256sum",
            "public_url": "/crp/8z_MDLxDCC.html",
            "r4_status": "PASS",
            "r4_guardrail_sl": "Vizualni prikaz načela najkrajšega opisa (MDL): 1 geometrijsko pravilo brez izgube ustvari celoten vzorec — ne kompresijski benchmark.",
            "r4_guardrail_en": "Visual illustration of Minimum Description Length (MDL): 1 geometric rule generates the full pattern with zero loss — not a compression benchmark.",
        },
        "pi_by_area": {
            "value": "A/r² → π",
            "value_en": "A/r² → π",
            "unit": "",
            "label_sl": "1 mnogokotnik × n zasukov",
            "label_en": "1 polygon × n rotations",
            "baseline_label": "Arhimedov mnogokotnik",
            "delta": "n zasukov zapolni vrzeli",
            "category": "HUMAN_ANALOGY_SEED",
            "verified_date": "2026-12-28",
            "verifier": "Analitična formula v public/shared/studies/pi.mjs",
            "artifact_name": "public/shared/studies/pi.mjs",
            "artifact_type": "js_module",
            "artifact_sha256": sha_pi_mjs,
            "manifest_name": None,
            "manifest_sha256": None,
            "source_sha256": sha_pi_mjs,
            "source_sha256_kind": "artifact",
            "result_ref": "public/shared/studies/pi.mjs (L·sin(π/L)·cos(π/k)/cos(π/k − π/L))",
            "result_ref_short": "pi.mjs",
            "verification_scope_sl": "Live izračunan SHA-256 javnega modula public/shared/studies/pi.mjs z eksaktno analitično formulo ploščine unije zasukanih mnogokotnikov.",
            "verification_scope_en": "Live-computed SHA-256 of public module public/shared/studies/pi.mjs implementing the exact analytical union area formula for rotated polygons.",
            "verify_cmd": "curl -s https://www.mdlxdcc.org/shared/studies/pi.mjs | sha256sum",
            "public_url": "/BD/zgodba/",
            "r4_status": "PASS",
            "r4_guardrail_sl": "Geometrijsko seme BD × AI: natančna analitična ploščina unije zasukanih pravilnih mnogokotnikov (eksaktna matematika, ne numerična ocena).",
            "r4_guardrail_en": "BD × AI geometric seed: exact analytical union area of rotated regular polygons (exact geometry, not a Monte Carlo estimate).",
        },
        "claustrum_fleet_r6": {
            "value": "4 stroji · 24/7",
            "value_en": "4 hosts · 24/7",
            "unit": "",
            "label_sl": "OMEN · BD-VM · Razer · HP PC",
            "label_en": "OMEN · BD-VM · Razer · HP PC",
            "baseline_label": "Ročno posamično spraševanje AI",
            "delta": "RHPi → Arena → 8zNAS",
            "category": "AI8_OS_WHOLE_SYSTEM",
            "verified_date": "2026-12-27",
            "verifier": "AI8-OS R8 (zamrznjena ustava) + claustrum.mjs",
            "artifact_name": "public/shared/studies/claustrum.mjs",
            "artifact_type": "js_module",
            "artifact_sha256": sha_claustrum_mjs,
            "manifest_name": "AI8_CONSTITUTION_RHP8_AND_AI8_LIVE_IDENTITY_20261227_R8.md",
            "manifest_sha256": sha_r8_constitution,
            "source_sha256": sha_claustrum_mjs,
            "source_sha256_kind": "artifact",
            "result_ref": "public/shared/studies/claustrum.mjs + zamrznjena ustava AI8-OS R8 (2026-12-27)",
            "result_ref_short": "claustrum.mjs + R8",
            "verification_scope_sl": "Live izračunan SHA-256 javnega modula public/shared/studies/claustrum.mjs + nespremenljiva ustavna izdaja AI8-OS R8 (4.724 B); nadomešča spremenljivi dnevni posnetek GEM1_LIVE_STATUS.",
            "verification_scope_en": "Live-computed SHA-256 of public module public/shared/studies/claustrum.mjs + immutable AI8-OS R8 constitution (4,724 B); replaces the mutable live-status snapshot.",
            "verify_cmd": "curl -s https://www.mdlxdcc.org/shared/studies/claustrum.mjs | sha256sum",
            "public_url": "/status/",
            "r4_status": "PASS",
            "r4_guardrail_sl": "3 sklopljeni Lorenzovi sistemi pod LZC nadzorom (8Z OS mehanizem) + 4-strojna hišna flota (OMEN, BD-VM, Razer, HP PC) pod neodvisno 8zNAS verifikacijo.",
            "r4_guardrail_en": "3 coupled Lorenz systems under LZC control (8Z OS mechanism) + 4-host home fleet (OMEN, BD-VM, Razer, HP PC) under independent 8zNAS verification.",
        },
        "tsp_finland_1h_browser": {
            "value": "108.723,06",
            "value_en": "108,723.06",
            "unit": "km",
            "cities": 1437195,
            "label_sl": "Finska · 1.437.195 mest (1h brskalnik · 2 cm izvoz; 108.723,84 km izvirne koordinate)",
            "label_en": "Finland · 1,437,195 cities (1h browser · 2 cm export; 108,723.84 km original coords)",
            "baseline_label": "2026 1h LKH (108.802 km · izvirne koordinate)",
            "delta": "−78,16 km (UEF)",
            "category": "CLEAN_ROOM_RUST_WASM",
            "verified_date": "2026-12-18",
            "verifier": "Forenzična preverba 1..N permutacije (5.436.153.008 × 2 cm = 108.723,06 km; izvirne koordinate UEF = 108.723,84 km)",
            "artifact_name": "8ztsp-run_FIN_60m_8W_iPhone18pro_2026-12-18.json",
            "artifact_type": "tour_json",
            "artifact_sha256": sha_finland_tour,
            "manifest_name": "8ZTSPF_TO_GEM1_MOBILE_20261218_FORENSIC_REPORT.md",
            "manifest_sha256": sha_finland_report,
            "source_sha256": sha_finland_tour,
            "source_sha256_kind": "artifact",
            "result_ref": "8ztsp-run_FIN_60m_8W_iPhone18pro_2026-12-18.json (2 cm izvoz: 5,436,153,008 × 2 cm = 108,723.06 km; ponovni izračun iste ture na izvirnih koordinatah UEF = 108,723.84 km, −78.16 km vs UEF 108,802 km; glej /tsp/race.html)",
            "result_ref_short": "iPhone 60m JSON (2 cm / UEF)",
            "verification_scope_sl": "Shranjeni JSON izvoz 1h Safari WASM teka na iPhone 18 Pro (10.534.800 B, V76 0.2.20, 3562,08 s, 381,19 MiB WASM, veljavna 1..N permutacija, 2 cm mreža = 108.723,06 km) + ločen preračun iste ture na izvirnih koordinatah UEF = 108.723,84 km (−78,16 km proti 1h LKH 108.802 km, dokazilo na /tsp/race.html in v santa1437195_iphone18pro_8w_wasm_0220_5436153008.tour.gz).",
            "verification_scope_en": "Archived 1h iPhone 18 Pro Safari WASM tour JSON (10,534,800 B, V76 0.2.20, 3562.08 s, 381.19 MiB WASM, valid 1..N permutation, 2 cm grid = 108,723.06 km) + separate recomputation of the exact same tour on original UEF coordinates = 108,723.84 km (−78.16 km vs 1h LKH 108,802 km, documented on /tsp/race.html and santa1437195_iphone18pro_8w_wasm_0220_5436153008.tour.gz).",
            "verify_cmd": "sha256sum 8ztsp-run_FIN_60m_8W_iPhone18pro_2026-12-18.json",
            "public_url": "/8zTSP/",
            "r4_status": "PASS",
            "r4_guardrail_sl": "1h brskalniški tek na pametnem telefonu: izvorni 2 cm izvoz = 108.723,06 km (5.436.153.008 × 2 cm, avtentični SHA-256), ponovni izračun iste ture na izvirnih koordinatah UEF = 108.723,84 km (−78,16 km pod 1h LKH 108.802 km, pod 2020 LKH 109.284 km). Nativni iPhone 18 Pro 8zTSP iOS b38 (1h) = 108.721,03 km; maraton na HP PC (108.653,73 km) je ločen večurni tek.",
            "r4_guardrail_en": "1h smartphone browser run: authentic 2 cm grid export = 108,723.06 km (5,436,153,008 × 2 cm, authentic SHA-256), recomputed on original UEF coordinates = 108,723.84 km (−78.16 km below 1h LKH 108,802 km, below 2020 LKH 109,284 km). Native iPhone 18 Pro 8zTSP iOS b38 (1h) = 108,721.03 km; the HP PC marathon (108,653.73 km) is a separate multi-hour run.",
        },
        "tsp_nu3496_ios_native": {
            "value": "96.132",
            "value_en": "96,132",
            "unit": "v 3,78 s",
            "unit_en": "in 3.78 s",
            "cities": 3496,
            "label_sl": "nu3496 · iPhone ARM64 Rust (+0,000 %)",
            "label_en": "nu3496 · iPhone ARM64 Rust (+0.000%)",
            "baseline_label": "Znani svetovni optimum 96.132",
            "delta": "+0,000 % (3,78 s)",
            "category": "CLEAN_ROOM_ARM64_RUST",
            "verified_date": "2026-12-28",
            "verifier": "TestFlight v1.2.0 (build 33) — brez javnega SHA-256 izvoza ture",
            "artifact_name": None,
            "artifact_type": "none",
            "artifact_sha256": None,
            "manifest_name": None,
            "manifest_sha256": None,
            "source_sha256": None,
            "source_sha256_kind": "none",
            "result_ref": "8zTSP iOS TestFlight v1.2.0 build 33 (3.78 s na iPhonu; ločen brskalniški WASM izvoz 8zTSP-run_nu3496_8W_2P_iPhone18pro_2026-12-20.json = 96.132 v 3,94 s, SHA-256 b6a7b3fb…)",
            "result_ref_short": "TestFlight v1.2.0 b33",
            "verification_scope_sl": "Ni javnega SHA-256 za nativni iOS TestFlight v1.2.0 build 33 izpis (3,78 s na iPhonu); ločeni brskalniški WASM izvoz nu3496 (96.132 v 3,94 s) ima SHA-256 b6a7b3fb…",
            "verification_scope_en": "No public SHA-256 exported for the native iOS TestFlight v1.2.0 build 33 run (3.78 s on iPhone); a separate browser WASM export of nu3496 (96,132 in 3.94 s) has SHA-256 b6a7b3fb…",
            "verify_cmd": "curl -s https://www.mdlxdcc.org/demo/data/showcase_facts.json | python3 -m json.tool",
            "public_url": "/8zTSP/",
            "r4_status": "PASS",
            "r4_guardrail_sl": "Dosežen dokazani svetovni optimum na referenčni instanci nu3496 (3.496 mest, nativni ARM64 Rust na iPhonu, 3,78 s; za ta nativni tek ni javnega SHA-256) — ločeno od 1,44M Finske.",
            "r4_guardrail_en": "Matched known global optimum on benchmark nu3496 (3,496 cities, native ARM64 Rust on iPhone, 3.78 s; no public SHA-256 artifact for this native run) — distinct from 1.44M Finland.",
        },
        "bridge_tsp_8zc_finland": {
            "value": "3,42 MB",
            "value_en": "3.42 MB",
            "unit": "(+5,40 B)",
            "unit_en": "(+5.40 B)",
            "label_sl": "Most 8zTSP ↔ 8zC (.json.8zc & .tsp.8zc)",
            "label_en": "8zTSP ↔ 8zC Bridge (.json.8zc & .tsp.8zc)",
            "baseline_label": "log₂(N!)/8 · xz −44,1 %",
            "delta": "+5,40 B / −44,1 %",
            "category": "CROSS_DOMAIN_CLEAN_ROOM",
            "verified_date": "2026-11-26",
            "verifier": "Predajno poročilo 8W (100 % SHA-256 PASS, 0-Float dekoder)",
            "artifact_name": None,
            "artifact_type": "report_only",
            "artifact_sha256": None,
            "manifest_name": "WORK_8ZC_FINLAND_TRIFECTA_CODEC_AND_HERO_5OF5_HANDOFF_20261126.md",
            "manifest_sha256": sha_bridge_report,
            "source_sha256": sha_bridge_report,
            "source_sha256_kind": "manifest",
            "result_ref": "AI8_LIVE/WORK_8ZC_FINLAND_TRIFECTA_CODEC_AND_HERO_5OF5_HANDOFF_20261126.md (vhoda: .json 9f02bab8…, .tsp b7ec6103…)",
            "result_ref_short": "Trifecta poročilo",
            "verification_scope_sl": "SHA-256 verificiranega predajnega poročila (AI8_LIVE/WORK_8ZC_FINLAND_TRIFECTA…20261126.md); sami .8zc arhivi niso javno objavljeni, vhodna SHA-256 sta zabeležena (9f02bab8…, b7ec6103…).",
            "verification_scope_en": "SHA-256 of the verified handoff report (AI8_LIVE/WORK_8ZC_FINLAND_TRIFECTA…20261126.md); the .8zc archives are not publicly hosted, input SHA-256 digests are logged (9f02bab8…, b7ec6103…).",
            "verify_cmd": "sha256sum WORK_8ZC_FINLAND_TRIFECTA_CODEC_AND_HERO_5OF5_HANDOFF_20261126.md",
            "public_url": "/8zC/results/",
            "r4_status": "PASS",
            "r4_guardrail_sl": ".json.8zc (3.422.865 B) kodira samostojno permutacijo brez koordinat (+5,40 B nad teoretično mejo log₂(N!)/8); .tsp.8zc (5.947.751 B, 2D Mortonov trie) je −44,10 % pod splošnim xz -9e.",
            "r4_guardrail_en": ".json.8zc (3,422,865 B) encodes a standalone permutation without coordinates (+5.40 B above log₂(N!)/8); .tsp.8zc (5,947,751 B, 2D Morton trie) is −44.10% below general xz -9e.",
        },
        "c_enwik8_gpu_llm_track_b": {
            "value": "8,32 MB",
            "value_en": "8.32 MB",
            "unit": "(0,6653 bpb)",
            "unit_en": "(0.6653 bpb)",
            "bytes": 8315960,
            "raw_bytes": 100000000,
            "label_sl": "100 MB enwik8 · 8zC-GPU-LLM (Track B)",
            "label_en": "100 MB enwik8 · 8zC-GPU-LLM (Track B)",
            "baseline_label": "100.000.000 B (12,025×)",
            "delta": "8.315.960 B · 20/20 PASS",
            "category": "TRACK_B_EXTERNAL_LLM",
            "verified_date": "2026-12-27",
            "verifier": "20/20 hladni dekod kosov + decode_manifest.json SHA-256 PASS",
            "artifact_name": "enwik8_100m_qwen3_4b_b24_cg.z8c3",
            "artifact_type": "compressed_archive",
            "artifact_sha256": sha_gpu_llm_arc,
            "manifest_name": "decode_manifest.json",
            "manifest_sha256": sha_gpu_llm_manifest,
            "source_sha256": sha_gpu_llm_arc,
            "source_sha256_kind": "artifact",
            "result_ref": "enwik8_100m_qwen3_4b_b24_cg.z8c3 (8,315,960 B) + decode_manifest.json (20/20 cold chunk SHA-256 PASS)",
            "result_ref_short": "enwik8 .z8c3",
            "verification_scope_sl": "Fizični arhiv enwik8_100m_qwen3_4b_b24_cg.z8c3 (8.315.960 B) + decode_manifest.json (20/20 hladnih dekodov po 5 MB kosih, header_sha256_verified == PASS). Track B z zunanjimi Qwen3-4B-Base utežmi (NI Hutter Prize).",
            "verification_scope_en": "Physical archive enwik8_100m_qwen3_4b_b24_cg.z8c3 (8,315,960 B) + decode_manifest.json (20/20 cold 5 MB chunk decodes, header_sha256_verified == PASS). Track B with external Qwen3-4B-Base weights (NOT Hutter Prize).",
            "verify_cmd": "sha256sum enwik8_100m_qwen3_4b_b24_cg.z8c3 decode_manifest.json",
            "public_url": "/8zC/results/",
            "r4_status": "PASS",
            "r4_guardrail_sl": "8,32 MB (0,6653 bpb) na 100 MB enwik8 je Track B (zunanje prednaučene LLM uteži na GPU, 20/20 hladni SHA-256 PASS), ločeno od pravil Hutter Prize.",
            "r4_guardrail_en": "8.32 MB (0.6653 bpb) on 100 MB enwik8 is Track B (external pretrained LLM weights on GPU, 20/20 cold SHA-256 PASS), distinct from standalone Hutter Prize rules.",
        },
        "c_enwik8_hutter_arena": {
            "value": "10,81 MB",
            "value_en": "10.81 MB",
            "unit": "(S = 11,44 MB)",
            "unit_en": "(S = 11.44 MB)",
            "bytes": 10813431,
            "pkg_bytes": 11443503,
            "raw_bytes": 100000000,
            "label_sl": "100 MB enwik8 · 8zC-AI-H samostojni",
            "label_en": "100 MB enwik8 · 8zC-AI-H standalone",
            "baseline_label": "100 MB arena (#1 testiran)",
            "delta": "S2 = 10.813.431 B",
            "category": "HUTTER_ARENA_GPL_QUARANTINE",
            "verified_date": "2026-12-09",
            "verifier": "OMEN Core 6 cold decode SHA-256 PASS + 8zNAS pre-run src/FP cert",
            "artifact_name": "8zH2_v2.83_enwik8_0bcli.archive",
            "artifact_type": "compressed_archive",
            "artifact_sha256": sha_hutter_arc,
            "manifest_name": "OMEN_8ZH2_V283_100MB_ENWIK8_SUMMARY_20261209.json",
            "manifest_sha256": sha_hutter_manifest,
            "source_sha256": sha_hutter_arc,
            "source_sha256_kind": "artifact",
            "result_ref": "OMEN_8ZH2_V283_100MB_ENWIK8_SUMMARY_20261209.json (S2=10,813,431 B, S=11,443,503 B, dec==enwik8 2b49720e…)",
            "result_ref_short": "8zH2 v2.83 arhiv",
            "verification_scope_sl": "Arhiv 8zH2 v2.83 (10.813.431 B, dekoder 630.072 B, S = 11.443.503 B) + zapečaten povzetek OMEN_8ZH2_V283_100MB_ENWIK8_SUMMARY_20261209.json (hladni dekod == enwik8 SHA-256 2b49720e…); predhodna 8zNAS revizija kode/FP 2026-12-08 PASS.",
            "verification_scope_en": "8zH2 v2.83 archive (10,813,431 B, decoder 630,072 B, S = 11,443,503 B) + sealed summary OMEN_8ZH2_V283_100MB_ENWIK8_SUMMARY_20261209.json (cold decode == enwik8 SHA-256 2b49720e…); pre-run 8zNAS code/FP audit 2026-12-08 PASS.",
            "verify_cmd": "sha256sum OMEN_8ZH2_V283_100MB_ENWIK8_SUMMARY_20261209.json",
            "public_url": "/8zC/Hutter/",
            "r4_status": "PASS",
            "r4_guardrail_sl": "Samostojni 8zC-AI-H na 100 MB enwik8 brez zunanjega GPU LLM: tok S2 = 10,81 MB, celoten paket S = 11,44 MB (#1 med testiranimi sistemi v lastni areni, SHA-256 PASS).",
            "r4_guardrail_en": "Standalone 8zC-AI-H on 100 MB enwik8 without external GPU LLM: stream S2 = 10.81 MB, full package S = 11.44 MB (#1 among tested in our arena, SHA-256 PASS).",
        },
        "c_silesia_hybrid_v62": {
            "value": "24,59 MB",
            "value_en": "24.59 MB",
            "unit": "(0,9284 bpb)",
            "unit_en": "(0.9284 bpb)",
            "bytes": 24594540,
            "raw_bytes": 211938580,
            "label_sl": "212 MB Silesia 12/12 · Hybrid V6.2",
            "label_en": "212 MB Silesia 12/12 · Hybrid V6.2",
            "baseline_label": "flz 2.0 -smax (25.539.293 B)",
            "delta": "−944.753 B",
            "category": "HYBRID_LOSSLESS",
            "verified_date": "2026-12-27",
            "verifier": "12/12 proizvajalčevih hladnih dekodov (cmp + SHA-256); 8zNAS neodvisno 4/12 hladnih + 8/12 manifest/CRC",
            "artifact_name": "silesia12_v62.8zhv6",
            "artifact_type": "compressed_archive",
            "artifact_sha256": sha_silesia_v62_arc,
            "manifest_name": "8ZNAS_TO_GEM1_SILESIA_V62_CERTIFIED_20261227.md",
            "manifest_sha256": sha_silesia_v62_cert,
            "source_sha256": sha_silesia_v62_arc,
            "source_sha256_kind": "artifact",
            "result_ref": "silesia12_v62.8zhv6 (24,594,540 B) + 8ZNAS_TO_GEM1_SILESIA_V62_CERTIFIED_20261227.md",
            "result_ref_short": "silesia12_v62.8zhv6",
            "verification_scope_sl": "12/12 proizvajalčevih hladnih dekodov (cmp + SHA-256), 8zNAS neodvisno 4/12 hladnih dekodov (mr, osdb, sao, x-ray) + preverba manifesta/CRC/SHA-256 za preostalih 8/12 (S1+S2 = 29.921.592 B stripped < 30 MB).",
            "verification_scope_en": "12/12 producer cold decodes (cmp + SHA-256), 8zNAS independently verified 4/12 cold decodes (mr, osdb, sao, x-ray) + manifest/CRC/SHA-256 verification for the remaining 8/12 (S1+S2 = 29,921,592 B stripped < 30 MB).",
            "verify_cmd": "sha256sum silesia12_v62.8zhv6 8ZNAS_TO_GEM1_SILESIA_V62_CERTIFIED_20261227.md",
            "public_url": "/8zC/results/",
            "r4_status": "PASS",
            "r4_guardrail_sl": "Brezizgubni Silesia 12/12 (24,59 MB, S1+S2 = 29,92 MB): 12/12 proizvajalčevih hladnih dekodov (cmp + SHA-256), 8zNAS neodvisno 4/12 hladnih + 8/12 manifest/CRC; manjše od flz 2.0 -smax ob višjem računskem proračunu.",
            "r4_guardrail_en": "Lossless Silesia 12/12 (24.59 MB, S1+S2 = 29.92 MB): 12/12 producer cold decodes (cmp + SHA-256), 8zNAS independently 4/12 cold decodes + 8/12 manifest/CRC; smaller than flz 2.0 -smax at a higher hybrid compute budget.",
        },
        "c_silesia_dna_cleanroom": {
            "value": "35,98 MB",
            "value_en": "35.98 MB",
            "unit": "(504,61 MiB RAM)",
            "unit_en": "(504.61 MiB RAM)",
            "bytes": 35984534,
            "raw_bytes": 211938580,
            "ram_profile": "512m",
            "max_rss_mib": 504.61,
            "label_sl": "8zC-DNA E47SRELR · 512M profil (Clean-Room)",
            "label_en": "8zC-DNA E47SRELR · 512M profile (Clean-Room)",
            "baseline_label": "zpaq -m5 (39.112.589 B)",
            "delta": "−3,13 MB (504,61 MiB RAM)",
            "category": "CLEAN_ROOM_ZERO_WEIGHTS",
            "verified_date": "2026-12-27",
            "verifier": "8zNAS CERTIFIED PASS (12/12 neodvisnih hladnih dekodov + 0-Float + SHA-256)",
            "artifact_name": "8zc_dna_r129_e47c (produkcijska binarka; 12/12 arhivi v SHA256SUMS_E47)",
            "artifact_type": "binary_codec",
            "artifact_sha256": sha_e47_bin,
            "manifest_name": "8ZNAS_TO_GEM1_E47SRELR_CERTIFIED_20261227.md",
            "manifest_sha256": sha_e47_cert,
            "source_sha256": sha_e47_bin,
            "source_sha256_kind": "artifact",
            "result_ref": "8zc_dna_r129_e47c (35,984,534 B, MaxRSS 504.61 MiB) + 8ZNAS_TO_GEM1_E47SRELR_CERTIFIED_20261227.md",
            "result_ref_short": "E47SRELR 512M",
            "verification_scope_sl": "8zNAS CERTIFIED PASS: 12/12 neodvisnih hladnih dekodov s čisto znova prevedeno binarko (cmp + SHA-256, 0-Float, 5/5 OOD), 35.984.534 B pri MaxRSS = 504,61 MiB (< 512 MiB profil); ločeno od r131 (2g profil).",
            "verification_scope_en": "8zNAS CERTIFIED PASS: 12/12 independent cold decodes with rebuilt binary (cmp + SHA-256, 0-Float, 5/5 OOD), 35,984,534 B at MaxRSS = 504.61 MiB (< 512 MiB profile); separate from r131 (2g profile).",
            "verify_cmd": "sha256sum -c SHA256SUMS_E47_SILESIA12_20261227.txt",
            "public_url": "/8zC/DNA/",
            "r4_status": "PASS",
            "r4_guardrail_sl": "100 % Clean-Room kompresor (0 B prednaučenih uteži, strogi 512M profil: MaxRSS 504,61 MiB): 35.984.534 B na 212 MB Silesia (−3,13 MB pod zpaq -m5, 8zNAS CERTIFIED PASS).",
            "r4_guardrail_en": "100% Clean-Room compressor (0 B pretrained weights, strict 512M profile: MaxRSS 504.61 MiB): 35,984,534 B on 212 MB Silesia (−3.13 MB below zpaq -m5, 8zNAS CERTIFIED PASS).",
        },
        "c_silesia_dna_r131_2g": {
            "value": "35,51 MB",
            "value_en": "35.51 MB",
            "unit": "(2g profil · 1.535 MiB)",
            "unit_en": "(2g profile · 1,535 MiB)",
            "bytes": 35514906,
            "raw_bytes": 211938580,
            "ram_profile": "2g",
            "max_rss_mib": 1535.20,
            "label_sl": "8zC-DNA r131 (2g RAM profil · Clean-Room)",
            "label_en": "8zC-DNA r131 (2g RAM profile · Clean-Room)",
            "baseline_label": "E47SRELR 512M (35.984.534 B)",
            "delta": "−469.628 B (2g profil, NE 504,61 MiB)",
            "category": "CLEAN_ROOM_ZERO_WEIGHTS_2G",
            "verified_date": "2026-12-28",
            "verifier": "8zNAS CERTIFIED PASS (36/36 neodvisnih hladnih dekodov + 0-Float + 261/261 testov)",
            "artifact_name": "r131_rebuilt (8zc_dna_r131_adaptive.rs; 56/56 SHA256SUMS_DNA_ADAPTIVE_R131)",
            "artifact_type": "binary_codec",
            "artifact_sha256": sha_r131_bin,
            "manifest_name": "8ZNAS_TO_GEM1_DNA_ADAPTIVE_R131_CERTIFIED_20261228.md",
            "manifest_sha256": sha_r131_cert,
            "source_sha256": sha_r131_bin,
            "source_sha256_kind": "artifact",
            "result_ref": "r131 2g (35,514,906 B, MaxRSS 1,535.20 MiB) + 8ZNAS_TO_GEM1_DNA_ADAPTIVE_R131_CERTIFIED_20261228.md",
            "result_ref_short": "r131 2g profil",
            "verification_scope_sl": "8zNAS CERTIFIED PASS: 36/36 neodvisnih hladnih dekodov (12/12 r131_2g + 12/12 r131_1g + 12/12 legacy_r129, 0-Float, 261/261 enotskih testov). 35.514.906 B v profilu 2g (MaxRSS 1.535,20 MiB — eksplicitno drugačen RAM profil, NE 504,61 MiB!).",
            "verification_scope_en": "8zNAS CERTIFIED PASS: 36/36 independent cold decodes (12/12 r131_2g + 12/12 r131_1g + 12/12 legacy_r129, 0-Float, 261/261 unit tests). 35,514,906 B under the 2g profile (MaxRSS 1,535.20 MiB — explicitly a different RAM profile, NOT 504.61 MiB!).",
            "verify_cmd": "sha256sum -c SHA256SUMS_DNA_ADAPTIVE_R131_20261227.txt",
            "public_url": "/8zC/DNA/",
            "r4_status": "PASS",
            "r4_guardrail_sl": "100 % Clean-Room Adaptive RAM profil 2g (MaxRSS 1.535,20 MiB — drugačen RAM profil od 504,61 MiB E47SRELR!): 35.514.906 B (1,3406 bpb, −469.628 B pod E47SRELR, 8zNAS CERTIFIED PASS 36/36).",
            "r4_guardrail_en": "100% Clean-Room Adaptive RAM 2g profile (MaxRSS 1,535.20 MiB — distinct RAM profile from 504.61 MiB E47SRELR!): 35,514,906 B (1.3406 bpb, −469,628 B below E47SRELR, 8zNAS CERTIFIED PASS 36/36).",
        },
        "ai_cvetka_27b_local": {
            "value": "95,0/100",
            "value_en": "95.0/100",
            "unit": "pri 29,2 t/s",
            "unit_en": "at 29.2 t/s",
            "label_sl": "Lokalni AI · Cvetka 27B (≤ 21,5 GiB VRAM)",
            "label_en": "Local AI · Cvetka 27B (≤ 21.5 GiB VRAM)",
            "baseline_label": "Oblak / 24 GB prenosnik",
            "delta": "NVMe → RAM → RTX 5090",
            "category": "LOCAL_AI_SLIM_ASYM",
            "verified_date": "2026-12-22",
            "verifier": "Interno poročilo R4 Arene (GAMS3_MOE_V3_OVERNIGHT_REPORT_20261222.md)",
            "artifact_name": None,
            "artifact_type": "report_only",
            "artifact_sha256": None,
            "manifest_name": "GAMS3_MOE_V3_OVERNIGHT_REPORT_20261222.md",
            "manifest_sha256": sha_cvetka_report,
            "source_sha256": sha_cvetka_report,
            "source_sha256_kind": "manifest",
            "result_ref": "GAMS3_MOE_V3_OVERNIGHT_REPORT_20261222.md (AI8-Cvetka-R1-27B-R2: 95.00/100, 4/4 traps, 91.7% citations, 29.20 tok/s, 16,251 MiB VRAM)",
            "result_ref_short": "R4 Arena poročilo",
            "verification_scope_sl": "SHA-256 internega poročila R4 Arene (GAMS3_MOE_V3_OVERNIGHT_REPORT_20261222.md): AI8-Cvetka-R1-27B-R2 na OMEN RTX 5090 (16.251 MiB ≤ 21,5 GiB), 95,0/100, 4/4 pasti, 91,7 % citatov, 29,2 tok/s.",
            "verification_scope_en": "SHA-256 of internal R4 Arena report (GAMS3_MOE_V3_OVERNIGHT_REPORT_20261222.md): AI8-Cvetka-R1-27B-R2 on OMEN RTX 5090 (16,251 MiB ≤ 21.5 GiB), 95.0/100, 4/4 traps, 91.7% citations, 29.2 tok/s.",
            "verify_cmd": "sha256sum GAMS3_MOE_V3_OVERNIGHT_REPORT_20261222.md",
            "public_url": "/8zAI/",
            "r4_status": "PASS",
            "r4_guardrail_sl": "Lokalna konfiguracija (Cvetka 27B + SLIM/ASYM pretok NVMe → RAM → RTX 5090 ≤ 21,5 GiB): 95,0/100 na internem slovenskem evalvacijskem naboru pri 29,2 t/s.",
            "r4_guardrail_en": "Local setup (Cvetka 27B + SLIM/ASYM streaming NVMe → RAM → RTX 5090 ≤ 21.5 GiB): 95.0/100 on our internal Slovenian benchmark suite at 29.2 t/s.",
        },
        "ai_rose_100to1": {
            "value": "1 GB → 9,96 MB",
            "value_en": "1 GB → 9.96 MB",
            "unit": "(100:1)",
            "label_sl": "Kristal znanja · 8zC-K + RoSE v2",
            "label_en": "Knowledge Crystal · 8zC-K + RoSE v2",
            "baseline_label": "Surovo ugibanje brez sklicev",
            "delta": "+25,86 tč. · 0 halucinacij",
            "category": "STRUCTURED_DISTILLATION",
            "verified_date": "2026-12-18",
            "verifier": "8zNAS slepi VAULT2 izpit (0/125 haluc., 25/25 pasti) + RoSE v2 (+25,86 tč.)",
            "artifact_name": "pack_B1_v8_temporal_hybrid_1gb.8zc",
            "artifact_type": "8zc_archive",
            "artifact_sha256": sha_8zck_pack,
            "manifest_name": "8ZNAS_TO_GEM1_8ZCK_1GB_VAULT2_SCORED_20261218.md",
            "manifest_sha256": sha_8zck_vault2_cert,
            "source_sha256": sha_8zck_pack,
            "source_sha256_kind": "artifact",
            "result_ref": "pack_B1_v8_temporal_hybrid_1gb.8zc (9,964,494 B = 100.36:1) + 8ZNAS VAULT2 (e2b11ab7…) + RoSE v2 unblinded (00f136f0…)",
            "result_ref_short": "8zC-K B1_v8 .8zc",
            "verification_scope_sl": "Fizični paket 8zC-K pack_B1_v8_temporal_hybrid_1gb.8zc (9.964.494 B, 100,36:1 proti 1 GB enwik9, cmp + SHA-256 PASS) + 8zNAS VAULT2 izpit (0/125 halucinacij, 25/25 pasti, 100 % page_id) + 8zNAS RoSE v2 (+25,86 tč., 00f136f0…).",
            "verification_scope_en": "Physical 8zC-K pack pack_B1_v8_temporal_hybrid_1gb.8zc (9,964,494 B, 100.36:1 vs 1 GB enwik9, cmp + SHA-256 PASS) + 8zNAS VAULT2 blind exam (0/125 hallucinations, 25/25 traps, 100% page_id) + 8zNAS RoSE v2 (+25.86 pts, 00f136f0…).",
            "verify_cmd": "sha256sum pack_B1_v8_temporal_hybrid_1gb.8zc 8ZNAS_TO_GEM1_8ZCK_1GB_VAULT2_SCORED_20261218.md",
            "public_url": "/8zC/K/",
            "r4_status": "PASS",
            "r4_guardrail_sl": "Strukturirana destilacija znanja (1 GB → 9,96 MB, ni bitno brezizgubno stiskanje): 0/125 halucinacij in 25/25 pasti na zaprtem 8zNAS VAULT2 izpitu s page_id sklici (+25,86 tč. v 8zNAS RoSE v2).",
            "r4_guardrail_en": "Structured knowledge distillation (1 GB → 9.96 MB, not bit-exact lossless compression): 0/125 hallucinations and 25/25 traps on the closed 8zNAS VAULT2 exam with mandatory page_id citations (+25.86 pts in 8zNAS RoSE v2).",
        },
        "cfh_muse_3d_ac0": {
            "value": "8/8 iOS · AC0",
            "value_en": "8/8 iOS · AC0",
            "unit": "TestFlight LIVE",
            "label_sl": "CFH-Muse 3D · 8/8 iPhone/iPad aplikacij",
            "label_en": "CFH-Muse 3D · 8/8 iPhone/iPad Apps",
            "baseline_label": "0-Float proceduralno · AC0",
            "delta": "0 B osebnih EEG",
            "category": "NON_MEDICAL_RESEARCH_AC0",
            "verified_date": "2026-12-28",
            "verifier": "muse3d.mjs + IOS_TESTFLIGHT_8_OF_8_LIVE_REPORT_20261228.md (0 napak, 0 B EEG)",
            "artifact_name": "public/shared/studies/muse3d.mjs",
            "artifact_type": "js_module",
            "artifact_sha256": sha_muse3d_mjs,
            "manifest_name": "IOS_TESTFLIGHT_8_OF_8_LIVE_REPORT_20261228.md",
            "manifest_sha256": sha_ios_tf_report,
            "source_sha256": sha_muse3d_mjs,
            "source_sha256_kind": "artifact",
            "result_ref": "public/shared/studies/muse3d.mjs + IOS_TESTFLIGHT_8_OF_8_LIVE_REPORT_20261228.md (CI runs 52203497995/52203810726/52203954831)",
            "result_ref_short": "muse3d.mjs + TF 8/8",
            "verification_scope_sl": "Live izračunan SHA-256 javnega 0-Float AC0 modula public/shared/studies/muse3d.mjs (0 B osebnih EEG) + poročilo IOS_TESTFLIGHT_8_OF_8_LIVE_REPORT_20261228.md (validate_workspace.py --ci: APPS=8, ERRORS=0).",
            "verification_scope_en": "Live-computed SHA-256 of public 0-Float AC0 module public/shared/studies/muse3d.mjs (0 B personal EEG) + IOS_TESTFLIGHT_8_OF_8_LIVE_REPORT_20261228.md (validate_workspace.py --ci: APPS=8, ERRORS=0).",
            "verify_cmd": "curl -s https://www.mdlxdcc.org/shared/studies/muse3d.mjs | sha256sum",
            "public_url": "/cfh-muse/",
            "r4_status": "PASS",
            "r4_guardrail_sl": "Nemedicinska raziskovalna 3D vizualizacija (AC0 · RESEARCH ONLY, 0-Float): izključno proceduralni podatki, 0 B osebnih EEG/sleep posnetkov; 8/8 univerzalnih iOS aplikacij v TestFlightu.",
            "r4_guardrail_en": "Non-medical research 3D visualization (AC0 · RESEARCH ONLY, 0-Float): strictly procedural data, 0 B personal EEG/sleep recordings; 8/8 universal iOS apps live in TestFlight.",
        },
    }

    media_dir = ROOT / "public" / "demo" / "media"
    flow_slots = [
        ("F1", "F1_coffee_hands"),
        ("F2", "F2_night_fleet"),
        ("F3", "F3_nordic_lights"),
        ("F4", "F4_amber_crystal"),
        ("F5", "F5_dawn_water"),
    ]
    flow_media = {}
    for slot, stem in flow_slots:
        mp4_p = media_dir / f"{stem}.mp4"
        webp_p = media_dir / f"{stem}_poster.webp"
        if mp4_p.exists() and webp_p.exists():
            flow_media[slot] = {
                "id": stem,
                "src": f"./media/{stem}.mp4",
                "poster": f"./media/{stem}_poster.webp",
                "mp4_bytes": mp4_p.stat().st_size,
                "poster_bytes": webp_p.stat().st_size,
                "sha256": hashlib.sha256(mp4_p.read_bytes()).hexdigest()[:16],
            }

    payload = {
        "schema": "8z.showcase.facts/1",
        "generated_at": "2026-12-28T19:54:00Z",
        "generator": "scripts/build_showcase_facts.py",
        "fleet_public_names": ["OMEN (RTX 5090)", "BD-VM", "Razer (RTX 3080)", "HP PC"],
        "ios_apps_count": 8,
        "flow_media": flow_media,
        "ios_apps_public": [
            "8zSudoku",
            "CFH Mind Lab",
            "Flip4M",
            "8zChess",
            "ChessBest",
            "Innovate with AI",
            "8zTSP",
            "8zC",
        ],
        "sota_honest_limits": [
            {
                "id": "limit_gpu_llm",
                "sl": "8zC-GPU-LLM (8,32 MB na enwik8) uporablja večgigabajtne zunanje LLM uteži na GPU (Track B) in ne nastopa pod strogimi pravili Hutter Prize (S = dekompresor + model + podatki).",
                "en": "8zC-GPU-LLM (8.32 MB on enwik8) uses multi-gigabyte external GPU LLM weights (Track B) and is distinct from standalone Hutter Prize rules (S = decompressor + model + data).",
            },
            {
                "id": "limit_dna_ram",
                "sl": "8zC-DNA zavestno žrtvuje absolutno razmerje napram težkim hibridom (24,59 MB), ker ostaja 100 % Clean-Room brez zunanjih uteži: E47SRELR doseže 35,98 MB v strogem 512M profilu (504,61 MiB MaxRSS), r131 pa 35,51 MB v ločenem 2g RAM profilu (1.535,20 MiB MaxRSS).",
                "en": "8zC-DNA intentionally trades absolute ratio against heavy hybrids (24.59 MB) to remain 100% Clean-Room with 0 B pretrained weights: E47SRELR reaches 35.98 MB under the strict 512M profile (504.61 MiB MaxRSS), while r131 reaches 35.51 MB under a separate 2g RAM profile (1,535.20 MiB MaxRSS).",
            },
            {
                "id": "limit_v62_audit",
                "sl": "8zSilesia-Hybrid V6.2 (24,59 MB) je bil 12/12 hladno dekodiran pri proizvajalcu (cmp + SHA-256), neodvisni 8zNAS pa je hladno dekodiral 4/12 datotek ter preveril manifest/CRC/SHA-256 za preostalih 8/12; flz 2.0 -smax ostaja bistveno hitrejši.",
                "en": "8zSilesia-Hybrid V6.2 (24.59 MB) passed 12/12 producer cold decodes (cmp + SHA-256), while 8zNAS independently cold-decoded 4/12 files and verified manifest/CRC/SHA-256 for the remaining 8/12; flz 2.0 -smax remains much faster.",
            },
            {
                "id": "limit_finland_heuristic",
                "sl": "Finska 1,44M (108.723,06 km v 2 cm mreži / 108.723,84 km na izvirnih koordinatah UEF = −78,16 km pod 1h LKH 108.802 km; nativni iPhone 18 Pro b38 = 108.721,03 km v 1h) je empirični hevristični dosežek znotraj 1h proračuna, ne matematično dokazan globalni optimum (za razliko od nu3496 = 96.132, kjer za nativni 3,78 s iOS tek še ni javnega SHA-256 izvoza).",
                "en": "Finland 1.44M (108,723.06 km on the 2 cm grid / 108,723.84 km on original UEF coordinates = −78.16 km below 1h LKH 108,802 km; native iPhone 18 Pro b38 = 108,721.03 km in 1h) is an empirical heuristic result within a 1h budget, not a mathematically proven global optimum (unlike nu3496 = 96,132, where the native 3.78 s iOS run has no public SHA-256 export yet).",
            },
            {
                "id": "limit_json_perm",
                "sl": "Meja log₂(N!)/8 za .json.8zc velja za samostojno permutacijo brez uporabe 2D koordinat mest.",
                "en": "The log₂(N!)/8 bound for .json.8zc applies to a standalone permutation without using 2D city coordinates.",
            },
            {
                "id": "limit_cvetka_rose",
                "sl": "Cvetka 27B (95,0/100) je ovrednotena na internem SL preizkusnem naboru, 8zC-K 100:1 pa je strukturirana destilacija (ne bitno brezizgubni kodek) na zaprtem VAULT2 izpitu s page_id sklici.",
                "en": "Cvetka 27B (95.0/100) is evaluated on our internal SL test suite, and 8zC-K 100:1 is structured distillation (not a bit-exact lossless codec) on the closed VAULT2 exam with page_id citations.",
            },
        ],
        "ip_matrix": [
            {
                "tier": "A · 100 % Clean-Room",
                "sl": "Lastna koda BD × AI Lab (0 B GPL, 0 B zunanjih uteži): 8zC-DNA (E47SRELR 512M & r131 2g), Rust/WASM/ARM64 8zTSP, 0-Float jedra.",
                "en": "Original BD × AI Lab IP (0 B GPL, 0 B external weights): 8zC-DNA (E47SRELR 512M & r131 2g), Rust/WASM/ARM64 8zTSP, 0-Float kernels.",
            },
            {
                "tier": "B · Hibridni / Track B / GPL karantena",
                "sl": "Strogo ločene raziskovalne arene za R4 primerjavo: 8zSilesia-Hybrid V6.2, 8zC-GPU-LLM (Track B), 8zC-AI-H testna arena.",
                "en": "Strictly isolated research arenas for R4 comparison: 8zSilesia-Hybrid V6.2, 8zC-GPU-LLM (Track B), 8zC-AI-H test arena.",
            },
            {
                "tier": "C · Destilacija znanja (100:1)",
                "sl": "8zC-K + RoSE v2: strukturirana obnovljiva znanja s preverljivimi page_id sklici (ločeno od brezizgubnih kodekov).",
                "en": "8zC-K + RoSE v2: structured retrievable knowledge with verifiable page_id citations (separate from lossless codecs).",
            },
            {
                "tier": "D · Nemedicinska raziskava (AC0)",
                "sl": "CFH-Muse 3D (0-Float, AC0 · RESEARCH ONLY, izključno proceduralni podatki v javni predstavitvi, 0 B osebnih posnetkov).",
                "en": "CFH-Muse 3D (0-Float, AC0 · RESEARCH ONLY, strictly procedural data in public demo, 0 B personal recordings).",
            },
        ],
        "facts": facts,
    }
    payload["manifest_sha256"] = canonical_sha256(payload)
    return payload


def embed_into_html(html_path: Path, json_text: str) -> bool:
    if not html_path.exists():
        return False
    src = html_path.read_text(encoding="utf-8")
    pattern = re.compile(
        r'(<script\s+id="showcase-facts"\s+type="application/json">)(.*?)(</script>)',
        re.S,
    )
    if not pattern.search(src):
        raise RuntimeError(f'Missing <script id="showcase-facts" type="application/json"> in {html_path}')
    safe_json = json_text.replace("</", "<\\/")
    updated = pattern.sub(lambda m: m.group(1) + safe_json + m.group(3), src, count=1)
    if updated != src:
        html_path.write_text(updated, encoding="utf-8")
    return True


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--ios-bundle", help="Optional path to mirror showcase_facts.json to iOS bundle")
    args = parser.parse_args()

    payload = build_facts_payload()
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    json_text = json.dumps(payload, indent=2, ensure_ascii=False, sort_keys=False) + "\n"
    OUT_JSON.write_text(json_text, encoding="utf-8")
    file_sha = hashlib.sha256(OUT_JSON.read_bytes()).hexdigest()

    embedded = embed_into_html(DEMO_HTML, json.dumps(payload, ensure_ascii=False, separators=(",", ":")))
    if args.ios_bundle:
        ios_target = Path(args.ios_bundle)
        ios_target.parent.mkdir(parents=True, exist_ok=True)
        ios_target.write_bytes(OUT_JSON.read_bytes())

    print(
        f"BUILD_SHOWCASE_FACTS OK | facts={len(payload['facts'])} | bytes={OUT_JSON.stat().st_size} "
        f"| file_sha256={file_sha[:16]} | manifest_sha256={payload['manifest_sha256'][:16]} | embedded_html={embedded}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
