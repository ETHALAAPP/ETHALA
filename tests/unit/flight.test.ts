import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { DECK, plot, settle } from "@/lib/deck-motion";
import { AHEAD, keySamples, sleepBefore } from "@/lib/flight";
import { quietWhile } from "@/lib/still-screen";
import { WHEEL, courseAt, courseTime, landing, momentsOf, plotCourse } from "@/lib/wheel-stack";

describe("a card's release, known in advance", () => {
  const spring = plotCourse({ pos: 2.4, velocity: 0, energy: 0 }, { mode: "spring", target: 2, omega: WHEEL.snapOmega });

  test("it begins where the finger let go and ends on the card, at rest", () => {
    assert.equal(spring.pos[0], 2.4);
    assert.equal(spring.pos.at(-1), 2);
    assert.equal(spring.energy.at(-1), 0);
    assert.equal(spring.pos.length, spring.energy.length);
    assert.ok(courseTime(spring) > 0.1 && courseTime(spring) < 2, `${courseTime(spring)} s`);
    assert.deepEqual(courseAt(spring, 99), { pos: 2, velocity: 0, energy: 0 });
  });

  test("a snap never passes its card", () => {
    spring.pos.forEach((pos, i) => assert.ok(pos >= 2 - 1e-9 && (i === 0 || pos <= spring.pos[i - 1] + 1e-9)));
  });

  test("a throw follows the landing it was planned with", () => {
    const duration = 0.6;
    const glide = plotCourse({ pos: 1, velocity: 12, energy: 1 }, { mode: "glide", target: 5, from: 1, elapsed: 0, duration });
    for (const t of [0.1, 0.25, 0.5]) {
      assert.ok(Math.abs(courseAt(glide, t).pos - landing(1, 5, duration, t).pos) < 0.01, `at ${t}`);
    }
  });

  test("flung past an end, it is carried there, goes a little further and comes back", () => {
    const fling = plotCourse({ pos: 5, velocity: -38, energy: 1 }, { mode: "decay", target: 0 });
    const deepest = Math.min(...fling.pos), turn = fling.pos.indexOf(deepest);
    assert.equal(fling.pos.at(-1), 0);
    assert.ok(deepest < -0.05 && deepest > -WHEEL.rubberReach, `${deepest}`);
    fling.pos.forEach((pos, i) => assert.ok(i === 0 || (i <= turn ? pos <= fling.pos[i - 1] : pos >= fling.pos[i - 1])));
    /* Until the end it slows down as any throw does. */
    const before = fling.pos.findIndex((pos) => pos < 1);
    assert.ok(Math.abs(courseAt(fling, before * fling.dt).velocity - (-38 + (5 - fling.pos[before]) / WHEEL.tau)) < 0.8);
  });

  test("caught on the way, it gives the position and the speed it had", () => {
    const caught = courseAt(spring, 0.05);
    assert.ok(caught.pos < 2.4 && caught.pos > 2);
    assert.ok(caught.velocity < 0);
    const later = courseAt(spring, 0.051);
    assert.ok(Math.abs((later.pos - caught.pos) / 0.001 - caught.velocity) < 0.2);
  });
});

describe("a page's landing, known in advance", () => {
  test("from the finger to its place, one sample at every 120th of a second", () => {
    const path = settle(-150, -390, -0.8);
    const course = plot(path);
    assert.equal(course[0], -150);
    assert.equal(course.at(-1), -390);
    course.slice(1, -1).forEach((x, i) => assert.ok(Math.abs(x - path((i + 1) * DECK.sample).x) < 1e-9));
    assert.ok(course.length > 10 && course.length < 200, `${course.length} samples`);
  });
});

describe("the samples kept for the browser", () => {
  const curve = Array.from({ length: 121 }, (_, i) => 100 * Math.exp(-i / 20));
  const between = (kept: number[], values: number[]) => {
    let worst = 0;
    for (let k = 1; k < kept.length; k++) {
      const [a, b] = [kept[k - 1], kept[k]];
      for (let i = a; i <= b; i++) worst = Math.max(worst, Math.abs(values[a] + ((values[b] - values[a]) * (i - a)) / (b - a) - values[i]));
    }
    return worst;
  };

  test("never further from the movement than allowed, both ends kept", () => {
    const kept = keySamples([{ values: curve, within: 0.35 }], curve.length);
    assert.equal(kept[0], 0);
    assert.equal(kept.at(-1), 120);
    assert.ok(kept.length < 40, `${kept.length} kept`);
    assert.ok(between(kept, curve) <= 0.35 + 1e-9);
  });

  test("the strictest track decides, and a straight line keeps few", () => {
    const line = curve.map((_, i) => i);
    assert.ok(keySamples([{ values: line, within: 0.01 }], 121).length <= 7);
    const both = keySamples([{ values: line, within: 1 }, { values: curve, within: 0.1 }], 121);
    assert.ok(between(both, curve) <= 0.1 + 1e-9);
  });
});

test("a page that waits navigates nowhere, and does again once its turn comes", () => {
  const went: unknown[] = [];
  const navigator = { createHref: () => "/here", go: (d: number) => went.push(d), push: (to: unknown) => went.push(to), replace: (to: unknown) => went.push(to) };
  let waiting = true;
  const quiet = quietWhile({ basename: "/", navigator, static: false } as unknown as Parameters<typeof quietWhile>[0], () => waiting).navigator;
  quiet.push("/a");
  quiet.replace("/b");
  quiet.go(-1);
  assert.deepEqual(went, []);
  assert.equal(quiet.createHref("/x"), "/here");
  waiting = false;
  quiet.push("/a");
  quiet.go(-1);
  assert.deepEqual(went, ["/a", -1]);
});

/* Which card lies on which, as the stack draws it: by distance to the front,
   the later card first when two are as far (`order` in `use-sitter-loop.ts`). */
const orderAt = (pos: number, last = 40) => {
  const from = Math.max(0, Math.ceil(pos - 2.5)), to = Math.min(last, Math.floor(pos + 2.5));
  return Array.from({ length: to - from + 1 }, (_, k) => from + k).sort((a, b) => Math.abs(a - pos) - Math.abs(b - pos) || b - a).join();
};

describe("when a movement being played has to be looked at", () => {
  const courses = {
    "one card forward": plotCourse({ pos: 2.3, velocity: 9, energy: 0.4 }, { mode: "spring", target: 3, omega: WHEEL.snapOmega }),
    "one card back, from rest": plotCourse({ pos: 3, velocity: 0, energy: 0 }, { mode: "spring", target: 2, omega: WHEEL.snapOmega }),
    "the end of a throw": plotCourse({ pos: 11.2, velocity: 18, energy: 1 }, { mode: "glide", target: 14, from: 11.2, elapsed: 0, duration: 0.39 }),
    "back from past an end": plotCourse({ pos: -0.4, velocity: 0, energy: 0.3 }, { mode: "spring", target: 0, omega: WHEEL.edgeOmega }),
    "already there": plotCourse({ pos: 5, velocity: 0, energy: 0.6 }, { mode: "spring", target: 5, omega: WHEEL.snapOmega }),
  };

  for (const [name, course] of Object.entries(courses)) {
    test(`the order of the cards changes at those moments and at no other: ${name}`, () => {
      const moments = momentsOf(course), end = courseTime(course);
      assert.deepEqual([...moments].sort((a, b) => a - b), moments);
      assert.ok(moments.every((t) => t >= 0 && t <= end));
      /* Between two of them: one order. (Read at a two-thousandth of a second.) */
      const edges = [0, ...moments, end];
      for (let k = 1; k < edges.length; k++) {
        const seen = new Set<string>();
        for (let t = edges[k - 1] + 1e-6; t < edges[k] - 1e-6; t += 1 / 2000) seen.add(orderAt(courseAt(course, t).pos));
        assert.ok(seen.size <= 1, `${name}, ${edges[k - 1]} → ${edges[k]}: ${[...seen].join(" | ")}`);
      }
    });
  }

  test("a card brought to the front leaves the page alone most of the way", () => {
    const course = courses["one card forward"], moments = momentsOf(course);
    assert.ok(moments.length <= 2, moments.join());
    const gaps = moments.map((t, k) => t - (moments[k - 1] ?? 0));
    assert.ok(Math.max(...gaps) > 0.3, gaps.join());
  });

  test("the page wakes ahead of the moment, and does not lie down for nothing", () => {
    assert.equal(sleepBefore(400), 400 - AHEAD);
    assert.equal(sleepBefore(AHEAD), 0);
    assert.equal(sleepBefore(2 * AHEAD), 0);
    assert.equal(sleepBefore(-3), 0);
  });
});
