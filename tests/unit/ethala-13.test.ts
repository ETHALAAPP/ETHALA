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
  evaluationProgress,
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
import { ASSESSMENT_IDS } from "@/data/assessment-questions";
import { ANSWER_MAX, makeOpenAttempt, type QuizAttempt } from "@/data/quiz";
import { INITIAL_STATE, reducer, stateFromRaw, type DemoState } from "@/state/demo/reducer";
import { emptySitterProfile } from "@/state/demo/reducer";
import type { SitterProfile } from "@/data/types";
import { toISODate, today } from "@/utils/dates";
import { approvedApplication, choiceAttempt, openAttempt, publishableProfile, readAnswers, rightAnswer, sitterWorkspace, wrongAnswer } from "./fixtures";

const TODAY = toISODate(today());
const AT = "2026-03-01T10:00:00.000Z";
const ALL_CHECKED = Object.fromEntries(CHECK_IDS.map((id) => [id, true])) as Checklist;
const NOT_PUBLISHED = { published: false, hidden: false };

/**
 * An applicant who answered every ADMISSION requirement and nothing more:
 * no public photo, no headline, no rates, no durations, no availability.
 */
function admissionOnlyApplicant(attempt: QuizAttempt = openAttempt("q1")): { app: SitterApplication; profile: SitterProfile } {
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
    quiz: [attempt],
    acknowledgments: { accuracy: true, responsibleCare: true, privacyRead: true },
  };
  return { app, profile };
}

const submit = (app: SitterApplication, profile: SitterProfile) =>
  applySitterDecision(app, { action: "submit", at: AT, profile, todayISO: TODAY });
const admin = (app: SitterApplication, decision: Record<string, unknown>) =>
  applyAdminDecision(app, { at: AT, adminId: "admin-nadia", ...decision } as never);
/** Under review, every written answer read (pre-beta). */
const inReview = (app: SitterApplication, profile: SitterProfile) => readAnswers(admin(submit(app, profile)!, { action: "startReview" })!);

/** An application SENT with the multiple-choice questionnaire, before the
    written one replaced it: it is read and decided as it was sent. */
function sentWithOldQuiz(pick: (id: string) => number) {
  const { app, profile } = admissionOnlyApplicant();
  const old = choiceAttempt("q1", pick);
  const sent = submit(app, profile)!;
  return {
    profile,
    app: { ...sent, quiz: [old], snapshots: sent.snapshots.map((s) => ({ ...s, assessment: old })) } as SitterApplication,
  };
}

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
  /* Updated in pre-beta: ten written answers, and no score at all. */
  test("ten written answers, whatever they say, can be submitted", () => {
    const { app, profile } = admissionOnlyApplicant(openAttempt("q1", "Je ne sais pas."));
    assert.equal(app.quiz[0].questionIds.length, 10);
    assert.equal("score" in app.quiz[0], false);
    assert.deepEqual(missingRequirements(app, profile, TODAY).map((r) => r.id), []);
    assert.equal(submit(app, profile)?.status, "submitted");
  });
  test("an incomplete attempt is not an attempt, and without one nothing is sent", () => {
    const { app, profile } = admissionOnlyApplicant();
    const nine = Object.fromEntries(ASSESSMENT_IDS.slice(0, 9).map((id) => [id, "x"]));
    assert.equal(makeOpenAttempt("q", nine, AT, AT), null);
    assert.equal(makeOpenAttempt("q", { ...nine, [ASSESSMENT_IDS[9]]: "   " }, AT, AT), null, "spaces are not an answer");
    const none = { ...app, quiz: [] };
    assert.deepEqual(missingRequirements(none, profile, TODAY).map((r) => r.id), ["assessment"]);
    assert.equal(canSubmit(none, profile, TODAY), false);
    const whole = openAttempt("q");
    assert.equal(recordAttempt(none, { ...whole, answers: whole.answers.slice(0, 9) }), null);
  });
  test("a long answer is kept up to its limit", () => {
    const attempt = openAttempt("q", "a".repeat(ANSWER_MAX + 50));
    assert.equal(attempt.answers[0].length, ANSWER_MAX);
  });
  test("a draft with only an old multiple-choice attempt answers the written questionnaire; the old one is kept", () => {
    const { app, profile } = admissionOnlyApplicant(choiceAttempt("old"));
    assert.deepEqual(missingRequirements(app, profile, TODAY).map((r) => r.id), ["assessment"]);
    assert.equal(canStartAssessment(app), true);
    const answered = recordAttempt(app, openAttempt("q1"))!;
    assert.deepEqual(answered.quiz.map((a) => a.id), ["old", "q1"]);
    assert.equal(canSubmit(answered, profile, TODAY), true);
    assert.equal(canStartAssessment(answered), false);
  });
  test("no automatic decision: weak answers neither reject nor block", () => {
    const { app, profile } = admissionOnlyApplicant(openAttempt("q1", "?"));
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
    const first = recordAttempt(blank, openAttempt("q1"))!;
    assert.equal(first.quiz.length, 1);
    assert.equal(canStartAssessment(first), false);
    assert.equal(recordAttempt(first, openAttempt("q2")), null, "no free retry");
  });
  test("the reducer refuses a second attempt, including after a reload", () => {
    const { app, profile } = admissionOnlyApplicant();
    const s0: DemoState = { ...INITIAL_STATE, sitter: { profile, published: false, hidden: false, idDocument: null, application: app } } as DemoState;
    const retry = openAttempt("q2");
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
    const { app, profile } = admissionOnlyApplicant();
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

    const second = recordAttempt(correction, openAttempt("q2"))!;
    assert.deepEqual(second.quiz.map((a) => a.id), ["q1", "q2"], "the original is preserved");
    assert.equal(second.reassessments[0].attemptId, "q2");
    assert.equal(canStartAssessment(second), false);
    assert.equal(recordAttempt(second, openAttempt("q3")), null);
    assert.equal(assessedAttempt(second)?.id, "q2");

    const again = submit(second, profile)!;
    assert.equal(again.snapshots.at(-1)?.assessment?.id, "q2");
    assert.equal(again.snapshots[0].assessment?.id, "q1", "the first version keeps the first attempt");
  });
  test("a forged grant cannot open free retries", () => {
    const { app, profile } = admissionOnlyApplicant();
    const forged = { ...app, reassessments: [{ id: "x", at: AT, by: "", reason: "x", attemptId: null }], quiz: [app.quiz[0], openAttempt("q2")] };
    assert.equal(canStartAssessment(forged), false, "one attempt per grant, plus the first");
  });
});

describe("snapshots keep the assessed attempt", () => {
  test("the submitted attempt is copied into the snapshot", () => {
    const { app, profile } = admissionOnlyApplicant();
    const sent = submit(app, profile)!;
    assert.deepEqual(sent.snapshots[0].assessment, app.quiz[0]);
  });
  test("erasing the attempts from storage neither loses the attempt nor frees a retry", () => {
    const { app, profile } = admissionOnlyApplicant();
    const sent = JSON.parse(JSON.stringify(submit(app, profile)!));
    sent.quiz = [];
    sent.status = "draft";
    const restored = restoreApplication(sent, "me")!;
    assert.deepEqual(restored.quiz.map((a) => a.id), ["q1"]);
    assert.deepEqual(restored.snapshots[0].assessment, app.quiz[0]);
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
  test("an application sent with the old questionnaire: a critical mistake needs a written justification", () => {
    const { app } = sentWithOldQuiz(wrongAnswer);
    const review = admin(app, { action: "startReview" })!;
    assert.equal(approvalNeedsJustification(review), true);
    assert.equal(admin(review, { action: "approve", checklist: ALL_CHECKED }), null);
    assert.equal(admin(review, { action: "approve", checklist: ALL_CHECKED, justification: "ok" }), null);
    const why = "Entretien téléphonique : la candidate connaît la conduite à tenir.";
    assert.ok(why.length >= JUSTIFICATION_MIN);
    const approved = admin(review, { action: "approve", checklist: ALL_CHECKED, justification: why })!;
    assert.equal(approved.status, "approved");
    assert.equal(approved.history.at(-1)?.reason, why);
    const clean = admin(sentWithOldQuiz(rightAnswer).app, { action: "startReview" })!;
    assert.equal(admin(clean, { action: "approve", checklist: ALL_CHECKED })?.status, "approved");
  });
  /* pre-beta: a person reads the ten answers. */
  test("no approval before every written answer is read", () => {
    const { app, profile } = admissionOnlyApplicant();
    const review = admin(submit(app, profile)!, { action: "startReview" })!;
    assert.deepEqual(evaluationProgress(review), { read: 0, total: 10, dangerous: 0 });
    assert.equal(admin(review, { action: "approve", checklist: ALL_CHECKED }), null);
    assert.equal(admin(readAnswers(review, "toClarify"), { action: "approve", checklist: ALL_CHECKED })?.status, "approved");
  });
  test("a dangerous answer blocks the approval, never refuses by itself, and can be refused with a reason", () => {
    const { app, profile } = admissionOnlyApplicant();
    const review = admin(inReview(app, profile), { action: "evaluate", questionId: ASSESSMENT_IDS[3], mark: "dangerous", note: "Frapper l'animal." })!;
    assert.equal(review.status, "inReview");
    assert.equal(admin(review, { action: "approve", checklist: ALL_CHECKED, justification: "Une longue justification." }), null);
    assert.equal(admin(review, { action: "reject", reason: "Réponse dangereuse pour l'animal.", checklist: EMPTY_CHECKLIST })?.status, "rejected");
    const reread = admin(review, { action: "evaluate", questionId: ASSESSMENT_IDS[3], mark: "satisfactory", note: "" })!;
    assert.equal(admin(reread, { action: "approve", checklist: ALL_CHECKED })?.status, "approved");
  });
  test("answers are evaluated during the review only, one attempt at a time, and survive a reload", () => {
    const { app, profile } = admissionOnlyApplicant();
    const sent = submit(app, profile)!;
    const mark = { action: "evaluate", questionId: ASSESSMENT_IDS[0], mark: "toClarify", note: " À préciser " };
    assert.equal(admin(sent, mark), null, "not before the review starts");
    const review = admin(sent, { action: "startReview" })!;
    assert.equal(admin(review, { ...mark, questionId: "unknown" }), null);
    const read = admin(review, mark)!;
    assert.equal(read.evaluations.q1[ASSESSMENT_IDS[0]].note, "À préciser");
    const restored = restoreApplication(JSON.parse(JSON.stringify(read)), "me")!;
    assert.deepEqual(restored.evaluations, read.evaluations);
  });
  test("the admin may still refuse it, with a reason", () => {
    const { app, profile } = admissionOnlyApplicant();
    const rejected = admin(inReview(app, profile), { action: "reject", reason: "Conduite d'urgence inadaptée.", checklist: EMPTY_CHECKLIST })!;
    assert.equal(rejected.status, "rejected");
    assert.equal(canStartAssessment(rejected), false, "applying again keeps the locked attempt");
  });
  test("the fictional applicants each carry exactly one attempt; a refused one had dangerous answers", () => {
    const pending = DEMO_APPLICATIONS.filter((a) => a.sitterId.startsWith("applicant-"));
    assert.ok(pending.every((a) => a.quiz.length === 1));
    assert.ok(pending.some((a) => a.status === "rejected" && (evaluationProgress(a)?.dangerous ?? 0) > 0));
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
    /* Updated in pre-beta: the written plan is a question of the assessment;
       the profile says how the sitter reaches a vet. */
    const noVet = { ...profile, care: { ...profile.care, emergency: { ...profile.care.emergency, canReachVet: "unknown" as const } } };
    assert.ok(missingPublication(app, noVet).some((r) => r.id === "emergency"));
    const noLimits = { ...profile, limits: [], restrictions: [], confirmedSections: profile.confirmedSections.filter((s) => s !== "limits") };
    assert.ok(missingPublication(app, noLimits).some((r) => r.id === "limits"));
    const noServices = { ...profile, services: [] };
    assert.ok(missingPublication(app, noServices).some((r) => r.id === "services"));
    assert.ok(missingRequirements({ ...app, identity: { ...app.identity, selfie: null } }, profile, TODAY).some((r) => r.id === "identity"));
    assert.equal(canSubmit({ ...app, acknowledgments: { ...app.acknowledgments, accuracy: false } }, profile, TODAY), false);
  });
});

describe("activation — private until finished, then a deliberate act", () => {
  test("food is one question, so no second answer can disagree (Updated in pre-beta)", () => {
    const profile = emptySitterProfile("me");
    const state = { ...INITIAL_STATE, sitter: sitterWorkspace(profile, { approved: false, published: false }) };
    const withFood = reducer(state, { type: "patchSitterProfile", patch: { foodProvided: true } });
    assert.equal(withFood.sitter?.profile.foodProvided, true);
    assert.equal(withFood.sitter?.profile.care.feeding, null, "the routine is asked apart");
    const withoutFood = reducer(withFood, { type: "patchSitterProfile", patch: { foodProvided: false } });
    assert.equal(withoutFood.sitter?.profile.foodProvided, false);
  });

  test("evaluation and identity alone can be sent and approved, but an incomplete profile cannot activate", () => {
    const { app } = admissionOnlyApplicant();
    const profile = emptySitterProfile("me");
    assert.equal(guidedNextPath(emptyApplication("me"), NOT_PUBLISHED, profile, TODAY), APPLY.quiz);
    const pending = submit({ ...app, general: emptyApplication("me").general }, profile);
    assert.ok(pending);
    assert.equal(pending.status, "submitted");
    assert.equal(canActivate(pending, profile), false);
    const reviewing = readAnswers(admin(pending, { action: "startReview" })!);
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
    assert.equal(canActivate(ready, { ...full, limits: [], restrictions: [], confirmedSections: full.confirmedSections.filter((id) => id !== "limits") }), false);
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
  test("a 1.2 draft with several free retries keeps them all, and answers the written questionnaire once (Updated in pre-beta)", () => {
    const { app, profile } = admissionOnlyApplicant();
    const raw = JSON.parse(JSON.stringify({ ...app, quiz: [choiceAttempt("q1", wrongAnswer), choiceAttempt("q2")] }));
    raw.quiz = raw.quiz.map((a: Record<string, unknown>) => ({ ...a, passed: a.id === "q2" }));
    delete raw.reassessments;
    const s = stateFromRaw(v5({ profile, published: false, hidden: false, idDocument: null, application: raw }));
    assert.deepEqual(s.sitter?.application.quiz.map((a) => a.id), ["q1", "q2"]);
    assert.equal(assessedAttempt(s.sitter!.application), null);
    const answered = recordAttempt(s.sitter!.application, openAttempt("q3"))!;
    assert.equal(assessedAttempt(answered)?.id, "q3");
    assert.equal(canStartAssessment(answered), false);
  });
  test("a 1.2 application waiting for review is not reopened, and keeps the questionnaire it was sent with", () => {
    const { app, profile } = sentWithOldQuiz(wrongAnswer);
    const sent = JSON.parse(JSON.stringify(app));
    const s = stateFromRaw(v5({ profile, published: false, hidden: false, idDocument: null, application: sent }));
    assert.equal(s.sitter?.application.status, "submitted");
    const kept = s.sitter!.application.snapshots[0].assessment;
    assert.ok(kept?.kind === "choice" && kept.criticalMistakes.length > 0);
    assert.equal(canStartAssessment(s.sitter!.application), false);
  });
});

test("a first application restores and submits exactly the required fictional sides", () => {
  const { app, profile } = admissionOnlyApplicant();
  for (const identity of [
    app.identity,
    { documentType: "passport", front: "pp-page-a", back: null, selfie: "selfie-a" },
    { documentType: "drivingLicence", front: "dl-front-a", back: "dl-back-a", selfie: "selfie-a" },
  ]) {
    const restored = restoreApplication({ ...app, identity }, app.sitterId)!;
    assert.deepEqual(submit(restored, profile)?.snapshots[0].identity, identity);
    for (const slot of ["front", "selfie", ...(identity.back ? ["back"] : [])]) {
      assert.equal(submit({ ...restored, identity: { ...restored.identity, [slot]: null } }, profile), null);
    }
  }
});
