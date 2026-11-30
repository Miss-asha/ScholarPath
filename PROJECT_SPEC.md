# ScholarPath implementation contract

ScholarPath helps a student inspect how scholarship rules apply to their circumstances. Initial coverage is limited to approved central and Maharashtra records. A new checkout can demonstrate the whole journey with fictional data.

## Acceptance criteria

| Milestone | Evidence required |
| --- | --- |
| M0 | Clean npm install, validated separate data packs, buildable React app and Lambda bundle, CI and SAM configuration |
| M1 | Deterministic three-valued decisions, effective dates, cited proof per predicate, numeric counterfactuals and boundary/property tests |
| M2 | Anonymous optional fields, search and filters, readable evidence and application details, explicit verified/demo selection and local evaluation |
| M3 | Fixed-profile comparison under dated baseline, proposed or historical rules, with changed conditions, sources and limits on financial inference |
| M4 | Exact compatible subsets for small datasets, with unknown compatibility excluded and coverage capped per annual cost line |
| M5 | Three educational stages using editable assumptions, current rules, evidence and document preparation |
| M6 | Tests on desktop and mobile, accessible controls, privacy review, deployable artifacts, reproducible jury walkthrough and explicit release gates |

## Implementation boundaries

- Use React, Vite, Tailwind v4 and Recharts. The browser and Node.js 22 Lambda import the same pure TypeScript evaluator. An optional cloud request targets API Gateway. All decision inputs live in memory.
- A required false predicate takes precedence over missing evidence. An unknown required value yields insufficient information. With all predicates satisfied, proposed rules or outstanding external checks yield conditional eligibility. Known eligibility always remains indicative.
- Scheme-level provenance and dated versions follow [the architecture](./architecture.md). The Zod schema in `src/engine/schema.ts` and [data-entry guide](./DATA_SOURCES.md) define the executable record contract. Only humans publish official data. The 10–15 scheme goal is a verification target.
- The project lead owns approvals for Git publication, deployment, spending and submission. Infrastructure is prepared here for review. The previous [context](./context.md) records the historical planning decisions.
