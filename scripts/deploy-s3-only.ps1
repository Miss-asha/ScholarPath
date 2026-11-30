#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Deploy ScholarPath using S3 static website (CloudFront alternative)

.DESCRIPTION
    Deploys ScholarPath when CloudFront is not available (account verification needed).
    Uses S3 static website hosting instead - HTTP only, but functional for demo.

.PARAMETER Region
    AWS region for deployment (default: ap-south-1)
#>

param(
    [string]$Region = "ap-south-1"
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

function Write-Step { param([string]$Message) Write-Host "`n[*] $Message" -ForegroundColor Cyan }
function Write-Success { param([string]$Message) Write-Host "[+] $Message" -ForegroundColor Green }
function Write-Error { param([string]$Message) Write-Host "[!] $Message" -ForegroundColor Red }
function Write-Warning { param([string]$Message) Write-Host "[!] $Message" -ForegroundColor Yellow }

Write-Host ""
Write-Host "================================================================" -ForegroundColor Yellow
Write-Host "  ScholarPath S3-Only Deployment" -ForegroundColor White
Write-Host "  (CloudFront requires account verification)" -ForegroundColor Gray
Write-Host "================================================================" -ForegroundColor Yellow
Write-Host ""
Write-Host "This deployment uses S3 static website hosting instead of CloudFront." -ForegroundColor Gray
Write-Host "Result: HTTP (not HTTPS) URL, fully functional for demo/testing." -ForegroundColor Gray
Write-Host ""

$frontendStack = "scholarpath-frontend"
$backendStack = "scholarpath-api"

# Step 1: Deploy S3 static website
Write-Step "STEP 1: Deploy S3 Static Website"

Write-Host "Creating S3 bucket with static website hosting..."

try {
    aws cloudformation create-stack `
        --stack-name $frontendStack `
        --template-body file://infra/frontend-s3-only.yaml `
        --region $Region `
        --capabilities CAPABILITY_IAM
    
    Write-Success "Stack creation initiated"
    Write-Host "Waiting for stack creation (1-2 minutes)..." -ForegroundColor Yellow
    
    aws cloudformation wait stack-create-complete --stack-name $frontendStack --region $Region
    Write-Success "Frontend stack created successfully"
} catch {
    if ($_.Exception.Message -match "AlreadyExistsException") {
        Write-Warning "Stack already exists - using existing stack"
    } else {
        Write-Error "Stack creation failed: $_"
        exit 1
    }
}

# Get outputs
Write-Step "Getting Stack Outputs"

try {
    $outputs = aws cloudformation describe-stacks `
        --stack-name $frontendStack `
        --region $Region `
        --query 'Stacks[0].Outputs' | ConvertFrom-Json
    
    $websiteURL = ($outputs | Where-Object { $_.OutputKey -eq "WebsiteURL" }).OutputValue
    $bucketName = ($outputs | Where-Object { $_.OutputKey -eq "BucketName" }).OutputValue
    
    Write-Success "Website URL: $websiteURL"
    Write-Success "Bucket: $bucketName"
} catch {
    Write-Error "Could not get stack outputs: $_"
    exit 1
}

# Step 2: Build frontend
Write-Step "STEP 2: Build Frontend"

Write-Host "Installing dependencies if needed..."
if (-not (Test-Path "node_modules")) {
    npm ci
}

Write-Host "Building frontend..."
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Error "Build failed"
    exit 1
}

Write-Success "Frontend built successfully"

# Step 3: Upload to S3
Write-Step "STEP 3: Upload to S3"

Write-Host "Uploading all files to S3..."

aws s3 sync dist/ "s3://$bucketName/" `
    --region $Region `
    --delete `
    --cache-control "no-cache"

if ($LASTEXITCODE -eq 0) {
    Write-Success "Files uploaded successfully"
} else {
    Write-Error "Upload failed"
    exit 1
}

# Step 4: Check if SAM CLI is available for backend
Write-Step "STEP 4: Backend Deployment"

$samAvailable = $null -ne (Get-Command sam -ErrorAction SilentlyContinue)

if ($samAvailable) {
    Write-Success "SAM CLI detected - deploying backend..."
    
    Write-Host "Building backend..."
    npm run build:api
    
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Backend build failed"
        exit 1
    }
    
    Write-Host "Building SAM application..."
    sam build --template-file infra/template.yaml --region $Region
    
    if ($LASTEXITCODE -ne 0) {
        Write-Error "SAM build failed"
        exit 1
    }
    
    # For S3 static website, CORS origin is HTTP
    $corsOrigin = $websiteURL
    
    Write-Host "Deploying backend with CORS origin: $corsOrigin" -ForegroundColor Yellow
    
    sam deploy `
        --stack-name $backendStack `
        --region $Region `
        --capabilities CAPABILITY_IAM `
        --parameter-overrides "AllowedOrigin=$corsOrigin" `
        --no-confirm-changeset `
        --no-fail-on-empty-changeset
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Backend deployed successfully"
        
        # Get API URL
        $apiOutputs = aws cloudformation describe-stacks `
            --stack-name $backendStack `
            --region $Region `
            --query 'Stacks[0].Outputs' | ConvertFrom-Json
        
        $apiUrl = ($apiOutputs | Where-Object { $_.OutputKey -eq "ApiUrl" }).OutputValue
        Write-Success "API URL: $apiUrl"
        
        # Rebuild frontend with API URL
        Write-Step "STEP 5: Rebuild Frontend with API Integration"
        
        $env:VITE_API_URL = $apiUrl
        npm run build
        
        if ($LASTEXITCODE -eq 0) {
            Write-Success "Frontend rebuilt with API"
            
            # Re-upload
            Write-Host "Re-uploading frontend..."
            aws s3 sync dist/ "s3://$bucketName/" --region $Region --delete --cache-control "no-cache"
            Write-Success "Frontend updated with API integration"
        }
    } else {
        Write-Error "Backend deployment failed"
    }
} else {
    Write-Warning "SAM CLI not found - backend not deployed"
    Write-Host ""
    Write-Host "The frontend is deployed and functional with on-device evaluation." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "To deploy the backend later:" -ForegroundColor Yellow
    Write-Host "  1. Install SAM CLI from: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html" -ForegroundColor Gray
    Write-Host "  2. Re-run this script" -ForegroundColor Gray
    Write-Host ""
    
    $apiUrl = $null
}

# Summary
Write-Host ""
Write-Host "================================================================" -ForegroundColor Green
Write-Host "  Deployment Complete!" -ForegroundColor White
Write-Host "================================================================" -ForegroundColor Green
Write-Host ""

Write-Host "Frontend URL:  $websiteURL" -ForegroundColor White
if ($apiUrl) {
    Write-Host "API URL:       $apiUrl" -ForegroundColor White
}
Write-Host "S3 Bucket:     $bucketName" -ForegroundColor White
Write-Host ""

Write-Host "IMPORTANT NOTES:" -ForegroundColor Yellow
Write-Host "  - This is an HTTP URL (not HTTPS)" -ForegroundColor Gray
Write-Host "  - Suitable for demo and testing" -ForegroundColor Gray
Write-Host "  - For production HTTPS, AWS account needs CloudFront verification" -ForegroundColor Gray
Write-Host "  - Contact AWS Support to enable CloudFront on your account" -ForegroundColor Gray
Write-Host ""

Write-Host "Test the deployment:" -ForegroundColor Yellow
Write-Host "  curl $websiteURL" -ForegroundColor Gray
if ($apiUrl) {
    Write-Host "  curl $apiUrl/health" -ForegroundColor Gray
}
Write-Host ""

Write-Host "Open in browser:" -ForegroundColor Yellow
Write-Host "  Start-Process '$websiteURL'" -ForegroundColor Gray
Write-Host ""

Write-Host "To tear down:" -ForegroundColor Gray
Write-Host "  .\scripts\teardown.ps1 -Region $Region" -ForegroundColor Gray
Write-Host ""

# Save outputs for reference
@{
    WebsiteURL = $websiteURL
    BucketName = $bucketName
    ApiUrl = $apiUrl
    Region = $Region
    DeploymentType = "S3-Static-Website"
    Note = "HTTP only - CloudFront requires account verification"
} | ConvertTo-Json | Out-File -FilePath "deployment-outputs.json" -Encoding UTF8

Write-Success "Deployment details saved to deployment-outputs.json"
Write-Host ""
