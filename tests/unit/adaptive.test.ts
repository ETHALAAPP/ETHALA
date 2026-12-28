import { test } from "node:test";
import assert from "node:assert/strict";

import { pull } from "@/lib/magnetic";
import { declaredTier, measuredTier } from "@/lib/performance";

const box = { left: 100, top: 100, width: 200, height: 50 };

test("the magnetic button leans towards a near pointer and never far", () => {
  assert.deepEqual(pull(null, box), { x: 0, y: 0 });
  assert.deepEqual(pull({ x: 400, y: 400 }, box), { x: 0, y: 0 });
  const near = pull({ x: 310, y: 125 }, box);
  assert.ok(near.x > 0 && near.x <= 6 && near.y === 0);
  for (const x of [90, 150, 299]) assert.ok(Math.abs(pull({ x, y: 130 }, box).x) <= 6);
});
test("a pointer on the middle of the button leaves it where it is", () => {
  assert.deepEqual(pull({ x: 200, y: 125 }, box), { x: 0, y: 0 });
});
test("a device that says nothing of itself is not treated as weak", () => {
  assert.equal(declaredTier({}), "full");
  assert.equal(declaredTier({ hardwareConcurrency: 8 }), "full");
  assert.equal(declaredTier({ deviceMemory: 2 }), "low");
  assert.equal(declaredTier({ deviceMemory: 8, connection: { saveData: true } }), "low");
});
test("frames are judged against the screen's own rhythm", () => {
  const steady = (ms: number) => Array.from({ length: 60 }, () => ms);
  assert.equal(measuredTier(steady(16.7)), "full");
  assert.equal(measuredTier(steady(8.3)), "full");
  assert.equal(measuredTier(steady(40)), "low");
  assert.equal(measuredTier(steady(8.3).map((ms, i) => (i % 3 ? ms : 25))), "low");
  assert.equal(measuredTier([40, 40]), "full", "too few frames to say");
  assert.equal(measuredTier(steady(33.3)), "full", "a clock held at 30 is not a slow device");
  assert.equal(measuredTier(steady(33.3).map((ms, i) => (i % 5 ? ms : 66))), "low", "30, and missing some, is");
  assert.equal(measuredTier(steady(200)), "full", "a clock asleep says nothing");
});
/* A screen that changes its rhythm (ProMotion, a 120 Hz Android) gives 8.3 and
   16.7 ms in turns: its best frames made the others look missed, and the most
   able phones were the ones to lose the effects. */
test("a screen that changes its rhythm is not a slow device", () => {
  const turns = (...ms: number[]) => Array.from({ length: 90 }, (_, i) => ms[i % ms.length]);
  assert.equal(measuredTier(turns(8.3, 16.7)), "full", "120 and 60 in turns");
  assert.equal(measuredTier(turns(8.3, 8.4, 16.6, 16.7)), "full");
  assert.equal(measuredTier(turns(6.9, 13.9)), "full", "144 and 72");
  assert.equal(measuredTier(turns(11.1, 16.7)), "full", "90 and 60");
});
test("every rhythm still has frames too late for it", () => {
  const turns = (...ms: number[]) => Array.from({ length: 90 }, (_, i) => ms[i % ms.length]);
  assert.equal(measuredTier(turns(16.7, 16.7, 33.3)), "low", "60, and one frame in three missed");
  assert.equal(measuredTier(turns(11.1, 22.2)), "low", "90, held only half the time");
  assert.equal(measuredTier(turns(8.3, 25)), "low", "120, and three times longer every other frame");
  assert.equal(measuredTier(turns(8.3, 16.7, 33.3)), "low");
});
