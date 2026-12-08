# ETHALA 1.0 — progress log

Working file for the 1.0 overhaul (branch `ETHALA-1.0`). Kept short so the work can resume after a context reset. The brief is the user's message of 2026-12-07 (sections 0–9).

## Workflow
- Impeccable (lead) + emil-design-eng invoked. Direction pinned by the brief (palette, dual theme, welcome, split) → code-led; no decision page (the brief asks for no intermediate approvals).
- Dev server: `npx vite --host 127.0.0.1 --port 8080`. `.env.local` holds the Mapbox token (`VITE_MAPBOX_ACCESS_TOKEN`, git-ignored by `.env.*`). Never print or commit it.
- Every e2e map is answered by `mockMapbox` (`e2e/lib.mjs`); `e2e/mapbox-smoke.mjs` is the one real-service check, run by hand.

## Phases
| # | Phase | Commit | State |
|---|---|---|---|
| 1–2 | Tokens + dual theme (`html[data-space]`), logo/favicon/PWA icons, artwork → WebP, Lovable cleanup, welcome (edge to edge) + organic split (`/start`) | `2fa250a` | done |
| 3 | Sitter accepts animal categories only (breed lists kept as optional detail; stored data migrated, never dropped) | `1ed0d9c` | done |
| 4 | « À proximité de moi » = the device position, asked on the tap, kept in memory, never stored | `9081732` | done |
| 5 | `mapbox-gl` + the shared explore kit (place, Filtres sheet, count, List/Map, approximate zones, fallbacks) | `821ce94` | done |
| 6 | Owner Explorer, open sitter profile (focus screen), request tracking: timeline, owner-confirmed « Garde effectuée », local simulated review, terracotta cancel | `821ce94`, `2a1c997` | done |
| 7 | Sitter Accueil: « Pour vous » / « Toutes », filters, animal map markers, compact empty states; PostCard redesign; owner PostRow | `328acc7` | done |
| 8 | Messages segmented control centred; shorter informational notices; milestone 1.0; rebrand of comments; docs and color guardian | `fc4dd58`, `4165999`, `98fdc6f`, `599469e` | done |
| 9 | QA (typecheck, lint, locales, unit, build, e2e, layout audit, captures), agent reviews (code reviewer, colour guardian, finish reviewer, documenter), fixes, push | `51290f6`, `dbf4396`, `1c069cc`, `797e6bb`, this log | done |

## Decisions
- **Theme:** `html[data-space=owner|sitter|neutral]` set by `SpaceTheme` from `resolveWorkspace(path, activeWorkspace)`; auth/entry routes are `neutral`. Only the ground, surfaces, quiet fills, hairlines, the selected tint and the shadow tint change between spaces.
- **Split (`/start`):** each half is one `<Link>`; the curve is an SVG path painted by the sitter link. On a phone the art takes the height left under the words; from md it sits beside them.
- **Artwork:** the supplied pictures regrounded on `#F5E7D6` (matte + fitted ground, contact shadows kept); « Autre » is a clay paw on the same ground. One import map (`animal-art.ts`) serves portraits and map markers.
- **Map privacy:** markers are wilaya chefs-lieux, labelled « zone approximative »; no exact or invented coordinates reach the browser. The device position is used for ordering only and is never stored or displayed as a distance.
- **Tracking:** no new status. « Garde effectuée » is derived from `completion` (owner-confirmed, on/after the last day); the review lives on the item, local and labelled simulated. Restore drops a malformed completion or review.
- **Feed:** « Pour vous » never includes an incompatible animal, a service the sitter does not offer or declared-unavailable dates; « Toutes » says which in words. Empty states offer « Élargir la recherche » / « Voir toutes les demandes », never « accept more animals ».
- **Notices:** informational ones are compact; those on simulated actions (code step, sending, publishing) stay at full weight.

## Review fixes (phase 9)
- **Rules:** an « Autre » animal never enters « Pour vous »; the feed's place is validated against the geography and « Ma commune » is dropped without a known commune (`usableDistance`); an arrangement can be cancelled only before the care begins and a past request or post cannot be withdrawn (screen and reducer); a post is confirmed done only through its accepted proposal; a stored completion is restored only on an accepted arrangement and never dated before the last day.
- **Map:** a refused or failed position says why on the map; the ground is tinted from the space's token; RTL-aware fit padding; reduced motion jumps instead of flying; the zone preview is one closable panel.
- **Tracking:** the review form is a draft (survives a reload, announced as not saved); focus lands on the review heading after the confirmation; names and pet names isolated for RTL; « en attente » wording per kind.
- **Colour:** exact brand/surface triplets; ending steps and stars on legible tokens; unavailable days struck in terracotta instead of fading.
- **Motion:** `page-in` fills `backwards` — a lingering `translateY(0)` had made the page the containing block of the profile's fixed action bar.
- **Build:** `landscape-wide` became a plugin variant — as a `screens` object it disabled every `min-[…]`/`max-[…]` class in the project.
- **Layout sweep:** no label cut at 320px — Segmented shares never narrower than their label (13px labels under 360px), the pet card's two actions wrap by content, the sitter's place, Combobox values and category names wrap instead of being cut.
- **Profile (brief §5.2):** sections in the brief's order; one fixed bar with starting price + unit, messages and « Demander une garde », hiding no content (lot06 asserts all four).

## Tests run (latest, on `797e6bb`)
- `npm run typecheck` ✓ · `npm run lint` 0 errors (7 pre-existing shadcn/react-refresh warnings) · `npm run check:locales` ✓ · `npm run test:unit` 174/174.
- `npm run build` ✓ — the only notice is the size of the lazy MapboxMap chunk (mapbox-gl: 1.95 MB / 553 kB gzip, loaded only when the map view opens); precache 134 entries.
- `node e2e/run-all.mjs`: 16/16 files, 650/650 checks — lot01 40, lot02 57, lot03 38, lot04 31, lot05 22, lot06 19, lot07 25, lot08 19, lot09 16, lot11 27, lot12 59, lot13 17, lot14 22, lot15 54, lot16 78, lot17 126 (maps mocked).
- `node e2e/mapbox-smoke.mjs` (real Mapbox, one load): 6/6 — style 200, map loaded, no fallback, markers drawn, attribution kept, no page error (27 Mapbox requests).
- `node e2e/audit-layout.mjs` (every screen × 320–1440 × fr/en/ar): 1 617 renders, 0 layout problems; 14 truncations, all deliberate two-line teasers (feed needs, message preview) that open onto the full text; 7 redirects are the signed-out guards. The first sweep had found 40 truncations — the fixed ones are listed above.
- Captures at 390 and 1280, FR / EN / AR, some under reduced motion: welcome, split, explorer list and map, feed list and map, zone preview, profile with its bar, tracking (open, ending, done), review (draft, saved), Messages; at 320 and 768 for the layout-sweep fixes; one real Mapbox map.

## Remaining / limitations
- No backend: every request, proposal, confirmation and review stays in this browser; a « Garde effectuée » or a review is a local statement, marked as simulated.
- The example reviews (`src/data/demo-reviews.ts`, pre-existing) are written in English whatever the language.
- Map markers are wilaya chefs-lieux (approximate zones); the eleven 2026 wilayas keep `officialCode: null` (`KNOWN_GAPS`).
- The MapboxMap chunk is large (mapbox-gl); it is split out and loaded only on the map view.
- The e2e map is a mock: the tinted ground and real tiles are seen only in the hand-run smoke test. Mapbox's own telemetry (events.mapbox.com, anonymous id in localStorage) is the library's default and is documented in `MapboxMap.tsx`; the free tier counts map loads (5 000 a month); this work enabled no billing.
- « À proximité de moi » needs the device's permission; refused or unavailable, the list keeps its usual order and says why.
