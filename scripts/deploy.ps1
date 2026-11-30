#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Deploy ScholarPath to AWS (S3 + CloudFront + Lambda API)

.DESCRIPTION
    Orchestrates deployment of frontend (S3+CloudFront) and backend (SAM) stacks.
    Builds frontend with API URL, uploads to S3, invalidates CloudFront cache.

.PARAMETER Region
    AWS region for deployment (default: ap-south-1)

.PARAMETER FrontendStack
    CloudFormation stack name for frontend (default: scholarpath-frontend)

.PARAMETER BackendStack
    SAM stack name for backend API (default: scholarpath-api)

.PARAMETER DryRun
    Show what would be deployed without making changes

.EXAMPLE
    .\scripts\deploy.ps1 -DryRun
    .\scripts\deploy.ps1
    .\scripts\deploy.ps1 -Region ap-south-1
#>

param(
    [string]$Region = "ap-south-1",
    [string]$FrontendStack = "scholarpath-frontend",
    [string]$BackendStack = "scholarpath-api",
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

# Color output helpers
function Write-Step { param([string]$Message) Write-Host "[*] $Message" -ForegroundColor Cyan }
function Write-Success { param([string]$Message) Write-Host "[+] $Message" -ForegroundColor Green }
function Write-Error { param([string]$Message) Write-Host "[!] $Message" -ForegroundColor Red }
function Write-Warning { param([string]$Message) Write-Host "[!] $Message" -ForegroundColor Yellow }

# Verify prerequisites
Write-Step "Verifying prerequisites..."

if (-not (Get-Command aws -ErrorAction SilentlyContinue)) {
    Write-Error "AWS CLI not found. Install from https://aws.amazon.com/cli/"
    exit 1
}

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Error "npm not found. Install Node.js 22.12+ from https://nodejs.org/"
    exit 1
}

# Check AWS credentials
try {
    $identity = aws sts get-caller-identity --region $Region 2>&1 | ConvertFrom-Json
    Write-Success "AWS credentials valid: $($identity.Arn)"
} catch {
    Write-Error "AWS credentials not configured or invalid"
    exit 1
}

# Check if SAM CLI is available (optional - we can use CloudFormation directly)
$samAvailable = $null -ne (Get-Command sam -ErrorAction SilentlyContinue)
if (-not $samAvailable) {
    Write-Warning "SAM CLI not found - will use CloudFormation directly for backend"
}

Write-Step "Target region: $Region"
Write-Step "Frontend stack: $FrontendStack"
Write-Step "Backend stack: $BackendStack"

if ($DryRun) {
    Write-Warning "DRY RUN MODE - no resources will be created"
}

# Step 1: Deploy frontend stack (S3 + CloudFront)
Write-Step "Step 1: Deploying frontend infrastructure..."

$frontendTemplateFile = "infra/frontend-template.yaml"
if (-not (Test-Path $frontendTemplateFile)) {
    Write-Error "Frontend template not found: $frontendTemplateFile"
    exit 1
}

if ($DryRun) {
    Write-Step "Would deploy CloudFormation stack: $FrontendStack"
    aws cloudformation validate-template --template-body "file://$frontendTemplateFile" --region $Region | Out-Null
    Write-Success "Frontend template is valid"
} else {
    # Check if stack exists
    $stackExists = $false
    try {
        aws cloudformation describe-stacks --stack-name $FrontendStack --region $Region 2>&1 | Out-Null
        $stackExists = $true
    } catch {}

    if ($stackExists) {
        Write-Step "Updating existing frontend stack..."
        try {
            aws cloudformation update-stack `
                --stack-name $FrontendStack `
                --template-body "file://$frontendTemplateFile" `
                --region $Region `
                --capabilities CAPABILITY_IAM 2>&1 | Out-Null
            
            Write-Step "Waiting for stack update to complete..."
            aws cloudformation wait stack-update-complete --stack-name $FrontendStack --region $Region
            Write-Success "Frontend stack updated"
        } catch {
            if ($_.Exception.Message -match "No updates are to be performed") {
                Write-Success "Frontend stack already up to date"
            } else {
                throw
            }
        }
    } else {
        Write-Step "Creating new frontend stack..."
        aws cloudformation create-stack `
            --stack-name $FrontendStack `
            --template-body "file://$frontendTemplateFile" `
            --region $Region `
            --capabilities CAPABILITY_IAM | Out-Null
        
        Write-Step "Waiting for stack creation to complete (this may take 5-10 minutes)..."
        aws cloudformation wait stack-create-complete --stack-name $FrontendStack --region $Region
        Write-Success "Frontend stack created"
    }
}

# Get frontend stack outputs
if (-not $DryRun) {
    $frontendOutputs = aws cloudformation describe-stacks `
        --stack-name $FrontendStack `
        --region $Region `
        --query 'Stacks[0].Outputs' | ConvertFrom-Json
    
    $cloudFrontURL = ($frontendOutputs | Where-Object { $_.OutputKey -eq "CloudFrontURL" }).OutputValue
    $bucketName = ($frontendOutputs | Where-Object { $_.OutputKey -eq "BucketName" }).OutputValue
    $distributionId = ($frontendOutputs | Where-Object { $_.OutputKey -eq "DistributionId" }).OutputValue
    
    Write-Success "CloudFront URL: $cloudFrontURL"
    Write-Success "S3 Bucket: $bucketName"
    Write-Success "Distribution ID: $distributionId"
} else {
    # For dry run, use placeholders
    $cloudFrontURL = "https://d1234567890abc.cloudfront.net"
    $bucketName = "scholarpath-frontend-123456789012"
    $distributionId = "E1234567890ABC"
}

# Step 2: Build and upload frontend (initial build without API URL)
Write-Step "Step 2: Building frontend (initial build)..."

if (-not $DryRun) {
    # Install dependencies if needed
    if (-not (Test-Path "node_modules")) {
        Write-Step "Installing npm dependencies..."
        npm ci
    }

    # Build frontend without API URL first (optional evaluation)
    Write-Step "Building frontend assets..."
    npm run build

    Write-Success "Frontend build complete"

    # Upload to S3 with correct cache headers
    Write-Step "Uploading frontend to S3..."
    
    # Upload index.html with no-cache
    aws s3 cp dist/index.html "s3://$bucketName/index.html" `
        --region $Region `
        --cache-control "no-cache,no-store,must-revalidate" `
        --content-type "text/html; charset=utf-8"
    
    # Upload assets with long cache
    aws s3 sync dist/assets "s3://$bucketName/assets" `
        --region $Region `
        --cache-control "public,max-age=31536000,immutable" `
        --delete
    
    # Upload other files (images, etc.)
    aws s3 sync dist/ "s3://$bucketName/" `
        --region $Region `
        --exclude "index.html" `
        --exclude "assets/*" `
        --cache-control "public,max-age=86400" `
        --delete
    
    Write-Success "Frontend uploaded to S3"
} else {
    Write-Step "Would build frontend and upload to S3: $bucketName"
}

# Step 3: Deploy backend stack (SAM or CloudFormation)
Write-Step "Step 3: Deploying backend API..."

$backendTemplateFile = "infra/template.yaml"
if (-not (Test-Path $backendTemplateFile)) {
    Write-Error "Backend template not found: $backendTemplateFile"
    exit 1
}

# Build backend Lambda
if (-not $DryRun) {
    Write-Step "Building backend Lambda..."
    npm run build:api
    Write-Success "Backend build complete"
}

if ($DryRun) {
    Write-Step "Would deploy SAM/CloudFormation stack: $BackendStack"
    Write-Step "CORS AllowedOrigin would be set to: $cloudFrontURL"
    
    # Validate template
    if ($samAvailable) {
        sam validate --lint --region $Region --template-file $backendTemplateFile
    } else {
        aws cloudformation validate-template --template-body "file://$backendTemplateFile" --region $Region | Out-Null
    }
    Write-Success "Backend template is valid"
} else {
    if ($samAvailable) {
        # Use SAM CLI
        Write-Step "Building SAM application..."
        sam build --template-file $backendTemplateFile --region $Region
        
        Write-Step "Deploying SAM application..."
        sam deploy `
            --stack-name $BackendStack `
            --region $Region `
            --capabilities CAPABILITY_IAM `
            --parameter-overrides "AllowedOrigin=$cloudFrontURL" `
            --no-confirm-changeset `
            --no-fail-on-empty-changeset
    } else {
        # Use CloudFormation directly with pre-built handler
        Write-Step "Packaging backend for CloudFormation..."
        
        # Create deployment package
        $deployDir = "backend/deploy"
        if (Test-Path $deployDir) {
            Remove-Item -Recurse -Force $deployDir
        }
        New-Item -ItemType Directory -Path $deployDir | Out-Null
        Copy-Item "backend/dist/handler.mjs" "$deployDir/handler.mjs"
        
        # Package into zip
        $zipFile = "backend/deploy/function.zip"
        Compress-Archive -Path "$deployDir/handler.mjs" -DestinationPath $zipFile -Force
        
        Write-Step "Deploying backend with CloudFormation..."
        Write-Warning "CloudFormation deployment without SAM requires manual S3 artifact upload"
        Write-Warning "Please install SAM CLI or use the AWS Console to deploy infra/template.yaml"
        Write-Warning "Parameter AllowedOrigin should be: $cloudFrontURL"
        
        Write-Error "SAM CLI required for automated backend deployment"
        exit 1
    }
    
    Write-Success "Backend deployed"
}

# Get backend stack outputs
if (-not $DryRun) {
    $backendOutputs = aws cloudformation describe-stacks `
        --stack-name $BackendStack `
        --region $Region `
        --query 'Stacks[0].Outputs' | ConvertFrom-Json
    
    $apiUrl = ($backendOutputs | Where-Object { $_.OutputKey -eq "ApiUrl" }).OutputValue
    Write-Success "API URL: $apiUrl"
    
    # Step 4: Rebuild frontend with API URL
    Write-Step "Step 4: Rebuilding frontend with API URL..."
    
    $env:VITE_API_URL = $apiUrl
    npm run build
    
    Write-Success "Frontend rebuilt with API URL: $apiUrl"
    
    # Step 5: Re-upload frontend
    Write-Step "Step 5: Re-uploading frontend with API configuration..."
    
    aws s3 cp dist/index.html "s3://$bucketName/index.html" `
        --region $Region `
        --cache-control "no-cache,no-store,must-revalidate" `
        --content-type "text/html; charset=utf-8"
    
    aws s3 sync dist/assets "s3://$bucketName/assets" `
        --region $Region `
        --cache-control "public,max-age=31536000,immutable" `
        --delete
    
    aws s3 sync dist/ "s3://$bucketName/" `
        --region $Region `
        --exclude "index.html" `
        --exclude "assets/*" `
        --cache-control "public,max-age=86400" `
        --delete
    
    Write-Success "Frontend re-uploaded with API configuration"
    
    # Step 6: Invalidate CloudFront cache
    Write-Step "Step 6: Invalidating CloudFront cache..."
    
    $invalidation = aws cloudfront create-invalidation `
        --distribution-id $distributionId `
        --paths "/*" `
        --region $Region | ConvertFrom-Json
    
    Write-Success "Cache invalidation created: $($invalidation.Invalidation.Id)"
    Write-Step "Waiting for invalidation to complete (this may take a few minutes)..."
    
    aws cloudfront wait invalidation-completed `
        --distribution-id $distributionId `
        --id $invalidation.Invalidation.Id
    
    Write-Success "Cache invalidation complete"
}

# Summary
Write-Host ""
Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  ScholarPath Deployment Complete" -ForegroundColor Green
Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""

if (-not $DryRun) {
    Write-Host "Frontend URL:  $cloudFrontURL" -ForegroundColor White
    Write-Host "API URL:       $apiUrl" -ForegroundColor White
    Write-Host "S3 Bucket:     $bucketName" -ForegroundColor White
    Write-Host "Distribution:  $distributionId" -ForegroundColor White
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Yellow
    Write-Host "  1. Test frontend: curl -I $cloudFrontURL"
    Write-Host "  2. Test API health: curl $apiUrl/health"
    Write-Host "  3. Open in browser: $cloudFrontURL"
    Write-Host "  4. Run browser tests: npm run test:browser -- --config playwright.config.ts"
    Write-Host ""
    Write-Host "To tear down: .\scripts\teardown.ps1 -Region $Region" -ForegroundColor Gray
} else {
    Write-Host "Dry run complete - no resources were created" -ForegroundColor Yellow
    Write-Host "Run without -DryRun to deploy" -ForegroundColor Gray
}

Write-Host ""
