$out = @()
$stop = @()
Get-Process -ErrorAction SilentlyContinue | ForEach-Object {
  $proc = $_
  try { $p = $proc.Path } catch { $p = 'n/a' }
  if ($proc.ProcessName -match 'TsCoder|Portal') {
    if ($p -match 'win-unpacked') { $stop += $proc }
  }
  if ($proc.ProcessName -match '^python$') {
    if ($p -match 'win-unpacked') { $stop += $proc }
  }
}
foreach ($proc in $stop) {
  try { $p = $proc.Path } catch { $p = 'n/a' }
  $out += ("stopping PID={0} {1} {2}" -f $proc.Id, $proc.ProcessName, $p)
  Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
}
$out += "=== remaining on ports ==="
foreach ($port in @(3100, 52020)) {
  $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if ($conn) { $out += ("port {0} still listening pid={1}" -f $port, $conn[0].OwningProcess) }
  else { $out += ("port {0} free" -f $port) }
}
$out += "=== done ==="
$out | Out-File 'D:\work\tsbuddy\portal\stop-portal.txt' -Encoding utf8
Write-Host "done"
