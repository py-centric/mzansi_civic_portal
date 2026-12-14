import { test, describe, before } from "node:test";
import assert from "node:assert/strict";
import * as engine from "../../src/civicEngine.mjs";

let snapshot;

before(async () => {
  const raw = await import("node:fs/promises").then(fs => fs.readFile("./data/civic_snapshot.json", "utf8"));
  snapshot = JSON.parse(raw);
  engine.seedData(snapshot);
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
    // Deterministic: reference time is the snapshot generation time, not wall clock.
    const result = engine.getActiveWeatherAlerts();
    const reference = new Date(snapshot.generated);
    result.forEach(a => {
      assert.ok(new Date(a.expires) > reference);
    });
    assert.deepStrictEqual(result.map(a => a.id), ["WA-2026-001", "WA-2026-002"]);
  });
});

describe("getWeatherAlertsForCorridor", () => {
  test("returns alerts for specific corridor", () => {
    const result = engine.getWeatherAlertsForCorridor("SC-KZN-001");
    result.forEach(a => assert.strictEqual(a.corridor_id, "SC-KZN-001"));
  });
});