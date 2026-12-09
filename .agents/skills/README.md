# ETHALA — Codex project skills

Seven upstream skills, vendored with their supporting resources and licenses. The skill folders use the project-local Codex convention. Claude files are unchanged.

## Provenance
- `deliver-edge-cases`: https://github.com/product-on-purpose/pm-skills/tree/main/skills/deliver-edge-cases (upstream SKILL.md blob `01cfbbd15f5bd0d729e44cc1a837d09687983dc7`)
- `deliver-acceptance-criteria`: https://github.com/product-on-purpose/pm-skills/tree/main/skills/deliver-acceptance-criteria (upstream SKILL.md blob `e0a66211b938c752fbabe2db6b375b48b2c240e9`)
- `brainstorming`: https://github.com/obra/superpowers/tree/main/skills/brainstorming (upstream SKILL.md blob `9eb0edc7fedf26e1d3e2f3f223e5bcc5058aed6a`)
- `test-driven-development`: https://github.com/obra/superpowers/tree/main/skills/test-driven-development (upstream SKILL.md blob `46838cc9e893c06259e3bdad0fc2425b36242f15`)
- `writing-plans`: https://github.com/obra/superpowers/tree/main/skills/writing-plans (upstream SKILL.md blob `4cf0275d88d67aa4ef09f4bbca9970ed6ff74a00`)
- `verification-before-completion`: https://github.com/obra/superpowers/tree/main/skills/verification-before-completion (upstream SKILL.md blob `7d45333cc4a49c57a80df6c1fe2fa777a207afbc`)
- `playwright`: https://github.com/openai/skills/tree/main/skills/.curated/playwright (upstream SKILL.md blob `77c01afb31aa602d0b002ae2438c2b67f0335fcb`)

## Local adaptations

- Brainstorming: resolve project-local skill names and optional visual companion script paths; respect explicit execution instructions.
- Writing plans: use native Codex execution rather than requiring absent Superpowers plugin skills.
- Playwright: resolve the wrapper from this repository, not the user home directory. Node/npm and an available browser are runtime prerequisites.
- Other skill manifests are unchanged. References to uninstalled PM skills are suggestions, not required dependencies; use native analysis if needed.

Do not execute optional third-party scripts without inspecting them and honoring environment permissions. Use synthetic accounts and identity fixtures only, not real ID cards or selfies. Source files are vendored, not automatically updated.
