# Mzansi Civic and Public Intelligence Portal

Static SPA for **civic.pycentric.co.za** - zero CDN, zero database, Afrihost-hostable.

## Architecture

- **Layer:** L3
- **Engagement tier:** internal
- **Licence posture:** osi-permissive (see `pc.toml`)
- **Stack:** vanilla ES modules, CSS custom properties, Node native test runner
- **Hosting:** Afrihost static hosting (upload `dist/` - see Deployment)
- **Data:** one deterministic offline snapshot, `data/civic_snapshot.json`

## Data domains

1. **Mzansi Civic Atlas** - SA National Treasury allocations stored as integer
   ZAR cents, Parliament bills, and municipal budgets (revenue, expenditure,
   capital budget, audit opinion).
2. **SafeCorridor** - corridor safety scores, street-lighting coverage,
   incidents, and weather risk alerts. Geometry is GeoJSON
   `[longitude, latitude]` (LineString corridors, Polygon alerts), compatible
   with openmap_rs / pc_poi_map.
3. **SiliconIndex** - SA technology and hardware benchmarks and sovereign
   compute indicators (HPC capacity, cloud regions, data centre load, skills).
4. **Consortia** - SA public/private consortium and organisation intelligence
   fed by pc_corp_intel and pc_geo_intel, with GeoJSON headquarters points and
   committed investment in integer ZAR cents.

All money values are integer ZAR cents in the snapshot (for example,
`15750000000` cents is R157,500,000.00). The engine formats them
deterministically with `formatZarCents` - no locale-dependent rounding.

## Views

- **Civic Atlas** - allocation filters (department, province, status, search),
  bar chart, municipal budget and bill tables with search/filters.
- **SafeCorridor** - risk ranking (safety, lighting, incidents per km),
  lighting chart, schematic GeoJSON map, active weather alerts at snapshot time.
- **SiliconIndex** - category/search filters, rank chart, benchmark cards.
- **Consortia** - text search plus type/sector filters, investment chart, cards.

The UI is accessible (skip link, labelled controls, `aria-live` status,
visible focus, native buttons) and responsive. Themes: light, dark and
high contrast, persisted in `localStorage`. Charts are inline SVG generated
by `assets/app.js` - there are no external fonts, scripts, styles or images.

## Quick start

Requires Node.js 20+ (for tests) and Python 3 (only for the local server).

```bash
# Run the test suite (Node native runner, no dependencies to install)
task test:fast
# or without Task:
node --test tests/civic.test.mjs

# Serve locally - the snapshot is fetched, so use HTTP, not file://
task serve
# or without Task:
python3 -m http.server 8000 --bind 127.0.0.1
# then open the local URL printed above (127.0.0.1, port 8000)

# Validate everything (dash/URL lint plus tests)
task validate

# Build the deployable folder
task build
```

## Project structure

```
pc.toml                       Project config (L3, internal, osi-permissive)
Taskfile.yml                  test:fast, lint, build, serve, validate
index.html                    SPA shell, 4 views, filters and tables
assets/styles.css             Tri-theme responsive styles (<= 400 lines)
assets/app.js                 Router, theme, rendering, inline SVG charts
src/civicEngine.mjs           Pure domain engine (<= 300 lines)
data/civic_snapshot.json      Deterministic offline snapshot (<= 400 lines)
tests/civic.test.mjs          Test entry point (imports the suites below)
tests/suites/*.test.mjs       Atlas, corridor, silicon, consortia, engine, integrity suites
```

## Engine API (`src/civicEngine.mjs`)

Pure functions over the snapshot - they never mutate input data, and accept an
optional explicit snapshot argument:

- ZAR-cent formatting: `formatZarCents`, `formatZarCentsCompact`
- Atlas: `filterAllocations`, `filterBills`, `filterMunicipalBudgets`
- SafeCorridor: `getCorridorRiskRanking`, `getCorridorsByProvince`,
  `getActiveWeatherAlerts`, `getWeatherAlertsForCorridor`,
  `buildCorridorFeatureCollection`
- SiliconIndex: `filterSiliconBenchmarks`, `getSiliconSummary`
- Consortia: `searchConsortia`, `getConsortiumById`
- Facets: `getAllProvinces`, `getAllDepartments`, `getAllCommittees`,
  `getAllCategories`, `getAllConsortiumTypes`, `getAllConsortiumSectors`
- Bootstrap: `seedData(snapshot)` for tests, `ensureInitialized()` for browser fetch

## Deployment (Afrihost)

```bash
task build
# Upload the contents of dist/ to the Afrihost static hosting document root
# for civic.pycentric.co.za. No server-side code, env vars or database needed.
```

## Rules enforced

- Zero external CDNs: no external http(s) asset references anywhere.
- Zero Unicode em-dashes (U+2014) or en-dashes (U+2013): `task lint`.
- Every file at most 400 lines; the engine at most 300 lines.
- Zero database cost: the JSON snapshot is the entire data layer.

## Licence

OSI-permissive posture as configured in `pc.toml`.
