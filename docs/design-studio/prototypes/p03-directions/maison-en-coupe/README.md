# P03 — La maison en coupe (Gate A prototype, not approved, not integrated)

**Open:** each HTML file directly (`file://`) or from any static server at the repo root, so `../shared/base.css` and `src/assets/...` resolve. Arabic: `entry.html?lang=ar`, `workspace.html?lang=ar`. Captures: `node docs/design-studio/prototypes/p03-directions/maison-en-coupe/captures/capture.cjs [name-filter]` from the repo root (Chromium, DPR 1). Native sketch: `.impeccable/mocks/decision/maison-en-coupe.html` (no JS).

**What each file proves**
- `entry.html` — first viewport: headline + two pills on the start side, two homes cut in section under one roofline (« Chez vous » / « Chez le pet-sitter »), the courtyard opening, the daylight band crossing both rooms, an honest date rule (Départ · Pendant la garde · Retour — no dates, no handles). 390 px stacks the rooms, pills above the fold. RTL mirrors the drawing; the art is never mirrored.
- `discovery.html` — list rows as rooms of one building (name · commune · services in DZD + unit · Confirmé / À confirmer with icon), sticky commune-level plan with shared selection (daylight + section mark, never colour alone), independent list scroll on desktop, Liste / Carte on mobile.
- `workspace.html` — the application as one section: 5 admission rooms, threshold « Après l'approbation », 3 locked publication rooms; the band reaches stored progress (3 done, 1 in progress). Horizontal from 1280 px, vertical below. Full-weight prototype notice.
- `coupe.css` — the world shared by the three pages (tokens, poché, band, pills, rule, motion).

**Daylight tone `#F2D594`** — warm, light, low saturation: opposite the teal in hue and value, paler and yellower than terracotta, so it reads as light, not as action or as a person. Ink on it 11.5:1, ink-soft 4.8:1; secondary text on it uses `#5B4A26` (6.0:1). Never a control colour, never a text colour, never on a pill.

**Signature motion « La lumière entre »**
- Trigger: page load, once (entry; the workspace band is static).
- Start → end: the shaft drops through the courtyard opening (scaleY 0 → 1 from the top, opacity .4 → 1, 520 ms), then the floor wings spread from the courtyard into both rooms (scaleX 0 → 1, 340 ms delay, 560 ms) — ≈900 ms total, `cubic-bezier(.23,1,.32,1)`, transform/opacity only.
- Interruption: nothing to interrupt — the band is `pointer-events: none`, figures and pills are present and usable from the first frame.
- Reduced motion: `animation: none`, the band is drawn in its final state (`captures/entry-1440-fr-reduced.png`).

**Known limits**
- The plan is a static, hand-drawn placeholder (4 approximate communes), not MapLibre; no zoom/pan. Discovery is FR only.
- No `/start` role choice is composed: the two rooms already show both care modes.
- FIXTURES says « 10 questions »; the app's locale says 10. Fixture copy used.
- Detector: `design-system-font` on Readex Pro is a naming mismatch (DESIGN.md says « Readex Pro Variable »); `cream-palette` on the owner ground `#F5E7D6` and paper `#F5F3EF` is expected (pinned anchors); `cramped-padding` on the full-bleed ground band and room floors is the light band sitting flush by design.

**Honest risks (seen in captures)**
- The section reads as architecture before pet care until the labels and animals are read; it could pass for real estate.
- The floor band in workspace rooms can be read as a progress bar; on entry the date rule could suggest a calendar although it carries no dates or handles.
- Départ / Retour mapped onto the two homes is a metaphor, not a timeline.
- The horizontal workspace section needs ≥1280 px; long labels need tighter type up to 1599 px.
- Commune shapes are approximations; a real map must replace them before any claim.
