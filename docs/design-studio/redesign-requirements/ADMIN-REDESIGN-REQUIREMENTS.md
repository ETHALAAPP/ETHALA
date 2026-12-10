# ETHALA 1.5 — Admin Redesign Requirements
**Status:** proposed implementation requirements based on manually supplied ETHALA 1.4 visual evidence. This is not a security audit, an executed interaction test, a final approved design, or authorization to commit/push.
**Scope:** administration demo only. Preserve the existing domain model, role boundaries, admission transitions and honest prototype disclosures. Read PRODUCT.md, DESIGN.md, CLAUDE.md, docs/design-studio/MASTER-GUIDELINES.md, applicable category briefs and QUALITY-STANDARDS.md on ETHALA-1.5 before implementation. Revalidate against the actual branch.

## Evidence and limitations
Source: `experience admin.zip`, six PNG files (1918 × 1078) and one MP4 (1916 × 1078, 30 fps reported, duration 9.7 s). Six stills and seven sampled frames inspected; no independent runtime interaction or performance test was executed. Evidence IDs are local identifiers, not repository paths. Keep original archive and video private: they include applicant names, contact information and identity/selfie specimens; one row is marked created on this device. Do not copy values, raw evidence, identity images, quiz answers or applicant data into public documentation, commits or test reports. Use synthetic fixtures and redacted captures when necessary. The video shows the existing list, opening an example dossier, and scrolling through its contents; it does not establish that decision actions, suspension, moderation, focus restoration or authorization work.

| ID | Original file or time | Observed screen |
|---|---|---|
| A01 | Capture d'écran 2026-12-10 135206.png | Demo identity selector; explicit no real security/authentication notice |
| A02 | Capture d'écran 2026-12-10 135222.png | Overview; six count cards and recent decisions |
| A03 | Capture d'écran 2026-12-10 135240.png | Applications; search and status/wilaya/service filters; 15 of 15 shown; mixed fixture/local entries; score/status per row |
| A04 | Capture d'écran 2026-12-10 135341.png | Accepted sitters; visibility and suspension action |
| A05 | Capture d'écran 2026-12-10 135346.png | Reported reviews; empty state, masking does not change rating |
| A06 | Capture d'écran 2026-12-10 135350.png | Demo session, local browser scope, exit and future production security caveat |
| AV00 | Enregistrement de l'écran 2026-12-10 135317.mp4 at 0.0 s | Application list |
| AV01 | same at 1.5 s | Example dossier, private fields, specimen documents, decision panel |
| AV02 | same at 3.0 s | Assessment score, individual answers and explanations |
| AV03 | same at 4.5 s | Further assessment entries; critical/correct/incorrect indicators |
| AV04 | same at 6.0 s | Accepted species, services, prices, experience |
| AV05 | same at 7.5 s | Accommodation details, restrictions, declared availability |
| AV06 | same at 9.3 s | Calendar, review empty state and application history |

## Preserve what works
- Existing desktop sidebar, active section, distinct neutral admin palette, role/session label, and explicit demo banner are useful foundations. Do not force the owner/sitter public-facing art direction onto this workspace.
- Existing overview metrics and recent decisions are local counts, not live analytics. Existing decision panel stays visible in the sampled detail views; preserve this benefit if runtime confirms it.
- Distinguish fictional examples from local submissions and private information from public profile information. Keep individual answers and explanations available only in the intended admin context.
- Retain honest warnings: demo identities, no actual authentication/security, local decisions, unverified phone, declared data, no payment/booking/real certification. Production authorization is future backend work, not a visual guarantee.

## Requirements and acceptance criteria
Classification: observed design opportunity, existing audit finding, or verification requirement. Strategic priority is not bug severity. None of these entries establishes a newly reproduced P0/P1 failure.

### ADM-R01 — Preserve and refine the workspace shell (high)
Evidence A02–A06, AV01–AV06. Sidebar already uses desktop width well. Improve hierarchy, active/focus states, keyboard access, logical alignment, consistent title spacing and a responsive collapse where needed. Apply Linear and Notion principles, not their exact styles.
Acceptance: all five observed sections remain reachable; active route and demo identity remain clear; exit is available; 320/390/768/1280/1440 px and FR/EN/AR RTL tested where supported. Avoid accidental loss of context; no essential control clipped at 200% zoom.

### ADM-R02 — Prioritize actionable overview (high)
Evidence A02. Six equally styled metric cards and recent decisions are present. Distinguish review workload from contextual totals and history by hierarchy rather than adding invented KPIs.
Acceptance: actual counts agree with existing fixtures and filters; if count cards become interactive, destinations are supported and correct; zero states and labels remain honest and understandable. Do not fabricate activity, charts, analytics or service data.

### ADM-R03 — Make applications easy to scan (high)
Evidence A03, AV00. Search and three filter selectors already exist; rows combine applicant, geography, service, evaluation and status. Improve column roles, header labels, alignment, truncation, row focus and responsive alternatives. Use explicit status, not color alone. Keep existing filtering semantics.
Acceptance: results count, combined filters, clear/reset, empty and long-text states work; supported list order/selection and return context remain predictable; keyboard and pointer both open the right dossier; no private field unnecessarily exposed in list.

### ADM-R04 — Qualitative assessment hierarchy (high; existing ADM-001)
Evidence A03, AV02–AV03; Work audit ADM-001. The overview list presents scores; detail explains there is no passing grade. This is a design risk, not proof that reviewers decide solely by score. Prioritize review status and qualitative evidence; keep score as contextual information in the appropriate detail. Do not alter scoring, critical-answer logic, single-attempt policy or eligibility without explicit business approval.
Acceptance: no UI implies numeric pass threshold; authorized reviewer can inspect individual answers, relevant critical-error information and rationale; candidate cannot access admin corrections through normal UI; actual server-side access control remains a backend requirement.

### ADM-R05 — Navigable review dossier (very high)
Evidence AV01–AV06. One long vertically scrolling dossier contains private fields, identity specimens, assessment, profile, restrictions, calendar and history; the decision area is persistent in sampled frames. Explore a section index/anchors or equivalent structured layout, with prominent review context and optional appropriately grouped sections. Avoid unnecessary tabs that hide critical evidence.
Acceptance: reviewer can reach every existing section without searching through a long undifferentiated scroll; active section and back-to-list behavior are predictable; decision actions remain accessible without covering content; keyboard focus and RTL reading order are correct. Test long and incomplete dossiers.

### ADM-R06 — Private information and documents (high)
Evidence AV01. Separate private details and specimens from public preview; use clear specimen/unverified labels and appropriate document viewing affordance only if supported. Avoid actual uploads or storing private material during design testing.
Acceptance: demo labels survive every view; no sensitive info exposed in public sitter profile, owner discovery, logs or screenshots; no claim that identity was checked. Read location/privacy and backend handoff rules; distinguish observed UI behavior from future server enforcement.

### ADM-R07 — Decision UX with explicit state and consequences (very high; verification/design)
Evidence AV01–AV06 shows a persistent 'start review' control only. No decision was executed in supplied recording. Inspect existing transition table and current decision forms before redesign. Make action names, prerequisites, consequences and required reasons clear; provide confirmation for consequential operations as appropriate and prevent repeated activation. Never add bypasses or change admissible transitions.
Acceptance: authorized local synthetic fixtures cover each actual permitted transition, invalid transition, cancel, repeat activation, required reason and return to list; counts/status/history agree after action. No real decision or push without permission. UI checks do not prove backend security.

### ADM-R08 — Accepted and suspended sitter management (high)
Evidence A04. Existing text says suspension removes discoverability and blocks new requests while ongoing care is preserved. Keep this distinction and the current domain rules. Distinguish acceptance from publication/visibility where actual model supports it.
Acceptance: test existing suspension/resumption states with synthetic fixture, confirmation/cancel, visibility and allowed request behavior, and history if currently supported. No invented service, real enforcement or new policy.

### ADM-R09 — Reported review workflow (medium; empty state observed)
Evidence A05. Empty state communicates no reports. Preserve wording that masking a comment does not change the author's rating. Inspect actual supported moderation states; improve populated/empty/error states only within existing product scope.
Acceptance: synthetic report fixture if available; verify allowed actions, comment/rating distinction and cancel/confirmation; no invented reports or ratings, no production moderation.

### ADM-R10 — Session transparency (medium)
Evidence A01 and A06. Preserve fictional identity selection, session local to browser, no password/security guarantee, exit and separation from account. Make warnings legible without excessive ornament.
Acceptance: select only supported demo identities, verify exit and account-role separation, direct-route access behavior and refresh/back under current prototype semantics. Clearly record missing real authentication/MFA/authorization as backend limitations, not solved by layout.

### ADM-R11 — Shared system and motion restraint (high)
Apply approved semantic tokens, type roles, consistent status indicators, table/form controls, icon optical alignment and concise transitions. Use existing illustrations only where appropriate; admin must be calm and task-focused. No decorative animation in decisions. Existing tools first; no unauthorized dependencies or identity changes.
Acceptance: normal/reduced-motion keyboard/pointer/touch, contrast, text scaling, focus, interruption and layout stability verified on supported locales. Do not assign motion/performance scores from the short sampled clip.

### ADM-R12 — Targeted verification and evidence (high)
Cross-check Work findings UX-002 and ADM-001 with actual admission model; do not duplicate issue IDs or treat speculative improvements as confirmed defects. Inspect full route inventory, missing admin states and test fixtures. Run actual relevant project scripts and browser tests per QUALITY-STANDARDS.md after implementation; report PASS/BLOCKED/NOT TESTED with evidence. Preserve synthetic data and privacy. No claim of security audit, responsive compliance or complete coverage from these files.

## Handoff for final master prompt
Retain the admin workspace shell; improve task efficiency and dossier structure as a dedicated workstream, following approved 06 (Linear, GOV.UK, Notion), 04 typography and 03 iconography; use 05 only for functional feedback. Parent Claude integrates changes only within authorized scope. Web UX Architect plans information architecture and states; Brand Guardian validates visual consistency; QA Auditor verifies actual behavior; Code Reviewer checks admission/publication/privacy transitions. Existing official reviewer contracts remain intact. Integrate with owner and sitter requirements; avoid redesigning the same shared components three times.

No code, repository or GitHub changes made by this evidence review. Admin action outcomes, mobile/tablet, accessibility, performance and real backend controls remain unverified.
