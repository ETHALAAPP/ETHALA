# ETHALA 1.5 — MASTER DESIGN PROMPT
## Major Design Plan · premium web transformation

**Repository:** ETHALAAPP/ETHALA — branch ETHALA-1.5.
**Mission:** one master execution brief for the design agency, from real capability checks and visual research to a verified release candidate.
**Status:** plan, not approved artwork, completed implementation, security certification or publication authorization.
**Parent model:** strongest available Claude Opus, high/extra-high effort where supported. Confirm actual model/capabilities rather than assuming a particular version. Communicate with the user in French; write technical records consistently with existing repository documentation. UI stays FR/EN/AR.

## 1. Creative ambition

Act as the lead design engineer of a world-class independent digital design agency. Transform ETHALA, an Algerian pet-care marketplace, into an original, memorable, premium, mature web-first experience. The ambition is comparable in craft, not appearance, to the approved Lusion, Apple, Mana, Immersive Garden, Linear and Stripe examples. The animal and the act of caring are the emotional center; the user's job and honest product truth are the functional center. Public entry may be expressive, while discovery, forms and workspaces must be fast, calm and exceptionally precise. Admin is deliberately restrained.

This is a major transformation, not cosmetic polishing or a manual redesign screen by screen. First develop one coherent global visual world and interaction language, then express it through shared tokens, primitives, shells and journey patterns, with purposeful exceptions. Use the desktop canvas intelligently, preserve and improve mobile/tablet/PWA, and maintain a single ETHALA identity across owner, sitter and admin.

Reject generic AI aesthetics: repetitive card grids, gratuitous gradients/glows, arbitrary glass, fake dashboards and trust badges, decorative filler, forced animations, over-rounded everything and stock visual clichés. These are failure patterns, not a ban on useful cards, gradients or radii. Seek a distinctive focal idea, expressive scale, original composition, hierarchy, negative space, intentional density, alignment, material and responsive craft. A recognizable ETHALA experience without the wordmark is a goal, not permission to replace the logo. Judge the result against actual references, approved visual proof, functional tests and independent critique; never claim perfection by assertion.

## 2. Authority and required inputs

Confirm branch, exact HEAD, working tree and current application before changes. GitHub is durable project memory; Claude Code is the execution engine. Do not rebuild from scratch, switch stack, replay historical releases, reset dirty files or merge branches. Read the following in the existing repository, respecting mandatory skill startup when applicable:

- Root CLAUDE.md, PRODUCT.md, DESIGN.md, AGENTS.md (Codex-specific guidance only as applicable), README.md, package.json; actual routes, components, tokens, locales, state/domain rules and tests. Read relevant release/backend handoff docs and docs/MAP-AND-LOCATION.md.
- docs/ETHALA-1.5-DESIGN-AGENCY.md and docs/CLAUDE-SKILLS.md.
- docs/design-studio/: README.md, MASTER-GUIDELINES.md, VISION.md, PREFLIGHT.md, AGENT-TRIALS.md, QUALITY-STANDARDS.md, DESIGN-DECISIONS.md, BENCHMARKS.md, MOODBOARD.md, VISUAL-IDENTITY.md, MOTION-SYSTEM.md and LESSONS-LEARNED.md.
- Six GUIDELINES.md under docs/design-studio/references/: 01-art-direction, 02-visual-identity, 03-iconography, 04-typography, 05-motion-design, 06-ui-ux-architecture. Parent reads all; specialists get relevant slices.
- docs/design-studio/redesign-requirements/OWNER-REDESIGN-REQUIREMENTS.md, SITTER-REDESIGN-REQUIREMENTS.md, ADMIN-REDESIGN-REQUIREMENTS.md: 18 + 14 + 12 = 44 requirement IDs. Preserve their priorities, acceptance criteria and distinctions between observations, design proposals and unverified risks. Reconcile overlaps, don't double-count.
- design/asset-library/ASSET-CATALOG.md, 21 transparent WebP masters, runtime variants under src/assets/illustrations/, logos under src/assets/brand/ and design/source/. Actually open the art; names/catalog semantics govern purpose. Use the new supplied artwork, not stale screenshots' artwork.
- Prior ETHALA-1.5 Work audit/report if actually accessible; briefs refer to ETHALA-1.5-AUDIT but do not assume a file exists. If unavailable, record the gap and use requirements/current tests/focused reproduction. Don't recommission a redundant broad audit.
- docs/design-studio/legacy-screenshots/: three historical ZIPs, 49 owner, 11 sitter, 6 admin PNGs and two recordings per briefs. These are old ETHALA 1.4 evidence, not proof of current behavior. Briefs warn of private contact/identity/quiz material. Prefer textual indices and fresh synthetic captures. If permitted local inspection is essential, isolate relevant originals outside tracked/served directories, inspect minimally, redact any derivative and keep private. Never transfer raw archives/private values to external tools or shared evidence. The archives already exist in a public repository: report the exposure and recommend owner-led remediation including history where appropriate. Do not delete/rewrite history or change visibility on your own.

Precedence: explicit latest user brief and mandatory product/privacy/safety rules; actual source/tests for implemented behavior; repository workflow and approved design constraints; historical evidence; proposed references. The current mission is ETHALA-1.5 even if inherited documentation mentions 1.0 or 1.7. Do not blindly apply or replay old versions. DESIGN.md is the implemented baseline, not an aesthetic ceiling. Reconcile inconsistencies in evidence; ask only for material unresolved product/brand/scope conflicts. Follow actual native Impeccable approval and evidence contracts, never edit rules to bypass gates.

### Fixed constraints

- Preserve ETHALA name, main logo and approved marks, established premium handcrafted 3D clay art style, primary teal #0B4B46 and terracotta #A84F32. Warm owner and sage sitter foundations are meaningful. Refine supporting tones, proportions, semantic usage, typography, composition and shape language; anchor/logo/style replacement requires explicit approval. Use existing welcome/role/animal/boarding/walking/commitments/application-intro illustrations by their intended purpose. Preserve white rat as alternative, not mouse replacement. No mass artwork regeneration, fake profile photos, invented mascots or new decorative-object asset campaign (deferred to later releases). Restrained original CSS/SVG supporting geometry may be explored. Don't force artwork into every task state.
- Preserve current animal catalogue, services, DZD formatting/rate bounds, hard/soft matching, eligibility and restrictions, admission state machine, locked assessment (no passing mark, retry only under existing permission), private/public separation, approval vs activation, publication visibility, suspension, ongoing arrangements, reviews/moderation and roles. Verify exact behavior in source/tests; no new business policy, ranking, commercial feature or changed eligibility for design convenience.
- Frontend prototype only: no real backend, authentication, SMS, payments, booking, insurance, identity verification, staff review, delivered/read messages, live users or invented trust/availability/metrics. Google/Apple/SMS/admin session remain honest demo behavior. Preserve local-only disclosures, synthetic data, approximate geography, map attribution and existing privacy rules. Correct contradictory copy in all locales against actual behavior. Investigate map remote resources rather than assuming no third-party service. Protect quiz answers and applicant data, do not use real identity/contact information. UI is not security. Major Backend Plan is separate and follows this redesign.
- Preserve FR/EN/AR and Arabic RTL, keyboard/touch/pointer, accessible names, focus, contrast, reduced motion, supported draft/state recovery and PWA. Existing React 18/Vite/TypeScript/Tailwind/Radix/Lucide/MapLibre stack; no Next.js/React 19 or native rewrite. No new dependency, paid service, external private-data transfer, permission escalation, unlicensed font/artwork or deployment without appropriate approval. No implementation commit/push/PR/release without separate explicit permission; publication of this prompt is not such permission.

## 3. Orchestration and continuity

Parent is sole source integration owner. Apply CLAUDE.md mandatory startup: Impeccable first, then emil-design-eng with the same actionable UI target. Follow native modes, playbooks, review dispositions and approval/measurement gates. Use frontend-design for distinctive art direction; ui-ux-pro-max for selective research; animate/choreograph/gestures for scoped motion; web-design-guidelines, break-ui, playwright and compatible vercel-react-best-practices for real review and performance. Use brainstorming, writing-plans, deliver-edge-cases, deliver-acceptance-criteria, test-driven-development and verification-before-completion when relevant. Do not load every skill for every action; mobile-native is not a mandate to change platform.

Use existing agents with scoped task IDs, inputs, output paths, acceptance criteria and bounded turns:
- ethala-creative-director: research and 3 distinct global directions, recommendation and decision packet.
- ethala-visual-identity-designer: coherent graphic language and asset/brand studies after choice.
- ethala-web-ux-architect: route/state inventory, shared architecture, requirements and acceptance.
- ethala-motion-designer: signature/functional motion, storyboard and isolated prototype.
- ethala-web-qa-auditor: independent real browser baseline, captures, traces and regression evidence.
- nidz-color-guardian: independent brand/semantic color/contrast review; code-reviewer: material technical/functional diff review. Resolve actual IDs from frontmatter.
- Official Impeccable asset producer (actual authorized plates only), finish reviewer, motion reviewer, documenter and manual edit applier (only its native live-edit protocol). Preserve native contracts; parent owns comps and integration.

Parallelize independent research/review, not conflicting writes. Reuse evidence and avoid duplicate repository scans, competing creative authorities or redundant concept rounds. If actual invocation unavailable, follow relevant file instructions and report degraded execution; never pretend an agent ran. Maintain a local checkpoint at docs/design-studio/MASTER-EXECUTION-STATUS.md: current phase, exact base, approvals, evidence paths, pending blockers, decisions, scorecard and next action. Update after each milestone; resume rather than replay, including native Impeccable state. Use existing studio records rather than duplicating them. Preparation may write local research and assigned isolated prototypes, not application code. No private data in artifacts. At each phase exit, mark deliverables and actual verification PASS/BLOCKED/NOT TESTED; later phases may refine earlier specifications but cannot silently reverse approvals. If a needed prerequisite is blocked, progress only on independent authorized work and preserve the unresolved gate.

## 4. Phase 01 — Studio preflight

Run actual PREFLIGHT.md; verify 12 agents and 18 Claude skills discoverable/invokable through available listings and harmless targeted invocations (presence alone insufficient; do not run 30 full production tasks just to test discovery), model/effort when exposed, Node/npm/Python, dependencies, browsers and e2e harness, Impeccable context/decision tools, WebSearch/WebFetch, real visual browser access, screenshot/image viewing, motion/trace capture, isolated prototype writes and authorized image generation. Check native or available Impeccable image fallback without reading secrets or triggering paid calls. If feasible start existing local app and capture synthetic desktop/mobile evidence. Verify safe paths and git status.

Report PASS/BLOCKED/NOT TESTED with actual evidence. No installation/escalation during preflight. Honor existing preflight's stop/report: record and pause for acknowledgement/minimal remediation; an explicit continue resumes the next phase. Browser/rendering is essential; do not claim visual proof from text. If image generation unavailable, propose the actual native code-led path with interactive prototypes and existing assets, subject to user agreement and applicable native gates; never fake a comp. Optional unavailable tools need not block unrelated work.

## 5. Phase 02 — Autonomous research and baseline

Do not require the user to manually download visual references. Study all 31 category-specific approved entries (not 31 unique brands) using the six briefs' URLs, official sites, creator portfolios and professional archives such as Awwwards/Behance when the historical reference is more suitable. Use permitted WebSearch/WebFetch and actual browser/Playwright. Reuse visits across categories but record each distinct principle:

- Art direction: Lusion, Apple, Mana, Immersive Garden, Linear, Stripe — focal scale/depth, staging, illustration world, material, precision and editorial rhythm.
- Visual identity: Mastercard, Mailchimp, Headspace, Porto, Spotify, Dropbox — visual grammar, modularity and controlled variation.
- Iconography: IBM Carbon, Google Material — pictograms vs icons, optical consistency and states.
- Typography: Apple, Pangram Pangram, Linear, GOV.UK, IBM Plex, Stripe — display impact, hierarchy and multilingual coherence.
- Motion: Lusion, Apple, Mana, Motion, Emil Kowalski, Rive — signature moments, transitions, shared continuity, micro-interactions and responsive motion.
- UX: Airbnb, Booking.com, Linear, GOV.UK, Notion — synchronized map/list, filters, efficient workspaces, forms/review and navigation.

Record per entry: URL/date, surface, observed visual evidence or text-only/blocked status, concrete observation, principle transferable to ETHALA, intended use, what not to copy, rights/caveats. Open actual images/screens; a search snippet or alt text is not visual inspection. Observe real motion/playback where permitted; stills cannot prove timing or frame pacing. Do not bypass access restrictions or copy third-party assets, exact layouts, colors, code or choreography. No bulk harvesting; link to sources and keep only necessary local/private authorized evidence. Write BENCHMARKS.md and curated MOODBOARD.md. Report unavailable references instead of inventing observations or silently substituting brands. Ask only for minimal necessary evidence if access is materially blocked.

Baseline current branch in parallel: inventory reachable routes, shared primitives, tokens, assets, actual animations and states; capture comparable fresh synthetic desktop/mobile/RTL screens across public/owner/sitter/admin. Use 44 requirements and existing audits/tests to reproduce material uncertain behaviors (map clusters, context, local state, admin transitions, contradictory copy). Record observed bugs vs proposals vs verification tasks and actual performance baseline where available. Historical ZIPs are supporting evidence only. No app changes.

## 6. Phase 03 — Global creative direction and representative trials

Run role-specific AGENT-TRIALS.md exercises in their relevant phases (creative/UX/QA now, identity/motion after selection, official reviewers with genuine evidence); reuse outputs instead of redundant trial projects. Parent and creative director propose three genuinely distinct global worlds within brand anchors. Distinguish thesis, layout, graphic grammar, composition, typographic expression, density and motion, not just palette. Compare equivalent real content and representative surfaces: expressive public entry plus enough owner discovery and professional workspace proof to show the world scales, desktop and mobile. Use actual new assets, synthetic data, realistic localized copy. Evaluate originality, brand fidelity, trust/task clarity, responsive/RTL feasibility, accessibility and performance risk. Recommend one with trade-offs.

Use Impeccable's actual new-work/world/decision workflow; reconcile studio concepts with its native options rather than creating competing approval rounds. Parent owns comps; do not fabricate seeds, render statuses or alter native gates. Show real rendered visual options, not prose-only or borrowed screenshots. These are representative global concepts, not individual designs for every route.

**Gate A — direction choice:** stop and present options/recommendation for explicit user selection. Record actual choice and evidence in DESIGN-DECISIONS.md and native state. No production app edits before approval. Reference selection was not final direction approval.

## 7. Phase 04 — Brand Identity Lab and shared visual language

After Gate A, develop the selected world in a parent-assigned isolated directory under docs/design-studio/prototypes/ (e.g. brand-identity-lab/). Build a coherent browser-openable index with self-contained HTML/CSS/JS/SVG and existing local assets, not a pile of Markdown or unrelated concepts. Include preview instructions, actual desktop/mobile captures, representative multilingual examples and do/don't comparisons. Cover all 14 dimensions:

1. Logo/approved variants: clear space, sizes, backgrounds, no redesign.
2. Palette: anchors, supporting tones, semantic roles and measured contrast.
3. Typography: expressive display/task hierarchy, Readex Pro baseline, real FR/EN/AR shaping, weights, line-height, loading/licensing; new font only with justification/approval.
4. Shape language: original organic geometry, rhythm and radii, optional supporting logo-derived geometry without modifying the logo.
5. Illustration composition: subject scale, crop/safe zones, layering, alpha, responsive placement and exact existing asset roles.
6. Iconography: existing Lucide first, optical alignment, stroke, action vs pictogram, labels, states and appropriate RTL mirroring.
7. Materials/surfaces: purposeful elevation, contrast, texture and depth without heavy fake effects.
8. Recognizable signature graphic principle, not a new mascot/logo or deferred decorative asset project.
9. Common identity differentiated for owner, sitter, admin and neutral public entry.
10. Composition: editorial rhythm, grids, spacing, alignment and purposeful desktop density.
11. Brand and functional motion grammar (tested in phase 06).
12. Actual rendered visual exploration across representative surfaces and states.
13. Proposed visual BRAND-BOOK.md: rules, provenance, examples and approved/proposed/deferred status.
14. Shared design system contract: semantic tokens, type, spacing, shapes, primitives, layouts, component states, accessibility/motion and mapping to existing CSS/Tailwind.

Keep the direction coherent; don't reopen the concept tournament for every ingredient. This phase is specification/prototyping, not production code.

## 8. Phase 05 — Visual composition proof

Use native Impeccable modes and the actual execution path. Persuade/Experience surfaces can be comp-led when authorized image generation exists and the chosen path requires it; Operate/Read surfaces are code-led as the skill specifies. Follow new-work.md, new-work-world.md, visualize.md and new-work-comp.md where applicable. Parent starts native build-phase before relevant comps, opens each image, uses required prompt sidecars and counted decision comp, compares the required three compositions and obtains genuine approval. Measure the selected comp through native spec/region workflow; never use a crop of a comp as production art, invent measurements or force paid image creation. Preserve supplied artwork in visual references and implementation. Use authorized existing assets and native asset workflow; if a required plate/gate cannot be satisfied with existing art, report and seek appropriate decision instead of bypassing. Native spec/plate/hero/responsive/finish gates occur in their proper execution order, not replaced by this document.

For code-led functional surfaces show working isolated responsive prototypes with real controls/synthetic fixtures. Do not generate image comps for every form, dashboard or state. An HTML prototype is not a generated comp; respect the agreed fallback if image generation is unavailable.

## 9. Phase 06 — Motion Lab and integrated visual approval

Motion designer and Emil develop one memorable signature moment proposed from actual ETHALA artwork and the selected world; quieter supporting motion for navigation, selection, filters/dialogs, form feedback, map/list, state transitions and loading where supported. Specify purpose, trigger, start/end state, timing/easing, interruption/reversal, repeat/re-entry, keyboard/touch, offscreen stop, static/reduced-motion equivalent and performance risk. Prefer existing primitives and transform/opacity; Motion/Rive/WebGL are references, not mandatory dependencies. No scroll hijacking, forced waits, flashing, hover-only essentials, blocked input or fake success. Produce executable isolated proof with normal/reduced motion, real captures/traces where available. Don't claim metrics from stills or nominal recording FPS.

**Gate B — system and visual proof:** consolidate the Brand Lab, proposed brand book, representative responsive layouts, motion prototype, feasibility/accessibility and native comp decisions. Critique and correct material defects; get relevant independent reviewers with real evidence. Present integrated visual proposal and obtain explicit user approval of shared identity/system and required comps before production app edits. Close applicable native approval gates at their actual stages; do not conflate them or create new per-screen gates. Record approved/proposed/deferred items. If blocked, preserve checkpoint. Approval of a direction alone is not approval of its realization.

## 10. Phase 07 — Global UX architecture

Reconcile all 44 requirement IDs with actual branch/routes and baseline. Maintain a traceable matrix: ID, status, priority, shared workstream, expected behavior, affected routes, acceptance scenario, evidence/retest. Cover public/auth, onboarding, home, search/map/filter/profile, requests/proposals, local chat, settings/legal, sitter application/assessment/identity/commitments/checklist and status variants, admin overview/list/dossier/decisions/suspension/moderation/session. Distinguish real routes and unsupported capabilities. UX research and representative interaction proof start in phases 02–06; this phase finalizes the full architecture in the selected world, not a new concept round. If the full route inventory reveals a material problem with the approved global system, resolve that conflict before implementation and reopen only the affected approval if necessary:

- Public entry/role choice: memorable composition using new welcome/role art; clear real account actions and language. No false promise.
- Shared responsive wizard/form shell: contextual back/progress, grouped labels/help, required/optional/error states, aligned actions, accessible dialogs, draft recovery, no clipping/sticky overlap. Reuse in owner onboarding and sitter admission.
- Shared navigation/workspace/settings/message/request patterns: explicit home/role/active context, predictable browser back/refresh, scroll/focus and mobile parity; distinguish drafts and actual status. No fictional KPIs or data.
- Strategic owner discovery: persistent desktop map plus independently scrolling results, one query/filter/count/selection state, card/marker highlight and selection sync, accessible clustered-member navigation via mouse/keyboard/touch, restore filters/context/scroll on profile return, mobile list/map toggle with state parity, WebGL/network failure fallback, approximate location/privacy and attribution. Preserve matching, service/rate/date units and actual request context; fitting is not availability.
- Owner profile/request/settings: deliberate hierarchy, service-specific rates, care restrictions, declared availability and provenance, contextual actions, clear draft vs received/sent/accepted categories, local chat and account controls.
- Sitter: calm assessment with actual question count, review/edit then explicit irreversible lock, fictional documents and private/public distinction, commitments, honest pending status, group/scroll/focus restoration and next eligible task, separate approval/profile completeness/activation/publication. Preserve actual admission/rate/eligibility logic.
- Admin: restrained neutral workspace, scanable applications/status/filters, real contextual counts, structured navigable dossier and permitted actions, qualitative assessment with contextual score, required reasons/confirmation where policy requires, privacy/specimen labeling, accepted/suspended and report states, truthful demo session. Preserve ongoing care and moderated rating semantics; no decorative decision animation.

## 11. Phase 08 — Design system and implementation contract

Finalize approved semantic tokens, layout/primitive families, typography, state variants, responsive and RTL rules, motion vocabulary and asset placement; map to actual CSS/components. Consolidate UX dependencies, edge cases, acceptance criteria, requirement matrix, test plan and priority. Plan shared foundations and journey families, not a sequence of independently redesigned screens. Keep direction contract in development-only metadata (never served/bundled). Do not introduce new scope by implementation plan. If materially changing approved system/product, ask at the appropriate boundary; routine scoped decisions remain autonomous.

## 12. Phase 09 — Production transformation

Only after Gates A/B and applicable native approvals. Parent integrates coherent increments: shared tokens/primitives and shells → public experience and illustration use → owner discovery/profile/request → sitter admission/workspace → admin → cross-role consistency/localization. Adapt sequence to real dependencies and native build state; keep existing domain/state modules, semantics, stack and tests. No wholesale rewrite or unrelated refactors. Use TDD for materially changed behavior. Make actual responsive/RTL implementations with optimized assets; don't hide regressions by editing tests. For comp-led surfaces follow native measured spec/plates/hero/responsive/finish path and reviewer dispositions. For code-led surfaces use real rendered checks/interaction tests. Capture after meaningful workstreams, batch corrections from each look. Never assert fidelity from code alone.

## 13. Phase 10 — Independent critique

QA captures comparable before/after, normal/reduced-motion evidence, actual interaction and performance traces. Use official finish/motion reviewer contracts with their required evidence, brand guardian for identity/contrast, code-reviewer for material diffs/logic. Parent cannot substitute self-certification for independent evidence. Review against approved thesis/comp, requirement matrix and QUALITY-STANDARDS.md. Judge public distinction and functional precision, responsiveness and trust. Respect native ship/fix/rebuild/recapture dispositions at actual scope; missing evidence is not a pass. Prioritize material evidence-backed findings, not subjective churn.

## 14. Phase 11 — Refinement

Fix highest-impact defects in batches, recapture/retest affected work. Up to two targeted refinement rounds by default after review, subject to mandatory native gates. If material issues remain, diagnose cause and report minimum remediation/decision; don't loop indefinitely, suppress failures, change policy or declare ship with an open gate. Record before/after evidence and outstanding issues.

## 15. Phase 12 — Final QA, documentation and acceptance

Verify entire supported app, not just landing page. Run actual repository commands with prerequisites: npm run typecheck (not merely tsc --noEmit), npm run lint, npm run build, npm run check:locales, npm run test:unit, npm run test:e2e (dev server when required), existing e2e/audit-layout.mjs per actual usage, targeted new tests and map smoke where feasible. Report commands, exit results, coverage and blockers; do not delete/disable tests. Check diff for unrelated changes, accidental private/binary data and dependency additions.

- Representative widths 320/390/768/1280/1440/1920 where applicable, actual FR/EN/AR and RTL, text zoom 200%, keyboard focus/trap/restore, pointer/touch, accessible names, contrast (WCAG AA normal 4.5:1, qualifying large 3:1; applicable non-text), reduced motion, long/empty/error/loading states where supported, browser back/forward/refresh, role switching and draft persistence. Record actual combinations/engines, not assumed full coverage. No clipped essential controls or unexplained overflow.
- Synthetic public/owner journey, filters, live map/cluster sync and failure fallback, price/service units, profile, requests and supported acceptance/local chat/settings; sitter assessment lock/retry, fictional ID, commitments, profile completion, allowed status/activation, rate/eligibility boundaries and privacy; admin valid/invalid decisions, required reasons, suspension, moderation, session and role separation as implemented. Local UI tests do not prove server security.
- Comparable measured production-build performance per QUALITY-STANDARDS.md: Lighthouse lab Performance >=90, Accessibility and Best Practices >=95 where available (goals not guarantees or conformance claims); field p75 LCP <=2.5s, INP <=200ms, CLS <=0.1 only with sufficient field data. Report actual hardware/emulation, CPU/network/cache, route and repeated runs. Check frame pacing/long tasks, bundle/image/map cost; baseline-driven budgets, low-powered device usability. No fabricated metrics.
- Block release on material trust/privacy/role/eligibility or critical functional/accessibility regression, unresolved mandatory approval/native gate or missing critical evidence. Report a candidate with limitations rather than claim readiness. No backend work or automatic deployment.

Use official documenter to update DESIGN.md according to native refresh/overwrite/merge approval and maintain Studio records/Brand Book as actually approved/implemented; preserve historical decisions. Final report: changed workstreams/files, reference/direction evidence, before/after captures and motion proof, actual test/coverage/metrics, all 44 ID dispositions (implemented / verified-existing / deferred / blocked / not tested with reasons), reviewer dispositions and unresolved issues. Stop for user release acceptance and separate commit/push authorization. Provide a concise user-facing launch/preview command based on the actual repository and available environment; do not claim hosting or deployment. No perfect-score, production-security or exhaustive-coverage claims.

## 16. Objective readiness reporting

After each meaningful phase/discussion, report actual work, evidence paths, decisions made without explicit guidance, limitations and exactly one recommended next step. Keep the same eleven-axis 0–4 preparation scorecard:

1. Agency organization
2. Skills and tools
3. ETHALA illustrations
4. UX redesign requirements
5. Legacy references
6. Visual identity
7. Visual moodboard
8. Final creative direction
9. Motion design
10. Real Claude capabilities
11. Design prototypes

0 = unrealized/unverified; 1 = foundations/principles; 2 = partially prepared; 3 = strong with explicit gaps; 4 = complete for the evaluated scope with evidence. A plan, file or intention alone does not improve execution readiness. Distinguish preparation quality, actual capability and rendered implementation quality. Use the six-dimension QUALITY-STANDARDS rubric for actual work and independent review; no score overrides a blocker. Maintain a resumable checkpoint.

## Launch

When asked to start this Master Design Plan, follow phase 01 first; resume from actual checkpoint if already executed. The user validates the preflight and material global visual decisions, not every individual screen. Work autonomously within each authorized phase. Respect native Impeccable approval/evidence requirements, Gates A/B, product/privacy constraints and publication separation. Do not ask the user to manually collect references, begin production prematurely or replay completed work.
