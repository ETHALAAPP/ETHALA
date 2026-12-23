import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { forgetDevicePoint, getDevicePoint, rememberDevicePoint } from "@/data/device-position";

describe("device position (ETHALA 1.0)", () => {
  test("is kept exactly as the browser gave it, tagged with its wilaya", () => {
    const p = rememberDevicePoint(36.753769, 3.058756, 35);
    assert.ok(p);
    assert.equal(p.lat, 36.753769);
    assert.equal(p.lng, 3.058756);
    assert.equal(p.wilayaId, "alger");
    forgetDevicePoint();
    assert.equal(getDevicePoint(), null);
  });
  test("a position far outside Algeria is not kept", () => {
    assert.equal(rememberDevicePoint(48.85, 2.35, 20), null);
    assert.equal(getDevicePoint(), null);
  });
  test("is never written to storage", () => {
    const before = typeof localStorage === "undefined" ? null : JSON.stringify(localStorage);
    rememberDevicePoint(35.7, -0.63, 50);
    const after = typeof localStorage === "undefined" ? null : JSON.stringify(localStorage);
    assert.equal(after, before);
    forgetDevicePoint();
  });
});
