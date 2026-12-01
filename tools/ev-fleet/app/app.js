/* Elbil-tælleren (EV fleet forecast). Reads data/forecast.json (written by src/export.py). */
"use strict";

const T = {
  da: {
    kicker: "Elbiler i den danske bilpark", beta: "BETA · v0.2", auto: "Opdateres automatisk hver måned, når Danmarks Statistik offentliggør nye tal.", updated: "Senest opdateret", title: "Elbil-tælleren", subtitle: "Månedlig prognose fra Danmarks Statistiks data",
    vintage: "Data til og med", fetched: "Hentet", bev_now: "Elbiler i bilparken nu", expected_1m: "1 million elbiler ventes",
    since: "siden", of_way: "af vejen til 1 million", left: "mangler", kpis: "Nøgletal", milestones: "Milepæle",
    ms_note: "Median og 90%-interval. Ændring mod sidste måneds prognose.",
    c1: "Bilparken efter drivmiddel", c1_note: "Faktisk bestand og prognosens median. Prognosen starter ved den lodrette linje.",
    c2: "Antal elbiler med usikkerhed", c2_note: "Median med 80%-interval. Stiplet linje: 1 million.",
    c3: "Elbilers andel af salget og af bilparken",
    c3_note: "Salget skifter hurtigt; bilparken følger langsomt efter, fordi kun en lille del af bilerne udskiftes hvert år. Faktisk salg vist som 12-måneders gennemsnit.",
    table: "Vis tal som tabel", how: "Sådan virker prognosen",
    suggest_text: "Har du forslag til værktøjet, fx andre køretøjer, milepæle eller fejl?", suggest_link: "Skriv et forslag (anonymt, ingen login)",
    how_text: "Bilparkens samlede størrelse følger antallet af voksne og en mætningskurve for biler pr. voksen. Nye biler fordeles på drivmidler med en S-kurve for elbilers andel af salget, med et loft omkring 97%. Benzin- og dieselbiler forsvinder hurtigere fra bilparken, efterhånden som der ikke kommer nye til, og de tilbageværende bliver ældre. Brugte elbiler importeres i forhold til salget af nye elbiler. Alle tal er medianer af 500 simulerede forløb.",
    source: "Kilde", local: "Lokal forhåndsvisning – ikke offentliggjort.",
    fuel: { BEV: "Elbiler", PHEV: "Plugin-hybrider", petrol: "Benzin", diesel: "Diesel" },
    k_sales_m: "Elbilers andel af salget i", k_fleet: "Elbilers andel af bilparken", k_petrol: "Benzinbiler", k_diesel: "Dieselbiler",
    ms: { bev_1m: "1 million elbiler", bev_above_petrol: "Flere elbiler end benzinbiler", bev_half_fleet: "Halvdelen af bilparken er elbiler",
          diesel_below_100k: "Under 100.000 dieselbiler", plugin_90pct_fleet: "90% af bilparken er elbiler eller plugin-hybrider",
          van_bev_100k: "100.000 elvarebiler", van_bev_above_diesel: "Flere elvarebiler end dieselvarebiler",
          van_bev_half_fleet: "Halvdelen af varebilparken er el", van_diesel_below_100k: "Under 100.000 dieselvarebiler" },
    p_by: "Andel af simulerede forløb inden 2041", reached: "Nået", reached_note: "faktisk opgørelse", after: "efter", later: "senere", earlier: "tidligere", same: "uændret", months: "mdr.", month: "md.",
    vs_fc: "mod sidste prognose", prev_fc: "sidste måneds prognose", no_prev: "første måned i arkivet", methods: "Metodenotat (PDF, engelsk)", forecast: "Prognose", actual: "Faktisk",
    share_sales: "Andel af salget", share_fleet: "Andel af bilparken",
    band80: "80%-interval", year: "1. januar", fc: "prognose", pp: "procentpoint", mio: "1 mio.",
    mon: ["jan.", "feb.", "mar.", "apr.", "maj", "jun.", "jul.", "aug.", "sep.", "okt.", "nov.", "dec."], lang: "English",
    f_title: "Statens afgifter og CO2", f_params: "Ret forudsætningerne", f_reset: "Nulstil",
    f_note: "Et regneeksempel: hvor meget mindre afgift staten får, og hvor meget mindre CO2 der udledes, når elbiler kører i stedet for benzinbiler. Sammenligning: samme bilpark, hvor hver elbil var en benzinbil med samme kørsel. Til og med sidste hele år bruges det faktiske antal elbiler, men afgiften pr. bil er antaget, ikke opgjort provenu: registreringsafgift pr. ny bil fra 2020 (prisreguleret), ejer- og brændstofafgift efter 2026-satser. Registreringsafgiften gælder kun nye biler; brugtimport og eksportgodtgørelse er ikke med. Derefter fastholdes 2026-reglerne.",
    f_caveat: "Budgetomkostningen pr. ton er en overførsel fra staten til bilejerne, ikke en samfundsøkonomisk omkostning, og den er ikke tilbagediskonteret. Elnettets CO2 er et simpelt årsgennemsnit fra Energinet, ikke vægtet efter hvornår elbiler lader. Ingen adfærd: færre elbiler ville ikke betyde præcis lige så mange flere benzinbiler. Afgiftsreglerne ændres løbende, så tallene efter i dag er et regneeksempel, ikke en prognose.",
    f_gap_y: "Beregnet afgiftsforskel i", f_gap_cum: "I alt", f_co2_y: "Beregnet CO2-forskel i", f_kr_t: "Budgetomkostning pr. ton CO2",
    f_kr_t_note: "elbiler solgt i {y}, over {L} år, elnettets CO2 fra {y} holdt fast", f_scn_y: "Regneeksempel {y}", f_scn_cum: "Regneeksempel i alt",
    f_scn_note: "hvis 2026-reglerne fastholdes", bn: "mia. kr.", mt: "mio. t", kt: "tusind t", kr: "kr.",
    f_reg: "Registreringsafgift", f_run: "Brændstof- og ejerafgift", f_obs: "faktiske elbiler, antagne satser", f_scn: "regneeksempel (2026-regler)",
    f_phys: "medregnet CO2 fra elnettet",
    p: { km: "Kørsel pr. bil (km/år)", km_per_l: "Benzinbil: km pr. liter", kwh_per_km: "Elbil: kWh pr. km",
         co2_per_l: "CO2 pr. liter benzin (kg)", fuel_tax_petrol: "Benzinafgift (kr./l ekskl. moms)",
         reg_ice: "Registreringsafgift, benzinbil (kr.)", reg_bev_obs: "Registreringsafgift, elbil til 2025 (kr.)",
         reg_bev_2026: "Registreringsafgift, elbil 2026 (kr.)", owner_ice: "Ejerafgift, benzinbil (kr./år)",
         owner_bev: "Ejerafgift, elbil (kr./år)", el_tax: "Elafgift ved opladning (kr./kWh)",
         grid_g_per_kWh: "CO2 i elnettet (g/kWh), regneeksempel", life: "Bilens levetid (år)" },
    tabs: { car: "Personbiler", van: "Varebiler", heavy: "Lastbiler og trækkere" },
    k_fuel: { petrol: "Benzinbiler", diesel: "Dieselbiler" },
    loaderr: "Kunne ikke hente data",
    v_title: "CO2 fra elvarebiler",
    v_note: "Et regneeksempel: hvor meget mindre CO2 der udledes, fordi elvarebiler kører i stedet for dieselvarebiler med samme kørsel. Til og med sidste hele år bruges det faktiske antal elvarebiler, derefter prognosens median. Intervallet viser kun usikkerheden om antallet af elvarebiler, ikke om kørsel og forbrug. Kørslen er gennemsnittet for alle varebiler på danske veje og antages at gælde for elvarebiler. Dieselforbruget pr. km er en foreløbig antagelse, der skal erstattes af emissionsopgørelsens tal.",
    v_caveat: "Elnettets CO2 er et simpelt årsgennemsnit fra Energinet og holdes fast på seneste år i prognosen. Ingen adfærd: færre elvarebiler ville ikke nødvendigvis betyde lige så mange flere dieselvarebiler. Kun udstødning og elproduktion; ikke produktion af køretøjer og batterier.",
    v_y: "Beregnet CO2-forskel i", v_cum: "I alt", v_fc: "Prognose", v_tail: "Udstødning (diesel undgået)", v_net: "fratrukket CO2 fra elnettet",
    vp: { km: "Kørsel pr. varebil (km/år)", l_per_100km: "Dieselvarebil: liter pr. 100 km (foreløbig)", co2_per_l: "CO2 pr. liter diesel (kg)",
          kwh_per_km: "Elvarebil: kWh pr. km", grid_g_per_kWh: "CO2 i elnettet (g/kWh), prognose" },
    cls: {
      van: {
        kicker: "Elvarebiler i den danske varebilpark", bev_now: "Elvarebiler i varebilparken nu", expected_1m: "100.000 elvarebiler ventes",
        of_way: "af vejen til 100.000", mio: "100.000", share_fleet: "Andel af varebilparken",
        k_sales_m: "Elvarebilers andel af salget i", k_fleet: "Elvarebilers andel af varebilparken",
        k_fuel: { diesel: "Dieselvarebiler", other: "Benzin- og andre varebiler" },
        fuel: { BEV: "Elvarebiler", diesel: "Diesel", other: "Benzin og andre" },
        c1: "Varebilparken efter drivmiddel", c2: "Antal elvarebiler med usikkerhed", c2_note: "Median med 80%-interval. Stiplet linje: 100.000.",
        c3: "Elvarebilers andel af salget og af varebilparken",
        c3_note: "Salget skifter hurtigt; varebilparken følger langsomt efter. Faktisk salg vist som 12-måneders gennemsnit.",
        how_text: "Varebilparkens samlede størrelse følger en dæmpet trend i bestanden. Nye varebiler fordeles på el, diesel og andre drivmidler med en S-kurve for elvarebilers andel af salget, med et loft omkring 95% (EU kræver nul-emission for nye varebiler fra 2035). Diesel- og andre varebiler forlader parken med deres seneste afgangsrate. Nettotilgangen af brugte eller ombyggede elvarebiler sættes i forhold til salget af nye. Intervallerne gælder under modellens antagelser, især loftet over elandelen af salget. Leasede varebiler tæller med, fordi registeret tæller brugeren. Alle tal er medianer af 500 simulerede forløb.",
      },
      heavy: {
        kicker: "Ellastbiler og el-trækkere i Danmark", subtitle: "Månedlige tal fra Danmarks Statistik", bev_now: "Ellastbiler og el-trækkere nu", expected_1m: "Elandel af nye, seneste 12 mdr.",
        c1: "Elektriske lastbiler og trækkere", c1_note: "Faktisk bestand. Ingen prognose: tallene starter i 2021, og der er for få år til at afprøve en prognose.",
        c3: "Elandel af nye lastbiler og trækkere", c3_note: "12-måneders gennemsnit af nyregistreringer.",
        k_lorry: "Lastbiler", k_tractor: "Trækkere", k_s_lorry: "Elandel af nye lastbiler, 12 mdr.", k_s_tractor: "Elandel af nye trækkere, 12 mdr.",
        k_b_lorry: "Ellastbiler", k_b_tractor: "El-trækkere", all_lorry: "Lastbiler i alt", all_tractor: "Trækkere i alt",
        how: "Om tallene",
        how_text: "Kun faktiske tal fra Danmarks Statistik (lastbiler og trækkere til alle formål). Leasede køretøjer tæller med, fordi registeret tæller brugeren. Der er ingen prognose, fordi tallene kun går tilbage til 2021.",
      },
    },
  },
  en: {
    kicker: "Electric cars in the Danish car fleet", beta: "BETA · v0.2", auto: "Updated automatically every month when Statistics Denmark publishes new figures.", updated: "Last updated", title: "EV Adaptation model Denmark", subtitle: "Monthly forecast from Statistics Denmark data",
    vintage: "Data up to", fetched: "Retrieved", bev_now: "Electric cars in the fleet now", expected_1m: "1 million electric cars expected",
    since: "since", of_way: "of the way to 1 million", left: "to go", kpis: "Key figures", milestones: "Milestones",
    ms_note: "Median and 90% interval. Change against last month's forecast.",
    c1: "The car fleet by fuel", c1_note: "Actual stock and the forecast median. The forecast starts at the vertical line.",
    c2: "Number of electric cars, with uncertainty", c2_note: "Median with 80% interval. Dashed line: 1 million.",
    c3: "Electric cars' share of sales and of the fleet",
    c3_note: "Sales switch fast; the fleet follows slowly because only a small part of the cars is replaced each year. Actual sales shown as a 12-month average.",
    table: "Show numbers as a table", how: "How the forecast works",
    suggest_text: "Do you have a suggestion for the tool, for example other vehicles, milestones or errors?", suggest_link: "Send a suggestion (anonymous, no login)",
    how_text: "The size of the fleet follows the number of adults and a saturation curve for cars per adult. New cars are split by fuel with an S-curve for the electric share of sales, with a ceiling near 97%. Petrol and diesel cars leave the fleet faster as no new ones are added and the remaining cars get older. Used electric cars are imported in proportion to new electric-car sales. All figures are medians of 500 simulated paths.",
    source: "Source", local: "Local preview, not published.",
    fuel: { BEV: "Electric", PHEV: "Plug-in hybrid", petrol: "Petrol", diesel: "Diesel" },
    k_sales_m: "Electric share of sales in", k_fleet: "Electric share of the fleet", k_petrol: "Petrol cars", k_diesel: "Diesel cars",
    ms: { bev_1m: "1 million electric cars", bev_above_petrol: "More electric than petrol cars", bev_half_fleet: "Half the fleet electric",
          diesel_below_100k: "Fewer than 100,000 diesel cars", plugin_90pct_fleet: "90% of the fleet electric or plug-in hybrid",
          van_bev_100k: "100,000 electric vans", van_bev_above_diesel: "More electric than diesel vans",
          van_bev_half_fleet: "Half the van fleet electric", van_diesel_below_100k: "Fewer than 100,000 diesel vans" },
    p_by: "Share of simulated paths before 2041", reached: "Reached", reached_note: "actual count", after: "after", later: "later", earlier: "earlier", same: "unchanged", months: "months", month: "month",
    vs_fc: "vs last forecast", prev_fc: "last month's forecast", no_prev: "first month in the archive", methods: "Methods note (PDF)", forecast: "Forecast", actual: "Actual",
    share_sales: "Share of sales", share_fleet: "Share of the fleet",
    band80: "80% interval", year: "1 January", fc: "forecast", pp: "percentage points", mio: "1 million",
    mon: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], lang: "Dansk",
    f_title: "Tax revenue and CO2", f_params: "Change the assumptions", f_reset: "Reset",
    f_note: "An illustration: how much less tax the state collects, and how much less CO2 is emitted, when electric cars are driven instead of petrol cars. Comparison: the same fleet with every electric car replaced by a petrol car driven as much. Up to the last full year the actual number of electric cars is used, but the tax per car is assumed, not measured revenue: registration tax per new car from 2020 (price-adjusted), ownership and fuel tax at 2026 rates. Registration tax covers new cars only; used imports and export refunds are left out. After that the 2026 rules are kept unchanged.",
    f_caveat: "The budget cost per tonne is a transfer from the state to car owners, not a social cost, and it is not discounted. Grid CO2 is a simple annual average from Energinet, not weighted by when electric cars charge. No behaviour: fewer electric cars would not mean exactly as many more petrol cars. Tax rules change often, so figures after today are an illustration, not a forecast.",
    f_gap_y: "Estimated tax difference in", f_gap_cum: "Total", f_co2_y: "Estimated CO2 difference in", f_kr_t: "Budget cost per tonne of CO2",
    f_kr_t_note: "electric cars sold in {y}, over {L} years, grid CO2 of {y} held fixed", f_scn_y: "Illustration {y}", f_scn_cum: "Illustration, total",
    f_scn_note: "if the 2026 rules are kept", bn: "bn DKK", mt: "Mt", kt: "kt", kr: "DKK",
    f_reg: "Registration tax", f_run: "Fuel and ownership tax", f_obs: "actual electric cars, assumed rates", f_scn: "illustration (2026 rules)",
    f_phys: "counting CO2 from the grid",
    p: { km: "Driving per car (km/year)", km_per_l: "Petrol car: km per litre", kwh_per_km: "Electric car: kWh per km",
         co2_per_l: "CO2 per litre of petrol (kg)", fuel_tax_petrol: "Petrol tax (DKK/l excl. VAT)",
         reg_ice: "Registration tax, petrol car (DKK)", reg_bev_obs: "Registration tax, electric car to 2025 (DKK)",
         reg_bev_2026: "Registration tax, electric car 2026 (DKK)", owner_ice: "Ownership tax, petrol car (DKK/year)",
         owner_bev: "Ownership tax, electric car (DKK/year)", el_tax: "Electricity tax on charging (DKK/kWh)",
         grid_g_per_kWh: "Grid CO2 (g/kWh), illustration", life: "Car life (years)" },
    tabs: { car: "Cars", van: "Vans", heavy: "Lorries and tractors" },
    k_fuel: { petrol: "Petrol cars", diesel: "Diesel cars" },
    loaderr: "Could not load data",
    v_title: "CO2 from electric vans",
    v_note: "An illustration: how much less CO2 is emitted because electric vans are driven instead of diesel vans with the same mileage. Up to the last full year the actual number of electric vans is used, then the forecast median. The interval shows only the uncertainty about the number of electric vans, not about driving or consumption. Driving is the average for all vans on Danish roads and is assumed to apply to electric vans. Diesel use per km is a provisional assumption, to be replaced by the emission inventory's figure.",
    v_caveat: "Grid CO2 is a simple annual average from Energinet and held at the latest year in the forecast. No behaviour: fewer electric vans would not necessarily mean as many more diesel vans. Tailpipe and power generation only; not vehicle and battery production.",
    v_y: "Estimated CO2 difference in", v_cum: "Total", v_fc: "Forecast", v_tail: "Tailpipe (diesel avoided)", v_net: "net of grid CO2",
    vp: { km: "Driving per van (km/year)", l_per_100km: "Diesel van: litres per 100 km (provisional)", co2_per_l: "CO2 per litre of diesel (kg)",
          kwh_per_km: "Electric van: kWh per km", grid_g_per_kWh: "Grid CO2 (g/kWh), forecast" },
    cls: {
      van: {
        kicker: "Electric vans in the Danish van fleet", bev_now: "Electric vans in the fleet now", expected_1m: "100,000 electric vans expected",
        of_way: "of the way to 100,000", mio: "100,000", share_fleet: "Share of the van fleet",
        k_sales_m: "Electric share of van sales in", k_fleet: "Electric share of the van fleet",
        k_fuel: { diesel: "Diesel vans", other: "Petrol and other vans" },
        fuel: { BEV: "Electric vans", diesel: "Diesel", other: "Petrol and other" },
        c1: "The van fleet by fuel", c2: "Number of electric vans, with uncertainty", c2_note: "Median with 80% interval. Dashed line: 100,000.",
        c3: "Electric vans' share of sales and of the van fleet",
        c3_note: "Sales switch fast; the van fleet follows slowly. Actual sales shown as a 12-month average.",
        how_text: "The size of the van fleet follows a damped trend in the stock. New vans are split into electric, diesel and other fuels with an S-curve for the electric share of sales, with a ceiling near 95% (the EU requires zero-emission new vans from 2035). Diesel and other vans leave the fleet at their latest exit rate. Net additions of used or converted electric vans are set in proportion to new electric-van sales. The intervals hold under the model's assumptions, in particular the ceiling on the electric share of sales. Leased vans are included because the register counts the user. All figures are medians of 500 simulated paths.",
      },
      heavy: {
        kicker: "Electric lorries and road tractors in Denmark", subtitle: "Monthly figures from Statistics Denmark", bev_now: "Electric lorries and tractors now", expected_1m: "Electric share of new, last 12 months",
        c1: "Electric lorries and road tractors", c1_note: "Actual stock. No forecast: the series start in 2021, too few years to test one.",
        c3: "Electric share of new lorries and tractors", c3_note: "12-month average of new registrations.",
        k_lorry: "Lorries", k_tractor: "Tractors", k_s_lorry: "Electric share of new lorries, 12 months", k_s_tractor: "Electric share of new tractors, 12 months",
        k_b_lorry: "Electric lorries", k_b_tractor: "Electric tractors", all_lorry: "All lorries", all_tractor: "All tractors",
        how: "About the figures",
        how_text: "Actual figures from Statistics Denmark only (lorries and road tractors, all uses). Leased vehicles are included because the register counts the user. There is no forecast because the series only go back to 2021.",
      },
    },
  },
};
let lang = new URLSearchParams(location.search).get("lang") || localStorage.getItem("evlang") || "da";
if (!T[lang]) lang = "da";
let D = null;
/* suggestion form (Microsoft Forms, DTU account; answers are private to the author). Empty = hidden. */
const SUGGEST_URL = "";
/* vehicle classes: one JSON each (src/export.py for cars, src/export_vehicles.py for vans and heavy) */
const CFG = {
  car: { data: "data/forecast.json", stack: ["BEV", "PHEV", "petrol", "diesel"], all: ["BEV", "PHEV", "petrol", "diesel", "other"],
         goal: 1e6, goalKey: "bev_1m", kpiFuels: ["petrol", "diesel"] },
  van: { data: "data/van/forecast.json", stack: ["BEV", "diesel", "other"], all: ["BEV", "diesel", "other"],
         goal: 1e5, goalKey: "van_bev_100k", kpiFuels: ["diesel", "other"] },
  heavy: { data: "data/heavy.json" },
};
let type = new URLSearchParams(location.search).get("type") || "car";
if (!CFG[type]) type = "car";
const DATA = {};
const ST = () => CFG[type].stack;
/* translations with the current class's overrides */
function tt() {
  const b = T[lang], o = (b.cls && b.cls[type]) || {};
  return { ...b, ...o, fuel: { ...b.fuel, ...(o.fuel || {}) }, k_fuel: { ...b.k_fuel, ...(o.k_fuel || {}) } };
}
const yfmtAuto = (ymax) => (y) => ymax < 1.5e6 ? fmt(y) : (y / 1e6).toLocaleString(loc()) + (lang === "da" ? " mio." : "M");
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const loc = () => (lang === "da" ? "da-DK" : "en-GB");
const nf = () => new Intl.NumberFormat(loc());
const fmt = (x) => nf().format(Math.round(x));
const num = (x, d = 1) => x.toLocaleString(loc(), { maximumFractionDigits: d, minimumFractionDigits: d });
const pct = (x, d = 0) => num(100 * x, d) + "%";
const mlabel = (m) => { if (!m) return "–"; if (m.startsWith("after")) return `${T[lang].after} 2040`; const [y, mo] = m.split("-"); return `${T[lang].mon[+mo - 1]} ${y}`; };
const midx = (m) => +m.slice(0, 4) * 12 + (+m.slice(5, 7) - 1);

/* year-over-year change: arrow + sign + value, green up / red down, so colour is never alone */
function yoy(cur, prev, prevMonth, kind = "count") {
  const t = tt(), d = cur - prev;
  const eps = kind === "share" ? 0.00005 : 0.5;
  const cls = Math.abs(d) < eps ? "flat" : d > 0 ? "up" : "down";
  const arrow = cls === "up" ? "▲" : cls === "down" ? "▼" : "●";
  const sign = d > 0 ? "+" : d < 0 ? "−" : "±";
  const val = kind === "share" ? `${num(Math.abs(100 * d))} ${t.pp}` : fmt(Math.abs(d));
  const was = kind === "share" ? pct(prev, 1) : fmt(prev);
  return `<span class="delta ${cls}">${arrow} ${sign}${val}</span> <span class="muted">${t.since} ${mlabel(prevMonth)} (${was})</span>`;
}
/* milestone dates: change in months vs last month's forecast (neutral colour) */
function mdelta(cur, prev) {
  const t = tt();
  if (!prev) return `<span class="delta flat">${t.no_prev}</span>`;
  if (!prev.median && !cur.median) return `<span class="delta flat">● ${t.same}</span> ${t.vs_fc}`;
  if (!prev.median || !cur.median) return "";
  if (cur.median.startsWith("after") || prev.median.startsWith("after")) return cur.median === prev.median ? `<span class="delta flat">● ${t.same}</span> ${t.vs_fc}` : "";
  const d = midx(cur.median) - midx(prev.median);
  if (d === 0) return `<span class="delta flat">● ${t.same}</span> ${t.vs_fc}`;
  const n = Math.abs(d), unit = n === 1 ? t.month : t.months;
  return `<span class="delta flat">${d > 0 ? "▶" : "◀"} ${n} ${unit} ${d > 0 ? t.later : t.earlier}</span> ${t.vs_fc}`;
}
/* precise goal date: day where the median forecast path crosses the goal, linear within the month.
   Stock for month m is the end-of-month count, so the crossing lies inside month m.
   (For monotone paths the median path's crossing = the median crossing time.) */
function goalDate(d, goal) {
  if (!d || !d.forecast) return null;
  const f = d.forecast, q = f.BEV.q50, k = q.findIndex((v) => v >= goal);
  if (k < 0) return null;
  const a = k > 0 ? q[k - 1] : d.observed.BEV[d.observed.BEV.length - 1], b = q[k];
  const [y, mo] = f.months[k].split("-").map(Number), dim = new Date(y, mo, 0).getDate();
  const frac = b > a ? Math.min(Math.max((goal - a) / (b - a), 0), 1) : 1;
  return new Date(y, mo - 1, Math.min(dim, Math.floor(frac * dim) + 1));
}
const dlabel = (dt) => dt.toLocaleDateString(loc(), { day: "numeric", month: "long", year: "numeric" });
const PREV = {};   /* previous vintage per tab (full file, for its forecast path) */
function loadPrev(want, d) {
  if (!d.previous || PREV[want] !== undefined) return;
  PREV[want] = null;
  const url = CFG[want].data.replace(/forecast\.json$/, `vintages/${d.previous.vintage}.json`);
  fetch(url, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null))
    .then((p) => { PREV[want] = p; if (type === want && D === d) render(); }).catch(() => {});
}

/* sparkline of the last n observed months; the dot marks the latest value */
function spark(arr, color) {
  const w = 200, h = 34, lo = Math.min(...arr), hi = Math.max(...arr), r = hi - lo || 1;
  const pts = arr.map((v, i) => [i / (arr.length - 1) * (w - 6) + 3, h - 4 - (v - lo) / r * (h - 8)]);
  const last = pts[pts.length - 1];
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <path d="${pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("")}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/>
    <circle cx="${last[0]}" cy="${last[1]}" r="3" fill="${color}"/></svg>`;
}

function tabs() {
  const t = tt(), q = new URLSearchParams(location.search);
  document.getElementById("tabs").innerHTML = Object.keys(CFG).map((k) => { q.set("type", k);
    return `<a href="?${q}" data-type="${k}" ${k === type ? 'aria-current="page"' : ""}>${t.tabs[k]}</a>`; }).join("");
}
function show(id, on) { const el = document.getElementById(id); if (el) el.hidden = !on; }
function render() {
  const t = tt();
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { const k = el.dataset.i18n; if (typeof t[k] === "string") el.textContent = t[k]; });
  tabs();
  if (SUGGEST_URL) { document.getElementById("suggest-link").href = SUGGEST_URL; show("suggest", true); }
  if (!D) return;
  const heavy = type === "heavy";
  ["ms-sec", "c2-sec", "progress-aria"].forEach((id) => show(id, !heavy));
  if (heavy) { show("fiscal", false); show("vco2", false); }
  document.querySelectorAll("[data-i18n]").forEach((el) => { const k = el.dataset.i18n; if (typeof t[k] === "string") el.textContent = t[k]; });
  document.getElementById("lang").textContent = t.lang;
  document.title = `${t.title} ${t.beta} – ${t.kicker.toLowerCase()}`;
  document.getElementById("vintage").textContent = mlabel(D.vintage);
  document.getElementById("source").textContent = D.source;
  const gd = new Date(D.generated);
  document.getElementById("updated").textContent = gd.toLocaleDateString(loc(), { day: "numeric", month: "long", year: "numeric" });
  document.getElementById("fetched").textContent = gd.toLocaleDateString(loc(), { day: "numeric", month: "long", year: "numeric" });
  document.getElementById("cyear").textContent = gd.getFullYear();
  if (heavy) { renderHeavy(); return; }
  const o = D.observed, h = D.headline, cfg = CFG[type];

  const n = o.months.length, i = n - 1, j = n - 13, pm = o.months[j];
  const tot = (k) => cfg.all.reduce((a, f) => a + o[f][k], 0);
  const fleetShare = (k) => o.BEV[k] / tot(k), salesShare = (k) => o.sales_BEV[k] / o.sales_total[k];

  document.getElementById("bev-now").textContent = fmt(o.BEV[i]);
  document.getElementById("bev-delta").innerHTML = yoy(o.BEV[i], o.BEV[j], pm);
  const m1 = D.milestones[cfg.goalKey];
  const gd1 = m1.observed ? null : goalDate(D, cfg.goal), gd0 = goalDate(PREV[type], cfg.goal);
  let prevTxt = "";
  if (gd1 && gd0) {
    const dd = Math.round((gd1 - gd0) / 864e5), cls = dd < 0 ? "up" : dd > 0 ? "down" : "flat";
    prevTxt = ` <span class="prev-fc delta ${cls}">(${t.prev_fc}: ${dlabel(gd0)})</span>`;
  }
  document.getElementById("m1m").innerHTML = m1.observed ? `${t.reached} ${mlabel(m1.median)}`
    : (gd1 ? dlabel(gd1) : mlabel(m1.median)) + prevTxt;
  document.getElementById("m1m-band").textContent = m1.observed ? t.reached_note : `${mlabel(m1.q05)} – ${mlabel(m1.q95)}`;
  const share1m = Math.min(o.BEV[i] / cfg.goal, 1);
  document.getElementById("progress-fill").style.width = (100 * share1m).toFixed(1) + "%";
  document.getElementById("progress-pct").textContent = `${pct(share1m)} ${t.of_way}`;
  document.getElementById("progress-left").textContent = `${fmt(h.to_goal ?? h.to_1m)} ${t.left}`;
  document.getElementById("progress-aria").setAttribute("aria-label", `${pct(share1m)} ${t.of_way}`);

  const last = (f, k = 25) => Array.from({ length: k }, (_, q) => f(n - k + q));
  const kp = [
    [`${t.k_sales_m} ${mlabel(o.months[i])}`, pct(salesShare(i)), yoy(salesShare(i), salesShare(j), pm, "share"), last(salesShare), css("--salesshare")],
    [t.k_fleet, pct(fleetShare(i), 1), yoy(fleetShare(i), fleetShare(j), pm, "share"), last(fleetShare), css("--BEV")],
    ...cfg.kpiFuels.map((f) => [t.k_fuel[f], fmt(o[f][i]), yoy(o[f][i], o[f][j], pm), last((k) => o[f][k]), css("--" + f)]),
  ];
  document.getElementById("kpis").innerHTML = kp.map(([l, v, d, s, c]) =>
    `<div class="kpi" style="--c:${c}"><p class="label">${l}</p><p class="v">${v}</p>${spark(s, c)}<p class="muted">${d}</p></div>`).join("");

  const pmil = D.previous ? D.previous.milestones : {};
  const mcol = { bev_1m: "--BEV", bev_above_petrol: "--petrol", bev_half_fleet: "--BEV", diesel_below_100k: "--diesel", plugin_90pct_fleet: "--PHEV",
                 van_bev_100k: "--BEV", van_bev_above_diesel: "--diesel", van_bev_half_fleet: "--BEV", van_diesel_below_100k: "--diesel" };
  document.getElementById("milestones").innerHTML = Object.entries(D.milestones).map(([k, v]) => {
    if (v.observed) return `<div class="tile" style="--c:${css(mcol[k] || "--BEV")}"><p class="label">${t.ms[k] || k}</p><p class="v">${t.reached} ${mlabel(v.median)}</p>
      <p class="muted">${t.reached_note}</p></div>`;
    const band = v.q05 ? `${mlabel(v.q05)} – ${mlabel(v.q95)}` : "";
    return `<div class="tile" style="--c:${css(mcol[k] || "--BEV")}"><p class="label">${t.ms[k] || k}</p><p class="v">${v.median ? mlabel(v.median) : `${t.after} 2040`}</p>
      <p class="muted">${band}</p><p class="muted">${t.p_by}: ${pct(v.p_by_horizon)}</p><p class="muted">${mdelta(v, pmil[k])}</p></div>`;
  }).join("");

  chartStack(); chartBEV(); chartShares(); table(); fiscal(); vanCO2();
}

/* ---------- SVG helpers ---------- */
const W = 1000, H = 360, M = { l: 70, r: 20, t: 12, b: 34 };
function scales(x0, x1, y0, y1) {
  const sx = (x) => M.l + (x - x0) / (x1 - x0) * (W - M.l - M.r);
  const sy = (y) => H - M.b - (y - y0) / (y1 - y0) * (H - M.t - M.b);
  return { sx, sy, inv: (px) => x0 + (px - M.l) / (W - M.l - M.r) * (x1 - x0) };
}
function axes(s, x0, x1, yTicks, yfmt) {
  let g = `<g class="grid">`;
  yTicks.forEach((y) => { g += `<line x1="${M.l}" x2="${W - M.r}" y1="${s.sy(y)}" y2="${s.sy(y)}"/>`; });
  g += `</g><g class="axis">`;
  yTicks.forEach((y) => { g += `<text x="${M.l - 8}" y="${s.sy(y) + 4}" text-anchor="end">${yfmt(y)}</text>`; });
  const ys = (x1 - x0) / 12 < 10 ? 1 : 4;
  for (let yr = Math.ceil(x0 / 12 / ys) * ys; yr * 12 <= x1; yr += ys) {
    const x = s.sx(yr * 12);
    g += `<line x1="${x}" x2="${x}" y1="${H - M.b}" y2="${H - M.b + 5}"/><text x="${x}" y="${H - M.b + 20}" text-anchor="middle">${yr}</text>`;
  }
  g += `<line x1="${M.l}" x2="${W - M.r}" y1="${H - M.b}" y2="${H - M.b}"/></g>`;
  return g;
}
const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
function niceTicks(max, n = 5) {
  if (!(max > 0) || !Number.isFinite(max)) max = 1;     // zero inputs (e.g. km = 0) must not hang the page
  const raw = max / n, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw);
  const out = []; for (let v = 0; v <= max + 1e-9; v += step) out.push(v); return out;
}
function legend(id, items) {
  document.getElementById(id).innerHTML = items.map(([c, l]) => `<span style="--c:${c}">${l}</span>`).join("");
}
/* crosshair + tooltip; rows(i) returns [[colour, label, value], ...] for month index i */
function hover(el, s, months, rows) {
  const svg = el.querySelector("svg"), cross = svg.querySelector(".cross"), tip = document.getElementById("tip");
  const move = (ev) => {
    const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * W;
    const mi = Math.round(s.inv(px)), first = midx(months[0]);
    const i = Math.max(0, Math.min(months.length - 1, mi - first));
    const x = s.sx(first + i);
    cross.setAttribute("x1", x); cross.setAttribute("x2", x); cross.style.display = "";
    tip.innerHTML = `<strong>${mlabel(months[i])}</strong>` + rows(i).map(([c, l, v]) =>
      `<div><span class="sw" style="background:${c}"></span>${l}: ${v}</div>`).join("");
    tip.hidden = false;
    const tx = Math.min(ev.clientX + 14, window.innerWidth - tip.offsetWidth - 8);
    tip.style.left = tx + "px"; tip.style.top = (ev.clientY + 14) + "px";
  };
  svg.addEventListener("pointermove", move);
  svg.addEventListener("pointerleave", () => { tip.hidden = true; cross.style.display = "none"; });
}
function series() {
  const o = D.observed, f = D.forecast;
  const months = o.months.concat(f.months);
  const val = (fu, q = "q50") => o[fu].concat(f[fu][q]);
  return { months, nObs: o.months.length, val };
}

/* ---------- charts ---------- */
function chartStack() {
  const t = tt(), { months, nObs, val } = series();
  const x0 = midx(months[0]), x1 = midx(months[months.length - 1]);
  const v = Object.fromEntries(ST().map((f) => [f, val(f)]));
  const cum = months.map((_, i) => { let c = 0; return ST().map((f) => (c += v[f][i])); });
  const ymax = Math.max(...cum.map((c) => c[c.length - 1])) * 1.05;
  const s = scales(x0, x1, 0, ymax), ticks = niceTicks(ymax);
  let g = axes(s, x0, x1, ticks, yfmtAuto(ymax));
  ST().forEach((f, k) => {
    const top = months.map((m, i) => [s.sx(midx(m)), s.sy(cum[i][k])]);
    const bot = months.map((m, i) => [s.sx(midx(m)), s.sy(k ? cum[i][k - 1] : 0)]).reverse();
    g += `<path d="${path(top.concat(bot))}Z" fill="${css("--" + f)}" stroke="${css("--surface")}" stroke-width="2"/>`;
  });
  const xf = s.sx(midx(months[nObs - 1]));
  g += `<line x1="${xf}" x2="${xf}" y1="${M.t}" y2="${H - M.b}" stroke="${css("--ink")}" stroke-dasharray="4 4"/>
        <text x="${xf + 6}" y="${M.t + 14}" style="fill:${css("--ink")}">${t.forecast} →</text>
        <line class="cross" y1="${M.t}" y2="${H - M.b}" stroke="${css("--ink")}" style="display:none"/>`;
  const el = document.getElementById("chart1");
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t.c1}">${g}</svg>`;
  legend("legend1", ST().map((f) => [css("--" + f), t.fuel[f]]));
  hover(el, s, months, (i) => ST().slice().reverse().map((f) => [css("--" + f), t.fuel[f], fmt(v[f][i])]).concat(
    [["transparent", i >= nObs ? t.forecast : t.actual, ""]]));
}

function chartBEV() {
  const t = tt(), o = D.observed, f = D.forecast, { months, nObs } = series();
  const start = Math.max(0, months.indexOf("2018-01")), ms = months.slice(start), goal = CFG[type].goal;
  const x0 = midx(ms[0]), x1 = midx(ms[ms.length - 1]);
  const ymax = Math.max(...f.BEV.q90, goal) * 1.05, s = scales(x0, x1, 0, ymax);
  let g = axes(s, x0, x1, niceTicks(ymax), yfmtAuto(ymax));
  const fx = f.months.map((m) => s.sx(midx(m)));
  const lastObs = [s.sx(midx(o.months[nObs - 1])), s.sy(o.BEV[nObs - 1])];
  const up = [lastObs].concat(fx.map((x, i) => [x, s.sy(f.BEV.q90[i])]));
  const lo = [lastObs].concat(fx.map((x, i) => [x, s.sy(f.BEV.q10[i])])).reverse();
  g += `<path d="${path(up.concat(lo))}Z" fill="${css("--fan")}" stroke="none"/>`;
  g += `<line x1="${M.l}" x2="${W - M.r}" y1="${s.sy(goal)}" y2="${s.sy(goal)}" stroke="${css("--muted")}" stroke-dasharray="6 5"/>
        <text x="${M.l + 6}" y="${s.sy(goal) - 6}">${t.mio}</text>`;
  const obsPts = o.months.slice(start).map((m, i) => [s.sx(midx(m)), s.sy(o.BEV[start + i])]);
  g += `<path d="${path(obsPts)}" fill="none" stroke="${css("--BEV")}" stroke-width="2.5"/>`;
  g += `<path d="${path([lastObs].concat(fx.map((x, i) => [x, s.sy(f.BEV.q50[i])])))}" fill="none" stroke="${css("--BEV")}" stroke-width="2" stroke-dasharray="7 4"/>`;
  g += `<line class="cross" y1="${M.t}" y2="${H - M.b}" stroke="${css("--ink")}" style="display:none"/>`;
  const el = document.getElementById("chart2");
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t.c2}">${g}</svg>`;
  hover(el, s, ms, (i) => {
    const j = start + i;
    if (j < nObs) return [[css("--BEV"), t.actual, fmt(o.BEV[j])]];
    const k = j - nObs;
    return [[css("--BEV"), t.forecast, fmt(f.BEV.q50[k])], [css("--fan"), t.band80, `${fmt(f.BEV.q10[k])} – ${fmt(f.BEV.q90[k])}`]];
  });
}

function chartShares() {
  const t = tt(), o = D.observed, f = D.forecast, { months, nObs } = series();
  const start = Math.max(0, months.indexOf("2016-01")), ms = months.slice(start);
  const x0 = midx(ms[0]), x1 = midx(ms[ms.length - 1]), s = scales(x0, x1, 0, 1);
  let g = axes(s, x0, x1, [0, .25, .5, .75, 1], (y) => pct(y));
  const tot = o.months.map((_, i) => CFG[type].all.reduce((a, fu) => a + o[fu][i], 0));
  const fleetObs = o.BEV.map((b, i) => b / tot[i]);
  const roll = o.sales_BEV.map((_, i) => { const a = Math.max(0, i - 11); let b = 0, n = 0;
    for (let k = a; k <= i; k++) { b += o.sales_BEV[k]; n += o.sales_total[k]; } return b / n; });   // display only
  const line = (arr, c, w, dash = "") => `<path d="${path(arr)}" fill="none" stroke="${c}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ""}/>`;
  const fx = f.months.map((m) => s.sx(midx(m)));
  const band = (q, c) => {
    const up = fx.map((x, i) => [x, s.sy(q.q90[i])]), lo = fx.map((x, i) => [x, s.sy(q.q10[i])]).reverse();
    return `<path d="${path(up.concat(lo))}Z" fill="${c}" opacity=".18"/>`;
  };
  const sSales = css("--salesshare"), sFleet = css("--fleetshare");
  // forecast sales share: 12-month rolling of the median for comparability with the observed line
  g += band(f.bev_sales_share, sSales) + band(f.bev_fleet_share, sFleet);
  const obsX = o.months.slice(start).map((m) => s.sx(midx(m)));
  g += line(obsX.map((x, i) => [x, s.sy(roll[start + i])]), sSales, 2.5);
  g += line(obsX.map((x, i) => [x, s.sy(fleetObs[start + i])]), sFleet, 2.5);
  g += line(fx.map((x, i) => [x, s.sy(f.bev_sales_share.q50[i])]), sSales, 2, "7 4");
  g += line(fx.map((x, i) => [x, s.sy(f.bev_fleet_share.q50[i])]), sFleet, 2, "7 4");
  g += `<line class="cross" y1="${M.t}" y2="${H - M.b}" stroke="${css("--ink")}" style="display:none"/>`;
  const el = document.getElementById("chart3");
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t.c3}">${g}</svg>`;
  legend("legend3", [[sSales, t.share_sales], [sFleet, t.share_fleet]]);
  hover(el, s, ms, (i) => {
    const j = start + i;
    if (j < nObs) return [[sSales, t.share_sales, pct(roll[j], 1)], [sFleet, t.share_fleet, pct(fleetObs[j], 1)]];
    const k = j - nObs;
    return [[sSales, `${t.share_sales} (${t.fc})`, pct(f.bev_sales_share.q50[k], 1)], [sFleet, `${t.share_fleet} (${t.fc})`, pct(f.bev_fleet_share.q50[k], 1)]];
  });
}

function table() {
  const t = tt(), { months, nObs, val } = series();
  const v = Object.fromEntries(ST().map((f) => [f, val(f)]));
  // stock on 1 January = end of December of the year before
  const rows = months.map((m, i) => [m, i]).filter(([m]) => m.endsWith("-12"));
  document.getElementById("table").innerHTML = `<table><thead><tr><th>${t.year}</th>${ST().map((f) => `<th>${t.fuel[f]}</th>`).join("")}</tr></thead><tbody>` +
    rows.map(([m, i]) => `<tr><td>${+m.slice(0, 4) + 1}${i >= nObs ? ` (${t.fc})` : ""}</td>${ST().map((f) => `<td>${fmt(v[f][i])}</td>`).join("")}</tr>`).join("") +
    `</tbody></table>`;
}


/* ---------- lorries and road tractors: observed only ---------- */
const roll12 = (x, k) => { let b = 0, n = 0; for (let q = Math.max(0, k - 11); q <= k; q++) { b += x.sales_BEV[q]; n += x.sales_total[q]; } return n ? b / n : 0; };
function lineChart(id, legendId, months, ser, ymax, yfmt, label) {
  const x0 = midx(months[0]), x1 = midx(months[months.length - 1]), s = scales(x0, x1, 0, ymax);
  let g = axes(s, x0, x1, niceTicks(ymax), yfmt);
  ser.forEach(([c, , arr]) => { g += `<path d="${path(months.map((m, k) => [s.sx(midx(m)), s.sy(arr[k])]))}" fill="none" stroke="${c}" stroke-width="2.5"/>`; });
  g += `<line class="cross" y1="${M.t}" y2="${H - M.b}" stroke="${css("--ink")}" style="display:none"/>`;
  const el = document.getElementById(id);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${g}</svg>`;
  legend(legendId, ser.map(([c, l]) => [c, l]));
  hover(el, s, months, (k) => ser.map(([c, l, arr, f]) => [c, l, f(arr[k])]));
}
function renderHeavy() {
  const t = tt(), L = D.lorry, R = D.tractor, months = D.months;
  const n = months.length, i = n - 1, j = n - 13, pm = months[j];
  const cL = css("--BEV"), cR = css("--salesshare");
  document.getElementById("bev-now").textContent = fmt(L.BEV[i] + R.BEV[i]);
  document.getElementById("bev-delta").innerHTML = yoy(L.BEV[i] + R.BEV[i], L.BEV[j] + R.BEV[j], pm);
  const both = { sales_BEV: L.sales_BEV.map((v, k) => v + R.sales_BEV[k]), sales_total: L.sales_total.map((v, k) => v + R.sales_total[k]) };
  document.getElementById("m1m").textContent = pct(roll12(both, i));
  document.getElementById("m1m-band").textContent = `${t.k_lorry} ${pct(roll12(L, i))} · ${t.k_tractor} ${pct(roll12(R, i))}`;
  const last = (f, k = 25) => Array.from({ length: k }, (_, q) => f(n - k + q));
  const sL = (k) => roll12(L, k), sR = (k) => roll12(R, k);
  const kp = [
    [t.k_s_lorry, pct(sL(i)), yoy(sL(i), sL(j), pm, "share"), last(sL), cL],
    [t.k_s_tractor, pct(sR(i)), yoy(sR(i), sR(j), pm, "share"), last(sR), cR],
    [t.k_b_lorry, fmt(L.BEV[i]), yoy(L.BEV[i], L.BEV[j], pm), last((k) => L.BEV[k]), cL],
    [t.k_b_tractor, fmt(R.BEV[i]), yoy(R.BEV[i], R.BEV[j], pm), last((k) => R.BEV[k]), cR],
  ];
  document.getElementById("kpis").innerHTML = kp.map(([l, v, d, s, c]) =>
    `<div class="kpi" style="--c:${c}"><p class="label">${l}</p><p class="v">${v}</p>${spark(s, c)}<p class="muted">${d}</p></div>`).join("");
  const ymax1 = Math.max(...L.BEV, ...R.BEV) * 1.1;
  lineChart("chart1", "legend1", months, [[cL, t.k_b_lorry, L.BEV, fmt], [cR, t.k_b_tractor, R.BEV, fmt]], ymax1, fmt, t.c1);
  const m12 = months.slice(11);                           // full 12-month windows only (series start 2021-01)
  const shL = m12.map((_, k) => sL(k + 11)), shR = m12.map((_, k) => sR(k + 11));
  const ymax3 = Math.min(1, Math.max(...shL, ...shR) * 1.15);
  lineChart("chart3", "legend3", m12, [[cL, t.k_lorry, shL, (v) => pct(v, 1)], [cR, t.k_tractor, shR, (v) => pct(v, 1)]], ymax3, (y) => pct(y), t.c3);
  const rows = months.map((m, k) => [m, k]).filter(([m]) => m.endsWith("-12"));
  if (!months[i].endsWith("-12")) rows.push([months[i], i]);
  const hd = [t.k_b_lorry, t.all_lorry, t.k_b_tractor, t.all_tractor];
  const all = (x, k) => x.BEV[k] + x.diesel[k] + x.other[k];
  document.getElementById("table").innerHTML = `<table><thead><tr><th></th>${hd.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>` +
    rows.map(([m, k]) => `<tr><td>${m.endsWith("-12") ? `${t.year} ${+m.slice(0, 4) + 1}` : mlabel(m)}</td><td>${fmt(L.BEV[k])}</td><td>${fmt(all(L, k))}</td><td>${fmt(R.BEV[k])}</td><td>${fmt(all(R, k))}</td></tr>`).join("") +
    `</tbody></table>`;
}

/* ---------- van CO2 (CO2 only; inputs from src/export_vehicles.py co2_block) ---------- */
const VKEYS = ["km", "l_per_100km", "co2_per_l", "kwh_per_km", "grid_g_per_kWh"];
let VP = null;
const vanT = (p, g) => { const tail = p.km * p.l_per_100km / 100 * p.co2_per_l / 1000; return { tail, net: tail - p.km * p.kwh_per_km * g / 1e6 }; };
function vanCO2() {
  const C = D.co2, sec = document.getElementById("vco2");
  if (!C) { sec.hidden = true; return; }
  sec.hidden = false;
  if (!VP) VP = { ...C.defaults };
  const t = tt(), form = document.getElementById("vparams");
  if (form.dataset.lang !== lang) {
    form.innerHTML = VKEYS.map((k) => `<label title="${(C.sources[k] || "").replace(/"/g, "'")}">${t.vp[k]}
      <input type="number" name="${k}" step="any" value="${VP[k] ?? ""}"></label>`).join("");
    form.dataset.lang = lang;
  }
  const ob = C.observed, fc = C.forecast;
  const obs = ob.years.map((y, k) => { const e = vanT(VP, ob.grid[k] ?? VP.grid_g_per_kWh); return { y, tail: ob.stock[k] * e.tail / 1e3, net: ob.stock[k] * e.net / 1e3, obs: true }; });
  const e = vanT(VP, VP.grid_g_per_kWh);
  const fcs = fc.years.map((y, k) => ({ y, tail: fc.q50[k] * e.tail / 1e3, lo: fc.q05[k] * e.tail / 1e3, hi: fc.q95[k] * e.tail / 1e3, net: fc.q50[k] * e.net / 1e3, obs: false }));
  const last = obs[obs.length - 1], cum = obs.reduce((a, x) => a + x.tail, 0);
  const at = (y) => fcs.find((x) => x.y === y);
  const kt = (x) => `${fmt(x)} ${t.kt}`;
  const tiles = [
    [`${t.v_y} ${last.y}`, kt(last.tail), `${kt(last.net)} ${t.v_net}`, ""],
    [`${t.v_cum} ${obs[0].y}–${last.y}`, kt(cum), "", ""],
    ...[2030, 2040].filter(at).map((y) => { const x = at(y); return [`${t.v_fc} ${y}`, kt(x.tail), `${fmt(x.lo)}–${fmt(x.hi)} · ${kt(x.net)} ${t.v_net}`, "scn"]; }),
  ];
  document.getElementById("vtiles").innerHTML = tiles.map(([l, v, s2, c]) =>
    `<div class="ftile ${c}"><p class="label">${l}</p><p class="v">${v}</p><p class="muted">${s2}</p></div>`).join("");
  const all = obs.concat(fcs), cB = css("--BEV");
  const ymax = Math.max(1e-9, ...all.map((x) => x.hi || x.tail)) * 1.08;
  const x0 = all[0].y - 0.6, x1 = all[all.length - 1].y + 0.6;
  const sx = (x) => M.l + (x - x0) / (x1 - x0) * (W - M.l - M.r), sy = (y) => H - M.b - y / ymax * (H - M.t - M.b);
  const bw = (sx(1) - sx(0)) * 0.7;
  let g = `<g class="grid">` + niceTicks(ymax).map((v) => `<line x1="${M.l}" x2="${W - M.r}" y1="${sy(v)}" y2="${sy(v)}"/>`).join("") + `</g><g class="axis">`;
  g += niceTicks(ymax).map((v) => `<text x="${M.l - 8}" y="${sy(v) + 4}" text-anchor="end">${fmt(v)}</text>`).join("");
  all.forEach((d) => { if (d.y % 5 === 0) g += `<text x="${sx(d.y)}" y="${H - M.b + 20}" text-anchor="middle">${d.y}</text>`; });
  g += `<line x1="${M.l}" x2="${W - M.r}" y1="${H - M.b}" y2="${H - M.b}"/></g><text x="${M.l}" y="${M.t - 2}" style="font-size:12px">${t.kt}</text>`;
  all.forEach((d, k) => {
    g += `<rect class="vb" data-k="${k}" x="${sx(d.y) - bw / 2}" y="${sy(d.tail)}" width="${bw}" height="${H - M.b - sy(d.tail)}" fill="${cB}" opacity="${d.obs ? 1 : 0.45}" rx="2"/>`;
    if (!d.obs) g += `<line x1="${sx(d.y)}" x2="${sx(d.y)}" y1="${sy(d.lo)}" y2="${sy(d.hi)}" stroke="${css("--ink")}" stroke-width="1.2" opacity=".6"/>`;
  });
  const xs = (sx(last.y) + sx(fcs[0].y)) / 2;
  g += `<line x1="${xs}" x2="${xs}" y1="${M.t}" y2="${H - M.b}" stroke="${css("--ink")}" stroke-dasharray="4 4"/>
        <text x="${xs + 6}" y="${M.t + 14}" style="fill:${css("--ink")}">${t.forecast} →</text>`;
  const el = document.getElementById("chartV");
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t.v_title}">${g}</svg>`;
  legend("legendV", [[cB, t.v_tail]]);
  const tip = document.getElementById("tip");
  el.querySelectorAll(".vb").forEach((b) => {
    b.addEventListener("pointermove", (ev) => {
      const d = all[+b.dataset.k];
      tip.innerHTML = `<strong>${d.y}</strong>${d.obs ? "" : ` (${t.fc})`}<div>${t.v_tail}: ${kt(d.tail)}</div><div>${kt(d.net)} ${t.v_net}</div>` +
        (d.obs ? "" : `<div>90%: ${fmt(d.lo)}–${fmt(d.hi)} ${t.kt}</div>`);
      tip.hidden = false;
      tip.style.left = Math.min(ev.clientX + 14, window.innerWidth - tip.offsetWidth - 8) + "px"; tip.style.top = (ev.clientY + 14) + "px";
    });
    b.addEventListener("pointerleave", () => { tip.hidden = true; });
  });
}
document.getElementById("vparams").addEventListener("input", (ev) => {
  const k = ev.target.name, v = parseFloat(ev.target.value);
  if (k && Number.isFinite(v) && v >= 0) { VP[k] = v; vanCO2(); }
});
document.getElementById("vreset").addEventListener("click", () => { VP = null; document.getElementById("vparams").dataset.lang = ""; vanCO2(); });

/* ---------- tax revenue and CO2 (mirrors src/fiscal.py) ---------- */
const PKEYS = ["km", "km_per_l", "kwh_per_km", "co2_per_l", "fuel_tax_petrol", "reg_ice", "reg_bev_obs",
  "reg_bev_2026", "owner_ice", "owner_bev", "el_tax", "grid_g_per_kWh", "life"];
let FP = null;   // current parameters (defaults overridden by the form)

function perBev(p, regBev, g) {
  const litres = p.km / p.km_per_l, kwh = p.km * p.kwh_per_km;
  const fuel = litres * p.fuel_tax_petrol, owner = p.owner_ice - p.owner_bev, el = kwh * p.el_tax;
  const tail = litres * p.co2_per_l / 1000;
  return { reg: p.reg_ice - regBev, run: fuel + owner - el, co2n: tail, co2p: tail - kwh * g / 1e6 };
}
const quant = (arr, q) => { const s = arr.slice().sort((a, b) => a - b), k = (s.length - 1) * q, f = Math.floor(k);
  return s[f] + (s[Math.min(f + 1, s.length - 1)] - s[f]) * (k - f); };

function fiscalCompute(p) {
  const F = D.fiscal, ob = F.observed, sc = F.scenario;
  const obs = ob.years.map((y, k) => {
    const g = ob.grid[k] ?? p.grid_g_per_kWh ?? 0, e = perBev(p, y < (F.rule_year || 2026) ? p.reg_bev_obs : p.reg_bev_2026, g);
    return { y, reg: ob.sales[k] * e.reg / 1e9, run: ob.stock[k] * e.run / 1e9,
             co2n: ob.stock[k] * e.co2n / 1e6, co2p: ob.stock[k] * e.co2p / 1e6, e };
  });
  const es = perBev(p, p.reg_bev_2026, p.grid_g_per_kWh ?? 0);
  const nd = sc.sales[0].length, cum = new Array(nd).fill(0);
  const scn = sc.years.map((y, k) => {
    const gap = sc.sales[k].map((s, d) => s * es.reg / 1e9 + sc.stock[k][d] * es.run / 1e9);
    gap.forEach((v, d) => { cum[d] += v; });
    const med = (a) => quant(a, 0.5);
    return { y, q05: quant(gap, .05), q50: med(gap), q95: quant(gap, .95), cum50: med(cum), cum05: quant(cum, .05), cum95: quant(cum, .95),
             reg: med(sc.sales[k]) * es.reg / 1e9, run: med(sc.stock[k]) * es.run / 1e9 };
  });
  return { obs, scn };
}

function fiscal() {
  const F = D.fiscal, sec = document.getElementById("fiscal");
  if (!F) { sec.hidden = true; return; }
  sec.hidden = false;
  if (!FP) FP = Object.fromEntries(PKEYS.map((k) => [k, F.defaults[k]]));
  const t = tt();
  const form = document.getElementById("fparams");
  if (form.dataset.lang !== lang) {
    form.innerHTML = PKEYS.map((k) => `<label title="${(F.sources[k] || "").replace(/"/g, "'")}">${t.p[k]}
      <input type="number" name="${k}" step="any" value="${FP[k] ?? ""}"></label>`).join("");
    form.dataset.lang = lang;
  }
  const r = fiscalCompute(FP), last = r.obs[r.obs.length - 1], y0 = r.obs[0].y;
  const cumObs = r.obs.reduce((a, x) => a + x.reg + x.run, 0);
  const L = FP.life, e = last.e;
  const krt = (e.reg + L * e.run) / (L * e.co2n), krtP = (e.reg + L * e.run) / (L * e.co2p);
  const s30 = r.scn.find((x) => x.y === 2030) || r.scn[0], sEnd = r.scn[r.scn.length - 1];
  const bn = (x) => `${num(x)} ${t.bn}`;
  const tiles = [
    [`${t.f_gap_y} ${last.y}`, bn(last.reg + last.run), `${t.f_reg} ${num(last.reg)} · ${t.f_run} ${num(last.run)}`],
    [`${t.f_gap_cum} ${y0}–${last.y}`, bn(cumObs), ""],
    [`${t.f_co2_y} ${last.y}`, `${fmt(1000 * last.co2n)} ${t.kt}`, `${fmt(1000 * last.co2p)} ${t.kt} ${t.f_phys}`],
    [t.f_kr_t, `${fmt(krt)} ${t.kr}`, `${t.f_kr_t_note.replaceAll("{y}", last.y).replace("{L}", fmt(L))}; ${fmt(krtP)} ${t.kr} ${t.f_phys}`],
  ];
  const stiles = [
    [t.f_scn_y.replace("{y}", s30.y), bn(s30.q50), `${num(s30.q05)}–${num(s30.q95)} · ${t.f_scn_note}`],
    [`${t.f_scn_cum} ${r.scn[0].y}–${sEnd.y}`, bn(sEnd.cum50), `${fmt(sEnd.cum05)}–${fmt(sEnd.cum95)} · ${t.f_scn_note}`],
  ];
  const stale = F.stale_from ? `<p class="muted">⚠ ${lang === "da" ? "Afgiftsberegningen kunne ikke opdateres; tallene er fra" : "The tax calculation could not be updated; figures are from"} ${mlabel(F.stale_from)}.</p>` : "";
  document.getElementById("ftiles").innerHTML = stale +
    tiles.map(([l, v, s]) => `<div class="ftile"><p class="label">${l}</p><p class="v">${v}</p><p class="muted">${s}</p></div>`).join("") +
    stiles.map(([l, v, s]) => `<div class="ftile scn"><p class="label">${l}</p><p class="v">${v}</p><p class="muted">${s}</p></div>`).join("");
  chartFiscal(r);
}

function chartFiscal(r) {
  const t = tt(), cR = css("--tax-reg"), cU = css("--tax-run");
  const all = r.obs.map((x) => ({ y: x.y, reg: x.reg, run: x.run, obs: true }))
    .concat(r.scn.map((x) => ({ y: x.y, reg: x.reg, run: x.run, lo: x.q05, hi: x.q95, obs: false })));
  const ymax = Math.max(...all.map((x) => Math.max(x.reg + x.run, x.hi || 0))) * 1.08;
  const x0 = all[0].y - 0.6, x1 = all[all.length - 1].y + 0.6;
  const sx = (x) => M.l + (x - x0) / (x1 - x0) * (W - M.l - M.r);
  const sy = (y) => H - M.b - y / ymax * (H - M.t - M.b);
  const bw = (sx(1) - sx(0)) * 0.7;
  let g = `<g class="grid">` + niceTicks(ymax).map((v) => `<line x1="${M.l}" x2="${W - M.r}" y1="${sy(v)}" y2="${sy(v)}"/>`).join("") + `</g><g class="axis">`;
  g += niceTicks(ymax).map((v) => `<text x="${M.l - 8}" y="${sy(v) + 4}" text-anchor="end">${num(v, 0)}</text>`).join("");
  all.forEach((d) => { if (d.y % 5 === 0) g += `<text x="${sx(d.y)}" y="${H - M.b + 20}" text-anchor="middle">${d.y}</text>`; });
  g += `<line x1="${M.l}" x2="${W - M.r}" y1="${H - M.b}" y2="${H - M.b}"/></g>`;
  g += `<text x="${M.l}" y="${M.t - 2}" style="font-size:12px">${t.bn}</text>`;
  all.forEach((d, k) => {
    const op = d.obs ? 1 : 0.45, x = sx(d.y) - bw / 2;
    const yR = sy(d.reg), yT = sy(d.reg + d.run);
    g += `<g class="fb" data-k="${k}" opacity="${op}">
      <rect x="${x}" y="${yR}" width="${bw}" height="${H - M.b - yR}" fill="${cR}" rx="2"/>
      <rect x="${x}" y="${yT}" width="${bw}" height="${Math.max(yR - yT - 1.5, 0)}" fill="${cU}" rx="2"/></g>`;
    if (!d.obs) g += `<line x1="${sx(d.y)}" x2="${sx(d.y)}" y1="${sy(d.lo)}" y2="${sy(d.hi)}" stroke="${css("--ink")}" stroke-width="1.2" opacity=".6"/>`;
  });
  const xs = (sx(r.obs[r.obs.length - 1].y) + sx(r.scn[0].y)) / 2;
  g += `<line x1="${xs}" x2="${xs}" y1="${M.t}" y2="${H - M.b}" stroke="${css("--ink")}" stroke-dasharray="4 4"/>
        <text x="${xs + 6}" y="${M.t + 14}" style="fill:${css("--ink")}">${t.f_scn} →</text>`;
  const el = document.getElementById("chartF");
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t.f_title}">${g}</svg>`;
  legend("legendF", [[cR, t.f_reg], [cU, t.f_run]]);
  const tip = document.getElementById("tip");
  el.querySelectorAll(".fb").forEach((b) => {
    b.addEventListener("pointermove", (ev) => {
      const d = all[+b.dataset.k];
      tip.innerHTML = `<strong>${d.y}</strong> (${d.obs ? t.f_obs : t.f_scn})` +
        `<div><span class="sw" style="background:${cR}"></span>${t.f_reg}: ${num(d.reg)} ${t.bn}</div>` +
        `<div><span class="sw" style="background:${cU}"></span>${t.f_run}: ${num(d.run)} ${t.bn}</div>` +
        (d.obs ? "" : `<div>90%: ${num(d.lo)}–${num(d.hi)} ${t.bn}</div>`);
      tip.hidden = false;
      tip.style.left = Math.min(ev.clientX + 14, window.innerWidth - tip.offsetWidth - 8) + "px"; tip.style.top = (ev.clientY + 14) + "px";
    });
    b.addEventListener("pointerleave", () => { tip.hidden = true; });
  });
}

document.getElementById("fparams").addEventListener("input", (ev) => {
  const k = ev.target.name, v = parseFloat(ev.target.value);
  if (k && Number.isFinite(v) && v >= 0 && !(k === "km_per_l" && v === 0) && !(k === "life" && v === 0)) { FP[k] = v; fiscal(); }
});
document.getElementById("freset").addEventListener("click", () => {
  FP = null; document.getElementById("fparams").dataset.lang = ""; fiscal();
});
document.getElementById("lang").addEventListener("click", () => { lang = lang === "da" ? "en" : "da"; localStorage.setItem("evlang", lang); render(); });
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => D && render());
function load() {
  const err = document.getElementById("loaderr"), want = type;
  err.hidden = true;
  const main = document.querySelector("main");
  if (DATA[want]) { D = DATA[want]; main.classList.remove("is-loading"); render(); return; }
  D = null; main.classList.add("is-loading"); render();
  fetch(CFG[want].data, { cache: "no-store" }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((d) => { DATA[want] = d; loadPrev(want, d); if (type === want) { D = d; main.classList.remove("is-loading"); render(); } })
    .catch((e) => { if (type !== want) return; err.textContent = `${tt().loaderr} (${CFG[want].data}): ${e.message}`; err.hidden = false; });
}
document.getElementById("tabs").addEventListener("click", (ev) => {
  const a = ev.target.closest("a[data-type]");
  if (!a || ev.metaKey || ev.ctrlKey) return;
  ev.preventDefault();
  if (a.dataset.type === type) return;
  type = a.dataset.type;
  history.pushState({ type }, "", a.getAttribute("href"));
  load();
});
window.addEventListener("popstate", () => { const k = new URLSearchParams(location.search).get("type"); type = CFG[k] ? k : "car"; load(); });
render();
load();
