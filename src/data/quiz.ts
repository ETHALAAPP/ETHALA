/* ---------------------------------------------------------------------------
   ADMISSION ASSESSMENT — the attempts.

   Two kinds, told apart by `kind`:

     open    ten written answers to `assessment-questions.ts`. The only kind
             an applicant can create. It has no score of any sort: a person
             reads it.
     choice  the multiple-choice questionnaire of ETHALA 1.2 to 1.5. Nobody
             can take it any more; the attempts already made are kept and
             stay readable, with the questions, the score and the critical
             mistakes the reviewer of the time saw.

   AN ASSESSMENT, NOT AN EXAM. A COMPLETED attempt (every question answered,
   then finalised by the applicant) is what the application needs; nothing
   decides on it automatically. One attempt, then locked; another exists only
   when an administrator asks for a reassessment (`admission.ts`,
   `canStartAssessment`).

   Pure functions only: the reducer stores what these return, and the screens
   read it.
   ------------------------------------------------------------------------ */

import { ASSESSMENT_IDS, ASSESSMENT_VERSION } from "./assessment-questions";
import { QUIZ_BANK_VERSION, QUIZ_KEY } from "./quiz-key";

export const QUIZ_LENGTH = 10;

/** Room for a full answer, and a bound on what the browser stores. */
export const ANSWER_MAX = 2000;

type AttemptBase = {
  id: string;
  bankVersion: string;
  questionIds: string[];
  startedAt: string;
  submittedAt: string;
};

export type OpenAttempt = AttemptBase & {
  kind: "open";
  /** The applicant's words, in `questionIds` order. */
  answers: string[];
};

export type ChoiceAttempt = AttemptBase & {
  kind: "choice";
  /** One chosen option index per question, in `questionIds` order. */
  answers: number[];
  /** Out of `QUIZ_LENGTH`. */
  score: number;
  /** Every critical question answered correctly. */
  criticalOk: boolean;
  /** The ids of the critical questions answered wrongly, in order. */
  criticalMistakes: string[];
};

export type QuizAttempt = OpenAttempt | ChoiceAttempt;

/** Every question has a written answer. */
export function answersComplete(answers: Readonly<Record<string, string>>): boolean {
  return ASSESSMENT_IDS.every((id) => Boolean(answers[id]?.trim()));
}

/** Ten answers, as an attempt. Null when one is missing: an incomplete
    questionnaire is never stored as completed. */
export function makeOpenAttempt(
  id: string,
  answers: Readonly<Record<string, string>>,
  startedAt: string,
  submittedAt: string,
): OpenAttempt | null {
  if (!answersComplete(answers)) return null;
  return {
    kind: "open",
    id,
    bankVersion: ASSESSMENT_VERSION,
    questionIds: [...ASSESSMENT_IDS],
    answers: ASSESSMENT_IDS.map((question) => answers[question].trim().slice(0, ANSWER_MAX)),
    startedAt,
    submittedAt,
  };
}

/** An attempt at the retired multiple-choice questionnaire, scored from its
    answers. Null when an answer is missing or an id is not in the bank. */
export function readChoiceAttempt(
  id: string,
  questionIds: readonly string[],
  answers: readonly unknown[],
  startedAt: string,
  submittedAt: string,
): ChoiceAttempt | null {
  if (questionIds.length !== QUIZ_LENGTH || answers.length !== questionIds.length) return null;
  if (new Set(questionIds).size !== questionIds.length) return null;
  let score = 0;
  const criticalMistakes: string[] = [];
  for (let i = 0; i < questionIds.length; i++) {
    const id = questionIds[i], answer = answers[i];
    if (!Object.prototype.hasOwnProperty.call(QUIZ_KEY, id)) return null;
    const [options, correct, critical] = QUIZ_KEY[id];
    if (typeof answer !== "number" || answer < 0 || answer >= options) return null;
    if (answer === correct) score += 1;
    else if (critical) criticalMistakes.push(id);
  }
  return {
    kind: "choice",
    id,
    bankVersion: QUIZ_BANK_VERSION,
    questionIds: [...questionIds],
    answers: answers as number[],
    score,
    criticalOk: criticalMistakes.length === 0,
    criticalMistakes,
    startedAt,
    submittedAt,
  };
}

/** The most recent completed attempt, if any. */
export function latestAttempt(attempts: readonly QuizAttempt[]): QuizAttempt | null {
  return attempts.at(-1) ?? null;
}

/** Storage is untrusted: a written attempt must be whole, and an old one is
    re-scored from its answers, never believed on a stored score. An attempt
    stored before `kind` existed is a multiple-choice one. */
export function restoreAttempts(value: unknown): QuizAttempt[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.flatMap((raw): QuizAttempt[] => {
    if (typeof raw !== "object" || raw === null) return [];
    const r = raw as Record<string, unknown>;
    if (typeof r.id !== "string" || !Array.isArray(r.questionIds) || !Array.isArray(r.answers)) return [];
    if (typeof r.startedAt !== "string" || typeof r.submittedAt !== "string") return [];
    if (seen.has(r.id)) return [];
    const ids = r.questionIds.filter((x): x is string => typeof x === "string");
    const answers = r.answers as unknown[];
    const attempt =
      r.kind === "open"
        ? makeOpenAttempt(
            r.id,
            Object.fromEntries(ids.map((id, i) => [id, typeof answers[i] === "string" ? (answers[i] as string) : ""])),
            r.startedAt,
            r.submittedAt,
          )
        : readChoiceAttempt(r.id, ids, answers, r.startedAt, r.submittedAt);
    if (!attempt) return [];
    seen.add(r.id);
    return [{ ...attempt, bankVersion: typeof r.bankVersion === "string" ? r.bankVersion : attempt.bankVersion }];
  });
}
