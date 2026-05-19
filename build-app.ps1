$ErrorActionPreference = "Stop"

Write-Host "====================================" -ForegroundColor Cyan
Write-Host "   CodeTrail Standalone App Builder   " -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan

# 1. Build frontend
Write-Host "`n[1/3] Building React Frontend..." -ForegroundColor Yellow
Set-Location -Path ".\frontend"
npm run build
if ($LASTEXITCODE -ne 0) { throw "Frontend build failed" }

# 2. Copy Dist to Backend
Write-Host "`n[2/3] Copying Frontend to Backend..." -ForegroundColor Yellow
Set-Location -Path "..\backend"
if (Test-Path ".\public") {
    Remove-Item -Recurse -Force ".\public"
}
New-Item -ItemType Directory -Path ".\public" | Out-Null
Copy-Item -Path "..\frontend\dist\*" -Destination ".\public" -Recurse -Force

# 3. Package App
Write-Host "`n[3/3] Packaging Executable with pkg..." -ForegroundColor Yellow
npx pkg . --target node18-win-x64 --output ..\CodeTrail.exe

Write-Host "`n====================================" -ForegroundColor Green
Write-Host "✅ Build Complete!" -ForegroundColor Green
Write-Host "Executable generated at: d:\CodeTrail\CodeTrail.exe" -ForegroundColor Green
Write-Host "====================================" -ForegroundColor Green

Set-Location -Path ".."
