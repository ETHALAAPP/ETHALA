/* ---------------------------------------------------------------------------
   THE KEY OF THE RETIRED QUESTIONNAIRE — what reading an old attempt needs:
   for each question of `quiz-bank.ts`, how many options it has, which one is
   right and whether a mistake was critical. The texts, three languages long,
   are only read by a reviewer in the dossier and stay there. A unit test keeps
   the two the same (ethala-12.test.ts).
   ------------------------------------------------------------------------ */

export const QUIZ_BANK_VERSION = "2026.12-v1";

/** In the bank's order: the eight common questions, then the adapted ones. */
export const QUIZ_KEY: Readonly<Record<string, readonly [options: number, correct: number, critical: boolean]>> = {
  "c-emergency-1": [3, 0, true],
  "c-escape-1": [3, 1, true],
  "c-aggression-1": [3, 1, true],
  "c-medication-1": [3, 1, true],
  "c-feeding-1": [3, 0, false],
  "c-hygiene-1": [3, 1, false],
  "c-communication-1": [3, 1, false],
  "c-delegation-1": [3, 1, false],
  "a-walk-heat": [3, 0, false],
  "a-walk-leash": [3, 1, false],
  "a-boarding-intro": [3, 1, false],
  "a-visit-keys": [3, 0, false],
  "a-cat-litter": [3, 1, false],
  "a-bird-fumes": [3, 1, false],
  "a-small-mammal-food": [3, 0, false],
  "a-reptile-heat": [3, 0, false],
  "a-fish-air": [3, 0, false],
};
