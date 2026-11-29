# ScholarPath

**Scholarship decisions with receipts — and what changes when the rules change.**

ScholarPath is an educational funding decision engine for Indian students and families. Instead of listing scholarships, it evaluates a student's profile against structured, source-cited government scheme rules, explains every decision, and shows how results would change if proposed rule revisions come into force.

Built for the **Campus to Cloud Hackathon** (Techfest, IIT Bombay) on **AWS**.

> **Project status: planning / early setup.** This README describes the planned prototype. Features and commands marked *(planned)* are **not implemented yet**. See [`context.md`](./context.md) and [`architecture.md`](./architecture.md).
>
> **Disclaimer:** ScholarPath is not an official government portal. Results are indicative. Always verify on the official scheme page before applying.

---

## Problem statement

Students and parents across India find it hard to discover, understand and plan for government scholarships across the whole educational journey. Rules are fragmented across central and state portals, differ by state, and change over time. Families can rarely see what the rules say as of when, whether schemes can be combined, or what would change if proposed revisions are notified.

Illustrative evidence from reporting found during research (re-verify before citing):

- Reporting on CAG audits describes scholarship funds reaching untraceable or ineligible beneficiaries, and some students claiming the same scholarship more than once.
- The income ceiling for the central SC post-matric scholarship was reported as unchanged at ₹2.5 lakh since 2013, with a revision to ₹4.5 lakh reported as planned from 2026-27, and one source reporting it as not yet formally notified.
- Maharashtra reported more than 93,000 applications pending verification.

ScholarPath targets **rule clarity, rule change, compatibility and planning**. It does not claim to fix fraud or verification backlogs. Sources and caveats are listed in [`context.md`](./context.md#2-problem-statement).

---

## Features

### Planned prototype scope *(none implemented yet)*

- **Explainable eligibility engine** — deterministic rules; four outcomes: *Eligible under known rules*, *Ineligible*, *Conditionally eligible*, *Insufficient information*.
- **Proof trees with citations** — each decision shows the predicates evaluated and their official sources.
- **Three-valued logic** — missing information is "unknown", never silently "ineligible".
- **Effective-dated rules with status** — in force, proposed, suspended or superseded.
- **Regulation scenario toggle** — compare current rules with proposed revisions, presented as a scenario, never a guaranteed entitlement.
- **Counterfactual explanations** — e.g., how far over an income ceiling a family is.
- **Compatibility checks** — detect exclusive or unknown scheme relationships and find the best compatible combination.
- **Financial gap analysis** — user-entered costs vs. potential benefits, without double-counting.
- **Roadmap-lite** — a three-stage look-ahead with editable assumptions.
- **Document and link info** — required documents, official guideline and application links, deadline status where verified.

### Optional / stretch *(not scheduled)*

Regulation change monitor, offline rule-extraction with human review, Hindi/Marathi, grounded assistant, parent/student dashboards.

### Principles

- **No LLM makes eligibility decisions.** Eligibility is deterministic and auditable.
- **No fabricated data.** Unknown stays unknown; every fact has a source or is null.
- **No sensitive data.** No Aadhaar, bank details, uploads or accounts.

---

## Screenshots

> Placeholders; screenshots will be added once the UI exists.

| Profile form | Results with proof tree |
|---|---|
| _Screenshot placeholder_ | _Screenshot placeholder_ |

| Scenario toggle and counterfactuals | Compatibility and gap analysis |
|---|---|
| _Screenshot placeholder_ | _Screenshot placeholder_ |

---

## Technology stack

| Layer | Technology |
|---|---|
| Language | TypeScript, JSON, YAML |
| Frontend | React, Vite, Tailwind CSS v4, Recharts |
| Validation | Zod |
| Backend | Node.js 22 on AWS Lambda, Amazon API Gateway (HTTP API) |
| Hosting | AWS Amplify Hosting |
| Infrastructure as code | AWS SAM |
| Testing | Vitest, fast-check |
| CI | GitHub Actions |
| Observability | Amazon CloudWatch |
| Optional / stretch | EventBridge, S3, DynamoDB, Amazon Bedrock/Textract (offline only) |

Development tooling: OpenAI Codex, AWS Kiro, Claude, GitHub, Windows.

---

## Architecture overview

```mermaid
flowchart LR
    UI["React UI"] --> ENG["Shared engine (src/engine)"]
    ENG --> PACK["Rule pack from data/schemes/*.json"]
    UI -. optional .-> API["API Gateway → Lambda (same engine)"]
    GH["GitHub main"] --> AMP["AWS Amplify Hosting"] --> UI
```

Details: [`architecture.md`](./architecture.md).

---

## Installation

> The repository is being initialised. Commands below follow the planned setup and the scripts planned for milestone M0.

### Prerequisites

- Windows with PowerShell (the planned development environment)
- Git, Node.js LTS, npm
- GitHub CLI (`gh`), AWS CLI, AWS SAM CLI
- An AWS account with permission to use CloudFormation, Lambda, API Gateway, IAM role creation and Amplify *(permissions and credits: Not specified)*

### Install tools (PowerShell)

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id GitHub.cli -e
winget install --id Amazon.AWSCLI -e
winget install --id Amazon.SAM-CLI -e
```

If a winget ID is not found, use `winget search <name>` or the official installers.

### Get the code

```powershell
git clone <repository-url> ScholarPath
cd ScholarPath
npm ci
```

The repository URL is **Not specified**.

---

## Setup and configuration

1. **AWS credentials.** Configure the AWS CLI (never commit keys), set the region (`ap-south-1` recommended) and verify:

   ```powershell
   aws configure
   aws configure set region ap-south-1
   aws sts get-caller-identity
   ```

2. **Environment variable.** The frontend needs `VITE_API_URL` (the deployed API base URL) only if the optional cloud mode is used. Define it in a local `.env` file (gitignored) or in the Amplify console.

3. **Secrets.** `.env*` files are gitignored. Do not commit credentials or any student data.

---

## How to run

> Scripts are **planned** (milestone M0) and may not exist yet.

```powershell
npm run dev            # start the local development server
npm run check          # validate data + typecheck + tests + build
npm run test           # run unit and property tests
npm run validate:data  # validate data/schemes/*.json
npm run build          # build the frontend (dist/)
npm run build:api      # bundle the Lambda handler to backend/dist/
```

### Deploy the backend (AWS SAM)

```powershell
npm run build:api
cd infra
sam validate --lint
sam deploy --guided     # first time; later: sam deploy
```

Suggested guided answers: stack name `scholarpath-api`, region `ap-south-1`, allow IAM role creation, accept the public-API prompt, save to `samconfig.toml`.

### Deploy the frontend (AWS Amplify Hosting)

Connect the GitHub repository's `main` branch in the Amplify console. The root `amplify.yml` runs `npm ci` and `npm run build` and publishes `dist/`. Set `VITE_API_URL` if cloud mode is used. A manual zip upload of `dist/` is the fallback.

---

## Project folder structure (planned)

```text
ScholarPath/
├── AGENTS.md              # Rules for AI coding agents
├── PROJECT_SPEC.md        # Build spec and milestones
├── context.md             # Project context and decisions
├── architecture.md        # Technical architecture
├── amplify.yml
├── infra/                 # AWS SAM template and config
├── backend/               # Thin Lambda handler
├── data/schemes/          # One JSON file per verified scheme
├── scripts/               # Data validation and rule-pack build
├── src/
│   ├── engine/            # Deterministic eligibility engine
│   └── ui/                # React UI
├── tests/
└── .github/workflows/     # CI
```

---

## Usage *(planned)*

1. Enter the student's profile. Every field is optional; missing fields produce "insufficient information" rather than "ineligible".
2. Review each scheme's result, its proof tree and official source links.
3. Read the counterfactuals (for example, how far over an income ceiling the family is).
4. Toggle **with proposed rules** to see how results would change if a revision is notified. This is a scenario, not an entitlement.
5. Check compatibility between schemes and compare costs against potential benefits.
6. Verify everything on the official scheme page before applying.

---

## Data policy

- Initial scope: central government and Maharashtra state schemes, targeting roughly 10–15 fully verified schemes (original target 15–25).
- Primary official sources only; secondary aggregators are not used as authority.
- Every rule, benefit, deadline and document field has a source (URL, locator, retrieval date) or is marked unknown.
- Pending revisions are recorded as `proposed` rules only after the status is confirmed at the primary source.
- Real scheme data is written by humans; AI agents may create only clearly marked fixtures that never ship to production.

---

## Future improvements

Regulation change monitoring, an offline rule-extraction pipeline with human review, additional states and schemes, Hindi and Marathi support, a grounded assistant, and parent/student dashboards. None of these is scheduled.

---

## Contributing

Project conventions (from `AGENTS.md` and the build plan):

1. Work on the `work` branch; `main` is deployable and auto-deploys.
2. Run `npm run check` before merging.
3. Scheme data: edit only your own `data/schemes/<id>.json`; cite primary sources; mark unknown fields as unknown; write test cases from the source text.
4. Never place eligibility logic outside `src/engine`; never use an LLM to decide eligibility.
5. Do not add dependencies without discussion.
6. Never commit secrets, credentials or student data.

A formal contribution process beyond this is **Not specified**.

---

## License

**Not specified.** No license has been chosen yet. Add a `LICENSE` file before making the repository public or accepting outside contributions.

---

## Acknowledgements

Built for the Campus to Cloud Hackathon by Techfest, IIT Bombay. Scheme information is sourced from official Government of India and Maharashtra government publications, subject to verification.
