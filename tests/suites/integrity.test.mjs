import { test, describe, before } from "node:test";
import assert from "node:assert/strict";

let snapshot;

before(async () => {
  const raw = await import("node:fs/promises").then(fs => fs.readFile("./data/civic_snapshot.json", "utf8"));
  snapshot = JSON.parse(raw);
});

describe("Data Integrity", () => {
  test("no duplicate IDs within each domain", () => {
    const checkUnique = (arr, field = "id") => {
      const ids = arr.map(x => x[field]);
      const unique = [...new Set(ids)];
      assert.strictEqual(ids.length, unique.length, `Duplicate ${field} found`);
    };

    checkUnique(snapshot.domains.civic_atlas.treasury_allocations);
    checkUnique(snapshot.domains.civic_atlas.parliament_bills);
    checkUnique(snapshot.domains.civic_atlas.municipal_budgets);
    checkUnique(snapshot.domains.safe_corridor.corridors);
    checkUnique(snapshot.domains.safe_corridor.weather_alerts);
    checkUnique(snapshot.domains.silicon_index.benchmarks);
    checkUnique(snapshot.domains.consortia.organisations);
  });

  test("corridor IDs referenced in weather alerts exist", () => {
    const corridorIds = new Set(snapshot.domains.safe_corridor.corridors.map(c => c.id));
    snapshot.domains.safe_corridor.weather_alerts.forEach(a => {
      assert.ok(corridorIds.has(a.corridor_id), `Weather alert references unknown corridor: ${a.corridor_id}`);
    });
  });

  test("all dates are valid ISO strings", () => {
    const checkDate = (str) => {
      const d = new Date(str);
      assert.ok(!isNaN(d.getTime()), `Invalid date: ${str}`);
    };

    snapshot.domains.civic_atlas.parliament_bills.forEach(b => checkDate(b.introduced_date));
    snapshot.domains.safe_corridor.weather_alerts.forEach(a => {
      checkDate(a.issued);
      checkDate(a.expires);
    });
  });

  test("financial years follow YYYY/YY format", () => {
    const fyRegex = /^\d{4}\/\d{2}$/;
    [...snapshot.domains.civic_atlas.treasury_allocations,
     ...snapshot.domains.civic_atlas.municipal_budgets].forEach(item => {
      assert.ok(fyRegex.test(item.financial_year), `Invalid FY format: ${item.financial_year}`);
    });
  });
});