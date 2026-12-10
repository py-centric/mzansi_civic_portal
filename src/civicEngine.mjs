/* Mzansi Civic Engine - pure filtering, ZAR-cent formatting, corridor risk,
 * consortium search. Optional snapshot arg, else seedData() state. Integer ZAR cents. */

let seededSnapshot = null;

export function seedData(data) {
  if (!data || !data.domains) throw new TypeError("seedData expects a snapshot with .domains");
  seededSnapshot = data;
  return seededSnapshot;
}

export function getSnapshot() {
  return seededSnapshot;
}

export async function ensureInitialized(url = "./data/civic_snapshot.json") {
  if (seededSnapshot) return seededSnapshot;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to load civic snapshot: " + response.status);
  return seedData(await response.json());
}

function isSnapshot(value) {
  return Boolean(value && (value.domains || value.civic_atlas));
}

function resolveDomains(...candidates) {
  for (const candidate of candidates) {
    if (candidate && candidate.domains) return candidate.domains;
    if (candidate && candidate.civic_atlas) return candidate;
  }
  if (seededSnapshot) return seededSnapshot.domains;
  throw new Error("Engine not initialized. Call seedData(snapshot) first.");
}

// Allows (filters), (snapshot, filters) and (filters, snapshot) call styles.
function splitFilters(args) {
  let filters = {};
  let snapshotArg = null;
  for (const arg of args) {
    if (isSnapshot(arg)) snapshotArg = arg;
    else if (arg && typeof arg === "object") filters = arg;
  }
  return { filters, snapshotArg };
}

const lower = (value) => String(value ?? "").toLowerCase();
const includesCi = (value, needle) => lower(value).includes(lower(needle));
const equalsCi = (value, needle) => lower(value) === lower(needle);

/* ZAR-cent formatting (deterministic, locale independent) */

export function formatZarCents(cents) {
  if (typeof cents !== "number" || !Number.isFinite(cents) || !Number.isInteger(cents)) {
    throw new TypeError("amount_cents must be an integer number of cents");
  }
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const rands = Math.floor(abs / 100);
  const remainder = abs % 100;
  const grouped = String(rands).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return sign + "R" + grouped + "." + String(remainder).padStart(2, "0");
}

export function formatZarCentsCompact(cents) {
  if (typeof cents !== "number" || !Number.isFinite(cents) || !Number.isInteger(cents)) {
    throw new TypeError("amount_cents must be an integer number of cents");
  }
  const abs = Math.abs(cents);
  const sign = cents < 0 ? "-" : "";
  const scales = [[1e14, "T"], [1e11, "B"], [1e8, "M"], [1e5, "K"]];
  for (const [threshold, suffix] of scales) {
    if (abs >= threshold) return sign + "R" + (abs / threshold).toFixed(1) + suffix;
  }
  return formatZarCents(cents);
}

/* Mzansi Civic Atlas */

export function filterAllocations(...args) {
  const { filters, snapshotArg } = splitFilters(args);
  const domains = resolveDomains(snapshotArg);
  let results = [...domains.civic_atlas.treasury_allocations];
  if (filters.department) results = results.filter((a) => includesCi(a.department, filters.department));
  if (filters.province) results = results.filter((a) => equalsCi(a.province, filters.province));
  if (filters.status) results = results.filter((a) => equalsCi(a.status, filters.status));
  const minAmount = filters.minAmount ?? filters.minAmountCents;
  const maxAmount = filters.maxAmount ?? filters.maxAmountCents;
  if (minAmount != null) results = results.filter((a) => a.amount_cents >= minAmount);
  if (maxAmount != null) results = results.filter((a) => a.amount_cents <= maxAmount);
  if (filters.query) {
    results = results.filter((a) =>
      [a.id, a.department, a.programme, a.province, a.municipality].some((v) => includesCi(v, filters.query)));
  }
  return results;
}

export function filterBills(...args) {
  const { filters, snapshotArg } = splitFilters(args);
  const domains = resolveDomains(snapshotArg);
  let results = [...domains.civic_atlas.parliament_bills];
  if (filters.status) results = results.filter((b) => includesCi(b.status, filters.status));
  if (filters.committee) results = results.filter((b) => includesCi(b.portfolio_committee, filters.committee));
  if (filters.query) {
    results = results.filter((b) =>
      [b.id, b.title, b.summary, b.portfolio_committee].some((v) => includesCi(v, filters.query)));
  }
  return results;
}

export function filterMunicipalBudgets(...args) {
  const { filters, snapshotArg } = splitFilters(args);
  const domains = resolveDomains(snapshotArg);
  let results = [...domains.civic_atlas.municipal_budgets];
  if (filters.province) results = results.filter((m) => equalsCi(m.province, filters.province));
  const audit = filters.auditOpinion ?? filters.audit_opinion;
  if (audit) results = results.filter((m) => equalsCi(m.audit_opinion, audit));
  const minRevenue = filters.minRevenue ?? filters.minRevenueCents;
  if (minRevenue != null) results = results.filter((m) => m.total_revenue_cents >= minRevenue);
  if (filters.query) {
    results = results.filter((m) =>
      [m.id, m.municipality, m.province].some((v) => includesCi(v, filters.query)));
  }
  return results;
}

/* SafeCorridor */

export function corridorRisk(corridor) {
  const raw = (100 - corridor.safety_score) * 0.6
    + (100 - corridor.street_lighting_coverage_pct) * 0.2
    + (corridor.incidents_2025 / corridor.length_km) * 10;
  const riskScore = Math.max(0, Math.min(100, Math.round(raw)));
  const riskBand = riskScore >= 60 ? "high" : riskScore >= 35 ? "medium" : "low";
  return { risk_score: riskScore, risk_band: riskBand };
}

export function getCorridorRiskRanking(...args) {
  const snapshotArg = args.find(isSnapshot) || null;
  const domains = resolveDomains(snapshotArg);
  return domains.safe_corridor.corridors
    .map((c) => ({ ...c, ...corridorRisk(c) }))
    .sort((a, b) => b.risk_score - a.risk_score || a.name.localeCompare(b.name));
}

export function getCorridorsByProvince(...args) {
  const snapshotArg = args.find(isSnapshot) || null;
  const province = args.find((a) => typeof a === "string") || "";
  const domains = resolveDomains(snapshotArg);
  if (!province) return [...domains.safe_corridor.corridors];
  return domains.safe_corridor.corridors.filter((c) => equalsCi(c.province, province));
}

export function getActiveWeatherAlerts(...args) {
  const snapshotArg = args.find(isSnapshot) || null;
  const explicit = args.find((a) => a instanceof Date || typeof a === "string" || typeof a === "number");
  const domains = resolveDomains(snapshotArg);
  const reference = explicit ?? snapshotArg?.generated ?? seededSnapshot?.generated ?? new Date();
  const at = new Date(reference);
  return domains.safe_corridor.weather_alerts.filter((a) => new Date(a.expires) > at);
}

export function getWeatherAlertsForCorridor(corridorId, ...rest) {
  const snapshotArg = rest.find(isSnapshot) || (isSnapshot(corridorId) ? corridorId : null);
  const id = typeof corridorId === "string" ? corridorId : rest.find((a) => typeof a === "string");
  const domains = resolveDomains(snapshotArg);
  return domains.safe_corridor.weather_alerts.filter((a) => a.corridor_id === id);
}

// GeoJSON FeatureCollection for openmap_rs / pc_poi_map consumers.
export function buildCorridorFeatureCollection(...args) {
  const ranked = getCorridorRiskRanking(...args);
  return {
    type: "FeatureCollection",
    features: ranked.map((c) => ({
      type: "Feature",
      id: c.id,
      geometry: c.geometry,
      properties: {
        id: c.id, name: c.name, province: c.province,
        safety_score: c.safety_score,
        street_lighting_coverage_pct: c.street_lighting_coverage_pct,
        risk_score: c.risk_score, risk_band: c.risk_band,
      },
    })),
  };
}

/* SiliconIndex */

export function filterSiliconBenchmarks(...args) {
  const { filters, snapshotArg } = splitFilters(args);
  const domains = resolveDomains(snapshotArg);
  let results = [...domains.silicon_index.benchmarks];
  if (filters.category) results = results.filter((b) => equalsCi(b.category, filters.category));
  const maxRank = filters.minRankGlobal ?? filters.maxRankGlobal;
  if (maxRank != null) results = results.filter((b) => b.rank_global <= maxRank);
  if (filters.query) {
    results = results.filter((b) =>
      [b.id, b.category, b.metric, b.source, b.notes].some((v) => includesCi(v, filters.query)));
  }
  return results;
}

export function getSiliconSummary(...args) {
  const snapshotArg = args.find(isSnapshot) || null;
  const domains = resolveDomains(snapshotArg);
  const byCategory = {};
  for (const benchmark of domains.silicon_index.benchmarks) {
    (byCategory[benchmark.category] ||= []).push(benchmark);
  }
  return byCategory;
}

/* Consortia (fed by pc_corp_intel and pc_geo_intel) */

// Supports ("query", filters), ({query, ...filters}) and (snapshot, ...) forms.
export function searchConsortia(...args) {
  let snapshotArg = null;
  let query = "";
  let filters = {};
  const rest = [];
  for (const arg of args) {
    if (isSnapshot(arg)) snapshotArg = arg;
    else rest.push(arg);
  }
  if (typeof rest[0] === "string") {
    query = rest[0];
    filters = rest[1] || {};
  } else if (rest[0] && typeof rest[0] === "object") {
    filters = rest[0];
    query = filters.query || filters.q || "";
  }
  const domains = resolveDomains(snapshotArg);
  let results = [...domains.consortia.organisations];
  if (query) {
    results = results.filter((o) =>
      [o.id, o.name, o.sector, o.headquarters, o.type].some((v) => includesCi(v, query))
      || (o.members || []).some((m) => includesCi(m, query))
      || (o.focus_areas || []).some((f) => includesCi(f, query)));
  }
  if (filters.type) results = results.filter((o) => equalsCi(o.type, filters.type));
  if (filters.sector) results = results.filter((o) => equalsCi(o.sector, filters.sector));
  const minInvestment = filters.minInvestment ?? filters.minInvestmentCents;
  if (minInvestment != null) results = results.filter((o) => o.total_committed_investment_cents >= minInvestment);
  return results;
}

export function getConsortiumById(...args) {
  const snapshotArg = args.find(isSnapshot) || null;
  const id = args.find((a) => typeof a === "string");
  const domains = resolveDomains(snapshotArg);
  return domains.consortia.organisations.find((o) => o.id === id);
}

/* Facet helpers for filter dropdowns */

function uniqueSorted(values) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

export function getAllProvinces(...args) {
  const domains = resolveDomains(args.find(isSnapshot) || null);
  return uniqueSorted([
    ...domains.civic_atlas.treasury_allocations.map((a) => a.province),
    ...domains.civic_atlas.municipal_budgets.map((m) => m.province),
    ...domains.safe_corridor.corridors.map((c) => c.province),
  ]);
}

export function getAllDepartments(...args) {
  const domains = resolveDomains(args.find(isSnapshot) || null);
  return uniqueSorted(domains.civic_atlas.treasury_allocations.map((a) => a.department));
}

export function getAllCommittees(...args) {
  const domains = resolveDomains(args.find(isSnapshot) || null);
  return uniqueSorted(domains.civic_atlas.parliament_bills.map((b) => b.portfolio_committee));
}

export function getAllCategories(...args) {
  const domains = resolveDomains(args.find(isSnapshot) || null);
  return uniqueSorted(domains.silicon_index.benchmarks.map((b) => b.category));
}

export function getAllConsortiumTypes(...args) {
  const domains = resolveDomains(args.find(isSnapshot) || null);
  return uniqueSorted(domains.consortia.organisations.map((o) => o.type));
}

export function getAllConsortiumSectors(...args) {
  const domains = resolveDomains(args.find(isSnapshot) || null);
  return uniqueSorted(domains.consortia.organisations.map((o) => o.sector));
}
