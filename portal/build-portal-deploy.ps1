$ErrorActionPreference = 'Stop'
$src = 'D:\work\tsbuddy\portal'
$stage = 'D:\work\tsbuddy\portal\deploy-stage'
$appDir = Join-Path $stage 'portal-bff'
$out = @()

if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Path $appDir | Out-Null

# 拷贝必要文件
Copy-Item "$src\server.js" $appDir
Copy-Item "$src\package.json" $appDir
Copy-Item "$src\lib" $appDir -Recurse
Copy-Item "$src\public" $appDir -Recurse

# node_modules: 只拷贝生产运行时依赖（express 生态）
$nodeTarget = Join-Path $appDir 'node_modules'
New-Item -ItemType Directory -Path $nodeTarget | Out-Null

$srcNm = Join-Path $src 'node_modules'
foreach ($d in (Get-ChildItem $srcNm -Directory -ErrorAction SilentlyContinue)) {
  if ($d.Name -match '^(@types|\.bin)$') { continue }
  if ($d.Name -eq 'electron' -or $d.Name -eq 'electron-builder' -or $d.Name -match '^@electron') { continue }
  Copy-Item $d.FullName (Join-Path $nodeTarget $d.Name) -Recurse -Force -ErrorAction SilentlyContinue
}
foreach ($s in (Get-ChildItem $srcNm -Directory -Filter '@*' -ErrorAction SilentlyContinue)) {
  foreach ($i in (Get-ChildItem $s.FullName -Directory -ErrorAction SilentlyContinue)) {
    if ($i.Name -match '^types$') { continue }
    $destDir = Join-Path $nodeTarget $s.Name
    New-Item -ItemType Directory -Path $destDir -Force | Out-Null
    Copy-Item $i.FullName (Join-Path $destDir $i.Name) -Recurse -Force -ErrorAction SilentlyContinue
  }
}

$size = (Get-ChildItem $appDir -Recurse -File | Measure-Object -Property Length -Sum).Sum / 1MB
$out += "app size: $([math]::Round($size, 1)) MB"
$out += "app files: $((Get-ChildItem $appDir -Recurse -File).Count)"

# 打成 tar（从 stage 目录内，保留 portal-bff 顶层目录名）
$tarPath = 'D:\work\tsbuddy\portal\dist-out4\portal-bff.tar'
if (Test-Path $tarPath) { Remove-Item $tarPath -Force }
Push-Location $stage
& tar -a -c -f $tarPath portal-bff
$tarExit = $LASTEXITCODE
Pop-Location

$out += "tar exit: $tarExit"
if (Test-Path $tarPath) {
  $tsize = (Get-Item $tarPath).Length / 1MB
  $out += "tar: $tarPath ($([math]::Round($tsize,1)) MB)"
}
$out | Out-File 'D:\work\tsbuddy\portal\deploy-stage-build.txt' -Encoding utf8
Write-Host "done"
