# P05 — Visual composition proof, common brief (« Le Fil »)

Phase 05 of `docs/ETHALA-1.5-MASTER-DESIGN-PROMPT.md`. The user chose the direction « Le Fil » at Gate A on 2026-12-11. The build is code-led, so Operate surfaces are shown as **working, isolated, responsive HTML prototypes with real controls and synthetic fixtures**. These are not image comps, and nothing here ships.

## Read before building (only these)
- Direction contract: `.impeccable/surfaces/src-pages-index-tsx.md`, section « Direction contract ».
- System: `docs/design-studio/prototypes/brand-identity-lab/DESIGN-SYSTEM-CONTRACT.md` (tokens, primitives, states, parent measurements) and `BRAND-BOOK.md`. Open `brand-identity-lab/index.html` only for a specific primitive's markup.
- Colour rules, **binding**: `docs/design-studio/prototypes/brand-identity-lab/GUARDIAN-RULING.md`.
- Chosen sketch: `docs/design-studio/prototypes/p03-directions/le-fil/`. Reuse its markup and code for discovery and the rail.
- Facts: `docs/design-studio/prototypes/p03-directions/shared/FIXTURES.md`, `src/locales/fr.json`, `src/locales/ar.json` and `src/data/demo-sitters.ts` (read only). Use the app's own strings and keys. Mark any string you have to compose with `data-composed` and list it in your README.
- Requirements for your screens: the rows of `docs/design-studio/baseline/REQUIREMENTS-MATRIX.md` whose IDs your screens touch. Say in your README which IDs your prototype addresses.

## Files
- Write only inside `docs/design-studio/prototypes/p05-composition/<your-folder>/`. Do not touch `src/`, other folders or the shared files.
- Link `../../p03-directions/shared/base.css` (Readex Pro, reset), then `../shared/system.css` (tokens; set `data-space="owner|sitter|neutral"` on `<html>`).
- Art: `../../../../../src/assets/illustrations/...` and `../../../../../src/assets/brand/ethala-logo.svg`. Use only the existing pictures, for their catalogued purpose (`design/asset-library/ASSET-CATALOG.md`).
- `?lang=ar` switches to Arabic RTL (`<html dir="rtl" lang="ar">`). Logical CSS properties only.
- No external script, font or network. No new dependency. Vanilla JS only.

## Rules (product truth and the system)
- Teal `#0B4B46` is the only action colour, always on pills. Terracotta covers people and progress marks, restrictions and ending actions (cancel, withdraw: a filled terracotta pill behind a confirmation). It never marks a selection on its own and is never a link.
- Thread grammar:
  - Persuade surfaces get the full thread.
  - Operate surfaces get only the **tick** beside an ink-outlined selection, and the **rail** for progress (admission hub, request tracking).
  - Every other screen, and all of admin, gets no thread.
- Selection is a 1.5 px ink outline plus `aria-current` / `aria-pressed`, never colour alone. Every status is an icon plus a word.
- A locked step uses the neutral `--rail-locked` ring, a dotted segment and the word « Verrouillé ».
- Input edges use `--input-edge` (≥ 3:1, measured); hairlines are decorative only.
- Honesty, which the app enforces:
  - No ratings, « vérifié », response time or online status.
  - An acceptance is never a booking or a payment, and there is no financial UI (commission 0 %).
  - The code step sends no SMS.
  - Messages are a local thread, never delivered.
  - `declaredUnavailable` is a statement by the sitter, never a calendar.
  - Anything simulated carries a full-weight DemoNotice.
  - Amounts in French read « 1 200 DA ».
  - The assessment is « 10 questions, en une seule fois », with no pass mark, and the applicant never sees a score.
- Accessibility: real buttons and links; `:focus-visible`; tab order; dialogs with focus trap and Escape; `aria-live` for save feedback; touch targets of at least 44 px; it must work at 320 px without horizontal scroll.
- Motion: functional only, 120–240 ms, transform and opacity. Use `prefers-reduced-motion`. No thread animation on Operate surfaces.
- Desktop is web-first: a purposeful density at 1440, content capped near 1280, a 12-column grid. Mobile is a single column, with the bottom bar Accueil · Demandes · Messages · Compte when the screen has the main navigation.

## Captures (required, you can render)
Use Node with CommonJS `require('playwright')`. ESM import fails outside `e2e/`; if the module is not found, set `NODE_PATH=$(npm root -g)`. Run `chromium.launch()` with no options.

Before each screenshot, open the page over `file://`, await `document.fonts.ready`, scroll the whole page in steps and `await img.decode()` for every image, then wait 300 ms.

For each screen, save `captures/<screen>-1440-fr.png`, `<screen>-390-fr.png` and `<screen>-1440-ar.png` (viewport only, plus `-full` for long pages if useful). Also capture one interaction state per screen, for example a selection made, a dialog open or an error shown.

Then **open your own captures and fix what you see**: overflow, overlap, clipped text, RTL errors, empty images. Do at most two fix rounds and recapture.

Report in `README.md`:
- how to open each screen;
- the requirement IDs it addresses;
- the strings you composed;
- known limits;
- what is NOT tested (screen readers, Safari/Firefox, touch).
