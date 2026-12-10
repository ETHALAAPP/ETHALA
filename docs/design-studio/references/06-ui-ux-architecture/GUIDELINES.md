# ETHALA 1.5 — 06 UI/UX Architecture & Web-First Experience

Status: five reference principles approved by the user: Airbnb, Booking.com, Linear, GOV.UK and Notion. This is a reference brief, not approval of a final layout, new product features or implementation. It completes the six moodboard categories. Reference links are provided for study; no screenshots or live browser test results are bundled.

## 1. Objective and non-negotiable rules

Transform ETHALA into an intentionally designed web-first marketplace that makes effective use of desktop screens, while preserving an excellent tablet and mobile experience. Combine visual precision with straightforward navigation, discovery and task completion.

- Preserve ETHALA's existing logo, illustration style and approved brand anchors. Extract interaction and information architecture principles, not another product's colors, artwork, exact layouts, commercial policies or proprietary code.
- Read `PRODUCT.md`, `DESIGN.md`, `CLAUDE.md`, the other five approved moodboard categories and the Design Studio quality and workflow records. Inspect the actual application and current release rules before proposing changes.
- Preserve product truth, role boundaries, admission and publication requirements, privacy, safety, accessibility, FR/EN/AR and RTL. Never imply real booking, payment, availability, insurance, verification, reviews or messaging that the current prototype cannot substantiate.
- Audit the complete application for web usability, including public, owner, pet-sitter and admin journeys. The discovery examples are priorities, not an exhaustive list of defects.
- Design for mouse, keyboard, trackpad and touch. Do not merely stretch the mobile interface to desktop. Preserve meaningful mobile behavior and all existing supported journeys.
- Use existing React 18/Vite architecture, components, routing, state and semantic design tokens where appropriate. Avoid introducing dependencies or new business rules without authorization. Follow Impeccable and emil-design-eng workflows and the relevant existing QA skills.

## 2. Approved reference 01 — Airbnb: unified list and map discovery

Reference: https://www.airbnb.com/

### Study

- A split-view search workspace on desktop, combining results with geographic context.
- Persistent map visibility and independent scrolling of the results.
- A common search and filter context, with recognizable relationships between result cards and map markers.

### Apply to ETHALA

Design a unified desktop discovery experience combining the existing pet-sitter exploration and map journeys. Keep search criteria, filters and selected profile synchronized through a single source of truth. Define how card selection, marker selection, hover and keyboard focus relate to one another; selection must also be available without hover. Keep the map visible while the result pane scrolls, with clear map controls and an accessible full-map option if consistent with the approved brief. Preserve a usable list/map switching experience on narrow screens and determine tablet behavior from actual content widths.

Handle overlapping or clustered pet-sitter markers with clearly labeled previous/next controls for desktop as well as existing supported gestures on touch. Ensure all relevant profiles are reachable without relying on swiping alone. Preserve useful search context when opening a profile and returning, and define back/forward, resize and refresh behavior consistent with the application's persistence rules. Never expose exact private addresses or infer availability from an illustrative map marker. Only display pet-sitters eligible under existing product rules.

### Do not copy

Airbnb's branding, exact card layouts, badges, pricing conventions, reservation policies, imagery or proprietary map behavior. Do not introduce real booking or availability functionality from this reference. No new map provider is mandated.

## 3. Approved reference 02 — Booking.com: structured filters

Reference: https://www.booking.com/

### Study

- Organizing search criteria into meaningful, recognizable groups.
- Making active filters visible and easy to change or clear.
- Helping users narrow results and compare relevant information efficiently.

### Apply to ETHALA

Audit the existing filter inventory and group supported criteria according to their actual purpose. Make selected filters, reset controls and relevant result feedback clear and consistent across list and map. Preserve current search semantics and rate constraints; format prices consistently with the selected language and existing product rules. Design compact desktop controls and a reachable mobile filter presentation. Cover empty results, unavailable criteria, rapid changes, cancellation and reset behavior. If filtering is deferred or applied immediately, make that behavior clear and use one consistent state model. Do not silently discard selections during navigation or viewport changes.

### Do not copy

Booking.com's dense visual presentation, urgency messages, promotions, discounts, scarcity claims, rankings or accommodation-specific filters. Do not invent unsupported filters, result counts or service availability.

## 4. Approved reference 03 — Linear: professional workspaces

Reference: https://linear.app/now/how-we-redesigned-the-linear-ui
Original product: https://linear.app/

### Study

- Clear navigation hierarchy and a focused main content area.
- Consistent component placement, visual density and action priority.
- Precise layouts for complex information and efficient task-oriented interactions.

### Apply to ETHALA

Improve existing pet-sitter and admin workspaces with coherent navigation, appropriate information density, consistent status presentation and clear primary/secondary actions. Give each screen a recognizable purpose and a predictable route back to its parent or workspace home. Consider contextual details panels only when they improve an existing task and preserve accessibility. Reuse coherent layouts and component primitives rather than inventing a new visual pattern for every route. Maintain permission and role boundaries and distinguish declared information from information verified by ETHALA. Ensure keyboard access, focus visibility and responsive adaptation.

### Do not copy

Linear's dark theme, exact interface, issue-tracking concepts, shortcuts or information architecture that does not correspond to ETHALA's workflows. Do not add an unnecessary dashboard hierarchy or expose admin functions to other roles.

## 5. Approved reference 04 — GOV.UK: accessible forms and journeys

Reference: https://design-system.service.gov.uk/patterns/
Relevant pattern: https://design-system.service.gov.uk/patterns/check-answers/

### Study

- Clear questions, labels, instructions and error recovery.
- Dividing long journeys into understandable steps where appropriate.
- Reviewing and correcting answers before a consequential submission.

### Apply to ETHALA

Audit registration, sign-in, profile editing and sitter application forms, including validation and review steps. Preserve mandatory fields, eligibility requirements, existing state transitions and the distinction between local prototype behavior and future server enforcement. Organize long forms around actual user tasks; use progress indicators only where meaningful. Provide specific, localized error messages associated with fields, accessible error summaries when appropriate, logical focus behavior and clear instructions. Preserve entered values during supported back-navigation and recoverable failures, subject to existing privacy and persistence rules. Make corrections easy before submission; prevent accidental duplicate submissions where relevant. Do not imply that client-side validation guarantees server-side authorization or real verification.

### Do not copy

GOV.UK's administrative visual identity, typography or exact page layouts. Do not simplify forms by removing legally or product-required steps, or add new identity collection requirements without approval.

## 6. Approved reference 05 — Notion: navigation and orientation

Reference: https://www.notion.com/help/navigate-with-the-sidebar
Original product: https://www.notion.com/

### Study

- A recognizable navigation structure and clear current location.
- Predictable access to workspace-level destinations.
- Contextual orientation when moving between different screens or sections.

### Apply to ETHALA

Inventory actual routes and navigation controls for public, owner, pet-sitter and admin contexts. Ensure users can reach the appropriate home or workspace landing page and understand their current location. Resolve missing or confusing return paths; distinguish browser back from explicit navigation to a workspace destination. Use consistent labels, active states, accessible names and relevant context indicators. Adapt menus for desktop, tablet and mobile, avoiding hidden or hover-only essential actions. Test deep links, back/forward navigation, relevant refresh behavior, role switching where already supported and Arabic RTL ordering. Do not expose destinations or data outside the active user's permitted context.

### Do not copy

Notion's document tree, nested page system, branding or exact sidebar structure. Choose navigation suitable for a pet-care marketplace, not a document editor.

## 7. Web-first architecture priorities

| Area | Expected direction |
| --- | --- |
| Public entry and account access | Clear orientation, accessible primary actions and coherent desktop composition |
| Owner discovery | Unified desktop list/map, shared filter state, accessible profile selection, responsive list/map fallback |
| Profile detail | Clear information hierarchy and predictable return to discovery context |
| Pet-sitter workspace | Task-oriented navigation, readable statuses, efficient desktop layouts |
| Registration and application | Clear steps, validation, correction and truthful submission states |
| Administration | Efficient role-restricted workflows, clear actions and predictable navigation |
| Cross-cutting behavior | Keyboard, mouse, trackpad and touch parity; FR/EN/AR and RTL; accessibility, privacy and performance |

These are architecture goals, not approval of specific new screens or a fixed layout. Choose breakpoints and layout proportions from actual content and tested behavior, rather than treating a sample wireframe as final design.

## 8. Expected deliverables and agent responsibilities

- **Web UX Architect:** route and journey inventory, evidence-based issues, prioritized responsive architecture, desktop/tablet/mobile wireflows, state relationships, edge cases and measurable acceptance criteria. Distinguish existing behavior from proposals.
- **Creative Director and Visual Identity Designer:** align the chosen architecture with the approved artistic direction and existing ETHALA visual language. Keep functional areas calm, readable and consistent.
- **Motion Designer:** define purposeful transitions for selection, panels, filters and navigation, using the approved Category 05 motion principles without creating another source of application state.
- **Parent Claude session:** reconcile the six approved reference categories, select an appropriate Impeccable/Emil workflow, preserve approval boundaries and own all application implementation. Use the assigned isolated prototype directory for early experiments and synthetic data.
- **Web QA Auditor:** capture actual before/after browser evidence, reproduce navigation and interaction issues, and report viewport, browser, locale, role, expected/actual outcome, artifact paths and remaining coverage gaps.
- **Code Reviewer, Brand Guardian and official Impeccable reviewers:** independently verify relevant product behavior, identity, accessibility, visual craft and motion evidence. Parent resolves findings and retests.

Deliver a prioritized audit, responsive wireflows, interaction/state specification, acceptance scenarios, a scoped implementation plan and a verification report. Avoid duplicate full-repository scans and unsupported claims. If tools or evidence are unavailable, report the blocker.

## 9. Acceptance criteria

- Every inspected route has an understandable navigation path and appropriate return/home controls; test actual supported roles and direct-entry routes.
- Desktop discovery uses available space effectively. The result pane can scroll without losing the map; cards and markers remain synchronized after filtering, selection changes and relevant navigation. Desktop clustered results have usable controls beyond swipe gestures.
- Mobile and tablet discovery remain usable; switching viewport or list/map mode does not create contradictory state. No unintended horizontal overflow, clipped content, nested-scroll traps or inaccessible controls at representative widths.
- Filters reflect the actual query and can be changed and reset; empty/loading/error states are clear where applicable. No fabricated results, ratings, availability or pricing claims.
- Forms retain required business validation and state transitions. Errors, correction, confirmation and recovery behave truthfully and are accessible. Test keyboard navigation, focus, dialog behavior and relevant repeated submissions.
- Existing eligibility, role permissions, privacy protections and location precision rules remain intact. No real personal data in prototype fixtures or test captures.
- Test FR, EN and AR/RTL, representative desktop/tablet/mobile viewports, keyboard and pointer/touch interactions, and reduced motion. Record the actual browser engines and combinations tested, not presumed compatibility.
- Compare real performance and layout evidence with the baseline using the Studio quality standards. Run relevant project commands: `npm run typecheck`, `npm run lint`, `npm run build`, `npm run test:unit`, `npm run check:locales`, and `npm run test:e2e` with the required local server. Use the existing layout audit where appropriate. Report unrun or blocked checks rather than claiming a pass.

## 10. Scope and approval record

Approved principles only: Airbnb — unified list/map discovery; Booking.com — structured filters; Linear — professional workspace organization; GOV.UK — form and journey improvement; Notion — navigation and orientation. Google Maps and Zillow are not part of the approved reference selection.

This brief does not approve an exact layout, a new library, new product functionality or a final artistic direction. Links are study references, not newly captured screenshots or independently verified browser-test results. Reconcile these principles with Categories 01–05 and the existing product before final design selection. No application modification, commit or GitHub push is included in this document.
