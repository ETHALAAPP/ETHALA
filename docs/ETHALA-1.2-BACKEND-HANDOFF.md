# ETHALA 1.2 — backend handoff for the next release

What the local prototype does today, and what a real deployment must own.
Read with `docs/NIDZ-1.3-BACKEND-HANDOFF.md` (repository endpoints) and
`docs/MAP-AND-LOCATION.md` (location privacy). Nothing here is implemented.

## Boundaries already in place

The prototype keeps every rule a server must re-enforce in pure, tested
functions, so each one becomes a server check rather than a rewrite:

| Concern | Local module (today) | Becomes |
|---|---|---|
| Admission lifecycle | `data/admission.ts` (`TRANSITIONS`, `applySitterDecision`, `applyAdminDecision`, `makeSnapshot`, `criticalChanges`) | application service; transitions authorised by actor and status |
| Requirements and rates | `admission.ts` `applicationRequirements`, `data/rates.ts` | validation on submit and on every profile write |
| Quiz | `data/quiz.ts`, `quiz-bank.ts` (`QUIZ_BANK_VERSION`) | server-drawn questions, server-side scoring; answers never sent to the client before submission |
| Discoverability | `data/eligibility.ts` (`sitterDiscoverable`, `sitterAcceptsNewRequests`, `sitterMaySendProposals`) | search, profile, request and proposal endpoints |
| Reviews | `eligibility.ts` `reviewEligibility`, `data/reviews.ts`, `review-moderation.ts` | review endpoint bound to the authenticated owner of the arrangement |
| Reads | `data/repository.ts` | HTTP client |
| Persistence | `state/demo/store.ts` (`nidz.demo`, version 5, validated per slice) | database; the local store becomes a cache |
| Admin session | `data/admin-session.ts` (`ethala.admin.session`) | real admin accounts (below) |

The client must keep showing what the server decides; it must never be the
only place a rule lives.

## Deployment and accounts

- Real web deployment over HTTPS with a managed database and private object
  storage; environments separated (development, staging, production).
- Shared user accounts: one account, owner and sitter spaces
  (`capabilities` + `activeWorkspace`), real sign-in (the Google / Apple /
  SMS steps are prototypes today), session expiry and device sign-out.
- **Individual admin accounts** — never shared — with mandatory multi-factor
  authentication, server-side authorisation per action (review, decide,
  suspend, moderate), least privilege, and no admin right derived from a user
  account.

## Data and documents

- Applications, snapshots (immutable once sent), history events, quiz
  attempts, moderation records and suspensions as separate tables, each event
  with actor, time, reason and snapshot version (the shape of
  `ApplicationEvent` today).
- **Identity document and selfie:** private storage, encrypted at rest,
  short-lived signed URLs, access limited to reviewers handling that
  application, and **every access logged**. Never served with the public
  profile; the public photo is a separate object.
- Retention and deletion: a documented period for identity material after a
  decision (shorter for refusals and withdrawals), deletion on account
  closure except records the law requires, and deletion of derived copies.
- **Algerian legal checks before launch:** personal-data law (loi 18-07 and
  its authority's requirements for processing and storing identity data and
  biometric-like images), the conditions for collecting national ID data,
  age rules, consumer and e-commerce obligations, and any activity
  registration a paid pet-sitting service requires. To be confirmed with
  counsel; this prototype assumes none of them.

## Server-side rules (must not trust the client)

- Eligibility and visibility: approved, activated, not suspended, not hidden,
  essentials complete, rates within limits, no critical change waiting.
- Rates: 200–1 000 DZD (walk), 500–3 000 DZD (boarding, home visit), whole
  dinars, reference length 10–240 min — validated on every write.
- Quiz: questions drawn and scored on the server; attempts stored privately
  with the bank version. *Superseded in ETHALA 1.3: no pass mark — see
  [ETHALA-1.3-BACKEND-HANDOFF.md](ETHALA-1.3-BACKEND-HANDOFF.md).*
- Reviews: only the authenticated owner of an accepted, ended,
  owner-confirmed arrangement, once per arrangement; no self-review; rating
  1–5, comment ≤ 1 000; moderation hides a comment, never alters a rating.
- Admin decisions: approve only with the checklist complete and a passed quiz
  (*1.3: an assessed attempt, and a justification after a critical mistake*);
  corrections and refusals require a reason; reinstatement only when eligible.
- Location: a sitter's public place is the wilaya and optional commune; no
  precise point is stored or served.

## Audit trail, notifications, support

- Append-only audit log for every admin action, every access to identity
  material, every status change and every moderation decision.
- Notifications (email / SMS / in-app, per user preference) for: application
  received, correction requested, decision, suspension and reinstatement,
  review reported and decided. No timeframe promised to applicants.
- Support channel, user reports (profiles, reviews, messages), an incident
  process (lost animal, injury, emergency during care) with escalation and
  records, and a documented appeal path for refusals and suspensions.

## Commission

**Beta (now):** 0 % ETHALA commission. No sign-up fee, mandatory
subscription, accrued debt, retroactive fee or payment integration. Sitters
keep 100 % of the agreed service price (before their own expenses). The
interface must not imply that any payment was processed.

**After the beta — design study only, nothing decided:**

- A prospective fee, announced in advance, calculated on the **agreed price**
  of **completed, eligible** care (owner-confirmed, not cancelled, not
  disputed). Never applied retroactively to care agreed before it took
  effect.
- A cumulative balance per sitter, a configurable payment threshold and
  deadlines, reminders before any consequence.
- Payment confirmed and reconciled before a balance is cleared; receipts and
  legally required records kept.
- Persistent arrears: first suspension of new activity (no new requests or
  proposals), then an **admin-reviewed** deactivation — never an automatic
  full account deletion. Arrangements already agreed, dispute rights and
  required records are preserved.
- Payment methods to study before choosing (availability for individuals,
  merchant requirements, fees, settlement times, reconciliation API):
  BaridiMob / BaridPay, Edahabia and CIB card acquiring through a licensed
  provider, PayPal (availability in Algeria for this use), bank transfer.
  **No API, rate, threshold or deadline is assumed here**; each must come from
  the provider's current terms and legal review.
- No financial interface or backend is to be built until the model, the
  provider and the legal basis are decided.
