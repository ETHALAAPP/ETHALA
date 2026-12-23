/* Shared fixtures for the unit tests (ETHALA 1.2). Not a test file itself:
   `scripts/unit-tests.mjs` only runs `*.test.ts`. */
import { emptyApplication, makeSnapshot, type SitterApplication } from "@/data/admission";
import type { SitterProfile } from "@/data/types";
import { emptySitterProfile, type SitterWorkspace } from "@/state/demo/reducer";
import { applyAdminDecision, type AnswerMark } from "@/data/admission";
import { ASSESSMENT_IDS } from "@/data/assessment-questions";
import { asksRabies, complementaryVaccines } from "@/data/health";
import { emptyPet, type Pet } from "@/data/pets";
import { makeOpenAttempt, readChoiceAttempt, type ChoiceAttempt, type OpenAttempt } from "@/data/quiz";
import { ADAPTED_QUESTIONS, COMMON_QUESTIONS, getQuestion } from "@/data/quiz-bank";
import type { PetCategory } from "@/data/types";

const AT = "2026-01-02T10:00:00.000Z";

/** An animal whose sheet has every answer a confirmed care needs
    (pre-beta): vaccination for the species concerned, and « Détails de garde ». */
export function completePet(id: string, species: PetCategory, patch: Partial<Pet> = {}): Pet {
  return {
    ...emptyPet(id, species),
    name: "Mimi",
    vaccination: {
      rabies: asksRabies(species) ? "yes" : "unknown",
      others: complementaryVaccines(species).length ? "no" : "unknown",
      otherIds: [],
    },
    care: { feeding: "Matin et soir", treatment: "no", medication: "", hasVet: "no", vet: "", emergencyContact: "Sofiane, 0550 00 00 00" },
    ...patch,
  } as Pet;
}

/** The ten written answers of the current questionnaire. */
export const openAttempt = (id = "q1", text = "Je préviens le propriétaire et j'appelle le vétérinaire."): OpenAttempt =>
  makeOpenAttempt(id, Object.fromEntries(ASSESSMENT_IDS.map((q) => [q, text])), AT, AT)!;

/** An attempt at the retired multiple-choice questionnaire (1.2 to 1.5). */
export const OLD_QUESTIONS: string[] = [...COMMON_QUESTIONS.slice(0, 8), ...ADAPTED_QUESTIONS.slice(0, 2)].map((q) => q.id);
export const rightAnswer = (id: string) => getQuestion(id)!.correct;
export const wrongAnswer = (id: string) => (getQuestion(id)!.correct + 1) % getQuestion(id)!.options.length;
export const choiceAttempt = (id = "q1", pick: (question: string) => number = rightAnswer): ChoiceAttempt =>
  readChoiceAttempt(id, OLD_QUESTIONS, OLD_QUESTIONS.map(pick), AT, AT)!;

/** The administrator reads every written answer (an application in review). */
export function readAnswers(app: SitterApplication, mark: AnswerMark = "satisfactory"): SitterApplication {
  return ASSESSMENT_IDS.reduce(
    (a, questionId) => applyAdminDecision(a, { action: "evaluate", at: AT, adminId: "admin-nadia", questionId, mark, note: "" }) ?? a,
    app,
  );
}

/** A profile that meets every essential (walks, cats). */
export const publishableProfile = (id = "me", patch: Partial<SitterProfile> = {}): SitterProfile => ({
  ...emptySitterProfile(id),
  publicName: "Lina K.",
  wilayaCode: "alger",
  communeCode: "",
  headline: { en: "Dogs at home.", fr: "Dogs at home.", ar: "Dogs at home." },
  services: ["walk"],
  rates: { walk: 500 },
  serviceDurations: { walk: 60 },
  acceptedSpecies: ["cat"],
  ...patch,
});

/** An application a fictional administrator approved for exactly this
    profile, so nothing reads as a change awaiting review. */
export function approvedApplication(profile: SitterProfile, patch: Partial<SitterApplication> = {}): SitterApplication {
  const draft: SitterApplication = {
    ...emptyApplication(profile.id),
    general: {
      legalFirstName: "Lina",
      legalLastName: "Kaci",
      birthDate: "1990-04-02",
      phone: "+213550123456",
      email: "",
    },
    identity: { documentType: "nationalId", front: "nid-front-a", back: "nid-back-a", selfie: "selfie-a" },
  };
  const snapshot = makeSnapshot(draft, profile, AT);
  const event = (n: number, action: "submit" | "startReview" | "approve", from: SitterApplication["status"], to: SitterApplication["status"]) => ({
    id: `${draft.id}-e${n}`,
    at: AT,
    actor: action === "submit" ? ({ kind: "sitter" } as const) : ({ kind: "admin", id: "admin-nadia" } as const),
    action,
    from,
    to,
    reason: null,
    sections: [],
    snapshotVersion: 1,
  });
  return {
    ...draft,
    status: "approved",
    identityStatus: "demoVerified",
    snapshots: [snapshot],
    approvedVersion: 1,
    history: [event(1, "submit", "draft", "submitted"), event(2, "startReview", "submitted", "inReview"), event(3, "approve", "inReview", "approved")],
    ...patch,
  };
}

/** The visitor's own sitter workspace. `approved: false` is a draft
    application — never discoverable, whatever `published` says. */
export function sitterWorkspace(
  profile: SitterProfile,
  { published = true, hidden = false, approved = true }: { published?: boolean; hidden?: boolean; approved?: boolean } = {},
): SitterWorkspace {
  return {
    profile,
    published,
    hidden,
    idDocument: null,
    application: approved ? approvedApplication(profile) : emptyApplication(profile.id),
  };
}
