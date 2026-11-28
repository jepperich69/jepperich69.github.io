"""Is there new input for the published forecast? (stdlib only, for CI)

Usage: python src/check_new.py PATH/TO/forecast.json
Prints new=true|false and last=<YYYY-MM>; appends both to $GITHUB_OUTPUT when set.

new = true when the panels have a later month than the published vintage, or (Codex #8) when
the model inputs changed without a new month, e.g. DST revised earlier months. The second test
compares a SHA-256 fingerprint of the input panels with the one export.py stored in
forecast.json ("inputs_sha"); a forecast without a stored fingerprint uses the month test only.
"""
from __future__ import annotations

import csv
import hashlib
import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INPUTS = ("fuel4_monthly.csv", "population.csv", "age_fuel.csv")


def inputs_sha(panels: Path = ROOT / "Data" / "panels") -> str:
    """Fingerprint of the panels the model is fitted to (line endings normalised)."""
    h = hashlib.sha256()
    for name in INPUTS:
        p = panels / name
        if p.exists():
            h.update(name.encode())
            h.update(p.read_bytes().replace(b"\r\n", b"\n"))
    return h.hexdigest()


def main(argv=None) -> int:
    a = argv if argv is not None else sys.argv[1:]
    fc = Path(a[0])
    panels = Path(a[1]) if len(a) > 1 else ROOT / "Data" / "panels"
    rows = csv.DictReader((panels / "fuel4_monthly.csv").open(encoding="utf-8"))
    last = max(r["month"] for r in rows)
    pub = json.loads(fc.read_text("utf-8")) if fc.exists() else {}
    vint, sha = pub.get("vintage", ""), pub.get("inputs_sha")
    revised = bool(sha) and last == vint and sha != inputs_sha(panels)
    new = last > vint or revised
    out = f"new={'true' if new else 'false'}\nlast={last}\n"
    print(out.strip(), f"(published {vint or 'none'}{', inputs revised' if revised else ''})")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as f:
            f.write(out)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
