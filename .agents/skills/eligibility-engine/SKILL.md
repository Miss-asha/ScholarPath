---
name: eligibility-engine
description: Use for deterministic rule schemas, effective-dated eligibility evaluation, proof trees, counterfactuals and rule tests.
---

# Eligibility Engine

Read architecture.md sections 4 and 6, schema and existing engine tests. Keep pure TypeScript in src/engine; browser and Lambda import the same logic. No LLM or network calls in decisions.
1. Validate all inputs and version records; define supported operators and typed values. Dates use explicit ISO dates and a caller-provided as-of date; avoid implicit current time in tests. Missing is unknown, not zero or false.
2. Select applicable in-force version for date. Do not use suspended/superseded versions as current. For ambiguous overlapping versions return explicit data error or unknown, not arbitrary first match. Proposed mode explicitly separate; if no proposal use applicable baseline and show unchanged.
3. Evaluate predicates using three-valued logic. False dominates unknown for conjunction; unknown if no false and at least one unknown; conditional if all predicates true but external verification/proposal applies; otherwise eligible under known rules. If no applicable rule version, expose not-evaluable reason.
4. Return stable proof tree with rule IDs, actual/required values, truth result, source locator, version/status and explanatory text. Numeric counterfactuals reflect comparator strictness and valid units; avoid suggesting changes to immutable attributes. Use integer rupees or documented precision.
5. Test boundary equalities, missing fields, wrong types, dates, conflicts, external conditions, proposed-mode isolation, deterministic repeatability and local/cloud parity. See references/engine-cases.md.
Acceptance: fixture tests demonstrate all four outcomes; no silent fallback or fabricated policy; source-linked results identical in both runtimes.
