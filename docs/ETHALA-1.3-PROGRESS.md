# ETHALA 1.3 — progress and QA report

Branch `ETHALA-1.3`, from `75c4e95` (the brief,
[ETHALA-1.3-IMPLEMENTATION-PROMPT.md](ETHALA-1.3-IMPLEMENTATION-PROMPT.md)).
Still a local prototype: no backend, no real identity capture. Server rules:
[ETHALA-1.3-BACKEND-HANDOFF.md](ETHALA-1.3-BACKEND-HANDOFF.md).

No design approval was requested or given. The visual and interaction
choices below were made under the CLAUDE.md 1.7 autonomy rules (code-led
refinement of the existing system, Impeccable for layout and Emil for
interaction) and are open to review. Impeccable's direction probe was skipped
for that reason: this is an Operate-mode refinement of an established world.

## 1. Assessment, not an exam

- `data/quiz.ts`: `QUIZ_PASS_SCORE`, `passed` and `passedAttempt` are gone.
  An attempt records `score`, `criticalOk` and `criticalMistakes` for the
  reviewer. Completion is the only requirement to submit.
- The first finished attempt is locked: `canStartAssessment` allows one
  attempt, plus one per admin grant. `recordAttempt` (the reducer's only path)
  refuses a second attempt, a duplicate id, or an attempt without a grant,
  including after a reload and in another tab.
- An admin grants a new attempt by requesting a correction that names
  « Évaluation » (`Reassessment`: who, when, why, which attempt used it).
  Earlier attempts are kept.
- Each snapshot carries a copy of the attempt it was sent with
  (`ApplicationSnapshot.assessment`). Attempts erased from storage come back
  from the snapshots, so deleting them cannot earn a retry.
- The applicant sees no score, correction or right answer: the screen goes
  intro → questions → review → inline confirmation (« Valider mes réponses »,
  then « Oui, valider » / « Pas encore », with the irreversible sentence
  beside the buttons) → « Évaluation validée ». Afterwards it shows the
  locked state, or a reassessment intro quoting the team's reason.
- The admin dossier shows every attempt (newest first, the assessed one
  open): score /10, critical count, date, bank version, the version it was
  sent with. For each question it shows the selected answer, the right one, a
  « Critique » tag and the explanation, plus the grant history. The
  applications list shows « Évaluation n/10 · k erreurs critiques ».
- The checklist item is `assessmentReviewed`. Approving after a critical
  mistake requires a written justification of at least 15 characters. It is
  stored as the event's reason and hidden from the sitter's history. Nothing
  is approved or refused automatically.

## 2. Admission separated from activation

- `admissionRequirements` has five steps (`ADMISSION_STEPS`):
  personal (legal name, 19+, phone, wilaya); experience (animals, services,
  experience with years and species, professional status); care (home and
  boarding conditions when boarding; feeding when boarding or visiting;
  emergency plan; limits); assessment; identity (fictional specimens). The
  three commitments are unchanged.
- `publicationRequirements` has three steps (`PUBLICATION_STEPS`):
  presentation (photo, headline ≤ 80, bio ≤ 600 when present), rates and
  durations (rates within the existing bounds, reference durations), and
  availability (explicitly set up: periods declared, or « none » confirmed).
  Bio, gallery and optional preferences never block.
- `canActivate` gates the reducer's `publishSitterProfile`: approved,
  identity simulated, not suspended, no critical change waiting, publication
  complete. Approval publishes nothing (the 1.2 publish-on-approval consent
  is removed). Discovery, requests and proposals still go through
  `sitterDiscoverable`. An approved sitter cannot be found before activating.
- To defer commercial fields, the services screen asks only for services
  before approval; rates and durations appear once approved. Years and
  species moved from the presentation to the experience screen, because they
  are admission answers.
- A first photo added after approval is not a critical change, since it was
  never reviewed. Replacing a reviewed photo still is.
- `sitterStage` gives the hub its stage: preparing, pending, correction,
  rejected, approvedIncomplete, ready, active or suspended. `nextAction`
  gains `finishProfile`.
- Storage v6. v5 records migrate: a snapshot's `quizAttemptId` becomes the
  attempt copy, the publish consent is dropped, `reassessments` defaults to
  empty. No approved application is reopened and no published profile is
  unpublished. Fixtures carry one attempt each, and two of them have critical
  mistakes.

## 3. Simplified UX

- **Hub** (« Ma candidature pet-sitter »): a stage card holds one sentence,
  the team's message when there is one, a compact segmented meter (five
  steps, then three) labelled in words (« Étapes terminées : 3/5 · Ensuite :
  Évaluation »), and one primary action. Below it, the five steps are
  grouped-list rows. A step with several screens discloses them in place
  (native `<details>`). After approval the hub shows « Mon profil public »
  (three steps, plus the preview), and the approved application folds away.
- **Guided path**: the primary action opens the next missing screen
  (`guidedNextPath`, computed from the saved state). Each guided screen shows
  « Étape n sur N · nom » and « Enregistrer et continuer ». Opened from a
  row, a screen returns to the hub as before. Drafts and autosave are
  unchanged.
- **Submit**: steps are named as on the hub. A short « Après l'acceptation »
  paragraph replaces the publish checkbox.
- **Motion** (Emil): the meter fills by `scale-x` from its start edge
  (240 ms ease-out, `rtl:origin-right`) and chevrons turn in 200 ms. Both are
  off under reduced motion. Nothing animates on a keyboard action.
- DESIGN.md has a new section, « The admission hub (ETHALA 1.3) ».

## Tests and checks

| Gate | Result |
|---|---|
| `npm run test:unit` | 265 pass, 0 fail (`tests/unit/ethala-13.test.ts`: 34 new tests; `ethala-12.test.ts` updated) |
| `npm run typecheck` | clean |
| `npm run lint` | 0 errors; the 7 pre-existing shadcn fast-refresh warnings |
| `npm run check:locales` | OK (fr `_one/_many/_other`, ar six categories for the new plurals) |
| `npm run build` | passes (only the existing chunk-size notice) |
| `e2e/lot20-ethala-13.mjs` (new) | 44/44: 0/10 with critical mistakes is finalised and sent; inline confirmation; lock across reload; no score shown; justified approval refused without text; « Terminer mon profil » walks presentation → rates → availability; activation; FR/AR no raw keys, RTL, no overflow at 390 px; reduced motion |
| lots 05, 12, 15, 19 | updated with « Updated in ETHALA 1.3 » notes (hub, deferred rates, years moved, reassessment instead of retry, activation essentials) |
| Full `npm run test:e2e` | 17/19 files on the first run: lot05 (a timing flake under load, now waits for the message) and lot15 (1.2 hub wording, updated). Both pass on rerun, and lots 19 and 20 pass again after the last fixes |
| `e2e/audit-layout.mjs` (apply, sitter-*, admin) | 0 new problems. The sweep now ignores content of a closed `<details>`, which is not drawn. The admin list's columns now shrink and wrap (the longer assessment label overlapped the wilaya at 1024 px). The remaining findings are older: the specimen's « FICTIONAL SPECIMEN » watermark crossing its text by design, and the feed's two-line clamps |
| Impeccable `detect` on the changed screens | no findings |
| Rendered checks | hub (FR 390, AR 390 RTL, EN 1280), disclosed steps, assessment intro, confirmation, done screen, submit, pending hub, admin dossier (1280), approved hub (FR 390). The confirmation warning was moved beside the buttons, and the preview hint changed to « une fois votre profil actif », after these captures. |

## Limitations and blockers

- Everything is still local and simulated. Locking an attempt is enforced in
  the browser, so a determined user could edit `localStorage`. The server
  rules are in the handoff.
- `design/source/Images ethala.zip` is still missing (see the 1.2 report). It
  was not needed for this release.
- Clarification is a correction request (« Demander des corrections »).
  There is no separate message channel, and none is implied.
