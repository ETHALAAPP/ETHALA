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
