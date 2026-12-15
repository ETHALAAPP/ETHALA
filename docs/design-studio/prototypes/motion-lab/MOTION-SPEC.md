# ETHALA 1.5 — Motion spec for « Le Fil » (P06, PROPOSED)

Status: **PROPOSED**. Direction « Le Fil » was chosen at Gate A (2026-12-11). This motion plan is not approved, and nothing here is shipped. Gate B and the motion reviewer still apply. No figure in this file is a measurement: durations are design values, and frame-time targets are goals. Executable proof: `index.html` in this folder.

Binding inputs: the direction contract (`.impeccable/surfaces/src-pages-index-tsx.md`), the P03 prototype `le-fil/` and the guardian ruling `brand-identity-lab/GUARDIAN-RULING.md`. The ruling requires that the thread be decorative and `aria-hidden`, that a tick never stand alone as a selection cue, that locked segments be neutral `#5F6E69`, and that Operate screens carry only the tick and the rail.

## Thesis

**Care is passed from hand to hand, and motion shows the hand-over once.** On `/welcome` the thread is drawn a single time from the account action to the sitter's hand. Everywhere else motion only confirms: the thread's two ends appear on a selection, a knot is tied after a stored save, a capsule follows a tab. Expressive motion lives in one place. Operate motion stays short, interruptible and truthful.

## Hard rules (apply to every row)

1. No scroll hijacking, no pinning and no scroll-linked timelines.
2. No forced wait. Every action is live from the first frame, and there is no minimum spinner time.
3. No blocked input. A pending save prevents only a duplicate submit (`aria-disabled`); fields stay editable.
4. No flashing: nothing alternates luminance more than 3 times per second, and there is no shimmer or shake.
5. Nothing essential is hover-only. Hover adds tint, never function.
6. No fake success. « Enregistré », a filled knot or « Terminé » appears only after the stored record is read back.
7. Animate only `transform` and `opacity`. Listed paint-only exceptions are named per row; no layout property (`width`, `height`, `top`, `margin`…) is animated, except one exception flagged in (e).
8. No transform left on a page after arrival (`page-in` fills `backwards`).
9. Reduced motion is honoured for both the system query and the in-app `html.reduce-motion` class. CSS falls to 0.01 ms (the app's rule). WAAPI and JS-driven motion check `reduced()` and jump to the end state.
10. Operate durations stay within 120–240 ms. The signature is ≤ 1.6 s in total.
11. Text carries every state. Motion, colour and the terracotta tick are never the only cue.

## Tokens and mapping onto the existing app (PROPOSED)

| Token | Value | Maps to |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | tailwind `ease-out` (existing) |
| `--ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | tailwind `ease-drawer` (existing) |
| `--ease-draw` | `cubic-bezier(0.65, 0, 0.35, 1)` | **new**, signature thread only |
| `page-in` | 220 ms, opacity 0.01→1, Y 6→0, `backwards` | existing keyframe/animation, unchanged |
| `pop` | 180 ms, opacity 0→1, scale 0.85→1 | existing, reused for the saved check |
| `fade-in` | 220 ms, opacity 0→1, Y 6→0 | existing, reused for the first SaveFeedback |
| `rise-in` | opacity 0.01→1, Y 14→0 | existing keyframe (index.css), reused for the welcome art with new durations |
| `status-in` | opacity 0.01→1 | **new**, for text that replaces text (status word, tab panel, map error) |
| `thread-draw` | `stroke-dashoffset` 1→0 on `pathLength=1` | **new**, signature only |
| `welcome-settle` | scale 1.04→1, 1.4 s | **retire** with Le Fil (the landscape scene is no longer the entry art) |
| Sheet `slide-in/out-*` (tailwindcss-animate, 300/200 ms) | → CSS transitions 240/180 ms | **change**: transitions reverse mid-flight, keyframes do not |

## Storyboard by priority

| Priority | ID | Surface | Mode |
|---|---|---|---|
| 1 | Signature « Passer le fil » | `/welcome` | Persuade |
| 2 | (a) list↔map selection | owner Explorer, sitter feed map | Operate |
| 3 | (c) save feedback | every `useSave` / `useAction` form | Operate |
| 4 | (d) admission rail knot | sitter admission hub | Operate |
| 5 | (b) filter / explore sheet | `ExploreSheet`, `LocationSheet` | Operate |
| 6 | (e) tabs and segmented | `WorkspaceNav`, `Segmented` | Operate |
| 7 | (f) page arrival | every routed screen | Operate |
| 8 | (g) map loading | `MapLibreMap` lazy chunk | Operate |

---

## Signature — « Passer le fil » (`/welcome`)

- **Purpose.** Tell the product story in one gesture: a person and animals are already linked, and the thread passes from the account action to a sitter's hand. It is the only expressive motion in the app.
- **Trigger.** First display of `/welcome` in a session, after the path is computed from layout (synchronously at mount, then recomputed on font load, image load and resize). PROPOSED: once per session (`sessionStorage`). Later visits in the same session draw at rest.
- **Start state.** Copy, headline and both pills are fully visible and interactive from frame 1. They are never animated. The thread is undrawn (`stroke-dashoffset: 1`). The art is at opacity 0.01, 14 px low.
- **End state.** The thread is fully drawn with no dash array, and the art is at rest with no transform.
- **Choreography (desktop ≥1024 and mobile):**

| Element | Delay | Duration | Easing | Properties |
|---|---|---|---|---|
| Thread | 150 ms | 1 200 ms (ends 1 350) | `cubic-bezier(0.65, 0, 0.35, 1)` | `stroke-dashoffset` 1→0 |
| Owner art | 250 ms | 700 ms (ends 950) | `cubic-bezier(0.23, 1, 0.32, 1)` | opacity 0.01→1, translateY 14→0 |
| Sitter art (desktop), or sitter art below (mobile) | 800 ms | 800 ms (ends **1 600**) | `cubic-bezier(0.23, 1, 0.32, 1)` | opacity 0.01→1, translateY 14→0 |

  The thread lands at 1 350 ms, when the sitter is about 97 % settled, so it meets a hand that is already there. P03 had the sitter at 850 + 800 = 1 650 ms. This plan retimes it to 800 ms to respect the ≤ 1.6 s cap. PROPOSED.
- **Geometry (implementation note).** Reuse P03's path builder (`leaf`, the `u` space, `U()` mirroring) unchanged. **Measure anchors with offset geometry (`offsetLeft/Top` chain), not `getBoundingClientRect`.** Rects include the art's live 14 px entrance transform, so P03 computed the hand anchor while the art was still displaced. The lab's `rel()` shows the fix.
- **Interruption and reversal.** Nothing waits for it, so there is nothing to skip. A click or keypress on the pills acts immediately, and the lab logs « Action reçue pendant le dessin ». Resize, font swap or a language change recompute `d` without restarting: `pathLength=1` keeps the progress normalised. It never reverses. Leaving the route cancels it.
- **Repeat and re-entry.** Once per session (PROPOSED). Back to `/welcome` in the same session draws at rest. The lab's « Rejouer » is lab-only.
- **Keyboard and touch.** The thread is `aria-hidden`, has no pointer events and takes no focus. Tab order and focus rings are unaffected. The thread sits behind the opaque copy block, so a focus ring is never crossed by it.
- **Offscreen start and stop (revised after QA D1).** If the stage is below the fold at load (top below 75 % of the viewport), the draw is **deferred**: it plays once, when the stage first intersects (threshold 0.25). A draw that has been seen and then leaves the viewport finishes (`finish()`, jump to the end state); returning does not replay it. `visibilitychange` → hidden finishes it too. Evidence: `captures/d1-recapture/`. PROPOSED.
- **Reduced motion.** No animation. The thread is drawn at rest and the art is visible at once, with the same final frame (no substitute fade). Switching the preference mid-draw finishes immediately.
- **RTL.** Geometry is computed in inline-start space and mirrored. The draw still starts at the pill and ends at the hand, so it follows reading direction. The art is never mirrored: in RTL the end anchor switches to the sitter's other hand (P03).
- **Performance risk: MEDIUM.** `stroke-dashoffset` is not composited; it repaints the path's bounds each frame for 1.2 s. The art moves on transform and opacity only (compositor; WAAPI promotes and releases the layers). Mitigations: one path, `pointer-events:none`, no filter or blur, and decoding is async. Target (goal, not a claim): no frame over 16.7 ms and no long task over 50 ms during 0–1.6 s on mid-range mobile with 4× CPU throttle. If the trace fails, the PROPOSED fallback is a 400 ms opacity fade of the whole thread (composited). LCP: the art starts at 0.01, not 0 (the app's existing `rise-in` convention). The headline is never hidden.
- **Guardian conditions kept.** The thread is `aria-hidden` and carries no state. It never runs under or over text, never touches a pill edge as an underline, and is the only thread on the surface. Operate screens get none.

---

## (a) List ↔ map selection

- **Purpose.** Confirm one selection state at both ends: the row in the list and the marker on the map are one thread with two ends.
- **Trigger.** Activating a row's name button or the row, a map marker, or the preview pager (prev/next). Selection follows activation, never focus or hover.
- **Start and end state.** Unselected: no outline, surface marker, tick at opacity 0 and `scaleX(0.3)`. Selected: the row gets a surface layer with a 1.5 px inset ink outline (a pseudo-element whose opacity animates), the marker gets an ink fill layer (opacity plus `scale(0.92→1)`) and a white label, and the zone gets an ink outline overlay (opacity). Terracotta ticks appear at the row's inline-end and on the marker's list side. Semantics: `aria-pressed="true"` on the row button and the marker, plus a polite status line « Amina B. · Hydra — sélection ».
- **Timing.**

| Part | In | Out | Easing |
|---|---|---|---|
| Row outline layer, marker ink layer, zone overlay | 160 ms | 120 ms | `ease-out` |
| Tick, near end (the side touched) | 180 ms | 120 ms | `ease-out`, `scaleX 0.3→1` from the thread's side |
| Tick, far end | 180 ms after **60 ms** (total 240) | 120 ms | `ease-out` |
| Marker press (`:active`) | 120 ms, scale 0.96 | — | `ease-out` |

  Exception (paint only, no layout): the marker label `color` transitions with the fill layer, on an element of 44 px or less.
- **Interruption and reversal.** CSS transitions retarget from the current value, so rapid selection never queues. Deselect is a faster exit (120 ms, no delay).
- **Repeat and re-entry.** A selection already present on mount, after returning from a profile or after Liste↔Carte, is drawn at rest. Elements coming from `display:none` do not transition. Nothing replays on a view switch.
- **Scrolling.** From the map, only the list's own scroller is moved (`block: nearest` equivalent), smooth by default and instant under reduced motion. The page itself never scrolls. Focus stays on the activated control and never jumps to the other end.
- **Keyboard and touch.** Markers and row buttons are real buttons with 44 px targets, Enter/Space and visible teal focus rings. Touch gets the press scale. Nothing is hover-only (hover tint is optional).
- **Offscreen stop.** Transitions only, with no loops.
- **Reduced motion.** Identical end states at once: outline, fill and both ticks appear instantly. Ticks remain, because they are static marks, not motion.
- **RTL.** Ticks use logical insets, and their `transform-origin` flips via `--tick-origin`. The map is geography and is never mirrored (markers use physical left/top).
- **Performance risk: LOW.** Opacity and transform on small layers. The marker label colour is a tiny paint.
- **Guardian.** The tick is `aria-hidden`, under 24 px, never on an unselected row, and never without the ink outline or fill. The P03 sage tint is not used on the owner ground. Open question (product, unresolved): P03's « 1 / 2 » cluster pager. The lab gives each sitter its own zone to stay neutral.

## (b) Filter / explore sheet

- **Purpose.** Show that filters belong to the current results (the sheet comes from the edge over them) and return the user where they were.
- **Trigger.** « Filtres » (`aria-haspopup="dialog"`, `aria-expanded`). Close via « Fermer » (×), « Appliquer », Escape or a backdrop tap. A drag-to-dismiss, if added later, must be an alternative, never the only way.
- **Start and end state.** Narrow (<720 px container, phone): a bottom sheet, `translateY(100%)→0`. Wide: an inline-end side panel, `translateX(100% × dir)→0`. The backdrop `rgba(24,33,31,.4)` goes opacity 0→1. No blur (`backdrop-filter` is excluded for cost).
- **Timing.** Open 240 ms, close 180 ms, both `cubic-bezier(0.32, 0.72, 0, 1)`. The backdrop uses the same durations with `ease-out`. PROPOSED change from the existing 300/200 ms to stay within the Operate band.
- **Interruption and reversal.** Use **transitions keyed on `data-state`**, not the tailwindcss-animate keyframes. A close during the open reverses from the current position, and a re-open during the close does the same. Radix implementation note: `forceMount` plus unmounting on `transitionend` (with a timeout fallback), or keep `Presence` and accept that keyframes cannot reverse. The lab proves the transition route.
- **Focus.** On open, focus moves to the sheet title (`tabindex=-1`, then Tab into controls); Radix's default of focusing the first control is acceptable. Tab is trapped, the background is `inert`, and Escape closes. **On close, focus returns to « Filtres » immediately**, not after the animation, and the leaving sheet is made `inert`.
- **Repeat and re-entry.** Every open animates. There is no "first time" variant.
- **Scroll.** Body scroll lock with `scrollbar-gutter: stable` (no layout jump on desktop). Content inside the sheet scrolls on its own (`overscroll-behavior: contain`).
- **Offscreen stop.** Not applicable (modal).
- **Reduced motion.** The sheet appears and leaves at once. `transitionend` still fires because the duration is 0.01 ms, so unmounting works.
- **RTL.** The side panel comes from the inline end (left in Arabic) through `--dir: -1`. The bottom sheet is identical.
- **Performance risk: LOW.** Transform on one layer and opacity on the backdrop. Watch large sheet content: avoid `box-shadow` animation.

## (c) Save feedback (`SaveFeedback`, `useSave` / `useAction`)

- **Purpose.** Say truthfully whether a write happened.
- **Trigger.** Submitting a form or a one-tap decision. The visual outcome is driven by the **read-back result**, never by the click or a timer.
- **States and timing.**

| State | When | Visual | Motion |
|---|---|---|---|
| Pending | the write is still pending after **150 ms** | the button label becomes « Enregistrement… » (both labels stacked in one grid cell, so no width jump); `aria-disabled`, `aria-busy` on the form | none (text swap). Below 150 ms nothing shows, which prevents a flash |
| Saved | the read-back equals the input | « Enregistré » + a check, success green `#166534`, `role=status` | check `pop` 180 ms `ease-out`; text instant |
| Storage refused | the write is rejected | the SaveFeedback group (title, body, « Réessayer »); input untouched | first attempt: `fade-in` 220 ms `ease-out`; **attempts 2 and later: no animation** (the app remounts by `attempt`, and re-fading the same block would read as a flicker; re-announcement comes from focus) |
| Conflict | another tab wrote | existing choice UI (not red) | same as refused |

- **Interruption.** A second submit while pending is ignored, not queued. Typing after « Enregistré » clears it instantly (the state is no longer true).
- **Focus.** The failure group takes focus (`preventScroll`), then scrolls into view (the app centres it, because the pinned bar could cover it). **PROPOSED:** after a successful retry, focus returns to the submit control and the status announces « Enregistré ».
- **Repeat and re-entry.** Each save re-runs `pop` on the check. A restored draft (`DraftNotice`) never shows « Enregistré ».
- **Keyboard and touch.** The press scale on the pill is 0.97 over 120 ms. Every action is a real button.
- **Reduced motion.** Same states, no `pop` and no fade.
- **RTL.** The text and icon order follow the flow, with no direction-specific motion.
- **Performance risk: NEGLIGIBLE.**
- **Never.** No toast that claims success before the read-back, no shake, no auto-dismissed error, no minimum « Enregistrement… » time.

## (d) Admission rail — a knot from half to filled

- **Purpose.** Mark progress where it is stored: the knot is tied, but only after the step's record is read back.
- **Trigger.** The hub is displayed with `justCompleted: <step>` passed by the guided return (`useReturnToDashboard(saved, { guided })`), from **the state the save returned**. Without that hand-over (reload, deep link, another tab), the hub renders at rest with no animation. A failed save never animates: the knot stays half and SaveFeedback appears.
- **Start and end state.** Start: the knot shows its lower half (`data-state=progress`), the status reads « En cours » and the step is current. End: the knot is full (`done`), the status reads « Terminé », and the next step (Identité, « À faire ») becomes current. The header reads « Étapes terminées : 4/5 · Ensuite : Identité ».
- **Choreography (≤ 240 ms):**

| Part | Delay | Duration | Easing | Property |
|---|---|---|---|---|
| Upper half of the knot | 0 | 200 ms | `ease-out` | `scaleY 0→1`, origin at the equator (`transform-box: fill-box`) |
| Knot tightening | 0 | 200 ms | `ease-out` | `scale 1→1.15→1` (WAAPI; skipped under reduced motion) |
| Status word | 0 | 160 ms | `ease-out` | opacity 0.01→1 (the new text is already in the DOM) |
| Previous current highlight | 0 | 120 ms | `ease-out` | opacity 1→0 |
| New current highlight and detail content | 80 ms | 160 ms | `ease-out` | opacity 0.01→1 |

  **In-app (PROPOSED):** the hub arrives with `page-in` (220 ms), and the knot sequence starts **160 ms after the hub's first frame**, ending around 400 ms. Nothing waits for it.
- **Never animated.** The rail line, which is uniform and never a progress fill; locked knots and the dotted segment, which are neutral `#5F6E69` and labelled « Verrouillé »; and reverse transitions. An admin reopening a step renders at rest.
- **Layout.** The detail moves to the next step only on arrival. Never animate a reflow of the rail. On mobile, the detail is rendered at rest with the arriving hub (part of `page-in`).
- **Focus.** Unchanged: the existing hub focus rule applies (heading). The status text is the announcement. No extra live region is needed beyond the page arrival.
- **Keyboard and touch.** Steps open their screens via the row link. Knots and segments are never separately clickable.
- **Offscreen stop.** It plays once, only when the hub is displayed.
- **Reduced motion.** The full knot, the new word and the highlight appear at once.
- **RTL.** The rail sits on the inline start (the right in Arabic). Knots are symmetric, and the half fill is vertical (lower half), so nothing mirrors.
- **Performance risk: NEGLIGIBLE.** One small SVG transform.

## (e) Tabs and segmented switches

- **Purpose.** Continuity of place: the capsule travels to the choice.
- **Trigger.** Activating a bar tab (Accueil · Demandes · Messages · Compte, both spaces) or a segment (Conversations / Notifications; Reçues / Envoyées / Validées).
- **Start and end state.** The capsule moves from the previous item to the new one. Label colour and weight switch, and `aria-current="page"` (bar) or `aria-selected` (tablist) carry the state.
- **Timing.** Capsule `translateX` 200 ms `ease-out`, multiplied by `--nav-dir` (existing). Label colour 150 ms. Segment panel `status-in` opacity 160 ms (no slide, PROPOSED, replacing `fade-in` with its 6 px). A bar tab is a route change, so (f) follows. A `?tab=` or `?view=` change does **not** play `page-in`; only the panel fades.
- **Width.** Equal shares (the four-tab bar, the two-segment Messages control): the capsule is `width: 100%/n` and only `translateX` animates. **Exception, flagged for a trace:** `Segmented` with unequal shares today transitions `width` and `transform` on one absolutely positioned capsule. This plan keeps it (the layout cost is contained to one element), and the trace must confirm it. Do not extend it elsewhere.
- **Interruption.** Transitions retarget, and a resize repositions instantly (existing `instant` flag).
- **Keyboard and touch.** Bar items are links (Tab/Enter). The tablist uses roving `tabindex`; Arrow keys follow visual direction (in RTL, ArrowLeft goes to the next item), and Home/End go to the ends. Selection follows the arrow keys (existing behaviour). Badges keep `pop`.
- **Reduced motion.** The capsule jumps and panels swap instantly.
- **RTL.** `--nav-dir: -1`. The capsule is anchored at the inline start.
- **Performance risk: LOW** (MEDIUM for the unequal-width exception until traced).

## (f) Page arrival (`page-in`)

- **Purpose.** Show that a new screen arrived without making anyone wait.
- **Trigger.** A route **path** change (keyed on the path, not the query), Back/Forward included.
- **Animation.** Existing `page-in`: opacity 0.01→1 and translateY 6→0 over 220 ms, `cubic-bezier(0.23, 1, 0.32, 1)`, **`animation-fill-mode: backwards`**. Unchanged.
- **Never.** No `both` or `forwards` fill: a lingering `translateY(0)` makes the page the containing block of `position: fixed` action bars. The lab demonstrates the failure. No child stagger, no lateral slides for Back (which would be ambiguous in RTL), and no cross-route shared-element morphs in this release.
- **Interruption.** A new route replaces the element (new key), so the animation restarts. Nothing chains.
- **Focus and scroll.** Unchanged (router-owned). Scroll resets or restores per the existing rules.
- **Reduced motion.** Instant.
- **RTL.** Vertical only, so it is direction-neutral.
- **Performance risk: LOW.** It is one composited layer for 220 ms; watch heavy first renders (the long-task budget belongs to the route, not to the motion).

## (g) Loading: the lazy map chunk and style

- **Purpose.** Be honest about the one thing that loads (the MapLibre chunk, the style, the WebGL context) while the list, which is local data, stays usable.
- **Trigger.** The map view or panel is shown for the first time, or a retry.
- **States.** 0–300 ms: plain map ground, no indicator. After 300 ms: « Chargement de la carte… » with a small spinner (`role=status`). Ready: the map canvas fades in (opacity 200 ms `ease-out`) over the ground. Failure: the existing honest messages (`map.failure.network` / `webgl` / `offline`), « Les mêmes résultats sont dans la liste », a retry, a `status-in` fade of 160 ms, and **no focus steal**.
- **No skeleton shimmer** (PROPOSED). The list is synchronous local data, so a list skeleton would fake a load. A shimmer on the map ground would be decorative motion on an Operate screen.
- **Loop.** The spinner rotates over 800 ms, linear and infinite. It runs only while the indicator is visible, **pauses offscreen** (`IntersectionObserver` → `animation-play-state: paused`) and stops when the view is hidden (`display: none`).
- **Interruption.** Switching to Liste cancels nothing; the load continues and is shown at rest when the user returns. A new load supersedes the old one.
- **Reduced motion.** The spinner is static (`motion-reduce:animate-none`, existing), the text carries the state, and the canvas appears instantly.
- **RTL.** The status is centred and the map is not mirrored.
- **Performance risk: LOW** for the motion. The real cost is the chunk and the WebGL init; measure the main-thread long tasks during init separately.

---

## Acceptance checks (for the motion reviewer; captured by the parent or QA)

1. The signature filmstrip at 0 / 150 / 400 / 800 / 1 200 / 1 600 / 2 000 ms at 1440×900 and 390×844, in FR and AR. The thread lands on the hand. No frame hides the headline or the pills.
2. Reduced motion (system emulation **and** `html.reduce-motion`): each section's first frame equals its final frame. A screenshot is taken per section.
3. The signature is interactive from the start: a click on « Ouvrir un compte » at about 300 ms is handled (lab status).
4. Interruptions: sheet close at +100 ms (reverses from mid-flight, focus on « Filtres »); five marker activations within 500 ms (no queue, one final state); a double submit (one write); resize from 1440 to 1024 at 600 ms of the signature (path recomputed, no restart); a hidden tab mid-draw (finishes).
5. `page-in` check: « Transformation après l'arrivée : none ✓ », « Barre ancrée : oui ✓ ». In `both` mode: ✗, which proves the guard.
6. Performance traces (Chrome, production-like, 4× CPU throttle on the mobile profile) for the signature and (a). Report actual frame timings and long tasks. Unmeasured items are reported as unmeasured.
7. Contrast and RTL overlap checks of the thread, knots and ticks (guardian « missing evidence »).
