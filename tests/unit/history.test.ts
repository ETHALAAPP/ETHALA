import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { closedRefs, isDeleted, keptHistory, restoreHiddenHistory } from "@/data/history";
import type { CarePost, Proposal } from "@/data/publications";
import { ownerOutbox, sitterInbox, type HubRef } from "@/data/requests-hub";
import type { CareRequest } from "@/data/types";
import { INITIAL_STATE, reducer, type DemoState } from "@/state/demo/reducer";

/* Demandes — deleting closed requests from one person's History. */

const TODAY = "2026-06-10";
const pet = { id: "p", name: "Rex", species: "dog" } as unknown as CareRequest["pet"];

const request = (over: Partial<CareRequest> = {}): CareRequest => ({
  id: "r1",
  createdAt: "2026-06-01T00:00:00Z",
  sitterId: "s1",
  pet,
  careType: "boarding",
  dates: { start: "2026-06-20", end: "2026-06-24" },
  communeCode: null,
  ownerName: "Amel B.",
  displayedRate: null,
  status: "pending",
  respondedAt: null,
  ...over,
});

const post = (over: Partial<CarePost> = {}): CarePost => ({
  id: "post1",
  createdAt: "2026-06-01T00:00:00Z",
  updatedAt: "2026-06-01T00:00:00Z",
  pet,
  petId: "p",
  careType: "boarding",
  dates: { start: "2026-06-15", end: "2026-06-18" },
  wilayaCode: "16",
  communeCode: null,
  ownerName: "Amel B.",
  status: "open",
  acceptedProposalId: null,
  isDemoFixture: false,
  ...over,
});

const proposal = (over: Partial<Proposal> = {}): Proposal =>
  ({ id: "pr1", postId: "post1", sitterId: "s1", createdAt: "2026-06-02T00:00:00Z", message: "", status: "pending", ...over }) as Proposal;

/* One device holding both sides: the owner's requests are addressed to this
   account's own sitter profile, so the same record is in both Histories. */
const state = (over: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL_STATE, sitter: { profile: { id: "s1" } }, ...over }) as unknown as DemoState;

const del = (s: DemoState, side: "owner" | "sitter", refs: HubRef[]) => reducer(s, { type: "deleteHistory", side, refs, todayISO: TODAY });
const req = (id: string): HubRef => ({ kind: "request", id });

describe("deleting from the History", () => {
  test("a closed request goes from this side's History; the record and the other side's History stay", () => {
    const before = state({ requests: [request({ id: "gone", status: "declined" })] });
    const after = del(before, "owner", [req("gone")]);
    assert.ok(isDeleted(after.hiddenHistory, "owner", req("gone")));
    assert.equal(after.requests.length, 1, "the record is kept");
    assert.deepEqual(keptHistory(ownerOutbox(after.requests, [], [], TODAY).history, after.hiddenHistory, "owner", (r) => req(r.id)), []);
    assert.equal(keptHistory(sitterInbox(after.requests, TODAY).history, after.hiddenHistory, "sitter", (r) => req(r.id)).length, 1);
  });

  test("never an active request, an accepted arrangement or an unknown reference", () => {
    const before = state({
      requests: [request({ id: "live" }), request({ id: "agreed", status: "accepted" })],
    });
    assert.equal(del(before, "owner", [req("live"), req("agreed"), req("nope")]), before);
  });

  test("« Tout supprimer » keeps only what is closed, once each", () => {
    const before = state({
      requests: [
        request({ id: "a", status: "declined" }),
        request({ id: "b", status: "withdrawn" }),
        request({ id: "old", dates: { start: "2026-05-01", end: "2026-05-03" } }),
        request({ id: "live" }),
      ],
    });
    const after = del(before, "owner", [req("a"), req("b"), req("old"), req("live"), req("a")]);
    assert.deepEqual(after.hiddenHistory.owner, ["request:a", "request:b", "request:old"]);
    assert.equal(del(after, "owner", [req("a")]), after, "deleting again changes nothing");
  });

  test("a sitter's withdrawn proposal leaves the owner's History as it was", () => {
    const before = state({ posts: [post()], proposals: [proposal({ status: "withdrawn" })] });
    const after = del(before, "sitter", [{ kind: "proposal", id: "pr1" }]);
    assert.deepEqual(after.hiddenHistory, { owner: [], sitter: ["proposal:pr1"] });
    assert.ok(closedRefs(after, "owner", TODAY).has("proposal:pr1"), "still in the owner's History");
  });

  test("conversations, posts and reviews are not touched", () => {
    const before = state({ requests: [request({ id: "c", status: "cancelled" })], posts: [post({ id: "x", status: "withdrawn" })] });
    const after = del(before, "owner", [req("c"), { kind: "post", id: "x" }]);
    assert.equal(after.conversations, before.conversations);
    assert.equal(after.posts, before.posts);
    assert.equal(after.requests, before.requests);
  });

  test("storage is read as untrusted", () => {
    assert.deepEqual(restoreHiddenHistory({ owner: ["request:a", "request:a", 3, "bad", "post:x"], sitter: "nope" }), {
      owner: ["request:a", "post:x"],
      sitter: [],
    });
    assert.deepEqual(restoreHiddenHistory(null), { owner: [], sitter: [] });
  });
});
