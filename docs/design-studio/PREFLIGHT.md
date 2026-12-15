# Claude environment preflight

Status: RUN 2026-12-10 on ETHALA-1.5 @ 78d807b — results in MASTER-EXECUTION-STATUS.md. Run in a real Claude Code session on ETHALA-1.5 before redesign. No application edits, dependency installation, paid calls, permission bypass, or access to credential values.

1. Confirm repository, branch and git status. Check all 12 agents and 18 skills are present and actually discoverable/invokable in the active session (use the available Claude UI/CLI agent listing or a harmless invocation, not file presence alone). Report actual resolved model/effort when exposed.
2. Check Node/npm, Python 3, project dependency availability, existing package scripts, Playwright runner and usable browser engines. Read installed skill docs for exact commands. If dependencies/browser missing, report the minimal prerequisite; don't install during preflight.
3. Check actual public WebSearch/WebFetch access with one harmless public reference, noting whether visual evidence is available. Verify isolated prototype write only in an explicitly assigned scratch path if permission allows. No changes to application.
4. Check whether a permitted image generation capability and the Impeccable production workflow are available. Do not read or print API keys or trigger paid generation; mark unavailable/untested as appropriate.
5. If existing dependencies and browser allow, start the local demo with the documented command, capture one public screen desktop/mobile, and report browser/viewport/paths. Use synthetic fixtures. Do not alter production or authenticate with real credentials.
6. Report a PASS/BLOCKED/NOT TESTED table with actual evidence for each item. Stop after preflight; no redesign, commits or push unless explicitly requested. Recommend minimal remediation for blockers.
