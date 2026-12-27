Elbil-taelleren, monthly pipeline (production copy of the EVadaptation model code).

Run from this folder:
  python src/fetch.py                       # Statistics Denmark -> Data/panels (stdlib only)
  python src/check_new.py ../app/data/forecast.json
  python src/total.py && python src/shares.py   # Bayesian fits; non-zero exit = convergence gate failed
  python src/export.py --app-data ../app/data   # forecast.json + vintages/<YYYY-MM>.json
Vans, lorries and road tractors (from v0.2; a failure here never blocks the cars):
  python src/fetch_vehicles.py && python src/fetch_vehicles.py --check ../app/data
  python src/shares.py --class van && python src/vans.py fit && python src/vans.py simulate
  python src/export_vehicles.py --app-data ../app/data   # van/forecast.json, van/vintages/, heavy.json
Statistics Denmark does not answer networks outside Denmark (since 2026-12-24), so a machine in
Denmark runs src/cellar_fetch.sh daily and pushes Data/raw when a table has changed. That push
starts the GitHub Action .github/workflows/ev_fleet_monthly.yml, which runs the steps above with
--offline and only refits when there is a new month. If any step fails, nothing is committed and
the previous forecast stays online. src/check_stale.py fails the Action when a month is overdue.
Methods: ../app/methods.pdf
