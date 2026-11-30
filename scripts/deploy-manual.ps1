#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Manual deployment of ScholarPath without SAM CLI dependency

.DESCRIPTION
    Step-by-step deployment guide for ScholarPath when SAM CLI is not available.
    Provides commands to run manually with pauses for verification.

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
function Write-Command { param([string]$Message) Write-Host "    $Message" -ForegroundColor Yellow }

Write-Host ""
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "  ScholarPath Manual Deployment Guide" -ForegroundColor White
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "This script will guide you through manual deployment steps." -ForegroundColor Gray
Write-Host "Target Region: $Region" -ForegroundColor Gray
Write-Host ""

# Step 1: Frontend Infrastructure
Write-Step "STEP 1: Deploy Frontend Infrastructure (S3 + CloudFront)"
Write-Host "This creates the S3 bucket and CloudFront distribution."
Write-Host ""

$frontendStack = "scholarpath-frontend"
$backendStack = "scholarpath-api"

Write-Command "aws cloudformation create-stack --stack-name $frontendStack --template-body file://infra/frontend-template.yaml --region $Region --capabilities CAPABILITY_IAM"
Write-Host ""
$response = Read-Host "Execute this command? (y/n)"

if ($response -eq 'y') {
    try {
        aws cloudformation create-stack `
            --stack-name $frontendStack `
            --template-body file://infra/frontend-template.yaml `
            --region $Region `
            --capabilities CAPABILITY_IAM
        
        Write-Success "Stack creation initiated"
        Write-Host "Waiting for stack to complete (this takes 5-10 minutes)..." -ForegroundColor Yellow
        
        aws cloudformation wait stack-create-complete --stack-name $frontendStack --region $Region
        Write-Success "Frontend stack created successfully"
    } catch {
        if ($_.Exception.Message -match "AlreadyExistsException") {
            Write-Success "Stack already exists, using existing stack"
        } else {
            Write-Error "Failed: $_"
            exit 1
        }
    }
} else {
    Write-Host "Skipped - assuming stack already exists"
}

# Get stack outputs
Write-Step "Getting Frontend Stack Outputs"

try {
    $outputs = aws cloudformation describe-stacks `
        --stack-name $frontendStack `
        --region $Region `
        --query 'Stacks[0].Outputs' | ConvertFrom-Json
    
    $cloudFrontURL = ($outputs | Where-Object { $_.OutputKey -eq "CloudFrontURL" }).OutputValue
    $bucketName = ($outputs | Where-Object { $_.OutputKey -eq "BucketName" }).OutputValue
    $distributionId = ($outputs | Where-Object { $_.OutputKey -eq "DistributionId" }).OutputValue
    
    Write-Success "CloudFront URL: $cloudFrontURL"
    Write-Success "S3 Bucket: $bucketName"
    Write-Success "Distribution ID: $distributionId"
    
    # Save to file for later use
    @{
        CloudFrontURL = $cloudFrontURL
        BucketName = $bucketName
        DistributionId = $distributionId
    } | ConvertTo-Json | Out-File -FilePath "deployment-outputs.json" -Encoding UTF8
    
    Write-Host "Outputs saved to deployment-outputs.json" -ForegroundColor Gray
} catch {
    Write-Error "Could not get stack outputs: $_"
    exit 1
}

# Step 2: Build Frontend (without API URL first)
Write-Step "STEP 2: Build Frontend"

Write-Host "Building frontend assets..."
npm run build

if ($LASTEXITCODE -eq 0) {
    Write-Success "Frontend built successfully"
} else {
    Write-Error "Frontend build failed"
    exit 1
}

# Step 3: Upload to S3
Write-Step "STEP 3: Upload Frontend to S3"

Write-Host "Uploading index.html with no-cache headers..."
aws s3 cp dist/index.html "s3://$bucketName/index.html" `
    --region $Region `
    --cache-control "no-cache,no-store,must-revalidate" `
    --content-type "text/html; charset=utf-8"

Write-Host "Uploading assets with long cache..."
aws s3 sync dist/assets "s3://$bucketName/assets" `
    --region $Region `
    --cache-control "public,max-age=31536000,immutable" `
    --delete

Write-Host "Uploading other files..."
aws s3 sync dist/ "s3://$bucketName/" `
    --region $Region `
    --exclude "index.html" `
    --exclude "assets/*" `
    --cache-control "public,max-age=86400" `
    --delete

Write-Success "Frontend uploaded to S3"

# Step 4: Backend Deployment
Write-Step "STEP 4: Deploy Backend (Requires SAM CLI)"
Write-Host ""
Write-Host "The backend requires SAM CLI to deploy. You have two options:" -ForegroundColor Yellow
Write-Host ""
Write-Host "OPTION A: Install SAM CLI" -ForegroundColor White
Write-Host "  1. Download from: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html"
Write-Host "  2. Install the MSI package"
Write-Host "  3. Restart PowerShell"
Write-Host "  4. Run: sam --version"
Write-Host ""
Write-Host "OPTION B: Deploy via AWS Console (Manual)" -ForegroundColor White
Write-Host "  1. Build backend: npm run build:api"
Write-Host "  2. Create a ZIP file: Compress-Archive backend/dist/handler.mjs function.zip"
Write-Host "  3. Go to AWS Lambda Console"
Write-Host "  4. Create function manually with the template settings"
Write-Host ""

$samInstalled = $null -ne (Get-Command sam -ErrorAction SilentlyContinue)

if ($samInstalled) {
    Write-Success "SAM CLI detected!"
    
    Write-Host "Building backend..."
    npm run build:api
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Backend built"
    } else {
        Write-Error "Backend build failed"
        exit 1
    }
    
    Write-Host ""
    Write-Host "Building SAM application..."
    sam build --template-file infra/template.yaml --region $Region
    
    Write-Host ""
    Write-Host "Deploying backend stack with CORS origin: $cloudFrontURL" -ForegroundColor Yellow
    Write-Host ""
    Write-Command "sam deploy --stack-name $backendStack --region $Region --capabilities CAPABILITY_IAM --parameter-overrides `"AllowedOrigin=$cloudFrontURL`" --no-confirm-changeset --no-fail-on-empty-changeset"
    Write-Host ""
    
    $response = Read-Host "Deploy backend now? (y/n)"
    
    if ($response -eq 'y') {
        sam deploy `
            --stack-name $backendStack `
            --region $Region `
            --capabilities CAPABILITY_IAM `
            --parameter-overrides "AllowedOrigin=$cloudFrontURL" `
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
            
            # Update deployment outputs
            $deploymentData = Get-Content "deployment-outputs.json" | ConvertFrom-Json
            $deploymentData | Add-Member -NotePropertyName "ApiUrl" -NotePropertyValue $apiUrl -Force
            $deploymentData | ConvertTo-Json | Out-File -FilePath "deployment-outputs.json" -Encoding UTF8
            
            # Step 5: Rebuild frontend with API URL
            Write-Step "STEP 5: Rebuild Frontend with API URL"
            
            $env:VITE_API_URL = $apiUrl
            npm run build
            
            if ($LASTEXITCODE -eq 0) {
                Write-Success "Frontend rebuilt with API integration"
                
                # Step 6: Re-upload
                Write-Step "STEP 6: Re-upload Frontend"
                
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
                
                # Step 7: Invalidate CloudFront
                Write-Step "STEP 7: Invalidate CloudFront Cache"
                
                $invalidation = aws cloudfront create-invalidation `
                    --distribution-id $distributionId `
                    --paths "/*" | ConvertFrom-Json
                
                Write-Success "Cache invalidation created: $($invalidation.Invalidation.Id)"
                Write-Host "Waiting for invalidation to complete..."
                
                aws cloudfront wait invalidation-completed `
                    --distribution-id $distributionId `
                    --id $invalidation.Invalidation.Id
                
                Write-Success "Cache invalidation complete"
            }
        } else {
            Write-Error "Backend deployment failed"
        }
    }
} else {
    Write-Host ""
    Write-Host "SAM CLI not found. Please install it and re-run this script." -ForegroundColor Red
    Write-Host ""
    Write-Host "After installing SAM CLI, run this script again to deploy the backend." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "For now, the frontend is deployed and accessible at:" -ForegroundColor Yellow
    Write-Host $cloudFrontURL -ForegroundColor White
    Write-Host ""
    Write-Host "Without the backend, the cloud evaluation feature will not work," -ForegroundColor Yellow
    Write-Host "but the on-device evaluation will function normally." -ForegroundColor Yellow
    exit 0
}

# Summary
Write-Host ""
Write-Host "================================================================" -ForegroundColor Green
Write-Host "  Deployment Complete!" -ForegroundColor White
Write-Host "================================================================" -ForegroundColor Green
Write-Host ""

$finalOutputs = Get-Content "deployment-outputs.json" | ConvertFrom-Json

Write-Host "Frontend URL:  $($finalOutputs.CloudFrontURL)" -ForegroundColor White
if ($finalOutputs.ApiUrl) {
    Write-Host "API URL:       $($finalOutputs.ApiUrl)" -ForegroundColor White
}
Write-Host "S3 Bucket:     $($finalOutputs.BucketName)" -ForegroundColor White
Write-Host "Distribution:  $($finalOutputs.DistributionId)" -ForegroundColor White
Write-Host ""

Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "  1. Test frontend: curl -I $($finalOutputs.CloudFrontURL)" -ForegroundColor Gray
if ($finalOutputs.ApiUrl) {
    Write-Host "  2. Test API: curl $($finalOutputs.ApiUrl)/health" -ForegroundColor Gray
}
Write-Host "  3. Open in browser: $($finalOutputs.CloudFrontURL)" -ForegroundColor Gray
Write-Host ""
Write-Host "To tear down: .\scripts\teardown.ps1 -Region $Region" -ForegroundColor Gray
Write-Host ""
