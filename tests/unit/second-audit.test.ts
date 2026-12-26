import test from "node:test";
import assert from "node:assert/strict";

import { EMPTY_CRITERIA, activeCriteriaCount, criteriaToParams, filterCount, needPatchFromCriteria, parseCriteria } from "@/data/criteria";
import { repeatPath } from "@/data/request-draft";
import { INITIAL_STATE, reducer, stateFromRaw } from "@/state/demo/reducer";
import { quickRanges } from "@/utils/dates";
import { portraitTone } from "@/utils/format";

test("a heart is set to the state asked for, once, and leaves with a block", () => {
  let state = reducer(INITIAL_STATE, { type: "setFavoriteSitter", id: "a", on: true });
  assert.equal(reducer(state, { type: "setFavoriteSitter", id: "a", on: true }), state);
  state = reducer(state, { type: "setFavoriteSitter", id: "b", on: true });
  assert.deepEqual(state.favoriteSitters, ["a", "b"]);
  assert.deepEqual(reducer(state, { type: "blockSitter", id: "a" }).favoriteSitters, ["b"]);
  assert.deepEqual(reducer(state, { type: "setFavoriteSitter", id: "a", on: false }).favoriteSitters, ["b"]);
});

test("« my favourites only » lives in the address, counts as a filter and is no part of a need", () => {
  const saved = { ...EMPTY_CRITERIA, saved: true };
  assert.deepEqual(criteriaToParams(saved), { saved: "1" });
  assert.equal(parseCriteria(new URLSearchParams("saved=1")).saved, true);
  assert.equal(parseCriteria(new URLSearchParams("saved=yes")).saved, false);
  assert.equal(filterCount(saved), 1);
  assert.equal(activeCriteriaCount(saved), 1);
  assert.equal("saved" in needPatchFromCriteria(saved), false);
});

test("quick dates: the Algerian weekend, what is left of it, and seven days from the day chosen", () => {
  const of = (today: string, options = {}) => quickRanges(today, options).map(({ key, range }) => [key, range.start, range.end].join(" "));
  assert.deepEqual(of("2026-12-21"), ["today 2026-12-21 2026-12-21", "weekend 2026-12-25 2026-12-26", "week 2026-12-21 2026-12-27"]);
  assert.deepEqual(of("2026-12-25")[1], "weekend 2026-12-25 2026-12-26");
  assert.deepEqual(of("2026-12-26"), ["today 2026-12-26 2026-12-26", "week 2026-12-26 2027-01-01"]);
  assert.deepEqual(of("2026-12-21", { from: "2026-12-30" })[2], "week 2026-12-30 2027-01-05");
  assert.deepEqual(of("2026-12-21", { from: "2026-12-01" })[2], "week 2026-12-21 2026-12-27");
  assert.deepEqual(of("2026-12-31", { singleDay: true }), ["today 2026-12-31 2026-12-31", "tomorrow 2027-01-01 2027-01-01"]);
});

test("a care asked for again keeps its animal and service, and starts at the dates", () => {
  assert.equal(repeatPath("amina-b", { care: "boarding", petId: "rex" }), "/sitters/amina-b?care=boarding&pet=rex&booking=when");
  assert.equal(repeatPath("amina-b", { care: null, petId: null }), "/sitters/amina-b?booking=when");
});

test("stored hearts are read as untrusted: whole ids, each once, and none by default", () => {
  const read = (favoriteSitters: unknown) => stateFromRaw(JSON.stringify({ ...INITIAL_STATE, favoriteSitters })).favoriteSitters;
  assert.deepEqual(read(["a", 3, "a", null, "b"]), ["a", "b"]);
  assert.deepEqual(read("a"), []);
  assert.deepEqual(read(undefined), []);
});

test("a person keeps one portrait ground, on their own account as in others' lists", () => {
  assert.equal(portraitTone("Lina Kaci"), portraitTone("Lina K."));
  assert.equal(portraitTone(" lina  k "), portraitTone("Lina K."));
  assert.notEqual(portraitTone("Amina B."), portraitTone("Yasmine T."));
  const tones = ["Amina B.", "Karim B.", "Sarah M.", "Youcef H.", "Nadia L.", "Yasmine T.", "Lyna R.", "Mehdi S.", "أمينة ب"].map(portraitTone);
  assert.equal(new Set(tones).size, 4, String(tones));
  assert.ok([0, 1, 2, 3].includes(portraitTone("")));
});
