import assert from "node:assert/strict";
import { test } from "node:test";

import { arriving, nameOf, wasSeen } from "@/lib/seen-images";

const photo = (fill: string, end: string) => `data:image/jpeg;base64,${fill.repeat(90_000)}${end}`;

test("a file of the app is known by its address", () => {
  assert.equal(nameOf("/assets/dog-192.webp"), "/assets/dog-192.webp");
});

test("a photograph is known by a short name, not by its hundred thousand letters", () => {
  assert.ok(nameOf(photo("A", "xyz=")).length < 200);
  assert.equal(nameOf(photo("A", "xyz=")), nameOf(photo("A", "xyz=")));
});

test("two photographs of the same length are not taken for one another", () => {
  assert.notEqual(nameOf(photo("A", "xyz=")), nameOf(photo("B", "xyz=")));
  assert.notEqual(nameOf(photo("A", "xyz=")), nameOf(photo("A", "abc=")));
});

test("a picture never shown is asked for beside the page, near the screen when it can wait", () => {
  assert.equal(wasSeen("/assets/cat-192.webp"), false);
  assert.equal(wasSeen(undefined), false);
  assert.deepEqual(arriving("/assets/cat-192.webp"), { decoding: "async" });
  assert.deepEqual(arriving("/assets/cat-192.webp", true), { loading: "lazy", decoding: "async" });
});
