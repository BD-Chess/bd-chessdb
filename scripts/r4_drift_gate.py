#!/usr/bin/env python3
"""
Record-to-Web Drift = 0 & R4 Honesty CI Gate for BD x AI Lab Showcase (/demo/).
Verifies:
  1. public/demo/data/showcase_facts.json exists, passes schema & every fact has PASS + SL/EN guardrails + SHA-256.
  2. Embedded <script id="showcase-facts"> in public/demo/index.html matches showcase_facts.json manifest_sha256.
  3. No hardcoded measurement numbers in public/demo/index.html (outside JSON), demo-app.mjs, or profiles.json.
  4. Optional iOS bundle showcase_facts.json matches byte-for-byte if --ios-bundle is given.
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
    "tsp_finland_1h_browser",
    "tsp_nu3496_ios_native",
    "c_enwik8_gpu_llm_track_b",
    "c_enwik8_hutter_arena",
    "c_silesia_hybrid_v62",
    "c_silesia_dna_cleanroom",
    "bridge_tsp_8zc_finland",
    "ai_cvetka_27b_local",
    "ai_rose_100to1",
    "cfh_muse_3d_ac0",
]

# Detect hardcoded benchmark numbers that must come from showcase_facts.json
HARDCODED_BENCH_RE = re.compile(
    r"\b(?:108[.,]723|108[.,]802|8[.,]315[.,]960|10[.,]813[.,]431|24[.,]594[.,]540|35[.,]984[.,]534|0[.,]6653|0[.,]9284|95[.,]0/100|29[.,]2\s*t/s|9[.,]96\s*MB)\b"
)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--ios-bundle", help="Optional iOS showcase_facts.json path for byte-parity check")
    args = parser.parse_args()

    errors: list[str] = []
    if not FACTS_JSON.exists():
        print("R4_DRIFT_GATE FAIL: missing", FACTS_JSON)
        return 1

    data = json.loads(FACTS_JSON.read_text(encoding="utf-8"))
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
        if not f.get("verified_date") or not f.get("source_sha256"):
            errors.append(f"Fact {k} missing verified_date or source_sha256")

    # Check HTML embed parity + no hardcoded benchmark numbers outside JSON script
    if DEMO_HTML.exists():
        html = DEMO_HTML.read_text(encoding="utf-8")
        m = re.search(r'<script\s+id="showcase-facts"\s+type="application/json">(.*?)</script>', html, re.S)
        if not m:
            errors.append("Missing embedded <script id=\"showcase-facts\"> in demo/index.html")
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
        f"| manifest_sha256={data['manifest_sha256'][:16]} | hardcoded_violations=0"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
