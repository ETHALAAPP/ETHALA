# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.


## Release ETHALA 1.3 — completed

The brief [docs/ETHALA-1.3-IMPLEMENTATION-PROMPT.md](docs/ETHALA-1.3-IMPLEMENTATION-PROMPT.md) is **implemented and committed on `ETHALA-1.3`** (outcome: [docs/ETHALA-1.3-PROGRESS.md](docs/ETHALA-1.3-PROGRESS.md)). Do not implement it again: « start » or « begin » on this branch no longer means re-running it. It superseded the conflicting ETHALA 1.2 admission and activation rules only; the rules it set are summarised in « ETHALA 1.3 — sitter admission » below.

## UI tasks — mandatory startup order (ETHALA 1.7)

For an actionable UI design, redesign or polish request, invoke `impeccable` with the concrete task/target first, then `emil-design-eng` with that same target before substantial UI implementation. For a narrow interaction-only task, Emil may lead. Inspect only the relevant screens, references and dependencies unless a real regression risk warrants more. Use the applicable Impeccable playbook and real rendered checks; report blockers honestly. The latest explicit user brief determines the visual direction; preserve mandatory product safeguards.

## Claude Code — skill routing for web-first and premium design

Project skills are installed in `.claude/skills/<name>/SKILL.md`. Invoke the corresponding skill (e.g. `/frontend-design`) when relevant; if invocation is unavailable, read the skill file and follow its workflow. The seven functional skills also have a Codex copy under `.agents/skills/`; do not load both copies in a Claude session.

For substantial UI/UX work, keep **Impeccable** as primary design lead and **emil-design-eng** as interaction specialist, as described above. Use the following complementary skills by scope, not as competing design authorities:
- `frontend-design`: distinctive art direction, layout, type, and design critique. For major redesigns, develop and compare coherent directions before implementing; obey explicit user approval boundaries.
- `ui-ux-pro-max`: research patterns, generate design-system proposals and check accessibility; use its local Python search selectively, and do not automatically override ETHALA's approved brand anchors or install a different UI framework.
- `web-design-guidelines`: audit affected routes/components for desktop, mobile, keyboard, responsive behavior and accessibility using the bundled reference. If asked for a whole-app audit, discover the relevant screens/files without asking the user for a file pattern.
- `vercel-react-best-practices`: diagnose measured rendering, bundle and interaction bottlenecks. ETHALA is React 18 + Vite, not Next.js; apply compatible client-side rules only, do not adopt React 19/Next.js APIs or switch stacks without authorization.

For nontrivial functional changes, use `brainstorming`, `deliver-edge-cases`, `deliver-acceptance-criteria` and `writing-plans` as appropriate; combine planning outputs, avoid redundant approval requests, and keep the user's established product decisions. Use `test-driven-development` for logic changes, `playwright` for real browser checks and `verification-before-completion` before reporting success. For browser validation use the existing e2e harness or the project-local Playwright CLI wrapper as appropriate. Do not run both unnecessarily. Use synthetic accounts and fixtures, never real identity documents.

For a web-first overhaul, audit the full application before changes, then prioritize reproducible defects and compare before/after screenshots at representative viewport widths, in supported locales including RTL. Preserve mobile functionality and product safeguards. Measure performance when possible; report untested browser environments and missing evidence honestly. Do not use every skill on every minor change; load only relevant rules and references. See `docs/CLAUDE-SKILLS.md` for sources and prerequisites.

## ETHALA 1.5 — hybrid design agency routing

The parent Claude session is the only implementation owner and coordinates the installed Impeccable/Emil skill workflows. Use the specialists below for scoped handoffs, not competing design authorities or automatic parallel scans of the entire repository.

- Major redesign: invoke Impeccable as required, brief `ethala-creative-director` for the direction round and `ethala-web-ux-architect` for the actual web journeys. Reconcile these proposals into Impeccable's existing direction/comp contracts; preserve its real approval gates. Obtain the user's choice of artistic direction before an explicitly requested concept-led overhaul.
- When a direction is selected, invoke `ethala-visual-identity-designer` for original imagery/shape/asset specifications and `ethala-motion-designer` for a signature motion plan, if these are materially needed. Use the official asset producer for raster production and the parent/Emil for implementation. Keep expressive marketing motion distinct from fast marketplace tasks.
- `ethala-web-qa-auditor` captures reproducible desktop/mobile browser and performance evidence before/after changes, including accessibility, RTL and motion as applicable. Pass the exact required evidence packets to the official finish and motion reviewers; missing evidence is not a pass.
- `nidz-color-guardian` (stable ID, expanded brand review) checks approved identity, semantic colors and contrast. `code-reviewer` reviews material diffs and relevant quality-gate evidence. Neither competes with the creative direction. Use the official documenter for durable shipped design rules; manual edit applier only for its live-edit protocol.
- Avoid dispatching all agents for small tasks; assign explicit inputs, output paths and narrow scopes. Consolidate acceptance criteria and edge cases, reuse captures/check results, and parallelize only independent read-only work. Parent resolves conflicts, fixes source, and verifies. Do not let agent narratives substitute for actual evidence.

See `docs/ETHALA-1.5-DESIGN-AGENCY.md` for role boundaries, sources and workflow. This routing prepares the next release; it does not implement its redesign or authorize an unrequested brand change.

## ETHALA 1.5 — Design Studio operational protocol

For any ETHALA 1.5 design, visual refinement or UX implementation, read [MASTER-GUIDELINES.md](docs/design-studio/MASTER-GUIDELINES.md) before substantive work (after the mandatory skill startup where applicable). It indexes the six user-approved reference categories under `docs/design-studio/references/`; assign each specialist only the relevant category GUIDELINES.md files. Extract principles, not third-party assets, exact layouts, colors or styles. Preserve ETHALA's approved identity and product safeguards. These references do not constitute final concept approval; retain the existing Impeccable approval gates, preflight and real validation requirements. Do not claim linked visual references were inspected unless actually accessed.


Before the first major design session, run the capability preflight in `docs/design-studio/PREFLIGHT.md` and report actual PASS/BLOCKED/NOT TESTED results. No automatic installation, credential access or broad permission escalation. Web research is optional if the parent supplies visual references; actual image production requires an available authorized capability. A missing browser or image tool must be disclosed, not simulated.

Use `docs/design-studio/README.md` as the index for shared memory, `QUALITY-STANDARDS.md` for test goals and gates, and the agency workflow document for agent routing. Creative specialists may create explicitly assigned, standalone prototypes under `docs/design-studio/prototypes/<task-id>/` only; the parent remains sole application implementation owner. These are behavioral scope instructions, not a security sandbox. Maintain ordinary Claude permission controls. Use read-only agents for independent review.

Run the role-specific acceptance exercises in `AGENT-TRIALS.md` before investing in a full overhaul. Integrate only after concept selection and the appropriate Impeccable approval gates. Capture and critique, fix material findings, and retest in bounded rounds; escalate missing evidence or unresolved blockers rather than repeating the same work indefinitely. Keep proposed, approved and shipped design decisions distinct. Do not claim a perfect score or backend readiness from configuration alone.

## Commands

```sh
npm i              # install dependencies (Node.js + npm required)
npm run dev        # start Vite dev server on http://localhost:8080
npm run build      # production build
npm run build:dev  # build in development mode
npm run preview    # preview the production build locally
npm run lint       # run ESLint over the repo
npm run typecheck  # tsc -b --force — see the warning below
npm run check:locales  # three-locale parity, plural completeness, key usage
npm run check:palette  # only the 27 colours of Color Palette 2.0 and the 25 of the dark theme in src/
npm run check:icons    # the 93 mapped icon usages, each path identical to the supplied pack
npm run test:unit  # domain unit tests (node:test via Vite's loader) — tests/unit/
npm run test:e2e   # Playwright browser checks per Audit 1.3 lot — needs a dev server on :8080
node e2e/audit-layout.mjs [filter] [--langs=fr] [--widths=320,390]  # overflow / overlap / truncation sweep, every screen 320px→1440px × fr/en/ar
```

**`npx tsc --noEmit` type-checks NOTHING in this repo, and never has.** `tsconfig.json` is a solution file: `"files": []` plus project references. Without `-b`, `tsc` compiles the empty file list and exits 0 — so it reports success on a codebase with real type errors in it. Audit 1.2 found this the hard way: it was silently passing while `fields.tsx` referenced a `Select` component whose import had been removed, which would have crashed a live screen. Use **`npm run typecheck`** (`tsc -b --force`). `--force` matters too, because `tsc -b` caches and will skip a project it believes is unchanged.

There is **no test framework dependency**. Audit 1.3 added two harnesses that need none: `npm run test:unit` runs `tests/unit/*.test.ts` with Node's built-in `node:test`, loaded through Vite so the `@/` alias and TypeScript resolve; `npm run test:e2e` drives the real app with the pre-installed Playwright (`e2e/`, one file per lot; start `npx vite --host 127.0.0.1 --port 8080` first). There is still no `npm test`.

**Run `npm run check:locales` after touching any user-facing copy.** Nothing else in the toolchain can see inside `src/locales/*.json`, so a missing string reaches the browser as a raw key in whichever language nobody opened. It checks three-locale parity, that every `t()` literal resolves, and that plural families are complete for each locale — i18next does **not** fall back from a missing `_one` to `_other`, it prints the key. French needs `_many` as well as `_one`/`_other`; Arabic needs all six categories.

## ETHALA 1.7 — design skill routing and autonomy (active)

For any UI design or refinement, use **Impeccable** as the primary design lead (visual direction, UX, layout, typography, components and final craft) and **emil-design-eng** as the primary interaction specialist (feedback, motion, gestures, timing and polish). Load both for substantial UI work; for a narrow task, use the relevant lead and consult the other only when its domain is affected. Neither is a fallback to narrower skills. The user's explicit brief determines whether to refine or redesign.

- **Authority:** follow the latest explicit user brief within scope. Product truth, accessibility, privacy, safety and i18n/RTL remain mandatory. Preserve existing functional journeys and the ETHALA name/logo and teal/terracotta anchors unless the user explicitly authorizes a product or brand change within the mandatory safeguards. `PRODUCT.md` owns product truth; this routing owns the design workflow. `DESIGN.md`, the existing CSS and older visual rules describe the baseline, not a veto on an authorized redesign.
- **Autonomy:** a request to implement or redesign authorizes scoped aesthetic decisions (layout, type, spacing, shapes, surfaces, artwork and purposeful motion) without a separate approval for every choice. Ask only for an unresolved product/brand-anchor change, expansion of scope, irreversible action, paid dependency, or when the user asks for approval before implementation. Honor supplied mockups and explicit constraints. For a comp-led Impeccable workflow, honor its real approval gates; use an appropriate code-led workflow for autonomous work rather than inventing approval. Do not claim a proposed choice was user-approved.
- **Secondary skills:** `animate`, `choreograph`, `gestures`, `mobile-native` and `break-ui` are scoped support, not competing design authorities. Load only when needed. Do not install new skills or dependencies merely because a skill suggests them; use existing project capabilities first.
- **Reviews:** Impeccable's agents remain part of its workflow. Brand guardian (stable ID nidz-color-guardian) is a read-only reviewer of approved identity, semantic color and measurable contrast; code reviewer checks technical correctness. They may flag evidenced violations but must not veto scoped aesthetic decisions merely for differing from the existing UI or personal preference. Resolve substantive findings before shipping; do not treat missing captures as successful reviews. Avoid duplicate reviews of the same concern.
- **Finish:** implement scoped changes, document deliberate design-system changes, check real rendered screens and interactions (mobile/desktop, relevant locales/RTL and reduced motion), and run the existing relevant quality gates. State missing evidence explicitly. No paid tools if a free equivalent suffices.

## ETHALA design rules — v1.4 baseline

**Project context:** after starting the primary skill workflow, consult `PRODUCT.md` for product truth, `DESIGN.md` for the implemented visual baseline, and this file for workflow. The latest explicit user brief governs authorized design changes.

**Preserve:** ETHALA's logo/name, the approved brand anchors (implemented since ETHALA 1.0: primary `#0B4B46` and terracotta `#A84F32`, with the owner/sitter grounds below; update when explicitly authorized), real marketplace journeys, accessibility, privacy, safety, trust provenance, i18n (fr/en/ar) and RTL. Never imply an unimplemented feature (verification, payment, insurance, booking, availability, reviews or real messaging) is functional.

**Visual redesign is explicitly authorized:** old layouts, rigid radius scales, mandatory Inter, card prohibitions, the all-white visual composition and other historical aesthetic prescriptions are **not binding for ETHALA 1.4**. The current styles in `src/index.css` and `DESIGN.md` describe what exists, not what must be preserved. The approved direction includes **pill-shaped action buttons** and an appealing, contemporary, warm, mobile-first experience. Use Impeccable / Emil skills and the HaHo Figma reference when genuinely accessible; do not copy template assets without rights.

**Process:** follow the 1.7 autonomy rules above; develop a coherent visual system, update tokens/components and screens in scoped, validated steps, and seek approval only at the stated boundaries. Preserve functional behavior and measure accessibility; do not claim visual tests without screenshots/testing. Use `nidz-color-guardian` for read-only evidence-based review when changing color roles; it must follow the latest explicitly approved palette and cannot veto aesthetic changes for differing from a historical baseline. New visual decisions should be documented rather than silently contradicting the old references.

## Audit 1.2 (branch `nidz-1.2`)

Work in progress on `nidz-1.2`, branched from `nidz-1.1` @ `5fefa94`. `main` and `nidz-1.1` are read-only for its duration, along with the existing safety stash.

- `docs/Audit 1.2.md` — the binding requirements, section-numbered against the brief.
- `docs/NIDZ-1.2-IMPLEMENTATION-PLAN.md` — verified git baseline, quality-gate and bundle numbers to regress against, repository/agent/skill inventory, the design decisions taken, and the group-by-group outcome table.
- `docs/NIDZ-1.2-REGRESSION-CHECKLIST.md` — every deception Audit 1.1 removed, with the mechanism that keeps it removed. Audit 1.2 may replace any 1.1 implementation; it may not reintroduce anything on that list.

Direction: one account with **owner and sitter workspaces** (capabilities plus an `activeWorkspace`, never a mutually exclusive `role`), multi-pet ownership across dog/cat/bird, verified Algerian geography, an explainable deterministic ranking, and a trust-provenance model (`declared` / `verified` / `community` / `platform`) carried in the data rather than only in labels.

## Audit 1.3 (branch `nidz-1.3`)

`docs/Audit 1.3.md` — eleven lots (P0: request context, entry screen, matching, navigation, sitter publication; P1: profile, clarification, forms, a11y/mobile, cleanup; QA). Key outcomes to respect:

- **The request URL is the source of truth** for a request in preparation: `/owner/request/:sitterId?care&from&to&zone&pet` (`src/data/request-draft.ts`). Detours (sign-in, account, add/edit an animal) carry it as `next` and return to the same sitter.
- **Dog size is a hard matching constraint**; an unknown size excludes nobody and is never a match. Default result order is the owner's commune then alphabetical; price order is an explicit option, only with a service chosen.
- **One account, two spaces** (superseded by 1.6 below for the bars and for Compte/Paramètres).
- **Publication** is `canPublish` (`src/data/sitter-sections.ts`): "Pour publier" vs "Enrichir mon profil", home required only for boarding.
- **Clarification** before a decision is a local thread on the request (`src/data/clarification.ts`) — never a delivered message.
- **All sitter/request/review reads go through `src/data/repository.ts`**; see `docs/NIDZ-1.3-BACKEND-HANDOFF.md` for the endpoint each becomes.

## ETHALA 1.6 — navigation (branch `nidz-1.6`)

`docs/NIDZ-1.6-NAVIGATION.md` records the refactoring of the 1.5 navigation audit (NAV-01…05 fixed, e2e `lot15`). What to respect:

- **Bars** (superseded by 1.7 below — same four tabs in both spaces; the wordmark follows Accueil): owner Accueil · Demandes · Messages · Compte; sitter Demandes · Mon profil · Messages · Compte, drawn as soon as a sitter profile exists (draft included). One list for phone and desktop: `components/layout/workspace-nav.ts`; a tab's `owns` patterns keep it current on the screens under it (results and `/sitters/:id` under Accueil; `/owner/pets`, `/settings`, `/help`, `/policies` under Compte).
- **Compte is `/account`** (identity, Mes animaux on the owner side, the two spaces, public profile when visible, help and safety). **Paramètres is `/settings`** behind the gear at Compte's top-right and on every flow step (language, security and privacy, the reset, the separated test tools).
- **Every "where does this go?" decision is in `src/data/navigation.ts`** and nowhere else: `workspaceHome` (logo, `/`, the space switch — never a hard-coded sitter root), `sitterResumePath`, `sitterVisibility` (`none`/`draft`/`listed`/`hidden` — the search's own rule; never read `sitter.published` alone to say a profile is public), `navBadge`, `messagesPath` (the Messages view lives in `?tab=`), `requestSentPath` (the canonical confirmation address).
- Starting a sitter profile still does not change the active space; switching does (`useSwitchWorkspace`).

## ETHALA 1.7 — navigation, functionality and UX (branch `nidz-1.7`)

`docs/NIDZ-1.7-NAVIGATION.md` records the decisions, the data model, the migrations, the review findings and the results. What to respect:

- **Session.** `/welcome` without a session; an account is opened only through `/register` (Google, Apple, phone — prototypes: nothing is contacted, the code step accepts any six digits and says no SMS was sent; `/auth` and `/owner/account` without an account forward there with `next`). `state.signedIn` is a local session, never authentication. **`SessionGate` (around every route) sends a signed-out device to `/login?next=`** for any address not in `PUBLIC_PATHS` (`src/data/navigation.ts`, an allow-list: a new route is private by default). Editing the account never signs a device back in.
- **Animals** come from one catalogue: `src/data/animal-catalogue.ts` (13 categories + « Autre », classification, services) and `animal-kinds.ts` (breeds/species, aliases; grey parrot and conure moved from bird to parrot with `MOVED_KINDS`). Pictures are the supplied images (`src/assets/illustrations/animals/*.webp`). **Dog size is gone from the owner journey**; stored sizes are kept (shown with « Retirer ») and a sitter's old size restriction became one of their stated limits — never silently dropped.
- **Compatibility** is `src/data/compatibility.ts` and nothing else: `confirmed` / `unknown` (« à confirmer ») / `incompatible`. Free text never matches. Unknown is never titled a mismatch.
- **Proximity**: the commune, then the wilaya, then other wilayas by approximate chef-lieu distance (`algeria/positions.ts`, `KNOWN_GAPS`) — an order, never displayed as a distance. Geolocation runs only on an explicit tap, and no coordinates are stored.
- **Two ways to find care**: a direct request (`CareRequest`) or a published request (`CarePost`) with proposals (`Proposal`, `src/data/publications.ts`). One acceptance per post, in one write; a declined proposal is final for that post; changing a post's service or dates makes waiting proposals `outdated`; a post carries no phone, surname, address or care plan. Past items can be neither decided nor counted (`requestAwaitsSitter`, `proposalAwaitsOwner` — the same rule for buttons, badges, tabs and notifications).
- **Bars**: Accueil · Demandes · Messages · Compte in BOTH spaces (`workspace-nav.ts`). The owner's Accueil is Mes animaux / Explorer (`?view=`); the sitter's is the feed of published requests (`SITTER_HOME`). The wordmark goes where the Accueil tab goes. Demandes is Reçues / Envoyées / Validées (`?tab=`) with « Brouillon » cards; Messages is Conversations / Notifications (filtered by the notification preferences). « Mon profil pet-sitter » and the space switch are in Compte; Paramètres has seven sections at `/settings/:section`; no journey step carries a settings gear.
- **One-tap decisions** (accept, decline, withdraw, cancel, block, a preference) go through `useAction` (`src/hooks/use-action.ts`) and render `SaveFeedback` — never a bare `commit` whose result is ignored.
- `e2e/lot16-nidz-17.mjs` covers 1.7; lots 01–15 were updated to it, each retired check marked « Retired in ETHALA 1.7 » with its reason.



## ETHALA 1.0 — global overhaul (branch `ETHALA-1.0`)

`docs/ETHALA-1.0-PROGRESS.md` records the phases, decisions, test results and limitations. What to respect:

- **Palette and dual theme.** Primary `#0B4B46` (the only action colour, on pills), terracotta `#A84F32` (people, restrictions, the secondary « ending » action — cancel, withdraw), ink `#18211F`. The ground follows the space: `html[data-space=owner|sitter|neutral]` is set by `SpaceTheme` from `resolveWorkspace(path, activeWorkspace)`; owner `#F5E7D6` / surfaces `#FFF9F2`, sitter `#E3EEE9` / `#F7FBF9`, neutral paper on entry, sign-in and account opening. Only `--background`, `--card`, `--secondary`, `--muted`, `--border`, `--primary-soft` and the shadow tint change between spaces; every component reads the same tokens. Colour-role changes still go through `nidz-color-guardian`.
- **Entry.** `/welcome` is edge to edge; `/start` is the organic owner/sitter split (two links, one SVG curve). The animal artwork is the supplied pictures regrounded on `#F5E7D6`, imported through `components/illustrations/animal-art.ts` (one map for portraits and map markers).
- **One explore kit for both spaces** (`src/components/explore/`): `ExploreBar`, `LocationSheet`, `ExploreSheet` and `ExploreMap`/`MapLibreMap`. List and Map share criteria and viewport filters. `OwnerExplore` searches public sitter profiles and `SitterFeed` uses `src/data/feed.ts` to preserve compatibility and distance filters.
- **Maps and location** use lazy MapLibre GL JS on the OpenStreetMap Standard tiles (OpenFreeMap until the UX harmonisation). One provider, camera and pin configuration: `src/components/explore/map-config.ts`. Manual map, GPS and administrative places share `src/data/location.ts`. A GPS or map place is the exact point the person confirmed on a screen that says who will see it, owners and sitters alike (the approximate ~3.8 km area was removed); the wilaya and the commune are always kept with it. Only a tap on a pin or a card moves the camera (fly-to; street level 16 for an exact point); scrolling the cards never does. Grouped pins zoom apart, then spread on legs when on one spot — no floating list. See [map setup and enforcement](docs/MAP-AND-LOCATION.md). Routine e2e mocks the tiles; the live check is `e2e/osm-smoke.mjs`.
- **Request tracking** (`src/data/care-completion.ts`, `components/request/tracking.tsx`): the timeline (Demande envoyée → Proposition acceptée → Organisation de la garde → Garde effectuée) is computed from what is stored. « Garde effectuée » exists only once the owner confirms, on or after the last day (`completion`); `RequestStatus` still has no `completed`. A review after confirmation is local and marked as simulated. Cancelling an arrangement is a terracotta secondary action behind a confirmation, possible only before the care begins (`canCancelArrangement(item, todayISO)`); a past pending request or open post has expired and cannot be withdrawn. A stored completion is restored only on an accepted arrangement (for a post, through its accepted proposal) and never dated before the last day. An acceptance is never a booking or a payment.
- **Focus screens** (`isFocusScreen`: the public sitter profile and journey steps) draw no main navigation. The profile's action bar is `position: fixed` inside the routed page: nothing around a page may keep a `transform` once it has arrived (`page-in` fills `backwards` for this reason — a lingering `translateY(0)` made the page the bar's containing block).
- **Messages**: Conversations / Notifications is the shared `Segmented`, centred under the title, content-wide, both segments the same width, in both spaces.
- `e2e/lot17-ethala-10.mjs` covers 1.0 (explorer, map and fallbacks, near-me, profile, tracking, feed, Messages); earlier lots were adapted without removing an assertion's intent.

## ETHALA 1.2 — admission, admin demo, reviews (branch `ETHALA-1.2`)

`docs/ETHALA-1.2-PROGRESS.md` records what changed, the tests and the open blocker (the supplied `design/source/Images ethala.zip` is not in the repository); `docs/ETHALA-1.2-BACKEND-HANDOFF.md` what a server must own. What to respect:

- **No self-publication.** A sitter is findable only with an APPROVED application that the sitter activated (1.3: always by the sitter's own act — the publish-on-approval consent is gone), not suspended, not hidden, essentials complete and no critical change waiting — `sitterDiscoverable` and friends in `src/data/eligibility.ts`, the only place this is decided. Never read `sitter.published` alone.
- **The application** (`src/data/admission.ts`): statuses and `TRANSITIONS`, `applicationRequirements` (one list for the dashboard, the submit screen and the admin dossier), versioned snapshots, `criticalChanges` (they hide the profile until reviewed, keeping the last approved version). Paths are `APPLY.*`. Rates and durations: `src/data/rates.ts` (refuse out of range, never clamp). Quiz: `quiz.ts` + versioned `quiz-bank.ts` (change a question's meaning = new version). Identity: fictional specimens only (`identity-specimens.ts`); never accept a real document or file.
- **Admin demo** at `/admin` (`src/pages/admin/`): its own session (`ethala.admin.session`, `data/admin-session.ts`), fictional admins (`data/admins.ts`), no security and it says so. An admin session never gives the account rights, and an account never opens the admin session.
- **Reviews:** `reviewEligibility` (the owner of an accepted, ended, owner-confirmed arrangement, once; never self-review) guards both the screen and the reducer. Moderation hides a comment, never a rating. Unrated = « New on ETHALA ».
- **Commission:** the beta is 0 %, and there is no financial UI; do not add one.
- `e2e/lot19-ethala-12.mjs` covers 1.2 end to end; lots 02–18 were updated with « Updated / Retired in ETHALA 1.2 » notes.

## ETHALA 1.3 — sitter admission (branch `ETHALA-1.3`)

`docs/ETHALA-1.3-PROGRESS.md` records the outcome; `docs/ETHALA-1.3-BACKEND-HANDOFF.md` the server rules. What to respect:

- **Admission and publication are two lists** in `src/data/admission.ts`: `admissionRequirements` (five steps, `ADMISSION_STEPS`: personal, experience, care, assessment, identity — what blocks sending and approval) and `publicationRequirements` (`PUBLICATION_STEPS`: presentation, rates, availability — what blocks activation, via `canActivate`). Photo, headline, rates, durations and availability never block admission; bio, gallery and optional preferences never block activation.
- **The assessment is not an exam** (its questions and its scoring were replaced in the pre-beta, see below). No pass mark and no `passed` field (`data/quiz.ts`); completion is what is required. The first finished attempt is locked (`canStartAssessment`, `recordAttempt`); another attempt exists only against an admin grant (`Reassessment`, created by a correction naming « assessment »). Snapshots carry a copy of the assessed attempt. The applicant never sees a score, a correction or the right answers; the dossier shows them. Approving after a critical mistake needs a justification (`JUSTIFICATION_MIN`); the checklist item is `assessmentReviewed`.
- **Approval publishes nothing.** The sitter finishes the profile and activates it; the hub's stage (`sitterStage`) and its one primary action (`nextAction` + `guidedNextPath`) come from the domain, never from the screen. Guided screens use `useGuidedProgress` / `useReturnToDashboard(saved, { guided })` with the state the save returned.
- Storage is v6 (v5 records migrate: snapshot attempt ids become copies, the publish consent is dropped, nothing approved is reopened). `e2e/lot20-ethala-13.mjs` covers 1.3; lots 05, 12 and 19 carry « Updated in ETHALA 1.3 » notes.

## ETHALA pre-beta — assessment, health, private care (branch `ETHALA-PRE-BETA`)

`docs/ETHALA-PRE-BETA.md` records the rules; `docs/ETHALA-PRE-BETA-BACKEND-HANDOFF.md` what a server must own. What to respect:

- **The assessment is ten written answers** (`src/data/assessment-questions.ts`), the same for everyone, never with a suggested answer or a score. `quiz-bank.ts` and `ChoiceAttempt` only read old attempts: never offer them again. The team marks each answer; `answersAllowApproval` decides. Answers, marks and notes never reach a public profile.
- **Vaccination and health** are `src/data/health.ts` and nothing else. An unanswered question is `unknown`: no migration or document may turn it into an answer. Which questions a species gets comes from there (`asksRabies`, `complementaryVaccines`).
- **A complete sheet** is `publishGaps` / `requestGaps` (`src/data/pets.ts`), checked by the reducer too. Ask for missing answers with `SheetCompletion`; do not write another form.
- **Private care** (`src/data/care-access.ts`): a request or a post carries a `SharedPet`, never the care details, the health record or a document. `privateCareFor` reads them live, only while the access is open. Never copy them into a request, a message or a notification.
- **Matching** stays `compatibility()`; a new criterion is a reason there with its words in `compat.owner.*` and `compat.sitter.*`. A dog or cat declared not vaccinated against rabies is never offered.
- `e2e/lot25-pre-beta.mjs` covers it end to end. Seeded animals are completed by `seedState`; pass `incomplete: true` for one saved before these questions.

## UX harmonisation (after ETHALA 1.5)

One rule for the same thing, in both spaces. What to respect:

- **Map and pins:** every explorer is `Explorer.tsx` + `MapPins.tsx` (species' illustration for the sitter, `DogWalker` for the owner). A pin and its card always act together: approach, expansion, card to the front. Never build a second marker or a second map.
- **Own place:** `accountPlace` (the saved place), `suggestedPlace` (what a form proposes) and `sharedPoint` (what others see) (`src/data/location.ts`) are the only ways to read a person's place. An exact point saved in Paramètres is never proposed as exact elsewhere.
- **View memory:** `src/lib/view-memory.ts` (per tab of the browser) and `ProfileRouter.tsx`. A tab of the bar, the space switch, Back and a reload find a screen as it was left; a plain link is a new visit. What is typed is a draft (`useDraftField`), never view memory.
- **Motion:** take durations and easings from `src/lib/motion.ts` / the `--motion-*` tokens. Screens push (`data-screen-motion`), steps of one panel are stacked (`data-step-motion="advance|retreat"`), and a link that goes back says so (`state={{ backward: true }}`). Reduced motion is asked with `motionReduced()`.
- **Loading:** a lazy screen has a skeleton of its own shape in `RouteLoading.tsx`.
- **An animal's picture** outside a catalogue is `AnimalPicture`: the owner's photograph when there is one, on their own device only. Pins always use the illustration.

## ETHALA 2.0 — palette, icons, interactions (branch `ETHALA-stable`)

`docs/ETHALA-2.0-DESIGN-SYSTEM.md` holds the rules. They replace the colours, the icon choices and the « ending » treatment described for earlier versions. What to respect:

- **Colours:** twenty-seven, plus the dark theme's own, read through tokens; no HEX, `rgb()` or named Tailwind colour outside `src/lib/palette.ts`. Terracotta is gone. `text-tertiary` is for white surfaces only; a disabled control uses `disabled`, never an opacity.
- **Golden amber marks what is new or now, and stays rare:** stars, the current tab's underline, today, unread counts and dots, once per fact on a screen. What waits is paler (`highlight-soft` for dates, `warning` on `warning-soft` for « À vous de répondre » and a tab's count). Never an action, never behind an icon, never text, except « confiance » and its full stop on the welcome (the logo's yellow, the owner's decision).
- **Dark theme:** `html[data-theme]` swaps the tokens (`src/lib/theme.ts`). No component names a theme; check every new screen in both.
- **Icons:** `src/components/icons/symbols.ts` is generated from the supplied pack by `scripts/build-symbols.mjs`. Never draw, correct or edit a symbol by hand. The mapping is `scripts/icon-usages.json`. The pack is Apple's SF Symbols: read « Rights » in the document before publishing.
- **Destructive confirmation** is a `HoldButton` (`AlertDialogAction destructive`); tests hold it with `confirmHold` (`e2e/lib.mjs`).
- **Swipe** (`SwipeRow`) only repeats an action that already has a button. **Magnetic** (`<Button magnetic>`) is for the one main action of a screen.
- **Form errors** follow the typing through `useLiveErrors`; do not keep a second copy of the errors in state.
- **Text that changes in place** is `FluidText`; an illustration is a `ProgressiveImage`; effects that cost ask `performanceTier()`.
- **Fields:** « Rounded Outline » for what is filled in, « Soft Filled » for what is looked for or said; a form never mixes them. Portraits use the five `portrait-*` sizes.
- **What opens beside a list** is a `SidePanel` (a panel from 1024px, a sheet below), in both spaces, with its state in the address. An animal is edited beside its card in Mes animaux and nowhere else. A request is prepared in the pet-sitter's profile. Old addresses go through `src/pages/FormerAddresses.tsx`.
- **A person without a photo** is `PersonPortrait` everywhere; never write initials by hand. The heart (`--favorite`) is the only red that is not an error, and is used for nothing else.
- **A refusal** is one sentence (`PanelNotice`), with no steps and no link to change one's rules. « Écrire » is the owner's only way to write from a request.
- **Phone bars are icons only**, five tabs; on a large screen notifications are the bell's panel, never a page.
- **Neighbouring screens follow the finger** (`src/components/layout/deck/`). A new gesture claims its axis through `gesture-axis.ts`.
- **A panel from the bottom edge** is `ui/sheet` (`useBottomSheet`, `lib/sheet-drag.ts`): handle, finger, catch, unsaved work asked about. Never write another drag. Its veil clears evenly, not with the sheet's place.
- **What heads a list** (views, tools, the two bars) comes back with the card that closes, on its clock, interruption included (`explore/screen-bars.ts`). A movement that starts while a screen is being painted goes through `steadyStart` (`lib/steady-start.ts`).
- **What nobody sees** (« What nobody sees, and what it cost » in the document): a movement given to `play` is slept through (`sleepBefore`), never watched frame by frame; what is drawn many times over reads the state with `useDemoSelector`, not `useDemo`; a hover is an attribute (`explore/hovered.ts`), not a state; a map is sized by `fitMap` only.
- **What a page costs does not depend on how many results there are.** `CardStack.tsx` (`lib/card-window.ts`) draws the cards near the front one, `MapPins.tsx` (`seenPins`) the pins that are seen: never go through the cards on the page to know the collection, never `querySelector` one by its place. A card is made between two frames, a sheet after the press that asks for it.
- **A screen over a page** (`COVERS`, `layout/Cover.tsx`: a profile, a request of the feed) is made whole, out of sight, before it moves; the page under it is kept on every device (`PageFrame.tsx`, `data-beside="under"`) for the way back only. What a screen does on being reached goes through `useArrival` (`lib/arrival.ts`). A test looks for the visible title, not the only one.
- **Never write above a kept page what its elements inherit** (`inert`, `visibility`, `color`, a custom property), read a token in a rule toggled on `<html>`, measure a page that is skipped, `inherit` from a card's face, or write « what follows a brother » (`~ *`; `postcss.config.js` rewrites Tailwind's): each has thousands of elements worked out again.
- **Comparing two builds:** `e2e/bench/build.mjs`, then `e2e/bench/run.mjs` (8, 100 and 500 synthetic pet-sitters; `--computer` for a large screen; `--verify` checks the instrument). Builds take turns in the same run, with nothing else running: never compare with a number from another day.
- **Measuring on a phone:** `?diagnostic=1` (off otherwise, never fetched); on Android `e2e/mobile-perf.mjs`. An emulator says nothing of an iPhone or of 120 Hz.
- **Pictures:** every `<img>` spreads `arriving(src)` (`src/lib/seen-images.ts`) or is a `ProgressiveImage`. Blur is only for a picture really waited for; never remember « loaded » in a component.
- **Opening:** `src/lib/start.ts` decides what is fetched first; `scripts/first-screen.ts` copies the welcome's first view and has to stay in step with `Welcome.tsx`.
- **Large screens** are composed in `src/wide.css` only.
- `e2e/ethala-20.mjs`, `e2e/ethala-20-second-audit.mjs`, `e2e/ethala-20-fluidity.mjs`, `e2e/ethala-20-closing.mjs`, `e2e/ethala-20-consolidation.mjs`, `e2e/ethala-20-many-cards.mjs`, `e2e/ethala-20-pins.mjs`, `e2e/ethala-20-profile-open.mjs`, `e2e/ethala-20-profile-return.mjs` and `e2e/sheets.mjs` cover these rules.

Both marketplace journeys are implemented end to end, entirely in the browser. There is still **no backend**, and that is load-bearing context for every change:

- No `fetch`/`axios`/Supabase/Firebase/REST client exists anywhere in `src/`. `QueryClientProvider` is mounted but no query or mutation is ever called.
- **All demo data lives in `src/data/`** — `demo-sitters.ts` is the only sitter fixture in the app, `types.ts` holds the domain model, `workspace.ts` the owner/sitter model. No component may hold data of its own, and no screen imports a fixture: they read through `repository.ts`.
- **Geography is reference data, not a fixture**: `src/data/algeria/` holds all 69 wilayas and all 1 541 communes (Audit 1.3.1), with `index.ts` as the only module the app talks to. **Read `algeria/metadata.ts` before trusting or extending it** — it records the sources (Journal Officiel lois 19-12 and 26-06 for membership, MIT-licensed dzcode-io/leblad for the other names), the territorial version (loi 26-06), the verification date, and `KNOWN_GAPS`: the eleven 2026 wilayas carry `officialCode: null` because published sources disagree about their numbers, and names outside the two laws are leblad's transliteration. **Commune ids never move** — a new commune whose slug is taken is prefixed with its wilaya id. Every location form applies `checkLocation`: the commune is optional for every wilaya; the wilaya is required for the sitter's area and the owner's need. Never turn this dataset into a claim of national marketplace coverage (§33).
- **State is one reducer behind a context** (`src/state/demo/`), persisted in `localStorage` under `nidz.demo` by `store.ts`. Storage is treated as untrusted input and validated per slice on read. The owner's request and the sitter's incoming request are the *same object* — there is no synchronisation to get wrong.
- **Saving is transactional (Audit 1.3.1 A-02 / A-19).** User data goes through `commit` (via `useSave`), never `dispatch`: the record is written, read back, and only then shown; a refused write returns `storage` and the screen must stay put with the input and a retry (`SaveFeedback`). Every write is rebased on the freshest stored record and other tabs' writes are picked up on `storage` events, so tabs never erase each other; a form that overwrites a record passes a `watch`, and a change made elsewhere since it opened comes back as `conflict`. `dispatch` is best effort and only for view state (workspace, intro seen, request bookmark). Build a patch from the base it is applied to (`commit((base) => …)`, `patchProfile`) rather than from what the tab rendered.
- **Unsaved forms are drafts in `localStorage`** (`nidz.draft.<scope>`, `useDraftField` / `useFormDraft`): they survive reloads, closing the app and moving between screens, are validated on read, never hold an object URL, and are cleared on save or by the reset. A restored draft is announced as not saved (`DraftNotice`).
- Routes that were `coming soon` stubs now serve `src/pages/NotAvailable.tsx` — a single honest screen. The routes stay registered so deep links and Back keep working. `/help` and `/policies` carry real content describing exactly what the prototype does and does not do.

### Honesty rules that the code enforces, not just documents

- `SitterProfile` has **no** `verified`, `rating`, `reviewCount`, `responseTime`, `completedStays` or `online` field, and none may be added without a real mechanism. `ProvenanceLabel` (`components/shared/trust.tsx`) throws in dev if a trust category with no mechanism is rendered.
- `RequestStatus` has no `completed`: nothing can observe that a stay happened.
- `declaredUnavailable` is a **statement by the sitter**, never a booking calendar. Not-declared-busy is never rendered as "available".
- Adding an identity document produces no verified state anywhere.
- `isDemoFixture` is what every surface reads to decide whether to mark an entry as an example — including the profile page, because those links are shareable.
- Simulated behaviour (the code step, sending a request, publishing) carries a `DemoNotice` at full weight, never a footnote.

**Product name**: the app is named **ETHALA** throughout. The legacy name "PetLink DZ" was removed from the codebase, the PWA manifest (`vite.config.ts`), and all page `<Helmet>` titles in the Audit 1.1 rebrand; do not reintroduce it. The canonical string is the `common.appName` i18n key (`ETHALA` in en/fr, `ETHALA` in ar) — prefer `t("common.appName")` over a hardcoded literal in user-facing copy. Note the design system document styles the name as **ETHALA** in headings; the code uses **ETHALA**.

## Architecture

Stack: **Vite 5 + React 18 + TypeScript** (SWC), **shadcn/ui** (Radix) components, **Tailwind CSS 3**, **react-router-dom 6**.

- **Entry**: `src/main.tsx` → wraps `<App/>` in `HelmetProvider` and imports `./i18n` (i18n must be initialized before render). `src/App.tsx` composes providers (react-query, `DemoProvider`).
- **Two route shapes.** Browsable screens sit inside the `Layout` route and get the header and the navigation bar — no footer (Politiques, Aide and Compte are reached from Compte and Paramètres; only `/welcome` keeps its own `WelcomeFooter`). **Flow screens** (entry, owner need, request, sitter onboarding) are registered *outside* it: they own the viewport, carry their own back control and their own action bar via `components/shared/FlowScreen.tsx`, and must never also show site chrome. Add browsable routes above the catch-all `path="*"`.
- **Namespacing**: public profiles are `/sitters/:id`; `/sitter/*` is the sitter's own area. Keeping them apart means no static sitter route can be shadowed by a profile id.
- **Path alias**: `@/` → `src/` (configured in both `vite.config.ts` and `tsconfig`). shadcn aliases live in `components.json`.

### Design tokens (ETHALA 1.4, implemented)

`src/index.css` currently defines HSL CSS variables mapped to Tailwind classes in `tailwind.config.ts`. Preserve brand anchors and semantic meanings while evolving the visual system deliberately. Distinguish shadcn's UI `--accent` (highlight/hover) from ETHALA's terracotta `--brand`; evaluate any changed role for contrast and hierarchy.

**The 1.4 system was implemented** on `nidz-1.4` (mist ground, white cards, teal `#0F766E`); **ETHALA 1.0 replaced its palette** with the approved one above (primary `#0B4B46`, the owner/sitter/neutral grounds) while keeping its grammar: pill-shaped actions, terracotta/sand/sky as non-interactive warmth on animals and people, **Readex Pro** (one self-hosted variable family for Latin and Arabic, via `@fontsource-variable/readex-pro` — no Google Fonts request), a radius scale up to `3xl`, Lucide plus custom icons in `src/components/icons/`, and the supplied animal pictures. `DESIGN.md` describes the system as built. Reduced-motion support and RTL remain mandatory; colour-role changes still go through `nidz-color-guardian`.

### Internationalization + RTL (critical for every UI change)
`src/i18n.ts` configures i18next for three locales — **`en`, `fr`, `ar`** (strings in `src/locales/*.json`), default `en`, detected from localStorage → querystring → navigator.

- Arabic triggers **RTL**: `updateDir()` sets `<html dir="rtl">` and toggles the `rtl` class. Tailwind uses the `tailwindcss-rtl` plugin, so prefer logical/RTL-aware utilities and test layouts in Arabic.
- All user-facing copy must go through `useTranslation()` / `t(...)` with keys added to **all three** locale files — do not hard-code display strings.
- Currency is always Algerian Dinar via `formatDZD(amount, locale)` in `src/utils/format.ts` (locale-aware `Intl.NumberFormat`); do not format money manually.

### Conventions
- The app is **mobile-first**; preserve responsive and accessible behavior (`src/hooks/use-mobile.tsx` exists for breakpoint logic).
- Toasts: none is mounted. A result is said where it was asked for (`SaveFeedback`, `FeedbackReveal`); do not add a toast system for it.
- Each page sets its own `<title>`/meta via `react-helmet-async`.
- PWA is enabled via `vite-plugin-pwa` (`registerType: 'autoUpdate'`) in `vite.config.ts`.
