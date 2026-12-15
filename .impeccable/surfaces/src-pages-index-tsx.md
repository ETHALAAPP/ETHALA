---
version: 1
slug: "src-pages-index-tsx"
primary_target: "src/pages/Index.tsx"
related_targets: ["src/App.tsx"]
---

Scope: the whole ETHALA 1.5 app (public entry and role choice, owner discovery/profile/request, requests and local messages, settings and legal, sitter admission and workspace, admin demo). Master brief: docs/ETHALA-1.5-MASTER-DESIGN-PROMPT.md; checkpoint: docs/design-studio/MASTER-EXECUTION-STATUS.md.
Modes: Persuade for public entry (/welcome, /start); Operate for discovery, map/list, forms, requests, messages, settings, the sitter workspace and admin (admin deliberately restrained); Read for help and policies.
Audience/job: Algerian owners, mobile-first and increasingly on desktop, anxious about handing over an animal; sitters presenting their care honestly and passing admission; a demo admin reviewing applications. Task: find, understand, trust, request; apply, finish, activate; review.
Constraints: frontend prototype, no backend; every simulated step labelled at full weight; trust provenance and no invented trust, availability or metrics; fr/en/ar with Arabic RTL; ETHALA name and logo, primary #0B4B46 (only action colour, pills) and terracotta #A84F32 pinned; warm owner (#F5E7D6) and sage sitter (#E3EEE9) grounds are pinned brand foundations, so the detector's cream-palette warning does not apply to them; supplied 3D clay artwork used by its catalogued purpose (design/asset-library/ASSET-CATALOG.md); React 18 + Vite + Tailwind + Radix + Lucide + MapLibre, no new dependency without approval.
Build path: code-led (user decision 2026-12-10: no authorized image generation; interactive HTML/CSS/SVG prototypes with existing ETHALA illustrations, captured in a real browser). Decision rounds use the structured question tool with sent captures, because the decision page cannot be served from this remote session.
Decision round: Gate A closed 2026-12-11, the user chose « Le Fil » (Impeccable's pick) over Atelier (assigned), La maison en coupe (challenger) and the category standard. Prototype: docs/design-studio/prototypes/p03-directions/le-fil/ (decision sketch .impeccable/mocks/decision/le-fil.html). Gate B closed 2026-12-11, approved with conditions (docs/design-studio/GATE-B.md §9): sharper type hierarchy and density; discovery map with compact cartouches only, details in the list, two-way list/map/filters sync; welcome-woman stays the hero, then the two journeys joined by the thread; role choice on the welcome screen; tracking as a rail. Finish bar: flawless consistency, mobile ergonomics, accessibility, fluid interactions and performance, no superfluous sophistication. Refinements proven in docs/design-studio/prototypes/p05-composition/ (entry/, owner/discovery.html, shared/system.css type scale).

## Direction contract

THESIS: care is a thread passed from hand to hand. One continuous terracotta line joins owner, animal and sitter; the same line becomes the list↔map selection tick and the admission rail. It refuses the category default of a photo-card grid, star ratings and a search-bar hero.

OWN-WORLD: pinned grounds (owner #F5E7D6/#FFF9F2, sitter #E3EEE9/#F7FBF9, entry paper #F5F3EF), ink #18211F, teal #0B4B46 pills as the only action. Terracotta #A84F32 thread, knots and ticks, one thread per surface, never the only mark of a selection or a state (guardian ruling pending). Readex Pro with a bold/light split inside a headline; clay artwork; ink outline for selection; a basted dotted segment for what is locked.

STORY: the visitor sees a woman and her animals already linked, follows the thread from her hand down to two chapters (the animals' bowl on the owner side, the sitter's hand filling it on the other), understands that ETHALA finds someone near and suited or lets them offer care, trusts it because every status is written and sourced, and opens an account or chooses a journey.

FIRST VIEWPORT: /welcome at 1440: headline (display, split bold/light), subtitle and the « Ouvrir un compte » / « Se connecter » pills, vertically centred at the start; the welcome-woman-dogs-cat picture whole at the end, 56 px above the fold, the thread starting to fall from under her hand into that strip. Below the fold: « Par quoi commencer ? » + register.intro, then two offset chapters on the owner and sitter grounds (cols 1–9 and 4–12), each with its picture rising out of the band and one 56 px teal arrow; the thread loops once in the free columns, runs under the paws to the bowl, then into the scoop in the sitter's hand. At 390: copy, full-width pills, the hero picture, the thread in the end margin, each chapter picture above its copy. Proof: docs/design-studio/prototypes/p05-composition/entry/welcome.html.

FORM: « Le Fil », position 1 of 7 on the ordered list, seed:44d7814e9fd7a71b. Signature interaction « Passer le fil »: the stroke falls to the fold on load, then draws a section at a time as the reader reaches the journeys' title, the owner chapter and the sitter chapter (420–1100 ms each, cubic-bezier(0.65,0,0.35,1), retargeted never restarted), once per session; the art starts visible and only rises 12 px; with reduced motion it is drawn at rest; RTL mirrors the geometry, never the art. Operate surfaces carry only the tick and the rail, never a decorative thread.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Unresolved: terracotta for the thread vs the « ending » action role (nidz-color-guardian); « 1 / 2 » grouping of adjacent communes vs the app's zoom-only clusters (product); composed Arabic strings for the workspace rail need review; the dotted publication segment must not read as « coming soon ».
History: the Nidz 1.4 contract (mist ground #EDF2F0, teal #0F766E, brief capsule, seed:29f66698d8375d2b) is retired; ETHALA 1.0 replaced its palette. Full text in git history of this file.
