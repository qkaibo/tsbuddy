# Assemble Portal desktop packaging resources into portal/resources/
# (input of electron-builder extraResources)
# Usage: npm run build:resources
# Requires:
#   - resources/bspbuddy/out        = BspBuddy out/ (embed + preload + renderer, build via npm run build:embed first)
#   - resources/bspbuddy/backend    = BspBuddy backend source + embeddable Python runtime
# AV note: PyInstaller output gets quarantined by some AV (e.g. YunShu), so we ship
# the official signed embeddable Python instead.
$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$PortalRoot = Split-Path -Parent $Root
$Resources = Join-Path $PortalRoot "resources"
$BspDir = Join-Path $Resources "bspbuddy"
$BackendDir = Join-Path $BspDir "backend"
$RuntimeDir = Join-Path $BackendDir "runtime"

# External repo paths (override via env vars if needed)
$BspBuddyRoot = if ($env:BSPBUDDY_ROOT) { $env:BSPBUDDY_ROOT } else { "D:\work\BspBuddy" }

Write-Host "[resources] assemble -> $Resources"
New-Item -ItemType Directory -Force -Path $Resources | Out-Null
New-Item -ItemType Directory -Force -Path $BspDir | Out-Null
New-Item -ItemType Directory -Force -Path $BackendDir | Out-Null

# --- bspbuddy out/ (embed + preload + renderer) ---
$Out = Join-Path $BspBuddyRoot "out"
if (Test-Path $Out) {
  Write-Host "[bspbuddy] copy out/"
  robocopy $Out (Join-Path $BspDir "out") /E /XD __pycache__ /NFL /NDL /NJH /NJS | Out-Null
} else {
  throw "Missing BspBuddy out/: $Out (run npm run build:embed in BspBuddy first)"
}

# --- backend source (Python) ---
Write-Host "[backend] copy app/ skills/"
foreach ($sub in @("app", "skills")) {
  $src = Join-Path (Join-Path $BspBuddyRoot "backend") $sub
  if (Test-Path $src) {
    robocopy $src (Join-Path $BackendDir $sub) /E /XD __pycache__ .pytest_cache /NFL /NDL /NJH /NJS | Out-Null
  }
}
foreach ($mod in @("packaged_entry.py", "single_port_app.py", "desktop_launcher.py", "feishu_connector_worker.py")) {
  $src = Join-Path (Join-Path $BspBuddyRoot "backend") $mod
  if (Test-Path $src) { Copy-Item $src $BackendDir -Force }
}

# --- embeddable Python runtime (prepared manually, see docs/reference/pack-001-portal-desktop-windows.md) ---
if (-not (Test-Path (Join-Path $RuntimeDir "python.exe"))) {
  throw "Missing embeddable Python runtime: $RuntimeDir (prepare per docs/reference/pack-001-portal-desktop-windows.md)"
}
Write-Host "[backend] runtime present: python.exe"

# Clean test leftovers
foreach ($junk in @("skill_agent_loop.db", "skill_agent_loop.db-shm", "skill_agent_loop.db-wal", "skill_agent_loop.db.connector.lock")) {
  $p = Join-Path $BackendDir $junk
  if (Test-Path $p) { Remove-Item $p -Force -ErrorAction SilentlyContinue }
}

Write-Host "[resources] done:"
Get-ChildItem $Resources -Recurse -File | Measure-Object -Property Length -Sum | ForEach-Object {
  Write-Host ("  {0} files, {1:N1} MB" -f $_.Count, ($_.Sum / 1MB))
}
