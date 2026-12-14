import { test, describe, before } from "node:test";
import assert from "node:assert/strict";
import * as engine from "../../src/civicEngine.mjs";

let snapshot;

before(async () => {
  const raw = await import("node:fs/promises").then(fs => fs.readFile("./data/civic_snapshot.json", "utf8"));
  snapshot = JSON.parse(raw);
  engine.seedData(snapshot);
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

    const allValues = [
      ...allocations.map(a => a.amount_cents),
      ...budgets.flatMap(b => [
        b.total_revenue_cents,
        b.total_expenditure_cents,
        b.capital_budget_cents,
        b.operating_budget_cents
      ])
    ];

    allValues.forEach(val => {
      assert.ok(Number.isInteger(val), `${val} is integer`);
      assert.ok(val >= 0, `${val} is non-negative`);
    });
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