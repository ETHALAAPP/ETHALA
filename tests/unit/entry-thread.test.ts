import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { THREAD_ANCHOR, drawMs, loopPoints, samplePath, smoothPath, smoothSegments } from "@/components/entry/thread-geometry";

/* ETHALA 1.5 « Passer le fil » — the entry thread's geometry (proven in
   docs/design-studio/prototypes/p05-composition/entry/welcome.html). */

describe("the thread's loop", () => {
  test("17 samples, each with a unit direction, ending lower than it starts", () => {
    const pts = loopPoints(100, 50, 1);
    assert.equal(pts.length, 17);
    for (const p of pts) assert.ok(Math.abs(Math.hypot(p.u!.x, p.u!.y) - 1) < 1e-9);
    assert.ok(pts[16].y > pts[0].y);
  });

  test("mirrors in Arabic: the same loop turning the other way", () => {
    const ltr = loopPoints(100, 50, 1);
    const rtl = loopPoints(100, 50, -1);
    ltr.forEach((p, i) => {
      assert.ok(Math.abs(p.x - 100 + (rtl[i].x - 100)) < 1e-9, "x mirrored about the centre");
      assert.ok(Math.abs(p.y - rtl[i].y) < 1e-9, "y unchanged");
    });
  });
});

describe("the smooth path", () => {
  test("one move, then one cubic per segment, through every point", () => {
    const d = smoothPath([
      { x: 0, y: 0 },
      { x: 10, y: 20 },
      { x: 30, y: 25 },
    ]);
    assert.match(d, /^M 0 0 C [^C]+ 10 20 C [^C]+ 30 25$/);
  });

  test("a point's own direction is honoured (no corner where the loop joins)", () => {
    const d = smoothPath([
      { x: 0, y: 0, u: { x: 1, y: 0 } },
      { x: 30, y: 0 },
    ]);
    /* chord 30, direction (1, 0): the first control point is a third along. */
    assert.match(d, /^M 0 0 C 10 0 /);
  });
});

describe("timing and anchors", () => {
  test("a section draws in 420 to 1100 ms, from the distance left", () => {
    assert.equal(drawMs(0, 0.1), 420);
    assert.equal(drawMs(0, 0.5), 750);
    assert.equal(drawMs(0, 1), 1100);
  });

  test("anchors are fractions of the unmirrored pictures", () => {
    for (const v of Object.values(THREAD_ANCHOR)) {
      for (const n of Array.isArray(v) ? v : [v]) assert.ok(n >= 0 && n <= 1);
    }
  });
});

/* ETHALA 1.5 Phase 12 (performance): the hook found its marks with up to
   1 200 `getPointAtLength` calls per rebuild (~130 ms each at 1× CPU on
   /welcome). The path is now sampled once from its own Béziers. */
describe("sampling the path", () => {
  const line = [{ x: 0, y: 0 }, { x: 0, y: 100 }, { x: 0, y: 300 }];

  test("the segments are the path: same string either way", () => {
    const pts = [{ x: 0, y: 0 }, { x: 40, y: 80 }, ...loopPoints(120, 120, 1), { x: 60, y: 400 }];
    let d = `M 0 0`;
    for (const [, c1, c2, p2] of smoothSegments(pts)) d += ` C ${[c1, c2, p2].map((p) => `${Math.round(p.x * 10) / 10} ${Math.round(p.y * 10) / 10}`).join(" ")}`;
    assert.equal(d, smoothPath(pts));
  });

  test("a straight thread measures its own length", () => {
    const s = samplePath(smoothSegments(line));
    assert.ok(Math.abs(s.total - 300) < 0.5, `total ${s.total}`);
  });

  test("near: the fraction of the closest point, never before `from`", () => {
    const s = samplePath(smoothSegments(line));
    assert.ok(Math.abs(s.near({ x: 50, y: 150 }, 0) - 0.5) < 0.01);
    assert.ok(s.near({ x: 0, y: 30 }, 0.6) >= 0.6);
  });

  test("downTo: the first fraction at which the thread reaches a height", () => {
    const s = samplePath(smoothSegments(line));
    assert.ok(Math.abs(s.downTo(75) - 0.25) < 0.01);
    assert.equal(s.downTo(1000), 1);
  });
});
