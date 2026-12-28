# ETHALA 2.0 — colours, icons and interactions

The rules set by the brief « ETHALA-stable » (Color Palette 2.0, the icon
mapping, the icon rendering decisions, the thirteen interaction rules) as they
are built. `src/index.css`, `tailwind.config.ts` and the files named below are
the source; `DESIGN.md` describes the rest of the system.

## Colours: twenty-seven, and their night versions

`src/lib/palette.ts` lists the twenty-seven colours of the brief and the
twenty-five of the dark theme, `src/index.css` gives them roles, and
`npm run check:palette` refuses any other colour in `src/`. The table is the
light theme; a role keeps its meaning in the dark one.

| Role | Colour | Read through |
|---|---|---|
| Action, link, selection, focus, main price | Deep Teal `#0B4B46` | `primary` (`-hover`, `-pressed`) |
| Selected chip or row, my message, icon tile | Soft Teal `#E2E9E9` | `primary-soft`, `accent` |
| What is new or now: a rating's stars, the current tab's underline, today in every calendar, the counts of the main bar, the bell's dot and unread messages | Golden Amber `#F2A624` | `highlight` — kept rare, so it still marks something: once per fact on a screen. Carries black (`highlight-foreground`), or a dark-amber edge when it carries nothing; never an action, never behind an icon, never the only cue; never text, but for « confiance » and its full stop on the welcome, in the logo's yellow (the owner's choice) |
| Golden words, warnings, « your turn » and the counts of a screen's own tabs | Dark Amber `#795312` on `#FDF2DE` | `warning`, `warning-soft` |
| Map pins, food provided, dates still waiting in the calendar | Soft Amber `#F7CA7C` | `highlight-soft` |
| Danger, error, ending something | Functional Red `#B42318` on `#F8E9E8` | `destructive`, `destructive-soft` |
| A favourite pet-sitter's heart, and nothing else | `#B42318`, `#F87E72` at night | `favorite` — an outline when off, filled when on. The one red that is not an error (the owner's choice) |
| Agreed, done | Success `#167044` on `#E8F1EC` | `success`, `success-soft` |
| Headings, names, text, secondary price | Black | `foreground` |
| Secondary label | `#525252` | `muted-foreground`, on any ground |
| Dates, metadata, placeholders | `#6B6B6B` | `tertiary`, **on white only** |
| Neutral fill, hover / pressed | `#F2F2F2` / `#E6E6E6` | `secondary`, `secondary-hover` |
| Disabled | `#929292` on `#EBEBEB` | `disabled` — never an opacity |
| Hairline / edge of a control | `#E0E0E0` / `#808080` | `border` / `input` |

Grounds: Warm Beige for the owner, Pastel Sage for the pet-sitter, `#F2F2F2`
for sign-in and account opening, Balanced Ivory for the welcome page alone.
Cards, fields, bars, sheets and dialogs are white in every space.

## Dark theme

`html[data-theme]` swaps the tokens; **no component names a theme**. Until the
person chooses, ETHALA follows the device. The choice (`src/lib/theme.ts`,
`ThemeControls`) is kept on the device, and `index.html` applies it before the
first paint.

- The new theme opens in a circle from the exact point touched, on the live
  page: nothing typed, scrolled or opened is lost. Reduced motion swaps at once.
- One opening at a time: a press during it turns the same circle round
  (`src/lib/theme.ts`), and its animations are taken off when it ends. Left
  attached, they bring the browser down at the next opening while words are
  selected. `e2e/theme-rapid.mjs` presses at every pace.
- Surfaces get lighter as they come forward: ground, card, raised control.
  Each space keeps its own hue, warm for the owner and sage for the pet-sitter.
- `--art-ground` is the tile an animal's picture stands on, `--raised` a
  control that stands off its surface, `--veil` the black under a sheet.
- The logo has a night file of its own. The sun and the moon come from Lucide:
  the supplied pack has neither.

## Icons: the supplied pack, exactly

Sixty-nine symbols come from the supplied icon pack, **path for path**. They
are generated, never drawn or corrected by hand:

```sh
node scripts/build-symbols.mjs <folder of the pack's reference SVGs>
npm run check:icons
```

- `src/components/icons/symbols.ts` is written by the script. Do not edit it.
- `scripts/icon-usages.json` is the approved mapping (Q01–Q93);
  `scripts/icon-pack.lock.json` holds a fingerprint of every path.
  `check:icons` fails if a path differs from the pack, if a mapped symbol is
  missing or unused, or if a replaced icon comes back.
- Fourteen icons are kept as they were (DogWalker, FoodBowl, Fence, Dna…).
- One scale for all: symbols keep the sizes they have next to each other in
  the pack. 16px in fields and metadata, 20px in navigation and buttons.
- The current tab goes from Outline to Fill and from Regular to Medium. No
  other icon changes weight.
- An icon takes the text's colour, or its status' own; a request that waits
  stays neutral. No golden disc behind an icon.
- `currentColor` by default. `.symbols-hierarchical` dims the second part of
  housing and compatibility icons; the health record uses the palette mode.

**Rights.** The pack's own notes say these are Apple's SF Symbols, supplied as
visual references, with no licence for web redistribution or deployment. That
has to be settled before the app is published or the files are made public.
If the answer is no, only `symbols.ts` changes: every screen reads the icons
by name.

## One form for each thing

**Corners.** 14px for a field and what sits inside a card, 24px for a card,
32px for a sheet, a map or a large panel. An action is a full pill.

**Text.** `h1` once per screen, `title` 20px, `name` 17px, body 16px, `ui`
15px, `caption` 13px.

**Buttons.** 52px for the main action, 44px for the rest, 36px inside a card
with a 44px touch area (`tap-44`). A main action that cannot be used yet keeps
its place on a solid disabled ground, with a line saying what is missing.

**Fields** (`src/index.css`, « FIELDS »). *Rounded Outline* when something is
filled in; *Soft Filled* (`field-soft`, `SearchField`) when something is looked
for or said: a search, a message, a reason. A form never mixes the two.

**Choices.** A few words to tick are chips; a choice that needs a sentence is
an option row; animals are pictures.

**Portraits** have five sizes, tokens again: `portrait-note`, `-row`, `-card`,
`-head`, `-hero`. A person is round, an animal is a rounded square.
A person without a photograph is `PersonPortrait`: their initials in `primary`
on the space's zellige, under one of four pale grounds (`--person-1` to
`--person-4`). The ground follows the name (`portraitTone`), so a person keeps
theirs from the list to the conversation; it means nothing else.

**Status** (`status-tone.ts`, `StatusBadge`). Waiting for someone else is
neutral, waiting for you is Dark Amber on cream, agreed is green, ended is
grey. Red is never a status.

**A refusal is one sentence** (`PanelNotice`): the reason, where the action
would have been. No steps when there are none to take, and no link to change
one's own rules in the middle of someone's request.

**Where the results are** (`useWhere`). A place orders the results and removes
nobody, so the header counts those who are there first, then the others.

**Nothing here** (`EmptyState`). A picture on the main tabs, an icon
elsewhere, a title, one sentence, one action, at the optical centre.

**What opens** (`SidePanel`). A panel beside the list from 1024px, a sheet from
the bottom below. The list stays where it was and the address says what is
open. Both spaces work this way: animals, search and publication for the
owner; requests, proposals and every section of the profile for the
pet-sitter. `StillScreen` keeps a sheet that is leaving on its own address.

**One place for each thing.** An animal is edited beside its card in Mes
animaux and nowhere else (`ANIMAL_VISIT`, `src/data/navigation.ts`). A request
is prepared in three steps in the pet-sitter's profile (`bookingPath`). An
address from before these moves is sent on by `FormerAddresses.tsx`.

**Phone bars are icons only**, each with its name for a screen reader. Five
tabs: Accueil, Demandes, Messages, Notifications, Compte. On a large screen
the bar carries names, and notifications are the bell's panel, never a page:
`/notifications` opens that panel over Accueil.

**A step on a large screen** keeps its action right under the answer
(`.flow-screen`): the two are one group, a little above the middle, at the same
height from step to step. On a phone the action stays at the bottom edge.

**Moving between neighbouring screens** follows the finger
(`components/layout/deck/`): the next tab is already drawn beside the current
one, comes with the hand, and can be let go or taken back halfway. A vertical
scroll, a stack of cards, a map or a slider keeps its own gesture
(`gesture-axis.ts`).

**A date is never cut** (`date-range-field.css`). In half a phone the weekday
goes first; a date far enough to need its year takes the icon's place; under
8rem the two fields stand one under the other.

**In a sheet, only the answers scroll.** Its title and its action stay.

**Calendars.** One month grid (`MonthCalendar`) everywhere. Today is gold,
chosen dates are teal, dates still waiting are Soft Amber.

## Shorter ways

- **Favourites** (`useFavorite`, `FavoriteButton`): a heart in the top corner
  of a pet-sitter's card and of their profile. It fills with a small burst, or
  with its colour alone when motion is reduced. It is kept on the device, and
  the pet-sitter is not told. « Mes favoris seulement » is a filter
  (`?saved=1`) that appears once there is a favourite; a heart taken back
  leaves its card in place until the next visit.
- **Completing an animal** (`?animal=<id>&fill=1`): the missing answers one
  after another, each saved or passed.
- **Asking again** (`AskAgain`): once a care is confirmed, a new request with
  the same animal and service. Only the dates are asked.
- **Dates in one tap** (`quickRanges`): today, the weekend (Friday and
  Saturday), seven days from the day chosen.
- **A situation** is accepted, yes or no; « Je l'ai déjà fait » is a box under
  yes. The three stored answers are the same as before.
- **An accepted care goes to the calendar** (`utils/ics.ts`): whole days, the
  animal and the other person's first name. No surname, phone or address.
- **A new conversation** offers three first questions. A tap writes one in the
  field; the person still sends it.
- **Writing to someone**: « Écrire » alone. A question the pet-sitter asked
  before deciding keeps its answer on the request.

## Interactions

| Rule | Where it lives |
|---|---|
| 01 Live input feedback | `useLiveErrors` (`src/hooks/use-live-errors.ts`). A field is spoken about once left with an answer in it, or once the form is sent; from then on the message follows the typing. An empty field left behind is not scolded. |
| 02 Direction | `ProfileRouter`, `data-step-motion`; `FluidText` takes `towards`. |
| 03 Interruptible | CSS transitions, or scripts that start from what is on screen. |
| 04 Theme switch | `SpaceTheme`, `useSwitchWorkspace`. |
| 05 Swipe to action | `SwipeRow`: conversations (pin) and history cards (delete, which still asks). Touch and pen only, always a shortcut to a button that exists. |
| 06 Hold to confirm | `HoldButton`, 900 ms, by finger, mouse, Space or Enter. `AlertDialogAction destructive` is one. A screen reader's activation confirms at once: the dialog has already asked. |
| 07 Magnetic button | `<Button magnetic>`: a screen's one main action, 6px at most, mouse only, off with reduced motion. |
| 09 Large screens | `src/wide.css`: from 1800px screens gain a column, from 2400px everything goes up one size. |
| 10 Stable layout | One skeleton per screen shape; `ProgressiveImage` holds the box with a blurred preview. |
| 11 State kept | `view-memory.ts`, `useDraftField`. |
| 13 Adaptive performance | `src/lib/performance.ts`: a device that cannot keep its own screen's rhythm loses blurs and halos, never the movements that explain. |

## Fluidity

Measured on a slowed processor: what made screens stutter was the browser
working out the style of the whole page again, not React. What to respect:

- **A value that changes every frame** is written on the element that reads it,
  as `transform` or `opacity`. A custom property on a parent restyles every
  descendant. One that has to stand on a parent is declared with `@property`
  and `inherits: false` (`src/index.css`); a direct child that needs it says
  `--x: inherit`.
- **No `:has()` or `:not(… *)` that can match anything** for a passing state.
  Put an attribute on the element concerned.
- **`inert`** is given in the render, not flipped afterwards, and written only
  where it changes.
- **A blur or a shadow never grows.** It has its final strength from the start
  and appears by `opacity`.
- **What opens just above a blurred page** is one layer while it is open
  (`will-change: transform` on its frame). Otherwise Chrome can leave it
  unpainted on a touch screen while the page says it is there. Only a picture
  proves it: `e2e/panel-painted.mjs`.
- **A panel that grows out of its button** goes through `useUnfold`
  (`src/hooks/use-unfold.ts`): the bell and « Filtres » start in the frame of
  the press, on the same times.
- **Nothing is cut out of a blur.** A `clip-path` on a `backdrop-filter` makes
  the whole screen go through a mask at each frame. What has to stay sharp is
  drawn above it, and hidden underneath.
- **What changes layer over a blur** (the map answering « Filtres »,
  `useMapLift`) takes the same blur and the same veil with it, then loses
  them: the same picture before and after. `e2e/panel-motion.mjs` compares.
- **The bar is as wide as the window,** never as what a scrollbar leaves: it
  would move from a page that scrolls to one that does not
  (`e2e/header-still.mjs`).
- **A screen that arrives** gives the focus to its heading (`Layout.tsx`), never
  by taking it from a panel opened meanwhile: the panel would close.
- **After a finger lifts,** the movement is known: it goes through `play`
  (`src/lib/flight.ts`), and whoever plays it can say where it is, so it can be
  caught.
- **Heavy work waits for the arrival.** `afterArrival` (`src/lib/after-arrival.ts`)
  runs once the screen has landed: a new map is created there.
- **An open menu or list** takes the press that closes it with `PressShield`,
  never with `pointer-events: none` on the page.

### What follows a finger, and what takes over

- **A panel that rises from the bottom edge** is one mechanism, in both spaces:
  `useBottomSheet` (`src/hooks/use-bottom-sheet.ts`) on `src/lib/sheet-drag.ts`,
  whose physics are `src/lib/sheet-motion.ts` (tested without a browser). It has
  its handle (`data-sheet-grip`), follows the finger from any part that has
  nothing left to scroll, can be caught on its way, and asks before closing what
  is not saved, exactly as its cross does. A new sheet takes `ui/sheet`; what
  keeps a vertical drag of its own inside one says `data-sheet-ignore`.
- **A sheet is built after the press that asks for it, never in it**
  (`startTransition` in `useBottomSheet`): in pieces, the page answering between
  two, and it rises once it is whole. Until the dialog listens, Escape is heard by
  the hook; closed before it was there, it does not come. The portal is given its
  container: without one Radix fills it from an effect, all at once.
- **A sheet costs its own style, once.** It says its own `pointer-events`: it must
  not take them from `<body>`, which is locked meanwhile. And the rules on
  `<html>` that a sheet turns on read no token: in Chromium, a rule that comes to
  `<html>` or leaves it and reads one has the style of the whole page worked out
  again, most of the times. Plain values, or `currentcolor`
  (`html:has([data-scrim])`, `index.css`).
- **The veil clears evenly**, over the whole of the closing. Tied to the place of
  a sheet that is quick to answer, it gave the top of the screen back in 80 ms.
- **What heads a list comes back with the card that closes.** The views
  (`.workspace-tabs`) and the tools (`.explore-tools`) are pictures of their own
  during a card's movement (`src/components/explore/screen-bars.ts`,
  `data-band`), as the two bars are: their opacity is linear, on the card's
  clock, turned back with it. Another movement that takes over carries them on
  from where they are (`carryBars`). Give a new bar of this kind to `BANDS` and
  `BARS` there, never an entrance of its own.
- **A movement never begins in the middle.** While a phone paints the screen that
  arrives, the movement's clock goes on, and the next frame shows it half done.
  `steadyStart` (`src/lib/steady-start.ts`) counts the first frames one by one,
  then gives the movement back to the browser. A view transition calls
  `steadyTransition`; whoever waits for a movement by the clock adds
  `STEADY_MOST`.
- **A swipe back in Safari has already shown the screen**
  (`hasUAVisualTransition`): `ProfileRouter` then moves nothing.
- **A place that grows or shrinks** when an animal is added or removed glides
  (`src/hooks/use-spatial-glide.ts`): what stays goes from its old place to its
  new one, and what is under it follows.
- **A card stack at rest is as light as it looks.** Just after a movement it keeps
  its layers painted for the next swipe (`LINGER`, `use-sitter-loop.ts`), then
  gives them back: kept for good, they made opening a card freeze twice as long.
- **No shadow around a stacked card on a touch screen** (`pointer: coarse`,
  `explore-row.css`); a desktop keeps them. Measured in Chromium drawing without
  a graphics card, at three pixels for one: flicking the stack, 51 frames
  dropped → 0, slowest 5 % 51 → 19 ms. All of it is `.stack-lift`, a layer per
  card; the `box-shadow` at rest costs nothing that shows.
- **A picture already seen is there at once** (`src/lib/seen-images.ts`): the
  blurred preview and the skeletons are for what is really being fetched, and
  stand in only after 120 ms of waiting. The app holds on to the files it has
  shown (80 at most, some 2 MB, never the pixels): the browser lets go of them
  with the screen that drew them, and asked for each again on the way back.
  **Every `<img>` spreads `arriving(src)`**, or is a `ProgressiveImage`; with a
  `srcset`, its `sizes` go too, for another size is another file. The last six
  photographs opened from a conversation keep their address (`openMedia`).
- **A picture is downloaded once.** `/assets/` is immutable (`vercel.json`, to be
  repeated on any other host) and the offline worker keeps each picture the
  first time it is shown (`vite.config.ts`).

### A screen over the page

A pet-sitter's profile, a request of the feed: what a card opens (`COVERS`,
`src/components/layout/Cover.tsx`). `e2e/ethala-20-profile-open.mjs` and
`e2e/ethala-20-profile-return.mjs` hold what follows.

- **The page it was opened from is kept** (`data-beside="under"`), whole and
  unseen, by the deck when it is one of its pages and by `Layout.tsx` when it is
  not (a computer, `/search`): closing shows it again, it does not make it again.
  It took the time of making every card, and grew with their number. It is kept
  for the way back (Back, `RETURN`): a link to the same page is a new visit. One
  with a sheet of its own open (`opensOver`) is not kept: the sheet would stand
  over the screen.
- **A page that waits hears one thing** (`PageFrame.tsx`, for the deck and for
  the layout): its own address. It navigates nowhere, says no title, and hears
  of a save a little later. The browser skips what is under a screen
  (`content-visibility: hidden`), so it is not told `inert`, which every element
  would inherit twice.
- **Nothing measures a page that is skipped**: one measure lays it all out. The
  map did, at each move of the pointer anywhere (`Rest`, `MapLibreMap.tsx`).
- **It is made before it moves.** A view transition draws nothing while the next
  screen is made. So the profile is made first, out of sight under a page that is
  still alive (`data-beside="cover"`), a little at a time; the movement only puts
  one in the place of the other. It is one element from the first moment to the
  last. The router says which (`cover`, one state with the screen shown): going
  anywhere else drops it.
- **Nothing inherited changes above a page that is kept or being made.** `inert`,
  `pointer-events`, `visibility`, `color`, a custom property: every element under
  it is worked out again, on the way in and on the way back (20 ms each on a
  profile, processor slowed four times). `opacity`, `position`, `z-index`,
  `aria-hidden` and a data attribute cost nothing. Presses and Tab are answered
  by the router (`guardLeaving`), the bars' heights are said in `index.css`.
- **What a screen does because a person has reached it** (taking the focus,
  standing at its request, writing a bookmark) goes through `useArrival`
  (`src/lib/arrival.ts`): a screen left before it is shown has done none of it.
- **Turned back before its first picture, a movement is not played**: the person
  never left. After it, the pictures are played backwards.
- **Measure, then write** (`mark`, `ProfileRouter.tsx`): a measure taken between
  two changes has the whole page worked out for it.

### What nobody sees, and what it cost

None of this shows on the screen; `e2e/ethala-20-consolidation.mjs` holds it.

- **What the browser plays, the page sleeps through.** A movement given whole to
  `play` needs nothing between two moments that change something: a card passing
  over another (`momentsOf`, `src/lib/wheel-stack.ts`), a page landing. Whoever
  plays one sleeps with `sleepBefore` (`src/lib/flight.ts`) and wakes a little
  ahead of the next. Asking for a frame « in case » had the style of every moving
  element worked out sixty times a second for nothing.
- **A part of the state is asked for by its name.** `useDemo` hears of every save:
  right for a screen. What is drawn many times over, or everywhere, takes
  `useDemoSelector(select, same)`, and `useDemoActions` to write or to read when
  something happens (`src/state/demo/context.ts`). `same` says when a list or a
  record has not changed (`sameItems`, `sameFields`). Saving is unchanged.
- **The pages waiting beside** hear of a save right after the page on screen
  (`PageFrame.tsx`), and keep the route they were given: the router makes
  another at each navigation, and every link of three pages was drawn again as one
  landed.
- **A page that lands is measured as little as possible.** Each measure taken
  after a change, in that same moment, has the browser stop and work out the style
  of the page again (three times a landing, now two). Whoever has already put the
  page in its place says so (`restoreScroll(top, true)`), and what a phone does
  not show is not measured there (`Header.tsx`).
- **What a mouse passes over** goes through `createHovered`
  (`src/components/explore/hovered.ts`): an attribute on the card and on its pin,
  never a state of the explorer.
- **A map is sized by `fitMap`** (`map-pool.ts`) and nothing else: it does nothing
  for a box that has not changed, and draws at once for one that has. `resize()`
  alone empties the picture and leaves a frame of nothing. A parked map takes the
  light of the page when it comes back. How many are kept has not changed.
- **`performanceTier()`** calls a frame late beyond 20 ms, or 1.8 times the
  screen's own rhythm if that is longer: a 120 Hz screen that slows down to save
  power is not a weak phone.
- **A stack draws the cards near its front one, and nothing else**
  (`CardStack.tsx`, `src/lib/card-window.ts`), however many there are. The order,
  the places and the momentum are numbers over the whole collection: nothing may
  go through the cards to learn them, nor count the cards on the page. Each card
  that is there carries its place and the total for a screen reader
  (`aria-posinset`, `aria-setsize`), and the tallest ones, which lay out the
  whole stack, stay there wherever they are.
- **A card is made between two frames, never in one** (`supply`, `prepare`,
  `use-sitter-loop.ts`), but under a finger, which cannot wait. A movement is
  the browser's: made in the frame, a late card reached the screen no sooner and
  held it twice as long. One the next swipe does not need is put away
  (`visibility`) one at a time, when the page is free: never as the stack lands,
  nor to be brought back as a finger touches it.
- **As a finger lets go, only what moves is written** (`front`, `supply`,
  `use-sitter-loop.ts`): which card answers (`inert`) is every element of two of
  them, and is told right after, one and then the other. A press on a stack that
  moves is the list's own, whichever card answers. (Tried and not kept: measuring
  a card once it is needed rather than as it is made. Its style and its layout
  then fell in one frame with the rest: the longest task went from 42 to 52 ms.)
- **No rule says « what follows a brother »** without naming it (`~ *`,
  `~ :not(…)`): each element added or taken away has all its brothers, and all
  they contain, worked out again. Tailwind writes `space-y-*` and `divide-*` so;
  `postcss.config.js` makes them « not the first », of the same weight. The
  first element of such a container never carries `hidden`.
- **A rule that a movement switches on names what it aims at** (`[data-top-logo]`),
  never a plain tag: « the link in the header », asked of the whole page, had
  every link of the app worked out again as each movement began and as it ended.
- **Where an element is comes before how large it is** (`onScreen`,
  `src/lib/on-screen.ts`): measured, one element of a page kept under a screen
  has the whole of that page laid out.
- **Nothing in a card takes a value from its face** with `inherit`: the two are
  tied, and all the face holds is worked out each time it becomes a layer.
- **A screen gives the focus up before it goes** (`show`, `ProfileRouter.tsx`):
  taken away with the focus in it, it has the whole page worked out once more.
  The browser's own Back leaves it there; the screen's Back button has it, and
  goes with the screen.
- **What a screen prepares is heard where it will stand** (`CoverPlace`,
  `Cover.tsx`), not by the layout around: the header, its tabs and the deck were
  drawn again, 73 components, each time a profile was made ready.
- **The map holds the pins that are seen** (`seenPins`, `pin-layout.ts`;
  `MapPins.tsx`): those that lead their group inside the frame, the selection,
  and the pin that has the focus. A pin under another is a number, one out of
  the frame is nothing: 500 pet-sitters put 500 pins in the page for the 16 a
  phone shows. One that comes out from under another starts folded, on its own
  spot; one that folds leaves once it has. Every result is still projected and
  grouped as the camera moves, so a count is always right, and the cards remain
  the way to all of them from the keyboard.

**Measuring on a real phone.** Nobody can say from a computer what an iPhone
draws. `?diagnostic=1` on any address, or Paramètres → test tools, opens a small
panel that records each gesture (delay of the first answer, frames, longest wait)
and exports it as a file; `?diagnostic=0`, or closing the tab, ends it. Its code is not
fetched otherwise. On Android, `e2e/mobile-perf.mjs` reads the frames that Chrome
really shows.

Measured on 27 December 2026 in Chrome on an Android 12 emulator (slowest 5 % of
frames, before → after): « Filtres » 420 → 83 ms, adding an animal 153 → 103,
swiping the explorer's cards 53 → 34, swiping between pages 50 → 37, flicking the
stack 42 → 35. One round of three runs each: small gaps mean little. Opening a
profile did not improve (about 65 → 70 over several rounds): the emulator freezes
400 to 450 ms while it paints the profile, and only a quarter of that is script.
It tops out near 60 frames a second and says nothing of an iPhone or of 120 Hz.

**With 8, 100 and 500 pet-sitters.** Measured on 28 December 2026 with
`e2e/bench/run.mjs`: a desktop Chromium made to look like a phone (390 × 844,
processor slowed four times, no graphics card), before (`e361d05`) → after,
medians of three alternated runs (two for the old build's closings at 500, whose
mean is given: in the third it had not closed after 15 seconds). It compares two builds; it
is not a phone.

| | 8 | 100 | 500 |
| --- | --- | --- | --- |
| Explorer ready (ms) | 1,506 → 1,324 | 3,468 → 1,526 | 12,359 → 1,884 |
| Elements in the explorer | 1,557 → 1,557 | 7,527 → 1,520 | 33,480 → 1,511 |
| Longest task (ms): a profile opens | 398 → 131 | 423 → 113 | 873 → 119 |
| … closes, by its button | 376 → 101 | 2,205 → 90 | 12,302 → 84 |
| … closes, by the browser's Back | 380 → 90 | 1,975 → 77 | 9,401 → 74 |
| … is turned back as it opens | 333 → 104 | 2,040 → 109 | 8,128 → 88 |
| « Filtres » opens | 396 → 88 | 899 → 98 | 3,840 → 191 |
| An animal's sheet opens | 528 → 122 | 962 → 154 | 3,473 → 127 |
| A flick | 51 → 28 | 105 → 44 | 297 → 47 |
| A throw through many cards | 63 → 48 | 112 → 45 | 309 → 46 |

What it cost, and what is left:

- A profile is made before its movement, so the movement starts later when there
  are few cards: 766 → 941 ms after the press with 8, about the same with 100,
  sooner with 500. The press itself is answered three times sooner (196 → 67 ms).
- An opening turned back at once still drops more frames with 8 cards (15 → 22),
  before it moves: the page is alive while the profile is made, where it used to
  be frozen and asked for none. Its longest freeze went from 296 to 200 ms.
- A throw makes the cards it passes: now and then one takes more than 50 ms
  (worst run: 96 ms with 100 cards).
- Tried and not kept: `content-visibility: auto` below a profile's first view;
  making the profile hidden while the browser takes its picture; making it in one
  go; never putting cards away (16 MB more, and a busier drag); keeping the whole
  deck of pages on a computer.

**Changing words.** A count or a title that changes in place uses `FluidText`:
only the words that differ move.

**Pictures.** An illustration goes through `ProgressiveImage` with its entry in
`src/assets/previews.ts` (`python3 scripts/build-previews.py`).

**Languages.** Each locale is a file of its own, loaded alone; `main.tsx`
draws the app once `ready` (`src/i18n.ts`) resolves. In Arabic, a Latin value
put in a sentence is isolated there, so « Karim B. » keeps its full stop.

**Calendars** all start on Saturday (`WEEK_START`, `src/utils/dates.ts`).

**Opening the app.** `src/lib/start.ts` decides what is fetched first, and
`src/lib/screen.tsx` loads a screen's code with its skeleton. The welcome's
first view is drawn before any code arrives: `scripts/first-screen.ts` writes a
copy of it into the page, to be kept in step with `Welcome.tsx`.

## Checks

`npm run typecheck`, `lint`, `check:palette`, `check:icons`, `check:locales`,
`test:unit`, `build`, then the browser files; `e2e/ethala-20.mjs` covers the
rules above, `e2e/ethala-20-second-audit.mjs` the shorter ways,
`e2e/ethala-20-fluidity.mjs`, `e2e/ethala-20-closing.mjs` and `e2e/sheets.mjs`
what follows a finger or comes back with a card,
`e2e/ethala-20-consolidation.mjs` what the app does when nothing is asked of it,
`e2e/ethala-20-many-cards.mjs` and `e2e/ethala-20-pins.mjs` what is there and what
is not when there are many pet-sitters, `e2e/ethala-20-profile-open.mjs` and
`e2e/ethala-20-profile-return.mjs` a profile that opens, is turned back, closes.
A destructive confirmation has to be **held** in a test:
`confirmHold` in `e2e/lib.mjs`.
