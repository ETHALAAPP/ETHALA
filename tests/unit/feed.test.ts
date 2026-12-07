import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { getDemoSitter } from "@/data/demo-sitters";
import { EMPTY_FEED, communeKnown, feedEntries, feedFilterCount, feedToParams, parseFeed, usableDistance, withinDistance, type FeedCriteria } from "@/data/feed";
import { emptyPet, forSharing } from "@/data/pets";
import type { CarePost } from "@/data/publications";
import type { PetCategory, SitterProfile } from "@/data/types";

/* ETHALA 1.0 §6 — the sitter's feed: two tabs, the filters, the distance. */

const TODAY = "2030-01-01";
let n = 0;
const post = (species: PetCategory, patch: Partial<CarePost> = {}): CarePost => ({
  id: `post-${++n}`,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  pet: forSharing({ ...emptyPet(`pet-${n}`, species), name: `Pet ${n}` }),
  petId: null,
  careType: "boarding",
  dates: { start: "2030-01-10", end: "2030-01-12" },
  wilayaCode: "alger",
  communeCode: null,
  ownerName: "Lina K.",
  status: "open",
  acceptedProposalId: null,
  isDemoFixture: false,
  ...patch,
});

/* A dog-only boarding sitter in Alger. */
const base = getDemoSitter("karim-b") as SitterProfile;
const sitter: SitterProfile = { ...base, acceptedSpecies: ["dog"], acceptedKinds: {}, services: ["boarding"], rates: { boarding: 900 }, declaredUnavailable: [], wilayaCode: "alger", communeCode: null };
const origin = { wilayaCode: "alger", communeCode: null };

const dog = post("dog");
const cat = post("cat");
const walk = post("dog", { careType: "walk" });
const busy = post("dog", { dates: { start: "2030-02-01", end: "2030-02-03" } });
const far = post("dog", { wilayaCode: "oran" });
const blida = post("dog", { wilayaCode: "blida" });
const closed = post("dog", { status: "accepted" });
const busySitter: SitterProfile = { ...sitter, declaredUnavailable: [{ start: "2030-02-01", end: "2030-02-05" }] };
const posts = [far, cat, dog, walk, busy, blida, closed];
const ids = (c: Partial<FeedCriteria>, who: SitterProfile = busySitter) =>
  feedEntries(posts, who, { ...EMPTY_FEED, ...c }, origin, TODAY).entries.map((e) => e.post.id);

describe("an animal outside ETHALA's list", () => {
  const other = post("other");
  test("is never in « Pour vous » — no sitter can declare it", () => {
    const { entries } = feedEntries([other], sitter, EMPTY_FEED, origin, TODAY);
    assert.equal(entries.length, 0);
  });
  test("stays in « Toutes », to confirm rather than a mismatch", () => {
    const { entries } = feedEntries([other], sitter, { ...EMPTY_FEED, tab: "all" }, origin, TODAY);
    assert.equal(entries.length, 1);
    assert.equal(entries[0].outside, "animal");
    assert.equal(entries[0].compat.level, "unknown");
  });
});

describe("the two tabs", () => {
  test("« Pour vous » holds only what fits the sitter's own declarations", () => {
    assert.deepEqual(ids({}), [dog.id, blida.id, far.id]);
  });
  test("« Toutes » holds every open request, each saying why it does not fit", () => {
    const { entries, counts } = feedEntries(posts, busySitter, { ...EMPTY_FEED, tab: "all" }, origin, TODAY);
    assert.equal(entries.length, 6, "the accepted post is closed");
    const why = Object.fromEntries(entries.map((e) => [e.post.id, e.outside]));
    assert.equal(why[cat.id], "animal");
    assert.equal(why[walk.id], "service");
    assert.equal(why[busy.id], "unavailable");
    assert.deepEqual(counts, { forYou: 3, all: 6 });
  });
  test("a profile with no animal declared is matched with nothing", () => {
    const undeclared = { ...sitter, acceptedSpecies: [] };
    const r = feedEntries(posts, undeclared, EMPTY_FEED, origin, TODAY);
    assert.equal(r.entries.length, 0);
    assert.equal(r.counts.all, 6);
  });
});

describe("filters apply to both tabs", () => {
  test("animal, service and dates (overlap)", () => {
    assert.deepEqual(ids({ tab: "all", species: "cat" }), [cat.id]);
    assert.deepEqual(ids({ tab: "all", care: "walk" }), [walk.id]);
    assert.deepEqual(ids({ tab: "all", dates: { start: "2030-02-03", end: "2030-02-20" } }), [busy.id]);
  });
  test("maximum distance: the wilaya, then kilometres between chef-lieux", () => {
    assert.deepEqual(ids({ distance: "wilaya" }), [dog.id]);
    assert.deepEqual(ids({ distance: "100" }), [dog.id, blida.id], "Blida is about 40 km from Alger, Oran about 400");
    assert.equal(withinDistance({ tier: 3, km: Infinity }, "300"), false);
    assert.equal(withinDistance({ tier: 3, km: Infinity }, null), true);
  });
});

describe("the address is the state", () => {
  test("round trip, and junk is dropped", () => {
    const c: FeedCriteria = { tab: "all", species: "dog", care: "walk", dates: { start: "2030-01-01", end: "2030-01-03" }, distance: "100", near: false, wilaya: "oran", commune: null };
    assert.deepEqual(parseFeed(new URLSearchParams(feedToParams(c))), c);
    const junk = parseFeed(new URLSearchParams("tab=x&species=dragon&care=fly&from=2030-02-02&to=2030-01-01&dist=9"));
    assert.deepEqual(junk, EMPTY_FEED);
    assert.equal(feedFilterCount(c), 4);
  });
  test("near drops a zone from the address", () => {
    assert.deepEqual(feedToParams({ ...EMPTY_FEED, near: true, wilaya: "oran" }), { near: "1" });
  });
  test("the place is checked against the geography", () => {
    assert.equal(parseFeed(new URLSearchParams("wilaya=atlantis")).wilaya, null);
    assert.equal(parseFeed(new URLSearchParams("commune=nowhere")).commune, null);
    /* A commune brings its own wilaya: the two never disagree. */
    const hydra = parseFeed(new URLSearchParams("wilaya=oran&commune=hydra"));
    assert.equal(hydra.commune, "hydra");
    assert.equal(hydra.wilaya, "alger");
  });
  test("« Ma commune » needs a commune to measure from", () => {
    assert.equal(parseFeed(new URLSearchParams("near=1&dist=commune")).distance, null);
    assert.equal(parseFeed(new URLSearchParams("wilaya=oran&dist=commune")).distance, null);
    assert.equal(parseFeed(new URLSearchParams("commune=hydra&dist=commune")).distance, "commune");
    const fromProfile = parseFeed(new URLSearchParams("dist=commune"));
    assert.equal(usableDistance(fromProfile, "hydra").distance, "commune");
    assert.equal(usableDistance(fromProfile, null).distance, null);
    assert.equal(communeKnown({ near: false, wilaya: null, commune: null }, "hydra"), true);
    assert.equal(communeKnown({ near: true, wilaya: null, commune: null }, "hydra"), false);
  });
});
