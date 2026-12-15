# P03 « Atelier » — the felt sculpture on a quiet stage (Gate A direction prototype)

**Open:** serve the repo root (`python3 -m http.server 8731` from `/home/user/ETHALA`) and open `http://127.0.0.1:8731/docs/design-studio/prototypes/p03-directions/atelier/entry.html`. Over `file://`, Chromium may refuse the local font. Append `?lang=ar` to `entry.html` or `workspace.html` for Arabic RTL, and `?view=map` to `discovery.html` for the phone map view. Nothing is fetched from the network.

**Files and what each proves**
- `entry.html` (`/welcome`, 390 → 1920 px): plain paper ground with no gradient. The welcome scene stands on its plinth in columns 7–12, the headline sits in columns 1–6 with two pills, then three "rooms" (walking, boarding, commitments). Each room has one figure and one true sentence about something the app already does (proximity order, direct or published request, tracking up to the owner-confirmed end), and they alternate sides. Role choice (`/start`) is not included.
- `discovery.html` (owner explore for Rex, FR): filter row, a list at 44 % that scrolls on its own, and an inset map « stage » at 56 % (32 px radius, never raised). The selected row and its commune zone share the single shadow level. Map and list select each other, by mouse or keyboard. Under 1024 px a Liste/Carte toggle appears, and the map view shows a peek of the selected sitter.
- `workspace.html` (sitter admission hub on the sage ground, FR plus `?lang=ar`): a small application-intro figure on its plinth, a status sentence, one teal pill « Continuer l'évaluation », and the DemoNotice at full weight. Below are the Admission rows (5) and the locked Publication rows (3).
- `atelier.css` holds the shared world: grounds per space, the single shadow `--lift` tinted per space, the plinth, and the Settle motion. `captures/` holds the 9 required PNGs plus three extras: `discovery-390-fr-map`, `workspace-1440-ar` and `workspace-390-ar`.
- Decision sketch: `.impeccable/mocks/decision/atelier.html`. It is 1440×900, uses no JS, and is 62 lines long.

**Signature motion « Settle »**
- **Trigger:** on the hero, when the art has decoded (fallback after 1200 ms); on each room, once, on entering the viewport (IntersectionObserver, threshold 0.35). It never replays. **Movement:** the figure goes from opacity 0 and `translateY(12px)` to opacity 1 and no transform. The plinth goes from opacity .3 and `scaleX(1.45)` to rest. Durations are 620 ms (opacity), 680 ms (figure) and 700 ms (plinth), all with `cubic-bezier(0.16,1,0.3,1)`. Nothing moves afterwards.
- **Interruption:** CSS transitions retarget and never block input; text and pills never animate and work from the first frame (sampled every 70 ms). **Reduced motion:** the starting state equals the final state, so nothing transitions. `entry-1440-fr.png` and `entry-1440-fr-reduced.png` are byte-identical.

**Raises, and where to see them**
1. *A change stays marked until it is seen.* In discovery, Karim B.'s price carries a terracotta dot and « Nouveau » (screen-reader text: tarif modifié depuis votre dernière visite). Opening his row clears it.
2. *A choice visibly closes its alternatives.* README only. When an owner accepts one proposal for a published request, the other proposals should collapse at once into a closed, labelled state (« Fermée : une autre proposition a été acceptée ») rather than vanish. That keeps the one-acceptance-per-post rule visible without a timer.
3. *One label grid rules every row.* Every sitter row uses the same fixed grid: mark · name · commune · fit · from-price. On a narrow list it stacks the same way for every row, through a container query.
4. *Rank is depth.* Only the selected row and its zone label are raised. The map panel, chips and other rows stay flat.
5. *Deviation before alarm.* Fit is always an icon plus a word: « Confirmé » (check, teal tint) or « À confirmer » (question mark, quiet outline, never red or orange).

**Known limits**
- The map is a schematic SVG with no tiles, only commune-level blobs. Filter chips, tabs and links do nothing. Discovery is FR only. I wrote five Arabic strings for the workspace (status sentence, step hints); the others come from `src/locales/ar.json`. No native speaker has reviewed them.
- The « Nouveau » marker does not exist in the app today. Its terracotta dot also falls outside terracotta's people/restriction roles, so it is a point for the colour guardian to check.
- The application step shows 10 questions, following FIXTURES, while the locale string says 10. At 1440×900 the workspace shows the Admission rows down to « Évaluation »; Identité and Publication are below the fold.

**Honest risks observed**
- **Familiar.** This is the most familiar of the three directions: a big image beside a headline, and the rooms repeat that pattern three more times.
- **LCP.** With Settle on, Chromium reported the **H1** as LCP (52 ms locally), because the image first paints at opacity 0. Under reduced motion the IMG is the LCP. The metric therefore looks better than the moment the scene actually appears. Responsive variants are used, with `width`/`height`, `fetchpriority` and a preload.
- **RTL facing.** The scene moves to the left. The woman and the dog look further left, away from the Arabic text; only the cat faces it. In the rooms, boarding and commitments also face away in RTL. On phones the bleed deliberately stays on the art's open side (the dog's back, physical right) in both directions, so the cat is never cut. That departs from "trailing edge" in RTL.
- **Commitments art.** It is catalogued for the application's commitments step but is reused on the entry for "follow the arrangement". Its sleeve ends on a straight crop, which is softened by a mask on that corner only.
- **Detector.** I ran `impeccable detect` and fixed the nested card (removed the ring on the map note), the leading of the room sentences (now 1.32) and the zone outline contrast (now 3.9:1 on land, 3.1:1 on the zone fill). Still reported: `cream-palette` on the pinned owner ground #F5E7D6 and paper #F5F3EF (expected; anchors kept), "Readex Pro not in DESIGN.md" (it is the mandated face), radius and size advisories from a new direction, and `tight-leading` at 1.26× on the three 26–42 px room sentences.
