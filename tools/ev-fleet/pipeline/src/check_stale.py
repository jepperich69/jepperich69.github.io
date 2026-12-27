"""Is a month of Statistics Denmark data overdue? (stdlib only, for CI)

Usage: python src/check_stale.py [PATH/TO/fuel4_monthly.csv] [--today YYYY-MM-DD]
Exit 1 when the newest month in the panel is older than it should be, so the GitHub Action fails
and GitHub sends an email. The Action no longer contacts Statistics Denmark itself (its sites have
been closed to networks outside Denmark since 2026-12-24); the cellar fetches and pushes the raw
data. Without this check a cellar that stopped would go unnoticed.

Statistics Denmark publishes month M around the 10th of month M+1. GRACE_DAY leaves room for a
late release and for a few missed fetches.
"""
from __future__ import annotations

import argparse
import csv
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GRACE_DAY = 20


def expected_month(today: date, grace_day: int = GRACE_DAY) -> str:
    """Newest month (YYYY-MM) that must be in the data on ``today``."""
    back = 1 if today.day >= grace_day else 2
    n = today.year * 12 + (today.month - 1) - back
    return f"{n // 12}-{n % 12 + 1:02d}"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("panel", type=Path, nargs="?", default=ROOT / "Data" / "panels" / "fuel4_monthly.csv")
    ap.add_argument("--today", type=date.fromisoformat, default=None)
    a = ap.parse_args(argv)
    want = expected_month(a.today or date.today())
    with a.panel.open(encoding="utf-8") as f:
        last = max(r["month"] for r in csv.DictReader(f))
    if last >= want:
        print(f"ok: data to {last}, expected at least {want}")
        return 0
    print(f"OVERDUE: data to {last}, expected {want}. Either Statistics Denmark is late or the daily "
          "fetch on the cellar has stopped: see ~/ev-fleet-fetch/fetch.log on the cellar.")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
