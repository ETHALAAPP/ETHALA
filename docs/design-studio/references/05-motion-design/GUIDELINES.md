# ETHALA 1.5 — 05 Animation & Motion Design

Status: six reference principles approved by the user: Lusion, Apple, Mana, Motion, Emil Kowalski and Rive. This is a design brief, not approval of specific animations, a new library, a final motion system or production implementation. It complements Categories 01–04. Reference URLs point to the previously selected examples; no recordings or new browser captures are bundled.

## 1. Objective and non-negotiable rules

Make ETHALA feel alive, distinctive, responsive and exceptionally crafted. Create memorable signature moments where appropriate, while keeping everyday marketplace interactions fast, clear and predictable.

- Preserve ETHALA's existing logo, illustration style and approved brand anchors. Extract motion principles from references, not their assets, colors, characters, exact effects or proprietary code.
- Distinguish expressive motion (public entry, storytelling, selected onboarding moments) from functional motion (search, map, cards, filters, forms, navigation and feedback).
- Read `PRODUCT.md`, `DESIGN.md`, `CLAUDE.md`, the approved preceding moodboard categories and the Design Studio motion and quality documents. Audit existing animations, libraries, components and actual rendered behavior before proposing changes.
- Keep product truth, accessibility, privacy, admission rules, FR/EN/AR and RTL intact. An animation must never imply a real booking, payment, verification, availability, insurance or successful action that the prototype cannot substantiate.
- Preserve immediate access to actions and content. No scroll hijacking, forced decorative waiting, essential hover-only interactions, flashing or motion that obscures focus or text.
- Use the existing Impeccable and emil-design-eng workflows, with animate, choreograph and gestures as scoped support. Prefer the current stack and native browser capabilities when appropriate. Motion and Rive are references, not mandatory dependencies. Do not install or adopt new tools without documented need and the appropriate authorization.

## 2. Approved reference 01 — Lusion: signature animation and immersion

Reference: https://lusion.co/

### Study

- A strong visual focal point brought to life through coordinated motion.
- Layered composition, spatial depth and responsive interaction with the environment.
- The relationship between animation and the overall art direction, rather than isolated effects.

### Apply to ETHALA

Propose a memorable signature moment for a suitable public or welcome screen using ETHALA's existing illustrations and original shapes. Explore subtle parallax, layered entrances and limited pointer-responsive details where they reinforce the composition. Ensure the static first view is already complete and visually compelling. Provide touch, keyboard and reduced-motion alternatives; never require pointer movement to access information. Choose the simplest implementation that achieves the approved visual effect. Reserve immersive treatments for surfaces where they support the user's purpose.

### Do not copy

Lusion's 3D objects, artwork, colors, exact scenes, proprietary code or expensive rendering techniques merely to imitate a reference. No mandatory WebGL, canvas or heavy animation library.

## 3. Approved reference 02 — Apple: scrollytelling

Reference: https://www.awwwards.com/inspiration/product-scroll-triggered-animation-apple-airpods-pro
Original brand site: https://www.apple.com/

### Study

- Continuous visual storytelling synchronized with normal scrolling.
- Coordinated timing of text, illustrations and changes in composition.
- A clear sequence with a single focus at each narrative stage.

### Apply to ETHALA

Explore a short public-facing explanation of how the existing marketplace journey works: discovering the service, browsing suitable pet-sitter profiles and understanding the next supported action. Use existing ETHALA drawings to connect the narrative stages. Keep copy concise and truthful. Let visitors skip the story or access the main call to action immediately. Preserve native scrolling, browser navigation, text selection and meaningful reading order. If scroll-linked motion is unsupported or reduced motion is requested, present the same information as an ordinary accessible sequence of sections.

### Do not copy

Apple's product imagery, exact choreography, copy, visual identity or lengthy pinned scroll sequences. Do not present a simulated successful booking or completed care service as a real platform capability.

## 4. Approved reference 03 — Mana: custom graphic transitions

Reference: https://www.awwwards.com/inspiration/bubbly-page-transition-mana-yerba-mate
Project: https://www.awwwards.com/sites/mana-yerba-mate

### Study

- Transitions that emerge from an established brand's visual language.
- Coordinated reveal masks, shapes and illustrations.
- Continuity between sections rather than disconnected decorative effects.

### Apply to ETHALA

Develop a small family of transitions derived from ETHALA's own approved graphic shapes and illustration language. Consider an original reveal for a public section, a restrained illustration entrance and a coherent transition between appropriate entry screens. Coordinate masks, clipping and layer order with responsive composition; ensure no essential content is hidden if animation fails. Handle rapid navigation, interruption and re-entry without leaving overlays, blocked inputs or stale elements. Keep routine workspace transitions short and unobtrusive.

### Do not copy

Mana's bubble shapes, exact transition sequence, characters, colors or graphic identity. Do not insert a full-screen decorative transition into every route change.

## 5. Approved reference 04 — Motion: shared visual continuity

Reference: https://motion.dev/examples/react-modal-shared-layout

### Study

- Shared-layout transitions and the perception that a component changes state without losing its identity.
- Spatial continuity between origin and destination.
- Natural interruption and reversal of transitions.

### Apply to ETHALA

Prototype continuity between a pet-sitter card and its corresponding detail view, between a filter trigger and panel, and between selected map markers and result cards where useful. Preserve stable item identity, selected state, back-navigation and scroll position. The list and map must stay synchronized without animation becoming a second source of truth. On dialogs or overlays, maintain correct focus entry, focus return, Escape behavior and accessible names. Ensure rapid selection changes, map clusters, resizing and keyboard operation work reliably. Use native CSS or the installed animation tools when sufficient; evaluate any alternative against React 18/Vite compatibility, actual performance and integration cost.

### Do not copy

The demo's exact card layout, content or visual style. Do not require Motion as a dependency solely because the technique is illustrated by its examples. Do not animate between unrelated components or expose precise private locations through map effects.

## 6. Approved reference 05 — Emil Kowalski: premium micro-interactions

Reference: https://emilkowal.ski/ui/great-animations

### Study

- Immediate feedback, natural easing and appropriate duration.
- Interruptible animations that respond to the current interaction state.
- Motion that clarifies what changed and helps the user maintain context.

### Apply to ETHALA

Refine buttons, selection controls, favorites where supported, menus, filter panels, dialogs, form feedback and navigation. Establish a coherent timing/easing vocabulary rather than choosing a different curve for every component. Provide immediate visual feedback on input, avoid delaying actions for animation, and distinguish actual asynchronous progress from decorative feedback. Test repeat clicks, fast toggling, cancellation, keyboard activation, focus retention and touch behavior. A rejected or unavailable action must not display false success. Follow the installed emil-design-eng guidance and reuse existing primitives.

### Do not copy

Exact component styling or animation values without adapting them to the context. Avoid gratuitous bounce, overshoot, prolonged easing and decorative effects on high-frequency actions.

## 7. Approved reference 06 — Rive: interactive existing illustrations

Reference: https://rive.app/use-cases/websites

### Study

- State-driven illustrations that react to user actions.
- Clear relationships between visual states, triggers and transitions.
- Reusable animation assets that preserve a consistent character identity.

### Apply to ETHALA

Explore subtle movement of existing animal illustrations and original decorative details, such as a gentle idle motion, a small welcome reaction or a truthful confirmation-state illustration. Preserve the current drawing style, silhouettes, proportions and approved color roles. Inventory the actual source assets; determine whether their layers can be animated without redesigning them. If source separation is unavailable, prefer safe whole-object movement or propose an original, style-consistent derivative for approval. Specify state transitions, triggers, replay and stopping behavior, offscreen handling and a static alternative. Use a real available production capability if needed; otherwise provide an honest prototype or asset brief. Rive is optional and must be justified before adoption.

### Do not copy

Rive demonstration characters, exact animations, third-party assets or illustration styles. Do not install a runtime or claim that interactive assets have been generated without verifying the tools and files.

## 8. Motion hierarchy by surface

| Surface | Intended intensity | Purpose |
| --- | --- | --- |
| Public landing or entry | Expressive, one focal signature moment | Memorable first impression and brand storytelling |
| Welcome and onboarding | Selectively expressive | Orientation and clear next steps |
| Sign-in and account forms | Restrained | Feedback, focus and validation |
| Sitter discovery and desktop list/map | Functional and fast | Selection, spatial continuity and state changes |
| Map and clustered results | Precise and interruptible | Synchronization, context and navigation |
| Profiles | Subtle | Continuity and readable information |
| Dashboards and administration | Minimal | Clarity and efficient task completion |

This hierarchy is a proposed planning rule, not approval of specific effects or new routes. Use motion only where it improves the actual surface.

## 9. Expected deliverables and agent responsibilities

The Creative Director defines the signature visual intent; the Motion Designer specifies choreography and prototypes; the Visual Identity Designer defines original animable assets; the Web UX Architect defines interaction states and accessible behavior. The parent owns implementation with Impeccable and Emil. Web QA captures reproducible evidence; the official Impeccable Motion Reviewer independently evaluates the results using its native evidence contract. The Brand Guardian and Finish Reviewer check relevant identity and visual craft.

- **Baseline audit:** existing animations, dependencies, actual rendered interactions and performance risks. Mark missing screenshots, traces and untested behavior explicitly.
- **Motion specification:** purpose, surface, trigger, starting/ending states, keyframes or property changes, duration, easing, interruption/reversal, keyboard/pointer/touch behavior, reduced-motion equivalent and intended performance budget for each pattern. Numeric values are proposals until tested.
- **Signature prototype:** one standalone interactive study using ETHALA's actual visual language, plus a static/reduced-motion treatment. Use the parent-assigned isolated prototype directory under the existing Studio workflow. Do not change production code during reference selection.
- **Functional prototypes:** representative card/detail or filter transition, map/list selection feedback, and a small set of micro-interactions. Use synthetic data and preserve actual product semantics.
- **Asset plan:** inventory reuse/refine/create, source-layer availability, required formats, provenance and actual generation or preview status. Do not claim unproduced assets exist.
- **Implementation and validation plan:** existing tools first, scoped changes, before/after captures and relevant regression tests. Provide normal and reduced-motion recordings/filmstrips and traces as required by the official motion review workflow.

## 10. Acceptance criteria

- ETHALA remains visually recognizable. No borrowed illustrations, exact choreography, unauthorized logo change or unapproved palette change.
- Signature motion has a clear purpose and supports the approved art direction; routine interactions remain quick, readable and unobtrusive. No animation blocks essential content or actions.
- Functional state changes remain correct during rapid input, repeated activation, interruption, reversal, resize, back/forward navigation and cancellation. No stale overlay, focus loss or state divergence between list and map.
- Pointer, keyboard and touch alternatives work. Focus order and visibility, accessible names, dialog semantics, text legibility and RTL behavior remain intact. Reduced-motion mode provides an appropriate non-motion or restrained equivalent; no essential information depends on animation.
- Test representative desktop and mobile viewports and FR/EN/AR where relevant. Verify no unintended overflow, layout jumps, clipping or hidden controls. Include normal and reduced-motion capture evidence.
- Prefer transform/opacity for suitable effects, avoid avoidable layout thrashing and long tasks, and suspend unnecessary offscreen or background animation where practical. Respect the Studio quality goals and compare real traces under documented conditions. Aim for smooth frame pacing at the device's refresh rate (approximately 16.7 ms per frame at 60 Hz); this is a target, not a measured result or a universal hardware guarantee.
- Do not add dependencies without an evidenced benefit, compatibility and cost review, and appropriate authorization. Measure relevant bundle and interaction changes where tools are available.
- Run relevant existing project checks and independently review actual motion captures. Missing tools, measurements, browser coverage or reviewer evidence are explicitly reported; do not equate a static mockup with a successful animation test.

## 11. Scope and approval record

Approved principles only: Lusion — signature animation and immersion; Apple — scrollytelling; Mana — custom graphic transitions; Motion — shared visual continuity; Emil Kowalski — premium micro-interactions; Rive — animation of existing illustrations. Bruno Simon is not part of the approved selection.

No animation, timing curve, new library, asset, final prototype or production implementation is approved by this reference selection. The links are pointers to the selected examples, not new browser recordings or independently measured performance results. Combine these principles with the approved earlier categories and ETHALA's actual visual identity before proposing the final direction. No application modification, commit or GitHub push is included in this document.
