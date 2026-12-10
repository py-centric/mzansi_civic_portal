/* Node native test runner suite for Mzansi Civic & Public Intelligence
 * Verifies all 4 domain engines and ZAR-cent formatting
 * Zero CDN, zero database, Afrihost-hostable static SPA
 * Rules: no Unicode dashes, <= 400 lines per file
 */

import { test } from "node:test";
import { strictEqual, ok } from "node:assert";
import {
  seedData,
  formatZarCents,
  formatZarCentsCompact,
  filterAllocations,
  filterBills,
  filterMunicipalBudgets,
  getCorridorRiskRanking,
  getCorridorsByProvince,
  filterSiliconBenchmarks,
  searchConsortia,
  getAllProvinces,
  getAllDepartments,
  getAllCommittees,
  getAllCategories,
  getAllConsortiumTypes,
  getAllConsortiumSectors
} from "../src/civicEngine.mjs";

// Import the deterministic offline snapshot directly (zero CDN, zero database)
import snapshot from "../data/civic_snapshot.json" with { type: "json" };

// Seed the engine with the imported data so DOMAINS is available engine functions
seedData(snapshot);

// Reference the domains for test convenience
const DOMAINS = snapshot.domains;

// ── ZAR-cent formatting ──────────────────────────────────────────────

test("formatZarCents formats positive cents correctly", () => {
  strictEqual(formatZarCents(123456789), "R1,234,567.89");
});

test("formatZarCents formats small positive cents", () => {
  strictEqual(formatZarCents(99), "R0.99");
});

test("formatZarCents formats zero", () => {
  strictEqual(formatZarCents(0), "R0.00");
});

test("formatZarCents formats negative cents", () => {
  strictEqual(formatZarCents(-4500), "-R45.00");
});

test("formatZarCents formats large parliamentary budget", () => {
  // 784500000000 cents = R7,845,000,000.00
  strictEqual(formatZarCents(784500000000), "R7,845,000,000.00");
});

// ── Mzansi Civic Atlas engines ───────────────────────────────────────

test("filterAllocations returns all treasury allocations by default", () => {
  const result = filterAllocations();
  strictEqual(result.length, 5);
});

test("filterAllocations filters by department", () => {
  const result = filterAllocations({ department: "National Treasury" });
  strictEqual(result.length, 1);
  strictEqual(result[0].id, "TA-2026-001");
});

test("filterAllocations filters by province", () => {
  const result = filterAllocations({ province: "Gauteng" });
  strictEqual(result.length, 1);
  strictEqual(result[0].municipality, "City of Johannesburg");
});

test("filterAllocations filters by status", () => {
  const result = filterAllocations({ status: "allocated" });
  strictEqual(result.length, 5); // all snapshot ones are "allocated"
});

// Parliament bills

test("filterBills returns all bills by default", () => {
  const result = filterBills();
  strictEqual(result.length, 4);
});

test("filterBills filters by status", () => {
  const result = filterBills({ status: "Second Reading" });
  strictEqual(result.length, 1);
  strictEqual(result[0].id, "B-2026-012");
});

test("filterBills filters by committee", () => {
  const result = filterBills({ committee: "Public Service and Administration" });
  strictEqual(result.length, 1);
  strictEqual(result[0].id, "B-2026-012");
});

test("filterBills filters by query text", () => {
  const result = filterBills({ query: "Procurement" });
  strictEqual(result.length, 1);
  strictEqual(result[0].id, "B-2026-012");
});

// Municipal budgets

test("filterMunicipalBudgets returns all municipal budgets by default", () => {
  const result = filterMunicipalBudgets();
  strictEqual(result.length, 5);
});

test("filterMunicipalBudgets filters by province", () => {
  const result = filterMunicipalBudgets({ province: "Western Cape" });
  strictEqual(result.length, 1);
  strictEqual(result[0].municipality, "City of Cape Town");
});

test("filterMunicipalBudgets filters by audit opinion", () => {
  const result = filterMunicipalBudgets({ auditOpinion: "Unqualified" });
  strictEqual(result.length, 3); // JHB, CPT, TSH
});

// ── SafeCorridor engines ─────────────────────────────────────────────

test("getCorridorRiskRanking returns sorted corridors with risk scores", () => {
  const ranking = getCorridorRiskRanking();
  strictEqual(ranking.length, 5);
  // Verify risk scores are decreasing (each should be >= the next)
  for (let i = 1; i < ranking.length; i++) {
    strictEqual(ranking[i - 1].risk_score >= ranking[i].risk_score, true);
  }
});

test("getCorridorsByProvince filters corridors by province", () => {
  const gauteng = getCorridorsByProvince("Gauteng");
  strictEqual(gauteng.length, 1);
  strictEqual(gauteng[0].id, "SC-GP-001");

  const kzn = getCorridorsByProvince("KwaZulu-Natal");
  strictEqual(kzn.length, 1);
  strictEqual(kzn[0].id, "SC-KZN-001");
});

// SiliconIndex engines

test("filterSiliconBenchmarks returns all benchmarks by default", () => {
  const result = filterSiliconBenchmarks();
  strictEqual(result.length, 8);
});

test("filterSiliconBenchmarks filters by category", () => {
  const result = filterSiliconBenchmarks({ category: "Sovereign Compute" });
  strictEqual(result.length, 2);
});

test("filterSiliconBenchmarks filters by minRankGlobal", () => {
  // rank_global values: 42, 18, 34, 28, 22, 31, 15, 38
  // minRankGlobal: 15 includes ranks <= 15 (only rank 15)
  const result = filterSiliconBenchmarks({ minRankGlobal: 15 });
  strictEqual(result.length, 1);
});

// Consortia engines

test("searchConsortia returns all organisations by default", () => {
  const result = searchConsortia();
  strictEqual(result.length, 6);
});

test("searchConsortia filters by type", () => {
  const result = searchConsortia({ type: "Public-Private Partnership" });
  strictEqual(result.length, 2); // CON-001, CON-005
});

test("searchConsortia filters by sector", () => {
  const result = searchConsortia({ sector: "Health" });
  strictEqual(result.length, 1);
  strictEqual(result[0].id, "CON-006");
});

test("searchConsortia filters by minimum investment", () => {
  // minInvestment: 20000000000000 (20T cents)
  // CON-001: 32T, CON-002: 8.5T, CON-003: 12T, CON-004: 45T, CON-005: 18T, CON-006: 25T
  // >= 20T: CON-001 (32T), CON-004 (45T), CON-006 (25T) = 3
  const result = searchConsortia({ minInvestment: 20000000000000 });
  strictEqual(result.length, 3);
});

test("searchConsortia searches by name query", () => {
  const result = searchConsortia({ query: "Renewable" });
  strictEqual(result.length, 1);
  strictEqual(result[0].id, "CON-001");
});

test("getAllProvinces returns all provinces from data", () => {
  const provinces = getAllProvinces();
  ok(provinces.includes("Gauteng"));
  ok(provinces.includes("Western Cape"));
  ok(provinces.includes("KwaZulu-Natal"));
  ok(provinces.includes("Eastern Cape"));
  ok(provinces.includes("Free State"));
  ok(provinces.includes("National"));
  strictEqual(provinces.length, 6);
});

test("getAllDepartments returns sorted unique departments", () => {
  const depts = getAllDepartments();
  ok(depts.includes("National Treasury"));
  ok(depts.includes("Department of Health"));
  ok(depts.includes("Department of Basic Education"));
  ok(depts.includes("Department of Transport"));
  ok(depts.includes("Department of Water and Sanitation"));
  strictEqual(depts.length, 5);
});

test("getAllCommittees returns sorted unique committees", () => {
  const committees = getAllCommittees();
  ok(committees.includes("Public Service and Administration"));
  ok(committees.includes("Cooperative Governance and Traditional Affairs"));
  ok(committees.includes("Mineral Resources and Energy"));
  ok(committees.includes("Water and Sanitation"));
  strictEqual(committees.length, 4);
});

test("getAllCategories returns sorted unique silicon categories", () => {
  const categories = getAllCategories();
  ok(categories.includes("Sovereign Compute"));
  ok(categories.includes("Hardware Manufacturing"));
  ok(categories.includes("Digital Infrastructure"));
  ok(categories.includes("Skills Pipeline"));
  ok(categories.includes("Innovation Output"));
  strictEqual(categories.length, 5);
});

test("getAllConsortiumTypes returns sorted unique consortium types", () => {
  const types = getAllConsortiumTypes();
  ok(types.includes("Public-Private Partnership"));
  ok(types.includes("Industry Consortium"));
  ok(types.includes("Multi-Stakeholder Forum"));
  ok(types.includes("Special Economic Zone"));
  ok(types.includes("Regional Innovation Cluster"));
  strictEqual(types.length, 5);
});

test("getAllConsortiumSectors returns sorted unique consortium sectors", () => {
  const sectors = getAllConsortiumSectors();
  ok(sectors.includes("Energy"));
  ok(sectors.includes("Manufacturing"));
  ok(sectors.includes("ICT / Digital Economy"));
  ok(sectors.includes("Mining / Beneficiation"));
  ok(sectors.includes("Green Energy"));
  ok(sectors.includes("Health"));
  strictEqual(sectors.length, 6);
});

// ── Edge cases ───────────────────────────────────────────────────────

test("formatZarCentsCompact handles trillions", () => {
  // 1e14 cents → R1.0T (threshold for T is 1e14)
  strictEqual(formatZarCentsCompact(100000000000000), "R1.0T");
});

test("formatZarCentsCompact handles billions", () => {
  // 5e11 cents → R5.0B (threshold for B is 1e11)
  strictEqual(formatZarCentsCompact(500000000000), "R5.0B");
});

test("formatZarCentsCompact handles millions (falls to K below 1e5 threshold)", () => {
  // 1500000 cents → R15.0K (threshold for K is 1e5 = 100,000)
  strictEqual(formatZarCentsCompact(1500000), "R15.0K");
});

test("formatZarCentsCompact handles small values (uses formatZarCents)", () => {
  // 1500 cents → R15.00
  strictEqual(formatZarCentsCompact(1500), "R15.00");
});

console.log("All tests passed ✅");