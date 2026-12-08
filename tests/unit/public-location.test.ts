import assert from "node:assert/strict";
import { test } from "node:test";

import { groupByZone, inArea } from "@/components/explore/zones";
import { ALGERIA_MAP_BOUNDS, bboxFromParam, bboxToParam, inBbox } from "@/components/explore/map-support";
import { WILAYA_POSITIONS, haversineKm } from "@/data/algeria/positions";
import { proximity } from "@/data/criteria";
import { DEMO_POSTS } from "@/data/demo-posts";
import { isInAlgeria, ownerLocation, privacyRing, publicPoint, restoreOwnerLocation, restoreSitterPoint, sitterLocation, type LocationPoint } from "@/data/location";
import { stateFromRaw } from "@/state/demo/reducer";

test("Algeria's camera includes coast, southern wilayas and borders, but publication uses the land boundary", () => {
  const [[west, south], [east, north]] = ALGERIA_MAP_BOUNDS;
  for (const [name, [lat, lng]] of Object.entries(WILAYA_POSITIONS)) {
    assert.ok(lng > west && lng < east && lat > south && lat < north, name);
    assert.ok(isInAlgeria([lat, lng]), name);
  }
  for (const point of [[37.2, 3.0], [34.02, -6.84], [36.8065, 10.1815], [18, 5], [NaN, 0]] as const) {
    assert.equal(isInAlgeria(point), false);
    assert.equal(ownerLocation(point, "map"), null);
    assert.equal(sitterLocation(point, "gps", true), null);
  }
});

test("GPS and map owner locations share a stable area that contains the private point", () => {
  const samples: LocationPoint[] = [[36.752532, 3.042331], [36.752781, 3.042512], [22.786381, 5.52348], [19.5751, 5.7721], [27.6704, -8.1468]];
  let northRadius = 0;
  for (const point of samples) {
    const gps = ownerLocation(point, "gps");
    const map = ownerLocation(point, "map");
    assert.ok(gps && map);
    const area = publicPoint({ publicLocation: gps });
    assert.deepEqual(area, publicPoint({ publicLocation: map }));
    assert.deepEqual(gps, restoreOwnerLocation(JSON.parse(JSON.stringify(gps))));
    assert.ok(area?.radiusM && area.radiusM >= 500);
    assert.notDeepEqual(area.point, point);
    assert.ok(haversineKm(area.point, point) * 1000 <= area.radiusM);
    assert.ok(!JSON.stringify({ gps, area }).includes(String(point[0])));
    const ring = privacyRing(area.point, area.radiusM);
    assert.ok(Math.abs(haversineKm(area.point, [ring[0][1], ring[0][0]]) * 1000 - area.radiusM) < 0.01);
    if (point[0] > 32) northRadius = area.radiusM;
    else assert.ok(area.radiusM > northRadius);
  }
  assert.deepEqual(ownerLocation(samples[0], "gps"), ownerLocation(samples[1], "gps"));
});

test("owner map, distance and area filters cannot distinguish private points in the same cell", () => {
  const a = [36.752532, 3.042331] as const;
  const b = [36.752781, 3.042512] as const;
  const origin = { wilayaCode: "blida", communeCode: null, point: [36.47, 2.83] as const };
  const first = { id: "a", wilayaCode: "alger", publicLocation: ownerLocation(a, "gps") };
  const second = { id: "b", wilayaCode: "alger", publicLocation: ownerLocation(b, "map") };
  assert.deepEqual(proximity(origin, first), proximity(origin, second));
  assert.equal(proximity(origin, first).approximate, true);
  assert.equal(inArea([3.0423, 36.7525, 3.0424, 36.7526], first), false);
  const grouped = groupByZone([first, second], (item) => item);
  assert.equal(grouped.zones.size, 1);
  assert.ok(!JSON.stringify([...grouped.zones]).includes(String(a[0])));
  assert.ok(!JSON.stringify([...grouped.zones]).includes(String(b[0])));
});

test("a zoomed-in map area round-trips through the shared search URL", () => {
  const bbox = bboxFromParam(bboxToParam([3.0419, 36.7521, 3.0428, 36.7531]));
  assert.ok(bbox);
  assert.ok(inBbox(bbox, [36.7525, 3.0423]));
});

test("sitter GPS cannot be projected until explicitly confirmed, and map points remain individual", () => {
  const point = [36.75253, 3.04233] as const;
  assert.equal(sitterLocation(point, "gps", false), null);
  assert.equal(restoreSitterPoint({ mode: "gps", point }), null);
  assert.equal(restoreOwnerLocation({ mode: "gps", point, confirmed: true }), null);
  const gps = sitterLocation(point, "gps", true);
  const manual = sitterLocation([36.7515, 3.0415], "map", true);
  assert.deepEqual(publicPoint({ publicLocation: gps }), { precision: "precise", point });
  assert.equal(groupByZone([
    { id: "a", wilayaCode: "alger", publicLocation: gps },
    { id: "b", wilayaCode: "alger", publicLocation: manual },
  ], (item) => item).zones.size, 2);
});

test("legacy administrative records preserve their map reference; new selections use sourced commune points", () => {
  const old = { wilayaCode: "oran", communeCode: "oran" };
  assert.deepEqual(publicPoint(old), { precision: "wilaya", point: WILAYA_POSITIONS.oran });
  assert.equal(publicPoint({ ...old, publicLocation: { mode: "administrative" } })?.precision, "commune");
  assert.equal(publicPoint({ wilayaCode: "alger", communeCode: "hydra", publicLocation: { mode: "administrative" } })?.precision, "wilaya");
  const post = { ...DEMO_POSTS[0], ...old, publicLocation: { mode: "gps", point: [35.7, -0.65], confirmed: true }, privatePoint: [35.7, -0.65] };
  const state = stateFromRaw(JSON.stringify({ version: 4, posts: [post] }));
  assert.equal(state.posts.length, 1);
  assert.equal(state.posts[0].communeCode, "oran");
  assert.deepEqual(publicPoint(state.posts[0]), publicPoint(old));
  assert.ok(!JSON.stringify(state.posts[0]).includes("35.7"));
});
