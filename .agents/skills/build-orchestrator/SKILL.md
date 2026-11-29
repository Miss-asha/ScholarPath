---
name: build-orchestrator
description: Use for starting or resuming ScholarPath milestones, choosing next tasks, and integrating work across agents.
---

# Build Orchestrator

Read root README.md, context.md, architecture.md and any existing AGENTS.md, PROJECT_SPEC.md, PROGRESS.md. Read only relevant sections on subsequent tasks. Distinguish user requirements from recommendations. Inspect git status, current branch, scripts and actual implementation before planning.
1. Identify earliest incomplete dependency and write at most five concrete steps with acceptance tests.
2. If missing, create PROJECT_SPEC.md and PROGRESS.md from the three source documents; merge rather than replace existing agent rules. Record decisions and assumptions. Do not create parallel competing project specs.
3. Execute M0 (schema, fixtures, validation, CI, backend skeleton), M1 (engine), M2 (vertical UI slice), then M3 (policy scenarios), M4 (compatibility/gap), M5 (roadmap), M6 (polish/release). Use the relevant specialist skill for each. Keep deployment setup in parallel when possible.
4. Run existing checks; fix failures caused by changes; inspect diff. Mark milestone complete only with actual evidence. If blocked by credentials/data, report blocker and continue independent tasks.
5. Update PROGRESS.md with changed files, tests, unresolved issues, next single task and current commit/branch. Do not commit, push, merge or provision without human approval.
Acceptance: a runnable increment, test evidence, no scope drift, clear next action. Stop after requested milestone or critical blocker; do not pretend unfinished tasks are done.
