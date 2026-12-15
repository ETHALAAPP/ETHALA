# P05 — owner space (direction « Le Fil »)

Three standalone screens of the owner journey, composed in the direction chosen at Gate A (2026-12-11, code-led): Explorer → public profile → request. Vanilla HTML/CSS/JS, `file://` only, no network, no dependency. Everything here is **PROPOSED**: nothing in this folder is approved or shipped.

| File | Role |
|---|---|
| `discovery.html` | Owner Explorer for Rex (Accueil › Explorer les pet-sitters), list + map |
| `profile.html` | Public profile of Amina B. (`/sitters/:id`, focus screen, no main nav) |
| `request.html` | Request wizard (FlowScreen: own back, own action bar, no site chrome) |
| `kit.js`, `owner.css` | Shared helpers (i18n, money/dates, icons, focus trap, modal) and primitives for the three screens |
| `capture.cjs` | Captures (37 PNG in `captures/`) with overflow and console-error report |
| `interactions.cjs` | 26 scripted interaction checks (all PASS on the last run) |

## How to open

Open the files directly in Chromium from the checkout (`docs/design-studio/prototypes/p05-composition/owner/…`). Add `?lang=ar` to any address for Arabic (`<html dir="rtl" lang="ar">`); links keep it.

- **Explorer**: `discovery.html`. Chips (Rex, service, Alger, Filtres) open one filters sheet at their group. Select a row or a map cartouche. Zoom out (−) to see cartouches gather into a cluster; zoom in (+), then « Rechercher dans cette zone » to filter by the visible area (chip « Zone de la carte », × to remove). Below 1024 px, `Liste / Carte` switches the view with the same state. The « États » button (bottom corner, prototype chrome) toggles **Carte indisponible**, **Un profil sans information sur la nourriture** and clears the stored state.
- **Profile**: `profile.html?id=amina-b&care=boarding` (or `care=walk`). Other ids show an honest stub that leads back to the results.
- **Request**: `request.html?sitter=amina-b&care=boarding&zone=alger&pet=rex`. Optional `from`, `to` (or `day` for a walk) as `YYYY-MM-DD` and `step=1…4`. `&demo=draft` seeds a restored draft whose end date is before its start date (press « Continuer » to see the error). « États » toggles **Clavier ouvert (simulation)** and loads the example draft.
- **Round trip**: in the Explorer, select a sitter and follow « Voir le profil »; « Retour aux résultats » restores the selection, the list scroll and the view, and puts focus back on the link you left from (`sessionStorage` key `ethala.p05.owner.explore`).
- Captures and checks, from the repo root: `NODE_PATH=$(npm root -g) node docs/design-studio/prototypes/p05-composition/owner/capture.cjs [filter]` and `… /interactions.cjs`.

Storage used: `sessionStorage` `ethala.p05.owner.explore` (Explorer state, validated on read), `localStorage` `ethala.p05.draft.request.amina-b` (request draft, validated on read, cleared on send or « Effacer ce brouillon »). Dates are computed from today: Amina's declared unavailability is today + 18 … + 25 days.

## Requirements addressed

| Screen | IDs | How |
|---|---|---|
| `discovery.html` | **OWN-007** | One modal sheet for criteria and filters: side panel ≥ 720 px, bottom sheet below; focus trap, Escape, focus restore to the chip; « Réinitialiser » and « Voir les résultats » always visible (footer pinned). |
| | **OWN-008** | Desktop split: list (cols 1–5) scrolls on its own, map (cols 6–12) stays. Query, filters, map area, count and selection are one state shared by the list and the map's cartouches (Gate B: no preview card, no members popup); selection survives the Liste/Carte switch on mobile; profile return restores state and scroll; map failure keeps every result in the list. |
| | **OWN-009** | A cluster cartouche opens its members as a stack of the same cartouches, by mouse, keyboard (Enter/Space, Escape back to the cluster) and touch. A cluster holding the selection is marked current; on a wide map it opens after a list pick, on a phone it stays closed and the strip under the map names the selection. |
| | **OWN-010** | Cards scan as name › place › quote › service rates with units › fit status (icon + words) › provenance + « Exemple »; active criteria shown as chips; count « 4 pet-sitters »; initials only, no photos, no badges beyond the fixture mark. |
| | OWN-015 (partial) | Accueil visible and current in the desktop nav (`--primary-soft`), Mes animaux / Explorer reachable from Accueil, bottom bar Accueil · Demandes · Messages · Compte on mobile. No desktop sidebar or dashboard. |
| `profile.html` | **OWN-011** | Desktop two columns: content (cols 1–7) and a sticky « Votre demande » panel (cols 9–12) with the search context and the action; mobile fixed bottom bar with the context line, page padded so nothing hides under it. |
| | **OWN-012** | The searched service comes first, marked « Votre recherche », with its unit (« 1 200 DA par nuit », « 600 DA par promenade »); panel and bar carry Rex · service · Alger · rate into `request.html`. |
| `request.html` | **OWN-005** | Grouped fields with label, help, « obligatoire » / « facultatif »; inline errors on Continue (`aria-invalid`, `aria-describedby`, focus on the first invalid field); native date inputs (justified: platform picker, keyboard and screen-reader support, `min` = today). |
| | **OWN-012** | Service, dates and rate with unit carry from the profile into every step and the final summary; URL is the source of truth (`sitter, care, from, to, zone, pet, step`). |
| | OWN-006 (back/cancel/resume part only) | Contextual back names its destination; « Quitter » asks first and keeps the draft; the draft resumes with a « Brouillon restauré — pas encore envoyé » notice. |
| | OWN-013 (draft part only) | A restored draft is announced as not sent and can be cleared; the Demandes list itself is not in this folder. |

Not addressed here: **OWN-004** (species grid and breed search: the request offers only the saved Rex), **OWN-014** (Messages split view) and **OWN-016** (settings shell). They belong to other P05 folders or later work.

## Decisions taken (all PROPOSED)

1. **Cluster opens its members as a stack of cartouches** instead of zooming. The app only zooms (`getClusterExpansionZoom`). Chosen because a zoom on two adjacent communes does not separate them reliably, and a stack of buttons is operable by keyboard and screen reader. Cartouches are placed greedily inside their commune's circle and only gather when no free spot is left.
2. **Zoom buttons work on the drawn map**, and selecting a sitter pans the map so its marker is visible (needed on the narrow mobile map). Geography never mirrors in Arabic.
3. **One filters sheet** opened by each chip at its own group (animal, service with result counts, owner zone, maximum price with unit).
4. ~~Preview card over the map~~ — **removed at Gate B** (2026-12-11). The map carries only compact cartouches: initials avatar, name, commune, asked rate, and a food icon (provided / not provided / not stated, `foodProvided` true / false / null), each spelt out in the button's name and in the key under the map. Details live only in the list column.
5. **Thread grammar**: Explorer shows only the tick beside the ink-outlined selection (row, marker and zone); profile and request show none. The request's progress bar is **ink, not terracotta**, so it cannot be read as the thread.
6. **Status words**: « Accepte ce type d'animal » (success, check icon) and « À confirmer avec ce pet-sitter » (warning, dashed question icon), never colour alone.
7. **Profile action wording** is « Envoyer une demande » as briefed; the app key `profile.cta` says « Demander une garde ». One of the two should be chosen.
8. **Request has four steps** (Animal, Type de garde, Dates, Message et envoi). The **message step is PROPOSED**: the app sends no free message with a request (clarification is a separate local thread). The message is said to stay in this browser.
9. **Desktop request** has a steps list (number, name, chosen value, status word; completed steps are buttons back) beside a 640 px stage; mobile replaces it with a one-line context. Step 1 drops the « Retour » pill because the top back already leads out.
10. **Dates rules**: end must be after start (a boarding is at least one night); a period overlapping the declared unavailability is refused with the app's own copy; a walk has one date.
11. **URL beats draft**: the draft only fills what the URL does not carry (message, dates typed earlier, step when none is given).
12. **Mobile action bar** is sticky to the bottom and rides above the keyboard (`visualViewport` → `--kb`); the simulation shows it above a 260 px keyboard with the focused field still visible.
13. **Confirmation** uses the app's sent copy plus `help.q.booking` (« Une demande acceptée est-elle une réservation ? Non… »); « Voir ma demande » is disabled with the reason « Écran hors du périmètre de ce prototype. »

## Gate B refinement — 2026-12-11

The user asked for compact map cartouches, details only in the list, two-way sync between list, map and filters, and no overlays without purpose (`docs/design-studio/GATE-B.md` §9). What changed in `discovery.html`:

- **Map**:
  - Only cartouches, plus a cluster cartouche (« 2 pet-sitters · Hydra · Cheraga · 1 200 DA – 1 500 DA ») when two cannot both be placed.
  - The preview card, the members popup and the on-map note are gone.
  - The privacy note and the food key sit **under** the map.
- **List → map**: a hover lights the cartouche (or its cluster); a selection presses it, shows the tick and pans it into view.
- **Map → list**: a hover lights the row; a selection selects the row and scrolls it into view.
- **Filters → map**: the results refit the camera unless the reader has moved it.
- **Map → filters**: after a zoom, « Rechercher dans cette zone » turns the visible area into a filter, shown as a chip; the chip's × removes it. A tap on the map's background clears the selection.
- **Rows** read name + asked rate on one line, then place and food, then a two-line quote, then fit status and other rates, then provenance and the link.
- **Phones**:
  - No stack opens unasked.
  - The strip under the map names the selection (« Voir le profil », « Voir dans la liste »).
  - An open stack keeps clear of the zoom control on either side (it sits on the left in Arabic).

Checks: `interactions.cjs` passes 43 checks with 0 failures on 2026-12-11. They cover:
- the boxes inside the map, with no overlap;
- no overlay;
- food in the names;
- both hover directions and selection;
- the filters;
- zoom → area → chip → clear;
- a background tap;
- food unknown;
- at 390, FR and AR: the reveal, clearance from the zoom control, the strip, cluster keyboard, and a selection that persists.

Captures `discovery-*` include `-cluster`, `-area`, `-hover`, `-food-unknown`, `-filters` and `-390-ar-map-open`.

## Strings

Every display string goes through `kit.js` `t()`. Keys without a `c.` prefix are the app's own keys with the app's own fr/ar values (313 checked against `src/locales/fr.json` and `ar.json` on the last run, 0 differences). Some are reused outside their original screen: `register.progress` (« Étape {{current}} sur {{total}} »), `tracking.state.*` (step status words), `clarify.labelOwner`, `help.q.booking.*`. Fixture texts (headlines, bio, limits, home description) come from `src/data/demo-sitters.ts`.

**Composed strings** carry `data-composed` (or `data-composed="aria"` for an accessible name) in the DOM. The Arabic versions are mine and need a translator's review.

`discovery.html`: c.titleDiscovery « Explorer les pet-sitters — ETHALA · P05 » · c.skip « Aller aux résultats » · c.homeLabel « ETHALA — Accueil » · c.criteria « Votre recherche » · c.srPet « Animal : » · c.srCare « Type de garde : » · c.srZone « Zone : » · c.wilaya « Alger » · c.display « Affichage » · c.resultsList « Résultats » · c.zoomGroup « Zoom » · c.mapPrivacy « Chaque pet-sitter n'indique qu'une commune ou une wilaya, jamais une adresse. » · c.pagerLabel « Pet-sitters de cette zone » · c.pagerPrev « Pet-sitter précédent dans cette zone » · c.pagerNext « Pet-sitter suivant dans cette zone » · c.selected « Sélection : {{name}} » · c.states « États du prototype » · c.statesShort « États » · c.statesNote « Commandes de démonstration, pas une fonction de l'app. » · c.stateMapFail « Carte indisponible (échec du chargement) » · c.stateClear « Effacer l'état enregistré » · c.unbuilt « Écran hors du périmètre de ce prototype. »

`profile.html`: c.titleProfile « Amina B. — ETHALA · P05 » · c.declaredF « Informations fournies par la pet-sitter » · c.speciesInline.dog « chiens » · c.demoBody « Cette personne n'existe pas. Tout ce qui figure sur cette page est un contenu d'exemple écrit pour cette démonstration. ETHALA n'a rien vérifié. » · c.yourSearch « Votre recherche » · c.unavTitle « Indisponibilités déclarées par la pet-sitter » · c.wilaya « Alger » · c.send « Envoyer une demande » · c.stubTitle « Prototype : seul le profil d'Amina B. est construit. » · c.stubBody « Les autres profils ne sont pas dessinés dans cette preuve de composition (P05). Revenez aux résultats : votre sélection et votre position y sont conservées. »

`request.html`: c.titleRequest « Demande à Amina B. — ETHALA · P05 » · c.wilaya « Alger » · c.place « Hydra, Alger » · c.recap « Récapitulatif » · c.quit « Quitter » · c.quitAria « Quitter la demande » · c.backTo « Retour : {{dest}} » · c.profileOf « Profil d'Amina B. » · c.stepsLabel « Étapes de la demande » · c.stepMessage « Message et envoi » · c.required « obligatoire » · c.endBeforeStart « La date de fin doit être après la date de début. » · c.messageHelp « Présentez Rex en quelques mots. Le message accompagne la demande et reste dans ce navigateur. » · c.editAria « Modifier : {{what}} » · c.demoSend « Prototype : la demande n'est envoyée à personne. » · c.draftTitle « Brouillon restauré — pas encore envoyé » · c.unbuilt (as above) · c.leaveTitle « Quitter la demande ? » · c.leaveBody « Votre brouillon reste sur cet appareil, pas encore envoyé. Vous pourrez reprendre là où vous en étiez. » · c.leaveStay « Continuer la demande » · c.kbLabel « Clavier simulé » · c.states / c.statesShort / c.statesNote (as above) · c.stateKb « Clavier ouvert (simulation) » · c.stateDraft « Charger un brouillon d'exemple » · c.seedMessage (example draft message).

Notes on wording:
- « la pet-sitter » (feminine, for Amina) is composed; the app keys around it say « le pet-sitter » / « ce pet-sitter ». The app has no gendered variant, so both agreements appear on one page.
- `request.when.intro` renders « du profil de Amina B. » without elision; it is the app's string.
- « Cheraga » follows the geography dataset, not FIXTURES « Chéraga ». Nadia's at-home service uses the app key `care.atOwner` « Garde à mon domicile ». Youcef is « À confirmer » as FIXTURES asks, although the app data would confirm him.
- In French « pet-sitter » is drawn with a non-breaking hyphen so it never splits across lines.

## Defects fixed after viewing the captures

Explorer: invalid shadow syntax with the space-separated `--shadow-tint`; the view switch squeezed at desktop; preview zone line wrapping beside the pager; « pet-sitters » breaking at the hyphen; mobile prices wrapping to the start; « États » covering content on phones (now a 44 px icon); **zoom buttons that did nothing** (now work, disabled at the limits); **selected marker off-screen on the mobile map** (now panned into view); **Arabic attribution covering the privacy note**; **Arabic pager reading « 2 / 1 »**; **mobile filters sheet with unreachable « Réinitialiser » / « Voir les résultats »** (footer now pinned, body scrolls).
Profile: the mobile bar's rate and unit laid out side by side (class clash).
Request: page action-bar styles leaking into the leave dialog; **18 px horizontal overflow at 320 px** on the service cards; title repeated in the aside, the heading and the summary; Arabic step values aligned to the wrong side and the back label's « Amina B. » bidi order; a sent-confirmation string that differed from the app's (non-breaking spaces); the draft overriding the URL.

## Known limits and defects left

- The map is a drawn placeholder in the spirit of OpenFreeMap Positron, not MapLibre; zones and positions are illustrative. Clusters, zoom and pan are simulated.
- Only Amina B.'s profile is built; the others show an honest stub.
- Native date inputs show the browser's own format: headless Chromium displayed `mm/dd/yyyy` even with a French context locale. In a French or Arabic browser the format follows that browser, not the page language.
- Full-page captures at 390 px show the sticky action bar mid-page; that is the screenshot method, the viewport captures show it at the bottom.
- At 320 px the Explorer view switch wraps to two lines and the profile's place line wraps; nothing overflows (checked at 320 on all three screens).
- The « États » panel and the simulated keyboard are prototype chrome and can overlap content in a corner.
- The selection tick stays beside the selected row when the map is unavailable.
- Impeccable detector (`detect --json` on the three pages and `owner.css`): `cream-palette` flags the approved owner ground `#F5E7D6`; `design-system-font` flags Readex Pro, the app's font, missing from `DESIGN.md` typography; `nested-cards` flags the preview card over the map panel; `cramped-padding` flags the request action row; plus advisory radius, font-size and colour notes against `DESIGN.md`. Judged not to be defects of this proof; recorded, not fixed.

## Not tested

- Screen readers (VoiceOver, TalkBack, NVDA, JAWS): names, roles and live regions are set but no reader was run.
- Safari and Firefox: only Chromium (Playwright) was used. `@starting-style`, `:has()`, `overflow: clip` and `dvh` need checking there.
- Real touch devices and real virtual keyboards: the keyboard is simulated; the `visualViewport` path is untested on a phone.
- Forced-colors mode, 200 % zoom, reduced motion as rendered (the CSS rule exists; no capture), the native date pickers' own dialogs, performance.
- Arabic composed strings have not been reviewed by a translator.
