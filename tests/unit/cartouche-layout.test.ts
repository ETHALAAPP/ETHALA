import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { placeCartouches, type CartoucheBox, type PlacedGroup } from "@/components/explore/cartouche-layout";

/* ETHALA 1.5 (Gate B Q1, OWN-008/009) — map cartouches are placed in screen
   space so that, at rest, no two overlap, none leaves the map, none sits under
   the zoom control, and a sitter that cannot be placed joins the cartouche it
   collides with as a group (opened as a stack), rather than covering it. */

const MAP = { width: 800, height: 600 };
const box = (id: string, x: number, y: number, w = 200, h = 48): CartoucheBox => ({ id, x, y, w, h });

const rect = (g: PlacedGroup) => ({ l: g.x - g.w / 2, r: g.x + g.w / 2, t: g.y - g.h / 2, b: g.y + g.h / 2 });
const overlap = (a: PlacedGroup, b: PlacedGroup) => {
  const A = rect(a);
  const B = rect(b);
  return A.l < B.r && B.l < A.r && A.t < B.b && B.t < A.b;
};

describe("placeCartouches", () => {
  test("far-apart sitters each keep their own cartouche, at their own point", () => {
    const groups = placeCartouches([box("a", 200, 150), box("b", 600, 450)], MAP);
    assert.equal(groups.length, 2);
    assert.deepEqual(groups.map((g) => g.members), [["a"], ["b"]]);
    assert.deepEqual([groups[0].x, groups[0].y], [200, 150]);
  });

  test("two sitters of the same commune are spread, not stacked on one another", () => {
    const groups = placeCartouches([box("a", 400, 300), box("b", 400, 300)], MAP);
    assert.equal(groups.length, 2, "there is room around the commune for both");
    assert.ok(!overlap(groups[0], groups[1]), JSON.stringify(groups));
  });

  test("a group that grows over a control still takes in the cartouches it now covers", () => {
    /* Code review, ETHALA 1.5: the control is the first slot met, and the
       absorb loop stopped there, leaving « c » under the grown group. */
    const strip = { width: 800, height: 64, groupMinWidth: 500, obstacles: [{ x: 60, y: 32, w: 40, h: 40 }] };
    const groups = placeCartouches([box("a", 300, 32), box("c", 520, 32, 100), box("b", 300, 32)], strip);
    for (let i = 0; i < groups.length; i++)
      for (let j = i + 1; j < groups.length; j++) assert.ok(!overlap(groups[i], groups[j]), JSON.stringify(groups));
    assert.deepEqual(groups.flatMap((g) => g.members).sort(), ["a", "b", "c"]);
  });

  test("when there is no room left, the newcomer joins the cartouche it collides with", () => {
    const tight = { width: 220, height: 64 };
    const groups = placeCartouches([box("a", 110, 32), box("b", 110, 32), box("c", 110, 32)], tight);
    assert.equal(groups.length, 1);
    assert.deepEqual(groups[0].members, ["a", "b", "c"]);
  });

  test("the first in the list order keeps the best spot (the order is the priority)", () => {
    const groups = placeCartouches([box("near", 400, 300), box("far", 400, 300)], MAP);
    assert.deepEqual([groups[0].members[0], groups[0].x, groups[0].y], ["near", 400, 300]);
  });

  test("nothing at rest overlaps, whatever the crowd", () => {
    const items = Array.from({ length: 14 }, (_, i) => box(`s${i}`, 300 + (i % 4) * 40, 250 + Math.floor(i / 4) * 20));
    const groups = placeCartouches(items, MAP);
    for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) assert.ok(!overlap(groups[i], groups[j]), `${i} × ${j}`);
    assert.equal(groups.flatMap((g) => g.members).length, 14, "every sitter is somewhere");
  });

  test("a cartouche near an edge is pulled inside the map", () => {
    const [g] = placeCartouches([box("a", 10, 590)], MAP);
    const r = rect(g);
    assert.ok(r.l >= 8 && r.b <= MAP.height - 8, JSON.stringify(g));
  });

  test("the zoom control is an obstacle: no cartouche is placed under it", () => {
    const zoom = { x: 760, y: 60, w: 52, h: 96 };
    const [g] = placeCartouches([box("a", 700, 60)], { ...MAP, obstacles: [zoom] });
    const r = rect(g);
    const z = { l: zoom.x - zoom.w / 2, r: zoom.x + zoom.w / 2, t: zoom.y - zoom.h / 2, b: zoom.y + zoom.h / 2 };
    assert.ok(!(r.l < z.r && z.l < r.r && r.t < z.b && z.t < r.b), JSON.stringify(g));
  });

  test("a group is never formed with an obstacle", () => {
    const zoom = { x: 110, y: 32, w: 220, h: 64 };
    const groups = placeCartouches([box("a", 110, 32)], { width: 220, height: 64, obstacles: [zoom] });
    assert.deepEqual(groups.map((g) => g.members), [["a"]]);
  });

  test("an empty set places nothing", () => {
    assert.deepEqual(placeCartouches([], MAP), []);
  });
});
