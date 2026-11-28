"""Panels for vans, lorries and road tractors from Statistics Denmark (stdlib only, for CI).

Usage:
    python src/fetch_vehicles.py              # refresh cache where DST has updated, rebuild panels
    python src/fetch_vehicles.py --offline    # rebuild from cache only
    python src/fetch_vehicles.py --out DIR    # panel directory (default: Data/panels)
    python src/fetch_vehicles.py --check APPDATA   # no fetch: is the van panel newer than APPDATA/van/forecast.json?

Separate from fetch.py on purpose (DESIGN.md, vans decision 6): a problem in the van or heavy
data must never block the passenger-car forecast.

Outputs:
    van_monthly.csv    month, fuel, new_reg (BIL53), stock (BIL54)      fuel = BEV/diesel/other, 2018-01 ->
    van_annual.csv     year, stock_1jan (BIL8), young_1jan (ages 0-4, BIL8), new_reg (BIL5)   1993 ->
    heavy_monthly.csv  month, type (lorry/tractor), fuel, new_reg, stock   2021-01 ->
    vehicles_manifest.json
Leasing: the register counts the user of a vehicle, so leased vehicles are in every total
(DESIGN.md). BRUG = 1000 (all uses) is used throughout.
"""
from __future__ import annotations

import argparse
import csv
import json
import sys
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from dst import Cache  # noqa: E402
from fetch import month_iso  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
TOTAL = "20200"
VAN, LORRY, TRACTOR = "4000102000", "4000103000", "4000103030"
TYPES = {VAN: "van", LORRY: "lorry", TRACTOR: "tractor"}
FIRST = {VAN: "2018-01", LORRY: "2021-01", TRACTOR: "2021-01"}
BIL5_VANS = ["4000102010", "4000102020", "4000102030"]          # vans by gross weight, sum = vans
FUEL3 = {"20225": "BEV", "20210": "diesel"}                     # everything else -> other
FUEL3_ORDER = ["BEV", "diesel", "other"]
YOUNG_AGES = ("0", "1", "2", "3", "4")


def fuel3(driv: str) -> str:
    return FUEL3.get(driv, "other")


def aggregate(rows_reg: list[dict], rows_stk: list[dict], first: str) -> tuple[list[dict], list[str]]:
    """Monthly fuel3 panel for one vehicle type, from first on, with checks.
    Returns (rows, problems). A missing count after the first published value is a problem, and
    fuel sums must equal the published total exactly (a suppressed '..' must not become 0)."""
    probs = []
    cells: dict[tuple[str, str], dict] = {}
    for rows, col in ((rows_reg, "new_reg"), (rows_stk, "stock")):
        for r in rows:
            m = month_iso(r["TID"])
            if m < first:
                continue
            k = (m, r["DRIV"])
            cells.setdefault(k, {"new_reg": None, "stock": None})
            if cells[k][col] is not None:
                probs.append(f"duplicate {col} {k}")
            cells[k][col] = r["INDHOLD"]
    months = sorted({m for m, _ in cells})
    codes = sorted({d for _, d in cells})
    for d in codes:
        for c in ("new_reg", "stock"):
            started = False
            for m in months:
                v = cells.get((m, d), {}).get(c)
                if v is not None:
                    started = True
                elif started and d in (TOTAL, *FUEL3):
                    probs.append(f"{d} {c} missing in {m} after earlier values")
    agg: dict[tuple[str, str], dict] = defaultdict(lambda: {"new_reg": 0, "stock": 0})
    for (m, d), v in cells.items():
        if d == TOTAL:
            continue
        for c in ("new_reg", "stock"):
            agg[(m, fuel3(d))][c] += v[c] or 0
    for m in months:
        tot = cells.get((m, TOTAL))
        if tot is None or tot["stock"] is None or tot["new_reg"] is None:
            probs.append(f"total missing in {m}")
            continue
        for c in ("new_reg", "stock"):
            s = sum(agg[(m, f)][c] for f in FUEL3_ORDER)
            if s != tot[c]:
                probs.append(f"{c} fuels sum to {s} but total is {tot[c]} in {m}")
    out = [{"month": m, "fuel": f, **agg[(m, f)]} for m in months for f in FUEL3_ORDER]
    return out, probs


def build(cache: Cache, offline: bool = False) -> dict:
    get = lambda t, v: cache.get(t, v, offline=offline)  # noqa: E731
    sel = {"OMRÅDE": ["000"], "BILTYPE": list(TYPES), "BRUG": ["1000"], "DRIV": ["*"], "Tid": ["*"]}
    reg, m53 = get("BIL53", sel)
    stk, m54 = get("BIL54", sel)
    age, m8 = get("BIL8", {"BILTYPE": [VAN], "ALDER1": ["IALT", *YOUNG_AGES], "Tid": ["*"]})
    b5, m5 = get("BIL5", {"BILTYPE": BIL5_VANS, "Tid": ["*"]})

    probs, panels = [], {}
    by_type = {bt: ([r for r in reg if r["BILTYPE"] == bt], [r for r in stk if r["BILTYPE"] == bt]) for bt in TYPES}
    rows, p = aggregate(*by_type[VAN], FIRST[VAN])
    probs += [f"van: {x}" for x in p]
    panels["van_monthly"] = rows
    heavy = []
    for bt in (LORRY, TRACTOR):
        rows, p = aggregate(*by_type[bt], FIRST[bt])
        probs += [f"{TYPES[bt]}: {x}" for x in p]
        heavy += [{"month": r["month"], "type": TYPES[bt], **{k: r[k] for k in ("fuel", "new_reg", "stock")}} for r in rows]
    panels["heavy_monthly"] = sorted(heavy, key=lambda r: (r["month"], r["type"], FUEL3_ORDER.index(r["fuel"])))

    # annual vans: 1 January stock and young stock (BIL8), registrations per year (BIL5)
    st: dict[int, dict] = defaultdict(dict)
    for r in age:
        st[int(r["TID"])][r["ALDER1"]] = r["INDHOLD"]
    regy: dict[int, int] = defaultdict(int)
    nmon: dict[int, int] = defaultdict(int)
    for r in b5:
        y = int(r["TID"][:4])
        if r["INDHOLD"] is None:
            probs.append(f"BIL5 {r['BILTYPE']} missing in {r['TID']}")
            continue
        regy[y] += r["INDHOLD"]
        nmon[y] += 1
    annual = []
    for y in sorted(st):
        s = st[y]
        if s.get("IALT") is None or any(s.get(a) is None for a in YOUNG_AGES):
            probs.append(f"BIL8 vans {y}: missing age cells")
            continue
        full = nmon.get(y, 0) == 12 * len(BIL5_VANS)
        annual.append({"year": y, "stock_1jan": s["IALT"], "young_1jan": sum(s[a] for a in YOUNG_AGES),
                       "new_reg": regy[y] if full else ""})
    panels["van_annual"] = annual

    # cross-check: BIL8 1 January van stock vs BIL54 December stock of the year before
    dec = {int(r["month"][:4]) + 1: 0 for r in panels["van_monthly"] if r["month"].endswith("-12")}
    for r in panels["van_monthly"]:
        if r["month"].endswith("-12"):
            dec[int(r["month"][:4]) + 1] += r["stock"]
    xchk = {y: round(st[y]["IALT"] / dec[y] - 1, 4) for y in dec if y in st and st[y].get("IALT")}
    if any(abs(v) > 0.02 for v in xchk.values()):
        probs.append(f"BIL8 vs BIL54 December stock differ by more than 2%: {xchk}")

    months = [r["month"] for r in panels["van_monthly"]]
    panels["vehicles_manifest"] = {
        "built_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "tables": {m["table"]: {"updated": m["updated"], "fetched_at": m["fetched_at"], "n_rows": m["n_rows"]}
                   for m in (m53, m54, m8, m5)},
        "coverage": {"van_monthly": [months[0], months[-1]],
                     "heavy_monthly": [panels["heavy_monthly"][0]["month"], panels["heavy_monthly"][-1]["month"]],
                     "van_annual": [annual[0]["year"], annual[-1]["year"]]},
        "checks": {"bil8_vs_bil54_dec_rel_diff": xchk},
    }
    if probs:
        raise ValueError("vehicle input checks failed: " + "; ".join(probs[:20]))
    return panels


def write(panels: dict, out: Path) -> None:
    out.mkdir(parents=True, exist_ok=True)
    for name, rows in panels.items():
        if name == "vehicles_manifest":
            (out / f"{name}.json").write_text(json.dumps(rows, indent=2), "utf-8")
            continue
        tmp = out / f"{name}.csv.tmp"
        with tmp.open("w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
            w.writeheader()
            w.writerows(rows)
        tmp.replace(out / f"{name}.csv")


VAN_INPUTS = ("van_monthly.csv", "van_annual.csv")
HEAVY_INPUTS = ("heavy_monthly.csv",)


def inputs_sha(panels: Path, names: tuple) -> str:
    """Fingerprint of the input panels (line endings normalised), as check_new.inputs_sha for cars."""
    import hashlib
    h = hashlib.sha256()
    for name in names:
        p = panels / name
        if p.exists():
            h.update(name.encode())
            h.update(p.read_bytes().replace(b"\r\n", b"\n"))
    return h.hexdigest()


def check_new(panels: Path, app_data: Path) -> dict:
    """new (vans): the van panel has a month after the published van vintage, or the van inputs were
    revised (fingerprint differs), or nothing is published yet. new_heavy: the same for heavy.json.
    (Codex review v0.2 #3: revisions without a new month must trigger an update too.)"""
    import os
    rows = list(csv.DictReader((panels / "van_monthly.csv").open(encoding="utf-8")))
    last = max(r["month"] for r in rows)
    f, fh_ = app_data / "van" / "forecast.json", app_data / "heavy.json"
    pub = json.loads(f.read_text("utf-8")) if f.exists() else {}
    hpub = json.loads(fh_.read_text("utf-8")) if fh_.exists() else {}
    vint = pub.get("vintage", "")
    new = last > vint or pub.get("inputs_sha") != inputs_sha(panels, VAN_INPUTS)
    new_h = hpub.get("inputs_sha") != inputs_sha(panels, HEAVY_INPUTS)
    out = {"new": "true" if new else "false", "new_heavy": "true" if new_h else "false", "last": last, "vintage": vint}
    gh = os.environ.get("GITHUB_OUTPUT")
    if gh:
        with open(gh, "a", encoding="utf-8") as fh:
            fh.write("".join(f"{k}={v}\n" for k, v in out.items()))
    return out


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--check", type=Path, default=None, metavar="APPDATA")
    ap.add_argument("--offline", action="store_true")
    ap.add_argument("--cache", type=Path, default=ROOT / "Data" / "raw")
    ap.add_argument("--out", type=Path, default=ROOT / "Data" / "panels")
    a = ap.parse_args(argv)
    if a.check is not None:
        print(json.dumps(check_new(a.out, a.check)))
        return 0
    panels = build(Cache(a.cache), offline=a.offline)
    write(panels, a.out)
    print(json.dumps({k: panels["vehicles_manifest"][k] for k in ("coverage", "checks")}, indent=1))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
