import assert from "node:assert/strict";
import { test } from "node:test";

import { textChange } from "@/lib/text-change";

const whole = (after: string, c: ReturnType<typeof textChange>) => assert.equal(c.start + c.now + c.end, after);

test("only the words that differ move", () => {
  const c = textChange("8 pet-sitters", "5 pet-sitters");
  assert.deepEqual(c, { start: "", old: "8 ", now: "5 ", end: "pet-sitters" });
});

test("a month keeps its year, a new year changes both", () => {
  assert.equal(textChange("novembre 2026", "décembre 2026").end, "2026");
  assert.equal(textChange("décembre 2026", "janvier 2027").now, "janvier 2027");
});

test("Arabic words are never cut", () => {
  const after = "6 جليسين";
  const c = textChange("8 جليسين", after);
  assert.equal(c.now.trim(), "6");
  whole(after, c);
});

test("the new text is always whole", () => {
  for (const [a, b] of [["", "8 profils"], ["8 profils", ""], ["a a a", "a a"], ["a a", "a a a"], ["même", "même"]]) whole(b, textChange(a, b));
});
