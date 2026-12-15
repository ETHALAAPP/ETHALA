# Brand Identity Lab — « Le Fil » (ETHALA 1.5, Phase 04)

Specification and prototype only. Nothing here is shipped, nothing was added to `src/`, `public/` or the package files, and no dependency, external script or external font is used. The direction is approved (Gate A, 2026-12-11); every rule in this lab is a **proposal** until the parent records otherwise.

## Files
| File | What it is |
|---|---|
| `index.html` | the lab: 14 sections with rendered examples and Do / Don't pairs, sticky contents list |
| `BRAND-BOOK.md` | the rules, each with provenance and status (PROPOSED / APPROVED for anchors and direction only / DEFERRED) |
| `DESIGN-SYSTEM-CONTRACT.md` | tokens with per-space overrides, type, spacing, radii, primitives, states, accessibility and motion hooks, mapping to `src/index.css` and `tailwind.config.ts` |
| `GUARDIAN-RULING.md` | binding colour-role ruling (pre-existing) |

## How to open
From this checkout, open `docs/design-studio/prototypes/brand-identity-lab/index.html` in Chromium via `file://`. It loads, by relative path and with no network:
- `../p03-directions/shared/base.css` (and through it the Readex Pro `@font-face` files in `node_modules/@fontsource-variable/readex-pro/`, so `npm i` must have been run);
- `../../../../src/assets/brand/ethala-logo-transparent.svg` and `ethala-logo.svg`;
- `../../../../src/assets/illustrations/{journeys,services,application,animals}/*.webp`.

Specimen language: `index.html?lang=fr` (default), `?lang=en`, `?lang=ar`. Arabic puts every specimen in `dir="rtl" lang="ar"`; the page chrome (contents, annotations) stays English and left to right on purpose. Some blocks are always shown in both directions regardless of the switch: the display split in section 3, the icon rows in section 6, the grid diagrams in section 10, the welcome diagrams in section 5, and the state boards in section 12 (left = chosen language or French, right = Arabic).

Capture suggestion: 1440 and 390 wide, `?lang=fr` and `?lang=ar`, plus one reduced-motion capture (emulate `prefers-reduced-motion: reduce`).

## What is simulated
- All people, rows, rates and statuses are fixture copy (`p03-directions/shared/FIXTURES.md` and `src/locales/*.json`). Rows are marked « Exemple ». No rating, availability, verification, payment or booking appears.
- The welcome compositions in section 5 are hand-placed diagrams from the P03 anchor fractions, not the app's measured, JS-computed thread.
- The replay button in section 11 redraws a sample path once; it is not the app's motion.
- Buttons and tabs are inert specimens. Pagers, maps and forms are not reproduced (the map is drawn in P03, not here).
- Strings with a dotted underline (and a « à relire » tooltip) are composed and not strings of record: most English labels for the admission rail, the Arabic « En cours », « Verrouillé », « Après l'approbation », the 10-questions line, and all en/ar prices (Intl output was not rendered, so `DZD 1,200` and `1200 د.ج` are guesses). French amounts use « 1 200 DA » with a narrow no-break space.

## Accessibility and behaviour built in
- Single column at 390 px with no page-level horizontal scroll by design; the contents list becomes a sticky strip that scrolls inside itself.
- `:focus-visible` (teal 3 px, offset 3) from `base.css`; every specimen control is at least 44 px except the 28 px status badges (an existing app size).
- `@media (prefers-reduced-motion: reduce)` stops the spinner and draws the sample thread at rest; `base.css` also collapses animations and transitions.
- Selection is shown by outline, marker fill and `aria-*`, never colour alone; Do / Don't tags carry an icon and a word.

## Known limits (honest list)
1. **Not rendered by the author.** No browser was available while writing. Layout, overflow at 390, RTL mirroring and every coordinate in the thread diagrams are untested. Expect fixes after the parent's first captures.
2. **Needs JavaScript** for specimen strings, the cloned state boards (section 12 and the section 9 specimens depend on `data-t`) and the replay. Without it, French text shows only where it was written in markup.
3. The thread diagrams (section 5) are scaled thumbnails; at narrow widths the desktop diagram is hidden (under 1100 px) and only the mobile frames show. Their anchors are approximations of P03 positions.
4. Knot diagram sizes in section 2 use the 16 px CSS size (the `width` attribute is overridden); cosmetic.
5. In section 9 the public-entry mini thread is never mirrored (its specimen is `data-loc="primary"`, so it is only LTR in this build).
6. `../motion-lab/` is referenced but may not exist in this checkout; the link would 404.
7. The grid and spacing drawings (section 10) show proportions, not pixel measurements from the app.
8. Hard-coded values that are not existing tokens: `#DDE2DF` (disabled fill), `#B9B3A8` (paper strong hairline), `#E9E7E2` / `#E2DFD9` (paper tint and hairline, converted from the HSL tokens by hand). Each should be checked against the real tokens.
9. The ASSET-CATALOG lists masters and dimensions, not screen purposes; picture roles follow `FIXTURES.md` and P03 and are labelled as such.

## Checks not yet done
- Rendered captures at 1440 and 390, fr and ar, reduced motion, forced colours: **not done**.
- Contrast: only the ruling's measured anchor ratios are quoted; `#5F6E69`, terracotta initials on `--brand-soft`, the disabled pill, `--border-strong` on all grounds: **not measured**.
- Overlap check of thread and knots against text in fr and ar (ruling's missing evidence): **not done**.
- Keyboard and screen-reader walk-through (fr, ar), Safari and Firefox, real devices, page weight (the lab loads several 1200 px WebP files): **not done**.
- Translator review of every « à relire » string: **not done**.
- Brand-guardian re-review of this lab's colour use against the ruling's conditions: **not done**.
- Whether `/admin` already resolves to the neutral paper ground in `SpaceTheme`: **not checked**.
