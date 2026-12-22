"""
update_metrics.py
-----------------
Fetches live citation metrics (H-index, i10-index, total citations) for Jeppe Rich
from Google Scholar (user=dLP3kAMAAAAJ) with OpenAlex / Semantic Scholar metadata,
writes Website_JeppeRich/assets/metrics.json (and docs/assets/metrics.json), and
updates the default fallback numbers in index.qmd and group-cv/index.qmd.
"""
import argparse
import json
import os
import re
import urllib.parse
from datetime import datetime, timezone
from pathlib import Path
import urllib.request

SCHOLAR_USER = "dLP3kAMAAAAJ"
ORCID_ID = "0000-0001-5706-3836"

SITE_ROOT = Path(__file__).resolve().parent.parent
ASSETS_JSON = SITE_ROOT / "assets" / "metrics.json"
DOCS_ASSETS_JSON = SITE_ROOT / "docs" / "assets" / "metrics.json"


def fetch_google_scholar(user_id: str) -> dict | None:
    url = f"https://scholar.google.com/citations?user={user_id}&hl=en"
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/131.0.0.0 Safari/537.36"
        ),
        "Accept-Language": "en-US,en;q=0.9",
    }
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=20) as resp:
        html = resp.read().decode("utf-8", errors="ignore")
    cells = re.findall(r'class="gsc_rsb_std">(\d+)<', html)
    if len(cells) >= 6:
        return {
            "source": "Google Scholar",
            "citations_all": int(cells[0]),
            "citations_5y": int(cells[1]),
            "h_index": int(cells[2]),
            "h_index_5y": int(cells[3]),
            "i10_index": int(cells[4]),
            "i10_index_5y": int(cells[5]),
            "scholar_updated_date": datetime.now().strftime("%Y-%m-%d"),
        }
    return None


def fetch_openalex(orcid: str) -> dict | None:
    url = f"https://api.openalex.org/authors/https://orcid.org/{orcid}"
    req = urllib.request.Request(url, headers={"User-Agent": "mailto:rich@dtu.dk"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    stats = data.get("summary_stats", {})
    return {
        "openalex_works": data.get("works_count"),
        "openalex_citations": data.get("cited_by_count"),
        "openalex_h_index": stats.get("h_index"),
        "openalex_i10_index": stats.get("i10_index"),
    }


# Scopus has split the author record in two (both IDs listed on the ORCID record); the metrics
# below are computed over the union of documents, so they equal those of a merged profile.
SCOPUS_AUTHOR_IDS = os.environ.get("SCOPUS_AUTHOR_IDS", "7202729520,57210454726")


def h_index(cites: list[int]) -> int:
    """Largest h such that h documents have at least h citations each."""
    s = sorted(cites, reverse=True)
    return sum(1 for i, c in enumerate(s, start=1) if c >= i)


def fetch_scopus(author_ids: str) -> dict | None:
    """Scopus Search API over all documents of the given author IDs.
    Needs env SCOPUS_API_KEY (dev.elsevier.com); off the DTU network also SCOPUS_INSTTOKEN.
    Returns None (and keeps the previous values) when no key is set."""
    key = os.environ.get("SCOPUS_API_KEY")
    if not key:
        print("SKIP | Scopus: SCOPUS_API_KEY not set")
        return None
    headers = {"X-ELS-APIKey": key, "Accept": "application/json"}
    if os.environ.get("SCOPUS_INSTTOKEN"):
        headers["X-ELS-Insttoken"] = os.environ["SCOPUS_INSTTOKEN"]
    ids = [a.strip() for a in author_ids.split(",") if a.strip()]
    query = urllib.parse.quote(" OR ".join(f"AU-ID({a})" for a in ids))
    cites, eids, start = [], set(), 0
    while True:
        url = (f"https://api.elsevier.com/content/search/scopus?query={query}"
               f"&field=eid,citedby-count&count=25&start={start}")
        with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=30) as resp:
            res = json.loads(resp.read().decode("utf-8"))["search-results"]
        entries = [e for e in res.get("entry", []) if "error" not in e]
        for e in entries:
            if e.get("eid") not in eids:  # a document on both profiles counts once
                eids.add(e.get("eid"))
                cites.append(int(e.get("citedby-count") or 0))
        start += len(entries)
        if not entries or start >= int(res.get("opensearch:totalResults", 0)):
            break
    if not cites:
        return None
    return {
        "scopus_documents": len(cites),
        "scopus_citations": sum(cites),
        "scopus_h_index": h_index(cites),
        "scopus_i10_index": sum(1 for c in cites if c >= 10),  # papers with at least 10 citations
        "scopus_updated_date": datetime.now().strftime("%Y-%m-%d"),
    }


PAGEVIEWS_HOST = "www.jepperich.com"
PAGEVIEWS_START = "2026-12-22"  # day the Cloudflare Web Analytics beacon went live

_CF_QUERY = """
query ($acct: String!, $filter: AccountRumPageloadEventsAdaptiveGroupsFilter_InputObject!) {
  viewer { accounts(filter: {accountTag: $acct}) {
    rumPageloadEventsAdaptiveGroups(filter: $filter, limit: 5000, orderBy: [date_ASC]) {
      count
      dimensions { date }
    }
  } }
}
"""


def fetch_pageviews(existing: dict) -> dict | None:
    """Site page views from Cloudflare Web Analytics (GraphQL Analytics API).
    Needs env CF_API_TOKEN (Account Analytics: Read) and CF_ACCOUNT_ID; returns None without them.
    Cloudflare keeps this data for a limited time, so the total is accumulated here:
    pageviews_base holds all complete UTC days through pageviews_counted_through, and
    pageviews_total = base + the days after it (today so far). Re-running never double counts."""
    token, acct = os.environ.get("CF_API_TOKEN"), os.environ.get("CF_ACCOUNT_ID")
    if not token or not acct:
        print("SKIP | Page views: CF_API_TOKEN / CF_ACCOUNT_ID not set")
        return None
    from datetime import date, timedelta
    now_utc = datetime.now(timezone.utc)
    today = now_utc.date()
    base = int(existing.get("pageviews_base", 0))
    through = existing.get("pageviews_counted_through")
    start = (date.fromisoformat(through) + timedelta(days=1)) if through else date.fromisoformat(PAGEVIEWS_START)
    if start > today:
        out = {
            "pageviews_base": base,
            "pageviews_total": int(existing.get("pageviews_total", base)),
            "pageviews_since": PAGEVIEWS_START,
        }
        if through:
            out["pageviews_counted_through"] = through
        return out

    def run(extra: dict) -> list:
        flt = {"requestHost": PAGEVIEWS_HOST, "date_geq": start.isoformat(), "date_leq": today.isoformat(), **extra}
        body = json.dumps({"query": _CF_QUERY, "variables": {"acct": acct, "filter": flt}}).encode("utf-8")
        req = urllib.request.Request("https://api.cloudflare.com/client/v4/graphql", data=body,
                                     headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            res = json.loads(resp.read().decode("utf-8"))
        if res.get("errors"):
            raise RuntimeError(res["errors"][0].get("message", "GraphQL error"))
        accounts = res["data"]["viewer"]["accounts"]
        return accounts[0]["rumPageloadEventsAdaptiveGroups"] if accounts else []

    try:
        rows = run({"bot": 0})  # same as the dashboard's "exclude bots"
    except RuntimeError as e:
        print(f"WARN | Page views: bot filter refused ({e}); counting all page loads")
        rows = run({})
    # Wait until 01:00 UTC before sealing yesterday into pageviews_base so brief
    # ingestion lag around UTC midnight cannot drop late views on hourly runs.
    seal_before = today if now_utc.hour >= 1 else (today - timedelta(days=1))
    seal_through = seal_before - timedelta(days=1)
    partial = 0
    for r in rows:
        if date.fromisoformat(r["dimensions"]["date"]) < seal_before:
            base += int(r["count"])
        else:
            partial += int(r["count"])
    if seal_through >= start:
        through = seal_through.isoformat()
    out = {"pageviews_base": base, "pageviews_total": base + partial,
           "pageviews_since": PAGEVIEWS_START}
    if through:
        out["pageviews_counted_through"] = through
    return out


def _write_metrics(result: dict) -> None:
    payload = json.dumps(result, indent=2)
    ASSETS_JSON.parent.mkdir(parents=True, exist_ok=True)
    ASSETS_JSON.write_text(payload, encoding="utf-8")
    if DOCS_ASSETS_JSON.parent.exists():
        DOCS_ASSETS_JSON.write_text(payload, encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description="Update site citation and page-view metrics.")
    parser.add_argument(
        "--pageviews-only",
        action="store_true",
        help="Only refresh Cloudflare page views; leave metrics.json untouched if unchanged.",
    )
    args = parser.parse_args()

    existing = {}
    if ASSETS_JSON.exists():
        try:
            existing = json.loads(ASSETS_JSON.read_text(encoding="utf-8"))
        except Exception:
            existing = {}

    result = dict(existing)

    if args.pageviews_only:
        try:
            pv = fetch_pageviews(existing)
            if not pv:
                return
            if all(existing.get(k) == v for k, v in pv.items()):
                print(f"UNCHANGED | Page views: total={pv['pageviews_total']} since {pv['pageviews_since']}")
                return
            result.update(pv)
            result["pageviews_updated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
            print(f"OK | Page views: total={pv['pageviews_total']} since {pv['pageviews_since']}")
            _write_metrics(result)
        except Exception as e:
            print(f"WARN | Page views fetch failed (previous values kept): {e}")
        return

    result["updated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    result["updated_date"] = datetime.now().strftime("%Y-%m-%d")

    try:
        gs = fetch_google_scholar(SCHOLAR_USER)
        if gs:
            result.update(gs)
            print(f"OK | Google Scholar: H={gs['h_index']}, i10={gs['i10_index']}, citations={gs['citations_all']}")
        else:
            print("WARN | Google Scholar table cells not found in response")
    except Exception as e:
        print(f"WARN | Google Scholar fetch failed: {e}")

    try:
        oa = fetch_openalex(ORCID_ID)
        if oa:
            result.update(oa)
            print(f"OK | OpenAlex: H={oa['openalex_h_index']}, i10={oa['openalex_i10_index']}, citations={oa['openalex_citations']}")
    except Exception as e:
        print(f"WARN | OpenAlex fetch failed: {e}")

    try:
        sc = fetch_scopus(SCOPUS_AUTHOR_IDS)
        if sc:
            result.update(sc)
            print(f"OK | Scopus: H={sc['scopus_h_index']}, citations={sc['scopus_citations']}, documents={sc['scopus_documents']}")
    except Exception as e:
        print(f"WARN | Scopus fetch failed (previous values kept): {e}")

    try:
        pv = fetch_pageviews(existing)
        if pv:
            result.update(pv)
            result["pageviews_updated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
            print(f"OK | Page views: total={pv['pageviews_total']} since {pv['pageviews_since']}")
    except Exception as e:
        print(f"WARN | Page views fetch failed (previous values kept): {e}")

    _write_metrics(result)


if __name__ == "__main__":
    main()
