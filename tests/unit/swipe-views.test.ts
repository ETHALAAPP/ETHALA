import { test } from "node:test";
import assert from "node:assert/strict";

import { lockAxis, neighbourTab, swipeStep } from "@/lib/swipe-views";

test("the axis waits for enough movement, then favours vertical scrolling", () => {
  assert.equal(lockAxis(4, 3), "pending");
  assert.equal(lockAxis(30, 5), "x");
  assert.equal(lockAxis(-30, 5), "x");
  assert.equal(lockAxis(20, 18), "y");
  assert.equal(lockAxis(2, 40), "y");
});

test("a long slow swipe and a quick flick change view; a short slow drag does not", () => {
  assert.equal(swipeStep(-120, 10, 600, 390), 1);
  assert.equal(swipeStep(120, 10, 600, 390), -1);
  assert.equal(swipeStep(-40, 4, 60, 390), 1);
  assert.equal(swipeStep(-40, 4, 400, 390), 0);
  assert.equal(swipeStep(-20, 0, 10, 390), 0);
});

test("a diagonal gesture is a scroll, not a swipe", () => {
  assert.equal(swipeStep(-120, 100, 300, 390), 0);
});

test("the neighbour follows the tabs' places on screen, so Arabic reverses it", () => {
  // Left-to-right: tab 0 on the left.
  assert.equal(neighbourTab([0, 130, 260], 0, 1), 1);
  assert.equal(neighbourTab([0, 130, 260], 1, -1), 0);
  assert.equal(neighbourTab([0, 130, 260], 2, 1), null);
  assert.equal(neighbourTab([0, 130, 260], 0, -1), null);
  // Right-to-left: tab 0 on the right; the finger moving left brings tab… none on its right.
  assert.equal(neighbourTab([260, 130, 0], 0, 1), null);
  assert.equal(neighbourTab([260, 130, 0], 0, -1), 1);
  assert.equal(neighbourTab([0, 130], -1, 1), null);
});
