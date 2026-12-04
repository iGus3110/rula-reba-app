# รันชุดทดสอบหน้าเว็บทั้งหมด หรือเฉพาะชื่อที่ระบุ: powershell -ExecutionPolicy Bypass -File tests/ui/run.ps1 [-Only ชื่อ,ชื่อ]
param([Parameter(ValueFromRemainingArguments)][string[]]$Only, [int]$AppPort = 5599)
$ErrorActionPreference = 'Stop'
$Only = @($Only | ForEach-Object { $_ -split ',' } | Where-Object { $_ }) # -File ส่ง a,b มาเป็นข้อความเดียว
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$root = [IO.Path]::GetFullPath("$PSScriptRoot/../..")
$out = "$PSScriptRoot/out"; New-Item -ItemType Directory -Force $out | Out-Null
$server = Start-Process powershell -PassThru -WindowStyle Hidden -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSScriptRoot/serve.ps1`"", '-Root', "`"$root`"", '-Port', $AppPort
$failed = @()
try {
  Start-Sleep -Seconds 1
  if ($server.HasExited) { throw "เปิดเซิร์ฟเวอร์ที่พอร์ต $AppPort ไม่ได้" }
  $suites = Get-ChildItem "$PSScriptRoot/suites" -Filter *.js | Where-Object { -not $Only -or $Only -contains $_.BaseName }
  if (-not $suites) { throw 'ไม่พบชุดทดสอบตามชื่อที่ระบุ' }
  foreach ($s in $suites) {
    Remove-Item "$out/$($s.BaseName).txt" -ErrorAction SilentlyContinue
    $log = (& "$PSScriptRoot/cdp.ps1" -Steps $s.FullName -AppPort $AppPort -OutDir $out -Name $s.BaseName) -join "`n"
    $text = if (Test-Path "$out/$($s.BaseName).txt") { [IO.File]::ReadAllText("$out/$($s.BaseName).txt") } else { '' }
    $bad = $log -match 'EXCEPTION' -or $text -notmatch '(errors|err):? \[\]' -or $text -match '(?m)^FAIL'
    if ($bad) { $failed += $s.BaseName; "ไม่ผ่าน  $($s.BaseName)"; $log } else { "รันจบ    $($s.BaseName)" }
  }
} finally { Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue }
if ($failed) { "ไม่ผ่าน: $($failed -join ', ')"; exit 1 }
"รันจบทุกชุดโดยไม่มี error (ต้องอ่านค่าใน tests/ui/out/ เทียบกับที่คาดไว้ด้วย)"
