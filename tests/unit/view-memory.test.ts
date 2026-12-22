import test from "node:test";
import assert from "node:assert/strict";

import {
  forgetViews, lastAddress, lastScroll, lastView, parseViews, readExploreView, readMapView, rememberScreen, serializeViews, viewIn,
  writeExploreView, writeMapView,
} from "@/lib/view-memory";

/* C02 — a screen is found again as it was left. The memory is per browser tab
   and works without storage (Node has no sessionStorage), which is also what a
   browser that blocks it gives. */

test("a stored memory comes back whole", () => {
  const views = {
    last: { "/": "?view=explore&care=boarding", "/#explore": "?view=explore&care=boarding" },
    scroll: { "/?view=explore&care=boarding": 640 },
    explore: { owner: { key: "boarding", selected: "amina-b", card: "karim-t" } },
    maps: { owner: { center: [3.05, 36.75] as [number, number], zoom: 12.5, frame: "a,b" } },
  };
  assert.deepEqual(parseViews(serializeViews(views)), views);
});

test("anything foreign, damaged or from another version is ignored", () => {
  const nothing = { last: {}, scroll: {}, explore: {}, maps: {} };
  for (const raw of [null, "", "{", "[]", "3", '"x"', '{"v":0,"last":{"/":""}}', '{"last":{"/":""}}']) {
    assert.deepEqual(parseViews(raw), nothing, String(raw));
  }
  const read = parseViews(JSON.stringify({
    v: 1,
    last: { "/": "?tab=sent", "//evil.example": 3, "javascript:x": "?a", "/messages": "https://evil.example" },
    scroll: { "/": -4, "/a": "12", "/b": 12.6, "/c": 1e12 },
    explore: { owner: { key: "k", selected: "", card: null }, sitter: { key: "k", selected: null, card: "p1" } },
    maps: { owner: { center: [500, 0], zoom: 3, frame: null }, sitter: { center: [3, 36], zoom: 99, frame: null }, ok: { center: [3, 36], zoom: 9, frame: null } },
  }));
  assert.deepEqual(read, {
    last: { "/": "?tab=sent" },
    scroll: { "/b": 13 },
    explore: { sitter: { key: "k", selected: null, card: "p1" } },
    maps: { ok: { center: [3, 36], zoom: 9, frame: null } },
  });
});

test("a screen gives back its address, its scroll and each of its views", () => {
  forgetViews();
  assert.equal(lastAddress("/owner/requests"), "/owner/requests");
  assert.equal(lastAddress("/", "/?view=explore"), "/?view=explore", "a screen never opened takes the default given");

  rememberScreen({ pathname: "/owner/requests", search: "?tab=sent" }, 320);
  rememberScreen({ pathname: "/owner/requests", search: "?tab=accepted" }, 0);
  assert.equal(lastAddress("/owner/requests"), "/owner/requests?tab=accepted");
  assert.equal(lastView("/owner/requests", "sent"), "?tab=sent");
  assert.equal(lastView("/owner/requests", "received"), null);
  assert.equal(lastScroll({ pathname: "/owner/requests", search: "?tab=sent" }), 320);
  assert.equal(lastScroll({ pathname: "/owner/requests", search: "" }), 0);
  assert.equal(viewIn("?tab=sent&x=1"), "sent");
});

test("an address that already says what to show is an explicit choice", () => {
  forgetViews();
  rememberScreen({ pathname: "/messages", search: "?tab=notifications" }, 10);
  assert.equal(lastAddress("/messages?tab=conversations"), "/messages?tab=conversations");
});

test("a confirmation said once is not said again on the way back", () => {
  forgetViews();
  rememberScreen({ pathname: "/owner/posts/p1", search: "?published=1" }, 0);
  assert.equal(lastAddress("/owner/posts/p1"), "/owner/posts/p1");
  rememberScreen({ pathname: "/owner/requests", search: "?tab=sent&proposed=1" }, 0);
  assert.equal(lastAddress("/owner/requests"), "/owner/requests?tab=sent");
});

test("the cards belong to one search, each map to its own explorer", () => {
  forgetViews();
  writeExploreView("owner", { key: "boarding", selected: "amina-b", card: "amina-b" });
  assert.equal(readExploreView("owner", "boarding")?.card, "amina-b");
  assert.equal(readExploreView("owner", "walk"), null, "another search starts at its own first card");
  writeMapView("owner", { center: [3, 36], zoom: 11, frame: null });
  assert.equal(readMapView("owner")?.zoom, 11);
  assert.equal(readMapView("sitter"), null);
});

test("the memory stays small, and leaves nothing to the next person", () => {
  forgetViews();
  for (let i = 0; i < 100; i++) rememberScreen({ pathname: `/sitters/s${i}`, search: "" }, i + 1);
  assert.equal(lastScroll({ pathname: "/sitters/s0", search: "" }), 0, "the oldest is forgotten");
  assert.equal(lastScroll({ pathname: "/sitters/s99", search: "" }), 100);
  forgetViews();
  assert.equal(lastScroll({ pathname: "/sitters/s99", search: "" }), 0);
});
