---
name: quality-and-security
description: Use for debugging, testing, regression checks, privacy/security audits and final quality gates.
---

# Quality And Security

Inspect actual scripts in package.json; run applicable data validation, typecheck, lint (if configured), tests and production build. Never invent a passing result.
1. Reproduce failure with minimal case; identify root cause and smallest fix. Add regression test before/alongside fix. Run targeted check then full checks.
2. Test engine with Vitest and fast-check properties: missing input never coerced; monotonic threshold within same rule; order invariance for conjunction; repeated evaluation deterministic. Compare local/cloud outputs using identical input and pack hash.
3. Audit production bundle for fixtures, credentials, PII logging, unsafe HTML, unvalidated input, permissive production CORS, accidental persistence, and inaccessible UI. Use synthetic profiles only.
4. Review implementation as student, skeptical judge and maintainer: find top three real failure modes; fix blockers first. Separate observed defects from hypotheses. Avoid unrelated refactors.
5. Write concise TEST_REPORT.md including exact commands, exit codes, test counts, unrun checks and residual risks. Verify claims against evidence, not self-rating alone.
Acceptance: checks pass or explicit blocker documented; no secret or student data exposure; regression coverage for repaired defects.
