# Current release checkpoint · 30 November 2026

Branch feature/core-platform retains V1 commit 96d881b. Release changes are local. Frontend and Node 22 Lambda build successfully. The app serves the warm editorial workspace and six licensed photographs. The production data gate excludes all 23 researched candidates, 31 extracted listing entries and two pending drafts. Eight researched identities overlap the extraction.

The extractor replay and review lanes, fresh/renewal branching, MEQ and percentile handling, mutually exclusive rate protection, photography, responsive styles, browser tests and deployment instructions are implemented. See TEST_REPORT.md for the final checks. The remaining external gates are two-person verification, current-rule reconciliation, AWS authentication and explicit publication/deployment approval. The previously tracked V1 deployment ZIP remains in history. Future ZIPs are ignored.

## Earlier checkpoint history

# Implementation progress

Branch `feature/core-platform` starts at `3238cbc` in the existing Git repository. The starting tree contained planning documents and ten project skills. The first unfinished milestone was M0.

## Working increment

1. Build and validate separate verified and fictional rule packs.
2. Exercise all four eligibility states against cited predicates.
3. Run profile → proof → policy comparison in a browser.
4. Check the optimizer and editable roadmap against the shared evaluator.
5. Build both artifacts, validate infrastructure and record release evidence.

Initial tool check found Node 24 and Git 2.56.0 on PATH. A workspace-local Node 22 installation supplies npm and matches Lambda. Production scheme records await the human verification team.

---

## Session 2 — Kiro recovery (2026-11-30)

### State on arrival

Codex reached its usage limit with seven files modified and three new files referenced but not yet created.
`npm run typecheck` reported two missing modules:

- `src/ui/Transparency` — imported lazily in `App.tsx` for the `#methodology` route.
- `src/ui/CandidateExplorer` — imported lazily in `src/ui/Results.tsx`.

Additionally, `App.tsx` imported `./ui/workspace.css` which did not exist.
All 78 existing tests were passing and data validation was green.

### Work done in Session 2

**Created `src/ui/workspace.css`**
Styles for the Student Workspace / My Profile dashboard, the wizard-style assessment form, the session snapshot strip on the Overview, the stage-coverage bar, and the new CandidateExplorer section. Includes responsive breakpoints and a `prefers-reduced-motion` rule.

**Created `src/ui/Transparency.tsx`**
Methodology and data sources page served at `#methodology`. Covers how decisions are made, the data pipeline, all 10 research candidates from `data/candidates/catalog.json`, official sources consulted, legal disclaimer, and privacy statement at `#methodology/privacy`.

**Created `src/ui/CandidateExplorer.tsx`**
Research-candidate explorer shown at the foot of the Eligibility Results page (non-demo mode only). Filters by current profile stage.

### Verification (Session 2)

```
npm run validate:data  → 0 verified, 5 fictional
npm run typecheck      → 0 errors
npm test               → 78/78 passed
npm run build          → dist built successfully
```

---

## Session 3 — Kiro continuation (2026-11-30)

### Work done in Session 3

**New demo fixture: `data/fixtures/demo-prism.json`**
School-stage (Class 6–8, Class 9–10, SSC) pre-matric scholarship with two rule versions:
- In-force: ₹2 lakh income ceiling, SC/ST/OBC category required.
- Proposed: raised ceiling at ₹3.5 lakh (fictional scenario for Time Machine demo).
- Monthly benefit (₹450/month × 10 months) + annual book grant (₹1,000).
- Full document checklist with reason and preparation fields.
- 4 test cases covering all required outcomes including the with_proposed conditional.
Data validation: 6 fictional fixtures pass.

**Two review-ready records in `data/review/`**
- `data/review/nsp-central-sector.json` — Central Sector Scholarship for College and University Students (MoE). Full official citations from `scholarships.gov.in`, proper predicates (stage, income ≤ ₹8L, marks ≥ 80th percentile), two `requires_external` conditions (percentile externality, institution type), 5 benefit components, 5 documents, 4 test cases. Ready for two-person human sign-off.
- `data/review/nsp-pmss-rpf.json` — Prime Minister's Scholarship for RPF/RPSF (Ministry of Railways). Monthly benefit with duration (₹3,000/₹2,500 × 10 months), RPF ward condition as `requires_external`, 4 test cases. Ready for review.

**Human review workflow: `HUMAN_REVIEW_QUEUE.md`**
Documents the two-person verification requirement, step-by-step review process, and the status table.

**Policy Time Machine rewrite: `src/ui/Policy.tsx`**
Complete visual overhaul:
- Color-coded before/after rule diff (red background for current, green for comparison).
- `RuleDiff` component with explicit "Current rule" / "Under comparison" labels and inline citations.
- `newly-accessible` callout with a trending-up icon and benefit amount when a student becomes newly eligible under a comparison.
- Cross-collection change list shows which other schemes also change, with a one-click "Inspect" button to switch schemes.
- Diff badge showing how many rules changed between versions.

**UI enhancements: `src/ui/styles.css`**
- Page transition animations: `view-enter` keyframe applied to all main-shell children (22 ms ease-out, respects `prefers-reduced-motion`).
- Footer nav links styled (Methodology & data sources, Privacy).
- Proof tree polish: `proof-leaf` and `proof-group` detail/summary with animations.
- Policy diff styling: `delta-before`, `delta-after`, `newly-accessible`, `timeline-change`.
- Scheme card micro-interaction (subtle box-shadow on hover/open).
- Dashboard panel progress bar polish.
- Results page `approved-empty` section improved with blue tones.
- `scheme-facts` dl in result cards styled with structured columns.

**Documentation created**
- `TEST_REPORT.md` — test results, manual checklist, known gaps.
- `DEMO_SCRIPT.md` — 2–3 minute presentation script for hackathon judges with key talking points.
- `DATA_SOURCES.md` — updated with Session 3 status (review-ready records, candidate catalog count).

### Verification (Session 3)

```
npm run validate:data  → 0 verified, 6 fictional fixtures pass
npm run typecheck      → 0 errors
npm test               → 78/78 passed
npm run build          → dist built in ~3.1 s; demo-pack.js grew to 19.95 kB (new prism fixture)
npm run check          → all stages green
```

Build output:
- `dist/assets/index-*.css` 49 kB (up from 45 kB — added transitions, diff styles, dashboard polish)
- `dist/assets/demo-pack-*.js` 19.95 kB (up from 15 kB — new prism fixture)
- All other chunks unchanged

### What remains (highest priority)

1. **Human verification**: Two records in `data/review/` need two distinct named reviewers before entering `data/schemes/`. Once one record is approved, the verified collection goes from 0 to 1 and the app shows real eligibility decisions.

2. **Demonstration**: Run `npm run dev -- --port 5174`, open http://127.0.0.1:5174, click "Explore demo", verify the Regulation Time Machine shows the Prism income-ceiling scenario and the proof tree diff renders correctly.

3. **Browser tests**: Run `npx playwright test` after confirming the dev server works. The Playwright config is in `playwright.config.ts`.

4. **AWS deployment**: `ScholarPath-deploy.zip` contains the dist. `backend/dist/handler.mjs` is built. Needs account confirmation before `sam deploy`. See `infra/template.yaml` and `amplify.yml`.

5. **More demo schemes**: Consider adding a disability-focused scheme and a Doctoral/research fellowship to the fixtures to show full academic-stage coverage in the demo.
