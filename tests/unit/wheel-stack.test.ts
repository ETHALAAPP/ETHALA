import { test } from "node:test";
import assert from "node:assert/strict";

import { WHEEL, createWheelClassifier, display, fromFinger, landing, planDragRelease, planRelease, rubberBand, snapVelocity, toFinger, toRaw, unrubber } from "@/lib/wheel-stack";

test("the rubber band resists, never passes its reach, and inverts", () => {
  assert.equal(rubberBand(0), 0);
  assert.ok(rubberBand(0.2) < 0.2 && rubberBand(0.2) > 0);
  assert.ok(rubberBand(100) < WHEEL.rubberReach);
  assert.ok(rubberBand(-1) < 0);
  for (const x of [-2, -0.3, 0.05, 0.4, 3]) assert.ok(Math.abs(unrubber(rubberBand(x)) - x) < 1e-6);
});

test("inside the stack the finger maps 1:1; outside it is resisted", () => {
  assert.equal(display(2.4, 5), 2.4);
  assert.ok(display(-1, 5) > -1 && display(-1, 5) < 0);
  assert.ok(display(7, 5) < 7 && display(7, 5) > 5);
  assert.ok(Math.abs(toRaw(display(6.2, 5), 5) - 6.2) < 1e-6);
});

test("a slow release snaps to the nearest card without overshoot", () => {
  const plan = planRelease(2.3, 0, 9);
  assert.deepEqual(plan, { mode: "spring", target: 2, omega: WHEEL.snapOmega });
});

test("a throw projects to a card several steps away and lands on it in a finite time", () => {
  const plan = planRelease(1, 12, 20);
  assert.equal(plan.mode, "glide");
  if (plan.mode !== "glide") return;
  assert.ok(plan.target >= 5, `throw travelled to ${plan.target}`);
  assert.ok(plan.duration >= WHEEL.minGlide && plan.duration <= WHEEL.maxGlide);
  /* Leaves at the release speed, never passes the card, arrives at rest. */
  const at = (t: number) => landing(1, plan.target, plan.duration, t);
  const h = 1e-4;
  assert.ok(Math.abs((at(h).pos - at(0).pos) / h - 12) < 0.05, `left at ${(at(h).pos - at(0).pos) / h}`);
  let previous = 1;
  for (let t = 0; t <= plan.duration + 0.2; t += 0.01) {
    const { pos } = at(t);
    assert.ok(pos >= previous - 1e-9 && pos <= plan.target + 1e-9);
    previous = pos;
  }
  assert.equal(at(plan.duration).pos, plan.target);
  assert.equal(at(plan.duration).velocity, 0);
});

test("a small flick moves exactly one card; a hard throw travels with its speed", () => {
  assert.deepEqual(planDragRelease(0.2, 10, 9), { mode: "spring", target: 1, omega: WHEEL.snapOmega });
  assert.deepEqual(planDragRelease(0.2, -10, 9), { mode: "spring", target: 0, omega: WHEEL.snapOmega });
  assert.deepEqual(planDragRelease(3.6, 12, 9), { mode: "spring", target: 4, omega: WHEEL.snapOmega });
  assert.deepEqual(planDragRelease(4.4, -12, 9), { mode: "spring", target: 4, omega: WHEEL.snapOmega });
  /* A slow release still lands on the nearest card. */
  assert.deepEqual(planDragRelease(2.3, 0.4, 9), { mode: "spring", target: 2, omega: WHEEL.snapOmega });
  /* At the last card a flick forward has nowhere to go. */
  assert.deepEqual(planDragRelease(9, 10, 9), { mode: "spring", target: 9, omega: WHEEL.snapOmega });
  const thrown = planDragRelease(1, 30, 20);
  assert.equal(thrown.mode, "glide");
  if (thrown.mode === "glide") assert.ok(thrown.target >= 8, `throw travelled to ${thrown.target}`);
});

test("a snap keeps the release speed but never enough to overshoot", () => {
  assert.equal(snapVelocity(0.2, 1, 5, WHEEL.snapOmega), 5);
  assert.equal(snapVelocity(0.2, 1, 40, WHEEL.snapOmega), WHEEL.snapOmega * 0.8);
  assert.equal(snapVelocity(0.2, 0, -40, WHEEL.snapOmega), -WHEEL.snapOmega * 0.2);
  /* Moving away from the card: kept, the spring turns it round. */
  assert.equal(snapVelocity(0.2, 0, 3, WHEEL.snapOmega), 3);
});

test("the card under the finger follows it exactly (1:1)", () => {
  /* The stack's spacing curve, with each card's own offset (`short`). */
  const reach = (d: number) => (1 - 0.6 ** d) / 0.4;
  const extra = [0, 0.12, 0, 0.3, 0.05, 0, 0.2, 0, 0, 0.1];
  const shown = (d: number, card: number) => reach(d) + extra[Math.max(0, Math.min(9, card))] * Math.min(1, d);
  for (const anchor of [0, 5]) {
    for (const p of [-0.4, 0, 0.25, 0.99, 1, 3.7, 4.6, 5, 5.3, 7.9, 9.2]) {
      const back = fromFinger(toFinger(p, shown, anchor), shown, anchor);
      assert.ok(Math.abs(back - p) < 1e-6, `round trip at ${p} from ${anchor}: ${back}`);
    }
  }
  /* From the card it took, a finger travel of x steps moves that card by
     exactly x steps — forward and backward. */
  for (const x of [0.1, 0.36, 0.8]) {
    assert.ok(Math.abs(shown(fromFinger(3 + x, shown, 3) - 3, 3) - x) < 1e-6, `forward ${x}`);
    assert.ok(Math.abs(shown(3 - fromFinger(3 - x, shown, 3), 3) - x) < 1e-6, `backward ${x}`);
  }
  /* Continuous everywhere, including across card boundaries. */
  for (const f of [3, 3.4 + extra[3], 4.5, 6.2]) {
    assert.ok(Math.abs(fromFinger(f + 1e-7, shown, 3) - fromFinger(f - 1e-7, shown, 3)) < 1e-5, `continuous at ${f}`);
  }
  /* Without a spacing curve, the mapping is the identity. */
  assert.equal(fromFinger(toFinger(2.3)), 2.3);
});

test("a fling towards an end keeps its momentum into the rubber band", () => {
  assert.deepEqual(planRelease(8, 20, 9), { mode: "decay" });
  assert.deepEqual(planRelease(9.3, 0, 9), { mode: "spring", target: 9, omega: WHEEL.edgeOmega });
  assert.deepEqual(planRelease(-0.2, -3, 9), { mode: "spring", target: 0, omega: WHEEL.edgeOmega });
});

test("a release never lands beyond the first or the last card", () => {
  for (const v of [-40, -8, -1, 0, 1, 8, 40]) {
    for (const p of [0, 0.4, 4.6, 9]) {
      const plan = planRelease(p, v, 9);
      if (plan.mode !== "decay") assert.ok(plan.target >= 0 && plan.target <= 9);
    }
  }
});

test("mouse notches are told apart from a trackpad stream", () => {
  const classify = createWheelClassifier();
  assert.equal(classify({ deltaMode: 1, deltaY: 3, timeStamp: 0 }), "notch");
  assert.equal(classify({ deltaMode: 0, deltaY: 100, timeStamp: 500, wheelDeltaY: -120 }), "notch");
  assert.equal(classify({ deltaMode: 0, deltaY: 4.5, timeStamp: 1200 }), "trackpad");
  /* Within the same burst, a large trackpad delta stays a trackpad delta. */
  assert.equal(classify({ deltaMode: 0, deltaY: 60, timeStamp: 1216, wheelDeltaY: -180 }), "trackpad");
  assert.equal(classify({ deltaMode: 0, deltaY: 120, timeStamp: 1232, wheelDeltaY: -120 }), "trackpad");
  /* After a pause, a notch is a notch again. */
  assert.equal(classify({ deltaMode: 0, deltaY: 100, timeStamp: 2000, wheelDeltaY: -120 }), "notch");
  /* Page zoom or display scaling: a notch is no longer whole. */
  assert.equal(classify({ deltaMode: 0, deltaY: 76.19, timeStamp: 3000, wheelDeltaY: -91 }), "notch");
  assert.equal(classify({ deltaMode: 0, deltaY: 76.19, timeStamp: 3060, wheelDeltaY: -91 }), "notch");
  assert.equal(classify({ deltaMode: 0, deltaY: 133.33, timeStamp: 4000, wheelDeltaY: -160 }), "notch");
  /* Measured on a Windows mouse: 66.67 px per notch, legacy ±120. */
  assert.equal(classify({ deltaMode: 0, deltaY: 66.66666666666667, timeStamp: 5000, wheelDeltaY: -120 }), "notch");
  assert.equal(classify({ deltaMode: 0, deltaY: -133.33333333333334, timeStamp: 5030, wheelDeltaY: 240 }), "notch");
  /* Measured on a Windows precision touchpad: legacy equals the delta, even
     for a fast swipe's first, large event after a pause. */
  assert.equal(classify({ deltaMode: 0, deltaY: -148, timeStamp: 7000, wheelDeltaY: 148 }), "trackpad");
  assert.equal(classify({ deltaMode: 0, deltaY: 120, timeStamp: 8000, wheelDeltaY: -120 }), "trackpad");
});
