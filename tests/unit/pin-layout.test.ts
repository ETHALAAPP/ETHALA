import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { groupPins, separable } from "@/components/explore/pin-layout";

/* Replaces `cartouche-layout.test.ts`: a pin's tip is its place, so pins are
   never moved aside; the ones that would cover each other share one. */
describe("groupPins", () => {
  const at = (id: string, x: number, y: number) => ({ id, x, y });

  test("pins with room each stand alone, in the list's order", () => {
    assert.deepEqual(groupPins([at("a", 0, 0), at("b", 60, 0), at("c", 0, 60)]), [
      { lead: "a", members: ["a"] },
      { lead: "b", members: ["b"] },
      { lead: "c", members: ["c"] },
    ]);
  });

  test("pins that would cover each other share one, led by the first; nobody is lost", () => {
    const groups = groupPins([at("a", 0, 0), at("b", 10, 5), at("c", 200, 0), at("d", 0, 0)]);
    assert.deepEqual(groups, [
      { lead: "a", members: ["a", "b", "d"] },
      { lead: "c", members: ["c"] },
    ]);
  });

  test("the selection leads its group", () => {
    assert.deepEqual(groupPins([at("a", 0, 0), at("b", 10, 0)], "b"), [{ lead: "b", members: ["b", "a"] }]);
  });

  test("a selection that is not on the map changes nothing", () => {
    assert.deepEqual(groupPins([at("a", 0, 0)], "gone"), [{ lead: "a", members: ["a"] }]);
  });

  test("an item between two pins joins the nearer one", () => {
    const groups = groupPins([at("a", 0, 0), at("b", 50, 0), at("c", 32, 0)]);
    assert.deepEqual(groups.map((g) => g.members), [["a"], ["b", "c"]]);
  });

  test("no two leads are ever closer than a pin's width", () => {
    const items = Array.from({ length: 60 }, (_, i) => at(String(i), (i * 37) % 300, (i * 53) % 200));
    const groups = groupPins(items);
    const lead = (id: string) => items.find((item) => item.id === id)!;
    for (const a of groups) for (const b of groups) {
      if (a === b) continue;
      assert.ok(Math.hypot(lead(a.lead).x - lead(b.lead).x, lead(a.lead).y - lead(b.lead).y) >= 44);
    }
    assert.equal(groups.flatMap((g) => g.members).length, 60);
  });
});

test("the same commune cannot be separated by zooming; two streets can", () => {
  assert.equal(separable([[36.42, 2.83], [36.42, 2.83]]), false);
  assert.equal(separable([[36.42, 2.83], [36.43, 2.83]]), true);
});
