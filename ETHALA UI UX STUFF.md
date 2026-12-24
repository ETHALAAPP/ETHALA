# ETHALA UI UX STUFF

Global interaction patterns: one rule for the same interaction, everywhere in
ETHALA. A new screen that has this interaction uses the pattern. It does not
build a second version.

---

## Global interaction pattern — Wheel stack (stacked card carousels)

**Scope:** every stacked card carousel, existing and future: the pet-sitter
cards (owner Explorer, sitter feed) and the animal cards (Mes animaux).

**Inspiration:** the iOS wheel picker, applied to ETHALA's own stack. The
layout, dimensions, spacing, design and stationary look of the stack are
unchanged.

### Where it lives

| Part | File |
| --- | --- |
| Engine: physics and input, generic | `src/lib/wheel-stack.ts` (`attachWheelStack`, `planRelease`, `rubberBand`, `createWheelClassifier`, `WHEEL`) |
| Card stack: draws the cards from the engine's position | `src/components/explore/use-sitter-loop.ts` (`useCardStack`, alias `useSitterLoop`) |
| Lift shadow while moving | `src/components/explore/explore-row.css` (`.sitter-result::before`, `--stack-lift`) |
| Tests | `tests/unit/wheel-stack.test.ts` |

A new stacked carousel calls `useCardStack(ids, barRef, visible, restoredId,
{ onPick })` and renders its cards in a `ul.sitter-list` of `li.sitter-result`
items with `data-row-id`. Do not write another scroll handler, spring or
wheel listener for a card stack.

### Behaviour

- **Position:** a float card index. Nothing loops: the first and the last
  card are ends.
- **Drag (finger, mouse):**
  - exact 1:1 tracking: the card the pointer took stays under it, pixel for
    pixel, in both directions.
    - Travel goes through the stack's own spacing curve, including each
      card's own offset (`shown` → `toFinger` / `fromFinger`).
    - It is measured from the exact point where the drag began, so there is
      no jump by the 6 px slop.
  - a long drag can cross several cards.
- **Release of a drag or swipe:**
  - **small flick** (under 22 cards/s): exactly one card in its direction;
  - **hard throw**: the momentum is projected (τ = 0.4 s) and rounded to a
    card, which can be several cards away;
  - **slow release** (under 1.2 cards/s): the nearest card.
- **Landing**, net and gentle, never past the card, no bounce, no long tail:
  - a throw lands on a finite curve (`landing`, power 2.5). It leaves at the
    release speed and stops in about 1 s at most;
  - one card, a notch or a snap uses the critically damped spring (≈ 0.45 s).
    It keeps the release speed, capped at what the spring absorbs without
    overshooting (`snapVelocity`).
- **Past an end:**
  - while dragging, a rubber band resists (iOS formula, at most 0.55 card);
  - a fling runs into the band, at no more than 14 cards/s;
  - in both cases the stack returns with a critically damped spring, with no
    oscillation.
- **Mouse wheel:**
  - one notch moves one card, and fast notches add up;
  - at an end, a small elastic nudge shows there is nothing further.
- **Trackpad:**
  - continuous 1:1 tracking (through the same spacing curve) with the
    system's own inertia;
  - after 90 ms with no event, the same magnetic landing (a throw's landing,
    never the one-card flick rule);
  - a burst with one small delta is treated entirely as a trackpad burst.
- **Keyboard:** ↑ and ↓ move one card.
- **Interruptible:**
  - a press during momentum catches the stack where it is, and that press
    never becomes a click;
  - a new notch or drag continues from the current position and speed.
- **Motion cues**, scaled by the movement's energy (0 at rest):
  - a drum tilt away from the front, at most 16°;
  - a recession of about 3.5 %;
  - a deeper shadow lifts the front card.

  At rest the energy is exactly 0, so the stack is drawn exactly as the
  stationary stack.
- **Depth and occlusion (App Switcher-like):** card surfaces stay fully
  opaque at all times; no card ever fades or crossfades.
  - The stack is drawn flat (`transform-style: flat`, `isolation: isolate`).
    Cards overlap in z-index order, nearest the front highest. This is the
    swipe as it was before ETHALA 1.6.
    - It was then flat only by accident: the list's `overflow: clip`
      flattened it.
    - Removing the clip without stating `flat` let the cards cross in real
      3D, which looked wrong.
  - Each card still carries a translateZ and, halfway between two cards, an
    opposite tilt (`HANDOVER`). In the flat stack these only shape each card
    on its own; they never make two cards cross.
  - A shadow lifts the crossing pair.
  - A card leaving the back of the stack is already fully veiled and takes
    its shadow with it (`--stack-shade`).
  - At rest the hand-over is zero, and depth without perspective changes
    nothing on screen.
  - Kept as the reference swipe (ETHALA 1.6). These were tried and dropped,
    and should not be tried again:
    - real 3D crossing;
    - clamping the cards inside the stack;
    - a clipped edge sweep;
    - parting the pair.
- **Accidental clicks:** after a drag or a catch, the next click is swallowed.
- **Unchanged:**
  - a press on a card behind brings that card forward and tells `onPick`
    (map selection);
  - browsing (wheel, drag, keys) tells nobody;
  - the front card is the only one that is not `inert`;
  - the live region announces « name, i / n »;
  - `align(row, focus)` brings a given card forward.
- **Reduced motion** (device setting or Paramètres):
  - tracking stays, because the person is producing the motion;
  - there is no momentum, tilt, lift or rubber-band animation;
  - every input lands directly on its card;
  - a clear 28 px drag still moves one card.

### Tuning

All constants are in `WHEEL` (`src/lib/wheel-stack.ts`) and `MOVING`
(`use-sitter-loop.ts`). Change them there, for every stack at once.

---

## Global pattern — Workspace ground and transparent chrome (ETHALA 1.6)

**Scope:** every authenticated owner and sitter screen. The neutral space
(entry, sign-in, account opening) shows no zellige.

- **Ground** (`src/index.css`, « Zellige ground »): two fixed decorative layers
  on `<body>`.
  - `body::before` holds the owner texture and `body::after` the sitter
    texture. They sit behind all content (`body { isolation: isolate }`) and
    take no pointer input.
  - The layer for the active `html[data-space]` shows at `--zellige-opacity`
    (0.5); the other is at 0. They crossfade with the ground colour's own
    transition (`--motion-panel`), or switch instantly under reduced motion.
  - Pattern size is `--zellige-size: clamp(96px, 8.34vw, 160px)`, repeated in
    both directions.
  - The ground colour is the space's own `--background`, which is unchanged.
  - Because the layers belong to `<body>`, a page change never remounts or
    moves the pattern.
- **Chrome:** a top bar (`TOP_BAR` → `chrome-bar`) or a pinned bottom dock
  (`chrome-dock`) is a transparent row.
  - No full-width surface, band, gradient or shadow.
  - The row lets pointer input through; only its controls take it.
  - The phone's bottom navigation draws only its floating pill.
- **Rule:** a screen shell never paints `bg-background` over the whole page.
  Only real surfaces (cards, panels, sheets) have backgrounds.
- **Wrappers:** a bar is never a full-width fixed or sticky box with only its
  controls inside.
  - The views bar (`.workspace-tabs`) and the phone's navigation
    (`.workspace-bar`) are fixed boxes the exact size of their capsule.
  - The header and the pinned docks need a full row for their layout. They
    stay transparent and let pointer input through (`chrome-bar`,
    `chrome-dock`).
- **No clipping line under the header:** nothing cuts the page at the
  header's edge.
  - Page and profile transitions lift the header out as a live layer of its
    own (`top-bar`, like `tab-bar` for the phone's bar).
  - Pages are no longer clipped under it.
  - Card stacks are not clipped either; their swipe is unchanged.
    - Whatever stands beside a stack (« Ajouter un animal », the count, a
      notice) is layered above it and keeps its presses.
    - A card that moves out passes behind it.

## Global pattern — Swipe between views (phone)

On a phone (< 768 px), a horizontal swipe on a screen's content moves to the neighbouring tab of its views bar (`.workspace-tabs`): Mes animaux ↔ Explorer, Reçues ↔ Envoyées ↔ Validées, Conversations ↔ Notifications — and any future screen that puts a `Segmented` in `.workspace-tabs`.

- **One place:** `useSwipeViews` (`src/hooks/use-swipe-views.ts`), mounted once in `Layout`; the decision is `src/lib/swipe-views.ts` (unit-tested). No screen wires it itself.
- **Same as a tap:** the swipe clicks the neighbouring tab, so the address (`?tab=` / `?view=`), the view memory and the slide are exactly a tap's.
- **Content follows the finger:** finger moving left → the tab on the right. The neighbour is read from where the tabs sit on screen, so Arabic reverses it with no branch. At the first or last view nothing happens.
- **Commits** past 18 % of the width (64 px minimum), or on a quick flick (≥ 32 px at ≥ 0.45 px/ms). Horizontal must win by 1.4× within the first 10 px, otherwise the gesture is a vertical scroll and is left alone. Listeners are passive: a swipe never blocks scrolling.
- **Never claimed** on a map, a row that scrolls sideways, a field, a dialog, a slider, the views bar itself, anything marked `data-swipe-ignore`, or a touch starting within 20 px of the screen's side (the system's Back gesture). The card stacks only take vertical drags, so a swipe across them changes view.
