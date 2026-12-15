# ETHALA 1.5 — Global UX architecture (Phase 07, P07-UX-ARCH)

Status: **PROPOSED.** The final architecture in the selected world (« Le Fil », Gate B approved with conditions, 2026-12-11). It is not a new concept round and changes no `src/` file. Every decision marked **PROPOSED** is for the parent to take in Phase 08 (register in section 9).

Inputs read: baseline `REQUIREMENTS-MATRIX.md`, `ROUTE-INVENTORY.md`, `QA-BASELINE.md`; the three redesign-requirements briefs; `GATE-B.md` §9–10; the four P05 prototype READMEs (not the HTML); `DESIGN-SYSTEM-CONTRACT.md` §2.1, §4–6; `src/App.tsx`, `src/data/navigation.ts`, `Start.tsx`, `Welcome.tsx`, `Register.tsx` (the `next` lines), `FoodOffering.tsx`, and a grep of the locale files for OWN-003, 017, 018 and SIT-013.

Evidence labels used below: **code** = read in source; **proto** = shown in a P05 prototype (Chromium only, drawn map, synthetic data, nothing wired to `src/`); **QA** = observed by the baseline browser pass (fr and ar, Chromium); **unverified** = nobody has observed it. Breakpoints named here (640, 720, 1024) are **hypotheses** until verified at content-driven widths.

## 1. Route map, real vs unsupported

Mode: **Persuade** (editorial, the one thread), **Operate** (tasks: tick, rail, no thread), **Read** (reference text and lists). Basis: `cap` = named in QA-BASELINE captures, `code` = inventory only, `NI` = page file not opened by the baseline.

| Route | Shell | Space | Mode | ID(s) | Basis |
|---|---|---|---|---|---|
| `/welcome` | flow, edge to edge | neutral | Persuade | OWN-001 | cap |
| `/start` (needs a session, else → `/welcome`; code) | flow | neutral | Persuade | OWN-001 | cap (redirected) |
| `/register`, `/register/:step` (name, phone, code, photo) | flow | neutral | Operate | OWN-002, 003 | cap |
| `/login` | flow | neutral | Operate | OWN-002 | cap |
| `/auth`, `/owner/account` | redirect to `/register` without an account | neutral | n/a | none | NI |
| `/` (`?view=animals\|explore`) | Layout | owner (sitter → `workspaceHome`) | Operate | OWN-008, 015 | cap |
| `/search` | Layout | owner, public | Operate | OWN-007 to 010 | cap |
| `/sitters/:id` | Layout, focus screen | public | Operate (editorial header) | OWN-011, 012 | cap |
| `/owner/need/{pet,breed,about,needs,location,care,publish}` | flow | owner | Operate | OWN-002, 004, 005, 006 | NI (seven pages) |
| `/owner/pets/new`, `/owner/pets/:id` | flow | owner | Operate | OWN-004, 005 | code |
| `/owner/request/:sitterId`, `/when`, `/sent` | flow | owner | Operate | OWN-005, 006, 012 | code |
| `/owner/request/:sitterId/{phone,verify,review}` | redirect | owner | n/a | none | code |
| `/owner/requests` (`?tab=received\|sent\|validated`) | Layout | owner | Operate | OWN-013 | cap |
| `/owner/requests/:id`, `/owner/posts/:id` | Layout | owner | Operate | OWN-013 | code |
| `/messages` (`?tab=conversations\|notifications`) | Layout | both | Read | OWN-014 | cap |
| `/messages/:id`, `/messages/to/:sitterId` | own shell, outside Layout | both | Read | OWN-014 | code |
| `/account` | Layout | both | Read | OWN-015, 016 | NI |
| `/settings`, `/settings/:section` (7 sections) | Layout | both | Read | OWN-016 to 018 | cap (sections), NI (internals) |
| `/help`, `/policies` | Layout | public | Read | OWN-017 | code |
| `/sitter/start` | flow | sitter | Persuade | SIT-001 | NI |
| `/sitter/apply/{identity,contact,area}` | flow | sitter | Operate | SIT-002, 010, 011 | cap (redirected to `area`) |
| `/sitter/apply/quiz` | flow | sitter | Operate | SIT-003 to 005 | cap |
| `/sitter/apply/documents` | flow | sitter | Operate | SIT-006 | cap (redirected), NI |
| `/sitter/apply/submit` | flow | sitter | Operate | SIT-007 | cap, NI |
| `/sitter/profile` (hub) | Layout | sitter | Operate | SIT-008, 009 | cap (4 states) |
| `/sitter/profile/{about,services,animals,housing,limits,availability,experience,professional,care}` | flow | sitter | Operate | SIT-012, 013, 014 | code |
| `/sitter/trust`, `/sitter/preview`, `/sitter/published` | flow | sitter | Operate | SIT-014 | NI |
| `/sitter/feed` | Layout | sitter | Operate | OWN-008 (sitter part), SIT-014 | cap |
| `/sitter/posts/:id`, `/sitter/posts/:id/propose` | Layout, flow | sitter | Operate | SIT-014 | code |
| `/sitter/requests` | Layout | sitter | Operate | SIT-014 | code |
| `/admin/login` | admin | neutral | Operate | ADM-R10 | cap |
| `/admin`, `/admin/applications`, `/admin/applications/:id`, `/admin/sitters`, `/admin/reviews`, `/admin/settings` | admin | neutral | Operate | ADM-R01 to R10 | cap (overview, list, dossier), code (rest) |
| `/book/:listingId`, `/chat/:bookingId` | Layout, `NotAvailable` | n/a | Read | none | code |
| `*` | Layout, `NotFound` | n/a | Read | none | code |

Redirects only (no design work): `/owner/pets`, `/pets`, `/owner/bookings`, `/sitter/dashboard`, `/sitter/register`, `/sitter/join/*`, `/sitter/:id` (when not a sitter-area word).

Not inspected by the baseline, and therefore specified here from code and CLAUDE.md only: Auth, OwnerAccount, Account, SitterStart, ApplyDocuments, ApplySubmit, SitterTrust, SitterPreview, SitterPublished, the seven Need pages, SettingsSection internals. `/sitter/apply/identity` and `/contact` were not rendered by QA (seeded drafts skipped them). The route set, shell and mode columns come from the inventory, which counts by hand about 81 route elements. No new route is proposed anywhere in this document.

### Capabilities the app does NOT have and must never imply

| Capability | Rule that stays (source) |
|---|---|
| Payment, price guarantee, commission, earnings, financial UI | Beta is 0 %; do not add one (1.2). An acceptance is never a booking or a payment. Rates are declared and shown with units via `formatDZD`. |
| Booking or reservation | `RequestStatus` has no `completed`; « Garde effectuée » only after the owner confirms on or after the last day. |
| Identity or phone verification, « vérifié » badge | `SitterProfile` has no `verified`; `ProvenanceLabel` throws in dev. Specimens are fictional; no file input, no real document. Phone is « non vérifié ». |
| Real messaging, delivered / read / online / typing state | Everything stays on this device; the full-weight notice is kept. No push, email or SMS (the OTP step sends nothing). |
| Availability, calendar, « disponible » | `declaredUnavailable` is a statement by the sitter. Not-declared-busy is never rendered as available. Discovery without dates claims nothing. |
| Ratings, stars, reviews beyond `reviewEligibility` | No aggregate on cards. Unrated = « Nouveau sur ETHALA ». Moderation hides a comment, never a rating. |
| Insurance, guarantee, background check | Not offered. |
| Assessment score as pass/fail, certification | No pass mark, no `passed`; the applicant never sees score or answers. |
| Real authentication (Google, Apple, SMS, admin) | Prototypes; `state.signedIn` and the admin session are local. Admin says it has no security. |
| Precise sitter location, address, distance display | Sitter public place is wilaya and optional commune. Proximity is an order, never a number. Geolocation only on an explicit tap; no coordinates stored. |
| Self-publication, publication on approval | `sitterDiscoverable` is the only rule; the sitter activates by their own act. |
| Server sync, multi-device, backend | None; saves go through `commit`/`useSave`, never a bare `dispatch`. |
| Sitter-search map as a separate product | The sitter feed shares the explore kit; it does not add a sitter-side directory. |

## 2. Public entry and role choice

Facts (code): `/welcome` renders only without a session and sends a session to `afterSignInPath`. `/start` is today the post-account chooser: it greets by name, needs a session, and `Register` finishes at `next ?? START_PATH`. `next` is validated by `sameOriginPath` at three Register call sites and is how every detour already returns. **`/register?start=owner|sitter` does not exist in the app**; it is a prototype name (entry README). `PUBLIC_PATHS` already lets `/welcome`, `/register/*`, `/login`, `/start` through, and it is an allow-list.

Target (proto, `entry/welcome.html`): hero → two chapters (owner ground, sitter ground) on the same page, joined by one thread; each chapter's only control is the 56 px arrow named by its title. Choosing creates nothing.

| # | Decision | Options | Recommendation | Status |
|---|---|---|---|---|
| D01 | How the chosen journey reaches account opening | **A.** Reuse `next`: owner arrow → `/register?next=/owner/need/pet`, sitter arrow → `/register?next=/sitter/start`. **B.** New `?start=` parameter plus a second resolver. | **A.** No new parameter, no new validation, the existing `sameOriginPath` guard applies, and `Register` already ends at `next`. B duplicates `next` and invents a second return path. Starting a sitter profile still does not switch the active space. | PROPOSED |
| D02 | Fate of `/start` | **A.** Keep it as the neutral fallback when an account is opened with no prior choice (« Ouvrir un compte » from the hero), rendered from the same two-chapter component, no thread redraw. **B.** Remove it. **C.** Redirect it to `/welcome`. | **A.** B and C leave the hero's « Ouvrir un compte » and `afterSignInPath({isNew})` without a destination, or send a new account back to a page that redirects it to `afterSignInPath` (loop risk). `PUBLIC_PATHS` unchanged. | PROPOSED |
| D03 | A device that already holds an account (signed out) | **A.** Chapter arrows go to `/login?next=…`. **B.** Same as new device. | **A**, because the app holds one local account per device. What `RegisterStart` does when an account already exists is **unverified**: QA must check before choosing. | PROPOSED, needs QA |
| D04 | Hero art | Use the Gate B hero master `welcome-woman-dogs-cat` (1327 x 1014, prototype loads it with `fetchpriority="high"`). | Production derivatives are an open Phase 08 task and the hero is the LCP element. Phase 09 increment 2 cannot ship the new composition without them. | dependency |

Rules, whichever option is chosen:

| Rule | Behaviour |
|---|---|
| Session | `SessionGate` and `PUBLIC_PATHS` unchanged; no new route, so nothing new is private-by-default by accident. `/` and `/start` stay in the allow-list but their pages redirect without a session (code). |
| Reachability | « Ouvrir un compte », « Se connecter », language and both arrows reachable by keyboard in source order: header, hero actions, chapter 1, chapter 2. The language switch stays a real link. Skip link to the journeys. |
| Narrative draw | Once per session (`sessionStorage`), at rest under reduced motion and without `IntersectionObserver`; no control waits for it; geometry mirrors in Arabic, art never. Prototype chrome « Rejouer le fil » is not shipped. |
| Honesty | Account opening says what it is: Google, Apple and phone are prototypes; the code step says no SMS was sent in heading, label and helper (OWN-003: `register.code.label` is « Code envoyé au… » in en:1724 and fr:1755 next to « Aucun SMS » — confirmed by grep, ar per baseline). |
| `next` carry | The choice survives the register steps only if `next` is preserved across `/register` → `/register/:step`. Three call sites read it (code); the carry across steps is **unverified in a browser**. Acceptance test in the trace (OWN-001). |
| Sitter entrance | `/sitter/start` (SIT-001) stays a separate persuade page for a signed-in owner who chooses to become a sitter; it uses the sitter chapter art, no earnings or demand claim. |

## 3. Shared wizard and form shell

One shell, reused by Register, the seven Need pages, PetEdit, the request, `/sitter/apply/*` and `/sitter/profile/*` (about 30 routes through `FlowScreen`). Keep `FlowScreen`'s props (`progress`, `wide`, `topEnd`, action bar slot) and add a `variant`; the e2e lots assume its structure (baseline risk 3), so the shell moves in one increment with the lots updated in the same change. Proto: `owner/request.html` (steps list + stage), `sitter-admin/assessment.html` (rules column).

| Part | Rule | Proof |
|---|---|---|
| Top bar | **Back** names its destination (« Retour : Profil d'Amina B. »); mirrors in RTL; browser Back is equivalent. **Quit** appears only where a draft exists; it asks, says the draft stays on this device, and defaults focus to « Continuer ». Step 1 shows no second « Retour » pill. | proto |
| Progress | A written step count (« Étape n sur N » / « Question 3 sur 10 ») is the `aria-live` source; marks beside it are `aria-hidden`; never a score. The request's bar is ink, not terracotta (not the thread). | proto |
| Layout ≥ 1024 (hyp.) | Optional aside (steps list with chosen values, or the assessment's rules) + stage 560 to 640 px; the action row sits **after the fields inside the stage**, not in a full-width footer. Below: one column, a one-line context replaces the aside. Wide pickers (species grid) may use 720+. Never stretch inputs. | proto |
| Mobile action bar | Sticky bottom, 44+ px targets, page padded with `has-pinned-action` so no field or notice hides under it; rides above the keyboard via `visualViewport` → `--kb`. | proto (keyboard simulated) |
| Groups | Group = legend/label + help + the words « obligatoire » / « facultatif » + error. No placeholder as a label. Native date and month controls stay (platform picker, keyboard, screen reader; `min` = today) and the justification is in the group's help, not a replacement widget. | proto |
| Errors | On Continue: inline message, `aria-invalid`, `aria-describedby`, focus on the first invalid field. Refusal after a write: `SaveFeedback` (focus, retry, input kept). A conflict is info tone, not red. | proto, code |
| Disabled Continue | `aria-disabled` with a written reason beside it (« Choisissez une réponse pour continuer »), not a bare `disabled`. | proto |
| Dialogs | One modal primitive: focus trap, Escape cancels, focus returns to the trigger, `aria-labelledby`, safe choice focused for ending actions. Confirm label is a verb; teal commits consent, terracotta only for ending actions (cancel, withdraw, refuse, suspend). Side panel from 720 px, bottom sheet below, footer pinned with reset and apply. | proto |
| Draft recovery | `useFormDraft`/`useDraftField` (`nidz.draft.<scope>`, validated on read, cleared on save). A restored draft shows `DraftNotice` « pas encore envoyé ». **URL beats draft**: a draft only fills what the URL does not carry. « Effacer ce brouillon » asks first. | proto, code |
| Focus and scroll | On arrival the h1 takes focus and scroll resets (existing); on error focus the first invalid field; sticky header plus pinned bar need `scroll-padding` so a focused field is never under either. | code, unverified at 200 % zoom |
| One-tap decisions | `useAction` + `SaveFeedback`, with `aria-busy` and the label kept (« Enregistrement… »); never a bare `commit`. | code |
| Transform rule | No ancestor of a pinned or sticky bar or panel keeps a `transform` after arrival (`page-in` fills `backwards`). Applies to the new profile panel, decision rail and hub. | code |

| Variant | Used by | Specifics |
|---|---|---|
| Form | Register, PetEdit, Apply identity/contact/area, builder sections | Single stage, grouped fields. |
| Picker | Need pet and breed, builder animals | One shared category grid: every category plus « Autre » reachable, selected = ink outline + `aria-pressed` + word (not dimming alone), breed search and « Autre / Je ne sais pas » stay visible, last row and action never covered. |
| Steps + stage | Request (summary-with-edit, see §6) | Completed values listed; a step is a button back to it. |
| Quiz | `/sitter/apply/quiz` | Rules column (sticky ≥ 1024, above the question below), one question, radios in a fieldset whose legend is the scenario, no hint, timer or score. |
| Review and lock | Quiz review, Apply submit | Numbered items, edit link returns to the same item, cancellable lock dialog. |

Locale rules for every shell: logical properties only; mirror only arrows, previous/next and direction chevrons; art, logo, knots and numerals never mirror; user text `dir="auto"` and names in `<bdi>`; French non-breaking spaces before `:` and `?`; every new string in fr, en and ar with `npm run check:locales` (plural families: fr `_many`, ar six). Composed prototype strings have no translator review and the sitter-admin prototype has no English (see D18).

## 4. Navigation, workspace, settings, messages and requests patterns

| Pattern | Rule | Source of truth |
|---|---|---|
| Bars | Accueil · Demandes · Messages · Compte in both spaces, desktop header and mobile bottom bar from one list; `owns` patterns keep a tab current; `aria-current="page"`; tint + weight, never colour alone. The desktop header drops Accueil because the wordmark goes to the same place; no desktop sidebar is introduced. | `workspace-nav.ts` (code) |
| Home per space | Owner Accueil = Mes animaux / Explorer (`?view=`); sitter Accueil = `/sitter/feed`; the wordmark follows. Never hard-code a sitter root. | `workspaceHome`, `SITTER_HOME` |
| Active context | Space ground and `SpaceBadge` follow `resolveWorkspace`; switching spaces is only in Compte and via `useSwitchWorkspace`; starting a sitter profile does not switch. | `SpaceTheme` |
| Back | `BackButton` with a `fallback` path, names the destination; focus screens (profile) draw no main navigation, only wordmark and Back. | `top-bar.ts` |
| Refresh and URL | Anything a refresh must keep is in the address: `?tab=` (Demandes, Messages), `?view=`, request context `care&from&to&zone&pet`, `next`. View-only state (selection, list scroll, open group) is session state (§5, §6), validated on read. | `navigation.ts` |
| Scroll and focus | POP restores scroll (QA: `/search` returned to y=1088); non-POP moves focus to the first `main h1` and scrolls to top. A return from a task or a profile also restores **focus on the element left** (proto: « Retour aux résultats »). | code, proto |
| Mobile parity | Every desktop capability exists on the phone with the same state: split ↔ Liste/Carte, rail ↔ stacked list, settings rail ↔ index → section, messages split ↔ list → thread. Touch, keyboard, pointer and trackpad reach every action; no hover-only control, no swipe-only access. | proto |
| Drafts vs status | A draft is a dashed card with no status colour and the words « pas encore envoyé », shown **only in Envoyées**, never counted in a badge or tab; sent, accepted and ended states carry a word and icon. Past items are neither decided nor counted (`requestAwaitsSitter`, `proposalAwaitsOwner`). | proto, code |
| Tracking | A rail with knots (to do ring, in progress half, done filled, locked neutral ring) and the app's step words, computed from stored data. « Garde effectuée » only after the owner confirms. The ending action (« Annuler la garde », terracotta) exists only before care begins (`canCancelArrangement`); afterwards a sentence, never a disabled button. Labels follow the kind (« Demande envoyée » vs « Demande publiée »). | proto, `care-completion.ts` |
| Messages | Desktop: list and open thread side by side; mobile: list → thread as its own view. Local-only notice at full weight; no delivered/read. Composer: required error, local addition announced. Notifications is one centred column, filtered by preferences, hidden topics named. | proto |
| Settings | Desktop rail + detail; mobile index → section; always-on preferences are locked switches with a lock icon and « Toujours affichées »; language shows endonyms and switches live with `dir`; destructive actions behind a confirmation with failure + retry. The reset stays « Supprimer mon compte »; demo tools in a separate dashed region. | proto |

Route-shape decisions for the split views (the prototype used query parameters; the app's routes are the source):

| # | Decision | Recommendation | Status |
|---|---|---|---|
| D05 | Messages split: the thread route sits **outside** `Layout` today | Render `/messages` and `/messages/:id` inside `Layout` at ≥ 1024 as one split (the URL stays the canonical address of a thread; reload and resize keep it) and keep the full-screen thread below 1024 with the bottom bar hidden for it, as for a focus screen. No new route. | PROPOSED |
| D06 | `/settings` at ≥ 1024 | Render the rail with the first section's content in place, no redirect (Back never loops); `aria-current` on that item. Below 1024 `/settings` stays the index. | PROPOSED |
| D07 | Demandes: owner draft lives only in Envoyées, but the default tab is `received` (code: fallback) | Keep the default; when a draft exists and Reçues is empty, its empty state names the draft and links to Envoyées. Otherwise a user with only a draft sees « Aucune proposition à examiner » and no trace of it. | PROPOSED |
| D08 | Prototype's « Compte tab opens Paramètres » | **Not adopted.** App: Compte = `/account`, gear → `/settings`. The prototype simplified. | settled by code |
| D09 | Clarification surfaced in Messages (proto decision 8: the Amina conversation *is* the clarification thread) | Do not merge. In the app clarification lives on the request detail and Messages threads are separate local stores. The Messages split reuses the existing thread data and shows a request context card where a thread has one. Merging is a product change. | PROPOSED |

## 5. Owner discovery state model

Scope: `/search`, `/` with `?view=explore`, and the sitter feed (same explore kit). Proto: `owner/discovery.html` (43/43 scripted checks fr/ar, 1440 and 390) on a **drawn** map; real MapLibre behaviour is unproven (section 7, C09).

### 5.1 State

| State | Owner | Persistence | Why |
|---|---|---|---|
| Query and filters (animal, service, dates, zone, max price, order) | one criteria object, parsed from and written to the address | **URL** (exists: `/search?species=dog&care=boarding`, `display`, `area`; other parameter names not re-read) | refresh, share, Back |
| Map area (« Rechercher dans cette zone ») | filter, shown as a chip with ×; derived from the visible bbox only when asked | **URL** `area=` (exists) | a filter, not a camera |
| View (Liste / Carte) | `display=map` | URL, **only below 1024**; at ≥ 1024 both are visible and the parameter is ignored | mobile parity |
| Result count | computed from the same filtered array the list and the map read | not stored | one selector, so list, map and heading cannot disagree |
| Selection (`selectedId`) | one value read by row, cartouche, cluster and strip | **sessionStorage** keyed by criteria address, validated on read (proto key `ethala.p05.owner.explore`) | baseline defect: selection is local state, lost on refresh and Back |
| List scroll position | list column | sessionStorage with the selection | profile return |
| Camera | map | not stored; a « moved by the user » flag stops filter refits | filters refit the map unless the reader moved it |

D10 (PROPOSED): keep selection and scroll out of the address. A selected sitter id is not private (profiles are public) but putting it in the URL adds history entries and shared links that open mid-state. Alternative: `?sel=` with `replace`. Recommendation stays sessionStorage.

### 5.2 Transitions

| From | To | Result |
|---|---|---|
| Row hover or focus | map | cartouche (or its cluster) lights |
| Row select | map | cartouche pressed with tick, map pans it into view; the cluster holding it is marked current; on a wide map it opens, on a phone it stays closed and the strip names the selection |
| Cartouche select | list | row selected and scrolled into view (`prefers-reduced-motion` → instant) |
| Filter or criteria change | map | results refit the camera unless moved; selection kept if still a result, else cleared with the count updated |
| Zoom then « Rechercher dans cette zone » | filters | area becomes a chip; × removes it; count and list follow |
| Tap on map background | selection | cleared |
| Escape | cluster stack | closes, focus returns to the cluster cartouche |
| « Voir le profil » then Back | explore | criteria, selection, list scroll and view restored; focus on the link left |
| Resize across 1024 | layout | same state; view toggle appears or disappears |

### 5.3 Map, clusters, fallbacks, privacy, food

| Topic | Rule |
|---|---|
| Overlays | Only compact cartouches: initials avatar, name, commune, asked rate with unit, food icon. **No preview card, no popup, no on-map note** (Gate B). Details live only in the list. Privacy note and food key sit **under** the map. |
| Clusters | Two cartouches that cannot both be placed gather into one cluster cartouche (« 2 pet-sitters · Hydra · Cheraga · 1 200 DA – 1 500 DA »). It opens as a **stack of the same cartouches**, by mouse, Enter/Space and touch; never opens unasked on a phone; no swipe-only access; Escape closes. A stack keeps clear of the zoom control (end side flips in RTL). The app today only zooms (`getClusterExpansionZoom`, QA: OK by keyboard); **D11 (PROPOSED)**: adopt the stack **if** a MapLibre spike proves member listing (`getClusterLeaves` or equivalent) with DOM cartouches in increment 3; fallback is zoom to the leaf level plus the list as the member index. |
| Placement | Deterministic and administrative: wilaya or commune only. No jitter, no address, no coordinates beyond the approximate position table; never a distance shown. Selection never reveals more precision. |
| Keyboard | DOM order: skip link « Aller aux résultats » → heading and filters → list → map group → zoom controls. Cartouches are buttons with names including food and fit; the map group is introduced by a labelled region so a keyboard user can pass it (QA: tab order past the map was long; no skip existed). |
| Failure | No WebGL, chunk or tile failure: the map panel becomes `role="status"` « La carte n'est pas disponible… Les mêmes résultats sont dans la liste » with « Voir la liste » (QA: observed). The list keeps every result, selection and filters; « Rechercher dans cette zone » is removed; the URL keeps `display=map`. Offline or throttled tiles must not block the list. |
| Mount | At ≥ 1024 the map panel has its final size from first paint (no layout shift) and initialises after the first results paint; below 1024 it stays mounted and hidden in list view, and `resize()` runs on show. WebGL context loss is handled as a failure. The MapLibre chunk is 1.11 MB (309 kB gz) and the entry is 985 kB (QA): measure the desktop split before and after; LCP and INP are **not measured** for the map (QA). |
| Attribution and network | Attribution for OpenFreeMap, OpenMapTiles and OpenStreetMap stays visible and never covered by a cartouche or the strip (flips side in RTL). The privacy text says the browser downloads map tiles from OpenFreeMap (IP address and viewed areas reach that service); the current « aucun service tiers » text contradicts this (OWN-017, confirmed by grep in en:818 and fr:837). The network trace is a QA task before the policy wording ships. |
| Honesty | No « disponible », no « en ligne », no availability implied without dates; compatibility is `confirmed` / `unknown` (« à confirmer »), never an unknown titled a mismatch; free text never matches; « Exemple » mark on fixtures; no photo, rating or badge. Default order: commune, wilaya, then others by chef-lieu order; price order only with a service chosen. |
| Empty and zero | 0 results: the active chips named with one action to remove them; no invented suggestions. Zero in an area: « Aucun pet-sitter dans cette zone » with « Retirer la zone ». Results are synchronous (repository), so there is no results spinner; only the map has a loading state. |

Food (`foodProvided`, a field on `SitterProfile`; `FoodOffering` falls back to `care.feeding` when it is undefined):

| Value | Icon (by shape, not colour) | Word (existing keys) | Rule |
|---|---|---|---|
| `true` | utensils | `ethala14.food.provided` | fits cartouche, row and profile |
| `false` | utensils, crossed | `ethala14.food.notProvided` | « non fournie » |
| `null` / unknown | utensils, dashed or question mark | `ethala14.food.unspecified` | « non renseigné » must stay distinct from « non fournie » and must never be drawn as `false` |

Phase 09 extracts the three-state read into one function in `src/data/` that the cartouche, row and `FoodOffering` all call (today it is inline in the component). The cartouche's accessible name includes the food word. No food filter is added (not requested).

## 6. Owner profile and request, sitter, admin

### 6.1 Owner profile and request

| Decision | Rule | Edge cases that change the UI |
|---|---|---|
| Profile layout (OWN-011) | ≥ 1024: content (7 cols) + sticky « Votre demande » panel (4 cols) carrying Rex, service, zone, rate with unit, one action. Below: content then the fixed bottom bar with a context line; page padded so nothing hides. | The panel is sticky and the bar fixed, so no `transform` ancestor and no clipping `overflow`; suspended or missing profile shows `EmptyState` and no panel; example profile keeps `DemoNotice`; long name and Arabic wrap. |
| Service carry (OWN-012) | URL is the source of truth: `care&from&to&zone&pet`. The asked service is first, marked « Votre recherche », with its unit (par nuit, par promenade). | **D12 (PROPOSED):** with no `care` in the address, the panel shows no single price; the action opens the service choice and a rate is quoted only after a service is chosen. No generic « à partir de » without a unit. Not proven in proto (it always carries `care`). |
| CTA wording | The app key `profile.cta` says « Demander une garde »; the prototype says « Envoyer une demande ». | **D13 (PROPOSED):** pick one string for panel, bar and request; recommend the app's, as it does not suggest the request is sent. |
| Request shape | Keep the app's model: summary `/owner/request/:sitterId`, `/when`, `/sent`. Render the prototype's steps list as the summary with edit links, not four new routes. | **D14 (PROPOSED): do not adopt the prototype's « Message et envoi » step.** The app sends no free message with a request (clarification is a separate local thread). Adding it is a product change. |
| Dates | End after start (a boarding is at least one night); a period overlapping the sitter's declared unavailability is refused with the app's own copy; a walk has one date. | A restored draft with end before start shows the error on Continue; URL beats draft. |
| Sent | `requestSentPath` only; the confirmation says an accepted request is not a booking (`help.q.booking`). | « Voir ma demande » must be live in the app (disabled in proto only because the screen was out of scope). |
| Demandes (OWN-013) | See §4: draft only in Envoyées, tab-specific empty states with a next action, an expired request is history with no action. | Reçues empty copy must not say « aucune proposition reçue » after one was accepted; Envoyées must not say « aucune demande publiée » when the only post was accepted (two copy defects found by the shared-spaces prototype). |

### 6.2 Sitter admission and workspace

| Decision | Rule | Edge cases that change the UI |
|---|---|---|
| Two lists, one hub | Admission (five steps) and publication (three) from `admissionRequirements` / `publicationRequirements`; stage and the one primary action from `sitterStage` + `nextAction` + `guidedNextPath`. The hub is a **rail** (knots + words) replacing the uncontrolled `<details>` groups; publication knots are locked with « Après l'approbation ». Status is first, then next action, then history. No KPI. | Pending: nothing says public or active. Corrections requested: the named sections are marked. Critical change: profile hidden, last approved version kept, said in words. Approved: publishes nothing; the sitter activates. Suspended: stated. |
| Restore (SIT-009) | Returning from a task puts focus and scroll on that task's row (the rail has no collapsed group to reopen). | Completed private fields show a state word, never the value. **Which fields lock after submission and why is not verified**; the explanation must come from `admission.ts`, not be invented. |
| Assessment | One question at a time, written count, radios in a fieldset, reason for disabled Continue; numbered review with edit-and-return; explicit cancellable lock; locked state says « completed locally », not passed, shows no score and names the next step. | The first finished attempt is locked; another only against an admin `Reassessment`. Reload while locked still shows the locked state. |
| Documents | Checklist of front, back, selfie **specimens**, each labelled fictitious; keyboard selection; Continue states what is missing. | Never a file input, never a real document; no verified state anywhere. |
| Submit | The `applicationRequirements` list, commitments and the privacy text are above the send action; send via `useAction`. | Unchecked commitment: refused with a reason in text. Double activation: one submission. |
| Feed (sitter Accueil) | ≥ 1024 list + persistent detail pane; phone list then detail with a back control, no row preselected. Rows: animal, service and dates, commune and wilaya, compatibility « Correspond à votre profil » or « À confirmer ». Proposal sheet with `SaveFeedback`; withdraw behind a terracotta confirmation. | A post carries no phone, surname, address or care plan. One acceptance per post; a changed post makes waiting proposals `outdated`; a declined proposal is final; past items are not actionable. **D15 (PROPOSED):** whether the proposal shows the sitter's declared rate is undecided; default is not to show it until `publications.ts` rules say so. |
| Copy | `care.atOwner` is the owner's voice and the free-text breed copy attributes the breed to the owner; sitter-side variants are needed (SIT-014). The experience intro « Leave anything blank that you are not sure about » (`sitterExperience.intro`, en:1278; fr « Laissez vide… » per the sitter-admin README) contradicts `admission.capability.required` « Answer every question: yes, no or never encountered » (en:2520). Confirmed by grep; which questions are mandatory on screen is unverified (SIT-013). | |

### 6.3 Admin

| Decision | Rule | Edge cases that change the UI |
|---|---|---|
| Shell | Keep the sidebar (16rem in the app, 232 px in the prototype; keep the app's) from 1024; below, a scrolling nav row **including the demo identity and the exit** (today the exit block is `hidden lg:block`, a baseline defect). No tick, thread or knot in admin; neutral paper ground. | Row scrolls to show the current tab; 320 px must not overflow. |
| Overview | Workload (« À examiner », « En cours d'examen ») set apart from the rest and from recent decisions; every count equals the rows it links to; no invented KPI. | Zero states are honest sentences. |
| List | Real table (headers) at ≥ 1024, labelled cards below; status chips with counts; search + wilaya + service; live count; clear; **qualitative summary only** (« Aucune erreur critique » / « 1 erreur critique »), no score. | Changing this changes `lot20:157`, which asserts the score in the list; the test is updated consciously. French `criticalCount_many` is ungrammatical (« d'erreurs ») and needs a fix. |
| Dossier | Sticky section index (current has `aria-current`), sticky decision rail at ≥ 1024, in the flow below. Private details separate from the public preview; every specimen labelled « Spécimen fictif » and the expiry date outside the stamp band (baseline overlap at 320, 390, 1440). Score after the critical-mistake summary with the no-pass-mark note; wrong answers first. | Opened dossier whose application was decided in another tab: the write returns a `conflict` (info tone); incomplete dossier shows the missing section, not a blank. RTL order mirrors. |
| Decisions | Only `TRANSITIONS`: start review; accept, request corrections, refuse. Prerequisites stated up front (all checks ticked; reason ≥ 3 characters; justification ≥ `JUSTIFICATION_MIN` 15 after a critical mistake); a confirmation dialog repeats the consequence and reason; a busy guard blocks a second activation; the form is removed afterwards. Suspend and reinstate each need a stated reason and a confirmation. | **D16 (PROPOSED):** the prototype shows eight filled terracotta « Suspendre » pills in the sitters list. Recommend a quiet row action that opens the dialog, with the filled terracotta commit inside the dialog. |
| Session | Fictional identities, a visible no-security notice, local session, exit, separate from any account. | Direct route and refresh behaviour are unverified. |

## 7. Conflicts between the route inventory and the approved system

| # | Conflict | Minimum resolution |
|---|---|---|
| C01 | `/start` needs a session; role choice must precede the account | D01 and D02: carry the choice in `next`; keep `/start` as the fallback. |
| C02 | `/register?start=` exists only in the prototype | Not adopted (D01). |
| C03 | `/messages/:id` is outside `Layout`; split view needs the header and bars | D05, no new route. |
| C04 | `FlowScreen` serves ~30 routes and e2e lots assume its structure | Keep its props, add `variant`, migrate in increment 1 and update lots 02 to 20 in the same change. |
| C05 | Pinned and sticky bars break under a `transform` ancestor | One rule (§3); new e2e check that a pinned bar stays at the viewport bottom after arrival. |
| C06 | One map instance mounted once and hidden; the split needs it visible | §5.3 mount rule; resize on show; context-loss handler. |
| C07 | App clusters zoom; prototype clusters open a stack | D11, spike in increment 3 with a defined fallback. |
| C08 | Selection is component state; the split needs it addressable | §5.1: sessionStorage keyed by the criteria address (D10). |
| C09 | The P05 map is drawn; no real MapLibre run proves sync, clusters or fallback | Increment 3 acceptance is on real MapLibre with `mockOpenFreeMap` and one live smoke (`e2e/openfreemap-smoke.mjs`, not run in baseline). |
| C10 | Prototype request has a message step and four routes; app has a summary and `/when` | D14: keep the app's model, no message step. |
| C11 | Contract §4.7 Segmented uses `aria-pressed`; the app's Demandes/Messages control is a tablist with `?tab=` | Keep the tablist for tabs with panels; use the pressed group only for Liste/Carte. |
| C12 | Prototype Compte opens Paramètres | D08: app routes stand. |
| C13 | Prototype version/build split assumes build-time injection; app has `APP_VERSION = "1.0"` | **D17 (PROPOSED):** inject branch and date at build (`vite.config.ts` `define`, a config change needing approval) or edit a constant by hand (rejected: it caused OWN-018). |
| C14 | Admin list shows the score; lot20:157 asserts it | Update the assertion with the change (ADM-R04). |
| C15 | Admin exit and demo identity hidden under 1024 | Move into the phone nav row (§6.3). |
| C16 | Prototype copy exists in fr and ar only for entry and sitter-admin; English missing; Arabic composed strings unreviewed | D18: add en, then a translator review before ship; `check:locales` as gate. |
| C17 | Privacy copy denies third parties while tiles load from OpenFreeMap (OWN-017) | New text from the shared-spaces prototype (`x.leaves.*`, `x.policyLocation`) after the QA network trace; add MapLibre and map data to `LICENSES`; « OpenMapTiles » and « OpenFreeMap » terms are marked « to verify » in the prototype and must not be shipped unverified. |
| C18 | Hero derivatives of the new master do not exist | Dependency of increment 2 (D04). |
| C19 | Data export and copy-message exist in app Settings (code) | Kept as is; restyled only. |
| C20 | Hub hides completed private fields (SIT-009) | None found beyond §6.2; the lock rule must be read before wording. |

No conflict was found with `SessionGate`/`PUBLIC_PATHS` (no new route), the honesty rules, the 8-token type scale, or the space grounds, provided D01 is adopted.

## 8. Phase 09 increment order

Each increment ends with `npm run typecheck`, `lint`, `check:locales`, `test:unit`, the affected e2e lots updated (not deleted), `node e2e/audit-layout.mjs`, and captures at 320, 390, 768, 1280, 1440 in fr, en and ar (RTL), with reduced motion where motion is touched. Missing evidence is reported, not passed. Safari and Firefox are untested in all evidence so far.

| # | Increment | IDs | Notes |
|---|---|---|---|
| 1 | Shared tokens, primitives, shells | ADM-R11, OWN-002 (= SIT-002), OWN-015, ADM-R12 (gates start) | 8-token type scale; Rail, Knot, Tick, Thread, pill variants (add `ending`), dialog/sheet primitive, Segmented, SaveFeedback and DemoNotice restyle; `FlowScreen` variants; Layout bars; the picker primitive. Check all three grounds and RTL. |
| 2 | Public | OWN-001, OWN-003 | `/welcome` hero + chapters, `/start` fallback, `next` carry; needs hero derivatives; OTP copy first. |
| 3 | Owner | OWN-004, 005, 006, 007, 008, 009, 010, 011, 012, 013 | Discovery first (MapLibre spike for D11), then profile, request, Demandes, Need and PetEdit forms. |
| 4 | Sitter | SIT-001, 003, 004, 005, 006, 007, 008, 009, 010, 011, 012, 013, 014 | SIT-013 copy first (P1); hub rail; admission steps; sitter feed (OWN-008 sitter part); sitter Demandes. |
| 5 | Admin | ADM-R01 to R10 | Shell, overview, list, dossier, decisions, sitters, reviews, session; update `lot20:157`. |
| 6 | Cross-role and localization | OWN-014, OWN-016, OWN-017, OWN-018 | Messages split, Settings shell, privacy and licences, version/build. OWN-017 and OWN-018 are copy-only and may be **pulled forward** once the network trace exists. English and translator review for every composed string. |

## 9. PROPOSED decisions the parent must take in Phase 08

D01 role-choice carrier (`next`) · D02 keep `/start` as fallback · D03 chapters on a device with an account (needs QA) · D05 Messages split route · D06 `/settings` at ≥ 1024 · D07 draft pointer in Reçues · D09 do not merge clarification into Messages · D10 selection in sessionStorage · D11 cluster stack vs zoom (spike) · D12 profile with no service · D13 CTA wording · D14 no message step · D15 rate at proposal time · D16 suspend control · D17 build identifier injection · D18 English and translator review. D04 and C18 are dependencies, D08 is settled by code. (D04 and D08 are not open decisions; the numbering stays so references hold.)

Missing inputs, stated: no browser evidence exists for the P05 prototypes outside their own Chromium captures; no real-MapLibre run; no network trace; no English captures; no touch, screen-reader, Safari or Firefox evidence; the Need pages, Auth, Account and several sitter pages were not opened.
