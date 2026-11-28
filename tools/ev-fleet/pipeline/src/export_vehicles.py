"""Export the van forecast and the observed lorry/tractor panel as app JSON (DESIGN.md vans decision 7).

Usage:
    python src/export_vehicles.py                         # current panels + fits
    python src/export_vehicles.py --app-data DIR

Writes, separately from the car export so a van problem never blocks the car page:
    app/data/van/vintages/<YYYY-MM>.json and app/data/van/forecast.json (newest vintage + "previous")
    app/data/heavy.json  (observed only: lorries and road tractors by fuel, no forecast)
Same shape as the car forecast.json where the app shares code (observed / forecast / milestones).
Never writes if the simulation fails; writes are atomic.
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

for _v in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS"):
    os.environ.setdefault(_v, "1")

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import vans  # noqa: E402
from fetch_vehicles import HEAVY_INPUTS, VAN_INPUTS, inputs_sha  # noqa: E402
from fiscal import grid  # noqa: E402
from total import _write_atomic  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
FUELS = vans.FUELS                          # BEV, diesel, other
OBS_START = "2018-01"


def _r(x, k=0):
    return [round(float(v), k) if k else int(round(float(v))) for v in x]


def _q(a):
    q = np.percentile(a, [10, 50, 90], axis=0)
    return q


def _roll12(obs_b, obs_t, sim_b, sim_t):
    """Trailing 12-month BEV share of sales, observed tail + simulated months (display smoothing)."""
    nd = sim_b.shape[0]
    b = np.hstack([np.tile(obs_b[-11:], (nd, 1)), sim_b])
    t_ = np.hstack([np.tile(obs_t[-11:], (nd, 1)), sim_t])
    cb, ct = np.cumsum(b, 1), np.cumsum(t_, 1)
    rb = cb[:, 11:] - np.hstack([np.zeros((nd, 1)), cb[:, :-12]])
    rt = ct[:, 11:] - np.hstack([np.zeros((nd, 1)), ct[:, :-12]])
    return rb / np.maximum(rt, 1)


# Van CO2 (user 2026-11-28: CO2 only for vans, no tax). Every value is editable in the app.
CO2_PARAMS = {
    "km": {"v": 20_400, "src": "DST VEJ23: 7,071 mio. van-km in 2025 / mean BIL54 van stock 2025 (about 347,000)"},
    "l_per_100km": {"v": 8.0, "src": "PLACEHOLDER (user 2026-11-28): diesel van, real world; to be replaced by the "
                    "DCE emission-inventory factor (Winther 2024, SR 624)"},
    "co2_per_l": {"v": 2.47, "src": "ASSUMPTION: diesel B7, ~2.65 kg/l fossil diesel less ~7% bio share"},
    "kwh_per_km": {"v": 0.25, "src": "ASSUMPTION: electric van incl. charging losses; range 0.20-0.30"},
}
CO2_FIRST = 2019


def co2_block(sim: dict, panels: Path) -> dict:
    """Inputs for the app's van CO2 panel: BEV van mean stock by year (observed, then forecast
    quantiles). CO2 is linear in the stock, so stock quantiles give CO2 quantiles for any parameters."""
    g = grid()
    st = {}
    for r in csv.DictReader((panels / "van_monthly.csv").open(encoding="utf-8")):
        if r["fuel"] == "BEV":
            st.setdefault(int(r["month"][:4]), []).append(float(r["stock"]))
    yo = [y for y in sorted(st) if len(st[y]) == 12 and y >= CO2_FIRST]
    gy = lambda y: g.get(y, g[min(g)] if y < min(g) else g[max(g)]) if g else None  # noqa: E731
    yrs = np.array([int(m[:4]) for m in sim["months"]])
    b = sim["stock"]["BEV"]
    # a year split between data and forecast (e.g. Jan-Oct observed) combines both, per draw
    ys = [y for y in range(yo[-1] + 1, 2041) if (yrs == y).sum() + len(st.get(y, [])) == 12]
    qs = [np.quantile((b[:, yrs == y].sum(1) + sum(st.get(y, []))) / 12, [0.05, 0.5, 0.95]) for y in ys]
    defaults = {k: v["v"] for k, v in CO2_PARAMS.items()}
    defaults["grid_g_per_kWh"] = g[max(g)] if g else None
    return {"defaults": defaults,
            "sources": {**{k: v["src"] for k, v in CO2_PARAMS.items()},
                        "grid_g_per_kWh": f"Energinet annual average, {max(g)} (held fixed in the forecast)" if g else ""},
            "observed": {"years": yo, "stock": [round(float(np.mean(st[y]))) for y in yo], "grid": [gy(y) for y in yo]},
            "forecast": {"years": ys, "q05": [round(float(q[0])) for q in qs], "q50": [round(float(q[1])) for q in qs],
                         "q95": [round(float(q[2])) for q in qs]}}


def observed_vans(panels: Path) -> dict:
    S, R = {}, {}
    for r in csv.DictReader((panels / "van_monthly.csv").open(encoding="utf-8")):
        if r["month"] >= OBS_START:
            S.setdefault(r["month"], {})[r["fuel"]] = int(float(r["stock"]))
            R.setdefault(r["month"], {})[r["fuel"]] = int(float(r["new_reg"]))
    months = sorted(S)
    out = {"months": months, **{f: [S[m][f] for m in months] for f in FUELS}}
    out["sales_total"] = [sum(R[m].values()) for m in months]
    out["sales_BEV"] = [R[m]["BEV"] for m in months]
    return out


def build_vans(panels: Path, fits: Path, n: int = 500) -> dict:
    sim = vans.simulate(n=n, panels=panels, fits=fits)
    obs = observed_vans(panels)
    last = obs["months"][-1]
    if sim["months"][0] <= last:
        raise ValueError("van simulation does not start after the last observation")
    tot = sum(sim["stock"][f] for f in FUELS)
    fc = {"months": sim["months"]}
    for f in FUELS:
        q = _q(sim["stock"][f])
        fc[f] = {"q10": _r(q[0]), "q50": _r(q[1]), "q90": _r(q[2])}
    q = _q(sim["stock"]["BEV"] / tot)
    fc["bev_fleet_share"] = {k: _r(v, 4) for k, v in zip(("q10", "q50", "q90"), q)}
    R_tot = sum(sim["sales"][f] for f in FUELS)
    q = _q(_roll12(obs["sales_BEV"], obs["sales_total"], sim["sales"]["BEV"], R_tot))
    fc["bev_sales_share"] = {k: _r(v, 4) for k, v in zip(("q10", "q50", "q90"), q)}
    bev = obs["BEV"][-1]
    head = {"bev_stock": bev, "bev_change_12m": bev - obs["BEV"][-13],
            "bev_share_of_fleet": round(bev / sum(obs[f][-1] for f in FUELS), 4),
            "bev_share_of_sales_12m": round(sum(obs["sales_BEV"][-12:]) / sum(obs["sales_total"][-12:]), 4),
            "to_goal": max(100_000 - bev, 0), "goal": 100_000, "diesel_stock": obs["diesel"][-1]}
    sfit = json.loads((fits / "shares_van.json").read_text("utf-8"))
    return {
        "class": "van",
        "vintage": last,
        "inputs_sha": inputs_sha(panels, VAN_INPUTS),
        "generated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source": "Danmarks Statistik (BIL53, BIL54, BIL8, BIL5)",
        "draws": n,
        "headline": head,
        "milestones": vans.milestones(sim),
        "observed": obs,
        "forecast": fc,
        "co2": co2_block(sim, panels),
        "assumptions": {"bev_ceiling": sfit["bev"]["c"], "import_ratio": sim["link"]["kappa"],
                        "exit_rule": sim["link"]["rule"]},
    }


def build_heavy(panels: Path) -> dict:
    rows = list(csv.DictReader((panels / "heavy_monthly.csv").open(encoding="utf-8")))
    months = sorted({r["month"] for r in rows})
    out = {"class": "heavy", "vintage": months[-1], "inputs_sha": inputs_sha(panels, HEAVY_INPUTS),
           "generated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
           "source": "Danmarks Statistik (BIL53, BIL54)", "months": months}
    for ty in ("lorry", "tractor"):
        S = {(r["month"], r["fuel"]): int(float(r["stock"])) for r in rows if r["type"] == ty}
        R = {(r["month"], r["fuel"]): int(float(r["new_reg"])) for r in rows if r["type"] == ty}
        out[ty] = {f: [S[(m, f)] for m in months] for f in FUELS}
        out[ty]["sales_BEV"] = [R[(m, "BEV")] for m in months]
        out[ty]["sales_total"] = [sum(R[(m, f)] for f in FUELS) for m in months]
    return out


def previous_block(vdir: Path, vintage: str) -> dict | None:
    older = sorted(p.stem for p in vdir.glob("*.json") if p.stem < vintage)
    if not older:
        return None
    prev = json.loads((vdir / f"{older[-1]}.json").read_text("utf-8"))
    return {"vintage": prev["vintage"], "headline": prev["headline"], "milestones": prev["milestones"]}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--panels", type=Path, default=ROOT / "Data" / "panels")
    ap.add_argument("--fits", type=Path, default=ROOT / "Data" / "fits")
    ap.add_argument("--app-data", type=Path, default=ROOT / "app" / "data")
    ap.add_argument("--heavy-only", action="store_true", help="only heavy.json (used when the van fit failed its gate)")
    a = ap.parse_args(argv)
    dump = lambda o: json.dumps(o, separators=(",", ":"), allow_nan=False)  # noqa: E731
    rc = 0
    try:
        h = build_heavy(a.panels)
        a.app_data.mkdir(parents=True, exist_ok=True)
        _write_atomic(a.app_data / "heavy.json", lambda f: f.write_text(dump(h), "utf-8"))
        print(f"heavy.json written ({h['vintage']})")
    except Exception as e:                       # noqa: BLE001
        print(f"heavy export failed, previous heavy.json kept: {e}", file=sys.stderr)
        rc = 1
    if a.heavy_only:
        return rc
    try:
        out = build_vans(a.panels, a.fits)
        vdir = a.app_data / "van" / "vintages"
        vdir.mkdir(parents=True, exist_ok=True)
        _write_atomic(vdir / f"{out['vintage']}.json", lambda f: f.write_text(dump(out), "utf-8"))
        newest = sorted(p.stem for p in vdir.glob("*.json"))[-1]
        cur = json.loads((vdir / f"{newest}.json").read_text("utf-8"))
        cur["previous"] = previous_block(vdir, newest)
        _write_atomic(a.app_data / "van" / "forecast.json", lambda f: f.write_text(dump(cur), "utf-8"))
        print(f"van vintage {out['vintage']} written; van/forecast.json = {newest}")
    except Exception as e:                       # noqa: BLE001
        print(f"van export failed, previous van/forecast.json kept: {e}", file=sys.stderr)
        rc = 1
    return rc


if __name__ == "__main__":
    raise SystemExit(main())
