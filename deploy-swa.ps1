<#
.SYNOPSIS
  Manually builds the Angular app and deploys it to Azure Static Web Apps
  using the SWA deployment token.

.DESCRIPTION
  1. Installs dependencies (if node_modules is missing).
  2. Builds the Angular app in production mode.
  3. Deploys the build output using the Azure Static Web Apps CLI.

.PARAMETER DeploymentToken
  The deployment token from the Azure Static Web Apps resource
  (Overview → "Manage deployment token"). If omitted, the script reads
  the $env:SWA_DEPLOYMENT_TOKEN environment variable.

.PARAMETER Env
  SWA environment to deploy to. Default: 'production'.
  Use any other name (e.g. 'staging') to publish a preview environment.

.EXAMPLE
  ./deploy-swa.ps1 -DeploymentToken "xxxxxx..."

.EXAMPLE
  $env:SWA_DEPLOYMENT_TOKEN = "xxxxxx..."
  ./deploy-swa.ps1
#>

[CmdletBinding()]
param(
  [string] $DeploymentToken = $env:SWA_DEPLOYMENT_TOKEN,
  [string] $Env = 'production'
)

$ErrorActionPreference = 'Stop'
Set-Location -Path $PSScriptRoot

if ([string]::IsNullOrWhiteSpace($DeploymentToken)) {
  Write-Error "No deployment token. Pass -DeploymentToken or set `$env:SWA_DEPLOYMENT_TOKEN."
  exit 1
}

# The Angular 'application' builder writes the deployable site here:
$AppOutput = 'dist/circuit-quest/browser'

Write-Host "[1/3] Installing dependencies..." -ForegroundColor Cyan
if (-not (Test-Path './node_modules')) {
  npm install --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} else {
  Write-Host "      node_modules present — skipping npm install."
}

Write-Host "[2/3] Building Angular app (production)..." -ForegroundColor Cyan
npx ng build --configuration=production
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

if (-not (Test-Path $AppOutput)) {
  Write-Error "Build output not found at '$AppOutput'. Check angular.json outputPath."
  exit 1
}

Write-Host "[3/3] Deploying to Azure Static Web Apps (env: $Env)..." -ForegroundColor Cyan
# --no-use-keychain: avoid interactive keychain prompts on Windows.
npx --yes @azure/static-web-apps-cli@latest deploy $AppOutput `
  --deployment-token $DeploymentToken `
  --env $Env `
  --no-use-keychain
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "Deployment complete." -ForegroundColor Green
