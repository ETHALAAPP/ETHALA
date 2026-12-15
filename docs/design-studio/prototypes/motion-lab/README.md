# Motion Lab — « Le Fil » (ETHALA 1.5, P06)

An isolated, executable motion proof for the direction chosen at Gate A. **Prototype only. It is not shipped, not integrated and not approved.** The spec is in `MOTION-SPEC.md` (all PROPOSED).

**Status: UNTESTED.** The author could not render a browser. No frame rate, timing or smoothness is claimed. Every duration here is a design value, not a measurement.

## Open

Open `docs/design-studio/prototypes/motion-lab/index.html` from this checkout in Chromium (`file://` works). It loads `../p03-directions/shared/base.css`, which pulls Readex Pro from `node_modules/@fontsource-variable/readex-pro`, so run `npm i` first, otherwise the page falls back to system fonts. Art and logo come from `src/assets/` by relative path. There is no network access, no external script and no tracking.

URL parameters for scripted captures:
- `?reduced=1` sets `html.reduce-motion` (the app's own in-app class) before first paint.
- `?lang=ar` opens the signature and the rail in Arabic (RTL).
- Both together: `?reduced=1&lang=ar`.

The real `prefers-reduced-motion` media query is honoured as well, for example with Playwright's `page.emulateMedia({ reducedMotion: "reduce" })`.

The global header has « Mouvement réduit (simulé) » (`aria-pressed`) and shows the system preference.

Script API: `window.motionLab.replay(id)`, `.setReduced(bool)`, `.setLang("signature"|"rail", "fr"|"ar")`, `.signatureRunning()` and `.sections`. `html[data-motion-ready="true"]` is set once the lab is initialised.

## What each section proves

| Section id | Proves | Controls |
|---|---|---|
| `#signature` | « Passer le fil » on the real P03 /welcome composition. The thread is drawn once (1.2 s), the art rises in sequence, and the sequence ends at 1.6 s. The pills and role links respond during the draw (the status line logs it). The path is recomputed on resize, font load or language change without restarting. The sequence finishes when the stage goes offscreen or the tab is hidden. It is drawn at rest under reduced motion. RTL mirrors the geometry but not the art. Anchors are measured from offsets, so the 14 px entrance transform does not skew them (the P03 fix). | Rejouer, FR / العربية (RTL), the in-stage language button |
| `#selection` | One selection at both ends: the row's ink outline, the marker's ink fill, the zone outline, and terracotta ticks with a 60 ms far-end stagger. Re-selection retargets. From the map, only the list's own scroller moves. Liste / Carte appears below 1024 px and keeps the selection without replaying. | Rejouer depuis la liste, Rejouer depuis la carte |
| `#sheet` | Filtres: a bottom sheet in a narrow frame and an inline-end panel at ≥720 px (container query). It opens in 240 ms and closes in 180 ms with transitions, so it reverses mid-flight. Focus goes to the title, Tab is trapped, the background is `inert`, Escape closes, and focus returns to « Filtres » immediately. | Rejouer (ouvrir), Test d'interruption (closes at +100 ms) |
| `#save` | « Enregistrement… » appears only after 150 ms. « Enregistré » appears only after a read-back. A refused write keeps the input and focuses the failure group; only the first attempt animates. A second submit while pending is ignored. Editing clears « Enregistré ». | Résultat simulé (Rapide / Lent / Stockage refusé), Rejouer |
| `#rail` | The Évaluation knot fills from half to full only after a simulated stored save and read-back. On refusal nothing moves and SaveFeedback appears. The status word changes at once. The current highlight moves by opacity. The locked publication segment is neutral `#5F6E69`, dotted and labelled « Verrouillé ». The rail line never animates. | Simuler : évaluation terminée, Résultat simulé, Rejouer, FR / العربية (RTL) |
| `#tabs` | The bar capsule and the segmented capsule move by `translateX` only (equal shares) with `--nav-dir`. The panel fades by opacity. The segmented control has roving tabindex, arrow keys that follow visual direction, and Home/End. A bar tab replays `page-in` on the caption. | Rejouer, Sens RTL |
| `#page` | The existing `page-in` with `backwards` leaves `transform: none`, so a `position: fixed` action bar stays anchored to the frame. « Comparer : remplissage both (fautif) » shows the failure (a lingering matrix, and the bar is pushed below the frame). Both checks are computed live. | Aller : profil / Demandes, Comparer both, Rejouer |
| `#loading` | Lazy map: no indicator under 300 ms. A spinner and « Chargement de la carte… » after 300 ms. The canvas fades in (200 ms). An honest failure with Réessayer, without stealing focus. The spinner pauses offscreen. The list is usable throughout. | Charger rapide / lent / échec, Rejouer (lent) |

Every section has a live `output[data-motion-status="<section>"]` describing the current state, for scripted assertions.

## `data-motion` hooks

`signature`, `signature-thread`, `signature-art-owner`, `signature-art-sitter`, `signature-art-sitter-mobile`. `selection`, `selection-list`, `selection-map`, `selection-live`, `select-row`, `select-marker`, `select-tick`. `sheet-frame`, `sheet-trigger`, `sheet`, `sheet-backdrop`. `save`, `save-button`, `save-status`, `save-failure`. `rail-scope`, `rail`, `rail-knot-assessment`, `rail-detail`. `tabs-scope`, `tab-bar`, `tab-capsule`, `segmented`, `segmented-capsule`. `page-frame`, `page`, `page-action-bar`. `map-loader`, `map-canvas`, `map-loading`, `map-error`.

Controls carry `data-motion-control="<id>"`, for example `signature-replay`, `sheet-interrupt`, `save-mode`, `rail-complete`, `tabs-rtl`, `page-faulty` and `load-slow`. `data-replay="<section>"` buttons call the same functions as `motionLab.replay`. `.sig[data-motion-state]` is `running` or `rest`.

## What is simulated

- All storage. The save and rail outcomes are chosen by the lab's radio buttons; nothing is written anywhere. The DemoNotice says so at full weight.
- The map is a drawn placeholder (no MapLibre, no tiles), with commune-level zones only. Each fixture sitter has its own zone, which deliberately avoids P03's unresolved « 1 / 2 » cluster.
- The map « load » is timers (150 ms, 2 s, or failure at 1.2 s).
- Route changes in (f) and (e) replace an element, as a router key would. Nothing navigates.
- Focus trap and `inert` in (b) are scoped to the frame. In the app, Radix makes the whole page inert.
- Product actions (« Ouvrir un compte », « Continuer l'évaluation », « Demander une garde à Amina B. ») do nothing beyond logging. The rail's completion is a lab control, never the product pill.

## Copy provenance

The French comes from `fr.json` and `shared/FIXTURES.md` (« 10 questions, en une seule fois. », « document fictif de démonstration », the save strings, « Chargement de la carte… », « Voir les résultats » is not used, « Appliquer », « Réinitialiser »). The Arabic signature strings and `save.*` come from `ar.json`, and the tab labels from P03.

**COMPOSED, needs a translator:** the rail's AR status words and header lines (from P03), « متابعة », « جارٍ الحفظ… », and « 10 أسئلة، تُجاب مرة واحدة. ».

**Placeholder FR:** « Continuer » (the Identité action after completion), « Type de garde » (legend), the Notifications panel text, « Présentation » as the field label, and « Une acceptation n'est ni une réservation ni un paiement. ».

## Known limits

- Untested in any browser. The parent must capture before any claim is made. Safari and Firefox are untested; `pathLength` together with `stroke-dasharray` has had engine bugs in older Safari.
- `stroke-dashoffset` repaints each frame during the draw. This is unmeasured; see the fallback in the spec.
- The mobile /welcome still downloads the hidden desktop sitter image (inherited from P03).
- The selection section and the sheet are French and LTR only. The tabs section's « Sens RTL » swaps the tab labels only; the panel bodies stay French and are marked `lang="fr"`.
- The `boarding-1200.webp` intrinsic size is declared as 1200×800 without checking. If its ratio differs, the reserved height in (f) shifts slightly; this does not affect the check.
- No drag-to-dismiss on the sheet. If one is added, it must be an alternative to the buttons.
- The lab's « Rejouer » waits (250–300 ms) exist only so viewers can see the before state. They are not product waits.
