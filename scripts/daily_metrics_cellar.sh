#!/usr/bin/env bash
# Daily Google Scholar update, run on the cellar (since 2026-12-27; before that on the laptop,
# daily_metrics_local.ps1). Google Scholar refuses GitHub's servers, so a machine at home fetches it.
# Scopus and page views come from the GitHub Actions; update_metrics.py merges into metrics.json,
# so the runs never erase each other's values. Only the two metrics.json files are committed.
#
# Started by ~/ev-fleet-fetch/run.sh after the Statistics Denmark fetch, in the same clone.
# Runs only in that clone, because it resets it to origin/main.
set -uo pipefail

FILES=(assets/metrics.json docs/assets/metrics.json)
WAIT=${METRICS_WAIT:-60}   # seconds between attempts

say() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*"; }
scholar_day() { python3 -c 'import json; print(json.load(open("assets/metrics.json", encoding="utf-8")).get("scholar_updated_date", ""))'; }

main() {
  local repo out i
  repo=$(cd "$(dirname "${BASH_SOURCE[0]}")" && git rev-parse --show-toplevel) || return 1
  if [ "$repo" != "$HOME/ev-fleet-fetch/repo" ]; then
    say "refusing to run in $repo: this script resets its clone"; return 1
  fi
  cd "$repo" || return 1
  exec 9>"$HOME/ev-fleet-fetch/lock"
  flock -w 600 9 || { say "Scholar FAILED: the clone is busy"; return 1; }

  for i in 1 2 3; do
    [ "$i" -gt 1 ] && sleep "$WAIT"
    timeout 120 git fetch -q --depth 1 origin main && git reset -q --hard origin/main \
      || { say "Scholar: cannot update the clone (attempt $i)"; continue; }
    if [ "$(scholar_day)" = "$(date +%F)" ]; then say "Scholar: already updated today"; return 0; fi

    out=$(timeout 180 python3 scripts/update_metrics.py 2>&1)
    if [ "$(scholar_day)" != "$(date +%F)" ]; then
      say "Scholar: no figures (attempt $i): $(grep -i scholar <<<"$out" | tail -n 1)"; continue
    fi
    git add -- "${FILES[@]}"
    git commit -q -m "chore: daily Google Scholar update (cellar)"
    if timeout 120 git push -q origin HEAD:main; then
      say "Scholar pushed: $(grep '^OK | Google Scholar' <<<"$out")"; return 0
    fi
    say "Scholar: push rejected (attempt $i)"
  done
  say "Scholar FAILED after 3 attempts"
  return 1
}

main "$@"; exit $?   # one line: git may replace this file while it runs
