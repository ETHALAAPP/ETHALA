# ETHALA 1.5 — Gate B dossier: system and visual proof (« Le Fil »)

Status: **approved with conditions on 2026-12-11** (§9); refinements proven in prototypes before any `src/` edit. Gate A was approved on 2026-12-11 (direction « Le Fil »). Nothing in `src/` has changed. Approving the direction was not approval of its realization; this gate asks for that.

## 1. What is submitted

| Part | Where | Evidence |
|---|---|---|
| Brand Identity Lab, 14 dimensions | `prototypes/brand-identity-lab/index.html` | 30 captures (1440/390), no console errors, no horizontal overflow |
| Proposed brand book | `brand-identity-lab/BRAND-BOOK.md` | Every rule has a provenance and a status (APPROVED only for the anchors and the direction) |
| Design-system contract + mapping to `src/index.css` / `tailwind.config.ts` | `brand-identity-lab/DESIGN-SYSTEM-CONTRACT.md` | Parent contrast measurements appended |
| Guardian rulings | `brand-identity-lab/GUARDIAN-RULING.md` (on sketches), `GUARDIAN-RULING-2.md` (on captures) | Read-only reviews |
| Representative responsive layouts (code-led, working prototypes) | `prototypes/p05-composition/{owner,shared-spaces,sitter-admin}/` | 9 screens, 108 captures (1440 / 390 / 320, FR + AR, interaction states); 26 + 42 + scripted checks passing; 0 overflow, 0 console errors |
| Motion Lab | `prototypes/motion-lab/` (`MOTION-SPEC.md`) | QA 48/53 PASS, the 2 FAILs fixed and re-evidenced; motion review « fix » → fixed |
| Entry composition (Persuade) | `prototypes/p03-directions/le-fil/entry.html` (Gate A sketch) + lab §5/§8 + motion signature | Captures FR/AR, 1440/390, reduced motion |

## 2. The system proposed for approval

- **Colour roles.** Teal `#0B4B46` is the only action colour, always on a pill. Terracotta `#A84F32` is for people and progress marks, restrictions and ending actions (cancel, withdraw, refuse, suspend: a filled pill behind a confirmation); it never marks a selection alone and is never a link. Ink outline + `aria-current/pressed` mark a selection. Status = icon + word. Grounds unchanged: owner warm, sitter sage, entry/sign-in/admin paper.
- **Signature graphic principle — the thread grammar.** Persuade surfaces (welcome, role choice) get the full thread, one per surface, `aria-hidden`, behind the art. Operate surfaces get only the **tick** (beside an ink-outlined selection, list ↔ map) and the **rail** (admission hub; request tracking, see question 4). Every other screen and all of admin: no thread.
- **Shape and type.** Thread, knot, tick, basted dotted segment (locked = neutral `--rail-locked #5F6E69`), pills; radius scale unchanged (P03 radii snapped to 18/22/28). Readex Pro only; a bold/light split headline at display sizes on entry only (`clamp(40px, 4.45vw, 72px)`); task hierarchy unchanged.
- **New tokens (no anchor change).** `--thread` (alias of `--brand`), `--select-outline` (alias of `--foreground`), `--rail-locked #5F6E69` (stroke only, 4.41–5.36:1), `--input-edge` per space (≥ 3.32:1, measured), `--border-strong` demoted to a decorative hairline (paper value 1.72–2.08:1, below 3:1). Focus ring: teal, 3 px offset. Resting cards: hairline ring instead of the card shadow.
- **Layout.** 12 columns, 24 px gutter, content capped near 1280; explore = list 5 / map 7 with an independent list scroll; one column on mobile with the existing bottom bar.
- **Motion.** Signature « Passer le fil » (once per session, ≤ 1.6 s, actions live from the first frame, deferred until visible, drawn at rest under reduced motion). Operate motions 120–240 ms, transform/opacity only: selection, filter sheet, save feedback, rail knot after a stored save, tabs, page arrival (existing `page-in`), map loading. Measured: 102–103 frames in 1.7 s, rAF Δ ≤ 16.8 ms, no long task during the draw (4× CPU at 390 included); reduced-motion first frame = final frame (0 px).

## 3. UX proposals carried by the layouts (scoped, PROPOSED)

- Discovery: one shared state for query, filters, count and selection across list, map and the mobile Liste/Carte switch; a clustered marker opens a keyboard/touch-navigable member list (the app only zooms today — required by the master prompt's « accessible clustered-member navigation »); map-failure fallback; scroll and selection restored on return from a profile.
- One responsive wizard shell (request flow, assessment): written step count, grouped labels, required/optional, inline errors, restored-draft notice, leave dialog, sticky actions that never cover fields.
- Request tracking as a rail with written states; cancel only before the care begins, behind « Ne pas annuler / Annuler la garde ».
- Messages: the clarification thread shown under Conversations, linked to its request, with « personne ne lira cette conversation ».
- Admin: decision rail with the checklist status, minimum lengths stated up front (reason 3, justification 15), one confirmation dialog for every consequential action, the specimen's expiry moved clear of the stamp.

## 4. Decisions taken by the parent (scoped, autonomous, reversible)

- Profile CTA keeps the app's existing label « Demander une garde » (the prototype's « Envoyer une demande » was a brief wording).
- Messages and Paramètres are Operate surfaces with no thread (wording aligned between the brand book and the surface brief).
- The unequal-width `Segmented` `width` animation is traced or replaced by a transform-only capsule before shipping (motion review).
- « Suspendre » moves into each admin dossier as an ending pill behind a confirmation; the accepted-sitters list keeps « Ouvrir le dossier » (guardian ruling 2, condition 1).
- Non-action teal marks (the Notifications count badge, the reason counter) become ink/neutral (ruling 2, condition 2).
- Guardian ruling 2 on captures: **no blocker**; the five unmeasured status pairs were measured by the parent, all ≥ 4.5:1. Remaining evidence for Phase 09: 390 px entry and tracking-rail captures (FR/AR), reduced-motion and forced-colours captures.

## 5. Questions for the user at this gate

1. Approve the shared identity and system (§2), the representative layouts (§3) and the motion plan, as the basis for Phases 07–09?
2. Entry art: the « journeys » pair used by the Le Fil sketch (owner side: a dog and a cat, the animals to be cared for; sitter side: a person feeding a dog), or the current `welcome-*` pictures?
3. Role choice (owner / sitter): offered on the welcome screen before an account is opened (Le Fil composition), or kept after account opening as today?
4. Request tracking drawn as a second use of the rail (knots with written states)?

## 6. Native comp decisions

Code-led by user decision (2026-12-10; no authorized image generation). No comps, plates or comp gates apply; the ambition lives in the direction contract's FIRST VIEWPORT block and the named signature interaction, which the finish reviewer audits in behaviour at Phase 10.

## 7. Defects found in the current app (to fix in Phase 09)

- Copy: OTP « Code envoyé au… » beside « aucun SMS envoyé »; privacy « aucun service tiers » vs OpenFreeMap tiles and the « use my position » button; settings « ETHALA 1.0 »; Arabic sitter term inconsistent (حاضن / حارس حيوانات); cancellation dialog pairs « Annuler » with « Annuler la garde »; Envoyées « aucune demande publiée » after an acceptance; Reçues empty text false after an acceptance; `care.atOwner` in the owner's voice shown to sitters; dossier « Votre réponse : »; « d'erreurs critiques » plural; feed demo text says « disponible »; experience intro « Laissez vide » for required answers; the 3-character reason minimum never stated.
- Behaviour: map↔list selection not kept (OWN-008/009); clusters only zoom; specimen expiry under the stamp (ISO date); drafts shown above all three Demandes tabs.

## 8. Deferred / not tested

Firefox, WebKit, real touch devices, screen readers, forced colours, 200–400 % zoom, GPU/paint cost; translator review of composed Arabic and English strings (listed in each README); real map tiles in the prototypes (drawn placeholders).

## 9. Outcome — 2026-12-11 (user, structured question)

**Approved with conditions.** The system, the representative layouts and the motion plan are the basis for Phases 07–09, once the following refinements are proven in the prototypes (still no `src/` edit before that):

1. **Hierarchy and density.** Sharper type hierarchy, composition balance and information density; more premium, distinctive and responsive.
2. **Unified list ↔ map discovery.**
   - Remove the redundant detail cards from the map. The map shows only compact cartouches: avatar, name, commune, rate, and an icon saying whether food is provided. The data is `foodProvided`: true / false / null, and « non renseigné » must stay distinct from « non fournie ».
   - Detailed information stays in the list column.
   - Two-way synchronisation between list, map and filters, with no unnecessary overlays.
3. **Scenes.** The 7 illustrations of `design/asset-library/scenes/` are used according to their name and their visible content (audit below).
4. **Entry art (Q2).** `welcome-woman-dogs-cat` stays the signature hero. The two journeys follow in an immersive editorial composition, joined by the thread, with a fluid, elegant and responsive narrative animation.
5. **Role choice (Q3).** Offered on the welcome screen, before an account is opened.
6. **Tracking (Q4).** Request tracking is drawn as a rail, a second use after the admission hub.
7. **Finish bar** (user message, same day). A flawless finish on every screen: component consistency, mobile ergonomics, accessibility, fluid interactions and performance, without superfluous sophistication. This bounds item 4: the narrative animation stays within the motion budget and its reduced-motion rule.

### Scene audit (name ↔ content ↔ use)

| Master (`design/asset-library/scenes/`) | Production derivative | Visible content | Use | Finding |
|---|---|---|---|---|
| `welcome-woman-dogs-cat` | `welcome-landscape-*`, `welcome-portrait-*` | A woman sitting with a large dog and a cat | `/welcome` hero (app) | Correct. Kept as the hero by the user. |
| `owner-dog-cat` | `journeys/owner-*` | A dog and a cat with a bowl; **no person** | Owner side of the role choice | Use correct. This dossier described it as « owner with dog and cat », which is wrong: corrected to « the animals to be cared for ». |
| `sitter-playing-dog-cat` | `journeys/sitter-*` | A person **feeding a dog** (kibble); no cat, no play | Sitter side of the role choice | Use correct. The file name says « playing, dog and cat », but the picture is not that. It is described by what it shows; the master is not renamed. |
| `boarding` | `services/boarding-*` (600 × 753, portrait) | A man at home in a round chair holding a dog and a cat | Service choice « Garde chez le pet-sitter » | Correct in the request flow. **Misused** in the Motion Lab profile template, where it is drawn under « Amina B. », which implies the man is that sitter. Removed. Its declared size was also wrong (1200 × 800). |
| `walking` | `services/walking-*` (600 × 600) | A man walking four dogs | Service choice « Promenade » | Correct. |
| `commitments` | `application/commitments-*` (600 × 598) | A dog giving a high-five to a hand | Sitter commitments step | Correct; not placed in the app yet (Phase 09). |
| `application-intro` | `application/application-intro-*` (600 × 294) | A cat asleep on open books | Admission hub intro | Correct; not placed in the app yet (Phase 09). |

Also fixed: the lab's asset grid declared nominal sizes (600 × 400) for four pictures. Each `<img>` now carries its real intrinsic size, so no picture is stretched or shifted. Rule kept: a scene with a person never sits next to a named sitter or owner, because it would read as their portrait.

## 10. Refinements proven in the prototypes — 2026-12-11

All seven conditions of §9 are now proven in code-led prototypes, captured in Chromium. Nothing in `src/` has changed.

| § 9 item | Proof | Evidence |
|---|---|---|
| 1. Hierarchy and density | Type scale reduced from 23 sizes (with half pixels) to 8 tokens (`--fs-display … --fs-caption`, plus `--fs-label` for graphic labels) in `p05-composition/shared/system.css`. It is applied to every P05 file; the one editorial exception is the profile header. Contract §2.1. | Every owner, shared-spaces and sitter-admin capture: no overflow, no console error. `owner/interactions.cjs` 43/43, `shared-spaces/checks.cjs` 42/42. |
| 2. List ↔ map discovery | `owner/discovery.html`:<br>• Compact cartouches only (initials, name, commune, rate, food icon from `foodProvided` true / false / null).<br>• No preview card and no popup.<br>• Two-way hover and selection.<br>• Filters refit the map; the map area becomes a filter chip.<br>• A tap on the background clears the selection.<br>• Clusters open as stacks, never unasked on phones. | `owner/interactions.cjs` 43/43 (FR + AR, 1440 + 390). Captures `discovery-*` (cluster, area, hover, food-unknown, filters, 390 AR open stack). |
| 3. Scenes | Audit above. The boarding scene's misattribution in the Motion Lab is removed. Sizes and captions in the Brand Identity Lab are corrected. | The audit table and the lab's `index.html`. |
| 4. Entry art | `entry/welcome.html`:<br>• `welcome-woman-dogs-cat` hero.<br>• Two offset chapters on the owner and sitter grounds.<br>• One computed thread: her hand → one loop → the bowl → the scoop in the sitter's hand.<br>• Narrative draw a section at a time, once per session, drawn at rest under reduced motion.<br>• Geometry mirrored in Arabic, never the art. | `entry/capture.cjs`: 12/12 shots clean (no error, no overflow, the thread crosses no text or control, no target under 44 px) at 1440, 1280, 1024, 768, 390 and 320, FR and AR, plus reduced motion and forced colours. Filmstrips at 1440 FR, 1440 AR and 390 FR; no replay after a completed draw. |
| 5. Role choice at welcome | The same page's second half; each chapter's 56 px arrow is named by its title. Choosing creates nothing: the choice is carried into account opening. | `entry/README.md`. |
| 6. Tracking rail | `shared-spaces/requests.html`: the request tracking is a rail with knots, the app's step words, and a neutral ring for the future step. | `shared-spaces/checks.cjs` 42/42; captures `requests-*`. |
| 7. Finish bar | One motion, one thread and two chapters on the entry; no overlay on the map; the type scale. Applied as a constraint above. | As above. |

Still open, carried to Phase 08:
- production derivatives of the hero master;
- where `/start` and `/register?start=` lead in the app;
- the translator review of composed AR strings (the entry announcements included);
- the §7 app copy defects.
