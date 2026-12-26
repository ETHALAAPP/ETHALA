import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { deckSlots, restingSearch, slotAt } from "@/components/layout/deck/deck-slots";
import { workspaceDestinations } from "@/components/layout/workspace-nav";
import { DECK, landing, pageOffset, resist, settle, speedometer } from "@/lib/deck-motion";
import { GESTURE, lockAxis } from "@/lib/gesture-axis";
import type { DemoState } from "@/state/demo/reducer";

const W = 390;

describe("which way a finger goes", () => {
  test("nothing is decided under the lock distance", () => assert.equal(lockAxis(GESTURE.lock - 1, 0), "pending"));
  test("horizontal has to win clearly", () => {
    assert.equal(lockAxis(20, 5), "x");
    assert.equal(lockAxis(-20, 5), "x");
    assert.equal(lockAxis(20, 16), "y");
    assert.equal(lockAxis(3, 14), "y");
  });
});

describe("a page under the finger", () => {
  test("one pixel for one pixel, up to a whole page", () => {
    for (const dx of [-390, -200, -1, 0, 1, 200, 390]) assert.equal(pageOffset(dx, W, true, true), dx);
    assert.equal(pageOffset(-500, W, true, true), -W);
  });
  test("past the last page it gives less and less, and never leaves", () => {
    const pulls = [10, 100, 200, 390].map((d) => pageOffset(d, W, false, true));
    pulls.forEach((x, i) => assert.ok(x > 0 && x < W / 2 && (i === 0 || x > pulls[i - 1])));
    assert.ok(pulls[1] - pulls[0] > pulls[3] - pulls[2] - (90 * DECK.give));
    assert.equal(resist(-100, W), -resist(100, W));
  });
});

describe("where it lands", () => {
  test("slow: the nearer page, past the share of the width", () => {
    assert.equal(landing(-W * DECK.share - 1, 0, W, true, true), 1);
    assert.equal(landing(-W * DECK.share + 1, 0, W, true, true), 0);
    assert.equal(landing(W * 0.6, 0, W, true, true), -1);
  });
  test("quick: where the finger was going, forwards and back", () => {
    assert.equal(landing(-30, -0.8, W, true, true), 1);
    assert.equal(landing(-300, 0.8, W, true, true), 0);
  });
  test("nowhere to go: it stays", () => {
    assert.equal(landing(80, 2, W, false, true), 0);
    assert.equal(landing(-300, -2, W, true, false), 0);
  });
});

describe("the movement after the finger", () => {
  test("starts at the finger's place and speed", () => {
    const path = settle(-200, -W, -1.2);
    assert.equal(path(0).x, -200);
    assert.ok(Math.abs((path(1).x + 200) / 1 + 1.2) < 0.05);
  });
  test("lands, without showing what is beyond the page", () => {
    for (const speed of [-6, -2, -0.4, 0, 0.6]) {
      const path = settle(-150, -W, speed);
      for (let ms = 0; ms < 900; ms += 4) assert.ok(path(ms).x >= -W - 0.01, `${speed} at ${ms}`);
      assert.deepEqual(path(900), { x: -W, done: true });
    }
  });
});

describe("the finger's speed", () => {
  test("is that of its last moments", () => {
    const s = speedometer();
    for (let t = 0; t <= 200; t += 10) s.add(t < 120 ? 0 : (t - 120) * 0.5, t);
    assert.ok(Math.abs(s.read(200) - 0.5) < 0.01);
  });
  test("is nothing once it has rested", () => {
    const s = speedometer();
    s.add(0, 0);
    s.add(60, 40);
    assert.equal(s.read(40 + DECK.rest + 1), 0);
  });
});

describe("the pages of the bar", () => {
  const nav = { entered: true, sitterSpace: true };
  const names = (space: "owner" | "sitter", phone: boolean) => deckSlots(space, workspaceDestinations(space, nav), phone).map((s) => [s.path, s.view].filter(Boolean).join(" "));

  test("follow the bar, each screen's views in their order", () => {
    assert.deepEqual(names("owner", true), ["/ animals", "/ explore", "/owner/requests received", "/owner/requests sent", "/owner/requests validated", "/messages", "/notifications", "/account"]);
    assert.deepEqual(names("sitter", true), ["/sitter/feed", "/sitter/requests received", "/sitter/requests sent", "/sitter/requests validated", "/messages", "/notifications", "/account"]);
    assert.ok(!names("owner", false).includes("/notifications"));
  });
  test("an address is one of them, or none", () => {
    const slots = deckSlots("owner", workspaceDestinations("owner", nav), true);
    const state = { requests: [], posts: [], proposals: [] } as unknown as DemoState;
    const at = (pathname: string, search = "") => slots[slotAt(slots, { pathname, search }, state)]?.key.split(" ").slice(1).join(" ");
    assert.equal(at("/", "?view=explore&care=walk"), "/ explore");
    assert.equal(at("/owner/requests/"), "/owner/requests received");
    assert.equal(at("/owner/requests", "?tab=validated"), "/owner/requests validated");
    assert.equal(at("/settings"), undefined);
    assert.equal(at("/messages/conv-1"), undefined);
  });
  test("a page that waits has nothing open over it, and keeps its criteria", () => {
    assert.equal(restingSearch({ path: "/", view: "explore" }, "?view=explore&care=walk"), "?view=explore&care=walk");
    assert.equal(restingSearch({ path: "/", view: "animals" }, "?animal=pet-1"), "");
    assert.equal(restingSearch({ path: "/owner/requests", view: "sent" }, "?tab=sent&open=request%3A1"), "?tab=sent");
    assert.equal(restingSearch({ path: "/owner/requests", view: "received" }, ""), "?tab=received");
  });
});
