import { test, describe, before } from "node:test";
import assert from "node:assert/strict";
import * as engine from "../../src/civicEngine.mjs";

let snapshot;

before(async () => {
  const raw = await import("node:fs/promises").then(fs => fs.readFile("./data/civic_snapshot.json", "utf8"));
  snapshot = JSON.parse(raw);
  engine.seedData(snapshot);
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
    const hasFocusMatch = result.some(o => o.focus_areas.some(f => f.toLowerCase().includes("hydrogen")));
    assert.ok(hasFocusMatch, "At least one result matches hydrogen in focus_areas");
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