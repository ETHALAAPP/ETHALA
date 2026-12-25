import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  assignLevels,
  calendarEntries,
  careOrganisation,
  daysBetween,
  entriesOn,
  matchesQuery,
  monthWeeks,
  nextDeadline,
  ownerInbox,
  ownerOutbox,
  parseRef,
  refKey,
  requestArrangement,
  sitterInbox,
  weekSegments,
} from "@/data/requests-hub";
import type { CarePost, Proposal } from "@/data/publications";
import type { CareRequest } from "@/data/types";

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

const proposal = (over: Partial<Proposal> = {}): Proposal => ({
  id: "pr1",
  postId: "post1",
  sitterId: "s1",
  createdAt: "2026-06-02T00:00:00Z",
  message: "",
  displayedRate: null,
  status: "pending",
  respondedAt: null,
  simulated: false,
  ...over,
});

describe("references", () => {
  test("a reference round-trips through the address", () => {
    assert.deepEqual(parseRef(refKey({ kind: "post", id: "a:b" })), { kind: "post", id: "a:b" });
    assert.equal(parseRef("nothing"), null);
    assert.equal(parseRef(null), null);
  });
});

describe("sections", () => {
  test("the sitter's inbox: to decide, waiting for the owner, history", () => {
    const asked = request({ id: "asked", thread: [{ id: "m", author: "sitter", text: "?", createdAt: "2026-06-03T00:00:00Z" }] as CareRequest["thread"] });
    const fresh = request({ id: "fresh" });
    const past = request({ id: "past", dates: { start: "2026-06-01", end: "2026-06-02" } });
    const declined = request({ id: "declined", status: "declined" });
    const accepted = request({ id: "accepted", status: "accepted" });
    const inbox = sitterInbox([asked, fresh, past, declined, accepted], TODAY);
    assert.deepEqual(inbox.toDecide.map((r) => r.id), ["fresh"]);
    assert.deepEqual(inbox.waiting.map((r) => r.id), ["asked"]);
    assert.deepEqual(inbox.history.map((r) => r.id), ["past", "declined"]);
  });

  test("the owner's inbox decides only what proposalAwaitsOwner allows", () => {
    const open = post();
    const closed = post({ id: "post2", status: "withdrawn" });
    const posts = new Map([open, closed].map((p) => [p.id, p]));
    const inbox = ownerInbox(
      [proposal(), proposal({ id: "pr2", postId: "post2" }), proposal({ id: "pr3", status: "accepted" })],
      (id) => posts.get(id) ?? null,
      TODAY,
    );
    assert.deepEqual(inbox.toDecide.map((p) => p.id), ["pr1"]);
    assert.deepEqual(inbox.history.map((p) => p.id), ["pr2"]);
  });

  test("the owner's outbox puts what needs them first", () => {
    const quiet = request({ id: "quiet" });
    const question = request({ id: "question", thread: [{ id: "m", author: "sitter", text: "?", createdAt: "2026-06-03T00:00:00Z" }] as CareRequest["thread"] });
    const empty = post({ id: "empty" });
    const busy = post({ id: "busy" });
    const out = ownerOutbox([quiet, question], [empty, busy], [proposal({ postId: "busy" })], TODAY);
    assert.deepEqual(out.direct.map((r) => r.id), ["question", "quiet"]);
    assert.deepEqual(out.posts.map((p) => p.id), ["busy", "empty"]);
  });

  test("« effectuée » comes only from the confirmation, never from the dates", () => {
    const ended = request({ id: "ended", status: "accepted", dates: { start: "2026-06-01", end: "2026-06-05" } });
    const confirmed = request({ id: "confirmed", status: "accepted", dates: { start: "2026-06-01", end: "2026-06-05" }, completion: { confirmedAt: "2026-06-06T00:00:00Z", review: null } });
    const coming = request({ id: "coming", status: "accepted" });
    const items = [ended, confirmed, coming].map((r) => requestArrangement(r, TODAY));
    const owner = careOrganisation(items, [], TODAY, "owner");
    assert.deepEqual(owner.actions.map((a) => a.ref.id), ["ended"]);
    assert.deepEqual(owner.done.map((a) => a.ref.id), ["confirmed"]);
    assert.deepEqual(owner.upcoming.map((a) => a.ref.id), ["coming"]);
    const sitter = careOrganisation(items, [], TODAY, "sitter");
    assert.deepEqual(sitter.actions, []);
    assert.deepEqual(sitter.ongoing.map((a) => a.ref.id), ["ended"]);
  });
});

describe("calendar", () => {
  test("drafts never appear, ended requests neither; tones follow the status", () => {
    const entries = calendarEntries(
      { requests: [request(), request({ id: "ok", status: "accepted" }), request({ id: "no", status: "declined" })] },
      TODAY,
    );
    assert.deepEqual(entries.map((e) => [e.ref.id, e.tone]), [["r1", "pending"], ["ok", "validated"]]);
  });

  test("a post and its accepted proposal are one care", () => {
    const accepted = post({ status: "accepted", acceptedProposalId: "pr1" });
    const entries = calendarEntries(
      { posts: [accepted], proposals: [{ proposal: proposal({ status: "accepted" }), post: accepted }] },
      TODAY,
    );
    assert.equal(entries.length, 1);
    assert.equal(entries[0].ref.kind, "post");
  });

  test("overlapping periods take different levels; an overlap is not refused", () => {
    const a = request({ id: "a", dates: { start: "2026-06-20", end: "2026-06-24" } });
    const b = request({ id: "b", dates: { start: "2026-06-22", end: "2026-06-23" } });
    const c = request({ id: "c", dates: { start: "2026-06-25", end: "2026-06-26" } });
    const entries = calendarEntries({ requests: [a, b, c] }, TODAY);
    const levels = assignLevels(entries);
    assert.equal(levels.get("request:a"), 0);
    assert.equal(levels.get("request:b"), 1);
    assert.equal(levels.get("request:c"), 0);
    assert.equal(entriesOn(entries, "2026-06-22").length, 2);
  });

  test("a period crossing weeks is cut at their edges", () => {
    const weeks = monthWeeks(2026, 5, 1);
    assert.equal(weeks[0][0], "2026-06-01");
    const entries = calendarEntries({ requests: [request({ dates: { start: "2026-06-05", end: "2026-06-09" } })] }, "2026-06-01");
    const levels = assignLevels(entries);
    const [first] = weekSegments(entries, weeks[0], levels);
    const [second] = weekSegments(entries, weeks[1], levels);
    assert.deepEqual([first.from, first.to, first.continuesAfter], [4, 6, true]);
    assert.deepEqual([second.from, second.to, second.continuesBefore], [0, 1, true]);
  });

  test("the next deadline: a care under way, else the nearest start", () => {
    const now = request({ id: "now", status: "accepted", dates: { start: "2026-06-08", end: "2026-06-12" } });
    const soon = request({ id: "soon", dates: { start: "2026-06-13", end: "2026-06-14" } });
    assert.equal(nextDeadline(calendarEntries({ requests: [now, soon] }, TODAY), TODAY)?.type, "ongoing");
    const next = nextDeadline(calendarEntries({ requests: [soon] }, TODAY), TODAY);
    assert.deepEqual(next && next.type === "upcoming" ? [next.entry.ref.id, next.daysUntil] : null, ["soon", 3]);
    assert.equal(nextDeadline([], TODAY), null);
    assert.equal(daysBetween("2026-02-27", "2026-03-01"), 2);
  });
});

describe("search", () => {
  test("by any word, accents and case aside", () => {
    assert.equal(matchesQuery(["Félix", "Amel B.", "Garde à domicile"], "felix"), true);
    assert.equal(matchesQuery(["Félix"], "  "), true);
    assert.equal(matchesQuery(["Félix", null], "rex"), false);
  });
});
