# Claude Code skills — ETHALA

Installed on ETHALA-1.4 to prepare the web-first/premium design work. These are project-local skills, not global Claude plugins.

## New design skills
- [frontend-design](https://github.com/anthropics/skills/tree/main/skills/frontend-design) — upstream Apache 2.0 license bundled.
- [ui-ux-pro-max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/main/.claude/skills/ui-ux-pro-max) — upstream MIT license; runtime scripts, catalogs, all stack CSVs and references bundled; upstream development test fixtures omitted. Python 3 is needed for search. No fonts are installed by this skill.
- [web-design-guidelines](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) — pinned reference bundled, with the upstream guidelines license.
- [vercel-react-best-practices](https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices) — upstream declares MIT in SKILL.md; complete compiled guide and individual rule files bundled. Apply only rules compatible with the existing React/Vite stack.

## Functional skills shared with Codex
`brainstorming`, `deliver-edge-cases`, `deliver-acceptance-criteria`, `writing-plans`, `test-driven-development`, `playwright`, `verification-before-completion`.

Copied from the existing `.agents/skills/` installation with source attribution/licenses retained. Claude-specific path/invocation changes in brainstorming, writing-plans and playwright prevent reliance on the Codex directory or a Superpowers plugin. Keep the two variants synchronized when updating shared skills. Optional references to uninstalled PM skills are guidance, not required plugins.

## Existing Claude skills
Impeccable, emil-design-eng, animate, choreograph, gestures, mobile-native and break-ui remain unchanged. Consult CLAUDE.md for routing and use selectively.

## Runtime prerequisites
Claude Code must open the repository on the correct branch. Project skills are discovered from `.claude/skills/` (restart/reopen the session if not listed). Playwright needs Node/npm, an available browser and any network/package access required by the environment. The optional brainstorming visual companion requires the corresponding Node/shell support. Inspect third-party scripts before execution; do not send private data to tools. Installation does not itself run scripts or add application dependencies. Static repository checks are distinct from testing actual skill invocation in Claude.
