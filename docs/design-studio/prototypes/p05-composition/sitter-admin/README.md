# P05 « Le Fil » — sitter assessment, sitter feed, admin demo

**Status: PROPOSED.** These are isolated HTML prototypes built for the Phase 05 composition proof. They use synthetic fixtures. Nothing here is shipped, approved or wired to `src/`. Every design decision below is a proposal.

The brief was taken from `../BRIEF.md` and the parent's task. No Impeccable interview was held: this is a subagent with no user to ask, so the brief was **inferred from those documents without an interview**.

## How to open

Open the files directly over `file://`. They need no server and make no network request. Add `?lang=ar` for Arabic, which switches the page to `dir="rtl"`.

| Screen | File | URL hooks (for review and captures) |
|---|---|---|
| Sitter assessment (flow screen, sitter space, no main nav) | `assessment.html` | Default: question 3 with a restored draft. `?state=selected`, `review`, `unanswered` (review with a missing answer), `dialog` (lock confirmation), `done` (locked). |
| Sitter Accueil: feed of published requests (sitter space, main nav) | `feed.html` | Default: Mimi selected. `?state=detail` (phone detail view), `sheet` (proposal sheet), `failed` (save refused, input kept), `sent` (proposal added), `withdraw` (withdraw confirmation). |
| Admin demo (neutral paper, no thread) | `admin.html` | Routes: `#overview`, `#applications`, `#dossier/<id>`, `#sitters`, `#reviews`, `#settings`. Dossier ids: `walid-k` (full detail), `rania-d`, `hocine-b`, `imane-s`, `sofiane-a`, `lina-m`, and the eight approved ids (`amina-b` and so on). States on `#dossier/walid-k`: `?state=justify` (accept with a justification that is too short), `reject` (refusal confirmation open), `decided` (after an acceptance). |

Every state is also reachable by using the controls. A state hook only presets the in-memory data, and a reload resets everything: nothing is stored.

### Files

- `sa.css`, `sa.js`: shared primitives and helpers for the three screens. They cover pills, badges, the DemoNotice, SaveFeedback, fields, the native `<dialog>` with a Tab loop and Escape, and the sheet. They also handle `?lang`, the strings, `Intl` dates and DZD amounts, and the busy guard.
- `quiz-applicant.js`: the applicant's ten questions, **without** answers or critical flags. It was generated from `src/data/quiz-bank.ts` (`questionsForAttempt(["boarding","atOwner"],["cat","dog","rabbit"],0)`, bank `2026.12-v1`).
- `quiz-dossier.js`: the attempt of Walid K., as `src/data/demo-applications.ts` builds it (walk, dog; one critical and one non-critical answer wrong). Only the admin dossier loads it.
- `capture.cjs`: the capture script. Run it from the repo root with `NODE_PATH=$(npm root -g) node docs/design-studio/prototypes/p05-composition/sitter-admin/capture.cjs [filter]`.
- `captures/`: 42 PNGs. Each screen has `-1440-fr`, `-390-fr` and `-1440-ar`, plus states and 320 px checks.

## Requirement IDs addressed

| Screen | IDs | How |
|---|---|---|
| `assessment.html` | SIT-002 (= OWN-002), SIT-003, SIT-004, SIT-005 | See the list below. |
| `feed.html` | OWN-008 / DISC-001 (sitter feed part only), SIT-014 (role-specific request surface), plus the 1.7 publication rules | See the list below. |
| `admin.html` | ADM-R01 to ADM-R10. ADM-R11 is the shared system. ADM-R12 is partial: captures and scripted checks only, no project gates. | See the list below. |
| (finding only) | SIT-013 | The French `sitterExperience.intro` says « Laissez vide ce dont vous n'êtes pas sûr », while `admission.capability.required` asks for « oui, non ou jamais rencontré ». The dossier shows « Jamais rencontré » as an honest answer. No screen here edits experience. |

**`assessment.html`**
- SIT-002 (= OWN-002): a flow shell with actions next to the task and no fixed footer. A rules column sits beside the question on desktop.
- SIT-003:
  - a written step count, « Question 3 sur 10 », plus step marks;
  - accessible radios in a fieldset whose legend is the scenario;
  - a stated reason while Continue is disabled;
  - no hint, timer or score.
- SIT-004:
  - a numbered review, where each answer can be edited and you return to that item afterwards;
  - an explicit, cancellable lock dialog with focus trap, Escape and focus restored. Its confirm is teal.
- SIT-005: a locked « Évaluation validée » state with no grade, the « not a certification » copy, the actual next step (identity) and a full-weight DemoNotice.

**`feed.html`**
- OWN-008 / DISC-001, sitter feed part only: a desktop list plus a persistent detail pane. The selection is an ink outline with `aria-pressed` and a tick. On a phone it is the list, then a detail view with a back control.
- Each row shows:
  - the animal;
  - the service and dates;
  - the commune and wilaya;
  - compatibility, as « Correspond à votre profil » or « À confirmer ».
- No hard mismatch is shown, and a note says so.
- Proposal sheet: a message, a SaveFeedback (success, and a refusal that keeps the input), and a DemoNotice.
- Withdrawing goes through a confirmation, and the withdraw pill is terracotta.
- The screen explains « one acceptance per request », « a changed request makes waiting proposals Obsolète » (with one sample proposal in that state) and « an acceptance is not a booking or a payment ».

**`admin.html`**
- ADM-R01: a 232 px sidebar (a scrolling nav row on a phone), the demo identity and the exit.
- ADM-R02: the workload (« À examiner », « En cours d'examen ») is set apart from a compact ledger of other statuses and from « Dernières décisions ». Every count is computed from the fixture rows shown.
- ADM-R03: status chips with counts, search, a wilaya filter, a live « Candidatures affichées » count, clear, an empty state, a real table with headers, and labelled cards on a phone.
- ADM-R04: the list shows a qualitative summary only (« Aucune erreur critique » / « 1 erreur critique »). The score appears only inside the dossier, after the critical-mistake summary and the « no pass mark » note.
- ADM-R05: a sticky section index whose active part has an ink outline and `aria-current`. The decision rail is sticky on desktop and in the flow on a phone.
- ADM-R06:
  - private details are separate from everything else;
  - every specimen is labelled « Spécimen fictif — aucun document réel »;
  - the manual comparison note is shown;
  - the expiry overlap is fixed (see below).
- ADM-R07: decision actions, as follows.
  - Prerequisites are stated.
  - Reason minimums are stated (3 characters, and 15 for a justification).
  - Errors are inline and focus moves to them.
  - A confirmation dialog repeats the consequence and the reason.
  - A busy guard blocks a second activation.
  - After a decision, the status, history and counts update and the form is removed.
  - Only `TRANSITIONS` from `src/data/admission.ts` are offered: start review from submitted; accept, request corrections or refuse from in review.
- ADM-R08: suspend and reinstate, each behind a confirmation that requires a stated reason. Visibility is shown as a word.
- ADM-R09: the reported-reviews view is an honest empty state that uses the app's wording.
- ADM-R10: the session view, the exit and the fictional-identity sign-in, with no security claimed.

## Decisions taken (all PROPOSED)

**Assessment**
1. The step count is written text and is the `aria-live` source. The marks beside it are decorative (`aria-hidden`).
2. The rules live in a sticky side column on desktop and above the question on a phone, so the one-attempt rule is visible before the lock.
3. The lock confirm is a teal « Oui, valider ». The cancel button, « Pas encore », gets the initial focus.

**Feed**
4. The detail pane holds the proposal action, the sitter's declared rate (for information only, with « no payment » next to it) and the three rules: one acceptance, Obsolète, not a booking.
5. The feed DemoNotice spans the full width above the list. If it sat inside the list, its ink frame would look like a selected row.
6. On a phone, no row is selected until one has been opened.

**Admin**
7. The checklist is its own dossier section. The decision rail repeats its status (« Vérifications cochées : n sur 7 ») with a link to it, so the rail stays short enough to be sticky.
8. The assessment answers come wrong first, with critical ones first among them. Correct answers sit in a closed `<details>`.
9. Every consequential admin action goes through one confirmation dialog. The commit is teal for accept and corrections, and filled terracotta for refuse and suspend.
10. Specimen expiry: the date moved into the card's header strip, out of the stamp band. It is also stated in the HTML caption and in the SVG `aria-label`, formatted (« 30 sept. 2031 ») instead of ISO.
11. Sidebar selection is an ink outline with `aria-current`. The admin uses no tick, thread or knot.

## Baseline findings (not fixed in `src/`; reported for the parent)

**Copy**
- `care.atOwner` (« Garde à mon domicile ») is in the owner's voice but would be shown to sitters. The feed uses the composed « Garde au domicile du propriétaire ».
- The sitter copy for `compat … kindFreeText` attributes the hand-typed breed to the owner (« Race écrite par le propriétaire »). In this case the sitter typed it. The feed uses the composed `c.kindUnsure`.
- The admin dossier labels the applicant's answer « Votre réponse : » (`admission.quiz.yourAnswer`, applicant voice). This prototype uses « Réponse du candidat : ».
- `status.outdated` reads « Demande modifiée ». The brief's « Obsolète » is composed.
- `admin.dossier.criticalCount_many` in French reads « {{count}} d'erreurs critiques », which is ungrammatical.
- `feed.demoBody` contains « disponible » (in the negative). The task forbids that word, so a variant without it was composed. The Arabic original says « متاح » too.

**Rules and display**
- The reason minimum (`reasonOk`, 3 characters) is never stated in the app. `JUSTIFICATION_MIN` (15) is stated only once the error appears. Both are stated up front here.
- `Specimen.tsx` draws « Expire le … » at x136/y132, under the rotated stamp band, and prints the date in ISO format.
- SIT-013: the French experience intro says « Laissez vide » while the capability answers are required.

**Detector**
- The detector flags `cream-palette` on the admin ground `#F5F3EF`. That is the approved neutral-paper token in `../shared/system.css`, not a choice made here.
- It also reports that Readex Pro is not declared in `DESIGN.md`. That is a `DESIGN.md` gap.

## Composed strings (`data-composed`; not in `src/locales`)

French is shown; the Arabic equivalents are in each file.

**`assessment.html`**
- `c.rulesTitle` « Comment se passe l'évaluation »
- `c.chooseToContinue` « Choisissez une réponse pour continuer. »
- `c.lockTitle` « Valider et verrouiller vos réponses ? »
- `c.nextStep` « Étape suivante : »
- `c.saving` « Enregistrement… »
- `c.draftAnswers` « Réponses déjà données : {{n}} sur {{total}}. »
- `c.demo` « Prototype : vos réponses restent dans ce navigateur, et aucune équipe réelle ne les lira. »

**`feed.html`**
- `c.brandHome` « ETHALA — Accueil »
- `c.feedDemoBody` « Exemples, plus vos propres demandes publiées sur cet appareil. Une demande compatible ne dit rien de votre emploi du temps aux dates demandées. »
- `c.careAtOwner` « Garde au domicile du propriétaire »
- `c.outdated` « Obsolète »
- `c.kindUnsure` « Vous avez écrit vous-même certaines races : ETHALA ne peut pas dire si celle-ci en fait partie. À confirmer avec le propriétaire. »
- `c.hiddenMismatch` « Les demandes pour des animaux que vous n'acceptez pas ne sont pas affichées ici. »
- `c.howOne` « Une seule proposition est acceptée par demande : les autres sont alors marquées « Non retenue ». »
- `c.howOutdated` « Si le propriétaire modifie la garde ou les dates, les propositions en attente deviennent « Obsolète » : il faut en refaire une. »
- `c.howNotBooking` « Une acceptation est un accord pour organiser une garde, pas une réservation ni un paiement. »
- `c.sentAgo` « Envoyée le {{date}} »
- `c.yourMessage` « Votre message : »
- `c.msgNoisette` (a sample message)
- `c.saving`
- The sitter persona is composed too: Hydra, Alger; cats, rabbits, some dog breeds plus one typed by hand; 1 000 DA per night and 700 DA per visit.

**`admin.html`**

*Labels and headings*
- `c.legalName` « Nom et prénom »
- `c.birth` « Date de naissance »
- `c.phone` « Téléphone »
- `c.colName` « Nom »
- `c.colSubmitted` « Envoyée le »
- `c.submittedOn` « Envoyée le {{date}} »
- `c.history` « Historique »
- `c.dossierIndex` « Parties du dossier »
- `c.workload` « À traiter »
- `c.elsewhere` « Les autres candidatures »
- `c.rejectedPl` « Refusées »
- `c.withdrawnPl` « Retirées »
- `c.nothingWaiting` « Rien en attente. »

*Specimens and assessment*
- `c.specimen` « Spécimen fictif — aucun document réel »
- `c.applicantAnswer` « Réponse du candidat : »
- `c.wrongAnswers` « Réponses incorrectes ({{n}}) »
- `c.rightAnswers` « Réponses correctes ({{n}}) »
- `c.version` « questions version {{v}} »

*Decisions*
- `c.minChars` « {{n}} caractères minimum » (AR also has `c.minChars_many`)
- `c.checksDone` « {{n}} sur {{total}} cochées »
- `c.checksPrereq` « Vérifications cochées : {{n}} sur {{total}}. »
- `c.toChecks` « Aller aux vérifications »
- `c.chooseDecision` « Choisissez une décision »
- Dialog titles:
  - `c.confirmApprove` « Accepter la candidature de {{name}} ? »
  - `c.confirmCorrection` « Demander des corrections à {{name}} ? »
  - `c.confirmReject` « Refuser la candidature de {{name}} ? »
  - `c.confirmSuspend` « Suspendre le profil de {{name}} ? »
  - `c.confirmReinstate` « Rétablir le profil de {{name}} ? »
- `c.decided` « Décision enregistrée sur cet appareil. »
- `c.saving`
- `c.by` « par {{name}} »

*Profile and session*
- `c.services` « Services proposés »
- `c.species` « Animaux acceptés »
- `c.limits` « Limites déclarées »
- `c.walks` « {{n}} (30 min chacune) »
- `c.profileVis` « Profil : {{v}} »
- `c.signedOut` « Session admin fermée sur cet appareil. »

*Prototype-only text*
- `c.notDetailed`, `c.notesOnly`: « Ce prototype ne détaille… que pour le dossier de Walid Kaci »
- Sample texts: `c.demoReason.reject`, `c.demoJustify`, `c.demoJustifyFull`

**Data formatting choices, not strings**
- the phone grouping « +213 6 19 99 11 02 »;
- the formatted expiry dates;
- the Arabic emergency plan and limit text, which are taken from `demo-sitters.ts` (karim-b).

## Self-review (captures, two fix rounds)

**Round 1**

*Assessment*
- An orphaned « : » at the start of a line: French strings now get a narrow no-break space.
- The done view had a duplicate back pill.
- The draft link was indented.
- The prototype tag sat over the logo on a phone.

*Feed*
- The DemoNotice inside the list looked like a selected row. It moved above the grid.
- On a phone a row was preselected.
- Latin names broke inside Arabic sentences (« .Samir K »). They are now isolated with FSI/PDI.

*Admin*
- 513 px of horizontal overflow on a phone, from `auto` grid tracks. Fixed with `minmax(0, 1fr)` and `min-width: 0`.
- The table header overflowed at 320 px.
- Down chevrons were used as "open" arrows.
- The sign-out link wrapped awkwardly.
- The decision feedback appeared above the rail heading.
- The refusal dialog's « × » icon read as a close button.

**Round 2**
- Status chips stacked one per line on a phone. They now scroll sideways.
- An `sr-only` count escaped the nav's scroll row and caused 21 px of overflow at 320 px.
- The phone nav row did not show the current tab. It now scrolls to it and fades only while more remains.

The final run of `capture.cjs` reports **no horizontal overflow and no console error or warning** on any of the 42 shots, including 320 px.

**Scripted checks** (a throwaway Playwright script, not kept)

*Admin*
- The filters combine and clear.
- The keyboard opens a dossier.
- Accept is refused without all checks, then without a 15-character justification.
- Escape cancels a decision.
- A confirmed accept updates the status, the history (no duplicate on a double click) and the nav count from 3 to 2.
- Suspend requires a reason.
- The suspended count reaches the overview.
- « Commencer l'examen » works.
- A correction requires a section, shows the reassessment note, and refuses a reason under 3 characters.
- Sign-out and sign-in work.

*Feed*
- Propose, sent feedback, the pending row, then withdraw.

*Assessment*
- The step count is present.

All passed. One expectation in the script was wrong and is not a defect: the list had 9 sitters after an in-page approval, which is correct behaviour.

## Defects and limits left

- The admin dossier is fully detailed only for Walid K. The others show identity, assessment summary, history and decision rail, plus a stated « not detailed in this prototype » note.
- The proposal rate in the feed is the sitter's declared rate, shown for information. Whether the 1.3 rules even show a rate at proposal time is a parent decision.
- The suspend list shows eight filled terracotta pills, per the binding rule. That is visually loud. An alternative would be to move suspend into each dossier.
- On a phone the fixed prototype tag can overlap the last control in a viewport-only capture.
- The quiz bank's French text uses plain spaces before « ? » and « : », so those can still wrap. That is source data.
- The specimen selfie is square, so captions in the specimen grid are not aligned.
- State lives in memory only. A reload resets it, unlike the app's transactional `commit`.
- Admin motion is limited to dialog fades and hover colour. The 120–240 ms rule and `prefers-reduced-motion` are honoured but were not captured with reduced motion.

## NOT tested

- Screen readers (NVDA, VoiceOver, TalkBack): no assistive-technology pass was made, only DOM semantics and focus order by script.
- Safari and Firefox: only Playwright Chromium was used.
- Touch and real devices: no touch, gesture or on-screen-keyboard behaviour was tested, and nothing was tested at 200 % zoom.
- English: no English strings were added. The three screens offer FR and AR only.
- Reduced-motion rendering, forced colours and high contrast were not captured.
- The project quality gates (`npm run lint`, `typecheck`, `check:locales`, e2e) were not run. Nothing in `src/` changed.
