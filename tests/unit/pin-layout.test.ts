import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { PIN_REACH_PX, groupPins, seenPins, spiderOffsets, zoomToSeparate } from "@/components/explore/pin-layout";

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

describe("zoomToSeparate", () => {
  const at = (id: string, x: number, y: number) => ({ id, x, y });

  test("one spot cannot be separated by zooming: it is spread instead", () => {
    assert.equal(zoomToSeparate([at("a", 10, 10), at("b", 10, 10), at("c", 10.2, 10)]), null);
  });

  test("the closest distinct pair decides how far to zoom, at least one level", () => {
    const levels = zoomToSeparate([at("a", 0, 0), at("b", 11, 0), at("c", 30, 0)]);
    assert.ok(levels !== null);
    // 11 px doubled `levels` times reaches the pin's width, with a margin.
    assert.ok(11 * 2 ** levels >= PIN_REACH_PX);
    assert.equal(zoomToSeparate([at("a", 0, 0), at("b", 40, 0)]), 1);
  });

  test("a pair on one spot beside a distinct place still zooms first", () => {
    assert.ok(zoomToSeparate([at("a", 0, 0), at("b", 0, 0), at("c", 20, 0)]) !== null);
  });
});

describe("spiderOffsets", () => {
  const apart = (offsets: [number, number][]) => {
    let closest = Infinity;
    for (let i = 0; i < offsets.length; i++) {
      for (let j = i + 1; j < offsets.length; j++) closest = Math.min(closest, Math.hypot(offsets[i][0] - offsets[j][0], offsets[i][1] - offsets[j][1]));
    }
    return closest;
  };

  test("one offset per pin, none left on the shared spot", () => {
    for (const count of [2, 5, 9, 14, 30]) {
      const offsets = spiderOffsets(count);
      assert.equal(offsets.length, count);
      assert.ok(offsets.every(([x, y]) => Math.hypot(x, y) >= PIN_REACH_PX - 0.5));
    }
  });

  test("a small spread fans out above the spot, never over it", () => {
    for (const count of [2, 3, 4, 5]) assert.ok(spiderOffsets(count).every(([, y]) => y < 0), `${count} pins`);
  });

  test("no pin of a spread covers another, on a circle or on a spiral", () => {
    for (const count of [2, 3, 6, 9, 10, 20, 40]) assert.ok(apart(spiderOffsets(count)) >= PIN_REACH_PX, `${count} pins`);
  });
});

/* The page holds the pins that are seen, however many there are. */
describe("seenPins", () => {
  const at = (id: string, x: number, y: number) => ({ id, x, y });
  const frame = { width: 390, height: 600 };

  test("one that another hides, or that is out of the frame, is not seen", () => {
    const points = [at("a", 100, 100), at("b", 104, 100), at("c", 100, -400), at("d", 900, 100), at("e", 380, 590)];
    assert.deepEqual([...seenPins(points, groupPins(points), frame)], ["a", "e"]);
  });

  test("one whose body reaches into the frame is", () => {
    const points = [at("below", 200, 600 + PIN_REACH_PX), at("beside", -PIN_REACH_PX / 2, 300), at("words", 390 + PIN_REACH_PX, 300)];
    assert.deepEqual([...seenPins(points, groupPins(points), frame)], ["below", "beside", "words"]);
  });

  test("the ones asked for are, wherever they stand", () => {
    const points = [at("a", 100, 100), at("far", 5000, 100)];
    assert.deepEqual([...seenPins(points, groupPins(points), frame, ["far", null, "gone"])], ["a", "far"]);
  });

  test("grouping many is the same as looking at each pair", () => {
    let seed = 7;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const [count, size] of [[40, 200], [400, 900], [500, 5000]]) {
      const points = Array.from({ length: count }, (_, i) => at(`p${i}`, Math.round(next() * size - size / 4), Math.round(next() * size - size / 4)));
      const plain: { at: (typeof points)[number]; members: string[] }[] = [];
      for (const point of points) {
        let best: (typeof plain)[number] | null = null, distance = PIN_REACH_PX;
        for (const group of plain) {
          const d = Math.hypot(group.at.x - point.x, group.at.y - point.y);
          if (d < distance) { best = group; distance = d; }
        }
        if (best) best.members.push(point.id);
        else plain.push({ at: point, members: [point.id] });
      }
      assert.deepEqual(groupPins(points), plain.map(({ at: { id }, members }) => ({ lead: id, members })));
    }
  });
});
