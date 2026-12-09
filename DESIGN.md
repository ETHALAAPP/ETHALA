---
name: ETHALA
description: Pet-sitting marketplace for Algeria, mobile-first, in French, Arabic and English. The animal is the unit of every screen.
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
  primary-on-deep: "#CFE3DC"
  secondary: "#E9E7E2"
  secondary-hover: "#DDDAD4"
  muted: "#F0EEEA"
  muted-foreground: "#4F5E5A"
  track: "#B6C2BE"
  brand: "#A84F32"
  brand-hover: "#8A4129"
  brand-soft: "#F8E9E2"
  sand: "#F5E7D6"
  sky: "#E2EFF8"
  success: "#166534"
  warning: "#9A5700"
  destructive: "#B91C1C"
  info: "#1D4ED8"
  border: "#E2DFD9"
  input: "#78877F"
  shadow-ink: "#152825"
typography:
  display:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.125rem"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  display-lg:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.25rem"
    fontWeight: 600
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.14
    letterSpacing: "-0.025em"
  headline-lg:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  price:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\" 1"
  name:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.3
  caption:
    fontFamily: "Readex Pro Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  sm: "10px"
  md: "14px"
  lg: "18px"
  xl: "22px"
  2xl: "28px"
  3xl: "36px"
  full: "9999px"
spacing:
  gutter: "16px"
  gutter-sm: "24px"
  gutter-lg: "32px"
  card-pad: "16px"
  card-pad-lg: "20px"
  stack: "10px"
  grid: "12px"
  section: "32px"
  touch-min: "44px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-surface:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-surface-hover:
    backgroundColor: "{colors.secondary}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-lg:
    rounded: "{rounded.full}"
    padding: "10px 24px"
    height: "52px"
  button-sm:
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "36px"
  chip:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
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
  button-ending:
    textColor: "{colors.brand}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-ending-hover:
    backgroundColor: "{colors.brand-soft}"
  brief-capsule:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "6px"
  tab-bar:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.full}"
    padding: "6px"
  tab-active:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
  status-pending:
    backgroundColor: "{colors.sand}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    height: "28px"
  status-declined:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.full}"
    height: "28px"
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

This documents the ETHALA 1.0 system that **exists in the code**, not an
aspiration. The technical source is `src/index.css` (the `[data-space]`
token blocks, the component layer and the map markers) and
`tailwind.config.ts` (`theme.extend`).

`PRODUCT.md` governs product truth and `CLAUDE.md` governs the design
workflow. **Product truth outranks every visual decision in this file.**

## Overview

**Creative North Star: "Two Homes, One Door"**

One design system with two grounds. The space a person is working in decides
the ground under every screen: the owner space sits on a warm beige with
cream surfaces, the sitter space on a pastel sage with near-white surfaces,
and the door into both (welcome, sign-in, the first choice) is neutral paper.
Components read the same tokens everywhere; one attribute on `<html>` swaps
them, so a person always knows which side they stand on without a label.

Colour does three jobs. Deep teal `#0B4B46` is the only thing you can press,
and it is always a pill. Terracotta `#A84F32` carries people, restrictions and
the secondary action that ends something. The ground tells the space. The
type is one family, Readex Pro, drawn for Latin and Arabic together. Structure
comes first from spacing, type and open sections separated by hairlines;
then one surface per idea; only what floats gets the raised shadow.

**The rule that shapes everything else is honesty.** ETHALA is a prototype with
no backend, and the interface may not imply a capability that does not exist.
There are no trust badges, public ratings, "verified" marks, response-time
chips or online dots, because `SitterProfile` carries no such field. Every
claim about a sitter wears a provenance byline (`ProvenanceLabel`,
`src/components/shared/trust.tsx`); only the "declared" category may render,
the others throw in development. Simulated actions carry a full-weight
`DemoNotice`; information uses its compact form. Owner map positions are
approximate. Sitter points are precise only after confirmation. The owner's review after a care is local and said
to be so. Messages show when a note was written on this device and never
"sent", "delivered", "read" or "seen".

The 1.4 description (one mist `#EDF2F0` ground, white cards, teal `#0F766E`,
a deep-teal home hero, profile folds) is retired; do not restore it.

**Key Characteristics:**
- Three grounds by space: owner beige `#F5E7D6` / cream `#FFF9F2`, sitter sage `#E3EEE9` / `#F7FBF9`, neutral paper `#F5F3EF` on entry.
- Deep teal `#0B4B46` is the only action colour and every action is a pill.
- Terracotta `#A84F32` for people, restrictions, endings and the labelled cancel/withdraw action.
- Readex Pro Variable for Latin and Arabic, self-hosted, semibold display with negative tracking.
- One explore kit (place, Filtres, count and order, List/Map) in both spaces, with a shared Positron map.
- An edge-to-edge welcome and an organic split for the first choice.
- Provenance bylines instead of badges; demo notices at full weight on simulated actions; no read receipts.

## Colors

One deep teal to press, terracotta for living things and endings, and a
ground that tells the person which space they are in. All values are HSL
triplets in `src/index.css`; hex values are those recorded in its comments
(or computed from the triplet where no comment gives one, marked *computed*).
Contrast ratios marked *computed* were calculated for this file from the
triplets with the WCAG formula.

### Primary
- **Deep Teal** (`primary`, `#0B4B46`): the one action colour. Filled pills,
  radio and check fills, the active-tab label, focus rings (`--ring`), the
  caret, count badges, map clusters and selected markers, done timeline
  steps. White on it 9.96:1 (*computed*, and so stated in the CSS since this
  review); on the grounds 8.2:1 owner, 8.4:1 sitter, 9.0:1 paper (*computed*).
- **Pressed Teal** (`primary-hover`, `#073833`): hover and pressed.
- **Selected Tint** (`primary-soft`, `#D9EAE5`; owner `#D6E9E2`, sitter
  `#D2E8E0`): the selected state (chip, segmented capsule, tab capsule, menu
  highlight via `--accent`, the area chip), my message bubble, interface icon
  tiles. Teal text on it 8.0:1 (CSS comment).
- **On-Teal Text** (`primary-on-deep`, `#CFE3DC`): secondary text on a teal
  field (the sitter half of `/start`). 7.6:1 computed. `primary-deep`
  remains only as an alias of `primary`; the 1.4 deep-teal hero is gone.

### Secondary: terracotta
- **Terracotta** (`brand`, `#A84F32`, the exact triplet
  `14.75 54.1% 42.7%`): people (monograms), restrictions (the profile's
  limits, the hatching and strike-through of declared unavailable days), and
  the one secondary action that **ends** something — withdraw, cancel
  (`ENDING_ACTION` in `src/components/shared/link-styles.ts`: terracotta text
  on a ghost pill, `brand-soft` on hover; confirmed by `ConfirmAction
  tone="brand"`, a terracotta fill that darkens to **Pressed Terracotta**
  `brand-hover` `#8A4129` on hover, white on it 7.3:1 *computed*). Always with
  a label and an icon. Never a selection and never a state: the timeline's
  endings and the review's stars are not terracotta. 5.5:1 on white, 5.2:1 on
  owner cream, 4.6:1 on sage, 4.5:1 on owner beige (*computed* on the exact
  triplet; the earlier rounded `15 54% 43%` gave #A95032 and 4.45:1 on beige,
  just under AA).
- **Terracotta Tint** (`brand-soft`, `#F8E9E2`): monogram tiles, ending
  markers, the ending-action hover, the unavailable-day ground.
- **Sand** (`sand`, `#F5E7D6`): the pending and open statuses (with their
  icons), the simulated-review notice, the animal-art ground. **Sky**
  (`sky`, `#E2EFF8`): defined, currently without a call site.
- **Art ground** (`ART_GROUND`, `#EADA9E`): the ground of the supplied animal
  pictures, an art constant in `src/components/illustrations/art-ground.ts`,
  not a token.

### Neutral: the three grounds
`SpaceTheme` (`src/components/layout/SpaceTheme.tsx`) sets
`html[data-space]` from the route and the active space (`themeSpaceFor`,
`src/data/workspace.ts`) in a layout effect, and keeps `meta theme-color` in
step. Only `--background`, `--card`, `--popover`, `--secondary(-hover)`,
`--muted`, `--border`, `--shadow` and `--primary-soft` change.

| Space | Ground | Surface (`card`) | Hairline | Where |
|---|---|---|---|---|
| neutral | paper `#F5F3EF` | white | `#E2DFD9` *computed* | `/welcome`, `/register`, `/login`, `/start`, `/auth` |
| owner | beige `#F5E7D6` | cream `#FFF9F2` | `#E4D3BF` | the owner space and shared screens while it is active |
| sitter | sage `#E3EEE9` | `#F7FBF9` | `#D0DDD6` | the sitter space and shared screens while it is active |

`owner` / `owner-surface` and `sitter` / `sitter-surface` are also
addressable directly, for the one screen that paints both (`/start`).

- **Ink** (`ink`, `--foreground`, `#18211F`): all primary text. 15.6:1 on
  paper (CSS comment); 13.5:1 on owner beige, 13.9:1 on sitter sage
  (*computed*).
- **Secondary Text** (`muted-foreground`, `#4F5E5A`): 5.5:1 on owner beige,
  5.7:1 on sitter sage, 6.4 to 6.5:1 on their surfaces (*computed*).
- **Quiet Fill** (`secondary` / `secondary-hover`): secondary and ghost
  hovers, the List/Map track, demo-notice tiles, the ended statuses, drafts.
- **Muted** (`muted`): inset tiles (needs preview, request facts) and the
  other person's bubble.
- **Hairline** (`border`): separation between open sections and inside
  cards. Never the only edge of a control.
- **Control Edge** (`input`, `#78877F`): inputs, unselected chips, outline
  pills. 3.6:1 on white (CSS comment); 3.1:1 owner beige, 3.2:1 sitter sage
  (*computed*) — at the 3:1 floor on the bare grounds.
- **Track** (`track`, `#B6C2BE`): progress, slider, switch-off, sheet handle.
- **Shadow tint** (`--shadow`): ink on neutral, `24 35% 18%` warm brown on
  owner, `170 40% 10%` deep green on sitter.

### Status
`success`, `warning`, `destructive` and `info` each pair with white text at
5.6:1 or better (CSS comment). Destructive red is for danger, error and
destruction only.

### Named Rules
**The One Action Colour Rule.** Deep teal is the only colour that means
"press this", and it is always a pill.

**The Ending Rule.** An action that ends something (withdraw, cancel) is
terracotta text on a ghost pill with its icon, confirmed in a terracotta
dialog. An ending is an outcome, not a destruction: never red, never a
primary fill.

**The Living Things Rule.** Terracotta, `brand-soft`, sand and sky carry
animals, people, restrictions and endings. They never carry hover of a
non-ending control, focus or selection, and never fill a primary action.
Exceptions in the build: the resting fill of an illustrated animal card
(selection is the teal ring and check) and sand on the pending and open
statuses, always beside their icon.

**The Ground Tells The Space Rule.** Components never branch on the space;
`html[data-space]` swaps the ground tokens. Owner is warm, sitter is cool,
entry is neutral paper.

**The Two Accents Rule.** CSS `--accent` is shadcn's neutral highlight
surface (aliased to `primary-soft`); terracotta lives on `--brand`.

**The Unsent Is Uncoloured Rule.** A request in preparation never wears a
status colour.

**The Art Constants Rule.** Picture colours (the art ground, the welcome
scene's `#5E8A5B` backdrop and its green gradient) are artwork constants, not
tokens.

## Typography

**Display Font:** Readex Pro Variable (with `ui-sans-serif, system-ui, sans-serif`)
**Body Font:** Readex Pro Variable, the same family

**Character:** One wide, friendly geometric face drawn for Latin and Arabic
together, so both scripts share weight, x-height and rhythm. Self-hosted through
`@fontsource-variable/readex-pro` (imported in `src/main.tsx`, axis 160 to 700,
OFL): no request to a third-party font host, and the PWA has it offline. It
replaces Inter plus a Noto Sans Arabic fallback. Sizes sit a step below where
Inter's were because the face is wide.

### Hierarchy
- **Display** (600, 34px, 1.08, -0.03em; `display-lg` 52px, 1.04, -0.035em from
  md): defined in `tailwind.config.ts`, currently without a call site; the
  welcome promise sets its own `clamp(2rem, 9vw, 3.5rem)` at the same weight,
  1.04 and -0.035em.
- **Headline** (600, 28px, 1.14, -0.025em; `h1-lg` 36px from md): the one `h1`
  of a screen, including every flow step.
- **Title** (600, 20px, 1.25, -0.015em): section headings and empty-state titles.
- **Price** (600, 22px, 1.2, -0.02em, tabular figures): the rate on a sitter
  card and the pinned profile bar, always with its unit underneath.
- **Name** (600, 18px, 1.3, -0.01em): a person's or an animal's name.
- **Body** (400, 16px, 1.625): descriptions and profile prose, held to 56 to 70ch.
- **Label** (600 when selected or primary, 400 to 500 otherwise, 15px): the
  workhorse size for chip labels, option rows, capsule titles, message text and
  request facts.
- **Caption** (400, 12px): provenance bylines, units, fact labels. 11px only for
  tab-bar labels and count badges.
- Placeholders are light (300) and muted.

### Named Rules
**The One Family Rule.** Readex Pro for everything, both scripts. No display
serif, no system display face, no Google Fonts request.

**The Script-Safe Rule.** No uppercase and no letter-spacing on running labels:
uppercase is a no-op in Arabic and tracking breaks cursive joining. Negative
tracking is a display-role property only.

**The Figures Rule.** Readex Pro's figures are proportional; prices and dates in
lists ask for `tabular-nums` at the call site.

## Layout

Mobile-first, a single column at 390px, with content measures rather than a
grid system.

- **Gutters** (the Tailwind `container`): 16px, 24px from `sm`, 32px from `lg`,
  capped at 1400px.
- **Measures:** flow steps 560px (720px when `wide`); forms, the brief capsule,
  results lists, the sitter profile's reading column and pinned bar 720px;
  message threads and their composer 640px; home 1080px; results and profile
  frames 1120px.
- **Rhythm:** 10px between stacked cards and option rows, 12px in card grids,
  32 to 40px between home sections, 16 to 20px inside a card (28px on the
  profile from md).
- **Top bar:** sticky, 56px tall (72px from md), on the opaque ground of the
  space (`TOP_BAR` / `TOP_BAR_ROW`, `src/components/shared/top-bar.ts`)
  shared by the browsable header, every flow step and a conversation, so the
  back button sits at the same point on all of them. No rule, no fill.
- **Pinned layers:** flow action bars, sheet footers and the message composer
  sit on their ground with the upward `chrome-t` shadow. Every pinned layer
  reserves scroll padding on `<html>` (`has-pinned-action`, `has-bottom-nav`,
  `has-pinned-action-sm`) so focused controls are never hidden (WCAG 2.4.11).
- **Entry:** `/welcome` and `/start` own the whole viewport, edge to edge,
  with safe-area padding; no site chrome.
- **Map:** the map fills the height left under the explore bar (measured; at
  least 320px), above the floating tab bar on a phone.

## Elevation & Depth

Layered and soft. One light source, above and slightly in front: every shadow
has a y offset and a wide blur, tinted from the space's `--shadow` (ink on
neutral, a warm brown on owner, a deep green on sitter), never black. Resting
containers carry `card`; card-coloured controls on the ground carry `pill`;
only what genuinely floats carries `raised`. Structure is reached in this
order (the comment at the top of `src/index.css`): spacing and grouping,
typography, open sections separated by a hairline, a surface on the ground,
real elevation.

### Shadow Vocabulary
- **Card** (`0 1px 2px hsl(var(--shadow) / 0.05), 0 8px 24px -6px hsl(var(--shadow) / 0.08)`): every resting `.surface`.
- **Pill** (`0 1px 2px hsl(var(--shadow) / 0.06), 0 4px 12px -3px hsl(var(--shadow) / 0.10)`): card and teal pills on the ground, header icon buttons, the segmented nav.
- **Raised** (`0 2px 6px hsl(var(--shadow) / 0.06), 0 18px 40px -10px hsl(var(--shadow) / 0.22)`): the brief capsule, the tab bar, the pinned profile bar, popovers, menus, selects, sheets; and a pressable card on hover with a fine pointer.
- **Chrome top** (`0 -10px 24px -14px hsl(var(--shadow) / 0.18)`): the top edge of a pinned bottom bar.
- **Chrome bottom** (`0 1px 0 0 hsl(var(--border))`): a hairline under chrome where needed.

### Named Rules
**The One Idea Per Card Rule.** One card holds one idea, thumb-sized. Never a
card inside a card; inside a card, use a `muted` or tinted tile instead.

**The Floating Means Raised Rule.** `raised` is reserved for things that float
over content. A resting card earns it only as hover feedback.

**The Forced-Colours Edge Rule.** Pills and chips carry a transparent 1px
border so that forced-colours mode, which drops shadows, still draws an edge.

## Shapes

Soft and generous. The radius scale is built on `--radius` (14px): `sm` 10px,
`md` 14px (inputs, selects, menu items), `lg` 18px (popovers, menus, inset
tiles), `xl` 22px (every card and option row), `2xl` 28px (message bubbles),
`3xl` 36px (the review card, the bottom sheet's top corners, the message
composer), and `full` for every button, chip, badge, tab, capsule, avatar and
icon tile.

Message bubbles cut one corner to `md` on the writer's side (inline end for
mine, inline start for theirs), using logical corners so the cut follows the
reading direction. The request summary is shaped as a pass: a dashed 2px rule
across the card with two round notches cut into its edges in the ground
colour.

**The Pill Rule.** Every action is a capsule, the shape of an iOS notification.
One shape for everything pressable means the eye learns it once.

**The Round Tile Rule.** Icons and portraits sit in circles: 40px in list rows,
44px in option rows and the capsule, 48px in sitter cards, 64px in empty states.

## Components

### Buttons
- **Shape:** full pill (`rounded-full`) for every variant; semibold label;
  optional leading 18px icon (`src/components/ui/button.tsx`).
- **Primary** (`default`): teal fill, white label, `pill` shadow; hover
  `primary-hover`. The one dominant action of a context.
- **Surface:** card-coloured pill with `pill` shadow on the ground; hover `secondary`.
  The resting secondary action (the home's "Devenir pet-sitter").
- **Outline:** card pill with a 1px inset `input` ring, used inside a
  card where a shadow would not read (suggested sitters under a page that
  already has a primary).
- **Secondary / Ghost:** `secondary` fill, or transparent with a `secondary` hover.
- **Destructive:** red fill, only for destruction.
- **Sizes:** default 44px tall (20px side padding, 15px label); `sm` 36px for
  dense secondary controls, never a page's primary; `lg` at least 52px, 24px
  padding, 16px label, allowed to wrap to two balanced lines inside the capsule
  rather than overflow a 320px screen; `icon` 44×44.
- **Press:** `scale(0.97)` over 150ms with the strong ease-out. Focus: 2px teal
  ring with a 2px offset. Disabled: 50% opacity, no pointer events.

### Text actions
Defined once in `src/components/shared/link-styles.ts`.
- **ACTION_LINK:** a standalone text action on its own line ("Voir toute la
  liste", "Modifier Rex"): teal, semibold, 14px, 44px tall, a card pill
  appears on hover. No underline; position and weight say "action".
- **INLINE_LINK:** a link inside a sentence. Teal against body text is only
  2.97:1, so it is underlined at rest (WCAG 1.4.1), thicker on hover.

### Chips
- **Style:** card pill, 44px tall, 16px side padding, 15px label, 1px inset
  `input` ring plus a hairline shadow (`src/components/shared/Chip.tsx`).
- **Selected:** `primary-soft` fill, teal semibold label, 1.5px inset teal ring
  and a check glyph that pops in. Never colour alone.
- **No reflow:** both label states are stacked in one grid cell, so choosing
  never changes the chip's width under the finger.
- `Chip` is a checkbox (multi-select); `ChipGroup` is a Radix radio group
  (single value, arrow keys, one tab stop). `null` renders nothing selected:
  no pre-selected choice the person never made.

### Option rows
`src/components/shared/OptionGroup.tsx`: full-width cards, at least 68px
tall, `xl` radius, `card` shadow, a 44px round icon tile (or an animal
portrait), label, one optional line of description, and a 24px radio at the
inline end. Selected: 2px inset teal ring, the icon tile turns teal, the radio
fills teal with a check. Disabled options stay visible with a dashed outline on
the ground and must say why, never a faded copy.

### Cards / Containers
- **Corner Style:** `xl` (22px).
- **Background:** `card` on the ground (`.surface` in `src/index.css`):
  cream `#FFF9F2` on owner beige, `#F7FBF9` on sitter sage, white on paper.
- **Shadow Strategy:** `card` at rest; a pressable card adds `.surface-press`
  (press `scale(0.98)`, `raised` on hover with a fine pointer).
- **Border:** none outside; hairlines only inside, as dividers.
- **Internal Padding:** 16px, 20px from md.
- **Sitter card** (`src/components/sitter/SitterCard.tsx`): monogram or photo,
  name, place, headline (3 lines max), match reasons, one provenance byline
  (with the demo tag for fixtures), then a hairline and the closing line of
  price plus one action. The whole card is one stretched link with one tab stop.
- **Sitter profile** (`src/components/sitter/SitterProfileView.tsx`, also the
  sitter's own preview): **open sections separated by hairlines**, no folds
  (the 1.4 `ProfileFold` is retired), in the order an owner decides: profile,
  fit (only after a search), animals as pictures, services and prices, about,
  hosting as a pictogram grid (« Non précisé » outlined in dashes, never a
  « no »), restrictions as terracotta pictograms (omitted when there are
  none), the month of declared unavailability (`.calendar-unavailable`:
  terracotta hatching on `brand-soft`, the number in ink with a terracotta
  strike-through, and a name — every other day is « à confirmer », never
  available; the arrow keys stop at the first day that is not past), then
  evidence.
- **Service and price rows** (profile glance, "Services et tarifs"): service
  and price share a line while they fit and the price wraps **under** the
  service when they do not (`flex-wrap`, the amount never broken, its unit
  allowed to wrap after it). A `shrink-0` price beside a squeezable name is
  what made "Promenade" run into "600 DA" at 360px.
- **Grouped list** (`LIST_GROUP` / `REGISTER_ROW` / `ROW_ICON`,
  `src/components/shared/register.ts`): navigable rows inside one card, divided
  by hairlines, 64px minimum, a `primary-soft` round icon tile at the start,
  `secondary` hover. A navigation row is never a card of its own; that
  silhouette belongs to choices and results.

### Inputs / Fields
- **Style:** 48px tall, `md` radius, `card` fill, 1px `input` border, 16px
  padding, 16px text; textareas 96px minimum (`input.tsx`, `textarea.tsx`,
  `select.tsx`).
- **Focus:** the border turns teal and doubles with an inset 1px teal shadow,
  plus a 4px teal halo at 15%.
- **Error:** `aria-invalid` turns the border red; the message below has an icon
  and words. **Disabled:** 50% opacity.
- **Labels:** always visible above the field; placeholders are light example
  text, never the label.

### InfoTip ("!")
`src/components/shared/InfoTip.tsx`: a grey 18px `InfoMark` inside a 44px round
button whose name is "Plus d'informations : topic", opening a Radix popover
(works for a thumb, closes with Escape). **May hide:** only the *why* behind a
question, how an answer is used. **May never hide:** an error, a constraint, a
format, a privacy fact about who sees the answer, an honesty statement or a
demo marker. Those stay visible.

### Animal categories (ETHALA 1.7)
`src/components/shared/AnimalCategories.tsx`: the thirteen animals of the
catalogue (`src/data/animal-catalogue.ts`) — dog, cat and bird first — then
« Autre », three to a row, the **same** cards, order and words on both sides
of the marketplace. The pictures are the supplied images, served as WebP at
192 and 384 px through `srcset` (`AnimalPortrait`), lazy below the first rows;
« Autre » is a paw on the art ground. Selected: a 2.5px teal ring drawn on an
`::after` overlay (an inset shadow would paint under the picture) plus a teal
check badge at the top end.

- `single` (the owner's « Pour quel animal ? »): toggle buttons
  (`aria-pressed`); tapping the chosen one again deselects it. Once one is
  chosen the others **recede**: the button scales to 0.97 and only its
  picture dims and blurs (`opacity .55`, `blur 2px`, `saturate .7`, 200ms
  ease-out). The label stays sharp in the muted ink (6.3:1) and the button
  itself is never filtered, so its focus ring keeps full contrast; a receded
  card under keyboard focus shows its picture at full strength. Reduced
  motion: no scale, no transition.
- `multi` (the sitter's accepted animals): checkboxes, labelled in the plural,
  no receding.

### Kind list (ETHALA 1.7)
`src/components/shared/KindList.tsx`: the breed or species list of one
category (`src/data/animal-kinds.ts`, searchable in the three languages and
by alias, accents ignored), as a radio group for an owner and a checkbox
group for a sitter's « certaines races uniquement ». Practical order, never a
popularity claim. « Autre » opens a text field; « Je ne sais pas » moves on.
Optional for the owner, and skipped for categories where the classification
does not change the care (mouse, ferret). Since 1.7 it **is** read, by one
module only — `src/data/compatibility.ts` — and only against a sitter who
restricts kinds: a listed kind can be confirmed or excluded; an unknown or
free-text kind is never matched automatically, it is « à confirmer ». A breed
never says anything about behaviour, and the screens say so.

`src/components/shared/KindPicker.tsx` is the same choice inside the full
animal form (`/owner/pets/*`): the first kinds as chips, a search field, the
rest on demand, « Autre » and « Je ne sais pas ». Same catalogue, same rule,
same note.

### The brief capsule (signature)
`src/components/search/BriefCapsule.tsx`: one card pill with the `raised`
shadow and 6px padding. At the start, the animal's 44px portrait (a paw on the
terracotta tint when no animal is chosen); in the middle, the animal in words
over the parts of the brief (care, dates, zone, budget) separated by middots,
each part isolated in `<bdi>`; at the end, an inner 40px teal pill "Modifier"
with the filter icon and a white count badge. It is one control with one tab
stop: its accessible name is the action, the summary is its description. It
heads the sitter profile (`src/pages/SitterProfile.tsx`) and the request
review (`RequestReview.tsx`); results use the explore kit instead, so every card below reads as an answer to it.

### The request pass
`src/components/request/RequestSummary.tsx`: one component for the pre-send
summary, the success screen, the owner's request and the sitter's incoming
request. The animal's portrait and name, a dashed perforation with two notches,
then a two-column grid of labelled segments (care, dates, zone, rate) with 14px
icons over semibold values, an inset `muted` tile for the animal's facts and
needs, and a provenance byline. It never shows anything as "confirmed": the
price is what was displayed, not a charge. The status badge appears only on
a request that exists.

### Status badges
`src/components/shared/StatusBadge.tsx`: 28px pills, 12px semibold, always an
icon plus a word. Pending (clock) and open (megaphone): `sand` with a 1px
inset ink ring at 14%. Accepted (check) and, since 1.0, **done** (double
check — the owner confirmed the care took place): `success` at 10% with
success text. The ended states share one neutral family, `secondary` with
muted text, told apart by icon and word: declined and not chosen (cross),
withdrawn (undo), cancelled (ban), past (calendar cross), outdated (pencil).
Never red.

### Segmented views
`src/components/shared/Segmented.tsx`: the one control for two or three views
of one place — Mes animaux / Explorer, the sitter feed's tabs, Reçues /
Envoyées / Validées, Conversations / Notifications. A card pill (`p-1`,
`pill` shadow) with one `primary-soft` capsule that slides under the selected
label (transform and width, 200ms ease-out; it jumps under reduced motion);
the selected label is teal and semibold. `stretch` fills the width, equal
segments by default (`minmax(min-content, 1fr)`: equal while every label fits,
never narrower than its own label — the others give up the difference, so a
label is never cut at 320px); a segment may carry a teal count. Under 360px
the labels are 13px with 10px sides. Tabs semantics, arrow keys mirrored in
Arabic, one tab stop. The view lives in the address.

### Entry: welcome and the organic split (ETHALA 1.0)
`src/pages/onboarding/`, on the neutral theme.
- **Welcome** (`/welcome`): edge to edge. The supplied scene fills the screen
  (`object-cover`, settling from 1.04 over 1.4s, `.welcome-art`) under a
  bottom gradient to deep green; the promise in white, `clamp(2rem, 9vw,
  3.5rem)`, 1.04, -0.035em, rising in with its text and actions
  (`.welcome-rise`, staggered 60ms). Two full-width large pills: a white pill
  with teal text and a translucent white-ringed pill. On a wide screen
  (`landscape-wide`, aspect at least 5/4 — a plugin variant, not a `screens`
  entry, which would disable every `min-[…]`/`max-[…]` variant) a cream veil
  runs from the start edge, the pills return to teal and `surface`, and in
  Arabic the scene is mirrored so the people still face the words.
- **Start** (`/start`, ETHALA 1.2): beige owner section above a deep-teal
  sitter section (`bg-primary`, subtitle in `primary-on-deep`, 7.6:1), joined
  by one smooth asymmetric curve. Owner copy on the start side and picture on
  the end side; sitter picture on the start side (larger) and copy on the end
  side; mirrored in Arabic. The suitcase and leash sit inline before each
  subtitle, in its colour, with no tile. **Only the round 56 px arrow under
  each copy block navigates** (teal on beige, white on teal, each with a ring
  offset in its own ground); sections and pictures are not links. Each
  picture is capped to the room the copy column leaves.
- **BrandMark** (ETHALA 1.2): the transparent official mark sits directly on
  the ground — no tile, no clipping, no shadow.
- **Sitter application** (ETHALA 1.2, `pages/sitter/apply/`): `FlowScreen`
  steps with a progress bar (general information is « Step n of 4 »); the
  dashboard groups requirements in three numbered groups plus an optional one,
  each counted. Identity specimens are fictional SVG cards watermarked
  « FICTIONAL SPECIMEN » on a solid paper band; a chosen specimen carries the
  teal ring **and** a check badge (focus draws a ring alone).
- **Admin demo** (ETHALA 1.2, `/admin`, Operate mode, neutral paper): a side
  navigation from `lg` (a scrolling pill strip below), a demo banner on every
  page, status pills (teal for approved, terracotta for declined and
  suspended, neutral otherwise — always with their label), table rows from
  `lg` and stacked below, the dossier's decision panel beside it from `xl`.
  Ending decisions (decline, suspend, hide) are terracotta outline buttons
  with a `brand-soft` hover; confirmations are teal.

### The explore kit (ETHALA 1.0)
`src/components/explore/`, the same in both spaces (owner Accueil › Explorer,
results, the sitter feed).
- **ExploreBar:** card pills with the `pill` shadow, 44px: the place (pin, or
  navigation arrow when « À proximité de moi », truncating, chevron) and
  « Filtres » (teal 20px count badge that pops in). Under them the count in
  semibold with the order said as what it is (13px muted, never « best »),
  a removable `primary-soft` area chip after a map-area search, and the
  List / Map toggle: a `secondary` track whose current half is a card pill
  (`aria-pressed`). One grid, two arrangements: two rows on a phone, one row
  plus the count from md.
- **LocationSheet:** GPS, a map point, or a wilaya and optional commune. Search origins stay in memory. The publication picker uses the same sheet and a fixed, teal crosshair. It previews the precision before confirmation and keeps the previous selection on close. (Its 1.1 `purpose="sitter"` branch, with the precise-GPS checkbox, has no caller since ETHALA 1.2: a sitter's area is chosen administratively in the application, and the store refuses a precise sitter point.)
- **ExploreSheet:** the bottom sheet for filters, at most 88dvh, card fill, a
  40px drag handle in `track`, a 640px content column, the footer pinned with
  `chrome-t` (ghost reset, large teal apply). It focuses itself on open.
- **ExploreMap / MapLibreMap:** lazy MapLibre with the original Positron colors. Individual public points cluster at lower zooms, while co-located administrative areas share a marker. Dashed rings mark approximations. Owner point selections also show a geographic privacy area in translucent teal. Markers (`.ethala-pin*`, `src/index.css`)
  are real buttons with a 44px hit area and a smaller visible pill on the
  card fill: `price`, `count`, a paw `dot`, an `art` marker (48px, 16px
  radius, the request's animal) with a teal count badge, and `cluster`s
  (drawn as HTML) on the card fill with a 2px teal inset
  ring and teal figures — a group, not a choice, so a teal **fill** always
  means selected. Selected: teal fill and 1.08 scale, or a 3px teal ring on
  an art marker; pressed 0.95; focus an offset double ring (2px card, then
  3px `--ring`) that outranks every selected rule. « Ma position » that ends
  without a point says why in a card line under the button. The
  selected zone opens `ZonePreview` over the map's foot: a pill with the
  zone's name « · approximatif », a close pill, and a snap-scrolling strip of
  raised mini cards. A WebGL, provider or offline failure is one line on the ground with a `MapPinOff` tile and a way
  back to the list, which always holds the same results.

### Sitter Accueil and request cards (ETHALA 1.0)
- **SitterFeed** (`src/pages/sitter/SitterFeed.tsx`): the published requests,
  its tabs on the shared `Segmented`, the explore kit, a compact
  `DemoNotice`, compact empty states.
- **PostCard** (`src/components/posts/post-ui.tsx`): one `surface
  surface-press` card that is wholly the link. The animal's 80px portrait
  (`rounded-2xl`), name (`name` size), owner and place; one 16px teal
  pictogram per fact (service, dates, area); a two-line needs preview on a
  `muted` tile; the `CompatLine` at the foot. **CompatLine** states the fit in
  words with an icon — confirmed (success, check), « à confirmer » (ink,
  question), excluded (muted, slash) — never a percentage. **KindTag** names
  a published request, a direct request or a proposal as a quiet muted tag.
- **Rows** (`src/components/requests/rows.tsx`): `DirectRequestRow`,
  `PostRow`, `ProposalRow`, the same in both spaces: a pressable `surface`
  row, 48px round portrait, pet · person, a care pictogram with service and
  dates, then the status badge and the kind tag. **DraftCards**: « Brouillon »
  rows on a neutral `secondary` tile with a pencil, never a status colour.

### Request tracking (ETHALA 1.0)
`src/components/request/tracking.tsx`, one vocabulary for a direct request
and a published one, each fact said once:
- **TrackingHeader:** the animal, the one status badge, the kind.
- **ChosenSitter:** the chosen sitter's card; **CareFacts:** service, dates,
  area, needs, with an action to change them.
- **CareTimeline:** Demande envoyée → acceptée → organisation → garde
  effectuée, an `ol` with `aria-current="step"`. 32px markers: done is a teal
  disc with a white check; current a card disc with a 2px teal inset ring and
  a teal dot; upcoming a dashed `input` circle. Done steps are joined by a
  teal line, others by `border`. An **ending** (withdrawn, cancelled,
  declined…) replaces the steps that will never happen: a `secondary` disc
  with a muted icon and an ink semibold title — a fact, neither a warning nor
  an action.
- **CareReview:** after the owner confirms the care, a **local, simulated**
  review — a `3xl` card, a sand notice with a flask saying it is kept in this
  browser and sent to nobody, then five star radios (44px labels, focus ring
  on the label, filled teal up to the choice — a selection — count in words)
  and an optional text, kept as a draft until saved (`DraftNotice` when it
  comes back). Saved stars are teal, unfilled ones `input`. It is never shown
  on a profile. Confirming the care moves focus to its heading.
- **ConfirmAction** (`src/components/shared/ConfirmAction.tsx`): an action
  that ends something opens an alert dialog stating its consequence; its
  confirm button is teal, red for destruction, or terracotta with
  `tone="brand"` for an ending. Its result goes through `useAction` and
  `SaveFeedback`.

### The admission hub (ETHALA 1.3)
`src/pages/sitter/SitterProfileHome.tsx` replaced the 1.2 permanent
checklist with three layers, read top to bottom:
- **The stage card** (`.surface`, `3xl` radius): one title and one sentence
  per stage (`sitterStage`: preparing, pending, correction, rejected,
  approved-incomplete, ready, active, suspended), the team's message when
  there is one (on `secondary`), the meter, then **one** primary pill. The
  pill follows `guidedNextPath`, so « Continuer ma candidature » and
  « Terminer mon profil » open the next missing screen, not a list.
- **The step meter**: one 6px track segment per step (five before approval,
  three after), filled in `primary`, with the same fact in words beside it
  (« Étapes terminées : 3/5 · Ensuite : Évaluation ») and `role=progressbar`.
  A segment fills with `scale-x` from its start edge (`rtl:origin-right`),
  240ms `ease-out`; none under reduced motion.
- **The step list**: the grouped-list rows, one per step, with the done check
  on the icon tile. A one-screen step is a link; a multi-screen step is a
  native `<details>` whose chevron turns 200ms. After approval the five
  admission steps fold away under « Ma candidature acceptée ».
- **Guided screens** carry the compact progress in the flow header (« Étape
  2 sur 3 · Tarifs et durées ») and « Enregistrer et continuer »; opened from
  a row, they keep their own title and return to the hub.
- **The assessment** never shows a score. Finalising is an inline second
  press: the action pair becomes « Oui, valider » / « Pas encore » and the
  irreversible sentence sits in the action bar's footnote, above the
  buttons, with a lock — never under the scrolled list.
- **The admin dossier** reads each attempt as a `<details>` card: score,
  critical count, date and bank version in the summary; per question a
  check or cross tile (icon and words, never colour alone), the selected
  answer, the right one when different, a « Critique » pill and the
  explanation.

### Honesty components
- **ProvenanceLabel:** the byline described in the Overview. Not a badge.
- **DemoNotice** (`src/components/shared/trust.tsx`), two weights:
  - *Full* (default), on a simulated **action** (sending, publishing, the
    code step): a card with a 40px `secondary` round tile holding the info
    icon, a 15px semibold title and the explanation. Same weight as what it
    qualifies, never a footnote.
  - *Compact* (`compact`), to **inform** above a list or a form (the sitter
    feed, Conversations): one block, `rounded-2xl`, card at 70% with the
    `pill` shadow, a 16px muted info icon, the title in semibold ink then the
    body in 13px muted text. Still the title and the explanation, still
    visible.
  Neutral, never teal or sand: it informs and is not pressable.
- **DemoLine / DraftNotice:** one-line muted notes with an icon, for an
  unsaved draft or a simulated step inside a flow.
- **EmptyState:** a centred card (`surface`, 40px vertical padding) with a
  64px `primary-soft` icon tile or an illustration, a title, what to do, and
  an action. It must not look like an error. The sitter feed's are short and
  offer the next useful step (see everything, declare animals), never « accept
  more animals ».

### Navigation
- **Mobile tab bar** (`src/components/layout/WorkspaceNav.tsx`): a floating
  card-coloured pill inset 12px from the edges, `raised` shadow, max 448px, above the
  safe area. Tabs are at least 56px tall with a 22px icon over an 11px label.
  The current tab sits on a `primary-soft` capsule that **slides** between tabs
  (transform only, 250ms, ease-in-out, direction-multiplied by `--nav-dir`
  so it travels the other way in Arabic); its label is semibold teal, its icon
  stroke thickens to 2.25, and it carries `aria-current`. Four tabs in both
  spaces — Accueil · Demandes · Messages · Compte (`workspace-nav.ts`) — and
  a tab stays current on the screens under it (`owns` in `workspace-nav.ts`:
  results and public profiles under Accueil; Mes animaux, Paramètres, Aide and
  Politiques under Compte). A tab may carry a teal count badge (18px, ringed
  in the bar's card colour, "9+" above nine): only things waiting for this person
  (`navBadge`), spoken in words in the tab's accessible name. Hidden from md.
- **Header** (`src/components/layout/Header.tsx`): the brand mark (terracotta
  paw on its soft tile plus the name from `common.appName`) at the start; from
  md, the same destinations in one card segmented pill with the `pill` shadow,
  44px items, the current one on a `primary-soft` capsule with a semibold teal
  label; a tab's count sits inline after its label (a 20px teal pill — a
  corner badge would cover the 16px icon). The brand mark links to where the active space
  begins (`workspaceHome`). The 1.4 Messages header button is retired: Messages
  is a tab.
- **Language** (`LanguageSwitcher.tsx`): a 44px card round pill with the
  Lucide `Languages` icon and no code. Its name says the current language. The
  menu lists each language in itself (Français, العربية, English), each item
  with its own `lang`. The icon sits in the header of the welcome screen and
  the home (`/`); Paramètres (`/settings`, behind the gear of Compte and of
  every flow step) offers the same choice in the page.
- **Flow screens** (`FlowScreen.tsx`): no site chrome; a sticky bar on the
  space's ground with back and a 6px teal progress pill on the track; the
  action bar pinned at the bottom.
- **Back button** (`src/components/shared/BackButton.tsx`): ONE form on every
  secondary screen — a 44px card round pill (`card`, `pill` shadow) with a
  20px ink `ArrowLeft` at 2.25 stroke, mirrored in Arabic, at the inline start
  of the sticky top bar (x 16px, y 6px on a phone, in all three shells). On a
  browsable screen the page renders `<BackButton fallback=… />` and it portals
  into the header's back slot, before the brand mark, so it stays in view
  while the page scrolls and never sits over content. Its accessible name is
  the destination when the screen knows it ("Retour aux résultats"). Root
  screens (the tabs, Messages) have none. The former labelled pill in the
  page body is retired.

### Messages
`src/pages/Messages.tsx`, `src/pages/MessageThread.tsx`,
`src/components/messages/MessageBubble.tsx`. A local space. Under a centred
`h1`, Conversations / Notifications is one centred `Segmented` pill
(`stretch`, equal segments, so neither view reads as the main one), inside a
720px column; each segment carries its count. A compact `DemoNotice` sits
under it on Conversations only. The list is a grouped list; an unread
conversation has a bold name, a darker preview and a teal "n nouveaux" pill
(it drops under the preview when the row is too narrow). Unread is **per
space and per device**, never a read receipt. Bubbles: mine at the inline end
on `primary-soft`, theirs at the inline start on `muted`, `2xl` radius, author
named in words above each one with the time it was written on this device.
The composer is a `3xl`-rounded textarea, 48px at rest and growing to 160px,
beside a 48px round teal send button, pinned on the ground with the
`chrome-t` shadow.

### Iconography and illustration
- **Lucide first**, at 2px stroke (1.75 to 2.25 in the tab bar), sized 14px in
  bylines and facts, 16 to 18px in buttons and chips, 20 to 22px in rows and
  the bar.
- **Custom icons only where Lucide lacks the picture**
  (`src/components/icons/nidz-icons.ts`): `HomeHeart` (boarding), `HomeKey`
  (visit at the owner's), `BirdCage`, `Balcony`, `InfoMark`. Drawn in Lucide's
  grammar (24 grid, 2px round caps, no fills) with `createLucideIcon`. One
  picture per domain value is defined once in `domain-icons.ts`; walks use
  Lucide's `Footprints` because a custom lead read as a telephone at 16px.
- **Illustrations** (`src/components/illustrations/animals.tsx`): flat authored
  dog, cat and goldfinch (the chardonneret Algerian bird keepers know) on a
  160 grid, no outlines, two fur tones plus ink details, a teal collar. Always
  decorative (`aria-hidden`), always named in text beside them. Never a photo
  standing in for a real sitter; people without a photo get a monogram.

### Motion
- **Easing:** `ease-out` `cubic-bezier(0.23, 1, 0.32, 1)` for almost everything;
  `ease-in-out` `cubic-bezier(0.77, 0, 0.175, 1)` for something moving on
  screen (the tab capsule); `ease-drawer` `cubic-bezier(0.32, 0.72, 0, 1)` for
  sheets.
- **Press:** `scale(0.97)` for buttons, chips and round icon controls;
  `0.98` for pressable cards; `0.99` for the full-width brief capsule and
  option rows. The larger the surface, the less it moves.
- **Durations:** press 150ms; state changes 150 to 220ms; screen arrival
  (`page-in`, a 6px rise from opacity 0.01) 220ms; popovers `scale-in` 180ms
  from 0.96; checks and counts `pop` 180ms from 0.85; sheets 300ms in, 200 to
  250ms out.
- **Reduced motion:** the global rule in `src/index.css` collapses every
  animation and transition to 0.01ms (not `none`, so Radix still receives
  `animationend`). Motion never blocks an action.

### Accessibility and RTL
- Every target is at least 44px; tabs 56px. Focus is a 2px teal ring, never
  removed.
- Selection is never colour alone: ring, check, weight and `aria-current`.
- Arabic sets `<html dir="rtl">`; layout uses logical properties (`ms`, `me`,
  `start`, `end`, `rounded-ee`). Directional arrows flip with `rtl:-scale-x-100`.
- **User text is isolated:** names, places and brief parts in `<bdi>`;
  anything a person wrote (messages, notes, previews) carries `dir="auto"`.
- Radix's hidden bubble inputs are mirrored in RTL so Arabic forms never
  scroll sideways.
- Dark mode is not part of V1: there is deliberately no `.dark` palette.

## Do's and Don'ts

### Do:
- **Do** read `--background` / `--card` / `--border` / `--secondary` / `--shadow` and let `html[data-space]` choose the ground; never branch a component on the space or hard-code a ground hex (the split `/start` is the one screen that addresses `owner` / `sitter` directly).
- **Do** make every action a pill, and make deep teal `#0B4B46` the only filled action colour on a screen.
- **Do** give an action that ends something (withdraw, cancel) `ENDING_ACTION` — terracotta text on a ghost pill, label plus icon — confirmed by a `ConfirmAction tone="brand"` dialog.
- **Do** use `surface` (card fill, `pill` shadow) for the second action on the ground and `outline` for a secondary action inside a card.
- **Do** mark selection with the teal ring plus a check (chips 1.5px, option rows 2px, animal cards 2.5px, map art markers 3px).
- **Do** find people and requests through the shared explore kit (`ExploreBar`, `LocationSheet`, `ExploreSheet`, `ExploreMap`) in both spaces; every map failure hands back to the list.
- **Do** give every claim about a sitter a `ProvenanceLabel`, every simulated action a full-weight `DemoNotice`, and use the compact notice only to inform above a list or form.
- **Do** keep errors, constraints, formats, privacy facts and honesty statements visible; only the *why* goes behind the "!".
- **Do** isolate user text with `<bdi>` or `dir="auto"` and test every screen in Arabic.
- **Do** reach for Lucide first, and draw a custom icon in its grammar only when Lucide lacks the picture.

### Don't:
- **Don't** fill a primary action, a focus ring, a selection or an interface icon tile with terracotta, `brand-soft`, sand or sky.
- **Don't** use destructive red for an ending (withdraw, cancel, decline); it is a normal outcome. Red is for destruction and errors.
- **Don't** nest a card inside a card, or turn a navigation row into a card of its own.
- **Don't** render a trust badge, a public rating, a "verified" mark, response time, completed-stays count or online dot; there is no mechanism behind any of them.
- **Don't** show a local review without its « left on this device (demo) » tag, or let moderation change a rating (ETHALA 1.2: it appears on the sitter's profile).
- **Don't** show a precise owner location, or any precise sitter point (ETHALA 1.2: administrative only). Preserve the selected administrative precision and label approximate locations and distance estimates.
- **Don't** show "sent", "delivered", "read" or "seen" in Messages, or present an unsent request with a status colour.
- **Don't** render "available" from a sitter who has not declared themselves busy.
- **Don't** use uppercase or letter-spacing on running labels, or a second typeface.
- **Don't** rely on colour alone for any state, or on a hairline as the only edge of a control.
- **Don't** let an inline link stand on colour alone; underline it.

### Deliberately absent
No trust badges or certification marks, no public ratings, no booking or
availability calendar (only declared unavailable days), no payment or price
total, no read receipts or online presence, no stock photography of people,
no section eyebrows or kickers, no dark theme, no emoji as icons.
