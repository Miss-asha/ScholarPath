# Installing AWS SAM CLI on Windows

## Quick Install (Recommended)

### Option 1: Direct MSI Download

1. **Download the MSI installer:**
   - 64-bit: https://github.com/aws/aws-sam-cli/releases/latest/download/AWS_SAM_CLI_64_PY3.msi
   - Or visit: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html

2. **Run the installer:**
   - Double-click the downloaded MSI file
   - Follow the installation wizard
   - Accept the license agreement
   - Click "Install"

3. **Verify installation:**
   ```powershell
   # Close and reopen PowerShell, then run:
   sam --version
   ```
   
   Expected output: `SAM CLI, version 1.x.x`

### Option 2: Using Chocolatey (if installed)

```powershell
choco install aws-sam-cli
```

### Option 3: Using Scoop (if installed)

```powershell
scoop install aws-sam-cli
```

## After Installation

1. **Close and reopen PowerShell** to refresh PATH

2. **Verify SAM CLI works:**
   ```powershell
   sam --version
   aws --version
   ```

3. **Run deployment:**
   ```powershell
   cd C:\Users\Bharath kumar\ScholarPath
   .\scripts\deploy.ps1 -Region ap-south-1
   ```

## Alternative: Deploy Without SAM CLI

If you cannot install SAM CLI, use the manual deployment script:

```powershell
.\scripts\deploy-manual.ps1 -Region ap-south-1
```

This script will:
- Deploy the frontend (S3 + CloudFront)
- Guide you through backend deployment options
- Work with what's available on your system

## Troubleshooting

### "sam: command not found"

**Solution:** Close and reopen PowerShell after installation. The PATH variable needs to refresh.

### Installation fails with permissions error

**Solution:** Right-click PowerShell and "Run as Administrator", then try again.

### SAM CLI installed but old version

**Solution:** Uninstall the old version first:
```powershell
# Using MSI: Go to Control Panel > Programs > Uninstall
# Or download the latest MSI and install over it
```

## System Requirements

- Windows 10 or later
- 64-bit operating system
- PowerShell 5.1 or later
- AWS CLI v2
- Python 3.8+ (bundled with MSI installer)

## Why SAM CLI is Needed

SAM CLI is required to:
1. Package the Lambda function code
2. Upload it to an S3 staging bucket
3. Transform the SAM template into CloudFormation
4. Deploy the backend stack

Without it, you would need to manually:
- Create a Lambda function in AWS Console
- Upload the handler code
- Configure API Gateway
- Set up IAM roles
- Configure CORS

The SAM CLI automates all of this.
