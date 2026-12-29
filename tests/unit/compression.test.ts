import { test } from "node:test";
import assert from "node:assert/strict";
import { compressionSteps, EDGES } from "@/utils/media";

test("reduce quality before dimensions without upscaling", () => {
  const steps = [...compressionSteps("gallery", 3000)];
  assert.deepEqual(steps.slice(0, 5), [
    [1600, 0.78],
    [1600, 0.72],
    [1600, 0.66],
    [1600, 0.6],
    [1360, 0.6],
  ]);
  assert.equal(steps.at(-1)[0], 1);
  for (const kind of Object.keys(EDGES) as (keyof typeof EDGES)[]) {
    assert.ok([...compressionSteps(kind, 73)].every(([edge, quality]) => edge <= 73 && quality >= 0.6));
  }
});
test("health documents retain detail even if over budget", () => {
  const steps = [...compressionSteps("health", 4000)];
  assert.deepEqual(steps, [
    [1920, 0.78],
    [1920, 0.72],
    [1920, 0.7],
    [1632, 0.7],
    [1600, 0.7],
  ]);
  assert.deepEqual([...compressionSteps("health", 1200)].at(-1), [1200, 0.7]);
});
