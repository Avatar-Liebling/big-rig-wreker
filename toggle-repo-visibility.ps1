#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Toggles GitHub repository visibility between private and public.

.DESCRIPTION
    This script uses the GitHub API to switch the repository visibility.
    Use -Public for deployment, then run again with -Private to switch back.

.PARAMETER Action
    "Public" to make repo public (for deployment), "Private" to make it private.

.PARAMETER Token
    GitHub Personal Access Token with repo admin permissions.
    If omitted, falls back to the GITHUB_TOKEN environment variable, then to a
    .github-token file next to this script.

.EXAMPLE
    # Make public for deployment
    .\toggle-repo-visibility.ps1 -Action Public

    # Deploy...

    # Make private again
    .\toggle-repo-visibility.ps1 -Action Private
#>

param(
    [Parameter(Mandatory=$true)]
    [ValidateSet("Public", "Private")]
    [string]$Action,

    [Parameter(Mandatory=$false)]
    [string]$Token,

    [Parameter(Mandatory=$false)]
    [string]$Owner = "Avatar-Liebling",

    [Parameter(Mandatory=$false)]
    [string]$Repo = "big-rig-wreker"
)

# Token resolution order: -Token parameter > GITHUB_TOKEN env var > .github-token file (gitignored).
if (-not $Token) {
    if ($env:GITHUB_TOKEN) {
        $Token = $env:GITHUB_TOKEN
    } elseif (Test-Path (Join-Path $PSScriptRoot ".github-token")) {
        $Token = (Get-Content -Raw (Join-Path $PSScriptRoot ".github-token")).Trim()
    }
}
if (-not $Token) {
    Write-Error "No GitHub token found. Pass -Token, set GITHUB_TOKEN, or create a .github-token file next to this script."
    exit 1
}

$headers = @{
    Authorization = "token $Token"
    Accept        = "application/vnd.github.v3+json"
}

$isPrivate = ($Action -eq "Private")
$body = @{private = $isPrivate} | ConvertTo-Json

Write-Host "Setting repository to $Action..." -ForegroundColor Cyan

try {
    $result = Invoke-RestMethod `
        -Uri "https://api.github.com/repos/$Owner/$Repo" `
        -Headers $headers `
        -Method PATCH `
        -Body $body `
        -ContentType "application/json"

    $visibility = if ($result.private) { "Private" } else { "Public" }
    Write-Host "✓ Repository is now $visibility" -ForegroundColor Green
    Write-Host "URL: $($result.html_url)" -ForegroundColor Gray
}
catch {
    Write-Error "Failed to change visibility: $($_.Exception.Message)"
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $errorBody = $reader.ReadToEnd()
        Write-Error "API Response: $errorBody"
    }
    exit 1
}