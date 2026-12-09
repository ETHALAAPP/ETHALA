/* ETHALA 1.3 — sitter admission simplified: an assessment rather than an
   exam, one locked attempt with administrator-granted reassessments, and
   admission separated from the activation of the public profile. */
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  CHECK_IDS,
  CORRECTION_SECTIONS,
  EMPTY_CHECKLIST,
  JUSTIFICATION_MIN,
  applyAdminDecision,
  applySitterDecision,
  approvalNeedsJustification,
  assessedAttempt,
  canActivate,
  canStartAssessment,
  canSubmit,
  criticalChanges,
  discoverable,
  emptyApplication,
  guidedNextPath,
  missingPublication,
  missingRequirements,
  nextAction,
  recordAttempt,
  restoreApplication,
  sitterStage,
  APPLY,
  type Checklist,
  type SitterApplication,
} from "@/data/admission";
import { DEMO_APPLICATIONS, demoApplicationProfile } from "@/data/demo-applications";
import { sitterDiscoverable } from "@/data/eligibility";
import { QUIZ_LENGTH, makeAttempt, questionsForAttempt, type QuizAttempt } from "@/data/quiz";
import { getQuestion } from "@/data/quiz-bank";
import { INITIAL_STATE, reducer, stateFromRaw, type DemoState } from "@/state/demo/reducer";
import { emptySitterProfile } from "@/state/demo/reducer";
import type { SitterProfile } from "@/data/types";
import { toISODate, today } from "@/utils/dates";
import { approvedApplication, publishableProfile, sitterWorkspace } from "./fixtures";

const TODAY = toISODate(today());
const AT = "2026-03-01T10:00:00.000Z";
const ALL_CHECKED = Object.fromEntries(CHECK_IDS.map((id) => [id, true])) as Checklist;
const NOT_PUBLISHED = { published: false, hidden: false };

const right = (id: string) => getQuestion(id)!.correct;
const wrong = (id: string) => (getQuestion(id)!.correct + 1) % getQuestion(id)!.options.length;

function attemptFor(profile: SitterProfile, index: number, id: string, pick: (qid: string) => number): QuizAttempt {
  const ids = questionsForAttempt(profile.services, profile.acceptedSpecies, index);
  return makeAttempt(id, ids, ids.map(pick), AT, AT)!;
}

/**
 * An applicant who answered every ADMISSION requirement and nothing more:
 * no public photo, no headline, no rates, no durations, no availability.
 */
function admissionOnlyApplicant(pick: (qid: string) => number = right): { app: SitterApplication; profile: SitterProfile } {
  const fixture = demoApplicationProfile("applicant-rania-d")!;
  const profile: SitterProfile = {
    ...fixture,
    id: "me",
    isDemoFixture: false,
    photoUrl: undefined,
    headline: { en: "", fr: "", ar: "" },
    about: { en: "", fr: "", ar: "" },
    rates: {},
    serviceDurations: {},
    declaredUnavailable: [],
    confirmedSections: fixture.confirmedSections.filter((s) => s !== "availability"),
  };
  const app: SitterApplication = {
    ...emptyApplication("me"),
    general: { legalFirstName: "Lina", legalLastName: "Kaci", birthDate: "1990-04-02", phone: "0550123456", email: "" },
    identity: { documentType: "nationalId", front: "nid-front-a", back: "nid-back-a", selfie: "selfie-a" },
    quiz: [attemptFor(profile, 0, "q1", pick)],
    acknowledgments: { accuracy: true, responsibleCare: true, privacyRead: true },
  };
  return { app, profile };
}

const submit = (app: SitterApplication, profile: SitterProfile) =>
  applySitterDecision(app, { action: "submit", at: AT, profile, todayISO: TODAY });
const admin = (app: SitterApplication, decision: Record<string, unknown>) =>
  applyAdminDecision(app, { at: AT, adminId: "admin-nadia", ...decision } as never);
const inReview = (app: SitterApplication, profile: SitterProfile) => admin(submit(app, profile)!, { action: "startReview" })!;

/** A finished public profile on top of an admission-only applicant. */
const finished = (profile: SitterProfile): SitterProfile => ({
  ...profile,
  photoUrl: "data:image/png;base64,AAAA",
  headline: { en: "Calm walks.", fr: "Calm walks.", ar: "Calm walks." },
  rates: Object.fromEntries(profile.services.map((s) => [s, s === "walk" ? 500 : 1500])),
  serviceDurations: { walk: 45, atOwner: 30 },
  confirmedSections: [...profile.confirmedSections, "availability"],
});

/* -------------------------------------------------- 1. the assessment */

describe("assessment — completion is required, never a score", () => {
  test("0/10 with every critical question wrong can still be submitted", () => {
    const { app, profile } = admissionOnlyApplicant(wrong);
    assert.equal(app.quiz[0].score, 0);
    assert.equal(app.quiz[0].criticalOk, false);
    assert.deepEqual(missingRequirements(app, profile, TODAY).map((r) => r.id), []);
    assert.equal(canSubmit(app, profile, TODAY), true);
    assert.equal(submit(app, profile)?.status, "submitted");
  });
  test("any score from 0 to 10 submits", () => {
    for (let wrongCount = 0; wrongCount <= QUIZ_LENGTH; wrongCount++) {
      const { app, profile } = admissionOnlyApplicant();
      const ids = app.quiz[0].questionIds;
      const attempt = makeAttempt("qx", ids, ids.map((id, i) => (i < wrongCount ? wrong(id) : right(id))), AT, AT)!;
      assert.equal(attempt.score, QUIZ_LENGTH - wrongCount);
      assert.equal(canSubmit({ ...app, quiz: [attempt] }, profile, TODAY), true, `${attempt.score}/10`);
    }
  });
  test("an incomplete attempt is not an attempt, and without one nothing is sent", () => {
    const { app, profile } = admissionOnlyApplicant();
    const ids = app.quiz[0].questionIds;
    assert.equal(makeAttempt("q-incomplete", ids, [...ids.slice(0, 9).map(right), null], AT, AT), null);
    const none = { ...app, quiz: [] };
    assert.deepEqual(missingRequirements(none, profile, TODAY).map((r) => r.id), ["assessment"]);
    assert.equal(canSubmit(none, profile, TODAY), false);
    assert.equal(recordAttempt(none, { ...app.quiz[0], answers: app.quiz[0].answers.slice(0, 9) }), null);
  });
  test("no automatic decision: a critical mistake neither rejects nor blocks", () => {
    const { app, profile } = admissionOnlyApplicant(wrong);
    const sent = submit(app, profile)!;
    assert.equal(sent.status, "submitted", "not refused automatically");
    assert.equal(sent.identityStatus, "submitted");
  });
});

describe("assessment — one locked attempt, retries only by an administrator", () => {
  test("the first attempt is free; after it, nothing more without a grant", () => {
    const { app, profile } = admissionOnlyApplicant();
    const blank = { ...app, quiz: [] };
    assert.equal(canStartAssessment(blank), true);
    const first = recordAttempt(blank, app.quiz[0])!;
    assert.equal(first.quiz.length, 1);
    assert.equal(canStartAssessment(first), false);
    assert.equal(recordAttempt(first, attemptFor(profile, 1, "q2", right)), null, "no free retry");
  });
  test("the reducer refuses a second attempt, including after a reload", () => {
    const { app, profile } = admissionOnlyApplicant(wrong);
    const s0: DemoState = { ...INITIAL_STATE, sitter: { profile, published: false, hidden: false, idDocument: null, application: app } } as DemoState;
    const retry = attemptFor(profile, 1, "q2", right);
    assert.equal(reducer(s0, { type: "addQuizAttempt", attempt: retry }), s0);
    const reloaded = stateFromRaw(JSON.stringify({ version: 6, entered: true, sitter: s0.sitter }));
    assert.equal(reloaded.sitter?.application.quiz.length, 1);
    assert.equal(reducer(reloaded, { type: "addQuizAttempt", attempt: retry }).sitter?.application.quiz.length, 1);
  });
  test("no attempt while the application is with the team", () => {
    const { app, profile } = admissionOnlyApplicant();
    const sent = submit(app, profile)!;
    assert.equal(canStartAssessment({ ...sent, quiz: [] }), false);
  });
  test("an administrator's reassessment allows exactly one more attempt; every attempt is kept", () => {
    const { app, profile } = admissionOnlyApplicant(wrong);
    const review = inReview(app, profile);
    const correction = admin(review, {
      action: "requestCorrection",
      reason: "Merci de refaire l'évaluation.",
      sections: ["assessment"],
      checklist: EMPTY_CHECKLIST,
      todayISO: TODAY,
    })!;
    assert.equal(correction.reassessments.length, 1);
    assert.equal(assessedAttempt(correction), null, "the assessment is owed again");
    assert.deepEqual(missingRequirements(correction, profile, TODAY).map((r) => r.id), ["assessment"]);
    assert.equal(canSubmit(correction, profile, TODAY), false);
    assert.equal(canStartAssessment(correction), true);

    const second = recordAttempt(correction, attemptFor(profile, 1, "q2", right))!;
    assert.deepEqual(second.quiz.map((a) => a.id), ["q1", "q2"], "the original is preserved");
    assert.equal(second.reassessments[0].attemptId, "q2");
    assert.equal(canStartAssessment(second), false);
    assert.equal(recordAttempt(second, attemptFor(profile, 2, "q3", right)), null);
    assert.equal(assessedAttempt(second)?.id, "q2");

    const again = submit(second, profile)!;
    assert.equal(again.snapshots.at(-1)?.assessment?.id, "q2");
    assert.equal(again.snapshots[0].assessment?.id, "q1", "the first version keeps the first attempt");
  });
  test("a forged grant cannot open free retries", () => {
    const { app, profile } = admissionOnlyApplicant();
    const forged = { ...app, reassessments: [{ id: "x", at: AT, by: "", reason: "x", attemptId: null }], quiz: [app.quiz[0], attemptFor(profile, 1, "q2", right)] };
    assert.equal(canStartAssessment(forged), false, "one attempt per grant, plus the first");
  });
});

describe("snapshots keep the assessed attempt", () => {
  test("the submitted attempt is copied into the snapshot", () => {
    const { app, profile } = admissionOnlyApplicant(wrong);
    const sent = submit(app, profile)!;
    assert.deepEqual(sent.snapshots[0].assessment, app.quiz[0]);
  });
  test("erasing the attempts from storage neither loses the attempt nor frees a retry", () => {
    const { app, profile } = admissionOnlyApplicant(wrong);
    const sent = JSON.parse(JSON.stringify(submit(app, profile)!));
    sent.quiz = [];
    sent.status = "draft";
    const restored = restoreApplication(sent, "me")!;
    assert.deepEqual(restored.quiz.map((a) => a.id), ["q1"]);
    assert.equal(restored.snapshots[0].assessment?.score, 0, "re-scored from the answers");
    assert.equal(canStartAssessment(restored), false);
  });
  test("a 1.2 snapshot naming its attempt by id is resolved to the attempt", () => {
    const { app, profile } = admissionOnlyApplicant();
    const sent = JSON.parse(JSON.stringify(submit(app, profile)!));
    delete sent.snapshots[0].assessment;
    sent.snapshots[0].quizAttemptId = "q1";
    sent.snapshots[0].publishAfterApproval = true;
    const restored = restoreApplication(sent, "me")!;
    assert.equal(restored.snapshots[0].assessment?.id, "q1");
    assert.equal("publishAfterApproval" in restored.snapshots[0], false);
  });
});

describe("the admin review — assessment reviewed, critical mistakes justified", () => {
  test("the checklist reads « assessment reviewed », not « quiz passed »", () => {
    assert.ok(CHECK_IDS.includes("assessmentReviewed"));
    assert.equal((CHECK_IDS as readonly string[]).includes("quizPassed"), false);
    assert.ok(CORRECTION_SECTIONS.includes("assessment"));
  });
  test("a clean assessment is approved with the checklist alone", () => {
    const { app, profile } = admissionOnlyApplicant();
    const review = inReview(app, profile);
    assert.equal(approvalNeedsJustification(review), false);
    assert.equal(admin(review, { action: "approve", checklist: { ...ALL_CHECKED, assessmentReviewed: false } }), null);
    assert.equal(admin(review, { action: "approve", checklist: ALL_CHECKED })?.status, "approved");
  });
  test("after a critical mistake, approval needs a written justification", () => {
    const { app, profile } = admissionOnlyApplicant(wrong);
    const review = inReview(app, profile);
    assert.equal(approvalNeedsJustification(review), true);
    assert.equal(admin(review, { action: "approve", checklist: ALL_CHECKED }), null);
    assert.equal(admin(review, { action: "approve", checklist: ALL_CHECKED, justification: "ok" }), null);
    const why = "Entretien téléphonique : la candidate connaît la conduite à tenir.";
    assert.ok(why.length >= JUSTIFICATION_MIN);
    const approved = admin(review, { action: "approve", checklist: ALL_CHECKED, justification: why })!;
    assert.equal(approved.status, "approved");
    assert.equal(approved.history.at(-1)?.reason, why);
  });
  test("the admin may still refuse it, with a reason", () => {
    const { app, profile } = admissionOnlyApplicant(wrong);
    const rejected = admin(inReview(app, profile), { action: "reject", reason: "Conduite d'urgence inadaptée.", checklist: EMPTY_CHECKLIST })!;
    assert.equal(rejected.status, "rejected");
    assert.equal(canStartAssessment(rejected), false, "applying again keeps the locked attempt");
  });
  test("the fictional applicants each carry exactly one attempt, one with a critical mistake", () => {
    const pending = DEMO_APPLICATIONS.filter((a) => a.sitterId.startsWith("applicant-"));
    assert.ok(pending.every((a) => a.quiz.length === 1));
    assert.ok(pending.some((a) => a.status === "inReview" && approvalNeedsJustification(a)));
  });
});

/* -------------------------------------- 2. admission vs publication */

describe("admission does not wait for the commercial fields", () => {
  test("no photo, headline, bio, rates, durations or availability: admission is complete", () => {
    const { app, profile } = admissionOnlyApplicant();
    assert.deepEqual(missingRequirements(app, profile, TODAY).map((r) => r.id), []);
    assert.deepEqual(
      missingPublication(app, profile).map((r) => r.id),
      ["photo", "headline", "rates", "durations", "availability"],
    );
  });
  test("and the administrator can approve it", () => {
    const { app, profile } = admissionOnlyApplicant();
    const approved = admin(inReview(app, profile), { action: "approve", checklist: ALL_CHECKED })!;
    assert.equal(approved.status, "approved");
  });
  test("safety and services are required for publication, while documents and acknowledgments gate submission", () => {
    const { app, profile } = admissionOnlyApplicant();
    const noPlan = { ...profile, care: { ...profile.care, emergency: { ...profile.care.emergency, plan: { en: "", fr: "", ar: "" } } } };
    assert.ok(missingPublication(app, noPlan).some((r) => r.id === "emergency"));
    const noLimits = { ...profile, limits: [], confirmedSections: profile.confirmedSections.filter((s) => s !== "limits") };
    assert.ok(missingPublication(app, noLimits).some((r) => r.id === "limits"));
    const noServices = { ...profile, services: [] };
    assert.ok(missingPublication(app, noServices).some((r) => r.id === "services"));
    assert.ok(missingRequirements({ ...app, identity: { ...app.identity, selfie: null } }, profile, TODAY).some((r) => r.id === "identity"));
    assert.equal(canSubmit({ ...app, acknowledgments: { ...app.acknowledgments, accuracy: false } }, profile, TODAY), false);
  });
});

describe("activation — private until finished, then a deliberate act", () => {
  test("the pricing declaration and the detailed feeding plan cannot disagree", () => {
    const profile = emptySitterProfile("me");
    const state = { ...INITIAL_STATE, sitter: sitterWorkspace(profile, { approved: false, published: false }) };
    const withFood = reducer(state, { type: "patchSitterProfile", patch: { foodProvided: true } });
    assert.equal(withFood.sitter?.profile.care.feeding, "sitterProvides");
    const withoutFood = reducer(withFood, { type: "patchSitterProfile", patch: { foodProvided: false } });
    assert.equal(withoutFood.sitter?.profile.care.feeding, null);
  });

  test("evaluation and identity alone can be sent and approved, but an incomplete profile cannot activate", () => {
    const { app } = admissionOnlyApplicant();
    const profile = emptySitterProfile("me");
    assert.equal(guidedNextPath(emptyApplication("me"), NOT_PUBLISHED, profile, TODAY), APPLY.quiz);
    const pending = submit({ ...app, general: emptyApplication("me").general }, profile);
    assert.ok(pending);
    assert.equal(pending.status, "submitted");
    assert.equal(canActivate(pending, profile), false);
    const reviewing = admin(pending, { action: "startReview" })!;
    const approved = admin(reviewing, { action: "approve", checklist: {
      ...EMPTY_CHECKLIST, documentReadable: true, identityConsistent: true, faceComparison: true, assessmentReviewed: true,
    } });
    assert.ok(approved);
    assert.equal(canActivate(approved, profile), false);
    const full = { ...finished(admissionOnlyApplicant().profile), foodProvided: false };
    assert.equal(canActivate(approved, full), false, "personal details are also required");
    const ready = { ...approved, general: app.general };
    assert.equal(canActivate(ready, full), true);
    assert.equal(canActivate(ready, { ...full, foodProvided: null }), false);
    assert.equal(canActivate(ready, { ...full, limits: [], confirmedSections: full.confirmedSections.filter((id) => id !== "limits") }), false);
  });

  const approvedApplicant = () => {
    const { app, profile } = admissionOnlyApplicant();
    return { app: admin(inReview(app, profile), { action: "approve", checklist: ALL_CHECKED })!, profile };
  };
  const workspace = (app: SitterApplication, profile: SitterProfile, published = false): DemoState =>
    ({ ...INITIAL_STATE, sitter: { profile, published, hidden: false, idDocument: null, application: app } }) as DemoState;

  test("approval publishes nothing", () => {
    const { app, profile } = admissionOnlyApplicant();
    const s = workspace(inReview(app, profile), profile);
    const after = reducer(s, { type: "adminDecide", applicationId: app.id, decision: { action: "approve", at: AT, adminId: "admin-nadia", checklist: ALL_CHECKED } });
    assert.equal(after.sitter?.application.status, "approved");
    assert.equal(after.sitter?.published, false);
    assert.equal(sitterDiscoverable(after, "me"), false);
  });
  test("missing publication essentials block activation", () => {
    const { app, profile } = approvedApplicant();
    assert.equal(canActivate(app, profile), false);
    assert.equal(nextAction(app, NOT_PUBLISHED, profile, TODAY), "finishProfile");
    assert.equal(sitterStage(app, NOT_PUBLISHED, profile), "approvedIncomplete");
    const s = workspace(app, profile);
    assert.equal(reducer(s, { type: "publishSitterProfile" }), s);
    for (const gap of ["photo", "rates", "durations", "availability"] as const) {
      const full = finished(profile);
      const broken: SitterProfile =
        gap === "photo"
          ? { ...full, photoUrl: undefined }
          : gap === "rates"
            ? { ...full, rates: { ...full.rates, walk: 50 } }
            : gap === "durations"
              ? { ...full, serviceDurations: {} }
              : { ...full, confirmedSections: full.confirmedSections.filter((x) => x !== "availability") };
      assert.equal(canActivate(app, broken), false, gap);
    }
  });
  test("the bio and the optional preferences never block it", () => {
    const { app, profile } = approvedApplicant();
    const full = finished(profile);
    assert.equal(full.about.fr, "", "no bio");
    assert.equal(canActivate(app, full), true);
    assert.equal(nextAction(app, NOT_PUBLISHED, full, TODAY), "activate");
    assert.equal(sitterStage(app, NOT_PUBLISHED, full), "ready");
  });
  test("declaring unavailable days counts as the availability set-up", () => {
    const { app, profile } = approvedApplicant();
    const full = { ...finished(profile), confirmedSections: profile.confirmedSections, declaredUnavailable: [{ start: TODAY, end: TODAY }] };
    assert.equal(canActivate(app, full), true);
  });
  test("finished and activated: discoverable, and the space moves to the sitter side", () => {
    const { app, profile } = approvedApplicant();
    const full = finished(profile);
    assert.equal(criticalChanges(app, full).length, 0, "a first photo after approval is not a change to review");
    const s = reducer(workspace(app, full), { type: "publishSitterProfile" });
    assert.equal(s.sitter?.published, true);
    assert.equal(s.activeWorkspace, "sitter");
    assert.equal(sitterDiscoverable(s, "me"), true);
    assert.equal(sitterStage(app, { published: true, hidden: false }, full), "active");
  });
  test("no proposal before activation", () => {
    const { app, profile } = approvedApplicant();
    const s = workspace(app, finished(profile));
    const post = INITIAL_STATE.posts.find((p) => p.status === "open");
    if (post) {
      const proposal = { id: "p-x", postId: post.id, sitterId: "me", status: "pending", createdAt: AT } as never;
      assert.equal(reducer(s, { type: "addProposal", proposal }).proposals.length, s.proposals.length);
    }
    assert.equal(discoverable(app, NOT_PUBLISHED, finished(profile)), false);
  });
  test("a suspended or changed profile cannot be activated", () => {
    const { app, profile } = approvedApplicant();
    const full = finished(profile);
    assert.equal(canActivate({ ...app, suspension: { reason: "x", at: AT, by: "admin-nadia" } }, full), false);
    const activated = reducer(workspace(app, full), { type: "publishSitterProfile" });
    const restored = stateFromRaw(JSON.stringify({ ...activated, version: 6 }));
    assert.ok(restored.sitter?.application.activationBaseline);
    assert.equal(canActivate(restored.sitter.application, { ...full, maxAnimals: full.maxAnimals + 1 }), false);
  });
  test("replacing a photo the reviewer saw is still a change to review", () => {
    const profile = publishableProfile("me", { photoUrl: "data:image/png;base64,BBBB" });
    const app = approvedApplication(profile);
    assert.ok(criticalChanges(app, { ...profile, photoUrl: "data:image/png;base64,CCCC" }).includes("photo"));
  });
});

describe("the guided path", () => {
  test("admission: the first unanswered requirement, then the submission screen", () => {
    const { app, profile } = admissionOnlyApplicant();
    assert.equal(guidedNextPath({ ...app, quiz: [] }, NOT_PUBLISHED, profile, TODAY), APPLY.quiz);
    assert.equal(guidedNextPath(app, NOT_PUBLISHED, profile, TODAY), APPLY.submit);
    const fresh = emptyApplication("me");
    assert.equal(guidedNextPath(fresh, NOT_PUBLISHED, emptySitterProfile("me"), TODAY), APPLY.quiz);
    assert.equal(guidedNextPath({ ...app, identity: fresh.identity }, NOT_PUBLISHED, profile, TODAY), APPLY.documents);
  });
  test("after approval: the publication steps, then nothing (activate from the hub)", () => {
    const { app, profile } = admissionOnlyApplicant();
    const approved = admin(inReview(app, profile), { action: "approve", checklist: ALL_CHECKED })!;
    assert.equal(guidedNextPath(approved, NOT_PUBLISHED, profile, TODAY), APPLY.about);
    assert.equal(guidedNextPath(approved, NOT_PUBLISHED, { ...profile, photoUrl: "x", headline: { en: "Hi", fr: "Hi", ar: "Hi" } }, TODAY), APPLY.services);
    assert.equal(guidedNextPath(approved, NOT_PUBLISHED, finished(profile), TODAY), null);
  });
  test("while pending: nothing to do", () => {
    const { app, profile } = admissionOnlyApplicant();
    assert.equal(guidedNextPath(submit(app, profile)!, NOT_PUBLISHED, profile, TODAY), null);
  });
});

/* -------------------------------------------------------- migration */

describe("migration from ETHALA 1.2 (storage v5)", () => {
  const v5 = (workspace: unknown) => JSON.stringify({ version: 5, entered: true, sitter: workspace });

  test("an approved, published profile stays approved and published", () => {
    const profile = publishableProfile("me");
    const ws = sitterWorkspace(profile);
    const raw = JSON.parse(JSON.stringify(ws));
    raw.application.acknowledgments = { accuracy: true, responsibleCare: true, privacyRead: true, publishAfterApproval: true };
    raw.application.checklist = { ...ALL_CHECKED, quizPassed: true };
    delete raw.application.reassessments;
    const s = stateFromRaw(v5(raw));
    assert.equal(s.sitter?.application.status, "approved");
    assert.equal(s.sitter?.published, true);
    assert.deepEqual(s.sitter?.application.reassessments, []);
    assert.equal("publishAfterApproval" in s.sitter!.application.acknowledgments, false);
    assert.equal(sitterDiscoverable(s, "me"), true, "discovery is unchanged for an active profile");
  });
  test("a 1.2 draft with several free retries keeps them all and gets no more", () => {
    const { app, profile } = admissionOnlyApplicant(wrong);
    const raw = JSON.parse(JSON.stringify({ ...app, quiz: [app.quiz[0], attemptFor(profile, 1, "q2", right)] }));
    raw.quiz = raw.quiz.map((a: Record<string, unknown>) => ({ ...a, passed: a.id === "q2" }));
    delete raw.reassessments;
    const s = stateFromRaw(v5({ profile, published: false, hidden: false, idDocument: null, application: raw }));
    assert.deepEqual(s.sitter?.application.quiz.map((a) => a.id), ["q1", "q2"]);
    assert.equal(assessedAttempt(s.sitter!.application)?.id, "q2");
    assert.equal(canStartAssessment(s.sitter!.application), false);
  });
  test("a 1.2 application waiting for review is not reopened", () => {
    const { app, profile } = admissionOnlyApplicant();
    const sent = JSON.parse(JSON.stringify(submit(app, profile)!));
    const s = stateFromRaw(v5({ profile, published: false, hidden: false, idDocument: null, application: sent }));
    assert.equal(s.sitter?.application.status, "submitted");
  });
});
