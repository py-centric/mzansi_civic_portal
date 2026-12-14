import { test, describe, before } from "node:test";
import assert from "node:assert/strict";
import * as engine from "../../src/civicEngine.mjs";

let snapshot;

before(async () => {
  const raw = await import("node:fs/promises").then(fs => fs.readFile("./data/civic_snapshot.json", "utf8"));
  snapshot = JSON.parse(raw);
  engine.seedData(snapshot);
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
  // 100 cents = R1, so thresholds are 1e14 (R1T), 1e11 (R1B), 1e8 (R1M), 1e5 (R1K) cents.
  test("formats hundreds of billions of rand", () => {
    assert.strictEqual(engine.formatZarCentsCompact(32000000000000), "R320.0B");
  });

  test("formats billions of rand", () => {
    assert.strictEqual(engine.formatZarCentsCompact(8500000000000), "R85.0B");
    assert.strictEqual(engine.formatZarCentsCompact(100000000000), "R1.0B");
  });

  test("formats millions of rand", () => {
    assert.strictEqual(engine.formatZarCentsCompact(150000000), "R1.5M");
  });

  test("formats thousands of rand", () => {
    assert.strictEqual(engine.formatZarCentsCompact(250000), "R2.5K");
    assert.strictEqual(engine.formatZarCentsCompact(1234567), "R12.3K");
  });

  test("formats small values as full rand", () => {
    assert.strictEqual(engine.formatZarCentsCompact(9999), "R99.99");
    assert.strictEqual(engine.formatZarCentsCompact(-150000000), "-R1.5M");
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