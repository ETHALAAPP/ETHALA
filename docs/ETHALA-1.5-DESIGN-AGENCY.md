# ETHALA 1.5 — Hybrid design agency

Configuration only. The application is not redesigned by this commit. The scope is the web-first launch, premium visual quality and unified desktop discovery, subject to the user's implementation brief.

## Roster (12 project-local Claude agents)
- 5 official Impeccable agents retained byte-for-byte: asset producer, documenter, finish reviewer, manual edit applier, motion reviewer.
- 2 upgraded existing agents, stable IDs: code-reviewer (actual project gates, diff coverage, technical and functional regression review); nidz-color-guardian (broader brand consistency, still read-only).
- 5 ETHALA specialists: ethala-creative-director, ethala-visual-identity-designer, ethala-motion-designer, ethala-web-ux-architect, ethala-web-qa-auditor.

The parent remains the design engineer and sole source-code integration owner. No separate generic frontend-developer agent: it would duplicate the parent and Impeccable/Emil. The specialists are authored for ETHALA rather than imported wholesale; their role boundaries and techniques draw on the comparative review of the following public projects:
- Agency Agents: [UI Designer](https://github.com/msitarzewski/agency-agents/blob/main/design/design-ui-designer.md), [UX Architect](https://github.com/msitarzewski/agency-agents/blob/main/design/design-ux-architect.md), [Brand Guardian](https://github.com/msitarzewski/agency-agents/blob/main/design/design-brand-guardian.md), [Visual Storyteller](https://github.com/msitarzewski/agency-agents/blob/main/design/design-visual-storyteller.md), [Code Reviewer](https://github.com/msitarzewski/agency-agents/blob/main/engineering/engineering-code-reviewer.md).
- [Impeccable](https://github.com/pbakaus/impeccable): preserve official workflow and evidence contracts.
- [wshobson agents](https://github.com/wshobson/agents): component states, responsive design and technical review.
- [VoltAgent subagents](https://github.com/VoltAgent/awesome-claude-code-subagents): measured performance and accessibility assessment.
- [gstack design review](https://github.com/garrytan/gstack/tree/main/design-review): browser baseline, interaction and cross-page audit, regression evidence.

## Release workflow
1. Parent confirms branch, reads current rules and runs preflight for browser/images/skills. Capture baseline with web QA; UX architect maps journeys and identifies priorities.
2. Build a project-specific reference/moodboard from legitimate sources. Creative director proposes three distinct directions through Impeccable's native workflow. Parent reconciles UX findings and asks the user to choose the direction before a comp-led overhaul.
3. Identity and motion specialists specify assets and signature motion for the chosen direction. Parent checks feasibility and approval boundaries. Use existing skills and assets; no paid tool or dependency without authorization.
4. Parent implements in scoped increments, with acceptance criteria/tests for any behavior changes. Official asset producer handles required production plates. Keep design and state changes traceable.
5. Web QA verifies real interactions at representative viewports and locales, compares baseline/after, captures performance and motion evidence. Official reviewers critique independently; code and brand guardians review relevant changes. Parent fixes, retests, and records the shipped system via documenter.
6. Report actual gates, coverage, screenshots and limitations. Do not equate visual polish with backend readiness.

## Model and cost decisions
Creative director and motion designer inherit the parent model with high effort; UX architect and visual identity designer use Sonnet/high; QA uses Sonnet/medium. Existing reviewers retain their official configurations except the two custom agents. These are initial defaults, not measured optimal settings. Limit each agent to a scoped handoff and bounded turns; do not invoke unused roles or repeat a whole-repository scan. All 18 existing Claude skills and Codex configuration are retained. Actual agent discovery/execution and browser tooling need verification in the Claude environment.

## Operational extension
The studio records, preflight, quality gates and role trials are indexed in [design-studio/README.md](design-studio/README.md). The three design specialists may create assigned isolated prototypes, not application changes. Creative Director may use public WebSearch/WebFetch if allowed. Actual tool access and trial results remain unverified until run in Claude.
