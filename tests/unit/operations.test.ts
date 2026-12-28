import { test } from "node:test";
import assert from "node:assert/strict";
import { INITIAL_STATE, reducer, stateFromRaw } from "@/state/demo/reducer";
import { restoreModeration } from "@/data/review-moderation";

const at = "2026-04-02T10:00:00Z";
const reviewId = "r-amina-1";
const adminId = "admin-nadia";
test("a legacy report stays anonymous, a second report is independent and decisions append", () => {
  const legacy = restoreModeration({ [reviewId]: { reportedAt: at, decision: null } });
  assert.equal(legacy[reviewId].reports[0].reporterId, null);
  let s = reducer({ ...INITIAL_STATE, reviewModeration: legacy }, { type: "reportReview", reviewId, at, reason: "Unrelated content" });
  const reportId = s.reviewModeration[reviewId].reports[1].id;
  for (const hide of [true, false])
    s = reducer(s, { type: "moderateReview", adminId, reportId, reviewId, at, hide, reason: "Reviewed in context" });
  const data = restoreModeration(s.reviewModeration);
  assert.deepEqual(
    data[reviewId].decisions.map((d) => d.hide),
    [true, false],
  );
  assert.deepEqual(
    data[reviewId].reports.map((r) => r.id),
    [legacy[reviewId].reports[0].id, reportId],
  );
  assert.deepEqual(restoreModeration(data), data);
});
test("administrative mail is validated, idempotent and isolated from private threads", () => {
  const accountId = "sitter:amina-b";
  const message = { id: "msg-1", createdAt: at, text: "Hello", adminId };
  const input = { type: "officeSend" as const, accountId, message };
  const s = reducer(INITIAL_STATE, input);
  assert.equal(s.office[accountId].messages.length, 1);
  assert.equal(s.conversations.length, 0);
  assert.equal(reducer(s, input), s);
  assert.equal(reducer(s, { ...input, message: { ...message, id: "x", adminId: null } }), s);
  assert.equal(reducer(s, { ...input, accountId: "unknown" }), s);
  assert.deepEqual(stateFromRaw(JSON.stringify(s)).office, s.office);
});

import { emptySitterProfile } from "@/state/demo/reducer";
import { makeSnapshot, emptyApplication, criticalChanges, photoKey } from "@/data/admission";
import { restoreAttachment } from "@/data/conversations";

test("moving a photo keeps an approval, its baseline and the distinct historical portrait", () => {
  const photoUrl = "data:image/png;base64,AA==";
  const ref = "media:photo-migrated";
  const profile = { ...emptySitterProfile("me"), photoUrl };
  const app = emptyApplication("me");
  const current = makeSnapshot(app, profile, at);
  const old = { ...current, photoKey: photoKey("different") };
  const application = {
    ...app,
    approvedVersion: 2,
    status: "approved" as const,
    activationBaseline: current,
    snapshots: [old, { ...current, version: 2 }],
  };
  const state = { ...INITIAL_STATE, sitter: { profile, application, published: true, hidden: false } };
  const action = { type: "mediaStored" as const, photos: new Map([[photoUrl, ref]]), health: new Map<string, string>() };
  const updated = reducer(state, action);
  const migrated = updated.sitter!.application;
  assert.equal(migrated.activationBaseline?.photoRef, ref);
  assert.equal(migrated.snapshots[1].photoRef, ref);
  assert.deepEqual(migrated.snapshots[0], old);
  assert.deepEqual(migrated.history, app.history);
  assert.equal(migrated.approvedVersion, 2);
  assert.deepEqual(criticalChanges(migrated, updated.sitter!.profile), criticalChanges(application, profile));
  assert.equal(reducer(updated, action), updated);
  assert.equal(reducer(INITIAL_STATE, action), INITIAL_STATE);
});
test("an attachment cannot point to a health document", () => {
  assert.equal(restoreAttachment({ id: "media:health-private", kind: "file", name: "private", mime: "application/pdf" }), null);
});
