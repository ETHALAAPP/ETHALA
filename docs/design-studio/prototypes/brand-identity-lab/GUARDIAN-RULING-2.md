# Guardian ruling 2 — « Le Fil », Gate B (on rendered captures)

Source: `nidz-color-guardian`, read-only, 2026-12-11, on the lab, P03 entry and P05 captures (listed in the request). Verdict: **no blocker**; items 1, 2, 4, 5, 7 carry conditions for Phase 08/09.

| # | Item | Ruling | Evidence / condition |
|---|---|---|---|
| 1 | Teal only for actions, on pills | CONDITION | All pills teal. Two non-action teal marks: the filled « 2 » Notifications count badge (`shared-spaces/captures/messages-1440-fr.png`) and the « 68 / 3 » counter (`sitter-admin/captures/admin-state-reject-1440-fr.png`, also a logic issue) → ink or neutral |
| 2 | Terracotta = people, progress, restrictions, ending actions | CONDITION | Never a link or a primary pill; ticks always beside an ink outline; ending pills inside confirmations. Exception: item 4 |
| 3 | Thread / tick / rail grammar | PASS | Thread ≈ 18 px clear of the pill, crosses no copy, mirrored in AR, ends behind the art; no thread on Operate or admin; rails with written states; locked steps neutral + « Verrouillé » |
| 4 | Admin neutral | CONDITION | Eight filled terracotta « Suspendre » pills in the accepted-sitters list are not acceptable: move « Suspendre » into each dossier as an ending pill behind a confirmation, like « Refuser »; the list keeps « Ouvrir le dossier » |
| 5 | Status = icon + word | CONDITION | Amber only as the dashed « ? » icon with an ink word; blue only on the « En cours d'examen » info chip (search icon, never a link). Keep blue for info only |
| 6 | Space grounds | PASS | Owner warm, sitter sage, admin and entry on paper |
| 7 | Contrast | CONDITION → measured (below) | Restriction text ≥ 14 px/500 on the owner ground (terracotta 4.51) |

Conditions for Phase 08/09: (1) « Suspendre » into the dossier; (2) the two non-action teal marks become ink/neutral; (3) measure the unmeasured pairs — **done below**; (4) `--border-strong` hairline only, inputs/chips keep ≥ 3:1 edges; (5) add 390 px captures of the entry and of the tracking rail incl. the « Verrouillé » step in FR and AR, plus reduced-motion and forced-colours captures; (6) no further knot, tick or thread uses without a new ruling.

## Parent measurements for condition 3 (2026-12-11, WCAG, from hex; tints alpha-composited)

| Text colour | owner bg | owner card | sitter bg | sitter card | paper | white |
|---|---|---|---|---|---|---|
| success `#166534` | 5.87 | 6.82 | 6.00 | 6.83 | 6.43 | 7.13 |
| success on its 10 % tint | 5.09 | 5.86 | 5.18 | 5.87 | 5.56 | 6.14 |
| warning `#9A5700` | 4.62 | 5.37 | 4.73 | 5.38 | 5.07 | 5.62 |
| destructive `#B91C1C` | 5.33 | 6.19 | 5.44 | 6.20 | 5.84 | 6.47 |
| info `#1D4ED8` | 5.52 | 6.41 | 5.64 | 6.42 | 6.05 | 6.70 |
| info on its 8 % tint | 4.92 | 5.66 | 5.01 | 5.68 | 5.37 | 5.93 |
| terracotta stamp `#A84F32` (on its white band) | — | — | — | — | — | 5.48 |

All pairs ≥ 4.5:1. Condition 3 is met.
