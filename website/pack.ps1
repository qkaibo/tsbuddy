$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Out = Join-Path $Root "dist"
$Stamp = Get-Date -Format "yyyyMMdd"

if (Test-Path $Out) {
  Remove-Item -Recurse -Force $Out
}
New-Item -ItemType Directory -Path (Join-Path $Out "assets") | Out-Null
New-Item -ItemType Directory -Path (Join-Path $Out "downloads") | Out-Null

Copy-Item (Join-Path $Root "index.html") $Out
Copy-Item (Join-Path $Root "styles.css") $Out
if (Test-Path (Join-Path $Root "assets")) {
  Copy-Item (Join-Path $Root "assets\*") (Join-Path $Out "assets") -Recurse -Force
}
Copy-Item (Join-Path $Root "downloads\*") (Join-Path $Out "downloads") -Recurse -Force

$Zip = Join-Path $Root "tsbuddy-website-$Stamp.zip"
if (Test-Path $Zip) {
  Remove-Item -Force $Zip
}
Compress-Archive -Path (Join-Path $Out "*") -DestinationPath $Zip -Force

Write-Host "[website] done: $Out"
Write-Host "[website] zip:  $Zip"
