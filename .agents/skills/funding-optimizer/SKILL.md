---
name: funding-optimizer
description: Use for scholarship compatibility graph, exact subset optimisation, benefit allocation and financial gap analysis.
---

# Funding Optimizer

Read architecture.md section 4.3 and schema. Model schemes as nodes and explicit exclusive or unknown pairwise edges; absence of a prohibition is not affirmative compatibility. Exclude ineligible, unknown and proposed/conditional awards from confirmed totals; label any indicative scenario separately.
1. Normalize benefits into comparable rupee amounts for a defined period; keep variable, unspecified, reimbursement and recurring benefits distinct. Do not convert unknown amounts to zero without disclosure.
2. Enumerate compatible subsets for small dataset using exact search with deterministic tie-breaking and a documented size/time limit. Treat unknown relationships conservatively in verified combinations; expose unresolved pairs. Include higher-order exclusions when documented, otherwise flag unsupported cases.
3. Maximize covered eligible costs, not inflated headline benefits. For each cost line cap coverage at entered cost; ensure a benefit cannot be allocated twice across lines. Use explicit mapping; unknown allocation is not confirmed funding.
4. Return selected schemes, exclusions and reasons, baseline versus optimized coverage, remaining funding gap and assumptions. If no compatible verified combination exists, report alternatives rather than a false total.
5. Test exclusive and unknown pairs, ties, zero costs, benefit caps, overlapping reimbursements, no feasible set, and compare small results with brute-force oracle.
Acceptance: explainable set, no double-counting, mathematically checked results, runtime suitable for demo.
