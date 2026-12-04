param([string]$Steps, [int]$Port = 9333, [int]$AppPort = 5599, [string]$OutDir = "$PSScriptRoot/out", [string]$Name = "result")
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$prof = Join-Path ([IO.Path]::GetTempPath()) ("edge-" + [guid]::NewGuid().ToString('N').Substring(0,8))
$proc = Start-Process $edge -PassThru -ArgumentList "--headless=new","--remote-debugging-port=$Port","--user-data-dir=`"$prof`"","--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream","--window-size=1280,1100","--no-first-run","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding","--disable-features=CalculateNativeWinOcclusion,msEdgeSidebarV2","about:blank"
try {
  $page = $null
  for ($i = 0; $i -lt 50 -and -not $page; $i++) { Start-Sleep -Milliseconds 300; try { $page = (Invoke-RestMethod "http://127.0.0.1:$Port/json") | ForEach-Object { $_ } | Where-Object type -eq 'page' | Select-Object -First 1 } catch {} }
  $script:ws = New-Object Net.WebSockets.ClientWebSocket
  $none = [Threading.CancellationToken]::None
  $script:ws.ConnectAsync([Uri]$page.webSocketDebuggerUrl, $none).Wait()
  $script:id = 0
  function Send-Cdp($method, $params) {
    $script:id++
    $bytes = [Text.Encoding]::UTF8.GetBytes((@{id=$script:id; method=$method; params=$params} | ConvertTo-Json -Depth 8 -Compress))
    $script:ws.SendAsync((New-Object ArraySegment[byte] (,$bytes)), 'Text', $true, [Threading.CancellationToken]::None).Wait()
    while ($true) {
      $ms = New-Object IO.MemoryStream
      do { $buf = New-Object byte[] 262144; $r = $script:ws.ReceiveAsync((New-Object ArraySegment[byte] (,$buf)), [Threading.CancellationToken]::None); if (-not $r.Wait(60000)) { throw "timeout $method" }; $ms.Write($buf, 0, $r.Result.Count) } while (-not $r.Result.EndOfMessage)
      $text = [Text.Encoding]::UTF8.GetString($ms.ToArray())
      if ($text -match "^\{`"id`":$($script:id),") { return $text }
    }
  }
  Add-Type -AssemblyName System.Web.Extensions
  $json = New-Object Web.Script.Serialization.JavaScriptSerializer; $json.MaxJsonLength = 100000000
  $utf = New-Object Text.UTF8Encoding($false)
  [void](Send-Cdp 'Page.enable' @{}); [void](Send-Cdp 'Page.bringToFront' @{}); [void](Send-Cdp 'Emulation.setFocusEmulationEnabled' @{enabled=$true})
  [void](Send-Cdp 'Page.addScriptToEvaluateOnNewDocument' @{source = [IO.File]::ReadAllText("$here\inject.js", $utf)})
  $code = [IO.File]::ReadAllText($Steps, $utf)
  # บรรทัดแรกมี @mobile = จอ iPhone 390x844 แบบสัมผัส
  if (($code -split "`n")[0] -match '@mobile') {
    [void](Send-Cdp 'Emulation.setDeviceMetricsOverride' @{width = 390; height = 844; deviceScaleFactor = 2; mobile = $true})
    [void](Send-Cdp 'Emulation.setTouchEmulationEnabled' @{enabled = $true; maxTouchPoints = 5})
  }
  [void](Send-Cdp 'Page.navigate' @{url = "http://127.0.0.1:$AppPort/#photo"})
  Start-Sleep -Seconds 3
  $res = $json.DeserializeObject((Send-Cdp 'Runtime.evaluate' @{expression = $code; awaitPromise = $true; returnByValue = $true}))
  # ชุดทดสอบคืน {cdp: [[method, params], ...]} = ส่งคำสั่ง CDP (เช่น ปัดจอ) แล้วเรียก window.__next() ต่อ
  for ($k = 0; $k -lt 50 -and $res.result.result.value -is [Collections.IDictionary] -and $res.result.result.value.cdp; $k++) {
    foreach ($c in $res.result.result.value.cdp) { [void](Send-Cdp $c[0] $c[1]) }
    $res = $json.DeserializeObject((Send-Cdp 'Runtime.evaluate' @{expression = 'window.__next()'; awaitPromise = $true; returnByValue = $true}))
  }
  if ($res.result.exceptionDetails) { "EXCEPTION: " + $res.result.exceptionDetails.exception.description }
  $out = [string]$res.result.result.value
  [IO.File]::WriteAllText("$OutDir/$Name.txt", $out, $utf)
  $shot = $json.DeserializeObject((Send-Cdp 'Page.captureScreenshot' @{}))
  [IO.File]::WriteAllBytes("$OutDir/$Name.png", [Convert]::FromBase64String($shot.result.data))
  "done"
} finally { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue }
