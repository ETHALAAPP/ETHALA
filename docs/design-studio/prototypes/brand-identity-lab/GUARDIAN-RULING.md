# Guardian ruling — « Le Fil » colour roles (ETHALA 1.5, Phase 04)

Source: `nidz-color-guardian`, read-only, 2026-12-11, on `prototypes/p03-directions/le-fil/` and the direction contract. Contrast ratios measured by the parent (WCAG); values marked est. must be measured by QA. No art-direction veto.

| # | Use | Ruling | Conditions |
|---|---|---|---|
| 1 | Decorative thread on /welcome | ACCEPT WITH CONDITIONS | `aria-hidden`, no meaning or state; never under/over text; never touches the teal pill edge so it reads as an underline (may emerge from behind it); one thread per surface, none on Operate screens; drawn at rest under reduced motion |
| 2 | Admission rail knots | ACCEPT WITH CONDITIONS | Not a conflict with « ending action » (that role belongs to verb-labelled pills). Status word always visible text; fill never the only cue; **locked steps neutral, not terracotta: the dotted segment follows the `#5F6E69` ring and drops `--brand`**; locked label ≥4.5:1 (`--ink-soft`, 5.9:1); no knot or segment clickable; dotted segment labelled « Verrouillé » |
| 3 | Terracotta tick beside a selection | ACCEPT WITH CONDITIONS | Tick is a thread end, `aria-hidden`; selection carried by `aria-current`/`aria-pressed` + ink outline + ink marker fill; tick never alone (tick without outline = REJECT); never on unselected rows; < 24 px wide |
| 4 | Roles against purpose | No violation | Teal links and current-tab teal tint: baseline, accept. Initials terracotta on `--brand-soft`: est. 4.4–4.6:1, measure; if < 4.5 use `--ink` |
| 5 | Admin ground | ACCEPT neutral paper `#F5F3EF`, cards white/paper | Admin never borrows owner/sitter grounds; no decorative thread or knots |
| 6 | New colours | None needed | PROPOSED: `#5F6E69` only as the rail-locked stroke (est. ~4.5:1, measure on all four surfaces); existing `--brand-soft #F8E9E2` people fill only; `--ink-soft #4F5E5A` locked text; teal `--ring` focus with 3 px offset; `--brand-hover #8A4129` |

Role statement to adopt (proposed wording): terracotta = **people and progress marks, restrictions, ending actions**; it never marks a selection on its own.

Findings to fix in the prototype before it becomes the system:
- `discovery.html:77-78` introduces `#166534` / `#9A5700` for fit status: acceptable only with icon + text; `#9A5700` must not read alike with terracotta nearby.
- `discovery.html:34` hard-codes sage `#D6E9E2` on the owner ground: route through `--primary-soft` per space.
- `discovery.html:126` disabled pager `#A9A097` (est. 2.2:1): exempt as disabled, but keep `aria-disabled` and the « 1 / 2 » text.

Measured anchor contrast (parent): terracotta 4.51 (owner bg) · 5.24 (owner card) · 4.61 (sitter bg) · 5.25 (sitter card) · 4.95 (paper) · 5.48 (white); teal 8.19–9.96; ink 13.54–16.46.

Missing evidence: rendered overlap checks of thread/knots in fr and ar — to be captured in Phase 04/05.
