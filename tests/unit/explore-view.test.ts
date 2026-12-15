import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { parseExploreView, serializeExploreView } from "@/components/explore/explore-view";

/* ETHALA 1.5 (D10, OWN-008) — the Explorer's selection and list scroll come
   back after a profile and Back. View state only, in sessionStorage, keyed by
   the criteria address, and read as untrusted input: anything foreign is
   ignored, never half-applied. */

const KEY = "species=dog&care=boarding";

describe("explore view storage", () => {
  test("what was written is read back for the same search", () => {
    const raw = serializeExploreView({ key: KEY, selected: "amina-b", scroll: 412.6 });
    assert.deepEqual(parseExploreView(raw, KEY), { key: KEY, selected: "amina-b", scroll: 413 });
  });

  test("no selection is a valid state", () => {
    assert.deepEqual(parseExploreView(serializeExploreView({ key: KEY, selected: null, scroll: 0 }), KEY), { key: KEY, selected: null, scroll: 0 });
  });

  test("another search's state is not applied", () => {
    const raw = serializeExploreView({ key: "species=cat", selected: "amina-b", scroll: 40 });
    assert.equal(parseExploreView(raw, KEY), null);
  });

  test("foreign or damaged shapes are rejected whole", () => {
    const bad = [
      null,
      "",
      "not json",
      "[]",
      "42",
      JSON.stringify({ key: KEY, selected: "a", scroll: 1 }),
      JSON.stringify({ v: 2, key: KEY, selected: "a", scroll: 1 }),
      JSON.stringify({ v: 1, key: KEY, selected: 7, scroll: 1 }),
      JSON.stringify({ v: 1, key: KEY, selected: "", scroll: 1 }),
      JSON.stringify({ v: 1, key: KEY, selected: "x".repeat(200), scroll: 1 }),
      JSON.stringify({ v: 1, key: KEY, selected: "a", scroll: -5 }),
      JSON.stringify({ v: 1, key: KEY, selected: "a", scroll: "12" }),
      JSON.stringify({ v: 1, key: KEY, selected: "a", scroll: 1e9 }),
      JSON.stringify({ v: 1, selected: "a", scroll: 1 }),
    ];
    for (const raw of bad) assert.equal(parseExploreView(raw, KEY), null, String(raw));
  });
});
