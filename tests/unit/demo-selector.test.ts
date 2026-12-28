import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createElement, type ReactElement } from "react";
import { renderToString } from "react-dom/server";

import { feedPosts, publicSitters } from "@/data/repository";
import { DemoStoreContext, createReader, sameFields, sameItems, useDemoActions, useDemoSelector } from "@/state/demo/context";
import { INITIAL_STATE, reducer, type DemoState } from "@/state/demo/reducer";
import type { DemoStore } from "@/state/demo/store";

const start = INITIAL_STATE;
const heart = (state: DemoState, id: string, on = true) => reducer(state, { type: "setFavoriteSitter", id, on });

describe("a part of the state, read by a screen that needs no other", () => {
  test("a save that does not concern it gives the very same value back", () => {
    const read = createReader<ReturnType<typeof publicSitters>>(sameItems), all = (s: DemoState) => publicSitters(s);
    const before = read(start, all);
    const after = heart(start, before[0].id);
    assert.notEqual(after, start);
    assert.notEqual(publicSitters(after), before, "read plainly, the list is a new one at every save");
    assert.equal(read(after, all), before);
  });

  test("a save that concerns it gives the new value", () => {
    const read = createReader<ReturnType<typeof publicSitters>>(sameItems), all = (s: DemoState) => publicSitters(s);
    const before = read(start, all);
    const blocked = { ...start, blockedSitters: [before[0].id] };
    assert.deepEqual(read(blocked, all).map((s) => s.id), before.slice(1).map((s) => s.id));
  });

  test("another question is answered at once, even about the same state", () => {
    const read = createReader<boolean>(Object.is);
    const state = heart(start, "a");
    assert.equal(read(state, (s) => s.favoriteSitters.includes("a")), true);
    assert.equal(read(state, (s) => s.favoriteSitters.includes("b")), false);
  });

  test("the requests a sitter can read stay the same list too", () => {
    const read = createReader<ReturnType<typeof feedPosts>>(sameItems);
    const before = read(start, feedPosts);
    assert.ok(before.length > 0);
    assert.equal(read(heart(start, "x"), feedPosts), before);
  });

  test("two lists, two records: the same when what they hold is", () => {
    const a = { id: 1 }, b = { id: 2 };
    assert.ok(sameItems([a, b], [a, b]));
    assert.ok(!sameItems([a, b], [b, a]));
    assert.ok(!sameItems([a], [a, b]));
    assert.ok(sameFields({ average: 4.5, count: 2 }, { average: 4.5, count: 2 }));
    assert.ok(!sameFields({ average: 4.5, count: 2 }, { average: 4.5, count: 3 }));
    assert.ok(!sameFields({ a: 1 }, { a: 1, b: undefined }));
    assert.ok(sameFields(null, null) && !sameFields(null, { a: 1 }));
  });

  test("a component reads the store it is under, and what it can do never changes", () => {
    const store = { getState: () => heart(start, "z"), subscribe: () => () => {}, dispatch() {}, commit: () => ({ ok: false, reason: "storage" }) } as unknown as DemoStore;
    let actions: unknown;
    const Probe = () => {
      actions = useDemoActions();
      return createElement("i", null, String(useDemoSelector((s) => s.favoriteSitters.includes("z"))));
    };
    const under = (child: ReactElement) => createElement(DemoStoreContext.Provider, { value: store }, child);
    assert.equal(renderToString(under(createElement(Probe))), "<i>true</i>");
    assert.equal(actions, store);
    assert.throws(() => renderToString(createElement(Probe)), /DemoProvider/);
  });
});
