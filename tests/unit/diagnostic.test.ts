import assert from "node:assert/strict";
import { test } from "node:test";

import { at, bySurface, rhythmOf, screenOf, summarise, type Gesture } from "@/diagnostic/summary";

const gesture = (over: Partial<Gesture>): Gesture => ({
  screen: "/", surface: "card stack", held: 300, travel: 200, turns: 0, moves: 20, under: [], after: [], heard: [], answered: [], ...over,
});

test("a screen's rhythm is its middle frame, whatever one long frame says", () => {
  assert.equal(rhythmOf([8.3, 8.4, 8.3, 90, 8.3]), 8.3);
  assert.equal(rhythmOf([]), 16.7, "nothing measured yet");
});

test("missed frames are counted against the screen's own rhythm", () => {
  const steady = summarise(Array(120).fill(8.3), 8.3);
  assert.equal(steady.perSecond, 120);
  assert.equal(steady.missed, 0);
  assert.equal(steady.stalls, 0);
  /* The same 60 a second is perfect on one screen and half of the other's. */
  assert.equal(summarise(Array(60).fill(16.7), 16.7).missed, 0);
  assert.equal(summarise(Array(60).fill(16.7), 8.3).missed, 60);
  assert.equal(summarise(Array(60).fill(16.7), 8.3).missedShare, 50);
});

test("a stop is one, and no gesture is no figure", () => {
  const s = summarise([16.7, 16.7, 120, 16.7], 16.7);
  assert.equal(s.stalls, 1);
  assert.equal(s.worst, 120);
  assert.equal(s.missed, 6);
  assert.deepEqual(summarise([], 16.7), { frames: 0, perSecond: 0, p50: 0, p95: 0, worst: 0, missed: 0, missedShare: 0, stalls: 0 });
  assert.equal(at([], 0.95), 0);
});

test("gestures on one surface are read together, under the finger and after it apart", () => {
  const all = bySurface([
    gesture({ under: [16.7, 16.7], after: [50.1], answered: [10] }),
    gesture({ under: [16.7], answered: [20, 30] }),
    gesture({ surface: "sheet", under: [33.4] }),
  ], 16.7);
  assert.deepEqual(Object.keys(all), ["card stack", "sheet"]);
  assert.equal(all["card stack"].gestures, 2);
  assert.equal(all["card stack"].underTheFinger.frames, 3);
  assert.equal(all["card stack"].afterIt.missed, 2);
  assert.equal(all["card stack"].moveAnswered.p50, 20);
  assert.equal(all.sheet.underTheFinger.missed, 1);
});

test("a report says which screen, never whose", () => {
  assert.equal(screenOf("/sitters/amina-b"), "/sitters/:id");
  assert.equal(screenOf("/messages/to/amina-b"), "/messages/to/:id");
  assert.equal(screenOf("/requests/req-123"), "/requests/:id");
  assert.equal(screenOf("/", "?view=explore&animal=pet-rex"), "/?view=explore");
  assert.equal(screenOf("/", "?animal=pet-rex"), "/");
});
