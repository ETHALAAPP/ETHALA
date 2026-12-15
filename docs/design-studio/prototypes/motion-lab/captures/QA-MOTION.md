# QA-MOTION : ETHALA 1.5 Phase 06, Motion Lab « Le Fil »

Prototype: `docs/design-studio/prototypes/motion-lab/index.html` over `file://`. Status of everything below: lab prototype, lab evidence only. Nothing here approves, ships or integrates the direction; the finish and motion reviewers keep their own disposition.

## Environment and method
- Chromium 158.0.8127.88 (Playwright, `chromium.launch()` headless, no options), Linux, deviceScaleFactor 1, locale fr-FR. Firefox and WebKit not run.
- Fonts (Readex Pro, 3 faces loaded) and images were awaited/decoded before screenshots (images with a 1.5 s cap, since lazy offscreen images never decode).
- **Filmstrips are scrubbed, not real-time.** After `motionLab.replay('signature')` all animations were paused and `currentTime` set to 0/150/400/800/1200/1600/2000 ms. Real-time stills cannot hit exact milliseconds; the videos are the real-time evidence (Playwright recordVideo, 25 fps nominal; they contain the whole scripted session, not only the signature).
- Mobile signature captures use scroll-into-view plus replay (see D1).
- Performance: CDP `Emulation.setCPUThrottlingRate` (4 for the 4x runs), `browser.startTracing`, `PerformanceObserver` longtask / long-animation-frame / layout-shift, in-page rAF timestamps, CDP `Performance.getMetrics`. 3 runs per profile, fresh context (cold), no network throttling (file://). Headless; compositor type (software or GPU) not verified.
- Scripts: `captures/scripts/` (`lib.js`, `s1`..`s11`); run with `NODE_PATH=$(npm root -g) node sN.js`.

## Results (48 PASS, 2 FAIL, 3 NOT TESTED of 53 checks)

| ID | Check | Result | Evidence (under `captures/`) | Notes |
|---|---|---|---|---|
| S1 | Signature filmstrip 0/150/400/800/1200/1600/2000 ms, 1440x900 FR | PASS | `filmstrip/sig-fr-1440-*.png, contact-fr-1440.png` | Scrubbed (see method). 1600 and 2000 ms frames byte-identical; thread ends on the sitter's hand. |
| S2 | Signature filmstrip, 1440x900 AR (?lang=ar) | PASS | `filmstrip/sig-ar-1440-*.png, contact-ar-1440.png` | Geometry mirrored, art not mirrored; thread leaves the AR pill (right) and lands on the hand. |
| S3 | Signature filmstrip, 390x844 FR | PASS | `filmstrip/sig-fr-390-*.png, contact-fr-390.png` | Taken after scrolling the stage into view and Rejouer (see S7). |
| S4 | Video of the signature, 3 configs | PASS | `video/sig-fr-1440/, sig-ar-1440/, sig-fr-390/` | Whole session each (6-10 s), 25 fps nominal. In the 390 video the draw does not play at load (S7). |
| S5 | Primary pill clickable at ~300 ms, status logs it | PASS | `signature-results.json` | Thread animation currentTime 300.0 / 316.7 / 300.0 ms at dispatch; Playwright actionability click succeeded; status: 'Action reçue pendant le dessin'. |
| S6 | Resize 1440->1024 at ~600 ms: path recomputed, not restarted | PASS | `signature-results.json, filmstrip/sig-*-after-resize-1024.png` | Same Animation object, currentTime 616->783 ms (continued), path d changed, viewBox 0 0 1024 ..., state ended 'rest'. FR and AR. |
| S7 | Signature plays on load at 390x844 (and 320x700) | FAIL | `signature-results.json; defect D1` | Stage top is 872 px (390) / 1007 px (320), below the fold; IntersectionObserver calls finishNow('hors de l'écran') before first frame. State at ready: rest. |
| S8 | Thread lands on the hand, headline and pills never hidden (visual) | PASS | `filmstrip/ frames` | Visual inspection of 1600 ms frames only; headline and pills visible in every frame. |
| P1 | Trace 390x844, 4x CPU, signature in view (3 runs) | PASS | `perf/perf-results.json, perf/trace-390-cpu4x-replay-run1..3.json` | No long task (API), max main-thread task 12.8-20.4 ms, rAF delta max 16.8 ms, 102-103 frames in 1.7 s. Goal met in this environment only. |
| P2 | Trace 1440x900, no throttle, load (3 runs) | PASS | `perf/trace-1440-cpu1x-load-run1..3.json` | rAF delta max 16.8 ms. Observation: one 60-71 ms long task at 11-17 ms (page boot), animation starts at 88-126 ms, so it does not overlap the draw. |
| P3 | Trace 1440 and 390 no throttle, replay (6 runs) | PASS | `perf/trace-*-cpu1x-replay-*.json` | No long task; max main task 2.5-4.6 ms. |
| P4 | Compositor/GPU frame time, paint cost of stroke-dashoffset, field INP, LCP | NOT TESTED | `-` | Only main-thread rAF cadence measured. Trace has paint events (152-153 per run, whole 3.5 s), not isolated to the draw. |
| R1 | Reduced motion (emulateMedia), signature first frame == final, 3 configs | PASS | `reduced/media-sig-*-first.png vs -final.png, reduced/pixeldiff.json` | 0 differing pixels (threshold 8/255) in all three. State 'rest' immediately, no running animation. |
| R2 | Reduced motion (?reduced=1), signature, 3 configs | PASS | `reduced/class-sig-*` | 0 differing pixels in all three. |
| R3 | Reduced motion: other sections (a)-(g), 1440 and 390, both modes | PASS | `reduced/*-first.png / *-final.png, pixeldiff.json` | No running animation/transition >1 ms at the first frame in any pair. Differences: loading-slow (indicator vs ready map, a state change), rail 5-16 px (unexplained, antialias-size), sheet-open 1 px shift of the fixed lab badge. Pixel diff is of element screenshots taken ~50-150 ms apart, not of exact frames. |
| R4 | Spinner is static under reduced motion | NOT TESTED | `reduced/*-spinner in pairs.json; D5` | Computed style: animation-name spin, duration 1e-05 s (the global 0.01 ms rule), not 'none'. Spec says static. Not visually verified. |
| A1 | Selection: five marker clicks within 500 ms, 1440 | PASS | `selection/selection-results.json, video/selection-1440/` | Real mouse clicks 259 ms total; in-page clicks at 2,104,206,308,410 ms. One row, one marker, one zone, no running transition afterwards. |
| A2 | Same at 390 (Carte view) | PASS | `selection/selection-results.json, video/selection-390/` | Real clicks 63 ms total; same single final state. |
| A3 | Keyboard-only: Tab order and visible focus | PASS | `selection/*-keyboard-focus-tab6.png, results json` | 1440: 4 row buttons, then 4 markers, then onward. 390: Liste, Carte, 4 markers. Focus ring: 3px solid rgb(11,75,70) on every stop. |
| A4 | Enter and Space select; arrows | PASS | `selection-results.json` | Enter on marker/row, Space on marker select. ArrowRight/Down on a marker do nothing (no handler; spec defines none). |
| A5 | Selection carries aria-pressed + ink outline; tick never alone | PASS | `selection/*-karim-selected.png` | Row: aria-pressed true on name button + inset 1.5px ink ring (rgb 24,33,31); marker aria-pressed + ink fill; zone ring. Unselected ticks opacity 0 (6/6). |
| A6 | Map click does not scroll the page | PASS | `loading/loading-extra-390.json` | scrollY 2407 before and after. |
| B1 | Sheet 390: close at +100 ms reverses from where it is | PASS | `sheet/sheet-results.json, video/sheet-390/, sheet/390-interrupt-after-close.png` | Top 341 px at 91 ms -> 459 at 107 ms -> 717 settled; no jump to start or end. Built-in test button gives same. |
| B2 | Focus lands on title on open | PASS | `sheet-results.json` | sheet-title at 390 and 1440. |
| B3 | Focus returns to « Filtres » on close | PASS | `sheet-results.json` | Escape, Fermer, interrupt, backdrop: all filters-trigger, immediately. |
| B4 | Escape closes | PASS | `sheet-results.json` | Hidden after ~260 ms. |
| B5 | Tab trapped, background inert | PASS | `sheet-results.json` | 12 Tab presses all inSheet=true; behind has inert. |
| B6 | Backdrop click closes | PASS | `loading/loading-extra-390.json` | First attempt (sheet-results.json) was inconclusive (bad coordinates); rerun PASS. |
| C1 | Fast save: no 'Enregistrement…' flash | PASS | `save/save-results.json` | At +100 ms no is-busy, status 'Enregistré'. |
| C2 | Slow save: busy label only after 150 ms, no width jump | PASS | `save/*-slow-busy.png` | is-busy false at 80 ms, true at 330 ms; button width 183 px in all states. |
| C3 | Refused: input kept, failure group focused | PASS | `save/*-refused-1.png` | Textarea intact; focus on role=group tabindex=-1 with labelledby/describedby; fade-in 0.22 s. |
| C4 | Refused again: no re-animation | PASS | `save/*-refused-2.png` | Attempt 2: animation-name none. |
| C5 | Success after refusal: failure cleared, focus back on button | PASS | `save/*-success-after-refusal.png` | Focus BUTTON save-button. |
| C6 | Double submit creates one save | PASS | `save-results.json` | Log: 1 'Écriture envoyée', 1 'second appui ignoré'. |
| C7 | aria-live / status semantics | PASS | `save-results.json` | Status is role=status (implicit polite), present before first save; editing clears 'Enregistré'. Announcement itself not tested with a screen reader. |
| C8 | Saved colour contrast | PASS | `save-results.json` | rgb(22,101,52) on rgb(245,231,214) = 5.87:1 (computed). |
| D1 | Rail OK, FR+AR x 1440+390 | PASS | `rail/*-ok-before.png / -after.png` | Assessment progress -> done at 400 ms after click (simulated save 400 ms), current moves to identity, 1 aria-current. |
| D2 | Rail refused, FR+AR x 1440+390 | PASS | `rail/*-fail-after.png, -after-retry.png` | State stays progress, failure group focused, retry (still refusing) keeps state. |
| D3 | RTL overlap of knots, lines, words | PASS | `rail/rail-results.json` | Zero knot/text, text/text, line/text intersections in all 8 runs, before and after; knots and line share one x (1296 at 1440, 358 at 390); no horizontal overflow. |
| E1 | Segmented: arrows, Home, End in LTR | PASS | `tabs/tabs-results.json` | Roving tabindex correct; Home/End select ends; capsule aligned to selected tab after every key. |
| E2 | Segmented: arrow direction in RTL | NOT TESTED | `tabs-results.json` | Only 2 segments, so wrap makes ArrowLeft and ArrowRight indistinguishable. Home/End PASS in RTL. Needs >=3 segments. |
| E3 | Capsule moves by translateX only, sign follows --nav-dir | PASS | `tabs-results.json` | Matrix(1,0,0,1,+/-264 -> 0) on 1440, +/-155 on 390; settles ~210 ms; negative in RTL. |
| E4 | Bar tabs: Tab + Enter, capsule aligned, caption replays | PASS | `tabs/*-bar-after-enter.png` | 4 links, capsule centre within 6 px of current, 3px teal focus ring, RTL labels. |
| F1 | page-in with backwards leaves transform none; fixed bar anchored | PASS | `page/*-backwards-ok.png, page-results.json` | transform none, bar bottom gap 0 px, at 1440 and 390. |
| F2 | both (faulty) reproduces the failure | PASS | `page/*-both-faulty.png` | matrix(1,0,0,1,0,0), bar 473 px (1440) / 457 px (390) below frame. Confirms the lab's demonstration; not a product result. |
| G1 | Map loading fast: no indicator | PASS | `loading/loading-results.json` | Never shown; ready at 161/167 ms. |
| G2 | Slow: indicator after 300 ms, then fade-in | PASS | `loading/*-slow-indicator.png` | Indicator at 322/326 ms, ready at 2025/2001 ms; indicator hidden after. |
| G3 | Failure: honest message, Réessayer, no focus steal | PASS | `loading/*-fail.png` | Error at 1225/1241 ms; focus stayed on the trigger; retry restarts load and takes focus only because it was clicked. |
| G4 | Spinner pauses offscreen during slow load | PASS | `loading/loading-results.json, loading-extra-390.json` | Running when map in view; paused after scrolling away; running again on return (1440 and 390). |
| G5 | Failure is announced (live region) | FAIL | `loading-results.json; D2` | map-error has no role/aria-live; the role=status node is hidden at failure. Announcement not tested with an SR. |
| X1 | Console errors/warnings, all runs | PASS | `captures/s*-console.json` | 0 across all scripts. |
| X2 | Failed requests / HTTP >=400 (incl. fonts, images over file://) | PASS | `captures/s*-console.json` | 0. |
| X3 | Horizontal overflow 320/390/1440 x FR/AR/?reduced=1 | PASS | `overflow/overflow-results.json` | scrollWidth == clientWidth in all 9 combinations; 0 off-screen unclipped elements. |

## Defects (severity order)

**D1, Medium. Signature never draws on load at phone widths in the lab.**
Repro: open `index.html` at 390x844 (or 320x700) over file://, wait for `html[data-motion-ready=true]`. Expected: the draw plays (the signature is the one expressive moment). Actual: `.sig` top is 872 px (390) / 1007 px (320), below the fold; the stage's IntersectionObserver calls `finishNow("hors de l'écran")` before the first frame, so `data-motion-state=rest` and the status reads « Terminée d'un coup (hors de l'écran) ». At 1440x900 (top 453 px) it plays. Likely location: the lab page's header height pushing `#signature` down, plus the offscreen finish in `Sig` (index.html, IntersectionObserver near the end of the Sig block). Impact: a reviewer opening the lab on a phone sees no draw until scrolling and pressing Rejouer; says nothing about the real `/welcome`, where the stage is the viewport. Recommendation: lab-only; start `play()` when the stage first intersects, or note it in the README. Retest: `captures/signature-results.json` fr-390 `initial.state`.

**D2, Low. Map failure is not exposed to assistive tech.**
Repro: section (g), « Charger : échec », wait 1.2 s. `[data-motion=map-error]` has no `role`/`aria-live`; the `role=status` loading node is hidden at that moment (`loading-results.json`, `failRole: "null|null"`). Spec requires no focus steal, which holds, but nothing announces the failure. Recommendation: `role=status` (or `alert`) on the error, rendered into an already-present live region. Not tested with a screen reader.

**D3, Low. Lab badge covers content at 390.** The fixed « Prototype P06 » badge overlaps map labels (« Hydra », « Bab Ezzouar ») in `selection/390-karim-selected.png`, and a locked-step label in `rail/1440-ar-fail-after.png`. Lab chrome only; it can make captures look like overlap. Do not read it as a product defect.

**D4, Info. Segmented RTL arrow direction unverified.** Two segments wrap, so direction cannot be shown (E2).

**D5, Info. Reduced-motion spinner.** Computed `animation-name: spin; duration: 1e-05s` (global 0.01 ms rule) versus spec « static » (`animate-none`). Not visually checked (R4).

**Observation, not a defect:** the 1440 load has one 60-71 ms main-thread task during page boot (before the animation timeline starts). It is boot cost of this page, not of the signature.

## Measured trace numbers (window = thread animation startTime .. +1700 ms)
| Profile | Runs | Frames in window | rAF delta median / p95 / max (ms) | Frames > 17.7 ms | Longtask API in window | Max main-thread task in trace (ms) |
|---|---|---|---|---|---|---|
| 390x844, 4x CPU, replay in view | 3 | 102, 103, 103 | 16.7 / 16.7-16.8 / 16.8 | 0 | none | 19.1, 20.4, 12.8 |
| 390x844, no throttle, replay | 3 | 102, 102, 102 | 16.7 / 16.7-16.8 / 16.8 | 0 | none | 4.6, 3.1, 4.0 |
| 1440x900, no throttle, load | 3 | 102, 102, 102 | 16.7 / 16.7-16.8 / 16.8 | 0 | none (boot task before it: 60, 68, 71 ms) | 60.8, 68.5, 71.3 |
| 1440x900, no throttle, replay | 3 | 102, 103, 103 | 16.7 / 16.7-16.8 / 16.8 | 0 | none | 2.5, 3.0, 4.6 |

CLS 0 in all runs. long-animation-frame entries: 1 in each 1440 load run (the boot task), 0 elsewhere. NOT MEASURED: GPU/compositor frame time, per-frame paint cost of `stroke-dashoffset`, frame pacing under real touch input, memory, any mobile hardware. The spec's goal (no frame >16.7 ms, no task >50 ms during 0-1.6 s at 4x) was met in these runs; this is lab evidence in one headless Chromium, not field or device proof. CDP script/layout durations are cumulative since navigation and are in `perf/perf-results.json` for completeness.

## NOT TESTED
Firefox, WebKit/Safari (the README flags `pathLength` + dash in older Safari), real touch devices and touch gestures, screen readers (all aria claims are DOM-attribute checks), forced-colors/high contrast, hidden-tab-mid-draw, system `prefers-reduced-motion` toggled mid-draw, Arabic in sections (a), (b), (c), (e) bodies (lab provides FR only), production build (the lab is static; no bundle budget applies), Lighthouse, 4x CPU for sections other than the signature, 320 px interaction passes (overflow only).

## Key artifacts
Videos: `captures/video/sig-fr-1440/sig-fr-1440.webm`, `sig-ar-1440/`, `sig-fr-390/`, `selection-1440/`, `selection-390/`, `sheet-390/`, `loading-390/`. Filmstrips and contact sheets: `captures/filmstrip/`. Raw results: `*/ *-results.json`, `reduced/pixeldiff.json`, `perf/perf-results.json`, 12 trace files in `perf/`.
