# ETHALA — Codex project instructions

Read the relevant sections of `CLAUDE.md`, `PRODUCT.md`, `DESIGN.md`, and the applicable release documentation in `docs/` for product rules and design conventions. They describe the existing application; translate Claude-specific invocation guidance to native Codex tools. Do not replay already completed releases. The user's latest explicit requirements take precedence over obsolete specifications; preserve unrelated behavior and safeguards.

## Project-local skills

Use `.agents/skills/<name>/SKILL.md` and its accompanying resources. For nontrivial feature or workflow changes, use `brainstorming`, `deliver-edge-cases`, `deliver-acceptance-criteria`, and `writing-plans` as appropriate before implementation. Do not ask for facts already in the repository or repeat approvals when the user has explicitly authorized execution. Use `test-driven-development` to pin changed behavior with failing then passing tests. Use `playwright` for real browser flows and `verification-before-completion` before claiming success. Skills are available by their plain names, or `$name` in Codex; read the file directly if automatic invocation is unavailable. Optional references to non-installed skills do not block native execution.

For UI tasks, also consult the existing `.claude/skills/impeccable/SKILL.md` and `.claude/skills/emil-design-eng/SKILL.md` directly and follow relevant guidance using Codex tools; do not require Claude-specific subagents. Preserve ETHALA's visual identity unless the user requests changes.

## Functional integrity

Trace affected screens, roles, persisted state, transitions, permissions, validation, and downstream consequences. Distinguish confirmed rules from assumptions. Cover happy paths, failure/recovery paths, refresh/back navigation, incomplete forms, and cross-role effects as appropriate. Never silently weaken application admission, publication, privacy, or other product safeguards. Keep local prototype behavior separate from future backend enforcement. Use test fixtures, not real identity documents, for testing.

## Verification

Use the existing package scripts as appropriate: `npm run test:unit`, `npm run test:e2e`, `npm run typecheck`, `npm run lint`, `npm run check:locales`, and `npm run build`. Inspect the relevant tests and run the app with `npm run dev` for browser checks. Report actual command results, limitations, assumptions, and untested scenarios. Do not claim checks passed unless run successfully. Do not push unrelated changes or change branches without instruction.
