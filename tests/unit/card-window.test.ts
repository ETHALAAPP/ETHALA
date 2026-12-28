import { test } from "node:test";
import assert from "node:assert/strict";

import { NEAR, heaviest, nextCards } from "@/lib/card-window";

/* Which cards of a stack exist. What it costs has to depend on what is seen
   and on what comes next, never on how many there are. */

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, k) => from + k);
/** Asks until there is nothing left to do, as a stack at rest does. */
const settle = (cards: number[], ask: Omit<Parameters<typeof nextCards>[1], "trim">) => {
  const steps: number[][] = [];
  for (let at: number[] | null = cards; at; at = nextCards(at, { ...ask, trim: true })) {
    steps.push(at);
    assert.ok(steps.length < 200, "never settles");
  }
  return steps;
};

test("at rest, the front card and its neighbours, whatever the size of the collection", () => {
  for (const n of [100, 500, 100_000]) {
    const last = settle([40, 41, 42], { n, centres: [40], must: [38, 42], keep: [] }).at(-1)!;
    assert.deepEqual(last, range(40 - NEAR, 40 + NEAR));
  }
});

test("a small collection is whole", () => {
  const last = settle([0, 1, 2], { n: 8, centres: [0], must: [0, 2], keep: [] }).at(-1)!;
  assert.deepEqual(last, range(0, 7));
});

test("the first and the last card are ends", () => {
  assert.deepEqual(settle([0, 1, 2], { n: 100, centres: [0], must: [0, 2], keep: [] }).at(-1), range(0, NEAR));
  assert.deepEqual(settle([97, 98, 99], { n: 100, centres: [99], must: [97, 99], keep: [] }).at(-1), range(99 - NEAR, 99));
});

test("what is in sight comes at once; the rest one card at a time, the nearest first", () => {
  assert.deepEqual(nextCards([10, 11], { n: 100, centres: [12], must: [10, 14], keep: [], trim: true }), range(10, 14));
  assert.deepEqual(nextCards(range(10, 14), { n: 100, centres: [12], must: [10, 14], keep: [], trim: true }), range(10, 15));
  const steps = settle([48, 49, 50, 51, 52], { n: 100, centres: [50], must: [48, 52], keep: [] });
  steps.slice(1).forEach((step, i) => assert.ok(step.length - steps[i].length <= 1, `${steps[i].length} → ${step.length}`));
});

test("a card that was left far behind goes with the one that comes", () => {
  const cards = range(50 - NEAR, 50 + NEAR);
  const next = nextCards(cards, { n: 100, centres: [51], must: [49, 53], keep: [], trim: true })!;
  assert.deepEqual(next, range(51 - NEAR, 51 + NEAR));
});

test("the cards that must stay, stay: the heaviest, and the one that answers", () => {
  const last = settle(range(0, 4), { n: 100, centres: [50], must: [48, 52], keep: [3, 90] }).at(-1)!;
  assert.deepEqual(last, [3, ...range(50 - NEAR, 50 + NEAR), 90]);
});

test("going far, only the destination is made ready; what is there stays until the end", () => {
  const start = range(0, NEAR), ask = { n: 500, centres: [300], must: null, keep: [] };
  const once = nextCards(start, { ...ask, trim: false })!;
  assert.deepEqual(once, [...start, 300]);
  let cards: number[] | null = once, last = once;
  while ((cards = nextCards(cards, { ...ask, trim: false }))) last = cards;
  assert.deepEqual(last, [...start, ...range(300 - NEAR, 300 + NEAR)]);
});

test("nothing to do says so, and the order is the collection's", () => {
  assert.equal(nextCards(range(50 - NEAR, 50 + NEAR), { n: 100, centres: [50], must: [48, 52], keep: [], trim: true }), null);
  const next = nextCards([60, 61], { n: 100, centres: [62], must: [60, 64], keep: [2], trim: true })!;
  assert.deepEqual(next, [...next].sort((a, b) => a - b));
  assert.equal(new Set(next).size, next.length);
});

test("between two cards, both sides are near", () => {
  const last = settle([10, 11], { n: 100, centres: [10.5], must: [8, 13], keep: [] }).at(-1)!;
  assert.deepEqual(last, range(Math.ceil(10.5 - NEAR), Math.floor(10.5 + NEAR)));
});

test("the heaviest cards, the first of two as heavy", () => {
  assert.deepEqual(heaviest([3, 9, 1, 9, 4], 2), [1, 3]);
  assert.deepEqual(heaviest([5, 5, 5], 2), [0, 1]);
  assert.deepEqual(heaviest([5], 2), [0]);
  assert.deepEqual(heaviest([], 2), []);
});

test("a throw finds its cards in the order it passes them, then those around its end", () => {
  const thrown = (cards: number[], route: [number, number]) =>
    nextCards(cards, { n: 100, centres: [route[0], route[1]], must: null, route, keep: [], trim: false });
  assert.deepEqual(thrown([0, 1, 2, 3, 4], [0, 18]), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(thrown([30, 31, 32], [31, 12]), [29, 30, 31, 32]);
  /* Passed already: not worth making any more. */
  assert.deepEqual(thrown([0, 1, 2, 3, 4], [9.4, 18]), [0, 1, 2, 3, 4, 10]);
  const all = Array.from({ length: 19 }, (_, i) => i);
  assert.deepEqual(thrown(all, [0, 18]), [...all, 19]);
});
