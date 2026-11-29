# ScholarPath — Project Context

> **Document status:** Planning phase. Last updated 2026-11-29.
> **Source of truth:** the project planning conversation. Items are labelled **[User]** (stated or chosen by the project lead), **[Recommended]** (proposed during the technical review, not yet explicitly confirmed by the project lead) or **Not specified**.
> **Companion files:** [`architecture.md`](./architecture.md), [`README.md`](./README.md)

---

## 1. Project name and overview

**Name:** ScholarPath

**Working tagline [Recommended]:** *Scholarship decisions with receipts, and what changes when the rules change.*

**Overview [User]:** ScholarPath is intended to be India's intelligent scholarship lifecycle and educational funding planning platform. Rather than being a scholarship directory, it is meant to act as an **educational funding decision engine** that tells students and parents which government scholarships they may qualify for today, which could become available later, what conditions and documents apply, and how to plan education financing.

**Intended academic coverage [User]:** Class 1–5, Class 6–8, Class 9–10 (SSC), Class 11–12 (HSC), diploma, undergraduate, postgraduate, and doctoral studies / research fellowships.

**Context [User]:** Entry in the **Campus to Cloud Hackathon**, presented by Techfest, IIT Bombay, which involves building and deploying applications on AWS to solve real-world problems across India.

---

## 2. Problem statement

**[User]** Students and parents across India struggle to discover, understand and plan for government scholarship opportunities across an educational journey. Existing platforms (National Scholarship Portal, MahaDBT, myScheme, Buddy4Study and others) exist, so a simple aggregator, filter set or chatbot is not considered sufficient innovation.

**Framing refined during the review [Recommended]:** Scholarship rules are fragmented, vary by state, and change over time. No family can easily see what the rules say, *as of when*, whether a scheme can be combined with another, or what would change if proposed revisions are notified.

### Evidence gathered during the review

These figures come from secondary reporting found during the conversation. **They must be re-verified against primary sources before being used in any submission material.**

| Topic | Reported finding | Source |
|---|---|---|
| CAG audit of minority pre/post-matric schemes | At least ₹9 crore reportedly disbursed to over 11,000 beneficiaries who could not be traced or whose schools were non-operational; 472 pre-matric students across eight states reportedly claimed multiple scholarships worth ₹18.04 lakh | [Careers360](https://news.careers360.com/pre-post-matric-scholarship-minority-ineligible-fake-beneficiaries-thousands-nsp-national-scholarship-portal-crore-cag-report) |
| CAG Report No. 2 of 2024 (SE&GS) | 451 students reportedly availed ST pre-matric scholarship more than once, with excess payment of ₹10.22 lakh | [CAG report PDF](https://cag.gov.in/uploads/download_audit_report/2024/Report-No.-2-of-2024_SE&GS_English-066d9895d303503.59012457.pdf) |
| Minority scholarship schemes | Reported as frozen/stalled over alleged fraud; ministry reportedly flagged 6,055 suspicious institutes | [ThePrint](https://theprint.in/india/education/govts-minority-scholarship-scheme-frozen-3-yrs-as-probe-into-fraud-meanders-students-pay-price/2877988) |
| SC / OBC beneficiary counts | SC pre-matric reportedly fell from 31.22 lakh (2020-21) to 21.65 lakh (2024-25); OBC/EBC/DNT pre-matric from 54.95 lakh to 20.61 lakh. **The cause is not established by these figures.** | [The Wire](https://m.thewire.in/article/caste/funds-for-scholarships-for-students-from-marginalised-communities-underutilised-govt-data-shows-2) |
| Maharashtra verification backlog | Over 93,000 scholarship applications reported pending verification (state reply to the Legislative Council) | [Free Press Journal](https://www.freepressjournal.in/education/over-93000-scholarship-applications-from-students-pending-verification-in-maharashtra) |
| Tamil Nadu CAG audit | On average, 46% of schools in eight audited districts reportedly did not use the pre-matric scheme (2019–2022) | [Careers360](https://news.careers360.com/pms-scholarship-pre-post-matric-cag-audit-50-pc-tamil-nadu-schools-ssp-tnega-scheme-sc-st-students-fund-use-36000-delay-duplicate) |
| Rule volatility (SC post-matric) | Income ceiling reportedly unchanged at ₹2.5 lakh since April 2013; the government told Parliament it plans ₹4.5 lakh plus a course-fee cap from 2026-27. One secondary source reported the revision as **not formally notified**; status must be checked at the primary source | [Careers360](https://news.careers360.com/post-matric-scholarship-pms-for-sc-rules-change-msje-course-fee-cap-4-5-lakh-income-limit-next-year-social-justice-and-empowerment) |
| State variation | Gujarat reportedly approved a state-funded ₹2.5→6 lakh extension for SC male students (3,000-seat cap) | [Digital Gujarat guide](https://university.digitalgujaratscholarships.com/scholarships/post-matric-scholarship-sc-st/) |
| Source conflicts | Secondary sources disagree on Maharashtra EBC scheme benefits (one says up to 100% tuition; a college notice says 50% of tuition and 50% of exam fees up to ₹8 lakh) | Illustrates why primary-source verification is required |

### Honest limits of the evidence

- No rigorous national estimate was found of eligible students who never applied because they did not know their eligibility. **Do not claim one.**
- Most documented harm (fraud, backlogs, frozen schemes) is **supply-side**. ScholarPath addresses **rule clarity, rule change, compatibility and planning**, not fraud or verification backlogs.

---

## 3. Main objective

1. **[User]** Build a **functional, deployed prototype** on AWS for Round 1 of the hackathon in under 48 hours (from 2026-11-29).
2. **[User]** Qualify for the finals and maximise the chance of winning.
3. **[User]** Provide an explainable, deterministic scholarship eligibility and funding-planning experience, not a directory.

---

## 4. Why this project is being developed

- **[User]** Personal interest in solving the scholarship accessibility problem.
- **[User]** Scholarship schemes were one of five hackathon themes (local trains, university campuses, government portals, scholarship schemes, municipal water). An earlier subjective weighted analysis scored them: municipal water 9.1, scholarship schemes 8.5, local trains 8.3, university campuses 8.1, government portals 8.0 (out of 10, not official jury scores).
- **[User]** The project lead rejected the earlier JalGuard concept (water shortage prediction) as essentially a calculator with a dashboard, and also considered AquaGrid, ScholarGraph, CampusOS, CivicGraph and RailFlow before choosing the scholarship direction.
- **[Recommended]** The review concluded the idea is not fundamentally weak, but is average as originally specified; it becomes strong when reframed around a versioned, explainable rules engine with scenario analysis.

---

## 5. Target users

- **[User]** Students and parents across India navigating government scholarships.
- **[User]** Initial geographic and scheme scope: central government schemes and Maharashtra state schemes.
- **[User]** Hackathon judges, who need to understand the product in a short demonstration.
- Demographic detail, languages in use beyond optional Hindi/Marathi, and user research: **Not specified**.

---

## 6. Core features

Status key: **Planned** (nothing is implemented yet). Priority tiers come from the recommended scope in the technical review.

### Priority P0 / P1 — recommended prototype scope

| Feature | Description | Status |
|---|---|---|
| Explainable eligibility engine [User] | Deterministic rules. Returns one of four states: **Eligible under known rules**, **Ineligible**, **Conditionally eligible**, **Insufficient information**. Every decision comes with a proof tree and source citations | Planned |
| Three-valued logic [Recommended] | True / false / unknown evaluation, so missing information is never treated as ineligibility | Planned |
| Effective-dated, status-tagged rules [Recommended] | Each rule version has a status (in force, proposed, suspended, superseded) and validity dates | Planned |
| Scenario toggle / "Regulation Time Machine" [Recommended] | Compare results under in-force rules vs. proposed revisions; presented as a scenario, never a guaranteed entitlement | Planned |
| Counterfactual explanations [Recommended] | For failed numeric predicates, show the exact gap (e.g., amount over an income ceiling, marks short) | Planned |
| Compatibility engine [User] | Detect duplicate benefits, mutually exclusive schemes, unknown relationships; find the best compatible set by exact search | Planned |
| Financial gap analysis [User] | User-entered cost lines vs. potential benefits, capped per cost line to avoid double-counting | Planned |
| Roadmap-lite [User, reduced] | The original "Lifetime Scholarship Roadmap" reduced to a 3-stage look-ahead using user-editable assumptions | Planned |
| Document readiness [User] | Document checklists based on scheme requirements | Planned (stored in scheme data; UI depth **Not specified**) |
| Official links and deadline status [User] | Official guideline/application URLs; deadline shown as a status badge | Planned (reduced) |

### Recommended cuts / deferrals

Chatbot or RAG assistant, authentication, database, Bedrock in the decision path, multilingual support (Marathi labels only if time permits), parent/student dashboards, a graph database, and a full deadline-intelligence engine.

### Optional / stretch

- Regulation change monitor (scheduled fetch of official pages, hash and diff, flag "pack needs review").
- Offline Bedrock/Textract rule-extraction pipeline with mandatory human review.
- Hindi and Marathi support.

---

## 7. Technologies and programming languages

**Languages [User]:** TypeScript (frontend, backend, shared engine); JSON (scheme datasets); YAML (AWS SAM, Amplify, CI).

| Layer | Technology | Origin |
|---|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS (v4 via official Vite plugin), Recharts | User plan; Tailwind v4 detail Recommended |
| UI components | shadcn/ui | In the user's plan; **recommended to skip initially** |
| Validation | Zod | User |
| Backend | Node.js on AWS Lambda (`nodejs22.x`, arm64), Amazon API Gateway HTTP API | User plan; runtime/API type Recommended |
| Hosting | AWS Amplify Hosting (GitHub `main` → build → `dist`) | User |
| Infrastructure as code | AWS SAM | User |
| Observability | Amazon CloudWatch (default logs) | User |
| Testing | Vitest, fast-check (property-based tests) | Vitest: User; fast-check: Recommended |
| Build tooling | esbuild (bundle Lambda), npm scripts | Recommended |
| CI/CD | GitHub, GitHub Actions | User |
| Optional AWS | DynamoDB (only if persistent storage is necessary), Amazon Bedrock (only if genuinely useful), EventBridge (stretch monitor) | User / Recommended |
| AI dev tools | OpenAI Codex (implementation), AWS Kiro (infra/security review), Claude (review and strategy) | User |
| Dev environment | Windows, PowerShell, Git, Node.js LTS, AWS CLI, SAM CLI, GitHub CLI, GitHub Desktop | User / Recommended |

**Hard rule [User]:** an LLM must **not** be the authoritative eligibility decision-maker. LLMs may assist only with rule extraction or grounded Q&A, outside the decision path.

---

## 8. Current development status

**As of 2026-11-29 (end of planning conversation):**

- Nothing is implemented. The project lead stated that the repository, website, verified dataset and AWS deployment **had not yet been confirmed as created**.
- Completed so far: theme selection, concept refinement, independent critical evaluation, evidence research, architecture recommendation, and an execution plan including a master Codex prompt (`PROJECT_SPEC.md`), a Codex rules file (`AGENTS.md`), a Kiro prompt set, a schedule and checklists.
- Repository URL, AWS account details, team size, and Round 1 submission rules: **Not specified**.

---

## 9. Important decisions

| # | Decision | Origin |
|---|---|---|
| 1 | Choose the scholarship theme; build ScholarPath as a decision engine rather than a directory | User |
| 2 | Reject JalGuard as insufficiently sophisticated | User |
| 3 | Eligibility must be deterministic, rule-based and auditable; LLM never the decision-maker | User |
| 4 | Never fabricate schemes, benefits, deadlines or eligibility; unknown stays explicitly unknown | User |
| 5 | Prototype scope: central + Maharashtra schemes from official sources; no restricted government APIs | User |
| 6 | No Aadhaar, bank details or document uploads in the prototype | User |
| 7 | One GitHub monorepo; Codex and Kiro work on the same local repo without separate GitHub integrations; Codex and Kiro must not edit the same files simultaneously | User (workflow from prior advice, reviewed) |
| 8 | Reframe the flagship around a versioned rules engine with proposed-policy scenarios and counterfactuals | Recommended |
| 9 | Reduce the dataset target to roughly 10–15 fully verified schemes (original target 15–25) | Recommended |
| 10 | Deploy a skeleton to AWS by roughly hour 5; start data verification in hour 0 | Recommended |
| 11 | Use Codex locally (not Codex cloud); keep Kiro to infra/security tasks to conserve credits | Recommended |
| 12 | One Lambda + HTTP API; the same engine package runs in the browser and Lambda; no database or auth on day 1 | Recommended |
| 13 | One JSON file per scheme; test cases written by the human verifier from source text | Recommended |
| 14 | Two branches: `main` (auto-deploys) and `work` | Recommended |
| 15 | Build the Lambda bundle with an npm/esbuild script, then deploy via SAM | Recommended |

> Items marked **Recommended** were proposed in the review and have not been explicitly confirmed by the project lead. Confirm or revise them.

---

## 10. Requirements and constraints

**Hard constraints [User]**

- Less than 48 hours of development time.
- A functional working prototype, not mockups.
- Must deploy on AWS (subject to account permissions and credits, which are unconfirmed).
- A credible GitHub repository.
- No dependence on government permissions or restricted APIs.
- Avoid paid third-party APIs unless absolutely necessary.
- No fabricated data or misleading performance claims.
- Technical differentiation over feature count.
- Understandable to judges in a short demonstration.
- No secrets, AWS keys or sensitive student data in GitHub.

**Per-scheme record fields [User]:** scheme name, department, applicable academic stages, eligibility criteria, financial benefits, income restrictions, academic requirements, geographic restrictions, required documents, official guideline URL, official application URL, academic year, verification date, deadline status, compatibility restrictions.

**Official sources named [User]:** scholarships.gov.in, mahadbt.maharashtra.gov.in, myscheme.gov.in, socialwelfare.maharashtra.gov.in, education.gov.in, ugc.gov.in, aicte-india.org.

**Project lead profile [User]:** relatively inexperienced in full-stack development and GitHub repository management; works on Windows.

**Non-functional [Recommended]:** engine results identical in browser and Lambda; every decision carries at least one citation; no request-body logging; clear "not an official portal" disclaimer.

---

## 11. Pending tasks and future plans

### Immediate (hours 0–6)

- [ ] Confirm AWS identity, region (`ap-south-1`), credits, and permissions (CloudFormation, Lambda, API Gateway, IAM role creation, Amplify).
- [ ] Re-read the Round 1 submission rules.
- [ ] Install tooling; create the repository; add `AGENTS.md` and `PROJECT_SPEC.md`.
- [ ] Start primary-source verification of schemes (critical path).
- [ ] Deploy a "hello world" site (Amplify) and `/health` endpoint (SAM).

### Build milestones (from `PROJECT_SPEC.md`)

- [ ] **M0** Plumbing: scripts, schema, fixtures, data validator, CI, backend stub, `amplify.yml`
- [ ] **M1** Engine core + unit/property tests
- [ ] **M2** UI vertical slice (profile → results → proof tree), local vs. cloud parity test
- [ ] **M3** Scenario toggle + counterfactuals
- [ ] **M4** Compatibility + gap analysis
- [ ] **M5** Roadmap-lite
- [ ] **M6** Polish, README diagram, generated `DATA_SOURCES.md`, labelled demo personas

### Data

- [ ] Verify 10–15 schemes against primary sources; record URL, locator, retrieved date; two-person check.
- [ ] Encode proposed revisions as `proposed` rule versions only after confirming status at the primary source.
- [ ] Human-authored test cases per scheme.
- [ ] Validate against official portal questionnaires on 10–20 test personas (e.g., myScheme) and report disagreements.

### Submission

- [ ] Live URL tested on mobile; repository accessible to judges; README with architecture diagram.
- [ ] 2–3 minute demo video; pitch material if required; limitations slide.
- [ ] Secret scan; backup archive; submit about two hours early.

### Future (post-hackathon)

More states and schemes (rules added as data); regulation change monitoring; offline extraction pipeline with human review; Hindi/Marathi; grounded assistant; parent/student dashboards. All **Not scheduled**.
