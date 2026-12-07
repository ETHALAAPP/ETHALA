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
| 8 | Messages segmented control centred; shorter informational notices; milestone 1.0; rebrand of comments; docs and color guardian | `fc4dd58`, `4165999`, docs commit | done |
| 9 | QA (typecheck, lint, locales, unit, build, e2e, layout audit, captures), agent reviews, fixes, push | — | in progress |

## Decisions
- **Theme:** `html[data-space=owner|sitter|neutral]` set by `SpaceTheme` from `resolveWorkspace(path, activeWorkspace)`; auth/entry routes are `neutral`. Only the ground, surfaces, quiet fills, hairlines, the selected tint and the shadow tint change between spaces.
- **Split (`/start`):** each half is one `<Link>`; the curve is an SVG path painted by the sitter link. On a phone the art takes the height left under the words; from md it sits beside them.
- **Artwork:** the supplied pictures regrounded on `#F5E7D6` (matte + fitted ground, contact shadows kept); « Autre » is a clay paw on the same ground. One import map (`animal-art.ts`) serves portraits and map markers.
- **Map privacy:** markers are wilaya chefs-lieux, labelled « zone approximative »; no exact or invented coordinates reach the browser. The device position is used for ordering only and is never stored or displayed as a distance.
- **Tracking:** no new status. « Garde effectuée » is derived from `completion` (owner-confirmed, on/after the last day); the review lives on the item, local and labelled simulated. Restore drops a malformed completion or review.
- **Feed:** « Pour vous » never includes an incompatible animal, a service the sitter does not offer or declared-unavailable dates; « Toutes » says which in words. Empty states offer « Élargir la recherche » / « Voir toutes les demandes », never « accept more animals ».
- **Notices:** informational ones are compact; those on simulated actions (code step, sending, publishing) stay at full weight.

## Tests run (latest)
- Phases 6–8: typecheck ✓; lint 0 errors (7 pre-existing shadcn/react-refresh warnings); check:locales ✓; unit 166/166; e2e lot04 31/31, lot07, lot09 16/16, lot11, lot13 17/17, lot15 54/54, lot16 78/78, lot17 126/126.

## Remaining / limitations
- Phase 9 results to be recorded here.
