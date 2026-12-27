#!/usr/bin/env bash
# Daily Statistics Denmark fetch, run on the cellar (a Linux machine in Denmark).
# Statistics Denmark's sites do not answer networks outside Denmark (since 2026-12-24), so GitHub
# cannot fetch the data itself. This script refreshes Data/raw and pushes it only when a table has
# changed; the push starts the GitHub Action, which refits from the pushed files (--offline).
#
# Runs only in its own clone, ~/ev-fleet-fetch/repo, because it resets that clone to origin/main.
set -uo pipefail

RAW=tools/ev-fleet/pipeline/Data/raw
SRC=tools/ev-fleet/pipeline/src
API='https://api.statbank.dk/v1/tableinfo/BIL51?lang=en&format=JSON'

say() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*"; }

# Run one fetch script. Stage its raw files if it succeeds, drop them if it fails, so that a
# half-finished fetch is never pushed and cars and vans stay independent.
fetch_one() {
  local out
  if out=$(timeout 600 python3 "$SRC/$1" 2>&1); then
    git add -- "$RAW"
    say "$1 ok"
  else
    say "$1 FAILED: $(tail -n 1 <<<"$out")"
    git checkout -q -- "$RAW" && git clean -fdq -- "$RAW"
    return 1
  fi
}

main() {
  local repo rc=0 i
  repo=$(cd "$(dirname "${BASH_SOURCE[0]}")" && git rev-parse --show-toplevel) || return 1
  if [ "$repo" != "$HOME/ev-fleet-fetch/repo" ]; then
    say "refusing to run in $repo: this script resets its clone"; return 1
  fi
  cd "$repo" || return 1
  exec 9>"$HOME/ev-fleet-fetch/lock"
  flock -n 9 || { say "already running"; return 0; }

  # The network needs a moment after the machine wakes up.
  for i in $(seq 1 12); do
    curl -sf -m 8 -o /dev/null "$API" && break
    if [ "$i" -eq 12 ]; then say "FAILED: Statistics Denmark does not answer"; return 1; fi
    sleep 5
  done

  timeout 120 git fetch -q --depth 1 origin main && git reset -q --hard origin/main \
    || { say "FAILED: cannot update the clone"; return 1; }

  fetch_one fetch.py || rc=1
  fetch_one fetch_vehicles.py || rc=1

  for i in 1 2 3; do
    if git diff --cached --quiet; then say "nothing new"; return $rc; fi
    git commit -q -m "data: Statistics Denmark raw files (fetched on the cellar)"
    if timeout 120 git push -q origin HEAD:main; then
      say "pushed: $(git show --stat --format= HEAD | tail -n 1)"; return $rc
    fi
    # Someone else pushed first: put the same raw files on top of the new main and try again.
    sleep 5
    timeout 120 git fetch -q --depth 1 origin main && git reset -q origin/main && git add -- "$RAW"
  done
  say "FAILED: push rejected three times"
  return 1
}

main "$@"; exit $?   # one line: git may replace this file while it runs
