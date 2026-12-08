/* ---------------------------------------------------------------------------
   ADMISSION QUIZ — attempts and scoring (ETHALA 1.2).

   Ten questions per attempt: the eight common ones (shuffled) and two
   adapted to the services and animals the applicant declares, rotated from
   one attempt to the next. Pass = at least 8/10 AND every critical question
   right. Retries are free and unlimited; every attempt is kept, privately,
   with the bank version it was asked from.

   Pure functions only: the reducer stores what these return, and the screens
   read it. A passed attempt is NOT a proof of competence.
   ------------------------------------------------------------------------ */

import {
  ADAPTED_QUESTIONS,
  COMMON_QUESTIONS,
  QUIZ_BANK_VERSION,
  getQuestion,
  type QuizQuestion,
} from "./quiz-bank";
import type { CareType, Species } from "./types";

export const QUIZ_LENGTH = 10;
export const QUIZ_PASS_SCORE = 8;

export type QuizAttempt = {
  id: string;
  bankVersion: string;
  questionIds: string[];
  /** One chosen option index per question, in `questionIds` order. */
  answers: number[];
  score: number;
  /** Every critical question answered correctly. */
  criticalOk: boolean;
  passed: boolean;
  startedAt: string;
  submittedAt: string;
};

/** Deterministic shuffle (mulberry32 on a numeric seed) — reproducible from
    the attempt number, so a reload shows the same order. */
function shuffled<T>(items: readonly T[], seed: number): T[] {
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The adapted questions relevant to what the applicant offers. */
export function relevantAdapted(services: readonly CareType[], species: readonly Species[]): QuizQuestion[] {
  return ADAPTED_QUESTIONS.filter(
    (question) =>
      (question.services?.some((s) => services.includes(s)) ?? false) ||
      (question.species?.some((s) => species.includes(s)) ?? false),
  );
}

/** The ten question ids of attempt number `attemptIndex` (0-based). */
export function questionsForAttempt(
  services: readonly CareType[],
  species: readonly Species[],
  attemptIndex: number,
): string[] {
  const relevant = relevantAdapted(services, species);
  /* Fewer than two relevant: complete from the general service questions,
     in a fixed order, so every attempt still has ten. */
  const pool = [
    ...relevant,
    ...ADAPTED_QUESTIONS.filter((q) => !relevant.includes(q) && (q.id === "a-boarding-intro" || q.id === "a-visit-keys")),
  ];
  const start = (attemptIndex * 2) % pool.length;
  const adapted = [pool[start], pool[(start + 1) % pool.length]].filter(
    (q, i, all) => all.findIndex((x) => x.id === q.id) === i,
  );
  const common = shuffled(COMMON_QUESTIONS, attemptIndex + 1).map((q) => q.id);
  return [...common, ...adapted.map((q) => q.id)].slice(0, QUIZ_LENGTH);
}

/** Score a complete set of answers. Null when an answer is missing or the
    ids do not belong to the bank — an incomplete attempt is not scored. */
export function scoreAttempt(
  questionIds: readonly string[],
  answers: readonly (number | null)[],
): { score: number; criticalOk: boolean; passed: boolean } | null {
  if (questionIds.length !== QUIZ_LENGTH || answers.length !== questionIds.length) return null;
  let score = 0;
  let criticalOk = true;
  for (let i = 0; i < questionIds.length; i++) {
    const question = getQuestion(questionIds[i]);
    const answer = answers[i];
    if (!question || typeof answer !== "number" || answer < 0 || answer >= question.options.length) return null;
    const right = answer === question.correct;
    if (right) score += 1;
    else if (question.critical) criticalOk = false;
  }
  return { score, criticalOk, passed: score >= QUIZ_PASS_SCORE && criticalOk };
}

export function makeAttempt(
  id: string,
  questionIds: readonly string[],
  answers: readonly (number | null)[],
  startedAt: string,
  submittedAt: string,
): QuizAttempt | null {
  const result = scoreAttempt(questionIds, answers);
  if (!result) return null;
  return {
    id,
    bankVersion: QUIZ_BANK_VERSION,
    questionIds: [...questionIds],
    answers: answers as number[],
    startedAt,
    submittedAt,
    ...result,
  };
}

/** The latest passing attempt, if any. */
export function passedAttempt(attempts: readonly QuizAttempt[]): QuizAttempt | null {
  return [...attempts].reverse().find((a) => a.passed) ?? null;
}

/** Storage is untrusted: an attempt is re-scored from its answers, never
    believed on its stored `passed` flag. */
export function restoreAttempts(value: unknown): QuizAttempt[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw): QuizAttempt[] => {
    if (typeof raw !== "object" || raw === null) return [];
    const r = raw as Record<string, unknown>;
    if (typeof r.id !== "string" || !Array.isArray(r.questionIds) || !Array.isArray(r.answers)) return [];
    if (typeof r.startedAt !== "string" || typeof r.submittedAt !== "string") return [];
    const ids = r.questionIds.filter((x): x is string => typeof x === "string");
    const attempt = makeAttempt(r.id, ids, r.answers as (number | null)[], r.startedAt, r.submittedAt);
    return attempt ? [{ ...attempt, bankVersion: typeof r.bankVersion === "string" ? r.bankVersion : attempt.bankVersion }] : [];
  });
}
