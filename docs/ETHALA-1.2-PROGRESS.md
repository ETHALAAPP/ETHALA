# ETHALA 1.2 — progress and QA report

Branch `ETHALA-1.2`, from `5f1c5d6` (the approved brief, `docs/ETHALA-1.2-PROMPT.md`).
A local prototype: everything below runs in the browser, on one device, with
no backend. The backend work it prepares is in
[ETHALA-1.2-BACKEND-HANDOFF.md](ETHALA-1.2-BACKEND-HANDOFF.md).

No design approval was requested or given during this release. Every visual
and interaction choice below was inferred from the brief and the existing
ETHALA system (CLAUDE.md 1.7 autonomy rules) and is open to review.

## Blocker — the supplied assets are missing

`design/source/Images ethala.zip` is **not in the repository** (only
`ETHALA_logo.svg`, `ETHALA_petsitter.svg` and `ETHALA_proprietaire.svg` are in
`design/source/`, on this branch and on `ETHALA-1.1`). The five assets it was
meant to supply (transparent logo, the two transparent illustrations, the
suitcase and dog-walker pictograms) could not be used. Per the brief, nothing
was redrawn or substituted as if it were the supplied artwork:

- **Logo:** `src/assets/brand/ethala-logo-transparent.svg` is the committed
  official vector (`design/source/ETHALA_logo.svg`) with only its beige
  background rectangle removed — shapes, proportions and colours untouched.
  Launcher icons and favicons are unchanged.
- **/start artwork:** the 1.0 journey pictures already shipped
  (`src/assets/illustrations/journeys/*.webp`) stay in place.
- **Pictograms:** the in-app suitcase and leash icons stand in, inline before
  each subtitle, in its colour, without a circle.

To finish §1 as briefed: add the zip (or its five files) to the repository;
the swap is limited to those imports in `BrandMark.tsx` and
`pages/onboarding/Start.tsx`.

## What changed

### 1. Brand and `/start`
- `BrandMark` draws the transparent mark directly on the ground (no tile).
- `/start`: beige owner section above a deep-teal sitter section, one smooth
  asymmetric curve, owner copy start / art end, sitter art start / copy end,
  mirrored in Arabic. **Only the round arrow under each copy block navigates**
  (56 px, named by its title); sections, pictures and words are not links.
  Destinations and resume behaviour unchanged. Each picture is capped to the
  room the copy column leaves, so no text or arrow sits on artwork at any width.

### 2. Sitter admission (replaces self-publication)
`src/data/admission.ts`, `quiz.ts`, `quiz-bank.ts`, `identity-specimens.ts`,
`rates.ts`, `eligibility.ts`; screens in `src/pages/sitter/apply/` and the
application dashboard `src/pages/sitter/SitterProfileHome.tsx`.

- **Statuses:** draft → submitted → inReview → correction / approved /
  rejected; withdrawn (from submitted, inReview, correction); suspension is a
  flag on an approved application. Every transition is a pure function with
  its actor, reason, sections and snapshot version in the history.
- **General information, 4 screens:** legal first and last name, date of
  birth (19 or older), Algerian phone (normalised to `+213…`, never verified,
  no SMS), optional email; wilaya required, commune optional; presentation
  with a **required** face photo and a headline ≤ 80 characters, optional bio
  ≤ 600. Public after approval: first name and last-name initial, wilaya /
  commune, photo, headline and bio. **No exact address or GPS point:** a
  sitter's public place is administrative only, and a stored 1.1 precise
  point is dropped on read and on write.
- **Services and rates:** walk 200–1 000 DZD, boarding and home visit
  500–3 000 DZD, whole dinars; an out-of-range value is refused with the
  limit and kept as typed, never clamped. Reference length 10–240 min for
  walks and visits (a guide, not a package). Capabilities accept « never
  encountered » as an answer; housing (separation, secure access), feeding,
  vet access and an emergency plan are required where the services need them.
- **Quiz:** bank `2026.12-v1`, 10 questions per attempt (8 common shuffled +
  2 adapted to services and species, rotated), one at a time with progress,
  review before sending, explanations after. Pass = ≥ 8/10 **and** every
  critical question (emergency, escape, aggression/fear, medication). Free,
  unlimited retries; every attempt kept privately with its bank version.
  Never presented as proof of competence.
- **Identity (simulation):** national ID or driving licence (front and back)
  or passport (photo page), plus a selfie — chosen among fictional SVG
  specimens (clear, blurred, expired; two fictional faces), each watermarked
  « FICTIONAL SPECIMEN ». No file, photo or biometric data is captured.
- **Sending:** three commitments (accuracy, responsible care, privacy read)
  and an optional « publish automatically if approved ». Each send stores a
  versioned snapshot. Withdraw, correct and resend, full history, no promised
  timeframe.
- **After approval:** the sitter activates the profile (unless they allowed
  automatic publication). Critical changes (legal identity, photo, identity
  materials, a new species or service, higher capacity, home, care
  conditions) hide the profile until a new review; the last approved version
  is kept and the change can be undone.

### 3. Demo administration (`/admin`)
`src/pages/admin/`, `src/data/admins.ts`, `admin-session.ts`,
`demo-applications.ts`.
- Separate demo session (`ethala.admin.session`) with two fictional
  administrators (Nadia K., Samir O.); the banner and login say there is no
  authentication or security and the session gives the account no rights.
- Overview counted from this device; applications list with search and
  status / wilaya / service filters; dossier with private facts, identity
  specimens beside the selfie (manual comparison, said so), quiz attempts,
  required items, changes since sending, the public-profile preview and the
  history; a seven-item checklist; approve (every check and a passed quiz),
  request corrections (parts + reason), decline (reason); approved sitters
  with suspend / reinstate (reason; reinstatement only when eligible);
  reported reviews with hide / keep (reason); a session page.
- 14 fictional applicants across every status; the example sitters carry
  approved applications. **Migration:** a record published by itself before
  1.2 becomes a draft application marked « migrated », not discoverable until
  reviewed (storage version 5).

### 4. Reviews
`src/data/reviews.ts`, `review-moderation.ts`, `eligibility.ts`,
`components/request/tracking.tsx`, `components/sitter/ReviewSection.tsx`.
- Only the owner of an accepted, ended, owner-confirmed arrangement (direct
  request or accepted proposal) may review, once; no self-review, duplicate,
  early, cancelled or unrelated review; the reducer enforces the same rule
  as the screen. When review is not possible, the form is replaced by the
  reason.
- Rating 1–5 required, comment ≤ 1 000 optional, author shown as first name +
  initial. A local review appears on the sitter's profile tagged « left on
  this device (demo) » and counts in the derived rating. No sitter replies.
- Readers can report a review; an admin hides or keeps the comment with a
  reason; **the rating always still counts**. Unrated profiles show « New on
  ETHALA », never zero stars.

### 5. Commission — documentation only
Beta: 0 % commission, no fees or payments of any kind; nothing in the
interface changed. Future model in the backend handoff.

## Tests and quality gates (final run)

| Gate | Result |
|---|---|
| `npm run typecheck` (`tsc -b --force`) | 0 errors |
| `npm run lint` | 0 errors, 7 warnings (all pre-existing) |
| `npm run check:locales` | OK (fr / en / ar parity, plurals, key usage) |
| `npm run test:unit` | 231 / 231 |
| `npm run build` | OK (pre-existing > 500 kB chunk warning) |
| `npm run test:e2e` (`e2e/run-all.mjs`) | 18 / 18 lots, 732 / 732 checks |
| `node e2e/audit-layout.mjs` on `start`, `apply`, `admin`, `sitter-profile`, `sitter-about` (320–1440 px × fr/en/ar) | 0 problems except the deliberate watermark crossing the specimen's expiry line |
| `impeccable detect` on every UI file changed in 1.2 | 1 advisory, pre-existing (wordmark size) |
| `nidz-color-guardian` (read-only) | 3 failures and 3 low findings, all fixed (below) |

**New tests.** `tests/unit/ethala-12.test.ts`: rate boundaries, durations,
requirements, quiz scoring and critical rule, identity completeness, every
transition and refusal, snapshots, critical changes, migration, eligibility
and discoverability, review eligibility (each block reason), moderation,
admin session, sitter location coercion. `e2e/lot19-ethala-12.mjs` (63
checks): the full application through the interface (age and phone refusals,
photo survives reload, a 9/10 attempt failing on a critical question, retry,
specimens with keyboard browsing, commitments), the admin flow from a
keyboard login (correction with part and reason → resubmission v2 → approval
refused until every check → approval), activation, the public profile
(« New on ETHALA », no surname, phone or birth date), suspension and
reinstatement, report → hide → rating unchanged, and Arabic RTL with no
overflow.

**Superseded tests**, each marked in place with « Updated / Retired in ETHALA
1.2 » and its reason: lot02 (halves are no longer links), lot04, lot05
(publication groups and « Publish my profile » retired — no
self-publication), lot11 (the application starts on the legal identity),
lot12, lot15, lot16, lot17 (review on another sitter; review on the profile),
lot18 (a sitter's precise point retired — administrative only); unit
`navigation`, `publications`, `persistence`, `care-completion`, `review-17`.

**Colour review fixes:** visible keyboard focus on admin rows (was 1.24:1) and
on the active nav pill (ring offset + room in the scroll strip); terracotta
outline actions keep 4.64:1 on hover (`hover:bg-brand-soft`); withdraw keeps
its terracotta on hover; specimen watermark backing made solid (≥ 5.25:1) and
untracked in Arabic; selected specimens carry a check badge so selection and
focus differ; the `primary-on-deep` comment corrected to 7.6:1.

**Other defects found and fixed while testing:** the required sitter photo
was an object URL dropped on reload (now a device data URL); the photo was
still labelled « optional »; Latin names lost their final period in Arabic
admin screens (now `<bdi>`); lists used a Latin comma in Arabic
(`formatList`); the admin table and dossier overlapped at 768–1024 px (grid
from `lg`, decision panel beside from `xl`); arrow keys closed the specimen
picker; /start artwork under the sitter arrow at 768–900 px.

**Rendered checks.** Phone 390 px and desktop 1280 px, French and Arabic,
reduced motion, for `/welcome`, `/start` (also 768 / 820 / 900 px), the
dashboard, identity, presentation, quiz intro and question, documents,
submission, admin login, overview, applications, dossier, approved sitters,
reported reviews and a profile with reviews. Keyboard: admin login, quiz
radios, specimen picker. Captures were reviewed in the session and not
committed.

## Known limitations

- Everything is local to one browser: the admin area is a demonstration with
  no security, decisions apply only to this device, and nothing is sent.
- Identity checks are simulated with fictional specimens; « demo verified »
  is never shown to owners as verification.
- At 768 px the /start pictures are smaller so they stay clear of the copy.
- The sitter picture carries a faint baked-in shadow on the teal ground; the
  supplied transparent artwork would remove it (see Blocker).
- Below `xl`, the admin decision panel follows the dossier instead of sitting
  beside it.
- `BrandMark tone="light"` would lose the mark on teal; nothing uses it.
