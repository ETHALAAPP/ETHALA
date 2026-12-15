# Decision log

| Status | Decision | Evidence / next step |
| --- | --- | --- |
| Confirmed | Web-first launch, preserve mobile experience | User brief; audit before implementation |
| Confirmed | Premium visual uplift and unified desktop list/map | User brief; concept and interaction specs pending |
| Confirmed | Hybrid studio: 12 agents, 18 skills, parent owns app code | ETHALA-1.5 agency configuration |
| Approved (Gate A) — 2026-12-11 | Artistic direction « Le Fil »: one terracotta thread joins owner, animal and sitter; becomes the list↔map selection tick and the admission rail. Scope: whole ETHALA 1.5 app. Owner: the user. Rejected: Atelier (assigned), La maison en coupe (challenger), category standard. | `prototypes/p03-directions/le-fil/` (+ captures); direction contract in `.impeccable/surfaces/src-pages-index-tsx.md` (seed:44d7814e9fd7a71b). Open: guardian ruling on terracotta, cluster grouping, /start order, AR strings. Next: Phases 04–06, then Gate B. |
| Approved with conditions (Gate B) — 2026-12-11 | System « Le Fil » (colour roles, thread grammar, new tokens, layout grid, motion plan) approved as the basis for Phases 07–09, subject to refinements to be proven in prototypes before any `src/` edit: (1) sharper type hierarchy, composition balance and information density; more premium, distinctive and responsive; (2) unified list↔map discovery: the map carries only compact cartouches (avatar, name, commune, rate, food icon from `foodProvided`), details stay in the list column, two-way sync of list, map and filters, no redundant overlays; (3) the 7 scenes of `design/asset-library/scenes/` used according to their name and visible content. Entry: `welcome-woman-dogs-cat` stays the signature hero; the two journeys follow in an editorial composition joined by the thread, with a fluid narrative animation. Role choice offered on the welcome screen. Request tracking drawn as a rail. Finish bar (user, same day): flawless finish on every screen — component consistency, mobile ergonomics, accessibility, fluid interactions, performance — without superfluous sophistication. Owner: the user. | `GATE-B.md` §9 |
| Research input, not approved | Moodboard and benchmarks | `MOODBOARD.md`, `BENCHMARKS.md` (Phase 02) |
| Pending | Visual identity expansion and signature motion | Prototype and test after direction selection |
| Proposed | Quality targets and bounded trial protocol | Validate in real Claude/browser environment |

For new decisions record date, status (proposed/approved/implemented/rejected), scope, decision owner, reason, evidence and verification. Do not turn a proposed palette, logo or motion into a confirmed decision.
