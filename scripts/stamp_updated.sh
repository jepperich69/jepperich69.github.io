#!/usr/bin/env bash
# Updates the "Updated dd.mm.yy" navbar note (span#site-updated) in the source include and in every
# built page under docs/, without a Quarto render. Used by the Elbil-taelleren Action after a
# data update. A full `quarto render` does the same via scripts/stamp_updated.ts.
# Run from the repository root. Stages the changed files.
set -euo pipefail
stamp=$(LC_ALL=C date -u +"%d.%m.%y")
files=$(grep -rl --include='*.html' 'id="site-updated"' assets/navbar_title_home.html docs || true)
[ -z "$files" ] && exit 0
echo "$files" | xargs sed -i -E "s/(id=\"site-updated\"[^>]*>)[^<]*/\1Updated ${stamp}/g"
echo "$files" | xargs git add
echo "stamped ${stamp} in $(echo "$files" | wc -l) files"
