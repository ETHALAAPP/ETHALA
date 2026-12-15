# ETHALA Brand Book — « Le Fil » (Phase 04, proposed)

Status of this document: **PROPOSED**. Nothing here is shipped. The only **APPROVED** items are the brand anchors (name, logo, teal `#0B4B46`, terracotta `#A84F32`, the owner / sitter / paper grounds) and the direction « Le Fil » itself (Gate A, 2026-12-11). Every other rule is a proposal for Gate B and carries its provenance. Rendered examples for each rule are in [`index.html`](index.html); tokens are in [`DESIGN-SYSTEM-CONTRACT.md`](DESIGN-SYSTEM-CONTRACT.md).

Provenance codes: **C** = direction contract in `.impeccable/surfaces/src-pages-index-tsx.md`; **G** = [`GUARDIAN-RULING.md`](GUARDIAN-RULING.md) (nidz-color-guardian, 2026-12-11); **P** = P03 prototype `p03-directions/le-fil/` (entry, discovery, workspace); **D** = existing `DESIGN.md` / `src/index.css` / components; **B** = `docs/ETHALA-1.5-MASTER-DESIGN-PROMPT.md` §7 (Phase 04 brief).
Status codes: **APPROVED**, **PROPOSED**, **DEFERRED**.

## 0. The idea

| # | Rule | Provenance | Status |
|---|---|---|---|
| 0.1 | Care is a thread passed from hand to hand. One continuous terracotta line joins owner, animal and sitter. The same line becomes the list-to-map selection tick and the admission rail. | C THESIS | APPROVED (direction) |
| 0.2 | It refuses the category default: a photo-card grid, star ratings, a search-bar hero. | C THESIS | APPROVED (direction) |
| 0.3 | The signature is a graphic grammar (thread, knot, tick, basted segment), not a mascot, not a new logo. | B 8, C | PROPOSED |
| 0.4 | Honesty first: no invented trust, rating, availability, payment, booking or verification in any specimen; examples carry « Exemple »; simulated steps carry a full-weight DemoNotice. | C constraints, D honesty rules | APPROVED (product safeguard) |

## 1. Logo

| # | Rule | Provenance | Status |
|---|---|---|---|
| 1.1 | The ETHALA name and mark are unchanged. The in-app lockup is the transparent vector `ethala-logo-transparent.svg` plus the name as live text (Readex Pro 600, 0.06em tracking, Latin only) at 34 px or 44 px mark height. | D `BrandMark.tsx`, brief | APPROVED |
| 1.2 | `ethala-logo.svg` (square, beige) remains the source of launcher icons and favicons; it is not an in-app logo. | D `BrandMark.tsx` | APPROVED |
| 1.3 | Clear space x = half the mark height on all four sides; no thread, art or text inside it. | lab | PROPOSED |
| 1.4 | Minimum: mark alone 24 px; lockup with a 28 px mark and a 14 px name. | lab | PROPOSED |
| 1.5 | Never stretch, recolour, mirror (also in RTL), outline, or cross the mark with the thread. | lab | PROPOSED |
| 1.6 | Secondary marks, a monogram lockup or an Arabic wordmark are not designed here (the app name is Latin « ETHALA » in all locales). | D `common.appName` | DEFERRED |

## 2. Colour

| # | Rule | Provenance | Status |
|---|---|---|---|
| 2.1 | Teal `#0B4B46` is the only action colour and is always on pills. Hover `#073833`. | D, task rules | APPROVED |
| 2.2 | Terracotta `#A84F32` is the thread, knots, ticks, initials and restrictions, and the ending action (cancel, withdraw). Hover `#8A4129`. | D, C | APPROVED (anchor) |
| 2.3 | Role wording: terracotta = **people and progress marks, restrictions, ending actions**. It never marks a selection on its own and is never a primary action or a link colour. | G role statement | PROPOSED |
| 2.4 | Grounds: owner `#F5E7D6` / surface `#FFF9F2`; sitter `#E3EEE9` / `#F7FBF9`; paper `#F5F3EF` / white. | D, C | APPROVED |
| 2.5 | Ink `#18211F` for text and the selection outline; `--ink-soft #4F5E5A` for secondary and locked text (5.9:1). | D, G #6 | APPROVED (existing) |
| 2.6 | Measured: terracotta 4.51 (owner ground), 5.24 (owner card), 4.61 (sitter ground), 5.25 (sitter card), 4.95 (paper), 5.48 (white); teal 8.19-9.96; ink 13.54-16.46. | G (measured by parent) | APPROVED (evidence) |
| 2.7 | `#5F6E69` is the locked-rail stroke only (ring and dotted segment). Estimated about 4.5:1; must be measured on the four surfaces before adoption. | G #2, #6 | PROPOSED |
| 2.8 | Locked steps are neutral, never terracotta; the label is `--ink-soft`, with the word « Verrouillé ». | G #2 | PROPOSED |
| 2.9 | Fit status: `#166534` confirmed and `#9A5700` to confirm, only with icon and word; the amber must not sit beside terracotta without a different icon. | G findings, P discovery | PROPOSED |
| 2.10 | Initials terracotta on `--brand-soft`: est. 4.4-4.6; if the measure is under 4.5, set the initials in ink. | G #4 | PROPOSED (to measure) |
| 2.11 | Selected tab and soft teal route through `--primary-soft` per space, never a hard-coded sage. | G findings | PROPOSED |
| 2.12 | Red `#B91C1C` is for danger, error and destruction only; declined, withdrawn and expired are neutral. | D `StatusBadge` | APPROVED (existing) |
| 2.13 | Dark mode, extra brand colours and gradients. | D | DEFERRED |

## 3. Typography

| # | Rule | Provenance | Status |
|---|---|---|---|
| 3.1 | Readex Pro only, one self-hosted variable family for Latin and Arabic (OFL); no new font. | D, B 3 | APPROVED |
| 3.2 | Task scale unchanged: Headline 28/36, Title 20, Name 18, Price 22 tabular, Body 16, Label 15, Caption 12. | D Typography | APPROVED (existing) |
| 3.3 | Display split: one headline carries a **600 lead** and a **300 continuation**; light weight only at 28 px and above. | C FORM, P entry | PROPOSED |
| 3.4 | Persuade display size `clamp(40px, 4.45vw, 72px)` at 1.04-1.06 on entry surfaces only (mobile `clamp(34px, 10.2vw, 52px)`). | P entry | PROPOSED |
| 3.5 | Arabic: zero letter-spacing, display line height 1.22-1.3, body 1.7. No uppercase or tracking on running labels. | D Script-Safe Rule, P | APPROVED (rule) / PROPOSED (values) |
| 3.6 | Names and places in `<bdi>`; user-written text `dir="auto"`; prices and counts `tabular-nums`. | D | APPROVED (existing) |

## 4. Shape language

| # | Rule | Provenance | Status |
|---|---|---|---|
| 4.1 | Every action is a pill; radius scale unchanged (sm 10, md 14, lg 18, xl 22, 2xl 28, 3xl 36, full). The P03 radii 16/20/24 snap to 18/22/28. | D Shapes | APPROVED (scale) / PROPOSED (snap) |
| 4.2 | Thread: one smooth cubic path, 3 px, round caps and joins, `--brand`. | C, P | PROPOSED |
| 4.3 | Knot: 16 px, r 5, 2 px ring; to do = ring, in progress = lower half filled, done = filled. Always with a written status. | P workspace, G #2 | PROPOSED |
| 4.4 | Tick: 22 x 3 px, rounded, a thread end; under 24 px wide. | P discovery, G #3 | PROPOSED |
| 4.5 | Basted segment: dash 2 / gap 8, neutral `#5F6E69` when locked, labelled. | P workspace, G #2 | PROPOSED |
| 4.6 | One sprig loop (leaf shape) per entry thread, derived from the welcome figure's sprig pattern. | P entry | PROPOSED |
| 4.7 | No second motif, no squiggle, no blob or wave dividers. | lab | PROPOSED |

## 5. Illustration

| # | Rule | Provenance | Status |
|---|---|---|---|
| 5.1 | The supplied 3D clay pictures are used by catalogued purpose and never redrawn, recoloured or mirrored. | C, `ASSET-CATALOG.md` | APPROVED |
| 5.2 | Entry, after Gate B: the hero is `welcome-woman-dogs-cat` (master 1327 × 1014, whole above the fold at the end side on desktop, in flow on phones). The journeys follow as two offset chapters on their space's ground: `journeys/owner` (a dog and a cat with their bowl) at the chapter's end, `journeys/sitter` (a person filling a dog's bowl) at its start, each rising out of its band; on phones each picture sits above its copy. Never mirrored. Proof: `p05-composition/entry/welcome.html`. | P entry | APPROVED WITH CONDITIONS (Gate B, 2026-12-11) |
| 5.3 | Roles: `services/*` service choice; `application/*` admission hub and commitments; `animals/*` round portrait tiles (40-64 px), always named in text. | `FIXTURES.md`, P | PROPOSED |
| 5.4 | Layer order: ground, thread, art, copy block (opaque paper), pills. The thread never crosses text or the teal pill edge. | G #1, P | PROPOSED |
| 5.5 | RTL: layout and thread geometry mirror, art orientation never does; decorative art has empty alt. | C FORM | APPROVED (RTL rule) / PROPOSED (detail) |
| 5.6 | ~~Welcome pictures instead of the journeys pair~~ — settled at Gate B (2026-12-11): both, in order. `welcome-woman-dogs-cat` is the hero and the journeys pair is the role choice below it. Production derivatives of the master (`welcome-landscape-*` / `welcome-portrait-*` or new sizes) are a Phase 08 task. | P entry | DECIDED |
| 5.7 | New illustration, photography, generated imagery. | task scope | DEFERRED |

## 6. Iconography

| # | Rule | Provenance | Status |
|---|---|---|---|
| 6.1 | Lucide first; custom icons only where Lucide lacks the picture, in Lucide's grammar. | D | APPROVED |
| 6.2 | Stroke 1.75-2 (2.2 for the current tab), round caps, no fills; sizes 14 / 16-18 / 20-22. | D, P | PROPOSED (range) |
| 6.3 | Action icon lives inside a labelled control; pictogram sits beside its words and is `aria-hidden`. A status icon never travels without its word. | D, G | PROPOSED |
| 6.4 | Mirror in RTL: arrow, previous, next, chevrons that mean direction. Do not mirror: home, requests, messages, account, zone, filters, confirmed, to confirm, lock, info. | D Accessibility and RTL | PROPOSED (list) |

## 7. Surfaces and elevation

| # | Rule | Provenance | Status |
|---|---|---|---|
| 7.1 | Structure order: space and grouping, type, hairline, surface on ground, real elevation. One idea per card; no card in a card. | D | APPROVED |
| 7.2 | Resting card = surface + 1 px hairline ring (`--border`), radius 22; no resting shadow. | P | PROPOSED (changes `shadow-card`) |
| 7.3 | `raised` (hairline + one soft tinted shadow) only for what floats: map preview, sheets, popovers, bars. | D | APPROVED (existing) |
| 7.4 | Selection is a 1.5 px inset **ink** outline; forced colours: 2 px `CanvasText`. | P, G #3 | PROPOSED |
| 7.5 | No glass, no texture, no heavy fake depth. | B 7 | PROPOSED |

## 8. The thread grammar (the signature)

| # | Rule | Provenance | Status |
|---|---|---|---|
| 8.1 | One thread per surface. | C OWN-WORLD | APPROVED (direction) |
| 8.2 | **Persuade** (welcome, role choice, sign-in, account opening): the full thread, drawn once, with the sprig loop. | C, P | PROPOSED |
| 8.3 | **Operate** (explore, requests, messages, admission hub, request tracking): only the **tick** and the **rail**; never a decorative thread. | C, G #1 | PROPOSED |
| 8.4 | **Read** (public profile, help, policies, settings, message thread) and the **admin demo**: none. | G #5 | PROPOSED |
| 8.5 | Thread: `aria-hidden`, no meaning or state, never under or over text, never touches the teal pill edge, drawn at rest under reduced motion. | G #1 | PROPOSED |
| 8.6 | Rail: status word always visible text, fill never the only cue, no knot or segment clickable, locked segment labelled « Verrouillé ». | G #2 | PROPOSED |
| 8.7 | Tick: only beside an ink outline plus `aria-current` / `aria-pressed`; never on unselected rows; a tick without the outline is rejected. | G #3 | PROPOSED |
| 8.8 | Request tracking as a second rail use (Demande envoyée to Garde effectuée). | lab | PROPOSED (product to confirm) |

## 9. Spaces

| # | Rule | Provenance | Status |
|---|---|---|---|
| 9.1 | Owner warm, sitter sage, entry/sign-in/account-opening paper; only the space tokens change, set by `html[data-space]`. | D `SpaceTheme` | APPROVED |
| 9.2 | Admin demo: neutral paper `#F5F3EF` with white cards; never borrows owner/sitter grounds; no thread, no knots. | G #5 | PROPOSED |
| 9.3 | Thread share follows the surface class (8.2-8.4), not the space. | lab | PROPOSED |

## 10. Composition

| # | Rule | Provenance | Status |
|---|---|---|---|
| 10.1 | Desktop: 12 columns, 24 px gutter; explore is list 5 / map 7, the list scrolls alone, one selection shared by row, marker, zone and preview. | P discovery | PROPOSED |
| 10.2 | Entry: asymmetric editorial blocks (copy 1-7, roles 1-5 and 8-12), art bleeding. | P entry | PROPOSED |
| 10.3 | Mobile: one column, 16 px margin, bottom bar 60 px plus safe area, full-width pills; Liste / Carte toggle with the preview docked. | P, D | PROPOSED |
| 10.4 | Spacing scale 4, 8, 12, 16, 24, 32, 48, 64, 96 (the existing Tailwind steps). | D | PROPOSED (naming only) |
| 10.5 | Shipped measures (720 / 1080 / 1120 px) stay the baseline for non-redesigned screens. | D Layout | APPROVED (existing) |

## 11. Motion (summary; detail in `../motion-lab/`)

| # | Rule | Provenance | Status |
|---|---|---|---|
| 11.1 | « Passer le fil »: the thread draws once on entry, 1.2 s, `cubic-bezier(.65,0,.35,1)`, 150 ms delay; the art rises 14 px in sequence (0.7 / 0.8 s, ease-out). | C FORM, P README | PROPOSED |
| 11.2 | Reduced motion: no animation; thread drawn at rest; art visible at once. Motion never blocks an action. | C, D | APPROVED (rule) |
| 11.3 | Operate surfaces: functional motion only (press .97, 150-220 ms state changes, tick scaleX). No parallax, pinning or scroll hijack. | D Motion | PROPOSED (tick) |
| 11.4 | Motion timing audit, knot state transitions, page transitions. | Phase 06 | DEFERRED |

## 12. States (rendered in the lab)

| # | Rule | Provenance | Status |
|---|---|---|---|
| 12.1 | Status chip: icon + word; pending = sand + clock + hairline; accepted = soft green + check; ended outcomes neutral. | D `StatusBadge` | APPROVED (existing) |
| 12.2 | Refusal (SaveFeedback): plain words, alert icon, title, reason, retry; input kept; never a bare code. A conflict is a choice, not red. | D `SaveFeedback` | APPROVED (existing) |
| 12.3 | Disabled: `aria-disabled`, reason written next to it; exempt from contrast. Loading: label stays, spinner is decorative and stops under reduced motion. | lab, G findings | PROPOSED |
| 12.4 | Empty state: 64 px round animal tile, one sentence, one pill. | D | APPROVED (existing) |

## 13. Voice, copy and i18n

| # | Rule | Provenance | Status |
|---|---|---|---|
| 13.1 | fr / en / ar; Arabic RTL; copy through locale files; amounts in fr as « 1 200 DA ». | D CLAUDE.md | APPROVED |
| 13.2 | Fixtures only; the assessment is « 10 questions, en une seule fois ». | `FIXTURES.md` | APPROVED (fixture) |
| 13.3 | Composed strings in the lab (marked « à relire ») are not translations of record; a translator must review them. | lab | PROPOSED |

## Open decisions carried forward

1. Terracotta thread vs the « ending » role: ruled acceptable with conditions (G #1-#3); confirm at Gate B.
2. `/start` role choice before or after account opening (product).
3. ~~Journeys pair vs the shipped welcome pictures on /welcome~~ — decided at Gate B: the hero first, then the journeys (§5.2, §5.6).
4. « 1 / 2 » grouping of adjacent communes vs the app's zoom-only clusters (product).
5. Whether `--border-strong` and `--rail-locked` become tokens (needs measurement).
6. Arabic strings flagged « à relire ».
