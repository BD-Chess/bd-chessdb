#!/usr/bin/env python3
"""
Record-to-Web Drift = 0 & R4 Honesty CI Gate for BD x AI Lab Showcase (/demo/).
Verifies:
  1. public/demo/data/showcase_facts.json exists, passes schema & every fact has PASS + SL/EN guardrails.
  2. ZERO synthetic/placeholder SHA-256 hashes (blocks 0385f2ef prefix, >=16 consecutive zeros, invalid hex).
  3. Strict separation of artifact_sha256 vs manifest_sha256, and honest null + result_ref when no public SHA-256 exists.
  4. Unified RHP / RHPi / RHP8 naming (0 stray fRHP in public /demo/).
  5. Embedded <script id="showcase-facts"> in public/demo/index.html matches showcase_facts.json manifest_sha256.
  6. No hardcoded measurement numbers in public/demo/index.html (outside JSON), demo-app.mjs, or profiles.json.
  7. Optional iOS bundle showcase_facts.json matches byte-for-byte if --ios-bundle is given.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FACTS_JSON = ROOT / "public" / "demo" / "data" / "showcase_facts.json"
DEMO_HTML = ROOT / "public" / "demo" / "index.html"
DEMO_APP = ROOT / "public" / "demo" / "demo-app.mjs"
PROFILES_JSON = ROOT / "public" / "demo" / "data" / "profiles.json"

REQUIRED_FACTS = [
    "pattern_law",
    "pi_by_area",
    "claustrum_fleet_r6",
    "tsp_finland_1h_browser",
    "tsp_nu3496_ios_native",
    "bridge_tsp_8zc_finland",
    "c_enwik8_gpu_llm_track_b",
    "c_enwik8_hutter_arena",
    "c_silesia_hybrid_v62",
    "c_silesia_dna_cleanroom",
    "c_silesia_dna_r131_2g",
    "ai_cvetka_27b_local",
    "ai_rose_100to1",
    "cfh_muse_3d_ac0",
]

HEX64_RE = re.compile(r"^[0-9a-f]{64}$")
STRAY_FRHP_RE = re.compile(r"\bfRHP", re.I)

# Detect hardcoded benchmark numbers that must come from showcase_facts.json
HARDCODED_BENCH_RE = re.compile(
    r"\b(?:108[.,]723|108[.,]802|8[.,]315[.,]960|10[.,]813[.,]431|24[.,]594[.,]540|35[.,]984[.,]534|35[.,]514[.,]906|0[.,]6653|0[.,]9284|95[.,]0/100|29[.,]2\s*t/s|9[.,]96\s*MB)\b"
)


def validate_real_sha(label: str, val: object, errors: list[str]) -> None:
    if val is None:
        return
    if not isinstance(val, str) or not HEX64_RE.match(val):
        errors.append(f"{label} is not a valid 64-char lowercase SHA-256 hex digest: {val!r}")
        return
    if val.startswith("0385f2ef") or ("0" * 16) in val:
        errors.append(f"{label} looks like a synthetic/placeholder SHA-256: {val}")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--ios-bundle", help="Optional iOS showcase_facts.json path for byte-parity check")
    args = parser.parse_args()

    errors: list[str] = []
    if not FACTS_JSON.exists():
        print("R4_DRIFT_GATE FAIL: missing", FACTS_JSON)
        return 1

    raw_json_text = FACTS_JSON.read_text(encoding="utf-8")
    if "0385f2ef" in raw_json_text:
        errors.append("Forbidden synthetic hash prefix '0385f2ef' found in showcase_facts.json")
    if STRAY_FRHP_RE.search(raw_json_text):
        errors.append("Stray 'fRHP' naming found in showcase_facts.json (use RHP/RHPi/RHP8)")

    data = json.loads(raw_json_text)
    facts = data.get("facts", {})
    if data.get("schema") != "8z.showcase.facts/1":
        errors.append(f"Unexpected schema: {data.get('schema')}")
    if "HP PC" not in data.get("fleet_public_names", []):
        errors.append("fleet_public_names missing 'HP PC'")

    for k in REQUIRED_FACTS:
        f = facts.get(k)
        if not isinstance(f, dict):
            errors.append(f"Missing required fact: {k}")
            continue
        if f.get("r4_status") != "PASS":
            errors.append(f"Fact {k} r4_status != PASS")
        if not f.get("r4_guardrail_sl") or not f.get("r4_guardrail_en"):
            errors.append(f"Fact {k} missing SL/EN R4 guardrail")
        if not f.get("verified_date"):
            errors.append(f"Fact {k} missing verified_date")
        if not f.get("result_ref"):
            errors.append(f"Fact {k} missing result_ref")

        art_sha = f.get("artifact_sha256")
        man_sha = f.get("manifest_sha256")
        src_sha = f.get("source_sha256")
        validate_real_sha(f"{k}.artifact_sha256", art_sha, errors)
        validate_real_sha(f"{k}.manifest_sha256", man_sha, errors)
        validate_real_sha(f"{k}.source_sha256", src_sha, errors)

        expected_src = art_sha or man_sha
        if src_sha != expected_src:
            errors.append(f"Fact {k} source_sha256 mismatch vs artifact_sha256/manifest_sha256")
        if src_sha is None and f.get("source_sha256_kind") != "none":
            errors.append(f"Fact {k} has null source_sha256 without source_sha256_kind='none'")

    # Check HTML embed parity + no hardcoded benchmark numbers outside JSON script
    if DEMO_HTML.exists():
        html = DEMO_HTML.read_text(encoding="utf-8")
        if "0385f2ef" in html:
            errors.append("Forbidden synthetic hash prefix '0385f2ef' found in demo/index.html")
        if STRAY_FRHP_RE.search(html):
            errors.append("Stray 'fRHP' naming found in demo/index.html")
        m = re.search(r'<script\s+id="showcase-facts"\s+type="application/json">(.*?)</script>', html, re.S)
        if not m:
            errors.append('Missing embedded <script id="showcase-facts"> in demo/index.html')
        else:
            try:
                emb = json.loads(m.group(1).replace("<\\/", "</"))
                if emb.get("manifest_sha256") != data.get("manifest_sha256"):
                    errors.append("Embedded showcase-facts manifest_sha256 mismatch with showcase_facts.json")
            except Exception as exc:
                errors.append(f"Invalid embedded showcase-facts JSON: {exc}")
            stripped_html = html[: m.start()] + html[m.end() :]
            hm = HARDCODED_BENCH_RE.search(stripped_html)
            if hm:
                errors.append(f"Hardcoded benchmark number in demo/index.html: {hm.group(0)}")
    else:
        errors.append("Missing public/demo/index.html")

    for target in (DEMO_APP, PROFILES_JSON):
        if target.exists():
            txt = target.read_text(encoding="utf-8")
            hm = HARDCODED_BENCH_RE.search(txt)
            if hm:
                errors.append(f"Hardcoded benchmark number in {target.name}: {hm.group(0)}")
            if STRAY_FRHP_RE.search(txt):
                errors.append(f"Stray 'fRHP' naming found in {target.name}")

    if args.ios_bundle:
        ios_p = Path(args.ios_bundle)
        if not ios_p.exists():
            errors.append(f"Missing iOS bundle facts file: {ios_p}")
        elif hashlib.sha256(ios_p.read_bytes()).hexdigest() != hashlib.sha256(FACTS_JSON.read_bytes()).hexdigest():
            errors.append("Byte mismatch between web showcase_facts.json and iOS bundle showcase_facts.json")

    if errors:
        print("R4_DRIFT_GATE FAIL:")
        for e in errors:
            print("  -", e)
        return 1

    print(
        f"R4_DRIFT_GATE PASS | required_facts={len(REQUIRED_FACTS)}/{len(REQUIRED_FACTS)} "
        f"| manifest_sha256={data['manifest_sha256'][:16]} | fake_hashes=0 | hardcoded_violations=0"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
