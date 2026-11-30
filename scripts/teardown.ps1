#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Tear down ScholarPath AWS resources

.DESCRIPTION
    Deletes CloudFormation stacks and empties S3 buckets.
    Removes all AWS resources created by deploy.ps1

.PARAMETER Region
    AWS region where resources were deployed (default: ap-south-1)

.PARAMETER FrontendStack
    CloudFormation stack name for frontend (default: scholarpath-frontend)

.PARAMETER BackendStack
    SAM stack name for backend API (default: scholarpath-api)

.PARAMETER Force
    Skip confirmation prompts

.EXAMPLE
    .\scripts\teardown.ps1
    .\scripts\teardown.ps1 -Force
    .\scripts\teardown.ps1 -Region ap-south-1
#>

param(
    [string]$Region = "ap-south-1",
    [string]$FrontendStack = "scholarpath-frontend",
    [string]$BackendStack = "scholarpath-api",
    [switch]$Force
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

# Color output helpers
function Write-Step { param([string]$Message) Write-Host "[*] $Message" -ForegroundColor Cyan }
function Write-Success { param([string]$Message) Write-Host "[+] $Message" -ForegroundColor Green }
function Write-Error { param([string]$Message) Write-Host "[!] $Message" -ForegroundColor Red }
function Write-Warning { param([string]$Message) Write-Host "[!] $Message" -ForegroundColor Yellow }

# Verify AWS CLI
if (-not (Get-Command aws -ErrorAction SilentlyContinue)) {
    Write-Error "AWS CLI not found"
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

Write-Host ""
Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Red
Write-Host "  ScholarPath Teardown" -ForegroundColor Red
Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Red
Write-Host ""
Write-Host "This will DELETE the following resources:" -ForegroundColor Yellow
Write-Host "  • Frontend stack: $FrontendStack" -ForegroundColor White
Write-Host "  • Backend stack: $BackendStack" -ForegroundColor White
Write-Host "  • S3 bucket and all contents" -ForegroundColor White
Write-Host "  • CloudFront distribution" -ForegroundColor White
Write-Host "  • Lambda function and logs" -ForegroundColor White
Write-Host "  • API Gateway" -ForegroundColor White
Write-Host ""
Write-Host "Region: $Region" -ForegroundColor Gray
Write-Host ""

if (-not $Force) {
    $confirmation = Read-Host "Type 'DELETE' to confirm"
    if ($confirmation -ne "DELETE") {
        Write-Warning "Teardown cancelled"
        exit 0
    }
}

# Check if stacks exist
$frontendExists = $false
$backendExists = $false
$bucketName = $null

try {
    $frontendStack = aws cloudformation describe-stacks --stack-name $FrontendStack --region $Region 2>&1 | ConvertFrom-Json
    $frontendExists = $true
    
    # Get bucket name from outputs
    $outputs = $frontendStack.Stacks[0].Outputs
    $bucketName = ($outputs | Where-Object { $_.OutputKey -eq "BucketName" }).OutputValue
    
    Write-Step "Found frontend stack with bucket: $bucketName"
} catch {
    Write-Warning "Frontend stack not found: $FrontendStack"
}

try {
    aws cloudformation describe-stacks --stack-name $BackendStack --region $Region 2>&1 | Out-Null
    $backendExists = $true
    Write-Step "Found backend stack: $BackendStack"
} catch {
    Write-Warning "Backend stack not found: $BackendStack"
}

if (-not $frontendExists -and -not $backendExists) {
    Write-Warning "No stacks found - nothing to delete"
    exit 0
}

# Step 1: Empty S3 bucket
if ($bucketName) {
    Write-Step "Step 1: Emptying S3 bucket: $bucketName"
    
    try {
        # Delete all objects
        $objects = aws s3api list-objects-v2 --bucket $bucketName --region $Region --query 'Contents[].Key' --output json 2>&1 | ConvertFrom-Json
        
        if ($objects -and $objects.Count -gt 0) {
            Write-Step "Deleting $($objects.Count) objects..."
            aws s3 rm "s3://$bucketName" --recursive --region $Region
            Write-Success "S3 bucket emptied"
        } else {
            Write-Success "S3 bucket already empty"
        }
        
        # Delete all object versions (if versioning was enabled)
        $versions = aws s3api list-object-versions --bucket $bucketName --region $Region --query 'Versions[].{Key:Key,VersionId:VersionId}' --output json 2>&1 | ConvertFrom-Json
        
        if ($versions -and $versions.Count -gt 0) {
            Write-Step "Deleting $($versions.Count) object versions..."
            foreach ($version in $versions) {
                aws s3api delete-object --bucket $bucketName --key $version.Key --version-id $version.VersionId --region $Region | Out-Null
            }
            Write-Success "Object versions deleted"
        }
        
        # Delete delete markers
        $deleteMarkers = aws s3api list-object-versions --bucket $bucketName --region $Region --query 'DeleteMarkers[].{Key:Key,VersionId:VersionId}' --output json 2>&1 | ConvertFrom-Json
        
        if ($deleteMarkers -and $deleteMarkers.Count -gt 0) {
            Write-Step "Deleting $($deleteMarkers.Count) delete markers..."
            foreach ($marker in $deleteMarkers) {
                aws s3api delete-object --bucket $bucketName --key $marker.Key --version-id $marker.VersionId --region $Region | Out-Null
            }
            Write-Success "Delete markers removed"
        }
    } catch {
        Write-Warning "Could not empty bucket (may not exist): $_"
    }
} else {
    Write-Step "Step 1: No bucket to empty"
}

# Step 2: Delete frontend stack
if ($frontendExists) {
    Write-Step "Step 2: Deleting frontend stack: $FrontendStack"
    
    try {
        aws cloudformation delete-stack --stack-name $FrontendStack --region $Region
        
        Write-Step "Waiting for stack deletion (this may take 5-10 minutes)..."
        aws cloudformation wait stack-delete-complete --stack-name $FrontendStack --region $Region
        
        Write-Success "Frontend stack deleted"
    } catch {
        Write-Error "Failed to delete frontend stack: $_"
    }
} else {
    Write-Step "Step 2: Frontend stack not found"
}

# Step 3: Delete backend stack
if ($backendExists) {
    Write-Step "Step 3: Deleting backend stack: $BackendStack"
    
    try {
        aws cloudformation delete-stack --stack-name $BackendStack --region $Region
        
        Write-Step "Waiting for stack deletion..."
        aws cloudformation wait stack-delete-complete --stack-name $BackendStack --region $Region
        
        Write-Success "Backend stack deleted"
    } catch {
        Write-Error "Failed to delete backend stack: $_"
    }
} else {
    Write-Step "Step 3: Backend stack not found"
}

# Step 4: Check for SAM artifacts bucket
Write-Step "Step 4: Checking for SAM deployment artifacts..."

try {
    $samBuckets = aws s3 ls --region $Region 2>&1 | Select-String "aws-sam-cli-managed"
    
    if ($samBuckets) {
        Write-Warning "SAM deployment artifact buckets found:"
        Write-Host $samBuckets -ForegroundColor Gray
        Write-Host ""
        Write-Host "These buckets contain deployment artifacts and may incur storage costs." -ForegroundColor Yellow
        Write-Host "To delete them manually:" -ForegroundColor Yellow
        Write-Host "  aws s3 rb s3://<bucket-name> --force --region $Region" -ForegroundColor Gray
        Write-Host ""
        Write-Host "Note: Deleting SAM buckets will prevent rollback of deleted stacks." -ForegroundColor Gray
    } else {
        Write-Success "No SAM artifact buckets found"
    }
} catch {
    Write-Step "Could not list SAM buckets"
}

# Summary
Write-Host ""
Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Green
Write-Host "  Teardown Complete" -ForegroundColor Green
Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Green
Write-Host ""
Write-Host "All ScholarPath resources have been deleted from region: $Region" -ForegroundColor White
Write-Host ""
Write-Host "Verification:" -ForegroundColor Yellow
Write-Host "  aws cloudformation list-stacks --region $Region --query 'StackSummaries[?contains(StackName, ``scholarpath``)]'" -ForegroundColor Gray
Write-Host "  aws s3 ls --region $Region | grep scholarpath" -ForegroundColor Gray
Write-Host ""
