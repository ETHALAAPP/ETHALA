# ETHALA Design System Contract — « Le Fil » (Phase 04, proposed)

Status: **PROPOSED**. This is a specification, not production code; no `src/` file was touched. Values shown as "existing" are read from `src/index.css`, `tailwind.config.ts` and `DESIGN.md`. Anything that would **change** a token value or a component's look is marked **PROPOSED**. Anchors are APPROVED and unchanged. Rendered counterparts: [`index.html`](index.html). Rules and provenance: [`BRAND-BOOK.md`](BRAND-BOOK.md). Colour roles: [`GUARDIAN-RULING.md`](GUARDIAN-RULING.md).

Not yet verified by a browser: every value below was derived from the P03 prototypes and the existing CSS, not from a rendered capture of this lab.

## 1. Semantic tokens

Names are semantic; the CSS variable already used by the app is given first. The lab itself uses short aliases (`--ground`, `--surface`, `--rule`, `--tint`).

### 1.1 Global (all spaces)

| Semantic role | Token | Value | Status |
|---|---|---|---|
| Action fill | `--primary` | `#0B4B46` | APPROVED (existing) |
| Action pressed | `--primary-hover` | `#073833` | existing |
| On action | `--primary-foreground` | `#FFFFFF` | existing |
| Text | `--foreground` | `#18211F` | existing |
| Secondary / locked text | `--muted-foreground` (lab: `--ink-soft`) | `#4F5E5A` | existing |
| Thread, knot, tick, people, restriction, ending action | `--brand` | `#A84F32` | APPROVED (existing) |
| Terracotta pressed | `--brand-hover` | `#8A4129` | existing |
| People fill | `--brand-soft` | `#F8E9E2` | existing (people fill only) |
| Animal-art ground / pending badge | `--sand` | `#F5E7D6` | existing |
| Focus ring | `--ring` | `#0B4B46` | existing |
| Selection outline | `--foreground` (alias **`--select-outline`**) | `#18211F` | PROPOSED alias, no value change |
| Thread colour | **`--thread`** = `--brand` | `#A84F32` | PROPOSED alias, no value change |
| Rail locked stroke | **`--rail-locked`** | `#5F6E69` | PROPOSED new token; est. about 4.5:1; measure on all four surfaces first |
| Success / warning / danger / info | `--success` `--warning` `--destructive` `--info` | `#166534` `#9A5700` `#B91C1C` `#1D4ED8` | existing; always icon + word |

### 1.2 Per-space overrides (`html[data-space=…]`, set by `SpaceTheme`)

| Role | Token | owner | sitter | paper (entry, sign-in, admin) | Status |
|---|---|---|---|---|---|
| Ground | `--background` | `#F5E7D6` | `#E3EEE9` | `#F5F3EF` | existing |
| Surface (card) | `--card` | `#FFF9F2` | `#F7FBF9` | `#FFFFFF` | existing |
| Hover / tint | `--secondary` (lab `--tint`) | `#F6EADC` | `#E6EFEA` | about `#E9E7E2` | existing |
| Hairline | `--border` (lab `--rule`) | `#E4D3BF` | `#D0DDD6` | about `#E2DFD9` | existing |
| Soft teal (selected tab) | `--primary-soft` | `#D6E9E2` | `#D2E8E0` | `#D9EAE5` | existing |
| Shadow tint | `--shadow` | warm brown | deep green | ink | existing |
| Strong hairline (input-like edges, chips) | **`--border-strong`** | `#CDB79C` | `#A9BDB3` | `#B9B3A8` | PROPOSED new token; values from P03 (owner, sitter) and chosen here (paper); not measured |

The admin demo reads the **paper** column. Whether `SpaceTheme` already resolves `/admin` to `neutral` was not checked; verify before relying on it.

## 2. Typography

Family: `Readex Pro Variable` (`fontFamily.sans`), one family, both scripts. Existing roles stay; the only proposed addition is the persuade display.

| Role | Size / line height | Weight | Tracking | Use | Status |
|---|---|---|---|---|---|
| Display (persuade) | `clamp(40px, 4.45vw, 72px)` / 1.04-1.06; mobile `clamp(34px, 10.2vw, 52px)` | 600 lead + 300 continuation | -0.025em Latin, 0 Arabic | entry surfaces only | PROPOSED |
| Headline | 28 / 1.14 (`h1-lg` 36 from md) | 600 | -0.025em | one per screen | existing |
| Title | 20 / 1.25 | 600 | -0.015em | section, empty state | existing |
| Price | 22 / 1.2, tabular | 600 | -0.02em | rate with unit under it | existing |
| Name | 18 / 1.3 | 600 | -0.01em | person, animal (`<bdi>`) | existing |
| Body | 16 / 1.625, 56-70 ch | 400 | 0 | prose | existing |
| Label | 15 | 500 / 600 selected | 0 | chips, rows, facts | existing |
| Caption | 12 | 400 | 0 | provenance, units | existing |

Arabic: letter-spacing 0, body line height 1.7, display line height 1.22-1.3. Light weight (300) only at 28 px and above. No uppercase or tracking on running labels.

### 2.1 Type scale after Gate B (2026-12-11, PROPOSED — proven in every P05 prototype)

The user asked at Gate B for a sharper hierarchy and density. The P05 prototypes had drifted to 23 distinct
sizes, several of them half pixels (12.5, 13.5, 14.5, 15.5, 16.5). Every text size now reads one token from
`p05-composition/shared/system.css`:

| Token | Value | Role (replaces) |
|---|---|---|
| `--fs-display` / `--fs-display-m` | `clamp(40px, 4.45vw, 72px)` / `clamp(36px, 10.4vw, 56px)` under 1024 px | entry headline only |
| `--fs-persuade-2` / `--fs-persuade-3` | `clamp(30px, 2.8vw, 44px)` / `clamp(26px, 2.3vw, 36px)` | entry only: the journeys title / the chapter titles |
| `--fs-lead` | `clamp(17px, 1.39vw, 21px)` | entry only: lead lines under the headline and the titles |
| `--fs-h1` | `clamp(24px, 1.2vw + 18px, 30px)` | the one page title per screen (24–28, and the 36 of the spaces' desktop) |
| `--fs-h2` | 20 | section, dialog and sheet titles, figures such as prices (19–22) |
| `--fs-h3` | 17 | row and card titles, names, the asked price in a row (17–18) |
| `--fs-body` | 16 | running text (16, 16.5) |
| `--fs-ui` | 15 | controls and labels (15, 15.5) |
| `--fs-meta` | 14 | secondary facts in `ink-soft` (13.5–14.5) |
| `--fs-caption` | 13 | provenance, legends, units (12.5, 13); never below 12 |
| `--fs-label` | 12 | graphic labels only: tab bar, counters, initials |

There is one deliberate exception: the public profile's editorial header keeps its own sizes (name 36/28,
quote 28/21 light). It is the only persuasive moment inside the Operate journey.

Checks after the change: every capture of owner, shared-spaces and sitter-admin shows no horizontal
overflow and no console error. `owner/interactions.cjs` passes 43/43 and `shared-spaces/checks.cjs` 42/42.
For adoption, the table in §8.2 maps these tokens to `fontSize` in `tailwind.config.ts`.

## 3. Spacing, radii, shadows

**Spacing** (existing Tailwind 4 px steps, named here only): `2xs 4`, `xs 8`, `sm 12`, `md 16`, `lg 24`, `xl 32`, `2xl 48`, `3xl 64`, `4xl 96` (PROPOSED naming, no new value). Gutter 24; margin 16 mobile, `clamp(16px, 2.2vw, 32px)` tasks, `clamp(24px, 5.5vw, 80px)` entry; entry content max 1280.

**Radii** (existing, built on `--radius` 14 px): `sm 10`, `md 14`, `lg 18`, `xl 22` (cards, rows), `2xl 28` (map panel, bubbles), `3xl 36` (sheets), `full` (every pill, chip, avatar). PROPOSED: the P03 values 16, 20, 24 snap to 18, 22, 28; no new radius.

**Elevation**

| Level | Recipe | Status |
|---|---|---|
| Paper | ground colour | existing |
| Card (resting) | `--card` + `box-shadow: inset 0 0 0 1px var(--border)` | PROPOSED (replaces `shadow-card` on resting surfaces) |
| Raised | hairline + `shadow-raised` | existing |
| Selected | `box-shadow: inset 0 0 0 1.5px var(--foreground)`; forced colours: `outline: 2px solid CanvasText` | PROPOSED |

## 4. Shapes and primitives

All dimensions in CSS px. Anything not marked "existing" is PROPOSED.

### 4.1 Thread (decorative)
- Inline SVG path, `fill: none; stroke: var(--thread); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round`. With scaled SVGs use `vector-effect: non-scaling-stroke` and `stroke-width: clamp(2px, .28cqw, 3px)`.
- `aria-hidden="true" focusable="false"`; `pointer-events: none`; z-order: ground < thread < art < opaque copy block < pills.
- Persuade surfaces only; one path, one sprig loop, geometry computed in inline-start space and mirrored for RTL; art not mirrored.
- Path-draw hook: `pathLength="1"`, `stroke-dasharray: 1 2`, `stroke-dashoffset: 1 -> 0`.

### 4.2 Knot and Rail (Operate)
- Knot: 16 x 16 SVG, `circle r=5`, ring 2 px `--thread`, ring fill = surface it sits on. States: **to do** ring only; **in progress** lower half filled (`path d="M3 8a5 5 0 0 0 10 0z"`); **done** filled; **locked** ring `--rail-locked`.
- Rail: ordered list; each step is a 32 px knot column + text; line drawn as the top and bottom halves of each step's own row (3 px wide, centred at 14.5 px) so it always meets the knots. Locked list: halves become a dotted stroke (2 on / 8 off) in `--rail-locked`.
- Each step shows label + status word (`Terminé`, `En cours`, `À faire`, `Verrouillé`). Min row height 60. Current step: `aria-current="step"`, surface fill + 1 px strong hairline. Locked steps are `aria-disabled`, not links; the group is introduced by a lock icon + « Après l'approbation ».
- Never a progress bar; the line is uniform.

### 4.3 Tick (Operate)
- 22 x 3, `border-radius: 3`, `--thread`, `aria-hidden`, positioned at the inline end of the selected row (offset -16) and on the left of the selected marker; appears with `opacity` and `scaleX(.3 -> 1)`, 200-220 ms; origin follows direction.
- Allowed only together with the ink outline and `aria-current` / `aria-pressed`. Never on unselected rows.

### 4.4 Pill
| Variant | Fill / text | Use |
|---|---|---|
| primary | `--primary` / white | the one action of a screen |
| quiet | transparent, 1.5 px inset `--primary`, text `--primary` | secondary action |
| ending | `--brand` / white, hover `--brand-hover` | cancel, withdraw (behind a confirmation) |
- Height 52 (56 on entry; 44 minimum in dense controls), `radius full`, label 16/500, padding-inline 26-28. A verb always. Press `scale(.97)`, 150-180 ms.

### 4.5 Chip and status badge
- Filter chip (existing pattern): 44 px target, `radius full`, 1 px `--border-strong`, optional 28 px animal tile.
- Status badge (existing `StatusBadge`): 28 px, 12/600, icon + word; pending sand + clock + inset hairline; accepted `success/10` + check; ended outcomes `--secondary` + `--muted-foreground`.
- Restriction text: `--brand`, 14/500, icon + word.

### 4.6 Card and Row
- Card: `--card`, radius 22, hairline ring, padding 16-20. One idea per card, never nested.
- Row (list): padding 16/16/18, 1 px bottom `--border`; selected: `--card`, radius 22, ink outline 1.5, tick; avatar 48 px round, initials in `--brand` on `--brand-soft` (ink if the measure is under 4.5:1).

### 4.7 Segmented
- Group `role="group"`, buttons `aria-pressed`; track `--secondary` + hairline, radius full, padding 4; item min 44 x 96; selected = `--card`, ink text, 600, 1px soft shadow. Same width per segment.

### 4.8 SaveFeedback (existing component, restyled only if approved)
- `role="group"` named by title and description, `tabIndex=-1`, takes focus, scrolls to centre; rules above and below (`border-block`), alert icon (destructive), title 16/600, reason 14.5 `--muted-foreground`, retry as quiet pill (44). A conflict uses the info icon and neutral tone, not red. Input is never discarded.

### 4.9 DemoNotice
- Full-weight note: `--card`, 1.5 px ink outline, radius 18, info icon, 15/600 text. Never a footnote.

## 5. Layouts

| Layout | Grid | Status |
|---|---|---|
| Explore (desktop) | 12 col, gutter 24; list col 1-5 scrolls alone, map col 6-12 sticky, radius 28; height = viewport minus bar and filters (min 460) | PROPOSED |
| Explore (mobile) | one column; Liste / Carte segmented; preview docked under the map; bottom bar 60 + safe area | PROPOSED |
| Entry (desktop) | copy col 1-7 on opaque paper; art bleeds at both bottom corners; roles col 1-5 and 8-12 | PROPOSED |
| Entry (mobile) | copy, full-width pills, owner art full bleed; thread drops from the lower pill; sitter art below; roles stacked | PROPOSED |
| Admission hub | rail ≈ 420 + gap 64 + detail beside the current knot (stacked on mobile); decorative art only on desktop | PROPOSED |
| Read screens | existing measures (720 / 1080 / 1120) | existing |

## 6. Component states

| State | Rule |
|---|---|
| Default / hover | hover changes fill or tint only (180 ms); never moves layout |
| Pressed | `scale(.97)` pills and chips; `.98` pressable cards; `.99` full-width rows |
| Focus-visible | `outline: 3px solid var(--ring); outline-offset: 3px` (existing DESIGN.md says 2 px ring; offset 3 from the ruling is PROPOSED); never removed; on the ink-outlined row the ring is drawn outside it |
| Selected | ink outline + `aria-pressed` / `aria-current`; tick optional, never alone |
| Disabled | `aria-disabled="true"` (not the `disabled` attribute when the reason must be reachable), grey fill `#DDE2DF` + `#5F6E69` text, a written reason beside it; exempt from contrast but never the only cue |
| Loading / busy | `aria-busy="true"`, label stays (« Enregistrement… »), spinner is `aria-hidden` and static under reduced motion; transactional via `useSave` / `useAction` |
| Error / refusal | SaveFeedback: icon + title + reason + retry; focus moves to it; announced once |
| Empty | 64 px animal tile, one sentence, one pill |
| Locked | neutral ring/segment, `--ink-soft` label, lock icon, word, not a link |
| Forced colours | selected row and DemoNotice get a 2 px `CanvasText` outline; pills and chips keep a transparent 1 px border (existing) |

## 7. Accessibility and motion hooks

- Targets 44 px minimum (tabs 56-60). Selection and status are never colour alone: outline, icon, word, `aria-*`.
- Decorative: thread, tick, knots, art, spinner are `aria-hidden`; the meaning is in adjacent text.
- RTL: `dir` on the root; logical properties only; mirror only arrow / previous / next / direction chevrons (`.mirror` under `[dir=rtl]`); art, logo, knots and numerals do not mirror; user text `dir="auto"`, names in `<bdi>`.
- Reduced motion: `@media (prefers-reduced-motion: reduce)` collapses animation and transition to 0.01 ms (existing global rule keeps `animationend` for Radix); the thread is drawn at rest, art visible, no spinner rotation.
- Motion tokens (PROPOSED names; values from the P03 README): `--ease-draw: cubic-bezier(.65,0,.35,1)`; `--ease-out: cubic-bezier(.23,1,.32,1)` (existing `ease-out`); `--dur-draw: 1.2s`; `--dur-art: .7s / .8s`; `--dur-tick: 200ms`; `--dur-press: 150ms`. Detail and testing belong to `../motion-lab/` and Phase 06.
- Live regions: SaveFeedback is focused rather than live; the lab's replay status is `role="status"`.

## 8. Mapping to the existing code

### 8.1 `src/index.css` variables

| Contract token | Existing variable | Change |
|---|---|---|
| `--primary`, `--primary-hover`, `--primary-foreground`, `--primary-soft` | same | none |
| ground / surface / tint / hairline | `--background`, `--card`, `--secondary`, `--border` (per `data-space`) | none |
| `--ink-soft` | `--muted-foreground` | none |
| `--thread`, `--brand`, `--brand-hover`, `--brand-soft` | `--brand`, `--brand-hover`, `--brand-soft` | `--thread` alias PROPOSED |
| `--select-outline` | `--foreground` | alias PROPOSED |
| `--rail-locked` | none (`--track #B6C2BE` is lighter and is a different job) | **new token PROPOSED** |
| `--border-strong` | none (closest: `--input #78877F`, 3.6:1 on white; P03 edges are lighter) | **new token PROPOSED**; decide whether `--input` can serve |
| `--sand`, `--sky` | same | none |
| status colours | `--success`, `--warning`, `--destructive`, `--info` | none |
| focus | `--ring` | offset 3 px PROPOSED |
| radius | `--radius` 14 px | none |
| shadow tint | `--shadow` | none |
| motion tokens | none (Tailwind `ease-out`, `ease-in-out`, `ease-drawer` exist) | `--ease-draw` and durations PROPOSED |

### 8.2 `tailwind.config.ts`

| Contract | Tailwind | Change |
|---|---|---|
| Font | `fontFamily.sans` (Readex Pro Variable) | none |
| Headline, Title, Name, Price | `text-h1`, `h1-lg`, `title`, `name`, `price` | none |
| Display (persuade) | `text-display` / `display-lg` exist (34 / 52 px, no call site) | PROPOSED: persuade display uses a `clamp()` and the 600/300 split; either extend `display-lg` or add `display-entry` |
| Radii | `rounded-sm … 3xl`, `full` | none; P03 values snap to existing |
| Resting card | `shadow-card` | PROPOSED: replace on resting surfaces by `ring-1 ring-border` (inset hairline) |
| Raised | `shadow-raised`, `shadow-pill`, `shadow-chrome-t/b` | none |
| Easing | `ease-out`, `ease-in-out`, `ease-drawer` | add `draw` PROPOSED |
| Keyframes | existing `fade-in`, `pop`, `page-in`, `scale-in` | add `pass-thread`, `art-in` PROPOSED (entry only) |
| New colour utilities | `bg-brand`, `text-brand`, `bg-primary-soft` exist | add `rail-locked`, `border-strong` PROPOSED |

### 8.3 Existing components touched if adopted (none were edited)
`BrandMark` (no change), `StatusBadge` (no change), `SaveFeedback` (no change), `Segmented` (selected look only), pills in `ui/button` (add the `ending` variant if it does not exist), the explore kit (`ExploreBar`, list rows: selection outline + tick), the admission hub, `/welcome` and `/start`. A new decorative `Thread` component and a `Rail` primitive would be created in the production phase, not here.

## 9. Acceptance checks for adoption (not yet done)
1. Measure `#5F6E69` on owner ground/card and sitter ground/card; measure terracotta initials on `--brand-soft`.
2. Rendered overlap checks of the thread and knots in fr and ar at 1440 and 390 (G missing evidence).
3. Keyboard path through rail, rows, segmented, pills and SaveFeedback; screen-reader pass in fr and ar.
4. Reduced-motion capture of /welcome; forced-colours capture of a selected row.
5. Confirm the admin route resolves to the paper ground.

## Parent measurements (2026-12-11, WCAG ratios, computed from hex)

| Colour | owner bg | owner card | sitter bg | sitter card | paper | white | Verdict |
|---|---|---|---|---|---|---|---|
| `--rail-locked` `#5F6E69` | 4.41 | 5.12 | 4.51 | 5.13 | 4.83 | 5.36 | ≥ 3:1 everywhere: OK as a non-text stroke; not for text on owner bg (< 4.5) |
| Terracotta initials on `--brand-soft` `#F8E9E2` | — | — | — | — | — | — | 4.63:1: passes 4.5 for 16 px/600 text |
| `--border-strong` paper `#B9B3A8` | 1.72 | 1.99 | 1.75 | 2.00 | 1.88 | 2.08 | **Below 3:1**: cannot be the only boundary of an input or a chip that must be identified (WCAG 1.4.11). Use it as a hairline only; inputs keep a ≥ 3:1 edge or a label + fill |
| `#DDE2DF` (lab hairline) | 1.08 | 1.25 | 1.10 | 1.26 | 1.18 | 1.31 | Decorative only |

Admin already resolves to the neutral paper ground: `NEUTRAL_PATHS` in `src/data/workspace.ts` includes `/admin`.
