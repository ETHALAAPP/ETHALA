# ETHALA 1.5 — Master execution status (checkpoint)

Resumable checkpoint for `docs/ETHALA-1.5-MASTER-DESIGN-PROMPT.md`. Update after each milestone; resume from here, never replay.

| Field | Value |
|---|---|
| Current phase | **Phase 12 in progress** (Phases 09–11 done, see the sections at the end). Earlier: **Phase 07 done** (`UX-ARCHITECTURE.md`, `REQUIREMENTS-TRACE.md`: 44 IDs traced, 0 verified in the app). **Phase 08 done** (`IMPLEMENTATION-CONTRACT.md` §1–8, decisions D01–D18 taken). **Phase 09 in progress**: increments 1 to 6 done (see « Phase 09 — production » below); next: full e2e run, then Phase 10 reviews. |
| Branch / base | `ETHALA-1.5` @ `78d807bf56f80ade096aa640e6fdd460e4cd0f71`, clean tree at start, in sync with `origin/ETHALA-1.5` |
| Session | Claude Code cloud session (model read from `get_session`: session_context and last_served_model), effort `xhigh`, permission mode auto |
| Approvals | Phase 01 preflight approved (2026-12-10). **Gate A approved 2026-12-11: « Le Fil »**. **Gate B approved with conditions 2026-12-11** (see `GATE-B.md` §9): no `src/` edit until the refinements are proven in prototypes. |
| Commit policy | **User, 2026-12-10: no commit or push until the whole Master Design Plan is completed and the user explicitly approves the final result.** All progress stays local; do not ask again; the stop hook's commit reminder is overridden by this instruction. |
| Next action | **Phase 12 done; commit and push to `ETHALA-1.5` explicitly authorized by the user on 2026-12-15.** Still open: the user's decision on the two Gate B deviations (`FINAL-REPORT-1.5.md` §7.1). |

## Phase 01 — preflight results (2026-12-10)

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Repository, branch, git status | PASS | HEAD above; `git status --porcelain` empty before this phase |
| 1 | 12 project agents discoverable | PASS (listing) | All 12 appear in the session's agent-type listing: code-reviewer (file `code-reviewer-nidz.md`), ethala-creative-director, -visual-identity-designer, -web-ux-architect, -motion-designer, -web-qa-auditor, nidz-color-guardian, impeccable-asset-producer, -finish-reviewer, -motion-reviewer, -documenter, -manual-edit-applier |
| 1 | Agent invocation | PASS (1 of 12 invoked) | `nidz-color-guardian` invoked read-only: `--primary` = #0B4B46, `--brand` = #A84F32 in `src/index.css`, white on primary ≈ 9.95:1. The other 11: listed but NOT TESTED by invocation (deliberately, to save tokens; first real use is in their phase) |
| 1 | 18 project skills discoverable | PASS (listing) | All 18 in `.claude/skills/` appear in the session's Skill listing |
| 1 | Skill invocation | PASS (2 of 18) | `impeccable` and `emil-design-eng` invoked (mandatory startup). The other 16: listed, NOT TESTED by invocation |
| 1 | Model / effort | PASS | `get_session` read (model and effort), effort xhigh |
| 2 | Node / npm / Python | PASS | Node v22.23.5, npm 10.9.9, Python 3.13.18, ffmpeg 6.1.1 |
| 2 | Project dependencies | **BLOCKED** | `node_modules/` absent (fresh clone). `package-lock.json` present; npm registry reachable (`npm view vite version` → 8.4.2). Not installed, per preflight rules |
| 2 | Playwright + browser engine | PASS | Global Playwright 1.63.0 via CommonJS `require('playwright')` (ESM `import` does not resolve it); Chromium 158.0.8127.88 headless |
| 2 | e2e harness / `npm run` gates | BLOCKED (dependency) | `e2e/` (lots 01–21, `audit-layout.mjs`, `run-all.mjs`) present; needs `node_modules` and a dev server |
| 3 | WebSearch | PASS (text only) | One query returned results (Linear design refresh). Snippets are not visual inspection |
| 3 | WebFetch | **BLOCKED** | `linear.app` → `ENOTFOUND` (environment network policy) |
| 3 | Real browser on public references | **BLOCKED** | Playwright `https://linear.app/` → `ERR_TUNNEL_CONNECTION_FAILED`; proxy: host not allowed. Environment `Default` is "limited" with an empty allowed-host list (package managers + MCP only) |
| 3 | Isolated prototype write | PASS | `docs/design-studio/prototypes/preflight-01/` (render-check page only) |
| 3 | Screenshot capture + image viewing | PASS | `prototypes/preflight-01/captures/static-desktop-1440.png`, `static-mobile-390.png`, opened and inspected (existing welcome art, FR + AR RTL line, teal pill) |
| 3 | Motion / trace capture | PASS | `captures/motion-desktop-1440.webm` (Playwright video), `captures/trace-desktop.zip`; `reducedMotion: 'reduce'` switches the test animation to `fade`. `impeccable motion-capture` available. Video proves recording, not frame pacing |
| 4 | Impeccable context loader | PASS | `impeccable context` loads PRODUCT.md, DESIGN.md, surface brief. Its update/telemetry host `impeccable.style` is blocked (harmless) |
| 4 | Impeccable detector | PASS | `impeccable detect --json` runs locally; hook state "enabled" in config, but no settings wiring this session → manual detector run required |
| 4 | Impeccable decision page | DEGRADED | `serve-question`: "no browser here (remote)". Native fallback = the structured question tool; visual options must reach the user as sent files or a published page |
| 4 | Image generation | **BLOCKED** | No harness-native image tool. API fallback: `impeccable generate-image` → `OPENAI_API_KEY is not set` (key not read). Third-party MCP image tools exist (Figma, Canva, vidIQ) but are external services, possibly paid: not used, NOT TESTED, would need explicit authorization |
| 4 | Impeccable native state | NOTE | No `.impeccable/build` or `/mocks`; no `buildPath` recorded. The only surface brief and its direction contract date from Nidz 1.4 (mist ground, teal #0F766E) and are stale against ETHALA 1.0 anchors. Reported, not repaired |
| 5 | Local app + desktop/mobile capture | **BLOCKED** (dependency) | Same cause as dependencies. Static render check done instead (row above) |
| — | Prior ETHALA-1.5 audit | GAP | No `ETHALA-1.5-AUDIT` file in `docs/`. Phase 02 uses requirements + tests + focused reproduction |
| — | Legacy archives exposure | RISK | `docs/design-studio/legacy-screenshots/` holds three ZIPs (28 MB) which briefs say contain private contact/identity/quiz material; `ETHALAAPP/ETHALA` is **public**. Owner-led remediation recommended (move out of the repo, purge history, rotate anything real). Nothing deleted or rewritten here |

Detector note for later phases: `impeccable detect` flags the owner ground #F5E7D6 as a "cream palette" anti-pattern. The warm owner ground is a pinned brand foundation (master prompt §2), so the brief wins; recorded, not acted on.

## Minimal remediation proposed (awaiting user)

1. **Dependencies:** `npm ci` in the repo (lockfile, public registry, no new dependency). Unblocks the local app, `impeccable shot`, every `npm run` gate and the e2e baseline.
2. **Reference access (Phase 02):** allow the reference hosts in the environment's network settings (Allowed domains), or accept a degraded Phase 02 (text-only WebSearch, observations marked text-only).
3. **Image generation (Phase 03/05):** without an authorized generator, the native path is **code-led**: HTML/CSS/SVG concept prototypes with existing ETHALA art, captured in a real browser. Comp-led requires an authorized image tool (e.g. an `OPENAI_API_KEY` network secret, or explicit approval of a third-party MCP generator and its cost).

## Readiness scorecard (0–4, preparation vs proven capability)

| Axis | Score | Basis |
|---|---|---|
| 1 Agency organization | 3 | 12 agents listed, 1 invoked successfully |
| 2 Skills and tools | 2 | 18 skills listed, 2 invoked; image generation and external browsing blocked |
| 3 ETHALA illustrations | 3 | 21 masters in `design/asset-library/`, runtime art renders in browser; not all opened yet |
| 4 UX redesign requirements | 3 | 44 IDs reconciled with the branch (source); 12 need browser repro |
| 5 Legacy references | 2 | Archives present; public-repo exposure open |
| 6 Visual identity | 2 | Anchors verified in CSS; no identity system for 1.5 yet |
| 7 Visual moodboard | 3 | 31 benchmarks with evidence status, 12 principles; gaps (bot-blocked sites) listed |
| 8 Final creative direction | 3 | « Le Fil » chosen by the user at Gate A; direction contract written (6 blocks, seed reference); Gate B pending |
| 9 Motion design | 1 | Capture tooling proven; no motion designed |
| 10 Real Claude capabilities | 3 | Model/effort, browser, screenshots, video, trace verified; gaps listed |
| 11 Design prototypes | 3 | Three directions × 3 screens, 1440/390, FR + AR, reduced motion, browser-captured |

## Phase 01 remediations — user decisions (2026-12-10)

| Item | Decision / outcome |
|---|---|
| Dependencies | `npm ci` run: 712 packages, exit 0. Dev server `npx vite --host 127.0.0.1 --port 8080` |
| Build path | **Code-led**: interactive HTML/CSS/SVG prototypes with existing ETHALA illustrations; no image generation. Recorded in `.impeccable/config.json` (`buildPath: "code"`) and the surface brief |
| Impeccable context | Surface brief `.impeccable/surfaces/src-pages-index-tsx.md` rewritten for ETHALA 1.5 (modes, pinned anchors, Gate A pending, 1.4 contract retired). DESIGN.md: 3 real contradictions fixed (`src/pages/sitter/apply/`, `ethala-icons.ts`, `primary-on-deep` #D1E5DF). Remaining doctor findings: colour drift and font "dead path" are false positives (HSL vs hex; npm package); `design-sidecar-stale` (mtime), `design-md-sprawl` (compaction needs user agreement) and `hook-not-installed` (install before Phase 09 edits) left open |
| Network | Personal environment **ETHALA design research** (`env_01ErgLuMENgvhs5A4WF72UQv`) created by user approval, this session moved to it (network only): 20 exact reference hosts + package managers + MCP. Sub-resource CDNs still refused (e.g. `static.linear.app`); evidence-based follow-up pending |

## Phase 02 — research and baseline (2026-12-10/11)

| Deliverable | Status | Evidence |
|---|---|---|
| Reference captures, 31 entries | PASS with gaps | Two Playwright passes (local scratchpad only, third-party rights); Behance 403 and Awwwards 502 to automated browsers; Lusion and Immersive Garden showed preloaders (user-linked stills used) |
| BENCHMARKS.md, MOODBOARD.md | PASS | `docs/design-studio/BENCHMARKS.md` (31 rows with evidence status), `MOODBOARD.md` (12 principles), from ethala-creative-director |
| Route inventory, 44-ID matrix | PASS (source-only) | `docs/design-studio/baseline/ROUTE-INVENTORY.md`, `REQUIREMENTS-MATRIX.md` (12 not met, 17 partial, 3 likely met, 12 need browser repro) |
| QA baseline (captures, repro, layout sweep, perf) | PASS with gaps | `docs/design-studio/baseline/QA-BASELINE.md`, 287 captures (Chromium 158, fr+ar). Observed bug: map↔list selection not kept (OWN-008/009). OK: cluster keyboard expand, map-failure fallback, scroll restore on Back, admin reason required (3-char minimum unstated). Layout: no overflow; 1 overlap (ID specimen « Expire le… » under the stamp). Perf (390×844 preview, cold): /welcome LCP 172–192 ms (1x), ≈525 ms (4x CPU); explore 256–304 / 740–840 ms; CLS 0; entry chunk 985 kB (gzip 340), map chunk 1 110 kB (gzip 309). NOT TESTED: real tiles, touch, reduced motion, en, Firefox/WebKit, Lighthouse (not installed) |
| Copy contradictions found | OBSERVED (source) | OTP label « Code envoyé au… » beside « aucun SMS envoyé »; fr privacy copy « aucun service tiers » vs OpenFreeMap tiles; settings « ETHALA 1.0 »; Arabic sitter term inconsistent (حاضن vs حارس حيوانات) |

## Phase 03 — direction round (complete, 2026-12-11)

- Native roll: `concept-seed --scope direction --mode persuade --candidate-count 7`, source api, **seed:44d7814e9fd7a71b**, assigned index 5. (An accidental degraded `--help` roll earlier is void.)
- Grounded list, ordered by resonance (parent): 1 Le Fil (thread of care) · 2 Carnet (care notebook) · 3 Patio (wast ed-dar) · 4 Tassili (rock art) · 5 Atelier (felt figures on a stage) · 6 Trousseau (keys left with a neighbour) · 7 Timbre (fauna stamps).
- Assigned: **Atelier**. Pick card: **Le Fil** (the parent's top candidate, also the creative director's recommendation).
- Challengers (fused and weighed on audience identification and product clarity):
  - boarding pass: declined on product truth (a pass implies a booking); kept « a change stays marked until seen ».
  - otome choice frame: declined (a timer pressures anxious owners); kept « a choice visibly closes its alternatives ».
  - sneaker box stacks: declined; kept « one label grid rules every row ».
  - daylight section: **competitive**, a full alternate as « La maison en coupe » (holds audience identification, loses product clarity).
  - cracktro queue: declined; kept « rank is depth ».
  - night instruments: declined; kept « deviation before alarm ».
- Code-led sketches: `docs/design-studio/prototypes/p03-directions/{atelier,le-fil,maison-en-coupe}/` (shared fixtures and brief in the same folder); native sketches `.impeccable/mocks/decision/<card>.html`.
- Gate A is presented through the structured question tool, because the decision page cannot be served remotely.
- Review (parent, 2026-12-11): all 12 key captures opened. Fixed: « 12 questions » → « 10 questions, en une seule fois » (all three workspaces recaptured); Maison en coupe prices « DZD » → « DA » to match `formatDZD` fr (recaptured). Le Fil RTL entry: thread mirrored correctly; art not mirrored (by design).
- **Gate A outcome (2026-12-11): the user chose « Le Fil » (Impeccable's pick).** Telemetry: `concept-seed --from … --kind pick` → « choice recorded ». Direction contract written to `.impeccable/surfaces/src-pages-index-tsx.md` and verified (THESIS, OWN-WORLD, STORY, FIRST VIEWPORT, FORM with seed:44d7814e9fd7a71b, FINISH). Logged in `DESIGN-DECISIONS.md`.

## Phase 04 — Brand Identity Lab (2026-12-11)

| Deliverable | Status | Evidence |
|---|---|---|
| Guardian ruling on « Le Fil » colours | PASS | `prototypes/brand-identity-lab/GUARDIAN-RULING.md` (thread, rail, tick accepted with conditions; locked = neutral `#5F6E69`; admin = paper) |
| Lab page, 14 dimensions | PASS with gaps | `brand-identity-lab/index.html` captured 1440/390 (`captures/`, no console errors, no horizontal overflow). Parent fixes: surface-class wording, paper swatch edge. Capture artifact fixed (images decoded before element screenshots) |
| BRAND-BOOK.md, DESIGN-SYSTEM-CONTRACT.md, README.md | PASS (proposed) | All rules PROPOSED except anchors + direction. Parent measurements appended: `#5F6E69` 4.41–5.36 (stroke OK, not text on owner bg); initials 4.63; `--border-strong` paper `#B9B3A8` 1.72–2.08 → hairline only; `--input-edge` proposed per space ≥ 3.32 |
| Open for Gate B | — | entry art (journeys/* vs welcome-*); /start before or after account opening; tracking as a second rail use; composed AR/EN strings need review |

## Phase 05 — composition proof (2026-12-11, complete)

| Folder | Screens | Evidence |
|---|---|---|
| `p05-composition/owner/` | discovery v2 (shared selection, cluster member list, map failure, restore), profile, request wizard | 37 captures, 26/26 interaction checks, 0 overflow incl. 320 px, 313 app strings verified |
| `p05-composition/shared-spaces/` | requests + tracking rail, messages (clarification thread), settings | 29 captures, 42/42 checks, 0 overflow, 248 app keys extracted |
| `p05-composition/sitter-admin/` | assessment (lock dialog), sitter feed (proposal sheet, Obsolète), admin overview/list/dossier/decisions | 42 captures, 0 overflow incl. 320 px |
- Parent review of key captures: coherent; minor cross-folder differences (« Espace actif » label in the header) to reconcile in Phase 08. App copy and behaviour defects consolidated in `GATE-B.md` §7.
- Builders were interrupted twice by the account usage limit (reset 11:20 and 16:20 UTC) and resumed from saved work.

## Gate B — dossier

`docs/design-studio/GATE-B.md` (system, layouts, motion, feasibility, decisions, questions). Guardian re-review on captures requested.

## Phase 06 — Motion Lab (2026-12-11)

| Item | Status | Evidence |
|---|---|---|
| Lab + spec + README | PASS (proposed) | `motion-lab/index.html`, `MOTION-SPEC.md`, `README.md` (signature « Passer le fil » + (a)–(g)) |
| QA capture (ethala-web-qa-auditor) | 48 PASS / 2 FAIL / 3 NOT TESTED | `motion-lab/captures/QA-MOTION.md`; signature 102–103 frames in 1.7 s, rAF Δ ≤ 16.8 ms, no long task during the draw (12 runs incl. 4× CPU at 390); reduced-motion first = final frame (0 px, 6 pairs) |
| Motion review (impeccable-motion-reviewer) | fix → fixed | D1 (below-fold signature never drew) fixed: deferred start on first intersection; evidence `captures/d1-recapture/d1-results.json` + 2 videos (ready 1 → stays 1 → 1→0 in ≈ 1.2 s after scroll → finish on leave → no replay). Spec updated. Spinner `animation: none` under reduced motion. Map error `role="status"` |
| Open for Phase 08 | MEDIUM | App `Segmented.tsx:104` animates `width` (unequal segments): trace at 4× CPU or switch to transform-only capsule before shipping. NOT TESTED: Firefox/WebKit, real touch, screen readers, GPU/paint cost, RTL arrow direction |


## Phase 09 — production (in progress, nothing committed)

| Increment | Status | Evidence |
|---|---|---|
| 1 — tokens and primitives | done | Type keys, colour aliases, `ease-draw`, `Rail`/`Knot`, `Tick`, `FoodIcon`, pill `ending` variant; existing lots green |
| 2 — `/welcome` hero, chapters, thread, `next` carry, OTP copy | done | `lot02`, `lot16` updated; full `test:e2e` 20/20 files after the increment |
| 3a — owner discovery (Gate B Q1) | done | See below |
| 3b–d — profile panel (D12/D13), request summary, Demandes draft (D07), species picker, Need forms | done | See below |
| 4 — sitter space (SIT-001, 003–013; SIT-014 partly) | done, one item deferred | See below |
| 5 — admin demo (ADM-R01 to ADM-R10) | done | See below |
| 6 — cross-role (D05, D06, D17; OWN-014, 016, 017, 018) | done — full `test:e2e` 21/21 files (run 6 found one lot09 regression, fixed in Phase 11) | See below |

### Increment 3a — owner discovery (2026-12-12)

- **One discovery, two views.** At ≥ 1024 px the list (5 columns) and the map (7 columns, sticky under the
  explore bar) show together with no toggle; below 1024 the toggle switches them and the map is kept, hidden,
  when the list shows. The map carries only cartouches (avatar, name, commune, rate when a service is chosen,
  food icon); details live in the list rows (`ExploreRow`). Hover (mouse only) and focus mark the twin;
  selection is shared both ways, the list row carries the terracotta tick on wide screens, a map pick
  scrolls the row clear of the sticky bar, a background tap clears. Phone: a strip under the map names the
  selection with « Voir le profil » and « Voir dans la liste ». Legend under the map: privacy note and food
  key; a skip link passes the map.
- **Deviation from the p05 prototype, recorded:** one page scroller with a sticky map column, instead of a
  scrolling list column inside a fixed frame. Reason: no nested scroll trap, keyboard and Back keep the
  page's own scroll, `Layout`'s restore keeps working.
- **D10 implemented:** selection and scroll in `sessionStorage` keyed by path + criteria + area
  (`explore-view.ts`, unit-tested parser); restored only on a POP (Back), never in the URL; a criteria change
  drops a selection that left the results.
- **D11 spike result:** MapLibre `clusterRadius`/`getClusterLeaves` cannot separate wide cartouches nor
  fixtures sharing one administrative point (all Alger fixtures sit on the wilaya point). Replaced by a
  screen-space greedy placement (`cartouche-layout.ts`, unit-tested): members are known synchronously,
  overlapping cartouches become one group button that opens in place as a stack (Escape and a background tap
  close it). maxZoom stays 8 (higher zoom would suggest a precision the data does not have).
- **Bug found and fixed (pre-existing):** `Layout`'s reset effect also fired when a same-path `replace`
  followed a POP, jumping to top and stealing focus (`Layout.tsx`, `shownPath` ref).
- **Removed:** `SitterCard.tsx` (no importer left); `ZonePreview` extracted for the sitter feed, which still
  uses pins until increment 4.
- **Gates:** typecheck PASS; lint 0 errors (7 pre-existing warnings); check:locales OK; test:unit 296/296;
  e2e `lot03` 38/38, `lot04` 31/31, `lot15` 54/54, `lot17` 133/133, `lot18` 8/8, `lot21` 21/21, new
  `lot22-ethala-15` 36/36 (wide sync, D10 restore, phone strip, Arabic RTL); `audit-layout` home-explore,
  map-owner, search, search-empty: 84 renders, 0 problems. Captures reviewed at 320–1440 in fr and ar.
- **NOT TESTED:** `openfreemap-smoke` (live tiles refused by this session's network proxy; no network change
  made); WebKit, Firefox, real touch, screen readers.
- **Known, accepted:** at scroll 0 on a wide screen the sticky map column ends about 70 px below the fold
  (the heading's height); it fits once the page scrolls.

### Increment 3b–d — owner journey after discovery (2026-12-12)

- **Profile panel (OWN-011/012, D12, D13).** From 1024 px the public profile and a sticky « Votre demande »
  panel (`components/sitter/profile/RequestPanel.tsx`) sit side by side; the panel replaces the pinned bar
  there (`has-pinned-action-sm` now keyed below 1024). It restates the animal, the service, the dates and the
  zone from the address, the rate of the chosen service with its unit, « Modifier ma recherche », the one
  teal action « Demander une garde » and « Poser une question ». **D12:** with no service in the address, or
  one the sitter does not offer, no single price is quoted anywhere (panel: « À choisir » + a line saying the
  service is chosen at the next step; phone bar: no price); the « à partir de » budget comparison is kept
  for the mismatch list only.
- **Request summary.** `FlowScreen` takes an optional `aside`: at ≥ 1024 the request's steps
  (`components/request/RequestSteps.tsx`, drawn with the request-tracking `Rail`: service and dates, animal,
  review and send, each with its state in words and « Modifier ») stand beside a 640 px stage, and the
  action row sits after the summary inside the stage. Below 1024 nothing changes (capsule + pinned bar).
  Used by `/owner/request/:id` and `/when`. No new route (UX architecture; D14 not adopted).
- **Demandes draft (OWN-013, D07).** Drafts show only under Envoyées, dashed and neutral; the default tab is
  kept, and an empty Reçues names the first draft and offers « Voir mes brouillons ». The draft body no
  longer repeats « non envoyé » (« Prochaine étape : relire et envoyer »). `useDrafts` in its own module.
- **Species picker (OWN-004).** Selected = ink outline + `aria-pressed` + the word « Choisi » with its check;
  the 1.0 blur and dimming of the other cards is removed (it made every alternative look unavailable).
  Four cards to a row from 640 px (the pet step uses the wide column); arrow keys follow the drawn columns.
- **Forms (OWN-005/006).** Defect found and fixed: an end date before the start was carried into the
  request address, the summary sent the owner back to an empty step with no message. Now `DateRangeField`
  reports it on the end field (`aria-invalid`, `aria-describedby`), the request and need steps refuse it and
  focus the end field, nothing is carried on. The location and care steps say « Rien n'est publié sans votre
  confirmation. » next to their actions; the three-way choice on the location step is a 1.4 product rule
  (lot21) and is kept.
- **Consistency.** One monogram rule (`initialsOf`, two letters) for the profile, tracking, Messages, the
  thread header and the post detail, as in the Explorer and the cartouches.
- **Found by the gates and fixed:** the Explorer row's name button was a 22 px target (now 44 px with
  negative margins); the map skip link was 40 px once focused (now 44 px; lot09 ignores 1 × 1 px visually
  hidden links, lot22 measures it focused).
- **Tests:** lot22 grows to 61 checks (profile panel wide/phone, C05 transform ancestors, request steps,
  inverted dates, publish note); lot01, lot14, lot16 updated with « Updated in ETHALA 1.5 » notes (the
  blur check retired with its reason). Per-lot results and the full-suite result are in the gate line below.

### Increment 4 — sitter space (2026-12-15)

Defects found in the running app and fixed (each now has a lot22 check):

- **SIT-013 (P1).** The experience step said « Laissez vide ce dont vous n'êtes pas sûr », and each required
  question offered a « Ne pas répondre » chip, while the save refused any unanswered question. The intro now
  asks for yes, no or never encountered (« jamais rencontré » is named as the honest answer); required
  questions offer those three answers only; a refused save marks every unanswered question and focuses the
  first one. The optional « bénévolat » question keeps its « Ne pas répondre ».
- **SIT-005.** The French locked title « Évaluation validée » reads as « passed ». Now « Évaluation terminée »,
  and the locked text says there is no score. The locked screen names the next step (« Étape suivante :
  Identité ») and its action goes there.
- **SIT-004.** « Modifier » in the review led on to the next question instead of back to the review. A
  question opened from the review now returns to it (« Revenir à la relecture ») with focus on that row. The
  second click of a double click on « Valider mes réponses » no longer also confirms the lock (`event.detail`,
  no timer).
- **SIT-003.** « Continuer » was `disabled` with no reason; now reachable (`aria-disabled`) with « Choisissez
  une réponse pour continuer. » beside it, announced when pressed.
- **SIT-006.** « Enregistrer » on the documents step was `disabled` and « Encore à fournir » sat under the
  pinned bar. The action is now reachable, the missing list sits beside it, and a press focuses the first
  missing slot. Every slot says « Manquant » or « Choisi »; a chosen specimen is drawn with the ink outline
  (Le Fil), not the action colour. No file input (checked).
- **SIT-007 (P1 v).** « Vos informations » came after the commitment « J'ai lu comment mes informations sont
  utilisées » and below the send. It now comes first; a refused send focuses the first unticked commitment or
  the missing list; a double activation sends one application (checked on the stored history).
- **SIT-008/009.** The hub's steps were `<details>` folds that closed again whenever the sitter came back from
  a screen. Each list is now a rail (knot, step words, « Fait : n sur N », every screen listed with its state
  in words and a tick); coming back from a screen focuses the row it was opened from (view state in
  `sessionStorage`, read once). On phones the state word goes under the label (a 320 px overflow found by the
  sweep). **Deviation from the trace:** SIT-008 asked for publication knots locked during review; ETHALA 1.4
  lets the sitter complete them while the application is reviewed (lot21) and only activation waits for
  approval, so they stay open, and in the pending state they still precede the status (the 1.4 rule).
- **SIT-001.** `/sitter/start` now shows the sitter journey art and the real path on a rail (application,
  the team's review with no promised timeframe, the profile, an activation only the sitter decides). The
  intro no longer promises requests; the action says « Commencer ma candidature », which is what it opens.

Already met, verified rather than changed: SIT-010 (inline errors with focus, `MIN_AGE`, phone « non vérifié »),
SIT-011 (shared `LocationFields`, commune optional; lot12, lot18), SIT-012 (empty selection refused with focus;
the picker from 3b–d). SIT-014: hub states draft, submitted, correction, approved, active, rejected and
suspended rendered at 390 and 1440 with only their own actions; the sitter sweep (483 renders) left no layout
problem after the fix, only the feed's intended two-line clamps.

**Deferred:** the sitter feed's persistent list-and-detail pane at ≥ 1024 (UX-ARCHITECTURE §6.2). The post
detail is its own route carrying the proposal sheet; a pane needs those routes restructured. The feed keeps
its two-column list; recorded for the final report, not claimed.

Tests: lot22 grows to 84 checks (section 8); lot05, lot11, lot12, lot17 and lot21 carry « Updated in ETHALA
1.5 » notes (the hub has no fold to open; the visible « Request care » link; the start action's new name).
Gates: typecheck PASS, lint 0 errors (7 pre-existing warnings), check:locales OK, test:unit 296/296, build
PASS. Full e2e run (`npm run -s test:e2e`, 2026-12-15): lots 01–18, 21 and 22 passed (lot22 84/84, lot17
133/133). lot19 and lot20 ran while the increment 5 admin edits were being written into the served source and
failed on admin steps only (the list score, the new confirmation dialog); both had passed after increment 4
(68/68, 44/44) and are re-run with increment 5, where their admin steps are updated deliberately.

### Increment 5 — admin demo (2026-12-15)

Defects found in the app and fixed:

- **ADM-R01.** Below 1024 px the exit and the fictional identity were hidden, and the scrolling section row
  squeezed « Pet-sitters acceptés » into single letters (its items could shrink). The top line now keeps
  the name and « Quitter »; the row scrolls, keeps the current section in view and marks it with the ink
  outline and `aria-current` (teal stays for actions); « Candidatures » carries the number waiting. A
  screen-reader count escaping the scroll row caused a 41 px overflow at 320 px; contained.
- **ADM-R02.** Six identical tiles became the work to do (« À examiner », « En cours d'examen », oldest
  first, each row opening its dossier) set apart from a ledger of totals. « Pet-sitters acceptés » counted
  approved profiles but opened a page that also listed suspended ones; every count now opens a list of
  exactly that many rows (« approved » leaves out a suspended profile, which has its own filter; reported
  reviews open the « to handle » section).
- **ADM-R03 / R04.** The list showed « Évaluation 6/10 » scores. It is now a table with headers from
  1280 px and labelled cards below, with a qualitative summary (no critical mistake / n critical mistakes),
  the date sent, a clear action whenever a filter is set and the existing live count. In the dossier the
  critical mistakes come before « Résultat : n / 10 », under the no-pass-mark note. French
  `criticalCount_many` read « d'erreurs critiques »; fixed. `lot20:157` updated deliberately (C14).
- **ADM-R05.** A sticky section index (current section marked `aria-current`, focus moves to the chosen
  heading, smooth scroll only without reduced motion); the decision rail is sticky from 1024 px instead of
  1280 and sits before the history on a phone. Between 1024 and 1280 px the public preview's fact tiles
  drop to two columns (12 spills at 1024 px otherwise).
- **ADM-R06.** The specimen expiry ran under the « Spécimen fictif » stamp; it now sits in the header band,
  outside the blur. Each specimen is captioned « Spécimen fictif — aucun document réel » with the expiry
  in words. Birth and expiry dates were shown without their year; they now carry it (`formatFullDate`).
- **ADM-R07 / R08 (D16).** What each decision needs is listed before it is tried (checks n of N,
  assessment sent, justification ≥ 15, sections, reason ≥ `REASON_MIN`, now one exported constant used
  by the domain, the reducer and every form). A confirmation dialog (`AdminConfirm`) repeats the
  consequence and the reason before anything is written; its commit is guarded so a double click records
  one decision. Suspending and reinstating start from a quiet row action; the reason is asked in the
  dialog with its minimum and a counter; the terracotta commit is inside it. Names are kept out of dialog
  titles (« le profil de Amina » is not French) and shown under them.
- **ADM-R09.** Reported reviews split into « to handle » and « already decided »; the reason minimum is
  stated up front; the comment reads as a quotation.
- **ADM-R10.** Verified: a dossier address without a session goes to the sign-in with `next` and comes back
  to that dossier; a reload keeps it; « Quitter » ends the admin session only (the account stays signed in).

Tests: lot22 grows to 115 checks (section 9: phone row at 320/390, counts equal rows, table, combined
filters and clear, keyboard open, score order, specimen labels and stamp clearance, index and sticky rail,
prerequisites, a double confirmation recording one approval, reload, sign-in return, RTL index);
lot19 (71) and lot20 (45) carry « Updated in ETHALA 1.5 » notes for the confirmation step and the list.
Admin layout sweep: 147 renders, 0 problems (from 30 before the fixes). Gates: typecheck PASS, lint 0
errors (7 pre-existing warnings), check:locales OK, test:unit 296/296, build PASS. New Arabic strings for
the admin (dialog titles, prerequisites, totals) are composed, not translator-reviewed (D18).


### Increment 6 — cross-role (2026-12-15)

- **D17 / OWN-018.** `APP_VERSION` was a hand-edited « 1.0 » on a 1.5 build. It is now « 1.5 », and the
  build identifier is injected by `vite.config.ts` (`define: __ETHALA_BUILD__`): the UTC date and
  `git describe --always --dirty --abbrev=7`, or `dev` on the dev server. `APP_BUILD`
  (`src/data/app-info.ts`) reads it behind a `typeof` guard. The settings footer and « Informations
  légales » show the milestone and the build on separate rows. The value is wrapped in `<bdi dir="ltr">`.
  The problem report copied from Aide carries both. Verified in `dist/`: `2026-12-15 · 78d807b-dirty`
  (dirty because this work is uncommitted).
- **D06 / OWN-016.** `/settings` and `/settings/:section` are one route (`/settings/:section?`), so the
  rail stays mounted.
  - On a phone: the index, then a section as its own screen; Back returns to the index.
  - From 1024 px: the rail (ink outline + `aria-current`) beside the open section. `/settings` shows the
    first section the device may read in place, with no redirect. A choice replaces the entry, keeps focus
    on the rail and brings the section to its top. Back leaves Paramètres for where the person came from.
  - Headings follow the layout: section `h1` on a phone; `h1` « Paramètres », then the section's `h2`,
    then its blocks' `h3` beside the rail.
- **The shell.** `Layout` keyed every page on its path, so a rail choice remounted the page. It replayed the
  entrance and lost the focus.
  - The key is now the master–detail page on a wide screen (`splitPageKey`).
  - A navigation marked `inPlace` moves neither the scroll nor the focus.
- **D05 / OWN-014.** The conversation routes moved inside `Layout`.
  - Below 1024 px a conversation is still a screen of its own: the shell draws no header, footer or bar
    (`isConversationPath`).
  - From 1024 px the list and the conversation are side by side at the conversation's address. The pane
    has its own scroll, a composer in view without scrolling, and the Messages tab current. A row choice
    replaces the entry and keeps the focus.
  - On a phone, Back returns to the list with focus on the row the conversation was opened from.
  - After the first message the address settles from `/messages/to/…` to the conversation's own, with
    focus kept in the composer.
  - **Departure from the prototype:** `/messages` on a wide screen opens nothing by itself (« Choisissez
    une conversation »). Opening a conversation marks it read for that space, and that stays the person's
    choice.
- **OWN-017.** The browser network trace was taken first (Playwright request logging, live style, 8
  screens at 390 and 1440, including `/search` with the map).
  - Result: two hosts only, the app's own origin and `tiles.openfreemap.org` (the style request, from the
    three screens with a map).
  - That host is refused by this environment's proxy, so the tile, glyph and sprite requests that follow
    the style were **not observed**. They are stated from how a vector map works and from
    `docs/MAP-AND-LOCATION.md`.
  - « aucun service tiers » / « no third-party service » / « خدمة طرف ثالث » is gone from the privacy policy
    in fr/en/ar. In its place: what leaves the device (OpenFreeMap receives the IP address and the areas
    on screen), also as a row in Sécurité › Confidentialité and in the help answer « Où sont mes
    données ? ».
  - The location policy no longer says the device's position is never used. It says the position is read
    only on the person's own request, and its exact coordinates are never saved.
  - Licences add MapLibre GL JS (BSD-3-Clause, read from its package) and OpenStreetMap (ODbL 1.0), with a
    map credit line; the attribution stays on the map.
  - OpenMapTiles' licence and OpenFreeMap's terms were **not** listed: they could not be checked here.

Tests: lot22 grows by 31 checks (section 10: settings rail in place and focus, Back without a loop, phone
index and Back, version and build rows, licences, « what leaves your device », the policy in three
languages, Messages side by side, nothing opened by itself, focus after the first message, composer in view,
reload, row focus without a history entry, phone screen without the shell and Back to the row). lot13
(17), lot15 (54), lot16 (81), lot17 (133) pass unchanged. Layout sweep: settings 210 renders, messages and
thread 42 each, 0 problems; the one truncation is the list preview's deliberate two-line clamp. Gates:
typecheck PASS, lint 0 errors (7 pre-existing warnings), check:locales OK, test:unit 296/296, build PASS.
New fr/en/ar strings (build rows, privacy, pane prompt) are composed, not translator-reviewed (D18). French
« » and « : » use ordinary spaces like the rest of the file; the NBSP pass is Phase 12.

## Phase 10 — evidence and reviews (2026-12-15)

Evidence (gitignored, `.impeccable/review/`): stills `desktop.png`, `mobile.png`, `screens/*` (welcome
ar, explore split 1440/1024/hover, explore map 390, profile, sitter hub, Messages split, settings,
admin dossier); motion `motion/{normal,reduced}/<interaction>/` (report.json, frames, filmstrip).
The Impeccable `motion-capture` engine refused the thread (timer/IO-driven, retargeted: « new
animation started after capture readiness »), so a substitute Playwright recorder scrubbed
`document.getAnimations()`; every report states its limits. The map in the select captures is a
local mock style: OpenFreeMap is blocked in this environment.

Reviews: brand guardian — no blocker (teal count chips → ink; Rail without a forced-colours rule →
added); finish reviewer — `fix` (6 items); motion reviewer — `fix` (5 items); code reviewer — no
blocker, 1 major (Messages pane state leak) and 4 minor. Detector: 0 anti-patterns.

## Phase 11 — refinement rounds (2026-12-15, two rounds, closed)

Log: `.impeccable/review/round-1.md`. Fixed: chapter art occlusion; desktop Accueil current state
(the wordmark carries `aria-current` and the tint — UX-ARCHITECTURE keeps no Accueil tab on desktop);
map top aligned with the controls (one 12-column grid); nested cards (profile demo notice a tint,
rail current step without an edge); quiet language control (root cause: `cn()` did not know the
custom shadows — fixed with a unit test); `/welcome` journeys body; cartouche hover (secondary ground
+ ink edge); the load fall (160 ms WAAPI delay in the rise's frame, FALL_EASING, and a rebuild
retargets the running draw in place with `setKeyframes` instead of restarting it); Messages pane
`key`; thread rebuild target; phone conversation heading focus; cartouche absorb loop (`mate()` +
unit test); hover cleanup on unmount; Settings switch rows as whole-row labels (lot09). Verdicts:
finish `ship`, motion `ship`. Full e2e after round 1: 972/972 checks, 21 files.

## Phase 12 — final QA (2026-12-15)

- Forced colours (guardian condition 5): `.impeccable/review/qa/forced-*.png`. Playwright's
  full-page capture silently drops the forced-colours emulation (checked: body back to the cream
  ground), so those pages are stitched from viewport captures. Rail at 390 in fr and ar:
  `rail-390-{fr,ar}.png`, `forced-rail-390-ar.png`. The rail's `locked` state is defined but no
  screen produces it, so no « Verrouillé » capture exists.
- French typography: a no-break space before ; : ! ? and inside « » across `fr.json` (381
  spaces; the JSON rewrite reproduces the file's format byte for byte).
- Performance (production build, `vite preview`, Playwright CDP; no Lighthouse here): `/welcome`
  regressed against the baseline — each thread rebuild ran up to 1 200 `getPointAtLength` calls
  (~130 ms at CPU ×1). The marks are now computed from the path's own Béziers (`samplePath`, unit
  tests). Baseline method (390, CPU ×4): long tasks 2 243–3 078 ms → 463–707 ms (baseline
  211–230), LCP 1 080–2 156 → 724–844 ms (baseline 524); CPU ×1: 4 long tasks → 0–1. Desktop
  Explorer CLS 0.105 → 0: the footer was drawn under the loading state, then pushed out; it now
  waits for the screen's code (`RouteReady` in `Layout.tsx`). Throttled table (CPU ×4, 150 ms
  RTT, 1.6 Mb/s): `.impeccable/review/qa/perf.json`. The 1 MB entry chunk (gzip ≈ 346 kB,
  baseline 340 kB) dominates load on every route; not addressed (code splitting is a separate task).
- Detector: `detect src` 0 anti-patterns (6 advisories against the old DESIGN.md scale); rendered
  `/welcome`, `/register`, `/login`: no finding.
- OWN-007 built: `ExploreSheet` is a full-height panel at the inline end from 720 px (the left
  in Arabic), a bottom sheet below. Focus now returns to the chip that opened it (it fell to
  `<body>` at every width: the dialog is controlled, with no Radix trigger). lot22 §11.
- Test gaps closed: SIT-014 rejected state (lot22 §12, 320 and 1440), SIT-012 empty selection,
  keyboard toggle and last row at 390 (lot22 §13). Trace: 18 implemented, 20 implemented partly
  tested, 6 verified-existing; no unresolved row.
- Text zoom (root size) 130/150/200 % at 390 and 200 % at 1280, plus 1920, ten screens, fr and
  ar (`.impeccable/review/qa/zoom/`). Before: horizontal scroll from 130 % on three screens; at
  200 % eighteen screens, with Messages and Compte pushed out of the tab bar. Fixed at the source:
  rate line free to wrap (`ExploreRow`), space badge shrinks then keeps its pictogram
  (`SpaceBadge`), tab-bar labels end in « … » (`WorkspaceNav`), segmented rows scroll inside
  their capsule (`Segmented`), the header and entry bars are size containers whose wordmark
  gives way (`Header`, `Welcome`, `BrandMark`), the list/map toggle wraps (`ExploreBar`), long
  hub labels may break (`SitterProfileHome`). After: 0 problems at every level.
- Layout sweep (`audit-layout`, 1 890 renders, 320 → 1440, fr/en/ar): 48 overlaps, all at 768 on
  screens with a back control (the lockup and badge ran under the centred tabs — pre-existing,
  wider before the badge could shrink). Fixed: tabs centred in the remaining room between md and
  lg, true centre from lg. Re-run at 768/1024: 0 overlaps. The sweep's `map-location-picker`
  step had timed out since ETHALA 1.2 (the sitter area has no map choice); retargeted to the
  owner's need location: 21 renders, 0 problems. 140 truncations reported (non-blocking, by
  design: clamped descriptions and the « … » tab labels).
- Reviews of the Phase 12 diffs: code-reviewer, no blocker; its one warning (panel header's end
  padding overridden from 768 px) fixed, the container rules spaced for other engines. Not
  changed: when a sheet opens on load, or after the place sheet hands over to the map sheet,
  closing still leaves the focus on the page (as before).
- Build: entry chunk 1 000.37 kB, gzip 345.83 kB (baseline 340.19).
- Final e2e: 21/21 files, 992/992 checks (lots 01–15 in the full run; lots 16–22 rerun after the environment stopped the dev server during lot 17). One isolated failure in the full run, lot16 « GPS: no precise coordinates are stored », passed on rerun (81/81): treat as flaky. Final report: `FINAL-REPORT-1.5.md`. Phase 12 done; waiting for the user's release acceptance, then a separate commit/push authorization.
