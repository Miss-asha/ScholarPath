# AGENTS.md — ScholarPath
Scholarship eligibility checker: React/TS UI + shared `src/engine` + optional AWS Lambda. Planning phase, nothing built yet; see `architecture.md`, `PROJECT_SPEC.md`.
## Commands
`npm run check` (validate:data → typecheck → test → build) must pass before you stop; also `dev`, `build:pack`, `build:api`.
## Rules
- No LLM in eligibility decisions; rules are cited data run by deterministic TS. Missing input = unknown (Kleene logic), never ineligible.
- All decision logic lives in `src/engine` (pure TS, shared by browser + Lambda); `backend/handler.ts` is a thin adapter only.
- Never fabricate scheme data. `data/schemes/*.json` is human-only; agents may add only clearly marked `fixture` records.
- No PII, Aadhaar, auth, uploads, or request-body logging; never commit secrets (`.env*`).
## Workflow
- Ownership: Codex → `src/ backend/ tests/ scripts/`; Kiro → `infra/ .github/ .kiro/ DEPLOYMENT.md`; Claude reviews only.
- One agent at a time, one milestone per session; commit to `work`, merge to `main` only when `check` is green.
- Stack: TypeScript, Vite, Tailwind v4, Zod, Vitest + fast-check, AWS SAM (Lambda nodejs22.x, HTTP API); no database or auth in the prototype.
