# Deploying ScholarPath

The static website and Lambda bundle can be built independently. The browser evaluates profiles locally by default. The Cloud option sends a profile only when the student selects it. Funding and roadmap run on-device.

## Prerequisites

- **Node.js** 22.12 or later with npm
- **AWS CLI** v2 ([install guide](https://aws.amazon.com/cli/))
- **SAM CLI** ([install guide](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html))
- **PowerShell** 5.1 or later (Windows) or PowerShell Core 7+ (cross-platform)
- **AWS Credentials** configured with deployment permissions

## Deployment Options

### Option A: S3 + CloudFront + Lambda (Recommended for Demo)

Automated deployment using the provided PowerShell scripts. Frontend is served from CloudFront with S3 origin, backend runs on Lambda with HTTP API Gateway.

#### Quick Start

From the repository root in PowerShell:

```powershell
# Verify prerequisites and check what will be deployed
.\scripts\deploy.ps1 -DryRun

# Deploy to AWS ap-south-1
.\scripts\deploy.ps1 -Region ap-south-1
```

The script will:
1. Create S3 bucket (private, Block Public Access enabled)
2. Create CloudFront distribution with Origin Access Control
3. Build and upload frontend to S3
4. Deploy backend Lambda and HTTP API via SAM
5. Rebuild frontend with API URL and re-upload
6. Invalidate CloudFront cache

**Stack Outputs:**
- `CloudFrontURL`: Public HTTPS URL for the application
- `ApiUrl`: Backend API endpoint
- `BucketName`: S3 bucket name
- `DistributionId`: CloudFront distribution ID

#### Teardown

To delete all AWS resources:

```powershell
.\scripts\teardown.ps1 -Region ap-south-1
```

This will:
- Empty the S3 bucket
- Delete frontend CloudFormation stack (S3 + CloudFront)
- Delete backend CloudFormation stack (Lambda + API Gateway)
- Remove CloudWatch logs

### Option B: AWS Amplify Hosting + Lambda (Legacy)

1. In Amplify Hosting connect Miss-asha/ScholarPath, select the approved feature/core-platform revision and use the root amplify.yml. The build runs npm ci, validates the production data, builds and publishes dist. Deploy the browser-first site and copy its exact HTTPS origin.
2. From the repo root run `sam deploy --guided --profile scholarpath --region ap-south-1 --template-file .aws-sam/build/template.yaml`. Choose stack scholarpath-api. Supply the Amplify HTTPS origin without a trailing slash for AllowedOrigin. Review the change set and IAM permission before confirming. SAM may use a deployment artifact bucket.
3. Copy the ApiUrl stack output to the Amplify frontend build variable VITE_API_URL. Redeploy the approved frontend revision. Only the public API URL belongs in that variable.
4. GET /health must return a pack hash and count. POST /evaluate with Content-Type application/json and body `{"profile":{},"asOf":"2026-11-30","scenario":"in_force"}`. Check an invalid profile returns 400. From the hosted origin verify CORS, compare local/cloud results, exercise all routes and inspect the seven-day CloudWatch log group. Never log student inputs.
5. Manual Amplify fallback: build with the desired VITE_API_URL and zip the **contents** of the newly built dist directory. Use Deploy without Git. The existing V1 ZIP belongs to the old checkpoint.

## Local Preflight

Before deploying, verify the build passes all checks:

```powershell
npm ci
npm run check
```

The check script runs:
1. Data validation (production mode)
2. TypeScript type checking
3. Vitest unit tests (83 tests)
4. Vite production build
5. Backend API bundle

All steps must pass before deployment.

## Testing the Deployment

### Automated Tests

```powershell
# Run Playwright browser tests against deployed URL
# (requires manual baseURL override or PLAYWRIGHT_BASE_URL env var)
npm run test:browser
```

### Manual Verification

1. **Frontend smoke test:**
   ```powershell
   curl -I <CloudFrontURL>
   # Expected: 200 OK, content-type: text/html
   ```

2. **S3 direct access test (should fail):**
   ```powershell
   curl -I https://<BucketName>.s3.ap-south-1.amazonaws.com/index.html
   # Expected: 403 Forbidden
   ```

3. **API health check:**
   ```powershell
   curl <ApiUrl>/health
   # Expected: {"status":"ok","verifiedSchemes":0,"packSha256":"..."}
   ```

4. **API evaluation test:**
   ```powershell
   curl -X POST <ApiUrl>/evaluate `
     -H "Content-Type: application/json" `
     -d '{"profile":{},"asOf":"2026-11-30","scenario":"in_force"}'
   # Expected: {"results":[],"packSha256":"..."}
   ```

5. **CORS preflight test:**
   ```powershell
   curl -X OPTIONS <ApiUrl>/evaluate `
     -H "Origin: <CloudFrontURL>" `
     -H "Access-Control-Request-Method: POST" `
     -H "Access-Control-Request-Headers: Content-Type" -v
   # Expected: 200 OK with Access-Control-Allow-Origin header
   ```

6. **Browser functional test:**
   - Open `<CloudFrontURL>` in browser
   - Click "Explore demo"
   - Click "Check my eligibility"
   - Verify demo data loads and UI is responsive

## Stack Details

### Frontend Stack (scholarpath-frontend)

- **S3 Bucket**: Private bucket with Block Public Access enabled
- **CloudFront Distribution**: 
  - Origin Access Control (OAC) for secure S3 access
  - HTTPS redirect enabled
  - Caching: index.html (no-cache), assets/* (1 year), other (1 day)
  - Error handling: 403/404 → /index.html (SPA routing)
  - Price class: US/Canada/Europe (lowest cost)
- **IAM**: Bucket policy allows CloudFront OAC read access only

### Backend Stack (scholarpath-api)

- **Lambda Function**: Node.js 22.x on ARM64, 256MB memory, 10s timeout
- **HTTP API Gateway**: Public endpoint with throttling (10 req/s rate, 20 burst)
- **CloudWatch Logs**: 7-day retention for evaluation logs
- **IAM**: Function role limited to writing its own log group
- **CORS**: Configured to accept requests only from CloudFront origin

## Cost Estimate (Free Tier)

All resources qualify for AWS Free Tier (12 months):

- **S3**: 5 GB storage, 20,000 GET requests/month (Demo uses <10 MB)
- **CloudFront**: 1 TB data transfer, 10M requests/month (Demo uses <100 MB)
- **Lambda**: 1M requests, 400K GB-seconds/month (Demo uses <1K invocations)
- **API Gateway HTTP**: 1M requests/month
- **CloudWatch Logs**: 5 GB ingestion, 5 GB storage/month

**Expected demo cost**: $0 (within free tier limits)

The SAM template limits the public API to rate 10/burst 20 and the function role to writing its log group. API calls, Lambda execution, artifact storage and CloudWatch can incur charges depending on traffic and credits. Keep API and frontend revisions paired. For rollback redeploy the last approved pair. After Demo Day, review stack, hosting and artifact storage with the account owner before deletion.

## Additional Resources

- [AWS Pricing Calculator](https://calculator.aws/) - Estimate costs for your usage
- [Amplify pricing](https://aws.amazon.com/amplify/pricing/)
- [HTTP API pricing](https://aws.amazon.com/api-gateway/pricing/)
- [Lambda pricing](https://aws.amazon.com/lambda/pricing/)
- [CloudFront pricing](https://aws.amazon.com/cloudfront/pricing/)
- [S3 pricing](https://aws.amazon.com/s3/pricing/)
