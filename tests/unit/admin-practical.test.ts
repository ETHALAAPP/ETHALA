import { test } from "node:test";
import assert from "node:assert/strict";
import { nextPending } from "@/pages/admin/admin-rows";
test("continue in the filtered order, wrapping once and skipping completed or removed files", () => {
  const order = ["e", "c", "b", "a"];
  assert.deepEqual(nextPending(order, "c", ["z", "a", "e"]), ["a", "e"]);
  assert.deepEqual(nextPending(order, "a", ["a", "e", "c"]), ["e", "c"]);
  assert.deepEqual(nextPending(order, "c", ["z", "c"]), []);
});

import { shortcut } from "@/pages/admin/keyboard";
test("keys never trigger during input, confirmation, composition or modified shortcuts", () => {
  const key = { key: "j" };
  assert.equal(shortcut(key), "next");
  for (const extra of [
    { typing: true },
    { dialog: true },
    { ctrlKey: true },
    { metaKey: true },
    { altKey: true },
    { isComposing: true },
    { repeat: true },
  ]) {
    assert.equal(shortcut({ ...key, ...extra }), undefined);
  }
  assert.equal(shortcut({ key: "ArrowLeft", rtl: true }), "forward");
  assert.equal(shortcut({ key: "ArrowLeft" }), "back");
  assert.equal(shortcut({ key: "Enter" }), undefined);
});
