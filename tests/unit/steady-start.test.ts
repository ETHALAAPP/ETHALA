import { test } from "node:test";
import assert from "node:assert/strict";
import { steadyStep } from "@/lib/steady-start";

/** The clock after these frames, and what the last one was taken for. */
const run = (frames: number[]) => {
  let at = 0, regular = true;
  frames.forEach((_, i) => { const step = steadyStep(frames.slice(0, i + 1)); at += step.counts; regular = step.regular; });
  return { at, regular };
};

test("a screen that keeps up is counted as it is, at 60 and at 120 Hz", () => {
  assert.equal(run([16.7, 16.7, 16.7]).at.toFixed(1), "50.1");
  assert.equal(run([8.3, 8.3, 8.3]).at.toFixed(1), "24.9");
});

test("a freeze counts for one frame, wherever it falls", () => {
  assert.equal(run([16, 16, 230]).at, 49);
  assert.equal(run([240, 16, 16]).at, 49);
  assert.equal(run([16, 16, 230]).regular, false);
});

test("a freeze in two pieces is still a freeze", () => {
  assert.equal(run([16, 100, 90]).at, 50);
});

test("a screen that is always slow keeps the movement's own duration", () => {
  const { at, regular } = run([60, 60, 60, 60, 60]);
  assert.ok(at > 200, String(at));
  assert.equal(regular, true);
});
