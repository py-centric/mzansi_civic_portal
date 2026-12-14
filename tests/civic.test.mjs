// Main test entry point - runs all test suites
import "./suites/atlas.test.mjs";
import "./suites/corridor.test.mjs";
import "./suites/silicon.test.mjs";
import "./suites/consortia.test.mjs";
import "./suites/engine.test.mjs";
import "./suites/integrity.test.mjs";

import { test, describe, before } from "node:test";
import assert from "node:assert/strict";

let snapshot;

before(async () => {
  const raw = await import("node:fs/promises").then(fs => fs.readFile("./data/civic_snapshot.json", "utf8"));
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