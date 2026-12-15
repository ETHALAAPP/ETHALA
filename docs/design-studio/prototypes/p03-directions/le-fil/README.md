# P03 direction « Le Fil » — the thread of care (Gate A prototype)

**Open**: open the files from this checkout in Chromium (`file://`; they load `src/assets` and `node_modules` by relative path, no network). `entry.html?lang=ar` and `workspace.html?lang=ar` switch to Arabic RTL. Recapture: `NODE_PATH=$(npm root -g) node docs/design-studio/prototypes/p03-directions/le-fil/capture.cjs [filter]` from the repo root. Decision sketch: `.impeccable/mocks/decision/le-fil.html` (1440×900, no JS, static path taken from the prototype at 1440).

**What each file proves**
- `entry.html` (/welcome + the /start choice): one terracotta thread starts behind « Ouvrir un compte », emerges under the pills, hangs one sprig (leaf) loop above the owner art, and runs to the sitter's hand. The copy block is opaque paper and the art sits above the thread, so it never crosses text and tucks under the hand. Mobile: it drops from the lower pill, loops, goes behind the dog and continues into the next section to the sitter's hand, then the two /start links.
- `discovery.html` (owner Explorer for Rex): filter row, list cols 1–5 scrolling on its own, map cols 6–12 fixed; one selection state for row, marker, zone and preview. No thread in the task area — only a short terracotta tick on the selected row and on its zone. Selection itself is an ink outline / ink marker, never terracotta. « 1 / 2 » pager with previous/next. Mobile: Liste / Carte toggle, preview docked under the map.
- `workspace.html` (sitter admission hub, sage ground): the start-side rail is the thread with 5 knots, a gap « Après l'approbation », then 3 locked knots on a basted (dotted) segment. Knot states are written from the fixture (3 filled, 1 half, 1 empty; publication locked), each with a label and a status word; the line is uniform, never a progress fill. The current step opens beside its knot with the one primary action « Continuer l'évaluation ». DemoNotice at full weight.

**Signature motion « Passer le fil »** (entry only)
- Trigger: page load, once. Path: `stroke-dashoffset` 1→0 on a `pathLength=1` path, from the pills to the sitter's hand, 1.2 s `cubic-bezier(.65,0,.35,1)`, 150 ms delay.
- Scenes: owner art fades and rises 14 px at 0.25 s (0.7 s), sitter art at 0.85 s (0.8 s), ease-out `cubic-bezier(.23,1,.32,1)`; transform and opacity only.
- Interruption: none needed — pills and links are live from the first frame (hit-tested), no pinning, no scroll hijack; a resize or font swap recomputes the path without restarting the draw.
- Reduced motion: no animation; the path is fully drawn and the art is visible immediately (`entry-1440-fr-reduced.png`).
- RTL: desktop layout and path mirror (geometry is computed in inline-start space); the art is never mirrored, so the end anchor switches to the sitter's other hand.

**Known limits**
- The thread is computed by JS from live positions; with JS off the entry shows no thread (copy, art and actions intact). Map is a drawn placeholder, not geography. Workspace AR strings for « En cours », « Verrouillé », « Après l'approbation », the 12-questions line and the next-step line are composed (not in `ar.json`) and need a translator; entry AR strings all come from `ar.json`.
- Fixture says 10 questions, the app's strings say 10: the fixture is used. Mobile entry still downloads the hidden desktop sitter image.
- Detect: `cream-palette` on the pinned owner ground #F5E7D6 and on the pinned entry paper #F5F3EF is expected, anchors unchanged; « Readex Pro not declared in DESIGN.md » is a DESIGN.md parsing gap (Readex Pro is the mandated face); remaining radius/size/colour advisories are this direction's own scale, not reconciled with DESIGN.md at Gate A.

**Honest risks observed**
- Colour role: thread, knots and ticks are terracotta #A84F32, which is also the secondary « ending » action (cancel, withdraw). Needs a **nidz-color-guardian** ruling; the discovery tick sits right next to a selection, which terracotta must never mark.
- Squiggle risk: held to one thread per surface, but the crossing + loop near the pill gets busy below ~1024 px and the desktop line is long at 1920. More threads anywhere would turn it generic.
- Progress truth: knots come only from stored state; the dotted segment after the gap could read as "coming soon" and needs product wording review.
- RTL: the Arabic headline is one line, so the thread hangs ~150 px from the pill before looping; the unmirrored sitter faces out of the page on desktop RTL and the thread ends tucked under the sitter's other arm. On mobile the full-bleed art is identical in both directions, so the route is physically the same, not mirrored.
- Shared zone: no two fixture sitters share a commune. « 1 / 2 » is shown on a map grouping of the adjacent Hydra and El Biar zones (each preview keeps its own commune) — the app currently resolves such a cluster with « zoomer »; product decision needed.
- Flow: composing /start into /welcome puts the role choice before account opening (the app asks after it).
- Untested: Safari/Firefox, real devices, screen readers, performance budgets.
