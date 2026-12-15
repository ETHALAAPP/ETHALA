# P03 direction prototypes: common brief (one agent per direction)

You build ONE direction's representative prototypes for Gate A (direction choice). The parent owns integration; you never touch `src/` or any app file. This is a code-led round (no image generation): the HTML prototypes ARE the visual options the user chooses from, so craft matters as much as truth.

## Read first (only these)
1. `docs/design-studio/prototypes/p03-directions/shared/FIXTURES.md`: the exact content, identical across directions. Do not invent data.
2. `.claude/skills/impeccable/reference/craft-floor.md`: the quality floor and absolute bans. Obey it.
3. Your direction contract (in your task message).
4. Open the art you use (Read the .webp) before placing it; check gaze direction and crop.

## Fixed constraints (master prompt §2)
- ETHALA name. Teal #0B4B46 is the ONLY action colour, and every primary action is a pill. Terracotta #A84F32 is for people, restrictions and secondary "ending" actions, never a primary action, focus ring or selection. Ink #18211F. Owner ground #F5E7D6, surface #FFF9F2; sitter ground #E3EEE9, surface #F7FBF9; neutral paper #F5F3EF for entry. Readex Pro only (`shared/base.css` loads it locally).
- Existing 3D felt and clay art only, used for its catalogued purpose. No new raster, no regeneration, no mascot, no logo change. Original CSS/SVG supporting geometry is allowed.
- Never show ratings, stars, "verified", response time, online dots, availability, booking, payment or "sent/delivered/read". A request is never a booking. Compatibility reads Confirmé / À confirmer (never "mismatch") with icon plus word, not colour alone. Map: commune-level zones only, attribution « © OpenFreeMap © OpenStreetMap ». The sitter workspace shows « Prototype : aucune vérification réelle n'est effectuée. » at full weight.
- WCAG AA contrast (4.5:1 text, 3:1 large and non-text). Visible focus. Touch targets ≥44 px. Logical CSS properties only (margin-inline, inset-inline…) so `dir="rtl"` mirrors correctly. The art is never mirrored.
- No generic AI aesthetics: no repetitive equal card grids, no gratuitous gradients, glass or glow, no gradient text, no fake dashboards or KPIs.
- Motion: one signature moment on entry, transform and opacity only, no scroll hijack, no preloader, nothing blocks input. Under `prefers-reduced-motion: reduce` show the final state immediately. Functional motion stays short (150–250 ms, ease-out `cubic-bezier(.23,1,.32,1)`).

## Deliverables in `docs/design-studio/prototypes/p03-directions/<your-dir>/`
- `entry.html`: public entry `/welcome`. Responsive 390 → 1920. FR by default; `?lang=ar` switches to Arabic RTL (a tiny inline script sets `lang` and `dir` and swaps strings from `data-ar` attributes). Include the role-choice moment (`/start`) only if your direction composes it into the entry story; otherwise skip it.
- `discovery.html`: owner explore for Rex. Desktop (≥1024): filter row, an independently scrolling list and a sticky map panel side by side; the selected row and its zone share one state. Mobile (<1024): list with a Liste/Carte toggle (CSS-only or minimal JS). FR only.
- `workspace.html`: sitter admission hub on the sitter sage ground. Calm, operational, one primary action. FR, plus `?lang=ar` if cheap.
- Every file links `../shared/base.css` and loads art by relative path (`../../../../../src/assets/illustrations/...`). Self-contained otherwise: no CDN, no network, no dependency. Add a `.proto-tag` « Prototype P03 — <direction> ».
- `captures/` (Playwright, CommonJS `require('playwright')`, Chromium, DPR 1, PNG): `entry-1440-fr.png` (1440x900), `entry-390-fr.png` (390x844), `entry-1440-ar.png`, `entry-390-ar.png`, `discovery-1440-fr.png`, `discovery-390-fr.png`, `workspace-1440-fr.png`, `workspace-390-fr.png`; plus `entry-1440-fr-reduced.png` (reducedMotion: 'reduce'). Wait for fonts and images (`document.fonts.ready`, 1500 ms after load). OPEN every capture, fix what you see (overlap, clipping, contrast, RTL), recapture. At most 2 fix rounds.
- Native decision sketch: also write `.impeccable/mocks/decision/<card-id>.html`, the entry first viewport only: 1440x900, fixed height, overflow hidden, inline CSS, NO JavaScript, under 200 lines, real FR content. The local font may be referenced by relative path from that folder: `../../../node_modules/@fontsource-variable/readex-pro/files/...`.
- `README.md` (≤40 lines): how to open it, what each file proves, the signature motion spec (trigger, start/end, duration/easing, interruption, reduced-motion equivalent), known limits, and the honest risks you observed.
- Finally run `.claude/skills/impeccable/scripts/impeccable detect --json docs/design-studio/prototypes/p03-directions/<your-dir>` once and fix real findings. The "cream palette" warning on the pinned owner ground #F5E7D6 is expected; say so instead of changing the anchor.

## Final reply (≤12 lines)
Files written, capture paths, what you fixed after looking, remaining risks. No self-praise or scores.
