import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { canCancelArrangement, canConfirmCompletion, makeReview, restoreCompletion, trackingOf } from "@/data/care-completion";
import type { CarePost } from "@/data/publications";
import { INITIAL_STATE, reducer, type DemoState } from "@/state/demo/reducer";
import type { CareRequest } from "@/data/types";
import { toISODate, today } from "@/utils/dates";

/* Dates relative to the real today: the reducer reads the clock. */
const day = (offset: number) => {
  const d = today();
  d.setDate(d.getDate() + offset);
  return toISODate(d);
};
const TODAY = day(0);

const pet = {
  id: "p",
  name: "Rex",
  age: "",
  sex: "unknown",
  notes: "",
  species: "dog",
  details: { size: "medium", neutered: "unknown", goodWithDogs: "unknown", goodWithCats: "unknown", goodWithChildren: "unknown", walksPerDay: null, leashNotes: "" },
} as unknown as CareRequest["pet"];

const request = (over: Partial<CareRequest> = {}): CareRequest => ({
  id: "r1",
  createdAt: "2026-01-01T00:00:00Z",
  sitterId: "s1",
  pet,
  careType: "boarding",
  dates: { start: day(-4), end: day(-1) },
  communeCode: null,
  ownerName: "Lina K.",
  displayedRate: null,
  status: "accepted",
  respondedAt: "2026-01-02T00:00:00Z",
  ...over,
});

const post = (over: Partial<CarePost> = {}): CarePost => ({
  id: "post1",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  pet,
  petId: null,
  careType: "visit",
  dates: { start: day(-3), end: day(0) },
  wilayaCode: "16",
  communeCode: null,
  ownerName: "Lina K.",
  status: "accepted",
  acceptedProposalId: "pr1",
  isDemoFixture: false,
  ...over,
});

const at = "2026-02-01T10:00:00Z";
const withRequest = (r: CareRequest): DemoState => ({ ...INITIAL_STATE, requests: [r] });

describe("« garde effectuée » — the owner's confirmation", () => {
  test("is recorded on an accepted request whose last day has come", () => {
    const s = reducer(withRequest(request()), { type: "confirmCareDone", target: "request", id: "r1", at });
    assert.deepEqual(s.requests[0].completion, { confirmedAt: at, review: null });
    /* No new status: the arrangement stays an agreement. */
    assert.equal(s.requests[0].status, "accepted");
  });

  test("is allowed on the last day itself, not before it", () => {
    assert.equal(canConfirmCompletion(request({ dates: { start: day(-2), end: TODAY } }), TODAY), true);
    const early = withRequest(request({ dates: { start: day(1), end: day(3) } }));
    assert.equal(reducer(early, { type: "confirmCareDone", target: "request", id: "r1", at }).requests[0].completion, undefined);
  });

  test("is refused on anything but an accepted arrangement, and only once", () => {
    for (const status of ["pending", "declined", "withdrawn", "cancelled"] as const) {
      const s = reducer(withRequest(request({ status })), { type: "confirmCareDone", target: "request", id: "r1", at });
      assert.equal(s.requests[0].completion, undefined, status);
    }
    const once = reducer(withRequest(request()), { type: "confirmCareDone", target: "request", id: "r1", at });
    const twice = reducer(once, { type: "confirmCareDone", target: "request", id: "r1", at: "2026-03-01T00:00:00Z" });
    assert.equal(twice.requests[0].completion?.confirmedAt, at);
  });

  test("closes cancellation, on both kinds of arrangement", () => {
    const done = reducer(withRequest(request()), { type: "confirmCareDone", target: "request", id: "r1", at });
    assert.equal(canCancelArrangement(done.requests[0]), false);
    assert.equal(reducer(done, { type: "cancelRequest", id: "r1", by: "sitter" }).requests[0].status, "accepted");

    const withPost: DemoState = { ...INITIAL_STATE, posts: [post()] };
    const confirmed = reducer(withPost, { type: "confirmCareDone", target: "post", id: "post1", at });
    assert.equal(confirmed.posts[0].completion?.confirmedAt, at);
    assert.equal(reducer(confirmed, { type: "cancelPostArrangement", postId: "post1", by: "owner" }).posts[0].status, "accepted");
  });

  test("a post still open cannot be confirmed", () => {
    const withPost: DemoState = { ...INITIAL_STATE, posts: [post({ status: "open", acceptedProposalId: null })] };
    assert.equal(reducer(withPost, { type: "confirmCareDone", target: "post", id: "post1", at }).posts[0].completion, undefined);
  });
});

describe("the review — once, only after the confirmation", () => {
  const review = { rating: 5 as const, body: "  Très attentionnée.  ", createdAt: at };

  test("is refused before the confirmation", () => {
    const s = reducer(withRequest(request()), { type: "addCareReview", target: "request", id: "r1", review });
    assert.equal(s.requests[0].completion, undefined);
  });

  test("is kept trimmed after it, and only the first one", () => {
    const done = reducer(withRequest(request()), { type: "confirmCareDone", target: "request", id: "r1", at });
    const reviewed = reducer(done, { type: "addCareReview", target: "request", id: "r1", review });
    assert.deepEqual(reviewed.requests[0].completion?.review, { rating: 5, body: "Très attentionnée.", createdAt: at });
    const again = reducer(reviewed, { type: "addCareReview", target: "request", id: "r1", review: { ...review, rating: 1 } });
    assert.equal(again.requests[0].completion?.review?.rating, 5);
  });

  test("a rating outside 1–5 is not a review", () => {
    assert.equal(makeReview(0, "x", at), null);
    assert.equal(makeReview(4.5, "x", at), null);
    assert.equal(makeReview("5", "x", at), null);
    assert.equal(makeReview(3, "x".repeat(5000), at)?.body.length, 1000);
  });
});

describe("a stored completion is untrusted", () => {
  test("reads back only whole, and only on an accepted arrangement", () => {
    assert.deepEqual(restoreCompletion({ confirmedAt: at, review: null }, "accepted"), { confirmedAt: at, review: null });
    assert.equal(restoreCompletion({ confirmedAt: at }, "pending"), undefined);
    assert.equal(restoreCompletion({ confirmedAt: "yesterday" }, "accepted"), undefined);
    assert.equal(restoreCompletion("done", "accepted"), undefined);
    /* A broken review is dropped; the confirmation stays. */
    assert.deepEqual(restoreCompletion({ confirmedAt: at, review: { rating: 9, createdAt: at } }, "accepted"), {
      confirmedAt: at,
      review: null,
    });
  });
});

describe("the timeline says only what is stored", () => {
  const base = { createdAt: at, acceptedAt: null, endedAt: null, dates: { start: day(2), end: day(4) } };
  const keys = (r: ReturnType<typeof trackingOf>) => r.steps.map((s) => `${s.key}:${s.state}`);

  test("waiting: sent, then the answer in progress", () => {
    const r = trackingOf({ ...base, status: "pending" }, TODAY);
    assert.deepEqual(keys(r), ["sent:done", "accepted:current", "organising:upcoming", "done:upcoming"]);
    assert.equal(r.ending, null);
  });

  test("accepted: organising until the owner confirms — never « effectuée » on its own", () => {
    const past = { ...base, dates: { start: day(-5), end: day(-2) } };
    const r = trackingOf({ ...past, status: "accepted" }, TODAY);
    assert.deepEqual(keys(r), ["sent:done", "accepted:done", "organising:current", "done:upcoming"]);
    const confirmed = trackingOf({ ...past, status: "accepted", completion: { confirmedAt: at, review: null } }, TODAY);
    assert.deepEqual(keys(confirmed), ["sent:done", "accepted:done", "organising:done", "done:done"]);
    assert.equal(confirmed.steps[3].at, at);
  });

  test("an ending replaces the steps that will never come", () => {
    assert.deepEqual(trackingOf({ ...base, status: "declined" }, TODAY).ending?.key, "declined");
    const cancelled = trackingOf({ ...base, status: "cancelled", cancelledBy: "sitter" }, TODAY);
    assert.deepEqual(keys(cancelled), ["sent:done", "accepted:done"]);
    assert.deepEqual(cancelled.ending, { key: "cancelled", at: null, by: "sitter" });
    const expired = trackingOf({ ...base, status: "open", dates: { start: day(-1), end: day(1) } }, TODAY);
    assert.deepEqual(keys(expired), ["sent:done"]);
    assert.equal(expired.ending?.key, "expired");
  });
});
