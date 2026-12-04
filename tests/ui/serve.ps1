param([string]$Root, [string]$LanIp, [int]$Port = 5500)
$ErrorActionPreference = 'Stop'
$Root = [IO.Path]::GetFullPath($Root).TrimEnd('\')
$types = @{ '.html'='text/html; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.wasm'='application/wasm'; '.txt'='text/plain; charset=utf-8'; '.task'='application/octet-stream' }
$listeners = foreach ($ip in (@("127.0.0.1", $LanIp) | Where-Object { $_ })) {
  $l = New-Object Net.Sockets.TcpListener([Net.IPAddress]::Parse($ip), $Port); $l.Start(); $l
}
"serving $Root on 127.0.0.1:$Port and ${LanIp}:$Port"
while ($true) {
  $ready = $listeners | Where-Object { $_.Pending() } | Select-Object -First 1
  if (-not $ready) { Start-Sleep -Milliseconds 30; continue }
  $client = $ready.AcceptTcpClient()
  try {
    $client.ReceiveTimeout = 1500; $client.SendTimeout = 30000
    $s = $client.GetStream()
    $rd = New-Object IO.StreamReader($s, [Text.Encoding]::ASCII, $false, 4096, $true)
    $first = $rd.ReadLine()
    while ($true) { $h = $rd.ReadLine(); if ([string]::IsNullOrEmpty($h)) { break } }
    if ($first -notmatch '^(GET|HEAD) (\S+) ') { continue }
    $verb = $Matches[1]
    $rel = [Uri]::UnescapeDataString(($Matches[2] -split '\?')[0]).TrimStart('/')
    if (-not $rel) { $rel = 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $Root $rel))
    $ext = [IO.Path]::GetExtension($file).ToLower()
    # only app file types, inside the root, no dot-folders
    if ($file.StartsWith("$Root\") -and $rel -notmatch '(^|[/\\])\.' -and $types.ContainsKey($ext) -and (Test-Path -LiteralPath $file -PathType Leaf)) {
      $body = [IO.File]::ReadAllBytes($file); $status = '200 OK'; $type = $types[$ext]
    } else {
      $body = [Text.Encoding]::ASCII.GetBytes('not found'); $status = '404 Not Found'; $type = 'text/plain'
    }
    $head = [Text.Encoding]::ASCII.GetBytes("HTTP/1.1 $status`r`nContent-Type: $type`r`nContent-Length: $($body.Length)`r`nCache-Control: no-cache`r`nConnection: close`r`n`r`n")
    $s.Write($head, 0, $head.Length)
    if ($verb -eq 'GET') { $s.Write($body, 0, $body.Length) }
    $s.Flush()
  } catch { } finally { $client.Close() }
}
