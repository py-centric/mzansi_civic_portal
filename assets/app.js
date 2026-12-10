/* Mzansi Civic and Public Intelligence SPA.
 * Zero CDN, zero database: data comes from data/civic_snapshot.json via
 * the pure engine in src/civicEngine.mjs. Charts are inline SVG strings.
 */
import {
  ensureInitialized, getSnapshot, formatZarCents, formatZarCentsCompact,
  filterAllocations, filterBills, filterMunicipalBudgets,
  getCorridorRiskRanking, getCorridorsByProvince, getActiveWeatherAlerts,
  filterSiliconBenchmarks, searchConsortia,
  getAllProvinces, getAllDepartments, getAllCategories,
  getAllConsortiumTypes, getAllConsortiumSectors,
} from "../src/civicEngine.mjs";

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const short = (v, n) => { const s = String(v ?? ""); return s.length > n ? s.slice(0, n - 1) + "..." : s; };
const unique = (vals) => [...new Set(vals.filter(Boolean))].sort((a, b) => a.localeCompare(b));

function setStatus(msg) { $("app-status").textContent = msg; }

function fillOptions(select, values, allLabel) {
  select.innerHTML = "";
  const all = document.createElement("option");
  all.value = ""; all.textContent = allLabel;
  select.appendChild(all);
  for (const v of values) {
    const opt = document.createElement("option");
    opt.value = v; opt.textContent = v;
    select.appendChild(opt);
  }
}

function rowsHtml(items, cellsFn, colspan, emptyMsg) {
  if (!items.length) return `<tr><td class="empty-cell" colspan="${colspan}">${esc(emptyMsg)}</td></tr>`;
  return items.map((item, i) => "<tr>" + cellsFn(item, i).join("") + "</tr>").join("");
}
const th = (v, cls = "") => `<td${cls ? ` class="${cls}"` : ""}>${esc(v)}</td>`;

/* Inline SVG bar chart. items: {label, value, display, accent?} */
function barChart(items, ariaLabel, maxValue) {
  if (!items.length) return "<p>No data for current filters.</p>";
  const labelW = 190, valW = 110, barH = 20, gap = 9, top = 12;
  const width = 640, chartW = width - labelW - valW;
  const height = top * 2 + items.length * (barH + gap);
  const max = maxValue ?? Math.max(...items.map((i) => i.value), 1);
  const bars = items.map((item, i) => {
    const y = top + i * (barH + gap);
    const w = Math.max(2, (item.value / max) * chartW);
    const cls = item.accent ? "chart-bar-accent" : "chart-bar";
    return `<text x="${labelW - 8}" y="${y + 14}" text-anchor="end">${esc(short(item.label, 30))}</text>`
      + `<rect class="${cls}" x="${labelW}" y="${y}" width="${w.toFixed(1)}" height="${barH}" rx="3"><title>${esc(item.label)}: ${esc(item.display)}</title></rect>`
      + `<text x="${labelW + w + 8}" y="${y + 14}">${esc(item.display)}</text>`;
  }).join("");
  return `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(ariaLabel)}"><title>${esc(ariaLabel)}</title>${bars}</svg>`;
}

/* Schematic plot of GeoJSON corridor lines (lng/lat projected to viewBox). */
function corridorMap(corridors, ariaLabel) {
  if (!corridors.length) return "<p>No corridor geometry for current filters.</p>";
  const pts = corridors.flatMap((c) => c.geometry?.coordinates || []);
  if (!pts.length) return "<p>No corridor geometry in snapshot.</p>";
  const lngs = pts.map((p) => p[0]), lats = pts.map((p) => p[1]);
  const minX = Math.min(...lngs), maxX = Math.max(...lngs);
  const minY = Math.min(...lats), maxY = Math.max(...lats);
  const W = 640, H = 300, pad = 24;
  const px = (lng) => pad + ((lng - minX) / ((maxX - minX) || 1)) * (W - pad * 2);
  const py = (lat) => H - pad - ((lat - minY) / ((maxY - minY) || 1)) * (H - pad * 2);
  const lines = corridors.map((c) => {
    const coords = (c.geometry?.coordinates || []).map(([lng, lat]) => `${px(lng).toFixed(1)},${py(lat).toFixed(1)}`).join(" ");
    const ends = (c.geometry?.coordinates || []).map(([lng, lat]) =>
      `<circle class="chart-point" cx="${px(lng).toFixed(1)}" cy="${py(lat).toFixed(1)}" r="4"><title>${esc(c.name)} (${esc(c.province)})</title></circle>`).join("");
    return `<polyline class="chart-line" points="${coords}">${""}</polyline>${ends}`;
  }).join("");
  return `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ariaLabel)}"><title>${esc(ariaLabel)}</title>${lines}`
    + `<text x="${pad}" y="${H - 6}">West</text><text x="${W - pad}" y="${H - 6}" text-anchor="end">East</text></svg>`;
}

/* Theme */

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll("[data-theme-value]").forEach((btn) => {
    const active = btn.dataset.themeValue === theme;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  try { localStorage.setItem("mzansi-civic-theme", theme); } catch { /* private mode */ }
}
document.querySelectorAll("[data-theme-value]").forEach((btn) => {
  btn.addEventListener("click", () => applyTheme(btn.dataset.themeValue));
});
let savedTheme = "light";
try { savedTheme = localStorage.getItem("mzansi-civic-theme") || "light"; } catch { /* ignore */ }
applyTheme(["light", "dark", "high-contrast"].includes(savedTheme) ? savedTheme : "light");

/* View navigation */

function showView(name) {
  document.querySelectorAll("[data-view-panel]").forEach((p) => { p.hidden = p.dataset.viewPanel !== name; });
  document.querySelectorAll("[data-view]").forEach((b) => {
    const active = b.dataset.view === name;
    b.classList.toggle("active", active);
    if (active) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
}
document.querySelectorAll("[data-view]").forEach((btn) => {
  btn.addEventListener("click", () => showView(btn.dataset.view));
});

/* Atlas view */

function renderAtlas() {
  const allocFilters = {
    department: $("alloc-department").value, province: $("alloc-province").value,
    status: $("alloc-status").value, query: $("alloc-search").value.trim(),
  };
  const allocs = filterAllocations(allocFilters);
  $("allocations-body").innerHTML = rowsHtml(allocs, (a) => [
    th(a.id), th(a.department), th(a.programme), th(a.province || "-"),
    th(formatZarCents(a.amount_cents), "num"), th(a.status),
  ], 6, "No Treasury allocations match the current filters.");

  const allAllocs = filterAllocations();
  $("atlas-stat-total").textContent = formatZarCentsCompact(allAllocs.reduce((s, a) => s + a.amount_cents, 0));
  $("atlas-stat-allocations").textContent = `${allocs.length} of ${allAllocs.length}`;
  $("atlas-stat-bills").textContent = filterBills().length;
  $("atlas-stat-municipalities").textContent = filterMunicipalBudgets().length;

  const byDept = new Map();
  for (const a of allocs) byDept.set(a.department, (byDept.get(a.department) || 0) + a.amount_cents);
  $("atlas-chart").innerHTML = barChart(
    [...byDept.entries()].map(([k, v]) => ({ label: k, value: v, display: formatZarCentsCompact(v) })),
    "Treasury allocations by department, in rand");

  const budgets = filterMunicipalBudgets({
    province: $("municipal-province").value, auditOpinion: $("municipal-audit").value,
  });
  $("municipal-body").innerHTML = rowsHtml(budgets, (m) => [
    th(m.municipality), th(m.province), th(formatZarCents(m.total_revenue_cents), "num"),
    th(formatZarCents(m.total_expenditure_cents), "num"), th(formatZarCents(m.capital_budget_cents), "num"),
    th(m.audit_opinion),
  ], 6, "No municipal budgets match the current filters.");

  const bills = filterBills({ query: $("bills-search").value.trim(), status: $("bill-status").value });
  $("bills-body").innerHTML = rowsHtml(bills, (b) => [
    th(b.id), th(b.title), th(b.status), th(b.portfolio_committee), th(b.introduced_date),
  ], 5, "No bills match the current filters. Try clearing the search text.");
  setStatus(`Atlas: showing ${allocs.length} allocations, ${budgets.length} municipal budgets and ${bills.length} bills.`);
}

/* SafeCorridor view */

function renderCorridors() {
  const province = $("corridor-province").value;
  const query = $("corridor-search").value.trim().toLowerCase();
  let ranking = getCorridorRiskRanking();
  if (province) {
    const inProvince = new Set(getCorridorsByProvince(province).map((c) => c.id));
    ranking = ranking.filter((c) => inProvince.has(c.id));
  }
  if (query) ranking = ranking.filter((c) => (c.name + " " + c.province).toLowerCase().includes(query));

  $("corridor-body").innerHTML = rowsHtml(ranking, (c, i) => [
    th(i + 1, "num"), th(c.name), th(c.province), th(c.safety_score, "num"),
    th(c.street_lighting_coverage_pct + "%", "num"), th(c.incidents_2025, "num"),
    `<td class="num"><span class="badge badge-${esc(c.risk_band)}" title="Risk band ${esc(c.risk_band)}">${esc(c.risk_score)}</span></td>`,
  ], 7, "No corridors match the current filters.");
  $("corridor-chart").innerHTML = barChart(
    ranking.map((c) => ({ label: c.name, value: c.street_lighting_coverage_pct, display: c.street_lighting_coverage_pct + "%" })),
    "Street-lighting coverage percentage by corridor", 100);
  $("corridor-map").innerHTML = corridorMap(
    ranking.length ? ranking : getCorridorRiskRanking(), "Schematic map of corridor GeoJSON lines");

  const all = getCorridorRiskRanking();
  const alerts = getActiveWeatherAlerts();
  $("corridor-stat-count").textContent = ranking.length;
  $("corridor-stat-highest").textContent = all[0] ? short(all[0].name, 34) : "-";
  $("corridor-stat-alerts").textContent = alerts.length;
  $("corridor-stat-safety").textContent = Math.round(all.reduce((s, c) => s + c.safety_score, 0) / (all.length || 1));

  $("weather-list").innerHTML = alerts.length ? alerts.map((a) => `
    <li class="alert-item severity-${esc(String(a.severity).toLowerCase())}">
      <h4>${esc(a.alert_type)} - ${esc(a.severity)} severity</h4>
      <p>${esc(a.description)}</p>
      <p>Corridor: ${esc(a.corridor_id)} | Issued ${esc(a.issued)} | Expires ${esc(a.expires)}</p>
    </li>`).join("")
    : `<li class="alert-item"><h4>No active alerts</h4><p>No weather alerts are active at the snapshot time.</p></li>`;
  setStatus(`SafeCorridor: ${ranking.length} corridors ranked, ${alerts.length} active weather alerts at snapshot time.`);
}

/* SiliconIndex view */

function renderSilicon() {
  const items = filterSiliconBenchmarks({
    category: $("silicon-category").value, query: $("silicon-search").value.trim(),
  });
  $("silicon-chart").innerHTML = barChart(
    items.map((b) => ({ label: b.metric, value: b.rank_global, display: "#" + b.rank_global, accent: true })),
    "Global rank by benchmark, lower is better");
  $("silicon-grid").innerHTML = items.length ? items.map((b) => `
    <article class="card">
      <span class="eyebrow">${esc(b.category)}</span>
      <h3>${esc(b.metric)}</h3>
      <p class="card-value">${esc(b.unit === "ZAR cents" ? formatZarCents(b.value) : `${b.value} ${b.unit}`)}</p>
      <p>Rank Africa #${esc(b.rank_africa)} | Global #${esc(b.rank_global)} | ${esc(b.year)}</p>
      <p>Source: ${esc(b.source)}. ${esc(b.notes)}</p>
    </article>`).join("")
    : `<p>No benchmarks match the current filters.</p>`;
  setStatus(`SiliconIndex: showing ${items.length} benchmarks.`);
}

/* Consortia view */

function renderConsortia() {
  const items = searchConsortia($("consortium-search").value.trim(), {
    type: $("consortium-type").value, sector: $("consortium-sector").value,
  });
  $("consortium-chart").innerHTML = barChart(
    items.map((o) => ({ label: o.name, value: o.total_committed_investment_cents, display: formatZarCentsCompact(o.total_committed_investment_cents) })),
    "Committed investment in cents by consortium");
  $("consortium-list").innerHTML = items.length ? items.map((o) => `
    <article class="card">
      <span class="eyebrow">${esc(o.type)}</span>
      <h3>${esc(o.name)}</h3>
      <p>${esc(o.sector)} | Founded ${esc(o.founded)} | ${esc(o.headquarters)}</p>
      <p class="card-value" title="${esc(formatZarCents(o.total_committed_investment_cents))}">${esc(formatZarCentsCompact(o.total_committed_investment_cents))} committed</p>
      <p>Focus: ${esc((o.focus_areas || []).join(", "))}</p>
      <p>${esc((o.members || []).length)} members. GeoJSON: [${esc((o.geo?.coordinates || []).join(", "))}]</p>
    </article>`).join("")
    : `<p>No consortia match the current filters.</p>`;
  setStatus(`Consortia: showing ${items.length} organisations.`);
}

/* Init */

async function init() {
  try {
    const snapshot = await ensureInitialized("./data/civic_snapshot.json");
    fillOptions($("alloc-department"), getAllDepartments(), "All departments");
    fillOptions($("alloc-province"), getAllProvinces(), "All provinces");
    fillOptions($("alloc-status"), unique(filterAllocations().map((a) => a.status)), "All statuses");
    fillOptions($("municipal-province"), unique(filterMunicipalBudgets().map((m) => m.province)), "All provinces");
    fillOptions($("bill-status"), unique(filterBills().map((b) => b.status)), "All statuses");
    fillOptions($("corridor-province"), unique(getCorridorRiskRanking().map((c) => c.province)), "All provinces");
    fillOptions($("silicon-category"), getAllCategories(), "All categories");
    fillOptions($("consortium-type"), getAllConsortiumTypes(), "All types");
    fillOptions($("consortium-sector"), getAllConsortiumSectors(), "All sectors");
    $("snapshot-meta").textContent =
      `Snapshot version ${snapshot.version} generated ${snapshot.generated}. Currency unit: integer ZAR cents.`;
    renderAtlas(); renderCorridors(); renderSilicon(); renderConsortia();
    showView("atlas");
  } catch (err) {
    setStatus(`Could not load the civic snapshot (${err.message}). Serve this folder over HTTP, not file://.`);
  }
}

for (const id of ["alloc-department", "alloc-province", "alloc-status", "municipal-province", "municipal-audit", "bill-status"]) {
  $(id)?.addEventListener("change", renderAtlas);
}
for (const id of ["alloc-search", "bills-search"]) {
  $(id)?.addEventListener("input", renderAtlas);
}
$("corridor-province")?.addEventListener("change", renderCorridors);
$("corridor-search")?.addEventListener("input", renderCorridors);
$("silicon-category")?.addEventListener("change", renderSilicon);
$("silicon-search")?.addEventListener("input", renderSilicon);
$("consortium-type")?.addEventListener("change", renderConsortia);
$("consortium-sector")?.addEventListener("change", renderConsortia);
$("consortium-search")?.addEventListener("input", renderConsortia);
$("atlas-filters")?.addEventListener("submit", (e) => e.preventDefault());

init();
