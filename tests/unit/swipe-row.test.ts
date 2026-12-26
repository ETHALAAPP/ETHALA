import { test } from "node:test";
import assert from "node:assert/strict";

import { armAt, follow, release, SWIPE_ROW } from "@/lib/swipe-row";

test("the row follows the finger exactly while it uncovers the action", () => {
  for (const x of [0, 12, 88, 170]) assert.equal(follow(x, 360), x);
});
test("it resists when pulled the wrong way, or past the end", () => {
  assert.ok(follow(-200, 360) >= -16);
  assert.ok(follow(400, 360) < 330);
});
test("a full swipe acts, a half one stays open, a small one closes", () => {
  assert.equal(release(armAt(360) + 1, 0, 360), "act");
  assert.equal(release(SWIPE_ROW.rest, 0, 360), "open");
  assert.equal(release(20, 0, 360), "close");
});
test("a quick flick opens the row but never does the action", () => {
  assert.equal(release(40, 3, 360), "open");
});
test("coming back before letting go cancels a full swipe", () => {
  assert.notEqual(release(armAt(360) + 4, -0.6, 360), "act");
});
test("the arming line stays reachable on a wide row and clear of the resting one on a narrow one", () => {
  assert.equal(armAt(900), SWIPE_ROW.armMax);
  assert.ok(armAt(120) > SWIPE_ROW.rest);
});
