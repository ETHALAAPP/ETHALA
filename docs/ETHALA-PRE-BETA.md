# ETHALA pre-beta — assessment, animal health, private care details, matching

Branch `ETHALA-PRE-BETA`. Still a local prototype: no backend, no real
identity or health data. Server rules:
[ETHALA-PRE-BETA-BACKEND-HANDOFF.md](ETHALA-PRE-BETA-BACKEND-HANDOFF.md).

The visual and wording choices below were made under the CLAUDE.md autonomy
rules, inside the existing design system. They are open to review.

## 1. The assessment is ten written answers

- `src/data/assessment-questions.ts` holds the ten questions, the same for every
  applicant, in fr/en/ar. No suggested answer exists anywhere.
- `src/data/quiz.ts`: `OpenAttempt` (written answers) and `ChoiceAttempt` (the
  multiple-choice attempts taken before). New attempts are always open. Old ones
  are read-only history, which is the only reason `quiz-bank.ts` is still here.
- The journey did not change: one question at a time, kept as a draft on the
  device, reviewed, then locked. One attempt, plus one per admin grant.
- The team evaluates each answer (`ANSWER_MARKS`: satisfactory, to clarify,
  dangerous) with an optional note, once the review has started. Approving needs
  the ten evaluations and no answer judged dangerous (`answersAllowApproval`).
  Refusing or asking for a correction stays possible at any time.
- Nothing is scored. Spelling is said not to count, to the applicant and to the
  reviewer. Answers, evaluations and notes never reach a public profile.

## 2. The sitter's profile

- Experience (what was done) is apart from `accepts` (what the sitter takes
  today): young, senior, reactive, disability, treatment, allergy or diet.
- Training is free text plus an animal first-aid declaration, always labelled as
  declared.
- Resident animals use the whole ETHALA catalogue, each with its number and its
  declared vaccination when that applies to the species. They are apart from the
  other animals hosted at the same time.
- Food provision is asked once. Feeding is about following the owner's diet,
  quantities and times.
- Emergencies ask how the sitter reaches a vet, not what they would do: the
  assessment asks that.
- Restrictions are a list the matching can read (`RESTRICTIONS`) plus the
  sitter's own words. A restriction is offered only for the species accepted.
- Health requirements (`sanitary`): other vaccinations up to date, proof of
  vaccination, antiparasitic treatment within three months.

## 3. The animal

- Creating a dog, cat, rabbit or ferret has a vaccination step: yes or no,
  nothing preselected, then which ones from a list for the species, or « I don't
  know which ». Rabies is not asked for a rabbit. Other species have no step.
- « Carnet de santé » sits in the animal's sheet: vaccinations with their dates,
  the last antiparasitic treatment, and up to four photos or PDFs. Always
  optional, never a verification.
- « Détails de garde »: food, treatment, vet, emergency contact. « No treatment »
  and « No usual vet » are explicit answers.
- Animals saved before keep « not answered » (`unknown`). Nothing is filled in
  for them; the owner completes the sheet (`SheetCompletion`) at the next
  request.

## 4. When the sheet must be complete

| Moment | Needed |
|---|---|
| Creating an animal | the vaccination answers that apply |
| Publishing a request | vaccination, and whether a treatment is needed |
| Sending a direct request | vaccination and the four care details |
| Accepting a proposal | vaccination and the four care details |

A direct request asks for everything before it is sent, because the sitter's
acceptance is the confirmation: nobody could ask the owner afterwards. The rule
is in `requestGaps` / `publishGaps` (`src/data/pets.ts`) and is enforced by the
reducer as well as by the screens.

## 5. Who reads what

`src/data/care-access.ts`, one rule for direct and published requests:

- **before** the confirmation: `SharedPet` — vaccination status and due dates,
  whether a document exists, last antiparasitic treatment, needs, behaviour,
  whether a treatment has to be given;
- **open**, from the confirmation to the last day: the sitter of this care reads
  the care details and the health record, live from the owner's sheet;
- **closed** after the last day, once the owner confirms the care, or on
  cancellation. Nothing was copied, so nothing is left on the sitter's side.

## 6. Matching

`src/data/compatibility.ts` keeps its three answers and now reads the animal
itself: health, treatment, needs, restrictions, residents. A refusal is
incompatible; silence is « to be confirmed », with its reason in words.

A dog or cat declared **not** vaccinated against rabies is incompatible with
every sitter, whatever they require, and no care can be published, sent or
confirmed for it (`rabiesForbidsCare`, enforced by the reducer too). Under three months it is « to be
confirmed ». An overdue booster or a missing answer is « to be confirmed ».

## 7. Known limits

- The access rule is what the screens follow. With both sides in one browser it
  is not a security boundary.
- Documents live in the browser's storage, so they are limited to four, and to
  700 KB for a PDF.
- The list of vaccines per species and the three-month antiparasitic window are
  product choices and should be read by a veterinarian before launch.

## 8. Checks run

- Type check, lint, locales, production build: clean (one lint warning in
  `ui/button.tsx`, older than this work).
- Unit tests: 333 pass.
- Browser lots: the 26 files of `e2e/lot*.mjs`. `lot25-pre-beta.mjs` is new.
  Older checks that met the new questions carry a « Pre-beta » or « Updated »
  note. Some were already out of date before this work: they expected a place
  without its commune, or an approximate GPS area.
- The `animal-*`, `booking-*`, explorer, profile and `own-place` scripts.
- Layout audit of the new and changed forms (320, 390 and 1440 px, in French,
  English and Arabic): no overflow, overlap or truncation. The rest of the
  application was not swept again.
- Chromium only. No real device, Safari, Firefox or screen reader was used.
