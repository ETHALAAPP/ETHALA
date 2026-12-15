# ETHALA 1.5 — Implementation contract (Phase 08)

Status: **complete (Phase 08, 2026-12-11)**. Sections 1–5 come from approved and proven decisions; sections 6–8 were completed
from the Phase 07 architecture (`UX-ARCHITECTURE.md`, `REQUIREMENTS-TRACE.md`).

This contract maps the approved « Le Fil » system (Gate A) and its Gate B refinements, as proven in
`prototypes/p05-composition/`, onto the real code: `src/index.css`, `tailwind.config.ts` and the existing
components. It plans shared foundations and journey families, not screen-by-screen redesigns, and adds no
scope. Product truth stays in `PRODUCT.md` and `CLAUDE.md`. The direction contract stays in
`.impeccable/surfaces/` (development metadata, never bundled).

## 1. Sources (binding)
- Gate A: « Le Fil ». Gate B: approved with conditions, all proven (`GATE-B.md` §9–10).
- Tokens, primitives and states: `prototypes/brand-identity-lab/DESIGN-SYSTEM-CONTRACT.md` (§1–7, §2.1 type
  scale). Colour roles: `GUARDIAN-RULING.md`, `GUARDIAN-RULING-2.md`.
- Proofs: `prototypes/p05-composition/{entry,owner,shared-spaces,sitter-admin}/`. Each README lists its IDs,
  checks and limits.

## 2. Tokens → code

### 2.1 Type (`tailwind.config.ts` → `theme.extend.fontSize`)
The app uses `text-sm` 363 times, `text-[0.9375rem]` 72, `text-base` 80, `text-xs` 48, `text-[0.8125rem]` 11,
`text-[0.6875rem]` 6 and `text-[0.625rem]` 1 (the last two are below the 12 px floor), plus `text-h1` 34,
`text-h1-lg` 14, `text-title` 44 and `text-name` 20.

| Token (prototype) | Tailwind key | Value | Change |
|---|---|---|---|
| `--fs-h1` | `h1` | `clamp(1.5rem, 1.2vw + 1.125rem, 1.875rem)` / 1.14 / -0.025em | fluid 24 → 30 px (was 28). `h1-lg` becomes an alias of `h1` (same value), so 14 call sites need no edit |
| `--fs-h2` | `title` | 1.25rem / 1.25 / -0.015em | none |
| price figure | `price` | 1.25rem / 1.2 / -0.02em, tabular | 22 → 20 px |
| `--fs-h3` | `name` | 1.0625rem / 1.3 / -0.01em | 18 → 17 px |
| `--fs-body` | `base` | 1rem | none |
| `--fs-ui` | **`ui`** (new) | 0.9375rem / 1.4 | replaces every `text-[0.9375rem]` |
| `--fs-meta` | `sm` | 0.875rem | none |
| `--fs-caption` | **`caption`** (new) | 0.8125rem / 1.4 | replaces `text-[0.8125rem]`; `text-xs` on running text (provenance, units, legends) moves here |
| `--fs-label` | `xs` | 0.75rem | graphic labels only (tab bar, counters, initials); `text-[0.6875rem]` and `text-[0.625rem]` move here (floor 12 px) |
| `--fs-display` / `-m` | **`display-entry`** (new) | `clamp(2.5rem, 4.45vw, 4.5rem)` ≥ lg; `clamp(2.25rem, 10.4vw, 3.5rem)` below | entry only; 600 lead + 300 continuation |
| `--fs-persuade-2` / `-3`, `--fs-lead` | **`persuade-2`**, **`persuade-3`**, **`lead`** (new) | as in contract §2.1 | entry only |

`text-lg`, `text-xl`, `text-2xl`, `text-3xl` and `text-4xl` (25 call sites) are audited one by one in
Phase 09 and moved to the step whose role they play. No new size outside this table.

### 2.2 Colour (`src/index.css`; the values are already in use, only aliases or new roles are added)
| Token | Value | Change |
|---|---|---|
| `--thread` | `= --brand` (#A84F32) | alias; the decorative thread, tick, knots and rail progress |
| `--select-outline` | `= --foreground` (#18211F) | alias; 1.5–2 px selection outline (never colour alone) |
| `--rail-locked` | #5F6E69 | **new**; future or locked step ring, dotted segment, « Verrouillé » word. The guardian's measurements are carried in contract « Parent measurements » |
| `--input-edge` | per space, as in `p05-composition/shared/system.css` | **new**: control edges ≥ 3:1. `--input` (#78877F) stays for existing inputs until Phase 09 checks each |
| focus | `--ring`, outline 3 px, offset 3 px | offset change |

### 2.3 Motion (`tailwind.config.ts` → `transitionTimingFunction`, `keyframes`)
- `ease-draw: cubic-bezier(0.65, 0, 0.35, 1)`: the thread only. UI keeps `ease-out` (0.23, 1, 0.32, 1).
- Durations: UI 120–240 ms on `transform` / `opacity`; the thread 420–1100 ms per section (entry only).
- The thread draw is WAAPI, inside the `Thread` component; no global keyframe. The art rise uses a
  transition (12 px, 560 ms).
- Reduced motion: the thread is drawn at rest and the art does not move. This is enforced in the component
  and backed by the global reduced-motion rule already in `index.css`.

## 3. Primitives and components

| Component | Where | Proven in | Notes |
|---|---|---|---|
| `Thread` (new, decorative, `aria-hidden`) | `/welcome` only | `entry/welcome.html` | Path computed from picture anchors (fractions of the unmirrored art) and the real layout; rebuilt on resize, fonts and image load (rAF-throttled `ResizeObserver`); sections drawn with IntersectionObserver; once per session (`sessionStorage`, view state only); never above copy or controls. |
| `Rail` (new) | request tracking (`components/request/tracking.tsx`), admission hub | `shared-spaces/requests.html`, P05 sitter hub | Knots with the app's step words; future step: neutral `--rail-locked` ring; progress segment in `--thread`; never animated. |
| `Tick` | selected list row (Explorer), selected cartouche | `owner/discovery.html` | Beside an ink outline + `aria-pressed` / `aria-current`; never alone. |
| `MapCartouche` + `ClusterCartouche` (new, inside `components/explore/`) | `ExploreMap` / `MapLibreMap` | `owner/discovery.html` | Initials avatar, name, commune, asked rate, `FoodIcon`; a button whose name spells every fact. Clusters open as a stack (Enter/Space, Escape back); never unasked on phones. Replaces the map preview card and members popup. |
| `FoodIcon` (new, 3 states) | rows, cartouches, map key | `owner/kit.js` sprites `i-food`, `i-food-no`, `i-food-unknown` | `foodProvided` true / false / null, with the existing labels `ethala14.food.provided` / `notProvided` / `unspecified`. « Non renseigné » is never shown as « non fournie ». |
| `MapLegend` | under the map | `owner/discovery.html` | Zone note + food key; nothing over the map but the zoom and the area button. |
| Pills (`ui/button`) | everywhere | all P05 | Teal = the only action colour. Ending variant: terracotta fill behind a confirmation (cancel, withdraw). |

## 4. Assets
- **Hero** `welcome-woman-dogs-cat` (master `design/asset-library/scenes/…-transparent.webp`, 1327 × 1014,
  172 KB). New derivatives in `src/assets/illustrations/welcome/`: 480, 720, 960 and 1327 px wide, WebP
  q78. Measured: 34, 56, 81 and 106 KB. The `srcset` uses `sizes` = `(min-width: 1024px) min(55vw, 820px),
  100vw`; `fetchpriority="high"`; the master stays outside `src/`. The old `welcome-landscape-*` /
  `welcome-portrait-*` stay until nothing imports them, then go in the same increment.
- **Journeys** `journeys/owner-{600,1200}`, `journeys/sitter-{600,1200}`: reused as they are,
  `loading="lazy"`.
- Scenes follow the audit in `GATE-B.md` §9. A scene with a person never sits next to a named sitter or
  owner. `commitments` and `application-intro` are placed in the admission journey (Phase 09, sitter
  increment).

## 5. Entry and role choice — routing (default; confirmed or amended by §6)
- `/welcome` holds the hero and the two journeys. Each arrow is a link:
  - owner → `/register?next=/owner/need/pet`;
  - sitter → `/register?next=/sitter/start`.

  `Register` already honours `next`, and keeps it through sign-in for an existing account.
- « Ouvrir un compte » without a choice keeps today's path: `/register` → `afterSignInPath(isNew)` →
  `/start`. `/start` stays registered (deep links, Back) and keeps its job: the first choice after an
  account is opened.
- A signed-in device reaching `/welcome` goes where it goes today. Nothing about the session changes.
  `PUBLIC_PATHS` is unchanged.
- Choosing a journey creates nothing and does not switch the active space. Starting a sitter profile still
  does not switch it either.

## 6. UX architecture decisions (from Phase 07, taken by the parent, 2026-12-11)
Numbers refer to `UX-ARCHITECTURE.md` §9. Each one is a design decision inside the approved scope. None of
them changes the product, adds a route, a dependency or a claim.

| # | Decision | Taken | Reason / guard |
|---|---|---|---|
| D01 | Role choice reaches account opening through `next` | **A** | No new parameter; `sameOriginPath` already guards it. |
| D02 | `/start` | **A**: kept as the fallback after an account is opened with no prior choice. It uses the same two-chapter component, without the thread draw | No loop; `PUBLIC_PATHS` unchanged. |
| D03 | Device that already holds an account | **A**: when `state.account` exists, the arrows go to `/login?next=…` | Code-verified: `RegisterStart` already offers sign-in with `next` (`Register.tsx` 152–171), so both doors land in the same place. The e2e covers both. |
| D04 | Hero derivatives | dependency, produced in increment 2 | §4 sizes. |
| D05 | Messages split | **adopted**: at ≥ 1024 `/messages/:id` renders inside `Layout` with the list beside it. Below 1024 it stays full-screen without the bar | No new route; the URL stays the thread's address. |
| D06 | `/settings` at ≥ 1024 | **adopted**: the rail plus the first section in place, with no redirect | Back never loops. |
| D07 | Draft and an empty Reçues | **adopted**: the default tab is kept, and the empty Reçues names the draft and links to Envoyées | |
| D09 | Clarification and Messages | **not merged** | Merging would be a product change. |
| D10 | Discovery selection and list scroll | **sessionStorage**, keyed by the criteria address and validated on read | View state only; no history entries. |
| D11 | Cluster stack | **spike on MapLibre** in increment 3 (`getClusterLeaves` + DOM cartouches). Fallback: zoom to the leaf level, with the list as the member index | Recorded as a result, not assumed. |
| D12 | Profile with no service in the address | **no single price** until a service is chosen | |
| D13 | CTA | **« Demander une garde »** (`profile.cta`) in the panel, the bar and the request | It does not suggest the request is already sent. |
| D14 | Message step in the request | **not adopted** | The app sends no free message with a request. |
| D15 | Declared rate in a proposal | **not shown** | `publications.ts` has no such rule. |
| D16 | Admin suspend | **quiet row action** that opens the dialog; the filled terracotta commit is inside the dialog | |
| D17 | Version and build | `APP_VERSION` = **"1.5"**, the milestone this build implements. The build identifier is injected at build time through `vite.config.ts` `define` (`__ETHALA_BUILD__`: UTC date + short commit, or `dev`). The code reads it with a `typeof` guard | No dependency; a hand-edited constant caused OWN-018. |
| D18 | Locales | Every new string goes in fr, en and ar, gated by `check:locales`. The composed Arabic and English strings are listed for translator review in the final report | No translator is available in this session. This is an evidence gap, stated, not a pass. |

Trust-copy defects fixed in the increment that touches their screen: OTP « Code envoyé » (OWN-003, inc. 2);
the experience intro « Laissez vide » (SIT-013, inc. 4); French `criticalCount_many` (inc. 5); privacy « aucun
service tiers » (OWN-017, inc. 6). Before the OWN-017 wording ships, the browser network trace must be taken
in Playwright with real request logging (hosts requested from `/search` with the map shown). Claims marked
« to verify » in the prototype ship only once checked.

## 7. Increments (Phase 09)
Each increment edits `src/` only within its scope, keeps every product rule in `CLAUDE.md`, and closes with
the §8 gates. Missing evidence is reported as NOT TESTED.

| # | Scope | IDs | Exit |
|---|---|---|---|
| 1 | Tokens (§2), type keys, colour aliases, focus offset, `ease-draw`; `Rail`/`Knot`, `Tick`, `FoodIcon`, pill `ending` variant; the size audit of `text-[…]` call sites; `FlowScreen` keeps its props (variants only where a screen needs them); bars stay as built (`workspace-nav.ts`) and take the restyle | ADM-R11, OWN-002, SIT-002, OWN-015, ADM-R12 | Grounds and RTL captured; existing lots green. |
| 2 | `/welcome` hero + chapters + `Thread`; `/start` fallback from the same chapters; `next` carry (D01–D03); hero derivatives; OTP copy | OWN-001, OWN-003 | `lot02`, `lot16` updated; new `next`-carry and OTP negative checks. |
| 3 | Discovery (cartouches, food, sync, selection restore, D10, D11 spike), profile panel (D12, D13), request summary, Demandes draft (D07), species picker, Need forms | OWN-004 to OWN-013 | `lot01`, `lot03`, `lot06`, `lot16`, `lot17`, `lot18` updated; new real-MapLibre sync check. |
| 4 | SIT-013 copy first; sitter entrance; hub rail; assessment shell; documents; submit; area; animals picker; feed; state variants | SIT-001, SIT-003 to SIT-014 | `lot05`, `lot19`, `lot20` updated. |
| 5 | Admin shell (phone nav row with exit), overview, list without score, dossier index and rail, decision dialogs, suspend (D16), specimens | ADM-R01 to ADM-R10 | `lot19`, `lot20:157` updated deliberately. |
| 6 | Messages split (D05), settings rail (D06), privacy and licences after the trace, version and build (D17), translator list (D18) | OWN-014, OWN-016, OWN-017, OWN-018 | `lot13`, `lot16` updated; new copy assertions. |

## 8. Test plan
- **Gates, per increment:** `npm run typecheck` (never bare `tsc`), `lint`, `check:locales`, `test:unit`,
  `build`, the affected e2e lots against `npx vite --host 127.0.0.1 --port 8080 --strictPort`, and
  `node e2e/audit-layout.mjs` on the touched screens. Full `test:e2e` and the full layout sweep run at the
  end (Phase 11).
- **e2e lots to annotate « Updated in ETHALA 1.5 »**, never deleting an assertion's intent: `lot02-welcome`
  (language control, hero, chapters), `lot11`, `lot15`, `lot16` (OTP negative half), `lot21` (entry);
  `lot17` and `lot18` (map cartouches replace the preview card); `lot20:157` (score leaves the list);
  `capture.mjs`.
- **New checks:** `next` carried through every register step for both arrows, with and without an existing
  account; the thread is `aria-hidden`, never above copy, drawn at rest under reduced motion; cartouche ↔ row
  selection both ways, and restored after the profile and Back; no `transform` ancestor under a pinned bar;
  the OTP screen never says a code was sent; no « 1.0 » in Settings, with a build row present.
- **Unit (TDD for logic):** the three-state food read; the selection-storage parser (rejects foreign
  shapes); the entry destination for an arrow (account or none).
- **Captures:** 320, 390, 768, 1280, 1440 in fr, en and ar, with reduced motion where motion is touched.
  DPR 1 for checks and DPR 2 for user-facing sheets.
- **Not testable here, reported as such:** Safari/WebKit, Firefox, real touch, screen readers, live tiles
  (proxy), and translator review.
