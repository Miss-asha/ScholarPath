# Deploy ScholarPath to AWS - Quick Start

## Current Status

✅ **All deployment code is ready:**
- Frontend CloudFormation template validated
- Backend SAM template validated
- Deployment scripts created and tested
- Build passes all checks (83/83 tests)
- AWS credentials configured

⚠️ **Requires:** AWS SAM CLI installation

## Two Paths to Deploy

### Path A: Full Automated Deployment (Recommended)

**Steps:**

1. **Install SAM CLI** (5 minutes):
   ```powershell
   # Download and run:
   # https://github.com/aws/aws-sam-cli/releases/latest/download/AWS_SAM_CLI_64_PY3.msi
   # Then close and reopen PowerShell
   ```

2. **Deploy everything** (10-15 minutes):
   ```powershell
   cd "C:\Users\Bharath kumar\ScholarPath"
   .\scripts\deploy.ps1 -Region ap-south-1
   ```
   
   This single command will:
   - Create S3 bucket + CloudFront
   - Build and upload frontend
   - Deploy Lambda + API Gateway
   - Configure CORS
   - Invalidate CloudFront cache
   - Display all URLs

### Path B: Partial Deployment (Frontend Only)

**If you can't install SAM CLI right now:**

```powershell
cd "C:\Users\Bharath kumar\ScholarPath"
.\scripts\deploy-manual.ps1 -Region ap-south-1
```

This will:
- ✅ Deploy frontend to S3 + CloudFront (fully functional)
- ⏸️ Skip backend (you can add it later)
- 🔧 Frontend will work with on-device evaluation only

**Result:** Jury can see and use the app immediately, just without cloud API option.

## What You'll Get

After successful deployment:

```
✅ CloudFront URL: https://d<random>.cloudfront.net
   - Public HTTPS link for jury/stakeholders
   - Full SPA with on-device evaluation
   - Demo mode with 6 fictional schemes

✅ API URL: https://<random>.execute-api.ap-south-1.amazonaws.com
   - Backend endpoint (if SAM CLI deployed)
   - Optional cloud evaluation feature
   - Health check and evaluation routes

✅ All infrastructure in ap-south-1 region
✅ Within AWS Free Tier (zero cost for demo)
```

## Decision Time

**Choose your path:**

### 🚀 Path A: "I want the full deployment"
1. Download SAM CLI installer: https://github.com/aws/aws-sam-cli/releases/latest/download/AWS_SAM_CLI_64_PY3.msi
2. Install it (takes 2-3 minutes)
3. Close and reopen PowerShell
4. Run: `.\scripts\deploy.ps1 -Region ap-south-1`

### ⚡ Path B: "I need it deployed NOW"
1. Run: `.\scripts\deploy-manual.ps1 -Region ap-south-1`
2. Frontend will be live in 5-10 minutes
3. Add backend later when SAM CLI is installed

## Commands Ready to Run

**Everything is ready. When you decide which path, just run the command above.**

---

## Post-Deployment Testing

After deployment completes, test with:

```powershell
# Test frontend
$url = "<CloudFront-URL-from-output>"
curl -I $url

# Test API (if deployed)
$api = "<API-URL-from-output>"
curl "$api/health"

# Open in browser
Start-Process $url
```

## Teardown (After Demo)

When the demo is complete:

```powershell
.\scripts\teardown.ps1 -Region ap-south-1
```

This removes all AWS resources and costs stop immediately.

---

## Ready?

**All files created:**
- ✅ `infra/frontend-template.yaml`
- ✅ `infra/template.yaml` (backend, already existed)
- ✅ `scripts/deploy.ps1` (automated)
- ✅ `scripts/deploy-manual.ps1` (step-by-step)
- ✅ `scripts/teardown.ps1` (cleanup)
- ✅ `DEPLOYMENT.md` (documentation)
- ✅ `DEPLOYMENT_SUMMARY.md` (details)
- ✅ `SAM_CLI_INSTALL.md` (install guide)

**Your move:** Choose a path and run the command. I'm here if you hit any issues.
