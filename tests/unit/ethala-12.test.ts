/* ETHALA 1.2 — sitter admission, rates, quiz, the admin decisions, the
   migration of self-published profiles, and the confirmed-care review rule.
   Updated in ETHALA 1.3: the quiz has no pass mark (an assessment the admin
   reads), « publish on approval » is gone, and the photo, headline, rates and
   durations moved from admission to publication. The 1.3 rules themselves
   are in `ethala-13.test.ts`. */
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  CHECK_IDS,
  EMPTY_CHECKLIST,
  applyAdminDecision,
  applySitterDecision,
  canSubmit,
  criticalChanges,
  discoverable,
  emailValid,
  emptyApplication,
  missingRequirements,
  nextAction,
  normalizeAlgerianPhone,
  oldEnough,
  publicNameFrom,
  reinstateEligible,
  type Checklist,
  type SitterApplication,
} from "@/data/admission";
import { DEMO_APPLICATIONS, demoApplicationProfile } from "@/data/demo-applications";
import { DEMO_SITTERS } from "@/data/demo-sitters";
import { DEMO_REVIEWS } from "@/data/demo-reviews";
import { sitterDiscoverable, reviewEligibility } from "@/data/eligibility";
import { QUIZ_LENGTH, latestAttempt, makeAttempt, questionsForAttempt, restoreAttempts, scoreAttempt } from "@/data/quiz";
import { COMMON_QUESTIONS, getQuestion } from "@/data/quiz-bank";
import { RATE_LIMITS, invalidRates, parseRate, rateIssue, ratesValid } from "@/data/rates";
import { isPubliclyListed, sitterReviews } from "@/data/repository";
import { summarise } from "@/data/reviews";
import { makeReview, REVIEW_BODY_MAX } from "@/data/care-completion";
import { INITIAL_STATE, reducer, stateFromRaw, type DemoState } from "@/state/demo/reducer";
import type { CareRequest, SitterProfile } from "@/data/types";
import { toISODate, today } from "@/utils/dates";
import { approvedApplication, publishableProfile, sitterWorkspace } from "./fixtures";

const TODAY = toISODate(today());
const AT = "2026-03-01T10:00:00.000Z";
const ALL_CHECKED = Object.fromEntries(CHECK_IDS.map((id) => [id, true])) as Checklist;

/* ------------------------------------------------------------------ rates */

describe("rates — the approved per-unit limits, never clamped", () => {
  test("walk: 200 to 1000 DZD", () => {
    assert.deepEqual(parseRate("walk", "199"), { ok: false, issue: "belowMin" });
    assert.deepEqual(parseRate("walk", "200"), { ok: true, value: 200 });
    assert.deepEqual(parseRate("walk", "1000"), { ok: true, value: 1000 });
    assert.deepEqual(parseRate("walk", "1001"), { ok: false, issue: "aboveMax" });
  });
  test("boarding and visits: 500 to 3000 DZD", () => {
    for (const care of ["boarding", "atOwner"] as const) {
      assert.deepEqual(parseRate(care, "499"), { ok: false, issue: "belowMin" });
      assert.deepEqual(parseRate(care, "500"), { ok: true, value: 500 });
      assert.deepEqual(parseRate(care, "3000"), { ok: true, value: 3000 });
      assert.deepEqual(parseRate(care, "3001"), { ok: false, issue: "aboveMax" });
    }
  });
  test("one central table", () => {
    assert.deepEqual(RATE_LIMITS, { walk: { min: 200, max: 1000 }, boarding: { min: 500, max: 3000 }, atOwner: { min: 500, max: 3000 } });
  });
  test("typed text: empty, decimals, words and grouped digits", () => {
    assert.deepEqual(parseRate("walk", "  "), { ok: false, issue: "missing" });
    assert.deepEqual(parseRate("walk", "350.5"), { ok: false, issue: "notWhole" });
    assert.deepEqual(parseRate("walk", "abc"), { ok: false, issue: "notWhole" });
    assert.deepEqual(parseRate("boarding", "1 500"), { ok: true, value: 1500 });
    assert.deepEqual(parseRate("boarding", "1 500"), { ok: true, value: 1500 });
  });
  test("a stored out-of-range rate is reported, kept as it is, and blocks discovery", () => {
    const profile = publishableProfile("me", { services: ["walk", "boarding"], rates: { walk: 150, boarding: 4000 } });
    assert.deepEqual([...invalidRates(profile)].sort(), ["boarding", "walk"]);
    assert.equal(ratesValid(profile), false);
    assert.equal(profile.rates.walk, 150, "never clamped");
    assert.equal(rateIssue("walk", Number.NaN), "missing");
    assert.equal(rateIssue("walk", "300"), "missing", "a string from storage is not a rate");
    const app = approvedApplication(profile);
    assert.equal(discoverable(app, { published: true, hidden: false }, profile), false);
  });
  test("a stored out-of-range rate survives a reload unchanged", () => {
    const profile = publishableProfile("me", { rates: { walk: 50 } });
    const raw = JSON.stringify({ version: 5, entered: true, sitter: sitterWorkspace(profile) });
    assert.equal(stateFromRaw(raw).sitter?.profile.rates.walk, 50);
  });
});

/* ------------------------------------------------------------------- quiz */

const correctAnswers = (ids: readonly string[]) => ids.map((id) => getQuestion(id)!.correct);
const wrong = (id: string) => (getQuestion(id)!.correct + 1) % getQuestion(id)!.options.length;

describe("quiz — ten questions, scored for the reviewer (Updated in ETHALA 1.3: no pass mark)", () => {
  test("eight common and two adapted to what the applicant offers", () => {
    const ids = questionsForAttempt(["walk"], ["dog"], 0);
    assert.equal(ids.length, QUIZ_LENGTH);
    const common = new Set(COMMON_QUESTIONS.map((q) => q.id));
    assert.equal(ids.filter((id) => common.has(id)).length, 8);
    assert.equal(ids.filter((id) => !common.has(id)).length, 2);
    assert.ok(ids.every((id) => getQuestion(id)));
  });
  test("an attempt is reproducible and retries draw a different order", () => {
    assert.deepEqual(questionsForAttempt(["boarding"], ["cat"], 1), questionsForAttempt(["boarding"], ["cat"], 1));
    assert.notDeepEqual(questionsForAttempt(["boarding"], ["cat"], 0), questionsForAttempt(["boarding"], ["cat"], 1));
  });
  test("8/10 with every critical question right: a score, no verdict", () => {
    const ids = questionsForAttempt(["walk"], ["dog"], 0);
    const answers = correctAnswers(ids);
    const nonCritical = ids.map((id, i) => (getQuestion(id)!.critical ? -1 : i)).filter((i) => i >= 0).slice(0, 2);
    for (const i of nonCritical) answers[i] = wrong(ids[i]);
    assert.deepEqual(scoreAttempt(ids, answers), { score: 8, criticalOk: true, criticalMistakes: [] });
  });
  test("7/10 is still a completed attempt", () => {
    const ids = questionsForAttempt(["walk"], ["dog"], 0);
    const answers = correctAnswers(ids);
    const nonCritical = ids.map((id, i) => (getQuestion(id)!.critical ? -1 : i)).filter((i) => i >= 0).slice(0, 3);
    for (const i of nonCritical) answers[i] = wrong(ids[i]);
    assert.equal(scoreAttempt(ids, answers)?.score, 7);
    assert.equal("passed" in makeAttempt("q", ids, answers, AT, AT)!, false, "no pass/fail anywhere");
  });
  test("9/10 with a critical question wrong names the critical mistake", () => {
    const ids = questionsForAttempt(["walk"], ["dog"], 0);
    const critical = ids.findIndex((id) => getQuestion(id)!.critical);
    assert.ok(critical >= 0, "every attempt carries critical questions");
    const answers = correctAnswers(ids);
    answers[critical] = wrong(ids[critical]);
    assert.deepEqual(scoreAttempt(ids, answers), { score: 9, criticalOk: false, criticalMistakes: [ids[critical]] });
  });
  test("an incomplete attempt is not scored", () => {
    const ids = questionsForAttempt(["walk"], ["dog"], 0);
    assert.equal(scoreAttempt(ids, [...correctAnswers(ids).slice(0, 9), null]), null);
  });
  test("a stored score is re-scored, never believed", () => {
    const ids = questionsForAttempt(["walk"], ["dog"], 0);
    const failed = makeAttempt("q1", ids, ids.map(wrong), AT, AT)!;
    const forged = { ...failed, passed: true, score: 10, criticalOk: true, criticalMistakes: [] };
    const [restored] = restoreAttempts([forged]);
    assert.equal(restored.score, 0);
    assert.equal(restored.criticalOk, false);
    assert.equal(latestAttempt(restoreAttempts([forged]))?.score, 0);
  });
});

/* -------------------------------------------------------- general rules */

describe("general information", () => {
  test("at least 19 full years on the day", () => {
    assert.equal(oldEnough("2007-03-01", "2026-03-01"), true);
    assert.equal(oldEnough("2007-03-02", "2026-03-01"), false);
    assert.equal(oldEnough(null, "2026-03-01"), false);
  });
  test("an Algerian mobile number, written several ways; never « verified »", () => {
    assert.equal(normalizeAlgerianPhone("0550 12 34 56"), "+213550123456");
    assert.equal(normalizeAlgerianPhone("+213 6 61 23 45 67"), "+213661234567");
    assert.equal(normalizeAlgerianPhone("0450123456"), null);
    assert.equal(normalizeAlgerianPhone("12345"), null);
  });
  test("e-mail optional, but well-formed when given", () => {
    assert.equal(emailValid(""), true);
    assert.equal(emailValid("lina@example.dz"), true);
    assert.equal(emailValid("lina@"), false);
  });
  test("the public name is the first name and an initial", () => {
    assert.equal(publicNameFrom({ legalFirstName: "Lina", legalLastName: "Kaci" }), "Lina K.");
  });
});

/* -------------------------------------------- the application lifecycle */

/** A complete applicant: a fictional applicant's declarations (which meet
    every requirement) under the visitor's own id, with a legal identity,
    specimens and a passed quiz. */
function completeApplicant(): { app: SitterApplication; profile: SitterProfile } {
  const fixture = demoApplicationProfile("applicant-rania-d")!;
  const profile: SitterProfile = { ...fixture, id: "me", isDemoFixture: false };
  const ids = questionsForAttempt(profile.services, profile.acceptedSpecies, 0);
  const app: SitterApplication = {
    ...emptyApplication("me"),
    general: { legalFirstName: "Lina", legalLastName: "Kaci", birthDate: "1990-04-02", phone: "0550123456", email: "" },
    identity: { documentType: "nationalId", front: "nid-front-a", back: "nid-back-a", selfie: "selfie-a" },
    quiz: [makeAttempt("q1", ids, correctAnswers(ids), AT, AT)!],
    acknowledgments: { accuracy: true, responsibleCare: true, privacyRead: true },
  };
  return { app, profile };
}

const submit = (app: SitterApplication, profile: SitterProfile) =>
  applySitterDecision(app, { action: "submit", at: AT, profile, todayISO: TODAY });
const admin = (app: SitterApplication, decision: Record<string, unknown>) =>
  applyAdminDecision(app, { at: AT, adminId: "admin-nadia", ...decision } as never);

describe("the application — submit, review, decide", () => {
  test("every fictional applicant awaiting a decision met every requirement", () => {
    for (const app of DEMO_APPLICATIONS.filter((a) => a.status === "submitted" || a.status === "inReview")) {
      assert.deepEqual(missingRequirements(app, demoApplicationProfile(app.sitterId)!, TODAY).map((r) => r.id), [], app.id);
    }
  });
  test("the fixture applicant meets every requirement", () => {
    const { app, profile } = completeApplicant();
    assert.deepEqual(missingRequirements(app, profile, TODAY).map((r) => r.id), []);
    assert.equal(canSubmit(app, profile, TODAY), true);
  });
  test("nothing is submitted without the three acknowledgments (Updated in ETHALA 1.3: publish-on-approval retired)", () => {
    const { app, profile } = completeApplicant();
    assert.equal(canSubmit({ ...app, acknowledgments: { ...app.acknowledgments, privacyRead: false } }, profile, TODAY), false);
    assert.equal("publishAfterApproval" in app.acknowledgments, false);
  });
  test("no submission without a completed assessment or the identity specimens", () => {
    const { app, profile } = completeApplicant();
    assert.equal(canSubmit({ ...app, quiz: [] }, profile, TODAY), false);
    assert.equal(canSubmit({ ...app, identity: { ...app.identity, selfie: null } }, profile, TODAY), false);
  });
  test("submitting freezes a versioned snapshot", () => {
    const { app, profile } = completeApplicant();
    const sent = submit(app, profile)!;
    assert.equal(sent.status, "submitted");
    assert.equal(sent.snapshots.length, 1);
    assert.equal(sent.snapshots[0].version, 1);
    assert.equal("photoUrl" in sent.snapshots[0].profile, false, "the photo is referenced by key, not copied");
    assert.equal(discoverable(sent, { published: true, hidden: false }, profile), false);
  });
  test("approval needs every check ticked", () => {
    const { app, profile } = completeApplicant();
    const inReview = admin(submit(app, profile)!, { action: "startReview" })!;
    assert.equal(inReview.status, "inReview");
    assert.equal(admin(inReview, { action: "approve", checklist: { ...ALL_CHECKED, faceComparison: false } }), null);
    const approved = admin(inReview, { action: "approve", checklist: ALL_CHECKED })!;
    assert.equal(approved.status, "approved");
    assert.equal(approved.identityStatus, "demoVerified");
    assert.equal(approved.approvedVersion, 1);
    assert.equal(discoverable(approved, { published: true, hidden: false }, profile), true);
    assert.equal(discoverable(approved, { published: false, hidden: false }, profile), false, "approved but not activated");
  });
  test("a correction names sections and a reason; resubmitting makes a new version", () => {
    const { app, profile } = completeApplicant();
    const inReview = admin(submit(app, profile)!, { action: "startReview" })!;
    assert.equal(admin(inReview, { action: "requestCorrection", reason: "", sections: ["services"], checklist: EMPTY_CHECKLIST, todayISO: TODAY }), null);
    assert.equal(admin(inReview, { action: "requestCorrection", reason: "Préciser le tarif.", sections: [], checklist: EMPTY_CHECKLIST, todayISO: TODAY }), null);
    const correction = admin(inReview, { action: "requestCorrection", reason: "Préciser le tarif.", sections: ["services"], checklist: EMPTY_CHECKLIST, todayISO: TODAY })!;
    assert.equal(correction.status, "correction");
    assert.deepEqual(correction.correction, { sections: ["services"], reason: "Préciser le tarif." });
    assert.equal(nextAction(correction, { published: false, hidden: false }, profile, TODAY), "correct");
    const again = submit(correction, profile)!;
    assert.equal(again.status, "submitted");
    assert.equal(again.snapshots.at(-1)?.version, 2);
    assert.equal(again.correction, null);
  });
  test("a refusal needs a reason, and the sitter may apply again", () => {
    const { app, profile } = completeApplicant();
    const inReview = admin(submit(app, profile)!, { action: "startReview" })!;
    assert.equal(admin(inReview, { action: "reject", reason: " ", checklist: EMPTY_CHECKLIST }), null);
    const rejected = admin(inReview, { action: "reject", reason: "Document illisible.", checklist: EMPTY_CHECKLIST })!;
    assert.equal(rejected.status, "rejected");
    assert.equal(rejected.rejectionReason, "Document illisible.");
    assert.equal(rejected.identityStatus, "rejected");
    assert.equal(submit(rejected, profile)?.status, "submitted");
  });
  test("withdrawing returns the application to the sitter", () => {
    const { app, profile } = completeApplicant();
    const withdrawn = applySitterDecision(submit(app, profile)!, { action: "withdraw", at: AT })!;
    assert.equal(withdrawn.status, "withdrawn");
    assert.equal(applySitterDecision(app, { action: "withdraw", at: AT }), null, "a draft has nothing to withdraw");
  });
  test("every decision is in the history, with its author", () => {
    const { app, profile } = completeApplicant();
    const approved = admin(admin(submit(app, profile)!, { action: "startReview" })!, { action: "approve", checklist: ALL_CHECKED })!;
    assert.deepEqual(approved.history.map((e) => e.action), ["submit", "startReview", "approve"]);
    assert.deepEqual(approved.history[2].actor, { kind: "admin", id: "admin-nadia" });
  });
});

describe("suspension and reinstatement", () => {
  const approved = () => {
    const { app, profile } = completeApplicant();
    return { app: admin(admin(submit(app, profile)!, { action: "startReview" })!, { action: "approve", checklist: ALL_CHECKED })!, profile };
  };
  test("a suspension needs a reason and removes the sitter from discovery", () => {
    const { app, profile } = approved();
    assert.equal(admin(app, { action: "suspend", reason: "" }), null);
    const suspended = admin(app, { action: "suspend", reason: "Signalement à vérifier." })!;
    assert.equal(discoverable(suspended, { published: true, hidden: false }, profile), false);
    assert.equal(admin(suspended, { action: "suspend", reason: "Encore." }), null, "not twice");
  });
  test("reinstating checks the same eligibility as discovery", () => {
    const { app, profile } = approved();
    const suspended = admin(app, { action: "suspend", reason: "Signalement à vérifier." })!;
    const broken = { ...profile, rates: { ...profile.rates, [profile.services[0]]: 1 } };
    assert.equal(reinstateEligible(suspended, broken), false);
    assert.equal(admin(suspended, { action: "reinstate", reason: "Vérifié.", profile: broken }), null);
    const back = admin(suspended, { action: "reinstate", reason: "Vérifié.", profile })!;
    assert.equal(back.suspension, null);
    assert.equal(discoverable(back, { published: true, hidden: false }, profile), true);
  });
  test("a suspended example sitter receives no new request, but keeps its history", () => {
    const fixture = DEMO_APPLICATIONS.find((a) => a.sitterId === "amina-b")!;
    const s0: DemoState = { ...INITIAL_STATE };
    assert.equal(sitterDiscoverable(s0, "amina-b"), true);
    const s1 = reducer(s0, { type: "adminDecide", applicationId: fixture.id, decision: { action: "suspend", at: AT, adminId: "admin-nadia", reason: "Signalement à vérifier." } });
    assert.equal(sitterDiscoverable(s1, "amina-b"), false);
    const request = { id: "r9", sitterId: "amina-b", status: "pending" } as unknown as CareRequest;
    assert.equal(reducer(s1, { type: "addRequest", request }).requests.length, 0);
  });
  test("an unknown administrator decides nothing", () => {
    const fixture = DEMO_APPLICATIONS.find((a) => a.sitterId === "amina-b")!;
    const s = reducer(INITIAL_STATE, { type: "adminDecide", applicationId: fixture.id, decision: { action: "suspend", at: AT, adminId: "intruder", reason: "Signalement." } });
    assert.equal(s, INITIAL_STATE);
  });
});

describe("changes after approval", () => {
  const approved = () => {
    const { app, profile } = completeApplicant();
    const sent = submit(app, profile)!;
    // Before 1.4 this profile was reviewed as part of the application.
    const legacy = { ...sent, snapshots: sent.snapshots.map((snapshot) => ({ ...snapshot, scope: undefined })) };
    return { app: admin(admin(legacy, { action: "startReview" })!, { action: "approve", checklist: ALL_CHECKED })!, profile };
  };
  test("a rate, the presentation or removing a service are routine", () => {
    const { app, profile } = approved();
    const service = profile.services[0];
    assert.deepEqual(criticalChanges(app, { ...profile, rates: { ...profile.rates, [service]: RATE_LIMITS[service].min } }), []);
    assert.deepEqual(criticalChanges(app, { ...profile, about: { en: "New text", fr: "Nouveau", ar: "جديد" } }), []);
  });
  test("a new service, a new species, more animals or a new photo need a review", () => {
    const { app, profile } = approved();
    const missing = (["walk", "boarding", "atOwner"] as const).find((c) => !profile.services.includes(c));
    if (missing) assert.ok(criticalChanges(app, { ...profile, services: [...profile.services, missing] }).includes("newService"));
    assert.ok(criticalChanges(app, { ...profile, maxAnimals: profile.maxAnimals + 1 }).includes("capacity"));
    assert.ok(criticalChanges(app, { ...profile, photoUrl: "data:image/png;base64,AAAA" }).includes("photo"));
    const changed = { ...profile, maxAnimals: profile.maxAnimals + 1 };
    assert.equal(discoverable(app, { published: true, hidden: false }, changed), false, "until the change is approved");
    assert.equal(canSubmit(app, changed, TODAY), true, "and the sitter can send it for review");
  });
});

/* -------------------------------------------------------------- migration */

describe("migration — a profile that published itself before 1.2", () => {
  const v4 = (published: boolean) =>
    JSON.stringify({
      version: 4,
      entered: true,
      sitter: { profile: publishableProfile("me"), published, hidden: false, idDocument: null },
    });
  test("is kept, marked as migrated, and must be reviewed — never approved", () => {
    const s = stateFromRaw(v4(true));
    assert.ok(s.sitter);
    assert.equal(s.sitter.application.status, "draft");
    assert.equal(s.sitter.application.migratedFromSelfPublication, true);
    assert.equal(s.sitter.published, false);
    assert.equal(s.sitter.profile.headline.fr, "Dogs at home.", "its declarations are kept");
    assert.equal(isPubliclyListed(s, s.sitter.profile), false);
  });
  test("an unpublished draft is simply a draft", () => {
    const s = stateFromRaw(v4(false));
    assert.equal(s.sitter?.application.migratedFromSelfPublication, false);
  });
  test("a hand-written « approved » without an approval event is a draft", () => {
    const profile = publishableProfile("me");
    const forged = { ...approvedApplication(profile), history: [] };
    const s = stateFromRaw(JSON.stringify({ version: 5, entered: true, sitter: { ...sitterWorkspace(profile), application: forged } }));
    assert.equal(s.sitter?.application.status, "draft");
    assert.equal(s.sitter?.published, false);
  });
  test("an approval whose snapshot cannot be read is not believed", () => {
    const profile = publishableProfile("me");
    const app = approvedApplication(profile);
    const broken = { ...app, snapshots: [{ ...app.snapshots[0], profile: { id: "me" } }] };
    const s = stateFromRaw(JSON.stringify({ version: 5, entered: true, sitter: { ...sitterWorkspace(profile), application: broken } }));
    assert.equal(s.sitter?.application.status, "draft");
    assert.equal(s.sitter?.application.approvedVersion, null);
  });
  test("an approved workspace reads back discoverable", () => {
    const profile = publishableProfile("me");
    const s = stateFromRaw(JSON.stringify({ version: 5, entered: true, sitter: sitterWorkspace(profile) }));
    assert.equal(s.sitter?.application.status, "approved");
    assert.equal(isPubliclyListed(s, s.sitter!.profile), true);
  });
  test("a sitter's precise point is never kept: the public place is the wilaya and commune", () => {
    const profile = publishableProfile("me", { publicLocation: { mode: "gps", point: [36.75, 3.04], confirmed: true } });
    const s = stateFromRaw(JSON.stringify({ version: 4, entered: true, sitter: { profile, published: true, hidden: false } }));
    assert.deepEqual(s.sitter?.profile.publicLocation, { mode: "administrative" });
    const patched = reducer(s, { type: "patchSitterProfile", patch: { publicLocation: { mode: "map", point: [36.7, 3.1], confirmed: true } } });
    assert.deepEqual(patched.sitter?.profile.publicLocation, { mode: "administrative" });
  });
  test("the example sitters carry approved applications", () => {
    for (const sitter of DEMO_SITTERS) assert.equal(sitterDiscoverable(INITIAL_STATE, sitter.id), true, sitter.id);
  });
});

/* ---------------------------------------------------------------- reviews */

const OWNER = {
  firstName: "Samia",
  lastName: "Belkacem",
  dateOfBirth: null,
  wilayaId: "alger",
  communeId: null,
  ownedSpecies: [],
  phoneNumber: "",
  accountComplete: true,
  createdAt: "2026-01-01T00:00:00Z",
};
const day = (offset: number) => {
  const d = today();
  d.setDate(d.getDate() + offset);
  return toISODate(d);
};
const careRequest = (over: Partial<CareRequest> = {}): CareRequest =>
  ({
    id: "r1",
    createdAt: "2026-01-01T00:00:00Z",
    sitterId: "amina-b",
    pet: { id: "p", name: "Rex", species: "dog" },
    careType: "boarding",
    dates: { start: day(-4), end: day(-1) },
    communeCode: null,
    ownerName: "Samia B.",
    displayedRate: null,
    status: "accepted",
    respondedAt: "2026-01-02T00:00:00Z",
    ...over,
  }) as unknown as CareRequest;
const withOwner = (r: CareRequest, extra: Partial<DemoState> = {}): DemoState => ({ ...INITIAL_STATE, account: OWNER, signedIn: true, requests: [r], ...extra });
const review = { rating: 4 as const, body: "Très attentive.", createdAt: AT };

describe("reviews — only after a care the owner confirmed", () => {
  test("not before the end, nor before the confirmation", () => {
    assert.equal(reviewEligibility(withOwner(careRequest({ dates: { start: day(1), end: day(3) } })), "request", "r1"), "notConfirmed");
    assert.equal(reviewEligibility(withOwner(careRequest()), "request", "r1"), "notConfirmed");
  });
  test("never on a request that was not accepted", () => {
    assert.equal(reviewEligibility(withOwner(careRequest({ status: "declined" })), "request", "r1"), "notAccepted");
  });
  test("once confirmed: one review, signed with the first name and an initial", () => {
    const done = reducer(withOwner(careRequest()), { type: "confirmCareDone", target: "request", id: "r1", at: AT });
    assert.equal(reviewEligibility(done, "request", "r1"), null);
    const reviewed = reducer(done, { type: "addCareReview", target: "request", id: "r1", review });
    assert.equal(reviewed.requests[0].completion?.review?.authorName, "Samia B.");
    assert.equal(reviewEligibility(reviewed, "request", "r1"), "alreadyReviewed");
    const again = reducer(reviewed, { type: "addCareReview", target: "request", id: "r1", review: { ...review, rating: 1 } });
    assert.equal(again.requests[0].completion?.review?.rating, 4);
  });
  test("never by someone without an account, nor about one's own sitter profile", () => {
    const done = reducer(withOwner(careRequest()), { type: "confirmCareDone", target: "request", id: "r1", at: AT });
    assert.equal(reviewEligibility({ ...done, account: null }, "request", "r1"), "notOwner");
    const own = { ...done, requests: done.requests.map((r) => ({ ...r, sitterId: "me" })), sitter: sitterWorkspace(publishableProfile("me")) };
    assert.equal(reviewEligibility(own, "request", "r1"), "selfReview");
  });
  test("a rating from 1 to 5 is required; the comment is optional, up to 1000 characters", () => {
    assert.equal(makeReview(0, "", AT), null);
    assert.equal(makeReview(6, "", AT), null);
    assert.equal(makeReview(undefined, "Bien.", AT), null);
    assert.deepEqual(makeReview(5, "", AT, "Samia B."), { rating: 5, body: "", createdAt: AT, authorName: "Samia B." });
    assert.equal(REVIEW_BODY_MAX, 1000);
    assert.equal(makeReview(5, "x".repeat(1200), AT)?.body.length, 1000);
  });
  test("a local review appears on the sitter's profile, marked as local", () => {
    const done = reducer(withOwner(careRequest()), { type: "confirmCareDone", target: "request", id: "r1", at: AT });
    const reviewed = reducer(done, { type: "addCareReview", target: "request", id: "r1", review });
    const local = sitterReviews(reviewed, "amina-b").filter((r) => r.isLocal);
    assert.equal(local.length, 1);
    assert.equal(local[0].authorName, "Samia B.");
    assert.equal(local[0].isDemoFixture, false);
  });
  test("a sitter with no review has no score at all (« New on ETHALA »)", () => {
    const unrated = DEMO_SITTERS.find((s) => sitterReviews(INITIAL_STATE, s.id).length === 0);
    if (unrated) assert.equal(summarise(sitterReviews(INITIAL_STATE, unrated.id)), null);
    assert.equal(summarise([]), null);
  });
});

describe("review reports and moderation — the rating never changes", () => {
  const target = DEMO_REVIEWS[0];
  test("reporting marks it, once, without touching the score", () => {
    const before = summarise(sitterReviews(INITIAL_STATE, target.sitterId));
    const s = reducer(INITIAL_STATE, { type: "reportReview", reviewId: target.id, at: AT });
    const reported = sitterReviews(s, target.sitterId).find((r) => r.id === target.id)!;
    assert.equal(reported.reported, true);
    assert.deepEqual(summarise(sitterReviews(s, target.sitterId)), before);
    assert.equal(reducer(s, { type: "reportReview", reviewId: target.id, at: "2026-04-01T00:00:00Z" }), s);
  });
  test("hiding a comment keeps its rating in the average", () => {
    const before = summarise(sitterReviews(INITIAL_STATE, target.sitterId));
    let s = reducer(INITIAL_STATE, { type: "reportReview", reviewId: target.id, at: AT });
    s = reducer(s, { type: "moderateReview", reviewId: target.id, adminId: "admin-nadia", at: AT, hide: true, reason: "Propos injurieux." });
    const hidden = sitterReviews(s, target.sitterId).find((r) => r.id === target.id)!;
    assert.equal(hidden.commentHidden, true);
    assert.equal(hidden.rating, target.rating);
    assert.deepEqual(summarise(sitterReviews(s, target.sitterId)), before);
  });
  test("a decision needs a known administrator and a reason", () => {
    const s = reducer(INITIAL_STATE, { type: "reportReview", reviewId: target.id, at: AT });
    assert.equal(reducer(s, { type: "moderateReview", reviewId: target.id, adminId: "intruder", at: AT, hide: true, reason: "Propos." }), s);
    assert.equal(reducer(s, { type: "moderateReview", reviewId: target.id, adminId: "admin-nadia", at: AT, hide: true, reason: "" }), s);
  });
});
