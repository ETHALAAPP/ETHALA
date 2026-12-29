import { test } from "node:test";
import assert from "node:assert/strict";
import { nextPending } from "@/pages/admin/admin-rows";
test("continue in the filtered order, wrapping once and skipping completed or removed files", () => {
  const order = ["e", "c", "b", "a"];
  assert.deepEqual(nextPending(order, "c", ["z", "a", "e"]), ["a", "e"]);
  assert.deepEqual(nextPending(order, "a", ["a", "e", "c"]), ["e", "c"]);
  assert.deepEqual(nextPending(order, "c", ["z", "c"]), []);
});
