/* ---------------------------------------------------------------------------
   SITTER ADMISSION — the application, its review and the sitter's standing
   (ETHALA 1.2). Pure rules; the reducer stores what they return.

   Self-publication is gone. A sitter profile reaches owners only through a
   resumable APPLICATION reviewed by an administrator:

     general information → profile and services → admission quiz →
     identity (simulation) → review and submission → admin review

   THREE STATES, KEPT APART:

     application  draft · submitted · inReview · correction · approved ·
                  rejected · withdrawn
     identity     notStarted · submitted · pending · demoVerified ·
                  rejected · expired
     visibility   private · visible · hidden · suspended   (derived)

   Only an APPROVED application with a demo-verified identity, VISIBLE (the
   sitter authorised publication and did not hide it, no suspension), valid
   rates, its publication essentials and no critical change awaiting review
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

import { careAnswered, containmentNeedsReason } from "./care-conditions";
import {
  EMPTY_IDENTITY,
  documentExpired as documentExpiredOn,
  identityComplete,
  restoreIdentity,
  type IdentityMaterials,
} from "./identity-specimens";
import { passedAttempt, restoreAttempts, type QuizAttempt } from "./quiz";
import { invalidRates, missingDurations, ratesValid } from "./rates";
import { missingRequired } from "./sitter-sections";
import { REQUIRED_CAPABILITIES, type Species, type SitterProfile } from "./types";
import { wilayaOfPlace } from "./algeria";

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

export type Acknowledgments = {
  accuracy: boolean;
  responsibleCare: boolean;
  privacyRead: boolean;
  /** Optional and unchecked by default: publish the profile as soon as it is
      approved. Without it the sitter activates it later. */
  publishAfterApproval: boolean;
};

export const EMPTY_ACKS: Acknowledgments = Object.freeze({
  accuracy: false,
  responsibleCare: false,
  privacyRead: false,
  publishAfterApproval: false,
});

/** What was submitted, frozen. A later edit never alters it. */
export type ApplicationSnapshot = {
  version: number;
  submittedAt: string;
  /** The profile as submitted, without the photo itself (`photoKey` stands
      for it, so a changed photo is detectable without storing it twice). */
  profile: Omit<SitterProfile, "photoUrl">;
  photoKey: string | null;
  general: GeneralInfo;
  identity: IdentityMaterials;
  quizAttemptId: string | null;
  publishAfterApproval: boolean;
};

export const CHECK_IDS = [
  "documentReadable",
  "identityConsistent",
  "faceComparison",
  "quizPassed",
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

export type SitterApplication = {
  id: string;
  sitterId: string;
  status: ApplicationStatus;
  identityStatus: IdentityStatus;
  general: GeneralInfo;
  identity: IdentityMaterials;
  quiz: QuizAttempt[];
  acknowledgments: Acknowledgments;
  snapshots: ApplicationSnapshot[];
  /** The version last approved, kept through later changes. */
  approvedVersion: number | null;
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

export type RequirementGroup = "general" | "profile" | "quiz" | "identity";

export type Requirement = {
  id: string;
  group: RequirementGroup;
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
  quiz: "/sitter/apply/quiz",
  documents: "/sitter/apply/documents",
  submit: "/sitter/apply/submit",
} as const;

const text = (l: { en: string; fr: string; ar: string }) => (l.en || l.fr || l.ar).trim();

/** Every requirement of the application, answered or not, in order. */
export function applicationRequirements(
  app: SitterApplication,
  profile: SitterProfile,
  todayISO: string,
): Requirement[] {
  const g = app.general;
  const boarding = profile.services.includes("boarding");
  const feedingNeeded = boarding || profile.services.includes("atOwner");
  const care = profile.care;
  const housing = profile.housing;
  const req = (
    id: string,
    group: RequirementGroup,
    section: CorrectionSection | null,
    path: string,
    ok: boolean,
  ): Requirement => ({ id, group, section, path, ok });

  return [
    req("legalName", "general", "general", APPLY.identity, Boolean(g.legalFirstName.trim() && g.legalLastName.trim())),
    req("birthDate", "general", "general", APPLY.identity, oldEnough(g.birthDate, todayISO)),
    req("phone", "general", "general", APPLY.contact, normalizeAlgerianPhone(g.phone) !== null && emailValid(g.email)),
    req("area", "general", "general", APPLY.area, wilayaOfPlace(profile) !== null),
    req("photo", "general", "presentation", APPLY.about, Boolean(profile.photoUrl)),
    req(
      "headline",
      "general",
      "presentation",
      APPLY.about,
      text(profile.headline).length > 0 && text(profile.headline).length <= HEADLINE_MAX && text(profile.about).length <= BIO_MAX,
    ),

    req("services", "profile", "services", APPLY.services, profile.services.length > 0),
    req("rates", "profile", "services", APPLY.services, ratesValid(profile)),
    req("durations", "profile", "services", APPLY.services, missingDurations(profile).length === 0),
    req("animals", "profile", "animals", APPLY.animals, missingRequired(profile).every((s) => s.id !== "animals") && profile.acceptedSpecies.length > 0),
    req("limits", "profile", "animals", APPLY.limits, profile.limits.length > 0 || profile.confirmedSections.includes("limits")),
    req(
      "experience",
      "profile",
      "experience",
      APPLY.experience,
      profile.confirmedSections.includes("experience") &&
        profile.experience.species.length > 0 &&
        REQUIRED_CAPABILITIES.every((key) => profile.experience[key] !== "unknown"),
    ),
    req("professional", "profile", "experience", APPLY.professional, profile.professional.kind !== null),
    ...(boarding
      ? [
          req(
            "housing",
            "profile",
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
            "profile",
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
    ...(feedingNeeded ? [req("feeding", "profile", "care", APPLY.care, care.feeding !== null)] : []),
    req(
      "emergency",
      "profile",
      "care",
      APPLY.care,
      careAnswered(care) && care.emergency.canReachVet !== "unknown" && text(care.emergency.plan).length > 0,
    ),

    req("quiz", "quiz", null, APPLY.quiz, passedAttempt(app.quiz) !== null),
    req("identity", "identity", "identity", APPLY.documents, identityComplete(app.identity)),
  ];
}

export function missingRequirements(app: SitterApplication, profile: SitterProfile, todayISO: string): Requirement[] {
  return applicationRequirements(app, profile, todayISO).filter((r) => !r.ok);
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
    general: { ...app.general },
    identity: { ...app.identity },
    quizAttemptId: passedAttempt(app.quiz)?.id ?? null,
    publishAfterApproval: app.acknowledgments.publishAfterApproval,
  };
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
  | { action: "approve"; at: string; adminId: string; checklist: Checklist }
  | { action: "requestCorrection"; at: string; adminId: string; reason: string; sections: CorrectionSection[]; checklist: Checklist; todayISO: string }
  | { action: "reject"; at: string; adminId: string; reason: string; checklist: Checklist }
  | { action: "suspend"; at: string; adminId: string; reason: string }
  | { action: "reinstate"; at: string; adminId: string; reason: string; profile: SitterProfile };

const reasonOk = (reason: string) => reason.trim().length >= 3;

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
    case "approve": {
      /* Every check, explicitly ticked by the reviewer, and the facts the
         checks stand on. */
      if (!canTransition(app, "approve")) return null;
      if (!CHECK_IDS.every((id) => decision.checklist[id])) return null;
      if (!passedAttempt(app.quiz) || !identityComplete(app.identity)) return null;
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
        history: [...app.history, event(app, "approve", actor, "approved", decision.at)],
      };
    }
    case "requestCorrection": {
      if (!canTransition(app, "requestCorrection") || !reasonOk(decision.reason) || decision.sections.length === 0) return null;
      const identityTouched = decision.sections.includes("identity");
      const expired = identityTouched && documentExpiredOn(app.identity, decision.todayISO);
      return {
        ...app,
        status: "correction",
        identityStatus: identityTouched ? (expired ? "expired" : "rejected") : app.identityStatus,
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

/**
 * The changes since the last APPROVED snapshot that need a new review.
 * Empty before any approval (there is nothing to compare with) and for
 * routine edits: rates, presentation text, availability, limits, removing a
 * service or an animal category, reducing capacity.
 */
export function criticalChanges(app: SitterApplication, profile: SitterProfile): CriticalChange[] {
  const approved = approvedSnapshot(app);
  if (!approved) return [];
  const before = approved.profile;
  const out: CriticalChange[] = [];
  const g0 = approved.general;
  const g1 = app.general;
  if (g0.legalFirstName !== g1.legalFirstName || g0.legalLastName !== g1.legalLastName || g0.birthDate !== g1.birthDate) {
    out.push("legalIdentity");
  }
  if (approved.photoKey !== photoKey(profile.photoUrl)) out.push("photo");
  if (JSON.stringify(approved.identity) !== JSON.stringify(app.identity)) out.push("identityDocument");
  if (profile.acceptedSpecies.some((s: Species) => !before.acceptedSpecies.includes(s))) out.push("newSpecies");
  if (profile.services.some((s) => !before.services.includes(s))) out.push("newService");
  if (profile.maxAnimals > before.maxAnimals) out.push("capacity");
  if (profile.services.includes("boarding")) {
    const h0 = before.housing;
    const h1 = profile.housing;
    const residents = (h: typeof h0) => JSON.stringify([...h.residentPets].sort((a, b) => a.species.localeCompare(b.species)));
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
    criticalChanges(app, profile).length === 0
  );
}

/** Why a profile is not discoverable, in order of what to fix first. */
export type NotDiscoverableReason =
  | "notApproved"
  | "suspended"
  | "notActivated"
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
      return flags.published ? "none" : "activate";
  }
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

function restoreSnapshot(value: unknown): ApplicationSnapshot[] {
  if (!isRecord(value) || typeof value.version !== "number" || typeof value.submittedAt !== "string") return [];
  if (!isRecord(value.profile)) return [];
  return [
    {
      version: value.version,
      submittedAt: value.submittedAt,
      profile: value.profile as ApplicationSnapshot["profile"],
      photoKey: typeof value.photoKey === "string" ? value.photoKey : null,
      general: restoreGeneral(value.general),
      identity: restoreIdentity(value.identity),
      quizAttemptId: typeof value.quizAttemptId === "string" ? value.quizAttemptId : null,
      publishAfterApproval: value.publishAfterApproval === true,
    },
  ];
}

/**
 * An application out of storage (untrusted). The status is read as written,
 * but an `approved` record is believed only with an approval event and an
 * existing approved snapshot — a hand-edited « approved » becomes a draft.
 */
export function restoreApplication(value: unknown, sitterId: string): SitterApplication | null {
  if (!isRecord(value)) return null;
  const base = emptyApplication(sitterId);
  const snapshots = Array.isArray(value.snapshots) ? value.snapshots.flatMap(restoreSnapshot) : [];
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
    quiz: restoreAttempts(value.quiz),
    acknowledgments: {
      accuracy: acksRaw.accuracy === true,
      responsibleCare: acksRaw.responsibleCare === true,
      privacyRead: acksRaw.privacyRead === true,
      publishAfterApproval: acksRaw.publishAfterApproval === true,
    },
    snapshots,
    approvedVersion: everApproved ? approvedVersion : null,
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
