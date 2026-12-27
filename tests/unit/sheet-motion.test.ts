import assert from "node:assert/strict";
import { test } from "node:test";

import { DECK } from "@/lib/deck-motion";
import { courseSpan, pullOf, restOf, SHEET, sheetCourse, veilOf } from "@/lib/sheet-motion";

const TRAVEL = 500;

test("a downward pull takes the sheet only when nothing is left to scroll back", () => {
  assert.equal(pullOf(0, 2, true), "wait");
  assert.equal(pullOf(1, 8, true), "sheet");
  assert.equal(pullOf(1, 8, false), "content");
  assert.equal(pullOf(1, -8, true), "content", "upward is reading");
  assert.equal(pullOf(9, 3, true), "content", "sideways is something else's");
});

test("a lowered sheet is raised by an upward pull", () => {
  assert.equal(pullOf(0, -8, true, 1), "sheet");
  assert.equal(pullOf(0, 8, true, 1), "content");
});

test("a slow release goes by the place", () => {
  assert.equal(restOf(TRAVEL * SHEET.share - 1, 0, TRAVEL, 0), 0);
  assert.equal(restOf(TRAVEL * SHEET.share + 1, 0, TRAVEL, 0), 1);
  assert.equal(restOf(TRAVEL * (1 - SHEET.share) - 1, 0, TRAVEL, 1), 0);
  assert.equal(restOf(TRAVEL - 5, 0, TRAVEL, 1), 1);
});

test("a quick one goes by the finger, either way", () => {
  assert.equal(restOf(40, 0.9, TRAVEL, 0), 1, "a flick is enough");
  assert.equal(restOf(400, -0.9, TRAVEL, 0), 0, "pushed back up, it stays");
  assert.equal(restOf(6, 0.9, TRAVEL, 0), 0, "a finger that hardly moved threw nothing");
});

test("it starts where the finger left it, at the finger's own speed", () => {
  const speed = 1.2;
  for (const to of [0, 1] as const) {
    const course = sheetCourse(200, to, to ? speed : -speed, TRAVEL);
    assert.equal(course[0], 200);
    const first = (course[1] - course[0]) / DECK.sample;
    assert.ok(Math.abs(Math.abs(first) - speed) < 0.35, `first step at ${first.toFixed(2)} px/ms`);
    assert.equal(course.at(-1), to ? TRAVEL : 0);
  }
});

test("it never passes its raised place, nor turns round on its way out", () => {
  for (const speed of [-6, -1, 0, 1, 3]) assert.ok(sheetCourse(300, 0, speed, TRAVEL).every((y) => y >= 0), `raised at ${speed}`);
  for (const speed of [-1, 0, 1, 6]) {
    const out = sheetCourse(120, 1, speed, TRAVEL);
    assert.ok(out.every((y, i) => i === 0 || y >= out[i - 1]), `out at ${speed}`);
    assert.ok(out.every((y) => y <= TRAVEL));
  }
});

test("leaving is short: the page behind is waited for", () => {
  assert.ok(courseSpan(sheetCourse(0, 1, 0, TRAVEL)) < 260);
  assert.ok(courseSpan(sheetCourse(200, 1, 1.5, TRAVEL)) < 200);
  assert.ok(courseSpan(sheetCourse(200, 0, 0, TRAVEL)) < 480);
});

test("under a finger, the veil goes with the sheet", () => {
  assert.equal(veilOf(0, TRAVEL), 1);
  assert.equal(veilOf(TRAVEL / 2, TRAVEL), 0.5);
  assert.equal(veilOf(TRAVEL, TRAVEL), 0);
});

test("caught on its way, the veil goes on from where it is, to both ends", () => {
  /* Released by itself it clears more slowly than the sheet leaves. */
  const caught = { y: 400, veil: 0.7 };
  assert.equal(veilOf(400, TRAVEL, caught), 0.7, "nothing jumps under the finger");
  assert.equal(veilOf(0, TRAVEL, caught), 1);
  assert.equal(veilOf(TRAVEL, TRAVEL, caught), 0);
  for (let y = 1; y <= TRAVEL; y += 1) assert.ok(veilOf(y, TRAVEL, caught) <= veilOf(y - 1, TRAVEL, caught), `at ${y}`);
});

test("caught at an end with the veil still on its way, it waits there", () => {
  assert.equal(veilOf(0, TRAVEL, { y: 0, veil: 0.8 }), 0.8);
  assert.equal(veilOf(TRAVEL, TRAVEL, { y: TRAVEL, veil: 0.3 }), 0.3);
});
