# ETHALA 1.3 — backend handoff (delta on 1.2)

Read with [ETHALA-1.2-BACKEND-HANDOFF.md](ETHALA-1.2-BACKEND-HANDOFF.md).
Everything there still holds except the two rules this release replaces
(the quiz pass mark and approval on a passed quiz) and the publish-on-approval
consent, which no longer exists. The prototype still has no backend; these
are the rules a server must own when it arrives.

## What changed in the model

| Concept | Prototype (1.3) | Server must own |
|---|---|---|
| Assessment attempt | `QuizAttempt` in `data/quiz.ts`: question ids, answers, `score`, `criticalOk`, `criticalMistakes`, bank version, dates. No `passed`. | Drawing questions, storing answers and scoring server-side; the score and corrections are **never** returned to the applicant. |
| Reassessment grant | `Reassessment` in `data/admission.ts`: who, when, why, and the attempt that used it (`attemptId`, null while open). | Only an admin creates one, by requesting a correction that names « assessment ». One grant = one attempt. |
| Snapshot | `ApplicationSnapshot.assessment`: a **copy** of the attempt the version was sent with. | Snapshots stay immutable and carry the assessed attempt, so deleting or editing attempts can never change what was reviewed. |
| Admission requirements | `admissionRequirements` — five steps (personal, experience, care, assessment, identity). | Validate on submit. Photo, headline, bio, gallery, rates, durations and availability are **not** admission requirements. |
| Publication requirements | `publicationRequirements` — photo, headline (≤ 80, bio ≤ 600), valid rates, reference durations, explicit availability, plus any missing essential. | Validate on activation (`canActivate`). Bio, gallery and optional preferences never block it. |
| Approval justification | `approve` decision with `justification` (≥ `JUSTIFICATION_MIN` = 15 characters) when the submitted attempt has a critical mistake; stored as the event's reason. | Require it server-side; show it to admins only (the sitter's history hides an approval's reason). |
| Stage | `sitterStage` (preparing, pending, correction, rejected, approvedIncomplete, ready, active, suspended). | Derive it; never store it. |

## Server-side rules replacing 1.2's

- **Assessment.** Completion is required to submit, never a score. No
  automatic approval or refusal from a score or a critical answer. The first
  completed attempt is final; a second attempt exists only against an open
  admin grant. Duplicate attempt ids are refused. Answers are scored with the
  bank version they were drawn from.
- **Approval.** Every checklist item, including `assessmentReviewed`
  (replaces `quizPassed`); an assessed attempt in the submitted version; the
  simulated identity complete; and a written justification when that attempt
  has a critical mistake. Approval publishes nothing.
- **Activation.** Only the sitter activates, and only when `canActivate`:
  approved, not suspended, no critical change waiting, publication
  requirements met. Until then: no discovery, no new requests, no proposals.
- **Critical changes.** A photo replaced after it was reviewed is critical;
  a photo added for the first time after approval is not (it never was
  reviewed). The rest of 1.2's list is unchanged.

## Migration (storage v5 → v6, done locally)

- Snapshots that referenced an attempt by id (`quizAttemptId`) now hold the
  attempt itself; if the id is not found, `assessment` is null.
- `publishAfterApproval` is dropped from acknowledgments and snapshots;
  approved applications stay approved and published profiles stay published.
- Attempts missing from `quiz` but present in a snapshot are restored into
  the attempt history, so an attempt cannot be erased to earn a retry.
- `reassessments` defaults to an empty list.

A server migration should do the same and must not reopen an approved
application.
