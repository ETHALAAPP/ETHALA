/* ---------------------------------------------------------------------------
   DEMO APPLICATIONS (ETHALA 1.2) — fictional applicants for the admin demo.

   Two kinds, both `isDemoFixture: true`:

   - one APPROVED record per example sitter of `demo-sitters.ts`, so the admin
     can manage approved sitters (suspend, reinstate) and the search can ask
     the same eligibility question of every sitter;
   - a handful of PENDING applicants in each state of the lifecycle, whose
     profiles exist only here: they are not sitters, are never in the search
     and have no public page.

   Every person, document and portrait is invented. The identity materials
   are specimen ids (`identity-specimens.ts`); nothing real is stored.
   Dates are offsets from today so the demo never ages.
   ------------------------------------------------------------------------ */

import { PALETTE } from "@/lib/palette";
import {
  EMPTY_ACKS,
  EMPTY_CHECKLIST,
  makeSnapshot,
  type ApplicationEvent,
  type ApplicationStatus,
  type CheckId,
  type CorrectionSection,
  type GeneralInfo,
  type IdentityStatus,
  type SitterApplication,
} from "./admission";
import { DEMO_SITTERS, getDemoSitter } from "./demo-sitters";
import type { IdentityMaterials } from "./identity-specimens";
import { ASSESSMENT_IDS } from "./assessment-questions";
import { DEMO_ANSWERS } from "./demo-answers";
import { QUIZ_LENGTH, makeOpenAttempt, readChoiceAttempt, type ChoiceAttempt, type OpenAttempt } from "./quiz";
import { ADAPTED_QUESTIONS, COMMON_QUESTIONS } from "./quiz-bank";
import type { CareConditions } from "./care-conditions";
import { SITUATIONS, asLocalized, type CareType, type SitterProfile, type Species } from "./types";
import { addDays, today } from "@/utils/dates";

const daysAgo = (n: number, hour = 10) => {
  const d = addDays(today(), -n);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

/** A multiple-choice attempt from before the written questionnaire: the
    history of the applications made with it. `wrong` non-critical answers
    are wrong and, optionally, one critical mistake. */
function archivedAttempt(id: string, at: string, wrong = 1, criticalWrong = false): ChoiceAttempt {
  const questions = [...COMMON_QUESTIONS, ...ADAPTED_QUESTIONS].slice(0, QUIZ_LENGTH);
  let left = wrong;
  let critical = criticalWrong;
  const answers = questions.map((question) => {
    const other = (question.correct + 1) % question.options.length;
    if (question.critical) {
      if (!critical) return question.correct;
      critical = false;
      return other;
    }
    if (left === 0) return question.correct;
    left -= 1;
    return other;
  });
  return readChoiceAttempt(id, questions.map((q) => q.id), answers, at, at)!;
}

/** The ten written answers of a fictional applicant. */
function writtenAttempt(id: string, answers: readonly string[], at: string): OpenAttempt {
  return makeOpenAttempt(id, Object.fromEntries(ASSESSMENT_IDS.map((q, i) => [q, answers[i]])), at, at)!;
}

const LEGAL_SURNAMES: Record<string, string> = {
  "amina-b": "Benali",
  "karim-b": "Bouzid",
  "sarah-m": "Mansouri",
  "youcef-h": "Haddad",
  "nadia-l": "Laib",
  "yasmine-t": "Taleb",
  "lyna-r": "Rahmani",
  "mehdi-s": "Saadi",
};

const ev = (
  appId: string,
  n: number,
  action: ApplicationEvent["action"],
  from: ApplicationStatus,
  to: ApplicationStatus,
  at: string,
  admin: string | null,
  extra: Partial<ApplicationEvent> = {},
): ApplicationEvent => ({
  id: `${appId}-e${n}`,
  at,
  actor: admin ? { kind: "admin", id: admin } : { kind: "sitter" },
  action,
  from,
  to,
  reason: null,
  sections: [],
  snapshotVersion: 1,
  ...extra,
});

const ALL_CHECKED = Object.fromEntries(
  (Object.keys(EMPTY_CHECKLIST) as CheckId[]).map((id) => [id, true]),
) as Record<CheckId, boolean>;

/** An example sitter's approved record. */
function approvedRecord(profile: SitterProfile, index: number): SitterApplication {
  const appId = `app-${profile.id}`;
  const [first] = profile.publicName.split(" ");
  const general: GeneralInfo = {
    legalFirstName: first,
    legalLastName: LEGAL_SURNAMES[profile.id] ?? "Exemple",
    birthDate: `${1982 + index}-0${(index % 9) + 1}-1${index % 9}`,
    phone: `+21355${String(1000000 + index * 7919).slice(0, 7)}`,
    email: "",
  };
  const identity: IdentityMaterials = { documentType: "nationalId", front: "nid-front-a", back: "nid-back-a", selfie: "selfie-a" };
  const submitted = daysAgo(120 + index * 9);
  const quiz = [archivedAttempt(`${appId}-q1`, submitted)];
  const draft: SitterApplication = {
    id: appId,
    sitterId: profile.id,
    status: "draft",
    identityStatus: "notStarted",
    general,
    identity,
    quiz,
    reassessments: [],
    evaluations: {},
    acknowledgments: { ...EMPTY_ACKS, accuracy: true, responsibleCare: true, privacyRead: true },
    snapshots: [],
    approvedVersion: null,
    correction: null,
    rejectionReason: null,
    checklist: EMPTY_CHECKLIST,
    suspension: null,
    history: [],
    migratedFromSelfPublication: false,
    isDemoFixture: true,
  };
  const snapshot = makeSnapshot(draft, profile, submitted);
  const reviewed = daysAgo(118 + index * 9, 14);
  const admin = index % 2 === 0 ? "admin-nadia" : "admin-samir";
  return {
    ...draft,
    status: "approved",
    identityStatus: "demoVerified",
    snapshots: [snapshot],
    approvedVersion: 1,
    checklist: ALL_CHECKED,
    history: [
      ev(appId, 1, "submit", "draft", "submitted", submitted, null),
      ev(appId, 2, "startReview", "submitted", "inReview", reviewed, admin),
      ev(appId, 3, "approve", "inReview", "approved", daysAgo(117 + index * 9, 11), admin),
    ],
  };
}

/* ------------------------------------------------------- pending applicants */

type ApplicantSeed = {
  id: string;
  first: string;
  last: string;
  birthDate: string;
  wilayaCode: string;
  services: CareType[];
  rates: Partial<Record<CareType, number>>;
  species: Species[];
  headline: string;
  template: string;
  identity: IdentityMaterials;
  status: ApplicationStatus;
  identityStatus: IdentityStatus;
  daysAgo: number;
  correction?: { sections: CorrectionSection[]; reason: string; admin: string };
  rejection?: { reason: string; admin: string };
  /** What this applicant declared that differs from the template. */
  care?: Partial<Pick<CareConditions, "maxHoursAlone" | "presence">> & { canReachVet?: "yes" | "no" };
};

const SEEDS: ApplicantSeed[] = [
  {
    id: "rania-d",
    first: "Rania",
    last: "Djebbar",
    birthDate: "1996-03-14",
    wilayaCode: "oran",
    services: ["boarding", "walk"],
    rates: { boarding: 1400, walk: 500 },
    species: ["dog", "cat"],
    headline: "Pension familiale avec jardin clos, chiens et chats.",
    template: "amina-b",
    identity: { documentType: "nationalId", front: "nid-front-a", back: "nid-back-a", selfie: "selfie-a" },
    status: "submitted",
    identityStatus: "submitted",
    daysAgo: 2,
  },
  {
    id: "walid-k",
    first: "Walid",
    last: "Kaci",
    birthDate: "1999-11-02",
    wilayaCode: "constantine",
    services: ["walk"],
    rates: { walk: 450 },
    species: ["dog"],
    headline: "Promenades de chiens matin et soir, quartier par quartier.",
    template: "karim-b",
    identity: { documentType: "drivingLicence", front: "dl-front-a", back: "dl-back-a", selfie: "selfie-b" },
    status: "inReview",
    identityStatus: "pending",
    daysAgo: 4,
  },
  {
    id: "hocine-b",
    first: "Hocine",
    last: "Brahimi",
    birthDate: "1988-07-21",
    wilayaCode: "setif",
    services: ["atOwner"],
    rates: { atOwner: 900 },
    species: ["cat", "bird"],
    headline: "Visites à domicile pour chats et oiseaux, avec photos.",
    template: "sarah-m",
    identity: { documentType: "passport", front: "pp-page-expired", back: null, selfie: "selfie-a" },
    status: "submitted",
    identityStatus: "submitted",
    daysAgo: 1,
  },
  {
    id: "imane-s",
    first: "Imane",
    last: "Sahraoui",
    birthDate: "1993-01-30",
    wilayaCode: "blida",
    services: ["boarding"],
    rates: { boarding: 1100 },
    species: ["cat"],
    headline: "Chats en pension dans un appartement calme et sécurisé.",
    template: "lyna-r",
    identity: { documentType: "nationalId", front: "nid-front-blurred", back: "nid-back-a", selfie: "selfie-a" },
    status: "correction",
    identityStatus: "rejected",
    daysAgo: 9,
    correction: {
      sections: ["identity", "presentation"],
      reason: "Le recto du document est illisible et la photo publique ne montre pas clairement votre visage.",
      admin: "admin-samir",
    },
  },
  {
    id: "sofiane-a",
    first: "Sofiane",
    last: "Amrani",
    birthDate: "1990-05-08",
    wilayaCode: "tizi-ouzou",
    services: ["boarding", "walk"],
    rates: { boarding: 900, walk: 400 },
    species: ["dog"],
    headline: "Grand terrain, chiens de toutes tailles.",
    template: "nadia-l",
    identity: { documentType: "nationalId", front: "nid-front-a", back: "nid-back-a", selfie: "selfie-a" },
    status: "rejected",
    identityStatus: "demoVerified",
    daysAgo: 21,
    /* What the refusal below is about. */
    care: { maxHoursAlone: 10, presence: "shortVisits", canReachVet: "no" },
    rejection: {
      reason: "Le plan d’urgence ne prévoit aucun accès vétérinaire et les animaux seraient seuls toute la journée.",
      admin: "admin-nadia",
    },
  },
  {
    id: "lina-m",
    first: "Lina",
    last: "Meziane",
    birthDate: "2001-09-17",
    wilayaCode: "bejaia",
    services: ["walk"],
    rates: { walk: 350 },
    species: ["dog"],
    headline: "Étudiante, promenades en semaine.",
    template: "karim-b",
    identity: { documentType: "nationalId", front: "nid-front-a", back: "nid-back-a", selfie: "selfie-a" },
    status: "withdrawn",
    identityStatus: "notStarted",
    daysAgo: 30,
  },
];

/** A synthetic portrait for a fictional applicant — the same drawn faces as
    the identity specimens (`components/admission/Specimen.tsx`), never a
    photograph. Applicants have no public page; this is what the reviewer
    compares with the selfie specimen. */
function portrait(face: "a" | "b"): string {
  const skin = face === "a" ? PALETTE.softAmber : PALETTE.darkAmber;
  const hair =
    face === "a"
      ? `<path d="M31 40c0-16 9-24 19-24s19 8 19 24c-3-8-9-12-19-12s-16 4-19 12Z" fill="${PALETTE.pureBlack}"/>`
      : `<path d="M30 46c-2-20 8-31 20-31s22 11 20 31c-4-12-9-17-20-17s-16 5-20 17Z" fill="${PALETTE.deepShadowTeal}"/><rect x="35" y="40" width="30" height="7" rx="3.5" fill="none" stroke="${PALETTE.pureBlack}" stroke-width="2"/>`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${PALETTE.neutralPressed}"/>` +
    `<path d="M12 100c4-22 20-32 38-32s34 10 38 32Z" fill="${face === "a" ? PALETTE.deepTeal : PALETTE.goldenAmber}"/>` +
    `<rect x="42" y="56" width="16" height="16" rx="5" fill="${skin}"/><ellipse cx="50" cy="42" rx="18" ry="22" fill="${skin}"/>${hair}` +
    `<circle cx="43" cy="43" r="1.8" fill="${PALETTE.pureBlack}"/><circle cx="57" cy="43" r="1.8" fill="${PALETTE.pureBlack}"/>` +
    `<path d="M45 53c3 2 7 2 10 0" stroke="${PALETTE.pureBlack}" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const DEFAULT_PLAN = {
  fr: "J’appellerais d’abord le propriétaire, puis le vétérinaire le plus proche, que je connais déjà.",
  en: "I would call the owner first, then the nearest vet, whom I already know.",
  ar: "سأتصل بالمالك أولاً، ثم بأقرب طبيب بيطري أعرفه مسبقاً.",
};

function applicantProfile(seed: ApplicantSeed): SitterProfile {
  const template = getDemoSitter(seed.template)!;
  const boarding = seed.services.includes("boarding");
  const care = template.care;
  /* An applicant's record is COMPLETE as submitted: every answer the
     application asks for is given (« not encountered » is an answer). The
     example sitters it borrows its wording from predate those questions. */
  const experience = { ...template.experience, species: seed.species };
  for (const key of SITUATIONS) if (experience[key] === "unknown") experience[key] = "notEncountered";
  const accepts = { ...template.accepts };
  for (const key of SITUATIONS) if (accepts[key] === "unknown") accepts[key] = "yes";
  const declared = (v: "yes" | "no" | "unknown") => (v === "unknown" ? "no" : v);
  return {
    ...template,
    id: `applicant-${seed.id}`,
    publicName: `${seed.first} ${seed.last.charAt(0)}.`,
    photoUrl: portrait(seed.identity.selfie === "selfie-b" ? "b" : "a"),
    wilayaCode: seed.wilayaCode,
    communeCode: "",
    publicLocation: null,
    headline: asLocalized(seed.headline),
    services: seed.services,
    rates: seed.rates,
    serviceDurations: {
      ...(seed.services.includes("walk") ? { walk: 45 } : {}),
      ...(seed.services.includes("atOwner") ? { atOwner: 30 } : {}),
    },
    acceptedSpecies: seed.species,
    acceptedKinds: {},
    experience,
    accepts,
    housing: {
      ...template.housing,
      canSeparateAnimals: declared(template.housing.canSeparateAnimals),
      secureAccess: declared(template.housing.secureAccess ?? "unknown"),
    },
    care: {
      ...care,
      presence: seed.care?.presence ?? care.presence ?? "mostOfDay",
      maxHoursAlone: seed.care?.maxHoursAlone ?? care.maxHoursAlone ?? 4,
      ...(boarding
        ? {
            movement: care.movement ?? "someRooms",
            sleeping: care.sleeping ?? "livingSpace",
            containment: care.containment.use ? care.containment : { use: "never", reason: { en: "", fr: "", ar: "" } },
          }
        : {}),
      feeding: care.feeding ?? "dietAndSchedule",
      emergency: {
        canReachVet: seed.care?.canReachVet ?? (care.emergency.canReachVet === "unknown" ? "yes" : care.emergency.canReachVet),
        plan: care.emergency.plan.fr ? care.emergency.plan : DEFAULT_PLAN,
      },
    },
    confirmedSections: ["experience", "limits", "housing", "availability"],
    isDemoFixture: true,
  };
}

function applicantRecord(seed: ApplicantSeed): { application: SitterApplication; profile: SitterProfile } {
  const profile = applicantProfile(seed);
  const appId = `app-${profile.id}`;
  const submittedAt = daysAgo(seed.daysAgo);
  const reviewAt = daysAgo(seed.daysAgo - 1 < 0 ? 0 : seed.daysAgo - 1, 15);
  const admin = seed.correction?.admin ?? seed.rejection?.admin ?? "admin-nadia";
  const written = DEMO_ANSWERS[seed.id];
  const attemptId = `${appId}-q1`;
  const answeredAt = daysAgo(seed.daysAgo + 1);
  const base: SitterApplication = {
    id: appId,
    sitterId: profile.id,
    status: "draft",
    identityStatus: "notStarted",
    general: {
      legalFirstName: seed.first,
      legalLastName: seed.last,
      birthDate: seed.birthDate,
      phone: `+2136${seed.birthDate.replace(/-/g, "").slice(0, 8)}`,
      email: "",
    },
    identity: seed.identity,
    /* ONE completed attempt each. An applicant with written answers has
       them; the others applied with the earlier questionnaire. */
    quiz: [written ? writtenAttempt(attemptId, written.answers, answeredAt) : archivedAttempt(attemptId, answeredAt, 4, true)],
    reassessments: [],
    evaluations: written?.marks
      ? {
          [attemptId]: Object.fromEntries(
            written.marks.map((mark, i) => [ASSESSMENT_IDS[i], { mark, note: written.notes?.[i] ?? "", by: admin, at: reviewAt }]),
          ),
        }
      : {},
    acknowledgments: { accuracy: true, responsibleCare: true, privacyRead: true },
    snapshots: [],
    approvedVersion: null,
    correction: null,
    rejectionReason: null,
    checklist: EMPTY_CHECKLIST,
    suspension: null,
    history: [],
    migratedFromSelfPublication: false,
    isDemoFixture: true,
  };
  if (seed.status === "draft") return { application: base, profile };
  const snapshot = makeSnapshot(base, profile, submittedAt);
  const history: ApplicationEvent[] = [ev(appId, 1, "submit", "draft", "submitted", submittedAt, null)];
  if (seed.status !== "submitted" && seed.status !== "withdrawn") {
    history.push(ev(appId, 2, "startReview", "submitted", "inReview", reviewAt, admin));
  }
  if (seed.status === "correction" && seed.correction) {
    history.push(
      ev(appId, 3, "requestCorrection", "inReview", "correction", reviewAt, admin, {
        reason: seed.correction.reason,
        sections: seed.correction.sections,
      }),
    );
  }
  if (seed.status === "rejected" && seed.rejection) {
    history.push(ev(appId, 3, "reject", "inReview", "rejected", reviewAt, admin, { reason: seed.rejection.reason }));
  }
  if (seed.status === "withdrawn") {
    history.push(ev(appId, 2, "withdraw", "submitted", "withdrawn", daysAgo(seed.daysAgo - 2), null));
  }
  return {
    profile,
    application: {
      ...base,
      status: seed.status,
      identityStatus: seed.identityStatus,
      snapshots: [snapshot],
      correction: seed.correction ? { sections: seed.correction.sections, reason: seed.correction.reason } : null,
      rejectionReason: seed.rejection?.reason ?? null,
      history,
    },
  };
}

const APPLICANTS = SEEDS.map(applicantRecord);

/** Every fictional application: the pending applicants, then the example
    sitters' approved records. */
export const DEMO_APPLICATIONS: readonly SitterApplication[] = [
  ...APPLICANTS.map((a) => a.application),
  ...DEMO_SITTERS.map(approvedRecord),
];

/** The profile a fictional application describes: an example sitter's own,
    or an applicant's (admin demo only — applicants are never public). */
export function demoApplicationProfile(sitterId: string): SitterProfile | null {
  return getDemoSitter(sitterId) ?? APPLICANTS.find((a) => a.profile.id === sitterId)?.profile ?? null;
}
