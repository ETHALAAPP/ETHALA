# ETHALA 1.5 — Requirements matrix (baseline, P02-UX-INVENTORY)

Source: `docs/design-studio/redesign-requirements/{OWNER,SITTER,ADMIN}-REDESIGN-REQUIREMENTS.md` (18 + 14 + 12 = 44 IDs), checked against source on branch ETHALA-1.5.

**Browser verification is pending QA (P02-QA-BASELINE).** Statuses come from reading code, locale files and e2e greps only. None is a rendered result. No visual direction is proposed here (Phase 03).

Status key
- LIKELY MET: the behaviour exists in code and an e2e check asserts it.
- PARTIAL: some of it exists, or it exists but a part is missing or unproven.
- NOT MET: source shows the requirement is absent, or a contradiction is present.
- NEEDS BROWSER REPRO: not decidable from source (files not read, or purely visual).

Doc label: OBS = observation from captures; DES = design proposal; RISK = unverified risk or verify-first.
Workstreams (WS): T = tokens/primitives, E = public entry, W = wizard/form shell, N = navigation/workspace, D = owner discovery map/list, P = profile/request, S = sitter admission, A = admin, C = copy/i18n.
e2e column: lot file that touches the behaviour, found by grep only. `audit-layout` = `e2e/audit-layout.mjs` overflow sweep (not an assertion about the redesign). "none" = nothing found.

## Owner (18)

| ID | Pri | Expected behaviour (short) | Routes / files | Overlap | Status (code reading) | Label | e2e | WS |
|---|---|---|---|---|---|---|---|---|
| OWN-001 | P2 | Stronger welcome and role-choice composition using existing art; both account actions and language reachable | `/welcome`, `/start`; `onboarding/Welcome.tsx`, `Start.tsx` | SIT-001 (sitter entrance) | NEEDS BROWSER REPRO (files not read) | DES | lot02-welcome | E |
| OWN-002 | P2 | Shared responsive wizard: aligned back/progress, grouped fields, CTA never covers fields, drafts survive back | all FlowScreen routes; `shared/FlowScreen.tsx` (column 560/720, top-bar back, sticky bottom bar) | **Same item as SIT-002**; counted once | NOT MET (shell is one centred column with remote back and sticky bar) | OBS | audit-layout (overflow only) | W |
| OWN-003 | P1 | OTP heading, label and helper all say no SMS was sent, in fr/en/ar | `/register/code`; `locales/*.json` `register.code.label` | none | NOT MET: `label` reads "Code sent to {{phone}}" (en:1724, fr:1755, ar:1847) beside `demoTitle` "No SMS was sent" | OBS | lot16 asserts the "No SMS was sent" text only, not the absence of "Code sent" | C |
| OWN-004 | P2 | Species grid reflows on desktop and mobile; selected/unselected states; last row and action reachable; breed search | `/owner/need/pet`, `/breed`; `AnimalCategories`, `KindPicker`, `KindList`, `data/animal-catalogue.ts` | SIT-012 (same picker) | NEEDS BROWSER REPRO | DES | audit-layout | W, T |
| OWN-005 | P2 | Consistent field grouping, labels, errors; native date/month controls justified; age years/months/unknown | `/owner/need/about`, `/needs`; `AgeField`, `NativeSelect`, `PhotoField` | SIT-010 (form patterns) | NEEDS BROWSER REPRO | DES | lot08-forms | W |
| OWN-006 | P2 | Clear difference between locating, publishing and exploring; denied GPS, unknown date, back/cancel/resume | `/owner/need/location`, `/care`; `NeedLocation`, `NeedCare`; `Index` `careStart` (`intent=search\|publish`) | SIT-011 (location form) | NEEDS BROWSER REPRO (pages not read) | DES | lot16, lot18-location-privacy | W, N |
| OWN-007 | P2 | Desktop-appropriate dialog/panel for filters and location; focus trap and restore, Escape, visible apply/reset | `explore/ExploreSheet.tsx`, `LocationSheet`, `PointLocationSheet`; used by OwnerExplore and SitterFeed | Extends VIS-002 | NEEDS BROWSER REPRO (one shared sheet component for all) | DES | lot17, lot03 | D, T |
| OWN-008 | P2 (strategic) | Unified desktop search: persistent map plus independently scrolling list; shared criteria and selection; profile return restores state and scroll; WebGL failure keeps results | `/`, `/search`, `/sitter/feed`; `explore/OwnerExplore.tsx`, `ExploreMap`, `MapLibreMap` | = DISC-001 | NOT MET: `display` is a list/map toggle in the URL (map `hidden` when list); criteria and `area` are in the URL; the selected zone is component state, so it is lost on refresh or Back | DES | lot17 (current toggle), lot18 | D |
| OWN-009 | P1 verify | Cluster/zone opening by mouse, keyboard, touch; prev/next and count if needed; focus restore; Escape | `MapLibreMap.tsx` (cluster click calls `getClusterExpansionZoom` and zooms; markers are real `<button>`s), `ZonePreview` (horizontal snap row, close button, no prev/next) | = A11Y-001 | PARTIAL: clusters zoom, they do not list members; a multi-sitter zone is a swipe row with no buttons; Escape not found | RISK | lot17, lot18 click clusters only | D |
| OWN-010 | P2 | Easier-to-scan result cards, active criteria, count, no fictional photos or badges | `components/sitter/SitterCard.tsx`, `ExploreBar`; grid `md:2 lg:3` | OWN-008 | NEEDS BROWSER REPRO | DES | lot03 | D, T |
| OWN-011 | P2 | Desktop profile composition: summary, content and persistent service/action panel; no sticky overlap | `/sitters/:id`; `pages/SitterProfile.tsx` (`max-w-[720/760]`, fixed pill bar), `sitter/SitterProfileView.tsx` | none | NOT MET (single narrow column with fixed bottom bar) | DES | lot06-profile, lot17 | P |
| OWN-012 | P2 verify | Service, dates and unit carry from search to profile to request, or a generic starting price is disclosed | `SitterProfileView.tsx` (quotes the asked service), `RequestWhen`, `RequestReview` | = UX-004 | PARTIAL: code quotes the asked service; open-search case unproven | RISK | lot01-request-context | P |
| OWN-013 | P2 | Distinguish a resumable draft from tab-specific requests; empty states with next actions | `/owner/requests`; `OwnerRequests.tsx`, `requests/DraftCards.tsx` | SIT-008 (sitter equivalent) | PARTIAL: `DraftCards` renders above the tab panel, so it shows under every tab (behaviour confirmed); no visual distinction read | OBS/RISK | lot16 | N, P |
| OWN-014 | P2 | Desktop split view for conversations; consistent request context; no false delivered/read state | `/messages`, `/messages/:id`; `Messages.tsx` (`max-w-[720]`), `MessageThread.tsx` | none | NOT MET (list and thread are separate narrow screens) | DES | lot13-messages | N |
| OWN-015 | P2 | Consistent web navigation: discoverable Home/Explore, active states, role context, predictable return; owner dashboard around animals | `workspace-nav.ts`, `Header.tsx`, `Index.tsx` | Extends VIS-001; shares N with OWN-016, SIT-008, ADM-R01 | PARTIAL: one nav list for both breakpoints; md+ drops Accueil from the nav (wordmark is Home); no desktop sidebar | DES/RISK | lot04, lot15, lot16 | N |
| OWN-016 | P2 | Desktop settings shell with categories and detail pane; legal text readable | `/account`, `/settings`, `/settings/:section`; `Settings.tsx`, `SettingsSection.tsx` (`max-w-[720]`) | N family | NOT MET (list/detail screens, 7 sections) | DES | lot16 | N, T |
| OWN-017 | P1 | Privacy copy consistent with real map network use (tiles); attribution kept | `locales/*.json` `settings.legal` / privacy "no third-party service"; `data/app-info.ts` `LICENSES`; `MapLibreMap.tsx` | Extends UX-001 | NOT MET (fr:837 says no third-party service; map loads OpenFreeMap tiles; `LICENSES` lists no map provider). Only fr was read; network trace pending QA | OBS/RISK | openfreemap-smoke, lot18 (no copy check) | C |
| OWN-018 | P2 | Build identifier distinct from product milestone; prototype disclosure kept | `data/app-info.ts` (`APP_VERSION = "1.0"`), `Settings.tsx`, `SettingsSection.tsx` | Extends UX-003 | NOT MET (screen reads "ETHALA 1.0 — prototype" on a 1.5 branch) | OBS | none | C |

## Sitter (14)

| ID | Pri | Expected behaviour (short) | Routes / files | Overlap | Status | Label | e2e | WS |
|---|---|---|---|---|---|---|---|---|
| SIT-001 | P2 | Editorial sitter entrance, existing art, no false earnings or guarantee | `/sitter/start`; `SitterStart.tsx` | OWN-001 | NEEDS BROWSER REPRO (not read) | DES | lot05, lot20 | E |
| SIT-002 | P2 | Reusable admission/form shell aligned with owner shell; no fixed footer over content or notices | `/sitter/apply/*`, `/sitter/profile/*`; `FlowScreen` | **Duplicate of OWN-002** | NOT MET (same shell) | OBS | audit-layout | W |
| SIT-003 | P2 | Explicit question position, accessible radios, reason for disabled Continue; no hints or timer | `ApplyQuiz.tsx` | none | PARTIAL: one question at a time; `progressbar` has `aria-valuetext` "n of total"; visible indicator is a thin bar; Continue `disabled` when no answer, no reason text found | DES | lot20 | S |
| SIT-004 | P2 | Numbered review, edit and return to the same item, explicit lock confirmation, focus restore | `ApplyQuiz.tsx` review phase | none | PARTIAL: review phase with per-question links and an `aria-live` warning exist; cancel, focus return and repeat-click unproven | DES | lot20 | S |
| SIT-005 | P2 | Say the assessment is completed locally, not passed; truthful locked state and next step | `ApplyQuiz.tsx` locked/done; `locales` `admission.quiz.*` | none | PARTIAL: copy states "not a certification" (fr:2663); layout and next step unseen | DES/RISK | lot20 (locked reload) | S, C |
| SIT-006 | P2 | Checklist/grid for ID front/back/selfie specimens; fictional only; keyboard selection | `/sitter/apply/documents`; `ApplyDocuments.tsx`, `data/identity-specimens.ts` | none | NEEDS BROWSER REPRO (not read) | DES | lot19, lot20 | S |
| SIT-007 | P1 verify | Commitments, privacy text and prerequisites visible before the simulated submit; no duplicate submit | `/sitter/apply/submit`; `ApplySubmit.tsx`; `admission.ts` `applicationRequirements` | none | PARTIAL: one requirements list is shared with dashboard and dossier; `DemoNotice` used; fold position and double-submit unproven | RISK | lot19, lot20 | S |
| SIT-008 | P2 | Desktop workspace: prominent status, next action, readiness vs admission, history; no fake KPIs | `/sitter/profile`; `SitterProfileHome.tsx`; `sitterStage`/`nextAction` in domain | Shares N with OWN-015/016, ADM-R01 | NEEDS BROWSER REPRO (hub in Layout; width not confirmed) | DES | lot05, lot20 | S, N |
| SIT-009 | P2 | Restore group, scroll and focus on return from a task; explain hidden completed private fields | `SitterProfileHome.tsx` (native `<details>`), `hooks/use-return-to-dashboard`, `use-guided-progress` | none | NOT MET (code-inferred): open state is uncontrolled and no persistence found by grep; hidden-field intent not verified | OBS/RISK | lot20 (guided path) | S |
| SIT-010 | P2 | Labels, format guidance, inline errors; real age and phone rules, no guessed thresholds | `/sitter/apply/identity`, `/contact`; `ApplyGeneral.tsx` | OWN-005 | PARTIAL: "phone not verified" copy exists (fr:2615); validation and autofill unproven | DES/RISK | lot19 | S, W |
| SIT-011 | P2 | Public area vs private data; wilaya change resets commune; optional commune; RTL | `/sitter/apply/area`; `ApplyGeneral.tsx`, `data/algeria/` | OWN-006 | PARTIAL: `checkLocation` rule (wilaya required, commune optional) per CLAUDE.md; reset and RTL unproven | DES | lot12, lot18 | S |
| SIT-012 | P2 | Responsive animal-category multi-select, visible states, last row reachable | `/sitter/profile/animals`; `SitterBuilder.tsx` `StepAnimals`, `AnimalCategories` | OWN-004 | NEEDS BROWSER REPRO | DES | lot05 | S, T |
| SIT-013 | P1 | English experience instructions must not say uncertain fields may be left empty where admission needs a known answer | `/sitter/profile/experience`; `SitterSections.tsx` `SectionExperience`; `admission.ts` | = UX-002 | NEEDS BROWSER REPRO (copy and gating not read; one targeted read of the experience locale keys settles it) | RISK | lot20, lot19 | S, C |
| SIT-014 | P2 | Inventory of all sitter routes and state variants; extend shared system to them | all `/sitter/*` | partly served by ROUTE-INVENTORY | PARTIAL: route inventory done; per-state fixtures (pending, corrections, accepted, rejected, active) not enumerated | DES | lot05, lot19, lot20 | S, N |

## Admin (12)

| ID | Pri | Expected behaviour (short) | Routes / files | Overlap | Status | Label | e2e | WS |
|---|---|---|---|---|---|---|---|---|
| ADM-R01 | High | Keep and refine the sidebar shell: active/focus states, responsive collapse, exit reachable | `/admin/*`; `AdminShell.tsx` (sidebar from lg; nav row under lg; exit block `hidden lg:block`) | N family | PARTIAL: shell exists; exit and demo identity below lg not confirmed | DES | lot19 | A, N |
| ADM-R02 | High | Overview prioritises workload; counts match fixtures; no invented KPIs | `AdminOverview`; `AdminPages.tsx` | none | PARTIAL: six counts with destinations, equal grid; hierarchy not differentiated | DES | lot19 | A |
| ADM-R03 | High | Scannable applications list, header labels, truncation, responsive alternative, same filter semantics | `AdminApplications`; 3 native selects, `aria-live` count | none | PARTIAL: filters, count and row links exist; no column headers or table semantics read | DES | lot19 | A |
| ADM-R04 | High | Qualitative review first; score only as context in the detail; no pass threshold implied | `AdminPages.tsx:265-266` (list shows score and critical count); `AdminDossier.tsx` | = ADM-001 | NOT MET: list shows "Assessment n/10 · critical mistakes"; lot20:157 asserts it, so changing it also changes that test | RISK | lot20 (asserts current behaviour) | A |
| ADM-R05 | Very high | Section index/anchors, active section, persistent decision area, correct RTL order | `AdminDossier.tsx` (`h2` ids, no anchors; rail `xl:sticky`) | none | NOT MET (no section index; rail not sticky below xl) | OBS/DES | lot19 | A |
| ADM-R06 | High | Private details and specimens separated from public preview; specimen labels kept | `AdminDossier.tsx`; `identity-specimens.ts` | SIT-006 | PARTIAL: private vs preview sections exist (`d-private`, `d-preview`); label persistence unproven | DES | lot19 | A |
| ADM-R07 | Very high | Clear action names, prerequisites, reasons, confirmation, no repeat; no new transitions | `AdminDossier.tsx` (mode radiogroup, reason, justification, `useAction`); `admission.ts` `TRANSITIONS` | none | PARTIAL: reasons and justification enforced; no separate confirmation step; repeat-click guard not read | RISK | lot19 (11 matches) | A |
| ADM-R08 | High | Suspend/reinstate with confirmation and visibility rules; no new policy | `AdminSitters`; `AdminPages.tsx` | none | LIKELY MET: reason required, profile not served, reinstated profile served (lot19:378-392) | RISK | lot19 | A |
| ADM-R09 | Medium | Reported review moderation; masking never changes the rating | `AdminReviews` | none | LIKELY MET: lot19:408-412 | OBS | lot19 | A |
| ADM-R10 | Medium | Session transparency; exit; account separation; direct-route behaviour | `AdminLogin`, `AdminSettings`, `data/admin-session.ts` | none | LIKELY MET: lot19:278-287 (no-security notice, session separate); direct route and refresh unproven | OBS | lot19 | A |
| ADM-R11 | High | Shared tokens, status indicators, controls, restrained motion | admin pages + shared tokens | Shared with all three briefs; **not an independent item** | NEEDS BROWSER REPRO | DES | none | T, A |
| ADM-R12 | High | Targeted verification and evidence; no duplicate issue IDs; run project gates | process item | UX-002, ADM-001; this document and QA | PARTIAL: inventory and matrix done; gates and browser evidence pending | RISK | n/a | all |

## Counts and reconciliation

| Status | Owner | Sitter | Admin | Total |
|---|---|---|---|---|
| NOT MET | 8 | 2 | 2 | 12 |
| PARTIAL | 4 | 7 | 6 | 17 |
| LIKELY MET | 0 | 0 | 3 | 3 |
| NEEDS BROWSER REPRO | 6 | 5 | 1 | 12 |
| Total | 18 | 14 | 12 | 44 |

Overlaps, counted once. SIT-002 is OWN-002. ADM-R11 is the shared system, not a separate task. ADM-R12 and SIT-014 are process and coverage items. OWN-007 extends VIS-002; OWN-008 is DISC-001; OWN-009 is A11Y-001; OWN-012 is UX-004; OWN-017 is UX-001; OWN-018 is UX-003; SIT-013 is UX-002; ADM-R04 is ADM-001. That leaves about 40 independent items. Verified contradictions in source: OWN-003, OWN-017, OWN-018.

Cross-brief dependencies: wizard shell (OWN-002, 004, 005, SIT-002, 010, 012); navigation and workspace (OWN-013, 015, 016, SIT-008, ADM-R01); discovery (OWN-007 to 010); copy/i18n (OWN-003, 017, 018, SIT-005, 013).

## UX architecture risks for the redesign

1. **Selection state is not addressable.** Criteria, `display` and `area` are in the URL but the selected zone is local state, so a split view needs a defined URL/session contract for selection and list scroll, or Back and refresh will contradict it.
2. **One map instance, mounted once and hidden.** The map stays mounted and `hidden` in list view. A persistent split view needs sizing, resize and WebGL-loss handling without losing the results list.
3. **`FlowScreen` is the single shell for about 30 routes.** Any change to its width, back placement or sticky action bar moves every owner and sitter form at once, and the e2e lots assume its structure.
4. **Pinned bars versus page transforms.** The profile's fixed bar depends on no lingering `transform` on `page-in`. The sticky action bar also depends on the `has-pinned-action` and `has-bottom-nav` padding classes. New desktop panels can break either.
5. **Cluster and multi-sitter access.** Clusters only zoom, and a shared zone is a swipe row. Previous/next controls must not reveal precise locations or imply availability, and must work in RTL.
6. **Navigation has one list, but the header hides Accueil at md+.** A sidebar or rail must keep `workspace-nav.ts` as the only source and keep the wordmark rule, or the phone and desktop names will diverge.
7. **Copy contradictions live in three locale files.** OWN-003, 017 and 018 need `npm run check:locales` and an e2e text check, because the existing test asserts only the true half of the OTP screen.
8. **Admin score display is encoded in a test.** Reordering the list to put status first changes the lot20:157 assertion. This needs a conscious test update, not a silent one.
9. **Sitter hub restore.** Native uncontrolled `<details>` plus guided return paths means restoring group and focus needs explicit route state or a hash, and must not re-enable hidden private tasks.
10. **Space theme tokens.** Grounds swap by `html[data-space]` and admin is neutral. Any new surface hierarchy for a desktop split layout must be checked in owner, sitter and neutral grounds and in RTL.
