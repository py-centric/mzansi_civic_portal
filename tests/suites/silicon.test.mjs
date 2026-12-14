import { test, describe, before } from "node:test";
import assert from "node:assert/strict";
import * as engine from "../../src/civicEngine.mjs";

let snapshot;

before(async () => {
  const raw = await import("node:fs/promises").then(fs => fs.readFile("./data/civic_snapshot.json", "utf8"));
  snapshot = JSON.parse(raw);
  engine.seedData(snapshot);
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