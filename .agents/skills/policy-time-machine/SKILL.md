---
name: policy-time-machine
description: Use for Regulation Time Machine, effective dates, proposed-policy comparison, what-if scenarios and counterfactual UI.
---

# Policy Time Machine

Read architecture.md and existing engine; use shared evaluator rather than duplicate logic. Keep profile fixed when comparing policy versions; distinguish profile edits from policy edits.
1. Select baseline as-of date and approved rule pack. Compare current applicable version with explicitly identified proposed revision where sourced; if only fictional data available, use a separate labelled simulation mode, never real scheme claims.
2. Compute before/after state, changed predicate IDs, thresholds, effective dates and source references. If a proposal is not independently verifiable, do not assert it exists or is in force.
3. Present why eligibility changed or stayed the same, what facts remain unknown, and where to verify. Never imply eligibility guarantees award, approval or payment.
4. Render accessible comparison with explicit current/proposed labels and scenario banner; reset toggle to baseline by default. Provide editable profile what-if separately.
5. Verify with a synthetic boundary case (income 300000, fictional ceiling 250000 versus 450000); baseline fails, proposed conditional. Test no proposal, overlapping rules, missing values and unchanged results.
Acceptance: reproducible source-linked delta, no misleading dates or entitlement claims, no production fixture contamination.
