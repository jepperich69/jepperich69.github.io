"""Van fleet forecast: market size, total exits, exits by fuel and the monthly simulation.

Usage:
    python src/vans.py fit        [--panels DIR] [--out DIR] [--end YYYY-MM]   # market size + exit rate
    python src/vans.py simulate   [--panels DIR] [--fits DIR]                  # -> simulation_van.{json,npz}
The fuel shares are fitted by `python src/shares.py --class van` (-> shares_van.{json,npz}).

Design (DESIGN.md, vans decisions 1-10, user 2026-11-28):
  market size  y_t = log T_t, damped local linear trend (level a, drift b):
               a_t = a_{t-1} + b_{t-1} + eta_t,  b_t = phi b_{t-1} + zeta_t,  y_t = a_t + e_t.
               Monthly from 2018-01 (BIL54). No covariates. Benchmark: flat stock.
  total exits  E_t = r_y / 12 x T_{t-1}; r_y = annual net exit rate, AR(1) on log r around a level
               (total.model_exit), years 2012 -> (BIL8 1 January stock + BIL5 registrations).
  sales        R_t = T_t - T_{t-1} + E_t (if negative: R_t = 0, E_t = T_{t-1} - T_t), split by the
               BEV / diesel / other shares of shares.py --class van.
  exits        diesel: flat at its latest rate plus a draw shift_d (user decision 2026-11-28; the
               age rule r_d = r_d0 + shift_d + a_d (y0_d - y_d) stays available via simulate(rule="age")
               as a backtest sensitivity; a_d by OLS on 2019 -> is reported, not used). other: flat. BEV: the residual of
               the total, with net used imports = kappa x new BEV sales (the car rule; kappa from
               2024-25) and BEV scrappage >= 0, as exits.allocate_residual does for cars.
Draws are independent across layers.
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import sys
from collections import defaultdict
from pathlib import Path

for _v in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS"):
    os.environ.setdefault(_v, "1")

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shares  # noqa: E402
import total  # noqa: E402
from total import _next_month, _write_atomic, diagnostics, q, run  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
FUELS = ["BEV", "diesel", "other"]
START = "2018-01"
EXIT_FIRST = 2012
LINK_FIRST = 2019            # first year with a December stock by fuel before it (2018-12)
YOUNG_MONTHS = 60
PRE2018_NONDIESEL = 0.064    # non-diesel share of van registrations, 2018-2020 mean (fills months before 2018)
MAX_RATE, MIN_RATE = 0.30, -0.10
BIL8_RELEASE_MONTH = "03"    # BIL8 (1 January stock by age) is published around March
HORIZON = "2040-12"
N_DRAWS = 500
MILESTONES = {"van_bev_100k": "BEV >= 100,000", "van_bev_above_diesel": "BEV > diesel",
              "van_bev_half_fleet": "BEV >= 50% of vans", "van_diesel_below_100k": "diesel < 100,000"}


# ---------------------------------------------------------------- data

def load(panels: Path, end: str | None = None) -> dict:
    """Monthly van panel (to `end`) and the annual series."""
    S, R = defaultdict(dict), defaultdict(dict)
    for r in csv.DictReader((panels / "van_monthly.csv").open(encoding="utf-8")):
        if r["month"] >= START and (end is None or r["month"] <= end):
            S[r["month"]][r["fuel"]] = float(r["stock"])
            R[r["month"]][r["fuel"]] = float(r["new_reg"])
    months = sorted(S)
    for a_, b_ in zip(months, months[1:]):
        if _next_month(a_) != b_:
            raise ValueError(f"gap in van panel between {a_} and {b_}")
    last = months[-1]
    ann = {}
    for r in csv.DictReader((panels / "van_annual.csv").open(encoding="utf-8")):
        y = int(r["year"])
        # Known at `last` (Codex review v0.2 #5): the BIL8 count of 1 January y is published around March y,
        # so before that the stock comes from the BIL54 December stock of y-1 (within 0.05% of BIL8) and the
        # young share is unknown. Registrations (BIL5, monthly) are known for full years up to `last`.
        if y <= int(last[:4]) + (1 if last.endswith("-12") else 0):
            reg = float(r["new_reg"]) if r["new_reg"] and y < int(last[:4]) + (1 if last.endswith("-12") else 0) else None
            if last >= f"{y}-{BIL8_RELEASE_MONTH}":
                ann[y] = {"stock": float(r["stock_1jan"]), "young": float(r["young_1jan"]), "reg": reg}
            elif f"{y - 1}-12" in S:
                ann[y] = {"stock": float(sum(S[f"{y - 1}-12"].values())), "young": float("nan"), "reg": reg}
    T = np.array([sum(S[m].values()) for m in months])
    return {"months": months, "S": S, "R": R, "T": T, "annual": ann, "last": last}


def total_exit_rates(d: dict) -> tuple[np.ndarray, np.ndarray]:
    """Annual van net exit rate (all fuels): (stock 1 Jan y + registrations y - stock 1 Jan y+1) / stock 1 Jan y."""
    a = d["annual"]
    yrs = [y for y in sorted(a) if y >= EXIT_FIRST and a[y]["reg"] is not None and y + 1 in a]
    r = [(a[y]["stock"] + a[y]["reg"] - a[y + 1]["stock"]) / a[y]["stock"] for y in yrs]
    return np.array(yrs), np.array(r)


def young_diesel_at(d: dict, y: int) -> float:
    """Young diesel share at 1 January y: (vans aged 0-4, BIL8, all fuels - non-diesel registrations
    of the 60 months before) / diesel stock at the end of December y-1. Months before 2018 are
    filled with PRE2018_NONDIESEL x the BIL5 annual van registrations / 12."""
    S, R, a = d["S"], d["R"], d["annual"]
    dec = f"{y - 1}-12"
    if a.get(y, {}).get("young") is None or dec not in S:
        return float("nan")
    nd = 0.0
    for yy in range(y - 5, y):
        for k in range(1, 13):
            m = f"{yy}-{k:02d}"
            if m in R:
                nd += R[m]["BEV"] + R[m]["other"]
            elif a.get(yy, {}).get("reg") is not None:
                nd += PRE2018_NONDIESEL * a[yy]["reg"] / 12
            else:
                return float("nan")
    return (a[y]["young"] - nd) / S[dec]["diesel"]


def fuel_history(d: dict) -> dict:
    """Annual exit rates by fuel (from December stocks) and the derived young diesel share."""
    S, R, a = d["S"], d["R"], d["annual"]
    full = [y for y in range(LINK_FIRST, int(d["last"][:4]) + 1) if f"{y - 1}-12" in S and f"{y}-12" in S]
    reg_y = {(y, f): sum(R[f"{y}-{k:02d}"][f] for k in range(1, 13)) for y in full for f in FUELS}
    rate = {f: [(S[f"{y - 1}-12"][f] + reg_y[(y, f)] - S[f"{y}-12"][f]) / S[f"{y - 1}-12"][f] for y in full]
            for f in FUELS}
    net_bev = [S[f"{y - 1}-12"]["BEV"] + reg_y[(y, "BEV")] - S[f"{y}-12"]["BEV"] for y in full]

    young = [young_diesel_at(d, y) for y in full]  # young diesel share at the start of year y
    return {"years": full, "rate": rate, "young_diesel": young, "net_bev": net_bev,
            "bev_sales": [reg_y[(y, "BEV")] for y in full]}


def link(h: dict) -> dict:
    """Diesel age slope by OLS (flat if weak), the other-fuel rate and the BEV import ratio."""
    yrs = np.array(h["years"])
    r, yg = np.array(h["rate"]["diesel"]), np.array(h["young_diesel"])
    use = np.isfinite(yg)
    X = np.column_stack([np.ones(use.sum()), yg[use]])
    coef, *_ = np.linalg.lstsq(X, r[use], rcond=None)
    resid = r[use] - X @ coef
    sig2 = float(resid @ resid / max(use.sum() - 2, 1))
    se = float(np.sqrt(sig2 * np.linalg.inv(X.T @ X)[1, 1]))
    a = max(-float(coef[1]), 0.0)
    # Vans always use the flat rule (user decision 2026-11-28): with 4-7 annual points the age slope is
    # not identified (the 2022-12 backtest origin picked a spurious one). a is kept for reporting only.
    rule = "flat"
    rd = np.array(h["rate"]["diesel"])
    ro = np.array(h["rate"]["other"])
    last2 = slice(-2, None)
    kappa = float(max(-np.sum(np.array(h["net_bev"])[last2]), 0.0) / np.sum(np.array(h["bev_sales"])[last2]))
    return {"rule": rule, "a": a, "a_se": se, "n_years": int(use.sum()), "years": yrs[use].tolist(),
            "r0_diesel": float(rd[-1]), "sd_diesel": float(np.std(rd[-3:], ddof=1)),
            "sd_diesel_age": float(np.sqrt(sig2)),          # residual sd of the age regression (forced age rule)
            "y0_diesel": float(yg[-1]), "r0_other": float(ro[-1]), "sd_other": float(np.std(ro[-3:], ddof=1)),
            "kappa": kappa}


# ---------------------------------------------------------------- market size

def model_trend(y):
    import jax.numpy as jnp
    import numpyro
    import numpyro.distributions as dist
    s_level = numpyro.sample("s_level", dist.HalfNormal(0.005))
    s_drift = numpyro.sample("s_drift", dist.HalfNormal(0.001))
    s_obs = numpyro.sample("s_obs", dist.HalfNormal(0.002))
    phi = numpyro.sample("phi", dist.Beta(40, 1.5))            # monthly; drift half-life ~ 1.5-2 years
    F, Q, H = shares.llt_system(jnp, 1, phi, s_level.reshape(1), s_drift.reshape(1))
    m0, P0 = _trend_init(y)
    ll, _, _ = shares.kalman(jnp.asarray(y), jnp.zeros((len(y), 1, 1)), jnp.zeros((len(y), 1)), F, Q, H,
                             (s_obs ** 2).reshape(1, 1), jnp.asarray(m0), jnp.asarray(P0))
    numpyro.factor("ll", ll)


def _trend_init(y):
    return np.array([y[0, 0], 0.0]), np.diag([1e-4, 0.003 ** 2])


def trend_states(post: dict, y: np.ndarray):
    import jax
    import jax.numpy as jnp
    m0, P0 = _trend_init(y)

    def one(phi, sl, sd, so):
        F, Q, H = shares.llt_system(jnp, 1, phi, sl.reshape(1), sd.reshape(1))
        return shares.kalman(jnp.asarray(y), jnp.zeros((len(y), 1, 1)), jnp.zeros((len(y), 1)), F, Q, H,
                             (so ** 2).reshape(1, 1), jnp.asarray(m0), jnp.asarray(P0))[1:]
    m, P = jax.jit(jax.vmap(one))(*(jnp.asarray(post[k]) for k in ("phi", "s_level", "s_drift", "s_obs")))
    return np.asarray(m), np.asarray(P)


def trend_forecast(post: dict, mT, PT, H: int, rng, flat: bool = False, relative: bool = False) -> np.ndarray:
    """Van stock draws (n, H). flat: the benchmark, stock held at the last filtered level.
    relative: paths divided by each draw's own starting level (to be anchored at the observed stock)."""
    n = len(post["phi"])
    L = np.linalg.cholesky(PT + 1e-12 * np.eye(2))
    s = mT + np.einsum("nij,nj->ni", L, rng.standard_normal((n, 2)))
    a, b = s[:, 0], s[:, 1]
    a0 = a.copy() if relative else 0.0
    out = np.empty((n, H))
    phi, sl, sd = (np.asarray(post[k]) for k in ("phi", "s_level", "s_drift"))
    for h in range(H):
        if not flat:
            a = a + b + sl * rng.standard_normal(n)
            b = phi * b + sd * rng.standard_normal(n)
        out[:, h] = np.exp(a - a0)
    return out


def fit(panels: Path, out: Path, end: str | None = None) -> int:
    d = load(panels, end)
    y = np.log(d["T"])[:, None]
    m1 = run(model_trend, y, target_accept=0.99, warmup=1500, samples=1000)
    yrs, rates = total_exit_rates(d)
    m2 = run(total.model_exit, yrs.astype(float), y=np.log(rates), alpha_mean=float(np.log(0.09)))
    p1 = {k: np.asarray(v) for k, v in m1.get_samples().items()}
    p2 = {k: np.asarray(v) for k, v in m2.get_samples().items()}
    diag = {"trend": diagnostics(m1), "exit": diagnostics(m2)}
    res = {"sample": [d["months"][0], d["last"]], "diagnostics": diag,
           "trend": {k: q(p1[k]) for k in ("phi", "s_level", "s_drift", "s_obs")},
           "exit_rate": {"years": yrs.tolist(), "observed": np.round(rates, 4).tolist(),
                         **{k: q(p2[k]) for k in ("alpha", "phi", "sigma")}}}
    print(json.dumps(res, indent=1))
    if not (diag["trend"]["ok"] and diag["exit"]["ok"]):
        print("convergence gate failed; previous outputs kept", file=sys.stderr)
        return 1
    out.mkdir(parents=True, exist_ok=True)
    npz = {**{f"trend_{k}": v for k, v in p1.items()}, **{f"exit_{k}": v for k, v in p2.items()}}
    _write_atomic(out / "total_van.npz", lambda f: np.savez_compressed(f, **npz))
    _write_atomic(out / "total_van.json", lambda f: f.write_text(json.dumps(res, indent=2), "utf-8"))
    return 0


# ---------------------------------------------------------------- simulation

def _sub(post: dict, prefix: str, n: int, seed: int) -> dict:
    keys = [k for k in post if k.startswith(prefix)]
    idx = np.random.default_rng(seed).choice(len(post[keys[0]]), n, replace=False)
    return {k[len(prefix):]: np.asarray(post[k])[idx] for k in keys}


def step(stock: dict, T_prev, T_new, rate, sh, rd, ro, kappa) -> tuple[dict, dict, dict]:
    """One month. sh: (n, 3) shares in FUELS order; rd, ro: annual exit rates of diesel and other."""
    E = rate / 12 * T_prev
    R = T_new - T_prev + E
    neg = R < 0
    R = np.where(neg, 0.0, R)
    E = np.where(neg, T_prev - T_new, E)
    sales = {f: R * sh[:, i] for i, f in enumerate(FUELS)}
    imp = kappa * sales["BEV"]
    ex = {"diesel": (1 - (1 - rd) ** (1 / 12)) * stock["diesel"], "other": (1 - (1 - ro) ** (1 / 12)) * stock["other"]}
    pool = np.maximum(E + imp, 0.0)                 # BEV scrappage + other exits
    tot_o = ex["diesel"] + ex["other"]
    scale = np.where(tot_o > pool, pool / np.where(tot_o > 0, tot_o, 1), 1.0)
    ex = {f: v * scale for f, v in ex.items()}
    scrap = np.minimum(pool - ex["diesel"] - ex["other"], stock["BEV"])
    ex["BEV"] = scrap - imp
    rest = E - ex["BEV"] - ex["diesel"] - ex["other"]   # only non-zero if BEV stock ran out or E + imp < 0
    ex["diesel"] = ex["diesel"] + rest * stock["diesel"] / np.maximum(stock["diesel"] + stock["other"], 1)
    ex["other"] = E - ex["BEV"] - ex["diesel"]
    new = {f: stock[f] + sales[f] - ex[f] for f in FUELS}
    return new, sales, ex


def simulate(n: int = N_DRAWS, seed: int = 0, horizon: str = HORIZON, panels: Path = ROOT / "Data" / "panels",
             fits: Path = ROOT / "Data" / "fits", end: str | None = None, flat_stock: bool = False,
             freeze_shares: bool = False, rule: str | None = None) -> dict:
    """rule: force the diesel exit rule ("age" or "flat"); None = chosen by link()."""
    rng = np.random.default_rng(seed)
    d = load(panels, end)
    tp = dict(np.load(fits / "total_van.npz"))
    sp = dict(np.load(fits / "shares_van.npz"))
    pt, pe = _sub(tp, "trend_", n, seed + 1), _sub(tp, "exit_", n, seed + 2)
    pb, pr = _sub(sp, "bev_", n, seed + 3), _sub(sp, "rest_", n, seed + 4)
    last = d["last"]
    fm = shares.future_months(last, 10_000)
    fm = fm[:fm.index(horizon) + 1]
    H = len(fm)

    y = np.log(d["T"])[:, None]
    mT, PT = trend_states(pt, y)
    # each draw starts from the observed stock (Codex review v0.2 #9: anchored at its own sampled level)
    T = d["T"][-1] * trend_forecast(pt, mT, PT, H, rng, flat=flat_stock, relative=True)
    if flat_stock:                                   # Codex review v0.2 #9: the baseline is exactly the observed stock
        T = np.full_like(T, d["T"][-1])

    yrs, rates = total_exit_rates(d)
    y_last = int(yrs[-1])
    years = sorted({int(m[:4]) for m in fm})
    fc = total.exit_forecast(pe, float(rates[-1]), [yy - y_last for yy in years], rng)
    rate = {yy: fc[yy - y_last] for yy in years}

    ds = shares.load_counts(panels / "van_monthly.csv", start=shares.CLASSES["van"]["start"], end=end, cls="van")
    ev = shares.load_events()
    Xd = shares.dummies(ds["months"], ev)
    uT, PuT = shares.final_states_bev(pb, ds, Xd)
    mR, PR = shares.final_states_rest(pr, ds, Xd)
    Xf = shares.dummies(fm, ev)
    sh = shares.combine(shares.forecast_bev(pb, uT, PuT, shares.month_time(fm), Xf, rng),
                        shares.forecast_rest(pr, mR, PR, Xf, rng))          # (n, H, 3)
    if freeze_shares:
        N12 = ds["N"][-12:].sum(0)
        sh = np.broadcast_to(N12 / N12.sum(), sh.shape).copy()

    h = fuel_history(d)
    lk = link(h)
    if rule is not None:
        lk = {**lk, "rule": rule, "forced": True}
        if rule == "age":                     # Codex review v0.2 #10: the age rule's own dispersion
            lk["sd_diesel"] = lk["sd_diesel_age"]
    shift_d = rng.normal(0, lk["sd_diesel"], n)
    a_d = np.maximum(rng.normal(lk["a"], lk["a_se"], n), 0.0) if lk["rule"] == "age" else np.zeros(n)
    ro = np.clip(lk["r0_other"] + rng.normal(0, lk["sd_other"], n), MIN_RATE, MAX_RATE)
    # young diesel share: phi x 60-month diesel registrations / stock, phi = derived / proxy at the last January
    lastK = d["months"][-YOUNG_MONTHS:]
    buf = np.tile([d["R"][m]["diesel"] for m in lastK], (n, 1)) if len(lastK) == YOUNG_MONTHS else None
    X0 = d["S"][last]
    phi_d = 1.0
    if buf is not None:
        y_jan = int(last[:4]) + (1 if last.endswith("-12") else 0)       # latest 1 January with a BIL8 count
        dec = f"{y_jan - 1}-12"
        win = [m for m in d["months"] if m <= dec][-YOUNG_MONTHS:]
        der = young_diesel_at(d, y_jan)
        if len(win) == YOUNG_MONTHS and np.isfinite(der):
            prox = sum(d["R"][m]["diesel"] for m in win) / d["S"][dec]["diesel"]
            phi_d = der / prox
    y0 = lk["y0_diesel"]                            # young share at the start of r0's year (anchor, as for cars)

    stock = {f: np.full(n, X0[f]) for f in FUELS}
    path = {f: np.empty((n, H)) for f in FUELS}
    sales_p = {f: np.empty((n, H)) for f in FUELS}
    T_prev = np.full(n, d["T"][-1])
    for k, mo in enumerate(fm):
        yr = int(mo[:4])
        if lk["rule"] == "age" and buf is not None:
            yd = phi_d * buf.sum(1) / np.maximum(stock["diesel"], 1.0)
            rd = np.clip(lk["r0_diesel"] + shift_d + a_d * (y0 - yd), MIN_RATE, MAX_RATE)
        else:
            rd = np.clip(lk["r0_diesel"] + shift_d, MIN_RATE, MAX_RATE)
        stock, sa, ex = step(stock, T_prev, T[:, k], rate[yr], sh[:, k], rd, ro, lk["kappa"])
        if buf is not None:
            buf[:, k % YOUNG_MONTHS] = sa["diesel"]
        for f in FUELS:
            path[f][:, k] = stock[f]
            sales_p[f][:, k] = sa[f]
        T_prev = T[:, k]
    return {"months": fm, "last_obs": last, "stock": path, "sales": sales_p, "total": T, "link": lk,
            "phi_diesel": phi_d, "observed": {"months": d["months"], **{f: np.array([d["S"][m][f] for m in d["months"]]) for f in FUELS}}}


def _conds(S: dict) -> dict:
    tot = S["BEV"] + S["diesel"] + S["other"]
    return {"van_bev_100k": S["BEV"] >= 100_000, "van_bev_above_diesel": S["BEV"] > S["diesel"],
            "van_bev_half_fleet": S["BEV"] >= 0.5 * tot, "van_diesel_below_100k": S["diesel"] < 100_000}


def milestones(sim: dict) -> dict:
    """As simulate.milestones: an observed crossing keeps its observed month."""
    import simulate as car
    obs = sim["observed"]
    seen = {k: car.first_month(c, obs["months"])[0] for k, c in _conds({f: obs[f][None, :] for f in FUELS}).items()}
    out = {}
    for k, c in _conds(sim["stock"]).items():
        if seen.get(k):
            out[k] = {"p_by_horizon": 1.0, "q05": seen[k], "median": seen[k], "q95": seen[k], "observed": True}
            continue
        fmo = car.first_month(c, sim["months"])
        res = {"p_by_horizon": round(sum(x is not None for x in fmo) / len(fmo), 3)}
        if any(fmo):
            order = sorted(sim["months"].index(x) if x else len(sim["months"]) for x in fmo)
            for lab, pp in (("q05", 0.05), ("median", 0.5), ("q95", 0.95)):
                i = order[min(int(pp * len(order)), len(order) - 1)]
                res[lab] = sim["months"][i] if i < len(sim["months"]) else f"after {sim['months'][-1]}"
        out[k] = res
    return out


def summary(sim: dict) -> dict:
    out = {}
    for yr in ("2027", "2030", "2035", "2040"):
        if f"{yr}-01" in sim["months"] and sim["months"].index(f"{yr}-01") > 0:
            j = sim["months"].index(f"{yr}-01") - 1
            out[yr] = {f: q(sim["stock"][f][:, j] / 1e3) for f in FUELS}
            out[yr]["total"] = q(sim["total"][:, j] / 1e3)
    return out


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("cmd", choices=["fit", "simulate"])
    ap.add_argument("--panels", type=Path, default=ROOT / "Data" / "panels")
    ap.add_argument("--fits", type=Path, default=ROOT / "Data" / "fits")
    ap.add_argument("--out", type=Path, default=None)
    ap.add_argument("--end", default=None)
    a = ap.parse_args(argv)
    if a.cmd == "fit":
        return fit(a.panels, a.out or a.fits, a.end)
    sim = simulate(panels=a.panels, fits=a.fits, end=a.end)
    res = {"last_obs": sim["last_obs"], "draws": N_DRAWS, "milestones": milestones(sim),
           "stock_1jan_thousands": summary(sim), "link": sim["link"], "phi_diesel": sim["phi_diesel"]}
    print(json.dumps(res, indent=1))
    out = a.out or a.fits
    _write_atomic(out / "simulation_van.json", lambda f: f.write_text(json.dumps(res, indent=2), "utf-8"))
    npz = {f"stock_{f}": v.astype(np.float32) for f, v in sim["stock"].items()}
    _write_atomic(out / "simulation_van.npz", lambda f: np.savez_compressed(f, **npz))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
