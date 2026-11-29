# ScholarPath — Architecture

> **Document status:** Design (planning phase). **No component described here is implemented yet.** Last updated 2026-11-29.
> Labels: **[User]** = stated by the project lead; **[Recommended]** = proposed in the technical review, not yet explicitly confirmed; **Not specified** = undecided.
> Companion files: [`context.md`](./context.md), [`README.md`](./README.md)

---

## 1. Architectural principles

1. **Deterministic decisions [User].** No LLM participates in any eligibility decision. Rules are structured, auditable data evaluated by TypeScript code.
2. **Unknown is not ineligible [Recommended].** Evaluation uses three-valued (Kleene) logic.
3. **Every fact has a source [User].** Rules, benefits, deadlines and documents carry a source (URL, locator, retrieval date) or are explicitly null/unknown.
4. **No fabricated data [User].** Real scheme data is written by humans from primary sources; AI agents may only create clearly marked fixtures.
5. **Privacy by design [User].** No Aadhaar, bank details, uploads, authentication or PII; request bodies are never logged.
6. **One engine, two runtimes [Recommended].** The same `src/engine` package runs in the browser and in Lambda; no decision logic lives in `backend/`.
7. **Simplest viable AWS footprint [Recommended].** One Lambda behind an HTTP API, Amplify for hosting, no database or auth in the prototype.

---

## 2. Overall system architecture

```mermaid
flowchart LR
    subgraph Client["Browser"]
        UI["React + TypeScript UI<br/>(Vite, Tailwind, Recharts)"]
        ENG1["src/engine<br/>(runs locally)"]
        PACK["Rule pack<br/>(src/generated/pack.json)"]
        UI --> ENG1
        ENG1 --> PACK
    end

    subgraph AWS["AWS (region ap-south-1, recommended)"]
        AMP["AWS Amplify Hosting<br/>(static site from GitHub main)"]
        APIGW["API Gateway HTTP API"]
        LMB["Lambda (nodejs22.x, arm64)<br/>backend/handler.ts"]
        ENG2["src/engine<br/>(bundled with esbuild)"]
        CW["CloudWatch Logs"]
        APIGW --> LMB
        LMB --> ENG2
        LMB -.-> CW
    end

    GH["GitHub repo<br/>(branches: main, work)"] --> AMP
    AMP --> UI
    UI -. "optional 'Use cloud API' toggle" .-> APIGW

    subgraph Data["Data supply chain"]
        OFF["Official government sources<br/>(primary documents)"]
        HUM["Human verifiers"]
        JSON["data/schemes/*.json<br/>(one file per scheme)"]
        OFF --> HUM --> JSON
    end
    JSON -->|"build:pack + Zod validation"| PACK
```

**Notes**

- The frontend works without the backend (local engine). If AWS permissions block backend deployment, the product remains functional **[Recommended fallback]**.
- A test asserts that local and cloud evaluation return identical output **[Recommended]**.

---

## 3. Frontend architecture

**Status:** Planned (milestones M2–M6).

| Aspect | Design |
|---|---|
| Framework | React + TypeScript, built with Vite |
| Styling | Tailwind CSS v4 via the official Vite plugin; shadcn/ui not used initially **[Recommended]** |
| Charts | Recharts (financial gap view) |
| Routing | None; single page with tabs/state **[Recommended]** |
| State | In-memory React state; no browser storage requirements specified |
| Engine access | Imports `src/engine` directly; optional toggle to call the cloud `/evaluate` API |
| Responsiveness | Mobile-responsive (required for live-URL testing on phones) |
| Language support | English; Hindi/Marathi optional, **Not scheduled** |

**Planned screens/components (by milestone)**

| Milestone | UI responsibility |
|---|---|
| M2 | Profile form; results list with state badges (Eligible / Ineligible / Conditional / Insufficient info); expandable proof tree with citations; disclaimer banner; local-vs-cloud toggle |
| M3 | In-force vs. proposed scenario toggle; counterfactual messages ("₹X over the ceiling", "Y more marks") |
| M4 | Compatibility view (exclusive/unknown conflicts, best compatible set); gap analysis chart using user-entered cost lines |
| M5 | Roadmap-lite (3-stage look-ahead with editable assumptions) |
| M6 | Error/empty states, accessibility, labelled demo persona presets |

---

## 4. Eligibility engine (shared package)

**Location:** `src/engine/` — pure TypeScript, no framework dependencies **[Recommended]**.

### 4.1 Rule model

- **Scheme** records hold rule versions, benefits, documents, conflicts, deadline status and human-written test cases.
- **RuleVersion** has `status` (`in_force | proposed | suspended | superseded`), `valid_from`, optional `valid_to`, an all-of list of **predicates** (`attr`, `op`, `value`, `source`) and a `requires_external` list for conditions the engine cannot verify.
- **Operators:** `<=`, `<`, `>=`, `>`, `==`, `in`.
- **Profile** attributes (all optional; missing means unknown): stage, family income, marks percent, state domicile, category, institution type, course type, disability.

### 4.2 Evaluation semantics

```mermaid
flowchart TD
    A["Start: profile + rule version"] --> B{"Any predicate FALSE?"}
    B -- yes --> I["INELIGIBLE"]
    B -- no --> C{"Any predicate UNKNOWN<br/>(missing attribute)?"}
    C -- yes --> S["INSUFFICIENT_INFO"]
    C -- no --> D{"requires_external non-empty<br/>OR rule status = proposed?"}
    D -- yes --> CO["CONDITIONAL"]
    D -- no --> E["ELIGIBLE under known rules"]
```

- Every evaluation returns a **proof tree** (each predicate with its value, true/false/unknown and source) and the `rule_version_used`.
- **Counterfactuals:** for each failed numeric predicate, the exact gap.
- **Flags:** e.g., "only under proposed rule".
- **Scenarios:** `in_force` (default) and `with_proposed` (uses proposed versions where present; always labelled "scenario, not an entitlement").

### 4.3 Compatibility and gap analysis

- **Compatibility:** schemes are nodes; edges are `exclusive` or `unknown` conflicts. The best compatible set is found by exact search maximising total benefit (small scale, so no solver is required; a solver is optional).
- **Gap analysis:** coverage per cost line = `min(cost, sum of benefits on that line)`; costs are user-entered; no double-counting. Cost lines: tuition, maintenance, exam, hostel, other.
- **Roadmap-lite:** evaluates up to three stages ahead using user-editable assumptions (income, marks).

---

## 5. Backend architecture

**Status:** Planned (M0 stubs).

| Aspect | Design |
|---|---|
| Compute | A single AWS Lambda function, `nodejs22.x`, arm64, 256 MB, 10 s timeout **[Recommended]** |
| Handler | `backend/handler.ts` — thin `async` handler delegating to `src/engine`; bundled to `backend/dist/handler.mjs` by esbuild |
| Gateway | Amazon API Gateway HTTP API with default throttling (burst 20, rate 10) **[Recommended]** |
| CORS | Wide open (`*`) initially; restricted to the Amplify domain after first test **[Recommended]** |
| Validation | Zod on inputs |
| Logging | CloudWatch default logs; 7-day retention; **no request-body logging** |
| IaC | AWS SAM template at `infra/template.yaml` |

---

## 6. Database / data architecture

- **No database in the prototype [Recommended].** DynamoDB remains an optional AWS service in the original plan "only if persistent storage is necessary"; it is **not** part of the recommended P0 scope. If added later (e.g., change-monitor snapshots), its schema is **Not specified**.
- **Scheme data lives in Git** as one JSON file per scheme in `data/schemes/` (no merge conflicts between verifiers).
- `scripts/build-pack.ts` validates files with Zod and merges them into `src/generated/pack.json` (gitignored, generated at build).
- `scripts/validate-data.ts` fails if a source is missing for a non-null value, and (with `--prod`) fails if any fixture scheme is present.
- **Per-scheme fields required by the project lead:** scheme name, department, academic stages, eligibility criteria, financial benefits, income restrictions, academic requirements, geographic restrictions, required documents, official guideline URL, official application URL, academic year, verification date, deadline status, compatibility restrictions. The exact Zod schema is defined by `PROJECT_SPEC.md` (see Section 11 for the shape).
- No user data is persisted; profiles live in browser memory.

---

## 7. Technology stack

| Layer | Technology |
|---|---|
| Language | TypeScript (UI, engine, Lambda), JSON, YAML |
| Frontend | React, Vite, Tailwind CSS v4, Recharts |
| Validation | Zod |
| Backend | Node.js 22 on AWS Lambda; Amazon API Gateway (HTTP API) |
| Hosting | AWS Amplify Hosting |
| IaC | AWS SAM (esbuild-built bundle deployed from `backend/dist`) |
| Testing | Vitest; fast-check (property-based) |
| CI | GitHub Actions (`validate:data`, typecheck, test, build) |
| Optional / stretch | Amazon EventBridge, Amazon S3 (snapshots), DynamoDB, Amazon Bedrock / Textract (offline only) |

---

## 8. Components and responsibilities

| Component | Responsibility |
|---|---|
| `src/ui` | Forms, results, proof trees, scenario, compatibility, gap and roadmap views |
| `src/engine` | Schema, three-valued evaluation, proof trees, counterfactuals, compatibility search, gap computation, roadmap-lite |
| `backend/handler.ts` | Thin HTTP adapter around the engine |
| `data/schemes/*.json` | Human-verified, cited scheme records and test cases |
| `scripts/validate-data.ts` | Data quality gate |
| `scripts/build-pack.ts` | Builds the runtime rule pack |
| `infra/template.yaml` | SAM resources: HTTP API, Lambda |
| `.github/workflows/ci.yml` | Automated checks on push |
| `amplify.yml` | Amplify build: `npm ci`, `npm run build`, publish `dist` |

---

## 9. Data flow

```mermaid
sequenceDiagram
    actor S as Student / Parent
    participant UI as React UI
    participant E as src/engine (local)
    participant API as API Gateway + Lambda
    S->>UI: Enter profile (all fields optional)
    alt Local mode (default)
        UI->>E: evaluate(profile, pack, scenario)
        E-->>UI: states, proof trees, counterfactuals, flags
    else Cloud mode (toggle)
        UI->>API: POST /evaluate (profile, scenario)
        API->>API: validate (Zod), run same engine
        API-->>UI: states, proof trees, counterfactuals, flags
    end
    UI-->>S: Results with citations and disclaimer
    S->>UI: Toggle "with proposed rules"
    UI->>E: evaluate(profile, pack, with_proposed)
    E-->>UI: Changed states + rule-change flags
```

---

## 10. API endpoints

**Status:** Planned (stubs in M0). Exact request/response schemas beyond the fields below are **Not specified**.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Liveness check |
| `POST` | `/evaluate` | Evaluate a profile against the rule pack. Input: profile and scenario (`in_force` or `with_proposed`). Output: per-scheme state, proof tree, rule version used, counterfactuals, flags |

Additional endpoints (e.g., roadmap or scenario routes) are **Not specified**; roadmap, compatibility and gap logic can run client-side from the shared engine.

---

## 11. Data shape (summary from `PROJECT_SPEC.md`)

```text
Scheme:      id, name, department, stage_tags[], academic_year, verified_on, verified_by, fixture?,
             source_urls{guideline, apply}, deadline{status: open|closed|unknown, window?, as_of},
             rule_versions[], benefits[], documents[], conflicts[], test_cases[]
RuleVersion: id, status, valid_from, valid_to?, predicates[]{attr, op, value, source}, requires_external[]
Benefit:     component, cost_line, amount|null, cap|null, source
Conflict:    scheme_id, type: exclusive|unknown, source
TestCase:    profile, scenario, expected_state, why   (written by the human verifier)
```

---

## 12. Authentication and authorization

**None.** The prototype has no accounts, sessions or cookies **[User: no sensitive data collected]**. The API is public with throttling and CORS restrictions. Any future authentication is **Not specified**.

---

## 13. External integrations

- **None at runtime** in the prototype. The project must not depend on restricted government APIs or permissions **[User]**.
- Official sources (NSP, MahaDBT, myScheme, Maharashtra Social Welfare, Education Ministry, UGC, AICTE) are read by humans and transcribed into `data/schemes/`.
- **Stretch:** a scheduled change monitor fetching a small set of official pages (check each site's terms before enabling).
- **Stretch, offline only:** Textract/Bedrock to *propose* rule JSON from guideline PDFs, with mandatory human review; never in the decision path.

---

## 14. Folder and file structure (planned)

```text
ScholarPath/
├── AGENTS.md              # Rules for AI agents (invariants, ownership)
├── PROJECT_SPEC.md        # Master build spec and milestones
├── README.md
├── context.md
├── architecture.md
├── DATA_SOURCES.md
├── DEPLOYMENT.md
├── PROGRESS.md
├── amplify.yml
├── .github/workflows/ci.yml
├── .kiro/steering/        # Kiro steering files
├── infra/
│   ├── template.yaml      # SAM: HTTP API + one Lambda
│   └── samconfig.toml
├── backend/
│   ├── handler.ts         # Thin adapter (imports ../src/engine)
│   └── dist/              # Generated, gitignored
├── data/
│   └── schemes/<id>.json  # One file per scheme (humans only)
├── scripts/
│   ├── validate-data.ts
│   └── build-pack.ts
├── src/
│   ├── engine/            # Schema, evaluation, proof, counterfactuals, compat, gap, roadmap
│   ├── ui/
│   ├── generated/         # pack.json, gitignored
│   └── App.tsx
└── tests/
```

**Planned npm scripts (M0):** `dev`, `build` (`build:pack` → `tsc -b` → `vite build`), `build:pack`, `build:api`, `test`, `typecheck`, `validate:data`, `check` (validate + typecheck + test + build).

---

## 15. Important workflows

### 15.1 Data verification

```mermaid
flowchart LR
    A["Pick scheme"] --> B["Read primary source<br/>(official guideline / GR)"]
    B --> C["Transcribe to data/schemes/id.json<br/>with URL, locator, date"]
    C --> D["Write test_cases from the source text"]
    D --> E["Second person verifies"]
    E --> F["npm run validate:data"]
    F -->|pass| G["Commit to work branch"]
    F -->|fail| C
```

Rules: primary sources only; secondary aggregators conflict; unknown stays unknown; pending revisions go in as `proposed` only after confirming status at the primary source.

### 15.2 Development with multiple agents

| Owner | Directories |
|---|---|
| Codex | `src/`, `backend/`, `tests/`, `scripts/` |
| Kiro | `infra/`, `.github/`, `.kiro/`, `DEPLOYMENT.md` |
| Humans (data team) | `data/schemes/` |
| Claude | Review only; works from pasted diffs |

One agent works at a time; Codex works one milestone per session, then runs `npm run check` and stops.

### 15.3 Git and deployment

```mermaid
flowchart LR
    W["work branch<br/>(all daily work)"] -->|"npm run check green<br/>merge"| M["main branch"]
    M -->|"push triggers build"| AMP["Amplify Hosting"]
    L["npm run build:api"] --> SAM["sam deploy (from infra/)"]
    SAM --> API["API Gateway + Lambda"]
    API -->|"VITE_API_URL"| AMP
```

**Fallbacks:** manual Amplify deploy by uploading a zipped `dist/`; if backend deployment is blocked by permissions, ship with the local engine and say so.

### 15.4 Change monitor (stretch)

```mermaid
flowchart LR
    EB["EventBridge schedule"] --> LM["Lambda: fetch official pages"]
    LM --> S3["S3: snapshots"]
    LM --> DIFF["Hash + diff"]
    DIFF --> FLAG["Flag: rule pack needs review"]
    FLAG --> H["Human review"]
    H --> NEW["New rule pack version"]
```

Not part of P0/P1; datastore for diffs is **Not specified**.

---

## 16. Security, privacy and data-quality considerations

- No PII, Aadhaar, bank details or uploads; no secrets in the repository (`.env*` gitignored; secret scanning before submission).
- Least-privilege IAM; API throttling; log retention of 7 days; no request-body logging; CORS restricted after first test.
- Budget alert and credit confirmation before provisioning.
- Data risks: stale rules, state-by-state variation, ambiguous terms (e.g., "family income from all sources"), conflicting secondary sources. Mitigations: primary-source citations, two-person verification, conservative "conditional" outputs, visible disclaimer ("not an official portal; verify at the official link").

---

## 17. Open items

- AWS account permissions, credits and region confirmation: **Not specified**.
- Team size and role allocation: **Not specified**.
- Round 1 submission format and judging rubric: **Not specified**.
- Exact list of 10–15 schemes to verify: **Not specified**.
- Final request/response JSON schemas: **Not specified**.
