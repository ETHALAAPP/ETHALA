# Quality standards — initial targets, not measured results

## Required gates
Preserve actual ETHALA domain rules, privacy, honest prototype status, i18n/RTL, keyboard/focus, meaningful touch controls and reduced motion. No detected critical regressions in tested flows. No unexplained horizontal overflow, clipped controls or inaccessible navigation at representative viewports. Inspect and run relevant existing commands: npm run typecheck, lint, build, test:unit, test:e2e (requires server), check:locales. A blocked/unrun gate is not a pass. Browser coverage must name actual engines, locales, viewports and roles.

## Performance goals
For comparable lab runs on a production build with documented device/CPU/network/cache/route and repeated measurements: Lighthouse Performance >=90, Accessibility and Best Practices >=95 where available; report actual scores and conditions. These scores are diagnostic goals, not WCAG compliance. Target LCP <=2.5s, INP <=200ms, CLS <=0.1 at field p75 when sufficient real-user data exists; local traces are lab proxies, not field evidence. Aim for smooth motion at the display refresh rate (roughly 16.7ms/frame on 60Hz devices), measure frame pacing and long tasks on representative hardware, and avoid perceptible input blocking. Set route-specific bundle/image budgets from a measured baseline rather than inventing a current byte count. If a tool/metric is unavailable, report that fact.

## Visual review rubric (0–4 per dimension)
0 missing/failed, 1 substantial defects, 2 workable but generic/incomplete, 3 strong with limited issues, 4 excellent with verified evidence. Judge originality and memorable composition; brand/asset coherence; typography and hierarchy; responsive task usability; motion craft; implementation and performance. Use screenshots, traces and official Impeccable reviewer dispositions. No aggregate can override a critical product/security/accessibility failure or missing evidence. A perfect score is not guaranteed; these are working review criteria.

## Retest
Capture baseline and after under comparable conditions. Prioritize critical issues, apply scoped fixes, recapture and rerun affected checks. Use up to two targeted refinement rounds by default; if substantial defects remain, parent diagnoses the cause, revises the plan and reports blockers instead of endlessly repeating the same pass. Respect the native Impeccable review contract and explicit user instructions.
