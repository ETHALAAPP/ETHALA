/* ---------------------------------------------------------------------------
   SITTER ADMISSION — the application, its review and the sitter's standing
   (ETHALA 1.2). Pure rules; the reducer stores what they return.

   Self-publication is gone. A sitter profile reaches owners only through a
   resumable APPLICATION reviewed by an administrator, then a deliberate
   ACTIVATION by the sitter:

     ADMISSION   assessment → identity specimens → submission → admin review
     PROFILE     personal information, experience and services, care and safety
     ACTIVATION  approved application + complete profile + explicit activation

   The sitter can work on the profile while the application is pending.
   Acknowledgments accompany submission and the simulated review is manual.

   THREE STATES, KEPT APART:

     application  draft · submitted · inReview · correction · approved ·
                  rejected · withdrawn
     identity     notStarted · submitted · pending · demoVerified ·
                  rejected · expired
     visibility   private · visible · hidden · suspended   (derived)

   Only an APPROVED application with a demo-verified identity, VISIBLE (the
   sitter activated it and did not hide it, no suspension), valid rates, its
   applicable profile requirements and no critical change awaiting review
   is discoverable, can receive a new request or send a proposal
   (`discoverable`). Every surface and every reducer guard asks that one
   function — the search, the public profile by direct URL, the request flow,
   the proposal flow.

   « demoVerified » is the end of a SIMULATION with fictional specimens; no
   identity is verified anywhere in this prototype, and no screen may say so
   without « démo ».

   Changes after approval: routine edits (rates, presentation text,
   availability, reductions of what is offered) need no new review. Legal
   identity, the public photo, the identity document, a new animal category
   or service, more capacity, or a material change to the home or the care
   conditions do (`criticalChanges`): the profile leaves the results until
   the change is reviewed, and the last approved snapshot is kept.
   ------------------------------------------------------------------------ */

import { isPhotoRef } from "./media-reference";
import { containmentNeedsReason, feedsAnimals, hostsAtHome } from "./care-conditions";
import {
  EMPTY_IDENTITY,
  documentExpired as documentExpiredOn,
  identityComplete,
  restoreIdentity,
  type IdentityMaterials,
} from "./identity-specimens";
import { latestAttempt, restoreAttempts, type OpenAttempt, type QuizAttempt } from "./quiz";
import { invalidRates, missingDurations, ratesValid } from "./rates";
import { SITTER_SECTIONS, missingRequired } from "./sitter-sections";
import { SITUATIONS, type Species, type SitterProfile } from "./types";
import { wilayaOfPlace } from "./algeria";
import { toISODate, today } from "@/utils/dates";

/* ------------------------------------------------------------------ states */

export type ApplicationStatus = "draft" | "submitted" | "inReview" | "correction" | "approved" | "rejected" | "withdrawn";
export const APPLICATION_STATUSES: readonly ApplicationStatus[] = [
  "draft",
  "submitted",
  "inReview",
  "correction",
  "approved",
  "rejected",
  "withdrawn",
];

export type IdentityStatus = "notStarted" | "submitted" | "pending" | "demoVerified" | "rejected" | "expired";
export const IDENTITY_STATUSES: readonly IdentityStatus[] = [
  "notStarted",
  "submitted",
  "pending",
  "demoVerified",
  "rejected",
  "expired",
];

export type Visibility = "private" | "visible" | "hidden" | "suspended";

/* -------------------------------------------------------------- the record */

/** Private: never on a public surface. The public name is derived from it. */
export type GeneralInfo = {
  legalFirstName: string;
  legalLastName: string;
  /** ISO `YYYY-MM-DD`. */
  birthDate: string | null;
  /** National significant number with the +213 prefix, e.g. `+213551234567`.
      Not verified, and no screen says it is. */
  phone: string;
  /** Optional. */
  email: string;
};

export const EMPTY_GENERAL: GeneralInfo = Object.freeze({
  legalFirstName: "",
  legalLastName: "",
  birthDate: null,
  phone: "",
  email: "",
});

/** The mandatory commitments of the application. ETHALA 1.3 removed the
    optional « publish as soon as approved »: activation is always a
    deliberate act of the sitter, after approval. */
export type Acknowledgments = {
  accuracy: boolean;
  responsibleCare: boolean;
  privacyRead: boolean;
};

export const EMPTY_ACKS: Acknowledgments = Object.freeze({
  accuracy: false,
  responsibleCare: false,
  privacyRead: false,
});

/** What was submitted, frozen. A later edit never alters it. */
export type ApplicationSnapshot = {
  /** Retain a reference only for a recoverable public portrait. */
  photoRef?: string;
  version: number;
  submittedAt: string;
  /** The profile as submitted, without the photo itself (`photoKey` stands
      for it, so a changed photo is detectable without storing it twice). */
  profile: Omit<SitterProfile, "photoUrl">;
  photoKey: string | null;
  general: GeneralInfo;
  identity: IdentityMaterials;
  /** The assessment attempt this version was sent with, COPIED (ETHALA
      1.3): the reviewer reads the very attempt that was submitted, and it
      survives anything that later happens to the list of attempts. */
  assessment: QuizAttempt | null;
  scope?: "assessmentIdentity";
};

export const CHECK_IDS = [
  "documentReadable",
  "identityConsistent",
  "faceComparison",
  /* ETHALA 1.3: « assessment reviewed », not « quiz passed » — there is no
     pass mark; the reviewer reads the answers. */
  "assessmentReviewed",
  "requiredFields",
  "careConditions",
  "emergencyPlan",
] as const;
export type CheckId = (typeof CHECK_IDS)[number];
export type Checklist = Record<CheckId, boolean>;
export const EMPTY_CHECKLIST: Checklist = Object.freeze(
  Object.fromEntries(CHECK_IDS.map((id) => [id, false])) as Checklist,
);
const IDENTITY_CHECKS: readonly CheckId[] = ["documentReadable", "identityConsistent", "faceComparison"];

export function reviewChecks(app: SitterApplication): readonly CheckId[] {
  return app.snapshots.at(-1)?.scope === "assessmentIdentity"
    ? [...IDENTITY_CHECKS, "assessmentReviewed"]
    : CHECK_IDS;
}

/** The parts of an application a correction can point at. */
export const CORRECTION_SECTIONS = [
  "general",
  "presentation",
  "services",
  "animals",
  "experience",
  "housing",
  "care",
  "identity",
  /* ETHALA 1.3: naming it grants ONE new assessment attempt. */
  "assessment",
] as const;
export type CorrectionSection = (typeof CORRECTION_SECTIONS)[number];

export type ApplicationAction =
  | "submit"
  | "withdraw"
  | "startReview"
  | "approve"
  | "requestCorrection"
  | "reject"
  | "suspend"
  | "reinstate"
  | "migrated";

export type Actor = { kind: "sitter" } | { kind: "admin"; id: string } | { kind: "system" };

export type ApplicationEvent = {
  id: string;
  at: string;
  actor: Actor;
  action: ApplicationAction;
  from: ApplicationStatus;
  to: ApplicationStatus;
  reason: string | null;
  sections: CorrectionSection[];
  snapshotVersion: number | null;
};

/** An administrator's permission for one more assessment attempt (ETHALA
    1.3). Consumed by the attempt it allowed (`attemptId`). */
export type Reassessment = {
  id: string;
  at: string;
  by: string;
  reason: string;
  attemptId: string | null;
};

/** A reviewer's reading of one written answer. Spelling is never a reason. */
export const ANSWER_MARKS = ["satisfactory", "toClarify", "dangerous"] as const;
export type AnswerMark = (typeof ANSWER_MARKS)[number];
/** Private to the administration: never shown to the applicant, never public. */
export type AnswerEvaluation = { mark: AnswerMark; note: string; by: string; at: string };
export const NOTE_MAX = 600;

export type SitterApplication = {
  id: string;
  sitterId: string;
  status: ApplicationStatus;
  identityStatus: IdentityStatus;
  general: GeneralInfo;
  identity: IdentityMaterials;
  /** Every completed assessment attempt, oldest first, never removed. */
  quiz: QuizAttempt[];
  /** Reassessments granted by an administrator, oldest first. */
  reassessments: Reassessment[];
  /** The administration's reading of the written answers: by attempt, then
      by question. Kept with the attempt it reads. */
  evaluations: Record<string, Record<string, AnswerEvaluation>>;
  acknowledgments: Acknowledgments;
  snapshots: ApplicationSnapshot[];
  /** The version last approved, kept through later changes. */
  approvedVersion: number | null;
  /** The first activated profile under the current publication rules. */
  activationBaseline?: ApplicationSnapshot;
  /** The open correction request, while `status` is `correction`. */
  correction: { sections: CorrectionSection[]; reason: string } | null;
  /** The reason of the last refusal. */
  rejectionReason: string | null;
  /** The reviewer's working checklist for the current review. */
  checklist: Checklist;
  /** A suspension by an administrator, with its reason. */
  suspension: { reason: string; at: string; by: string } | null;
  history: ApplicationEvent[];
  /** A profile published by itself before 1.2: carried over for review,
      never as approved. */
  migratedFromSelfPublication: boolean;
  /** Fictional applicants of the admin demo. */
  isDemoFixture: boolean;
};

export function emptyApplication(sitterId: string): SitterApplication {
  return {
    id: `app-${sitterId}`,
    sitterId,
    status: "draft",
    identityStatus: "notStarted",
    general: EMPTY_GENERAL,
    identity: EMPTY_IDENTITY,
    quiz: [],
    reassessments: [],
    evaluations: {},
    acknowledgments: EMPTY_ACKS,
    snapshots: [],
    approvedVersion: null,
    correction: null,
    rejectionReason: null,
    checklist: EMPTY_CHECKLIST,
    suspension: null,
    history: [],
    migratedFromSelfPublication: false,
    isDemoFixture: false,
  };
}

/* ------------------------------------------------- general information */

export const HEADLINE_MAX = 80;
export const BIO_MAX = 600;
export const MIN_AGE = 19;

/** Completed years between a birth date and a day, both ISO dates. */
export function completedYears(birthISO: string, todayISO: string): number {
  const [by, bm, bd] = birthISO.split("-").map(Number);
  const [ty, tm, td] = todayISO.split("-").map(Number);
  let years = ty - by;
  if (tm < bm || (tm === bm && td < bd)) years -= 1;
  return years;
}

export function oldEnough(birthISO: string | null, todayISO: string): boolean {
  return Boolean(birthISO && /^\d{4}-\d{2}-\d{2}$/.test(birthISO) && completedYears(birthISO, todayISO) >= MIN_AGE);
}

/**
 * An Algerian number, normalised to `+213` and the national significant
 * number: a mobile (5, 6 or 7 then 8 digits) or a landline (2, 3 or 4 then 7
 * digits). Accepts `0551 23 45 67`, `+213 551234567`, `00213…`. Null when it
 * is not one.
 */
export function normalizeAlgerianPhone(input: string): string | null {
  const digits = input.replace(/[\s.\-()]/g, "");
  const national = digits.startsWith("+213")
    ? digits.slice(4)
    : digits.startsWith("00213")
      ? digits.slice(5)
      : digits.startsWith("0")
        ? digits.slice(1)
        : null;
  if (national === null || !/^\d+$/.test(national)) return null;
  if (/^[567]\d{8}$/.test(national) || /^[234]\d{7}$/.test(national)) return `+213${national}`;
  return null;
}

export function emailValid(email: string): boolean {
  return email === "" || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

/** « Lina K. » — the only public form of the name. */
export function publicNameFrom(general: Pick<GeneralInfo, "legalFirstName" | "legalLastName">): string {
  const first = general.legalFirstName.trim();
  const initial = general.legalLastName.trim().charAt(0).toUpperCase();
  return first ? `${first}${initial ? ` ${initial}.` : ""}` : "";
}

/* -------------------------------------------------------- requirements */

/** The five short steps of the application (ETHALA 1.3), then the publication
    steps after approval. */
export type RequirementGroup = "personal" | "experience" | "care" | "assessment" | "identity" | "publication";

export const ADMISSION_STEPS = ["assessment", "identity"] as const;
export type AdmissionStep = (typeof ADMISSION_STEPS)[number];

export const PUBLICATION_STEPS = ["personal", "experience", "care"] as const;
export type PublicationStep = (typeof PUBLICATION_STEPS)[number];

export type Requirement = {
  id: string;
  group: RequirementGroup;
  /** For a publication requirement, the finish-my-profile step it belongs to. */
  step: AdmissionStep | PublicationStep;
  section: CorrectionSection | null;
  /** Where the applicant answers it. */
  path: string;
  ok: boolean;
};

export const APPLY = {
  identity: "/sitter/apply/identity",
  contact: "/sitter/apply/contact",
  area: "/sitter/apply/area",
  about: "/sitter/profile/about",
  services: "/sitter/profile/services",
  animals: "/sitter/profile/animals",
  experience: "/sitter/profile/experience",
  professional: "/sitter/profile/professional",
  housing: "/sitter/profile/housing",
  care: "/sitter/profile/care",
  limits: "/sitter/profile/limits",
  availability: "/sitter/profile/availability",
  quiz: "/sitter/apply/quiz",
  documents: "/sitter/apply/documents",
  submit: "/sitter/apply/submit",
} as const;

const text = (l: { en: string; fr: string; ar: string }) => (l.en || l.fr || l.ar).trim();

/* ------------------------------------------------------- the assessment */

/** Statuses in which the applicant may edit and (re)send. */
const EDITABLE: readonly ApplicationStatus[] = ["draft", "withdrawn", "rejected", "correction"];

/** The reassessment an administrator granted and no attempt has used yet. */
export function openReassessment(app: Pick<SitterApplication, "reassessments">): Reassessment | null {
  return app.reassessments.find((r) => r.attemptId === null) ?? null;
}

/** The attempts that count. A draft never sent with an old multiple-choice
    attempt answers the written questionnaire like everyone; an application
    already sent keeps what it was sent with. */
function standingAttempts(app: Pick<SitterApplication, "quiz" | "snapshots">): QuizAttempt[] {
  return app.snapshots.length === 0 ? app.quiz.filter((a) => a.kind === "open") : app.quiz;
}

/**
 * The attempt that stands for this application now: the latest completed
 * one — unless an administrator asked for a new one that has not been taken
 * yet, in which case the assessment is owed again. Never filtered on a score.
 */
export function assessedAttempt(app: Pick<SitterApplication, "quiz" | "reassessments" | "snapshots">): QuizAttempt | null {
  if (openReassessment(app)) return null;
  return latestAttempt(standingAttempts(app));
}

/** When the latest attempt was sent — the only fact about it the applicant
    is shown (no score, no correction). */
export function latestAttemptDate(app: Pick<SitterApplication, "quiz" | "snapshots">): string | null {
  return latestAttempt(standingAttempts(app))?.submittedAt ?? null;
}

/**
 * May the applicant start an attempt? The first one, while the application
 * is theirs to edit; afterwards only with a reassessment an administrator
 * granted and that no attempt has consumed. Counted as well as flagged: one
 * attempt plus one per grant, at most — so a hand-edited grant cannot open
 * free retries.
 */
export function canStartAssessment(app: Pick<SitterApplication, "status" | "quiz" | "reassessments" | "snapshots">): boolean {
  if (!EDITABLE.includes(app.status)) return false;
  const taken = standingAttempts(app).length;
  if (taken >= 1 + app.reassessments.length) return false;
  return taken === 0 || openReassessment(app) !== null;
}

/* ------------------------------------------------------- admission */

/** Every situation answered. A profile from before « do you take it today? »
    answered the past only, and was not asked about disability: that still
    counts, so nobody already online is taken down by a new question. The
    screen asks for all of them. */
function situationsAnswered(profile: SitterProfile): boolean {
  return SITUATIONS.every(
    (s) => profile.accepts[s] !== "unknown" || profile.experience[s] !== "unknown" || s === "disability",
  );
}

/** The three profile sections, including care requirements that vary by service. */
function profileCompletionRequirements(
  app: SitterApplication,
  profile: SitterProfile,
  todayISO: string,
): Requirement[] {
  const g = app.general;
  const boarding = hostsAtHome(profile.services);
  const care = profile.care;
  const housing = profile.housing;
  const req = (
    id: string,
    group: PublicationStep,
    section: CorrectionSection | null,
    path: string,
    ok: boolean,
  ): Requirement => ({ id, group, step: group, section, path, ok });

  return [
    req("legalName", "personal", "general", APPLY.identity, Boolean(g.legalFirstName.trim() && g.legalLastName.trim())),
    req("birthDate", "personal", "general", APPLY.identity, oldEnough(g.birthDate, todayISO)),
    req("phone", "personal", "general", APPLY.contact, normalizeAlgerianPhone(g.phone) !== null && emailValid(g.email)),
    req("area", "personal", "general", APPLY.area, wilayaOfPlace(profile) !== null && Boolean(profile.publicName.trim())),

    req("animals", "experience", "animals", APPLY.animals, missingRequired(profile).every((s) => s.id !== "animals") && profile.acceptedSpecies.length > 0),
    req("services", "experience", "services", APPLY.services, profile.services.length > 0),
    req(
      "experience",
      "experience",
      "experience",
      APPLY.experience,
      profile.confirmedSections.includes("experience") &&
        profile.experience.species.length > 0 &&
        situationsAnswered(profile),
    ),
    req("professional", "experience", "experience", APPLY.professional, profile.professional.kind !== null),

    ...(boarding
      ? [
          req(
            "housing",
            "care",
            "housing",
            APPLY.housing,
            housing.type !== null &&
              housing.outdoor !== null &&
              housing.canSeparateAnimals !== "unknown" &&
              housing.secureAccess !== "unknown" &&
              profile.confirmedSections.includes("housing"),
          ),
          req(
            "boardingCare",
            "care",
            "care",
            APPLY.care,
            care.presence !== null &&
              care.maxHoursAlone !== null &&
              care.movement !== null &&
              care.sleeping !== null &&
              care.containment.use !== null &&
              !containmentNeedsReason(care),
          ),
        ]
      : []),
    /* A profile from before the question, whose sitter supplies the food, was
       never asked about the owner's schedule: it is asked at its next edit,
       not taken offline for it. */
    ...(feedsAnimals(profile.services) ? [req("feeding", "care", "care", APPLY.care, care.feeding !== null || profile.foodProvided === true)] : []),
    req("emergency", "care", "care", APPLY.care, care.emergency.canReachVet !== "unknown"),
    req(
      "limits",
      "care",
      "animals",
      APPLY.limits,
      profile.limits.length > 0 || profile.restrictions.length > 0 || profile.confirmedSections.includes("limits"),
    ),

  ];
}

export function admissionRequirements(app: SitterApplication, profile: SitterProfile, todayISO: string): Requirement[] {
  const previous = app.snapshots.at(-1);
  const fullReview = (previous && previous.scope !== "assessmentIdentity") || app.activationBaseline;
  const sectionCorrections = fullReview
    ? profileCompletionRequirements(app, profile, todayISO).filter((rule) => rule.section && app.correction?.sections.includes(rule.section))
    : [];
  return [
    { id: "assessment", group: "assessment", step: "assessment", section: "assessment", path: APPLY.quiz, ok: assessedAttempt(app) !== null },
    {
      id: "identity", group: "identity", step: "identity", section: "identity", path: APPLY.documents,
      ok: identityComplete(app.identity),
    },
    ...sectionCorrections,
  ];
}

/** 1.2's name, kept for every caller: the application's requirements are the
    ADMISSION requirements. */
export const applicationRequirements = admissionRequirements;

export function missingRequirements(app: SitterApplication, profile: SitterProfile, todayISO: string): Requirement[] {
  return admissionRequirements(app, profile, todayISO).filter((r) => !r.ok);
}

export function acknowledgmentsComplete(acks: Acknowledgments): boolean {
  return acks.accuracy && acks.responsibleCare && acks.privacyRead;
}

/** Whether the sitter can send (or send again) right now. */
export function canSubmit(app: SitterApplication, profile: SitterProfile, todayISO: string): boolean {
  return (
    SUBMITTABLE.includes(app.status) &&
    missingRequirements(app, profile, todayISO).length === 0 &&
    acknowledgmentsComplete(app.acknowledgments) &&
    (app.status !== "approved" || criticalChanges(app, profile).length > 0)
  );
}

/* ------------------------------------------------------- publication */

const AVAILABILITY_SECTION = SITTER_SECTIONS.find((section) => section.id === "availability")!;

/** Requirements for activation. Sitters may fill these while review is pending. */
export function publicationRequirements(app: SitterApplication, profile: SitterProfile): Requirement[] {
  const req = (id: string, step: PublicationStep, path: string, ok: boolean): Requirement => ({
    id,
    group: "publication",
    step,
    section: null,
    path,
    ok,
  });
  const headline = text(profile.headline);
  const todayISO = toISODate(today());
  return [
    ...profileCompletionRequirements(app, profile, todayISO),
    req("photo", "personal", APPLY.about, Boolean(profile.photoUrl)),
    req("headline", "personal", APPLY.about, headline.length > 0 && headline.length <= HEADLINE_MAX && text(profile.about).length <= BIO_MAX),
    req("rates", "experience", APPLY.services, ratesValid(profile)),
    req("durations", "experience", APPLY.services, missingDurations(profile).length === 0),
    req("foodProvided", "experience", APPLY.services, typeof profile.foodProvided === "boolean"),
    req("availability", "care", APPLY.availability, AVAILABILITY_SECTION.isAnswered(profile)),
  ];
}

export function missingPublication(app: SitterApplication, profile: SitterProfile): Requirement[] {
  const requirements = publicationRequirements(app, profile);
  return PUBLICATION_STEPS.flatMap((step) => requirements.filter((r) => r.step === step && !r.ok));
}

/**
 * May the sitter activate (publish) the profile now? Approved, not
 * suspended, nothing critical waiting for review, the publication
 * requirements met. Activation is always the sitter's own act.
 */
export function canActivate(app: SitterApplication, profile: SitterProfile): boolean {
  return (
    app.status === "approved" &&
    app.identityStatus === "demoVerified" &&
    !app.suspension &&
    criticalChanges(app, profile).length === 0 &&
    missingPublication(app, profile).length === 0
  );
}

/* --------------------------------------------------------- transitions */

/** Statuses from which the SITTER may submit. `approved` only with a
    critical change to review; `correction` is the resubmission. */
const SUBMITTABLE: readonly ApplicationStatus[] = ["draft", "correction", "rejected", "withdrawn", "approved"];

/** Who may do what, from where. The single table every guard reads. */
export const TRANSITIONS: Readonly<
  Record<Exclude<ApplicationAction, "suspend" | "reinstate" | "migrated">, { from: readonly ApplicationStatus[]; to: ApplicationStatus; by: "sitter" | "admin" }>
> = {
  submit: { from: SUBMITTABLE, to: "submitted", by: "sitter" },
  withdraw: { from: ["submitted", "inReview", "correction"], to: "withdrawn", by: "sitter" },
  startReview: { from: ["submitted"], to: "inReview", by: "admin" },
  approve: { from: ["inReview"], to: "approved", by: "admin" },
  requestCorrection: { from: ["inReview"], to: "correction", by: "admin" },
  reject: { from: ["inReview"], to: "rejected", by: "admin" },
};

export function canTransition(app: SitterApplication, action: keyof typeof TRANSITIONS): boolean {
  return TRANSITIONS[action].from.includes(app.status);
}

/** A cheap stable fingerprint of the public photo, so the snapshot can tell a
    changed photo without holding a second copy of it. */
export function photoKey(photoUrl: string | undefined): string | null {
  if (!photoUrl) return null;
  let h = 5381;
  for (let i = 0; i < photoUrl.length; i++) h = (Math.imul(h, 33) ^ photoUrl.charCodeAt(i)) >>> 0;
  return `${photoUrl.length}:${h.toString(36)}`;
}

export function makeSnapshot(app: SitterApplication, profile: SitterProfile, at: string): ApplicationSnapshot {
  const { photoUrl, ...rest } = profile;
  return {
    version: (app.snapshots.at(-1)?.version ?? 0) + 1,
    submittedAt: at,
    profile: structuredCloneSafe(rest),
    photoKey: photoKey(photoUrl),
    ...(isPhotoRef(photoUrl) ? {photoRef:photoUrl} : {}),
    general: { ...app.general },
    identity: { ...app.identity },
    assessment: copyAttempt(assessedAttempt(app)),
  };
}

function copyAttempt(attempt: QuizAttempt | null): QuizAttempt | null {
  return attempt && structuredCloneSafe(attempt);
}

function structuredCloneSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const event = (
  app: SitterApplication,
  action: ApplicationAction,
  actor: Actor,
  to: ApplicationStatus,
  at: string,
  extra: Partial<Pick<ApplicationEvent, "reason" | "sections" | "snapshotVersion">> = {},
): ApplicationEvent => ({
  id: `${app.id}-e${app.history.length + 1}`,
  at,
  actor,
  action,
  from: app.status,
  to,
  reason: extra.reason ?? null,
  sections: extra.sections ?? [],
  snapshotVersion: extra.snapshotVersion ?? app.snapshots.at(-1)?.version ?? null,
});

export type SitterDecision =
  | { action: "submit"; at: string; profile: SitterProfile; todayISO: string }
  | { action: "withdraw"; at: string };

export type AdminDecision =
  | { action: "startReview"; at: string; adminId: string }
  /* The reading of one written answer, saved as it is made. */
  | { action: "evaluate"; at: string; adminId: string; questionId: string; mark: AnswerMark; note: string }
  /* `justification` is required when the assessed attempt has a critical
     mistake (ETHALA 1.3): approval then needs a written reason. */
  | { action: "approve"; at: string; adminId: string; checklist: Checklist; justification?: string }
  | { action: "requestCorrection"; at: string; adminId: string; reason: string; sections: CorrectionSection[]; checklist: Checklist; todayISO: string }
  | { action: "reject"; at: string; adminId: string; reason: string; checklist: Checklist }
  | { action: "suspend"; at: string; adminId: string; reason: string }
  | { action: "reinstate"; at: string; adminId: string; reason: string; profile: SitterProfile };

/** A decision's reason (correction, refusal, suspension, reinstatement,
    moderation) is at least this long — stated up front on every admin form. */
export const REASON_MIN = 3;

const reasonOk = (reason: string) => reason.trim().length >= REASON_MIN;

/** A written justification is a sentence, not a tick: at least this long. */
export const JUSTIFICATION_MIN = 15;

/** The attempt the reviewer is deciding on: the one copied into the latest
    snapshot, i.e. the one that was submitted. */
export function submittedAssessment(app: SitterApplication): QuizAttempt | null {
  return app.snapshots.at(-1)?.assessment ?? null;
}

/** Approving this application needs a written justification: it was sent with
    the multiple-choice questionnaire and has at least one critical mistake. */
export function approvalNeedsJustification(app: SitterApplication): boolean {
  const attempt = submittedAssessment(app);
  return attempt?.kind === "choice" && !attempt.criticalOk;
}

/** Where the reading of the written answers stands. Every answer is read
    before an approval, and an application with an answer judged dangerous is
    not approved: it is refused, or sent back with an explanation. */
export function evaluationProgress(app: SitterApplication): { read: number; total: number; dangerous: number } | null {
  const attempt = submittedAssessment(app);
  if (attempt?.kind !== "open") return null;
  const marks = attempt.questionIds.flatMap((id) => app.evaluations[attempt.id]?.[id]?.mark ?? []);
  return { read: marks.length, total: attempt.questionIds.length, dangerous: marks.filter((m) => m === "dangerous").length };
}

export function answersAllowApproval(app: SitterApplication): boolean {
  const progress = evaluationProgress(app);
  return progress === null || (progress.read === progress.total && progress.dangerous === 0);
}

/** The sitter's own moves. Null when not allowed. */
export function applySitterDecision(app: SitterApplication, decision: SitterDecision): SitterApplication | null {
  if (decision.action === "withdraw") {
    if (!canTransition(app, "withdraw")) return null;
    return {
      ...app,
      status: "withdrawn",
      identityStatus: app.identityStatus === "pending" || app.identityStatus === "submitted" ? "notStarted" : app.identityStatus,
      correction: null,
      history: [...app.history, event(app, "withdraw", { kind: "sitter" }, "withdrawn", decision.at)],
    };
  }
  if (!canSubmit(app, decision.profile, decision.todayISO)) return null;
  const snapshot = makeSnapshot(app, decision.profile, decision.at);
  if (!app.activationBaseline && (app.snapshots.length === 0 || app.snapshots.at(-1)?.scope === "assessmentIdentity")) {
    snapshot.scope = "assessmentIdentity";
  }
  const prior = app.snapshots.at(-1);
  /* The identity stays demo-verified only if the same materials and the same
     legal identity were already accepted; anything new is submitted again. */
  const identityUnchanged =
    app.identityStatus === "demoVerified" &&
    prior !== undefined &&
    JSON.stringify(prior.identity) === JSON.stringify(app.identity) &&
    JSON.stringify(prior.general) === JSON.stringify(app.general);
  return {
    ...app,
    status: "submitted",
    identityStatus: identityUnchanged ? "demoVerified" : "submitted",
    snapshots: [...app.snapshots, snapshot],
    correction: null,
    checklist: EMPTY_CHECKLIST,
    history: [...app.history, event(app, "submit", { kind: "sitter" }, "submitted", decision.at, { snapshotVersion: snapshot.version })],
  };
}

/** An administrator's move. Null when not allowed. */
export function applyAdminDecision(app: SitterApplication, decision: AdminDecision): SitterApplication | null {
  const actor: Actor = { kind: "admin", id: decision.adminId };
  switch (decision.action) {
    case "startReview":
      if (!canTransition(app, "startReview")) return null;
      return {
        ...app,
        status: "inReview",
        identityStatus: app.identityStatus === "demoVerified" ? "demoVerified" : "pending",
        history: [...app.history, event(app, "startReview", actor, "inReview", decision.at)],
      };
    case "evaluate": {
      /* While the application is being reviewed, on the answers it was sent
         with. Not an event of the history: it is the reviewer's working note. */
      const attempt = submittedAssessment(app);
      if (app.status !== "inReview" || attempt?.kind !== "open" || !attempt.questionIds.includes(decision.questionId)) return null;
      return {
        ...app,
        evaluations: {
          ...app.evaluations,
          [attempt.id]: {
            ...app.evaluations[attempt.id],
            [decision.questionId]: {
              mark: decision.mark,
              note: decision.note.trim().slice(0, NOTE_MAX),
              by: decision.adminId,
              at: decision.at,
            },
          },
        },
      };
    }
    case "approve": {
      /* Every check, explicitly ticked by the reviewer, and the facts the
         checks stand on. No score decides: a completed assessment is read,
         and a critical mistake needs a written justification to approve. */
      if (!canTransition(app, "approve")) return null;
      if (!reviewChecks(app).every((id) => decision.checklist[id])) return null;
      const submitted = app.snapshots.at(-1);
      if (!submitted?.assessment || !identityComplete(submitted.identity)) return null;
      const justification = (decision.justification ?? "").trim();
      if (approvalNeedsJustification(app) && justification.length < JUSTIFICATION_MIN) return null;
      if (!answersAllowApproval(app)) return null;
      const version = app.snapshots.at(-1)?.version ?? null;
      if (version === null) return null;
      return {
        ...app,
        status: "approved",
        identityStatus: "demoVerified",
        approvedVersion: version,
        correction: null,
        rejectionReason: null,
        checklist: decision.checklist,
        history: [...app.history, event(app, "approve", actor, "approved", decision.at, { reason: justification || null })],
      };
    }
    case "requestCorrection": {
      if (!canTransition(app, "requestCorrection") || !reasonOk(decision.reason) || decision.sections.length === 0) return null;
      const identityTouched = decision.sections.includes("identity");
      const expired = identityTouched && documentExpiredOn(app.identity, decision.todayISO);
      /* Naming the assessment grants exactly one new attempt — unless one
         granted earlier has not been used yet. The earlier attempts stay. */
      const reassess = decision.sections.includes("assessment") && !openReassessment(app);
      return {
        ...app,
        status: "correction",
        identityStatus: identityTouched ? (expired ? "expired" : "rejected") : app.identityStatus,
        reassessments: reassess
          ? [
              ...app.reassessments,
              {
                id: `${app.id}-r${app.reassessments.length + 1}`,
                at: decision.at,
                by: decision.adminId,
                reason: decision.reason.trim(),
                attemptId: null,
              },
            ]
          : app.reassessments,
        correction: { sections: [...decision.sections], reason: decision.reason.trim() },
        checklist: decision.checklist,
        history: [
          ...app.history,
          event(app, "requestCorrection", actor, "correction", decision.at, {
            reason: decision.reason.trim(),
            sections: [...decision.sections],
          }),
        ],
      };
    }
    case "reject": {
      if (!canTransition(app, "reject") || !reasonOk(decision.reason)) return null;
      const identityOk = IDENTITY_CHECKS.every((id) => decision.checklist[id]);
      return {
        ...app,
        status: "rejected",
        identityStatus: identityOk ? app.identityStatus : "rejected",
        rejectionReason: decision.reason.trim(),
        correction: null,
        checklist: decision.checklist,
        history: [...app.history, event(app, "reject", actor, "rejected", decision.at, { reason: decision.reason.trim() })],
      };
    }
    case "suspend":
      if (app.status !== "approved" || app.suspension || !reasonOk(decision.reason)) return null;
      return {
        ...app,
        suspension: { reason: decision.reason.trim(), at: decision.at, by: decision.adminId },
        history: [...app.history, event(app, "suspend", actor, app.status, decision.at, { reason: decision.reason.trim() })],
      };
    case "reinstate":
      if (!app.suspension || !reinstateEligible(app, decision.profile) || !reasonOk(decision.reason)) return null;
      return {
        ...app,
        suspension: null,
        history: [...app.history, event(app, "reinstate", actor, app.status, decision.at, { reason: decision.reason.trim() })],
      };
  }
}

/** Reinstatement checks the same eligibility as discovery, minus the
    suspension itself and the sitter's own choice to stay hidden. */
export function reinstateEligible(app: SitterApplication, profile: SitterProfile): boolean {
  return (
    app.status === "approved" &&
    app.identityStatus === "demoVerified" &&
    ratesValid(profile) &&
    missingRequired(profile).length === 0 &&
    criticalChanges(app, profile).length === 0
  );
}

/* ------------------------------------------- changes after approval */

export type CriticalChange =
  | "legalIdentity"
  | "photo"
  | "identityDocument"
  | "newSpecies"
  | "newService"
  | "capacity"
  | "housing"
  | "care";

export function approvedSnapshot(app: SitterApplication): ApplicationSnapshot | null {
  return app.approvedVersion === null ? null : (app.snapshots.find((s) => s.version === app.approvedVersion) ?? null);
}

export function profileReviewBaseline(app: SitterApplication): ApplicationSnapshot | null {
  const approved = approvedSnapshot(app);
  return approved?.scope === "assessmentIdentity" ? app.activationBaseline ?? null : approved;
}

/**
 * The changes since the last APPROVED snapshot that need a new review.
 * Empty before any approval (there is nothing to compare with) and for
 * routine edits: rates, presentation text, availability, limits, removing a
 * service or an animal category, reducing capacity, a first public photo.
 */
export function criticalChanges(app: SitterApplication, profile: SitterProfile): CriticalChange[] {
  const approved = approvedSnapshot(app);
  if (!approved) return [];
  const out: CriticalChange[] = [];
  const baseline = profileReviewBaseline(app);
  const g0 = baseline?.general ?? approved.general;
  const g1 = app.general;
  const changed = (key: "legalFirstName" | "legalLastName" | "birthDate") =>
    g0[key] !== g1[key] && (baseline !== null || Boolean(g0[key]));
  if (changed("legalFirstName") || changed("legalLastName") || changed("birthDate")) {
    out.push("legalIdentity");
  }
  /* ETHALA 1.3: the public photo is a publication field, added after
     approval without a new review. Only a photo the reviewer actually saw
     (one in the approved snapshot) is a critical change when it changes. */
  if (baseline?.photoKey && baseline.photoKey !== photoKey(profile.photoUrl)) out.push("photo");
  if (JSON.stringify(approved.identity) !== JSON.stringify(app.identity)) out.push("identityDocument");
  if (!baseline) return out;
  const before = baseline.profile;
  if (profile.acceptedSpecies.some((s: Species) => !before.acceptedSpecies.includes(s))) out.push("newSpecies");
  if (profile.services.some((s) => !before.services.includes(s))) out.push("newService");
  if (profile.maxAnimals > before.maxAnimals) out.push("capacity");
  if (profile.services.includes("boarding")) {
    const h0 = before.housing;
    const h1 = profile.housing;
    const residents = (h: typeof h0) => JSON.stringify(h.residentPets.map((r) => `${r.species}:${r.count}`).sort());
    if (
      h0.type !== h1.type ||
      h0.outdoor !== h1.outdoor ||
      h0.canSeparateAnimals !== h1.canSeparateAnimals ||
      h0.secureAccess !== h1.secureAccess ||
      residents(h0) !== residents(h1)
    ) {
      out.push("housing");
    }
  }
  const c0 = before.care;
  const c1 = profile.care;
  if (
    c0.containment.use !== c1.containment.use ||
    (c1.maxHoursAlone ?? 0) > (c0.maxHoursAlone ?? 0) ||
    c0.presence !== c1.presence ||
    c0.sleeping !== c1.sleeping ||
    c0.movement !== c1.movement ||
    c0.emergency.canReachVet !== c1.emergency.canReachVet
  ) {
    out.push("care");
  }
  return out;
}

/* ------------------------------------------------ visibility, discovery */

export type PublicationFlags = { published: boolean; hidden: boolean };

/** Where the profile stands for owners, as one word. */
export function visibilityOf(app: SitterApplication, flags: PublicationFlags): Visibility {
  if (app.suspension) return "suspended";
  if (app.status !== "approved" || !flags.published) return "private";
  return flags.hidden ? "hidden" : "visible";
}

/**
 * THE rule: may owners find this sitter, send them a new request, and may
 * the sitter send proposals? Read by the search, the public profile, the
 * request and proposal flows and the reducer's guards.
 */
export function discoverable(app: SitterApplication, flags: PublicationFlags, profile: SitterProfile): boolean {
  return (
    app.status === "approved" &&
    app.identityStatus === "demoVerified" &&
    visibilityOf(app, flags) === "visible" &&
    ratesValid(profile) &&
    missingRequired(profile).length === 0 &&
    (!(app.activationBaseline || approvedSnapshot(app)?.scope === "assessmentIdentity") || missingPublication(app, profile).length === 0) &&
    criticalChanges(app, profile).length === 0
  );
}

/** Why a profile is not discoverable, in order of what to fix first. */
export type NotDiscoverableReason =
  | "notApproved"
  | "suspended"
  | "notActivated"
  | "publicationIncomplete"
  | "hidden"
  | "invalidRates"
  | "missingEssentials"
  | "reviewRequired";

export function notDiscoverableReasons(
  app: SitterApplication,
  flags: PublicationFlags,
  profile: SitterProfile,
): NotDiscoverableReason[] {
  const out: NotDiscoverableReason[] = [];
  if (app.status !== "approved" || app.identityStatus !== "demoVerified") out.push("notApproved");
  if (app.suspension) out.push("suspended");
  if (app.status === "approved" && !flags.published) out.push("notActivated");
  if (app.status === "approved" && (!flags.published || app.activationBaseline || approvedSnapshot(app)?.scope === "assessmentIdentity") && missingPublication(app, profile).length > 0) out.push("publicationIncomplete");
  if (flags.hidden) out.push("hidden");
  if (invalidRates(profile).length > 0) out.push("invalidRates");
  if (missingRequired(profile).length > 0) out.push("missingEssentials");
  if (criticalChanges(app, profile).length > 0) out.push("reviewRequired");
  return out;
}

/** The single next action for the sitter, by status. */
export type NextAction =
  | "complete"
  | "submit"
  | "wait"
  | "correct"
  | "reapply"
  | "finishProfile"
  | "activate"
  | "submitChanges"
  | "none";

export function nextAction(app: SitterApplication, flags: PublicationFlags, profile: SitterProfile, todayISO: string): NextAction {
  const missing = missingRequirements(app, profile, todayISO).length > 0;
  switch (app.status) {
    case "draft":
    case "withdrawn":
      return missing ? "complete" : "submit";
    case "submitted":
    case "inReview":
      return "wait";
    case "correction":
      return "correct";
    case "rejected":
      return "reapply";
    case "approved":
      if (criticalChanges(app, profile).length > 0) return "submitChanges";
      if (flags.published) return "none";
      return missingPublication(app, profile).length > 0 ? "finishProfile" : "activate";
  }
}

/**
 * Where the sitter stands, as one word for the screens (ETHALA 1.3):
 *
 *   preparing           the application is being written (or was withdrawn)
 *   pending             sent, waiting for or under review
 *   correction          the team asked for changes
 *   rejected            refused, with its reason; the sitter may apply again
 *   approvedIncomplete  approved; the public profile is not finished
 *   ready               approved and finished; waiting for activation
 *   active              activated (owners may still not find it: hidden, a
 *                       change to review — `notDiscoverableReasons` says why)
 *   suspended           an administrator suspended it
 */
export type SitterStage =
  | "preparing"
  | "pending"
  | "correction"
  | "rejected"
  | "approvedIncomplete"
  | "ready"
  | "active"
  | "suspended";

export function sitterStage(app: SitterApplication, flags: PublicationFlags, profile: SitterProfile): SitterStage {
  if (app.suspension) return "suspended";
  switch (app.status) {
    case "draft":
    case "withdrawn":
      return "preparing";
    case "submitted":
    case "inReview":
      return "pending";
    case "correction":
      return "correction";
    case "rejected":
      return "rejected";
    case "approved":
      if (flags.published) return "active";
      return missingPublication(app, profile).length > 0 ? "approvedIncomplete" : "ready";
  }
}

/**
 * Store one completed attempt (ETHALA 1.3). Refused (null) unless an
 * attempt may be started now (`canStartAssessment`) and the attempt is
 * complete. Only the written questionnaire can be recorded. An open reassessment is consumed by it.
 */
export function recordAttempt(app: SitterApplication, attempt: OpenAttempt): SitterApplication | null {
  if (!canStartAssessment(app) || app.quiz.some((a) => a.id === attempt.id)) return null;
  const [checked] = restoreAttempts([attempt]);
  if (checked?.kind !== "open") return null;
  const open = openReassessment(app);
  return {
    ...app,
    quiz: [...app.quiz, checked],
    reassessments: open ? app.reassessments.map((r) => (r.id === open.id ? { ...r, attemptId: checked.id } : r)) : app.reassessments,
  };
}

/* ------------------------------------------------------------- storage */

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const oneOf = <T extends string>(v: unknown, all: readonly T[], fallback: T): T =>
  (all as readonly unknown[]).includes(v) ? (v as T) : fallback;

function restoreGeneral(value: unknown): GeneralInfo {
  if (!isRecord(value)) return EMPTY_GENERAL;
  const birth = str(value.birthDate);
  return {
    legalFirstName: str(value.legalFirstName),
    legalLastName: str(value.legalLastName),
    birthDate: /^\d{4}-\d{2}-\d{2}$/.test(birth) ? birth : null,
    phone: str(value.phone),
    email: str(value.email),
  };
}

function restoreChecklist(value: unknown): Checklist {
  if (!isRecord(value)) return EMPTY_CHECKLIST;
  return Object.fromEntries(CHECK_IDS.map((id) => [id, value[id] === true])) as Checklist;
}

const sections = (v: unknown): CorrectionSection[] =>
  Array.isArray(v) ? CORRECTION_SECTIONS.filter((s) => v.includes(s)) : [];

function restoreEvent(value: unknown): ApplicationEvent[] {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.at !== "string") return [];
  const actorRaw = isRecord(value.actor) ? value.actor : {};
  const actor: Actor =
    actorRaw.kind === "admin" && typeof actorRaw.id === "string"
      ? { kind: "admin", id: actorRaw.id }
      : actorRaw.kind === "system"
        ? { kind: "system" }
        : { kind: "sitter" };
  const actions: readonly ApplicationAction[] = [
    "submit",
    "withdraw",
    "startReview",
    "approve",
    "requestCorrection",
    "reject",
    "suspend",
    "reinstate",
    "migrated",
  ];
  if (!(actions as readonly unknown[]).includes(value.action)) return [];
  return [
    {
      id: value.id,
      at: value.at,
      actor,
      action: value.action as ApplicationAction,
      from: oneOf(value.from, APPLICATION_STATUSES, "draft"),
      to: oneOf(value.to, APPLICATION_STATUSES, "draft"),
      reason: typeof value.reason === "string" ? value.reason : null,
      sections: sections(value.sections),
      snapshotVersion: typeof value.snapshotVersion === "number" ? value.snapshotVersion : null,
    },
  ];
}

/** A snapshot's assessment: the copy it carries (1.3), else the attempt a
    1.2 snapshot named by id, looked up among the stored attempts. */
function snapshotAssessment(value: Record<string, unknown>, attempts: readonly QuizAttempt[]): QuizAttempt | null {
  if (isRecord(value.assessment)) return restoreAttempts([value.assessment])[0] ?? null;
  if (typeof value.quizAttemptId === "string") return attempts.find((a) => a.id === value.quizAttemptId) ?? null;
  return null;
}

function restoreSnapshot(value: unknown, attempts: readonly QuizAttempt[]): ApplicationSnapshot[] {
  if (!isRecord(value) || typeof value.version !== "number" || typeof value.submittedAt !== "string") return [];
  if (!isRecord(value.profile)) return [];
  return [
    {
      version: value.version,
      submittedAt: value.submittedAt,
      profile: value.profile as ApplicationSnapshot["profile"],
      ...(typeof value.photoRef==="string" && isPhotoRef(value.photoRef) && photoKey(value.photoRef)===value.photoKey ? {photoRef:value.photoRef} : {}),
      photoKey: typeof value.photoKey === "string" ? value.photoKey : null,
      general: restoreGeneral(value.general),
      identity: restoreIdentity(value.identity),
      assessment: snapshotAssessment(value, attempts),
      ...(value.scope === "assessmentIdentity" ? { scope: "assessmentIdentity" as const } : {}),
    },
  ];
}

function restoreReassessments(value: unknown): Reassessment[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw): Reassessment[] =>
    isRecord(raw) && typeof raw.id === "string" && typeof raw.at === "string" && typeof raw.reason === "string"
      ? [{ id: raw.id, at: raw.at, by: str(raw.by), reason: raw.reason, attemptId: typeof raw.attemptId === "string" ? raw.attemptId : null }]
      : [],
  );
}

function restoreEvaluations(value: unknown, attempts: readonly QuizAttempt[]): SitterApplication["evaluations"] {
  if (!isRecord(value)) return {};
  const out: SitterApplication["evaluations"] = {};
  for (const attempt of attempts) {
    const raw = value[attempt.id];
    if (attempt.kind !== "open" || !isRecord(raw)) continue;
    out[attempt.id] = Object.fromEntries(
      attempt.questionIds.flatMap((id): [string, AnswerEvaluation][] => {
        const e = raw[id];
        const mark = isRecord(e) && ANSWER_MARKS.find((m) => m === e.mark);
        return isRecord(e) && mark ? [[id, { mark, note: str(e.note).slice(0, NOTE_MAX), by: str(e.by), at: str(e.at) }]] : [];
      }),
    );
  }
  return out;
}

/**
 * An application out of storage (untrusted). The status is read as written,
 * but an `approved` record is believed only with an approval event and an
 * existing approved snapshot — a hand-edited « approved » becomes a draft.
 *
 * ETHALA 1.3: every attempt a snapshot carries is put back into the list of
 * attempts if it went missing, so deleting an attempt never frees a retry;
 * and a reassessment whose attempt is gone stays consumed.
 */
export function restoreApplication(value: unknown, sitterId: string): SitterApplication | null {
  if (!isRecord(value)) return null;
  const base = emptyApplication(sitterId);
  const stored = restoreAttempts(value.quiz);
  const snapshots = Array.isArray(value.snapshots) ? value.snapshots.flatMap((v) => restoreSnapshot(v, stored)) : [];
  const quiz = [...stored];
  for (const s of snapshots) {
    if (s.assessment && !quiz.some((a) => a.id === s.assessment!.id)) quiz.push(s.assessment);
  }
  quiz.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  const history = Array.isArray(value.history) ? value.history.flatMap(restoreEvent) : [];
  let status = oneOf(value.status, APPLICATION_STATUSES, "draft");
  const approvedVersion =
    typeof value.approvedVersion === "number" && snapshots.some((s) => s.version === value.approvedVersion)
      ? value.approvedVersion
      : null;
  const everApproved = history.some((e) => e.action === "approve");
  if (status === "approved" && (approvedVersion === null || !everApproved)) status = "draft";
  let identityStatus = oneOf(value.identityStatus, IDENTITY_STATUSES, "notStarted");
  if (identityStatus === "demoVerified" && !everApproved) identityStatus = "notStarted";
  const correctionRaw = isRecord(value.correction) ? value.correction : null;
  const suspensionRaw = isRecord(value.suspension) ? value.suspension : null;
  const acksRaw = isRecord(value.acknowledgments) ? value.acknowledgments : {};
  return {
    ...base,
    status,
    identityStatus,
    general: restoreGeneral(value.general),
    identity: restoreIdentity(value.identity),
    quiz,
    reassessments: restoreReassessments(value.reassessments),
    evaluations: restoreEvaluations(value.evaluations, quiz),
    acknowledgments: {
      accuracy: acksRaw.accuracy === true,
      responsibleCare: acksRaw.responsibleCare === true,
      privacyRead: acksRaw.privacyRead === true,
    },
    snapshots,
    approvedVersion: everApproved ? approvedVersion : null,
    activationBaseline: everApproved ? restoreSnapshot(value.activationBaseline, stored)[0] : undefined,
    correction:
      status === "correction" && correctionRaw && typeof correctionRaw.reason === "string"
        ? { reason: correctionRaw.reason, sections: sections(correctionRaw.sections) }
        : null,
    rejectionReason: typeof value.rejectionReason === "string" ? value.rejectionReason : null,
    checklist: restoreChecklist(value.checklist),
    suspension:
      suspensionRaw && typeof suspensionRaw.reason === "string" && typeof suspensionRaw.at === "string"
        ? { reason: suspensionRaw.reason, at: suspensionRaw.at, by: str(suspensionRaw.by) }
        : null,
    history,
    migratedFromSelfPublication: value.migratedFromSelfPublication === true,
    isDemoFixture: false,
  };
}

/**
 * A sitter workspace stored before 1.2 has no application. One that had
 * published itself is carried over FOR REVIEW — a draft marked as migrated,
 * never approved, and not discoverable — with everything it had declared.
 */
export function migratedApplication(sitterId: string, wasPublished: boolean, at: string): SitterApplication {
  const app = emptyApplication(sitterId);
  if (!wasPublished) return app;
  return {
    ...app,
    migratedFromSelfPublication: true,
    history: [
      {
        id: `${app.id}-e1`,
        at,
        actor: { kind: "system" },
        action: "migrated",
        from: "draft",
        to: "draft",
        reason: null,
        sections: [],
        snapshotVersion: null,
      },
    ],
  };
}

/* ------------------------------------------------------- guided steps */

/**
 * The next screen of the guided path (ETHALA 1.3) — what the single primary
 * action opens, and where a step screen continues after saving when it was
 * reached through that action:
 *
 *   while the application is the sitter's to edit: the first unanswered
 *   admission requirement, then the submission screen;
 *   once approved and not yet active: the first missing publication
 *   requirement; null when the profile is ready to activate (the hub does
 *   that, with one tap);
 *   otherwise (pending, active, suspended): null.
 */
export function guidedNextPath(app: SitterApplication, flags: PublicationFlags, profile: SitterProfile, todayISO: string): string | null {
  if (app.suspension) return null;
  if (EDITABLE.includes(app.status)) {
    return missingRequirements(app, profile, todayISO)[0]?.path ?? APPLY.submit;
  }
  if (app.status === "approved" && !flags.published && criticalChanges(app, profile).length === 0) {
    return missingPublication(app, profile)[0]?.path ?? null;
  }
  return null;
}

/** Progress through the application or profile steps for the compact indicator. */
export function stepProgress(
  requirements: readonly Requirement[],
  steps: readonly (AdmissionStep | PublicationStep)[],
): { done: number; total: number; current: AdmissionStep | PublicationStep | null } {
  const complete = (step: string) => requirements.filter((r) => r.step === step).every((r) => r.ok);
  return {
    done: steps.filter(complete).length,
    total: steps.length,
    current: steps.find((step) => !complete(step)) ?? null,
  };
}
