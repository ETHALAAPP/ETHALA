# ETHALA 2.0 — colours, icons and interactions

The rules set by the brief « ETHALA-stable » (Color Palette 2.0, the icon
mapping, the icon rendering decisions, the thirteen interaction rules) as they
are built. `src/index.css`, `tailwind.config.ts` and the files named below are
the source; `DESIGN.md` describes the rest of the system.

## Colours: twenty-seven, no more

`src/lib/palette.ts` lists them, `src/index.css` gives them roles, and
`npm run check:palette` refuses any other colour in `src/`.

| Role | Colour | Read through |
|---|---|---|
| Action, link, selection, focus, main price | Deep Teal `#0B4B46` | `primary` (`-hover`, `-pressed`) |
| Selected chip or row, my message, icon tile | Soft Teal `#E2E9E9` | `primary-soft`, `accent` |
| What is new or now: a rating's stars, the current tab's underline, today in every calendar, the counts of the main bar, the bell's dot and unread messages | Golden Amber `#F2A624` | `highlight` — kept rare, so it still marks something: once per fact on a screen. Carries black (`highlight-foreground`), or a dark-amber edge when it carries nothing; never an action, never behind an icon, never the only cue; never text, but for « confiance » and its full stop on the welcome, in the logo's yellow (the owner's choice) |
| Golden words, warnings, « your turn » and the counts of a screen's own tabs | Dark Amber `#795312` on `#FDF2DE` | `warning`, `warning-soft` |
| Map pins, food provided, dates still waiting in the calendar | Soft Amber `#F7CA7C` | `highlight-soft` |
| Danger, error, ending something | Functional Red `#B42318` on `#F8E9E8` | `destructive`, `destructive-soft` |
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

**Changing words.** A count or a title that changes in place uses `FluidText`:
only the words that differ move.

**Pictures.** An illustration goes through `ProgressiveImage` with its entry in
`src/assets/previews.ts` (`python3 scripts/build-previews.py`).

**Languages.** Each locale is a file of its own, loaded alone; `main.tsx`
draws the app once `ready` (`src/i18n.ts`) resolves.

**Calendars** all start on Saturday (`WEEK_START`, `src/utils/dates.ts`).

## Checks

`npm run typecheck`, `lint`, `check:palette`, `check:icons`, `check:locales`,
`test:unit`, `build`, then the browser files; `e2e/ethala-20.mjs` covers the
rules above. A destructive confirmation has to be **held** in a test:
`confirmHold` in `e2e/lib.mjs`.
