# Synthetic test matrix (not government policy)
A fictional rule requires stage UG and income <= 250000. Proposed rule changes income ceiling to 450000.
| Profile | Scenario | Expected |
|---|---|---|
| UG, 250000 | current | eligible under known rules |
| UG, 250001 | current | ineligible |
| UG, income missing | current | insufficient information |
| wrong stage, income missing | current | ineligible |
| UG, 300000 | proposed | conditional |
| UG, 300000 | current | ineligible |
| UG, 200000, external verification required | current | conditional |
Add invalid input, expired version, overlap, no proposal and deterministic output cases. This is an illustrative fixture, not a verified scheme.
