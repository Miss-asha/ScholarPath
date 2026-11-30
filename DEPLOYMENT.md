# Deploying ScholarPath

The static website and Lambda bundle can be built independently. The browser evaluates profiles locally by default. The Cloud option sends a profile only when the student selects it. Funding and roadmap run on-device.

## Local preflight

Use Node 22.12 or later, npm, AWS CLI v2 and SAM CLI. From the repository root in PowerShell:

```powershell
npm ci
npm run check
sam validate --lint --region ap-south-1 --template-file infra/template.yaml
sam build --region ap-south-1 --template-file infra/template.yaml
```

Confirm the team's account, region, Free Tier credits and budget. For Identity Center, run `aws configure sso --profile scholarpath`, then `aws sso login --profile scholarpath` and `aws sts get-caller-identity --profile scholarpath`. If the account owner cannot sign in, use the password recovery flow at [AWS sign-in](https://signin.aws.amazon.com/) or contact the account administrator. Never enter credentials in Vite variables.

## Approved deployment

1. In Amplify Hosting connect Miss-asha/ScholarPath, select the approved feature/core-platform revision and use the root amplify.yml. The build runs npm ci, validates the production data, builds and publishes dist. Deploy the browser-first site and copy its exact HTTPS origin.
2. From the repo root run `sam deploy --guided --profile scholarpath --region ap-south-1 --template-file .aws-sam/build/template.yaml`. Choose stack scholarpath-api. Supply the Amplify HTTPS origin without a trailing slash for AllowedOrigin. Review the change set and IAM permission before confirming. SAM may use a deployment artifact bucket.
3. Copy the ApiUrl stack output to the Amplify frontend build variable VITE_API_URL. Redeploy the approved frontend revision. Only the public API URL belongs in that variable.
4. GET /health must return a pack hash and count. POST /evaluate with Content-Type application/json and body `{"profile":{},"asOf":"2026-11-30","scenario":"in_force"}`. Check an invalid profile returns 400. From the hosted origin verify CORS, compare local/cloud results, exercise all routes and inspect the seven-day CloudWatch log group. Never log student inputs.
5. Manual Amplify fallback: build with the desired VITE_API_URL and zip the **contents** of the newly built dist directory. Use Deploy without Git. The existing V1 ZIP belongs to the old checkpoint.

The SAM template limits the public API to rate 10/burst 20 and the function role to writing its log group. Amplify builds, storage and transfer, API calls, Lambda execution, artifact storage and CloudWatch can incur charges depending on traffic and credits. Keep API and frontend revisions paired. For rollback redeploy the last approved pair. After Demo Day, review stack, hosting and artifact storage with the account owner before deletion.

## Current machine

The SDK credential provider reported no credentials. AWS CLI and SAM were absent from PATH. The project-local SAM CLI validated the template and packaged the final handler. One intermediate run encountered a Windows Application Control DLL block; a normal retry succeeded with protections enabled. The packaged and source handler SHA-256 digests matched. Use the official SAM CLI on an approved runner, run the commands above against the final code and compare the packaged handler to backend/dist/handler.mjs before deployment. Do not reuse an older .aws-sam directory. For this prebundled handler SAM can also package the original infra/template.yaml directly in an approved release environment.

For a cost estimate enter expected build minutes, outbound GB, API requests, Lambda duration and log ingestion for ap-south-1 in the [AWS Pricing Calculator](https://calculator.aws/). Existing account usage and credit eligibility affect the result. [Amplify pricing](https://aws.amazon.com/amplify/pricing/) · [HTTP API pricing](https://aws.amazon.com/api-gateway/pricing/)

After release approval, publish the reviewed feature branch with `git push origin feature/core-platform`. In GitHub Desktop select the ScholarPath repository, confirm feature/core-platform, inspect selected changes, commit with the approved title and choose **Push origin**. Keep the pre-existing V1 ZIP out of the release commit.
