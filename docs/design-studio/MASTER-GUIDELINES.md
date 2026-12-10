# ETHALA 1.5 — Master Design Guidelines

**Status:** 31 approved reference principles across six categories. The references are approved as methods to study, not as a final artistic direction, design system, dependency list, or authorization to implement. This index synthesizes the six original briefs, which remain authoritative for their detailed scope. Reference URLs are included in those files; no screenshots, videos or third-party production assets are bundled. Visual inspection and runtime verification remain pending.

## 1. North star and boundaries

Make ETHALA a distinctive, premium, web-first pet-care marketplace: a memorable public-facing experience, with calm, precise, accessible task-oriented discovery, profiles, forms and workspaces. Use existing ETHALA illustrations, logo and visual language as the starting point. Learn transferable techniques from outstanding design across industries, not the appearance of pet-care competitors or any other reference brand.

- Preserve the name, primary logo, established drawing style and approved teal/terracotta anchors. The documented baseline is primary #0B4B46, terracotta #A84F32, ink #18211F, owner ground/surface #F5E7D6 / #FFF9F2 and sitter ground/surface #E3EEE9 / #F7FBF9. Verify against the latest approved rules and actual code. Propose restrained palette refinements separately; do not assume approval.
- Never reproduce another brand's artwork, photographs, logo, characters, palette, typography, exact composition, choreography or proprietary code. Reference assets are study material; verify rights before storage, redistribution or reuse.
- Keep product truth, safety, privacy, existing roles, admission/publication and rate rules intact. Never imply actual verification, booking, availability, reviews, payments, insurance or messaging that the prototype cannot substantiate. Protect precise private locations; use synthetic data in tests and prototypes.
- Preserve FR/EN/AR, Arabic RTL, accessibility and mobile usability. Desktop must be intentionally designed, not a stretched mobile layout. Work with the current React 18/Vite stack, existing components and relevant skills. New fonts, tools and dependencies require justification, compatibility, licensing/cost review and appropriate authorization.
- No application implementation during reference selection. No commit, push or GitHub modification without the user's explicit permission. Keep proposed, approved and implemented decisions distinct.

## 2. Reading order and approved reference matrix

Read this document once for the common rules. Load only the relevant category briefs for a specialist assignment. The parent reconciles all six for a major redesign. Repeated brands are intentional: the approved principle differs by category. The 31 entries below are category-specific selections, not 31 unique brands.

| Category (open detailed brief) | Approved reference | Transferable principle |
| --- | --- | --- |
| [01 — Art direction](references/01-art-direction/GUIDELINES.md) | Lusion | Memorable first impression, focal composition, spatial depth |
| 01 | Apple | Intentional staging, scale, negative space and layering |
| 01 | Mana | Integrate existing drawings into a living visual world |
| 01 | Immersive Garden | Restrained material, texture, relief and depth |
| 01 | Linear | Precise alignments, proportions, hierarchy and component consistency |
| 01 | Stripe | Varied asymmetric compositions and original section transitions |
| [02 — Visual identity](references/02-visual-identity/GUIDELINES.md) | Mastercard | Derive supporting graphic forms from the existing logo, if suitable |
| 02 | Mailchimp | Make existing illustrations part of the experience |
| 02 | Headspace | Create an original, coherent family of shapes |
| 02 | Porto | Build a small modular graphic library |
| 02 | Spotify | Refine color relationships, proportions and contrast, not brand identity |
| 02 | Dropbox | Diverse compositions governed by a common visual system |
| [03 — Iconography](references/03-iconography/GUIDELINES.md) | IBM Carbon | Distinguish functional icons from expressive service pictograms |
| 03 | Google Material | Optical precision, consistent sizes, weights, alignment and states |
| [04 — Typography](references/04-typography/GUIDELINES.md) | Apple | Strong, readable headline focal point |
| 04 | Pangram Pangram | Expressive typography as a composition tool |
| 04 | Linear | Precise information hierarchy in dense interfaces |
| 04 | GOV.UK | Reusable semantic type scale and predictable roles |
| 04 | IBM Plex | Script-appropriate Latin/Arabic optical harmony |
| 04 | Stripe | Contrast and hierarchy of messages, support text and actions |
| [05 — Motion design](references/05-motion-design/GUIDELINES.md) | Lusion | One purposeful, immersive signature moment |
| 05 | Apple | Short, accessible scroll-linked storytelling |
| 05 | Mana | Original graphic transitions using ETHALA's own shapes |
| 05 | Motion | Shared visual continuity between related component states |
| 05 | Emil Kowalski | Immediate, natural, interruptible micro-interactions |
| 05 | Rive | State-driven animation of existing illustrations |
| [06 — UI/UX architecture](references/06-ui-ux-architecture/GUIDELINES.md) | Airbnb | Unified desktop list/map discovery with shared state |
| 06 | Booking.com | Structured, visible, editable and resettable supported filters |
| 06 | Linear | Clear professional workspace hierarchy and task efficiency |
| 06 | GOV.UK | Accessible forms, error recovery and review/correction |
| 06 | Notion | Orientation, predictable navigation and return/home paths |

Only these references are approved in their respective categories. Do not reintroduce unselected examples as approved. Motion and Rive are optional techniques, not mandatory runtime libraries; IBM Plex and Material are not mandatory fonts or icon libraries.

## 3. Conflict resolution and cross-category integration

Authority: follow the latest explicit user brief and mandatory product/safety rules; read repository-root PRODUCT.md, CLAUDE.md and DESIGN.md for actual scope, workflow and implemented baseline. Respect Impeccable's native approval/evidence requirements. The detailed reference briefs determine the scope of their own category. This master is a routing and synthesis layer, not a replacement for them. If an actual conflict cannot be resolved within the approved scope, report it instead of silently overriding a rule.

| Apparent tension | Resolution |
| --- | --- |
| Spectacular art direction versus task speed | Expressive public/welcome surfaces; restrained functional interfaces. Content and primary actions must work without animation. |
| Graphic creativity versus established identity | New original supporting shapes and compositions may extend existing artwork; no new primary logo or unrelated drawing style. Category 03 is limited to the two selected icon/pictogram methods. |
| Palette refinement versus approved anchors | Audit semantic tokens and contrast in owner, sitter and neutral spaces. Propose secondary-tone refinements with evidence; preserve anchors until authorized. Do not confuse UI --accent and --brand. |
| Large expressive type versus multilingual clarity | Reserve expression for suitable surfaces; semantic headings, actual readable text, correct Arabic shaping/RTL and responsive wrapping take precedence. No forced new font. |
| Immersive motion versus accessibility and performance | No scroll hijacking, forced delays or essential hover-only behavior; immediate actions, interruptibility and reduced-motion equivalents. Existing/native tools first; heavy effects need justification. |
| New desktop discovery versus mobile and product truth | One source of truth for supported query, selection and filter state; persistent map and independently scrolling results on desktop; usable list/map fallback on narrow screens. No invented availability or location precision. |
| Consistency versus variety | Shared component, type, color and graphic rules; vary composition by purpose, not by inventing separate brand systems for each role. |

The three release goals are complementary: whole-application web usability, premium visual quality, and unified desktop discovery. Discovery is a priority, not the entire audit. Evaluate public, owner, sitter and admin routes, with role restrictions. Ensure clustered results are navigable without swipe-only controls, home/return navigation is clear, and search context survives supported navigation. Preserve existing business semantics; any new feature or policy requires its own approval.

## 4. Agent routing and coordination

The parent Claude session owns scope, integration, permissions, approvals and final verification. Use existing Impeccable/Emil workflows; do not dispatch all agents for every task. Read only the relevant category briefs and evidence. Reuse captures and checks. Official agents retain their native input/output contracts.

| Agent (stable ID) | Priority categories | Handoff |
| --- | --- | --- |
| ethala-creative-director | 01, 02, 04; consult 05/06 | Distinct concepts, reference observations, visual intent and tradeoffs |
| ethala-visual-identity-designer | 02, 03; consult 04/05 | Asset inventory, original graphic/shape/icon studies, type/illustration relationships |
| ethala-motion-designer | 05; consult 01/02/06 | Motion purpose, states, timing, fallback, prototype and capture recipe |
| ethala-web-ux-architect | 06, 04; consult 03/05 | Route inventory, responsive wireflows, state model, edge cases and acceptance criteria |
| ethala-web-qa-auditor | 06, 05; relevant 01–04 | Real browser evidence, accessibility, responsive behavior, traces and regression results |
| nidz-color-guardian (Brand Guardian) | 02, 03, 04 | Approved identity, semantic colors and evidence-based contrast/consistency |
| code-reviewer | 06 and relevant changed categories | Material diffs, logic, privacy, regression and gate evidence |
| impeccable-asset-producer | 01–03, 05 as relevant | Actual authorized production assets from measured comp/spec |
| impeccable-finish-reviewer | Relevant 01–06 | Independent rendered craft review using native evidence contract |
| impeccable-motion-reviewer | 05 | Independent normal/reduced-motion capture review |
| impeccable-documenter | Relevant approved and shipped categories | Document implemented design system and deliberate decisions |
| impeccable-manual-edit-applier | Assigned live manual-edit task only | Native edit protocol; not a general design or review role |

## 5. Execution sequence (when authorized)

1. Preflight: use existing `PREFLIGHT.md`; verify actual agent/skill discovery, browser, web and asset/prototype capabilities. Reference selection proceeded before this check; it is still pending. Do not install or claim missing tools work.
2. Baseline: inventory assets, tokens, type, icons, motion, routes and journeys. Capture representative actual ETHALA screens and defects, including desktop and mobile. Check supported locale and role states; record coverage gaps.
3. Study approved references: inspect linked visuals and motion when available; record source/date, what was actually observed, transferable principle and exclusions. Stills cannot establish animation or performance. Use existing studio BENCHMARKS.md and MOODBOARD.md when available; keep missing visual evidence explicit.
4. Concepts: develop three coherent original directions spanning the six dimensions, using the existing ETHALA identity. Compare equivalent screens, trust, originality, task usability, responsiveness and feasibility. Present choices for user selection and follow the real Impeccable comp approval gates; no final direction is approved yet.
5. Specification: after direction selection, define identity, typography, icon roles, responsive UX and motion contracts. Assign small isolated prototypes if needed; use synthetic data. Resolve edge cases and acceptance scenarios before application edits. Parent integrates only authorized changes.
6. Production and refinement: parent implements in scoped increments with Impeccable and Emil, using official asset workflow where applicable. Independently capture, review, fix and retest material issues within the existing Studio bounded refinement process. Record durable decisions and implemented system, not unverified proposals.

## 6. Acceptance and evidence

Use the existing `QUALITY-STANDARDS.md` for detailed targets and `AGENT-TRIALS.md` for scoped trials. Goals are not measured achievements. Prioritize the following release gates:

- Originality and brand fidelity: distinct focal composition, existing identity recognizable; no copied assets or unauthorized brand change. A coherent system of expressive public surfaces and calm task-focused screens.
- Typography and iconography: semantic reusable roles, optical consistency, clear focus, accessible names and appropriate hit areas; no essential clipping or overflow. Test actual FR/EN/AR, RTL, text resizing and representative desktop/tablet/mobile widths. WCAG AA text contrast 4.5:1 normal, 3:1 qualifying large text; applicable non-text contrast checked, not guessed.
- Web experience: verified home/return paths, usable filters, synchronized map/list and accessible cluster navigation; predictable back/forward, resize and supported refresh; accessible forms and error recovery. Existing role, privacy, eligibility and product rules remain intact. No detected critical regressions in tested flows.
- Motion and performance: immediate controls, interruptible state changes, normal and reduced-motion alternatives, no unintended layout shifts or blocked input. Compare real traces under documented conditions; performance thresholds in existing quality standards are goals, not proof of field results.
- Verification: run relevant `npm run typecheck`, `npm run lint`, `npm run build`, `npm run test:unit`, `npm run check:locales`, `npm run test:e2e` (with required dev server), and existing layout audit where appropriate. `tsc --noEmit` alone is not the project typecheck. Record actual browser, viewport, locale, role, evidence and command results. State blocked or unrun checks; no fabricated screenshot, metric or pass.

## 7. Package status

All six selected-reference briefs are preserved unchanged. This master adds common routing and reconciliation, not new artistic approvals. The reference selections are complete; final visual moodboard, screenshots/recordings, concept selection, tool preflight and actual verification remain pending. No repository update is included in this package.
