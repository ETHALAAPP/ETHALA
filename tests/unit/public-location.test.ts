import assert from "node:assert/strict";
import { test } from "node:test";

import { groupByZone, inArea } from "@/components/explore/zones";
import { ALGERIA_MAP_BOUNDS } from "@/components/explore/map-config";
import { bboxFromParam, bboxToParam, inBbox } from "@/components/explore/map-support";
import { communesOf } from "@/data/algeria";
import { WILAYA_POSITIONS } from "@/data/algeria/positions";
import { DEMO_POSTS } from "@/data/demo-posts";
import { isInAlgeria, preciseLocation, publicPoint, restorePublicLocation } from "@/data/location";
import { reducer, stateFromRaw } from "@/state/demo/reducer";

test("Algeria's camera includes coast, southern wilayas and borders, but publication uses the land boundary", () => {
  const [[west, south], [east, north]] = ALGERIA_MAP_BOUNDS;
  for (const [name, [lat, lng]] of Object.entries(WILAYA_POSITIONS)) {
    assert.ok(lng > west && lng < east && lat > south && lat < north, name);
    assert.ok(isInAlgeria([lat, lng]), name);
  }
  for (const point of [[37.2, 3.0], [34.02, -6.84], [36.8065, 10.1815], [18, 5], [NaN, 0]] as const) {
    assert.equal(isInAlgeria(point), false);
    assert.equal(preciseLocation(point, "gps", true), null);
  }
});

test("map and GPS preserve exact coordinates without publishing old cells", () => {
  const point = [36.7525321, 3.0423312] as const;
  for (const mode of ["map", "gps"] as const) {
    const publicLocation = restorePublicLocation(preciseLocation(point, mode, true));
    const place = { wilayaCode: "alger", publicLocation };
    assert.deepEqual(publicPoint(place)?.point, point);
    assert.ok(inArea([3.04233, 36.752532, 3.042332, 36.752533], place));
    assert.equal(restorePublicLocation({ mode, cell: "north:396:190" }), null);
  }
});

test("a zoomed-in map area round-trips through the shared search URL", () => {
  const bbox = bboxFromParam(bboxToParam([3.0419, 36.7521, 3.0428, 36.7531]));
  assert.ok(bbox);
  assert.ok(inBbox(bbox, [36.7525, 3.0423]));
});

test("an exact point exists only when its owner asked for exactly that; ETHALA 1.1's « confirmed » points never become one", () => {
  const point = [36.75253, 3.04233] as const;
  assert.equal(preciseLocation(point, "gps", false), null);
  assert.equal(restorePublicLocation({ mode: "gps", point }), null);
  assert.equal(restorePublicLocation({ mode: "gps", point, confirmed: true }), null);
  const gps = preciseLocation(point, "gps", true);
  const manual = preciseLocation([36.7515, 3.0415], "map", true);
  assert.deepEqual(publicPoint({ publicLocation: gps }), { precision: "precise", point });
  assert.equal(groupByZone([
    { id: "a", wilayaCode: "alger", publicLocation: gps },
    { id: "b", wilayaCode: "alger", publicLocation: manual },
  ], (item) => item).zones.size, 2);
});

test("a place with a commune stands in that commune, old records and new selections alike", () => {
  const old = { wilayaCode: "oran", communeCode: "oran" };
  assert.equal(publicPoint(old)?.precision, "commune");
  assert.deepEqual(publicPoint(old), publicPoint({ ...old, publicLocation: { mode: "administrative" } }));
  const hydra = publicPoint({ wilayaCode: "alger", communeCode: "hydra" });
  const babEzzouar = publicPoint({ wilayaCode: "alger", communeCode: "bab-ezzouar", publicLocation: { mode: "administrative" } });
  assert.equal(hydra?.precision, "commune");
  assert.equal(babEzzouar?.precision, "commune");
  assert.notDeepEqual(hydra?.point, babEzzouar?.point);
  /* Every commune of Alger has its own point, inside Algeria. */
  for (const commune of communesOf("alger")) {
    const at = publicPoint({ wilayaCode: "alger", communeCode: commune.id });
    assert.equal(at?.precision, "commune", commune.id);
  }
  /* No commune, or a commune of another wilaya: the wilaya. */
  assert.equal(publicPoint({ wilayaCode: "alger" })?.precision, "wilaya");
  assert.equal(publicPoint({ wilayaCode: "oran", communeCode: "hydra" })?.precision, "wilaya");
  const post = { ...DEMO_POSTS[0], ...old, publicLocation: { mode: "gps", point: [35.7, -0.65], confirmed: true }, privatePoint: [35.7, -0.65] };
  const state = stateFromRaw(JSON.stringify({ version: 4, posts: [post] }));
  assert.equal(state.posts.length, 1);
  assert.equal(state.posts[0].communeCode, "oran");
  assert.deepEqual(publicPoint(state.posts[0]), publicPoint(old));
  assert.ok(!JSON.stringify(state.posts[0]).includes("35.7"));
});

/* Every place given is kept in the settings, by whichever of the three ways
   and in whichever space. */
const signedIn = () => stateFromRaw(JSON.stringify({ version: 6, account: { firstName: "Lina", lastName: "K", accountComplete: true, wilayaId: "oran", communeId: "oran" } }));

test("a place given for a need is remembered in the account's settings", () => {
  const cell = preciseLocation([36.752532, 3.042331], "gps", true);
  const state = reducer(signedIn(), { type: "setNeed", patch: { wilayaCode: "alger", communeCode: null, publicLocation: cell } });
  assert.equal(state.account?.wilayaId, "alger");
  assert.equal(state.account?.communeId, null);
  assert.deepEqual(state.account?.location, cell);
  assert.deepEqual(stateFromRaw(JSON.stringify(state)).account?.location, cell, "and survives a reload");
});

test("browsing another wilaya, or all of Algeria, is not a place given", () => {
  const browsed = reducer(signedIn(), { type: "setNeed", patch: { wilayaCode: "alger", communeCode: null } });
  assert.equal(browsed.account?.wilayaId, "oran");
  const everywhere = reducer(browsed, { type: "setAccountPlace", place: { wilayaCode: null, communeCode: null, publicLocation: null } });
  assert.equal(everywhere.account?.wilayaId, "oran");
});

test("a sitter's place follows the same model: exact after confirmation", () => {
  const started = reducer(signedIn(), { type: "startSitterProfile", id: "me" });
  const point = [36.75253, 3.04233] as const;
  const area = reducer(started, { type: "patchSitterProfile", patch: { wilayaCode: "alger", communeCode: "", publicLocation: preciseLocation(point, "map", true) } });
  assert.equal(publicPoint(area.sitter!.profile)?.precision, "precise");
  assert.equal(publicPoint({ wilayaCode: area.account!.wilayaId, publicLocation: area.account!.location })?.precision, "precise");
  const exact = reducer(started, { type: "patchSitterProfile", patch: { wilayaCode: "alger", publicLocation: preciseLocation(point, "gps", true) } });
  assert.deepEqual(publicPoint(exact.sitter!.profile), { point, precision: "precise" });
});

test("a place given by hand needs its commune; a point or a search filter does not", async () => {
  const { checkLocation } = await import("@/data/algeria");
  const byHand = { wilayaCode: "alger", communeCode: null, publicLocation: { mode: "administrative" } };
  assert.equal(checkLocation(byHand, { wilayaRequired: true, manual: true }), "communeRequired");
  assert.equal(checkLocation({ ...byHand, publicLocation: null }, { wilayaRequired: true, manual: true }), "communeRequired");
  assert.equal(checkLocation({ ...byHand, communeCode: "bab-ezzouar" }, { wilayaRequired: true, manual: true }), null);
  assert.equal(checkLocation({ wilayaCode: "alger", communeCode: null, publicLocation: { mode: "gps" } }, { wilayaRequired: true, manual: true }), null);
  assert.equal(checkLocation(byHand, { wilayaRequired: true }), null, "a search filter may stay a wilaya");
  assert.equal(checkLocation({ wilayaCode: null, communeCode: null }, { wilayaRequired: false, manual: true }), null, "an optional area left empty");
  assert.deepEqual(publicPoint({ wilayaCode: "blida", communeCode: "blida" })?.point, [36.4703, 2.8277], "Blida is in Blida");
});
