import { test, describe, before, after, mock } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const SNAPSHOT_PATH = path.resolve("./data/civic_snapshot.json");
let snapshot;

before(async () => {
  const raw = await fs.promises.readFile(SNAPSHOT_PATH, "utf8");
  snapshot = JSON.parse(raw);
});

describe("Civic Snapshot Structure", () => {
  test("has version and generated fields", () => {
    assert.ok(snapshot.version, "version exists");
    assert.ok(snapshot.generated, "generated timestamp exists");
    assert.ok(snapshot.domains, "domains object exists");
  });

  test("contains all four required domains", () => {
    const domains = snapshot.domains;
    assert.ok(domains.civic_atlas, "civic_atlas domain exists");
    assert.ok(domains.safe_corridor, "safe_corridor domain exists");
    assert.ok(domains.silicon_index, "silicon_index domain exists");
    assert.ok(domains.consortia, "consortia domain exists");
  });
});

describe("Civic Atlas Domain", () => {
  test("treasury_allocations array has required fields", () => {
    const allocations = snapshot.domains.civic_atlas.treasury_allocations;
    assert.ok(Array.isArray(allocations), "is array");
    assert.ok(allocations.length > 0, "has allocations");

    allocations.forEach(a => {
      assert.ok(a.id, "has id");
      assert.ok(a.department, "has department");
      assert.ok(a.programme, "has programme");
      assert.ok(a.financial_year, "has financial_year");
      assert.ok(typeof a.amount_cents === "number", "amount_cents is number");
      assert.ok(a.amount_cents > 0, "amount_cents positive");
      assert.ok(a.province, "has province");
      assert.ok(a.status, "has status");
    });
  });

  test("parliament_bills array has required fields", () => {
    const bills = snapshot.domains.civic_atlas.parliament_bills;
    assert.ok(Array.isArray(bills), "is array");
    assert.ok(bills.length > 0, "has bills");

    bills.forEach(b => {
      assert.ok(b.id, "has id");
      assert.ok(b.title, "has title");
      assert.ok(b.status, "has status");
      assert.ok(b.introduced_date, "has introduced_date");
      assert.ok(b.portfolio_committee, "has portfolio_committee");
      assert.ok(b.summary, "has summary");
    });
  });

  test("municipal_budgets array has required fields", () => {
    const budgets = snapshot.domains.civic_atlas.municipal_budgets;
    assert.ok(Array.isArray(budgets), "is array");
    assert.ok(budgets.length > 0, "has budgets");

    budgets.forEach(m => {
      assert.ok(m.id, "has id");
      assert.ok(m.municipality, "has municipality");
      assert.ok(m.province, "has province");
      assert.ok(m.financial_year, "has financial_year");
      assert.ok(typeof m.total_revenue_cents === "number", "total_revenue_cents is number");
      assert.ok(typeof m.total_expenditure_cents === "number", "total_expenditure_cents is number");
      assert.ok(typeof m.capital_budget_cents === "number", "capital_budget_cents is number");
      assert.ok(typeof m.operating_budget_cents === "number", "operating_budget_cents is number");
      assert.ok(m.audit_opinion, "has audit_opinion");
      assert.ok(Array.isArray(m.key_priorities), "key_priorities is array");
    });
  });

  test("all monetary values are integer ZAR cents", () => {
    const allocations = snapshot.domains.civic_atlas.treasury_allocations;
    const budgets = snapshot.domains.civic_atlas.municipal_budgets;

    [...allocations, ...budgets.flatMap(b => [
      b.total_revenue_cents,
      b.total_expenditure_cents,
      b.capital_budget_cents,
      b.operating_budget_cents
    ])].forEach(val => {
      assert.ok(Number.isInteger(val), `${val} is integer`);
      assert.ok(val >= 0, `${val} is non-negative`);
    });
  });
});

describe("SafeCorridor Domain", () => {
  test("corridors array has required fields and GeoJSON geometry", () => {
    const corridors = snapshot.domains.safe_corridor.corridors;
    assert.ok(Array.isArray(corridors), "is array");
    assert.ok(corridors.length > 0, "has corridors");

    corridors.forEach(c => {
      assert.ok(c.id, "has id");
      assert.ok(c.name, "has name");
      assert.ok(c.province, "has province");
      assert.ok(typeof c.length_km === "number", "length_km is number");
      assert.ok(typeof c.safety_score === "number", "safety_score is number");
      assert.ok(c.safety_score >= 0 && c.safety_score <= 100, "safety_score in range");
      assert.ok(typeof c.street_lighting_coverage_pct === "number", "street_lighting_coverage_pct is number");
      assert.ok(typeof c.cctv_coverage_pct === "number", "cctv_coverage_pct is number");
      assert.ok(typeof c.emergency_response_time_min === "number", "emergency_response_time_min is number");
      assert.ok(typeof c.incidents_2025 === "number", "incidents_2025 is number");
      assert.ok(c.geometry, "has geometry");
      assert.strictEqual(c.geometry.type, "LineString", "geometry is LineString");
      assert.ok(Array.isArray(c.geometry.coordinates), "coordinates is array");
      assert.ok(c.geometry.coordinates.length >= 2, "has at least 2 coordinates");
      c.geometry.coordinates.forEach(coord => {
        assert.ok(Array.isArray(coord) && coord.length === 2, "coord is [lon, lat]");
        assert.ok(typeof coord[0] === "number" && typeof coord[1] === "number", "coord values are numbers");
      });
    });
  });

  test("weather_alerts array has required fields and GeoJSON geometry", () => {
    const alerts = snapshot.domains.safe_corridor.weather_alerts;
    assert.ok(Array.isArray(alerts), "is array");

    alerts.forEach(a => {
      assert.ok(a.id, "has id");
      assert.ok(a.corridor_id, "has corridor_id");
      assert.ok(a.alert_type, "has alert_type");
      assert.ok(a.severity, "has severity");
      assert.ok(a.issued, "has issued");
      assert.ok(a.expires, "has expires");
      assert.ok(a.description, "has description");
      assert.ok(a.geometry, "has geometry");
      assert.strictEqual(a.geometry.type, "Polygon", "geometry is Polygon");
      assert.ok(Array.isArray(a.geometry.coordinates), "coordinates is array");
      a.geometry.coordinates.forEach(ring => {
        ring.forEach(coord => {
          assert.ok(Array.isArray(coord) && coord.length === 2, "coord is [lon, lat]");
        });
      });
    });
  });
});

describe("SiliconIndex Domain", () => {
  test("benchmarks array has required fields", () => {
    const benchmarks = snapshot.domains.silicon_index.benchmarks;
    assert.ok(Array.isArray(benchmarks), "is array");
    assert.ok(benchmarks.length > 0, "has benchmarks");

    benchmarks.forEach(b => {
      assert.ok(b.id, "has id");
      assert.ok(b.category, "has category");
      assert.ok(b.metric, "has metric");
      assert.ok(b.value !== undefined, "has value");
      assert.ok(b.unit, "has unit");
      assert.ok(typeof b.rank_africa === "number", "rank_africa is number");
      assert.ok(typeof b.rank_global === "number", "rank_global is number");
      assert.ok(typeof b.year === "number", "year is number");
      assert.ok(b.source, "has source");
      assert.ok(b.notes, "has notes");
    });
  });

  test("ranks are positive integers", () => {
    const benchmarks = snapshot.domains.silicon_index.benchmarks;
    benchmarks.forEach(b => {
      assert.ok(b.rank_africa >= 1, "rank_africa >= 1");
      assert.ok(b.rank_global >= 1, "rank_global >= 1");
    });
  });
});

describe("Consortia Domain", () => {
  test("organisations array has required fields and GeoJSON point", () => {
    const orgs = snapshot.domains.consortia.organisations;
    assert.ok(Array.isArray(orgs), "is array");
    assert.ok(orgs.length > 0, "has organisations");

    orgs.forEach(o => {
      assert.ok(o.id, "has id");
      assert.ok(o.name, "has name");
      assert.ok(o.type, "has type");
      assert.ok(o.sector, "has sector");
      assert.ok(typeof o.founded === "number", "founded is number");
      assert.ok(Array.isArray(o.members) && o.members.length > 0, "has members");
      assert.ok(o.headquarters, "has headquarters");
      assert.ok(Array.isArray(o.focus_areas) && o.focus_areas.length > 0, "has focus_areas");
      assert.ok(typeof o.total_committed_investment_cents === "number", "investment is number");
      assert.ok(o.total_committed_investment_cents > 0, "investment positive");
      assert.ok(o.geo, "has geo");
      assert.strictEqual(o.geo.type, "Point", "geo is Point");
      assert.ok(Array.isArray(o.geo.coordinates) && o.geo.coordinates.length === 2, "coordinates is [lon, lat]");
    });
  });

  test("investment values are integer ZAR cents", () => {
    const orgs = snapshot.domains.consortia.organisations;
    orgs.forEach(o => {
      assert.ok(Number.isInteger(o.total_committed_investment_cents), "investment is integer cents");
    });
  });
});

describe("Engine Functions", () => {
  let engine;

  before(async () => {
    engine = await import("../src/civicEngine.mjs");
  });

  describe("formatZarCents", () => {
    test("formats positive cents correctly", () => {
      assert.strictEqual(engine.formatZarCents(123456789), "R1,234,567.89");
      assert.strictEqual(engine.formatZarCents(100), "R1.00");
      assert.strictEqual(engine.formatZarCents(0), "R0.00");
      assert.strictEqual(engine.formatZarCents(99), "R0.99");
    });

    test("formats negative cents correctly", () => {
      assert.strictEqual(engine.formatZarCents(-123456789), "-R1,234,567.89");
      assert.strictEqual(engine.formatZarCents(-100), "-R1.00");
    });

    test("handles large numbers with thousand separators", () => {
      assert.strictEqual(engine.formatZarCents(10000000000), "R100,000,000.00");
      assert.strictEqual(engine.formatZarCents(15750000000), "R157,500,000.00");
    });
  });

  describe("formatZarCentsCompact", () => {
    test("formats trillions", () => {
      assert.strictEqual(engine.formatZarCentsCompact(32000000000000), "R32.0T");
    });

    test("formats billions", () => {
      assert.strictEqual(engine.formatZarCentsCompact(8500000000000), "R8.5B");
    });

    test("formats millions", () => {
      assert.strictEqual(engine.formatZarCentsCompact(485000000000), "R485.0M");
    });

    test("formats thousands", () => {
      assert.strictEqual(engine.formatZarCentsCompact(1234567), "R1.2M");
    });

    test("formats small values as full", () => {
      assert.strictEqual(engine.formatZarCentsCompact(123456), "R1,234.56");
    });
  });

  describe("filterAllocations", () => {
    test("returns all allocations when no filters", () => {
      const result = engine.filterAllocations({});
      assert.ok(result.length > 0);
      assert.strictEqual(result.length, snapshot.domains.civic_atlas.treasury_allocations.length);
    });

    test("filters by department", () => {
      const result = engine.filterAllocations({ department: "Health" });
      result.forEach(a => assert.ok(a.department.includes("Health")));
    });

    test("filters by province", () => {
      const result = engine.filterAllocations({ province: "Gauteng" });
      result.forEach(a => assert.strictEqual(a.province, "Gauteng"));
    });

    test("filters by status", () => {
      const result = engine.filterAllocations({ status: "allocated" });
      result.forEach(a => assert.strictEqual(a.status, "allocated"));
    });

    test("filters by minAmount", () => {
      const result = engine.filterAllocations({ minAmount: 10000000000 });
      result.forEach(a => assert.ok(a.amount_cents >= 10000000000));
    });

    test("filters by maxAmount", () => {
      const result = engine.filterAllocations({ maxAmount: 10000000000 });
      result.forEach(a => assert.ok(a.amount_cents <= 10000000000));
    });
  });

  describe("filterBills", () => {
    test("returns all bills when no filters", () => {
      const result = engine.filterBills({});
      assert.strictEqual(result.length, snapshot.domains.civic_atlas.parliament_bills.length);
    });

    test("filters by status", () => {
      const result = engine.filterBills({ status: "Committee" });
      result.forEach(b => assert.ok(b.status.toLowerCase().includes("committee")));
    });

    test("filters by committee", () => {
      const result = engine.filterBills({ committee: "Water" });
      result.forEach(b => assert.ok(b.portfolio_committee.toLowerCase().includes("water")));
    });

    test("filters by query", () => {
      const result = engine.filterBills({ query: "electricity" });
      result.forEach(b => {
        const text = (b.title + " " + b.summary).toLowerCase();
        assert.ok(text.includes("electricity"));
      });
    });
  });

  describe("filterMunicipalBudgets", () => {
    test("returns all budgets when no filters", () => {
      const result = engine.filterMunicipalBudgets({});
      assert.strictEqual(result.length, snapshot.domains.civic_atlas.municipal_budgets.length);
    });

    test("filters by province", () => {
      const result = engine.filterMunicipalBudgets({ province: "Gauteng" });
      result.forEach(m => assert.strictEqual(m.province, "Gauteng"));
    });

    test("filters by audit opinion", () => {
      const result = engine.filterMunicipalBudgets({ auditOpinion: "Unqualified" });
      result.forEach(m => assert.strictEqual(m.audit_opinion, "Unqualified"));
    });

    test("filters by minRevenue", () => {
      const result = engine.filterMunicipalBudgets({ minRevenue: 500000000000 });
      result.forEach(m => assert.ok(m.total_revenue_cents >= 500000000000));
    });
  });

  describe("getCorridorRiskRanking", () => {
    test("returns corridors sorted by risk score descending", () => {
      const result = engine.getCorridorRiskRanking();
      assert.ok(result.length > 0);
      for (let i = 1; i < result.length; i++) {
        assert.ok(result[i - 1].risk_score >= result[i].risk_score);
      }
    });

    test("calculates risk_score for each corridor", () => {
      const result = engine.getCorridorRiskRanking();
      result.forEach(c => {
        assert.ok(typeof c.risk_score === "number");
        assert.ok(c.risk_score >= 0);
      });
    });
  });

  describe("getCorridorsByProvince", () => {
    test("returns corridors for given province", () => {
      const result = engine.getCorridorsByProvince("Gauteng");
      assert.ok(result.length > 0);
      result.forEach(c => assert.strictEqual(c.province, "Gauteng"));
    });

    test("returns empty array for unknown province", () => {
      const result = engine.getCorridorsByProvince("Unknown");
      assert.strictEqual(result.length, 0);
    });
  });

  describe("getActiveWeatherAlerts", () => {
    test("returns only non-expired alerts", () => {
      const result = engine.getActiveWeatherAlerts();
      const now = new Date();
      result.forEach(a => {
        assert.ok(new Date(a.expires) > now);
      });
    });
  });

  describe("getWeatherAlertsForCorridor", () => {
    test("returns alerts for specific corridor", () => {
      const result = engine.getWeatherAlertsForCorridor("SC-KZN-001");
      result.forEach(a => assert.strictEqual(a.corridor_id, "SC-KZN-001"));
    });
  });

  describe("filterSiliconBenchmarks", () => {
    test("returns all benchmarks when no filters", () => {
      const result = engine.filterSiliconBenchmarks({});
      assert.strictEqual(result.length, snapshot.domains.silicon_index.benchmarks.length);
    });

    test("filters by category", () => {
      const result = engine.filterSiliconBenchmarks({ category: "Sovereign Compute" });
      result.forEach(b => assert.strictEqual(b.category, "Sovereign Compute"));
    });

    test("filters by minRankGlobal", () => {
      const result = engine.filterSiliconBenchmarks({ minRankGlobal: 30 });
      result.forEach(b => assert.ok(b.rank_global <= 30));
    });
  });

  describe("getSiliconSummary", () => {
    test("groups benchmarks by category", () => {
      const summary = engine.getSiliconSummary();
      assert.ok(typeof summary === "object");
      assert.ok(Object.keys(summary).length > 0);
      Object.values(summary).forEach(arr => {
        assert.ok(Array.isArray(arr));
        arr.forEach(b => assert.ok(b.category));
      });
    });
  });

  describe("searchConsortia", () => {
    test("returns all consortia when no filters", () => {
      const result = engine.searchConsortia("", {});
      assert.strictEqual(result.length, snapshot.domains.consortia.organisations.length);
    });

    test("searches by name", () => {
      const result = engine.searchConsortia("SAREM", {});
      assert.ok(result.length > 0);
      result.forEach(o => assert.ok(o.name.toLowerCase().includes("sarem")));
    });

    test("searches by member", () => {
      const result = engine.searchConsortia("Eskom", {});
      assert.ok(result.length > 0);
      result.forEach(o => assert.ok(o.members.some(m => m.toLowerCase().includes("eskom"))));
    });

    test("searches by focus area", () => {
      const result = engine.searchConsortia("hydrogen", {});
      assert.ok(result.length > 0);
      result.forEach(o => assert.ok(o.focus_areas.some(f => f.toLowerCase().includes("hydrogen"))));
    });

    test("filters by type", () => {
      const result = engine.searchConsortia("", { type: "Public-Private Partnership" });
      result.forEach(o => assert.strictEqual(o.type, "Public-Private Partnership"));
    });

    test("filters by sector", () => {
      const result = engine.searchConsortia("", { sector: "Energy" });
      result.forEach(o => assert.strictEqual(o.sector, "Energy"));
    });

    test("filters by minInvestment", () => {
      const result = engine.searchConsortia("", { minInvestment: 20000000000000 });
      result.forEach(o => assert.ok(o.total_committed_investment_cents >= 20000000000000));
    });
  });

  describe("getConsortiumById", () => {
    test("returns consortium for valid ID", () => {
      const result = engine.getConsortiumById("CON-001");
      assert.ok(result);
      assert.strictEqual(result.id, "CON-001");
    });

    test("returns undefined for invalid ID", () => {
      const result = engine.getConsortiumById("INVALID");
      assert.strictEqual(result, undefined);
    });
  });

  describe("Helper functions", () => {
    test("getAllProvinces returns unique sorted provinces", () => {
      const provinces = engine.getAllProvinces();
      assert.ok(Array.isArray(provinces));
      assert.ok(provinces.length > 0);
      const unique = [...new Set(provinces)];
      assert.strictEqual(provinces.length, unique.length);
      assert.deepStrictEqual(provinces, [...provinces].sort());
    });

    test("getAllDepartments returns unique sorted departments", () => {
      const depts = engine.getAllDepartments();
      assert.ok(Array.isArray(depts));
      assert.ok(depts.length > 0);
      assert.deepStrictEqual(depts, [...depts].sort());
    });

    test("getAllCommittees returns unique sorted committees", () => {
      const committees = engine.getAllCommittees();
      assert.ok(Array.isArray(committees));
      assert.ok(committees.length > 0);
      assert.deepStrictEqual(committees, [...committees].sort());
    });

    test("getAllCategories returns unique sorted categories", () => {
      const cats = engine.getAllCategories();
      assert.ok(Array.isArray(cats));
      assert.ok(cats.length > 0);
      assert.deepStrictEqual(cats, [...cats].sort());
    });

    test("getAllConsortiumTypes returns unique sorted types", () => {
      const types = engine.getAllConsortiumTypes();
      assert.ok(Array.isArray(types));
      assert.ok(types.length > 0);
      assert.deepStrictEqual(types, [...types].sort());
    });

    test("getAllConsortiumSectors returns unique sorted sectors", () => {
      const sectors = engine.getAllConsortiumSectors();
      assert.ok(Array.isArray(sectors));
      assert.ok(sectors.length > 0);
      assert.deepStrictEqual(sectors, [...sectors].sort());
    });
  });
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