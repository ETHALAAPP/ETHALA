/* What a screen does once it is reached — take the focus, write a bookmark —
   is not done while it is being made out of sight (`src/lib/arrival.ts`). */
import assert from "node:assert/strict";
import test from "node:test";

import { ARRIVED, arrival } from "@/lib/arrival";

test("a screen opened directly has arrived: what it does on arrival runs at once", () => {
  const done: string[] = [];
  const leave = ARRIVED.when(() => { done.push("in"); return () => done.push("out"); });
  assert.deepEqual(done, ["in"]);
  leave();
  assert.deepEqual(done, ["in", "out"]);
});

test("a screen being made waits, then does it once, in the order it was asked", () => {
  const done: string[] = [], screen = arrival();
  screen.when(() => { done.push("bookmark"); });
  screen.when(() => { done.push("focus"); });
  assert.deepEqual(done, []);
  screen.land();
  assert.deepEqual(done, ["bookmark", "focus"]);
  screen.land();
  assert.deepEqual(done, ["bookmark", "focus"]);
  screen.when(() => { done.push("later"); });
  assert.deepEqual(done, ["bookmark", "focus", "later"]);
});

test("a screen left before it was reached did nothing", () => {
  const done: string[] = [], screen = arrival();
  const leave = screen.when(() => { done.push("in"); return () => done.push("out"); });
  leave();
  screen.land();
  assert.deepEqual(done, []);
});

test("what was started on arrival is undone when the screen goes", () => {
  const done: string[] = [], screen = arrival();
  const leave = screen.when(() => { done.push("in"); return () => done.push("out"); });
  screen.land();
  leave();
  assert.deepEqual(done, ["in", "out"]);
});
