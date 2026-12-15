# ETHALA 1.5 — Moodboard

**Status:** research input, NOT an approved direction. This is a curated synthesis of [BENCHMARKS.md](BENCHMARKS.md) rows (numbers in brackets) plus ETHALA's own assets. The user chooses the direction at Gate A. Source: task P02-CD-RESEARCH (ethala-creative-director), 2026-12-10.

## ETHALA's own material (inspected)

**The art**
- 21 transparent masters in `design/asset-library/`, rendered in 3D felt and clay: visible needle-felt fibre on fur, hair and fabric; soft frontal studio light; rounded volumes; large friendly eyes; no cast ground shadow.
- Recurring warm hues: terracotta (vest, hoodie, paw), cream, denim, navy, caramel.
- Built-in motifs worth extending:
  - the cream sprig/leaf pattern on navy (welcome scene's trousers);
  - the coloured leashes as continuous curves (`walking`);
  - the cream ceramic bowl (`owner-dog-cat`, `sitter-playing`);
  - the round nest chair (`boarding`);
  - the coiled tail (`chameleon`);
  - books (`application-intro`).

**Baseline entry** (`/welcome`, captures `d-fr-welcome`, `m-ar-welcome`)
- A strong headline and pills on the left; the scene bleeds off the right.
- A vertical cream-to-deep-green gradient washes out the lower half of the art and drops the secondary pill onto a muddy ground.
- In Arabic the art sits at the top, with white text on green.

**Baseline explore** (`d-fr-owner-explore-map`)
- A full-width map card on the owner ground, with no list beside it, and a centred pill top nav.
- The map was empty in the capture apart from a "6" cluster and dashed paw markers.

**Fixed anchors**
- Teal #0B4B46: the only action colour, on pills.
- Terracotta #A84F32: people, restrictions, and the secondary "ending" action.
- Ink #18211F.
- Owner ground/surface #F5E7D6 / #FFF9F2; sitter ground/surface #E3EEE9 / #F7FBF9.
- Readex Pro for Latin and Arabic.
- Pill-shaped actions.

## Principles (12)

**Composition**
1. One felt scene, one sentence, one or two pills per viewport. Replace the gradient wash with a clean ground so the art keeps its full colour [2, 15, 22; baseline diagnosis].
2. Crop art at the viewport edge, never inside a box; content and actions sit on the protected calm side [3, 1].
3. Asymmetric 12-column layouts with one diagonal or curved gesture crossing behind the headline, never over it [6, 1].

**Typography**
4. Readex Pro only. Expression comes from size and weight contrast (600 display with a 300 continuation clause), not a second family [20, 16].
5. A closed semantic scale (display / title / section / body / label / meta). The Arabic step is adjusted for line height and never letter-spaced [18, 19].

**Illustration and material**
6. Matte felt on matte paper: at most one soft contact shadow; no glass, glow or gradient text. Depth comes from the art's own volume [4].
7. Art only where it carries meaning: entry, role choice, empty states, admission intro. Never inside dense task rows [8, 13].

**Signature shapes**
8. One small family built from the art's own motifs (sprig loop, leash curve, bowl ellipse), parameterised in SVG or CSS. The primary logo is not modified [7, 9].

**Iconography**
9. Functional icons are Lucide: one stroke weight, with the selected state shown heavier or filled plus a text cue. Animal and service pictograms form a separate expressive tier taken from the masters [13, 14].

**Motion**
10. One signature moment per public surface. Functional motion keeps object continuity (card ↔ detail, marker ↔ row) and is interruptible. Reduced motion shows the final state [22, 24, 25, 26].

**Desktop marketplace layout**
11. Owner discovery: a sticky map panel plus an independently scrolling list under one filter row, with previous/next for shared zones. No price pills implying availability [27].
12. Workspaces and admin: a left orientation rail and a breadcrumb or current-section cue. Before a submit or decision, a summary list with « Modifier » on each row [5, 17, 30, 31].
