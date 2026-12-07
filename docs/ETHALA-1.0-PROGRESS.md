# ETHALA 1.0 — progress log

Working file for the 1.0 overhaul (branch `ETHALA-1.0`). Kept short so the work can resume after a context reset. The brief is the user's message of 2026-12-07 (sections 0–9).

## Workflow
- Impeccable (lead) + emil-design-eng invoked. Direction pinned by the brief (palette, dual theme, welcome, split) → code-led, `seed: none (pinned)`; no decision page (user asked for no intermediate approvals).
- Dev server: `npx vite --host 127.0.0.1 --port 8080`. `.env.local` holds the Mapbox token (git-ignored by `.env.*`). Never print it.
- Baseline captures: `node e2e/capture.mjs <dir> fr` (scratchpad, not committed).

## Phases
| # | Phase | State |
|---|---|---|
| 1 | Tokens + dual theme (`html[data-space]`), logo/favicon/PWA icons, journey art → WebP, Lovable cleanup, rebrand leftovers, color guardian | done (guardian/docs in phase 8) |
| 2 | Welcome (edge-to-edge) + organic split (`/start`) | done |
| 3 | Animal art grounds → #F5E7D6 (done), « Autre » clay paw (done), sitter accepted animals = categories only | in progress |
| 4 | « À proximité de moi » = device position, no wilaya/commune confirmation | todo |
| 5 | mapbox-gl + shared explore kit (list/map, location chip, filters sheet, count, empty/error) | todo |
| 6 | Owner Explorer, sitter profile page, request tracking + timeline + completion/review | todo |
| 7 | Sitter feed (Pour vous / Toutes), cards, map, empty states | todo |
| 8 | Messages segmented centred; global harmonisation | todo |
| 9 | QA (typecheck, lint, locales, unit, build, e2e, layout audit, captures), reviews, docs | todo |

## Decisions
- Theme: `html[data-space=owner|sitter|neutral]` set by `SpaceTheme` from `resolveWorkspace(path, activeWorkspace)`; auth/entry routes are `neutral`. Only `--background` / `--card` (and their derived tints) change between spaces; every component reads the same tokens.

- Split (`/start`): each half is one `<Link>`; the curve is an SVG path painted by the sitter link (`pointer-events-auto` on the path only). On a phone the art is in flow with `flex: 1 1 0px` so it takes the height left under the words and never collides; from md it is absolutely placed beside them.
- Artwork reground: ISNet matte + fitted ground field, contact shadows kept as a ratio of the old ground; « Autre » = clay paw rendered (SDF raymarch) on #F5E7D6.

## Tests run
- typecheck ✓, lint ✓ (0 errors, 7 pre-existing shadcn warnings), check:locales ✓ — after phase 2.

## Remaining / blockers
(none yet)
