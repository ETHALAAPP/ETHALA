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
  let s = reducer({...INITIAL_STATE, reviewModeration:legacy}, {type:"reportReview",reviewId,at,reason:"Unrelated content"});
  const reportId = s.reviewModeration[reviewId].reports[1].id;
  for (const hide of [true,false]) s = reducer(s,{type:"moderateReview",adminId,reportId,reviewId,at,hide,reason:"Reviewed in context"});
  const data = restoreModeration(s.reviewModeration);
  assert.deepEqual(data[reviewId].decisions.map(d=>d.hide),[true,false]);
  assert.deepEqual(data[reviewId].reports.map(r=>r.id),[legacy[reviewId].reports[0].id,reportId]);
  assert.deepEqual(restoreModeration(data),data);
});
test("administrative mail is validated, idempotent and isolated from private threads", () => {
  const accountId="sitter:amina-b";
  const message={id:"msg-1",createdAt:at,text:"Hello",adminId};
  const input={type:"officeSend" as const,accountId,message};
  const s=reducer(INITIAL_STATE,input);
  assert.equal(s.office[accountId].messages.length,1);
  assert.equal(s.conversations.length,0);
  assert.equal(reducer(s,input),s);
  assert.equal(reducer(s,{...input,message:{...message,id:"x",adminId:null}}),s);
  assert.equal(reducer(s,{...input,accountId:"unknown"}),s);
  assert.deepEqual(stateFromRaw(JSON.stringify(s)).office,s.office);
});
