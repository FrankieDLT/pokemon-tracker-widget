$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host "Building TypeScript client..."
Push-Location web
if (-not (Test-Path node_modules)) { npm install }
npm run build
Pop-Location

Write-Host "Compiling Java server..."
New-Item -ItemType Directory -Force out | Out-Null
$sources = Get-ChildItem server\src -Recurse -Filter *.java | ForEach-Object { $_.FullName }
javac -d out $sources

Write-Host "Done. Start with ./run.ps1"
