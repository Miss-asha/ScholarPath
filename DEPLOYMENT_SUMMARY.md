# ScholarPath AWS Deployment Summary

## ✅ Completed Tasks

### 1. Infrastructure Templates Created
- **`infra/frontend-template.yaml`**: CloudFormation template for S3 + CloudFront
  - Private S3 bucket with Block Public Access enabled
  - CloudFront distribution with Origin Access Control (OAC)
  - HTTPS redirect, caching policies, SPA error handling
  - Security headers and compression enabled
  - ✅ Template validated successfully

- **`infra/template.yaml`**: SAM template for backend (already existed)
  - Lambda function (Node.js 22.x, ARM64, 256MB)
  - HTTP API Gateway with CORS
  - CloudWatch Logs (7-day retention)
  - Throttling: 10 req/s rate, 20 burst
  - ✅ Template validated successfully

### 2. Deployment Scripts Created
- **`scripts/deploy.ps1`**: PowerShell deployment orchestration
  - Automated deployment of frontend and backend stacks
  - Builds frontend with API URL integration
  - Uploads to S3 with correct cache headers
  - Invalidates CloudFront cache
  - ✅ Dry-run validation passed

- **`scripts/teardown.ps1`**: Clean resource deletion
  - Empties S3 bucket (all objects + versions)
  - Deletes CloudFormation stacks
  - Checks for SAM artifact buckets
  - Confirmation prompts for safety

### 3. Documentation Updated
- **`DEPLOYMENT.md`**: Complete deployment guide
  - Prerequisites and quick start instructions
  - Two deployment options (S3+CloudFront vs Amplify)
  - Testing procedures (automated and manual)
  - Stack details and cost estimates
  - Teardown instructions

### 4. Pre-Deployment Validation
- ✅ `npm ci` - Dependencies installed (164 packages)
- ✅ `npm run check` - All checks passed:
  - Data validation: 0 verified + 6 fictional records
  - TypeScript type checking: Passed
  - Vitest unit tests: 83/83 passed
  - Vite production build: Completed (dist/)
  - Backend API bundle: Built (backend/dist/handler.mjs)
- ✅ AWS credentials configured: `arn:aws:iam::319025931053:user/med-ai`
- ✅ Frontend CloudFormation template: Valid
- ✅ Backend SAM template: Valid
- ✅ Dry-run deployment script: Executed successfully

## 🔧 Prerequisites for Actual Deployment

### Required
1. **AWS CLI v2**: ✅ Installed and configured
2. **Node.js 22.12+**: ✅ Installed
3. **npm**: ✅ Installed
4. **PowerShell**: ✅ Available

### Missing
5. **SAM CLI**: ⚠️ Not installed on current machine

## 📋 Deployment Architecture

```
┌─────────────────────────────────────────────────┐
│          CloudFront Distribution                │
│  https://d<random>.cloudfront.net               │
│  - HTTPS redirect                               │
│  - Cache: index.html (no-cache)                 │
│  - Cache: assets/* (1 year)                     │
│  - Error handling: 403/404 → /index.html        │
└────────────────┬────────────────────────────────┘
                 │ Origin Access Control (OAC)
                 ↓
┌─────────────────────────────────────────────────┐
│          S3 Bucket (Private)                    │
│  scholarpath-frontend-<account-id>              │
│  - Block Public Access: ON                      │
│  - dist/ contents uploaded                      │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│          HTTP API Gateway                       │
│  https://<api-id>.execute-api.ap-south-1...     │
│  - CORS: CloudFront origin only                 │
│  - Throttling: 10 req/s, 20 burst               │
└────────────────┬────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────┐
│          Lambda Function                        │
│  - Runtime: Node.js 22.x (ARM64)                │
│  - Memory: 256 MB                               │
│  - Timeout: 10 seconds                          │
│  - Routes: GET /health, POST /evaluate          │
└────────────────┬────────────────────────────────┘
                 │ Logs only
                 ↓
┌─────────────────────────────────────────────────┐
│          CloudWatch Logs                        │
│  /scholarpath/scholarpath-api/evaluation        │
│  - Retention: 7 days                            │
└─────────────────────────────────────────────────┘
```

## 🚀 Deployment Steps

### Option A: With SAM CLI (Recommended)

1. **Install SAM CLI**:
   ```powershell
   # Using Chocolatey
   choco install aws-sam-cli
   
   # Or download from: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html
   ```

2. **Deploy**:
   ```powershell
   .\scripts\deploy.ps1 -Region ap-south-1
   ```

### Option B: Manual Deployment (Without SAM CLI)

#### Frontend Stack
```powershell
# 1. Deploy frontend infrastructure
aws cloudformation create-stack `
  --stack-name scholarpath-frontend `
  --template-body file://infra/frontend-template.yaml `
  --region ap-south-1 `
  --capabilities CAPABILITY_IAM

aws cloudformation wait stack-create-complete `
  --stack-name scholarpath-frontend `
  --region ap-south-1

# 2. Get stack outputs
$outputs = aws cloudformation describe-stacks `
  --stack-name scholarpath-frontend `
  --region ap-south-1 `
  --query 'Stacks[0].Outputs' | ConvertFrom-Json

$cloudFrontURL = ($outputs | Where-Object { $_.OutputKey -eq "CloudFrontURL" }).OutputValue
$bucketName = ($outputs | Where-Object { $_.OutputKey -eq "BucketName" }).OutputValue
$distributionId = ($outputs | Where-Object { $_.OutputKey -eq "DistributionId" }).OutputValue

Write-Host "CloudFront URL: $cloudFrontURL"
Write-Host "Bucket: $bucketName"
```

#### Backend Stack (Requires SAM CLI)
```powershell
# 3. Build and deploy backend
sam build --template-file infra/template.yaml --region ap-south-1

sam deploy `
  --stack-name scholarpath-api `
  --region ap-south-1 `
  --capabilities CAPABILITY_IAM `
  --parameter-overrides "AllowedOrigin=$cloudFrontURL" `
  --no-confirm-changeset

# 4. Get API URL
$apiOutputs = aws cloudformation describe-stacks `
  --stack-name scholarpath-api `
  --region ap-south-1 `
  --query 'Stacks[0].Outputs' | ConvertFrom-Json

$apiUrl = ($apiOutputs | Where-Object { $_.OutputKey -eq "ApiUrl" }).OutputValue
Write-Host "API URL: $apiUrl"
```

#### Frontend Upload
```powershell
# 5. Build frontend with API URL
$env:VITE_API_URL = $apiUrl
npm run build

# 6. Upload to S3
aws s3 cp dist/index.html "s3://$bucketName/index.html" `
  --region ap-south-1 `
  --cache-control "no-cache,no-store,must-revalidate" `
  --content-type "text/html; charset=utf-8"

aws s3 sync dist/assets "s3://$bucketName/assets" `
  --region ap-south-1 `
  --cache-control "public,max-age=31536000,immutable" `
  --delete

aws s3 sync dist/ "s3://$bucketName/" `
  --region ap-south-1 `
  --exclude "index.html" `
  --exclude "assets/*" `
  --cache-control "public,max-age=86400" `
  --delete

# 7. Invalidate CloudFront
aws cloudfront create-invalidation `
  --distribution-id $distributionId `
  --paths "/*" `
  --region ap-south-1
```

## 📊 Expected Outputs

After successful deployment:

```
CloudFrontURL:  https://d<random>.cloudfront.net
ApiUrl:         https://<api-id>.execute-api.ap-south-1.amazonaws.com
BucketName:     scholarpath-frontend-319025931053
DistributionId: E<random>
```

## ✅ Acceptance Criteria Validation

| Criterion | Command | Expected Result | Status |
|-----------|---------|----------------|--------|
| **1. Build passes** | `npm run check` | All tests pass | ✅ PASSED |
| **2. SAM template valid** | `aws cloudformation validate-template` | Valid | ✅ PASSED |
| **3. CloudFormation template valid** | `aws cloudformation validate-template` | Valid | ✅ PASSED |
| **4. Frontend accessible** | `curl -I <CloudFrontURL>` | 200 OK | ⏸️ Pending deployment |
| **5. S3 direct access blocked** | `curl -I <S3-URL>` | 403 Forbidden | ⏸️ Pending deployment |
| **6. API health check** | `curl <ApiUrl>/health` | 200 with JSON | ⏸️ Pending deployment |
| **7. CORS works** | `curl OPTIONS <ApiUrl>/evaluate` | CORS headers | ⏸️ Pending deployment |
| **8. Browser tests** | `npm run test:browser` | Tests pass | ⏸️ Pending deployment |
| **9. Idempotent deploy** | Re-run `deploy.ps1` | No errors | ⏸️ Pending deployment |

## 💰 Cost Estimate

**Free Tier Eligible (12 months)**:
- S3: 5 GB storage, 20,000 GET requests/month
- CloudFront: 1 TB data transfer, 10M requests/month
- Lambda: 1M requests, 400K GB-seconds/month
- API Gateway: 1M requests/month
- CloudWatch: 5 GB logs/month

**Demo Usage (1 week)**:
- Storage: ~1 MB
- Requests: <10,000
- Lambda invocations: <1,000
- Data transfer: <100 MB

**Expected Cost**: $0 (well within free tier)

## 🔒 Security Configuration

- ✅ S3 bucket is private (Block Public Access enabled)
- ✅ CloudFront serves via Origin Access Control (no public S3 URLs)
- ✅ HTTPS redirect enforced
- ✅ CORS limited to CloudFront origin only
- ✅ Lambda IAM role limited to log writes only
- ✅ API Gateway throttling configured
- ✅ No secrets or credentials in code or environment variables

## 📝 Next Steps

1. **Install SAM CLI** (if not using manual deployment)
2. **Review and approve deployment plan** (this document)
3. **Execute deployment**: `.\scripts\deploy.ps1`
4. **Validate deployment** using test commands
5. **Share CloudFront URL** with jury/stakeholders
6. **After demo**: Run `.\scripts\teardown.ps1` to clean up

## 🗑️ Teardown

To delete all resources:

```powershell
.\scripts\teardown.ps1 -Region ap-south-1
```

This will:
- Empty S3 bucket (all objects + versions)
- Delete frontend stack (S3 + CloudFront)
- Delete backend stack (Lambda + API Gateway)
- Warn about SAM artifact buckets

## 📞 Support

If issues occur:
- **CloudFormation errors**: Check AWS Console → CloudFormation → Events
- **Lambda errors**: Check CloudWatch Logs
- **Build errors**: Run `npm run check` locally first
- **CORS errors**: Verify AllowedOrigin matches CloudFront URL exactly

## 🎯 Ready for Deployment

**Status**: ✅ All prerequisites met except SAM CLI

**Recommendation**: Install SAM CLI then run `.\scripts\deploy.ps1` to deploy to AWS.

**Manual alternative**: Follow "Option B: Manual Deployment" steps above.
