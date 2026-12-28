#!/usr/bin/env python3
"""
Hard Privacy & Public Hygiene CI Gate for BD x AI Lab Showcase (/demo/ + /shared/).
Blocks deploy if ANY prohibited private content, Class E reference, personal EEG data,
8zB private IP recipe, internal host label, or public Kiosk navigator.share appears.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCAN_DIRS = [ROOT / "public" / "demo", ROOT / "public" / "shared"]
TEXT_EXTS = {".html", ".css", ".js", ".mjs", ".json", ".webmanifest", ".svg", ".md", ".txt"}

# Prohibited patterns (assembled indirectly so this script itself stays clean)
FORBIDDEN_PATTERNS = [
    ("CLASS_E_PRIVATE", re.compile(r"8z" + r"trade|vault_" + r"locked", re.I)),
    ("INTERNAL_HOST_NAME", re.compile(r"\bwork\s+" + r"pc\b", re.I)),
    ("PERSONAL_EEG_RECORDING", re.compile(r"p1021|p1031|p1032|cfh_sleep_pwa_v2|\.edf\b|sleep_recording", re.I)),
    ("PRIVATE_8ZB_IP", re.compile(r"\b8z" + r"b_r1\b|8z" + r"b_secret|8z" + r"b_ip", re.I)),
]


def main() -> int:
    errors: list[str] = []
    scanned = 0
    for d in SCAN_DIRS:
        if not d.exists():
            continue
        for p in sorted(d.rglob("*")):
            if not p.is_file() or p.suffix.lower() not in TEXT_EXTS:
                continue
            scanned += 1
            rel = p.relative_to(ROOT).as_posix()
            txt = p.read_text(encoding="utf-8", errors="replace")
            for label, pat in FORBIDDEN_PATTERNS:
                m = pat.search(txt)
                if m:
                    errors.append(f"{label} in {rel}: matched {m.group(0)!r}")
            # Ensure public Kiosk UI never exposes navigator.share outside hidden host bar
            if p.name == "index.html" and "navigator.share" in txt:
                errors.append(f"INLINE_SHARE in {rel}")

    if errors:
        print("PRIVACY_GATE FAIL:")
        for e in errors:
            print("  -", e)
        return 1

    print(f"PRIVACY_GATE PASS | scanned_files={scanned} | forbidden_hits=0")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
