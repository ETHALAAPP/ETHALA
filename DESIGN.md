---
name: ETHALA
description: Pet-sitting marketplace for Algeria, mobile-first, in French, Arabic and English. One map, one marker, one card loop and one motion scale for both spaces.
colors:
  paper: "#F5F3EF"
  ink: "#18211F"
  card: "#FFFFFF"
  owner-ground: "#F5E7D6"
  owner-surface: "#FFF9F2"
  sitter-ground: "#E3EEE9"
  sitter-surface: "#F7FBF9"
  primary: "#0B4B46"
  primary-foreground: "#FFFFFF"
  primary-hover: "#073833"
  primary-soft: "#D9EAE5"
  primary-on-deep: "#D1E5DF"
  star: "#F2A624"
  confirm-halo: "#8BCFC9"
  card-ink: "#141918"
  shadow-deep: "#041D1B"
  brand: "#A84F32"
  brand-foreground: "#FFFFFF"
  brand-hover: "#8A4129"
  brand-soft: "#F8E9E2"
  rail-locked: "#5F6E69"
  sand: "#F5E7D6"
  sky: "#E2EFF8"
  secondary: "#E9E7E2"
  secondary-hover: "#DDDAD4"
  muted: "#F0EEEA"
  muted-foreground: "#4F5E5A"
  track: "#B6C2BE"
  border: "#E2DFD9"
  input-edge: "#8A8478"
  input-edge-owner: "#8C7A63"
  input-edge-sitter: "#6F857B"
  success: "#166534"
  warning: "#9A5700"
  destructive: "#B91C1C"
  info: "#1D4ED8"
  shadow-ink: "#152825"
typography:
  display-entry:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 10.4vw, 3.5rem)"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  display-entry-lg:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 4.45vw, 4.5rem)"
    fontWeight: 600
    lineHeight: 1.0
    letterSpacing: "-0.035em"
  persuade-2:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.875rem, 2.8vw, 2.75rem)"
    fontWeight: 600
    lineHeight: 1.06
    letterSpacing: "-0.03em"
  persuade-3:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.625rem, 2.3vw, 2.25rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  lead:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.0625rem, 1.39vw, 1.3125rem)"
    fontWeight: 300
    lineHeight: 1.5
  h1:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 1.2vw + 1.125rem, 1.875rem)"
    fontWeight: 600
    lineHeight: 1.14
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  price:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\" 1"
  card-name:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  name:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.625
  ui:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.4
  meta:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  caption:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1
rounded:
  sm: "10px"
  md: "14px"
  lg: "18px"
  xl: "22px"
  loop-card: "24px"
  2xl: "28px"
  3xl: "36px"
  full: "9999px"
spacing:
  gutter: "16px"
  gutter-sm: "24px"
  gutter-lg: "32px"
  entry-margin: "clamp(20px, 5.5vw, 80px)"
  entry-gutter: "24px"
  explore-gap: "32px"
  card-pad: "16px"
  card-pad-lg: "20px"
  stack: "10px"
  touch-min: "44px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.ui}"
    rounded: "{rounded.full}"
    padding: "8px 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-lg:
    rounded: "{rounded.full}"
    padding: "10px 24px"
    height: "52px"
  button-sm:
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "36px"
  button-surface:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "8px 20px"
    height: "44px"
  button-surface-hover:
    backgroundColor: "{colors.secondary}"
  button-outline:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "8px 20px"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "8px 20px"
    height: "44px"
  button-ending:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.brand-foreground}"
    rounded: "{rounded.full}"
    padding: "8px 20px"
    height: "44px"
  button-ending-hover:
    backgroundColor: "{colors.brand-hover}"
  link-ending:
    textColor: "{colors.brand}"
    rounded: "{rounded.full}"
    height: "44px"
  link-ending-hover:
    backgroundColor: "{colors.brand-soft}"
  journey-go:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.full}"
    size: "56px"
  chip:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    typography: "{typography.ui}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
  input:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "48px"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "{spacing.card-pad}"
  segmented:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.full}"
    padding: "4px"
    height: "52px"
  segmented-active:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
  tab-bar:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.full}"
    padding: "6px"
  tab-active:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
  count-badge:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    height: "20px"
  map-pin:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.card}"
    rounded: "{rounded.full}"
    height: "44px"
  map-pin-open:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
  rail-current:
    backgroundColor: "{colors.secondary}"
    rounded: "{rounded.2xl}"
  status-pending:
    backgroundColor: "{colors.sand}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    height: "28px"
  status-ended:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.full}"
    height: "28px"
  demo-notice:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "16px"
  message-mine:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.2xl}"
    padding: "10px 16px"
  message-theirs:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.ink}"
    rounded: "{rounded.2xl}"
    padding: "10px 16px"
---

# Design System: ETHALA

This file documents the ETHALA system **as it exists in the code**: the 1.5
system, then the harmonisation that followed the later visual changes (shared
map and markers, card loop, view memory, motion scale). The technical sources are `src/index.css` (the `[data-space]` token
blocks, the component layer, the map markers, the reduced-motion rules),
`tailwind.config.ts` (`theme.extend`), `src/lib/motion.ts` (the motion scale),
`src/lib/utils.ts` (the `cn` merge
groups for the custom type sizes and shadows) and
`src/components/entry/entry.css` (the entry surface).

**Approval status.** The user approved Gate A (the direction « Le Fil ») and
Gate B (the system, with conditions, all proven in prototypes) on
2026-12-11; see `docs/design-studio/GATE-B.md` and `DESIGN-DECISIONS.md`.
Everything else recorded here is a build decision taken within that
authority, not a separate user approval. Where the shipped code differs from
the Gate B dossier, this file says what shipped and marks the difference.

`PRODUCT.md` governs product truth and `CLAUDE.md` the design workflow.
**Product truth outranks every visual decision in this file.**

## Overview

**What replaced « Le Fil ».** Version 1.5 drew one terracotta thread on the
entry. The entry now has its own picture and paw wallpaper, and the drawn
thread and its tick are gone from the code. What stays of it is the **rail**,
a line of knots that says where a sequence stands (the admission hub, request
tracking, the sitter's start, the booking steps).

**What holds the app together now** is that the same thing always behaves the
same way, in both spaces: one map (`docs/MAP-AND-LOCATION.md`), one marker,
one loop of cards, one back control, one skeleton per screen shape, one motion
scale, and a screen found again as it was left.

Underneath, the 1.0 grammar holds. One design system, three grounds: the
owner space on warm beige with cream surfaces, the sitter space on pastel
sage with near-white surfaces, and the door into both (welcome, sign-in,
account opening, the admin demo) on neutral paper. Components read the same
tokens; one attribute on `<html>` swaps them. Colour does a few precise jobs:
deep teal `#0B4B46` is the only thing you press and it is always a pill;
terracotta `#A84F32` is the rail's knots, people, restrictions
and the action that ends something; counts are ink; a selection is an ink
outline. One family, Readex Pro, carries Latin and Arabic.

**Honesty shapes the surface.** ETHALA is a prototype with no backend, and the
interface may not imply a capability that does not exist: no trust badges,
public ratings, verified marks, response times, online dots, payment or
booking UI. Every claim about a sitter wears a provenance byline; simulated
actions carry a full-weight `DemoNotice`.

**Key Characteristics:**
- Three grounds by space: owner beige `#F5E7D6` / cream `#FFF9F2`, sitter sage `#E3EEE9` / `#F7FBF9`, neutral paper `#F5F3EF` on entry, sign-in and admin.
- Deep teal `#0B4B46` is the only action colour and every action is a pill.
- Terracotta `#A84F32` is the rail's grammar (knot, progress) and the ending action; never a selection or a link on its own.
- Counts and badges are ink; selection is an ink outline plus `aria-current` / `aria-pressed`.
- Readex Pro Variable, self-hosted, one family for both scripts; a bold/light split display on the entry only.
- Persuade (entry) gets the picture, the paw wallpaper and editorial chapters; Operate screens get only the rail.
- Provenance bylines instead of badges; demo notices at full weight; no read receipts.

## Colors

One deep teal to press, terracotta for the rail and for endings, ink for
counts and selections, and a ground that tells the person which space they
are in. All values are HSL triplets in `src/index.css`; the frontmatter gives
their hex.

### Primary
- **Deep Teal** (`primary`): the one action colour. Filled pills, the 56px
  journey arrows on the entry, radio and check fills, the active label of a
  tab or segment, focus rings (`--ring`), the caret, chosen review stars,
  map clusters and selected map markers. White on it 9.96:1; on the grounds
  8.2:1 owner, 8.4:1 sitter, 9.0:1 paper.
- **Pressed Teal** (`primary-hover`): hover and pressed fill.
- **Selected Tint** (`primary-soft`; owner `#D6E9E2`, sitter `#D2E8E0`): the
  capsule under the current tab or segment, the chosen chip, `--accent`
  (menu highlight), my message bubble, interface icon tiles, the desktop
  wordmark when Accueil is the current place.
- **On-Teal Text** (`primary-on-deep`): secondary text on a teal field (7.6:1).
  `primary-deep` is only an alias of `primary`.

### Secondary: terracotta
- **Terracotta** (`brand`, exact triplet `14.75 54.1% 42.7%`): 5.5:1 on white,
  4.5:1 on owner beige, 4.6:1 on sitter sage. Carries:
  - **The rail** (`--thread`, an alias of `--brand`): its reached segments
    (3px, round caps) and its done and current knots.
  - **People and restrictions**: monogram tiles (`brand-soft` ground,
    terracotta initials), the profile's limits, the
    hatching of declared-unavailable days (`.calendar-unavailable`).
  - **The ending action**: the trigger is terracotta text on a ghost pill
    (`ENDING_ACTION`, `brand-soft` on hover); the commit inside its
    confirmation dialog is the filled `ending` pill (`brand`, hover
    **Pressed Terracotta** `brand-hover`, white on it 7.3:1).
- **Terracotta Tint** (`brand-soft`): monogram tiles, ending hover, the
  unavailable-day ground.
- **Rail Locked** (`rail-locked`, `#5F6E69`): the ring of an upcoming or
  locked knot. Stroke only (4.4 to 5.4:1 on the grounds, Gate B measurement).
- **Sand** (`sand`): pending and open statuses beside their icons, the
  simulated-review notice, the animal-art ground. **Sky** (`sky`): defined,
  no call site found.

### Neutral: the three grounds
`SpaceTheme` sets `html[data-space]` from the route and the active space
(`themeSpaceFor`, `src/data/workspace.ts`). Only `--background`, `--card`,
`--popover`, `--secondary(-hover)`, `--muted`, `--border`, `--shadow`,
`--primary-soft` and `--input-edge` change.

| Space | Ground | Surface (`card`) | Hairline | Control edge | Where |
|---|---|---|---|---|---|
| neutral | paper `#F5F3EF` | white | `#E2DFD9` | `#8A8478` | `/welcome`, `/start`, `/register`, `/login`, `/auth`, `/admin/*` |
| owner | beige `#F5E7D6` | cream `#FFF9F2` | `#E4D3BF` | `#8C7A63` | the owner space, and shared screens while it is active |
| sitter | sage `#E3EEE9` | `#F7FBF9` | `#D0DDD6` | `#6F857B` | the sitter space, and shared screens while it is active |

`owner` / `owner-surface` and `sitter` / `sitter-surface` are addressable
directly for the one surface that paints both: the entry's two chapters.

- **Ink** (`--foreground`): all primary text (15.6:1 on paper), every count
  badge, and the selection outline (`--select-outline`, an alias of ink).
- **Secondary Text** (`muted-foreground`): 5.5:1 or better on every ground.
- **Quiet Fill** (`secondary` / `secondary-hover`): secondary and ghost hovers,
  the List/Map track, the current rail step's tint, the
  ended statuses, drafts, the full DemoNotice's icon tile.
- **Muted** (`muted`): inset tiles and the other person's bubble.
- **Hairline** (`border`): decorative separation between open sections and
  inside cards; never the only edge of a control.
- **Control Edge** (`--input-edge`, read by `--input`): the boundary of
  inputs, unselected chips, outline pills and the unreached rail
  segment; at least 3:1 on its own ground and surface in each space.
- **Track** (`track`): progress, slider, switch-off, sheet handle.
- **Shadow tint** (`--shadow`): ink on neutral, a warm brown on owner, a deep
  green on sitter. Never black.

### On the cards
**Star** (`star`): a rating's star, always beside its figure. **Card Ink**
(`card-ink`) and **Deep Shadow** (`shadow-deep`, at 5 to 7 %): the text and the
shadow of the loop's cards. **Confirm Halo** (`confirm-halo`): the ring around
a confirmation's tick.

### Status
`success`, `warning`, `destructive` and `info` each pair with white text at
5.6:1 or better. Destructive red is for danger, error and destruction only.

### Named Rules
**The One Action Colour Rule.** Deep teal is the only colour that means "press
this", and it is always a pill.

**The Knot Is Not A Signal Rule.** Terracotta knots and segments are
decorative (`aria-hidden`). A knot is never the only cue: the
selection carries its ink outline and ARIA state, the step carries its words.
Terracotta never marks a selection alone and is never a link.

**The Ending Rule.** An action that ends something (cancel, withdraw, refuse,
suspend) opens a confirmation; the trigger is terracotta text on a ghost pill,
the commit is the filled terracotta `ending` pill. Never red, never a page's
primary.

**The Ink Count Rule.** A count is not an action: tab, segment, filter and
animal-card counts are ink pills with light text (`bg-foreground
text-background`), spoken in words in the control's accessible name.

**The Ground Tells The Space Rule.** Components never branch on the space;
`html[data-space]` swaps the ground tokens.

**The Two Accents Rule.** CSS `--accent` is shadcn's neutral highlight
(aliased to `primary-soft`); terracotta lives on `--brand` and `--thread`.

## Typography

**Display Font:** Readex Pro Variable (with `ui-sans-serif, system-ui, sans-serif`)
**Body Font:** Readex Pro Variable, the same family

**Character:** One wide, friendly geometric face drawn for Latin and Arabic
together, so both scripts share weight, x-height and rhythm. Self-hosted via
`@fontsource-variable/readex-pro` (imported in `src/main.tsx`, axis 160 to
700, OFL): no third-party font request, and the PWA has it offline.

### Hierarchy
The Operate scale has nine steps; the entry alone adds the Persuade steps.
Each key is registered in `src/lib/utils.ts` so `cn()` treats it as a size,
never a colour.
- **Display Entry** (600 lead, 300 continuation; `display-entry` below lg,
  `display-entry-lg` from lg, 1.02 / 1.0, -0.035em): the welcome promise only,
  split into a semibold lead line and a light continuation.
- **Persuade 2 / 3** (600, fluid 30→44px and 26→36px): the entry's section
  heading and the two chapter titles.
- **Lead** (300 to 400, fluid 17→21px, 1.5): entry paragraphs.
- **H1** (600, fluid 24→30px, 1.14, -0.025em): the one `h1` of every Operate
  screen and flow step. `h1-lg` is an alias of the same value.
- **Title** (600, 20px, 1.25, -0.015em): section headings, empty-state titles.
- **Price** (600, 20px, 1.2, -0.02em, tabular figures): rates, with the unit
  beneath.
- **Card Name** (700, 22px, 1.25): the name on a card of the loop, the first
  thing read on it.
- **Name** (600, 17px, 1.3, -0.01em): a person's or an animal's name.
- **Body** (`base`, 400, 16px, 1.625): prose, held to 56 to 70ch.
- **UI** (15px, 1.4): the workhorse for controls, chips, option rows,
  messages, rail hints.
- **Meta** (`sm`, 14px): secondary lines, rail state words, pin names.
- **Caption** (13px, 1.4): provenance bylines, units, legends, compact
  notices, pin areas.
- **Label** (`xs`, 12px, bold): graphic labels only (tab labels, counts,
  initials), never running text. 12px is the floor.
- `display` / `display-lg` remain in the config with no call site.

### Named Rules
**The One Family Rule.** Readex Pro for everything, both scripts. No display
serif, no system display face, no Google Fonts request.

**The Script-Safe Rule.** No uppercase and no letter-spacing on running
labels. Negative tracking is a display-role property only, and on the entry
Arabic headings drop it entirely (`letter-spacing: 0`, line height 1.28;
Arabic paragraphs 1.75).

**The French Typography Rule.** French copy puts a no-break space (U+00A0)
before `:` `;` `?` `!` and inside « guillemets », so punctuation never
wraps onto a line of its own. The shipped `fr.json` uses U+00A0 throughout;
no check script enforces it, so keep it by hand.

**The Figures Rule.** Readex Pro's figures are proportional; prices and dates
in lists ask for `tabular-nums` at the call site.

## Layout

Mobile-first, one column at 390px; content measures on Operate screens, a
12-column grid on the entry and on desktop discovery.

- **Gutters** (Tailwind `container`): 16px, 24px from `sm`, 32px from `lg`,
  capped at 1400px.
- **Entry grid** (`.entry-wrap`): side margin `clamp(20px, 5.5vw, 80px)`,
  content capped at 1280px, 12 columns with a 24px gutter. The hero copy takes
  6 columns; the owner chapter spans columns 1 to 9 and the sitter chapter
  4 to 12, staggered. Below 1024px everything is one column, the chapter art
  rises above its copy.
- **Owner discovery** (`OwnerExplore`): from `lg` a 12-column grid with a 32px
  gap, the list in 5 columns and the map in 7, the map sticky under the top
  bar. The card loop, the map and an animal's panel share one frame
  (`--explore-top`), so switching view never moves the stage. Below `lg`, list
  or map through the List/Map switch, whose labels give way to their icons
  under 360px.
- **Measures:** flow steps 560px (720px wide); forms and the profile reading
  column 720px; message threads 640px; results and profile frames 1120px.
- **Top bar:** sticky, 56px (72px from md), on the opaque ground of the space
  (`TOP_BAR` / `TOP_BAR_ROW`). From md the tabs sit at the true centre of the
  bar (a `1fr auto 1fr` grid).
- **Pinned layers** reserve scroll padding on `<html>` (`has-pinned-action`,
  `has-bottom-nav`, `has-pinned-action-sm`) so focus is never hidden (WCAG
  2.4.11).
- **Rhythm:** 10px between stacked cards and option rows, 12px in grids, 16
  to 20px inside a card.

## Elevation & Depth

Layered and soft. One light source, above and slightly in front; every shadow
is tinted from the space's `--shadow`. Resting surfaces carry `card`,
card-coloured controls on the ground carry `pill`, only what floats carries
`raised`. Structure is reached in order: spacing, type, open sections with a
hairline, a surface on the ground, real elevation. On the entry, depth is
layering: grounds, then the pictures, then opaque copy blocks and controls.

### Shadow Vocabulary
- **Card** (`0 1px 2px hsl(var(--shadow) / 0.05), 0 8px 24px -6px hsl(var(--shadow) / 0.08)`): every resting `.surface`.
- **Pill** (`0 1px 2px hsl(var(--shadow) / 0.06), 0 4px 12px -3px hsl(var(--shadow) / 0.10)`): card and teal pills on the ground, the segmented control, the desktop tab row, the compact DemoNotice.
- **Raised** (`0 2px 6px hsl(var(--shadow) / 0.06), 0 18px 40px -10px hsl(var(--shadow) / 0.22)`): the mobile tab bar, popovers, sheets, the brief capsule; a pressable card on hover with a fine pointer.
- **Chrome top** (`0 -10px 24px -14px hsl(var(--shadow) / 0.18)`): the top edge of a pinned bottom bar.
- **Chrome bottom** (`0 1px 0 0 hsl(var(--border))`): a hairline under chrome.
- Map pins carry their own edge-plus-shadow because they sit on a map, not a ground.
- **Veil:** a sheet or a dialog darkens the page by ink at 40%, including the strip kept for the scrollbar (`html:has([data-scrim])`), so no light edge stays beside it.

### Named Rules
**The One Idea Per Card Rule.** Never a card inside a card. Inside a card, a
notice is drawn flat (`DemoNotice nested`: a `secondary` tint, no shadow) and
the current rail step is a tint, not a box.

**The Floating Means Raised Rule.** `raised` is reserved for things that float
over content; a resting card earns it only as hover feedback.

**The Forced-Colours Edge Rule.** Pills and chips carry a transparent 1px
border so forced-colours mode, which drops shadows, still draws an edge.

## Shapes

Soft and generous. The radius scale is built on `--radius` (14px): `sm` 10px,
`md` 14px (inputs, selects, menu items), `lg` 18px (popovers, inset tiles,
the entry copy block), `xl` 22px (cards, option rows, the full DemoNotice),
`loop-card` 24px (the cards of the loop, the map beside them),
`2xl` 28px (message bubbles, rail steps, compact notices, phone entry
chapters), `3xl` 36px (desktop entry chapters, sheets, the composer, the
admission stage card), and `full` for every button, chip, badge, tab,
pin, capsule, avatar and icon tile.

The rail's forms: a 3px round-capped line; a 16px knot (a 5-radius ring,
2px stroke) that is filled when done, half-filled from below when current,
and an empty `rail-locked` ring when upcoming. Message bubbles cut one logical corner to `md` on the
writer's side.

**The Pill Rule.** Every action is a capsule. One shape for everything
pressable means the eye learns it once.

**The Round Tile Rule.** Icons and portraits sit in circles: 40px in list rows, 44px in option rows and explore rows, 64px
in empty states.

## Components

### Buttons
`src/components/ui/button.tsx`. Every variant is a full pill, semibold, with
an optional 18px leading icon.
- **Primary** (`default`): teal fill, white label, `pill` shadow, hover
  `primary-hover`. The one dominant action of a context.
- **Surface:** card pill with `pill` shadow on the ground; hover `secondary`.
- **Outline:** card pill with a 1px inset control-edge ring, for use inside a
  card. On the welcome hero, « Se connecter » is an outline pill on the ground
  with a 1.5px inset teal ring and teal label.
- **Secondary / Ghost:** `secondary` fill, or transparent with a `secondary`
  hover.
- **Ending:** terracotta fill, white label, hover `brand-hover`. Only the
  commit inside a `ConfirmAction tone="brand"` dialog, never a page's primary.
- **Destructive:** red fill, destruction only.
- **Sizes:** default at least 44px (20px sides, 15px label, wraps to two
  balanced lines rather than overflow); `sm` 36px, dense secondary only;
  `lg` at least 52px (56px on the welcome hero from lg); `icon` 44 × 44.
- **States:** press `scale(0.97)` over 150ms ease-out. Focus: a 3px `--ring`
  outline, 3px offset (an outline, so it survives forced colours and reads on
  any fill). Disabled: 50% opacity, no pointer events.

### Text actions
`src/components/shared/link-styles.ts`. `ACTION_LINK`: a standalone teal
semibold text action, 44px tall. `INLINE_LINK`: underlined at rest (teal
against body text is only 2.97:1). `ENDING_ACTION`: the terracotta ghost
trigger of an ending.

### Chips and option rows
- **Chip** (`Chip.tsx`): card pill, 44px, 15px label, 1px inset control-edge
  ring. Selected: `primary-soft` fill, teal semibold label, 1.5px inset teal
  ring and a check that pops in. Both label states share one grid cell, so
  choosing never reflows.
- **Option row** (`OptionGroup.tsx`): full-width card, at least 68px, a 44px
  round tile, label, optional description, a radio at the inline end.
  Selected: 2px inset teal ring, the tile turns teal, the radio fills with a
  check. Disabled options stay visible with a dashed edge and say why.

### Selection on objects
A chosen **object** (an animal card, a Messages conversation, a Paramètres
section, an admin nav item) carries the **ink outline** (`--select-outline`,
1.5 to 2px inset) plus `aria-current` or `aria-pressed`. In the card loop the
front card is the selection: real size, full contrast, `aria-pressed`, and its
pin open on the map. Hover is a lighter edition: a `secondary` fill, behind
`(hover: hover) and (pointer: fine)`.

### One main action
A screen or a step has one filled teal pill. What is secondary is an outline,
a text action or a menu; what is rarely needed is revealed on request
(a filter's detail, an animal's optional answers, a request's history). A card
has one main action too: the rest of it opens the same thing. Two buttons
that lead to the same place are one button: a choice is offered by the step
that can act on it. While an answer is missing the main action keeps its place
and its outline, without its fill. On a phone two actions share the row when
they fit, and take a full row each when they do not, the main one first.

### Segmented views
`Segmented.tsx`: the one control for two or three views of one place
(Mes animaux / Explorer, Reçues / Envoyées / Validées, Conversations /
Notifications). A card pill (`p-1`, `pill` shadow) with one `primary-soft`
capsule that slides under the selected label (transform and width,
`--motion-panel` on `--ease-move`; it moves without animation on a re-measure and jumps under
reduced motion). Selected label teal semibold. Equal segments never narrower
than their label. Counts are ink pills. Tabs semantics, arrows mirrored in
Arabic, the view kept in the address. Should the labels not fit (a large
text size), the row scrolls inside its capsule (no scrollbar) instead of
widening the page; the capsule scrolls with it.

### Explore sheet (filters and place)
`ExploreSheet.tsx`: one dialog for « Filtres » and the place, owner and
sitter alike. Below 720px it rises from the bottom (`3xl` top corners, a
grabber, at most 88dvh); from 720px it is a full-height panel at the inline
end — the left in Arabic — `min(28rem, 100vw − 4rem)` wide with `3xl`
corners on its inner edge, so the results stay in view beside it. Same body
either way: a scrolling middle, « Réinitialiser » (ghost) and the teal apply
pill always in view in a footer lifted by `chrome-t`. Focus lands on the
dialog, stays inside it, and returns to the chip that opened it on close —
the dialog is opened from state, so it keeps its opener itself.

### Cards / Containers
- **Corner Style:** `xl` (22px).
- **Background:** `card` on the ground (`.surface`).
- **Shadow Strategy:** `card` at rest; `.surface-press` adds press
  `scale(0.98)` and `raised` on fine-pointer hover.
- **Border:** none outside; hairlines inside, as dividers.
- **Internal Padding:** 16px, 20px from md.

### Inputs / Fields
48px tall, `md` radius, `card` fill, 1px `--input` edge, 16px text. Focus:
teal edge plus an inset 1px teal shadow and a 4px teal halo at 15%. Error:
`aria-invalid` turns the edge red with an icon and words below. Labels always
visible; placeholders are light example text.

### The Rail (signature, Operate)
`src/components/shared/Rail.tsx`, used by the admission hub
(`SitterProfileHome`), request tracking (`tracking.tsx`, `RequestSteps.tsx`)
and the sitter's start (`SitterStart`). An `ol` of steps in a 2rem knot
column. Knot states:
- **done:** a filled terracotta disc; **current:** a terracotta ring with its
  lower half filled, the row tinted `secondary` and `aria-current="step"`;
  **upcoming:** an empty `rail-locked` ring, label in medium muted text.
- **locked** is defined in the type and drawn like upcoming, but **no screen
  produces it today** (`RequestSteps` maps it to the upcoming wording).
- A segment is a 3px terracotta line once the step after it is reached,
  otherwise a 2px basted (dotted: 3px on, 4px off) line in `rail-locked`,
  `GrayText` in forced colours.
- An **ending** (cancelled, withdrawn, expired) replaces the steps that will
  never come: a 28px `secondary` disc with a muted icon and an ink title, an
  outcome and not an error.
- Every step carries its words and a state word; the knot is `aria-hidden`.
  Nothing on the rail animates. Forced colours: knots in `CanvasText` /
  `GrayText` on `Canvas`, segments likewise.

### The entry (signature, Persuade)
`src/pages/onboarding/Welcome.tsx`, `src/components/entry/`. Neutral paper.
- **Bar:** the brand mark and a quiet language switcher (ink, no chip, no
  shadow).
- **Hero:** the promise as Display Entry (semibold lead, light rest), a lead
  paragraph, then « Créer un compte » (primary `lg`) and « Se connecter »
  (teal-ringed outline). The signature picture (`welcome-woman-*`, the woman
  with her dog and cat) whole at the inline end above the fold. A skip link
  to the journeys.
- **Journeys** (`JourneyChapters`, also the `/start` fallback): « Par quoi commencer ? », then the owner chapter on beige and the
  sitter chapter on sage, `3xl` corners (`2xl` on phones), staggered. Each
  chapter's **only** control is the 56px teal arrow named by its title
  (hover nudges the arrow 3px; it mirrors in Arabic). Copy blocks are opaque
  in their chapter's ground, only as wide as their words. Pictures are
  decorative and never mirror.

### The map and its pins
`Explorer.tsx`, `MapPins.tsx`, `map.css`. One basemap, OpenStreetMap Standard,
for every map. One 44px teal pin with a point that marks the place exactly:
the species' illustration in the sitter's space, the pet-sitter's role icon in
the owner's. Selecting it, or its card, approaches the place, opens the pin on
its name and area with the Back button's own expansion (`--motion-reveal`),
and brings the card to the front of the loop. Pins that would cover each other
become one, with their number, and open as a list. A place given
approximately is drawn with its area. The person's own place is a small
distinct marker, never a pin. On a phone a selection stays on the map, with a
row under it to go to the card or the profile.

### The card loop
`use-sitter-loop.ts`. The infinite stack shared by the pet-sitters, the
requests and the animals. Wheel, drag, arrows and a click move it with one
deceleration (`settle`, 335ms), retargeted from where it stands. The card left
in front is remembered.

### Found as it was left
`src/lib/view-memory.ts`, `ProfileRouter.tsx`. A tab of the bar, a space
switch, Back and a reload bring a screen back with its address (filters, view,
open panel), its scroll, its front card and its map camera. A plain link is a
new visit and starts at the top. The current tab tapped again scrolls to the
top. What was typed is a draft and outlives the browser tab.

### Skeletons
`RouteLoading.tsx`. Each screen shape has its own skeleton, on the space's own
ground, shown only when the wait is felt; the content replaces it in place,
with no white screen and no jump. A map shows its land colour under its tiles.

### Navigation
- **Mobile tab bar** (`WorkspaceNav.tsx`): a floating card pill inset 12px,
  `raised`, max 448px, above the safe area. Tabs at least 56px with a 22px
  icon over a 12px label. The current tab sits on a `primary-soft` capsule
  that slides between tabs (transform, 200ms ease-out, direction-multiplied
  by `--nav-dir` in Arabic); label semibold teal, icon stroke 2.25,
  `aria-current`. Count badges are ink (18px, ringed in the bar's card
  colour, « 9+ » above nine), spoken in the tab's name. Four equal shares
  whatever the text size: a label too long for its share ends in « … »;
  the tab's name is unchanged.
- **Header** (`Header.tsx`), from md: the same four tabs. From lg the
  tabs sit at the true centre of the bar; between md and lg they are centred
  in the room the wordmark group leaves (a true centre left that group
  ~170px at 768, and a back control, the lockup and the space badge ran
  under the tabs). The wordmark is not a
  link: Accueil has its tab. The tabs sit in one centred card pill (`pill` shadow), 44px
  items, the current one on a `primary-soft` capsule with a teal semibold
  label; a count sits inline after its label as a 20px ink pill.
- **Flow screens** (`FlowScreen.tsx`): no site chrome, a sticky bar with back
  and progress, the action bar pinned.
- **Back button** (`BackButton.tsx`): one 44px card round pill with a
  mirrored arrow at the inline start of the top bar. With a mouse it opens on
  its name (`ExpandingButton`, 190ms); map pins use the same expansion.
- **Large text:** the top bar and the entry bar are size containers. Below
  16.5em of bar the space badge keeps its pictogram only; below 16em, on a
  screen with a back control, the wordmark gives way to the mark (named
  « ETHALA — Accueil »); on `/welcome` the name gives way below 14.5em so
  the language control stays on screen. Thresholds are measured, in em of
  the bar's own text, so they move with the text size, not the device.

### Honesty components
- **ProvenanceLabel** (`trust.tsx`): a caption byline with a small icon. Only
  « declared » renders; the others throw in development, render nothing in
  production. Not a badge.
- **DemoNotice**, three forms, same words and weight:
  - *Full* (default) on a simulated **action**: a `card` surface, `xl`
    corners, `card` shadow, a 40px `secondary` round tile with the info icon,
    a 15px semibold title and the explanation. Never a footnote.
  - *Compact*, to inform above a list or form: `2xl`, card at 70% with the
    `pill` shadow, a 16px icon, semibold title then 13px muted body.
  - *Compact nested*, inside a card: a `secondary` tint at 60%, `xl`, no
    shadow; forced colours restore a 1px outline.
  Neutral, never teal or sand: it informs and is not pressable.
- **DemoLine / DraftNotice:** one-line muted notes with an icon.
- **Status badges** (`StatusBadge.tsx`): 28px pills, icon plus word. Pending
  and open on `sand`; accepted and done on `success` at 10%; every ended state
  on `secondary` with muted text, told apart by icon and word. Never red.

### Messages
Bubbles: mine at the inline end on `primary-soft`, theirs at the start on
`muted`, `2xl`, one logical corner cut to `md`; author and time in words, no
read receipt. Conversations / Notifications is a stretched `Segmented`; the
current conversation on desktop carries the ink outline.

### Motion
One scale, in `src/index.css` for CSS and `src/lib/motion.ts` for scripts.
Choose by what the interaction is, never by taste.

| Token | Value | For |
| --- | --- | --- |
| `--motion-press` | 150ms, `--ease-out` | a control answering a press or a hover |
| `--motion-reveal` | 190ms, `--ease-move` | a control opening on its own name: Back, a map pin |
| `--motion-fade` | 200ms, `ease` | a colour, an outline or an opacity changing in place |
| `--motion-panel` | 300ms, `--ease-move` | something unfolding or sliding in place: a disclosure, a tab's capsule, a step |
| card loop | 335ms, cubic out | the infinite stack |
| `--motion-page` | 360ms, `--ease-move` | one screen replacing another |
| `--motion-sheet` | 430ms, `--ease-move` | a large surface arriving over the screen |

- **Direction:** screens push along the reading axis, forward from the inline
  end and back from the inline start, whether Back is a button, the browser or
  a link such as « Modifier ». Steps inside one panel are stacked: the next
  rises from below, the previous comes back from above. Arabic mirrors the
  horizontal axis only.
- **Interruptible:** what can be triggered twice quickly is a transition, or a
  script that starts from the state on screen. Keyframes are for arrivals.
  The second half of a double click never acts on the screen just opened.
- **Large surfaces** use `--ease-drawer`, a line being drawn `--ease-draw`.
- **Picture rise:** the entry pictures start 12px low and rise over 560ms
  (opacity 0.55 → 1 for the chapter art, 420ms); they are never hidden.
- **Press:** `scale(0.97)` for buttons, chips, pins and the journey
  arrow; `0.98` for pressable cards; `0.99` for option rows and the brief
  capsule.
- **Small arrivals:** `fade-in` 220ms, `scale-in` and `pop` 180ms, exits faster than entrances.
- **Reduced motion:** the device setting and ETHALA's own preference
  (`html.reduce-motion`, Paramètres › Préférences) collapse every animation
  to 0.01ms (not `none`, so Radix still receives
  `animationend`) and keep a transition on `opacity` and `visibility` only.
  Scripts ask `motionReduced()`. Pictures do not rise; the map jumps to its
  place.

### Accessibility, RTL and forced colours
- Every target is at least 44px; tabs 56px; journey arrows 56px.
- Text resized to 130, 150 and 200% (root size) at 390, and to 200% at
  1280, causes no horizontal scroll and leaves every control on screen or
  in a scrolling row (Phase 12 check on ten screens, fr and ar). Long words
  in narrow rows may break (`break-words`, `hyphens-auto`).
- Selection is never colour alone: outline or ring, check, size, weight,
  and `aria-current` / `aria-pressed` / `aria-selected`.
- Arabic sets `<html dir="rtl">`; layout uses logical properties; directional
  icons flip; `--nav-dir: -1` reverses the tab capsule. Geography and art
  never mirror; the words inside a pin follow the page.
- User text is isolated with `<bdi>` or `dir="auto"`.
- **Forced colours:** pills keep their transparent border; button focus is an
  outline; rail knots and segments use `CanvasText` / `GrayText` / `Canvas`;
  the entry arrow gets a 2px `LinkText` border, chapters a 1px `CanvasText`
  border; a nested notice
  regains a 1px outline.
- No dark mode: there is deliberately no `.dark` palette.

## Do's and Don'ts

### Do:
- **Do** read `--background` / `--card` / `--border` / `--secondary` / `--shadow` / `--input-edge` and let `html[data-space]` choose the ground; only the entry chapters address `owner` / `sitter` directly.
- **Do** make every action a pill, and make deep teal `#0B4B46` the only filled action colour on a screen.
- **Do** give an ending (cancel, withdraw, refuse, suspend) a terracotta ghost trigger and a `ConfirmAction tone="brand"` dialog whose commit is the filled `ending` pill.
- **Do** mark a chosen object with the ink outline (`--select-outline`, 1.5 to 2px) plus `aria-current` or `aria-pressed`.
- **Do** draw counts as ink pills and say them in words in the accessible name.
- **Do** use the Rail for any sequence of steps, with a word for every state.
- **Do** take a duration and an easing from the motion scale, and reuse the animation of the interaction that already does the same thing.
- **Do** register any new type size or shadow key in `src/lib/utils.ts` as well as `tailwind.config.ts`.
- **Do** write French with a no-break space before `: ; ? !` and inside « ».
- **Do** give every claim about a sitter a `ProvenanceLabel` and every simulated action a full-weight `DemoNotice` (`nested` inside a card).
- **Do** isolate user text with `<bdi>` or `dir="auto"` and test every screen in Arabic and in forced colours.

### Don't:
- **Don't** use terracotta, `brand-soft`, sand or sky for a primary action, a focus ring, a link or a selection on its own.
- **Don't** draw a teal count badge: counts are ink.
- **Don't** start a map, a marker or a card stack of your own: pass items to `Explorer`.
- **Don't** use destructive red for an ending; red is for destruction and errors.
- **Don't** nest a card inside a card; inside a card use a tint.
- **Don't** put detail cards on the map: the pin says the name and the area, the list holds the details.
- **Don't** render a trust badge, public rating, verified mark, response time, online dot, payment total or booking calendar; there is no mechanism behind any of them.
- **Don't** show "sent", "delivered", "read" or "seen" in Messages, or "available" for a sitter who has not declared themselves busy.
- **Don't** use uppercase or letter-spacing on running labels, a second typeface, or text below 12px.
- **Don't** mirror the entry art or the map in Arabic.
- **Don't** rely on colour alone for any state, or on a hairline as the only edge of a control.
