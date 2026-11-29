---
name: aws-serverless-deploy
description: Use for AWS SAM, Lambda/API Gateway, Amplify Hosting, deployment troubleshooting and smoke tests.
---

# Aws Serverless Deploy

Read architecture.md sections 2,5,7 and existing infra files. Target minimal AWS footprint: Amplify static hosting, one Lambda nodejs22.x arm64, HTTP API and CloudWatch; no DB/auth unless approved. Check actual runtime availability and permissions before deployment.
1. Inspect package scripts, build:pack, backend esbuild output and SAM CodeUri/Handler compatibility. Ensure same rule pack/engine across browser and Lambda. Validate requests with Zod, no body logging, limited log retention, throttling and explicit production CORS.
2. Prepare amplify.yml with npm ci, production data validation/build and dist artifacts. Verify clean install and build locally. Document environment variables as non-secret public API URLs, not AWS keys.
3. Run read-only identity check aws sts get-caller-identity if authorised; never print keys. Confirm region ap-south-1 or actual hackathon region, budget, account permissions and expected resources. Run sam validate --lint and sam build using repo paths.
4. STOP before provisioning or changing resources, enabling billing, IAM changes, or connecting GitHub to deployment. Present exact commands, cost risks and rollback plan for human approval. After approval only, deploy with sam deploy --guided, capture outputs; connect Amplify to approved main branch and API URL.
5. Smoke test live health and evaluate endpoints with synthetic input; compare local/cloud, CORS and errors; open hosted URL and verify functionality. If Lambda unavailable, clearly disclose frontend local-mode fallback; do not claim cloud API deployed.
Acceptance: real URL and test evidence if deployed; otherwise validated deployment files plus specific blocker. See references/release-checklist.md.
