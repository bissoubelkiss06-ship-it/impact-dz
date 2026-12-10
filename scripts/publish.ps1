# git add + commit + push. Usage: .\scripts\publish.ps1 "message"
param([Parameter(Mandatory = $true, Position = 0)][string]$Message)

function Stop-Publish([string]$Why) {
    Write-Host "STOP: $Why" -ForegroundColor Red
    exit 1
}

if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Stop-Publish "Git is not installed, or PowerShell must be reopened." }
Set-Location (Split-Path $PSScriptRoot -Parent)
if (-not (Test-Path .git)) { Stop-Publish "Not a git repository. Run: git init -b main" }

git add -A
if ($LASTEXITCODE -ne 0) { Stop-Publish "git add failed. Read the lines above." }

# Check the index and the whole history, not only the last change
$files = @(git ls-files) + @(git log --all --name-only --pretty=format: 2>$null)
$secrets = $files | Where-Object { $_ -and (Split-Path $_ -Leaf) -match '^\.env($|\.)|\.env$' -and (Split-Path $_ -Leaf) -ne '.env.example' } | Sort-Object -Unique
if ($secrets) {
    git reset -q
    Stop-Publish "Secret file found: $($secrets -join ', '). Nothing was pushed."
}

git diff --cached --quiet
if ($LASTEXITCODE -ne 0) {
    git commit -m $Message
    if ($LASTEXITCODE -ne 0) { Stop-Publish "git commit failed. Check git user.name and user.email." }
} else {
    Write-Host "No new changes to commit."
}

if (@(git remote) -notcontains 'origin') {
    Write-Host "Committed locally. No GitHub repository yet. Run:" -ForegroundColor Yellow
    Write-Host "gh repo create impact-dz --private --source=. --push"
    exit 0
}

git push -u origin HEAD
if ($LASTEXITCODE -ne 0) { Stop-Publish "git push failed. Run 'gh auth status', then try again." }
Write-Host "OK: pushed to GitHub." -ForegroundColor Green
